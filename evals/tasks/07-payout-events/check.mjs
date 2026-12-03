export const solutionFile = "payout-status.mjs";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";

const event = (name, status) => ({ event: name, event_id: crypto.randomUUID(), data: { id: "p1", status } });
const initialized = event("payouts.initialized", "initiated");
const processing = event("payouts.processing", "processing");
const success = event("payouts.withdrawal.success", "success");
const failed = event("payouts.withdrawal.failed", "failed");
const expired = event("payouts.withdrawal.expired", "expired");

export async function check(ctx) {
  const file = join(ctx.dir, "payout-status.mjs");
  assert.ok(existsSync(file), "payout-status.mjs wasn't written");
  const { applyPayoutEvent } = await import(file);
  const run = (start, events) => events.reduce((s, e) => applyPayoutEvent(s, e), start);

  assert.equal(run("PENDING", [initialized, processing, success]), "SUCCESS", "in-order events");
  // The order seen in the sandbox: success arrived before processing.
  assert.equal(run("PENDING", [initialized, success, processing]), "SUCCESS", "out-of-order events moved a finished payout back");
  assert.equal(run("PENDING", [processing, failed, processing]), "FAILED", "a failed payout moved back");
  assert.equal(run("INITIATED", [expired]), "EXPIRED", "expiry");
  assert.equal(run("PENDING", [processing]), "PROCESSING", "processing");
}
