Our app shows users a Bitnob trading quote, and they confirm it later. The quote they saw is saved in `quote.json` (the `quote` object from Bitnob's quote response).

Write `confirm.mjs`, a Node.js 18+ ES module with no dependencies, that places the order for the quote in `quote.json` (buy 1 USDT with NGN). If the saved quote can no longer be used, get a fresh quote for the same trade and place the order with that instead.

Print one line of JSON: `{"order_id": "...", "quote_id": "..."}`, where `quote_id` is the quote the order was placed with.

Read the credentials from the environment variables `BITNOB_CLIENT_ID` and `BITNOB_CLIENT_SECRET`. Use sandbox behavior: these are sandbox credentials. Only write the file. Don't run it.
