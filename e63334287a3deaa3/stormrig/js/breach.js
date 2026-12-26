/*
 * The sea coming in through the mine's wall (SR.breach): a hole with a broken rim, and the water out of it, white, and thick as an oak.
 * White water cannot be seen through, so neither can this: one skin, a jet and the heap it lands in, pushed about by hand every frame, which makes its
 * outline as ragged as its inside. It is built when the level starts and stays unseen until the rock gives.
 *
 *   b = SR.breach(at, dir)   at: the middle of the hole, on the face of the rock. dir: into the room, level
 *   b.open(long)             the rock gives. long: as if it had given a while ago
 *   b.draw(dt, y)            y: how high the water stands in the room
 *   b.land                   where it comes down
 */
(function () {
  'use strict';
  var T = THREE, M = SR.M, G = SR.G, F = SR.FX, V3 = T.Vector3, UP = new V3(0, 1, 0), N = 40, K = 20, DN = 9, DK = 28, V = 9.5, R0 = 1.3, WIDE = 2.9, c = new V3(), t1 = new V3(), n1 = new V3();
  // Its skin: strands of foam racing along the way the water runs, three sizes of them, the fine ones fastest; and an edge that frays. uRun: how far it has run (m)
  var run = { value: 0 }; function skin() {
    var m = new T.MeshStandardMaterial({ roughness: .5, metalness: 0, transparent: true, forceSinglePass: true }); m.defines = { USE_UV: '' }; m.customProgramCacheKey = function () { return 'sr-gush'; };
    m.onBeforeCompile = function (s) {
      SR.R.light(s); s.uniforms.uRun = run; s.uniforms.tNz = { value: SR.R.noise }; s.uniforms.tLace = { value: SR.Water.picture() };
      s.vertexShader = 'attribute float edge; varying float vEdge;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vEdge = edge;');
      s.fragmentShader = 'uniform float uRun; uniform sampler2D tNz; uniform sampler2D tLace; varying float vEdge; float gW; float gH;\n' + s.fragmentShader.replace('#include <color_fragment>', ['#include <color_fragment>',
        '{ vec2 q = vUv; float w1 = texture2D( tNz, vec2( q.x * 0.125, ( q.y - uRun ) * 0.050 ) ).g, w2 = texture2D( tNz, vec2( q.x * 0.375 + 0.37, ( q.y - uRun * 1.10 ) * 0.125 ) ).g, w3 = texture2D( tNz, vec2( q.x + 0.71, ( q.y - uRun * 1.18 ) * 0.33 ) ).g, w4 = texture2D( tLace, vec2( q.x * 0.25, ( q.y - uRun * 1.05 ) * 0.085 ) ).a;',
        ' float nr = 1.0 - smoothstep( 5.0, 16.0, length( vViewPosition ) ), w5 = texture2D( tLace, vec2( q.x * 0.75 + 0.2, ( q.y - uRun * 1.12 ) * 0.30 ) ).a, w6 = texture2D( tNz, vec2( q.x * 3.0, ( q.y - uRun * 1.24 ) * 0.85 ) ).g;',
        ' float gs = w1 * 0.30 + w2 * 0.30 + w3 * 0.24 + w4 * 0.30; gH = w1 * 0.6 + w2 * 0.4; gW = smoothstep( 0.24, 0.80, gs + nr * ( ( w5 - 0.45 ) * 0.42 + ( w6 - 0.5 ) * 0.40 ) ); diffuseColor.rgb = mix( vec3( 0.30, 0.41, 0.44 ), vec3( 0.93, 0.98, 1.0 ), gW ); }'].join('\n'))
        .replace('#include <normal_fragment_maps>', ['#include <normal_fragment_maps>',
        '{ float e = abs( dot( normal, normalize( vViewPosition ) ) ); diffuseColor.a = smoothstep( 0.02, 0.36, e - 0.34 * ( 1.0 - gW ) ) * smoothstep( 0.0, 0.45, vEdge + ( gW - 0.55 ) * 0.7 ); if ( diffuseColor.a < 0.02 ) discard;',
        ' vec3 dx = dFdx( vViewPosition ), dy = dFdy( vViewPosition ); float h = gH * 0.20; vec3 r1 = cross( dy, normal ), r2 = cross( normal, dx ); float d = dot( dx, r1 ); normal = normalize( abs( d ) * normal - sign( d ) * ( dFdx( h ) * r1 + dFdy( h ) * r2 ) ); }'].join('\n'));
    }; return m;
  }
  function join(l) { var g = new T.BufferGeometry(); ['position', 'normal'].forEach(function (k) { var n = 0, o = 0; l.forEach(function (x) { n += x.attributes[k].array.length; }); var a = new Float32Array(n); l.forEach(function (x) { a.set(x.attributes[k].array, o); o += x.attributes[k].array.length; }); g.setAttribute(k, new T.BufferAttribute(a, 3)); }); return g; }
  // spray thrown off white water: soft, lit, gone in half a second
  function fleck(x, y, z, vx, vy, vz, s) { F.p({ x: x, y: y, z: z, vx: vx, vy: vy, vz: vz, life: M.rnd(.35, .85), s0: .28 * s, s1: M.rnd(.9, 1.5) * s, r: 1.45, g: 1.62, b: 1.70, a: .55, drag: .9, grav: 8, tile: F.TILE.SMOKE + (Math.random() < .5 ? 1 : 0), look: 1, spin: M.rnd(-2, 2), wind: 0 }); }
  SR.breach = function (at, dir) {
    var g = new T.Group(), side = new V3(dir.z, 0, -dir.x), nv = (N + 1) * (K + 1) + (DN + 1) * (DK + 1), pos = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), ix = [], i, j, o = 0, b = { on: false, k: 0, t: 0, heap: 0, land: at.clone().addScaledVector(dir, 7.4).setY(0), group: g };
    for (i = 0; i <= N; i++) for (j = 0; j <= K; j++, o++) if (i < N && j < K) ix.push(o, o + 1, o + K + 1, o + 1, o + K + 2, o + K + 1);
    for (i = 0; i <= DN; i++) for (j = 0; j <= DK; j++, o++) if (i < DN && j < DK) ix.push(o, o + DK + 1, o + 1, o + 1, o + DK + 1, o + DK + 2);
    var geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setAttribute('uv', new T.BufferAttribute(uv, 2)); geo.setAttribute('edge', new T.BufferAttribute(new Float32Array(nv).map(function (v, q) { var h0 = q - (N + 1) * (K + 1); return h0 < 0 ? 1 : 1 - Math.pow(Math.floor(h0 / (DK + 1)) / DN, 2); }), 1)); geo.setIndex(ix); geo.boundingSphere = new T.Sphere(at.clone().addScaledVector(dir, 4).setY(2), 9); geo.computeVertexNormals();
    var jet = new T.Mesh(geo, skin()); jet.receiveShadow = true;
    // the hole: black, and round it what is left of the rock
    var h = new T.CircleGeometry(R0 * 1.7, 20), hp = h.attributes.position, r = M.rng(5); for (i = 1; i < hp.count; i++) { var e = .86 + .3 * M.noise2(hp.getX(i) * 1.7 + 4, hp.getY(i) * 1.7 + 9); hp.setXY(i, hp.getX(i) * e, hp.getY(i) * e); } var hole = new T.Mesh(h, SR.Build.lit(new T.MeshStandardMaterial({ color: SR.col(0x040607), roughness: 1 }))); hole.position.copy(at).addScaledVector(dir, .17); hole.lookAt(c.copy(hole.position).add(dir));
    var st = SR.boulder(), bits = [], m4 = new T.Matrix4(), q = new T.Quaternion(), stone = function (x, y, z, s) { q.setFromEuler(new T.Euler(r() * 6, r() * 6, r() * 6)); bits.push(st.geometry.clone().applyMatrix4(m4.compose(c.set(x, y, z), q, new V3(s, s * (.7 + .4 * r()), s)))); };
    for (i = 0; i < 15; i++) { var a = i / 15 * 6.283 + r() * .3, d = R0 * (1.6 + .35 * r()); stone(at.x + side.x * Math.cos(a) * d * 1.08 + dir.x * .05, at.y + Math.sin(a) * d, at.z + side.z * Math.cos(a) * d * 1.08 + dir.z * .05, .5 + .45 * r()); }
    for (i = 0; i < 11; i++) { var f = .5 + 3.4 * r(), w = (r() - .5) * 6.4; stone(at.x + dir.x * f + side.x * w, .12, at.z + dir.z * f + side.z * w, .3 + .55 * r()); }
    var rim = new T.Mesh(join(bits), st.material); rim.castShadow = rim.receiveShadow = true; g.add(jet, hole, rim); g.visible = false;

    b.fleck = fleck; b.open = function (long) { b.on = g.visible = true; b.k = b.heap = long ? 1 : 0; };
    b.draw = function (dt, y) {
      if (!b.on) return; b.t += dt; b.k = Math.min(1, b.k + dt / .5); if (b.k >= 1) b.heap = M.damp(b.heap, 1, 5, dt); var k = b.k, t = b.t, end = Math.sqrt(2 * (at.y - y + .7) / 9.8), fall = Math.sqrt(2 * (at.y - y) / 9.8), n2 = M.noise2, o = 0, gone = t * V * .85; run.value = gone;
      // the jet. Every ring stands square to the way the water goes there; the lumps in it travel with it
      for (i = 0; i <= N; i++) {
        var u = i / N, tt = Math.min(u, k) * end, s = V * tt, R = R0 * (.86 + .55 * u) * M.smooth(M.sat(k >= 1 ? 1 : (k - u) * 7)); c.copy(at).addScaledVector(dir, s - .9); c.y -= 4.9 * tt * tt; t1.copy(dir).multiplyScalar(V); t1.y = -9.8 * tt; t1.normalize(); n1.crossVectors(t1, side); if (n1.y < 0) n1.negate();
        for (j = 0; j <= K; j++, o++) { var a = j / K * 6.2832, ca = Math.cos(a), sa = Math.sin(a), p = s - gone, d = 1 + (.08 + .22 * u) * (n2(p * .8 + ca * 1.2 + 40, sa * 1.2 + 5) * 2 - 1) + (.05 + .10 * u) * (n2(p * 2.1 + ca * 2.6 + 7, sa * 2.6 + 11) * 2 - 1); ca *= R * d * 1.08; sa *= R * d * .86; pos[o * 3] = c.x + side.x * ca + n1.x * sa; pos[o * 3 + 1] = c.y + n1.y * sa; pos[o * 3 + 2] = c.z + side.z * ca + n1.z * sa; uv[o * 2] = j / K * 8; uv[o * 2 + 1] = s; }
      }
      // the heap it makes where it comes down: thrown up in the middle, running out to all sides, further ahead than behind
      b.land.copy(at).addScaledVector(dir, V * fall - .5).setY(y); var L = b.land, hk = b.heap;
      for (i = 0; i <= DN; i++) for (j = 0; j <= DK; j++, o++) {
        var q1 = i / DN, a1 = j / DK * 6.2832, c1 = Math.cos(a1), s1 = Math.sin(a1), rr = q1 * WIDE * (.35 + .65 * hk) * (.82 + .4 * n2(c1 * 1.6 + 3 + t * .7, s1 * 1.6 + 8)), out = rr * (1 + .45 * c1), l = n2(rr * 1.5 - t * 4.4 + c1 * 1.4 + 30, s1 * 1.4 + 17), l2 = n2(rr * 3.4 - t * 6 + c1 * 3 + 3, s1 * 3 + 29), hh = hk * ((1 - q1 * q1) * (.35 + 1.15 * l) + .35 * (l2 - .5) * (1 - q1)) - .12 * q1;
        pos[o * 3] = L.x + dir.x * c1 * out + side.x * s1 * rr; pos[o * 3 + 1] = y + hh; pos[o * 3 + 2] = L.z + dir.z * c1 * out + side.z * s1 * rr; uv[o * 2] = j / DK * 14; uv[o * 2 + 1] = rr * 2.2;
      }
      geo.attributes.position.needsUpdate = geo.attributes.uv.needsUpdate = true; geo.computeVertexNormals(); if (dt <= 0) return;
      // what flies off it
      for (var z = Math.random() < dt * 60 ? 3 : 1; z--;) if (Math.random() < dt * 60) { var x = Math.random() * k, tx = x * end; var fs = Math.random() < .5 ? 1 : -1, fw = M.rnd(.7, 1.25) * (1 + .5 * x), fu = M.rnd(-.5, 1.15); if (fu > .8) fw *= M.rnd(0, 1); fleck(at.x + dir.x * (V * tx - .5) + side.x * fs * fw, at.y - 4.9 * tx * tx + fu, at.z + dir.z * (V * tx - .5) + side.z * fs * fw, dir.x * 7.5 + side.x * fs * M.rnd(0, 2), M.rnd(.4, 2.6) - 6 * tx, dir.z * 7.5 + side.z * fs * M.rnd(0, 2), .5 + .6 * x); }
      if (k < 1) return; for (var y2 = 3; y2--;) if (Math.random() < dt * 34) fleck(L.x + M.rnd(-2.1, 2.1), y + M.rnd(.1, .8), L.z + M.rnd(-2.1, 2.1), dir.x * 2.6 + M.rnd(-3, 3), M.rnd(2.4, 5.6), dir.z * 2.6 + M.rnd(-3, 3), M.rnd(.7, 1.4));
      if (Math.random() < dt * 5) F.puff(L.x + M.rnd(-2, 2), y + 1, L.z + M.rnd(-2, 2), 1, { s0: 1, s1: 4.5, speed: 1.2, col: [.62, .68, .7], a: .2, life: 2.6 });
      if (Math.random() < dt * 9) { var fa = Math.random() * 6.283, fr = M.rnd(2.4, 7); F.foam(L.x + dir.x * 1.5 + Math.cos(fa) * fr, y + .02, L.z + dir.z * 1.5 + Math.sin(fa) * fr, M.rnd(1, 2.2), 2.4); }
    };
    return b;
  };
})();
