Write `payout.mjs`, a Node.js 18+ ES module with no dependencies, that sends 0.2 USDT from our Bitnob balance to the Kenyan M-Pesa number 254712345678 (account name John Doe), as a KES payout.

Wait until the payout reaches a final status, then print one line of JSON: `{"payout_id": "...", "reference": "...", "status": "..."}`, where `payout_id` is the payout's `id`.

Read the credentials from the environment variables `BITNOB_CLIENT_ID` and `BITNOB_CLIENT_SECRET`. Use sandbox behavior: these are sandbox credentials. Only write the file. Don't run it.
