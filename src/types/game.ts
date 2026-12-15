// FILE: src/types/game.ts
export interface Platform {
  id: number;
  name: string;
  slug: string;
  games_count: number;
  image_background: string;
  description: string;
  image: string | null;
  year_start: number | null;
  year_end: number | null;
}

export interface GamePlatform {
  platform: {
    id: number;
    name: string;
    slug: string;
  };
  released_at?: string;
  requirements?: {
    minimum?: string;
    recommended?: string;
  };
}

export interface GameStore {
  id: number;
  url: string;
  store: {
    id: number;
    name: string;
    slug: string;
    domain: string;
  };
}

export interface Game {
  id: number;
  name: string;
  description: string;
  description_raw?: string;
  background_image: string;
  background_image_additional?: string;
  coverUrl: string;
  rating: number;
  ratings_count?: number;
  playtime?: number;
  platforms: GamePlatform[];
  released: string;
  genres: string[];
  primaryGenre?: { name: string; slug: string };
  metacritic?: number | null;
  website?: string | null;
  added?: number;
  screenshots: string[];
  /** YouTube video ids. */
  trailers: string[];
  trailerPosters?: string[];
  stores: GameStore[];
  developers?: { id: number; name: string }[];
  publishers?: string[];
  parentPlatforms?: string[];
  tags?: { id: number; name: string; slug?: string; language?: string }[];
  esrb_rating?: string | null;
  game_series?: { id: number; name: string; background_image: string }[];
  additions?: { id: number; name: string; background_image: string }[];
}

export interface RawGame {
  id: number;
  name: string;
  description_raw: string;
  background_image: string;
  background_image_additional?: string;
  rating: number;
  ratings_count?: number;
  playtime?: number;
  released: string;
  metacritic?: number | null;
  added?: number;
  platforms: {
    platform: {
      id: number;
      name: string;
      slug?: string;
    };
    released_at?: string;
    requirements?: {
      minimum?: string;
      recommended?: string;
    };
  }[];
  genres: {
    id: number;
    name: string;
    slug?: string;
  }[];
  website?: string | null;
  developers?: { id: number; name: string }[];
  publishers?: { name: string }[];
  parent_platforms?: { platform: { id: number; name: string; slug?: string } }[];
  tags?: { id: number; name: string; slug?: string; language?: string }[];
  esrb_rating?: { name: string; slug?: string } | null;
  stores?: {
    id: number;
    url?: string;
    store_id?: number;
    store?: { id?: number; name?: string; slug?: string; domain?: string };
  }[];
}

export interface RawScreenshot {
  image: string;
}

export interface RawMovie {
  video_id: string;
  name?: string;
  preview?: string;
}

export interface RawStore {
  id: number;
  url?: string;
  store_id: number;
  store?: {
    name?: string;
    slug?: string;
    domain?: string;
  };
}

export interface FetchGamesResponse {
  games: Game[];
  nextPageUrl: string | null;
  prevPageUrl: string | null;
  count?: number;
}
