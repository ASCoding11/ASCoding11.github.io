/* Curb Club: photo-real heads from the people kit on the crew's own bodies. The body, clothes, hats and glasses stay body.js's; the face,
   hair and neck are a head of ../peoplekit, fitted to the skull body.js sculpts (so its hats sit on it) and skinned to the same skeleton.
   Until a head has arrived (or if it cannot) the skater is drawn with the sculpted one. Looks only. */
(() => {
  'use strict';
  const T = window.THREE, BASE = '../peoplekit/', KIT = BASE + 'people.js';
  // whose face each of the crew wears. own: the hair stays the game's (body.js builds it); brows: the multiplier on the photograph's brows and lashes
  const WEARS = { dex: { head: 'waves', own: true, hair: '#60402c', eyes: true, brows: [1, 0.85, 0.75], face: [0.76, 0.66, 0.57], tight: true }, tula: { head: 'bunf', own: true, hair: '#2b1a18', paint: ['#1c110e', '#8a302e'], open: 0.038, face: [0.84, 0.76, 0.7] }, bo: { head: 'h_curly', crop: true }, sol: { head: 'goatee', own: true, hair: '#231712', face: [0.9, 0.88, 0.87], nape: [0.64, 0.55, 0.48] }, mori: { head: 'short', own: true, hair: '#17120f', face: [0.94, 0.92, 0.9] } };
  const H = window.CurbHeads = { wears: WEARS };
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, lerp = (a, b, t) => a + (b - a) * t;
  let kit = null; const script = () => kit || (kit = window.RealPeople ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = KIT; s.onload = ok; s.onerror = () => { kit = null; s.remove(); no(new Error('no people kit')); }; document.head.appendChild(s); }));
  // fetches the heads of these crew ids; resolves when they can be worn
  H.load = (ids, small) => script().then(() => window.RealPeople.load({ bodies: [], heads: ids.map((id) => WEARS[id] && WEARS[id].head).filter(Boolean), small: small ? 'heads' : false }));
  // the head this skater can wear right now, or nothing
  H.for = (id) => { const w = WEARS[id]; return w && window.RealPeople && window.RealPeople.head[w.head] ? w.head : null; };

  // How the head's own skull measures (metres, from the eyes): what it takes to put it where body.js's skull is, so the hats fit
  const measures = {};
  function measure(hk, h) {
    if (measures[hk]) return measures[hk];
    const P = h.geo.Head.attributes.position, e = h.info.ball[0]; let top = 0, wide = 0, front = -9, back = 9;
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i) - e[1], z = P.getZ(i); if (y < -0.01) continue; top = Math.max(top, y); if (y > 0.035 && y < 0.06) { wide = Math.max(wide, Math.abs(x)); front = Math.max(front, z); } if (y > 0.005 && y < 0.035) back = Math.min(back, z); }
    // body.js, in its millimetres: half as wide as 76 above the ears, forehead at 88, back of the head at -102, crown 118 above the eyes
    return (measures[hk] = { eye: e[1], back, x: clamp(76 / (wide * 1000), 0.9, 1.12), y: clamp(118 / (top * 1000), 0.9, 1.12), z: clamp(190 / ((front - back) * 1000), 0.9, 1.12), raw: { top, wide, front, back } });
  }

  // one geometry: the head, its hair, the fuzz shells and the neck run down inside the collar
  function shape(hk, h, m, BONES, own, open, crop, tight) {
    const kitB = window.RealPeople.build, F = measure(hk, h), J = m.J, Hm = m.H, mk = 0.133 * J.headK / 232 * Hm, eyeY = J.head * Hm;
    const hairGeo = own || crop ? null : h.geo.Hair, parts = [[h.geo.Head, 100], [hairGeo, 200]].filter((p) => p[0]), count = parts.reduce((s, p) => s + p[0].attributes.position.count, 0), hn = h.geo.Head.attributes.position.count;
    let P = [], N = [], U = [], M = [], K = [], SI = [], SW = [], Mv = h.geo.Head.attributes._move0 ? [[], [], [], []] : null;
    for (const [g, part] of parts) { const A = g.attributes; for (let i = 0; i < A.position.count; i++) {
      const up = open && part === 100 && A._move0 ? open : 0;   /* open: the lids held a little apart, against the blink */ P.push(A.position.getX(i) - (up ? up * A._move0.getX(i) : 0), A.position.getY(i) - (up ? up * A._move0.getY(i) : 0), A.position.getZ(i) - (up ? up * A._move0.getZ(i) : 0)); N.push(A.normal.getX(i), A.normal.getY(i), A.normal.getZ(i)); U.push(A.uv.getX(i), A.uv.getY(i)); K.push(part, 0, 0, 0);
      for (let q = 0; q < 4; q++) { M.push(A._mat.getComponent(i, q) * 255 + 0.5 | 0); SI.push(A.skinIndex.getComponent(i, q)); SW.push(A.skinWeight.getComponent(i, q)); }
      if (Mv) for (let k = 0; k < 4; k++) for (let q = 0; q < 4; q++) Mv[k].push(part === 100 ? A['_move' + k].getComponent(i, q) : 0);
    } }
    const copy = (i) => { const w = P.length / 3; for (const [a, c] of [[P, 3], [N, 3], [U, 2], [M, 4], [K, 4], [SI, 4], [SW, 4]]) for (let q = 0; q < c; q++) a.push(a[i * c + q]); if (Mv) for (const a of Mv) for (let q = 0; q < 4; q++) a.push(a[i * 4 + q]); return w; };
    // the cut at the foot of the neck, run on down (as the kit does it)
    const neckY = h.info.neckY || 1.54, hem = kitB.skirt(h, neckY + 0.045, (i) => P[i * 3 + 1], (i) => { const w = copy(i); P[w * 3 + 1] -= 0.045; if (N[i * 3 + 2] > 0) P[w * 3 + 2] -= N[i * 3 + 2] * 0.02; M[w * 4 + 1] = 255; return w; });
    const fur = own || crop ? { layers: 0, verts: [], tris: [] } : kitB.shells(hk, h, 0, P, M), furAt = P.length / 3;
    for (let l = 0; l < fur.layers; l++) for (const i of fur.verts) { const w = copy(i); K[w * 4] = 170; K[w * 4 + 1] = Math.round((l + 1) / fur.layers * 255); }
    const I = [], add = (g, o) => { const x = g.index; for (let i = 0; i < x.count; i++) I.push(x.getX(i) + o); };
    add(h.geo.Head, 0); for (const i of hem[0]) I.push(i); if (hairGeo) add(hairGeo, hn); for (let l = 0; l < fur.layers; l++) for (const i of fur.tris) I.push(furAt + l * fur.verts.length + i);

    // the photo head has only a handful of points round the back of its neck: more are put in there, or it would sit on the body's round neck as a few flat pieces with hard corners between
    const high = (i) => (eyeY + (P[i * 3 + 1] - F.eye) * 1000 * F.y * mk) / Hm, gap = (a, b) => Math.hypot(P[a * 3] - P[b * 3], P[a * 3 + 1] - P[b * 3 + 1], P[a * 3 + 2] - P[b * 3 + 2]);
    for (let go = 0; go < 2; go++) {
      const seen = new Map(), all = I.splice(0), low = 0.866, top = 0.915;
      const mid = (a, b) => {
        if (K[a * 4] !== 100 || K[b * 4] !== 100) return -1;
        const h = (high(a) + high(b)) / 2; if (h < low || h > top || gap(a, b) < 0.011) return -1;
        const key = a < b ? a + '_' + b : b + '_' + a; if (seen.has(key)) return seen.get(key);
        const w = copy(a), half = (A, c) => { for (let q = 0; q < c; q++) A[w * c + q] = (A[a * c + q] + A[b * c + q]) / 2; };
        half(P, 3); half(N, 3); half(U, 2); half(M, 4); if (Mv) for (const A of Mv) half(A, 4);
        for (let q = 0; q < 4; q++) M[w * 4 + q] = Math.round(M[w * 4 + q]);
        const l = Math.hypot(N[w * 3], N[w * 3 + 1], N[w * 3 + 2]) || 1; for (let q = 0; q < 3; q++) N[w * 3 + q] /= l;
        seen.set(key, w); return w;
      };
      for (let i = 0; i < all.length; i += 3) {
        let t = [all[i], all[i + 1], all[i + 2]], e = [mid(t[0], t[1]), mid(t[1], t[2]), mid(t[2], t[0])]; const cut = e.filter((v) => v >= 0).length;
        if (!cut) { I.push(...t); continue; }
        if (cut === 3) { I.push(t[0], e[0], e[2], e[0], t[1], e[1], e[2], e[1], t[2], e[0], e[1], e[2]); continue; }
        // turned so that the first side is cut, and with two cuts the last side is the whole one
        while (e[0] < 0 || (cut === 2 && e[2] >= 0)) { t = [t[1], t[2], t[0]]; e = [e[1], e[2], e[0]]; }
        if (cut === 1) I.push(t[0], e[0], t[2], e[0], t[1], t[2]);
        else I.push(t[0], e[0], e[1], t[0], e[1], t[2], e[0], t[1], e[1]);
      }
    }

    // into the skater's own measure
    const n = P.length / 3, names = h.joints.map((j) => j.name), bone = (nm) => BONES.indexOf(nm), BH = bone('head'), BNk = bone('neck'), BC = bone('chest'), skinI = new Uint8Array(n * 4), skinW = new Float32Array(n * 4);
    const ring = m.neck, curb = (y, t) => { let a = 0; while (a < ring.length - 2 && ring[a + 1].y < y) a++; const lo = ring[a], hi = ring[a + 1], f = clamp((y - lo.y) / (hi.y - lo.y), 0, 1), nu = lo.r.length - 1, u = ((t / (Math.PI * 2)) % 1 + 1) % 1 * nu, i = u | 0, g = u - i; const at = (R) => lerp(R.r[i], R.r[(i + 1) % nu], g); return { r: lerp(at(lo), at(hi), f) * Hm, cz: lerp(lo.cz, hi.cz, f) * Hm }; };
    const put = (x, y, z) => [x * 1000 * F.x * mk, eyeY + (y - F.eye) * 1000 * F.y * mk, 0.002 * Hm + (-102 + (z - F.back) * 1000 * F.z) * mk];
    // and it is lit like the neck it meets: down there it takes the normals of the body's own skin, so the join does not show
    const BP = m.g.attributes.position, BN = m.g.attributes.normal, BD = m.g.attributes.det, under = [];
    for (let i = 0; i < BP.count; i++) { const s = BP.getY(i) / Hm; if (s > 0.79 && s < 0.885 && Math.abs(BP.getX(i)) < 0.11 * Hm && BD.getX(i) < 0.5) under.push(i); }
    const lit = (x, y, z) => { let best = -1, d = 1e9; for (const i of under) { const q = (BP.getX(i) - x) ** 2 + (BP.getY(i) - y) ** 2 + (BP.getZ(i) - z) ** 2; if (q < d) { d = q; best = i; } } return best < 0 || d > 0.0009 ? null : [BN.getX(best), BN.getY(best), BN.getZ(best)]; };
    const thin = Math.min(...ring[ring.length - 1].r) * Hm;
    const went = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      let [x, y, z] = put(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); const x0 = x, y0 = y, z0 = z;
      // under a hat the hair stays inside it
      if (m.brim && m.reach && (K[i * 4] === 200 || K[i * 4] === 170 || (y - eyeY) / mk > 20)) { const X = x / mk, Y = (y - eyeY) / mk - 12, Z = (z - 0.002 * Hm) / mk + 8, r = Math.hypot(X, Y, Z) || 1, az = Math.atan2(X, Z); if (Y + 12 > m.brim(Math.abs(az)) - 6) { const max = m.reach(X / r, Y / r, Z / r) + (own ? -2 : 2.5); if (r > max) { const k = max / r; x = X * k * mk; y = eyeY + (Y * k + 12) * mk; z = 0.002 * Hm + (Z * k - 8) * mk; } } }
      // and the brow and temples reach out to the hat's rim, as body.js's own skull does (no sky between head and rim)
      if (own && m.brim && m.reach && K[i * 4] === 100) { const X = x / mk, Y = (y - eyeY) / mk - 12, Z = (z - 0.002 * Hm) / mk + 8, r = Math.hypot(X, Y, Z) || 1, az = Math.abs(Math.atan2(X, Z)), b = m.brim(az); const w = smooth(b - 26, b - 10, Y + 12) * (1 - smooth(1.8, 2.2, az)) * (Y > -10 ? 1 : 0); if (w > 0) { const max = m.reach(X / r, Y / r, Z / r) + 1.5; if (r < max) { const k = lerp(1, max / r, w); x = X * k * mk; y = eyeY + (Y * k + 12) * mk; z = 0.002 * Hm + (Z * k - 8) * mk; } } }
      // crop: hair cut as close as body.js wears it, down to a skin's thickness off the skull
      if (crop && m.reach) { const X = x / mk, Y = (y - eyeY) / mk - 12, Z = (z - 0.002 * Hm) / mk + 8, r = Math.hypot(X, Y, Z) || 1, az = Math.abs(Math.atan2(X, Z)); if ((Y + 12 > lerp(36, -20, smooth(0.6, 2.2, az)) || (Z < -28 && Y > -60)) && !(az > 1.35 && az < 2.15 && Y > -52 && Y < 22)) { const max = m.reach(X / r, Y / r, Z / r) + 3; if (r > max) { const k = max / r; x = X * k * mk; y = eyeY + (Y * k + 12) * mk; z = 0.002 * Hm + (Z * k - 8) * mk; } } }
      // tight: hair that is part of the head and would stick out from under the game's own is drawn in to the skull
      if (tight && m.reach) { const X = x / mk, Y = (y - eyeY) / mk - 12, Z = (z - 0.002 * Hm) / mk + 8, r = Math.hypot(X, Y, Z) || 1, az = Math.abs(Math.atan2(X, Z)); if (Z < 10 && Y > -115) { const max = m.reach(X / r, Y / r, Z / r) + (az > 1.35 && az < 2.15 && Y > -52 && Y < 22 ? 9 : -3); if (r > max) { const k = max / r; x = X * k * mk; y = eyeY + (Y * k + 12) * mk; z = 0.002 * Hm + (Z * k - 8) * mk; } } }
      // where the hair is the game's, the sitter's own bun or thick back hair is taken in to the skull (the game's hair lies on it)
      if (own && m.reach) { const X = x / mk, Y = (y - eyeY) / mk - 12, Z = (z - 0.002 * Hm) / mk + 8; const f = smooth(25, 45, -Z) * (1 - smooth(48, 84, Math.abs(X))) * smooth(0, 40, Y + lerp(85, 125, smooth(35, 60, -Z))); if (f > 0) { const r = Math.hypot(X, Y, Z), max = m.reach(X / r, Y / r, Z / r) - 4; if (r > max) { const k = lerp(1, max / r, f); x *= k; y = eyeY + (Y * k + 12) * mk; z = 0.002 * Hm + (Z * k - 8) * mk; } } }
      // the foot of the neck goes over the body's own neck, just outside it, all the way down into the collar
      const s = y / Hm; if (s < 0.93) { const c0 = curb(clamp(s, 0.815, 0.884), 0).cz, nape = smooth(-0.2, -0.8, (z - c0) / (Math.hypot(x, z - c0) || 1)), at = clamp(s, 0.815, lerp(0.884, 0.872, nape)), /* behind, the neck runs up to the hair before it turns in under the skull */ c = curb(at, Math.atan2(x, z - curb(at, 0).cz)), dz = z - c.cz, rk = Math.hypot(x, dz); const back = smooth(-0.35, -0.8, dz / (rk || 1)) * (1 - smooth(0.862, 0.90, s)); c.r = Math.min(c.r, thin * (m.bare ? lerp(1.18, 1.75, back) : 1.18));   /* the neck itself, not the spread of the shoulders; behind, in a top that bares the back, its foot runs out onto it, so the two meet without a step */ const want = lerp(c.r * 0.82, c.r + 0.0035, smooth(0.842, 0.856, s)); const chin = s > 0.855 && dz > c.r * 0.5, w = chin ? (rk > c.r * 1.3 ? 0 : 1 - smooth(0.866, 0.888, s)) : 1 - smooth(dz < 0 ? 0.878 : 0.884, dz < 0 ? 0.93 : 0.9, s);   /* only the chin stands out past the neck: the kit's shoulders never do */ if (rk > 1e-4) { const k = lerp(rk, want, w) / rk; x *= k; z = c.cz + dz * k; } }
      P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z; went[i] = K[i * 4] === 200 || K[i * 4] === 170 ? 0 : smooth(0.0005, 0.003, Math.hypot(x - x0, y - y0, z - z0));
      const nx = N[i * 3] / F.x, ny = N[i * 3 + 1] / F.y, nz = N[i * 3 + 2] / F.z, nl = Math.hypot(nx, ny, nz) || 1; N[i * 3] = nx / nl; N[i * 3 + 1] = ny / nl; N[i * 3 + 2] = nz / nl;
      let wh = 0, wn = 0, wc = 0; for (let q = 0; q < 4; q++) { const w = SW[i * 4 + q]; if (w <= 0) continue; const nm = names[SI[i * 4 + q]]; if (nm === 'head') wh += w; else if (nm === 'neck') wn += w; else wc += w; }
      const sum = wh + wn + wc || 1; skinI.set([BH, BNk, BC, 0], i * 4); skinW.set([wh / sum, wn / sum, wc / sum, 0], i * 4);
    }
    // skin that was moved faces the way the new shape does, not the way the sitter's did (points on a seam count as one)
    const face = new Map(), key = (i) => Math.round(P[i * 3] * 2e4) + ',' + Math.round(P[i * 3 + 1] * 2e4) + ',' + Math.round(P[i * 3 + 2] * 2e4);
    // the two sides of the seam down the back of a head follow the neck together, or it opens when the head tilts
    const twins = new Map(); for (let i = 0; i < n; i++) if (K[i * 4] === 100) { const k = key(i), l = twins.get(k); if (l) l.push(i); else twins.set(k, [i]); }
    twins.forEach((l) => { if (l.length > 1) for (let q = 0; q < 3; q++) { let w = 0; for (const i of l) w += skinW[i * 4 + q]; for (const i of l) skinW[i * 4 + q] = w / l.length; } });
    for (let i = 0; i < n; i++) if (went[i] > 0) face.set(key(i), [0, 0, 0]);
    for (let t = 0; t < I.length; t += 3) { const at = [0, 1, 2].map((q) => face.get(key(I[t + q]))); if (!at[0] && !at[1] && !at[2]) continue; const [a, b, c] = [0, 1, 2].map((q) => I[t + q] * 3), e = [0, 1, 2].map((q) => P[b + q] - P[a + q]), f = [0, 1, 2].map((q) => P[c + q] - P[a + q]), v = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; for (const m of at) if (m) for (let q = 0; q < 3; q++) m[q] += v[q]; }
    const turn = (i, to, w) => { const v = [0, 1, 2].map((c) => lerp(N[i * 3 + c], to[c], w)), l = Math.hypot(...v) || 1; for (let c = 0; c < 3; c++) N[i * 3 + c] = v[c] / l; };
    for (let i = 0; i < n; i++) {
      const y = P[i * 3 + 1], z = P[i * 3 + 2], s = y / Hm, m = went[i] > 0 && face.get(key(i)), l = m ? Math.hypot(...m) : 0; if (l > 0) turn(i, m.map((v) => v / l), went[i]);
      // and the foot of the neck is lit as the body under it is
      const rear = smooth(-0.005, -0.03, z / Hm), a0 = lerp(0.860, 0.880, rear), b = s < a0 + 0.03 ? lit(P[i * 3], y, z) : null; if (b) turn(i, b, 1 - smooth(a0, a0 + 0.03, s));
    }
    // the moved skin is evened out: low sun across the back of a neck shows every small step from one triangle to the next
    const near = new Map(), join = (a, b) => { if (!near.has(a)) near.set(a, new Set()); near.get(a).add(b); }, ks = Array.from({ length: n }, (_, i) => key(i));
    for (let t = 0; t < I.length; t += 3) for (let q = 0; q < 3; q++) { const a = I[t + q], b = I[t + (q + 1) % 3]; if (face.has(ks[a]) || face.has(ks[b])) { join(ks[a], b); join(ks[b], a); } }
    // and bends evenly, or small triangles behind a bent neck fold over and show as dark specks
    for (let go = 0; go < 8; go++) {
      const was = skinW.slice();
      for (let i = 0; i < n; i++) if (went[i] > 0) { const l = near.get(ks[i]); if (l) for (let c = 0; c < 3; c++) { let w = 0; for (const j of l) w += was[j * 4 + c]; skinW[i * 4 + c] = lerp(was[i * 4 + c], w / l.size, 0.7 * went[i]); } }
    }
    // its foot bends with the skin it stands in, or a step opens round the base of the neck when the head goes down
    const bi = m.g.attributes.skinIndex, bw = m.g.attributes.skinWeight, foot = new Map();
    for (let i = 0; i < n; i++) if (went[i] > 0) {
      const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], k = 1 - smooth(0.872, 0.912, y / Hm); if (k <= 0) continue;
      let to = foot.get(ks[i]);
      if (!to) { to = [0, 0, 0]; let sum = 0; for (const j of under) { const w = 1 / (((BP.getX(j) - x) ** 2 + (BP.getY(j) - y) ** 2 + (BP.getZ(j) - z) ** 2) ** 2 + 1e-9); sum += w; for (let q = 0; q < 4; q++) { const b = bi.getComponent(j, q), v = bw.getComponent(j, q) * w; to[b === BH ? 0 : b === BNk ? 1 : 2] += v; } } to = to.map((v) => v / sum); foot.set(ks[i], to); }
      for (let c = 0; c < 3; c++) skinW[i * 4 + c] = lerp(skinW[i * 4 + c], to[c], k);
    }
    for (let go = 0; go < 6; go++) {
      const was = N.slice();
      for (let i = 0; i < n; i++) if (went[i] > 0) { const v = [0, 0, 0]; for (const j of near.get(ks[i]) || []) for (let c = 0; c < 3; c++) v[c] += was[j * 3 + c]; const l = Math.hypot(...v); if (l > 0) turn(i, v.map((x) => x / l), 0.7 * went[i]); }
    }
    const g = new T.BufferGeometry(), at = (nm, a, k, z) => g.setAttribute(nm, new T.BufferAttribute(a, k, z));
    at('position', new Float32Array(P), 3); at('normal', new Float32Array(N), 3); at('uv', new Float32Array(U), 2); at('aMat', new Uint8Array(M), 4, true); at('aPart', new Uint8Array(K), 4); at('skinIndex', skinI, 4); at('skinWeight', skinW, 4);
    if (Mv) Mv.forEach((a, k) => at('aMv' + k, new Float32Array(a), 4)); g.setIndex(I);
    return { g, neckY: put(0, neckY, 0)[1], balls: h.info.ball.map((b) => put(b[0], b[1], b[2])), scale: F.y * 1000 * mk };
  }

  // crew.js's own light on skin: the warm edge where day turns to shade, and a touch of warmth in the sky's light
  const LIGHT = '{ float nl = dot(ccWn, uSunD), w = smoothstep(-0.40, 0.12, nl) * (1.0 - smoothstep(0.10, 0.55, nl)); outgoingLight += diffuseColor.rgb * uSunC * ccSun * vec3(0.13, 0.034, 0.018) * w * rpSkin; outgoingLight += reflectedLight.indirectDiffuse * vec3(0.05, 0.01, 0.0) * rpSkin; }';
  const SKIN = 'vec3 col = rc.rgb * mix(vec3(1.0), vPart < 50.0 ? uSkinB : uSkinH, vMat.x);', HAIR = 'rpSkin *= 1.0 - 0.85 * hr; }';
  const shapes = new Map(), KEPT = 10, lin = (c) => c.map((v) => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4); });   // (by hand: the game turns three's colour management off)
  // Shaping a head is the slow part (0.15 s), and most outfits leave the neck and the hat alone. So a head is known by all that it is shaped
  // from: whose it is, the height, the hat's edge, the size of the skull, and every point of skin at the neck. The same answer is the same head.
  function known(hk, m, id) {
    const g = m.g.attributes, all = [g.position, g.normal, g.skinIndex, g.skinWeight], lo = 0.79 * m.H, hi = 0.93 * m.H, w = 0.11 * m.H; let a = 5381, b = 52711, n = 0;
    const f = new Float32Array(1), u = new Uint32Array(f.buffer), mix = (v) => { f[0] = v; a = Math.imul(a ^ u[0], 16777619); b = Math.imul(b ^ (u[0] + n), 2246822519); };
    for (let i = 0; i < g.position.count; i++) { const y = g.position.getY(i); if (y < lo || y > hi || Math.abs(g.position.getX(i)) > w || g.det.getX(i) >= 0.5) continue; n++; for (const t of all) for (let k = 0; k < t.itemSize; k++) mix(t.getComponent(i, k)); }
    for (const R of m.neck) { mix(R.y); mix(R.cz); R.r.forEach(mix); }
    for (let i = 0; i < 24; i++) { mix(m.brim ? m.brim(i * Math.PI / 23) : 0); for (let k = -5; k < 6; k++) { const e = k * 0.28, t = i * Math.PI / 12; mix(m.reach(Math.cos(e) * Math.sin(t), Math.sin(e), Math.cos(e) * Math.cos(t))); } }
    return [hk, id, m.H, m.bare, n, a >>> 0, b >>> 0].join();
  }
  function shaped(hk, h, m, id, bones) {
    if (m.head && m.head.from === h) return m.head;
    const key = known(hk, m, id), W = WEARS[id] || {}; let s = shapes.get(key); if (s && s.from !== h) s = null;
    if (!s) { s = shape(hk, h, m, bones, W.own, W.open, W.crop, W.tight); s.from = h; }
    shapes.delete(key); shapes.set(key, s); if (shapes.size > KEPT) { const [k, old] = shapes.entries().next().value; shapes.delete(k); old.g.dispose(); }   // as body.js does: if it is still worn it is sent to the card again
    m.head = s; m.reach = m.brim = null; return s;
  }

  // the body's own skin, as its mesh has it at the neck: the head is brought to this
  function skinOf(m) {
    const P = m.g.attributes.position, C = m.g.attributes.color, S = m.g.attributes.surf, ring = m.neck[Math.round(m.neck.length * 0.6)], out = [0, 0, 0, 0]; let n = 0;
    // the points of the neck body.js made, found again: nothing else there lies exactly on that ring
    for (let i = 0; i < P.count; i++) { if (Math.abs(P.getY(i) - ring.y * m.H) > 2e-5) continue; const r = Math.hypot(P.getX(i), P.getZ(i) - ring.cz * m.H); if (ring.r.some((v) => Math.abs(v * m.H - r) < 2e-5)) { out[0] += C.getX(i); out[1] += C.getY(i); out[2] += C.getZ(i); out[3] += S.getX(i); n++; } }
    return n ? out.map((v) => v / n) : null;
  }

  // the photograph's own average skin (linear), from the picture at the face's skin points; the darkest and lightest left out
  const means = {};
  function meanSkin(hk, h) {
    if (means[hk]) return means[hk];
    const k = document.createElement('canvas'); k.width = k.height = 256; const g = k.getContext('2d', { willReadFrequently: true }); g.drawImage(h.map.image, 0, 0, 256, 256); const d = g.getImageData(0, 0, 256, 256).data;
    const A = h.geo.Head.attributes, P = A.position, e = h.info.ball[0], all = [];
    for (let i = 0; i < A.position.count; i++) { const dy = P.getY(i) - e[1]; if (A._mat.getComponent(i, 0) < 0.9 || dy < -0.055 || dy > 0.05 || Math.abs(P.getX(i)) > 0.06 || P.getZ(i) < e[2] - 0.035) continue;   /* cheeks, nose and forehead */ const o = (Math.min(255, Math.max(0, A.uv.getY(i) * 256 | 0)) * 256 + Math.min(255, Math.max(0, A.uv.getX(i) * 256 | 0))) * 4, c = lin([d[o], d[o + 1], d[o + 2]]); all.push([c[0] * 0.25 + c[1] * 0.65 + c[2] * 0.1, c]); }
    all.sort((a, b) => a[0] - b[0]);
    const mid = all.slice(all.length * 0.2 | 0, all.length * 0.95 | 0), out = [0, 0, 0]; for (const [, c] of mid) for (let q = 0; q < 3; q++) out[q] += c[q] / mid.length;
    return (means[hk] = mid.length ? out : lin(h.info.tone));
  }

  // the head for rig r (made from the sculpt m): a second skinned mesh on the same skeleton
  H.add = function (r, m, hk, id) {
    const RP = window.RealPeople, h = RP.head[hk], cfg = RP.heads[hk] || {};
    const s = shaped(hk, h, m, id, r.skeleton.bones.map((b) => b.name));
    const at = skinOf(m) || (console.warn('no neck skin'), [0.3, 0.16, 0.1, 0.55]), sk = at.slice(0, 3), foot = new T.Vector4(sk[0], sk[1] * 0.95, sk[2] * 0.93, at[3]), tone = lin(h.info.tone), tint = sk.map((c, i) => clamp(c / tone[i], 0.12, 1.6)), v = (x) => ({ value: x });
    const uni = { uBodyC: v(h.map), uBodyN: v(h.nrm), uHeadC: v(h.map), uHeadN: v(h.nrm), uSkinH: v(new T.Vector3(...tint)), uSkinB: v(new T.Vector3(...tint)), uFlat: v(new T.Vector3(...sk.map((c, i) => c / tint[i]))), uNeck: v(s.neckY + 0.025), uAcross: v(h.info.uS || 1), uStrand: v(RP.face.strands()), uFuzz: v(cfg.fuzz == null ? 0.0055 : cfg.fuzz), uPale: v(0), uSculpt: v(h.info.sculpt ? 1 : 0) };
    Object.assign(uni, RP.face.uniforms(h, 0, cfg.shine == null ? 0.5 : cfg.shine)); uni.uBallL.value.set(...s.balls[0]); uni.uBallR.value.set(...s.balls[1]); uni.uMvK.value.multiplyScalar(s.scale);
    { const open = (WEARS[id] || {}).open; if (open && h.info.moves) uni.uMvK.value.x *= 1 + open / h.info.moves.blink; }   // held open, so a blink has that much further to go to shut
    const mat = RP.build.material({ h: m.H, low: false }, { map: h.map, nrm: h.nrm }, h, { bodyKey: 'none', uni }); CG.lit(mat, { key: 'chead', first: true, light: LIGHT });
    // Skin: the body's own colour, with only the photograph's detail (each point over the head's own average), lit the way crew.js lights
    // the body's skin, so face, neck and arms are one person in sun and in shade
    const hairC = v(new T.Vector3(...lin(((WEARS[id] || {}).hair || '#000000').slice(1).match(/../g).map((x) => parseInt(x, 16))))), back = v(s.balls[0][2] - 0.05 * m.H / 1.75), brows = v(new T.Vector3(...((WEARS[id] || {}).brows || [1, 1, 1]))), mean = v(new T.Vector3(...meanSkin(hk, h))), skin = v(new T.Vector3(...sk.map((c, i) => c * ((WEARS[id] || {}).face || [1, 1, 1])[i]))), made   /* face: where one photograph is still lighter than the body it sits on */ = mat.onBeforeCompile;
    /* each way of painting a head is its own program: they must not be shared */
    const keyed = mat.customProgramCacheKey.bind(mat), ways = [!!(WEARS[id] || {}).own, !!(WEARS[id] || {}).paint, !!(WEARS[id] || {}).crop, !!(WEARS[id] || {}).eyes].join();
    mat.customProgramCacheKey = () => keyed() + ways;
    mat.onBeforeCompile = (sh, rr) => {
      made.call(mat, sh, rr); Object.assign(sh.uniforms, { uCurbFoot: v(foot), uCurbHair: hairC, uCurbBack: back, uCurbBrow: brows, uCurbMean: mean, uCurbSkin: skin, uCurbNape: v(new T.Vector3(...((WEARS[id] || {}).nape || [0.9, 0.86, 0.82]))) });
      const swap = (a, b) => { if (!sh.fragmentShader.includes(a)) console.warn('heads.js: not in the kit shader: ' + a); sh.fragmentShader = sh.fragmentShader.replace(a, b); };
      sh.fragmentShader = 'uniform vec3 uCurbBrow, uCurbMean, uCurbSkin, uCurbHair, uCurbNape; uniform vec4 uCurbFoot; uniform float uCurbBack;\n' + sh.fragmentShader;
      swap(SKIN, SKIN + ' { vec3 q = rc.rgb / uCurbMean; float l = dot(q, vec3(0.25, 0.65, 0.10)); q = clamp(mix(vec3(l), q, 0.45), 0.0, 1.5); col = mix(col, uCurbSkin * q, vMat.x); }');
      // the nape, shaded as the body's own neck is (put on last: the kit flattens the foot of the neck after the skin is laid)
      swap('diffuseColor.rgb = col; rpRough', 'if (vPart > 50.0) col *= mix(vec3(1.0), uCurbNape, (1.0 - smoothstep(uNeck + 0.09, uNeck + 0.17, vRest.y)) * (1.0 - smoothstep(uCurbBack - 0.06, uCurbBack - 0.01, vRest.z))); diffuseColor.rgb = col; rpRough');
      // cropped hair: the photograph's sitter wears his down the back of the neck, so under the hairline the nape is skin again
      if ((WEARS[id] || {}).crop) {
        sh.uniforms.uCurbLine = v(s.balls[0][1] - 0.034 * s.scale); sh.fragmentShader = 'uniform float uCurbLine;\n' + sh.fragmentShader;
        swap('diffuseColor.rgb = col; rpRough', 'if (vPart > 50.0) col = mix(col, uCurbSkin * uCurbNape, (1.0 - smoothstep(uCurbBack - 0.045, uCurbBack - 0.025, vRest.z)) * (1.0 - smoothstep(uCurbLine - 0.012, uCurbLine + 0.012, vRest.y))); diffuseColor.rgb = col; rpRough');
      }
      swap(HAIR, HAIR + ' col *= mix(vec3(1.0), uCurbBrow, clamp(rpHair / 0.85, 0.0, 1.0));');
      // where the hair is the game's own, what the photograph has of its sitter's hair (brows, and what shows at the back) takes that colour
      if ((WEARS[id] || {}).own) swap('rpSkin *= 1.0 - 0.85 * hr; }', 'rpSkin *= 1.0 - 0.85 * hr; } float hh_ = 0.0; if (vPart > 50.0) { float lm = dot(rc.rgb, vec3(0.25, 0.65, 0.10)), bk = (1.0 - smoothstep(uCurbBack - 0.02, uCurbBack, vRest.z)) * smoothstep(0.02, 0.05, vRest.y - uNeck) * (1.0 - smoothstep(0.55, 0.8, lm / dot(uCurbMean, vec3(0.25, 0.65, 0.10)))); float hh = max(smoothstep(0.05, 0.4, rpHair), bk) * step(rpEye, 0.5); col = mix(col, uCurbHair * clamp(lm / 0.08, 0.55, 1.1), hh); hh_ = hh; }');
      // brows and lips as strong as the crew's own (paint: [brow, lip]), found by their place under and over the eyes: a photograph's are faint from across the park
      const paint = (WEARS[id] || {}).paint;
      if (paint) {
        const rgb = (c) => v(new T.Vector3(...lin(c.slice(1).match(/../g).map((x) => parseInt(x, 16)))));
        Object.assign(sh.uniforms, { uCurbBrowC: rgb(paint[0]), uCurbLip: rgb(paint[1]), uCurbEye: v(new T.Vector3(0, s.balls[0][1], s.balls[0][2])), uCurbK: v(s.scale), uCurbEx: v(Math.abs(s.balls[0][0]) / s.scale) });
        sh.fragmentShader = 'uniform vec3 uCurbBrowC, uCurbLip, uCurbEye; uniform float uCurbK, uCurbEx;\n' + sh.fragmentShader;
        swap('hh); hh_ = hh; }', 'hh); hh_ = hh; } if (vPart > 50.0 && vPart < 150.0 && rpEye < 0.5) { vec3 d = (vRest - uCurbEye) / uCurbK; float front = smoothstep(-0.035, -0.015, d.z), ql = dot(rc.rgb, vec3(0.25, 0.65, 0.10)) / dot(uCurbMean, vec3(0.25, 0.65, 0.10)), red = (rc.g / max(rc.r, 0.001)) / (uCurbMean.g / uCurbMean.r); float ax = abs(d.x), t = clamp((ax - 0.010) / 0.050, 0.0, 1.0), by = 0.0185 + 0.0085 * sin(t * 2.2) - 0.003 * smoothstep(0.75, 1.0, t); float old = front * (1.0 - smoothstep(0.011, 0.015, abs(d.y - 0.023))) * smoothstep(0.004, 0.01, ax) * (1.0 - smoothstep(0.058, 0.068, ax)) * smoothstep(0.98, 0.7, ql); col = mix(col, uCurbSkin * 0.96, old * 0.85);   /* the photograph\'s own brow goes first: one brow, not two */ float brow = front * (1.0 - smoothstep(0.0021, 0.0043, abs(d.y - by))) * smoothstep(0.007, 0.014, ax) * (1.0 - smoothstep(0.052, 0.061, ax)); float ex = (ax - uCurbEx) / 0.0165; float lash = front * (1.0 - smoothstep(0.0009, 0.0026, abs(d.y - 0.0058 + 0.0042 * ex * ex))) * (1.0 - smoothstep(0.85, 1.15, abs(ex))); col = mix(col, uCurbBrowC, lash * 0.65); float lips = front * (1.0 - smoothstep(0.7, 1.0, length(vec2(d.x / 0.032, (d.y + 0.068) / 0.021)))) * smoothstep(0.985, 0.87, red); col = mix(col, uCurbBrowC, brow * 0.92); col = mix(col, uCurbLip * clamp(0.5 + 0.6 * ql, 0.55, 1.15), lips * 0.9); } ');
      }
      // the last centimetres of the neck wear the body's own skin, colour and shine alike, so nothing shows where the two meet
      swap('rpRough = mix(rpRough, 0.08, rpEye);', 'if (vPart > 50.0) { float ft = 1.0 - smoothstep(uNeck + 0.03, uNeck + 0.10, vRest.y); diffuseColor.rgb = mix(diffuseColor.rgb, uCurbFoot.rgb, ft); rpRough = mix(rpRough, uCurbFoot.w, ft); } rpRough = mix(rpRough, 0.08, rpEye);');
      // brown eyes, as these skaters have: only the dark of the eye (the iris and pupil), never its white
      if (!(WEARS[id] || {}).eyes) swap('rpRough = mix(rpRough, 0.08, rpEye);', 'if (rpEye > 0.5) { float il = dot(diffuseColor.rgb, vec3(0.25, 0.65, 0.10)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.11, 0.045, 0.016) * clamp(il / 0.1, 0.25, 1.8), smoothstep(0.34, 0.2, il)); } rpRough = mix(rpRough, 0.08, rpEye);');
      swap('if (rpHair > 0.3) { material.specularColor *= 0.35; material.specularColorBlended *= 0.35; material.specularF90 = 0.12; }', '{ float hw = smoothstep(0.0, 0.7, rpHair); material.specularColor *= 1.0 - 0.65 * hw; material.specularColorBlended *= 1.0 - 0.65 * hw; material.specularF90 = mix(material.specularF90, 0.12, hw); }');
      // bare skin is lit as the body's own is, hair and eyes as the kit lights them, run into each other (a hard switch drew a line round the head)
      swap('#define RE_Direct RE_Direct_RP', 'void RE_Direct_Curb(const in IncidentLight d, const in vec3 p, const in vec3 n, const in vec3 v, const in vec3 cn, const in PhysicalMaterial mt, inout ReflectedLight r) { float w = rpEye > 0.5 ? 1.0 : smoothstep(0.0, 0.7, rpHair); IncidentLight a = d, b = d; a.color *= 1.0 - w; b.color *= w; if (w < 1.0) RE_Direct_Physical(a, p, n, v, cn, mt, r); if (w > 0.0) RE_Direct_RP(b, p, n, v, cn, mt, r); }\n#define RE_Direct RE_Direct_Curb');
    };
    const mesh = new T.SkinnedMesh(s.g, mat); r.g.add(mesh); mesh.bind(r.skeleton, new T.Matrix4()); mesh.boundingSphere = r.mesh.boundingSphere; mesh.castShadow = true; mesh.receiveShadow = true;
    const life = RP.face.life(uni, m.H * 100); mesh.onBeforeRender = () => life.tick(performance.now() / 1000, 0, r.B.head);
    mesh.userData = { skin: sk, eye: s.balls[0], mean: mean.value.toArray(), tone }; r.head = mesh; r.look = life.look;
  };
})();
