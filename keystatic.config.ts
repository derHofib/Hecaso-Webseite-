import { config, collection, singleton, fields } from "@keystatic/core";

/*
 * Redaktionsbereich unter /keystatic. Alles, was hier gepflegt wird, liegt als
 * Datei unter inhalte/ im Repo: Jede Änderung ist nachvollziehbar und lässt
 * sich zurücknehmen, eine eigene Datenbank gibt es nicht.
 *
 * Speicher: lokal beim Entwickeln, GitHub in Produktion (siehe README,
 * „Redaktionsbereich einrichten“).
 */
// Lokaler Speicher hier ist nur sicher, weil astro.config.mjs den
// Redaktionsbereich im Produktionsbau ohne dieses Repo gar nicht einbaut
// (src/lib/redaktion.mjs). Kein Abbruch an dieser Stelle: die Datei wird
// auch von src/lib/inhalte.ts zum Lesen der Inhalte geladen.
const repo = import.meta.env.PUBLIC_KEYSTATIC_GITHUB_REPO as `${string}/${string}` | undefined;

const platzhalterSchalter = fields.checkbox({
  label: "Noch Platzhalter",
  description: "Solange angehakt, steht über dem Text ein deutlicher Hinweis, dass er noch nicht gilt. Erst abhaken, wenn der Text geprüft ist.",
  defaultValue: true,
});

const rechtstext = (label: string, pfad: string) =>
  singleton({
    label,
    path: `inhalte/rechtliches/${pfad}`,
    format: { contentField: "inhalt" },
    schema: {
      titel: fields.text({ label: "Überschrift", validation: { isRequired: true } }),
      platzhalter: platzhalterSchalter,
      fassung: fields.text({ label: "Fassung", description: "z. B. „1.0 vom 01.02.2027“. Wird bei der Buchung mit gespeichert." }),
      inhalt: fields.markdoc({ label: "Text" }),
    },
  });

export default config({
  storage: repo ? { kind: "github", repo } : { kind: "local" },
  ui: {
    brand: { name: "hecaso Webseite" },
    navigation: {
      Beiträge: ["neuigkeiten"],
      Seite: ["preise", "fragen"],
      Rechtliches: ["impressum", "datenschutz", "avVertrag", "nutzungsbedingungen"],
    },
  },
  collections: {
    neuigkeiten: collection({
      label: "Neuigkeiten",
      slugField: "titel",
      path: "inhalte/neuigkeiten/*",
      format: { contentField: "inhalt" },
      entryLayout: "content",
      columns: ["titel", "datum"],
      schema: {
        titel: fields.slug({ name: { label: "Titel", validation: { isRequired: true } } }),
        datum: fields.date({ label: "Datum", validation: { isRequired: true }, defaultValue: { kind: "today" } }),
        kurz: fields.text({ label: "Kurzfassung", description: "Ein bis zwei Sätze für die Übersicht.", multiline: true, validation: { isRequired: true, length: { max: 280 } } }),
        art: fields.select({
          label: "Art",
          options: [
            { label: "Neu in hecaso", value: "neu" },
            { label: "Verbessert", value: "verbessert" },
            { label: "Aus dem Alltag", value: "alltag" },
            { label: "Hinweis", value: "hinweis" },
          ],
          defaultValue: "neu",
        }),
        entwurf: fields.checkbox({ label: "Entwurf", description: "Entwürfe erscheinen nicht auf der Webseite.", defaultValue: false }),
        inhalt: fields.markdoc({ label: "Text" }),
      },
    }),
  },
  singletons: {
    preise: singleton({
      label: "Preise",
      path: "inhalte/seite/preise",
      format: "yaml",
      schema: {
        preisJePlatzMonatlich: fields.number({
          label: "Preis je Platz und Monat (€, netto)",
          description: "Leer lassen, solange der Preis nicht feststeht. Die Seite zeigt dann „Preis folgt“.",
          step: 0.01,
          validation: { min: 0 },
        }),
        rabattJaehrlichProzent: fields.integer({ label: "Rabatt jährlich (%)", validation: { min: 0, max: 50 } }),
        plaetzeHoechstens: fields.integer({
          label: "Online buchbar bis … Plätze",
          description: "Darüber verweist die Seite auf „Verbund“ (Anfrage).",
          defaultValue: 100,
          validation: { min: 5, max: 1000, isRequired: true },
        }),
        hinweis: fields.text({ label: "Hinweis unter den Preisen", multiline: true }),
      },
    }),
    fragen: singleton({
      label: "Häufige Fragen",
      path: "inhalte/seite/fragen",
      format: "yaml",
      schema: {
        liste: fields.array(
          fields.object({
            frage: fields.text({ label: "Frage", validation: { isRequired: true } }),
            antwort: fields.text({ label: "Antwort", multiline: true, description: "Leer lassen, solange die Antwort noch nicht feststeht. Die Frage wird dann nicht angezeigt." }),
          }),
          { label: "Fragen", itemLabel: (p) => p.fields.frage.value || "Neue Frage" },
        ),
      },
    }),
    impressum: rechtstext("Impressum", "impressum"),
    datenschutz: rechtstext("Datenschutzerklärung", "datenschutz"),
    avVertrag: rechtstext("Vertrag zur Auftragsverarbeitung", "av-vertrag"),
    nutzungsbedingungen: rechtstext("Nutzungsbedingungen", "nutzungsbedingungen"),
  },
});
