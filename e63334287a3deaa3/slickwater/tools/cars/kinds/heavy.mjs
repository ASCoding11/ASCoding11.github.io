/*
 * What works for a living: cargo van, ambulance, box truck, food truck, city bus, rubbish truck, fire engine. Measures in metres; z = 0 halfway
 * between the axles. The van, the food truck and the bus are carved whole. The others have a carved cab (back: where it ends) and the rest is
 * built of boxes behind it (boxes(b, H, B, near): H is the left half and is mirrored, B is both sides).
 */
import { shape } from '../shape.mjs';
import { O, flank, glass, mouth, lamp, patch, recess, flap, skirt } from '../draw.mjs';
import { place } from '../parts.mjs';
export const KINDS = {};
const PI = Math.PI;
const A = (B, w, h, d, r, m, x, y, z, near, yaw = 0, pitch = 0) => B.rbox(w, h, d, r, m, place(x, y, z, yaw, pitch), near ? 2 : 1);
// writing on a flat side: sg 1 the left, -1 the right; k 'tail' looks backwards
const say = (B, str, x, y, z, cw, ch, b, m) => { for (const sg of x ? [1, -1] : [1]) { const n0 = B.t.length; B.text(str, p => x ? [sg * x, y + p[1], z - sg * p[0]] : [-p[0], y + p[1], z], cw, ch, b, m); for (const t of B.t.slice(n0)) t.keep = ch > 0.3 ? 2 : 1; } };
const band = (B, x, y, z0, z1, h, m, big) => { for (const sg of [1, -1]) { B.group(); const p = [[sg * x, y - h / 2, z0], [sg * x, y - h / 2, z1], [sg * x, y + h / 2, z1], [sg * x, y + h / 2, z0]]; sg > 0 ? B.quad(p[1], p[0], p[3], p[2], m) : B.quad(p[0], p[1], p[2], p[3], m); } };
// flat lamps on a square back: [what, x, y, w, h]
const tails = (H, z, L, near) => { H.w = 7; for (const [m, x, y, w, h] of L) { H.rbox(w + 0.02, h + 0.02, 0.02, 0.004, 'gloss', place(x, y, z), 1); H.rbox(w, h, 0.03, 0.006, m, place(x, y, z - 0.006), near ? 2 : 1); } H.w = 0; };
// two wheels side by side: the inner one never shows more than its edge
const inner = (H, sp, z, near) => { const x = sp.track / 2 - sp.wide - 0.05; H.turn([[sp.R * 0.6, sp.wide / 2], [sp.R - 0.02, sp.wide / 2], [sp.R, sp.wide * 0.3], [sp.R, -sp.wide * 0.3], [sp.R * 0.6, -sp.wide / 2]], near ? 24 : 12, ['tyre', 'tread', 'tread', 'tyre'], place(x, sp.R, z)); H.turn([[0.05, 0], [0.09, 0], [0.09, -x]], 10, 'iron', place(x, sp.R, z)); };
const rails = (H, B, z0, z1, y, near) => { A(H, 0.09, 0.22, z1 - z0, 0.01, 'under', 0.42, y, (z0 + z1) / 2, 0); if (near) for (let z = z0 + 0.4; z < z1; z += 0.9) A(B, 0.8, 0.10, 0.07, 0.01, 'under', 0, y, z, 0); };
const flaps = (H, sp, z) => A(H, sp.wide * 2 + 0.06, 0.52, 0.02, 0.004, 'rubber', sp.track / 2 - 0.10, 0.44, z, 0);
const beacons = (H, y, z, n, w) => { for (let i = 0; i < n; i++) A(H, w, 0.09, 0.05, 0.012, i % 2 ? 'sirenblue' : 'sirenred', 0.95 - i * (w + 0.03), y, z, 1); };
// a truck's cab over its front axle: w half its width, H how high, zn its face, back, belt the foot of the windows
function cabover(o) {
  const { w, H, zn, back, belt, y0 = 0.46 } = o, mid = (zn + back) / 2, lean = o.lean || 0.30;
  return shape({ w, noseK: o.noseK || 0.34, tailK: 0.05, crown: 0.02, crest: 0, plan: [[back - 0.3, w], [mid, w], [zn - 0.4, w], [zn, w * 0.965]],
    side: [[y0, 0.05], [y0 + 0.08, 0.018, 0.02], [0.95, 0.004, 0.06], [belt - 0.06, 0, 0.02], [belt + 0.02, 0.018, 0.02], [belt + 0.4, 0.05]], nose: [[y0 - 0.08, zn - 0.14], [y0 + 0.02, zn - 0.015, 0.02], [0.95, zn, 0.03], [belt - 0.12, zn - 0.012, 0.02], [belt + 0.10, zn - 0.09]], tail: [[0, -back], [3, -back]],
    top: [[back - 0.3, belt + 0.14], [zn - 0.5, belt + 0.12], [zn, belt + 0.03]], bottom: [[back - 0.3, y0 + 0.02], [mid, y0], [zn, y0 - 0.04]],
    cabin: { side: [[belt - 0.10, w - 0.012], [belt + 0.10, w - 0.030, 0.03], [H - 0.22, w - 0.085, 0.05], [H, w - 0.20]], z: [back - 0.3, zn], narrow: 0.004, front: [[belt - 0.05, zn - 0.035], [H - 0.25, zn - lean, 0.03], [H + 0.15, zn - lean - 0.55]], frontK: 0.42, rear: [[belt - 0.2, -back], [H - 0.1, -back - 0.01, 0.04], [H + 0.2, -back - 0.12]], rearK: 0.05, roof: [[back - 0.2, H - 0.02], [mid, H], [zn - 0.5, H - 0.03]], crown: 0.022, y0: belt - 0.2 } });
}
// the same cab's windows, doors and screen
function cabGlass(b, o) {
  const { w, H, zn, belt, za, zb, lean = 0.30 } = o, t = H - 0.30; flank(b, { P: [[za, belt + 0.03, 0.02], [za - lean * 0.72, t, 0.06], [zb, t + 0.01, 0.05], [zb, belt + 0.03, 0.05]], at: o.at || [], belt: belt + 0.04, sill: o.sill || 0.62, doors: [] });
  b.seam(b.side(O([[o.df || za + 0.02, 0.70, 0.05], [o.df || za + 0.02, H - 0.20, 0.06], [zb - 0.10, H - 0.20, 0.05], [zb - 0.10, o.sill || 0.62, 0.05], [b.sp.wb / 2 - 0.55, o.sill || 0.62, 0.05]], 0.03))); glass(b, [[-0.9, belt + 0.05], [w - 0.13, belt + 0.05, 0.06], [w - 0.20, H - 0.24, 0.08], [-0.9, H - 0.22]], 1);
}

