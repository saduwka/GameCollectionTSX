import { canonicalPathname as normalizePath } from "../../scripts/canonicalPath.mjs";
import { localizePath, resolveLocale, stripLocale, type Locale } from "../i18n/locales";

export const canonicalPathname = (pathname: string) => normalizePath(pathname);

const localized = (path: string, locale?: Locale) =>
  localizePath(stripLocale(path), resolveLocale(locale));

export const collectionPath = (slug: string, locale?: Locale) => localized(`/collections/${slug}`, locale);
export const gamePath = (id: number | string, locale?: Locale) => localized(`/game/${id}`, locale);
export const genrePath = (slug: string, locale?: Locale) => localized(`/genre/${slug}`, locale);
export const platformPath = (id: number | string, locale?: Locale) => localized(`/platform/${id}`, locale);
export const gamesPath = (locale?: Locale) => localized("/games", locale);
export const gamesPagePath = (page: number, locale?: Locale) =>
  page <= 1 ? gamesPath(locale) : localized(`/games/page/${page}`, locale);
export const genrePagePath = (slug: string, page: number, locale?: Locale) =>
  page <= 1 ? genrePath(slug, locale) : localized(`/genre/${slug}/page/${page}`, locale);
export const aboutPath = (locale?: Locale) => localized("/about", locale);
export const faqPath = (locale?: Locale) => localized("/faq", locale);
export const platformsPath = (locale?: Locale) => localized("/platforms", locale);
export const homePath = (locale?: Locale) => localizePath("/", resolveLocale(locale));
export const mePath = (locale?: Locale) => localized("/me", locale);
export const searchPath = (locale?: Locale) => localizePath("/search", resolveLocale(locale));
export const matchPath = (locale?: Locale) => localizePath("/match", resolveLocale(locale));
export const profilePath = (locale?: Locale) => localizePath("/profile", resolveLocale(locale));
export const comparePath = (locale?: Locale) => localizePath("/compare", resolveLocale(locale));
export const collectionShelfPath = (locale?: Locale) => localizePath("/collection", resolveLocale(locale));
export const publicCollectionPath = (uid: string, locale?: Locale) =>
  localizePath(`/collection/${uid}`, resolveLocale(locale));

export const canonicalUrl = (origin: string, pathname: string) =>
  `${origin}${canonicalPathname(pathname)}`;
