/*
 * Verarbeitung der Stripe-Meldungen, getrennt vom Endpunkt, damit sie sich
 * ohne Server testen lässt (tests/stripe-meldung.test.ts).
 */
import Stripe from "stripe";

export async function meldungVerarbeiten(rohText: string, signatur: string | null, schluessel: string, geheimnis: string) {
  if (!signatur) return { status: 400, text: "Signatur fehlt" };
  const stripe = new Stripe(schluessel);
  let ereignis: Stripe.Event;
  try {
    ereignis = await stripe.webhooks.constructEventAsync(rohText, signatur, geheimnis);
  } catch {
    return { status: 400, text: "Signatur ungültig" };
  }

  switch (ereignis.type) {
    case "checkout.session.completed": {
      const s = ereignis.data.object;
      // TODO Bereitstellung: Hier ruft die Webseite später POST /service/bereitstellung
      // in hecaso auf (Konzept Abschnitt 13). Diese Schnittstelle gibt es noch nicht;
      // bis dahin wird nur protokolliert, damit nichts verloren geht.
      console.info(`[stripe] bezahlt: Sitzung ${s.id}, Kennung ${s.metadata?.kennung ?? "?"}, Plätze ${s.metadata?.plaetze ?? "?"}`);
      return { status: 200, text: "angenommen (Bereitstellung folgt)", ereignis: ereignis.type };
    }
    case "customer.subscription.updated":
    case "customer.subscription.deleted":
    case "invoice.payment_failed":
      // Später: Abo-Stand an hecaso spiegeln (mandant_abo_aktualisieren).
      console.info(`[stripe] ${ereignis.type} ${ereignis.id}`);
      return { status: 200, text: "angenommen", ereignis: ereignis.type };
    default:
      return { status: 200, text: "ignoriert", ereignis: ereignis.type };
  }
}
