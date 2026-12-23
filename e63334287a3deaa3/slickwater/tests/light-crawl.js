/*
 * Does the light move without ticking? Lets the day run at its real speed in one street and compares every frame with the one before.
 *   node tests/light-crawl.js "ev" 18      (a place of light-shot.js by x,y,z,yaw,pitch or these names, and an hour)
 * The wind is held still, or the leaves would drown the light. Prints the mean and the worst change of a pixel between two frames a tenth of a second apart (0 to 255). A shadow that ticks shows as a
 * worst frame far above the others. Exits with 1 when one frame changes more than four times the usual, or errors.
 */
const { chromium } = require('playwright'); const P = { ev: [1400, 1.7, 3314, 90, 4], vill: [-549, 1.7, 3164, -129, 4], dumbo: [2531, 1.7, 5451, 151, 4] };
(async () => {
  const w = process.argv[2] || 'ev'; if (!P[w] && !(w.split(',').length === 5 && w.split(',').every(n => n.trim() && isFinite(n)))) { console.log('no such place: ' + w + ' (' + Object.keys(P).join(', ') + ' or x,y,z,yaw,pitch)'); process.exit(1); }
  const a = P[process.argv[2] || 'ev'] || process.argv[2].split(',').map(Number), h = +(process.argv[3] || 18), b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 400, height: 225 } }), errs = []; p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 500)); });
  await p.goto(`http://127.0.0.1:${process.env.PORT || 8971}/e63334287a3deaa3/slickwater/tests/fly.html?test=1&q=${process.env.Q || 'medium'}&reach=160&h=${h}&x=${a[0]}&y=${a[1]}&z=${a[2]}&yaw=${a[3]}&pitch=${a[4]}`);
  await p.waitForFunction(() => window.__ready, null, { timeout: 90000 });
  const r = await p.evaluate(n => new Promise(res => {
    RP.CityLight.now = false; Object.defineProperty(RP.windU, 'value', { get: () => 0, set: () => {} }); const c = document.getElementById('view'), x = Object.assign(document.createElement('canvas'), { width: 400, height: 225 }).getContext('2d', { willReadFrequently: true }); let last = null, out = [], big = [], d0 = RP.R.draw; const P = RP.R.post; if (P) { P.fin.fragmentShader = P.fin.fragmentShader.replace('t += g *', 't += 0.0 * g *'); P.fin.needsUpdate = true; }   // (without the film grain)
    (function f() { RP.Clock.h += 0.1 / 120; requestAnimationFrame(() => { x.drawImage(c, 0, 0, 400, 225); const d = x.getImageData(0, 0, 400, 225).data; if (last && out.length < n) { let s = 0, m = 0; for (let i = 0; i < d.length; i += 4) { const v = Math.abs(d[i + 1] - last[i + 1]); s += v; if (v > m) m = v; } out.push(s / (d.length / 4)); big.push(m); } last = d; if (out.length < n) f(); else res({ out, big, passes: RP.CityLight.passes }); }); })();
  }), 130);
  const o = r.out.slice(10), s = [...o].sort((a, b) => a - b), med = s[s.length >> 1]; console.log(process.argv[2], h + 'h', 'mean change: usual', med.toFixed(3), 'worst', s[s.length - 1].toFixed(3), '| worst pixel: usual', [...r.big].sort((a, b) => a - b)[r.big.length >> 1], 'worst', Math.max(...r.big.slice(10)), '| shadow pictures drawn', r.passes);
  if (process.env.V) console.log(r.out.map(v => v.toFixed(2)).join(' '));
  if (errs.length) console.log([...new Set(errs)].join('\n')); await b.close(); process.exit(errs.length || s[s.length - 1] > Math.max(0.25, med * 4) ? 1 : 0);
})();
