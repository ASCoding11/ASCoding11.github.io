/*
 * Longspur: the land, as numbers. Nothing here draws. It makes the Cinder basin once, from a fixed seed:
 *
 *   LS.land.H        heights, a 2049 x 2049 grid of 2 m squares (x and z from -2048 to 2048), Float32
 *   LS.land.h(x, z)  the ground height there        .n(x, z, out) its normal        .slope(x, z) how steep (tan)
 *   LS.land.road(x, z) 0..1 on a trail or the railway bed        .veg(x, z) 0..1 how much grows there
 *   LS.land.riverDist(x, z), .waterY(x), .depth(x, z)           the Cinder river (it runs west to east)
 *   LS.land.regions(x, z, out) -> { mesa, up, desert, prairie } how much each kind of country counts there
 *   LS.land.P        the named places, { x, z, y, r };  LS.land.trails  the trails as lines of points 4 m apart
 *   LS.land.route(a, b) the trail points from one place to another;  LS.land.ray(...) where a line meets the ground
 *   LS.col           everything solid that is not ground: trunks, rocks, walls, floors (see the end of this file)
 *
 * How the land is made (bake): a rough shape on a 4 m grid from region masks and noise (mesas with a bench half way up,
 * uplands, desert, prairie, the rim), places flattened, stretched to 2 m, then trails and the railway cut in, the river
 * channel, small bumps and the ledges of the cliffs. About a second and a half on a laptop.
 */
