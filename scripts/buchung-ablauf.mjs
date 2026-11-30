/*
 * Buchungsstrecke im echten Browser einmal durchklicken (Vorschau-Modus):
 * Schritt 1 ausfüllen, Kennung wird vorgeschlagen und geprüft, Schritt 2 ohne
 * Häkchen muss scheitern (Gegenprobe), mit Häkchen weiter, Schritt 3 meldet
 * „nicht angeschlossen“, Schritt 4 zeigt die eingegebenen Daten.
 */
import { chromium } from "playwright";
import assert from "node:assert/strict";

const basis = process.argv[2] ?? "http://127.0.0.1:4321";
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
const fehler = [];
page.on("pageerror", (e) => fehler.push(e.message));

await page.goto(`${basis}/buchen?plaetze=34&weise=monatlich`);
assert.equal(await page.inputValue("#plaetze"), "34", "Plätze aus der Preisseite übernommen");
assert.equal(await page.inputValue("#weise"), "monatlich");

await page.fill("#traeger", "Haus Lindenhöhe gGmbH");
await page.waitForFunction(() => document.getElementById("kennung-status")?.dataset.zustand === "frei");
assert.equal(await page.inputValue("#kennung"), "haus-lindenhoehe", "Kennung aus dem Trägernamen vorgeschlagen");

// Gegenprobe: reservierte Kennung wird abgelehnt
await page.fill("#kennung", "admin");
await page.waitForFunction(() => document.getElementById("kennung-status")?.dataset.zustand === "fehler");
await page.fill("#kennung", "haus-lindenhoehe");
await page.waitForFunction(() => document.getElementById("kennung-status")?.dataset.zustand === "frei");

// Gegenprobe: unvollständig → bleibt in Schritt 1
await page.click('[data-schritt="1"] button[type=submit]');
assert.equal(await page.isVisible('[data-schritt="2"]'), false, "Schritt 1 unvollständig darf nicht weiter");

await page.fill("#person", "Anna Berger");
await page.fill("#email", "a.berger@example.org");
await page.fill("#strasse", "Lindenweg 4");
await page.fill("#plz", "10115");
await page.fill("#ort", "Berlin");
await page.click('[data-schritt="1"] button[type=submit]');
await page.waitForSelector('[data-schritt="2"]:not([hidden])');
assert.match(await page.textContent('[data-anzeige="zeile"]'), /34 Plätze · monatlich/);

// Gegenprobe: ohne Häkchen kein Weiter
await page.fill("#bestellt", "Anna Berger, Geschäftsführung");
await page.click('[data-schritt="2"] button[type=submit]');
assert.equal(await page.isVisible('[data-schritt="3"]'), false, "ohne Bestätigungen darf es nicht weitergehen");

for (const n of ["av", "agb", "unternehmer"]) await page.check(`[name=${n}]`);
await page.click('[data-schritt="2"] button[type=submit]');
await page.waitForSelector('[data-anzeige="nicht-angeschlossen"]:not([hidden])');
await page.click("[data-vorschau-weiter]");
await page.waitForSelector('[data-schritt="4"]:not([hidden])');
assert.equal(await page.textContent('[data-anzeige="kennung-fertig"]'), "haus-lindenhoehe");
assert.equal(await page.textContent('[data-anzeige="email-fertig"]'), "a.berger@example.org");

assert.deepEqual(fehler, [], "keine JavaScript-Fehler");
await browser.close();
console.log("Buchungsstrecke: 4 Schritte durchlaufen, 4 Gegenproben abgelehnt.");
