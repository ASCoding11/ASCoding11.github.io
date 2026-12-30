// Where the everyday shops with an inside stand (js/rooms/corner.js): node tools/rooms/sites.js cuts.json [new] → js/rooms/corners.js. Each takes the place of a shop of its kind that the city has
// there anyway (assets/city/shops.bin), of its width, in a building deep enough for it, and none so near another room that both would have to be in at once.
const fs = require('fs'), zlib = require('zlib'), path = require('path'), D = path.join(__dirname, '../../');
global.self = {}; global.importScripts = () => {};
const { unpack } = new Function('self', 'fetch', fs.readFileSync(D + 'js/city/worker.js', 'utf8') + ';return {unpack};')({}, null);
// cuts.json (tools/rooms/cuts.js makes it): the city's own houses that a hand-made one stands in for. Those have fronts of their own and are left alone.
const CUT = JSON.parse(fs.readFileSync(process.argv[2])), CG = {}, CB = {}; for (const c of CUT) if (c.k) CB[c.k + ':' + c.b] = 1; else (CG[Math.floor(c.x / 64) + '_' + Math.floor(c.z / 64)] = CG[Math.floor(c.x / 64) + '_' + Math.floor(c.z / 64)] || []).push(c);
// 0: the city's own house. 1: one made by hand stands there. 2: that one is from a list and steps aside for a room whose middle (X, Z) lies in its outline (it must be the only one there, or the rest would stay without this house)
function inside(P, x, z) { let y = false; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if ((P[i + 1] > z) !== (P[j + 1] > z) && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) y = !y; return y; }
function handmade(k, b, x, z, X, Z) {
  if (CB[k + ':' + b]) return 1; let got = 0;
  for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const c of CG[(Math.floor(x / 64) + i) + '_' + (Math.floor(z / 64) + j)] || []) if (Math.hypot(c.x - x, c.z - z) < c.r) { if (!c.out || !inside(c.out, X, Z)) return 1; got = 2; }
  return got;
}
// where a room may take a listed house's place: the Villages and the Lower East Side are made by hand from end to end, and would have no shop to walk into
const HAND = [100, 1900, 2400, 4960];
// pack: the shops it may stand for, the width of its front (m), how deep it goes, how high its front is, how many
const PACKS = { slice: [['pizza'], 5.0, 9.5, 3.9, 26], grocer: [['deli', 'produce'], 5.6, 11, 3.9, 30], laundry: [['laundry'], 5.0, 11, 3.9, 20], cafe: [['cafe', 'bakery'], 5.0, 10, 3.9, 32],
  barber: [['hair', 'barber'], 5.0, 9.5, 3.9, 18], books: [['books'], 5.0, 10, 3.9, 20],
  pharmacy: [['pharmacy', 'herbs'], 5.6, 11.2, 3.9, 20], tavern: [['bar'], 5.0, 10.7, 3.9, 30],
  // one neighbourhood's own (x from, to, z from, to): whatever shop stands there now, and nearer to other rooms than the rest may be
  bakery: [['bakery', 'cafe', 'chinese', 'juice', 'sweets', 'deli', 'rest', 'gourmet'], 5.0, 10, 3.9, 3, [1200, 1800, 4340, 4960]], vinyl: [['music', 'books', 'vintage', 'clothes', 'tattoo', 'smoke', 'cafe', 'bar', 'rest', 'hair', 'nails', 'juice', 'pizza', 'deli', 'boutique', 'shoes', 'gifts'], 5.0, 10, 3.9, 4, [100, 1900, 2400, 3700]], buttons: [['fabric', 'supply', 'clothes', 'boutique', 'tailor', 'shoes', 'deli', 'cafe', 'nails', 'jewel'], 5.0, 10, 3.9, 3, [-650, 260, 380, 960]] };
