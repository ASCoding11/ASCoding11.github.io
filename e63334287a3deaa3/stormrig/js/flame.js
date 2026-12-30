/*
 * Small fires that burn in one place (SR.Flame): the smith's hearth, a boiler's grate. Tongues of flame that lick up out of the coals, tear off
 * and start again, each in its own time; no two alike, and none of them a ball. One draw for all fires of a place.
 *
 *   var f = SR.Flame([{ p: V, r: .2, h: .3, n: 9, k: 1 }, …])   p: the middle of the bed · r: how far from it they burn · h: how high · n: how many tongues · k: how strong
 *   f.mesh                      hang it into the level's root (which also frees it)
 *   f.set(i, k)                 fire i burns k times as strong and high (blown up: 2; out: 0)
 */
(function () {
  'use strict';
  var T = THREE, M = SR.M, F = SR.FX;
  SR.Flame = function (fires) {
    var g = new T.InstancedBufferGeometry(), a = [], b = [], n = 0, K = new Float32Array(8), i; for (i = 0; i < 8; i++) K[i] = i < fires.length ? (fires[i].k == null ? 1 : fires[i].k) : 0;
    g.setAttribute('position', new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    fires.forEach(function (f, q) {
      for (var i = 0; i < f.n; i++) {   // the tallest and widest in the middle
        var u = Math.sqrt((i + .3) / f.n), an = i * 2.4 + q, s = 1 - u * .55; a.push(f.p.x + Math.cos(an) * u * f.r, f.p.y - u * u * f.r * .22, f.p.z + Math.sin(an) * u * f.r * (f.flat || 1), (i * .618 + q * .37) % 1); b.push(f.h * .34 * (.75 + .5 * M.hash2(i, q)) * s, f.h * s * (.7 + .6 * M.hash2(q, i + 7)), q, 0); n++;
      }
    });
    g.setAttribute('aP', new T.InstancedBufferAttribute(new Float32Array(a), 4)); g.setAttribute('aS', new T.InstancedBufferAttribute(new Float32Array(b), 4)); g.instanceCount = n;
    var m = F.kit.blend(new T.ShaderMaterial({ side: T.DoubleSide, uniforms: F.kit.uni({ uT: F.time, uK: { value: K }, uFire: F.kit.fire }),
      vertexShader: ['attribute vec4 aP; attribute vec4 aS; uniform float uT; uniform float uK[8]; uniform sampler2D tNoise; varying vec3 vU; varying vec2 vS; varying vec3 vD;',
        // it stands up, turned to the eye, and leans toward it a little when looked at from above, or it would be a line
        'void main(){ float k = uK[int(aS.z + 0.5)], n = texture2D(tNoise, vec2(uT * 0.31 + aP.w * 7.0, aP.w * 3.7)).r; vec3 e = normalize(cameraPosition - aP.xyz); vec3 r = normalize(vec3(e.z, 0.0, -e.x) + vec3(1e-4, 0.0, 0.0)), up = normalize(mix(vec3(0.0, 1.0, 0.0), cross(e, r) * sign(cross(e, r).y), 0.45));',
        ' vec3 p = aP.xyz + r * position.x * aS.x * (0.7 + 0.3 * k) + up * position.y * aS.y * k * (0.55 + 0.9 * n); vU = vec3(position.xy, aP.w); vS = vec2(aS.x / max(0.01, aS.y), min(1.0, k)); vD = p - cameraPosition; gl_Position = k > 0.01 ? projectionMatrix * viewMatrix * vec4(p, 1.0) : vec4(2.0, 2.0, 2.0, 1.0); }'].join('\n'),
      fragmentShader: ['uniform float uT; uniform float uFire; uniform sampler2D tNoise; varying vec3 vU; varying vec2 vS; varying vec3 vD;', F.HAZE,
        'void main(){ float y = vU.y, t = uT * (0.85 + 0.4 * vU.z) + vU.z * 31.0; float n1 = texture2D(tNoise, vec2(vU.x * 0.11 + vU.z * 5.0, y * 0.20 - t * 0.42)).r - 0.5, n2 = texture2D(tNoise, vec2(vU.x * 0.27 - vU.z * 3.0, y * 0.46 - t * 0.78)).g - 0.5;',
        // the higher, the more it sways and the more of it has already torn off
        ' float x = vU.x + (n1 * 2.2 + n2 * 0.7) * y, w = 0.74 * pow(max(0.0, 1.0 - y), 0.62) * smoothstep(-0.10, 0.16, y); float b = 1.0 - abs(x) / max(w, 0.03) + n2 * 1.5 * y - smoothstep(0.35, 1.0, y) * (0.35 + n1);',
        ' float d = smoothstep(0.0, 0.55, b) * smoothstep(0.0, 0.10, y) * smoothstep(1.0, 0.80, y); if (d < 0.004) discard; float hot = smoothstep(0.35, 1.25, b + (0.45 - y) * 0.8);',
        // red where it is thin, orange in its body, yellow only in the heart; blue at the very foot, where the gas has not caught yet
        ' vec3 c = mix(vec3(0.85, 0.10, 0.008), vec3(1.55, 0.42, 0.035), smoothstep(0.05, 0.55, hot)); c = mix(c, vec3(2.1, 1.02, 0.22), smoothstep(0.55, 1.0, hot)); c = mix(vec3(0.05, 0.12, 0.42), c, smoothstep(0.02, 0.24, y + n2 * 0.12));',
        ' float o = d * (0.35 + 0.65 * vS.y) * (1.0 - hazeF(vD)); gl_FragColor = vec4(c * o * uFire, o * 0.30 * hot);', F.kit.OUT, '}'].join('\n') }));
    m.customProgramCacheKey = function () { return 'sr-flame'; }; var o = { mesh: new T.Mesh(g, m), set: function (i, k) { K[i] = k; } }; o.mesh.frustumCulled = false; o.mesh.renderOrder = 19; return o;
  };
})();
