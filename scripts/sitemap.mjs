import { absoluteUrl as originUrl } from "./canonicalPath.mjs";
import { DEFAULT_LOCALE, LOCALES, localizePath } from "./locales.mjs";

export const SITE_ORIGIN = "https://gamecollection-ff71a.web.app";

export const absoluteUrl = (route) => originUrl(SITE_ORIGIN, route);

const alternateLinks = (barePath) =>
  [
    ...LOCALES.map(
      (locale) =>
        `    <xhtml:link rel="alternate" hreflang="${locale}" href="${absoluteUrl(localizePath(barePath, locale))}"/>`,
    ),
    `    <xhtml:link rel="alternate" hreflang="x-default" href="${absoluteUrl(localizePath(barePath, DEFAULT_LOCALE))}"/>`,
  ].join("\n");

const bareFromRoute = (route) => {
  if (route === "/ru" || route === "/ru/") return "/";
  if (route.startsWith("/ru/")) return route.slice(3) || "/";
  return route;
};

export const urlset = (routes) => {
  const urls = routes
    .map((route) => {
      const bare = bareFromRoute(route);
      return `  <url>\n    <loc>${absoluteUrl(route)}</loc>\n${alternateLinks(bare)}\n  </url>`;
    })
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls}\n</urlset>\n`;
};

export const sitemapIndex = (files) => {
  const entries = files.map((file) => `  <sitemap><loc>${SITE_ORIGIN}/${file}</loc></sitemap>`).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</sitemapindex>\n`;
};

export const splitRoutes = (routes) => ({
  staticRoutes: routes.filter((route) => !bareFromRoute(route).startsWith("/game/")),
  gameRoutes: routes.filter((route) => bareFromRoute(route).startsWith("/game/")),
});

export const sitemapDocuments = (routes) => {
  const byLocale = Object.fromEntries(LOCALES.map((locale) => [locale, []]));
  for (const route of routes) {
    const locale = route === "/ru" || route.startsWith("/ru/") ? "ru" : "en";
    byLocale[locale].push(route);
  }

  const files = [];
  const documents = {};
  for (const locale of LOCALES) {
    const { staticRoutes, gameRoutes } = splitRoutes(byLocale[locale] ?? []);
    const staticName = `sitemap-static-${locale}.xml`;
    const gamesName = `sitemap-games-${locale}.xml`;
    documents[staticName] = urlset(staticRoutes);
    documents[gamesName] = urlset(gameRoutes);
    files.push(staticName, gamesName);
  }
  documents["sitemap-index.xml"] = sitemapIndex(files);
  return documents;
};
