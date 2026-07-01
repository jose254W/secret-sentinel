// lib/scanner.js
const fs = require('fs');
const path = require('path');
const patterns = require('./patterns');

const DEFAULT_IGNORE_DIRS = new Set([
  'node_modules', '.git', 'dist', 'build', '.next', 'vendor',
  '__pycache__', '.venv', 'venv', 'coverage', '.cache'
]);

const BINARY_EXT = new Set([
  '.png', '.jpg', '.jpeg', '.gif', '.ico', '.pdf', '.zip', '.gz', '.tar',
  '.woff', '.woff2', '.ttf', '.eot', '.mp4', '.mov', '.exe', '.dll', '.so',
  '.lock' // package-lock.json etc handled separately, but yarn.lock is huge/noisy
]);

const MAX_FILE_SIZE = 2 * 1024 * 1024; // skip files > 2MB, likely not source

function isLikelyBinaryOrIgnorable(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  return BINARY_EXT.has(ext);
}

function walk(dir, fileList = []) {
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch (e) {
    return fileList;
  }
  for (const entry of entries) {
    if (entry.isDirectory()) {
      if (DEFAULT_IGNORE_DIRS.has(entry.name)) continue;
      walk(path.join(dir, entry.name), fileList);
    } else if (entry.isFile()) {
      const fullPath = path.join(dir, entry.name);
      if (isLikelyBinaryOrIgnorable(fullPath)) continue;
      try {
        const stat = fs.statSync(fullPath);
        if (stat.size > MAX_FILE_SIZE) continue;
      } catch (e) {
        continue;
      }
      fileList.push(fullPath);
    }
  }
  return fileList;
}

function scanFile(filePath) {
  const findings = [];
  let content;
  try {
    content = fs.readFileSync(filePath, 'utf8');
  } catch (e) {
    return findings; // unreadable/binary, skip
  }

  const lines = content.split('\n');

  for (const pattern of patterns) {
    // Reset lastIndex since regexes are global and reused across files
    pattern.regex.lastIndex = 0;
    let match;
    while ((match = pattern.regex.exec(content)) !== null) {
      const upToMatch = content.slice(0, match.index);
      const lineNumber = upToMatch.split('\n').length;
      const lineText = lines[lineNumber - 1] ? lines[lineNumber - 1].trim() : '';
      findings.push({
        file: filePath,
        line: lineNumber,
        rule: pattern.name,
        severity: pattern.severity,
        preview: redact(lineText, match[0]),
      });
      // guard against zero-length matches causing infinite loop
      if (match[0].length === 0) pattern.regex.lastIndex++;
    }
  }
  return findings;
}

function redact(lineText, matchText) {
  if (!matchText) return lineText.slice(0, 80);
  const visible = matchText.length > 8
    ? matchText.slice(0, 4) + '…' + matchText.slice(-4)
    : '****';
  return lineText.replace(matchText, visible).slice(0, 100);
}

function scan(targetPath) {
  const stat = fs.statSync(targetPath);
  const files = stat.isDirectory() ? walk(targetPath) : [targetPath];
  let allFindings = [];
  for (const file of files) {
    allFindings = allFindings.concat(scanFile(file));
  }
  return allFindings;
}

module.exports = { scan, scanFile, walk };
