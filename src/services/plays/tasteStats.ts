export interface TasteStats {
  playedThisMonth: number;
  topGenres: string[];
  mainPlatformId?: number;
  avgTicketMinutes?: number;
}

/** Minimal play shape needed for taste aggregation. */
export interface TastePlayInput {
  playedAt: string;
  genres?: string[];
  platformId?: number;
  ticketMinutes?: number;
}

/** Aggregate play diary into a compact taste summary. */
export const tasteStats = (plays: TastePlayInput[]): TasteStats => {
  const monthKey = new Date().toISOString().slice(0, 7);
  const playedThisMonth = plays.filter((play) => play.playedAt.slice(0, 7) === monthKey).length;

  const genreCounts = new Map<string, number>();
  for (const play of plays) {
    for (const genre of play.genres ?? []) {
      if (!genre) continue;
      genreCounts.set(genre, (genreCounts.get(genre) ?? 0) + 1);
    }
  }
  const topGenres = [...genreCounts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 3)
    .map(([genre]) => genre);

  const platformCounts = new Map<number, number>();
  for (const play of plays) {
    if (typeof play.platformId !== "number") continue;
    platformCounts.set(play.platformId, (platformCounts.get(play.platformId) ?? 0) + 1);
  }
  let mainPlatformId: number | undefined;
  let bestCount = 0;
  for (const [id, count] of platformCounts) {
    if (count > bestCount) {
      bestCount = count;
      mainPlatformId = id;
    }
  }

  const withMinutes = plays.filter((play) => typeof play.ticketMinutes === "number");
  const avgTicketMinutes = withMinutes.length
    ? Math.round(
        withMinutes.reduce((sum, play) => sum + (play.ticketMinutes ?? 0), 0) / withMinutes.length,
      )
    : undefined;

  return { playedThisMonth, topGenres, mainPlatformId, avgTicketMinutes };
};
