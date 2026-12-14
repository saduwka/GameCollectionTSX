import React, { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { localizedGenre } from "../../../../seo/labels";
import Opt from "../../../../components/ui/Opt";
import { metacriticOptions, playtimeOptions } from "./filterOptions";
import { useMediaQuery } from "./useMediaQuery";
import styles from "./GameFilters.module.scss";

interface GameFiltersProps {
  selectedYear: string;
  setSelectedYear: (year: string) => void;
  selectedYearTo: string;
  setSelectedYearTo: (year: string) => void;
  selectedGenreId: string;
  setSelectedGenreId: (id: string) => void;
  selectedPlatformId: string;
  setSelectedPlatformId: (id: string) => void;
  selectedPlaytime: string;
  setSelectedPlaytime: (range: string) => void;
  selectedMetacritic: string;
  setSelectedMetacritic: (m: string) => void;
  genres: { id: string; name: string; slug?: string }[];
  platforms: { id: string | number; name: string }[];
  totalCount?: number;
  open: boolean;
  onClose: () => void;
}

const FOCUSABLE = 'a[href], button:not([disabled]), select:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])';

const GameFilters: React.FC<GameFiltersProps> = ({
  selectedYear,
  setSelectedYear,
  selectedYearTo,
  setSelectedYearTo,
  selectedGenreId,
  setSelectedGenreId,
  selectedPlatformId,
  setSelectedPlatformId,
  selectedPlaytime,
  setSelectedPlaytime,
  selectedMetacritic,
  setSelectedMetacritic,
  genres,
  platforms,
  totalCount,
  open,
  onClose,
}) => {
  const { t, i18n } = useTranslation();
  const isSheet = useMediaQuery("(max-width: 900px)");
  const sheetOpen = isSheet && open;
  const panelRef = useRef<HTMLElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);

  const years = Array.from({ length: new Date().getFullYear() - 1979 }, (_, i) => (1980 + i).toString()).reverse();

  const handleGenreToggle = (genreId: string) => {
    const current = selectedGenreId ? selectedGenreId.split(",") : [];
    const index = current.indexOf(genreId);
    if (index > -1) current.splice(index, 1);
    else current.push(genreId);
    setSelectedGenreId(current.join(","));
  };

  // Focus handling and scroll lock only while the mobile sheet is open.
  useEffect(() => {
    if (!sheetOpen) return;
    returnFocus.current = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
      returnFocus.current?.focus();
    };
  }, [sheetOpen]);

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (!sheetOpen) return;
    if (event.key === "Escape") {
      event.stopPropagation();
      onClose();
      return;
    }
    if (event.key !== "Tab" || !panelRef.current) return;
    const items = Array.from(panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE));
    if (items.length === 0) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  return (
    <>
      {sheetOpen && <div className={styles.backdrop} onClick={onClose} aria-hidden="true" />}
      <aside
        ref={panelRef}
        id="filters-body"
        className={`${styles.panel} ${sheetOpen ? styles.sheet : ""}`}
        hidden={isSheet && !open}
        role={sheetOpen ? "dialog" : undefined}
        aria-modal={sheetOpen ? true : undefined}
        aria-label={t("catalog.filters.filters_title")}
        onKeyDown={handleKeyDown}
      >
        <div className={styles.sheetHead}>
          <span className={styles.sheetTitle}>{t("catalog.filters.filters_title")}</span>
          <button ref={closeRef} type="button" className={styles.closeButton} onClick={onClose} aria-label={t("catalog.filters.close")}>
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <fieldset className={styles.group}>
          <legend>{t("compare.genres_label")}</legend>
          <div className={styles.opts}>
            {genres.map((genre) => {
              const isActive = selectedGenreId
                .split(",")
                .some((value) => value === genre.id.toString() || (!!genre.slug && value === genre.slug));
              return (
                <Opt key={genre.id} pressed={isActive} onClick={() => handleGenreToggle(genre.id.toString())}>
                  {localizedGenre(genre.name, i18n.language.startsWith("en"), genre.slug) || genre.name}
                </Opt>
              );
            })}
          </div>
        </fieldset>

        <fieldset className={styles.group}>
          <legend>{t("catalog.filters.playtime")}</legend>
          <div className={styles.opts}>
            {playtimeOptions(t).map((opt) => (
              <Opt key={opt.value || "any"} pressed={selectedPlaytime === opt.value} onClick={() => setSelectedPlaytime(opt.value)}>
                {opt.label}
              </Opt>
            ))}
          </div>
        </fieldset>

        <fieldset className={styles.group}>
          <legend>{t("ui.metacritic")}</legend>
          <div className={styles.opts}>
            {metacriticOptions(t).map((opt) => (
              <Opt key={opt.value || "any"} pressed={selectedMetacritic === opt.value} onClick={() => setSelectedMetacritic(opt.value)}>
                {opt.label}
              </Opt>
            ))}
          </div>
        </fieldset>

        <div className={styles.selects}>
          <div className={styles.field}>
            <label htmlFor="platform-select">{t("common.platforms")}</label>
            <select id="platform-select" className={styles.select} value={selectedPlatformId} onChange={(e) => setSelectedPlatformId(e.target.value)}>
              <option value="">{t("home.see_all")} {t("common.platforms")}</option>
              {platforms.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>
          <div className={styles.yearRow}>
            <div className={styles.field}>
              <label htmlFor="year-from">{t("compare.year_from")}</label>
              <select id="year-from" className={styles.select} value={selectedYear} onChange={(e) => setSelectedYear(e.target.value)}>
                <option value="">{t("catalog.filters.any")}</option>
                {years.map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            </div>
            <div className={styles.field}>
              <label htmlFor="year-to">{t("compare.year_to")}</label>
              <select id="year-to" className={styles.select} value={selectedYearTo} onChange={(e) => setSelectedYearTo(e.target.value)}>
                <option value="">{t("catalog.filters.any")}</option>
                {years.map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <button type="button" className={styles.showGames} onClick={onClose}>
          {t("catalog.filters.show_games", { count: totalCount ?? 0 })}
        </button>
      </aside>
    </>
  );
};

export default GameFilters;
