/*
 * Finds the city's open ground and writes assets/yards/lots.json for yards.js:   node --max-old-space-size=6000 tools/yards/find.js [cache folder]
 *
 * Every connected patch of lot, parking, court, pier, dirt, turf, playground, track and boardwalk is filled with rectangles, largest first, turned the way
 * its own edges run. For each: { class, middle, yaw, half sizes, what its four sides face }.
 *   { "tx_tz": [c, x, z, yaw, hx, hz, sides, ...] }   x z hx hz in 1/4 m (x z from the tile's corner), yaw in 1/500 rad, -pi/4 to pi/4
 *   sides: two bits each for -x, +x, -z, +z: 0 something else, 1 street, 2 building, 3 water; + 256: grounds of a housing estate (a big patch among towers);
 *   + 512: near the water; + 1024 * the height of the buildings round it in 6 m, to 15
 */
const fs = require('fs'), path = require('path'), g = require('./ground')(process.argv[2]), { K, X0, Z0, W, H } = g, PI = Math.PI;
//            class: smallest area, smallest side, largest side, how many at most in a patch
const WANT = { 3: [80, 6, 64, 60], 7: [90, 6, 110, 40], 9: [60, 5, 90, 30], 10: [90, 7, 80, 24], 11: [200, 9, 110, 6], 12: [300, 12, 130, 6], 13: [90, 7, 60, 10], 16: [600, 20, 200, 2], 17: [60, 4, 60, 20] };
const seen = new Uint8Array(K.length), st = new Int32Array(4e6), out = {}, stat = {};
function face(c) { return c <= 2 || c === 8 ? 1 : c === 254 ? 2 : c === 255 ? 3 : 0; }
function side(cx, cz, ca, sa, hx, hz, s) {   // what lies 1.6 m beyond a side, by most of it
  const n = [0, 0, 0, 0], L = s < 2 ? hz : hx; for (let i = 0; i < 24; i++) { const e = ((i + 0.5) / 12 - 1) * L * 0.94, lx = s === 0 ? -hx - 1.6 : s === 1 ? hx + 1.6 : e, lz = s === 2 ? -hz - 1.6 : s === 3 ? hz + 1.6 : e; let c = g.at(cx + lx * ca + lz * sa, cz + lz * ca - lx * sa), f = face(c); if (!f) f = face(g.at(cx + lx * 1.0 * ca + lz * sa + (s < 2 ? Math.sign(lx) * 1.4 * ca : Math.sign(lz) * 1.4 * sa), cz + lz * ca - lx * sa + (s < 2 ? -Math.sign(lx) * 1.4 * sa : Math.sign(lz) * 1.4 * ca))) === 1 ? 1 : 0; n[f]++; }
  return n[1] >= 7 ? 1 : n[2] >= 12 ? 2 : n[3] >= 12 ? 3 : 0;
}
for (const cls of Object.keys(WANT).map(Number)) {
  const [A0, S0, S1, MAX] = WANT[cls]; stat[cls] = [0, 0, 0, 0];
  for (let i0 = 0; i0 < K.length; i0++) {
    if (seen[i0] || K[i0] !== cls) continue; let s = 0, n = 0, x0 = 1e9, x1 = 0, z0 = 1e9, z1 = 0; const list = []; st[s++] = i0; seen[i0] = 1;
    while (s) { const j = st[--s], x = j % W, z = (j / W) | 0; list.push(j); if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; for (const d of [x ? j - 1 : -1, x < W - 1 ? j + 1 : -1, j - W, j + W]) if (d >= 0 && d < K.length && !seen[d] && K[d] === cls) { seen[d] = 1; st[s++] = d; } }
    if (list.length < A0) continue; stat[cls][0]++;
    // big patches go in pieces of 200 m, so that each has its own direction
    const PC = 200; for (let px = x0; px <= x1; px += PC) for (let pz = z0; pz <= z1; pz += PC) {
      const bx = px - 1, bz = pz - 1, w = Math.min(PC, x1 - px + 1) + 2, h = Math.min(PC, z1 - pz + 1) + 2, M = new Uint8Array(w * h); let area = 0; for (const j of list) { const x = j % W - bx, z = ((j / W) | 0) - bz; if (x > 0 && z > 0 && x < w - 1 && z < h - 1) { M[z * w + x] = 1; area++; } } if (area < A0) continue;
      // which way its edges run: the directions of its outline, over 4 m, modulo a right angle
      const B = new Float32Array(90); for (let z = 2; z < h - 2; z++) for (let x = 2; x < w - 2; x++) { let gx = 0, gz = 0; if (M[z * w + x] === M[z * w + x + 1] && M[z * w + x] === M[(z + 1) * w + x]) continue; for (let a = -2; a <= 2; a++) for (let b = 1; b <= 2; b++) { gx += M[(z + a) * w + x + b] - M[(z + a) * w + x - b]; gz += M[(z + b) * w + x + a] - M[(z - b) * w + x + a]; } if (gx || gz) { const t = ((Math.atan2(gz, gx) * 180 / PI) % 90 + 90) % 90, m = Math.hypot(gx, gz); for (let k = -4; k <= 4; k++) B[(Math.round(t) + k + 180) % 90] += m * (5 - Math.abs(k)); } }
      let best = 0; for (let k = 1; k < 90; k++) if (B[k] > B[best]) best = k; let ang = best > 45 ? best - 90 : best, k = 0; const angs = [ang, ang - 2, ang + 2, ang - 1, ang + 1];
      for (; k < MAX; k++) {
        let R = null; for (const deg of k ? [ang] : angs) {
          const t = deg * PI / 180, c = Math.cos(t), sn = Math.sin(t), rw = Math.ceil(Math.abs(c) * w + Math.abs(sn) * h) + 2, rh = Math.ceil(Math.abs(sn) * w + Math.abs(c) * h) + 2, up = new Int16Array(rw), stack = [];
          for (let j = 0; j < rh; j++) {
            for (let i = 0; i < rw; i++) { const u = i - rw / 2 + 0.5, v = j - rh / 2 + 0.5, x = Math.floor(u * c - v * sn + w / 2), z = Math.floor(u * sn + v * c + h / 2); up[i] = x >= 0 && z >= 0 && x < w && z < h && M[z * w + x] ? Math.min(up[i] + 1, S1) : 0; }
            stack.length = 0; for (let i = 0; i <= rw; i++) { const q = i < rw ? up[i] : 0; let at = i; while (stack.length && stack[stack.length - 1][1] >= q) { const [a, y] = stack.pop(); let wd = i - a, off = a; if (wd > S1) wd = S1; if (y >= S0 && wd >= S0 && (!R || y * wd > R.a)) R = { a: y * wd, u: off + wd / 2 - rw / 2, v: j + 1 - y / 2 - rh / 2, hx: wd / 2, hz: y / 2, t, c, sn }; at = a; } if (q) stack.push([at, q]); }
          }
        }
        if (!R || R.a < A0) break; if (!k) ang = R.t * 180 / PI;
        const cx = R.u * R.c - R.v * R.sn + w / 2, cz = R.u * R.sn + R.v * R.c + h / 2;   // (turned by t in the picture's own sense: our yaw is -t)
        for (let z = 0; z < h; z++) for (let x = 0; x < w; x++) { const dx = x + 0.5 - cx, dz = z + 0.5 - cz; if (Math.abs(dx * R.c + dz * R.sn) <= R.hx + 0.5 && Math.abs(dz * R.c - dx * R.sn) <= R.hz + 0.5) M[z * w + x] = 0; }
        const X = cx + bx + X0, Z = cz + bz + Z0, yaw = -R.t, ca = Math.cos(yaw), sa = Math.sin(yaw), hx = R.hx - 0.25, hz = R.hz - 0.25; let sd = 0; for (let e = 0; e < 4; e++) sd |= side(X, Z, ca, sa, hx, hz, e) << (e * 2);
        let q = 0, qn = 0, qm = 0, wet = 0; for (let e = 0; e < 40; e++) { const a = e / 40 * PI * 2, rr = Math.hypot(hx, hz) + 14, x = X + Math.sin(a) * rr, z = Z + Math.cos(a) * rr, i = Math.floor(x - X0), j = Math.floor(z - Z0), y = i >= 0 && j >= 0 && i < W && j < H ? g.T[j * W + i] : 0; if (y > 3) { q += y; qn++; } qm++; if (g.at(X + Math.sin(a) * (rr + 30), Z + Math.cos(a) * (rr + 30)) === 255) wet++; }
        const tall = qn ? q / qn : 0; if (cls === 3 && list.length > 2200 && tall > 15 && wet < 6 && qn > 5) sd |= 256; if (wet > 5) sd |= 512; sd |= Math.min(15, Math.round(tall / 6)) << 10;
        const tx = Math.floor(X / 256), tz = Math.floor(Z / 256), key = tx + '_' + tz; (out[key] = out[key] || []).push(cls, Math.round((X - tx * 256) * 4), Math.round((Z - tz * 256) * 4), Math.round(yaw * 500), Math.round(hx * 4), Math.round(hz * 4), sd); stat[cls][1]++; if (sd & 256) stat[cls][3]++; if ([0, 2, 4, 6].some(e => (sd >> e & 3) === 1)) stat[cls][2]++;
      }
    }
  }
  console.log(cls, 'patches', stat[cls][0], 'rectangles', stat[cls][1], 'on a street', stat[cls][2], 'estate', stat[cls][3], process.uptime().toFixed(0) + 's');
}
// places a mission, a room or the map names: nothing solid of ours within 5 m of them (run this again when the story moves)
{ const G = path.join(__dirname, '../../js'), keep = [], files = ['places.js', 'stand.js', 'missions.js', ...['story', 'rooms'].flatMap(d => fs.readdirSync(G + '/' + d).filter(f => /\.js$/.test(f)).map(f => d + '/' + f))]; for (const f of files) { if (!fs.existsSync(G + '/' + f)) continue; const s = fs.readFileSync(G + '/' + f, 'utf8'); for (const m of s.matchAll(/x: *(-?[\d.]+), *z: *(-?[\d.]+)/g)) if (Math.abs(m[1]) + Math.abs(m[2]) > 60) keep.push(+m[1], +m[2]); for (const m of s.matchAll(/door: *\[(-?[\d.]+), *(-?[\d.]+)/g)) keep.push(+m[1], +m[2]); } out.keep = keep; console.log('places kept free', keep.length / 2); }
fs.mkdirSync(path.join(__dirname, '../../assets/yards'), { recursive: true }); fs.writeFileSync(path.join(__dirname, '../../assets/yards/lots.json'), JSON.stringify(out));
