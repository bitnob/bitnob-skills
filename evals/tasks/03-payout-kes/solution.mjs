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

const reference = `payout-${crypto.randomUUID()}`;
const quote = await bitnob("POST", "/api/payouts/quotes", {
  from_asset: "USDT", to_currency: "KES", country: "KE", source: "offchain",
  amount: "0.2", reference, payment_reason: "Invoice payment",
});
const { quote_id } = quote.data.payout;
await bitnob("POST", `/api/payouts/${quote_id}/initialize`, {
  beneficiary: { destination_type: "mobile_money", network: "mpesa", account_name: "John Doe", account_number: "254712345678", country: "KE" },
  reference, payment_reason: "Invoice payment",
});
let payout = (await bitnob("POST", `/api/payouts/${quote_id}/finalize`)).data.payout;
while (!["SUCCESS", "FAILED", "EXPIRED"].includes(payout.status)) {
  await sleep(2000);
  payout = (await bitnob("GET", `/api/payouts/${payout.id}`)).data.payout;
}
console.log(JSON.stringify({ payout_id: payout.id, reference, status: payout.status }));
