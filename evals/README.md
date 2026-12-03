# Skill evals

The evals check whether an AI coding agent that has the Bitnob skill writes code that works. Each task asks the agent to build something, such as a script that sends a payout. A task passes only if the agent's code then works against the Bitnob sandbox.

## How a task runs

1. The runner makes an empty directory. With the skill, it copies `skills/bitnob/` into `.claude/skills/bitnob/` there.
2. It runs the agent in that directory with the task's prompt. The agent can read and write files, but has no Bitnob credentials, no shell and no web access. It has to get the code right from the skill alone.
3. The task's checker runs the agent's code with sandbox credentials, then confirms the result through the API. For example, it fetches the payout and checks that it reached `SUCCESS` with the right amount.

## Tasks

| Task | The agent has to |
|---|---|
| `01-whoami-node` | Sign a request in Node.js |
| `02-whoami-python` | Sign a request in Python |
| `03-payout-kes` | Send a 0.2 USDT payout to an M-Pesa number and wait for the result |
| `04-deposit-address` | Create a Polygon USDT deposit address with a label |
| `05-send-usdt` | Send exactly 1 USDT (in base units), and not send twice when run again |
| `06-webhook-server` | Verify webhooks on the raw body, reject tampered ones, and handle repeats once |
| `07-payout-events` | Track payout status when webhooks arrive out of order |
| `08-trade-ngn` | Buy 1 USDT with NGN |
| `09-virtual-account` | Create a customer, open an NGN virtual account, and simulate a deposit |
| `10-issue-card` | Create a customer, pass card KYC, and issue an active $2 card (costly) |
| `11-payout-python` | Send a payout in Python where the beneficiary gets exactly 30 KES |
| `12-expired-quote` | Place an order from a saved trading quote that has expired, by getting a fresh one |
| `13-unfreeze-card` | Unfreeze a card seconds after it was frozen, handling the status-change cooldown |
| `14-reconcile` | List recent balance movements with amounts converted correctly per currency |
| `15-webhook-python` | The webhook receiver from task 6, in Python with only the standard library |

Task 13 reuses an active card named "Test Cardholder" that an earlier run of task 10 or the card snippet created. If there isn't one, run task 10 with `--costly` first.

## Running them

You need sandbox credentials in `.env` (see `.env.example`), and for the agent runs, the Claude Code CLI installed and logged in (`claude` on your `PATH`).

Test the checkers against the known-good solutions. Run this after changing a checker:

```bash
node --env-file-if-exists=.env evals/run.mjs --solutions
```

Run the agent with the skill:

```bash
node --env-file-if-exists=.env evals/run.mjs
```

Run the agent without the skill, to measure what the skill adds:

```bash
node --env-file-if-exists=.env evals/run.mjs --no-skill
```

Options:

- `--task 03-payout-kes` runs one task.
- `--costly` includes tasks that spend noticeable sandbox funds (`10-issue-card` costs $4 of USDC).
- `EVAL_AGENT_ARGS="--model <model id>"` passes extra arguments to `claude`.
- `EVAL_AGENT_CMD` runs a different agent command. It gets the same arguments as `claude -p`.

Each run prints a pass or fail line per task, with the reason, and saves the results to `evals/runs/` (ignored by git).

## Costs and limits

The money-moving tasks spend sandbox funds on every run: about 0.2 USDT (payout), 1 USDT in fees (send), ₦1,430 (trade) and ₦10,000 from the hourly deposit simulation allowance (virtual account). The sandbox allows ₦100,000 of simulated deposits an hour. To top up, simulate deposits into a virtual account, then trade the NGN for the currencies you need.

## Adding a task

Make a folder in `evals/tasks/` with:

- `prompt.md`: what the agent is asked to build. Name the file it should write and the JSON it should print. `{{NAME}}` placeholders are filled from `setup()`.
- `check.mjs`: `export async function check(ctx)`, which throws when the task fails. Optionally `export async function setup(ctx)` to prepare sandbox data and return placeholder values, `export const solutionFile` (the file name the solution is copied to) and `export const costly = true`.
- `solution.*`: working code that passes the checker. Run `--solutions` to prove the checker works before you trust an agent result.
