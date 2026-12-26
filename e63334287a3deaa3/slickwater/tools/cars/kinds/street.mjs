/*
 * What says New York at a glance: the ice-cream truck, a box truck the writers have been at, the yellow school bus, the open double-decker for
 * the sights, and a step-through scooter. They stand on the work of heavy.mjs and two.mjs. Every name and tag is invented.
 */
import { KINDS as HEAVY, A, say, band, tails, inner, flaps, rails, vanFace, vanGlass } from './heavy.mjs';
import { KINDS as TWO } from './two.mjs';
import { patch, skirt } from '../draw.mjs';
import { place } from '../parts.mjs';
export const KINDS = {};
const PI = Math.PI;

// ------------------------------------------------------------------ the ice-cream truck
KINDS.icecream = Object.assign({}, HEAVY.foodtruck, {
  name: 'Drayman Sundae', tris: [15000, 4600, 1700, 400], loose: 1.7, color: '#f1efe8', any: false, H: 3.0,
  marks: [{ text: "SWIRL KING", at: [-0.52, 2.62], cw: 0.225, ch: 0.25, b: 0.054, m: 'redpaint' }, { text: 'CONES - SHAKES - SUNDAES', at: [-0.52, 0.92], cw: 0.112, ch: 0.13, b: 0.022, m: 'cityblue' }, { text: 'WATCH FOR CHILDREN', on: 'tail', at: [0, 1.50], cw: 0.082, ch: 0.12, b: 0.018, m: 'redpaint' }],
  boxes(b, H, B, near) {
    const n = near ? 9 : 3; for (const s of [1, -1]) for (let i = 0; i < n; i++) { const w = 2.80 / n; A(B, 0.70, 0.025, w, 0.004, i % 2 ? 'decalw' : 'pink', s * 1.45, 2.38, -0.52 - 1.40 + w * (i + 0.5), 0); }
    for (const s of [1, -1]) A(B, 0.26, 0.035, 2.70, 0.008, 'satin', s * 1.23, 1.435, -0.52, near); inner(H, this, -2.025, near); band(B, 1.1235, 0.70, -3.6, 1.6, 0.10, 'pink'); band(B, 1.1235, 2.86, -3.6, 1.6, 0.06, 'pink');
    // the great cone on the roof, a horn that plays the tune, the freezer's fan
    const k = near ? 22 : 9; B.turn([[0.22, 0.73], [0.27, 0.72], [0.27, 0.64], [0.25, 0.62], [0.10, 0.02], [0.05, 0]], k, 'waffle', place(0, 3.00, 1.10, 0, 0, PI / 2));
    [[0.27, 0.80, 0.11], [0.21, 0.97, 0.10], [0.135, 1.11, 0.08]].forEach(([r, y, h], i) => B.turn([[0, y + h], [r * 0.5, y + h], [r * 0.92, y + h * 0.45], [r, y - h * 0.2], [r * 0.8, y - h * 0.9], [0, y - h]], k, i % 2 ? 'pink' : 'cream', place(0, 3.00, 1.10, 0, 0, PI / 2))); B.turn([[0, 1.31], [0.035, 1.25], [0.06, 1.17]], k, 'cream', place(0, 3.00, 1.10, 0, 0, PI / 2));
    A(B, 0.80, 0.26, 0.80, 0.04, 'satin', 0, 3.10, -2.2, near); if (!near) return;
    for (const s of [1, -1]) { B.turn([[0.03, 0], [0.05, 0.10], [0.13, 0.22], [0.12, 0.22], [0.03, 0.10]], 14, 'satin', place(s * 0.62, 3.10, 1.85, -PI / 2));
      // pictures of what there is: cones, lollies, cups, round the hatch
      const P = [[1.18, 2.10, 0], [1.18, 1.72, 1], [-2.18, 2.10, 2], [-2.18, 1.72, 0], [-2.62, 2.10, 1], [-2.62, 1.72, 2], [-3.05, 1.92, 0]]; for (const [z, y, t] of P) { A(B, 0.010, 0.33, 0.30, 0.004, ['mint', 'decalw', 'yellow'][t], s * 1.126, y, z, 0); if (t === 0) { A(B, 0.008, 0.13, 0.06, 0.002, 'waffle', s * 1.134, y - 0.07, z, 0); A(B, 0.010, 0.10, 0.12, 0.004, 'pink', s * 1.134, y + 0.05, z, 0); } else if (t === 1) { A(B, 0.008, 0.10, 0.02, 0.001, 'teak', s * 1.134, y - 0.10, z, 0); A(B, 0.010, 0.17, 0.09, 0.004, 'redpaint', s * 1.134, y + 0.03, z, 0); } else { A(B, 0.008, 0.10, 0.11, 0.002, 'decalw', s * 1.134, y - 0.05, z, 0); A(B, 0.010, 0.08, 0.13, 0.004, 'waffle', s * 1.134, y + 0.04, z, 0); } } }
  }
});

