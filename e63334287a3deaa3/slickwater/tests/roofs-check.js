// The way over the roofs of Bayard Street (node tests/play.js tests/roofs-check.js): from the alley up to Fenn, over five roofs and down to the far corner, on foot; the fuses; the places
// LEG=up or LEG=down walks only half of it: run the two side by side
const leg = process.env.LEG || '';
await ev(async () => { await __RP__.start('new'); if (RP.Run.cur) RP.Run.quit(); await __RP__.go(1252, 4659, 0); RP.Yards.fast = true; for (let i = 0; i < 200 && RP.Yards.busy; i++) { __RP__.sim(1); await new Promise(q => setTimeout(q, 15)); }
  window.route = (pts, y) => { const P = RP.G.player; let k = 0, still = 0, bx = 0, bz = 0; if (y != null) { P.pos.set(pts[0][0], y, pts[0][1]); P.vel.set(0, 0, 0); P.fallStart = y; } for (let i = 0; i < 600 && k < pts.length && still < 30; i++) { const t = pts[k], d = Math.hypot(t[0] - P.pos.x, t[1] - P.pos.z); if (d < 0.35) { k++; continue; } P.yaw = Math.atan2(t[0] - P.pos.x, t[1] - P.pos.z); RP.Cam.reset(P); __RP__.move(0, Math.min(1, 0.75 + d * 0.4)); __RP__.sim(6); still = Math.hypot(P.pos.x - bx, P.pos.z - bz) < 0.04 ? still + 1 : 0; bx = P.pos.x; bz = P.pos.z; } __RP__.move(0, 0); return { got: k === pts.length, k, y: +P.pos.y.toFixed(2), x: +P.pos.x.toFixed(1), z: +P.pos.z.toFixed(1) }; };
  window.up = (x, z, yaw, n) => { const c = Math.cos(yaw), s = Math.sin(yaw), a = (p, q) => [x + p * c + q * s, z + q * c - p * s], r = [a(-2.4, 1.47)]; for (let i = 0; i < n; i++) { const u = i % 2 ? -1 : 1, l = i % 2 ? 0.53 : 1.47; r.push(a(u * 2.4, l)); if (i < n - 1) r.push(a(u * 2.4, i % 2 ? 1.47 : 0.53)); } return r; }; window.nd = (x, z) => { const p = RP.Sets.place(RP.Sets.get('noodle'), [x, z]); return [p.x, p.z]; }; });
const go = async (name, f, y) => { const r = await ev(f); log(name, JSON.stringify(r)); ok(name, r.got && Math.abs(r.y - y) < 0.3); };
let r = await ev(() => { const bad = []; let lost = 0; for (const n of ['noodle', 'roofline', 'roofdown']) { const S = RP.Sets.get(n); lost += S.L.H.filter(h => h.w < 0).length; for (const k in S.spots) { const p = S.spot(k), y = p.y || 0.17; if (RP.W.blocked(p.x, y + 0.06, p.z, 0.3, 1.8)) bad.push(n + ' ' + k); const g = RP.W.ground(p.x, p.z, y + 0.3).y; if (Math.abs(g - y) > 0.3) bad.push(n + ' ' + k + ' floor ' + g); } } return { bad, lost }; }); log(JSON.stringify(r)); ok('every place is free and on its floor', !r.bad.length && !r.lost);
if (leg !== 'down') {
await go('up the alley stairs', () => route([[1254.5, 4661.5]].concat(up(1266.52, 4659.42, 0.1566, 5)), 0.2), 17.3);
await go("over the wall to Fenn's roof", () => route([nd(2.4, 0.6), nd(2.4, -1.6), nd(-1, -8), nd(-6.2, -8), nd(-7.2, -7.6)]), 17.1);
await go('east over two roofs and up', () => route([nd(-6.2, -8), nd(-1, -8), nd(0, -6), [1267.6, 4652.92], [1271.2, 4652.32], [1280, 4651], [1282.3, 4652.3], [1286.5, 4651.8], [1287.5, 4654], [1290.6, 4656.6]].concat(up(1292.43, 4659.2, 1.675 - Math.PI, 2))), 23.9);
}
if (leg !== 'up') {
await go('over the planks', () => route([[1294.6, 4656.6], [1296.3, 4656.5], [1299.2, 4656.2], [1299.7, 4660.9], [1302.85, 4660.6], [1305.3, 4660.35], [1306.5, 4660.6], [1309, 4660.6]], 23.1), 17.6);
await go('down to the low roof', () => route(up(1311.5, 4658.06, 0.104 - Math.PI, 3).reverse().concat([[1312.5, 4652], [1313.3, 4647.6]])), 8.0);
await go('and down to the sidewalk', () => route(up(1314.92, 4650, 1.677, 3).reverse().concat([[1316.4, 4655]])), 0.15);
}
r = await ev(() => { const S = RP.Sets.get('noodle'), n = S.L.lit.length; RP.emit('lights', 'noodle', false); const off = S.L.lit.length; S.start(S); return { n, off, on: S.L.lit.length }; }); log(JSON.stringify(r)); ok('the fuses put the lamps out, a new start lights them', r.off < r.n && r.on === r.n);
