/*
 * Server-Einstellungen aus der Umgebung (siehe .env.example). Zur Laufzeit
 * gelesen, nicht beim Bauen: Schlüssel gehören nicht ins gebaute Paket.
 */
const env = (name: string) => process.env[name]?.trim() || undefined;

export const umgebung = () => ({
  stripeSchluessel: env("STRIPE_SECRET_KEY"),
  stripeMeldungGeheimnis: env("STRIPE_WEBHOOK_SECRET"),
  stripePreisMonatlich: env("STRIPE_PREIS_MONATLICH"),
  stripePreisJaehrlich: env("STRIPE_PREIS_JAEHRLICH"),
  // Doppelte Sicherung: Selbst mit Stripe-Schlüssel wird erst echt gebucht,
  // wenn das ausdrücklich eingeschaltet ist.
  buchungFreigeschaltet: env("BUCHUNG_FREIGESCHALTET") === "ja",
  seitenAdresse: env("SEITEN_ADRESSE") ?? "https://hecaso.de",
});