const OWN = 125;   // (theirs: metres to any other room)
const APART = 215, SHOPS = 180, SAME = 480, OUT = {};   // metres to a big room, to another of these shops, to another of its kind
const KINDS = fs.readFileSync(D + 'js/city/shopfront.js', 'utf8').match(/S\.KINDS = \[([\s\S]*?)\n  \]/)[1].match(/'[^']+'/g).map(s => s.slice(1).split(' ')[0]);
const buf = fs.readFileSync(D + 'assets/city/shops.bin'), raw = buf[0] === 0x1f && buf[1] === 0x8b ? zlib.gunzipSync(buf) : buf, V = new DataView(raw.buffer, raw.byteOffset, raw.length);
let n = V.getUint32(0, true), o = 4 + n; o += -o & 3; const count = V.getUint32(o, true); o += 4; const L = [], tiles = {};
function tile(k) { if (k in tiles) return tiles[k]; let b; try { b = zlib.gunzipSync(fs.readFileSync(D + 'assets/city/t/' + k + '.bin')); } catch (e) { return tiles[k] = null; } const t = unpack(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), [tx, tz] = k.split('_').map(Number), ox = tx * 256 + 128, oz = tz * 256 + 128, w = []; let at = 0; for (let i = 0; i < t.n_bI; i++) for (let j = 0; j < t.bC[i * 2]; j++, at++) w.push({ b: i, x0: t.wX[at * 4] / 64 + ox, z0: t.wX[at * 4 + 1] / 64 + oz, x1: t.wX[at * 4 + 2] / 64 + ox, z1: t.wX[at * 4 + 3] / 64 + oz, y0: t.wY[at * 2] / 64, y1: t.wY[at * 2 + 1] / 64, f: t.wF[at] }); return tiles[k] = { mid: i => [t.bX[i * 2] / 64 + ox, t.bX[i * 2 + 1] / 64 + oz], w, gh: i => t.bI[i * 8 + 5] * .1, style: i => t.bI[i * 8] }; }
const near = (x, z) => { const l = [], tx = Math.floor(x / 256), tz = Math.floor(z / 256); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const t = tile((tx + a) + '_' + (tz + b)); if (t) l.push(t); } return l; };
for (let i = 0; i < count; i++) { const tx = V.getInt8(o), tz = V.getInt8(o + 1), nf = V.getUint16(o + 2, true); o += 4; for (let q = 0; q < nf; q++) { const x = V.getInt16(o, true) / 8, z = V.getInt16(o + 2, true) / 8, len = V.getUint16(o + 4, true) / 8, m = V.getUint8(o + 8), k = V.getUint8(o + 9); o += 10; let at = 0; const s = []; for (let j = 0; j < m; j++, o += 4) { const c = V.getUint8(o + 1); s.push([V.getUint8(o), at, c]); at += c; } o += k; for (const [kind, a, c] of s) for (const p in PACKS) if (PACKS[p][0].includes(KINDS[kind])) L.push({ p, k: tx + '_' + tz, x: x + tx * 256 + 128, z: z + tz * 256 + 128, len, u: (a + c / 2) / at * len, w: c / at * len }); } }
console.log(L.length, 'shops of these kinds'); const good = [], why = {};
// the bridges are shut: a shop past the line in the river would never have a customer (R.over in js/city/roads.js)
const EDGE = JSON.parse('[' + fs.readFileSync(D + 'js/city/roads.js', 'utf8').match(/var EDGE = \[([\s\S]*?)\]/)[1] + ']'), over = (x, z) => { let i = 0; const n = EDGE.length - 4; while (i < n && z > EDGE[i + 2]) i += 2; const t = Math.max(0, Math.min(1, (z - EDGE[i]) / (EDGE[i + 2] - EDGE[i]))); return x - EDGE[i + 1] - (EDGE[i + 3] - EDGE[i + 1]) * t; };
// hand-made houses that only clear their ground when you come near, so that cuts.json doesn't know them (tests/rooms-corner.js finds them: 'a hand-made house stands there'), and places where a neighbour's walls run through the back room (its 'backroom':0)
const NEAR = [[1877.26, 4187.1], [1038.35, -947.08], [1607.5, 892.46], [-869.07, 222.67], [49.74, 1364.02], [1441.04, 3306.02], [-530.94, 2570.83], [961.49, 4324.15]];   // (the third from the end: under the flower market's awnings, js/city/landmarks/chelsea-street.js)   // (the last: a pub's front looked glued on to a glass house)
const no = (w) => { why[w] = (why[w] || 0) + 1; return false; };
function fits(s) {
  const B = PACKS[s.p][5]; if (B && (s.x < B[0] || s.x > B[1] || s.z < B[2] || s.z > B[3])) return no('elsewhere');
  const [, W, deep, H] = PACKS[s.p]; if (s.w < W + .05 || s.w > W + 1.9) return no('width'); const t = tile(s.k); if (!t) return no('tile'); if (over(s.x, s.z) > -20) return no('across'); if (NEAR.some(q => Math.hypot(q[0] - s.x, q[1] - s.z) < 12)) return no('near');
  // the wall it's in: the front's middle lies on its line
  let best = null, bd = 1; for (const w of t.w) { if (w.y0 > .1 || (w.f & 3) !== 1) continue; const l = Math.hypot(w.x1 - w.x0, w.z1 - w.z0); if (l < W + .3) continue; const dx = (w.x0 - w.x1) / l, dz = (w.z0 - w.z1) / l, a = (s.x - w.x1) * dx + (s.z - w.z1) * dz, d = Math.abs((s.x - w.x1) * -dz + (s.z - w.z1) * dx); if (d > .4) continue; const u = a - s.len / 2 + s.u; if (u < W / 2 + .05 || u > l - W / 2 - .05) continue; if (d < bd) { bd = d; best = { w, l, dx, dz, u }; } }
  if (!best) return no('wall'); const { w, dx, dz, u } = best, nx = -dz, nz = dx; if (t.gh(w.b) < H - .05 || w.y1 < H + 2) return no('low');
  s.X = w.x1 + dx * u; s.Z = w.z1 + dz * u; s.yaw = Math.atan2(-nx, -nz);
  const hm = handmade(s.k, w.b, ...t.mid(w.b), s.X + nx * -1.5, s.Z + nz * -1.5); if (hm === 1 || hm === 2 && !B && (s.X < HAND[0] || s.X > HAND[1] || s.Z < HAND[2] || s.Z > HAND[3])) return no('handmade');
  const ts = near(s.X, s.Z); for (const side of [-1, 0, 1]) { const px = s.X + dx * side * (W / 2 - .1) - nx * .3, pz = s.Z + dz * side * (W / 2 - .1) - nz * .3; for (const q of ts) for (const v of q.w) { if (v === w || v.y0 > 3) continue; const ex = v.x1 - v.x0, ez = v.z1 - v.z0, det = -nx * -ez - -nz * -ex; if (Math.abs(det) < 1e-6) continue; const rx = v.x0 - px, rz = v.z0 - pz, d = (rx * -ez - rz * -ex) / det, e = (-nx * rz - -nz * rx) / det; if (d > 0 && d < deep && e > 0 && e < 1) return no('shallow'); } }
  for (const q of ts) for (const v of q.w) if (v.y0 < 3 && v !== w) for (const e of [.15, .5, .85]) { const x = v.x0 + (v.x1 - v.x0) * e - s.X, z = v.z0 + (v.z1 - v.z0) * e - s.Z, a = x * dx + z * dz, b = x * nx + z * nz; if (Math.abs(a) < W / 2 && b > .2 && b < 5) return no('blocked'); }
  return true;
}
const spots = JSON.parse(fs.readFileSync(D + 'assets/rooms/spots.json')), taken = Object.keys(spots).filter(k => !PACKS[k]).map(k => spots[k].at).map(a => Array.isArray(a) ? { X: a[0], Z: a[1] } : { X: a.x, Z: a.z });
for (const s of L) if (fits(s)) good.push(s); console.log(good.length, 'fit', JSON.stringify(why));
// from the middle of things outward: the story's streets first, then wherever there's a gap, each kind in turn
const r = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0) / 4294967296; };
const n0 = {}, names = Object.keys(PACKS).sort((a, b) => !!PACKS[b][5] - !!PACKS[a][5]); let turn = 0, idle = 0;
// the ones that stood there last time and still fit stay (they have been walked through one by one: tests/rooms-corner.js); `new` after cuts.json: start afresh
if (process.argv[3] !== 'new' && fs.existsSync(D + 'js/rooms/corners.js')) { const W = {}; new Function('RP', fs.readFileSync(D + 'js/rooms/corners.js', 'utf8'))(W); for (const p in W.CORNERS) if (PACKS[p]) for (const q of W.CORNERS[p]) {
  const s = good.find(s => s.p === p && Math.hypot(s.X - q[0], s.Z - q[1]) < .02); if (!s || taken.some(t => Math.hypot(t.X - s.X, t.Z - s.Z) < (PACKS[p][5] || t.p && PACKS[t.p][5] ? OWN : t.p ? SHOPS : APART))) { console.log('gone', p, W.CORNERS[p].indexOf(q), q.join(' '), s ? 'too near a room' : ''); continue; } taken.push(s); n0[p] = (n0[p] || 0) + 1; (OUT[p] = OUT[p] || []).push(q); } }
