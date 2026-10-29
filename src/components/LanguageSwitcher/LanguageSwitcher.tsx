import React from "react";
import { useTranslation } from "react-i18next";
import { useLocation, useNavigate } from "react-router-dom";
import {
  localeFromPath,
  localizePath,
  stripLocale,
  writePreferredLocale,
  type Locale,
} from "../../i18n/locales";
import styles from "./LanguageSwitcher.module.scss";

const LanguageSwitcher: React.FC = () => {
  const { t } = useTranslation();
  const { pathname, search, hash } = useLocation();
  const navigate = useNavigate();
  const locale = localeFromPath(pathname);
  const next: Locale = locale === "ru" ? "en" : "ru";

  const toggleLanguage = () => {
    writePreferredLocale(next);
    navigate(`${localizePath(stripLocale(pathname), next)}${search}${hash}`);
  };

  return (
    <button
      type="button"
      className={styles.switcher}
      onClick={toggleLanguage}
      title={t("language.switch_title")}
    >
      {locale === "ru" ? "RU" : "EN"}
    </button>
  );
};

export default LanguageSwitcher;
