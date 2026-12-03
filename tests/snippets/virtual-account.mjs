// Opens a sandbox NGN virtual account for a new customer and simulates a
// deposit into it. Free to run.
import crypto from "node:crypto";
import { bitnob } from "./lib/bitnob.mjs";

const tag = crypto.randomBytes(4).toString("hex");
const { data: customer } = await bitnob("POST", "/api/customers", {
  customer_type: "individual",
  first_name: "Test",
  last_name: "Account",
  email: `skills.va.${tag}@mailinator.com`,
  phone_number: `80${crypto.randomInt(10 ** 7, 10 ** 8)}`,
  dial_code: "+234",
  country: "NGA",
  date_of_birth: "1990-04-12",
  line1: "4 Creek Road",
  city: "Apapa",
  state: "Lagos",
  id_type: "bvn",
  id_number: `222${crypto.randomInt(10 ** 7, 10 ** 8)}`,
});

// snippet-start
// 1. Open the account. Reusing a reference returns the same account; a new
//    reference for the same customer opens a second one.
const { data: { virtual_account: account } } = await bitnob("POST", "/api/virtual-accounts", {
  customer_id: customer.id,
  currency: "NGN",
  reference: `va-${crypto.randomUUID()}`, // one per account, stored before the call
});
// Show account.account_number, account.bank_name and account.account_name
// to your customer.

// 2. Sandbox only: simulate a bank transfer in. Each simulated deposit
//    credits ₦10,000 ("1000000" kobo), and the sandbox allows ₦100,000 of
//    them an hour. It takes no body.
await bitnob("POST", `/api/virtual-accounts/${account.id}/simulate-deposit`);

// 3. Credit your customer from the virtual_account.deposit.success webhook,
//    and reconcile against the account's transactions.
const { data: { transactions } } = await bitnob("GET", `/api/virtual-accounts/${account.id}/transactions`);
// snippet-end

console.log(JSON.stringify({ status: account.status, deposits: transactions.map((t) => [t.type, t.amount, t.status]) }));
