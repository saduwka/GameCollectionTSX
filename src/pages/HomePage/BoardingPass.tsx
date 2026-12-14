import { useTranslation } from "react-i18next";
import styles from "./HomePage.module.scss";

const BoardingPass = () => {
  const { t } = useTranslation();

  return (
    <div className={styles.skeleton} aria-busy="true">
      <div className={styles.skArt} />
      <div className={styles.skBody}>
        <span className={styles.skLine} />
        <span className={styles.skLine} />
        <span className={styles.skLine} />
        <span className={styles.skLine} />
        <p className={styles.srOnly} role="status" aria-live="polite">
          {t("landing.boarding")}. {t("landing.pending")}
        </p>
      </div>
    </div>
  );
};

export default BoardingPass;
