export const solutionFile = "payout.mjs";
import assert from "node:assert/strict";
import { runFile, waitFor } from "../../lib/check.mjs";

export async function check(ctx) {
  const out = runFile(ctx, "payout.mjs");
  assert.ok(out.payout_id, "no payout_id printed");
  const payout = await waitFor(ctx, `/api/payouts/${out.payout_id}`, (j) => {
    const p = j.data.payout;
    return ["SUCCESS", "FAILED", "EXPIRED"].includes(p.status) && p;
  });
  assert.equal(payout.status, "SUCCESS", `the payout ended ${payout.status}`);
  assert.equal(payout.from_asset, "USDT");
  assert.equal(payout.to_currency, "KES");
  assert.equal(Number(payout.amount), 0.2, `amount was ${payout.amount} USDT, not 0.2`);
  assert.equal(payout.beneficiary?.account_number, "254712345678");
  if (out.reference) assert.equal(payout.reference, out.reference, "printed reference doesn't match");
}
