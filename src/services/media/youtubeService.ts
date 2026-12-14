// FILE: src/services/media/youtubeService.ts
import axios from "axios";
import en from "../../locales/en/translation.json";
import ru from "../../locales/ru/translation.json";

const RAW_API_KEY = import.meta.env.VITE_YOUTUBE_API_KEY as string | undefined;
/** Treat missing / .env placeholders as unset so local/prod don't silently get empty results. */
const API_KEY =
  RAW_API_KEY && !/^your[_-]?/i.test(RAW_API_KEY.trim()) ? RAW_API_KEY.trim() : undefined;
const BASE_URL = "https://www.googleapis.com/youtube/v3/search";

interface YouTubeSearchItem {
  id: { videoId: string };
  snippet: {
    title: string;
    channelTitle: string;
    publishedAt: string;
    thumbnails: { high?: { url: string }; default?: { url: string } };
  };
}

export interface YouTubeVideo {
  id: string;
  title: string;
  thumbnail: string;
  channelTitle: string;
  publishedAt: string;
}

export const searchYouTubeVideos = async (query: string, maxResults = 5, lang: string = 'en'): Promise<YouTubeVideo[]> => {
  if (!API_KEY) {
    // ... mock data logic ...
    return [
      {
        id: "dQw4w9WgXcQ",
        title: `Mock: ${query} Video 1`,
        thumbnail: "https://img.youtube.com/vi/dQw4w9WgXcQ/0.jpg",
        channelTitle: "Official Channel",
        publishedAt: new Date().toISOString()
      },
      {
        id: "vjNfS-Y6V7w",
        title: `Mock: ${query} Video 2`,
        thumbnail: "https://img.youtube.com/vi/vjNfS-Y6V7w/0.jpg",
        channelTitle: "Gamer Reviews",
        publishedAt: new Date().toISOString()
      }
    ];
  }

  try {
    const response = await axios.get(BASE_URL, {
      params: {
        part: "snippet",
        maxResults: maxResults,
        q: query,
        type: "video",
        key: API_KEY,
        relevanceLanguage: lang,
        regionCode: lang === 'ru' ? 'RU' : 'US'
      }
    });

    return response.data.items.map((item: YouTubeSearchItem) => ({
      id: item.id.videoId,
      title: item.snippet.title,
      thumbnail: item.snippet.thumbnails.high?.url || item.snippet.thumbnails.default?.url,
      channelTitle: item.snippet.channelTitle,
      publishedAt: item.snippet.publishedAt
    }));
  } catch (error) {
    const status = axios.isAxiosError(error) ? error.response?.status : undefined;
    if (status !== 403 && status !== 429) {
      console.error("Error fetching YouTube videos:", error);
    }
    return [];
  }
};

export const getGameMedia = async (gameName: string, lang: string = 'en') => {
  const reviewQuery = lang.startsWith("ru")
    ? ru.seo.youtube_review_query
    : en.seo.youtube_review_query;
  const [ost, reviews] = await Promise.all([
    searchYouTubeVideos(`${gameName} OST`, 3, lang),
    searchYouTubeVideos(`${gameName} ${reviewQuery}`, 6, lang),
  ]);

  return { ost, reviews };
};
