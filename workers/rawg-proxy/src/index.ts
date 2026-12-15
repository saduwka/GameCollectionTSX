import {
	buildUpstreamUrl,
	PARAM_ALLOW,
	cacheControl,
	isAllowedPath,
	publicCacheUrl,
	scrubPayload,
} from "./proxy";
import { hasIgdb, routeIgdb, type IgdbResult } from "./igdb/router";
import { handleTonightIntent } from "./tonight/handleIntent";
import { handleTonight } from "./tonight/handleTonight";
import { handleYoutube } from "./youtube/handleYoutube";

export interface Env {
	RAWG_API_KEY: string;
	IGDB_CLIENT_ID?: string;
	IGDB_CLIENT_SECRET?: string;
	ALLOWED_ORIGINS: string;
	AI?: Ai;
	LLM_BASE_URL?: string;
	LLM_API_KEY?: string;
	LLM_MODEL?: string;
	YOUTUBE_API_KEY?: string;
}

const IGDB_CACHE_VERSION = "3";

const corsHeaders = (request: Request, allowedOrigins: string): Record<string, string> => {
	const origin = request.headers.get("Origin") ?? "";
	const allowed = allowedOrigins.split(",").map((entry) => entry.trim()).includes(origin);
	if (!allowed) return {};
	return {
		"Access-Control-Allow-Origin": origin,
		Vary: "Origin",
	};
};

const json = (body: unknown, status: number, headers: HeadersInit) =>
	new Response(JSON.stringify(body), {
		status,
		headers: { ...headers, "Content-Type": "application/json; charset=utf-8" },
	});

const withCors = (response: Response, cors: Record<string, string>) => {
	const headers = new Headers(response.headers);
	for (const [name, value] of Object.entries(cors)) headers.set(name, value);
	return new Response(response.body, { status: response.status, headers });
};

export default {
	async fetch(request, env, ctx): Promise<Response> {
		const cors = corsHeaders(request, env.ALLOWED_ORIGINS ?? "");
		if (request.method === "OPTIONS") {
			return new Response(null, {
				status: 204,
				headers: {
					...cors,
					"Access-Control-Allow-Methods": "GET, POST",
					"Access-Control-Allow-Headers": "Content-Type",
					"Access-Control-Max-Age": "86400",
				},
			});
		}

		const incoming = new URL(request.url);
		if (incoming.pathname === "/tonight/intent") {
			if (request.method !== "POST") return json({ error: "method_not_allowed" }, 405, cors);
			return withCors(await handleTonightIntent(request, env), cors);
		}

		if (request.method !== "GET") return new Response(null, { status: 405, headers: cors });

		if (incoming.pathname === "/tonight") {
			return withCors(await handleTonight(request, env, ctx), cors);
		}
		if (incoming.pathname === "/youtube/search") {
			return withCors(await handleYoutube(request, env, ctx), cors);
		}
		if (!isAllowedPath(incoming.pathname)) return json({ error: "not_found" }, 404, cors);
		if (hasIgdb(env)) {
			// IGDB mode: answer RAWG-shaped JSON. Routes not ported yet fail loudly instead of calling RAWG.
			const cache = caches.default;
			// Key on known params only, in a stable order, so stray query strings cannot fill the cache.
			const keyUrl = new URL(incoming.origin + incoming.pathname);
			for (const name of [...PARAM_ALLOW].sort()) {
				const value = incoming.searchParams.get(name);
				if (value !== null) keyUrl.searchParams.set(name, value);
			}
			// Cached answers live a day per data centre. Bump this when the shape of an answer changes, so a deploy does not serve yesterday's copy.
			keyUrl.searchParams.set("cache_version", IGDB_CACHE_VERSION);
			const cacheKey = new Request(keyUrl.toString(), { method: "GET" });
			const cached = await cache.match(cacheKey);
			if (cached) return withCors(cached, cors);
			let result: IgdbResult | null;
			try {
				result = await routeIgdb(incoming, env);
			} catch {
				console.error(`igdb unavailable ${incoming.pathname}`);
				return json({ error: "upstream_unavailable" }, 502, cors);
			}
			if (result === null) return json({ error: "not_implemented" }, 501, cors);
			if (result.status !== 200) return json(result.body, result.status, cors);
			const headers = new Headers({
				"Content-Type": "application/json; charset=utf-8",
				"Cache-Control": cacheControl(incoming.pathname),
			});
			const body = JSON.stringify(result.body);
			ctx.waitUntil(cache.put(cacheKey, new Response(body, { status: 200, headers })).catch(() => undefined));
			return withCors(new Response(body, { status: 200, headers }), cors);
		}
		if (!env.RAWG_API_KEY) return json({ error: "upstream_unavailable" }, 502, cors);

		const upstream = buildUpstreamUrl(incoming.pathname, incoming.searchParams, env.RAWG_API_KEY);
		const cacheKey = new Request(publicCacheUrl(incoming.origin, incoming.pathname, upstream).toString(), {
			method: "GET",
		});
		const cache = caches.default;
		const cached = await cache.match(cacheKey);
		if (cached) return withCors(cached, cors);

		let upstreamResponse: Response;
		try {
			upstreamResponse = await fetch(upstream, { signal: AbortSignal.timeout(10_000) });
		} catch {
			console.error(`rawg unavailable ${incoming.pathname}`);
			return json({ error: "upstream_unavailable" }, 502, cors);
		}
		if (!upstreamResponse.ok) {
			console.error(`rawg ${upstreamResponse.status} ${incoming.pathname}`);
			return json({ error: "upstream_error" }, upstreamResponse.status, cors);
		}

		let payload: unknown;
		try {
			payload = scrubPayload(JSON.parse(await upstreamResponse.text()), env.RAWG_API_KEY, incoming.origin);
		} catch {
			console.error(`rawg unavailable ${incoming.pathname}`);
			return json({ error: "upstream_unavailable" }, 502, cors);
		}

		const body = JSON.stringify(payload);
		const headers = new Headers({
			"Content-Type": "application/json; charset=utf-8",
			"Cache-Control": cacheControl(incoming.pathname),
		});
		ctx.waitUntil(cache.put(cacheKey, new Response(body, { status: 200, headers })).catch(() => undefined));
		return withCors(new Response(body, { status: 200, headers }), cors);
	},
} satisfies ExportedHandler<Env>;
