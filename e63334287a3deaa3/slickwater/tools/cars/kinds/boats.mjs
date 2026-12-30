/*
 * On the water: an open sports boat. Built from slices, not carved. y = 0 is where the water stands when it lies still (not the ground), the
 * floor inside is well above that, or the river would show in the cockpit. No wheels (wheelAt: []). How it moves is in js/boats.js.
 */
import { Bag, place } from '../parts.mjs';
export const KINDS = {};
const PI = Math.PI, A = (B, w, h, d, r, m, x, y, z, near, yaw = 0, pitch = 0, roll = 0) => B.rbox(w, h, d, r, m, place(x, y, z, yaw, pitch, roll), near ? 2 : 1);
// a curve through points [t, value], soft at the points
const curve = P => t => { let i = 0; while (i < P.length - 2 && t > P[i + 1][0]) i++; const g = j => j <= 0 ? (P[1][1] - P[0][1]) / (P[1][0] - P[0][0]) : j >= P.length - 1 ? (P[j][1] - P[j - 1][1]) / (P[j][0] - P[j - 1][0]) : (P[j + 1][1] - P[j - 1][1]) / (P[j + 1][0] - P[j - 1][0]), [a, b] = [P[i], P[i + 1]], h = b[0] - a[0], u = Math.max(0, Math.min(1, (t - a[0]) / h)), u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * a[1] + (u3 - 2 * u2 + u) * h * g(i) + (3 * u2 - 2 * u3) * b[1] + (u3 - u2) * h * g(i + 1); };

const Z0 = -3.05, Z1 = 3.55, FLOOR = 0.24;
const keelY = curve([[-3.05, -0.44], [0.2, -0.44], [1.6, -0.38], [2.6, -0.14], [3.2, 0.30], [3.55, 0.92]]), chineX = curve([[-3.05, 1.02], [-0.5, 1.05], [1.0, 0.95], [2.0, 0.66], [2.9, 0.26], [3.55, 0.012]]), chineY = curve([[-3.05, -0.10], [0, -0.08], [1.4, 0.04], [2.5, 0.28], [3.2, 0.62], [3.55, 0.94]]);
const gunX = curve([[-3.05, 1.13], [-1, 1.22], [0.6, 1.215], [1.8, 1.05], [2.8, 0.66], [3.3, 0.33], [3.55, 0.05]]), gunY = curve([[-3.05, 0.80], [-1, 0.84], [1, 0.92], [2.4, 1.01], [3.55, 1.10]]);
// the inside: how wide the cockpit is, where it ends
const inX = z => Math.max(0.03, gunX(z) - (z < 1 ? 0.20 : 0.20 + (z - 1) * 0.02)), IN0 = -2.42, IN1 = 2.58;
// half the hull's width at a height: whatever stands inside must be narrower
const hullX = (z, y) => { const cy = chineY(z), ky = keelY(z), gy = gunY(z), cx = chineX(z); return y < cy ? cx * Math.max(0, (y - ky) / (cy - ky)) : cx + (gunX(z) - cx) * Math.min(1, (y - cy) / (gy - cy)); }, fitX = (z, y, x) => Math.min(x, hullX(z, y) - 0.09);

