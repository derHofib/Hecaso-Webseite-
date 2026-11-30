/*
 * Kontrastmatrix der Webseite: misst jedes Paar Schrift/Fläche, das auf der
 * Seite vorkommt, in hell UND dunkel, direkt aus src/styles/tokens.css.
 * Dazu die Beispielfarben der Trägerfarben-Vorschau (start.css).
 *
 * Schwelle nach WCAG 2.1 AA: 4,5:1 für Text, 3:1 für große Schrift und
 * Bedienelemente. Bricht ab, wenn weniger Paare gemessen wurden als erwartet:
 * ein Prüfskript, das nichts misst, darf nicht „alles gut“ melden.
 */
import { readFileSync } from "node:fs";

const tokens = readFileSync(new URL("../src/styles/tokens.css", import.meta.url), "utf8");
const start = readFileSync(new URL("../src/styles/start.css", import.meta.url), "utf8");

function farbe(name, modus) {
  const m = tokens.match(new RegExp(`--${name}:\\s*([^;]+);`));
  if (!m) throw new Error(`Token fehlt: --${name}`);
  let wert = m[1].trim();
  const ld = wert.match(/^light-dark\(\s*(#[0-9a-f]{6}|rgba?\([^)]*\))\s*,\s*(#[0-9a-f]{6}|rgba?\([^)]*\))\s*\)$/i);
  if (ld) wert = modus === "hell" ? ld[1] : ld[2];
  return parse(wert);
}
function parse(w) {
  const hex = w.match(/^#([0-9a-f]{6})$/i);
  if (hex) return [0, 2, 4].map((i) => parseInt(hex[1].slice(i, i + 2), 16)).concat(1);
  const rgb = w.match(/^rgba?\(([^)]+)\)$/);
  if (rgb) {
    const t = rgb[1].split(",").map((x) => Number(x.trim()));
    return [t[0], t[1], t[2], t[3] ?? 1];
  }
  throw new Error(`Farbe nicht lesbar: ${w}`);
}
// Halbdurchsichtige Farbe auf ihren Untergrund rechnen.
const auf = (vorne, hinten) => (vorne[3] >= 1 ? vorne : [0, 1, 2].map((i) => vorne[i] * vorne[3] + hinten[i] * (1 - vorne[3])).concat(1));
const lum = ([r, g, b]) => {
  const k = (c) => ((c /= 255) <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * k(r) + 0.7152 * k(g) + 0.0722 * k(b);
};
const kontrast = (a, b) => {
  const [l1, l2] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
};

// [Schrift, Fläche, Mindestwert, Fläche liegt auf …]
const TEXT = 4.5, GROSS = 3;
const paare = [
  ...["text", "text-2", "text-3"].flatMap((t) => ["bg", "bg-2", "surface", "surface-2"].map((f) => [t, f, TEXT])),
  ["text", "surface-3", TEXT],
  ["text-2", "surface-3", TEXT],
  ["accent-text", "bg", TEXT],
  ["accent-text", "surface", TEXT],
  ["accent-text", "surface-2", TEXT],
  ["accent-text", "accent-soft", TEXT],
  ["accent-text", "accent-soft-2", TEXT],
  ["auf-accent", "accent", TEXT],
  ["auf-accent", "accent-2", TEXT],
  ["accent", "bg", GROSS],
  ["accent", "surface", GROSS],
  ["koralle-text", "koralle-soft", TEXT],
  ["koralle-text", "surface", TEXT],
  ["bernstein-text", "bernstein-soft", TEXT],
  ["blau-text", "blau-soft", TEXT],
  ["violett-text", "violett-soft", TEXT],
  ["haus", "bg", GROSS],
  ["text", "glas", TEXT, "bg"],
  ["text-2", "glas", TEXT, "bg"],
  ["auf-tanne", "tanne", TEXT],
  ["auf-tanne-2", "tanne", TEXT],
  ["auf-tanne-2", "tanne-2", TEXT],
  ["tanne-akzent", "tanne", TEXT],
  ["auf-tanne-2", "tanne-flaeche", TEXT, "tanne"],
  ["auf-tanne", "tanne-flaeche", TEXT, "tanne"],
];

let fehler = 0, gemessen = 0;
const zeilen = [];
for (const modus of ["hell", "dunkel"]) {
  for (const [s, f, min, unter] of paare) {
    const flaeche = unter ? auf(farbe(f, modus), farbe(unter, modus)) : farbe(f, modus);
    const k = kontrast(auf(farbe(s, modus), flaeche), flaeche);
    gemessen++;
    const ok = k >= min;
    if (!ok) fehler++;
    zeilen.push(`${ok ? "  ok " : "FEHL "} ${modus.padEnd(6)} --${s} auf --${f}${unter ? ` (über --${unter})` : ""}: ${k.toFixed(2)} (mind. ${min})`);
  }
}

// Beispielpaletten der Trägerfarben-Vorschau
// Alle Regelblöcke mit genau diesem Selektor zusammenführen.
const block = (sel) => {
  const re = new RegExp("(?:^|\\n)" + sel.replace(/[[\]."=]/g, "\\$&") + "\\s*\\{([^}]*)\\}", "g");
  const inhalt = [...start.matchAll(re)].map((m) => m[1]).join("\n");
  return Object.fromEntries([...inhalt.matchAll(/--(m-[a-z0-9-]+):\s*([^;]+);/g)].map((x) => [x[1], x[2].trim()]));
};
const basis = block(".farben");
const dunkelBasis = { ...basis, ...block('.farben[data-schritt="2"],\n.farben[data-schritt="3"]') };
const paletten = [
  ["Grün hell", basis],
  ["Blau hell", { ...basis, ...block('.farben[data-schritt="1"]') }],
  ["Gelb dunkel", { ...dunkelBasis, ...block('.farben[data-schritt="2"]') }],
  ["Grün dunkel", { ...dunkelBasis, ...block('.farben[data-schritt="3"]') }],
];
for (const [name, p] of paletten) {
  for (const [s, f, min] of [["m-schrift", "m-grund", TEXT], ["m-schrift-2", "m-grund", TEXT], ["m-schrift-2", "m-seite", TEXT], ["m-soft-text", "m-soft", TEXT], ["m-auf-akzent", "m-akzent", TEXT]]) {
    if (!p[s] || !p[f]) throw new Error(`Palette ${name}: ${s} oder ${f} fehlt`);
    const k = kontrast(parse(p[s]), parse(p[f]));
    gemessen++;
    const ok = k >= min;
    if (!ok) fehler++;
    zeilen.push(`${ok ? "  ok " : "FEHL "} Vorschau ${name}: --${s} auf --${f}: ${k.toFixed(2)} (mind. ${min})`);
  }
}

console.log(zeilen.join("\n"));
const ERWARTET = paare.length * 2 + 4 * 5;
if (gemessen < ERWARTET) {
  console.error(`\nNur ${gemessen} von ${ERWARTET} Paaren gemessen – Prüfung ungültig.`);
  process.exit(2);
}
console.log(`\n${gemessen} Paare gemessen, ${fehler} unter der Schwelle.`);
process.exit(fehler ? 1 : 0);
