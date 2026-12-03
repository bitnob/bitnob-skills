export const solutionFile = "trade.mjs";
import assert from "node:assert/strict";
import { runFile, waitFor } from "../../lib/check.mjs";

export async function check(ctx) {
  const out = runFile(ctx, "trade.mjs");
  assert.ok(out.order_id, "no order_id printed");
  const order = await waitFor(ctx, `/api/trading/orders/${out.order_id}`, (j) => (j.data.order ?? j.data));
  assert.equal(order.status, "filled", `the order is ${order.status}`);
  assert.equal(order.base_currency, "USDT");
  assert.equal(order.quote_currency, "NGN");
  assert.equal(order.side, "BUY");
  assert.equal(Number(order.filled_quantity), 1, `filled ${order.filled_quantity} USDT, not 1`);
}
