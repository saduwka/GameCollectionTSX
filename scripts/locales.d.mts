export const LOCALES: readonly ["en", "ru"];
export const DEFAULT_LOCALE: "en";
export const PREFIXED_LOCALE: "ru";
export const localeFromPath: (pathname: string) => "en" | "ru";
export const stripLocale: (pathname: string) => string;
export const ensureDirectorySlash: (pathname: string) => string;
export const localizePath: (path: string, locale?: "en" | "ru") => string;
