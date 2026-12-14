import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { collections } from "../src/data/collections.ts";
import { pinnedGameIds } from "../scripts/collectionLocales.mjs";

const IGDB_ID_OFFSET = 10_000_000;

describe("editorial collections", () => {
  it("point at IGDB ids and keep the catalog pins in sync", () => {
    const ids = new Set(collections.flatMap((collection) => collection.games.map((game) => game.id)));
    assert.ok([...ids].every((id) => id > IGDB_ID_OFFSET));
    assert.deepEqual([...pinnedGameIds].sort(), [...ids].sort());
  });

  it("has written text for every game in both locales", () => {
    for (const collection of collections) {
      for (const game of collection.games) {
        assert.ok(game.why.en && game.why.ru, `${collection.slug} ${game.name}`);
      }
    }
  });
});
