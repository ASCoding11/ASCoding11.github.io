// Does a house or loft made from a list (chelsearows.js, chelsealofts.js) stand in, or in front of, a building somebody made by hand? node tests/play.js tests/chelsea-doubles.js
// It once hid the Flatiron and the Empire State Building. WRITE=1 adds what it finds to tools/landmarks/chelsea-others.json; run chelsea-rows.py and chelsea-lofts.py again after that.
const r = await ev(() => { const L = RP.Landmarks, V = RP.Villages, out = [], mine = [].concat(...V.CHLOFTS, ...V.CHELSEA, ...V.SOHO);
 const hand = L.list.filter(o => !/^(lofts|oldRows|soho)\d/.test(o.id)), boxes = [];
 for (const o of hand) { if (o.x < -1500 || o.x > 1900 || o.z < 700 || o.z > 4600) continue; const k = new L.Kit(null, 0); k.i = 0; k.seed = 7; try { o.shell(k); } catch (e) { continue; } boxes.push([o.id, k.solids.filter(s => s.y1 > 3 && s.y0 < 2 && s.hx > 1 && s.hz > 1), o.cut || []]); }
 for (const m of mine) { const P = m[3], n = P.length / 2; let hit = {}; const xs = P.filter((v, i) => i % 2 === 0), zs = P.filter((v, i) => i % 2); const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs); let N = 0;
  const inside = (x, z) => { let c = false; for (let i = 0, j = n - 1; i < n; j = i++) if ((P[i*2+1] > z) !== (P[j*2+1] > z) && x < (P[j*2] - P[i*2]) * (z - P[i*2+1]) / (P[j*2+1] - P[i*2+1]) + P[i*2]) c = !c; return c; };
  const pts = []; for (let a = 1; a < 8; a++) for (let b = 1; b < 8; b++) { const x = x0 + (x1 - x0) * a / 8, z = z0 + (z1 - z0) * b / 8; if (inside(x, z)) pts.push([x, z]); }
  for (const [id, S, cut] of boxes) { const c = pts.filter(([x, z]) => S.some(s => { const dx = x - s.x, dz = z - s.z, C = Math.cos(s.yaw || 0), D = Math.sin(s.yaw || 0); return Math.abs(dx * C - dz * D) < s.hx && Math.abs(dx * D + dz * C) < s.hz; })).length; const q = cut.some(c => Math.hypot(c[0] - m[1], c[1] - m[2]) < (c[2] || 2)); if (c > pts.length * 0.3 || q) out.push([m[0], m[1], m[2], id, Math.round(100 * c / (pts.length || 1)), q]); } }
 return out; });
r.forEach(x => log(JSON.stringify(x)));
if (process.env.WRITE) { const fs = await import('fs'), f = 'tools/landmarks/chelsea-others.json', old = JSON.parse(fs.readFileSync(f, 'utf8')); r.forEach(x => { if (!old.some(o => o[1] === x[1] && o[2] === x[2])) old.push(x.slice(0, 4)); }); fs.writeFileSync(f, '[\n' + old.map(o => JSON.stringify(o)).join(',\n') + '\n]\n'); }
ok('none of the houses and lofts made from lists stands in a building made by hand', !r.length);
