import type { APIRoute } from "astro";
import { kennungPruefen } from "../../lib/kennung";

export const prerender = false;

/*
 * Prüft, ob eine Träger-Kennung frei ist.
 *
 * PLATZHALTER: Heute prüft das nur Form und reservierte Namen. Ob eine
 * Kennung in hecaso schon vergeben ist, weiß erst die neue
 * Bereitstellungs-Schnittstelle in hecaso (Konzept Abschnitt 13). Bis dahin
 * antwortet der Server mit „vorlaeufig: true“.
 */
export const GET: APIRoute = ({ url }) => {
  const e = kennungPruefen(url.searchParams.get("k") ?? "");
  const body = e.ok ? { frei: true, kennung: e.kennung, vorlaeufig: true } : { frei: false, hinweis: e.hinweis };
  return new Response(JSON.stringify(body), {
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
};
