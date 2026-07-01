# Launch Copy — secret-sentinel

Fill in YOUR_USERNAME / links before posting. Post Show HN and Reddit at
different times (not simultaneously) — HN comments better on weekday mornings
US time; r/programming and r/webdev do fine most days.

---

## Show HN (news.ycombinator.com)

**Title:**
Show HN: Secret Sentinel – zero-dependency pre-commit scanner for leaked API keys

**Post body:**

I kept seeing (and occasionally causing) the same mistake: an AWS key or a
Stripe live key hardcoded during a debugging session, committed, and now it's
in git history forever. Rotating the key is annoying; explaining to a client
why is worse.

Existing tools (trufflehog, git-secrets) are solid but felt heavier than I
wanted for a quick solo/small-team setup — Go binaries, config files, etc.

secret-sentinel is a ~350-line, zero-dependency Node CLI that:
- Scans a repo or staged files for ~20 common secret patterns (AWS, GitHub,
  Stripe, OpenAI/Anthropic, private keys, DB connection strings, etc.)
- Installs as a git pre-commit hook in one command, blocks commits with
  high-severity findings
- Ships as a GitHub Action too — comments findings directly on PRs

`npx secret-sentinel scan` and you're done, no config required. Rules live in
one readable file if you want to extend them.

Repo: https://github.com/YOUR_USERNAME/secret-sentinel
npm: https://www.npmjs.com/package/secret-sentinel

Feedback / false-positive reports very welcome — the pattern list is the part
most worth getting right and I'd rather tune it against real code than my own
test fixtures.

---

## Reddit (r/programming, r/webdev, r/devops, r/node)

**Title:**
Built a zero-dependency pre-commit hook that catches leaked API keys before they hit git history

**Post body:**

Small tool, sharing in case it's useful to anyone else. It scans staged files
for common secret patterns (AWS keys, GitHub/Stripe/OpenAI tokens, private
key blocks, DB connection strings with embedded creds, etc.) and blocks the
commit if it finds something high-confidence.

```
npx secret-sentinel install-hook
```

That's the whole setup. No config file, no dependencies, no external service
— it's all local regex matching, nothing leaves your machine. There's also a
GitHub Action version that comments findings on PRs if you want CI-level
coverage instead of (or in addition to) the local hook.

Repo + docs: https://github.com/YOUR_USERNAME/secret-sentinel

Would genuinely appreciate false-positive/false-negative reports — that's the
part that actually matters for a tool like this.

---

## Twitter / X thread

**Tweet 1:**
Shipped a small tool: secret-sentinel — a zero-dependency pre-commit hook
that catches leaked API keys before they hit your git history.

npx secret-sentinel install-hook

That's the entire setup. 🧵

**Tweet 2:**
Catches AWS keys, GitHub/Stripe/OpenAI/Anthropic tokens, private key blocks,
DB connection strings with embedded creds, and a few generic patterns.
All local — nothing leaves your machine.

**Tweet 3:**
Also ships as a GitHub Action if you want PR-level coverage instead of (or
alongside) the local hook — comments findings directly on the PR and fails
the check on high-severity matches.

**Tweet 4:**
It's MIT licensed and about 350 lines total, so the rule list is easy to
read and extend if it misses something specific to your stack.

[link]

---

## Indie Hackers (if posting there)

**Title:**
Launched a free CLI tool (secret-sentinel), thinking about a paid team tier

**Post body:**

Built secret-sentinel over a short sprint — pre-commit hook + GitHub Action
that catches leaked API keys before they're committed. Free/MIT licensed CLI
+ Action.

Thinking about what a paid layer would look like: team dashboard aggregating
findings across repos, Slack alerts, historical git-log scanning (the free
version only scans the working tree / staged files), custom org rule packs.

If anyone's tried monetizing a dev-tool-with-free-core before — what worked,
what didn't? Trying to figure out if this is a "keep it free, use it for
credibility/other work" play or an actual product.

Repo: https://github.com/YOUR_USERNAME/secret-sentinel
