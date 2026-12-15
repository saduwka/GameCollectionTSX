// FILE: src/services/match/feedAlgorithm.ts
// Ranks the next swipe cards.
// Reactive: learns from the last N swipes and biases toward liked genres/tags.

import type { Game } from "../../types/game";
import { BROAD_GENRES } from "../games/primaryGenre";
import type { SwipeRecord } from "./swipeStore";

const RECENT_SWIPES_WINDOW = 20;
const LIKE_WEIGHT = 1.2;
const DISLIKE_WEIGHT = -2.5; // dislike weighs more than like
// Action and Adventure fit almost everything, so they count for less than Shooter or RPG
const BROAD_GENRE_SHARE = 0.4;
const RANDOM_NOISE = 0.1; // light noise for variety without drowning the signal

export interface GenreScore {
  [genre: string]: number;
}

/** Builds genre/tag weights from the last N swipes. */
export const computeTasteProfile = (swipes: SwipeRecord[]): {
  genreScores: GenreScore;
  tagScores: GenreScore;
} => {
  const recent = swipes.slice(0, RECENT_SWIPES_WINDOW);
  const genreScores: GenreScore = {};
  const tagScores: GenreScore = {};

  for (const swipe of recent) {
    const weight = swipe.action === "like" ? LIKE_WEIGHT : DISLIKE_WEIGHT;
    for (const g of swipe.genres) {
      const share = BROAD_GENRES.has(g.toLowerCase()) ? BROAD_GENRE_SHARE : 1;
      genreScores[g] = (genreScores[g] || 0) + weight * share;
    }
    for (const t of swipe.tags) {
      tagScores[t] = (tagScores[t] || 0) + weight;
    }
  }

  return { genreScores, tagScores };
};

/** Scores one game against the taste profile. */
const scoreGame = (
  game: Game,
  genreScores: GenreScore,
  tagScores: GenreScore
): number => {
  let score = 0;

  // RAWG rating and Metacritic as a quality base
  const qualityScore = (game.rating || 0) * 0.4 + (game.metacritic ? game.metacritic / 20 : 0);
  score += qualityScore;

  // Genre match bonus
  for (const g of game.genres || []) {
    score += genreScores[g] || 0;
  }

  // Tag match bonus (slightly stronger relative weight)
  const gameTags = (game as Game & { tags?: { name: string }[] }).tags;
  if (gameTags) {
    for (const t of gameTags) {
      score += (tagScores[t.name] || 0) * 0.8;
    }
  }

  // Noise for diversity
  score += (Math.random() - 0.5) * RANDOM_NOISE;

  return score;
};

/**
 * Takes a game pool and swipe history; returns a relevance-sorted list.
 * Applies a hard quality filter first.
 */
export const rankFeed = (
  pool: Game[],
  swipes: SwipeRecord[],
  excludeIds: Set<number> = new Set()
): Game[] => {
  const swipedIds = new Set(swipes.map((s) => String(s.gameId)));
  const excludedStrings = new Set(Array.from(excludeIds).map((id) => String(id)));
  
  // Quality filter
  const candidates = pool.filter(
    (g) => {
      const gIdStr = String(g.id);
      
      // Basics
      if (swipedIds.has(gIdStr) || excludedStrings.has(gIdStr) || !g.background_image) {
        return false;
      }

      // Drop very low ratings when a rating exists
      const minRating = g.rating || 0;
      if (minRating > 0 && minRating < 2.5) return false;
      
      return true;
    }
  );

  const { genreScores, tagScores } = computeTasteProfile(swipes);
  const hasProfile = Object.keys(genreScores).length > 0 || Object.keys(tagScores).length > 0;

  if (!hasProfile) {
    // New users: prefer Metacritic + high RAWG rating
    return [...candidates].sort(
      (a, b) => {
        const scoreA = (a.rating || 0) + (a.metacritic ? a.metacritic / 20 : 0);
        const scoreB = (b.rating || 0) + (b.metacritic ? b.metacritic / 20 : 0);
        return scoreB - scoreA + (Math.random() - 0.5) * 0.2;
      }
    );
  }

  return [...candidates].sort(
    (a, b) => scoreGame(b, genreScores, tagScores) - scoreGame(a, genreScores, tagScores)
  );
};

/** Top genres by positive score — for a taste-profile display. */
export const getTopGenres = (swipes: SwipeRecord[], limit = 3): string[] => {
  const { genreScores } = computeTasteProfile(swipes);
  return Object.entries(genreScores)
    .filter(([, score]) => score > 0)
    .sort(([, a], [, b]) => b - a)
    .slice(0, limit)
    .map(([genre]) => genre);
};
