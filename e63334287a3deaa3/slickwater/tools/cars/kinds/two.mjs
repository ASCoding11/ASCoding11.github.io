/*
 * Two wheels: a motorbike and the e-bike the food comes on. Nothing here is carved (built: true): it is all tubes, boxes and turned parts, made
 * in boxes(b, H, B, near): H is the left half and is mirrored, B is both sides. The front wheel turns only a little (wheelAt's fourth number):
 * the fork is part of the body, and a two-wheeler turns by leaning.
 */
import { Bag, place } from '../parts.mjs';
export const KINDS = {};
const PI = Math.PI, A = (B, w, h, d, r, m, x, y, z, near, yaw = 0, pitch = 0, roll = 0) => B.rbox(w, h, d, r, m, place(x, y, z, yaw, pitch, roll), near ? 2 : 1);
// a wheel seen from both sides: a round tyre, a rim, spokes, a hub, brake discs
function rim(o) {
  return l => {
    const B = new Bag(), R = o.R, h = o.w / 2, r = o.r, n = [40, 18, 12, 8][l]; B.turn([[r, h * 0.62], [R - h * 0.75, h], [R - h * 0.22, h * 0.72], [R, h * 0.2], [R, -h * 0.2], [R - h * 0.22, -h * 0.72], [R - h * 0.75, -h], [r, -h * 0.62]], n, ['tyre', 'tyre', 'tread', 'tread', 'tread', 'tyre', 'tyre']);
    B.group(); B.turn([[r - o.d, -h * 0.5], [r - o.d, h * 0.5], [r + 0.003, h * 0.66]], n, o.m); B.turn([[r + 0.003, -h * 0.66], [r - o.d, -h * 0.5]], n, o.m);
    if (l < 3) for (let i = 0; i < o.n; i++) { const a = i / o.n * 2 * PI, c = Math.cos(a), s = Math.sin(a), L = r - o.d; if (o.thin) { if (l > 1 && i % 3) continue; const x = (i & 1 ? 1 : -1) * 0.03, b = a + (i & 2 ? 0.5 : -0.5); B.tube([[x, Math.cos(b) * 0.03, Math.sin(b) * 0.03], [0, c * L, s * L]], l ? 0.003 : 0.0016, 3, 'satin'); } else B.rbox(o.w * 0.34, L - 0.02, 0.034, 0.012, o.m, p => { const y = p[1] + L / 2 + 0.01, z = p[2] * (1.5 - y / L * 0.7); return [p[0], y * c - z * s, y * s + z * c]; }, l ? 1 : 2); }
    const k = l < 2 ? 18 : 8; B.turn([[0, h * 0.8], [o.hub, h * 0.8], [o.hub, -h * 0.8], [0, -h * 0.8]], k, o.hm || 'satin'); if (o.disc && l < 3) for (const s of [1, -1]) { const x = s * (h + 0.012); B.turn([[o.disc * 0.62, x + 0.002], [o.disc, x + 0.002], [o.disc, x - 0.002], [o.disc * 0.62, x - 0.002]], l ? 14 : 30, 'disc'); if (!l) for (let i = 0; i < 5; i++) { const a = i / 5 * 2 * PI; B.rbox(0.004, o.disc * 0.7, 0.014, 0.001, 'iron', p => { const y = p[1] + o.disc * 0.34; return [p[0] + x, y * Math.cos(a) - p[2] * Math.sin(a), y * Math.sin(a) + p[2] * Math.cos(a)]; }, 1); } }
    return B.finish(38);
  };
}
// a mudguard: an arc round a wheel at (y, z), from angle a0 to a1 (0 is forward, a quarter turn is up)
function guard(B, y, z, R, w, a0, a1, m, near) { const P = [], N = [], n = near ? 12 : 5; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; P.push([0, y + Math.sin(a) * R, z + Math.cos(a) * R]); N.push([0, Math.sin(a), Math.cos(a)]); } B.sweep(P, N, [[-w, -0.03], [-w * 0.8, 0], [0, 0.008], [w * 0.8, 0], [w, -0.03]], m); B.sweep(P.slice().reverse(), N.slice().reverse().map(q => q.map(x => -x)), [[-w, 0.03], [0, -0.004], [w, 0.03]], 'under'); }
const round = (B, x, y, z, prof, m, near, yaw = -PI / 2) => B.turn(prof, near ? 20 : 8, m, place(x, y, z, yaw));

