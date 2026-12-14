import { GENRES, PLATFORMS, TAG_FIELDS, genreByToken, platformByIgdbId, platformByRawgId, toPublicId, type IgdbField } from "./catalog";
import { igdbQuery, type IgdbEnv } from "./client";

const GAME_TYPES = "(0,8,9)"; // main game, remake, remaster: no DLC, bundles or editions
export const FIELDS = [
  "name", "slug", "first_release_date", "total_rating", "total_rating_count", "aggregated_rating",
  "cover.image_id", "screenshots.image_id", "artworks.image_id", "platforms", "genres", "themes",
  "game_modes", "keywords.slug", "keywords.name",
].join(",");

// ordering: [field, direction, minimum number of ratings for the field to be meaningful]
const ORDERINGS: Record<string, [string, "asc" | "desc", string?]> = {
  "-rating": ["total_rating", "desc", "total_rating_count >= 25"],
  "-added": ["total_rating_count", "desc"],
  "-metacritic": ["aggregated_rating", "desc", "aggregated_rating_count >= 3"],
  "-released": ["first_release_date", "desc", "first_release_date <= NOW"],
  released: ["first_release_date", "asc"],
  name: ["name", "asc"],
};

const csv = (value: string | null) => (value ?? "").split(",").map((part) => part.trim()).filter(Boolean);
const unix = (date: string, endOfDay = false) => Math.floor(Date.parse(`${date}T00:00:00Z`) / 1000) + (endOfDay ? 86399 : 0);

/** Clauses OR-ed together, grouped so each IGDB field is one `= (...)` list. */
const anyOf = (groups: Map<string, (string | number)[]>) =>
  [...groups].map(([field, values]) => `${field} = (${values.join(",")})`).join(" | ");

const tagGroups = (slugs: string[]) => {
  const groups = new Map<string, (string | number)[]>();
  for (const slug of slugs) {
    const known = TAG_FIELDS[slug];
    const field = known ? known.field : "keywords.slug";
    const value = known ? known.igdb : `"${slug.replace(/[^a-z0-9-]/g, "")}"`;
    groups.set(field, [...(groups.get(field) ?? []), value]);
  }
  return groups;
};