while (idle < names.length) {
  const p = names[turn++ % names.length]; if ((n0[p] || 0) >= PACKS[p][4]) { idle++; continue; } let best = null, bd = 0;
  for (const s of good) { if (s.p !== p) continue; let d = 1e9, same = 1e9, big = 1e9; for (const t of taken) { const e = Math.hypot(t.X - s.X, t.Z - s.Z); d = Math.min(d, e); if (!t.p) big = Math.min(big, e); if (t.p === p) same = Math.min(same, e); } if (PACKS[p][5] ? d < OWN || same < OWN * 1.6 : d < SHOPS || big < APART || same < SAME) continue; const v = (1 + r(s.X + ',' + s.Z) * .15) / (d + 150); if (v > bd) { bd = v; best = s; } }
  if (!best) { idle++; n0[p] = 999; continue; } idle = 0; taken.push(best); n0[p] = (n0[p] || 0) + 1; (OUT[p] = OUT[p] || []).push([+best.X.toFixed(2), +best.Z.toFixed(2), +best.yaw.toFixed(4)]);
}
for (const p in OUT) console.log(p, OUT[p].length); 
fs.writeFileSync(D + 'js/rooms/corners.js', '/* Where the everyday shops you can walk into stand: pack: [[x, z, yaw], …]. Made by tools/rooms/sites.js. */\nRP.CORNERS = ' + JSON.stringify(OUT) + ';\n');
