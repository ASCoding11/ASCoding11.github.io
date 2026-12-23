// The river (node tests/play.js tests/shore-check.js; RIVER=hudson|east): the current beyond 60 m, the harbor launch beyond 220 m, both rivers, and nobody bothered near the quay
const ALL = [['hudson', -1410, 1034], ['east', 2098, 1546]].filter(a => !process.env.RIVER || a[0] === process.env.RIVER);
const r = await ev(async ALL => {
  const R = __RP__, G = RP.G, W = RP.W, S = RP.Shore, o = { said: [] }; await R.start('new'); if (RP.Run.cur) RP.Run.quit(); RP.on('callout', t => o.said.push(t));
  const L = RP.sys.list.filter(s => /^(people|traffic|crowd|crowdview|parked|citysound|sound|map|gps|night)$/.test(s.name)); L.forEach(s => { s.off = true; }); const st = n => { for (let i = 0; i < n; i++) { RP._noDraw = true; R.step(1); RP._noDraw = false; } }, d = () => +S.near(G.player.pos.x, G.player.pos.z).d.toFixed(1);
  const put = async (x, z) => { await R.go(x, z, 0); const p = G.player; p.pos.y = W.water - 1.3; RP.Player.startSwim(p); st(5); return { d: d(), state: p.state }; };
  // from a pier of each river straight out until it is so far
  const out = (lx, lz, far) => { const z = lz, w = lx > 500 ? 1 : -1; let x = lx; for (let k = 0; k < 900; k++) { x += w; const d = S.near(x, z).d; if (far > 200 ? S.past(x, z, d) && k > 60 : d >= far && (k > 60 || far < 60)) break; } return { x, z }; };
  for (const [n, x, z] of ALL) {
    let q = out(x, z, 35); const a = await put(q.x, q.z); st(150); o[n + 'Near'] = [a.d, d(), a.state];
    q = out(x, z, 130); const b = await put(q.x, q.z); st(60 * 10); o[n + 'Mid'] = [b.d, d(), G.player.state];
    q = out(x, z, 236); o[n + 'Line'] = Math.round(S.near(q.x, q.z).d); await R.go(q.x, q.z, 0); const p = G.player; p.pos.y = W.water - 1.3; RP.Player.startSwim(p); st(3); let k = 0; while (k++ < 600 && (G.loading || p.state === 'swim')) { st(1); await new Promise(f => setTimeout(f, 20)); }
    st(30); o[n + 'Far'] = [p.state, +p.pos.y.toFixed(2), d(), RP.City.kind(p.pos.x, p.pos.z), !!W.blocked(p.pos.x, p.pos.y + 0.2, p.pos.z, 0.25, 1.5), Math.round(p.pos.x), Math.round(p.pos.z)];
  }
  const t = performance.now(); for (let i = 0; i < 1000; i++) S.near(i, i); o.us = +(performance.now() - t).toFixed(1); o.err = RP.sys.errors.slice(0, 3); return o;
}, ALL);
log(JSON.stringify(r)); for (const [n] of ALL) {
  ok(n + ': left alone near the quay', Math.abs(r[n + 'Near'][0] - r[n + 'Near'][1]) < 1 && r[n + 'Near'][2] === 'swim'); ok(n + ': the current brings you nearer', r[n + 'Mid'][0] - r[n + 'Mid'][1] > 5);
  ok(n + ': the launch sets you down on dry land', r[n + 'Far'][0] === 'move' && r[n + 'Far'][1] > -0.5 && r[n + 'Far'][3] < 18 && !r[n + 'Far'][4]);
}
ok('it says so', r.said.some(t => /current/.test(t)) && r.said.some(t => /launch/.test(t))); ok('no errors', !r.err.length); await ev(() => { __RP__.sim(2); RP.R.draw(0); }); await shot('shore');
