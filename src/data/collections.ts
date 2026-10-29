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
    gameIds: [455597, 58827, 654],
    gameNames: {
      455597: "It Takes Two",
      58827: "Overcooked! 2",
      654: "Stardew Valley",
    },
  },
  "short-evening": {
    gameIds: [304247, 13566, 364942, 568931, 58827],
    gameNames: {
      304247: "A Short Hike",
      13566: "Into the Breach",
      364942: "Unpacking",
      568931: "Dorfromantik",
      58827: "Overcooked! 2",
    },
  },
  relax: {
    gameIds: [364942, 568931, 654, 304247],
    gameNames: {
      364942: "Unpacking",
      568931: "Dorfromantik",
      654: "Stardew Valley",
      304247: "A Short Hike",
    },
  },
  "like-hades": {
    gameIds: [274755, 28121, 13566],
    gameNames: {
      274755: "Hades",
      28121: "Slay the Spire",
      13566: "Into the Breach",
    },
  },
  "story-driven": {
    gameIds: [262382, 58764, 46508, 9767, 22121],
    gameNames: {
      262382: "Disco Elysium",
      58764: "Outer Wilds",
      46508: "Return of the Obra Dinn",
      9767: "Hollow Knight",
      22121: "Celeste",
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
