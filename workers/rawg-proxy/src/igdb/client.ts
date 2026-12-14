export interface IgdbEnv {
  IGDB_CLIENT_ID?: string;
  IGDB_CLIENT_SECRET?: string;
}

const TOKEN_URL = "https://id.twitch.tv/oauth2/token";
const API_BASE = "https://api.igdb.com/v4";

let cachedToken: { value: Promise<string>; expiresAt: number } | null = null;

export const resetIgdbToken = () => {
  cachedToken = null;
};

const fetchToken = async (env: IgdbEnv, fetchImpl: typeof fetch) => {
  const url = new URL(TOKEN_URL);
  url.searchParams.set("client_id", env.IGDB_CLIENT_ID ?? "");
  url.searchParams.set("client_secret", env.IGDB_CLIENT_SECRET ?? "");
  url.searchParams.set("grant_type", "client_credentials");
  const response = await fetchImpl(url, { method: "POST", signal: AbortSignal.timeout(10_000) });
  if (!response.ok) throw new Error(`twitch token ${response.status}`);
  return await response.json() as { access_token: string; expires_in: number };
};

// The in-flight promise is cached, so parallel requests share one token call.
const getToken = (env: IgdbEnv, fetchImpl: typeof fetch) => {
  if (cachedToken && cachedToken.expiresAt > Date.now()) return cachedToken.value;
  const entry = { value: Promise.resolve(""), expiresAt: Infinity };
  entry.value = fetchToken(env, fetchImpl).then((body) => {
    // Refresh an hour early so a token never expires mid-request.
    entry.expiresAt = Date.now() + (body.expires_in - 3600) * 1000;
    return body.access_token;
  });
  entry.value.catch(() => {
    if (cachedToken === entry) cachedToken = null;
  });
  cachedToken = entry;
  return entry.value;
};

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** POST an Apicalypse query. Retries once on a stale token (401) or the 4 req/s limit (429). */
export const igdbQuery = async <T>(
  env: IgdbEnv,
  endpoint: string,
  query: string,
  fetchImpl: typeof fetch = fetch,
): Promise<T> => {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const response = await fetchImpl(`${API_BASE}/${endpoint}`, {
      method: "POST",
      headers: {
        "Client-ID": env.IGDB_CLIENT_ID ?? "",
        Authorization: `Bearer ${await getToken(env, fetchImpl)}`,
        Accept: "application/json",
      },
      body: query,
      signal: AbortSignal.timeout(10_000),
    });
    if (response.status === 401) resetIgdbToken();
    if ((response.status === 401 || response.status === 429) && attempt === 0) {
      await wait(response.status === 429 ? 400 : 0);
      continue;
    }
    if (!response.ok) throw new Error(`igdb ${endpoint} ${response.status}`);
    return await response.json() as T;
  }
  throw new Error(`igdb ${endpoint} retry failed`);
};
