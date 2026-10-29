import { whyOverridesEn } from "./whyOverrides.en";
import { whyOverridesRu } from "./whyOverrides.ru";

const ids = new Set([
  ...Object.keys(whyOverridesEn).map(Number),
  ...Object.keys(whyOverridesRu).map(Number),
]);

export const whyOverrides: Record<number, { ru: string; en: string }> = Object.fromEntries(
  [...ids].map((id) => [
    id,
    {
      ru: whyOverridesRu[id] ?? "",
      en: whyOverridesEn[id] ?? "",
    },
  ]),
);
