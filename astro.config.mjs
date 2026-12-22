// @ts-check
import { defineConfig } from "astro/config";
import node from "@astrojs/node";
import react from "@astrojs/react";
import keystatic from "@keystatic/astro";
import { existsSync, readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { redaktionsModus } from "./src/lib/redaktion.mjs";

/*
 * Redaktionsbereich (Keystatic) nur dort einhängen, wo er sicher ist:
 *  - `astro dev`: lokal, schreibt direkt in die Dateien unter inhalte/.
 *  - Produktion nur mit GitHub-Anmeldung: KEYSTATIC_GITHUB_CLIENT_ID UND
 *    PUBLIC_KEYSTATIC_GITHUB_REPO gesetzt, sonst bricht der Bau ab
 *    (src/lib/redaktion.mjs). Dann ist jede Änderung ein Commit im Repo.
 * Ohne diese Weiche würde ein Produktions-Build mit lokalem Speicher jedem
 * Besucher erlauben, Dateien auf dem Server zu überschreiben.
 */
const istDev = process.argv.includes("dev");
// Dieselben Werte, die keystatic.config.ts über import.meta.env sieht: .env
// UND Umgebung. Vorher las diese Datei nur die Umgebung, keystatic.config
// auch .env -- zwei Sichten auf dieselbe Frage (src/lib/redaktion.mjs).
const ausDatei = existsSync(".env") ? parseEnv(readFileSync(".env", "utf8")) : {};
const umgebung = { ...ausDatei, ...process.env };
const redaktion = redaktionsModus({ istDev, env: umgebung }) !== "aus";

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
