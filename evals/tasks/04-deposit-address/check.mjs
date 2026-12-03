export const solutionFile = "address.mjs";
import assert from "node:assert/strict";
import { runFile } from "../../lib/check.mjs";

export async function setup() {
  return { CUSTOMER: String(1000 + Math.floor(Math.random() * 9000)) };
}

export async function check(ctx) {
  const out = runFile(ctx, "address.mjs");
  assert.ok(out.address_id, "no address_id printed");
  const res = await ctx.bitnob("GET", `/api/addresses/${out.address_id}`);
  assert.equal(res.status, 200, `GET address returned ${res.status}`);
  const a = res.json.data;
  assert.equal(a.chain, "polygon", `chain is ${a.chain}`);
  assert.equal(a.address, out.address, "printed address doesn't match");
  assert.equal(a.status, "active");
  assert.equal(a.label, `customer ${ctx.vars.CUSTOMER}`, `label is ${a.label}`);
}
