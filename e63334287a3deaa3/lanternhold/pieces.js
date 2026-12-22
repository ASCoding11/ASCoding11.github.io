/*
 * Tower Defense's pieces: the six towers, the Gloom, what the towers fire, and the tools the island (island.js) is made with too.
 *
 *   const K = window.LanternPieces(THREE, S)      S: the shape tools, ../chromaflage/shapes.js
 *   K.low = true                 Fast graphics and phones: the same shapes with far fewer triangles, and a cheaper light
 *   K.tower(k, lv, owner, extra) -> { base, head, hy }     two shapes (geometries): what stands still, and what turns to aim (it faces +z and
 *                                hangs at height hy). k: a kind from TW, owner: the player's colour, extra(list): adds more parts to the base
 *   K.gloom(k)                   one of the Gloom, facing +z, feet at y = 0 (the moth hangs round y = 0)
 *   K.shot(kind)                 a bolt, a lance (both along +z) or a cannonball
 *   K.mat.solid, .cut, .gloom, .ghost    the materials. Glow, roughness and metal are written on the shapes (`fx`), so a tower is two draws
 *   K.U.t                        the time in seconds: legs walk, wings beat and jelly wobbles in the shader
 *
 * STYLE  Mood: lantern-lit, storybook, snug. A carved toy set on a mossy island at dusk.
 *        Palette: warm stone and timber, with one strong colour for each tower (TW) and gold only for what a level 3 tower has earned.
 *        The Gloom are the only dark, purple-edged things on the board, and everything alive in them glows: eyes, seeds, halo.
 *        Shapes: chunky, soft edges, thick rims. Each tower can be told by its outline from above: a bow, a fat barrel, a bell,
 *        a coil with a ball, a fan of spears, a sun.
 *
 * LOOKS ONLY. Ranges, hits and paths never look at a shape. A tower stays inside its 2 m tile, and shots leave from the
 * same height as before (hy), so nothing here changes how the game plays or what is sent online.
 */
