import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import { igdbQuery, resetIgdbToken, setIgdbPace } from "../workers/rawg-proxy/src/igdb/client.ts";
import { IGDB_ID_OFFSET, fromPublicId } from "../workers/rawg-proxy/src/igdb/catalog.ts";
import { clearRecentDetails } from "../workers/rawg-proxy/src/igdb/details.ts";
import { routeIgdb } from "../workers/rawg-proxy/src/igdb/router.ts";
import { buildGamesQuery, handleGames, handleGenres, handlePlatform, handlePlatforms, toRawgGame } from "../workers/rawg-proxy/src/igdb/games.ts";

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
    assert.equal(game.background_image, "https://images.igdb.com/igdb/image/upload/t_cover_big_2x/cover.jpg");
    assert.deepEqual(game.platforms.map((item) => item.platform.id), [4, 187]);
    assert.deepEqual(game.genres.map((genre) => genre.slug), ["action", "shooter"]);
    assert.ok(game.tags.some((tag) => tag.slug === "horror"));
    assert.ok(game.tags.some((tag) => tag.slug === "singleplayer"));
    assert.equal(game.playtime, 73);
  });

  it("shows the cover and falls back to a screenshot only without one", () => {
    const raw = { id: 7, name: "X", slug: "x", cover: { image_id: "cover" }, screenshots: [{ image_id: "shot" }] };
    assert.match(toRawgGame(raw, 0).background_image ?? "", /t_cover_big_2x\/cover\.jpg$/);
    assert.match(toRawgGame({ ...raw, cover: undefined }, 0).background_image ?? "", /t_1080p\/shot\.jpg$/);
  });

  it("puts the most specific genre first", () => {
    const game = toRawgGame({ id: 8, name: "Y", slug: "y", genres: [31, 12, 5] }, 0);
    assert.equal(game.genres[0].slug, "role-playing-games-rpg");
  });
});

setIgdbPace(0);

