/*
 * Starving Trials: what a contender looks like.
 *
 * Each contender is a skinned mesh modelled here in code (no model files): a body lofted from cross-sections (torso,
 * round shoulders, arms, hands with jointed fingers, legs, boots), a sculpted head with eyes, lashes, brows, nose, lips and ears, one of ten
 * hair styles (some with stubble, a goatee or a beard), and layered clothes: a tunic, a leather jerkin over a shirt or
 * a sleeveless vest, with a skirt hem, belt and buckle, bracers or cloth wraps, trousers tucked into cuffed boots, and
 * sometimes a scarf, a hood, a strap across the chest, a shoulder guard, a belt pouch, a headband, a bandana or a wool cap.
 * Build, face, skin, hair, eyes and clothes differ per contender; their own colour is on the cloth so they can be told apart in a fight.
 *
 * Colour is painted per corner (no textures): each corner belongs to a region (skin, tunic, hair ...) and carries its
 * own shade, which is how cheeks get their flush and folds their shadow.
 *
 * The mesh is built standing with arms straight out (mesh axes: +x the body's LEFT, +y up, +z forward) and bound to
 * fifteen bones, plus fifteen more in each hand for the fingers. rig.js already works out every joint each step;
 * Body.pose() turns those joints into bone matrices (limbs follow their joints by the smallest rotation from the bind
 * pose, so nothing twists), curls the fingers to the hand pose rig.js keeps for each hand (B.HAND), and the graphics
 * card bends the skin. The hit boxes are still the joints, so the look can change without changing what a blade hits.
 *
 * Every contender has two meshes on one skeleton: a detailed one for close up and a light one (about a quarter of the
 * triangles, no face detail, a mitten for each hand) for far away and for casting the shadow.
 */
