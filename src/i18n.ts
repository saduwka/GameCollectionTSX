import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import translationEN from "./locales/en/translation.json";
import translationRU from "./locales/ru/translation.json";
import { DEFAULT_LOCALE, localeFromPath } from "./i18n/locales";

const resources = {
  en: { translation: translationEN },
  ru: { translation: translationRU },
};

const initialLng =
  typeof window !== "undefined" ? localeFromPath(window.location.pathname) : DEFAULT_LOCALE;

i18n.use(initReactI18next).init({
  resources,
  lng: initialLng,
  fallbackLng: DEFAULT_LOCALE,
  debug: false,
  interpolation: {
    escapeValue: false,
  },
});

export default i18n;
