import { genreName } from "./normalizeGame";

// IGDB returns genres in no useful order, so the first one can be Puzzle for
// Resident Evil 4 or RPG for God of War. Specific genres win over broad ones.
const PRIORITY = [
  "shooter",
  "role-playing (rpg)",
  "rpg",
  "racing",
  "fighting",
  "strategy",
  "real time strategy (rts)",
  "turn-based strategy (tbs)",
  "simulator",
  "simulation",
  "sport",
  "sports",
  "platformer",
  "platform",
  "hack and slash/beat 'em up",
  "puzzle",
  "action",
  "adventure",
  "indie",
];

const rank = (name: string) => {
  const index = PRIORITY.indexOf(name.toLowerCase());
  return index === -1 ? PRIORITY.length : index;
};

/** Genres that fit almost every game and say little about taste. */
export const BROAD_GENRES = new Set(["action", "adventure", "indie"]);

export const primaryGenre = (genres: unknown[] | undefined): string => {
  const names = (genres ?? []).map(genreName).filter(Boolean);
  if (names.length === 0) return "";
  const specific = names.filter((name) => !BROAD_GENRES.has(name.toLowerCase()));
  const pool = specific.length > 0 ? specific : names;
  return [...pool].sort((a, b) => rank(a) - rank(b))[0];
};
