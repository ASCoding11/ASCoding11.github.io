/*
 * See-through steelwork (RP.Lace): the webs of the big bridges' trusses, their hangers, stays and fences, drawn per pixel on flat strips.
 *
 * A bar thinner than a dot of the picture is the rule here, not the exception: built out of real bars such a web flickers and breaks up from three
 * hundred metres on, and it takes thousands of triangles. So a strip knows its pattern in metres and every dot gets the share of it that the bars
 * cover, worked out exactly, however far away it is: a net of single wires from close by, a fine grey veil from across the river. The strips are
 * blended over whatever is behind them, so two webs behind each other are darker than one. Chords, posts you can walk up to and everything thicker
 * than half a metre stay real (js/city/eastriver.js).
 *
 *   RP.Lace.pat({ c: '#hex', post: [every, wide, first], x: [run, rise, wide, ways, every], bar: [every, wide, first], fan: [along, up, every, wide, reach],
 *                 dep: how deep the bars are })                                                -> its number
 *       post  upright bars every so many metres along the strip · bar  level ones, by height · x  slanting ones that go `run` metres along while they rise
 *       `rise` (ways: 1 forwards, 2 backwards, 3 both) · fan  lines from one point (metres along, metres up) to feet every so many metres along the foot
 *       of the strip, as far as `reach` on both sides · c is the colour of the steel · near: from how many metres on it is there (closer by stand real bars
 *       of the same pattern, made by the bridge's near pieces: a strip fades in over the last third before that)
 *   RP.Lace.add(name, [{ pat, P: [[foot, top, along, up0, up1, new] ...] } ...])   one mesh: strips from stations, each with its foot and top in the world, how
 *       many metres along it lies and how high foot and top are over the line the pattern is measured from (new: the strip starts afresh here). A strip
 *       may lie flat or lean: "up" is then the way across it
 */
