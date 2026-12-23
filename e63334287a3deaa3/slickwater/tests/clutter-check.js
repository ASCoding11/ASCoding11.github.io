// Nobody walks through what stands on the sidewalk: hydrants, baskets, planters, benches, trees, bags of trash. (ONLY=…; OFF=1 without the dodging; node tests/play.js tests/clutter-check.js)
const env = process.env;
await ev(async () => { await __RP__.start('new'); if (RP.Run.cur) RP.Run.quit(); RP.Events.off = true; WebGL2RenderingContext.prototype.drawArrays = function () {}; });
await ev(off => { RP.Peds.dodge = !off; }, !!env.OFF);
for (const [id, x, z, h] of [['Washington Sq S', 560, 3190, 17], ['Mott St', 1420, 4760, 13], ['5 Av', 560, 100, 13], ['Bleecker', 420, 3420, 20]].filter(v => !env.ONLY || v[0] === env.ONLY)) {
  const r = await ev(async ([x, z, h]) => {
    RP.Clock.day = 3; RP.Clock.set(h); const on = RP.Roads.near(x, z, 60).filter(o => o.e.kind === 'street' && o.e.ok && o.e.L > 50)[0], w0 = RP.Roads.at(on.e, on.e.L / 2, on.e.wr + 1.5, {}); await __RP__.go(w0.x, w0.z, w0.yaw); __RP__.sim(2); RP._noDraw = true; __RP__.step(900); const o = { n: 0, box: 0, bag: 0, what: {}, held: 0, people: 0 }, was = new Map(); let ms = 0; const S = RP.sys.get('crowd'), f = S.step; S.step = function () { const a = performance.now(); f.apply(this, arguments); ms += performance.now() - a; };
    for (let i = 0; i < 80; i++) { __RP__.step(45); for (const m of RP.Peds.list) { if (m.near > 60 || m.spot || m.keep || !['go', 'cross', 'mate'].includes(m.state)) continue; o.n++; const b = RP.W.blocked(m.pos.x, 0.4, m.pos.z, 0.1, 1.1); if (b) { o.box++; const k = b === true ? 'ground' : b.kind + ' ' + b.mat + ' ' + b.hx.toFixed(1); o.what[k] = (o.what[k] || 0) + 1; } if (RP.Peds.inBags(m.pos.x, m.pos.z, -0.1)) o.bag++; const w = was.get(m.id); if (w && !m.lead && !m.mate && Math.hypot(w[0] - m.pos.x, w[1] - m.pos.z) < 0.12) o.held++; was.set(m.id, [m.pos.x, m.pos.z]); } }
    S.step = f; o.people = RP.Peds.list.length; o.ms = +(ms / 3600).toFixed(3); return o; }, [x, z, h]);
  log(id, JSON.stringify(r)); ok(`${id}: ${r.box} in a thing and ${r.bag} in the trash, of ${r.n} looks; ${r.held} standing still`, r.n > 500 && r.box + r.bag < r.n * 0.025 && r.held < r.n * 0.03);
}
