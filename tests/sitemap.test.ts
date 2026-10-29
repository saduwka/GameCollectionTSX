import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { absoluteUrl, sitemapDocuments } from "../scripts/sitemap.mjs";

describe("sitemap", () => {
  it("lists every prerendered url in the index children and keeps games separate per locale", () => {
    const routes = [
      "/",
      "/about",
      "/collections/relax/",
      "/genre/action/",
      "/platform/4/",
      "/game/1/",
      "/game/2/",
      "/ru/",
      "/ru/about/",
      "/ru/collections/relax/",
      "/ru/game/1/",
    ];
    const documents = sitemapDocuments(routes);
    const locs = [
      ...documents["sitemap-static-en.xml"].matchAll(/<loc>([^<]+)<\/loc>/g),
      ...documents["sitemap-games-en.xml"].matchAll(/<loc>([^<]+)<\/loc>/g),
      ...documents["sitemap-static-ru.xml"].matchAll(/<loc>([^<]+)<\/loc>/g),
      ...documents["sitemap-games-ru.xml"].matchAll(/<loc>([^<]+)<\/loc>/g),
    ].map((match) => match[1]);
    assert.deepEqual(locs.sort(), routes.map((route) => absoluteUrl(route)).sort());
    assert.equal(absoluteUrl("/collections/relax"), "https://gamecollection-ff71a.web.app/collections/relax/");
    assert.equal(absoluteUrl("/ru/game/1"), "https://gamecollection-ff71a.web.app/ru/game/1/");
    assert.equal(documents["sitemap-static-en.xml"].includes("/game/"), false);
    assert.equal(documents["sitemap-games-en.xml"].includes("/about"), false);
    assert.match(documents["sitemap-static-en.xml"], /hreflang="ru"/);
    assert.match(documents["sitemap-static-en.xml"], /hreflang="x-default"/);
    assert.match(documents["sitemap-index.xml"], /sitemap-static-en\.xml/);
    assert.match(documents["sitemap-index.xml"], /sitemap-games-ru\.xml/);
    assert.equal(documents["sitemap-index.xml"].includes("lastmod"), false);
  });
});
