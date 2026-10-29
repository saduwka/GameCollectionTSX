import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { localeFromPath } from "../../i18n/locales";

/** Keeps i18next language in sync with the URL locale. */
const LocaleSync = () => {
  const { pathname } = useLocation();
  const { i18n } = useTranslation();
  const locale = localeFromPath(pathname);

  useEffect(() => {
    if (i18n.language !== locale && !i18n.language.startsWith(locale)) {
      void i18n.changeLanguage(locale);
    }
    document.documentElement.lang = locale;
  }, [i18n, locale]);

  return null;
};

export default LocaleSync;
