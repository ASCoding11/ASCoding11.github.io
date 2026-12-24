/*
 * The street-floor windows of the hand-made buildings, exactly as their files lay them: every wall landmarks.js builds passes K.wall, and this writes down those that
 * stand on the ground and have panes a shop could use. panes.py hangs shops and lit halls in the ones on the great streets that are still black.
 *   node tools/shops/panes.js WORK/panes.json      (a web server on the repo's root, port 8971)
 * A line: { id, l: [left x, z] and r: [right x, z] as seen from the street, n: windows, e: blank at each end, s: share of a bay that is glass, y: foot, h: height, dep: how deep the glass lies, k: 5 with a round head }
 */
const { chromium } = require('playwright'), fs = require('fs');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 160, height: 100 } });
  await p.goto('http://127.0.0.1:8971/e63334287a3deaa3/slickwater/tests/fly.html?test=1&q=low&reach=150&h=12&with=base+light+city+streets+landmarks+rooms&x=0&y=1.7&z=0&yaw=0&pitch=5'); await p.waitForFunction(() => window.__ready, null, { timeout: 90000 });
  const out = await p.evaluate(() => {
    const L = RP.Landmarks, K = L.Kit.prototype, old = K.wall, W = [], R = v => Math.round(v * 1000) / 1000; let id = '', file = '', bad = 0;
    K.wall = function (x0, z0, x1, z1, y0, y1, s, o) {
      old.apply(this, arguments); o = o || {}; const S = this.own[s], m = this.m, g = (x, z) => m ? [m[0] + x * m[2] + z * m[3], m[1] - x * m[3] + z * m[2]] : [x, z]; if (!S || S.kind !== 1 && S.kind !== 5 || o.plain) return; if (m) { y0 += m[4]; y1 += m[4]; } if (y0 > 0.8) return;
      const e = o.e == null ? S.e : o.e, t = o.t || 0, len = Math.hypot(x1 - x0, z1 - z0), v0 = o.v0 == null ? y0 + (o.b || 0) : o.v0; if (len - 2 * e < S.w * 0.9 || len < 3) return;
      const n = o.n || Math.max(1, Math.round((len - 2 * e) / S.bay)), h = y1 - t - v0, fl = o.fl || Math.max(1, Math.round(h / S.fh)), f = h / fl / S.fh; W.push({ id, file, l: g(x1, z1).map(R), r: g(x0, z0).map(R), n, e: R(e), s: R(S.w / S.bay), y: R(v0 + S.sill * f), h: R(S.h * f), dep: S.dep, k: S.kind });
    };
    L.list.forEach((o, i) => { id = o.id; file = o.file; [o.shell].concat(o.detail || []).forEach(fn => { if (!fn) return; const k = new L.Kit(o, i); k.seed = 7; try { fn.call(o, k); } catch (e) { bad++; } }); }); K.wall = old; return { W, bad, n: L.list.length };
  });
  console.log(out.n, 'buildings,', out.W.length, 'walls with windows on the ground,', out.bad, 'could not be built'); fs.writeFileSync(process.argv[2], JSON.stringify(out.W)); await b.close();
})();
