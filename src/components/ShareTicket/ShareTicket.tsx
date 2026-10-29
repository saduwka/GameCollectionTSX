import { useEffect, useId, useRef, useState, type RefObject } from "react";
import { useTranslation } from "react-i18next";
import { toBlob } from "html-to-image";
import { SITE_NAME, SITE_ORIGIN } from "../../site";
import { track } from "../../services/analytics/track";
import styles from "./ShareTicket.module.scss";

export type ShareFormat = "story" | "post" | "link";

export interface ShareTicketProps {
  gameName: string;
  coverUrl?: string;
  minutes: number;
  moodLabel: string;
  platformLabel: string;
  /** Localized game path, e.g. `/game/123` or `/ru/game/123`. */
  sharePath: string;
  /** Mood slug used in utm_campaign. */
  mood: string;
  className?: string;
}

const buildShareUrl = (sharePath: string, mood: string) => {
  const path = sharePath.startsWith("/") ? sharePath : `/${sharePath}`;
  return `${SITE_ORIGIN}${path}?utm_source=share&utm_medium=ticket&utm_campaign=${encodeURIComponent(mood)}`;
};

const downloadPng = (blob: Blob, filename: string) => {
  const href = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = href;
  a.download = filename;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(href);
};

const TicketCard = ({
  format,
  cardRef,
  gameName,
  coverUrl,
  minutesLabel,
  moodLabel,
  platformLabel,
  kicker,
}: {
  format: "story" | "post";
  cardRef: RefObject<HTMLDivElement | null>;
  gameName: string;
  coverUrl?: string;
  minutesLabel: string;
  moodLabel: string;
  platformLabel: string;
  kicker: string;
}) => (
  <div
    ref={cardRef}
    className={`${styles.card} ${format === "story" ? styles.story : styles.post}`}
    aria-hidden="true"
  >
    {format === "post" && coverUrl ? (
      <div className={styles.coverWrap}>
        <img className={styles.cover} src={coverUrl} alt="" crossOrigin="anonymous" />
      </div>
    ) : null}
    <div className={styles.body}>
      <header className={styles.head}>
        <span>{kicker}</span>
        <span className={styles.brand}>{SITE_NAME}</span>
      </header>
      {format === "story" && coverUrl ? (
        <div className={styles.coverWrap}>
          <img className={styles.cover} src={coverUrl} alt="" crossOrigin="anonymous" />
        </div>
      ) : null}
      <h2 className={styles.game}>{gameName}</h2>
      <p className={styles.meta}>
        <span className={styles.pill}>{minutesLabel}</span>
        <span className={styles.pill}>{platformLabel}</span>
        <span className={styles.pill}>{moodLabel}</span>
      </p>
      <footer className={styles.foot}>
        <span>{SITE_NAME}</span>
        <span className={styles.barcode} />
      </footer>
    </div>
  </div>
);

const ShareTicket = ({
  gameName,
  coverUrl,
  minutes,
  moodLabel,
  platformLabel,
  sharePath,
  mood,
  className,
}: ShareTicketProps) => {
  const { t } = useTranslation();
  const menuId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const storyRef = useRef<HTMLDivElement>(null);
  const postRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  const url = buildShareUrl(sharePath, mood);
  const minutesLabel = t("share.minutes", { count: minutes });
  const kicker = t("share.kicker");

  useEffect(() => {
    if (!open) return;
    const onDoc = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const openMenu = () => {
    setOpen((prev) => {
      if (!prev) track("share_open", { mood });
      return !prev;
    });
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setStatus(t("share.copied"));
      track("share_complete", { format: "link", channel: "clipboard" });
      window.setTimeout(() => setStatus(null), 1600);
    } catch {
      setStatus(null);
    }
    setOpen(false);
  };

  const shareImage = async (format: "story" | "post") => {
    const node = format === "story" ? storyRef.current : postRef.current;
    if (!node || busy) return;
    setBusy(true);
    setStatus(t("share.preparing"));
    try {
      const blob = await toBlob(node, {
        cacheBust: true,
        pixelRatio: 1,
        width: format === "story" ? 1080 : 1200,
        height: format === "story" ? 1920 : 630,
        backgroundColor: "#f5f1e8",
      });
      if (!blob) throw new Error("empty blob");

      const file = new File([blob], `gamevening-${format}.png`, { type: "image/png" });
      const canFileShare =
        typeof navigator.canShare === "function" && navigator.canShare({ files: [file] });

      if (canFileShare) {
        await navigator.share({
          files: [file],
          title: `${gameName} · ${SITE_NAME}`,
          text: t("share.share_text", { name: gameName, brand: SITE_NAME }),
          url,
        });
        track("share_complete", { format, channel: "native" });
        setStatus(null);
      } else {
        downloadPng(blob, `gamevening-${format}.png`);
        try {
          await navigator.clipboard.writeText(url);
        } catch {
          /* ignore clipboard failure on download fallback */
        }
        track("share_complete", { format, channel: "download" });
        setStatus(t("share.downloaded"));
        window.setTimeout(() => setStatus(null), 2000);
      }
    } catch {
      try {
        await navigator.clipboard.writeText(url);
        track("share_complete", { format, channel: "clipboard" });
        setStatus(t("share.copied"));
        window.setTimeout(() => setStatus(null), 1600);
      } catch {
        setStatus(null);
      }
    } finally {
      setBusy(false);
      setOpen(false);
    }
  };

  return (
    <div className={`${styles.root} ${className ?? ""}`} ref={rootRef}>
      <button
        type="button"
        className={styles.trigger}
        aria-expanded={open}
        aria-controls={menuId}
        aria-haspopup="menu"
        onClick={openMenu}
        disabled={busy}
      >
        {t("share.button")}
      </button>
      {open ? (
        <div className={styles.menu} id={menuId} role="menu" aria-label={t("share.menu_label")}>
          <button
            type="button"
            role="menuitem"
            className={styles.item}
            disabled={busy}
            onClick={() => void shareImage("story")}
          >
            {t("share.story")}
          </button>
          <button
            type="button"
            role="menuitem"
            className={styles.item}
            disabled={busy}
            onClick={() => void shareImage("post")}
          >
            {t("share.post")}
          </button>
          <button type="button" role="menuitem" className={styles.item} disabled={busy} onClick={() => void copyLink()}>
            {t("share.copy_link")}
          </button>
        </div>
      ) : null}
      {status ? <p className={styles.status}>{status}</p> : null}

      <div className={styles.stage}>
        <TicketCard
          format="story"
          cardRef={storyRef}
          gameName={gameName}
          coverUrl={coverUrl}
          minutesLabel={minutesLabel}
          moodLabel={moodLabel}
          platformLabel={platformLabel}
          kicker={kicker}
        />
        <TicketCard
          format="post"
          cardRef={postRef}
          gameName={gameName}
          coverUrl={coverUrl}
          minutesLabel={minutesLabel}
          moodLabel={moodLabel}
          platformLabel={platformLabel}
          kicker={kicker}
        />
      </div>
    </div>
  );
};

export default ShareTicket;
