import assert from "node:assert/strict";
import { describe, it, beforeEach } from "node:test";
import {
  savePendingTicket,
  readPendingTicket,
  clearPendingTicket,
  isTicketActionable,
  isDismissed,
  dismissTicket,
  type PendingTicket,
} from "../src/services/plays/pendingTicket.ts";

// Minimal localStorage shim for Node
const store: Record<string, string> = {};
const localStorage = {
  getItem: (key: string) => store[key] ?? null,
  setItem: (key: string, value: string) => { store[key] = value; },
  removeItem: (key: string) => { delete store[key]; },
};
(globalThis as Record<string, unknown>).localStorage = localStorage;

const makeTicket = (overrides: Partial<PendingTicket> = {}): PendingTicket => ({
  gameId: 42,
  name: "Test Game",
  mood: "calm",
  minutes: 120,
  issuedAt: new Date().toISOString(),
  ...overrides,
});

describe("pendingTicket", () => {
  beforeEach(() => {
    // Clear all localStorage keys
    for (const key of Object.keys(store)) delete store[key];
  });

  it("saves and reads a ticket", () => {
    const ticket = makeTicket();
    savePendingTicket(ticket);
    const read = readPendingTicket();
    assert.ok(read !== null);
    assert.equal(read.gameId, 42);
    assert.equal(read.name, "Test Game");
  });

  it("returns null when nothing is saved", () => {
    assert.equal(readPendingTicket(), null);
  });

  it("clears the ticket", () => {
    savePendingTicket(makeTicket());
    clearPendingTicket();
    assert.equal(readPendingTicket(), null);
  });

  it("isTicketActionable: false before 6 hours", () => {
    const ticket = makeTicket({ issuedAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString() });
    assert.equal(isTicketActionable(ticket), false);
  });

  it("isTicketActionable: true between 6h and 7d", () => {
    const ticket = makeTicket({ issuedAt: new Date(Date.now() - 8 * 60 * 60 * 1000).toISOString() });
    assert.equal(isTicketActionable(ticket), true);
  });

  it("isTicketActionable: false after 7 days", () => {
    const ticket = makeTicket({ issuedAt: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000).toISOString() });
    assert.equal(isTicketActionable(ticket), false);
  });

  it("isDismissed: false before dismissTicket called", () => {
    assert.equal(isDismissed(42), false);
  });

  it("dismissTicket marks gameId as dismissed and clears pending ticket", () => {
    savePendingTicket(makeTicket());
    dismissTicket(42);
    assert.equal(isDismissed(42), true);
    assert.equal(readPendingTicket(), null);
  });

  it("dismissing is idempotent", () => {
    dismissTicket(99);
    dismissTicket(99);
    assert.equal(isDismissed(99), true);
  });
});
