export type CollectionLocale = "en" | "ru";

/** Per-locale fact strings for one game in a collection. */
export interface CollectionGameFields {
  fit: string;
  session: string;
  evening: string;
  platforms: string;
  why: string;
  notFor: string;
}

/** Full editorial copy for one collection in one locale. */
export interface CollectionText {
  title: string;
  description: string;
  intro: string;
  source: string;
  checked: string;
  games: Record<number, CollectionGameFields>;
}

/** Backward-compatible bilingual shape used by page consumers. */
export interface LocalizedText {
  ru: string;
  en: string;
}

export interface CollectionGame {
  id: number;
  name: string;
  fit: LocalizedText;
  session: LocalizedText;
  evening: LocalizedText;
  platforms: LocalizedText;
  why: LocalizedText;
  notFor: LocalizedText;
}

export interface EditorialCollection {
  slug: string;
  title: LocalizedText;
  description: LocalizedText;
  intro: LocalizedText;
  source: LocalizedText;
  checked: LocalizedText;
  games: CollectionGame[];
}
