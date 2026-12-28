/*
 * Dark Splash's Locker: how its looks are drawn. Who may see it, what is owned, the odds and the screen are ../lockerkit.js; the
 * names and rarities are ../shop/catalog/hush-pools.js (a look's number is its place in that list). Fetched by ../gameshop.js
 * (data-looks) for someone who may see it; it hooks in through window.SplashLooks (set up in figures.js, which asks it for the
 * suit, `suit`, and for what a swimmer carries, `carry`; index.html asks it what is worn, `wire` and `parse`).
 *
 * LOOKS ONLY:
 *   - a swimmer is the same size, stands on the same spot and moves the same way in all of them. Nothing here makes a noise: the
 *     monster is blind, and what it hears is worked out in index.html, which knows nothing about looks
 *   - the lights glow, but they light nothing: not the way across, not the monster. What you can see in the dark is the same for all
 *   - every outfit is mostly the swimmer's own colour from behind, and keeps a pale strip, so a friend at the edge of the light is
 *     as easy to find and to tell apart as in the plain suit
 *   - no hat is wider than the shoulders or taller than a head, so none gets between you and the next tile
 */
(function () {
  'use strict';
  const LK = window.SplashLooks, GAME = LK && LK.game, T3 = window.THREE, MK = window.MK; if (!window.BackRoomLockerKit || !GAME || !MK || LK.wire) return;
  const FIG = GAME.FIG, H = 1.74, PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, abs = Math.abs, max = Math.max, min = Math.min, floor = Math.floor, hyp = Math.hypot, sm = MK.smooth, clamp = MK.clamp, bump = MK.bump;
  const lerp = (a, b, t) => a + (b - a) * t, pow = (v, e) => (v < 0 ? -Math.pow(-v, e) : Math.pow(v, e)), rng = (s) => () => (s = s * 16807 % 2147483647) / 2147483647;
  const dot = (a, b) => { const v = sin(a * 127.1 + b * 311.7) * 43758.5453; return v - floor(v); };   // a number between 0 and 1 that is always the same for the same two
  // The swimmer's own colour, a shade of it: figures.js finds this pink and swaps it for the colour of whoever wears it (teamMask)
  const TM = (f) => [f, 0, f], own = TM(1);
  const CREAM = '#efe6cf', WHITE = '#e6ede8', INK = '#1b2425', PALE_ = '#cfd8cf', DEEP_ = '#7a5a1c', NAVY = '#20344e', STEEL = '#8c9a99', GOLD = '#d3a23c', STRAW = '#cfae6c', RUBBER = '#f2b21d', GLASS = '#2c5a62';
  // the clock everything that glows or swings on its own goes by (slow for someone who asked for less motion); the Locker's small pictures all stop at one moment
  let still = null; const uT = { get value() { return still != null ? still : performance.now() / 1000 % 3600 * (GAME.reduced ? 0.15 : 1); } };
  let KIT = null;

  // ---------------------------------------------------------------- glow that moves
  // modelkit's `surf` says what each point is: rough, whose colour, glow. A glow of 10 or more is one that moves: the tens say how
  // (10 stars that twinkle, 20 rings running out from the chest, 30 static, 40 light through water, 50 light that climbs), the rest how strong
  const MOVES = `
    uniform float uT;
    float hs(vec3 c) { return fract(sin(dot(c, vec3(12.98, 78.23, 37.71))) * 43758.5); }
    float dsG(float z, vec3 p) {
      if (z < 10.0) return z; float id = floor(z / 10.0), k = z - id * 10.0;
      if (id < 1.5) { float h = hs(floor(p * 36.0)); return k * (0.35 + 0.65 * pow(0.5 + 0.5 * sin(uT * (0.7 + h) + h * 40.0), 3.0)); }
      if (id < 2.5) { float d = length(p.xy - vec2(0.0, 1.2)); return k * (0.08 + 0.92 * pow(0.5 + 0.5 * sin(d * 44.0 - uT * 2.4), 5.0)) * (1.0 - 0.55 * smoothstep(0.2, 1.1, d)); }
      if (id < 3.5) return k * (0.2 + 0.95 * hs(floor(p * 120.0) + floor(uT * 7.0) * 3.7));
      if (id < 4.5) { float q = sin(p.x * 24.0 + sin(p.y * 17.0 + uT) * 1.7) + sin(p.y * 21.0 + p.z * 11.0 - uT * 0.8 + sin(p.x * 13.0) * 1.5); return k * (0.18 + 0.82 * pow(1.0 - min(1.0, abs(q) * 0.75), 3.0)); }
      return k * (0.35 + 0.65 * pow(0.5 + 0.5 * sin(p.y * 46.0 - uT * 3.4), 2.0));
    }
    void main() {`;
  function lit(m) {
    const old = m.onBeforeCompile, key = m.customProgramCacheKey;
    m.onBeforeCompile = (sh) => { old(sh); sh.uniforms.uT = uT; sh.fragmentShader = sh.fragmentShader.replace('void main() {', MOVES).replace('diffuseColor.rgb * vSurf.z;', 'diffuseColor.rgb * dsG(vSurf.z, vOP);'); };
    m.customProgramCacheKey = () => key() + 'L'; return m;
  }

  // MK.turn wants its outline from the bottom up; these are written from whichever end is easier to read
  const turn = (p, seg, o) => MK.turn(p[0][1] > p[p.length - 1][1] ? p.slice().reverse() : p, seg, o), wheel = (p, seg) => MK.at(turn(p, seg), 0, 0, 0, 0, 0, -PI / 2);

  // ---------------------------------------------------------------- cloth
  // shell(fn, nu, nv, px, o): a piece of cloth made of small squares, each one flat colour, so stripes, letters and tiles are crisp.
  //   fn(u, v): where it is, u from left to right and v from top to bottom as you look at it from outside
  //   px(i, j): the colour of a square (none: a hole), or [colour, rough, glow, how much of the swimmer's own colour]
  //   o: two (it has an inside), loop (u goes all the way round), r (how rough, if px doesn't say)
  function shell(fn, nu, nv, px, o) {
    o = o || {}; const G = [], N = [], P = [], M = [], C = [], S = [], I = [], id = (i, j) => (j * (nu + 1) + i) * 3, w = (i) => (o.loop ? (i + nu) % nu : clamp(i, 0, nu));
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) G.push(...fn(i / nu, j / nv));
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const a = id(w(i - 1), j), b = id(w(i + 1), j), c = id(i, max(0, j - 1)), d = id(i, min(nv, j + 1)), ux = G[b] - G[a], uy = G[b + 1] - G[a + 1], uz = G[b + 2] - G[a + 2], vx = G[d] - G[c], vy = G[d + 1] - G[c + 1], vz = G[d + 2] - G[c + 2];
      const x = vy * uz - vz * uy, y = vz * ux - vx * uz, z = vx * uy - vy * ux, l = hyp(x, y, z) || 1; N.push(x / l, y / l, z / l);
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      let q = px(i, j); if (q == null) continue; if (typeof q === 'string' || typeof q[0] === 'number') q = [q]; const c = MK.rgb(q[0]), s = [q[1] == null ? (o.r == null ? 0.75 : o.r) : q[1], q[3] || 0, q[2] || 0];
      for (const side of o.two ? [1, -1] : [1]) {
        const b = P.length / 3; for (const k of [id(i, j), id(i + 1, j), id(i + 1, j + 1), id(i, j + 1)]) { const t = side < 0 ? -(o.thick || 0.006) : 0; for (let n = 0; n < 3; n++) { P.push(G[k + n] + N[k + n] * t); M.push(N[k + n] * side); } const f = side < 0 ? 0.55 : 1; C.push(c[0] * f, c[1] * f, c[2] * f); S.push(...s); }
        if (side > 0) I.push(b, b + 2, b + 1, b, b + 3, b + 2); else I.push(b, b + 1, b + 2, b, b + 2, b + 3);
      }
    }
    const g = new T3.BufferGeometry(), A = (k, a, n) => g.setAttribute(k, new T3.BufferAttribute(new Float32Array(a), n)); A('position', P, 3); A('normal', M, 3); A('color', C, 3); A('surf', S, 3); g.setIndex(I); return g;
  }
  // The body under the clothes: modelkit's own cross-sections (MK.human), in metres. Between two of them the middle way
  const rows = (L, k, x) => L.map((r) => ({ y: r[0] * H, w: r[1] * k * H, f: r[2] * k * H, b: (r[3] == null ? r[2] : r[3]) * k * H, n: r[4] || 2, x: x ? x(r) * H : 0 }));
  const TORSO = rows([[0.505, 0.088, 0.056, 0.066, 2.3], [0.545, 0.091, 0.057, 0.064, 2.3], [0.60, 0.077, 0.054, 0.048, 2.3], [0.655, 0.0839, 0.0606, 0.053, 2.4], [0.715, 0.0969, 0.0694, 0.0581, 2.6], [0.765, 0.1025, 0.0663, 0.0612, 2.6], [0.802, 0.0953, 0.052, 0.0571, 2.3], [0.826, 0.0721, 0.040, 0.047, 2.1], [0.846, 0.0474, 0.033, 0.040], [0.862, 0.036, 0.030, 0.036]], 1.09);
  const SHX = 0.10352, HPX = 0.05;
  const ARM = (s) => rows([[0.480, 0.0128, 0.0172], [0.494, 0.0142, 0.0178], [0.545, 0.0195, 0.0212, 0.0195], [0.597, 0.0248, 0.0262, 0.0232], [0.627, 0.0235, 0.0238, 0.0245], [0.649, 0.0232, 0.0240, 0.0255], [0.685, 0.0268, 0.0295, 0.029], [0.722, 0.0285, 0.0315, 0.031], [0.761, 0.0335, 0.0355], [0.788, 0.0335, 0.0365], [0.808, 0.0265, 0.0305], [0.820, 0.015, 0.020]], 1.06 * 1.13, (r) => s * (SHX - (r[0] > 0.80 ? (r[0] - 0.80) * 0.85 : 0)));
  const LEG = (s) => rows([[0.050, 0.0195, 0.0215, 0.0235], [0.090, 0.0200, 0.0205, 0.0225], [0.158, 0.0285, 0.0250, 0.0345], [0.211, 0.0335, 0.0285, 0.0425], [0.261, 0.0305, 0.0335, 0.0315], [0.295, 0.0335, 0.0375, 0.032], [0.345, 0.0385, 0.043, 0.038], [0.425, 0.0465, 0.051, 0.048], [0.495, 0.0505, 0.053, 0.057], [0.543, 0.044, 0.048, 0.054]], 1.04 * 1.04, () => s * HPX);
  const at = (R, y) => { let i = 0; while (i < R.length - 2 && R[i + 1].y < y) i++; const a = R[i], b = R[i + 1], t = clamp((y - a.y) / (b.y - a.y), 0, 1), u = t * t * (3 - 2 * t) * 0.5 + t * 0.5, q = {}; for (const k in a) q[k] = lerp(a[k], b[k], u); q.y = y; return q; };
  // a piece that lies on those: a: the angle at its left edge and at its right (front PI / 2, back 3 PI / 2), y: its top and bottom, off: how far out (a number or a function of (angle, y, u, v))
  const on = (R, a, y, off) => (u, v) => { const A = lerp(a[0], a[1], u), Y = lerp(y[0], y[1], v), r = at(R, Y), k = typeof off === 'function' ? off(A, Y, u, v) : off || 0.004, c = cos(A), s = sin(A), e = 2 / r.n; return [r.x + (r.w + k) * pow(c, e), Y, (r.z || 0) + ((s >= 0 ? r.f : r.b) + k) * pow(s, e)]; };
  // the same for a picture on the front (s 1) or the back (s -1) of the body: its squares are as wide everywhere. hw: half its width, x0: its middle
  const panel = (s, hw, y, off, x0) => (u, v) => { const Y = lerp(y[0], y[1], v), r = at(TORSO, Y), x = (x0 || 0) + s * lerp(-hw, hw, u); return [x, Y, s * ((s > 0 ? r.f : r.b) * Math.pow(max(0, 1 - Math.pow(abs(x) / r.w, r.n)), 1 / r.n) + off)]; };
  const ALL = [PI * 1.5 + PI, PI * 0.5], BACK = (w) => [PI * 1.5 + w, PI * 1.5 - w], FRONT = (w) => [PI * 0.5 + w, PI * 0.5 - w];   // (all the way round starts and ends in front)
  // pictures: rows of letters, and small capitals
  const art = (L, p, x0, y0) => (i, j) => { const r = L[j - (y0 || 0)], c = r && r[i - (x0 || 0)]; return c && c !== '.' ? p[c] : undefined; };
  const ABC = { A: '757557', B: '656567', C: '744447', D: '655556', E: '746447', F: '746444', G: '745557', L: '444447', O: '755557', P: '757444', R: '757655', S: '747117', T: '722222', U: '555557', 0: '755557', 2: '717447', 4: '555711', 7: '711222' };
  const word = (s, c) => { const L = ['', '', '', '', '', '']; for (const q of s) for (let j = 0; j < 6; j++) { const n = ABC[q] ? +ABC[q][j] : 0; L[j] += (n & 4 ? 'x' : '.') + (n & 2 ? 'x' : '.') + (n & 1 ? 'x' : '.') + '.'; } return { w: s.length * 4 - 1, px: (x0, y0) => art(L, { x: c }, x0, y0) }; };

  // ---------------------------------------------------------------- which bones carry what (in metres, as MK.human does it)
  const B = { hips: 0, spine: 1, chest: 2, neck: 3, head: 4, shL: 5, elL: 6, haL: 7, shR: 8, elR: 9, haR: 10, thL: 11, knL: 12, ftL: 13, thR: 14, knR: 15, ftR: 16 };
  const wT = (x, y) => {
    y /= H; x /= H; if (y < 0.56) return [0, 1]; if (y < 0.625) { const t = sm(0.56, 0.625, y); return [0, 1 - t, 1, t]; } if (y < 0.72) { const t = sm(0.625, 0.72, y); return [1, 1 - t, 2, t]; }
    if (y > 0.838) { const t = sm(0.838, 0.872, y); return [2, 1 - t, 3, t]; } const t = 0.28 * sm(0.0772, 0.103, abs(x)) * sm(0.75, 0.8, y); return t > 0 ? [2, 1 - t, x > 0 ? 5 : 8, t] : [2, 1];
  };
  const wA = (s) => { const a = s > 0 ? 5 : 8; return (x, y) => { y /= H; if (y > 0.657) return [a, 1]; if (y > 0.617) { const t = sm(0.657, 0.617, y); return [a, 1 - t, a + 1, t]; } const t = sm(0.500, 0.478, y); return [a + 1, 1 - t, a + 2, t]; }; };
  const wL = (s) => { const a = s > 0 ? 11 : 14; return (x, y) => { y /= H; if (y > 0.47) { const t = sm(0.555, 0.47, y); return [0, 1 - t, a, t]; } if (y > 0.307) return [a, 1]; if (y > 0.259) { const t = sm(0.307, 0.259, y); return [a, 1 - t, a + 1, t]; } const t = 0.6 * sm(0.075, 0.045, y); return [a + 1, 1 - t, a + 2, t]; }; };
  const wS = (x, y) => { if (y > 0.95) return wT(x, y); const t = 0.94 * sm(0.95, 0.66, y), u = sm(-0.09, 0.09, x); return [0, 1 - t, 11, t * u, 14, t * (1 - u)]; };   // a skirt: each side goes with its own leg
  const wC = (x, y) => { if (y > 1.05) { const t = sm(1.30, 1.05, y); return [2, 1 - t, 1, t]; } const t = sm(1.05, 0.80, y); return [1, 1 - t, 0, t]; };                                  // a cape: down the back

  // ---------------------------------------------------------------- cuts of cloth
  const wK = (x, y) => { if (y > 0.62) return wS(x, y); const w = wS(x, y), t = 0.92 * sm(0.60, 0.40, y), u = sm(-0.09, 0.09, x); return [0, w[1] * (1 - t), 11, w[3] * (1 - t), 14, w[5] * (1 - t), 12, t * u, 15, t * (1 - u)].slice(0, 10); };   // a long one: below the knee with the shins
  const w4 = (fn) => (x, y) => { const w = fn(x, y), L = []; for (let i = 0; i < w.length; i += 2) if (w[i + 1] > 0.004) L.push([w[i], w[i + 1]]); L.sort((a, b) => b[1] - a[1]); return L.slice(0, 4).flat(); };
  const wP = (x, y) => { const a = 0.9 * sm(0.09, 0.24, abs(x)) * sm(1.50, 1.40, y), t = sm(1.15, 0.98, y); return [x > 0 ? 5 : 8, a, 2, (1 - a) * (1 - t), 1, (1 - a) * t]; };   // over the shoulders: the sides go up with the arms
  const wB = (x, y) => { const a = 0.55 * sm(0.10, 0.22, abs(x)) * sm(1.10, 1.32, y), w = wC(x, y); return [w[0], w[1] * (1 - a), w[2], w[3] * (1 - a), x > 0 ? 5 : 8, a]; };              // a cloak
  // all the way round from the body at y0 down to [w, f, b] at y1; fold: how deep its folds are, n: how many
  const skirt = (y0, y1, to, o) => { o = o || {}; const r = at(TORSO, y0), k = o.off == null ? 0.014 : o.off; return (u, v) => { const A = lerp(ALL[0], ALL[1], u), c = cos(A), s = sin(A), t = Math.pow(v, o.e || 0.75), f = 1 + (o.fold || 0) * sin(A * (o.n || 12)) * sm(0, 0.5, v), b0 = s >= 0 ? r.f : r.b, b1 = s >= 0 ? to[1] : to[2]; return [lerp(r.w + k, to[0], t) * pow(c, 0.9) * f, lerp(y0, y1 + (o.dip ? o.dip(A) : 0), v), lerp(b0 + k, b1, t) * pow(s, 0.9) * f]; }; };
  // over the shoulders: from the neck out and down. L: [y, half width, depth in front, depth behind], top to bottom
  const drape = (L, a, o) => { o = o || {}; const n = L.length - 1; return (u, v) => { const A = lerp(a[0], a[1], u), q = min(n - 1e-6, v * n), i = floor(q), t = q - i, m = (k) => { const p0 = L[max(0, i - 1)][k], p1 = L[i][k], p2 = L[i + 1][k], p3 = L[min(n, i + 2)][k]; return 0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t * t * t); }, c = cos(A), s = sin(A), f = 1 + (o.fold || 0) * sin(A * (o.n || 12)) * sm(0.15, 0.6, v); return [m(1) * pow(c, 0.95) * f, m(0) + (o.dip ? o.dip(A) * sm(0.5, 1, v) : 0), (s >= 0 ? m(2) : m(3)) * pow(s, 0.95) * f]; }; };
  // trimmings that several outfits have. c: the collar's colour
  const collar = (q, c, o) => { o = o || {}; q.put(MK.band(TORSO, (o.lo || 7.6) / 9, (o.hi || 8.7) / 9, o.out || 0.008, { seg: 18 }), c, 0.7, w4(wT)); };
  const buttons = (q, ys, c, x, z) => { for (const y of ys) { const r = at(TORSO, y); q.put(MK.at(MK.ball(0.007, 0.007, 0.004, 7), x || 0, y, r.f + (z || 0.007)), c, 0.3, w4(wT)); } };
  const badge = (q, c, x, y) => { const r = at(TORSO, y); q.put(MK.at(MK.box(0.03, 0.018, 0.005, 0.002), x, y, r.f * Math.sqrt(max(0, 1 - (x / r.w) * (x / r.w))) + 0.010, 0, x * 3, 0), c, 0.35, 'chest'); };
  const piece = (q, g, w) => q.add(g, typeof w === 'function' ? w4(w) : w == null ? w4(wT) : w);
  const armband = (q, y0, y1, c, out) => { for (const s of [-1, 1]) q.put(MK.band([at(ARM(s), y1 * H), at(ARM(s), y0 * H)], 0, 1, out || 0.006, { seg: 12 }), c, 0.6, s > 0 ? wA(1) : wA(-1)); };
  const cuffs = (q, c) => armband(q, 0.515, 0.497, c, 0.005);
  const shorts = (o, c, trim, len, belt) => { o.bottom = { kind: 'shorts', c, trim, len: len || 0.17, flare: 1.02, belt }; };
  const noLegs = (o) => { o.legs = null; };

  const DUCK = ['..www.....', '.wwwww....', '.wewww....', 'bbwwww...w', 'bbwwww..ww', '..wwwwwwww', '.wwwddddww', '.wwwwdddw.', '..wwwwwww.'];

  // ---------------------------------------------------------------- outfits
  // set(o): changes what MK.human makes; more(q, J, det): what goes on top. hip: how much further out the light and the charm hang (x, z, x, z) and how much lower
  const OUT = [null,
    { // 1 Pool Attendant Polo
      hip: [0.015, 0.01, 0.01, 0.022], set(o) { o.top = { kind: 'tee', c: own, sleeve: own, cuff: WHITE, tuck: false }; shorts(o, NAVY, WHITE, 0.16); noLegs(o); o.socks = { c: WHITE, h: 0.30 }; o.shoes = { c: WHITE, sole: '#b8c4be', trim: own }; },
      more(q) { q.strips(); collar(q, WHITE, { lo: 7.4, hi: 8.75, out: 0.011 }); piece(q, shell(on(TORSO, FRONT(0.12), [1.44, 1.29], 0.007), 3, 9, (i, j) => (i === 1 ? WHITE : TM(0.8)))); buttons(q, [1.40, 1.35, 1.31], INK, 0, 0.012); badge(q, GOLD, -0.075, 1.345);
        const w = word('POOL', WHITE), px = w.px(1, 1); piece(q, shell(panel(-1, 0.125, [1.262, 1.150], 0.006), 17, 8, px), 2); }
    },
    { // 2 Faded Swim Trunks
      set(o) { o.top = { kind: 'tank', c: own, trim: PALE_, tuck: true }; shorts(o, own, CREAM, 0.20); noLegs(o); o.shoes = { c: TM(0.7), sole: CREAM }; },
      more(q) { q.strips(); for (const s of [-1, 1]) piece(q, shell(on(LEG(s), ALL, [0.905, 0.605], (A, y) => 0.020 + 0.055 * (0.905 - y)), 36, 15, (i, j) => { const c = floor(i / 9), y = j - (c % 2 ? 6 : 1), L = ['.xx.xx.', 'xxxxxxx', 'x.xxx.x', '..x.x..', '...x...', '..xx...', '..x....']; return j === 14 ? CREAM : (L[y] || '')[i % 9 - 1] === 'x' ? MK.mix(CREAM, '#9db4b4', 0.15 + 0.35 * dot(i, j)) : TM(0.74 + 0.16 * dot(c, j + s) + 0.014 * j); }, { r: 0.85 }), wL(s));
        for (const s of [-1, 1]) q.put(MK.tube([[s * 0.004, 0.955, 0.112], [s * 0.02, 0.92, 0.125], [s * 0.014, 0.875, 0.128]], 0.0035, 5, { sub: 2 }), CREAM, 0.8, 'hips'); q.put(MK.band([q.T0(0.556, 0.1005, 0.0655, 0.071), q.T0(0.578, 0.0965, 0.065, 0.0675)], 0, 1, 0.004, { seg: 18 }), CREAM, 0.85, 'hips'); }
    },
    { // 3 Rubber Sandal Set
      hip: [0.015, 0.01, 0.01, 0.022], set(o, c) { o.top = { kind: 'tee', c: own, sleeve: own, tuck: false }; shorts(o, '#59646a', PALE_, 0.19); noLegs(o); o.socks = { c: WHITE, h: 0.42 }; o.shoes = { c: WHITE, sole: RUBBER }; },
      more(q, J) { q.strips(); collar(q, TM(0.75), { lo: 8.2, hi: 8.8, out: 0.005 });
        for (const s of [-1, 1]) { const ft = s > 0 ? 'ftL' : 'ftR', x = s * HPX * H; q.put(MK.at(MK.box(0.108, 0.034, 0.285, 0.016, 2), x, 0.017, 0.042), RUBBER, 0.45, ft); q.put(MK.at(MK.box(0.112, 0.010, 0.290, 0.005), x, 0.013, 0.042), '#b4541e', 0.5, ft);
          q.put(MK.at(MK.loft([{ z: 0.055, w: 0.056, f: 0.050, b: 0.02 }, { z: 0.075, w: 0.057, f: 0.049, b: 0.02 }, { z: 0.125, w: 0.054, f: 0.036, b: 0.02 }], { axis: 'z', seg: 14, sub: 2 }), x, 0.036, 0), RUBBER, 0.4, ft); q.put(MK.at(MK.ball(0.012, 0.004, 0.012, 8), x, 0.085, 0.088, 0.25), WHITE, 0.4, ft); }
        piece(q, shell(panel(-1, 0.080, [1.300, 1.160], 0.006), 12, 11, art(DUCK, { w: RUBBER, b: '#e0631c', e: INK, d: '#d99a12' }, 1, 1)), 2); }
    },
    { // 4 Towel Wrap Cape
      cape: 1, hip: [0.02, 0, 0.13, 0.03], set(o) { o.legs = [INK, INK]; },
      more(q, J, det) { q.strips(); q.belt(); const N = 26;
        piece(q, shell(drape([[1.478, 0.080, 0.05, 0.078], [1.43, 0.168, 0.06, 0.118], [1.34, 0.205, 0.05, 0.150], [1.20, 0.205, 0.05, 0.165], [1.05, 0.200, 0.05, 0.182], [0.88, 0.205, 0.05, 0.205], [0.72, 0.215, 0.05, 0.232]], BACK(1.42), { fold: 0.035, n: 9 }), 22, N, (i, j) => (j >= N - 2 ? ((i + j) % 2 ? CREAM : undefined) : j === N - 3 || j === N - 7 ? CREAM : j > N - 7 || (j > 11 && j < 14) ? CREAM : TM((j + (i % 2) * 0.4) % 2 < 1 ? 1 : 0.86)), { two: 1, r: 0.95 }), wB);
        q.put(MK.at(MK.ball(0.030, 0.024, 0.022, 10), 0, 1.440, 0.082), TM(0.95), 0.95, 'chest'); for (const s of [-1, 1]) { q.put(MK.tube([[s * 0.095, 1.475, -0.02], [s * 0.090, 1.462, 0.045], [s * 0.03, 1.440, 0.082]], [0.020, 0.020, 0.014], 7, { sub: 3 }), own, 0.95, w4(wT)); q.put(MK.tube([[s * 0.008, 1.436, 0.092], [s * 0.026, 1.395, 0.128], [s * 0.034, 1.34, 0.132]], [0.013, 0.019, 0.023], 7, { sub: 3 }), (x, y) => (y < 1.355 ? CREAM : TM(0.95)), 0.95, 'chest'); } }
    },
    { // 5 Lifeguard Whistle Vest
      set(o) { o.top = { kind: 'tee', c: WHITE, sleeve: WHITE, cuff: own, tuck: true }; shorts(o, own, WHITE, 0.16); noLegs(o); o.shoes = { c: own, sole: WHITE }; },
      more(q) { const V = (i, j, nu, nv) => (j === 0 || j === nv - 1 ? TM(0.7) : own);
        piece(q, shell(on(TORSO, ALL, [1.425, 0.985], (A, y) => 0.016 + 0.006 * bump(y - 1.05, 0.06)), 40, 26, (i, j) => { if (i < 2 || i > 37) return null; if (j < 5 && ((i > 5 && i < 12 + j) || (i > 27 - j && i < 34))) return j === 4 && i > 11 && i < 28 ? undefined : null; return j === 20 || j === 21 ? PALE_ : V(i, j, 40, 26); }, { r: 0.7 }), wT);
        piece(q, shell(panel(-1, 0.075, [1.305, 1.155], 0.023), 9, 9, (i, j) => ((i > 2 && i < 6) || (j > 2 && j < 6) ? WHITE : undefined)), 2); q.strips(); for (const y of [1.06, 1.16, 1.26]) q.put(MK.at(MK.box(0.055, 0.012, 0.010, 0.003), 0, y, at(TORSO, y).f + 0.022), INK, 0.4, w4(wT));
        q.put(MK.tube([[0.075, 1.475, -0.035], [0.083, 1.455, 0.045], [0.050, 1.38, 0.122], [0.012, 1.315, 0.146], [-0.050, 1.38, 0.122], [-0.083, 1.455, 0.045], [-0.075, 1.475, -0.035]], 0.0045, 5, { sub: 3 }), RUBBER, 0.6, w4(wT));
        q.put(MK.at(wheel([[0, 0.013], [0.021, 0.013], [0.024, 0.009], [0.024, -0.009], [0.021, -0.013], [0, -0.013]], 14), 0.010, 1.283, 0.152), STEEL, 0.15, 'chest'); q.put(MK.at(MK.box(0.022, 0.016, 0.045, 0.004), 0.010, 1.298, 0.175), STEEL, 0.15, 'chest'); }
    },
    { // 6 Tiled Floor Jumpsuit
      set(o) { o.top = { kind: 'long', tuck: true, c: WHITE, sleeve: WHITE }; o.bottom = { kind: 'tights', c: WHITE }; o.legs = [WHITE, WHITE]; o.shoes = { c: INK, sole: WHITE, high: 1 }; },
      more(q, J, det) { const T = (k) => (i, j) => { if (i % 4 === 3 || j % 4 === 3) return null; const a = floor(i / 4), b = floor(j / 4), d = dot(a + k * 9, b + 3); return d > 0.86 ? ['#22302f', 0.12] : [TM(0.78 + 0.3 * dot(a, b + k)), 0.12]; };
        piece(q, shell(on(TORSO, ALL, [1.455, 0.965], 0.007), 48, 40, T(1)), wT); for (const s of [-1, 1]) { piece(q, shell(on(ARM(s), ALL, [1.385, 0.875], 0.006), 24, 40, T(2 + s)), wA(s)); piece(q, shell(on(LEG(s), ALL, [0.905, 0.165], 0.007), 28, 56, T(5 + s)), wL(s)); }
        q.strips(); q.belt(); collar(q, WHITE, { lo: 7.9, hi: 8.8, out: 0.006 }); }
    },
    { // 7 Chlorine Green Hoodie
      hip: [0.02, 0.01, 0.03, 0.02], set(o) { const G = '#9fdc7a'; o.top = { kind: 'long', tuck: false, c: G, sleeve: own, cuff: TM(0.65) }; o.bottom = { kind: 'pants', c: own }; o.legs = null; o.shoes = { c: WHITE, sole: '#9fdc7a', trim: INK }; },
      more(q) { const G = '#9fdc7a', D = '#6fae52'; piece(q, shell(on(TORSO, ALL, [1.12, 0.865], (A, y, u, v) => 0.024 + 0.024 * sin(v * PI) - 0.018 * sm(0.75, 1, v)), 36, 8, (i, j) => (j > 5 ? (i % 2 ? TM(0.75) : TM(0.6)) : G), { r: 0.9 }), wT);
        q.put(MK.at(MK.loft([{ y: 0.075, w: 0.055, f: 0.012 }, { y: 0.06, w: 0.075, f: 0.020 }, { y: -0.03, w: 0.105, f: 0.022 }, { y: -0.06, w: 0.105, f: 0.014 }], { seg: 16, sub: 2 }), 0, 1.045, 0.120, -0.03), D, 0.9, w4(wT));
        // the hood, down on the back, and its cords
        q.put(MK.blob(18, 12, (d) => { const b = max(0, -d[2]); return [d[0] * (0.128 + 0.012 * d[1]), 1.455 + d[1] * (0.052 + 0.045 * b) - 0.045 * b, -0.055 + d[2] * (0.085 + 0.02 * b)]; }), (x, y, z, nx, ny) => (ny > 0.72 && abs(x) < 0.085 ? D : own), 0.9, w4(wT));
        for (const s of [-1, 1]) { q.put(MK.tube([[s * 0.095, 1.475, -0.02], [s * 0.090, 1.455, 0.05], [s * 0.022, 1.415, 0.098]], [0.030, 0.026, 0.014], 8, { sub: 3 }), own, 0.9, w4(wT)); q.put(MK.tube([[s * 0.030, 1.415, 0.108], [s * 0.040, 1.33, 0.142], [s * 0.038, 1.26, 0.146]], 0.0045, 5, { sub: 2 }), WHITE, 0.8, 'chest'); q.put(MK.at(MK.ball(0.008, 0.012, 0.008, 6), s * 0.038, 1.255, 0.146), STEEL, 0.3, 'chest'); }
        q.strips(); piece(q, shell(panel(-1, 0.080, [1.285, 1.145], 0.011), 12, 11, art(DUCK, { w: own, b: '#f07b1a', e: INK, d: TM(0.7) }, 1, 1)), 2); }
    },
    { // 8 Locker Room Jacket
      hip: [0.02, 0.01, 0.03, 0.02], set(o) { o.top = { kind: 'long', tuck: false, c: own, sleeve: CREAM, cuff: own }; o.bottom = { kind: 'pants', c: INK }; o.legs = null; o.shoes = { c: WHITE, sole: CREAM, trim: own }; },
      more(q) { const R = (n) => (i, j) => (j === 1 || j === n - 2 ? CREAM : own); piece(q, shell(on(TORSO, ALL, [1.10, 0.900], (A, y, u, v) => 0.022 + 0.022 * sin(v * PI) - 0.016 * sm(0.7, 1, v)), 36, 9, (i, j) => (j > 4 ? R(4)(i, j - 5) : own), { r: 0.7 }), wT); collar(q, own, { lo: 7.5, hi: 8.1, out: 0.012 }); collar(q, CREAM, { lo: 8.1, hi: 8.35, out: 0.012 }); collar(q, own, { lo: 8.35, hi: 8.75, out: 0.011 }); buttons(q, [1.38, 1.30, 1.22, 1.14, 1.06], CREAM, 0, 0.020);
        q.strips(); const L = ['cccccccc', 'cccccccc', 'c....ccc', '....ccc.', '...ccc..', '...ccc..', '..ccc...', '..ccc...', '..ccc...']; piece(q, shell(panel(-1, 0.092, [1.300, 1.105], 0.009), 12, 13, (i, j) => { const C = art(L, { c: CREAM }, 2, 2), a = C(i, j); if (a) return a; for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) if (C(i + x, j + y)) return INK; }), 2);
        const A = word('A', CREAM).px(0, 0); piece(q, shell((u, v) => { const x = 0.045 + u * 0.05, y = 1.345 - v * 0.062, r = at(TORSO, y); return [x, y, r.f * Math.pow(max(0, 1 - Math.pow(x / r.w, 2.4)), 1 / 2.4) + 0.010]; }, 3, 6, A), 2);
        for (const s of [-1, 1]) piece(q, shell(on(LEG(s), s > 0 ? [0.35, -0.35] : [PI + 0.35, PI - 0.35], [0.87, 0.14], (A2, y) => 0.022 + 0.018 * sm(0.52, 0.38, y) - 0.006 * sm(0.34, 0.16, y)), 3, 16, (i) => (i === 1 ? CREAM : own)), wL(s)); }
    },
    { // 9 Drain Cover Poncho
      hip: [0.03, 0.02, 0.05, 0.045, 0.115], set(o) { o.legs = [INK, INK]; },
      more(q) { const L = [[1.482, 0.072, 0.062, 0.074], [1.445, 0.155, 0.095, 0.110], [1.37, 0.245, 0.140, 0.145], [1.22, 0.290, 0.170, 0.172], [1.05, 0.315, 0.195, 0.200], [0.90, 0.335, 0.215, 0.225]], dip = (A) => -0.07 * abs(sin(A));
        piece(q, shell(drape(L, ALL, { fold: 0.03, n: 8, dip }), 48, 20, (i, j) => (j > 18 ? PALE_ : j === 17 ? TM(0.6) : TM(0.90 + 0.10 * ((i >> 1) % 2))), { two: 1, loop: 1, r: 0.4 }), wP);
        // the drain cover: an iron rim and two rings of slots round a middle one, front and back
        const N = 34, slot = (i, j) => { const x = i - 16.5, y = j - 16.5, d = hyp(x, y), a = (Math.atan2(y, x) / TAU + 1); if (d > 17) return null; if (d > 14.6) return [STEEL, 0.25]; if (d > 13.6) return ['#2a3635', 0.3]; const out = d > 8.6 && d < 12.4 && abs((a * 16) % 1 - 0.5) < 0.29, mid = d > 3.6 && d < 7.2 && abs((a * 9) % 1 - 0.5) < 0.30; return out || mid || d < 1.6 ? ['#10191a', 0.5] : [d > 7.2 && d < 8.6 ? '#a9b6b3' : STEEL, 0.25]; };
        for (const s of [1, -1]) { const f = drape(L.map((r) => [r[0], r[1] + 0.006, r[2] + 0.007, r[3] + 0.007]), s > 0 ? FRONT(1) : BACK(1), { fold: 0.03, n: 8, dip }); piece(q, shell((u, v) => { let y = 0.5; const Y = lerp(1.365, 1.065, v); for (let k = 0, st = 0.25; k < 12; k++, st *= 0.5) y += f(0.5, y)[1] > Y ? st : -st; const hw = 0.150, x = lerp(-hw, hw, u) * s; let a = 0.5, st = 0.25; for (let k = 0; k < 12; k++) { const p = f(a, y); a += (p[0] - x) * s > 0 ? -st : st; st *= 0.5; } return f(a, y); }, N, N, slot), wP); }
        collar(q, TM(0.7), { lo: 7.7, hi: 8.8, out: 0.010 }); }
    },
    { // 10 Moth Lantern Cloak
      cape: 1, hip: [0.105, 0, 0.10, 0.085], set(o) { o.top.paint = INK; o.legs = [INK, INK]; o.glow = 1; },
      more(q) { q.belt(); const N = 40, M = 40, S = '#6d5236', D = '#3a2b20';
        const px = (i, j) => { const x = abs(i - (N - 1) / 2) / (N / 2), y = j / M; if (y > 0.93 - 0.07 * cos(x * 9.5) - (x < 0.08 ? 0.10 * (0.08 - x) / 0.08 : 0)) return null; const e = hyp((x - 0.42) * 0.72, (y - 0.42) * 1.25), f = hyp((x - 0.36) * 0.75, (y - 0.79) * 1.5);
          if (e < 0.075) return ['#20150f', 0.4]; if (e < 0.155) return ['#ffd477', 0.6, 0.35]; if (e < 0.20) return D; if (f < 0.05) return ['#ffe9b0', 0.6, 0.3]; if (f < 0.09) return D; if (x < 0.05) return D; const b = y - 0.62 - 0.05 * sin(x * 11); if (abs(b) < 0.022) return CREAM; if (abs(b + 0.08) < 0.018) return S; const vein = abs(((x * 1.6 + y * 0.25) * 7) % 1 - 0.5) < 0.08 && y > 0.2; return TM(vein ? 0.62 : 0.86 + 0.18 * dot(i, j)); };
        piece(q, shell(drape([[1.478, 0.080, 0.05, 0.080], [1.43, 0.180, 0.07, 0.124], [1.33, 0.235, 0.07, 0.160], [1.18, 0.262, 0.06, 0.185], [1.00, 0.285, 0.05, 0.205], [0.80, 0.300, 0.05, 0.228], [0.58, 0.320, 0.05, 0.255]], BACK(1.62), { fold: 0.03, n: 8 }), N, M, px, { two: 1, r: 0.9 }), wB);
        for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, x = cos(a) * 0.098, z = sin(a) * 0.085 - 0.004; q.put(MK.at(MK.ball(0.036, 0.030, 0.034, 7), x, 1.462 - 0.018 * max(0, sin(a)) + 0.006 * dot(i, 2), z), MK.mix(CREAM, '#b89a6a', dot(i, 9) * 0.6), 0.95, w4(wT)); } q.strips(); }
    },
    { // 11 Ceramic Tile Armour
      hip: [0.03, 0.02, 0.03, 0.02], set(o) { o.top = { kind: 'long', tuck: true, c: INK, sleeve: INK }; o.bottom = { kind: 'tights', c: INK }; o.legs = [INK, INK]; o.shoes = { c: WHITE, sole: INK, high: 1 }; },
      more(q, J, det) { const Z = det > 1 ? 1.5 : 1, crack = (i, j, s) => { const c = (y) => floor((3 + 4 * dot(s, 1)) * Z + y * (dot(s, 2) - 0.4) + 1.3 * sin(y * 0.9 + s)), a = c(j), b = c(j + 1); return (i >= min(a, b) && i <= max(a, b) && dot(s, 5) > 0.3) || (j === floor((4 + 3 * dot(s, 3)) * Z) && i > a && i < a + 4 * Z && dot(s, 6) > 0.5); }, gl = (s, nu, nv) => (i, j) => (i === 0 || j === 0 || i === nu - 1 || j === nv - 1 ? [TM(0.72), 0.1] : crack(i, j, s) ? [GOLD, 0.15] : [own, 0.06]), wh = (s, nu, nv) => (i, j) => (i === 0 || j === 0 || i === nu - 1 || j === nv - 1 ? [TM(0.8), 0.08] : crack(i, j, s) ? [GOLD, 0.15] : [WHITE, 0.05]);
        const plate = (R, a, y, off, nu, nv, mk, w) => { nu = floor(nu * Z); nv = floor(nv * Z); const px = mk[0](mk[1], nu, nv); return piece(q, shell(on(R, a, y, (A, Y, u, v) => off + 0.012 * Math.pow(sin(PI * clamp(u, 0.02, 0.98)) * sin(PI * clamp(v, 0.02, 0.98)), 0.35)), nu, nv, px), w); };
        for (const s of [-1, 1]) { const m = s > 0 ? 0 : 1; plate(TORSO, [PI * 1.5 + (s > 0 ? 1.16 : -0.05), PI * 1.5 + (s > 0 ? 0.05 : -1.16)], [1.405, 1.205], 0.010, 10, 11, [gl, 1 + m], 2); plate(TORSO, [PI * 1.5 + (s > 0 ? 1.05 : -0.05), PI * 1.5 + (s > 0 ? 0.05 : -1.05)], [1.19, 1.045], 0.010, 9, 7, [gl, 3 + m], wT); plate(TORSO, s > 0 ? [PI * 0.5 - 0.05, PI * 0.5 - 1.18] : [PI * 0.5 + 1.18, PI * 0.5 + 0.05], [1.400, 1.205], 0.010, 10, 11, [wh, 5 + m], 2); plate(TORSO, s > 0 ? [PI * 0.5 - 0.05, PI * 0.5 - 1.0] : [PI * 0.5 + 1.0, PI * 0.5 + 0.05], [1.19, 1.045], 0.008, 9, 7, [wh, 7 + m], wT);
          const A = ARM(s), L = LEG(s), out = s > 0 ? [1.75 + PI * 2, -1.75 + PI * 2] : [PI + 1.75, PI - 1.75]; q.put(MK.at(MK.blob(14, 8, (d) => [d[0] * 0.078, (d[1] > -0.25 ? d[1] : -0.25) * 0.070, d[2] * 0.086]), s * 0.193, 1.385, 0, 0, 0, s * -0.25), (x, y, z) => (y < 1.374 ? TM(0.72) : abs(z - 0.03 * sin(y * 60)) < 0.006 ? GOLD : own), 0.06, s > 0 ? 'shL' : 'shR');
          plate(A, out, [1.055, 0.890], 0.008, 9, 9, [gl, 9 + m], wA(s)); plate(L, s > 0 ? [PI * 0.5 + 0.9 - 0.4, PI * 0.5 - 1.5] : [PI * 0.5 + 1.5, PI * 0.5 - 0.9 + 0.4], [0.815, 0.580], 0.010, 9, 11, [wh, 11 + m], wL(s)); plate(L, [PI * 1.5 + 1.1, PI * 1.5 - 1.1], [0.815, 0.600], 0.010, 8, 10, [gl, 13 + m], wL(s)); plate(L, [PI * 0.5 + 1.4, PI * 0.5 - 1.4], [0.455, 0.165], 0.010, 9, 13, [gl, 15 + m], wL(s)); plate(L, [PI * 1.5 + 1.2, PI * 1.5 - 1.2], [0.430, 0.190], 0.010, 8, 11, [gl, 17 + m], wL(s)); }
        q.strips(); q.belt(); collar(q, WHITE, { lo: 7.6, hi: 8.7, out: 0.012 }); }
    },
    { // 12 Foggy Mirror Coat
      hip: [0.045, 0.02, 0.035, 0.055], set(o) { o.top = { kind: 'long', tuck: true, c: own, sleeve: own, cuff: STEEL }; o.legs = [INK, INK]; },
      more(q) { const F = 48, N = 30;
        // a mirror somebody drew a smile on: clear where a finger went (the swimmer's own colour), misty at the edges
        const px = (i, j) => { const x = i - 23.5, y = j - 10; if (i < 2 || i > F - 3) return i < 1 || i > F - 2 ? null : [STEEL, 0.15]; if (j > N - 3) return [STEEL, 0.15]; const drip = dot(i, 77) > 0.70 && j > 17 && j < 18 + 11 * dot(i, 5); if (drip) return [TM(1), 0.05]; const mist = sm(18, 28, j) * 0.55 + 0.25 * sm(0.55, 1, dot(floor(i / 2), floor(j / 2) + 4)) + (abs(x) > 15 ? 0.15 : 0); return [TM(0.80 + 0.2 * (1 - mist)), 0.10 + 0.4 * mist]; };
        piece(q, shell(on(TORSO, ALL, [1.45, 0.96], (A, y) => 0.020 + 0.004 * sin(y * 30)), F, 16, (i, j) => px(i, j + 1), {}), wT); const fc = (i, j) => { const x = i - 12.5, y = j - 12.5, r = hyp(x, y); return abs(r - 10.6) < 1.0 && !(x > 4 && y < -7) || (abs(abs(x) - 3.6) < 1.05 && y > -5.6 && y < -1.2) || (abs(hyp(x, y) - 6.2) < 0.95 && y > 1.8) || (i === 6 && j > 22 && j < 25) || (i === 17 && j > 22) ? [WHITE, 0.7] : undefined; }; piece(q, shell(panel(-1, 0.110, [1.375, 1.155], 0.027), 26, 26, fc), 2); piece(q, shell(skirt(0.968, 0.56, [0.262, 0.165, 0.205], { off: 0.021, fold: 0.02, n: 10 }), F, 14, (i, j) => px(i, j + 16), { two: 1 }), wS);
        for (const s of [-1, 1]) { q.put(MK.tube([[s * 0.060, 1.478, -0.052], [s * 0.092, 1.470, 0.005], [s * 0.076, 1.435, 0.085], [s * 0.040, 1.30, 0.142]], [0.014, 0.018, 0.022, 0.008], 6, { sub: 3 }), WHITE, 0.25, w4(wT)); q.put(MK.at(MK.ball(0.010, 0.010, 0.006, 8), s * 0.030, 1.18, 0.142), STEEL, 0.1, w4(wT)); q.put(MK.at(MK.ball(0.010, 0.010, 0.006, 8), s * 0.030, 1.08, 0.130), STEEL, 0.1, w4(wT)); }
        cuffs(q, STEEL); q.strips(); q.put(MK.band([q.T0(0.592, 0.0995, 0.076, 0.0735), q.T0(0.610, 0.0990, 0.076, 0.0720)], 0, 1, 0.006, { seg: 20 }), STEEL, 0.2, w4(wT)); }
    },
    { // 13 Velvet Curtain Robe
      hip: [0.050, 0.02, 0.035, 0.065], set(o) { o.top = { kind: 'long', tuck: true, c: own, sleeve: TM(0.8), cuff: GOLD }; o.legs = [INK, INK]; },
      more(q) { const F = 54, fold = (i) => 0.50 + 0.50 * Math.pow(0.5 + 0.5 * cos(i / F * TAU * 13), 0.8);
        piece(q, shell(on(TORSO, ALL, [1.45, 0.965], (A, y) => 0.018 + 0.007 * cos(A * 13)), F, 14, (i, j) => (i < 2 || i > F - 3 ? GOLD : TM(fold(i))), { r: 0.95 }), wT);
        piece(q, shell(skirt(0.975, 0.235, [0.285, 0.215, 0.245], { off: 0.022, fold: 0.055, n: 13 }), F, 26, (i, j) => (i < 2 || i > F - 3 ? GOLD : j === 25 ? (i % 2 ? GOLD : null) : j > 22 ? GOLD : j === 21 ? DEEP_ : TM(fold(i))), { two: 1, r: 0.95 }), wK);
        // the pelmet: a short curtain of its own round the shoulders, with a fringe
        piece(q, shell(drape([[1.482, 0.078, 0.066, 0.076], [1.445, 0.160, 0.098, 0.112], [1.385, 0.236, 0.138, 0.142], [1.30, 0.262, 0.158, 0.160]], ALL, { fold: 0.03, n: 13, dip: (A) => 0.022 * cos(A * 6) }), F, 11, (i, j) => (j === 10 ? (i % 2 ? GOLD : null) : j > 7 ? GOLD : j === 0 ? GOLD : TM(fold(i) * 0.95)), { two: 1, loop: 1, r: 0.95 }), wP);
        q.put(MK.tube([[0.170, 0.985, 0.030], [0.155, 1.005, -0.075], [0, 0.985, -0.142], [-0.155, 1.005, -0.075], [-0.185, 1.000, 0.030], [-0.09, 0.985, 0.120], [0.06, 0.980, 0.128], [0.170, 0.985, 0.030]], 0.011, 7, { sub: 3 }), (x, y, z) => (sin((x + z * 1.3) * 160) > 0 ? GOLD : DEEP_), 0.5, w4(wT));
        for (const s of [0, 1]) { const x = 0.10 + s * 0.05, z = 0.128 - s * 0.03; q.put(MK.tube([[0.09, 0.98, 0.128], [x, 0.90, z + 0.03], [x + 0.005, 0.80 - s * 0.05, z + 0.045]], 0.006, 5, { sub: 2 }), GOLD, 0.5, w4(wS)); q.put(MK.at(turn([[0, 0.012], [0.014, 0.008], [0.012, -0.004], [0.017, -0.055], [0, -0.055]], 9), x + 0.005, 0.79 - s * 0.05, z + 0.045), (a, y) => (y > 0.785 - s * 0.05 ? DEEP_ : GOLD), 0.6, w4(wS)); }
        q.strips(); }
    },
    { // 14 Ripple Glow Wetsuit
      set(o) { o.glow = 1; const D = (x, y, z) => (abs(x) > 0.062 && y < 0.775 && y > 0.6 && abs(z) < 0.05 ? INK : y > 0.835 ? INK : TM(0.72)); o.top = { kind: 'long', tuck: true, paint: D, sleeve: TM(0.72), cuff: INK }; o.bottom = { kind: 'tights', c: TM(0.72) }; o.legs = [TM(0.5), TM(0.5)]; o.shoes = { c: INK, sole: '#7fe9dc', high: 1 }; },
      more(q) { // rings that spread from the middle of the back and of the chest, as lines that lie on the suit
        const C = '#7ff0e0', R = (R0, a, y, nu, nv, w, cy, t) => piece(q, shell(on(R0, a, y, 0.0045), nu, nv, (i, j) => { const A = lerp(a[0], a[1], (i + 0.5) / nu), Y = lerp(y[0], y[1], (j + 0.5) / nv), r = at(R0, Y), x = r.x + r.w * cos(A), d = hyp(x, (Y - cy) * 1.0), f = (d / 0.074) % 1; return f < 0.27 ? [C, 0.3, 20 + t] : undefined; }), w);
        R(TORSO, ALL, [1.44, 0.93], 64, 40, wT, 1.23, 1.35); for (const s of [-1, 1]) { R(ARM(s), ALL, [1.40, 0.88], 20, 40, wA(s), 1.23, 1.2); R(LEG(s), ALL, [0.90, 0.17], 22, 56, wL(s), 1.23, 1.1); } q.strips(); q.belt(); }
    },
    { // 15 Moonlit Pool Gown
      hip: [0.065, 0.02, 0.055, 0.095], set(o) { o.glow = 1; o.top = { kind: 'tank', c: TM(0.62), tuck: true }; o.sleeve = [TM(0.62), TM(0.62)]; o.gloves = TM(0.62); o.legs = [INK, INK]; o.shoes = { c: STEEL, sole: WHITE }; },
      more(q) { const F = 60, N = 30, C = '#bdeef5', S = '#e8f3f2';
        piece(q, shell(skirt(1.075, 0.20, [0.345, 0.300, 0.350], { off: 0.012, fold: 0.045, n: 11, e: 0.95 }), F, N, (i, j) => { const y = j / N, d = dot(i, j); if (j === N - 1) return i % 2 ? S : null; if (j === N - 2) return [S, 0.2]; const f = 0.5 + 0.5 * sin(i / F * TAU * 11), k = sm(0.15, 1, y); return [MK.mix(TM(0.50 + 0.30 * f), TM(0.95), k * 0.5), 0.25, d > 0.985 ? 11.6 : 40.05 + 0.45 * k]; }, { two: 1, loop: 1 }), wK);
        // the bodice, a silver sash with the moon at the back, and long see-through sleeves' edges
        piece(q, shell(on(TORSO, ALL, [1.335, 1.07], 0.010), 40, 14, (i, j) => (j === 0 ? S : dot(i, j + 40) > 0.95 ? [S, 0.2, 11.4] : TM(0.68 + 0.14 * ((i >> 1) % 2)))), wT); q.put(MK.band([q.T0(0.612, 0.0965, 0.071, 0.0665), q.T0(0.640, 0.0985, 0.0735, 0.0665)], 0, 1, 0.007, { seg: 22 }), S, 0.2, w4(wT));
        q.add(MK.paint(MK.at(turn([[0, 0.012], [0.040, 0.010], [0.050, 0.0], [0, -0.004]], 22), 0, 1.235, -0.128, -PI / 2 + 0.06), (x, y) => (hyp(x - 0.018, y - 1.248) < 0.012 || hyp(x + 0.016, y - 1.222) < 0.009 ? '#b9cfd2' : '#f3f8ee'), { r: 0.5, e: 0.4 }), 'chest');
        for (const s of [-1, 1]) { q.put(MK.tube([[s * 0.012, 1.19, -0.128], [s * 0.05, 1.09, -0.165], [s * 0.075, 0.92, -0.205], [s * 0.095, 0.72, -0.255]], [0.010, 0.022, 0.020, 0.012], 6, { sub: 3 }), S, 0.3, w4((x, y) => (y > 0.95 ? wC(x, y) : wS(x, y)))); }
        armband(q, 0.742, 0.730, S, 0.004);
        q.strips(); }
    }
  ];

  // ---------------------------------------------------------------- heads
  // A point on the head, `off` metres out: A is the angle round it (front PI / 2), F how far down from the top (0 .. PI)
  const skull = (q, A, F, off) => { const x = cos(A) * sin(F), y = cos(F), z = sin(A) * sin(F), d = max(0, -y), full = y > 0 ? Math.pow(max(0.05, hyp(x, z)), -0.24) : 1 - 0.36 * d * d, k = q.k; return [x * (0.0395 * full * k + off), q.y0 + y * ((y > 0 ? 0.0605 : 0.066) * k + off), z * (0.049 * full * k * (z < 0 ? (1 + 0.08 * sm(-0.35, 0.3, y)) * (1 - 0.30 * sm(0.1, 0.95, d)) : 1) + off)]; };
  const cap = (q, a, f, off) => (u, v) => { const A = lerp(a[0], a[1], u), F = lerp(f[0], f[1], v); return skull(q, A, max(0.02, F), typeof off === 'function' ? off(A, F, u, v) : off); };
  // a cap that fits: down to the forehead in front, over the ears and into the neck behind; close to the head where the strap goes
  const edge = (A) => 1.66 + 0.40 * -sin(A) - 0.02 * cos(A) * cos(A), fits = (q, px, nu, nv, off, o) => piece(q, shell((u, v) => { const A = lerp(ALL[0], ALL[1], u), F = lerp(0.02, edge(A), v); return skull(q, A, F, lerp(off + (o && o.ridge ? 0.002 * cos(A * 22) * sm(0.3, 0.8, F) : 0), 0.0030, sm(1.12, 1.36, F))); }, nu, nv, (i, j) => { const A = lerp(ALL[0], ALL[1], (i + 0.5) / nu); return px(i, j, A, lerp(0.02, edge(A), (j + 0.5) / nv)); }, { loop: 1, r: 0.32 }), 4);
  // a ring round the head at height y (metres above its middle)
  const hoop = (q, y0, y1, out, c, r, tilt) => { const R = (y) => { const F = Math.acos(clamp(y / (0.0605 * q.k), -0.98, 0.98)), p = skull(q, 0, F, 0.010), d = skull(q, PI / 2, F, 0.010); return { y, w: p[0], f: d[2], b: d[2] * 1.03 }; }; const g = MK.at(MK.band([R(y0), R(y1)], 0, 1, out, { seg: 22 }), 0, q.y0, 0, tilt || 0); q.put(g, c, r == null ? 0.6 : r); };
  const NOODLE = ['#f0604a', '#f4b52e', '#5cc46a', '#3fa7e0', '#b06be0', '#ff7fb0'];
  // hair: what's under it ('cap': the swimmer's own cap; 'bald': nothing); eyes: whether the plain goggles stay on
  const HEAD = [null,
    { // 1 Swim Cap: ridges, a stripe over the top and a number each side
      hair: 'bald', eyes: 1, more(q) { fits(q, (i, j, A, F) => { const x = cos(A) * sin(F); return j === 17 ? TM(0.6) : abs(x) < 0.17 ? WHITE : abs(x) < 0.27 ? TM(0.6) : own; }, 56, 18, 0.0085, { ridge: 1 });
        for (const s of [-1, 1]) { const w = word(s > 0 ? '27' : '42', WHITE); piece(q, shell(cap(q, s > 0 ? [0.42, -0.42] : [PI + 0.42, PI - 0.42], [0.72, 1.15], 0.0125), 9, 6, (i, j) => w.px(1, 0)(i, j), { r: 0.4 }), 4); } }
    },
    { // 2 Foam Goggles: fat yellow foam, pushed onto the eyes, with a wide strap
      more(q) { const F = '#f6cf3c'; for (const s of [-1, 1]) { q.put(MK.at(MK.ball(0.0185 * q.k, 0.0150 * q.k, 0.0105 * q.k, 14), s * 0.0178 * q.k, q.y0 + 0.0050 * q.k, 0.0445 * q.k, 0, s * 0.30, 0), F, 0.95); q.put(MK.at(MK.ball(0.0125 * q.k, 0.0098 * q.k, 0.0060 * q.k, 12), s * 0.0188 * q.k, q.y0 + 0.0052 * q.k, 0.0515 * q.k, 0, s * 0.30, 0), '#e4572e', 0.05); }
        q.put(MK.at(MK.ball(0.010 * q.k, 0.006 * q.k, 0.006 * q.k, 8), 0, q.y0 + 0.008 * q.k, 0.050 * q.k), F, 0.95); hoop(q, -0.004, 0.030, 0.0045, F, 0.95); hoop(q, 0.008, 0.018, 0.0060, '#e4572e', 0.9); q.put(MK.at(MK.box(0.050, 0.045, 0.016, 0.006), 0, q.y0 + 0.013, -0.110), F, 0.95); }
    },
    { // 3 Snorkel Mask: one wide window, and the tube standing up beside the head
      more(q) { const k = q.k, C = '#ff8a3c'; q.put(MK.at(MK.loft([{ z: -0.012, w: 0.074, f: 0.047, n: 3 }, { z: 0.014, w: 0.078, f: 0.050, n: 3 }, { z: 0.026, w: 0.070, f: 0.043, n: 3 }], { axis: 'z', seg: 22, sub: 2 }), 0, q.y0 + 0.004, 0.092), INK, 0.5); q.put(MK.at(MK.loft([{ z: 0, w: 0.064, f: 0.037, n: 3 }, { z: 0.006, w: 0.060, f: 0.034, n: 3 }], { axis: 'z', seg: 20, sub: 1 }), 0, q.y0 + 0.006, 0.1215), '#3f7f88', 0.03); q.put(MK.at(MK.box(0.034, 0.040, 0.034, 0.012, 2), 0, q.y0 - 0.026, 0.104), INK, 0.5);
        hoop(q, -0.002, 0.018, 0.004, INK, 0.6); const X = 0.112; q.put(MK.tube([[0.010, q.y0 - 0.068, 0.095], [0.060, q.y0 - 0.085, 0.092], [X - 0.008, q.y0 - 0.055, 0.045], [X, q.y0 + 0.02, 0.005], [X + 0.002, q.y0 + 0.13, -0.022], [X - 0.004, q.y0 + 0.215, -0.040]], [0.012, 0.014, 0.0145, 0.0145, 0.0145, 0.0145], 10, { sub: 4 }), (x, y) => (y > q.y0 + 0.165 ? C : y < q.y0 - 0.05 ? INK : own), 0.35); q.put(MK.at(turn([[0.0150, 0.0], [0.0185, 0.004], [0.0185, 0.022], [0.0150, 0.026], [0.011, 0.02]], 12), X - 0.005, q.y0 + 0.212, -0.040, -0.12), C, 0.35); q.put(MK.at(MK.box(0.020, 0.030, 0.034, 0.006), X - 0.006, q.y0 + 0.012, 0.004), INK, 0.6); }
    },
    { // 4 Floppy Sun Hat: straw, with a ribbon in the swimmer's own colour
      hair: 'buzz', eyes: 0, more(q) { const N = 44, M = 9; piece(q, shell((u, v) => { const A = lerp(ALL[0], ALL[1], u), r = lerp(0.092, 0.198, v), d = (sin(A) > 0 ? lerp(-0.055, 0.004, sin(A)) : -0.055) * v * v + 0.012 * sin(A * 3 + 0.6) * v; return [cos(A) * r * 0.97, q.y0 + 0.030 + d, sin(A) * (r + 0.012)]; }, N, M, (i, j) => (j === M - 1 ? '#a98a4e' : (i + j) % 2 ? STRAW : '#dcbf82'), { two: 1, loop: 1, r: 0.95, thick: 0.004 }), 4);
        piece(q, shell(cap(q, ALL, [0.02, 1.36], 0.020), N, 12, (i, j) => (j > 8 ? (j === 9 ? TM(0.7) : own) : (i + j) % 2 ? STRAW : '#dcbf82'), { r: 0.95, loop: 1 }), 4); for (const s of [-1, 1]) q.put(MK.tube([[s * 0.006, q.y0 + 0.045, -0.128], [s * 0.030, q.y0 + 0.005, -0.170], [s * 0.040, q.y0 - 0.050, -0.198]], [0.010, 0.014, 0.017], 6, { sub: 2 }), own, 0.8); q.put(MK.at(MK.ball(0.018, 0.014, 0.012, 8), 0, q.y0 + 0.046, -0.130), TM(0.8), 0.8); }
    },
    { // 5 Knit Beanie
      hair: 'buzz', eyes: 1, more(q) { const N = 40, z = (i, j) => abs(((i + 40) % 8) - 4) + 6 === j + 0 || abs((i % 8) - 4) + 7 === j; piece(q, shell(cap(q, ALL, [0.02, 1.32], (A, F) => 0.017 + 0.0022 * cos(A * 20)), N, 14, (i, j) => (z(i, j) ? CREAM : j === 13 || j === 4 ? TM(0.7) : own), { r: 1, loop: 1 }), 4); hoop(q, 0.022, 0.060, 0.012, (x, y, z) => (sin(Math.atan2(z, x) * 34) > 0 ? CREAM : '#cfc4a6'), 1); const L = []; for (let i = 0; i < 9; i++) { const a = i * 2.4, y = 1 - (i + 0.5) / 5.2; L.push(MK.at(MK.ball(0.017, 0.017, 0.017, 6), cos(a) * 0.017 * Math.sqrt(max(0.1, 1 - y * y)), q.y0 + 0.157 + y * 0.017, sin(a) * 0.017 * Math.sqrt(max(0.1, 1 - y * y)))); } L.forEach((g, i) => q.put(g, i % 2 ? CREAM : WHITE, 1)); }
    },
    { // 6 Diving Helmet: copper, with four round windows, on a collar
      hair: 'bald', more(q) { const Cu = '#b9692f', Br = '#d8a54a', y = q.y0 + 0.012, B0 = (r) => (a, b, c) => { const n = MK.mix(Cu, '#7d3f1e', 0.5 * dot(floor(a * 60), floor(b * 60) + floor(c * 60))); void r; return n; };
        q.put(MK.at(MK.ball(0.148, 0.156, 0.152, 26), 0, y, 0.002), B0(0), 0.18); q.put(MK.at(turn([[0.118, -0.020], [0.150, -0.012], [0.166, 0.008], [0.160, 0.026], [0.146, 0.032], [0.100, 0.046]], 26), 0, y - 0.142, 0), (X, Y, Z) => (hyp(X, Z) < 0.150 && Y > y - 0.125 ? own : Br), 0.2); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + 0.3; q.put(MK.at(MK.ball(0.009, 0.007, 0.009, 6), cos(a) * 0.158, y - 0.114, sin(a) * 0.158), Cu, 0.2); }
        for (const [a, up] of [[PI / 2, 0], [0, 0.02], [PI, 0.02], [PI * 1.5, 0.045]]) { const c = cos(a), s = sin(a), big = a === PI / 2 ? 1.25 : 0.95, g = () => turn([[0, 0.004], [0.040 * big, 0.004], [0.041 * big, 0.018], [0.052 * big, 0.018], [0.054 * big, 0.004], [0.058 * big, -0.014]], 20), P = (h) => MK.at(MK.at(h, 0, 0, 0, PI / 2), c * 0.148, y + 0.010 + up, s * 0.150 + 0.002, 0, PI / 2 - a, 0); q.put(P(g()), (X, Y, Z) => (hyp(X - c * 0.148, Y - y - 0.010 - up, Z - s * 0.150) < 0.0408 * big ? GLASS : Br), 0.12); for (const o of [-1, 0, 1]) q.put(P(MK.at(MK.box(0.005, 0.012, 0.086 * big, 0.002), o * 0.020 * big, 0.018, 0)), Br, 0.2); }
        q.put(MK.at(turn([[0, 0.040], [0.016, 0.036], [0.018, 0.012], [0.030, 0.006], [0.034, -0.010]], 14), 0, y + 0.150, -0.01), Br, 0.2); q.put(MK.tube([[0, y + 0.075, -0.150], [0, y + 0.045, -0.196], [-0.03, y - 0.06, -0.205], [-0.05, y - 0.17, -0.165]], 0.013, 8, { sub: 3 }), (a, b, c) => (sin(b * 260) > 0 ? INK : '#39423f'), 0.6); q.put(MK.at(turn([[0.020, -0.012], [0.022, 0.012], [0, 0.014]], 12), 0, y + 0.080, -0.146, -PI / 2), Br, 0.2);
      }
    },
    { // 7 Pool Noodle Crown
      eyes: 1, more(q) { const T0 = (c, i) => { const a = i / 6 * TAU + PI / 6, r = 0.103, x = cos(a) * r, z = sin(a) * r * 1.12 - 0.004, y = q.y0 + 0.052 + 0.012 * sin(a), h = 0.115; q.put(MK.tube([[x, y - 0.01, z], [x * 1.05, y + h * 0.55, z * 1.05], [x * 1.12, y + h, z * 1.12]], 0.0185, 10, { sub: 2 }), c, 0.95); q.put(MK.at(MK.ball(0.0075, 0.003, 0.0075, 7), x * 1.125, y + h + 0.0125, z * 1.125), INK, 0.9); }; NOODLE.forEach(T0);
        const P = []; for (let i = 0; i <= 24; i++) { const a = i / 24 * TAU; P.push([cos(a) * 0.105, q.y0 + 0.050 + 0.012 * sin(a), sin(a) * 0.117 - 0.004]); } q.put(MK.tube(P, 0.0175, 9, { sub: 1 }), (x, y, z) => (floor((Math.atan2(z, x) + PI) / TAU * 12) % 2 ? WHITE : own), 0.95); }
    },
    { // 8 Rubber Duck Hat: it looks back at whoever follows you
      eyes: 1, more(q) { const Y = '#f7c81f', y = q.y0 + 0.140; q.put(MK.at(MK.blob(20, 14, (d) => { const t = max(0, d[2]); return [d[0] * 0.086 * (1 - 0.25 * t), d[1] * (d[1] > 0 ? 0.046 : 0.050) + 0.036 * t * t, d[2] * 0.112]; }), 0, y, -0.002), Y, 0.25); q.put(MK.at(MK.ball(0.053, 0.050, 0.052, 16), 0, y + 0.078, -0.052), Y, 0.25); for (const s of [-1, 1]) { q.put(MK.at(MK.blob(10, 7, (d) => [d[0] * 0.012, d[1] * 0.028 + 0.012 * max(0, d[2]), d[2] * 0.052]), s * 0.082, y + 0.008, 0.018, -0.15, s * 0.12, 0), '#eab40f', 0.3); q.put(MK.at(MK.ball(0.0095, 0.0115, 0.0055, 8), s * 0.026, y + 0.092, -0.0945, 0, s * -0.5, 0), INK, 0.05); q.put(MK.at(MK.ball(0.0034, 0.0034, 0.003, 5), s * 0.026 + 0.003, y + 0.096, -0.0995), WHITE, 0.1); }
        q.put(MK.at(MK.blob(12, 8, (d) => [d[0] * 0.026, d[1] * 0.011 + 0.004 * abs(d[0]), d[2] * 0.026]), 0, y + 0.070, -0.108), '#f07b1a', 0.3); hoop(q, 0.030, 0.050, 0.005, own, 0.4); }
    },
    { // 9 Paper Lantern Head: a round paper lantern worn over the head, with a face that glows
      hair: 'bald', more(q, s0, o) { o.glow = 1; const R = 0.158, y = q.y0 + 0.020, rib = (F) => 0.0065 * abs(sin(F * 7.5)), N = 64, M = 38, P = '#ffd99a';
        const face = (i, j) => { const x = abs(i - 31.5), z = j - 17.5; return hyp(x - 6.5, z + 1.5) < 2.4 || (abs(hyp(x, z - 11.5) - 5.6) < 0.8 && z < 8.6) || (abs(z + 7.2 + x * 0.35) < 0.75 && x > 4 && x < 10); };
        piece(q, shell((u, v) => { const A = lerp(PI * 1.5, -PI * 0.5, u), F = lerp(0.28, PI - 0.30, v), r = R - rib(F); return [cos(A) * sin(F) * r, y + cos(F) * r * 0.95, sin(A) * sin(F) * r]; }, N, M, (i, j) => { if (face(i, j)) return ['#6b2f12', 0.8]; const b = (i + 32) % N; if (j > 31 || j < 5 || (abs(b - 31.5) < 19 && abs(j - 18 - 2.4 * sin(b * TAU / 8)) < 3.6)) return [own, 0.8, 0.30]; return [P, 0.9, 50.42]; }, { loop: 1 }), 4);
        q.put(MK.at(turn([[0.050, 0.150], [0.050, 0.166], [0.036, 0.170], [0, 0.170]], 18), 0, y - 0.004, 0), INK, 0.4); q.put(MK.at(turn([[0.074, -0.142], [0.078, -0.128], [0.060, -0.124]], 20), 0, y, 0), INK, 0.4); q.put(MK.tube([[-0.03, y + 0.166, 0], [-0.028, y + 0.200, 0], [0, y + 0.216, 0], [0.028, y + 0.200, 0], [0.03, y + 0.166, 0]], 0.0035, 5, { sub: 3 }), STEEL, 0.3); }
    },
    { // 10 Tile Mosaic Mask
      hair: 'bald', more(q) { const N = 44, M = 26, C = ['#1f8f9c', '#e8e2cf', '#d9a441', '#c8553d'], px = (i, j) => { const A = lerp(ALL[0], ALL[1], (i + 0.5) / N), F = lerp(0.03, 2.24, (j + 0.5) / M), x = cos(A) * sin(F), f = sin(A) > 0; if (F > 2.06 - 0.16 * min(0, sin(A)) + 0.10 * max(0, sin(A))) return null; const X = x * 0.0395 / 0.0395, Y = cos(F); if (f && hyp((abs(X) - 0.44) * 1.1, Y - 0.06) < 0.17) return ['#0c1416', 0.05]; if (f && hyp((abs(X) - 0.44) * 1.0, Y - 0.06) < 0.33) return [C[2], 0.08]; if (f && abs(X) < 0.10 && Y < 0.18 && Y > -0.36) return [C[1], 0.08]; if (f && abs(Y + 0.47 - 0.25 * X * X) < 0.06 && abs(X) < 0.42) return [C[3], 0.08];
        const b = !f && hyp(x, (Y - 0.25) * 1.2), k = dot(i, j); if (!f && b < 0.27) return [C[2], 0.12]; if (!f && b < 0.36) return [TM(0.6), 0.2]; if (!f && b < 0.66) return [floor(((Math.atan2(Y - 0.25, x) + PI) / TAU * 10 + 0.25) * 2) % 2 ? C[1] : TM(0.6), 0.2]; return k > 0.90 ? [C[1], 0.08] : k < 0.12 ? [C[0], 0.08] : [TM(0.72 + 0.34 * k), 0.08]; };
        piece(q, shell(cap(q, ALL, [0.03, 2.24], (A, F) => 0.0125 + 0.012 * bump(cos(A), 0.16) * bump(F - 1.72, 0.22) * (sin(A) > 0 ? 1 : 0)), N, M, px), 4); }
    },
    { // 11 Starlit Goggles
      hair: 'bald', more(q, s0, o) { o.glow = 1; const k = q.k; for (const s of [-1, 1]) { q.put(MK.at(MK.ball(0.0160 * k, 0.0126 * k, 0.0086 * k, 14), s * 0.0172 * k, q.y0 + 0.0048 * k, 0.0440 * k, 0, s * 0.30, 0), GOLD, 0.2); q.add(MK.paint(MK.at(MK.ball(0.0128 * k, 0.0098 * k, 0.0056 * k, 14), s * 0.0180 * k, q.y0 + 0.0048 * k, 0.0500 * k, 0, s * 0.30, 0), (x, y, z) => (dot(floor(x * 240), floor(y * 240)) > 0.80 ? '#fff3c4' : '#3a56c8'), { r: 0.05, e: 0.7 }), 'head'); }
        q.put(MK.at(MK.ball(0.007 * k, 0.004 * k, 0.004 * k, 7), 0, q.y0 + 0.008 * k, 0.0500 * k), GOLD, 0.2); const N = 46, M = 19, st = (i, j) => { for (const [a, b] of [[5, 6], [14, 10], [20, 5], [27, 11], [33, 6], [41, 9], [23, 13], [10, 11], [37, 11], [18, 13], [29, 15]]) { const x = abs(i - a), y = abs(j - b); if (x + y === 0) return ['#fff3c4', 0.4, 10.9]; if (x + y === 1) return ['#ffe08a', 0.4, 10.6]; } };
        fits(q, (i, j) => (j === M - 1 ? own : st(i, j) || TM(0.42 + 0.34 * j / M)), N, M, 0.0085); hoop(q, 0.000, 0.018, 0.005, GOLD, 0.25); }
    },
    { // 12 Static Hum Halo: a ring of static that stands just off the head, and a cap that has caught some
      hair: 'bald', eyes: 1, more(q, s0, o) { o.glow = 1; const y = q.y0 + 0.205, P = (n, r, w) => { const L = []; for (let i = 0; i <= n; i++) { const a = i / n * TAU; L.push([cos(a) * r, y + 0.010 * sin(a * w) + 0.02 * -sin(a), sin(a) * r - 0.012]); } return L; };
        q.add(MK.paint(MK.tube(P(48, 0.116, 0), 0.0130, 8, { sub: 1 }), '#8fe2f5', { r: 0.4, e: 30.95 }), 'head'); q.add(MK.paint(MK.tube(P(64, 0.116, 9), 0.0042, 5, { sub: 1 }), '#c9f8ff', { r: 0.4, e: 0.9 }), 'head'); const N = 44, M = 17; fits(q, (i, j) => { const z = 4 + 2.2 * abs(((i * 5 / N * 2) % 2) - 1) + (dot(i, 3) > 0.7 ? 1 : 0); return abs(j - z) < 0.8 ? ['#bff6ff', 0.4, 30.75] : own; }, N, M, 0.0085); }
    }
  ];

  // ---------------------------------------------------------------- lights and charms
  // Each hangs from 0, 0, 0 and faces +z; P(shape, colour, rough, glow) adds a piece, M(shape list, how it moves) a piece that moves on its own
  const glowing = (y0, y1, a, b) => (x, y) => MK.mix(a, b, sm(y0, y1, y));
  const ring = (P, r, y, c) => P(MK.at(MK.tube(Array.from({ length: 13 }, (_, i) => [cos(i / 12 * TAU) * r, sin(i / 12 * TAU) * r, 0]), 0.0032, 5, { sub: 1 }), 0, y == null ? -r : y, 0), c || STEEL, 0.2);
  const strap = (P, y, c) => P(MK.at(MK.box(0.012, abs(y), 0.004, 0.0015), 0, y / 2, 0), c || INK, 0.7);
  const flame = (P, x, y, z, s) => { P(MK.at(turn([[0, 0], [0.011 * s, 0.010 * s], [0.013 * s, 0.020 * s], [0.007 * s, 0.040 * s], [0, 0.058 * s]], 9), x, y, z), '#ffcf6b', 0.9, 1.0); P(MK.at(turn([[0, 0.004 * s], [0.006 * s, 0.012 * s], [0, 0.030 * s]], 7), x, y, z + 0.009 * s), '#fff6d8', 0.9, 1.0); };
  const moth = (s, c) => { const L = []; for (const k of [-1, 1]) for (const w of [[[0, 0.002], [0.010, 0.014], [0.027, 0.020], [0.029, 0.012], [0.018, 0.001], [0, -0.003]], [[0, -0.001], [0.016, -0.001], [0.021, -0.010], [0.013, -0.019], [0.004, -0.014], [0, -0.006]]]) L.push([MK.at(MK.slab(w.map((p) => [p[0] * s * k, p[1] * s]), 0.0014, 0), 0, 0, 0), w[1][1] > 0 ? c : MK.mix(c, '#7a5a38', 0.35)]); L.push([MK.ball(0.0034 * s, 0.012 * s, 0.0034 * s, 6), '#5d4a34']); return L; };
  const WINGS = ['xx.......xx', 'xxxx.x.xxxx', 'xxxxxxxxxxx', '.xxxxxxxxx.', '..xxxxxxx..', '...xxxxx...', '..xxxxxxx..', '.xxxx.xxxx.', '.xxx...xxx.', '..x.....x..'];
  const LIGHT = [null,
    (P) => { strap(P, -0.045); ring(P, 0.012, -0.045); P(turn([[0, -0.056], [0.016, -0.058], [0.018, -0.064], [0.018, -0.150], [0.027, -0.172], [0.028, -0.186], [0.024, -0.190]], 14), (x, y) => (y < -0.166 ? '#2f3a3a' : floor(y * 160) % 2 ? '#3c4a49' : '#22302f'), 0.35); P(turn([[0.023, -0.188], [0.018, -0.193], [0, -0.196]], 14), '#fff0c0', 0.3, 0.95); P(MK.at(MK.box(0.009, 0.018, 0.008, 0.002), 0, -0.10, 0.018), '#d8483a', 0.4); },
    (P) => { const C = '#f0752a'; strap(P, -0.030); P(MK.tube([[-0.034, -0.085, 0], [-0.036, -0.045, 0], [-0.020, -0.030, 0], [0.020, -0.030, 0], [0.036, -0.045, 0], [0.034, -0.085, 0]], 0.0075, 7, { sub: 3 }), INK, 0.7); P(MK.at(MK.box(0.092, 0.100, 0.060, 0.016, 2), 0, -0.125, 0), C, 0.6); P(MK.at(MK.box(0.098, 0.014, 0.066, 0.006), 0, -0.168, 0), INK, 0.7); P(MK.at(MK.at(turn([[0.036, -0.004], [0.043, 0.004], [0.043, 0.016], [0.036, 0.018]], 20), 0, 0, 0, PI / 2), 0, -0.120, 0.028), INK, 0.5); P(MK.at(MK.at(turn([[0.037, 0.012], [0.026, 0.018], [0, 0.021]], 18), 0, 0, 0, PI / 2), 0, -0.120, 0.028), (x, y) => MK.mix('#fff0b8', '#f5a83a', sm(0.006, 0.036, hyp(x, y + 0.120))), 0.3, 0.5); P(MK.at(MK.ball(0.007, 0.007, 0.004, 7), 0.032, -0.085, 0.031), '#d8483a', 0.4); },
    (P) => { const B = '#c8963c', D = '#8a6222'; ring(P, 0.020, -0.018, B); P(turn([[0, -0.036], [0.012, -0.040], [0.020, -0.052], [0.045, -0.062], [0.047, -0.068], [0.036, -0.072]], 16), B, 0.2); P(turn([[0.030, -0.074], [0.036, -0.100], [0.034, -0.132], [0.028, -0.150]], 14), glowing(-0.15, -0.09, '#ff9d3c', '#ffe09a'), 0.5, 0.75); P(turn([[0.036, -0.150], [0.046, -0.154], [0.048, -0.172], [0.040, -0.180], [0, -0.180]], 16), B, 0.2); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.3; P(MK.tube([[cos(a) * 0.041, -0.066, sin(a) * 0.041], [cos(a) * 0.045, -0.110, sin(a) * 0.045], [cos(a) * 0.041, -0.156, sin(a) * 0.041]], 0.0032, 5, { sub: 2 }), D, 0.25); } },
    (P) => { strap(P, -0.024); P(turn([[0, -0.022], [0.012, -0.024], [0.014, -0.030], [0.014, -0.096], [0.018, -0.102], [0.018, -0.110], [0.013, -0.112]], 12), (x, y) => (y < -0.099 ? STEEL : floor(y * 130) % 2 ? '#24333b' : '#33464f'), 0.5); P(turn([[0.0128, -0.112], [0.0132, -0.180], [0.0132, -0.262], [0.009, -0.272], [0, -0.275]], 12), glowing(-0.27, -0.12, '#1fb8c0', '#8ff0e4'), 0.3, 0.6); for (const y of [-0.150, -0.190, -0.230]) P(turn([[0.0132, y - 0.003], [0.0152, y - 0.002], [0.0152, y + 0.002], [0.0132, y + 0.003]], 12), STEEL, 0.2); },
    (P) => { P(MK.tube([[-0.036, -0.066, 0], [-0.030, -0.018, 0], [0, 0, 0], [0.030, -0.018, 0], [0.036, -0.066, 0]], 0.003, 5, { sub: 3 }), '#a98a4e', 0.8); P(turn([[0.036, -0.062], [0.039, -0.064], [0.039, -0.074], [0.036, -0.076]], 18), '#a98a4e', 0.8); P(turn([[0.036, -0.074], [0.044, -0.088], [0.046, -0.112]], 18), '#6f8f88', 0.05); P(turn([[0.046, -0.112], [0.046, -0.158], [0.040, -0.168], [0, -0.168]], 18), glowing(-0.168, -0.112, '#ffc46a', '#a9886a'), 0.08, 0.45); P(MK.at(MK.ball(0.006, 0.0025, 0.002, 6), 0.02, -0.09, 0.038), WHITE, 0.1); flame(P, 0, -0.080, 0, 0.75); P(MK.at(turn([[0.0455, 0.012], [0.0475, 0.010], [0.0475, -0.010], [0.0455, -0.012]], 18), 0, -0.136, 0), CREAM, 0.9); P(MK.at(MK.box(0.012, 0.012, 0.003, 0.001), 0, -0.136, 0.0475, 0, 0, PI / 4), '#d8483a', 0.8); },
    (P) => { strap(P, -0.024); const C = ['#ff5fa2', '#7dff6a', '#4fd8ff', '#ffe14a', '#c58bff'], H0 = [-0.150, -0.172, -0.160, -0.180, -0.146]; C.forEach((c, i) => { const a = i / 5 * TAU + 0.5, x = cos(a) * 0.0145, z = sin(a) * 0.0145, k = 1.9; P(MK.tube([[x * 0.8, -0.022, z * 0.8], [x, -0.08, z], [x * k, H0[i], z * k]], 0.0088, 8, { sub: 2 }), c, 0.3, 0.8); P(MK.at(MK.ball(0.0092, 0.010, 0.0092, 7), x * k, H0[i], z * k), WHITE, 0.4, 0.15); }); P(turn([[0.024, -0.062], [0.027, -0.064], [0.027, -0.080], [0.024, -0.082]], 14), INK, 0.8); P(turn([[0.012, -0.018], [0.024, -0.020], [0.024, -0.034], [0.012, -0.036]], 12), INK, 0.6); },
    (P, M) => { const B = '#5d4a34'; ring(P, 0.018, -0.016, B); P(turn([[0, -0.030], [0.010, -0.034], [0.044, -0.062], [0.046, -0.070], [0.034, -0.072]], 6), B, 0.6); P(shell((u, v) => { const a = lerp(ALL[0], ALL[1], u) + PI / 6, q = ((a / TAU * 6 % 1) + 1) % 1, r = lerp(0.034, 0.039, v) * cos(PI / 6) / cos((q - 0.5) * PI / 3); return [cos(a) * r, lerp(-0.071, -0.151, v), sin(a) * r]; }, 66, 14, (i, j) => { const w = (WINGS[j - 2] || '')[i % 11] === 'x'; return w ? ['#7a3d16', 0.7, 0.1] : ['#ffc765', 0.7, 0.55]; }, { loop: 1 })); P(turn([[0.040, -0.150], [0.048, -0.154], [0.048, -0.166], [0, -0.170]], 6), B, 0.6); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; P(MK.tube([[cos(a) * 0.040, -0.068, sin(a) * 0.040], [cos(a) * 0.043, -0.156, sin(a) * 0.043]], 0.0034, 5), B, 0.5); }
      for (let i = 0; i < 3; i++) M(moth(1.35, i % 2 ? '#f6e6c0' : '#e2c48a'), (m, t) => { const a = t * (1.5 + i * 0.25) + i * 2.1, r = 0.074 + 0.012 * sin(t * 2.3 + i); m.position.set(cos(a) * r, -0.105 + 0.036 * sin(t * 1.7 + i * 2.4), sin(a) * r); m.rotation.set(0.3, -a, 0.35 * sin(t * 17 + i)); m.scale.x = 0.55 + 0.45 * abs(sin(t * 11 + i)); }); },
    (P, M) => { ring(P, 0.012, -0.010); P(turn([[0, -0.020], [0.006, -0.024], [0.027, -0.044], [0.028, -0.048], [0.020, -0.050]], 14), '#c43a31', 0.4); P(turn([[0.017, -0.050], [0.017, -0.076]], 12), '#ffd878', 0.3, 0.6); P(turn([[0.020, -0.076], [0.031, -0.078], [0.031, -0.085], [0.021, -0.088]], 14), INK, 0.4); for (let k = 0; k < 5; k++) P(turn([[0.021 + k * 0.0026, -0.086 - k * 0.020], [0.0236 + k * 0.0026, -0.106 - k * 0.020]], 18), k % 2 ? WHITE : '#c43a31', 0.45); P(MK.at(MK.blob(10, 6, (d) => { const n = 1 + 0.25 * dot(floor(d[0] * 3), floor(d[2] * 3)); return [d[0] * 0.044 * n, d[1] * 0.018, d[2] * 0.044 * n]; }), 0, -0.190, 0), '#5a6562', 0.8); P(MK.at(MK.box(0.011, 0.018, 0.004, 0.002), 0, -0.168, 0.031), INK, 0.6);
      const beam = (k) => MK.at(MK.at(turn([[0.004, 0], [0.021, 0.075]], 10), 0, 0, 0, 0, 0, -k * PI / 2), k * 0.016, -0.063, 0); M([[beam(1), '#f7dc8c'], [beam(-1), '#f7dc8c']], (m, t) => { m.rotation.y = t * 1.4; }, 0.4); },
    (P, M) => { const B = '#7fa3a0'; ring(P, 0.014, -0.012, B); P(turn([[0, -0.022], [0.020, -0.026], [0.026, -0.036], [0.022, -0.040]], 14), B, 0.2); P(MK.at(MK.ball(0.053, 0.053, 0.053, 20), 0, -0.088, 0), (x, y, z) => (y > -0.078 + 0.006 * sin(x * 90) + 0.005 * cos(z * 70) ? '#24525c' : '#4ff0dc'), 0.05, 40.85); P(MK.at(MK.ball(0.010, 0.006, 0.004, 7), 0.022, -0.064, 0.040, 0, 0.4, -0.6), WHITE, 0.05, 0.5); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + PI / 4, L = []; for (let j = 0; j <= 8; j++) { const f = 0.35 + j / 8 * (PI - 0.70); L.push([cos(a + j * 0.05) * sin(f) * 0.0575, -0.088 + cos(f) * 0.0575, sin(a + j * 0.05) * sin(f) * 0.0575]); } P(MK.tube(L, 0.0035, 5, { sub: 1 }), B, 0.25); } P(turn([[0.022, -0.138], [0.030, -0.144], [0.030, -0.152], [0, -0.156]], 14), B, 0.2); M([[MK.at(MK.slab([[-0.020, 0], [-0.004, 0.009], [0.014, 0.003], [0.024, 0.010], [0.022, -0.010], [0.014, -0.003], [-0.004, -0.009]], 0.004, 0.001), 0, 0, 0), '#ffb35c']], (m, t) => { m.position.set(cos(t * 0.9) * 0.0565, -0.098 + 0.012 * sin(t * 1.3), sin(t * 0.9) * 0.0565); m.rotation.y = -t * 0.9 - PI / 2; }, 0.4); },
    (P, M) => { const B = '#39465e'; ring(P, 0.012, -0.010, '#b9c6d8'); P(turn([[0, -0.020], [0.013, -0.022], [0.015, -0.030], [0.015, -0.090], [0.024, -0.104], [0.030, -0.110], [0.026, -0.114]], 14), (x, y, z) => (y < -0.096 || y > -0.034 ? '#b9c6d8' : floor((Math.atan2(z, x) / TAU + 1) * 6 + y * 26) % 2 ? B : '#52648a'), 0.25);
      for (let k = 0; k < 3; k++) { const c = ['#6dffb4', '#58c8ff', '#c48bff'][k]; M([[shell((u, v) => { const a = u * TAU * 0.62 + k * TAU / 3, r = 0.022 + 0.006 * sin(a * 5 + k), y = -0.112 - v * (0.105 + 0.022 * sin(a * 3 + k * 2)); return [cos(a) * r * (1 + v * 0.55), y, sin(a) * r * (1 + v * 0.55)]; }, 18, 9, (i, j) => { const f = j / 9; return [MK.mix(c, k === 2 ? '#58c8ff' : '#c48bff', f), 0.4, 51.5 - 0.7 * f]; }, { two: 1, thick: 0.001 }), null]], (m, t) => { m.rotation.y = t * (0.5 + k * 0.13) * (k % 2 ? -1 : 1); m.scale.y = 1 + 0.07 * sin(t * 1.6 + k * 2); }); } P(MK.at(MK.ball(0.017, 0.012, 0.017, 10), 0, -0.114, 0), '#c9f7e4', 0.3, 0.7); }
  ];
  const cord = (P, y, c) => P(MK.tube([[0, 0, 0], [0.003, y / 2, 0], [0, y, 0]], 0.0028, 5, { sub: 2 }), c || INK, 0.8);
  const plate = (w, h, d, c, y, z) => MK.at(MK.box(w, h, d, min(w, h, d) * 0.4), 0, y, z || 0, 0, 0, c || 0);
  // letters or a picture as small flat blocks on the front of something
  const print = (L, p, s, x, y, z) => shell((u, v) => [x + (u - 0.5) * L[0].length * s, y - (v - 0.5) * L.length * s, z], L[0].length, L.length, art(L, p));
  const CHARM = [null,
    (P) => { cord(P, -0.030); const Y = '#f7c81f', y = -0.082; P(MK.at(MK.blob(14, 10, (d) => { const t = max(0, -d[0]); return [d[0] * 0.040, d[1] * 0.026 + 0.018 * t * t, d[2] * 0.029]; }), 0, y, 0), Y, 0.2); P(MK.at(MK.ball(0.023, 0.022, 0.022, 12), 0.018, y + 0.034, 0), Y, 0.2); P(MK.at(MK.ball(0.012, 0.0055, 0.011, 8), 0.041, y + 0.030, 0), '#f07b1a', 0.3); for (const s of [-1, 1]) { P(MK.at(MK.ball(0.0035, 0.0045, 0.0025, 6), 0.026, y + 0.039, s * 0.0195), INK, 0.1); P(MK.at(MK.blob(8, 6, (d) => [d[0] * 0.021, d[1] * 0.013 - 0.006 * d[0], d[2] * 0.005]), -0.008, y + 0.002, s * 0.028), '#eab40f', 0.3); } },
    (P) => { cord(P, -0.022, CREAM); const y = -0.066, C = '#f3dcae'; P(plate(0.056, 0.092, 0.003, 0.04, y), C, 0.9); const L = ['rrrrrrrrrr', '..........', '.xxx.xxx..', '.x.x.x.x..', '.xxx.x.x..', '.x...x.x..', '.x...xxx..', '..........', '.xxx.x....', '.x.x.x....', '.x.x.x....', '.xxx.xxx..', '..........', 'rrrrrrrrrr', '..........', '.b.bb.b.b.', '.b.bb.b.b.']; const f = () => MK.at(print(L, { r: '#d8483a', x: '#274a63', b: INK }, 0.0052, 0, y, 0.0022), 0, 0, 0, 0, 0, 0.0); P(MK.at(f(), 0, 0, 0)); P(MK.at(f(), 0, 0, 0, 0, PI, 0)); },
    (P) => { P(MK.tube([[0, 0, 0], [0.010, -0.02, 0], [0.004, -0.045, 0]], 0.0045, 6, { sub: 2 }), '#d8483a', 0.8); P(MK.at(MK.at(turn([[0, 0.012], [0.022, 0.012], [0.025, 0.008], [0.025, -0.008], [0.022, -0.012], [0, -0.012]], 16), 0, 0, 0, PI / 2), 0, -0.074, 0), '#c7d0ce', 0.12); P(plate(0.044, 0.016, 0.021, 0, -0.058, 0).translate(0.024, 0, 0), '#c7d0ce', 0.12); P(MK.at(MK.box(0.010, 0.006, 0.022, 0.001), 0.012, -0.0495, 0), INK, 0.6); P(MK.at(MK.ball(0.007, 0.007, 0.010, 7), -0.002, -0.073, 0.006), '#c9853f', 0.7); for (const s of [-1, 1]) P(MK.at(MK.ball(0.0085, 0.0085, 0.003, 9), 0, -0.076, s * 0.0125), '#d8483a', 0.4); ring(P, 0.006, -0.046); },
    (P) => { cord(P, -0.018); P(MK.at(MK.tube([[-0.030, 0, 0], [0.030, 0, 0]], 0.004, 7), 0, -0.022, 0), '#a98a4e', 0.5); const f = (z, y0, y1, s) => P(shell((u, v) => [(u - 0.5) * 0.050, lerp(y0, y1, v), z + s * 0.003 * sin(u * 9 + v * 3)], 10, 16, (i, j) => (j === 15 ? (i % 2 ? WHITE : null) : j === 12 || j === 13 ? WHITE : j === 3 || j === 4 ? WHITE : (j + i * 0.2) % 2 < 1 ? '#3fa7d8' : '#3595c4'), { two: 1, thick: 0.003, r: 0.95 })); f(0.0075, -0.020, -0.104, 1); f(-0.0045, -0.020, -0.090, 1); P(MK.at(MK.tube([[-0.025, 0, 0], [0.025, 0, 0]], 0.0072, 8), 0, -0.021, 0.0015), '#3fa7d8', 0.95); },
    (P) => { cord(P, -0.020, '#c9a56a'); const n = 26, m = 8; for (const s of [1, -1]) P(shell((u, v) => { const a = lerp(-0.14, PI + 0.14, u), r = v * (0.046 + 0.0020 * cos((u * 11) * TAU)); return [cos(a) * r * s * 1.08, -0.089 + sin(a) * r * 1.12, s * (0.017 * Math.sqrt(max(0, 1 - Math.pow(v, 2.4))) + 0.0024 * cos(u * 11 * TAU) * v + 0.001)]; }, n * 2, m, (i, j) => MK.mix(MK.mix('#ffd9c4', '#ef8f86', j % 3 === 2 ? 0.9 : j / m * 0.55), '#ffffff', floor(i / 52 * 22) % 2 ? 0.25 : 0), { r: 0.25 })); P(MK.at(MK.box(0.036, 0.013, 0.016, 0.005), 0, -0.094, 0), '#f6c9b4', 0.3); ring(P, 0.006, -0.024, GOLD); },
    (P) => { ring(P, 0.018, -0.018); const C = '#2f7fc4', y = -0.073; P(plate(0.042, 0.066, 0.008, -0.10, y).translate(-0.010, 0, 0.002), C, 0.5); const N = ['xxx.xxx', '..x.x.x', '.xx.xxx', '..x.x.x', 'xxx.xxx']; for (const r of [0, PI]) P(MK.at(MK.at(print(N, { x: WHITE }, 0.0044, 0, 0, 0.0048), 0, 0, 0, 0, r, -0.10), -0.010 + 0.0006, y - 0.006, 0.002)); P(MK.at(MK.ball(0.006, 0.006, 0.006, 7), -0.007, y + 0.024, 0.002), INK, 0.6); const K = '#d3a23c', kx = 0.022; P(MK.at(MK.at(turn([[0.007, -0.0025], [0.016, -0.0025], [0.016, 0.0025], [0.007, 0.0025], [0.007, -0.0025]], 14), 0, 0, 0, PI / 2), kx, -0.050, -0.005), K, 0.15); P(MK.at(MK.box(0.007, 0.055, 0.004, 0.0015), kx, -0.090, -0.005), K, 0.15); for (const q of [-0.100, -0.111]) P(MK.at(MK.box(0.012, 0.006, 0.004, 0.001), kx + 0.007, q, -0.005), K, 0.15); },
    (P, M) => { cord(P, -0.026); const C = '#ff9be0'; P(MK.at(MK.blob(20, 12, (d) => { const y = d[1] > -0.15 ? d[1] : -0.15, a = Math.atan2(d[2], d[0]); return [d[0] * 0.037 * (1 + 0.05 * cos(a * 8)), y * 0.034, d[2] * 0.037 * (1 + 0.05 * cos(a * 8))]; }), 0, -0.058, 0), (x, y, z) => MK.mix(C, '#ffe3f7', sm(-0.050, -0.028, y) * 0.55), 0.15, 0.3); for (const [x, z] of [[0.012, 0.028], [-0.016, 0.024], [0.022, -0.02], [-0.010, -0.029]]) P(MK.at(MK.ball(0.005, 0.004, 0.005, 6), x, -0.040, z), WHITE, 0.2, 0.8);
      for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, L = []; for (let j = 0; j <= 7; j++) L.push([0.006 * sin(j * 1.3), -j * (i % 2 ? 0.0088 : 0.0070), 0]); M([[MK.tube(L, 0.0033, 5, { sub: 1 }), i % 2 ? '#c9a2ff' : '#ff9be0']], (m, t) => { m.position.set(cos(a) * 0.021, -0.062, sin(a) * 0.021); m.rotation.set(0.20 * sin(t * 2.2 + i), a, 0.24 * sin(t * 1.8 + i * 1.7)); }, 0.35); } },
    (P) => { cord(P, -0.018, '#c7d0ce'); const L = []; for (let i = 0; i <= 14; i++) { const a = lerp(-0.5, PI + 1.3, i / 14); L.push([sin(a) * -0.036 + 0.003, -0.066 + cos(a) * 0.040, 0]); } P(MK.tube(L, L.map((q, i) => 0.0025 + 0.0095 * sin(i / 14 * PI)), 8, { sub: 1 }), '#dfe7ea', 0.12); P(MK.at(MK.ball(0.0215, 0.0215, 0.0215, 16), 0.010, -0.070, 0), (x, y, z) => MK.mix(MK.mix('#fff7ee', '#f2cfe6', sm(-0.01, 0.02, x + y + 0.06)), '#cfeaf6', sm(0.0, 0.02, z)), 0.05, 0.42); P(MK.at(MK.ball(0.005, 0.004, 0.003, 6), 0.003, -0.060, 0.0185), WHITE, 0.05, 0.9); ring(P, 0.005, -0.021, '#c7d0ce'); },
    (P, M) => { ring(P, 0.010, -0.010, GOLD); const F = (h, z) => MK.at(MK.at(h, 0, 0, 0, PI / 2), 0, -0.066, z || 0); P(F(turn([[0, -0.010], [0.038, -0.010], [0.044, -0.004], [0.044, 0.008], [0.039, 0.011], [0.037, 0.008]], 24)), GOLD, 0.15); P(turn([[0, -0.016], [0.007, -0.018], [0.007, -0.024], [0, -0.026]], 10), GOLD, 0.2);
      P(shell((u, v) => { const a = lerp(PI * 0.5, PI * 2.5, u), r = v * 0.037; return [cos(a) * r, -0.066 + sin(a) * r, 0.0085]; }, 24, 8, (i, j) => { const a = lerp(PI * 0.5, PI * 2.5, (i + 0.5) / 24), r = (j + 0.5) / 8, y = sin(a) * r, x = cos(a) * r; return j === 7 && i % 2 === 0 ? [INK, 0.3] : y < -0.12 + 0.12 * sin(x * 6) ? ['#2fb8c4', 0.3, 0.45] : y < 0.05 + 0.12 * sin(x * 6) ? ['#bff3ee', 0.3, 0.45] : ['#f4ecd6', 0.3, 0.25]; })); P(F(turn([[0, -0.011], [0.037, -0.0105]], 20)), '#a87c28', 0.2);
      M([[MK.at(MK.box(0.0035, 0.030, 0.0025, 0.001), 0, 0.012, 0), INK], [MK.at(MK.ball(0.0055, 0.0055, 0.0025, 9), 0, 0.021, 0), '#d8483a']], (m, t) => { m.position.set(0, -0.066, 0.0115); m.rotation.z = -t * 0.5; }); P(MK.at(MK.ball(0.004, 0.004, 0.003, 7), 0, -0.066, 0.013), GOLD, 0.2); },
    (P, M) => { ring(P, 0.010, -0.010); P(turn([[0, -0.018], [0.012, -0.022], [0.016, -0.030], [0.011, -0.034]], 12), STEEL, 0.2); P(MK.at(MK.ball(0.032, 0.032, 0.032, 18), 0, -0.064, 0), (x, y, z) => (dot(floor(x * 260), floor(y * 260) + floor(z * 260) * 13) > 0.5 ? '#d6fbff' : '#2c7d99'), 0.2, 30.95); for (let k = 0; k < 2; k++) { const L = []; for (let i = 0; i <= 36; i++) { const a = i / 36 * TAU; L.push([cos(a) * 0.043, 0.0045 * (i % 2 ? 1 : -1) * (i % 36 ? 1 : 0), sin(a) * 0.043]); } M([[MK.tube(L, 0.0022, 4, { sub: 1 }), '#a6f4ff']], (m, t) => { m.position.y = -0.064; m.rotation.set(0.5 + k * 1.5 + 0.2 * sin(t), t * (k ? -1.7 : 2.2), 0.3); }, 0.6); } P(turn([[0.010, -0.094], [0.015, -0.098], [0.011, -0.106], [0, -0.110]], 12), STEEL, 0.2); }
  ];
  // one of them, ready to hang: { g, run(t), free() }
  function thing(make, mat) {
    const g = new T3.Group(), still = [], moving = [];
    const P = (h, c, r, e) => { still.push(c == null ? h : MK.paint(h, c, { r: r == null ? 0.6 : r, e: e || 0 })); };
    const M = (list, run, e) => { const m = new T3.Mesh(MK.join(list.map((q) => (q[1] == null ? q[0] : MK.paint(q[0], q[1], { r: 0.4, e: e || 0.1 })))), mat); m.frustumCulled = false; g.add(m); moving.push([m, run]); };
    make(P, M); const b = new T3.Mesh(MK.join(still), mat); g.add(b);
    return { g, run(t) { for (const q of moving) q[1](q[0], t); }, free() { g.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); } };
  }

  // ---------------------------------------------------------------- what figures.js asks
  LK.suit = function (o, k, c) {
    const fit = OUT[k.outfit], hd = HEAD[k.head]; if (!fit && !hd) return; if (fit) fit.set(o, c);
    if (hd && hd.hair) o.hair = { style: hd.hair, color: ['#2a1d16', '#4a2f1d', '#1a1412', '#7a5230'][c.skin.charCodeAt(3) % 4] };
    o.extra = (add, J) => { const q = c.kitOf(add, J, c.det); if (!hd || hd.eyes) q.goggles(); if (hd) hd.more(q, J, o); if (fit) fit.more(q, J, c.det); else { if (!J.real) q.strips(); q.belt(J.real); } };
    lit(o.mat);
  };
  let CMAT = null;
  LK.carry = function (S, k, c) {
    if (!k.torch && !k.charm) return null; const fit = OUT[k.outfit] || {}, h = fit.hip || [0, 0, 0, 0], hips = S.rig.B.hips, L = [], mat = CMAT || (CMAT = lit(c.wet({ rim: 0x3a3428 })));
    const hang = (make, x, z, heavy) => { const q = thing(make, mat); q.g.position.set(x, (S.real ? 0.94 : 0.985) - (h[4] || 0) - S.rig.hipY, z); q.heavy = heavy; q.sw = q.sv = q.sz = 0; hips.add(q.g); L.push(q); };
    if (k.torch) hang(LIGHT[k.torch], -0.196 - h[0], -0.072 - h[1], 1); if (k.charm) hang(CHARM[k.charm], 0.078 + h[2], -0.146 - h[3], 0.6);
    let ph = 0;
    return {
      list: L, step(o, dt) { // they hang straight down however the hips lean, and swing with the walk
        const sp = o.down || o.held ? 0 : o.speed || 0, B = S.rig.B.hips.rotation; ph += dt * (3 + sp * 2.2);
        for (const q of L) { const to = -min(0.5, sp * 0.085) * q.heavy + sin(ph) * min(0.16, sp * 0.05) + (o.air ? (o.vy > 0 ? 0.35 : -0.25) : 0); q.sv += ((to - q.sw) * 70 - q.sv * 7) * min(dt, 0.04); q.sw += q.sv * min(dt, 0.04); q.g.rotation.set(-B.x + q.sw, PI, B.z - 0.10 * sin(ph * 0.5) * min(1, sp * 0.4));   // (turned round: you see your own from behind)
          q.run(uT.value); }
      }, free() { for (const q of L) { hips.remove(q.g); q.free(); } }
    };
  };

  // ---------------------------------------------------------------- the Locker's preview
  // A swimmer on a round of pool tiles; a light or a charm hangs by itself, much larger than on the belt. The lamps are the
  // game's own uniforms, so the preview puts its own three in for one picture and then puts the hall's back.
  let S3 = null;
  const LAMPS = [[1.6, 3.0, 2.2, 0.62, 0xfff0d2], [-2.2, 2.4, 1.2, 0.34, 0x9fdcd2], [0.4, 2.6, -2.6, 0.55, 0xbfe6ff]];
  function withLamps(run) {
    const L = GAME.LAMPU.uLamp.value, C = GAME.LAMPU.uLampC.value, keep = L.map((v, i) => [v.clone(), C[i].clone()]);
    L.forEach((v, i) => { const q = LAMPS[i]; if (q) { v.set(q[0], q[1], q[2], q[3]); C[i].setHex(q[4]); } else v.set(0, 0, 0, 0); });
    try { run(); } finally { keep.forEach((k, i) => { L[i].copy(k[0]); C[i].copy(k[1]); }); }
  }
  const stage = {
    thumbYaw: 0.45, sway: { torch: 0.7, charm: 0.6 },
    setup(r) {
      const s = new T3.Scene(), cam = new T3.PerspectiveCamera(28, 1, 0.02, 40), hm = new T3.HemisphereLight(0xd2e4de, 0x3c4a45, 0.60), key = new T3.DirectionalLight(0xfff0d8, 0.35); key.position.set(2, 3, 3); s.add(hm, key);
      const mat = FIG.wet({}), hot = lit(FIG.wet({})), pod = new T3.Group(), hook = new T3.Group();
      pod.add(new T3.Mesh(MK.paint(turn([[0.60, -0.06], [0.62, -0.05], [0.62, -0.012], [0.60, 0]], 40), '#5f726b', { r: 0.4 }), mat), new T3.Mesh(shell((u, v) => { const a = (0.5 - u) * TAU, q = v * 0.60; return [cos(a) * q, 0, sin(a) * q]; }, 40, 10, (i, j) => (j === 9 ? '#2b3a37' : dot(floor(i / 2), j) > 0.88 ? '#33443f' : MK.mix('#6f8078', '#87968a', dot(i, j))), { r: 0.25 }), mat));
      hook.add(new T3.Mesh(MK.join([MK.paint(MK.tube([[0, 0, 0], [0.004, 0.012, 0], [0, 0.026, 0], [0, 0.05, 0]], 0.004, 7, { sub: 3 }), STEEL, { r: 0.2 }), MK.paint(MK.at(MK.box(0.10, 0.012, 0.020, 0.004), 0, 0.055, 0), '#2b3a37', { r: 0.4 })]), mat));
      s.add(pod, hook); S3 = { s, cam, pod, hook, mat, hot, it: null, man: null, t: 0 }; void r;
    },
    show(k, slot) {
      const p = S3; if (p.man) { p.s.remove(p.man.g); p.man.dispose(); p.man = null; } if (p.it) { p.s.remove(p.it.g); p.it.free(); p.it = null; }
      const no = k[slot]; p.back = slot === 'outfit' && (OUT[no] || {}).cape; const alone = (slot === 'torch' || slot === 'charm') && no; p.pod.visible = !alone; p.hook.visible = !!alone;
      if (alone) { p.it = thing((slot === 'torch' ? LIGHT : CHARM)[no], p.hot); p.s.add(p.it.g); } else { p.man = FIG.swimmer(GAME.myColor(), true, k); p.s.add(p.man.g); }
    },
    draw(r, slot, yaw, aspect, thumb) {
      const p = S3, c = p.cam; let dt = 1 / 60; if (!thumb) { const n = performance.now(); dt = min(0.05, (n - (p.last || n)) / 1000); p.last = n; } still = thumb ? 1.3 : null;
      const fit = (fov, d, h, y, turn) => { c.fov = min(80, 2 * Math.atan(Math.tan(fov * PI / 360) / max(0.5, min(1, aspect))) * 180 / PI); c.aspect = aspect; c.position.set(0, h, d); c.lookAt(0, y, 0); c.updateProjectionMatrix(); const g = p.it ? p.it.g : p.man.g; g.rotation.y = yaw + (turn || 0); p.pod.rotation.y = yaw; p.hook.rotation.y = yaw; };
      if (p.man) { if (thumb) p.man.t = 0.4; p.man.pose({ speed: 0 }, thumb ? 0.0001 : dt); if (slot === 'head') fit(thumb ? 24 : 26, 1.55, 1.78, 1.66, -0.1); else if (slot === 'outfit') fit(thumb ? 24.5 : 26, 4.5, 1.45, 0.90, p.back ? PI - 0.1 : -0.1);   // (a cape is worn on the back)
        else fit(26, 4.5, 1.45, 0.90, 0); }
      else { p.it.run(uT.value); if (slot === 'torch') fit(thumb ? 21 : 23, 0.88, -0.06, -0.115, -0.35); else fit(thumb ? 21 : 23, 0.52, -0.045, -0.052, -0.35); }
      withLamps(() => r.render(p.s, c)); still = null;
    },
    free() { const p = S3; if (!p) return; if (p.man) p.man.dispose(); if (p.it) p.it.free(); p.s.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); p.mat.dispose(); p.hot.dispose(); S3 = null; }
  };

  // ---------------------------------------------------------------- words
  const DESC = {
    outfit: ['White collar, name badge, and POOL across the back.', 'Palm leaves the sun has nearly bleached away.', 'Fat yellow sandals, worn with socks. No regrets.', 'Your towel, knotted at the neck and worn like a hero.', 'A padded vest, a white cross and a whistle you must not blow.', 'Wear the floor. A few tiles are missing, as usual.', 'As green as the deep end, with a duck on the back.', 'A team jacket: cream sleeves and a big number 7.', 'Drain covers front and back, on a wide rubber poncho.', 'Dusty wings with eye spots that glow a little in the dark.', 'Glazed plates, mended with gold where they cracked.', 'A long, misty coat. Somebody drew a smile on the back.', 'Deep velvet folds, a gold rope and a fringe at every hem.', 'Rings of light spread out over it like ripples.', 'Light plays over the skirt like the floor of a pool at night.'],
    head: ['Ridged rubber with a white stripe and a number each side.', 'Two fat rings of yellow foam on a wide strap.', 'One wide window, and a tube that stands up beside your head.', 'Wavy straw with a ribbon in your colour.', 'Zigzags, a thick rolled edge and a pompom.', 'Copper and brass, with a window on every side.', 'Six stubby pool noodles, standing up like a crown.', 'It sits on your head and watches behind you.', 'A paper lantern with a small, worried face.', 'Hundreds of little tiles, with a sun on the back.', 'Gold rims, and a cap with stars that twinkle.', 'A ring of static that never touches your head.'],
    torch: ['Fits any pocket. Hangs on your belt.', 'Orange, chunky and dropped a hundred times.', 'Six brass bars round a warm flame.', 'A stick of pool light with a grip on one end.', 'A candle in a jam jar, with a label tied on.', 'Five glow sticks, one rubber band.', 'Three small moths won’t leave it alone.', 'A striped lighthouse on a rock, and its lamp goes round.', 'A globe half full of glowing water, with one fish.', 'Three ribbons of northern light, always turning.'],
    charm: ['Small, yellow and always smiling.', 'Admit one. It says pool, and it means it.', 'Steel, on a red cord. For looking at only.', 'Too small to dry anything.', 'A pink fan shell on a string.', 'Locker 38, with its key.', 'It opens and closes its tentacles as you walk.', 'A pearl held by a silver moon.', 'One hand, and it only tells the tide.', 'A ball of static with two sparks running round it.']
  };
  const ES = {
    'Outfits': 'Trajes', 'Wetsuit': 'Traje de neopreno', 'Your colour, with pale strips so friends can find you.': 'Tu color, con franjas claras para que tus amigos te encuentren.', 'Heads': 'Cabezas', 'Cap and goggles': 'Gorro y gafas', 'A plain cap and a pair of dark goggles.': 'Un gorro sencillo y unas gafas oscuras.', 'Lights': 'Luces', 'No light': 'Sin luz', 'Nothing but what the halls give you.': 'Nada más que lo que dan las salas.', 'Charms': 'Amuletos', 'No charm': 'Sin amuleto', 'Just the belt, the bag and a flare.': 'Solo el cinturón, la bolsa y una bengala.',
    'Pool Attendant Polo': 'Polo de encargado', 'Faded Swim Trunks': 'Bañador desteñido', 'Rubber Sandal Set': 'Conjunto con sandalias', 'Towel Wrap Cape': 'Capa de toalla', 'Lifeguard Whistle Vest': 'Chaleco de socorrista', 'Tiled Floor Jumpsuit': 'Mono de baldosas', 'Chlorine Green Hoodie': 'Sudadera verde cloro', 'Locker Room Jacket': 'Chaqueta de vestuario', 'Drain Cover Poncho': 'Poncho de rejilla', 'Moth Lantern Cloak': 'Capa de polilla', 'Ceramic Tile Armour': 'Armadura de azulejos', 'Foggy Mirror Coat': 'Abrigo de espejo empañado', 'Velvet Curtain Robe': 'Túnica de terciopelo', 'Ripple Glow Wetsuit': 'Neopreno de ondas', 'Moonlit Pool Gown': 'Vestido de luna',
    'Swim Cap': 'Gorro de natación', 'Foam Goggles': 'Gafas de espuma', 'Snorkel Mask': 'Máscara con tubo', 'Floppy Sun Hat': 'Sombrero de sol', 'Knit Beanie': 'Gorro de lana', 'Diving Helmet': 'Casco de buzo', 'Pool Noodle Crown': 'Corona de churros', 'Rubber Duck Hat': 'Sombrero de patito', 'Paper Lantern Head': 'Cabeza de farolillo', 'Tile Mosaic Mask': 'Máscara de mosaico', 'Starlit Goggles': 'Gafas estrelladas', 'Static Hum Halo': 'Halo de estática',
    'Pocket Torch': 'Linterna de bolsillo', 'Rubber Lamp': 'Lámpara de goma', 'Brass Lantern': 'Farol de latón', 'Pool Light Wand': 'Varita de piscina', 'Candle Jar': 'Vela en un tarro', 'Glow Stick Bundle': 'Manojo de barras de luz', 'Moth Lantern': 'Farol de polillas', 'Lighthouse Beam': 'Luz de faro', 'Tidal Glow Lamp': 'Lámpara de marea', 'Aurora Ripple Torch': 'Antorcha de aurora',
    'Rubber Duck Charm': 'Patito de goma', 'Pool Ticket': 'Entrada de piscina', 'Whistle Fob': 'Silbato', 'Tiny Towel': 'Toallita', 'Seashell Pendant': 'Colgante de concha', 'Locker Key Tag': 'Llave de taquilla', 'Glowing Jellyfish Charm': 'Medusa brillante', 'Moon Pearl Charm': 'Perla de luna', 'Tide Clock Charm': 'Reloj de mareas', 'Static Hum Orb': 'Esfera de estática'
  };
  const ESD = {
    outfit: ['Cuello blanco, placa con nombre y POOL en la espalda.', 'Hojas de palma que el sol casi ha borrado.', 'Sandalias amarillas y gordas, con calcetines. Sin remordimientos.', 'Tu toalla, atada al cuello como una capa de héroe.', 'Un chaleco acolchado, una cruz blanca y un silbato que no debes tocar.', 'Vístete de suelo. Faltan unas baldosas, como siempre.', 'Verde como la parte honda, con un pato en la espalda.', 'Chaqueta de equipo: mangas crema y un gran número 7.', 'Rejillas de desagüe delante y detrás, sobre un poncho de goma.', 'Alas polvorientas con ojos que brillan un poco en la oscuridad.', 'Placas esmaltadas, reparadas con oro donde se rompieron.', 'Un abrigo largo y empañado. Alguien dibujó una sonrisa detrás.', 'Pliegues de terciopelo, un cordón dorado y flecos en cada borde.', 'Anillos de luz que se abren como ondas en el agua.', 'La luz juega en la falda como en el fondo de una piscina de noche.'],
    head: ['Goma con surcos, una franja blanca y un número a cada lado.', 'Dos aros gordos de espuma amarilla en una correa ancha.', 'Una ventana ancha y un tubo que sube junto a tu cabeza.', 'Paja ondulada con una cinta de tu color.', 'Zigzags, un borde enrollado y un pompón.', 'Cobre y latón, con una ventana en cada lado.', 'Seis trozos de churro de piscina, en pie como una corona.', 'Va en tu cabeza y vigila tu espalda.', 'Un farolillo de papel con cara de preocupación.', 'Cientos de azulejos, con un sol en la parte de atrás.', 'Monturas doradas y un gorro con estrellas que titilan.', 'Un anillo de estática que nunca te toca la cabeza.'],
    torch: ['Cabe en cualquier bolsillo. Cuelga del cinturón.', 'Naranja, robusta y caída cien veces.', 'Seis barras de latón alrededor de una llama cálida.', 'Un palo de luz de piscina con un mango.', 'Una vela en un tarro de mermelada, con una etiqueta atada.', 'Cinco barras de luz y una goma elástica.', 'Tres polillas pequeñas no la dejan en paz.', 'Un faro a rayas sobre una roca, y su lámpara gira.', 'Un globo medio lleno de agua brillante, con un pez.', 'Tres cintas de aurora que no paran de girar.'],
    charm: ['Pequeño, amarillo y siempre sonriente.', 'Para una persona. Dice piscina, y va en serio.', 'De acero, con un cordón rojo. Solo para mirarlo.', 'Demasiado pequeña para secar nada.', 'Una concha rosa en un cordel.', 'La taquilla 38, con su llave.', 'Abre y cierra los tentáculos mientras caminas.', 'Una perla sujeta por una luna de plata.', 'Una sola aguja, y solo dice la marea.', 'Una bola de estática con dos chispas que le dan vueltas.']
  };
  for (const s in DESC) DESC[s].forEach((d, i) => { ES[d] = ESD[s][i]; });
  LK.parse = (w) => (KIT ? (KIT.parse(w)) : null);
  LK.wire = () => (KIT ? KIT.wire() : '');
  KIT = BackRoomLockerKit.create({
    game: 'hush-pools', store: 'hush-pools-locker', THREE: () => T3, stage, desc: DESC, es: ES, changed() { if (KIT) GAME.again(); },
    slots: [
      { id: 'outfit', key: 'o', label: 'Outfits', plain: 'Wetsuit', plainDesc: 'Your colour, with pale strips so friends can find you.' },
      { id: 'head', key: 'h', label: 'Heads', plain: 'Cap and goggles', plainDesc: 'A plain cap and a pair of dark goggles.' },
      { id: 'torch', key: 't', label: 'Lights', plain: 'No light', plainDesc: 'Nothing but what the halls give you.' },
      { id: 'charm', key: 'c', label: 'Charms', plain: 'No charm', plainDesc: 'Just the belt, the bag and a flare.' }
    ],
    theme: { title: "'Archivo','Helvetica Neue',Arial,system-ui,sans-serif", font: "'Archivo','Helvetica Neue',Arial,system-ui,sans-serif", bg: 'rgba(4,8,7,.9)', panel: '#0e1715', tile: '#16221f', ink: '#f2fbfa', dim: '#b0c0ba', line: 'rgba(220,235,225,.16)', acc: '#6fc2ae', 'acc-ink': '#06120f', r: '10px', stage: '#22332f' },
    button(open) { const n = document.getElementById('helpBtn'), b = document.createElement('button'); b.type = 'button'; b.id = 'lockBtn'; b.className = 'btn'; b.textContent = 'Locker'; b.addEventListener('click', open); n.before(b); return b; }
  });
  LK.kit = KIT; GAME.again(); if (navigator.webdriver) LK.__t = { stage };
})();
