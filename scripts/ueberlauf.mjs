/*
 * Überlaufprüfung im echten Browser: Läuft keine Seite waagrecht über?
 * Gemessen wird scrollWidth − clientWidth am <html>, nicht angesehen.
 *
 * Jede Seite wird in drei Breiten, hell und dunkel, mit und ohne Bewegung
 * einmal komplett durchgescrollt, weil sich die Bühnen (Zettel, Rundgang)
 * beim Scrollen verändern. An jeder Station wird gemessen.
 *
 * Aufruf: Server muss laufen (pnpm build && pnpm preview), dann
 *   node scripts/ueberlauf.mjs [http://127.0.0.1:4321]
 */
import { chromium } from "playwright";

const basis = process.argv[2] ?? "http://127.0.0.1:4321";
const seiten = ["/", "/preise", "/buchen", "/neuigkeiten", "/neuigkeiten/neu-in-hecaso-der-stil-modern", "/impressum", "/av-vertrag", "/404"];
const breiten = [[390, 844], [768, 1024], [1440, 900]];
const varianten = [
  { colorScheme: "light", reducedMotion: "no-preference" },
  { colorScheme: "dark", reducedMotion: "no-preference" },
  { colorScheme: "light", reducedMotion: "reduce" },
];

const browser = await chromium.launch();
let messungen = 0;
const fehler = [];
for (const v of varianten) {
  for (const [w, h] of breiten) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, ...v });
    const page = await ctx.newPage();
    const jsFehler = [];
    page.on("pageerror", (e) => jsFehler.push(e.message));
    for (const pfad of seiten) {
      await page.goto(basis + pfad, { waitUntil: "load" });
      const hoehe = await page.evaluate(() => document.documentElement.scrollHeight);
      for (let y = 0; y <= hoehe; y += Math.round(h * 0.8)) {
        await page.evaluate((y) => window.scrollTo(0, y), y);
        await page.waitForTimeout(60);
        const m = await page.evaluate(() => {
          const d = document.documentElement;
          return { ueber: d.scrollWidth - d.clientWidth, vorschub: window.scrollX };
        });
        messungen++;
        if (m.ueber > 0 || m.vorschub !== 0)
          fehler.push(`${pfad} ${w}px ${v.colorScheme}${v.reducedMotion === "reduce" ? " ohne Bewegung" : ""} bei y=${y}: ${m.ueber}px Überlauf`);
      }
    }
    if (jsFehler.length) fehler.push(`JavaScript-Fehler (${w}px): ${jsFehler.join(" | ")}`);
    await ctx.close();
  }
}
await browser.close();

const MINDESTENS = seiten.length * breiten.length * varianten.length * 2;
if (messungen < MINDESTENS) {
  console.error(`Nur ${messungen} Messungen (erwartet mindestens ${MINDESTENS}) – Prüfung ungültig.`);
  process.exit(2);
}
console.log(`${messungen} Messungen auf ${seiten.length} Seiten, ${breiten.length} Breiten, ${varianten.length} Varianten.`);
if (fehler.length) {
  console.error(`${fehler.length} Fehler:\n` + [...new Set(fehler)].slice(0, 40).join("\n"));
  process.exit(1);
}
console.log("Kein waagrechter Überlauf.");