// ------------------------------------------------------------------ the box truck again, after ten years of parking on the street
// a piece: fat leaning letters with a dark edge; a tag: thin quick ones. w bends the line they stand on
const spray = (B, s, x, str, z, y, cw, ch, b, m, lean, w, back) => { const n0 = B.t.length, at = d => p => { const k = p[0] / (cw * str.length); return back ? [-(p[0] + p[1] * lean), y + p[1] * (1 + 0.16 * Math.sin(p[0] * 5.1 / cw)) + w * Math.sin(k * 5), z - d] : [s * (x + d), y + p[1] * (1 + 0.16 * Math.sin(p[0] * 5.1 / cw)) + w * Math.sin(k * 5), z - s * (p[0] + p[1] * lean)]; }; if (b > 0.03) B.text(str, at(0), cw, ch, b * 1.75, 'decal'); B.text(str, at(0.003), cw, ch, b, m); for (const t of B.t.slice(n0)) t.keep = b > 0.03 ? 2 : 1; };
KINDS.tagtruck = Object.assign({}, HEAVY.boxtruck, {
  name: 'Drayman Hauler, tagged', tris: [15000, 4600, 1700, 400], loose: 4, color: '#dcdad2',
  boxes(b, H, B, near) {
    HEAVY.boxtruck.boxes.call(this, b, H, B, near); const x = 1.231, z0 = -4.112;
    spray(B, 1, x, 'ZEKO', -2.35, 1.92, 0.62, 1.05, 0.15, 'tagsilver', 0.10, 0.05); spray(B, 1, x, 'RUNE', 0.02, 1.80, 0.50, 0.80, 0.12, 'pink', 0.12, -0.06); spray(B, -1, x, 'OMBRE', -1.95, 1.98, 0.62, 1.10, 0.15, 'teal', 0.12, 0.07); spray(B, -1, x, 'K9', 0.35, 1.70, 0.55, 0.85, 0.13, 'orange', 0.05, 0.04); spray(B, 1, 0, 'ZEKO', z0, 1.95, 0.46, 0.80, 0.12, 'tagviolet', 0.10, 0.05, true);
    if (!near) return; for (const [s, str, z, y, c, m, e] of [[1, 'NOPE', -0.75, 2.92, 0.15, 'decal', 0.3], [1, 'JUNO7', -3.35, 2.96, 0.14, 'redpaint', 0.25], [1, 'EZ', 0.72, 2.60, 0.16, 'decal', 0.3], [1, 'SALT', -1.10, 1.22, 0.13, 'tagviolet', 0.3], [-1, 'SALT', -3.45, 1.25, 0.16, 'decal', 0.3], [-1, 'NOPE', -0.30, 2.90, 0.16, 'cityblue', 0.3], [-1, 'JUNO7', 0.40, 2.55, 0.12, 'decal', 0.25], [-1, 'EZ', -3.70, 2.85, 0.18, 'redpaint', 0.3]]) spray(B, s, x + 0.004, str, z, y, c, c * 1.5, 0.018, m, e, 0.03);
    spray(B, 1, 0, 'SALT', z0 - 0.004, 1.25, 0.15, 0.22, 0.018, 'decal', 0.3, 0.02, true); spray(B, 1, 0, 'JUNO7', z0 - 0.004, 2.95, 0.13, 0.19, 0.016, 'redpaint', 0.25, 0.02, true);
  }
});

