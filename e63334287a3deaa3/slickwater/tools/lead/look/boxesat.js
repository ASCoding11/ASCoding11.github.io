// what solid boxes lie near a point: AT="x,z,r;…" [KIND=yard]
const T = (process.env.AT || '598,-443,20').split(';').map((s) => s.split(',').map(Number)), KIND = process.env.KIND || '';
await ev(async () => { RP._noDraw = true; await __RP__.start('new'); });
for (const t of T) {
  await ev(async (t) => { await __RP__.go(t[0] - 8, t[1], 1.57); __RP__.sim(40); }, t);
  const r = await ev(([t, KIND]) => { const out = []; for (const b of RP.W.boxes) { if (!b || KIND && b.kind !== KIND) continue; const R = Math.hypot(b.hx || 0, b.hz || 0); const c = Math.cos(b.yaw || 0), s = Math.sin(b.yaw || 0), dx = t[0] - b.x, dz = t[1] - b.z, u = dx * c - dz * s, w = dx * s + dz * c; const du = Math.max(0, Math.abs(u) - (b.hx || 0)), dw = Math.max(0, Math.abs(w) - (b.hz || 0)); if (Math.hypot(du, dw) > t[2]) continue; const o = {}; for (const k in b) { const v = b[k]; if (typeof v === 'number') o[k] = +v.toFixed(2); else if (typeof v === 'string' || typeof v === 'boolean') o[k] = v; else if (v && typeof v === 'object') o[k] = v.id || v.name || (v.lot && (v.lot.id || v.lot.k)) || 'obj'; } out.push(o); } return out; }, [t, KIND]);
  log(t.join(','), r.length); r.slice(0, 40).forEach((o) => log('  ', JSON.stringify(o)));
  const l = await ev((t) => { const Y = RP.Yards || {}, out = []; for (const k in Y) if (Y[k] && typeof Y[k] === 'object') out.push(k + ':' + (Array.isArray(Y[k]) ? Y[k].length : Object.keys(Y[k]).length)); return out.join(' '); }, t); log(l);
}
