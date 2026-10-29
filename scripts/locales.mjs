export const LOCALES = ["en", "ru"];
export const DEFAULT_LOCALE = "en";
export const PREFIXED_LOCALE = "ru";

const DIRECTORY =
  /^\/(?:about|faq|games|platforms|collections\/[^/]+|genre\/[^/]+|platform\/[^/]+|game\/[^/]+|games\/page\/[^/]+|genre\/[^/]+\/page\/[^/]+)$/;

export const localeFromPath = (pathname) => {
  const bare = (pathname || "/").split("?")[0].split("#")[0] || "/";
  if (bare === `/${PREFIXED_LOCALE}` || bare.startsWith(`/${PREFIXED_LOCALE}/`)) return PREFIXED_LOCALE;
  return DEFAULT_LOCALE;
};

export const stripLocale = (pathname) => {
  const bare = (pathname || "/").split("?")[0].split("#")[0] || "/";
  if (bare === `/${PREFIXED_LOCALE}`) return "/";
  if (bare.startsWith(`/${PREFIXED_LOCALE}/`)) {
    const rest = bare.slice(`/${PREFIXED_LOCALE}`.length) || "/";
    return rest.startsWith("/") ? rest : `/${rest}`;
  }
  return bare || "/";
};

export const ensureDirectorySlash = (pathname) => {
  const raw = (pathname || "/").split("?")[0].split("#")[0] || "/";
  if (raw === "/") return "/";
  const bare = raw.length > 1 && raw.endsWith("/") ? raw.slice(0, -1) : raw;
  if (DIRECTORY.test(bare)) return `${bare}/`;
  return bare;
};

export const localizePath = (path, locale = DEFAULT_LOCALE) => {
  const withSlash = ensureDirectorySlash(stripLocale(path));
  if (locale === DEFAULT_LOCALE) return withSlash || "/";
  if (withSlash === "/") return `/${PREFIXED_LOCALE}/`;
  return `/${PREFIXED_LOCALE}${withSlash}`;
};
