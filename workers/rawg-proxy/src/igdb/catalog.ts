// The app speaks RAWG ids and slugs; these tables translate them to and from IGDB.

/** IGDB game ids are shifted so they never collide with legacy RAWG ids stored in user data. */
export const IGDB_ID_OFFSET = 10_000_000;
export const toPublicId = (igdbId: number) => igdbId + IGDB_ID_OFFSET;
export const fromPublicId = (id: number) => (id >= IGDB_ID_OFFSET ? id - IGDB_ID_OFFSET : null);

export interface Platform {
  id: number;
  slug: string;
  name: string;
  igdb: number;
}

export const PLATFORMS: Platform[] = [
  { id: 4, slug: "pc", name: "PC", igdb: 6 },
  { id: 187, slug: "playstation5", name: "PlayStation 5", igdb: 167 },
  { id: 18, slug: "playstation4", name: "PlayStation 4", igdb: 48 },
  { id: 186, slug: "xbox-series-x", name: "Xbox Series S/X", igdb: 169 },
  { id: 1, slug: "xbox-one", name: "Xbox One", igdb: 49 },
  { id: 7, slug: "nintendo-switch", name: "Nintendo Switch", igdb: 130 },
  { id: 16, slug: "playstation3", name: "PlayStation 3", igdb: 9 },
  { id: 14, slug: "xbox360", name: "Xbox 360", igdb: 12 },
  { id: 171, slug: "web", name: "Web", igdb: 82 },
  { id: 3, slug: "ios", name: "iOS", igdb: 39 },
  { id: 21, slug: "android", name: "Android", igdb: 34 },
  { id: 5, slug: "macos", name: "macOS", igdb: 14 },
  { id: 6, slug: "linux", name: "Linux", igdb: 3 },
];

export type IgdbField = "genres" | "themes" | "game_modes";

export interface Genre {
  id: number;
  slug: string;
  name: string;
  field: IgdbField;
  igdb: number;
}

// IGDB has no Action, Casual or MMO genre: they come from themes and game modes.
export const GENRES: Genre[] = [
  { id: 4, slug: "action", name: "Action", field: "themes", igdb: 1 },
  { id: 3, slug: "adventure", name: "Adventure", field: "genres", igdb: 31 },
  { id: 5, slug: "role-playing-games-rpg", name: "RPG", field: "genres", igdb: 12 },
  { id: 2, slug: "shooter", name: "Shooter", field: "genres", igdb: 5 },
  { id: 10, slug: "strategy", name: "Strategy", field: "genres", igdb: 15 },
  { id: 14, slug: "simulation", name: "Simulation", field: "genres", igdb: 13 },
  { id: 7, slug: "puzzle", name: "Puzzle", field: "genres", igdb: 9 },
  { id: 83, slug: "platformer", name: "Platformer", field: "genres", igdb: 8 },
  { id: 1, slug: "racing", name: "Racing", field: "genres", igdb: 10 },
  { id: 15, slug: "sports", name: "Sports", field: "genres", igdb: 14 },
  { id: 6, slug: "fighting", name: "Fighting", field: "genres", igdb: 4 },
  { id: 11, slug: "arcade", name: "Arcade", field: "genres", igdb: 33 },
  { id: 28, slug: "board-games", name: "Board Games", field: "genres", igdb: 35 },
  { id: 51, slug: "indie", name: "Indie", field: "genres", igdb: 32 },
  { id: 59, slug: "massively-multiplayer", name: "Massively Multiplayer", field: "game_modes", igdb: 5 },
];

/** RAWG tag slugs that IGDB models as themes or game modes; every other slug is an IGDB keyword. */
export const TAG_FIELDS: Record<string, { field: IgdbField; igdb: number }> = {
  singleplayer: { field: "game_modes", igdb: 1 },
  multiplayer: { field: "game_modes", igdb: 2 },
  "co-op": { field: "game_modes", igdb: 3 },
  "local-co-op": { field: "game_modes", igdb: 4 },
  "local-multiplayer": { field: "game_modes", igdb: 4 },
  mmo: { field: "game_modes", igdb: 5 },
  horror: { field: "themes", igdb: 19 },
  survival: { field: "themes", igdb: 21 },
  stealth: { field: "themes", igdb: 23 },
  sandbox: { field: "themes", igdb: 33 },
  "open-world": { field: "themes", igdb: 38 },
  nsfw: { field: "themes", igdb: 42 },
  "sexual-content": { field: "themes", igdb: 42 },
};

export const platformByRawgId = (id: number) => PLATFORMS.find((platform) => platform.id === id);
export const platformByIgdbId = (id: number) => PLATFORMS.find((platform) => platform.igdb === id);
export const genreByToken = (token: string) =>
  GENRES.find((genre) => genre.slug === token || String(genre.id) === token);
