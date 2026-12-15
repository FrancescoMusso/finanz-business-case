// Genera app/fonts/noto-color-emoji.woff2: Noto Color Emoji ridotto alle sole
// emoji usate nel prototipo. Il font completo, servito a pezzi da Google Fonts,
// costava circa 1,35 MB a chi completa il percorso; il file ridotto pesa poche decine di KB.
//
// Uso:   npm run emoji-font          rigenera il file
//        npm run emoji-font -- --check   esce con errore se manca qualche emoji
//
// Va rilanciato quando aggiungi una emoji nuova: altrimenti quella emoji
// viene disegnata dal font di sistema e cambia aspetto tra Android e iPhone.

import { readFileSync, readdirSync, writeFileSync, existsSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SORGENTI = ["app", "components", "lib"];
const OUT = join(ROOT, "app/fonts/noto-color-emoji.woff2");
const LISTA = join(ROOT, "app/fonts/noto-color-emoji.txt");

// Emoji e simboli: tutto ciò che Inter non disegna e passa al font emoji.
const EMOJI = /[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\u{1F3FB}-\u{1F3FF}]/u;

function file(dir) {
  return readdirSync(dir).flatMap((nome) => {
    const p = join(dir, nome);
    if (statSync(p).isDirectory()) return file(p);
    return /\.(tsx?|css)$/.test(nome) ? [p] : [];
  });
}

const usate = new Set();
for (const p of SORGENTI.flatMap((d) => file(join(ROOT, d)))) {
  for (const ch of readFileSync(p, "utf8")) if (EMOJI.test(ch)) usate.add(ch);
}
const testo = [...usate].sort((a, b) => a.codePointAt(0) - b.codePointAt(0)).join("");

if (process.argv.includes("--check")) {
  const presenti = existsSync(LISTA) ? readFileSync(LISTA, "utf8").trim() : "";
  const mancanti = [...usate].filter((e) => !presenti.includes(e));
  if (mancanti.length) {
    console.error(`Emoji non incluse nel font: ${mancanti.join(" ")}. Lancia: npm run emoji-font`);
    process.exit(1);
  }
  console.log(`Font emoji aggiornato (${usate.size} emoji).`);
  process.exit(0);
}

// Google Fonts crea il sottoinsieme con il parametro text=. Il variation selector
// (FE0F) serve per le emoji scritte nella forma a colori, come 🛡️.
const css = await fetch(
  `https://fonts.googleapis.com/css2?family=Noto+Color+Emoji&text=${encodeURIComponent(testo + "️")}`,
  // Con un browser moderno Google Fonts risponde con woff2.
  { headers: { "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36" } },
).then((r) => {
  if (!r.ok) throw new Error(`Google Fonts: HTTP ${r.status}`);
  return r.text();
});
const url = css.match(/url\((https:[^)]+)\)/)?.[1];
if (!url) throw new Error("Nessun font nella risposta di Google Fonts");

const font = Buffer.from(await fetch(url).then((r) => r.arrayBuffer()));
writeFileSync(OUT, font);
writeFileSync(LISTA, testo + "\n");
console.log(`${usate.size} emoji, ${(font.length / 1024).toFixed(1)} KB → app/fonts/noto-color-emoji.woff2`);
