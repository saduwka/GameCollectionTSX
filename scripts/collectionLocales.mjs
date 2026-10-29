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
  455597, 58827, 654, 304247, 13566, 364942, 568931, 274755, 28121, 262382, 58764, 46508, 9767, 22121,
];
