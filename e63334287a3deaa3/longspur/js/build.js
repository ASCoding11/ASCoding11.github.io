/*
 * Longspur: everything people built. A small kit (boxes, roofs, windows, porches, fences, barrels, tents...) writes
 * into a handful of big meshes per place, so a whole town is a few draw calls: 'wood' (painted boards: one plank
 * picture multiplied by each vertex's colour), 'glass', 'lit' (windows and lanterns that glow at night) and 'sign'
 * (one sheet with every painted sign). Buildings are solid (LS.col boxes) with porches you can stand on (LS.col floors);
 * shops are used from the porch, at the door.
 *
 *   LS.town.shops   [{ id, name, x, y, z, a }]   doors you can trade or talk at (see hud.js / story.js)
 *   LS.town.spots   { name: [{ x, y, z, a }] }   where people stand, horses are tied, bandits camp, loot sits
 *   LS.town.fires   [{ x, y, z }]                camp fires (fx.js lights them)      LS.town.lamps  street lanterns
 *
 * Layouts are at the bottom: Longspur (Main Street runs east-west through 0, 0), the depot and the railway, the two
 * bridges, Halloran Ranch, Pewter Mine, Hollow Rock, Dry Wells and four camps.
 */
(function () {
'use strict';
const LS = window.LS, T = LS.T, MK = LS.MK, { clamp, lerp } = LS, gfx = LS.gfx, land = LS.land, col = LS.col;
const town = LS.town = { loose: [], shops: [], spots: {}, fires: [], lamps: [] };
const rgb = (h) => (Array.isArray(h) ? h : MK.rgb(h));
const spot = (k, x, y, z, a, more) => { (town.spots[k] = town.spots[k] || []).push(Object.assign({ x, y, z, a: a || 0 }, more)); };

// ---------- the kit ----------
let bufs = null, tf = { x: 0, y: 0, z: 0, c: 1, s: 0 }, rnd = LS.rand(1);
function begin() { bufs = {}; }
function buf(m) { return bufs[m] || (bufs[m] = { p: [], n: [], c: [], u: [], i: [] }); }
function at(x, y, z, a) { tf = { x, y, z, c: Math.cos(a || 0), s: Math.sin(a || 0), a: a || 0 }; }
const wx = (x, z) => tf.x + x * tf.c - z * tf.s, wz = (x, z) => tf.z + x * tf.s + z * tf.c;
function vert(b, x, y, z, nx, ny, nz, c, u, v) { b.p.push(wx(x, z), tf.y + y, wz(x, z)); b.n.push(nx * tf.c - nz * tf.s, ny, nx * tf.s + nz * tf.c); b.c.push(c[0], c[1], c[2]); b.u.push(u, v); return b.p.length / 3 - 1; }
// a flat four-sided piece; corners counter-clockwise seen from its front. uv: metres / 2 unless given
function quad(m, a, b2, c, d, colr, uv) {
  const b = buf(m), ux = b2[0] - a[0], uy = b2[1] - a[1], uz = b2[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
  const lu = Math.hypot(ux, uy, uz) / 2, lv = Math.hypot(vx, vy, vz) / 2, o = uv ? 0 : rnd() * 7, t = uv || [o, o, o + lu, o + lv], sw = !uv && tf.vert;
  const i = vert(b, a[0], a[1], a[2], nx, ny, nz, colr, sw ? t[1] : t[0], sw ? t[0] : t[1]); vert(b, b2[0], b2[1], b2[2], nx, ny, nz, colr, sw ? t[1] : t[2], sw ? t[2] : t[1]); vert(b, c[0], c[1], c[2], nx, ny, nz, colr, sw ? t[3] : t[2], sw ? t[2] : t[3]); vert(b, d[0], d[1], d[2], nx, ny, nz, colr, sw ? t[3] : t[0], sw ? t[0] : t[3]);
  b.i.push(i, i + 1, i + 2, i, i + 2, i + 3);
}
function tri(m, a, b2, c, colr) { const b = buf(m), ux = b2[0] - a[0], uy = b2[1] - a[1], uz = b2[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; const o = rnd() * 5, i = vert(b, a[0], a[1], a[2], nx, ny, nz, colr, o, o); vert(b, b2[0], b2[1], b2[2], nx, ny, nz, colr, o + Math.hypot(ux, uy, uz) / 2, o); vert(b, c[0], c[1], c[2], nx, ny, nz, colr, o + Math.hypot(ux, uz) / 4, o + Math.abs(vy) / 2); b.i.push(i, i + 1, i + 2); }
const shade = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
// a box by its centre and size; `vert` in the last argument turns the boards upright
function box(m, cx, cy, cz, sx, sy, sz, colr, up) {
  const x0 = cx - sx / 2, x1 = cx + sx / 2, y0 = cy - sy / 2, y1 = cy + sy / 2, z0 = cz - sz / 2, z1 = cz + sz / 2, c = shade(colr, 0.93 + 0.14 * rnd()); tf.vert = !!up;
  quad(m, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], c); quad(m, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], c);
  quad(m, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], c); quad(m, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], c);
  quad(m, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], shade(c, 1.05)); quad(m, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], shade(c, 0.7)); tf.vert = false;
}
// an upright (or, with axis 'x' / 'z', lying) cylinder
function cyl(m, cx, cy, cz, r0, r1, h, sides, colr, axis) {
  const P = (a, r, t) => { const ca = Math.cos(a) * r, sa = Math.sin(a) * r; return axis === 'x' ? [cx + t, cy + ca, cz + sa] : axis === 'z' ? [cx + ca, cy + sa, cz + t] : [cx + ca, cy + t, cz + sa]; };
  for (let k = 0; k < sides; k++) { const a = k / sides * LS.TAU, b = (k + 1) / sides * LS.TAU, c = shade(colr, 0.88 + 0.2 * rnd()); tf.vert = true;
    if (axis) quad(m, P(a, r0, -h / 2), P(a, r1, h / 2), P(b, r1, h / 2), P(b, r0, -h / 2), c); else quad(m, P(b, r0, -h / 2), P(a, r0, -h / 2), P(a, r1, h / 2), P(b, r1, h / 2), c);
    if (axis) { tri(m, P(0, 0, h / 2), P(b, r1, h / 2), P(a, r1, h / 2), shade(colr, 0.8)); tri(m, P(0, 0, -h / 2), P(a, r0, -h / 2), P(b, r0, -h / 2), shade(colr, 0.8)); } else tri(m, P(0, 0, h / 2), P(a, r1, h / 2), P(b, r1, h / 2), shade(colr, 0.86)); } tf.vert = false;
}
// a window on a wall facing +z (dir 0), -z (1), +x (2) or -x (3)
function win(cx, cy, cz, w, h, dir, lit, trim) {
  const m = lit ? 'lit' : 'glass', g = [1, 1, 1], f = 0.09, e = 0.05, ax = dir < 2, sg = dir % 2 ? -1 : 1, P = (u, v, o) => (ax ? [cx + u * sg, cy + v, cz + o * sg] : [cx + o * sg, cy + v, cz - u * sg]);
  const k = Math.floor(rnd() * 4) / 4; quad(m, P(-w / 2, -h / 2, 0.015), P(w / 2, -h / 2, 0.015), P(w / 2, h / 2, 0.015), P(-w / 2, h / 2, 0.015), g, [k + 0.004, 0, k + 0.246, 1]);
  const bar = (u, v, su, sv) => { if (ax) box('wood', cx + u * sg, cy + v, cz + e * sg, su, sv, e * 2, trim); else box('wood', cx + e * sg, cy + v, cz - u * sg, e * 2, sv, su, trim); };
  bar(0, h / 2 + f / 2, w + f * 2, f); bar(0, -h / 2 - f / 2, w + f * 2.6, f * 1.2); bar(-w / 2 - f / 2, 0, f, h); bar(w / 2 + f / 2, 0, f, h); bar(0, 0, 0.035, h); bar(0, 0.04, w, 0.035);
}
function door(cx, base, cz, w, h, dir, colr, trim) {
  const ax = dir < 2, sg = dir % 2 ? -1 : 1, f = 0.1, bar = (u, v, su, sv, c, o) => { if (ax) box('wood', cx + u * sg, base + v, cz + o * sg, su, sv, 0.08, c, true); else box('wood', cx + o * sg, base + v, cz - u * sg, 0.08, sv, su, c, true); };
  bar(0, h / 2, w, h, colr, 0.02); bar(-w / 2 - f / 2, h / 2, f, h + f, trim, 0.05); bar(w / 2 + f / 2, h / 2, f, h + f, trim, 0.05); bar(0, h + f / 2, w + f * 2, f, trim, 0.05); bar(0, h * 0.62, w * 0.72, h * 0.5, shade(colr, 0.8), 0.045); bar(0, h * 0.18, w * 0.72, h * 0.24, shade(colr, 0.8), 0.045);
}
// the painted signs: one sheet, 4 x 8 boards
const SIGNS = ['SHERIFF', 'CINDER BANK', 'MERCANTILE', 'THE BRASS RAIL', 'HOTEL MARIGOLD', 'BARBER & BATHS', 'GUNSMITH', 'ASSAY OFFICE', 'TELEGRAPH', 'LAND OFFICE', 'DOCTOR', 'LIVERY & FEED', 'BLACKSMITH', 'BAKERY', 'DRY GOODS', 'THE LEDGER', 'BOOTS & SADDLES', 'UNDERTAKER', 'FEED & SEED', 'SCHOOL', 'LONGSPUR', 'DRY WELLS', 'HALLORAN', 'PEWTER MINE CO.', 'SALOON', 'STAGE LINE', 'WANTED', 'ROOMS', 'KEEP OUT', 'FREIGHT', 'BATHS 10c', 'HAY'];
const BOARD = [['#e9dfc6', '#2a2019'], ['#2d2a26', '#e6c56a'], ['#7b2e22', '#f0e4c8'], ['#27403a', '#efe2bd'], ['#d9b54a', '#2a2019'], ['#f0e9da', '#7b2e22']];
async function signSheet() {
  try { await Promise.race([document.fonts.load('64px Rye'), new Promise((r) => setTimeout(r, 1800))]); } catch (e) {}
  return gfx.pic(2048, 1024, (g) => { SIGNS.forEach((s, i) => { const x = (i % 4) * 512, y = (i >> 2) * 128, bc = BOARD[i % BOARD.length]; g.fillStyle = bc[0]; g.fillRect(x, y, 512, 128); const r = LS.rand(i + 5);
      g.globalAlpha = 0.1; for (let k = 0; k < 60; k++) { g.fillStyle = r() < 0.5 ? '#000' : '#fff'; g.fillRect(x, y + r() * 128, 512, 1 + r() * 2); } g.globalAlpha = 1;
      g.strokeStyle = bc[1]; g.lineWidth = 5; g.strokeRect(x + 10, y + 10, 492, 108); g.lineWidth = 1.5; g.strokeRect(x + 19, y + 19, 474, 90);
      g.fillStyle = bc[1]; g.textAlign = 'center'; g.textBaseline = 'middle'; let size = 70; g.font = size + 'px Rye, Georgia, serif'; while (g.measureText(s).width > 440 && size > 20) { size -= 3; g.font = size + 'px Rye, Georgia, serif'; } g.fillText(s, x + 256, y + 68);
      g.globalAlpha = 0.16; for (let k = 0; k < 30; k++) { g.fillStyle = bc[0]; g.fillRect(x + r() * 512, y + r() * 128, 3 + r() * 26, 1 + r() * 3); } g.globalAlpha = 1; }); });
}
function sign(name, cx, cy, cz, w, dir) {
  const i = SIGNS.indexOf(name); if (i < 0) return; const h = w / 4, u0 = (i % 4) / 4, v1 = 1 - (i >> 2) / 8, v0 = v1 - 1 / 8, ax = dir < 2, sg = dir % 2 ? -1 : 1, P = (u, v, o) => (ax ? [cx + u * sg, cy + v, cz + o * sg] : [cx + o * sg, cy + v, cz - u * sg]);
  quad('sign', P(-w / 2, -h / 2, 0.06), P(w / 2, -h / 2, 0.06), P(w / 2, h / 2, 0.06), P(-w / 2, h / 2, 0.06), [1, 1, 1], [u0 + 0.002, v0 + 0.002, u0 + 0.248, v1 - 0.002]);
  if (ax) box('wood', cx, cy, cz, w + 0.1, h + 0.1, 0.08, rgb('#4a3b2e')); else box('wood', cx, cy, cz, 0.08, h + 0.1, w + 0.1, rgb('#4a3b2e'));
}
// a roof with its ridge along x (the eaves face the street) or along z (a gable faces the street)
function roofX(w, d, y, rise, over, colr, wall) { const x = w / 2 + over, zf = over, zb = -d - over, zr = -d / 2, yr = y + rise, ye = y - rise * over / (d / 2); tf.vert = true;
  quad('wood', [-x, ye, zf], [x, ye, zf], [x, yr, zr], [-x, yr, zr], colr); quad('wood', [x, ye, zb], [-x, ye, zb], [-x, yr, zr], [x, yr, zr], colr); tf.vert = false;
  if (wall) { tri('wood', [w / 2, y, 0], [w / 2, y, -d], [w / 2, yr, zr], wall); tri('wood', [-w / 2, y, -d], [-w / 2, y, 0], [-w / 2, yr, zr], wall); } }