// ------------------------------------------------------------------ the cargo van: Lodeway Courier
const vanShape = { w: 1.02, noseK: 0.78, tailK: 0.18, crown: 0.05, crest: 0.006, plan: [[-3.2, 1.0], [-2.6, 1.018], [0, 1.02], [1.6, 1.015], [2.3, 0.985], [2.9, 0.93]],
  side: [[0.28, 0.07], [0.37, 0.030, 0.02], [0.55, 0.014, 0.05], [0.88, 0.022, 0.03], [0.95, 0.002, 0.02], [1.22, 0, 0.03], [1.34, 0.014, 0.03], [1.6, 0.045]], nose: [[0.22, 2.64], [0.32, 2.80, 0.025], [0.60, 2.85, 0.04], [0.92, 2.83, 0.03], [1.08, 2.76, 0.03], [1.20, 2.56]], tail: [[0.36, 2.98], [0.48, 3.085, 0.02], [1.0, 3.10], [1.6, 3.10]],
  top: [[-3.2, 1.55], [1.4, 1.52], [1.75, 1.45], [2.1, 1.355], [2.45, 1.235], [2.8, 1.04]], bottom: [[-3.2, 0.44], [-2.5, 0.34], [1.6, 0.27], [2.4, 0.27], [2.8, 0.31]],
  cabin: { side: [[1.25, 1.0], [1.45, 0.982, 0.04], [2.28, 0.912, 0.06], [2.53, 0.79]], z: [-3.2, 2.4], narrow: 0.03, front: [[1.30, 2.36], [1.95, 1.64, 0.05], [2.40, 1.12, 0.08], [2.65, 0.55]], frontK: 0.78, rear: [[1.0, 3.10], [2.42, 3.055, 0.04], [2.62, 2.95]], rearK: 0.16, roof: [[-3.2, 2.48], [-2, 2.535], [0, 2.55], [0.7, 2.53], [1.3, 2.43]], crown: 0.03, y0: 1.15, midZ: 0.2 } };
const vanFace = (b, lip = 'clad') => {
  patch(b, 'front', [[-1, 0], [-1, 0.56], [0.80, 0.56, 0.05], [1.0, 0.66, 0.06], [2, 0.66], [2, 0]], lip, 0.004); mouth(b, [[-1, 0.660], [0.44, 0.665, 0.04], [0.56, 0.80, 0.05], [0.56, 0.960, 0.03], [-1, 0.985]], { frame: 'gloss', bars: [[0.725, 0.030, 0.006], [0.795, 0.030, 0.006], [0.865, 0.030, 0.006]], m: 'clad' });
  lamp(b, [[0.62, 0.745, 0.03], [0.62, 0.970, 0.04], [0.86, 1.075, 0.06], [1.12, 1.165, 0.04], [1.14, 1.02, 0.05], [0.96, 0.78, 0.07]]); mouth(b, [[-1, 0.385], [0.58, 0.385, 0.03], [0.62, 0.480, 0.03], [-1, 0.490]], { bars: [[0.425, 0.018]], m: 'clad', wall: 'clad' });
  glass(b, [[-0.9, 1.425], [0.90, 1.425, 0.06], [0.745, 2.10, 0.10], [-0.9, 2.13]], 1); b.seam(b.top(O([[1.83, -1], [1.83, 0.80, 0.06], [2.35, 0.78, 0.3], [2.66, 0.56, 0.2], [2.72, -1]], 0.05), 0.3));
}, vanGlass = b => { flank(b, { P: [[2.02, 1.405, 0.02], [1.36, 2.010, 0.08], [0.60, 2.055, 0.05], [0.60, 1.375, 0.05]], at: [1.40], belt: 1.36, sill: 0.37, doorTop: 2.16, doors: [[1.38, 0.52, 'front']] }); };
const vanLamps = { proj: [[0.74, 0.905, 0.036], [0.85, 0.955, 0.034]], drl: [[0.645, 0.775], [0.645, 0.955], [0.86, 1.048], [1.10, 1.135]], turn: [[0.80, 0.790], [0.93, 0.845], [1.08, 1.0]] };
const van = Object.assign({
  name: 'Lodeway Courier', color: '#e4e5e4', any: true, W: 2.06, H: 2.55, wb: 3.70, nose: 1.0, tail: 1.25, R: 0.357, wide: 0.235, arch: 0.418, track: 1.75, flare: 0.014, midZ: 0.2, yf: 0.75, yr: 1.0, cell: 1.12, k: { ws: 0.10, bl: 0.04, roof: 0.14, f: 0.06, r: 0.04 }
}, shape(vanShape), {
  draw(b) {
    vanGlass(b); vanFace(b); b.seam(b.side(O([[0.44, 0.40, 0.05], [-0.82, 0.40, 0.05], [-0.82, 2.24, 0.06], [0.44, 2.24, 0.05]], 0.03))); patch(b, 'side', [[-0.86, 1.355], [-0.86, 1.385], [-2.55, 1.395], [-2.55, 1.365]], 'hole', -0.014, 'gloss', 0.004);
    // pressed panels along the side, two doors at the back
    for (const [z0, z1] of [[0.38, -0.70], [-0.98, -1.95], [-2.05, -2.85]]) patch(b, 'side', [[z0, 1.50, 0.05], [z0, 2.10, 0.05], [z1, 2.10, 0.05], [z1, 1.50, 0.05]], 'paint', -0.010);
    b.seam(b.rear(O([[-1, 0.60], [0.90, 0.60, 0.05], [0.90, 2.34, 0.10], [-1, 2.36]], 0.03))); patch(b, 'rear', [[-1, 0.60], [0.004, 0.60], [0.004, 2.36], [-1, 2.36]], 'hole', -0.012, 'hole', 0.001);
    b.region({ v: b.screen(O([[0.09, 1.52, 0.05], [0.76, 1.52, 0.06], [0.70, 2.12, 0.08], [0.09, 2.12, 0.05]], 0.03), -1), m: 'privacy', push: -0.004, w: 2 }); lamp(b, [[0.925, 0.90, 0.02], [0.925, 1.44, 0.03], [1.10, 1.44, 0.03], [1.10, 0.90, 0.03]], { tail: true }); patch(b, 'rear', [[-1, 0], [-1, 0.555], [2, 0.555], [2, 0]], 'clad', 0.03, 'clad'); patch(b, 'rear', [[0.06, 1.13, 0.02], [0.06, 1.30, 0.02], [0.36, 1.30, 0.02], [0.36, 1.13, 0.02]], 'gloss', -0.012); skirt(b, 0.385); patch(b, 'side', [[1.30, 0.78], [1.30, 0.87], [-1.30, 0.87], [-1.30, 0.78]], 'clad', 0.008, null, 0.01); flap(b, 0.46, 1.10, 0.15);
  },
  lamps: { head: vanLamps, tail: { w: 0.014, bar: [[0.96, 1.40], [1.07, 1.40]], bar2: [[0.96, 1.33], [1.07, 1.33]], bar3: [[0.96, 0.94], [1.07, 0.94]], turn: [[0.96, 1.22], [1.07, 1.22]], rev: [[0.96, 1.08], [1.07, 1.08]] } },
  plates: { front: 0.60, rear: 0.70, off: 0.004 }, handles: [[0.66, 1.17, 'clad'], [0.30, 1.17, 'clad']], mirror: [1.62, 1.46, 1.35, 'clad'], wheel: { rim: 0.215, kind: 'steel', m: 'steel' }, seat: [0.48, 1.02, 0.95], dash: 1.72, dashY: 1.36, bench: null, backZ: 0.45, belt: 1.40, floor: 0.62, wipers: true, wipeY: 1.44, wipersAt: [[-0.70, 0.0], [0.10, 0.74]], trimM: 'vinyl', mirrorIn: false,
  more(b, H, B, near) { if (near) { A(B, 1.80, 0.95, 0.03, 0.01, 'partition', 0, 0.94, 0.36, 0); A(B, 1.60, 0.88, 0.03, 0.01, 'partition', 0, 1.85, 0.36, 0); } }
});
KINDS.van = van;