describe("igdb request pacing", () => {
  it("spaces calls apart and retries a 429 twice before giving up", async () => {
    resetIgdbToken();
    setIgdbPace(40);
    const times: number[] = [];
    let limited = 2;
    const fakeFetch = (async (input: string | URL) => {
      if (String(input).includes("oauth2/token")) return Response.json({ access_token: "t", expires_in: 5_000_000 });
      times.push(Date.now());
      if (limited-- > 0) return new Response("slow down", { status: 429 });
      return Response.json([{ id: 1 }]);
    }) as typeof fetch;
    const env = { IGDB_CLIENT_ID: "id", IGDB_CLIENT_SECRET: "secret" };
    const result = await igdbQuery<{ id: number }[]>(env, "games", "fields id;", fakeFetch);
    setIgdbPace(0);
    assert.deepEqual(result, [{ id: 1 }]);
    assert.equal(times.length, 3);
    assert.ok(times[1] - times[0] >= 35 && times[2] - times[1] >= 35);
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
      if (url.endsWith("/game_time_to_beats")) return Response.json([{ game_id: 7, normally: 36_000 }, { game_id: 8, normally: 9_000_000 }]);
      return Response.json([{ id: 7, name: "Seven" }, { id: 8, name: "Eight" }]);
    }) as typeof fetch;

    const page = await handleGames(new URL("https://w.example/games?page=2&page_size=20"), env, fakeFetch);
    assert.equal(page.count, 45);
    assert.deepEqual(page.results.map((game) => game.playtime), [10, 0]);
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

describe("igdb static lists", () => {
  it("lists genres and platforms with RAWG ids", () => {
    assert.ok(handleGenres().results.some((genre) => genre.id === 4 && genre.slug === "action"));
    assert.deepEqual(handlePlatforms("play").results.map((platform) => platform.id), [187, 18, 16]);
    assert.equal(handlePlatform(7)?.name, "Nintendo Switch");
    assert.equal(handlePlatform(99999), null);
  });
});

describe("igdb game details", () => {
  const game = {
    id: 119133, name: "Elden Ring", summary: "Sum", storyline: "Story", cover: { image_id: "cv" }, screenshots: [{ image_id: "a" }, { image_id: "b" }],
    websites: [{ url: "https://elden.example", type: 1 }, { url: "https://store.steampowered.com/app/1", type: 13 }, { url: "https://twitch.tv/x", type: 6 }, { url: "https://store.steampowered.com/app/2", type: 13 }],
    involved_companies: [{ developer: true, publisher: false, company: { id: 1012, name: "FromSoftware" } }, { developer: false, publisher: true, company: { id: 248, name: "Bandai" } }],
    dlcs: [{ id: 5, name: "Pack" }], expansions: [{ id: 6, name: "Erdtree", cover: { image_id: "c" } }],
    collections: [{ games: [{ id: 119133, name: "Elden Ring" }, { id: 7, name: "Sequel" }] }],
  };
  const fakeFetch = (async (input: string | URL) =>
    String(input).includes("oauth2/token")
      ? Response.json({ access_token: "t", expires_in: 5_000_000 })
      : Response.json([game])) as typeof fetch;
  const id = 119133 + IGDB_ID_OFFSET;
  const get = (sub?: string) => routeIgdb(new URL(`https://w.example/games/${id}${sub ? `/${sub}` : ""}`), env, fakeFetch);

  beforeEach(() => {
    resetIgdbToken();
    clearRecentDetails();
  });

  it("asks IGDB once for the detail and its sub-routes", async () => {
    let gameCalls = 0;
    const counting = (async (input: string | URL, init?: RequestInit) => {
      if (String(input).endsWith("/games")) gameCalls += 1;
      return fakeFetch(input, init);
    }) as typeof fetch;
    const url = (sub: string) => new URL(`https://w.example/games/${id}/${sub}`);
    await Promise.all(["screenshots", "stores", "additions", "game-series"].map((sub) => routeIgdb(url(sub), env, counting)));
    assert.equal(gameCalls, 1);
  });

  it("maps the detail payload to what getGameDetails reads", async () => {
    const { body } = (await get())! as { body: Record<string, unknown> & { description_raw: string; website: string; developers: unknown; publishers: unknown; background_image_additional: string } };
    assert.equal(body.description_raw, "Sum\n\nStory");
    assert.equal(body.website, "https://elden.example");
    assert.deepEqual(body.developers, [{ id: 1012, name: "FromSoftware" }]);
    assert.deepEqual(body.publishers, [{ name: "Bandai" }]);
    assert.match(body.background_image_additional, /t_1080p\/b\.jpg$/);
    assert.match(String(body.background_image), /t_cover_big_2x\/cv\.jpg$/);
  });

  it("maps store links to RAWG store ids and drops other websites and duplicates", async () => {
    const { body } = (await get("stores"))! as { body: { results: { store_id: number; url: string }[] } };
    assert.deepEqual(body.results.map((entry) => [entry.store_id, entry.url]), [[1, "https://store.steampowered.com/app/1"]]);
  });

  it("lists IGDB trailers as YouTube ids and drops malformed ones", async () => {
    const withVideos = { ...game, videos: [{ video_id: "abc123XYZ_-", name: "Launch" }, { video_id: "no way", name: "bad" }] };
    const fetchVideos = (async (input: string | URL) =>
      String(input).includes("oauth2/token")
        ? Response.json({ access_token: "t", expires_in: 5_000_000 })
        : Response.json([withVideos])) as typeof fetch;
    const { body } = (await routeIgdb(new URL(`https://w.example/games/${id}/movies`), env, fetchVideos))! as { body: { results: { video_id: string; preview: string }[] } };
    assert.equal(body.results.length, 1);
    assert.equal(body.results[0].video_id, "abc123XYZ_-");
    assert.match(body.results[0].preview, /img\.youtube\.com\/vi\/abc123XYZ_-\/hqdefault\.jpg$/);
  });

  it("lists additions and series, shifts their ids, and has no movies without IGDB videos", async () => {
    const additions = (await get("additions"))!.body as { results: { id: number; name: string }[] };
    assert.deepEqual(additions.results.map((entry) => entry.name), ["Pack", "Erdtree"]);
    assert.equal(additions.results[0].id, 5 + IGDB_ID_OFFSET);
    const series = (await get("game-series"))!.body as { results: { name: string }[] };
    assert.deepEqual(series.results.map((entry) => entry.name), ["Sequel"]);
    assert.deepEqual(((await get("movies"))!.body as { results: unknown[] }).results, []);
  });

  it("answers 404 for a legacy RAWG id and an unknown sub-route", async () => {
    assert.equal((await routeIgdb(new URL("https://w.example/games/3498"), env, fakeFetch))!.status, 404);
    assert.equal((await get("reddit"))!.status, 404);
  });
});
