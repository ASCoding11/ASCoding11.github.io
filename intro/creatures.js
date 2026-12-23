/*
 * The intro film's two animals (see intro/ in README.md): a tiger and a phoenix, the two halves of the ASCoding
 * logo, made here in code. Each is ONE skinned mesh (one draw call): a skin lofted over cross-sections, legs or
 * feather cards joined on, then posed from the film's clock alone, so any moment of the film can be drawn by itself.
 *
 *   ASCreatures(THREE, ASSurf, quality) -> { tiger, phoenix, embers, sparks, shadow, track, pace, dispose }
 *
 * The tiger's skin, legs and gait are this site's own Long Hunt animals (e63334287a3deaa3/longhunt/js/animals.js)
 * copied and reworked for a big cat, so the film doesn't lean on a game's files. The phoenix, its feathers, the
 * embers and the tiger's small shadow are new. Nothing here is downloaded or traced.
 *
 * An animal faces +z, stands on y = 0 and its own left is +x. Sizes are metres before its group is scaled.
 * Rings of a body: B(z, top, bottom, half width, k, square) or N(z, y, angle, up, down, half width, k, square),
 * where k says which bones move that ring (0 hips, 1 chest, 2 neck, 3 upper neck, 4 head) and may lie between two.
 * Rings of a leg: [y, z, front, back, half width, k, x] with k 0 body, 1 upper, 2 lower, 3 foot.
 */
