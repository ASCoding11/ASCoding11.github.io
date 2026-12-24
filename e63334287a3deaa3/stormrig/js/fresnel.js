/*
 * The great lens of the Penny Light (SR.Fresnel): rings of cut glass, taller than a person, round one small lamp. Two of its sides are bull's-eyes, back
 * to back, and throw the two beams; between them plain level rings show the lamp as a standing bar of light. It turns with the beams, so every ring
 * glitters as it goes by, and whoever a beam sweeps over sees the whole glass flare. With the lamp out it is dark green glass that mirrors the sky.
 *
 *   var g = SR.Fresnel(lantern)     lantern: the lantern room (a group; its floor is y 0). The plain lamp it came with is taken out of its mesh
 *   g.draw(turn, k)                 where the beams point just now, and how strongly the lamp burns (0..1)
 */
(function () {
  'use strict';
  var T = THREE, R = SR.R, HC = 2.42;   // the height of the lamp's flame
  var LOOK = ['varying vec3 vLn; varying vec3 vLe; uniform mat3 normalMatrix; uniform float uLamp; vec3 lensGlow = vec3(0.0);',
    // p: a point of the glass seen from the flame, e: the way to the eye, both in the lens's own turning space. Gives the slope of the cut (metal in w: 1 is brass)
    'vec4 lensCut(vec3 p, vec3 e){',
    ' if (p.z < 0.0) { p.xz = -p.xz; e.xz = -e.xz; } float an = atan(p.x, p.z), ea = atan(e.x, e.z), bull = step(abs(an), 1.05), rib = 1.0 - smoothstep(0.020, 0.032, abs(abs(an) - 1.05)); rib = max(rib, step(1.17, abs(p.y)));',
    ' vec2 q = vec2(an * 1.12 * bull, p.y), er = vec2(e.x, e.y + 0.035); float r = max(length(q), 0.001), W = 0.082, C = 0.19 * bull; vec2 rd = q / r; float t = max(0.0, r - C) / W, f = fract(t), fw = fwidth(t), fine = 1.0 - smoothstep(0.25, 0.9, fw), disc = bull * (1.0 - step(C, r));',
    // each ring is a wedge: a long face that bends the light, and a short step back to the next
    ' float stepK = smoothstep(0.80, 0.86, f) * (1.0 - smoothstep(0.96, 1.0, f)), groove = 1.0 - smoothstep(0.0, 0.07 + fw, min(f, 1.0 - f)); stepK *= 1.0 - disc; groove *= 1.0 - disc; float tilt = mix(0.16 + r * 0.34 + (f - 0.5) * 0.30, -1.1, stepK) * fine; if (disc > 0.5) tilt = -r * 2.2;',
    // the lamp, as this ring shows it: all of it when the eye stands in the beam, a sliver that slides across the ring when it stands beside it
    ' float s = (f - 0.5) * fine, ed = dot(er, rd), et = dot(er, vec2(-rd.y, rd.x)), front = smoothstep(0.0, 0.3, e.z);',
    ' float beam = front * exp(-(ed + s * 0.05) * (ed + s * 0.05) * 95.0 - et * et * 95.0), sl = ed * 0.55 + s * 0.42, ghost = front * exp(-sl * sl * 900.0) * exp(-et * et * 7.0) * 0.75 * fine;',
    ' if (disc > 0.5) ghost = front * exp(-dot(er * 0.55 - q, er * 0.55 - q) * 260.0);',
    ' float da = an - ea; da -= 6.28318 * floor(da / 6.28318 + 0.5); float bar = exp(-da * da * 95.0) * smoothstep(0.62, 0.10, abs(e.y + s * 0.5)) * (1.0 - 0.85 * groove), near = exp(-da * da * 2.6) * exp(-(p.y - e.y * 1.1) * (p.y - e.y * 1.1) * 0.9);',
    ' float k = mix(bar * 1.5, beam * 2.6 + ghost, bull); vec3 warm = vec3(1.0, 0.52, 0.17), hot = vec3(1.0, 0.80, 0.48);',
    ' lensGlow = (hot * k * 5.0 * (1.0 - 0.6 * groove) + warm * (0.26 + 1.7 * near) * (0.40 + 1.5 * stepK) * (1.0 - 0.75 * groove)) * (1.0 - rib) + warm * rib * 0.10; lensGlow *= uLamp;',
    ' return vec4(rd * tilt * (1.0 - rib), bull, rib); }'].join('\n');
  function glass() {
    var u = { value: 0 }, m = new T.MeshStandardMaterial({ color: 0xffffff, roughness: .13, metalness: 0 }); m.envMapIntensity = .95; m.userData.lamp = u;
    m.onBeforeCompile = function (sh) {
      R.light(sh); sh.uniforms.uLamp = u;
      sh.vertexShader = 'varying vec3 vLn; varying vec3 vLe;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vLn = position; vLe = transpose( mat3( modelMatrix ) ) * ( cameraPosition - ( modelMatrix * vec4( position, 1.0 ) ).xyz );');
      sh.fragmentShader = LOOK + '\n' + sh.fragmentShader
        .replace('#include <map_fragment>', ' vec3 lp = vLn - vec3( 0.0, ' + HC.toFixed(2) + ', 0.0 ); vec4 cut = lensCut( lp, normalize( vLe ) ); diffuseColor.rgb = mix( vec3( 0.012, 0.034, 0.030 ), vec3( 0.42, 0.24, 0.085 ), cut.w );')
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix( 0.13, 0.36, cut.w );').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = cut.w * 0.85;')
        // the cut's slope, round the glass and up it
        .replace('#include <normal_fragment_maps>', 'normal = normalize( normal + normalMatrix * ( normalize( vec3( lp.z, 0.0, - lp.x ) ) * cut.x + vec3( 0.0, cut.y, 0.0 ) ) );')
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += lensGlow;');
    };
    m.customProgramCacheKey = function () { return 'sr-fresnel'; }; return m;
  }
  function shape() {
    var P = [[.46, 1.20], [.80, 1.23], [.86, 1.27], [.97, 1.50], [1.04, 1.74], [1.09, 2.0], [1.12, 2.42], [1.09, 2.84], [1.04, 3.10], [.97, 3.34], [.86, 3.57], [.80, 3.61], [.34, 3.70], [0, 3.71]], N = R.q.detail === 0 ? 28 : 44, v = [], ix = [], i, j; for (i = 0; i <= N; i++) for (j = 0; j < P.length; j++) { var a = i / N * 6.28318; v.push(Math.sin(a) * P[j][0], P[j][1], Math.cos(a) * P[j][0]); if (i < N && j < P.length - 1) { var o = i * P.length + j, q = o + P.length; ix.push(o, q, o + 1, o + 1, q, q + 1); } }
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setIndex(ix); g.computeVertexNormals(); var n = g.attributes.normal, L = P.length; for (j = 0; j < L; j++) for (i = 0; i < 2; i++) { var e = N * i * L + j, r = Math.hypot(n.getX(e), n.getZ(e)); n.setXYZ(e, 0, n.getY(e), r || .001); } n.needsUpdate = true; g.normalizeNormals(); return g;
  }
  SR.Fresnel = function (lantern) {
    // the plain lamp of the world file goes: all of it glows, and nothing else in there does
    lantern.traverse(function (m) { if (!m.isMesh || !m.geometry.attributes._mat || !m.geometry.index) return; var ix = m.geometry.index, mt = m.geometry.attributes._mat, out = []; for (var i = 0; i < ix.count; i += 3) if (mt.getZ(ix.getX(i)) < .2) out.push(ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)); if (out.length < ix.count) m.geometry.setIndex(out); });
    var g = new T.Mesh(shape(), glass()); g.name = 'fresnel'; lantern.add(g);
    return { mesh: g, draw: function (turn, k) { g.rotation.y = turn; g.material.userData.lamp.value = k; } };
  };
})();
