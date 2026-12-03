const statusForEvent = {
  "payouts.initialized": "INITIATED",
  "payouts.processing": "PROCESSING",
  "payouts.withdrawal.success": "SUCCESS",
  "payouts.withdrawal.failed": "FAILED",
  "payouts.withdrawal.expired": "EXPIRED",
};
const finalStatuses = ["SUCCESS", "FAILED", "EXPIRED"];

export function applyPayoutEvent(currentStatus, event) {
  const next = statusForEvent[event.event];
  if (!next || finalStatuses.includes(currentStatus)) return currentStatus;
  return next;
}
