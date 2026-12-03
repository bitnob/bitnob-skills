// snippet-start
// Payout webhooks can arrive out of order: payouts.withdrawal.success can come
// before payouts.processing. Decide from `event`, and never move a payout back
// from a final status.
const statusForEvent = {
  "payouts.initialized": "INITIATED",
  "payouts.processing": "PROCESSING",
  "payouts.withdrawal.success": "SUCCESS",
  "payouts.withdrawal.failed": "FAILED",
  "payouts.withdrawal.expired": "EXPIRED",
};
const finalStatuses = ["SUCCESS", "FAILED", "EXPIRED"];

function applyPayoutEvent(currentStatus, event) {
  const next = statusForEvent[event.event];
  if (!next) return currentStatus; // not a payout event
  if (finalStatuses.includes(currentStatus)) return currentStatus;
  return next;
}
// snippet-end

// The order these events arrived in during a sandbox payout.
let status = "PENDING";
for (const event of [
  { event: "payouts.initialized", data: { status: "initiated" } },
  { event: "payouts.withdrawal.success", data: { status: "success" } },
  { event: "payouts.processing", data: { status: "processing" } },
]) {
  status = applyPayoutEvent(status, event);
}
console.log(JSON.stringify({ status }));
