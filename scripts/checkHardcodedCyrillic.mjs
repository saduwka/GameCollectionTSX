/**
 * Fails if Cyrillic appears in src TypeScript/TSX files outside the allowlist.
 *
 * Allowlist (editorial / translation sources):
 * - src/locales/               — translation JSON / locale helpers
 * - src/data/collections.ru.ts — Russian editorial collection copy
 * - src/content/whyOverrides.ru.ts — Russian why-copy overrides
 *
 * Comments: prefer English. A COMMENTS allowlist exists only for residual
 * non-user-visible lines that cannot reasonably be rewritten yet (empty by default).
 */
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";

const ROOT = path.resolve("src");
const CYRILLIC = /[\u0400-\u04FF]/;

/** Path prefixes relative to repo root (posix-style). */
const PATH_ALLOWLIST = [
  "src/locales/",
  "src/data/collections.ru.ts",
  "src/content/whyOverrides.ru.ts",
];

/**
 * Exact "relative/path:line" entries for residual non-UI Cyrillic that must stay
 * (keep empty when possible; document why if you add entries).
 * @type {ReadonlySet<string>}
 */
const COMMENTS_ALLOWLIST = new Set([
  // empty — translate comments / move UI strings instead
]);

const toPosix = (p) => p.split(path.sep).join("/");

const isPathAllowed = (relPosix) =>
  PATH_ALLOWLIST.some((prefix) =>
    prefix.endsWith("/") ? relPosix.startsWith(prefix) : relPosix === prefix,
  );

async function* walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      yield* walk(full);
    } else if (/\.(ts|tsx)$/.test(entry.name)) {
      yield full;
    }
  }
}

const hits = [];

for await (const file of walk(ROOT)) {
  const rel = toPosix(path.relative(process.cwd(), file));
  if (isPathAllowed(rel)) continue;

  const text = await readFile(file, "utf8");
  const lines = text.split(/\r?\n/);
  lines.forEach((line, index) => {
    if (!CYRILLIC.test(line)) return;
    const key = `${rel}:${index + 1}`;
    if (COMMENTS_ALLOWLIST.has(key)) return;
    hits.push(key);
  });
}

if (hits.length > 0) {
  console.error(`Hardcoded Cyrillic found (${hits.length}):`);
  for (const hit of hits) console.error(`  ${hit}`);
  process.exit(1);
}

console.log("checkHardcodedCyrillic: ok");