function roofZ(w, d, y, rise, over, colr, wall, gambrel) { const x = w / 2 + over, zf = over, zb = -d - over, yr = y + rise, ye = y - rise * over / (w / 2); tf.vert = true;
  if (gambrel) { const xk = w * 0.28, yk = y + rise * 0.62; quad('wood', [-x, ye, zf], [-xk, yk, zf], [-xk, yk, zb], [-x, ye, zb], colr); quad('wood', [-xk, yk, zf], [0, yr, zf], [0, yr, zb], [-xk, yk, zb], colr); quad('wood', [xk, yk, zf], [x, ye, zf], [x, ye, zb], [xk, yk, zb], colr); quad('wood', [0, yr, zf], [xk, yk, zf], [xk, yk, zb], [0, yr, zb], colr); tf.vert = false;
    if (wall) for (const z of [0, -d]) { const f = z === 0; const A = [-w / 2, y, z], Bq = [w / 2, y, z], C = [xk, yk, z], D = [-xk, yk, z], E = [0, yr, z]; if (f) { quad('wood', A, Bq, C, D, wall); tri('wood', D, C, E, wall); } else { quad('wood', Bq, A, D, C, wall); tri('wood', C, D, E, wall); } } return; }
  quad('wood', [-x, ye, zf], [0, yr, zf], [0, yr, zb], [-x, ye, zb], colr); quad('wood', [0, yr, zf], [x, ye, zf], [x, ye, zb], [0, yr, zb], colr); tf.vert = false;
  if (wall) { tri('wood', [-w / 2, y, 0], [w / 2, y, 0], [0, yr, 0], wall); tri('wood', [w / 2, y, -d], [-w / 2, y, -d], [0, yr, -d], wall); } }
const FH = 3.15, BASE = 0.3;
/* One building. s: { x, z, a, w, d, floors, style ('false' a tall false front | 'gable' | 'gableZ' | 'barn' | 'flat' | 'shed' open-fronted),
   col, trim, roof, sign, porch (depth, 0 for none), balcony, lit (chance a window glows at night), shop, solid } */
