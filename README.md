# secret-sentinel

Catch API keys, tokens, and credentials **before** they hit your git history.
Zero dependencies. Fast. Runs as a pre-commit hook or a one-off scan.

Every dev has committed a `.env` or hardcoded an AWS key at 2am. This catches it
before it's permanent (rewriting git history after a leak is miserable, and
rotating production keys is worse).

## Install

```bash
npm install --save-dev secret-sentinel
# or globally
npm install -g secret-sentinel
```

## Usage

```bash
# Scan the current directory
npx secret-sentinel scan

# Scan a specific path
npx secret-sentinel scan ./src

# Install a git pre-commit hook (blocks commits with high-severity secrets)
npx secret-sentinel install-hook
```

Once the hook is installed, every `git commit` automatically scans staged
files. Commits are blocked if a high-severity secret (AWS keys, live Stripe
keys, private key blocks, DB connection strings with embedded credentials,
etc.) is detected. Medium/low severity findings are shown as warnings but
don't block.

## What it catches

- AWS access keys / secret keys
- GitHub, GitLab, Slack tokens
- Stripe live keys
- OpenAI / Anthropic / Google API keys
- Private key blocks (RSA/EC/PGP/OpenSSH)
- JWTs
- Database connection strings with embedded credentials
- Generic `api_key = "..."` / `password = "..."` assignments

See `lib/patterns.js` for the full, editable rule list.

## GitHub Action (paid-tier candidate)

The Action variant scans every PR and posts a single, auto-updating comment
with findings, plus fails the check on high-severity secrets. This is the
piece most naturally worth putting behind a paid tier later (private repo
support at scale, org-wide dashboards, Slack alerts) — the Action itself is
included free in this package so you can use or ship it as-is.

Add `.github/workflows/secret-sentinel.yml` to any repo (see
`examples/pr-check.yml` for a ready-to-use copy):

```yaml
name: Secret Sentinel

on:
  pull_request:
    branches: [main]

permissions:
  pull-requests: write
  contents: read

jobs:
  scan:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: YOUR_USERNAME/secret-sentinel@v1
        with:
          path: '.'
          fail-on-high: 'true'
```

Replace `YOUR_USERNAME` once you've pushed this repo to GitHub. Tag a release
as `v1` (`git tag v1 && git push origin v1`) so the `@v1` reference resolves.

Inputs:
| Input | Default | Description |
|---|---|---|
| `path` | `.` | Path to scan |
| `fail-on-high` | `true` | Fail the check if high-severity secrets found |
| `github-token` | `${{ github.token }}` | Token used to post/update the PR comment |

## Why not just use trufflehog / git-secrets?

Those are great and more comprehensive (this doesn't do git-history scanning
or entropy analysis). This is meant to be the **zero-config, 30-second-setup**
option for a solo dev or small team who wants a sane default without
installing a Go binary or configuring anything. If you outgrow it, layer in
trufflehog for full history scans.

## Roadmap / ideas for a paid tier

Shipped in this package: CLI + git hook + GitHub Action with PR comments.
Natural next steps if you want to build a paid layer on top:
- **Team dashboard**: aggregate findings across repos, Slack alerts on leak detection
- **Custom rule packs**: org-specific patterns (internal API key formats, etc.)
- **Historical scan**: walk full git log, not just working tree
- **Allowlist file**: `.sentinelignore` for known false positives
- **Private repo tiers**: free for public repos, paid for private/org use

A common model: CLI + Action free forever (drives adoption + trust), team
dashboard / historical scanning as a paid SaaS layer ($10-20/mo per repo or
per seat).

## Development

```bash
npm test          # run the test suite
node bin/cli.js scan test/fixtures   # manual smoke test
```

## License

MIT
