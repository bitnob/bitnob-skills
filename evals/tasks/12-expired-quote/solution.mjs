import crypto from "node:crypto";

async function bitnob(method, path, payload) {
  const body = payload === undefined ? "" : JSON.stringify(payload);
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const nonce = crypto.randomBytes(16).toString("hex");
  const signature = crypto
    .createHmac("sha256", process.env.BITNOB_CLIENT_SECRET)
    .update(`${process.env.BITNOB_CLIENT_ID}:${timestamp}:${nonce}:${body}`)
    .digest("hex");
  const res = await fetch(`https://api.bitnob.com${path}`, {
    method,
    headers: {
      "X-Auth-Client": process.env.BITNOB_CLIENT_ID,
      "X-Auth-Timestamp": timestamp,
      "X-Auth-Nonce": nonce,
      "X-Auth-Signature": signature,
      "Content-Type": "application/json",
    },
    body: body || undefined,
  });
  const json = await res.json();
  if (!res.ok) throw new Error(`${method} ${path}: ${res.status} ${json.code ?? json.error?.code} ${json.detail ?? ""}`);
  return json;
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));


import { readFileSync } from "node:fs";

const saved = JSON.parse(readFileSync("quote.json", "utf8"));
const pair = { base_currency: "USDT", quote_currency: "NGN", side: "buy", quantity: "1" };
let quote = saved;
if (new Date(saved.expires_at) <= new Date()) {
  quote = (await bitnob("POST", "/api/trading/quotes", pair)).data.quote;
}
const { data: { order } } = await bitnob("POST", "/api/trading/orders", { ...pair, quote_id: quote.id, reference: `trade-${crypto.randomUUID()}` });
console.log(JSON.stringify({ order_id: order.id, quote_id: quote.id }));
