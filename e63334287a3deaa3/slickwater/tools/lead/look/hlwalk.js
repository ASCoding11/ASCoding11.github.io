// which box holds a body on the High Line near points A..B
const A = +(process.env.A || 596), B = +(process.env.B || 624);
await ev(async () => { RP._noDraw = true; await __RP__.start('new'); });
const r = await ev(async ([A, B]) => {
  const Q = RP.Parks.lineWalk(), m = Q[Math.round((A + B) / 2)], out = []; await RP.Game.go({ x: m[0], y: 9, z: m[1], yaw: 0 }); for (let i = 0; i < 160 && (RP.Parks.busy || i < 30); i++) { __RP__.sim(2); await new Promise(f => setTimeout(f, 15)); }
  for (let i = A; i <= B; i++) { const q = Q[i], n = Q[i + 1] || q, l = Math.hypot(n[0] - q[0], n[1] - q[1]) || 1, tx = (n[0] - q[0]) / l, tz = (n[1] - q[1]) / l, L = [];
    for (const s of [0]) for (let o = -2.4; o <= 2.4; o += 0.3) L.push(RP.W.blocked(q[0] - tz * o, q[2] + 0.02, q[1] + tx * o, 0.32, 1.8) ? 'X' : '.');
    out.push([i, q[0].toFixed(1), q[1].toFixed(1), q[2].toFixed(2), L.join('')].join(' ')); }
  // the boxes that stand on the walk there
  const near = []; for (const b of RP.W.boxes) { if (!b || b.y1 < 8.95 || b.y0 > 10.6) continue; for (let i = A; i <= B; i++) { const q = Q[i], c = Math.cos(b.yaw || 0), s = Math.sin(b.yaw || 0), dx = q[0] - b.x, dz = q[1] - b.z, u = dx * c - dz * s, w = dx * s + dz * c, d = Math.hypot(Math.max(0, Math.abs(u) - b.hx), Math.max(0, Math.abs(w) - b.hz)); if (d < 0.9) { const o = {}; for (const k in b) { const v = b[k]; if (typeof v === 'number') o[k] = +v.toFixed(2); else if (typeof v === 'string' || typeof v === 'boolean') o[k] = v; else if (v && typeof v === 'object') o[k] = Object.keys(v).slice(0, 5).join('/'); } near.push([i, +d.toFixed(2), JSON.stringify(o)].join(' ')); break; } } }
  return { out, near };
}, [A, B]);
r.out.forEach(l => log(l)); log('boxes', r.near.length); r.near.slice(0, 40).forEach(l => log(l)); ok('done', true);
