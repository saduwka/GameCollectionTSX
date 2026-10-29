import { useLayoutEffect } from "react";
import { useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { canonicalUrl } from "../../seo/canonicalUrl";
import { SITE_NAME, SITE_ORIGIN } from "../../site";
import { localeFromPath } from "../../i18n/locales";
import { syncDocumentMeta } from "./syncDocumentMeta";

interface PageMetaProps {
  title: string;
  description?: string;
  image?: string;
  url?: string;
  exactTitle?: boolean;
  type?: "website" | "article";
  noindex?: boolean;
  /** Emit hreflang only when both locales are indexable. */
  hreflang?: boolean;
}

const PageMeta = ({
  title,
  description,
  image,
  url,
  type = "website",
  exactTitle = false,
  noindex = false,
  hreflang = true,
}: PageMetaProps) => {
  const { pathname } = useLocation();
  const { t } = useTranslation();
  const locale = localeFromPath(pathname);
  const fullTitle = exactTitle || title === SITE_NAME ? title : `${title} — ${SITE_NAME}`;
  const pageUrl = url || canonicalUrl(SITE_ORIGIN, pathname);
  const pageDescription = description || t("landing.meta");
  // Default locale OG (static SVG). Per-game OG images can override via `image` later.
  const pageImage = image || `${SITE_ORIGIN}/og-${locale}.svg`;

  useLayoutEffect(() => {
    syncDocumentMeta({
      title: fullTitle,
      description: pageDescription,
      url: pageUrl,
      type,
      image: pageImage,
      noindex,
      hreflang,
      locale,
    });
  }, [fullTitle, pageDescription, pageImage, noindex, pageUrl, type, hreflang, locale]);

  return null;
};

export default PageMeta;