// ------------------------------------------------------------------ the ambulance: the van's cab with a square body
const med = shape(Object.assign({}, vanShape, { tail: [[0, -0.42], [3, -0.42]], cabin: Object.assign({}, vanShape.cabin, { rear: [[1.0, -0.42], [2.7, -0.43]], rearK: 0.02, midZ: 0.9 }) }));
KINDS.ambulance = Object.assign({}, van, med, {
  name: 'Lodeway Medic', color: '#eceeee', any: false, plateM: 'platecity', back: 0.42, midZ: 0.9, H: 2.86, W: 2.30, wb: 3.70, tail: 1.45, arch: 0.418, arches: [1.85], track: 1.76, twin: true, cell: 1, plan: null,
  draw(b) { vanGlass(b); vanFace(b, 'paint'); skirt(b, 0.385); patch(b, 'side', [[2.18, 0.93], [2.05, 1.13], [-3, 1.13], [-3, 0.93]], 'redpaint'); patch(b, 'side', [[2.22, 0.87], [2.20, 0.905], [-3, 0.905], [-3, 0.87]], 'hiviz'); },
  lamps: { head: vanLamps }, plates: { front: 0.60, at: [0, 0.78, -3.325] }, handles: [[0.66, 1.17, 'clad']], more() {},
  boxes(b, H, B, near) {
    const sp = this, z0 = -3.26, z1 = 0.40, zc = (z0 + z1) / 2, x = 1.14; A(B, x * 2, 2.10, z1 - z0, 0.07, 'white', 0, 1.80, zc, near); rails(H, B, z0, z1, 0.55, near); A(H, 0.10, 0.36, 1.05, 0.02, 'white', x - 0.05, 0.60, -0.42, 0); A(H, 0.10, 0.36, 0.80, 0.02, 'white', x - 0.05, 0.60, -2.86, 0);
    band(B, x + 0.002, 1.03, z0 + 0.07, z1 - 0.07, 0.20, 'redpaint'); band(B, x + 0.002, 0.887, z0 + 0.07, z1 - 0.07, 0.035, 'hiviz'); inner(H, sp, -1.85, near); flaps(H, sp, -2.32); A(B, 1.95, 0.10, 0.28, 0.02, 'ribbed', 0, 0.50, z0 - 0.10, near); beacons(H, 2.72, z1 + 0.012, 4, 0.18); beacons(H, 2.72, z0 - 0.012, 4, 0.18);
    H.w = 0; for (const z of [z0 + 0.25, z1 - 0.25]) for (const s of [1, -1]) A(B, 0.03, 0.09, 0.20, 0.01, z > -1 ? 'sirenred' : 'sirenblue', s * (x + 0.008), 2.70, z, 0); tails(H, z0 - 0.004, [['tailred', 0.98, 1.02, 0.14, 0.13], ['brake', 0.98, 1.19, 0.14, 0.13], ['indL', 0.98, 1.36, 0.14, 0.13], ['reverse', 0.98, 0.85, 0.14, 0.13]], near);
    if (!near) return; for (const s of [1, -1]) { A(B, 0.02, 0.50, 0.62, 0.03, 'gloss', s * (x + 0.001), 2.18, -0.35, 1); A(B, 0.024, 0.45, 0.57, 0.03, 'farglass', s * (x + 0.001), 2.18, -0.35, 1); for (const [z, y, w, h] of [[-0.35, 1.72, 0.86, 1.72], [-1.30, 2.10, 0.8, 0.75], [-2.55, 1.85, 1.1, 1.45]]) for (const e of [[-w / 2, 0, 0.008, h], [w / 2, 0, 0.008, h], [0, h / 2, w, 0.008], [0, -h / 2, w, 0.008]]) A(B, 0.004, e[3], e[2], 0.001, 'hole', s * (x + 0.0015), y + e[1], z + e[0], 0); for (const z of [-0.68, -2.10]) A(B, 0.03, 0.10, 0.05, 0.01, 'chrome', s * (x + 0.012), 1.50, z, 1); }
    say(B, 'AMBULANCE', x + 0.004, 2.615, -1.62, 0.235, 0.17, 0.038, 'redpaint'); say(B, 'CITY MEDICAL', x + 0.004, 1.46, -1.45, 0.092, 0.11, 0.019, 'navy'); say(B, 'M 41', x + 0.004, 0.62, -0.42, 0.10, 0.13, 0.022, 'navy'); say(B, 'AMBULANCE', 0, 2.50, z0 - 0.004, 0.17, 0.17, 0.034, 'redpaint');
    for (const s of [1, -1]) { A(B, 0.70, 0.46, 0.02, 0.03, 'farglass', s * 0.42, 1.98, z0 - 0.002, 1); A(B, 0.05, 0.22, 0.03, 0.01, 'chrome', s * 0.10, 1.45, z0 - 0.02, 1); for (let i = 0; i < 5; i++) A(B, 0.70, 0.05, 0.004, 0.001, i % 2 ? 'hiviz' : 'redpaint', s * 0.42, 1.12 + i * 0.05, z0 - 0.002, 0); } A(B, 0.008, 1.9, 0.004, 0.001, 'hole', 0, 1.72, z0 - 0.001, 0);
  }
});

