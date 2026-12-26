// Every roadway and walk of the four shut bridges is free and has a floor from its foot to the fence, and how wide it is at its narrowest (node tests/play.js tests/bridges-free.js; ONE=0..3 one bridge)
const names = await ev(async () => { await __RP__.start('new'); if (RP.Run.cur) RP.Run.quit(); RP.Events.off = true; WebGL2RenderingContext.prototype.drawArrays = function () {}; return RP.Roads.cuts.map(c => c.name); });
for (let i = 0; i < names.length; i++) {
  if (process.env.ONE && +process.env.ONE !== i) continue;
  const r = await ev(async i => {
    const c = RP.Roads.cuts[i], e = c.e, D = RP.Bridges.list.find(W => W.e === e), A = RP.Bridges.AT[D.d.style], q = {}, lift = s => RP.Bridges.lift(D.d.style, s), out = []; RP._noDraw = true;
    const visit = async p => { await RP.Game.go({ x: p[0], y: p[1] + 0.2, z: p[2], yaw: 0 }, { fresh: true }); __RP__.step(20); await new Promise(f => setTimeout(f, 40)); __RP__.step(10); };
    // at(s, f) → a point of the way, f metres to the right of its line; from o0 to o1
    const look = (o, s, at, o0, o1, walk) => {
      let run = 0, best = 0, hole = 1e9; for (let f = o0; f <= o1 + 0.01; f += 0.2) { const p = at(s, f), hit = [0.6, walk ? 1.6 : 1.3].some(t => RP.W.blocked(p[0], p[1] + t, p[2], 0.05, 0.05)); run = hit ? 0 : run + 0.2; best = Math.max(best, run); if (!hit) hole = Math.min(hole, Math.abs(RP.W.ground(p[0], p[2], p[1] + 1).y - p[1])); }
      if (best < o.min) { o.min = +best.toFixed(1); o.at = s; } if (best < (walk ? 1.3 : 3)) o.tight.push(s + ':' + best.toFixed(1)); if (hole > 0.35) o.holes.push(s + ':' + hole.toFixed(1)); };
    const W = A.ways.map(w => ({ way: w.join(','), min: 1e9, at: 0, tight: [], holes: [] })); out.push(...W);
    for (let s0 = 20; s0 < c.s - 6; s0 += 80) {
      RP.Roads.at(e, s0 + 40, (A.ways[0][0] + A.ways[0][1]) / 2, q); await visit([q.x, q.y, q.z]);
      for (let s = s0; s < Math.min(s0 + 80, c.s - 26); s += 2) A.ways.forEach((w, k) => {
        const walk = w[3] === 'walk', h = w[2] === 'up' ? lift(s) : 0; if (w[2] === 'up' && s < A.up + 4 || walk && D.feet && s < 200) return;
        const wide = walk && A.T.some(t => Math.abs(s - t) < 14) ? 5 : 0; look(W[k], s, (s, f) => { RP.Roads.at(e, s, f, q); return [q.x, q.y + h, q.z]; }, w[0] - wide, w[1] + wide, walk);
      });
    }
    for (const [name, U, hw] of D.feet || []) { const o = { way: name, min: 1e9, at: 0, tight: [], holes: [] }; out.push(o); for (let s0 = 1; s0 < U.len; s0 += 50) { await visit(U.p(U.at(s0 + 25), 0)); for (let s = s0; s < Math.min(s0 + 50, U.len); s += 1) look(o, s, (s, f) => U.p(U.at(s), f), -hw, hw, hw < 2); } }
    RP._noDraw = false; return out;
  }, i);
  r.forEach(o => { log(names[i], o.way, '| narrowest', o.min, 'm at', o.at, o.tight.length ? '| tight ' + o.tight.slice(0, 14).join(' ') : '', o.holes.length ? '| no floor ' + o.holes.slice(0, 14).join(' ') : ''); ok(names[i] + ' ' + o.way + ' is free', !o.tight.length && !o.holes.length); });
}
