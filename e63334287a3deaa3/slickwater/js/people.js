/* Grand Burglary: the people who are looked at closely: the player (player.js), whoever is part of a job (actors.js) and
   the player's outfits (../locker.js). Not the crowd (peds.js has its own, cheaper, instanced people).
   SW.people = { Geo, model(spec), rig(model), walk(pose, phase, speed, t), still(pose, t), show(rig, pose, k), stride(rig, pose, phase, speed, len, k, dt), hands(rig, thing) }

   A person is ../../modelkit.js's MK.human: one skinned mesh, 17 joints, one draw call, in the city's own material
   (SW.R.vc), feet on y = 0, facing +z, about 1.8 m tall. High uses detail 1, Low and phones detail 0.

   model(spec) makes the shape once; rig(model) makes a body that wears it, with its own joints. Every shape made with the
   same `build` fits the same joints, so clothes can be changed by swapping rig.mesh.geometry. spec:
     skin, hair, style ('short', 'bun' ... modelkit's), beard 0..1, build { ... } (modelkit's), detail
     top ('long' sleeves or 'tee'), slen (m, a tee's sleeve), bottom ('pants' or 'shorts'), socks { c, h }
     c { top, sleeve, collar, cuff, legs, shoe, sole, glove }   a colour is '#hex', a SW.PAL key, or [either, a SW.R.SURF kind]
     draw(S), hat { draw(S), whole, top }                      clothes in detail, and what is on the head
   whole takes the place of the head; top flattens the hair under a hat. S, all in metres on the person standing still:
     S.paint(parts, planes, colour)  cuts the surface along the planes [nx, ny, nz, d] (inside: n . p > d) and paints what is
                                  inside them all. parts: 'top sleeve collar cuff legs shoe sole glove', '' for skin and hair. The cut is exact, and
                                  bends with the body, so stripes and pictures need no geometry of their own.
     S.band(parts, y0, y1, colour)     a stripe all the way round
     S.shape(parts, dir, points, colour)     a convex [x, y] outline on the front (dir 1) or the back (-1)
     S.seam(parts, colour, w)      a stripe down the outside of an arm or a leg
     S.scale(triangles, x, z)      makes what paint() returned thinner or thicker round its limb
     S.z(x, y, dir)                how far out the clothes are there, to stand something on them
     S.add(bone, fn(geo))          a solid piece that moves with a joint: a modelkit bone, 'body' (bends with the back) or 'skirt' (with the legs)
     S.head(y, out, front)         the outline of the head at a height from its middle, out metres further, as [x, z] points; S.HY: that middle */
