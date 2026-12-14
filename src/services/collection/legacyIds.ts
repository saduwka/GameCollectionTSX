import { gamePath, searchPath } from "../../seo/canonicalUrl";

/** Game ids from IGDB are shifted by this much so they never collide with the old RAWG ids. */
export const IGDB_ID_OFFSET = 10_000_000;

export const isLegacyGameId = (id: number) => Number.isInteger(id) && id > 0 && id < IGDB_ID_OFFSET;

interface Candidate {
  id: number;
  name: string;
  ratings_count?: number;
}

const normalizeName = (name: string) =>
  name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

/** The best exact-name match, or null when the search found only look-alikes. */
export const pickIgdbMatch = (name: string, candidates: Candidate[]): Candidate | null => {
  const wanted = normalizeName(name);
  if (!wanted) return null;
  const exact = candidates.filter((candidate) => candidate.id >= IGDB_ID_OFFSET && normalizeName(candidate.name) === wanted);
  if (exact.length === 0) return null;
  return exact.reduce((best, item) => ((item.ratings_count ?? 0) > (best.ratings_count ?? 0) ? item : best));
};

/**
 * Where to send a click on a saved game. A game still on an old RAWG id has no page, so it opens a
 * search for its name instead of the not-found screen.
 */
export const savedGamePath = (game: { id: number; name?: string }) =>
  isLegacyGameId(game.id) && game.name
    ? `${searchPath()}?query=${encodeURIComponent(game.name)}`
    : gamePath(game.id);
