import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useLocation } from "react-router-dom";
import {
  alternatePaths,
  localeFromPath,
  readPreferredLocale,
  type Locale,
} from "../../i18n/locales";
import styles from "./LocaleBanner.module.scss";

const otherLocale: Record<Locale, Locale> = { en: "ru", ru: "en" };

const LocaleBanner = () => {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const locale = localeFromPath(pathname);
  const preferred = useMemo(() => readPreferredLocale(), [pathname]);
  const [dismissed, setDismissed] = useState(false);
  const alt = alternatePaths(pathname)[otherLocale[locale]];

  if (dismissed) return null;
  if (!preferred || preferred === locale) return null;

  return (
    <aside className={styles.banner} role="status">
      <p>{t("locale_banner.text")}</p>
      <Link to={alt}>{t("locale_banner.action")}</Link>
      <button type="button" onClick={() => setDismissed(true)} aria-label={t("locale_banner.dismiss")}>
        ×
      </button>
    </aside>
  );
};

export default LocaleBanner;
