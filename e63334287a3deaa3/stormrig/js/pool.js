/*
 * Water in a room (SR.Pool): the clear pool of the dive store, and the sea when it has come into the mine. What lies in it is seen through a surface that hardly
 * moves, bent by every ripple, and lost the sooner the more there is in the water. The surface mirrors the lamps and whatever stands in it or round it.
 *
 *   var w = SR.Pool({
 *     pts: [[x, z], …], y: its outline, and how high it stands (it may be moved: w.mesh.position.y); n: how fine the picture of its floor is (40)
 *     lamps: [{ p, col, k }],                              the ones to mirror
 *     box: [V, V], posts: [[x, z], …], top: 0, balls: []   a deck over it, its posts and how high they reach, round things: for the mirror image
 *     loss: [r, g, b], own: [r, g, b, k]                   how much light a metre of it takes; its own colour, and how fast that closes in
 *     live: 1                                              how lively its ripples are
 *     from: Vector4(x, z, k, reach)                        water comes in there: waves run out from it, and foam (k: 0 = not yet)
 *   })
 *   w.mesh               put it into the scene
 *   w.drop(x, z, k)      something falls in there: rings (k: 1 = a drip)
 *
 * On Medium and High it is given a picture of what is behind it (R.behind): that is what it bends, and where it looks for what it mirrors. Low has none: there the
 * surface is laid over the bed as it is, and mirrors the light of the room, the lamps, and the deck.
 */
