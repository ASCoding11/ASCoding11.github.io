// The fixed numbers of js/layout.js hold together: fields flat and dry, approaches clear, starts where they should be. node tests/layout.test.mjs
// checkLand(height, ok) does the ground part for any height function (terrain.js's own, too).
import { pathToFileURL } from 'node:url';
import { load } from './load.mjs';
export function checkLand(CW, height, ok) {
  const D = CW.DEG, worst = [];
  for (const id of CW.FIELD_IDS) { const f = CW.FIELDS[id]; let off = 0, where = '';
    for (let u = -f.pad.u; u <= f.pad.u; u += 20) for (const v of [-f.pad.v, -f.wid / 2, 0, f.wid / 2, f.pad.v]) { const p = f.at(u, v), d = Math.abs(height(p.x, p.z) - CW.padHeight(f, p.x, p.z)); if (d > off) { off = d; where = u + ',' + v; } }
    ok(off < 0.15, id + ' pad is off by ' + off.toFixed(2) + ' m at ' + where);
    for (const e of f.ends) { if (e.oneWay) continue; const s = Math.sin(e.hdg), c = -Math.cos(e.hdg), far = { merrin: 15000, alder: 8000, highstone: 7000, gannet: 9000 }[id]; let m = 1e9, at = 0;
      // the space from one degree under the slope, six degrees to each side, has no ground in it
      for (let d = 150; d < far; d += 100) for (const k of [-0.1, -0.05, 0, 0.05, 0.1]) { const y = e.aimElev + (d + f.aim) * Math.tan(e.gs - D) - Math.max(0, height(e.x - s * d - c * d * k, e.z - c * d + s * d * k)); if (y < m) { m = y; at = d; } }
      worst.push(id + ' ' + e.id + ': ' + m.toFixed(0) + ' m at ' + at); ok(m > 0, id + ' ' + e.id + ' approach is blocked: ' + m.toFixed(0) + ' m, ' + at + ' m out'); }
  }
  // climbing out at 3 degrees clears it (Highstone 20, downhill along the valley: level)
  for (const id of CW.FIELD_IDS) for (const e of CW.FIELDS[id].ends) { const f = CW.FIELDS[id]; if (f.ends[1].oneWay && !e.i) continue; const s = Math.sin(e.hdg), c = -Math.cos(e.hdg), a = f.ends[1].oneWay ? 0 : 3 * D; let m = 1e9; for (let d = f.len + 300; d < 7000; d += 100) m = Math.min(m, f.elev + (d - f.len * 0.6) * Math.tan(a) - Math.max(0, height(e.x + s * d, e.z + c * d))); ok(m > 0, id + ' ' + e.id + ' climb-out is blocked by ' + (-m).toFixed(0) + ' m'); }
  return worst;
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const CW = load(); let bad = 0; const ok = (c, s) => { if (!c) { bad++; console.log('FAIL ' + s); } };
  console.log('least height over ground, one degree under the slope:\n  ' + checkLand(CW, CW.roughHeight, ok).join('\n  '));
  for (const id of CW.FIELD_IDS) { const f = CW.FIELDS[id]; ok(CW.fieldSurface(f.x, f.z) === f.surface, id + ' surface'); ok(CW.shore(f.x, f.z) > 200, id + ' is too near the sea');
    for (const e of f.ends) ok(CW.shore(e.x, e.z) > 100, id + ' ' + e.id + ' is in the sea');
    for (const craft of CW.CRAFT_IDS) for (const start of ['runway', 'park', 'final', 'air']) { const p = CW.place({ craft, field: id, start }), h = CW.roughHeight(p.x, p.z), n = craft + ' ' + id + ' ' + start;
      if (p.ground) ok(Math.abs(p.y - h - CW.SPEC[craft].cgH) < 0.2 && CW.fieldSurface(p.x, p.z) === f.surface, n + ' is not on the ground there'); else ok(p.y > h + (start === 'air' ? 300 : 60), n + ' starts too low: ' + (p.y - h).toFixed(0)); } }
  // signs: right of the line, fly left; high, fly down
  { const e = CW.end('merrin', '27'), p = CW.place({ craft: 'isobar', field: 'merrin', runway: '27', start: 'final' }), q = CW.nav.approach(p, e); ok(Math.abs(q.loc) < 1e-6 && Math.abs(q.high) < 0.01 && q.ok, 'final is not on the ILS');
    const n = CW.nav.approach({ x: p.x, y: p.y + 100, z: p.z - 200 }, e); ok(n.across > 0 && n.loc < 0 && n.gs < 0, 'ILS signs (north of a westbound line is right of it)'); ok(CW.nav.papi(p, e) === 2 && CW.nav.papi({ x: p.x, y: p.y + 400, z: p.z }, e) === 4, 'PAPI'); }
  for (const id of CW.CRAFT_IDS) { const s = CW.SPEC[id]; console.log(id, 'stands', CW.deg(s.restPitch).toFixed(1), 'deg nose up, centre of mass', s.cgH.toFixed(2), 'm'); }
  // the shortcuts in shore, along and padAt answer exactly what the plain sums do
  { const L = CW.LAND, c01 = v => v < 0 ? 0 : v > 1 ? 1 : v, seg = (a, b, x, z) => { const ex = b[0] - a[0], ez = b[1] - a[1], t = c01(((x - a[0]) * ex + (z - a[1]) * ez) / (ex * ex + ez * ez)), dx = x - a[0] - ex * t, dz = z - a[1] - ez * t; return { t, d: dx * dx + dz * dz }; };
    const shape = (p, x, z) => { let best = 1e18, odd = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[j], b = p[i]; best = Math.min(best, seg(a, b, x, z).d); if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) odd = !odd; } return odd ? Math.sqrt(best) : -Math.sqrt(best); };
    const pad = (f, x, z) => { const q = f.uv(x, z), d = Math.hypot(Math.max(0, Math.abs(q.u) - f.pad.u), Math.max(0, Math.abs(q.v) - f.pad.v)); return d >= f.pad.blend ? 0 : 1 - CW.smooth(0, f.pad.blend, d); };
    const rnd = CW.rand(5), spots = [[0, 0, 70000], ...CW.FIELD_IDS.map(i => [CW.FIELDS[i].x, CW.FIELDS[i].z, 6000])]; let off = 0;
    for (let n = 0; n < 60000; n++) { const [mx, mz, w] = spots[n % 5], x = mx + (rnd() - 0.5) * w, z = mz + (rnd() - 0.5) * w, h = CW.roughHeight(x, z), s = Math.max(shape(L.coast, x, z), ...L.isles.map(i => shape(i.pts, x, z))); let bad = CW.shore(x, z) !== s || s < 0 && h !== Math.max(-60, s * 0.035 - 0.6);
      for (const p of [L.river, L.valley, L.massif]) { let b = null, k = 0; for (let i = 1; i < p.length; i++) { const q = seg(p[i - 1], p[i], x, z); if (!b || q.d < b.d) { b = q; k = i; } } const A = p[k - 1], B = p[k], q = CW.along(p, x, z); if (q.d !== Math.sqrt(b.d) || q.a !== A[2] + (B[2] - A[2]) * b.t || q.b !== A[3] + (B[3] - A[3]) * b.t) bad = true; }
      for (const id of CW.FIELD_IDS) if (CW.padAt(CW.FIELDS[id], x, z) !== pad(CW.FIELDS[id], x, z)) bad = true; if (bad) off++; }
    ok(!off, 'the land is not what the plain sums say at ' + off + ' of 60000 spots'); }
  let t = performance.now(); for (let i = 0; i < 100000; i++) CW.roughHeight((i * 7919) % 50000 - 25000, (i * 104729) % 50000 - 25000); console.log('roughHeight ' + ((performance.now() - t) / 100).toFixed(1) + ' us');
  let top = 0; for (let x = -24000; x < 24000; x += 200) for (let z = -24000; z < 24000; z += 200) top = Math.max(top, CW.roughHeight(x, z)); console.log('highest ground ' + top.toFixed(0) + ' m');
  for (const id of CW.FIELD_IDS) for (const e of CW.FIELDS[id].ends) console.log(id, e.id, 'thr', e.x.toFixed(0), e.z.toFixed(0), 'hdg', CW.deg(e.hdg).toFixed(0), 'elev', e.elev, 'aim', e.aimX.toFixed(0), e.aimZ.toFixed(0), e.aimElev.toFixed(1));
  console.log(bad ? bad + ' failed' : 'layout ok'); process.exitCode = bad ? 1 : 0;
}
