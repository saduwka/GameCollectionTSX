import {
  ensureDirectorySlash,
  localeFromPath as pathLocale,
  localizePath as pathLocalize,
  stripLocale as pathStrip,
} from "../../scripts/locales.mjs";

export const LOCALES = ["en", "ru"] as const;
export type Locale = (typeof LOCALES)[number];

/** Language served at the site root (no prefix). */
export const DEFAULT_LOCALE: Locale = "en";
/** Language served under /{PREFIXED_LOCALE}/. */
export const PREFIXED_LOCALE: Locale = "ru";

export const localeFromPath = (pathname: string): Locale => pathLocale(pathname) as Locale;
export const stripLocale = (pathname: string): string => pathStrip(pathname);
export const localizePath = (path: string, locale: Locale = resolveLocale()): string =>
  pathLocalize(path, locale);
export { ensureDirectorySlash };

export const isLocale = (value: string): value is Locale =>
  (LOCALES as readonly string[]).includes(value);

export const resolveLocale = (locale?: Locale): Locale => {
  if (locale) return locale;
  if (typeof window !== "undefined") return pathLocale(window.location.pathname) as Locale;
  return DEFAULT_LOCALE;
};

export const alternatePaths = (pathname: string): Record<Locale, string> => {
  const bare = pathStrip(pathname);
  return {
    en: pathLocalize(bare, "en"),
    ru: pathLocalize(bare, "ru"),
  };
};

export const ogLocale = (locale: Locale) => (locale === "ru" ? "ru_RU" : "en_US");

const PREFERRED_KEY = "gamevening.preferredLocale";

export const readPreferredLocale = (): Locale | null => {
  if (typeof window === "undefined") return null;
  try {
    const value = window.localStorage.getItem(PREFERRED_KEY);
    return value && isLocale(value) ? value : null;
  } catch {
    return null;
  }
};

export const writePreferredLocale = (locale: Locale) => {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(PREFERRED_KEY, locale);
  } catch {
    /* ignore */
  }
};
