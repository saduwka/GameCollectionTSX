/**
 * Fails if EN and RU translation.json key sets differ (nested keys flattened with ".").
 */
import { readFile } from "node:fs/promises";
import path from "node:path";

const flatten = (value, prefix = "", out = new Set()) => {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    if (prefix) out.add(prefix);
    return out;
  }
  const keys = Object.keys(value);
  if (keys.length === 0) {
    if (prefix) out.add(prefix);
    return out;
  }
  for (const key of keys) {
    const next = prefix ? `${prefix}.${key}` : key;
    flatten(value[key], next, out);
  }
  return out;
};

const load = async (locale) => {
  const file = path.resolve("src/locales", locale, "translation.json");
  return JSON.parse(await readFile(file, "utf8"));
};

const enKeys = flatten(await load("en"));
const ruKeys = flatten(await load("ru"));

const onlyEn = [...enKeys].filter((k) => !ruKeys.has(k)).sort();
const onlyRu = [...ruKeys].filter((k) => !enKeys.has(k)).sort();

if (onlyEn.length || onlyRu.length) {
  if (onlyEn.length) {
    console.error("Keys only in en/translation.json:");
    for (const key of onlyEn) console.error(`  ${key}`);
  }
  if (onlyRu.length) {
    console.error("Keys only in ru/translation.json:");
    for (const key of onlyRu) console.error(`  ${key}`);
  }
  process.exit(1);
}

console.log(`checkTranslationKeys: ok (${enKeys.size} keys)`);
