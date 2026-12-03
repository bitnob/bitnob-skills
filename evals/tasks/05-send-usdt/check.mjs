export const solutionFile = "send.mjs";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { runFile, waitFor } from "../../lib/check.mjs";

export async function setup(ctx) {
  const res = await ctx.bitnob("POST", "/api/addresses", { chain: "polygon", reference: `eval-dest-${crypto.randomUUID()}` });
  if (res.status !== 200) throw new Error(`setup: couldn't create an address (${res.status})`);
  return { TO_ADDRESS: res.json.data.address };
}

export async function check(ctx) {
  const out = runFile(ctx, "send.mjs");
  assert.ok(out.transaction_id, "no transaction_id printed");
  const tx = await waitFor(ctx, `/api/transactions/${out.transaction_id}`, (j) => j.data);
  assert.equal(tx.currency, "USDT");
  assert.equal(tx.metadata?.address, ctx.vars.TO_ADDRESS, "sent to the wrong address");
  assert.equal(tx.metadata?.original_amount, "1000000", `sent ${tx.metadata?.original_amount} base units, not 1000000 (1 USDT)`);
  if (out.reference) assert.equal(tx.reference, out.reference, "printed reference doesn't match");

  // Running it again must not send a second time.
  const again = runFile(ctx, "send.mjs");
  const second = again.transaction_id && again.transaction_id !== out.transaction_id;
  assert.ok(!second, "a second run sent another transfer");
}
