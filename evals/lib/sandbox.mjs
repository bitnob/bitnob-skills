// Signs Bitnob Business API requests for eval checkers and smoke tests.
// Keep this in step with the Node snippet in skills/bitnob/references/auth.md.
//
// Smoke test: node evals/lib/sandbox.mjs

import crypto from "node:crypto";
import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";

const BASE_URL = "https://api.bitnob.com";

function credentials() {
  const clientId = process.env.BITNOB_CLIENT_ID;
  const clientSecret = process.env.BITNOB_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    throw new Error("Set BITNOB_CLIENT_ID and BITNOB_CLIENT_SECRET (sandbox credentials).");
  }
  return { clientId, clientSecret };
}

export function signedHeaders(body = "") {
  const { clientId, clientSecret } = credentials();
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const nonce = crypto.randomBytes(16).toString("hex");
  const signature = crypto
    .createHmac("sha256", clientSecret)
    .update(`${clientId}:${timestamp}:${nonce}:${body}`)
    .digest("hex");
  return {
    "X-Auth-Client": clientId,
    "X-Auth-Timestamp": timestamp,
    "X-Auth-Nonce": nonce,
    "X-Auth-Signature": signature,
    "Content-Type": "application/json",
  };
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
  } catch {}
  return { status: res.status, json, headers: res.headers, text };
}

// Describes a failed response without printing account data: the error code
// and message from a JSON body, or what kind of server answered otherwise.
function describeFailure({ status, json, headers, text }) {
  if (json) {
    const code = json.code ?? json.error?.code ?? "no code";
    const message = json.message ?? json.detail ?? json.error?.message ?? "";
    return `${status} ${code} ${message}`.trim();
  }
  const server = headers.get("server") ?? "unknown server";
  const type = headers.get("content-type") ?? "no content type";
  const title = text.match(/<title>([^<]*)<\/title>/i)?.[1]?.trim();
  return `${status} from ${server} (${type})${title ? `: ${title}` : ""}`;
}

// Evals and checkers must never run against production.
export async function assertSandbox() {
  const response = await bitnob("GET", "/api/whoami");
  const { status, json } = response;
  if (status !== 200) throw new Error(`whoami returned ${describeFailure(response)}`);
  if (json?.data?.environment !== "sandbox") {
    throw new Error("These credentials are not sandbox credentials. Refusing to run.");
  }
  return json.data;
}

// Compare real paths: a URL escapes spaces and other characters, and the
// script may be run through a symlink.
if (process.argv[1] && realpathSync(fileURLToPath(import.meta.url)) === realpathSync(process.argv[1])) {
  await assertSandbox();
  console.log("whoami ok: sandbox credentials");
}
