// Which steps take long while the city streams in: 20 m/s up an avenue, script only, no picture. Q=low node tests/play.js tests/stutter.js   (N=1800 steps, AV='1 Av', Z=3000 where it starts)
// The worst thirty steps with the systems that took the time, and how many went over 8, 16, 33 and 66 ms. Times are this machine's: compare them with each other, not with a phone.
const N = +(process.env.N || 1800), AV = process.env.AV || '1 Av', Z = +(process.env.Z || 3000);
await ev(async () => { if (window.AutoRes) AutoRes.off(); await __RP__.start('new'); if (RP.Run.cur) RP.Run.quit(); if (RP.Events) RP.Events.off = true; });
const r = await ev(async ([N, AV, Z]) => {
  const L = RP.sys.list, tick = () => __RP__.tick(), P = RP.G.player; let e = null, bd = 1e9; RP.Roads.E.forEach(q => { if (!q.ok || q.name !== AV) return; const o = { x: 0, y: 0, z: 0, yaw: 0 }; RP.Roads.at(q, q.L / 2, 0, o); const d = Math.abs(o.z - Z); if (d < bd) { bd = d; e = o; } });
  await __RP__.go(e.x, e.z, Math.PI); for (let i = 0, ok = 0; i < 200 && ok < 6; i++) { __RP__.sim(6); await new Promise(f => setTimeout(f, 150)); ok = RP.City.missing ? 0 : ok + 1; }
  const run = RP.sys.run, by = {}; RP.sys.run = function (fn, a, b, c) { for (const o of L) { if (!o[fn] || o.off) continue; const t = performance.now(); try { o[fn](a, b, c); } catch (x) { console.error(o.name, x); } const d = performance.now() - t; if (d > 0.5) by[o.name] = (by[o.name] || 0) + d; } };
  // how near the nearest block is that isn't there yet: with its hand-made houses, and with its trees, street things and yards
  const late = [1e9, 1e9], sum = [0, 0], lag = () => { let a = 1e9, b = 1e9; const Q = RP.Landmarks.squares; for (const k in Q) if (Q[k].state === 1) a = Math.min(a, Math.hypot(Q[k].x - P.pos.x, Q[k].z - P.pos.z)); for (const k in RP.City.tiles) { const t = RP.City.tiles[k], u = RP.Yards.tiles && RP.Yards.tiles[k]; if (t.told === false || u && !u.done) b = Math.min(b, Math.hypot(Math.max(0, Math.abs(t.x0 + 128 - P.pos.x) - 128), Math.max(0, Math.abs(t.z0 + 128 - P.pos.z) - 128))); } [a, b].forEach((v, i) => { v = Math.min(v, 999); late[i] = Math.min(late[i], v); sum[i] += v / N; }); };
  let z = e.z, x = e.x, between = 0; const out = [], gap = []; let last = 0; RP._noDraw = true; tick(); for (const k in by) delete by[k];
  for (let i = 0; i < N; i++) {
    const s = RP.Roads.snap(x, z -= 1 / 3); if (s && Math.abs(s.x - x) < 6) x = s.x; P.pos.x = x; P.pos.z = z; P.pos.y = RP.W.ground(x, z, 3).y; P.vel.set(0, 0, -20); if (P.hp) P.hp = 100;
    const t = performance.now(); if (last) gap.push(t - last); tick(); const d = performance.now() - t; out.push([d, i, Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 4).map(q => q[0] + ' ' + q[1].toFixed(1)).join(', ')]); for (const k in by) delete by[k]; lag(); last = performance.now(); await new Promise(f => setTimeout(f, 1));
  }
  RP.sys.run = run; RP._noDraw = false; const all = out.map(q => q[0]).sort((a, b) => a - b); gap.sort((a, b) => b - a);
  return { late: late.concat(sum).map(Math.round), to: [x, z], half: all[N >> 1], over: [8, 16, 33, 66].map(m => all.filter(v => v > m).length), between: gap.slice(0, 8).map(Math.round), worst: out.sort((a, b) => b[0] - a[0]).slice(0, 30) };
}, [N, AV, Z]);
log('half the steps under', r.half.toFixed(1), 'ms; over 8, 16, 33, 66 ms:', r.over.join(', '), '; between two steps at most', r.between.join(' '), '; ended at', r.to.map(Math.round).join(', ')); log('nearest unfinished block: houses', r.late[0], 'm at the least,', r.late[2], 'on average; street things and yards', r.late[1], 'and', r.late[3]); r.worst.forEach(q => log(q[0].toFixed(0).padStart(5), 'ms  step', q[1], ' ', q[2]));