(function () {
  'use strict';
  var T = THREE, M = SR.M, R = SR.R, W = SR.W, F = SR.FX, V4 = T.Vector4, V3 = T.Vector3;
  function code(o, ND, NP, NB, NL) {
    var far = R.q.fx >= 1 ? 20 : 12; return ['varying vec3 vP; uniform mat4 projectionMatrix; uniform float uT; uniform float uRef; uniform sampler2D tR; uniform sampler2D tD; uniform sampler2D tCol; uniform sampler2D tNoise;',
      'uniform vec4 uB; uniform vec2 uFl; uniform vec4 uDrop[' + ND + ']; uniform vec3 uLoss; uniform vec4 uOwn; uniform float uLive; uniform vec4 uFrom;', NL ? 'uniform vec4 uLamp[' + NL + ']; uniform vec3 uLampC[' + NL + '];' : '', F.HAZE, F.kit.SEE, F.kit.ROOM,
      'vec3 lit(vec3 p){ if (uVolO.w < 0.5) return vec3(0.1); vec3 b = texture(tVolA, (p - uVolO.xyz) * uVolS).rgb; return b * b * 4.0 * uVolK; }',
      'float deep(vec2 p){ return vP.y - uFl.x - texture2D(tD, (p - uB.xy) * uB.zw).r * uFl.y; }',
      'float far(vec2 u){ return uDep.x * uDep.y / (uDep.y - texture2D(tDep, u).r * (uDep.y - uDep.x)); }',
      'vec4 eye(vec4 p){ return projectionMatrix * (viewMatrix * p); }',
      'vec2 rip(vec2 p, float c, float s, float k, vec2 go){ vec2 g = texture2D(tR, vec2(c * p.x - s * p.y, s * p.x + c * p.y) * k + go).rg - 0.5; return vec2(c * g.x + s * g.y, c * g.y - s * g.x); }',
      // ---- what is on the picture already, mirrored: the way the light came is walked back until it goes behind something. a: how sure it is
      'vec4 seen(vec3 p, vec3 d){ vec4 c0 = eye(vec4(p, 1.0)), c1 = eye(vec4(d, 0.0)); float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), t0 = 0.0;',
      ' for (int i = 0; i < ' + far + '; i++) { float t = 34.0 * pow((float(i) + 0.25 + 0.75 * j) / ' + far + '.0, 2.0); vec4 c = c0 + c1 * t; if (c.w < 0.2) break; vec2 u = c.xy / c.w * 0.5 + 0.5; if (u.x < 0.0 || u.x > 1.0 || u.y < 0.0 || u.y > 1.0) break; float gap = c.w - far(u);',
      '  if (gap > 0.0 && gap < 0.4 + (t - t0) * 1.6) { float a = t0, b = t; for (int k = 0; k < 4; k++) { float m = 0.5 * (a + b); c = c0 + c1 * m; if (c.w > far(c.xy / c.w * 0.5 + 0.5)) b = m; else a = m; } c = c0 + c1 * b; u = c.xy / c.w * 0.5 + 0.5; vec3 m = min(texture2D(tCol, u).rgb, vec3(4.0)); return vec4(mix(vec3(dot(m, vec3(0.30, 0.55, 0.15))), m, ' + (o.from ? '0.5' : '1.0') + '), smoothstep(0.0, 0.07, min(u.x, 1.0 - u.x)) * smoothstep(0.0, 0.12, 1.0 - u.y)); } t0 = t; }',
      ' return vec4(0.0); }',
      // ---- what the surface shows of the room: rock and lamplight far off; what stands over it; the lamps themselves
      o.box ? 'uniform vec3 uJ0; uniform vec3 uJ1; uniform float uTop; uniform vec2 uPost[' + NP + ']; uniform vec4 uBall[' + NB + '];' : '',
      'vec3 mirror(vec3 p, vec3 d, bool look){ vec4 s0 = look ? seen(p, d) : vec4(0.0); vec3 c = vec3(0.0); if (s0.a < 1.0) { c = (lit(p + d * 2.4) * 0.4 + lit(p + d * ' + (o.away || 6).toFixed(1) + ') * 0.6) * vec3(0.30, 0.25, 0.20) * (0.55 + 0.9 * texture2D(tNoise, (p.xz + d.xz * 7.0) * 0.09 + d.y * 0.6).g); } c = mix(c, s0.rgb, s0.a); float t = 1e3;'].concat(!o.box ? [] : [
      ' { vec3 a = (uJ0 - p) / d, b = (uJ1 - p) / d, lo = min(a, b), hi = max(a, b); float t0 = max(lo.x, max(lo.y, lo.z)), t1 = min(hi.x, min(hi.y, hi.z)); if (t1 > max(t0, 0.0)) { t = max(t0, 0.02); vec3 q = p + d * t; c = vec3(0.15, 0.10, 0.062) * lit(q - d * 0.35) * (0.55 + 0.45 * step(0.06, fract((q.x - uJ0.x) / 0.29))); } }',
      ' float A = dot(d.xz, d.xz); for (int i = 0; i < ' + NP + '; i++) { vec2 o = p.xz - uPost[i]; float B = dot(o, d.xz), D = B * B - A * (dot(o, o) - 0.0081); if (D > 0.0) { float s = (-B - sqrt(D)) / A; if (s > 0.0 && s < t && p.y + d.y * s < uTop) { t = s; c = vec3(0.12, 0.085, 0.055) * lit(p + d * (s - 0.3)); } } }',
      ' for (int i = 0; i < ' + NB + '; i++) { vec3 o = p - uBall[i].xyz; float B = dot(o, d), D = B * B - dot(o, o) + uBall[i].w * uBall[i].w; if (D > 0.0) { float s = -B - sqrt(D); if (s > 0.0 && s < t) { t = s; vec3 q = p + d * s; c = vec3(0.62, 0.15, 0.045) * lit(q - d * 0.4) * (0.55 + 0.45 * (q.y - uBall[i].y) / uBall[i].w); } } }']).concat([
      NL ? ' for (int i = 0; i < ' + NL + '; i++) { vec3 l = uLamp[i].xyz - p; float L = length(l), q = 1.0 - dot(d, l / L), r = 0.011 / (L * L); if (L < t) c += uLampC[i] * uLamp[i].w * uVolK * (7.0 * smoothstep(r * 1.6, r * 0.5, q) + 0.75 * exp(-q * 260.0) + 0.07 * exp(-q * 26.0)); }' : '',
      ' return c; }',

      'void main(){ vec3 dv = vP - cameraPosition; float dist = length(dv); vec3 v = -dv / dist; float near = 1.0 - smoothstep(9.0, 30.0, dist), foam = 0.0; bool bent = uRef > 0.5 && uDep.y > 0.5;',
      ' vec2 sl = (rip(vP.xz, 0.89, 0.45, 0.57, -vec2(0.018, 0.041) * uT * uLive) * 0.085 * near + rip(vP.xz, 0.97, -0.24, 0.16, -vec2(-0.007, 0.022) * uT * uLive) * 0.13 + rip(vP.xz, 0.3, 0.95, 0.31, vec2(0.013, 0.016) * uT * uLive) * 0.07) * uLive;',
      ' for (int i = 0; i < ' + ND + '; i++) { float t = uT - uDrop[i].z; if (t < 0.0 || t > 5.0) continue; vec2 e = vP.xz - uDrop[i].xy; float r = length(e), k = min(1.7, uDrop[i].w), w = r - t * 0.55, L = 0.10 + 0.05 * k + 0.02 * t; sl += e / max(r, 0.02) * cos(w * 6.2832 / L) * exp(-w * w / (L * L * (1.3 + t))) * 0.30 * k * exp(-t * 1.05) * smoothstep(0.0, 0.10, r) / (1.0 + r * 0.7); }']).concat(!o.from ? [] : [
      // ---- water coming in: waves run out from there, and what it was beaten to rides on them
      ' vec2 fe = vP.xz - uFrom.xy; float fr0 = length(fe), fk = uFrom.z * exp(-fr0 / uFrom.w); vec2 fd = fe / max(fr0, 0.4); float pn = texture2D(tNoise, vP.xz * 0.043 + fd * 0.1).r * 9.0;',
      ' sl += fd * fk * (cos(2.9 * fr0 - 5.3 * uT + pn) * 0.16 + (cos(5.6 * fr0 - 7.4 * uT + pn * 1.7) * 0.13 + cos(10.3 * fr0 - 10.0 * uT + pn * 2.9) * 0.10) * near);',
      ' { float g0 = fract(uT * 0.31), g1 = fract(uT * 0.31 + 0.5), go = 3.4 / (1.0 + 0.09 * fr0); vec4 l0 = texture2D(tR, (vP.xz - fd * go * g0) * 0.21), l1 = texture2D(tR, (vP.xz - fd * go * g1) * 0.21 + 0.37); float lace = mix(l0.a, l1.a, abs(g0 * 2.0 - 1.0)) * 0.72 + texture2D(tR, (vP.xz - fd * go * g0) * 0.63).a * 0.34 * near, big = texture2D(tNoise, vP.xz * 0.031 - fd * uT * 0.004).r;',
      '  float cov = uFrom.z * (1.15 * exp(-fr0 * fr0 / 16.0) + 0.62 * exp(-fr0 / uFrom.w) + 0.55 * smoothstep(0.44, 0.70, big)); foam = smoothstep(1.02 - cov * 0.62, 1.30 - cov * 0.62, lace); }']).concat([
      ' vec3 n = normalize(vec3(sl.x, 1.0, sl.y)); float nv = max(dot(n, v), 0.03), fr = 0.02 + 0.98 * pow(1.0 - nv, 5.0); vec3 rd = reflect(-v, n); rd.y = abs(rd.y) + 0.015; vec3 refl = mirror(vP, normalize(rd), bent);',
      // ---- how far one looks through water, and where that ends
      ' float D0 = max(deep(vP.xz), 0.0), vy = max(v.y, 0.09), L = 0.5 * (D0 + max(deep(vP.xz - v.xz * (D0 / vy)), 0.0)) / vy; vec2 uv = gl_FragCoord.xy * uDep.zw; float zv = -(viewMatrix * vec4(vP, 1.0)).z, ca = zv / dist; vec3 bed = vec3(0.0), rf = refract(-v, n, 0.752);',
      ' if (uDep.y > 0.5) L = max(0.0, (far(uv) - zv) / ca);', o.from ? ' if (uDep.y > 0.5) foam = max(foam, uFrom.z * smoothstep(0.17, 0.0, L * v.y + 0.45 * (0.5 - texture2D(tR, vP.xz * 0.8 + 0.02 * uT).a)) * 0.45 * (0.25 + 0.75 * smoothstep(0.15, 0.55, deep(vP.xz))));' : '',
      ' if (bent) { float dy = min(L * v.y, 3.0); vec3 b0 = refract(-v, vec3(0.0, 1.0, 0.0), 0.752); vec4 c1 = eye(vec4(vP + rf * (dy / max(-rf.y, 0.3)), 1.0)), c0 = eye(vec4(vP + b0 * (dy / max(-b0.y, 0.3)), 1.0)); vec2 u2 = clamp(uv + (c1.xy / c1.w - c0.xy / c0.w) * 0.5, 0.002, 0.998); float z2 = far(u2); if (z2 > zv + 0.03) { uv = u2; L = (z2 - zv) / ca; } bed = texture2D(tCol, uv).rgb; }',
      ' vec3 at = vP - v * L; float cs = 0.0;']).concat(o.from ? [] : [
      // ---- light the ripples have gathered, wandering over the bed
      ' { float bd = clamp((vP.y - at.y) * 0.8, 0.0, 1.0); vec2 q = (at.xz + at.y * vec2(0.55, 0.42)) * 1.75; vec2 qw = (texture2D(tNoise, q * 0.11 + vec2(0.006, -0.004) * uT).rg - 0.5) * 0.5; float c1 = texture2D(tNoise, (q + qw) * 0.121 + vec2(0.0062, 0.0085) * uT).r, c2 = texture2D(tNoise, (q.yx - qw) * 0.137 - vec2(0.0078, 0.0051) * uT).r, c3 = texture2D(tNoise, (q.yx + qw) * 0.23 + vec2(0.0095, -0.0071) * uT).r, w1 = max(0.0, 1.0 - abs(c1 - c2) * 7.0), w2 = max(0.0, 1.0 - abs(c2 - c3) * 6.0); cs = (w1 * w1 + 0.7 * w2 * w2) * bd; }']).concat([
      ' vec3 Tr = exp(-L * uLoss), in0 = vP - v * min(L, 3.0) * 0.55 - vec3(0.0, 0.12, 0.0), gl = ' + (o.from ? 'room(vP + vec3(0.0, 0.25, 0.0)) * 1.5; gl = mix(gl, vec3(dot(gl, vec3(0.30, 0.50, 0.20))), 0.45); if (uHL.w > 0.0) { vec3 h = vP - uHL.xyz; float r2 = dot(h, h) + 1e-4; gl += vec3(1.0, 0.90, 0.70) * uHL.w * 2.4 * smoothstep(uHD.w - 0.01, uHD.w + 0.09, dot(h, uHD.xyz) / sqrt(r2)) / (1.0 + r2 * 0.05); }' : 'lit(in0);') + ' vec3 sc = gl * uOwn.rgb * (1.0 - exp(-uOwn.w * L)); float a; vec3 col;',
      ' if (bent) { col = mix(bed * Tr * (0.86 + 0.95 * cs) + sc, refl, fr); a = 1.0; } else { float k = (Tr.r + Tr.g * 2.0 + Tr.b) * 0.25; a = 1.0 - (1.0 - fr) * k; col = mix(sc + lit(at + vec3(0.0, 0.25, 0.0)) * vec3(0.06, 0.13, 0.11) * cs * k * 0.7, refl, fr); }',
      o.from ? ' foam = clamp(foam, 0.0, 0.92); col = mix(col, vec3(0.62, 0.68, 0.68) * gl * (0.8 + 0.5 * n.x), foam); a = max(a, foam);' : '',
      ' float hz = hazeF(dv); col = mix(col, hazeC(dv) * a, hz); gl_FragColor = vec4(col, a);', '#ifdef TONE_MAPPING', F.kit.OUT.replace('#if defined( TONE_MAPPING )', '#if 1'), '#endif', '}']).join('\n');
  }
  SR.Pool = function (o) {
    var s = new T.Shape(), x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9, i, j, n = o.n || 40, Y = o.y, posts = o.posts || [], balls = o.balls || [], lamps = o.lamps || [], ND = o.drops || 6;
    o.pts.forEach(function (p, k) { k ? s.lineTo(p[0], -p[1]) : s.moveTo(p[0], -p[1]); x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); });
    // its floor, one small picture: from low, 3 m up
    var d = new Uint8Array(n * n), f = {}, low = Y - 3 + (o.up || 0); for (j = 0; j < n; j++) for (i = 0; i < n; i++) d[j * n + i] = M.sat((W.floor(x0 + (i + .5) / n * (x1 - x0), Y - .2, z0 + (j + .5) / n * (z1 - z0), f).y - low) / 3) * 255;
    var tD = new T.DataTexture(d, n, n, T.RedFormat); tD.magFilter = tD.minFilter = T.LinearFilter; tD.unpackAlignment = 1; tD.needsUpdate = true;
    var drops = []; for (i = 0; i < ND; i++) drops.push(new V4(0, 0, -99, 0)); var own = o.own || [.055, .075, .068, .40], loss = o.loss || [.46, .085, .13];
    var U = F.kit.uni(Object.assign({ uT: F.time, tR: { value: SR.Water.picture() }, tD: { value: tD }, uB: { value: new V4(x0, z0, 1 / (x1 - x0), 1 / (z1 - z0)) }, uFl: { value: new T.Vector2(low, 3) }, uDrop: { value: drops }, uRef: { value: 0 }, uLive: { value: o.live || 1 }, uFrom: { value: o.from || new V4() }, uLoss: { value: new V3().fromArray(loss) }, uOwn: { value: new V4().fromArray(own) },
      uLamp: { value: lamps.map(function (l) { return new V4().fromArray(l.p.concat(l.k)); }) }, uLampC: { value: lamps.map(function (l) { return new V3().fromArray(l.col); }) }, uBall: { value: balls }, uPost: { value: posts.map(function (p) { return new T.Vector2(p[0], p[1]); }) }, uTop: { value: o.top || 0 }, uJ0: { value: o.box && o.box[0] }, uJ1: { value: o.box && o.box[1] } }, F.kit.room, R.vol));
    var m = F.kit.blend(new T.ShaderMaterial({ uniforms: U, vertexShader: 'varying vec3 vP; void main(){ vP = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }', fragmentShader: code(o, ND, posts.length, balls.length, lamps.length) }));
    var g = new T.ShapeGeometry(s).rotateX(-Math.PI / 2), mesh = new T.Mesh(g, m), at = 0; mesh.position.y = Y; mesh.renderOrder = -5; if (R.glass) R.glass(true);
    mesh.onBeforeRender = function (r, sc, cam) { var c = cam.position; U.uRef.value = R.behind && Math.hypot(Math.max(x0 - c.x, 0, c.x - x1), Math.max(z0 - c.z, 0, c.z - z1)) < 24 && R.behind(r, cam) ? 1 : 0; };
    m.addEventListener('dispose', function () { tD.dispose(); if (R.glass) R.glass(false); });
    return { mesh: mesh, u: U, drop: function (x, z, k) { if (x < x0 || x > x1 || z < z0 || z > z1) return; drops[at].set(x, z, F.time.value, k || 1); at = (at + 1) % ND; }, holds: function (x, z) { return x > x0 && x < x1 && z > z0 && z < z1 && low + d[Math.floor((z - z0) / (z1 - z0) * n) * n + Math.floor((x - x0) / (x1 - x0) * n)] / 85 < mesh.position.y - .28; } };
  };
})();
