import { useContext, type FormEvent } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Heart, LayoutGrid, Library, Search, Sun } from "lucide-react";
import { SearchContext } from "../../context/SearchContext";
import { useAuth } from "../../context/AuthContext";
import LoginButton from "../LoginButton/LoginButton";
import LanguageSwitcher from "../LanguageSwitcher/LanguageSwitcher";
import { useLocalePaths } from "../../hooks/useLocalePaths";
import { SITE_NAME } from "../../site";
import logo from "../../assets/logo/logo.svg";
import styles from "./AppHeader.module.scss";

const AppHeader = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const paths = useLocalePaths();
  const { searchQuery, setSearchQuery } = useContext(SearchContext)!;
  const { user } = useAuth();

  const links = [
    { to: paths.home, key: "common.today", tabKey: "common.today", icon: Sun, end: true, nofollow: false },
    { to: paths.games, key: "common.catalog", tabKey: "common.catalog", icon: LayoutGrid, end: false, nofollow: false },
    { to: paths.match, key: "common.game_match", tabKey: "common.match_short", icon: Heart, end: false, nofollow: true },
    { to: paths.collection, key: "common.my_collection", tabKey: "common.collection_short", icon: Library, end: false, nofollow: true },
  ] as const;

  const submitSearch = (event?: FormEvent) => {
    event?.preventDefault();
    if (!searchQuery.trim()) return;
    navigate(`${paths.search}?query=${encodeURIComponent(searchQuery.trim())}`);
  };

  return (
    <>
      <header className={styles.header}>
        <NavLink to={paths.home} className={styles.brand} end>
          <img src={logo} alt="" className={styles.logo} />
          <span>{SITE_NAME}</span>
        </NavLink>
        <nav className={styles.nav} aria-label={t("common.main_menu")}>
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              rel={link.nofollow ? "nofollow" : undefined}
              className={({ isActive }) => `${styles.link} ${isActive ? styles.active : ""}`}
            >
              {t(link.key)}
            </NavLink>
          ))}
        </nav>
        <form className={styles.search} onSubmit={submitSearch} role="search">
          <Search size={16} className={styles.searchIcon} aria-hidden="true" />
          <input
            className={styles.searchInput}
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder={t("common.search_placeholder")}
            aria-label={t("common.search_placeholder")}
          />
        </form>
        <div className={styles.account}>
          <LanguageSwitcher />
          {user ? (
            <NavLink to={paths.profile} aria-label={t("common.profile")}>
              <img src={user.photoURL || ""} alt="" className={styles.avatar} />
            </NavLink>
          ) : (
            <LoginButton compact />
          )}
        </div>
      </header>
      <nav className={styles.tabs} aria-label={t("common.main_menu")}>
        {links.map((link) => {
          const Icon = link.icon;
          return (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              rel={link.nofollow ? "nofollow" : undefined}
              className={({ isActive }) => `${styles.tab} ${isActive ? styles.active : ""}`}
            >
              <Icon size={18} aria-hidden="true" />
              {t(link.tabKey)}
            </NavLink>
          );
        })}
      </nav>
    </>
  );
};

export default AppHeader;
