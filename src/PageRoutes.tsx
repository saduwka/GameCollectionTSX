import { lazy, Suspense, type ReactElement } from "react";
import { Routes, Route } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { MotionConfig } from "framer-motion";
import HomePage from "./pages/HomePage/HomePage";
import AppHeader from "./components/AppHeader/AppHeader";
import ComparisonBar from "./components/ComparisonBar/ComparisonBar";
import SiteFooter from "./components/SiteFooter/SiteFooter";
import LoadingErrorMessage from "./components/LoadingErrorMessage/LoadingErrorMessage";
import LocaleSync from "./components/LocaleSync/LocaleSync";
import LocaleBanner from "./components/LocaleBanner/LocaleBanner";
import { PREFIXED_LOCALE } from "./i18n/locales";

const GamePage = lazy(() => import("./pages/GamePage/GamePage"));
const GamesPage = lazy(() => import("./pages/GamesPage/GamesPage"));
const PlatformsPage = lazy(() => import("./pages/PlatformsPage/PlatformsPage"));
const PlatformDetails = lazy(() => import("./pages/PlatformDetails/PlatformDetails"));
const SearchPage = lazy(() => import("./pages/SearchPage/SearchPage"));
const CollectionPage = lazy(() => import("./pages/CollectionPage/CollectionPage"));
const ComparePage = lazy(() => import("./pages/ComparePage/ComparePage"));
const RecommendationsPage = lazy(() => import("./pages/RecommendationsPage/RecommendationsPage"));
const ProfilePage = lazy(() => import("./pages/ProfilePage/ProfilePage"));
const PublicCollectionPage = lazy(() => import("./pages/PublicCollectionPage/PublicCollectionPage"));
const NotFoundPage = lazy(() => import("./pages/NotFoundPage/NotFoundPage"));
const MatchPage = lazy(() => import("./pages/MatchPage/MatchPage"));
const AboutPage = lazy(() => import("./pages/AboutPage/AboutPage"));
const CollectionsPage = lazy(() => import("./pages/CollectionsPage/CollectionsPage"));
const FaqPage = lazy(() => import("./pages/FaqPage/FaqPage"));

const RouteFallback = () => (
  <LoadingErrorMessage loading={true} error={null} noResults={false} variant="inline" />
);

type AppRoute = { path?: string; index?: boolean; element: ReactElement };

const appRoutes: AppRoute[] = [
  { index: true, element: <HomePage /> },
  { path: "me", element: <RecommendationsPage /> },
  { path: "game/:id", element: <GamePage /> },
  { path: "game/:id/:platformId", element: <GamePage /> },
  { path: "games", element: <GamesPage /> },
  { path: "games/page/:page", element: <GamesPage /> },
  { path: "genre/:slug", element: <GamesPage /> },
  { path: "genre/:slug/page/:page", element: <GamesPage /> },
  { path: "about", element: <AboutPage /> },
  { path: "faq", element: <FaqPage /> },
  { path: "platforms", element: <PlatformsPage /> },
  { path: "platform/:id", element: <PlatformDetails /> },
  { path: "search", element: <SearchPage /> },
  { path: "collections/:slug", element: <CollectionsPage /> },
  { path: "collection", element: <CollectionPage /> },
  { path: "collection/:uid", element: <PublicCollectionPage /> },
  { path: "compare", element: <ComparePage /> },
  { path: "profile", element: <ProfilePage /> },
  { path: "match", element: <MatchPage /> },
  { path: "*", element: <NotFoundPage /> },
];

const renderRoutes = (routes: AppRoute[]) =>
  routes.map((route) =>
    route.index ? (
      <Route key="index" index element={route.element} />
    ) : (
      <Route key={route.path} path={route.path} element={route.element} />
    ),
  );

const PageRoutes = () => {
  const { t } = useTranslation();

  return (
    <MotionConfig reducedMotion="user">
      <div className="app-container">
        <LocaleSync />
        <a href="#main-content" className="skip-link">
          {t("common.main_menu")}
        </a>
        <LocaleBanner />
        <div className="content-wrapper">
          <AppHeader />
          <ComparisonBar />
          <main id="main-content" tabIndex={-1} className="main-content">
            <Suspense fallback={<RouteFallback />}>
              <Routes>
                {renderRoutes(appRoutes)}
                <Route path={PREFIXED_LOCALE}>{renderRoutes(appRoutes)}</Route>
              </Routes>
            </Suspense>
          </main>
          <SiteFooter />
        </div>
      </div>
    </MotionConfig>
  );
};

export default PageRoutes;
