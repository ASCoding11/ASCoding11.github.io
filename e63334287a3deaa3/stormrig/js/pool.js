/*
 * A still pool with a lit floor under it (SR.Pool): clear water. What lies in it is seen through a surface that hardly moves, bent by every ripple, greener the more
 * water it is seen through, with the light playing over the bed; and the surface mirrors the lamps and whatever stands in or over it.
 *
 *   var w = SR.Pool({ pts: [[x, z], …], y: height of the surface, lamps: [{ p, col, k }], box: [V, V] (a deck over it), posts: [[x, z], …] up to top, balls: [V4 …] })
 *   w.mesh               put it into the scene
 *   w.drop(x, z, k)      something falls in there: rings (k: 1 = a drip)
 *
 * On Medium and High it is given a picture of what is behind it (R.behind) and bends that. Low has none: there the surface is laid over the bed as it is.
 */
(function () {
  'use strict';
  var T = THREE, M = SR.M, R = SR.R, W = SR.W, F = SR.FX, ND = 6, NP = 10, V4 = T.Vector4, V3 = T.Vector3;
  SR.Pool = function (o) {
    var s = new T.Shape(), x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9, i, j, n = 40, Y = o.y; o.pts.forEach(function (p, k) { k ? s.lineTo(p[0], -p[1]) : s.moveTo(p[0], -p[1]); x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); });
    // how deep it is, one small picture
    var d = new Uint8Array(n * n), f = {}; for (j = 0; j < n; j++) for (i = 0; i < n; i++) d[j * n + i] = M.sat((Y - W.floor(x0 + (i + .5) / n * (x1 - x0), Y - .2, z0 + (j + .5) / n * (z1 - z0), f).y) / 3) * 255;
    var tD = new T.DataTexture(d, n, n, T.RedFormat); tD.magFilter = tD.minFilter = T.LinearFilter; tD.unpackAlignment = 1; tD.needsUpdate = true;
    var drops = [], post = [], lamp = [], lampC = [], balls = []; for (i = 0; i < ND; i++) drops.push(new V4(0, 0, -99, 0)); for (i = 0; i < NP; i++) { var p = (o.posts || [])[i]; post.push(new T.Vector2(p ? p[0] : 0, p ? p[1] : 1e4)); }
    for (i = 0; i < 3; i++) { var l = (o.lamps || [])[i]; lamp.push(new V4().fromArray(l ? l.p.concat(l.k) : [0, 0, 0, 0])); lampC.push(l ? new V3().fromArray(l.col) : new V3()); balls.push((o.balls || [])[i] || new V4(0, -99, 0, .01)); }
    var U = F.kit.uni({ uT: F.time, tR: { value: SR.Water.picture() }, tD: { value: tD }, uB: { value: new V4(x0, z0, 1 / (x1 - x0), 1 / (z1 - z0)) }, uDrop: { value: drops }, uLamp: { value: lamp }, uLampC: { value: lampC }, uBall: { value: balls }, uPost: { value: post }, uTop: { value: o.top || 0 }, uJ0: { value: o.box ? o.box[0] : new V3(0, -99, 0) }, uJ1: { value: o.box ? o.box[1] : new V3(0, -99, 0) }, uRef: { value: 0 },
      tVolA: R.vol.tVolA, uVolO: R.vol.uVolO, uVolS: R.vol.uVolS, uVolK: R.vol.uVolK });
    var m = F.kit.blend(new T.ShaderMaterial({ uniforms: U, vertexShader: 'varying vec3 vP; void main(){ vP = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }',
      fragmentShader: ['varying vec3 vP; uniform mat4 projectionMatrix; uniform float uT; uniform float uRef; uniform float uTop; uniform sampler2D tR; uniform sampler2D tD; uniform sampler2D tCol; uniform sampler2D tNoise; uniform vec4 uB; uniform vec4 uDrop[' + ND + ']; uniform vec4 uLamp[3]; uniform vec3 uLampC[3]; uniform vec4 uBall[3]; uniform vec2 uPost[' + NP + ']; uniform vec3 uJ0; uniform vec3 uJ1;',
        'uniform highp sampler3D tVolA; uniform vec4 uVolO; uniform vec3 uVolS; uniform float uVolK;', F.HAZE, F.kit.SEE,
        'vec3 lit(vec3 p){ if (uVolO.w < 0.5) return vec3(0.1); vec3 b = texture(tVolA, (p - uVolO.xyz) * uVolS).rgb; return b * b * 4.0 * uVolK; }',
        'float deep(vec2 p){ return texture2D(tD, (p - uB.xy) * uB.zw).r * 3.0; }',
        'float far(vec2 u){ return uDep.x * uDep.y / (uDep.y - texture2D(tDep, u).r * (uDep.y - uDep.x)); }',
        'vec2 rip(vec2 p, float c, float s, float k, vec2 go){ vec2 g = texture2D(tR, vec2(c * p.x - s * p.y, s * p.x + c * p.y) * k + go).rg - 0.5; return vec2(c * g.x + s * g.y, c * g.y - s * g.x); }',
        // what the surface shows of the room: rock and lamplight far off, the jetty and its posts, the helmets on the rack, the lamps themselves
        'vec3 mirror(vec3 p, vec3 d){ vec3 c = (lit(p + d * 2.0) * 0.4 + lit(p + d * 5.5) * 0.6) * vec3(0.30, 0.25, 0.20); float t = 1e3; vec3 a = (uJ0 - p) / d, b = (uJ1 - p) / d, lo = min(a, b), hi = max(a, b); float t0 = max(lo.x, max(lo.y, lo.z)), t1 = min(hi.x, min(hi.y, hi.z));',
        ' if (t1 > max(t0, 0.0)) { t = max(t0, 0.02); vec3 q = p + d * t; c = vec3(0.15, 0.10, 0.062) * lit(q - d * 0.35) * (0.55 + 0.45 * step(0.06, fract((q.x - uJ0.x) / 0.29))); }',
        ' float A = dot(d.xz, d.xz); for (int i = 0; i < ' + NP + '; i++) { vec2 o = p.xz - uPost[i]; float B = dot(o, d.xz), D = B * B - A * (dot(o, o) - 0.0081); if (D > 0.0) { float s = (-B - sqrt(D)) / A; if (s > 0.0 && s < t && p.y + d.y * s < uTop) { t = s; c = vec3(0.12, 0.085, 0.055) * lit(p + d * (s - 0.3)); } } }',
        ' for (int i = 0; i < 3; i++) { vec3 o = p - uBall[i].xyz; float B = dot(o, d), D = B * B - dot(o, o) + uBall[i].w * uBall[i].w; if (D > 0.0) { float s = -B - sqrt(D); if (s > 0.0 && s < t) { t = s; vec3 q = p + d * s; c = vec3(0.62, 0.15, 0.045) * lit(q - d * 0.4) * (0.55 + 0.45 * (q.y - uBall[i].y) / uBall[i].w); } } }',
        ' for (int i = 0; i < 3; i++) if (uLamp[i].w > 0.0) { vec3 l = uLamp[i].xyz - p; float L = length(l), q = 1.0 - dot(d, l / L), r = 0.011 / (L * L); if (L < t) c += uLampC[i] * uLamp[i].w * uVolK * (7.0 * smoothstep(r * 1.6, r * 0.5, q) + 0.75 * exp(-q * 260.0) + 0.07 * exp(-q * 26.0)); }',
        ' return c; }',
        'void main(){ vec3 dv = vP - cameraPosition; float dist = length(dv); vec3 v = -dv / dist; float near = 1.0 - smoothstep(9.0, 30.0, dist);',
        ' vec2 sl = rip(vP.xz, 0.89, 0.45, 0.57, -vec2(0.018, 0.041) * uT) * 0.085 * near + rip(vP.xz, 0.97, -0.24, 0.16, -vec2(-0.007, 0.022) * uT) * 0.13 + rip(vP.xz, 0.3, 0.95, 0.31, vec2(0.013, 0.016) * uT) * 0.07;',
        ' for (int i = 0; i < ' + ND + '; i++) { float t = uT - uDrop[i].z; if (t < 0.0 || t > 5.0) continue; vec2 e = vP.xz - uDrop[i].xy; float r = length(e), k = min(1.7, uDrop[i].w), w = r - t * 0.55, L = 0.10 + 0.05 * k + 0.02 * t; sl += e / max(r, 0.02) * cos(w * 6.2832 / L) * exp(-w * w / (L * L * (1.3 + t))) * 0.30 * k * exp(-t * 1.05) * smoothstep(0.0, 0.10, r) / (1.0 + r * 0.7); }',
        ' vec3 n = normalize(vec3(sl.x, 1.0, sl.y)); float nv = max(dot(n, v), 0.03), fr = 0.02 + 0.98 * pow(1.0 - nv, 5.0); vec3 rd = reflect(-v, n); rd.y = abs(rd.y) + 0.015; vec3 refl = mirror(vP, normalize(rd));',
        // how far one looks through water, and where that ends
        ' float D0 = deep(vP.xz), vy = max(v.y, 0.09), L = 0.5 * (D0 + deep(vP.xz - v.xz * (D0 / vy))) / vy; vec2 uv = gl_FragCoord.xy * uDep.zw; float zv = -(viewMatrix * vec4(vP, 1.0)).z, ca = zv / dist; vec3 bed = vec3(0.0), rf = refract(-v, n, 0.752); bool bent = uRef > 0.5 && uDep.y > 0.5;',
        ' if (uDep.y > 0.5) L = max(0.0, (far(uv) - zv) / ca);',
        ' if (bent) { float dy = min(L * v.y, 3.0); vec3 b0 = refract(-v, vec3(0.0, 1.0, 0.0), 0.752); vec4 c1 = projectionMatrix * viewMatrix * vec4(vP + rf * (dy / max(-rf.y, 0.3)), 1.0), c0 = projectionMatrix * viewMatrix * vec4(vP + b0 * (dy / max(-b0.y, 0.3)), 1.0); vec2 u2 = clamp(uv + (c1.xy / c1.w - c0.xy / c0.w) * 0.5, 0.002, 0.998); float z2 = far(u2); if (z2 > zv + 0.03) { uv = u2; L = (z2 - zv) / ca; } bed = texture2D(tCol, uv).rgb; }',
        ' vec3 at = vP - v * L; float bd = clamp((vP.y - at.y) * 0.8, 0.0, 1.0); vec2 q = (at.xz + at.y * vec2(0.55, 0.42)) * 1.75; vec2 qw = (texture2D(tNoise, q * 0.11 + vec2(0.006, -0.004) * uT).rg - 0.5) * 0.5; float c1 = texture2D(tNoise, (q + qw) * 0.121 + vec2(0.0062, 0.0085) * uT).r, c2 = texture2D(tNoise, (q.yx - qw) * 0.137 - vec2(0.0078, 0.0051) * uT).r, c3 = texture2D(tNoise, (q.yx + qw) * 0.23 + vec2(0.0095, -0.0071) * uT).r, w1 = max(0.0, 1.0 - abs(c1 - c2) * 7.0), w2 = max(0.0, 1.0 - abs(c2 - c3) * 6.0), cs = (w1 * w1 + 0.7 * w2 * w2) * bd;',
        ' vec3 Tr = exp(-L * vec3(0.46, 0.085, 0.13)), gl = lit(vP - v * min(L, 3.0) * 0.55 - vec3(0.0, 0.12, 0.0)), sc = gl * vec3(0.055, 0.075, 0.068) * (1.0 - exp(-0.40 * L)); float a; vec3 col;',
        ' if (bent) { col = mix(bed * Tr * (0.86 + 0.95 * cs) + sc, refl, fr); a = 1.0; } else { float k = (Tr.r + Tr.g * 2.0 + Tr.b) * 0.25; a = 1.0 - (1.0 - fr) * k; col = mix(sc + lit(at + vec3(0.0, 0.25, 0.0)) * vec3(0.06, 0.13, 0.11) * cs * k * 0.7, refl, fr); }',
        ' float hz = hazeF(dv); col = mix(col, hazeC(dv) * a, hz); gl_FragColor = vec4(col, a);', '#ifdef TONE_MAPPING', F.kit.OUT.replace('#if defined( TONE_MAPPING )', '#if 1'), '#endif', '}'].join('\n') }));
    var g = new T.ShapeGeometry(s).rotateX(-Math.PI / 2), mesh = new T.Mesh(g, m), at = 0; mesh.position.y = Y; mesh.renderOrder = -5; if (R.glass) R.glass(true);
    mesh.onBeforeRender = function (r, sc, cam) { var c = cam.position; U.uRef.value = R.behind && Math.hypot(c.x - (x0 + x1) / 2, c.z - (z0 + z1) / 2) < 30 && R.behind(r, cam) ? 1 : 0; };
    m.addEventListener('dispose', function () { tD.dispose(); if (R.glass) R.glass(false); });
    return { mesh: mesh, u: U, drop: function (x, z, k) { if (x < x0 || x > x1 || z < z0 || z > z1) return; drops[at].set(x, z, F.time.value, k || 1); at = (at + 1) % ND; }, holds: function (x, z) { return x > x0 && x < x1 && z > z0 && z < z1 && d[Math.floor((z - z0) / (z1 - z0) * n) * n + Math.floor((x - x0) / (x1 - x0) * n)] > 24; } };
  };
})();
