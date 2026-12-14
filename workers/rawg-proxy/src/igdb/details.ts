import { fromPublicId, toPublicId } from "./catalog";
import { igdbQuery, type IgdbEnv } from "./client";
import { FIELDS, playtimeHours, toRawgGame, type IgdbGame } from "./games";

// IGDB website type -> RAWG store id (the names the app already knows).
const STORE_TYPES: Record<number, number> = { 13: 1, 22: 2, 23: 3, 10: 4, 11: 4, 17: 5, 24: 6, 12: 8, 16: 11 };
const OFFICIAL_SITE = 1;

interface Company { developer?: boolean; publisher?: boolean; company: { id: number; name: string } }
interface Related { id: number; name: string; cover?: { image_id: string } }
interface IgdbDetail extends IgdbGame {
  summary?: string;
  storyline?: string;
  websites?: { url: string; type: number }[];
  involved_companies?: Company[];
  dlcs?: Related[];
  expansions?: Related[];
  standalone_expansions?: Related[];
  collections?: { games?: Related[] }[];
  similar_games?: number[];
}

const DETAIL_FIELDS = `${FIELDS},summary,storyline,websites.url,websites.type,involved_companies.developer,involved_companies.publisher,involved_companies.company.id,involved_companies.company.name,dlcs.name,dlcs.cover.image_id,expansions.name,expansions.cover.image_id,standalone_expansions.name,standalone_expansions.cover.image_id,collections.games.name,collections.games.cover.image_id,similar_games`;

const cover = (game: Related) => (game.cover ? `https://images.igdb.com/igdb/image/upload/t_1080p/${game.cover.image_id}.jpg` : "");
const related = (game: Related) => ({ id: toPublicId(game.id), name: game.name, background_image: cover(game) });

const loadGame = async (env: IgdbEnv, publicId: number, fetchImpl: typeof fetch) => {
  const id = fromPublicId(publicId);
  if (id === null) return null; // a legacy RAWG id: not resolvable without RAWG
  const [game] = await igdbQuery<IgdbDetail[]>(env, "games", `fields ${DETAIL_FIELDS}; where id = ${id};`, fetchImpl);
  return game ?? null;
};

const storeLinks = (game: IgdbDetail) => {
  const seen = new Set<number>();
  return (game.websites ?? []).flatMap((site, index) => {
    const storeId = STORE_TYPES[site.type];
    if (!storeId || seen.has(storeId)) return [];
    seen.add(storeId);
    return [{ id: index + 1, store_id: storeId, url: site.url }];
  });
};

const pickCompanies = (game: IgdbDetail, role: "developer" | "publisher") =>
  (game.involved_companies ?? []).filter((entry) => entry[role]).map((entry) => entry.company);

export const handleDetail = async (publicId: number, sub: string | undefined, env: IgdbEnv, fetchImpl: typeof fetch = fetch) => {
  const game = await loadGame(env, publicId, fetchImpl);
  if (!game) return { status: 404, body: { detail: "Not found." } };
  const list = (results: unknown[]) => ({ status: 200, body: { count: results.length, next: null, previous: null, results } });

  switch (sub) {
    case undefined: {
      const hours = await playtimeHours(env, [game.id], fetchImpl);
      const site = game.websites?.find((entry) => entry.type === OFFICIAL_SITE)?.url ?? null;
      return {
        status: 200,
        body: {
          ...toRawgGame(game, hours.get(game.id)),
          description_raw: [game.summary, game.storyline].filter(Boolean).join("\n\n"),
          website: site,
          developers: pickCompanies(game, "developer").map(({ id, name }) => ({ id, name })),
          publishers: pickCompanies(game, "publisher").map(({ name }) => ({ name })),
          stores: storeLinks(game).map((link) => ({ id: link.id, url: link.url, store: { id: link.store_id } })),
          background_image_additional: game.screenshots?.[1] ? `https://images.igdb.com/igdb/image/upload/t_1080p/${game.screenshots[1].image_id}.jpg` : "",
        },
      };
    }
    case "screenshots":
      return list((game.screenshots ?? []).map((shot, index) => ({ id: index + 1, image: `https://images.igdb.com/igdb/image/upload/t_1080p/${shot.image_id}.jpg` })));
    case "movies": // IGDB only has YouTube ids and the app plays direct video files
      return list([]);
    case "stores":
      return list(storeLinks(game));
    case "additions":
      return list([...(game.dlcs ?? []), ...(game.expansions ?? []), ...(game.standalone_expansions ?? [])].map(related));
    case "game-series":
      return list((game.collections?.[0]?.games ?? []).filter((entry) => entry.id !== game.id).map(related));
    case "suggested": {
      const ids = (game.similar_games ?? []).slice(0, 20);
      if (!ids.length) return list([]);
      const similar = await igdbQuery<IgdbGame[]>(env, "games", `fields ${FIELDS}; where id = (${ids.join(",")}); limit 20;`, fetchImpl);
      return list(similar.map((entry) => toRawgGame(entry)));
    }
    default:
      return { status: 404, body: { detail: "Not found." } };
  }
};