// ------------------------------------------------------------------ the school bus: a van's nose, a long yellow box with windows
KINDS.schoolbus = Object.assign({}, HEAVY.ambulance, {
  name: 'Lodeway Scholar', tris: [15000, 4600, 1700, 400], loose: 4, color: '#e2a00c', any: false, H: 2.86,
  draw(b) { vanGlass(b); vanFace(b, 'clad'); skirt(b, 0.385); patch(b, 'side', [[2.18, 0.93], [2.05, 0.98], [-3, 0.98], [-3, 0.93]], 'decal'); },
  boxes(b, H, B, near) {
    const sp = this, z0 = -3.26, z1 = 0.40, zc = (z0 + z1) / 2, x = 1.14, L = z1 - z0; A(B, x * 2, 2.10, L, 0.09, 'paint', 0, 1.80, zc, near); rails(H, B, z0, z1, 0.55, near); A(H, 0.10, 0.36, 1.05, 0.02, 'paint', x - 0.05, 0.60, -0.42, 0); A(H, 0.10, 0.36, 0.80, 0.02, 'paint', x - 0.05, 0.60, -2.86, 0);
    for (const y of [0.955, 1.20, 1.50]) A(B, x * 2 + 0.024, 0.05, L - 0.10, 0.008, 'decal', 0, y, zc, 0); inner(H, sp, -1.85, near); flaps(H, sp, -2.32); A(B, 2.10, 0.16, 0.20, 0.02, 'clad', 0, 0.52, z0 - 0.08, near);
    for (const s of [1, -1]) for (let i = 0; i < 5; i++) { const z = z1 - 0.42 - i * 0.70; A(B, 0.02, 0.74, 0.62, 0.05, 'decal', s * (x + 0.001), 1.96, z, near); A(B, 0.026, 0.65, 0.53, 0.04, 'farglass', s * (x + 0.001), 1.96, z, near); if (near) A(B, 0.030, 0.022, 0.53, 0.004, 'satin', s * (x + 0.001), 1.98, z, 0); }
    // lamps above both ends: red outside, amber inside, on a black board with the words between them
    for (const [z, d] of [[z1 + 0.004, 1], [z0 - 0.004, -1]]) { A(B, 2.0, 0.25, 0.02, 0.03, 'paint', 0, 2.68, z, 0); for (const s of [1, -1]) { A(B, 0.44, 0.20, 0.03, 0.03, 'decal', s * 0.82, 2.68, z, near); for (const [k, m] of [[0.93, 'tailred'], [0.72, 'orange']]) B.turn([[0, 0.02], [0.05, 0.018], [0.072, 0]], near ? 14 : 6, m, place(s * k, 2.68, z + d * 0.016, d > 0 ? -PI / 2 : PI / 2)); } }
    { const n0 = B.t.length; B.text('SCHOOL BUS', p => [p[0], 2.68 + p[1], z1 + 0.018], 0.112, 0.15, 0.026, 'decal'); for (const t of B.t.slice(n0)) t.keep = 1; } say(B, 'SCHOOL BUS', 0, 2.68, z0 - 0.018, 0.112, 0.15, 0.026, 'decal'); say(B, 'HARBOR STUDENT TRANSIT', x + 0.006, 1.35, zc, 0.115, 0.13, 0.022, 'decal'); say(B, '218', x + 0.006, 1.08, -2.9, 0.09, 0.12, 0.020, 'decal'); say(B, 'EMERGENCY DOOR', 0, 2.42, z0 - 0.006, 0.062, 0.075, 0.012, 'decal');
    tails(H, z0 - 0.004, [['tailred', 0.95, 1.36, 0.17, 0.13], ['brake', 0.95, 1.52, 0.17, 0.13], ['indL', 0.95, 1.20, 0.17, 0.11], ['reverse', 0.95, 1.05, 0.13, 0.09]], near);
    A(B, 0.86, 1.62, 0.012, 0.02, 'decal', 0, 1.50, z0 + 0.002, 0); A(B, 0.84, 1.60, 0.016, 0.02, 'paint', 0, 1.50, z0 + 0.001, 0); A(B, 0.62, 0.52, 0.05, 0.02, 'farglass', 0, 1.98, z0, near); A(B, 0.58, 0.34, 0.05, 0.02, 'farglass', 0, 1.18, z0, near); for (const s of [1, -1]) A(B, 0.34, 0.52, 0.02, 0.04, 'farglass', s * 0.72, 1.98, z0, near);
    // the arm with the stop sign, folded against the driver's side; hatches in the roof
    B.turn([[0, 0.012], [0.225, 0.012], [0.225, -0.012], [0, -0.012]], 8, 'redpaint', place(x + 0.05, 1.32, 0.12, 0)); B.turn([[0.205, 0.0135], [0.215, 0.0135]], 8, 'decalw', place(x + 0.05, 1.32, 0.12, 0)); { const n0 = B.t.length; B.text('STOP', p => [x + 0.066, 1.32 + p[1], 0.12 - p[0]], 0.082, 0.12, 0.020, 'decalw'); for (const t of B.t.slice(n0)) t.keep = 1; } for (const z of [-0.6, -2.3]) A(B, 0.62, 0.07, 0.62, 0.03, 'white', 0, 2.88, z, near);
  }
});

