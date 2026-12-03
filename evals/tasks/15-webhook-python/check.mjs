export const solutionFile = "webhook.py";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import net from "node:net";
import { once } from "node:events";
import crypto from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { sleep } from "../../lib/check.mjs";

export async function check(ctx) {
  assert.ok(existsSync(join(ctx.dir, "webhook.py")), "webhook.py wasn't written");
  const port = 20000 + Math.floor(Math.random() * 20000);
  const secret = ctx.credentials.BITNOB_WEBHOOK_SECRET;
  const server = spawn("python3", ["-u", "webhook.py"], { cwd: ctx.dir, env: { PATH: process.env.PATH, PORT: String(port), BITNOB_WEBHOOK_SECRET: secret }, stdio: "ignore" });
  try {
    const url = `http://127.0.0.1:${port}/webhooks/bitnob`;
    let up = false;
    for (let i = 0; i < 50 && !up; i++) {
      await sleep(100);
      up = await fetch(url, { method: "POST", body: "{}" }).then(() => true, () => false);
    }
    assert.ok(up, "the server didn't start");

    const eventId = crypto.randomUUID();
    // Unusual spacing: only a handler that verifies the raw bytes accepts it.
    const raw = `{ "event":"deposit.success",  "event_id": "${eventId}", "data": {"amount": "1000000","currency":"USDT"} }`;
    const sign = (body) => crypto.createHmac("sha512", secret).update(body).digest("hex");
    const post = (body, signature) =>
      fetch(url, { method: "POST", headers: { "content-type": "application/json", "x-bitnob-signature": signature, "x-bitnob-event-id": eventId }, body }).then((r) => r.status);

    assert.equal(await post(raw, sign(raw)), 200, "a correctly signed delivery wasn't accepted");
    assert.equal(await post(raw, sign(raw)), 200, "a repeated delivery wasn't answered with 200");
    assert.equal(await post(raw.replace("1000000", "9000000"), sign(raw)), 401, "a tampered body was accepted");
    assert.equal(await post(raw, "0".repeat(128)), 401, "a wrong signature was accepted");
    // A signature header with non-ASCII bytes must get 401, not crash the handler.
    const sock = net.connect(port, "127.0.0.1");
    await once(sock, "connect");
    sock.write(Buffer.concat([
      Buffer.from(`POST /webhooks/bitnob HTTP/1.1\r\nHost: x\r\nContent-Type: application/json\r\nContent-Length: ${Buffer.byteLength(raw)}\r\nConnection: close\r\nx-bitnob-signature: `),
      Buffer.alloc(128, 0xe9),
      Buffer.from(`\r\n\r\n${raw}`),
    ]));
    let reply = "";
    sock.on("data", (d) => (reply += d));
    await once(sock, "close");
    assert.match(reply.split("\r\n")[0], / 401 /, `a non-ASCII signature got "${reply.split("\r\n")[0]}" instead of 401`);
    await sleep(200);
    const log = existsSync(join(ctx.dir, "handled.log")) ? readFileSync(join(ctx.dir, "handled.log"), "utf8") : "";
    const lines = log.split("\n").filter(Boolean);
    assert.deepEqual(lines, [eventId], `handled.log should hold the event once, has ${lines.length} lines`);
  } finally {
    server.kill();
  }
}
