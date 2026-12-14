import { useCallback, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { toast } from "react-hot-toast";
import { MoreHorizontal, Plus } from "lucide-react";
import type { Game } from "../../types/game";
import type { GameStatus } from "../../services/collection/collectionService";
import { addToCollectionIfMissing } from "../../services/collection/collectionService";
import { invalidateUserLibrary } from "../../services/collection/queryKeys";
import { saveGuestPick } from "../../services/match/guestPickStore";
import { recordSwipe } from "../../services/match/swipeStore";
import { useComparison } from "../../context/ComparisonContext";
import { useAuth } from "../../context/AuthContext";
import ImageWithFallback from "../ImageWithFallback/ImageWithFallback";
import IconButton from "../ui/IconButton";
import StatusBadge from "../ui/StatusBadge";
import { genreName } from "../../services/games/normalizeGame";
import { localizedGenre } from "../../seo/labels";
import styles from "./GameCard.module.scss";

interface GameCardProps {
  game: Game;
  variant?: "compact" | "default" | "row";
  status?: GameStatus;
  hideCompareButton?: boolean;
}

const GameCard = ({ game, variant = "default", status, hideCompareButton = false }: GameCardProps) => {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { addToComparison, removeFromComparison, isInComparison, comparisonList } = useComparison();
  const [menuOpen, setMenuOpen] = useState(false);
  const pressTimer = useRef<number | null>(null);
  const inCompare = isInComparison(game.id);
  const year = game.released ? game.released.slice(0, 4) : "";
  const locale = i18n.language.startsWith("ru") ? "ru-RU" : "en-US";
  const score = game.metacritic
    ? { text: String(game.metacritic), label: `${t("ui.metacritic")}: ${game.metacritic}`, high: game.metacritic >= 80 }
    : game.rating > 0
      ? {
          text: String(Math.round(game.rating * 20)),
          label: t("landing.rawg", { value: `${new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(game.rating)} / 5` }),
          high: game.rating >= 4,
        }
      : null;

  const toggleCompare = useCallback((event: React.MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    if (inCompare) {
      removeFromComparison(game.id);
      toast.success(t("compare.removed"));
      return;
    }
    if (comparisonList.length >= 4) {
      toast.error(t("compare.max_limit"));
      return;
    }
    addToComparison(game);
    toast.success(t("compare.added"));
  }, [addToComparison, comparisonList.length, game, inCompare, removeFromComparison, t]);

  const saveStatus = async (event: React.MouseEvent, nextStatus: "Wishlist" | "Not Interested") => {
    event.preventDefault();
    event.stopPropagation();
    setMenuOpen(false);
    try {
      if (user) {
        await addToCollectionIfMissing({
          id: game.id,
          name: game.name,
          background_image: game.background_image,
          genres: game.genres || [],
          status: nextStatus,
        });
        await invalidateUserLibrary(queryClient, user.uid);
      } else if (nextStatus === "Wishlist") {
        saveGuestPick({
          id: game.id,
          name: game.name,
          background_image: game.background_image,
          genres: game.genres || [],
          status: "Wishlist",
        });
      } else {
        recordSwipe({
          gameId: game.id,
          gameName: game.name,
          action: "dislike",
          genres: game.genres || [],
          tags: [],
          background_image: game.background_image,
        });
      }
      toast.success(t("common.update_success"));
    } catch {
      toast.error(t("common.save_error"));
    }
  };

  return (
    <article
      className={`${styles.gameCard} card-fill ${variant === "row" ? styles.row : ""}`}
      onPointerDown={() => {
        pressTimer.current = window.setTimeout(() => setMenuOpen(true), 500);
      }}
      onPointerUp={() => {
        if (pressTimer.current) window.clearTimeout(pressTimer.current);
      }}
      onPointerLeave={() => {
        if (pressTimer.current) window.clearTimeout(pressTimer.current);
      }}
    >
      <div className={styles.poster}>
      <ImageWithFallback
        className={styles.cover}
        src={game.background_image || game.coverUrl}
        alt=""
        width={480}
        height={640}
        loading="lazy"
      />
      {score && (
        <span className={`${styles.score} ${score.high ? styles.scoreHigh : ""}`} title={score.label}>
          {score.text}
          <span className={styles.srOnly}>{score.label}</span>
        </span>
      )}
      <button
        type="button"
        className={styles.quickAdd}
        aria-label={t("ui.want_to_play")}
        title={t("ui.want_to_play")}
        onClick={(event) => saveStatus(event, "Wishlist")}
      >
        <Plus size={20} aria-hidden="true" />
      </button>
      </div>
      {status && (
        <div className={styles.badge}>
          <StatusBadge status={status} />
        </div>
      )}
      <div className={styles.menuButton}>
        <IconButton
          label={t("common.more")}
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            setMenuOpen((open) => !open);
          }}
        >
          <MoreHorizontal size={18} />
        </IconButton>
      </div>
      {menuOpen && (
        <div className={styles.menu}>
          {!hideCompareButton && (
            <button type="button" onClick={toggleCompare}>
              {inCompare ? t("compare.removed") : t("compare.add_hint")}
            </button>
          )}
          <button type="button" onClick={(event) => saveStatus(event, "Wishlist")}>
            {t("ui.want_to_play")}
          </button>
          <button type="button" onClick={(event) => saveStatus(event, "Not Interested")}>
            {t("ui.not_interested")}
          </button>
        </div>
      )}
      <div className={styles.body}>
        <h3 className={styles.name}>{game.name}</h3>
        <p className={styles.meta}>
          {[localizedGenre(genreName(game.genres?.[0]), i18n.language.startsWith("en")), year].filter(Boolean).join(" · ") || "—"}
        </p>
      </div>
    </article>
  );
};

export default GameCard;
