/* WWII: Frontline: a man in plain sight can be seen. In the night missions: pick places you can stand with a living man in the open 10 to 30 m off, take the picture with
   him, without him, and with him painted white (so his own pixels are known), and measure how much he differs from what is behind him, in lightness and colour together
   (CIE Lab: 100 is black to white, about 2 the least an eye can tell side by side, 6 or so what shows at a glance in the dark). Until 25 December 2026 nearly half of all
   views were under 6, and he shot at you unseen.
     BASE=http://localhost:8765 node e63334287a3deaa3/ironveil/tests/seen.js [mission ... | all]      (Night Drop and the Rail Yard if none, about a minute and a half; all: the four night missions; Q=low|medium|high, medium if none) */
const { chromium } = require('playwright');
const HOME = (process.env.BASE || 'http://localhost:8765') + '/e63334287a3deaa3/ironveil/?q=' + (process.env.Q || 'medium') + '&unlock&nocine&m=', which = process.argv.slice(2);
let failed = 0; const check = (ok, s, x) => { if (!ok) failed++; console.log((ok ? '  ok   ' : '  FAIL ') + s + (ok || x === undefined ? '' : ': ' + JSON.stringify(x))); };
function look([lo, hi]) {      // in the page: one view
  const P = MO.player, ph = MO.phys, R = MO.R, W = 560, H = 315, men = MO.enemies.list.filter((s) => s.alive).sort((a, b) => a.post.x - b.post.x || a.post.z - b.post.z), rnd = () => (window.__seed = (window.__seed * 16807) % 2147483647) / 2147483647; let V = null;
  for (let i = 0; i < 6000 && !V; i++) { const s = men[(rnd() * men.length) | 0], a = rnd() * 6.28, d = lo + rnd() * (hi - lo), x = s.x + Math.sin(a) * d, z = s.z + Math.cos(a) * d; if (!ph.walkable(x, z)) continue; const y = ph.floor(x, 1, z, 0.2) + 1.65; if (Math.abs(y - 1.65 - s.y) > 1.5) continue;
    if (!ph.los(x, y, z, s.x, s.y + 1.4, s.z) || !ph.los(x, y, z, s.x, s.y + 0.6, s.z)) continue; let open = 0; for (let q = 0; q < 8; q++) if (ph.los(x, y, z, x + Math.sin(q * 0.785) * 3, y, z + Math.cos(q * 0.785) * 3)) open++; if (open > 5) V = { s: s, x: x, z: z, d: d }; }
  if (!V) return null; const s = V.s; __mo.tp(V.x, V.z, Math.atan2(V.x - s.x, V.z - s.z)); const was = MO.enemies.update; MO.enemies.update = () => {}; __mo.step(3); MO.enemies.update = was; P.pitch = Math.atan2(s.y + 1.1 - P.pos.y - 1.65, V.d); __mo.step(0);
  const c = window.__c || (window.__c = Object.assign(document.createElement('canvas'), { width: W, height: H })), g = c.getContext('2d', { willReadFrequently: true }), t = MO.time, shot = () => { R.render(t, 0); g.drawImage(R.renderer.domElement, 0, 0, W, H); return g.getImageData(0, 0, W, H).data; };
  R.hideWeapon = true; for (const f of MO.squad.list) f.group.visible = false; const A = shot(); s.group.visible = false; const B = shot(); s.group.visible = true; const kept = []; const white = window.__w || (window.__w = new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 6, 6), fog: false }));
  s.group.traverse((o) => { if (o.isMesh) { kept.push([o, o.material]); o.material = white; } }); const C = shot(); for (const [o, m] of kept) o.material = m; for (const f of MO.squad.list) f.group.visible = true;
  const lin = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)), f = (q) => (q > 0.008856 ? Math.cbrt(q) : 7.787 * q + 16 / 116), lab = (D, i) => { const r = lin(D[i]), k = lin(D[i + 1]), b = lin(D[i + 2]), X = f((0.4124 * r + 0.3576 * k + 0.1805 * b) / 0.9505), Y = f(0.2126 * r + 0.7152 * k + 0.0722 * b), Z = f((0.0193 * r + 0.1192 * k + 0.9505 * b) / 1.089); return [116 * Y - 16, 500 * (X - Y), 200 * (Y - Z)]; };
  let n = 0, e = 0; for (let i = 0; i < A.length; i += 4) if (C[i + 1] - B[i + 1] > 110) { const p = lab(A, i), q = lab(B, i); n++; e += Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); }
  return n > 30 ? { d: Math.round(V.d), e: +(e / n).toFixed(1), at: [V.x, V.z, s.x, s.z].map((v) => +v.toFixed(1)) } : null;
}
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--no-sandbox'] }), all = which[0] === 'all' ? ['nightdrop', 'railyard', 'chateau', 'clocktower'] : which.length ? which : ['nightdrop', 'railyard'];
  const one = async (id) => { const p = await (await b.newContext({ viewport: { width: 560, height: 315 } })).newPage(), errs = []; p.setDefaultTimeout(300000); p.on('pageerror', (e) => errs.push(e.message));
    await p.addInitScript(() => { sessionStorage.setItem('ironveil:preview', '1'); localStorage.setItem('ironveil:terms', '1'); let r = 7; Math.random = () => (r = (r * 16807) % 2147483647) / 2147483647; }); await p.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort()); await p.goto(HOME + id); await p.waitForFunction(() => window.__ready && MO.mission.state === 'title', null, { polling: 200 });
    await p.evaluate(() => { window.requestAnimationFrame = () => 0; __mo.deploy(false); }); await p.waitForFunction(() => MO.mission.state !== 'title', null, { polling: 100 });
    await p.evaluate(() => { for (let i = 0; i < 120 && MO.mission.state !== 'play'; i++) __mo.step(5); MO.player.god = true; __mo.step(30); MO.mission.update = () => {}; window.__seed = 11; });
    const L = []; for (const band of [[10, 14], [22, 30]]) for (let k = 0; k < 6; k++) { const r = await p.evaluate(look, band); if (r) L.push(r); } L.sort((a, c) => a.e - c.e); const dim = L.filter((r) => r.e < 6), mid = L.length ? L[L.length >> 1].e : 0;
    check(L.length > 7 && dim.length <= L.length / 6 && mid >= 7.5, id + ': ' + L.length + ' views of a man in the open, he differs from what is behind him by ' + mid + ' (the middle one, at least 7.5), under 6 in ' + dim.length + ' (at most one in six)', dim); check(!errs.length, id + ': no errors', errs); await p.context().close(); };
  const q = all.slice(), lane = async () => { while (q.length) await one(q.shift()); }; await Promise.all([lane(), lane()]);
  await b.close(); console.log(failed ? failed + ' failed' : 'all passed'); process.exit(failed ? 1 : 0);
})().catch((e) => { console.log('FAIL', e); process.exit(1); });
