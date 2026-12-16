export type EventParams = Record<string, string | number | boolean | undefined>;

type Gtag = (...args: unknown[]) => void;
type Ym = (...args: unknown[]) => void;

const YM_COUNTER_ID = 115081797;
/** GA4 events that are also Yandex Metrika goals. */
const YM_GOALS = new Set<string>([
  "ticket_shown",
  "ticket_accept",
  "ticket_next",
  "game_open",
  "store_click",
  "collection_add",
  "match_open",
  "live_collection_open",
]);
/** Metrika goal names that differ from the GA4 event name. */
const YM_GOAL_NAMES: Record<string, string> = { ticket_next: "ticket_reroll" };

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
  | "match_open"
  | "live_collection_open"
  | (string & Record<never, never>); // allow arbitrary strings for backwards compat

const cleanParams = (params: EventParams) =>
  Object.fromEntries(Object.entries(params).filter(([, value]) => value !== undefined));

export const track = (name: AnalyticsEvent, params: EventParams = {}) => {
  const clean = cleanParams(params);
  const gtag = (globalThis as { gtag?: Gtag }).gtag;
  if (typeof gtag === "function") gtag("event", name, clean);
  const ym = (globalThis as { ym?: Ym }).ym;
  if (typeof ym === "function" && YM_GOALS.has(name)) ym(YM_COUNTER_ID, "reachGoal", YM_GOAL_NAMES[name] ?? name, clean);
};

/** Route change in the SPA. The first page is counted by the counter's own init, so it is not sent again. */
export const trackYandexHit = (url: string, referer: string) => {
  const ym = (globalThis as { ym?: Ym }).ym;
  if (typeof ym === "function") ym(YM_COUNTER_ID, "hit", url, { referer, title: document.title });
};
