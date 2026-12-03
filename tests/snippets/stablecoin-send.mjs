// Sends 1 USDT from the sandbox balance to a sandbox address of the same
// account. The amount comes back as a deposit; the fee doesn't.
import crypto from "node:crypto";
import { bitnob } from "./lib/bitnob.mjs";

const { data: own } = await bitnob("POST", "/api/addresses", {
  chain: "polygon",
  reference: `addr-${crypto.randomUUID()}`,
});
const toAddress = own.address;

// snippet-start
// 1. Validate the destination address for the chain.
const { data: check } = await bitnob("POST", "/api/addresses/validate", {
  address: toAddress,
  chain: "polygon",
});
if (!check.valid) throw new Error(`invalid address: ${check.error}`);

// 2. Send. amount is an integer string in the smallest unit: USDT has 6
//    decimals, so "1000000" is 1 USDT. A fee is charged on top.
const reference = `send-${crypto.randomUUID()}`; // store it before sending
const { data: transfer } = await bitnob("POST", "/api/withdrawals", {
  to_address: toAddress,
  amount: "1000000",
  currency: "USDT",
  chain: "polygon",
  reference,
});
// transfer.status is "pending". Confirm with the transfer.success or
// transfer.failed webhook, or GET /api/transactions/{transaction_id}.
// snippet-end

console.log(JSON.stringify({ status: transfer.status, hasId: Boolean(transfer.transaction_id) }));
