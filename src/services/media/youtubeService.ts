// FILE: src/services/media/youtubeService.ts
import apiClient from "../apiClient";
import en from "../../locales/en/translation.json";
import ru from "../../locales/ru/translation.json";

export interface YouTubeVideo {
  id: string;
  title: string;
  thumbnail: string;
  channelTitle: string;
  publishedAt: string;
}

/** The worker holds the YouTube key and keeps each answer for a month, so a page view costs no quota. */
export const searchYouTubeVideos = async (query: string, maxResults = 5, lang: string = "en"): Promise<YouTubeVideo[]> => {
  try {
    const { data } = await apiClient.get<{ results: YouTubeVideo[] }>("/youtube/search", {
      params: { q: query, max: maxResults, lang },
    });
    return data.results ?? [];
  } catch {
    return [];
  }
};

export const getGameMedia = async (gameName: string, lang: string = "en") => {
  const reviewQuery = lang.startsWith("ru")
    ? ru.seo.youtube_review_query
    : en.seo.youtube_review_query;
  const [ost, reviews] = await Promise.all([
    searchYouTubeVideos(`${gameName} OST`, 3, lang),
    searchYouTubeVideos(`${gameName} ${reviewQuery}`, 6, lang),
  ]);

  return { ost, reviews };
};
