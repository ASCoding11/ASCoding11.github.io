// Solid boxes that stand up out of the building they belong to: on a lower roof one would bump into thin air (node tests/play.js tests/landmarks-air.js; FILES=midtown,midwest limits it)
const r = await ev(async files => {
  await __RP__.start('new'); if (RP.Run.cur) RP.Run.quit(); const L = RP.Landmarks, out = [];
  L.list.forEach(o => {
    if (files && files.indexOf(o.file) < 0 || /^rails/.test(o.id)) return; const k = new L.Kit(null, 0); k.i = 0; k.seed = 7; try { k.at(); o.shell(k); } catch (e) { return; } const P = k.P, X = k.X, H = {}, E = 1;
    for (let i = 0; i < X.length; i += 3) {
      const a = X[i] * 3, b = X[i + 1] * 3, c = X[i + 2] * 3, ax = P[a], az = P[a + 2], bx = P[b], bz = P[b + 2], cx = P[c], cz = P[c + 2], D = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz), y = Math.max(P[a + 1], P[b + 1], P[c + 1]); if (Math.abs(D) < 0.02) continue;
      for (let x = Math.ceil(Math.min(ax, bx, cx) / E) * E; x <= Math.max(ax, bx, cx); x += E) for (let z = Math.ceil(Math.min(az, bz, cz) / E) * E; z <= Math.max(az, bz, cz); z += E) { const u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / D, v = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / D; if (u >= -0.01 && v >= -0.01 && u + v <= 1.01) { const q = x + ',' + z; if (!(H[q] >= y)) H[q] = y; } }
    }
    k.solids.forEach(b => {
      const s = Math.sin(b.yaw || 0), c = Math.cos(b.yaw || 0); let n = 0, bad = 0, low = 1e9, at = null; if (b.hx * b.hz < 6 || b.y1 - b.y0 < 4) return;
      for (let u = -b.hx + 1; u <= b.hx - 1; u += 2) for (let v = -b.hz + 1; v <= b.hz - 1; v += 2) { const x = b.x + u * c + v * s, z = b.z - u * s + v * c, h = H[Math.round(x) + ',' + Math.round(z)]; n++; if (h != null && h < b.y1 - 5 && h > 3) { bad++; if (h < low) { low = h; at = [Math.round(x), Math.round(z)]; } } }
      if (bad * 4 > 60 && bad / n > 0.08) out.push({ id: o.id, file: o.file, top: Math.round(b.y1), over: Math.round(low), m2: bad * 4, at });
    });
  });
  return out.sort((a, b) => (b.top - b.over) * b.m2 - (a.top - a.over) * a.m2);
}, process.env.FILES ? process.env.FILES.split(',') : null);
r.forEach(q => log(`${q.id} (${q.file}): a box ${q.top} m high over a roof of ${q.over} m, ${q.m2} m2, at ${q.at}`)); const SLOPES = ['west57_9', 'graceBuilding', 'iac', 'crown730'];   // (fronts that lean back: a box cannot follow them)
ok('no box stands in the air over a roof', !r.some(q => SLOPES.indexOf(q.id) < 0));
log(await ev(() => { const L = RP.Landmarks; let t = performance.now(), n = 0; L.list.forEach(o => { const k = new L.Kit(null, 0); k.i = 0; try { o.shell(k); n += k.solids.length; } catch (e) {} }); return `${L.trimmed} boxes cut to their roofs, ${n} boxes in all, every shell in ${Math.round(performance.now() - t)} ms`; }));
