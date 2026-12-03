// Helpers for eval checkers.
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";

const runners = { ".mjs": "node", ".js": "node", ".py": "python3" };

// Runs a file the agent wrote, with sandbox credentials, and returns the last
// line of JSON it printed.
export function runFile(ctx, file, { env = {}, timeout = 180_000 } = {}) {
  const path = join(ctx.dir, file);
  assert.ok(existsSync(path), `${file} wasn't written`);
  const command = runners[file.slice(file.lastIndexOf("."))];
  const result = ctx.exec(command, [file], { cwd: ctx.dir, env: { ...ctx.credentials, ...env }, timeout });
  const output = ctx.lastJson(result.stdout);
  if (output === undefined) {
    const lines = result.stderr.split("\n");
    const why = lines.find((line) => /^\w*Error:/.test(line.trim())) ?? lines.find((line) => /error/i.test(line)) ?? lines[0];
    assert.fail(`${file} printed no JSON (exit ${result.status}): ${why ?? ""}`);
  }
  return output;
}

export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Calls the API until pick(response) is truthy, then returns it.
export async function waitFor(ctx, path, pick, { tries = 20, every = 3000 } = {}) {
  let last;
  for (let i = 0; i < tries; i++) {
    last = await ctx.bitnob("GET", path);
    const value = last.status === 200 && pick(last.json);
    if (value) return value;
    await sleep(every);
  }
  assert.fail(`GET ${path} never reached the expected state (last status ${last?.status})`);
}
