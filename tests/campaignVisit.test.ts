import assert from "node:assert/strict";
import test from "node:test";
import { isCampaignVisit } from "../src/services/recommendations/campaignVisit";
import { SEED_TICKETS, seedStart } from "../src/data/seedTickets";

test("a utm_source or ticket=1 marks a campaign visit", () => {
  assert.equal(isCampaignVisit("?utm_source=tiktok&utm_medium=social"), true);
  assert.equal(isCampaignVisit("?ticket=1"), true);
  assert.equal(isCampaignVisit("?utm_source="), false);
  assert.equal(isCampaignVisit("?ticket=0"), false);
  assert.equal(isCampaignVisit(""), false);
  assert.equal(isCampaignVisit("?utm_medium=social"), false);
});

test("bundled tickets are complete and start is in range", () => {
  assert.ok(SEED_TICKETS.length >= 3);
  assert.equal(new Set(SEED_TICKETS.map((game) => game.id)).size, SEED_TICKETS.length);
  for (const game of SEED_TICKETS) {
    assert.ok(game.name && game.background_image.startsWith("https://images.igdb.com/"), game.name);
    assert.ok(game.reasons.length > 0, game.name);
  }
  for (const now of [0, 59_999, 60_000, Date.now()]) {
    const start = seedStart(now);
    assert.ok(start >= 0 && start < SEED_TICKETS.length);
  }
});
