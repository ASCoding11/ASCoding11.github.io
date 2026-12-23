/*
 * In the air: a light helicopter with five seats. Built from slices, not carved; it stands on its skids at y = 0. Its "wheels" are its two
 * rotors: one shape (rim) that turns round x, put on the mast lying flat and, a good deal smaller, on the side of the tail (wheelAt: x, y, z,
 * scale, lies flat). How it flies is in js/helis.js.
 */
import { Bag, place } from '../parts.mjs';
export const KINDS = {};
const PI = Math.PI, A = (B, w, h, d, r, m, x, y, z, near, yaw = 0, pitch = 0, roll = 0) => B.rbox(w, h, d, r, m, place(x, y, z, yaw, pitch, roll), near ? 2 : 1);
const curve = P => t => { if (t <= P[0][0]) return P[0][1]; if (t >= P[P.length - 1][0]) return P[P.length - 1][1]; let i = 0; while (i < P.length - 2 && t > P[i + 1][0]) i++; const g = j => j <= 0 ? (P[1][1] - P[0][1]) / (P[1][0] - P[0][0]) : j >= P.length - 1 ? (P[j][1] - P[j - 1][1]) / (P[j][0] - P[j - 1][0]) : (P[j + 1][1] - P[j - 1][1]) / (P[j + 1][0] - P[j - 1][0]), h = P[i + 1][0] - P[i][0], u = (t - P[i][0]) / h, u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * P[i][1] + (u3 - 2 * u2 + u) * h * g(i) + (3 * u2 - 2 * u3) * P[i + 1][1] + (u3 - u2) * h * g(i + 1); };

// the body from the tip of the tail to the nose: top, bottom, half its width
const Z0 = -6.75, Z1 = 2.42;
const topY = curve([[-6.75, 1.80], [-4.5, 1.86], [-2.7, 1.98], [-1.9, 2.10], [-0.9, 2.24], [0.2, 2.26], [0.9, 2.12], [1.5, 1.72], [2.0, 1.30], [2.3, 1.06], [2.42, 0.90]]);
const botY = curve([[-6.75, 1.60], [-4.5, 1.50], [-2.7, 1.24], [-1.9, 0.92], [-1.1, 0.62], [-0.3, 0.54], [1.2, 0.54], [1.9, 0.60], [2.3, 0.74], [2.42, 0.88]]);
const wide = curve([[-6.75, 0.08], [-4.5, 0.15], [-2.7, 0.33], [-1.9, 0.62], [-1.1, 0.90], [-0.3, 0.98], [0.7, 0.96], [1.3, 0.82], [1.9, 0.54], [2.3, 0.23], [2.42, 0.02]]);
const beltY = curve([[-1.6, 1.40], [-0.3, 1.28], [0.8, 1.24], [1.4, 1.16], [1.9, 1.06], [2.42, 0.90]]), roofY = z => z > 1.0 ? topY(z) : Math.min(topY(z), 1.98 + Math.max(0, z - 0.75) * 0.6);
const X = (z, y) => { const t = topY(z), b = botY(z), m = (t + b) / 2, h = Math.max(1e-3, (t - b) / 2), e = z < -2.6 ? 2 : 2.7, k = Math.min(1, Math.abs(y - m) / h); return wide(z) * Math.pow(Math.max(0, 1 - Math.pow(k, e)), 1 / e) * (z > -2 && y > m ? 1 - 0.10 * k * k : 1); };
const FLOOR = 0.74;

