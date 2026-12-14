import { useEffect, useState } from "react";
import { Navigate, Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { toast } from "react-hot-toast";
import { useAuth } from "../../context/AuthContext";
import {
  getPublicProfile,
  getUserCollection,
  savePublicProfile,
  type CollectedGame,
} from "../../services/collection/collectionService";
import { getUserPlays, type Play } from "../../services/plays/playsService";
import { tasteStats } from "../../services/plays/tasteStats";
import { track } from "../../services/analytics/track";
import type { TFunction } from "i18next";
import { collectionKeys } from "../../services/collection/queryKeys";
import { useMyDevices } from "../../hooks/useMyDevices";
import { useLocalePaths } from "../../hooks/useLocalePaths";
import type { DeviceChoice } from "../../services/platforms/deviceStore";
import DevicePicker from "../../components/DevicePicker/DevicePicker";
import LogoutButton from "../../components/LogoutButton/LogoutButton";
import PageMeta from "../../components/PageMeta/PageMeta";
import ShareTicket from "../../components/ShareTicket/ShareTicket";
import TasteSummary from "../../components/TasteSummary/TasteSummary";
import Button from "../../components/ui/Button";
import Ticket from "../../components/ui/Ticket";
import { collectionShelfPath } from "../../seo/canonicalUrl";
import styles from "./ProfilePage.module.scss";
import { Star } from "lucide-react";
import { savedGamePath } from "../../services/collection/legacyIds";

// ── Diary helpers ─────────────────────────────────────────────────────────────

const monthKey = (isoDate: string) => isoDate.slice(0, 7); // "YYYY-MM"

const formatMonth = (key: string) => {
  const [year, month] = key.split("-");
  return new Date(Number(year), Number(month) - 1, 1).toLocaleDateString(undefined, {
    month: "long",
    year: "numeric",
  });
};

const StarRating = ({ value }: { value: number }) => {
  const full = Math.floor(value / 2);
  const half = value % 2 === 1;
  return (
    <span aria-label={`${value / 2} / 5`}>
      {Array.from({ length: full }).map((_, i) => (
        <Star key={`f${i}`} size={14} fill="currentColor" aria-hidden="true" />
      ))}
      {half ? "½" : ""}
      {Array.from({ length: Math.max(0, 5 - full - (half ? 1 : 0)) }).map((_, i) => (
        <Star key={`e${i}`} size={14} aria-hidden="true" />
      ))}
    </span>
  );
};

const DiaryList = ({
  plays,
  shelf,
  gamePath,
  t,
}: {
  plays: Play[];
  shelf: CollectedGame[];
  gamePath: (id: number | string) => string;
  t: TFunction;
}) => {
  const byMonth = new Map<string, Play[]>();
  for (const play of plays) {
    const key = monthKey(play.playedAt);
    const group = byMonth.get(key) ?? [];
    group.push(play);
    byMonth.set(key, group);
  }

  const shelfById = new Map(shelf.map((game) => [game.id, game]));

  return (
    <div>
      {[...byMonth.entries()].map(([key, group]) => (
        <div key={key} style={{ marginBottom: 24 }}>
          <p style={{ fontFamily: "var(--mono)", fontSize: "var(--fs-xs)", color: "var(--dim)", textTransform: "uppercase", letterSpacing: "0.06em", margin: "0 0 10px" }}>
            {formatMonth(key)}
          </p>
          {group.map((play) => {
            const game = shelfById.get(play.gameId);
            const gameName = game?.name ?? t("diary.game_id", { id: play.gameId });
            const mood = play.ticketMood || "played";
            const moodLabel = play.ticketMood
              ? t(`landing.mood_${play.ticketMood}`, { defaultValue: play.ticketMood })
              : t("diary.source_manual");
            return (
              <div
                key={play.id}
                style={{
                  padding: "10px 0",
                  borderTop: "1px solid var(--faint)",
                  display: "flex",
                  gap: 12,
                  alignItems: "flex-start",
                }}
              >
                <div style={{ flex: 1 }}>
                  <p style={{ margin: "0 0 2px", fontWeight: 600 }}>{gameName}</p>
                  <p style={{ margin: 0, fontSize: "var(--fs-xs)", color: "var(--dim)" }}>
                    {new Date(play.playedAt).toLocaleDateString()} ·{" "}
                    {play.source === "ticket" ? t("diary.source_ticket") : t("diary.source_manual")}
                    {play.rating != null && (
                      <> · <StarRating value={play.rating} /></>
                    )}
                  </p>
                  {play.note && (
                    <p style={{ margin: "4px 0 0", fontSize: "var(--fs-s)", color: "var(--ink)" }}>
                      {play.note}
                    </p>
                  )}
                </div>
                <div style={{ flexShrink: 0, minWidth: 140, maxWidth: 200 }}>
                  <ShareTicket
                    gameName={gameName}
                    coverUrl={game?.background_image || undefined}
                    minutes={play.ticketMinutes ?? 120}
                    moodLabel={moodLabel}
                    platformLabel={game?.playingOn || t("landing.platform")}
                    sharePath={gamePath(play.gameId)}
                    mood={mood}
                  />
                </div>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────

const ProfilePage = () => {
  const { t } = useTranslation();
  const { user, authLoading } = useAuth();
  const queryClient = useQueryClient();
  const { devices, save } = useMyDevices();
  const { game: gamePathForLocale } = useLocalePaths();
  const [isPublic, setIsPublic] = useState(false);
  const [favoriteIds, setFavoriteIds] = useState<number[]>([]);
  const [savingSettings, setSavingSettings] = useState(false);
  const [savingFavorites, setSavingFavorites] = useState(false);

  const { data: shelf = [] } = useQuery({
    queryKey: collectionKeys.user(user?.uid ?? "guest"),
    queryFn: () => getUserCollection(),
    enabled: !!user,
  });

  const { data: publicProfile } = useQuery({
    queryKey: collectionKeys.publicSettings(user?.uid ?? "guest"),
    queryFn: () => getPublicProfile(),
    enabled: !!user,
  });

  const { data: plays = [] } = useQuery({
    queryKey: ["plays", user?.uid ?? "guest"],
    queryFn: () => getUserPlays(user?.uid, 100),
    enabled: !!user,
    staleTime: 60 * 1000,
  });

  useEffect(() => {
    if (!publicProfile) return;
    setIsPublic(publicProfile.isPublic === true);
    setFavoriteIds(publicProfile.favoriteGameIds ?? []);
  }, [publicProfile]);

  if (authLoading) return null;

  if (!user) return <Navigate to={collectionShelfPath()} replace />;

  const persistProfile = async (next: {
    isPublic: boolean;
    favoriteGameIds: number[];
  }) => {
    await savePublicProfile({
      isPublic: next.isPublic,
      displayName: user.displayName || "",
      photoURL: user.photoURL || "",
      favoriteGameIds: next.favoriteGameIds,
    });
    await queryClient.invalidateQueries({ queryKey: collectionKeys.settings(user.uid) });
    await queryClient.invalidateQueries({ queryKey: collectionKeys.publicSettings(user.uid) });
  };

  const persistPrivacy = async (nextPublic: boolean) => {
    setSavingSettings(true);
    setIsPublic(nextPublic);
    try {
      await persistProfile({ isPublic: nextPublic, favoriteGameIds: favoriteIds });
      toast.success(t("profile.settings_saved"));
    } catch {
      setIsPublic(!nextPublic);
      toast.error(t("profile.settings_failed"));
    } finally {
      setSavingSettings(false);
    }
  };

  const toggleFavorite = (gameId: number) => {
    setFavoriteIds((prev) => {
      if (prev.includes(gameId)) return prev.filter((id) => id !== gameId);
      if (prev.length >= 4) return prev;
      return [...prev, gameId];
    });
  };

  const saveFavorites = async () => {
    setSavingFavorites(true);
    try {
      await persistProfile({ isPublic, favoriteGameIds: favoriteIds });
      toast.success(t("profile.settings_saved"));
    } catch {
      toast.error(t("profile.settings_failed"));
    } finally {
      setSavingFavorites(false);
    }
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/collection/${user.uid}`);
      toast.success(t("profile.link_copied"));
    } catch {
      toast.error(t("profile.settings_failed"));
    }
  };

  const onDevices = async (next: DeviceChoice[]) => {
    try {
      await save(next);
    } catch {
      toast.error(t("profile.settings_failed"));
    }
  };

  const stats = tasteStats(plays);
  const favoritesDirty =
    JSON.stringify(favoriteIds) !== JSON.stringify(publicProfile?.favoriteGameIds ?? []);

  return (
    <div className={styles.profilePage}>
      <PageMeta
        title={user.displayName ? t("profile.title_with_name", { name: user.displayName }) : t("profile.title")}
        description={t("profile.description")}
      />
      <Ticket
        heading="h1"
        kicker={t("profile.on_site")}
        title={user.displayName || t("profile.title")}
        meta={
          <span>
            {t("profile.since", {
              date: user.metadata?.creationTime
                ? new Date(user.metadata.creationTime).toLocaleDateString(undefined, { month: "2-digit", year: "numeric" })
                : "—",
              count: shelf.length,
              hours: Math.round(shelf.reduce((sum, game) => sum + (game.hoursPlayed || game.playtime || 0), 0)),
            })}
          </span>
        }
        foot={
          <>
            {user.photoURL && <img src={user.photoURL} alt="" className={styles.avatar} />}
            <LogoutButton />
          </>
        }
      />

      <section className={styles.devicesSection}>
        <label className={styles.privacyToggle}>
          <input
            type="checkbox"
            checked={isPublic}
            disabled={savingSettings}
            onChange={(event) => void persistPrivacy(event.target.checked)}
          />
          {t("profile.privacy")}
        </label>
        <p className={styles.sectionDesc}>{isPublic ? t("profile.privacy_on") : t("profile.privacy_off")}</p>
        <Button variant="secondary" onClick={() => void copyLink()}>{t("profile.share")}</Button>
      </section>

      <TasteSummary stats={stats} plays={plays} />

      <section className={styles.devicesSection}>
        <h2 className={styles.sectionTitle}>{t("profile.favorites.title")}</h2>
        <p className={styles.sectionDesc}>
          {t("profile.favorites.hint")}{" "}
          <span className={styles.favoritesCount}>
            {t("profile.favorites.count", { count: favoriteIds.length })}
          </span>
        </p>
        {shelf.length === 0 ? (
          <p className={styles.sectionDesc}>{t("profile.favorites.empty")}</p>
        ) : (
          <div className={styles.favoritesPicker}>
            {shelf.map((game) => {
              const selected = favoriteIds.includes(game.id);
              const disabled = !selected && favoriteIds.length >= 4;
              return (
                <button
                  key={game.id}
                  type="button"
                  className={`${styles.favoritePick} ${selected ? styles.favoritePickOn : ""}`}
                  aria-pressed={selected}
                  disabled={disabled}
                  onClick={() => toggleFavorite(game.id)}
                  title={game.name}
                >
                  {game.background_image ? (
                    <img src={game.background_image} alt="" className={styles.favoriteCover} />
                  ) : (
                    <span className={styles.favoriteFallback}>{game.name.slice(0, 1)}</span>
                  )}
                  <span className={styles.favoriteName}>{game.name}</span>
                </button>
              );
            })}
          </div>
        )}
        {favoritesDirty && (
          <Button
            variant="secondary"
            disabled={savingFavorites}
            onClick={() => void saveFavorites()}
          >
            {t("profile.favorites.save")}
          </Button>
        )}
        {favoriteIds.length > 0 && (
          <div className={styles.favoritesPreview}>
            {favoriteIds.map((id) => {
              const game = shelf.find((item) => item.id === id);
              if (!game) return null;
              return (
                <Link key={id} to={savedGamePath(game)} className={styles.favoriteLink}>
                  {game.background_image ? (
                    <img src={game.background_image} alt={game.name} className={styles.favoriteCoverLg} />
                  ) : (
                    <span className={styles.favoriteFallback}>{game.name}</span>
                  )}
                </Link>
              );
            })}
          </div>
        )}
      </section>

      <section className={styles.devicesSection}>
        <h2 className={styles.sectionTitle}>{t("profile.devices_title")}</h2>
        <p className={styles.sectionDesc}>{t("profile.devices_hint")}</p>
        <DevicePicker selected={devices} onChange={(next) => void onDevices(next)} />
      </section>

      {plays.length > 0 && (
        <section className={styles.devicesSection} onMouseEnter={() => track("diary_view", { uid: user.uid })}>
          <h2 className={styles.sectionTitle}>{t("diary.title")}</h2>
          <DiaryList plays={plays} shelf={shelf} gamePath={gamePathForLocale} t={t} />
        </section>
      )}
    </div>
  );
};

export default ProfilePage;
