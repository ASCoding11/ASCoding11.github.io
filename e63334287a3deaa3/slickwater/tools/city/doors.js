/*
 * Where you stand at each place in js/places.js: writes `door: [x, z, yaw]` for the ones that have none yet (put your own there to overrule
 * it). It looks for the nearest bit of sidewalk, path or square with 1.2 m clear all round, and turns you so that there is a view in front,
 * room for the camera behind, and the place itself in the picture. Run it after adding places:
 *   node tools/city/doors.js [all]        all: works out every one again
 */
const fs = require('fs'), zlib = require('zlib'), path = require('path'), R = path.join(__dirname, '../..'), dir = path.join(R, 'assets/city/t'), file = path.join(R, 'js/places.js');
global.self = global; global.importScripts = () => {}; global.onmessage = null; (0, eval)(fs.readFileSync(path.join(R, 'js/city/worker.js'), 'utf8').replace("'use strict';", ''));
const tiles = new Map();
function tile(tx, tz) {
  const k = tx + '_' + tz; if (tiles.has(k)) return tiles.get(k); const f = path.join(dir, k + '.bin'); let o = null;
  if (fs.existsSync(f)) { const b = zlib.gunzipSync(fs.readFileSync(f)), t = unpack(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), h = heights(t, {}).h; o = { h, K: solid(kinds(t), h) }; } tiles.set(k, o); return o;
}
const kind = (x, z) => { const tx = Math.floor(x / 256), tz = Math.floor(z / 256), t = tile(tx, tz); return t ? t.K[Math.floor((z - tz * 256) * 2) * 512 + Math.floor((x - tx * 256) * 2)] : 255; };
const roof = (x, z) => { const tx = Math.floor(x / 256), tz = Math.floor(z / 256), t = tile(tx, tz); return t ? t.h[Math.floor(z - tz * 256) * 256 + Math.floor(x - tx * 256)] / 64 : 0; };
const solidAt = (x, z) => { const k = kind(x, z); return k >= 254 || roof(x, z) > 0; };
const COST = { 1: 0, 6: 0, 5: 0, 17: 0, 9: 2, 3: 14, 8: 30, 4: 9, 12: 9, 11: 9, 13: 12, 10: 12, 16: 12, 7: 20, 0: 40 };   // what is nicest to stand on
function free(x, z, r) { for (let a = 0; a < 12; a++) if (solidAt(x + Math.sin(a * Math.PI / 6) * r, z + Math.cos(a * Math.PI / 6) * r)) return false; return !solidAt(x, z); }
function sight(x, z, yaw, max) { let d = 0.5; for (; d < max; d += 0.5) if (roof(x + Math.sin(yaw) * d, z + Math.cos(yaw) * d) > 1.5) break; return d; }
function stand(px, pz) {
  const inside = solidAt(px, pz); let best = null, bs = 1e9;
  for (let dz = -90; dz <= 90; dz += 0.5) for (let dx = -90; dx <= 90; dx += 0.5) { const d = Math.hypot(dx, dz); if (d > 90 || d >= bs) continue; const x = px + dx, z = pz + dz, c = COST[kind(x, z)]; if (c == null) continue; const s = d + (inside || d > 1 ? c : c * 0.4); if (s < bs && free(x, z, 1.2)) { bs = s; best = [x, z]; } }
  if (!best) return null; const [x, z] = best, to = Math.atan2(px - x, pz - z), far = Math.hypot(px - x, pz - z); let yaw = 0, ys = -1e9;
  for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2, f = Math.min(sight(x, z, a, 80), sight(x, z, a + 0.25, 80), sight(x, z, a - 0.25, 80)), b = Math.min(sight(x, z, a + Math.PI, 6), sight(x, z, a + Math.PI + 0.3, 6), sight(x, z, a + Math.PI - 0.3, 6)), s = Math.min(f, 50) * 0.8 + b * 9 + (far > 2 ? 22 * Math.cos(a - to) : 0); if (s > ys) { ys = s; yaw = a; } }
  if (yaw > Math.PI) yaw -= Math.PI * 2; return [Math.round(x * 2) / 2, Math.round(z * 2) / 2, Math.round(yaw * 100) / 100, kind(x, z), far];
}
let n = 0; const out = fs.readFileSync(file, 'utf8').split('\n').map(l => {
  const m = /^  (\w+): \{ x: (-?[\d.]+), z: (-?[\d.]+)/.exec(l); if (!m) return l; if (/door:/.test(l)) { if (process.argv[2] !== 'all') return l; l = l.replace(/, door: \[[^\]]*\]/, ''); }
  const s = stand(+m[2], +m[3]); if (!s) { console.log(m[1], 'NOWHERE to stand'); return l; } n++; console.log(m[1].padEnd(18), 'kind', s[3], s[4].toFixed(0) + ' m', s.slice(0, 3).join(' ')); return l.replace(/(z: -?[\d.]+)/, '$1, door: [' + s.slice(0, 3).join(', ') + ']');
});
fs.writeFileSync(file, out.join('\n')); console.log(n + ' places');
