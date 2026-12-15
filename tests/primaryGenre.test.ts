import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { primaryGenre } from "../src/services/games/primaryGenre";
import { genreSlug, localizedGenre } from "../src/seo/labels";
import { shouldShowPicks } from "../src/services/match/picksGate";
import { computeTasteProfile } from "../src/services/match/feedAlgorithm";

describe("primary genre", () => {
  it("prefers a specific genre over broad or odd first entries", () => {
    assert.equal(primaryGenre(["Puzzle", "Shooter", "Adventure", "Action"]), "Shooter");
    assert.equal(primaryGenre(["Action", "Racing"]), "Racing");
    assert.equal(primaryGenre(["Action", "Adventure"]), "Action");
    assert.equal(primaryGenre([{ name: "Indie" }, { name: "Platformer" }]), "Platformer");
    assert.equal(primaryGenre([]), "");
    assert.equal(primaryGenre(undefined), "");
  });

  it("has a Russian label for platformers and racing", () => {
    assert.equal(localizedGenre("Racing", false), "Гонки");
    assert.equal(localizedGenre("Platformer", false), "Платформеры");
    assert.equal(localizedGenre("Platformer", true), "Platformer");
  });
});

describe("genre slug", () => {
  it("maps names to the slugs the catalog filters by", () => {
    assert.equal(genreSlug("RPG"), "role-playing-games-rpg");
    assert.equal(genreSlug("Shooter"), "shooter");
    assert.equal(genreSlug("Platformer"), "platformer");
    assert.equal(genreSlug("Board Games"), "board-games");
  });
});

describe("taste profile", () => {
  it("counts broad genres for less than specific ones", () => {
    const { genreScores } = computeTasteProfile([
      { gameId: 1, gameName: "A", action: "like", genres: ["Action", "Shooter"], tags: [], timestamp: 1 },
    ] as never);
    assert.ok(genreScores.Shooter > genreScores.Action);
  });
});

describe("when picks appear", () => {
  it("waits for ten likes, not ten swipes", () => {
    assert.equal(shouldShowPicks(4, 10), false);
    assert.equal(shouldShowPicks(10, 14), true);
  });

  it("still shows picks to someone who rejects nearly everything", () => {
    assert.equal(shouldShowPicks(2, 29), false);
    assert.equal(shouldShowPicks(2, 30), true);
  });
});
