import crypto from "node:crypto";

const CLIENT_ID = process.env.BITNOB_CLIENT_ID;
const CLIENT_SECRET = process.env.BITNOB_CLIENT_SECRET;
const BASE_URL = "https://api.bitnob.com";

function signedHeaders(body = "") {
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const nonce = crypto.randomBytes(16).toString("hex");
  const signature = crypto
    .createHmac("sha256", CLIENT_SECRET)
    .update(`${CLIENT_ID}:${timestamp}:${nonce}:${body}`)
    .digest("hex");
  return {
    "X-Auth-Client": CLIENT_ID,
    "X-Auth-Timestamp": timestamp,
    "X-Auth-Nonce": nonce,
    "X-Auth-Signature": signature,
    "Content-Type": "application/json",
  };
}

async function bitnob(method, path, payload) {
  // Serialize once. Sign and send the same string.
  const body = payload === undefined ? "" : JSON.stringify(payload);
  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: signedHeaders(body),
    body: body || undefined,
  });
  // A gateway or proxy error can be an HTML page. Keep the status.
  const text = await res.text();
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(`${method} ${path} returned ${res.status} that isn't JSON`);
  }
}

// GET: sign an empty body.
console.log(JSON.stringify(await bitnob("GET", "/api/whoami")));

// POST: sign the exact JSON string you send.
const result = await bitnob("POST", "/api/addresses/validate", {
  address: "tb1qw508d6qejxtdg4y5r3zarvary0c5xw7kxpjzsx",
  chain: "bitcoin",
});
console.log(JSON.stringify(result));
