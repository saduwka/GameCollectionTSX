import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { handleYoutube, parseYoutubeQuery, toVideos } from "../workers/rawg-proxy/src/youtube/handleYoutube.ts";

const ctx = { waitUntil: () => undefined };
const request = (qs: string) => new Request(`https://w.example/youtube/search?${qs}`);

describe("youtube proxy", () => {
  it("validates and clamps the query", () => {
    assert.equal(parseYoutubeQuery(new URLSearchParams("q=")), null);
    assert.equal(parseYoutubeQuery(new URLSearchParams(`q=${"x".repeat(121)}`)), null);
    assert.deepEqual(parseYoutubeQuery(new URLSearchParams("q=Elden%20%20Ring&max=99&lang=de")), { q: "Elden Ring", max: 6, lang: "en" });
    assert.equal(parseYoutubeQuery(new URLSearchParams("q=Elden&lang=ru"))?.lang, "ru");
  });

  it("maps search items and skips ones without a video id", () => {
    const videos = toVideos([
      { id: { videoId: "a1" }, snippet: { title: "T", channelTitle: "C", publishedAt: "2020", thumbnails: { high: { url: "https://i/h.jpg" } } } },
      { id: {}, snippet: { title: "channel" } },
    ]);
    assert.deepEqual(videos, [{ id: "a1", title: "T", thumbnail: "https://i/h.jpg", channelTitle: "C", publishedAt: "2020" }]);
  });

  it("answers 400 for a bad query and an empty list without a key", async () => {
    assert.equal((await handleYoutube(request("q="), { YOUTUBE_API_KEY: "k" }, ctx)).status, 400);
    const answer = await handleYoutube(request("q=zelda"), {}, ctx);
    assert.deepEqual(await answer.json(), { results: [] });
  });

  it("asks YouTube with the server key and returns the mapped videos", async () => {
    let asked: URL | null = null;
    const fake = (async (input: URL) => {
      asked = new URL(String(input));
      return Response.json({ items: [{ id: { videoId: "v1" }, snippet: { title: "Review" } }] });
    }) as unknown as typeof fetch;
    const answer = await handleYoutube(request("q=zelda&max=3&lang=ru&key=client"), { YOUTUBE_API_KEY: "server" }, ctx, fake);
    const body = await answer.json() as { results: { id: string }[] };
    assert.equal(body.results[0].id, "v1");
    assert.equal(asked!.searchParams.get("key"), "server");
    assert.equal(asked!.searchParams.get("maxResults"), "3");
    assert.equal(asked!.searchParams.get("regionCode"), "RU");
    assert.match(answer.headers.get("Cache-Control") ?? "", /s-maxage=2592000/);
  });

  it("does not cache a spent quota", async () => {
    const fake = (async () => new Response("quota", { status: 429 })) as unknown as typeof fetch;
    const answer = await handleYoutube(request("q=zelda"), { YOUTUBE_API_KEY: "k" }, ctx, fake);
    assert.deepEqual(await answer.json(), { results: [] });
    assert.equal(answer.headers.get("Cache-Control"), "no-store");
  });
});
