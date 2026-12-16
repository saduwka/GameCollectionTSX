import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Check, Copy, RefreshCw } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import PageMeta from "../../components/PageMeta/PageMeta";
import JsonLd, { websiteJsonLd } from "../../components/JsonLd/JsonLd";
import { collectionsForLocale, type CollectionLocale } from "../../data/collections";
import { isLocale } from "../../i18n/locales";
import { collectionPath, gamePath, gamesPath, genrePath, matchPath, mePath, platformsPath, searchPath } from "../../seo/canonicalUrl";
import { SITE_NAME, SITE_ORIGIN } from "../../site";
import { genres as listedGenres } from "../../../scripts/publicLinks.mjs";
import ErrorState from "../../components/ui/ErrorState";
import { useAuth } from "../../context/AuthContext";
import { whyOverrides } from "../../content/whyOverrides";
import { getUserCollection } from "../../services/collection/collectionService";
import { hydrateShelfTags } from "../../services/collection/hydrateShelf";
import { isLegacyGameId } from "../../services/collection/legacyIds";
import { collectionKeys } from "../../services/collection/queryKeys";
import { fetchTonight } from "../../services/recommendations/fetchTonight";
import { fetchTonightIntent } from "../../services/recommendations/fetchTonightIntent";
import { markSeen, readSeen } from "../../services/recommendations/seenStore";
import { LONG_SESSION_TAGS, composeTonight, type Mood, type ReasonCode, type TonightGame, type TonightTime } from "../../services/recommendations/tonightScore";
import { track } from "../../services/analytics/track";
import { FAMILY_MODELS, gamesOnPlatform } from "../../services/platforms/deviceModel";
import { getAllSwipes } from "../../services/match/swipeStore";
import { useMyDevices } from "../../hooks/useMyDevices";
import { savePendingTicket } from "../../services/plays/pendingTicket";
import TicketFollowUp from "../../components/TicketFollowUp/TicketFollowUp";
import ShareTicket from "../../components/ShareTicket/ShareTicket";
import { isCampaignVisit } from "../../services/recommendations/campaignVisit";
import { SEED_TICKETS, seedStart } from "../../data/seedTickets";
import LiveCollections from "../../components/LiveCollections/LiveCollections";
import BoardingPass from "./BoardingPass";
import styles from "./HomePage.module.scss";

const PLATFORMS: Record<string, number[]> = {
  pc: [4],
  ps: [187, 18],
  xbox: [186, 1],
  switch: [7],
  deck: [4],
};

const MOODS: Mood[] = ["calm", "deep", "finish", "coop"];
const TIMES: TonightTime[] = [30, 120, 300];
const PLATS = ["pc", "ps", "xbox", "switch", "deck"] as const;

const platFromPlatformIds = (ids: number[]): (typeof PLATS)[number] | null => {
  if (ids.some((id) => id === 187 || id === 18)) return "ps";
  if (ids.some((id) => id === 186 || id === 1)) return "xbox";
  if (ids.some((id) => id === 7)) return "switch";
  if (ids.some((id) => id === 4)) return "pc";
  return null;
};

const monthsOnShelf = (addedAt?: number) => Math.max(1, Math.round((Date.now() - (addedAt || Date.now())) / (1000 * 60 * 60 * 24 * 30)));

