import crypto from "node:crypto";
import { bitnob } from "./lib/bitnob.mjs";

// snippet-start
// Check which chains and tokens you can use, and each token's decimals.
const { data: supported } = await bitnob("GET", "/api/addresses/supported-chains");
const polygon = supported.chains.find((c) => c.chain === "polygon");
const usdt = polygon.stablecoins.find((s) => s.symbol === "USDT"); // { symbol, decimals: 6 }

// Give each customer their own address. Store the address with the customer:
// deposits are matched to customers by address.
const { data: address } = await bitnob("POST", "/api/addresses", {
  chain: "polygon",
  reference: `addr-${crypto.randomUUID()}`, // unique, and reused on retry
  label: "customer 1042",
});
// address.address is what you show the payer. address.id looks it up later
// with GET /api/addresses/{id}.
// snippet-end

console.log(JSON.stringify({ decimals: usdt.decimals, status: address.status, address: address.address }));