(function () {
  'use strict';
  const SW = window.SW, MK = window.MK, H = 1.76;
  const HEAD = 1.34, HY = (0.934 + 0.045 * (HEAD - 1)) * H, ARM = 0.207, LEG = 0.093;        // how far out an arm and a leg hang
  const A = SW.people = { H: H };
  const lin = {}, colOf = (h) => lin[h] || (lin[h] = SW.lin(SW.PAL[h] || h)), arr = (h) => { const c = colOf(typeof h === 'string' ? h : h[0]); return [c.r, c.g, c.b]; };

  // ---- a small builder for flat-faced shapes. A colour is '#hex', a palette key, or [either, 'surface'] (render.js, SW.R.SURF)
  function Geo() { this.p = []; this.c = []; this.s = []; this.m = null; }
  A.Geo = Geo;
  Geo.prototype.tri = function (a, b, c, col) {
    const surf = typeof col === 'string' ? 0 : SW.R.SURF[col[1]] || 0, k = colOf(typeof col === 'string' ? col : col[0]), e = this.m && this.m.elements;
    [a, b, c].forEach((q) => {
      let x = q[0], y = q[1], z = q[2];
      if (e) { const X = x, Y = y, Z = z; x = e[0] * X + e[4] * Y + e[8] * Z + e[12]; y = e[1] * X + e[5] * Y + e[9] * Z + e[13]; z = e[2] * X + e[6] * Y + e[10] * Z + e[14]; }
      this.p.push(x, y, z); this.c.push(k.r, k.g, k.b); this.s.push(surf);
    });
    return this;
  };
  // everything fn adds is turned (radians, Y then X then Z), sized (k, or [x, y, z]) and moved
  Geo.prototype.at = function (x, y, z, rx, ry, rz, fn, k) {
    const was = this.m, m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0, 'YXZ')); if (k) m.scale(new THREE.Vector3(k[0] || k, k[1] || k, k[2] || k)); m.setPosition(x, y, z);
    this.m = was ? was.clone().multiply(m) : m; fn(this); this.m = was; return this;
  };
  // two rings of [x, z] points joined up, and closed at both ends unless open
  Geo.prototype.rings = function (a, y0, b, y1, col, open) {
    const n = a.length, P = (r, y) => [r[0], y, r[1]];
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; this.tri(P(a[i], y0), P(b[j], y1), P(a[j], y0), col); this.tri(P(a[i], y0), P(b[i], y1), P(b[j], y1), col); }
    if (!open) for (let i = 1; i < n - 1; i++) { this.tri(P(b[0], y1), P(b[i + 1], y1), P(b[i], y1), col); this.tri(P(a[0], y0), P(a[i], y0), P(a[i + 1], y0), col); }
    return this;
  };
  // a box with its upright edges cut by ch, y0 to y1; the top may be another size (tw, td) and off centre (ox, oz)
  Geo.prototype.box = function (cx, y0, cz, w, d, y1, ch, col, tw, td, ox, oz) {
    tw = tw === undefined ? w : tw; td = td === undefined ? d : td; ox = ox || 0; oz = oz || 0;
    const ring = (W, D, C, x, z) => [[-W / 2 + C, -D / 2], [W / 2 - C, -D / 2], [W / 2, -D / 2 + C], [W / 2, D / 2 - C], [W / 2 - C, D / 2], [-W / 2 + C, D / 2], [-W / 2, D / 2 - C], [-W / 2, -D / 2 + C]].map((q) => [q[0] + x, q[1] + z]);
    return this.rings(ring(w, d, ch, cx, cz), y0, ring(tw, td, ch * Math.min(tw / w, td / d), cx + ox, cz + oz), y1, col);
  };
  // a round (n-sided) solid from [radius, y] pairs, bottom to top; sz stretches it along z
  Geo.prototype.turn = function (cx, cz, prof, n, col, sz) {
    const ring = (r) => { const o = []; r = Math.max(1e-4, r); for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * Math.PI * 2; o.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r * (sz || 1)]); } return o; };
    for (let k = 0; k < prof.length - 1; k++) this.rings(ring(prof[k][0]), prof[k][1], ring(prof[k + 1][0]), prof[k + 1][1], col, true);
    const a = ring(prof[0][0]), ya = prof[0][1], b = ring(prof[prof.length - 1][0]), yb = prof[prof.length - 1][1];
    for (let i = 1; i < n - 1; i++) { this.tri([a[0][0], ya, a[0][1]], [a[i][0], ya, a[i][1]], [a[i + 1][0], ya, a[i + 1][1]], col); this.tri([b[0][0], yb, b[0][1]], [b[i + 1][0], yb, b[i + 1][1]], [b[i][0], yb, b[i][1]], col); }
    return this;
  };
  // a flat shape on a plane z, seen from +z (dir 1) or -z (dir -1). pts [x, y] round a convex outline
  Geo.prototype.flat = function (pts, z, col, dir) {
    let ar = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; ar += a[0] * b[1] - b[0] * a[1]; }
    const P = (ar > 0) === (dir > 0) ? pts : pts.slice().reverse(), V = (q) => [q[0], q[1], z];
    for (let i = 1; i < P.length - 1; i++) this.tri(V(P[0]), V(P[i]), V(P[i + 1]), col);
    return this;
  };
  // the same, seen from both sides
  Geo.prototype.card = function (pts, col, col2) { return this.flat(pts, 0.004, col, 1).flat(pts, -0.004, col2 || col, -1); };
  Geo.prototype.build = function () {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('surf', new THREE.BufferAttribute(new Uint8Array(this.s), 1)); g.computeVertexNormals(); g.computeBoundingSphere(); return g;
  };
  Geo.prototype.mesh = function () { const m = new THREE.Mesh(this.build(), SW.R.vc); m.castShadow = true; m.receiveShadow = false; return m; };

  // ---- the person
  const BI = {}; if (MK) MK.bones.forEach((n, i) => { BI[n] = i; });
  const smooth = (a, b, v) => { const t = SW.sat((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const BUILD = { shoulder: 1.17, chest: 1.14, waist: 1.15, hip: 1.06, arm: 1.22, leg: 1.08, head: HEAD, hand: 1.18, foot: 1.12 };
  /* modelkit bakes colours in, with soft shade where parts meet. Each part is given a made-up colour here, whose green
     says which part it is and whose red comes back as the shade. */
  const PARTS = ['top', 'sleeve', 'collar', 'cuff', 'legs', 'shoe', 'sole', 'glove'], tag = {}; PARTS.forEach((n, i) => { tag[n] = [1, 0.2 + i * 0.05, 0.123]; });
  const partOf = (r, g, b) => { if (r <= 0 || Math.abs(b / r - 0.123) > 1e-4) return ''; const i = (g / r - 0.2) / 0.05, k = Math.round(i); return Math.abs(i - k) < 0.01 && PARTS[k] || ''; };
  const mixV = (a, b, t) => {
    const w = {}; let n; for (let i = 0; i < 4; i++) { if (a.w[i]) w[a.b[i]] = (w[a.b[i]] || 0) + a.w[i] * (1 - t); if (b.w[i]) w[b.b[i]] = (w[b.b[i]] || 0) + b.w[i] * t; }
    n = Object.keys(w).sort((x, y) => w[y] - w[x]).slice(0, 4); let sum = 0; n.forEach((k) => { sum += w[k]; }); const m = (p, q) => p.map((v, i) => v + (q[i] - v) * t);
    return { p: m(a.p, b.p), n: m(a.n, b.n), c: m(a.c, b.c), b: [0, 1, 2, 3].map((i) => +(n[i] || 0)), w: [0, 1, 2, 3].map((i) => (n[i] === undefined ? 0 : w[n[i]] / sum)) };
  };
  /* modelkit's fingers are straight. Here they are rolled in towards the palm, a loose fist: everything below the knuckles
     is bent round a circle on the inner side. */
  const FIST = { y: 0.046, thumb: 0.0255, r: 0.0098 };      // the knuckles below the wrist, where the thumb starts, the circle (all in hand sizes)
  const fist = (v, wrist) => {
    const k = BUILD.hand * H, d = wrist * H - FIST.y * k - v.p[1], s = v.p[0] > 0 ? -1 : 1; if (!(v.b[0] === BI.haL || v.b[0] === BI.haR)) return;
    if (v.p[2] > FIST.thumb * k) { const t = Math.max(0, d + 0.024 * k); v.p[0] += s * t * 0.55; v.p[2] -= t * 0.4; return; }      // the thumb lies over them
    if (d <= 0) return; const x0 = s * (0.004 * k - ARM), R = FIST.r * k, u = (v.p[0] - x0) * s - d * 0.2, a = Math.min(d / R, 3.4), c = Math.cos(a), q = Math.sin(a);
    v.p[0] = x0 + s * (R - (R - u) * c); v.p[1] = wrist * H - FIST.y * k - (R - u) * q; v.n = [v.n[0] * c + s * v.n[1] * -q, v.n[1] * c + s * v.n[0] * q, v.n[2]];
  };
  const copyV = (v) => ({ p: v.p.slice(), n: v.n, c: v.c, b: v.b, w: v.w });
  // which joints a point of a solid piece follows
  const BIND = {
    body: (x, y) => { y /= H; const J = [0.525, 0.6, 0.69]; if (y < J[0] + 0.035) return [BI.hips, 1]; if (y < J[1] + 0.025) { const t = smooth(J[0] + 0.035, J[1] + 0.025, y); return [BI.hips, 1 - t, BI.spine, t]; } const t = smooth(J[1] + 0.025, J[2] + 0.03, y); return [BI.spine, 1 - t, BI.chest, t]; },
    skirt: (x, y) => { const t = 0.85 * smooth(0.98, 0.74, y), l = smooth(-0.1, 0.1, x); return [BI.hips, 1 - t, BI.thL, t * l, BI.thR, t * (1 - l)]; }
  };
  function Sheet(T) {
    this.T = T; this.HY = HY;
  }
  Sheet.prototype = {
    pick(parts) { const w = parts.split(' '); return (t) => !t.solid && w.indexOf(t.part) >= 0; },
    paint(parts, planes, col, ok) {
      const pick = typeof parts === 'string' ? this.pick(parts) : (t) => parts.indexOf(t) >= 0, keep = [], got = [];
      this.T.forEach((t) => {
        if (!pick(t) || (ok && !ok(t))) { keep.push(t); return; }
        let poly = t.v; const out = [];
        for (const pl of planes) {
          const d = poly.map((v) => pl[0] * v.p[0] + pl[1] * v.p[1] + pl[2] * v.p[2] - pl[3]), a = [], b = []; if (d.every((q) => q >= -1e-7)) continue; if (d.every((q) => q <= 1e-7)) { out.push(poly); poly = null; break; }
          for (let i = 0; i < poly.length; i++) { const j = (i + 1) % poly.length; (d[i] >= 0 ? a : b).push(poly[i]); if ((d[i] >= 0) !== (d[j] >= 0)) { const m = mixV(poly[i], poly[j], d[i] / (d[i] - d[j])); a.push(m); b.push(m); } }
          if (b.length > 2) out.push(b); poly = a.length > 2 ? a : null; if (!poly) break;
        }
        const fan = (p, into, c) => { for (let i = 1; i < p.length - 1; i++) into.push({ v: [copyV(p[0]), copyV(p[i]), copyV(p[i + 1])], part: t.part, col: c, solid: false }); };
        if (!poly) { keep.push(t); return; } out.forEach((p) => fan(p, keep, t.col)); fan(poly, got, col === undefined ? t.col : col);
      });
      this.T.length = 0; keep.forEach((t) => this.T.push(t)); got.forEach((t) => this.T.push(t)); return got;
    },
    band(parts, y0, y1, col) { return this.paint(parts, [[0, 1, 0, y0], [0, -1, 0, -y1]], col); },
    shape(parts, dir, pts, col) {
      let ar = 0; pts.forEach((a, i) => { const b = pts[(i + 1) % pts.length]; ar += a[0] * b[1] - b[0] * a[1]; }); const P = ar > 0 ? pts : pts.slice().reverse();
      return this.paint(parts, P.map((a, i) => { const b = P[(i + 1) % P.length], n = [a[1] - b[1], b[0] - a[0]], l = Math.hypot(n[0], n[1]) || 1; return [n[0] / l, n[1] / l, 0, (n[0] * a[0] + n[1] * a[1]) / l]; }), col,
        (t) => { const a = t.v[0].p, b = t.v[1].p, c = t.v[2].p; return ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) * dir > 0; });
    },
    seam(parts, col, w) { const x = parts.indexOf('legs') >= 0 ? LEG : ARM; for (let s = -1; s <= 1; s += 2) this.paint(parts, [[0, 0, 1, -w], [0, 0, -1, -w], [s, 0, 0, x]], col); },
    scale(tris, kx, kz) { tris.forEach((t) => t.v.forEach((v) => { const x = Math.sign(v.p[0]) * (t.part === 'legs' || t.part === 'shoe' ? LEG : ARM); v.p[0] = x + (v.p[0] - x) * kx; v.p[2] *= kz === undefined ? kx : kz; })); return tris; },
    // cloth that something longer covers: gone, so a bent knee can't come through it
    hide(parts, y0, y1) { const keep = this.T.filter((t) => t.solid || parts.split(' ').indexOf(t.part) < 0 || !t.v.every((v) => v.p[1] > y0 && v.p[1] < y1)); this.T.length = 0; keep.forEach((t) => this.T.push(t)); },
    z(x, y, dir) {
      let best = 0; this.T.forEach((t) => {
        if (t.solid || (t.part !== 'top' && t.part !== 'legs')) return; const a = t.v[0].p, b = t.v[1].p, c = t.v[2].p, d = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); if (Math.abs(d) < 1e-12) return;
        const u = ((x - a[0]) * (c[1] - a[1]) - (y - a[1]) * (c[0] - a[0])) / d, w = ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])) / d; if (u < -1e-6 || w < -1e-6 || u + w > 1 + 1e-6) return;
        const z = a[2] + u * (b[2] - a[2]) + w * (c[2] - a[2]); if (z * dir > best * dir) best = z;
      }); return best;
    },
    add(bone, fn) {
      const g = new Geo(), f = BIND[bone] || (() => [BI[bone], 1]); fn(g, this);
      for (let i = 0; i < g.p.length / 9; i++) {
        const V = [0, 1, 2].map((k) => { const q = (i * 3 + k) * 3, p = g.p.slice(q, q + 3), w = f(p[0], p[1], p[2]), v = { p: p, n: null, c: g.c.slice(q, q + 3), b: [0, 0, 0, 0], w: [0, 0, 0, 0] }; for (let j = 0; j < w.length; j += 2) { v.b[j / 2] = w[j]; v.w[j / 2] = w[j + 1]; } return v; });
        const a = V[0].p, b = V[1].p, c = V[2].p, u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(n[0], n[1], n[2]) || 1; V.forEach((v) => { v.n = n.map((q) => q / l); });
        this.T.push({ v: V, part: 'solid', col: null, surf: g.s[i * 3], solid: true });
      }
      return this;
    },
    // the outline of modelkit's head (its headPoint) without the face
    head(y, out, front, n) {
      const k = HEAD * H, up = y > 0, y0 = SW.clamp(y / (up ? 0.0605 * k : 0.066 * k), -0.98, 0.98), r = Math.sqrt(1 - y0 * y0), full = up ? Math.pow(r, -0.24) : 1, dn = Math.max(0, -y0), o = [];
      const w = 0.0395 * k * full * r * (1 - 0.36 * dn * dn) + out, f = 0.049 * k * full * r * (1 - 0.1 * dn * dn) + out + (front || 0), b = 0.049 * k * full * r * 1.06 * (1 - 0.45 * smooth(0.1, 0.95, dn)) + out;
      n = n || 12; for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); o.push([c * w, s * (s > 0 ? f : b)]); } return o;
    },
    // a cap: a crown that follows the head from y (from its middle), and a peak
    cap(col, peak, y) { y = y === undefined ? 0.03 : y; this.add('head', (g) => g.at(0, HY, 0, -0.06, 0, 0, () => { const Y = [y, y + 0.03, 0.09, 0.122, 0.142]; for (let i = 0; i < 4; i++) g.rings(this.head(Y[i], 0.02), Y[i], i === 3 ? this.head(0.124, 0.004).map((q) => [q[0] * 0.5, q[1] * 0.5]) : this.head(Y[i + 1], 0.02), Y[i + 1], col, i > 0 && i < 3); g.at(0, y, 0.105, 0.14, 0, 0, () => g.box(0, 0, 0.045, 0.15, 0.13, 0.014, 0.05, peak || col)); })); }
  };

  const plain = (h, d) => (h ? h : d);
  /* The shape of somebody, ready for rig() (or for another rig of the same build). Throw it away with .dispose(). */
  A.model = (spec) => {
    const c = spec.c || {}, hat = spec.hat || {}, det = spec.detail === undefined ? (SW.low ? 0 : 1) : spec.detail, skin = arr(spec.skin || 'skinB'), col = { top: c.top || 'accent', legs: c.legs || 'clothF', shoe: c.shoe || 'tyre', sole: c.sole || 'clothE' };
    col.sleeve = c.sleeve || col.top; col.collar = c.collar || col.top; col.cuff = plain(c.cuff, col.sleeve); col.glove = c.glove;
    const r = MK.human({
      h: H, detail: det, skin: skin, build: Object.assign({}, BUILD, spec.build), hair: { style: hat.top ? 'buzz' : spec.style || 'short', color: arr(spec.hair || 'ink') }, face: { eyes: '#14202a', beard: spec.beard || 0, brow: 0.05 },
      top: { kind: spec.top || 'long', c: tag.top, sleeve: tag.sleeve, trim: tag.collar, cuff: c.cuff ? tag.cuff : null, tuck: !!spec.tuck, slen: spec.slen ? spec.slen / H : 0.1 }, bottom: { kind: spec.bottom || 'pants', c: tag.legs, len: 0.2, flare: 1.02 },
      socks: spec.socks ? { c: arr(spec.socks.c), h: spec.socks.h } : null, shoes: { c: tag.shoe, sole: tag.sole, lace: tag.sole, high: 0.7 }, gloves: c.glove ? tag.glove : null, mat: SW.R.vc
    });
    const G = r.mesh.geometry, a = G.attributes, ix = G.index.array, T = [], at = (q, i, n) => Array.prototype.slice.call(q.array, i * n, i * n + n);
    for (let i = 0; i < ix.length; i += 3) {
      const k = ix[i] * 3, C = a.color.array, part = partOf(C[k], C[k + 1], C[k + 2]);
      const v = [0, 1, 2].map((j) => { const q = ix[i + j]; return { p: at(a.position, q, 3), n: at(a.normal, q, 3), c: at(a.color, q, 3), b: at(a.skinIndex, q, 4), w: at(a.skinWeight, q, 4) }; });
      const p = v.map((q) => q.p), ux = p[1][0] - p[0][0], uy = p[1][1] - p[0][1], uz = p[1][2] - p[0][2], wx = p[2][0] - p[0][0], wy = p[2][1] - p[0][1], wz = p[2][2] - p[0][2]; if (Math.hypot(uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx) < 1e-9) continue;
      if (!spec.tuck && part === 'legs' && p.every((q) => q[1] > 0.93)) continue;            // under the jacket, where it could only poke through
      if (hat.whole && v.every((q) => q.b[0] === BI.head && q.w[0] > 0.999)) continue;
      v.forEach((q) => fist(q, r.J.wrist));
      if (part) v.forEach((q) => { q.c = [q.c[0], q.c[0], q.c[0]]; }); T.push({ v: v, part: part, col: null, solid: false });
    }
    G.dispose();
    const S = new Sheet(T); if (spec.draw) spec.draw(S); if (hat.draw) hat.draw(S);
    const n = T.length * 3, P = new Float32Array(n * 3), N = new Float32Array(n * 3), K = new Float32Array(n * 3), F = new Uint8Array(n), I = new Uint16Array(n * 4), W = new Float32Array(n * 4); let i = 0;
    T.forEach((t) => {
      const q = t.solid ? null : t.col || (t.part ? col[t.part] : null), k = q ? arr(q) : null, f = t.solid ? t.surf : q && typeof q !== 'string' ? SW.R.SURF[q[1]] || 0 : 0;
      t.v.forEach((v) => { P.set(v.p, i * 3); N.set(v.n, i * 3); const s = k && !t.part ? 1 : v.c; K.set(k ? k.map((m, j) => m * (s === 1 ? 1 : s[j])) : v.c, i * 3); F[i] = f; I.set(v.b, i * 4); W.set(v.w, i * 4); i++; });
    });
    const g = new THREE.BufferGeometry(), B = (x, k) => new THREE.BufferAttribute(x, k); g.setAttribute('position', B(P, 3)); g.setAttribute('normal', B(N, 3)); g.setAttribute('color', B(K, 3)); g.setAttribute('surf', B(F, 1)); g.setAttribute('skinIndex', B(I, 4)); g.setAttribute('skinWeight', B(W, 4));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, H * 0.5, 0), H * 0.95);
    return { geo: g, base: r, tris: T.length, dispose() { g.dispose(); if (r.mesh.skeleton.dispose) r.mesh.skeleton.dispose(); } };
  };
  /* A body to wear it: modelkit's rig (g, B, mesh ... MK.pose and MK.reach take it) with joints of its own. */
  A.rig = (model, mat) => {
    const b = model.base, r = { g: new THREE.Group(), B: {}, H: b.H, J: b.J, hipY: b.hipY, thigh: b.thigh, shin: b.shin, cur: {} }, sk = b.mesh.skeleton;
    r.root = b.root.clone(true); r.root.traverse((o) => { if (o.isBone) { r.B[o.name] = o; o.rotation.set(0, 0, 0); } }); r.B.hips.position.y = b.hipY; r.g.add(r.root);
    r.mesh = new THREE.SkinnedMesh(model.geo, mat || SW.R.vc); r.g.add(r.mesh); r.mesh.bind(new THREE.Skeleton(MK.bones.map((n) => r.B[n]), sk.boneInverses), new THREE.Matrix4()); r.mesh.boundingSphere = model.geo.boundingSphere; r.mesh.castShadow = true;
    r.dispose = () => { r.mesh.skeleton.dispose(); };
    return r;
  };

  // ---- moving
  const zero = (P) => { for (const k in P) P[k] = 0; return P; };
  A.still = (P, t) => MK.idle(zero(P), t);
  A.walk = (P, phase, speed, t) => {
    if (speed < 0.05) return A.still(P, t);
    const m = SW.sat(speed / 0.9), q = A._q = MK.idle(zero(A._q || {}), t); MK.stride(zero(P), phase, speed);
    for (const k in q) if (m < 1) P[k] = SW.lerp(q[k], P[k] || 0, m);
    return P;
  };
  // the foot joints: MK.pose only turns them one way, stride() turns them freely
  A.show = (r, P, k) => { if (r.feet && r.feet.on) { r.feet.on = false; r.B.ftL.rotation.set(0, 0, 0); r.B.ftR.rotation.set(0, 0, 0); r.B.knL.rotation.set(0, 0, 0); r.B.knR.rotation.set(0, 0, 0); r.cur.up = 0; } MK.pose(r, P, k); };

  /* Walking on the real ground. modelkit's cycle says how the body, arms and head move; the legs are worked out from where
     the feet stand. A foot that is down keeps its place in the world while the body goes over it (it rolls up on to the toe
     and nothing else), then it swings to where the next step will land. So nothing slides at any speed, in a turn, starting
     or stopping. Phase 0 is the left foot touching down and PI the right one: the moments player.js calls its steps. Put r.g
     in its place first. `len`: m travelled in a whole cycle. Every number that shapes the walk is here. */
  const W = A.gait = {
    v: [1.35, 2.2, 5.6],              // m/s: slow walk, walk, run; each list below has its value at these speeds
    duty: [0.55, 0.51, 0.29],         // part of the cycle a foot is down
    front: [0.36, 0.33, 0.22],        // m, the ankle ahead of the body at touchdown
    drop: [0.032, 0.038, 0.055],       // m, the hips below standing height
    bob: [0.016, 0.02, 0.026],        // m, up and down (a run is highest between steps, a walk over the standing foot)
    side: [0.085, 0.08, 0.055],       // m, each foot from the middle line
    heel: [0.24, 0.16, 0.0],          // rad, toes up at touchdown
    toe: [0.62, 0.7, 0.75],           // rad, heel up as the foot leaves
    lift: [0.05, 0.05, 0.12],        // m, how high the foot swings
    early: [0.7, 0.7, 0.5],             // 1: highest half way through the swing, less: sooner, so a runner's heel comes up behind and the knee stays low
    rise: [0.45, 0.45, 0.8],          // how gently it leaves and lands (1: a plain arch, less: steeper at both ends)
    land: [0.93, 0.93, 1],            // of the swing: from here the foot goes straight down
    leave: 0.04,                      // of the swing: until here it goes straight up
    maxLeg: 0.992,                    // of its full length: a knee never locks straight
    far: 0.56, turn: 1.0,             // m, rad: a standing foot this far behind the body, or turned this far from it, steps early
    settle: 0.24, near: 0.07,         // s, m: standing, a foot further than this from its place takes a small step there
    warp: 1.3,                        // m in one frame: a jump, not a step
    walkY: 0.04, kerbY: 0.15, kerbW: 0.36   // m, the drawn ground (stream.js): pavements and lots, the lip along the road
  };
  const at = (L, v) => (v <= W.v[1] ? SW.lerp(L[0], L[1], SW.sat((v - W.v[0]) / (W.v[1] - W.v[0]))) : SW.lerp(L[1], L[2], SW.sat((v - W.v[1]) / (W.v[2] - W.v[1]))));
  // how high the ground is drawn
  const road = (x, z) => SW.city.surface(x, z) === 'road';
  A.ground = (x, z) => {
    if (!SW.city || road(x, z)) return 0; const s = SW.city.surface(x, z), k = W.kerbW;
    return s === 'walk' && (road(x + k, z) || road(x - k, z) || road(x, z + k) || road(x, z - k)) ? W.kerbY : W.walkY;
  };
  const under = (x, z, yaw) => { const s = Math.sin(yaw), c = Math.cos(yaw); return Math.max(A.ground(x, z), A.ground(x + s * 0.225, z + c * 0.225), A.ground(x - s * 0.08, z - c * 0.08)); };      // the whole sole
  const newFoot = () => ({ down: true, x: 0, z: 0, yaw: 0, h: 0, pitch: 0, y: 0, x0: 0, z0: 0, yaw0: 0, h0: 0, p0: 0, y0: 0, bump: 0, from: 0, q: 0, t: 0, ax: 0, ay: 0, az: 0 });
  const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), v4 = new THREE.Vector3(), m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), q3 = new THREE.Quaternion(), e1 = new THREE.Euler(0, 0, 0, 'YXZ');
  const basis = (m, a, b) => { a.normalize(); b.addScaledVector(a, -a.dot(b)).normalize(); v4.crossVectors(a, b); return m.makeBasis(a, b, v4); };
  A.stride = (r, P, phase, speed, len, k, dt) => {
    MK.pose(r, P, k);
    const F = r.feet || (r.feet = { on: false, L: newFoot(), R: newFoot(), x: 0, z: 0, dx: 0, dz: 1, v: 0, ph: 0, g: 0 }), g = r.g, sole = r.J.ankle * r.H, toe = 0.21, back = -0.072;
    g.updateWorldMatrix(true, false);
    const M = g.matrixWorld.elements, bx = M[12], bz = M[14], yaw = Math.atan2(M[8], M[10]), mx = bx - F.x, mz = bz - F.z, md = Math.sqrt(mx * mx + mz * mz), fresh = !F.on || md > W.warp;
    F.x = bx; F.z = bz; F.on = true;
    if (fresh) { F.v = speed; F.g = A.ground(bx, bz); } else F.v = SW.damp(F.v, speed, 14, dt);
    if (!fresh && md > 1e-3 && speed > 0.1) { F.dx = mx / md; F.dz = mz / md; } else if (fresh) { F.dx = Math.sin(yaw); F.dz = Math.cos(yaw); }
    const v = F.v, duty = at(W.duty, v), front = at(W.front, v), moving = speed > 0.15, rx = Math.cos(yaw), rz = -Math.sin(yaw), side = moving ? at(W.side, v) : LEG;
    const turn = fresh ? 0 : SW.clamp((phase - F.ph) / (Math.PI * 2), 0, 0.5); F.ph = phase; let wide = 0;       // how much of a cycle since the last frame
    for (let s = 1; s >= -1; s -= 2) {                      // the left foot, then the right
      const f = s > 0 ? F.L : F.R, o = s > 0 ? F.R : F.L; let u = -1, tx, tz, p = ((phase / (Math.PI * 2) + (s > 0 ? 0 : 0.5)) % 1 + 1) % 1;
      const hx = bx + rx * side * s, hz = bz + rz * side * s;                // under this hip
      if (fresh) { f.down = true; f.x = hx; f.z = hz; f.yaw = yaw; f.h = under(hx, hz, yaw); f.pitch = 0; f.t = 0; }
      const lx = f.x - hx, lz = f.z - hz, away = Math.sqrt(lx * lx + lz * lz), twist = Math.abs(SW.angDiff(f.yaw, yaw));
      if (moving) {
        const stuck = away > W.far || twist > W.turn;
        if (f.down && (p >= duty || stuck) && !(p < duty && !o.down)) { f.down = false; f.from = p < duty || p > duty + 0.12 ? p : duty; f.q = p - f.from - turn; lift(f, hx + F.dx * (front + (1 - p) * len), hz + F.dz * (front + (1 - p) * len)); }
        if (!f.down && f.t > 0 && p >= duty) { f.t = 0; f.from = Math.min(p, 0.9); f.q = p - f.from - turn; hold(f); }       // it was settling: go on from there
        if (!f.down && f.t > 0) tidy(f, hx, hz, yaw, dt);
        else if (!f.down) {
          // how far round the swing is; it ends when the phase comes round to this foot's touchdown
          const span = 1 - f.from, q = f.q += turn;
          const gone = q - span; u = Math.min(1, q / span);
          tx = hx + F.dx * (front - Math.min(gone, 0.3) * len); tz = hz + F.dz * (front - Math.min(gone, 0.3) * len);
          if (gone >= 0) { f.down = true; f.x = tx; f.z = tz; f.yaw = yaw; f.h = under(tx, tz, yaw); }
        }
        if (f.down) { const w = SW.sat(p / duty), to = w < 0.2 ? at(W.heel, v) * (1 - w / 0.2) : -at(W.toe, v) * Math.pow(SW.sat((w - 0.45) / 0.55), 1.6); f.pitch += SW.clamp(to - f.pitch, -14 * dt, 14 * dt); }
      } else {
        // standing: a foot that was left out of place, or turned away from, takes one small step, one foot at a time
        if (f.down && o.down && (away > W.near || twist > 0.5 || f.pitch < -0.05)) { f.down = false; f.t = 1e-6; lift(f, hx, hz); }
        else if (!f.down && !(f.t > 0)) { f.t = 1e-6; hold(f); }
        if (!f.down) tidy(f, hx, hz, yaw, dt);
      }
      if (f.down) f.y = 0;
      if (!f.down) {
        const tidied = f.t > 0; if (tidied) { u = f.t / W.settle; tx = hx; tz = hz; }
        // the foot leaves at about the body's pace and is still again when it lands
        const a = tidied ? 0 : 0.55, i = SW.sat((u - W.leave) / (at(W.land, v) - W.leave)), e = a * (i * i * i - 2 * i * i + i) + i * i * (3 - 2 * i), b = i * i * (3 - 2 * i), h1 = under(tx, tz, yaw), to = tidied ? 0 : at(W.heel, v);
        f.x = SW.lerp(f.x0, tx, e); f.z = SW.lerp(f.z0, tz, e); f.yaw = f.yaw0 + SW.angDiff(f.yaw0, yaw) * b; f.h = SW.lerp(f.h0, h1, b);
        f.pitch = SW.lerp(f.p0, to, SW.sat(u * 1.25) * SW.sat(u * 1.25) * (3 - 2 * SW.sat(u * 1.25)));
        // turning can bring a kerb into its way after it left
        if (!tidied) { let top = 0; for (let i = 0; i < 3; i++) top = Math.max(top, under(SW.lerp(f.x, tx, i / 3), SW.lerp(f.z, tz, i / 3), f.yaw)); f.bump = Math.max(f.bump, Math.min(top - Math.min(f.h0, h1) + 0.02, f.bump + 1.5 * dt)); }
        const arch = (w, k) => Math.pow(Math.max(0, Math.sin(Math.PI * w)), k), k = tidied ? 0.5 : at(W.rise, v);
        f.y = (tidied ? 0.05 * arch(u, k) : at(W.lift, v) * arch(Math.pow(u, at(W.early, v)), k)) + f.bump * arch(u, 0.5) + f.y0 * (1 - b);
      }
      // the ankle: over the sole, turned about the toe when the heel is up and about the heel when the toe is
      const pv = f.pitch < 0 ? toe : back, c = Math.cos(f.pitch), n = Math.sin(f.pitch), z = pv - pv * c - sole * n, y = sole * c - pv * n;
      f.ax = f.x + Math.sin(f.yaw) * z; f.az = f.z + Math.cos(f.yaw) * z; f.ay = f.h + f.y + y; f.u = f.down ? -1 : u; wide += f.h;
    }
    // the hips: at their height for this speed, and never higher than the standing legs reach
    F.g = SW.damp(F.g, wide / 2, 9, dt);
    const L1 = r.thigh, L2 = r.shin, full = (L1 + L2) * W.maxLeg, c2 = Math.cos(phase * 2), m = SW.sat(v / 1.2), run = SW.sat((v - 2.6) / 2.2), H0 = r.B.hips;
    let hip = F.g + r.hipY - at(W.drop, v) * m - at(W.bob, v) * m * SW.lerp(c2, Math.cos(phase * 2 - Math.PI * duty * 2), run), low = hip;
    H0.position.y = 0; H0.updateMatrix(); m1.multiplyMatrices(g.matrixWorld, r.root.matrix).multiply(H0.matrix);
    for (let s = 1; s >= -1; s -= 2) {
      const f = s > 0 ? F.L : F.R, th = s > 0 ? r.B.thL : r.B.thR; v1.copy(th.position).applyMatrix4(m1);
      const dx = f.ax - v1.x, dz = f.az - v1.z, d2 = Math.min(dx * dx + dz * dz, full * full * 0.55), top = f.ay + Math.sqrt(full * full - d2) - v1.y, w = f.down ? 1 : f.u < 0.25 ? 1 - f.u * 4 : SW.sat((f.u - 0.7) / 0.3);
      if (top < hip) low = Math.min(low, SW.lerp(hip, top, w * w * (3 - 2 * w)));
    }
    H0.position.y = low; H0.updateMatrix(); m1.multiplyMatrices(g.matrixWorld, r.root.matrix).multiply(H0.matrix); m2.copy(m1).invert(); q1.setFromRotationMatrix(m2);
    // each leg from the hip to its ankle
    for (let s = 1; s >= -1; s -= 2) {
      const f = s > 0 ? F.L : F.R, th = s > 0 ? r.B.thL : r.B.thR, kn = s > 0 ? r.B.knL : r.B.knR, ft = s > 0 ? r.B.ftL : r.B.ftR;
      v1.set(f.ax, f.ay, f.az).applyMatrix4(m2).sub(th.position);
      const d = SW.clamp(v1.length(), Math.abs(L1 - L2) + 0.12, full), e = Math.PI - Math.acos(SW.clamp((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1));
      v2.set(0, -L1 - L2 * Math.cos(e), -L2 * Math.sin(e)); v3.set(0, 0, 1); basis(M1, v2, v3);
      v3.set(Math.sin(f.yaw) + Math.sin(yaw), 0, Math.cos(f.yaw) + Math.cos(yaw)).transformDirection(m2); basis(M2, v1, v3);
      th.quaternion.setFromRotationMatrix(M2.multiply(M1.transpose())); kn.rotation.set(e, 0, 0);
      // the foot keeps its own angle in the world
      e1.set(-f.pitch, f.yaw, 0); q2.setFromEuler(e1); q3.copy(th.quaternion).multiply(kn.quaternion).invert(); ft.quaternion.copy(q3).multiply(q1).multiply(q2);
    }
  };
  const M1 = new THREE.Matrix4(), M2 = new THREE.Matrix4();
  function tidy(f, x, z, yaw, dt) { f.t += dt; if (f.t >= W.settle) { f.down = true; f.t = 0; f.x = x; f.z = z; f.yaw = yaw; f.h = under(x, z, yaw); f.pitch = 0; } }      // the small step of somebody standing
  function hold(f) { f.x0 = f.x; f.z0 = f.z; f.yaw0 = f.yaw; f.h0 = f.h; f.p0 = f.pitch; f.y0 = f.y; }
  // a foot leaves the ground for (tx, tz): remember where from, and what it has to clear on the way
  function lift(f, tx, tz) {
    hold(f); let top = 0; const n = 8;
    for (let i = 1; i <= n; i++) top = Math.max(top, A.ground(SW.lerp(f.x, tx, i / n), SW.lerp(f.z, tz, i / n)));
    f.bump = Math.max(0, top - f.h);
  }
  /* Both hands under a thing carried in front: `thing` hangs from the chest. */
  const to = new THREE.Vector3();
  A.hands = (r, thing, w, y) => { r.g.updateWorldMatrix(true, true); for (let s = 1; s >= -1; s -= 2) { to.set(s * (w || 0.15), y || 0.03, 0); thing.localToWorld(to); MK.reach(r, s > 0, to, 1, 0.6); } };
})();
