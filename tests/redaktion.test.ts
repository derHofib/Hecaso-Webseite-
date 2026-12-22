import { test } from "node:test";
import assert from "node:assert/strict";
import { redaktionsModus } from "../src/lib/redaktion.mjs";

test("Produktion: ohne GitHub-Anmeldung kein Redaktionsbereich", () => {
  assert.equal(redaktionsModus({ istDev: false, env: {} }), "aus");
  // Das Repo allein (wie in .env.example) baut nichts ein.
  assert.equal(redaktionsModus({ istDev: false, env: { PUBLIC_KEYSTATIC_GITHUB_REPO: "derHofib/Hecaso-Webseite-" } }), "aus");
});

test("Produktion: Anmeldung ohne Repo bricht den Bau ab (sonst lokaler Speicher)", () => {
  assert.throws(() => redaktionsModus({ istDev: false, env: { KEYSTATIC_GITHUB_CLIENT_ID: "Iv1.abc" } }), /PUBLIC_KEYSTATIC_GITHUB_REPO/);
  assert.throws(() => redaktionsModus({ istDev: false, env: { KEYSTATIC_GITHUB_CLIENT_ID: "Iv1.abc", PUBLIC_KEYSTATIC_GITHUB_REPO: "  " } }));
  assert.throws(() => redaktionsModus({ istDev: false, env: { KEYSTATIC_GITHUB_CLIENT_ID: "Iv1.abc", PUBLIC_KEYSTATIC_GITHUB_REPO: "nur-ein-name" } }));
});

test("Produktion: beide Werte -> GitHub", () => {
  assert.equal(
    redaktionsModus({ istDev: false, env: { KEYSTATIC_GITHUB_CLIENT_ID: "Iv1.abc", PUBLIC_KEYSTATIC_GITHUB_REPO: "derHofib/Hecaso-Webseite-" } }),
    "github"
  );
});

test("Entwicklung: lokal ohne Repo, GitHub mit Repo", () => {
  assert.equal(redaktionsModus({ istDev: true, env: {} }), "lokal");
  assert.equal(redaktionsModus({ istDev: true, env: { PUBLIC_KEYSTATIC_GITHUB_REPO: "derHofib/Hecaso-Webseite-" } }), "github");
});
