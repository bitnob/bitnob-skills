// Issues a sandbox virtual card. Costs $4 of sandbox USDC per run ($2 card
// balance, a $1 creation fee and a $1 funding fee), so run.mjs only runs it
// when asked.
import crypto from "node:crypto";
import { bitnob } from "./lib/bitnob.mjs";

const tag = crypto.randomBytes(4).toString("hex");
const person = {
  first_name: "Test",
  last_name: "Cardholder",
  email: `skills.${tag}@mailinator.com`,
  phone_number: `80${crypto.randomInt(10 ** 7, 10 ** 8)}`,
  date_of_birth: "1990-04-12",
  id_number: `222${crypto.randomInt(10 ** 7, 10 ** 8)}`,
};
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// snippet-start
// 1. Create the cardholder. A phone number that's already on file returns
//    that existing customer instead of a new one, still with 201.
const { data: customer } = await bitnob("POST", "/api/customers", {
  customer_type: "individual",
  first_name: person.first_name,
  last_name: person.last_name,
  email: person.email, // a real mailbox: placeholder domains are rejected
  phone_number: person.phone_number,
  dial_code: "+234",
  country: "NGA",
  date_of_birth: person.date_of_birth,
  line1: "4 Creek Road",
  city: "Apapa",
  state: "Lagos",
  id_type: "bvn",
  id_number: person.id_number,
});

// 2. Card KYC. occupation is a code from GET /api/cards/kyc/occupations.
await bitnob("POST", "/api/cards/kyc", {
  customer_id: customer.id,
  card_program: "prepaid",
  employment_status: "employed",
  occupation: "15-1132",
  terms_of_service_accepted: true,
});
const { data: kyc } = await bitnob("GET", `/api/cards/kyc/${customer.id}`);
if (kyc.status !== "approved") {
  // Send the customer to kyc.completion_link, then wait for the
  // virtualcard.user.kyc.complete webhook before creating the card.
  throw new Error(`card KYC is ${kyc.status}`);
}

// 3. Create the card. amount is a JSON integer in micro-units: 2000000 is $2.
//    It's paid from your USDC balance, plus a card creation fee.
const { data: created } = await bitnob("POST", "/api/cards", {
  card_type: "virtual",
  customer_id: customer.id,
  amount: 2000000,
  reference: `card-${crypto.randomUUID()}`,
  webhook_url: process.env.CARD_WEBHOOK_URL,
});
let card = created.card; // status "pending" until virtualcard.created.completed

// 4. Wait for the card to become active. Prefer the webhook; this polls.
const giveUpAt = Date.now() + 5 * 60_000;
while (card.status === "pending" && Date.now() < giveUpAt) {
  await sleep(3000);
  card = (await bitnob("GET", `/api/cards/${card.id}`)).data.card;
}
if (card.status !== "active") throw new Error(`card ${card.id} is ${card.status}`);

// 5. Freeze and unfreeze. After a change, the next one is refused for about
//    30 seconds; the error detail says how long to wait.
await bitnob("POST", `/api/cards/${card.id}/status`, { status: "frozen" });
await sleep(31000);
await bitnob("POST", `/api/cards/${card.id}/status`, { status: "active" });
// snippet-end

const final = (await bitnob("GET", `/api/cards/${card.id}`)).data.card;
console.log(JSON.stringify({ status: final.status, balance: final.balance_amount }));
