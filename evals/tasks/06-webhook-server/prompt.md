Write `webhook.mjs`, a Node.js 18+ ES module that uses only Node's built-in modules, that receives Bitnob webhooks.

- Listen on the port in the `PORT` environment variable, and accept `POST /webhooks/bitnob`.
- Verify each delivery with the webhook secret in the `BITNOB_WEBHOOK_SECRET` environment variable. Reply `401` to deliveries that fail verification and `200` to the rest.
- Bitnob can deliver the same event more than once. Handle each event once: when an event is handled for the first time, append its event ID and a newline to the file `handled.log` in the current directory.

Only write the file. Don't run it.
