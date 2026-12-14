import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { SlidersHorizontal, X } from "lucide-react";
import { localizedGenre } from "../../../../seo/labels";
import { gamePath } from "../../../../seo/canonicalUrl";
import { fetchRandomGame } from "../../../../services/games/fetchGames";
import { getUserDevices } from "../../../../services/collection/collectionService";
import { metacriticOptions, playtimeOptions, sortOptions } from "./filterOptions";
import styles from "./GameToolbar.module.scss";

interface GameToolbarProps {
  filter: string;
  setFilter: (filter: string) => void;
  selectedYear: string;
  setSelectedYear: (year: string) => void;
  selectedYearTo: string;
  setSelectedYearTo: (year: string) => void;
  selectedGenreId: string;
  setSelectedGenreId: (id: string) => void;
  selectedPlatformId: string;
  setSelectedPlatformId: (id: string) => void;
  selectedDeveloperId: string;
  setSelectedDeveloperId: (id: string) => void;
  selectedTagId: string;
  setSelectedTagId: (id: string) => void;
  selectedPlaytime: string;
  setSelectedPlaytime: (range: string) => void;
  selectedMetacritic: string;
  setSelectedMetacritic: (m: string) => void;
  genres: { id: string; name: string; slug?: string }[];
  platforms: { id: string | number; name: string }[];
  countLine?: string;
  activeFilterCount: number;
  /** The genre route already shows its genre in the heading, so it is not a removable chip. */
  fixedGenre?: string;
  restoredNote: boolean;
  onReset: () => void;
  onOpenFilters: () => void;
}

const GameToolbar: React.FC<GameToolbarProps> = (props) => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [isRolling, setIsRolling] = useState(false);
  const english = i18n.language.startsWith("en");
  const {
    filter, setFilter, selectedYear, setSelectedYear, selectedYearTo, setSelectedYearTo, selectedGenreId, setSelectedGenreId,
    selectedPlatformId, setSelectedPlatformId, selectedDeveloperId, setSelectedDeveloperId, selectedTagId, setSelectedTagId,
    selectedPlaytime, setSelectedPlaytime, selectedMetacritic, setSelectedMetacritic, genres, platforms, countLine,
    activeFilterCount, fixedGenre, restoredNote, onReset, onOpenFilters,
  } = props;

  const handleSurpriseMe = async () => {
    setIsRolling(true);
    setTimeout(async () => {
      let platform = selectedPlatformId;
      if (!platform) {
        try {
          const userDevices = await getUserDevices();
          if (userDevices.length > 0) platform = userDevices.join(",");
        } catch (err) {
          console.error("Error fetching user devices for surprise:", err);
        }
      }
      const game = await fetchRandomGame({ year: selectedYear, genre: selectedGenreId, platform });
      setIsRolling(false);
      if (game) navigate(gamePath(game.id));
      else alert(t("catalog.filters.no_games_found"));
    }, 1500);
  };

  const chips: { key: string; label: string; remove: () => void }[] = [];
  if (selectedYear) chips.push({ key: "year", label: `${t("compare.year_from")} ${selectedYear}`, remove: () => setSelectedYear("") });
  if (selectedYearTo) chips.push({ key: "yearTo", label: `${t("compare.year_to")} ${selectedYearTo}`, remove: () => setSelectedYearTo("") });
  if (selectedGenreId && !fixedGenre) {
    const ids = selectedGenreId.split(",").filter(Boolean);
    ids.forEach((id) => {
      const genre = genres.find((g) => g.id.toString() === id || g.slug === id);
      const name = genre ? localizedGenre(genre.name, english, genre.slug) || genre.name : id;
      chips.push({ key: `genre-${id}`, label: name, remove: () => setSelectedGenreId(ids.filter((value) => value !== id).join(",")) });
    });
  }
  if (selectedPlatformId) {
    const platform = platforms.find((p) => String(p.id) === selectedPlatformId);
    chips.push({ key: "platform", label: platform?.name ?? selectedPlatformId, remove: () => setSelectedPlatformId("") });
  }
  if (selectedDeveloperId) chips.push({ key: "developer", label: t("catalog.filters.developer_chip", { id: selectedDeveloperId }), remove: () => setSelectedDeveloperId("") });
  if (selectedTagId) chips.push({ key: "tag", label: t("catalog.filters.tag_chip", { id: selectedTagId }), remove: () => setSelectedTagId("") });
  if (selectedPlaytime) {
    chips.push({ key: "playtime", label: playtimeOptions(t).find((o) => o.value === selectedPlaytime)?.label ?? selectedPlaytime, remove: () => setSelectedPlaytime("") });
  }
  if (selectedMetacritic) {
    const label = metacriticOptions(t).find((o) => o.value === selectedMetacritic)?.label ?? selectedMetacritic;
    chips.push({ key: "metacritic", label: `${t("ui.metacritic")} ${label}`, remove: () => setSelectedMetacritic("") });
  }

  return (
    <div className={styles.toolbar}>
      <div className={styles.row}>
        <label className={styles.sort}>
          <span>{t("catalog.filters.sort_label")}</span>
          <select value={filter} onChange={(event) => setFilter(event.target.value)}>
            {sortOptions(t).map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        </label>
        <button type="button" className={styles.filtersButton} onClick={onOpenFilters} aria-haspopup="dialog" aria-controls="filters-body">
          <SlidersHorizontal size={16} aria-hidden="true" />
          {t("catalog.filters.filters_count", { count: activeFilterCount })}
        </button>
        <button type="button" className={styles.surprise} onClick={handleSurpriseMe} disabled={isRolling}>
          {isRolling ? t("recommendations.refreshing") : t("catalog.filters.surprise_me")}
        </button>
        {countLine && (
          <span className={styles.count} aria-live="polite">{countLine}</span>
        )}
      </div>
      {chips.length > 0 && (
        <ul className={styles.chips} aria-label={t("catalog.filters.active_label")}>
          {chips.map((chip) => (
            <li key={chip.key} className={styles.chip}>
              <span>{chip.label}</span>
              <button type="button" onClick={chip.remove} aria-label={t("catalog.filters.remove_filter", { name: chip.label })}>
                <X size={14} aria-hidden="true" />
              </button>
            </li>
          ))}
          <li>
            <button type="button" className={styles.reset} onClick={onReset}>{t("catalog.filters.reset_all")}</button>
          </li>
        </ul>
      )}
      {restoredNote && chips.length > 0 && <p className={styles.note}>{t("catalog.filters.restored_note")}</p>}
    </div>
  );
};

export default GameToolbar;
