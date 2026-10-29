import { db, auth } from "../../firebase";
import {
  collection,
  doc,
  setDoc,
  getDocs,
  query,
  orderBy,
  limit as fsLimit,
} from "firebase/firestore";
export { tasteStats, type TasteStats } from "./tasteStats";

export interface Play {
  id: string;
  gameId: number;
  platformId?: number;
  platformName?: string;
  genres?: string[];
  playedAt: string; // ISO date string
  source: "ticket" | "manual";
  ticketMood?: string;
  ticketMinutes?: number;
  rating?: number;
  note?: string;
  createdAt: string; // ISO date string
}

const GUEST_KEY = "gamevening.plays.v1";
const COLLECTION_ROOT = "user_collections";

// ── Guest (localStorage) ──────────────────────────────────────────────────────

export const getGuestPlays = (): Play[] => {
  try {
    return JSON.parse(localStorage.getItem(GUEST_KEY) ?? "[]") as Play[];
  } catch {
    return [];
  }
};

export const saveGuestPlay = (play: Play): void => {
  const plays = getGuestPlays();
  plays.unshift(play);
  localStorage.setItem(GUEST_KEY, JSON.stringify(plays.slice(0, 200)));
};

export const clearGuestPlays = (): void => {
  localStorage.removeItem(GUEST_KEY);
};

// ── Firestore helpers ─────────────────────────────────────────────────────────

const playsCol = (uid: string) =>
  collection(db, COLLECTION_ROOT, uid, "plays");

const playDocRef = (uid: string, playId: string) =>
  doc(db, COLLECTION_ROOT, uid, "plays", playId);

// ── Public API ────────────────────────────────────────────────────────────────

/** Log a play session for the current user (or store in localStorage for guests). */
export const logPlay = async (
  play: Omit<Play, "id" | "createdAt">,
): Promise<Play> => {
  const now = new Date().toISOString();
  const id = crypto.randomUUID();
  const full: Play = { ...play, id, createdAt: now };

  const user = auth.currentUser;
  if (!user) {
    saveGuestPlay(full);
    return full;
  }

  await setDoc(playDocRef(user.uid, id), full);
  return full;
};

/** Fetch plays for a user (own = includes guest fallback; other uid = public). */
export const getUserPlays = async (
  uid?: string,
  count = 50,
): Promise<Play[]> => {
  const effectiveUid = uid ?? auth.currentUser?.uid;
  if (!effectiveUid) return getGuestPlays().slice(0, count);

  const ref = playsCol(effectiveUid);
  const snap = await getDocs(
    query(ref, orderBy("playedAt", "desc"), fsLimit(count)),
  );
  return snap.docs.map((d) => d.data() as Play);
};

/** On login: push guest plays to Firestore then clear localStorage. */
export const mergeGuestPlays = async (): Promise<void> => {
  const user = auth.currentUser;
  if (!user) return;
  const guests = getGuestPlays();
  if (guests.length === 0) return;

  for (const play of guests) {
    await setDoc(playDocRef(user.uid, play.id), play);
  }
  clearGuestPlays();
};
