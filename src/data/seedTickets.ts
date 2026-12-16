import type { TonightGame } from "../services/recommendations/tonightScore";

const cover = (imageId: string) => `https://images.igdb.com/igdb/image/upload/t_cover_big_2x/${imageId}.jpg`;

const seed = (
  game: Pick<TonightGame, "id" | "name" | "slug" | "released" | "playtime" | "rating" | "ratings_count" | "metacritic" | "genres" | "tags" | "platforms">,
  imageId: string,
  reasons: TonightGame["reasons"],
): TonightGame => ({ ...game, background_image: cover(imageId), score: 1, reasons });

/**
 * Well-known short games, bundled so a visitor from a post sees a ticket at once
 * instead of waiting for the catalog request. Ids and facts are the catalog's own.
 */
export const SEED_TICKETS: TonightGame[] = [
  seed({
    id: 10116753, name: "A Short Hike", slug: "a-short-hike", released: "2019-07-30", playtime: 3, rating: 3.77,
    ratings_count: 400, metacritic: 78, genres: ["adventure", "indie"], tags: ["singleplayer", "exploration", "casual"],
    platforms: [4, 7, 18, 1],
  }, "co6e83", ["time:evening", "quality:metacritic"]),
  seed({
    id: 10115843, name: "Unpacking", slug: "unpacking", released: "2021-11-02", playtime: 3, rating: 4.12,
    ratings_count: 400, metacritic: 93, genres: ["puzzle", "simulation", "indie"], tags: ["singleplayer", "casual"],
    platforms: [4, 7, 18, 1],
  }, "co1t45", ["time:evening", "quality:metacritic"]),
  seed({
    id: 10009643, name: "Return of the Obra Dinn", slug: "return-of-the-obra-dinn", released: "2018-10-18", playtime: 10,
    rating: 4.6, ratings_count: 600, metacritic: 95, genres: ["puzzle", "adventure", "indie"], tags: ["singleplayer", "detective"],
    platforms: [4, 7, 18, 1],
  }, "co27j9", ["time:sessions", "quality:metacritic"]),
  seed({
    id: 10027117, name: "Into the Breach", slug: "into-the-breach", released: "2018-02-27", playtime: 12, rating: 4.31,
    ratings_count: 500, metacritic: 90, genres: ["strategy", "puzzle"], tags: ["singleplayer", "turn-based", "roguelike"],
    platforms: [4, 7, 18],
  }, "co2gjp", ["time:sessional", "quality:metacritic"]),
];

/** Which seed to open with. Spread by the minute so a post does not send everyone to one game. */
export const seedStart = (now: number = Date.now()) => Math.floor(now / 60_000) % SEED_TICKETS.length;
