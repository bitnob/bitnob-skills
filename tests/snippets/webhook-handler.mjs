// Starts the handler, sends it a signed delivery, a replay of the same
// delivery, a tampered one and one whose work fails once, and prints the
// status codes it returned.
import crypto from "node:crypto";
import express from "express";

process.env.BITNOB_WEBHOOK_SECRET ||= "test-webhook-secret";

// Stands in for the app's own work. Fails once when failNext is set.
let failNext = false;
async function handleEvent(event) {
  if (failNext) {
    failNext = false;
    throw new Error(`could not handle ${event.event_id}`);
  }
}

// snippet-start
const app = express();
const handled = new Set(); // use your database in production

function verifyBitnobWebhook(rawBody, signatureHeader, secret) {
  const expected = Buffer.from(crypto.createHmac("sha512", secret).update(rawBody).digest("hex"));
  const received = Buffer.from(String(signatureHeader || ""));
  // Compare byte lengths: timingSafeEqual throws when they differ, and a
  // header with non-ASCII characters has more bytes than characters.
  return received.length === expected.length && crypto.timingSafeEqual(expected, received);
}

// express.raw keeps the exact bytes. Don't use express.json() on this route:
// re-serialized JSON won't match the signature.
app.post("/webhooks/bitnob", express.raw({ type: "*/*" }), async (req, res) => {
  if (!verifyBitnobWebhook(req.body, req.headers["x-bitnob-signature"], process.env.BITNOB_WEBHOOK_SECRET)) {
    return res.sendStatus(401);
  }
  const event = JSON.parse(req.body.toString("utf8"));
  if (handled.has(event.event_id)) return res.sendStatus(200); // already handled
  try {
    // Do the work (credit a deposit, update a payout), or queue it, before
    // you record the event. Reply quickly.
    await handleEvent(event);
  } catch {
    return res.sendStatus(500); // Bitnob retries a 5xx
  }
  handled.add(event.event_id);
  res.sendStatus(200);
});
// snippet-end

const server = app.listen(0);
const url = `http://127.0.0.1:${server.address().port}/webhooks/bitnob`;
const body = JSON.stringify({ event: "deposit.success", event_id: crypto.randomUUID(), data: { amount: "1000000" } });
const sign = (raw) => crypto.createHmac("sha512", process.env.BITNOB_WEBHOOK_SECRET).update(raw).digest("hex");
const post = (raw, signature) =>
  fetch(url, { method: "POST", headers: { "Content-Type": "application/json", "x-bitnob-signature": signature }, body: raw })
    .then((r) => r.status);

const failing = JSON.stringify({ event: "deposit.success", event_id: crypto.randomUUID(), data: { amount: "2000000" } });

const results = {
  signed: await post(body, sign(body)),
  replayed: await post(body, sign(body)),
  tampered: await post(body.replace("1000000", "9000000"), sign(body)),
  reserialized: await post(JSON.stringify(JSON.parse(body), null, 2), sign(body)),
  handledOnce: handled.size === 1,
  nonAsciiSignature: verifyBitnobWebhook(Buffer.from(body), "é".repeat(128), process.env.BITNOB_WEBHOOK_SECRET),
};
// The work fails on the first delivery, so the event must not be recorded
// until the redelivery succeeds.
failNext = true;
results.failed = await post(failing, sign(failing));
results.redelivered = await post(failing, sign(failing));
results.recordedAfterWork = handled.size === 2;
server.close();
console.log(JSON.stringify(results));
