import { Link, useParams } from "react-router-dom";
import { useQueries } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import PageMeta from "../../components/PageMeta/PageMeta";
import JsonLd, { breadcrumbJsonLd, itemListJsonLd } from "../../components/JsonLd/JsonLd";
import {
  collectionBySlug,
  collectionHasLocale,
  collectionsForLocale,
  type CollectionLocale,
  type EditorialCollection,
} from "../../data/collections";
import { isLocale } from "../../i18n/locales";
import { collectionPath, gamePath, homePath } from "../../seo/canonicalUrl";
import { track } from "../../services/analytics/track";
import apiClient from "../../services/apiClient";
import { SITE_ORIGIN } from "../../site";
import styles from "./CollectionsPage.module.scss";

const resolveCollectionLocale = (language: string): CollectionLocale =>
  isLocale(language) ? language : language.startsWith("en") ? "en" : "ru";

const pick = (value: { ru: string; en: string }, language: string) =>
  language.startsWith("en") ? value.en : value.ru;

const sentences = (text: string) =>
  text.match(/[^.!?]+[.!?]+(?:\s|$)|[^.!?]+$/g)?.map((part) => part.trim()).filter(Boolean) ?? [text];

const CollectionArticle = ({
  collection,
  language,
  locale,
}: {
  collection: EditorialCollection;
  language: string;
  locale: CollectionLocale;
}) => {
  const { t } = useTranslation();
  const title = pick(collection.title, language);
  const description = pick(collection.description, language);
  const intro = pick(collection.intro, language);
  const parts = sentences(intro);
  const lead = parts.slice(0, 2).join(" ");
  const rest = parts.slice(2).join(" ");
  const listed = collectionsForLocale(locale);
  const index = listed.findIndex((item) => item.slug === collection.slug);
  const neighbors = [1, 2, 3].map((step) => listed[(index + step) % listed.length]).filter(Boolean);
  const labels = {
    fit: t("collections_page.fact_fit"),
    session: t("collections_page.fact_session"),
    evening: t("collections_page.fact_evening"),
    platforms: t("collections_page.fact_platforms"),
    why: t("collections_page.fact_why"),
    notFor: t("collections_page.fact_not_for"),
  };
  const facts = ["fit", "session", "evening", "platforms", "why", "notFor"] as const;
  const covers = useQueries({
    queries: collection.games.map((game) => ({
      queryKey: ["collection-cover", game.id],
      queryFn: async () => {
        const { data } = await apiClient.get<{ background_image?: string }>(`/games/${game.id}`, { timeout: 8000 });
        return data.background_image || "";
      },
      retry: false,
      staleTime: 24 * 60 * 60 * 1000,
    })),
  });
  const coversReady = covers.every((query) => query.isFetched);
  const home = homePath();
  const crumbs = [
    { name: t("common.home"), url: `${SITE_ORIGIN}${home}` },
    { name: t("collections_page.collections"), url: `${SITE_ORIGIN}${home}` },
    { name: title, url: `${SITE_ORIGIN}${collectionPath(collection.slug)}` },
  ];

  return (
    <article className={styles.page} data-seo-ready={coversReady ? "true" : "false"}>
      <PageMeta title={title} description={description} />
      <JsonLd data={itemListJsonLd(collection.games)} />
      <JsonLd data={breadcrumbJsonLd(crumbs)} />
      <nav className={styles.crumbs} aria-label="breadcrumb">
        <Link to={home}>{crumbs[0].name}</Link>
        <span aria-hidden="true">/</span>
        <span>{crumbs[1].name}</span>
        <span aria-hidden="true">/</span>
        <span>{title}</span>
      </nav>
      <h1>{title}</h1>
      <p className={styles.intro}>{lead}</p>
      {rest && (
        <details className={styles.more}>
          <summary>{t("collections_page.about")}</summary>
          <p>{rest}</p>
        </details>
      )}
      <p className={styles.source}>
        {pick(collection.source, language)} {pick(collection.checked, language)}
      </p>
      {collection.games.map((game, gameIndex) => {
        const cover = covers[gameIndex]?.data;
        return (
          <section key={game.id} className={styles.game}>
            {cover ? (
              <img src={cover} alt="" className={styles.cover} loading="lazy" width={320} height={180} />
            ) : (
              <span className={styles.cover} />
            )}
            <div>
              <h2>
                <Link
                  to={gamePath(game.id)}
                  onClick={() => track("game_open", { game_id: game.id, from: `collection:${collection.slug}` })}
                >
                  {game.name}
                </Link>
              </h2>
              <dl className={styles.facts}>
                {facts.map((key) => (
                  <div key={key}>
                    <dt>{labels[key]}</dt>
                    <dd>{pick(game[key], language)}</dd>
                  </div>
                ))}
              </dl>
              <Link
                className={styles.open}
                to={gamePath(game.id)}
                onClick={() => track("game_open", { game_id: game.id, from: `collection:${collection.slug}` })}
              >
                {t("collections_page.open")}
              </Link>
            </div>
          </section>
        );
      })}
      <nav className={styles.links} aria-label={t("collections_page.other_collections")}>
        <Link to={home}>{t("collections_page.tonight")}</Link>
        {neighbors.map((item) => (
          <Link
            key={item.slug}
            to={collectionPath(item.slug)}
            onClick={() => track("collection_open", { slug: item.slug, from: "other" })}
          >
            {pick(item.title, language)}
          </Link>
        ))}
      </nav>
    </article>
  );
};

const CollectionsPage = () => {
  const { slug = "" } = useParams();
  const { t, i18n } = useTranslation();
  const collection = collectionBySlug(slug);
  const locale = resolveCollectionLocale(i18n.language);

  if (!collection) {
    return (
      <article className={styles.page} data-seo-ready="false">
        <PageMeta title={t("landing.picks")} description={t("collection.not_found")} noindex />
        <h1>{t("collection.not_found")}</h1>
        <p>
          <Link to={homePath()}>{t("common.home")}</Link>
        </p>
      </article>
    );
  }

  if (!collectionHasLocale(collection, locale)) {
    return (
      <article className={styles.page} data-seo-ready="true">
        <PageMeta title={t("landing.picks")} description={t("collections_page.unavailable")} noindex />
        <h1>{t("collections_page.unavailable")}</h1>
        <p>
          <Link to={homePath()}>{t("common.home")}</Link>
        </p>
      </article>
    );
  }

  return <CollectionArticle collection={collection} language={i18n.language} locale={locale} />;
};

export default CollectionsPage;