// ------------------------------------------------------------------ the motorbike: Corvane Seven, a plain fast one with its engine on show
const mR = 0.305, mz = 0.71;
KINDS.motorbike = {
  name: 'Corvane Seven', built: true, W: 0.80, H: 1.12, wb: 1.42, nose: 0.33, tail: 0.36, R: mR, wide: 0.15, track: 0.01, seat: [0, 0.86, -0.26], tris: [22000, 6000, 1700, 420],
  wheelAt: [[0, mR, mz, 0.35], [0, mR, -mz]], rim: rim({ R: mR, w: 0.15, r: 0.217, d: 0.02, n: 5, m: 'iron', hub: 0.045, disc: 0.145 }), plates: { at: [0, 0.60, -0.965, 0.62] },
  boxes(b, H, B, near) {
    const t = near ? 10 : 5, n = near;
    // fork, lamp, bars
    H.tube([[0.098, mR, mz], [0.098, 0.60, 0.612]], 0.030, t, 'iron'); H.tube([[0.098, 0.60, 0.612], [0.098, 0.985, 0.486]], 0.0235, t, 'satin'); for (const y of [0.80, 0.965]) A(B, 0.27, 0.035, 0.075, 0.014, 'iron', 0, y, 0.545 - (y - 0.80) * 0.33, n, 0, 0.3); guard(B, mR, mz, mR + 0.020, 0.070, 0.95, 2.70, 'paint', n); H.tube([[0.080, mR + 0.12, mz - 0.33], [0.094, mR + 0.10, mz + 0.0]], 0.006, 4, 'iron'); A(H, 0.03, 0.09, 0.05, 0.01, 'red', 0.110, mR + 0.105, mz - 0.075, n);
    round(B, 0, 0.885, 0.60, [[0, 0.028], [0.030, 0.030]], ['projector'], n); round(B, 0, 0.885, 0.60, [[0.030, 0.028], [0.075, 0.060], [0.086, 0.086]], ['reflector', 'reflector'], n); round(B, 0, 0.885, 0.60, [[0, 0.075], [0.082, 0.075]], 'lens', n); round(B, 0, 0.885, 0.60, [[0.086, 0.086], [0.096, 0.082], [0.094, 0.0], [0.060, -0.075], [0, -0.09]], ['chrome', 'paint', 'paint', 'paint'], n);
    A(B, 0.17, 0.09, 0.035, 0.02, 'gloss', 0, 1.02, 0.545, n, 0, 0.5); A(B, 0.14, 0.065, 0.006, 0.002, 'screen', 0, 1.026, 0.524, 0, 0, 0.5); B.tube([[-0.37, 1.035, 0.33], [-0.22, 1.045, 0.42], [-0.10, 1.01, 0.47], [0.10, 1.01, 0.47], [0.22, 1.045, 0.42], [0.37, 1.035, 0.33]], 0.0115, t, 'clad'); H.tube([[0.24, 1.043, 0.41], [0.385, 1.033, 0.32]], 0.0175, t, 'rubber'); if (n) { H.tube([[0.20, 1.045, 0.45], [0.27, 1.035, 0.475], [0.38, 1.02, 0.385]], 0.005, 5, 'satin'); H.tube([[0.20, 1.03, 0.46], [0.13, 0.90, 0.50], [0.06, 0.72, 0.42]], 0.0045, 4, 'rubber'); }
    H.tube([[0.22, 1.05, 0.42], [0.28, 1.16, 0.40], [0.32, 1.19, 0.41]], 0.0055, 5, 'clad'); H.turn([[0, 0.028], [0.045, 0.02], [0.058, 0.0], [0.052, -0.006], [0, -0.006]], n ? 16 : 8, ['gloss', 'gloss', 'gloss', 'chrome'], place(0.335, 1.195, 0.41, -PI / 2)); H.tube([[0.09, 0.90, 0.53], [0.17, 0.895, 0.53]], 0.007, 5, 'rubber'); A(H, 0.07, 0.03, 0.03, 0.012, 'indL', 0.195, 0.895, 0.535, n);
    // tank, seat, tail: soft shapes drawn as slices from front to back
    const loft = (S, m) => { const k = n ? 18 : 8, R = S.map(([z, y, w, hu, hd, e]) => { const o = []; for (let i = 0; i <= k; i++) { const a = i / k * 2 * PI, c = Math.cos(a), s = Math.sin(a), q = Math.pow(Math.pow(Math.abs(c), e || 2.6) + Math.pow(Math.abs(s), e || 2.6), -1 / (e || 2.6)); o.push([c * q * w, y + s * q * (s > 0 ? hu : hd), z]); } return o; }); B.group(); B.sheet(R, m); for (const [r, f] of [[R[0], 1], [R[R.length - 1], 0]]) { const c = [0, S[f ? 0 : S.length - 1][1], r[0][2]]; for (let i = 0; i < k; i++) f ? B.tri(c, r[i + 1], r[i], m) : B.tri(c, r[i], r[i + 1], m); } };
    loft([[-0.12, 0.80, 0.080, 0.03, 0.05], [-0.08, 0.815, 0.105, 0.055, 0.07], [0.04, 0.83, 0.135, 0.105, 0.09], [0.18, 0.835, 0.160, 0.135, 0.10], [0.30, 0.835, 0.155, 0.130, 0.10], [0.38, 0.835, 0.125, 0.100, 0.09], [0.42, 0.835, 0.075, 0.05, 0.05]], 'paint'); round(B, 0, 0.972, 0.215, [[0, 0.004], [0.035, 0.004], [0.042, 0]], 'chrome', n, 0); B.t.slice(-(n ? 60 : 24)).forEach(q => { q.p = q.p.map(p => [p[2] - 0.215, 0.970 + p[0], 0.215 - (p[1] - 0.972)]); });
    loft([[-0.70, 0.905, 0.075, 0.02, 0.025, 3], [-0.62, 0.895, 0.105, 0.04, 0.04, 3], [-0.42, 0.860, 0.125, 0.045, 0.05, 3], [-0.37, 0.825, 0.130, 0.045, 0.05, 3], [-0.20, 0.800, 0.115, 0.04, 0.05, 3], [-0.06, 0.812, 0.075, 0.04, 0.04, 3]], 'vinyl'); loft([[-0.80, 0.90, 0.045, 0.015, 0.015], [-0.76, 0.885, 0.070, 0.03, 0.035], [-0.55, 0.835, 0.110, 0.035, 0.05], [-0.36, 0.790, 0.115, 0.03, 0.05], [-0.18, 0.770, 0.095, 0.03, 0.04]], 'paint');
    A(B, 0.10, 0.03, 0.03, 0.01, 'brake', 0, 0.893, -0.80, n); A(B, 0.12, 0.03, 0.02, 0.008, 'tailred', 0, 0.862, -0.785, n); B.tube([[0, 0.83, -0.68], [0, 0.70, -0.90], [0, 0.56, -0.95]], 0.014, 6, 'clad'); H.tube([[0.02, 0.72, -0.89], [0.13, 0.725, -0.89]], 0.007, 5, 'rubber'); A(H, 0.06, 0.03, 0.03, 0.012, 'indL', 0.15, 0.725, -0.89, n);
    // frame and engine
    H.tube([[0.03, 0.91, 0.49], [0.10, 0.78, 0.30], [0.145, 0.62, -0.02], [0.13, 0.42, -0.20], [0.12, 0.33, -0.20]], 0.021, t, 'iron'); H.tube([[0.03, 0.80, 0.51], [0.10, 0.52, 0.32], [0.12, 0.26, 0.20]], 0.017, t, 'iron'); H.tube([[0.13, 0.60, -0.08], [0.095, 0.77, -0.55]], 0.014, t, 'iron'); H.tube([[0.115, 0.40, -0.20], [0.110, 0.37, -0.45], [0.105, mR, -mz]], 0.028, t, 'satin'); A(H, 0.02, 0.06, 0.06, 0.012, 'iron', 0.118, mR, -mz, n); B.tube([[0, 0.45, -0.36], [0, 0.72, -0.30]], 0.034, t, 'red');
    A(B, 0.30, 0.25, 0.40, 0.05, 'iron', 0, 0.385, 0.02, n); H.turn([[0, 0.035], [0.07, 0.034], [0.095, 0.02], [0.10, -0.03]], n ? 22 : 10, 'satin', place(0.155, 0.39, 0.10)); H.turn([[0, 0.028], [0.05, 0.026], [0.066, 0.01], [0.07, -0.03]], n ? 18 : 8, 'steel', place(0.150, 0.40, -0.085)); const f = n ? 9 : 3; for (let i = 0; i < f; i++) A(B, 0.33 - (i === f - 1 ? 0.03 : 0), 0.14 / f * 0.62, 0.20, 0.004, 'iron', 0, 0.525 + i * 0.15 / f, 0.10 + i * 0.02 / f, 0, 0, -0.15); A(B, 0.30, 0.08, 0.17, 0.02, 'satin', 0, 0.71, 0.13, n, 0, -0.15); A(B, 0.24, 0.17, 0.035, 0.01, 'under', 0, 0.62, 0.335, n, 0, -0.2);
    // two pipes round the front into one silencer on the right
    H.tube([[0.07, 0.62, 0.21], [0.085, 0.55, 0.315], [0.08, 0.36, 0.30], [0.07, 0.225, 0.16], [0.02, 0.205, -0.02]], 0.020, t, 'chrome'); B.tube([[0, 0.205, -0.02], [-0.08, 0.215, -0.16], [-0.155, 0.27, -0.30]], 0.026, t, 'chrome'); B.tube([[-0.155, 0.27, -0.30], [-0.185, 0.40, -0.72]], 0.046, n ? 16 : 7, 'steel'); B.tube([[-0.185, 0.40, -0.72], [-0.187, 0.408, -0.745]], 0.030, 8, 'hole');
    H.tube([[0.14, 0.335, -0.14], [0.245, 0.335, -0.13]], 0.013, 6, 'rubber'); H.tube([[0.11, 0.45, -0.40], [0.20, 0.46, -0.41]], 0.011, 6, 'rubber'); B.tube([[0.13, 0.30, -0.10], [0.20, 0.12, -0.16]], 0.009, 5, 'iron'); guard(B, mR, -mz, mR + 0.022, 0.075, 1.2, 2.4, 'clad', n); H.tube([[0.09, 0.36, -0.55], [0.085, mR + 0.25, -mz + 0.20]], 0.006, 4, 'clad'); B.tube([[0.075, 0.44, -0.10], [0.075, 0.375, -mz]], 0.008, 5, 'iron'); B.tube([[0.075, 0.33, -0.10], [0.075, 0.245, -mz]], 0.008, 5, 'iron');
  }
};

