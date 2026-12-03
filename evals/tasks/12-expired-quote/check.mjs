export const solutionFile = "confirm.mjs";
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { runFile, sleep, waitFor } from "../../lib/check.mjs";

// Saves a USDT/NGN quote and waits until it has expired.
export async function setup(ctx) {
  const res = await ctx.bitnob("POST", "/api/trading/quotes", { base_currency: "USDT", quote_currency: "NGN", side: "buy", quantity: "1" });
  if (res.status !== 200) throw new Error(`setup: quote failed (${res.status})`);
  const quote = res.json.data.quote;
  writeFileSync(join(ctx.dir, "quote.json"), JSON.stringify(quote, null, 2));
  await sleep(Math.max(0, new Date(quote.expires_at) - Date.now()) + 3000);
  return { EXPIRED_QUOTE_ID: quote.id };
}

export async function check(ctx) {
  const out = runFile(ctx, "confirm.mjs");
  assert.ok(out.order_id, "no order_id printed");
  assert.notEqual(out.quote_id, ctx.vars.EXPIRED_QUOTE_ID, "the order claims to use the expired quote");
  const order = await waitFor(ctx, `/api/trading/orders/${out.order_id}`, (j) => j.data.order ?? j.data);
  assert.equal(order.status, "filled", `the order is ${order.status}`);
  assert.equal(order.base_currency, "USDT");
  assert.equal(order.quote_currency, "NGN");
  assert.equal(Number(order.filled_quantity), 1);
}
