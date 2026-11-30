// Ersetzt Träger- und Personennamen in den App-Bildschirmfotos (Demo-Daten) durch neutrale.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const SRC = '/mnt/project-files/webseite/quelle/img', OUT = process.argv[2];
const font = fs.readFileSync('/mnt/project-files/webseite/quelle/nunito.woff2').toString('base64');
const D = { // Desktop-Seitenleiste (gleich in allen drei Bildern)
  pill: { r: [118, 160, 300, 52], t: 'Musterträger e.V.', w: 500, ref: 'DRK Musterverband' },
  name: { r: [156, 1430, 240, 46], t: 'Anna Berger', w: 600, ref: 'Dennis Hofmann' },
  rolle: { r: [156, 1470, 300, 40], t: 'Bereichsleitung', w: 400, ref: 'Bereichsleitung (Testk...' },
  av: { r: [80, 1446, 50, 44], t: 'AB', w: 700, ref: 'DH', center: true },
};
const jobs = {
  'umgesetzt-1-heute-hell.jpg': [D.pill, D.name, D.rolle, D.av],
  'umgesetzt-2-klientenakte-hell.jpg': [D.pill, D.name, D.rolle, D.av, ...[1204, 1434, 1664].map(y => ({ r: [1696, y, 240, 40], t: 'Anna Berger', w: 400, ref: 'Dennis Hofmann' }))],
  'umgesetzt-5-chat-dunkel.jpg': [D.pill, D.name, D.rolle, D.av,
    { r: [1276, 110, 1120, 44], t: '6 Personen: Anna Berger, Miriam Koch, Jana Albrecht, Thomas Keller, Sabine Lorenz, Ben Brandt', w: 400, ref: '6 Personen: Dennis Hofmann, Miriam Koch, Jana Albrecht, Thomas Keller, Sabine Lorenz, Ben Brandt' }],
  'umgesetzt-6-handy-hell.jpg': [{ r: [232, 22, 240, 40], t: 'Musterträger e.V.', w: 400, ref: 'DRK Musterverband', verlauf: true }],
};
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  await p.setContent(`<style>@font-face{font-family:N;src:url(data:font/woff2;base64,${font});font-weight:200 1000}</style><canvas></canvas>`);
  for (const [f, patches] of Object.entries(jobs)) {
    const data = 'data:image/jpeg;base64,' + fs.readFileSync(path.join(SRC, f)).toString('base64');
    const out = await p.evaluate(async ({ data, patches }) => {
      for (const w of [400, 500, 600, 700]) await document.fonts.load(`${w} 20px N`);
      const img = new Image(); img.src = data; await img.decode();
      const c = document.querySelector('canvas'); c.width = img.width; c.height = img.height;
      const g = c.getContext('2d'); g.drawImage(img, 0, 0);
      const log = [];
      for (const pt of patches) {
        const [x, y, w, h] = pt.r;
        const d = g.getImageData(x, y, w, h).data;
        const px = (i, j) => { const k = (j * w + i) * 4; return [d[k], d[k + 1], d[k + 2]]; };
        // Hintergrund = häufigste Farbe am Rand des Bereichs
        const cnt = {}; for (let i = 0; i < w; i++) for (const j of [0, h - 1]) { const q = px(i, j).join(); cnt[q] = (cnt[q] || 0) + 1; }
        const bg = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0][0].split(',').map(Number);
        const dist = (a) => Math.abs(a[0] - bg[0]) + Math.abs(a[1] - bg[1]) + Math.abs(a[2] - bg[2]);
        let x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1, best = bg, bd = 0;
        for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const q = px(i, j), dd = dist(q); if (dd > 90) { x0 = Math.min(x0, i); x1 = Math.max(x1, i); y0 = Math.min(y0, j); y1 = Math.max(y1, j); } if (dd > bd) { bd = dd; best = q; } }
        // Schriftgröße so wählen, dass der alte Text gleich breit wäre
        g.font = `${pt.w} 100px N`; const m = g.measureText(pt.ref);
        const inkW = m.actualBoundingBoxRight + m.actualBoundingBoxLeft;
        const size = 100 * (x1 - x0 + 1) / inkW;
        g.font = `${pt.w} ${size}px N`;
        const mr = g.measureText(pt.ref); const asc = mr.actualBoundingBoxAscent;
        if (!pt.verlauf) { g.fillStyle = `rgb(${bg})`; g.fillRect(x, y, w, h); } else {
        const im2 = g.createImageData(w, h);
        for (let i = 0; i < w; i++) { const a = px(i, 0), z = px(i, h - 1); for (let j = 0; j < h; j++) { const t = j / (h - 1), k = (j * w + i) * 4; for (let ch = 0; ch < 3; ch++) im2.data[k + ch] = a[ch] + (z[ch] - a[ch]) * t; im2.data[k + 3] = 255; } }
        g.putImageData(im2, x, y); }
        g.fillStyle = `rgb(${best})`; g.textBaseline = 'alphabetic';
        const mt = g.measureText(pt.t);
        const tx = pt.center ? x + x0 + (x1 - x0) / 2 - (mt.actualBoundingBoxRight - mt.actualBoundingBoxLeft) / 2 : x + x0 + mr.actualBoundingBoxLeft;
        g.fillText(pt.t, tx, y + y0 + asc);
        log.push({ t: pt.t, size: size.toFixed(1), bg: bg.join(), fg: best.join(), ink: [x0, y0, x1, y1] });
      }
      return { url: c.toDataURL('image/jpeg', 0.9), log };
    }, { data, patches });
    fs.writeFileSync(path.join(OUT, f), Buffer.from(out.url.split(',')[1], 'base64'));
    console.log(f, JSON.stringify(out.log));
  }
  await b.close();
})();