KINDS.speedboat = {
  name: 'Larkin 22', color: '#16324f', any: true, built: true, water: true, W: 2.44, H: 1.62, wb: 4.0, nose: 1.60, tail: 1.75, R: 0.12, wide: 0.05, track: 0.01, seat: [0.50, 0.70, -0.30], tris: [24000, 7000, 2200, 420], wheelAt: [],
  rim: () => { const B = new Bag(); B.turn([[0, 0.01], [0.05, 0.01], [0.05, -0.01], [0, -0.01]], 6, 'iron'); return B.finish(40); },
  boxes(b, H, B, near) {
    const n = near, N = n ? 44 : 16, t = n ? 10 : 5, zs = []; for (let i = 0; i <= N; i++) { const k = i / N; zs.push(Z0 + (Z1 - Z0) * (1 - Math.pow(1 - k, 1.25))); }
    // the skin: keel, a strake, chine, the side with its knuckle, gunwale
    const side = (z, k) => { const cx = chineX(z) + 0.035, cy = chineY(z) + 0.012, gx = gunX(z), gy = gunY(z), bulge = Math.sin(PI * k) * (z < 0.5 ? 0.035 : 0.035 - (z - 0.5) * 0.035); return [Math.max(0, cx + (gx - cx) * k + bulge), cy + (gy - cy) * k, z]; };
    const skin = (f, m) => { H.group(); H.sheet(zs.map(f), m); };
    skin(z => { const kx = chineX(z), ky = keelY(z), cy = chineY(z), s = (u, d) => [kx * u, ky + (cy - ky) * u - d, z], e = Math.min(1, kx * 1.5); return [[0, ky, z], s(0.42, 0), s(0.44, 0.030 * e), s(0.50, 0.028 * e), s(0.52, 0), s(1, 0)]; }, 'gel');
    skin(z => [[chineX(z), chineY(z), z], [chineX(z) + 0.035 * Math.min(1, chineX(z) * 3), chineY(z) + 0.012, z]], 'gel');
    const K = n ? [0, 0.10, 0.20, 0.215, 0.255, 0.27, 0.42, 0.58, 0.74, 0.88, 1] : [0, 0.20, 0.27, 0.6, 1]; skin(z => K.map(k => side(z, k)), (i, j) => K[j] >= 0.215 && K[j] < 0.255 && n ? 'satin' : K[j] >= 0.20 ? 'paint' : 'gel');
    // rubbing strake, side deck, the inner wall down to the floor
    H.sweep(zs.map(z => [gunX(z), gunY(z) - 0.012, z]), zs.map(() => [1, 0, 0]), [[-0.030, 0], [-0.022, 0.022], [0.022, 0.022], [0.030, 0]].map(q => [-q[0], q[1]]).reverse(), 'clad');
    H.sweep(zs.map(z => [gunX(z) + 0.022, gunY(z) - 0.012, z]), zs.map(() => [1, 0, 0]), [[0.010, 0], [0.006, 0.008], [-0.006, 0.008], [-0.010, 0]], 'satin');
    const zi = []; for (let i = 0; i <= N; i++) zi.push(IN0 + (IN1 - IN0) * (1 - Math.pow(1 - i / N, 1.3)));
    H.group(); H.sheet(zi.map(z => [[gunX(z) - 0.002, gunY(z) + 0.006, z], [gunX(z) - 0.05, gunY(z) + 0.026, z], [inX(z) + 0.035, gunY(z) + 0.022, z], [inX(z), gunY(z) - 0.012, z]]), 'gel');
    H.group(); H.sheet(zi.map(z => { const x = inX(z), f = Math.min(FLOOR, 2), y = gunY(z); return [[x, y - 0.012, z], [x + 0.004, y - 0.09, z], [x + 0.002, y - 0.10, z], [fitX(z, (y + f) / 2, x - 0.02), (y + f) / 2, z], [fitX(z, f, x - 0.04), f, z]]; }), (i, j) => j < 1 ? 'gel' : j < 3 ? 'cushion' : 'gel');
    H.group(); H.sheet(zi.map(z => [[fitX(z, FLOOR, inX(z) - 0.03) + 0.005, FLOOR, z], [0, FLOOR, z]]), 'teak');
    if (n) for (let x = 0.06; x < 1; x += 0.075) { const L = zi.filter(z => fitX(z, FLOOR, inX(z) - 0.06) > x); if (L.length > 1) { H.group(); H.sheet([L[0], L[L.length - 1]].map(z => [[x + 0.004, FLOOR + 0.0015, z], [x - 0.004, FLOOR + 0.0015, z]]), 'rubber'); } }
    // foredeck and the front end of the well
    const fd = [IN1, 2.7, 2.85, 3.0, 3.1, 3.25, 3.4, 3.5, Z1]; H.group(); H.sheet(fd.map(z => [[gunX(z) - 0.002, gunY(z) + 0.006, z], [gunX(z) * 0.8, gunY(z) + 0.030, z], [0, gunY(z) + 0.045, z]]), 'gel');
    { const z = IN1, y = gunY(z) + 0.02, x = inX(z) + 0.03; H.group(); H.quad([0, y + 0.02, z], [0, FLOOR, z], [fitX(z, FLOOR, x), FLOOR, z], [x, y, z], 'gel'); }
    // transom, aft deck with a step to the water
    { const z = Z0, P = [[0, keelY(z)], [chineX(z), chineY(z)], ...K.map(k => side(z, k).slice(0, 2)), [0, gunY(z)]]; H.group(); for (let i = 0; i < P.length - 1; i++) H.tri([0, 0.2, z], [P[i + 1][0], P[i + 1][1], z], [P[i][0], P[i][1], z], i < 4 ? 'gel' : 'paint'); }
    H.group(); H.sheet([Z0, -2.8, IN0].map(z => [[gunX(z) - 0.002, gunY(z) + 0.006, z], [gunX(z) - 0.05, gunY(z) + 0.026, z], [0, gunY(z) + 0.030, z]]), 'gel'); { const z = IN0, y = gunY(z) + 0.028, x = inX(z) + 0.02; H.group(); H.quad([0, y, z], [x, y, z], [x, FLOOR, z], [0, FLOOR, z], 'gel'); }
    A(H, 0.62, 0.05, 0.42, 0.02, 'gel', 0.74, 0.12, Z0 - 0.19, n); A(H, 0.52, 0.012, 0.34, 0.004, 'teak', 0.74, 0.150, Z0 - 0.19, 0);
    // benches: across the stern, and both sides of the bow
    const pad = (x, y, z, w, h, d, yaw = 0, pitch = 0, m = 'cushion') => A(H, w, h, d, Math.min(w, h, d) * 0.42, m, x, y, z, n, yaw, pitch);
    A(H, 0.98, 0.26, 0.50, 0.03, 'gel', 0.50, FLOOR + 0.13, IN0 + 0.27, n); pad(0.255, 0.555, IN0 + 0.30, 0.49, 0.13, 0.52); pad(0.745, 0.555, IN0 + 0.30, 0.47, 0.13, 0.52); pad(0.255, 0.79, IN0 + 0.085, 0.49, 0.40, 0.13, 0, -0.16); pad(0.745, 0.79, IN0 + 0.085, 0.47, 0.40, 0.13, 0, -0.16); if (n) { A(H, 0.96, 0.022, 0.04, 0.01, 'navyvinyl', 0.50, 0.965, IN0 + 0.035, 1); }
    for (const [z, w, yaw] of [[1.36, 0.56, 0.12], [1.92, 0.54, 0.28]]) { const e = z + w / 2 - 0.05, x = Math.min(inX(z) - 0.25, hullX(e, 0.50) - 0.26), x0 = Math.min(x, hullX(e, FLOOR) - 0.24); A(H, 0.36, 0.24, w - 0.04, 0.03, 'gel', x0, FLOOR + 0.12, z, n, -yaw); pad(x, 0.535, z, 0.44, 0.12, w - 0.01, -yaw); pad(inX(z) - 0.05, 0.76, z, 0.10, 0.26, w - 0.02, -yaw); } pad(0.16, 0.535, 2.32, 0.32, 0.12, 0.36); A(H, 0.28, 0.24, 0.32, 0.03, 'gel', 0.14, FLOOR + 0.12, 2.32, n);
    // two chairs on posts
    const cx = 0.50, cz = -0.34; H.turn([[0.05, 0.0], [0.045, 0.16]], n ? 14 : 6, 'satin', p => [cx + p[1], FLOOR + p[0 + 0] * 1 + 0, cz + p[2]].map((v, i) => i === 1 ? FLOOR + p[0] : v)); pad(cx, 0.52, cz + 0.02, 0.50, 0.16, 0.50); pad(cx, 0.84, cz - 0.24, 0.50, 0.60, 0.13, 0, -0.20); pad(cx + 0.235, 0.62, cz, 0.09, 0.20, 0.44); pad(cx - 0.235, 0.62, cz, 0.09, 0.20, 0.44); if (n) { A(H, 0.36, 0.40, 0.03, 0.012, 'navyvinyl', cx, 0.86, cz - 0.172, 1, 0, -0.20); A(H, 0.36, 0.03, 0.34, 0.012, 'navyvinyl', cx, 0.598, cz + 0.05, 1); }
    // the two consoles, their tops sloping to the driver; a wheel, dials, a lever
    for (const s of [1, -1]) {
      const X = x => s * x, Q = [[0.30, FLOOR, 0.98], [0.30, 0.80, 0.94], [0.30, 0.955, 0.80], [0.30, 0.86, 0.50], [0.30, 0.62, 0.46], [0.30, 0.60, 0.62], [0.30, FLOOR, 0.62]], w = inX(0.7) - 0.005, L = Q.map(q => [X(0.30), q[1], q[2]]), R = Q.map(q => [X(w), q[1], q[2]]);
      B.group(); for (let i = 0; i < Q.length - 1; i++) s > 0 ? B.quad(L[i], R[i], R[i + 1], L[i + 1], i === 2 || i === 3 ? 'navyvinyl' : 'gel') : B.quad(L[i], L[i + 1], R[i + 1], R[i], i === 2 || i === 3 ? 'navyvinyl' : 'gel');
      B.group(); const ctr = [X(0.30), 0.72, 0.74]; for (let i = 0; i < Q.length; i++) { const a = L[i], c = L[(i + 1) % Q.length]; s > 0 ? B.tri(ctr, a, c, 'gel') : B.tri(ctr, c, a, 'gel'); }
    }
    { const wy = 0.86, wz = 0.36, tilt = 0.62, ring = []; for (let i = 0; i <= (n ? 24 : 10); i++) { const a = i / (n ? 24 : 10) * 2 * PI; ring.push([0.50 + Math.cos(a) * 0.175, wy + Math.sin(a) * 0.175 * Math.cos(tilt), wz + Math.sin(a) * 0.175 * Math.sin(tilt)]); } B.tube(ring, 0.014, n ? 8 : 4, 'leather', true); for (const a of [0.5, 2.64, 4.71]) B.tube([[0.50, wy - 0.01, wz + 0.02], [0.50 + Math.cos(a) * 0.17, wy + Math.sin(a) * 0.17 * Math.cos(tilt), wz + Math.sin(a) * 0.17 * Math.sin(tilt)]], 0.009, 5, 'satin'); B.tube([[0.50, wy, wz + 0.01], [0.50, wy - 0.06, wz + 0.16]], 0.022, 6, 'iron');
      if (n) { for (const [x, r] of [[0.38, 0.045], [0.50, 0.055], [0.62, 0.045]]) { const f = place(x, 0.915, 0.655, -PI / 2, 0); B.turn([[0, 0.012], [r * 0.9, 0.012], [r, 0.004]], 18, ['screen', 'satin'], p => { const q = [p[2], p[1], -p[0]]; return [x + q[0], 0.914 + q[1] * 0.33 + (0 - q[2]) * 0.95 * 0 + p[0] * 0.95, 0.660 + q[1] * 0.95 - p[0] * 0.33]; }); } A(B, 0.26, 0.17, 0.02, 0.008, 'screen', 0.80, 0.93, 0.68, 1, 0, 0.45); }
      A(B, 0.07, 0.10, 0.12, 0.02, 'clad', 0.96, 0.72, 0.05, n); B.tube([[0.945, 0.76, 0.05], [0.93, 0.88, 0.09]], 0.012, 6, 'satin'); A(B, 0.035, 0.05, 0.035, 0.014, 'leather', 0.93, 0.89, 0.095, n); }
    // the windscreen: raked, wrapped round to the sides, open in the middle
    const base = [[0.30, 0.955, 0.90], [0.70, 0.955, 0.86], [0.98, 0.95, 0.72], [1.075, 0.93, 0.42], [1.10, 0.905, -0.10]], top = [[0.30, 1.375, 0.52], [0.68, 1.365, 0.48], [0.91, 1.345, 0.34], [0.985, 1.31, 0.08], [1.045, 1.10, -0.30]];
    H.group(); H.sheet(base.map((q, i) => [q, top[i]]), 'glass'); H.tube(top, 0.014, t, 'satin'); H.tube(base, 0.011, t, 'satin'); H.tube([base[0], top[0]], 0.013, t, 'satin'); H.tube([base[4], top[4]], 0.012, t, 'satin'); H.tube([base[2], top[2]], 0.010, 6, 'satin');
    // rails, cleats, lights: red to port, green to starboard, white over the stern
    H.tube([[inX(1.25) + 0.13, gunY(1.25) + 0.02, 1.25], [inX(1.4) + 0.12, gunY(1.4) + 0.15, 1.42], [inX(2.1) + 0.12, gunY(2.1) + 0.17, 2.1], [gunX(2.7) - 0.08, gunY(2.7) + 0.17, 2.7], [gunX(2.95) - 0.08, gunY(2.95) + 0.03, 2.95]], 0.0125, t, 'chrome');
    for (const z of [-2.72, 0.95, 3.12]) { const x = z > 3 ? 0.12 : gunX(z) - 0.09, y = gunY(z) + 0.05; H.tube([[x, y + 0.012, z - 0.09], [x, y + 0.02, z], [x, y + 0.012, z + 0.09]], 0.010, 6, 'chrome'); A(H, 0.025, 0.05, 0.05, 0.008, 'chrome', x, y - 0.008, z, 0); }
    B.w = 0; for (const s of [1, -1]) { A(B, 0.05, 0.035, 0.09, 0.012, s > 0 ? 'navred' : 'navgreen', s * 0.20, gunY(3.35) + 0.045, 3.32, n, s * 0.5); } B.tube([[0.86, 0.82, -2.70], [0.86, 1.52, -2.78]], 0.010, 6, 'satin'); B.turn([[0, 0.03], [0.022, 0.024], [0.026, -0.02], [0, -0.026]], n ? 12 : 6, 'projector', p => [0.86 + p[1], 1.545 + p[0], -2.783 + p[2]]);
    // the outboard: bracket, leg, cowl, propeller
    const slice = (S, m) => { const k = n ? 20 : 8, R = S.map(([y, w, f, r, zc]) => { const o = []; for (let i = 0; i <= k; i++) { const a = i / k * 2 * PI, c = Math.cos(a), s = Math.sin(a), e = 2.8, q = Math.pow(Math.pow(Math.abs(c), e) + Math.pow(Math.abs(s), e), -1 / e); o.push([c * q * w, y, zc + s * q * (s > 0 ? f : r)]); } return o; }); B.group(); B.sheet(R, m, true); const e = S.length - 1; for (let i = 0; i < k; i++) { B.tri([0, S[e][0] + 0.012, S[e][4]], R[e][i + 1], R[e][i], typeof m === 'function' ? m(e, 0) : m); B.tri([0, S[0][0], S[0][4]], R[0][i], R[0][i + 1], typeof m === 'function' ? m(0, 0) : m); } };
    A(B, 0.34, 0.50, 0.16, 0.03, 'iron', 0, 0.62, Z0 - 0.08, n); slice([[-0.62, 0.035, 0.20, 0.13, -3.44], [-0.36, 0.045, 0.21, 0.13, -3.44], [0.0, 0.075, 0.15, 0.13, -3.42], [0.55, 0.095, 0.17, 0.15, -3.40], [0.70, 0.14, 0.20, 0.24, -3.42]], 'iron');
    slice([[0.70, 0.19, 0.24, 0.30, -3.42], [0.76, 0.225, 0.275, 0.36, -3.42], [0.95, 0.24, 0.285, 0.385, -3.42], [1.14, 0.225, 0.27, 0.36, -3.41], [1.26, 0.185, 0.23, 0.29, -3.40], [1.325, 0.11, 0.15, 0.17, -3.39]], (i, j) => i === 1 && n ? 'satin' : 'gloss');
    A(B, 0.17, 0.014, 0.52, 0.005, 'iron', 0, -0.30, -3.50, n); B.turn([[0, 0.24], [0.045, 0.16], [0.06, 0.02], [0.05, -0.2], [0, -0.24]], n ? 14 : 6, 'iron', p => [p[1], -0.56 + p[2], -3.44 + p[0]]); for (let i = 0; i < 3; i++) { const a = i / 3 * 2 * PI; A(B, 0.10, 0.15, 0.012, 0.005, 'steel', Math.cos(a) * 0.11, -0.56 + Math.sin(a) * 0.11, -3.70, 0, 0.5, 0, a - PI / 2); }
    if (n) { for (const s of [1, -1]) { const n0 = B.t.length; B.text('250', p => [s * (0.247 + (Math.abs(p[1]) > 0.02 ? -0.003 : 0)), 0.98 + p[1], -3.45 - s * p[0]], 0.075, 0.09, 0.016, 'decalw'); for (const q of B.t.slice(n0)) q.keep = 1; } }
    for (const s of [1, -1]) { const n0 = B.t.length; B.text('LARKIN', p => { const z = -1.55 - s * p[0], k = 0.62 + p[1] / 0.75, q = side(z, k); return [s * (q[0] + 0.004), q[1], z]; }, 0.125, 0.125, 0.022, 'decalw'); for (const q of B.t.slice(n0)) q.keep = 1; }
  }
};
