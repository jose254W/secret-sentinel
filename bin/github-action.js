#!/usr/bin/env node
// bin/github-action.js
// Runs the scanner inside a GitHub Actions workflow, then:
//  - posts (or updates) a single PR comment summarizing findings
//  - fails the check if high-severity secrets are found (unless disabled)
//
// Expected env vars (all provided automatically inside GitHub Actions):
//   GITHUB_TOKEN          - token with pull-requests: write permission
//   GITHUB_REPOSITORY     - "owner/repo"
//   GITHUB_EVENT_PATH     - path to the event JSON (used to find PR number)
//   SENTINEL_FAIL_ON_HIGH - "true" | "false"

const fs = require('fs');
const path = require('path');
const { scan } = require('../lib/scanner');

const COMMENT_MARKER = '<!-- secret-sentinel-report -->';

function log(msg) {
  console.log(`[secret-sentinel] ${msg}`);
}

function getPRNumber() {
  const eventPath = process.env.GITHUB_EVENT_PATH;
  if (!eventPath || !fs.existsSync(eventPath)) return null;
  try {
    const event = JSON.parse(fs.readFileSync(eventPath, 'utf8'));
    return (event.pull_request && event.pull_request.number) || null;
  } catch (e) {
    return null;
  }
}

function buildCommentBody(findings) {
  if (findings.length === 0) {
    return `${COMMENT_MARKER}\n### 🛡️ Secret Sentinel\n✅ No secrets detected in this PR.`;
  }

  const bySeverity = { high: [], medium: [], low: [] };
  for (const f of findings) bySeverity[f.severity].push(f);

  let body = `${COMMENT_MARKER}\n### 🛡️ Secret Sentinel\n`;
  body += `Found **${findings.length}** potential secret(s) — **${bySeverity.high.length} high severity**.\n\n`;

  for (const sev of ['high', 'medium', 'low']) {
    const items = bySeverity[sev];
    if (items.length === 0) continue;
    const emoji = sev === 'high' ? '🔴' : sev === 'medium' ? '🟡' : '⚪';
    body += `<details${sev === 'high' ? ' open' : ''}>\n<summary>${emoji} ${sev.toUpperCase()} (${items.length})</summary>\n\n`;
    body += '| File | Line | Rule |\n|---|---|---|\n';
    for (const f of items) {
      body += `| \`${f.file}\` | ${f.line} | ${f.rule} |\n`;
    }
    body += '\n</details>\n\n';
  }

  if (bySeverity.high.length > 0) {
    body += '**Action needed:** rotate any real credentials found above and remove them from this branch before merging.\n';
  }

  return body;
}

async function githubRequest(url, options = {}) {
  const token = process.env.GITHUB_TOKEN;
  const res = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      ...(options.headers || {}),
    },
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`GitHub API ${res.status}: ${text}`);
  }
  return res.status === 204 ? null : res.json();
}

async function postOrUpdateComment(findings) {
  const repo = process.env.GITHUB_REPOSITORY;
  const token = process.env.GITHUB_TOKEN;
  const prNumber = getPRNumber();

  if (!repo || !token || !prNumber) {
    log('Not running in a PR context (or missing token) — skipping comment, printing results instead.');
    return;
  }

  const body = buildCommentBody(findings);
  const base = `https://api.github.com/repos/${repo}`;

  try {
    const comments = await githubRequest(`${base}/issues/${prNumber}/comments?per_page=100`);
    const existing = comments.find(c => c.body && c.body.includes(COMMENT_MARKER));

    if (existing) {
      await githubRequest(`${base}/issues/comments/${existing.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ body }),
      });
      log(`Updated existing PR comment (#${existing.id}).`);
    } else {
      await githubRequest(`${base}/issues/${prNumber}/comments`, {
        method: 'POST',
        body: JSON.stringify({ body }),
      });
      log('Posted new PR comment.');
    }
  } catch (e) {
    log(`Could not post PR comment: ${e.message}`);
  }
}

async function main() {
  const targetPath = process.argv[2] || '.';
  log(`Scanning ${path.resolve(targetPath)} ...`);

  const findings = scan(targetPath);
  log(`Found ${findings.length} potential secret(s).`);

  // Always print a plain-text summary to the Actions log too.
  for (const f of findings) {
    log(`${f.severity.toUpperCase()}  ${f.file}:${f.line}  ${f.rule}`);
  }

  await postOrUpdateComment(findings);

  const failOnHigh = process.env.SENTINEL_FAIL_ON_HIGH !== 'false';
  const hasHigh = findings.some(f => f.severity === 'high');

  if (hasHigh && failOnHigh) {
    log('Failing check due to high-severity secret(s). Set fail-on-high: false to disable.');
    process.exit(1);
  }
  process.exit(0);
}

main().catch(e => {
  console.error('[secret-sentinel] Unexpected error:', e);
  process.exit(1);
});
