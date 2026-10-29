import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { collectionsForLocale, type CollectionLocale } from "../../data/collections";
import { genres } from "../../../scripts/publicLinks.mjs";
import { useLocalePaths } from "../../hooks/useLocalePaths";
import { isLocale } from "../../i18n/locales";
import styles from "./SiteFooter.module.scss";

const SiteFooter = () => {
  const { t, i18n } = useTranslation();
  const paths = useLocalePaths();
  const english = i18n.language.startsWith("en");
  const locale: CollectionLocale = isLocale(i18n.language)
    ? i18n.language
    : english
      ? "en"
      : "ru";

  return (
    <footer className={styles.footer}>
      <nav aria-label={t("common.catalog")}>
        <h2>{t("common.catalog")}</h2>
        <Link to={paths.games}>{t("common.games")}</Link>
        <Link to={paths.platforms}>{t("common.platforms")}</Link>
        <Link to={paths.match}>{t("common.game_match")}</Link>
        <Link to={paths.search}>{t("common.find_game")}</Link>
      </nav>
      <nav aria-label={t("common.genres")}>
        <h2>{t("common.genres")}</h2>
        {genres.map((genre) => (
          <Link key={genre.slug} to={paths.genre(genre.slug)}>
            {english ? genre.en : genre.ru}
          </Link>
        ))}
      </nav>
      <nav aria-label={t("landing.picks")}>
        <h2>{t("landing.picks")}</h2>
        {collectionsForLocale(locale).map((collection) => (
          <Link key={collection.slug} to={paths.collectionSlug(collection.slug)}>
            {english ? collection.title.en : collection.title.ru}
          </Link>
        ))}
        <Link to={paths.about}>{t("common.about")}</Link>
        <Link to={paths.faq}>{t("common.faq")}</Link>
      </nav>
    </footer>
  );
};

export default SiteFooter;