(function () {
'use strict';
const LS = window.LS, { clamp, lerp, smooth } = LS;
const SIZE = 4096, HALF = 2048, G = 2049, CELL = 2, MG = 1025, MC = 4;
const N = LS.noise(7), N2 = LS.noise(31), MESA = 0.585;
const land = LS.land = { SIZE, HALF, G, CELL, H: null, ready: false };

// ---------- the river ----------
const zr = (x) => 190 + 105 * Math.sin(x / 560 + 0.4) + 50 * Math.sin(x / 230 + 2.1);
const zr1 = (x) => 105 / 560 * Math.cos(x / 560 + 0.4) + 50 / 230 * Math.cos(x / 230 + 2.1);
land.riverZ = zr;
land.riverDist = (x, z) => Math.abs(z - zr(x)) / Math.sqrt(1 + zr1(x) * zr1(x));
land.waterY = (x) => 5 - 0.0016 * x;
land.riverW = (x) => 11 + 3.5 * Math.sin(x / 97) + 2 * Math.sin(x / 41 + 1);            // half the width of the water
const FORDS = [-620, 1480];                                                            // where a trail wades across
const fordAt = (x) => { let f = 0; for (const q of FORDS) f = Math.max(f, 1 - smooth(14, 40, Math.abs(x - q))); return f; };

// ---------- the places ----------
// r: how far the ground is levelled; f: how far it then blends back into the land; y: fixed height (else the land's own)
const P = land.P = {
  town: { name: 'Longspur', x: 0, z: 0, rx: 215, rz: 128, f: 70, y: 13 },
  depot: { name: 'Longspur Depot', x: 265, z: -150, r: 60, f: 45, y: 13.4 },
  ranch: { name: 'Halloran Ranch', x: 1050, z: 980, r: 125, f: 90 },
  mine: { name: 'Pewter Mine', x: 1280, z: -1180, r: 48, f: 50 },
  hideout: { name: 'Hollow Rock', x: -1180, z: -1080, r: 62, f: 26 },
  station: { name: 'Dry Wells', x: -1150, z: 1180, r: 46, f: 60 },
  bench: { name: 'Coyote Bench', x: -520, z: -620, r: 24, f: 30, camp: 1 },
  pine: { name: 'Split Pine', x: 720, z: -900, r: 24, f: 30, camp: 1 },
  salt: { name: 'Salt Pan Camp', x: -1520, z: 700, r: 24, f: 30, camp: 1 },
  bend: { name: 'Cottonwood Bend', x: 1500, z: 20, r: 24, f: 30, camp: 1 },
  bridge: { name: 'Cinder Bridge', x: 70, z: zr(70), r: 0, f: 0, pt: 1 },
  trestle: { name: 'Kettle Trestle', x: -800, z: zr(-800), r: 0, f: 0, pt: 1 }
};
// the trails: [from, to, control points]. The railway is the last one and is levelled harder.
const TRAILS = [
  ['town', 'ranch', [[40, 50], [70, 200], [70, zr(70)], [90, 360], [300, 540], [700, 800], [960, 940]], 0],
  ['town', 'depot', [[125, -6], [200, -70], [245, -125]], 0],
  ['depot', 'mine', [[290, -150], [330, -200], [520, -380], [800, -700], [1050, -980], [1262, -1158]], 0],
  ['town', 'bench', [[-125, -4], [-300, -220], [-430, -470], [-512, -606]], 0],
  ['bench', 'hideout', [[-530, -632], [-700, -760], [-900, -880], [-1040, -990], [-1150, -1062]], 2],
  ['town', 'station', [[-128, 8], [-400, 56], [-620, zr(-620)], [-760, 380], [-960, 800], [-1130, 1160]], 0],
  ['mine', 'pine', [[1240, -1150], [1000, -1080], [820, -960], [735, -912]], 0],
  ['station', 'salt', [[-1170, 1160], [-1330, 980], [-1500, 720]], 0],
  ['ranch', 'bend', [[1080, 900], [1300, 600], [1480, zr(1480)], [1500, 40]], 0],
  ['east', 'west', [[2060, -300], [1200, -232], [600, -178], [265, -168], [-200, -152], [-520, -84], [-800, zr(-800)], [-1100, 400], [-1500, 750], [-2060, 1050]], 1]
];
land.TRAILS = TRAILS;
const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
function spline(pts, step) { // points `step` metres apart along a smooth line through pts
  const out = [], n = pts.length; let carry = 0, px = pts[0][0], pz = pts[0][1]; out.push([px, pz]);
  for (let i = 0; i < n - 1; i++) { const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(n - 1, i + 2)];
    for (let k = 1; k <= 64; k++) { const t = k / 64, x = cr(a[0], b[0], c[0], d[0], t), z = cr(a[1], b[1], c[1], d[1], t), L = Math.hypot(x - px, z - pz); carry += L; px = x; pz = z; if (carry >= step) { out.push([x, z]); carry = 0; } } }
  out.push([pts[n - 1][0], pts[n - 1][1]]); return out;
}

// ---------- what kind of country ----------
land.regions = function (x, z, o) {
  const X = x + (N.fbm(x / 700 + 3.1, z / 700 + 8.2, 2) - 0.5) * 420, Z = z + (N.fbm(x / 700 + 9.7, z / 700 + 1.4, 2) - 0.5) * 420;
  o.mesa = smooth(-150, -600, X) * smooth(-250, -650, Z); o.up = smooth(350, 850, X) * smooth(-320, -760, Z);
  o.desert = smooth(-300, -850, X) * smooth(480, 950, Z); o.prairie = smooth(300, 800, X) * smooth(520, 950, Z); return o;
};
const RG = { mesa: 0, up: 0, desert: 0, prairie: 0 };
function mesaField(x, z) { // above about 0.6 the ground steps up to a plateau
  const wx = (N.fbm(x / 240 + 11, z / 240 + 5, 3) - 0.5) * 170, wz = (N.fbm(x / 240 + 2, z / 240 + 17, 3) - 0.5) * 170;
  let m = N.fbm((x + wx) / 470 + 1.7, (z + wz) / 470 + 4.3, 4);
  const dx = (x - P.hideout.x) / 300, dz = (z - P.hideout.z) / 300; m += 0.2 * Math.exp(-(dx * dx + dz * dz));   // Hollow Rock is always inside one
  return m;
}
// The rough shape, before places, trails and the river. It carries on past the edge of the map (x or z beyond 2048), where
// terrain.js draws it coarsely as the far country: mountains to the north, open desert and prairie to the south.
function rough(x, z) {
  const r = land.regions(x, z, RG), R = Math.hypot(x, z);
  let h = 15 + 30 * (N.fbm(x / 1100 + 0.3, z / 1100 + 0.9, 3) - 0.5) - clamp(z, -2600, 2600) * 0.011;
  h += 7 * (N.fbm(x / 260, z / 260, 3) - 0.5) * (1 + r.prairie * 1.4 - r.desert * 0.6);
  if (r.mesa > 0.004) { const m = mesaField(x, z), top = 52 + 66 * N.vn(x / 900 + 3, z / 900 + 7), s1 = smooth(MESA, MESA + 0.014, m), s2 = smooth(MESA + 0.03, MESA + 0.044, m), t = smooth(MESA - 0.13, MESA, m);
    h += r.mesa * (top * (0.42 * s1 + 0.58 * s2) + 20 * t * t + s2 * 9 * (N.fbm(x / 120, z / 120, 3) - 0.5)); }
  if (r.desert > 0.004) { const b = N2.fbm(x / 310 + 50, z / 310 + 20, 3), s = smooth(0.66, 0.675, b) * r.desert; h = lerp(h, 11 + 2.2 * (N.fbm(x / 150, z / 150, 2) - 0.5), r.desert * 0.82) + s * (34 + 30 * N2.vn(x / 500, z / 500)) + smooth(0.6, 0.67, b) * r.desert * 9; }
  if (r.up > 0.004) { const ramp = smooth(0, 1, ((x - 300) + (-z - 300)) / 2500); h += r.up * (14 + 90 * ramp + (150 + 210 * ramp) * N.ero(x / 760 + 4, z / 760 + 2, 6) + (10 + 26 * ramp) * (N2.ridged(x / 230 + 7, z / 230 + 3, 4) - 0.32)); }
  // the far country and the wall along the north edge
  const nb = smooth(-1760, -2060, z); if (nb > 0) h += nb * nb * 120 * (0.4 + r.up + r.mesa * 0.6);
  if (R > 1850) { const out = smooth(1850, 5200, R), nrt = smooth(0.3, -0.7, z / R), est = smooth(0.2, 0.9, x / R); h += out * (40 + 260 * nrt) * (0.6 + 0.4 * est) + out * (160 + 900 * nrt * (0.35 + 0.65 * est)) * N.ero(x / 2600 + 3, z / 2600 + 1, 5); }
  // the river's wide valley
  const rd = land.riverDist(x, z), wy = land.waterY(clamp(x, -2600, 2600)), v = Math.exp(-(rd * rd) / (190 * 190));
  h = lerp(h, wy + 2.6 + (h - wy) * 0.22, v);
  return h;
}
land.rough = rough;
// bare, trodden ground in and around Longspur: Main Street, the lane south to the bridge trail, the depot's yard (0..1)
land.street = (x, z) => Math.max((1 - smooth(11, 23, Math.abs(z))) * (1 - smooth(128, 150, Math.abs(x))), z > -6 && z < 62 ? (1 - smooth(6, 15, Math.abs(x - 40))) * (1 - smooth(46, 62, z)) : 0, 1 - smooth(20, 38, Math.hypot(x - 265, z + 152)), (1 - smooth(5, 12, Math.abs(z + 6 + (x - 125) * 0.83))) * (x > 118 && x < 250 ? 1 : 0) * 0.8);
// The border of the map: straight lines between the rough land sampled every 64 m, so the far country (a coarse mesh in
// terrain.js) meets the near ground without a gap. land.edge(x, z) is that height at the border point nearest (x, z).
let ES = null;
land.edge = function (x, z) {
  if (!ES) { ES = [new Float32Array(65), new Float32Array(65), new Float32Array(65), new Float32Array(65)]; for (let i = 0; i <= 64; i++) { const t = i * 64 - HALF; ES[0][i] = rough(-HALF, t); ES[1][i] = rough(HALF, t); ES[2][i] = rough(t, -HALF); ES[3][i] = rough(t, HALF); } }
  const dx = HALF - Math.abs(x), dz = HALF - Math.abs(z), a = dx < dz ? ES[x < 0 ? 0 : 1] : ES[z < 0 ? 2 : 3], f = clamp(((dx < dz ? z : x) + HALF) / 64, 0, 63.999), i = Math.floor(f);
  return lerp(a[i], a[i + 1], f - i);
};
function siteMask(p, x, z) { const dx = x - p.x, dz = z - p.z, d = p.rx ? Math.hypot(dx / p.rx, dz / p.rz) * p.rx : Math.hypot(dx, dz), r = p.rx || p.r; return r ? 1 - smooth(r, r + p.f, d) : 0; }

// ---------- bake ----------
land.bake = async function (say) {
  const tick = () => new Promise((r) => setTimeout(r, 0)), t0 = performance.now();
  // 1. the rough shape on a 4 m grid, with the places levelled
  for (const k in P) { const p = P[k]; if (p.y == null) p.y = rough(p.x, p.z); }
  P.hideout.y = rough(-700, -760) + 13;
  const M = new Float32Array(MG * MG), sites = Object.keys(P).map((k) => P[k]).filter((p) => p.r || p.rx);
  for (let j = 0; j < MG; j++) { const z = j * MC - HALF; for (let i = 0; i < MG; i++) { const x = i * MC - HALF; let h = rough(x, z);
      for (const p of sites) { if (Math.abs(x - p.x) > 400 || Math.abs(z - p.z) > 400) continue; const m = siteMask(p, x, z); if (m > 0) h = lerp(h, p.y, m); }
      M[j * MG + i] = h; } if ((j & 63) === 0) { if (say) say(0.02 + 0.3 * j / MG); await tick(); } }
  const mh = (x, z) => { const fx = clamp((x + HALF) / MC, 0, MG - 1.001), fz = clamp((z + HALF) / MC, 0, MG - 1.001), i = Math.floor(fx), j = Math.floor(fz), a = fx - i, b = fz - j, k = j * MG + i; return (M[k] * (1 - a) + M[k + 1] * a) * (1 - b) + (M[k + MG] * (1 - a) + M[k + MG + 1] * a) * b; };
  // 2. stretch to 2 m (smooth curves between the 4 m points, so cliffs keep their edge)
  const H = land.H = new Float32Array(G * G), row = new Float32Array(MG * G);
  for (let j = 0; j < MG; j++) for (let i = 0; i < G; i++) { const q = i >> 1; if (!(i & 1)) { row[j * G + i] = M[j * MG + q]; continue; } const a = M[j * MG + Math.max(0, q - 1)], b = M[j * MG + q], c = M[j * MG + q + 1], d = M[j * MG + Math.min(MG - 1, q + 2)]; row[j * G + i] = clamp(cr(a, b, c, d, 0.5), Math.min(b, c) - 2, Math.max(b, c) + 2); }
  for (let j = 0; j < G; j++) { const q = j >> 1; for (let i = 0; i < G; i++) { if (!(j & 1)) { H[j * G + i] = row[q * G + i]; continue; } const a = row[Math.max(0, q - 1) * G + i], b = row[q * G + i], c = row[(q + 1) * G + i], d = row[Math.min(MG - 1, q + 2) * G + i]; H[j * G + i] = clamp(cr(a, b, c, d, 0.5), Math.min(b, c) - 2, Math.max(b, c) + 2); } }
  if (say) say(0.4); await tick();
  // 3. trails and the railway: a line of target heights that never climbs faster than `grade`, pressed into the ground
  const RM = land.RM = new Uint8Array(G * G), RT = new Float32Array(G * G), trails = land.trails = [];
  // a trail finds its own way between its control points: the cheapest line over a 24 m grid, where steep ground and water cost dear
  const PC = 24, PN = Math.floor(SIZE / PC) + 1, PH = new Float32Array(PN * PN); for (let j = 0; j < PN; j++) for (let i = 0; i < PN; i++) PH[j * PN + i] = mh(i * PC - HALF, j * PC - HALF);
  const gsc = new Float32Array(PN * PN), from = new Int32Array(PN * PN), shut = new Uint8Array(PN * PN);
  function way(p0, p1, fords) {
    const a = clamp(Math.round((p0[1] + HALF) / PC), 0, PN - 1) * PN + clamp(Math.round((p0[0] + HALF) / PC), 0, PN - 1), b = clamp(Math.round((p1[1] + HALF) / PC), 0, PN - 1) * PN + clamp(Math.round((p1[0] + HALF) / PC), 0, PN - 1), bx = b % PN, bz = (b / PN) | 0;
    gsc.fill(1e12); shut.fill(0); gsc[a] = 0; from[a] = -1; const heap = [[0, a]];
    while (heap.length) { let m = 0; for (let i = 1; i < heap.length; i++) if (heap[i][0] < heap[m][0]) m = i; const cur = heap[m][1]; heap[m] = heap[heap.length - 1]; heap.pop(); if (shut[cur]) continue; shut[cur] = 1; if (cur === b) break; const cx = cur % PN, cz = (cur / PN) | 0;
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dz) continue; const nx = cx + dx, nz = cz + dz; if (nx < 2 || nz < 2 || nx >= PN - 2 || nz >= PN - 2) continue; const k = nz * PN + nx; if (shut[k]) continue;
        const d = PC * (dx && dz ? 1.414 : 1), sl = Math.abs(PH[k] - PH[cur]) / d, wx = nx * PC - HALF, wz = nz * PC - HALF; let c = d * (1 + 90 * sl * sl + (sl > 0.4 ? 60 : 0));
        if (wz > -60 && wz < 440 && land.riverDist(wx, wz) < land.riverW(wx) + 16) { let ok = false; for (const f of fords) if (Math.hypot(wx - f[0], wz - f[1]) < 40) ok = true; if (!ok) c += 5000; }
        const g2 = gsc[cur] + c; if (g2 < gsc[k]) { gsc[k] = g2; from[k] = cur; heap.push([g2 + Math.hypot(nx - bx, nz - bz) * PC, k]); } } }
    const out = []; for (let k = b; k !== a && k >= 0; k = from[k]) out.unshift([(k % PN) * PC - HALF, ((k / PN) | 0) * PC - HALF]); return out;
  }
  for (const [a, b, pts0, rail] of TRAILS) {
    let pts = pts0; if (!rail) { const fords = pts0.filter((q) => Math.abs(q[1] - zr(q[0])) < 2); pts = [pts0[0]]; for (let i = 0; i < pts0.length - 1; i++) { const leg = way(pts0[i], pts0[i + 1], fords); for (let k = 2; k < leg.length - 2; k += 3) pts.push(leg[k]); pts.push(pts0[i + 1]); } }
    const line = spline(pts, 4), n = line.length, y = new Float32Array(n), g = (rail === 1 ? 0.012 : 0.16) * 4;
    for (let i = 0; i < n; i++) y[i] = mh(line[i][0], line[i][1]);
    if (rail === 1) { for (let pass = 0; pass < 60; pass++) for (let i = 1; i < n - 1; i++) y[i] = (y[i - 1] + y[i] * 2 + y[i + 1]) / 4; for (let i = 0; i < n; i++) { const rd = land.riverDist(line[i][0], line[i][1]); y[i] = Math.max(y[i], land.waterY(line[i][0]) + 7.5 - smooth(60, 260, rd) * 3); } }
    else if (rail === 2) { for (let i = 1; i < n; i++) y[i] = Math.min(y[i], y[i - 1] + 0.05 * 4); }                                             // the slot canyon into Hollow Rock: only ever cut
    else { for (let pass = 0; pass < 8; pass++) for (let i = 1; i < n - 1; i++) y[i] = (y[i - 1] + y[i] * 2 + y[i + 1]) / 4; }
    const g2 = rail === 1 ? g : 0.42 * 4; for (let i = 1; i < n; i++) y[i] = Math.min(y[i], y[i - 1] + g2); for (let i = n - 2; i >= 0; i--) y[i] = Math.min(y[i], y[i + 1] + g2);
    if (rail === 1) for (let i = 1; i < n; i++) y[i] = Math.max(y[i], y[i - 1] - g), y[n - 1 - i] = Math.max(y[n - 1 - i], y[n - i] - g);
    const T = { a, b, rail: rail === 1, pts: line.map((p, i) => ({ x: p[0], z: p[1], y: y[i] })) }; trails.push(T);
    for (let i = 0; i < n - 1; i++) for (let s = 0; s < 2; s++) { const t = s / 2, x = lerp(line[i][0], line[i + 1][0], t), z = lerp(line[i][1], line[i + 1][1], t), ty = lerp(y[i], y[i + 1], t), cut = Math.max(0, mh(x, z) - ty);
      const rd = land.riverDist(x, z), wet = rd < land.riverW(x) + 9; if (wet && (rail === 1 || Math.abs(x - 70) < 30)) continue;                    // bridges: the ground under them is left alone
      const core = rail === 1 ? 2.6 : rail === 2 ? 2.6 : 1.9, R = core + (rail === 1 ? 4.5 : 3.2) + cut * (rail === 2 ? 0.1 : 0.5), i0 = Math.round((x + HALF) / CELL), j0 = Math.round((z + HALF) / CELL), q = Math.ceil(R / CELL);
      for (let dj = -q; dj <= q; dj++) for (let di = -q; di <= q; di++) { const ii = i0 + di, jj = j0 + dj; if (ii < 0 || jj < 0 || ii >= G || jj >= G) continue; const d = Math.hypot(ii * CELL - HALF - x, jj * CELL - HALF - z), w = Math.round(255 * (1 - smooth(core, R, d))), k = jj * G + ii; if (w > RM[k]) { RM[k] = w; RT[k] = wet ? Math.min(ty, H[k]) : ty; } } }
  }
  for (let k = 0; k < G * G; k++) if (RM[k]) H[k] = lerp(H[k], RT[k], RM[k] / 255);
  if (say) say(0.5); await tick();
  // 4. the river's channel, small bumps, ledges on the cliffs
  for (let j = 1; j < G - 1; j++) { const z = j * CELL - HALF; for (let i = 1; i < G - 1; i++) { const x = i * CELL - HALF, k = j * G + i; let h = H[k];
      const sx = (H[k + 1] - H[k - 1]) / 4, sz = (H[k + G] - H[k - G]) / 4, sl = Math.hypot(sx, sz), road = RM[k] / 255;
      let flat = road; if (Math.abs(x) < 300 && Math.abs(z) < 220) flat = Math.max(flat, siteMask(P.town, x, z), siteMask(P.depot, x, z));
      const rough2 = (0.3 + smooth(0.15, 0.9, sl) * 1.6) * (1 - flat);
      h += ((N.fbm(x / 37, z / 37, 3) - 0.5) * 2.6 + (N2.vn(x / 5.3, z / 5.3) - 0.5) * 0.42 + (N2.vn(x / 1.9, z / 1.9) - 0.5) * 0.1) * rough2;
      if (sl > 0.55) h += 1.5 * Math.sin(h / 5.2 + N.vn(x / 70, z / 70) * 5) * smooth(0.55, 1.4, sl) * (1 - flat);
      if (z > -40 && z < 420) { const rd = land.riverDist(x, z), w = land.riverW(x); if (rd < w + 9) { const wy = land.waterY(x), f = fordAt(x), dp = lerp(1.5, 0.42, f) * (1 - 0.55 * smooth(0, w, rd) * smooth(0, w, rd)), c = smooth(w + 8, w - 1.5, rd); h = lerp(h, wy - dp + (N2.vn(x / 4, z / 4) - 0.5) * 0.2, c); } }
      const de = Math.min(x + HALF, HALF - x, z + HALF, HALF - z); if (de < 96 && !(z > -40 && z < 420 && land.riverDist(x, z) < land.riverW(x) + 40)) h = lerp(land.edge(x, z), h, Math.max(smooth(0, 96, de), road));
      H[k] = h; } if ((j & 127) === 0) { if (say) say(0.5 + 0.35 * j / G); await tick(); } }
  // what grows where, 0..255 on the 4 m grid: less on trails, rock, steep ground, the town; more by the water
  const VG = land.VG = new Uint8Array(MG * MG), o = { mesa: 0, up: 0, desert: 0, prairie: 0 };
  for (let j = 0; j < MG; j++) { const z = j * MC - HALF; for (let i = 0; i < MG; i++) { const x = i * MC - HALF, k2 = Math.min(G - 2, j * 2) * G + Math.min(G - 2, i * 2), sl = Math.hypot(H[k2 + 1] - H[k2], H[k2 + G] - H[k2]) / 2;
      land.regions(x, z, o); const rd = land.riverDist(x, z), w = land.riverW(x);
      let v = 0.5 + 0.38 * o.prairie - 0.3 * o.desert - 0.12 * o.mesa + 0.12 * o.up + 0.42 * Math.exp(-(rd * rd) / (90 * 90)) + (N.fbm(x / 170 + 40, z / 170 + 60, 3) - 0.5) * 0.7;
      v *= 1 - smooth(0.42, 0.85, sl); v *= 1 - RM[k2] / 255; v *= (1 - 0.96 * land.street(x, z)) * (1 - 0.1 * siteMask(P.town, x, z)); if (rd < w + 1.5) v = 0;
      for (const p of sites) if (p !== P.town && Math.abs(x - p.x) < 200 && Math.abs(z - p.z) < 200) v *= 1 - 0.8 * siteMask(p, x, z) * (p === P.ranch ? 0.35 : 1);
      VG[j * MG + i] = clamp(Math.round(v * 255), 0, 255); } }
  // 5. the highest and lowest ground of every 64 m square and of the squares above it (what to draw, where a view ends)
  const MM = land.MM = []; let n = (G - 1) / 32, cell = 32;
  { const lo = new Float32Array(n * n), hi = new Float32Array(n * n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let a = 1e9, b = -1e9; for (let v = 0; v <= cell; v += 2) for (let u = 0; u <= cell; u += 2) { const q = H[(j * cell + v) * G + i * cell + u]; if (q < a) a = q; if (q > b) b = q; } lo[j * n + i] = a - 1; hi[j * n + i] = b + 1; } MM.push({ n, lo, hi }); }
  while (n > 1) { const p = MM[MM.length - 1], m = n / 2, lo = new Float32Array(m * m), hi = new Float32Array(m * m); for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) { const k = j * 2 * n + i * 2; lo[j * m + i] = Math.min(p.lo[k], p.lo[k + 1], p.lo[k + n], p.lo[k + n + 1]); hi[j * m + i] = Math.max(p.hi[k], p.hi[k + 1], p.hi[k + n], p.hi[k + n + 1]); } MM.push({ n: m, lo, hi }); n = m; }
  for (const k in P) { const p = P[k]; p.y = land.h(p.x, p.z); }
  for (const T of trails) for (const q of T.pts) q.y = T.rail ? q.y : land.h(q.x, q.z);
  land.ready = true; land.bakeMs = performance.now() - t0; if (say) say(0.88);
};

