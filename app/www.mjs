// Kopiert die fertige Website nach app/www und ergänzt nur dort, was die App braucht.
// Die Website selbst bleibt unverändert. Zuerst build.ps1 ausführen, wenn Inhalte geändert wurden.
import { cpSync, rmSync, mkdirSync, readdirSync, readFileSync, writeFileSync, statSync } from "node:fs";
import { join, relative, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const app = dirname(fileURLToPath(import.meta.url));
const root = join(app, "..");
const ziel = join(app, "www");

rmSync(ziel, { recursive: true, force: true });
mkdirSync(ziel);
for (const f of readdirSync(root)) {
  if (f.endsWith(".html") || ["assets", "downloads", "pfade", "themen"].includes(f)) {
    cpSync(join(root, f), join(ziel, f), { recursive: true });
  }
}
cpSync(join(app, "web"), join(ziel, "assets"), { recursive: true });

function ersetze(html, alt, neu, datei) {
  if (html.split(alt).length !== 2) { throw new Error(`"${alt}" muss in ${datei} genau einmal vorkommen`); }
  return html.replace(alt, neu);
}

let anzahl = 0;
(function geh(ordner) {
  for (const f of readdirSync(ordner)) {
    const p = join(ordner, f);
    if (statSync(p).isDirectory()) { geh(p); continue; }
    if (!f.endsWith(".html")) { continue; }
    const pfad = relative(ziel, p);
    const r = "../".repeat(pfad.split(/[\\/]/).length - 1);
    let h = readFileSync(p, "utf8");
    h = ersetze(h, "initial-scale=1\">", "initial-scale=1, viewport-fit=cover\">", pfad);
    h = ersetze(h, "</head>", `<link rel="stylesheet" href="${r}assets/app.css">\n</head>`, pfad);
    h = ersetze(h, "</body>", `<script src="${r}assets/app.js"></script>\n</body>`, pfad);
    writeFileSync(p, h);
    anzahl++;
  }
})(ziel);
console.log(`Fertig: ${anzahl} Seiten in app/www`);
