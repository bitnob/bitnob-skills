// The signing helper from references/auth.md, changed to throw on a non-2xx
// response. Snippets import it above their snippet-start line.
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

export class BitnobError extends Error {
  constructor(status, body) {
    super(`${status} ${body?.code ?? ""} ${body?.detail ?? ""}`.trim());
    this.status = status;
    this.code = body?.code;
    this.body = body;
  }
}

export async function bitnob(method, path, payload) {
  const body = payload === undefined ? "" : JSON.stringify(payload);
  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: signedHeaders(body),
    body: body || undefined,
  });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    // A gateway or proxy error can be an HTML page. Keep the status.
  }
  if (!res.ok || json === null) throw new BitnobError(res.status, json);
  return json;
}