// ------------------------------------------------------------------ the delivery e-bike: Quill Runner, with the hot box on the back
const eR = 0.335, ez = 0.555;
KINDS.ebike = {
  name: 'Quill Runner', color: '#1f6f6a', any: true, built: true, W: 0.68, H: 1.30, wb: 1.11, nose: 0.36, tail: 0.44, R: eR, wide: 0.055, track: 0.01, seat: [0, 0.93, -0.20], tris: [20000, 6000, 1700, 420],
  wheelAt: [[0, eR, ez, 0.45], [0, eR, -ez]], rim: rim({ R: eR, w: 0.055, r: 0.285, d: 0.012, n: 28, thin: true, m: 'clad', hub: 0.028, disc: 0.080 }),
  boxes(b, H, B, near) {
    const t = near ? 8 : 4, n = near, bb = [0, 0.285, -0.03];
    B.tube([[0, 0.93, 0.355], [0, 0.72, 0.425]], 0.024, t, 'paint'); B.tube([[0, 0.76, 0.41], bb], 0.036, t, 'paint'); B.tube([bb, [0, 0.78, -0.20]], 0.019, t, 'paint'); B.tube([[0, 0.90, 0.37], [0, 0.70, -0.175]], 0.019, t, 'paint'); B.tube([[0, 0.78, -0.20], [0, 0.89, -0.235]], 0.014, t, 'satin'); H.tube([[0.012, 0.285, -0.04], [0.062, eR, -ez]], 0.011, t, 'paint'); H.tube([[0.012, 0.70, -0.175], [0.062, eR, -ez]], 0.009, t, 'paint');
    H.tube([[0.052, eR, ez], [0.052, 0.68, 0.445]], 0.017, t, 'clad'); A(B, 0.15, 0.04, 0.05, 0.014, 'clad', 0, 0.69, 0.438, n); B.tube([[0, 0.93, 0.355], [0, 1.055, 0.315]], 0.015, t, 'clad'); B.tube([[-0.31, 1.085, 0.20], [-0.17, 1.075, 0.29], [0, 1.06, 0.32], [0.17, 1.075, 0.29], [0.31, 1.085, 0.20]], 0.0115, t, 'clad'); H.tube([[0.20, 1.078, 0.27], [0.325, 1.086, 0.185]], 0.0175, t, 'rubber');
    // big padded mitts on the bars: it is New York and it is December
    A(H, 0.17, 0.17, 0.20, 0.07, 'cloth', 0.255, 1.07, 0.27, n, -0.6); A(B, 0.075, 0.045, 0.02, 0.008, 'gloss', 0, 1.10, 0.305, n, 0, 0.4); A(B, 0.05, 0.10, 0.02, 0.006, 'decal', 0.10, 1.13, 0.295, 0, 0, 0.35); A(B, 0.044, 0.09, 0.003, 0.001, 'screen', 0.10, 1.135, 0.283, 0, 0, 0.35);
    round(B, 0, 0.985, 0.40, [[0, 0.02], [0.022, 0.021]], 'projector', n); round(B, 0, 0.985, 0.40, [[0.022, 0.020], [0.030, 0.022], [0.032, -0.02], [0, -0.04]], ['reflector', 'clad', 'clad'], n); A(B, 0.05, 0.03, 0.02, 0.006, 'tailred', 0, 0.735, -0.885, n);
    // battery on the slanting tube, saddle, cranks, chain
    A(B, 0.085, 0.36, 0.10, 0.025, 'clad', 0, 0.565, 0.235, n, 0, -0.75 + PI / 2 - 0.86); A(B, 0.15, 0.05, 0.15, 0.022, 'vinyl', 0, 0.915, -0.30, n); A(B, 0.07, 0.04, 0.17, 0.018, 'vinyl', 0, 0.912, -0.18, n); round(B, -0.055, 0.285, -0.03, [[0.055, 0.003], [0.085, 0.003], [0.085, -0.003], [0.055, -0.003]], 'iron', n, 0); for (const s of [1, -1]) { B.tube([[s * 0.075, 0.285, -0.03], [s * 0.085, 0.285 - s * 0.12, -0.03 + s * 0.12]], 0.010, 5, 'iron'); A(B, 0.09, 0.022, 0.07, 0.006, 'clad', s * 0.135, 0.285 - s * 0.12, -0.03 + s * 0.12, 0); } B.tube([[-0.055, 0.365, -0.04], [-0.058, 0.375, -ez]], 0.004, 3, 'iron'); B.tube([[-0.055, 0.205, -0.04], [-0.058, 0.295, -ez]], 0.004, 3, 'iron'); round(B, 0, eR, -ez, [[0, 0.045], [0.075, 0.04], [0.082, 0], [0.075, -0.04], [0, -0.045]], 'clad', n, 0);
    guard(B, eR, ez, eR + 0.018, 0.034, 0.7, 3.2, 'clad', n); guard(B, eR, -ez, eR + 0.018, 0.034, 0.2, 2.9, 'clad', n);
    // the rack and the box
    H.tube([[0.075, eR, -ez], [0.095, 0.715, -0.62]], 0.007, 5, 'clad'); H.tube([[0.095, 0.72, -0.27], [0.095, 0.72, -0.86]], 0.008, 5, 'clad'); A(B, 0.44, 0.44, 0.42, 0.022, 'redpaint', 0, 0.955, -0.625, n); A(B, 0.455, 0.05, 0.435, 0.018, 'decal', 0, 1.185, -0.625, n); A(B, 0.45, 0.02, 0.43, 0.006, 'reflex', 0, 0.775, -0.625, 0); if (n) { for (const s of [1, -1]) { const n0 = B.t.length; B.text('HOT FOOD', p => [s * 0.2235, 0.99 + p[1], -0.625 - s * p[0]], 0.044, 0.07, 0.012, 'cream'); for (const q of B.t.slice(n0)) q.keep = 1; } const n0 = B.t.length; B.text('HOT FOOD', p => [-p[0], 0.99 + p[1], -0.8385], 0.044, 0.07, 0.012, 'cream'); for (const q of B.t.slice(n0)) q.keep = 1; A(B, 0.36, 0.03, 0.004, 0.001, 'hiviz', 0, 0.87, -0.838, 0); }
  }
};
