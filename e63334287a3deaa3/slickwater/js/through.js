/*
 * Whoever stands between the camera and you turns see-through, so that a crowd never hides you: people only (trees and thin things do it on their own:
 * js/city/pool.js, RP.NEAR_FADE_GLSL). The card works it out for each person from where their head and feet are: closer than a metre to the camera they
 * are gone altogether; between camera and player they thin out, over most of a metre to each side, so that nobody flickers when the view swings. Somebody lying on the ground is in nobody's way.
 *
 *   RP.Through.on(material, crowd)   a person's material, after its own onBeforeCompile is set; crowd: the place comes from the batch (js/crowd.js)
 *   RP.Through.view(at)              js/camera.js, each frame with the camera behind you. at: what must stay in sight (your chest), null: nothing does (in
 *                                    a car: only those right before the camera go). RP.Through.off(): first person, a scope, scenes: everybody is there
 *   RP.Through.seen(feet, head)      the same sum on this side, 0 gone to 1 there; RP.Through.hold(actor) takes away what somebody more than half gone
 *                                    wears or holds (those are things of their own, not part of the body)
 */
(function () {
  'use strict';
  var T = THREE, H = RP.Through = { on: null }, U = { value: new T.Vector4(0, 0, 0, 0) }, HEAD = H.HEAD = 56;      // the player's chest, and how much all this counts (0: off); the head's number in everybody's skeleton

  var SUM = ['uniform vec4 uThrough; flat varying float vSeen;',
    'float seenAt(vec3 feet, vec3 head) {',
    '  vec3 c = cameraPosition; vec2 at = mix(feet.xz, head.xz, 0.6) - c.xz; float d = length(at), top = head.y + 0.22;',
    '  float me = 1.0 - smoothstep(0.25, 0.4, distance(feet.xz, uThrough.xz));',                                                     // (that is the player: only a camera pushed right up to them)
    '  float near = mix(1.0, smoothstep(mix(0.50, 0.40, me), mix(1.45, 0.66, me), d), 1.0 - smoothstep(0.25, 0.7, c.y - top));',
    '  vec2 way = uThrough.xz - c.xz; float l = max(length(way), 0.01), t = dot(at, way) / l, off = abs(at.x * way.y - at.y * way.x) / l, y = mix(c.y, uThrough.y, clamp(t / l, 0.0, 1.0));',
    '  float mid = smoothstep(-0.1, 0.6, t) * (1.0 - smoothstep(l - 1.5, l - 0.5, t)) * (1.0 - smoothstep(0.12, 0.98, off)) * (1.0 - smoothstep(0.0, 0.3, y - top)) * step(feet.y - 0.3, y);',
    '  return mix(1.0, min(near, 1.0 - 0.7 * mid), uThrough.w);',
    '}'].join('\n') + '\n';
  // (a dithered hole pattern, as everywhere else in the game: nothing has to be sorted, and shadows stay whole)
  var CUT = '\n if (vSeen < 0.99 && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) >= vSeen) discard;\n';

  H.on = function (m, crowd) {
    var was = m.onBeforeCompile, key = m.customProgramCacheKey;
    m.onBeforeCompile = function (sh, r) {
      was.call(this, sh, r); sh.uniforms.uThrough = U;
      sh.vertexShader = sh.vertexShader.replace('void main() {', SUM + 'void main() {').replace('#include <project_vertex>', ['#include <project_vertex>',
        crowd ? ' { vec3 f = (modelMatrix * batchingMatrix)[3].xyz; vSeen = uThrough.w > 0.0 && distance(f, cameraPosition) < 9.0 ? seenAt(f, f + vec3(0.0, 1.62, 0.0)) : 1.0; }' :
          ' { vec3 f = modelMatrix[3].xyz, h = f + vec3(0.0, 1.62, 0.0); vSeen = 1.0; if (uThrough.w > 0.0 && distance(f, cameraPosition) < 9.0) {\n#ifdef USE_SKINNING\n  h = (modelMatrix * (bindMatrixInverse * (getBoneMatrix(' + HEAD.toFixed(1) + ') * (bindMatrix * vec4(0.0, 1.62, 0.0, 1.0))))).xyz;\n#endif\n  vSeen = seenAt(f, h); } }'].join('\n'));
      sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'flat varying float vSeen;\nvoid main() {' + CUT);
    };
    m.customProgramCacheKey = function () { return key.call(this) + '-t'; }; return m;
  };

  H.view = function (at) { var c = RP.R.camera.position; if (at) U.value.set(at.x, at.y, at.z, 1); else U.value.set(c.x, c.y + 50, c.z, 1); };
  H.off = function () { U.value.w = 0; };

  function step(a, b, x) { x = (x - a) / (b - a); x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); }
  H.seen = function (f, h) {
    var u = U.value, c = RP.R.camera && RP.R.camera.position; if (!u.w || !c) return 1;   // (no camera: js/crowd.js is taking down how people walk. Somebody quick on New game was already in the street then, and the far crowd broke and was switched off)
    var ax = f.x * 0.4 + h.x * 0.6 - c.x, az = f.z * 0.4 + h.z * 0.6 - c.z, d = Math.hypot(ax, az), top = h.y + 0.22, me = 1 - step(0.25, 0.4, Math.hypot(f.x - u.x, f.z - u.z));
    var near = 1 - (1 - step(0.5 - 0.1 * me, 1.45 - 0.79 * me, d)) * (1 - step(0.25, 0.7, c.y - top)), wx = u.x - c.x, wz = u.z - c.z, l = Math.max(0.01, Math.hypot(wx, wz)), t = (ax * wx + az * wz) / l, off = Math.abs(ax * wz - az * wx) / l, k = Math.max(0, Math.min(1, t / l)), y = c.y + (u.y - c.y) * k;
    return Math.min(near, 1 - 0.7 * (y >= f.y - 0.3 ? step(-0.1, 0.6, t) * (1 - step(l - 1.5, l - 0.5, t)) * (1 - step(0.12, 0.98, off)) * (1 - step(0, 0.3, y - top)) : 0));
  };
  var _h = new T.Vector3();
  H.hold = function (a) {
    var gone = false, b = a.bones && a.bones.Head; if (b && U.value.w && !a.isPlayer) { _h.setFromMatrixPosition(b.matrixWorld); gone = H.seen(a.root.position, _h) < 0.5; }
    if (gone === !!a._thin) return;
    if (gone) { a._thin = []; a.root.traverse(function (o) { if (o.isMesh && !o.isSkinnedMesh && o.layers.mask) { a._thin.push([o, o.layers.mask]); o.layers.mask = 0; } }); }
    else { a._thin.forEach(function (q) { q[0].layers.mask = q[1]; }); a._thin = null; }
  };
})();
