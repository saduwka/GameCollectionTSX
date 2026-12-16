import apiClient from "../apiClient";
import type { RawGame, Game } from "../../types/game";
import { normalizeGame } from "../games/normalizeGame";
import { isSafeCandidate } from "../recommendations/safeCandidate";
import type { LiveQuery } from "./liveCollections";

export const LIVE_COLLECTION_SIZE = 12;

export const fetchLiveCollection = async (query: LiveQuery): Promise<Game[]> => {
  const { data } = await apiClient.get("/games", { params: { ...query, page: 1, page_size: 24 } });
  return (data.results as RawGame[])
    .filter((raw) => /\p{L}/u.test(raw.name))
    .map(normalizeGame)
    .filter((game) => game.background_image && isSafeCandidate(game))
    .slice(0, LIVE_COLLECTION_SIZE);
};
