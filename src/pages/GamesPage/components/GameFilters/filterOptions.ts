import type { TFunction } from "i18next";

export const SORT_KEYS = ["popular", "rating", "metacritic", "released", "new", "name"] as const;

export const playtimeOptions = (t: TFunction) => [
  { label: t("catalog.filters.any_length"), value: "" },
  { label: t("catalog.filters.short"), value: "0,10" },
  { label: t("catalog.filters.medium"), value: "10,30" },
  { label: t("catalog.filters.long"), value: "30,100" },
  { label: t("catalog.filters.epic"), value: "100,500" },
];

export const metacriticOptions = (t: TFunction) => [
  { label: t("catalog.filters.any_metacritic"), value: "" },
  { label: "60+", value: "60" },
  { label: "70+", value: "70" },
  { label: t("catalog.filters.score_high"), value: "80" },
  { label: t("catalog.filters.score_top"), value: "90" },
];

export const sortOptions = (t: TFunction) => [
  { value: "popular", label: t("catalog.filters.sort_popular") },
  { value: "rating", label: t("catalog.filters.sort_rating") },
  { value: "metacritic", label: t("catalog.filters.sort_metacritic") },
  { value: "released", label: t("catalog.filters.sort_released") },
  { value: "new", label: t("catalog.filters.sort_new") },
  { value: "name", label: t("catalog.filters.sort_name") },
];
