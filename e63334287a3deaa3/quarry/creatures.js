/*
 * Everything in Quarry that moves and isn't a block: animals, monsters, the Void Wyrm, the miners, the drone, arrows and
 * other flying things. Drawing only: sizes, hit boxes, movement and network messages all stay in index.html.
 *   const Art = QuarryModels({ THREE })
 *   Art.mob(type, segs)      -> { g, mats, legs, arms, head, fleece, tail, lids, ... } for animMob() and lightMob() in index.html
 *   Art.miner(color, name)   -> { g, legL, legR, armL, armR, head, mats, lids }; the name picks skin, hair and face, so everyone
 *                              online sees the same person
 *   Art.fist(color, name)    -> your own arm in first person, { sleeve, hand } geometry in the same paint
 *   Art.drone(), Art.watcher(), Art.arrow(), Art.shot(kind), Art.crystal(), Art.orb()
 * It is all boxes, 16 pixels to a block like the blocks themselves, and every box wears pixel art painted here from code.
 * One texture holds every picture. Each moving part is one geometry, made once and shared, and a creature has at most two
 * materials: `mat`, dimmed by the light where it stands, and `glow`, which stays bright in the dark.
 * Front is -z and feet are at y = 0. Sizes below are in pixels: x and z are a box's middle and y is its bottom.
 */
