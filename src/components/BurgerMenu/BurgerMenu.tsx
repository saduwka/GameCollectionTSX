import React from "react";
import { useTranslation } from "react-i18next";
import styles from "./BurgerMenu.module.scss";

interface BurgerMenuProps {
  onClick: () => void;
  isOpen?: boolean;
}

const BurgerMenu: React.FC<BurgerMenuProps> = ({ onClick, isOpen = false }) => {
  const { t } = useTranslation();
  return (
    <button
      type="button"
      className={`${styles.burgerButton} ${isOpen ? styles.open : ""}`}
      onClick={onClick}
      aria-label={isOpen ? t("common.close_menu") : t("common.open_menu")}
      aria-expanded={isOpen}
      aria-haspopup="dialog"
    >
      <div className={styles.barContainer}>
        <span className={styles.bar} aria-hidden="true"></span>
        <span className={styles.bar} aria-hidden="true"></span>
        <span className={styles.bar} aria-hidden="true"></span>
      </div>
    </button>
  );
};

export default BurgerMenu;
