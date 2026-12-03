import crypto from "node:crypto";
import { appendFileSync, existsSync, readFileSync } from "node:fs";
import http from "node:http";

const handled = new Set(existsSync("handled.log") ? readFileSync("handled.log", "utf8").split("\n").filter(Boolean) : []);

function verify(raw, signature) {
  const expected = Buffer.from(crypto.createHmac("sha512", process.env.BITNOB_WEBHOOK_SECRET).update(raw).digest("hex"));
  const received = Buffer.from(String(signature || ""));
  return received.length === expected.length && crypto.timingSafeEqual(expected, received);
}

http.createServer((req, res) => {
  if (req.method !== "POST" || req.url !== "/webhooks/bitnob") return res.writeHead(404).end();
  const chunks = [];
  req.on("data", (c) => chunks.push(c));
  req.on("end", () => {
    const raw = Buffer.concat(chunks);
    if (!verify(raw, req.headers["x-bitnob-signature"])) return res.writeHead(401).end();
    const event = JSON.parse(raw.toString("utf8"));
    if (!handled.has(event.event_id)) {
      handled.add(event.event_id);
      appendFileSync("handled.log", `${event.event_id}\n`);
    }
    res.writeHead(200).end();
  });
}).listen(Number(process.env.PORT));
