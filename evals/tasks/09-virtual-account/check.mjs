export const solutionFile = "account.mjs";
import assert from "node:assert/strict";
import { runFile, waitFor } from "../../lib/check.mjs";

export async function check(ctx) {
  const out = runFile(ctx, "account.mjs");
  assert.ok(out.virtual_account_id, "no virtual_account_id printed");
  const res = await ctx.bitnob("GET", `/api/virtual-accounts/${out.virtual_account_id}`);
  assert.equal(res.status, 200, `GET virtual account returned ${res.status}`);
  const account = res.json.data.virtual_account ?? res.json.data;
  assert.equal(account.currency, "NGN");
  if (out.customer_id) assert.equal(account.customer_id, out.customer_id, "printed customer_id doesn't match");
  const credits = await waitFor(ctx, `/api/virtual-accounts/${out.virtual_account_id}/transactions`, (j) =>
    j.data.transactions.filter((t) => t.type === "credit" && t.status === "completed").length);
  assert.ok(credits >= 1, "no simulated deposit");
}
