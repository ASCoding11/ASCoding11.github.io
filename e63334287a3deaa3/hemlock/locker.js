/*
 * Hunger Trials' Locker: outfits, backpacks, bows and victory moves (see ../lockerkit.js for who may see it, buying,
 * earning and the screen). Priced looks are in shop/catalog/hemlock.js, in the same order as DESC below.
 *
 * LOOKS ONLY. The free Your look stays as it is, all of it free. An outfit goes over its clothes and leaves the rest to be
 * seen: face, marks, hair, beard, skin, build, a scarf or hood, and headwear too unless the outfit has a hat of its own
 * (Frost Wanderer's cap, the three crowns). The Locker's choice is kept in hemlock:locker, never in the settings, and
 * travels online at the end of the look's own line (HK.lookOf and HK.gearOf in core.js). Play is full of hiding, so every look keeps these rules, and tests/locker-check.js measures them:
 *   - no greens, browns or greys of the forest: each outfit stands out from bushes, grass, bark, water and rock at least
 *     as much as the free look that stands out least, by day and by night;
 *   - gear lies on the body: within 4 cm of it, 7 at the neck and head (the hit boxes are the joints, and never change),
 *     a blow's scuff shows on it, and the contender's own colour still shows;
 *   - no cloak or pack hides what someone carries: gear on the back stays under the slung bow and spear, a pack fills no
 *     more room than the plain one, and a bow keeps the plain one's size and bend.
 *
 * How it is drawn. An outfit's gear is made from the body's own triangles: a "shell" takes those of one garment where a
 * field is positive, cuts them along the field's edge, and lifts them a few millimetres. It moves exactly as the body
 * does, fits every build and every choice of clothes, and is joined into the body's own mesh: no more draw calls, and
 * nothing to do each frame. The same goes for a pack, joined to its shoulder straps' mesh. A bow is one instanced mesh
 * for each kind of bow in view close by, and one for all those farther off.
 *
 * What it costs. One player's look must not slow down everyone else's computer, so gear is made three ways (CUT below: far
 * off, on Fast, and on the other settings) and only what can be seen is kept: edges are cut finely only where they
 * bend, and a triangle wholly under another piece is left out, the body's own too. tests/locker-check.js cost holds the
 * limits: a dressed body at most 1.5 times a plain one's triangles on Fast and far off, 2 times on the others.
 *
 * The game calls (each only draws, but wire, which reads): body, bow, win (rig.js), dress (match.js), wire (net.js).
 */
