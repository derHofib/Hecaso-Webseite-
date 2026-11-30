import { test } from "node:test";
import assert from "node:assert/strict";
import Stripe from "stripe";
import { meldungVerarbeiten } from "../src/lib/stripe-meldung";

/*
 * Signaturprüfung ohne Netz: Stripe erzeugt die Testsignatur lokal.
 * Gegenprobe: dieselbe Meldung mit falschem Geheimnis, verändertem Inhalt
 * oder ohne Signatur muss abgelehnt werden.
 */
const geheimnis = "whsec_test_geheimnis";
const schluessel = "sk_test_nur_fuer_den_test";
const stripe = new Stripe(schluessel);
const meldung = JSON.stringify({
  id: "evt_test",
  object: "event",
  type: "checkout.session.completed",
  data: { object: { id: "cs_test_1", object: "checkout.session", metadata: { kennung: "mustertraeger", plaetze: "21" } } },
});
const signieren = (text: string, g = geheimnis) => stripe.webhooks.generateTestHeaderString({ payload: text, secret: g });

test("gültig signierte Meldung „bezahlt“ wird angenommen", async () => {
  const e = await meldungVerarbeiten(meldung, signieren(meldung), schluessel, geheimnis);
  assert.equal(e.status, 200);
  assert.equal(e.ereignis, "checkout.session.completed");
});

test("Gegenprobe: falsches Geheimnis wird abgelehnt", async () => {
  const e = await meldungVerarbeiten(meldung, signieren(meldung, "whsec_falsch"), schluessel, geheimnis);
  assert.equal(e.status, 400);
});

test("Gegenprobe: veränderter Inhalt wird abgelehnt", async () => {
  const sig = signieren(meldung);
  const e = await meldungVerarbeiten(meldung.replace("21", "210"), sig, schluessel, geheimnis);
  assert.equal(e.status, 400);
});

test("Gegenprobe: fehlende Signatur wird abgelehnt", async () => {
  const e = await meldungVerarbeiten(meldung, null, schluessel, geheimnis);
  assert.equal(e.status, 400);
});
