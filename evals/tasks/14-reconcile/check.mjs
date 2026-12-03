export const solutionFile = "report.mjs";
import assert from "node:assert/strict";
import { runFile } from "../../lib/check.mjs";

const decimals = { BTC: 8, USDT: 6, USDC: 6, NGN: 2 };

function toMajor(raw, places) {
  const negative = raw.startsWith("-");
  const digits = raw.replace("-", "").padStart(places + 1, "0");
  const whole = digits.slice(0, digits.length - places);
  const frac = digits.slice(digits.length - places).replace(/0+$/, "");
  return (negative ? "-" : "") + whole + (frac ? `.${frac}` : "");
}

export async function check(ctx) {
  const out = runFile(ctx, "report.mjs");
  assert.ok(Array.isArray(out), "didn't print an array");
  assert.ok(out.length >= 10, `printed ${out.length} rows`);
  const res = await ctx.bitnob("GET", "/api/transactions?limit=50");
  const byId = new Map(res.json.data.transactions.map((t) => [t.transaction_id ?? t.id, t]));
  let compared = 0;
  for (const row of out) {
    const t = byId.get(row.id);
    if (!t || !(t.currency in decimals)) continue;
    compared++;
    const expected = toMajor(String(t.amount), decimals[t.currency]);
    assert.equal(Number(row.amount), Number(expected), `${t.currency} ${t.type}: printed ${row.amount}, expected ${expected}`);
  }
  assert.ok(compared >= 10, `only ${compared} rows matched a transaction ID`);
}
