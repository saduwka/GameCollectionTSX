import { copyFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const DIST = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "dist");
const shell = path.join(DIST, "index.html");

await copyFile(shell, path.join(DIST, "spa.html"));
await copyFile(shell, path.join(DIST, "404.html"));
console.log("prepareHosting: spa.html and 404.html ready");
