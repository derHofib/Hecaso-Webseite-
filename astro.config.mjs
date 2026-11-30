// @ts-check
import { defineConfig } from "astro/config";
import node from "@astrojs/node";
import react from "@astrojs/react";
import keystatic from "@keystatic/astro";

/*
 * Redaktionsbereich (Keystatic) nur dort einhängen, wo er sicher ist:
 *  - `astro dev`: lokal, schreibt direkt in die Dateien unter inhalte/.
 *  - Produktion nur mit GitHub-Anmeldung (KEYSTATIC_GITHUB_CLIENT_ID gesetzt).
 *    Dann ist jede Änderung ein Commit im Repo.
 * Ohne diese Weiche würde ein Produktions-Build mit lokalem Speicher jedem
 * Besucher erlauben, Dateien auf dem Server zu überschreiben.
 */
const istDev = process.argv.includes("dev");
const redaktion = istDev || Boolean(process.env.KEYSTATIC_GITHUB_CLIENT_ID);

export default defineConfig({
  site: process.env.SEITEN_ADRESSE ?? "https://hecaso.de",
  output: "static",
  adapter: node({ mode: "standalone" }),
  integrations: redaktion ? [react(), keystatic()] : [],
  // Kein Fremd-Tracking, keine Fremd-Schriften: alles kommt von hier.
  build: { inlineStylesheets: "auto" },
  prefetch: false,
  devToolbar: { enabled: false },
  server: { host: true },
});
