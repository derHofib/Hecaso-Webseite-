/*
 * Prüfung einer Bestellung auf dem Server. Was der Browser schickt, gilt
 * erst nach dieser Prüfung: Kennung nach denselben Regeln wie im Browser,
 * Plätze nur bis zur Grenze für „Verbund“, alle drei Bestätigungen gesetzt.
 */
import { z } from "zod";
import { kennungPruefen } from "./kennung";

export const bestellungSchema = (plaetzeHoechstens: number) =>
  z.object({
    traeger: z.string().trim().min(2).max(120),
    ansprechperson: z.string().trim().min(2).max(120),
    email: z.email().max(200),
    kennung: z.string().refine((k) => kennungPruefen(k).ok, "Kennung ungültig"),
    strasse: z.string().trim().min(3).max(120),
    plz: z.string().regex(/^[0-9]{5}$/),
    ort: z.string().trim().min(2).max(80),
    plaetze: z.number().int().min(1).max(plaetzeHoechstens),
    weise: z.enum(["monatlich", "jaehrlich"]),
    av: z.literal(true),
    agb: z.literal(true),
    unternehmer: z.literal(true),
    bestelltVon: z.string().trim().min(3).max(160),
  });

export type Bestellung = z.infer<ReturnType<typeof bestellungSchema>>;

/**
 * Was an den Zahlungsdienst geht: nur Angaben zum Träger und zur Zustimmung.
 * Niemals Klientendaten (die gibt es auf der Webseite auch gar nicht).
 * Stripe erlaubt je Wert höchstens 500 Zeichen.
 */
export function stripeMetadaten(b: Bestellung, fassungen: { av: string; agb: string }, zeitpunkt: Date) {
  return {
    traeger: b.traeger,
    kennung: b.kennung,
    ansprechperson: b.ansprechperson,
    bestellt_von: b.bestelltVon,
    plaetze: String(b.plaetze),
    zahlweise: b.weise,
    av_fassung: fassungen.av || "unbekannt",
    agb_fassung: fassungen.agb || "unbekannt",
    zustimmung_zeitpunkt: zeitpunkt.toISOString(),
    unternehmer_bestaetigt: "ja",
  };
}