(function () {
  'use strict';
  var T = THREE, L = RP.Landmarks, MOST = 28, Z = RP.Lace = { list: [], pats: [], U: { uLP: { value: [] }, uLC: { value: [] } } }, mat = null, i; for (i = 0; i < MOST * 4; i++) Z.U.uLP.value.push(new T.Vector4()); for (i = 0; i < MOST; i++) Z.U.uLC.value.push(new T.Vector4());

  Z.pat = function (o) {
    var n = Z.pats.length, V = Z.U.uLP.value, p = o.post || [1, 0, 0], x = o.x || [0, 1, 0, 0, 1], b = o.bar || [1, 0, 0], f = o.fan || [0, 1, 1, 0, 0], c = RP.col(o.c || '#888888'); if (n >= MOST) { console.error('lace: too many patterns'); return 0; }
    V[n * 4].set(p[0], p[1], p[2] || 0, o.dep || 0); V[n * 4 + 1].set(x[0] / x[1], x[4] || x[0] || 1, x[2] * Math.sqrt(1 + x[0] * x[0] / x[1] / x[1]), x[3]); V[n * 4 + 2].set(b[0], b[1], b[2] || 0, f[4]); V[n * 4 + 3].set(f[0], f[1], f[2], f[3]); Z.U.uLC.value[n].set(c.r, c.g, c.b, o.near || 0); Z.pats.push(o); return n;
  };

  var GLSL = [
    'varying vec2 vLQ; varying vec3 vLN, vLT; flat varying int vLK; uniform vec4 uLP[' + MOST * 4 + ']; uniform vec4 uLC[' + MOST + '];',
    // how much of a dot px metres wide lines w wide, one every p metres, cover (the area under the comb between its two sides, so it holds at any distance)
    'float lcomb(float x, float p, float w){ float f = x / p; return floor(f) * w + min(fract(f) * p, w); }',
    'float lcov(float x, float p, float w, float px){ if (w <= 0.0) return 0.0; w = min(w, p); px = max(px, 1e-4); x += w * 0.5; return clamp((lcomb(x + px * 0.5, p, w) - lcomb(x - px * 0.5, p, w)) / px, 0.0, 1.0); }',
    'float lpx(float x){ return length(vec2(dFdx(x), dFdy(x))) * 1.1; }',
    'float lace(){ vec4 A = uLP[vLK * 4], B = uLP[vLK * 4 + 1], C = uLP[vLK * 4 + 2], F = uLP[vLK * 4 + 3]; vec2 q = vLQ; float o = 1.0;',
    // bars have depth: seen aslant they stand closer together
    '  vec3 dir = normalize(vFogDir), n = normalize(vLN), t = normalize(vLT); float face = max(abs(dot(dir, n)), 0.06), al = A.w * min(abs(dot(dir, t)) / face, 9.0), up = A.w * min(abs(dot(dir, cross(n, t))) / face, 9.0);',
    '  o *= 1.0 - lcov(q.x - A.z, A.x, A.y > 0.0 ? A.y + al : 0.0, lpx(q.x)); o *= 1.0 - lcov(q.y - C.z, C.x, C.y > 0.0 ? C.y + up : 0.0, lpx(q.y));',
    '  float a = q.x - q.y * B.x, b = q.x + q.y * B.x; if (mod(B.w, 2.0) > 0.5) o *= 1.0 - lcov(a, B.y, B.z + al * 0.8, lpx(a)); if (B.w > 1.5) o *= 1.0 - lcov(b, B.y, B.z + al * 0.8, lpx(b));',
    '  if (F.w > 0.0) { float k = F.y / max(F.y - q.y, 0.05), d = (q.x - F.x) * k; if (abs(d) < C.w + F.z * 0.4 && abs(d) > F.z * 0.6) o *= 1.0 - lcov(d, F.z, F.w * k * sqrt(1.0 + d * d / (F.y * F.y)), lpx(d)); }',
    '  float near = uLC[vLK].w; return (1.0 - o) * (near > 0.0 ? smoothstep(near * 0.65, near, length(vFogDir)) : 1.0); }'].join('\n');
  function material() {
    mat = new T.MeshStandardMaterial({ roughness: 0.75, metalness: 0, transparent: true, depthWrite: false, side: T.DoubleSide, forceSinglePass: true }); mat.name = 'lace'; mat.customProgramCacheKey = function () { return 'gb-lace'; };
    mat.onBeforeCompile = function (s) {
      Object.assign(s.uniforms, Z.U); s.vertexShader = 'attribute vec2 aQ; attribute vec3 aT; attribute float aK; varying vec2 vLQ; varying vec3 vLN, vLT; flat varying int vLK;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vLQ = aQ; vLN = normal; vLT = aT; vLK = int(aK + 0.5);');
      s.fragmentShader = s.fragmentShader.replace('#include <fog_pars_fragment>', '#include <fog_pars_fragment>\n' + GLSL).replace('#include <color_fragment>', 'float cover = lace(); if (cover < 0.004) discard; diffuseColor = vec4(uLC[vLK].rgb, cover);')
        // (bars have faces every way: the light on them is that of a side that looks at you and a little upward)
        .replace('#include <normal_fragment_maps>', '{ vec3 wn = normalize(vLN) * (dot(vLN, vFogDir) > 0.0 ? -1.0 : 1.0); normal = normalize((viewMatrix * vec4(normalize(wn + vec3(0.0, 0.45, 0.0)), 0.0)).xyz); }');
    };
    return mat;
  }

  Z.add = function (name, bands) {
    var P = [], N = [], A = [], Q = [], K = [], I = [], n = 0; bands.forEach(function (b) {
      b.P.forEach(function (s, i) {
        // which way it runs, and which way it faces
        var a = b.P[i && !s[5] ? i - 1 : i], c = b.P[i === b.P.length - 1 || b.P[i + 1][5] ? i : i + 1], t = L.norm([c[0][0] - a[0][0], c[0][1] - a[0][1], c[0][2] - a[0][2]]), v = [s[1][0] - s[0][0], s[1][1] - s[0][1], s[1][2] - s[0][2]], f = L.norm(L.cross(t, Math.hypot(v[0], v[1], v[2]) < 1e-3 ? [0, 1, 0] : v));
        [0, 1].forEach(function (e) { P.push(s[e][0], s[e][1], s[e][2]); N.push(f[0], f[1], f[2]); A.push(t[0], t[1], t[2]); Q.push(s[2], s[3 + e]); K.push(b.pat); });
        if (i && !s[5]) I.push(n - 2, n - 1, n + 1, n - 2, n + 1, n); n += 2;
      });
    });
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(N), 3)); g.setAttribute('aT', new T.BufferAttribute(new Float32Array(A), 3)); g.setAttribute('aQ', new T.BufferAttribute(new Float32Array(Q), 2)); g.setAttribute('aK', new T.BufferAttribute(new Float32Array(K), 1));
    g.setIndex(new T.BufferAttribute(n > 65535 ? new Uint32Array(I) : new Uint16Array(I), 1)); g.computeBoundingSphere(); var m = new T.Mesh(g, mat || material()); m.name = 'lace ' + name; m.matrixAutoUpdate = false; m.renderOrder = 3; m.receiveShadow = false; RP.R.scene.add(m); Z.list.push(m); return m;
  };
})();
