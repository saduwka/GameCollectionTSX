import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { gameIdsInHtml, gameIdsInSitemap, sameGameIds } from "./catalogCoverage.mjs";
import { LOCALES, localizePath } from "./locales.mjs";

const dist = path.resolve("dist");

const readCatalogHtml = async (locale) => {
  const gamesRoot = locale === "en" ? path.join(dist, "games") : path.join(dist, "ru", "games");
  const pages = [path.join(gamesRoot, "index.html")];
  const pageDir = path.join(gamesRoot, "page");
  try {
    const entries = await readdir(pageDir);
    for (const entry of entries) pages.push(path.join(pageDir, entry, "index.html"));
  } catch {
    // page/ may be missing when only page 1 exists
  }
  return (await Promise.all(pages.map((file) => readFile(file, "utf8")))).join("\n");
};

for (const locale of LOCALES) {
  const sitemapName = `sitemap-games-${locale}.xml`;
  const listed = gameIdsInSitemap(await readFile(path.join(dist, sitemapName), "utf8"));
  const linked = gameIdsInHtml(await readCatalogHtml(locale));
  if (!sameGameIds(listed, linked)) {
    const missing = [...listed].filter((id) => !linked.has(id));
    const extra = [...linked].filter((id) => !listed.has(id));
    throw new Error(
      `catalog pages do not match ${sitemapName} locale=${locale} missing=${missing.join(",")} extra=${extra.join(",")}`,
    );
  }
  console.log(`catalog pages cover ${listed.size} sitemap games (${locale}, sample ${localizePath("/games/", locale)})`);
}
