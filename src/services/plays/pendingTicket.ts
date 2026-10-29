export interface PendingTicket {
  gameId: number;
  name?: string;
  mood: string;
  minutes: number;
  issuedAt: string; // ISO date string
  cover?: string;
  genres?: string[];
  platformId?: number;
  platformName?: string;
}

const KEY = "gamevening.pending_ticket.v1";
const DISMISSED_KEY = "gamevening.dismissed_tickets.v1";

const SIX_HOURS_MS = 6 * 60 * 60 * 1000;
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

// ── Storage ───────────────────────────────────────────────────────────────────

export const savePendingTicket = (ticket: PendingTicket): void => {
  localStorage.setItem(KEY, JSON.stringify(ticket));
};

export const readPendingTicket = (): PendingTicket | null => {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    return JSON.parse(raw) as PendingTicket;
  } catch {
    return null;
  }
};

export const clearPendingTicket = (): void => {
  localStorage.removeItem(KEY);
};

// ── Time window ───────────────────────────────────────────────────────────────

/** Returns true if the ticket is between 6 hours and 7 days old. */
export const isTicketActionable = (
  ticket: PendingTicket,
  now = Date.now(),
): boolean => {
  const age = now - new Date(ticket.issuedAt).getTime();
  return age >= SIX_HOURS_MS && age <= SEVEN_DAYS_MS;
};

// ── Dismiss set ───────────────────────────────────────────────────────────────

export const isDismissed = (gameId: number): boolean => {
  try {
    const ids = JSON.parse(
      localStorage.getItem(DISMISSED_KEY) ?? "[]",
    ) as number[];
    return ids.includes(gameId);
  } catch {
    return false;
  }
};

export const dismissTicket = (gameId: number): void => {
  try {
    const ids = JSON.parse(
      localStorage.getItem(DISMISSED_KEY) ?? "[]",
    ) as number[];
    if (!ids.includes(gameId)) {
      ids.push(gameId);
      localStorage.setItem(DISMISSED_KEY, JSON.stringify(ids.slice(-100)));
    }
  } catch {
    // ignore parse errors
  }
  clearPendingTicket();
};
