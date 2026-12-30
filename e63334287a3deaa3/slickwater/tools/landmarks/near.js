// What colour every hand-made building has up close that turns into the City's plain one from afar (local), so that both look alike: a list for tools/city/seenbin.py.
//   OUT=/tmp/near.json Q=low node tests/play.js tools/landmarks/near.js        (needs a server on the repo's root: PORT=8971)
// One entry a building: [x, z, reach of the cut, top in m, id, { compass eighth it faces (0 = +x, 2 = +z): { wall colour: [m2 above the shops, share that is window] } }]
const r = await ev(async () => {
  const L = RP.Landmarks, out = [], bad = [];
  for (const o of L.list) {
    const C = o.cut || []; if (!C.length || !o.shell) continue; const k = new L.Kit(o, 0); try { k.at(); o.shell(k); } catch (e) { bad.push(o.id + ' ' + e.message); continue; }
    const P = k.P, Q = k.Q, N = k.N, X = k.X, got = C.map(() => ({ d: {}, top: 0 }));
    for (let i = 0; i < X.length; i += 3) {
      const a = X[i] * 3, b = X[i + 1] * 3, c = X[i + 2] * 3, n4 = X[i] * 4; if (Math.abs(N[n4 + 1]) > 40) continue;
      const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], s = Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2; if (s < 0.3) continue;
      const x = (P[a] + P[b] + P[c]) / 3, y = (P[a + 1] + P[b + 1] + P[c + 1]) / 3, z = (P[a + 2] + P[b + 2] + P[c + 2]) / 3; let g = null, d = 1e9; C.forEach((q, j) => { const e = Math.hypot(q[0] - x, q[1] - z); if (e < d) { d = e; g = got[j]; } });
      g.top = Math.max(g.top, P[a + 1], P[b + 1], P[c + 1]); const S = L.looks[Q[n4]], open = (S.kind === 1 || S.kind === 5) && Math.min(1, S.n * S.w * S.h / (S.bay * S.fh)) || 0, w = s * (y > 5 ? 1 : 0.1);
      const f = (Math.round(Math.atan2(N[n4 + 2], N[n4]) / Math.PI * 4) + 8) % 8, h = typeof S.wall === 'string' ? S.wall : '#' + new THREE.Color(...S.wall).getHexString(), by = g.d[f] || (g.d[f] = {}), e = by[h] || (by[h] = [0, 0]); e[0] += w; e[1] += w * open;
    }
    C.forEach((q, j) => { const g = got[j]; for (const f in g.d) for (const h in g.d[f]) { const e = g.d[f][h]; if (e[0] < 1.5) delete g.d[f][h]; else g.d[f][h] = [+e[0].toFixed(0), +(e[1] / e[0]).toFixed(2)]; } out.push([+q[0].toFixed(2), +q[1].toFixed(2), q[2] || 2, +g.top.toFixed(1), o.id, g.d, o.local ? 1 : 0]); });
  }
  return { out, bad };
});
(await import('fs')).writeFileSync(process.env.OUT || '/tmp/near.json', JSON.stringify(r.out)); log(r.out.length + ' buildings; could not draw: ' + r.bad.join(', ')); ok('list written', r.out.length > 1000);
