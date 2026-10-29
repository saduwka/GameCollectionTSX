// FILE: src/services/match/swipeStore.ts
// Swipe storage: guest and signed-in both use localStorage (cache).
// C5b will sync to Firestore: on login, merge guest swipes into the cloud.

export type SwipeAction = "like" | "dislike";

export interface SwipeRecord {
  gameId: number;
  gameName: string;
  action: SwipeAction;
  genres: string[];
  tags: string[];
  timestamp: number;
  background_image?: string;
}

export const STORAGE_KEY = "gamevening:swipes:v1";
const MAX_RECORDS = 500; // cap unbounded growth

const isBrowser = typeof window !== "undefined";

/** All swipes for the user (newest first). */
export const getAllSwipes = (): SwipeRecord[] => {
  if (!isBrowser) return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed as SwipeRecord[];
  } catch {
    return [];
  }
};

/** Persist the full list (internal). */
const writeAll = (records: SwipeRecord[]) => {
  if (!isBrowser) return;
  try {
    // Trim so storage does not grow forever
    const trimmed = records.slice(0, MAX_RECORDS);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
  } catch {
    // QuotaExceededError / private mode — ignore
  }
};

/** Record a swipe. Replaces any prior swipe for the same game. */
export const recordSwipe = (record: Omit<SwipeRecord, "timestamp">): void => {
  const existing = getAllSwipes();
  const filtered = existing.filter((r) => r.gameId !== record.gameId);
  const next: SwipeRecord[] = [
    { ...record, timestamp: Date.now() },
    ...filtered,
  ];
  writeAll(next);
};

/** Set of already-swiped game ids (for excluding from the pool). */
export const getSwipedIds = (): Set<number> => {
  return new Set(getAllSwipes().map((r) => r.gameId));
};

/** Likes only (for a "what I liked" screen). */
export const getLikedSwipes = (): SwipeRecord[] => {
  return getAllSwipes().filter((r) => r.action === "like");
};

/** Clear the full swipe history. */
export const clearSwipes = (): void => {
  if (!isBrowser) return;
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
};

/** Total swipe count. */
export const getSwipeCount = (): number => getAllSwipes().length;

/** Like count. */
export const getLikeCount = (): number => getLikedSwipes().length;
