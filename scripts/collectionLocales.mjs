/**
 * Which locales have editorial text for each collection slug.
 * Keep in sync with src/data/collections.en.ts and collections.ru.ts.
 * Add a locale here only after the matching CollectionText exists.
 */
export const collectionLocaleMap = {
  "coop-pc": ["en", "ru"],
  "short-evening": ["en", "ru"],
  relax: ["en", "ru"],
  "like-hades": ["en", "ru"],
  "story-driven": ["en", "ru"],
};

export const collectionSlugs = Object.keys(collectionLocaleMap);

export const hasCollectionLocale = (slug, locale) =>
  (collectionLocaleMap[slug] ?? []).includes(locale);

/** Games referenced by editorial collections (for catalog pin). */
export const pinnedGameIds = [
  10135243, 10103341, 10017000, 10116753, 10027117, 10115843, 10134799, 10113112, 10040477, 10026472, 10011737, 10009643, 10014593, 10026226,
];
