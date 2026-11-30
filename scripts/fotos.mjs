/*
 * Bildschirmfotos für die Abstimmung (hell/dunkel, Rechner/Handy).
 * Aufruf mit laufendem Server: node scripts/fotos.mjs [basis] [zielordner]
 * Gescrollte Stationen zeigen die Bewegung in Standbildern.
 */
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const basis = process.argv[2] ?? "http://127.0.0.1:4321";
const ziel = process.argv[3] ?? "pruefung-ergebnisse/fotos";
mkdirSync(ziel, { recursive: true });

// [Name, Pfad, Selektor oder null, Versatz in Bildschirmhöhen]
const stationen = [
  ["01-start", "/", null, 0],
  ["02-zettel-verstreut", "/", ".zettel", 0.25],
  ["03-zettel-akte", "/", ".zettel", 1.2],
  ["04-probleme", "/", ".raster", -0.25],
  ["05-rundgang-heute", "/", ".rundgang", 0.35],
  ["06-rundgang-kassenbuch", "/", ".rundgang", 1.95],
  ["07-rundgang-formulare", "/", ".rundgang", 2.75],
  ["08-rundgang-nachrichten", "/", ".rundgang", 3.6],
  ["09-fuer-wen", "/", "#fuer-wen", 0],
  ["10-datenschutz", "/", "#datenschutz", 0.1],
  ["11-traegerfarbe", "/", ".farben", -0.25],
  ["12-einfuehrung", "/", "#einfuehrung", 0],
  ["13-abschluss", "/", "#kontakt", -0.45],
  ["20-preise", "/preise", null, 0],
  ["21-buchen", "/buchen", null, 0],
  ["22-neuigkeiten", "/neuigkeiten", null, 0],
  ["23-beitrag", "/neuigkeiten/neu-in-hecaso-der-stil-modern", null, 0],
  ["24-impressum", "/impressum", null, 0],
];
const geraete = [
  ["rechner", { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 }],
  ["handy", { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }],
];
const nur = process.env.NUR?.split(",");

const browser = await chromium.launch();
for (const schema of ["light", "dark"]) {
  for (const [gname, opt] of geraete) {
    const ctx = await browser.newContext({ ...opt, colorScheme: schema });
    const page = await ctx.newPage();
    let pfadJetzt = "";
    for (const [name, pfad, sel, versatz] of stationen) {
      if (nur && !nur.some((n) => name.startsWith(n))) continue;
      if (pfad !== pfadJetzt) {
        await page.goto(basis + pfad, { waitUntil: "networkidle" });
        await page.waitForTimeout(2600);
        pfadJetzt = pfad;
      }
      const y = sel
        ? await page.evaluate(([s, v]) => document.querySelector(s).getBoundingClientRect().top + scrollY + innerHeight * v, [sel, versatz])
        : 0;
      await page.evaluate((y) => window.scrollTo({ top: y, behavior: "instant" }), y);
      await page.waitForTimeout(2200);
      await page.screenshot({ path: `${ziel}/${name}-${gname}-${schema === "light" ? "hell" : "dunkel"}.png` });
    }
    await ctx.close();
  }
}
await browser.close();
console.log("Fotos in", ziel);
