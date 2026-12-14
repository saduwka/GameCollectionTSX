import React, { useEffect, useState } from "react";
import ReactDOM from "react-dom";
import { useTranslation } from "react-i18next";
import { ArrowLeft, ArrowRight, X } from "lucide-react";
import styles from "./ImageModal.module.scss";

type Props = {
  images: string[];
  currentIndex: number;
  onClose: () => void;
  onNext: () => void;
  onPrev: () => void;
  animationKey: number;
};

const ImageModal: React.FC<Props> = ({
  images,
  currentIndex,
  onClose,
  onNext,
  onPrev,
  animationKey
}) => {
  const { t } = useTranslation();
  const [touchStart, setTouchStart] = useState<number | null>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") onNext();
      if (e.key === "ArrowLeft") onPrev();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose, onNext, onPrev]);

  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchStart(e.targetTouches[0].clientX);
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStart === null) return;
    
    const touchEnd = e.changedTouches[0].clientX;
    const distance = touchStart - touchEnd;
    const isLeftSwipe = distance > 50;
    const isRightSwipe = distance < -50;

    if (isLeftSwipe) {
      onNext();
    } else if (isRightSwipe) {
      onPrev();
    }
    
    setTouchStart(null);
  };

  const modalContent = (
    <div 
      className={styles.modalOverlay} 
      role="dialog"
      aria-modal="true"
      aria-label={t("game_page.viewer.image_alt", { n: currentIndex + 1, total: images.length })}
      onClick={onClose}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <button type="button" className={styles.closeButton} onClick={onClose} aria-label={t("game_page.viewer.close")} autoFocus>
        <X size={28} aria-hidden="true" />
      </button>
      
      <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
        <button className={`${styles.modalNavButton} ${styles.prevButton}`} onClick={onPrev} type="button" aria-label={t("game_page.viewer.prev_image")}>
          <ArrowLeft size={24} aria-hidden="true" />
        </button>
        
        <img
          key={animationKey}
          src={images[currentIndex]}
          alt={t("game_page.viewer.image_alt", { n: currentIndex + 1, total: images.length })}
          className={`${styles.modalImage} ${styles.modalImageAnimated}`}
        />
        
        <button className={`${styles.modalNavButton} ${styles.nextButton}`} onClick={onNext} type="button" aria-label={t("game_page.viewer.next_image")}>
          <ArrowRight size={24} aria-hidden="true" />
        </button>
      </div>
    </div>
  );

  return ReactDOM.createPortal(modalContent, document.body);
};

export default ImageModal;
