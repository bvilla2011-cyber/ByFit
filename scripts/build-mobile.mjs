import { cpSync, mkdirSync, rmSync } from "node:fs";

const output = new URL("../www/", import.meta.url);
rmSync(output, { recursive: true, force: true });
mkdirSync(output, { recursive: true });
for (const file of ["index.html", "manifest.webmanifest", "icon.svg", "sw.js", "config.js"]) {
  cpSync(new URL("../" + file, import.meta.url), new URL("../www/" + file, import.meta.url));
}
console.log("Copied ByFit web assets to www/");
