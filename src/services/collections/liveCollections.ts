/** Collections that build themselves from the catalog: a rolling date window, a tag or a genre. */
export interface LiveQuery {
  ordering: string;
  dates?: string;
  genres?: string;
  tags?: string;
  platforms?: string;
  metacritic?: string;
}

export interface LiveContext {
  today: Date;
  platformIds: number[];
}

export interface LiveCollectionSpec {
  id: string;
  /** Needs the player's platforms; hidden without them. */
  needsPlatforms?: boolean;
  query: (context: LiveContext) => LiveQuery;
}

const DAY = 86_400_000;

export const isoDay = (date: Date) => date.toISOString().slice(0, 10);

/** `from,to` for the `dates` parameter: the last `days` days up to and including today. */
export const lastDays = (today: Date, days: number) => `${isoDay(new Date(today.getTime() - days * DAY))},${isoDay(today)}`;

export const LIVE_COLLECTIONS: LiveCollectionSpec[] = [
  {
    id: "my-platform",
    needsPlatforms: true,
    query: ({ today, platformIds }) => ({
      ordering: "-metacritic",
      dates: lastDays(today, 365 * 3),
      platforms: platformIds.join(","),
    }),
  },
  { id: "fresh", query: ({ today }) => ({ ordering: "-metacritic", dates: lastDays(today, 120) }) },
  { id: "year-best", query: ({ today }) => ({ ordering: "-metacritic", dates: lastDays(today, 365) }) },
  { id: "coop", query: ({ today }) => ({ ordering: "-metacritic", tags: "co-op,local-co-op", dates: lastDays(today, 365 * 6) }) },
  { id: "puzzle", query: ({ today }) => ({ ordering: "-metacritic", genres: "puzzle", dates: lastDays(today, 365 * 6) }) },
  { id: "indie", query: ({ today }) => ({ ordering: "-metacritic", genres: "indie", dates: lastDays(today, 365 * 3) }) },
  { id: "open-world", query: ({ today }) => ({ ordering: "-metacritic", tags: "open-world", dates: lastDays(today, 365 * 6) }) },
  { id: "horror", query: ({ today }) => ({ ordering: "-metacritic", tags: "horror", dates: lastDays(today, 365 * 6) }) },
  { id: "classics", query: () => ({ ordering: "-metacritic", dates: "1985-01-01,2009-12-31", metacritic: "85,100" }) },
];

export const availableLiveCollections = (platformIds: number[]) =>
  LIVE_COLLECTIONS.filter((spec) => !spec.needsPlatforms || platformIds.length > 0);

/** One cache entry per collection per day, so the list rolls forward with the date window. */
export const liveCollectionKey = (id: string, platformIds: number[], today: Date) => [
  "live-collection",
  id,
  id === "my-platform" ? [...platformIds].sort((a, b) => a - b).join(",") : "",
  isoDay(today),
];
