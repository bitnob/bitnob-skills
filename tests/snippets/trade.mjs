// Buys 1 USDT with NGN from the sandbox balance (about 1,430 NGN per run).
import crypto from "node:crypto";
import { bitnob } from "./lib/bitnob.mjs";

// snippet-start
const pair = { base_currency: "USDT", quote_currency: "NGN", side: "buy", quantity: "1" };

// 1. Quote. side and quantity are relative to the base currency: this buys
//    1 USDT and pays in NGN. quantity is a decimal string in major units.
const { data: { quote } } = await bitnob("POST", "/api/trading/quotes", pair);
// quote.exchange.send_quantity is what you pay (NGN) and receive_quantity is
// what you get (USDT). Show them, and place the order before quote.expires_at.

// 2. Order with the same fields, the quote_id and your reference.
const reference = `trade-${crypto.randomUUID()}`; // store it before ordering
const { data: { order } } = await bitnob("POST", "/api/trading/orders", {
  ...pair,
  quote_id: quote.id,
  reference,
});
// order.status is "filled" when the trade has executed.
// snippet-end

console.log(JSON.stringify({ status: order.status, filled: order.filled_quantity }));