(function () {
  'use strict';
  window.QuarryModels = function (X) {
    const THREE = X.THREE, PX = 1 / 16, W = 1024, H = 1024;

    // =================================================================
    //  Paint
    // =================================================================
    const known = {};
    const rgb = c => typeof c !== 'string' ? c : known[c] || (known[c] = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)));
    const mix = (a, b, t) => { a = rgb(a); b = rgb(b); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; };
    const dim = (c, k) => { c = rgb(c); return [c[0] * k, c[1] * k, c[2] * k]; };
    // a fixed number from 0 to 1 for a pixel, and smooth noise made from it
    const rnd = (x, y, z) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 2147483647 ^ 0x5bd1e995); h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
    const ease = t => t * t * (3 - 2 * t), lerp = (a, b, t) => a + (b - a) * t;
    function noise(x, y, z) {
      const X0 = Math.floor(x), Y0 = Math.floor(y), Z0 = Math.floor(z), u = ease(x - X0), v = ease(y - Y0), w = ease(z - Z0), r = (i, j, k) => rnd(X0 + i, Y0 + j, Z0 + k);
      return lerp(lerp(lerp(r(0, 0, 0), r(1, 0, 0), u), lerp(r(0, 1, 0), r(1, 1, 0), u), v), lerp(lerp(r(0, 0, 1), r(1, 0, 1), u), lerp(r(0, 1, 1), r(1, 1, 1), u), v), w);
    }
    // a colour that is a little darker on some pixels and lighter on others, so nothing looks like flat paint
    const speck = (c, x, y, z, k) => { const h = rnd(x + 31, y + 57, z + 91); k = k == null ? 1 : k; return h < 0.22 ? mix(c, '#1c1424', 0.09 * k) : h > 0.84 ? mix(c, '#fff4dc', 0.1 * k) : rgb(c); };
    // the usual paint: one colour, specked
    const plain = (c, k) => (x, y, z, f, B) => speck(c, B.X + x, B.Y + y, B.Z + z, k);

    // ---------- the shared picture ----------
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const cx = cv.getContext('2d');
    const tex = new THREE.CanvasTexture(cv); tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false;
    // Pictures stand on shelves; a new one goes on the shelf that fits it best. Two equal pictures share one place.
    const shelves = [], placed = new Map(); let bottom = 0;
    function place(w, h) {
      let best = null;
      for (const s of shelves) if (s.h >= h && s.x + w <= W && s.h - h <= 1 + h * 0.3 && (!best || s.h < best.h)) best = s;
      if (!best && bottom + h > H) for (const s of shelves) if (s.h >= h && s.x + w <= W && (!best || s.h < best.h)) best = s;      // the last few: any shelf will do
      if (!best) { best = { x: 0, y: bottom, h }; if (bottom + h <= H) { shelves.push(best); bottom += h; } }
      const at = [best.x, best.y]; best.x += w; return at;
    }
    // draws a picture with a one-pixel border (its own edge again, so neighbours never bleed in); gives back its place as uv numbers
    function picture(w, h, at) {
      const im = cx.createImageData(w + 2, h + 2), D = im.data, px = []; let a = 2166136261 ^ w, b = 5381 ^ h;
      for (let v = 0; v < h; v++) for (let u = 0; u < w; u++) px.push(at(u, v));
      for (let v = 0; v < h + 2; v++) for (let u = 0; u < w + 2; u++) {
        const c = px[Math.min(h - 1, Math.max(0, v - 1)) * w + Math.min(w - 1, Math.max(0, u - 1))], o = (v * (w + 2) + u) * 4;
        if (c) { D[o] = c[0]; D[o + 1] = c[1]; D[o + 2] = c[2]; D[o + 3] = 255; }
        const q = D[o] | D[o + 1] << 8 | D[o + 2] << 16 | D[o + 3] << 24; a = Math.imul(a ^ q, 16777619); a ^= a >>> 15; b = Math.imul(b + q | 0, 1540483477) ^ (b >>> 11);
      }
      const key = w + 'x' + h + ':' + a + ':' + b; let p = placed.get(key);
      if (!p) { p = place(w + 2, h + 2); placed.set(key, p); cx.putImageData(im, p[0], p[1]); tex.needsUpdate = true; }
      return [(p[0] + 1) / W, 1 - (p[1] + 1) / H, w / W, -h / H];
    }

    // =================================================================
    //  Shapes
    // =================================================================
    // each face: its normal, and which way its picture's u runs, seen from outside
    const FACE = { r: [[1, 0, 0], [0, 0, -1]], l: [[-1, 0, 0], [0, 0, 1]], k: [[0, 0, 1], [1, 0, 0]], f: [[0, 0, -1], [-1, 0, 0]], t: [[0, 1, 0], [-1, 0, 0]], b: [[0, -1, 0], [-1, 0, 0]] };
    // the same light as the blocks: bright tops, darker sides, darkest underneath
    const light = n => n.x * n.x * 0.8 + n.y * n.y * (n.y > 0 ? 1 : 0.55) + n.z * n.z * 0.72;
    const v3 = new THREE.Vector3(), n3 = new THREE.Vector3(), m3 = new THREE.Matrix3(), e3 = new THREE.Euler();
    class Part {
      constructor(glow) { this.P = []; this.U = []; this.C = []; this.I = []; this.glow = glow; this.m = new THREE.Matrix4(); }
      // everything drawn inside fn is moved to x, y, z and turned (and scaled by s)
      at(x, y, z, rx, ry, rz, fn, s) {
        const old = this.m, k = s || 1; this.m = old.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(e3.set(rx || 0, ry || 0, rz || 0, 'YXZ')), new THREE.Vector3(k, k, k)));
        fn(this); this.m = old; return this;
      }
      turn(q, fn) { const old = this.m; this.m = old.clone().multiply(new THREE.Matrix4().makeRotationFromQuaternion(q)); fn(this); this.m = old; return this; }
      // paint: a colour, or (x, y, z, face, B) => colour or null for a see-through pixel. x runs from the -x side, y up from the
      // bottom, z back from the front, in the box's own pixels; B has its size (w, h, d) and where its corner is (X, Y, Z).
      // o.faces: only these; o.no: not these; o.ao: how dark the foot of each side gets
      box(w, h, d, x, y, z, paint, o) {
        const R = q => Math.max(1, Math.round(q)), s = [R(w), R(h), R(d)];
        o = o || {}; const B = this.frame(w, h, d, x, y, z, s);
        for (const f of o.faces || 'frkltb') if (!o.no || !o.no.includes(f)) this.face(f, [x - w / 2, y, z - d / 2], [w, h, d], [0, 0, 0], s, paint, B, o.ao);
        return this;
      }
      // a box with its edges stepped in by r pixels, so it reads as rounded but is still all pixels: six faces and a step along each edge
      soft(w, h, d, x, y, z, paint, o) {
        const r = (o && o.r) || 1, R = Math.round, S = [w, h, d], s = [R(w), R(h), R(d)], c = [x - w / 2, y, z - d / 2], B = this.frame(w, h, d, x, y, z, s), ao = o && o.ao;
        for (const f in FACE) {
          const [n, u] = FACE[f], a = n.findIndex(q => q), i = u.findIndex(q => q), j = 3 - a - i, up = n[a] > 0;
          // lo, size and pixels of a piece: the middle of this face, then the four strips one step further in
          const piece = (e, side) => {
            const lo = c.slice(), size = S.slice(), p0 = [0, 0, 0], ps = s.slice();
            for (const k of [i, j]) { lo[k] += r; size[k] -= r * 2; p0[k] = r; ps[k] -= r * 2; }
            if (e >= 0) { lo[a] += up ? 0 : r; size[a] -= r; p0[a] = up ? 0 : r; ps[a] -= r; lo[e] = side ? c[e] + S[e] - r : c[e]; size[e] = r; p0[e] = side ? s[e] - r : 0; ps[e] = r; }
            this.face(f, lo, size, p0, ps, paint, B, e >= 0 && (j !== 1 || e === 1) && !(e === 1 && !side) ? 1 : ao);
          };
          piece(-1); for (const e of [i, j]) { piece(e, 0); piece(e, 1); }
        }
        return this;
      }
      frame(w, h, d, x, y, z, s) { m3.getNormalMatrix(this.m); return { w: s[0], h: s[1], d: s[2], X: Math.round(x - w / 2), Y: Math.round(y), Z: Math.round(z - d / 2) }; }
      // one face of the box at lo, sized size; its picture is pixels p0 to p0 + ps of the whole box B
      face(f, lo, size, p0, ps, paint, B, ao) {
        if (typeof paint === 'string' || Array.isArray(paint)) paint = plain(paint);
        const [n, u] = FACE[f], v = f === 't' ? [0, 0, -1] : f === 'b' ? [0, 0, 1] : [0, -1, 0], a = n.findIndex(q => q), j = u.findIndex(q => q), k = 3 - a - j, at = [0, 0, 0], b = this.P.length / 3;
        at[a] = p0[a] + (n[a] > 0 ? ps[a] - 1 : 0);
        const r = picture(ps[j], ps[k], (s, t) => {
          at[j] = p0[j] + (u[j] > 0 ? s : ps[j] - 1 - s); at[k] = p0[k] + (v[k] > 0 ? t : ps[k] - 1 - t);
          const c = paint(at[0], at[1], at[2], f, B); return c && rgb(c);
        });
        const lit = this.glow ? 1 : light(n3.set(n[0], n[1], n[2]).applyMatrix3(m3).normalize()), foot = this.glow || k !== 1 ? 1 : ao == null ? 0.88 : ao;
        for (const [s, t] of [[0, 0], [0, 1], [1, 1], [1, 0]]) {
          const p = [0, 0, 0]; p[a] = lo[a] + (n[a] > 0 ? size[a] : 0); p[j] = lo[j] + (u[j] > 0 ? s : 1 - s) * size[j]; p[k] = lo[k] + (v[k] > 0 ? t : 1 - t) * size[k];
          v3.set(p[0], p[1], p[2]).applyMatrix4(this.m); this.P.push(v3.x * PX, v3.y * PX, v3.z * PX); this.U.push(r[0] + s * r[2], r[1] + t * r[3]);
          const c = lit * (t ? foot : 1); this.C.push(c, c, c);
        }
        this.I.push(b, b + 1, b + 2, b, b + 2, b + 3);
      }
      geometry() {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.C, 3));
        g.setIndex(this.I); g.computeBoundingSphere(); return g;
      }
    }
    const made = new Map();
    function shape(key, draw, glow) { let g = made.get(key); if (!g) { const p = new Part(glow); draw(p); g = p.geometry(); made.set(key, g); } return g; }

    // a creature being put together: groups to turn, and one mesh in each
    const WHITE = new THREE.Color(1, 1, 1);
    function kit(name) {
      const g = new THREE.Group(), mats = [];
      const material = glow => { const m = new THREE.MeshBasicMaterial({ map: tex, vertexColors: true, alphaTest: 0.5 }); m.userData.base = WHITE; if (glow) m.userData.glow = true; mats.push(m); return m; };
      const mat = material(false); let glow = null;
      return {
        g, mats, mat,
        joint(x, y, z, p) { const q = new THREE.Group(); q.position.set(x, y, z); (p || g).add(q); return q; },
        put(part, p, draw) { const m = new THREE.Mesh(shape(name + '/' + part, draw), mat); (p || g).add(m); return m; },
        shine(part, p, draw) { const m = new THREE.Mesh(shape(name + '/' + part, draw, true), glow || (glow = material(true))); (p || g).add(m); return m; }
      };
    }
    // legs in the order front left, front right, back left, back right, which animMob() swings in pairs
    const four = (K, x, y, front, back, draw) => [[-x, -front], [x, -front], [-x, back], [x, back]].map(([a, b], i) => { const l = K.joint(a, y, b); K.put('leg' + (i > 1 ? 'b' : 'f'), l, p => draw(p, i > 1)); return l; });

    // =================================================================
    //  Farm animals
    // =================================================================
    const MOBS = {};

    // a spotted farm pig with floppy ears and a curly tail
    MOBS.pig = () => {
      const K = kit('pig'), PINK = '#eeaca6', BELLY = '#f7ccc4', DARK = '#cf8480', SPOT = '#6b4a44', INK = '#241a1e';
      const coat = (x, y, z, f, B) => { const a = B.X + x, b = B.Y + y, c = B.Z + z; return speck(noise(a / 4 + 7, b / 4, c / 4.6 + 3) > 0.66 ? SPOT : y < 2 ? BELLY : y > B.h - 2 ? mix(PINK, '#ffd6cc', 0.4) : PINK, a, b, c); };
      K.put('body', null, p => {
        p.soft(11, 10, 15, 0, 4.4, 0, coat); p.box(7, 7, 1, 0, 6, 7.8, coat);
        p.box(1, 0.8, 9, 0, 14.4, -1.5, mix(PINK, DARK, 0.5));                       // bristles along its back
        for (const x of [-2.4, -0.4, 1.6]) for (const z of [-3, 1]) p.box(1, 0.6, 1, x + 0.4, 3.9, z, DARK, { no: 't' });
      });
      const tail = K.joint(0, 0.74, 0.5); K.put('tail', tail, p => p.box(1, 1, 2, 0, 0, 1, DARK).box(1, 2, 1, 1, 0, 1.6, DARK).box(1, 1, 1, 1, 2, 1, DARK).box(1, 1, 2, 0, 2, 2, PINK));
      const legs = four(K, 0.18, 0.32, 0.3, 0.32, (p, back) => { p.box(3, 5, 3, 0, -5.1, 0, (x, y, z, f) => y < 1 ? (f === 'f' && x === 1 ? INK : speck('#5a3c38', x, y, z)) : speck(y < 2 ? DARK : PINK, x, y, z)); });
      const head = K.joint(0, 0.66, -0.44);
      K.put('head', head, p => {
        p.soft(8, 7, 7, 0, -3.2, -2.6, (x, y, z, f, B) => {
          if (f === 'f') { const m = Math.min(x, 7 - x); if (y === 4 && m === 1) return '#fbf6f0'; if (y === 4 && m === 2) return INK; if (y === 5 && (m === 1 || m === 2)) return dim(PINK, 0.84); if (y < 3 && m === 1) return mix(PINK, '#ff8a88', 0.35); }
          return noise(x / 3 + 2, y / 3 + 9, z / 3) > 0.72 && f !== 'f' ? speck(SPOT, x, y, z) : speck(y > 5 ? mix(PINK, '#ffd6cc', 0.4) : PINK, x, y, z);
        });
        p.box(4, 3, 2, 0, -2.4, -7, (x, y, z, f) => f === 'f' && y === 1 && (x === 0 || x === 3) ? '#5c2e32' : speck(mix(DARK, '#f0a8a4', 0.4), x, y, z));   // snout
        p.box(3, 1, 1.6, 0, -3.2, -6.2, DARK);
        for (const q of [-1, 1]) p.at(q * 3, 3.2, -3.4, -0.75, 0, q * 0.35, b => b.box(3, 1, 3, 0, 0, -0.5, (x, y, z, f) => f === 'b' ? '#e58f92' : speck(q > 0 ? SPOT : PINK, x, y, z)).box(1.6, 1, 1, 0, 0, -2.5, q > 0 ? SPOT : PINK));
      });
      const lids = K.put('lids', head, p => { for (const q of [-1, 1]) p.box(2, 1, 0.3, q * 2, 0.8, -6.12, dim(PINK, 0.9)); });
      return { K, legs, head, tail, lids };
    };

    // a fawn dairy cow with a dark muzzle, short horns and ears sticking out sideways
    MOBS.cow = () => {
      const K = kit('cow'), FAWN = '#bd8c56', DARK = '#6d4727', PALE = '#ecdcbc', PINK = '#e5aea4', INK = '#1d1512';
      const coat = (x, y, z, f, B) => {
        const a = B.X + x, b = B.Y + y, c = B.Z + z, n = noise(a / 5 + 4, b / 5 + 1, c / 6);
        return speck(b === 10 && B.h > 9 ? mix(FAWN, PALE, 0.6) : mix(mix(FAWN, DARK, y > B.h - 2 ? 0.3 : 0), n > 0.5 ? '#d6a873' : DARK, Math.abs(n - 0.5) * 0.7), a, b, c);
      };
      K.put('body', null, p => {
        p.soft(13, 11, 18, 0, 10, 0.4, coat);
        p.box(3, 1, 13, 0, 21, 0, mix(FAWN, DARK, 0.45));
        p.at(0, 16, -8, 0.5, 0, 0, b => b.box(6, 7, 7, 0, -3.6, -1.6, coat)); p.box(2, 5, 3, 0, 9, -8.6, mix(FAWN, DARK, 0.3));    // neck and dewlap
        p.soft(6, 3, 6, 0, 7.8, 4.6, PINK); for (const x of [-1.6, 1.6]) for (const z of [3, 6]) p.box(1, 1.4, 1, x, 6.6, z, '#cf8c86');
      });
      const tail = K.joint(0, 1.28, 0.6); K.put('tail', tail, p => p.box(1.4, 9, 1.4, 0, -9, 0.6, FAWN).soft(3, 4, 3, 0, -12.6, 0.6, '#3a2618'));
      const legs = four(K, 0.23, 0.66, 0.4, 0.42, (p, back) => {
        if (back) p.box(4.4, 5, 5, 0, -3.8, 0, coat);
        p.box(3.4, 10.6, 3.4, 0, -10.6, 0, (x, y, z, f) => y < 2 ? (f === 'f' && x === 1 ? INK : speck('#33231a', x, y, z)) : speck(y < 4 ? PALE : y > 5 && y < 8 ? mix(FAWN, DARK, 0.45) : FAWN, x, y, z));
      });
      const head = K.joint(0, 1.18, -0.58);
      K.put('head', head, p => {
        p.soft(8, 8, 8, 0, -3.4, -2.6, (x, y, z, f) => {
          const m = Math.min(x, 7 - x);
          if (f === 'f') { if (y < 3) return PALE; if (y === 5 && m === 1) return '#f6f0e4'; if (y === 5 && m === 2) return INK; if ((y === 4 && m < 3) || (y === 6 && m === 0)) return speck(DARK, x, y, z); if (m === 3 && y > 3) return PALE; }
          return speck(y > 6 ? mix(FAWN, PALE, 0.55) : z < 2 ? mix(FAWN, DARK, 0.25) : FAWN, x, y, z);
        });
        p.soft(6, 4, 3, 0, -3.6, -7.4, (x, y, z, f) => f === 'f' && y === 2 && (x === 1 || x === 4) ? '#120c0a' : f === 'f' && y === 0 ? '#7a5a4c' : speck('#3d2b22', x, y, z));
        p.box(4, 1, 4, 0, 4.4, -2.6, mix(FAWN, PALE, 0.7));
        for (const q of [-1, 1]) {
          p.at(q * 3.4, 2.6, -0.8, 0, q * -0.25, q * -0.18, b => b.box(4, 2, 1.4, q * 2, -1, 0, (x, y, z, f) => f === 'f' && y === 0 ? PINK : speck(FAWN, x, y, z)));
          p.at(q * 2.6, 4.2, -0.6, 0, 0, q * -1, b => b.box(1.4, 2.4, 1.4, 0, 0, 0, '#d9ccb0').at(0, 2, 0, -0.3, 0, q * 0.9, c => c.box(1, 2, 1, 0, 0, 0, (x, y, z) => y ? '#4a3c30' : '#e8dcc0')));
        }
      });
      const lids = K.put('lids', head, p => { for (const q of [-1, 1]) p.box(2, 1, 0.3, q * 2, 1.6, -6.62, DARK); });
      return { K, legs, head, tail, lids };
    };

    // a black-faced sheep in a curly fleece, and what is left of it after shearing
    MOBS.sheep = () => {
      const K = kit('sheep'), FACE_ = '#2f2927', SKIN = '#dcc6b4';
      // wool: rows of small curls, each lit from above
      const wool = (x, y, z, f, B) => {
        const a = B.X + x + 60, b = B.Y + y + 60, c = B.Z + z + 60, [u, v] = f === 'l' || f === 'r' ? [c, b] : f === 't' || f === 'b' ? [a, c] : [a, b], row = Math.floor(v / 3), i = (u + (row & 1) * 2) % 4, j = v % 3;
        return i === 0 && j < 2 || j === 0 && i < 3 ? speck('#cdc6b6', a, b, c) : j === 2 && i > 0 && i < 3 ? speck('#fffdf6', a, b, c, 0.5) : speck('#eeeade', a, b, c, 0.7);
      };
      K.put('body', null, p => p.soft(9, 8, 14, 0, 9, 0, (x, y, z) => speck(z % 3 === 1 ? mix(SKIN, '#ffffff', 0.35) : y < 2 ? mix(SKIN, '#e8a8a0', 0.35) : SKIN, x, y, z)));
      const fleece = [K.put('fleece', null, p => { p.soft(13, 11, 15, 0, 8.2, 0, wool); p.soft(11, 4, 11, 0, 16.6, 0.4, wool); p.soft(14.4, 7, 9, 0, 9.8, 1.4, wool); p.soft(10, 7, 4, 0, 10.4, -7, wool); p.soft(9, 7, 3, 0, 10.7, 7.6, wool); for (const x of [-3.4, 3.4]) for (const z of [-5, 5]) p.box(4, 3, 4, x, 6.4, z, wool); })];
      const tail = K.joint(0, 0.98, 0.5); K.put('tail', tail, p => p.soft(3, 5, 3, 0, -4, 1, wool));
      const legs = four(K, 0.2, 0.56, 0.32, 0.32, p => { p.box(2.6, 9, 2.6, 0, -9, 0, (x, y, z, f) => y < 1 ? '#15110f' : speck(y === 4 ? '#473d38' : FACE_, x, y, z)); });
      const head = K.joint(0, 1.0, -0.52);
      K.put('head', head, p => {
        p.soft(5.4, 6, 7, 0, -3.2, -2.6, (x, y, z, f, B) => {
          const m = Math.min(x, B.w - 1 - x);
          if (f === 'f' && y === 4 && m === 0) return '#e0b75c'; if ((f === 'l' || f === 'r') && y === 4 && (z === 1 || z === 2)) return z === 1 ? '#e0b75c' : '#0c0a0a';
          return speck(FACE_, x, y, z, 1.4);
        });
        p.box(4, 3.4, 2, 0, -3, -6.6, (x, y, z, f) => f === 'f' && y === 2 && (x === 0 || x === 3) ? '#0c0a0a' : f === 'f' && y === 0 ? '#5a4844' : speck('#3b3330', x, y, z));
        for (const q of [-1, 1]) p.at(q * 2.6, 1.4, -0.8, 0, q * -0.3, q * -0.55, b => b.box(4.4, 1.2, 2.4, q * 2.2, -0.6, 0, (x, y, z, f) => f === 'f' || f === 'b' ? '#8a5f5a' : speck(FACE_, x, y, z)));
      });
      fleece.push(K.put('cap', head, p => { p.soft(6.6, 4, 6, 0, 1.4, -0.8, wool); p.soft(4, 2, 3, 0, 2.4, -4.4, wool); p.soft(7, 6, 3, 0, -3, 1.6, wool); }));
      const lids = K.put('lids', head, p => { for (const q of [-1, 1]) p.box(1, 1, 0.3, q * 2, 0.8, -6.12, FACE_).box(0.3, 1, 2.2, q * 2.78, 0.8, -4, FACE_); });
      return { K, legs, head, tail, lids, fleece };
    };

    // a russet hen with a red comb and an upturned tail
    MOBS.chicken = () => {
      const K = kit('chicken'), RUS = '#ab5c2a', DARK = '#5f2d14', GOLD = '#d98f38', YL = '#dca63c';
      // feathers: short rows, each with a darker edge
      const plume = (a1, b1) => (x, y, z, f, B) => { const u = f === 'l' || f === 'r' ? z : x, v = f === 't' ? z : y; return speck((u + (v >> 1)) % 3 === 0 && v % 2 === 0 ? b1 : a1, B.X + x, B.Y + y, B.Z + z); };
      K.put('body', null, p => {
        p.soft(6, 6, 8, 0, 4.4, 0.4, plume(RUS, DARK)); p.soft(5, 4, 3, 0, 5.4, -3.4, plume('#c06c32', RUS)); p.soft(4, 3, 3, 0, 4, 3, plume('#c98a58', RUS));
        p.at(0, 8.4, 3.6, -0.5, 0, 0, b => { b.box(1.6, 6, 3.4, 0, -0.6, 0.6, plume(DARK, '#2c3a34')); for (const q of [-1, 1]) b.box(1, 5, 3, q * 1.2, -0.8, 0.4, plume('#7a3c1a', DARK)); });
      });
      const legs = [-0.09, 0.09].map(x => { const l = K.joint(x, 0.29, 0.03); K.put('leg', l, p => { p.box(2, 1.6, 2.4, 0, -0.8, 0, plume('#c98a58', RUS)); p.box(0.9, 4.2, 0.9, 0, -4.4, 0, YL); p.box(0.7, 0.6, 3, 0, -4.65, -1.2, YL); for (const q of [-1, 1]) p.at(0, -4.65, 0, 0, q * 0.6, 0, b => b.box(0.7, 0.6, 2.6, 0, 0, -1.2, YL)); p.box(0.7, 0.6, 1.2, 0, -4.65, 0.9, YL); }); return l; });
      const arms = [-1, 1].map(q => { const a = K.joint(q * 0.2, 0.62, 0); K.put('wing' + q, a, p => { p.box(1, 3, 6.4, q * 0.2, -3, 0.2, (x, y, z, f) => speck(y === 0 ? DARK : z > 3 && (z + y) % 2 ? '#7a3c1a' : '#b8662f', x, y, z)); p.box(1, 1.6, 4, q * 0.2, -4.4, 1.4, (x, y, z) => speck(z % 2 ? DARK : '#2c3a34', x, y, z)); }); return a; });
      const head = K.joint(0, 0.6, -0.2);
      K.put('head', head, p => {
        p.soft(4, 5, 4, 0, -1.6, -0.2, plume(GOLD, RUS)); p.soft(3.6, 4, 3.6, 0, 1.4, -0.8, (x, y, z, f) => (f === 'l' || f === 'r') && y === 2 && z === 1 ? '#f3e3b4' : (f === 'l' || f === 'r') && y === 1 && z < 2 ? '#d0402e' : speck(RUS, x, y, z));
        for (const q of [-1, 1]) p.box(0.4, 1, 1, q * 1.7, 3.4, -2.05, '#16100c');
        p.box(1.8, 1, 2, 0, 2.6, -3.4, YL).box(1.2, 0.8, 1.4, 0, 1.9, -3.1, '#b47c22'); p.box(1, 1.8, 1, 0, 0.6, -2.8, '#c8262a');
        p.box(0.9, 1, 4, 0, 5.3, -0.8, '#c8262a'); for (const [z, h] of [[-2.2, 1], [-0.9, 1.7], [0.4, 1.2]]) p.box(0.9, h, 0.9, 0, 6.2, z, '#e0393a', { no: 'b' });
      });
      return { K, legs, arms, head };
    };

    // =================================================================
    //  Monsters
    // =================================================================
    // a shambling, grey-green undead in a torn shirt, with one boot
    MOBS.zombie = () => {
      const K = kit('zombie'), SKIN = '#7f9c6a', ROT = '#53703f', SHIRT = '#6a3936', RED = '#4a2422', JEANS = '#434a5c', INK = '#1a1614';
      const flesh = (x, y, z, f, B) => speck(noise((B.X + x) / 2.4 + 5, (B.Y + y) / 2.4 + 40, (B.Z + z) / 2.4) > 0.66 ? ROT : SKIN, B.X + x, B.Y + y, B.Z + z, 1.3);
      const legs = [-1, 1].map(q => { const l = K.joint(q * 0.13, 0.75, 0); K.put('leg' + q, l, p => {
        p.box(4, 9, 4.2, 0, -9, 0, (x, y, z, f, B) => q > 0 && y > 2 && y < 6 && x > 0 && (f === 'f' || f === 'r' && z < 2) && !(y === 3 && x === 1) ? flesh(x, y, z, f, B) : speck(y === 0 ? dim(JEANS, 0.7) : (x + y) % 5 === 0 ? dim(JEANS, 0.86) : JEANS, x, y, z));
        if (q < 0) { p.box(4.4, 3.4, 4.6, 0, -12, -0.1, (x, y, z) => y === 0 ? '#140e0c' : speck('#3a2a22', x, y, z)); p.box(4.2, 1.6, 1.6, 0, -12, -2.6, '#3a2a22'); }
        else { p.box(3.4, 3.2, 3.4, 0, -11.2, 0, flesh); p.box(3.8, 1.4, 5.2, 0, -12, -0.7, (x, y, z, f, B) => f === 'f' && x % 2 ? ROT : flesh(x, y, z, f, B)); }
      }); return l; });
      K.put('body', null, p => {
        p.box(7.6, 11.6, 4.4, 0, 12, 0, (x, y, z, f, B) => {
          const hole = f === 'f' && (Math.hypot(x - 5.4, y - 3.4) < 1.9 || Math.hypot(x - 2, y - 8) < 1.3), hem = y === 0 && (x * 7 + z * 3) % 4 < 2;
          if (hole) return y % 2 ? speck('#cfc9b0', x, y, z) : dim(ROT, 0.7);                 // ribs through the holes
          if (hem) return flesh(x, y, z, f, B);
          if (f === 'f' && x === 3 && y > 5) return speck(RED, x, y, z);
          return speck(noise(x / 3, y / 3 + 20, z / 3) > 0.62 ? RED : SHIRT, x, y, z);
        });
        p.box(8.2, 2, 4.8, 0, 21.8, 0, (x, y, z) => speck(y ? SHIRT : RED, x, y, z)); p.box(4, 1.4, 3.4, 0, 23, 0, ROT);
      });
      const arms = [-1, 1].map(q => { const a = K.joint(q * 0.36, 1.42, 0); K.put('arm' + q, a, p => {
        p.box(3.4, q > 0 ? 6 : 4, 3.6, 0, q > 0 ? -5 : -3, 0, (x, y, z, f, B) => y === 0 && (x + z) % 2 ? flesh(x, y, z, f, B) : speck(y > 2 ? SHIRT : RED, x, y, z));
        p.box(2.8, 11, 2.8, 0, -10.2, 0, flesh); p.box(3.2, 2, 3, 0, -11, 0, flesh); for (const x of [-1, 0, 1]) p.box(0.8, 1.6, 0.9, x, -12.4, 0.6, (a1, y) => y ? SKIN : INK); p.box(0.8, 1.6, 0.8, -q * 1.4, -12, -1, SKIN);
      }); a.rotation.x = -1.45; return a; });
      const head = K.joint(0, 1.46, 0);
      K.put('head', head, p => {
        p.soft(7.6, 7.6, 7.6, 0, 0, 0, (x, y, z, f, B) => {
          const m = Math.min(x, 7 - x);
          if (f === 'f') {
            if (y === 4 && (m === 1 || m === 2)) return m === 2 ? '#e8402c' : '#2a0c0a'; if ((y === 5 || y === 3) && (m === 1 || m === 2)) return dim(ROT, 0.72);
            if (y === 1 && m > 0) return x % 2 ? '#d8d0b0' : INK; if (y === 2 && m > 1) return '#2a0c0a'; if (y === 3 && m === 3) return ROT;
          }
          if (y > 6 || (y > 5 && f !== 'f' && (x + z) % 3) || (f === 'k' && y > 3 && (x * 5 + y) % 4)) return speck('#2f2a20', x, y, z, 1.6);
          return flesh(x, y, z, f, B);
        });
        p.at(1.6, 7.4, -1, 0.1, 0.3, -0.12, b => b.box(4, 1, 4, 0, -0.2, 0, '#2f2a20')); p.box(5.6, 1.6, 1, 0, 0, -3.9, (x, y, z, f, B) => f === 'f' && y === 1 && x % 2 ? '#d8d0b0' : flesh(x, y, z, f, B));
        for (const q of [-1, 1]) p.box(0.9, 2, 1.6, q * 4, 3, 0.4, q > 0 ? ROT : SKIN);
      });
      return { K, legs, arms, head };
    };

    // a bony archer in a ragged hood, with a quiver on its back
    MOBS.skeleton = () => {
      const K = kit('skeleton'), BONE = '#ddd8c6', OLD = '#a39c86', DARK = '#1c1814', HOOD = '#44553b', MOSS = '#2c3a28', WOOD = '#7d5630';
      const bone = (x, y, z, f, B) => speck(rnd(B.X + x + 3, B.Y + y, B.Z + z + 8) > 0.86 ? OLD : BONE, B.X + x, B.Y + y, B.Z + z);
      const cloth = (x, y, z, f, B) => speck((x + y * 2) % 5 === 0 ? MOSS : HOOD, B.X + x, B.Y + y, B.Z + z, 1.4);
      const limb = (p, top, len) => { p.box(2.4, 1.6, 2.4, 0, top - 1.4, 0, bone); p.box(1.6, len / 2, 1.6, 0, top - len / 2, 0, bone); p.box(2.2, 1.8, 2.2, 0, top - len / 2 - 1, 0, bone); };
      const legs = [-1, 1].map(q => { const l = K.joint(q * 0.12, 0.78, 0); K.put('leg', l, p => { limb(p, 0, 12.4); for (const x of [-0.7, 0.7]) p.box(0.9, 5, 1.2, x, -11.6, 0, bone); p.box(2.6, 1.2, 4, 0, -12.5, -0.8, (x, y, z, f, B) => f === 't' && x === 1 || f === 'f' && x === 1 ? DARK : bone(x, y, z, f, B)); }); return l; });
      K.put('body', null, p => {
        p.box(5.4, 2, 3, 0, 12.2, 0, (x, y, z, f, B) => f === 'f' && y === 0 && x === 2 ? DARK : bone(x, y, z, f, B));
        p.box(1.6, 9, 1.6, 0, 13.6, 0.7, (x, y, z, f, B) => y % 2 ? speck(OLD, x, y, z) : bone(x, y, z, f, B));
        for (let k = 0; k < 4; k++) { const w = 6.8 - k * 0.5, y = 20.6 - k * 1.8; p.box(w, 1, 0.9, 0, y, -1.8, bone); for (const q of [-1, 1]) p.box(0.9, 1, 3.4, q * (w / 2 - 0.45), y + 0.3, 0, bone); }
        p.box(1.4, 6.6, 0.8, 0, 15.2, -2, bone); p.box(7.6, 1.6, 2.4, 0, 21.8, 0, bone);
        p.soft(8.6, 3, 5.4, 0, 21.6, 0.2, cloth); p.box(7.6, 11, 0.8, 0, 11.4, 2.6, (x, y, z, f, B) => y < 1 + (x * 5) % 4 ? null : cloth(x, y, z, f, B));    // hood round the shoulders, and a torn cape
        p.at(1.8, 16, 4.2, 0, 0, -0.35, b => { b.box(3, 8, 2.8, 0, -3, 0, (x, y, z) => speck(y === 6 || y === 1 ? '#4a3018' : WOOD, x, y, z)); for (const [x, z, h] of [[-0.8, 0.4, 2.4], [0.2, -0.6, 3.2], [0.9, 0.5, 2.8]]) b.box(0.6, h, 0.6, x, 5, z, WOOD).box(1.2, 1.6, 0.5, x, 5 + h - 1.2, z, '#e8e4da'); });
      });
      const arms = [-1, 1].map(q => { const a = K.joint(q * 0.32, 1.42, 0); K.put('arm', a, p => { limb(p, 0, 11); for (const x of [-0.55, 0.55]) p.box(0.8, 4.6, 0.9, x, -10, 0, bone); p.box(2, 1.6, 2, 0, -11.2, 0, bone); }); return a; });
      // a bent bow: five pieces of wood and a string; the arrow only shows while it is drawn
      const bow = K.joint(0, -0.66, -0.05, arms[0]);
      K.put('bow', bow, p => { p.box(1.2, 3, 1.4, 0, -1.5, -1.6, '#4a3018'); for (const q of [-1, 1]) { p.at(0, q * 1.3, -1.6, q * 0.35, 0, 0, b => b.box(0.9, 3.4, 1, 0, q > 0 ? 0 : -3.4, 0, WOOD)); p.at(0, q * 4.4, -0.5, q * 0.8, 0, 0, b => b.box(0.8, 2.6, 0.9, 0, q > 0 ? 0 : -2.6, 0, WOOD)); } p.box(0.3, 12, 0.3, 0, -6, 1.2, '#efece2'); });
      const nock = K.put('nock', bow, p => p.box(0.6, 0.6, 9, 0, -0.3, -3, WOOD).box(1, 1, 1.4, 0, -0.5, -8, '#8d8d95')); nock.visible = false;
      const head = K.joint(0, 1.5, 0);
      K.put('head', head, p => {
        p.soft(6.4, 5.6, 6.4, 0, 1.6, 0, (x, y, z, f, B) => {
          if (f === 'f') { const m = Math.min(x, 5 - x); if ((y === 2 || y === 3) && (m === 1 || m === 0 && y === 2)) return m === 1 && y === 2 ? '#3a1210' : DARK; if (y === 1 && m === 2) return DARK; if (y === 0 && m === 0) return OLD; }
          return bone(x, y, z, f, B);
        });
        p.box(4.6, 2, 5, 0, 0, -0.6, (x, y, z, f, B) => (f === 'f' || f === 'l' || f === 'r') && (f === 'f' ? x : z) % 2 ? (y ? DARK : OLD) : bone(x, y, z, f, B));
        p.box(8, 2, 8, 0, 6.4, 0.3, cloth); p.box(6.4, 1, 6, 0, 8.2, 0.8, cloth); p.box(8, 7, 2, 0, 0, 3.4, cloth); for (const q of [-1, 1]) p.box(1, 6.6, 5.6, q * 3.6, 0.2, 0.8, (x, y, z, f, B) => z < 1 && y < 3 ? null : cloth(x, y, z, f, B)); p.at(0, 6.4, 4.4, -0.6, 0, 0, b => b.box(3, 3, 3, 0, -1.4, 0, cloth));
      });
      K.shine('eyes', head, p => { for (const q of [-1, 1]) p.box(0.7, 0.7, 0.3, q * 1.5, 3.9, -3.12, '#ff6a3c', { faces: 'f' }); });
      return { K, legs, arms, head, nock };
    };

    // a big hairy brown spider with a cluster of amber eyes
    MOBS.spider = () => {
      const K = kit('spider'), BODY = '#4d3b2e', DARK = '#271d17', BAND = '#8a6a4a', CREAM = '#c9a878';
      const hair = (c1, c2) => (x, y, z, f, B) => { const a = B.X + x, b = B.Y + y, c = B.Z + z; return speck(rnd(a, b >> 1, c) > 0.6 ? c2 : c1, a, b, c, 1.6); };
      K.put('body', null, p => {
        p.soft(14, 10, 14, 0, 3.6, 8, (x, y, z, f, B) => {
          // chevrons down its back
          const m = Math.abs(x - 6.5), k = (z + Math.floor(m)) % 5; if (y > 7 && m < 5 && k < 2 && z > 1) return speck(k ? BAND : CREAM, x, y, z); if (y > 8 && m < 1) return speck(CREAM, x, y, z);
          return hair(BODY, DARK)(x, y, z, f, B);
        }, { r: 2 });
        p.box(8, 1.4, 9, 0, 13.4, 8, (x, y, z) => speck((z + Math.abs(x - 3.5) | 0) % 4 < 2 ? CREAM : BODY, x, y, z)); p.box(3, 2.4, 2.4, 0, 6, 15.6, DARK);
        p.soft(9, 6.4, 8, 0, 4, -2.4, hair(DARK, BODY)); p.box(5, 1, 5, 0, 10.2, -2.2, BAND);
      });
      const head = K.joint(0, 0.48, -0.38);
      K.put('head', head, p => {
        p.soft(8, 6.4, 6, 0, -3.2, -1.8, hair(BODY, DARK)); p.box(6, 2, 1, 0, 1.6, -4.8, DARK);
        for (const q of [-1, 1]) { p.box(1.8, 3, 2, q * 1.5, -4, -4.6, hair(DARK, BODY)); p.at(q * 1.5, -4, -5, 0.35, 0, q * 0.15, b => b.box(0.9, 2, 0.9, 0, -1.8, 0, (x, y) => y ? '#1a1210' : '#c23a2a')); p.at(q * 3, -1.6, -4.4, 0.5, q * 0.35, 0, b => b.box(1.2, 1.2, 4, 0, 0, -2, hair(BODY, BAND)).box(1.2, 2.6, 1.2, 0, -2, -3.6, DARK)); }
      });
      K.shine('eyes', head, p => {
        const eye = (x, y, s, z) => p.box(s, s, 0.6, x, y, z, (a, b, c, f, B) => B.w > 1 && f === 'f' && a === (x > 0 ? 0 : B.w - 1) && b === B.h - 1 ? '#fff4c8' : '#ffb040');
        for (const q of [-1, 1]) { eye(q * 1.3, 0.1, 1.7, -4.9); eye(q * 2.9, 0.4, 1, -4.8); eye(q * 1, 2.2, 0.9, -5.4); eye(q * 2.4, 2, 0.9, -5.3); }
      });
      const legs = [];
      for (let k = 0; k < 4; k++) for (const q of [-1, 1]) {
        const l = K.joint(q * 0.24, 0.5, -0.32 + k * 0.2); l.rotation.y = q * (-0.5 + k * 0.33);
        const up = K.joint(0, 0, 0, l), ring = (x, y, z) => speck((q > 0 ? x : 9 - x) % 5 === 4 ? CREAM : rnd(x, y, z) > 0.5 ? DARK : BODY, x, y, z); up.rotation.z = q * 0.7;
        K.put('thigh' + q, up, p => p.box(10, 1.7, 1.7, q * 5, -0.85, 0, ring).box(1.8, 2.2, 2.2, q * 9.6, -1.1, 0, DARK));
        const lo = K.joint(q * 0.6, 0, 0, up); lo.rotation.z = -q * 1.4; K.put('shin' + q, lo, p => p.box(8, 1.3, 1.3, q * 4, -0.65, 0, ring).at(q * 7.8, 0, 0, 0, 0, -q * 0.3, b => b.box(3, 0.9, 0.9, q * 1.4, -0.45, 0, (x) => (q > 0 ? x === 2 : x === 0) ? '#0e0a08' : DARK)));
        legs.push(l);
      }
      return { K, legs, head };
    };

    // a walking toadstool that hisses, swells up and bursts
    MOBS.boomshroom = () => {
      const K = kit('boomshroom'), CAP = '#cc3a2e', DEEP = '#8f1f1c', SPOT = '#f7efdc', STALK = '#ebdfc4', FOLD = '#c9b896', INK = '#2e2018';
      const stalk = (x, y, z, f, B) => speck((x * 3 + z * 5) % 7 === 0 ? FOLD : STALK, B.X + x, B.Y + y, B.Z + z);
      const legs = [-1, 1].map(q => { const l = K.joint(q * 0.14, 0.42, 0); K.put('leg', l, p => { p.box(3, 5, 3.2, 0, -4.8, 0, stalk); p.soft(4, 2.4, 4.6, 0, -6.7, -0.4, (x, y, z) => speck(y ? '#4a3628' : '#2a1d14', x, y, z)); for (const x of [-1, 1]) p.box(1, 1, 1.4, x, -6.7, -3, '#4a3628'); }); return l; });
      K.put('body', null, p => {
        p.soft(7.4, 9, 6.8, 0, 6.6, 0, (x, y, z, f, B) => {
          const m = Math.min(x, 6 - x);
          if (f === 'f') { if ((y === 6 && m === 1) || (y === 5 && (m === 1 || m === 2))) return INK; if (y === 6 && m === 2) return FOLD; if (y === 7 && m === 0) return INK; if (y === 7 && m === 1) return FOLD; if (y === 2 && m > 0 || y === 3 && m === 1) return y === 2 && m === 2 ? SPOT : INK; if (y === 4 && m === 0) return '#e8a090'; }
          return stalk(x, y, z, f, B);
        });
        p.soft(8.6, 3, 8, 0, 5.4, 0, stalk); p.soft(6, 4, 5.6, 0, 15, 0, stalk);
        p.box(11, 1, 10.4, 0, 14.6, 0, (x, y, z, f, B) => (x + z) % 3 === 0 ? speck(FOLD, x, y, z) : stalk(x, y, z, f, B)); for (const [x, z, h] of [[-4, -4.7, 2], [1, -4.9, 1.4], [4.4, -4.4, 2.2], [5, 1, 1.6], [-5, 2, 2], [0, 4.7, 1.6]]) p.box(1.6, h, 0.9, x, 14.8 - h, z, STALK);   // a frill round the stalk
      });
      const head = K.joint(0, 1.18, 0);
      const cap = (x, y, z, f, B) => { const a = B.X + x, b = B.Y + y, c = B.Z + z; return speck(f === 'b' ? DEEP : noise(a / 3.4 + 11, b / 3.4 + 5, c / 3.4 + 2) > 0.73 ? SPOT : mix(CAP, DEEP, Math.max(0, 0.5 - b / 9)), a, b, c); };
      K.put('head', head, p => {
        p.box(13, 1.4, 13, 0, -0.8, 0, (x, y, z, f) => { const u = x - 6, v = z - 6; return f === 'b' ? (Math.round(Math.atan2(v, u) * 7) & 1 ? '#a08a68' : '#d8c8a6') : speck('#b8a682', x, y, z); });
        p.soft(16, 4, 16, 0, 0.4, 0, cap); p.soft(13, 3.4, 13, 0, 3.6, 0, cap); p.soft(8, 2.4, 8, 0, 6.4, 0, cap);
        for (const [x, y, z, w] of [[3, 6.8, -4.6, 3], [-4.4, 6.8, 2.4, 3], [5.4, 3.9, 4.6, 3], [-5.6, 3.9, -4.6, 3], [0.6, 8.6, 0.8, 3], [-1.6, 6.8, -5.2, 2], [4.6, 6.8, 3, 2]]) p.box(w, 1, w, x, y, z, SPOT, { no: 'b' });
        for (const [x, y, w] of [[-3.6, 1.4, 3], [2.2, 1, 2], [5.6, 2, 2]]) p.box(w, 2, 0.8, x, y, -8.1, SPOT, { no: 'k' });
      });
      return { K, legs, head };
    };

    // a floating bell of cooling magma with a glowing core and a skirt of dangling ember tendrils
    MOBS.cinderjelly = () => {
      const K = kit('cinderjelly'), CRUST = '#3a1410', ROCK = '#6e2415', HOT = '#ff7a1e', WHITEHOT = '#ffe07a';
      // plates of crust with fire in the cracks between them
      const magma = heat => (x, y, z, f, B) => {
        const a = B.X + x + 80, b = B.Y + y + 80, c = B.Z + z + 80; let d1 = 9, d2 = 9, k = 0;
        for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let l = -1; l < 2; l++) { const p = Math.floor(a / 9) + i, q = Math.floor(b / 9) + j, r = Math.floor(c / 9) + l, d = Math.hypot(a / 9 - p - rnd(p, q, r), b / 9 - q - rnd(q, r, p + 9), c / 9 - r - rnd(r, p, q + 5)); if (d < d1) { d2 = d1; d1 = d; k = rnd(p, q, r + 3); } else if (d < d2) d2 = d; }
        const e = d2 - d1; return e < 0.02 * heat ? rgb(WHITEHOT) : e < 0.06 * heat ? rgb(HOT) : speck(e < 0.12 * heat ? '#a83a18' : mix(CRUST, ROCK, k), a, b, c, 1.4);
      };
      K.shine('bell', null, p => {
        p.soft(16, 5, 16, 0, 31.4, 0, magma(0.7), { r: 2 }); p.soft(26, 6, 26, 0, 27, 0, magma(0.8), { r: 2 }); p.soft(32, 9, 32, 0, 19.4, 0, magma(1), { r: 2 }); p.soft(35, 6, 35, 0, 14.4, 0, magma(1.2), { r: 2 });
        // the open underside: a white-hot heart
        p.box(24, 3, 24, 0, 12.4, 0, (x, y, z) => mix(HOT, WHITEHOT, noise(x / 3, y, z / 3))); p.soft(13, 4, 13, 0, 9, 0, (x, y, z) => mix(WHITEHOT, HOT, noise(x / 2, y / 2 + 4, z / 2) * 0.6)); p.soft(7, 3, 7, 0, 6.6, 0, (x, y, z) => mix('#fff6c8', HOT, noise(x, y, z) * 0.5));
        // brow and slanted eyes
        for (const q of [-1, 1]) p.at(q * 7.4, 23.2, -16.2, 0, 0, q * 0.22, b => { b.box(9, 4.4, 0.8, 0, -2.2, 0, CRUST); b.box(7, 2.4, 0.6, 0, -1.2, -0.4, (x, y, z, f, B) => (q > 0 ? x : 6 - x) === 1 ? '#4a1608' : y ? '#fff2a0' : '#ffc93c'); b.box(9.6, 1.6, 2, 0, 1.6, -0.6, ROCK); });
      });
      const head = K.joint(0, 1.18, -1.11);
      K.shine('mouth', head, p => p.box(11, 2, 0.7, 0, -1, 0, (x, y) => (x + y) % 3 === 0 ? CRUST : y ? '#ff8a24' : '#ffd35a').box(13, 0.7, 0.9, 0, 0.9, 0, CRUST).box(13, 0.7, 0.9, 0, -1.6, 0, CRUST));
      const arms = [];
      for (let k = 0; k < 12; k++) {
        const a = k / 12 * Math.PI * 2, r = k & 1 ? 0.95 : 0.6, len = 11 + ((k * 7) % 5) * 2.2 | 0, l = K.joint(Math.cos(a) * r, 0.8, Math.sin(a) * r);
        K.shine('string' + len, l, p => { for (let i = 0; i < len; i += 3) p.box(1.9 - i / len * 0.7, 2.6, 1.9 - i / len * 0.7, (i / 3 & 1) * 0.4 - 0.2, -i - 2.6, 0, (x, y, z) => y < 1 ? HOT : speck(mix('#a83a18', CRUST, i / len), x, y, z)); });
        const tip = K.joint(0, -len * PX, 0, l); K.shine('ember', tip, p => p.box(1.2, 3, 1.2, 0, -3, 0, HOT).soft(2.4, 3, 2.4, 0, -5.6, 0, (x, y, z) => y ? '#ffc23c' : '#fff0a8'));
        arms.push(l);
      }
      return { K, arms, head };
    };

    // a brass lantern-spirit: a hollow head on a column of smoke, with ember shards orbiting it
    MOBS.flare = () => {
      const K = kit('flare'), BRASS = '#cf9a34', DEEP = '#7c5216', LIGHT = '#f6d27a', DARK = '#2a190c';
      const brass = (x, y, z, f, B) => speck(rnd(B.X + x, B.Y + y + 7, B.Z + z) > 0.88 ? '#6f8a5c' : y === B.h - 1 ? LIGHT : y === 0 ? DEEP : BRASS, B.X + x, B.Y + y, B.Z + z);
      const head = K.joint(0, 1.22, 0);
      K.put('head', head, p => {
        p.soft(9, 2, 9, 0, 0, 0, brass); p.soft(9, 2, 9, 0, 6.6, 0, brass); p.soft(6, 1.6, 6, 0, 8.4, 0, brass); p.box(2.4, 1.4, 2.4, 0, 9.8, 0, brass);
        for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { p.box(1.4, 5.6, 1.4, x * 3.4, 1.4, z * 3.4, brass); p.at(x * 3.3, 8.4, z * 3.3, z * 0.35, 0, -x * 0.35, b => b.box(1.2, 2.6, 1.2, 0, 0, 0, (a, y) => y > 1 ? LIGHT : BRASS)); }
        for (const q of [-1, 1]) p.box(0.7, 5, 0.7, q * 4, 1.6, 0, brass).box(0.7, 5, 0.7, 0, 1.6, 4, brass);
        p.box(1, 3, 1, -1.5, 11, 0, brass).box(1, 3, 1, 1.5, 11, 0, brass).box(4, 1, 1, 0, 13.4, 0, brass);          // the ring it once hung from
        p.box(6, 2.4, 0.8, 0, 3, -3.8, DARK).box(6.6, 0.8, 1.2, 0, 5.2, -3.8, brass);
      });
      K.shine('flame', head, p => {
        p.box(5.4, 5, 5.4, 0, 1.8, 0, (x, y, z) => mix('#ffd45a', y > 2 ? '#ff6a1c' : '#fff6c4', 0.35 + noise(x, y, z) * 0.5));
        for (const q of [-1, 1]) p.box(1.9, 1.3, 0.6, q * 1.6, 3.5, -4.1, (x) => (q > 0 ? x === 0 : x === 1) ? '#ffffff' : '#fff2a0');
      });
      // smoke: thinner and more broken the lower it gets
      K.put('smoke', null, p => { [[5, 4, 15.4, 0], [4, 4, 12, 0.6], [3.4, 4, 8.4, -0.5], [2.4, 4, 4.8, 0.4], [1.6, 3, 2, -0.2]].forEach(([w, h, y, x], i) => p.at(x, y, 0, 0, i * 0.5, 0, b => b.box(w, h, w, 0, 0, 0, (a, c, d) => rnd(a + i * 5, c, d) < i * 0.09 ? null : speck(i < 1 ? '#8a5a34' : i < 2 ? '#5e4636' : '#43362e', a, c + i, d, 2)))); });
      const arms = [[0.98, '#ffb030', '#fff0b0', 0.46], [0.5, '#ff6a1c', '#ffc24a', 0.46]].map(([y, c, hot, r], j) => {
        const ring = K.joint(0, y, 0);
        K.shine('ring' + j, ring, p => { for (let k = 0; k < 4; k++) { const a = k / 4 * Math.PI * 2; p.at(Math.cos(a) * r * 16, 0, Math.sin(a) * r * 16, 0, -a, 0.18, b => b.box(1.9, 4, 1.9, 0, -2, 0, (x, q, z) => q > 1 ? hot : c).box(1.1, 6.8, 1.1, 0, -3.4, 0, (x, q) => q > 5 ? '#ffffff' : c)); } }); return ring;
      });
      return { K, arms, head };
    };

    // a tall wanderer in a hooded violet robe, one cyan eye glowing inside the hood
    MOBS.voidwalker = () => {
      const K = kit('voidwalker'), ROBE = '#432459', FOLD = '#2a1438', TRIM = '#8a60c4', PALE = '#c3a2ee', DARK = '#0b0710', EYE = '#60fff0';
      // folds run down the cloth, and stars gather toward the hem
      const cloth = (x, y, z, f, B) => {
        const a = B.X + x, b = B.Y + y, c = B.Z + z, u = f === 'l' || f === 'r' ? c + 40 : a + 40;
        if (b < 12 && b > 1 && rnd(a, b, c + 71) > 0.95 + b * 0.003) return rnd(a, b, c) > 0.5 ? '#9ff6ff' : '#e6d4ff';
        return speck(u % 4 === 0 ? FOLD : u % 4 === 2 ? mix(ROBE, TRIM, 0.16) : ROBE, a, b, c);
      };
      K.put('body', null, p => {
        p.box(12, 8, 10.4, 0, 0, 0, (x, y, z, f, B) => y < ((x * 5 + z * 3) % 4 === 0 ? 1 : 0) ? null : y === 1 || y === 2 && (x + z) % 3 === 0 ? speck(TRIM, x, y, z) : cloth(x, y, z, f, B));
        p.box(10.6, 7.4, 9, 0, 7.6, 0, cloth); p.box(9.2, 14, 7.6, 0, 14.6, 0, cloth);
        p.box(1.6, 21, 0.6, 0, 7, -4.2, (x, y, z) => y % 4 === 1 ? PALE : TRIM, { no: 'k' }); p.box(1.6, 9, 0.6, 0, 1, -5.1, TRIM, { no: 'k' });
        p.box(9.8, 1.8, 8.2, 0, 15, 0, (x, y, z, f) => f === 'f' && (x === 4 || x === 5) ? PALE : speck('#5d3a86', x, y, z));     // belt and sash
        p.at(2.6, 15.4, -4.2, 0, 0, 0.1, b => b.box(1.6, 6, 0.5, 0, -6, 0, '#5d3a86'));
        p.soft(12.4, 4, 8.6, 0, 27.4, 0, (x, y, z, f, B) => y === 0 ? speck(TRIM, x, y, z) : cloth(x, y, z, f, B)); for (const q of [-1, 1]) p.at(q * 5.8, 29.6, 0, 0, 0, q * -0.5, b => b.box(3, 1.4, 6.4, q * 1, 0, 0, (x, y, z) => speck(z % 3 ? '#5d3a86' : TRIM, x, y, z)));
      });
      const arms = [-1, 1].map(q => { const a = K.joint(q * 0.43, 1.96, 0); K.put('arm', a, p => {
        p.box(3, 9, 3.2, 0, -9, 0, cloth); p.box(3.8, 7, 4.2, 0, -14.8, 0.2, (x, y, z, f, B) => y < 2 ? speck(y ? TRIM : PALE, x, y, z) : cloth(x, y, z, f, B));
        p.box(1.8, 3, 1.8, 0, -16.4, 0, DARK); for (const x of [-0.8, 0, 0.8]) p.box(0.6, 3.4, 0.6, x, -19, -0.3 + Math.abs(x) * 0.4, (i, y) => y ? DARK : '#4a3a66');
      }); return a; });
      const head = K.joint(0, 2.0, 0);
      K.put('head', head, p => {
        // the hood is a shell, so the dark inside it is really inside
        const hem = (x, y, z, f, B) => z === 0 && f !== 'k' ? speck(TRIM, x, y, z) : cloth(x, y + 20, z, f, B);
        p.box(8.6, 1.6, 9, 0, 8.2, 0, hem); for (const q of [-1, 1]) p.box(1.4, 8.4, 9, q * 3.6, 0, 0, hem); p.box(6, 8.4, 1.4, 0, 0, 3.8, cloth); p.box(6, 1.4, 9, 0, -0.4, 0, hem);
        p.box(6.4, 1.6, 6.6, 0, 9.6, 1, cloth); p.at(0, 9.6, 3.6, -0.55, 0, 0, b => b.box(4, 3, 4, 0, -1.4, 0.4, cloth).box(2.2, 2, 2.6, 0, -1, 3, cloth)); p.box(5.8, 7.6, 5, 0, 0.8, 0.8, (x, y, z, f) => f === 'f' && y < 2 ? '#1a1028' : DARK);
      });
      K.shine('eye', head, p => p.box(3.2, 1, 0.5, 0, 4.8, -1.9, (x) => x === 1 ? '#ffffff' : EYE).box(1, 2.4, 0.4, 0, 4.1, -1.8, EYE).box(5, 0.5, 0.3, 0, 5.05, -1.75, '#1d7f86'));
      return { K, arms, head };
    };

    // the Void Wyrm: a long armoured serpent with glowing seams, two fin-wings and a crown of horns
    MOBS.wyrm = count => {
      const K = kit('wyrm'), HIDE = '#2e1944', EDGE = '#1a0d2a', SHEEN = '#4d2f70', BELLY = '#6b4a90', HORN = '#dcd3ea', GLOW = '#46ffe0', BLUE = '#2ab8ff', WEB = '#54327a';
      // overlapping scales four pixels wide, lighter on their near edge
      const scales = (x, y, z, f, B) => {
        const a = B.X + x + 64, b = B.Y + y + 64, c = B.Z + z + 64, [u, v] = f === 'l' || f === 'r' ? [b, c] : f === 't' || f === 'b' ? [a, c] : [a, b], row = v >> 2, i = (u + (row & 1) * 2) & 3, j = v & 3;
        if (f === 'b') return speck(v % 5 === 0 ? EDGE : BELLY, a, b, c); if ((f === 'l' || f === 'r') && y < 3) return speck(v % 5 === 0 ? EDGE : mix(BELLY, HIDE, 0.3), a, b, c);
        return speck(j === 0 && i < 3 || i === 3 && j === 1 ? mix(HIDE, EDGE, 0.7) : j > 1 && (i === 0 || i === 1) ? mix(HIDE, SHEEN, j === 3 ? 0.9 : 0.45) : HIDE, a, b, c, 0.8);
      };
      const horn = (x, y, z, f, B) => speck((B.Z + z) % 3 === 0 ? '#a99bbd' : HORN, x, y, z);
      const head = K.joint(0, 0, 0);
      K.put('head', head, p => {
        p.soft(22, 14, 22, 0, 2, 4, scales, { r: 2 }); p.soft(25, 13, 9, 0, 1, 11, scales, { r: 2 });
        p.soft(16, 8, 20, 0, 3.4, -15, scales, { r: 2 }); p.soft(12, 4, 7, 0, 9.4, -19.5, scales); p.box(8, 3, 14, 0, 11, -12, scales);     // snout
        for (const q of [-1, 1]) {
          p.at(q * 7.6, 13, -3.6, 0.22, q * 0.18, q * -0.25, b => b.soft(7, 4, 14, 0, 0, 0, scales)); p.at(q * 10.8, 5, 2, 0, q * -0.35, 0, b => b.box(3, 6, 10, 0, 0, 0, scales));                       // brows and cheeks
          for (const [y, z, l, r] of [[10, 9, 8, 0.75], [6, 11, 7, 0.95], [2.4, 11, 5, 1.1]]) p.at(q * 11, y, z, 0.1, q * r, 0, b => b.box(2.4, 2.4, l, 0, 0, l / 2, horn).box(1.3, 1.3, 3, 0, 0.5, l + 1.4, HORN));
          // big horns that sweep back and up, small ones between them
          p.at(q * 7, 14, 9, 0.55, q * 0.22, 0, b => b.box(4.4, 4.4, 9, 0, -2, 4, horn).at(0, 0, 8, -0.4, q * -0.1, 0, c => c.box(3.4, 3.4, 9, 0, -1.6, 4, horn).at(0, 0, 8, -0.45, q * -0.1, 0, d => d.box(2.2, 2.2, 8, 0, -1, 3.6, horn).box(1.2, 1.2, 4, 0, -0.5, 9, '#ffffff'))));
          p.at(q * 3, 15, 10, 0.8, q * 0.1, 0, b => b.box(2.4, 2.4, 8, 0, -1, 3, horn).box(1.2, 1.2, 3, 0, -0.4, 8, HORN));
          for (let i = 0; i < 6; i++) p.box(1.6, i % 2 ? 2.4 : 3.6, 1.6, q * 6.8, i % 2 ? 1.4 : 0.4, -23.4 + i * 3.2, (x, y) => y ? HORN : '#ffffff'); p.box(1.8, 4.4, 1.8, q * 4, -0.4, -24.2, HORN);
          p.box(2.4, 1.6, 1, q * 3.4, 9, -25.2, EDGE);
        }
      });
      K.shine('light', head, p => {
        for (const q of [-1, 1]) { p.at(q * 11.1, 9.6, -3.4, 0, q * 0.12, q * -0.12, b => b.box(0.9, 3.6, 6.4, 0, 0, 0, (x, y, z) => z === 3 ? '#0a2a2c' : y > 2 ? '#c8fff6' : GLOW)); p.at(q * 7.6, 9.4, -7.4, 0, 0, q * 0.3, b => b.box(4.6, 2.2, 0.6, 0, 0, 0, (x, y) => x === 2 ? '#0a2a2c' : GLOW)); p.box(1.4, 0.8, 0.5, q * 3.4, 9.4, -25.6, BLUE); }
        p.box(1.4, 0.7, 13, 0, 16, 3, GLOW); p.box(1.2, 0.7, 12, 0, 13.8, -11.6, GLOW); for (const q of [-1, 1]) for (const z of [2, 6]) p.at(q * 5, 15.8, z, 0, q * 0.6, 0, b => b.box(1, 0.6, 5, 0, 0, 0, BLUE));
      });
      const jaw = K.joint(0, 0.12, -0.3, head);
      K.put('jaw', jaw, p => {
        p.soft(14, 4, 23, 0, -3.6, -10, (x, y, z, f, B) => f === 't' ? speck('#7a2a5a', x, y, z) : scales(x, y, z, f, B)); p.soft(8, 3, 6, 0, -5.2, -17, scales); p.at(0, -4.6, -20, 0.7, 0, 0, b => b.box(2, 5, 2, 0, -4, 0, horn));
        for (const q of [-1, 1]) for (let i = 0; i < 5; i++) p.box(1.4, i % 2 ? 2 : 3, 1.4, q * 5.6, 0, -19.6 + i * 3.4, (x, y) => y > 1 ? '#ffffff' : HORN);
      });
      K.shine('throat', jaw, p => p.box(4, 0.8, 15, 0, 0.4, -8, (x, y, z) => mix('#b466ff', GLOW, z / 15)).box(9, 4, 1, 0, 0.6, 1.2, '#b466ff'));
      const segs = [], legs = [];
      for (let i = 0; i < count; i++) {
        const s = Math.max(0.45, 1.4 - i * 0.068) * 16, len = Math.max(s * 1.7, 23), q = K.joint(0, 0, 0), last = i === count - 1; q.visible = false;
        // body pieces face +z (they are turned toward the piece in front)
        K.put('seg' + i, q, p => {
          p.soft(s, s, len, 0, -s / 2, 0, scales, { r: s > 14 ? 2 : 1 }); p.soft(s + 1.6, s * 0.8, len * 0.36, 0, -s * 0.36, len * 0.22, scales); p.box(s * 0.72, 1.4, len * 0.9, 0, -s / 2 - 1, 0, (x, y, z) => speck(z % 5 === 0 ? EDGE : BELLY, x, y, z));
          // a back plate in three steps, leaning back
          p.at(0, s / 2 - 1, len * 0.06, 0.2, 0, 0, b => { [[2.6, 0.7, 0.2, 0], [2.1, 0.5, 0.18, 0.08], [1.7, 0.32, 0.16, 0.16]].reduce((y, [w, l, h, back]) => { b.box(w, s * h + 1, len * l, 0, y, -len * back, scales); return y + s * h; }, 0); b.box(1.2, s * 0.2, len * 0.14, 0, s * 0.54, -len * 0.24, horn); });
          if (i % 2 === 0 && i > 1 && !last) for (const k of [-1, 1]) p.at(k * s / 2, -s * 0.1, 0, 0, k * 2.5, k * -0.2, b => b.box(1.8, 1.8, s * 0.5, 0, 0, s * 0.2, horn).box(1, 1, s * 0.2, 0, 0.4, s * 0.5, HORN));
          if (last) { p.at(0, 0, -len * 0.4, 0, 0, 0, b => b.box(1.6, 14, 5, 0, -5, -2, scales).box(1.4, 19, 5, 0, -7, -6.6, scales).box(1.2, 12, 4, 0, -3, -11, WEB)); for (const k of [-1, 1]) p.at(0, 0, -len * 0.4, 0, k * 0.5, 0, b => b.box(8, 1, 7, k * 4, 0, -3, WEB)); }
        });
        K.shine('seam' + i, q, p => {
          const c = i % 3 ? GLOW : BLUE; for (const k of [-1, 1]) { p.box(0.7, 1.4, len * 0.6, k * (s / 2 + 0.1), s * 0.12, -len * 0.06, (x, y, z) => z % 4 === 3 ? dim(c, 0.4) : c); p.at(k * 1.15, s / 2 - 1, len * 0.06, 0.2, 0, 0, b => b.box(0.6, 1, len * 0.4, 0, s * 0.2 + 1.2, -len * 0.08, c)); }
          if (last) p.box(0.9, 19, 1, 0, -7, -len * 0.4 - 9.2, GLOW).box(0.7, 12, 0.9, 0, -3, -len * 0.4 - 13, BLUE);
        });
        if (i === 1) for (const k of [-1, 1]) {
          // a wing in two halves: bones along the front and fingers through a torn web
          const web = (from, to) => (x, y, z, f, B) => {
            const u = from + (k > 0 ? x : B.w - 1 - x) / B.w * (to - from), depth = (B.d - 1 - z) / B.d, edge = 0.98 - u * 0.42 - Math.abs(Math.sin(u * Math.PI * 4.5)) * 0.16;
            if (depth > edge || (rnd(x >> 1, 4, z >> 1) > 0.95 && depth > 0.35)) return null;
            return Math.abs(Math.sin(u * Math.PI * 4.5)) > 0.96 || depth < 0.05 ? speck(EDGE, x, y, z) : speck(mix(WEB, BLUE, Math.max(0, depth - 0.45) * 0.5), x, y, z, 1.5);
          };
          const w = K.joint(k * s * PX / 2, 0.2 * s * PX, 0.2, q);
          K.put('wing' + k, w, p => { p.box(24, 0.8, 26, k * 12, 0, -8, web(0, 0.5)); p.box(25, 3, 3, k * 12, -1, 5, scales); p.at(k * 24, 0.4, 5, 0, 0, 0, b => b.soft(4, 4, 4, 0, -2, 0, scales).box(1.6, 1.6, 6, 0, -0.4, 4, HORN)); });
          K.shine('vein' + k, w, p => p.box(23, 0.8, 0.8, k * 12, 1.9, 5, GLOW));
          const tip = K.joint(k * 1.5, 0, 0, w); w.userData.tip = tip;
          K.put('tip' + k, tip, p => { p.box(26, 0.8, 26, k * 13, 0, -8, web(0.5, 1)); p.box(26, 2, 2, k * 13, -0.6, 5, scales); p.box(4, 1, 1.4, k * 27.6, -0.2, 4.6, HORN); });
          K.shine('tipvein' + k, tip, p => p.box(25, 0.7, 0.7, k * 13, 1.3, 5, GLOW));
          legs.push(w);
        }
        segs.push(q);
      }
      return { K, legs, arms: [jaw], head, segs, trail: [] };
    };

    // segs: how many body pieces the Void Wyrm has
    function mob(type, segs) {
      const m = (MOBS[type] || MOBS.zombie)(segs), K = m.K; delete m.K;
      if (m.lids) m.lids.visible = false;
      return Object.assign({ g: K.g, mats: K.mats, legs: [], arms: [], head: null, fleece: null, tail: null, lids: null, seed: Math.random() * 100 }, m);
    }

    // =================================================================
    //  Miners
    // =================================================================
    const SKINS = ['#f3cba8', '#e6b286', '#cf9566', '#a66e48', '#774c33', '#fbdcc6'], HAIRS = ['#33262a', '#6b4226', '#b0703a', '#dcab4e', '#5a5560', '#a8472f'], EYES = ['#3f73b4', '#4c7f3e', '#6b4024'];
    // the same name always gives the same person
    const hashOf = name => { let h = 2166136261; for (const ch of String(name || 'Miner')) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); return (h ^ (h >>> 15)) >>> 0; };
    function look(name) { const h = hashOf(name); return { skin: h % 6, hair: (h >>> 3) % 6, style: (h >>> 7) % 4, beard: (h >>> 10) % 4 === 0, eyes: (h >>> 13) % 3 }; }
    const LEATHER = '#6e4a2b', STRAP = '#48301c', METAL = '#b9bcc4', GOLD = '#e2b94c';
    const shirt = c => (x, y, z, f, B) => speck((B.Y + y + 40) % 4 === 0 ? dim(c, 0.86) : c, B.X + x, B.Y + y, B.Z + z, 0.8);
    const denim = c => (x, y, z, f, B) => speck((B.X + x + B.Y + y + B.Z + z + 90) % 4 === 0 ? dim(c, 0.88) : c, B.X + x, B.Y + y, B.Z + z, 0.8);
    function forearm(p, skin, c) {   // from a rolled-up sleeve down to a work glove; the arm hangs from its shoulder
      p.box(3.2, 5.4, 3.4, 0, -4.4, 0, shirt(c)); p.box(3.6, 1.4, 3.8, 0, -5.4, 0, mix(c, '#ffffff', 0.25)); p.box(2.7, 3, 2.9, 0, -8, 0, skin);
      p.box(3.3, 3.4, 3.5, 0, -11, 0, (x, y, z) => speck(y === 2 ? '#7d5630' : '#b5824a', x, y, z)); p.box(3.7, 1, 3.9, 0, -8.6, 0, '#7d5630');
    }
    const seen = {};
    function miner(color, name) {
      let L = look(name); const c = color, same = seen[c] || (seen[c] = []);
      if (bottom > H - 60 && same.length) L = same[hashOf(name) % same.length]; else same.push(L);      // the picture is nearly full: borrow a look that is already in it
      const id = 'miner' + c, me = id + '/' + [L.skin, L.hair, L.style, L.beard, L.eyes].join(''), K = kit(''), skin = SKINS[L.skin], hair = HAIRS[L.hair];
      // trousers: the player's colour, darkened and pulled toward denim blue so shirt and trousers read apart
      const DENIM = mix(dim(c, 0.46), '#26344e', 0.45), INK = '#201a20', cheek = mix(skin, '#e0584c', 0.22), H2 = (x, y, z) => speck(hair, x, y, z, 1.6);
      const limb = (key, x, y, draw) => { const j = K.joint(x, y, 0); K.put(key, j, draw); return j; };
      const leg = q => limb(id + 'leg' + q, q * 0.13, 0.75, p => {
        p.box(3.9, 9, 4, 0, -9, 0, (x, y, z, f, B) => f === 'f' && y > 2 && y < 6 ? speck(y === 3 || y === 5 ? STRAP : LEATHER, x, y, z) : denim(DENIM)(x, y, z, f, B));      // knee pads
        p.box(4.3, 3.6, 4.4, 0, -11.2, 0, (x, y, z, f) => speck(y === 3 ? '#7a5c40' : f === 'f' && x === 2 ? '#a08a68' : '#46342a', x, y, z)); p.box(4.3, 2, 1.6, 0, -11.2, -2.9, '#46342a'); p.box(4.6, 0.9, 6, 0, -12, -0.6, '#1f1814');
      });
      const legL = leg(-1), legR = leg(1);
      K.put(id + 'body', null, p => {
        p.box(8, 11.6, 4.6, 0, 12, 0, (x, y, z, f, B) => {
          const m = Math.min(x, 7 - x);
          if (y < 2) return speck(f === 'f' && (x === 3 || x === 4) ? GOLD : STRAP, x, y, z);
          if (f === 'f' || f === 'k') { if (y < 8 && (m > 0 || y < 5)) { if (f === 'f' && y > 3 && y < 7 && x > 1 && x < 6) return speck(y === 6 ? mix(DENIM, '#ffffff', 0.3) : dim(DENIM, 0.8), x, y, z); return denim(DENIM)(x, y, z, f, B); } if (m === 1 || (f === 'k' && m === 2 && y < 10)) return y === 8 && f === 'f' ? GOLD : denim(DENIM)(x, y, z, f, B); }
          else if (y < 5) return denim(DENIM)(x, y, z, f, B);
          if (y > 10) return mix(c, '#ffffff', 0.3); return shirt(c)(x, y, z, f, B);
        });
        for (const q of [-1, 1]) p.box(2, 2.4, 1.2, q * 2.8, 12.2, -2.6, (x, y, z) => speck(y ? STRAP : LEATHER, x, y, z));                       // pouches
        p.soft(6.4, 7, 3, 0, 14.4, 3.6, (x, y, z, f) => f === 'k' && (x === 1 || x === 4) ? speck(STRAP, x, y, z) : f === 'k' && y === 3 && (x === 2 || x === 3) ? GOLD : speck(y > 4 ? '#8d633a' : '#7a5330', x, y, z));
        p.soft(8.4, 2.8, 2.8, 0, 21, 3.6, (x, y, z, f) => f === 'l' || f === 'r' ? ((y + z) % 2 ? '#e9dcc0' : mix(c, '#ffffff', 0.4)) : x === 2 || x === 5 ? speck(STRAP, x, y, z) : speck(mix(c, '#e9dcc0', 0.55), x, y, z));   // bedroll
      });
      const arm = q => limb(me + 'arm' + q, q * 0.36, 1.42, p => { p.soft(3.8, 3, 4, 0, -1.4, 0, shirt(c)); forearm(p, skin, c); p.box(1, 2, 1.2, -q * 1.7, -10, -1.2, LEATHER); });
      const armL = arm(-1), armR = arm(1), head = K.joint(0, 1.47, 0);
      K.put(me + 'head', head, p => {
        p.box(4, 1.4, 3.6, 0, -0.6, 0.2, dim(skin, 0.8));
        p.box(7.4, 7.4, 7.4, 0, 0, 0, (x, y, z, f) => {
          const m = Math.min(x, 6 - x), s = f === 'l' || f === 'r';
          if (f === 'f') {
            if (y === 3 && m === 1) return '#fbf7f0'; if (y === 3 && m === 2) return EYES[L.eyes]; if (y === 4 && (m === 1 || m === 2)) return H2(x, y, z);
            if (L.beard && (y < 2 || (y === 2 && m < 1)) && !(y === 1 && m === 3)) return H2(x, y, z); if (y === 1 && m > 1) return mix(skin, '#8a3040', 0.5); if (y === 3 && m === 3) return dim(skin, 0.86); if (y === 2 && m === 1) return cheek;
            if (y > 5 || (m === 0 && y > 3)) return H2(x, y, z);
          }
          if (s && L.beard && y < 2 && z < 4) return H2(x, y, z);
          if (f === 't' || (f === 'k' && y > (L.style % 2 ? 0 : 2)) || (s && (z > 4 && y > (L.style % 2 ? 0 : 2) || y > 4))) return H2(x, y, z);
          return speck(f === 'b' ? dim(skin, 0.8) : skin, x, y, z, 0.5);
        });
        for (const q of [-1, 1]) p.box(0.9, 2, 1.6, q * 4, 2.8, 0.2, (x, y) => y ? skin : dim(skin, 0.85));
        p.box(1.3, 1.3, 0.9, 0, 1.9, -4, dim(skin, 0.95)); if (L.beard) p.box(5, 2, 1, 0, -0.6, -3.7, H2);
        if (L.style === 1) p.soft(7.6, 6, 2.4, 0, -2, 3.4, H2); if (L.style === 3) { p.soft(2.6, 3, 2.4, 0, 1, 4.6, GOLD); p.soft(2.4, 6, 2.2, 0, -4.4, 4.8, H2); }
        // helmet: a stepped shell with a ridge, a brim that sticks out in front, and a lamp
        const shell = (x, y, z, f, B) => speck(f === 't' && (x === 0 || x === B.w - 1) ? dim(c, 0.9) : y === B.h - 1 ? mix(c, '#ffffff', 0.28) : c, x, y, z, 0.8), dark = dim(c, 0.58);
        p.box(9.6, 1, 10, 0, 5.4, 0, dark); p.box(7, 1, 1.6, 0, 5.2, -5.4, dark); p.soft(8.8, 3.6, 8.8, 0, 6, 0, shell); p.box(6.4, 1, 6.4, 0, 9.4, 0, shell); p.box(1.8, 1, 8.6, 0, 9.4, 0, mix(c, '#ffffff', 0.4)); p.box(1.4, 0.8, 5.4, 0, 10.4, 0, mix(c, '#ffffff', 0.5));
        p.box(3.4, 3.2, 1.2, 0, 6.3, -4.8, (x, y, z) => speck(METAL, x, y, z)); p.box(9.1, 0.9, 9.1, 0, 6.6, 0, STRAP, { no: 'tbf' }); p.box(2, 2, 1, 0, 6.4, 4.7, '#2c2c34');
      });
      K.shine('lamp', head, p => p.box(2.2, 2, 0.5, 0, 6.9, -5.5, (x, y) => x === 0 && y ? '#ffffff' : '#ffe79a'));
      const lids = K.put(me + 'lids', head, p => { for (const q of [-1, 1]) p.box(2.1, 1.06, 0.3, q * 1.6, 3.17, -3.72, dim(skin, 0.9)); }); lids.visible = false;
      return { g: K.g, mats: K.mats, legL, legR, armL, armR, head, lids };
    }
    // your own arm: elbow at the bottom, fingers curled round at the top
    // which way it points on screen: the hand goes away from you and up a little, the thumb is on top
    const GRIP = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, -1, 0), new THREE.Vector3(0, 0, -1), new THREE.Vector3(1, 0, 0)))
      .premultiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.3, 0.5, 0.02, 'YXZ')));
    function fist(color, name) {
      const L = look(name), skin = SKINS[L.skin], PALM = '#b5824a', FINGER = '#c8965a', SEAM = '#7d5630', tan = (a, b) => (x, y, z, f) => speck(b && f === 'b' ? b : a, x * 3, y * 5, z * 3, 0.8);
      return shape('fist' + color + L.skin, q => q.turn(GRIP, p => {
        // the hand goes along +y, the thumb is on the -x side, and the fingers close towards -z round a handle that runs along x at y 3.1, z -2.4
        p.soft(4.8, 5, 3.4, 0, -0.6, 0.2, tan(PALM)); p.box(5.1, 0.8, 3.8, 0, 0.2, 0.2, SEAM); p.box(3.6, 1.6, 0.5, 0, 1.8, 2, tan(FINGER));
        for (let i = 0; i < 4; i++) { const x = -1.8 + i * 1.2, s = i === 3 ? 0.4 : i === 1 ? -0.2 : 0; p.box(1.06, 1.5 - s, 5.4, x, 3.9, -1.4, tan(FINGER, SEAM)); p.box(1.06, 3.4 - s, 1.2, x, 1.2 + s, -4, tan(FINGER, SEAM)); }
        p.at(-2.6, 1.2, -1, 0.55, 0, 0.1, b => { b.box(1.5, 3.4, 1.7, 0, 0, 0, tan(PALM)); b.box(1.3, 1, 1.9, 0, 3.2, -0.2, tan(FINGER)); });
        // the forearm drops away from the wrist
        p.at(0, -0.4, 0.2, 0, 0, 0.62, b => { b.box(5.4, 2, 4.4, 0, -2, 0, SEAM); b.box(4, 4, 3.6, 0, -5.6, 0, (x, y, z) => speck(skin, x, y, z, 0.6)); b.box(5.6, 1.6, 5.2, 0, -7, 0, mix(color, '#ffffff', 0.25)); b.box(5, 16, 4.6, 0, -23, 0, shirt(color)); });
      }));
    }
    const skinMat = () => new THREE.MeshBasicMaterial({ map: tex, vertexColors: true, alphaTest: 0.5 });

    // =================================================================
    //  The drone, and what it becomes
    // =================================================================
    // a slate-and-brass drone with a light bar for a face. index.html colours `face` and squeezes `bar` with its mood
    function drone() {
      const K = kit('drone'), SLATE = '#36414f', DEEP = '#222a34', TRIM = '#c9a24a', INK = '#11151b';
      const panel = (x, y, z, f, B) => (f !== 'f' && ((f === 'l' || f === 'r' ? z : x) === 3 || y === 2)) ? speck(DEEP, x, y, z) : speck(rnd(x * 3, y * 5, z * 7) > 0.94 ? TRIM : SLATE, x, y, z);
      K.put('body', null, p => {
        p.soft(6.8, 4.4, 6.2, 0, -2.2, 0.1, panel); p.soft(5, 1.6, 4.4, 0, 1.8, 0.4, (x, y, z, f) => f === 't' && (x + z) % 2 ? DEEP : speck(SLATE, x, y, z));
        p.box(7, 0.6, 0.5, 0, 1.8, -3.2, TRIM).box(7, 0.6, 0.5, 0, -2, -3.2, TRIM); for (const q of [-1, 1]) p.box(0.6, 4.2, 0.5, q * 3.3, -2, -3.2, TRIM); p.box(6, 3.2, 0.3, 0, -1.4, -3.1, (x, y) => (x + y) % 2 ? INK : '#171d26');
        // two ducted fans on short arms
        for (const q of [-1, 1]) p.at(q * 4.6, -0.2, 0.8, 0, 0, q * 0.12, b => { b.box(1.8, 0.8, 1.2, q * -0.9, -0.4, 0, TRIM); for (const [w, d, x, z] of [[4, 0.8, 0, -1.7], [4, 0.8, 0, 1.7], [0.8, 4, -1.7, 0], [0.8, 4, 1.7, 0]]) b.box(w, 1.6, d, q * 1.6 + x, -0.8, z, (x1, y) => y ? TRIM : '#8a6c2c'); b.box(1, 1.2, 1, q * 1.6, -0.6, 0, INK).box(2.8, 0.3, 0.6, q * 1.6, 0.2, 0, '#8d97a4').box(0.6, 0.3, 2.8, q * 1.6, 0.2, 0, '#8d97a4'); });
        p.box(0.4, 2.6, 0.4, 1.8, 3, 1, TRIM); p.box(1, 0.4, 1, 1.8, 3, 1, TRIM); p.box(0.4, 1.4, 0.4, -1.8, 3, 1.4, TRIM); p.box(2.6, 0.8, 2.6, 0, -3, 0, INK); p.box(1.6, 1, 1, 0, -1, 3.2, TRIM);
      });
      const lit = c => { const m = new THREE.MeshBasicMaterial({ color: c, map: tex, vertexColors: true }); m.userData.base = new THREE.Color(c); m.userData.lit = true; K.mats.push(m); return m; };
      const face = lit(0x4fe3d2), tip = lit(0xff9a2e), jet = lit(0x2fb8ac), piece = (n, m, draw) => { const q = new THREE.Mesh(shape('drone/' + n, draw, true), m); K.g.add(q); return q; };
      const bar = piece('bar', face, p => p.box(4.8, 0.8, 0.2, 0, -0.24, -3.3, (x) => x === 0 || x === 4 ? '#b0b0b0' : '#ffffff'));
      piece('tip', tip, p => p.box(0.9, 0.9, 0.9, 1.8, 5.4, 1, '#ffffff').box(0.6, 0.6, 0.6, -1.8, 4.3, 1.4, '#c0c0c0')); piece('jet', jet, p => p.box(1.8, 0.5, 1.8, 0, -3.4, 0, '#ffffff').box(1, 0.8, 1, 0, -4, 0, '#d0d0d0'));
      Object.assign(K.g.userData, { mats: K.mats, bar, face, tip }); return K.g;
    }
    // later on, at night: a tall shape in the dark with the drone's light bar for a head
    function watcher() {
      const K = kit('watcher'), ink = [7, 8, 11], INK = () => ink, coat = (x, y) => y < 2 + (x * 5) % 5 ? null : ink;
      K.put('body', null, p => {
        for (const q of [-1, 1]) p.box(1.8, 13, 1.8, q * 1.9, 11, 0, INK).box(1.5, 12, 1.5, q * 1.9, 0, 0.3, INK).box(1.8, 1, 4, q * 1.9, 0, -0.8, INK);
        p.box(6.4, 16, 3.4, 0, 24, 0, INK); p.box(8.4, 3, 3.6, 0, 37.4, 0, INK); p.box(7.4, 15, 0.8, 0, 14, 2, coat); for (const q of [-1, 1]) p.box(0.8, 14, 3.6, q * 3.3, 15, 0.2, (x, y, z) => coat(z, y));
        p.box(2, 3, 2, 0, 40, 0, INK); p.soft(7.2, 5, 6.4, 0, 41.4, 0, INK); p.box(1, 4, 1, 1.8, 46, 1, INK);
      });
      const arm = q => { const j = K.joint(q * 0.3, 2.42, 0); K.put('arm', j, p => { p.box(1.5, 13, 1.5, 0, -13, 0, INK).box(1.3, 12, 1.3, 0, -24.6, 0, INK); for (const x of [-0.7, 0, 0.7]) p.box(0.5, 5, 0.5, x, -29, 0, INK); }); j.rotation.z = q * -0.08; return j; };
      const armL = arm(-1), armR = arm(1), eye = new THREE.MeshBasicMaterial({ color: 0xff3b3b, map: tex, vertexColors: true });
      K.g.add(new THREE.Mesh(shape('watcher/eye', p => p.box(6.2, 1.1, 0.3, 0, 43.4, -3.3, (x) => x % 5 ? '#ffffff' : '#a0a0a0'), true), eye)); Object.assign(K.g.userData, { armL, armR, eye }); return K.g;
    }

    // =================================================================
    //  Things that fly, and things that float
    // =================================================================
    // points along +z, like THREE's lookAt
    function arrow() {
      return new THREE.Mesh(shape('arrow', p => {
        p.box(0.8, 0.8, 11, 0, -0.4, 0, (x, y, z) => speck(z % 4 ? '#8f6a3e' : '#6e4e2b', x, y, z)); p.box(1.6, 1.4, 1.4, 0, -0.7, 4.6, '#5c4024').box(2, 0.8, 1.4, 0, -0.4, 5.9, '#8d9098').box(1.2, 0.7, 1.2, 0, -0.35, 7, '#b4b8c0').box(0.5, 0.5, 0.8, 0, -0.25, 7.9, '#e4e8ee');
        const vane = (x, y, z, f, B) => (B.d - 1 - z) === 0 ? null : speck(z === 1 ? '#c8352c' : '#efece4', x, y, z); p.box(3.4, 0.3, 4, 0, -0.15, -4, vane, { faces: 'tb' }).box(0.3, 3.4, 4, 0, -1.7, -4, vane, { faces: 'lr' });
      }), skinMat());
    }
    const SHOTS = {
      fireball: p => { const fire = (x, y, z) => mix('#fff0a0', '#e8420e', noise(x / 2.4 + 3, y / 2.4, z / 2.4) * 1.2 - 0.1); p.soft(8, 8, 8, 0, -4, 0, fire, { r: 2 }); p.box(10, 4, 4, 0, -2, 0, fire).box(4, 10, 4, 0, -5, 0, fire).box(4, 4, 10, 0, -2, 0, fire); for (const [x, y, z] of [[3, 2, 2], [-4, 1, -2], [1, -4, 3], [-2, 3, -3]]) p.box(2.4, 2.4, 2.4, x, y, z, '#5a1c0c'); },
      ember: p => p.soft(4, 4, 4, 0, -2, 0, (x, y, z) => rnd(x, y, z) > 0.4 ? '#ffd040' : '#ff8a1c').box(1.6, 6, 1.6, 0, -3, 0, '#fff2b0').box(6, 1.6, 1.6, 0, -0.8, 0, '#ffb82e'),
      bolt: p => { const v = (x, y, z) => mix('#f0d8ff', '#8a34e0', noise(x / 2, y / 2 + 8, z / 2) * 1.1); p.soft(8, 8, 8, 0, -4, 0, v, { r: 2 }); for (const [w, h, d] of [[13, 2, 2], [2, 13, 2], [2, 2, 13]]) p.box(w, h, d, 0, -h / 2, 0, (x, y, z, f, B) => Math.abs((B.w > 2 ? x : B.h > 2 ? y : z) - 6) > 4 ? '#46ffe0' : '#d0a0ff'); },
      pearl: p => p.soft(3.9, 3.9, 3.9, 0, -1.95, 0, (x, y, z, f) => y === 3 || (y === 2 && x === 1) ? '#b8fff0' : y === 0 ? '#0f6a66' : speck('#2cc4b0', x, y, z)),
      egg: p => { const s = (x, y, z) => rnd(x, y, z + 4) > 0.8 ? '#cbb68e' : y ? '#f3ead4' : '#d8c8a4'; p.box(2.1, 3.4, 2.1, 0, -1.7, 0, s).box(3, 1.9, 1.9, 0, -1.2, 0, s).box(1.9, 1.9, 3, 0, -1.2, 0, s); }
    };
    const shot = kind => new THREE.Mesh(shape('shot/' + kind, SHOTS[kind] || SHOTS.ember, true), skinMat());
    // the twelve edges of a cube, as bars
    const cage = (key, size, bar, c1, c2) => { const m = new THREE.Mesh(shape('cage/' + key, p => { const s = size / 2; for (const a of [-s, s]) for (const b of [-s, s]) { const paint = (x, y, z) => (x + y + z) % 4 ? c1 : c2; p.box(size, bar, bar, 0, a - bar / 2, b, paint).box(bar, size, bar, a, -s, b, paint).box(bar, bar, size, a, b - bar / 2, 0, paint); } for (const x of [-s, s]) for (const y of [-s, s]) for (const z of [-s, s]) p.box(bar * 1.9, bar * 1.9, bar * 1.9, x, y - bar * 0.95, z, '#ffffff'); }, true), skinMat()); return m; };
    // the End crystal: a cut gem in two turning cages
    // a round glow in fat pixels that always faces you, so a crystal can be picked out from across the island
    let glowMat = null;
    function halo() {
      if (!glowMat) {
        const n = 24, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), im = x.createImageData(n, n);
        for (let i = 0; i < n * n; i++) { const d = Math.hypot(i % n - n / 2 + 0.5, (i / n | 0) - n / 2 + 0.5) / (n / 2), k = Math.max(0, Math.round((1 - d) * (1 - d) * 9) / 9); im.data.set([226 * k, 130 * k, 255 * k, 255], i * 4); }
        x.putImageData(im, 0, 0); const m = new THREE.CanvasTexture(c); m.magFilter = THREE.NearestFilter; m.generateMipmaps = false; m.minFilter = THREE.LinearFilter;
        glowMat = new THREE.SpriteMaterial({ map: m, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false });
      }
      const s = new THREE.Sprite(glowMat); s.scale.set(3.6, 3.6, 1); return s;
    }
    function crystal() {
      const g = new THREE.Group(), core = new THREE.Mesh(shape('crystal', p => {
        const cut = (x, y, z, f, B) => { const k = noise((B.X + x) / 2.6 + 9, (B.Y + y) / 2.6 + 9, (B.Z + z) / 2.6); return x + y + z === B.w + B.h - 2 ? '#fff0ff' : mix('#ff9cf4', '#8a30e0', k * 1.3 - 0.15); };
        p.box(6, 6, 6, 0, -3, 0, cut).box(3.6, 11, 3.6, 0, -5.5, 0, cut).box(11, 3.6, 3.6, 0, -1.8, 0, cut).box(3.6, 3.6, 11, 0, -1.8, 0, cut);
      }, true), skinMat());
      const a = cage('in', 12, 1, '#ffd0ff', '#e090ff'), b = cage('out', 17, 0.8, '#d0a0ff', '#9a58f0'); g.add(core, a, b, halo()); g.userData = { core, cage: a, cage2: b }; return g;
    }
    // an XP orb, one block big (index.html scales and tints it)
    const orb = () => new THREE.Mesh(shape('orb', p => { const c = (x, y, z, f, B) => y > B.h / 2 && x < B.w / 2 ? '#ffffff' : y < 3 ? '#8a9a6a' : '#d8e8b0'; p.soft(12, 12, 12, 0, -6, 0, c, { r: 3 }).box(16, 6, 6, 0, -3, 0, c).box(6, 16, 6, 0, -8, 0, c).box(6, 6, 16, 0, -3, 0, c); }, true), skinMat());

    // makes every creature's shape and picture once, so meeting the first one never stops the game
    let warmed = false; const warm = segs => { if (warmed) return; warmed = true; for (const type of Object.keys(MOBS)) mob(type, segs); };
    return { mob, warm, miner, fist, drone, watcher, GRIP, arrow, shot, crystal, orb, skinMat, tex, types: Object.keys(MOBS), used: () => bottom };
  };
})();
