/*
 * Bewegung der Seite, in zwei einfachen Teilen:
 *
 * 1. [data-zeigen]: blendet ein, sobald der Block ins Bild kommt (einmalig).
 * 2. [data-szene]: schreibt den Scroll-Fortschritt als --p (0…1) an das
 *    Element. Die eigentliche Bewegung rechnet das CSS daraus aus
 *    (bewegung.css). Mit data-schritte="n" kommt zusätzlich data-schritt
 *    (0…n-1) dazu, für Abschnitte, die in Stufen wechseln.
 *       data-szene="stehend":   Abschnitt mit position: sticky. 0 = Abschnitt
 *                               erreicht den oberen Rand, 1 = er verlässt ihn.
 *       data-szene="durchlauf": 0 = Oberkante erreicht den unteren Rand,
 *                               1 = Unterkante verlässt den oberen Rand.
 *
 * Bewusst keine Bibliothek (das Konzept nannte GSAP): Für „Fortschritt als
 * Zahl ans Element schreiben“ reichen diese Zeilen, und die Seite lädt dafür
 * kein zusätzliches Skript. Das Scrollen selbst bleibt unangetastet: kein
 * Abfangen des Mausrads, kein Ersatz-Scrollen.
 *
 * Läuft nur, wenn <html> die Klasse „bewegt“ trägt (gesetzt im Kopf, nicht bei
 * „Bewegung reduzieren“). Ohne sie zeigt das CSS alles im Endzustand.
 */

const wurzel = document.documentElement;

function starten() {
  if (!wurzel.classList.contains("bewegt")) return;

  const zeigen = new IntersectionObserver(
    (eintraege) => {
      for (const e of eintraege) {
        if (e.isIntersecting) {
          e.target.classList.add("sichtbar");
          zeigen.unobserve(e.target);
        }
      }
    },
    { rootMargin: "0px 0px -8% 0px", threshold: 0.12 },
  );
  document.querySelectorAll("[data-zeigen]").forEach((el) => zeigen.observe(el));

  const szenen = [...document.querySelectorAll<HTMLElement>("[data-szene]")];
  if (!szenen.length) return;

  let geplant = false;
  const rechnen = () => {
    geplant = false;
    const vh = window.innerHeight;
    for (const el of szenen) {
      const r = el.getBoundingClientRect();
      // Weit außerhalb: nichts schreiben, damit der Browser nichts neu rechnet.
      if (r.bottom < -vh || r.top > 2 * vh) continue;
      const p =
        el.dataset.szene === "stehend"
          ? Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - vh)))
          : Math.min(1, Math.max(0, (vh - r.top) / (vh + r.height)));
      el.style.setProperty("--p", p.toFixed(4));
      const n = Number(el.dataset.schritte);
      if (n && !el.dataset.fest) {
        const s = String(Math.min(n - 1, Math.floor(p * n)));
        if (el.dataset.schritt !== s) el.dataset.schritt = s;
      }
    }
  };
  const planen = () => {
    if (!geplant) {
      geplant = true;
      requestAnimationFrame(rechnen);
    }
  };
  window.addEventListener("scroll", planen, { passive: true });
  window.addEventListener("resize", planen);
  rechnen();
}

starten();
