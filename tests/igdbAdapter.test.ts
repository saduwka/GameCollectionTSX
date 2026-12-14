import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import { resetIgdbToken } from "../workers/rawg-proxy/src/igdb/client.ts";
import { IGDB_ID_OFFSET, fromPublicId } from "../workers/rawg-proxy/src/igdb/catalog.ts";
import { buildGamesQuery, handleGames, toRawgGame } from "../workers/rawg-proxy/src/igdb/games.ts";

const env = { IGDB_CLIENT_ID: "id", IGDB_CLIENT_SECRET: "secret" };
const query = (qs: string) => buildGamesQuery(new URLSearchParams(qs), 1_800_000_000_000);

describe("igdb query builder", () => {
  it("translates RAWG filters to Apicalypse", () => {
    const { list } = query("page=3&page_size=100&ordering=-rating&genres=role-playing-games-rpg,4&platforms=187,4&tags=roguelike,horror,co-op&metacritic=75,100&dates=2020-01-01,2020-12-31");
    assert.match(list, /limit 40; offset 80;/);
    assert.match(list, /sort total_rating desc;/);
    assert.match(list, /\(genres = \(12\) \| themes = \(1\)\)/);
    assert.match(list, /platforms = \(167,6\)/);
    assert.match(list, /\(keywords\.slug = \("roguelike"\) \| themes = \(19\) \| game_modes = \(3\)\)/);
    assert.match(list, /aggregated_rating >= 75 & aggregated_rating <= 100/);
    assert.match(list, /first_release_date >= 1577836800 & first_release_date <= 1609459199/);
  });

  it("never combines search with sort and strips quotes", () => {
    const { list, count } = query('search=ze"lda&ordering=-rating');
    assert.match(list, /^search "ze lda";/);
    assert.doesNotMatch(list, /sort /);
    assert.match(count, /^search "ze lda";/);
  });

  it("drops tags that could break out of the query", () => {
    assert.doesNotMatch(query('tags=a"b;c').list, /keywords\.slug = /);
  });
});

describe("igdb game mapping", () => {
  it("returns a RAWG-shaped game with a shifted id", () => {
    const game = toRawgGame({
      id: 1020, name: "GTA V", slug: "gta-v", first_release_date: 1379376000, total_rating: 88.8,
      total_rating_count: 2000, aggregated_rating: 96.4, cover: { image_id: "cover" }, screenshots: [{ image_id: "shot" }],
      platforms: [6, 167, 9999], genres: [5, 999], themes: [1, 19], game_modes: [1], keywords: [{ slug: "open-world", name: "Open World" }],
    }, 73);
    assert.equal(game.id, 1020 + IGDB_ID_OFFSET);
    assert.equal(fromPublicId(game.id), 1020);
    assert.equal(fromPublicId(3498), null);
    assert.equal(game.rating, 4.44);
    assert.equal(game.metacritic, 96);
    assert.equal(game.released, "2013-09-17");
    assert.equal(game.background_image, "https://images.igdb.com/igdb/image/upload/t_1080p/shot.jpg");
    assert.deepEqual(game.platforms.map((item) => item.platform.id), [4, 187]);
    assert.deepEqual(game.genres.map((genre) => genre.slug), ["shooter", "action"]);
    assert.ok(game.tags.some((tag) => tag.slug === "horror"));
    assert.ok(game.tags.some((tag) => tag.slug === "singleplayer"));
    assert.equal(game.playtime, 73);
  });
});

describe("igdb list handler", () => {
  beforeEach(() => resetIgdbToken());

  it("fetches a token once, merges the count, and builds next/previous", async () => {
    const calls: string[] = [];
    const fakeFetch = (async (input: string | URL, init?: RequestInit) => {
      const url = String(input);
      calls.push(url);
      if (url.includes("oauth2/token")) return Response.json({ access_token: "t", expires_in: 5_000_000 });
      assert.equal((init?.headers as Record<string, string>).Authorization, "Bearer t");
      if (url.endsWith("/games/count")) return Response.json({ count: 45 });
      return Response.json([{ id: 7, name: "Seven" }]);
    }) as typeof fetch;

    const page = await handleGames(new URL("https://w.example/games?page=2&page_size=20"), env, fakeFetch);
    assert.equal(page.count, 45);
    assert.equal(page.next, "https://w.example/games?page=3&page_size=20");
    assert.equal(page.previous, "https://w.example/games?page=1&page_size=20");
    await handleGames(new URL("https://w.example/games"), env, fakeFetch);
    assert.equal(calls.filter((url) => url.includes("oauth2/token")).length, 1);
  });

  it("retries once on 429 and then gives up", async () => {
    let hits = 0;
    const fakeFetch = (async (input: string | URL) => {
      if (String(input).includes("oauth2/token")) return Response.json({ access_token: "t", expires_in: 5_000_000 });
      hits += 1;
      return new Response(null, { status: 429 });
    }) as typeof fetch;
    await assert.rejects(handleGames(new URL("https://w.example/games"), env, fakeFetch));
    assert.ok(hits >= 2);
  });
});