function building(s) {
  const y0 = s.y != null ? s.y : land.h(s.x, s.z), fl = s.floors || 1, w = s.w, d = s.d, H = BASE + FH * fl, c = rgb(s.col), trim = rgb(s.trim || '#e4dcc8'), rc = rgb(s.roof || '#57493c'), pd = s.porch == null ? 2.4 : s.porch, lit = s.lit == null ? 0.45 : s.lit;
  rnd = LS.rand(Math.round(s.x * 31 + s.z * 17) + 99); at(s.x, y0, s.z, s.a);
  const open = s.style === 'shed', up = s.style === 'barn' || s.board;
  if (open) { for (const sx of [-1, 1]) box('wood', sx * (w / 2 - 0.08), H / 2, -d / 2, 0.16, H, d, c, true); box('wood', 0, H / 2, -d + 0.08, w, H, 0.16, c, true); for (let k = 0; k <= 2; k++) box('wood', -w / 2 + 0.12 + k * (w - 0.24) / 2, H / 2, -0.1, 0.2, H, 0.2, trim); }
  else box('wood', 0, (H - 1.4) / 2, -d / 2, w, H + 1.4, d, c, up);
  if (!open) { for (const sx of [-1, 1]) for (const sz of [0.01, -d - 0.01]) box('wood', sx * (w / 2 + 0.01), H / 2, sz, 0.17, H, 0.17, trim, true); box('wood', 0, BASE * 0.5 - 0.2, 0.03, w + 0.12, BASE + 0.4, 0.1, shade(trim, 0.7)); }
  if (s.style === 'false') { const ff = 1.5 + (fl > 1 ? 0.3 : 0); box('wood', 0, H + ff / 2, 0.05, w + 0.2, ff, 0.16, c); box('wood', 0, H + ff + 0.09, 0.12, w + 0.55, 0.18, 0.42, trim); box('wood', 0, H + ff - 0.2, 0.15, w + 0.3, 0.1, 0.24, trim); roofZ(w, d, H, w * 0.16, 0.25, rc, c); }
  else if (s.style === 'gableZ') roofZ(w, d, H, w * (s.pitch || 0.42), 0.4, rc, c);
  else if (s.style === 'barn') roofZ(w, d, H, w * 0.5, 0.45, rc, c, true);
  else if (s.style === 'flat') { for (const q of [[0, 0.05, w + 0.3, 0.3], [0, -d - 0.05, w + 0.3, 0.3]]) box('wood', q[0], H + 0.25, q[1], q[2], 0.5, q[3], c); for (const sx of [-1, 1]) box('wood', sx * (w / 2 + 0.05), H + 0.25, -d / 2, 0.3, 0.5, d, c); quad('wood', [-w / 2, H + 0.05, 0], [w / 2, H + 0.05, 0], [w / 2, H + 0.05, -d], [-w / 2, H + 0.05, -d], rc); for (let k = 0; k < Math.round(w / 2.2); k++) cyl('wood', -w / 2 + 1.1 + k * 2.2, H - 0.25, 0.35, 0.09, 0.09, 0.9, 6, rgb('#6b5240'), 'z'); }
  else roofX(w, d, H, d * (s.pitch || 0.3), 0.45, rc, c);
  // openings on the front
  const dw = s.style === 'barn' || s.wide ? 2.6 : 1.15, dh = s.style === 'barn' ? 3.0 : 2.25, dx = s.doorX || 0;
  if (!open) { door(dx, BASE, 0, dw, dh, 0, rgb(s.doorCol || '#5a4636'), trim); if (dw > 2) box('wood', dx, BASE + dh / 2, 0.07, 0.06, dh, 0.03, trim);
    const n = Math.max(0, Math.floor((w - dw - 1.6) / 2.5)), ww = s.shopWin ? 1.7 : 1.05; if (s.style !== 'barn') for (let k = 0; k < n; k++) { const side = k % 2 ? 1 : -1, x = dx + side * (dw / 2 + 0.9 + ww / 2 + Math.floor(k / 2) * (ww + 0.9)); if (Math.abs(x) + ww / 2 < w / 2 - 0.3) win(x, BASE + 1.55, 0, ww, 1.5, 0, rnd() < lit, trim); }
    for (let f = 1; f < fl; f++) { const m = Math.max(2, Math.floor(w / 3)); for (let k = 0; k < m; k++) win(-w / 2 + (k + 0.5) * w / m, BASE + FH * f + 1.45, 0, 0.95, 1.45, 0, rnd() < lit, trim); }
    if (s.style === 'barn') { win(0, H + w * 0.2, 0, 1.2, 1.2, 0, false, trim); }
    for (let f = 0; f < fl; f++) { const m = Math.max(1, Math.floor(d / 4.5)); for (let k = 0; k < m; k++) { const z = -(k + 0.5) * d / m; if (rnd() < 0.8) win(w / 2, BASE + FH * f + 1.5, z, 1.0, 1.4, 2, rnd() < lit, trim); if (rnd() < 0.8) win(-w / 2, BASE + FH * f + 1.5, z, 1.0, 1.4, 3, rnd() < lit, trim); } }
    if (rnd() < 0.6 && d > 6) win((rnd() - 0.5) * w * 0.5, BASE + 1.5, -d, 1.0, 1.4, 1, rnd() < lit, trim); }
  if (s.sign) { if (s.style === 'false') sign(s.sign, 0, H + 0.8, 0.16, Math.min(w - 1, 6.4), 0); else if (pd > 0) sign(s.sign, 0, BASE + FH + 0.1, pd + 0.34, Math.min(w - 1.5, 4.4), 0); else sign(s.sign, 0, BASE + dh + 0.6, 0.1, Math.min(w - 1.5, 3.6), 0); }
  // porch, and a balcony over it on two floors
  if (pd > 0) { const pw = s.porchW || w; box('wood', 0, BASE - 0.06, pd / 2, pw, 0.12, pd, rgb('#8a765f')); box('wood', 0, BASE / 2 - 0.25, pd - 0.05, pw, BASE + 0.4, 0.08, rgb('#6f5d4b'));
    const np = Math.max(2, Math.ceil(pw / 2.7) + 1), top = BASE + FH * (s.balcony && fl > 1 ? 2 : 1) - 0.15;
    for (let k = 0; k < np; k++) { const x = -pw / 2 + 0.14 + k * (pw - 0.28) / (np - 1); box('wood', x, (BASE + top) / 2, pd - 0.14, 0.13, top - BASE, 0.13, trim, true); }
    box('wood', 0, top - 0.02, pd - 0.14, pw, 0.16, 0.14, trim); tf.vert = true; quad('wood', [-pw / 2 - 0.25, top + 0.02, pd + 0.4], [pw / 2 + 0.25, top + 0.02, pd + 0.4], [pw / 2 + 0.25, top + 0.62, 0.02], [-pw / 2 - 0.25, top + 0.62, 0.02], rc); tf.vert = false;
    if (s.balcony && fl > 1) { const by = BASE + FH; box('wood', 0, by - 0.06, pd / 2, pw, 0.12, pd, rgb('#8a765f')); box('wood', 0, by + 0.95, pd - 0.12, pw, 0.08, 0.1, trim); box('wood', 0, by + 0.2, pd - 0.12, pw, 0.06, 0.06, trim); for (let x = -pw / 2 + 0.3; x < pw / 2; x += 0.42) box('wood', x, by + 0.5, pd - 0.12, 0.05, 0.86, 0.05, trim); door(dx, by, 0, 1.0, 2.1, 0, rgb('#5a4636'), trim); }
    box('wood', dx, BASE * 0.33, pd + 0.2, Math.max(2, dw + 0.8), BASE * 0.66, 0.4, rgb('#7d6a56')); box('wood', dx, BASE * 0.16, pd + 0.56, Math.max(2, dw + 0.8), BASE * 0.33, 0.36, rgb('#7d6a56'));
    col.floor(wx(0, pd / 2 + 0.3), wz(0, pd / 2 + 0.3), pw / 2 + 0.1, pd / 2 + 0.4, tf.a, y0 + BASE, 'wood'); }
  if (s.chimney) { box('wood', w * 0.3, H + 1.2, -d * 0.6, 0.7, 2.6, 0.7, rgb('#7c7068')); }
  if (s.steeple) { box('wood', 0, H + 2.4, -1.6, 2.6, 4.8, 2.6, c); const yb = H + 4.8; for (let k = 0; k < 4; k++) { const A = [[-1.5, yb, -0.1], [1.5, yb, -0.1], [1.5, yb, -3.1], [-1.5, yb, -3.1]], p = A[k], q = A[(k + 1) % 4]; tri('wood', p, q, [0, yb + 3.4, -1.6], rc); } box('wood', 0, yb + 4.2, -1.6, 0.12, 1.5, 0.12, trim); box('wood', 0, yb + 4.45, -1.6, 0.8, 0.12, 0.12, trim); win(0, H + 2.9, -0.3, 0.9, 1.5, 0, false, trim); }
  if (s.solid !== false) { if (open) { col.box(wx(-w / 2 + 0.08, -d / 2), wz(-w / 2 + 0.08, -d / 2), 0.12, d / 2, tf.a, y0 - 2, y0 + H, 'wood'); col.box(wx(w / 2 - 0.08, -d / 2), wz(w / 2 - 0.08, -d / 2), 0.12, d / 2, tf.a, y0 - 2, y0 + H, 'wood'); col.box(wx(0, -d + 0.08), wz(0, -d + 0.08), w / 2, 0.12, tf.a, y0 - 2, y0 + H, 'wood'); } else col.box(wx(0, -d / 2), wz(0, -d / 2), w / 2, d / 2, tf.a, y0 - 2, y0 + H + 3, 'wood'); }
  const door3 = { id: s.shop, name: s.sign, x: wx(dx, pd > 0 ? pd * 0.45 : 0.9), y: y0 + (pd > 0 ? BASE : 0), z: wz(dx, pd > 0 ? pd * 0.45 : 0.9), a: tf.a };
  if (s.shop) town.shops.push(door3); if (pd > 0 && !open) { spot('porch', wx(-w * 0.3, pd * 0.5), y0 + BASE, wz(-w * 0.3, pd * 0.5), tf.a); spot('porch', wx(w * 0.3, pd * 0.5), y0 + BASE, wz(w * 0.3, pd * 0.5), tf.a); }
  s.y0 = y0; s.H = H; return door3;
}
// ---------- props ----------
const WOOD = '#7a6652', DARK = '#4c3d31', PALE = '#a39178', IRON = '#34302d';
function fence(pts, rails, h, closed) { const c = rgb(PALE); for (let i = 0; i < pts.length - (closed ? 0 : 1); i++) { const a = pts[i], b = pts[(i + 1) % pts.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 2.6)), ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
    for (let k = 0; k < n; k++) { const x = lerp(a[0], b[0], k / n), z = lerp(a[1], b[1], k / n), y = land.h(x, z), x2 = lerp(a[0], b[0], (k + 1) / n), z2 = lerp(a[1], b[1], (k + 1) / n), y2 = land.h(x2, z2); at(x, y, z, 0); box('wood', 0, h / 2 - 0.2, 0, 0.13, h + 0.4, 0.13, c, true);
      at((x + x2) / 2, (y + y2) / 2, (z + z2) / 2, ang); for (let r = 0; r < rails; r++) box('wood', 0, h * (0.32 + 0.62 * r / Math.max(1, rails - 1)), 0, L / n + 0.1, 0.1, 0.045, shade(c, 0.9 + 0.2 * rnd())); }
    col.box((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, L / 2, 0.09, ang, land.h(a[0], a[1]) - 1, land.h(a[0], a[1]) + h, 'wood'); }
  if (!closed) { const e = pts[pts.length - 1]; at(e[0], land.h(e[0], e[1]), e[1], 0); box('wood', 0, h / 2 - 0.2, 0, 0.13, h + 0.4, 0.13, c, true); } }