export const buildGamesQuery = (params: URLSearchParams, now = Date.now()) => {
  const size = Math.min(Math.max(Math.floor(Number(params.get("page_size")) || 20), 1), 40);
  const page = Math.max(Math.floor(Number(params.get("page")) || 1), 1);
  const search = params.get("search")?.replace(/["\\;]/g, " ").trim();
  const where = [`game_type = ${GAME_TYPES}`, "version_parent = null"];

  const [start, end] = (params.get("dates") ?? "").split(",");
  if (/^\d{4}-\d{2}-\d{2}$/.test(start ?? "") && /^\d{4}-\d{2}-\d{2}$/.test(end ?? "")) {
    where.push(`first_release_date >= ${unix(start)} & first_release_date <= ${unix(end, true)}`);
  }

  const genreGroups = new Map<string, (string | number)[]>();
  for (const token of csv(params.get("genres"))) {
    const genre = genreByToken(token);
    if (genre) genreGroups.set(genre.field, [...(genreGroups.get(genre.field) ?? []), genre.igdb]);
  }
  if (genreGroups.size) where.push(`(${anyOf(genreGroups)})`);

  const tags = tagGroups(csv(params.get("tags")).filter((slug) => /^[a-z0-9-]+$/.test(slug)));
  if (tags.size) where.push(`(${anyOf(tags)})`);

  const platforms = csv(params.get("platforms")).map((id) => platformByRawgId(Number(id))?.igdb).filter(Boolean);
  if (platforms.length) where.push(`platforms = (${platforms.join(",")})`);

  const developers = csv(params.get("developers")).filter((id) => /^\d+$/.test(id));
  if (developers.length) where.push(`involved_companies.company = (${developers.join(",")})`);

  const critic = (params.get("metacritic") ?? "").split(",");
  if (/^\d+$/.test(critic[0] ?? "")) where.push(`aggregated_rating >= ${critic[0]}`);
  if (/^\d+$/.test(critic[1] ?? "")) where.push(`aggregated_rating <= ${critic[1]}`);

  // IGDB rejects sort together with search: search results come back ranked by relevance.
  let sort = "";
  if (!search) {
    const [field, direction, guard] = ORDERINGS[params.get("ordering") ?? ""] ?? ORDERINGS["-added"];
    where.push(`${field} != null`);
    if (guard) where.push(guard.replace("NOW", String(Math.floor(now / 1000))));
    sort = `sort ${field} ${direction};`;
  }

  const filter = `where ${where.join(" & ")};`;
  const head = search ? `search "${search}"; ` : "";
  return {
    page,
    size,
    list: `${head}fields ${FIELDS}; ${filter} ${sort} limit ${size}; offset ${(page - 1) * size};`,
    count: `${head}${filter}`,
  };
};

export interface IgdbGame {
  id: number;
  name: string;
  slug?: string;
  first_release_date?: number;
  total_rating?: number;
  total_rating_count?: number;
  aggregated_rating?: number;
  cover?: { image_id: string };
  screenshots?: { image_id: string }[];
  artworks?: { image_id: string }[];
  platforms?: number[];
  genres?: number[];
  themes?: number[];
  game_modes?: number[];
  keywords?: { slug: string; name: string }[];
}

const image = (id: string | undefined, size: string) =>
  id ? `https://images.igdb.com/igdb/image/upload/t_${size}/${id}.jpg` : "";

const byField = (field: IgdbField, ids: number[] = []) =>
  GENRES.filter((genre) => genre.field === field && ids.includes(genre.igdb));

// The app shows the first genre as the game's genre. Specific genres go first, broad ones last.
const GENRE_PRIORITY = [
  "role-playing-games-rpg", "strategy", "racing", "sports", "fighting", "platformer", "puzzle", "simulation",
  "board-games", "arcade", "action", "shooter", "massively-multiplayer", "adventure", "indie",
];
const genreRank = (slug: string) => {
  const rank = GENRE_PRIORITY.indexOf(slug);
  return rank === -1 ? GENRE_PRIORITY.length : rank;
};

/** `card` shows the portrait cover, `hero` the widest artwork; a game page wants the second. */
export const toRawgGame = (game: IgdbGame, playtimeHours = 0, view: "card" | "hero" = "card") => {
  const genres = (["genres", "themes", "game_modes"] as const)
    .flatMap((field) => byField(field, game[field]))
    .sort((a, b) => genreRank(a.slug) - genreRank(b.slug))
    .map(({ id, slug, name }) => ({ id, slug, name }));
  const modeTags = Object.entries(TAG_FIELDS)
    .filter(([, tag]) => (game[tag.field] ?? []).includes(tag.igdb))
    .map(([slug]) => ({ id: 0, slug, name: slug, language: "eng" }));
  const keywordTags = (game.keywords ?? []).slice(0, 40)
    .map((word) => ({ id: 0, slug: word.slug, name: word.name, language: "eng" }));
  const hero = game.screenshots?.[0] ?? game.artworks?.[0] ?? game.cover;
  const picture = view === "card" ? game.cover ?? hero : hero;
  return {
    id: toPublicId(game.id),
    slug: game.slug ?? "",
    name: game.name,
    released: game.first_release_date ? new Date(game.first_release_date * 1000).toISOString().slice(0, 10) : null,
    background_image: image(picture?.image_id, view === "card" ? "cover_big_2x" : "1080p"),
    // IGDB scores are 0-100; RAWG's rating is 0-5. IGDB has no Metacritic: aggregated_rating is the critic score.
    rating: Math.round(((game.total_rating ?? 0) / 20) * 100) / 100,
    ratings_count: game.total_rating_count ?? 0,
    metacritic: game.aggregated_rating ? Math.round(game.aggregated_rating) : null,
    added: game.total_rating_count ?? 0,
    playtime: playtimeHours,
    platforms: (game.platforms ?? []).map(platformByIgdbId).filter((platform) => platform !== undefined)
      .map(({ id, slug, name }) => ({ platform: { id, slug, name } })),
    genres,
    tags: [...modeTags, ...keywordTags],
    esrb_rating: null,
  };
};

const pageUrl = (incoming: URL, page: number) => {
  const url = new URL(incoming);
  url.searchParams.set("page", String(page));
  return url.toString();
};

/** Hours to beat per game id. IGDB reports seconds; 0 means unknown, as in RAWG. */
export const playtimeHours = async (env: IgdbEnv, ids: number[], fetchImpl: typeof fetch = fetch) => {
  const hours = new Map<number, number>();
  if (!ids.length) return hours;
  const times = await igdbQuery<{ game_id: number; normally?: number; hastily?: number }[]>(
    env, "game_time_to_beats", `fields game_id,hastily,normally; where game_id = (${ids.join(",")}); limit 50;`, fetchImpl,
  ).catch(() => []);
  for (const time of times) {
    const value = Math.round((time.normally ?? time.hastily ?? 0) / 3600);
    // Unreleased and bogus entries report absurd times.
    hours.set(time.game_id, value > 300 ? 0 : value);
  }
  return hours;
};

export const handleGames = async (incoming: URL, env: IgdbEnv, fetchImpl: typeof fetch = fetch) => {
  const query = buildGamesQuery(incoming.searchParams);
  const [games, total] = await Promise.all([
    igdbQuery<IgdbGame[]>(env, "games", query.list, fetchImpl),
    igdbQuery<{ count: number }>(env, "games/count", query.count, fetchImpl),
  ]);
  const hours = await playtimeHours(env, games.map((game) => game.id), fetchImpl);
  return {
    count: total.count,
    next: query.page * query.size < total.count ? pageUrl(incoming, query.page + 1) : null,
    previous: query.page > 1 ? pageUrl(incoming, query.page - 1) : null,
    results: games.map((game) => toRawgGame(game, hours.get(game.id))),
  };
};

export const handleGenres = () => ({
  count: GENRES.length,
  results: GENRES.map(({ id, slug, name }) => ({ id, slug, name, games_count: 0, image_background: "" })),
});

const platformEntry = ({ id, slug, name }: (typeof PLATFORMS)[number]) => ({
  id, slug, name, games_count: 0, image_background: "", description: "", image: null, year_start: null, year_end: null,
});

export const handlePlatforms = (search?: string | null) => {
  const needle = search?.toLowerCase().trim();
  const results = PLATFORMS.filter((platform) => !needle || platform.name.toLowerCase().includes(needle)).map(platformEntry);
  return { count: results.length, results };
};

export const handlePlatform = (id: number) => {
  const platform = PLATFORMS.find((entry) => entry.id === id);
  return platform ? platformEntry(platform) : null;
};
