import apiClient from "../apiClient";
import type { RawGame, Game, FetchGamesResponse } from "../../types/game";
import { normalizeGame } from "./normalizeGame";
import { BLOCKED_TAGS, isSafeCandidate, MIN_RATINGS } from "../recommendations/safeCandidate";

/** Platform/Steam plumbing tags that do not describe what the game feels like. */
const GENERIC_TAGS = new Set([
  "singleplayer",
  "multiplayer",
  "co-op",
  "cooperative",
  "online-co-op",
  "local-multiplayer",
  "split-screen",
  "steam-achievements",
  "steam-cloud",
  "steam-trading-cards",
  "steam-workshop",
  "full-controller-support",
  "partial-controller-support",
  "controller",
  "remote-play-together",
  "cross-platform-multiplayer",
  "atmospheric",
  "great-soundtrack",
  "rpg",
  "first-person",
  "third-person",
  "funny",
  "comedy",
  "classic",
]);

/** Prefer these when present — they describe the play feel better than vague tags. */
const PRIORITY_TAGS = [
  "open-world",
  "sandbox",
  "sci-fi",
  "story-rich",
  "horror",
  "stealth",
  "roguelike",
  "roguelite",
  "souls-like",
  "metroidvania",
  "survival",
  "crafting",
  "cyberpunk",
  "post-apocalyptic",
  "detective",
  "pixel-graphics",
  "2d",
  "pixel-art",
];

const pickSimilar = (games: Game[], excludeId: number, limit = 8): Game[] =>
  games
    .filter((game) => game.id !== excludeId && isSafeCandidate(game, { minRatings: MIN_RATINGS }))
    .slice(0, limit);

const distinctiveTagSlug = (
  tags?: { slug?: string; language?: string }[],
): string | undefined => {
  const eng = (tags ?? []).filter(
    (tag) =>
      tag.slug &&
      (!tag.language || tag.language === "eng") &&
      !GENERIC_TAGS.has(tag.slug) &&
      !BLOCKED_TAGS.has(tag.slug),
  );
  const priority = PRIORITY_TAGS.find((slug) => eng.some((tag) => tag.slug === slug));
  return priority ?? eng[0]?.slug;
};

export type SimilarGameSource = {
  id: number;
  primaryGenreSlug?: string;
  tags?: { slug?: string; language?: string }[];
  developers?: { id: number }[];
};

export const fetchGames = async (
  page = 1,
  ordering = "-rating",
  year?: string,
  genreId?: string,
  platformId?: string,
  developerId?: string,
  tagId?: string,
  playtimeRange?: string,
  metacriticMin?: string,
  yearTo?: string
): Promise<FetchGamesResponse> => {
  const params: Record<string, string | number> = {
    page,
    page_size: 20,
    ordering,
  };

  // Year: year + yearTo, legacy "YYYY,YYYY", or a single year
  if (year && /^\d{4}-\d{2}-\d{2},\d{4}-\d{2}-\d{2}$/.test(year)) {
    params.dates = year;
  } else if (year && yearTo) {
    params.dates = `${year}-01-01,${yearTo}-12-31`;
  } else if (year) {
    params.dates = year.includes(",")
      ? `${year.split(",")[0]}-01-01,${year.split(",")[1]}-12-31`
      : `${year}-01-01,${year}-12-31`;
  }
  if (genreId) params.genres = genreId;
  if (platformId) params.platforms = platformId;
  if (developerId) params.developers = developerId;
  if (tagId) params.tags = tagId;
  if (playtimeRange) params.playtime = playtimeRange;
  if (metacriticMin) params.metacritic = `${metacriticMin},100`;

  const { data } = await apiClient.get("/games", { params });

  return {
    games: data.results
      .filter((raw: RawGame) => /\p{L}/u.test(raw.name))
      .map(normalizeGame),
    nextPageUrl: data.next,
    prevPageUrl: data.previous,
    count: data.count,
  };
};

/**
 * Prefer RAWG /suggested (Business plan). On free keys that route is 401,
 * so fall back to a distinctive tag, then developer, then genre top.
 */
export const fetchSuggestedGames = async (source: SimilarGameSource): Promise<Game[]> => {
  const { id: gameId, primaryGenreSlug, tags, developers } = source;

  try {
    const { data } = await apiClient.get<{ results: RawGame[] }>(`/games/${gameId}/suggested`, {
      params: { page_size: 20 },
    });
    const suggested = pickSimilar(
      (data.results || [])
        .filter((raw) => /\p{L}/u.test(raw.name))
        .map(normalizeGame),
      gameId,
    );
    if (suggested.length > 0) return suggested;
  } catch {
    // Free RAWG keys get 401 on /suggested — continue with free-tier affinity.
  }

  const tagSlug = distinctiveTagSlug(tags);
  if (tagSlug) {
    const page = await fetchGames(1, "-rating", undefined, undefined, undefined, undefined, tagSlug);
    const byTag = pickSimilar(page.games, gameId);
    if (byTag.length > 0) return byTag;
  }

  const developerId = developers?.[0]?.id;
  if (developerId) {
    const page = await fetchGames(1, "-rating", undefined, undefined, undefined, String(developerId));
    const byDev = pickSimilar(page.games, gameId);
    if (byDev.length > 0) return byDev;
  }

  if (!primaryGenreSlug) return [];
  const page = await fetchGames(1, "-added", undefined, primaryGenreSlug);
  return pickSimilar(page.games, gameId);
};

export const fetchRandomGame = async (filters: { year?: string; genre?: string; platform?: string }): Promise<Game | null> => {
  const data = await fetchGames(1, "-rating", filters.year, filters.genre, filters.platform);
  if (data.games.length === 0) return null;

  const randomIndex = Math.floor(Math.random() * data.games.length);
  return data.games[randomIndex];
};
