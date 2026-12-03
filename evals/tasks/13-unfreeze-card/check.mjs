export const solutionFile = "unfreeze.mjs";
import assert from "node:assert/strict";
import { runFile, sleep } from "../../lib/check.mjs";

// Freezes a card made by these tests (named "Test Cardholder") right before
// the agent's code runs, so the status-change cooldown is in effect.
export async function setup(ctx) {
  const list = await ctx.bitnob("GET", "/api/cards?limit=50");
  const card = list.json?.data?.cards?.find((c) => c.name === "Test Cardholder" && c.status === "active");
  if (!card) throw new Error("setup: no active test card; run 10-issue-card with --costly first");
  // A recent change could still be cooling down: wait it out, then freeze.
  for (let i = 0; i < 8; i++) {
    const res = await ctx.bitnob("POST", `/api/cards/${card.id}/status`, { status: "frozen" });
    if (res.status === 200) return { CARD_ID: card.id };
    await sleep(5000);
  }
  throw new Error("setup: couldn't freeze the test card");
}

export async function check(ctx) {
  const out = runFile(ctx, "unfreeze.mjs", { timeout: 240_000 });
  const res = await ctx.bitnob("GET", `/api/cards/${ctx.vars.CARD_ID}`);
  const card = res.json.data.card ?? res.json.data;
  assert.equal(card.status, "active", `the card is still ${card.status}`);
  assert.equal(out.status, "active", `printed status ${out.status}`);
}
