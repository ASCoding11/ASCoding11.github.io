/*
 * Greenroom: the core. The wave, the surfing, the tricks and the score, with no page, clock, drawing or Math.random in it, so node can
 * run it (tests/core.test.js). The game steps it 120 times a second and draws what it says.
 *
 *   const S = SF.newRun(seed, { first: true });          a run; S.W is the wave you're on
 *   SF.step(S, { x: -1..1, y: -1..1, j: bool });         one step of SF.DT; x steers on the screen (toward the wall is up the face) or spins,
 *                                                        y + up arrow (paddle, drive, frontflip), - down arrow (stall, backflip),
 *                                                        j the one button (stand up, crouch and load, let go at the lip to fly, hold in the air to grab)
 *   S.ev                                                 what happened this step, for sounds, words and spray
 *
 * The wave frame moves to the beach with the wave: x metres along the crest the way it peels, s metres toward the beach from the crest line,
 * y metres up from still water. World: X = -dir s, Y = y, Z = -x.
 *
 * THE WAVE. A cut through it is a curve of 17 points (0 the flats in front, 3 the trough, 8 the top of the wall, 10 the tip of the lip, 13 the crest,
 * 16 the sea behind), drawn at ten stages from a swell to foam, once for a soft wave and once for a hollow one. Each metre along the crest has the time
 * its lip throws (tb), a height (H) and a hollowness (hol). All of it goes into one table (SF.TAB) that this file and the water shader both read, so
 * the wave you see is the wave you ride.
 */
