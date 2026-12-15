import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Play } from "lucide-react";
import styles from "./TrailerPlayer.module.scss";

interface TrailerPlayerProps {
  videoId: string;
  title: string;
  poster?: string;
}

/** A poster until the first tap, so a game page loads no YouTube player by default. */
const TrailerPlayer = ({ videoId, title, poster }: TrailerPlayerProps) => {
  const { t } = useTranslation();
  const [playing, setPlaying] = useState(false);

  if (playing) {
    return (
      <div className={styles.frame}>
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0`}
          title={title}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
        />
      </div>
    );
  }

  return (
    <button type="button" className={styles.frame} onClick={() => setPlaying(true)} aria-label={`${t("game_page.details.play_trailer")}: ${title}`}>
      {poster ? <img src={poster} alt="" loading="lazy" width={480} height={360} /> : null}
      <span className={styles.play}><Play size={26} fill="currentColor" aria-hidden="true" /></span>
    </button>
  );
};

export default TrailerPlayer;