// Barrels and crates are not part of the town's big meshes: each can be shot, knocked over and rolled about (loose.js draws
// and moves them). town.loose: { kind, x, y (of its underside), z, a, s (size of a crate), col (what stops people and bullets) }
function barrel(x, z, y) { const y0 = y == null ? land.h(x, z) : y; town.loose.push({ kind: 'barrel', x, y: y0, z, a: rnd() * 6, s: 1, col: col.circle(x, z, 0.33, y0 - 0.5, y0 + 0.92, 'wood') }); return y0 + 0.9; }
function crate(x, z, s, y, rot) { const y0 = y == null ? land.h(x, z) : y, a = rot == null ? rnd() * 6 : rot; town.loose.push({ kind: 'crate', x, y: y0, z, a, s, col: col.box(x, z, s / 2, s / 2, a, y0 - (y == null ? 0.5 : 0), y0 + s, 'wood') }); return y0 + s; }
function bottles(x, y, z, n) { for (let k = 0; k < n; k++) { const a = rnd() * 6, r = n > 1 ? 0.13 + rnd() * 0.05 : rnd() * 0.08, b = k * LS.TAU / n + rnd() * 0.6; town.loose.push({ kind: 'bottle', x: x + Math.cos(b) * r, y, z: z + Math.sin(b) * r, a, s: 1, col: null }); } }
// their shapes, about the middle of each: a barrel 0.9 m tall with a belly, and a crate 1 m each way with corner posts and battens
town.looseShapes = function () {
  const keep = bufs, out = {}, took = () => { const g = geometry(bufs.wood); bufs = {}; return g; }; bufs = {}; at(0, 0, 0, 0);
  const c = rgb('#7d6248'), end = shade(c, 0.86), R = [0.262, 0.302, 0.318, 0.302, 0.262], n = 14; for (let k = 0; k < 4; k++) cyl('wood', 0, -0.3375 + k * 0.225, 0, R[k], R[k + 1], 0.225, n, c);
  for (const sg of [-1, 1]) for (let k = 0; k < n; k++) { const a = k / n * LS.TAU, b = (k + 1) / n * LS.TAU, p = (t) => [Math.cos(t) * 0.25, sg * 0.425, Math.sin(t) * 0.25]; if (sg > 0) tri('wood', [0, 0.425, 0], p(b), p(a), end); else tri('wood', [0, -0.425, 0], p(a), p(b), end); }
  for (const [h, r] of [[-0.39, 0.279], [-0.2, 0.311], [0.2, 0.311], [0.39, 0.279]]) cyl('wood', 0, h, 0, r, r, 0.045, n, rgb(IRON)); out.barrel = took();
  const w = rgb('#93795c'), d = shade(w, 0.78); box('wood', 0, 0, 0, 0.95, 0.95, 0.95, w); for (const x of [-1, 1]) for (const z of [-1, 1]) box('wood', x * 0.455, 0, z * 0.455, 0.09, 1, 0.09, d, true); for (const y of [-1, 1]) for (const s of [-1, 1]) { box('wood', 0, y * 0.45, s * 0.47, 0.82, 0.1, 0.06, d); box('wood', s * 0.47, y * 0.45, 0, 0.06, 0.1, 0.82, d); } out.crate = took();
  bufs = keep; return out;
};
function hitch(x, z, a, len) { const y = land.h(x, z); at(x, y, z, a); const c = rgb(WOOD); for (const sx of [-1, 1]) box('wood', sx * len / 2, 0.45, 0, 0.14, 1.3, 0.14, c, true); cyl('wood', 0, 1.02, 0, 0.055, 0.055, len + 0.3, 6, c, 'x'); col.box(x, z, len / 2, 0.1, a, y - 0.5, y + 1.1, 'wood'); spot('hitch', wx(0, 1.5), y, wz(0, 1.5), a + Math.PI); }
function trough(x, z, a) { const y = land.h(x, z); at(x, y, z, a); const c = rgb(WOOD); box('wood', 0, 0.3, 0, 2.2, 0.5, 0.7, c); quad('glass', [-1.0, 0.5, 0.28], [1.0, 0.5, 0.28], [1.0, 0.5, -0.28], [-1.0, 0.5, -0.28], [1, 1, 1], [0, 0, 1, 1]); col.box(x, z, 1.1, 0.35, a, y - 0.5, y + 0.6, 'wood'); }
function lamp(x, z) { const y = land.h(x, z); at(x, y, z, 0); box('wood', 0, 1.5, 0, 0.12, 3.4, 0.12, rgb(DARK), true); box('wood', 0.25, 3.05, 0, 0.6, 0.06, 0.06, rgb(IRON)); box('lit', 0.5, 2.78, 0, 0.2, 0.3, 0.2, [1, 1, 1]); box('wood', 0.5, 2.96, 0, 0.26, 0.05, 0.26, rgb(IRON)); col.circle(x, z, 0.1, y - 0.5, y + 3, 'wood'); town.lamps.push({ x: x + 0.5, y: y + 2.78, z }); }
function wagon(x, z, a) { const y = land.h(x, z); at(x, y, z, a); const c = rgb('#8c6f52'); box('wood', 0, 1.0, 0, 3.4, 0.12, 1.4, c); for (const sz of [-1, 1]) box('wood', 0, 1.35, sz * 0.7, 3.4, 0.6, 0.06, c); box('wood', -1.7, 1.35, 0, 0.06, 0.6, 1.4, c); box('wood', 1.7, 1.35, 0, 0.06, 0.6, 1.4, c);
  for (const sx of [-1.15, 1.15]) for (const sz of [-0.82, 0.82]) { cyl('wood', sx, 0.62, sz, 0.62, 0.62, 0.07, 12, rgb(DARK), 'z'); cyl('wood', sx, 0.62, sz, 0.1, 0.1, 0.16, 6, rgb(IRON), 'z'); } cyl('wood', 2.9, 0.72, 0, 0.045, 0.045, 2.4, 5, c, 'x'); box('wood', 1.3, 1.75, 0, 0.5, 0.08, 1.2, c); col.box(x, z, 1.8, 0.85, a, y - 0.5, y + 1.7, 'wood'); }