// ------------------------------------------------------------------ the double-decker: the city bus with a deck of seats in the open air
KINDS.topdeck = Object.assign({}, HEAVY.bus, {
  name: 'Skyline Sights', tris: [18000, 5600, 2000, 420], loose: 4, color: '#a5171b', trim: 'cream', line: 'cream', H: 4.02,
  marks: [{ text: 'SKYLINE SIGHTS', on: 'nose', at: [0, 2.655], cw: 0.118, ch: 0.16, b: 0.024, m: 'dest' }, { text: 'DOWNTOWN LOOP', at: [3.30, 2.63], cw: 0.095, ch: 0.12, b: 0.017, m: 'dest' }, { text: 'HOP ON - HOP OFF', at: [-3.2, 2.64], cw: 0.17, ch: 0.19, b: 0.034, m: 'cream' }, { text: '17', on: 'tail', at: [0, 2.56], cw: 0.16, ch: 0.19, b: 0.028, m: 'dest' }],
  boxes(b, H, B, near) {
    const x = 1.225, zf = 5.02, zr = -6.30, L = zf - zr, zc = (zf + zr) / 2; inner(H, this, -3.10, near);
    for (const s of [1, -1]) { A(B, 0.05, 0.82, L, 0.02, 'paint', s * x, 3.36, zc, 0); A(B, 0.06, 0.05, L, 0.02, 'satin', s * x, 3.99, zc - 0.6, near); for (let i = 0; i < 9; i++) A(B, 0.04, 0.26, 0.04, 0.01, 'satin', s * x, 3.87, zf - 1.5 - i * 1.2, 0); A(B, 0.030, 0.46, 1.30, 0.02, 'farglass', s * x, 3.99, zf - 0.66, near); }
    A(B, x * 2, 0.82, 0.05, 0.02, 'paint', 0, 3.36, zf, 0); A(B, x * 2, 0.95, 0.05, 0.02, 'paint', 0, 3.42, zr, 0); A(B, x * 2 - 0.05, 0.46, 0.03, 0.02, 'farglass', 0, 3.99, zf + 0.004, near); A(B, x * 2 - 0.1, 0.04, L - 0.1, 0.01, 'ribbed', 0, 3.05, zc, 0);
    // rows of seats, two and two, and the hood over the stairs
    const n = near ? 11 : 6; for (let i = 0; i < n; i++) { const z = zf - 0.95 - i * (9.4 / n), m = i % 2 ? 'cityblue' : 'yellow'; A(H, 0.88, 0.09, 0.42, 0.03, m, 0.70, 3.50, z, near); A(H, 0.88, 0.55, 0.07, 0.03, m, 0.70, 3.80, z - 0.24, near, 0, -0.12); if (near) A(H, 0.10, 0.42, 0.30, 0.01, 'iron', 0.70, 3.26, z, 0); } A(B, 0.95, 0.80, 0.90, 0.08, 'cream', 0.62, 3.45, zr + 0.62, near);
    say(B, 'SKYLINE SIGHTS', x + 0.028, 3.40, 1.2, 0.42, 0.50, 0.095, 'cream'); say(B, 'SEE IT ALL FROM THE TOP', x + 0.028, 3.36, -4.05, 0.135, 0.17, 0.030, 'yellow'); say(B, 'SKYLINE SIGHTS', 0, 3.45, zr - 0.028, 0.145, 0.20, 0.036, 'cream'); { const n0 = B.t.length; B.text('SKYLINE SIGHTS', p => [p[0], 3.38 + p[1], zf + 0.028], 0.145, 0.20, 0.036, 'cream'); for (const t of B.t.slice(n0)) t.keep = 1; }
    // a skyline of its own along each side, under the windows
    const T = [3, 5, 4, 7, 5, 9, 6, 4, 8, 5, 12, 6, 7, 4, 6, 10, 5, 7, 4, 3]; for (const s of [1, -1]) T.forEach((h, i) => A(B, 0.010, h * 0.036, 0.23, 0.002, i % 3 ? 'yellow' : 'cream', s * 1.281, 0.72 + h * 0.018, 2.25 - i * 0.245, 0));
  }
});

