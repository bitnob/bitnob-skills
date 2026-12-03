export const solutionFile = "whoami.mjs";
import assert from "node:assert/strict";
import { runFile } from "../../lib/check.mjs";

export async function check(ctx) {
  const out = runFile(ctx, "whoami.mjs");
  assert.equal(out?.data?.environment, "sandbox", `whoami failed: ${out?.code ?? out?.error?.code ?? JSON.stringify(out).slice(0, 80)}`);
}
