# hecaso.de – Webseite

Produktseite für hecaso, die Fallverwaltung für Betreutes Wohnen. Getrennt von
der App (eigenes Repo), weil Seite und App unterschiedlich oft und von
unterschiedlichen Leuten geändert werden.

- **Astro**: Die Seiten werden beim Bauen zu fertigem HTML. JavaScript kommt nur
  dazu, wo es gebraucht wird (Bewegung, Preis-Regler, Buchung).
- **Keystatic** als Redaktionsbereich unter `/keystatic`: Neuigkeiten, häufige
  Fragen, Preise und Rechtstexte. Alles liegt als Datei unter `inhalte/` im Repo,
  jede Änderung ist ein Commit.
- **Kleiner Server-Teil** (Node): Kennung prüfen, Bestellung prüfen und zur
  Bezahlseite schicken, Meldungen von Stripe empfangen. Keine Datenbank.
- **Keine Cookies, kein Tracking, nichts von fremden Servern** (Schrift wird
  selbst ausgeliefert). Deshalb braucht die Seite keinen Cookie-Banner.

Konzept und Bildentwürfe: Projektordner `webseite/konzept-webseite.md`.

## Befehle

```bash
pnpm install                 # Node >= 22
pnpm dev                     # http://localhost:4321, Redaktionsbereich unter /keystatic
pnpm build && pnpm preview   # gebaute Seite wie in Produktion

pnpm check                   # Typen
pnpm test                    # Regeln (Kennung, Preis, Bestellung) + Stripe-Signatur mit Gegenprobe
pnpm pruefen:kontrast        # Kontrastmatrix hell/dunkel aus src/styles/tokens.css
pnpm pruefen:buchung         # im Browser: Buchungsstrecke durchklicken, mit Gegenproben (Server muss laufen)
pnpm pruefen:ueberlauf       # im Browser: kein waagrechter Überlauf (Server muss laufen)
pnpm fotos                   # Bildschirmfotos hell/dunkel, Rechner/Handy (Server muss laufen)
```

Die GitHub-Prüfung (`.github/workflows/pruefen.yml`) führt alles außer den
Fotos bei jedem Pull Request aus.

## Aufbau

```
inhalte/                 Inhalte aus dem Redaktionsbereich (Markdoc/YAML)
keystatic.config.ts      Was im Redaktionsbereich bearbeitet werden kann
src/pages/               Seiten; api/ ist der Server-Teil
src/components/start/    Abschnitte der Startseite
src/styles/tokens.css    Alle Farben, Abstände, Rundungen (hell und dunkel)
src/scripts/bewegung.ts  Scroll-Fortschritt und Einblenden
src/lib/                 Regeln für Kennung, Preis, Bestellung, Stripe
scripts/                 Prüfskripte und Fotos
werkzeuge/               Hilfen, die nicht zur Seite gehören (siehe unten)
```

## Bewegung

Ruhig und nur über `opacity` und `transform`, langsam ausrollend, kein Federn.
Das Scrollen selbst bleibt unangetastet.

- **Start:** Überschrift steigt zeilenweise auf, der Rechner richtet sich auf,
  das Handy gleitet herein, zuletzt die zwei Hinweiskarten. Zeitgesteuert, damit
  auch ohne Scrollen die fertige Bühne steht.
- **Kennen Sie das?** Verstreute Zettel fliegen beim Scrollen zusammen und werden
  zur Klientenakte (`position: sticky` in einem hohen Abschnitt).
- **Rundgang:** Ein Gerät bleibt stehen, Bild und Text wechseln (Heute → Akte →
  Kassenbuch → Formulare → Nachrichten). Beim Kassenbuch zeichnet sich die
  Unterschrift, dann rastet „unveränderlich“ ein. Bei Nachrichten wird der Grund
  dunkel.
- **Datenschutz:** Der Seitengrund dunkelt ab, die sechs Punkte leuchten nacheinander auf.
- **Trägerfarbe:** Die Mini-Oberfläche färbt sich beim Scrollen um (Grün, Blau,
  Gelb, hell und dunkel); ein Klick auf eine Farbe hält sie fest.
- **Preise:** Platz-Regler, Beträge rollen kurz, der Umschalter gleitet.

`src/scripts/bewegung.ts` schreibt nur den Scroll-Fortschritt als `--p` ans
Element; die Bewegung selbst rechnet das CSS. Das Konzept nannte dafür GSAP; für
diese Aufgabe reichen rund 60 Zeilen ohne Bibliothek.

Bei „Bewegung reduzieren“ oder ohne JavaScript bekommt `<html>` die Klasse
`bewegt` nicht: Dann steht alles im Endzustand, der Rundgang wird zu fünf
normalen Bild-Text-Blöcken. Die Überlaufprüfung misst beide Fälle.

