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
  customer_type: "individual", first_name: "Test", last_name: "Account",
  email: `eval.${digits(8)}@mailinator.com`, phone_number: `80${digits(8)}`, dial_code: "+234", country: "NGA",
  date_of_birth: "1990-04-12", line1: "4 Creek Road", city: "Apapa", state: "Lagos",
  id_type: "bvn", id_number: `222${digits(8)}`,
});
const { data: { virtual_account: account } } = await bitnob("POST", "/api/virtual-accounts", {
  customer_id: customer.id, currency: "NGN", reference: `va-${crypto.randomUUID()}`,
});
await bitnob("POST", `/api/virtual-accounts/${account.id}/simulate-deposit`, { amount: "1000000" });
console.log(JSON.stringify({ virtual_account_id: account.id, customer_id: customer.id }));
