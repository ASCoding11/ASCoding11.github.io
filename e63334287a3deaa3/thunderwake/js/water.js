/*
 * The sea (TW.Water). Five long waves move the surface, the same sum on the graphics chip and here, so boats, suits and bodies
 * float on exactly what is drawn (TW.Water.height). Finer ripples are pictures. The mesh is a wheel of rings round the camera,
 * fine close to and coarse far out; each wave fades away where the rings are too far apart to carry it. Near land the swell
 * dies down and turns to foam, read from the height map of the ground (TW.Water.shore).
 *
 *   build() once a level · set(swell, choppiness) · update(dt) · height(x, z) · on, level · slope(x, z, out)
 */
(function () {
  'use strict';
  var T = THREE, M = TW.M, R = TW.R, W = TW.W, H = TW.Water = { sx: 0, sz: 0, ridges: [], on: false, level: 0, t: 0, swell: 1, k: 1 };
  // direction (deg), length (m), height (m at swell 1), how sharp the crest is (0..1)
  var WAVES = [[24, 74, .62, .75], [-14, 41, .34, .8], [58, 27, .19, .8], [-52, 17, .105, .7], [8, 9.5, .055, .6]], N = WAVES.length, wv = [], G = 9.8, mesh = null, U = null, tex = null;
  function setup() { wv = WAVES.map(function (w) { var a = w[0] * Math.PI / 180, k = 2 * Math.PI / w[1]; return { x: Math.sin(a), z: Math.cos(a), k: k, a: w[2], q: w[3], w: Math.sqrt(G * k) * .92, L: w[1] }; }); }
  setup();
  function shoreK(x, z) { if (!H.shore) return 1; var d = H.level - W.terrainH(x, z); return M.smooth((d - .2) / 9) * .93 + .07; }
  H.height = function (x, z) {
    if (!H.on) return -1e9; var X = x + H.sx, Z = z + H.sz, px = X, pz = Z, y = 0, i, w, p, sk = shoreK(x, z) * H.swell;
    for (var it = 0; it < 2; it++) { var dx = 0, dz = 0; y = 0; for (i = 0; i < N; i++) { w = wv[i]; p = w.k * (w.x * px + w.z * pz) - w.w * H.t; y += w.a * Math.sin(p); var c = w.q * w.a * Math.cos(p); dx += w.x * c; dz += w.z * c; } px = X - dx * sk; pz = Z - dz * sk; }
    return H.level + y * sk;
  };
  H.slope = function (x, z, out) { var e = 1.2, hx = H.height(x + e, z) - H.height(x - e, z), hz = H.height(x, z + e) - H.height(x, z - e); return out.set(-hx, 2 * e, -hz).normalize(); };

  // ripples: a tiling picture of many small waves. RG: slope · B: height · A: lace (foam)
  function ripples(n) {
    var h = new Float32Array(n * n), d = new Uint8Array(n * n * 4), r = M.rng(77), i, x, y, L = []; for (i = 0; i < 46; i++) { var a = (r() - .5) * 2.6, f = 2 + Math.floor(Math.pow(r(), 1.6) * 26); L.push([Math.round(Math.sin(a) * f), Math.round(Math.cos(a) * f), r() * 6.28, 1 / Math.pow(f, 1.25)]); }
    for (y = 0; y < n; y++) for (x = 0; x < n; x++) { var s = 0; for (i = 0; i < L.length; i++) { var l = L[i], v = Math.sin((l[0] * x + l[1] * y) / n * 6.2832 + l[2]); s += l[3] * (1 - Math.abs(v)) * 1.3; } h[y * n + x] = s; }
    var mn = 1e9, mx = -1e9; for (i = 0; i < n * n; i++) { mn = Math.min(mn, h[i]); mx = Math.max(mx, h[i]); } var src = R.noise.image, nn = src.width;
    for (y = 0; y < n; y++) for (x = 0; x < n; x++) { var k = (y * n + x) * 4, hx = (h[y * n + (x + 1) % n] - h[y * n + (x + n - 1) % n]) * n / 256 * 2.1, hy = (h[((y + 1) % n) * n + x] - h[((y + n - 1) % n) * n + x]) * n / 256 * 2.1; d[k] = M.clamp(.5 - hx, 0, 1) * 255; d[k + 1] = M.clamp(.5 - hy, 0, 1) * 255; d[k + 2] = (h[y * n + x] - mn) / (mx - mn) * 255; var q = (Math.floor(y * nn / n) * nn + Math.floor(x * nn / n)) * 4; d[k + 3] = M.sat(1 - src.data[q + 2] / 255 * 2.2 + (src.data[q + 1] / 255 - .5) * .9) * 255; }
    var t = new T.DataTexture(d, n, n, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = R.aniso; t.needsUpdate = true; return t;
  }
  function rings(detail) {
    var nr = [64, 84, 120][detail], na = [80, 120, 176][detail], v = new Float32Array((nr * na + 1) * 3), ix = [], i, j, r = .6, g = [1.13, 1.1, 1.068][detail], o = 3; for (i = 0; i < nr; i++) { for (j = 0; j < na; j++, o += 3) { var a = (j + (i & 1) * .5) / na * 6.2832; v[o] = Math.cos(a) * r; v[o + 1] = 0; v[o + 2] = Math.sin(a) * r; } r = Math.max(r * g, r + .5); }
    for (j = 0; j < na; j++) ix.push(0, 1 + (j + 1) % na, 1 + j); for (i = 0; i < nr - 1; i++) for (j = 0; j < na; j++) { var p = 1 + i * na + j, q = 1 + i * na + (j + 1) % na, s = p + na, t = q + na; ix.push(p, q, s, q, t, s); }
    var geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(v, 3)); geo.setIndex(ix); geo.userData.step = 6.2832 / na; return geo;
  }
  H.build = function (o) {
    o = o || {}; H.on = true; H.level = o.level || 0; H.swell = o.swell == null ? 1 : o.swell; W.water = H.level; if (!tex) tex = ripples(R.q.small ? 256 : 512);
    // how deep it is near land: metres below the sea, up to 25, from the level's ground
    var hf = W.hf, sh = null; if (hf && o.shore !== false) { var n = 512, d = new Uint8Array(n * n), sx = (hf.nx - 1) * hf.cell, sz = (hf.nz - 1) * hf.cell; for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) d[y * n + x] = M.sat((H.level - W.terrainH(hf.x0 + (x + .5) / n * sx, hf.z0 + (y + .5) / n * sz)) / 25) * 255; sh = new T.DataTexture(d, n, n, T.RedFormat); sh.unpackAlignment = 1; sh.minFilter = sh.magFilter = T.LinearFilter; sh.needsUpdate = true; H.shore = { x: hf.x0, z: hf.z0, sx: sx, sz: sz }; } else H.shore = null;
    if (!mesh) {
      U = Object.assign({ uT: { value: 0 }, uW: { value: wv.map(function (w) { return new T.Vector4(w.x, w.z, w.k, w.a); }) }, uW2: { value: wv.map(function (w) { return new T.Vector2(w.q, w.w); }) }, uSwell: { value: 1 }, uScr: { value: new T.Vector2() }, uRd: { value: [new T.Vector4(), new T.Vector4(), new T.Vector4()] }, uLevel: { value: 0 }, uC: { value: new T.Vector3() }, tR: { value: tex }, tS: { value: null }, uS: { value: new T.Vector4(0, 0, 1, 1) }, uHasS: { value: 0 }, uDeep: { value: new T.Color() }, uShal: { value: new T.Color() }, uFoam: { value: 1 }, uAmb: { value: new T.Color() }, uSunK: { value: 1 }, uSkyFog: R.fogU, uFogD: TW.FX.fogD, uWind: { value: new T.Vector2(.8, .6) }, uRain: { value: 0 }, uStep: { value: 1 }, tVolA: R.vol.tVolA, uVolO: R.vol.uVolO, uVolS: R.vol.uVolS }, R.skyU, { tNoise: { value: R.noise } });
      var decl = 'uniform float uT; uniform vec4 uW[' + N + ']; uniform vec2 uW2[' + N + ']; uniform float uSwell; uniform sampler2D tS; uniform vec4 uS; uniform float uHasS; uniform float uLevel; uniform vec3 uC; uniform vec2 uScr; uniform vec4 uRd[3];\nvec3 ridge(vec2 q){ vec3 o = vec3(0.0); for (int i = 0; i < 3; i++) { vec4 r = uRd[i]; if (r.z <= 0.0) continue; float u = clamp((q.x - r.x) / 82.0, -1.0, 1.0); float d = q.y - r.y - 5.0 * sin(u * 4.0) + 9.0 * u * u, w = d > 0.0 ? 12.0 : 6.5; float g = exp(-d * d / (w * w)) * pow(max(cos(u * 1.5), 0.0), 0.6); o += vec3(r.z * g, -2.0 * d / (w * w) * r.z * g, g * smoothstep(3.0, 7.0, r.z)); } return o; }\nfloat deepAt(vec2 p){ if (uHasS < 0.5) return 25.0; vec2 q = (p - uS.xy) / uS.zw; if (q.x < 0.0 || q.y < 0.0 || q.x > 1.0 || q.y > 1.0) return 25.0; return texture2D(tS, q).r * 25.0; }\nfloat shoreK(float d){ float s = clamp((d - 0.2) / 9.0, 0.0, 1.0); return s * s * (3.0 - 2.0 * s) * 0.93 + 0.07; }\n';
      var m = new T.ShaderMaterial({ uniforms: U, fog: false,
        vertexShader: decl + ['uniform float uStep; varying vec3 vP; varying vec2 vQ; varying float vF;', 'void main(){ vec2 q = position.xz + uC.xz; float r = length(position.xz), sk = shoreK(deepAt(q)) * uSwell; vec3 p = vec3(q.x, 0.0, q.y); float fold = 0.0;', ' for (int i = 0; i < ' + N + '; i++) { vec4 w = uW[i]; float L = 6.2832 / w.z, f = 1.0 - smoothstep(L * 0.10, L * 0.24, r * uStep); if (f <= 0.0) continue; float ph = w.z * dot(w.xy, q + uScr) - uW2[i].y * uT; float a = w.w * f * sk; p.y += a * sin(ph); p.xz += w.xy * uW2[i].x * a * cos(ph); fold += uW2[i].x * w.z * a * sin(ph); }', ' vec3 rg = ridge(q); p.y += rg.x + uLevel; fold += smoothstep(0.72, 1.0, rg.z) * 0.9; vP = p; vQ = q + uScr; vF = fold; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }'].join('\n'),
        fragmentShader: decl + R.SKY_GLSL + '\n' + TW.FX.HAZE.replace('uniform vec3 uSkyFog[5]; uniform float uFogD;', 'uniform vec3 uSkyFog[5]; uniform float uFogD;') + '\n' + ['uniform sampler2D tR; uniform sampler2D tNoise; uniform vec3 uDeep; uniform vec3 uShal; uniform float uFoam; uniform vec3 uAmb; uniform float uSunK; uniform vec2 uWind; uniform float uRain; varying vec3 vP; varying vec2 vQ; varying float vF; uniform highp sampler3D tVolA; uniform vec4 uVolO; uniform vec3 uVolS;',
          'void main(){ vec3 dv = vP - cameraPosition; float dist = length(dv); vec3 v = -dv / dist; float dep = deepAt(vQ - uScr), sk = shoreK(dep) * uSwell; vec2 sl = vec2(0.0);',
          ' for (int i = 0; i < ' + N + '; i++) { vec4 w = uW[i]; float ph = w.z * dot(w.xy, vQ) - uW2[i].y * uT; float f = 1.0 - smoothstep(60.0 / w.z, 420.0 / w.z, dist); sl += w.xy * w.z * w.w * sk * cos(ph) * f; }',
          ' sl.y += ridge(vQ - uScr).y; float n1 = 1.0 - smoothstep(20.0, 260.0, dist), n2 = 1.0 - smoothstep(120.0, 1400.0, dist); vec4 r1 = texture2D(tR, vQ * 0.092 + uWind * uT * 0.055), r2 = texture2D(tR, vQ.yx * 0.031 - uWind * uT * 0.021), r3 = texture2D(tR, vQ * 0.0067 + uWind.yx * uT * 0.0052);',
          ' vec2 rp = (r1.rg - 0.5) * 0.55 * n1 + (r2.rg - 0.5) * 0.75 * (0.25 + 0.75 * n2) + (r3.rg - 0.5) * 0.5; float ch = 0.55 + 0.35 * min(uSwell, 1.6); sl -= rp * ch * (0.35 + 0.65 * smoothstep(0.0, 3.0, dep));',
          ' if (uRain > 0.01 && dist < 60.0) { vec2 g = vQ * 1.7; vec2 c = floor(g), f = fract(g) - 0.5; float h = fract(sin(dot(c, vec2(12.9, 78.2))) * 43758.5); float t = fract(uT * 1.4 + h * 7.0); vec2 o = vec2(fract(h * 91.0), fract(h * 57.0)) * 0.5 - 0.25; float rr = length(f - o); float wv = sin((rr - t * 0.45) * 46.0) * smoothstep(0.10, 0.0, abs(rr - t * 0.45)) * (1.0 - t); sl += (f - o) / max(rr, 0.02) * wv * 0.5 * uRain * smoothstep(60.0, 15.0, dist); }',
          ' vec3 n = normalize(vec3(-sl.x, 1.0, -sl.y)); float nv = max(dot(n, v), 0.02); float fr = 0.03 + 0.9 * pow(1.0 - nv, 4.0); fr *= 1.0 - 0.35 * smoothstep(100.0, 1500.0, dist);',
          ' vec3 rd = reflect(-v, n); rd.y = abs(rd.y) + 0.02; rd = normalize(rd); vec3 refl = skyBase(rd); vec3 cv = mix(uAmb * 0.9, refl, 0.45 + 0.4 * smoothstep(0.0, 0.5, rd.y)); refl = mix(refl, cv, 0.55);',
          // what the water itself gives back: deep colour, light through the crests, sand under the shallows
          ' float sh = exp(-dep * 0.32); vec3 body = mix(uDeep, uShal, sh * 0.85) * (uAmb * 1.5 + uSunCol * uSunK * max(uSunDir.y, 0.0) * 0.6); float th = clamp(vF * 1.4 + (vP.y - uLevel) * 0.35 / max(uSwell, 0.3), 0.0, 1.5); body += uShal * uSunCol * uSunK * th * pow(max(dot(-v, normalize(uSunDir + n * 0.35)), 0.0), 3.0) * 0.8 + uShal * uAmb * th * 0.35;',
          ' vec3 col = mix(body, refl, fr); vec3 hv = normalize(v + uSunDir); float rough = mix(420.0, 90.0, smoothstep(40.0, 900.0, dist)); col += uSunCol * uSunK * pow(max(dot(n, hv), 0.0), rough) * (rough * 0.012) * (0.4 + fr * 4.0);',
          // foam: on folding crests, streaked down the wind, and lace round everything that stands in the water
          ' vec2 lw = vQ + (vec2(r2.r, r2.g) - 0.5) * 1.6 + (texture2D(tNoise, vQ * 0.045).rg - 0.5) * 2.6; float fine = texture2D(tR, lw * 0.21 + vec2(uT * 0.008, 0.0)).a, big = texture2D(tNoise, vQ * 0.03 + uT * 0.002).r; float lace = mix(r1.a * 0.6 + r2.a * 0.55, fine * 0.50 + r2.a * 0.28 + big * 0.16 - 0.10, exp(-dep * 0.35)), crest = smoothstep(0.30, 0.95, vF * 1.05 + (r2.b - 0.5) * 0.75 + (r3.b - 0.5) * 0.5); float str = texture2D(tNoise, vec2(dot(vQ, uWind.yx * vec2(1.0, -1.0)) * 0.05, dot(vQ, uWind) * 0.006 - uT * 0.004)).r; float foam = crest * smoothstep(0.42, 0.95, lace + crest * 0.45) + smoothstep(0.62, 0.92, str) * smoothstep(0.5, 0.9, lace) * 0.30 * smoothstep(0.8, 1.8, uSwell);',
          ' float sw = sin(uT * 0.7 + dep * 1.6 + r3.b * 4.0) * 0.5 + 0.5; float edge = exp(-dep * 0.9); foam += smoothstep(0.35, 0.9, edge * (0.42 + 0.40 * sw) + lace * 0.75 - 0.25) * (0.25 + 0.75 * edge) * 1.1 * smoothstep(0.02, 0.35, edge); foam = clamp(foam * uFoam, 0.0, 1.0) * (1.0 - 0.45 * smoothstep(300.0, 2200.0, dist));',
          ' vec3 fc = vec3(0.78, 0.84, 0.86) * (uAmb * 1.25 + uSunCol * uSunK * 0.45); col = mix(col, fc, foam);',
          ' if (uVolO.w > 0.5) { vec3 lp = (vec3(vP.x, vP.y + 0.6, vP.z) - uVolO.xyz) * uVolS; vec3 lc = texture(tVolA, lp).rgb; lc *= lc * 4.0; vec3 rl = texture(tVolA, lp + rd * uVolS * 4.0).rgb; rl *= rl * 4.0; vec3 inw = mix(uDeep, uShal, sh) * lc * 0.8 + rl * (0.15 + fr) * 0.9 + vec3(0.6) * lc * foam * 0.4; if (uSunK < 0.02) col = inw; else if (all(greaterThan(lp, vec3(0.0))) && all(lessThan(lp, vec3(1.0)))) col += inw * 0.7; }',
          ' float hz = hazeF(dv); col = mix(col, hazeC(dv), hz); gl_FragColor = vec4(col, 1.0);', '#include <tonemapping_fragment>', '#include <colorspace_fragment>', '}'].join('\n') });
      var geo = rings(R.q.sea); U.uStep.value = Math.max(geo.userData.step, .07); mesh = new T.Mesh(geo, m); mesh.frustumCulled = false; mesh.renderOrder = -1;
    }
    U.tS.value = sh; U.uHasS.value = sh ? 1 : 0; if (H.shore) U.uS.value.set(H.shore.x, H.shore.z, H.shore.sx, H.shore.sz); R.scene.add(mesh); H.mesh = mesh; H.look();
  };
  H.look = function () { var a = R.atmos; if (!a || !U) return; U.uDeep.value.copy(TW.col(a.sea.deep)); U.uShal.value.copy(TW.col(a.sea.shallow)); U.uFoam.value = a.sea.foam; if (H.swellTo == null) H.swellTo = a.sea.swell; };
  TW.on('atmos', function (a) { H.swellTo = a.sea.swell; H.look(); });
  H.clear = function () { if (mesh && mesh.parent) mesh.parent.remove(mesh); if (U && U.tS.value) { U.tS.value.dispose(); U.tS.value = null; } H.on = false; H.ridges.length = 0; H.sx = H.sz = 0; H.shore = null; H.swellTo = null; };
  H.update = function (dt) {
    if (!H.on) return; H.t += dt; if (H.swellTo != null) H.swell = M.damp(H.swell, H.swellTo, .5, dt); var c = R.camera.position; U.uT.value = H.t; U.uScr.value.set(H.sx, H.sz); for (var ri = 0; ri < 3; ri++) { var rd = H.ridges[ri]; if (rd) U.uRd.value[ri].set(rd.x, rd.z, rd.h, 1); else U.uRd.value[ri].set(0, 0, 0, 0); } U.uSwell.value = H.swell; U.uLevel.value = H.level; U.uC.value.set(c.x, 0, c.z); U.uRain.value = TW.FX.rain * (1 - TW.FX.roof);
    U.uAmb.value.copy(R.hemi.color).multiplyScalar(R.hemi.intensity * .42); U.uSunK.value = R.atmos ? R.atmos.sunI * .33 : 1;
  };
  H.waves = function () { return wv; };
})();
