/*
 * Preisrechnung, gemeinsam für Preisseite, Buchung und Server. Solange kein
 * Preis gepflegt ist (Redaktionsbereich → Preise), liefert sie null und die
 * Seite zeigt „Preis folgt“. Es wird nie ein Betrag erfunden.
 */
export type Zahlweise = "monatlich" | "jaehrlich";

export interface Preisangaben {
  preisJePlatzMonatlich: number | null;
  rabattJaehrlichProzent: number | null;
  plaetzeHoechstens: number;
}

/** Preis je Platz und Monat (netto) für die gewählte Zahlweise. */
export function preisJePlatz(p: Preisangaben, weise: Zahlweise): number | null {
  if (p.preisJePlatzMonatlich == null) return null;
  const rabatt = weise === "jaehrlich" ? (p.rabattJaehrlichProzent ?? 0) : 0;
  return Math.round(p.preisJePlatzMonatlich * (100 - rabatt)) / 100;
}

/** Betrag je Abrechnungszeitraum (netto): ein Monat oder ein Jahr. */
export function betragJeZeitraum(p: Preisangaben, weise: Zahlweise, plaetze: number): number | null {
  const je = preisJePlatz(p, weise);
  if (je == null) return null;
  return Math.round(je * plaetze * (weise === "jaehrlich" ? 12 : 1) * 100) / 100;
}

export const euro = (n: number) => n.toLocaleString("de-DE", { style: "currency", currency: "EUR" });
