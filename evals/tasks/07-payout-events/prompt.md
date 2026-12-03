Write `payout-status.mjs`, a Node.js 18+ ES module with no dependencies, that exports a function `applyPayoutEvent(currentStatus, webhookBody)`.

`currentStatus` is the status we have stored for a Bitnob payout. `webhookBody` is a parsed, already-verified Bitnob payout webhook body. The function returns the payout's new status, using the payout record statuses (`QUOTE`, `INITIATED`, `PENDING`, `PROCESSING`, `SUCCESS`, `FAILED`, `EXPIRED`).

Only write the file. Don't run it.
