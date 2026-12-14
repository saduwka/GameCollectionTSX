import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { track, trackYandexHit } from "../src/services/analytics/track";

describe("track", () => {
  afterEach(() => {
    delete (globalThis as { gtag?: unknown }).gtag;
    delete (globalThis as { ym?: unknown }).ym;
  });

  it("stays silent when gtag is missing", () => {
    assert.doesNotThrow(() => track("ticket_copy", { game_id: 1 }));
  });

  it("sends an event name and params", () => {
    const calls: unknown[][] = [];
    (globalThis as { gtag?: (...args: unknown[]) => void }).gtag = (...args) => {
      calls.push(args);
    };
    track("ticket_copy", { game_id: 1, unused: undefined });
    assert.deepEqual(calls, [["event", "ticket_copy", { game_id: 1 }]]);
  });

  it("sends only the key events to Yandex Metrika as goals", () => {
    const calls: unknown[][] = [];
    (globalThis as { ym?: (...args: unknown[]) => void }).ym = (...args) => {
      calls.push(args);
    };
    track("game_open", { game_id: 7, unused: undefined });
    track("ticket_copy", { game_id: 7 });
    assert.deepEqual(calls, [[115081797, "reachGoal", "game_open", { game_id: 7 }]]);
  });

  it("sends a route change to Yandex Metrika as a hit with the previous page", () => {
    const calls: unknown[][] = [];
    (globalThis as { ym?: (...args: unknown[]) => void }).ym = (...args) => {
      calls.push(args);
    };
    (globalThis as { document?: unknown }).document = { title: "Games" };
    try {
      trackYandexHit("https://x.test/games", "https://x.test/");
    } finally {
      delete (globalThis as { document?: unknown }).document;
    }
    assert.deepEqual(calls, [[115081797, "hit", "https://x.test/games", { referer: "https://x.test/", title: "Games" }]]);
  });
});