(function () {
  'use strict';
  const HK = window.HK, KIT = window.BackRoomLockerKit;
  if (!HK || !HK.Body || !KIT) return;
  const B = HK.Body, G = HK.Geo, M = HK.Match, clamp = HK.clamp, lerp = HK.lerp, smooth = HK.smooth;
  const Locker = {};
  const PI = Math.PI, _cc = new Map(), hx = h => { let c = _cc.get(h); if (!c) { c = HK.col(h); _cc.set(h, c); } return c; };
  const mixc = (a, b, t) => hx(a).clone().lerp(hx(b), clamp(t, 0, 1));

  // ------------------------------------------------------------------ making gear
  // what gear is made of: [shine, tightness], how it takes a soaking and dirt, its cloth detail (1 woven, 2 leather,
  // 3 knitted), how much the grey scuff of a blow shows on it (body.js's WNDR; as on the
  // clothes it covers, so that someone hurt looks no less so)
  const KIND = { cloth: [[0, 1], 1, 0.8, 1, 1], leather: [[0.2, 26], 0.5, 0.6, 2, 0.75], knit: [[0, 1], 1, 0.7, 3, 1], metal: [[0.75, 34], 0.15, 0.25, 0, 0.75], fur: [[0, 1], 0.7, 0.6, 0, 1], plain: [[0.08, 18], 0.3, 0.3, 0, 0.9] };
  // garments (body.js's codes)
  const TORSO = 1, SKIRT = 2, ARM = 3, LEG = 4, FOOT = 5;
  const COLL = 8;

  // the gear being made: triangles added to a body
  function Gear() { this.p = []; this.n = []; this.c = []; this.k = []; this.g = []; this.bi = []; this.bw = []; this.idx = []; }
  Gear.prototype.vert = function (p, n, w, c, kind, gar) {
    const i = this.p.length / 3;
    this.p.push(p[0], p[1], p[2]); this.n.push(n[0], n[1], n[2]); this.c.push(c.r, c.g, c.b); this.k.push(kind); this.g.push(gar || 0);
    for (let j = 0; j < 4; j++) { this.bi.push(w[j] ? w[j][0] : 0); this.bw.push(w[j] ? w[j][1] : 0); }
    return i;
  };
  const _k = new THREE.Color();
  const shade = (c, t) => { _k.copy(c).multiplyScalar(t); _k.r = Math.min(1, _k.r); _k.g = Math.min(1, _k.g); _k.b = Math.min(1, _k.b); return _k; };
  // a painted geometry (HK.Geo) on one bone
  Gear.prototype.solid = function (list, bone, kind) {
    for (const g0 of list) {
      const g = g0.index ? g0.toNonIndexed() : g0, P = g.attributes.position, N = g.attributes.normal, C = g.attributes.color, w = [[bone, 1]];
      for (let i = 0; i < P.count; i++) this.idx.push(this.vert([P.getX(i), P.getY(i), P.getZ(i)], [N.getX(i), N.getY(i), N.getZ(i)], w, new THREE.Color(C.getX(i), C.getY(i), C.getZ(i)), g0.userData.kind || kind || 'plain', 0));
      g.dispose(); if (g !== g0) g0.dispose();
    }
  };
  // bone weights part of the way between two corners
  function mixW(a, b, t) {
    if (a === b) return a;
    const m = new Map();
    for (const [i, w] of a) m.set(i, (m.get(i) || 0) + w * (1 - t));
    for (const [i, w] of b) m.set(i, (m.get(i) || 0) + w * t);
    const l = [...m].filter(x => x[1] > 1e-4).sort((x, y) => y[1] - x[1]).slice(0, 4);
    let s = 0; for (const x of l) s += x[1];
    for (const x of l) x[1] /= s;
    return l;
  }
  function between(a, b, t) {
    const v = { x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), z: lerp(a.z, b.z, t), g: a.g, w: mixW(a.w, b.w, t) };
    const nx = lerp(a.nx, b.nx, t), ny = lerp(a.ny, b.ny, t), nz = lerp(a.nz, b.nz, t), l = Math.hypot(nx, ny, nz) || 1;
    v.nx = nx / l; v.ny = ny / l; v.nz = nz / l;
    return v;
  }
  // the body's triangles, by garment, read once for each body; and cut into four `d` times
  function Source(geo) {
    const P = geo.attributes.position, N = geo.attributes.normal, C = geo.attributes.cloth, SI = geo.attributes.skinIndex, SW = geo.attributes.skinWeight, I = geo.index.array;
    const vs = new Map(), get = i => {
      let v = vs.get(i);
      if (!v) {
        const w = [];
        for (let j = 0; j < 4; j++) { const q = SW.array[i * 4 + j]; if (q > 0) w.push([SI.array[i * 4 + j], q]); }
        v = { x: P.getX(i), y: P.getY(i), z: P.getZ(i), nx: N.getX(i), ny: N.getY(i), nz: N.getZ(i), g: Math.round(C.array[i * 4 + 3]), w };
        vs.set(i, v);
      }
      return v;
    };
    const by = {}, mids = new Map();
    for (let i = 0; i < I.length; i += 3) { const g = Math.round(C.array[I[i] * 4 + 3]); if (g >= 1 && g <= 8) { const t = [get(I[i]), get(I[i + 1]), get(I[i + 2])]; t.at = i; (by[g] = by[g] || []).push(t); } }
    this.laid = [];                     // the pieces of every shell, to be put down once it is known which lie wholly under another
    this.tris = g => by[g] || [];
    const mid = (a, b) => { let m = mids.get(a); if (m && m.has(b)) return m.get(b); m = mids.get(b); if (m && m.has(a)) return m.get(a); const v = between(a, b, 0.5); if (!mids.has(a)) mids.set(a, new Map()); mids.get(a).set(b, v); return v; };
    this.kids = function (t) { if (!t.kids) { const [a, b, c] = t, ab = mid(a, b), bc = mid(b, c), ca = mid(c, a); t.kids = [[a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca]]; for (const k of t.kids) k.up = t; } return t.kids; };
    // Is this triangle, h up, wholly under a piece lying higher? Then nobody can see it, and it is left out: a lower
    // layer's, or the body's own (see bare)
    const under = (t, h) => t.lid > h || !!t.kids && t.kids.every(k => under(k, h));
    this.hidden = (t, h) => { for (let u = t.up; u; u = u.up) if (u.lid > h) return true; return under(t, h); };
    this.settle = () => { for (const [t, h, put] of this.laid) if (!this.hidden(t, h + 0.0008)) put(); };
    // the body's triangles less those under the gear
    this.bare = () => { const no = new Set(); for (const g in by) for (const t of by[g]) if (under(t, 0)) no.add(t.at); if (no.size) { const l = []; for (let i = 0; i < I.length; i += 3) if (!no.has(i)) l.push(I[i], I[i + 1], I[i + 2]); geo.setIndex(l); } };
  }
  // How finely gear is cut, for the body far off, the detailed one on Fast, and the detailed one on the other settings:
  // most and thin, how many times at most a triangle is cut into four (o.d may say fewer; thin, for o.thin); eps, how far off its true line (in metres) an
  // edge may run before a triangle is; wall, pieces lifted less than this get no walls; lid, how far inside a piece's
  // edge a triangle must be to hide what is under it
  const CUT = [{ most: 1, thin: 2, eps: 0.009, tint: 0.3, wall: 9, lid: 0 }, { most: 1, thin: 3, eps: 0.004, tint: 0.25, wall: 0.0095, lid: 0.004 }, { most: 2, thin: 3, eps: 0.0024, tint: 0.12, wall: 0, lid: 0.006 }];
  const lite = () => HK.Game.coverQ === 'low';
  const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
  // One shell: o.on the garments, o.f(v) how far inside the piece a corner is, in metres (cut along 0), o.h how far it
  // is lifted (a number, or of the corner), o.c its colour (a hex, or a THREE.Color of the corner), o.k its kind, o.d
  // how many times the triangles by its edge are cut into four first (for a finely drawn edge), o.gar another garment's stitching,
  // o.t its shade, o.wall false: no walls down from its edges, o.thin: cut as finely far away, or a stripe breaks up
  // long: hair down the back, under which every piece lies flatter, or the thick ones come through it
  const flat = v => 1 - 0.6 * (v.z < 0 ? smooth(0.15, 0.115, Math.abs(v.x)) * smooth(1.2, 1.25, v.y) : 0);
  function shell(out, src, lv, o, long) {
    const Q = CUT[lv];
    const h0 = typeof o.h === 'function' ? o.h : () => o.h, H = long ? v => h0(v) * flat(v) : h0;
    const seen = new Map(), kind = o.k || 'cloth';
    const col = typeof o.c === 'function' ? o.c : () => hx(o.c), T = o.t || (() => 1);
    const at = v => { let i = seen.get(v); if (i == null) { const h = H(v); i = out.vert([v.x + v.nx * h, v.y + v.ny * h, v.z + v.nz * h], [v.nx, v.ny, v.nz], v.w, shade(col(v), T(v)), kind, o.gar == null ? v.g : o.gar); seen.set(v, i); } return i; };
    const fs = new Map(), F = v => { let f = fs.get(v); if (f == null) fs.set(v, f = o.f(v)); return f; };
    const lit = o.t || typeof o.c === 'function' || typeof o.h === 'function', look = v => { const c = shade(col(v), T(v)); return [c.r, c.g, c.b, H(v) * 60]; };
    const plain = o.wall === false ? 0.004 : 0;
    // may this triangle be cut as it stands, or must it be cut into four first? (is a side's middle where its ends say)
    const rough = (tri, lo, hi) => {
      const e = 1.4 * Math.max(far(tri[0], tri[1]), far(tri[1], tri[2]), far(tri[2], tri[0]));
      if (hi < -e || lo >= e) return false;
      const k = src.kids(tri), m = [k[0][1], k[1][2], k[0][2]]; let any0 = hi > 0, all0 = lo > 0;
      const fm = m.map(F); for (const x of fm) { any0 = any0 || x > 0; all0 = all0 && x > 0; }
      // (a thin piece may run between all of these)
      if (!any0) return Math.max(hi, fm[0], fm[1], fm[2]) > -0.18 * e;
      if (!all0) for (let i = 0; i < 3; i++) if ((fm[i] > 0) + (F(tri[i]) > 0) + (F(tri[(i + 1) % 3]) > 0) in { 1: 1, 2: 1 } && Math.abs(fm[i] - (F(tri[i]) + F(tri[(i + 1) % 3])) / 2) > Q.eps) return true;
      if (lit && any0) { const l = tri.map(look), q = m.map(look); for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) if (Math.abs(q[i][j] - (l[i][j] + l[(i + 1) % 3][j]) / 2) > Q.tint) return true; }
      return false;
    };
    const one = (tri, d) => {
      const f = [F(tri[0]), F(tri[1]), F(tri[2])], lo = Math.min(f[0], f[1], f[2]), hi = Math.max(f[0], f[1], f[2]);
      if (d > 0 && rough(tri, lo, hi)) { for (const t of src.kids(tri)) one(t, d - 1); return; }
      if (hi <= 0) return;
      const h = Math.min(H(tri[0]), H(tri[1]), H(tri[2]));
      if (lo > 0) { if (lo > Q.lid + plain) tri.lid = Math.max(tri.lid || 0, h); src.laid.push([tri, h, () => out.idx.push(at(tri[0]), at(tri[1]), at(tri[2]))]); return; }
      src.laid.push([tri, h, () => part(tri, f, h)]);
    };
    const part = (tri, f, h) => {
      const poly = [], cut = [];
      for (let i = 0; i < 3; i++) {
        const j = (i + 1) % 3, a = tri[i], b = tri[j];
        if (f[i] > 0) poly.push(a);
        if (f[i] > 0 !== f[j] > 0) { const v = between(a, b, f[i] / (f[i] - f[j])); poly.push(v); cut.push(v); }
      }
      for (let i = 1; i < poly.length - 1; i++) out.idx.push(at(poly[0]), at(poly[i]), at(poly[i + 1]));
      // the cut edge: a wall down to the cloth under it
      if (cut.length === 2 && h >= Q.wall && o.wall !== false) {
        const [a, b] = f.filter(x => x > 0).length === 2 ? cut : [cut[0], cut[1]];
        let ex = b.x - a.x, ey = b.y - a.y, ez = b.z - a.z;
        let wx = ey * a.nz - ez * a.ny, wy = ez * a.nx - ex * a.nz, wz = ex * a.ny - ey * a.nx;
        const l = Math.hypot(wx, wy, wz);
        if (l < 1e-9) return;
        const inn = poly.find(v => v !== a && v !== b), s = (inn.x - a.x) * wx + (inn.y - a.y) * wy + (inn.z - a.z) * wz > 0 ? -1 / l : 1 / l, n = [wx * s, wy * s, wz * s];
        const q = [];
        for (const v of [a, b]) for (const y of [H(v), -0.0015]) q.push(out.vert([v.x + v.nx * y, v.y + v.ny * y, v.z + v.nz * y], n, v.w, shade(col(v), T(v) * (y > 0 ? 0.72 : 0.45)), kind, 0));
        out.idx.push(q[0], q[1], q[2], q[2], q[1], q[3]);
      }
    };
    const d = Math.max(0, Math.min(o.d || 0, o.thin ? Q.thin : Q.most));
    for (const g of o.on) for (const tri of src.tris(g)) one(tri, d);
  }
  // the clothes under it dyed: corners of one garment where f is over 0, by how much (0 to 1)
  function dye(geo, o) {
    const S = o.k && geo.attributes.shine, P = geo.attributes.position, C = geo.attributes.cloth, K = geo.attributes.color, v = {};
    for (let i = 0; i < P.count; i++) {
      v.g = Math.round(C.array[i * 4 + 3]); if (o.on.indexOf(v.g) < 0) continue;
      v.x = P.getX(i); v.y = P.getY(i); v.z = P.getZ(i);
      const k = clamp(o.f(v), 0, 1); if (!k) continue;
      _k.setRGB(K.getX(i), K.getY(i), K.getZ(i)).lerp(typeof o.c === 'function' ? o.c(v) : hx(o.c), k); K.setXYZ(i, _k.r, _k.g, _k.b);
      if (S && k > 0.5) S.setXY(i, KIND[o.k][0][0], KIND[o.k][0][1]);
    }
  }
  // the body's mesh with the gear joined on, every attribute the body's shader reads
  function join(geo, gear) {
    const n0 = geo.attributes.position.count, n = gear.p.length / 3;
    if (!n) return geo;
    const ext = (name, size, fill, T) => { const A = geo.attributes[name], a = new (T || Float32Array)((n0 + n) * size); a.set(A.array); fill(a, n0 * size); geo.setAttribute(name, new THREE.BufferAttribute(a, size)); };
    const put = l => (a, o) => a.set(l, o), each = (size, fn) => (a, o) => { for (let i = 0; i < n; i++) { const v = fn(i, KIND[gear.k[i]]); for (let j = 0; j < size; j++) a[o + i * size + j] = v[j]; } };
    ext('position', 3, put(gear.p)); ext('normal', 3, put(gear.n)); ext('color', 3, put(gear.c));
    ext('skinIndex', 4, put(gear.bi), Uint16Array); ext('skinWeight', 4, put(gear.bw));
    ext('shine', 2, each(2, (i, k) => k[0]));
    ext('wear', 4, each(4, (i, k) => { const y = gear.p[i * 3 + 1]; return [k[1], k[2] * clamp(1.25 - y / 0.55, 0, 1.25), 0, 0.5 * k[2] * smooth(1.5, 1.42, y)]; }));
    ext('cloth', 4, each(4, (i, k) => [+(k[3] === 1), +(k[3] === 2), +(k[3] === 3), gear.g[i]]));
    ext('wnd', 1, each(1, (i, k) => [k[4]]));
    const I0 = geo.index.array, I = new Uint32Array(I0.length + gear.idx.length);
    I.set(I0); for (let i = 0; i < gear.idx.length; i++) I[I0.length + i] = gear.idx[i] + n0;
    geo.setIndex(new THREE.BufferAttribute(I, 1));
    const mp = geo.morphAttributes.position;
    if (mp) geo.morphAttributes.position = mp.map(A => { const a = new Float32Array((n0 + n) * 3); a.set(A.array); return new THREE.BufferAttribute(a, 3); });
    return geo;
  }

  // ------------------------------------------------------------------ fields: how far inside a piece a corner is
  const band = (y, a, b) => Math.min(y - a, b - y);
  const all = Math.min, any = Math.max;
  const ax = v => Math.abs(v.x), arm = v => Math.abs(v.x) - 0.185;       // (how far out along the arm, from the shoulder)
  const round = v => Math.atan2(v.x, v.z);                                 // (round the body, 0 in front, + to the left)
  // round an arm: 0 at its top as it is built (its outside when it hangs), + to the front
  const roundArm = v => Math.atan2(v.z, v.y - 1.44);
  const saw = (u, w) => Math.abs(((u / w) % 1 + 1) % 1 - 0.5) * 2;         // (1 at each point, 0 between)
  const lobe = (u, w) => { const s = (((u / w) % 1 + 1) % 1 - 0.5) * 2; return Math.sqrt(Math.max(0, 1 - s * s)); };
  const line = (x, y, ax0, ay, bx, by) => { const dx = bx - ax0, dy = by - ay, t = clamp(((x - ax0) * dx + (y - ay) * dy) / (dx * dx + dy * dy), 0, 1); return Math.hypot(x - ax0 - dx * t, y - ay - dy * t); };
  // over the shoulders: how far down from the neck a corner of the body or an arm is, about the same on both, for a
  // mantle; an arm's underside, which hangs against the ribs, is left out
  const down = v => v.g === ARM ? (v.y < 1.405 ? 9 : 0.105 + Math.max(0, arm(v)) + 0.03 * Math.max(0, 1 - (v.y - 1.405) / 0.05)) : Math.max(0, 1.53 - v.y) + 0.25 * Math.max(0, ax(v) - 0.1);
  const lames = (o, n, y0, dy, h) => { for (let i = 0; i < n; i++) o(i, y0 + i * dy, h); };

  // hats and what goes on the head: a point round the head at height y (body.js's own measure), o out from it
  function headAt(L) {
    const F = B.fit, s = L.head, oy = 1.635 + F.HEAD_UP + (L.head - 1) * 0.118;
    return (y, a, o) => { const p = F.headPt(F.thAt(y), a, o, L.face, [0, 0, 0]); return [p[0] * s, p[1] * s + oy, p[2] * s + 0.004]; };
  }
  // the edge of the free band round the head, or a wool cap's (body.js's WEARS), at a round from the front
  const brim = (lo, a) => { const z = Math.abs(((a + PI) % (2 * PI) + 2 * PI) % (2 * PI) - PI); return lerp(lerp(lo[0], lo[1], smooth(0.35, 1.45, z)), lo[2], smooth(1.75, 2.85, z)); };
  const paint = (g, c, kind) => { const p = G.paint(g, typeof c === 'number' ? hx(c) : c); if (kind) p.userData.kind = kind; return p; };
  // a small flat blade (a feather, a leaf, a ray) from a to b, w wide at its middle, facing n
  function blade(a, b, n, w, c, kind, th) {
    const A = new THREE.Vector3(...a), D = new THREE.Vector3(...b).sub(A), l = D.length(), y = D.clone().normalize(), z = new THREE.Vector3(...n); z.addScaledVector(y, -z.dot(y)).normalize();
    const x = new THREE.Vector3().crossVectors(y, z), g = new THREE.OctahedronGeometry(1, 0);
    const m = new THREE.Matrix4().makeBasis(x.multiplyScalar(w / 2), y.multiplyScalar(l / 2), z.multiplyScalar(th || 0.003)); m.setPosition(A.addScaledVector(D, 0.5));
    g.applyMatrix4(m); if (m.determinant() < 0) throw new Error('blade'); g.computeVertexNormals();
    return paint(g, c, kind);
  }
  // (LV: the body being made, CUT's 0 to 2; small round things have fewer sides on Fast and far off)
  let LV = 2;
  const ballAt = (p, r, c, kind, sy) => paint(G.place(G.ball(1, LV > 1 ? 1 : 0), p[0], p[1], p[2], 0, 0, 0, r, r * (sy || 1), r), c, kind);
  // fur round the neck: soft lumps on the collar's line, lower in front
  // (under a scarf there is none, and long hair lies over it behind)
  function furRing(gear, L, c, r) {
    if (L.scarf) return;
    const n = LV ? 15 : 9;
    for (let k = 0; k < n; k++) {
      const a = k / n * 2 * PI, cp = Math.cos(a);
      if (L.hairStyle === 1 && cp < -0.1) continue;
      gear.solid([ballAt([Math.sin(a) * 0.098, 1.517 - 0.034 * cp, cp * 0.096], (r || 0.033) * (LV ? 1 : 1.3) * (k % 2 ? 1 : 0.88), shade(hx(c), k % 2 ? 1 : 0.88).clone(), 'fur', 0.95)], 1);
    }
  }
  // a band round the head with things on it: L.wear 1 (the free headband) coloured, and fn(at, a, k) for each of n places
  const crown = (gear, L, n, fn) => { const at = headAt(L); for (let k = 0; k < n; k++) { const a = (k / n) * 2 * PI, top = brim([0.088, 0.07, 0.017], a), lo = brim([0.059, 0.042, -0.013], a); gear.solid(fn(at, a, k, top, lo), 2); } };
  const outOf = a => [Math.sin(a), 0.1, Math.cos(a)];

  // ------------------------------------------------------------------ the outfits
  // Each: look, what it changes of the free clothes' colours and extras (never hair, face or skin); make(o), its gear:
  // o.s(shell), o.dye(dye), o.gear, o.near (the detailed body; the far one gets the big shapes), o.L the look.
  // The free look keeps its face, hair, build, scarf or hood, and what is on its head too, unless the outfit has a hat of
  // its own (wear in its look; an outfit with only a headband, `band`, gives way to headwear you chose). Its strap,
  // forearm guards and open collar come off under the outfit, so nothing pokes through.
  const OFF = { strap: false, guard: false, vneck: false };
  const cuffs = (o, c, k, a, b, h) => o.s({ on: [ARM], f: v => band(arm(v), a || 0.36, b || 0.5), h: h || 0.0075, c, k: k || 'leather', gar: 0 });
  const greaves = (o, c, k, rim) => {
    o.s({ on: [LEG], d: 2, f: v => all(band(v.y, 0.085, 0.36), v.z + 0.02, 0.36 - v.y - 0.5 * Math.max(0, ax(v) - 0.095)), h: 0.011, c, k, gar: 0 });
    o.s({ on: [LEG], d: 2, f: v => all(0.034 - Math.hypot(ax(v) - 0.095, v.y - 0.435), v.z), h: 0.013, c: rim, k, gar: 0 });
  };
  const O = [];
  O[1] = { look: { pants: 0xf2a56a, boots: 0xc67f45, belt: 0xb5622f }, make(o) {
    // Trail Runner: a pale race band round the chest, striped, and matching wrists and knees
    o.s({ on: [TORSO], d: 1, f: v => band(v.y, 1.15, 1.345), h: 0.005, c: 0xf0e6cc });
    for (const y of [1.172, 1.302]) o.s({ on: [TORSO], d: 3, f: v => band(v.y, y, y + 0.021), h: 0.0075, c: 0xe8732c, thin: true });
    o.s({ on: [ARM], f: v => band(arm(v), 0.44, 0.5), h: 0.008, c: 0xe8732c, k: 'knit', gar: 0 });
    o.s({ on: [LEG], f: v => band(v.y, 0.39, 0.5), h: 0.006, c: 0xf0e6cc, k: 'knit', gar: 0 });
  } };
  O[2] = { look: { pants: 0xe5dcc6, boots: 0x9c4a34, belt: 0xd9b678, shirt: 0xe5dcc6 }, make(o) {
    // Ferry Hand: a boatman's striped jersey, a red kerchief knotted in front, a rope for a belt
    o.s({ on: [TORSO], d: 1, f: v => v.y - 1.03, h: 0.004, c: 0xf2ecdc });
    for (let y = 1.075; y < 1.4; y += 0.062) o.s({ on: [TORSO], d: 3, thin: true, f: v => band(v.y, y, y + 0.027), h: 0.0055, c: 0x3f78d0, wall: false });
    o.s({ on: [TORSO, COLL], d: 1, f: v => 0.115 - down(v) + 0.055 * Math.max(0, 1 - ax(v) / 0.07) * (v.z > 0 ? 1 : 1.6), h: 0.011, c: 0xd6402f });
    const z = o.front(0, 1.4) + 0.008; o.gear.solid([ballAt([0, 1.415, z], 0.017, 0xc23526, 'cloth', 0.8), blade([0.006, 1.415, z], [0.05, 1.33, o.front(0.05, 1.33) + 0.004], [0, 0, 1], 0.036, 0xd6402f, 'cloth', 0.004), blade([-0.006, 1.415, z], [-0.036, 1.325, o.front(-0.036, 1.325) + 0.004], [0, 0, 1], 0.034, 0xd6402f, 'cloth', 0.004)], 1);
    o.s({ on: [LEG], f: v => band(v.y, 0.345, 0.4), h: 0.008, c: 0x3f78d0, gar: 0 });
  } };
  O[3] = { look: { pants: 0xf0c27c, boots: 0xb8622e, belt: 0xf3efe4 }, make(o) {
    // River Walker: a bright blue coat crossed over in front, edged in white, a white sash, tall russet boots
    const lap = v => v.z > 0 ? v.x * 0.9 + 0.055 - (1.46 - v.y) * 0.42 : 1;
    o.s({ on: [TORSO], d: 1, f: v => v.y - 1.03, h: 0.004, c: 0x3f97f5 });
    o.s({ on: [TORSO], d: 2, f: v => all(v.y - 1.03, lap(v), v.z), h: 0.0095, c: 0x2c84ea });
    o.s({ on: [TORSO], d: 2, f: v => all(v.y - 1.03, 0.022 - Math.abs(lap(v) - 0.022), v.z), h: 0.012, c: 0xfbf8ef, thin: true });
    o.s({ on: [TORSO, COLL], d: 1, f: v => 0.075 - down(v), h: 0.009, c: 0xfbf8ef });
    o.s({ on: [TORSO], d: 2, f: v => band(v.y, 1.035, 1.115), h: 0.013, c: 0xfbf8ef });
    o.dye({ on: [SKIRT], f: v => smooth(0.88, 0.84, v.y) * 0.95, c: 0x3f97f5 });
    cuffs(o, 0xfbf8ef, 'cloth', 0.4, 0.5);
  } };
  O[4] = { look: { pants: 0xc94f33, boots: 0xd9a441, belt: 0xc94f33 }, make(o) {
    // Harvest Coat: straw gold padded in thick rows, with red cuffs and hem
    o.s({ on: [TORSO], d: 1, f: v => v.y - 1.03, h: 0.003, c: 0xc98a1e });
    if (o.near) lames((k, y) => o.s({ on: [TORSO], d: 2, f: v => band(v.y, y, y + 0.05), h: v => 0.0045 + 0.007 * smooth(0, 0.02, band(v.y, y, y + 0.05)), c: 0xf4bd42, wall: false, t: v => 0.8 + 0.26 * smooth(0, 0.02, band(v.y, y, y + 0.05)) }), 9, 1.035, 0.056);
    else o.s({ on: [TORSO], f: v => v.y - 1.05, h: 0.006, c: 0xeab03a });
    o.dye({ on: [SKIRT], f: v => smooth(0.87, 0.842, v.y), c: 0xc94f33 });
    cuffs(o, 0xc94f33, 'cloth', 0.39, 0.5); o.s({ on: [ARM], f: v => band(arm(v), 0.37, 0.395), h: 0.011, c: 0xf4bd42, gar: 0 });
  } };
  O[5] = { look: { pants: 0x8f3a63, boots: 0xd77a92, belt: 0xf0b7b4 }, make(o) {
    // Rose Ranger: three layers of petals over each shoulder, a rose at the breast, a pink hem
    o.s({ on: [TORSO], d: 1, f: v => v.y - 1.03, h: 0.003, c: 0xb8285a });
    lames((i, r) => o.s({ on: [ARM, TORSO], d: 2, f: v => all(v.g === ARM ? 1 : ax(v) - 0.1, r - down(v) + 0.026 * lobe(v.g === ARM ? roundArm(v) : v.z * 9, 1.05)), h: 0.013 - i * 0.004, c: [0xff9fb4, 0xf0668a, 0xd93b68][i], t: v => 1 - 0.18 * saw(v.g === ARM ? roundArm(v) : v.z * 9, 1.05) }), 3, 0.15, 0.044);
    const c = [0.062, 1.335, o.front(0.062, 1.335) + 0.01];
    o.gear.solid([0, 1, 2, 3, 4, 5].map(k => ballAt([c[0] + Math.cos(k * 1.047) * 0.019, c[1] + Math.sin(k * 1.047) * 0.019, c[2] - 0.006], 0.0145, k % 2 ? 0xff8fa8 : 0xf0668a, 'cloth')).concat(ballAt(c, 0.013, 0xffe08a, 'cloth')), 1);
    o.dye({ on: [SKIRT], f: v => smooth(0.87, 0.842, v.y), c: 0xf0668a });
    cuffs(o, 0xf0668a, 'leather');
  } };
  O[6] = { look: { pants: 0xb5502c, boots: 0xe09038, belt: 0xf2b23c }, make(o) {
    // Ember Cloak: a short cloak in three tongues of flame, yellow to red, over the shoulders and down to the belt behind
    const len = (v, r) => r + (v.g === TORSO ? smooth(0.03, -0.05, v.z) * 0.26 * smooth(0.15, 0.4, r) : 0);
    [[0.4, 0xffd34a, 0.0055], [0.33, 0xf98a26, 0.0095], [0.235, 0xdf3a22, 0.0135]].forEach(([r, c, h], i) =>
      o.s({ on: [TORSO, ARM], d: 2, f: v => all(v.g === ARM ? 0.215 - arm(v) : 1, len(v, v.g === ARM ? r * 0.78 : r - (v.z > 0 ? 0.06 : 0)) - down(v) - 0.055 * saw(v.g === ARM ? roundArm(v) : round(v) * 1.4 + 0.2 * i, 0.62)), h, c, t: v => 0.92 + 0.1 * Math.sin(round(v) * 14) }));
    furRing(o.gear, o.L, 0xf9a63a, 0.024);
    o.gear.solid([ballAt([0, 1.432, o.front(0, 1.432) + 0.012], 0.016, 0xffe27a, 'metal')], 1);
    cuffs(o, 0xdf3a22, 'leather');
  } };
  O[7] = { look: { pants: 0x3557c8, boots: 0x2c469e, belt: 0xf5cf3a }, make(o) {
    // Storm Hunter: pale steel on the chest and back with a bolt of yellow down each, blue shoulders, steel shins
    o.s({ on: [TORSO], d: 1, f: v => all(band(v.y, 1.06, 1.5), 0.152 - ax(v) + 0.25 * Math.max(0, 1.2 - v.y)), h: 0.01, c: 0xc3cfe0, k: 'metal' });
    o.s({ on: [TORSO], d: 2, thin: true, f: v => 0.0165 - any(-1, Math.min(line(v.x, v.y, 0.045, 1.415, -0.03, 1.285), line(v.x, v.y, -0.03, 1.285, 0.032, 1.265), line(v.x, v.y, 0.032, 1.265, -0.04, 1.1))) * (1 + 0.6 * smooth(1.25, 1.1, v.y)), h: 0.0145, c: 0xffcf1f, k: 'metal' });
    lames((i, r) => o.s({ on: [ARM], d: 1, f: v => all(r - arm(v), v.y - 1.41, arm(v) + 0.045), h: 0.013 - i * 0.0045, c: i ? 0x4f86ee : 0x79a8ff, k: 'metal', gar: 0 }), 2, 0.055, 0.055);
    cuffs(o, 0xc3cfe0, 'metal'); greaves(o, 0xc3cfe0, 'metal', 0xffcf1f);
  } };
  O[8] = { look: { pants: 0x3d68c8, boots: 0xb4683a, belt: 0x6fb7dc, wear: 3, wearC: 0x93c4ff }, make(o) {
    // Frost Wanderer: an ice-blue coat with white fur at the neck, wrists, hem and boots, and a fur-edged cap
    o.s({ on: [TORSO], d: 1, f: v => v.y - 1.03, h: 0.005, c: 0x93c4ff });
    o.s({ on: [TORSO], d: 1, f: v => all(0.02 - ax(v), v.z, v.y - 1.04), h: 0.012, c: 0xffffff, k: 'fur' });
    o.gear.solid([1.12, 1.22, 1.32].flatMap(y => [-1, 1].map(s => o.bar(s * 0.012, y, s * 0.072, y, 0.02, 0.0125, 0x2f7fc0, 'leather'))), 1);
    o.dye({ on: [SKIRT], f: v => smooth(0.87, 0.842, v.y), c: 0xffffff });
    o.s({ on: [ARM], f: v => band(arm(v), 0.45, 0.515), h: 0.013, c: 0xffffff, k: 'fur', gar: 0, t: v => 0.9 + 0.1 * Math.sin(roundArm(v) * 9) });
    o.s({ on: [LEG], f: v => band(v.y, 0.27, 0.35), h: 0.014, c: 0xffffff, k: 'fur', gar: 0, t: v => 0.9 + 0.1 * Math.sin(round(v) * 30) });
    furRing(o.gear, o.L, 0xffffff);
    crown(o.gear, o.L, o.near ? 16 : 10, (at, a, k) => [ballAt(at(brim([0.064, 0.043, -0.034], a) + 0.012, a, 0.012), (k % 2 ? 0.0185 : 0.0165) * (o.near ? 1 : 1.4), 0xffffff, 'fur')]);
  } };
  O[9] = { look: { pants: 0xb23a2c, boots: 0xe0a93a, belt: 0xd23a2a, wear: 1, wearC: 0xd23a2a }, band: true, make(o) {
    // Golden Tracker: rows of golden scales front and back, golden forearms and shins, a red sash and headband
    o.s({ on: [TORSO], d: 1, f: v => v.y - 1.03, h: 0.003, c: 0xb8860f });
    // (fewer rows and taller on Fast, and far off half as many)
    const q = [2, 1.5, 1][o.lv];
    lames((i, y) => o.s({ on: [TORSO], d: 2, f: v => all(v.y - (y + 0.02 * q - 0.02 * q * lobe(round(v) * 0.15 / q + (i % 2) * 0.0236, 0.0471)), y + 0.075 * q - v.y), h: v => 0.0115 - 0.1 / q * Math.max(0, v.y - y), c: 0xffc23a, k: 'metal', wall: false, t: v => 0.72 + 0.42 * smooth(y + 0.055 * q, y, v.y) }), 10 / q, 1.04, 0.047 * q);
    lames((i, r) => o.s({ on: [ARM], d: o.lv > 1 ? 1 : 0, f: v => all(r - arm(v) + 0.012 * lobe(roundArm(v), 0.8), v.y - 1.405, arm(v) + 0.04), h: 0.012 - i * 0.0035, c: 0xffc23a, k: 'metal', gar: 0, t: () => 1 - 0.13 * i }), 3, 0.03, 0.036);
    o.s({ on: [TORSO], d: 2, f: v => 0.026 - Math.abs(v.y - 1.245 - v.x * 1.15 * (v.z > 0 ? 1 : -0.6)), h: 0.015, c: 0xd92c22 });
    cuffs(o, 0xffc23a, 'metal'); greaves(o, 0xffc23a, 'metal', 0xd92c22);
    if (!o.yours) crown(o.gear, o.L, 1, at => [ballAt(at(0.074, 0, 0.01), 0.0135, 0xffd86a, 'metal', 1.25)]);
  } };
  O[10] = { look: { pants: 0x4a68cc, boots: 0xf2b45a, belt: 0xf4f1f6, wear: 1, wearC: 0xf3f0f8 }, band: true, make(o) {
    // Silver Heron: rows of silver-white feathers over the shoulders and down the arms to the elbow, and three plumes
    const feather = (r, w, h, c, i) => o.s({ on: [TORSO, ARM], d: 2, f: v => all(v.g === ARM ? all(0.31 - arm(v), v.y - 1.4) : 1, i < 9 ? down(v) - r + 0.125 : 1, r - down(v) - 0.04 * saw(v.g === ARM ? roundArm(v) + i * 0.24 : round(v) * 1.1 + i * 0.19, w)), h, c, k: 'fur', wall: false, t: v => 0.86 + 0.16 * (1 - saw(v.g === ARM ? roundArm(v) + i * 0.24 : round(v) * 1.1 + i * 0.19, w)) });
    o.s({ on: [TORSO], f: v => v.y - 1.03, h: 0.003, c: 0x9db4e4 });
    feather(0.415, 0.46, 0.005, 0x8fa6de, 0); feather(0.35, 0.46, 0.0075, 0xdfe6f8, 1); feather(0.285, 0.42, 0.01, 0xffffff, 0); feather(0.215, 0.4, 0.0125, 0xd4def6, 1); feather(0.15, 0.36, 0.015, 0xffffff, 0);
    o.dye({ on: [SKIRT], f: v => smooth(0.87, 0.842, v.y), c: 0xf4f1f6 });
    const at = headAt(o.L); for (const [a, l] of [[1.75, 0.05], [2.0, 0.068], [2.25, 0.054]]) { const p = at(0.05, a, o.L.wear === 3 ? 0.016 : 0.008); o.gear.solid([blade(p, [p[0] + 0.01, p[1] + l * 0.8, p[2] - l * 0.75], [1, 0, 0], 0.022, a === 2 ? 0xffffff : 0x9db4f0, 'fur')], 2); }
    cuffs(o, 0xf4f1f6, 'leather');
  } };
  const AUR = v => { const t = clamp((v.g === ARM ? 0.105 + arm(v) : 1.53 - v.y) / 0.42, 0, 1); return t < 0.5 ? mixc(0x36e6d0, 0x7a6cff, t * 2) : mixc(0x7a6cff, 0xff6fc0, t * 2 - 1); };
  O[11] = { look: { pants: 0x7a48e0, boots: 0xf6f3ff, belt: 0xb79bff, wear: 1, wearC: 0xf6f3ff }, make(o) {
    // Aurora Warden: a cloak in the northern lights' colours, ribbon over ribbon, on white armour, a star at the clasp and a crown of ice
    o.s({ on: [TORSO], d: 1, f: v => all(band(v.y, 1.05, 1.47), v.z + 0.02), h: 0.007, c: 0xf8f6ff, k: 'metal' });
    o.gear.solid([[1.13, 0xb79bff], [1.19, 0x36e6d0]].flatMap(([y, c]) => [-1, 1].flatMap(s => [0, 1].map(i => o.bar(s * i * 0.058, y + i * 0.042, s * (i + 1.08) * 0.058, y + (i + 1.08) * 0.042, 0.015, 0.0085, c, 'metal')))), 1);
    const wave = (v, i) => 0.03 * Math.sin((v.g === ARM ? roundArm(v) * 2.4 : round(v) * 5) + i * 1.9);
    [[0.46, 0.0045], [0.35, 0.008], [0.245, 0.0115], [0.15, 0.0145]].forEach(([r, h], i) => o.s({ on: [TORSO, ARM], d: 2, f: v => all(v.g === ARM ? 0.25 - arm(v) : (v.z > 0.02 ? 0.23 : 9) - down(v), (v.g === ARM ? r * 0.8 : r) - down(v) + wave(v, i), down(v) - (v.g === ARM ? r * 0.8 : r) + 0.19), wall: i === 0 || i === 3, h, c: v => AUR(v).lerp(hx(0xffffff), 0.12 * (3 - i)), k: 'plain', t: v => 0.9 + 0.14 * Math.sin(round(v) * 16 + i) }));
    o.dye({ on: [SKIRT], f: v => smooth(0.9, 0.85, v.y), c: 0xff6fc0 });
    const s = [0, 1.4, o.front(0, 1.4) + 0.016]; o.gear.solid([0, 1, 2, 3, 4, 5, 6, 7].map(k => { const a = k * PI / 4, l = k % 2 ? 0.022 : 0.04; return blade(s, [s[0] + Math.sin(a) * l, s[1] + Math.cos(a) * l, s[2]], [0, 0, 1], 0.013, k % 2 ? 0x9ff5ea : 0xffffff, 'metal', 0.005); }), 1);
    crown(o.gear, o.L, 11, (at, a, k, top, lo) => [blade(at(lo + 0.006, a, 0.0075), at(Math.min(0.115, top + (k === 0 ? 0.034 : k % 2 ? 0.017 : 0.026)), a, 0.018), outOf(a), 0.021, [0xffffff, 0x9ff5ea, 0xc9b8ff][k % 3], 'metal', 0.005)]);
    cuffs(o, 0xf8f6ff, 'metal'); o.s({ on: [ARM], f: v => band(arm(v), 0.42, 0.445), h: 0.0115, c: 0x36e6d0, k: 'metal', gar: 0 });
    greaves(o, 0xf8f6ff, 'metal', 0xb79bff);
  } };
  O[12] = { look: { pants: 0xf0e2c0, boots: 0xb8261f, belt: 0xffc531, wear: 1, wearC: 0xffc531 }, make(o) {
    // Sunfire Regent: a red cape edged in gold, a rising sun across a golden breastplate, tall shoulders, a crown of rays
    o.s({ on: [TORSO], d: 1, f: v => all(band(v.y, 1.05, 1.49), 0.15 - ax(v), v.z), h: 0.009, c: 0xffbe2e, k: 'metal' });
    o.s({ on: [TORSO], d: 2, thin: true, f: v => v.z < 0 ? -1 : 0.04 - Math.hypot(v.x, v.y - 1.2), h: 0.0135, c: 0xe0341c, k: 'metal' });
    o.gear.solid([-3, -2, -1, 0, 1, 2, 3].map(k => { const a = k * 0.52, l = k % 2 ? 0.108 : 0.128; return o.bar(Math.sin(a) * 0.036, 1.2 + Math.cos(a) * 0.036, Math.sin(a) * l, 1.2 + Math.cos(a) * l, 0.036, 0.0125, 0xe0341c, 'metal'); }), 1);
    const cape = v => v.z < 0 ? all(-v.z - 0.01, v.y - 1.045) : -1;
    o.s({ on: [TORSO], d: 1, f: cape, h: 0.0095, c: 0xd8241c, t: v => 0.9 + 0.14 * Math.sin(v.x * 75) });
    o.s({ on: [TORSO], d: 2, f: v => all(cape(v), 0.026 - cape(v)), h: 0.0125, c: 0xffc531, k: 'metal' });
    lames((i, r) => { for (const e of [0, 1]) o.s({ on: [ARM], d: 1, f: v => all(e ? 0.014 - (r - arm(v)) : 1, r - arm(v), v.y - 1.405, arm(v) + 0.05), h: 0.0155 - i * 0.004 + e * 0.002, c: e ? 0xffc531 : 0xd8241c, k: e ? 'metal' : 'leather', gar: 0 }); }, 3, 0.03, 0.045);
    o.dye({ on: [SKIRT], f: v => v.z < 0.03 ? smooth(1.0, 0.98, v.y) : 0, c: 0xd8241c }); o.dye({ on: [SKIRT], f: v => smooth(0.86, 0.842, v.y), c: 0xffc531 });
    if (!o.L.scarf) o.gear.solid(Array.from({ length: 13 }, (_, k) => { const a = PI + (k - 6) * 0.3; return blade([Math.sin(a) * 0.094, 1.5, Math.cos(a) * 0.09], [Math.sin(a) * 0.118, 1.567, Math.cos(a) * 0.108], outOf(a), 0.05, k % 2 ? 0xd8241c : 0xffc531, k % 2 ? 'cloth' : 'metal', 0.005); }), 1);
    crown(o.gear, o.L, 13, (at, a, k, top, lo) => [blade(at(lo + 0.004, a, 0.0075), at(Math.min(0.115, top + (k % 2 ? 0.014 : 0.032)), a, 0.022), outOf(a), 0.022, k % 2 ? 0xffe08a : 0xffc531, 'metal', 0.006)].concat(k ? [] : ballAt(at(0.074, a, 0.013), 0.012, 0xe5281f, 'metal')));
    cuffs(o, 0xffc531, 'metal'); greaves(o, 0xffc531, 'metal', 0xd8241c);
  } };
  O[61] = { look: { pants: 0xc9a35c, boots: 0xb5573a, belt: 0xe8dcc0 }, make(o) {
    // Old Campaigner: a coat patched from everyone they have outlasted, every patch another colour, and a bandaged forearm
    const PC = [0xe05a3a, 0xf0c04a, 0x4f8fe0, 0xeee2c4, 0xb060c8, 0xf08a3c, 0x46b8c8];
    o.s({ on: [TORSO], d: 1, f: v => v.y - 1.03, h: 0.003, c: 0xe8dcc0 });
    const cell = v => { const j = Math.floor((v.y - 1.03) / 0.082), u = (round(v) * 0.15 + 0.5 + j * 0.031) / 0.094, i = Math.floor(u); return [i, j, u - i, (v.y - 1.03) / 0.082 - j]; };
    if (o.near) for (let j = 0; j < 6; j++) for (let i = 0; i < 11; i++) {
      const c = PC[(i * 3 + j * 5 + (i * j) % 3) % PC.length], uy = 1.03 + (j + 0.5) * 0.082, uu = (i + 0.5) * 0.094 - 0.5 - j * 0.031;
      o.s({ on: [TORSO], d: 1, f: v => all(0.041 - Math.abs(round(v) * 0.15 - uu), 0.0355 - Math.abs(v.y - uy)), h: 0.006 + 0.002 * ((i + j) % 2), c });
    } else o.s({ on: [TORSO], f: v => v.y - 1.04, h: 0.005, c: v => { const q = cell(v); return hx(PC[(q[0] * 3 + q[1] * 5 + 70) % PC.length]); } });
    o.s({ on: [ARM], f: v => all(band(arm(v), 0.355, 0.5), v.x), h: 0.008, c: 0xf6efdc });
    o.s({ on: [ARM], d: 1, f: v => all(band(arm(v), 0.1, 0.17), v.y - 1.42), h: 0.008, c: 0xf0c04a, gar: 0 });
    o.s({ on: [LEG], d: 1, f: v => all(0.036 - Math.max(Math.abs(ax(v) - 0.095), Math.abs(v.y - 0.44)), v.z, v.x), h: 0.007, c: 0x4f8fe0, gar: 0 });
  } };
  O[62] = { look: { pants: 0xc23b34, boots: 0xe3e8f0, belt: 0xe3e8f0 }, make(o) {
    // Unbroken: one whole arm in bright steel bands, the arm that stopped a hundred blows, and a crossed-blades badge
    o.s({ on: [TORSO], d: 1, f: v => v.y - 1.03, h: 0.004, c: 0xd8433a });
    o.s({ on: [TORSO], d: 2, f: v => 0.028 - Math.abs(v.x * 0.72 - (v.y - 1.27) * (v.z > 0 ? -1 : 1)) * 0.8, h: 0.009, c: 0xeef2f8, k: 'leather', thin: true });
    lames((i, s) => o.s({ on: [ARM], d: 1, f: v => all(v.x, band(arm(v), s, s + 0.056), s < 0.09 ? v.y - 1.4 : 1), h: v => 0.0135 - 0.07 * Math.max(0, arm(v) - s), c: i % 3 === 2 ? 0x6fa8ff : 0xeef2f8, k: 'metal', gar: 0, t: v => 0.8 + 0.3 * smooth(s + 0.05, s, arm(v)) }), 11, -0.045, 0.049);
    o.s({ on: [TORSO], d: 1, f: v => all(0.047 - Math.hypot(v.x + 0.06, v.y - 1.345), v.z), h: 0.014, c: 0x3f78e0, k: 'metal' });
    const z = o.front(-0.06, 1.345) + 0.014; o.gear.solid([-1, 1].map(s => blade([-0.06 - s * 0.03, 1.315, z], [-0.06 + s * 0.03, 1.375, z], [0, 0, 1], 0.012, 0xffffff, 'metal', 0.004)), 1);
    greaves(o, 0xeef2f8, 'metal', 0x6fa8ff);
  } };
  const DUSK = v => { const t = clamp((1.5 - v.y) / 0.46, 0, 1); return t < 0.45 ? mixc(0x8a5cf0, 0xff5c8a, t / 0.45) : mixc(0xff5c8a, 0xffb83a, (t - 0.45) / 0.55); };
  O[63] = { look: { pants: 0xffd68a, boots: 0xf09a3a, belt: 0xfff0c8, wear: 1, wearC: 0xffd45a }, make(o) {
    // Last Light: a coat dyed like the last sunset, from violet to gold, set with stars, a rayed sun on the back, and a laurel of gold
    o.s({ on: [TORSO, COLL], d: 1, f: v => v.y - 1.03, h: 0.006, c: DUSK });
    o.s({ on: [ARM], d: 1, f: v => all(0.075 - arm(v) + 0.02 * lobe(roundArm(v), 0.7), v.y - 1.39), h: 0.011, c: 0xffd45a, k: 'metal', gar: 0 });
    o.s({ on: [ARM], d: 1, f: v => all(0.052 - arm(v) + 0.02 * lobe(roundArm(v), 0.7), v.y - 1.39), h: 0.0135, c: 0x8a5cf0, gar: 0 });
    o.s({ on: [TORSO], d: 3, thin: true, f: v => { const dx = v.x, dy = v.y - 1.27, r = Math.hypot(dx, dy), a = Math.atan2(dx, dy); return v.z > 0 ? -1 : any(0.05 - r, all(r - 0.06, 0.122 - r, 0.0105 - r * Math.abs(((a / 0.5236) % 1 + 1) % 1 - 0.5) * 0.5236)); }, h: 0.0105, c: 0xfff0a8, k: 'metal' });
    const st = [[0.07, 1.39, 0.02], [-0.045, 1.35, 0.015], [0.02, 1.28, 0.022], [-0.085, 1.24, 0.016], [0.085, 1.2, 0.014], [-0.02, 1.16, 0.016]];
    o.gear.solid(st.flatMap(([x, y, r]) => [o.bar(x - r, y, x + r, y, r * 0.55, 0.0085, 0xffffff, 'metal'), o.bar(x, y - r * 1.2, x, y + r * 1.2, r * 0.55, 0.0085, 0xffffff, 'metal')]), 1);
    o.dye({ on: [SKIRT], f: v => smooth(0.87, 0.842, v.y), c: 0xffd45a });
    crown(o.gear, o.L, 20, (at, a, k, top, lo) => { const s = a > PI ? 1 : -1, y = (top + lo) / 2; return Math.abs(a) < 0.2 ? [] : [blade(at(y - 0.004, a, 0.008), at(y + 0.026, a + s * 0.24, 0.018), outOf(a), 0.0175, k % 2 ? 0xffd45a : 0xffe89a, 'metal', 0.005)]; });
    cuffs(o, 0xffd45a, 'metal'); o.s({ on: [LEG], f: v => band(v.y, 0.29, 0.35), h: 0.009, c: 0xffd45a, k: 'metal', gar: 0 });
  } };

  // ------------------------------------------------------------------ the packs
  // Seen when you carry a backpack you found in the arena, in place of the plain one, and no bigger than it. Built where
  // the plain pack is (the chest bone at 1.24 up): x across the back, y up, back out behind (0.1 to 0.33).
  const box = (x, y, z, w, h, d, c, k, ry, rz, rx) => paint(G.place(G.box(w, h, d), x, y, -z, rx || 0, ry || 0, rz || 0), c, k);
  const sides = n => LV > 1 ? n : Math.max(5, Math.round(n * 0.6));       // (fewer on Fast)
  const tubeX = (x, y, z, r, l, c, k, seg) => paint(G.place(G.cyl(r, r, l, sides(seg || 14)), x, y, -z, 0, 0, PI / 2), c, k);
  const tubeY = (x, y, z, r0, r1, h, c, k, seg, sz) => paint(G.place(G.cyl(r1, r0, h, sides(seg || 12)), x, y, -z, 0, 0, 0, 1, 1, sz || 1), c, k);
  const tubeZ = (x, y, z, r, l, c, k, seg) => paint(G.place(G.cyl(r, r, l, sides(seg || 20)), x, y, -z, PI / 2, 0, 0), c, k);
  const egg = (x, y, z, a, b, c0, c, k) => paint(G.place(G.ball(1, LV > 1 ? 2 : 1), x, y, -z, 0, 0, 0, a, b, c0), c, k);
  const roll = (y, z, r, l, a, b, n) => { const p = []; for (let i = 0; i < n; i++) p.push(tubeX(-l / 2 + (i + 0.5) * l / n, y, z, r * (i % 2 ? 1 : 0.97), l / n, i % 2 ? b : a, 'knit')); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) if (LV > 1 || i < 2) p.push(tubeX(s * (l / 2 + 0.001 * (i + 1)), y, z, r * (0.75 - i * 0.24), 0.002, i % 2 ? a : b, 'knit')); return p; };
  const PK = [];
  PK[1] = { a: 0xd8b070, b: 0xc8402f, make: near => [egg(0, 1.225, 0.2, 0.135, 0.15, 0.088, 0xd8b070, 'cloth'), box(0, 1.2, 0.285, 0.15, 0.13, 0.03, 0xc79a58, 'cloth')].concat(roll(1.4, 0.205, 0.066, 0.27, 0xc8402f, 0xf2e6c8, 9), [box(-0.08, 1.4, 0.205, 0.018, 0.137, 0.137, 0x7a3f22, 'leather'), box(0.08, 1.4, 0.205, 0.018, 0.137, 0.137, 0x7a3f22, 'leather')]) };
  PK[2] = { a: 0xeadfc2, b: 0x3f78d0, make: near => {
    const c = 0xeadfc2, p = [egg(0, 1.215, 0.205, 0.145, 0.153, 0.095, c, 'cloth'), tubeY(0, 1.375, 0.2, 0.085, 0.05, 0.05, 0xdccfae, 'cloth', 14), tubeY(0, 1.41, 0.2, 0.05, 0.095, 0.045, c, 'cloth', 14), tubeY(0, 1.392, 0.2, 0.054, 0.054, 0.014, 0xc8402f, 'knit', 14)];
    for (let i = 0; i < 9; i++) { const a = i / 9 * 2 * PI; p.push(ballAt([Math.sin(a) * 0.078, 1.43, -0.2 + Math.cos(a) * 0.078], 0.02, i % 2 ? c : 0xd9caa4, 'cloth')); }
    p.push(box(0.035, 1.2, 0.291, 0.09, 0.085, 0.014, 0x3f78d0, 'cloth', 0, 0.12), blade([-0.01, 1.12, -0.29], [-0.075, 1.08, -0.275], [0, 0, -1], 0.03, 0xc8402f, 'cloth', 0.004)); return p; } };
  PK[3] = { a: 0xe2b45e, b: 0xd6402f, make: near => {
    const p = []; for (let j = 0; j < 9; j++) { const y = 1.075 + j * 0.032, w = 0.225 + j * 0.0068, d = 0.145 + j * 0.0045; p.push(box(0, y, 0.2, w, 0.026, d, j % 2 ? 0xe8bd68 : 0xcf9a42, 'plain'));
      for (let i = near ? 0 : j % 2; i < 8; i += near ? 1 : 2) p.push(box(-w / 2 + (i + 0.5) * w / 8 + (j % 2 ? 0 : 0.012), y, 0.2 + d / 2, 0.016, 0.03, 0.006, i % 2 ? 0xf5d48c : 0xb98030, 'plain')); }
    p.push(box(0, 1.367, 0.2, 0.292, 0.02, 0.188, 0xf5d48c, 'plain'), egg(0, 1.375, 0.2, 0.135, 0.055, 0.085, 0xf6efdf, 'cloth'));
    for (const x of [-0.08, 0, 0.08]) p.push(box(x, 1.405, 0.2, 0.02, 0.052, 0.13, 0xd6402f, 'cloth')); p.push(tubeX(0, 1.445, 0.2, 0.011, 0.13, 0xb98030, 'plain', 8)); return p; } };
  PK[4] = { a: 0xd2874a, b: 0xffc23c, make: near => {
    const w = 0xd2874a, p = []; for (const s of [-1, 1]) p.push(box(s * 0.125, 1.27, 0.15, 0.022, 0.41, 0.022, w, 'plain'), box(s * 0.125, 1.27, 0.27, 0.018, 0.33, 0.018, w, 'plain')); for (const y of [1.09, 1.25, 1.44]) p.push(box(0, y, 0.15, 0.27, 0.02, 0.018, w, 'plain'));
    for (const s of [-1, 1]) for (const y of [1.11, 1.42]) p.push(box(s * 0.125, y, 0.21, 0.014, 0.014, 0.13, w, 'plain')); p.push(box(0, 1.105, 0.21, 0.25, 0.016, 0.13, 0xb86c34, 'plain'));
    p.push(tubeY(0, 1.13, 0.225, 0.062, 0.062, 0.02, 0xd9a43a, 'metal', 8), tubeY(0, 1.205, 0.225, 0.05, 0.05, 0.13, 0xffcf5a, 'plain', 8), tubeY(0, 1.275, 0.225, 0.064, 0.064, 0.014, 0xd9a43a, 'metal', 8), tubeY(0, 1.305, 0.225, 0.06, 0.014, 0.045, 0xd9a43a, 'metal', 8), tubeY(0, 1.35, 0.225, 0.008, 0.008, 0.06, 0xd9a43a, 'metal', 6));
    for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * 2 * PI; p.push(tubeY(Math.sin(a) * 0.053, 1.205, 0.225 - Math.cos(a) * 0.053, 0.0045, 0.0045, 0.14, 0xb9822a, 'metal', 5)); } p.push(blade([0, 1.17, -0.277], [0, 1.24, -0.277], [0, 0, -1], 0.03, 0xff7a2a, 'plain', 0.003));
    return p.concat(roll(1.43, 0.215, 0.045, 0.23, 0x4f86d8, 0xf2e6c8, 5)); } };
  PK[5] = { a: 0xe03a34, b: 0xf7edd6, make: near => {
    const y = 1.245, p = [tubeZ(0, y, 0.2, 0.15, 0.125, 0xe03a34, 'plain', 26)]; for (const z of [0.145, 0.262]) p.push(tubeZ(0, y, z, 0.158, 0.02, 0xffc23c, 'metal', 26)); p.push(tubeZ(0, y, 0.274, 0.14, 0.008, 0xf7edd6, 'plain', 26), tubeZ(0, y, 0.2785, 0.05, 0.002, 0xe03a34, 'plain', 20), tubeZ(0, y, 0.28, 0.033, 0.002, 0xffc23c, 'plain', 20));
    for (let i = 0; i < 16; i++) { const a = i / 16 * 2 * PI, b = a + PI / 16, r = 0.153; p.push(blade([Math.sin(a) * r, y + Math.cos(a) * r, -0.152], [Math.sin(b) * r, y + Math.cos(b) * r, -0.255], [Math.sin(a), Math.cos(a), 0], 0.01, 0xffffff, 'cloth', 0.004), blade([Math.sin(b) * r, y + Math.cos(b) * r, -0.255], [Math.sin(b + PI / 16) * r, y + Math.cos(b + PI / 16) * r, -0.152], [Math.sin(b), Math.cos(b), 0], 0.01, 0xffffff, 'cloth', 0.004)); }
    for (const s of [-1, 1]) p.push(paint(G.place(G.cyl(0.007, 0.009, 0.25, 7), 0, 1.25, -0.292, 0, 0, s * 0.75), 0xc98a4a, 'plain'), ballAt([-s * 0.085, 1.25 + 0.092, -0.292], 0.015, 0xfff4dc, 'plain'));
    return p; } };
  PK[6] = { a: 0x8f3bd0, b: 0xffc531, make: near => {
    const V0 = 0x9340d6, A = 0xffc531, p = [box(0, 1.2, 0.2, 0.26, 0.235, 0.17, V0, 'plain'), paint(G.place(G.cyl(0.085, 0.085, 0.26, sides(18)), 0, 1.318, -0.2, 0, 0, PI / 2), 0xa854ea, 'plain')];
    for (const x of [-0.125, 0.125]) p.push(paint(G.place(G.cyl(0.0895, 0.0895, 0.018, sides(18)), x, 1.318, -0.2, 0, 0, PI / 2), A, 'metal'), box(x, 1.2, 0.2, 0.018, 0.245, 0.179, A, 'metal'));
    p.push(box(0, 1.318, 0.2, 0.264, 0.014, 0.18, A, 'metal'), box(0, 1.087, 0.2, 0.268, 0.018, 0.18, A, 'metal'), tubeZ(0, 1.3, 0.293, 0.032, 0.014, A, 'metal', 16), tubeZ(0, 1.3, 0.301, 0.018, 0.006, 0x36e6d0, 'metal', 6));
    for (const s of [-1, 1]) for (const t of [-1, 1]) p.push(blade([s * 0.022, 1.2 + t * 0.012, -0.288], [s * 0.095, 1.2 + t * 0.06, -0.288], [0, 0, -1], 0.026, 0xffe08a, 'metal', 0.004)); p.push(tubeZ(0, 1.2, 0.289, 0.017, 0.008, 0xffe08a, 'metal', 10));
    p.push(tubeX(0, 1.442, 0.185, 0.034, 0.24, 0xf7edd6, 'cloth', 12), tubeX(-0.06, 1.442, 0.185, 0.036, 0.018, 0xe03a34, 'cloth', 12), tubeX(0.06, 1.442, 0.185, 0.036, 0.018, 0xe03a34, 'cloth', 12)); for (const s of [-1, 1]) p.push(tubeX(s * 0.122, 1.442, 0.185, 0.038, 0.014, A, 'metal', 12));
    return p; } };
  PK[61] = { a: 0xf0a83c, b: 0xd8342a, make: near => {
    const p = []; for (let j = 0; j < 7; j++) p.push(tubeY(0, 1.075 + j * 0.032, 0.2, 0.102 + j * 0.0055, 0.106 + j * 0.0055, 0.03, j % 2 ? 0xf0a83c : 0xf7cf7a, 'plain', 18, 0.72)); p.push(tubeY(0, 1.295, 0.2, 0.148, 0.148, 0.018, 0xd8342a, 'cloth', 20, 0.7));
    [[-0.075, 1.315, 0.215, 0.041, 0xd8342a], [0.005, 1.325, 0.235, 0.043, 0xe8b02a], [0.08, 1.315, 0.2, 0.04, 0xd8342a], [-0.035, 1.345, 0.17, 0.038, 0xe8b02a], [0.045, 1.35, 0.175, 0.038, 0xd8342a], [0, 1.385, 0.2, 0.036, 0xf06a3a]].forEach(q => p.push(egg(q[0], q[1], q[2], q[3], q[3], q[3], q[4], 'plain')));
    for (const [x, y, z] of [[-0.11, 1.35, 0.18], [0.105, 1.355, 0.215]]) p.push(tubeY(x, y - 0.02, z, 0.01, 0.01, 0.05, 0xfff4dc, 'plain', 7), paint(G.place(new THREE.SphereGeometry(0.031, sides(12), LV > 1 ? 6 : 3, 0, 2 * PI, 0, PI / 2), x, y, -z), 0xe03a34, 'plain'), ballAt([x + 0.008, y + 0.026, -z - 0.012], 0.0065, 0xffffff, 'plain'));
    p.push(paint(new THREE.TorusGeometry(0.12, 0.009, sides(7), sides(18), PI).translate(0, 1.295, -0.2), 0xd2874a, 'plain')); return p; } };
  PK[62] = { a: 0x3f8fe0, b: 0xf6d04a, make: near => {
    const p = [egg(0, 1.23, 0.2, 0.146, 0.18, 0.092, 0x4a98ea, 'cloth'), box(0, 1.355, 0.21, 0.25, 0.05, 0.165, 0xf6d04a, 'leather'), box(0, 1.19, 0.29, 0.15, 0.11, 0.035, 0x2f78cc, 'cloth'), box(0, 1.24, 0.296, 0.156, 0.03, 0.036, 0xf6d04a, 'leather')];
    [[0xe03a34, -0.09], [0xffffff, -0.045], [0xb060e0, 0], [0xff9a3a, 0.045], [0xffffff, 0.09]].forEach(([c, x], i) => p.push(blade([x, 1.325, -0.29], [x + 0.004, 1.255, -0.312], [0, 0, -1], 0.036, c, 'cloth', 0.003)));
    for (const s of [-1, 1]) p.push(box(s * 0.06, 1.3, 0.262, 0.018, 0.12, 0.012, 0x8a3f22, 'leather', 0, 0, 0.3)); p.push(tubeX(0, 1.43, 0.195, 0.044, 0.25, 0xf7edd6, 'cloth', 14)); for (const x of [-0.07, 0.07]) p.push(tubeX(x, 1.43, 0.195, 0.047, 0.016, 0xe03a34, 'leather', 14));
    p.push(tubeZ(0.105, 1.14, 0.27, 0.03, 0.03, 0xffc531, 'metal', 14), tubeZ(0.105, 1.14, 0.287, 0.023, 0.004, 0xffffff, 'plain', 14)); return p; } };

  // ------------------------------------------------------------------ the bows
  // The plain bow's bend, length and grip (items.js), so the string and the hands still meet it, and it still reads as a
  // bow in the hand and on the back. c(t) and r(t): colour and thickness along it, -1 to 1.
  const bowPt = t => [0, t * 0.64, -0.15 * t * t];
  function limbs(col, thick, n, x) {
    const p = [];
    for (let i = 0; i < n; i++) {
      const t0 = -1 + i * 2 / n, t1 = -1 + (i + 1) * 2 / n, a = bowPt(t0), b = bowPt(t1), len = Math.hypot(b[1] - a[1], b[2] - a[2]), t = (t0 + t1) / 2;
      const r = (0.011 + 0.008 * (1 - Math.abs(t))) * thick(t, i);
      p.push(paint(G.place(G.cyl(r, r, len * 1.04, LV > 1 ? 7 : 5, i > 0 && i < n - 1), x || 0, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, Math.atan2(b[2] - a[2], b[1] - a[1]), 0, 0), col(t, i)));
    }
    return p;
  }
  const grip = (c, h) => paint(G.cyl(0.021, 0.021, h || 0.13, sides(8)), c), ring = (t, r, c, h) => { const a = bowPt(t); return paint(G.place(G.cyl(r, r, h || 0.018, sides(9)), 0, a[1], a[2], Math.atan2(-0.3 * t, 0.64), 0, 0), c); };
  const both = fn => [fn(-1), fn(1)].flat();
  const BOW = [];
  BOW[1] = () => limbs((t, i) => hx(i % 4 === 3 ? 0xb8642c : 0xf7b04e), t => 1.05, 20).concat(grip(0xd8552e), both(s => [ring(s * 0.17, 0.0215, 0xd8552e), ring(s * 0.96, 0.0155, 0xd8552e, 0.03)]));
  BOW[2] = () => [-0.013, 0.013].map(x => limbs(() => hx(0xff74bd), () => 0.68, 14, x)).flat().concat(limbs(() => hx(0xee4fa0), () => 0.62, 14), grip(0xffe45c, 0.14), both(s => [0.28, 0.46, 0.64, 0.82].map(t => ring(s * t, 0.0255 - 0.004 * t, 0xffe45c, 0.022))));
  BOW[3] = () => limbs((t, i) => hx(i % 5 === 2 ? 0x6a3f34 : i % 7 === 5 ? 0xf0c078 : 0xffe2a8), t => 1.12, 34).concat(grip(0x3f78d0, 0.15), both(s => [ring(s * 0.14, 0.024, 0xffc531, 0.01), ring(s * 0.95, 0.0165, 0x3f78d0, 0.045), blade([0, s * 0.105, 0.004], [0, s * 0.18, 0.052], [1, 0, 0], 0.024, 0x3f78d0, 0, 0.004)]));
  BOW[4] = () => limbs((t) => mixc(0xf4e8ff, 0x9a5cf4, Math.abs(t) * 1.3), t => 1.1, 22).concat(grip(0xf4e8ff, 0.12), both(s => [0.2, 0.34, 0.48, 0.62, 0.76, 0.9].map((t, i) => { const a = bowPt(s * t), l = 0.05 - 0.006 * i; return blade([0, a[1], a[2] + 0.004], [0, a[1] + s * l * 0.75, a[2] + l], [1, 0, 0], 0.02 - 0.0015 * i, i % 2 ? 0xffffff : 0xc79aff, 0, 0.0055); }).concat(ring(s * 0.115, 0.0245, 0x9a5cf4, 0.012), blade(bowPt(s * 0.97), [0, s * 0.685, -0.14], [1, 0, 0], 0.03, 0xffffff, 0, 0.008))));
  BOW[5] = () => limbs((t) => mixc(0xffc53a, 0xe8861c, Math.abs(t)), t => 1.15, 22).concat(grip(0xc22a22, 0.12), both(s => [0, 1, 2, 3, 4].map(i => { const a = bowPt(s * (0.13 + i * 0.07)), l = 0.15 - i * 0.02; return blade([0, a[1], a[2]], [0, a[1] + s * l * 0.86, a[2] + l * 0.52], [1, 0, 0], 0.038 - i * 0.002, i % 2 ? 0xfff0b0 : 0xffc531, 0, 0.0055); }).concat(ring(s * 0.115, 0.026, 0xfff0b0, 0.014), ballAt([0, s * 0.635, -0.142], 0.021, 0xffc531), blade([0, s * 0.637, -0.128], [0, s * 0.62, -0.095], [1, 0, 0], 0.018, 0xc22a22, 0, 0.007), ring(s * 0.55, 0.019, 0xc22a22, 0.02))));
  BOW[61] = () => limbs((t, i) => hx(0xe0362c), t => 1.12, 20).concat(grip(0x2f2a40, 0.13), both(s => [0.26, 0.36, 0.46, 0.56, 0.66].map((t, i) => ring(s * t, 0.0225 - 0.007 * t, 0xfff0d0, 0.011)).concat(ring(s * 0.12, 0.0245, 0xffc531, 0.016), ring(s * 0.95, 0.0165, 0xffc531, 0.05))));
  BOW[62] = () => limbs((t, i) => i % 2 ? hx(0xff8ad0) : mixc(0x8a6cff, 0x36e6d0, Math.abs(t)), (t, i) => i % 2 ? 1.22 : 1.05, 26).concat(grip(0xf8f6ff, 0.13), both(s => [ring(s * 0.115, 0.0255, 0xffd45a, 0.016), ring(s * 0.95, 0.0165, 0xffd45a, 0.04)].concat([-1, 1].map(k => blade([k * 0.008, s * 0.13, 0.008], [k * 0.034, s * 0.215, 0.03], [0, 0, 1], 0.02, 0xffffff, 0, 0.004)))));

  // ------------------------------------------------------------------ victory moves
  // What the winner does in place of throwing their weapon up. The match is over: nobody is left to be hit or to hide
  // from, and it stops at once when they move, exactly as the plain one does (rig.js's WIN: about 2.9 s, c.winUp how
  // much of it shows). Each: open (hands open), at(t, armed) a pose: h the weapon hand and l the other, right, up and
  // forward from the chest; d which way the weapon points; ln lean forward, tw turn, rl tip; hd the hips' drop, hz back;
  // up how far the head tips back; sh and sd, h and d for a spear, whose butt is three quarters of a metre behind the
  // hand and must stay out of the body. Between the times given it eases from one to the next.
  const key = (t, ks) => { let i = 0; while (i < ks.length - 1 && t > ks[i + 1][0]) i++; if (i >= ks.length - 1) return ks[ks.length - 1][1]; const a = ks[i], b = ks[i + 1], u = smooth(a[0], b[0], t), o = {}; for (const k in a[1]) o[k] = Array.isArray(a[1][k]) ? a[1][k].map((v, j) => lerp(v, b[1][k][j], u)) : lerp(a[1][k], b[1][k], u); return o; };
  const pose = o => { const p = Object.assign({ h: [0.24, -0.3, 0.06], l: [-0.24, -0.3, 0.06], d: [0.35, -0.6, 0.5], ln: 0, tw: 0, rl: 0, hz: 0, hd: 0, up: 0 }, o); p.sh = o.sh || p.h; p.sd = o.sd || p.d; return p; };
  const WINS = [];
  { // Take a Bow: one arm swept wide, the other across the middle, down low, and up again
    const lo = pose({ h: [0.47, -0.02, -0.06], d: [0.92, 0.2, -0.3], sh: [0.56, 0, 0.1], sd: [-0.25, 1, 0.25], l: [0.02, -0.2, 0.21], ln: 0.85, hz: -0.12, hd: 0.04, up: -0.5 }), hi = pose({ h: [0.5, 0.12, 0.08], d: [0.8, 0.55, 0.1], sh: [0.54, 0.05, 0.08], sd: [0.12, 1, 0], l: [-0.5, 0.12, 0.08], ln: -0.06, up: 0.12 });
    WINS[1] = { open: true, at: t => key(t, [[0, hi], [0.45, hi], [1, lo], [1.5, lo], [2.05, hi]]) };
  }
  { // Salute: the weapon upright before the face (empty-handed, a hand to the brow), held, and brought sharply down
    const a = armed => pose({ h: armed ? [0.03, 0.06, 0.27] : [0.13, 0.33, 0.13], d: [0, 1, 0.04], l: [-0.2, -0.34, 0], ln: -0.05, up: 0.05 }), b = pose({ h: [0.42, -0.28, 0.16], d: [0.5, -0.75, 0.42], sh: [0.42, -0.3, 0.2], sd: [0.06, 1, 0.05], l: [-0.2, -0.34, 0], ln: 0.1, up: -0.2 });
    WINS[2] = { open: true, at: (t, armed) => key(t, [[0, a(armed)], [1.35, a(armed)], [1.55, b], [2.1, b]]) };
  }
  { // Open Arms: both arms rise slowly out and up, the head going back, to take it all in
    const a = pose({ h: [0.34, -0.22, 0.12], d: [0.6, -0.4, 0.4], sh: [0.44, -0.2, 0.16], sd: [0.08, 1, 0.05], l: [-0.34, -0.22, 0.12], ln: 0.12, up: -0.2 }), b = pose({ h: [0.56, 0.38, 0], d: [0.45, 0.88, 0], sd: [0.18, 1, 0], l: [-0.56, 0.38, 0], ln: -0.22, up: 0.55 });
    WINS[3] = { open: true, at: t => key(t, [[0, a], [0.35, a], [1.3, b], [2.4, b]]) };
  }
  { // Heartbeat: the free fist beats the chest three times, and on the third the weapon goes up
    const ks = [], out = pose({ h: [0.3, -0.22, 0.14], d: [0.35, -0.5, 0.7], sh: [0.42, -0.2, 0.16], sd: [0.06, 1, 0.05], l: [-0.22, 0.02, 0.36], tw: -0.12, up: -0.1 }), on = pose({ h: [0.3, -0.24, 0.12], d: [0.35, -0.5, 0.7], sh: [0.42, -0.22, 0.16], sd: [0.06, 1, 0.05], l: [-0.03, 0.03, 0.165], tw: 0.1, hd: 0.035, up: -0.18 });
    [0.2, 0.62, 1.04].forEach(t => ks.push([t, out], [t + 0.16, on], [t + 0.2, on])); ks.push([1.62, pose({ h: [0.27, 0.6, 0.14], d: [0.1, 0.98, 0.1], l: [-0.05, 0.03, 0.17], ln: -0.12, up: 0.45 })], [2.4, pose({ h: [0.27, 0.6, 0.14], d: [0.1, 0.98, 0.1], l: [-0.05, 0.03, 0.17], ln: -0.12, up: 0.45 })]);
    WINS[4] = { at: t => key(t, ks) };
  }
  { // Crown the Sky: the weapon drawn in one great circle round and over, then held high in both hands
    const circ = (a, o) => { const p = circ1(a, o); p.sh = [p.h[0], p.h[1], 0.36]; p.sd = [p.d[0], p.d[1], 0]; return p; };
    const circ1 = (a, o) => pose(Object.assign({ h: [0.12 + 0.42 * Math.sin(a), 0.16 + 0.42 * Math.cos(a), 0.2], d: [Math.sin(a), Math.cos(a), 0.25], l: [-0.34, -0.12, 0.1], tw: 0.35 * Math.sin(a - 0.5), rl: 0.12 * Math.sin(a), up: 0.12 }, o));
    const top = pose({ h: [0.05, 0.61, 0.2], d: [0, 1, -0.08], sh: [0.05, 0.56, 0.28], sd: [0, 1, -0.3], l: [-0.05, 0.59, 0.2], ln: -0.16, up: 0.6 });
    WINS[5] = { at: t => key(t, [[0, circ(2.1)], [0.25, circ(2.1)], [0.5, circ(3.5, { h: [-0.05, -0.24, 0.3] })], [0.75, circ(4.7, { h: [-0.22, 0.16, 0.26] })], [1.0, circ(6.0)], [1.25, circ(7.2)], [1.6, top], [2.5, top]]) };
  }
  { // Howl: down on bent knees, a hand to the mouth, then the head thrown back to call the whole forest
    const a = pose({ h: [0.3, -0.26, 0.2], d: [0.5, -0.45, 0.6], sh: [0.44, -0.1, 0.24], sd: [0.1, 1, -0.1], l: [-0.1, 0.1, 0.24], ln: 0.45, hd: 0.13, up: -0.35 }), b = pose({ h: [0.42, -0.14, -0.06], d: [0.75, 0.15, -0.2], sh: [0.48, -0.1, 0.12], sd: [0.1, 1, 0.05], l: [-0.085, 0.36, 0.17], ln: -0.24, hd: 0.05, up: 0.85 });
    WINS[61] = { open: true, at: t => key(t, [[0, a], [0.4, a], [0.95, b], [2.4, b]]) };
  }
  const WL = 12;       // (the grip along a weapon: rig.js's LG, off)
  Locker.win = function (c, cls, rest, out) {
    const W = c.worn && WINS[c.worn.victory];
    if (!W) { c.winHd = null; c.winOpen = false; return false; }
    const armed = cls !== 'fist' && cls !== 'item', o = W.at(c.winT, armed), w = c.winUp, h = cls === 'spear' ? o.sh : o.h, d = cls === 'spear' ? o.sd : o.d, l = Math.hypot(d[0], d[1], d[2]);
    const to = [h[0], h[1], h[2], d[0] / l, d[1] / l, d[2] / l, o.tw, o.ln, 0, o.l[0], o.l[1], o.l[2], 0, 0, 0, o.hz, o.hd, 0.03, -0.03, 0.09, o.rl, 0, 0];
    for (let i = 0; i < to.length; i++) out[i] = lerp(rest[i], to[i], w);
    if (rest[WL] > 0.5 && w > 0.5) out[WL] = 0;
    c.winHd = o.up; c.winOpen = !!W.open;
    return true;
  };

  // ------------------------------------------------------------------ on a contender
  // what c wears, when a match is made (match.js): a bot nothing; you alone, what is in your Locker; online, everybody as
  // their look says (HK.lookOf's `gear`, the end of the line `lk`; yours as you sent it), whoever is looking: the Locker
  // itself is only for those who may see it, and only they can send anything. parse() turns numbers it doesn't know to 0
  const NONE = { outfit: 0, pack: 0, bow: 0, victory: 0 };
  Locker.dress = function (c, p) { c.worn = p.bot ? NONE : kit.parse(p.local && M.mode !== 'online' ? kit.wire() : p.look && p.look.gear || ''); };
  Locker.wire = () => kit.wire();
  // the look with an outfit's own colours and none of the extras it covers (the free look itself is left alone)
  const yours = (look, o) => !!(o.band && look.wear);
  function under(look, o) {
    const L = Object.assign({}, look, OFF);
    for (const k in o.look) if (k.slice(0, 4) !== 'wear' || !yours(look, o)) L[k] = k === 'wear' ? o.look[k] : hx(o.look[k]);
    return L;
  }
  function gearUp(geo, L, o, lv, own) {
    LV = lv; const near = lv > 0, gear = new Gear(), src = new Source(geo);
    // (how far forward the chest is at x, y: where a brooch or a badge goes)
    const front = (x, y) => { let z = 0; for (const t of src.tris(TORSO)) for (const v of t) if (Math.abs(v.x - x) < 0.045 && Math.abs(v.y - y) < 0.045) z = Math.max(z, v.z); return z || 0.12; };
    // (exactly how far forward it is there; and a small flat bar lying on it from one place to another, h off it)
    const on = (x, y) => { let z = 0; for (const [a, b, c] of src.tris(TORSO)) { const D = (b.y - c.y) * (a.x - c.x) + (c.x - b.x) * (a.y - c.y); if (Math.abs(D) < 1e-9) continue; const u = ((b.y - c.y) * (x - c.x) + (c.x - b.x) * (y - c.y)) / D, w = ((c.y - a.y) * (x - c.x) + (a.x - c.x) * (y - c.y)) / D; if (u > -0.01 && w > -0.01 && u + w < 1.01) z = Math.max(z, u * a.z + w * b.z + (1 - u - w) * c.z); } return z || front(x, y); };
    const bar = (x0, y0, x1, y1, w, h, c, k) => { const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, d = Math.max(0, on(mx, my) - (on(x0, y0) + on(x1, y1)) / 2) + h; return blade([x0, y0, on(x0, y0) + d], [x1, y1, on(x1, y1) + d], [mx * 2.5, 0, 1], w, c, k, 0.005); };
    // (far off, what is on the arms and legs is only a colour: their own triangles are small enough to carry it)
    const limb = g => !lv && (g === ARM || g === LEG);
    const s = x => {
      const l = x.on.filter(limb), rest = x.on.filter(g => !limb(g));
      if (l.length) dye(geo, { on: l, f: v => 0.5 + x.f(v) * 60, c: v => shade(typeof x.c === 'function' ? x.c(v) : hx(x.c), x.t ? x.t(v) : 1).clone(), k: x.k });
      if (rest.length) shell(gear, src, lv, Object.assign({}, x, { on: rest }), L.hairStyle === 1);
    };
    o.make({ s, front, bar, dye: x => dye(geo, x), gear, near, lv, L, yours: own });
    src.settle(); src.bare();
    return join(geo, gear);
  }
  function packUp(geo, P) { LV = lite() ? 1 : 2; const gear = new Gear(); gear.solid(P.make(LV > 1), 1); return join(geo, gear); }
  Locker.body = function (scene, c) {
    const w = c.worn, o = w && O[w.outfit], P = w && PK[w.pack];
    if (!o && !P) return B.make(scene, c.look);
    const L = o ? under(c.look, o) : c.look, body = B.make(scene, L), mk = body.mk;
    const own = o && yours(c.look, o);
    if (o) gearUp(body.lo.geometry, L, o, 0, own);
    body.mk = (q, part) => {
      const m = mk(q, part);
      if (part === 'pack') { if (P) { packUp(m.geometry, P); m.castShadow = true; } }
      else if (o) gearUp(m.geometry, L, o, q ? lite() ? 1 : 2 : 0, own);
      return m;
    };
    if (P) { body.pkOwn = true; body.pkA = hx(P.a); body.pkB = hx(P.b); }
    return body;
  };
  // a dressed contender's detailed body takes longer to make than a plain one, so they are made during the countdown, one
  // at a time, not as somebody first comes near
  HK.on('matchStart', () => {
    const id = M.id, l = M.chars.filter(c => c.worn && (c.worn.outfit || c.worn.pack));
    const next = () => {
      if (M.id !== id || !l.length || (M.phase !== 'count' && M.phase !== 'play')) return;
      const c = l[0], b = c.body;
      if (b) { if (!b.hi && c.worn.outfit) { b.hi = b.mk(1); b.hi.visible = false; } l.shift(); }
      setTimeout(next, 250);
    };
    if (l.length) setTimeout(next, 600);
  });
  // the bows in view this frame: one instanced mesh a kind, made the first time (and again, with more or fewer sides, when
  // the graphics setting changes), and one for all those farther off, a bow in its kind's main colour
  const bows = {}, FARBOW = 'far', FAR = { bow: () => lite() ? 12 : 26 }, TINT = { 1: 0xf29a3e, 2: 0xff74bd, 3: 0xffae70, 4: 0xb482ff, 5: 0xf9a01e, 61: 0xe5533f, 62: 0x9a90ee };
  let bowMat = null;
  function bowMesh(no) {
    if (!bowMat) bowMat = new THREE.MeshLambertMaterial({ vertexColors: true });
    LV = no === FARBOW ? 0 : lite() ? 1 : 2;
    const m = new THREE.InstancedMesh(G.merge(no === FARBOW ? limbs(() => hx(0xffffff), () => 1.15, 8) : BOW[no]()), bowMat, 24);
    m.count = 0; m.frustumCulled = false; m.castShadow = true; m.matrixAutoUpdate = false; m.userData.lv = LV;
    return m;
  }
  Locker.bow = function (c, type, m) {
    let no = type === 'bow' && c.worn ? c.worn.bow : 0;
    if (!BOW[no]) return false;
    const e = m.elements, q = HK.Game.camera.position, d = FAR.bow(), tint = hx(TINT[no]);
    const far = (e[12] - q.x) ** 2 + (e[13] - q.y) ** 2 + (e[14] - q.z) ** 2 > d * d;
    if (far) no = FARBOW;
    let im = bows[no];
    if (im && !far && im.userData.lv !== (lite() ? 1 : 2)) { HK.Game.scene.remove(im); im.geometry.dispose(); im.dispose(); im = null; }
    if (!im) { im = bows[no] = bowMesh(no); HK.Game.scene.add(im); }
    if (im.count < 24) { if (far) { im.setColorAt(im.count, tint); im.instanceColor.needsUpdate = true; } im.setMatrixAt(im.count++, m); }
    im.visible = true; im.instanceMatrix.needsUpdate = true;
    return true;
  };
  // the graphics setting changed (perhaps by itself, in the middle of a match, because this computer was slow): what
  // was made for the old one is made again as it is next drawn
  { const apply = HK.Game.applyQuality; HK.Game.applyQuality = function () {
    const was = lite(); apply.apply(this, arguments); if (lite() === was) return;
    for (const c of M.chars) { const b = c.body; if (!b || !c.worn) continue; for (const k of ['hi', 'pk']) if (b[k] && (k === 'hi' ? c.worn.outfit : c.worn.pack)) { b.scene.remove(b[k]); b[k].geometry.dispose(); b[k] = null; } }
  }; }
  { const begin = HK.Items.beginDraw; HK.Items.beginDraw = function () { for (const k in bows) { bows[k].count = 0; bows[k].visible = false; } begin.apply(this, arguments); }; }

  // ------------------------------------------------------------------ the Locker's preview: you, as you chose in Your look
  const stage = (function () {
    let scene = null, cam = null, who = null, body = null, bow = null, slot = 'outfit', kept = [], wasNo = false, t0 = 0, string = null;
    const TILE = new THREE.Color(0xb9c2a6), V = () => new THREE.Vector3(), OFF0 = V(), m = new THREE.Matrix4(), e0 = V();
    // the bodies made: the last two, as the small pictures take turns with the big one
    function drop(b) { for (const x of [b.lo, b.hi, b.pk]) if (x) { scene.remove(x); x.geometry.dispose(); } b.mat.dispose(); b.skel.dispose(); }
    function bodyFor(w) {
      for (const k of kept) for (const x of [k.b.hi, k.b.pk]) x.visible = false;
      let k = kept.find(q => q.w === w);
      if (k) kept.splice(kept.indexOf(k), 1);
      else {
        const b = Locker.body(scene, who), i = B.list.indexOf(b); if (i >= 0) B.list.splice(i, 1);
        b.hi = b.mk(1); b.pk = b.mk(1, 'pack'); b.lo.visible = false; k = { w, b };
        if (kept.length > 1) drop(kept.shift().b);
      }
      kept.push(k); k.b.hi.visible = true; return k.b;
    }
    function dropBow() { if (bow) { scene.remove(bow); bow.geometry.dispose(); bow.dispose(); bow = null; } }
    return {
      thumbYaw: 0.45, sway: { bow: 0.55, victory: 0.6 },
      setup(R) {
        const g = HK.Game.renderer; R.outputEncoding = g.outputEncoding; R.toneMapping = g.toneMapping; R.toneMappingExposure = 1.05;
        wasNo = !!HK.Game.noDraw; HK.Game.noDraw = true;          // (the forest behind waits: one picture at a time)
        scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(24, 1, 0.1, 30);
        scene.add(new THREE.HemisphereLight(0xdfeaff, 0x8a7a62, 0.62)); const s = new THREE.DirectionalLight(0xfff0d8, 1.05); s.position.set(-2, 3, 3.2); scene.add(s); const b = new THREE.DirectionalLight(0xbcd4ff, 0.4); b.position.set(2.5, 2, -3); scene.add(b);
      },
      free() { for (const k of kept) drop(k.b); kept.length = 0; body = null; dropBow(); if (string) { scene.remove(string); string.geometry.dispose(); string.material.dispose(); string = null; } if (scene) scene.traverse(o => { if (o.dispose && o.isLight) o.dispose(); }); scene = who = null; HK.Game.noDraw = wasNo; },
      show(k, sl) {
        slot = sl; t0 = performance.now();
        const L = HK.settings.look, w = [k.outfit, k.pack, HK.lookStr(L)].join();
        if (!who) {
          const f = W0(); who = new HK.Char('locker', { name: '', color: M.COLORS[0], look: L }); who.reset(f.x, f.y, f.z, 0);
        }
        who.worn = k; who.hasPack = slot === 'pack' || k.pack > 0 && slot === 'outfit'; who.arrowsN = 0;
        who.reset(who.pos.x, who.pos.y, who.pos.z, 0); who.item = slot === 'bow' ? 'bow' : slot === 'victory' ? 'sword' : null; who.hasPack = slot === 'pack' || (k.pack > 0 && slot === 'outfit');
        for (let i = 0; i < 50; i++) { who.stillT = who.lookStillT = 0; who.animate(1 / 30); }          // (settled, and not in the middle of a stretch)
        body = bodyFor(w);
        dropBow(); if (slot === 'bow' || slot === 'victory') { bow = slot === 'bow' && k.bow && BOW[k.bow] ? bowMesh(k.bow) : new THREE.InstancedMesh(slot === 'bow' ? plainBow() : plainSword(), bowMat || (bowMat = new THREE.MeshLambertMaterial({ vertexColors: true })), 1); bow.castShadow = false; scene.add(bow); }
      },
      draw(R, sl, yaw, aspect, thumb) {
        const c = who, f = c.fr;
        c.winUp = 0; c.winT = -1;
        if (slot === 'victory') victory(c, thumb);
        else c.animate(thumb ? 0 : 1 / 60);
        if (!body) return;
        c.pos.y = c.pos.y; body.pk.visible = !!c.hasPack; B.pose(body, c, OFF0); body.sphere.center.copy(c.J.chest);
        // a plain pack is balls drawn by rig.js; here the same shapes, once
        if (plain) plain.visible = false;
        if (c.hasPack && !(c.worn && PK[c.worn.pack])) { if (!plain || plain.parent !== scene) { plain = new THREE.Mesh(plainPack(), new THREE.MeshLambertMaterial({ vertexColors: true })); plain.matrixAutoUpdate = false; scene.add(plain); } plain.visible = true; plain.matrix.makeBasis(e0.copy(f.cr).negate().clone(), f.cu, f.cf).setPosition(c.J.chest); plain.matrixWorldNeedsUpdate = true; }
        if (bow) {
          B.handAt(body, c.wp.pos.distanceToSquared(c.J.haR) < 1e-6 ? -1 : 1, B.SEAT, c.look.hand, e0);
          m.makeRotationFromQuaternion(c.wp.quat).setPosition(e0.add(c.wp.pos).addScaledVector(c.wp.dir, c.wp.sl)); bow.setMatrixAt(0, m); bow.count = 1; bow.instanceMatrix.needsUpdate = true;
          if (!string) { string = new THREE.Mesh(G.cyl(0.003, 0.003, 1.28, 4), new THREE.MeshBasicMaterial({ color: 0xd8cfb8 })); string.matrixAutoUpdate = false; scene.add(string); }
          string.matrix.copy(m).multiply(new THREE.Matrix4().makeTranslation(0, 0, -0.15)); string.matrixWorldNeedsUpdate = true;
        }
        if (string) string.visible = slot === 'bow';
        if (thumb && slot === 'bow') {          // a small picture: the bow alone, close to and slanting, on a light ground
          m.makeRotationX(0.72).setPosition(c.pos.x, c.pos.y + 1, c.pos.z); bow.setMatrixAt(0, m); string.matrix.copy(m).multiply(new THREE.Matrix4().makeTranslation(0, 0, -0.15));
          const off = scene.children.filter(o => o.visible && !o.isLight && o !== bow && o !== string); for (const o of off) o.visible = false;
          scene.background = TILE; cam.aspect = aspect; cam.updateProjectionMatrix(); cam.position.set(c.pos.x + 1.75, c.pos.y + 1.17, c.pos.z + 0.13); cam.lookAt(c.pos.x, c.pos.y + 1.17, c.pos.z + 0.13); R.render(scene, cam);
          scene.background = null; for (const o of off) o.visible = true; return;
        }
        // where to look: the whole of them, or their back for a pack, or the bow
        const wide = aspect < 0.8 ? 0.8 / aspect : 1, P = c.pos, back = slot === 'pack';
        let h = thumb ? 0.94 : 0.97, d = (thumb ? 4.7 : 4.95) * wide, y = yaw;
        if (back) { h = 1.24; d = 2.3 * wide; y = yaw + PI - 0.9; }
        else if (slot === 'bow') { d = (thumb ? 3.1 : 3.6) * wide; y = yaw + 0.85; }
        else if (slot === 'victory') { h = 1.38; d = 7.2 * wide; }
        cam.aspect = aspect; cam.updateProjectionMatrix();
        const hold = slot === 'bow' ? 0.8 : 0, X = P.x + hold * (c.wp.pos.x - P.x), Z = P.z + hold * (c.wp.pos.z - P.z); if (hold) h = c.wp.pos.y - P.y + 0.04;
        cam.position.set(X + Math.sin(y) * d, P.y + h + 0.22, Z + Math.cos(y) * d); cam.lookAt(X, P.y + h, Z);
        R.render(scene, cam);
      },
      peek: () => ({ scene, who, body, bow })
    };
    // the winner's move, over and over (rig.js works it out for a winner; here they are one for the length of a drawing)
    function victory(c, thumb) {
      const ph = M.phase, w = M.winner; M.phase = 'end'; M.winner = c.id;
      const run = (t, dt) => { c.winS = 1; c.winT = Math.max(0.001, t - dt); c.winK = 1; c.moveAmt = 0; c.animate(dt); };
      if (thumb) { const T = [1.2, 1.25, 1.0, 1.9, 1.85, 1.9][[1, 2, 3, 4, 5, 61].indexOf(c.worn.victory)] || 0.7; for (let i = 0; i < 24; i++) run(T, 1 / 60); }
      else { const now = performance.now(), dt = Math.min(0.05, (now - (c.vAt || now)) / 1000); c.vAt = now; c.vT = ((c.vT || 0) + dt) % 3.9; if (dt > 0) run(c.vT, dt); }
      M.phase = ph; M.winner = w;
    }
    function W0() { const k = HK.World.marks[0]; return { x: k.x, y: k.y, z: k.z }; }
    function plainBow() {
      const p = [], n = 8, c = 0x4f3826;
      for (let i = 0; i < n; i++) { const a = bowPt(-1 + i * 2 / n), b = bowPt(-1 + (i + 1) * 2 / n), r = 0.011 + 0.008 * (1 - Math.abs(-1 + (i + 0.5) * 2 / n)); p.push(paint(G.place(G.cyl(r, r, Math.hypot(b[1] - a[1], b[2] - a[2]) * 1.04, 6), 0, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, Math.atan2(b[2] - a[2], b[1] - a[1]), 0, 0), c)); }
      p.push(paint(G.cyl(0.021, 0.021, 0.13, 7), 0x3d2c22)); return G.merge(p);
    }
    function plainSword() { const b = (y, w, l, d, c) => paint(G.place(G.box(w, l, d), 0, y, 0), c); return G.merge([paint(G.place(G.ball(0.027, 1), 0, -0.145, 0), 0x6d747c), b(-0.04, 0.03, 0.18, 0.034, 0x3d2c22), b(0.07, 0.03, 0.028, 0.24, 0x6d747c), b(0.475, 0.009, 0.78, 0.052, 0xb9c0c8), paint(G.place(new THREE.ConeGeometry(0.037, 0.09, 4), 0, 0.905, 0, 0, PI / 4, 0, 0.26, 1, 1), 0xb9c0c8)]); }
    function plainPack() { const s = (x, y, z, a, b, c, h) => paint(G.place(new THREE.SphereGeometry(1, 14, 9), x, y, z, 0, 0, 0, a, b, c), h); return G.merge([s(0, 0.02, -0.2, 0.15, 0.2, 0.1, 0x5a4630), s(0, 0.16, -0.205, 0.142, 0.075, 0.095, 0x46331f), s(0, -0.06, -0.3, 0.085, 0.07, 0.035, 0x35261a)]); }
  })();
  let plain = null;

  // ------------------------------------------------------------------ words
  const DESC = {
    outfit: [
      'A pale race band round the chest, striped in orange, with bands to match at the wrists and knees.',
      'A boatman’s jersey in blue and white stripes, with a red kerchief knotted in front.',
      'A bright blue coat crossed over in front and edged in white, with a white sash and tall russet boots.',
      'A coat in straw gold, padded in thick rows against the cold, with red cuffs and hem.',
      'Three layers of petals over each shoulder and a rose pinned at the breast.',
      'A short cloak in three tongues of flame, from red to yellow, down to the belt behind.',
      'Pale steel, front and back, each with a yellow bolt down it. Blue shoulders and steel shins.',
      'An ice-blue coat with white fur at the neck, wrists, hem and boots, and a cap edged in fur.',
      'Rows of golden scales front and back, golden forearms and shins, and a red sash. Bareheaded, a red headband too.',
      'Rows of silver-white feathers over the shoulders and down the arms, and three plumes at the back of the head.',
      'A cloak in the colours of the northern lights, ribbon over ribbon, on white armour. A star at the clasp and a crown of ice.',
      'A golden breastplate with a rising sun, a red cape edged in gold, layered shoulders and a crown of rays.'
    ],
    pack: [
      'A sand-coloured pack with a red and cream striped blanket rolled on top.',
      'A pale canvas sack tied at the neck with red cord, with a blue patch on the back.',
      'A square woven basket with a cloth over the top, tied down with red bands.',
      'A wooden carrying frame with a brass lantern in it and a blue bedroll on top. The lantern gives no light.',
      'A red marching drum with gold rims, laced in white, its two sticks crossed on the skin.',
      'A violet travelling chest bound in gold, with a jewelled clasp and a rolled map on top.'
    ],
    bow: [
      'Honey-coloured peeled willow with darker rings along it, bound in orange.',
      'Three pink reeds bound side by side with yellow cord.',
      'Creamy birch flecked with dark bark, a blue grip and small blue horns either side of it.',
      'White at the grip and frosty violet at the tips, with a row of icicles along each limb.',
      'Golden limbs with a hawk’s wing spread either side of a red grip and a hawk’s head at each tip.'
    ],
    victory: [
      'One arm swept wide, the other across the middle, a deep bow, and up again.',
      'Your weapon upright before your face, or a hand to your brow, held, then brought sharply down.',
      'Both arms rise slowly out and up and your head goes back.',
      'Your fist beats your chest three times, then your weapon goes up.',
      'Your weapon draws one great circle and ends high overhead in both hands.'
    ]
  };
  const say = {
    outfit: 'Goes over the clothes you chose in Your look. Your face, hair and scarf or hood stay, and your own contender colour still shows.',
    pack: 'Shows when you carry a backpack you found in the arena.', bow: 'Shows on any bow while you carry it.', victory: 'What you do when you are the last one standing.'
  };

  // ------------------------------------------------------------------ earned looks: from what you do in matches
  const n = name => kit ? kit.counter(name) : 0, earn = (slot, no, name, rarity, desc, how, of, at) => ({ slot, no, name, rarity, desc, how, of, at });
  const EARNED = [
    earn('outfit', 61, 'Old Campaigner', 'uncommon', 'A coat patched together from many others, no two patches side by side the same, and one forearm bandaged.', 'Finish 40 matches. Leaving early does not count.', 40, () => n('played')),
    earn('outfit', 62, 'Unbroken', 'epic', 'One arm in steel bands from the shoulder to the wrist, and a badge of crossed blades.', 'Parry 100 swings.', 100, () => n('parries')),
    earn('outfit', 63, 'Last Light', 'legendary', 'A coat dyed like a sunset, violet to gold and set with stars, a rayed sun on the back and a golden laurel.', 'Win 25 matches with six or more contenders.', 25, () => n('bigWins')),
    earn('pack', 61, 'Forager’s Harvest', 'rare', 'A round basket heaped with apples and two redcaps peeping out.', 'Eat 80 things in matches.', 80, () => n('ate')),
    earn('pack', 62, 'Long Road', 'epic', 'A blue pack hung with five pennants, with a gold compass and a rolled map.', 'Cover 60 kilometres in matches.', 60, () => Math.floor(n('metres') / 1000)),
    earn('bow', 61, 'Tally Bow', 'epic', 'Red lacquer with ten pale rings cut into it, five to a limb.', 'Fell 60 contenders.', 60, () => n('felled')),
    earn('bow', 62, 'Night’s End', 'legendary', 'Violet to sea blue, wound with pink, with white feathers at a white grip.', 'Win 8 matches with six or more contenders where you felled at least 4 of them.', 8, () => n('hardWins')),
    earn('victory', 61, 'Howl', 'rare', 'Down on bent knees, then your head goes back to call the whole forest.', 'Win 5 matches with six or more contenders.', 5, () => n('bigWins'))
  ];
  // the match just over, for this player: once each, when they go out or win (match.js's own tally)
  let told = null;
  function tally(win) {
    const m = M.mine, me = M.me; if (!m || !me || told === m || !kit) return; told = m;
    const many = M.chars.length >= 6;
    kit.count('played'); if (m.parries) kit.count('parries', m.parries); if (m.ate) kit.count('ate', m.ate); if (m.dist >= 1) kit.count('metres', Math.round(m.dist)); if (me.kills) kit.count('felled', me.kills);
    if (win && many) { kit.count('bigWins'); if (me.kills >= 4) kit.count('hardWins'); }
  }
  const endCard = () => document.querySelector('#end .card');
  HK.on('died', () => tally(false));
  HK.on('matchEnd', (w, mine) => { if (mine) { tally(true); kit.won(endCard()); } });
  HK.on('matchStart', () => kit.lost());

  let kit = null;
  kit = KIT.create({
    game: 'hemlock', store: 'hemlock:locker',
    slots: [
      { id: 'outfit', key: 'o', label: 'Outfits', plain: 'Your own clothes', plainDesc: say.outfit },
      { id: 'pack', key: 'p', label: 'Backpacks', plain: 'Plain pack', plainDesc: say.pack },
      { id: 'bow', key: 'b', label: 'Bows', plain: 'Plain bow', plainDesc: say.bow },
      { id: 'victory', key: 'v', label: 'Victory moves', plain: 'Weapon high', plainDesc: say.victory }
    ],
    desc: DESC, earned: EARNED, THREE: () => THREE, stage,
    button(open) {
      const look = document.getElementById('lookBox'); if (!look) return null;
      const row = document.createElement('div'), b = document.createElement('button');
      row.className = 'rowb'; row.style.marginTop = '4px'; b.type = 'button'; b.className = 'btn'; b.id = 'btnLocker'; b.textContent = 'Locker'; b.onclick = () => { if (HK.Sfx) { HK.Sfx.unlock(); HK.Sfx.play('ui'); } open(); };
      row.appendChild(b); look.parentNode.insertBefore(row, look); return row;
    },
    theme: {
      bg: 'rgba(8,11,7,.84)', panel: '#171e14', tile: '#222b1c', ink: '#f1ecdd', dim: '#bdb9a6', line: 'rgba(241,236,221,.2)', acc: '#8fae5a', 'acc-ink': '#141a0e', r: '6px',
      stage: 'radial-gradient(circle at 50% 36%,#66715a,#2a3322 80%)', title: "'Cinzel','Trajan Pro',Georgia,serif", font: "'Barlow Condensed','Arial Narrow',system-ui,sans-serif"
    },
    es: ES()
  });
  Locker.kit = kit; Locker.tally = tally;
  Locker.parts = { O, PK, BOW, WINS, shell, Source, bowMesh, packUp, FAR };       // (for tests)
  HK.Locker = Locker;

  function ES() {
    return {
      'Outfits': 'Atuendos', 'Backpacks': 'Mochilas', 'Bows': 'Arcos', 'Victory moves': 'Gestos de victoria',
      'Your own clothes': 'Tu propia ropa', 'Plain pack': 'Mochila sencilla', 'Plain bow': 'Arco sencillo', 'Weapon high': 'Arma en alto',
      [say.outfit]: 'Va sobre la ropa que elegiste en Tu aspecto. Tu cara, tu pelo y tu bufanda o capucha se quedan, y tu color de contendiente se sigue viendo.',
      [say.pack]: 'Se ve cuando llevas una mochila que encontraste en la arena.', [say.bow]: 'Se ve en cualquier arco mientras lo llevas.', [say.victory]: 'Lo que haces cuando eres la última persona en pie.',
      'Trail Runner': 'Corredor de senderos', 'Ferry Hand': 'Barquero', 'River Walker': 'Caminante del río', 'Harvest Coat': 'Abrigo de cosecha', 'Rose Ranger': 'Guardabosques de la rosa', 'Ember Cloak': 'Capa de brasas',
      'Storm Hunter': 'Cazatormentas', 'Frost Wanderer': 'Errante de la escarcha', 'Golden Tracker': 'Rastreador dorado', 'Silver Heron': 'Garza plateada', 'Aurora Warden': 'Guardián de la aurora', 'Sunfire Regent': 'Regente del fuego solar',
      'Rolled Blanket': 'Manta enrollada', 'Canvas Sack': 'Saco de lona', 'Wicker Basket': 'Cesta de mimbre', 'Lantern Frame': 'Armazón con farol', 'Marching Drum': 'Tambor de marcha', 'Gilded Traveler': 'Viajero dorado',
      'Willow Switch': 'Vara de sauce', 'Reed Bow': 'Arco de juncos', 'Birch Longbow': 'Arco largo de abedul', 'Frostwood Bow': 'Arco de madera helada', 'Golden Hawk': 'Halcón dorado',
      'Take a Bow': 'Reverencia', 'Salute': 'Saludo', 'Open Arms': 'Brazos abiertos', 'Heartbeat': 'Latido', 'Crown the Sky': 'Coronar el cielo',
      'Old Campaigner': 'Veterano de mil batallas', 'Unbroken': 'Inquebrantable', 'Last Light': 'Última luz', 'Forager’s Harvest': 'Cosecha silvestre', 'Long Road': 'Largo camino', 'Tally Bow': 'Arco de la cuenta', 'Night’s End': 'Fin de la noche', 'Howl': 'Aullido',
      [DESC.outfit[0]]: 'Una banda de carrera clara alrededor del pecho, con rayas naranjas, y bandas a juego en muñecas y rodillas.',
      [DESC.outfit[1]]: 'Una camiseta de barquero a rayas azules y blancas, con un pañuelo rojo anudado por delante.',
      [DESC.outfit[2]]: 'Un abrigo azul vivo cruzado por delante y ribeteado de blanco, con faja blanca y botas altas rojizas.',
      [DESC.outfit[3]]: 'Un abrigo color paja, acolchado en gruesas franjas contra el frío, con puños y bajo rojos.',
      [DESC.outfit[4]]: 'Tres capas de pétalos sobre cada hombro y una rosa prendida en el pecho.',
      [DESC.outfit[5]]: 'Una capa corta en tres lenguas de fuego, del rojo al amarillo, que por detrás llega al cinturón.',
      [DESC.outfit[6]]: 'Acero claro por delante y por detrás, con un rayo amarillo en cada lado. Hombros azules y espinilleras de acero.',
      [DESC.outfit[7]]: 'Un abrigo azul hielo con piel blanca en el cuello, las muñecas, el bajo y las botas, y un gorro ribeteado de piel.',
      [DESC.outfit[8]]: 'Hileras de escamas doradas por delante y por detrás, antebrazos y espinillas dorados, y una banda roja. Con la cabeza descubierta, también una cinta roja.',
      [DESC.outfit[9]]: 'Hileras de plumas blancas y plateadas sobre los hombros y los brazos, y tres plumas en la parte de atrás de la cabeza.',
      [DESC.outfit[10]]: 'Una capa con los colores de la aurora boreal, cinta sobre cinta, encima de una armadura blanca. Una estrella en el broche y una corona de hielo.',
      [DESC.outfit[11]]: 'Una coraza dorada con un sol naciente, una capa roja ribeteada de oro, hombreras en capas y una corona de rayos.',
      [DESC.pack[0]]: 'Una mochila color arena con una manta de rayas rojas y crema enrollada encima.',
      [DESC.pack[1]]: 'Un saco de lona clara atado con un cordón rojo, con un parche azul en la espalda.',
      [DESC.pack[2]]: 'Una cesta cuadrada tejida, tapada con una tela y sujeta con cintas rojas.',
      [DESC.pack[3]]: 'Un armazón de madera con un farol de latón dentro y una manta azul encima. El farol no da luz.',
      [DESC.pack[4]]: 'Un tambor rojo de marcha con aros dorados y cordones blancos, con las dos baquetas cruzadas sobre el parche.',
      [DESC.pack[5]]: 'Un cofre de viaje violeta con cantos dorados, un broche con una gema y un mapa enrollado encima.',
      [DESC.bow[0]]: 'Sauce pelado color miel con anillos más oscuros, envuelto en naranja.',
      [DESC.bow[1]]: 'Tres juncos rosas atados juntos con cordón amarillo.',
      [DESC.bow[2]]: 'Abedul color crema con motas de corteza oscura, empuñadura azul y un cuernecillo azul a cada lado.',
      [DESC.bow[3]]: 'Blanco en la empuñadura y violeta escarcha en las puntas, con una hilera de carámbanos en cada pala.',
      [DESC.bow[4]]: 'Palas doradas con un ala de halcón desplegada a cada lado de una empuñadura roja y una cabeza de halcón en cada punta.',
      [DESC.victory[0]]: 'Un brazo abierto, el otro sobre la cintura, una gran reverencia y arriba otra vez.',
      [DESC.victory[1]]: 'El arma recta ante la cara, o la mano en la frente; se mantiene y baja de golpe.',
      [DESC.victory[2]]: 'Los dos brazos se abren y suben despacio, y la cabeza se echa hacia atrás.',
      [DESC.victory[3]]: 'El puño golpea el pecho tres veces y luego el arma sube.',
      [DESC.victory[4]]: 'El arma traza un gran círculo y acaba en alto, en las dos manos.',
      'A coat patched together from many others, no two patches side by side the same, and one forearm bandaged.': 'Un abrigo hecho con retazos de muchos otros, sin dos parches juntos iguales, y un antebrazo vendado.',
      'One arm in steel bands from the shoulder to the wrist, and a badge of crossed blades.': 'Un brazo con bandas de acero del hombro a la muñeca y una insignia de hojas cruzadas.',
      'A coat dyed like a sunset, violet to gold and set with stars, a rayed sun on the back and a golden laurel.': 'Un abrigo teñido como una puesta de sol, de violeta a oro, con estrellas, un sol con rayos en la espalda y un laurel dorado.',
      'A round basket heaped with apples and two redcaps peeping out.': 'Una cesta redonda repleta de manzanas, con dos setas rojas asomando.',
      'A blue pack hung with five pennants, with a gold compass and a rolled map.': 'Una mochila azul con cinco banderines, una brújula dorada y un mapa enrollado.',
      'Red lacquer with ten pale rings cut into it, five to a limb.': 'Laca roja con diez anillos claros grabados, cinco en cada pala.',
      'Violet to sea blue, wound with pink, with white feathers at a white grip.': 'De violeta a azul mar, envuelto en rosa, con plumas blancas junto a una empuñadura blanca.',
      'Down on bent knees, then your head goes back to call the whole forest.': 'Te agachas con las rodillas dobladas y luego echas la cabeza atrás para llamar a todo el bosque.',
      'Finish 40 matches. Leaving early does not count.': 'Termina 40 partidas. Salir antes no cuenta.',
      'Parry 100 swings.': 'Desvía 100 golpes.',
      'Win 25 matches with six or more contenders.': 'Gana 25 partidas con seis contendientes o más.',
      'Eat 80 things in matches.': 'Come 80 cosas en partidas.',
      'Cover 60 kilometres in matches.': 'Recorre 60 kilómetros en partidas.',
      'Fell 60 contenders.': 'Abate a 60 contendientes.',
      'Win 8 matches with six or more contenders where you felled at least 4 of them.': 'Gana 8 partidas con seis contendientes o más en las que hayas abatido al menos a 4.',
      'Win 5 matches with six or more contenders.': 'Gana 5 partidas con seis contendientes o más.'
    };
  }
})();
