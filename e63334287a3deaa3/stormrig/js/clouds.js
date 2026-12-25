/*
 * The cloud overhead, from close by, from inside and from on top (SR.Clouds). From far below it is part of the sky's picture (skyClouds in render.js): a flat
 * ceiling at R.atmos.ceil[0]. Nearer than that this takes over, with the same clouds in the same places (COVER is the sky's own sum), so a hole you
 * see from the sea is a hole you can fly up through:
 *   mist   a few shells round the eye, each a slice through the cloud that stands still in the world while you go through it. They hide what is far and leave what is near
 *   deck   the tops of it seen from above, in heaps with a sunny side and a blue one, and the sea in the holes between them
 *   high   0 under the cloud .. 1 over it: the open sky up there (render.js), no rain (fx.js, coast.js), and the sun on everything
 * Nothing is drawn and next to nothing worked out until somebody comes near it. Places without this cloud: the mine, the Eye (a well with walls), the storm wall's own road.
 */
(function () {
  'use strict';
  var T = THREE, M = SR.M, R = SR.R, G = SR.G, C = SR.Clouds = { high: 0, k: 0, on: false, UP: 78, DOWN: 58 }, U = null, mist = null, deck = null, cold = new T.Color(), at = new T.Vector3(), puffT = 0, said = 0, fill = 0, until = -1, all = 0, haze = 1;
  // m: how much cloud hangs over a place of the sea (0 .. 1), and with it the pictures it was made of. The very sum in skyClouds: change both
  var COVER = [R.CLOUD_LIT, 'uniform sampler2D tNoise; uniform float uCloudT; uniform vec4 uCloud; uniform vec3 uCloudLit; uniform vec3 uCloudDark; uniform vec3 uSunDir; uniform vec3 uSunCol; uniform vec4 uBolt; uniform vec4 uLay; uniform float uAll;',
    'float cover(vec2 p, out vec4 c1, out vec4 c2, out vec2 b1, out float base){ vec2 uv = p * uCloud.z * 0.00055, w = vec2(uCloudT * 0.0011, uCloudT * 0.0004), q1 = uv * 0.71 + w * 1.4, q2 = vec2(uv.x * 0.83 - uv.y * 0.56, uv.x * 0.56 + uv.y * 0.83) * 2.7 + w * 3.6;',
    ' vec4 n1 = texture2D(tNoise, uv * 0.5 + w); c1 = texture2D(tCl1, q1); c2 = texture2D(tCl1, q2); b1 = texture2D(tCl2, q1).rg; base = n1.r * 0.52 + b1.y * 0.34 + dot(c2, vec4(0.25)) * 0.36; return smoothstep(uCloud.x, uCloud.x + uCloud.y, base); }'].join('\n');
  var OUT = '#include <tonemapping_fragment>\n#include <colorspace_fragment>';

  // how far off each slice is, and how much cloud it stands for
  function shells() {
    var rs = [[[140, 160], [70, 60], [28, 30]], [[150, 170], [84, 56], [44, 32], [19, 17]], [[150, 170], [92, 48], [58, 30], [34, 20], [17, 12]]][R.q.detail], ps = [], as = [], ix = [], g = new T.BufferGeometry();
    rs.forEach(function (r) { var s = new T.SphereGeometry(r[0], 20, 12), p = s.attributes.position, o = ps.length / 3, i; for (i = 0; i < p.count; i++) { ps.push(p.getX(i), p.getY(i), p.getZ(i)); as.push(r[1]); } for (i = 0; i < s.index.count; i++) ix.push(s.index.getX(i) + o); s.dispose(); });
    g.setAttribute('position', new T.Float32BufferAttribute(ps, 3)); g.setAttribute('aS', new T.Float32BufferAttribute(as, 1)); g.setIndex(ix); return g;
  }
  // a disc as wide as one can see, at the height of the highest tops: where the cloud under it really is, is worked out along each line of sight
  function disc() {
    var far = Math.min(R.q.far * .96, 4300), n = 40, rows = [0, 60, 200, 600, 1500, far], ps = [], ix = [], g = new T.BufferGeometry(), i, j, k; rows.forEach(function (r) { for (i = 0; i <= n; i++) { var a = i / n * 6.2831853; ps.push(Math.cos(a) * r, 0, Math.sin(a) * r); } }); for (j = 0; j < rows.length - 1; j++) for (i = 0; i < n; i++) { k = j * (n + 1) + i; ix.push(k, k + n + 1, k + 1, k + 1, k + n + 1, k + n + 2); }
    g.setAttribute('position', new T.Float32BufferAttribute(ps, 3)); g.setIndex(ix); return g;
  }
  function build() {
    U = Object.assign({}, R.skyU, R.cloudU, { uLay: { value: new T.Vector4(560, C.DOWN, C.UP, 0) }, uTopLit: { value: new T.Color() }, uTopDark: { value: new T.Color() }, uFarCol: { value: new T.Color() }, uFar: { value: Math.min(R.q.far * .96, 4300) }, uVeil: { value: .2 }, uAll: { value: 0 } });
    mist = new T.Mesh(shells(), new T.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: T.BackSide, fog: false,
      vertexShader: 'attribute float aS; varying vec3 vW; varying float vS; void main(){ vW = cameraPosition + position; vS = aS; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0); }',
      fragmentShader: [COVER, 'uniform vec3 uTopLit; uniform vec3 uTopDark; varying vec3 vW; varying float vS;', 'void main(){ if (uAll <= 0.0 && (vW.y < uLay.x - uLay.y - 34.0 || vW.y > uLay.x + uLay.z + 34.0)) discard; vec4 c1, c2; vec2 b1; float base; vec2 q = vec2(vW.x + vW.y * 0.61, vW.z - vW.y * 0.53);',
        // what goes by: folds the size of a house, and rags the size of a boat. (They push its sides about as well: straight up and down, those were curtains)
        ' vec4 f1 = texture2D(tCl1, q * 0.0062 + uCloudT * 0.002), f2 = texture2D(tNoise, q * 0.021 - uCloudT * 0.004); float f = texture2D(tCl2, q * 0.0062 + uCloudT * 0.002).g * 0.62 + f2.r * 0.30 + f2.g * 0.22, m = cover(vW.xz + vec2(f1.r - f1.g, f2.r - 0.5) * 95.0 + vec2(sin(vW.y * 0.043), cos(vW.y * 0.037)) * 16.0, c1, c2, b1, base);',
        // its underside hangs down in lumps, its top stands up in heaps, the thicker the higher
        ' float lo = uLay.x - uLay.y * (0.25 + 0.75 * m), hi = uLay.x + uLay.z * (1.15 * m - 0.15), lump = (f - 0.55) * 46.0, d = m * smoothstep(-6.0, 26.0, vW.y - lo + lump) * smoothstep(-6.0, 26.0, hi - vW.y + lump) * uLay.w; d = max(d, uAll * (0.45 + 0.75 * f)); if (d < 0.004) discard;',
        ' float a = 1.0 - exp(-d * mix(0.30, 1.9, smoothstep(0.30, 0.80, f)) * vS * 0.034); vec3 v = normalize(vW - cameraPosition); float t = clamp((vW.y - lo) / max(hi - lo, 1.0), 0.0, 1.0), sd = max(dot(v, uSunDir), 0.0), l = clLit(f1, vec2(f1.b), normalize(vec3(uSunDir.x, uSunDir.y + 0.5, 0.35)));',
        ' vec3 c = mix(uCloudDark, uCloudLit, clamp(0.10 + 0.34 * t + 0.95 * l * (0.45 + 0.55 * t), 0.0, 1.0)); c = mix(c, mix(uTopDark, uTopLit, clamp(l * 1.5 + 0.12, 0.0, 1.0)), smoothstep(0.55, 1.0, t)); c += uSunCol * pow(sd, 5.0) * (0.05 + 0.42 * t * t) + vec3(0.50, 0.66, 1.0) * uBolt.w * (0.05 + 0.8 * pow(max(dot(v, uBolt.xyz), 0.0), 6.0)) * (0.3 + l);',
        ' if (uAll > 0.0) c = mix(c, vec3(0.066, 0.086, 0.110) * (0.25 + 1.5 * l + 0.9 * f) + vec3(0.50, 0.66, 1.0) * uBolt.w * 0.12, min(1.0, uAll * 2.0)); gl_FragColor = vec4(c, a);', OUT, '}'].join('\n') }));
    deck = new T.Mesh(disc(), new T.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: T.DoubleSide, fog: false, defines: { STEPS: [4, 9, 13][R.q.detail] },
      vertexShader: 'uniform vec4 uLay; varying vec3 vW; void main(){ vW = vec3(position.x + cameraPosition.x, uLay.x + min(uLay.z * 0.75, cameraPosition.y - uLay.x - 3.0), position.z + cameraPosition.z); gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0); }',
      fragmentShader: [COVER, 'uniform vec3 uTopLit; uniform vec3 uTopDark; uniform vec3 uFarCol; uniform float uFar; uniform float uVeil; uniform mat4 projectionMatrix; varying vec3 vW;',
        // how high the tops stand at a place, 0 .. 1 (rougher than cover, and cheaper)
        'float tops(vec2 p, float lod){ vec2 uv = p * uCloud.z * 0.00055, w = vec2(uCloudT * 0.0011, uCloudT * 0.0004), q1 = uv * 0.71 + w * 1.4, q2 = vec2(uv.x * 0.83 - uv.y * 0.56, uv.x * 0.56 + uv.y * 0.83) * 2.7 + w * 3.6; float g = textureLod(tCl2, q2, lod + 1.4).g; return smoothstep(uCloud.x - 0.04, uCloud.x + max(0.62, uCloud.y * 1.3), textureLod(tNoise, uv * 0.5 + w, lod).r * 0.52 + textureLod(tCl2, q1, lod).g * 0.34 + 0.17 + (g - 0.5) * 0.22); }',
        'void main(){ vec3 v = vW - cameraPosition; float D = length(v); v /= D; float lod = max(0.0, log2(D / 800.0)), amp = uLay.z * 0.9 * smoothstep(2300.0, 500.0, D), top = vW.y, bot = uLay.x - 14.0;',
        // down along the line of sight until it goes under the tops
        ' vec3 p = vW; float dy = max(-v.y, 0.004), len = min((top - bot) / dy, 1300.0), st = len / float(STEPS), was = 0.0; bool hit = false; for (int i = 0; i < STEPS; i++) { vec3 q = p + v * st; float e = bot + amp * tops(q.xz, lod) - q.y; if (e > 0.0) { p += v * st * (was / max(was + e, 1e-4)); hit = true; break; } was = -e; p = q; } if (!hit) p = vW + v * len;',
        // (it is as far off as that place is, not as the disc: the one who flies under you is in front of it)
        ' vec4 cp = projectionMatrix * viewMatrix * vec4(p, 1.0); gl_FragDepth = clamp(cp.z / cp.w * 0.5 + 0.5, 0.0, 1.0);',
        ' vec4 c1, c2; vec2 b1; float base, m = cover(p.xz, c1, c2, b1, base), t = tops(p.xz, lod); D = length(p - cameraPosition);',
        // light from low on one side: a pale face and a blue one to every heap, and smaller ones on them
        ' vec4 c3 = texture2D(tCl1, p.xz * 0.0031 + uCloudT * 0.001); c1 = c1 * (0.45 + 0.9 * c2 + 0.55 * c3 * smoothstep(1500.0, 200.0, D)) + 0.08 * c2; float e2 = 34.0, sl = (tops(p.xz - normalize(uSunDir.xz) * e2, lod) - t) * 3.2; float l = clLit(c1, vec2(b1.x, 0.0), normalize(vec3(uSunDir.xz, uSunDir.y + 0.30))), sd = max(dot(v, normalize(uSunDir * vec3(1.0, 0.15, 1.0))), 0.0);',
        ' l = clamp(l * 1.35 * (0.55 + 0.75 * t) - sl, 0.0, 1.15); vec3 c = mix(uTopDark, uTopLit, l); c += uSunCol * pow(sd, 6.0) * 0.20 * (0.25 + l) + vec3(0.50, 0.66, 1.0) * uBolt.w * (0.10 + 1.5 * pow(max(dot(v, normalize(vec3(uBolt.x, -0.12, uBolt.z))), 0.0), 14.0)) * (0.2 + b1.x);',
        // between them you look down through haze, and further off, where the sea and the chart end, it closes; far away it is all one bright line
        ' float sea = smoothstep(uFar * 0.28, uFar * 0.80, cameraPosition.y / dy), a = max(smoothstep(0.02, 0.34, m), uVeil + (1.0 - uVeil) * sea), f = 1.0 - exp(-pow(D / uFar * 1.9, 2.0)); c = mix(mix(uTopDark, uFarCol, 0.35 + 0.55 * sea), c, smoothstep(0.0, 0.30, m)); c = mix(c, uFarCol + uSunCol * pow(sd, 12.0) * 0.20, f); gl_FragColor = vec4(c, a * smoothstep(0.0, 1.0, (cameraPosition.y - uLay.x) / 56.0) * smoothstep(2.0, 40.0, D));', OUT, '}'].join('\n') }));
    mist.renderOrder = 17; deck.renderOrder = 1; [mist, deck].forEach(function (m) { m.frustumCulled = false; m.visible = false; m.geometry.userData.keep = m.material.userData.keep = true; R.scene.add(m); });
  }
  // the same sum again, for whoever has to know how thick it is where they are (roughly: the pictures are read point by point)
  function tex(t, u, v, ch) { var im = t.image, n = im.width, w = im.data.length / (n * n), x = Math.floor((u - Math.floor(u)) * n) % n, y = Math.floor((v - Math.floor(v)) * n) % n; return im.data[(y * n + x) * w + ch] / 255; }
  C.cover = function (x, z) {
    var c = R.cloudU, k = c.uCloud.value, t = c.uCloudT.value, s = k.z * .00055, u = x * s, v = z * s, a = t * .0011, b = t * .0004; if (!(k.w > 0) || !c.tCl1.value || !R.noise.image.data) return 0; var X = (u * .83 - v * .56) * 2.7 + a * 3.6, Y = (u * .56 + v * .83) * 2.7 + b * 3.6, q = 0; for (var i = 0; i < 4; i++) q += tex(c.tCl1.value, X, Y, i) * .25;
    return M.smooth(M.sat((tex(R.noise, u * .5 + a, v * .5 + b, 0) * .52 + tex(c.tCl2.value, u * .71 + a * 1.4, v * .71 + b * 1.4, 1) * .34 + q * .36 - k.x) / k.y));
  };
  // how deep in the cloud a place is, 0 .. 1
  C.at = function (p) { var h = R.cloudU.uCeil.value.x; if (!C.on || p.y < h - C.DOWN - 20 || p.y > h + C.UP + 20) return 0; var m = C.cover(p.x, p.z), lo = h - C.DOWN * (.25 + .75 * m), hi = h + C.UP * (1.15 * m - .15); return m * M.sat((p.y - lo + 6) / 32) * M.sat((hi - p.y + 6) / 32); };
  // cloud all round for a moment, wherever they are (k 0 .. 1; say it again every step for as long as it lasts, then it thins out by itself): what is changed behind it is not seen to change
  C.hide = function (k) { fill = k; until = G.time + .1; };
  // as high as anybody can go
  C.lid = function () { return SR.W.road ? 1e9 : R.atmos && !R.atmos.inside && R.cloudU.uCloud.value.w > 0 ? R.atmos.ceil[0] + C.UP + 62 : R.atmos ? R.atmos.ceil[0] * .68 : 400; };

  // what the height does to the air and the light; also said by render.js each time the weather changes. From high up the air has to hide where the chart ends.
  // In cloud the sun is a glow from everywhere; over it, it shines on you whatever the weather below
  C.air = function () { var a = R.atmos; R.fog.density = a.fogD * haze; R.sun.intensity = a.inside ? R.sunI : M.lerp(R.sunI, Math.max(R.sunI, 2.5), C.high) * (1 - .72 * C.k); };

  SR.on('drawn', function (dt) {
    var L = G.level, c = R.camera.position, h = R.cloudU.uCeil.value.x, w = R.cloudU.uCloud.value.w, a = R.atmos; if (!a) return; C.on = !!L && !L.top && !a.inside && w > 0 && c.y > h - 260; if (!U) { if (!R.noise || !R.scene) return; build(); }
    C.high = C.on ? M.smooth(M.sat((c.y - h - 4) / 66)) : 0; R.cloudU.uCeil.value.z = C.high; all = M.damp(all, G.time < until ? fill : 0, G.time < until ? 12 : 2.3, G.paused ? 0 : dt); if (all < .01) all = 0; U.uAll.value = all; mist.visible = all > 0 || C.on && c.y < h + C.UP + 170; deck.visible = C.on && c.y > h - 2;
    haze = L && !L.top && !a.inside && a.ceil[0] > 0 ? 1 + 1.4 * M.smooth(M.sat((c.y - 230) / 330)) : 1; if (!C.on) C.k = 0; else C.k = M.damp(C.k, C.at(c), 7, dt || .016); C.air();
    if (!C.on) { if (all > 0) U.uLay.value.set(h, C.DOWN, C.UP, 0); return; }
    U.uLay.value.set(h, C.DOWN, C.UP, w);
    // on top: sunlit heaps in the colours of the sky they stand in
    var u = R.skyU, k = Math.min(1, .30 + a.sunI * .24), S_ = u.uSunCol.value, g = (S_.r + S_.g + S_.b) / 3; U.uVeil.value = .44 + .20 * (a.rain || 0);
    U.uTopLit.value.copy(S_).lerp(cold.setRGB(g * 1.12, g * 1.05, g), .52).multiplyScalar(1.05 * k / Math.max(.25, g)).multiplyScalar(.62); U.uTopDark.value.copy(R.highU.uHighZ.value).multiplyScalar(.72).lerp(cold.copy(R.highU.uHighH.value), .10); U.uFarCol.value.copy(R.highU.uHighH.value);
    var P = G.player; if (!P || !P.v || G.paused || !(dt > 0)) return; var v = P.v.length();
    // rags of it that come at you and go by
    puffT += dt * C.k * (1 - all) * Math.min(1, v / 40) * 22 * R.q.fx; while (puffT > 1) { puffT--; var F = SR.FX, k2 = M.rnd(34, 74), o = M.rnd(3, 16), an = Math.random() * 6.283, x = P.v.x / v, y = P.v.y / v, z = P.v.z / v, n = Math.hypot(x, z) || 1e-3, sx = -z / n, sz = x / n, ca = Math.cos(an) * o, sa = Math.sin(an) * o, q = M.rnd(.50, .74); at.set(P.cpos.x + x * k2 + sx * ca - x * y / n * sa, P.cpos.y + y * k2 + n * sa, P.cpos.z + z * k2 + sz * ca - z * y / n * sa); if (C.at(at) < .3) continue; F.p({ x: at.x, y: at.y, z: at.z, vx: 0, vy: 0, vz: 0, life: 1.4, s0: M.rnd(5, 9), s1: M.rnd(9, 14), r: q, g: q * 1.02, b: q * 1.08, a: .26, tile: F.TILE.BILLOW + (Math.random() < .5 ? 1 : 0), look: 1, fade: .4, spin: M.rnd(-.3, .3) }); }
    if (C.k > .15 && !SR.Cam.cine) SR.Cam.shake(dt * .55 * C.k * Math.min(1, v / 60));
    // through the top of it
    var hi = C.high > .6; if (hi !== C._hi) { C._hi = hi; if (G.time > said && v > 34) { said = G.time + 4; if (SR.Audio) SR.Audio.play(hi ? 'eyeCalm' : 'stormWall', { vol: hi ? .35 : .3 }); } }
  });
  SR.on('levelClear', function () { C._hi = false; said = 0; until = -1; all = 0; haze = 1; C.high = C.k = 0; });
})();
