import { localeFromPath, localizePath, stripLocale, ensureDirectorySlash } from "./locales.mjs";

export const canonicalPathname = (pathname) => {
  const raw = (pathname || "/").split("?")[0].split("#")[0] || "/";
  return localizePath(ensureDirectorySlash(stripLocale(raw)), localeFromPath(raw));
};

export const absoluteUrl = (origin, pathname) =>
  `${String(origin).replace(/\/$/, "")}${canonicalPathname(pathname)}`;