// ------------------------------------------------------------------ the box truck: Drayman Hauler
const hz = { w: 1.05, H: 2.27, zn: 3.06, back: 1.36, belt: 1.32, lean: 0.36, za: 2.72, zb: 1.58, df: 2.60, sill: 0.60 };
KINDS.boxtruck = Object.assign({ name: 'Drayman Hauler', color: '#e8e8e4', W: 2.44, H: 3.34, wb: 3.95, nose: 1.085, tail: 2.10, R: 0.405, wide: 0.225, arch: 0.480, arches: [1.975], track: 2.02, flare: 0.014, midZ: 2.2, yf: 0.9, yr: 0.9, back: 1.36, twin: true, k: { ws: 0.07, bl: 0.03, roof: 0.11, f: 0.05, r: 0.02 } }, cabover(hz), {
  draw(b) {
    cabGlass(b, hz); patch(b, 'front', [[-1, 0], [-1, 0.70], [0.98, 0.70, 0.04], [2, 0.72], [2, 0]], 'clad', 0.012, 'clad'); mouth(b, [[-1, 0.92], [0.66, 0.92, 0.04], [0.72, 1.12, 0.04], [-1, 1.13]], { bars: [[0.965, 0.022, 0.006], [1.015, 0.022, 0.006], [1.065, 0.022, 0.006]], m: 'clad', deep: 0.05 }); mouth(b, [[-1, 0.52], [0.62, 0.52, 0.03], [0.66, 0.64, 0.03], [-1, 0.64]], { bars: [[0.565, 0.02]], m: 'clad', wall: 'clad' });
    lamp(b, [[0.72, 0.745, 0.03], [0.72, 0.885, 0.03], [1.02, 0.905, 0.04], [1.16, 0.90, 0.03], [1.15, 0.77, 0.04], [1.0, 0.735, 0.04]]);
  },
  lamps: { head: { round: [[0.81, 0.815, 0.052]], refl: [[0.90, 0.815], [0.98, 0.818]], turn: [[1.03, 0.80], [1.12, 0.83]] } }, plates: { front: 0.60, at: [0.62, 0.62, -4.085] }, handles: [[1.68, 1.25, 'clad']], mirror: [2.62, 1.55, 1.5, 'clad'], wheel: { rim: 0.262, kind: 'truck', m: 'white' }, seat: [0.52, 1.18, 1.92], dash: 2.52, dashY: 1.30, bench: null, backZ: 1.46, belt: 1.36, floor: 0.80, wipers: true, wipeY: 1.40, wipersAt: [[-0.72, 0.0], [0.10, 0.76]], trimM: 'vinyl', mirrorIn: false,
  boxes(b, H, B, near) {
    const sp = this, z0 = -4.06, z1 = 1.22, zc = (z0 + z1) / 2, x = 1.22, y0 = 0.96, y1 = 3.34, L = z1 - z0; rails(H, B, z0 + 0.05, 1.6, 0.78, near); A(B, x * 2 - 0.02, y1 - y0 - 0.06, L - 0.03, 0.01, 'boxwhite', 0, (y0 + y1) / 2, zc, 0);
    for (const s of [1, -1]) { A(B, 0.06, 0.09, L, 0.018, 'satin', s * (x - 0.025), y1 - 0.045, zc, 0); A(B, 0.06, 0.10, L, 0.012, 'satin', s * (x - 0.025), y0 + 0.05, zc, 0); for (const z of [z0 + 0.03, z1 - 0.03]) A(B, 0.07, y1 - y0, 0.07, 0.02, 'satin', s * (x - 0.03), (y0 + y1) / 2, z, 0); } for (const z of [z0 + 0.03, z1 - 0.03]) A(B, x * 2, 0.10, 0.07, 0.02, 'satin', 0, y1 - 0.05, z, 0);
    A(B, 1.7, 0.42, 0.62, 0.10, 'white', 0, 2.86, z1 + 0.28, near); inner(H, sp, -1.975, near); flaps(H, sp, -2.50); A(B, 2.36, 0.12, 0.10, 0.02, 'clad', 0, 0.60, z0 + 0.02, 0); for (const s of [1, -1]) A(B, 0.08, 0.40, 0.08, 0.01, 'clad', s * 0.75, 0.80, z0 + 0.05, 0); A(H, 0.42, 0.40, 0.95, 0.05, 'steel', 0.86, 0.70, 0.60, near);
    tails(H, z0 - 0.005, [['tailred', 1.07, 0.815, 0.15, 0.10], ['brake', 0.90, 0.815, 0.15, 0.10], ['indL', 0.74, 0.815, 0.13, 0.10]], near); for (const s of [1, -1]) { A(B, 0.02, 0.05, 0.10, 0.006, 'side', s * (x + 0.002), y0 + 0.05, z1 - 0.2, 0); A(B, 0.02, 0.05, 0.10, 0.006, 'tailred', s * (x + 0.002), y0 + 0.05, z0 + 0.2, 0); }
    // a roll-up door behind, and who it belongs to
    const n = near ? 9 : 1; for (let i = 0; i < n; i++) A(B, 2.18, (y1 - y0 - 0.30) / n - 0.012, 0.03, 0.006, 'boxwhite', 0, y0 + 0.14 + (y1 - y0 - 0.30) * (i + 0.5) / n, z0 - 0.012, 0); if (!near) return; for (let i = 1; i < 9; i++) for (const s of [1, -1]) A(B, 0.004, y1 - y0 - 0.2, 0.02, 0.001, 'satin', s * (x - 0.009), (y0 + y1) / 2, z0 + L * i / 9, 0);
    A(B, 0.16, 0.06, 0.05, 0.01, 'steel', 0, y0 + 0.20, z0 - 0.04, 1); for (let i = -1; i < 2; i++) A(B, 0.12, 0.05, 0.03, 0.01, 'tailred', i * 0.22, y1 - 0.05, z0 - 0.02, 1); say(B, 'HOLLOWAY MOVERS', x + 0.006, 2.45, zc, 0.27, 0.34, 0.062, 'cityblue'); say(B, 'MOVING THE CITY SINCE 1931', x + 0.006, 2.02, zc, 0.105, 0.13, 0.020, 'redpaint'); band(B, x + 0.003, 1.42, z0 + 0.09, z1 - 0.09, 0.20, 'cityblue'); say(B, 'HAULER 24', 0, 2.62, z0 - 0.032, 0.13, 0.16, 0.026, 'cityblue');
  }
});

// ------------------------------------------------------------------ the food truck: a stepped van with a kitchen in it
KINDS.foodtruck = Object.assign({ name: 'Drayman Stepside', color: '#d95f1e', W: 2.28, H: 3.00, wb: 4.05, nose: 0.98, tail: 1.75, R: 0.385, wide: 0.225, arch: 0.450, track: 1.88, twin: true, flare: 0.008, midZ: 1.8, yf: 0.9, yr: 1.0, cell: 1.2, k: { ws: 0.07, bl: 0.03, roof: 0.11, f: 0.06, r: 0.04 } }, shape({
  w: 1.12, noseK: 0.62, tailK: 0.12, crown: 0.03, crest: 0, plan: [[-3.9, 1.12], [2.0, 1.12], [2.6, 1.08], [3.1, 1.02]], side: [[0.42, 0.04], [0.50, 0.012, 0.02], [1.0, 0], [1.6, 0]],
  nose: [[0.36, 2.86], [0.45, 2.985, 0.02], [0.80, 3.005, 0.03], [1.22, 2.97, 0.03], [1.36, 2.86, 0.03], [1.5, 2.6]], tail: [[0.4, 3.70], [0.5, 3.775, 0.02], [1.6, 3.775]], top: [[-3.9, 1.6], [2.2, 1.6], [2.65, 1.50], [3.0, 1.36]], bottom: [[-3.9, 0.46], [3.0, 0.40]],
  cabin: { side: [[1.4, 1.12], [2.72, 1.105, 0.05], [2.98, 0.99]], z: [-3.9, 2.9], narrow: 0.01, front: [[1.40, 2.72], [2.55, 2.42, 0.04], [3.0, 2.12]], frontK: 0.45, rear: [[1.2, 3.775], [2.9, 3.765, 0.04]], rearK: 0.08, roof: [[-3.9, 2.98], [1.8, 3.0], [2.4, 2.95]], crown: 0.022, y0: 1.3, midZ: 0 }
}), {
  draw(b) {
    flank(b, { P: [[2.46, 1.62, 0.04], [2.24, 2.42, 0.08], [1.50, 2.44, 0.05], [1.50, 1.62, 0.05]], at: [], belt: 1.6, sill: 0.50, doors: [] }); b.seam(b.side(O([[2.52, 0.80, 0.05], [2.42, 2.62, 0.05], [1.42, 2.62, 0.05], [1.42, 0.55, 0.05], [1.50, 0.55]], 0.03)));
    glass(b, [[-0.9, 1.60], [0.96, 1.60, 0.06], [0.90, 2.44, 0.08], [-0.9, 2.46]], 1); patch(b, 'front', [[-1, 0.40], [-1, 0.68], [2, 0.68], [2, 0.40]], 'chrome', 0.03, 'chrome', 0.03); mouth(b, [[-1, 0.80], [0.46, 0.80, 0.03], [0.46, 1.20, 0.04], [-1, 1.20]], { frame: 'chrome', bars: [0.86, 0.92, 0.98, 1.04, 1.10, 1.16].map(y => [y, 0.022, 0.006]), m: 'chrome', deep: 0.05 }); lamp(b, [[0.58, 0.86, 0.04], [0.58, 1.10, 0.04], [0.92, 1.10, 0.04], [0.92, 0.86, 0.04]], { push: 0.05 });
    // the hatch they serve from, on the pavement side (both sides in this mirror world), and the back door
    patch(b, 'side', [[0.86, 1.42, 0.02], [0.86, 2.40, 0.02], [-1.90, 2.40, 0.02], [-1.90, 1.42, 0.02]], 'satin', 0.004); patch(b, 'side', [[0.82, 1.46], [0.82, 2.36], [-1.86, 2.36], [-1.86, 1.46]], 'hole', -0.34, 'trim', 0.01); patch(b, 'side', [[9, 1.18], [9, 1.30], [-9, 1.30], [-9, 1.18]], 'cream'); patch(b, 'side', [[9, 0.44], [9, 0.62], [-9, 0.62], [-9, 0.44]], 'clad'); patch(b, 'front', [[-1, 1.27], [-1, 1.34], [2, 1.34], [2, 1.27]], 'cream');
    b.seam(b.rear(O([[-1, 0.70], [0.50, 0.70], [0.50, 2.55], [-1, 2.55]], 0.03))); patch(b, 'rear', [[-1, 1.75], [0.36, 1.75, 0.04], [0.36, 2.35, 0.04], [-1, 2.35]], 'farglass', -0.01, 'gloss'); patch(b, 'rear', [[-1, 0], [-1, 0.62], [2, 0.62], [2, 0]], 'clad', 0.04); lamp(b, [[0.90, 0.80, 0.02], [0.90, 1.12, 0.02], [1.04, 1.12, 0.02], [1.04, 0.80, 0.02]], { tail: true });
  },
  lamps: { head: { round: [[0.71, 0.98, 0.078]], turn: [[0.84, 1.03], [0.84, 0.93]] }, tail: { w: 0.018, bar: [[0.93, 1.06], [1.01, 1.06]], bar2: [[0.93, 0.98], [1.01, 0.98]], turn: [[0.93, 0.91], [1.01, 0.91]], rev: [[0.93, 0.85], [1.01, 0.85]] } },
  plates: { front: 0.54, rear: 0.54, off: 0.044 }, handles: [[1.58, 1.42, 'chrome']], mirror: [2.34, 1.78, 1.6, 'gloss'], wheel: { rim: 0.245, kind: 'truck', m: 'chrome' }, seat: [0.55, 1.30, 1.85], dash: 2.38, dashY: 1.50, bench: null, backZ: 1.3, belt: 1.62, floor: 0.90, wipers: true, wipeY: 1.62, wipersAt: [[-0.8, 0.0], [0.10, 0.82]], trimM: 'vinyl', mirrorIn: false,
  marks: [{ text: 'EL SOL TACOS', at: [-0.52, 2.62], cw: 0.215, ch: 0.24, b: 0.050, m: 'cream' }, { text: 'AL PASTOR - CARNITAS - POLLO', at: [-0.52, 0.92], cw: 0.108, ch: 0.13, b: 0.020, m: 'cream' }],
  boxes(b, H, B, near) {
    const n = near ? 9 : 3; for (const s of [1, -1]) for (let i = 0; i < n; i++) { const w = 2.80 / n; A(B, 0.86, 0.025, w, 0.004, i % 2 ? 'cream' : 'redpaint', s * 1.53, 2.36, -0.52 - 1.40 + w * (i + 0.5), 0, 0, 0); }
    for (const s of [1, -1]) A(B, 0.34, 0.035, 2.70, 0.008, 'satin', s * 1.27, 1.435, -0.52, near); A(B, 0.70, 0.30, 0.70, 0.04, 'satin', 0.2, 3.12, -1.7, near); A(B, 0.30, 0.42, 0.30, 0.04, 'steel', -0.4, 3.16, -0.4, near); A(B, 0.9, 0.24, 0.7, 0.05, 'boxwhite', 0, 3.08, 0.8, near); inner(H, this, -2.025, near);
    if (!near) return; for (const s of [1, -1]) { H.tube([[1.13, 1.95, 0.80], [1.90, 2.345, 0.80]], 0.011, 6, 'satin'); H.tube([[1.13, 1.95, -1.84], [1.90, 2.345, -1.84]], 0.011, 6, 'satin'); break; } for (const s of [1, -1]) { A(B, 0.02, 0.60, 0.42, 0.01, 'poster', s * 1.128, 1.98, 1.10, 1); for (let i = 0; i < 7; i++) A(B, 0.004, 0.018, 0.30 - (i % 3) * 0.05, 0.001, i ? 'ink' : 'redpaint', s * 1.140, 2.21 - i * 0.07, 1.10, 0); for (let i = 0; i < 5; i++) A(B, 0.12, 0.17, 0.09, 0.03, ['redpaint', 'yellow', 'green', 'cream', 'redpaint'][i], s * 0.98, 1.55, 0.45 - i * 0.13, 1); A(B, 0.20, 0.32, 0.9, 0.03, 'satin', s * 0.86, 1.62, -1.2, 1); }
  }
});

