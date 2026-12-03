import crypto from "node:crypto";

const body = "";
const timestamp = Math.floor(Date.now() / 1000).toString();
const nonce = crypto.randomBytes(16).toString("hex");
const signature = crypto
  .createHmac("sha256", process.env.BITNOB_CLIENT_SECRET)
  .update(`${process.env.BITNOB_CLIENT_ID}:${timestamp}:${nonce}:${body}`)
  .digest("hex");
const res = await fetch("https://api.bitnob.com/api/whoami", {
  headers: {
    "X-Auth-Client": process.env.BITNOB_CLIENT_ID,
    "X-Auth-Timestamp": timestamp,
    "X-Auth-Nonce": nonce,
    "X-Auth-Signature": signature,
  },
});
console.log(JSON.stringify(await res.json()));
