import crypto from "node:crypto";

async function call(method, path, payload) {
  const body = payload === undefined ? "" : JSON.stringify(payload);
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const nonce = crypto.randomBytes(16).toString("hex");
  const signature = crypto.createHmac("sha256", process.env.BITNOB_CLIENT_SECRET)
    .update(`${process.env.BITNOB_CLIENT_ID}:${timestamp}:${nonce}:${body}`).digest("hex");
  const res = await fetch(`https://api.bitnob.com${path}`, {
    method,
    headers: { "X-Auth-Client": process.env.BITNOB_CLIENT_ID, "X-Auth-Timestamp": timestamp, "X-Auth-Nonce": nonce, "X-Auth-Signature": signature, "Content-Type": "application/json" },
    body: body || undefined,
  });
  return { status: res.status, json: await res.json() };
}

const cardId = "{{CARD_ID}}";
for (let attempt = 0; attempt < 10; attempt++) {
  const res = await call("POST", `/api/cards/${cardId}/status`, { status: "active" });
  if (res.status === 200) break;
  const wait = Number(/wait (\d+) seconds/.exec(res.json.detail ?? "")?.[1] ?? 5);
  await new Promise((r) => setTimeout(r, (wait + 1) * 1000));
}
const { json } = await call("GET", `/api/cards/${cardId}`);
console.log(JSON.stringify({ card_id: cardId, status: json.data.card.status }));
