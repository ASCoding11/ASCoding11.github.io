/*
 * Longspur: the guns as things you can see. Three kinds from the 1870s, each made here in code (no outside models and
 * no maker's own design): a single-action revolver, a lever-action repeater with a brass frame and a double-barrelled
 * shotgun with outside hammers. One geometry each, painted for the shared model material: blued steel, brass, walnut.
 *
 *   LS.arms.geo(kind)   'revolver' | 'rifle' | 'shot' -> a geometry (made once, shared; never dispose it)
 *   LS.arms.mat()       the material they all share
 *   LS.arms.DIM[kind]   { len: how far the muzzle is, fore: where the other hand holds, butt: how far back the stock ends }
 *
 * A gun's own space: the barrel along +z, y up, x to its left, and the hand on the trigger round the origin. The bore
 * of every gun is 0.05 above the origin, which is where guns.js takes the shot from.
 */
(function () {
'use strict';
const LS = window.LS, T = LS.T, MK = LS.MK, PI = Math.PI;
const arms = LS.arms = { DIM: { revolver: { len: 0.215, fore: 0, butt: 0 }, rifle: { len: 0.8, fore: 0.25, butt: 0.37 }, shot: { len: 0.74, fore: 0.22, butt: 0.37 } } };
const BLUE = '#474c55', GREY = '#6b6e74', BRASS = '#a8843c', WALNUT = '#40240f', DARK = '#0b0b0c';
const made = {};

// a flat piece cut from a side view: outline [[z, y], ...], how thick it is across the gun, and how far its edges are rounded
const side = (outline, thick, bevel, o) => MK.at(MK.slab(outline, thick, bevel || 0, o), 0, 0, 0, 0, -PI / 2, 0);
// something turned on a lathe, lying along the barrel: profile [[radius, z], ...]
const lathe = (prof, seg, y, x) => MK.at(MK.turn(prof, seg || 10), x || 0, y || 0, 0, PI / 2, 0, 0);
// Round the look of a piece: every corner takes the average direction of the faces that meet there, unless they meet
// more sharply than `deg`, so a stock reads as carved wood and the flats of a frame stay flat.
function soft(g, deg) {
  if (g.index) g = g.toNonIndexed(); const P = g.attributes.position.array, n = P.length / 9, F = new Float32Array(n * 3), cs = Math.cos((deg || 50) * PI / 180), at = new Map();
  for (let f = 0; f < n; f++) { const a = f * 9, ux = P[a + 3] - P[a], uy = P[a + 4] - P[a + 1], uz = P[a + 5] - P[a + 2], vx = P[a + 6] - P[a], vy = P[a + 7] - P[a + 1], vz = P[a + 8] - P[a + 2];
    let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; const l = Math.hypot(x, y, z) || 1; F[f * 3] = x / l; F[f * 3 + 1] = y / l; F[f * 3 + 2] = z / l;
    for (let k = 0; k < 3; k++) { const key = Math.round(P[a + k * 3] * 2e4) + ',' + Math.round(P[a + k * 3 + 1] * 2e4) + ',' + Math.round(P[a + k * 3 + 2] * 2e4); let L = at.get(key); if (!L) at.set(key, L = []); L.push(f, l); } }
  const N = new Float32Array(P.length);
  for (let f = 0; f < n; f++) for (let k = 0; k < 3; k++) { const a = f * 9 + k * 3, L = at.get(Math.round(P[a] * 2e4) + ',' + Math.round(P[a + 1] * 2e4) + ',' + Math.round(P[a + 2] * 2e4)); let x = 0, y = 0, z = 0;
    for (let i = 0; i < L.length; i += 2) { const h = L[i] * 3; if (F[h] * F[f * 3] + F[h + 1] * F[f * 3 + 1] + F[h + 2] * F[f * 3 + 2] >= cs) { x += F[h] * L[i + 1]; y += F[h + 1] * L[i + 1]; z += F[h + 2] * L[i + 1]; } }
    const l = Math.hypot(x, y, z) || 1; N[a] = x / l; N[a + 1] = y / l; N[a + 2] = z / l; }
  g.setAttribute('normal', new T.BufferAttribute(N, 3)); return g;
}
const steel = (g, c) => MK.paint(g, c || BLUE, { r: 0.38, m: 0.5 }), brass = (g) => MK.paint(g, BRASS, { r: 0.38, m: 0.72 });
// walnut with a little grain: streaks along the piece, darker where hands have not polished it
const wood = (g, along) => MK.paint(g, (x, y, z) => { const u = along ? z : y, s = Math.sin(u * 190 + x * 60 + Math.sin(y * 240 + z * 90) * 1.7) * 0.5 + 0.5; return MK.mix(WALNUT, '#22110a', 0.1 + 0.5 * s * s); }, { r: 0.5 });
// a barrel with a hole in its muzzle: from z0 to z1, r0 at the breech and r1 at the muzzle, bore b
const barrel = (z0, z1, r0, r1, b, y, x, seg) => steel(lathe([[r0, z0], [r1, z1 - 0.004], [r1 - 0.0008, z1], [b, z1], [b, z1 - 0.03]], seg || 10, y, x), (px, py, pz) => (pz > z1 - 0.0305 && Math.hypot(px - (x || 0), py - y) < b + 0.0004 ? DARK : BLUE));
// a stock from the side: the wrist at the action, the comb falling to the heel, the toe; `plate`: a steel plate on the butt
function stock(L, o) {
  o = o || {}; const hy = o.heel == null ? 0.02 : o.heel, ty = o.toe == null ? -0.1 : o.toe;
  L.push(wood(soft(side([[-0.066, 0.046], [-0.115, 0.041], [-0.17, 0.042], [-0.27, 0.031], [-0.368, hy], [-0.372, hy - 0.05], [-0.366, ty], [-0.3, ty + 0.026], [-0.215, -0.04], [-0.15, -0.012], [-0.105, -0.002], [-0.066, 0.008]], 0.038, 0.013, { steps: 3 }), 55), true));
  L.push(steel(soft(side(o.crescent ? [[-0.36, hy + 0.004], [-0.378, hy + 0.002], [-0.376, hy - 0.05], [-0.37, ty - 0.003], [-0.36, ty - 0.004], [-0.368, hy - 0.05]] : [[-0.366, hy + 0.002], [-0.375, hy], [-0.377, hy - 0.05], [-0.371, ty - 0.002], [-0.364, ty - 0.002], [-0.37, hy - 0.05]], 0.034, 0.006, { steps: 2 }), 50), o.crescent ? BRASS : '#2a2c30'));
}
// a loop of round bar bent in the side view: [[z, y], ...]
const loop = (pts, r, x) => MK.tube(pts.map((p) => [x || 0, p[1], p[0]]), r, 6, { sub: 3 });

const BUILD = {
  // The revolver: a solid frame round a six-shot fluted cylinder, a long barrel with its ejector alongside, and a
  // grip that sweeps down and back like a plough handle. The bore is level with the top chamber.
  revolver() {
    const L = [], cy = 0.0385, by = 0.05;
    L.push(barrel(0.066, 0.215, 0.0092, 0.0085, 0.0046, by));
    L.push(steel(MK.at(MK.box(0.0026, 0.009, 0.016, 0.001), 0, by + 0.0115, 0.202)));                                             // front sight
    L.push(steel(lathe([[0.0052, 0.074], [0.0052, 0.158], [0.0036, 0.164]], 6, 0.0365, -0.0105))); L.push(steel(MK.at(MK.ball(0.0048, 0.0048, 0.003, 6), -0.0105, 0.0365, 0.168)));   // the ejector and its head
    // the frame: a ring round the cylinder's window, thicker where the barrel screws in
    L.push(steel(soft(side([[-0.014, 0.01], [-0.019, 0.036], [-0.012, 0.058], [0.002, 0.0655], [0.073, 0.0655], [0.078, 0.06], [0.078, 0.038], [0.07, 0.024], [0.058, 0.009], [0, 0.004]], 0.0175, 0.003, { holes: [[[0.0125, 0.0165], [0.0575, 0.0165], [0.0575, 0.0605], [0.0125, 0.0605]]], steps: 2 }), 40), GREY));
    L.push(steel(lathe([[0, 0.004], [0.0185, 0.004], [0.0198, 0.007], [0.0198, 0.0125], [0, 0.0125]], 12, cy), GREY));                                           // the shield behind the cylinder
    // the cylinder, with a flute between each pair of chambers
    const c = MK.turn([[0, -0.0215], [0.0188, -0.0215], [0.0208, -0.0195], [0.0208, -0.003], [0.0208, 0.0195], [0.0192, 0.0215], [0, 0.0215]], 12), P = c.attributes.position.array;
    for (let i = 0; i < P.length; i += 3) { const r = Math.hypot(P[i], P[i + 2]), a = Math.atan2(P[i + 2], P[i]); if (r > 0.019 && P[i + 1] > 0.001 && Math.cos(a * 6) < -0.5) { const k = 1 - 0.0036 / r; P[i] *= k; P[i + 2] *= k; } }
    c.computeVertexNormals(); L.push(steel(MK.at(c, 0, cy, 0.035, PI / 2, 0, 0), (x, y, z) => (z > 0.056 && Math.hypot(x, y - cy) < 0.016 && Math.hypot(x, y - cy) > 0.007 ? DARK : '#50555e')));
    L.push(steel(lathe([[0.0032, 0.056], [0.0032, 0.088], [0.0045, 0.09], [0, 0.092]], 6, cy)));                                    // the pin the cylinder turns on
    // the hammer, down on the frame, its spur standing up behind
    L.push(steel(soft(side([[-0.006, 0.05], [-0.011, 0.064], [-0.021, 0.0775], [-0.031, 0.0795], [-0.0315, 0.075], [-0.022, 0.0715], [-0.017, 0.061], [-0.015, 0.05]], 0.0085, 0.002, { steps: 1 }), 40)));
    L.push(steel(loop([[0.046, 0.008], [0.045, -0.006], [0.036, -0.0165], [0.018, -0.0185], [0.003, -0.0155], [-0.005, -0.005], [-0.006, 0.008]], 0.0026))); L.push(steel(loop([[0.02, 0.008], [0.017, -0.002], [0.0195, -0.011]], 0.0021)));   // the guard and the trigger
    // the grip: a steel strap front and back with walnut either side
    const G = [[-0.004, 0.008], [-0.011, -0.016], [-0.021, -0.04], [-0.031, -0.059], [-0.044, -0.067], [-0.06, -0.065], [-0.0655, -0.051], [-0.059, -0.026], [-0.047, 0.0], [-0.037, 0.022], [-0.031, 0.041], [-0.015, 0.047], [-0.01, 0.03]];
    L.push(steel(soft(side(G, 0.013, 0.003, { steps: 1 }), 45)));
    L.push(wood(soft(side(G.map((p) => [p[0] * 0.94 - 0.002, p[1] * 0.94 - 0.001]).slice(0, 11).concat([[-0.018, 0.034], [-0.013, 0.02]]), 0.031, 0.0095, { steps: 3 }), 60), false));
    return L;
  },
  // The repeater: a brass frame, a tube of cartridges under the barrel, a lever round the trigger hand
  rifle() {
    const L = [], by = 0.052;
    L.push(barrel(0.13, 0.8, 0.0098, 0.0088, 0.0048, by, 0, 8));
    L.push(steel(lathe([[0.0076, 0.13], [0.0076, 0.752], [0.0062, 0.758], [0, 0.758]], 8, 0.0325)));                                // the magazine
    for (const z of [0.42, 0.7]) L.push(steel(MK.at(MK.box(0.024, 0.044, 0.012, 0.007), 0, 0.0425, z)));                           // the bands that hold the two together
    L.push(steel(MK.at(MK.box(0.0028, 0.011, 0.016, 0.001), 0, by + 0.013, 0.775))); L.push(steel(MK.at(MK.box(0.012, 0.007, 0.022, 0.002), 0, by + 0.011, 0.2)));   // sights
    L.push(brass(soft(side([[-0.07, 0.012], [-0.076, 0.044], [-0.05, 0.0625], [0.128, 0.066], [0.14, 0.06], [0.14, 0.018], [0.112, 0.006], [-0.02, 0.004]], 0.033, 0.0045, { steps: 2 }), 40)));
    for (const sx of [-1, 1]) L.push(brass(MK.at(MK.box(0.002, 0.03, 0.07, 0.001), sx * 0.0163, 0.034, 0.045)));                    // the side plates
    L.push(steel(MK.at(MK.box(0.003, 0.012, 0.03, 0.001), -0.0165, 0.03, 0.105), DARK));                                            // the gate the cartridges go in by
    L.push(steel(soft(side([[-0.05, 0.058], [-0.058, 0.07], [-0.07, 0.079], [-0.078, 0.078], [-0.07, 0.07], [-0.066, 0.058]], 0.009, 0.002, { steps: 1 }), 40)));   // the hammer
    L.push(wood(soft(MK.at(MK.box(0.036, 0.036, 0.275, 0.013, 2), 0, 0.03, 0.276), 60), true)); L.push(steel(MK.at(MK.box(0.037, 0.038, 0.014, 0.012), 0, 0.031, 0.418)));   // the fore-end and its cap
    stock(L, { crescent: true });
    L.push(steel(loop([[0.03, 0.006], [0.006, -0.012], [-0.03, -0.016], [-0.062, -0.014], [-0.078, -0.022], [-0.086, -0.044], [-0.112, -0.054], [-0.15, -0.048], [-0.166, -0.028], [-0.156, -0.012], [-0.12, -0.006], [-0.075, -0.012]], 0.0032)));
    L.push(steel(loop([[-0.02, 0.006], [-0.025, -0.004], [-0.021, -0.011]], 0.0022)));
    return L;
  },
  // The shotgun: two barrels side by side under one rib, a hammer for each
  shot() {
    const L = [], by = 0.05;
    for (const sx of [-1, 1]) { L.push(barrel(0.085, 0.74, 0.0122, 0.0108, 0.0086, by, sx * 0.0116, 9)); L.push(steel(soft(side([[-0.03, 0.06], [-0.036, 0.074], [-0.05, 0.086], [-0.06, 0.086], [-0.054, 0.076], [-0.05, 0.06]], 0.008, 0.002, { steps: 1 }), 40)).translate(sx * 0.0165, 0, 0)); }
    L.push(steel(MK.at(MK.box(0.007, 0.005, 0.64, 0.002), 0, by + 0.011, 0.415))); L.push(brass(MK.at(MK.ball(0.0025, 0.0025, 0.0025, 6), 0, by + 0.0155, 0.725)));   // the rib and its bead
    L.push(steel(soft(side([[-0.072, 0.01], [-0.08, 0.044], [-0.035, 0.0635], [0.088, 0.0635], [0.094, 0.03], [0.062, 0.012], [-0.02, 0.004]], 0.045, 0.007, { steps: 2 }), 40), GREY));
    L.push(wood(soft(MK.at(MK.box(0.047, 0.03, 0.21, 0.013, 2), 0, 0.03, 0.2), 60), true));
    stock(L, {});
    L.push(steel(loop([[0.012, 0.006], [0.006, -0.018], [-0.03, -0.027], [-0.064, -0.02], [-0.076, 0.004]], 0.003))); for (const z of [-0.012, -0.036]) L.push(steel(loop([[z, 0.006], [z - 0.005, -0.005], [z - 0.001, -0.014]], 0.0021)));
    return L;
  }
};
arms.geo = (kind) => made[kind] || (made[kind] = MK.join(BUILD[kind]()));
let mat = null; arms.mat = () => mat || (mat = MK.mat({}));      // one material for every gun, carried or in its holster
})();
