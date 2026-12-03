// Sends a sandbox payout from the USDT balance to a Kenyan M-Pesa number.
import crypto from "node:crypto";
import { bitnob } from "./lib/bitnob.mjs";

// snippet-start
// Create the reference once and store it before the first attempt. Send the
// same one on every retry.
const reference = `payout-${crypto.randomUUID()}`;

// 1. Quote. amount is a decimal string in major units of from_asset.
const quote = await bitnob("POST", "/api/payouts/quotes", {
  from_asset: "USDT",
  to_currency: "KES",
  country: "KE",
  source: "offchain",
  amount: "0.2",
  reference,
  payment_reason: "Invoice payment",
});
const { quote_id, settlement_amount, expires_at } = quote.data.payout;
// Show settlement_amount (what the beneficiary gets, in KES) to your user
// before you continue.

// 2. Initialize with the beneficiary, before expires_at. The fields come from
//    GET /api/payouts/supported-countries/KE.
await bitnob("POST", `/api/payouts/${quote_id}/initialize`, {
  beneficiary: {
    destination_type: "mobile_money",
    network: "mpesa",
    account_name: "John Doe",
    account_number: "254712345678",
    country: "KE",
  },
  reference,
  payment_reason: "Invoice payment",
  callback_url: process.env.PAYOUT_CALLBACK_URL,
});

// 3. Finalize (offchain only). No body. This debits your balance.
const finalized = await bitnob("POST", `/api/payouts/${quote_id}/finalize`);
let payout = finalized.data.payout;

// 4. Track it. Webhooks are the main signal. Polling is the fallback; in
//    production, poll from a scheduled job rather than a loop.
const giveUpAt = Date.now() + 10 * 60_000;
while (!["SUCCESS", "FAILED", "EXPIRED"].includes(payout.status)) {
  if (Date.now() > giveUpAt) {
    // Not final yet. Keep the reference and check again from your scheduled job.
    throw new Error(`payout ${payout.id} is still ${payout.status}`);
  }
  await new Promise((resolve) => setTimeout(resolve, 2000));
  payout = (await bitnob("GET", `/api/payouts/${payout.id}`)).data.payout;
}
// snippet-end

console.log(JSON.stringify({ status: payout.status }));
