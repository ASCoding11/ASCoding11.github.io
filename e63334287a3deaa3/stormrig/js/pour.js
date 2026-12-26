/*
 * Water pouring off something big that comes up out of the sea (SR.Pour): sheets of it hang from its edges, fall as slowly as water falls from that
 * high, tear into strands on the way and beat the sea white where they come down. Nothing else tells the eye so well how big the thing is.
 * One draw for all of them. An edge is soaked while it is under water, and once it is out it runs dry by itself.
 *
 *   var w = SR.Pour(edges, place)   edges: [{ a: V, b: V, out: V, dry: 5 }]: from a to b in the thing's own space, water leaving toward out (m/s), dry after so many seconds
 *                                   place(edge, v, to): where that point of it is in the world just now
 *   w.draw(dt)                      once a drawn frame
 *   w.soak()                        all of it wet, as if it had come up this moment
 *   w.end()
 */
(function () {
  'use strict';
  var T = THREE, M = SR.M, R = SR.R, F = SR.FX, MAX = 30, S = 16, DOWN = 3.2, V3 = T.Vector3, A = new V3(), B = new V3(), O = new V3(), geo, mesh, D, buf;
  var sea = function (x, z) { return SR.Water.on ? SR.Water.height(x, z) : 0; };

  function build() {
    if (mesh) return; var v = [], ix = [], N = 4, K = 14, i, j, o; for (j = 0; j <= K; j++) for (i = 0; i <= N; i++) { v.push(i / N, j / K, 0); if (i < N && j < K) { o = j * (N + 1) + i; ix.push(o, o + 1, o + N + 1, o + 1, o + N + 2, o + N + 1); } }
    geo = new T.InstancedBufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(v, 3)); geo.setIndex(ix); D = new Float32Array(MAX * S); buf = new T.InstancedInterleavedBuffer(D, S); buf.setUsage(T.DynamicDrawUsage); for (i = 0; i < 4; i++) geo.setAttribute('i' + i, new T.InterleavedBufferAttribute(buf, 4, i * 4)); geo.instanceCount = 0;
    // i0: where it leaves, and how much · i1: the other end of the edge, and a number of its own · i2: how it leaves, and how long it falls · i3: how wide the edge is
    mesh = new T.Mesh(geo, F.kit.blend(new T.ShaderMaterial({ side: T.DoubleSide, uniforms: F.kit.uni({ uT: F.time, uSun: F.kit.sun, uAmb: F.kit.amb }),
      vertexShader: ['attribute vec4 i0; attribute vec4 i1; attribute vec4 i2; attribute vec4 i3; uniform float uT; uniform sampler2D tNoise; varying vec4 vF; varying float vE; varying vec3 vD;',
        'void main(){ float t = position.y * i2.w, u = position.x; vec3 p = mix(i0.xyz, i1.xyz, u) + i2.xyz * t; p.y -= 4.9 * t * t; vec3 al = normalize(i1.xyz - i0.xyz);',
        ' float sw = texture2D(tNoise, vec2(u * 0.21 + i1.w, (uT - t) * 0.17)).r - 0.5; p += al * ((u - 0.5) * t * 1.5 + sw * t * 1.4) + vec3(i2.x, 0.0, i2.z) * sw * t * 1.1;',
        ' vF = vec4(u * i3.x + i1.w * 61.0, t, i2.w, i0.w); vE = u * 2.0 - 1.0; vD = p - cameraPosition; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }'].join('\n'),
      fragmentShader: ['uniform float uT; uniform sampler2D tNoise; uniform vec3 uSun; uniform vec3 uAmb; varying vec4 vF; varying float vE; varying vec3 vD;', F.HAZE, F.kit.SEE,
        // what is seen at some height left the edge that long ago, so the pattern falls faster and is pulled longer the deeper it is, as water is
        'void main(){ float run = uT - vF.y, x = vF.x, f = vF.y / max(vF.z, 0.01), e = min(1.0, abs(vE)); float s1 = texture2D(tNoise, vec2(x * 0.10, run * 0.19)).r, s2 = texture2D(tNoise, vec2(x * 0.34 + 0.37, run * 0.33)).g, s3 = texture2D(tNoise, vec2(x * 1.05 + 0.11, run * 0.62)).g;',
        ' float d = s1 * 0.36 + s2 * 0.40 + s3 * 0.38, th = mix(0.30, 0.47, sqrt(f)) + (1.0 - vF.w) * 0.30 + e * e * e * e * 0.30, st = smoothstep(th, th + 0.28, d), film = 0.34 * vF.w * smoothstep(0.30, 0.75, s1 + (s3 - 0.5) * 0.4) * (1.0 - f) * (1.0 - e * e * e * e), a = max(st, film); if (a < 0.004) discard;',
        // glassy where it leaves the edge, white with air further down
        ' float w = clamp(st * (0.42 + smoothstep(0.0, 0.9, vF.y) * (0.30 + 0.70 * s2)) + 0.10, 0.0, 1.0); vec3 c = mix(vec3(0.12, 0.21, 0.23), vec3(0.84, 0.93, 0.97), w) * (uAmb * 1.2 + uSun * 0.55); a *= mix(0.75, 0.94, w) * (1.0 - 0.35 * smoothstep(0.8, 1.0, f)) * clamp((solid() - 1.0 / gl_FragCoord.w) * 1.6, 0.0, 1.0);',
        ' gl_FragColor = vec4(mix(c, hazeC(vD), hazeF(vD)) * a, a);', F.kit.OUT, '}'].join('\n') })));
    mesh.frustumCulled = false; mesh.renderOrder = 18;
  }
  R.later.push(function (L, add) { if ((L.rigs || []).indexOf('breakwater') < 0) return; build(); add(new T.Mesh(geo, mesh.material)); });

  SR.Pour = function (edges, place) {
    build(); edges = edges.map(function (e, i) { return { e: e, k: 0, seed: (i * .618) % 1, mid: e.a.clone().lerp(e.b, .5) }; }); if (mesh.parent !== R.scene) R.scene.add(mesh); mesh.visible = false;
    return {
      soak: function () { edges.forEach(function (q) { q.k = 1; }); },
      draw: function (dt) {
        var n = 0, eye = R.camera.position; edges.forEach(function (q) {
          var e = q.e; place(e, e.a, A); place(e, e.b, B); var x = (A.x + B.x) / 2, z = (A.z + B.z) / 2, h = Math.min(A.y, B.y) - sea(x, z); if (h < .4) { q.k = 1; return; } if (dt > 0) q.k *= Math.exp(-dt / (e.dry || 5)); if (q.k < .03 || h < .8 || n >= MAX) return;
          O.copy(q.mid).add(e.out); place(e, O, O); O.x -= x; O.z -= z; O.y = 0; var l = Math.hypot(O.x, O.z) || 1, v = e.out.length(); O.multiplyScalar(v / l * (.45 + .55 * q.k)); var t = (Math.sqrt(DOWN * DOWN + 19.6 * h) - DOWN) / 9.8, o = n++ * S;
          D[o] = A.x; D[o + 1] = A.y; D[o + 2] = A.z; D[o + 3] = q.k; D[o + 4] = B.x; D[o + 5] = B.y; D[o + 6] = B.z; D[o + 7] = q.seed; D[o + 8] = O.x; D[o + 9] = -DOWN; D[o + 10] = O.z; D[o + 11] = t; var w = D[o + 12] = A.distanceTo(B);
          // where it comes down
          if (!(dt > 0) || eye.distanceToSquared(A) > 250 * 250) return; var g = Math.min(1, q.k * 1.4) * w / 6; for (var i = 0; i < 2; i++) if (Math.random() < dt * 9 * g * (.4 + .6 * R.q.fx)) { var u = Math.random(), px = M.lerp(A.x, B.x, u) + O.x * t + M.rnd(-.8, .8), pz = M.lerp(A.z, B.z, u) + O.z * t + M.rnd(-.8, .8), y = sea(px, pz);
            if (i) F.p({ x: px, y: y + .4, z: pz, vx: M.rnd(-2, 2), vy: M.rnd(.6, 2.2), vz: M.rnd(-2, 2), life: M.rnd(1.1, 2), s0: 1.2, s1: M.rnd(3.5, 6), r: .74, g: .81, b: .84, a: .20 * q.k + .05, drag: 1.2, tile: F.TILE.SMOKE + (Math.random() * 2 | 0), look: 1, fade: .12, wind: .4, spin: M.rnd(-.4, .4) });
            else { F.p({ x: px, y: y + .3, z: pz, vx: M.rnd(-1.5, 1.5), vy: M.rnd(3, 6.5), vz: M.rnd(-1.5, 1.5), life: M.rnd(.5, .9), s0: .7, s1: M.rnd(1.8, 3.2), r: .86, g: .93, b: .96, a: .8, drag: .4, grav: 11, tile: F.TILE.SPLASH, look: 1 }); if (Math.random() < .3) F.foam(px, y + .03, pz, M.rnd(2, 3.6), 3); } }
        });
        mesh.visible = n > 0; geo.instanceCount = n; if (n) buf.needsUpdate = true;
      },
      end: function () { mesh.visible = false; geo.instanceCount = 0; }
    };
  };
  SR.on('levelClear', function () { if (mesh) { mesh.visible = false; geo.instanceCount = 0; if (mesh.parent) mesh.parent.remove(mesh); } });
})();