KINDS.heli = {
  name: 'Kestrel 5', color: '#e9e7e0', any: true, built: true, air: true, W: 1.96, H: 2.62, wb: 2.6, nose: 1.12, tail: 5.45, R: 0.3, wide: 0.05, track: 0.01, seat: [0.42, 1.06, 0.52], tris: [26000, 7600, 2300, 420],
  wheelAt: [[0, 3.02, -0.45, 1, 1], [0.30, 1.86, -6.42, 0.178, 0]],
  // a hub and two blades, turning round x; the blades taper a little and droop toward their ends
  rim: l => {
    const B = new Bag(), n = l ? 5 : 14; for (const s of [1, -1]) {
      const R = []; for (let i = 0; i <= n; i++) { const r = 0.42 + (5.25 - 0.42) * i / n, c = (i === 0 ? 0.09 : i === 1 && !l ? 0.15 : 0.165), d = -0.045 * Math.pow(r / 5.25, 2) * 2, th = i === n ? 0.004 : 0.018, tw = 0.10 - r * 0.012; R.push([[-1, 0], [-0.55, 1], [0.35, 0.75], [1, 0], [0.35, -0.55], [-0.55, -0.7], [-1, 0]].map(q => [d + q[1] * th - q[0] * c * tw, s * r, s * q[0] * c])); }
      B.group(); B.sheet(R, (i) => i >= n - (l ? 1 : 2) ? 'tipyellow' : 'iron', true); B.tube([[0, 0, 0], [0.004, s * 0.46, 0]], 0.045, l ? 5 : 10, 'satin'); if (!l) { A(B, 0.05, 0.26, 0.10, 0.015, 'satin', 0, s * 0.34, 0, 1); B.tube([[0.0, s * 0.30, 0.07], [-0.20, s * 0.12, 0.09]], 0.010, 6, 'steel'); }
    }
    B.turn([[0, 0.12], [0.06, 0.11], [0.10, 0.05], [0.10, -0.05], [0.055, -0.08], [0.055, -0.40], [0, -0.40]], l ? 6 : 16, 'satin'); return B.finish(40);
  },
  boxes(b, H, B, near) {
    const n = near, t = n ? 10 : 5, zs = []; { const N = n ? 46 : 18; for (let i = 0; i <= N; i++) { const k = i / N; zs.push(Z0 + (Z1 - Z0) * (1 - Math.pow(1 - k, 1.35))); } }
    // cuts at the pillars and the edges of the doors: [front, back, what is between them]
    const POST = [[1.02, 0.93], [-0.10, -0.19], [-1.12, -1.20]], SEAM = n ? [[0.985, 0.975], [-0.140, -0.150], [-1.150, -1.160]] : []; const cut = new Set(); for (const p of POST.concat(SEAM)) for (const z of p) cut.add(z);
    const Z = zs.filter(z => ![...cut].some(c => Math.abs(c - z) < 0.035)).concat([...cut]).sort((a, c) => a - c), post = z => POST.some(p => z < p[0] && z > p[1]), seam = z => SEAM.some(p => z < p[0] && z > p[1]);
    const nb = n ? 9 : 4, ng = n ? 8 : 3, nt = n ? 6 : 2, ring = (z, off = 0) => { const T = topY(z), D = botY(z), be = Math.min(T, Math.max(D, z < -1.6 ? (T + D) / 2 : beltY(z))), ro = Math.max(be, Math.min(T, z < -1.6 ? be + (T - be) * 0.5 : roofY(z))), L = []; const put = y => L.push([Math.max(0, X(z, y) - off), y, z]);
      for (let i = 0; i <= nb; i++) put(D + (be - D) * (1 - Math.cos(i / nb * PI / 2))); for (let i = 1; i <= ng; i++) put(be + (ro - be) * i / ng); for (let i = 1; i <= nt; i++) put(ro + (T - ro) * Math.sin(i / nt * PI / 2)); L[0][0] = 0; if (T - ro < 1e-4 || L[L.length - 1][1] >= T - 1e-6) L[L.length - 1][0] = 0; if (off) for (const p of L) p[1] = Math.min(T - off, Math.max(D + off, p[1])); return L; };
    const mid = i => (Z[i] + Z[i + 1]) / 2, isGlass = (i, j) => { const z = mid(i); return j >= nb && j < nb + ng && z > -1.12 && z < 2.30 && !post(z); }, chin = (i, j) => { const z = mid(i); return z > 1.35 && z < 2.0 && j >= 2 && j < nb - (n ? 3 : 1); };
    H.group(); H.sheet(Z.map(z => ring(z)), (i, j) => isGlass(i, j) || chin(i, j) ? 'glass' : seam(mid(i)) && j >= 2 && j < nb + ng ? 'hole' : j >= nb - (n ? 3 : 1) && j < nb ? 'navyvinyl' : 'paint');
    // the last ring at the tail is closed
    { const L = ring(Z0); H.group(); for (let j = 0; j < L.length - 1; j++) H.tri([0, (topY(Z0) + botY(Z0)) / 2, Z0], L[j + 1], L[j], 'paint'); }
    // inside: the same skin from within, a floor, a wall behind the back seat
    const zi = Z.filter(z => z > -1.35 && z < 2.25); H.group(); H.sheet(zi.map(z => ring(z, 0.03)), (i, j) => { const z = (zi[i] + zi[i + 1]) / 2; return (j >= nb && j < nb + ng && z > -1.12 && !post(z)) || (z > 1.35 && z < 2.0 && j >= 2 && j < nb - (n ? 3 : 1)) ? null : 'trim'; }, true);
    H.group(); H.sheet(zi.filter(z => z < 1.75).map(z => [[Math.max(0.02, X(z, FLOOR) - 0.03), FLOOR, z], [0, FLOOR, z]]), 'carpet'); { const z = -1.22, L = ring(z, 0.035).filter(p => p[1] >= FLOOR); H.group(); for (let j = 0; j < L.length - 1; j++) H.tri([0, FLOOR, z], L[j], L[j + 1], 'trim'); H.tri([0, FLOOR, z], [X(z, FLOOR) - 0.035, FLOOR, z], L[0], 'trim'); }
    const pad = (x, y, z, w, h, d, pitch = 0, m = 'leather') => A(H, w, h, d, Math.min(w, h, d) * 0.42, m, x, y, z, n, 0, pitch);
    A(H, 0.44, 0.20, 0.44, 0.03, 'trim', 0.42, FLOOR + 0.10, 0.46, 0); pad(0.42, 1.00, 0.48, 0.48, 0.13, 0.50); pad(0.42, 1.34, 0.20, 0.46, 0.62, 0.12, -0.12); pad(0.42, 1.74, 0.155, 0.26, 0.17, 0.09, -0.12);
    A(H, 0.72, 0.22, 0.44, 0.03, 'trim', 0.38, FLOOR + 0.11, -0.86, 0); pad(0.40, 1.01, -0.84, 0.74, 0.13, 0.48); pad(0.38, 1.34, -1.10, 0.72, 0.60, 0.11, -0.08);
    // the panel on its pedestal, dials, both sticks, the lever between the seats
    A(B, 0.24, 0.42, 0.30, 0.04, 'dash', 0, 0.95, 1.36, n); A(B, 0.86, 0.36, 0.16, 0.05, 'dash', 0, 1.18, 1.42, n, 0, -0.22); A(B, 0.92, 0.035, 0.30, 0.015, 'dash', 0, 1.375, 1.45, n);
    if (n) for (const [x, y, r] of [[-0.30, 1.24, 0.055], [-0.16, 1.24, 0.055], [-0.02, 1.24, 0.055], [0.12, 1.24, 0.055], [0.30, 1.24, 0.065], [-0.30, 1.11, 0.045], [-0.18, 1.11, 0.045], [0.24, 1.11, 0.045], [0.36, 1.11, 0.045]]) { const z = 1.335 - (1.18 - y) * -0.22; B.turn([[0, 0.006], [r * 0.86, 0.006], [r, 0.0]], 18, ['screen', 'satin'], p => [x + p[2], y + p[1], z - p[0]]); }
    if (n) A(B, 0.16, 0.10, 0.01, 0.004, 'screen', 0.03, 1.115, 1.318, 0, 0, -0.22);
    H.tube([[0.42, FLOOR, 0.98], [0.42, 1.10, 0.96], [0.42, 1.26, 0.90]], 0.014, 6, 'iron'); A(H, 0.04, 0.12, 0.045, 0.016, 'clad', 0.42, 1.30, 0.888, n, 0, -0.2); H.tube([[0.16, FLOOR + 0.04, 0.30], [0.16, 1.02, 0.72]], 0.013, 6, 'iron'); for (const x of [0.33, 0.51]) A(H, 0.09, 0.13, 0.02, 0.006, 'iron', x, FLOOR + 0.12, 1.30, 0, 0, -0.5);
    // the bar down the middle of the windscreen, rain gutters over the doors, handles
    { const L = []; for (let z = 2.28; z > 0.94; z -= 0.09) L.push([0, topY(z) + 0.002, z]); B.sweep(L, L.map(() => [0, 1, 0]), [[-0.030, -0.01], [-0.026, 0.008], [0.026, 0.008], [0.030, -0.01]], 'paint'); }
    if (n) { for (const z of [0.02, -1.02]) { const y = 1.13; A(H, 0.02, 0.028, 0.12, 0.008, 'satin', X(z, y) + 0.008, y, z, n); } H.group(); }
    // the engine on the roof: cowling, its side intakes, the exhausts, the mast
    const ew = curve([[-2.75, 0.10], [-2.2, 0.31], [-1.4, 0.42], [-0.5, 0.42], [0.1, 0.33], [0.55, 0.12]]), et = curve([[-2.75, 2.04], [-2.2, 2.36], [-1.4, 2.60], [-0.6, 2.62], [0.1, 2.50], [0.55, 2.25]]), ez = []; { const N = n ? 22 : 9; for (let i = 0; i <= N; i++) ez.push(-2.75 + 3.30 * i / N); }
    const k0 = n ? 12 : 5; H.group(); H.sheet(ez.map(z => { const L = [], lo = topY(z) - 0.12; for (let i = 0; i <= k0; i++) { const a = i / k0 * PI / 2, e = 0.62; L.push([ew(z) * Math.pow(Math.cos(a), e) * (i === k0 ? 0 : 1), lo + (et(z) - lo) * Math.pow(Math.sin(a), e), z]); } return L; }), 'paint');
    A(H, 0.06, 0.20, 0.46, 0.025, 'iron', 0.405, 2.41, -0.30, n); if (n) for (let i = 0; i < 6; i++) A(H, 0.012, 0.17, 0.02, 0.004, 'satin', 0.437, 2.41, -0.48 + i * 0.072, 0); for (let i = 0; i < (n ? 3 : 0); i++) A(H, 0.012, 0.016, 0.34, 0.005, 'hole', 0.408, 2.30 + i * 0.045, -1.42, 0);
    H.tube([[0.20, 2.36, -1.86], [0.30, 2.50, -2.08], [0.37, 2.56, -2.34]], 0.085, n ? 14 : 7, 'steel'); H.turn([[0, 0], [0.074, 0]], n ? 14 : 7, 'hole', p => [0.372 + p[1], 2.561 + p[2], -2.348]);
    B.turn([[0.17, 0], [0.12, 0.10], [0.065, 0.16], [0.06, 0.40]], n ? 18 : 7, ['iron', 'iron', 'satin'], p => [p[2], 2.58 + p[0], -0.45 + p[1]]);
    // the tail: fin above and below, the little wing with its end plates, the housing of the tail rotor, a guard
    const fin = (Q, x, m) => { B.group(); const P = (q, s) => [x + s * 0.028 * q[2], q[0], q[1]]; for (const s of [1, -1]) for (let i = 1; i < Q.length - 1; i++) s < 0 ? B.tri(P(Q[0], s), P(Q[i], s), P(Q[i + 1], s), m) : B.tri(P(Q[0], s), P(Q[i + 1], s), P(Q[i], s), m); for (let i = 0; i < Q.length; i++) { const a = Q[i], c = Q[(i + 1) % Q.length]; B.quad(P(a, 1), P(c, 1), P(c, -1), P(a, -1), m); } };
    fin([[1.72, -5.95, 1], [2.86, -6.72, 0.7], [2.88, -7.02, 0.3], [1.72, -6.74, 0.4]].map(q => [q[0], q[1], q[2]]), 0, 'paint'); fin([[1.68, -6.10, 1], [1.68, -6.72, 0.4], [0.98, -6.98, 0.3], [0.96, -6.72, 0.7]], 0, 'navyvinyl');
    A(B, 1.90, 0.045, 0.40, 0.02, 'paint', 0, 1.70, -4.72, n); A(H, 0.03, 0.52, 0.46, 0.012, 'navyvinyl', 0.95, 1.74, -4.76, n); B.turn([[0, 0.24], [0.07, 0.22], [0.10, 0.10], [0.10, 0.0]], n ? 14 : 6, 'satin', p => [p[0] === undefined ? 0 : p[0], 1.86 + p[1], -6.42 + p[2]]);
    B.tube([[0, 0.97, -6.90], [0, 0.88, -7.02]], 0.012, 6, 'iron');
    // skids: two runners turned up in front, two bowed tubes that carry the body, steps
    H.tube([[1.10, 0.05, -1.55], [1.10, 0.05, 1.45], [1.10, 0.09, 1.68], [1.10, 0.20, 1.86], [1.10, 0.34, 1.95]], 0.042, n ? 12 : 6, 'clad'); H.turn([[0, 0], [0.042, 0]], n ? 12 : 6, 'clad', p => [1.10 + p[1], 0.05 + p[2], -1.55]);
    A(H, 0.088, 0.088, 0.03, 0.014, 'clad', 1.10, 0.342, 1.955, n, 0, -0.9);
    for (const z of [0.98, -0.92]) { H.tube([[0, 0.60, z], [0.45, 0.60, z], [0.78, 0.50, z], [1.00, 0.28, z], [1.10, 0.06, z]], 0.034, n ? 10 : 5, 'clad'); if (n) A(H, 0.10, 0.10, 0.13, 0.02, 'iron', 1.10, 0.07, z, 0); } A(H, 0.20, 0.025, 0.42, 0.01, 'clad', 1.02, 0.34, 0.30, n); H.tube([[1.00, 0.33, 0.12], [1.10, 0.06, 0.10]], 0.012, 6, 'clad'); H.tube([[1.00, 0.33, 0.48], [1.10, 0.06, 0.50]], 0.012, 6, 'clad');
    // lights: the landing lamp under the nose, red to port and green to starboard on the little wing, white on the tail, a red beacon on top and below
    B.w = 0; B.turn([[0, 0.012], [0.075, 0.010], [0.09, -0.02], [0.09, -0.06]], n ? 18 : 8, ['projector', 'satin', 'iron'], p => [p[1], 0.60 + p[2] * 0.9 - p[0] * 0.35, 2.02 + p[0]]); for (const s of [1, -1]) A(B, 0.03, 0.04, 0.09, 0.012, s > 0 ? 'navred' : 'navgreen', s * 0.978, 1.74, -4.60, 0);
    A(B, 0.05, 0.05, 0.05, 0.02, 'drl', 0, 2.70, -7.0, 0); B.turn([[0, 0.09], [0.035, 0.08], [0.05, 0.03], [0.05, 0]], n ? 12 : 6, 'sirenred', p => [p[2], 2.60 + p[0], -1.30 + p[1]]); B.tube([[0, 2.0, -3.3], [0, 2.42, -3.5]], 0.007, 5, 'iron'); B.tube([[0, 0.56, 0.2], [0, 0.38, 0.08]], 0.012, 5, 'iron');
    // its number down the boom, the maker's name on the door
    for (const s of [1, -1]) {
      let n0 = B.t.length; B.text('N 508 GB', p => { const z = -3.55 - s * p[0], y = (topY(z) + botY(z)) / 2 + p[1] + 0.01; return [s * (X(z, y) + 0.004), y, z]; }, 0.13, 0.17, 0.022, 'navy'); for (const q of B.t.slice(n0)) q.keep = 1;
      n0 = B.t.length; B.text('KESTREL', p => { const z = 0.42 - s * p[0], y = 1.13 + p[1]; return [s * (X(z, y) + 0.004), y, z]; }, 0.075, 0.075, 0.012, 'decalw'); for (const q of B.t.slice(n0)) q.keep = 1;
    }
  }
};
