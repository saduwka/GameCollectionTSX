import { SITE_NAME, SITE_ORIGIN } from "../../site";
import { alternatePaths, localeFromPath, ogLocale, type Locale } from "../../i18n/locales";

export interface DocumentMeta {
  title: string;
  description: string;
  url: string;
  type: "website" | "article";
  image?: string;
  noindex: boolean;
  /** When false, skip hreflang (missing translation). Default true. */
  hreflang?: boolean;
  locale?: Locale;
}

const head = () => document.head;

const claim = (selector: string) => {
  const [keep, ...extra] = [...head().querySelectorAll(selector)];
  extra.forEach((node) => node.remove());
  return keep ?? null;
};

const own = (node: Element) => {
  node.removeAttribute("data-seo-shell");
  node.setAttribute("data-seo", "true");
};

const meta = (selector: string, attrs: Record<string, string>) => {
  const existing = claim(selector);
  const node = existing ?? document.createElement("meta");
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  own(node);
  if (!existing) head().appendChild(node);
};

const drop = (selector: string) => {
  head().querySelectorAll(selector).forEach((node) => node.remove());
};

const link = (selector: string, attrs: Record<string, string>) => {
  const existing = claim(selector);
  const node = existing ?? document.createElement("link");
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  own(node);
  if (!existing) head().appendChild(node);
  return node;
};

export const syncDocumentMeta = ({
  title,
  description,
  url,
  type,
  image,
  noindex,
  hreflang = true,
  locale: localeProp,
}: DocumentMeta) => {
  const locale = localeProp ?? localeFromPath(new URL(url, SITE_ORIGIN).pathname);
  document.documentElement.lang = locale;

  const existingTitle = claim("title");
  const titleNode = existingTitle ?? document.createElement("title");
  titleNode.textContent = title;
  own(titleNode);
  if (!existingTitle) head().appendChild(titleNode);

  meta('meta[name="description"]', { name: "description", content: description });
  if (noindex) meta('meta[name="robots"]', { name: "robots", content: "noindex" });
  else drop('meta[name="robots"]');

  meta('meta[property="og:title"]', { property: "og:title", content: title });
  meta('meta[property="og:description"]', { property: "og:description", content: description });
  meta('meta[property="og:type"]', { property: "og:type", content: type });
  meta('meta[property="og:site_name"]', { property: "og:site_name", content: SITE_NAME });
  meta('meta[property="og:url"]', { property: "og:url", content: url });
  meta('meta[property="og:locale"]', { property: "og:locale", content: ogLocale(locale) });
  const other = locale === "ru" ? "en" : "ru";
  meta('meta[property="og:locale:alternate"]', {
    property: "og:locale:alternate",
    content: ogLocale(other),
  });
  if (image) meta('meta[property="og:image"]', { property: "og:image", content: image });
  else drop('meta[property="og:image"]');

  meta('meta[name="twitter:card"]', {
    name: "twitter:card",
    content: image ? "summary_large_image" : "summary",
  });
  meta('meta[name="twitter:title"]', { name: "twitter:title", content: title });
  meta('meta[name="twitter:description"]', { name: "twitter:description", content: description });
  if (image) meta('meta[name="twitter:image"]', { name: "twitter:image", content: image });
  else drop('meta[name="twitter:image"]');

  link('link[rel="canonical"]', { rel: "canonical", href: url });

  drop('link[rel="alternate"][hreflang]');
  if (hreflang && !noindex) {
    const alts = alternatePaths(new URL(url, SITE_ORIGIN).pathname);
    for (const [lang, path] of Object.entries(alts)) {
      const node = document.createElement("link");
      node.setAttribute("rel", "alternate");
      node.setAttribute("hreflang", lang);
      node.setAttribute("href", `${SITE_ORIGIN}${path}`);
      own(node);
      head().appendChild(node);
    }
    const xDefault = document.createElement("link");
    xDefault.setAttribute("rel", "alternate");
    xDefault.setAttribute("hreflang", "x-default");
    xDefault.setAttribute("href", `${SITE_ORIGIN}${alts.en}`);
    own(xDefault);
    head().appendChild(xDefault);
  }

  head().querySelectorAll("[data-seo-shell='true']").forEach((node) => node.remove());
  document.documentElement.setAttribute("data-seo-applied", url);
};
