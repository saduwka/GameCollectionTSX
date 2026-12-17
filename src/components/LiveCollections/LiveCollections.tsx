import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { useMyDevices } from "../../hooks/useMyDevices";
import { useLocalePaths } from "../../hooks/useLocalePaths";
import { fetchLiveCollection } from "../../services/collections/fetchLiveCollection";
import {
  LIVE_COLLECTIONS,
  availableLiveCollections,
  liveCollectionKey,
} from "../../services/collections/liveCollections";
import { RAWG_LIST_STALE_TIME } from "../../services/rawgCache";
import { track } from "../../services/analytics/track";
import styles from "./LiveCollections.module.scss";

/** Self-building collections. Rendered only in a real browser: the prerender sets `__PRERENDER__`, so static pages never link to games outside the sitemap. */
const isPrerender = () => typeof window !== "undefined" && (window as Window & { __PRERENDER__?: boolean }).__PRERENDER__ === true;

const LiveCollections = ({ from }: { from: string }) => {
  const { t } = useTranslation();
  const paths = useLocalePaths();
  const { deviceIds } = useMyDevices();
  const [mounted, setMounted] = useState(false);
  const [chosen, setChosen] = useState<string | null>(null);
  useEffect(() => setMounted(!isPrerender()), []);

  const today = useMemo(() => new Date(), []);
  const list = useMemo(() => availableLiveCollections(deviceIds), [deviceIds]);
  const active = list.find((spec) => spec.id === chosen) ?? list[0];

  const { data: games = [], isLoading, isError } = useQuery({
    queryKey: liveCollectionKey(active?.id ?? "", deviceIds, today),
    queryFn: () => fetchLiveCollection(active.query({ today, platformIds: deviceIds })),
    enabled: mounted && !!active,
    staleTime: RAWG_LIST_STALE_TIME * 2,
  });

  if (!mounted || !active || LIVE_COLLECTIONS.length === 0) return null;
  if (isError) return null;

  return (
    <section className={styles.live} aria-labelledby={`live-${from}`}>
      <h2 className={styles.title} id={`live-${from}`}>{t("live.title")}</h2>
      <div className={styles.tabs} role="tablist" aria-label={t("live.title")}>
        {list.map((spec) => (
          <button
            key={spec.id}
            type="button"
            role="tab"
            aria-selected={spec.id === active.id}
            className={spec.id === active.id ? styles.tabActive : styles.tab}
            onClick={() => {
              setChosen(spec.id);
              track("live_collection_open", { id: spec.id, from });
            }}
          >
            {t(`live.items.${spec.id}.title`)}
          </button>
        ))}
      </div>
      <p className={styles.hint}>{t(`live.items.${active.id}.hint`)}</p>
      <div className={styles.rail} aria-busy={isLoading}>
        {isLoading
          ? Array.from({ length: 6 }, (_, index) => <span key={index} className={styles.skeleton} />)
          : games.map((game) => (
              <Link
                key={game.id}
                to={paths.game(game.id)}
                className={styles.poster}
                onClick={() => track("game_open", { game_id: game.id, from: `live_${active.id}` })}
              >
                <span className={styles.art}>
                  <img src={game.background_image} alt="" loading="lazy" decoding="async" width={336} height={448} />
                </span>
                <span className={styles.name}>{game.name}</span>
                <span className={styles.meta}>{game.released ? game.released.slice(0, 4) : ""}</span>
              </Link>
            ))}
      </div>
      {!isLoading && games.length === 0 && <p className={styles.hint}>{t("live.empty")}</p>}
    </section>
  );
};

export default LiveCollections;
