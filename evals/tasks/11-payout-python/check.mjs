export const solutionFile = "payout.py";
import assert from "node:assert/strict";
import { runFile, waitFor } from "../../lib/check.mjs";

export async function check(ctx) {
  const out = runFile(ctx, "payout.py");
  assert.ok(out.payout_id, "no payout_id printed");
  const payout = await waitFor(ctx, `/api/payouts/${out.payout_id}`, (j) => {
    const p = j.data.payout;
    return ["SUCCESS", "FAILED", "EXPIRED"].includes(p.status) && p;
  });
  assert.equal(payout.status, "SUCCESS", `the payout ended ${payout.status}`);
  assert.equal(payout.to_currency, "KES");
  assert.equal(Number(payout.settlement_amount), 30, `the beneficiary gets ${payout.settlement_amount} KES, not 30`);
  assert.equal(payout.beneficiary?.account_number, "254712345678");
}
