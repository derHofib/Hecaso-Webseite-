// @ts-check
/**
 * Entscheidet beim Bauen, ob und wie der Redaktionsbereich (Keystatic)
 * eingebaut wird. Eigene Datei, damit astro.config.mjs und der Test dieselbe
 * Regel benutzen.
 *
 * Warum (Sicherheitsprüfung 13.12.2026, bestätigt 22.12.2026): astro.config
 * baute Keystatic schon ein, sobald KEYSTATIC_GITHUB_CLIENT_ID gesetzt war.
 * keystatic.config.ts wählte aber lokalen Speicher, wenn
 * PUBLIC_KEYSTATIC_GITHUB_REPO fehlte. Keystatic hat im lokalen Modus keine
 * Produktionssperre: jeder Besucher hätte unter /keystatic Dateien auf dem
 * Server überschreiben können. Jetzt gilt: in Produktion beide Werte oder
 * gar kein Redaktionsbereich, und ein halb eingerichteter Bau bricht ab,
 * statt still unsicher zu werden.
 *
 * @param {{ istDev: boolean, env: Record<string, string | undefined> }} e
 * @returns {"lokal" | "github" | "aus"}
 */
export function redaktionsModus({ istDev, env }) {
  const clientId = (env.KEYSTATIC_GITHUB_CLIENT_ID ?? "").trim();
  const repo = (env.PUBLIC_KEYSTATIC_GITHUB_REPO ?? "").trim();
  if (istDev) return repo ? "github" : "lokal";
  if (!clientId) return "aus";
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) {
    throw new Error(
      "KEYSTATIC_GITHUB_CLIENT_ID ist gesetzt, PUBLIC_KEYSTATIC_GITHUB_REPO aber nicht (oder nicht als besitzer/repo). " +
        "Ohne Repo liefe der Redaktionsbereich mit lokalem Speicher, und jeder Besucher könnte Dateien auf dem Server ändern. " +
        "Entweder beide Werte setzen oder beide weglassen (siehe README, „Redaktionsbereich einrichten“)."
    );
  }
  return "github";
}
