import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  clearPendingTicket,
  dismissTicket,
  isDismissed,
  isTicketActionable,
  readPendingTicket,
} from "../../services/plays/pendingTicket";
import { logPlay } from "../../services/plays/playsService";
import { addDislikedGame } from "../../services/recommendations/tonightScore";
import { track } from "../../services/analytics/track";
import styles from "./TicketFollowUp.module.scss";

/** Renders nothing if there is no actionable pending ticket. */
const TicketFollowUp = () => {
  const { t } = useTranslation();

  // Read & validate once on first render
  const [ticket] = useState(() => {
    const raw = readPendingTicket();
    if (!raw) return null;
    if (isDismissed(raw.gameId)) return null;
    if (!isTicketActionable(raw)) return null;
    return raw;
  });

  const [visible, setVisible] = useState(true);
  const [phase, setPhase] = useState<"prompt" | "played_form" | "done">("prompt");
  const [rating, setRating] = useState(0);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  // Track impression once on first render
  // (We use an effect-free approach: track is a no-op when gtag isn't present)
  const [tracked] = useState(() => {
    if (ticket) track("ticket_followup_shown", { game_id: ticket.gameId });
    return true;
  });
  void tracked; // suppress unused-variable warning

  if (!ticket || !visible) return null;

  const gameName = ticket.name ?? String(ticket.gameId);

  const handleDismiss = () => {
    dismissTicket(ticket.gameId);
    track("ticket_followup_answer", { answer: "dismiss", game_id: ticket.gameId });
    setVisible(false);
  };

  const handleNotStarted = () => {
    clearPendingTicket();
    track("ticket_followup_answer", { answer: "not_started", game_id: ticket.gameId });
    setVisible(false);
  };

  const handleDisliked = () => {
    addDislikedGame(ticket.gameId, []); // tags not stored in pendingTicket, pass empty
    clearPendingTicket();
    track("ticket_followup_answer", { answer: "disliked", game_id: ticket.gameId });
    setVisible(false);
  };

  const handlePlayed = () => {
    setPhase("played_form");
  };

  const handleSavePlayed = async () => {
    setSaving(true);
    try {
      const noteText = note.trim().slice(0, 280);
      await logPlay({
        gameId: ticket.gameId,
        playedAt: new Date().toISOString(),
        source: "ticket",
        ticketMood: ticket.mood,
        ticketMinutes: ticket.minutes,
        rating: rating > 0 ? rating : undefined,
        note: noteText || undefined,
        genres: ticket.genres?.length ? ticket.genres : undefined,
        platformId: ticket.platformId,
        platformName: ticket.platformName,
      });
      track("play_logged", {
        game_id: ticket.gameId,
        source: "ticket",
        rating: rating > 0 ? rating : undefined,
      });
      track("ticket_followup_answer", { answer: "played", game_id: ticket.gameId });
      clearPendingTicket();
      setPhase("done");
      setTimeout(() => setVisible(false), 1200);
    } finally {
      setSaving(false);
    }
  };

  if (phase === "done") {
    return (
      <div className={styles.card}>
        <p className={styles.title}>{t("ticket_followup.logged")}</p>
      </div>
    );
  }

  const halfStars = Array.from({ length: 10 }, (_, i) => i + 1); // 0.5 to 5 in 0.5 steps

  return (
    <div className={styles.card}>
      <button
        type="button"
        className={styles.dismiss}
        aria-label={t("common.close_menu")}
        onClick={handleDismiss}
      >
        ×
      </button>

      <p className={styles.kicker}>{t("ticket_followup.kicker")}</p>
      <p className={styles.title}>{t("ticket_followup.question", { name: gameName })}</p>

      {phase === "prompt" && (
        <div className={styles.actions}>
          <button type="button" className={`${styles.btn} ${styles.primary}`} onClick={handlePlayed}>
            {t("ticket_followup.played")}
          </button>
          <button type="button" className={styles.btn} onClick={handleNotStarted}>
            {t("ticket_followup.not_started")}
          </button>
          <button type="button" className={styles.btn} onClick={handleDisliked}>
            {t("ticket_followup.disliked")}
          </button>
        </div>
      )}

      {phase === "played_form" && (
        <div className={styles.form}>
          {/* Half-star rating: 10 buttons for 0.5–5 */}
          <div className={styles.stars} aria-label={t("ticket_followup.rating_label")}>
            {halfStars.map((value) => (
              <button
                key={value}
                type="button"
                className={`${styles.star} ${rating >= value ? styles.active : ""}`}
                onClick={() => setRating(rating === value ? 0 : value)}
                aria-label={`${value / 2}`}
              >
                {value % 2 === 0 ? "★" : "½"}
              </button>
            ))}
          </div>

          <textarea
            className={styles.noteInput}
            placeholder={t("ticket_followup.note_placeholder")}
            value={note}
            maxLength={280}
            onChange={(e) => setNote(e.target.value)}
          />
          <span className={styles.charCount}>{note.length}/280</span>

          <button
            type="button"
            className={`${styles.btn} ${styles.primary} ${styles.saveBtn}`}
            disabled={saving}
            onClick={() => void handleSavePlayed()}
          >
            {saving ? t("common.loading") : t("ticket_followup.save")}
          </button>
        </div>
      )}
    </div>
  );
};

export default TicketFollowUp;
