export type EventParams = Record<string, string | number | boolean | undefined>;

type Gtag = (...args: unknown[]) => void;

/** Typed event names used across the app. */
export type AnalyticsEvent =
  | "ticket_shown"
  | "ticket_next"
  | "ticket_widen"
  | "ticket_copy"
  | "ticket_time_select"
  | "ticket_platform_select"
  | "ticket_mood_select"
  | "ticket_accept"
  | "ticket_followup_shown"
  | "ticket_followup_answer"
  | "share_open"
  | "share_complete"
  | "play_logged"
  | "diary_view"
  | "game_open"
  | "collection_open"
  | (string & Record<never, never>); // allow arbitrary strings for backwards compat

export const track = (name: AnalyticsEvent, params: EventParams = {}) => {
  const gtag = (globalThis as { gtag?: Gtag }).gtag;
  if (typeof gtag !== "function") return;
  const clean = Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== undefined),
  );
  gtag("event", name, clean);
};