(function () {
  'use strict';
  const HK = window.HK, col = HK.col, clamp = HK.clamp, lerp = HK.lerp, smooth = HK.smooth;
  const B = HK.Body = { hiDist: 16 };
  // bones
  const HIPS = 0, CHEST = 1, HEAD = 2, UPR = 3, FOR = 4, HAR = 5, UPL = 6, FOL = 7, HAL = 8, THR = 9, SHR = 10, FTR = 11, THL = 12, SHL = 13, FTL = 14, NB0 = 15;
  // and past those, fifteen for each hand's fingers (the near body's; the far one has a mitten): right hand, then left
  const NHB = 15, NB = NB0 + 2 * NHB;
  // and two more past those, one at each shoulder joint, turned from the chest only half as far as the upper arm (the
  // deltoid's): the top of the shoulder goes part of the way with the arm, so it rounds over from the chest into it
  // instead of the arm's rounded end turning with it like a ball in a socket
  const DLR = NB, DLL = NB + 1, NBT = NB + 2;
  // and five past those for what swings (swingHair): a ponytail's, at its tie, long hair's, at the nape, a scarf's
  // hanging end's, where it comes out from under the roll round the neck, and two for the ends hanging from a headband's
  // or a bandana's knot (wearKnot), where they come out from under it
  const TAILB = NBT, LONGB = NBT + 1, SCARFB = NBT + 2, WEARB = NBT + 3, NBX = NBT + 5;
  // where each bone's joint is in the bind pose
  const BIND = [[0, 0.93, 0], [0, 1.24, 0], [0, 1.635, 0],
    [-0.185, 1.44, 0], [-0.47, 1.44, 0], [-0.735, 1.44, 0], [0.185, 1.44, 0], [0.47, 1.44, 0], [0.735, 1.44, 0],
    [-0.095, 0.89, 0], [-0.095, 0.445, 0], [-0.095, 0.005, 0], [0.095, 0.89, 0], [0.095, 0.445, 0], [0.095, 0.005, 0]];
  // The near body's hands are built open, fingers straight out along the arm, and each hand has fifteen bones of its
  // own: the thumb's three (its root in the heel of the hand, its knuckle, its last joint), then three for each finger
  // from the index to the little finger (knuckle, middle joint, last joint). Body.pose bends them to the pose rig.js
  // keeps for each hand. Measured in hand units on the left hand: u along the hand from the wrist joint, v up the back
  // of the hand, w forward (the thumb's side); the right hand is its mirror image.
  // each finger: across the hand, how far out its knuckle is, its three bones' lengths, how thick it is
  const FING = [[0.026, 0.058, 0.039, 0.023, 0.019, 0.0088], [0.0085, 0.06, 0.043, 0.027, 0.02, 0.0092], [-0.009, 0.056, 0.04, 0.026, 0.02, 0.0087], [-0.0255, 0.05, 0.031, 0.019, 0.018, 0.0075]];
  // the thumb: its root, its knuckle, its last joint, its tip
  const THUMB = [[-0.008, -0.008, 0.022], [0.026, -0.014, 0.044], [0.052, -0.017, 0.056], [0.074, -0.018, 0.063]];
  // where a hand's fifteen joints are in the bind pose (sg: -1 the right hand, 1 the left)
  function handJoints(L, sg) {
    const S = L.hand, P = (u, v, w) => [sg * (0.735 + u * S), 1.44 + v * S, w * S], out = [];
    for (let k = 0; k < 3; k++) out.push(P(THUMB[k][0], THUMB[k][1], THUMB[k][2]));
    for (const f of FING) out.push(P(f[1], 0, f[0]), P(f[1] + f[2], 0, f[0]), P(f[1] + f[2] + f[3], 0, f[0]));
    return out;
  }
  // which piece of clothing a corner is on (Builder.gm, kept per corner; the shader's cloth.w): its folds, seams and
  // stitching are worked out from where it is in the bind pose (CLOTH_GLSL)
  const G_TORSO = 1, G_SKIRT = 2, G_ARM = 3, G_LEG = 4, G_FOOT = 5, G_BELT = 6, G_SCARF = 7, G_COLLAR = 8, G_STRAP = 9, G_TAIL = 10, G_HOOD = 11, G_PACK = 12, G_GUARD = 13, G_POUCH = 14;
  // colour regions
  const SKIN = 0, TUNIC = 1, TRIM = 2, PANTS = 3, BOOTS = 4, BELT = 5, HAIR = 6, EYEW = 7, IRIS = 8, DARK = 9, LIPS = 10, METAL = 11, BROW = 12, SHIRT = 13, VEST = 14, SCARF = 15, CUFF = 16, STUB = 17, MARK = 18, WEAR = 19, SIGN = 20;

  // ------------------------------------------------------------------ a small mesh builder with bone weights
  function Builder() { this.pos = []; this.idx = []; this.reg = []; this.bi = []; this.bw = []; this.tint = []; this.warm = []; this.gar = []; this.gm = 0; this.ct = 1; this.cw = 0; }
  const BP = Builder.prototype;
  // w: bone weights [[bone, weight], ...] or a function of the corner's position; tint: how light (1 = the region's colour)
  BP.vert = function (x, y, z, reg, w, tint, warm) {
    const i = this.pos.length / 3;
    if (typeof w === 'function') w = w(x, y, z);
    this.pos.push(x, y, z); this.reg.push(reg); this.tint.push(tint == null ? 1 : tint); this.warm.push(warm || 0); this.gar.push(this.gm);
    for (let k = 0; k < 4; k++) { this.bi.push(w[k] ? w[k][0] : 0); this.bw.push(w[k] ? w[k][1] : 0); }
    return i;
  };
  // how far corner i moves when morph target t is fully on (the face's: 0 the blink, 1 the mouth open, 2 the wince)
  const NM = 3;
  BP.morph = function (i, dx, dy, dz, t) {
    const all = this.mph || (this.mph = Array.from({ length: NM }, () => [])), m = all[t || 0];
    while (m.length < (i + 1) * 3) m.push(0);
    m[i * 3] = dx; m[i * 3 + 1] = dy; m[i * 3 + 2] = dz;
  };
  // cos and sin of t, squared off by e (2 = an ellipse, more = boxier): a torso is not a pipe
  const sq = (v, e) => e === 2 ? v : Math.sign(v) * Math.pow(Math.abs(v), 2 / e);
  // a ring of n corners round centre c, with half-axes a and b (vectors)
  BP.ring = function (c, a, b, n, reg, w, e, tint) {
    const start = this.pos.length / 3;
    for (let k = 0; k < n; k++) {
      const t = k / n * Math.PI * 2, ca = sq(Math.cos(t), e || 2), sa = sq(Math.sin(t), e || 2);
      this.vert(c[0] + a[0] * ca + b[0] * sa, c[1] + a[1] * ca + b[1] * sa, c[2] + a[2] * ca + b[2] * sa, reg, w, tint);
    }
    return start;
  };
  BP.centre = function (r, n) { let x = 0, y = 0, z = 0; for (let k = 0; k < n; k++) { x += this.pos[(r + k) * 3]; y += this.pos[(r + k) * 3 + 1]; z += this.pos[(r + k) * 3 + 2]; } return [x / n, y / n, z / n]; };
  // join two rings with a band of triangles, facing outward whichever way the rings were made
  BP.bridge = function (r0, r1, n) {
    const P = this.pos, c0 = this.centre(r0, n), c1 = this.centre(r1, n);
    const a = r0 * 3, b = (r0 + 1) * 3, c = r1 * 3;
    const ux = P[c] - P[a], uy = P[c + 1] - P[a + 1], uz = P[c + 2] - P[a + 2], vx = P[b] - P[a], vy = P[b + 1] - P[a + 1], vz = P[b + 2] - P[a + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const ox = P[a] - (c0[0] + c1[0]) / 2, oy = P[a + 1] - (c0[1] + c1[1]) / 2, oz = P[a + 2] - (c0[2] + c1[2]) / 2;
    const flip = nx * ox + ny * oy + nz * oz < 0;
    for (let k = 0; k < n; k++) {
      const i0 = r0 + k, i1 = r0 + (k + 1) % n, j0 = r1 + k, j1 = r1 + (k + 1) % n;
      if (flip) this.idx.push(i0, i1, j0, i1, j1, j0); else this.idx.push(i0, j0, i1, i1, j0, j1);
    }
  };
  // close the end of a tube; "from" is a point inside the tube, so the cap faces away from it
  BP.cap = function (r, n, reg, w, from, bulge, tint) {
    const P = this.pos, c = this.centre(r, n);
    const dx = c[0] - from[0], dy = c[1] - from[1], dz = c[2] - from[2], dl = Math.hypot(dx, dy, dz) || 1, bu = bulge || 0;
    const ci = this.vert(c[0] + dx / dl * bu, c[1] + dy / dl * bu, c[2] + dz / dl * bu, reg, w, tint);
    const a = r * 3, b = (r + 1) * 3;
    const ux = P[a] - c[0], uy = P[a + 1] - c[1], uz = P[a + 2] - c[2], vx = P[b] - c[0], vy = P[b + 1] - c[1], vz = P[b + 2] - c[2];
    const flip = (uy * vz - uz * vy) * dx + (uz * vx - ux * vz) * dy + (ux * vy - uy * vx) * dz < 0;
    for (let k = 0; k < n; k++) { const i0 = r + k, i1 = r + (k + 1) % n; if (flip) this.idx.push(ci, i1, i0); else this.idx.push(ci, i0, i1); }
  };
  // a tube through a list of sections [centre, half-axis a, half-axis b, region, weights, cut, tint]; a section marked
  // "cut" starts a new strip, which is how one colour ends and the next begins with a clean edge
  BP.tube = function (secs, n, e) {
    let prev = -1;
    const rings = [];
    for (const s of secs) { const r = this.ring(s[0], s[1], s[2], n, s[3], s[4], e, s[6]); if (prev >= 0 && !s[5]) this.bridge(prev, r, n); prev = r; rings.push(r); }
    return rings;
  };
  // a ball made of rows and columns; shape(p, dx, dy, dz) may move the corner p (in place), set this.ct (shade) and
  // this.cw (flush), and return its region
  BP.blob = function (c, r, nLat, nLon, reg, w, shape, tint) {
    const start = this.pos.length / 3, p = [0, 0, 0];
    for (let i = 0; i <= nLat; i++) {
      const th = i / nLat * Math.PI, dy = Math.cos(th), sr = Math.sin(th);
      for (let j = 0; j < nLon; j++) {
        const ph = j / nLon * Math.PI * 2, dx = Math.sin(ph) * sr, dz = Math.cos(ph) * sr;
        p[0] = dx * r[0]; p[1] = dy * r[1]; p[2] = dz * r[2];
        let rg = reg;
        this.ct = tint == null ? 1 : tint; this.cw = 0;
        if (shape) { const o = shape(p, dx, dy, dz); if (o != null) rg = o; }
        this.vert(c[0] + p[0], c[1] + p[1], c[2] + p[2], rg, w, this.ct, this.cw);
      }
    }
    for (let i = 0; i < nLat; i++) for (let j = 0; j < nLon; j++) {
      const a = start + i * nLon + j, b = start + i * nLon + (j + 1) % nLon, c2 = a + nLon, d = b + nLon;
      this.idx.push(a, c2, b, b, c2, d);
    }
  };
  // a flat strip between two rows of points: brows, lips, lashes, laces
  BP.ribbon = function (top, bot, reg, w, tint) {
    const s = this.pos.length / 3, n = top.length;
    for (let k = 0; k < n; k++) { this.vert(top[k][0], top[k][1], top[k][2], reg, w, tint); this.vert(bot[k][0], bot[k][1], bot[k][2], reg, w, tint); }
    for (let k = 0; k < n - 1; k++) { const a = s + k * 2; this.idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
  };
  // a fan from a middle point out to a closed outline: eyes
  BP.fan = function (mid, pts, reg, w, tintMid, tintEdge) {
    const s = this.pos.length / 3, n = pts.length;
    this.vert(mid[0], mid[1], mid[2], reg, w, tintMid);
    for (const p of pts) this.vert(p[0], p[1], p[2], reg, w, tintEdge == null ? tintMid : tintEdge);
    for (let k = 0; k < n; k++) this.idx.push(s, s + 1 + k, s + 1 + (k + 1) % n);
  };
  // add another builder's mesh, scaled about its own origin and moved
  BP.add = function (o, s, tx, ty, tz) {
    const base = this.pos.length / 3;
    for (let i = 0; i < o.pos.length; i += 3) this.pos.push(o.pos[i] * s + tx, o.pos[i + 1] * s + ty, o.pos[i + 2] * s + tz);
    for (const r of o.reg) this.reg.push(r);
    for (const v of o.gar) this.gar.push(v);
    for (const v of o.tint) this.tint.push(v);
    for (const v of o.warm) this.warm.push(v);
    for (const v of o.bi) this.bi.push(v);
    for (const v of o.bw) this.bw.push(v);
    for (const i of o.idx) this.idx.push(i + base);
    // (a photo-real corner's place in its picture, which picture, its own normal and colour: real.js)
    for (const k of ['uv', 'ap', 'nr', 'co']) if (o[k]) o[k].forEach((v, i) => { (this[k] || (this[k] = []))[base + i] = v; });
    if (o.mph) {
      const all = this.mph || (this.mph = Array.from({ length: NM }, () => []));
      o.mph.forEach((om, t) => { const m = all[t]; while (m.length < base * 3) m.push(0); for (const v of om) m.push(v * s); });
    }
  };

  // ------------------------------------------------------------------ the body
  // torso cross-sections: [height, half width, half depth, forward offset]. Above the chest the shoulders slope up to
  // the neck (the trapezius), and the sections there move back, so the neck comes out of the torso low in front and
  // high at the sides and back.
  const TORSO = [[0.8, 0.105, 0.098, 0], [0.86, 0.15, 0.112, 0], [0.93, 0.16, 0.118, -0.004], [1.0, 0.15, 0.11, 0], [1.08, 0.136, 0.1, 0.002], [1.18, 0.146, 0.106, 0.006],
    [1.28, 0.16, 0.118, 0.01], [1.37, 0.17, 0.122, 0.01], [1.438, 0.172, 0.112, 0.004], [1.462, 0.16, 0.1, -0.002], [1.482, 0.155, 0.088, -0.008], [1.5, 0.128, 0.075, -0.011],
    [1.513, 0.1, 0.064, -0.011], [1.523, 0.072, 0.056, -0.008], [1.531, 0.046, 0.04, -0.002]];
  // The slight build (L.body 1): the same skeleton and the same hit boxes, with a narrower ribcage and shoulders, a
  // smaller waist and wider hips set further back (more rows through the chest, where the bust is: bustZ)
  const TORSO_F = [[0.8, 0.11, 0.1, -0.002], [0.86, 0.16, 0.116, -0.006], [0.93, 0.166, 0.12, -0.009], [1.0, 0.15, 0.108, -0.004], [1.08, 0.124, 0.093, 0], [1.18, 0.13, 0.097, 0.003],
    [1.235, 0.138, 0.101, 0.005], [1.27, 0.142, 0.103, 0.006], [1.305, 0.146, 0.105, 0.006], [1.34, 0.15, 0.106, 0.006], [1.375, 0.153, 0.106, 0.005], [1.438, 0.158, 0.1, 0.002],
    [1.462, 0.149, 0.091, -0.003], [1.482, 0.143, 0.081, -0.008], [1.5, 0.119, 0.07, -0.011], [1.513, 0.093, 0.06, -0.011], [1.523, 0.067, 0.052, -0.008], [1.531, 0.043, 0.038, -0.002]];
  const TE = 2.5;       // how square the torso is
  // the build being made (setBuild, from geometry): its torso sections, and how far the bust stands out (0: none)
  let TS = TORSO, BUST = 0;
  function setBuild(L) { const f = !!L && L.body === 1; TS = f ? TORSO_F : TORSO; BUST = f ? 0.038 : 0; }
  function torsoAt(y, g) {
    for (let i = 0; i < TS.length - 1; i++) {
      const a = TS[i], b = TS[i + 1];
      if (y <= b[0] || i === TS.length - 2) { const k = clamp((y - a[0]) / (b[0] - a[0]), 0, 1); return [lerp(a[1], b[1], k) * g, lerp(a[2], b[2], k) * g, lerp(a[3], b[3], k)]; }
    }
    return [0.1, 0.1, 0];
  }
  // how much further forward the front of the torso is at (x, y) for the bust: two soft mounds a little either side of
  // the middle, highest just below the armpits, sloping gently up to the collarbone and rounding back in underneath,
  // with a shallow valley between them and nothing at the sides
  function bustZ(x, y) {
    if (!BUST) return 0;
    const ax = Math.abs(x), dy = y - 1.305, v = Math.exp(-(dy * dy) / (dy > 0 ? 0.0056 : 0.002));
    return BUST * v * Math.max(Math.exp(-((ax - 0.064) * (ax - 0.064)) / 0.00176), 0.42 * Math.exp(-(x * x) / 0.0036));
  }
  // how far forward the chest is at (x, y)
  function torsoZ(x, y, g) { const t = torsoAt(y, g), u = Math.min(0.999, Math.abs(x) / t[0]); return t[2] + t[1] * Math.pow(1 - Math.pow(u, TE), 1 / TE) + bustZ(x, y); }
  // how far inside the torso a point is (1 on its skin), its top taken as open
  const TOP = TORSO[TORSO.length - 1][0];
  function torsoF(x, y, z, g) {
    if (y > TOP) return 9;
    const t = torsoAt(y, g), dz = z > t[2] ? Math.max(0, z - t[2] - bustZ(x, y)) : t[2] - z;
    return Math.pow(Math.abs(x) / t[0], TE) + Math.pow(dz / t[1], TE);
  }
  // The strap and the scarf's hanging end are cut to the built chest; a photo-real one has lapels and folds that stand
  // out further, so their corners are moved out to lie on what is really there (mid: the torso's middle at a height).
  function layOnChest(b, over, tail, mid) {
    const pts = [], on = i => b.ap && b.ap[i] && b.gar[i] === G_TORSO, P = b.pos;
    for (let i = 0; i < b.idx.length; i += 3) {
      const t = [b.idx[i], b.idx[i + 1], b.idx[i + 2]];
      if (!t.every(on)) continue;
      // (points all over the triangle, not only its corners)
      for (let u = 0; u <= 3; u++) for (let v = 0; v <= 3 - u; v++) pts.push([0, 1, 2].map(k => (P[t[0] * 3 + k] * u + P[t[1] * 3 + k] * v + P[t[2] * 3 + k] * (3 - u - v)) / 3));
    }
    // how far forward (s 1) or back (s -1) the chest comes within (rx, ry) of (x, y)
    const far = (x, y, s, rx, ry) => { let z = -9; for (const p of pts) if (Math.abs(p[0] - x) < rx && Math.abs(p[1] - y) < ry && s * p[2] > z && s * (p[2] - mid(y)) > 0) z = s * p[2]; return z; };
    // (a strap goes round the sides too: its corners move out from the middle of the chest, whichever way they face)
    const round = pts.map(p => { const z = p[2] - mid(p[1]); return [Math.atan2(p[0], z), p[1], Math.hypot(p[0], z)]; });
    let under = null;
    for (const [first, count, off, onTop] of over) {
      const need = [];
      for (let i = first; i < first + count; i++) {
        const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2] - mid(y), a = Math.atan2(x, z), r = Math.hypot(x, z);
        let f = 0;
        for (const p of round) if (Math.abs(p[1] - y) < 0.028 && p[2] > f && Math.abs(Math.atan2(Math.sin(p[0] - a), Math.cos(p[0] - a))) * r < 0.024) f = p[2];
        need.push(f ? Math.max(0, f + off - r) : 0);
      }
      // (evened out along each edge, never below what a corner needs, so the edges stay smooth lines)
      const near = (l, i, fn) => fn(l[(i + count - 2) % count], l[i], l[(i + 2) % count]);
      const wide = need.map((v, i) => near(need, i, Math.max)), soft = wide.map((v, i) => near(wide, i, (a, b, c) => (a + b + c) / 3));
      // (a band laid on a wider one moves at least as far as it, or that one would show through)
      if (onTop && under) for (let i = 0; i < count; i++) soft[i] = Math.max(soft[i], under[i]);
      under = soft;
      for (let i = 0; i < count; i++) {
        if (!soft[i]) continue;
        const j = first + i, m = mid(P[j * 3 + 1]), z = P[j * 3 + 2] - m, r = Math.hypot(P[j * 3], z), k = (r + soft[i]) / r;
        P[j * 3] *= k; P[j * 3 + 2] = m + z * k;
      }
    }
    if (!tail) return;
    let last = 0;
    tail.at.forEach((first, j) => {
      const [x, y, z, w, depth] = tail.secs[j];
      last = Math.max(0, far(x, y, 1, w + 0.006, 0.022) + 0.004 - (z - depth));
      // (its top comes out from under the roll round the neck, whatever collar stands there)
      if (y > 1.45) last = Math.min(last, 0.112 - z);
      for (let i = first; i < first + tail.n; i++) P[i * 3 + 2] += last;
    });
    P[tail.cap * 3 + 2] += last;
  }
  // the height of the torso's top at (x, z) (below lo when (x, z) is beyond its sides)
  function torsoTop(x, z, g, lo) { let a = lo, b = TOP; if (torsoF(x, a, z, g) >= 1) return a; for (let i = 0; i < 22; i++) { const m = (a + b) / 2; if (torsoF(x, m, z, g) < 1) a = m; else b = m; } return (a + b) / 2; }
  // the neck's cross-sections: [height, half width, half depth, forward offset] (times L.neck), and between them
  const NECK = [[1.45, 0.064, 0.062, 0], [1.5, 0.06, 0.058, 0.002], [1.56, 0.056, 0.056, 0.005], [1.63, 0.054, 0.055, 0.008]];
  function neckAt(y, nk) {
    let i = 0; while (i < NECK.length - 2 && y > NECK[i + 1][0]) i++;
    const a = NECK[i], b = NECK[i + 1], k = clamp((y - a[0]) / (b[0] - a[0]), 0, 1);
    return [lerp(a[1], b[1], k) * nk, lerp(a[2], b[2], k) * nk, lerp(a[3], b[3], k)];
  }
  // where the neck comes out of the torso at t round it (0 its left side, pi/2 its front, as the rings go round): how
  // high, by halving
  function neckFoot(t, g, nk) {
    const ct = Math.cos(t), st = Math.sin(t);
    let a = 1.42, b = 1.6;
    for (let i = 0; i < 22; i++) { const m = (a + b) / 2, n = neckAt(m, nk); if (torsoF(n[0] * ct, m, n[2] + n[1] * st, g) < 1) a = m; else b = m; }
    return (a + b) / 2;
  }
  // the head sits this much higher on its bone than it was first built, for more neck below the jaw
  const HEAD_UP = 0.016;
  // The hood lying on the back (L.hood, built in buildBody): how far out from the back it stands at u across it (-1 to
  // 1) and v down it (0 at the neckline, 1 at its point), its half width at v, and so how far out it is at (x, y)
  // (hoodAt), for straps to go over it. Its folds run down to the point, where the cloth gathers (u is across, so they
  // close in with the width), two or three soft ones deep enough to catch the light, none just under the rim; and its
  // point hangs a little to one side (hoodSk, each hood its own)
  const HOOD_Y = 1.5, HOOD_H = 0.235, hoodW = v => 0.122 * Math.pow(Math.max(0, 1 - Math.pow(v, 2.5)), 0.6) * (1 + 0.12 * Math.sin(v * Math.PI));
  const hoodFold = (L, u, v) => (0.7 * Math.sin(u * 6.6 + L.seed) + 0.3 * Math.sin(u * 12.5 - L.seed * 1.7 + v * 2.2)) * (1 - u * u) * smooth(0.02, 0.4, v);
  const hoodSk = L => 0.016 * Math.sin(L.seed * 3.1);
  const hoodTh = (L, u, v) => { const k = smooth(0, 0.25, v); return 0.004 + 0.04 * Math.pow(1 - u * u, 0.75) * (k * (1 - Math.pow(v, 1.4)) + 0.32 * (1 - k)) + 0.013 * (1 - 0.55 * v) * hoodFold(L, u, v); };
  const hoodAt = (L, x, y) => { const v = (HOOD_Y - y) / HOOD_H, w = hoodW(v), u = (x - hoodSk(L) * v * v) / Math.max(w, 1e-4); return L.hood && v >= 0 && v <= 1 && Math.abs(u) < 1 ? hoodTh(L, u, v) : 0; };
  // the scarf's roll round the neck: its middle at ph round (0 in front) is (sin ph R[0], Y[0] - Y[1] cos ph - Y[2] cos 2ph,
  // cos ph R[1] + R[2]): lying on the shoulders behind and at the sides, lower over the chest in front (the shader's ribs
  // are worked out round the same line)
  const SCARF_R = [0.095, 0.094, 0.006], SCARF_Y = [1.5258, 0.0365, 0.0193];
  // how far forward the chest is where the scarf's hanging end comes out from under the roll, and near where it ends
  // (with the build set: setBuild)
  const scarfEndZ = g => [torsoZ(0.05, 1.42, g), torsoZ(0.06, 1.3, g)];
  const wTorso = y => y <= 0.98 ? [[HIPS, 1]] : y >= 1.22 ? [[CHEST, 1]] : [[HIPS, 1 - (y - 0.98) / 0.24], [CHEST, (y - 0.98) / 0.24]];
  // the skirt of the tunic swings with the thighs
  // (its front follows the thighs more than its back, so a crouch lifts it in front without folding the back in)
  const wHem = (x, y, z) => { const k = clamp((0.99 - y) / 0.2, 0, 1) * (z == null ? 0.6 : lerp(0.55, 0.8, smooth(-0.08, 0.1, z))), l = k * clamp(0.5 + x / 0.14, 0, 1), r = k - l; return k < 0.02 ? [[HIPS, 1]] : [[HIPS, 1 - k], [THL, l], [THR, r]]; };

  // a near hand, built open (see FING and THUMB): a palm from the wrist to the knuckles, the thumb from the heel of the
  // hand, and four fingers of three joints each; each joint's skin is handed over from one bone to the next across it
  function buildHand(b, L, sg, HA, FO) {
    const S = L.hand, hb = NB0 + (sg < 0 ? 0 : NHB), P = (u, v, w) => [sg * (0.735 + u * S), 1.44 + v * S, w * S], hw = [[HA, 1]];
    const over = (t, T, H, bn) => {
      for (let i = 0; i < T.length; i++) {
        if (t <= T[i] - H[i]) return [[bn[i], 1]];
        if (t < T[i] + H[i]) { const k = smooth(T[i] - H[i], T[i] + H[i], t); return [[bn[i], 1 - k], [bn[i + 1], k]]; }
      }
      return [[bn[T.length], 1]];
    };
    // the palm: [u, how far below the hand's line, half thickness, half width, shade]
    const PALM = [[-0.012, 0.002, 0.0225, 0.04, 1], [0.014, 0.003, 0.0185, 0.044, 1], [0.04, 0.0025, 0.015, 0.0435, 0.98], [0.056, 0.002, 0.0122, 0.041, 0.95], [0.063, 0.002, 0.0098, 0.036, 0.92]];
    const wa = L.body === 1 ? L.arm : 1, palm = [[[sg * (0.735 - 0.028 * S), 1.44, 0], [0, 0.029 * wa, 0], [0, 0, 0.035 * wa], SKIN, [[FO, 1]]]];
    for (const p of PALM) palm.push([P(p[0], -p[1], 0), [0, p[2] * S, 0], [0, 0, p[3] * S], SKIN, hw, false, p[4]]);
    const pr = b.tube(palm, 10, 2.8);
    b.cap(pr[pr.length - 1], 10, SKIN, hw, P(0.02, 0, 0), 0.003 * S, 0.9);
    // the fingers: [distance from the knuckle, thickness, how far the pad hangs below the finger's line]
    for (let f = 0; f < 4; f++) {
      const F = FING[f], w = F[0], ku = F[1], l1 = F[2], l2 = F[3], l3 = F[4], r = F[5], b1 = hb + 3 + f * 3, j1 = l1, j2 = l1 + l2, len = j2 + l3;
      const T = [0, j1, j2], H = [0.006, 0.0045, 0.0035], bn = [HA, b1, b1 + 1, b1 + 2];
      const R = [[-0.013, 1.04, 0], [-0.003, 1.06, 0], [0.004, 1.04, 0], [0.45 * l1, 0.96, 0.0004], [j1 - 0.003, 0.98, 0], [j1 + 0.003, 0.97, 0], [j1 + 0.5 * l2, 0.89, 0.0004], [j2, 0.86, 0], [j2 + 0.45 * l3, 0.85, 0.0008], [len - 0.004, 0.74, 0.0006]];
      const secs = R.map((x, i) => [P(ku + x[0], -x[2], w), [0, r * x[1] * 0.9 * S, 0], [0, 0, r * x[1] * 1.06 * S], SKIN, over(x[0], T, H, bn), false, i < 2 ? 0.94 : 1]);
      const fr = b.tube(secs, 7, 2.3);
      b.cap(fr[fr.length - 1], 7, SKIN, [[b1 + 2, 1]], P(ku + len - 0.012, 0, w), r * 0.55 * S, 0.96);
    }
    // the thumb: [where along it (0 its root, 1 its knuckle, 2 its last joint, 3 its tip), thickness]
    const tp = THUMB.map(p => P(p[0], p[1], p[2])), tb = [HA, hb, hb + 1, hb + 2], TS = [[0.06, 0.0158], [0.4, 0.0138], [0.78, 0.0114], [0.92, 0.0106], [1.08, 0.0102], [1.5, 0.0098], [2, 0.0095], [2.5, 0.0089], [2.86, 0.0077]];
    const at = x => { const i = Math.min(2, Math.floor(x)), k = x - i, a = tp[i], c = tp[i + 1]; return [a[0] + (c[0] - a[0]) * k, a[1] + (c[1] - a[1]) * k, a[2] + (c[2] - a[2]) * k]; };
    const secs = TS.map(x => {
      const i = Math.min(2, Math.floor(x[0])), a = tp[i], c = tp[i + 1], tx = c[0] - a[0], ty = c[1] - a[1], tz = c[2] - a[2], tl = Math.hypot(tx, ty, tz) || 1;
      // across the thumb: one axis level (square to its line), the other square to both
      const ul = Math.hypot(tx, tz) || 1, ux = -tz / ul, uz = tx / ul, vx = ty * uz / tl, vy = (tz * ux - tx * uz) / tl, vz = -ty * ux / tl, r = x[1] * S;
      return [at(x[0]), [ux * r, 0, uz * r], [vx * r * 0.86, vy * r * 0.86, vz * r * 0.86], SKIN, over(x[0], [0.2, 1, 2], [0.2, 0.1, 0.12], tb), false, x[0] < 0.5 ? 0.96 : 1];
    });
    const tr = b.tube(secs, 7, 2);
    b.cap(tr[0], 7, SKIN, hw, at(0.4), 0, 0.92); b.cap(tr[tr.length - 1], 7, SKIN, [[hb + 2, 1]], at(2.5), 0.005 * S, 0.94);
  }
  // the shoulder: s out along the arm from its joint, the share the shoulder's helper bone has (all of it at the joint
  // and inside it, none by DLS, where the deltoid ends a third of the way down to the elbow) and the upper arm the rest
  const DLS = 0.12;
  function dlW(sg, s) { const k = 1 - smooth(-0.01, DLS, s), D = sg < 0 ? DLR : DLL, U = sg < 0 ? UPR : UPL; return k > 0.999 ? [[D, 1]] : [[D, k], [U, 1 - k]]; }
  // leaves on both shoulders, sticking up and out of the cloth (a lurker's)
  function leaves(b, L, q) {
    const r = HK.rng(Math.floor(L.seed * 1e6) + 5), n = q ? 15 : 9, W = [[CHEST, 1]];
    for (let sg = -1; sg <= 1; sg += 2) for (let k = 0; k < n; k++) {
      const x = sg * (0.08 + 0.14 * (k + r()) / n), z = (r() - 0.5) * 0.13, y = 1.452 - 0.1 * Math.max(0, Math.abs(x) - 0.13), a = r() * 6.283, lean = 0.5 + 0.5 * r(), l = (q ? 0.14 : 0.16) * (0.8 + 0.5 * r()), w = l * 0.3;
      const dx = Math.cos(a) * lean * 0.5 + sg * 0.6, dz = Math.sin(a) * lean, dy = 0.75, dl = Math.hypot(dx, dy, dz), ux = dx / dl, uy = dy / dl, uz = dz / dl, sl = Math.hypot(uz, ux) || 1, sx = uz / sl, sz = -ux / sl, t = 0.65 + 0.7 * r();
      for (const face of [0, 1]) {      // (both sides of it)
        const s = b.pos.length / 3; b.vert(x, y - 0.012, z, SIGN, W, t * 0.6); b.vert(x + ux * l * 0.45 + sx * w, y + uy * l * 0.45, z + uz * l * 0.45 + sz * w, SIGN, W, t); b.vert(x + ux * l * 0.45 - sx * w, y + uy * l * 0.45, z + uz * l * 0.45 - sz * w, SIGN, W, t * 0.85); b.vert(x + ux * l, y + uy * l, z + uz * l, SIGN, W, t * 1.15);
        if (face) b.idx.push(s, s + 1, s + 2, s + 2, s + 1, s + 3); else b.idx.push(s, s + 2, s + 1, s + 2, s + 3, s + 1);
      }
    }
  }
  function buildBody(b, L, q) {
    const N = q ? 20 : 12, NL = q ? 12 : 8, g = L.girth, A = L.arm, G = L.leg, SL = L.body === 1, TK = SL ? 1.07 : 1;     // (TK: fuller hips at the tops of the thighs)
    // the slight build's shoulder: the top of the arm (its up in the bind pose, out to the side when the arm hangs) less
    // high near the joint, so the shoulders round off narrower and lower
    const shY = s => SL ? 1 - 0.14 * (1 - smooth(0.04, 0.12, s)) : 1;
    const top = L.outfit === 1 ? VEST : TUNIC, bare = L.outfit === 2, long = !bare && L.sleeve === 1;
    // ---- torso
    const real = HK.Real.on;
    if (!real) {
    b.gm = G_TORSO;
    const NR = BUST && q ? 28 : N, secs = [];          // (more corners round a bust)
    for (const t of TS) secs.push([[0, t[0], t[3]], [t[1] * g, 0, 0], [0, 0, t[2] * g], t[0] < 0.99 ? PANTS : top, wTorso(t[0])]);
    const tr = b.tube(secs, NR, TE);
    if (BUST) for (let i = tr[0]; i < tr[tr.length - 1] + NR; i++) { const P = b.pos, y = P[i * 3 + 1]; if (P[i * 3 + 2] > torsoAt(y, g)[2]) P[i * 3 + 2] += bustZ(P[i * 3], y); }
    b.cap(tr[0], NR, PANTS, [[HIPS, 1]], [0, 0.9, 0], 0.02);
    // ---- neck and collar
    b.gm = 0;
    const NK = L.neck, NW = [[[CHEST, 1]], [[CHEST, 0.7], [HEAD, 0.3]], [[CHEST, 0.25], [HEAD, 0.75]], [[HEAD, 1]]], NT = [0.86, 0.86, 0.82, 0.8];
    b.tube(NECK.map((s, i) => [[0, s[0], s[3]], [s[1] * NK, 0, 0], [0, 0, s[2] * NK], SKIN, NW[i], false, NT[i]]), q ? 12 : 8, 2);
    // the collar: a band standing round the foot of the neck, following it down in front and up over the shoulders
    // behind, from a little inside the torso to just over a centimetre above it; the garment code's fraction is how far
    // above the foot of the neck a corner is, for the shader to sew it down
    const cl = L.outfit === 1 ? TUNIC : TRIM, foot = [];
    for (let k = 0; k < N; k++) foot.push(neckFoot(k / N * Math.PI * 2, g, NK));
    let cr = -1;
    for (const [dy, o, tint] of [[-0.012, 0.007, 1], [0.003, 0.011, 1], [0.01, 0.01, 0.95], [0.0135, 0.004, 0.75], [0.0135, 0, 0.6]]) {
      const r = b.pos.length / 3;
      b.gm = G_COLLAR + dy / 0.03;
      for (let k = 0; k < N; k++) {
        const t = k / N * Math.PI * 2, ct = Math.cos(t), st = Math.sin(t), y = foot[k] + dy, n = neckAt(y, NK);
        const ox = ct / n[0], oz = st / n[1], ol = Math.hypot(ox, oz);
        b.vert(n[0] * ct + ox / ol * o, y, n[2] + n[1] * st + oz / ol * o, cl, [[CHEST, 1]], tint);
      }
      if (cr >= 0) b.bridge(cr, r, N);
      cr = r;
    }
    // ---- a laced slit below the collar
    b.gm = 0;
    if (L.vneck && q) {
      const P = (x, y, o) => [x, y, torsoZ(x, y, g) + o], W = [[CHEST, 1]], yb = 1.318, yt = 1.44, hw = 0.02;
      const s0 = b.vert(...P(-hw, yt, 0.003), TRIM, W, 0.55), s1 = b.vert(...P(hw, yt, 0.003), TRIM, W, 0.55), s2 = b.vert(...P(0, yb, 0.003), TRIM, W, 0.75);
      b.idx.push(s0, s2, s1);
      for (let k = 0; k < 3; k++) { const y = yb + 0.034 + k * 0.03, w2 = hw * (y - yb) / (yt - yb) + 0.007, t = k % 2 ? 0.004 : -0.004; b.ribbon([P(-w2, y + 0.0035 + t, 0.006), P(w2, y + 0.0035 - t, 0.006)], [P(-w2, y - 0.0035 + t, 0.006), P(w2, y - 0.0035 - t, 0.006)], SHIRT, W, 0.95); }
    }
    }
    // (behind the photo-real neck, whose foot is ragged, a plain one a little inside it)
    else b.tube(NECK.map((s, i) => [[0, s[0] - 0.015, s[3] - 0.022], [s[1] * L.neck * 0.8, 0, 0], [0, 0, s[2] * L.neck * 0.91], SKIN, [[[CHEST, 1]], [[CHEST, 0.7], [HEAD, 0.3]], [[CHEST, 0.25], [HEAD, 0.75]], [[HEAD, 1]]][i], false, 0.85]), q ? 10 : 6, 2);
    // ---- the tunic's skirt, flaring over the hips, with a darker border
    const hem = [];
    // (wide enough for the thighs as well as the hips: on a slim build with strong legs they would show through its sides)
    const thighX = y => y >= 0.96 ? 0 : 0.095 + G * TK * (y > 0.89 ? lerp(0.088, 0.07, (y - 0.89) / 0.07) : 0.088);
    const H = (y, o, reg, cut, tint) => { const t = torsoAt(Math.max(y, 0.93), g); hem.push([[0, y, 0], [Math.max(t[0] + o, thighX(y) + 0.005 + o * 0.35), 0, 0], [0, 0, t[1] + o], reg, wHem, cut, tint]); };
    // (closer rings under the belt, where a thigh swung up pushes the skirt out: THIGH_GLSL)
    H(1.0, 0.004, TUNIC, false, 0.8); H(0.975, 0.008, TUNIC, false, 0.85); H(0.95, 0.012, TUNIC, false, 0.9); H(0.925, 0.0165, TUNIC, false, 0.95); H(0.9, 0.021, TUNIC); H(0.842, 0.03, TUNIC);
    H(0.842, 0.03, TRIM, true, 1.25); H(0.802, 0.037, TRIM, false, 1.25); H(0.798, 0.033, TRIM, false, 0.8); H(0.82, 0.014, TRIM, false, 0.5);
    b.gm = G_SKIRT;
    // (the border's inner fold marked apart, G_SKIRT + 0.1, for THIGH_MAIN to leave where it is: moved out over the
    // thighs or the seat with the rest it would come out through the border; only ever moved out, the border stays
    // over it)
    const hr = b.tube(hem, N, 2.4);
    for (let i = hr[hr.length - 1]; i < hr[hr.length - 1] + N; i++) b.gar[i] = G_SKIRT + 0.1;
    // ---- belt and buckle, pouch
    const bt = y => torsoAt(y, g);
    b.gm = G_BELT;
    b.tube([[[0, 0.98, 0], [bt(0.98)[0] + 0.006, 0, 0], [0, 0, bt(0.98)[1] + 0.007], BELT, wTorso(0.98), false, 0.7], [[0, 0.986, 0], [bt(0.99)[0] + 0.014, 0, 0], [0, 0, bt(0.99)[1] + 0.015], BELT, wTorso(0.99)],
      [[0, 1.032, 0], [bt(1.03)[0] + 0.014, 0, 0], [0, 0, bt(1.03)[1] + 0.015], BELT, wTorso(1.03)], [[0, 1.038, 0], [bt(1.04)[0] + 0.005, 0, 0], [0, 0, bt(1.04)[1] + 0.006], BELT, wTorso(1.04), false, 0.7]], N, TE);
    b.gm = 0;
    if (q) {
      const zb = bt(1.0)[1] + 0.017;
      b.tube([[[0, 1.009, zb], [0.025, 0, 0], [0, 0.027, 0], METAL, wTorso(1.0), false, 0.75], [[0, 1.009, zb + 0.005], [0.025, 0, 0], [0, 0.027, 0], METAL, wTorso(1.0)], [[0, 1.009, zb + 0.005], [0.016, 0, 0], [0, 0.018, 0], METAL, wTorso(1.0), false, 1.2],
        [[0, 1.009, zb + 0.002], [0.014, 0, 0], [0, 0.016, 0], BELT, wTorso(1.0), false, 0.6]], 8, 3.2);
    }
    if (L.pouch) {
      b.gm = G_POUCH;           // (kept outside the thigh with the skirt: THIGH_GLSL)
      const px = 0.118 * g, pz = bt(0.96)[1] * 0.74 + 0.03, n = q ? 8 : 6;
      const S = (y, rx, rz, cut, tint) => [[px, y, pz], [rx, 0, rz * 0.5], [-rz * 0.35, 0, rz], BELT, wHem, cut, tint];
      const pr = b.tube([S(0.992, 0.03, 0.017, false, 1.12), S(0.955, 0.034, 0.02, false, 1.12), S(0.953, 0.036, 0.022, true, 0.8), S(0.915, 0.036, 0.024, false, 0.86), S(0.9, 0.03, 0.02, false, 0.7)], n, 3.4);
      b.cap(pr[pr.length - 1], n, BELT, wHem, [px, 0.95, pz], 0.004, 0.7); b.cap(pr[0], n, BELT, wHem, [px, 0.95, pz], 0.003, 1.12);
      b.gm = 0;
    }
    if (L.sign === 'lurker') leaves(b, L, q);
    // (what lies over the chest, to be lifted clear of a photo-real one once that is built: [first corner, how many, how far off it])
    const over = [];
    let tail = null;
    // ---- a strap from the right shoulder to the left hip (a crate keeper's: broad pale webbing with a dark edge, off a crate)
    if (L.sign === 'keeper') {
      const n = q ? (real ? 48 : 28) : 16;
      for (const [half, o, tint] of [[0.047, 0.011, 0.2], [0.034, 0.0145, 1]]) {
        const first = b.pos.length / 3;
        for (let k = 0; k < n; k++) for (const s of [half, -half]) {
          const ph = k / n * Math.PI * 2, x0 = Math.sin(ph), y = clamp(1.238 - 0.222 * x0 + s, 0.99, 1.462), t = torsoAt(y, g), x = sq(x0, TE) * (t[0] + o), cz = sq(Math.cos(ph), TE);
          b.vert(x, y, t[2] + cz * (t[1] + o) + (cz > 0 ? bustZ(x, y) : cz < 0 ? -Math.max(0, hoodAt(L, x, y) - 0.004) : 0), SIGN, wTorso(y), tint);
        }
        for (let k = 0; k < n; k++) { const a = first + k * 2, c = first + ((k + 1) % n) * 2; b.idx.push(a, a + 1, c, c, a + 1, c + 1); }
        over.push([first, n * 2, o - 0.004, tint === 1]);
      }
    } else if (L.strap) {
      const n = q ? (real ? 48 : 28) : 14, half = 0.021, first = b.pos.length / 3;
      b.gm = G_STRAP;
      const at = (ph, off) => {
        const x0 = Math.sin(ph), y = clamp(1.238 - 0.222 * x0 + off, 0.99, 1.462), t = torsoAt(y, g), x = sq(x0, TE) * (t[0] + 0.008), cz = sq(Math.cos(ph), TE);
        return [x, y, t[2] + cz * (t[1] + 0.008) + (cz > 0 ? bustZ(x, y) : cz < 0 ? -Math.max(0, hoodAt(L, x, y) - 0.004) : 0)];
      };
      for (let k = 0; k < n; k++) { const ph = k / n * Math.PI * 2, p0 = at(ph, half), p1 = at(ph, -half); b.vert(p0[0], p0[1], p0[2], BELT, wTorso(p0[1]), 0.92); b.vert(p1[0], p1[1], p1[2], BELT, wTorso(p1[1]), 0.8); }
      for (let k = 0; k < n; k++) { const a = first + k * 2, c = first + ((k + 1) % n) * 2; b.idx.push(a, a + 1, c, c, a + 1, c + 1); }
      over.push([first, n * 2, 0.007]);
      b.gm = 0;
    }
    // ---- a scarf round the neck with one end hanging, or a hood lying on the back
    if (L.scarf) {
      const n = q ? 14 : 8, m = q ? 7 : 5, first = b.pos.length / 3, W = [[CHEST, 1]];
      b.gm = G_SCARF;
      for (let k = 0; k < n; k++) {
        const ph = k / n * Math.PI * 2, cp = Math.cos(ph), cx = Math.sin(ph) * SCARF_R[0], cz = cp * SCARF_R[1] + SCARF_R[2], yc = SCARF_Y[0] - SCARF_Y[1] * cp - SCARF_Y[2] * (2 * cp * cp - 1);
        for (let j = 0; j < m; j++) { const a = j / m * Math.PI * 2, rr = 0.031 + 0.007 * Math.sin(ph * 3 + L.seed); b.vert(cx + Math.sin(ph) * Math.cos(a) * rr, yc + Math.sin(a) * rr * 1.2, cz + cp * Math.cos(a) * rr, SCARF, W, 0.82 + 0.22 * Math.sin(a)); }
      }
      for (let k = 0; k < n; k++) for (let j = 0; j < m; j++) { const a = first + k * m + j, c = first + k * m + (j + 1) % m, a2 = first + ((k + 1) % n) * m + j, c2 = first + ((k + 1) % n) * m + (j + 1) % m; b.idx.push(a, a2, c, c, a2, c2); }
      const [z0, z1] = scarfEndZ(g), SW = k => [[CHEST, 1 - k], [SCARFB, k]];   // (its end swings: swingHair)
      b.gm = G_TAIL;
      // [x, y, z, half width, half depth, share of the swinging bone, how light]
      let secs = [[0.045, 1.46, z0 + 0.012, 0.026, 0.012, 0, 1], [0.052, 1.38, z0 + 0.014, 0.029, 0.01, 0.35, 0.9], [0.06, 1.3, z1 + 0.012, 0.031, 0.008, 0.8, 1.05], [0.062, 1.285, z1 + 0.012, 0.03, 0.006, 1, 0.8]];
      // (over a photo-real chest, with its lapels, it needs corners in between to lie on it)
      if (real) secs = secs.flatMap((s, i) => i < 2 ? [s, s.map((v, k) => lerp(v, secs[i + 1][k], 1 / 3)), s.map((v, k) => lerp(v, secs[i + 1][k], 2 / 3))] : [s]);
      const tl = b.tube(secs.map(s => [[s[0], s[1], s[2]], [s[3], 0, 0], [0, 0, s[4]], SCARF, s[5] ? SW(s[5]) : W, false, s[6]]), q ? 8 : 6, 2.6);
      tail = { at: tl, n: q ? 8 : 6, secs };
      b.cap(tl[tl.length - 1], q ? 8 : 6, SCARF, SW(1), [0.06, 1.35, z1], 0, 0.8);
      tail.cap = b.pos.length / 3 - 1;
      b.gm = 0;
    } else if (L.hood) {
      // A hood lying down: its pouch flattened on the back from the neckline to a rounded point between the shoulder
      // blades (tucked under the rim at the top, thickest just below it where it is doubled over, thinning to the point
      // and the edges, with soft folds running down), and the rolled rim of its opening lying round the back and sides of
      // the neck and coming down to the front of the collar. Woven like the tunic, in its colour. Shaded darker in the
      // hollows between the folds, where its edges curl under, and just under the rim, which hangs over it; the shadow it
      // throws on the back round it is the shader's (HOOD_GLSL).
      const W = [[CHEST, 1]], nu = q ? 12 : 6, nv = q ? 10 : 5, first = b.pos.length / 3, sk = hoodSk(L);
      const backZ = (x, y) => { const t = torsoAt(y, g), u = Math.min(0.999, Math.abs(x) / t[0]); return t[2] - t[1] * Math.pow(1 - Math.pow(u, TE), 1 / TE); };
      b.gm = G_HOOD;
      for (let j = 0; j <= nv; j++) {
        const v = j / nv, hw = hoodW(v);
        for (let i = 0; i <= nu; i++) {
          const u = i / nu * 2 - 1, x = u * hw + sk * v * v, y = HOOD_Y - HOOD_H * v - 0.014 * u * u * (1 - v), fold = hoodFold(L, u, v);
          b.vert(x, y, backZ(x, y) - hoodTh(L, u, v), TUNIC, W, (0.86 + 0.14 * (1 - v)) * (1 - 0.4 * Math.pow(Math.abs(u), 2.2)) * (1 + (0.2 * fold - 0.14 * Math.max(0, -fold) ** 2) * (1 - 0.4 * v)) * (0.66 + 0.34 * smooth(0, 0.22, v)));
        }
      }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = first + j * (nu + 1) + i, c = a + nu + 1; b.idx.push(a, c, a + 1, a + 1, c, c + 1); }
      const ns = q ? 15 : 7, nr = q ? 8 : 5, secs = [];
      for (let k = 0; k <= ns; k++) {
        const e = Math.abs(k / ns * 2 - 1), ph = Math.PI + (k / ns * 2 - 1) * 2.45, sp = Math.sin(ph), cp = Math.cos(ph);
        const R = 0.096 - 0.01 * Math.pow(e, 1.5) - 0.019 * Math.pow(e, 4), rr = 0.013 * (1 - 0.45 * e * e), x = sp * R, z = cp * R * 0.93 + 0.006;
        const y = torsoTop(x, z, g, 1.44) + rr * (0.75 - 0.5 * Math.pow(e, 4)) + 0.004 * Math.sin(e * Math.PI);
        secs.push([[x, y, z], [sp * rr * 1.25, 0, cp * rr * 1.25 * 0.93], [0, rr, 0], TUNIC, W, false, 0.94 - 0.1 * e]);
      }
      const rim = b.tube(secs, nr, 2);
      b.cap(rim[0], nr, TUNIC, W, b.centre(rim[1], nr), 0.003, 0.84); b.cap(rim[ns], nr, TUNIC, W, b.centre(rim[ns - 1], nr), 0.003, 0.84);
      b.gm = 0;
    }
    // ---- a leather guard over the left shoulder: two curved plates laid over the top and outside of the shoulder and
    // the upper arm, the upper one overlapping the lower, each a few millimetres thick and flaring a little at its lower
    // edge, with stitching along it (G_GUARD: the fraction of the garment code is how far down the plate a corner is,
    // -0.4 to 0.4) and two rivets on the upper one; and a strap round the arm below them. Built round the arm as it
    // lies in the bind pose (straight out along x, its top up) and moving with the upper arm, so when the arm hangs
    // down they cover the outside of the shoulder.
    if (L.guard) {
      const W = x => x - 0.185 < DLS ? dlW(1, x - 0.185) : [[UPL, 1]], A = L.arm, nu = q ? 12 : 6, nv = q ? 3 : 1;
      // the arm's half thickness (up, forward) at s out from the shoulder joint, as its sections below
      const AR = [[-0.04, 0.02], [-0.032, 0.039], [-0.017, 0.054], [0, 0.06], [0.03, 0.062], [0.07, 0.061], [0.12, 0.06], [0.17, 0.056]];
      const ar = s => { for (let i = 0; i < AR.length - 1; i++) if (s <= AR[i + 1][0] || i === AR.length - 2) return lerp(AR[i][1], AR[i + 1][1], clamp((s - AR[i][0]) / (AR[i + 1][0] - AR[i][0]), 0, 1)) * A; };
      const at = (s, ph, o) => { const r = ar(s) + o; return [0.185 + s, 1.44 + Math.cos(ph) * (ar(s) * shY(s) + o), Math.sin(ph) * (r + 0.002)]; };
      for (const [a, c, gap, PH] of [[0.045, 0.118, 0.008, 1.75], [-0.036, 0.062, 0.013, 2.0]]) {
        const first = b.pos.length / 3, row = nu + 1, side = row * (nv + 1);
        for (const th of [0, 0.004]) for (let j = 0; j <= nv; j++) {
          const v = j / nv, sv = lerp(a, c, v), fl = 0.006 * v * v;
          b.gm = G_GUARD + lerp(-0.4, 0.4, v);
          for (let i = 0; i <= nu; i++) {
            const u = i / nu * 2 - 1, ph = u * PH, p = at(sv, ph, gap + fl - th);
            b.vert(p[0], p[1], p[2], BELT, W, th ? 0.55 : (0.8 + 0.2 * Math.cos(ph * 0.7)) * (j === nv ? 0.82 : 1));
          }
        }
        const quad = (p0, p1, p2, p3) => b.idx.push(p0, p1, p2, p2, p1, p3);
        for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const o = first + j * row + i; quad(o, o + row, o + 1, o + row + 1); quad(side + o + 1, side + o + row + 1, side + o, side + o + row); }
        // its edges: top and bottom, then the two ends
        for (let i = 0; i < nu; i++) { const t = first + i, d = first + nv * row + i; quad(side + t, t, side + t + 1, t + 1); quad(d, side + d, d + 1, side + d + 1); }
        for (let j = 0; j < nv; j++) { const l = first + j * row, r = l + nu; quad(l, side + l, l + row, side + l + row); quad(side + r, r, side + r + row, r + row); }
        b.gm = 0;
        if (q && gap > 0.01) for (const ph of [-0.65, 0.65]) { const p = at(lerp(a, c, 0.42), ph, gap + 0.001); b.blob(p, [0.0055, 0.0055, 0.0055], 3, 6, METAL, W); }
      }
      b.gm = 0;
      const sr = ar(0.146) + 0.004;
      b.tube([[[0.185 + 0.134, 1.44, 0], [0, sr - 0.002, 0], [0, 0, sr], BELT, W, false, 0.6], [[0.185 + 0.137, 1.44, 0], [0, sr + 0.002, 0], [0, 0, sr + 0.004], BELT, W, false, 0.85],
        [[0.185 + 0.155, 1.44, 0], [0, sr + 0.002, 0], [0, 0, sr + 0.004], BELT, W, false, 0.85], [[0.185 + 0.158, 1.44, 0], [0, sr - 0.002, 0], [0, 0, sr], BELT, W, false, 0.6]], q ? 12 : 8, 2);
    }
    // a hunter's paint again, a broad band round each upper arm (over a sleeve or on the skin), to be known from the side and behind
    if (L.sign === 'hunter') for (let sg = -1; sg <= 1; sg += 2) {
      const W = [[sg < 0 ? UPR : UPL, 1]], n = q ? 14 : 8, at = (s, o) => [[sg * (0.185 + s), 1.44, 0], [0, 0.063 * A + o, 0], [0, 0, 0.063 * A + o], SIGN, W];
      b.tube([at(0.125, 0.001), at(0.13, 0.006), at(0.222, 0.006), at(0.227, 0.001)], n, 2);
    }
    // ---- arms (built straight out to each side): a round shoulder, sleeve, forearm with a bracer or wraps, fist
    for (let sg = -1; !real && sg <= 1; sg += 2) {
      const UP = sg < 0 ? UPR : UPL, FO = sg < 0 ? FOR : FOL, HA = sg < 0 ? HAR : HAL;
      const w = s => s < DLS ? dlW(sg, s) : s <= 0.235 ? [[UP, 1]] : s < 0.335 ? [[UP, 1 - (s - 0.235) / 0.1], [FO, (s - 0.235) / 0.1]] : [[FO, 1]];
      const arm = [];
      const P = (s, ry, rz, reg, cut, tint) => arm.push([[sg * (0.185 + s), 1.44, 0], [0, ry * A * shY(s), 0], [0, 0, rz * A], reg, w(s), cut, tint]);
      const cp = bare ? SKIN : TUNIC;
      P(-0.04, 0.02, 0.022, cp); P(-0.032, 0.039, 0.042, cp); P(-0.017, 0.054, 0.057, cp); P(0, 0.06, 0.063, cp); P(0.03, 0.062, 0.064, cp); P(0.07, 0.061, 0.063, cp);
      if (bare) {
        P(0.105, 0.059, 0.061, SKIN); P(0.105, 0.059, 0.061, TRIM, true, 0.7); P(0.107, 0.064, 0.066, TRIM); P(0.13, 0.062, 0.064, TRIM); P(0.132, 0.057, 0.059, TRIM, false, 0.7); P(0.132, 0.057, 0.059, SKIN, true, 0.85);
        P(0.17, 0.054, 0.056, SKIN);
      } else if (!long) {
        P(0.12, 0.06, 0.062, TUNIC); P(0.156, 0.059, 0.061, TUNIC); P(0.158, 0.062, 0.064, TRIM, true); P(0.18, 0.061, 0.063, TRIM); P(0.181, 0.052, 0.054, TRIM, false, 0.45); P(0.181, 0.052, 0.054, SKIN, true, 0.8);
      } else { P(0.12, 0.06, 0.062, TUNIC); P(0.17, 0.056, 0.058, TUNIC, false, 0.94); }
      const lo = long ? TUNIC : SKIN, pd = long ? 0.004 : 0;
      P(0.225, 0.048 + pd, 0.05 + pd, lo); P(0.285, 0.045 + pd, 0.047 + pd, lo, false, long ? 0.9 : 1); P(0.325, 0.049 + pd, 0.05 + pd, lo); P(0.358, 0.048 + pd, 0.049 + pd, lo);
      const br = L.wraps ? SHIRT : BELT, wt = L.wraps ? 0.62 : 0.9, w0 = L.wraps ? 0.8 : 1, bp = L.wraps ? 0.003 : 0.006;
      P(0.358, 0.048 + pd, 0.049 + pd, br, true, 0.6); P(0.36, 0.048 + bp, 0.049 + bp, br, false, w0); P(0.395, 0.045 + bp, 0.046 + bp, br, false, wt); P(0.43, 0.041 + bp, 0.043 + bp, br, false, w0); P(0.465, 0.036 + bp, 0.039 + bp, br, false, wt); P(0.498, 0.032 + bp, 0.036 + bp, br, false, w0);
      P(0.5, 0.032, 0.037, br, false, 0.5); P(0.5, 0.032, 0.037, SKIN, true, 0.85); P(0.525, 0.03, 0.036, SKIN);
      b.gm = G_ARM;
      const ar = b.tube(arm, NL, 2.15);
      b.cap(ar[0], NL, cp, dlW(sg, -1), [sg * 0.3, 1.44, 0]);
      b.gm = 0;
      // the hand: far off a loose fist, a mitten round whatever it holds; close up a palm, thumb and jointed fingers
      if (q) buildHand(b, L, sg, HA, FO);
      else {
        const hw = [[HA, 1]], S = L.hand, hx = s => sg * (0.185 + 0.55 + (s - 0.55) * S), n = 6;
        const wa = SL ? A : 1;          // (the slight build's slimmer wrist)
        const hand = [[[hx(0.522), 1.44, 0], [0, 0.029 * wa, 0], [0, 0, 0.035 * wa], SKIN, [[FO, 1]]], [[hx(0.538), 1.4385, 0.001], [0, 0.03 * S, 0], [0, 0, 0.041 * S], SKIN, hw], [[hx(0.566), 1.437, 0.002], [0, 0.033 * S, 0], [0, 0, 0.045 * S], SKIN, hw],
          [[hx(0.6), 1.435, 0.002], [0, 0.033 * S, 0], [0, 0, 0.044 * S], SKIN, hw, false, 0.95], [[hx(0.622), 1.432, 0.002], [0, 0.027 * S, 0], [0, 0, 0.039 * S], SKIN, hw, false, 0.86]];
        const hr = b.tube(hand, n, 3.4);
        b.cap(hr[hr.length - 1], n, SKIN, hw, [hx(0.57), 1.44, 0], 0.005 * S, 0.84);
      }
    }
    // ---- legs, and boots with a turned-down cuff
    for (let sg = -1; sg <= 1; sg += 2) {
      const TH = sg < 0 ? THR : THL, SH = sg < 0 ? SHR : SHL, FT = sg < 0 ? FTR : FTL;
      const w = t => t <= -0.02 ? [[HIPS, 1]] : t < 0.08 ? [[HIPS, 1 - (t + 0.02) / 0.1], [TH, (t + 0.02) / 0.1]] : t <= 0.39 ? [[TH, 1]] : t < 0.5 ? [[TH, 1 - (t - 0.39) / 0.11], [SH, (t - 0.39) / 0.11]] : t < 0.84 ? [[SH, 1]] : [[SH, 1 - (t - 0.84) / 0.09], [FT, (t - 0.84) / 0.09]];
      const leg = [];
      const tk = t => 1 + (TK - 1) * (1 - smooth(0.04, 0.42, t));
      const P = (t, rx, rz, reg, zo, cut, tint) => leg.push([[sg * 0.095, 0.89 - t, zo || 0], [rx * G * tk(t), 0, 0], [0, 0, rz * G * (1 + 0.5 * (tk(t) - 1))], reg, w(Math.min(t, 0.93)), cut, tint]);
      const fw = [[FT, 1]], x = sg * 0.095;
      if (!real) {
      // (the thigh fuller in front, the knee narrower with its cap forward, the calf full behind it and down into the boot)
      P(-0.07, 0.07, 0.085, PANTS); P(0, 0.088, 0.1, PANTS); P(0.1, 0.088, 0.097, PANTS, 0.004); P(0.25, 0.079, 0.087, PANTS, 0.008); P(0.38, 0.063, 0.067, PANTS, 0.004); P(0.445, 0.058, 0.063, PANTS, 0.008, false, 1.1);
      P(0.5, 0.059, 0.066, PANTS, -0.006); P(0.545, 0.062, 0.071, PANTS, -0.013);
      P(0.545, 0.062, 0.071, CUFF, -0.013, true, 0.6); P(0.547, 0.074, 0.083, CUFF, -0.013); P(0.59, 0.073, 0.082, CUFF, -0.014); P(0.592, 0.066, 0.075, CUFF, -0.014, false, 0.6);
      P(0.592, 0.066, 0.075, BOOTS, -0.014, true, 0.8); P(0.63, 0.063, 0.072, BOOTS, -0.013); P(0.72, 0.053, 0.059, BOOTS, -0.008); P(0.82, 0.046, 0.052, BOOTS, -0.002, false, 0.92); P(0.89, 0.047, 0.055, BOOTS, 0, false, 0.9);
      b.gm = G_LEG;
      const lr = b.tube(leg, NL, 2.2);
      b.cap(lr[0], NL, PANTS, [[HIPS, 1]], [sg * 0.095, 0.7, 0]);
      b.gm = G_FOOT;
      const n = q ? 10 : 6;
      const fs = (z, hw2, tp, bot) => [[x, (tp + bot) / 2, z], [hw2, 0, 0], [0, (tp - bot) / 2, 0], BOOTS, fw];
      const foot = [fs(-0.082, 0.032, -0.006, -0.052), fs(-0.06, 0.05, 0.03, -0.067), fs(-0.01, 0.056, 0.046, -0.067), fs(0.045, 0.059, 0.018, -0.067), fs(0.105, 0.061, -0.004, -0.067), fs(0.152, 0.056, -0.014, -0.066), fs(0.182, 0.04, -0.03, -0.062)];
      const fr = b.tube(foot, n, 2.7);
      b.cap(fr[0], n, BOOTS, fw, [x, -0.02, 0], 0.01); b.cap(fr[fr.length - 1], n, BOOTS, fw, [x, -0.03, 0.05], 0.012);
      b.gm = 0;
      } else {
        b.gm = G_LEG; P(0.545, 0.064, 0.073, CUFF, -0.013, false, 0.6); P(0.547, 0.074, 0.083, CUFF, -0.013); P(0.59, 0.073, 0.082, CUFF, -0.014); P(0.6, 0.062, 0.071, CUFF, -0.013, false, 0.6); b.tube(leg, NL, 2.2); b.gm = 0;
      }
    }
    if (real) { HK.Real.body(b, L, q, PARTS); layOnChest(b, over, tail, t => torsoAt(t, g)[2]); }
    // ---- painted shade: lighter chest, darker under the arms, inside the legs and at the soles
    for (let i = 0; i < b.reg.length; i++) {
      const x = b.pos[i * 3], y = b.pos[i * 3 + 1], z = b.pos[i * 3 + 2], r = b.reg[i], ax = Math.abs(x);
      let t = 1;
      if ((r === TUNIC || r === VEST) && ax < 0.19 && y > 0.99) t = (0.9 + 0.13 * smooth(1.08, 1.4, y)) * (1 - 0.18 * smooth(0.11, 0.165, ax) * smooth(1.43, 1.3, y)) * (z < 0 ? 0.95 : 1);
      else if (r === PANTS) t = (1 - 0.22 * smooth(0.075, 0.03, ax) * smooth(0.45, 0.85, y)) * (0.88 + 0.12 * smooth(0.15, 0.6, y));
      else if (r === BOOTS && y < 0.06) t = y < -0.04 ? 0.5 : 0.86 + 0.14 * smooth(-0.04, 0.03, y);
      b.tint[i] *= t;
    }
  }

  // ------------------------------------------------------------------ the head (built round its own centre, then scaled and placed)
  const HR = [0.094, 0.122, 0.106], EX = 0.0365, EY = 0.014;
  const gs = (a, b, s) => Math.exp(-(a * a + b * b) / (s * s));
  // Head shapes (the menu's Head; B.look gives each face one, F.shape). Each is a few numbers the head below is shaped by:
  //   wide   the whole head's width
  //   jaw    how much narrower it gets from the ears down to the chin, and jawP where (1: evenly all the way down, 2 and
  //          more: staying wide past the mouth and turning in under it)
  //   sq     squaring off the jaw's corners (0 round as an egg, 1 the jaw as square as it can go), sqN how sharply
  //   chinY  the face this much longer (or shorter) below the nose, and crown the head this much taller above the brow
  //   chin   how far the chin comes forward and chinW how wide it is; cheek the cheekbones; full soft, round cheeks
  //          (less than 0: hollow under the cheekbones); ridge the brow over the eyes and sock how deep the eyes sit
  //   nose   the nose's size
  const HEADS = [
    { wide: 1, jaw: 0.3, jawP: 1.5, sq: 0, sqN: 3, chinY: 0, crown: 0, chin: 0.009, chinW: 1, cheek: 0.004, full: 0, ridge: 0.005, sock: 0.0085, nose: 1.02 },               // oval
    { wide: 1.04, jaw: 0.18, jawP: 2, sq: 0.9, sqN: 3.5, chinY: 0.06, crown: -0.06, chin: 0.009, chinW: 1.6, cheek: 0.004, full: 0, ridge: 0.008, sock: 0.0095, nose: 1.06 },   // square
    { wide: 1.08, jaw: 0.16, jawP: 1.3, sq: 0.15, sqN: 2.6, chinY: -0.16, crown: -0.12, chin: 0.005, chinW: 1.3, cheek: 0.003, full: 0.007, ridge: 0.003, sock: 0.007, nose: 0.9 },   // round
    { wide: 0.93, jaw: 0.24, jawP: 1.6, sq: 0.1, sqN: 3, chinY: 0.3, crown: 0.12, chin: 0.011, chinW: 0.85, cheek: 0.003, full: -0.002, ridge: 0.006, sock: 0.009, nose: 1.1 },   // narrow
    { wide: 1.05, jaw: 0.5, jawP: 1.25, sq: 0, sqN: 3, chinY: 0.08, crown: 0.04, chin: 0.011, chinW: 0.7, cheek: 0.005, full: 0, ridge: 0.004, sock: 0.008, nose: 0.96 },      // heart
    { wide: 1.02, jaw: 0.2, jawP: 2, sq: 0.5, sqN: 3, chinY: 0.1, crown: -0.02, chin: 0.014, chinW: 1.35, cheek: 0.01, full: -0.006, ridge: 0.014, sock: 0.012, nose: 1.2 }  // rugged
  ];
  // how much wider the head is made at each height (below the middle: narrower toward the chin, squared off at the jaw's
  // corners). A function of the height alone, so faceZ can undo it.
  const jawK = (y, F) => {
    let k = F.wide;
    if (y < 0) {
      const t = Math.min(1, -y / 0.122);
      k *= 1 - F.jaw * Math.pow(t, F.jawP);
      if (F.sq) k *= 1 + F.sq * (Math.pow(Math.max(1e-4, 1 - Math.pow(t, F.sqN)), 1 / F.sqN) / Math.sqrt(Math.max(1e-4, 1 - t * t)) - 1);
    }
    return k;
  };
  // the face longer below the nose and the crown taller above the brow: the shaped head's heights from the round one's,
  // smoothly (no crease where the stretching starts), and back again
  const ramp = d => d <= 0 ? 0 : d < 0.03 ? d * d / 0.06 : d - 0.015;
  const fy = (y, F) => y + F.crown * ramp(y - 0.056) - F.chinY * ramp(-0.045 - y);
  const fyInv = (y, F) => { let b = y; for (let i = 0; i < 6; i++) b = y - F.crown * ramp(b - 0.056) + F.chinY * ramp(-0.045 - b); return b; };
  // (behind the jaw, where the neck goes in, the head narrows no more than an oval one does, so a narrow jaw doesn't
  // leave the neck showing beside it. Only the sides and back: faceZ's points on the face get jawK as it is.)
  const jawX = (y, z, F) => {
    const k = jawK(y, F);
    if (y >= 0 || z > 0.05) return k;
    const kb = Math.max(k, F.wide * (1 - 0.3 * Math.pow(Math.min(1, -y / 0.122), 1.5)));
    return kb + (k - kb) * smooth(-0.04, 0.05, z);
  };
  function shapeHead(p, F) {
    let x = p[0], y = p[1], z = p[2];
    x *= jawX(y, z, F);
    // (below the middle: narrower at the jaw; behind, tucked in toward the neck with no step at ear height; in front the
    // jaw comes forward under the face, so the mouth and chin stand out in profile instead of the face sloping away
    // under the nose like the bottom of an egg)
    if (y < 0) {
      const k = Math.min(1, -y / 0.122);
      if (z < 0) z *= (1 - 0.36 * k) * (1 + 0.05 * smooth(0.22, 0, k));
      else { const t = Math.max(0, (k - 0.25) / 0.75); z *= (1 - 0.1 * k * k) * (1 + 0.95 * Math.pow(t, 2.2)); }
    }
    else if (z < 0) z *= 1 + 0.05 * (1 - y / 0.122);                                          // a little more skull behind
    if (z > 0) {
      const ax = Math.abs(x), cw = 0.0008 * F.chinW * F.chinW;
      z *= 0.94;
      z -= F.sock * gs(ax - EX * F.gap, y - EY, 0.021);                                       // eye sockets
      z += F.ridge * Math.exp(-(x * x) / 0.0034 - ((y - 0.046) * (y - 0.046)) / 0.00018);     // brow
      z += F.cheek * gs(ax - 0.05, y + 0.022, 0.023);                                         // cheekbones
      z += F.full * gs(ax - 0.05, y + 0.05, 0.026);                                           // full (or hollow) cheeks
      z += F.chin * Math.exp(-(x * x) / cw - ((y + 0.101) * (y + 0.101)) / 0.00025);          // chin
      z -= 0.0025 * Math.exp(-(x * x) / (cw * 0.75) - ((y + 0.08) * (y + 0.08)) / 0.00008);   // the dip above it
      z += 0.003 * Math.exp(-(x * x) / 0.001 - ((y + 0.055) * (y + 0.055)) / 0.0005);         // the mouth sits forward a little
    }
    p[0] = x; p[1] = fy(y, F); p[2] = z;
  }
  // how far forward the face is at (x, y): for seating the eyes, nose and mouth on it
  const _fp = [0, 0, 0];
  function faceZ(x, y, F) {
    const y0 = fyInv(y, F), x0 = x / jawK(y0, F), s = 1 - (x0 / HR[0]) * (x0 / HR[0]) - (y0 / HR[1]) * (y0 / HR[1]);
    _fp[0] = x0; _fp[1] = y0; _fp[2] = HR[2] * Math.sqrt(Math.max(0.02, s));
    shapeHead(_fp, F);
    return _fp[2];
  }
  // hair: how low it comes at the front, sides and back; how thick it is on top and at the sides; how tousled; whether
  // it hangs straight down from the widest part of the head (hang) and goes on down the back (drape)
  const HAIRS = [
    { front: 0.07, side: 0.03, back: -0.066, top: 0.031, sideT: 0.012, lump: 0.8, burn: 0.03, dip: 0.012, fringe: 0.6, lockH: 0.65, twist: 0.6 },   // short and tousled
    { front: 0.07, side: -0.078, back: -0.118, top: 0.021, sideT: 0.02, lump: 0.3, dip: 0.006, lockH: 0.3, twist: 0.15, hang: 1, drape: 1 },                                  // long
    { front: 0.076, side: 0.04, back: -0.04, top: 0.012, sideT: 0.004, lump: 0.2, dip: 0.002, lockH: 0.15, knot: 1 },                                             // top knot, sides shaved
    { front: 0.075, side: 0.03, back: -0.052, top: 0.0055, sideT: 0.004, lump: 0.1, burn: 0.02, dip: 0.002, lockH: 0.08, buzz: 1 },                               // cropped close
    { front: 0.06, side: -0.012, back: -0.08, top: 0.04, sideT: 0.036, lump: 0.5, dip: 0.006, lockH: 0.4, curl: 1 },                                                        // curls
    { front: 0.04, side: -0.082, back: -0.092, top: 0.023, sideT: 0.024, lump: 0.25, dip: 0.01, fringe: 1.2, lockH: 0.3, twist: 0.1, hang: 0.9 },                                        // bob with a fringe
    { front: 0.069, side: 0.02, back: -0.06, top: 0.015, sideT: 0.01, lump: 0.35, burn: 0.02, dip: 0.003, lockH: 0.3, twist: 0.05, tail: 1 },                                 // tied back
    { front: 0.078, side: 0.046, back: -0.03, top: 0.006, sideT: 0.004, lump: 0.15, dip: 0.002, lockH: 0.2, crest: 0.05 },                                       // a crest down the middle
    { front: 0.072, side: 0.002, back: -0.092, top: 0.03, sideT: 0.017, lump: 0.45, backV: 0.014, burn: 0.03, dip: 0.005, lockH: 0.45, twist: 0, locks: 15, tufts: [[0.0, 0.112, 0.05, 0.05, 0.02, 0.04]] },   // swept back
    null                                                                                                                                 // none
  ];
  // headwear (L.wear, picked on Your look or drawn from the seed): where it comes on the head, as heights on the round
  // head (before shapeHead) at the front, the sides and the back. 1 a cloth band round the head, its lower and upper
  // edges (clear of the brows and above the ears, lower at the back); 2 a bandana over the top, its lower edge (at the
  // hairline in front, knotted at the nape); 3 a wool cap, the bottom of its turned-up cuff (above the ears)
  const WEARS = [null, { lo: [0.059, 0.042, -0.013], hi: [0.088, 0.07, 0.017] }, { lo: [0.068, 0.037, -0.064] }, { lo: [0.064, 0.043, -0.034] }];
  const wearY = (P, a0) => { const az = Math.abs(a0); return lerp(lerp(P[0], P[1], smooth(0.35, 1.45, az)), P[2], smooth(1.75, 2.85, az)); };
  // the most hair there can be (how far out from the scalp) at height y on the round head, a0 round from the front, with
  // headwear P on: pressed flat under it and for m past its edges, and from there no thicker than it can come out from
  // under it, so none shows through it at its edges. (Further in under a cap or bandana, tucked right under the scalp:
  // where their corners are further apart their flat faces cut in a little between them, and the hair mustn't show there.)
  const wearLimit = (P, a0, y, m) => {
    let d = wearY(P.lo, a0) - m - y;
    if (P.hi) return 0.0022 + 1.3 * Math.max(0, d, y - wearY(P.hi, a0) - m);
    return d >= 0 ? 0.0022 + 1.3 * d : 0.0022 - 0.0052 * smooth(0.004, 0.016, -d);
  };
  // a point th down from the top of the round head and a0 round from the front, shaped (shapeHead), then o out from it
  // the way the hair is; and how far down the round head (th) height y is
  function headPt(th, a0, o, F, out) {
    const dx = Math.sin(th) * Math.sin(a0), dy = Math.cos(th), dz = Math.sin(th) * Math.cos(a0);
    out[0] = dx * HR[0]; out[1] = dy * HR[1]; out[2] = dz * HR[2]; shapeHead(out, F);
    out[0] += dx * o; out[1] += dy * o * 1.08; out[2] += dz * o;
    return out;
  }
  const thAt = y => Math.acos(clamp(y / HR[1], -0.98, 0.98));
  // how far back the body is at (x, y) in the head's own frame (neck, collar, a scarf, a hood lying on the back with its
  // rolled rim round the neck, shoulders and back), so hair down the back lies on it rather than through it. With roll,
  // a scarf is its roll round the neck as buildBody makes it, round (rr across and 1.2 rr high, at its thickest), rather
  // than a block round the neck: for headwear's ends hanging over it. (Needs setBuild for the look's build.)
  function backZOf(L, roll) {
    const hs = L.head, hy0 = 1.635 + HEAD_UP + (hs - 1) * 0.118, NK = L.neck, G = L.girth, rimY = L.hood ? torsoTop(0, -0.083, G, 1.44) : 0;
    return (x, y) => {
      const xb = Math.abs(x) * hs, yb = hy0 + y * hs;
      let zb = 1;
      if (yb > 1.44) { const n = neckAt(yb, NK); if (xb < n[0]) zb = n[2] - n[1] * Math.sqrt(1 - (xb / n[0]) ** 2); }
      if (yb > 1.5 && yb < 1.545 && xb < 0.076) zb = Math.min(zb, -0.074 * Math.sqrt(1 - (xb / 0.076) ** 2));
      if (L.scarf && !roll && yb > 1.49 && yb < 1.595 && xb < 0.135) zb = Math.min(zb, -0.13 * Math.sqrt(1 - (xb / 0.135) ** 2));
      if (L.scarf && roll && xb < SCARF_R[0]) {
        const cp = -Math.sqrt(1 - (xb / SCARF_R[0]) ** 2), yc = SCARF_Y[0] - SCARF_Y[1] * cp - SCARF_Y[2] * (2 * cp * cp - 1), u = (yb - yc) / 0.0456;
        if (Math.abs(u) < 1) zb = Math.min(zb, cp * (SCARF_R[1] + 0.038 * Math.sqrt(1 - u * u)) + SCARF_R[2]);
      }
      if (L.hood && yb > rimY - 0.008 && yb < rimY + 0.03 && xb < 0.112) zb = Math.min(zb, -0.102 * Math.sqrt(1 - (xb / 0.112) ** 2));
      if (yb < TOP) { const t = torsoAt(yb, G); if (xb < t[0]) zb = Math.min(zb, t[2] - t[1] * Math.pow(1 - Math.pow(xb / t[0], TE), 1 / TE) - hoodAt(L, xb, yb)); }
      return (zb - 0.004) / hs;
    };
  }
  // ---- what hangs from headwear's knot (wearKnot; in the head's own units): the knot's middle and size, and its ends.
  // A band round the head is knotted at the back, its two ends hanging down (with a ponytail none: it would hide them);
  // a bandana is knotted at the nape, its point hanging below the knot and its two ends out to either side. For each
  // end: where it comes out from under the knot (root), which way it sets off, across to its side (sx0, across for each
  // unit down, easing to sx1 lower down: wearPath), how long it is, how wide (half) at the root and at its end, and which
  // of the two ends' bones it swings with (a bandana's point, between its ends, with both). swing: whether they swing (not
  // a bandana's under a ponytail, which hangs over them); len, how long the ends that swing are.
  function wearKnot(L) {
    const WR = WEARS[L.wear || 0], S = HAIRS[L.hairStyle % HAIRS.length], F = L.face, P = Math.PI;
    if (!WR || L.wear > 2 || (L.wear === 1 && S && S.tail)) return null;
    if (L.wear === 1) {
      const yb = wearY(WR.lo, P);
      return { kn: headPt((thAt(wearY(WR.hi, P)) + thAt(yb)) / 2, P, 0.0022 + 0.004 + 0.006, F, [0, 0, 0]), rad: [0.0125, 0.0105, 0.0075], swing: true, len: 0.15,
        ends: [-1, 1].map(sg => ({ sg, root: headPt(thAt(yb + 0.005), P - sg * 0.09, 0.0102 + (sg > 0 ? 0.0015 : 0), F, [0, 0, 0]), sx0: 0.3, sx1: 0.06, len: 0.15, w0: 0.0105, w1: 0.0088, bone: sg < 0 ? 0 : 1 })) };
    }
    const yk = wearY(WR.lo, P);
    return { kn: headPt(thAt(yk) - 0.06, P, 0.005 + 0.0075, F, [0, 0, 0]), rad: [0.014, 0.011, 0.008], swing: !(S && S.tail), len: 0.075,
      ends: [{ sg: 1, root: headPt(thAt(yk + 0.008), P, 0.0085, F, [0, 0, 0]), sx0: 0, sx1: 0, len: 0.055, w0: 0.0156, w1: 0.0015, bone: 0.5 }].concat(
        [-1, 1].map(sg => ({ sg, root: headPt(thAt(yk + 0.006), P - sg * 0.05, 0.0095 + 0.001 * sg, F, [0, 0, 0]), sx0: 1.1, sx1: 0.15, len: 0.075, w0: 0.0075, w1: 0.0058, bone: sg < 0 ? 0 : 1 }))) };
  }
  // the line an end hangs along from its root, n + 1 points from the root to its tip: in small steps, setting off across
  // to its side and down (across easing from sx0 to sx1 over its first few centimetres), and never further forward than
  // back(x, y) there (what is behind it: the most forward it can be) nor than it was a step above (cloth over a bulge
  // doesn't come back in under it). The steps are all the same length, so the end is as long whatever it lies over.
  function wearPath(e, back, n) {
    const N = n * 8, ds = e.len / N, out = [e.root.slice()];
    let x = e.root[0], y = e.root[1], z = e.root[2];
    for (let i = 1; i <= N; i++) {
      const sx = e.sx1 + (e.sx0 - e.sx1) * Math.exp(-(i - 0.5) * ds / 0.025), l = Math.hypot(sx, 1);
      // (as little further back as it must go: stepping back shortens the step down, which may change what is behind it)
      let dz = 0;
      for (let it = 0; it < 4; it++) {
        const f = Math.sqrt(Math.max(0, ds * ds - dz * dz)) / l, need = z - Math.min(z, back(x + e.sg * sx * f, y - f));
        if (need <= dz + 1e-6) break;
        dz = Math.min(ds, need);
      }
      const f = Math.sqrt(Math.max(0, ds * ds - dz * dz)) / l;
      x += e.sg * sx * f; y -= f; z -= dz;
      if (i % 8 === 0) out.push([x, y, z]);
    }
    return out;
  }
  function buildHead(L, q) {
    const h = new Builder(), W = [[HEAD, 1]], F = L.face, sd = L.seed;
    // the mouth's line, its half width, and the jaw: for the mouth opening (morph target 1) everything below the mouth
    // turns down a little about a hinge behind and level with it, so the chin drops and hardly moves back
    const MY = fy(-0.059, F), wm = 0.0243 * F.mouth, JH = [fy(-0.06, F), -0.05], JA = 0.1, jc = Math.cos(JA) - 1, js = Math.sin(JA);
    const jawD = (p, w) => { const Y = p[1] - JH[0], Z = p[2] - JH[1]; return [0, (Y * jc - Z * js) * w, (Y * js + Z * jc) * w]; };
    let m0 = 0, m1 = 0;
    const y086 = fy(-0.086, F), y118 = fy(-0.118, F);
    // ---- the head itself, with painted shade: darker eye sockets and under the jaw, flushed cheeks. (Close up it is made
    // of pieces small enough to keep it close to shapeHead's own shape, which the nose is laid on, so the nose blends in.)
    const real = HK.Real.on;
    // a hunter's paint: one broad red stripe from cheek to cheek under the eyes
    const stripe = () => {
      if (L.sign !== 'hunter') return;
      const s0 = h.pos.length / 3, n = q ? 24 : 8, o = q ? 0.0014 : 0.009;
      for (let k = 0; k <= n; k++) { const x = (k / n * 2 - 1) * 0.068, e = Math.abs(k / n * 2 - 1); for (const y of [EY - (q ? 0.0135 : 0.008) + 0.002 * e, EY - 0.026, EY - (q ? 0.041 : 0.048) + 0.006 * e]) h.vert(x, y, faceZ(x, y, F) + o, SIGN, W, 1); }
      for (let k = 0; k < n; k++) for (let j = 0; j < 2; j++) { const a = s0 + k * 3 + j, d = a + 3; h.idx.push(a, a + 1, d, d, a + 1, d + 1); }
    };
    // (on a photo-real face it is painted by the shader close up, and laid over it like this far off)
    if (real) { HK.Real.head(h, L, q, PARTS); if (!q) stripe(); }
    else {
    h.blob([0, 0, 0], HR, q ? 28 : 10, q ? 44 : 14, SKIN, W, p => {
      shapeHead(p, F);
      const ax = Math.abs(p[0]);
      let t = 1 - 0.2 * smooth(y086, y118, p[1]);
      if (p[2] > 0) { t -= 0.1 * gs(ax - EX * F.gap, p[1] - EY - 0.004, 0.021); h.cw = 0.7 * gs(ax - 0.052, p[1] + 0.03, 0.024); }
      h.ct = t;
    });
    stripe();
    if (q) {
      // ears: a shell standing out from the side of the head, its back edge further out than its front and leaning back a
      // little, following the head's side down to the lobe; a rim round the top and back, the bowl inside it in shade
      for (let sg = -1; sg <= 1; sg += 2) {
        const side = y => HR[0] * jawX(y, -0.015, F) * Math.sqrt(Math.max(0.05, 1 - (y / HR[1]) ** 2 - (0.015 / HR[2]) ** 2)), cb = Math.cos(0.32), sb = Math.sin(0.32), cl = Math.cos(0.2), sl = Math.sin(0.2);
        h.blob([0, 0, 0], [0.0058, 0.03, 0.0172], 14, 20, SKIN, W, (p, dx, dy, dz) => {
          // (in the ear's own frame: o out from the head, y up, z forward; narrower toward the lobe. The rim stands a little
          // proud round the top and back; inside it the bowl, deepest and darkest low down toward the front)
          let o = dx * sg, z = p[2] * (1 - 0.3 * Math.max(0, -dy) ** 1.5), y = p[1];
          const r2 = (dy / 0.7) ** 2 + ((dz + 0.16) / 0.62) ** 2, bowl = o > 0 && dy > -0.6 ? Math.pow(Math.max(0, 1 - r2), 0.45) : 0;
          const deep = bowl * Math.exp(-((dy + 0.2) ** 2 + (dz - 0.05) ** 2) / 0.12);
          o = o > 0 ? o * (1 - 0.8 * bowl - 0.12 * deep + 0.18 * Math.exp(-((r2 - 1.15) ** 2) / 0.05)) : o * 0.45;
          const xo = o * 0.0058;
          // (its back edge out from the head, its top leaning back)
          const x1 = xo * cb - z * sb, z1 = z * cb + xo * sb, y2 = y * cl + z1 * sl, z2 = z1 * cl - y * sl;
          p[0] = sg * (side(y2 + 0.002) - 0.0012 + x1); p[1] = y2 + 0.002; p[2] = z2 - 0.016;
          h.ct = dx * sg < 0 ? 0.84 : 1 - 0.3 * bowl - 0.3 * deep; h.cw = 0.32 + 0.2 * bowl;
        });
      }
      // nose: lofted down from between the eyes in rings, each a rounded wedge rising off the face (its sides run out onto
      // the cheeks, so there's no seam): low and narrow at the top, standing out further and a little wider down the
      // bridge, a round tip, the wings either side of it with a crease where they meet the cheeks, and closed underneath,
      // the nostrils dark there. Each ring: [height, how far out the ridge stands, its half width, how much of the wings].
      {
        const NR = [[0.02, 0, 0.0085, 0], [0.006, 0.0024, 0.0088, 0], [-0.008, 0.0075, 0.0088, 0], [-0.018, 0.0122, 0.0089, 0], [-0.025, 0.0158, 0.0095, 0.15],
          [-0.0295, 0.018, 0.0103, 0.5], [-0.033, 0.0186, 0.0103, 0.82], [-0.036, 0.0168, 0.0095, 1], [-0.0385, 0.0124, 0.0078, 1], [-0.0402, 0.0064, 0.0048, 0.85],
          [-0.0413, 0.0012, 0.0034, 0.5], [-0.0424, 0, 0.003, 0]];
        // (the ridge's sides fall away gently and run on out over the face to nothing, TW times its half width, so the
        // nose's edge can't be told from the face)
        const NC = 21, TW = 1.6, fn = F.nose, wn = Math.sqrt(fn), xa = 0.0097 * wn, ra = 0.0072 * wn, AH = 0.0084 * fn;
        const bump = t => t >= TW ? 0 : Math.pow(1 - (t / TW) * (t / TW), 2.2);
        const n0 = h.pos.length / 3;
        NR.forEach(([y0, hr, wr, wa], k) => {
          const y = 0.02 + (y0 - 0.02) * (0.93 + 0.07 * fn), H = hr * fn, Wr = wr * wn, X = Math.max(Wr * TW, wa > 0 ? xa + ra : 0);
          for (let j = 0; j < NC; j++) {
            const v = j / (NC - 1) * 2 - 1, x = X * v, ax = Math.abs(x);
            const c = H * bump(ax / Wr), tw = Math.abs(ax - xa) / ra, g = wa * AH * (tw >= 1 ? 0 : Math.pow(1 - tw * tw, 1.8)), hgt = Math.max(c, g);
            // shade: the crease round the wings, the nostrils under the tip between its middle and the wings
            let t = 1;
            if (wa > 0.4) t -= 0.2 * Math.exp(-((ax - xa - 0.75 * ra) ** 2) / (0.06 * ra * ra)) * wa;
            if (k >= 8 && k <= 10 && ax > 0.0022 * wn && ax < xa) t -= 0.62 * smooth(0.0022 * wn, 0.0036 * wn, ax) * smooth(xa, xa - 0.0034, ax) * (k === 9 ? 1 : 0.6);
            h.vert(x, y, faceZ(x, y, F) + hgt - 0.0006, SKIN, W, t, 0.12 + 0.22 * smooth(-0.022, -0.032, y));
          }
        });
        for (let k = 0; k < NR.length - 1; k++) for (let j = 0; j < NC - 1; j++) { const a = n0 + k * NC + j, b = a + 1, c2 = a + NC, d = c2 + 1; h.idx.push(a, c2, b, b, c2, d); }
      }
      // eyes: an almond of white, in shade under the upper lid; the iris tucked a little up under that lid and cut off by
      // both lids where it reaches them, a dark pupil with a point of light; lashes above and a soft rim of lid below.
      // The upper lid arches highest toward the nose and the lower one dips lowest toward the ear, as eyes do.
      for (let sg = -1; sg <= 1; sg += 2) {
        const ex = sg * EX * F.gap, ey = EY, w = 0.0186 * F.eye, hh = 0.0086 * F.eye, n = 16, out = [];
        // the lids' edges at ca, sa (the cos and sin of the way round from the corner toward the ear, along the top)
        const tl = ca => sg * ca * w * F.tilt;
        const up = (ca, sa) => ey + hh * 0.84 * sa * (1 - 0.16 * sg * ca) + tl(ca), lo = (ca, sa) => ey - hh * 0.82 * sa * (1 + 0.12 * sg * ca) + tl(ca);
        for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), px = ex + w * ca, py = sa > 0 ? up(ca, sa) : lo(ca, -sa); out.push([px, py, faceZ(px, py, F) + 0.0012]); }
        // the eye's surface: a tilted plane through the corners and lids, bulging in the middle
        const sx = (out[0][2] - out[8][2]) / (2 * w), sy = (out[4][2] - out[12][2]) / (out[4][1] - out[12][1]), z0 = (out[0][2] + out[8][2] + out[4][2] + out[12][2]) / 4;
        const surf = (x, y, o) => { const u = (x - ex) / w, v = (y - ey) / hh; return z0 + sx * (x - ex) + sy * (y - ey) + 0.003 * Math.max(0, 1 - u * u - v * v) + o; };
        // (anything on the eye stays between the lids)
        const inEye = (x, y) => { const ca = clamp((x - ex) / w, -1, 1), sa = Math.sqrt(1 - ca * ca); return clamp(y, lo(ca, sa) + 0.0002, up(ca, sa) - 0.0002); };
        const wi = h.pos.length / 3;
        h.fan([ex, ey, surf(ex, ey, 0)], out, EYEW, W, 0.97, 0.84);
        for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a); h.tint[wi + 1 + k] = sa > 0.01 ? 0.64 + 0.16 * ca * ca : 0.88 + 0.04 * sa * sa; }
        const ri = 0.0077 * F.eye, iy = ey + 0.0011 * F.eye, ring = (cx, cy, r, o, m) => { const pts = []; for (let k = 0; k < m; k++) { const a = k / m * Math.PI * 2, x = cx + r * Math.cos(a), y = inEye(x, cy + r * Math.sin(a)); pts.push([x, y, surf(x, y, o)]); } return pts; };
        const ii = h.pos.length / 3;
        h.fan([ex, iy, surf(ex, iy, 0.0012)], ring(ex, iy, ri, 0.001, 20), IRIS, W, 1.3, 0.55);
        // (the lid's shade across the top of the iris)
        for (let k = 0; k < 20; k++) { const sa = Math.sin(k / 20 * Math.PI * 2); if (sa > 0) h.tint[ii + 1 + k] *= 1 - 0.35 * sa; }
        h.fan([ex, iy, surf(ex, iy, 0.0018)], ring(ex, iy, ri * 0.46, 0.0017, 12), DARK, W, 1);
        const gx = ex - 0.0028 * F.eye, gy = inEye(gx, iy + 0.0024 * F.eye);
        h.fan([gx, gy, surf(gx, gy, 0.0026)], ring(gx, gy, 0.0016 * F.eye, 0.0025, 8), EYEW, W, 1.5);
        // (as it shuts, all of the eye sinks to just behind the skin, the white's edge drawing in from the corners and down
        // from the top as it goes, so that none of it can show round the lid's edge, even from the side)
        for (let i = wi, e = h.pos.length / 3; i < e; i++) {
          const x = h.pos[i * 3], y = h.pos[i * 3 + 1], z = h.pos[i * 3 + 2], rim = i > wi && i <= wi + n;
          const qx = rim ? ex + (x - ex) * 0.86 : x, qy = rim && y > ey ? y - (y - ey) * 0.3 : y;
          h.morph(i, qx - x, qy - y, faceZ(qx, qy, F) - 0.0015 - z);
        }
        // the upper lid's edge, thickest in the middle, with a flick at the outer corner
        const lt = [], lb = [];
        for (let k = 0; k <= 8; k++) {
          const a = Math.PI * (1 - k / 8), ca = Math.cos(a), sa = Math.sin(a), px = ex + w * 1.03 * ca, py = up(ca, sa), pz = faceZ(px, py, F) + 0.0042, outer = sg * ca > 0.8, th = (0.0005 + 0.0017 * Math.pow(sa, 0.7) + (outer ? 0.0008 : 0)) * F.lash;
          lb.push([px, py - 0.0005, pz]); lt.push([px + (outer ? sg * 0.0012 : 0), py + th, pz - 0.0006]);
        }
        const ls = h.pos.length / 3;
        h.ribbon(lt, lb, SKIN, W, 0.26);
        // the upper lid itself: a thin fold tucked under the lash line, which comes down over the eye to blink
        const lid0 = h.pos.length / 3, dn = k => { const a = Math.PI * (1 - k / 8), ca = Math.cos(a), sa = Math.sin(a), px = ex + w * ca;
          return [px, up(ca, sa), lo(ca, sa) + hh * 0.02 * sa]; };
        // (open, it sits just behind the lash line; shut, just in front of the eye, reaching a little past its corners and
        // below its lower edge: sh, how far past)
        const sh = k => [Math.cos(Math.PI * (1 - k / 8)) * w * 0.08, -hh * 0.1];
        for (let r = 0; r < 3; r++) for (let k = 0; k <= 8; k++) {
          const [px, yUp, yDn] = dn(k), f = r / 2, [sx2, sy2] = sh(k), xs = px + sx2, yr = yUp - 0.0003 * r, yc = yUp + (yDn - yUp + sy2) * f, zr = faceZ(px, yr, F) + 0.0034, zc = surf(xs, yc, 0.0036);
          h.morph(h.vert(px, yr, zr, SKIN, W, 0.95 - 0.08 * f), xs - px, yc - yr, zc - zr);
        }
        for (let r = 0; r < 2; r++) for (let k = 0; k < 8; k++) { const a = lid0 + r * 9 + k, b = a + 1, c2 = a + 9, d = c2 + 1; h.idx.push(a, c2, b, b, c2, d); }
        for (let k = 0; k <= 8; k++) {
          const [dx, sy2] = sh(k), dy = dn(k)[2] - dn(k)[1] + sy2;
          for (const [v, j] of [[lt[k], ls + 2 * k], [lb[k], ls + 2 * k + 1]]) h.morph(j, dx, dy, surf(v[0] + dx, v[1] + dy, 0.0044) - v[2]);
        }
        // the lower lid's rim, lying over the bottom of the white, a little darker than the cheek
        const rt = [], rb = [];
        for (let k = 0; k <= 8; k++) { const a = Math.PI * (1 + k / 8), ca = Math.cos(a), sa = -Math.sin(a), px = ex + w * 1.01 * ca, py = lo(ca, sa); rt.push([px, py + 0.0004 * sa, faceZ(px, py, F) + 0.0026]); rb.push([px, py - 0.0006 - 0.0008 * sa, faceZ(px, py - 0.0014 * sa, F) + 0.0014]); }
        h.ribbon(rt, rb, SKIN, W, 0.88);
        // the lid above it catches a little shade
        const dt = [], db = [];
        for (let k = 0; k <= 6; k++) { const a = Math.PI * (1 - k / 6), ca = Math.cos(a), sa = Math.sin(a), px = ex + w * 0.98 * ca, py = up(ca, sa) + 0.0034 + 0.0042 * sa; dt.push([px, py + 0.0016, faceZ(px, py + 0.0016, F) + 0.0012]); db.push([px, py, faceZ(px, py, F) + 0.0014]); }
        h.ribbon(dt, db, SKIN, W, 0.74);
        // brow: thicker toward the nose, tilted by the contender's temper
        const bt2 = [], bb = [];
        for (let k = 0; k <= 6; k++) {
          const u = k / 6, bx = ex + sg * (-0.019 + u * 0.043), by = ey + 0.0255 * F.eye + Math.sin(u * Math.PI * 0.85) * 0.0042 * (F.arch || 1) + (u - 0.45) * F.brow, bz = faceZ(bx, by, F) + 0.003, th = lerp(0.0036, 0.0012, u * u) * F.browT;
          bt2.push([bx, by + th, bz]); bb.push([bx, by - th, bz + 0.0006]);
        }
        const b0 = h.pos.length / 3;
        h.ribbon(bt2, bb, BROW, W);
        // (the wince: down and in, the inner end most, staying on the face)
        for (let k = 0; k <= 6; k++) {
          const u = k / 6, i = 1 - u, dx = -sg * 0.0026 * i, dy = -0.0018 - 0.0036 * i, y = (bt2[k][1] + bb[k][1]) / 2;
          const dz = faceZ(bt2[k][0] + dx, y + dy, F) - faceZ(bt2[k][0], y, F);
          h.morph(b0 + 2 * k, dx, dy, dz, 2); h.morph(b0 + 2 * k + 1, dx, dy, dz, 2);
        }
      }
      // face marks (L.marks, picked on Your look or drawn from the seed): 1 freckles across the cheeks under the eyes, 2
      // a scar down one cheek, 3 paint, two stripes across each cheekbone. Laid just over the skin (faceZ) in their own
      // colour (MARK), fading into the skin round their edges: those corners are skin, with the same shade and flush as
      // the head's own skin there (skinAt, as in the blob above), so no edge shows
      if (L.marks) {
        const mr = HK.rng(Math.floor(sd * 1e6) + 17);
        const skinAt = (x, y) => [1 - 0.1 * gs(Math.abs(x) - EX * F.gap, y - EY - 0.004, 0.021), 0.7 * gs(Math.abs(x) - 0.052, y + 0.03, 0.024)];
        const at = (x, y, o, reg, tint) => { const z = faceZ(x, y, F) + o; if (reg !== SKIN) return h.vert(x, y, z, reg, W, tint); const [t, w] = skinAt(x, y); return h.vert(x, y, z, SKIN, W, t, w); };
        // a band along the points cs ([x, y, half width], left to right), its rows [how far across, in half widths;
        // region; tint]
        const band = (cs, rows, o) => {
          const s0 = h.pos.length / 3, n = cs.length, m = rows.length;
          for (let k = 0; k < n; k++) {
            const a = cs[Math.max(0, k - 1)], b = cs[Math.min(n - 1, k + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
            for (const [f, reg, tint] of rows) at(cs[k][0] - dy / l * cs[k][2] * f, cs[k][1] + dx / l * cs[k][2] * f, o, reg, tint);
          }
          for (let k = 0; k < n - 1; k++) for (let j = 0; j < m - 1; j++) { const a = s0 + k * m + j, b = a + 1, c2 = a + m, d = c2 + 1; h.idx.push(a, c2, b, b, c2, d); }
        };
        if (L.marks === 1) {
          // (most just under the eyes and over the tops of the cheeks, fewer toward the ears and further down)
          for (let k = 0; k < 36; k++) {
            const sg = k % 2 ? 1 : -1, u = mr(), x = sg * (0.018 + 0.042 * Math.pow(u, 1.15)), y = EY - 0.019 - 0.004 * u - 0.021 * mr() * (0.45 + 0.55 * u), r = 0.0015 + 0.0013 * mr(), s0 = h.pos.length / 3;
            at(x, y, 0.0011, MARK, 0.8 + 0.3 * mr());
            for (let j = 0; j < 6; j++) { const a = j / 6 * Math.PI * 2; at(x + r * Math.cos(a), y + 0.8 * r * Math.sin(a), 0.0011, SKIN); }
            for (let j = 0; j < 6; j++) h.idx.push(s0, s0 + 1 + j, s0 + 1 + (j + 1) % 6);
          }
        } else if (L.marks === 2) {
          // (from under the outer corner of one eye down toward the jaw, a little curved, paler than the skin)
          const sg = mr() < 0.5 ? 1 : -1, cs = [];
          for (let k = 0; k <= 10; k++) { const u = k / 10; cs.push([sg * (0.046 + 0.012 * u - 0.004 * Math.sin(Math.PI * u)), EY - 0.021 - 0.033 * u, 0.0004 + 0.0011 * Math.pow(Math.sin(Math.PI * u), 0.5)]); }
          if (sg < 0) cs.reverse();
          band(cs, [[2.3, SKIN], [0.55, MARK, 1.06], [-0.55, MARK, 1.06], [-2.3, SKIN]], 0.0012);
        } else {
          // (two thick bars from under the eye out toward the ear, the lower a little shorter, each a brush stroke: square
          // where it starts and drawn out thinner at its outer end)
          for (let sg = -1; sg <= 1; sg += 2) for (let st = 0; st < 2; st++) {
            const cs = [];
            for (let k = 0; k <= 8; k++) { const u = k / 8; cs.push([sg * (0.025 + (0.031 - 0.004 * st) * u), EY - 0.02 - 0.012 * st - 0.0025 * u, 0.0033 * Math.min(1, 0.5 + 8 * u) * (1 - 0.55 * u * u)]); }
            if (sg < 0) cs.reverse();
            band(cs, [[1.4, SKIN], [1, MARK, 1], [-1, MARK, 1], [-1.4, SKIN]], 0.0011);
          }
        }
      }
      // mouth: the line between the lips, a thin upper lip and a fuller lower one. Morph target 1 opens it: the lower lip
      // goes down with the jaw (jawD), the dark line between the lips stretches into the inside of the mouth, the upper
      // teeth show under the upper lip and the lower ones over the lower lip (both rows of teeth have no height while
      // it is shut). Target 2 is a grimace: the lips pulled wide and apart over clenched teeth.
      const n = 8, r0 = [], r1 = [], r2 = [], r3 = [], es = [];
      for (let k = 0; k <= n; k++) {
        const u = k / n * 2 - 1, e = 1 - u * u, mx = u * wm, y0 = MY + F.smile * 0.0046 * (u * u - 0.55), z = faceZ(mx, y0, F) + 0.0016, th = 0.0005 + 0.0011 * e;
        r0.push([mx, y0 + th + 0.0047 * Math.pow(e, 0.7) * F.lip * (1 - 0.22 * Math.exp(-u * u * 30)), z]); r1.push([mx, y0 + th, z + 0.0012]);
        r2.push([mx, y0 - th, z + 0.0012]); r3.push([mx, y0 - th - 0.0066 * Math.pow(e, 0.8) * F.lip, z + 0.0004]); es.push(e);
      }
      m0 = h.pos.length / 3;
      h.ribbon(r0, r1, LIPS, W, 0.86); h.ribbon(r1, r2, LIPS, W, 0.34); h.ribbon(r2, r3, LIPS, W, 1.06);
      // (a tenth of a millimetre tall while shut, which nobody can see, so the graphics card can still light them)
      const tu = r1.map(p => [p[0], p[1], p[2] + 0.0004]), tu2 = r1.map(p => [p[0], p[1] - 0.0001, p[2] + 0.0004]);
      const tl = r2.map(p => [p[0], p[1] + 0.0001, p[2] + 0.0004]), tl2 = r2.map(p => [p[0], p[1], p[2] + 0.0004]);
      h.ribbon(tu, tu2, EYEW, W, 0.82); h.ribbon(tl, tl2, EYEW, W, 0.68);
      m1 = h.pos.length / 3;
      const R = 2 * (n + 1), mo = (i, d, t) => h.morph(i, d[0], d[1], d[2], t);
      for (let k = 0; k <= n; k++) {
        const e = es[k], f = 0.3 + 0.7 * e, mx = r1[k][0], th = (r1[k][1] - r2[k][1]) / 2, s3 = 0.4 + 0.6 * e;
        // open: the lower lip down with the jaw, the corners in (so it opens round rather than in a grin), the upper lip
        // up a little in the middle; the upper teeth hang from it, the lower ones stand on the lower lip
        const j2 = jawD(r2[k], f), j3 = jawD(r3[k], f), cin = -mx * 0.14, cdn = -0.001 * (1 - e);
        const o0 = [cin * 0.7, 0.001 * e + cdn * 0.7, 0], o1 = [cin, 0.0015 * e + cdn, 0], o2 = [j2[0] + cin, j2[1] + cdn, j2[2]], o3 = [j3[0] + cin, j3[1] + cdn, j3[2]];
        mo(m0 + 2 * k, o0, 1); mo(m0 + 2 * k + 1, o1, 1); mo(m0 + R + 2 * k, o1, 1); mo(m0 + R + 2 * k + 1, o2, 1);
        mo(m0 + 2 * R + 2 * k, o2, 1); mo(m0 + 2 * R + 2 * k + 1, o3, 1);
        mo(m0 + 3 * R + 2 * k, o1, 1); mo(m0 + 3 * R + 2 * k + 1, [o1[0], o1[1] - 0.0034 * s3, 0], 1);
        mo(m0 + 4 * R + 2 * k, [o2[0], o2[1] + 0.0026 * s3, o2[2]], 1); mo(m0 + 4 * R + 2 * k + 1, o2, 1);
        // the grimace: lips drawn wide, the corners down, apart over teeth clenched at the middle of the gap
        const cw = mx * 0.15, w0 = [mx * 0.12, 0.0012 * e - 0.0008 * (1 - e), 0], w1 = [cw, 0.0014 * e - 0.0012 * (1 - e), 0], w2 = [cw, -0.0026 * e - 0.0012 * (1 - e), 0];
        const w3 = [mx * 0.12, -0.0014 * e - 0.001 * (1 - e), 0], bite = (w1[1] + w2[1]) / 2;
        mo(m0 + 2 * k, w0, 2); mo(m0 + 2 * k + 1, w1, 2); mo(m0 + R + 2 * k, w1, 2); mo(m0 + R + 2 * k + 1, w2, 2);
        mo(m0 + 2 * R + 2 * k, w2, 2); mo(m0 + 2 * R + 2 * k + 1, w3, 2);
        mo(m0 + 3 * R + 2 * k, w1, 2); mo(m0 + 3 * R + 2 * k + 1, [cw, bite - th + 0.0001, 0], 2);
        mo(m0 + 4 * R + 2 * k, [cw, bite + th - 0.0001, 0], 2); mo(m0 + 4 * R + 2 * k + 1, w2, 2);
      }
    } else {
      // far away: two dark marks for eyes are all that shows
      for (let sg = -1; sg <= 1; sg += 2) { const ex = sg * EX * F.gap, z = faceZ(ex, EY, F) + 0.004; h.fan([ex, EY, z + 0.002], [[ex - 0.017, EY, z], [ex, EY - 0.009, z], [ex + 0.017, EY, z], [ex, EY + 0.011, z]], BROW, W, 0.9); }
    }
    }
    // ---- hair: a cap over the head whose last row runs exactly along the hairline, so its edge is a clean curve rather
    // than the zigzag two crossing surfaces make. Thick on top, thinning to a whisker at the edge, then tucked under.
    // Locks run from the crown to the edge, a little twisted: raised along their middles, darker in the partings, and
    // their tips come down past the line between them. Curls are knots of little bumps instead. Hair that hangs falls
    // straight down from the widest part of the head rather than following it in underneath; long hair goes on down the
    // back in the same piece (rows down the outside to the locks' tips, then back up the inside), lying on the back.
    const S = HAIRS[L.hairStyle % HAIRS.length], WR = WEARS[L.wear || 0];
    let tailV = null;                    // (where in h.pos a ponytail is: what headwear's ends hang under, not over)
    if (S) {
      const nA = q ? 72 : 18, nR = q ? 16 : 6, NL = S.locks || 17, lockH = S.lockH == null ? 0.4 : S.lockH, dip = S.dip == null ? 0.007 : S.dip;
      const M = S.drape ? (q ? 6 : 3) : 0, LM = 0.19, rows = nR + 2 * M + 2, hang = S.hang || 0;
      const line = azs => {
        const az = Math.abs(azs);
        let y = lerp(S.front, S.side, smooth(0.5, 1.25, az));
        y = lerp(y, S.back, smooth(1.9, 2.6, az));
        if (S.burn) y -= S.burn * Math.exp(-((az - 1.2) * (az - 1.2)) / 0.014);
        return y + 0.004 * Math.sin(azs * 7 + sd) * (S.lump + 0.2);
      };
      // how far back the body is (backZOf), so hair down the back lies on it rather than through it
      const backZ = backZOf(L);
      // (wide: how far out each column has come so far, for hair that hangs; hl: each column's hairline corner and shade)
      // (prs: whether headwear has pressed each column's hair flat yet, going down it)
      const start = h.pos.length / 3, p = [0, 0, 0], curls = [], wide = new Float32Array(nA * 2), hl = new Float32Array(nA * 4), prs = new Uint8Array(nA);
      for (let r = 0; r < rows; r++) {
        const u = Math.min(1, r / nR), tuck = r === rows - 1;
        for (let j = 0; j < nA; j++) {
          const a0 = j / nA * Math.PI * 2 - Math.PI, sa = Math.sin(a0), ca = Math.cos(a0);
          // which lock this is on, and how far across it (1 down its middle, 0 at a parting); lock widths wander
          const ph = a0 + (S.twist == null ? 0.3 : S.twist) * (1 - u) + 0.18 * Math.sin(a0 * 3 + sd), across = (0.5 + 0.5 * Math.cos(ph * NL)) * smooth(0, 0.3, u);
          const len = M ? LM * smooth(1.3, 2.75, Math.abs(a0)) : 0;          // how far this column goes on down the back
          if (r > nR && !tuck) {
            // ---- down the back: rows 1..M down the outside, M+1..2M back up the inside (where it shows beside the neck)
            const k = r - nR, v = k <= M ? k / M : (2 * M - k) / M, vs = smooth(0, 1, v), f = len / LM, ridge = across - 0.5;
            let x = hl[j * 4], y = hl[j * 4 + 1] - len * v, z = hl[j * 4 + 2];
            if (k === M) y -= (0.01 + 0.018 * HK.hash(Math.round(ph * NL / 6.2832), 5, sd | 0)) * Math.pow(across, 0.8) * f;    // the locks' ends, some longer
            x = x * (1 - 0.12 * vs * f) + sa * 0.008 * ridge * f;
            z = Math.min(z * (1 - 0.08 * vs * f) + ca * 0.008 * ridge * f, backZ(x, y) - 0.014);
            if (k > M) { const tk = (0.024 - 0.018 * v) * smooth(0, 0.04, len); x -= sa * tk; z -= ca * tk; }
            const n1 = HK.vnoise(sa * 2.6 + sd, ca * 2.6 + y * 22, 11), wh = 1 - 0.75 * vs * f;
            // (going with the chest more and more down the back, and toward the ends with long hair's own bone, which sways it)
            h.vert(x, y, z, HAIR, wh > 0.999 ? W : [[HEAD, wh], [CHEST, (1 - wh) * (1 - 0.8 * vs)], [LONGB, (1 - wh) * 0.8 * vs]], k > M ? 0.52 + 0.08 * n1 : hl[j * 4 + 3] + (0.1 * n1 - 0.07) * vs);
            continue;
          }
          // the hairline here (a lock's tip comes down past the parting beside it), and the corner's place on the scalp
          const fr = 1 + (S.fringe || 0) * Math.exp(-(a0 * a0) / 0.5);
          const yl = clamp(line(a0) - dip * fr * across * across, -HR[1] * 0.97, HR[1] * 0.97);
          const th = Math.acos(yl / HR[1]) * Math.sin(u * Math.PI / 2), dx = Math.sin(th) * Math.sin(a0), dy = Math.cos(th), dz = Math.sin(th) * Math.cos(a0);
          p[0] = dx * HR[0]; p[1] = dy * HR[1]; p[2] = dz * HR[2];
          shapeHead(p, F);
          const y = p[1], n1 = HK.vnoise(dx * 4.2 + sd, dz * 4.2 + dy * 3.1, 11), n2 = HK.vnoise(dx * 9.5 + sd * 2, dz * 9.5 + dy * 8, 5);
          let thk = lerp(S.sideT, S.top, smooth(-0.01, 0.085, y));
          if (S.backV) thk += S.backV * smooth(1.5, 2.6, Math.abs(a0)) * smooth(-0.1, 0.02, y);
          if (S.crest) thk += S.crest * Math.exp(-(p[0] * p[0]) / 0.0007) * smooth(-0.07, 0.0, y) * (0.75 + 0.25 * Math.sin(Math.atan2(dz, dy) * 9));
          thk = Math.max(0.003, thk * (1 + S.lump * (n1 * 0.55 + n2 * 0.25)));
          let ridge = across - 0.5;
          if (S.curl) {
            // curls: knots of bumps all over instead of locks
            const c1 = HK.vnoise(dx * 5.5 + sd, dz * 5.5 + dy * 4.7, 3), c2 = HK.vnoise(dx * 9 + sd * 3, dy * 8.3 + dz * 4.1, 7);
            ridge = 0.55 * c1 + 0.25 * c2;
          }
          thk *= 1 + lockH * ridge;
          if (S.curl && !q) thk += 0.008;                         // (far off: the curls' bulk, without the curls)
          // (where it goes on down the back, the hairline is no edge, so it keeps its thickness there)
          const edge = Math.max(smooth(1, 0.72, u), smooth(0, 0.04, len)), t0 = tuck ? -0.004 : 0.0012 + (Math.max(0.0012, thk) - 0.0012) * edge;
          // (under headwear, pressed flat: wearLimit)
          const lim = WR && !tuck ? wearLimit(WR, a0, dy * HR[1], q ? 0.004 : 0.012) : 1, t = Math.min(t0, lim), pressed = t < t0;
          p[0] += dx * t; p[1] += dy * t * 1.08; p[2] += dz * t;
          // hair that hangs comes no further in, below the widest part of the head, than it was there (from the temples round)
          const hk = tuck ? 0 : hang * smooth(0.9, 1.5, Math.abs(a0));
          if (hk > 0) {
            const ax = Math.abs(p[0]);
            if (ax >= wide[j * 2] || pressed) wide[j * 2] = ax; else p[0] = Math.sign(p[0]) * lerp(ax, wide[j * 2], hk);
            if (p[2] < 0) { const az = -p[2]; if (az >= wide[j * 2 + 1] || pressed) wide[j * 2 + 1] = az; else p[2] = -lerp(az, wide[j * 2 + 1], hk); }
          }
          // (below headwear that pressed it flat, hair that goes on down the back keeps out of the body as the hair below
          // it does, easing out over the few centimetres above where the body comes out further, so it slopes out rather
          // than stepping out. Under a bandana it hangs from the edge at the nape, close in, and would otherwise come down
          // through the tunic's collar, a scarf or a hood's rim; hair nothing pressed hangs from the widest part of the
          // head, clear of them. Only behind the neck, fading out round the sides, where the hair comes down beside it and
          // backZ, the back of the body, would pull it round behind; and only below the headwear, as backZ's neck goes on
          // up inside the head)
          const bk = smooth(1.9, 2.4, Math.abs(a0));
          if (pressed) prs[j] = 1;
          else if (prs[j] && len > 0 && bk > 0 && p[2] < 0 && !tuck) {
            let zb = backZ(p[0], p[1]);
            for (let d = 0.01; d < 0.045; d += 0.01) zb = Math.min(zb, backZ(p[0], p[1] - d) + 0.5 * d);
            p[2] += bk * Math.min(0, zb - 0.014 - p[2]);
          }
          // curls: a ball on the cap here and there, fewer to a row near the crown, staggered row to row
          if (S.curl && q && r >= 2 && r <= nR - 2 && r % 2 === 0 && lim > t + 0.03) {
            const n = Math.max(5, Math.round(19 * Math.sin(th))), k = Math.floor(j * n / nA + (r % 4 ? 0.5 : 0)), kj = Math.ceil((k - (r % 4 ? 0.5 : 0)) * nA / n);
            if (j === kj % nA) curls.push([p[0] - dx * 0.007, p[1] - dy * 0.007, p[2] - dz * 0.007, HK.hash(r, j, sd | 0)]);
          }
          const tint = (S.curl && q ? 0.7 : 0.86) + 0.14 * n1 + 0.08 * n2 + (S.curl ? 0.3 : 0.24) * ridge * Math.min(1, lockH / 0.3) - 0.1 * (1 - edge) + 0.22 * Math.exp(-((y - 0.08) * (y - 0.08)) / 0.0005);
          if (r === nR) { hl[j * 4] = p[0]; hl[j * 4 + 1] = p[1]; hl[j * 4 + 2] = p[2]; hl[j * 4 + 3] = tint; }
          h.vert(p[0], p[1], p[2], HAIR, W, tint);
        }
      }
      // (where a column doesn't go on down the back, its rows there are all one point and make no triangles)
      const P = h.pos, same = (a, b) => Math.abs(P[a * 3] - P[b * 3]) + Math.abs(P[a * 3 + 1] - P[b * 3 + 1]) + Math.abs(P[a * 3 + 2] - P[b * 3 + 2]) < 1e-7;
      for (let r = 0; r < rows - 1; r++) for (let j = 0; j < nA; j++) {
        const a = start + r * nA + j, b = start + r * nA + (j + 1) % nA, c2 = a + nA, d = b + nA;
        if (!same(a, c2) || !same(b, d)) h.idx.push(a, c2, b, b, c2, d);
      }
      for (const c of curls) { const rr = 0.0148 + 0.006 * c[3]; h.blob([c[0], c[1], c[2]], [rr, rr, rr], 4, 7, HAIR, W, (p2, dx2, dy2) => { h.ct = 0.84 + 0.2 * c[3] + 0.1 * dy2; }); }
      if (q && S.tufts && !(L.wear >= 2)) for (const t of S.tufts) h.blob([t[0], t[1], t[2]], [t[3], t[4], t[5]], 5, 8, HAIR, W, (p, dx, dy) => { h.ct = 0.9 + 0.2 * dy; });
      if (S.knot && !(L.wear >= 2)) { h.blob([0, fy(0.112, F), -0.064], [0.041, 0.039, 0.041], q ? 7 : 4, q ? 9 : 6, HAIR, W, (p, dx, dy) => { h.ct = 0.9 + 0.2 * dy; }); if (q) h.tube([[[0, fy(0.088, F), -0.052], [0.027, 0, 0.004], [0, 0.006, 0.026], SCARF, W], [[0, fy(0.096, F), -0.056], [0.027, 0, 0.004], [0, 0.006, 0.026], SCARF, W]], 8, 2); }
      if (S.tail) {
        // (below the tie it goes more and more with the tail's own bone, which swings it: all of it at the tip)
        const TW = k => [[HEAD, 1 - k], [TAILB, k]];
        tailV = [h.pos.length, 0];
        h.tube([[[0, 0.052, -0.108], [0.027, 0, 0], [0, 0.027, 0], HAIR, W], [[0, 0.03, -0.146], [0.032, 0, 0], [0, 0.03, 0.012], HAIR, TW(0.12), false, 1.1], [[0, -0.06, -0.17], [0.027, 0, 0], [0, 0.008, 0.026], HAIR, TW(0.6)], [[0, -0.15, -0.166], [0.016, 0, 0], [0, 0.004, 0.016], HAIR, TW(0.93), false, 0.9], [[0, -0.19, -0.158], [0.004, 0, 0], [0, 0.001, 0.004], HAIR, TW(1), false, 0.8]], q ? 8 : 5, 2);
        if (q) h.tube([[[0, 0.047, -0.116], [0.031, 0, 0], [0, 0.03, 0.006], SCARF, W], [[0, 0.04, -0.128], [0.031, 0, 0], [0, 0.03, 0.006], SCARF, W]], 8, 2);
        tailV[1] = h.pos.length;
      }
    }
    // ---- headwear (L.wear, WEARS): 1 a cloth band round the head, knotted at the back with its two ends hanging; 2 a
    // bandana over the top of the head, gathered in creases into a knot at the nape, its point and ends below the knot;
    // 3 a wool cap, roomy on top and snug at the sides, its edge turned up in a ribbed cuff. Each is a sheet over the
    // head like the hair (and over the hair, pressed flat under it), its edges turned in under it.
    if (WR) {
      const nC = q ? 96 : 20, pt = [0, 0, 0], KN = [0, 0, 0], onHead = (th, a0, o, out) => headPt(th, a0, o, F, out);
      // a sheet round the head, its rows top to bottom: each corner from row(i, a0, j) = [th, how far out, shade]
      const sheet = (nRow, row) => {
        const s0 = h.pos.length / 3;
        for (let i = 0; i < nRow; i++) for (let j = 0; j < nC; j++) {
          const a0 = j / nC * Math.PI * 2 - Math.PI, rw = row(i, a0, j);
          onHead(rw[0], a0, rw[1], pt); h.vert(pt[0], pt[1], pt[2], WEAR, W, rw[2]);
        }
        for (let i = 0; i < nRow - 1; i++) for (let j = 0; j < nC; j++) {
          const a = s0 + i * nC + j, b = s0 + i * nC + (j + 1) % nC, c2 = a + nC, d = b + nC;
          h.idx.push(a, c2, b, b, c2, d);
        }
      };
      // the knot and the ends hanging from it (wearKnot), each lying over what is behind it on its way down (wearPath):
      // the head and the hair as made so far (not a ponytail, which hangs over a bandana's knot), the body below it and a
      // scarf's roll round the neck. Close up, as many corners of what is behind as there are anywhere under the end's
      // width; far off, where they are much further apart, any within a wider square, and a little further out. Each end
      // goes more and more with its bone toward its tip, which swings it (swingHair; a bandana's point with both), is a
      // little twisted lower down (close up), and is darker where it comes out from under the knot.
      const knotted = () => {
        const K = wearKnot(L), P = h.pos, cl = [], bz = backZOf(L, true), WX = q ? 0.004 : 0.012, WY = q ? 0.012 : 0.024, MG = q ? 0.0035 : 0.006, nr = q ? 6 : 4;
        for (let i = 0; i < P.length; i += 3) if (P[i + 2] < -0.03 && Math.abs(P[i]) < 0.1 && !(tailV && i >= tailV[0] && i < tailV[1])) cl.push(P[i], P[i + 1], P[i + 2]);
        for (const e of K.ends) {
          const back = (x, y) => {
            let z = 0;
            for (let i = 0; i < cl.length; i += 3) if (cl[i + 2] < z && Math.abs(cl[i] - x) < e.w0 + WX && Math.abs(cl[i + 1] - y) < WY) z = cl[i + 2];
            return Math.min(z, bz(x, y)) - MG;
          };
          const pts = wearPath(e, back, q ? 8 : 3), n = pts.length, secs = [], tw = q ? 0.45 * Math.sin(sd * 1.3 + e.sg * 1.9 + e.bone * 2.3) : 0;
          for (let i = 0; i < n; i++) {
            const a = pts[Math.max(0, i - 1)], c = pts[Math.min(n - 1, i + 1)], v = i / (n - 1), k = Math.pow(v, 0.75), w = lerp(e.w0, e.w1, v), t2 = tw * v * v;
            let tx = c[0] - a[0], ty = c[1] - a[1], tz = c[2] - a[2]; const tl = Math.hypot(tx, ty, tz) || 1; tx /= tl; ty /= tl; tz /= tl;
            // (across it level and square to it, its thickness out from the head: across x along; then turned about it)
            const al = Math.hypot(ty, tx) || 1, ax0 = -ty / al, ay0 = tx / al, bx0 = ay0 * tz, by0 = -ax0 * tz, bz0 = ax0 * ty - ay0 * tx, ct = Math.cos(t2), st = Math.sin(t2);
            const A = [(ax0 * ct + bx0 * st) * w, (ay0 * ct + by0 * st) * w, bz0 * st * w], Bv = [(bx0 * ct - ax0 * st) * 0.0017, (by0 * ct - ay0 * st) * 0.0017, bz0 * ct * 0.0017];
            const wt = !K.swing ? W : e.bone === 0.5 ? [[HEAD, 1 - k], [WEARB, k / 2], [WEARB + 1, k / 2]] : [[HEAD, 1 - k], [WEARB + e.bone, k]];
            secs.push([pts[i], A, Bv, WEAR, wt, false, 0.8 + 0.12 * smooth(0, 0.35, v)]);
          }
          const rg = h.tube(secs, nr, 2);
          h.cap(rg[n - 1], nr, WEAR, secs[n - 1][4], pts[n - 2], 0, 0.88);
        }
        h.blob(K.kn, K.rad, q ? 6 : 3, q ? 10 : 5, WEAR, W, (p, dx, dy) => { h.ct = L.wear === 1 ? 0.8 + 0.14 * dy : 0.78 + 0.16 * dy; });
      };
      if (L.wear === 1) {
        // the band: from its top edge across to its bottom one, a folded strip of cloth, flat across but for its edges
        const AC = q ? [[-1, -0.002], [0, 0.0013], [0.08, 0.0027], [0.25, 0.0032], [0.5, 0.0034], [0.75, 0.0032], [0.92, 0.0027], [1, 0.0013], [2, -0.002]]
          : [[-1, -0.002], [0, 0.002], [0.5, 0.0042], [1, 0.002], [2, -0.002]];
        sheet(AC.length, (i, a0) => {
          const t0 = thAt(wearY(WR.hi, a0)), t1 = thAt(wearY(WR.lo, a0)), v = AC[i][0];
          return [v < 0 ? t0 + 0.008 : v > 1 ? t1 - 0.008 : lerp(t0, t1, v), 0.0022 + AC[i][1], v < 0 || v > 1 ? 0.6 : 0.9 + 0.1 * Math.min(1, 2.5 * Math.sin(v * Math.PI))];
        });
        // knotted at the back, its ends hanging down (a ponytail would hide it all: none then)
        if (!(S && S.tail)) knotted();
      } else if (L.wear === 2) {
        // the bandana: over the top of the head to its edge, a rolled hem along it and a dark border just inside that;
        // soft creases all over, deeper where it gathers into the knot. Rows: TOP, how far down from the top to where the
        // border's rows start; then EDGE, how far above the edge (th); then in under it
        const TOP = q ? [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.69, 0.78, 0.86, 0.93, 1] : [0, 0.2, 0.4, 0.6, 0.8, 1], FO = q ? 0 : 0.003;
        const EDGE = q ? [0.12, 0.108, 0.104, 0.083, 0.062, 0.058, 0.04, 0.02, 0] : [0.1, 0.065, 0], yk = wearY(WR.lo, Math.PI);
        onHead(thAt(yk) - 0.08, Math.PI, 0, KN);
        sheet(TOP.length + EDGE.length + 1, (i, a0) => {
          const e = thAt(wearY(WR.lo, a0));
          if (i === TOP.length + EDGE.length) return [e - 0.008, -0.0025, 0.6];
          const th = i < TOP.length ? (e - 0.125) * TOP[i] : e - EDGE[i - TOP.length], up = e - th;
          onHead(th, a0, 0, pt);
          const r = Math.hypot(pt[0] - KN[0], pt[1] - KN[1], pt[2] - KN[2]), ph = Math.atan2(pt[0] - KN[0], pt[1] - KN[1]);
          const ck = Math.exp(-r / 0.05) * smooth(0.01, 0.025, r), cr = Math.sin(ph * 8 + 1.3 * Math.sin(ph * 3 + sd));
          // (soft creases elsewhere, fading out toward the hem, which the band round the head holds flat)
          const nz = q ? (HK.vnoise(pt[0] * 38 + sd, pt[1] * 30 + pt[2] * 21, 7) - 0.5) * smooth(0.02, 0.07, up) : 0;
          const hem = smooth(0.075, 0.04, up) * smooth(0.03, 0.06, r), bord = up > 0.06 && up < 0.106 ? 1 : 0;
          if (up < 0.001) return [e, 0.0038 + 0.001 * hem, 0.86];
          // (far off, its corners are further apart, so it stands a little further out)
          return [th, 0.005 + FO * smooth(0.02, 0.08, up) + 0.0022 * ck * (0.5 + 0.5 * cr) + 0.0014 * hem + 0.0012 * nz, (1 - 0.25 * ck * (0.5 - 0.5 * cr)) * (1 - 0.05 * hem) * (1 + 0.22 * nz) * (bord ? 0.62 : 1)];
        });
        // the knot at the nape, the bandana's point hanging below it and its two ends out to either side
        knotted();
      } else {
        // the wool cap: rows [how far down (0 the crown, 1 the top of the cuff, 2 its fold at the bottom), which part]
        const CU = 0.28, B0 = 0.0022 + 0.0048;
        const ROWS = q ? [[0, 0], [0.13, 0], [0.26, 0], [0.38, 0], [0.5, 0], [0.61, 0], [0.71, 0], [0.8, 0], [0.88, 0], [0.95, 0], [1, 1], [1.025, 2], [1.06, 3], [1.25, 3], [1.45, 3], [1.65, 3], [1.83, 3], [1.95, 4], [2, 5], [2, 6]]
          : [[0, 0], [0.3, 0], [0.6, 0], [0.85, 0], [1.02, 2], [1.5, 3], [2, 5], [2, 6]];
        sheet(ROWS.length, (i, a0, j) => {
          const e = thAt(wearY(WR.lo, a0)), tb = e - CU, v = ROWS[i][0], k = ROWS[i][1], rib = q && (k === 3 || k === 4) ? (j & 1 ? 1 : -1) : 0;
          const th = v <= 1 ? tb * v : tb + CU * (v - 1);
          if (k === 0) return [th, B0 + (q ? 0 : 0.0015) + 0.0055 * (1 - smooth(0, 0.8, v)), 1 - 0.1 * Math.exp(-(Math.sin(3 * a0) ** 2) / 0.01) * smooth(0.65, 0.15, v)];   // (the decreases meeting at the crown)
          if (k === 1) return [th, B0, 0.84];                       // (in the shade of the cuff)
          if (k === 2) return [th, B0 + 0.0034, 0.97];              // the cuff's top edge
          if (k === 3) return [th, B0 + 0.0046 + 0.0006 * rib, 0.94 + 0.07 * rib];
          if (k === 4) return [th, B0 + 0.0034 + 0.0004 * rib, 0.88 + 0.05 * rib];
          if (k === 5) return [th, B0 + 0.0006, 0.7];               // round its fold
          return [e - 0.008, -0.003, 0.55];                         // and in under it
        });
      }
    }
    // ---- beard: 1 stubble, 2 full, 3 goatee
    if (L.beard && !real) {
      const stub = L.beard === 1, goat = L.beard === 3, th0 = stub ? 0.0028 : 0.0105, y090 = fy(-0.09, F);
      h.blob([0, 0, 0], HR, q ? 20 : 10, q ? 30 : 14, stub ? STUB : HAIR, W, (p, dx, dy, dz) => {
        shapeHead(p, F);
        const ax = Math.abs(p[0]), y = p[1];
        const line = -0.052 + 0.03 * smooth(0.028, 0.086, ax);                                        // from the mouth's corner up toward the ear
        let on = clamp((line + 0.01 - y) / 0.024, 0, 1) * clamp((p[2] + 0.052) / 0.04, 0, 1);
        if (goat) on *= clamp((0.05 - ax) / 0.022, 0, 1);
        on *= 1 - smooth(0.034, 0.02, ax) * smooth(fy(-0.078, F), fy(-0.07, F), y) * smooth(-0.04, -0.048, y);       // the lips stay clear
        const n1 = HK.vnoise(dx * 6 + sd, dy * 6 + dz * 3, 3);
        const t = -0.006 + (th0 * (1 + (stub ? 0 : 0.45 * n1)) + 0.006) * on;
        p[0] += dx * t; p[1] += dy * t * (y < y090 && !stub ? 1.25 : 1); p[2] += dz * t;
        h.ct = 0.8 + 0.14 * n1 + 0.1 * on;
      });
      if (q && !stub) for (let sg = -1; sg <= 1; sg += 2) { const my = fy(-0.0495, F); h.blob([sg * 0.0125, my, faceZ(0.0125, my, F) + 0.0015], [0.0155, 0.0058, 0.0065], 4, 7, HAIR, W); }
    }
    // the jaw, for the mouth opening: the face below the mouth (and a beard on it) goes down with it, fading out toward
    // the ears and the back (the lips and teeth have theirs already)
    if (q && !real) for (let i = 0, nv = h.pos.length / 3; i < nv; i++) {
      if (i >= m0 && i < m1) continue;
      const x = h.pos[i * 3], y = h.pos[i * 3 + 1], z = h.pos[i * 3 + 2], ax = Math.abs(x);
      const w = smooth(MY - 0.004, MY - 0.024, y) * smooth(-0.04, 0.01, z) * smooth(0.09, 0.07, ax);
      if (w > 0.001) { const d = jawD([x, y, z], w); h.morph(i, d[0], d[1], d[2], 1); }
    }
    return h;
  }

  // ------------------------------------------------------------------ one contender's meshes
  B.list = [];
  B.rim = { value: new THREE.Color(0.16, 0.2, 0.26) };       // light off the sky catching the edges; rig.js keeps it up to date
  // ---- a pack's shoulder straps, built on their own and shown only while the contender carries a pack (B.pack; the
  // pack itself is rig.js's, on the chest's frame: its bag centred 0.2 behind the chest joint and 0.02 above it). From
  // the top of the pack each goes over its shoulder, down the chest, and round under the arm, leaving the body behind
  // the side for the pack's bottom corner. They lie on the torso (and over a hood); the fraction of each corner's
  // garment code is how far across the strap it is (-0.4 to 0.4), for the shader to sew its edges.
  function buildPackStraps(b, L) {
    const g = L.girth, half = 0.017, off = 0.0065;
    // how far inside the torso a point is (1 on its skin; the cross-sections squared off like the torso's tube), and
    // which way is out from it
    const F = (x, y, z) => torsoF(x, y, z, g);
    const out = p => { const e = 0.002, gx = F(p[0] + e, p[1], p[2]) - F(p[0] - e, p[1], p[2]), gy = F(p[0], p[1] + e, p[2]) - F(p[0], p[1] - e, p[2]), gz = F(p[0], p[1], p[2] + e) - F(p[0], p[1], p[2] - e), l = Math.hypot(gx, gy, gz) || 1; return [gx / l, gy / l, gz / l]; };
    const NA = 16, NC = 10, NAIR = 3;
    for (const s of [-1, 1]) {
      const P = [], N = [];
      // over the shoulder: straight out from a point in the chest, round from the back over the top to the front, as
      // far as the skin (a little wider apart on the chest than on the back)
      for (let k = 0; k <= NA; k++) {
        const a = -1.05 + 2.95 * k / NA, x = s * (0.095 + 0.02 * smooth(-0.3, 1.9, a)), dy = Math.cos(a), dz = Math.sin(a);
        let lo = 0, hi = 0.3;
        for (let i = 0; i < 22; i++) { const r = (lo + hi) / 2; if (F(x, 1.36 + r * dy, r * dz) < 1) lo = r; else hi = r; }
        P.push([x, 1.36 + lo * dy, lo * dz]);
      }
      // then round under the arm on the torso's cross-sections, from where that came down on the front round the side
      // to just behind it, falling steeply at first and levelling out
      const e = P[NA], t1 = torsoAt(e[1], g), ph1 = Math.asin(Math.min(1, Math.pow(Math.abs(e[0]) / t1[0], TE / 2))), ph2 = 2.0, y1 = e[1], y2 = 1.17;
      for (let k = 1; k <= NC; k++) {
        const u = k / NC, ph = lerp(ph1, ph2, u), y = y1 - (y1 - y2) * (1 - (1 - u) * (1 - u)), t = torsoAt(y, g);
        const px = s * sq(Math.sin(ph), TE) * t[0], cz = sq(Math.cos(ph), TE);
        P.push([px, y, t[2] + cz * t[1] + (cz > 0 ? bustZ(px, y) : 0)]);
      }
      // out on the skin (and over the hood on the back)
      for (const p of P) { const n = out(p), o = off + (n[2] < 0 ? hoodAt(L, p[0], p[1]) : 0); p[0] += n[0] * o; p[1] += n[1] * o; p[2] += n[2] * o; N.push(n); }
      // and across the gap to inside the bottom of the pack
      const last = P[P.length - 1], end = [s * 0.09, 1.12, -0.19];
      for (let k = 1; k <= NAIR; k++) { const u = k / NAIR; P.push([lerp(last[0], end[0], u), lerp(last[1], end[1], u), lerp(last[2], end[2], u)]); N.push(N[N.length - 1]); }
      const first = b.pos.length / 3;
      for (let k = 0; k < P.length; k++) {
        const p = P[k], a = P[Math.max(0, k - 1)], c = P[Math.min(P.length - 1, k + 1)], n = N[k];
        let tx = c[0] - a[0], ty = c[1] - a[1], tz = c[2] - a[2];
        let lx = n[1] * tz - n[2] * ty, ly = n[2] * tx - n[0] * tz, lz = n[0] * ty - n[1] * tx;
        const ll = Math.hypot(lx, ly, lz) || 1; lx /= ll; ly /= ll; lz /= ll;
        const W = wTorso(p[1]);
        b.gm = G_PACK - 0.4; b.vert(p[0] + lx * half, p[1] + ly * half, p[2] + lz * half, BELT, W, 0.9);
        b.gm = G_PACK + 0.4; b.vert(p[0] - lx * half, p[1] - ly * half, p[2] - lz * half, BELT, W, 0.9);
      }
      for (let k = 0; k < P.length - 1; k++) { const a = first + k * 2; if (s > 0) b.idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); else b.idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
    }
    b.gm = 0;
  }
  // what tells a kind of contender by sight (B.sign): leaves, a stripe of paint, a strap off a crate
  const SIGNC = { lurker: 0x9bd640, hunter: 0xe8281a, keeper: 0xf0e6cc };
  function colours(L) {
    const k = c => [c.r, c.g, c.b], mix = (c, d, t) => c.clone().lerp(d, t), dark = col(0x14110f), S = HAIRS[L.hairStyle % HAIRS.length];
    return [k(L.skin), k(L.tunic), k(mix(L.tunic, dark, 0.5)), k(L.pants), k(L.boots), k(L.belt), k(S && S.buzz ? mix(L.hair, L.skin, 0.3) : L.hair), k(col(0xf4f1ea)), k(L.iris), k(col(0x0d0b0a)),
      k(mix(L.skin, col(0x9a3f3c), L.body === 1 ? 0.55 : 0.42)), k(col(0xc2a45e)), k(mix(L.hair, dark, 0.4)), k(L.shirt), k(L.vest), k(L.scarfC), k(mix(L.boots, col(0xa08462), 0.3)), k(mix(L.skin, L.hair, 0.4)), k(markColour(L, mix)), k(L.wearC || L.scarfC), k(col(SIGNC[L.sign] || 0x808080))];
  }
  // the face marks' colour (L.marks): freckles a darker, browner skin; a scar a paler, pinker one; paint charcoal, or a
  // pale clay on the two darkest skins (by how light the skin's swatch is), where charcoal wouldn't show
  function markColour(L, mix) {
    const s = L.skin;
    if (L.marks === 1) return mix(s, col(0x4a2512), 0.48);
    if (L.marks === 2) return mix(s, col(0xe6c3b6), 0.4);
    const hx = SKINS[L.idx ? L.idx.k : 0] || SKINS[0];
    return 0.3 * (hx >> 16 & 255) + 0.59 * (hx >> 8 & 255) + 0.11 * (hx & 255) > 115 ? col(0x1c1a19) : col(0xd6c9b2);
  }
  // part: 'pack' for a pack's shoulder straps alone, otherwise the whole body and head
  function geometry(L, q, part) {
    const b = new Builder();
    setBuild(L);
    if (part === 'pack') buildPackStraps(b, L);
    else { buildBody(b, L, q); b.add(buildHead(L, q), L.head, 0, 1.635 + HEAD_UP + (L.head - 1) * 0.118, 0.004); }
    setBuild(null);
    const n = b.pos.length / 3, pal = colours(L), colr = new Float32Array(n * 3), fl = col(0xb8453c);
    for (let i = 0; i < n; i++) {
      const c = pal[b.reg[i]], t = b.tint[i], w = b.warm[i] * 0.26;
      colr[i * 3] = Math.min(1, (c[0] + (fl.r - c[0]) * w) * t); colr[i * 3 + 1] = Math.min(1, (c[1] + (fl.g - c[1]) * w) * t); colr[i * 3 + 2] = Math.min(1, (c[2] + (fl.b - c[2]) * w) * t);
    }
    if (b.co) b.co.forEach((c, i) => { if (c) { colr[i * 3] = c[0] * b.tint[i]; colr[i * 3 + 1] = c[1] * b.tint[i]; colr[i * 3 + 2] = c[2] * b.tint[i]; } });
    // (a wader: pale mud off the bottom of a pond, dried on the boots and up the legs, its edge uneven)
    if (L.sign === 'wader' && part !== 'pack') { const mud = col(0x9c9a6e); for (let i = 0; i < n; i++) { const x = b.pos[i * 3], y = b.pos[i * 3 + 1], z = b.pos[i * 3 + 2]; if (y > 0.86 || Math.abs(x) > 0.3) continue; const k = 0.94 * smooth(0.8, 0.66, y + 0.05 * Math.sin(x * 60 + L.seed) * Math.cos(z * 50)), t = (0.72 + 0.2 * b.tint[i]) * (1 + 0.22 * Math.sin(y * 31 + x * 40 + L.seed) * Math.cos(z * 37 + y * 13)); colr[i * 3] = lerp(colr[i * 3], mud.r * t, k); colr[i * 3 + 1] = lerp(colr[i * 3 + 1], mud.g * t, k); colr[i * 3 + 2] = lerp(colr[i * 3 + 2], mud.b * t, k); } }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(b.pos), 3));
    g.setAttribute('color', new THREE.BufferAttribute(colr, 3));
    const sh = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { const v = SHINE[b.reg[i]]; sh[i * 2] = v[0]; sh[i * 2 + 1] = v[1]; }
    g.setAttribute('shine', new THREE.BufferAttribute(sh, 2));
    // How each corner takes a soaking and dirt (the shader's "wear"): x the soaking (by region), then how readily it
    // gathers each of rig.js's three kinds of dirt: y mud kicked up by walking (thick on the boots, thinning up the
    // shins, more on the backs of the legs), z the knees and shins, the hands (palms most) and the elbows (crouching,
    // crawling, climbing, picking things up), w all over but the head (lying down, hard landings, being knocked flat).
    // From where the corner is in the bind pose (standing, arms straight out, palms down), times how readily its region
    // takes dirt (DIRTR).
    const wr = new Float32Array(n * 4), P = b.pos;
    for (let i = 0; i < n; i++) {
      const r = b.reg[i], dr = DIRTR[r];
      wr[i * 4] = WETR[r];
      if (!dr) continue;
      const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], ax = Math.abs(x), arm = ax > 0.27 && y > 1.2;
      if (arm) {
        wr[i * 4 + 2] = dr * (smooth(0.7, 0.76, ax) * (0.55 + 0.45 * smooth(1.46, 1.42, y)) + 0.5 * Math.exp(-((ax - 0.47) * (ax - 0.47)) / 0.006) * smooth(1.45, 1.39, y));
        wr[i * 4 + 3] = 0.5 * dr;
      } else {
        wr[i * 4 + 1] = dr * clamp(1.25 - y / 0.55, 0, 1.25) * (1 + 0.3 * smooth(0, -0.06, z));
        wr[i * 4 + 2] = dr * smooth(-0.02, 0.05, z) * (Math.exp(-((y - 0.43) * (y - 0.43)) / 0.012) + 0.45 * smooth(0.1, 0.2, y) * smooth(0.42, 0.32, y));
        wr[i * 4 + 3] = 0.5 * dr * smooth(1.5, 1.42, y);
      }
    }
    g.setAttribute('wear', new THREE.BufferAttribute(wr, 4));
    // what each corner is made of and which piece of clothing it is on (CLOTH_GLSL)
    const cl = new Float32Array(n * 4);
    // (headwear woven cloth, but a wool cap knitted)
    for (let i = 0; i < n; i++) { const k = b.reg[i] === WEAR && L.wear === 3 ? 3 : STUFF[b.reg[i]]; if (k) cl[i * 4 + k - 1] = 1; cl[i * 4 + 3] = b.gar[i]; }
    g.setAttribute('cloth', new THREE.BufferAttribute(cl, 4));
    // how a wound shows on each corner (WNDR, by region)
    const wn = new Float32Array(n);
    for (let i = 0; i < n; i++) wn[i] = WNDR[b.reg[i]] || 0;
    g.setAttribute('wnd', new THREE.BufferAttribute(wn, 1));
    g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint16Array(b.bi), 4));
    g.setAttribute('skinWeight', new THREE.BufferAttribute(new Float32Array(b.bw), 4));
    g.setIndex(b.idx);
    g.computeVertexNormals();
    if (HK.Real.on) {
      // the photo-real corners keep the avatar's own normals, and say which picture they are in and where (the hair too)
      const nr = g.attributes.normal, uv = new Float32Array(n * 2), ar = new Float32Array(n * 2);
      for (let i = 0; i < n; i++) {
        const k = b.ap && b.ap[i];
        if (k) { ar[i * 2] = k[0]; ar[i * 2 + 1] = k[1]; uv[i * 2] = b.uv[i][0]; uv[i * 2 + 1] = b.uv[i][1]; nr.setXYZ(i, b.nr[i][0], b.nr[i][1], b.nr[i][2]); }
        else if (b.reg[i] === HAIR) ar[i * 2] = 3;
      }
      g.setAttribute('uv2r', new THREE.BufferAttribute(uv, 2));
      g.setAttribute('aR', new THREE.BufferAttribute(ar, 2));
    }
    if (b.mph) {
      // the face's morph targets (only the detailed head has them): the blink, the mouth open, the wince
      g.morphAttributes.position = b.mph.map(mp => { const m = new Float32Array(b.pos.length); m.set(mp.length > m.length ? mp.slice(0, m.length) : mp); return new THREE.BufferAttribute(m, 3); });
      g.morphTargetsRelative = true;
    }
    return g;
  }
  // how much each colour region shines in the sun, and how tight the highlight is: cloth matt, skin and hair a soft
  // sheen, leather a gloss, metal bright (in region order: skin, tunic, trim, trousers, boots, belt, hair, eye whites,
  // irises, pupils, lips, metal, brows, shirt, vest, scarf, boot cuffs, stubble, face marks). The eyes stay matt: their parts are
  // nearly flat, so a highlight would grey the whole iris at once instead of making a small glint.
  const SHINE = [[0.06, 16], [0, 1], [0, 1], [0, 1], [0.18, 24], [0.2, 28], [0.05, 20], [0, 1], [0, 1], [0, 1],
    [0.1, 30], [0.9, 40], [0, 1], [0, 1], [0.15, 22], [0, 1], [0.1, 16], [0, 1], [0.04, 14], [0, 1], [0, 1]];
  // how much each region shows a soaking (same order): cloth darkens most and takes a sheen, hair nearly as much, leather
  // and skin a little; eyes and metal not at all. How wet the whole contender is (c.wetK) comes in as the uniform uWet.
  const WETR = [0.3, 1, 1, 1, 0.55, 0.45, 0.85, 0, 0, 0, 0.2, 0, 0.6, 1, 0.75, 1, 0.6, 0.4, 0.3, 1, 0];
  // how readily each region takes dirt (same order): boots, cuffs and trousers most, the other cloth nearly as much,
  // leather a little less, skin about half, hair a little; the eyes, lips, brows, stubble and metal hardly or not at all
  // (so a face stays a face)
  const DIRTR = [0.45, 0.9, 0.9, 1, 1, 0.7, 0.25, 0, 0, 0, 0, 0.15, 0, 0.9, 0.85, 0.8, 1, 0, 0, 0.8, 0];
  // how a blow's mark shows on each region (same order; WOUND_GLSL): 1 cloth, scuffed grey round the tear, leather
  // less; 2 skin and 0 the rest (hair, the eyes, lips, brows, stubble and metal), where nothing shows
  const WNDR = [2, 1, 1, 1, 0.45, 0.35, 0, 0, 0, 0, 0, 0, 0, 1, 0.75, 1, 0.9, 0, 2, 1, 0];
  // The dirt's splotches come from HK.noise3 (core.js), laid through the body in its bind pose, so they stay put on the
  // body as it moves: its r says where dirt lands first, its g lighter and darker dirt.
  // the finer of the dirt's two layers of splotches (a second look into the noise): not on Fast (main.js)
  B.dirtU = { value: 1 };
  B.dirtDetail = on => { B.dirtU.value = on ? 1 : 0; };
  // The dirt's colours (linear): mud from walking, earth on the knees and hands, and a lighter dust from going down
  const DIRT_GLSL = 'const vec3 hkMud = vec3(0.181, 0.112, 0.058), hkEarth = vec3(0.216, 0.138, 0.076), hkDust = vec3(0.233, 0.17, 0.1);';
  // A bandage wound round an upper arm (rig.js's c.band), drawn on the body where it lies in the bind pose (the arm
  // straight out along x at 1.44 m, its axis through z = 0), so it costs no triangles. The strip goes round 4.4 times
  // from the elbow end up toward the shoulder, each turn over the edge of the one before (bS counts the turns, round
  // the arm and along it; a dark line where each turn's edge lies on the next); while it is being wound only the turns
  // laid so far show, the last one up to where its end has got to round the arm. Off-white linen with frayed edges; matt
  // (hkBand); dirt and a soaking go on it as on the rest of the arm.
  // Wounds (rig.js's c.wounds, set by B.wounds). Each is round a point in the bind pose (uWnd[4i].xyz) and reaches out
  // from it the way the blow went in (uWnd[4i+1].xyz, as far as its .w), over an ellipse of half width uWnd[4i].w
  // across the cut and half length uWnd[4i+2].w along it (uWnd[4i+2].xyz), its edge made ragged by the noise. uWnd[4i+3]
  // is how fresh it is (1 just made, 0 dried), how strong (a swim washes it out), whether it is a cut (1) or a hole, and
  // its own place in the noise plus, in the fraction, how ragged. On cloth (vWnd up to 1; leather takes it less) that is
  // a grey scuff round a small dark tear; on skin (vWnd 2) nothing: there is no blood in the game. (Nothing shows more than 1.6 times its size out from its middle, even with the ragged edge, so
  // everywhere else skips the noise: a body covered in wounds costs little more to draw.)
  // A hood lying on the back throws a soft shadow on the back round its edge, wider below it, where the light from
  // above throws it: darkest at the edge and gone 1.4 to 3 cm out (not along its top, which is under the rim). uHoodE is
  // its right edge (hoodW) at 13 steps down it, the same for everyone; uHood is whether this contender wears one down
  // and how far its point hangs to one side (hoodSk). Only on the body (garment code 1), in a box round the hood.
  const HOOD_E = Array.from({ length: 13 }, (_, i) => new THREE.Vector2(hoodW(i / 12), HOOD_Y - HOOD_H * i / 12));
  const HOOD_GLSL = ['if (uHood.x > 0.5 && vBP.z < 0.0 && abs(vBP.x) < 0.2 && vBP.y > 1.2 && vBP.y < 1.5 && abs(vCloth.w - 1.0) < 0.3) {',
    '  float hd = 1.0, hv = 0.0;',
    '  for (int s = 0; s < 2; s++) {',
    '    float sg = s == 0 ? 1.0 : -1.0;',
    '    vec2 a = vec2(sg * uHoodE[0].x, uHoodE[0].y);',
    '    for (int i = 1; i < 13; i++) {',
    '      float v = float(i) / 12.0;',
    '      vec2 b = vec2(sg * uHoodE[i].x + uHood.y * v * v, uHoodE[i].y), ab = b - a, ap = vBP.xy - a;',
    '      float t = clamp(dot(ap, ab) / dot(ab, ab), 0.0, 1.0), d = length(ap - ab * t);',
    '      if (d < hd) { hd = d; hv = v - (1.0 - t) / 12.0; }',
    '      a = b;',
    '    }',
    '  }',
    '  diffuseColor.rgb *= 1.0 - 0.42 * smoothstep(0.0, 0.25, hv) * (1.0 - smoothstep(0.0, mix(0.014, 0.03, smoothstep(0.35, 1.0, hv)), hd));',
    '}'].join('\n');
  const WOUND_GLSL = ['if (uWndN > 0.5 && vWnd > 0.01 && vWnd < 1.5) {',
    '  float wS = 0.0, wC = 0.0;',
    '  for (int i = 0; i < 8; i++) {',
    '    if (float(i) >= uWndN) break;',
    '    vec4 wA = uWnd[i * 4], wN = uWnd[i * 4 + 1], wU = uWnd[i * 4 + 2], wK = uWnd[i * 4 + 3];',
    '    vec3 wr = vBP - wA.xyz; float wh = dot(wr, wN.xyz);',
    '    if (wh < -0.01 || wh > wN.w) continue;',
    '    vec3 wq = wr - wh * wN.xyz; float wx = dot(wq, wU.xyz), wy = length(wq - wx * wU.xyz);',
    '    float wb = length(vec2(wx / wU.w, wy / wA.w));',
    '    if (wb > 1.6) continue;',
    '    vec3 wo = floor(wK.w) * vec3(0.37, 0.61, 0.17);',
    '    float wn = 0.6 * texture(uDirtN, vBP * 13.0 + wo).r + 0.4 * texture(uDirtN, vBP * 37.0 - wo.zxy).r;',
    '    float we = wb + (wn - 0.5) * fract(wK.w) * 1.2;',
    '    float ws = wK.y * smoothstep(1.0, 0.5, we);',
    '    float wc = wK.y * (wK.z > 0.5 ? smoothstep(0.0055, 0.0022, wy) * smoothstep(0.85, 0.55, abs(wx) / wU.w) : smoothstep(0.009, 0.005, length(wq)));',
    '    wS = max(wS, ws); wC = max(wC, wc);',
    '  }',
    '  if (wS + wC > 0.002) {',
    '    float wCl = min(vWnd, 1.0);',
    '    diffuseColor.rgb *= 1.0 - 0.28 * wS * wCl;',
    '    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.025, 0.023, 0.021), 0.8 * wC * wCl);',
    '  }',
    '}'].join('\n');
  const BAND_GLSL = ['if (uBand.x + uBand.y > 0.001) {',
    '  float bAx = abs(vBP.x), bAmt = vBP.x > 0.0 ? uBand.x : uBand.y;',
    '  vec2 bQ = vec2(vBP.z, vBP.y - 1.44);',
    '  if (bAmt > 0.001 && bAx > 0.26 && bAx < 0.43 && dot(bQ, bQ) < 0.0121) {',
    '    float bU = (bAx - 0.29) / 0.11, bA = atan(bQ.y, bQ.x);',
    '    vec2 bN = texture(uDirtN, vBP * 7.0 + uDirtO.yzx).rg;',
    '    float bF = 0.05 * (bN.r - 0.5), bS = bU * 4.4 + bA * 0.1591549;',
    '    float inB = smoothstep(-0.03, 0.0, bU + bF) * smoothstep(1.03, 1.0, bU - bF);',
    '    inB *= smoothstep(0.0, 0.02, bAmt * 6.0 - (4.0 - floor(bS) + bA * 0.1591549 + 0.5));',
    '    if (inB > 0.001) {',
    '      float bFr = fract(bS), bW = fwidth(bS);',
    '      float lay = mix(0.82 + 0.18 * smoothstep(0.0, 0.6, bFr) - 0.3 * (1.0 - smoothstep(0.0, 0.07, bFr)), 0.9, clamp(bW * 3.0, 0.0, 1.0));',
    '      vec3 bC = vec3(0.6, 0.56, 0.46) * lay * (0.92 + 0.16 * bN.g);',
    '      diffuseColor.rgb = mix(diffuseColor.rgb, bC, inB); hkBand = inB;',
    '    }',
    '  }',
    '}'].join('\n');
  // What each region is made of, for the cloth's detail (same order as SHINE): 1 woven (the tunic, its border, the
  // trousers, the shirt), 2 leather (the boots, the belt and bracers, the jerkin, the boots' cuffs), 3 knitted (the
  // scarf), 0 not cloth.
  const STUFF = [0, 1, 1, 1, 2, 2, 0, 0, 0, 0, 0, 0, 0, 1, 2, 3, 2, 0, 0, 1, 0];
  // Cloth that looks like cloth, close up (the near body and the far one alike, on Balanced and Pretty: B.clothDetail).
  // Drawn by the shader where each corner lies in the bind pose (standing, arms straight out to the sides, palms down),
  // so it moves with the body and costs no triangles. The cloth attribute says what a corner is made of (x woven, y
  // leather, z knitted) and which piece it is on (w, G_*). There is:
  //  - blotches a few centimetres across and the grain under them: slubs running down woven cloth (along a sleeve),
  //    leather's pores, a knit's fuzz (from HK.noise3, read with its slopes so it fades evenly as it shrinks);
  //  - seams, each a narrow groove with the cloth puffed a little either side, down the sides of the body and over the
  //    shoulders, round the tops of the sleeves, down both sides of each trouser leg, up the back of each boot, across
  //    the toe caps; a jerkin has two more down the front and two down the back, all sewn each side in a pale waxed
  //    thread (clStitch: dashes 3.5 mm long every 6 mm), and stitching round its armholes; stitching too along the
  //    tunic's border, a short sleeve's band, the collar, both edges of the belt and the strap, a bracer's ends, the
  //    boots' cuffs and soles; holes in the belt beside the buckle;
  //  - folds, each a height h = a sin(ph) whose slope bends the light (clFold), with the hollows shaded: the skirt hangs
  //    in folds that deepen toward the hem; a tunic blouses over the belt (a jerkin creases across the waist instead);
  //    cloth gathers under the arms (they hang down in play) in folds fanning out from each armpit; a sleeve hangs in
  //    folds toward its end; inside a long sleeve's elbow and behind each knee it creases, more as the joint bends
  //    (uBend, from Body.pose); a long sleeve bunches where it goes into the bracer and trousers above the boots; the
  //    boots crease round the ankle and up the shaft;
  //  - cloth wraps on the forearm wound round in a spiral, each turn over the edge of the one before; the knitted scarf
  //    in ribs; the boots' toes and heels scuffed paler; the belt darker along its edges.
  // The light is bent by the height's slope in the bind pose (clG), taken across the screen through vBP's own slopes
  // (as for the trees' leaves), so it needs no tangents and is right however the body bends. Everything thins out with
  // the size of a pixel (fw, metres across): stitches into a faint line, then seams, then folds (kf), then the blotches
  // (km), and past 1.5 cm a pixel nothing is worked out at all. Each contender's folds fall their own way (sd, from the
  // same place in the noise as their dirt).
  const CLOTH_GLSL = ['uniform vec4 uBend;', 'uniform float uClothOn;', 'varying vec4 vCloth;', 'vec3 clG = vec3(0.0);',
    // the slope of smoothstep(e0, e1, x)
    'float clDS(float e0, float e1, float x) { float t = clamp((x - e0) / (e1 - e0), 0.0, 1.0); return 6.0 * t * (1.0 - t) / (e1 - e0); }',
    // a line d from its middle, w its half width: how strongly it shows in this pixel (a line narrower than a pixel
    // spreads out and fades, keeping its strength over the pixel the same, so it never flickers)
    'float clLine(float d, float w, float fw) { float W = max(w, 0.7 * fw); return w / W * exp(-d * d / (W * W)); }',
    // a seam d across it, u which way is across: the groove and the cloth puffed either side (into clG, while that is
    // bigger than about a pixel); returns how strongly the line shows
    'float clSeam(float d, vec3 u, float dep, float fw) {',
    '  float w = 0.0014, g = exp(-d * d / (w * w)), e = (abs(d) - 0.0038) / 0.003, pu = exp(-e * e);',
    '  float kb = 1.0 - smoothstep(0.6 * w, 3.0 * w, fw);',
    '  clG += kb * dep * (2.0 * d / (w * w) * g - 0.8 * e / 0.003 * pu * sign(d)) * u;',
    '  return clLine(d, w, fw);',
    '}',
    // a row of stitches e from its line, "along" how far along it
    'float clStitch(float e, float along, float fw) {',
    '  float row = clLine(e, 0.00055, fw), k = 1.0 - smoothstep(0.0009, 0.0026, fw);',
    '  float f = fract(along / 0.006), dash = smoothstep(0.0, 0.12, f) * (1.0 - smoothstep(0.54, 0.66, f));',
    '  return row * mix(0.55, dash, k);',
    '}',
    // folds h = a sin(ph), ga and gp the slopes of a and ph: bends the light, returns sin(ph) for shading the hollows
    'float clFold(float a, vec3 ga, float ph, vec3 gp) { float s = sin(ph); clG += ga * s + a * cos(ph) * gp; return s; }',
    // how far forward the middle of a leg is at height y (the leg's sections in buildBody)
    'float clLegZ(float y) {',
    '  if (y > 0.79) return 0.004 * (1.0 - smoothstep(0.79, 0.89, y));',
    '  if (y > 0.64) return mix(0.008, 0.004, (y - 0.64) / 0.15);',
    '  if (y > 0.51) return mix(0.004, 0.008, (y - 0.51) / 0.13);',
    '  if (y > 0.445) return mix(0.008, 0.004, (y - 0.445) / 0.065);',
    '  if (y > 0.39) return mix(-0.006, 0.008, (y - 0.39) / 0.055);',
    '  if (y > 0.26) return mix(-0.013, -0.006, (y - 0.26) / 0.13);',
    '  return mix(0.0, -0.013, clamp(y / 0.26, 0.0, 1.0));',
    '}',
    'vec3 clothCol(vec3 c, vec3 p, vec4 k, float fw, vec3 px, vec3 py) {',
    '  int gm = int(k.w + 0.5);',
    '  float wv = k.x, lt = k.y, kn = k.z;',
    '  vec3 o = uDirtO * 7.0;',
    '  float sd = 6.2832 * fract(dot(uDirtO, vec3(1.7, 2.3, 3.1)));',
    '  float kf = 1.0 - smoothstep(0.006, 0.014, fw), km = 1.0 - smoothstep(0.009, 0.015, fw);',
    '  float m = 1.0, dk = 0.0, thr = 0.0;',
    // blotches, and the grain finer than them
    '  vec2 n1 = textureGrad(uDirtN, p * 3.1 + o, px * 3.1, py * 3.1).rg;',
    '  if (wv > 0.01) {',
    '    vec3 sc = gm == 3 ? vec3(1.6, 9.0, 9.0) : vec3(9.0, 1.6, 9.0);',
    '    float sl = textureGrad(uDirtN, p * sc - o, px * sc, py * sc).r;',
    '    m *= 1.0 + wv * km * (0.1 * (n1.g - 0.5) + 0.065 * (sl - 0.5));',
    '  }',
    '  if (lt > 0.01) {',
    '    float gr = textureGrad(uDirtN, p * 23.0 + o.zxy, px * 23.0, py * 23.0).r;',
    '    m *= 1.0 + lt * km * (0.24 * (n1.g - 0.5) + 0.08 * (gr - 0.5));',
    '  }',
    '  if (kn > 0.01) {',
    '    float fz = textureGrad(uDirtN, p * 14.0 + o.yzx, px * 14.0, py * 14.0).r;',
    '    m *= 1.0 + kn * km * (0.16 * (n1.g - 0.5) + 0.14 * (fz - 0.5));',
    '  }',
    // ---- the body and the skirt: th round the body (0 the front, π/2 the left side)
    '  if (gm == 1 || gm == 2) {',
    '    float r2 = max(dot(p.xz, p.xz), 0.0025), th = atan(p.x, p.z), ax = abs(p.x);',
    '    vec3 gth = vec3(p.z, 0.0, -p.x) / r2;',
    '    float zs = -0.008 * smoothstep(1.43, 1.47, p.y);',
    '    dk += 0.3 * clSeam(p.z - zs, vec3(0.0, 0.0, 1.0), 0.0007, fw);',
    '    if (lt > 0.5) {',
    '      thr += clStitch(abs(p.z - zs) - 0.0045, p.y + ax, fw);',
    '      float xs = 0.072 + 0.02 * smoothstep(1.25, 1.46, p.y), d = ax - xs;',
    '      if (p.y < 1.535) { dk += 0.3 * clSeam(d, vec3(sign(p.x), 0.0, 0.0), 0.0007, fw); thr += clStitch(abs(d) - 0.0045, p.y, fw); }',
    '      if (ax > 0.12) thr += clStitch(length(vec2(p.y - 1.44, p.z)) - 0.074, atan(p.z, p.y - 1.44) * 0.074, fw);',
    '    }',
    '    if (gm == 1 && kf > 0.0) {',
    '      if (p.y < 1.17) {',
    '        if (wv > 0.5) {',
    '          float a = 0.0024 * kf * (1.0 - smoothstep(1.042, 1.16, p.y));',
    '          vec3 ga = vec3(0.0, -0.0024 * kf * clDS(1.042, 1.16, p.y), 0.0);',
    '          float ph = 17.0 * th + 1.3 * sin(3.0 * th + sd) + 0.8 * sin(7.0 * th + 2.0 * sd);',
    '          vec3 gp = (17.0 + 3.9 * cos(3.0 * th + sd) + 5.6 * cos(7.0 * th + 2.0 * sd)) * gth;',
    '          float f = clFold(a, ga, ph, gp);',
    '          dk += 0.22 * (a / 0.0024) * smoothstep(0.1, 1.0, -f);',
    '        } else {',
    '          float a = 0.0011 * kf * (1.0 - smoothstep(1.042, 1.13, p.y));',
    '          float ph = (p.y - 1.04) * 330.0 + 1.6 * sin(2.0 * th + sd) + 0.9 * sin(5.0 * th - sd);',
    '          vec3 gp = vec3(0.0, 330.0, 0.0) + (3.2 * cos(2.0 * th + sd) + 4.5 * cos(5.0 * th - sd)) * gth;',
    '          float f = clFold(a, vec3(0.0), ph, gp);',
    '          dk += 0.15 * (a / 0.0011) * smoothstep(0.2, 1.0, -f);',
    '        }',
    '      }',
    '      if (ax > 0.1 && p.y > 1.18 && p.y < 1.42) {',
    '        vec2 q = vec2(p.z, 1.41 - p.y); float r = length(q), al = atan(q.x, q.y), sx = sign(p.x);',
    '        float a = 0.0022 * kf * smoothstep(0.025, 0.07, r) * (1.0 - smoothstep(0.1, 0.2, r)) * (1.0 - smoothstep(0.75, 1.35, abs(al))) * smoothstep(0.11, 0.15, ax) * mix(1.0, 0.4, lt);',
    '        float ph = 7.0 * al + 0.9 * sin(3.0 * al + 1.7 * sd + sx);',
    '        vec3 gp = (7.0 + 2.7 * cos(3.0 * al + 1.7 * sd + sx)) * vec3(0.0, q.x, q.y) / max(r * r, 1e-4);',
    '        float f = clFold(a, vec3(0.0), ph, gp);',
    '        dk += 0.2 * (a / 0.0022) * smoothstep(0.1, 1.0, -f);',
    '      }',
    '    }',
    '    if (gm == 2) {',
    '      if (kf > 0.0) {',
    '        float am = 0.7 + 0.3 * sin(2.0 * th + sd), a0 = kf * (0.001 + 0.0042 * (1.0 - smoothstep(0.84, 0.995, p.y)));',
    '        vec3 ga = vec3(0.0, -0.0042 * kf * clDS(0.84, 0.995, p.y), 0.0) * am + a0 * 0.6 * cos(2.0 * th + sd) * gth;',
    '        float ph = 13.0 * th + 1.2 * sin(3.0 * th + 2.0 * sd) + 0.7 * sin(5.0 * th + 3.0 * sd);',
    '        vec3 gp = (13.0 + 3.6 * cos(3.0 * th + 2.0 * sd) + 3.5 * cos(5.0 * th + 3.0 * sd)) * gth;',
    '        float f = clFold(a0 * am, ga, ph, gp);',
    '        dk += 0.26 * am * (a0 / 0.0052) * smoothstep(0.1, 1.0, -f);',
    '      }',
    '      if (p.y < 0.845) thr += clStitch(p.y - 0.8355, th * sqrt(r2), fw);',
    '    }',
    '  }',
    // ---- the arms: s out along the arm from the shoulder joint, ph0 round it (0 on top, π/2 in front, π underneath)
    '  if (gm == 3) {',
    '    float sx = sign(p.x), s = abs(p.x) - 0.185;',
    '    vec2 q = vec2(p.y - 1.44, p.z); float r2 = max(dot(q, q), 4e-4), ra = sqrt(r2), ph0 = atan(q.y, q.x);',
    '    vec3 gph = vec3(0.0, -q.y, q.x) / r2, gs = vec3(sx, 0.0, 0.0);',
    '    float bend = min(p.x < 0.0 ? uBend.x : uBend.y, 1.0);',
    '    if (wv > 0.5 && s < 0.357) {',
    '      dk += 0.3 * clSeam(s - 0.014, gs, 0.0007, fw);',
    '      if (kf > 0.0 && s < 0.2) {',
    '        float a = 0.0017 * kf * smoothstep(0.035, 0.15, s) * (1.0 - smoothstep(0.165, 0.2, s));',
    '        float ph = 6.0 * ph0 + 0.9 * sin(2.0 * ph0 + sd);',
    '        vec3 gp = (6.0 + 1.8 * cos(2.0 * ph0 + sd)) * gph;',
    '        float f = clFold(a, 0.0017 * kf * (clDS(0.035, 0.15, s) * (1.0 - smoothstep(0.165, 0.2, s)) - smoothstep(0.035, 0.15, s) * clDS(0.165, 0.2, s)) * gs, ph, gp);',
    '        dk += 0.18 * (a / 0.0017) * smoothstep(0.1, 1.0, -f);',
    '      }',
    '      if (s > 0.155 && s < 0.185) thr += clStitch(abs(s - 0.1695) - 0.0085, ph0 * ra, fw);',
    '      if (kf > 0.0 && s > 0.22) {',
    '        float e = (s - 0.29) / 0.03, fm = smoothstep(0.15, 0.85, sin(ph0)), cw = cos(ph0 - 1.5708);',
    '        float ph = (s - 0.29 + 0.016 * (1.0 - cw)) * 300.0 + 0.9 * sin(3.0 * ph0 + sd);',
    '        vec3 gp = 300.0 * gs + (300.0 * 0.016 * sin(ph0 - 1.5708) + 2.7 * cos(3.0 * ph0 + sd)) * gph;',
    '        float a = 0.0021 * kf * (0.2 + 0.8 * bend) * exp(-e * e) * fm * (0.55 + 0.45 * sin(0.5 * ph + 2.0 * ph0 + sd));',
    '        float f = clFold(a, vec3(0.0), ph, gp);',
    '        dk += 0.25 * (a / 0.0021) * smoothstep(0.0, 1.0, -f);',
    '        float b = 0.0013 * kf * smoothstep(0.3, 0.352, s) * (0.6 + 0.4 * sin(2.0 * ph0 + 1.3 * sd));',
    '        ph = s * 340.0 + 2.2 * sin(ph0 + sd) + 1.1 * sin(3.0 * ph0 - sd);',
    '        gp = 340.0 * gs + (2.2 * cos(ph0 + sd) + 3.3 * cos(3.0 * ph0 - sd)) * gph;',
    '        f = clFold(b, vec3(0.0), ph, gp);',
    '        dk += 0.2 * (b / 0.0013) * smoothstep(0.1, 1.0, -f);',
    '      }',
    '    }',
    // cloth wraps: five turns from the wrist up, each over the edge of the one before
    '    if (wv > 0.5 && s >= 0.357 && s < 0.501) {',
    '      float bS = (0.5 - s) / 0.142 * 5.0 + ph0 * 0.1591549, fr = fract(bS), kw = 1.0 - smoothstep(0.004, 0.01, fw);',
    '      clG += kw * 0.0011 * (-5.0 / 0.142 * gs + 0.1591549 * gph);',
    '      m *= mix(1.0, 0.86 + 0.14 * smoothstep(0.0, 0.6, fr), kw);',
    '      dk += 0.3 * clLine(fr * 0.0284, 0.0016, fw);',
    '    }',
    // leather bracers: sewn round both ends
    '    if (lt > 0.5 && s > 0.355 && s < 0.502) thr += clStitch(abs(s - 0.4285) - 0.063, ph0 * ra, fw);',
    '  }',
    // ---- the legs: ps round each leg (0 the front, π/2 the outside, π the back)
    '  if (gm == 4) {',
    '    float sx = sign(p.x);',
    '    vec2 q = vec2((p.x - sx * 0.095) * sx, p.z - clLegZ(p.y)); float r2 = max(dot(q, q), 4e-4), ps = atan(q.x, q.y), cs = q.y / sqrt(r2);',
    '    vec3 gps = vec3(q.y * sx, 0.0, -q.x) / r2;',
    '    if (wv > 0.5) {',
    '      dk += 0.3 * clSeam(q.y, vec3(0.0, 0.0, 1.0), 0.0007, fw);',
    '      if (kf > 0.0) {',
    '        float bend = min(p.x < 0.0 ? uBend.z : uBend.w, 1.0), e = (p.y - 0.44) / 0.034, bk = smoothstep(0.3, 0.85, -cs);',
    '        float ph = (p.y - 0.44) * 370.0 + 1.4 * sin(2.0 * ps + sd);',
    '        float a = 0.0024 * kf * (0.2 + 0.8 * bend) * exp(-e * e) * bk * (0.55 + 0.45 * sin(0.5 * ph + 3.0 * ps + sd));',
    '        vec3 gp = vec3(0.0, 370.0, 0.0) + 2.8 * cos(2.0 * ps + sd) * gps;',
    '        float f = clFold(a, vec3(0.0), ph, gp);',
    '        dk += 0.25 * (a / 0.0024) * smoothstep(0.0, 1.0, -f);',
    '        ph = (p.y - 0.345) * 300.0 + 1.7 * sin(ps + 2.0 * sd) + 0.8 * sin(3.0 * ps - sd);',
    '        gp = vec3(0.0, 300.0, 0.0) + (1.7 * cos(ps + 2.0 * sd) + 2.4 * cos(3.0 * ps - sd)) * gps;',
    '        float bv = 0.6 + 0.4 * sin(0.5 * ph + 2.0 * ps + sd), b = 0.0023 * kf * (1.0 - smoothstep(0.35, 0.45, p.y)) * bv;',
    '        f = clFold(b, vec3(0.0, -0.0023 * kf * clDS(0.35, 0.45, p.y) * bv, 0.0), ph, gp);',
    '        dk += 0.22 * (b / 0.0023) * smoothstep(0.1, 1.0, -f);',
    '      }',
    '    }',
    '    if (lt > 0.5) {',
    '      if (p.y > 0.296) thr += clStitch(p.y - 0.3045, ps * sqrt(r2), fw);',
    '      else {',
    '        float bm = smoothstep(0.2, 0.6, -cs);',
    '        dk += 0.3 * bm * clSeam(q.x, vec3(sx, 0.0, 0.0), 0.0006, fw);',
    '        thr += bm * clStitch(abs(q.x) - 0.0035, p.y, fw);',
    '        if (kf > 0.0) {',
    '          float e = (p.y - 0.115) / 0.045;',
    '          float a = kf * (0.0007 + 0.0014 * smoothstep(0.0, 0.7, cs) * exp(-e * e)) * (1.0 - smoothstep(0.24, 0.29, p.y)) * smoothstep(0.04, 0.08, p.y);',
    '          float ph = p.y * 190.0 + 1.3 * sin(2.0 * ps + sd) + 0.6 * sin(5.0 * ps);',
    '          vec3 gp = vec3(0.0, 190.0, 0.0) + (2.6 * cos(2.0 * ps + sd) + 3.0 * cos(5.0 * ps)) * gps;',
    '          float f = clFold(a, vec3(0.0), ph, gp);',
    '          dk += 0.2 * (a / 0.0021) * smoothstep(0.2, 1.0, -f);',
    '        }',
    '      }',
    '    }',
    '  }',
    // ---- the boots' feet: the welt stitched round the sole, a seam across the toe cap, the toe and heel scuffed paler
    '  if (gm == 5) {',
    '    float lx = p.x - sign(p.x) * 0.095;',
    '    thr += 0.8 * clStitch(p.y + 0.0425, p.z + 1.5 * abs(lx), fw);',
    '    if (p.y > 0.0) {',
    '      float d = p.z - 0.098 - 5.0 * lx * lx;',
    '      dk += 0.25 * clSeam(d, normalize(vec3(-10.0 * lx, 0.0, 1.0)), 0.0006, fw);',
    '      thr += clStitch(abs(d) - 0.004, lx, fw);',
    '    }',
    '    m *= 1.0 + km * (0.3 * smoothstep(0.135, 0.185, p.z) + 0.15 * (1.0 - smoothstep(-0.085, -0.06, p.z))) * n1.r;',
    '  }',
    // ---- the belt: sewn along both edges, darker along them, holes beside the buckle
    '  if (gm == 6) {',
    '    float d = abs(p.y - 1.009);',
    '    thr += clStitch(d - 0.0175, atan(p.x, p.z) * 0.16, fw);',
    '    m *= 1.0 - 0.18 * smoothstep(0.012, 0.023, d);',
    '    if (p.z > 0.0 && p.x > 0.038 && p.x < 0.118) {',
    '      float hx = (fract((p.x - 0.038) / 0.02) - 0.5) * 0.02;',
    '      dk += 0.85 * (1.0 - smoothstep(0.0022, 0.0022 + fw, length(vec2(hx, p.y - 1.009))));',
    '    }',
    '  }',
    // ---- the scarf: ribs along it, round the neck and down its end
    '  if (gm == 7 || gm == 10) {',
    '    float kr = 1.0 - smoothstep(0.003, 0.008, fw), rib;',
    '    if (gm == 7) {',
    '      float ph = atan(p.x, p.z - ' + SCARF_R[2] + '); vec3 nr = vec3(sin(ph), 0.0, cos(ph));',
    '      vec3 o2 = p - vec3(nr.x * ' + SCARF_R[0] + ', ' + SCARF_Y[0] + ' - ' + SCARF_Y[1] + ' * nr.z - ' + SCARF_Y[2] + ' * (2.0 * nr.z * nr.z - 1.0), nr.z * ' + SCARF_R[1] + ' + ' + SCARF_R[2] + ');',
    '      float R = dot(o2, nr), Y = o2.y, a = atan(Y, R);',
    '      rib = clFold(0.0009 * kr, vec3(0.0), a * 11.0, 11.0 * (R * vec3(0.0, 1.0, 0.0) - Y * nr) / max(R * R + Y * Y, 1e-5));',
    '    } else rib = clFold(0.0008 * kr, vec3(0.0), p.x * 740.0, vec3(740.0, 0.0, 0.0));',
    '    m *= 1.0 + 0.1 * kr * rib;',
    '  }',
    // ---- the collar, sewn down; the strap, sewn along both edges and darker along them
    '  if (gm == 8) thr += clStitch((k.w - 8.0) * 0.03 - 0.002, atan(p.x, p.z) * 0.08, fw);',
    // ---- a hood: a seam down its middle (to its point, which hangs a little to one side: uHood.y), sewn either side
    '  if (gm == 11) {',
    '    float hv = clamp((1.5 - p.y) / 0.235, 0.0, 1.0), hx = p.x - uHood.y * hv * hv;',
    '    dk += 0.3 * clSeam(hx, vec3(1.0, 2.0 * uHood.y * hv / 0.235, 0.0), 0.0006, fw); thr += clStitch(abs(hx) - 0.0045, p.y + abs(p.z), fw);',
    '  }',
    // ---- a pack's shoulder straps: the same (how far across them from the garment code's fraction; along them by the
    // angle round the shoulder above the chest, and round the body below it)
    '  if (gm == 12) {',
    '    float d = abs(k.w - 12.0) * 0.0425, al = p.y > 1.31 ? atan(p.z, p.y - 1.36) * 0.135 : atan(abs(p.x), p.z) * 0.15;',
    '    thr += clStitch(d - 0.0125, al, fw);',
    '    m *= 1.0 - 0.15 * smoothstep(0.011, 0.016, d);',
    '  }',
    // ---- a shoulder guard's plates: stitched along their lower edges (how far down a plate from the garment code's
    // fraction; along it by the angle round the arm as it lies in the bind pose)
    '  if (gm == 13) {',
    '    float d = (0.4 - (k.w - 13.0)) * 0.09;',
    '    thr += clStitch(d - 0.006, atan(p.z, p.y - 1.44) * 0.07, fw);',
    '    m *= 1.0 - 0.12 * smoothstep(0.004, 0.0, d);',
    '  }',
    '  if (gm == 9) {',
    '    float x0 = sign(p.x) * pow(min(abs(p.x) / 0.172, 1.0), 1.25), d = abs(p.y - 1.238 + 0.222 * x0);',
    '    thr += clStitch(d - 0.016, p.x + p.z, fw);',
    '    m *= 1.0 - 0.15 * smoothstep(0.013, 0.02, d);',
    '  }',
    // seams and hollows darken it; thread is a lighter shade of woven cloth, and pale waxed linen on leather
    '  c *= m * (1.0 - min(dk, 0.7));',
    '  return mix(c, mix(c * 1.35, vec3(0.36, 0.28, 0.17), lt), 0.75 * min(thr, 1.0));',
    '}'].join('\n');
  B.clothU = { value: 1 };
  B.clothDetail = on => { B.clothU.value = on ? 1 : 0; };
  // cloth and skin: matt shading, softened so the dark side isn't a hard line, plus a little sky light on the edges and a
  // highlight from the sun as strong as the region's shine (when wet: darker, a broader highlight, and the sky caught in
  // the film of water on the edges) (the animals share it; their shine comes from fauna.js, and
  // the highlight is kept clear of pow(0, 0), which some graphics cards make a black speck)
  let wrapChunk = null;
  function material() {
    const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    m.userData.wet = { value: 0 };          // how wet this contender is (rig.js sets it from c.wetK; the animals stay dry)
    // how dirty (rig.js's c.dirt: mud from walking, knees and hands, all over; the animals stay clean), and where this
    // contender's splotches fall in the noise (set from its look by make, so everyone's are their own)
    m.userData.dirt = { value: new THREE.Vector3() }; m.userData.dirtO = { value: new THREE.Vector3() };
    // how far a bandage has been wound round the left and the right upper arm (rig.js's c.band; 0 none, 1 all of it)
    m.userData.band = { value: new THREE.Vector2() };
    // how far the right and left elbow and the right and left knee are bent (Body.pose: 0 straight, 1 a right angle), for
    // the creases in the cloth there
    m.userData.bend = { value: new THREE.Vector4() };
    // the flash when hit (B.hit sets it): x a warm glow strongest round the edges, y a brightening in the body's own
    // colours (so a hit lights a contender up instead of washing their clothes grey)
    m.userData.hit = { value: new THREE.Vector2() };
    // the wounds (B.wounds): four numbers each for at most eight (WOUND_GLSL), and how many there are
    m.userData.wnd = { value: Array.from({ length: 32 }, () => new THREE.Vector4()) };
    m.userData.wndN = { value: 0 };
    // a hood lying on the back (HOOD_GLSL): whether there is one, and how far its point hangs to one side
    m.userData.hood = { value: new THREE.Vector2() };
    // how far the tunic's hem has swung (swingHem), across the hips in their own frame (x their left, z forward)
    m.userData.hem = { value: new THREE.Vector4() };
    // the legs' girth and the slight build's fuller tops of the thighs, for keeping the skirt outside them (THIGH_GLSL)
    m.userData.leg = { value: new THREE.Vector2(1, 0) };
    // the torso's sections at 0.8, 0.86, 0.93 and 1.0 (half width, half depth, how far forward), as this contender's build
    // and girth make them, for keeping the skirt outside the hips (THIGH_GLSL)
    m.userData.hipT = { value: [0, 1, 2, 3].map(i => new THREE.Vector3(TORSO[i][1], TORSO[i][2], TORSO[i][3])) };
    m.onBeforeCompile = sh => {
      sh.uniforms.uRim = B.rim;
      if (wrapChunk == null && THREE.ShaderChunk && THREE.ShaderChunk.lights_lambert_pars_fragment) {
        wrapChunk = THREE.ShaderChunk.lights_lambert_pars_fragment.replace(/float dotNL\s*=\s*saturate\(\s*dot\(\s*geometryNormal\s*,\s*directLight\.direction\s*\)\s*\)\s*;/, 'float dotNL = saturate( dot( geometryNormal, directLight.direction ) * 0.66 + 0.34 );')
          .replace(/reflectedLight\.directDiffuse\s*\+=\s*irradiance\s*\*\s*BRDF_Lambert\(\s*material\.diffuseColor\s*\)\s*;/, '$&\n\t{ vec3 hv = normalize( directLight.direction + geometryViewDir ); float wk = uWet * vWet; reflectedLight.directDiffuse += directLight.color * ( RECIPROCAL_PI * ( vShine.x * ( 1.0 - 0.8 * max( hkDirt, hkBand ) ) + 0.3 * wk ) * pow( max( dot( geometryNormal, hv ), 1e-4 ), max( mix( vShine.y, 22.0, wk ), 1.0 ) ) * saturate( dot( geometryNormal, directLight.direction ) * 4.0 ) ); }');
      }
      sh.uniforms.uWet = m.userData.wet; sh.uniforms.uDirt = m.userData.dirt; sh.uniforms.uDirtO = m.userData.dirtO; sh.uniforms.uDirtN = { value: HK.noise3() }; sh.uniforms.uDirtFine = B.dirtU; sh.uniforms.uBand = m.userData.band; sh.uniforms.uBend = m.userData.bend; sh.uniforms.uClothOn = B.clothU; sh.uniforms.uHit = m.userData.hit;
      sh.uniforms.uWnd = m.userData.wnd; sh.uniforms.uWndN = m.userData.wndN;
      sh.uniforms.uHood = m.userData.hood; sh.uniforms.uHoodE = { value: HOOD_E }; sh.uniforms.uHem = m.userData.hem; sh.uniforms.uLeg = m.userData.leg; sh.uniforms.uHipT = m.userData.hipT;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 shine;\nattribute vec4 wear;\nattribute vec4 cloth;\nattribute float wnd;\nuniform vec4 uHem;\nvarying vec2 vShine;\nvarying float vWet;\nvarying vec3 vDirt;\nvarying vec3 vBP;\nvarying vec4 vCloth;\nvarying float vWnd;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvShine = shine; vWet = wear.x; vDirt = wear.yzw; vBP = position; vCloth = cloth; vWnd = wnd;\n' + HEM_GLSL)
        .replace('#include <skinning_pars_vertex>', '#include <skinning_pars_vertex>\n#ifdef USE_SKINNING\n' + THIGH_GLSL + '\n#endif').replace('#include <skinning_vertex>', '#include <skinning_vertex>\n' + THIGH_MAIN);
      // the dirt: once a spot is dirty enough it is covered, splotch by splotch as the noise allows, in the colour of
      // whichever kind of dirt it mostly is (lighter and darker by the noise's g), and its shine goes (hkDirt, which the
      // highlight above reads); then the soaking darkens dirt and all
      let f = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uRim;\nuniform float uWet;\nuniform vec3 uDirt;\nuniform vec3 uDirtO;\nuniform highp sampler3D uDirtN;\nuniform float uDirtFine;\nuniform vec2 uBand;\nuniform vec2 uHit;\nuniform vec4 uWnd[32];\nuniform float uWndN;\nuniform vec2 uHood;\nuniform vec2 uHoodE[13];\nvarying vec2 vShine;\nvarying float vWet;\nvarying vec3 vDirt;\nvarying vec3 vBP;\nvarying float vWnd;\nfloat hkDirt = 0.0;\nfloat hkBand = 0.0;\n' + DIRT_GLSL + '\n' + CLOTH_GLSL)
        .replace('#include <color_fragment>', ['#include <color_fragment>',
          // the cloth's detail (the slopes across the screen are taken here, outside any branch, where they are always right)
          'vec3 clPx = dFdx(vBP), clPy = dFdy(vBP), clSx = dFdx(-vViewPosition), clSy = dFdy(-vViewPosition);',
          'if (uClothOn > 0.5 && vCloth.x + vCloth.y + vCloth.z > 0.01) {',
          '  float clFw = max(length(clPx), length(clPy));',
          '  if (clFw < 0.015) diffuseColor.rgb = clothCol(diffuseColor.rgb, vBP, vCloth, clFw, clPx, clPy);',
          '}', BAND_GLSL,
          'if (uDirt.x + uDirt.y + uDirt.z > 0.002) {',
          '  vec3 kk = vDirt * uDirt; float k = kk.x + kk.y + kk.z;',
          '  if (k > 0.03) {',
          '    vec2 n1 = texture(uDirtN, vBP * 2.0 + uDirtO).rg, n2 = n1.gr;',
          '    if (uDirtFine > 0.5) n2 = texture(uDirtN, vBP * 5.5 - uDirtO.zxy).rg;',
          '    float th = 0.1 + 0.85 * (0.5 * n1.r + 0.5 * n2.r);',
          '    hkDirt = smoothstep(th - 0.08, th + 0.08, k) * mix(0.4, 1.0, smoothstep(th, th + 0.45, k)) * mix(0.55, 1.0, n2.g);',
          '    vec3 dc = (hkMud * kk.x + hkEarth * kk.y + hkDust * kk.z) / k * (0.7 + 0.6 * n1.g);',
          '    diffuseColor.rgb = mix(diffuseColor.rgb, dc, max(0.25 * smoothstep(0.0, 0.8, k), 0.9 * hkDirt));',
          '  }',
          '}', WOUND_GLSL, HOOD_GLSL,
          '{ diffuseColor.rgb *= 1.0 - 0.42 * uWet * vWet; }'].join('\n'));
      if (wrapChunk) f = f.replace('#include <lights_lambert_pars_fragment>', wrapChunk);
      f = f.replace('#include <normal_fragment_maps>', ['#include <normal_fragment_maps>',
        'if (dot(clG, clG) > 0.0) {',
        '  vec2 cD = vec2(dot(clG, clPx), dot(clG, clPy)) * (1.0 - hkBand);',
        '  vec3 cR1 = cross(clSy, normal), cR2 = cross(normal, clSx); float cDet = dot(clSx, cR1);',
        '  if (abs(cDet) > 1e-14) normal = normalize(abs(cDet) * normal - sign(cDet) * (cD.x * cR1 + cD.y * cR2));',
        '}'].join('\n'));
      // (on the last hair's breadth of a cheek, an ear or a finger the surface already turns away from whoever looks, and may
      // face the sun behind it: thinner than a pixel, that was a row of bright dots along every edge. Its light is faded out)
      f = f.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n{ float ek = smoothstep( 0.0, 0.32, dot( normal, normalize( vViewPosition ) ) ); reflectedLight.directDiffuse *= ek; reflectedLight.directSpecular *= ek; }');
      sh.fragmentShader = f.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n{ float rk = 1.0 - clamp( dot( normal, normalize( vViewPosition ) ), 0.0, 1.0 ), r3 = rk * rk * rk; totalEmissiveRadiance += ( diffuseColor.rgb + 0.55 * rk * uWet * vWet ) * uRim * r3 * ( 0.6 + 0.4 * normal.y ); totalEmissiveRadiance += uHit.y * diffuseColor.rgb + uHit.x * ( 0.12 + 0.88 * rk * rk ) * vec3( 1.0, 0.8, 0.66 ); }');
    };
    m.customProgramCacheKey = () => 'hk-body';
    return m;
  }
  const IDENT = new THREE.Matrix4();
  let shadowOnly = null;
  B.make = function (scene, look) {
    const bones = [], inv = [], hj = handJoints(look, -1).concat(handJoints(look, 1)), sw = swingOf(look);
    for (let i = 0; i < NBX; i++) {
      const sb = i === TAILB ? sw.tail : i === LONGB ? sw.long : i === SCARFB ? sw.scarf : i >= WEARB && sw.wear ? sw.wear[i - WEARB] : null;
      const p = i < NB0 ? BIND[i] : i < NB ? hj[i - NB0] : i >= TAILB ? (sb ? sb.at : BIND[HEAD]) : BIND[i === DLR ? UPR : UPL], bn = new THREE.Bone();
      bn.matrixAutoUpdate = false; bones.push(bn); inv.push(new THREE.Matrix4().makeTranslation(-p[0], -p[1], -p[2])); bn.matrixWorld.makeTranslation(p[0], p[1], p[2]);
    }
    const skel = new THREE.Skeleton(bones, inv), mat = material(), sd = look.seed || 0;
    mat.userData.dirtO.value.set(sd * 0.731 % 1, sd * 0.377 % 1, sd * 0.519 % 1);
    mat.userData.hood.value.set(look.hood ? 1 : 0, hoodSk(look));
    mat.userData.leg.value.set(look.leg || 1, look.body === 1 ? 0.07 : 0);
    { const T = look.body === 1 ? TORSO_F : TORSO, g = look.girth || 1; mat.userData.hipT.value.forEach((v, i) => v.set(T[i][1] * g, T[i][2] * g, T[i][3])); }
    // the skin moves with the bones, not the mesh, so each mesh carries a bounding ball (kept at the chest by rig.js)
    // for the renderer to skip bodies that are off screen or outside the shadow map
    const sphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 1.7);
    const mk = (q, part) => {
      const m = new THREE.SkinnedMesh(geometry(look, q, part), mat);
      m.bind(skel, IDENT);
      m.boundingSphere = sphere; m.frustumCulled = true; m.castShadow = false; m.receiveShadow = false; m.matrixAutoUpdate = false; m.visible = false;
      scene.add(m);
      return m;
    };
    if (HK.Real.on) { if (look.marks) look.mark = markColour(look, (c, d, t) => c.clone().lerp(d, t)); HK.Real.dress(mat, look); }
    const body = { hi: null, lo: mk(0), bones, mat, sphere, skel, mk, scene, hj, tail: sw.tail, long: sw.long, scarf: sw.scarf, wear: sw.wear };
    B.list.push(body);
    return body;
  };
  // near: draw the detailed mesh (the light one then only casts the shadow); shadow: whether this body casts one
  B.show = function (body, near, shadow) {
    const lo = body.lo;
    if (near) {
      if (!body.hi) body.hi = body.mk(1);
      body.hi.visible = true;
      if (!shadowOnly) shadowOnly = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
      lo.visible = shadow; lo.material = shadowOnly; lo.castShadow = true;
    } else {
      if (body.hi) body.hi.visible = false;
      lo.visible = true; lo.material = body.mat; lo.castShadow = shadow;
    }
  };
  // a pack's shoulder straps, shown with the detailed body while the contender carries one (made the first time)
  B.pack = function (body, on) {
    if (on && !body.pk) body.pk = body.mk(1, 'pack');
    if (body.pk) body.pk.visible = on;
  };
  B.drop = function (body) {
    const i = B.list.indexOf(body);
    if (i < 0) return;                                                  // (already gone with a B.clear)
    for (const m of [body.lo, body.hi, body.pk]) if (m) { body.scene.remove(m); m.geometry.dispose(); }
    body.mat.dispose(); body.skel.dispose(); B.list.splice(i, 1);
  };
  B.hideAll = function () { for (const b of B.list) { b.lo.visible = false; if (b.hi) b.hi.visible = false; if (b.pk) b.pk.visible = false; } };
  B.clear = function (scene) {
    for (const b of B.list) {
      for (const m of [b.lo, b.hi, b.pk]) if (m) { (scene || b.scene).remove(m); m.geometry.dispose(); }
      b.mat.dispose(); b.skel.dispose();
    }
    B.list.length = 0;
  };
  // shared with the animals (fauna.js)
  B.Builder = Builder; B.material = material;
  // (for locker.js: what goes on a head; for real.js: what an avatar is fitted to)
  B.fit = { headPt, thAt, HEAD_UP, HR, EX, EY, HEADS, shapeHead, faceZ, jawK, torsoAt, bustZ, wTorso, dlW, DLS, setBuild: k => setBuild(k ? { body: 1 } : null),
    hair: L => !!HAIRS[L.hairStyle % HAIRS.length], hands: S => handJoints({ hand: S }, -1).concat(handJoints({ hand: S }, 1)),
    bones: { CHEST, HEAD, UPR, FOR, HAR, UPL, FOL, HAL, THR, SHR, FTR, THL, SHL, FTL, NB0 } };
  const PARTS = { SKIN, TUNIC, TRIM, PANTS, BOOTS, BELT, SHIRT, VEST, G_TORSO, G_ARM, G_LEG, G_FOOT, CHEST, HEAD };
  // ---- the wounds (rig.js's c.wounds) into this body's shader (WOUND_GLSL): for each, where it is round in the bind pose
  // (its part's joint there, BIND, plus its own point: each part's frame in rig.js is the bind pose's left, up and
  // forward turned with that part), which way the blow went in, along the cut, and how fresh and strong it is
  const WBONE = [CHEST, HIPS, UPR, FOR, UPL, FOL, THR, SHR, THL, SHL, HEAD];
  B.wounds = function (body, c) {
    const W = c.wounds, u = body.mat.userData, n = W ? Math.min(W.length, 8) : 0;
    u.wndN.value = n;
    if (!n) return;
    const A = u.wnd.value;
    for (let i = 0; i < n; i++) {
      const w = W[i], p = BIND[WBONE[w.part]];
      A[i * 4].set(p[0] + w.o[0], p[1] + w.o[1], p[2] + w.o[2], w.a);
      A[i * 4 + 1].set(w.n[0], w.n[1], w.n[2], w.L);
      A[i * 4 + 2].set(w.u[0], w.u[1], w.u[2], w.b);
      A[i * 4 + 3].set(clamp(1 - w.age / 45, 0, 1), w.s, w.cut, w.no + w.rag);
    }
  };
  // the flash when hit, from the hit's flashK (1 at the blow, falling to 0 over about a tenth of a second): a warm glow
  // round the edges for the first couple of frames, then the body's own colours brighter for a moment. With the
  // "Flash when hit" setting off it is kept faint. B.FLASH is here for tuning.
  B.FLASH = { edge: 0.34, own: 0.9 };
  B.hit = function (mat, k) {
    const u = mat.userData.hit.value;
    if (!(k > 0)) { u.set(0, 0); return; }
    const s = HK.settings.flash ? 1 : 0.3, k2 = k * k;
    u.set(s * B.FLASH.edge * k2 * k2, s * B.FLASH.own * k * Math.sqrt(k));
  };
  B.tris = body => [body.hi ? body.hi.geometry.index.count / 3 : 0, body.lo.geometry.index.count / 3];

  // ------------------------------------------------------------------ joints -> bones
  const V = () => new THREE.Vector3();
  const L0 = V(), L1 = V(), L2 = V(), X = V(), Y = V(), Z = V(), d = V(), d2 = V(), bd = V(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), o = V();
  function set(bone, x, y, z, p) { bone.matrixWorld.makeBasis(x, y, z).setPosition(p.x + o.x, p.y + o.y, p.z + o.z); }
  // a two-bone limb: each bone keeps its parent's facing, turned by the smallest rotation that points it at its joint
  function chain(b0, b1, b2, A, M, C, bx, by, bz, dir) {
    d.subVectors(M, A).normalize(); q.setFromUnitVectors(dir, d);
    X.copy(bx).applyQuaternion(q); Y.copy(by).applyQuaternion(q); Z.copy(bz).applyQuaternion(q);
    set(b0, X, Y, Z, A);
    d2.subVectors(C, M).normalize(); q.setFromUnitVectors(d, d2);
    X.applyQuaternion(q); Y.applyQuaternion(q); Z.applyQuaternion(q);
    set(b1, X, Y, Z, M);
    if (b2) set(b2, X, Y, Z, C);
  }
  // a shoulder's helper bone: the chest's facing turned half as far as the upper arm's (about the same axis), at the
  // shoulder joint
  const QH = new THREE.Quaternion();
  function half(bh, A, M, bx, by, bz, dir) {
    d.subVectors(M, A).normalize(); q.setFromUnitVectors(dir, d); QH.identity().slerp(q, 0.5);
    X.copy(bx).applyQuaternion(QH); Y.copy(by).applyQuaternion(QH); Z.copy(bz).applyQuaternion(QH);
    set(bh, X, Y, Z, A);
  }
  // a foot: pointing the way it was planted (fwd), tipped tip of the way toward the shin (a trailing foot points its
  // toe down; climbing, much less, so the toes stay to the bark), toes turned out a little
  const FX = V(), FZ = V(), PT1 = V(), PT2 = V();
  // a hand on the weapon turns about the forearm so the handle runs through the fist, thumb side toward the blade: the
  // hand holding it, and the other one as far as it is on it too (or, drawing a bow, hooked on the string)
  const GD = V(), GZ = V(), GT = V(), GY = V();
  function grip(bone, el, ha, sg, c) {
    const wp = c.wp;
    if (!c.item || !wp || c.lieK > 0.5 || c.climbK > 0.5) return;
    const own = wp.pos.distanceToSquared(ha) < 1e-6;
    // (the left hand steadying a sword's scabbard as it is drawn turns to the scabbard instead, thumb toward the hilt:
    // rig.js's sheathK and sheathDir)
    const sh = !own && sg > 0 && c.sheathK > 0.01, dir = sh ? c.sheathDir : wp.dir;
    const w = own ? 1 : sh ? c.sheathK : c.grip[1];
    if (w < 0.01) return;
    GD.subVectors(ha, el).normalize();
    GZ.copy(dir).addScaledVector(GD, -dir.dot(GD));
    const k = smooth(0.12, 0.35, GZ.length()) * Math.min(1, w);
    if (k <= 0) return;
    const e = bone.matrixWorld.elements;
    GZ.normalize().lerp(GT.set(e[8], e[9], e[10]), 1 - k);
    GZ.addScaledVector(GD, -GZ.dot(GD)).normalize();
    // and bends at the wrist, toward the little finger (or a little toward the thumb) as far as a wrist goes, so that a
    // handle running on down the forearm still lies across the palm (rig.js's seatAt does the same)
    const dv = clamp(Math.atan2(dir.dot(GD), dir.dot(GZ)), -WRIST[0], WRIST[1]) * k;
    if (dv !== 0) { const cd = Math.cos(dv), sd = Math.sin(dv); GT.copy(GD).multiplyScalar(cd).addScaledVector(GZ, -sd); GZ.multiplyScalar(cd).addScaledVector(GD, sd); GD.copy(GT); }
    X.copy(GD).multiplyScalar(sg); GY.crossVectors(GZ, X);
    bone.matrixWorld.makeBasis(X, GY, GZ).setPosition(ha.x + o.x, ha.y + o.y, ha.z + o.z);
  }
  // how far a wrist bends toward the thumb and toward the little finger (radians)
  const WRIST = B.WRIST = [0.35, 0.7];
  // a hand bringing up food that isn't held like a weapon (rig.js's eatHand) turns about its forearm until its palm
  // faces the mouth, k of the way (eased in and out by rig.js), so whatever lies on the palm comes to the lips; a
  // bandage, to the other arm above the elbow, where it is being wound on
  const MO = new THREE.Vector3(), MT = new THREE.Vector3(), PQ = new THREE.Quaternion();
  function eatAt(c, J, f, sg) {
    if (HK.Rig.wraps(c.act)) return MT.copy(sg < 0 ? J.shL : J.shR).lerp(sg < 0 ? J.elL : J.elR, 0.6);
    return MT.copy(J.head).addScaledVector(f.hu, HEAD_UP - 0.06).addScaledVector(f.hf, 0.095);
  }
  function palmTo(bone, el, ha, T, k) {
    MO.subVectors(T, ha);
    GD.subVectors(ha, el).normalize();
    MO.addScaledVector(GD, -MO.dot(GD));
    if (MO.lengthSq() < 1e-6) return;
    MO.normalize();
    const e = bone.matrixWorld.elements;
    GY.set(-e[4], -e[5], -e[6]);
    const a = Math.atan2(GT.crossVectors(GY, MO).dot(GD), GY.dot(MO)) * k;
    PQ.setFromAxisAngle(GD, a);
    X.set(e[0], e[1], e[2]); GY.set(e[4], e[5], e[6]).applyQuaternion(PQ); GZ.set(e[8], e[9], e[10]).applyQuaternion(PQ);
    bone.matrixWorld.makeBasis(X, GY, GZ).setPosition(ha.x + o.x, ha.y + o.y, ha.z + o.z);
  }
  // climbing, a hand on the bark (rig.js's climbHolds) turns its palm to the trunk of tree t and bends back at the
  // wrist, so the fingers run up along the bark instead of into it; k of the way
  const IDQ = new THREE.Quaternion();
  function onBark(bone, el, ha, t, k) {
    palmTo(bone, el, ha, MT.set(t.x, ha.y, t.z), k);
    MO.set(ha.x - t.x, 0, ha.z - t.z);
    if (MO.lengthSq() < 1e-6) return;
    MO.normalize();
    GD.subVectors(ha, el).normalize();
    GT.copy(GD).addScaledVector(MO, 0.1 - GD.dot(MO));
    if (GT.lengthSq() < 1e-6) return;
    PQ.setFromUnitVectors(GD, GT.normalize());
    if (k < 1) PQ.slerp(IDQ, 1 - k);
    const e = bone.matrixWorld.elements;
    X.set(e[0], e[1], e[2]).applyQuaternion(PQ); GY.set(e[4], e[5], e[6]).applyQuaternion(PQ); GZ.set(e[8], e[9], e[10]).applyQuaternion(PQ);
    bone.matrixWorld.makeBasis(X, GY, GZ).setPosition(ha.x + o.x, ha.y + o.y, ha.z + o.z);
  }
  function foot(bone, kn, ft, fwd, by, sg, tip, pt) {
    // (pointed, pt of a right angle: the toes stretched out along the shin, as kneeling or lying on the front, rig.js's
    // c.footPt; the foot then follows the shin all the way)
    if (pt > 0.001) { const a = pt * Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a); PT1.copy(fwd).multiplyScalar(ca).addScaledVector(by, -sa); PT2.copy(by).multiplyScalar(ca).addScaledVector(fwd, sa); fwd = PT1; by = PT2; tip += (1 - tip) * pt; }
    FX.crossVectors(by, fwd).normalize(); FZ.crossVectors(FX, by);
    d.subVectors(ft, kn).normalize(); q.setFromUnitVectors(bd, d); q2.set(0, 0, 0, 1).slerp(q, tip * smooth(0.45, 1.1, Math.acos(clamp(bd.dot(d), -1, 1))));
    X.copy(FX).applyQuaternion(q2); Y.copy(by).applyQuaternion(q2); Z.copy(FZ).applyQuaternion(q2);
    const a = sg * 0.11, ca = Math.cos(a), sa = Math.sin(a);
    d2.copy(X).multiplyScalar(ca).addScaledVector(Z, -sa); Z.multiplyScalar(ca).addScaledVector(X, sa); X.copy(d2);
    set(bone, X, Y, Z, ft);
  }
  // ---- the fingers: each hand's fifteen bones from its pose, an array of twenty angles (radians): for each finger from
  // the index to the little finger, how far its knuckle, middle and last joints are bent and how far it is spread
  // toward the thumb; then the thumb's root rolled in under the palm (opp) and swung in toward the fingers (add), and its
  // knuckle and last joint bent. Rotations are worked out for the left hand; the right hand's axes are mirrored.
  const FQ = new THREE.Quaternion(), FQ2 = new THREE.Quaternion(), FA = new THREE.Quaternion(), FP = V(), FP2 = V(), FD = V(), FH = V(), FAX = V(), FS = new THREE.Vector3(1, 1, 1);
  // the thumb bends about this (left hand): square to its line, so it curls in across the palm
  const TAX = new THREE.Vector3(0.51, 0.61, -0.61).normalize();
  const turn = (q, ax, ay, az, a, sg) => q.multiply(FA.setFromAxisAngle(FAX.set(ax, ay * sg, az * sg), a));
  function fingers(body, hb, sg, pose) {
    const bn = body.bones, H = bn[hb].matrixWorld, hj = body.hj, base = sg < 0 ? 0 : NHB, B0 = BIND[hb];
    FH.setFromMatrixPosition(H); FQ2.setFromRotationMatrix(H);
    const seg = (qp, from, to) => FD.set(hj[to][0] - hj[from][0], hj[to][1] - hj[from][1], hj[to][2] - hj[from][2]).applyQuaternion(qp);
    for (let f = 0; f < 5; f++) {
      const j0 = base + (f === 4 ? 0 : 3 + f * 3), k = f === 4 ? 16 : f * 4;
      // the root joint: where it is on the hand, and how it turns
      FP.set(hj[j0][0] - B0[0], hj[j0][1] - B0[1], hj[j0][2] - B0[2]).applyQuaternion(FQ2).add(FH);
      FQ.copy(FQ2);
      if (f === 4) { turn(FQ, 1, 0, 0, pose[16], sg); turn(FQ, 0, 1, 0, pose[17], sg); }
      else { turn(FQ, 0, -1, 0, pose[k + 3], sg); turn(FQ, 0, 0, -1, pose[k], sg); }
      bn[NB0 + j0].matrixWorld.compose(FP, FQ, FS);
      // the next two joints, each bent from the one before
      for (let j = 1; j < 3; j++) {
        FP.add(seg(FQ, j0 + j - 1, j0 + j));
        if (f === 4) turn(FQ, TAX.x, TAX.y, TAX.z, pose[17 + j], sg); else turn(FQ, 0, 0, -1, pose[k + j], sg);
        bn[NB0 + j0 + j].matrixWorld.compose(FP, FQ, FS);
      }
    }
  }
  // where a held thing lies across the hand (hand units, left hand: a little short of the knuckles and under the palm,
  // where the grip pose's fingers close round a handle), where a bowstring lies in the hook pose's fingers, and where
  // food rests on the palm while it is eaten
  B.SEAT = [0.052, -0.029]; B.HOOKAT = [0.08, -0.022]; B.HOLDAT = [0.04, -0.018];
  // a hand's bone as posed (sg: -1 the right, 1 the left): its x axis runs along the hand (to the fingers on the left
  // hand, back to the wrist on the right), y out of the back of the hand, z to the thumb's side
  B.handBone = (body, sg) => body.bones[sg < 0 ? HAR : HAL].matrixWorld;
  // that place on a contender's hand as posed (sg: -1 the right hand, 1 the left), from the hand's joint
  B.handAt = function (body, sg, at, S, out) {
    const e = body.bones[sg < 0 ? HAR : HAL].matrixWorld.elements, u = sg * at[0] * S, v = at[1] * S;
    return out.set(e[0] * u + e[4] * v, e[1] * u + e[5] * v, e[2] * u + e[6] * v);
  };
  // hand poses (see fingers above); rig.js picks one for each hand and eases toward it
  const fing = (a, b, c, d, th) => [...a, ...b, ...c, ...d, ...th];
  B.HAND = {
    // open, fingers apart: reaching, falling, letting go
    open: fing([0.1, 0.12, 0.08, 0.15], [0.1, 0.12, 0.08, 0.04], [0.12, 0.14, 0.08, -0.07], [0.14, 0.16, 0.1, -0.19], [0.05, -0.1, 0.05, 0.05]),
    // at rest: a little curled, more toward the little finger
    relax: fing([0.25, 0.35, 0.2, 0.05], [0.32, 0.45, 0.25, 0], [0.4, 0.52, 0.28, -0.04], [0.48, 0.6, 0.3, -0.09], [0.4, 0.2, 0.2, 0.2]),
    // running: a loose fist, the thumb resting along the side of the first finger
    run: fing([0.95, 1.3, 0.68, -0.02], [1.0, 1.38, 0.7, 0], [1.05, 1.42, 0.72, 0.03], [1.1, 1.42, 0.75, 0.06], [0.72, 0.42, 0.32, 0.25]),
    // a fist to punch with, the thumb across the front of the first two fingers
    fist: fing([1.4, 1.7, 0.85, -0.03], [1.45, 1.75, 0.9, 0], [1.5, 1.75, 0.9, 0.03], [1.55, 1.75, 0.95, 0.07], [1.0, 0.75, 0.55, 0.35]),
    // round a handle lying across the palm at SEAT
    grip: fing([0.9, 1.35, 0.6, -0.04], [0.95, 1.55, 0.5, 0], [0.8, 1.45, 0.65, 0.03], [0.65, 0.95, 0.7, 0.06], [0.95, 0.55, 0.45, 0.35]),
    // something small held in the fingers
    hold: fing([0.7, 0.95, 0.55, 0], [0.72, 0.98, 0.55, 0], [0.76, 1.0, 0.58, 0], [0.82, 1.02, 0.6, -0.02], [0.8, 0.4, 0.35, 0.3]),
    // three fingers hooked round a bowstring
    hook: fing([0.35, 1.25, 0.75, 0.02], [0.35, 1.25, 0.75, 0], [0.4, 1.25, 0.75, -0.02], [0.9, 1.4, 0.8, -0.04], [0.6, 0.5, 0.5, 0.4]),
    // round a tree trunk while climbing
    claw: fing([0.65, 0.85, 0.45, 0.08], [0.65, 0.85, 0.45, 0.02], [0.68, 0.88, 0.45, -0.04], [0.72, 0.9, 0.48, -0.1], [0.7, 0, 0.2, 0.15]),
    // flat, fingers together: swimming
    flat: fing([0.05, 0.05, 0.03, -0.02], [0.05, 0.05, 0.03, 0], [0.06, 0.06, 0.04, 0.02], [0.08, 0.08, 0.05, 0.04], [0.3, 0.35, 0.1, 0.1]),
    // flat on the body, the fingers together and a little curved: held to a hurt side
    press: fing([0.18, 0.22, 0.12, 0.02], [0.2, 0.25, 0.13, 0], [0.22, 0.27, 0.14, -0.02], [0.26, 0.3, 0.16, -0.05], [0.35, 0.3, 0.15, 0.12]),
    // slack: asleep or dead
    limp: fing([0.18, 0.3, 0.18, 0.04], [0.24, 0.38, 0.2, 0], [0.3, 0.44, 0.22, -0.03], [0.38, 0.5, 0.25, -0.07], [0.3, 0.1, 0.15, 0.15])
  };
  // ---- what swings: a ponytail, the ends of long hair, and a scarf's hanging end. The tip is a weight on a spring, worked out relative
  // to where the hair hangs from (a ponytail's tie on the head, long hair's nape, on the chest's frame since it lies
  // down the back) and pulled toward where it hangs from there: as it was modelled, and while the frame is upright
  // partly as it would hang from an upright one, so a ponytail hangs down more than it tips when the head nods, and
  // long hair falls away from the back when leaning back (lying down, it keeps to the frame). What moves it is that point's acceleration, felt backward: a ponytail bounces with the stride, swings
  // out when the head turns or the body stops or starts, and floats up in a jump (falling, nothing pulls it down) and
  // drops back on landing; with a little drag from the air it trails a touch when running. The acceleration is
  // smoothed over a few hundredths of a second and kept below maxAcc, because the head's bob comes in uneven steps,
  // one per simulation step, that the eye doesn't see on the head but a spring would. It never comes forward (into
  // the neck, or the back) more than fwd, nor swings more than maxA from where it would hang, nor (side) further to
  // either side. The bone is the frame's, at that point, turned by the smallest rotation from where the hair hangs on
  // the frame to where the tip is; the hair goes more and more with it toward the tip. B.TAIL (the ponytail) and
  // B.LONG are here for tuning: k the spring's stiffness, damp and air its damping (per second), hang how much it
  // hangs from an upright frame, maxA the widest swing (radians), side the furthest to either side (0 for no limit),
  // fwd how far forward of where it hangs it can come, felt and maxAcc the smoothing (seconds) and the cap (m/s/s) on
  // the acceleration it feels, vy how much of it up and down it feels (long hair lies against the back, and floats
  // less in a jump). Long hair lies still under a pack, a quiver or a bow or spear slung on the back, which
  // it would swing into, and lying down (where away from the back is into the ground).
  //   A scarf's end (B.SCARF) hangs down the front of the chest, so for it the body is behind (front): it can swing out
  // from the chest, but never further back into it than it lies on it. It hangs as it would from an upright chest
  // while the chest is anywhere near upright (up: between how upright the frame is, its up's height, it goes from
  // keeping to the frame to hanging), so bent over it hangs straight down away from the chest, and leaning back it
  // lies on it; lying down it keeps to the chest. Cloth, it is light: soft, with more drag from the air, so running
  // presses it to the chest, and it flies out when they stop, twist or turn.
  B.TAIL = { k: 110, damp: 6.5, air: 0.35, hang: 0.5, maxA: 1.15, side: 0, fwd: 0.05, felt: 0.04, maxAcc: 22, vy: 1 };
  B.LONG = { k: 80, damp: 7, air: 0.3, hang: 0.6, maxA: 0.6, side: 0.26, fwd: 0.01, felt: 0.05, maxAcc: 18, vy: 0.4 };
  B.SCARF = { k: 90, damp: 7, air: 0.9, hang: 1, maxA: 0.65, side: 0.4, fwd: 0, front: true, up: [0.15, 0.5], felt: 0.04, maxAcc: 15, vy: 0.6 };
  B.WEAR = [{ k: 52, damp: 5, air: 0.9, hang: 1, maxA: 1.25, side: 0.55, fwd: 0, felt: 0.03, maxAcc: 25, vy: 1, flut: 0.1, fq: 7 }, { k: 60, damp: 5.6, air: 0.9, hang: 1, maxA: 1.25, side: 0.55, fwd: 0, felt: 0.03, maxAcc: 25, vy: 1, flut: 0.1, fq: 8.3 }];
  B.KNOT = [{ k: 120, damp: 7, air: 0.6, hang: 1, maxA: 0.8, side: 0.5, fwd: 0, felt: 0.03, maxAcc: 25, vy: 1, flut: 0.07, fq: 9 }, { k: 135, damp: 7.5, air: 0.6, hang: 1, maxA: 0.8, side: 0.5, fwd: 0, felt: 0.03, maxAcc: 25, vy: 1, flut: 0.07, fq: 10.1 }];
  // a look's swinging hair: for each, where it hangs from in the bind pose (and from its frame's joint), which way it
  // hangs (y, z) and how long it is; then its state: the tip from where it hangs (u) and how fast that changes (uv),
  // that point's last place and velocity, the acceleration felt, and when it was last moved. (A ponytail's tie and
  // tip are in head units from the head's middle; long hair hangs from the nape to its ends on the back.)
  const TIE = [0, 0.047, -0.12], TIP = [0, -0.19, -0.158];
  function swingOf(L) {
    const S = HAIRS[L.hairStyle % HAIRS.length], s = L.head, H0 = BIND[HEAD][1] + HEAD_UP + (s - 1) * 0.118;
    const mk = (on, frame, at, to) => {
      if (!on) return null;
      const dy = to[1] - at[1], dz = to[2] - at[2], l = Math.hypot(dy, dz), F = BIND[frame];
      return { at, rl: [at[0] - F[0], at[1] - F[1], at[2] - F[2]], dy: dy / l, dz: dz / l, len: l, u: V(), uv: V(), r: V(), vr: V(), af: V(), p: V(), n: 0, f: -9 };
    };
    let sz = null;
    if (L.scarf) { setBuild(L); sz = scarfEndZ(L.girth); setBuild(null); }
    // (headwear's two ends hang from where they come out from under the knot, straight down the back of the head)
    const K = wearKnot(L), wr = (k, P) => { const r = K.ends.find(e => e.bone === k).root, at = [r[0] * s, H0 + r[1] * s, 0.004 + r[2] * s]; return Object.assign(mk(true, HEAD, at, [at[0], at[1] - K.len * s, at[2]]), { P }); };
    return { tail: mk(!!(S && S.tail), HEAD, [0, H0 + TIE[1] * s, 0.004 + TIE[2] * s], [0, H0 + TIP[1] * s, 0.004 + TIP[2] * s]),
      long: mk(!!(S && S.drape), CHEST, [0, H0 - 0.118 * s, 0.004 - 0.075 * s], [0, H0 - 0.308 * s, -0.122]),
      scarf: sz && mk(true, CHEST, [0.045, 1.46, sz[0] + 0.012], [0.062, 1.285, sz[1] + 0.012]),
      wear: K && K.swing ? [wr(0, L.wear === 1 ? B.WEAR[0] : B.KNOT[0]), wr(1, L.wear === 1 ? B.WEAR[1] : B.KNOT[1])] : null };
  }
  // the frame's length, and a count of frames, so a tail that wasn't drawn last frame starts again from rest
  let _dt = 1 / 60, _fn = 0;
  B.tick = function (dt) { _dt = clamp(dt || 1 / 60, 1 / 240, 1 / 20); _fn++; };
  const TR = V(), TD = V(), TG = V(), TT = V(), TA = V(), TV = V(), TP = V(), TX = V(), TF = V(), TQ = new THREE.Quaternion();
  function swingHair(S, H, bone, P, PK) {
    const e = H.elements, len = S.len, dt = _dt;
    TR.set(S.rl[0], S.rl[1], S.rl[2]).applyMatrix4(H);
    // which way it hangs on the head (the head's y and z axes are H's second and third columns) ...
    TD.set(e[4] * S.dy + e[8] * S.dz, e[5] * S.dy + e[9] * S.dz, e[6] * S.dy + e[10] * S.dz);
    // ... from an upright head facing the same way, and between the two by how upright the head is
    const fl = Math.hypot(e[8], e[10]) || 1, up = P.up ? smooth(P.up[0], P.up[1], e[5]) : smooth(0.45, 0.85, e[5]);
    TG.set(e[8] / fl * S.dz, S.dy, e[10] / fl * S.dz);
    TT.copy(TD).lerp(TG, P.hang * up).normalize();
    if (S.f !== _fn - 1 || TR.distanceToSquared(S.r) > 0.36) { S.u.copy(TT).multiplyScalar(len); S.uv.set(0, 0, 0); S.af.set(0, 0, 0); S.n = 0; S.r.copy(TR); }
    S.f = _fn;
    // the velocity where it hangs from, and the acceleration the hair feels (none until there are two velocities to compare)
    TV.subVectors(TR, S.r).multiplyScalar(1 / dt);
    if (S.n > 0) {
      TA.subVectors(TV, S.vr).multiplyScalar(1 / dt); TA.y *= P.vy;
      const l = TA.length();
      if (l > P.maxAcc) TA.multiplyScalar(P.maxAcc / l);
      S.af.lerp(TA, 1 - Math.exp(-dt / P.felt));
    }
    S.vr.copy(TV); S.n++;
    TP.copy(S.u);
    TA.copy(TT).multiplyScalar(len).sub(S.u).multiplyScalar(P.k).addScaledVector(S.uv, -P.damp).addScaledVector(TX.addVectors(S.uv, TV), -P.air).sub(S.af);
    S.uv.addScaledVector(TA, dt); S.u.addScaledVector(S.uv, dt);
    // its length; no more than maxA from where it would hang, nor side to either side; not forward of where it hangs
    TX.copy(S.u).normalize();
    const ca = TX.dot(TT), cm = Math.cos(P.maxA);
    if (ca < cm) { TA.copy(TX).addScaledVector(TT, -ca).normalize(); TX.copy(TT).multiplyScalar(cm).addScaledVector(TA, Math.sin(P.maxA)); }
    const sx = TX.x * e[0] + TX.y * e[1] + TX.z * e[2];
    if (P.side && Math.abs(sx) > P.side) { const k = sx - Math.sign(sx) * P.side; TX.x -= e[0] * k; TX.y -= e[1] * k; TX.z -= e[2] * k; TX.normalize(); }
    // (for a scarf's end, on the front of the chest, what it mustn't come into is behind it: front)
    const sg = P.front ? -1 : 1, fz = sg * (TX.x * e[8] + TX.y * e[9] + TX.z * e[10]), zm = sg * S.dz + P.fwd;
    if (fz > zm) { const k = sg * (fz - zm); TX.x -= e[8] * k; TX.y -= e[9] * k; TX.z -= e[10] * k; TX.normalize(); }
    // with a pack on, it lies on the pack's lid rather than going into it: the lid as rig.js draws it, on the chest's
    // frame (PK; its axes are the chest's left, up and forward), its middle 0.205 behind the chest's joint and 0.16
    // above it, 0.142 across, 0.075 high and 0.095 deep. A tip under the top of the lid goes up onto it.
    if (PK) {
      const k = PK.elements;
      TA.copy(TR).addScaledVector(TX, len); TA.x -= k[12]; TA.y -= k[13]; TA.z -= k[14];
      const lx = (TA.x * k[0] + TA.y * k[1] + TA.z * k[2]) / 0.142, ly = TA.x * k[4] + TA.y * k[5] + TA.z * k[6] - 0.16, lz = (TA.x * k[8] + TA.y * k[9] + TA.z * k[10] + 0.205) / 0.095, r2 = lx * lx + lz * lz;
      if (r2 < 1) { const top = 0.075 * Math.sqrt(1 - r2) + 0.012; if (ly < top) { TX.multiplyScalar(len); TX.x += k[4] * (top - ly); TX.y += k[5] * (top - ly); TX.z += k[6] * (top - ly); TX.normalize(); } }
    }
    S.u.copy(TX).multiplyScalar(len);
    S.uv.subVectors(S.u, TP).multiplyScalar(1 / dt);
    S.r.copy(TR); S.p.addVectors(TR, S.u);
    // a light end flutters in the air going past it (flut, how far at 6 m/s, none standing still; fq how often, faster the
    // faster it goes): a quick wobble across and up and down, drawn only (where it swings to is as above)
    if (P.flut) {
      const sp = Math.min(8, Math.hypot(TV.x, TV.z)), fa = P.flut * smooth(0.8, 6, sp);
      S.ph = (S.ph || 0) + dt * 6.283 * P.fq * (0.6 + 0.08 * sp);
      if (fa > 0.002) {
        TA.set(e[0], e[1], e[2]); TA.addScaledVector(TX, -TA.dot(TX)).normalize(); TF.crossVectors(TX, TA);
        TX.addScaledVector(TA, fa * Math.sin(S.ph)).addScaledVector(TF, 0.6 * fa * Math.sin(1.7 * S.ph + 1.3)).normalize();
      }
    }
    // the bone: the head's axes, turned from where the tail hangs on the head to where it is, at the tie
    TQ.setFromUnitVectors(TD.normalize(), TX);
    X.set(e[0], e[1], e[2]).applyQuaternion(TQ); Y.set(e[4], e[5], e[6]).applyQuaternion(TQ); Z.set(e[8], e[9], e[10]).applyQuaternion(TQ);
    bone.matrixWorld.makeBasis(X, Y, Z).setPosition(TR);
  }
  // ---- the tunic's skirt swings: its hem, 17 cm below the hips' joint, is a weight on a short pendulum there, pushed
  // about by the acceleration the hips feel (side to side with each stride, back when setting off, forward when
  // stopping, out when turning) and held back by the air going past (about 6 cm back at a run). How far it has swung,
  // across the hips in their own frame, goes to the vertex shader (uHem, HEM_GLSL), which moves the side of the skirt
  // facing that way out with it and leaves the side facing away against the legs, more toward the hem (the border
  // moves as one) and with the hem rising a little as it swings out. Kept still lying down or swimming.
  B.HEM = { k: 130, damp: 6, air: 1.2, felt: 0.05, maxAcc: 22, max: 0.08, vy: 0.5 };
  const HEM_GLSL = ['if (abs(cloth.w - 2.0) < 0.3 && dot(uHem.xz, uHem.xz) > 1e-8) {',
    '  float hk = smoothstep(0.99, 0.84, position.y), hl = length(uHem.xz);',
    '  vec2 hd = uHem.xz / hl, hn = normalize(position.xz + vec2(1e-5, 0.0));',
    '  float hw = hk * smoothstep(-0.5, 0.9, dot(hn, hd));',
    '  transformed.xz += uHem.xz * hw;',
    '  transformed.y += hw * hl * hl * 2.6;',
    '}'].join('\n');
  // ---- the skirt kept outside the thighs. It follows each thigh only part of the way (wHem, least near the belt), so a
  // thigh swung well forward (a long stride, a crouch) would come out through it below the belt. After skinning, each
  // corner of the skirt, and of the pouch on it, is taken into each thigh's own frame, where the trouser leg below the
  // hip joint is still the tapered tube it was built as (its sections' widths, depths and how far forward, times the
  // leg's girth, uLeg.x, and the slight build's fuller tops, uLeg.y); a corner inside it, or less than 7 mm out, is
  // moved straight out across the thigh to that, and its normal turned toward the thigh's there, so the cloth lies over
  // the thigh. Narrower just below the joint, where the trousers are still partly on the hips.
  const THIGH_GLSL = [
    'uniform vec2 uLeg;',
    'float thighOut(inout vec3 p, inout vec3 nw, float bi, float sg) {',
    '  mat4 B = getBoneMatrix(bi);',
    '  mat3 R = mat3(B);',
    '  vec3 q = transpose(R) * (p - B[3].xyz);',
    '  float t = 0.89 - q.y;',
    '  if (t < 0.0 || t > 0.45) return 0.0;',
    '  vec3 s = t < 0.1 ? mix(vec3(0.088, 0.1, 0.0), vec3(0.088, 0.097, 0.004), t / 0.1) : t < 0.25 ? mix(vec3(0.088, 0.097, 0.004), vec3(0.079, 0.087, 0.008), (t - 0.1) / 0.15) : mix(vec3(0.079, 0.087, 0.008), vec3(0.063, 0.067, 0.004), min(1.0, (t - 0.25) / 0.13));',
    '  float tk = 1.0 + uLeg.y * (1.0 - smoothstep(0.04, 0.42, t));',
    '  vec2 r = vec2(s.x * tk, s.y * (1.0 + 0.5 * (tk - 1.0))) * uLeg.x * mix(0.7, 1.0, smoothstep(0.0, 0.08, t)) + 0.007;',
    '  vec2 c = vec2(sg * 0.095, s.z), d = q.xz - c;',
    '  float e = length(d / r);',
    '  if (e >= 1.0) return 0.0;',
    '  if (e < 0.001) { d = vec2(sg * 0.001, 0.0); e = length(d / r); }',
    '  vec2 o = d / e - d;',
    '  p += R * vec3(o.x, 0.0, o.y);',
    '  nw += R * vec3(d.x / (r.x * r.x), 0.0, d.y / (r.y * r.y));',
    '  return 1.0 - e;',
    '}',
    // (the tops of the trouser legs, from just above the hip joints to just below them, stay with the hips: the skirt is
    // kept outside them too, on the hips' frame)
    'float legTop(inout vec3 p, inout vec3 nw, float sg) {',
    '  mat4 B = getBoneMatrix(0.0);',
    '  mat3 R = mat3(B);',
    '  vec3 q = transpose(R) * (p - B[3].xyz);',
    '  float t = 0.89 - q.y;',
    '  if (t < -0.07 || t > 0.04) return 0.0;',
    '  vec2 r = mix(vec2(0.07, 0.085), vec2(0.088, 0.1), clamp((t + 0.07) / 0.07, 0.0, 1.0)) * vec2(1.0 + uLeg.y, 1.0 + 0.5 * uLeg.y) * uLeg.x * (1.0 - 0.3 * smoothstep(0.0, 0.04, t)) + 0.005;',
    '  vec2 d = q.xz - vec2(sg * 0.095, 0.0);',
    '  float e = length(d / r);',
    '  if (e >= 1.0) return 0.0;',
    '  if (e < 0.001) { d = vec2(sg * 0.001, 0.0); e = length(d / r); }',
    '  vec2 o = d / e - d;',
    '  p += R * vec3(o.x, 0.0, o.y);',
    '  nw += R * vec3(d.x / (r.x * r.x), 0.0, d.y / (r.y * r.y));',
    '  return 1.0 - e;',
    '}',
    // (and the skirt kept round the hips, on their frame: its upper part never in closer to them than it was made, since
    // following the thighs a little its front would go in under the belt as a thigh came up; and all of it at least 4 mm
    // outside the hips and the seat of the trousers, the torso's sections from 0.8 to 1.0, uHipT, as wide and deep as
    // this contender's: the back of the skirt, drawn forward as the other thigh swings up, would go into the seat. Taken
    // as wide as they get within 3 cm above or below the corner, below 0.9, since the skirt is straight from one ring to
    // the next, 6 cm apart there, and the seat is widest between them, at 0.86)
    'uniform vec3 uHipT[4];',
    'vec3 hipS(float y) { y = clamp(y, 0.8, 1.0); return y < 0.86 ? mix(uHipT[0], uHipT[1], (y - 0.8) / 0.06) : y < 0.93 ? mix(uHipT[1], uHipT[2], (y - 0.86) / 0.07) : mix(uHipT[2], uHipT[3], (y - 0.93) / 0.07); }',
    'void hipsOut(inout vec3 p) {',
    '  float yb = position.y;',
    '  mat4 B = getBoneMatrix(0.0);',
    '  mat3 R = mat3(B);',
    '  vec3 q = transpose(R) * (p - B[3].xyz);',
    '  if (yb > 0.86) {',
    '    float r = length(q.xz), rm = length(position.xz) - (0.004 + (1.0 - min(yb, 1.0)) * 0.17) + 0.003 - 0.03 * (1.0 - smoothstep(0.86, 0.9, yb));',
    '    if (r < rm && r > 0.0001) { vec2 o = q.xz * (rm / r - 1.0); q.xz += o; p += R * vec3(o.x, 0.0, o.y); }',
    '  }',
    '  if (q.y < 0.77 || q.y > 1.0) return;',
    '  float h = 0.03 * (1.0 - smoothstep(0.9, 0.93, q.y));',
    '  vec3 s = max(hipS(q.y - h), hipS(q.y + h));',
    '  if (abs(q.y - 0.86) < h) s = max(s, uHipT[1]);',
    '  if (abs(q.y - 0.93) < h) s = max(s, uHipT[2]);',
    '  s.z = hipS(q.y).z;',
    '  vec2 d = vec2(q.x, q.z - s.z);',
    '  float l = length(d);',
    '  if (l < 0.0001) return;',
    '  float ls = l / pow(pow(abs(d.x) / s.x, 2.5) + pow(abs(d.y) / s.y, 2.5), 0.4) + 0.004;',
    '  if (l >= ls) return;',
    '  vec2 o = d * (ls / l - 1.0);',
    '  p += R * vec3(o.x, 0.0, o.y);',
    '}'].join('\n');
  const THIGH_MAIN = ['#ifdef USE_SKINNING',
    'if (abs(cloth.w - 2.0) < 0.05 || abs(cloth.w - 14.0) < 0.3) {',
    '  vec3 tn = vec3(0.0);',
    '  float tp = thighOut(transformed, tn, 9.0, -1.0) + thighOut(transformed, tn, 12.0, 1.0) + legTop(transformed, tn, -1.0) + legTop(transformed, tn, 1.0);',
    '  if (abs(cloth.w - 2.0) < 0.05) hipsOut(transformed);',
    '#ifndef FLAT_SHADED',
    '  if (tp > 0.0) vNormal = normalize(mix(vNormal, normalMatrix * normalize(tn), min(1.0, tp * 5.0) * 0.6));',
    '#endif',
    '}',
    '#endif'].join('\n');
  const HM = V(), HV = V(), HA = V(), HU = V(), HY = V();
  function swingHem(body, H, still) {
    const S = body.hem || (body.hem = { u: V(), uv: V(), r: V(), vr: V(), af: V(), n: 0, f: -9 }), P = B.HEM, dt = _dt, h = body.mat.userData.hem.value, e = H.elements;
    HY.set(e[4], e[5], e[6]);
    HM.set(e[12], e[13], e[14]).addScaledVector(HY, -0.17);
    if (still) { h.set(0, 0, 0, 0); S.f = -9; return; }
    if (S.f !== _fn - 1 || HM.distanceToSquared(S.r) > 0.36) { S.u.set(0, 0, 0); S.uv.set(0, 0, 0); S.af.set(0, 0, 0); S.n = 0; S.r.copy(HM); }
    S.f = _fn;
    // the hem's hanging point's velocity, and the acceleration it feels (none until there are two velocities)
    HV.subVectors(HM, S.r).multiplyScalar(1 / dt);
    if (S.n > 0) {
      HA.subVectors(HV, S.vr).multiplyScalar(1 / dt); HA.y *= P.vy;
      const l = HA.length();
      if (l > P.maxAcc) HA.multiplyScalar(P.maxAcc / l);
      S.af.lerp(HA, 1 - Math.exp(-dt / P.felt));
    }
    S.vr.copy(HV); S.n++;
    // pulled back to hanging straight, damped, slowed by the air against its own velocity, pushed by what it feels
    HA.copy(S.u).multiplyScalar(-P.k).addScaledVector(S.uv, -P.damp).addScaledVector(HU.addVectors(S.uv, HV), -P.air).sub(S.af);
    S.uv.addScaledVector(HA, dt); S.u.addScaledVector(S.uv, dt);
    // across the hips only, and no further than max
    S.u.addScaledVector(HY, -S.u.dot(HY));
    const l = S.u.length();
    if (l > P.max) { S.u.multiplyScalar(P.max / l); S.uv.addScaledVector(S.u, -S.uv.dot(S.u) / (P.max * P.max)); }
    S.r.copy(HM);
    h.set(S.u.x * e[0] + S.u.y * e[1] + S.u.z * e[2], 0, S.u.x * e[8] + S.u.y * e[9] + S.u.z * e[10], 0);
  }
  // hair kept still on its frame (and started again from rest when it next swings)
  function stillHair(S, H, bone) {
    const e = H.elements;
    TR.set(S.rl[0], S.rl[1], S.rl[2]).applyMatrix4(H);
    X.set(e[0], e[1], e[2]); Y.set(e[4], e[5], e[6]); Z.set(e[8], e[9], e[10]);
    bone.matrixWorld.makeBasis(X, Y, Z).setPosition(TR);
    S.f = -9;
  }
  // c: the character (its joints J and frames fr come from Rig.solve); off: how far to shift the whole body (for
  // drawing in between simulation steps)
  B.pose = function (body, c, off) {
    const J = c.J, f = c.fr, bn = body.bones;
    const mi = body.hi && body.hi.morphTargetInfluences;
    if (mi) { mi[0] = Math.max(c.blinkK || 0, 0.3 * (c.winceK || 0)); if (mi.length >= NM) { mi[1] = c.mouthK || 0; mi[2] = c.winceK || 0; } }
    if (body.mat.userData.life) { body.mat.userData.life.tick(performance.now() / 1000, 0); body.mat.userData.real.uFace.value.x = 0.2; }      // (where the eyes look: ../peoplekit/people.js; the lids are the game's own)
    if (body.mat.userData.real) body.mat.userData.real.uBlink.value = Math.max(c.blinkK || 0, 0.3 * (c.winceK || 0));
    o.copy(off);
    L0.copy(f.pR).negate(); L1.copy(f.cr).negate(); L2.copy(f.hr).negate();      // (the pelvis turns on its own: f.pR, f.pF)
    set(bn[HIPS], L0, f.Ub, f.pF, J.hips);
    set(bn[CHEST], L1, f.cu, f.cf, J.chest);
    set(bn[HEAD], L2, f.hu, f.hf, J.head);
    if (body.tail) swingHair(body.tail, bn[HEAD].matrixWorld, bn[TAILB], B.TAIL, c.hasPack ? bn[CHEST].matrixWorld : null);
    if (body.long) { if (c.hasPack || c.arrowsN > 0 || (c.swapMask & 24) || c.lieK > 0.2) stillHair(body.long, bn[CHEST].matrixWorld, bn[LONGB]); else swingHair(body.long, bn[CHEST].matrixWorld, bn[LONGB], B.LONG, null); }
    if (body.scarf) { if (c.lieK > 0.85) stillHair(body.scarf, bn[CHEST].matrixWorld, bn[SCARFB]); else swingHair(body.scarf, bn[CHEST].matrixWorld, bn[SCARFB], B.SCARF, null); }
    swingHem(body, bn[HIPS].matrixWorld, c.lieK > 0.2 || c.swimK > 0.4);
    if (body.wear) for (let k = 0; k < 2; k++) { const S = body.wear[k]; if (c.lieK > 0.2) stillHair(S, bn[HEAD].matrixWorld, bn[WEARB + k]); else swingHair(S, bn[HEAD].matrixWorld, bn[WEARB + k], S.P, c.hasPack ? bn[CHEST].matrixWorld : null); }
    chain(bn[UPR], bn[FOR], bn[HAR], J.shR, J.elR, J.haR, L1, f.cu, f.cf, f.cr);
    chain(bn[UPL], bn[FOL], bn[HAL], J.shL, J.elL, J.haL, L1, f.cu, f.cf, L1);
    half(bn[DLR], J.shR, J.elR, L1, f.cu, f.cf, f.cr); half(bn[DLL], J.shL, J.elL, L1, f.cu, f.cf, L1);
    grip(bn[HAR], J.elR, J.haR, -1, c); grip(bn[HAL], J.elL, J.haL, 1, c);
    if (c.eatRK > 0.01) palmTo(bn[HAR], J.elR, J.haR, eatAt(c, J, f, -1), c.eatRK);
    if (c.eatLK > 0.01) palmTo(bn[HAL], J.elL, J.haL, eatAt(c, J, f, 1), c.eatLK);
    // a hand held to a hurt side (rig.js's clutchK) turns its palm in to the body, across and a little back from it
    if (c.clutchK > 0.01) { const L = c.clutchL, ha = L ? J.haL : J.haR; palmTo(bn[L ? HAL : HAR], L ? J.elL : J.elR, ha, MT.copy(ha).addScaledVector(f.cr, L ? 0.2 : -0.2).addScaledVector(f.cf, -0.1), c.clutchK); }
    // a hand resting on the knee (rig.js's windK, catching their breath) turns its palm down onto the thigh
    if (c.kneeP > 0.01 || c.kneeS > 0.01) {
      const kR = c.mir ? c.kneeS : c.kneeP, kL = c.mir ? c.kneeP : c.kneeS;
      if (kR > 0.01) palmTo(bn[HAR], J.elR, J.haR, MT.copy(J.knR).lerp(J.hjR, 0.3), kR);
      if (kL > 0.01) palmTo(bn[HAL], J.elL, J.haL, MT.copy(J.knL).lerp(J.hjL, 0.3), kL);
    }
    if (c.climbK > 0.3 && c.cl && c.cl.tree) { const k = smooth(0.3, 0.7, c.climbK); onBark(bn[HAR], J.elR, J.haR, c.cl.tree, k); onBark(bn[HAL], J.elL, J.haL, c.cl.tree, k); }
    if (body.hi && body.hi.visible) { fingers(body, HAR, -1, c.handR || B.HAND.relax); fingers(body, HAL, 1, c.handL || B.HAND.relax); }
    bd.copy(f.Ub).negate();
    const tip = 0.65 - 0.45 * (c.climbK || 0), pt = c.footPt || 0;
    chain(bn[THR], bn[SHR], null, J.hjR, J.knR, J.ftR, L0, f.Ub, f.pF, bd);
    foot(bn[FTR], J.knR, J.ftR, f.fR, f.Ub, -1, tip, pt);
    chain(bn[THL], bn[SHL], null, J.hjL, J.knL, J.ftL, L0, f.Ub, f.pF, bd);
    foot(bn[FTL], J.knL, J.ftL, f.fL, f.Ub, 1, tip, pt);
    body.mat.userData.bend.value.set(bent(J.shR, J.elR, J.haR), bent(J.shL, J.elL, J.haL), bent(J.hjR, J.knR, J.ftR), bent(J.hjL, J.knL, J.ftL));
  };
  // how far a joint is bent (0 straight, 1 a right angle), for the creases in the cloth
  const BA = V(), BB = V();
  function bent(a, m, c) { BA.subVectors(m, a); BB.subVectors(c, m); const l = BA.length() * BB.length(); return l > 1e-8 ? clamp(1 - BA.dot(BB) / l, 0, 2) : 0; }

  // ------------------------------------------------------------------ who looks like what
  const SKINS = [0xf1cdaa, 0xe2ae86, 0xcb9064, 0xad774f, 0x8a5a3c, 0x6e4731, 0xecc09a, 0xd9a273], HAIRC = [0x2c2018, 0x3f2c1c, 0x6b4526, 0x9b6a35, 0xc79a52, 0x211c19, 0x7a2f1c, 0xb9b3a8, 0x4a3628, 0x2e2925],
    EYES = [0x5a3d24, 0x6b4a28, 0x3f73a0, 0x4f8a5c, 0x6f7885, 0x3a2a1c, 0x86692e], PANTSC = [0x3d3b37, 0x4d4334, 0x313c47, 0x594b3a, 0x34382d, 0x2b2a2c], BOOTSC = [0x2c221b, 0x3e2e21, 0x231f1d, 0x4b3625],
    BELTS = [0x4c3524, 0x35271c, 0x5d422a], SHIRTS = [0xd9cdb1, 0xbab19d, 0x908b7d, 0xcfc4a4, 0xa39a86], VESTS = [0x5b4733, 0x4a3929, 0x6b5339, 0x3f3b37, 0x52463a], SCARVES = [0x8d3b32, 0xb08a3c, 0x55606b, 0x3c6a62, 0x7a5a84, 0xc9bfa6],
    WEARC = [0x8a3a30, 0x2f4058, 0x5b6b3a, 0xb08a3c, 0x4a4643, 0xc9bfa6, 0x7a2f3f, 0x3c6a62];
  // the contender's own colour, taken down a notch so cloth looks like cloth and not paint
  function cloth(hex) {
    let r = (hex >> 16 & 255), g = (hex >> 8 & 255), b = (hex & 255);
    const l = 0.3 * r + 0.59 * g + 0.11 * b, k = 0.26;
    r = (r + (l - r) * k) * 0.86; g = (g + (l - g) * k) * 0.86; b = (b + (l - b) * k) * 0.86;
    return col((Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(b));
  }
  // the face given head shape i (HEADS): the shape's numbers, keeping a little of the face's own jaw, chin, cheekbones
  // and nose (and its own width, wj), so two people with the same shape still look like two people
  function headShape(F, i, wj) {
    const P = HEADS[i], j = 0.35;
    F.jaw = P.jaw + j * (F.jaw - 0.3); F.chin = P.chin + j * (F.chin - 0.009); F.cheek = Math.max(0, P.cheek + j * (F.cheek - 0.004)); F.nose = P.nose + j * (F.nose - 1.02);
    F.wide = P.wide * (1 + 0.03 * (wj - 0.5)); F.jawP = P.jawP; F.sq = P.sq; F.sqN = P.sqN; F.chinY = P.chinY; F.crown = P.crown; F.chinW = P.chinW;
    F.full = P.full; F.ridge = P.ridge; F.sock = P.sock; F.shape = i;
  }
  // A look drawn from a seed (a bot's comes from its id), with any of the head shape, the hair, its colour, the skin,
  // the eyes, the beard, face marks and the clothes picked by hand instead (the player's own, from the menu's Your
  // look): pick = { s: seed, y, f, h, c, k, e, b, m, o, w }, -1 for "as the seed has it". The seed's numbers are drawn in
  // the same order either way, so a bot looks as it always has (the head shape's come after everything that was drawn
  // before there were any, the face marks' after that, and headwear's last of all: some bots wear it now, but nothing
  // else about them has changed).
  B.CHOICES = { y: 2, f: HEADS.length, h: HAIRS.length, c: HAIRC.length, k: SKINS.length, e: EYES.length, b: 4, m: 4, o: 3, w: WEARS.length, n: 3 };
  // the styles of hair the slight build trades a short one for (cropped, crest, swept back, bald), when the seed has one
  const LONGER = [1, 1, 5, 6, 6, 2, 4];
  const remap = (v, a0, a1, b0, b1) => b0 + (v - a0) / (a1 - a0) * (b1 - b0);
  B.look = function (colorHex, seed, pick) {
    const r = HK.rng((seed | 0) * 7 + 13);
    const hairStyle = r() < 0.06 ? 9 : r.int(0, 8), bt = r();
    const beardFor = hs => hs === 1 || hs === 5 ? 0 : hs === 9 ? (bt < 0.6 ? 2 : 1) : bt < 0.16 ? 1 : bt < 0.3 ? 2 : bt < 0.38 ? 3 : 0;
    const beard = beardFor(hairStyle);
    const outfit = r.pick([0, 0, 0, 1, 1, 2]), scarf = r() < 0.28;
    let ki, ci, ei;
    const L = { tunic: cloth(colorHex), skin: col(SKINS[ki = Math.floor(r() * SKINS.length)]), hair: col(HAIRC[ci = Math.floor(r() * HAIRC.length)]), iris: col(EYES[ei = Math.floor(r() * EYES.length)]), pants: col(r.pick(PANTSC)), boots: col(r.pick(BOOTSC)), belt: col(r.pick(BELTS)),
      shirt: col(r.pick(SHIRTS)), vest: col(r.pick(VESTS)), scarfC: col(r.pick(SCARVES)),
      hairStyle, beard, outfit, sleeve: r() < 0.5 ? 1 : 0, vneck: outfit !== 1 && r() < 0.6, wraps: r() < 0.35, strap: r() < 0.45, scarf, hood: !scarf && hairStyle !== 1 && r() < 0.3, guard: r() < 0.3, pouch: r() < 0.55,
      girth: r.range(0.95, 1.07), arm: r.range(0.94, 1.1), leg: r.range(0.96, 1.08), neck: r.range(0.96, 1.08), hand: r.range(1.06, 1.14), head: r.range(1.05, 1.1),
      face: { jaw: r.range(0.22, 0.38), chin: r.range(0.006, 0.012), cheek: r.range(0.002, 0.006), eye: r.range(1.0, 1.16), gap: r.range(0.96, 1.05), tilt: r.range(-0.02, 0.14), nose: r.range(0.88, 1.16),
        mouth: r.range(0.9, 1.1), lip: r.range(0.8, 1.25), smile: r.range(-0.5, 0.9), brow: r.range(-0.001, 0.009), browT: r.range(0.85, 1.25), lash: r.range(0.6, 1.5) },
      seed: r() * 10 };
    const fs = r.int(0, HEADS.length - 1), wj = r();
    // the build (L.body: 0 broad, 1 slight), drawn after everything else so a broad build looks as it always has. The
    // slight one has no beard, longer hair more often, slimmer arms and neck, smaller hands and a slightly smaller head
    const yd = r() < 0.5 ? 1 : 0, hl = r();
    // face marks (none, freckles, a scar, paint): most have none
    const md = r(), marks = md < 0.12 ? 1 : md < 0.18 ? 2 : md < 0.25 ? 3 : 0;
    L.marks = marks;
    // headwear (WEARS) and its colour, drawn after everything else too: most go bareheaded
    const wd = r();
    L.wear = wd < 0.1 ? 1 : wd < 0.17 ? 2 : wd < 0.26 ? 3 : 0; L.wearC = col(WEARC[Math.floor(r() * WEARC.length)]);
    const n = (v, k) => v >= 0 && v < B.CHOICES[k] ? v | 0 : -1, y = pick ? n(pick.y, 'y') : -1;
    L.body = y >= 0 ? y : yd;
    const beardOf = hs => L.body === 1 ? 0 : beardFor(hs);
    if (L.body === 1) {
      if (hairStyle === 3 || hairStyle >= 7) L.hairStyle = LONGER[Math.floor(hl * LONGER.length)];
      L.beard = 0; if (L.hairStyle === 1) L.hood = false;
      L.girth = remap(L.girth, 0.95, 1.07, 0.95, 1.03); L.arm = remap(L.arm, 0.94, 1.1, 0.82, 0.88); L.leg = remap(L.leg, 0.96, 1.08, 0.95, 1.02);
      L.neck = remap(L.neck, 0.96, 1.08, 0.84, 0.9); L.hand = remap(L.hand, 1.06, 1.14, 0.96, 1.02); L.head = remap(L.head, 1.05, 1.1, 1.03, 1.07);
    }
    let fi = fs;
    const neckOf = () => L.scarf ? 1 : L.hood ? 2 : 0;      // (round the neck: nothing, a scarf, a hood)
    L.idx = { y: L.body, f: fs, h: L.hairStyle, c: ci, k: ki, e: ei, b: L.beard, m: marks, o: outfit, w: L.wear, n: neckOf() };          // (which of each the menu shows)
    if (pick) {
      const f = n(pick.f, 'f'), h = n(pick.h, 'h'), c = n(pick.c, 'c'), k = n(pick.k, 'k'), b = n(pick.b, 'b'), o = n(pick.o, 'o'), e = n(pick.e, 'e'), m = n(pick.m, 'm'), w = n(pick.w, 'w'), nk = n(pick.n, 'n');
      if (f >= 0) fi = f;
      if (h >= 0) { L.hairStyle = h; L.beard = beardOf(h); if (h === 1) L.hood = false; }
      if (b >= 0) L.beard = b;
      if (c >= 0) L.hair = col(HAIRC[c]);
      if (k >= 0) L.skin = col(SKINS[k]);
      if (o >= 0) { L.outfit = o; if (o === 1) L.vneck = false; }
      if (e >= 0) L.iris = col(EYES[e]);
      if (m >= 0) L.marks = m;
      if (w >= 0) L.wear = w;
      // (a hood picked goes with long hair too, which lies over it; drawn from the seed, long hair never has one)
      if (nk >= 0) { L.scarf = nk === 1; L.hood = nk === 2; }
      L.idx = { y: L.body, f: fi, h: L.hairStyle, c: c >= 0 ? c : ci, k: k >= 0 ? k : ki, e: e >= 0 ? e : ei, b: L.beard, m: L.marks, o: L.outfit, w: L.wear, n: neckOf() };
    }
    headShape(L.face, fi, wj);
    if (HK.Real.on) L.head *= 0.945;          // (a real head is smaller against its body than the built one)
    // the slight build's face, whichever head shape: a narrower, softer jaw and a smaller chin, less brow ridge and
    // shallower eye sockets, a smaller nose, fuller cheekbones and lips, finer brows with a gentle arch and less of a scowl, longer lashes
    if (L.body === 1) {
      const F = L.face;
      F.wide *= 0.95; F.jaw += 0.1 * (1 - F.jaw); F.sq *= 0.3; F.ridge *= 0.25; F.chin *= 0.65; F.chinW *= 0.75; F.cheek += 0.002; F.nose *= 0.86; F.sock *= 0.8;
      F.lip *= 1.35; F.mouth *= 0.94; F.eye *= 1.08; F.browT *= 0.62; F.brow *= 0.4; F.arch = 1.3; F.lash = Math.max(1, F.lash) * 1.6;
    }
    return L;
  };
  // what the menu shows for each choice: the colours as they are, the rest by name
  // a bot of one of the four kinds (match.js: KINDS) wears a sign of it, never a person: leaves on a lurker's shoulders, red
  // paint across a hunter's face and round the arms, a pale crate strap across a keeper, pale mud up a wader's legs. Part of the same mesh as the
  // body, near and far, so it costs nothing to draw. (Paint of another colour under a hunter's stripe would blur it.)
  B.sign = function (L, kind) { L.sign = kind; if (kind === 'hunter') { L.marks = 0; if (L.idx) L.idx.m = 0; } if (kind === 'lurker') L.guard = false; };
  B.swatch = (k, i) => k === 'c' ? HAIRC[i] : k === 'k' ? SKINS[i] : k === 'e' ? EYES[i] : null;
})();
