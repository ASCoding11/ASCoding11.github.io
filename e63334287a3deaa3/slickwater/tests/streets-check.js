/*
 * Checks the Streets part: models, what stands where, solids, names, and what happens when things are hit. About 40 s.
 * Needs a web server on the repo's root:  python3 -m http.server 8971     then:  node tests/streets-check.js [low|medium|high] [park]
 */
const { chromium } = require('playwright'), q = process.argv[2] || 'low';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 320, height: 180 } }), errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 600)); }); p.on('pageerror', e => errs.push('PAGE ' + String(e.stack || e).slice(0, 600)));
  await p.goto('http://127.0.0.1:' + (process.env.PORT || 8971) + '/e63334287a3deaa3/slickwater/tests/fly.html?q=' + q + '&reach=200&pitch=0&y=1.7' + (process.argv[3] === 'park' ? '&x=128&z=-2570&yaw=20' : '&x=1400&z=3314&yaw=90')); await p.waitForFunction(() => window.__ready, null, { timeout: 80000, polling: 200 });
  const L = await p.evaluate(async () => {
    const P = RP.Pool, B = RP.Props, W = RP.W, C = RP.City, N = P.N, out = [], ok = (n, v, d) => out.push([!!v, n, d === undefined ? '' : String(d)]), wait = ms => new Promise(r => setTimeout(r, ms));
    const all = () => { const l = []; for (const k in P.sets) { const s = P.sets[k]; for (let i = 0; i < s.n; i++) l.push([P.models[s.a[i * N + 7]].name, s, i]); } return l; }, near = n => { const e = P.eyeU.value; return all().filter(t => t[0] === n && t[1].a[t[2] * N + 4] > 0).sort((a, b) => { const d = t => Math.hypot(t[1].a[t[2] * N] - e.x, t[1].a[t[2] * N + 2] - e.z); return d(a) - d(b); })[0]; };
    ok('every model has something in every level', P.models.every(m => m.lv.every((l, i) => l.length && (l.reduce((a, e) => a + e.tris, 0) > 0 || i === 3 || i === 0))), P.models.length + ' models');
    const A = all(); let bad = 0; A.forEach(t => { for (let k = 0; k < N; k++) if (!isFinite(t[1].a[t[2] * N + k])) bad++; }); ok('no broken numbers in what stands around', !bad && A.length > 200, A.length + ' things');
    const inRoad = A.filter(t => /^(hydrant|lamp|crook|sigpost|basket|mailbox|cart|stop)/.test(t[0]) && C.kind(t[1].a[t[2] * N], t[1].a[t[2] * N + 2]) === 0); ok('posts and boxes stand on the sidewalk, not in the road', inRoad.length <= A.length * 0.004, inRoad.length + ' in the road: ' + inRoad.slice(0, 4).map(t => t[0]).join(' '));
    if (/z=-2570/.test(location.search)) {
      const K = RP.Park, G = {}, bad = [], fp = []; let nP = 0; for (let i = 0; i < 600 && K.busy(); i++) K.work(50); ok('the parks of every tile are done', !K.busy());
      for (const k in P.sets) { if (!/^(park|tree) /.test(k)) continue; const s = P.sets[k]; for (let i = 0; i < s.n; i++) { const o = i * N, m = P.models[s.a[o + 7]].name; if (k[0] === 't' && !/w$/.test(m)) continue; nP++; G[m] = (G[m] || 0) + 1; const v = C.kind(s.a[o], s.a[o + 2]); if (v !== 4) bad.push(m + ' on ' + v); } }
      ok('everything in the park stands on grass', nP > 5000 && !bad.length, nP + ' things' + (bad.length ? ', not: ' + [...new Set(bad)].join(', ') : '')); ok('trees, bushes, ferns, rocks, lamps and benches are there', ['oakw', 'elmw', 'bush', 'fern', 'litter', 'rock0', 'parklamp', 'parkbench'].every(m => G[m]), JSON.stringify(G));
      const T0 = Object.values(C.tiles).filter(t => t.pkLamp && t.pkLamp.length), set = t => { const s = P.set(); K.trees(t, s); return s.n; }; ok('a tile grows the same trees again', T0.length && T0.every(t => set(t) === set(t))); ok('its lamps and benches are solid', T0.some(t => t.pkBoxes && t.pkBoxes.length > 5));
      ok('nothing stands on the open lawns', all().filter(t => { const a = t[1].a, o = t[2] * N; return /w$/.test(t[0]) && Math.hypot((a[o] - 130) / 95, (a[o + 2] + 3078) / 125) < 0.9; }).length === 0); return out;
    }
    ok('signals, names and one way signs came from the street network', near('sighead') && near('blade') && near('pedhead'));
    B.frame(0.6, 0.6); await wait(300); const bl = near('blade'), w = bl[2] * N; ok('the nearest street name is written', bl[1].a[w + 8] > 0);
    for (let i = 0; i < 100 && !Object.keys(C.tiles).some(k => C.tiles[k].stBoxes && C.tiles[k].stBoxes.length); i++) await wait(100); ok('solid things are in the world', W.boxes.length > 100, W.boxes.length + ' boxes');
    // the fronts: worked out for every tile, on their walls, facing out, solid where you could walk into them
    for (let i = 0; i < 200 && RP.Fronts.busy(); i++) RP.Fronts.work(200); ok('the fronts of every tile are done', !RP.Fronts.busy());
    let off = 0, inn = 0, nF = 0, kinds = {}; for (const k in P.sets) if (k.indexOf('front ') === 0) { const s = P.sets[k]; for (let i = 0; i < s.n; i++) { const o = i * N, a = s.a, m = P.models[a[o + 7]].name, X = Math.sin(a[o + 3]), Z = Math.cos(a[o + 3]); kinds[m] = 1; if (!/^(fe2|awn|canopy|steps|shed)/.test(m)) continue; nF++; if (C.height(a[o] + X * 2.2, a[o + 2] + Z * 2.2) > 2) off++; const c = Math.cos(a[o + 3]), h = m === 'shed' ? 1.5 : 0; if (C.height(a[o] - X * 0.8 + c * h, a[o + 2] - Z * 0.8 - Math.sin(a[o + 3]) * h) < 2) inn++; } }
    ok('they stand with the wall behind and the street in front', nF > 50 && off <= nF * 0.03 && inn <= nF * 0.03, nF + ' things, ' + off + ' in a building, ' + inn + ' without a wall'); ok('escapes, cornices, awnings and steps are there', ['fe0', 'fe1', 'fe2', 'cor0', 'cor1', 'steps'].every(k => kinds[k]) && (kinds.awn0 || kinds.awn1), Object.keys(kinds).join(' '));
    const heard = []; RP.on('broke', o => heard.push(o));
    const bump = (n, v) => { const t = near(n); if (!t) return null; const o = t[2] * N, a = t[1].a, x = a[o], z = a[o + 2], r = B.hit(x - 0.6, z, 0.9, v, 1, 0); return { r, gone: a[o + 4] === 0, x, z }; };
    let h = bump('basket', 1); ok('a basket stands a gentle push', h && h.r && h.r.solid && !h.gone); const n0 = W.boxes.length; h = bump('basket', 12); ok('a basket flies off at 12 m/s', h && h.gone && h.r.drag > 0 && heard.some(o => o.kind === 'basket' && o.pos)); ok('and is no longer solid', W.boxes.length < n0);
    for (let i = 0; i < 400; i++) B.step(1 / 60); const S = P.sets.loose; let low = 9, far = 0; for (let i = 0; i < S.n; i++) if (S.a[i * N + 4] > 0.01) { low = Math.min(low, S.a[i * N + 1]); far = Math.max(far, Math.hypot(S.a[i * N] - h.x, S.a[i * N + 2] - h.z)); } ok('it comes to rest on the ground, not under it', low > -0.1 && low < 1 && far < 40, 'height ' + low.toFixed(2) + ', ' + far.toFixed(1) + ' m away');
    h = bump('hydrant', 14); ok('a hydrant bursts', h && h.gone); h = bump('lamp', 6); ok('a lamp stands 6 m/s', h && !h.gone); h = bump('lamp', 20); ok('a lamp falls at 20 m/s', h && h.gone); for (let i = 0; i < 300; i++) B.step(1 / 60);
    for (let i = 0; i < 400; i++) B.step(1 / 60); ok('everything that flew or fell comes to rest', B.moving() === 0, B.moving() + ' still moving'); const boxes = W.boxes.length, tk = Object.keys(C.tiles).find(k => C.tiles[k].stBoxes && C.tiles[k].stBoxes.length); const n = C.tiles[tk].stBoxes.length; W.drop(C.tiles[tk].stBoxes); C.tiles[tk].stBoxes = null; ok('a tile takes its solids with it', W.boxes.length === boxes - n, n + ' of ' + boxes);
    return out;
  });
  let bad = 0; L.forEach(l => { if (!l[0]) bad++; console.log((l[0] ? 'ok    ' : 'WRONG ') + l[1] + (l[2] ? '  (' + l[2] + ')' : '')); }); if (errs.length) { bad++; console.log('ERRORS\n' + [...new Set(errs)].slice(0, 6).join('\n---\n')); } await b.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