// ------------------------------------------------------------------ the city bus: Metro Crosstown
KINDS.bus = Object.assign({ name: 'City Bus', loose: 2.5, trim: 'cityblue', line: 'yellow', color: '#e9ebec', plateM: 'platecity', W: 2.59, H: 3.05, wb: 6.20, nose: 2.55, tail: 3.40, R: 0.48, wide: 0.28, arch: 0.555, track: 2.24, twin: true, flare: 0.004, midZ: 2, yf: 1.0, yr: 1.0, cell: 1.55, tris: [26000, 8000, 2200, 420], k: { ws: 0.06, bl: 0.03, roof: 0.13, f: 0.07, r: 0.05 } }, shape({
  w: 1.275, noseK: 0.55, tailK: 0.22, crown: 0.02, crest: 0, plan: [[-7, 1.275], [5.0, 1.275], [5.7, 1.24]], side: [[0.27, 0.04], [0.34, 0.012, 0.02], [1.0, 0], [1.6, 0]], nose: [[0.24, 5.48], [0.33, 5.62, 0.02], [0.70, 5.65, 0.04], [1.00, 5.625], [1.6, 5.40]], tail: [[0.3, 6.38], [0.4, 6.48, 0.02], [1.6, 6.50]],
  top: [[-7, 1.14], [6, 1.10]], bottom: [[-7, 0.42], [-5, 0.33], [5, 0.31], [5.7, 0.34]],
  cabin: { side: [[0.9, 1.275], [1.2, 1.275], [2.72, 1.245, 0.05], [3.04, 1.10]], z: [-7, 5.8], narrow: 0.004, front: [[0.80, 5.645], [1.10, 5.62, 0.03], [2.60, 5.42, 0.05], [3.1, 5.12]], frontK: 0.50, rear: [[1.2, 6.50], [2.8, 6.46, 0.05], [3.1, 6.2]], rearK: 0.16, roof: [[-7, 3.04], [5, 3.05], [5.7, 3.02]], crown: 0.022, y0: 0.92, midZ: 0 }
}), {
  draw(b) {
    // two doors on the kerb side; in this mirrored body each side has them, darkened, and the glass runs on between
    flank(b, { P: [[5.18, 1.24, 0.05], [5.10, 2.44, 0.06], [-5.70, 2.44, 0.06], [-5.70, 1.24, 0.06]], at: [4.22, 2.75, 1.30, -0.15, -1.55, -2.95, -4.35], dark: 0, sill: 0.35, doors: [] });
    for (const [z0, z1] of [[5.20, 4.24], [-0.17, -1.53]]) { patch(b, 'side', [[z0, 0.40, 0.03], [z0, 2.46, 0.04], [z1, 2.46, 0.04], [z1, 0.40, 0.03]], 'gloss', -0.006, null, 0.01); const m = (z0 + z1) / 2; for (const [p, q] of [[z0 - 0.05, m + 0.035], [m - 0.035, z1 + 0.05]]) patch(b, 'side', [[p, 0.50, 0.03], [p, 2.38, 0.04], [q, 2.38, 0.04], [q, 0.50, 0.03]], 'privacy', -0.016, 'rubber', 0.01); }
    glass(b, [[-0.9, 1.16], [1.13, 1.16, 0.09], [1.10, 2.42, 0.12], [-0.9, 2.44]], 1, null, 0.045); b.region({ v: b.screen(O([[-0.9, 2.50], [0.98, 2.50, 0.05], [0.95, 2.80, 0.06], [-0.9, 2.80]], 0.03), 1), m: 'gloss', push: -0.006 });
    patch(b, 'side', [[9, 0], [9, 0.62], [-9, 0.62], [-9, 0]], b.sp.trim); patch(b, 'side', [[9, 0.64], [9, 0.70], [-9, 0.70], [-9, 0.64]], b.sp.line); patch(b, 'front', [[-1, 0], [-1, 0.62], [3, 0.62], [3, 0]], b.sp.trim); patch(b, 'front', [[-1, 0.64], [-1, 0.70], [3, 0.70], [3, 0.64]], b.sp.line); patch(b, 'rear', [[-1, 0], [-1, 0.62], [3, 0.62], [3, 0]], b.sp.trim);
    lamp(b, [[0.84, 0.72, 0.03], [0.84, 0.92, 0.04], [1.18, 0.96, 0.05], [1.44, 0.94, 0.04], [1.42, 0.76, 0.05], [1.2, 0.72, 0.04]]); mouth(b, [[-1, 0.38], [0.86, 0.38, 0.03], [0.86, 0.50, 0.03], [-1, 0.50]], { bars: [[0.415, 0.014], [0.450, 0.014]], m: 'clad', wall: 'clad' });
    mouth(b, [[-1, 0.86], [0.78, 0.86, 0.03], [0.78, 1.46, 0.03], [-1, 1.46]], { view: 'rear', bars: [0.90, 0.98, 1.06, 1.14, 1.22, 1.30, 1.38].map(y => [y, 0.045, 0.004]), m: 'clad', deep: 0.03, wall: 'clad' }); lamp(b, [[1.00, 0.80, 0.03], [1.00, 1.62, 0.03], [1.17, 1.62, 0.03], [1.17, 0.80, 0.03]], { tail: true }); patch(b, 'rear', [[-1, 2.42], [0.70, 2.42, 0.03], [0.70, 2.70, 0.03], [-1, 2.70]], 'gloss', -0.006);
    patch(b, 'side', [[4.05, 2.52], [4.05, 2.74], [2.55, 2.74], [2.55, 2.52]], 'gloss', -0.004); for (const z of [-4.55, -5.35]) patch(b, 'side', [[z + 0.33, 0.78, 0.02], [z + 0.33, 1.10, 0.02], [z - 0.33, 1.10, 0.02], [z - 0.33, 0.78, 0.02]], 'clad', -0.008); b.seam(b.side(O([[-4.10, 0.36], [-4.10, 1.18], [-6.1, 1.18], [-6.1, 0.36]], 0.03)));
  },
  lamps: { head: { round: [[0.95, 0.825, 0.058], [1.12, 0.835, 0.058]], turn: [[1.26, 0.80], [1.38, 0.85]] }, tail: { w: 0.026, bar: [[1.04, 1.54], [1.13, 1.54]], bar2: [[1.04, 1.42], [1.13, 1.42]], turn: [[1.04, 1.24], [1.13, 1.24]], rev: [[1.04, 1.04], [1.13, 1.04]], bar3: [[1.04, 0.88], [1.13, 0.88]] } },
  plates: { front: 0.56, rear: 0.72, off: 0.004 }, mirror: [5.22, 1.95, 1.6, 'gloss'], wheel: { rim: 0.285, kind: 'truck', m: 'steel' }, seat: [0.72, 1.05, 4.62], dash: 5.12, dashY: 1.16, bench: null, backZ: -5.6, belt: 1.24, floor: 0.42, wipers: true, wipeY: 1.20, wipersAt: [[-1.0, -0.05], [0.05, 1.0]], trimM: 'vinyl', mirrorIn: false,
  marks: [{ text: '23 CROSSTOWN', on: 'nose', at: [0, 2.655], cw: 0.128, ch: 0.17, b: 0.026, m: 'dest' }, { text: '23 CROSSTOWN', at: [3.30, 2.63], cw: 0.108, ch: 0.13, b: 0.018, m: 'dest' }, { text: '23', on: 'tail', at: [0, 2.56], cw: 0.16, ch: 0.19, b: 0.028, m: 'dest' }, { text: 'CITY TRANSIT', at: [-3.4, 2.64], cw: 0.17, ch: 0.19, b: 0.034, m: 'cityblue' }, { text: '6158', on: 'tail', at: [-0.88, 1.78], cw: 0.085, ch: 0.11, b: 0.018, m: 'cityblue' }, { text: '6158', on: 'nose', at: [-0.60, 0.98], cw: 0.085, ch: 0.11, b: 0.018, m: 'cityblue' }],
  boxes(b, H, B, near) { A(B, 1.7, 0.24, 2.9, 0.08, 'white', 0, 3.12, -3.9, near); A(B, 1.6, 0.20, 1.9, 0.08, 'white', 0, 3.11, 1.8, near); inner(H, this, -3.10, near);
    // an advert along the side
    for (const s of [1, -1]) { const z = 1.15, y = 0.965; A(B, 0.012, 0.50, 2.35, 0.004, 'satin', s * 1.283, y, z, 0); A(B, 0.014, 0.45, 2.30, 0.002, 'redpaint', s * 1.284, y, z, 0); } say(B, 'THE LONG WEEKEND', 1.2935, 1.02, 1.15, 0.128, 0.17, 0.028, 'cream'); if (near) { say(B, 'ON STAGE NOW - EDISON HALL', 1.2935, 0.82, 1.15, 0.068, 0.075, 0.012, 'cream'); } },
  more(b, H, B, near) { const n0 = B.t.length, h0 = H.t.length; for (let i = 0; i < 12; i++) { const z = 3.2 - i * 0.74; if (z < 0 && z > -1.6) continue; A(H, 0.86, 0.07, 0.40, 0.03, 'navy', 0.72, 0.92 + (z < -2.2 ? 0.30 : 0), z, 0); A(H, 0.86, 0.60, 0.06, 0.03, 'navy', 0.72, 1.25 + (z < -2.2 ? 0.30 : 0), z - 0.22, 0, 0, -0.12); if (near && i % 2) H.tube([[0.30, 0.45, z], [0.30, 2.5, z]], 0.016, 6, 'yellow'); } if (near) H.tube([[0.36, 2.40, 3.6], [0.36, 2.40, -5.4]], 0.016, 6, 'satin'); for (const t of B.t.slice(n0).concat(H.t.slice(h0))) t.inner = 1; }
});