// ---------- asking about the ground ----------
land.h = function (x, z) {
  const H = land.H, fx = clamp((x + HALF) / CELL, 0, G - 1.001), fz = clamp((z + HALF) / CELL, 0, G - 1.001), i = Math.floor(fx), j = Math.floor(fz), a = fx - i, b = fz - j, k = j * G + i;
  return (H[k] * (1 - a) + H[k + 1] * a) * (1 - b) + (H[k + G] * (1 - a) + H[k + G + 1] * a) * b;
};
land.n = function (x, z, o) { const e = 1.2, sx = (land.h(x + e, z) - land.h(x - e, z)) / (2 * e), sz = (land.h(x, z + e) - land.h(x, z - e)) / (2 * e), l = 1 / Math.sqrt(sx * sx + sz * sz + 1); o.x = -sx * l; o.y = l; o.z = -sz * l; return o; };
land.slope = function (x, z) { const e = 1.2; return Math.hypot(land.h(x + e, z) - land.h(x - e, z), land.h(x, z + e) - land.h(x, z - e)) / (2 * e); };
land.road = function (x, z) { const i = Math.round((x + HALF) / CELL), j = Math.round((z + HALF) / CELL); return i < 0 || j < 0 || i >= G || j >= G ? 0 : land.RM[j * G + i] / 255; };
land.veg = function (x, z) { const fx = clamp((x + HALF) / MC, 0, MG - 1.001), fz = clamp((z + HALF) / MC, 0, MG - 1.001), i = Math.floor(fx), j = Math.floor(fz), a = fx - i, b = fz - j, k = j * MG + i, V = land.VG; return ((V[k] * (1 - a) + V[k + 1] * a) * (1 - b) + (V[k + MG] * (1 - a) + V[k + MG + 1] * a) * b) / 255; };
land.depth = function (x, z) { if (z < -60 || z > 440) return 0; const rd = land.riverDist(x, z); if (rd > land.riverW(x) + 10) return 0; return Math.max(0, land.waterY(x) - land.h(x, z)); };
land.inside = (x, z, m) => Math.abs(x) < HALF - (m || 70) && Math.abs(z) < HALF - (m || 70);
// where a line from (ox, oy, oz) along the unit direction first meets the ground, or -1 within `max` metres
land.ray = function (ox, oy, oz, dx, dy, dz, max) {
  let t = 0, last = 0, step = 1.5; const top = land.MM ? land.MM[land.MM.length - 1].hi[0] : 500;
  while (t < max) { const y = oy + dy * t; if (dy >= 0 && y > top) return -1; const g = land.h(ox + dx * t, oz + dz * t); if (y < g) { let a = last, b = t; for (let i = 0; i < 7; i++) { const m = (a + b) / 2; if (oy + dy * m < land.h(ox + dx * m, oz + dz * m)) b = m; else a = m; } return b; } last = t; step = Math.max(1.5, (y - g) * 0.4); t += step; }
  return -1;
};
// can one point see another over the ground (eye heights included by the caller)
land.sees = function (ax, ay, az, bx, by, bz) { const dx = bx - ax, dy = by - ay, dz = bz - az, d = Math.hypot(dx, dy, dz); if (d < 0.5) return true; return land.ray(ax, ay, az, dx / d, dy / d, dz / d, d - 0.6) < 0; };

