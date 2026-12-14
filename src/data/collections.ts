import { collectionsEn } from "./collections.en";
import { collectionsRu } from "./collections.ru";
import type {
  CollectionGame,
  CollectionLocale,
  CollectionText,
  EditorialCollection,
  LocalizedText,
} from "./collections.types";

export type {
  CollectionGame,
  CollectionGameFields,
  CollectionLocale,
  CollectionText,
  EditorialCollection,
  LocalizedText,
} from "./collections.types";

/** Shared game order and display names (locale-independent). */
const COLLECTION_SHELL: Record<string, { gameIds: number[]; gameNames: Record<number, string> }> = {
  "coop-pc": {
    gameIds: [10135243, 10103341, 10017000],
    gameNames: {
      10135243: "It Takes Two",
      10103341: "Overcooked! 2",
      10017000: "Stardew Valley",
    },
  },
  "short-evening": {
    gameIds: [10116753, 10027117, 10115843, 10134799, 10103341],
    gameNames: {
      10116753: "A Short Hike",
      10027117: "Into the Breach",
      10115843: "Unpacking",
      10134799: "Dorfromantik",
      10103341: "Overcooked! 2",
    },
  },
  relax: {
    gameIds: [10115843, 10134799, 10017000, 10116753],
    gameNames: {
      10115843: "Unpacking",
      10134799: "Dorfromantik",
      10017000: "Stardew Valley",
      10116753: "A Short Hike",
    },
  },
  "like-hades": {
    gameIds: [10113112, 10040477, 10027117],
    gameNames: {
      10113112: "Hades",
      10040477: "Slay the Spire",
      10027117: "Into the Breach",
    },
  },
  "story-driven": {
    gameIds: [10026472, 10011737, 10009643, 10014593, 10026226],
    gameNames: {
      10026472: "Disco Elysium",
      10011737: "Outer Wilds",
      10009643: "Return of the Obra Dinn",
      10014593: "Hollow Knight",
      10026226: "Celeste",
    },
  },
};

const localeMap: Record<CollectionLocale, Record<string, CollectionText>> = {
  en: collectionsEn,
  ru: collectionsRu,
};

const pair = (ru: string | undefined, en: string | undefined): LocalizedText => ({
  ru: ru ?? "",
  en: en ?? "",
});

const mergeGames = (
  slug: string,
  ru: CollectionText | undefined,
  en: CollectionText | undefined,
): CollectionGame[] => {
  const shell = COLLECTION_SHELL[slug];
  return shell.gameIds.map((id) => {
    const ruGame = ru?.games[id];
    const enGame = en?.games[id];
    return {
      id,
      name: shell.gameNames[id],
      fit: pair(ruGame?.fit, enGame?.fit),
      session: pair(ruGame?.session, enGame?.session),
      evening: pair(ruGame?.evening, enGame?.evening),
      platforms: pair(ruGame?.platforms, enGame?.platforms),
      why: pair(ruGame?.why, enGame?.why),
      notFor: pair(ruGame?.notFor, enGame?.notFor),
    };
  });
};

export const collections: EditorialCollection[] = Object.keys(COLLECTION_SHELL).map((slug) => {
  const ru = collectionsRu[slug];
  const en = collectionsEn[slug];
  return {
    slug,
    title: pair(ru?.title, en?.title),
    description: pair(ru?.description, en?.description),
    intro: pair(ru?.intro, en?.intro),
    source: pair(ru?.source, en?.source),
    checked: pair(ru?.checked, en?.checked),
    games: mergeGames(slug, ru, en),
  };
});

export const collectionHasLocale = (collection: EditorialCollection, locale: CollectionLocale): boolean =>
  Boolean(localeMap[locale][collection.slug]);

export const hasCollectionLocale = (slug: string, locale: CollectionLocale): boolean =>
  Boolean(localeMap[locale][slug]);

export const collectionsForLocale = (locale: CollectionLocale): EditorialCollection[] =>
  collections.filter((collection) => collectionHasLocale(collection, locale));

export const collectionBySlug = (slug: string) => collections.find((collection) => collection.slug === slug);

export const collectionsByGameId = (gameId: number) =>
  collections.filter((collection) => collection.games.some((game) => game.id === gameId));
