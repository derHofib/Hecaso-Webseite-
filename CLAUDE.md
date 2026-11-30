# hecaso.de – Leitfaden für die Arbeit an der Webseite

Produktseite für hecaso (App-Repo: `derHofib/DRK`). Befehle und Aufbau stehen
im README. Hier stehen die Regeln, deren Bruch teuer wird.

## Regeln

1. **Keine Cookies, kein Tracking, nichts von fremden Servern.** Keine Google
   Fonts, keine eingebetteten Videos, keine Analyse-Skripte. Die Seite wirbt mit
   Datenschutz; ein Cookie-Banner wäre ein Widerspruch. Stripe wird erst beim
   Klick „Weiter zur Zahlung“ aufgerufen, als Weiterleitung.
2. **Keine erfundenen Zahlen, Preise, Logos oder Kundenzitate.** Was nicht
   feststeht, ist als Platzhalter sichtbar (`.platzh`, `.platzhalter-hinweis`).
   DRK wird nicht genannt, solange es nicht ausdrücklich erlaubt ist – auch nicht
   in Bildschirmfotos.
3. **Farben, Abstände, Rundungen nur über `src/styles/tokens.css`**, jede Farbe
   als `light-dark(hell, dunkel)` in Hex. `pnpm pruefen:kontrast` misst jedes Paar
   in beiden Modi; ein neues Paar Schrift/Fläche gehört dort in die Liste.
   Ausnahme: die Beispiel-Trägerfarben in `start.css` (`--m-*`), die sind Inhalt
   und werden trotzdem mitgemessen.
4. **Bewegung nur über `opacity` und `transform`**, nur unter `html.bewegt`.
   Ohne diese Klasse (kein JavaScript, „Bewegung reduzieren“) muss jede Seite im
   Endzustand vollständig lesbar sein. Kein Scroll-Kapern.
5. **An Stripe gehen nur Angaben zum Träger**, niemals Klientendaten. Echte
   Buchung nur, wenn alle Bedingungen in `src/pages/api/buchung.ts` erfüllt sind.
   Stripe-Meldungen nie ohne Signaturprüfung verarbeiten.
6. **Redaktionsbereich in Produktion nur mit GitHub-Anmeldung** (siehe
   `astro.config.mjs`). Nie mit lokalem Speicher in Produktion bauen.
7. **Niemals `.env` committen.**

## Prüfen statt behaupten

- Layout wird gemessen: `pnpm pruefen:ueberlauf` (scrollWidth − clientWidth in
  drei Breiten, hell/dunkel, mit und ohne Bewegung). Kontrast wird gerechnet.
- Prüfskripte brechen ab, wenn sie weniger messen als erwartet.
- Zu jedem Sicherheitstest gehört eine Gegenprobe (siehe `tests/stripe-meldung.test.ts`).
- Bildschirmfotos für Dennis: `pnpm fotos` (hell/dunkel, Rechner/Handy).

## Konventionen

Wie im App-Repo: Bezeichner, Kommentare und Texte **deutsch**, Umlaute in
Bezeichnern umschrieben. Kommentare erklären das **Warum**. Sie-Form, Gendern
mit Doppelpunkt (Klient:innen), keine Superlative. Symbole nur aus
`lucide-static` über `components/Icon.astro`.

Commit-Nachrichten nennen das Warum und was tatsächlich geprüft wurde (mit Zahlen).
