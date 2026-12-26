// Nobody may end up where the fight cannot reach them: a person thrown about on a roof gets up on it, or is out. (Once, somebody who came to rest on the very
// edge got up inside the building, 28 m down, and chapter 1 could not be finished; and somebody behind a building walked into its wall for ever.)
//   node tests/stuck.js [how many]        PORT=... for another copy of the site
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] }), p = await (await b.newContext({ viewport: { width: 640, height: 360 } })).newPage(); let bad = 0; p.on('pageerror', e => { bad++; console.log('BAD  ' + e.message.slice(0, 200)); }); await p.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  const say = (c, t) => { if (!c) bad++; console.log((c ? 'ok   ' : 'BAD  ') + t); };
  await p.goto(`http://127.0.0.1:${process.env.PORT || 8000}/e63334287a3deaa3/threeline/?test&q=low&ch=brawl&st=brick&foe=hand`, { waitUntil: 'load' }); await p.waitForFunction('window.TL&&TL.G&&TL.G.running&&TL.G.player&&TL.G.level.ar', null, { timeout: 90000 }).catch(() => p.evaluate(() => { for (let i = 0; i < 90; i++) { TL.In.update(1 / 60); TL.Main.tick(1 / 60); } }));
  await p.evaluate(() => {
    const G = TL.G, dt = 1 / 60; TL.R.draw = d => TL.emit('drawn', d); window.run = n => { for (let i = 0; i < n; i++) { TL.In.update(dt); TL.Main.tick(dt); } }; run(90); TL.stopScripts(); G.cine = false; G.player.god = true; G.foes.forEach(f => { f.gone = true; }); run(5); window.ar = G.level.ar; const P = G.player; P.b.place(ar.x, ar.y, ar.z, 0);
    window.man = (kind, x, z) => { const m = TL.Foes.man(kind, 'clip', x, ar.y, z, { area: ar, floor: ar.y - 9, tag: 'w', hp: 1e5 }); m.tag = 'w'; return m; };
    // where he is, in words: '' is where a fight can go on
    window.lost = m => m.alive && !m.gone && (m.pos.y < ar.y - 1 || m.pos.x < ar.x0 - 1.1 || m.pos.x > ar.x1 + 1.1 || m.pos.z < ar.z0 - 1.1 || m.pos.z > ar.z1 + 1.1) ? m.kind + ' at ' + m.pos.toArray().map(v => v.toFixed(1)) + ' (the roof is at ' + ar.y + ')' : '';
  });
  // come to rest exactly on the edge, on each side of it, a little further out each time
  const edge = await p.evaluate(() => { const o = []; for (const s of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const d of [.2, .5, .8, .95]) { const x = s[0] ? (s[0] > 0 ? ar.x1 : ar.x0) + s[0] * d : ar.x, z = s[1] ? (s[1] > 0 ? ar.z1 : ar.z0) + s[1] * d : ar.z, m = man('hand', ar.x, ar.z); m.throwBy(new THREE.Vector3(0, 1, 0)); const f = m.a.fromRagdoll; m.a.fromRagdoll = function (r) { const u = f.call(this, r); u.x = x; u.z = z; return u; }; run(280); const w = lost(m); if (w) o.push(w); m.gone = true; run(1); } return o; });
  say(!edge.length, 'somebody who comes to rest on the edge gets up on the roof, or is out' + (edge.length ? ': ' + edge.length + ' of 16 do not, ' + edge[0] : ''));
  // really thrown, from everywhere to everywhere
  const n = +process.argv[2] || 60, r = await p.evaluate(n => { const o = [], c = { up: 0, out: 0 }; let s = 7; const rnd = (a, b) => { s = (s * 16807) % 2147483647; return a + (b - a) * s / 2147483647; }; for (let i = 0; i < n; i += 6) { const l = []; for (let k = 0; k < 6; k++) { const m = man(k % 3 ? 'hand' : 'heavy', rnd(ar.x0, ar.x1), rnd(ar.z0, ar.z1)), a = rnd(0, 6.3), v = rnd(4, 15); m.throwBy(new THREE.Vector3(Math.sin(a) * v, rnd(1, 7), Math.cos(a) * v)); l.push(m); } run(900); l.forEach(m => { const w = lost(m) || (m.alive && !m.gone && m.rag ? 'still falling after 15 s' : ''); if (w) o.push(w); if (m.alive && !m.gone) c.up++; else c.out++; m.gone = true; }); run(1); } return { o, c }; }, n);
  say(!r.o.length, `${r.c.up + r.c.out} people thrown across the roof: ${r.c.up} got up on it, ${r.c.out} went over the edge` + (r.o.length ? ', lost: ' + r.o.length + ', ' + r.o[0] : ''));
  // a storey stands in the middle of the roof (chapters 4 and 5): whoever is behind it finds the way round to you
  const far = await p.evaluate(() => { const B = TL.W.addBox({ x: ar.x, z: ar.z, y0: ar.y, y1: ar.y + 12, hx: (ar.x1 - ar.x0) / 2 - 2.6, hz: (ar.z1 - ar.z0) / 2 - 2.6, yaw: 0, mat: 'brick' }), P = TL.G.player, o = []; for (const s of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const px = ar.x + s[0] * (B.hx + 1.3), pz = ar.z + s[1] * (B.hz + 1.3); P.b.place(px, ar.y, pz, 0); const m = man('hand', 2 * ar.x - px, 2 * ar.z - pz); let t = 0; for (; t < 14 && Math.hypot(m.pos.x - P.b.c.x, m.pos.z - P.b.c.z) > 4; t += 1 / 60) run(1); if (t >= 14) o.push('from ' + s + ' still ' + Math.hypot(m.pos.x - P.b.c.x, m.pos.z - P.b.c.z).toFixed(1) + ' m away'); m.gone = true; run(1); } B.off = B.nocol = true; return o; });
  say(!far.length, 'whoever is behind the building on the roof comes round it' + (far.length ? ': ' + far.length + ' of 4 do not, ' + far[0] : ''));
  // and if somebody gets down there some other way, he is out, and the count goes on
  const down = await p.evaluate(() => { let k = 0; const off = TL.on('ko', () => k++), m = man('hand', ar.x, ar.z); m.pos.y = m.pp.y = 0; run(30); off(); const l = !m.alive && k === 1; m.gone = true; run(1); return l; }); say(down, 'whoever is far below the roof is out, and counted');
  await b.close(); console.log(bad ? 'BAD: ' + bad : 'all ok'); process.exitCode = bad ? 1 : 0;
})();