const HomePage = () => {
  const { t, i18n } = useTranslation();
  const locale: CollectionLocale = isLocale(i18n.language)
    ? i18n.language
    : i18n.language.startsWith("en")
      ? "en"
      : "ru";
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const hydrated = useRef(false);
  const deviceHydrated = useRef(false);
  const { deviceIds, save } = useMyDevices();
  const { data: collection = [] } = useQuery({
    queryKey: collectionKeys.user(user?.uid ?? "guest"),
    queryFn: () => getUserCollection(),
    enabled: !!user,
  });
  const [time, setTime] = useState<TonightTime>(120);
  const [plat, setPlat] = useState<(typeof PLATS)[number]>("pc");
  const [modelId, setModelId] = useState<number | null>(null);
  const [otherModel, setOtherModel] = useState(false);
  const [openPlatforms, setOpenPlatforms] = useState(false);
  const [mood, setMood] = useState<Mood>("finish");
  const [phrase, setPhrase] = useState("");
  const [phrasePending, setPhrasePending] = useState(false);
  const [phraseError, setPhraseError] = useState(false);
  const [index, setIndex] = useState(0);
  const [exhausted, setExhausted] = useState(false);
  const [copied, setCopied] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const [seen, setSeen] = useState<number[]>(() => readSeen());
  // A visit from a post gets a bundled ticket at once and the form folded away; the catalog loads behind it.
  const [campaign] = useState(() => isCampaignVisit(window.location.search));
  const [seedActive, setSeedActive] = useState(campaign);
  const [seedStep, setSeedStep] = useState(0);
  const [seedShown, setSeedShown] = useState<number[]>([]);
  const [tuneOpen, setTuneOpen] = useState(!campaign);

  const applyIntentPlatforms = (ids: number[]) => {
    const nextPlat = platFromPlatformIds(ids);
    if (!nextPlat) return;
    setOpenPlatforms(false);
    setPlat(nextPlat);
    setOtherModel(false);
    const next = FAMILY_MODELS[nextPlat]?.[0]?.id ?? (nextPlat === "deck" ? null : PLATFORMS[nextPlat][0]);
    setModelId(next);
    if (next) void save([{ id: next, name: t(`landing.plat_${nextPlat}`) }]);
  };

  const submitPhrase = async () => {
    const text = phrase.trim();
    if (!text || phrasePending) return;
    setPhrasePending(true);
    setPhraseError(false);
    try {
      const intent = await fetchTonightIntent(text);
      setMood(intent.mood);
      setTime(intent.time);
      applyIntentPlatforms(intent.platforms);
      track("ticket_phrase_submit", { source: intent.source, mood: intent.mood, time: intent.time });
    } catch {
      setPhraseError(true);
    } finally {
      setPhrasePending(false);
    }
  };

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    setSeen(readSeen());
    setIndex(0);
    setExhausted(false);
  }, [mood, time, plat, openPlatforms, otherModel]);

  useEffect(() => {
    if (!user || hydrated.current || collection.length === 0) return;
    hydrated.current = true;
    hydrateShelfTags(collection).then((count) => {
      if (count > 0) queryClient.invalidateQueries({ queryKey: collectionKeys.user(user.uid) });
    });
  }, [user, collection, queryClient]);

  useEffect(() => {
    if (deviceHydrated.current || deviceIds.length === 0) return;
    deviceHydrated.current = true;
    const id = deviceIds[0];
    if (id === 18 || id === 187) setPlat("ps");
    else if (id === 186 || id === 1) setPlat("xbox");
    else if (id === 7) setPlat("switch");
    else if (id === 4) setPlat("pc");
    setModelId(id);
  }, [deviceIds]);

  const models = FAMILY_MODELS[plat] ?? [];
  const concreteId = plat === "deck" || openPlatforms || otherModel ? null : modelId ?? models[0]?.id ?? PLATFORMS[plat][0];
  const platforms = useMemo(() => (concreteId ? [concreteId] : []), [concreteId]);
  const exclude = collection.map((game) => game.id).slice(0, 200);

  const tonight = useQuery({
    queryKey: ["tonight", mood, time, platforms.join(","), exclude.join(","), seen.join(",")],
    queryFn: () => fetchTonight({ mood, time, platforms, exclude, seen }),
    staleTime: 10 * 60 * 1000,
  });

  const composed = useMemo(() => {
    const list = composeTonight(
      tonight.data?.results ?? [],
      // A shelf entry still on a RAWG id has no page in the IGDB catalog, so it cannot be a ticket.
      collection.filter((game) => !isLegacyGameId(game.id)),
      mood,
      time,
      platforms,
    );
    if (!concreteId) return list;
    return { ...list, games: gamesOnPlatform(list.games, concreteId) };
  }, [tonight.data, collection, mood, time, platforms, concreteId]);
  const seedTicket = seedActive ? SEED_TICKETS[(seedStart() + seedStep) % SEED_TICKETS.length] : undefined;
  const games = useMemo(
    () => (seedShown.length ? composed.games.filter((game) => !seedShown.includes(game.id)) : composed.games),
    [composed.games, seedShown],
  );
  const ticket = seedTicket ?? games[index];
  const shelfGame = ticket ? collection.find((game) => game.id === ticket.id) : undefined;

  const lastSeedTracked = useRef<number | null>(null);
  useEffect(() => {
    if (!ticket) return;
    markSeen(ticket.id);
    if (seedTicket) {
      if (lastSeedTracked.current === seedTicket.id) return;
      lastSeedTracked.current = seedTicket.id;
    }
    track("ticket_shown", {
      game_id: ticket.id,
      time,
      mood,
      platform_id: openPlatforms ? 0 : PLATFORMS[plat][0],
      source: seedTicket ? "seed" : composed.fromShelf ? "backlog" : "tonight",
      entry: campaign ? "campaign" : "organic",
    });
  }, [ticket, time, mood, plat, openPlatforms, composed.fromShelf, seedTicket, campaign]);

  const hour = now.getHours();
  const minute = now.getMinutes();
  const clock = `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
  const late = hour < 6;
  const leftMinutes = Math.max(0, 24 * 60 - (hour * 60 + minute));
  const clockNote = late ? t("landing.late") : hour < 18 ? t("landing.before") : t("landing.evening");

  const reasonText = (code: ReasonCode, game: TonightGame, months: number) => {
    const key = `tonight.reasons.${code.replace(/:/g, "_").replace(/-/g, "_")}`;
    return t(key, {
      min: Math.max(15, Math.round((game.playtime || 0.5) * 60)),
      h: game.playtime || 1,
      score: game.metacritic || game.rating,
      months,
      tag: (code.split(":")[1] || "").replace(/-/g, " "),
    });
  };

  const sessionText = () =>
    time < 60 ? t("landing.sessions_min", { count: time }) : t("landing.sessions", { count: Math.round(time / 60) });

  const why = (game: TonightGame) => {
    const months = monthsOnShelf(collection.find((item) => item.id === game.id)?.addedAt);
    const lines: string[] = [];
    const override = whyOverrides[game.id];
    if (override) lines.push(i18n.language.startsWith("en") ? override.en : override.ru);
    const finishable = game.playtime > 0 && game.playtime * 60 <= time && !game.tags.some((tag) => LONG_SESSION_TAGS.has(tag));
    for (const code of game.reasons) {
      if (lines.length >= 2) break;
      if (code === "shelf:age") continue;
      if ((code === "time:evening" || code === "time:sessions" || code === "time:sessional" || code === "time:long") && !finishable) {
        lines.push(sessionText());
        continue;
      }
      lines.push(reasonText(code, game, months));
    }
    return lines.slice(0, 2);
  };

  const lengthLabel = (game: TonightGame) => {
    const long = game.tags.some((tag) => LONG_SESSION_TAGS.has(tag));
    const fits = game.playtime > 0 && game.playtime * 60 <= time && !long;
    if (fits && game.playtime <= 2) return t("landing.len_min", { count: Math.round(game.playtime * 60) });
    if (fits) return t("landing.len_short", { count: game.playtime });
    if (game.playtime > 0) return sessionText();
    return t("landing.len_unknown");
  };

  const next = () => {
    if (ticket) track("ticket_next", { game_id: ticket.id });
    if (seedTicket) {
      const shown = [...seedShown, seedTicket.id];
      setSeedShown(shown);
      // Walk the bundled tickets while the catalog is still loading; hand over once it has answered.
      if (tonight.data || seedStep + 1 >= SEED_TICKETS.length) {
        setSeedActive(false);
        setIndex(0);
      } else {
        setSeedStep((value) => value + 1);
      }
      return;
    }
    if (index + 1 >= games.length) {
      setExhausted(true);
      return;
    }
    setIndex((value) => value + 1);
  };

  const widen = () => {
    if (ticket) track("ticket_widen", { game_id: ticket.id });
    setTime(300);
    setOpenPlatforms(true);
    setExhausted(false);
  };

  const copyTicket = async () => {
    if (!ticket) return;
    track("ticket_copy", { game_id: ticket.id });
    const text = [ticket.name, ...why(ticket), `${SITE_NAME} · ${SITE_ORIGIN}/`].join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  const lines = ticket ? why(ticket) : [];
  const months = monthsOnShelf(shelfGame?.addedAt);
  const more = seedTicket ? [] : games.slice(index + 1, index + 6);

  const platformLabel = openPlatforms ? t("landing.platform") : t(`landing.plat_${plat}`);

  const ticketBlock = (
    <>
      {tonight.isError && !seedTicket ? (
        <ErrorState onRetry={() => tonight.refetch()} />
      ) : tonight.isLoading && !seedTicket ? (
        <BoardingPass />
      ) : !ticket ? (
        <p className={styles.empty}>{t("landing.empty_why")}</p>
      ) : (
        <article className={styles.ticket}>
          <div className={styles.art}>
            {ticket.background_image ? (
              <img src={ticket.background_image} alt="" width={640} height={480} decoding="async" fetchPriority="high" />
            ) : null}
          </div>
          <div className={styles.body}>
            <header className={styles.headRow}>
              <span>{t("landing.ticket")}</span>
              <span>
                {composed.fromShelf && shelfGame
                  ? `${t("landing.from_shelf")} · ${t("landing.shelf_age", { count: months })}`
                  : composed.shelfMiss
                    ? t("tonight.shelf_miss")
                    : t("landing.seat")}
              </span>
            </header>
            <h2 className={styles.game}>{ticket.name}</h2>
            <ul className={styles.chips}>
              <li>{lengthLabel(ticket)}</li>
              <li>{platformLabel}</li>
              <li>{t(`landing.mood_${mood}`)}</li>
              <li className={styles.score}>{t("landing.rawg", { value: ticket.rating ? ticket.rating.toFixed(1) : "—" })}</li>
            </ul>
            <p className={styles.why}>
              <span className={styles.whyLabel}>{t("landing.why")}</span>
              {lines.map((line) => (
                <span key={line} className={styles.whyLine}>
                  {line}
                </span>
              ))}
            </p>
            <div className={styles.actions}>
              <Link
                className={styles.go}
                to={gamePath(ticket.id)}
                onClick={() => {
                  track("game_open", { game_id: ticket.id, from: "ticket" });
                  track("ticket_accept", { game_id: ticket.id, mood, time });
                  savePendingTicket({
                    gameId: ticket.id,
                    name: ticket.name,
                    mood,
                    minutes: time,
                    issuedAt: new Date().toISOString(),
                    cover: ticket.background_image || undefined,
                    genres: ticket.genres?.length ? ticket.genres.slice(0, 8) : undefined,
                    platformId: concreteId ?? undefined,
                    platformName: openPlatforms ? undefined : t(`landing.plat_${plat}`),
                  });
                }}
              >
                {t("landing.take")}
              </Link>
              {exhausted ? (
                <button type="button" className={styles.alt} onClick={widen}>
                  {t("tonight.widen")}
                </button>
              ) : (
                <button type="button" className={styles.alt} onClick={next}>
                  <RefreshCw size={16} aria-hidden="true" />
                  {t("landing.another")}
                </button>
              )}
              <button type="button" className={styles.iconBtn} onClick={copyTicket} aria-label={t("landing.copy")} title={t("landing.copy")}>
                {copied ? <Check size={18} aria-hidden="true" /> : <Copy size={18} aria-hidden="true" />}
              </button>
              <ShareTicket
                className={styles.share}
                gameName={ticket.name}
                coverUrl={ticket.background_image || undefined}
                minutes={time}
                moodLabel={t(`landing.mood_${mood}`)}
                platformLabel={platformLabel}
                sharePath={gamePath(ticket.id)}
                mood={mood}
              />
            </div>
            {copied ? (
              <p className={styles.note} role="status">
                {t("landing.copied")}
              </p>
            ) : null}
            {exhausted ? <p className={styles.note}>{t("tonight.thats_all")}</p> : null}
          </div>
        </article>
      )}
    </>
  );

  return (
    <div className={`${styles.page} ${campaign ? styles.campaign : ""}`} data-seo-ready="true">
      <PageMeta title={t("landing.title")} description={t("landing.meta")} exactTitle />
      <JsonLd data={websiteJsonLd()} />

      <section className={styles.hero}>
        <p className={styles.nowline} hidden={campaign}>
          <i className={styles.dot} aria-hidden="true" />
          <span className={styles.clock}>{clock}</span>
          <span>
            {hour >= 18 && !late
              ? t("landing.left", { hours: Math.floor(leftMinutes / 60), minutes: leftMinutes % 60 })
              : clockNote}
          </span>
        </p>
        <h1 className={styles.title}>{t("landing.question")}</h1>
      </section>

      <TicketFollowUp />

      {campaign && ticketBlock}

      {campaign && !tuneOpen && (
        <button
          type="button"
          className={styles.tune}
          onClick={() => {
            setTuneOpen(true);
            setSeedActive(false);
            track("ticket_tune_open", { entry: "campaign" });
          }}
        >
          {t("landing.tune")}
        </button>
      )}

      {tuneOpen && (
        <section className={styles.picker}>
          <div className={styles.group} role="group" aria-labelledby="pick-time">
            <span className={styles.key} id="pick-time">
              {t("landing.time")}
            </span>
            <div className={styles.opts}>
              {TIMES.map((value) => (
                <button
                  key={value}
                  type="button"
                  className={styles.opt}
                  aria-pressed={time === value}
                  onClick={() => {
                    setTime(value);
                    track("ticket_time_select", { value });
                  }}
                >
                  {t(`landing.time_${value}`)}
                </button>
              ))}
            </div>
          </div>

          <div className={styles.group} role="group" aria-labelledby="pick-plat">
            <span className={styles.key} id="pick-plat">
              {t("landing.platform")}
            </span>
            <div className={styles.opts}>
              {PLATS.map((value) => (
                <button
                  key={value}
                  type="button"
                  className={styles.opt}
                  aria-pressed={!openPlatforms && plat === value}
                  onClick={() => {
                    setOpenPlatforms(false);
                    setPlat(value);
                    setOtherModel(false);
                    const next = FAMILY_MODELS[value]?.[0]?.id ?? (value === "deck" ? null : PLATFORMS[value][0]);
                    setModelId(next);
                    if (next) {
                      track("ticket_platform_select", { platform_id: next });
                      void save([{ id: next, name: t(`landing.plat_${value}`) }]);
                    }
                  }}
                >
                  {t(`landing.plat_${value}`)}
                </button>
              ))}
            </div>
            {models.length > 1 && (
              <div className={styles.opts} role="group" aria-label={t("landing.model")}>
                {models.map((model) => (
                  <button
                    key={model.id}
                    type="button"
                    className={styles.opt}
                    aria-pressed={!otherModel && concreteId === model.id}
                    onClick={() => {
                      setOtherModel(false);
                      setModelId(model.id);
                      track("ticket_platform_select", { platform_id: model.id });
                      void save([{ id: model.id, name: t(`landing.model_${model.key}`) }]);
                    }}
                  >
                    {t(`landing.model_${model.key}`)}
                  </button>
                ))}
                <button type="button" className={styles.opt} aria-pressed={otherModel} onClick={() => setOtherModel(true)}>
                  {t("landing.model_other")}
                </button>
              </div>
            )}
            {plat === "deck" && <p className={styles.note}>{t("landing.deck_check")}</p>}
          </div>

          <div className={styles.group} role="group" aria-labelledby="pick-mood">
            <span className={styles.key} id="pick-mood">
              {t("landing.mood")}
            </span>
            <div className={styles.opts}>
              {MOODS.map((value) => (
                <button
                  key={value}
                  type="button"
                  className={styles.opt}
                  aria-pressed={mood === value}
                  onClick={() => {
                    setMood(value);
                    track("ticket_mood_select", { value });
                  }}
                >
                  {t(`landing.mood_${value}`)}
                </button>
              ))}
            </div>
          </div>

          <form
            className={styles.phrase}
            onSubmit={(event) => {
              event.preventDefault();
              void submitPhrase();
            }}
          >
            <label className={styles.key} htmlFor="pick-phrase">
              {t("landing.phrase")}
            </label>
            <div className={styles.phraseRow}>
              <input
                id="pick-phrase"
                className={styles.phraseInput}
                value={phrase}
                onChange={(event) => {
                  setPhrase(event.target.value);
                  if (phraseError) setPhraseError(false);
                }}
                placeholder={t("landing.phrase_placeholder")}
                maxLength={280}
                disabled={phrasePending}
              />
              <button type="submit" className={styles.phraseGo} disabled={phrasePending || !phrase.trim()}>
                {phrasePending ? t("landing.phrase_pending") : t("landing.phrase_submit")}
              </button>
            </div>
            {phraseError ? <p className={styles.phraseError}>{t("landing.phrase_error")}</p> : null}
          </form>
          {(collection.length > 0 || getAllSwipes().some((swipe) => swipe.action === "like")) && (
            <p className={styles.note}>
              <Link to={mePath()}>{t("landing.more_for_you")}</Link>
            </p>
          )}
        </section>
      )}

      {!campaign && ticketBlock}

      {more.length > 0 ? (
        <section className={styles.more} aria-labelledby="home-more">
          <h2 className={styles.moreTitle} id="home-more">
            {t("landing.more")}
          </h2>
          <div className={styles.rail}>
            {more.map((game) => (
              <Link
                key={game.id}
                to={gamePath(game.id)}
                className={styles.poster}
                onClick={() => track("game_open", { game_id: game.id, from: "ticket" })}
              >
                <span className={styles.posterArt}>
                  {game.background_image ? (
                    <img src={game.background_image} alt="" loading="lazy" decoding="async" width={336} height={448} />
                  ) : null}
                </span>
                <span className={styles.posterName}>{game.name}</span>
                <span className={styles.posterMeta}>{lengthLabel(game)}</span>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      <aside className={styles.matchPromo} aria-labelledby="home-match">
        <h2 className={styles.moreTitle} id="home-match">
          {t("landing.match_promo_title")}
        </h2>
        <p>{t("landing.match_promo_body")}</p>
        <Link
          className={styles.go}
          to={matchPath()}
          onClick={() => track("match_open", { from: "home" })}
        >
          {t("landing.match_promo_cta")}
        </Link>
      </aside>

      <section className={styles.about} aria-labelledby="home-catalog">
        <h2 className={styles.moreTitle} id="home-catalog">
          {t("common.catalog")}
        </h2>
        <div className={styles.paths}>
          <Link to={gamesPath()}>{t("common.games")}</Link>
          <Link to={platformsPath()}>{t("common.platforms")}</Link>
          {listedGenres.map((genre) => (
            <Link key={genre.slug} to={genrePath(genre.slug)}>
              {i18n.language.startsWith("en") ? genre.en : genre.ru}
            </Link>
          ))}
        </div>
      </section>

      <LiveCollections from="home" />

      <section className={styles.about} aria-labelledby="home-picks">
        <h2 className={styles.moreTitle} id="home-picks">
          {t("landing.picks")}
        </h2>
        <div className={styles.paths}>
          {collectionsForLocale(locale).map((collection) => (
            <Link
              key={collection.slug}
              to={collectionPath(collection.slug)}
              onClick={() => track("collection_open", { slug: collection.slug, from: "home" })}
            >
              {i18n.language.startsWith("en") ? collection.title.en : collection.title.ru}
            </Link>
          ))}
        </div>
      </section>

      <section className={styles.text}>
        <p>{t("landing.about_1")}</p>
        <p>{t("landing.about_2")}</p>
        <p>{t("landing.about_3")}</p>
        <p className={styles.paths}>
          <Link to={gamesPath()}>{t("common.catalog")}</Link>
          <Link to={matchPath()}>{t("common.game_match")}</Link>
          <Link to={searchPath()}>{t("common.find_game")}</Link>
        </p>
        <p className={styles.rules}>{t("landing.rules")}</p>
      </section>
    </div>
  );
};

export default HomePage;
