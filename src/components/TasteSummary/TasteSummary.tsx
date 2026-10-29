import { useTranslation } from "react-i18next";
import type { TasteStats } from "../../services/plays/tasteStats";
import styles from "./TasteSummary.module.scss";

interface PlayHint {
  platformId?: number;
  platformName?: string;
}

interface TasteSummaryProps {
  stats: TasteStats;
  plays?: PlayHint[];
}

const platformLabel = (stats: TasteStats, plays: PlayHint[] = []): string | undefined => {
  if (stats.mainPlatformId == null) return undefined;
  const named = plays.find(
    (play) => play.platformId === stats.mainPlatformId && play.platformName,
  );
  return named?.platformName ?? String(stats.mainPlatformId);
};

const TasteSummary = ({ stats, plays = [] }: TasteSummaryProps) => {
  const { t } = useTranslation();
  const platform = platformLabel(stats, plays);
  const hasSignal =
    stats.playedThisMonth > 0 ||
    stats.topGenres.length > 0 ||
    platform != null ||
    stats.avgTicketMinutes != null;

  if (!hasSignal) return null;

  return (
    <section className={styles.block}>
      <h2 className={styles.title}>{t("taste.title")}</h2>
      <ul className={styles.list}>
        {stats.playedThisMonth > 0 && (
          <li>{t("taste.played_this_month", { count: stats.playedThisMonth })}</li>
        )}
        {stats.topGenres.length > 0 && (
          <li>{t("taste.top_genres", { genres: stats.topGenres.join(", ") })}</li>
        )}
        {platform != null && (
          <li>{t("taste.main_platform", { name: platform })}</li>
        )}
        {stats.avgTicketMinutes != null && (
          <li>{t("taste.avg_session", { minutes: stats.avgTicketMinutes })}</li>
        )}
      </ul>
    </section>
  );
};

export default TasteSummary;
