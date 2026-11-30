import type { APIRoute } from "astro";
import Stripe from "stripe";
import { bestellungSchema, stripeMetadaten } from "../../lib/bestellung";
import { preise, rechtstext } from "../../lib/inhalte";
import { umgebung } from "../../lib/umgebung";

export const prerender = false;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });

/*
 * Nimmt eine Bestellung an, prüft sie und schickt – wenn alles bereit ist –
 * zur Bezahlseite von Stripe. Es wird nichts auf diesem Server gespeichert:
 * Bestellung, Vertragsfassung und Zustimmungszeitpunkt reisen als Metadaten
 * mit der Bezahlsitzung und kommen mit der Meldung „bezahlt“ zurück.
 *
 * Echt gebucht wird nur, wenn ALLES stimmt: Stripe-Schlüssel und Preise
 * gesetzt, BUCHUNG_FREIGESCHALTET=ja, Preis gepflegt, Vertragstexte keine
 * Platzhalter mehr. Sonst antwortet der Server mit { vorschau: true }.
 */
export const POST: APIRoute = async ({ request }) => {
  let roh: unknown;
  try {
    roh = await request.json();
  } catch {
    return json({ fehler: "Ungültige Anfrage." }, 400);
  }
  const p = await preise();
  const geprueft = bestellungSchema(p.plaetzeHoechstens).safeParse(roh);
  if (!geprueft.success) return json({ fehler: "Bitte die Angaben prüfen.", felder: geprueft.error.issues.map((i) => i.path.join(".")) }, 400);
  const b = geprueft.data;

  const u = umgebung();
  const [av, agb] = await Promise.all([rechtstext("avVertrag"), rechtstext("nutzungsbedingungen")]);
  const preisId = b.weise === "jaehrlich" ? u.stripePreisJaehrlich : u.stripePreisMonatlich;
  const bereit =
    u.buchungFreigeschaltet && u.stripeSchluessel && preisId && p.preisJePlatzMonatlich != null && !av.platzhalter && !agb.platzhalter;
  if (!bereit) return json({ vorschau: true });

  const stripe = new Stripe(u.stripeSchluessel!);
  const metadaten = stripeMetadaten(b, { av: av.fassung, agb: agb.fassung }, new Date());
  const sitzung = await stripe.checkout.sessions.create({
    mode: "subscription",
    locale: "de",
    line_items: [{ price: preisId, quantity: b.plaetze }],
    customer_email: b.email,
    billing_address_collection: "required",
    tax_id_collection: { enabled: true },
    metadata: metadaten,
    subscription_data: { metadata: metadaten },
    success_url: `${u.seitenAdresse}/buchen/willkommen?sitzung={CHECKOUT_SESSION_ID}`,
    cancel_url: `${u.seitenAdresse}/buchen?abgebrochen=1`,
  });
  return json({ weiterleitung: sitzung.url });
};