function tent(x, z, a, s) { const y = land.h(x, z); at(x, y, z, a); const c = rgb('#cfc4a8'), w = 1.5 * s, L = 2.6 * s, h = 1.7 * s; quad('wood', [-w, 0, L / 2], [0, h, L / 2], [0, h, -L / 2], [-w, 0, -L / 2], c, [0.9, 0.9, 0.95, 0.95]); quad('wood', [0, h, L / 2], [w, 0, L / 2], [w, 0, -L / 2], [0, h, -L / 2], shade(c, 0.9), [0.9, 0.9, 0.95, 0.95]); tri('wood', [w, 0, -L / 2], [-w, 0, -L / 2], [0, h, -L / 2], shade(c, 0.8)); box('wood', 0, h / 2, L / 2, 0.06, h, 0.06, rgb(WOOD)); col.box(x, z, w * 0.8, L / 2, a, y - 0.5, y + h * 0.8, 'wood'); }
function campfire(x, z) { const y = land.h(x, z); at(x, y, z, 0); for (let k = 0; k < 9; k++) { const a = k / 9 * LS.TAU; at(x + Math.cos(a) * 0.62, y, z + Math.sin(a) * 0.62, a); box('wood', 0, 0.08, 0, 0.3, 0.22, 0.26, rgb('#857b70')); } for (let k = 0; k < 4; k++) { at(x, y, z, k * 0.8 + 0.3); cyl('wood', 0, 0.16, 0, 0.07, 0.07, 0.95, 6, rgb('#3a2c22'), 'x'); } town.fires.push({ x, y: y + 0.25, z }); for (let k = 0; k < 3; k++) { const a = k * 2.1 + 0.6; at(x + Math.cos(a) * 2.1, y, z + Math.sin(a) * 2.1, a + 1.57); cyl('wood', 0, 0.22, 0, 0.22, 0.22, 1.5, 8, rgb('#6e5a48'), 'x'); spot('sit', x + Math.cos(a) * 2.6, y, z + Math.sin(a) * 2.6, Math.atan2(-Math.cos(a), -Math.sin(a))); } }
function tower(x, z, tank) { const y = land.h(x, z); at(x, y, z, 0.3); const c = rgb(WOOD); for (const sx of [-1, 1]) for (const sz of [-1, 1]) { box('wood', sx * 1.5, 3.2, sz * 1.5, 0.22, 6.8, 0.22, c, true); } for (const h of [1.6, 4.2]) { box('wood', 0, h, 1.5, 3.2, 0.12, 0.08, c); box('wood', 0, h, -1.5, 3.2, 0.12, 0.08, c); box('wood', 1.5, h, 0, 0.08, 0.12, 3.2, c); box('wood', -1.5, h, 0, 0.08, 0.12, 3.2, c); } box('wood', 0, 6.5, 0, 4.2, 0.16, 4.2, c);
  if (tank) { cyl('wood', 0, 8.3, 0, 1.95, 2.05, 3.4, 14, rgb('#7a5f48')); for (const h of [7.1, 8.3, 9.5]) cyl('wood', 0, h, 0, 2.08, 2.08, 0.07, 14, rgb(IRON)); cyl('wood', 0, 10.6, 0, 2.3, 0.1, 1.2, 14, rgb('#55483c')); } else { for (let k = 0; k < 10; k++) { const a = k / 10 * LS.TAU; tri('wood', [0, 8.2, 2.0], [Math.cos(a) * 1.7, 8.2 + Math.sin(a) * 1.7, 2.02], [Math.cos(a + 0.4) * 1.7, 8.2 + Math.sin(a + 0.4) * 1.7, 2.08], rgb('#b8b0a2')); } box('wood', 0, 8.2, 0.2, 0.1, 0.1, 3.9, c); box('wood', 0, 8.9, -1.9, 0.06, 1.5, 1.0, rgb('#b8b0a2')); box('wood', 0, 7.3, 0, 0.3, 1.8, 0.3, c, true); }
  col.box(x, z, 1.7, 1.7, 0.3, y - 0.5, y + 7, 'wood'); }
function well(x, z) { const y = land.h(x, z); at(x, y, z, 0.4); cyl('wood', 0, 0.45, 0, 0.95, 0.95, 0.9, 12, rgb('#8d857a')); for (const sx of [-1, 1]) box('wood', sx * 0.9, 1.3, 0, 0.14, 2.3, 0.14, rgb(WOOD), true); cyl('wood', 0, 2.1, 0, 0.07, 0.07, 1.9, 6, rgb(WOOD), 'x'); tf.vert = true; quad('wood', [-1.2, 2.3, 0.8], [1.2, 2.3, 0.8], [1.2, 2.9, 0], [-1.2, 2.9, 0], rgb('#57493c')); quad('wood', [1.2, 2.3, -0.8], [-1.2, 2.3, -0.8], [-1.2, 2.9, 0], [1.2, 2.9, 0], rgb('#57493c')); tf.vert = false; col.circle(x, z, 1.0, y - 0.5, y + 1.0, 'rock'); }
function pole(x, z, a) { const y = land.h(x, z); at(x, y, z, a); box('wood', 0, 3.2, 0, 0.16, 7, 0.16, rgb(DARK), true); box('wood', 0, 6.1, 0, 0.1, 0.1, 1.5, rgb(DARK)); for (const s of [-0.6, 0.6]) box('wood', 0, 6.22, s, 0.07, 0.14, 0.07, rgb('#7d9a94')); }

// ---------- the railway and the bridges ----------
function railway() {
  const tr = land.trails.find((t) => t.rail); if (!tr) return; const P = tr.pts, tie = rgb('#4f4033'), bed = rgb('#8d8171'), iron = rgb('#5b5754'); at(0, 0, 0, 0);
  for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1], dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz) || 1, nx = -dz / L, nz = dx / L, o = (s, p, h) => [p.x + nx * s, p.y + h, p.z + nz * s];
    quad('wood', o(-1.7, a, 0.04), o(1.7, a, 0.04), o(1.7, b, 0.04), o(-1.7, b, 0.04), bed, [0.6, i * 2, 0.9, i * 2 + 2]);
    for (let k = 0; k < 5; k++) { const t = (k + 0.5) / 5, c = [lerp(a.x, b.x, t), lerp(a.y, b.y, t) + 0.09, lerp(a.z, b.z, t)], hx = nx * 1.25, hz = nz * 1.25, tx = dx / L * 0.11, tz = dz / L * 0.11; quad('wood', [c[0] - hx - tx, c[1], c[2] - hz - tz], [c[0] + hx - tx, c[1], c[2] + hz - tz], [c[0] + hx + tx, c[1], c[2] + hz + tz], [c[0] - hx + tx, c[1], c[2] - hz + tz], tie); }
    for (const s of [-0.72, 0.72]) { quad('wood', o(s - 0.035, a, 0.24), o(s + 0.035, a, 0.24), o(s + 0.035, b, 0.24), o(s - 0.035, b, 0.24), iron, [0.92, 0.92, 0.94, 0.94]); quad('wood', o(s + 0.035, a, 0.1), o(s + 0.035, b, 0.1), o(s + 0.035, b, 0.24), o(s + 0.035, a, 0.24), shade(iron, 0.7), [0.92, 0.92, 0.94, 0.94]); quad('wood', o(s - 0.035, b, 0.1), o(s - 0.035, a, 0.1), o(s - 0.035, a, 0.24), o(s - 0.035, b, 0.24), shade(iron, 0.7), [0.92, 0.92, 0.94, 0.94]); }
    const g = land.h((a.x + b.x) / 2, (a.z + b.z) / 2), mid = (a.y + b.y) / 2;
    if (mid - g > 1.6 && i % 2 === 0) { const cx = (a.x + b.x) / 2, cz = (a.z + b.z) / 2, ang = Math.atan2(dz, dx), w = rgb('#5c4a3a'); at(cx, 0, cz, ang); const hgt = mid - g + 0.6; for (const s of [-1.3, 0, 1.3]) box('wood', 0, g + hgt / 2 - 0.5, s, 0.26, hgt + 1, 0.26, w, true); box('wood', 0, mid - 0.12, 0, 0.3, 0.3, 3.6, w); if (hgt > 3) { box('wood', 0, g + hgt * 0.5, 0, 0.14, 0.2, 3.4, w); } at(0, 0, 0, 0); for (const s of [-1.1, 1.1]) quad('wood', o(s - 0.14, a, -0.02), o(s + 0.14, a, -0.02), o(s + 0.14, b, -0.02), o(s - 0.14, b, -0.02), w); }
    if (i % 15 === 7 && mid - g < 1.2 && Math.abs(a.x) < 2040) { pole(a.x + nx * 4.2, a.z + nz * 4.2, Math.atan2(dz, dx)); at(0, 0, 0, 0); } }
}
function roadBridge() {
  const tr = land.trails.find((t) => t.a === 'town' && t.b === 'ranch'); if (!tr) return; const P = tr.pts; let i0 = -1, i1 = -1; for (let i = 0; i < P.length; i++) { const wet = land.riverDist(P[i].x, P[i].z) < land.riverW(P[i].x) + 8; if (wet && i0 < 0) i0 = i; if (wet) i1 = i; } if (i0 < 1) return; i0 -= 1; i1 += 1;
  const A = P[i0], Bq = P[i1], ya = land.h(A.x, A.z), yb = land.h(Bq.x, Bq.z), L = Math.hypot(Bq.x - A.x, Bq.z - A.z), ang = Math.atan2(Bq.z - A.z, Bq.x - A.x), cx = (A.x + Bq.x) / 2, cz = (A.z + Bq.z) / 2, y = Math.max(ya, yb) + 0.15, w = rgb('#7b6651');
  at(cx, y, cz, ang); for (let k = 0; k < Math.round(L / 0.5); k++) box('wood', -L / 2 + (k + 0.5) * 0.5, 0, 0, 0.46, 0.09, 4.4, shade(w, 0.85 + 0.3 * rnd()));
  for (const s of [-2.05, 2.05]) { box('wood', 0, -0.25, s * 0.9, L, 0.34, 0.24, rgb(DARK)); box('wood', 0, 1.0, s, L, 0.1, 0.1, w); box('wood', 0, 0.55, s, L, 0.08, 0.06, w); for (let x = -L / 2; x <= L / 2 + 0.01; x += L / Math.round(L / 2.4)) box('wood', x, 0.5, s, 0.13, 1.1, 0.13, w, true); col.box(wx(0, s), wz(0, s), L / 2, 0.1, ang, y - 1, y + 1.1, 'wood'); }
  for (let x = -L / 2 + 3; x < L / 2 - 2; x += 5.5) for (const s of [-1.7, 1.7]) box('wood', x, -3.2, s, 0.3, 6.2, 0.3, rgb(DARK), true);
  col.floor(cx, cz, L / 2 + 1.2, 2.2, ang, y + 0.05, 'wood'); land.P.bridge.y = y; town.bridge = { x: cx, y, z: cz, a: ang, L };
}