(function () {
  'use strict';
  window.ASCreatures = function (T, S, Q) {
    var PI = Math.PI, TAU = PI * 2, RAD = PI / 180, U = S.U;
    function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
    function lerp(a, b, t) { return a + (b - a) * t; }
    function smooth(a, b, v) { var t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
    function bump(v, w) { return Math.exp(-(v * v) / (w * w)); }
    function spow(v, e) { return v < 0 ? -Math.pow(-v, e) : Math.pow(v, e); }
    function copy(o, more) { var c = {}, k; for (k in o) c[k] = o[k]; for (k in more) c[k] = more[k]; return c; }

    /* ---------- the palette (the logo's orange and maroon, and what fire and fur need round them) ---------- */
    var PAL = {
      furTop: '#8E4215', furSide: '#B8661F', furPale: '#B9AE99', stripe: '#0E0B09', pad: '#3A2A22', nose: '#8A4A40', amber: '#D99A2B', pupil: '#050404',
      maroon: '#5E0D0A', crimson: '#A3160F', flame: '#E2571A', gold: '#F4B53C', hot: '#FFE9B0', beak: '#E3A52C', talon: '#B9822A', dark: '#1A120D', shade: '#000000'
    };
    var cache = {};
    // linear light from a '#rrggbb' colour
    function rgb(c) {
      if (typeof c !== 'string') return c;
      if (cache[c]) return cache[c];
      var n = parseInt(c.slice(1), 16), f = function (v) { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
      return (cache[c] = [f(n >> 16 & 255), f(n >> 8 & 255), f(n & 255)]);
    }
    function mix(a, b, t) { a = rgb(a); b = rgb(b); t = clamp(t, 0, 1); return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; }
    function noise3(seed) {
      function h(i, j, k) { var n = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(k, 1274126177) ^ Math.imul(seed, 1103515245); n = Math.imul(n ^ (n >>> 13), 1274126177); n ^= n >>> 16; return (n >>> 0) / 4294967295; }
      return function (x, y, z) {
        var i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = x - i, v = y - j, w = z - k;
        u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
        var a = lerp(lerp(h(i, j, k), h(i + 1, j, k), u), lerp(h(i, j + 1, k), h(i + 1, j + 1, k), u), v), b = lerp(lerp(h(i, j, k + 1), h(i + 1, j, k + 1), u), lerp(h(i, j + 1, k + 1), h(i + 1, j + 1, k + 1), u), v);
        return lerp(a, b, w) * 2 - 1;
      };
    }
    var n3 = noise3(11);
    function rand(seed) { var s = seed >>> 0 || 1; return function () { s = (s + 0x6D2B79F5) >>> 0; var t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

    /* ---------- shapes ---------- */
    function geom(pos, idx) { var g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx); return g; }
    // turn a closed shape's triangles to face outwards
    function faceOut(g) {
      var p = g.attributes.position.array, ix = g.index.array, v = 0, i, a, b, c;
      for (i = 0; i < ix.length; i += 3) { a = ix[i] * 3; b = ix[i + 1] * 3; c = ix[i + 2] * 3; v += p[a] * (p[b + 1] * p[c + 2] - p[b + 2] * p[c + 1]) + p[a + 1] * (p[b + 2] * p[c] - p[b] * p[c + 2]) + p[a + 2] * (p[b] * p[c + 1] - p[b + 1] * p[c]); }
      if (v < 0) for (i = 0; i < ix.length; i += 3) { a = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = a; }
      return g;
    }
    // a ball pushed into any shape by fn(direction)
    function blob(nu, nv, fn) {
      var pos = [], idx = [], i, j, q;
      q = fn([0, 1, 0]); pos.push(q[0], q[1], q[2]);
      for (i = 1; i < nv; i++) for (j = 0; j < nu; j++) { var a = i / nv * PI, b = j / nu * TAU; q = fn([Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b)]); pos.push(q[0], q[1], q[2]); }
      q = fn([0, -1, 0]); pos.push(q[0], q[1], q[2]);
      var at0 = function (r, c) { return 1 + (r - 1) * nu + c % nu; }, end = pos.length / 3 - 1;
      for (j = 0; j < nu; j++) { idx.push(0, at0(1, j + 1), at0(1, j)); idx.push(end, at0(nv - 1, j), at0(nv - 1, j + 1)); }
      for (i = 1; i < nv - 1; i++) for (j = 0; j < nu; j++) idx.push(at0(i, j), at0(i, j + 1), at0(i + 1, j + 1), at0(i, j), at0(i + 1, j + 1), at0(i + 1, j));
      var g = faceOut(geom(pos, idx)); g.computeVertexNormals(); return g;
    }
    function ball(rx, ry, rz, seg) { seg = seg || 10; return blob(seg, Math.max(4, Math.round(seg * 0.7)), function (d) { return [d[0] * rx, d[1] * ry, d[2] * rz]; }); }
    var _m = new T.Matrix4(), _q = new T.Quaternion(), _e = new T.Euler(), _p = new T.Vector3(), _s = new T.Vector3();
    // move, turn and scale a shape in place
    function at(g, x, y, z, rx, ry, rz, sx, sy, sz) {
      _e.set(rx || 0, ry || 0, rz || 0); _q.setFromEuler(_e); if (sx == null) sx = 1; if (sy == null) sy = sx; if (sz == null) sz = sx;
      _m.compose(_p.set(x || 0, y || 0, z || 0), _q, _s.set(sx, sy, sz)); g.applyMatrix4(_m);
      if (sx * sy * sz < 0 && g.index) { var ix = g.index.array; for (var i = 0; i < ix.length; i += 3) { var t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } }
      return g;
    }

    /* ---------- the skin: rings joined into a hide, painted and tied to bones ---------- */
    function B(z, top, bot, w, k, n) { return [0, (top + bot) / 2, z, 0, (top - bot) / 2, (top - bot) / 2, w, k, n || 2.25]; }
    function N(z, y, a, up, dn, w, k, n) { return [0, y, z, a * RAD, up, dn, w, k, n || 2.15]; }
    function tangent(a, b, c) { var d0 = b - a, d1 = c - b, m = (d0 + d1) / 2; return d0 * d1 <= 0 ? 0 : m > 0 ? Math.min(m, 3 * Math.min(d0, d1)) : Math.max(m, 3 * Math.max(d0, d1)); }
    function ringAt(R, t) {
      var n = R.length - 1, i = clamp(Math.floor(t), 0, n - 1), u = clamp(t - i, 0, 1), p1 = R[i], p2 = R[i + 1], p0 = R[i - 1], p3 = R[i + 2], out = [];
      var u2 = u * u, u3 = u2 * u, h1 = 2 * u3 - 3 * u2 + 1, h2 = -2 * u3 + 3 * u2, h3 = u3 - 2 * u2 + u, h4 = u3 - u2;
      for (var k = 0; k < 9; k++) { var m1 = p0 ? tangent(p0[k], p1[k], p2[k]) : p2[k] - p1[k], m2 = p3 ? tangent(p1[k], p2[k], p3[k]) : p2[k] - p1[k]; out.push(h1 * p1[k] + h2 * p2[k] + h3 * m1 + h4 * m2); }
      return out;
    }
    // rings for a round thing that runs along a path in the y-z plane (a tail, a neck): pts [[y, z, radius, k], ...]
    function along(pts, flat) {
      var R = [], th = 0;
      for (var i = 0; i < pts.length; i++) {
        var a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], w = Math.atan2(b[0] - a[0], b[1] - a[1]);
        if (i) { while (w - th > PI) w -= TAU; while (w - th < -PI) w += TAU; }
        th = w; R.push([0, pts[i][0], pts[i][1], th, pts[i][2], pts[i][2], pts[i][2] * (flat || 1), pts[i][3], 2]);
      }
      return R;
    }
    var ZERO = [0, 0, 0, 0, 0];
    function val(x, d, q) { return x == null ? d : typeof x === 'function' ? x(q) : x; }
    // the tools for one animal: BI says which number each of its bones has
    function Kit(BI) {
      // col(info) -> colour, info: { x, y, z, nx, ny, nz, v: -1 underneath .. 1 on top, k, t: 0..1 along, s: metres along, a: round or across }
      // surf: roughness, fur (a feather's own number on the phoenix), pattern (glow on the phoenix), how much it trails and waves
      function finish(g, info, chain, o) {
        var i;
        if (!g.index) { var ix = []; for (i = 0; i < g.attributes.position.count; i++) ix.push(i); g.setIndex(ix); }
        if (!g.attributes.normal) g.computeVertexNormals();
        var P = g.attributes.position.array, Nn = g.attributes.normal.array, n = P.length / 3, C = new Float32Array(n * 3), Sf = new Float32Array(n * 4), L = new Float32Array(n), F = new Float32Array(n * 2), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), q = {};
        for (i = 0; i < n; i++) {
          var f = info ? info[i] : ZERO, k = i * 3;
          q.x = P[k]; q.y = P[k + 1]; q.z = P[k + 2]; q.nx = Nn[k]; q.ny = Nn[k + 1]; q.nz = Nn[k + 2]; q.v = f[0]; q.k = f[1]; q.t = f[2]; q.s = f[3]; q.a = f[4];
          var c = rgb(typeof o.col === 'function' ? o.col(q) : o.col), ao = o.flat ? 1 : 1 - 0.3 * Math.max(0, -q.ny);
          if (o.leg) ao *= 1 - 0.35 * smooth(0.2, 0.9, -q.nx * (q.x < 0 ? -1 : 1)) - 0.12 * smooth(0.5, 1, q.y / o.leg);
          C[k] = c[0] * ao; C[k + 1] = c[1] * ao; C[k + 2] = c[2] * ao;
          Sf[i * 4] = val(o.rough, 0.88, q); Sf[i * 4 + 1] = val(o.fur, 1, q); Sf[i * 4 + 2] = val(o.pat, 0, q); Sf[i * 4 + 3] = val(o.flex, 0, q); L[i] = o.along ? o.along(q) : q.s + (o.s0 || 0);
          if (o.feather) { F[i * 2] = q.a; F[i * 2 + 1] = q.t; } else if (o.fuv) { var fv = o.fuv(q); F[i * 2] = fv[0]; F[i * 2 + 1] = fv[1]; } else F[i * 2 + 1] = -1;
          var kk = clamp(q.k, 0, chain.length - 1), a = Math.min(Math.floor(kk), chain.length - 1), b = Math.min(a + 1, chain.length - 1), w = kk - a;
          si[i * 4] = BI[chain[a]]; si[i * 4 + 1] = BI[chain[b]]; sw[i * 4] = 1 - w; sw[i * 4 + 1] = w;
        }
        var A = function (nm, arr, z) { g.setAttribute(nm, new T.BufferAttribute(arr, z)); };
        A('color', C, 3); A('surf', Sf, 4); A('along', L, 1); A('fuv', F, 2); A('skinIndex', si, 4); A('skinWeight', sw, 4);
        return g;
      }
      function skin(R, chain, o) {
        var seg = o.seg, sub = o.sub, n = (R.length - 1) * sub, pos = [], idx = [], info = [], rows = [], run = 0, last = null, i, j;
        for (i = 0; i <= n; i++) {
          var r = ringAt(R, i / sub), c = Math.cos(r[3]), s = Math.sin(r[3]); rows.push(r);
          if (last) run += Math.hypot(r[0] - last[0], r[1] - last[1], r[2] - last[2]); last = r;
          for (j = 0; j < seg; j++) {
            var a = j / seg * TAU, e = 2 / r[8], sa = Math.sin(a), u = r[6] * spow(Math.cos(a), e), v = (sa >= 0 ? r[4] : r[5]) * spow(sa, e), bb = o.bump ? 1 + o.bump(r, a, i / n) : 1;
            if (o.pinch) u *= o.pinch(r, sa);
            pos.push(r[0] + u * bb, r[1] + v * c * bb, r[2] - v * s * bb); info.push([sa, r[7], i / n, run, a]);
          }
        }
        for (i = 0; i < n; i++) for (j = 0; j < seg; j++) { var p = i * seg + j, q = i * seg + (j + 1) % seg; idx.push(p, q, q + seg, p, q + seg, p + seg); }
        [[0, 1], [n, 0]].forEach(function (cap) {
          var row = cap[0], r = rows[row], m = pos.length / 3; pos.push(r[0], r[1], r[2]); info.push([0, r[7], row / n, row ? run : 0, 0]);
          for (var j2 = 0; j2 < seg; j2++) { var p = row * seg + j2, q = row * seg + (j2 + 1) % seg; if (cap[1]) idx.push(m, q, p); else idx.push(m, p, q); }
        });
        var g = geom(pos, idx); g.computeVertexNormals();
        return finish(g, info, chain, o);
      }
      // anything rigid on one bone: eyes, noses, claws
      function part(g, bone, col, o) { return finish(g, null, [bone], copy({ col: col, fur: 0, rough: 0.6 }, o)); }
      // a feather, a plume or any long flat thing: o = { root, dir, side, up (unit vectors), len, w(v) half width, seg, camber, droop, k, col(v, u), ... }
      function card(o) {
        var seg = o.seg || 6, pos = [], idx = [], info = [], r = o.root, d = o.dir, s = o.side, n = o.up, i, j;
        for (i = 0; i <= seg; i++) {
          var v = i / seg, w = o.w(v), sag = (o.droop || 0) * o.len * v * v, curl = (o.curl || 0) * o.len * v * v;
          for (j = -1; j <= 1; j++) {
            var lift = (o.camber || 0) * w * (1 - j * j) - sag;
            pos.push(r[0] + d[0] * o.len * v + s[0] * (j * w + curl) + n[0] * lift, r[1] + d[1] * o.len * v + s[1] * (j * w + curl) + n[1] * lift, r[2] + d[2] * o.len * v + s[2] * (j * w + curl) + n[2] * lift);
            info.push([1, o.k || 0, v, o.len * v, j]);
          }
        }
        for (i = 0; i < seg; i++) for (j = 0; j < 2; j++) { var a = i * 3 + j, b = a + 3; idx.push(a, a + 1, b + 1, a, b + 1, b); }
        var g = geom(pos, idx); g.computeVertexNormals();
        return finish(g, info, o.chain, copy({ feather: 1, flat: 1, rough: 0.62 }, o.paint));
      }
      function pack(list) {
        var nv = 0, ni = 0, F = { position: 3, normal: 3, color: 3, surf: 4, along: 1, fuv: 2, skinIndex: 4, skinWeight: 4 }, k;
        list.forEach(function (g) { nv += g.attributes.position.count; ni += g.index.count; });
        var out = new T.BufferGeometry(), idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
        for (k in F) { var arr = k === 'skinIndex' ? new Uint16Array(nv * 4) : new Float32Array(nv * F[k]), o = 0; list.forEach(function (g) { arr.set(g.attributes[k].array, o); o += g.attributes[k].array.length; }); out.setAttribute(k, new T.BufferAttribute(arr, F[k])); }
        var v = 0, q = 0; list.forEach(function (g) { var ix = g.index.array; for (var i = 0; i < ix.length; i++) idx[q++] = ix[i] + v; v += g.attributes.position.count; g.dispose(); });
        out.setIndex(new T.BufferAttribute(idx, 1)); return out;
      }
      return { finish: finish, skin: skin, part: part, card: card, pack: pack };
    }

    /* ---------- what every animal's material shares: the film's haze and light, then fur or feathers on top ---------- */
    var NOISE_GLSL = [
      'float ah(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }',
      'float an(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(ah(i), ah(i + vec3(1,0,0)), f.x), mix(ah(i + vec3(0,1,0)), ah(i + vec3(1,1,0)), f.x), f.y), mix(mix(ah(i + vec3(0,0,1)), ah(i + vec3(1,0,1)), f.x), mix(ah(i + vec3(0,1,1)), ah(i + vec3(1,1,1)), f.x), f.y), f.z); }'
      , 'float th(float n){ return fract(sin(n * 91.7 + 1.3) * 43758.5453); }'
    ].join('\n');
    function material(kind, opts, uni) {
      var m = new T.MeshStandardMaterial(copy({ vertexColors: true, roughness: 1, metalness: 0 }, opts));
      S.patch(m, { noCr: 1 });
      var base = m.onBeforeCompile;
      m.onBeforeCompile = function (sh) {
        base(sh);
        for (var k in uni) sh.uniforms[k] = uni[k];
        var v = sh.vertexShader, f = sh.fragmentShader, miss = [];
        function rep(src, a, b) { if (src.indexOf(a) < 0) { miss.push(a); return src; } return src.replace(a, b); }
        v = rep(v, '#include <common>', '#include <common>\nattribute vec4 surf; attribute float along; attribute vec2 fuv; varying vec4 vSurf; varying vec3 vRest; varying float vAlong; varying vec2 vFuv; uniform vec4 uWave; uniform vec2 uBend;');
        v = rep(v, '#include <begin_vertex>', '#include <begin_vertex>\n vSurf = surf; vRest = position; vAlong = along; vFuv = fuv;\n' + (kind === 'phoenix' ? [
          // plumes and feather tips trail and ripple: more the further out along them
          ' if (surf.w > 0.0) { float fx = surf.w * surf.w, ph = along * uWave.x - uTime * uWave.y + surf.y * 6.2832;',
          '   transformed.y += sin(ph) * fx * uWave.z + uBend.y * fx; transformed.x += cos(ph * 0.83 + 1.3) * fx * uWave.z * 0.6 + uBend.x * fx; }'
        ].join('\n') : ''));
        f = rep(f, '#include <common>', '#include <common>\nvarying vec4 vSurf; varying vec3 vRest; varying float vAlong; varying vec2 vFuv; uniform float uGone; uniform float uGlow; uniform float uEnv; uniform vec3 uHot;\n' + NOISE_GLSL);
        // going: eaten away into sparks from scattered points, with a bright edge where it burns
        f = rep(f, '#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n float goneN = an(vRest * 9.0) * 0.7 + an(vRest * 31.0) * 0.3;\n if (uGone > 0.0 && goneN < uGone) discard;');
        var coat;
        if (kind === 'tiger') {
          coat = [
            // fur: fine streaks along the lie of the coat, and a soft mottle
            // (each grain fades out before it gets as small as a pixel: any nearer that and it shows as a grid of dots)
            '{ vec3 fp = vRest * vec3(230., 190., 46.); fp.xy += (an(vRest * vec3(31., 27., 9.)) - .5) * 3.; float fw = length(fwidth(fp));',
            '  float fk = vSurf.y * (1. - smoothstep(.2, .5, fw)), f2 = 1. - smoothstep(.1, .24, fw);',
            '  float st = mix(.5, an(fp) * .6 + mix(.5, an(fp * 2.1 + 5.), f2) * .4, 1. - smoothstep(.2, .5, fw)); diffuseColor.rgb *= 1. + (st - .5) * .55 * fk;',
            '  diffuseColor.rgb *= (.88 + .24 * an(vRest * 24.)) * (.93 + .14 * an(vRest * vec3(74., 66., 19.) + 2.));',
            // stripes, counted along vAlong: each has its own width, wanders, and is a little different on the animal's two sides
            '  float reg = vFuv.y, v = vFuv.x, head = clamp(reg, 0., 1.) * step(reg, 1.5), tail = step(2.5, reg);',
            '  float u = vAlong * 11.5 + (an(vRest * vec3(2.6, 3.1, 2.3)) - .5) * 1.25 + (an(vRest * vec3(8., 9., 7.) + 3.) - .5) * .42;',
            '  float id = floor(u), f = fract(u) - .5, sd = step(0., vRest.x) * 31.;',
            '  float h1 = th(id), h2 = th(id + 7.3), h3 = th(id + 2.9 + sd), h4 = th(id + 11.7 + sd), h5 = th(id + 23.1 + sd);',
            '  float w = mix(.11, .23, h1) * (1. - .12 * head);',
            // it runs down from the spine and thins to a point somewhere on the flank; a few are short ones that start part way down
            '  float lo = mix(mix(-.8, -.1, h3), -3., tail), tp = smoothstep(lo, lo + .55, v);',
            '  float hi = mix(.1, .65, h4); tp *= mix(1., 1. - smoothstep(hi - .4, hi, v), step(h2, .26) * (1. - tail));',
            // and some fork in two on the way down
            '  float vf = mix(-.15, .5, h4), sp = .17 * smoothstep(vf, vf - .5, v) * step(.58, h5) * (1. - tail);',
            '  float d = abs(abs(f - .11 * sin(v * 4. + h1 * 6.28)) - sp);',
            '  w *= tp * mix(1., .66, smoothstep(0., .1, sp));',
            '  float aa = fwidth(u) * .8 + .035, m = (1. - smoothstep(w - aa, w + aa, d)) * smoothstep(0., .25, tp);',
            '  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.014, .012, .011) * (.8 + .4 * st), m * clamp(vSurf.z, 0., 1.));',
            // the toes: grooves down the front of each paw
            '  if (reg > 1.5 && reg < 2.5) { float pz = vRest.z > 0. ? vRest.z - .47 : vRest.z + .5, tg = abs(fract(abs(vRest.x) * 19. + .02) - .5);',
            '    float toe = (1. - smoothstep(.04, .1, tg)) * smoothstep(0., .035, pz) * (1. - smoothstep(.055, .09, vRest.y)) * smoothstep(.004, .016, vRest.y);',
            '    diffuseColor.rgb *= 1. - .6 * toe; }',
            // the set of the mouth: a dark line along the lips that turns down at the corners, the split under the nose, and the
            // rows of spots the whiskers grow from (drawn here, where they stay sharp, not in the hide's colours)
            '  if (head > .5) { float ax = abs(vRest.x), my = .845 - .05 * smoothstep(1.12, 1.03, vRest.z);',
            '    float lip = (1. - smoothstep(.0035, .008, abs(vRest.y - my))) * smoothstep(1.03, 1.055, vRest.z);',
            '    lip = max(lip, (1. - smoothstep(.003, .007, ax)) * step(my, vRest.y) * step(vRest.y, .915) * step(1.15, vRest.z));',
            '    vec2 wg = vec2(vRest.z * 58., vRest.y * 64.); float dot1 = 1. - smoothstep(.13, .24, length(fract(wg) - .5));',
            '    dot1 *= smoothstep(1.07, 1.085, vRest.z) * (1. - smoothstep(1.15, 1.16, vRest.z)) * smoothstep(my + .008, my + .02, vRest.y) * (1. - smoothstep(.915, .93, vRest.y)) * step(.035, ax);',
            '    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.014, .012, .011), max(lip * .92, dot1 * .6)); } }'
          ].join('\n');
        } else {
          coat = [
            '{ if (vFuv.y >= 0.0) {',
            // a feather: a pale shaft, fine barbs slanting off it, a darker rim
            '    float ax = abs(vFuv.x), barb = sin((vAlong * 150.0 - ax * 9.0) * 6.2832) * 0.5 + 0.5;',
            '    float fw = fwidth(vAlong * 150.0 - ax * 9.0); barb = mix(0.5, barb, 1.0 - smoothstep(0.25, 0.7, fw));',
            '    diffuseColor.rgb *= (0.8 + 0.3 * barb) * mix(1.0, 0.62, smoothstep(0.55, 1.0, ax)) * (0.9 + 0.2 * vSurf.y);',
            '    diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.6 + 0.02, (1.0 - smoothstep(0.03, 0.09, ax)) * 0.6);',
            '  } else {',
            // the body: small overlapping feathers, row on row
            '    vec2 p = vec2(atan(vRest.x, vRest.y + 0.02) * 4.2, vAlong * 30.0); float row = floor(p.y); p.x += mod(row, 2.0) * 0.5; vec2 c = fract(p) - vec2(0.5, 0.0);',
            '    float d = length(vec2(c.x * 1.15, c.y)); float fw = fwidth(p.y); float k = 1.0 - smoothstep(0.3, 0.9, fw);',
            '    diffuseColor.rgb *= 1.0 + k * vSurf.y * (0.34 * (1.0 - smoothstep(0.0, 0.75, d)) - 0.3 * smoothstep(0.62, 0.95, d));',
            '    diffuseColor.rgb *= 0.9 + 0.2 * an(vRest * 13.0); } }'
          ].join('\n');
        }
        f = rep(f, '#include <color_fragment>', '#include <color_fragment>\n' + coat);
        f = rep(f, '#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = vSurf.x;');
        f = rep(f, '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + [
          '{ float rf = 1. - clamp(abs(dot(normalize(vViewPosition), normal)), 0., 1.);',
          kind === 'tiger'
            ? '  float sl = 0.5;\n#if NUM_DIR_LIGHTS > 0\n  sl = clamp(dot(normal, directionalLights[0].direction) * .6 + .4, 0., 1.);\n#endif\n  totalEmissiveRadiance += diffuseColor.rgb * uSunCol * (rf * rf * rf * .05 * sl * sl * vSurf.y);'   // the low sun caught in the fur along its outline, on the side it shines from
            : '  float fl = texture2D(uNoise, vec2(vAlong * 0.6 + vSurf.y * 3.1, uTime * 0.7 + vSurf.y)).r;\n  totalEmissiveRadiance += vColor.rgb * vSurf.z * uGlow * (0.7 + 0.6 * fl) + diffuseColor.rgb * uSunCol * rf * rf * .1;',   // fire in the feather tips
          '  if (uGone > 0.0) totalEmissiveRadiance += uHot * (1.0 - smoothstep(uGone, uGone + 0.1, goneN)) * 14.0; }'
        ].join('\n'));
        f = rep(f, '#include <lights_fragment_end>', '#include <lights_fragment_end>\n reflectedLight.indirectDiffuse *= uEnv; reflectedLight.indirectSpecular *= uEnv;');
        if (kind === 'phoenix') {
          // light through the feathers when the sun is behind them
          f = rep(f, '#include <opaque_fragment>', '{ vec3 vd = normalize(vWPos - cameraPosition); float bk = pow(max(dot(vd, uSunDir), 0.0), 3.0); outgoingLight += diffuseColor.rgb * uSunCol * bk * 0.55 * step(0.0, vFuv.y); }\n#include <opaque_fragment>');
        }
        if (miss.length && window.console) console.warn('intro film: animal material missed', miss);
        sh.vertexShader = v; sh.fragmentShader = f;
      };
      m.customProgramCacheKey = function () { return 'as-animal-' + kind; };
      return m;
    }

    /* ---------- the tiger ---------- */
    var TB = ['root', 'chest', 'neck', 'neck2', 'head', 'tail', 'tail2', 'tail3', 'earL', 'earR', 'fUL', 'fLL', 'fFL', 'fUR', 'fLR', 'fFR', 'hUL', 'hML', 'hLL', 'hUR', 'hMR', 'hLR'];
    var TPARENT = { chest: 'root', neck: 'chest', neck2: 'neck', head: 'neck2', tail: 'root', tail2: 'tail', tail3: 'tail2', earL: 'head', earR: 'head',
      fUL: 'chest', fLL: 'fUL', fFL: 'fLL', fUR: 'chest', fLR: 'fUR', fFR: 'fLR', hUL: 'root', hML: 'hUL', hLL: 'hML', hUR: 'root', hMR: 'hUR', hLR: 'hMR' };
    var TBODY = ['root', 'chest', 'neck', 'neck2', 'head'];
    function index(names) { var o = {}; names.forEach(function (n, i) { o[n] = i; }); return o; }
    function legRing(q) { return [q[6], q[0], q[1], -PI / 2, q[2], q[3], q[4], q[5], 2.2]; }
    function warp(q, f, a) { return a * n3(q.x * f + 3, q.y * f, q.z * f); }

    // A big male, in metres: a metre at the shoulder, two from nose to rump and a metre of tail.
    var TIGER = {
      size: 1,
      // how much larger than its skull the head is worn (fur, and the ruff a big male grows round his jaw); the head bone carries it
      head: 1.14,
      // rump, hips, a belly that hangs level, the deep chest and the withers standing above the back; a neck as thick as the
      // head; then the head: a wide skull, a steep brow the eyes look out from, and a short, deep, square muzzle
      body: [B(-.86, .9, .77, .05, 0), B(-.8, .965, .61, .15, 0), B(-.67, 1, .51, .215, 0), B(-.52, 1.005, .465, .24, 0), B(-.33, .985, .455, .245, .15), B(-.12, .975, .435, .265, .5), B(.1, .99, .41, .285, .85), B(.28, 1.035, .395, .29, 1), B(.42, 1.06, .42, .27, 1),
        N(.57, .8, 20, .262, .285, .228, 1.5), N(.68, .86, 26, .205, .25, .2, 2.3), N(.77, .925, 16, .185, .215, .195, 3.2),
        N(.84, .945, 6, .165, .195, .2, 3.7), N(.89, .95, 2, .162, .19, .205, 4), N(.94, .95, -5, .148, .185, .192, 4), N(.985, .945, -10, .135, .176, .165, 4, 2.4), N(1.025, .935, -13, .1, .162, .128, 4, 2.5),
        N(1.07, .922, -15, .092, .142, .108, 4, 2.9), N(1.115, .91, -15, .088, .122, .104, 4, 3), N(1.15, .9, -15, .082, .102, .094, 4, 2.9), N(1.172, .893, -15, .054, .062, .062, 4, 2.4)],
      // a leg, in rings from the top down: [height, how far forward, front, back, half width, bone (0 body, 1 upper, 2 lower, 3 foot), how far out]
      // a slab of muscle at the shoulder and the thigh, a forearm as thick as a man's thigh, and a paw broader than the leg above it
      fore: [[.95, .37, .05, .06, .03, 0, .12], [.9, .375, .11, .12, .06, .12, .15], [.8, .385, .16, .17, .09, .45, .175], [.68, .375, .165, .17, .098, .85, .185], [.57, .345, .14, .155, .095, 1, .185], [.48, .325, .112, .13, .09, 1.4, .185],
        [.38, .33, .098, .104, .086, 2, .185], [.26, .338, .086, .09, .08, 2, .185], [.16, .345, .078, .08, .076, 2.4, .185], [.11, .355, .09, .074, .082, 3, .185], [.06, .39, .15, .072, .104, 3, .185], [.022, .405, .17, .07, .112, 3, .185], [0, .405, .145, .058, .092, 3, .185]],
      hind: [[.93, -.56, .05, .06, .03, 0, .1], [.87, -.555, .13, .13, .06, .12, .13], [.77, -.535, .21, .19, .09, .42, .16], [.66, -.5, .215, .185, .098, .85, .172], [.55, -.475, .165, .16, .092, 1.4, .175], [.46, -.5, .115, .125, .08, 1.8, .175], [.37, -.58, .082, .096, .07, 2, .172],
        [.29, -.655, .07, .08, .064, 2.5, .172], [.24, -.675, .066, .072, .062, 3, .172], [.16, -.655, .062, .064, .06, 3, .172], [.1, -.64, .068, .064, .064, 3, .172], [.06, -.62, .11, .066, .084, 3, .172], [.022, -.6, .15, .066, .096, 3, .172], [0, -.6, .128, .054, .08, 3, .172]],
      // where the bones turn: shoulder, elbow, wrist; hip, knee, hock
      foreJ: [[.185, .82, .37], [.185, .48, .31], [.185, .13, .345]], hindJ: [[.16, .8, -.56], [.172, .5, -.44], [.172, .25, -.675]],
      J: { root: [0, .8, -.52], chest: [0, .78, .05], neck: [0, .8, .5], neck2: [0, .88, .66], head: [0, .935, .78], tail: [0, .87, -.82], tail2: [0, .75, -1.14], tail3: [0, .62, -1.47], earL: [.128, 1.06, .875], earR: [-.128, 1.06, .875] },
      eye: [.08, 1, 1.041, .023]
    };

    function tigerModel(low) {
      var s = TIGER, BI = index(TB), K = Kit(BI), list = [], J = copy(s.J), E = s.eye, zf = .37, zh = -.55;
      // Which stripe a place is on (the shader counts them along this number): stripes stand upright along the trunk, close up
      // into thin arcs round the face, and turn into bands down the legs and the tail.
      // (the two counts agree on the side of the neck, where one hands over to the other, or a stripe there swells into a blot)
      function lane(q) { return lerp(q.z, 1.85 - 2.4 * Math.hypot(q.x, q.y - .91, q.z - 1.14), smooth(.6, .9, q.z)); }
      // the coat: rust along the back, orange down the sides, white underneath; mottled a little so it never looks painted flat
      function fur(q, lo) {
        var v = q.v + warp(q, 4, .14), c = mix(mix(PAL.furPale, PAL.furSide, smooth(lo - .2, lo + .22, v)), PAL.furTop, smooth(.3, .95, v));
        return mix(c, PAL.shade, .05 + warp(q, 11, .05));
      }
      function hide(q) {
        var head = smooth(3.2, 3.9, q.k), neck = smooth(1.2, 2.2, q.k) * (1 - head), c = fur(q, -.45 + .08 * neck), ax = Math.abs(q.x);
        if (head > 0) {
          // white: the chin and throat, the cheeks, the pads the whiskers grow from, a patch over each eye
          var w = smooth(-.2, -.6, q.v);
          w = Math.max(w, smooth(1.03, 1.065, q.z) * smooth(.7, .35, q.v));
          w = Math.max(w, .85 * smooth(.82, .9, q.z) * smooth(.1, -.3, q.v));
          w = Math.max(w, .95 * bump(Math.hypot(ax - .09, q.y - 1.052, (q.z - 1.005) * .6), .034));
          c = mix(c, PAL.furPale, w * head);
          // black: round each eye (the line of the mouth is drawn in the coat's shader, where it stays sharp)
          c = mix(c, PAL.stripe, .92 * smooth(E[3] * 2.3, E[3] * 1.4, Math.hypot(ax - E[0], q.y - E[1], (q.z - E[2]) * .7)));
                  }
        // the hide dips behind the shoulder and in front of the thigh, and is in shadow where the legs join
        c = rgb(c); var side = smooth(.1, .7, Math.abs(q.nx)) * (q.k < 1.6 ? 1 : 0), d = 1 - .26 * side * bump(q.z - (zf - .2), .07) - .22 * side * bump(q.z - (zh + .26), .07) - .14 * side * bump(q.z - (zf + .17), .05);
        return [c[0] * d, c[1] * d, c[2] * d];
      }
      var seg = low ? 16 : 40, sub = low ? 2 : 4;
      list.push(K.skin(s.body, TBODY, { seg: seg, sub: sub, col: hide, fur: 1, along: lane,
        fuv: function (q) { return [q.v, smooth(3.2, 3.9, q.k)]; },
        // narrower along the spine than low on the ribs; the shoulder blades and the haunches stand out; a ruff of long fur at the cheeks
        pinch: function (r, sa) { return 1 - .13 * smooth(.25, 1, sa) * smooth(2.4, 1.4, r[7]); },
        bump: function (r, a) {
          var sa = Math.sin(a), ca = Math.abs(Math.cos(a));
          if (r[7] > 3.2) return .3 * bump(r[2] - .875, .085) * Math.pow(ca, 1.5) * lerp(.35, 1, smooth(.45, -.35, sa));
          return r[7] > 1.6 ? 0 : (.1 * bump(r[2] - .38, .13) * bump(sa - .5, .5) + .06 * bump(r[2] + .56, .15) * bump(sa - .25, .6)) * ca;
        },
        // stripes: fainter underneath, none on the muzzle
        pat: function (q) { return (.25 + .75 * smooth(-.8, -.25, q.v)) * (1 - smooth(3.2, 3.9, q.k) * smooth(1, 1.04, q.z)); } }));
      [['f', s.fore, s.foreJ, ['chest', 'fU', 'fL', 'fF']], ['h', s.hind, s.hindJ, ['root', 'hU', 'hM', 'hL']]].forEach(function (it) {
        [1, -1].forEach(function (sd) {
          var w = it[0], Sd = sd > 0 ? 'L' : 'R', top = it[1][0][0];
          var R = it[1].map(function (r) { return legRing([r[0], r[1], r[2], r[3], r[4], r[5], r[6] * sd]); });
          list.push(K.skin(R, it[3].map(function (b, i) { return i ? b + Sd : b; }), { seg: low ? 8 : 14, sub: low ? 2 : 3, leg: top, fur: 1,
            // the trunk's stripes carry on over the shoulder and the thigh, then swing round into bands
            along: function (q) { return q.z + smooth(top - .12, top - .5, q.y) * (top - q.y) * 1.15; },
            fuv: function (q) { return [lerp(Math.cos(q.a) * sd, (q.y - .7) / .27, smooth(top - .5, top - .2, q.y)), 2]; },
            pat: function (q) { return smooth(.05, .16, q.y) * (w === 'h' ? 1 : .85) * (.55 + .45 * smooth(-.6, .2, Math.cos(q.a) * sd)); },
            col: function (q) {
              var out = Math.cos(q.a) * sd, c = mix(PAL.furSide, PAL.furTop, .5 + smooth(top * .7, top, q.y) * .3);
              c = mix(c, PAL.furPale, smooth(-.3, -.85, out) * smooth(top * .95, top * .7, q.y) * lerp(.25, .85, smooth(.16, .46, q.y)));   // white down the inside, most of it above the wrist and the hock
              return mix(c, PAL.shade, .08 + warp(q, 11, .05) + .12 * smooth(.09, .02, q.y));   // (and the feet a shade darker, where they are in the grass)
            } }));
          it[2].forEach(function (p, i) { J[it[3][i + 1] + Sd] = [p[0] * sd, p[1], p[2]]; });
        });
      });
      [1, -1].forEach(function (sd) {
        // an amber eye with a round pupil, looking forward, in a black lid that slants down towards the nose
        list.push(K.part(at(ball(E[3] * 1.6, E[3] * 1.12, E[3] * .7, low ? 7 : 10), sd * (E[0] + .001), E[1], E[2] - E[3] * .5, 0, sd * .5, -sd * .36), 'head', PAL.stripe, { rough: .7 }));
        list.push(K.part(at(ball(E[3], E[3], E[3] * .9, low ? 7 : 10), sd * E[0], E[1], E[2]), 'head', function (p) { return p.z > E[2] && Math.hypot(p.x - sd * E[0], p.y - E[1]) < E[3] * .42 ? PAL.pupil : PAL.amber; }, { rough: .45 }));
        // a round ear, black behind with a white spot
        var len = .126, w = .094, e = blob(low ? 8 : 10, low ? 8 : 10, function (d) { var u = (d[1] + 1) / 2, k = Math.pow(Math.sin(PI * Math.pow(u, .5) * .96 + .04), .75); return [d[0] * w * k, u * len, (d[2] * .22 - .5 * (d[2] > 0 ? (1 - d[0] * d[0]) : (1 - d[0] * d[0]) * .55)) * w * k]; });
        e.computeVertexNormals();
        K.finish(e, null, [sd > 0 ? 'earL' : 'earR'], { fur: .5, fuv: function () { return [0, 0]; }, col: function (q) { if (q.nz < -.1) return Math.hypot(q.x, q.y - len * .5) < w * .4 ? PAL.furPale : PAL.stripe; return Math.abs(q.x) < w * .6 && q.y < len * .84 ? mix(PAL.furPale, PAL.furSide, .2) : mix(PAL.furSide, PAL.stripe, .35); } });
        list.push(at(e, sd * J.earL[0], J.earL[1], J.earL[2], -.16, sd * .3, -sd * .46));
      });
      list.push(K.part(at(ball(.05, .032, .02, 8), 0, .934, 1.168, -.3), 'head', PAL.nose, { rough: .35 }));
      // the tail: long and heavy, ringed, black at the tip, hanging in a slow curve
      var tp = [[.85, -.8, .062, 0], [.84, -.88, .064, .5], [.81, -1, .061, 1], [.76, -1.14, .057, 1.5], [.7, -1.28, .054, 2], [.64, -1.42, .051, 2.5], [.6, -1.56, .049, 3], [.59, -1.68, .047, 3], [.61, -1.78, .04, 3], [.63, -1.835, .014, 3]];
      list.push(K.skin(along(tp), ['root', 'tail', 'tail2', 'tail3'], { seg: low ? 7 : 12, sub: low ? 2 : 3, fur: 1, pat: 1, along: function (q) { return -.82 - q.s; }, fuv: function (q) { return [-q.v, 3]; },   // (a ring on a thing that points backwards is upside down)
        col: function (q) { return mix(mix(PAL.furSide, PAL.furPale, smooth(-.1, .6, q.v) * .85), PAL.stripe, smooth(.87, .93, q.t)); } }));
      var geo = K.pack(list);
      geo.boundingSphere = new T.Sphere(new T.Vector3(0, .6, -.2), 2.4);
      return { geo: geo, J: J, legs: { f: { rings: s.fore, J: s.foreJ }, h: { rings: s.hind, J: s.hindJ } }, tris: geo.index.count / 3 };
    }

    // Gait phases of [front left, front right, hind left, hind right] and how long each foot is down, for walk, trot, gallop
    var GAIT = [{ p: [.25, .75, 0, .5], d: .64 }, { p: [0, .5, .5, 0], d: .37 }, { p: [.5, .62, 0, .1], d: .23 }];
    function Tiger(low) {
      var M = tigerModel(low), J = M.J, self = this, BI = index(TB);
      var bones = TB.map(function (n) { var b = new T.Bone(); b.name = n; return b; });
      TB.forEach(function (n, i) { var p = TPARENT[n], a = J[n], c = p ? J[p] : [0, 0, 0]; bones[i].position.set(a[0] - c[0], a[1] - c[1], a[2] - c[2]); if (p) bones[BI[p]].add(bones[i]); });
      this.B = {}; TB.forEach(function (n, i) { self.B[n] = bones[i]; });
      this.uni = { uGone: { value: 0 }, uGlow: { value: 0 }, uEnv: { value: 1 }, uHot: { value: new T.Vector3(1.0, 0.42, 0.08) }, uWave: { value: new T.Vector4() }, uBend: { value: new T.Vector2() } };
      this.mat = material('tiger', {}, this.uni);
      this.mesh = new T.SkinnedMesh(M.geo, this.mat); this.mesh.add(bones[0]); bones[0].updateMatrixWorld(true); this.mesh.bind(new T.Skeleton(bones));
      this.mesh.castShadow = false; this.mesh.receiveShadow = true; this.mesh.frustumCulled = false;
      this.g = new T.Group(); this.g.add(this.mesh); this.g.rotation.order = 'YXZ'; this.g.visible = false;
      this.size = TIGER.size; this.head = TIGER.head; this.root0 = bones[0].position.clone(); this.lh = J.fUL[1]; this.tris = M.tris;
      this.L = [['f', 1], ['f', -1], ['h', 1], ['h', -1]].map(function (it) {
        var w = it[0], sd = it[1], Sd = sd > 0 ? 'L' : 'R', n = w === 'f' ? ['fU', 'fL', 'fF'] : ['hU', 'hM', 'hL'], j = n.map(function (q) { return J[q + Sd]; }), rings = M.legs[w].rings, foot = [j[0][0], 0, rings[rings.length - 1][1]];
        var a = j[0], b = j[1], e = w === 'f' ? foot : j[2];   // the end the two upper bones reach for: the foot, or the hock
        return { w: w, sd: sd, b: n.map(function (q) { return self.B[q + Sd]; }), p0: self.B[n[0] + Sd].position.clone(), J0: a, foot: foot, l1: Math.hypot(b[1] - a[1], b[2] - a[2]), l2: Math.hypot(e[1] - b[1], e[2] - b[2]), a1: Math.atan2(b[2] - a[2], a[1] - b[1]), a2: Math.atan2(e[2] - b[2], b[1] - e[1]), can: w === 'h' ? [foot[1] - j[2][1], foot[2] - j[2][2]] : null };
      });
    }
    // how far one whole stride carries it at a speed (metres a second), in metres
    Tiger.prototype.stride = function (v, scale) { var z = this.size * (scale || 1), vn = v / Math.sqrt(9.8 * this.lh * z); return this.lh * (1.3 + 1.2 * Math.min(vn, 3.4)) * z; };
    // o: v metres a second over the ground, phase 0..1 through the stride, t seconds, turn (bending into a curve, about -1..1),
    // look (the head turned, radians), leap 0..1 (all four feet off the ground, reaching), scale (if its group is scaled)
    Tiger.prototype.pose = function (o) {
      var B = this.B, z = this.size * (o.scale || 1), h = this.lh, t = o.t || 0, v = o.v || 0, vn = v / Math.sqrt(9.8 * h * z);
      var gait = o.gait != null ? o.gait : vn < .75 ? 0 : vn < 1.7 ? 1 : 2, gi = clamp(Math.floor(gait), 0, 1), gf = gait - gi, G0 = GAIT[gi], G1 = GAIT[gi + 1], duty = lerp(G0.d, G1.d, gf);
      var stride = h * (1.3 + 1.2 * Math.min(vn, 3.4)), move = smooth(.02, .3, v / z), leap = o.leap || 0, turn = o.turn || 0;
      var ph = ((o.phase % 1) + 1) % 1, w2 = ph * TAU, gal = clamp(gait - 1, 0, 1), trot = clamp(1 - Math.abs(gait - 1), 0, 1), br = Math.sin(t * 1.7) * (1 - move);
      // a cat gallops with its back: it folds as the hind feet come under and opens as they push off
      var bob = (trot * .035 * Math.sin(w2 * 2) + gal * (.085 * Math.sin(w2 - 1) + .025 * Math.sin(w2 * 2)) + (1 - trot - gal) * .008 * Math.sin(w2 * 2)) * h * move * (1 - leap);
      var rock = gal * .09 * Math.sin(w2 - 1.2) * move * (1 - leap) - leap * .16, flex = (gal * .36 * Math.sin(w2 - .95) * move) * (1 - leap) + leap * .22, rr = rock + flex * .45;   // the hips tuck under as the back folds
      var r = B.root; r.position.set(this.root0.x, this.root0.y + bob - gal * .07 * h * move * (1 - leap), this.root0.z); r.rotation.set(rr, 0, 0); r.scale.set(1 + br * .006, 1 + br * .006, 1);
      B.chest.rotation.set(-flex + rock * -.5, turn * .2, 0); B.chest.scale.setScalar(1 + br * .012);
      // head and neck: carried low and steady at a run, turned towards where it is going
      var nod = (1 - gal) * move * .05 * Math.sin(w2 * 2 + .8) + gal * -.1 * Math.sin(w2 + .5) * move * (1 - leap), low = clamp(vn - .8, 0, 1) * .13 * (1 - leap), yaw = (o.look || 0) + turn * .35;
      B.neck.rotation.set(nod + low + flex * .45 - leap * .1 + .12, yaw * .38, 0); B.neck2.rotation.set(-low * .3 + flex * .3, yaw * .32, 0); B.head.rotation.set(-nod - low * 1.5 - flex * .3 + (o.pitch || 0) - leap * .12 - .04, yaw * .4, 0); B.head.scale.setScalar(this.head);
      var fl = function (q) { return Math.pow(Math.max(0, Math.sin(t * 1.3 + q) * Math.sin(t * 3.1 + q * 2)), 6); }, back = smooth(.6, 2.2, vn);
      B.earL.rotation.set(-.5 * back, .4 * fl(1), .3 * fl(1) - .35 * back); B.earR.rotation.set(-.5 * back, -.4 * fl(4), -.3 * fl(4) + .35 * back);
      // the tail streams out behind and swings against each bound and each turn
      var run = smooth(.5, 2, vn), sw = Math.sin(t * 2.1) * .2 * (1 - run);
      B.tail.rotation.set(run * (.24 + .1 * Math.sin(w2 + 1.0)) + leap * .2, -turn * .45 + sw, 0); B.tail2.rotation.set(run * (.16 + .15 * Math.sin(w2 + 2.3)), -turn * .5 + sw * 1.2, 0); B.tail3.rotation.set(run * (.1 + .2 * Math.sin(w2 + 3.5)), -turn * .4 + sw, 0);
      // legs: where each foot should be, then the two bones that reach it
      for (var i = 0; i < 4; i++) {
        var L = this.L[i], o0 = G0.p[i], o1 = G1.p[i]; if (o1 - o0 > .5) o1 -= 1; if (o0 - o1 > .5) o0 -= 1;
        var p = (ph + lerp(o0, o1, gf)) % 1; if (p < 0) p += 1;
        // a foot on the ground can only sweep as far as the leg reaches: at speed it is down for less of the stride, not skating
        var reach = stride * duty * .5 * move, far = (L.w === 'f' ? .5 : .46) * h, dt = duty, fz, fy, flexC = 0, u, e, a;
        if (reach > far) { dt = duty * far / reach; reach = far; }
        if (p < dt) { u = p / dt; fz = lerp(reach, -reach, u); fy = 0; flexC = L.w === 'h' ? lerp(-.1, .28, u) * move : 0; }
        else {
          u = (p - dt) / (1 - dt); e = u * u * (3 - 2 * u); a = Math.sin(u * PI); fz = lerp(-reach, reach, e); fy = a * h * (.13 + .16 * Math.min(vn, 1.5)) * move; flexC = L.w === 'h' ? lerp(.28, -.1, e) * move + a * .5 * move : 0;
          // at a gallop a leg follows through behind and reaches out in front, well past where it stands
          var g1 = Math.pow(Math.sin(PI * Math.min(1, u / .55)), 2) * gal * move * h, g2 = Math.pow(Math.sin(PI * clamp((u - .45) / .55, 0, 1)), 2) * gal * move * h;
          if (L.w === 'h') { fz += -.44 * g1 + .22 * g2; fy += .24 * g1 - .05 * g2; } else { fz += -.2 * g1 + .5 * g2; fy += .1 * g1 - .14 * g2; }
        }
        if (leap > 0) { fz = lerp(fz, L.w === 'f' ? h * 1.05 : -h * 1.25, leap); fy = lerp(fy, L.w === 'f' ? h * .5 : h * .34, leap); flexC = lerp(flexC, L.w === 'h' ? .5 : 0, leap); }
        // the foot in the leg's own parent space: undo what the hips and chest have done
        var py = r.position.y - this.root0.y, ty = L.foot[1] + fy - py - L.J0[1], tz = L.foot[2] + fz - L.J0[2];
        // the shoulder blade slides along the ribs with the leg, which is half of a cat's reach
        if (L.w === 'f') { var sl = clamp(fz * .3, -.13, .13); L.b[0].position.z = L.p0.z + sl; L.b[0].position.y = L.p0.y - Math.abs(sl) * .2; tz -= sl; ty += Math.abs(sl) * .2; }
        var pr = L.w === 'f' ? rr - flex - rock * .5 : rr;
        if (pr) { var jy = L.J0[1] - this.root0.y, jz = L.J0[2] - this.root0.z, ny = jy * Math.cos(pr) - jz * Math.sin(pr) - jy, nz = jy * Math.sin(pr) + jz * Math.cos(pr) - jz; ty -= ny * (L.w === 'f' ? 1 : 0); tz -= nz * (L.w === 'f' ? 1 : 0); var C = Math.cos(-pr), Sn = Math.sin(-pr), aa = ty * C - tz * Sn; tz = ty * Sn + tz * C; ty = aa; }
        var cA = 0; if (L.can) { cA = flexC - pr * .3; var C2 = Math.cos(cA), S2 = Math.sin(cA); ty -= L.can[0] * C2 - L.can[1] * S2; tz -= L.can[0] * S2 + L.can[1] * C2; }
        var d = clamp(Math.hypot(ty, tz), Math.abs(L.l1 - L.l2) + .01, (L.l1 + L.l2) * .999), A = Math.atan2(tz, -ty), q1 = Math.acos(clamp((L.l1 * L.l1 + d * d - L.l2 * L.l2) / (2 * L.l1 * d), -1, 1)), q2 = Math.acos(clamp((L.l2 * L.l2 + d * d - L.l1 * L.l1) / (2 * L.l2 * d), -1, 1));
        var fwd = L.w === 'f' ? -1 : 1, b1 = A + q1 * fwd, b2 = A - q2 * fwd;   // the knee points forward and the elbow back
        // a shoulder or a hip only swings so far; past that the lower bone aims for the foot from where the joint stops
        var lo1 = fwd < 0 ? -1.0 : -1.0, hi1 = fwd < 0 ? 1.0 : 1.25;
        if (b1 < lo1 || b1 > hi1) { b1 = clamp(b1, lo1, hi1); b2 = Math.atan2(tz - Math.sin(b1) * L.l1, -(ty + Math.cos(b1) * L.l1)); b2 = fwd > 0 ? clamp(b2, b1 - 2.5, b1) : clamp(b2, b1, b1 + 2.5); }
        var r1 = -(b1 - L.a1), r2 = -(b2 - L.a2) - r1, r3 = L.can ? cA - (r1 + r2) : clamp(fy / h * 3.2, 0, 1.1);
        L.b[0].rotation.x = r1; L.b[1].rotation.x = r2; L.b[2].rotation.x = r3;
      }
    };
    Tiger.prototype.dispose = function () { this.mesh.skeleton.dispose(); this.mesh.geometry.dispose(); this.mat.dispose(); };

    /* ---------- the phoenix ---------- */
    var PB = ['root', 'neck', 'head', 'tail', 'wLa', 'wLb', 'wLc', 'wRa', 'wRb', 'wRc'];
    var PPARENT = { neck: 'root', head: 'neck', tail: 'root', wLa: 'root', wLb: 'wLa', wLc: 'wLb', wRa: 'root', wRb: 'wRa', wRc: 'wRb' };
    // where the wing's joints are with the wing spread (left wing; the right is its mirror): shoulder, elbow, wrist, tip of the hand
    var WJ = [[.085, .06, .12], [.34, .06, .055], [.62, .06, .14], [.87, .055, .06]];
    function unit(v) { var l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
    function phoenixModel(low) {
      var BI = index(PB), K = Kit(BI), list = [], R = rand(77), hz = .55;
      // the body, from the rump along an S of neck to a hooked beak
      var rings = [[0, .03, -.4, 0, .02, .02, .03, 0, 2.2], [0, .03, -.31, 0, .052, .06, .07, 0, 2.2], [0, .02, -.13, 0, .1, .115, .112, 0, 2.1], [0, .01, .04, 0, .118, .138, .128, 0, 2.1], [0, .028, .19, .12, .098, .11, .1, .3, 2.1],
        [0, .07, .3, .4, .064, .07, .062, .8, 2], [0, .118, .39, .34, .046, .048, .044, 1.3, 2], [0, .158, .47, .12, .04, .04, .038, 1.8, 2], [0, .176, hz, -.05, .05, .046, .046, 2, 2], [0, .172, hz + .06, -.16, .041, .04, .038, 2, 2],
        [0, .158, hz + .105, -.22, .02, .02, .023, 2, 2.3], [0, .146, hz + .15, -.34, .012, .011, .013, 2, 2.2], [0, .126, hz + .185, -.7, .004, .004, .005, 2, 2]];
      list.push(K.skin(rings, ['root', 'neck', 'head'], { seg: low ? 10 : 14, sub: low ? 2 : 3, rough: .6, fur: 1,
        col: function (q) {
          if (q.z > hz + .095) return mix(PAL.beak, PAL.dark, smooth(hz + .15, hz + .19, q.z) * .5);
          var c = mix(mix(PAL.gold, PAL.flame, smooth(-.75, -.2, q.ny)), mix(PAL.crimson, PAL.maroon, smooth(.3, .9, q.ny) * (q.k < 1 ? 1 : .4)), smooth(-.35, .25, q.ny));
          if (q.k > 1.7) c = mix(c, PAL.gold, .8 * bump(Math.hypot(q.y - .185, q.z - hz - .035), .03) * smooth(.3, .8, Math.abs(q.nx)));   // gold round the eye
          return c;
        }, pat: function (q) { return q.z > hz + .095 ? 0 : .04 + .1 * smooth(-.2, -.8, q.ny); } }));
      [1, -1].forEach(function (sd) {
        list.push(K.part(at(ball(.0075, .009, .009, 7), sd * .037, .187, hz + .034), 'head', PAL.hot, { rough: .1, pat: 1.6 }));
        list.push(K.part(at(ball(.016, .014, .05, 6), sd * .04, -.09, -.2, .2), 'root', PAL.talon, { rough: .4 }));   // feet tucked up under the tail
      });
      // feather colours by how far out along the feather: dark at the quill, fire at the tip
      function fire(a, b, c, d) { return function (q) { var v = q.t; return v < .4 ? mix(a, b, v / .4) : v < .75 ? mix(b, c, (v - .4) / .35) : mix(c, d, (v - .75) / .25); }; }
      var quill = function (wd, tipAt, fine) { return function (v) { return wd * (v < .1 ? lerp(.4, 1, v / .1) : 1 - Math.pow((v - .1) / .9, fine || 2.6) * tipAt); }; };
      // ---- a wing: an arm under small feathers, then rows of feather cards fanned along it ----
      [1, -1].forEach(function (sd) {
        var nm = sd > 0 ? 'wL' : 'wR', chain = ['root', nm + 'a', nm + 'b', nm + 'c'], X = function (p) { return [p[0] * sd, p[1], p[2]]; };
        // the arm: rings along the wing, made pointing forward and turned to point out to the side
        var arm = [[.13, .06, .03, 0, .05, .05, .075, 1, 2], [.1, .06, .2, 0, .042, .042, .078, 1, 2], [.055, .06, .34, 0, .035, .035, .072, 1.5, 2], [.1, .06, .48, 0, .029, .029, .062, 2, 2], [.14, .06, .62, 0, .024, .024, .05, 2.5, 2], [.11, .058, .75, 0, .016, .016, .034, 3, 2], [.06, .055, .87, 0, .007, .007, .014, 3, 2]]
          .map(function (r) { return [-r[0], r[1], r[2], r[3], r[4], r[5], r[6], r[7], r[8]]; });
        var ag = K.skin(arm, chain, { seg: low ? 6 : 8, sub: 2, rough: .6, fur: 1, pat: .05, col: function (q) { return mix(PAL.crimson, PAL.maroon, smooth(-.2, .7, q.ny)); } });
        at(ag, 0, 0, 0, 0, PI / 2, 0); if (sd < 0) at(ag, 0, 0, 0, 0, 0, 0, -1, 1, 1);
        list.push(ag);
        // where along the arm a feather grows (u: 0 shoulder, 1 elbow, 2 wrist, 3 fingertip), and which bones carry it
        var grow = function (u) { var i = clamp(Math.floor(u), 0, 2), f = u - i, a = WJ[i], b = WJ[i + 1]; return [lerp(a[0], b[0], f), lerp(a[1], b[1], f), lerp(a[2], b[2], f)]; };
        var feather = function (u, ang, len, wd, o) {
          // ang: 0 points straight out along the wing, 90 straight back
          var a = ang * RAD, d = [Math.cos(a), 0, -Math.sin(a)], s = [Math.sin(a), 0, Math.cos(a)], r = grow(u);
          r[1] += o.y || 0; r[2] -= o.back || 0;
          list.push(K.card({ root: X(r), dir: X(d), side: X(s), up: [0, 1, 0], len: len, w: quill(wd, o.tip == null ? .86 : o.tip, o.fine), seg: o.seg || (low ? 4 : 6), camber: o.camber == null ? .16 : o.camber, droop: o.droop || 0, k: 1 + smooth(.7, 1.3, u) + smooth(1.7, 2.3, u), chain: chain,
            paint: { col: o.col, pat: o.glow, fur: R(), flex: o.flex || 0, rough: .58 } }));
        };
        var i, n, f;
        // primaries: ten long fingers off the hand, the outer ones nearly in line with the wing
        for (n = 10, i = 0; i < n; i++) { f = i / (n - 1); feather(3 - f * 1.0 + .0, lerp(4, 74, Math.pow(f, .85)), lerp(.5, .43, f) * (1 - .1 * bump(f - 0, .12)), .036, { y: -.004 - i * .0012, col: fire(PAL.maroon, PAL.crimson, PAL.flame, PAL.gold), glow: function (q) { return smooth(.5, 1, q.t) * 1.0; }, flex: function (q) { return q.t * .22; }, tip: .93, fine: 3.2, camber: .22 }); }
        // secondaries along the forearm, tertials along the upper arm, all pointing back
        for (n = 11, i = 0; i < n; i++) { f = i / (n - 1); feather(2 - f * 1.0 - .04, lerp(78, 90, f), lerp(.41, .37, f), .034, { y: -.016 - i * .0011, col: fire(PAL.maroon, PAL.crimson, PAL.flame, PAL.gold), glow: function (q) { return smooth(.6, 1, q.t) * .8; }, tip: .8, fine: 3.4 }); }
        for (n = 5, i = 0; i < n; i++) { f = i / (n - 1); feather(.92 - f * .8, lerp(92, 104, f), lerp(.36, .3, f), .036, { y: -.028 - i * .001, col: fire(PAL.maroon, PAL.crimson, PAL.crimson, PAL.flame), glow: function (q) { return smooth(.7, 1, q.t) * .45; }, tip: .78 }); }
        // coverts: two rows of shorter feathers lying over the roots of the long ones, and one row underneath
        for (n = low ? 14 : 22, i = 0; i < n; i++) { f = i / (n - 1); feather(2.9 - f * 2.75, lerp(30, 96, smooth(0, .45, f)) + (R() - .5) * 6, lerp(.2, .19, f), .034, { y: .012 + (i % 2) * .002, back: .005, col: fire(PAL.maroon, PAL.crimson, PAL.crimson, PAL.flame), glow: function (q) { return smooth(.75, 1, q.t) * .3; }, tip: .7, fine: 2.2, seg: 3 }); }
        for (n = low ? 12 : 18, i = 0; i < n; i++) { f = i / (n - 1); feather(2.8 - f * 2.7, lerp(36, 98, smooth(0, .45, f)) + (R() - .5) * 8, .115, .034, { y: .02 + (i % 2) * .002, back: -.008, col: fire(PAL.maroon, PAL.maroon, PAL.crimson, PAL.crimson), glow: 0, tip: .65, fine: 2, seg: 3 }); }
        for (n = low ? 10 : 16, i = 0; i < n; i++) { f = i / (n - 1); feather(2.85 - f * 2.7, lerp(34, 96, smooth(0, .45, f)), .2, .036, { y: -.04 - (i % 2) * .002, back: .004, col: fire(PAL.flame, PAL.flame, PAL.gold, PAL.gold), glow: function (q) { return .12; }, tip: .7, fine: 2.2, seg: 3, camber: -.1 }); }
      });
      // ---- the tail: a short fan over the roots, then long plumes that end in an eye of fire ----
      var tailCh = ['root', 'tail'], n, i;
      for (n = 7, i = 0; i < n; i++) {
        var f = i / (n - 1) - .5, a = f * 1.0;
        list.push(K.card({ root: [f * .07, .035 - Math.abs(f) * .01, -.3], dir: unit([Math.sin(a), -.03, -Math.cos(a)]), side: [Math.cos(a), 0, Math.sin(a)], up: [0, 1, 0], len: .5 - Math.abs(f) * .12, w: quill(.045, .8, 2.4), seg: 5, camber: .14, k: 1, chain: tailCh,
          paint: { col: fire(PAL.maroon, PAL.crimson, PAL.flame, PAL.gold), pat: function (q) { return smooth(.6, 1, q.t) * .6; }, fur: R(), flex: function (q) { return q.t * .2; } } }));
      }
      var plumeW = function (v) { var eye = bump(v - .9, .065); return .012 + .03 * Math.sin(PI * Math.min(1, v * 1.25)) * (1 - smooth(.55, .82, v) * .75) + .052 * eye * (1 - smooth(.955, 1, v)); };
      for (n = low ? 7 : 9, i = 0; i < n; i++) {
        var g = i / (n - 1) - .5, b = g * .62, len = 2.15 - Math.abs(g) * 1.5 + (R() - .5) * .16;
        list.push(K.card({ root: [g * .06, .03 - Math.abs(g) * .012 - (i % 2) * .006, -.33], dir: unit([Math.sin(b), -.02 - (i % 2) * .03, -Math.cos(b)]), side: [Math.cos(b), 0, Math.sin(b)], up: [0, 1, 0], len: len, w: plumeW, seg: low ? 14 : 22, camber: .1, k: 1, chain: tailCh,
          paint: { col: function (q) { var c = fire(PAL.crimson, PAL.flame, PAL.flame, PAL.gold)(q), e = bump(q.t - .9, .05) * (1 - smooth(.3, .9, Math.abs(q.a))); return mix(c, PAL.hot, e); }, pat: function (q) { return .22 + .6 * q.t + 1.4 * bump(q.t - .9, .05) * (1 - smooth(.3, 1, Math.abs(q.a))); }, fur: R(), flex: function (q) { return .12 + q.t * .88; } } }));
      }
      // ---- a crest of thin plumes swept back from the crown ----
      for (n = 5, i = 0; i < n; i++) {
        var h = i / (n - 1) - .5, cl = .2 + (1 - Math.abs(h) * 2) * .09;
        list.push(K.card({ root: [h * .03, .218, hz + .02 - Math.abs(h) * .02], dir: unit([h * .5, .52, -.8]), side: [1, 0, 0], up: unit([0, .8, .52]), len: cl, w: function (v) { return .004 + .012 * bump(v - .86, .1); }, seg: 5, camber: 0, droop: .35, k: 0, chain: ['head'],
          paint: { col: fire(PAL.crimson, PAL.flame, PAL.gold, PAL.hot), pat: function (q) { return .3 + q.t * 1.1; }, fur: R(), flex: function (q) { return q.t * .12; } } }));
      }
      var geo = K.pack(list);
      geo.boundingSphere = new T.Sphere(new T.Vector3(0, 0, -.6), 2.4);
      return { geo: geo, tris: geo.index.count / 3, J: { root: [0, 0, 0], neck: [0, .03, .22], head: [0, .16, hz - .05], tail: [0, .03, -.3], wLa: WJ[0], wLb: WJ[1], wLc: WJ[2], wRa: [-WJ[0][0], WJ[0][1], WJ[0][2]], wRb: [-WJ[1][0], WJ[1][1], WJ[1][2]], wRc: [-WJ[2][0], WJ[2][1], WJ[2][2]] } };
    }
    function Phoenix(low) {
      var M = phoenixModel(low), J = M.J, BI = index(PB), self = this;
      var bones = PB.map(function (n) { var b = new T.Bone(); b.name = n; return b; });
      PB.forEach(function (n, i) { var p = PPARENT[n], a = J[n], c = p ? J[p] : [0, 0, 0]; bones[i].position.set(a[0] - c[0], a[1] - c[1], a[2] - c[2]); if (p) bones[BI[p]].add(bones[i]); });
      this.B = {}; PB.forEach(function (n, i) { self.B[n] = bones[i]; });
      this.uni = { uGone: { value: 0 }, uGlow: { value: 2.2 }, uEnv: { value: 1 }, uHot: { value: new T.Vector3(1.0, 0.5, 0.1) }, uWave: { value: new T.Vector4(5.2, 7.5, 0.11, 0) }, uBend: { value: new T.Vector2() } };
      this.mat = material('phoenix', { side: T.DoubleSide }, this.uni);
      this.mesh = new T.SkinnedMesh(M.geo, this.mat); this.mesh.add(bones[0]); bones[0].updateMatrixWorld(true); this.mesh.bind(new T.Skeleton(bones));
      this.mesh.castShadow = false; this.mesh.receiveShadow = true; this.mesh.frustumCulled = false;
      this.g = new T.Group(); this.g.add(this.mesh); this.g.rotation.order = 'YXZ'; this.g.visible = false; this.tris = M.tris;
    }
    // o: beat (how far through a wingbeat, in turns: 0 at the top), amp 0 gliding .. 1 full beats, t seconds, turn and climb (which way it is curving: the tail trails the other way)
    Phoenix.prototype.pose = function (o) {
      var B = this.B, amp = o.amp == null ? 1 : o.amp, w = (o.beat || 0) * TAU, t = o.t || 0, gl = 1 - amp;
      // the wing leads from the shoulder: the forearm and the hand follow a little late, and tuck in on the way up
      var up = smooth(-.2, .9, -Math.sin(w - .35)) * amp;   // 1 while the wing is rising
      var a = Math.cos(w) * .62 * amp + .1 + gl * .1, b = Math.cos(w - .85) * .44 * amp - .1 - gl * .04, c = Math.cos(w - 1.6) * .4 * amp - .06 - gl * .02;
      var tw = Math.sin(w) * .16 * amp;                     // the leading edge dips on the way down and lifts on the way up
      var fa = .14 * up, fb = -.3 * up, fc = .6 * up + gl * .12;   // folding: the upper arm back, the forearm in, the hand back
      B.wLa.rotation.set(tw, fa, a); B.wLb.rotation.set(tw * .5, fb, b); B.wLc.rotation.set(tw * .5, fc, c);
      B.wRa.rotation.set(tw, -fa, -a); B.wRb.rotation.set(tw * .5, -fb, -b); B.wRc.rotation.set(tw * .5, -fc, -c);
      // the body rides up on each downbeat; the head stays level
      var bob = -Math.sin(w - .3) * .04 * amp;
      B.root.position.y = bob; B.root.rotation.x = Math.sin(w - .9) * .05 * amp;
      B.neck.rotation.set(-B.root.rotation.x * .6 + Math.sin(t * .7) * .03, (o.look || 0) * .5, 0); B.head.rotation.set(-B.root.rotation.x * .4 + (o.pitch || 0), (o.look || 0) * .5, 0);
      B.tail.rotation.set(Math.sin(w - 1.4) * .07 * amp - (o.climb || 0) * .25, -(o.turn || 0) * .3, 0);
      this.uni.uBend.value.set(-(o.turn || 0) * .9, -(o.climb || 0) * .5 - .12);
    };
    Phoenix.prototype.dispose = function () { this.mesh.skeleton.dispose(); this.mesh.geometry.dispose(); this.mat.dispose(); };

    /* ---------- sparks: points of fire, each with its own numbers, placed from the clock alone ---------- */
    var SPARK_VERT = 'attribute vec4 aDat; varying vec4 vDat; uniform float uPx; void main(){ vDat = aDat; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = clamp(aDat.y * uPx / max(0.1, -mv.z), 0.0, 96.0); }';
    var SPARK_FRAG = [
      'varying vec4 vDat; uniform float uK;',
      'void main(){ vec2 c = gl_PointCoord - 0.5; float r = dot(c, c) * 4.0; if (r > 1.0 || vDat.y <= 0.0) discard;',
      '  float age = vDat.x, core = exp(-r * 7.0), halo = (1.0 - r) * (1.0 - r) * 0.14;',
      // white-gold when new, orange, then a dull red as it cools and goes out
      '  vec3 col = mix(mix(vec3(1.0, 0.82, 0.48), vec3(1.0, 0.36, 0.06), smoothstep(0.0, 0.45, age)), vec3(0.55, 0.06, 0.01), smoothstep(0.45, 1.0, age));',
      '  float a = (core + halo) * (1.0 - age) * (1.0 - age) * smoothstep(0.0, 0.04, age) * vDat.z * uK;',
      '  gl_FragColor = vec4(col * 4.5, a); }'
    ].join('\n');
    function Sparks(n, seed) {
      var R = rand(seed), g = new T.BufferGeometry(), pos = new Float32Array(n * 3), dat = new Float32Array(n * 4), self = this;
      var pa = new T.BufferAttribute(pos, 3), da = new T.BufferAttribute(dat, 4); pa.setUsage(T.DynamicDrawUsage); da.setUsage(T.DynamicDrawUsage);
      g.setAttribute('position', pa); g.setAttribute('aDat', da); g.boundingSphere = new T.Sphere(new T.Vector3(), 1e5);
      this.uni = { uPx: { value: 600 }, uK: { value: 1 } };
      this.mat = new T.ShaderMaterial({ uniforms: this.uni, vertexShader: SPARK_VERT, fragmentShader: SPARK_FRAG, blending: T.AdditiveBlending, depthWrite: false, depthTest: true, transparent: true });
      this.pts = new T.Points(g, this.mat); this.pts.frustumCulled = false; this.pts.renderOrder = 6; this.pts.visible = false;
      this.n = n; this.r = []; for (var i = 0; i < n; i++) this.r.push([R(), R(), R(), R(), R(), R(), R(), R()]);
      var src = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, on: true }, any = false;
      // o: life [shortest, longest] seconds, size metres, speed (how hard they are thrown), drag, fall, lift, spread (how far from the source they start)
      // from(born, src, i, numbers): fill src with where and how fast the thing shedding sparks was at time `born`; src.on = false for none.
      // once: every spark is born once, at about that time or at once(i) (a burst), instead of over and over (a trail)
      this.update = function (t, o, from) {
        any = false;
        for (var i = 0; i < n; i++) {
          var r = self.r[i], life = lerp(o.life[0], o.life[1], r[0]), age, born;
          if (o.once != null) { born = (typeof o.once === 'function' ? o.once(i) : o.once) + r[1] * (o.over || 0); age = t - born; }
          else { age = (((t - r[1] * life) % life) + life) % life; born = t - age; }
          var k = i * 4;
          if (age < 0 || age >= life) { dat[k + 1] = 0; continue; }
          src.on = true; src.vx = src.vy = src.vz = 0; from(born, src, i, r);
          if (!src.on) { dat[k + 1] = 0; continue; }
          var a = age / life, th = r[2] * TAU, cz = r[3] * 2 - 1, sr = Math.sqrt(1 - cz * cz), sp = o.speed * (.35 + .65 * r[4]), dg = o.drag || 1.2, tr = (1 - Math.exp(-dg * age)) / dg;
          var sx = (r[5] - .5) * 2 * o.spread, sy = (r[6] - .5) * 2 * o.spread, sz = (r[7] - .5) * 2 * o.spread, wob = o.wobble || 0;
          pos[i * 3] = src.x + sx + (src.vx + sr * Math.cos(th) * sp) * tr + Math.sin(age * (2 + r[5] * 3) + r[2] * 9) * wob * a;
          pos[i * 3 + 1] = src.y + sy + (src.vy + cz * sp) * tr + (o.lift || 0) * age - (o.fall || 0) * age * age + Math.sin(age * (2.4 + r[6] * 3) + r[3] * 9) * wob * a * .6;
          pos[i * 3 + 2] = src.z + sz + (src.vz + sr * Math.sin(th) * sp) * tr + Math.cos(age * (2.2 + r[7] * 3) + r[4] * 9) * wob * a;
          dat[k] = a; dat[k + 1] = o.size * (.45 + .9 * r[6]); dat[k + 2] = .5 + r[7]; dat[k + 3] = r[2];
          any = true;
        }
        pa.needsUpdate = true; da.needsUpdate = true; self.pts.visible = any;
      };
      this.hide = function () { self.pts.visible = false; };
      this.dispose = function () { g.dispose(); self.mat.dispose(); };
    }

    /* ---------- the tiger's shadow: its depth as the sun sees it, drawn small each frame (surfaces.js reads it) ---------- */
    function Shadow(renderer) {
      var size = 512, half = 3.4, rt = new T.WebGLRenderTarget(size, size, { depthBuffer: true, generateMipmaps: false, minFilter: T.NearestFilter, magFilter: T.NearestFilter });
      rt.depthTexture = new T.DepthTexture(size, size); rt.depthTexture.type = T.UnsignedIntType; rt.depthTexture.minFilter = rt.depthTexture.magFilter = T.NearestFilter;
      var cam = new T.OrthographicCamera(-half, half, half, -half, 1, 25), plain = new T.MeshBasicMaterial({ colorWrite: false }), box = 1, bias = new T.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1), old = new T.Color();
      // animal: a Tiger; where: the middle of it in the world; sun: the way to the sun; amount 0..1
      this.draw = function (animal, where, sunDir, amount) {
        if (!(amount > 0)) { U.uCrOn.value = 0; return; }
        // the box the sun sees it in grows with the animal
        var k = Math.max(1, animal.g.scale.x / animal.size);
        if (k !== box) { box = k; cam.left = cam.bottom = -half * k; cam.right = cam.top = half * k; cam.far = 25 * k; cam.updateProjectionMatrix(); }
        cam.position.copy(where).addScaledVector(sunDir, 13 * k); cam.up.set(0, 1, 0); cam.lookAt(where); cam.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
        U.uCrMat.value.copy(bias).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
        var mesh = animal.mesh, keep = mesh.material, target = renderer.getRenderTarget(), alpha = renderer.getClearAlpha(), due = renderer.shadowMap.needsUpdate;
        renderer.getClearColor(old);
        renderer.shadowMap.needsUpdate = false;   // the set's own shadows wait for the real picture
        mesh.material = plain; renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(mesh, cam);
        mesh.material = keep; renderer.setRenderTarget(target); renderer.setClearColor(old, alpha); renderer.shadowMap.needsUpdate = due;
        U.uCrSh.value = rt.depthTexture; U.uCrOn.value = amount;
      };
      this.off = function () { U.uCrOn.value = 0; };
      this.dispose = function () { U.uCrOn.value = 0; rt.depthTexture.dispose(); rt.dispose(); plain.dispose(); };
    }

    /* ---------- paths ---------- */
    // a smooth path through points [[x, y, z], ...], measured in metres along itself
    function track(points) {
      var c = new T.CatmullRomCurve3(points.map(function (p) { return new T.Vector3(p[0], p[1], p[2]); }), false, 'centripetal');
      c.arcLengthDivisions = 600; c.updateArcLengths();
      var len = c.getLength();
      return { length: len, at: function (d, out) { return c.getPointAt(clamp(d / len, 0, 1), out); }, dir: function (d, out) { return c.getTangentAt(clamp(d / len, 0, 1), out); } };
    }
    // how far along a path something is at each moment, from knots [[seconds, fraction of the path], ...]: smooth, and never backwards
    function pace(knots) {
      return function (t) {
        var n = knots.length; if (t <= knots[0][0]) return knots[0][1]; if (t >= knots[n - 1][0]) return knots[n - 1][1];
        var i = 0; while (i < n - 2 && t > knots[i + 1][0]) i++;
        var k0 = knots[i], k1 = knots[i + 1], kp = knots[i - 1], kn = knots[i + 2], h = k1[0] - k0[0], u = (t - k0[0]) / h, d = (k1[1] - k0[1]) / h;
        var m0 = kp ? slope(kp, k0, k1) * h : d * h, m1 = kn ? slope(k0, k1, kn) * h : d * h;
        var u2 = u * u, u3 = u2 * u;
        return (2 * u3 - 3 * u2 + 1) * k0[1] + (u3 - 2 * u2 + u) * m0 + (-2 * u3 + 3 * u2) * k1[1] + (u3 - u2) * m1;
      };
    }
    function slope(a, b, c) { var d0 = (b[1] - a[1]) / (b[0] - a[0]), d1 = (c[1] - b[1]) / (c[0] - b[0]); return d0 * d1 <= 0 ? 0 : 2 * d0 * d1 / (d0 + d1); }

    var low = Q < 1, tiger = new Tiger(low), phoenix = new Phoenix(low);
    var embers = new Sparks(Q > 1 ? 520 : Q > 0 ? 300 : 150, 5), burst = new Sparks(Q > 1 ? 420 : Q > 0 ? 260 : 140, 9);
    return {
      tiger: tiger, phoenix: phoenix, embers: embers, sparks: burst, track: track, pace: pace, PAL: PAL,
      shadow: function (renderer) { return new Shadow(renderer); },
      dispose: function () { tiger.dispose(); phoenix.dispose(); embers.dispose(); burst.dispose(); }
    };
  };
})();
