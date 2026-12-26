// The precinct's second flight, up to the roof door: guards come up it after you, and lose nobody who is only one floor higher.   Q=low node tests/play.js tests/roofdoor-check.js
const r = await ev(async () => {
  const R = __RP__; await R.start('new'); if (RP.Run.cur) RP.Run.quit(); RP.Rooms.now = true; const r = RP.Rooms.all.precinct, a = r.at(0, 0, -3); await R.go(a.x, a.z, r.yaw, { fresh: true }); for (let i = 0; i < 400 && r.st !== 'in'; i++) { R.step(1); await new Promise(k => setTimeout(k, 40)); }
  const p = RP.G.player, t = r.at(8.1, 0, 17.4), g0 = r.at(3, 0, 9.6); p.pos.set(t.x, 8.2, t.z); p.vel.set(0, 0, 0); R.step(20); let hurt = 0; p.takeDamage = n => { hurt += n; };
  RP._noDraw = true; const P = RP.W.path(g0.x, g0.z, p.pos.x, p.pos.z, 9000, 4.3, p.pos.y), g = RP.AI.spawnGuard('sentry', { x: g0.x, y: 4.3, z: g0.z, yaw: 0 }); g.brave = true; RP.AI.alertGuard(g, p.pos, false);
  const o = { st: r.st, stand: +p.pos.y.toFixed(1), path: P && P.map(q => [q.x.toFixed(1), (q.y == null ? -1 : q.y).toFixed(1), q.z.toFixed(1)].join('/')), top: 0, saw: 0, states: {} };
  for (let i = 0; i < 60 * 25; i++) { R.step(1); o.top = Math.max(o.top, +g.pos.y.toFixed(1)); if (g.sees) o.saw++; o.states[g.state] = (o.states[g.state] || 0) + 1; } o.hurt = Math.round(hurt); RP._noDraw = false; return o;
});
log(JSON.stringify(r));
ok('there is a way up to the roof door', !!r.path); ok('a guard comes up it, or fires up it', r.top > 5.5 || r.saw > 60); const er = await ev(() => RP.sys.errors.slice(0, 3)); ok('no errors', !er.length, er.join(' | '));
