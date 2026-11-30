import { test } from "node:test";
import assert from "node:assert/strict";
import { kennungPruefen, kennungNormalisieren } from "../src/lib/kennung";
import { betragJeZeitraum, preisJePlatz } from "../src/lib/preis";
import { bestellungSchema, stripeMetadaten } from "../src/lib/bestellung";

test("Kennung wird normalisiert und geprüft", () => {
  assert.equal(kennungNormalisieren("  Haus Lindenhöhe  "), "haus-lindenhoehe");
  assert.deepEqual(kennungPruefen("Musterträger"), { ok: true, kennung: "mustertraeger" });
  assert.equal(kennungPruefen("ab").ok, false);
  assert.equal(kennungPruefen("a".repeat(41)).ok, false);
  // Gegenprobe zu den reservierten Namen: „app“ darf nie ein Träger werden.
  assert.equal(kennungPruefen("app").ok, false);
  assert.equal(kennungPruefen("APP").ok, false);
});

test("Ohne gepflegten Preis wird kein Betrag erfunden", () => {
  const ohne = { preisJePlatzMonatlich: null, rabattJaehrlichProzent: 15, plaetzeHoechstens: 100 };
  assert.equal(preisJePlatz(ohne, "jaehrlich"), null);
  assert.equal(betragJeZeitraum(ohne, "monatlich", 21), null);
});

test("Preisrechnung mit Rabatt", () => {
  const p = { preisJePlatzMonatlich: 10, rabattJaehrlichProzent: 15, plaetzeHoechstens: 100 };
  assert.equal(preisJePlatz(p, "monatlich"), 10);
  assert.equal(preisJePlatz(p, "jaehrlich"), 8.5);
  assert.equal(betragJeZeitraum(p, "monatlich", 21), 210);
  assert.equal(betragJeZeitraum(p, "jaehrlich", 21), 2142);
});

const gueltig = {
  traeger: "Musterträger e.V.",
  ansprechperson: "Anna Berger",
  email: "a.berger@example.org",
  kennung: "mustertraeger",
  strasse: "Musterstraße 1",
  plz: "10000",
  ort: "Berlin",
  plaetze: 21,
  weise: "jaehrlich",
  av: true,
  agb: true,
  unternehmer: true,
  bestelltVon: "Anna Berger, Geschäftsführung",
};

test("Bestellung: gültige Angaben werden angenommen", () => {
  assert.equal(bestellungSchema(100).safeParse(gueltig).success, true);
});

test("Bestellung: ohne jede der drei Bestätigungen abgelehnt", () => {
  for (const feld of ["av", "agb", "unternehmer"]) {
    assert.equal(bestellungSchema(100).safeParse({ ...gueltig, [feld]: false }).success, false, feld);
  }
});

test("Bestellung: Plätze über der Verbund-Grenze, reservierte Kennung, falsche PLZ abgelehnt", () => {
  assert.equal(bestellungSchema(100).safeParse({ ...gueltig, plaetze: 101 }).success, false);
  assert.equal(bestellungSchema(100).safeParse({ ...gueltig, kennung: "admin" }).success, false);
  assert.equal(bestellungSchema(100).safeParse({ ...gueltig, plz: "1000" }).success, false);
});

test("An Stripe gehen nur Trägerangaben, keine Kontaktdaten über das Nötige hinaus", () => {
  const b = bestellungSchema(100).parse(gueltig);
  const m = stripeMetadaten(b, { av: "1.0", agb: "1.0" }, new Date("2026-11-30T10:00:00Z"));
  assert.deepEqual(Object.keys(m).sort(), [
    "agb_fassung", "ansprechperson", "av_fassung", "bestellt_von", "kennung", "plaetze",
    "traeger", "unternehmer_bestaetigt", "zahlweise", "zustimmung_zeitpunkt",
  ]);
  for (const v of Object.values(m)) assert.ok(v.length <= 500);
});
