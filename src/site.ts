export const SITE_ORIGIN = String(
  import.meta.env.VITE_SITE_URL || "https://gamecollection-ff71a.web.app"
).replace(/\/$/, "");

export const SITE_NAME = "Gamevening";
/** Prefer `t("site.tagline")` in UI; kept for non-i18n callers. */
export const SITE_TAGLINE_EN = "what to play tonight";