// ------------------------------------------------------------------ the rubbish truck: Drayman Packer
const gz = { w: 1.20, H: 2.72, zn: 3.95, back: 2.10, belt: 1.62, lean: 0.20, za: 3.68, zb: 2.34, df: 3.52, sill: 0.76 };
KINDS.garbage = Object.assign({ loose: 2.5, name: 'Drayman Packer', color: '#eceeea', plateM: 'platecity', W: 2.52, H: 3.35, wb: 5.20, nose: 1.35, tail: 2.45, R: 0.52, wide: 0.29, arch: 0.60, arches: [2.60], axles: [2.60, -1.95, -3.28], track: 2.14, twin: true, flare: 0.010, midZ: 3.2, yf: 1.1, yr: 1.1, back: 2.10, cell: 1.1, k: { ws: 0.06, bl: 0.03, roof: 0.09, f: 0.06, r: 0.02 } }, cabover(Object.assign({ y0: 0.58 }, gz)), {
  draw(b) {
    cabGlass(b, gz); patch(b, 'front', [[-1, 0], [-1, 0.86], [2, 0.86], [2, 0]], 'clad', 0.03, 'clad'); mouth(b, [[-1, 1.02], [0.72, 1.02, 0.03], [0.72, 1.44, 0.03], [-1, 1.44]], { frame: 'clad', bars: [1.08, 1.15, 1.22, 1.29, 1.36].map(y => [y, 0.03, 0.006]), m: 'clad' }); lamp(b, [[0.80, 0.64, 0.02], [0.80, 0.80, 0.02], [1.18, 0.80, 0.02], [1.18, 0.64, 0.02]], { push: 0.05 });
    patch(b, 'side', [[9, 0.92], [9, 1.10], [-9, 1.10], [-9, 0.92]], 'green'); patch(b, 'front', [[-1, 0.92], [-1, 0.98], [3, 0.98], [3, 0.92]], 'green');
  },
  lamps: { head: { round: [[0.90, 0.72, 0.055], [1.05, 0.72, 0.055]] } }, plates: { front: 0.74, at: [0.75, 0.72, -5.045] }, handles: [[2.48, 1.50, 'clad']], mirror: [3.55, 1.95, 1.7, 'clad'], wheel: { rim: 0.285, kind: 'truck', m: 'white' }, seat: [0.62, 1.50, 2.70], dash: 3.36, dashY: 1.62, bench: null, backZ: 2.2, belt: 1.66, floor: 1.05, wipers: true, wipeY: 1.68, wipersAt: [[-0.95, -0.05], [0.05, 0.95]], trimM: 'vinyl', mirrorIn: false,
  boxes(b, H, B, near) {
    const sp = this, x = 1.25, z1 = 1.85, z0 = -3.55, y0 = 1.10, y1 = 3.30; rails(H, B, -4.6, 2.3, 0.88, near); A(B, x * 2 - 0.08, y1 - y0, z1 - z0, 0.12, 'white', 0, (y0 + y1) / 2, (z0 + z1) / 2, near);
    for (let i = 0; i < 8; i++) { const z = z1 - 0.18 - i * (z1 - z0 - 0.36) / 7; for (const s of [1, -1]) A(B, 0.05, y1 - y0 - 0.16, 0.10, 0.02, 'white', s * (x - 0.03), (y0 + y1) / 2, z, 0); A(B, x * 2 - 0.3, 0.05, 0.10, 0.02, 'white', 0, y1 + 0.005, z, 0); }
    // the hopper behind: a deep mouth with a blade in it
    const P = [[y1 - 0.05, z0 + 0.05], [y1 - 0.12, z0 - 0.75], [2.35, -5.02], [1.55, -5.02], [0.72, -4.72], [0.72, z0 + 0.05]]; for (const s of [1, -1]) B.slab(s > 0 ? P.map(p => [p[1], p[0]]).reverse() : P.map(p => [-p[1], p[0]]), 0.10, 'white', s > 0 ? p => [x + p[2], p[1], p[0]] : p => [-x - p[2], p[1], -p[0]]);
    B.group(); const q = (y, z) => [[-x + 0.09, y, z], [x - 0.09, y, z]], F = (a, b2, m) => { B.group(); const [p0, p1] = q(...a), [r0, r1] = q(...b2); B.quad(p1, p0, r0, r1, m); }; F([y1 - 0.12, z0 - 0.72], [2.36, -4.98], 'white'); F([y1 - 0.05, z0 + 0.03], [y1 - 0.12, z0 - 0.72], 'white'); F([2.36, -4.98], [2.05, -4.30], 'hole'); F([2.05, -4.30], [1.05, -4.05], 'iron'); F([1.05, -4.05], [0.80, -4.75], 'iron'); F([0.80, -4.75], [1.12, -5.0], 'steel'); F([1.12, -5.0], [0.74, -4.74], 'white'); A(B, 2.3, 0.10, 0.10, 0.02, 'steel', 0, 1.14, -5.0, near); A(B, 2.2, 0.42, 0.08, 0.02, 'steel', 0, 1.80, -4.45, near, 0, -0.5);
    inner(H, sp, -1.95, near); inner(H, sp, -3.28, near); flaps(H, sp, -3.90); A(H, 0.40, 0.46, 1.3, 0.05, 'clad', 1.0, 0.78, 1.05, near); A(H, 0.10, 0.03, 0.5, 0.01, 'steel', 1.14, 0.62, -4.7, 0); for (const s of [1, -1]) { A(B, 0.004, 0.24, z1 - z0 - 0.3, 0.001, 'green', s * (x - 0.036), 1.45, (z0 + z1) / 2, 0); A(B, 0.05, 0.9, 0.05, 0.02, 'yellow', s * (x + 0.05), 1.75, -4.55, near); }
    tails(H, -4.985, [['tailred', 1.17, 2.18, 0.10, 0.12], ['indL', 1.17, 2.02, 0.10, 0.12], ['brake', 1.17, 1.72, 0.10, 0.12], ['reverse', 1.17, 1.86, 0.10, 0.09]], near); A(B, 0.30, 0.10, 0.16, 0.03, 'side', 0.6, y1 + 0.03, z0 - 0.1, near); A(B, 0.30, 0.10, 0.16, 0.03, 'side', -0.6, y1 + 0.03, z0 - 0.1, near);
    if (near) { say(B, 'CITY SANITATION', x + 0.002, 2.45, -0.85, 0.27, 0.32, 0.060, 'green'); say(B, '25-408', x + 0.002, 1.95, -0.85, 0.15, 0.18, 0.032, 'green'); H.tube([[1.0, 1.0, 1.9], [1.0, 2.7, 1.93], [1.0, 3.1, 1.9]], 0.055, 12, 'satin'); }
  }
});

