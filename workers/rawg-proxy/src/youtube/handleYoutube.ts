const SEARCH_URL = "https://www.googleapis.com/youtube/v3/search";
// A search costs 100 of the 10 000 daily units, so an answer is kept for a month.
const KEEP_SECONDS = 30 * 24 * 60 * 60;
const CACHE_VERSION = "1";

export interface YoutubeEnv {
  YOUTUBE_API_KEY?: string;
}

interface SearchItem {
  id?: { videoId?: string };
  snippet?: {
    title?: string;
    channelTitle?: string;
    publishedAt?: string;
    thumbnails?: { high?: { url?: string }; default?: { url?: string } };
  };
}

export const parseYoutubeQuery = (params: URLSearchParams) => {
  const q = (params.get("q") ?? "").replace(/\s+/g, " ").trim();
  if (q.length < 2 || q.length > 120) return null;
  const max = Math.min(Math.max(Number(params.get("max") ?? 5) || 5, 1), 6);
  const lang = params.get("lang") === "ru" ? "ru" : "en";
  return { q, max, lang } as const;
};

export const youtubeCacheKey = (query: { q: string; max: number; lang: string }) =>
  new Request(`https://youtube.internal/v${CACHE_VERSION}/${query.lang}/${query.max}/${encodeURIComponent(query.q.toLowerCase())}`);

export const toVideos = (items: SearchItem[]) =>
  items.flatMap((item) => {
    const id = item.id?.videoId;
    if (!id) return [];
    return [{
      id,
      title: item.snippet?.title ?? "",
      thumbnail: item.snippet?.thumbnails?.high?.url ?? item.snippet?.thumbnails?.default?.url ?? `https://img.youtube.com/vi/${id}/hqdefault.jpg`,
      channelTitle: item.snippet?.channelTitle ?? "",
      publishedAt: item.snippet?.publishedAt ?? "",
    }];
  });

const empty = () => Response.json({ results: [] }, { headers: { "Cache-Control": "no-store" } });

export const handleYoutube = async (
  request: Request,
  env: YoutubeEnv,
  ctx: { waitUntil: (promise: Promise<unknown>) => void },
  fetchImpl: typeof fetch = fetch,
) => {
  const query = parseYoutubeQuery(new URL(request.url).searchParams);
  if (!query) return Response.json({ error: "bad_params" }, { status: 400 });
  if (!env.YOUTUBE_API_KEY) return empty();

  const cache = typeof caches === "undefined" ? null : caches.default;
  const key = youtubeCacheKey(query);
  const cached = cache ? await cache.match(key) : null;
  if (cached) return cached;

  const url = new URL(SEARCH_URL);
  url.searchParams.set("part", "snippet");
  url.searchParams.set("type", "video");
  url.searchParams.set("maxResults", String(query.max));
  url.searchParams.set("q", query.q);
  url.searchParams.set("relevanceLanguage", query.lang);
  url.searchParams.set("regionCode", query.lang === "ru" ? "RU" : "US");
  url.searchParams.set("key", env.YOUTUBE_API_KEY);

  let payload: { items?: SearchItem[] };
  try {
    const response = await fetchImpl(url, { signal: AbortSignal.timeout(8_000) });
    // A spent quota or a bad key is not cached, so the next visit tries again.
    if (!response.ok) return empty();
    payload = await response.json() as { items?: SearchItem[] };
  } catch {
    return empty();
  }

  const body = JSON.stringify({ results: toVideos(payload.items ?? []) });
  const answer = () => new Response(body, {
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": `public, max-age=86400, s-maxage=${KEEP_SECONDS}` },
  });
  if (cache) ctx.waitUntil(cache.put(key, answer()).catch(() => undefined));
  return answer();
};
