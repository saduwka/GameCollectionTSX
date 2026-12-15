// FILE: src/components/SwipeCard/SwipeCard.tsx
import { forwardRef, useImperativeHandle, useState } from "react";
import {
  motion,
  useMotionValue,
  useTransform,
  useMotionTemplate,
  type PanInfo,
} from "framer-motion";
import type { Game } from "../../types/game";
import { useTranslation } from "react-i18next";
import { primaryGenre } from "../../services/games/primaryGenre";
import { localizedGenre } from "../../seo/labels";
import styles from "./SwipeCard.module.scss";

interface SwipeCardProps {
  game: Game;
  /** Stack depth: 0 = top (active), 1 = next, 2 = third. Affects scale/offset. */
  stackIndex: number;
  /** Fires when the card is dragged past the swipe threshold. */
  onSwiped: (direction: "left" | "right", game: Game) => void;
  /** When true, the card ignores drag (e.g. cards under the top). */
  disabled?: boolean;
  /** Platforms the player chose; they are listed first on the card. */
  preferredPlatformIds?: number[];
}

/** Imperative API so the parent can fling the card (✕/♥ buttons). */
export interface SwipeCardHandle {
  swipe: (direction: "left" | "right") => void;
}

const SWIPE_THRESHOLD = 120; // px drag distance to count as a swipe
const VELOCITY_THRESHOLD = 500; // px/s — a fast flick also counts

const SwipeCard = forwardRef<SwipeCardHandle, SwipeCardProps>(
  ({ game, stackIndex, onSwiped, disabled = false, preferredPlatformIds = [] }, ref) => {
    const { i18n } = useTranslation();
    const genre = localizedGenre(primaryGenre(game.genres), i18n.language.startsWith("en"));
    const x = useMotionValue(0);
    const rotate = useTransform(x, [-300, 300], [-18, 18]);
    const likeOpacity = useTransform(x, [0, 150], [0, 1]);
    const nopeOpacity = useTransform(x, [-150, 0], [1, 0]);

    // Color tint: right swipe → green, left → red.
    // Alpha rises from 0 to 0.35 as the user drags.
    const greenAlpha = useTransform(x, [0, 180], [0, 0.35]);
    const redAlpha = useTransform(x, [-180, 0], [0.35, 0]);
    const greenTint = useMotionTemplate`rgba(67, 233, 123, ${greenAlpha})`;
    const redTint = useMotionTemplate`rgba(255, 107, 107, ${redAlpha})`;

    const [exitX, setExitX] = useState<number>(0);

    // Programmatic swipe for ✕/♥ — same exit animation as a drag.
    useImperativeHandle(ref, () => ({
      swipe: (direction: "left" | "right") => {
        if (direction === "right") {
          setExitX(800);
          onSwiped("right", game);
        } else {
          setExitX(-800);
          onSwiped("left", game);
        }
      },
    }));

    const handleDragEnd = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
      const offset = info.offset.x;
      const velocity = info.velocity.x;

      if (offset > SWIPE_THRESHOLD || velocity > VELOCITY_THRESHOLD) {
        setExitX(800);
        onSwiped("right", game);
      } else if (offset < -SWIPE_THRESHOLD || velocity < -VELOCITY_THRESHOLD) {
        setExitX(-800);
        onSwiped("left", game);
      }
      // otherwise the spring snaps the card back
    };

    // Stack: top card full size; cards below are scaled and shifted down
    const scale = 1 - stackIndex * 0.04;
    const y = stackIndex * 14;

    // Description: strip HTML (truncate happens via CSS / length elsewhere)
    const cleanDescription = (game.description || "")
      .replace(/<[^>]*>/g, "")
      .replace(/\s+/g, " ")
      .trim();

    return (
      <motion.div
        className={styles.card}
        style={{
          x: stackIndex === 0 ? x : 0,
          rotate: stackIndex === 0 ? rotate : 0,
          zIndex: 100 - stackIndex,
        }}
        // Smooth stack handoff: when a lower card becomes top (1→0),
        // framer-motion animates scale and y to the new values.
        animate={{ scale, y }}
        transition={{ type: "spring", stiffness: 260, damping: 28 }}
        // Exit: fly off in the swipe direction inside AnimatePresence
        exit={{
          x: exitX !== 0 ? exitX : 0,
          opacity: 0,
          transition: { duration: 0.35 },
        }}
        drag={stackIndex === 0 && !disabled ? "x" : false}
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0.7}
        onDragEnd={handleDragEnd}
        whileTap={{ cursor: "grabbing" }}
      >
        {/* Background image */}
        <div
          className={styles.bgImage}
          style={{
            backgroundImage: game.background_image
              ? `url(${game.background_image})`
              : "linear-gradient(135deg, #667eea, #764ba2)",
          }}
        >
          <div className={styles.gradient} />
        </div>

        {/* Color tints — top card only */}
        {stackIndex === 0 && (
          <>
            <motion.div className={styles.tintOverlay} style={{ background: greenTint }} />
            <motion.div className={styles.tintOverlay} style={{ background: redTint }} />
          </>
        )}

        {/* LIKE / NOPE stamps — appear while dragging */}
        {stackIndex === 0 && (
          <>
            <motion.div className={`${styles.stamp} ${styles.likeStamp}`} style={{ opacity: likeOpacity }}>
              LIKE
            </motion.div>
            <motion.div className={`${styles.stamp} ${styles.nopeStamp}`} style={{ opacity: nopeOpacity }}>
              NOPE
            </motion.div>
          </>
        )}
        {/* Card content */}
        <div className={styles.content}>
          <h2 className={styles.title}>{game.name}</h2>
          {genre && <p className={styles.description}>{genre}</p>}
          {game.platforms?.length > 0 && (
            <p className={styles.description}>
              {[...game.platforms]
                .sort((a, b) => Number(preferredPlatformIds.includes(b.platform.id)) - Number(preferredPlatformIds.includes(a.platform.id)))
                .slice(0, 3)
                .map((item) => item.platform.name).join(", ")}
            </p>
          )}
          {cleanDescription && (
            <p className={styles.description}>{cleanDescription}</p>
          )}
        </div>
      </motion.div>
    );
  }
);

SwipeCard.displayName = "SwipeCard";

export default SwipeCard;
