# Bitnob skills

Agent Skills for building on Bitnob. Load a skill into an AI coding agent and it learns how to sign Bitnob API requests, send payouts, issue cards, handle stablecoins and verify webhooks.

## Skills

| Skill | What it covers |
| --- | --- |
| [`bitnob`](skills/bitnob/SKILL.md) | Business API (HMAC signing, payouts, cards, trading, virtual accounts, stablecoins, webhooks) and the Enterprise API |

## Install

### Claude Code

```
/plugin marketplace add bitnob/bitnob-skills
/plugin install bitnob@bitnob
```

From a terminal, the same with `claude plugin marketplace add bitnob/bitnob-skills` and `claude plugin install bitnob@bitnob`. The skill loads when you ask Claude Code to build something with Bitnob.

To update later: `/plugin marketplace update bitnob`.

### The Bitnob MCP server

The same marketplace has a second plugin, `bitnob-mcp`, which gives Claude Code tools for the Bitnob API: balances, transactions, exchange rates, payouts and more. It runs on your machine and is read-only by default. Set `BITNOB_CLIENT_ID` and `BITNOB_CLIENT_SECRET` in your environment, then:

```
/plugin install bitnob-mcp@bitnob
```

See [plugins/bitnob-mcp](plugins/bitnob-mcp/README.md). The server itself is [bitnob/bitnob-mcp](https://github.com/bitnob/bitnob-mcp).

### Other AI coding tools

Copy `skills/bitnob/` into the folder your tool reads skills from. For a project, that's usually `.claude/skills/bitnob/` in the project's root, or `~/.claude/skills/bitnob/` to use it in every project:

```bash
git clone https://github.com/bitnob/bitnob-skills.git
cp -r bitnob-skills/skills/bitnob your-project/.claude/skills/bitnob
```

Tools that don't support skills can read the single-file version at https://www.bitnob.dev/skill.md, or you can paste `SKILL.md` and the reference files your task needs into the conversation.

### What you need

The skill teaches your agent to write code against the Bitnob API. To run that code you need Bitnob API credentials, and your machine's IP address on the credentials' allowlist in the dashboard. Use sandbox credentials while you build.

## Development

To build the single-file version (`dist/skill.md`): `npm run bundle`.

The checks in this repo run against the Bitnob sandbox. Copy `.env.example` to `.env` and fill in sandbox credentials.

Bitnob API keys only accept requests from allowlisted IP addresses, so these checks run from a machine whose IP is on your sandbox key's allowlist. CI skips them until the `SANDBOX_RUNNER` repository variable names a runner with an allowlisted IP. Until then, run them locally before you open a pull request.

Then run:

```bash
node --env-file-if-exists=.env evals/lib/sandbox.mjs
```

```bash
node --env-file-if-exists=.env --test tests/snippets/run.mjs
```

```bash
node --test .github/scripts/leak-check.mjs
```

The snippet tests check that every code sample in `skills/bitnob/references/` matches a file in `tests/snippets/`, then run each file against the sandbox. Edit the file in `tests/snippets/` first, then paste it into the reference file. Locally, a language whose runtime isn't installed is skipped. In CI, it fails. Run `npm install` once first: the webhook test uses Express.

Some tests spend sandbox funds on every run: the payout test sends 0.2 USDT, the stablecoin send test pays a fee of about 1 USDT (the amount comes back as a deposit), and the trading test buys 1 USDT with about ₦1,430. The card test costs $4 of USDC, so it only runs with `BITNOB_RUN_COSTLY=1`. Keep the sandbox balances topped up.

To update the MCP server plugin to a new [bitnob-mcp release](https://github.com/bitnob/bitnob-mcp/releases), run `npm run update-mcp -- v0.1.0`. It downloads the release with the GitHub CLI, checks it against `SHA256SUMS` and its build attestation, then copies it into `plugins/bitnob-mcp/server/` and sets the plugin's version.

## License

[MIT](LICENSE)
