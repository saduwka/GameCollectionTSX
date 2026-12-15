import assert from "node:assert/strict";
import test from "node:test";
import {
  LIVE_COLLECTIONS,
  availableLiveCollections,
  isoDay,
  lastDays,
  liveCollectionKey,
} from "../src/services/collections/liveCollections";

const today = new Date("2026-12-15T10:00:00Z");

test("lastDays gives a window ending today", () => {
  assert.equal(lastDays(today, 75), "2026-10-01,2026-12-15");
  assert.equal(isoDay(today), "2026-12-15");
});

test("platform collection needs platforms and uses them", () => {
  assert.ok(!availableLiveCollections([]).some((spec) => spec.id === "my-platform"));
  const [first] = availableLiveCollections([187, 4]);
  assert.equal(first.id, "my-platform");
  assert.equal(first.query({ today, platformIds: [187, 4] }).platforms, "187,4");
});

test("every collection asks for a critic ordering and a window or filter", () => {
  for (const spec of LIVE_COLLECTIONS) {
    const query = spec.query({ today, platformIds: [4] });
    assert.ok(["-metacritic"].includes(query.ordering), spec.id);
    assert.ok(query.dates || query.genres || query.tags || query.platforms, spec.id);
  }
});

test("cache key changes by day and, for the platform list, by platforms", () => {
  const tomorrow = new Date("2026-12-16T10:00:00Z");
  assert.notDeepEqual(liveCollectionKey("fresh", [], today), liveCollectionKey("fresh", [], tomorrow));
  assert.deepEqual(liveCollectionKey("fresh", [4], today), liveCollectionKey("fresh", [187], today));
  assert.notDeepEqual(liveCollectionKey("my-platform", [4], today), liveCollectionKey("my-platform", [187], today));
  assert.deepEqual(liveCollectionKey("my-platform", [4, 187], today), liveCollectionKey("my-platform", [187, 4], today));
});
