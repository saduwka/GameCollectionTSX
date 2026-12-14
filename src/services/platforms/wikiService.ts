import axios from "axios";

export interface WikiData {
  title: string;
  extract: string;
  thumbnail?: string;
  content_urls?: {
    desktop: {
      page: string;
    };
  };
}

export const getWiki = async (query: string, lang: 'ru' | 'en' = 'ru'): Promise<WikiData | null> => {
  const title = query.replace(/\s+/g, "_");
  const url = `https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`;
  
  try {
    const response = await axios.get(url);
    return response.data;
  } catch (error) {
    if (lang === 'ru') {
      return getWiki(query, 'en');
    }
    if (!axios.isAxiosError(error) || error.response?.status !== 404) {
      console.error(`Error fetching Wiki for ${query}:`, error);
    }
    return null;
  }
};

export const getPlatformWiki = getWiki;
