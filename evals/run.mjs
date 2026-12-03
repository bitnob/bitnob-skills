// Runs the Bitnob skill evals.
//
// Each task in evals/tasks/<id>/ has:
//   prompt.md    what the agent is asked to build. {{name}} placeholders are
//                filled from setup().
//   check.mjs    export async function check(ctx), and optionally
//                export async function setup(ctx) and export const costly.
//   solution.*   known-good code, used by --solutions to test the checker.
//
// For each task, the runner makes an empty directory, runs the agent in it
// (or copies the solution), then runs the checker. The checker runs the
// agent's code with sandbox credentials and confirms the result through the
// API. A task passes only if the code works against the sandbox.
//
// The agent gets no credentials and no web access, so it has to get the
// code right from the skill alone. It can read and write files only, and
// only inside its task directory: the repo's .env holds sandbox credentials.
//
// Usage (from the repo root, with sandbox credentials in .env):
//   node --env-file-if-exists=.env evals/run.mjs                 agent with the skill
//   node --env-file-if-exists=.env evals/run.mjs --no-skill      agent without it (baseline)
//   node --env-file-if-exists=.env evals/run.mjs --solutions     known-good code (tests the checkers)
//   ... --task 03-payout-kes    run one task
//   ... --costly                include tasks that spend noticeable sandbox funds
//
// The agent command is `claude -p`. Override it with EVAL_AGENT_CMD, and add
// arguments with EVAL_AGENT_ARGS (for example a --model flag).

import { spawn, spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { assertSandbox, bitnob } from "./lib/sandbox.mjs";

const args = process.argv.slice(2);
const flag = (name) => args.includes(name);
const option = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);

const mode = flag("--solutions") ? "solutions" : flag("--no-skill") ? "no-skill" : "skill";
const onlyTask = option("--task");
const includeCostly = flag("--costly");

const root = fileURLToPath(new URL("..", import.meta.url));
const tasksDir = join(root, "evals/tasks");
const skillDir = join(root, "skills/bitnob");

const credentials = {
  BITNOB_CLIENT_ID: process.env.BITNOB_CLIENT_ID,
  BITNOB_CLIENT_SECRET: process.env.BITNOB_CLIENT_SECRET,
  BITNOB_WEBHOOK_SECRET: process.env.BITNOB_WEBHOOK_SECRET || "eval-webhook-secret",
};

// Runs a command and returns { status, stdout, stderr }. Never throws.
function exec(command, commandArgs, { cwd, env = {}, timeout = 180_000, input } = {}) {
  const result = spawnSync(command, commandArgs, {
    cwd,
    env: { PATH: process.env.PATH, HOME: process.env.HOME, ...env },
    encoding: "utf8",
    timeout,
    input,
  });
  return { status: result.status, stdout: result.stdout ?? "", stderr: result.stderr ?? "", error: result.error };
}

// The last line of stdout that parses as JSON.
function lastJson(stdout) {
  const lines = stdout.trim().split("\n").reverse();
  for (const line of lines) {
    try {
      return JSON.parse(line);
    } catch {}
  }
  return undefined;
}

function runAgent(dir, prompt) {
  const command = process.env.EVAL_AGENT_CMD || "claude";
  const extra = (process.env.EVAL_AGENT_ARGS || "").split(" ").filter(Boolean);
  // A bare Read, Glob or Grep rule allows any path. Scope them to the task
  // directory; reads anywhere else are refused. "//" starts an absolute path.
  const inDir = `(/${realpathSync(dir)}/**)`;
  const agentArgs = [
    "-p",
    prompt,
    "--output-format",
    "json",
    "--permission-mode",
    "acceptEdits",
    "--allowedTools",
    `Read${inDir},Write,Edit,Glob${inDir},Grep${inDir},Skill`,
    "--disallowedTools",
    "Bash,WebFetch,WebSearch",
    ...extra,
  ];
  return new Promise((done) => {
    // No Bitnob credentials in the agent's environment.
    const child = spawn(command, agentArgs, { cwd: dir, env: { ...process.env, ...Object.fromEntries(Object.keys(credentials).map((k) => [k, ""])) } });
    let stdout = "";
    child.stdout.on("data", (d) => (stdout += d));
    child.stderr.on("data", () => {});
    const timer = setTimeout(() => child.kill("SIGTERM"), 15 * 60_000);
    child.on("close", (status) => {
      clearTimeout(timer);
      let summary = {};
      try {
        const out = JSON.parse(stdout);
        summary = { turns: out.num_turns, cost_usd: out.total_cost_usd, is_error: out.is_error };
      } catch {}
      done({ status, ...summary });
    });
    child.on("error", (error) => done({ status: -1, error: error.message }));
  });
}

const tasks = readdirSync(tasksDir)
  .filter((id) => !onlyTask || id === onlyTask)
  .sort();

await assertSandbox();

const results = [];
for (const id of tasks) {
  const taskDir = join(tasksDir, id);
  const task = await import(join(taskDir, "check.mjs"));
  if (task.costly && !includeCostly) {
    results.push({ id, result: "skipped", reason: "costly; pass --costly" });
    continue;
  }

  const dir = mkdtempSync(join(tmpdir(), `bitnob-eval-${id}-`));
  const ctx = { dir, credentials, exec, lastJson, bitnob };
  const started = Date.now();
  const entry = { id, mode, dir };
  try {
    const vars = task.setup ? await task.setup(ctx) : {};
    ctx.vars = vars;
    const prompt = readFileSync(join(taskDir, "prompt.md"), "utf8").replace(/\{\{(\w+)\}\}/g, (_, k) => vars[k] ?? `{{${k}}}`);

    if (mode === "solutions") {
      for (const file of readdirSync(taskDir).filter((f) => f.startsWith("solution."))) {
        const target = task.solutionFile ?? file;
        const source = readFileSync(join(taskDir, file), "utf8").replace(/\{\{(\w+)\}\}/g, (_, k) => vars[k] ?? `{{${k}}}`);
        writeFileSync(join(dir, target), source);
      }
    } else {
      if (mode === "skill") {
        mkdirSync(join(dir, ".claude/skills"), { recursive: true });
        cpSync(skillDir, join(dir, ".claude/skills/bitnob"), { recursive: true });
      }
      entry.agent = await runAgent(dir, prompt);
    }

    await task.check(ctx);
    entry.result = "pass";
  } catch (error) {
    entry.result = "fail";
    entry.reason = String(error?.message ?? error).split("\n")[0].slice(0, 300);
  }
  entry.seconds = Math.round((Date.now() - started) / 1000);
  results.push(entry);
  console.log(`${entry.result.padEnd(4)}  ${id}${entry.reason ? `  ${entry.reason}` : ""}`);
}

const passed = results.filter((r) => r.result === "pass").length;
const ran = results.filter((r) => r.result !== "skipped").length;
console.log(`\n${mode}: ${passed}/${ran} passed${results.length > ran ? `, ${results.length - ran} skipped` : ""}`);

const runsDir = join(root, "evals/runs");
if (!existsSync(runsDir)) mkdirSync(runsDir);
writeFileSync(join(runsDir, `${new Date().toISOString().replace(/[:.]/g, "-")}-${mode}.json`), JSON.stringify(results, null, 2));
process.exitCode = passed === ran ? 0 : 1;