(function (root) {
  'use strict';
  const SF = {}, PI = Math.PI, TAU = PI * 2, DEG = 180 / PI;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const wrap = (a) => { a = (a + PI) % TAU; if (a < 0) a += TAU; return a - PI; };
  function rng(seed) { let s = seed >>> 0 || 1; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  Object.assign(SF, { clamp, lerp, smooth, wrap, rng, hashStr, DEG });

  // ---------- numbers to tune ----------
  const G = 9.81, DT = 1 / 120;
  const P = SF.P = {
    K: 0.055, GS: 5.2, KAP: 0.62,                              // drag, how much of the drop turns into speed, how fast you move up and down the face for your speed
    TURN: 3.7, TURN_V: 24, EDGE: 9,                            // turning
    GA: 9.81, POP: 2.6, POP_V: 0.24, POP_LOAD: 1.0,            // airs: a tap, what your speed adds, a full load
    SPIN: 540 / DEG, FLIP: 455 / DEG, ROT_IN: 7, LET_K: 8, LET_S: 430 / DEG, LET_R: 14, // spinning, flipping, how fast that starts, and how it finishes once you let go
    CLEAN_F: 24 / DEG, CLEAN_S: 27 / DEG, CRASH_F: 58 / DEG, CRASH_S: 62 / DEG,
    COMBO: 7, MULT_MAX: 10, GRACE: 0.45                        // how long the foam can have you before it takes you
  };
  SF.DT = DT; SF.G = G;

  // ---------- the places, in the order you surf them ----------
  const PLACES = SF.PLACES = [
    { id: 'dawn', n: 'First Light Point', dir: 1, H: 3.1, pk: 1.0, hol: 0, mix: { wall: 3, bowl: 3, fat: 3, ramp: 2, barrel: 1, race: 1 } },
    { id: 'reef', n: 'Lagoon Reef', dir: -1, H: 3.4, pk: 1.03, hol: 0.12, mix: { wall: 2, bowl: 3, barrel: 4, race: 2, ramp: 2, fat: 2 } },
    { id: 'cove', n: 'Slate Cove', dir: 1, H: 3.5, pk: 1.0, hol: 0.05, mix: { wall: 3, bowl: 4, fat: 3, barrel: 2, race: 2, ramp: 1 } },
    { id: 'dusk', n: 'Ember Bay', dir: -1, H: 3.3, pk: 1.02, hol: 0, mix: { ramp: 5, bowl: 3, wall: 2, fat: 2, barrel: 1, race: 2 } },
    { id: 'night', n: 'Moonrise', dir: 1, H: 4.0, pk: 1.07, hol: 0.12, mix: { barrel: 5, bowl: 3, race: 2, wall: 2, ramp: 2, fat: 1 } }
  ];
  // what a stretch of wave is like: how fast it peels, its height, how hollow, how long
  const KIND = SF.KIND = {
    wall: { p: 1.0, h: 1.0, hol: 0.34, len: [34, 56] }, bowl: { p: 0.95, h: 1.08, hol: 0.55, len: [30, 44] }, barrel: { p: 1.0, h: 1.14, hol: 1.0, len: [44, 72] },
    ramp: { p: 0.98, h: 1.06, hol: 0.5, len: [26, 38] }, fat: { p: 0.80, h: 0.88, hol: 0.04, len: [34, 50] }, race: { p: 1.17, h: 0.98, hol: 0.45, len: [34, 52] }, end: { p: 0.9, h: 0.5, hol: 0, len: [40, 40] }
  };

  // ---------- the cut through the wave: [s, y] for a wave 1 high ----------
  const SOFT = [], HOLL = [], FS = [], FH = [], Z = (a) => a.trim().split(/\s+/).map(Number);
  const cut = (L, F, s, y, f) => { L.push([Z(s), Z(y)]); F.push(Z(f)); };
  //                 0   1    2     3     4     5     6     7     8     9     10    11    12    13    14    15    16
  const A0 = ['7.0 3.6  2.55  1.85  1.38  1.02  0.72  0.45  0.24  0.15  0.08  0.02 -0.06 -0.30 -0.95 -2.3  -7.0', '0 0.0 0.02 0.06 0.14 0.25 0.37 0.47 0.53 0.545 0.552 0.555 0.553 0.53 0.36 0.10 0', '0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0'];
  const A1 = ['7.0 3.2 2.05  1.40  1.02  0.74  0.50  0.30  0.15  0.09  0.04 -0.01 -0.08 -0.27 -0.82 -2.15 -7.0', '0 -0.02 -0.06 -0.08 0.03 0.21 0.41 0.60 0.72 0.755 0.77 0.777 0.772 0.74 0.49 0.14 0', '0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0'];
  cut(SOFT, FS, ...A0); cut(HOLL, FH, ...A0); cut(SOFT, FS, ...A1); cut(HOLL, FH, ...A1);
  // hollow: steep, vertical, the lip going out, halfway down, landed, held open, falling in, foam, gone
  cut(HOLL, FH, '7.0 3.0 1.90 1.24 0.84 0.53 0.30 0.16 0.09 0.075 0.06 0.02 -0.05 -0.20 -0.72 -2.0 -7.0', '0 -0.02 -0.09 -0.13 -0.07 0.12 0.37 0.62 0.81 0.86 0.895 0.915 0.915 0.875 0.59 0.17 0', '0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0');
  cut(HOLL, FH, '7.0 3.0 1.88 1.20 0.77 0.41 0.17 0.08 0.13 0.25 0.37 0.29 0.15 -0.10 -0.66 -1.9 -7.0', '0 -0.02 -0.10 -0.15 -0.11 0.07 0.35 0.66 0.875 0.925 0.935 0.970 0.985 0.955 0.64 0.18 0', '0 0 0 0 0 0 0 0 0 0.1 0.6 0.5 0.15 0 0 0 0');
  cut(HOLL, FH, '7.0 3.0 1.88 1.20 0.73 0.33 0.06 0.02 0.22 0.55 0.90 0.72 0.40 -0.02 -0.62 -1.8 -7.0', '0 -0.02 -0.10 -0.15 -0.12 0.05 0.33 0.66 0.90 0.935 0.80 0.93 0.99 0.965 0.66 0.19 0', '0 0 0 0 0 0 0 0 0 0.15 0.95 0.7 0.3 0.05 0 0 0');
  cut(HOLL, FH, '7.0 3.0 1.95 1.18 0.70 0.27 -0.03 -0.05 0.22 0.92 1.42 1.12 0.55 0.0 -0.60 -1.8 -7.0', '0 0.0 0.0 -0.12 -0.11 0.04 0.31 0.63 0.88 0.70 -0.02 0.70 0.955 0.945 0.66 0.19 0', '0 0.1 0.8 0.1 0 0 0 0 0 0.2 1 0.9 0.45 0.12 0 0 0');
  cut(HOLL, FH, '7.0 3.1 2.05 1.18 0.68 0.22 -0.10 -0.10 0.20 0.98 1.52 1.22 0.60 0.0 -0.62 -1.8 -7.0', '0 0.02 0.10 -0.09 -0.10 0.05 0.30 0.60 0.80 0.63 -0.02 0.62 0.87 0.875 0.63 0.19 0', '0 0.4 1 0.5 0.05 0 0 0 0 0.3 1 1 0.7 0.3 0.1 0 0');
  const B7 = ['7.0 3.3 2.35 2.0 1.78 1.55 1.30 1.06 0.84 0.64 0.45 0.25 0.02 -0.28 -0.9 -2.0 -7.0', '0 0.0 0.04 0.16 0.30 0.42 0.50 0.56 0.60 0.625 0.635 0.64 0.63 0.57 0.38 0.13 0', '0 0.5 1 1 1 1 1 1 1 1 1 1 1 0.9 0.6 0.25 0'];
  const B8 = ['7.0 3.5 2.55 2.2 1.98 1.76 1.50 1.22 0.95 0.70 0.47 0.22 -0.05 -0.38 -1.05 -2.2 -7.0', '0 0.0 0.03 0.13 0.24 0.33 0.39 0.43 0.45 0.46 0.46 0.455 0.44 0.39 0.25 0.09 0', '0 0.4 1 1 1 1 1 1 1 1 1 1 0.95 0.85 0.65 0.45 0.1'];
  const B9 = ['7.0 3.7 2.8 2.4 2.1 1.8 1.5 1.2 0.92 0.66 0.40 0.12 -0.18 -0.55 -1.2 -2.4 -7.0', '0 0.0 0.02 0.06 0.11 0.15 0.18 0.20 0.21 0.21 0.21 0.205 0.195 0.17 0.11 0.04 0', '0 0.2 0.5 0.7 0.75 0.8 0.8 0.8 0.8 0.75 0.7 0.65 0.6 0.55 0.5 0.45 0.2'];
  cut(HOLL, FH, ...B7); cut(HOLL, FH, ...B8); cut(HOLL, FH, ...B9);
  // soft: the top crumbles and the foam works its way down the face
  cut(SOFT, FS, '7.0 3.0 1.95 1.32 0.96 0.67 0.43 0.25 0.13 0.09 0.05 0.0 -0.08 -0.23 -0.76 -2.05 -7.0', '0 -0.02 -0.08 -0.10 0.01 0.19 0.41 0.61 0.76 0.80 0.83 0.85 0.85 0.82 0.55 0.16 0', '0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0');
  cut(SOFT, FS, '7.0 3.0 1.92 1.30 0.92 0.62 0.37 0.21 0.15 0.165 0.17 0.12 0.0 -0.18 -0.72 -2.0 -7.0', '0 -0.02 -0.08 -0.11 -0.01 0.17 0.41 0.65 0.79 0.83 0.87 0.90 0.905 0.87 0.58 0.17 0', '0 0 0 0 0 0 0 0.05 0.5 0.9 1 0.8 0.3 0.05 0 0 0');
  cut(SOFT, FS, '7.0 3.0 1.92 1.30 0.92 0.61 0.42 0.39 0.40 0.39 0.33 0.21 0.04 -0.18 -0.72 -2.0 -7.0', '0 -0.02 -0.08 -0.11 -0.01 0.17 0.36 0.52 0.63 0.73 0.81 0.865 0.875 0.84 0.57 0.17 0', '0 0 0 0 0 0.05 0.55 1 1 1 1 1 0.85 0.45 0.1 0 0');
  cut(SOFT, FS, '7.0 3.0 1.94 1.32 0.98 0.80 0.73 0.68 0.60 0.50 0.38 0.22 0.04 -0.20 -0.75 -2.0 -7.0', '0 -0.02 -0.07 -0.10 0.01 0.15 0.30 0.44 0.55 0.65 0.73 0.79 0.81 0.775 0.54 0.17 0', '0 0 0 0.05 0.35 0.95 1 1 1 1 1 1 0.95 0.75 0.3 0.05 0');
  cut(SOFT, FS, '7.0 3.1 2.05 1.52 1.30 1.17 1.05 0.92 0.76 0.60 0.42 0.24 0.03 -0.24 -0.80 -2.0 -7.0', '0 0.0 -0.03 -0.05 0.08 0.22 0.34 0.45 0.54 0.62 0.68 0.72 0.73 0.69 0.48 0.16 0', '0 0.1 0.35 0.7 1 1 1 1 1 1 1 1 1 0.85 0.5 0.15 0');
  cut(SOFT, FS, ...B7); cut(SOFT, FS, ...B8); cut(SOFT, FS, ...B9);

  // the table: NV points across, NB stages, soft then hollow; [s, y, length along the curve from the front, foam]
  const NK = 16, NV = 129, KB = 9, SB = 8, NB = KB * SB + 1, TAB = new Float32Array(NV * NB * 2 * 4);
  const cr = (a, b, c, d, t, k) => { const m1 = (c - a) * k, m2 = (d - b) * k, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * b + (t3 - 2 * t2 + t) * m1 + (3 * t2 - 2 * t3) * c + (t3 - t2) * m2; };
  [[SOFT, FS], [HOLL, FH]].forEach(([L, F], h) => {
    for (let j = 0; j < NB; j++) {
      const kb = Math.min(KB - 1, Math.floor(j / SB)), tb = j / SB - kb, at = (i, c) => cr(...[-1, 0, 1, 2].map((o) => { const q = L[clamp(kb + o, 0, KB)]; return c < 2 ? q[c][i] : F[clamp(kb + o, 0, KB)][i]; }), tb, 0.36), C = [0, 1, 2].map((c) => Array.from({ length: NK + 1 }, (_, i) => at(i, c)));
      // a curve through the points that allows for how far apart they are, so it has no bumps
      const d = Array.from({ length: NK }, (_, i) => Math.pow(Math.hypot(C[0][i + 1] - C[0][i], C[1][i + 1] - C[1][i]) + 1e-5, 0.5)), m = [0, 1].map((c) => Array.from({ length: NK + 1 }, (_, i) => { const a = i ? (C[c][i] - C[c][i - 1]) / d[i - 1] : 0, b = i < NK ? (C[c][i + 1] - C[c][i]) / d[i] : 0; return !i ? b : i === NK ? a : (a * d[i] + b * d[i - 1]) / (d[i] + d[i - 1]); }));
      let len = 0, ps = 0, py = 0;
      for (let i = 0; i < NV; i++) {
        const u = i / 8, k = Math.min(NK - 1, Math.floor(u)), t = u - k, t2 = t * t, t3 = t2 * t, V = (c) => (2 * t3 - 3 * t2 + 1) * C[c][k] + (t3 - 2 * t2 + t) * m[c][k] * d[k] + (3 * t2 - 2 * t3) * C[c][k + 1] + (t3 - t2) * m[c][k + 1] * d[k], s = V(0), y = V(1), o = ((h * NB + j) * NV + i) * 4;
        if (i) len += Math.hypot(s - ps, y - py); ps = s; py = y; TAB[o] = s; TAB[o + 1] = y; TAB[o + 2] = len; TAB[o + 3] = clamp(cr(C[2][Math.max(0, k - 1)], C[2][k], C[2][k + 1], C[2][Math.min(NK, k + 2)], t, 0.4), 0, 1);
      }
    }
  });
  Object.assign(SF, { TAB, NV, NB, KB, SB });
  // read the cut at v (0..1), stage b (0..9), hollowness: [s, y, length, foam]
  function prof(v, b, hol, o) {
    const u = clamp(v, 0, 1) * (NV - 1), i = Math.min(NV - 2, u | 0), f = u - i, w = clamp(b, 0, KB) * SB, j = Math.min(NB - 2, w | 0), g = w - j, a = (1 - f) * (1 - g), c = f * (1 - g), d = (1 - f) * g, e = f * g, p = (j * NV + i) * 4, q = p + NV * 4, H = NV * NB * 4;
    for (let k = 0; k < 4; k++) { const x = TAB[p + k] * a + TAB[p + 4 + k] * c + TAB[q + k] * d + TAB[q + 4 + k] * e; o[k] = hol <= 0 ? x : x + (TAB[H + p + k] * a + TAB[H + p + 4 + k] * c + TAB[H + q + k] * d + TAB[H + q + 4 + k] * e - x) * hol; }
    return o;
  }
  SF.prof = prof;
  // when each stage comes, in seconds from the lip throwing. A bigger wave takes longer to fall; a hollow one stays open longer
  const holdOpen = (H, hol) => (0.72 + lerp(0.5, 1.35, smooth(0.45, 1, hol))) * Math.sqrt(H / 3.3);
  SF.stage = function (tau, H, hol, open) {
    if (tau <= -9) return 0; if (tau < -2.7) return (tau + 9) / 6.3; if (tau < -0.75) return 1 + (tau + 2.7) / 1.95; if (tau < 0) return 2 + (tau + 0.75) / 0.75;
    const R = Math.sqrt(H / 3.3), T = open || holdOpen(H, hol); if (tau < 0.36 * R) return 3 + tau / (0.36 * R); if (tau < 0.72 * R) return 4 + (tau - 0.36 * R) / (0.36 * R); if (tau < T) return 5 + (tau - 0.72 * R) / (T - 0.72 * R);
    tau -= T; if (tau < 0.5) return 6 + tau / 0.5; if (tau < 4) return 7 + (tau - 0.5) / 3.5; return Math.min(9, 8 + (tau - 4) / 11);
  };
  SF.holdOpen = holdOpen;

  // ---------- a wave ----------
  const X0 = 90, XN = 260; // metres kept before the start and past the end
  class Wave {
    constructor(seed, n, o) {
      o = o || {}; this.n = n; this.seed = seed >>> 0; const r = rng((this.seed ^ Math.imul(n + 1, 0x9E3779B1)) >>> 0), pi = o.place != null ? o.place : n % 5, pl = PLACES[pi], first = o.first && n === 0, D = this.D = first ? 0 : clamp(n / 11, 0, 1) * 0.85 + (n > 0 ? 0.08 : 0);
      this.place = pi; this.dir = pl.dir; this.c = 7; this.pBase = (6.5 + 2.0 * D) * pl.pk; this.hBase = pl.H + 0.75 * D - (first ? 0.2 : 0);
      // the stretches: a gentle start, then a deal of what this place has, ending in the channel
      const secs = []; let x = 14; const put = (k, len) => { secs.push({ k, x0: x, x1: x + len }); x += len; }, L = (k, t) => Math.round(lerp(KIND[k].len[0], KIND[k].len[1], t == null ? r() : t));
      if (first) { put('wall', 58); put('fat', 44); put('bowl', 40); put('ramp', 34); put('barrel', 46); put('wall', 40); }
      else {
        put('wall', L('wall', r() * 0.4)); const want = lerp(270, 390, D); let last = 'wall', hol = 0; const used = {};
        while (x < want) { let sum = 0; const w = {}; for (const k in pl.mix) { w[k] = pl.mix[k] / (1 + 1.8 * (used[k] || 0)) * (k === last ? 0 : 1) * (k === 'race' && last === 'barrel' ? 0.2 : 1); sum += w[k]; } let q = r() * sum, k = 'wall'; for (const m in w) { q -= w[m]; if (q <= 0 && w[m] > 0) { k = m; break; } } used[k] = (used[k] || 0) + 1; put(k, L(k)); if (k === 'barrel') hol++; last = k; }
        if (!hol) put('barrel', L('barrel', 0.3)); put('wall', 26);
      }
      put('end', KIND.end.len[0]); this.secs = secs; this.len = x; const N = this.N = Math.ceil(x + X0 + XN) + 2;
      const p = new Float32Array(N), h = new Float32Array(N), ho = new Float32Array(N); this.tb = new Float32Array(N); this.off = new Float32Array(N); this.P = p; this.H = h; this.hol = ho; this.kind = new Uint8Array(N); const ks = Object.keys(KIND), ph = [r() * TAU, r() * TAU, r() * TAU];
      for (let i = 0; i < N; i++) { const X = i - X0; let s = secs[0], k = 0; for (const q of secs) if (X >= q.x0) s = q; k = KIND[s.k]; const past = X > this.len; p[i] = this.pBase * k.p; h[i] = this.hBase * (past ? 0.34 : X < 14 ? 1 : k.h) * (1 + 0.035 * Math.sin(X / 9 + ph[0]) + 0.03 * Math.sin(X / 23 + ph[1])); ho[i] = past ? 0 : clamp(k.hol + pl.hol * (k.hol > 0.1 ? 1 : 0), 0, 1); this.kind[i] = ks.indexOf(s.k); this.off[i] = 2.6 * Math.sin(X / 71 + ph[2]) + 1.1 * Math.sin(X / 31 + ph[1]); }
      // one stretch runs into the next over 14 m or so: nothing on this wave is sudden
      const soft = (A, w) => { for (let q = 0; q < 2; q++) { const B = A.slice(); let s = 0; for (let i = -w; i < N; i++) { s += B[clamp(i + w, 0, N - 1)] - (i - w - 1 >= 0 ? B[i - w - 1] : i > -w ? B[0] : 0); if (i >= 0) A[i] = s / (2 * w + 1); else if (i === -w) s = B[0] * (2 * w + 1); } } }; soft(p, 6); soft(h, 7); soft(ho, 5);
      this.t0 = 6.6; let t = this.t0; const at = X0 + 14; for (let i = at; i < N; i++) { this.tb[i] = t; const X = i - X0, e = smooth(this.len - 46, this.len + 12, X); t += 1 / p[i] + e * e * 0.55; } t = this.t0; this.seal(); for (let i = at - 1; i >= 0; i--) { t -= 1 / Math.max(8, p[i] * 1.5); this.tb[i] = t; }
    }
    at(A, x) { const u = clamp(x + X0, 0, this.N - 1.001), i = u | 0; return A[i] + (A[i + 1] - A[i]) * (u - i); }
    // how long each metre of the barrel stays open. However fast the wave goes soft again, the end of the tube never catches up quicker than a fifth over the
    // speed the lip peels: there is always time to come out
    seal() { const o = this.op = new Float32Array(this.N); for (let i = 0; i < this.N; i++) { const v = holdOpen(this.H[i], this.hol[i]); o[i] = i ? Math.max(v, o[i - 1] - 0.17 / this.P[i]) : v; } }
    b(t, x) { return SF.stage(this.tau(t, x), this.at(this.H, x), this.at(this.hol, x), this.at(this.op, x)); } // which stage the wave is at
    tau(t, x) { return t - this.at(this.tb, x); }
    sec(x) { let s = this.secs[0]; for (const q of this.secs) if (x >= q.x0) s = q; return s; }
    curl(t) { let a = 0, b = this.N - 1; while (b - a > 1) { const m = (a + b) >> 1; if (this.tb[m] <= t) a = m; else b = m; } return a + clamp((t - this.tb[a]) / Math.max(1e-4, this.tb[b] - this.tb[a]), 0, 1) - X0; } // where the lip is throwing now
  }
  SF.Wave = Wave; SF.X0 = X0;
  const o4 = [0, 0, 0, 0], o5 = [0, 0, 0, 0], VS = (q) => (3 + 5 * q) / NK, QV = (v) => (v * NK - 3) / 5; SF.vOf = VS; SF.qOf = QV;
  SF.point = function (W, t, x, v, out) { const H = W.at(W.H, x), hol = W.at(W.hol, x); prof(v, W.b(t, x), hol, o4); out = out || [0, 0, 0]; out[0] = x; out[1] = o4[0] * H + W.at(W.off, x); out[2] = o4[1] * H; return out; };
  SF.foamAt = function (W, t, x, v) { const H = W.at(W.H, x), hol = W.at(W.hol, x); return prof(v, W.b(t, x), hol, o4)[3]; };
  SF.height = function (W, t, x, s) { // the top of the water at a point: what a drop falling from the sky would hit
    const H = W.at(W.H, x), hol = W.at(W.hol, x), b = W.b(t, x), q = (s - W.at(W.off, x)) / H; if (q >= 7 || q <= -7) return 0; let y = -9, ps = 0, py = 0;
    for (let i = 0; i < NV; i += 2) { prof(i / (NV - 1), b, hol, o4); if (i && (ps - q) * (o4[0] - q) <= 0 && ps !== o4[0]) y = Math.max(y, py + (o4[1] - py) * (q - ps) / (o4[0] - ps)); ps = o4[0]; py = o4[1]; } return y === -9 ? 0 : y * H;
  };
  function vFor(W, t, x, s) { // where on the cut a surfer lying on the water at s is (the front of a wave that hasn't folded over)
    const H = W.at(W.H, x), hol = W.at(W.hol, x), b = Math.min(3, W.b(t, x)), q = (s - W.at(W.off, x)) / H; let a = 0, c = 13 / NK; for (let i = 0; i < 22; i++) { const m = (a + c) / 2; if (prof(m, b, hol, o4)[0] > q) a = m; else c = m; } return a;
  }

  // the water under the board: its slope up the face, how long one unit of v is, which way is up out of it (wave frame: x, s, y)
  const pa = [0, 0, 0], pb = [0, 0, 0], pc = [0, 0, 0], pd = [0, 0, 0];
  function surf(W, t, x, v, k) {
    const e = 0.012; SF.point(W, t, x, v - e, pa); SF.point(W, t, x, v + e, pb); let vs = pb[1] - pa[1], vy = pb[2] - pa[2]; const l = Math.hypot(vs, vy) || 1e-6; k.m = l / (2 * e); vs /= l; vy /= l; k.sin = vy; k.th = Math.atan2(vy, -vs);
    SF.point(W, t, x - 0.6, v, pc); SF.point(W, t, x + 0.6, v, pd); let xx = 1.2, xs = pd[1] - pc[1], xy = pd[2] - pc[2]; const m = Math.hypot(xx, xs, xy); xx /= m; xs /= m; xy /= m; k.tx = [xx, xs, xy]; k.tv = [0, vs, vy];
    const n = [vs * xy - vy * xs, vy * xx, -vs * xx], q = Math.hypot(n[0], n[1], n[2]) || 1; k.n = [n[0] / q, n[1] / q, n[2] / q]; return k;
  }
  SF.surf = surf; const K = {}, K2 = {};

  // ---------- a run ----------
  SF.newRun = function (seed, o) {
    const S = { seed: seed >>> 0, o: o || {}, W: null, n: 0, over: false, why: '', T: 0, k: 0, score: 0, mult: 1, mT: 0, maxMult: 1, combo: 0, tricks: 0, clean: 0, hist: {}, best: { n: '', p: 0 }, dist: 0, top: 0, tubeT: 0, tubeBest: 0, waves: 0, flips: 0, airs: 0, ev: [] };
    begin(S, 0); return S;
  };
  function begin(S, n) {
    const W = S.W = new Wave(S.seed, n, { first: S.o.first, place: S.o.place != null ? (S.o.place + n) % 5 : null }); S.n = n;
    Object.assign(S, { mode: 'paddle', tm: 0, t: 0, x: 15, s: 24, v: 0, q: -0.6, vv: 0, psi: 0, yaw: 0, edge: 0, slope: 0, load: 0, held: true, stall: 0, drive: 0, sq: 0, wob: 0, pad: 0, lift: 0, now: false, nowT: 0, tube: 0, tubeNow: 0, tubeIn: 0, deepT: 0, gap: 30, danger: 0, tau: -9, b: 0, open: 1.5, in: false,
      air: 0, spin: 0, flip: 0, ws: 0, wf: 0, grab: '', grabs: {}, near: 0, kx: 0, ky: 0, ld: { t: 0, x: 0, s: 0, y: 0, v: 0 }, popT: 9, seg: null, fl: 0, lipT: 9, hitT: 9, hitP: 0, lastCut: 9, foamT: 0, foamed: 0, boost: 0, secI: 0, vs: 0, vx: 0, vy: 0, y: 0, sw: 0, P: W.pBase, Hh: W.hBase, limb: 0, strk: 0 });
    S.vv = vFor(W, 0, S.x, S.s); S.q = QV(S.vv);
  }
  const near = (a, m) => a - Math.round(a / m) * m, ev = (S, e) => { S.ev.push(e); return e; };
  function fall(S, why) { if (S.over) return; S.over = true; S.why = why; ev(S, { t: 'fall', why, v: S.v }); }
  SF.fall = fall;

  // ---- points ----
  function award(S, n, p, key, q) { // a turn you'd do anyway keeps the multiplier alive; only a real move, and not the same one over and over, raises it. q: 2 perfect, 1 clean, 0 sketchy. The same thing again is worth less, then next to nothing, with no multiplier and nothing for its bar, until you've done other real moves
    const seen = S.hist[key] || 0, rep = [1, 0.7, 0.48, 0.3, 0.12, 0.04][Math.min(5, Math.round(seen))]; if (p > 150) for (const k in S.hist) if (k !== key) S.hist[k] = Math.max(0, S.hist[k] - 0.25); S.hist[key] = seen + 1;
    const m = rep > 0.2 ? S.mult : 1, pts = Math.max(5, Math.round(p * rep * [0.5, 1, 1.3][q] * m / 5) * 5); S.score += pts; S.tricks++; if (q) S.clean++; if (pts > S.best.p) S.best = { n, p: pts };
    if (rep > 0.2) S.mT = Math.max(S.mT, P.COMBO * (rep > 0.4 ? 1 : 0.6)); S.combo++; if (q && rep > 0.4 && p > 100) S.mult = Math.min(P.MULT_MAX, S.mult + 1); S.maxMult = Math.max(S.maxMult, S.mult); return { pts, rep, m };
  }
  const move = (S, n, p, q) => { if (S.aid > 0) q = 0; const a = award(S, n, p, n, q); ev(S, { t: 'move', n, q, pts: a.pts, m: a.m, rep: a.rep }); };
  // what each turn on the face is worth before how well it's done: the harder it is, the more
  const WORTH = SF.WORTH = { 'Bottom turn': 40, 'Foam climb': 90, Carve: 110, Floater: 140, Snap: 180, 'Off the lip': 260, Cutback: 380, Roundhouse: 640, Barrel: 450 };
  const SPINP = [0, 220, 620, 1100, 1700, 2500, 3400], FLIPP = [0, 900, 2800, 5200];
  SF.judge = function (S) {
    const sp = Math.min(6, Math.round(Math.abs(S.spin) / PI)), fl = Math.min(3, Math.round(Math.abs(S.flip) / TAU)), front = S.flip > 0, gs = Object.keys(S.grabs).filter((k) => S.grabs[k] > 0.22); let gt = 0; for (const k of gs) gt += S.grabs[k];
    const mul = ['', '', 'Double ', 'Triple '][fl]; let n = ''; if (fl && sp >= 2) n = mul + (front ? 'Front Cork ' : 'Cork ') + sp * 180; else if (fl) n = mul + (front ? 'Frontflip' : 'Backflip') + (sp ? ' 180' : ''); else if (sp) n = 'Air ' + sp * 180;
    let p = 300 + SPINP[sp] + FLIPP[fl] * (front ? 1.1 : 1); if (fl && sp >= 2) p *= 1.4; const real = sp > 0 || fl > 0 || gs.length > 0; if (gs.length) { n = (n ? n + ' ' : '') + gs.join(' + ') + (n ? '' : ' Air'); p += gs.length * 130 + gt * 220; } if (!n) n = 'Straight Air';
    return { n, p: p + S.air * 60, real, sp, fl, front, gs, gt };
  };
  SF.lined = function (S) { const f = Math.abs(near(S.flip, TAU)), s = Math.abs(near(S.spin, PI)); return f < P.CLEAN_F && s < P.CLEAN_S ? 2 : f < P.CRASH_F && s < P.CRASH_S ? 1 : 0; }; // 0 = no good, 1 = you'd wobble, 2 = lined up

  // ---- turns: from where the rail bites to where it lets go ----
  function turns(S) {
    const g = S.seg, e = S.edge, sg = e > 0.3 ? 1 : e < -0.3 ? -1 : 0;
    if (g) { g.a += S.dpsi; g.lo = Math.min(g.lo, S.q); g.hi = Math.max(g.hi, S.q); g.t += DT; g.back = Math.min(g.back, S.psi); if (S.foamT > 0) g.foam = 1; if (sg === g.sg || (sg === 0 && Math.abs(e) > 0.12)) return; S.seg = null; done(S, g); }
    if (sg && S.mode === 'ride') S.seg = { sg, p0: S.psi, q0: S.q, v0: S.v, a: 0, lo: S.q, hi: S.q, t: 0, back: S.psi, lip: S.hitT < 0.25 ? S.hitP : 0, tau: S.tau, foam: 0 };
  }
  function done(S, g) {
    const a = Math.abs(g.a), sp = g.v0 / S.P, near0 = g.tau > -1.7; if (S.tube > 0.4) return;
    const grade = (k) => k > 1 ? 2 : k > 0.42 ? 1 : 0;
    if (g.sg < 0) {
      if (g.back < -2.05 && a > 1.7) { S.lastCut = 0; return move(S, 'Cutback', WORTH.Cutback + 60 * clamp(-g.back - 2.05, 0, 1), grade((sp - 0.85) * 1.6 + (a - 1.7) * 0.4)); }
      if (g.lip && a > 0.95) return move(S, 'Off the lip', WORTH['Off the lip'] + 130 * clamp(g.lip - 0.6, 0, 1), grade((g.lip - 0.45) * 0.9 + (sp - 1) * 0.8 + (near0 ? 0.25 : 0)));
      if (g.hi > 0.7 && a > 1.0 && a / g.t > 1.7) return move(S, 'Snap', WORTH.Snap, grade((a - 1) * 0.6 + (sp - 1) * 0.9 + (near0 ? 0.25 : 0)));
      if (g.hi > 0.42 && a > 1.0) return move(S, 'Carve', WORTH.Carve, grade((a - 1) * 0.7 + (sp - 1) * 0.9));
    } else {
      if (g.p0 < -1.7 && a > 1.3 && S.lastCut < 2.6) { S.lastCut = 9; if (g.foam || g.tau > -0.6) return move(S, 'Roundhouse', WORTH.Roundhouse, grade(0.5 + (sp - 0.8) * 0.7 + (g.foam ? 0.35 : 0))); }
      if (g.lo < 0.34 && a > 0.95 && g.p0 < 0) return move(S, 'Bottom turn', WORTH['Bottom turn'], grade((a - 0.9) * 0.6 + (sp - 1) * 1.2));
    }
  }

  function toAir(S, W, rampy) {
    const t = S.t, up = Math.max(0, S.v * Math.sin(S.psi)), vu = clamp(P.POP + P.POP_V * up + P.POP_LOAD * S.load + (rampy ? 0.7 : 0), 4.2, 7), p0 = SF.point(W, t, S.x, S.vv, [0, 0, 0]), vx = Math.max(S.v * Math.cos(S.psi) * 0.96, S.P * 1.02);
    surf(W, t, S.x, Math.min(S.vv, VS(0.95)), K); S.n0 = K.n.slice(); S.f0 = Math.atan2(Math.sin(S.psi) * P.KAP, Math.cos(S.psi));
    // where it comes down is worked out now: the upper face, or on top of the foam, wherever the wave has got to by then. Nothing can move it, so what is left is the landing
    let T = 2 * vu / P.GA, x = 0, v = VS(0.7), q = [0, 0, 0]; for (let i = 0; i < 6; i++) { x = S.x + vx * T; const tt = t + T, b = W.b(tt, x); v = VS(b > 3.4 ? lerp(0.7, 0.30, smooth(3.4, 4.6, b)) : 0.7); SF.point(W, tt, x, v, q); T = (vu + Math.sqrt(Math.max(0.2, vu * vu + 2 * P.GA * (p0[2] - q[2])))) / P.GA; }
    surf(W, t + T, x, v, K2); S.n1 = K2.n.slice();
    S.vx = vx; S.vy = vu; S.vs = (q[1] - p0[1]) / T; S.s = p0[1]; S.y = p0[2]; S.ld = { t: T, x, s: q[1], y: q[2], v }; S.airT = T; S.mode = 'air'; S.tm = 0; S.air = 0; S.spin = S.flip = S.ws = S.wf = 0; S.grab = ''; S.grabs = {}; S.near = 0; S.hi = 0; S.popT = 0; S.seg = null; S.edge *= 0.3; S.tube = 0; S.kx = S.ky = 0; S.vIn = S.v; S.rampy = rampy;
    ev(S, { t: 'air', pop: rampy ? 2 : 1, T });
  }
  function land(S, W) {
    const still = (w) => Math.max(0, Math.abs(w) - 200 / DEG) * 0.115; // touching down with the turn still going full speed counts as that much further off: let go in time and it's nothing
    const fe = Math.abs(near(S.flip, TAU)) + still(S.wf) * 0.6, se = Math.abs(near(S.spin, PI)) + still(S.ws), into = Math.max(0, -S.vy);
    S.vv = S.ld.v; S.q = QV(S.vv); S.x = S.ld.x; S.mode = 'ride'; S.tm = 0;
    if (fe > P.CRASH_F || se > P.CRASH_S) return fall(S, fe > P.CRASH_F ? (Math.abs(S.flip) > PI * 0.35 && Math.sign(near(S.flip, TAU)) === -Math.sign(S.flip) ? 'under' : 'over') : 'side');
    const q = fe < P.CLEAN_F * 0.45 && se < P.CLEAN_S * 0.45 ? 2 : fe < P.CLEAN_F && se < P.CLEAN_S ? 1 : 0, j = SF.judge(S), a = award(S, j.n, j.p, j.fl + '|' + j.sp + '|' + (j.fl || j.sp ? '' : j.gs.join()), q);
    S.flips += j.fl; S.airs++; S.airHi = S.hi; S.v = Math.max(S.P * 1.15, S.vIn * 0.95) * (q ? 1 : 0.86); S.psi = -0.55; S.sq = clamp(into / 9, 0.25, 1); if (!q) S.wob = 0.95; S.spin0 = near(S.spin, PI); S.flip0 = near(S.flip, TAU); S.load = 0; S.grab = ''; S.air = 0;
    ev(S, { t: 'land', n: j.n, q, pts: a.pts, m: a.m, rep: a.rep, into, air: S.tm, j, hi: S.hi }); S.spin = S.flip = 0;
  }

  SF.step = function (S, I) {
    S.ev.length = 0; if (S.over) return; const W = S.W, dt = DT; S.T += dt; S.t += dt; S.tm += dt; S.k++;
    const j = !!I.j, ix = clamp(I.x || 0, -1, 1), iy = clamp(I.y || 0, -1, 1), hit = j && !S.held, up = !j && S.held; S.held = j; S.popT += dt; S.lipT += dt; S.hitT += dt; S.lastCut += dt;
    if (S.wob > 0) S.wob = Math.max(0, S.wob - dt); S.sq *= 1 - 3.6 * dt; if (S.mode !== 'paddle' && S.mode !== 'out' && S.mT > 0 && S.mode !== 'air' && S.tube < 0.5) { S.mT -= dt; if (S.mT <= 0) { S.mT = 0; S.mult = 1; S.combo = 0; } }
    const t = S.t, u = ix * W.dir; // + is toward the wall: up the face
    S.H = W.at(W.H, S.x); S.P = W.at(W.P, S.x); S.hol = W.at(W.hol, S.x); S.tau = W.tau(t, S.x); const open = S.open = W.at(W.op, S.x); S.b = SF.stage(S.tau, S.H, S.hol, open);
    while (S.secI < W.secs.length && S.x + Math.max(6, S.v) * 3.2 > W.secs[S.secI].x0) { const q = W.secs[S.secI++]; if (S.mode !== 'paddle') ev(S, { t: 'sec', k: q.k, x: q.x0 }); else if (q.x0 > S.x + 2) { S.secI--; break; } }

    if (S.mode === 'paddle') {
      // ---- lying on the board, and the wave coming ----
      const want = iy > 0.2 || j ? 1 : 0; S.pad += (want - S.pad) * Math.min(1, 3.5 * dt); S.strk += dt / lerp(2.3, 1.04, S.pad); S.q = QV(S.vv); surf(W, t, S.x, S.vv, K); S.slope = K.th;
      S.lift = smooth(-0.12, 0.42, S.q); const catchIt = S.pad > 0.35 ? 1 : 0; S.limb += ((catchIt * S.lift) - S.limb) * Math.min(1, 4 * dt);
      const rel = (W.c - 2.3 * S.pad) * (1 - S.limb * 0.93); S.s -= rel * dt; if (S.limb > 0.4 && S.q > 0.62) S.s += (S.q - 0.62) * 9 * dt; S.v = S.pad * 1.6 + S.limb * 3.4; S.x += S.limb * 1.6 * dt; S.vv = vFor(W, t, S.x, S.s); S.q = QV(S.vv);
      const was = S.now; S.now = S.lift > 0.42 && S.q < 0.92 && S.tau < 0.1; if (S.now) S.nowT += dt; if (S.now && !was) ev(S, { t: 'ready' });
      if (hit && S.now) { const q = S.nowT < 0.55 && S.pad > 0.6 ? 2 : S.nowT < 1.5 ? 1 : 0; S.mode = 'pop'; S.tm = 0; S.now = false; S.psi = -0.5; S.v = 5; S.popQ = q; const pts = [20, 50, 100][q]; S.score += pts; ev(S, { t: 'pop', q, pts }); }
      else if (S.q > 1.35 || S.tau > 0.12) { ev(S, { t: 'miss', held: j }); const m = S.missed || 0; begin(S, S.n); S.missed = m + 1; return; } // it went under you: the next one is the same, so nothing is lost but the wait
      return;
    }
    if (S.mode === 'out') { S.v = Math.max(2.5, S.v - 2.2 * dt); S.x += S.v * dt; S.edge *= 1 - 4 * dt; S.psi *= 1 - 2 * dt; S.vv += (VS(0.35) - S.vv) * dt; S.q = QV(S.vv); surf(W, t, S.x, S.vv, K); S.slope = K.th; S.tube = 0; S.danger = 0; if (S.tm > 2.4) { const n = S.n + 1; begin(S, n); ev(S, { t: 'next', place: S.W.place, n }); } return; }
    if (S.mode === 'air') return flying(S, W, ix, iy, j, dt);

    // ---- on your feet, on the face ----
    const pop = S.mode === 'pop'; surf(W, t, S.x, S.vv, K); S.slope = K.th; const st = Math.sin(clamp(K.th, 0, PI / 2)), wb = S.wob > 0 ? 0.6 : 1, stall = !pop && iy < -0.35 && !j ? -iy : 0, drive = iy > 0.35 ? iy : 0;
    S.stall += (stall - S.stall) * Math.min(1, 8 * dt); S.drive += (drive - S.drive) * Math.min(1, 6 * dt); S.load = j && !pop ? Math.min(1, S.load + dt / 0.35) : up ? S.load : Math.max(0, S.load - 5 * dt);
    // with your hands off, the board finds the middle of the face and holds a line down it
    const left = open - S.tau, room = pop ? 1 : smooth(0.35, 1.15, left); let want = u * wb; const hold = S.b > 4 ? 0.36 : 0.44; if (Math.abs(u) < 0.08 || pop) { const pd = clamp((hold - S.q) * 1.5, -0.6, 0.6); const m = lerp(1.25, 0.62, room); want = clamp(wrap((pop ? -0.55 : pd) - S.psi) * 1.5, -m, m); } // quicker when the foam is close
    S.edge += (want - S.edge) * Math.min(1, dt * P.EDGE); let dpsi = S.edge * P.TURN / (1 + S.v / P.TURN_V) * dt * (S.stall > 0.5 ? 1.2 : 1);
    // the top: hit the lip and it throws you back down; hold up along it and you ride over the top of it
    const topQ = S.b > 3.9 ? lerp(1.0, 0.80, smooth(3.9, 4.8, S.b) * smooth(0.45, 0.7, S.hol)) : 1.0, climbing = Math.sin(S.psi) > 0;
    if (!pop && S.q >= topQ - 0.10 && climbing) {
      const canFly = topQ > 0.95 && S.tube < 0.3 && S.v * Math.sin(S.psi) > 2.2;
      if (canFly && (up || (j && S.q >= topQ - 0.02))) return toAir(S, W, W.sec(S.x).k === 'ramp');
      if (S.q >= topQ - 0.03) {
        if (S.hitT > 0.5) { S.hitP = S.psi * clamp(S.v / (S.P * 1.25), 0.5, 1.2); if (S.psi > 0.5) ev(S, { t: 'lip', into: S.v * Math.sin(S.psi) }); S.hitT = 0; }
        if (topQ > 0.95 && u > 0.3) { dpsi = -S.psi * 9 * dt; S.fl += dt; } else dpsi = Math.min(dpsi, 0) - 5.2 * dt * smooth(-0.3, 0.6, S.psi);
      }
    }
    const onTop = S.q > topQ - 0.09 && Math.abs(S.psi) < 0.35 && u > 0.3; if (onTop && S.tau > -0.35 && S.tau < 1.1 && S.hol < 0.75) { S.flT = (S.flT || 0) + dt; } else if (S.flT > 0) { if (S.flT > 0.5) { S.psi = Math.min(S.psi, -0.5); S.sq = 0.6; move(S, 'Floater', WORTH.Floater + 60 * Math.min(1.7, S.flT), S.flT > 1.3 ? 2 : 1); } S.flT = 0; }
    if (S.flT > 1.7) dpsi = -4 * dt; // the lip comes down, and you with it
    // turned back at the foam: it throws the board round, as it does in a roundhouse, so long as you aren't still steering into it
    const reb = !pop && S.psi < -0.8 && left < 0.75 && u > -0.25 ? smooth(0.75, 0.3, left) : 0; S.rebT = reb ? 0.6 : Math.max(0, (S.rebT || 0) - dt); if (reb) dpsi = Math.max(dpsi, lerp(dpsi, 6.5 * dt, reb));
    // holding the climb points you up the wave, never back at the foam; the closer the foam, the more of it goes along the wave
    const top = lerp(0.85, 1.7, room), capped = !pop && S.psi + dpsi > top && !reb; if (capped) dpsi = Math.min(dpsi, Math.max(top - S.psi, -5.5 * dt));
    // being saved is free, but it doesn't pay: if the wave had to turn you because you weren't, the multiplier is gone and what you do in the next second is sketchy. Otherwise riding blind beside the foam would be the best way to score
    if (!pop && room < 0.55 && ((capped && u > 0.3) || (reb && u < 0.3) || (Math.abs(u) < 0.08 && S.psi > 1.15))) { S.aidT = (S.aidT || 0) + dt; if (S.aidT > 0.1) { if (!(S.aid > 0) && S.mult > 1) { S.mult = 1; S.mT = 0; S.combo = 0; ev(S, { t: 'saved' }); } S.aid = 1.2; } } else { S.aidT = 0; S.aid = Math.max(0, (S.aid || 0) - dt); }
    S.psi += dpsi; S.dpsi = dpsi; if (S.psi < -PI - 0.25) S.psi += TAU; else if (S.psi > 2.0) S.psi = 2.0;

    // speed: the wave pushes you toward a pace that depends on where you are on it, the drop adds, the climb takes away, good turns pump
    const ahead = -S.tau, pw = ahead < 0.3 ? 1.5 : ahead < 1.15 ? lerp(1.5, 1.04, (ahead - 0.3) / 0.85) : ahead < 3 ? lerp(1.04, 0.72, (ahead - 1.15) / 1.85) : lerp(0.72, 0.5, clamp((ahead - 3) / 4, 0, 1)), face = smooth(-0.35, 0.18, S.q);
    let vt = S.P * pw * lerp(0.42, 1, face) * (1 + 0.07 * S.drive + 0.05 * S.load) * lerp(1, 0.40, S.stall); const a = Math.abs(wrap(S.psi)), sn = Math.sin(S.psi), cs = Math.cos(S.psi);
    let acc = P.K * vt * vt - P.K * S.v * S.v * (S.stall > 0.2 ? 1 + S.stall * 0.9 : 1) - P.GS * st * sn - 1.1 * Math.abs(S.edge) * smooth(9, 15, S.v);
    acc += Math.abs(S.edge) * (S.edge > 0 ? smooth(0.55, 0.1, S.q) : smooth(0.5, 0.85, S.q)) * 2.6 * smooth(S.P * 2, S.P * 1.2, S.v); if (S.boost > 0) { S.boost -= dt; acc += 9; }
    if (W.sec(S.x).k === 'end' && a < 1) acc += 1.5;
    // the breath of the wave: if you're pointing out and not holding back, the water rushing up behind you always carries you clear in time
    const out = a < 1.05 && S.stall < 0.25; if (out && left < 0.8) { const need = Math.max(S.P, W.at(W.P, S.x + 5), W.at(W.P, S.x + 11)) * lerp(1.45, 1.14, clamp(left / 0.8, 0, 1)) / Math.max(0.5, cs); if (S.v < need) acc += (need - S.v) * 11; }
    S.v = clamp(S.v + acc * dt, 3.0, S.P * 2.25); if (S.wob > 0) S.v *= 1 - 0.22 * dt; const vx = S.v * cs; S.x += vx * dt; S.vx = vx; S.dist += Math.max(0, vx) * dt; S.top = Math.max(S.top, S.v); S.yaw = Math.atan2(S.v * sn * P.KAP - 0.16 * W.c, S.v * cs);
    let dq = S.v * sn * P.KAP; if (S.b > 3.3 && S.b < 6.2 && S.q < 0.22 && S.hol > 0.5) dq += (0.22 - S.q) * 7; if (S.q < -0.15) dq += (-0.15 - S.q) * 4; // water is always being drawn up the face
    S.vv += dq / K.m * dt; const lim = VS(topQ), lo = VS(-0.42); if (S.vv > lim) { S.vv = lim; if (S.tube > 0.5 && climbing) { S.tubeAid = 1; if (S.wob <= 0) { S.wob = 0.5; S.v *= 0.93; } S.psi = Math.min(S.psi, 0.05); } } if (S.vv < lo) S.vv = lo; S.q = QV(S.vv);
    if (pop) { if (S.tm > 0.7) { S.mode = 'ride'; S.tm = 0; S.v = Math.max(S.v, S.P * [1.0, 1.12, 1.25][S.popQ]); if (!S.popQ) S.wob = 0.6; } }

    // in the barrel
    const cov = S.hol > 0.6 ? smooth(4.1, 4.9, S.b) * smooth(6.35, 6.1, S.b) * smooth(-0.22, -0.02, S.q) : 0; S.tube += (cov - S.tube) * Math.min(1, 14 * dt);
    if (S.tube > 0.55) { S.tubeNow += dt; S.tubeT += dt; if (S.aid > 0) S.tubeAid = 1; S.deepT = Math.max(S.deepT, S.tau / open); if (!S.in && S.tubeNow > 0.22) { S.in = true; S.tubeN = (S.tubeN || 0) + 1; ev(S, { t: 'in' }); } if (S.in && S.mT > 0) S.mT = Math.max(S.mT, 2); }
    else if (S.tubeNow > 0 && S.tube < 0.3) { // paid by the time spent inside: a dip in and out is worth little
      const T = S.tubeNow; if (S.in) { S.tubeBest = Math.max(S.tubeBest, T); const k = smooth(0.2, 1.3, T); move(S, 'Barrel', S.tubeAid ? WORTH.Barrel * k : (WORTH.Barrel + 350 * Math.min(1, S.deepT)) * k + 330 * Math.min(T, 6), S.tubeAid || T < 0.8 ? 0 : T > 2.4 || (T > 1.5 && S.deepT > 0.8) ? 2 : 1); if (T > 1.3 || S.deepT > 0.8) { S.boost = 0.4; ev(S, { t: 'spit', T }); } } S.tubeNow = 0; S.in = false; S.deepT = 0; S.tubeAid = 0;
    }

    // the foam: brushing it slows you and shakes you; being held in it past the grace takes you. It is always behind you, and gap says how far
    const foam = SF.foamAt(W, t, S.x, S.vv); S.gap = left * S.P; S.danger = clamp(1 - (S.gap - 2) / 8, 0, 1) * (S.tube > 0.4 ? 0.8 : 1);
    if (foam > 0.55 && !onTop) { S.foamT += dt; if (S.foamed <= 0) { ev(S, { t: 'foam' }); S.foamed = 0.8; } if (S.b < 6) { if (!out) S.v = Math.max(S.v - 5 * dt, S.P * 0.95); if (S.q > 0.35) S.vv -= 0.10 * dt; } } else { if (S.foamT > 0.25 && S.b < 5.2 && out) move(S, 'Foam climb', WORTH['Foam climb'], 1); S.foamT = 0; } if (S.foamed > 0) S.foamed -= dt;
    if (S.tau > open) { S.lost = (S.lost || 0) + dt; S.wob = Math.max(S.wob, 0.3); if (S.lost > (reb || S.rebT > 0 ? P.GRACE * 2 : P.GRACE)) return fall(S, S.q < 0 && S.hol > 0.6 ? 'lip' : 'deep'); } else S.lost = 0;
    turns(S);
    if (S.x > W.len - 6) { S.mode = 'out'; S.tm = 0; S.waves++; for (const k in S.hist) S.hist[k] *= 0.5; S.tube = 0; const pts = Math.round((150 + 50 * Math.min(8, S.n)) * 1); S.score += pts; S.mT = Math.max(S.mT, 4); ev(S, { t: 'end', pts, n: S.n }); }
  };

  function flying(S, W, ix, iy, j, dt) {
    S.air += dt; S.v = Math.hypot(S.vx, S.vy); S.vy -= P.GA * dt; S.x += S.vx * dt; S.s += S.vs * dt; S.y += S.vy * dt; S.ld.t = Math.max(0, S.airT - S.air); S.dist += S.vx * dt; S.hi = Math.max(S.hi, S.y - S.ld.y); S.gap = (S.open - S.tau) * S.P; S.danger = 0; S.q = 1;
    const tl = S.ld.t, grabbing = j && S.air > 0.16, k = grabbing ? 1.06 : 1, jx = Math.abs(ix) > 0.12 ? ix : 0, jy = Math.abs(iy) > 0.3 && S.airT > 0.95 ? iy : 0, tS = jx * P.SPIN * k, tF = jy * P.FLIP * k * (jx ? 0.94 : 1);
    // a key you were already holding on the way up is still the turn, not a spin (or the speed, not a flip): it counts once you've let go of it and pressed again
    if (S.air < 0.02 && !S.kx) { S.kx = Math.abs(ix) > 0.12 ? Math.sign(ix) : 9; S.ky = Math.abs(iy) > 0.3 ? Math.sign(iy) : 9; } if (S.kx !== 9 && (Math.abs(ix) < 0.12 || Math.sign(ix) !== S.kx)) S.kx = 9; if (S.ky !== 9 && (Math.abs(iy) < 0.3 || Math.sign(iy) !== S.ky)) S.ky = 9;
    // hold to turn. Let go and it carries on to the landing it was already on its way to: the nearest half turn of a spin, and a flip that is a third of the way round finishes
    const help = S.o.first && S.n === 0 ? 1.3 : 1, ease = (rot, ww, tgt, mod, on, k, mx, r) => {
      if (Math.abs(tgt) > 0.05) return ww + (tgt - ww) * Math.min(1, P.ROT_IN * dt);
      const g = (rot + ww * 0.10) / mod, e = Math.sign(g) * Math.floor(Math.abs(g) + on) * mod - rot; return ww + (clamp(e * k, -mx, mx) * help - ww) * Math.min(1, r * dt);
    };
    S.ws = ease(S.spin, S.ws, S.kx === 9 ? tS : 0, PI, 0.5, P.LET_K, P.LET_S, P.LET_R); S.wf = ease(S.flip, S.wf, S.ky === 9 ? tF : 0, TAU, 0.67, 8, P.FLIP * 1.05, 9); S.spin += S.ws * dt; S.flip += S.wf * dt; S.load *= 1 - 5 * dt;
    if (grabbing) { if (!S.grab) { S.grab = iy > 0.3 ? 'Nose' : iy < -0.3 ? 'Tail' : ix < -0.3 ? 'Stalefish' : ix > 0.3 ? 'Melon' : S.airs % 2 ? 'Mute' : 'Indy'; ev(S, { t: 'grab', k: S.grab }); } S.grabs[S.grab] = (S.grabs[S.grab] || 0) + dt; } else S.grab = '';
    const hs = Math.floor((Math.abs(S.spin) + 0.35) / PI) + 2 * Math.floor((Math.abs(S.flip) + 0.5) / TAU); if (hs > S.near) { S.near = hs; ev(S, { t: 'rot', n: hs }); }
    if (S.air >= S.airT) land(S, W);
  }

  // ---------- where the board is, in the world ----------
  const wld = (W, a) => [-W.dir * a[1], a[2], -a[0]], nrm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const turnAbout = (v, k, a) => { const c = Math.cos(a), s = Math.sin(a), x = crs(k, v), d = dot(k, v) * (1 - c); return [v[0] * c + x[0] * s + k[0] * d, v[1] * c + x[1] * s + k[1] * d, v[2] * c + x[2] * s + k[2] * d]; };
  SF.where = function (S) {
    const W = S.W, t = S.t;
    if (S.mode === 'air') {
      const p = wld(W, [S.x, S.s, S.y]), e = smooth(0.05, 0.85, S.air / S.airT); let n = nrm(wld(W, [0, 1, 2].map((i) => lerp(S.n0[i], S.n1[i], e) + (i === 2 ? Math.sin(e * PI) * 0.9 : 0)))); const yw = lerp(S.f0, -0.5, e), y = lerp(S.f0 * 0.8, -0.35, e), up = Math.sin(clamp(S.air / 0.4, 0, 1) * PI) * 0.34; for (let i = 0; i < 3; i++) p[i] += n[i] * up; // clear of the lip as it leaves
      let f = nrm(wld(W, [Math.cos(yw), 0.25 * e, Math.sin(y)])); f = nrm([0, 1, 2].map((i) => f[i] - n[i] * dot(f, n))); let r = crs(f, n);
      if (S.flip) { n = turnAbout(n, r, -S.flip); f = turnAbout(f, r, -S.flip); } if (S.spin) f = turnAbout(f, n, -S.spin); return { p, n: nrm(n), f: nrm(f) };
    }
    const lying = S.mode === 'paddle'; surf(W, t, S.x, S.vv, K2); const p = wld(W, SF.point(W, t, S.x, S.vv, pa)), n = wld(W, K2.n), tx = wld(W, K2.tx), tv = wld(W, K2.tv); let y = S.yaw;
    if (lying) y = lerp(-PI / 2, -1.25, S.limb); else if (S.mode === 'pop') y = lerp(-1.25, S.yaw, smooth(0, 0.7, S.tm)); const c = Math.cos(y), s = Math.sin(y); let f = [0, 1, 2].map((i) => tx[i] * c + tv[i] * s);
    if (S.sq > 0.02 && S.spin0) f = turnAbout(f, n, -S.spin0 * S.sq); return { p, n, f: nrm(f) };
  };

  // ---------- someone to try it: skill 0 only stands up and holds on, up to 1 does everything. B remembers its plan ----------
  SF.bot = function (S, skill, B) {
    const W = S.W, I = { x: 0, y: 0, j: false }; B = B || {}; const d = W.dir;
    if (S.mode === 'paddle') { B.p = null; I.y = 1; I.j = S.now && S.nowT > 0.12 + (1 - skill) * 0.4 && !S.held; if (S.now && S.held) I.j = false; return I; }
    if (S.mode === 'pop' || S.mode === 'out' || !skill) return I;
    if (S.mode === 'air') { if (!B.a) { const T = S.airT, q = ((Math.imul(S.k, 2654435761)) >>> 0) / 4294967296, f = T > 1.15 ? 1 : 0, sp = Math.floor((T - 0.25) * skill * 2.35); B.a = q < 0.3 * skill && f ? { f: q < 0.12 ? 1 : -1, s: 0 } : { f: 0, s: sp * (q < 0.65 ? 1 : -1) }; B.g = q > 0.45; } if (S.air < 0.03) return I; const p = B.a, rf = p.f * TAU - S.flip, rs = p.s * PI - S.spin; if (Math.abs(rf) > 1.15 && Math.sign(rf) === Math.sign(p.f)) I.y = Math.sign(rf); if (Math.abs(rs) > 1.1 && Math.sign(rs) === Math.sign(p.s)) I.x = Math.sign(rs); I.j = B.g && S.ld.t > 0.3; return I; }
    B.a = null; const k = W.sec(S.x).k, nx = W.sec(S.x + S.v * 0.8).k, open = S.open; let go = null;
    if (k === 'barrel' && S.hol > 0.8) { const want = open * lerp(0.35, 0.72, skill), sec = W.sec(S.x); const leave = sec.x1 - S.x < 14 || S.tubeNow > lerp(1, 3.4, skill); if (S.tau < want - 0.12 && !leave) I.y = -1; else if (S.tau > want + 0.1 || leave) I.y = 1; const e = 0.34 - S.q; I.x = clamp((clamp(e * 2, -0.6, 0.6) - S.psi) * 2, -1, 1) * d; return I; }
    // up and down the face: aim up from the bottom, hit the top, come down; a cutback when the wave goes slow; an air off a ramp
    if (!B.p) B.p = 'down'; const left = (open - S.tau) * S.P;
    if (B.p === 'cut') { if (S.psi > -2.5 && left > 7 && S.tm - B.t0 < 1.6) { I.x = -d; return I; } B.p = 'round'; }
    if (B.p === 'round') { if (S.psi < -0.35 && S.psi > -PI - 0.2) { I.x = d; return I; } B.p = 'up'; }
    if (k === 'fat' && skill > 0.4 && B.p !== 'run' && W.sec(S.x + 10).k === 'fat') { if (S.tau < -1.15 && S.q > 0.4) { B.p = 'cut'; B.t0 = S.tm; I.x = -d; return I; } I.y = 1; I.x = clamp((clamp((0.72 - S.q) * 2, -0.5, 0.5) - S.psi) * 2, -1, 1) * d; return I; }
    if (left < 5) { B.p = 'run'; } if (B.p === 'run') { I.y = 1; I.x = clamp((clamp((0.5 - S.q) * 2, -0.5, 0.5) - S.psi) * 2, -1, 1) * d; if (left > 9) B.p = 'down'; return I; }
    if (B.p === 'down') { I.x = S.psi > -0.75 ? -d : 0; if (S.q < 0.22) B.p = 'up'; }
    if (B.p === 'up') { const steep = lerp(0.8, 1.35, skill), fly = (nx === 'ramp' || k === 'ramp') && skill > 0.5; I.x = S.psi < steep ? d : 0.12 * d; I.j = fly && S.psi > 0.3; if (S.hitT < 0.1 || (S.q > 0.9 && S.psi < 0.3)) { B.p = nx === 'fat' && skill > 0.4 && S.tau < -1.2 ? 'cut' : 'down'; B.t0 = S.tm; } if (S.q > 0.7 && k === 'fat' && S.tau < -1.5 && skill > 0.4) { B.p = 'cut'; B.t0 = S.tm; } }
    return I;
  };

  root.SF = SF; if (typeof module !== 'undefined') module.exports = SF;
})(typeof window !== 'undefined' ? window : globalThis);
