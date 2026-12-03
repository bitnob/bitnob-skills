Write `send.mjs`, a Node.js 18+ ES module with no dependencies, that sends exactly 1 USDT from our Bitnob balance to the Polygon address `{{TO_ADDRESS}}`. It must be safe to run again after a timeout without sending twice, so store whatever it needs in a file next to it.

Print one line of JSON: `{"transaction_id": "...", "reference": "..."}`.

Read the credentials from the environment variables `BITNOB_CLIENT_ID` and `BITNOB_CLIENT_SECRET`. Use sandbox behavior: these are sandbox credentials. Only write the file. Don't run it.
