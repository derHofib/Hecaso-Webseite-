/*
 * Liest die Inhalte aus dem Redaktionsbereich (Dateien unter inhalte/) beim
 * Bauen der Seite. Die Seiten selbst sind fertiges HTML; eine Änderung im
 * Redaktionsbereich wird mit dem nächsten Bauen sichtbar.
 */
import { createReader } from "@keystatic/core/reader";
import Markdoc, { type Node as MarkdocNode } from "@markdoc/markdoc";
import keystaticConfig from "../../keystatic.config";

const leser = createReader(process.cwd(), keystaticConfig);

export async function markdocZuHtml(inhalt: () => Promise<{ node: MarkdocNode }>): Promise<string> {
  const { node } = await inhalt();
  return Markdoc.renderers.html(Markdoc.transform(node));
}

export async function neuigkeiten() {
  const alle = await leser.collections.neuigkeiten.all();
  return alle
    .filter((n) => !n.entry.entwurf)
    .sort((a, b) => (a.entry.datum < b.entry.datum ? 1 : -1));
}

export async function neuigkeit(slug: string) {
  return leser.collections.neuigkeiten.read(slug);
}

export async function preise() {
  const p = await leser.singletons.preise.read();
  return {
    preisJePlatzMonatlich: p?.preisJePlatzMonatlich ?? null,
    rabattJaehrlichProzent: p?.rabattJaehrlichProzent ?? null,
    plaetzeHoechstens: p?.plaetzeHoechstens ?? 100,
    hinweis: p?.hinweis ?? "",
  };
}

/** Nur Fragen mit Antwort erscheinen auf der Seite: keine leeren Klappen. */
export async function fragen() {
  const f = await leser.singletons.fragen.read();
  return (f?.liste ?? []).filter((x) => x.antwort.trim() !== "");
}

export type RechtstextName = "impressum" | "datenschutz" | "avVertrag" | "nutzungsbedingungen";
export async function rechtstext(name: RechtstextName) {
  const t = await leser.singletons[name].readOrThrow();
  return { titel: t.titel, platzhalter: t.platzhalter, fassung: t.fassung, html: await markdocZuHtml(t.inhalt) };
}

export const artLabel: Record<string, string> = {
  neu: "Neu in hecaso",
  verbessert: "Verbessert",
  alltag: "Aus dem Alltag",
  hinweis: "Hinweis",
};

export const datumLang = (iso: string) =>
  new Date(iso + "T12:00:00").toLocaleDateString("de-DE", { day: "numeric", month: "long", year: "numeric" });
