export const solutionFile = "card.mjs";
// Costs $4 of sandbox USDC a run.
export const costly = true;
import assert from "node:assert/strict";
import { runFile, waitFor } from "../../lib/check.mjs";

export async function check(ctx) {
  const out = runFile(ctx, "card.mjs", { timeout: 300_000 });
  assert.ok(out.card_id, "no card_id printed");
  const card = await waitFor(ctx, `/api/cards/${out.card_id}`, (j) => (j.data.card ?? j.data).status !== "pending" && (j.data.card ?? j.data));
  assert.equal(card.status, "active", `the card is ${card.status}`);
  assert.equal(card.card_type, "virtual");
  assert.equal(card.balance_amount, "2000000", `balance is ${card.balance_amount} micro-units, not 2000000 ($2)`);
  if (out.customer_id) assert.equal(card.customer_id, out.customer_id, "printed customer_id doesn't match");
}
