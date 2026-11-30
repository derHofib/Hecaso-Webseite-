/*
 * Regeln für die Träger-Kennung (der erste Teil der Anmeldung in hecaso).
 * Gleiche Regeln im Browser und auf dem Server, damit die Anzeige „frei“
 * nicht etwas verspricht, das der Server dann ablehnt.
 */
export const KENNUNG_MUSTER = /^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])$/;

// Namen, die nach Technik, Hersteller oder Amt aussehen, gibt es nicht als Kennung.
const VERGEBEN_ODER_GESPERRT = new Set([
  "app", "www", "api", "admin", "service", "hecaso", "support", "hilfe", "test", "demo",
  "login", "anmelden", "mail", "info", "keystatic", "buchen", "status", "intern",
]);

export type KennungErgebnis =
  | { ok: true; kennung: string }
  | { ok: false; grund: "format" | "gesperrt"; hinweis: string };

export function kennungNormalisieren(roh: string): string {
  return roh
    .trim()
    .toLowerCase()
    .replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss")
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export function kennungPruefen(roh: string): KennungErgebnis {
  const kennung = kennungNormalisieren(roh);
  if (!KENNUNG_MUSTER.test(kennung))
    return { ok: false, grund: "format", hinweis: "3 bis 40 Zeichen: Kleinbuchstaben, Ziffern und Bindestriche." };
  if (VERGEBEN_ODER_GESPERRT.has(kennung))
    return { ok: false, grund: "gesperrt", hinweis: "Diese Kennung ist reserviert. Bitte eine andere wählen." };
  return { ok: true, kennung };
}
