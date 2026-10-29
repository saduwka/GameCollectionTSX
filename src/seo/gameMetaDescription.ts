import en from "../locales/en/translation.json";
import ru from "../locales/ru/translation.json";

export interface GameMetaSource {
  id: number;
  name: string;
  released?: string | null;
  genres?: string[];
  platforms?: string[];
  metacritic?: number | null;
  playtime?: number | null;
  collectionTitle?: string;
}

const yearOf = (released?: string | null) => {
  const year = released?.slice(0, 4) ?? "";
  return /^\d{4}$/.test(year) ? year : "";
};

const list = (values: string[] | undefined, limit: number) =>
  (values ?? []).map((item) => item.trim()).filter(Boolean).slice(0, limit);

const fill = (template: string, vars: Record<string, string | number>) =>
  Object.entries(vars).reduce(
    (text, [key, value]) => text.replace(new RegExp(`\\{\\{\\s*${key}\\s*\\}\\}`, "g"), String(value)),
    template,
  );

export const gameMetaDescription = (game: GameMetaSource, english: boolean) => {
  const copy = english ? en.seo : ru.seo;
  const year = yearOf(game.released);
  const genres = list(game.genres, 2);
  const platforms = list(game.platforms, 3);
  const title = year ? `${game.name} (${year})` : game.name;
  const head = genres.length ? `${title} — ${genres.join(", ")}.` : `${title}.`;
  const platformLine = platforms.length ? fill(copy.platforms_line, { list: platforms.join(", ") }) : "";
  const score = game.metacritic ? ` Metacritic ${game.metacritic}.` : "";
  const hours =
    game.playtime && game.playtime > 0 ? fill(copy.hours_line, { hours: game.playtime }) : "";
  const tail = copy.game_meta_tail;
  const collection = game.collectionTitle
    ? fill(copy.in_collection, { title: game.collectionTitle })
    : "";
  return `${head}${platformLine}${score}${hours}${tail}${collection}`.replace(/\s+/g, " ").trim();
};

export const disambiguateDescriptions = (rows: { id: number; description: string }[]) => {
  const counts = new Map<string, number>();
  for (const row of rows) counts.set(row.description, (counts.get(row.description) ?? 0) + 1);
  return rows.map((row) =>
    (counts.get(row.description) ?? 0) > 1 ? `${row.description} #${row.id}` : row.description,
  );
};
