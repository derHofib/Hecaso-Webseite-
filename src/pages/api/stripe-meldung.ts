import type { APIRoute } from "astro";
import { meldungVerarbeiten } from "../../lib/stripe-meldung";
import { umgebung } from "../../lib/umgebung";

export const prerender = false;

/*
 * Empfängt Meldungen von Stripe (Webhook). Jede Meldung wird zuerst an ihrer
 * Signatur geprüft; ohne gültige Signatur passiert nichts.
 */
export const POST: APIRoute = async ({ request }) => {
  const u = umgebung();
  if (!u.stripeSchluessel || !u.stripeMeldungGeheimnis) return new Response("Zahlungsdienst nicht eingerichtet", { status: 503 });
  const ergebnis = await meldungVerarbeiten(await request.text(), request.headers.get("stripe-signature"), u.stripeSchluessel, u.stripeMeldungGeheimnis);
  return new Response(ergebnis.text, { status: ergebnis.status });
};
