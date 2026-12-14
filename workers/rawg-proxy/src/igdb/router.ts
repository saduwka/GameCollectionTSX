import { handleDetail } from "./details";
import { handleGames, handleGenres, handlePlatform, handlePlatforms } from "./games";
import type { IgdbEnv } from "./client";

export const hasIgdb = (env: IgdbEnv) => Boolean(env.IGDB_CLIENT_ID && env.IGDB_CLIENT_SECRET);

export interface IgdbResult {
  status: number;
  body: unknown;
}

/** Answers RAWG-shaped JSON for the routes the adapter covers; null for the rest. */
export const routeIgdb = async (incoming: URL, env: IgdbEnv, fetchImpl: typeof fetch = fetch): Promise<IgdbResult | null> => {
  const path = incoming.pathname;
  const ok = (body: unknown) => ({ status: 200, body });
  if (path === "/games") return ok(await handleGames(incoming, env, fetchImpl));
  if (path === "/genres") return ok(handleGenres());
  if (path === "/platforms") return ok(handlePlatforms(incoming.searchParams.get("search")));
  const platform = /^\/platforms\/(\d+)$/.exec(path);
  if (platform) {
    const found = handlePlatform(Number(platform[1]));
    return found ? ok(found) : { status: 404, body: { detail: "Not found." } };
  }
  const detail = /^\/games\/(\d+)(?:\/([a-z-]+))?$/.exec(path);
  if (detail) return handleDetail(Number(detail[1]), detail[2], env, fetchImpl);
  return null;
};
