// FILE: src/components/YouTubeSection/YouTubeSection.tsx
import React from "react";
import { useTranslation } from "react-i18next";
import type { YouTubeVideo } from "../../services/media/youtubeService";
import { Play } from "lucide-react";
import styles from "./YouTubeSection.module.scss";

interface YouTubeSectionProps {
  title: string;
  videos: YouTubeVideo[];
  loading: boolean;
}

const YouTubeSection: React.FC<YouTubeSectionProps> = ({ title, videos, loading }) => {
  const { t } = useTranslation();
  if (!loading && videos.length === 0) return null;

  return (
    <div className={styles.section}>
      <h2 className={styles.title}>{title}</h2>
      {loading ? (
        <div className={styles.loader}>{t('common.loading')}</div>
      ) : (
        <div className={styles.grid}>
          {videos.map((video) => (
            <a
              key={video.id}
              href={`https://www.youtube.com/watch?v=${video.id}`}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.videoCard}
            >
              <div className={styles.thumbnailWrapper}>
                <img src={video.thumbnail} alt={video.title} className={styles.thumbnail} loading="lazy" width={480} height={360} />
                <div className={styles.playIcon}><Play size={22} fill="currentColor" aria-hidden="true" /></div>
              </div>
              <div className={styles.info}>
                <h3 className={styles.videoTitle} title={video.title}>
                  {video.title.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'")}
                </h3>
                <p className={styles.channelName}>{video.channelTitle}</p>
              </div>
            </a>
          ))}
        </div>
      )}
    </div>
  );
};

export default YouTubeSection;
