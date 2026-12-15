import { genres } from "../../scripts/publicLinks.mjs";
import en from "../locales/en/translation.json";
import ru from "../locales/ru/translation.json";

const bySlug = new Map(genres.map((genre) => [genre.slug, genre]));
const byName = new Map(genres.map((genre) => [genre.en.toLowerCase(), genre]));

const GENRES_EXTRA_RU = ru.genres_extra as Record<string, string>;

export const localizedGenre = (name: string, english: boolean, slug?: string) => {
  const known = (slug && bySlug.get(slug)) || byName.get(name.toLowerCase());
  if (!known) return english ? name : GENRES_EXTRA_RU[name.toLowerCase()] ?? "";
  return english ? known.en : known.ru;
};

/** Catalog slug for a genre name: "RPG" is role-playing-games-rpg, "Platformer" is platformer. */
export const genreSlug = (name: string) =>
  byName.get(name.toLowerCase())?.slug ??
  name.toLowerCase().replace(/ /g, "-").replace(/[^a-z0-9-]/g, "");

type TagDict = Record<string, string>;

const TAGS_EN = en.tags as TagDict;
const TAGS_RU = ru.tags as TagDict;

export const localizedTag = (slug: string | undefined, name: string, english: boolean) => {
  const dict = english ? TAGS_EN : TAGS_RU;
  if (slug && dict[slug]) return dict[slug];
  return english ? name : "";
};

const ESRB: Record<string, string> = {
  everyone: "everyone",
  "everyone 10+": "everyone-10-plus",
  "everyone-10-plus": "everyone-10-plus",
  teen: "teen",
  mature: "mature",
  "adults only": "adults-only",
  "adults-only": "adults-only",
  "rating pending": "rating-pending",
  "rating-pending": "rating-pending",
};

export const esrbKey = (value: string) => ESRB[value.toLowerCase()] || "";

export const formatRelease = (value: string, language: string) => {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (!match) return value;
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  return new Intl.DateTimeFormat(language.startsWith("en") ? "en" : "ru", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
};

const pickGamesCountTemplate = (count: number, language: string) => {
  const page = language.startsWith("en") ? en.platforms_page : ru.platforms_page;
  if (language.startsWith("en")) {
    return count === 1 ? page.games_count_one : page.games_count_other;
  }
  const abs = Math.abs(count) % 100;
  const last = abs % 10;
  if (abs > 10 && abs < 20) return page.games_count_many;
  if (last > 1 && last < 5) return page.games_count_few;
  if (last === 1) return page.games_count_one;
  return page.games_count_many;
};

export const gamesCountLabel = (count: number, language: string) => {
  const formatted = new Intl.NumberFormat(language.startsWith("en") ? "en" : "ru").format(count);
  return pickGamesCountTemplate(count, language).replace(/\{\{\s*formatted\s*\}\}/g, formatted);
};