// ---------- getting about on the trails ----------
land.route = function (from, to) { // the trail points from one named place to another (a short search over the few trails)
  const T = land.trails.filter((t) => !t.rail), dist = {}, prev = {}, open = [from]; dist[from] = 0;
  while (open.length) { open.sort((a, b) => dist[a] - dist[b]); const u = open.shift(); if (u === to) break; for (const t of T) { const v = t.a === u ? t.b : t.b === u ? t.a : null; if (!v) continue; const d = dist[u] + t.pts.length; if (dist[v] == null || d < dist[v]) { dist[v] = d; prev[v] = [u, t]; if (open.indexOf(v) < 0) open.push(v); } } }
  if (dist[to] == null) return null; const out = []; let at = to; while (at !== from) { const [u, t] = prev[at], seg = t.a === u ? t.pts : t.pts.slice().reverse(); out.unshift(...seg); at = u; } return out;
};
land.nearTrail = function (x, z, o) { let best = 1e9; for (const t of land.trails) { if (t.rail) continue; for (let i = 0; i < t.pts.length; i += 3) { const p = t.pts[i], d = (p.x - x) * (p.x - x) + (p.z - z) * (p.z - z); if (d < best) { best = d; o.t = t; o.i = i; } } } o.d = Math.sqrt(best); return o; };
land.placeNear = function (x, z) { let best = null, bd = 1e9; for (const k in P) { const p = P[k], d = Math.hypot(p.x - x, p.z - z); if (d < bd) { bd = d; best = k; } } return { id: best, d: bd }; };