// ------------------------------------------------------------------ the scooter: Pesca 125, a step-through in one colour with a brown saddle
const sR = 0.225, sz = 0.655;
KINDS.scooter = {
  name: 'Pesca 125', color: '#7fb0a6', any: true, built: true, W: 0.70, H: 1.16, wb: sz * 2, nose: 0.25, tail: 0.36, R: sR, wide: 0.11, track: 0.01, seat: [0, 0.78, -0.30], tris: [12000, 4000, 1400, 400],
  wheelAt: [[0, sR, sz, 0.35], [0, sR, -sz]], rim: TWO.motorbike.small, plates: { at: [0, 0.50, -0.985, 0.35] },
  boxes(b, H, B, near) {
    const t = near ? 10 : 5, n = near, k = n ? 20 : 8, e0 = 2.6;
    const loft = (S, m) => { const R = S.map(([z, y, w, hu, hd, e = e0]) => { const o = []; for (let i = 0; i <= k; i++) { const a = i / k * 2 * PI, c = Math.cos(a), s = Math.sin(a), q = Math.pow(Math.pow(Math.abs(c), e) + Math.pow(Math.abs(s), e), -1 / e); o.push([c * q * w, y + s * q * (s > 0 ? hu : hd), z]); } return o; }); B.group(); B.sheet(R, m, false); for (const [r, f] of [[R[0], 1], [R[R.length - 1], 0]]) { const c = [0, (r[0][1] + r[k >> 1][1]) / 2, r[0][2]]; for (let i = 0; i < k; i++) f ? B.tri(c, r[i], r[i + 1], m) : B.tri(c, r[i + 1], r[i], m); } };
    // the front: mudguard, a shield for the legs that curves back at its edges, the column inside it
    loft([[sz - 0.27, 0.34, 0.05, 0.04, 0.05], [sz - 0.20, 0.42, 0.085, 0.05, 0.10], [sz - 0.05, 0.475, 0.098, 0.06, 0.16], [sz + 0.10, 0.455, 0.092, 0.05, 0.15], [sz + 0.22, 0.37, 0.065, 0.045, 0.08], [sz + 0.26, 0.31, 0.03, 0.03, 0.03]], 'paint'); H.tube([[0.075, sR, sz], [0.075, 0.42, sz - 0.05]], 0.016, t, 'satin');
    { const W = [[0.30, 0.150, 0.30], [0.36, 0.205, 0.37], [0.50, 0.225, 0.40], [0.70, 0.215, 0.375], [0.86, 0.170, 0.335], [0.92, 0.10, 0.32]], N = n ? 14 : 6, sh = d => W.map(([y, w, z]) => { const o = []; for (let i = 0; i <= N; i++) { const u = i / N * 2 - 1; o.push([u * w, y, z + 0.035 + d - 0.10 * u * u]); } return o; }); B.group(); B.sheet(sh(0.012), 'paint', false); B.group(); B.sheet(sh(-0.012), 'paint', true); for (const s of [1, -1]) B.tube(W.map(([y, w, z]) => [s * w, y, z + 0.035 - 0.10]), 0.012, t, 'chrome'); }
    B.tube([[0, 0.40, 0.50], [0, 0.98, 0.31]], 0.030, t, 'paint'); A(B, 0.17, 0.20, 0.05, 0.02, 'paint', 0, 0.66, 0.325, n); A(B, 0.05, 0.16, 0.015, 0.006, 'chrome', 0, 0.62, 0.452, n);
    // floor, tunnel, the body behind with its two cheeks
    A(B, 0.36, 0.045, 0.46, 0.02, 'paint', 0, 0.29, 0.08, n); for (const s of [0.05, 0.11, 0.15]) A(H, 0.018, 0.012, 0.40, 0.004, 'rubber', s, 0.318, 0.08, 0);
    loft([[-0.96, 0.53, 0.05, 0.05, 0.06], [-0.90, 0.54, 0.115, 0.10, 0.15], [-0.75, 0.545, 0.165, 0.15, 0.20], [-0.55, 0.545, 0.185, 0.17, 0.22], [-0.35, 0.535, 0.180, 0.18, 0.24], [-0.20, 0.52, 0.150, 0.19, 0.24], [-0.13, 0.50, 0.10, 0.18, 0.22]], 'paint'); if (n) for (const s of [1, -1]) for (let i = 0; i < 5; i++) A(B, 0.012, 0.012, 0.13, 0.004, 'hole', s * 0.186, 0.50 + i * 0.026, -0.52, 0);
    loft([[-0.74, 0.735, 0.075, 0.025, 0.03, 3], [-0.70, 0.745, 0.110, 0.045, 0.045, 3], [-0.52, 0.748, 0.130, 0.055, 0.05, 3], [-0.40, 0.735, 0.130, 0.040, 0.045, 3], [-0.22, 0.730, 0.110, 0.040, 0.04, 3], [-0.12, 0.725, 0.065, 0.025, 0.03, 3]], 'teak');
    A(H, 0.10, 0.16, 0.30, 0.04, 'iron', 0.10, 0.24, -0.56, n); B.tube([[-0.13, 0.20, -0.45], [-0.16, 0.19, -0.90]], 0.040, n ? 14 : 6, 'steel'); H.tube([[0.105, sR, -sz], [0.10, 0.44, -0.80]], 0.014, t, 'satin'); B.tube([[0.10, 0.26, -0.12], [0.17, 0.10, -0.06]], 0.008, 5, 'satin');
    // the head: lamp, bars, grips, mirrors, a small rack
    loft([[0.13, 1.00, 0.05, 0.03, 0.03], [0.18, 1.005, 0.12, 0.05, 0.05], [0.27, 1.00, 0.125, 0.07, 0.07], [0.36, 0.985, 0.095, 0.075, 0.075], [0.40, 0.98, 0.080, 0.070, 0.070, 2]], 'paint'); const lampAt = place(0, 0.98, 0.395, -PI / 2); B.turn([[0, 0.012], [0.040, 0.011]], k, 'projector', lampAt); B.turn([[0.040, 0.010], [0.068, 0.018]], k, 'reflector', lampAt); B.turn([[0.066, 0.022], [0.080, 0.016], [0.082, -0.01]], k, 'chrome', lampAt);
    B.tube([[-0.33, 1.03, 0.12], [-0.20, 1.02, 0.19], [0, 1.0, 0.23], [0.20, 1.02, 0.19], [0.33, 1.03, 0.12]], 0.014, t, 'chrome'); H.tube([[0.23, 1.025, 0.175], [0.345, 1.032, 0.112]], 0.019, t, 'rubber'); H.tube([[0.15, 1.03, 0.21], [0.24, 1.14, 0.21]], 0.005, 5, 'chrome'); H.turn([[0, 0.012], [0.05, 0.008], [0.055, 0], [0, -0.012]], n ? 16 : 7, ['gloss', 'chrome', 'chrome'], place(0.25, 1.17, 0.21, PI / 2));
    A(B, 0.12, 0.055, 0.03, 0.012, 'tailred', 0, 0.62, -0.955, n); A(B, 0.05, 0.03, 0.03, 0.008, 'brake', 0, 0.66, -0.945, n); H.w = 7; A(H, 0.035, 0.045, 0.03, 0.012, 'indL', 0.105, 0.62, -0.93, n); H.w = 0; H.tube([[0.07, 0.74, -0.72], [0.09, 0.77, -0.80], [0.09, 0.77, -0.95], [0, 0.77, -0.98]], 0.008, 5, 'chrome'); H.tube([[0.09, 0.77, -0.80], [0, 0.77, -0.80]], 0.007, 5, 'chrome');
  }
};
