// how often people stand in one another or in a wall
await ev(async () => { await __RP__.start('new'); if (RP.Run.cur) RP.Run.quit(); const p = RP.G.player; if (p.vehicle) RP.Vehicles.exit(p); });
for (const [n, x, z, yaw] of [['tsq', 300, 300, 0], ['diamond', 476, -157, 0]]) {
  await ev(async ([x, z, yaw]) => { await __RP__.go(x, z, yaw); }, [x, z, yaw]);
  for (let i = 0; i < 60; i++) { const ok1 = await ev(() => { const t = RP.G.time; __RP__.sim(6); return RP.G.time > t + .05; }); if (ok1) break; await new Promise(r => setTimeout(r, 1000)); }
  const seen = {}, T = { n: 0, pair: 0, wall: 0 };
  for (let i = 0; i < 60; i++) { const r = await ev(() => { __RP__.sim(20); const L = RP.Peds.list.filter(m => m.pos && !m.vehicle && m.state !== 'down' && Math.hypot(m.pos.x - RP.G.player.pos.x, m.pos.z - RP.G.player.pos.z) < 45), P = [], B = [];
      const W = m => (m.pose || m.state || '') + '/' + (m.speed > .2 ? 'walk' : 'still');
      for (let a = 0; a < L.length; a++) { for (let b = a + 1; b < L.length; b++) { const d = Math.hypot(L[a].pos.x - L[b].pos.x, L[a].pos.z - L[b].pos.z); if (d < .4 && Math.abs(L[a].pos.y - L[b].pos.y) < 1) P.push([(L[a].lead === L[b] || L[b].lead === L[a] ? 'MATES ' : 'strangers ') + L[a].state + ' ' + (L[a].dg ? 'dodging ' : '') + L[a].id, L[b].state + ' ' + (L[b].dg ? 'dodging ' : '') + L[b].id, +d.toFixed(2), +L[a].pos.x.toFixed(1), +L[a].pos.z.toFixed(1)]); }
        const q = RP.W.blocked(L[a].pos.x, L[a].pos.y + .3, L[a].pos.z, .12, 1.2); if (q && !/seat|sit/.test(L[a].pose || '') && L[a].state !== 'act') { const m = L[a], o = []; RP.W.near(m.pos.x, m.pos.z, .5, o); B.push([m.state + '/' + (m.speed > .2 ? 'walk' : 'still') + ' @' + Math.round(m.pos.x) + ',' + Math.round(m.pos.z), 'q' + m.q.length, 'door' + !!m.door, 'dir' + m.dir, 's' + (+m.s).toFixed(1), m.w ? 'L' + m.w.e.L.toFixed(1) + ' ' + Object.keys(m.w).join('.') : 'now', 'stuck' + (+m.stuck || 0).toFixed(1), 'age' + (+m.age || 0).toFixed(0), 'kind' + RP.City.kind(m.pos.x, m.pos.z), 'tx' + (+m.tx).toFixed(1) + ',' + (+m.tz).toFixed(1), 'lead' + !!m.lead + ' way' + JSON.stringify(m.way || 0).slice(0, 80) + ' home' + !!m.home + ' dg' + !!m.dg, 'moved' + (m.moved || 0).toFixed(0), 'box ' + [q].map(b => JSON.stringify(b, (k, v) => typeof v === 'number' ? +v.toFixed(1) : typeof v === 'object' && k ? undefined : v)).join(' ').slice(0, 260)]); } }
      return { n: L.length, P, B }; });
    T.n += r.n; T.pair += r.P.length; T.wall += r.B.length; r.P.forEach(q => { const k = 'pair ' + [q[0], q[1]].sort().join(' + '); (seen[k] = seen[k] || [0, q])[0]++; }); r.B.forEach(q => { const k = 'wall ' + q[0]; (seen[k] = seen[k] || [0, q])[0]++; }); }
  log(n, 'people', (T.n / 60).toFixed(1), 'pairs a look', (T.pair / 60).toFixed(2), 'in a wall', (T.wall / 60).toFixed(2)); Object.keys(seen).sort((a, b) => seen[b][0] - seen[a][0]).slice(0, 9).forEach(k => log('  ', k, seen[k][0], JSON.stringify(seen[k][1])));
}
ok('ran', true);