// ---------- solid things ----------
// circles (trunks, rocks, posts), boxes turned any way (walls) and floors (porches, bridges: a top you can stand on).
// All sit in a grid of 16 m squares. push() moves a round body out of them; ray() finds what a bullet or the camera meets.
const CG = 16, CN = SIZE / CG, cells = new Array(CN * CN), col = LS.col = { list: [], stamp: 1 };
const cellOf = (x, z) => clamp(Math.floor((z + HALF) / CG), 0, CN - 1) * CN + clamp(Math.floor((x + HALF) / CG), 0, CN - 1);
function put(c, x0, z0, x1, z1) { col.list.push(c); c.seen = 0; return into(c, x0, z0, x1, z1); }
function into(c, x0, z0, x1, z1) { const i0 = clamp(Math.floor((x0 + HALF) / CG), 0, CN - 1), i1 = clamp(Math.floor((x1 + HALF) / CG), 0, CN - 1), j0 = clamp(Math.floor((z0 + HALF) / CG), 0, CN - 1), j1 = clamp(Math.floor((z1 + HALF) / CG), 0, CN - 1); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) (cells[j * CN + i] = cells[j * CN + i] || []).push(c); return c; }
// kind: what it is made of, for the sound and dust of a hit ('wood', 'rock', 'metal', 'glass', 'plant')
col.circle = (x, z, r, y0, y1, kind) => put({ t: 0, x, z, r, y0, y1, kind: kind || 'wood' }, x - r, z - r, x + r, z + r);
col.box = (x, z, hx, hz, rot, y0, y1, kind) => { const c = Math.cos(rot || 0), s = Math.sin(rot || 0), e = Math.abs(hx * c) + Math.abs(hz * s), f = Math.abs(hx * s) + Math.abs(hz * c); return put({ t: 1, x, z, hx, hz, c, s, y0, y1, kind: kind || 'wood' }, x - e, z - f, x + e, z + f); };
col.floor = (x, z, hx, hz, rot, y, kind) => { const c = Math.cos(rot || 0), s = Math.sin(rot || 0), e = Math.abs(hx * c) + Math.abs(hz * s), f = Math.abs(hx * s) + Math.abs(hz * c); return put({ t: 2, x, z, hx, hz, c, s, y, kind: kind || 'wood' }, x - e, z - f, x + e, z + f); };
col.remove = (c) => { c.dead = true; };
// everything solid (and every floor) whose squares touch a box on the map, each once, into out
col.near = function (x0, z0, x1, z1, out) {
  out.length = 0; const st = ++col.stamp, i0 = clamp(Math.floor((x0 + HALF) / CG), 0, CN - 1), i1 = clamp(Math.floor((x1 + HALF) / CG), 0, CN - 1), j0 = clamp(Math.floor((z0 + HALF) / CG), 0, CN - 1), j1 = clamp(Math.floor((z1 + HALF) / CG), 0, CN - 1);
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const L = cells[j * CN + i]; if (L) for (let k = 0; k < L.length; k++) { const c = L[k]; if (c.dead || c.seen === st) continue; c.seen = st; out.push(c); } }
  return out;
};
// a solid thing that has moved (loose.js): change it to a circle ({ r }) or a turned box ({ hx, hz, rot }) somewhere else
col.move = function (c, o) {
  for (const a of [-CG, 0, CG]) for (const b of [-CG, 0, CG]) { const L = cells[cellOf(c.x + a, c.z + b)], i = L ? L.indexOf(c) : -1; if (i >= 0) L.splice(i, 1); }   // (nothing loose is wider than a square)
  c.x = o.x; c.z = o.z; c.y0 = o.y0; c.y1 = o.y1; let e, f; if (o.r != null) { c.t = 0; e = f = c.r = o.r; } else { c.t = 1; c.hx = o.hx; c.hz = o.hz; c.c = Math.cos(o.rot); c.s = Math.sin(o.rot); e = Math.abs(o.hx * c.c) + Math.abs(o.hz * c.s); f = Math.abs(o.hx * c.s) + Math.abs(o.hz * c.c); }
  into(c, o.x - e, o.z - f, o.x + e, o.z + f);
};
// the height to stand on at (x, z) for something whose feet are at y: the ground, or a floor within a step of it
col.ground = function (x, z, y) {
  let g = land.h(x, z); const L = cells[cellOf(x, z)]; col.kind = null; if (!L) return g;
  for (let i = 0; i < L.length; i++) { const c = L[i]; if (c.t !== 2 || c.dead) continue; const dx = x - c.x, dz = z - c.z, u = dx * c.c + dz * c.s, v = -dx * c.s + dz * c.c; if (Math.abs(u) <= c.hx && Math.abs(v) <= c.hz && c.y > g && c.y <= y + 0.55) { g = c.y; col.kind = c.kind; } }
  return g;
};
// move a body of radius r at p (x, z; feet at y, head at y + tall) out of anything solid; true if it touched
col.push = function (p, r, y, tall) {
  let hit = false; const i0 = clamp(Math.floor((p.x - r + HALF) / CG), 0, CN - 1), i1 = clamp(Math.floor((p.x + r + HALF) / CG), 0, CN - 1), j0 = clamp(Math.floor((p.z - r + HALF) / CG), 0, CN - 1), j1 = clamp(Math.floor((p.z + r + HALF) / CG), 0, CN - 1);
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const L = cells[j * CN + i]; if (!L) continue; for (let k = 0; k < L.length; k++) { const c = L[k]; if (c.t === 2 || c.dead || y + tall < c.y0 || y + 0.45 > c.y1) continue;
        if (c.t === 0) { const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), m = r + c.r; if (d < m && d > 1e-4) { p.x = c.x + dx / d * m; p.z = c.z + dz / d * m; hit = true; } }
        else { const dx = p.x - c.x, dz = p.z - c.z, u = dx * c.c + dz * c.s, v = -dx * c.s + dz * c.c, qx = clamp(u, -c.hx, c.hx), qz = clamp(v, -c.hz, c.hz); let ex = u - qx, ez = v - qz, d = Math.hypot(ex, ez);
          if (d < r) { if (d < 1e-4) { const ax = c.hx - Math.abs(u), az = c.hz - Math.abs(v); if (ax < az) { ex = Math.sign(u) || 1; ez = 0; d = -ax; } else { ex = 0; ez = Math.sign(v) || 1; d = -az; } const m = r - d; p.x += (ex * c.c - ez * c.s) * m; p.z += (ex * c.s + ez * c.c) * m; } else { const m = (r - d) / d; p.x += (ex * c.c - ez * c.s) * m; p.z += (ex * c.s + ez * c.c) * m; } hit = true; } } } }
  return hit;
};
// first solid thing along a line; returns the distance (or -1) and leaves what it was in col.hit
col.ray = function (ox, oy, oz, dx, dy, dz, max) {
  let best = -1; col.hit = null; const st = ++col.stamp, n = Math.ceil(max / 8);
  for (let s = 0; s <= n; s++) { const t = Math.min(max, s * 8), L = cells[cellOf(ox + dx * t, oz + dz * t)]; if (!L) continue;
    for (let k = 0; k < L.length; k++) { const c = L[k]; if (c.seen === st || c.t === 2 || c.dead) continue; c.seen = st; let d = -1;
      if (c.t === 0) { const fx = ox - c.x, fz = oz - c.z, a = dx * dx + dz * dz, b = fx * dx + fz * dz, q = fx * fx + fz * fz - c.r * c.r, disc = b * b - a * q; if (a > 1e-8 && disc > 0) { d = (-b - Math.sqrt(disc)) / a; if (d < 0) d = -1; } }
      else { const fx = ox - c.x, fz = oz - c.z, u = fx * c.c + fz * c.s, v = -fx * c.s + fz * c.c, du = dx * c.c + dz * c.s, dv = -dx * c.s + dz * c.c; let t0 = 0, t1 = max, ok = true;
        if (Math.abs(du) < 1e-7) { if (Math.abs(u) > c.hx) ok = false; } else { let a = (-c.hx - u) / du, b = (c.hx - u) / du; if (a > b) { const e = a; a = b; b = e; } t0 = Math.max(t0, a); t1 = Math.min(t1, b); }
        if (ok) { if (Math.abs(dv) < 1e-7) { if (Math.abs(v) > c.hz) ok = false; } else { let a = (-c.hz - v) / dv, b = (c.hz - v) / dv; if (a > b) { const e = a; a = b; b = e; } t0 = Math.max(t0, a); t1 = Math.min(t1, b); } }
        if (ok && t0 <= t1) d = t0; }
      if (d >= 0 && d <= max) { const y = oy + dy * d; if (y >= c.y0 && y <= c.y1 && (best < 0 || d < best)) { best = d; col.hit = c; } } } }
  return best;
};
// the nearest thing in the way between two points at head height: ground, wall, trunk or rock
col.sees = function (ax, ay, az, bx, by, bz) { const dx = bx - ax, dy = by - ay, dz = bz - az, d = Math.hypot(dx, dy, dz); if (d < 0.5) return true; if (!land.sees(ax, ay, az, bx, by, bz)) return false; return col.ray(ax, ay, az, dx / d, dy / d, dz / d, d - 0.3) < 0; };

LS.system({ name: 'land', order: 0, init: async () => { await land.bake(LS.say); } });
})();