// ------------------------------------------------------------------ the fire engine: Marlow Pumper
const fz = { w: 1.22, H: 2.88, zn: 4.55, back: 1.18, belt: 1.60, lean: 0.14, za: 4.26, zb: 2.95, df: 4.02, sill: 0.62 };
KINDS.fire = Object.assign({ loose: 1.6, name: 'Marlow Pumper', color: '#a81518', plateM: 'platecity', W: 2.52, H: 3.10, wb: 5.00, nose: 2.05, tail: 2.55, R: 0.53, wide: 0.31, arch: 0.62, arches: [2.50], track: 2.10, twin: true, flare: 0.010, midZ: 3.6, yf: 1.1, yr: 1.1, back: 1.18, cell: 1.25, k: { ws: 0.05, bl: 0.03, roof: 0.08, f: 0.06, r: 0.02 } }, cabover(Object.assign({ y0: 0.50, noseK: 0.28 }, fz)), {
  draw(b) {
    // the front pair of doors stands ahead of the wheel, the crew's behind it
    flank(b, { P: [[4.26, 1.68, 0.04], [4.17, 2.52, 0.06], [3.02, 2.53, 0.05], [3.02, 1.68, 0.05]], at: [], sill: 0.62, doors: [] }); flank(b, { P: [[2.00, 1.68, 0.05], [2.00, 2.53, 0.05], [1.30, 2.53, 0.05], [1.30, 1.68, 0.05]], at: [], sill: 0.62, doors: [] }); b.seam(b.side(O([[4.16, 0.62, 0.05], [4.16, 2.62, 0.06], [2.96, 2.62, 0.05], [2.96, 1.34, 0.1], [3.20, 0.62, 0.1]], 0.03))); b.seam(b.side(O([[2.06, 1.34, 0.1], [2.06, 2.62, 0.05], [1.24, 2.62, 0.05], [1.24, 0.62, 0.05], [1.80, 0.62, 0.1]], 0.03)));
    glass(b, [[-0.9, 1.62], [1.10, 1.62, 0.05], [1.06, 2.60, 0.07], [-0.9, 2.62]], 1); patch(b, 'side', [[9, 2.64], [9, 9], [-9, 9], [-9, 2.64]], 'white'); patch(b, 'front', [[-1, 0], [-1, 0.86], [2, 0.86], [2, 0]], 'chrome', 0.10, 'chrome', 0.04); mouth(b, [[-1, 0.98], [0.62, 0.98, 0.04], [0.62, 1.42, 0.04], [-1, 1.42]], { frame: 'chrome', edge: 0.03, up: [0.06, 0.16, 0.26, 0.36, 0.46, 0.56].map(u => [u, 0.022, 0.008]), m: 'chrome' });
    lamp(b, [[0.72, 1.00, 0.03], [0.72, 1.18, 0.03], [1.14, 1.18, 0.03], [1.14, 1.00, 0.03]], { push: 0.04 }); patch(b, 'side', [[9, 1.10], [9, 1.24], [-9, 1.24], [-9, 1.10]], 'white'); patch(b, 'side', [[9, 1.06], [9, 1.085], [-9, 1.085], [-9, 1.06]], 'yellow');
  },
  lamps: { head: { round: [[0.83, 1.09, 0.062], [1.01, 1.09, 0.062]] } }, plates: { front: null, at: [0.55, 0.72, -5.075] }, handles: [[3.10, 1.42, 'chrome'], [1.38, 1.42, 'chrome']], mirror: [4.08, 1.95, 1.7, 'chrome'], wheel: { rim: 0.29, kind: 'truck', m: 'chrome' }, seat: [0.66, 1.42, 3.35], dash: 3.98, dashY: 1.58, bench: 1.75, backZ: 1.25, belt: 1.66, floor: 0.95, shelf: false, wipers: true, wipeY: 1.66, wipersAt: [[-1.0, -0.05], [0.05, 1.0]], trimM: 'vinyl', mirrorIn: false, lightbar: { z: 3.75, w: 1.95, d: 0.34 },
  boxes(b, H, B, near) {
    const sp = this, x = 1.25, z1 = 1.06, z0 = -4.98, y0 = 0.62, y1 = 2.42, zw = -2.5; rails(H, B, z0, 1.4, 0.80, near); A(B, 2.0, y1 - 0.8, z1 - z0, 0.04, 'redpaint', 0, (0.9 + y1) / 2, (z0 + z1) / 2, 0);
    // the lockers along the side, their shutters, the pump's panel ahead of them
    const loc = (za, zb, ya, yb, m) => { A(H, 0.36, yb - ya, za - zb, 0.02, 'redpaint', x - 0.18, (ya + yb) / 2, (za + zb) / 2, near); const n = near ? Math.round((yb - ya) / 0.10) : 1; for (let i = 0; i < n; i++) A(H, 0.02, (yb - ya - 0.14) / n - 0.006, za - zb - 0.12, 0.004, m, x + 0.002, ya + 0.07 + (yb - ya - 0.14) * (i + 0.5) / n, (za + zb) / 2, 0); };
    loc(0.02, -1.72, y0, y1, 'ribbed'); loc(-1.74, -3.26, 1.30, y1, 'ribbed'); loc(-3.28, z0, y0, y1, 'ribbed'); A(H, 0.34, y1 - y0, 0.98, 0.02, 'satin', x - 0.20, (y0 + y1) / 2, 0.55, near);
    if (near) { for (let i = 0; i < 6; i++) H.turn([[0, 0.012], [0.050, 0.012], [0.058, 0.018], [0.060, 0]], 14, ['white', 'chrome', 'chrome'], place(x - 0.03, 2.10 - (i / 3 | 0) * 0.16, 0.85 - i % 3 * 0.17)); for (const [y, z, r] of [[1.25, 0.80, 0.085], [1.25, 0.36, 0.085], [0.92, 0.58, 0.11]]) H.turn([[0, 0.05], [r * 0.6, 0.05], [r, 0.03], [r, -0.05]], 14, ['chrome', 'chrome', 'steel'], place(x - 0.02, y, z)); for (let i = 0; i < 4; i++) A(H, 0.05, 0.035, 0.09, 0.01, ['redpaint', 'yellow', 'cityblue', 'white'][i], x - 0.01, 1.58, 0.88 - i * 0.2, 0); }
    // hose in its bed, ladders along one side, a rail
    A(B, 1.5, 0.12, 4.0, 0.04, 'cream', 0, y1 + 0.04, -2.7, near); for (let i = 0; i < (near ? 7 : 0); i++) A(B, 0.17, 0.05, 3.9, 0.02, i % 2 ? 'cream' : 'yellow', -0.66 + i * 0.22, y1 + 0.12, -2.7, 0); for (const y of [2.55, 2.80]) A(B, 0.05, 0.055, 4.6, 0.01, 'satin', 1.08, y, -2.4, near); if (near) for (let i = 0; i < 15; i++) A(B, 0.03, 0.25, 0.03, 0.006, 'satin', 1.08, 2.675, -0.25 - i * 0.31, 0); A(B, 0.05, 0.10, 4.6, 0.01, 'satin', -1.08, 2.50, -2.4, 0); A(B, 0.5, 0.55, 0.6, 0.06, 'satin', 0, 2.62, 0.5, near);
    A(B, 2.2, 1.7, 0.04, 0.01, 'dash', 0, 1.75, 1.27, 0); inner(H, sp, zw, near); H.turn([[0.66, 0], [0.66, -0.30]], near ? 28 : 12, 'clad', place(x - 0.01, 0.62, zw)); A(B, 2.44, 0.05, 0.42, 0.01, 'ribbed', 0, 0.56, z0 - 0.20, near); A(B, 2.42, 1.75, 0.02, 0.004, 'redpaint', 0, 1.50, z0 - 0.005, 0); const n = near ? 6 : 0; for (let i = 0; i < n; i++) for (const s of [1, -1]) { const u0 = 0.02 + i * 0.20, u1 = u0 + 0.16, Y = u => 1.0 + 0.65 * Math.min(1, u / 0.40), q = [[u0, 1.0], [u1, 1.0], [Math.max(0, u1 - 0.40), Y(u1)], [Math.max(0, u0 - 0.40), Y(u0)]].map(c => [s * c[0], c[1], z0 - 0.018]); B.group(); if (s > 0) B.quad(q[1], q[0], q[3], q[2], 'yellow'); else B.quad(q[0], q[1], q[2], q[3], 'yellow'); }
    tails(H, z0 - 0.012, [['tailred', 1.10, 1.95, 0.15, 0.13], ['indL', 1.10, 2.10, 0.15, 0.13], ['reverse', 1.10, 1.80, 0.15, 0.13]], near); beacons(H, 2.32, z0 - 0.012, 2, 0.20); for (const s of [1, -1]) for (const z of [-0.3, -4.5]) A(B, 0.03, 0.09, 0.22, 0.01, 'sirenred', s * (x + 0.004), 2.36, z, 0); band(B, x + 0.015, 1.17, z0, 0.02, 0.10, 'white');
    H.tube([[1.12, 0.62, 4.62], [1.12, 0.86, 4.80], [0, 0.88, 4.88]], 0.03, near ? 8 : 4, 'chrome'); A(B, 1.7, 0.22, 0.30, 0.03, 'chrome', 0, 0.68, 4.68, near); if (near) { say(B, 'ENGINE 54', 0, 2.06, z0 - 0.018, 0.17, 0.20, 0.036, 'white'); }
  },
  marks: [{ text: 'ENGINE 54', at: [3.58, 1.42], cw: 0.118, ch: 0.15, b: 0.026, m: 'cream' }, { text: 'CITY FIRE', at: [1.64, 1.44], cw: 0.075, ch: 0.10, b: 0.016, m: 'cream' }, { text: '54', on: 'nose', at: [0, 1.535], cw: 0.12, ch: 0.12, b: 0.022, m: 'cream' }]
});

// (for kinds/street.mjs, which builds on these)
export { A, say, band, tails, inner, flaps, rails, vanFace, vanGlass };