window.LanternPieces = function (THREE, S) {
  'use strict';
  const PI = Math.PI, TAU = PI * 2, { sin, cos, abs, max, min, floor, hypot, pow, sign } = Math, { rbox, turn, curve, tube, beam, slab, rand } = S;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t, smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const K = { low: false, U: { t: { value: 0 } } };
  const lin = (() => { const m = {}; return (h) => m[h] || (m[h] = (() => { const c = new THREE.Color(h).convertSRGBToLinear(); return [c.r, c.g, c.b]; })()); })();
  const mix = (a, b, t) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();

  // ================================================================ materials
  // `fx` on every point: how much it glows, how rough it is, how much of a metal it is. A shape without it (the Wardrobe's lanterns) reads as plain and dull
  const SKY = 'vec3 lhSky(vec3 d){ return mix(mix(vec3(.16,.13,.15),vec3(1.15,.72,.46),smoothstep(-.35,.06,d.y)),vec3(.36,.38,.78),smoothstep(.05,.6,d.y)); }';
  // how the Gloom move: `an` = (which way, when in the step, how far), `pv` = the joint it turns about. `ph` is the walk of each one of them
  const MOVE = {
    head: 'attribute vec3 an,pv; attribute float ph; mat3 lhR(float m,float a){ float c=cos(a),s=sin(a); return m<1.5?mat3(1.,0.,0.,0.,c,s,0.,-s,c):mat3(c,s,0.,-s,c,0.,0.,0.,1.); }',
    turn: 'float lhA=sin(ph*(an.x>1.5&&an.x<2.5?7.:2.)+an.y)*an.z; mat3 lhM=an.x>.5&&an.x<2.5?lhR(an.x,lhA):mat3(1.); objectNormal=lhM*objectNormal;',
    move: 'transformed=lhM*(transformed-pv)+pv; if(an.x>2.5&&an.x<3.5)transformed.y+=lhA; else if(an.x>3.5){ float w=an.z*smoothstep(0.,1.,transformed.y+.1); transformed.x+=sin(ph*2.8+transformed.y*4.+an.y)*w; transformed.z+=cos(ph*2.8+transformed.y*4.+an.y)*w*.7; }'
  };
  function dress(m, o) {
    o = o || {}; const lamb = m.isMeshLambertMaterial;
    m.onBeforeCompile = (s) => {
      s.uniforms.lhT = K.U.t; const has = (t, a) => { if (s.fragmentShader.indexOf(a) < 0 && s.vertexShader.indexOf(a) < 0) throw new Error('Tower Defense: no ' + a); };
      ['#include <tonemapping_fragment>', '#include <begin_vertex>'].forEach((a) => has(0, a));
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 fx; varying vec3 vFx; uniform float lhT;' + (o.move ? MOVE.head : '')).replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + (o.move ? MOVE.turn : '')).replace('#include <begin_vertex>', '#include <begin_vertex>\nvFx=fx;' + (o.move ? MOVE.move : ''));
      let f = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vFx; uniform float lhT;' + SKY);
      if (!lamb) f = f.replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vFx.y>.0?vFx.y:.8;').replace('#include <tonemapping_fragment>', `
        { vec3 v=normalize(vViewPosition),r=inverseTransformDirection(reflect(-v,normal),viewMatrix); float nv=clamp(dot(v,normal),0.,1.),e=pow(1.-nv,3.);
          gl_FragColor.rgb=mix(gl_FragColor.rgb,gl_FragColor.rgb*.45+vColor*lhSky(r)*1.5,vFx.z)+lhSky(r)*(1.-vFx.y)*(.04+.5*e*e)*(1.-vFx.z)*step(.001,vFx.y);
          ${o.rim ? `gl_FragColor.rgb+=(vec3(.62,.34,1.)*.55+vColor*.5)*e*(1.-vFx.x);` : ''} }
        #include <tonemapping_fragment>`);
      f = f.replace('#include <tonemapping_fragment>\n', '#include <tonemapping_fragment>\n').replace('#include <encodings_fragment>', 'gl_FragColor.rgb=mix(gl_FragColor.rgb,vColor.rgb*(1.+.06*sin(lhT*5.+vFx.x*9.)),clamp(vFx.x,0.,1.));\n#include <encodings_fragment>');
      s.fragmentShader = f;
    };
    m.customProgramCacheKey = () => 'lh' + (o.move ? 1 : 0) + (o.rim ? 1 : 0) + (lamb ? 'l' : 's'); return m;
  }
  const HI = { solid: dress(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8 })), gloom: dress(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, side: THREE.DoubleSide }), { move: 1, rim: 1 }) };
  const LO = { solid: dress(new THREE.MeshLambertMaterial({ vertexColors: true })), gloom: dress(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), { move: 1 }) };
  const ghost = dress(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, transparent: true, opacity: .6 }));
  K.mat = { get solid() { return K.low ? LO.solid : HI.solid; }, get gloom() { return K.low ? LO.gloom : HI.gloom; }, ghost };
  K.dress = dress;

  // ================================================================ making shapes: each part is one colour, kept in a list, then the list is one geometry
  let parts = [];
  // o: r how rough, m how much of a metal, gl how much it glows, k how dark it gets near the ground (y0), an [which way, when, how far, joint x, y, z] for the Gloom
  const add = (hex, fn, o) => { const g = S.G(); fn(g); parts.push({ g, c: lin(hex), o: o || {} }); return g; };
  const collect = (fn) => { const was = parts; parts = []; fn(); const l = parts; parts = was; return l; };
  const stand = (x, y, z, ry, s, fn) => { const l = collect(fn); for (const p of l) { p.g.move(0, { x, y, z, ry: ry || 0, sx: s, sy: s, sz: s }); if (p.o.an) { const a = p.o.an.slice(), X = a[3] * s, Z = a[5] * s, c = cos(ry || 0), q = sin(ry || 0); a[3] = X * c + Z * q + x; a[4] = a[4] * s + y; a[5] = Z * c - X * q + z; p.o = Object.assign({}, p.o, { an: a }); } } parts.push(...l); };
  const tilt = (o, fn) => { const l = collect(fn); for (const p of l) p.g.move(0, o); parts.push(...l); };
  function bake(list, o) {
    o = o || {}; let n = 0, m = 0; for (const p of list) { if (p.geo) { n += p.geo.attributes.position.count; m += p.geo.attributes.position.count; } else { n += p.g.n; m += p.g.I.length; } }
    const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3), F = new Float32Array(n * 3), A = o.move ? new Float32Array(n * 3) : null, V = o.move ? new Float32Array(n * 3) : null, I = n > 65535 ? new Uint32Array(m) : new Uint16Array(m); let v = 0, i = 0;
    for (const p of list) {
      if (p.geo) { // a ready-made piece (the Wardrobe's banners): its own points and colours
        const c = p.geo.attributes.position.count; P.set(p.geo.attributes.position.array, v * 3); if (p.geo.attributes.normal) N.set(p.geo.attributes.normal.array, v * 3); C.set(p.geo.attributes.color.array, v * 3); for (let q = 0; q < c; q++) { F[(v + q) * 3 + 1] = .75; I[i + q] = v + q; } v += c; i += c; p.geo.dispose(); continue;
      }
      const { g, c, o: k } = p, y0 = k.y0 == null ? o.y0 || 0 : k.y0, dk = k.gl ? 0 : k.k == null ? .38 : k.k, hue = k.top ? lin(k.top) : null; P.set(g.P, v * 3); N.set(g.N, v * 3);
      for (let q = 0; q < g.n; q++) {
        const y = g.P[q * 3 + 1], ny = g.N[q * 3 + 1]; let a = 1 - dk * (1 - smooth(0, .5, y - y0)); if (!k.gl && ny < -.3) a *= .84; if (g.S) a *= g.S[q]; const t = hue ? smooth(k.ya || 0, k.yb == null ? 1 : k.yb, y) : 0;
        for (let e = 0; e < 3; e++) C[(v + q) * 3 + e] = (hue ? lerp(c[e], hue[e], t) : c[e]) * a;
        F[(v + q) * 3] = k.gl || 0; F[(v + q) * 3 + 1] = k.r == null ? .72 : k.r; F[(v + q) * 3 + 2] = k.m || 0;
        if (A && k.an) for (let e = 0; e < 3; e++) { A[(v + q) * 3 + e] = k.an[e]; V[(v + q) * 3 + e] = k.an[3 + e] || 0; }
      }
      for (let q = 0; q < g.I.length; q++) I[i + q] = g.I[q] + v; v += g.n; i += g.I.length;
    }
    const b = new THREE.BufferGeometry(), at = (k, a) => b.setAttribute(k, new THREE.BufferAttribute(a, 3)); at('position', P); at('normal', N); at('color', C); at('fx', F); if (A) { at('an', A); at('pv', V); } b.setIndex(new THREE.BufferAttribute(I, 1)); b.computeBoundingSphere(); return b;
  }

  // the usual pieces
  const WOOD = { r: .74 }, STONE = { r: .86 }, ENAMEL = { r: .3 }, METAL = { r: .34, m: .75 }, DARK = { r: .42, m: .35 }, GLOW = { gl: 1 };
  const thin = (n) => (K.low ? max(3, min(5, (n || 8) - 2)) : n || 8);   // how many sides a rod gets
  const box = (hex, x0, y0, z0, x1, y1, z1, r, o) => add(hex, (g) => { r = r == null ? .03 : r; rbox(g, x0, y0, z0, x1, y1, z1, r, K.low && r < .05 ? 0 : 1); }, o);
  const lathe = (hex, prof, seg, o, x, y, z) => add(hex, (g) => turn(g, prof, seg, { x: x || 0, y: y || 0, z: z || 0 }), o);
  const rod = (hex, a, b, r, seg, o, r2) => add(hex, (g) => tube(g, [a, b], 1, thin(seg), { size: (t) => { const w = lerp(r, r2 == null ? r : r2, t); return [w, w]; } }), o);
  const pipe = (hex, pts, r, seg, n, o) => add(hex, (g) => tube(g, curve(pts, n || 4), 1, thin(seg), { size: typeof r === 'function' ? (t) => { const w = r(t); return [w, w]; } : () => [r, r] }), o);
  // a ring lying flat: R across the middle of it, r thick (rr: how tall)
  const hoop = (hex, R, r, y, seg, o, rr) => { const p = [], n = K.low ? 4 : 6; for (let i = 0; i <= n; i++) { const a = -i / n * TAU; p.push([R + cos(a) * r, y - sin(a) * -(rr || r)]); } return lathe(hex, p.reverse(), seg || 24, o); };
  // a ball or an egg: middle c, radii r. bend(p, u) moves its points
  const ell = (hex, c, r, o, nu, nv, bend) => add(hex, (g) => {
    const U = K.low ? max(6, floor((nu || 16) * .55)) : nu || 16, Q = K.low ? max(4, floor((nv || 10) * .6)) : nv || 10; if (typeof r === 'number') r = [r, r, r];
    for (let i = 0; i <= Q; i++) { const t = i / Q * PI, y = -cos(t), s = sin(t); for (let j = 0; j <= U; j++) { const e = j / U * TAU, u = [sin(e) * s, y, cos(e) * s], p = [c[0] + u[0] * r[0], c[1] + u[1] * r[1], c[2] + u[2] * r[2]]; if (bend) bend(p, u); const l = hypot(u[0] / r[0], u[1] / r[1], u[2] / r[2]) || 1; g.v(p[0], p[1], p[2], u[0] / r[0] / l, u[1] / r[1] / l, u[2] / r[2] / l); } }
    for (let i = 0; i < Q; i++) for (let j = 0; j < U; j++) { const p = i * (U + 1) + j, q = p + U + 1; g.q(p, p + 1, q + 1, q); } if (bend) g.soft(0);
  }, o);
  // a lump with flat faces: rock, or a gem when n is 0
  const lump = (hex, c, r, seed, o, n) => add(hex, (g) => {
    const R = rand(seed || 1), geo = new THREE.IcosahedronGeometry(1, n == null ? (K.low ? 0 : 1) : n), P = geo.attributes.position, seen = {}; if (typeof r === 'number') r = [r, r, r];
    for (let t = 0; t < P.count; t += 3) {
      const q = [0, 1, 2].map((e) => { const p = [P.getX(t + e), P.getY(t + e), P.getZ(t + e)], k = p.map((v) => v.toFixed(2)).join(); return seen[k] || (seen[k] = p.map((v, i) => c[i] + sign(v) * pow(abs(v), .8) * r[i] * (.84 + R() * .3))); });
      const u = [0, 1, 2].map((e) => q[1][e] - q[0][e]), w = [0, 1, 2].map((e) => q[2][e] - q[0][e]), m = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = hypot(...m) || 1; g.t(...q.map((p) => g.v(p[0], p[1], p[2], m[0] / l, m[1] / l, m[2] / l)));
    } geo.dispose();
  }, o);
  // a cut crystal: a six-sided spike from a to b, r wide
  const spike = (hex, a, b, r, o, n) => add(hex, (g) => {
    n = n || 6; const d = [0, 1, 2].map((e) => b[e] - a[e]), L = hypot(...d), T = d.map((v) => v / L), s = abs(T[1]) > .9 ? [1, 0, 0] : [0, 1, 0], c = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], nz = (v) => { const l = hypot(...v) || 1; return v.map((x) => x / l); }, A = nz(c(s, T)), B = c(T, A);
    const at = (t, w, i) => { const e = i / n * TAU; return [0, 1, 2].map((k) => a[k] + d[k] * t + (A[k] * cos(e) + B[k] * sin(e)) * r * w); }, tri = (p, q, w) => { const u = [0, 1, 2].map((e) => q[e] - p[e]), v = [0, 1, 2].map((e) => w[e] - p[e]), m = nz(c(u, v)); g.t(g.v(...p, ...m), g.v(...q, ...m), g.v(...w, ...m)); };
    for (let i = 0; i < n; i++) { const p = at(0, .7, i), q = at(0, .7, i + 1), u = at(.62, 1, i), v = at(.62, 1, i + 1), e = at(1, 0, 0); tri(p, q, v); tri(p, v, u); tri(u, v, e); tri(at(0, 0, 0), q, p); }
  }, o);
  // a flat shape standing up, d thick, its back at z, facing +z
  const plate = (hex, out, d, x, y, z, o, b) => add(hex, (g) => slab(g, out, { o: [x, y, z], u: [1, 0, 0], v: [0, 1, 0] }, d, b == null ? min(.02, d * .4) : b, 0), o);
  const around = (n, fn, a0) => { for (let i = 0; i < n; i++) fn(i / n * TAU + (a0 || 0), i); };
  const both = (fn) => { fn(-1); fn(1); };
  const KIT = { add, collect, stand, tilt, bake, box, lathe, rod, pipe, hoop, ell, lump, spike, plate, around, both, lin, mix, clamp, lerp, smooth, WOOD, STONE, ENAMEL, METAL, DARK, GLOW, get parts() { return parts; } };
  K.kit = KIT;

  // ================================================================ the towers
  const C = { stone: '#c9b896', stone2: '#b3a184', stone3: '#ddceb0', dark: '#8f8272', oak: '#a8703f', oak2: '#8a5730', oak3: '#c58c52', rope: '#e2c184', iron: '#525766', iron2: '#3a3f4c', gold: '#f5b93a', cream: '#f6ecd6', snow: '#eef7ff' };
  // the round step every tower stands on: a ring of cut stones, the owner's painted band, and a gem for each level (at the front, and to the right for phones held upright)
  function plinth(owner, lv, cap) {
    const n = K.low ? 8 : 11, r = rand(5);
    around(n, (a) => stand(sin(a) * .74, 0, cos(a) * .74, a, 1, () => { const w = .74 * PI / n * .93, h = .25 + r() * .03; box([C.stone, C.stone2, C.stone3][floor(r() * 3)], -w, -.02, -.12, w, h, .19 + r() * .02, .045, STONE); }), .14);
    lathe(cap || C.stone3, [[.8, .16], [.84, .26, 1], [.86, .3], [.84, .34, 1], [0, .35]], 26, STONE);
    lathe(owner, [[.74, .33], [.845, .335], [.865, .365], [.86, .405], [.83, .43], [.735, .435]], 30, { r: .28, k: .1 });
    lathe(cap || C.stone, [[.74, .42], [.72, .445], [0, .45]], 24, STONE);
    for (const q of [0, PI / 2]) for (let i = 0; i < lv; i++) stand(0, 0, 0, q, 1, () => { const x = (i - (lv - 1) / 2) * .3; lathe(C.gold, [[.1, .4], [.115, .45], [.09, .47], [0, .47]], 8, METAL, x, 0, .76); lump('#ffe9a0', [x, .52, .76], [.085, .1, .085], 3, GLOW, 0); });
  }
  const goldRing = (R, y, n) => { hoop(C.gold, R, .045, y, 26, METAL, .05); if (n) around(n, (a) => { ell(C.gold, [sin(a) * R, y + .1, cos(a) * R], .055, METAL, 8, 6); }); };
  const rivets = (hex, R, y, n, r) => { if (!K.low) around(n, (a) => ell(hex, [sin(a) * R, y, cos(a) * R], r || .026, METAL, 6, 4)); };

  const TOWERS = {
    // a timber watchtower with a crossbow on top
    bolt(lv, own) {
      const hy = 1.62;
      lathe(C.dark, [[.5, .44], [.46, .62], [.42, .66, 1], [0, .66]], 9, STONE);
      around(4, (a) => { const c = cos(a), s = sin(a); rod(C.oak, [s * .56, .42, c * .56], [s * .4, 1.42, c * .4], .075, 7, WOOD, .06); }, PI / 4);
      around(4, (a) => stand(0, 0, 0, a, 1, () => { rod(C.oak2, [-.38, .62, .4], [.3, 1.24, .31], .036, 5, WOOD); rod(C.oak2, [.38, .62, .4], [-.3, 1.24, .31], .036, 5, WOOD); box(C.oak3, -.33, .98, .335, .33, 1.05, .385, .015, WOOD); }));
      rod(C.oak2, [0, .6, 0], [0, 1.4, 0], .16, 7, WOOD, .14);
      // the deck: planks, a thick rim, and a rail of short posts
      lathe(C.oak3, [[.5, 1.33], [.66, 1.37], [.69, 1.42], [.69, 1.47], [.65, 1.5, 1], [0, 1.505]], 12, WOOD); if (!K.low) for (let i = -2; i <= 2; i++) box(C.oak2, -.6 + abs(i) * .06, 1.495, i * .22 - .012, .6 - abs(i) * .06, 1.512, i * .22 + .012, .004, WOOD);
      around(8, (a) => { rod(C.oak, [sin(a) * .62, 1.46, cos(a) * .62], [sin(a) * .63, 1.62, cos(a) * .63], .04, 6, WOOD); }, PI / 8);
      if (lv > 1) { hoop(C.iron, .53, .03, .74, 18, DARK, .045); around(lv > 2 ? 4 : 2, (a) => stand(sin(a) * .5, 1.02, cos(a) * .5, a, 1, () => tilt({ rx: -.17 }, () => { lathe(own, [[0, 0], [.2, 0, 1], [.2, .05], [.12, .085], [0, .1]], 14, ENAMEL); for (const p of parts.slice(-1)) p.g.move(0, { rx: PI / 2 }); lathe(C.gold, [[0, .09], [.06, .09], [.045, .13], [0, .14]], 8, METAL); parts[parts.length - 1].g.move(0, { rx: PI / 2 }); })), PI / 4 + (lv > 2 ? 0 : 0)); }
      if (lv > 2) goldRing(.68, 1.48, 8);
      const bow = (y, s, z) => {
        const tip = [.64 * s, y + .02, .02 + z], g = lv > 2 ? C.gold : '#d3a05e';
        both((e) => { pipe(e > 0 ? g : g, [[0, y, .4 + z], [e * .24 * s, y + .005, .39 + z], [e * .48 * s, y + .015, .22 + z], [e * tip[0], tip[1], tip[2]], [e * (tip[0] + .05), y + .02, .07 + z]], (t) => lerp(.062, .026, t), 7, 3, lv > 2 ? METAL : WOOD); rod('#fff3d2', [e * tip[0], tip[1], tip[2]], [0, y + .06, -.16 + z], .013, 4, { r: .9 }); ell(own, [e * tip[0], tip[1], tip[2]], .045, ENAMEL, 7, 5); });
        // the bolt: shaft, feathers and a hot tip
        rod('#ffe7ba', [0, y + .075, -.2 + z], [0, y + .075, .62 + z], .024, 5, WOOD); spike('#ffc14a', [0, y + .075, .56 + z], [0, y + .075, .86 + z], .062, GLOW, 5); both((e) => box(own, e * .012, y + .06, -.22 + z, e * .075, y + .09, -.06 + z, .008, ENAMEL));
      };
      return { hy, head() {
        lathe(C.iron, [[.2, -.12], [.22, -.06], [.2, 0], [.1, .02], [0, .02]], 12, DARK); beam_(C.oak2, [[0, .02, -.48], [0, .06, -.1], [0, .06, .5]], .17, .15); box(C.iron, -.1, -.01, .33, .1, .15, .43, .02, DARK);
        rod(C.iron2, [-.17, .06, -.38], [.17, .06, -.38], .03, 6, DARK); both((e) => around(4, (a) => rod(C.rope, [e * .17, .06, -.38], [e * .17, .06 + sin(a) * .13, -.38 + cos(a) * .13], .018, 4, WOOD)));
        bow(.14, 1, 0); if (lv > 2) { box(C.oak2, -.06, .14, .22, .06, .4, .36, .02, WOOD); bow(.38, .82, -.02); }
      } };
    },
    // a fat bronze mortar in a drum of masonry
    cannon(lv, own) {
      const hy = 1.18, s = [1, 1.09, 1.2][lv - 1], r = rand(9), n = K.low ? 8 : 12;
      lathe('#8d8781', [[.68, .44], [.68, 1.06]], n * 2, STONE); for (let c = 0; c < 2; c++) around(n, (a) => stand(sin(a) * .66, .45 + c * .33, cos(a) * .66, a, 1, () => { const w = .66 * PI / n * .92; box(['#a59d95', '#8f8983', '#b4aca2'][floor(r() * 3)], -w, 0, -.05, w, .31, .1 + r() * .02, .04, STONE); }), c * PI / n);
      lathe('#ef6a4c', [[.76, .72], [.8, .735], [.81, .785], [.8, .835], [.76, .85]], 28, ENAMEL);
      lathe(C.iron, [[.76, 1.05], [.8, 1.07], [.8, 1.13], [.76, 1.16, 1], [.5, 1.16, 1], [.46, 1.08], [0, 1.06]], 26, DARK); rivets('#8b91a3', .78, 1.165, 10, .034);
      if (lv > 1) { hoop(C.iron, .79, .035, .56, 26, DARK, .06); rivets('#8b91a3', .825, .56, 12, .03); } if (lv > 2) { goldRing(.8, 1.12, 0); around(8, (a) => spike(C.gold, [sin(a) * .8, 1.12, cos(a) * .8], [sin(a) * .84, 1.32, cos(a) * .84], .05, METAL, 4)); }
      return { hy, head() {
        const br = lv > 2 ? '#8a5a26' : '#5b5048', b2 = lv > 2 ? C.gold : '#c98a4a', q = lerp(1, s, 1);
        both((e) => { add(C.oak2, (g) => slab(g, [[-.34, -.1], [.36, -.1], [.3, .14], [.1, .3], [-.12, .28], [-.34, .08]].map(([z, y]) => [z * e * -1, y]).sort(() => 0), { o: [e * .36 - .05, 0, 0], u: [0, 0, -e], v: [0, 1, 0] }, .1 * -1 * -1, .015, 0), WOOD); ell(b2, [e * .4 * q, .13, .0], [.07, .09, .09], METAL, 10, 7); });
        // the barrel, turned upright and then leant back
        tilt({ y: .12, z: -.02, rx: PI / 2 - .47 }, () => {
          lathe(br, [[0, -.5 * q], [.08 * q, -.5 * q], [.1 * q, -.43 * q], [.06 * q, -.38 * q], [.2 * q, -.35 * q], [.32 * q, -.22 * q], [.35 * q, -.02], [.33 * q, .12 * q], [.27 * q, .4 * q], [.25 * q, .66 * q], [.27 * q, .72 * q], [.35 * q, .8 * q], [.37 * q, .87 * q], [.34 * q, .93 * q, 1], [.24 * q, .92 * q]], 20, { r: .32, m: .8, k: 0 });
          lathe('#1d1712', [[.2 * q, .55 * q], [.24 * q, .925 * q]].reverse(), 16, { r: .9, k: 0 }); lathe('#ff7a35', [[.2 * q, .62 * q], [.1 * q, .58 * q], [0, .57 * q]], 12, { gl: 1 });
          for (const [R, y] of [[.355, -.05], [.32, .2], [.275, .5]]) hoop(b2, R * q, .03, y * q, 20, METAL, .045); lathe('#ef6a4c', [[.36 * q, .8 * q], [.385 * q, .84 * q], [.375 * q, .89 * q], [.35 * q, .9 * q]], 20, ENAMEL);
          rod('#f2e0b8', [0, -.3 * q, -.26 * q], [.05, -.34 * q, -.42 * q], .018, 5, WOOD); ell('#ffb347', [.05, -.35 * q, -.45 * q], .045, GLOW, 6, 5);
        });
      } };
    },
    // a big blue bell swinging in a frame of ice
    frost(lv, own) {
      const hy = 1.72, r = rand(12);
      lathe(C.snow, [[.75, .43], [.72, .49], [.55, .53], [.3, .51], [0, .53]], 18, { r: .9, k: .1 }); around(9, (a) => ell(C.snow, [sin(a) * .66, .45, cos(a) * .66], [.14 + r() * .06, .07 + r() * .03, .14], { r: .9, k: .1 }, 8, 5));
      both((e) => { pipe('#cfe6f7', [[e * .6, .42, 0], [e * .66, .9, 0], [e * .64, 1.5, 0], [e * .46, 2, 0]], (t) => lerp(.12, .075, t), 8, 4, { r: .35, top: '#8fc7ef', ya: .5, yb: 2 }); hoop('#6ea8dc', .1, .03, 0, 12, ENAMEL); parts[parts.length - 1].g.move(0, { x: e * .65, y: 1.14 }); });
      pipe('#a8d4f3', [[-.62, 1.86, 0], [-.4, 2.06, 0], [0, 2.14, 0], [.4, 2.06, 0], [.62, 1.86, 0]], .085, 8, 3, { r: .35 }); lathe('#6ea8dc', [[.13, 2.1], [.15, 2.18], [.1, 2.26], [.06, 2.27]], 10, ENAMEL);
      spike('#c9f3ff', [0, 2.2, 0], [0, 2.62 + lv * .06, 0], .13 + lv * .015, GLOW); both((e) => spike('#a5e3ff', [e * .54, 1.98, 0], [e * .66, 2.28, 0], .06, { r: .15 }));
      const n = lv + 3; around(n, (a, i) => { const R = .6, x = sin(a) * R, z = cos(a) * R, h = .42 + (i % 2) * .16 + lv * .05; spike(i % 2 ? '#8ed4ff' : '#b9eaff', [x * .9, .42, z * .9], [x * 1.22, .42 + h, z * 1.22], .1, { r: .12, k: .2 }); if (i % 2 === 0) spike('#d5f4ff', [x * .8 + .08, .42, z * .8], [x * .9 + .16, .7, z * .9], .06, { r: .12, k: .2 }); }, .4);
      if (lv > 1) around(2, (a) => stand(sin(a) * .66, 1.5, 0, 0, 1, () => { box(own, -.1, -.42, .1, .1, 0, .13, .01, { r: .8 }); add(own, (g) => slab(g, [[-.1, 0], [.1, 0], [0, -.12]].reverse(), { o: [0, -.42, .13], u: [1, 0, 0], v: [0, 1, 0] }, -.03, 0, 0), { r: .8 }); }), PI / 2); if (lv > 2) { both((e) => ell(C.gold, [e * .65, 1.14, 0], [.15, .06, .15], METAL, 12, 6)); lathe(C.gold, [[.16, 2.09], [.18, 2.13], [.16, 2.17]], 12, METAL); }
      return { hy, swing: 1, head() {
        const p = [[.05, .34], [.13, .33], [.2, .26], [.25, .12], [.29, -.1], [.36, -.28], [.47, -.4], [.5, -.46], [.47, -.5, 1], [.41, -.46], [.3, -.3], [.2, 0]].reverse();
        lathe('#4f9fe0', p, 22, { r: .25, m: .5, k: 0 }); hoop(lv > 2 ? C.gold : '#d9f1ff', .34, .025, -.22, 22, lv > 2 ? METAL : ENAMEL, .035); hoop(lv > 2 ? C.gold : '#9bd3f7', .485, .03, -.45, 24, lv > 2 ? METAL : ENAMEL, .035); hoop('#d9f1ff', .245, .018, .14, 18, ENAMEL, .022);
        if (!K.low) around(6, (a) => stand(sin(a) * .29, -.05, cos(a) * .29, a, 1, () => { lump('#e6fbff', [0, 0, .01], [.045, .06, .03], 4, { gl: .7 }, 0); }));
        rod(C.iron, [0, .1, 0], [0, -.5, 0], .025, 5, DARK); ell(C.iron, [0, -.54, 0], .095, DARK, 10, 7); pipe(C.iron, [[-.06, .32, 0], [-.05, .42, 0], [.05, .42, 0], [.06, .32, 0]], .025, 6, 3, DARK);
      } };
    },
    // a copper coil round a stack of white china, with a ball of lightning on top
    spark(lv, own) {
      const hy = 1.95, m = lv > 2 ? C.gold : '#d9854a';
      lathe('#5b4a78', [[.52, .44], [.5, .54], [.42, .58, 1], [.4, .66], [0, .66]], 18, ENAMEL); around(3, (a) => { pipe('#6b5890', [[sin(a) * .6, .44, cos(a) * .6], [sin(a) * .52, .72, cos(a) * .52], [sin(a) * .26, .8, cos(a) * .26]], .055, 7, 3, ENAMEL); ell(m, [sin(a) * .6, .47, cos(a) * .6], .085, METAL, 8, 6); }, PI / 6);
      const c = [[.2, .62]]; for (let i = 0; i < 6; i++) { const y = .68 + i * .165; c.push([.18, y], [.25, y + .05], [.25, y + .09], [.18, y + .14]); } c.push([.14, 1.7]); lathe('#f3ead9', c, 14, { r: .22 });
      const T = 3 + lv, h = []; for (let i = 0; i <= T * 10; i++) { const t = i / (T * 10), a = t * T * TAU, R = lerp(.44, .3, t); h.push([sin(a) * R, lerp(.68, 1.62, t), cos(a) * R]); } add(m, (g) => tube(g, K.low ? h.filter((_, i) => i % 2 === 0) : h, .058, 7), METAL);
      around(3, (a) => rod('#6b5890', [sin(a) * .37, .62, cos(a) * .37], [sin(a) * .3, 1.68, cos(a) * .3], .03, 5, ENAMEL)); lathe(m, [[.2, 1.64], [.34, 1.66], [.36, 1.7], [.2, 1.76], [.09, 1.8]], 18, METAL);
      if (lv > 1) around(3, (a) => { const x = sin(a) * .56, z = cos(a) * .56; rod(m, [x, .5, z], [x * 1.05, .98, z * 1.05], .03, 6, METAL); ell('#e9c9ff', [x * 1.05, 1.06, z * 1.05], .1, GLOW, 10, 7); }, PI / 6 + PI / 3); if (lv > 2) goldRing(.44, .6, 0);
      return { hy, spin: 1.6, head() {
        ell('#edd2ff', [0, .02, 0], .27 + lv * .035, GLOW, 16, 11); hoop(m, .43, .055, -.08, 26, METAL, .06); around(3, (a) => { pipe(m, [[sin(a) * .42, -.08, cos(a) * .42], [sin(a) * .5, .12, cos(a) * .5], [sin(a) * .4, .34, cos(a) * .4]], (t) => lerp(.045, .015, t), 6, 3, METAL); rod(m, [0, -.2, 0], [sin(a) * .42, -.08, cos(a) * .42], .03, 5, METAL); });
        if (lv > 2) { hoop('#b48bff', .36, .022, .2, 22, GLOW); }
      } };
    },
    // a slim green tower with a rack of crystal spears on top, for the sky
    lance(lv, own) {
      const hy = 1.72, G = '#2fb57a', G2 = '#1f7f59';
      lathe('#93a394', [[.52, .44], [.5, .56], [.4, .6, 1], [.36, .7], [.27, 1.34], [.3, 1.44, 1], [.42, 1.5]], 8, STONE); around(8, (a) => rod(lv > 1 ? '#dfeadb' : '#b9c7b6', [sin(a) * .385, .66, cos(a) * .385], [sin(a) * .28, 1.4, cos(a) * .28], .032, 5, STONE), PI / 8);
      around(4, (a) => stand(0, 0, 0, a, 1, () => plate(G, [[-.09, .72], [.09, .72], [.07, 1.3], [-.07, 1.3]], .03, 0, 0, .3, ENAMEL)));
      lathe(G, [[.4, 1.47], [.52, 1.5], [.55, 1.55], [.54, 1.6], [.48, 1.63, 1], [0, 1.64]], 16, ENAMEL); if (lv > 2) goldRing(.53, 1.6, 6);
      if (lv > 1) around(4, (a) => stand(0, 0, 0, a, 1, () => add(G2, (g) => slab(g, [[.3, .5], [.62, .46], [.5, .8], [.34, 1.12]], { o: [0, 0, -.035], u: [1, 0, 0], v: [0, 1, 0] }, .07, .015, .015), ENAMEL)), PI / 4);
      return { hy, head() {
        lathe(C.iron, [[.26, -.1], [.28, -.03], [.22, .02], [0, .03]], 14, DARK); const n = lv, w = .12 + n * .11; both((e) => add('#4d6b5c', (g) => slab(g, [[-.24, -.04], [.26, -.04], [.3, .3], [.12, .42], [-.16, .26]].map(([z, y]) => [-e * z, y]).sort(() => 0), { o: [e * w, 0, 0], u: [0, 0, -e], v: [0, 1, 0] }, .07, .012, 0), ENAMEL)); rod(C.iron, [-w - .06, .14, 0], [w + .06, .14, 0], .06, 8, DARK); both((e) => ell(lv > 2 ? C.gold : G, [e * (w + .1), .14, 0], .09, lv > 2 ? METAL : ENAMEL, 10, 7));
        tilt({ y: .14, rx: .67 }, () => { for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * .23; lathe('#f4efdc', [[.05, -.42], [.052, .4], [.045, .86]], 8, { r: .5 }, x, 0, 0); for (const y of [-.1, .22, .54]) hoop(lv > 2 ? C.gold : G, .055, .014, y, 9, METAL), parts[parts.length - 1].g.move(0, { x }); spike('#7dffd0', [x, .8, 0], [x, 1.32, 0], .105, GLOW, 6); around(3, (a) => stand(x, -.4, 0, a, 1, () => add(G, (g) => slab(g, [[.03, -.08], [.17, -.14], [.15, .06], [.03, .2]], { o: [0, 0, -.012], u: [1, 0, 0], v: [0, 1, 0] }, .024, 0, 0), ENAMEL))); } box(C.iron, -w, -.06, -.09, w, .06, -.04, .015, DARK); });
      } };
    },
    // a brass sun with a burning glass in the middle, on a tall column
    lens(lv, own) {
      const hy = 2.45, s = [1, 1.13, 1.27][lv - 1], b = lv > 2 ? C.gold : '#d5a243', st = '#e2cfa4';
      lathe(st, [[.5, .44], [.5, .54, 1], [.42, .58], [.36, .66, 1], [.3, .7], [.235, 1.72], [.26, 1.78, 1], [.34, 1.84], [.38, 1.92, 1], [.38, 1.97, 1], [0, 1.98]], 18, STONE); around(9, (a) => rod('#c8b384', [sin(a) * .3, .74, cos(a) * .3], [sin(a) * .245, 1.7, cos(a) * .245], .026, 5, STONE));
      hoop(b, .34, .035, .68, 20, METAL); hoop(b, .275, .035, 1.24, 20, METAL); hoop(b, .385, .035, 1.95, 22, METAL); if (lv > 1) around(4, (a) => { pipe(b, [[sin(a) * .56, .45, cos(a) * .56], [sin(a) * .6, .8, cos(a) * .6], [sin(a) * .36, 1.02, cos(a) * .36], [sin(a) * .26, 1.24, cos(a) * .26]], .035, 6, 4, METAL); ell('#fff0a8', [sin(a) * .58, .56, cos(a) * .58], .06, GLOW, 8, 6); }, PI / 4); if (lv > 2) around(8, (a) => ell(C.gold, [sin(a) * .39, 2, cos(a) * .39], .05, METAL, 7, 5));
      return { hy, head() {
        lathe(b, [[.16, -.46], [.18, -.4], [.12, -.34], [.07, -.32]], 12, METAL); both((e) => { pipe(b, [[0, -.36, 0], [e * .34 * s, -.36, 0], [e * .58 * s, -.16, 0], [e * .6 * s, .02, 0]], .045, 7, 3, METAL); ell(b, [e * .6 * s, .02, 0], .08, METAL, 9, 6); });
        tilt({ rx: PI / 2 }, () => {
          hoop(b, .48 * s, .07, 0, 30, METAL, .085); hoop('#8a6424', .4 * s, .02, 0, 26, DARK, .05);
          ell('#fff3a6', [0, 0, 0], [.39 * s, .075, .39 * s], GLOW, 22, 8); ell('#ffffff', [0, 0, 0], [.17 * s, .092, .17 * s], GLOW, 14, 6);
          const n = lv > 2 ? 16 : 12; around(n, (a, i) => { const R = .53 * s, l = (i % 2 ? .15 : .24) * s; stand(0, 0, 0, a, 1, () => add(i % 2 ? '#ffd76a' : b, (g) => slab(g, [[-.075 * s, R], [.075 * s, R], [0, R + l]], { o: [0, .03, 0], u: [1, 0, 0], v: [0, 0, 1] }, .05, .012, 0), METAL)); });
        });
      } };
    }
  };
  const beam_ = (hex, path, w, d) => add(hex, (g) => beam(g, path, w, d, .025), WOOD);

  const made = new Map();
  K.tower = (k, lv, owner, extra) => {
    S.hi = !K.low; const key = [k, lv, owner, extra ? extra.key : '', K.low ? 1 : 0].join(); let t = made.get(key); if (t) return t;
    let D; const base = collect(() => { plinth(owner, lv); D = TOWERS[k](lv, owner); }); if (extra) { const L = []; extra(L); for (const g of L) base.push({ geo: g }); }
    t = { base: bake(base), head: bake(collect(D.head), { y0: -9 }), hy: D.hy, spin: D.spin || 0, swing: D.swing || 0, key }; made.set(key, t); return t;
  };

  // ================================================================ the Gloom
  const EYE = '#fff4c8';
  // a pair of glowing eyes at (±x, y, z), r big, leaning in by a; pupil: a dark dot, for the soft ones
  const eyes = (x, y, z, r, hex, o) => both((e) => { o = o || {}; const an = o.an; ell(hex || EYE, [e * x, y, z], [r, r * (o.tall || 1.15), r * .6], { gl: 1, an }, 10, 7); if (o.pupil) ell(o.pupil, [e * x * .92, y - r * .04, z + r * .42], [r * .5, r * .62, r * .32], { r: .2, k: 0, an }, 8, 6); if (o.brow) stand(e * x, y + r * .95, z + r * .15, 0, 1, () => { box(o.brow, -r * 1.05, -r * .24, -r * .3, r * 1.05, r * .24, r * .4, r * .12, { k: 0 }); parts[parts.length - 1].g.move(0, { rz: e * (o.lean || .35) }); }); });
  // a foot that steps: s side, when in the walk
  const foot = (hex, x, y, z, r, when, how, o) => ell(hex, [x, r * .62, z + r * .3], [r, r * .62, r * 1.3], Object.assign({ an: [1, when, how || .55, x, y, z], k: .2 }, o || {}), 10, 6);
  const GLOOM = {
    // a round little shade with horns, stubby arms and a wisp for a tail
    grub() {
      ell('#5b2fc9', [0, .56, 0], [.5, .47, .48], { r: .5, top: '#8458f0', ya: .3, yb: 1.05 }, 20, 13, (p, u) => { if (u[1] < 0) { p[0] *= 1 + u[1] * -.08; } });
      ell('#a88cf5', [0, .42, .2], [.33, .3, .3], { r: .6 }, 14, 9); both((e) => { pipe('#4b2499', [[e * .2, .9, -.02], [e * .3, 1.08, -.04], [e * .24, 1.24, -.02]], (t) => lerp(.095, .02, t), 7, 3, { r: .35, k: 0 }); ell('#6f42e0', [e * .5, .5, .1], [.12, .17, .13], { r: .5, an: [1, e > 0 ? 0 : PI, .5, e * .46, .62, .08] }, 9, 7); foot('#4b2499', e * .2, .3, .04, .17, e > 0 ? PI : 0, .6); });
      pipe('#7c4fe8', [[0, .5, -.4], [0, .62, -.62], [.05, .84, -.7], [0, .98, -.62]], (t) => lerp(.17, .02, t), 8, 3, { r: .5, k: 0, top: '#b592ff', ya: .6, yb: 1 }); eyes(.17, .7, .4, .105, EYE, { pupil: '#2a1160', brow: '#4b2499', lean: .3 }); add('#2a1160', (g) => tube(g, curve([[-.11, .49, .465], [0, .455, .49], [.11, .49, .465]], 3), .02, 5), { k: 0 });
    },
    // six quick legs, a striped back and a hot sting
    skit() {
      ell('#e0601a', [0, .42, -.08], [.36, .25, .5], { r: .3, top: '#ff9440', ya: .35, yb: .68 }, 18, 11); for (const z of [-.3, -.08, .14]) add('#7a3412', (g) => { const p = []; for (let i = 0; i <= 8; i++) { const a = lerp(-1.25, 1.25, i / 8), k = Math.sqrt(max(.05, 1 - pow((z + .08) / .5, 2))); p.push([sin(a) * .37 * k, .42 + cos(a) * .26 * k, z]); } tube(g, p, .028, 5); }, { r: .4, k: 0 });
      ell('#d9601c', [0, .4, .44], [.24, .2, .2], { r: .35 }, 14, 9); both((e) => { for (let i = 0; i < 3; i++) { const z = .24 - i * .26, w = (i % 2 ? PI : 0) + (e > 0 ? PI : 0); pipe('#5a2a10', [[e * .24, .38, z], [e * .5, .52, z + (.08 - i * .08)], [e * .68, .03, z + (.16 - i * .16)]], (t) => lerp(.05, .022, t), 6, 3, { r: .5, k: 0, an: [1, w, .42, e * .24, .38, z] }); } pipe('#5a2a10', [[e * .08, .54, .54], [e * .16, .76, .68], [e * .26, .82, .84]], .017, 5, 3, { k: 0 }); ell('#ffd27a', [e * .26, .83, .85], .04, GLOW, 6, 5); pipe('#7a3412', [[e * .12, .32, .58], [e * .2, .28, .74], [e * .07, .26, .84]], (t) => lerp(.05, .015, t), 6, 3, { k: 0 }); });
      pipe('#c4561a', [[0, .46, -.54], [0, .7, -.74], [0, .98, -.66]], (t) => lerp(.1, .05, t), 7, 3, { r: .4, k: 0 }); spike('#ffe08a', [0, .94, -.68], [0, 1.16, -.46], .07, GLOW, 5); eyes(.11, .47, .59, .075, '#fff2a8', { pupil: '#4a1c06' });
    },
    // an old tortoise of a thing under a plated dome
    shell() {
      const sh = '#4a5674', pl = '#7587ad'; ell(sh, [0, .3, -.04], [.76, .66, .84], { r: .45, k: .3 }, 22, 13, (p, u) => { if (p[1] < .26) p[1] = .26 - (.26 - p[1]) * .12; });
      hoop('#4c5670', .77, .07, .27, 26, { r: .5 }, .08); parts[parts.length - 1].g.move(0, { sz: 1.1, z: -.04 });
      const hexa = (r) => { const o = []; for (let i = 0; i < 6; i++) o.push([cos(i / 6 * TAU) * r, sin(i / 6 * TAU) * r]); return o; }, stud = (a, el, r) => { const y = .3 + sin(el) * .66, k = cos(el), x = sin(a) * k * .76, z = cos(a) * k * .84 - .04; add(pl, (g) => { slab(g, hexa(r), { o: [0, 0, -.05], u: [1, 0, 0], v: [0, 1, 0] }, .12, .035, 0); g.move(0, { rx: -el, order: 'YXZ', ry: a, x, y, z }); }, { r: .32, m: .35, k: .1 }); };
      stud(0, PI / 2 - .01, .24); around(6, (a) => stud(a, .92, .215), PI / 6); around(9, (a) => stud(a, .33, .175));
      ell('#5b6684', [0, .42, .84], [.24, .22, .26], { r: .6 }, 14, 9); spike('#dfe6f5', [0, .56, .98], [0, .82, 1.16], .07, { r: .3, k: 0 }, 5); eyes(.12, .5, 1.02, .075, '#ffc54a', { brow: '#3e475e', lean: .4 }); both((e) => { for (const z of [.42, -.46]) ell('#4c5670', [e * .54, .16, z], [.17, .22, .2], { r: .7, an: [1, (z > 0 ? 0 : PI) + (e > 0 ? PI : 0), .4, e * .54, .34, z] }, 9, 6); }); ell('#4c5670', [0, .22, -.92], [.07, .07, .16], { r: .7 }, 7, 5);
    },
    // a furry moth with an eye painted on each wing
    moth() {
      const fur = '#a8388f'; ell(fur, [0, 0, -.02], [.26, .25, .3], { r: .95, k: 0, top: '#e46bd8', ya: -.1, yb: .28 }, 14, 9); for (let i = 0; i < 4; i++) ell(i % 2 ? '#8a2f7c' : '#d86ac6', [0, -.03 - i * .015, -.3 - i * .16], [.21 - i * .035, .2 - i * .035, .13], { r: .9, k: 0 }, 12, 7);
      ell('#8a2f7c', [0, .06, .32], [.2, .19, .18], { r: .9, k: 0 }, 12, 8); around(9, (a) => ell('#ffc9f2', [sin(a) * .2, .02 + cos(a) * .19, .18], [.09, .09, .07], { r: 1, k: 0 }, 6, 4));
      both((e) => { pipe('#5a1f55', [[e * .08, .2, .4], [e * .16, .42, .56], [e * .3, .54, .72]], .018, 5, 3, { k: 0 }); for (let i = 1; i < 5; i++) { const t = i / 5; rod('#c06ab2', [e * lerp(.08, .3, t), lerp(.2, .54, t) + .03, lerp(.4, .72, t)], [e * (lerp(.08, .3, t) + .09), lerp(.2, .54, t) + .05, lerp(.4, .72, t) + .05], .012, 4, { k: 0 }); } });
      eyes(.1, .11, .45, .075, '#ffe08a', { pupil: '#3d1640' });
      const wing = (out, hex, y, o) => both((e) => add(hex, (g) => { const q = out.map(([x, z]) => [e * x, -z]); if (e < 0) q.reverse(); slab(g, q, { o: [0, y, 0], u: [1, 0, 0], v: [0, 0, -1] }, .022, 0, 0); g.soft(0, .5); }, Object.assign({ an: [2, e > 0 ? 0 : PI, .72, e * .14, .06, 0], k: 0 }, o || {})));
      const sc = (P, n) => { const o = curve(P.map((p) => [p[0], 0, p[1]]), n, true).map((p) => [p[0], p[2]]); return o; }, A = sc([[.12, .1], [.5, .5], [1.02, .62], [1.3, .36], [1.16, .06], [.86, -.04], [.4, -.06]], 4), B = sc([[.12, -.02], [.5, -.02], [.92, -.12], [1.0, -.44], [.76, -.62], [.42, -.5]], 4), inn = (P, c, k) => P.map(([x, z]) => [c[0] + (x - c[0]) * k, c[1] + (z - c[1]) * k]);
      wing(A, '#8f2f86', .06, { r: .7 }); wing(inn(A, [.72, .26], .82), '#ee7fdf', .075, { r: .7 }); wing(B, '#8f2f86', .03, { r: .7 }); wing(inn(B, [.62, -.28], .8), '#fba6ec', .045, { r: .7 }); const dot = (c, r) => [...Array(12)].map((_, i) => [c[0] + sin(i / 12 * TAU) * r, c[1] - cos(i / 12 * TAU) * r]); for (const [c, r, y] of [[[.88, .3], .16, .1], [[.68, -.34], .12, .07]]) { wing(dot(c, r), '#5a1f55', y); wing(dot(c, r * .68), '#ffe08a', y + .012, { gl: .8 }); wing(dot(c, r * .3), '#5a1f55', y + .024); }
    },
    // clear green jelly: you can see the three it splits into
    blob() {
      ell('#1d8a42', [0, .62, 0], [.72, .62, .7], { r: .12, top: '#38bd64', ya: .1, yb: 1.25, an: [4, 0, .045, 0, 0, 0], k: .25 }, 24, 15, (p, u) => { if (p[1] < .1) { p[1] = .1 - (.1 - p[1]) * .35; const k = 1 + (.1 - p[1]) * .7; p[0] *= k; p[2] *= k; } });
      for (const [x, y, z, r] of [[-.31, .56, .55, .2], [.33, .5, .56, .18], [.03, .95, .54, .18]]) { ell('#a8f5bd', [x, y, z], [r, r, r * .62], { r: .2, k: 0, an: [4, 0, .045, 0, 0, 0] }, 11, 8); both((e) => ell('#10331c', [x + e * r * .36, y + r * .08, z + r * .55], [r * .17, r * .24, r * .12], { r: .2, k: 0, an: [4, 0, .045, 0, 0, 0] }, 7, 5)); }
      ell('#eafff0', [-.26, 1.05, .3], [.13, .07, .1], { gl: .7, an: [4, 0, .045, 0, 0, 0] }, 9, 6); ell('#eafff0', [-.42, .88, .28], [.05, .05, .04], { gl: .7, an: [4, 0, .045, 0, 0, 0] }, 7, 5);
    },
    mini() {
      ell('#2fae5a', [0, .33, 0], [.36, .33, .35], { r: .14, top: '#5fd585', ya: .05, yb: .66, an: [4, 0, .03, 0, 0, 0], k: .2 }, 16, 10, (p) => { if (p[1] < .06) p[1] = .06 - (.06 - p[1]) * .4; }); eyes(.12, .4, .29, .085, '#eafff0', { pupil: '#14401f' }); ell('#f2fff5', [-.14, .56, .14], [.06, .035, .05], { gl: .7 }, 7, 5);
    },
    // a hooded keeper with a ring of light over it, carrying a flask
    mend() {
      lathe('#0d6b62', [[.44, .02], [.46, .06], [.38, .3], [.3, .62], [.26, .84], [.18, .98]], 14, { r: .75, top: '#1fae9d', ya: .1, yb: 1, an: [4, 0, .03, 0, 0, 0] }); add('#7ff0de', (g) => turn(g, [[.455, .03], [.475, .07], [.455, .12], [.43, .12]], 14), { r: .6 });
      ell('#1fae9d', [0, 1.1, -.03], [.31, .32, .32], { r: .75, k: 0 }, 16, 10, (p, u) => { if (u[1] > .55) p[2] -= (u[1] - .55) * .3; }); ell('#0a2f2c', [0, 1.07, .14], [.215, .23, .17], { r: .9, k: 0 }, 13, 9); eyes(.085, 1.1, .285, .055, '#c6fff4', { tall: 1.4 });
      both((e) => { pipe('#1fa595', [[e * .26, .8, .02], [e * .36, .62, .2], [e * .14, .56, .38]], (t) => lerp(.1, .085, t), 8, 3, { r: .75, k: 0 }); ell('#7ff0de', [e * .1, .56, .42], .07, { r: .6, k: 0 }, 8, 6); }); lathe('#d8fff6', [[.05, .5], [.12, .55], [.13, .64], [.06, .72], [.05, .8], [.065, .82]], 10, { r: .1, k: 0 }, 0, 0, .46); ell('#8dffe6', [0, .61, .46], [.1, .09, .1], GLOW, 9, 6);
      hoop('#b5fff2', .34, .035, 1.62, 26, { gl: 1, an: [3, 0, .05, 0, 0, 0] }); around(4, (a) => ell('#b5fff2', [sin(a) * .34, 1.62, cos(a) * .34], .06, { gl: 1, an: [3, 0, .05, 0, 0, 0] }, 7, 5));
    },
    // the warden: a hill of shade in chains and iron, wearing a crown of burning horns
    boss() {
      const a = '#3d1c86', d = '#241052', ir = '#6f7694'; ell(a, [0, 1.25, -.08], [1.16, 1.02, 1.0], { r: .55, top: '#6236bf', ya: .7, yb: 2.3 }, 26, 16, (p, u) => { if (u[1] > .1) p[2] += u[1] * .16; }); ell('#5a31b0', [0, .92, .52], [.72, .62, .55], { r: .6 }, 18, 11);
      ell(a, [0, 1.92, .42], [.62, .52, .52], { r: .55, k: 0, top: '#6a3cc8', ya: 1.7, yb: 2.4 }, 18, 11); eyes(.25, 1.98, .86, .13, '#ff5d6a', { tall: .85, brow: d, lean: .42 }); add(d, (g) => { slab(g, S.roundRect(-.32, -.12, .32, .1, .09), { o: [0, 1.62, .8], u: [1, 0, 0], v: [0, 1, 0] }, .1, .02, 0); }, { k: 0 }); for (let i = -2; i <= 2; i++) spike('#fff0d8', [i * .115, 1.72, .9], [i * .115, 1.57, .94], .045, { r: .3, k: 0 }, 4); both((e) => spike('#fff0d8', [e * .3, 1.5, .84], [e * .36, 1.84, .98], .07, { r: .3, k: 0 }, 5));
      // arms and fists that swing, feet that stamp
      both((e) => { const w = e > 0 ? 0 : PI, an = [1, w, .3, e * 1.02, 1.6, .02]; ell(ir, [e * 1.02, 1.72, .02], [.44, .36, .46], { r: .3, m: .6, k: 0 }, 16, 10); for (const [z, y] of [[-.22, 2.02], [.06, 2.1], [.3, 2.0]]) spike('#c9d0e6', [e * 1.06, y - .1, z], [e * 1.2, y + .22, z * 1.2], .08, { r: .3, m: .4, k: 0 }, 5); pipe(a, [[e * 1.1, 1.6, .02], [e * 1.36, 1.14, .12], [e * 1.24, .66, .42]], (t) => lerp(.27, .24, t), 10, 4, { r: .6, k: 0, an }); hoop(ir, .3, .06, 0, 14, { r: .3, m: .6, k: 0, an }, .1); parts[parts.length - 1].g.move(0, { rx: .55, x: e * 1.28, y: .82, z: .34 }); ell('#5a31b0', [e * 1.22, .5, .5], [.33, .29, .34], { r: .6, k: 0, an }, 14, 9); for (let i = 0; i < 3; i++) ell(a, [e * (1.08 + i * .14), .42, .78], [.085, .13, .1], { r: .6, k: 0, an }, 7, 5); foot(d, e * .52, .7, .06, .38, e > 0 ? PI : 0, .32); });
      // the crown
      hoop('#f5b93a', .5, .07, 2.34, 24, METAL, .1); parts[parts.length - 1].g.move(0, { z: .34 }); around(7, (q, i) => { const x = sin(q) * .5, z = .34 + cos(q) * .5, h = i === 0 ? .62 : .42; pipe(d, [[x, 2.38, z], [x * 1.25, 2.38 + h * .55, z + (z - .34) * .2], [x * 1.12, 2.38 + h, z]], (t) => lerp(.095, .03, t), 6, 3, { r: .35, k: 0 }); ell('#ffb347', [x * 1.12, 2.4 + h, z], [.07, .11, .07], GLOW, 7, 6); });
      // chains across the belly, and a lock
      for (const s of [-1, 1]) { const n = K.low ? 7 : 12; for (let i = 0; i <= n; i++) { const t = i / n, x = lerp(-.86, .86, t) * s, y = lerp(1.42, .7, t), z = -.02 + Math.sqrt(max(0, 1 - pow(x / 1.2, 2))) * 1.0 + .1 * sin(t * PI); ell(i % 2 ? '#9aa2bf' : ir, [x, y, z], i % 2 ? [.09, .06, .05] : [.06, .085, .06], { r: .3, m: .6, k: 0 }, 7, 5); } } box(C.gold, -.17, .92, 1.04, .17, 1.22, 1.2, .04, METAL); hoop(C.gold, .1, .03, 0, 12, METAL); parts[parts.length - 1].g.move(0, { rx: PI / 2, y: 1.26, z: 1.12 }); ell('#ff5d6a', [0, 1.07, 1.21], .05, GLOW, 7, 5);
    }
  };
  K.gloom = (k) => { S.hi = !K.low; return bake(collect(GLOOM[k]), { move: 1, y0: k === 'moth' ? -9 : 0 }); };

  // ================================================================ what the towers fire
  K.shot = (kind) => {
    S.hi = !K.low; return bake(collect(() => {
      if (kind === 'shell') { ell('#474c5c', [0, 0, 0], .24, { r: .3, m: .5, k: 0 }, 12, 8); hoop('#6d7388', .235, .025, 0, 14, METAL, .035); rod('#f2e0b8', [0, .2, 0], [.04, .32, 0], .025, 5, { k: 0 }); ell('#ffb347', [.05, .35, 0], .07, GLOW, 7, 5); return; }
      const g = kind === 'lance', L = g ? .5 : .32, c = g ? '#7dffd0' : '#ffc14a'; rod(g ? '#f4efdc' : '#ffe7ba', [0, 0, -L], [0, 0, L * .6], g ? .04 : .03, 5, { k: 0, gl: .35 }); spike(c, [0, 0, L * .5], [0, 0, L * 1.5], g ? .11 : .085, GLOW, 5); both((e) => { box(g ? '#2fb57a' : '#ff8a5a', e * .01, -.008, -L, e * .1, .008, -L * .5, .003, { k: 0, gl: .4 }); });
    }), { y0: -9 });
  };
  return K;
};
