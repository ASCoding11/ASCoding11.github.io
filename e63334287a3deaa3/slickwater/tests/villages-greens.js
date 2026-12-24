// The community gardens of the East Village: every one gets built, you walk in through its gate, its fence stops you (Q=low node tests/play.js tests/villages-greens.js; about 25 minutes)
const r = await ev(async () => {
  await __RP__.start('new'); if (RP.Run.cur) RP.Run.quit(); const W = RP.W, V = RP.Villages, G = V.GREENS, out = [], left = G.map((g, i) => i);
  const walk = (g, x0, z0, dx, dz, m) => { const c = Math.cos(g[5]), s = Math.sin(g[5]), at = (x, z) => [g[3] + x * c + z * s, g[4] + z * c - x * s], a = at(x0, z0), ux = (dx * c + dz * s) * 0.1, uz = (dz * c - dx * s) * 0.1, q = { x: a[0], y: W.ground(a[0], a[1], 1).y, z: a[1] }; for (let i = 0; i < m * 10; i++) { W.move(q, ux, uz, 0.32, 1.8); q.y = W.ground(q.x, q.z, q.y).y; } return Math.hypot(q.x - a[0], q.z - a[1]); };
  while (left.length) {
    const first = left[0], a = G[first]; await RP.Game.go({ x: a[3] + Math.sin(a[5]) * 4, y: 0, z: a[4] + Math.cos(a[5]) * 4, yaw: a[5] });
    const mine = () => Object.values(V.greens.tiles).find(o => o.A.includes(first)); for (let i = 0; i < 1500 && !(mine() && mine().done && i > 60); i++) { __RP__.sim(2); await new Promise(f => setTimeout(f, 15)); }
    for (const i of left.slice()) { const g = G[i], o = Object.values(V.greens.tiles).find(o => o.A.includes(i)); if (i !== first && !(o && o.done && Math.hypot(g[3] - a[3], g[4] - a[4]) < 60)) continue; left.splice(left.indexOf(i), 1);
      const e = g[9][g[7]], lo = Math.min(e[1], e[3]), hi = Math.max(e[1], e[3]), far = g[8] - lo > hi - g[8] ? (lo + g[8] - 0.8) / 2 : (hi + g[8] + 0.8) / 2, u = (e[2] + e[4]) / 2; out.push([g[0], !!(o && o.done), +walk(g, g[8], u + 1.5, 0, -1, 4).toFixed(1), +walk(g, far, u + 1.5, 0, -1, 4).toFixed(1)]); }
  }
  return { out, worst: V.greens.worst, last: V.greens.last };
});
const no = r.out.filter(o => !o[1]), shut = r.out.filter(o => o[2] < 2.4), open = r.out.filter(o => o[3] > 1.9);
log(r.out.length, 'gardens; laying one out takes at most', r.worst.toFixed(1), 'ms, closing a tile', r.last.toFixed(1)); log('not built', no.join(' · ')); log('gate shut', shut.join(' · ')); log('fence open', open.join(' · '));
ok('all of them are built', !no.length && r.out.length === 42); ok('you can walk in', !shut.length); ok('the fence stops you', !open.length);
