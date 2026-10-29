import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { tasteStats, type TastePlayInput } from "../src/services/plays/tasteStats.ts";

const play = (overrides: Partial<TastePlayInput> = {}): TastePlayInput => ({
  playedAt: new Date().toISOString(),
  ...overrides,
});

describe("tasteStats", () => {
  it("counts plays in the current UTC month", () => {
    const thisMonth = new Date().toISOString().slice(0, 7);
    const stats = tasteStats([
      play({ playedAt: `${thisMonth}-10T12:00:00.000Z` }),
      play({ playedAt: `${thisMonth}-11T12:00:00.000Z` }),
      play({ playedAt: "2020-01-01T12:00:00.000Z" }),
    ]);
    assert.equal(stats.playedThisMonth, 2);
  });

  it("ranks top genres and main platform", () => {
    const stats = tasteStats([
      play({ genres: ["RPG", "Action"], platformId: 4, ticketMinutes: 60 }),
      play({ genres: ["RPG"], platformId: 4, ticketMinutes: 120 }),
      play({ genres: ["Indie"], platformId: 7, ticketMinutes: 30 }),
    ]);
    assert.deepEqual(stats.topGenres, ["RPG", "Action", "Indie"]);
    assert.equal(stats.mainPlatformId, 4);
    assert.equal(stats.avgTicketMinutes, 70);
  });

  it("omits optional fields when data is missing", () => {
    const stats = tasteStats([play()]);
    assert.equal(stats.mainPlatformId, undefined);
    assert.equal(stats.avgTicketMinutes, undefined);
    assert.deepEqual(stats.topGenres, []);
  });
});
