import assert from "node:assert/strict";
import test from "node:test";
import { namedStores } from "../src/services/games/storeNames.ts";

test("names official stores from the game payload when the stores endpoint has no name", () => {
  const stores = namedStores(
    [
      { id: 1, url: "", store: { id: 1, name: "Steam", slug: "steam", domain: "store.steampowered.com" } },
      { id: 2, url: "", store: { id: 3, name: "PlayStation Store", slug: "playstation-store" } },
      { id: 3, url: "", store: { id: 2, name: "Xbox Store", slug: "xbox-store" } },
    ],
    [
      { id: 10, game_id: 3498, store_id: 1, url: "https://store.steampowered.com/app/1" },
      { id: 11, store_id: 3, url: "https://store.playstation.com/game" },
      { id: 12, store_id: 2, url: "https://www.xbox.com/game" },
    ],
  );

  assert.deepEqual(stores.map((store) => store.store.name), ["Steam", "PlayStation Store", "Xbox Store"]);
  assert.equal(stores[0].url, "https://store.steampowered.com/app/1");
});

test("falls back to the confirmed store id dictionary", () => {
  const stores = namedStores([], [{ id: 1, store_id: 5, url: "https://www.gog.com/game" }]);
  assert.equal(stores[0].store.name, "GOG");
});