## Redaktionsbereich einrichten

**Lokal** läuft er ohne Einrichtung: `pnpm dev`, dann `/keystatic`. Änderungen
landen direkt in `inhalte/`.

**In Produktion** nur mit GitHub-Anmeldung, dann ist jede Änderung ein Commit:

1. `.env` mit `PUBLIC_KEYSTATIC_GITHUB_REPO=derHofib/Hecaso-Webseite-` anlegen,
   `pnpm dev` starten und `/keystatic` öffnen. Keystatic führt durch das Anlegen
   einer GitHub-App und schreibt die übrigen `KEYSTATIC_*`-Werte in `.env`.
2. Diese Werte auf dem Server in die Umgebung des Containers übernehmen und neu bauen.
3. Danach: `hecaso.de/keystatic` → mit GitHub anmelden → bearbeiten → speichern.

Ohne `KEYSTATIC_GITHUB_CLIENT_ID` wird der Redaktionsbereich in Produktion gar
nicht erst eingebaut (`astro.config.mjs`). Sonst könnte ein Produktions-Build mit
lokalem Speicher Dateien auf dem Server überschreiben lassen.

Eine gespeicherte Änderung ist ein Commit auf `main`. Sichtbar wird sie mit dem
nächsten Bauen der Seite (auf dem Server neu bauen, später automatisch).

## Buchung und Zahlung

Vier Schritte (`/buchen`): Träger → Verträge → Zahlung → Willkommen. Kein
Kundenkonto auf der Webseite, keine Datenbank: Bestellung, Vertragsfassung und
Zustimmungszeitpunkt reisen als Metadaten mit der Stripe-Bezahlsitzung. An Stripe
gehen nur Angaben zum Träger, niemals Klientendaten.

Heute ist das eine **Vorschau**: Die Seite sagt das oben deutlich, und der Server
antwortet mit `{ vorschau: true }`. Echt gebucht wird erst, wenn **alles** davon stimmt:

- `STRIPE_SECRET_KEY`, `STRIPE_PREIS_MONATLICH`, `STRIPE_PREIS_JAEHRLICH` gesetzt
- `BUCHUNG_FREIGESCHALTET=ja`
- Preis im Redaktionsbereich gepflegt
- AV-Vertrag und Nutzungsbedingungen dort nicht mehr als „Platzhalter“ markiert

Stripe-Meldungen kommen an `POST /api/stripe-meldung` und werden zuerst an der
Signatur geprüft. „Bezahlt“ wird heute nur protokolliert. Das Anlegen des Trägers
in hecaso (`/service/bereitstellung`, Konzept Abschnitt 13) ist ein eigener
Schritt im App-Repo.

Die Kennungsprüfung (`/api/kennung`) prüft heute nur Form und reservierte Namen.
Ob eine Kennung in hecaso schon vergeben ist, kann erst die Bereitstellungs-
Schnittstelle beantworten.

## Platzhalter (bewusst sichtbar)

Alles, was noch nicht feststeht, ist gestrichelt umrandet:

| Was | Wo pflegen |
|---|---|
| Preis je Platz, Rabatt jährlich | Redaktionsbereich → Preise |
| Impressum, Datenschutzerklärung, AV-Vertrag, Nutzungsbedingungen | Redaktionsbereich → Rechtliches (Haken „Noch Platzhalter“ entfernen) |
| Antworten „Wo liegen unsere Daten?“, „Monatlich kündigen?“ | Redaktionsbereich → Häufige Fragen (leere Antworten werden nicht angezeigt) |
| Serverstandort, Auftragsverarbeitung, Zertifizierung | `src/components/start/Datenschutz.astro` |
| Kontaktadresse `kontakt@hecaso.de` | `src/lib/kontakt.ts` (`KONTAKT_BESTAETIGT`) |

## App-Bildschirmfotos

Die Bilder in `src/assets/app/` sind echte Bildschirmfotos aus dem Stil „Modern“
mit Beispieldaten. Der Demo-Träger hieß dort „DRK Musterverband“ und die
angemeldete Person trug einen echten Namen; beides ist mit
`werkzeuge/bildschirmfotos-neutralisieren.cjs` durch „Musterträger e.V.“ und
„Anna Berger“ ersetzt (gleiche Schrift, Größe und Farbe). Besser ist auf Dauer,
die Fotos mit einem neutralen Demo-Träger neu aufzunehmen.

## Betrieb

`Dockerfile` baut einen kleinen Node-Container (Port 4321). Auf dem Server neben
hecaso laufen lassen; Caddy leitet `hecaso.de` und `www` dorthin, `app.hecaso.de`
bleibt unverändert. Umgebung siehe `.env.example`.
