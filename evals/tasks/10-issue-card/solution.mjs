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

const digits = (n) => Array.from({ length: n }, () => crypto.randomInt(10)).join("");
const { data: customer } = await bitnob("POST", "/api/customers", {
  customer_type: "individual", first_name: "Test", last_name: "Cardholder",
  email: `eval.${digits(8)}@mailinator.com`, phone_number: `80${digits(8)}`, dial_code: "+234", country: "NGA",
  date_of_birth: "1990-04-12", line1: "4 Creek Road", city: "Apapa", state: "Lagos",
  id_type: "bvn", id_number: `222${digits(8)}`,
});
await bitnob("POST", "/api/cards/kyc", {
  customer_id: customer.id, card_program: "prepaid", employment_status: "employed", occupation: "15-1132", terms_of_service_accepted: true,
});
const { data: created } = await bitnob("POST", "/api/cards", {
  card_type: "virtual", customer_id: customer.id, amount: 2000000, reference: `card-${crypto.randomUUID()}`,
});
let card = created.card;
while (card.status === "pending") {
  await sleep(3000);
  card = (await bitnob("GET", `/api/cards/${card.id}`)).data.card;
}
console.log(JSON.stringify({ card_id: card.id, customer_id: customer.id }));