// ---------- the places ----------
const PAINT = ['#b9ae98', '#8a3b2c', '#c9a650', '#7f927e', '#8c8f92', '#9a7b5c', '#d8cdb4', '#6f7f8c', '#a5553a', '#8b7a66'];
function longspur() {
  const r = LS.rand(1870), N = [['SHERIFF', 9, 9, 1, 'false', '#8f7c66', 'sheriff'], ['CINDER BANK', 10.5, 10, 1, 'false', '#a5553a', 'bank'], ['MERCANTILE', 13, 12, 1, 'false', '#c9a650', 'store', 1], ['THE BRASS RAIL', 15, 14, 2, 'false', '#7b2e22', 'saloon', 0, 1], ['HOTEL MARIGOLD', 13, 12, 2, 'false', '#d9c27a', 'hotel', 0, 1], ['BARBER & BATHS', 7, 8, 1, 'false', '#d8cdb4'], null, ['GUNSMITH', 9, 9, 1, 'false', '#6f7f8c', 'guns', 1], ['ASSAY OFFICE', 8, 9, 1, 'false', '#9a7b5c'], ['TELEGRAPH', 7, 8, 1, 'gable', '#b9ae98'], ['LAND OFFICE', 8.5, 9, 1, 'false', '#7f927e'], ['DOCTOR', 8, 9, 1, 'gable', '#e3dccb', 'doctor']];
  const S = [['SCHOOL', 9, 11, 1, 'gableZ', '#a5553a'], ['UNDERTAKER', 8, 9, 1, 'false', '#4a4744'], ['FEED & SEED', 10, 11, 1, 'false', '#8b7a66'], ['BOOTS & SADDLES', 9, 9, 1, 'false', '#9a7b5c'], ['THE LEDGER', 8, 9, 1, 'false', '#d8cdb4'], ['DRY GOODS', 10, 10, 2, 'false', '#6f7f8c', null, 1, 1], null, ['BAKERY', 8, 9, 1, 'gable', '#d9c27a'], ['BLACKSMITH', 10, 8, 1, 'shed', '#6b5a4a', 'smith'], ['LIVERY & FEED', 16, 18, 1, 'barn', '#8a3b2c', 'livery']];
  const row = (list, z, a, dir) => { let x = -118; for (const b of list) { if (!b) { x = 47; continue; } const w = b[1], cx = x + w / 2; building({ x: a ? cx : cx, z, a, w, d: b[2], floors: b[3], style: b[4], col: b[5], sign: b[0], shop: b[6], shopWin: b[7], balcony: b[8], porch: b[4] === 'shed' ? 0 : b[4] === 'barn' ? 0 : 2.5, lit: 0.5 }); x += w + 2.2 + r() * 1.6; } };
  row(N, -8.5, 0); row(S, 8.5, Math.PI);
  // the church at the west end, houses behind the street
  building({ x: -160, z: 4, a: -Math.PI / 2, w: 9, d: 15, style: 'gableZ', col: '#e6e0d2', roof: '#4b4038', steeple: 1, porch: 0, pitch: 0.5, lit: 0.2 });
  const H = [[-96, -44, 0.2], [-66, -52, -0.1], [-34, -47, 0.1], [0, -56, 0], [30, -46, -0.2], [70, -52, 0.15], [104, -44, 0], [-104, 46, 3.3], [-70, 54, 3.0], [-36, 48, 3.2], [-4, 58, 3.14], [76, 50, 3.0], [108, 46, 3.3], [-140, -34, 1.2], [140, 30, -1.4], [-60, -84, 0.3], [40, -86, -0.1], [-20, 92, 3.1]];
  H.forEach((h, i) => { building({ x: h[0], z: h[1], a: h[2], w: 6.5 + r() * 2.5, d: 5.5 + r() * 2, style: r() < 0.3 ? 'gableZ' : 'gable', col: PAINT[(i * 3 + 1) % PAINT.length], porch: r() < 0.7 ? 1.8 : 0, chimney: r() < 0.6, lit: 0.6 }); if (r() < 0.5) { const c = Math.cos(h[2]), s = Math.sin(h[2]), f = (lx, lz) => [h[0] + lx * c - lz * s, h[1] + lx * s + lz * c]; fence([f(-7, 5), f(-7, -11), f(7, -11), f(7, 5)], 2, 1.05); } });
  // the street's furniture
  for (let x = -110; x <= 114; x += 28) { lamp(x, -5.6); lamp(x + 14, 5.6); }
  for (const h of [[-98, -4.6, 0], [-52, -4.6, 0], [-28, -4.6, 0], [-4, -4.6, 0], [58, -4.6, 0], [-60, 4.6, 0], [-22, 4.6, 0], [84, 4.9, 0], [96, 4.9, 0]]) hitch(h[0], h[1], h[2], 3.2);
  trough(-40, -4.4, 0); trough(72, 4.6, 0); trough(18, -4.4, 0); well(40, 26); wagon(-76, 3.2, 0.15); wagon(102, 1.5, -0.3); wagon(52, -30, 1.3);
  for (const b of [[-63, -4.95], [-62.2, -4.85], [-15, -5.5], [8, -5.6], [61, -4.9], [-45, 5.5], [-8, 5.6], [66, 5.6], [91, 5.2]]) { const top = barrel(b[0], b[1]); if (Math.abs(b[0]) % 2) bottles(b[0], top, b[1], 2); }
  for (const c of [[-68, -4.7, 0.8], [-67, -4.8, 0.6], [-30, 5.6, 0.7], [12, 5.5, 0.9], [13, 5.6, 0.6], [79, -4.7, 0.8]]) { const top = crate(c[0], c[1], c[2]); if (c[2] > 0.75) crate(c[0] + 0.05, c[1], c[2] * 0.62, top); }
  fence([[86, 28], [86, 46], [112, 46], [112, 28]], 3, 1.4, true);   // the livery's corral
  for (const p of [[-100, -6.2, 0], [-50, -6.4, 0], [-20, -6.4, 0], [56, -6.4, 0], [-46, 6.4, Math.PI], [-12, 6.4, Math.PI], [70, 6.3, Math.PI]]) spot('street', p[0], land.h(p[0], p[1]), p[1], p[2]);
  spot('sheriff', -113.5 + 4.5, land.h(-109, -5) + BASE, -7.2, 0); spot('start', -84, land.h(-84, 1), 1.5, 1.6); spot('stable', 99, land.h(99, 36), 37, 0);
}
function depot() {
  const p = land.P.depot, tr = land.trails.find((t) => t.rail); let best = null, bd = 1e9; for (const q of tr.pts) { const d = Math.hypot(q.x - p.x, q.z - p.z); if (d < bd) { bd = d; best = q; } }
  const s = building({ x: p.x, z: best.z + 9.5, a: Math.PI, w: 17, d: 7.5, style: 'gable', col: '#c9a650', trim: '#6b3a2a', roof: '#4d443c', sign: 'LONGSPUR', porch: 3.2, lit: 0.6, pitch: 0.36, shop: 'depot' });
  at(p.x, best.y + 0.05, best.z + 3.4, 0); box('wood', 0, 0.1, 0, 30, 0.9, 4.2, rgb('#806b57')); col.floor(p.x, best.z + 3.4, 15, 2.1, 0, best.y + 0.55, 'wood');
  tower(p.x + 30, best.z + 9, true); for (const c of [[-8, 4.2, 0.9], [-6.8, 4.4, 0.7], [-7.6, 3.4, 0.6], [9, 4.3, 0.9]]) { const top = crate(p.x + c[0], best.z + c[1], c[2], best.y + 0.55); if (c[2] > 0.8) crate(p.x + c[0], best.z + c[1], 0.55, top); } barrel(p.x + 11, best.z + 4.1, best.y + 0.55); barrel(p.x + 11.8, best.z + 4.5, best.y + 0.55);
  hitch(p.x - 4, best.z + 21, 0, 3.2); lamp(p.x - 12, best.z + 6.2); lamp(p.x + 12, best.z + 6.2); spot('depot', p.x, best.y + 0.6, best.z + 3.6, Math.PI); town.rail = { x: p.x, y: best.y, z: best.z };
}
function ranch() {
  const p = land.P.ranch, x = p.x, z = p.z;
  building({ x: x - 16, z: z - 14, a: 0.25, w: 13, d: 9, style: 'gable', col: '#e3dccb', trim: '#6f7f8c', roof: '#5b4a3d', porch: 2.8, chimney: 1, lit: 0.7, sign: 'HALLORAN', shop: 'ranch' });
  building({ x: x + 26, z: z - 6, a: -0.5, w: 14, d: 20, style: 'barn', col: '#8a3b2c', trim: '#e4dcc8', roof: '#4b4038', porch: 0, sign: 'HAY' });
  building({ x: x - 34, z: z + 16, a: 0.9, w: 11, d: 6, style: 'gable', col: '#9a7b5c', porch: 1.8, lit: 0.5 });
  tower(x + 4, z - 30, false); trough(x + 8, z + 12, 0.3); hitch(x - 12, z - 3, 0.25, 3.2); wagon(x + 10, z - 16, 0.8);
  const R = 30, ring = []; for (let k = 0; k < 14; k++) { const a = k / 14 * LS.TAU; if (k === 3) continue; ring.push([x + 22 + Math.cos(a) * R, z + 52 + Math.sin(a) * R * 0.8]); } fence(ring, 3, 1.45, false); town.corral = { x: x + 22, z: z + 52, r: R * 0.7 };
  for (let k = 0; k < 7; k++) { const bx = x + 34 + (k % 3) * 1.5, bz = z + 12 + Math.floor(k / 3) * 1.25; at(bx, land.h(bx, bz), bz, 0.4); box('wood', 0, 0.4 + (k > 5 ? 0.8 : 0), 0, 1.3, 0.8, 1.0, rgb('#c2a55e')); col.box(bx, bz, 0.7, 0.55, 0.4, land.h(bx, bz) - 1, land.h(bx, bz) + 0.85, 'plant'); }
  fence([[x - 60, z - 44], [x + 60, z - 44]], 2, 1.2); spot('rancher', x - 16 + 1, land.h(x - 16, z - 12) + BASE, z - 12.4, 0.25); spot('rustle', x + 80, land.h(x + 80, z + 110), z + 110, 0);
}
function mine() {
  const p = land.P.mine, x = p.x, z = p.z, y = land.h(x, z), w = rgb('#5c4a3a');
  // the portal: timbers set into the slope on the uphill side
  let ax = 0, az = 0; { const e = 30, gx = land.h(x + e, z) - land.h(x - e, z), gz = land.h(x, z + e) - land.h(x, z - e), l = Math.hypot(gx, gz) || 1; ax = gx / l; az = gz / l; }
  const px = x + ax * (p.r + 2), pz = z + az * (p.r + 2), ang = Math.atan2(az, ax) + Math.PI / 2; at(px, land.h(px, pz), pz, ang + Math.PI);
  const up = land.h(px + ax * 6, pz + az * 6) - land.h(px, pz); for (const s of [-1.5, 1.5]) box('wood', s, 1.3, 0.4, 0.34, 3.0, 0.34, w, true); box('wood', 0, 2.75, 0.4, 3.9, 0.36, 0.4, w); quad('glass', [-1.4, -0.2, 0.3], [1.4, -0.2, 0.3], [1.4, 2.6, 0.3], [-1.4, 2.6, 0.3], [0.02, 0.02, 0.02], [0.99, 0.99, 0.995, 0.995]); for (let k = 0; k < 3; k++) { box('wood', 0, 2.9 + k * 0.05, -1.5 - k * 2, 4.4, 0.3, 0.3, w); for (const s of [-1.9, 1.9]) box('wood', s, 1.2, -1.5 - k * 2, 0.3, 3.2 + up * 0.3, 0.3, w, true); }
  col.box(px + ax * 1.2, pz + az * 1.2, 2.2, 1.2, ang, land.h(px, pz) - 2, land.h(px, pz) + 4, 'wood'); spot('mine', wx(0, 3), land.h(wx(0, 3), wz(0, 3)), wz(0, 3), ang);
  building({ x: x - 14, z: z + 10, a: 0.4, w: 9, d: 7, style: 'gable', col: '#8b7a66', porch: 1.8, sign: 'PEWTER MINE CO.', lit: 0.4, shop: 'mine' }); building({ x: x + 16, z: z + 16, a: -0.3, w: 7, d: 6, style: 'gable', col: '#7a6652', porch: 0, board: 1 });
  for (let k = 0; k < 6; k++) { const cx = x + 4 + (k % 3) * 1.05, cz = z + 4 + Math.floor(k / 3) * 1.05, top = crate(cx, cz, 0.9, null, 0.2); if (k % 2) crate(cx, cz, 0.6, top); } barrel(x - 4, z + 6); barrel(x - 4.8, z + 6.5); wagon(x + 2, z + 18, 1.1); lamp(x - 6, z + 2); hitch(x - 20, z + 22, 0.4, 3);
  spot('pay', x - 9, land.h(x - 9, z + 14), z + 14.5, 0.4);
}
function hideout() {
  const p = land.P.hideout, x = p.x, z = p.z;
  building({ x: x - 18, z: z - 16, a: 0.5, w: 8, d: 6, style: 'gable', col: '#6f5d4b', trim: '#8a765f', porch: 1.6, board: 1, lit: 0.6 }); building({ x: x + 20, z: z - 20, a: -0.4, w: 7, d: 6, style: 'gable', col: '#74624f', trim: '#8a765f', porch: 0, board: 1, lit: 0.5 }); building({ x: x + 4, z: z - 34, a: 0, w: 10, d: 7, style: 'gable', col: '#66564a', trim: '#8a765f', porch: 2, board: 1, lit: 0.7, sign: 'KEEP OUT' });
  campfire(x, z - 4); tent(x - 26, z + 8, 0.9, 1.1); tent(x + 26, z + 6, -0.7, 1); wagon(x + 14, z + 14, 0.3);
  for (const c of [[-8, -12, 1], [-6.9, -12.4, 0.8], [10, -10, 1], [11.1, -9.7, 0.7], [-14, 10, 0.9], [22, -2, 1], [-30, -6, 1]]) { const top = crate(x + c[0], z + c[1], c[2]); if (c[2] === 1) bottles(x + c[0], top, z + c[1], 3); spot('cover', x + c[0], top - c[2], z + c[1], 0); }
  for (const b of [[6, 8], [-3, 12], [-20, -2], [16, -14]]) bottles(x + b[0], barrel(x + b[0], z + b[1]), z + b[1], 1);
  fence([[x + 30, z + 22], [x + 46, z + 22], [x + 46, z + 38], [x + 30, z + 38]], 3, 1.4, true); hitch(x - 4, z + 20, 0, 3);
  // a lookout over the way in
  const lx = x + 44, lz = z + 6, ly = land.h(lx, lz); at(lx, ly, lz, 0.6); for (const sx of [-1, 1]) for (const sz of [-1, 1]) box('wood', sx * 1.1, 2.2, sz * 1.1, 0.18, 4.8, 0.18, rgb(WOOD), true); box('wood', 0, 4.3, 0, 2.8, 0.12, 2.8, rgb(WOOD)); for (const s of [-1.3, 1.3]) box('wood', s, 4.85, 0, 0.08, 1, 2.8, rgb(WOOD)); col.box(lx, lz, 1.3, 1.3, 0.6, ly - 1, ly + 4.4, 'wood');
  for (const g of [[-10, -2], [8, 2], [-22, -10], [24, -12], [2, -26], [40, 8], [-28, 14], [14, 20]]) spot('gang', x + g[0], land.h(x + g[0], z + g[1]), z + g[1], Math.atan2(-g[0], -g[1]));
  spot('boss', x + 4, land.h(x + 4, z - 31) + BASE, z - 32.2, 0); spot('loot', x + 2, land.h(x + 2, z - 10), z - 10, 0);
}
function station() {
  const p = land.P.station, x = p.x, z = p.z;
  building({ x, z: z - 6, a: 0.15, w: 14, d: 8, style: 'flat', col: '#c8a983', trim: '#6b5240', roof: '#a58a6a', porch: 2.6, sign: 'DRY WELLS', lit: 0.6, shop: 'station' }); building({ x: x + 22, z: z + 2, a: -1.2, w: 8, d: 6, style: 'flat', col: '#bf9f7b', trim: '#6b5240', roof: '#a58a6a', porch: 0, sign: 'STAGE LINE' });
  well(x - 14, z + 8); tower(x - 26, z - 10, false); trough(x + 6, z + 9, 0.15); hitch(x - 2, z + 6, 0.15, 3.2); wagon(x + 16, z + 16, 2.2); fence([[x + 8, z + 22], [x + 30, z + 22], [x + 30, z + 40], [x + 8, z + 40]], 3, 1.4, true); barrel(x - 8, z - 2.6); crate(x - 9.4, z - 2.5, 0.8); lamp(x + 9, z + 1);
  spot('agent', x - 3, land.h(x, z - 4) + BASE, z - 4.6, 0.15);
}
function camp(id, kind) {
  const p = land.P[id], x = p.x, z = p.z; campfire(x, z); tent(x - 5.5, z - 3, 0.8, 1); tent(x + 5, z - 4.5, -0.6, 1); if (kind) tent(x + 1, z + 7, 2.9, 0.9);
  for (const c of [[-3, 4.5, 0.8], [4.5, 3.5, 0.9], [-7.5, 2, 0.7]]) { const top = crate(x + c[0], z + c[1], c[2]); if (c[2] > 0.75) bottles(x + c[0], top, z + c[1], 2); spot('cover:' + id, x + c[0], top - c[2], z + c[1], 0); } barrel(x + 7.5, z + 0.5); hitch(x - 2, z - 10, 0.2, 2.8);
  for (const g of [[-2.5, 1.5], [3, -1], [0.5, 4], [-6, -6], [8, 5]]) spot('camp:' + id, x + g[0], land.h(x + g[0], z + g[1]), z + g[1], Math.atan2(-g[0], -g[1]));
}

