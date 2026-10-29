import { useLocation } from "react-router-dom";
import { localeFromPath } from "../i18n/locales";
import {
  aboutPath,
  collectionPath,
  collectionShelfPath,
  comparePath,
  faqPath,
  gamePath,
  gamesPath,
  genrePath,
  homePath,
  matchPath,
  mePath,
  platformsPath,
  profilePath,
  searchPath,
} from "../seo/canonicalUrl";

/** Path helpers bound to the locale of the current URL. */
export const useLocalePaths = () => {
  const { pathname } = useLocation();
  const locale = localeFromPath(pathname);
  return {
    locale,
    home: homePath(locale),
    me: mePath(locale),
    games: gamesPath(locale),
    platforms: platformsPath(locale),
    about: aboutPath(locale),
    faq: faqPath(locale),
    search: searchPath(locale),
    match: matchPath(locale),
    profile: profilePath(locale),
    compare: comparePath(locale),
    collection: collectionShelfPath(locale),
    game: (id: number | string) => gamePath(id, locale),
    genre: (slug: string) => genrePath(slug, locale),
    collectionSlug: (slug: string) => collectionPath(slug, locale),
  };
};
