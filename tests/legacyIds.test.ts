import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isLegacyGameId, pickIgdbMatch, savedGamePath } from "../src/services/collection/legacyIds.ts";

describe("legacy game ids", () => {
  it("tells RAWG ids from IGDB ids", () => {
    assert.equal(isLegacyGameId(3498), true);
    assert.equal(isLegacyGameId(10_003_498), false);
    assert.equal(isLegacyGameId(0), false);
  });

  it("matches by exact name ignoring case, accents and punctuation", () => {
    const found = pickIgdbMatch("Overcooked! 2", [
      { id: 10_103_342, name: "Overcooked 2", ratings_count: 5 },
      { id: 10_000_001, name: "Overcooked", ratings_count: 900 },
    ]);
    assert.equal(found?.id, 10_103_342);
  });

  it("takes the better known game when two share a name and refuses look-alikes", () => {
    const twins = [
      { id: 10_080_529, name: "Hades", ratings_count: 0 },
      { id: 10_113_112, name: "Hades", ratings_count: 1823 },
      { id: 10_228_525, name: "Hades II", ratings_count: 188 },
    ];
    assert.equal(pickIgdbMatch("Hades", twins)?.id, 10_113_112);
    assert.equal(pickIgdbMatch("Hades III", twins), null);
    assert.equal(pickIgdbMatch("Hades", [{ id: 3, name: "Hades" }]), null);
  });

  it("sends a saved game on an old id to a name search and keeps new ids on their page", () => {
    assert.equal(savedGamePath({ id: 10_003_498, name: "Hades" }), "/game/10003498/");
    assert.equal(savedGamePath({ id: 3498, name: "Hades" }), "/search?query=Hades");
    assert.equal(savedGamePath({ id: 3498, name: "A & B" }), "/search?query=A%20%26%20B");
    assert.equal(savedGamePath({ id: 3498 }), "/game/3498/");
  });
});
