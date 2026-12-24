// Wet Paint: how long a hand with a brush takes to make a copy that passes, and how good it gets. Six painters who drag (tests/painters.js has the ones who
// tap), sending the easel real pointer events: careless (fast, shaky, past the edges, now and then the wrong pot), average, careful (keeps clear of the edges,
// changes brush, fills every shape), child (average, but goes on
// until everything is filled), fast scribble (to and fro over the shaded shapes, far past their edges, until everything is filled) and scribble (each pot all over the paper, never looking). Not a pass-or-fail test: it prints a table.
//   python3 -m http.server 8123 (repo root), then NODE_PATH=$(npm root -g) node e63334287a3deaa3/wet-paint/tests/hands.js [level 1 to 4] [pictures]
//   BASE=another server plays an older version. Seconds are worked out from how far and how fast each hand moves, not from the clock.
const { chromium } = require('playwright'), BASE = process.env.BASE || 'http://localhost:8123', LV = +process.argv[2] || 3, N = +process.argv[3] || 12;
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 1280, height: 800 } }); p.on('pageerror', e => console.log('ERR', e.message));
  await p.addInitScript(() => { delete Element.prototype.requestPointerLock; window.requestAnimationFrame = () => 0; }); await p.goto(BASE + '/e63334287a3deaa3/wet-paint/'); await p.waitForFunction(() => window.WP && WP.museum, null, { polling: 100, timeout: 45000 });
  const r = await p.evaluate(async ({ LV, N }) => {
    AutoRes.off(); const J = WP.museum.job, E = WP.easel, ids = J.fit.map(q => q.id).filter((q, i, a) => i % Math.max(1, Math.floor(a.length / N)) === 0).slice(0, N), out = {}, el = document.getElementById('ePaint'), pots = E.pots ? E.pots(LV - 1) : 6; let sd = 1;
    const rnd = () => { sd = sd + 0x6D2B79F5 | 0; let t = Math.imul(sd ^ sd >>> 15, 1 | sd); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }, bell = () => (rnd() + rnd() + rnd() - 1.5) * 1.2;
    await Promise.all(ids.map(k => new Promise(r => { if (WP.ART.loaded(k)) r(); else { WP.ART.when(k, r); setTimeout(r, 15000); } })));
    const HANDS = { careless: { v: 800, shake: 9, over: 22, slip: 0.12, lift: 0.18, pot: 0.8 }, average: { v: 480, shake: 5, over: 9, slip: 0.04, lift: 0.25, pot: 1.1 }, careful: { v: 320, shake: 2, over: -1, slip: 0, lift: 0.3, pot: 1.4, all: true }, child: { v: 480, shake: 5, over: 9, slip: 0.04, lift: 0.25, pot: 1.1, on: true }, 'fast scribble': { v: 900, shake: 14, over: 40, slip: 0, lift: 0.18, pot: 0.6, on: true }, scribble: { v: 900, shake: 16, over: 0, slip: 0, lift: 0.18, pot: 0.6, blind: true } };
    J.list(); J.start(); E.shut();
    for (const kind in HANDS) {
      const h = HANDS[kind], R = out[kind] = { passed: 0, seconds: [], like: 0, holds: 0, wrong: 0 };
      for (const id of ids) {
        const c = E.copy(id, pots); let t = 0, first = 0, size = 0, lost = false; E.open([c], { level: LV - 1 }); const box = el.getBoundingClientRect(), sizes = document.querySelectorAll('#eSizes button');
        const ev = (n, x, y) => el.dispatchEvent(new PointerEvent(n, { bubbles: true, cancelable: true, pointerId: 7, button: n === 'pointermove' ? -1 : 0, clientX: box.left + x / c.W * box.width, clientY: box.top + y / c.H * box.height }));
        const line = pts => { let x = pts[0][0], y = pts[0][1]; ev('pointerdown', x, y); for (const q of pts.slice(1)) { const d = Math.hypot(q[0] - x, q[1] - y), n = Math.max(1, Math.ceil(d / (h.v * 0.016))), x0 = x, y0 = y; for (let i = 1; i <= n; i++) { x = x0 + (q[0] - x0) * i / n; y = y0 + (q[1] - y0) * i / n; ev('pointermove', x + bell() * h.shake, y + bell() * h.shake); } t += d / h.v; } ev('pointerup', x, y); t += h.lift; if (!first && c.like >= 0.7) first = t; };
        const R0 = [340 * 0.085, 340 * 0.045, 340 * 0.022], stop = () => t > 150 || (first && !h.all && !h.on);
        if (h.blind) for (let k = 0; k < c.cols.length && !stop(); k++) { E.choose(k); t += h.pot; for (let y = 24; y < c.H && !stop(); y += 50) line([[10, y], [c.W - 10, y + 12]]); }
        else for (let go = 0; go < 3 && !stop(); go++) {
          if (go) { sizes[1].click(); size = 1; t += 0.8; }
          const L = c.shapes.map((s, i) => ({ s, i })).filter(q => { let n = 0; for (let i = 0; i < c.shape.length; i++) if (c.shape[i] === q.i && !(c.paint[i] && c.fits[c.paint[i] - 1][q.s.k] > 0.99)) n++; return n > (go ? q.s.n * 0.2 : 0); }).sort((a, b) => b.s.n - a.s.n); if (!h.all && !h.on) L.splice(10);
          L.sort((a, b) => a.s.k - b.s.k || b.s.n - a.s.n); let pot = -1; for (const q of L) {
            if (stop()) break; const ink = rnd() < h.slip ? Math.floor(rnd() * c.cols.length) : q.s.k; if (ink !== pot) { E.choose(ink); pot = ink; t += h.pot; } let x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1; for (let i = 0; i < c.shape.length; i++) if (c.shape[i] === q.i) { const x = i % c.sw, y = (i - x) / c.sw; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
            if (h.all) { const w = Math.min(x1 - x0, y1 - y0) * 3, z = w > 110 ? 0 : w > 45 ? 1 : 2; if (z !== size) { size = z; sizes[z].click(); t += 0.6; } } const rr = R0[size], bare = y => { for (let x = x0; x <= x1; x++) { const i = y * c.sw + x; if (c.shape[i] === q.i && !(c.paint[i] && c.fits[c.paint[i] - 1][q.s.k] > 0.99)) return true; } return false; };
            for (let y = Math.min(y1, y0 + (h.all ? rr * 0.75 : rr * 0.5) / 3); y <= y1 + 0.5 && !stop(); y += rr * 1.5 / 3) { const row = Math.min(y1, Math.round(y)); if (!bare(row)) continue; let a = -1; for (let x = x0; x <= x1 + 1; x++) { const inn = x <= x1 && c.shape[row * c.sw + x] === q.i; if (inn && a < 0) a = x; if (!inn && a >= 0) { const l = a * 3, r = x * 3, o = h.over < 0 ? -Math.min(rr * 0.8, (r - l) * 0.45) : h.over; if (r - l > 9) line([[l - o, row * 3 + 1], [r + o + 10, row * 3 + 1]]); a = -1; } } }
          }
        }
        E.rate(c); if (first) { R.passed++; R.seconds.push(first); } R.like += c.like / ids.length; R.holds += (first ? c.holds : 0) / ids.length; if (c.flaw) R.wrong++; E.shut();
      }
      const s = R.seconds.sort((a, b) => a - b); out[kind] = { passed: R.passed + '/' + ids.length, 'seconds to pass': s.length ? +s[s.length >> 1].toFixed(1) : null, 'likeness': Math.round(R.like * 100) + '%', 'holds': Math.round(R.holds) + ' s', 'something wrong': R.wrong };
    }
    return { pots, out };
  }, { LV, N });
  console.log('level ' + LV + ', up to ' + r.pots + ' pots'); console.table(r.out); await b.close();
})();