// ---------- into meshes ----------
let mats = null, planks = null;
function plankPic() { return gfx.pic(512, 512, (g) => { const r = LS.rand(31); g.fillStyle = '#d6d0c8'; g.fillRect(0, 0, 512, 512);
    for (let k = 0; k < 8; k++) { const y = k * 64, v = 196 + Math.round(r() * 44); g.fillStyle = 'rgb(' + v + ',' + (v - 3) + ',' + (v - 8) + ')'; g.fillRect(0, y, 512, 64); for (let i = 0; i < 110; i++) { const a = 0.05 + r() * 0.13; g.strokeStyle = r() < 0.6 ? 'rgba(60,48,40,' + a + ')' : 'rgba(255,250,240,' + a + ')'; g.lineWidth = 0.6 + r() * 1.6; const yy = y + 3 + r() * 58; g.beginPath(); g.moveTo(0, yy); g.bezierCurveTo(170, yy + (r() - 0.5) * 7, 340, yy + (r() - 0.5) * 7, 512, yy); g.stroke(); }
      if (r() < 0.6) { const kx = r() * 512, ky = y + 16 + r() * 30; g.fillStyle = 'rgba(70,52,40,0.45)'; g.beginPath(); g.ellipse(kx, ky, 7, 4, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(70,52,40,0.25)'; g.lineWidth = 1.2; g.beginPath(); g.ellipse(kx, ky, 13, 7, 0, 0, 7); g.stroke(); }
      g.fillStyle = 'rgba(30,22,16,0.55)'; g.fillRect(0, y, 512, 2.2); g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(0, y + 2.2, 512, 1.4); const bx = r() * 512; g.fillStyle = 'rgba(30,22,16,0.5)'; g.fillRect(bx, y, 2, 64); g.fillStyle = 'rgba(40,30,24,0.6)'; g.fillRect(bx - 6, y + 12, 2.4, 2.4); g.fillRect(bx - 6, y + 48, 2.4, 2.4); g.fillRect(bx + 6, y + 12, 2.4, 2.4); g.fillRect(bx + 6, y + 48, 2.4, 2.4); } }, { repeat: true }); }
// What shows behind the glass, four kinds side by side: a roller blind, lace tied back, a drawn curtain and a half curtain.
// glow = the same four as they look from outside at night with a lamp lit in the room.
function panePic(glow) { return gfx.pic(512, 128, (g) => { const r = LS.rand(57);
    for (let k = 0; k < 4; k++) { const x = k * 128; g.save(); g.beginPath(); g.rect(x, 0, 128, 128); g.clip(); g.translate(x, 0);
      let gr; if (glow) { gr = g.createRadialGradient(64, 70, 6, 64, 70, 96); gr.addColorStop(0, '#ffc778'); gr.addColorStop(1, '#c97a34'); } else { gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, '#080b0d'); gr.addColorStop(1, '#151b1e'); }
      g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
      if (!glow) { g.fillStyle = 'rgba(70,74,70,0.16)'; g.fillRect(22 + r() * 30, 30 + r() * 20, 30 + r() * 30, 98); }
      const cloth = (c, lines) => { g.fillStyle = c; g.fill(); g.save(); g.clip(); g.lineWidth = 1.4; for (let i = 0; i < lines; i++) { const fx = i / lines * 128 + r() * 5; g.strokeStyle = i % 2 ? 'rgba(0,0,0,' + (glow ? 0.16 : 0.2) + ')' : 'rgba(255,255,255,' + (glow ? 0.14 : 0.1) + ')'; g.beginPath(); g.moveTo(fx, 0); g.lineTo(fx + (r() - 0.5) * 6, 128); g.stroke(); } g.restore(); };
      if (k === 0) { const h = 40 + r() * 22; g.beginPath(); g.rect(0, 0, 128, h); cloth(glow ? '#e2a55c' : '#b3a688', 0); g.fillStyle = glow ? '#8a5a2c' : '#6f6654'; g.fillRect(0, h - 3, 128, 3); g.fillRect(63, h, 1.5, 14); g.beginPath(); g.arc(64, h + 16, 3, 0, 7); g.fill(); }
      else if (k === 1) { for (const sd of [0, 1]) { g.save(); if (sd) { g.translate(128, 0); g.scale(-1, 1); } g.beginPath(); g.moveTo(0, 0); g.lineTo(50, 0); g.bezierCurveTo(48, 40, 30, 62, 14, 74); g.bezierCurveTo(24, 92, 30, 110, 30, 128); g.lineTo(0, 128); g.closePath(); cloth(glow ? '#ffd9a0' : '#cfc8b6', 9); g.restore(); } g.fillStyle = glow ? '#ffe2b4' : '#d6cfbd'; g.fillRect(0, 0, 128, 9); }
      else if (k === 2) { g.beginPath(); g.rect(0, 0, 58, 128); g.rect(66, 0, 62, 128); cloth(glow ? (r() < 0.5 ? '#a8492a' : '#8f6a2e') : (r() < 0.5 ? '#63342e' : '#47513f'), 12); }
      else { g.beginPath(); g.rect(0, 70, 128, 58); cloth(glow ? '#f0bd78' : '#bdb49c', 10); g.fillStyle = glow ? '#7a4f26' : '#4c4336'; g.fillRect(0, 68, 128, 3); }
      if (!glow) { const s = g.createLinearGradient(0, 128, 128, 0); s.addColorStop(0.3, 'rgba(150,180,210,0)'); s.addColorStop(0.5, 'rgba(150,180,210,0.13)'); s.addColorStop(0.62, 'rgba(150,180,210,0)'); g.fillStyle = s; g.fillRect(0, 0, 128, 128); }
      g.restore(); } }); }
function geometry(b) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(b.p), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(b.n), 3)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(b.c), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(b.u), 2)); g.setIndex(b.i); g.computeBoundingSphere(); return g; }
function flush(name) {
  for (const m in bufs) { const b = bufs[m]; if (!b.i.length) continue; const g = geometry(b);
    const mesh = new T.Mesh(g, mats[m]); mesh.matrixAutoUpdate = false; mesh.castShadow = m === 'wood'; mesh.receiveShadow = true; mesh.name = name + ':' + m; gfx.scene.add(mesh); town.tris = (town.tris || 0) + b.i.length / 3; }
  bufs = {};
}
LS.system({ name: 'build', order: 6,
  async init() {
    planks = plankPic(); const panes = panePic(false), signs = await signSheet(); const env = MK.env(gfx.r, { sky: '#7fa6dc', horizon: '#dfe8f2', ground: '#8a7458' }); gfx.env = env;
    mats = { wood: new T.MeshStandardMaterial({ map: planks, vertexColors: true, roughness: 0.92, metalness: 0, side: T.DoubleSide }),
      glass: new T.MeshStandardMaterial({ map: panes, roughness: 0.1, metalness: 0.0, envMap: env, envMapIntensity: 0.3 }),
      lit: new T.MeshStandardMaterial({ map: panes, roughness: 0.1, metalness: 0, envMap: env, envMapIntensity: 0.3, emissive: 0xffffff, emissiveMap: panePic(true), emissiveIntensity: 0 }),
      sign: new T.MeshStandardMaterial({ map: signs, roughness: 0.85, metalness: 0 }) };
    town.mats = mats; begin();
    longspur(); flush('town'); depot(); railway(); roadBridge(); flush('rail'); ranch(); flush('ranch'); mine(); flush('mine'); hideout(); flush('hideout'); station(); flush('station');
    camp('bench', 1); flush('bench'); camp('pine', 0); flush('pine'); camp('salt', 1); flush('salt'); camp('bend', 0); flush('bend');
  },
  frame() { if (!mats) return; const n = LS.sky ? LS.sky.night : 0, d = LS.sky ? LS.sky.day : 1; mats.lit.emissiveIntensity = 2.6 * n; mats.glass.envMapIntensity = mats.lit.envMapIntensity = 0.05 + 0.25 * d; }
});
})();
