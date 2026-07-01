#!/usr/bin/env node
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const { scan, scanFile } = require('../lib/scanner');

const COLORS = {
  reset: '\x1b[0m', red: '\x1b[31m', yellow: '\x1b[33m',
  cyan: '\x1b[36m', gray: '\x1b[90m', green: '\x1b[32m', bold: '\x1b[1m',
};

function color(text, c) {
  if (!process.stdout.isTTY) return text;
  return `${COLORS[c]}${text}${COLORS.reset}`;
}

function printFindings(findings) {
  if (findings.length === 0) {
    console.log(color('✔ No secrets detected.', 'green'));
    return;
  }

  const bySeverity = { high: [], medium: [], low: [] };
  for (const f of findings) bySeverity[f.severity].push(f);

  console.log('');
  for (const sev of ['high', 'medium', 'low']) {
    const items = bySeverity[sev];
    if (items.length === 0) continue;
    const sevColor = sev === 'high' ? 'red' : sev === 'medium' ? 'yellow' : 'gray';
    console.log(color(`${sev.toUpperCase()} (${items.length})`, sevColor));
    for (const f of items) {
      console.log(`  ${color(f.file, 'cyan')}:${f.line}  ${f.rule}`);
      console.log(`    ${color(f.preview, 'gray')}`);
    }
    console.log('');
  }

  const highCount = bySeverity.high.length;
  console.log(
    color(`Found ${findings.length} potential secret(s) — ${highCount} high severity.`, 'bold')
  );
}

function getStagedFiles() {
  try {
    const out = execSync('git diff --cached --name-only --diff-filter=ACM', { encoding: 'utf8' });
    return out.split('\n').filter(Boolean).filter(f => fs.existsSync(f) && fs.statSync(f).isFile());
  } catch (e) {
    console.error(color('Not a git repository or git not available.', 'red'));
    process.exit(1);
  }
}

function cmdScan(target) {
  const targetPath = target || '.';
  if (!fs.existsSync(targetPath)) {
    console.error(color(`Path not found: ${targetPath}`, 'red'));
    process.exit(1);
  }
  console.log(color(`Scanning ${targetPath} ...`, 'gray'));
  const findings = scan(targetPath);
  printFindings(findings);
  process.exit(findings.some(f => f.severity === 'high') ? 1 : 0);
}

function cmdStaged() {
  const files = getStagedFiles();
  let findings = [];
  for (const file of files) findings = findings.concat(scanFile(file));
  printFindings(findings);
  const hasHigh = findings.some(f => f.severity === 'high');
  if (hasHigh) {
    console.log(color('\nCommit blocked: high-severity secrets found. Fix or use --no-verify to override (not recommended).', 'red'));
  }
  process.exit(hasHigh ? 1 : 0);
}

function cmdInstallHook() {
  let gitDir;
  try {
    gitDir = execSync('git rev-parse --git-dir', { encoding: 'utf8' }).trim();
  } catch (e) {
    console.error(color('Not inside a git repository.', 'red'));
    process.exit(1);
  }
  const hooksDir = path.join(gitDir, 'hooks');
  if (!fs.existsSync(hooksDir)) fs.mkdirSync(hooksDir, { recursive: true });
  const hookPath = path.join(hooksDir, 'pre-commit');
  const hookScript = `#!/bin/sh\nnpx --no-install secret-sentinel staged\n`;

  if (fs.existsSync(hookPath)) {
    const existing = fs.readFileSync(hookPath, 'utf8');
    if (existing.includes('secret-sentinel')) {
      console.log(color('Hook already installed.', 'yellow'));
      return;
    }
    fs.appendFileSync(hookPath, `\n${hookScript}`);
  } else {
    fs.writeFileSync(hookPath, hookScript);
  }
  fs.chmodSync(hookPath, 0o755);
  console.log(color('✔ pre-commit hook installed at ' + hookPath, 'green'));
}

function printHelp() {
  console.log(`
${color('secret-sentinel', 'bold')} — catch API keys and secrets before they hit git history

${color('Usage:', 'bold')}
  secret-sentinel scan [path]      Scan a directory or file (default: current dir)
  secret-sentinel staged           Scan only git-staged files (used by pre-commit hook)
  secret-sentinel install-hook     Install a pre-commit hook in the current git repo
  secret-sentinel help             Show this message

${color('Examples:', 'bold')}
  secret-sentinel scan ./src
  secret-sentinel install-hook
`);
}

const [, , command, ...args] = process.argv;

switch (command) {
  case 'scan':
    cmdScan(args[0]);
    break;
  case 'staged':
    cmdStaged();
    break;
  case 'install-hook':
    cmdInstallHook();
    break;
  case 'help':
  case undefined:
    printHelp();
    break;
  default:
    console.error(color(`Unknown command: ${command}`, 'red'));
    printHelp();
    process.exit(1);
}
