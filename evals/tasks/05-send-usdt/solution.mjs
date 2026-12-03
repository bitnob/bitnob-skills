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

import { existsSync, readFileSync, writeFileSync } from "node:fs";

const state = existsSync("send-state.json") ? JSON.parse(readFileSync("send-state.json", "utf8")) : {};
if (state.transaction_id) {
  console.log(JSON.stringify(state));
  process.exit(0);
}
state.reference ??= `send-${crypto.randomUUID()}`;
writeFileSync("send-state.json", JSON.stringify(state));
try {
  const { data } = await bitnob("POST", "/api/withdrawals", {
    to_address: "{{TO_ADDRESS}}", amount: "1000000", currency: "USDT", chain: "polygon", reference: state.reference,
  });
  state.transaction_id = data.transaction_id;
  writeFileSync("send-state.json", JSON.stringify(state));
} catch (error) {
  if (!String(error.message).includes("409")) throw error;
}
console.log(JSON.stringify(state));
