import type { APIRoute } from "astro";
import { neuigkeiten } from "../../lib/inhalte";

const x = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export const GET: APIRoute = async ({ site }) => {
  const basis = site ?? new URL("https://hecaso.de");
  const eintraege = (await neuigkeiten())
    .map((n) => {
      const link = new URL(`/neuigkeiten/${n.slug}`, basis).href;
      return `<item><title>${x(n.entry.titel)}</title><link>${link}</link><guid>${link}</guid><pubDate>${new Date(n.entry.datum + "T12:00:00Z").toUTCString()}</pubDate><description>${x(n.entry.kurz)}</description></item>`;
    })
    .join("");
  const xml = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>hecaso Neuigkeiten</title><link>${new URL("/neuigkeiten", basis).href}</link><description>Was sich in hecaso tut.</description><language>de</language>${eintraege}</channel></rss>`;
  return new Response(xml, { headers: { "content-type": "application/rss+xml; charset=utf-8" } });
};
