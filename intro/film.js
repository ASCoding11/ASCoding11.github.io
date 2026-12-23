/*
 * The intro film (see intro/ in README.md): about half a minute of the two campuses behind the site, drawn live
 * by the visitor's own graphics card and ending on the ASCoding logo, then the page it was covering.
 *
 * Style brief
 *   Mood:      still, golden, proud
 *   Palette:   limestone grey and sandstone ochre under a low sun; maroon (ivy, Chicago) and orange (maples,
 *              Princeton) are the only strong colours, as on the home page; near-black #08090B for the ends
 *   Shapes:    real architecture at real sizes, in metres; nothing rounded off for style
 *   Lighting:  physically based: one sun with shadows, the sky as the only fill, haze that thickens with distance
 *   Realism:   realistic
 *   Type:      Inter Tight for names, IBM Plex Mono for the small labels (the home page's own faces)
 *
 * window.ASIntro.play({ onDone }) covers the page, loads three.js and the film's other files, builds the sets in
 * Web Workers while the textures are painted on the graphics card, plays, and takes everything down again.
 * Nothing here runs until play() is called. Files: kit.js (shapes), surfaces.js (what things are made of),
 * chicago.js and princeton.js (the sets), worker.js (builds sets off the page's own thread).
 */
(function () {
  'use strict';
  var W = window, D = document;
  var BASE = ((D.currentScript && D.currentScript.src) || '').replace(/[^/]*$/, '');
  var SITE = BASE.replace(/intro\/$/, '');
  var THREE_SRC = SITE + 'lib/three/r187/three.min.js';
  var VER = '1';
  var running = null;

  /* ---------- small helpers ---------- */
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function sstep(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function script(src) {
    return new Promise(function (ok, bad) {
      var s = D.createElement('script'); s.src = src; s.async = false;
      s.onload = function () { ok(); }; s.onerror = function () { bad(new Error('could not load ' + src)); };
      D.head.appendChild(s);
    });
  }
  function frame() { return new Promise(function (ok) { requestAnimationFrame(function () { ok(); }); }); }
  function params() {
    var o = {}; (location.search || '').replace(/^\?/, '').split('&').forEach(function (kv) { if (!kv) return; var i = kv.indexOf('='); o[decodeURIComponent(i < 0 ? kv : kv.slice(0, i))] = i < 0 ? '' : decodeURIComponent(kv.slice(i + 1)); });
    return o;
  }
  // linear light from the usual 0-255 screen colours
  function lin(r, g, b) { function f(v) { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); } return [f(r), f(g), f(b)]; }

  /* ---------- the shots ---------- */
  // Times in seconds. cam: the camera's path (points it passes through) and what it looks at, in metres; fov is
  // the lens (degrees, top to bottom, on a 16:9 screen). sun: where it stands (az clockwise from +z looking down,
  // el above the horizon, in degrees), its colour and strength. shadow: the patch of ground the shadows cover.
  var SHOTS = [
    { id: 'harper', set: 'chicago', dur: 6.6, look: 'dawn',
      cam: { pos: [[5.5, 0.34, 128], [4.4, 1.6, 117], [2.2, 4.6, 106], [0.4, 6.6, 97]], at: [[-2, 11, 0], [-1, 15, 0], [0, 19, 0], [0, 21.5, 0]], fov: [36, 33] },
      tall: { pos: [[3.5, 0.34, 150], [3, 2, 138], [1.5, 5, 126], [0.5, 7, 116]], at: [[-28, 14, 0], [-28, 18, 0], [-28, 22, 0], [-28, 24, 0]], fov: [50, 46] },
      focus: [70, 120], shadow: { c: [0, 0, 55], size: 240 }, cap: ['Hyde Park, Chicago', 'Harper Memorial Library'] },
    { id: 'chapel', set: 'chicago', dur: 5.4, look: 'dawn2',
      cam: { pos: [[384, 1.3, 84], [380, 1.5, 76], [375, 1.9, 67]], at: [[322, 20, -8], [321, 24, -12], [320, 28, -16]], fov: [44, 41] },
      tall: { pos: [[392, 1.3, 104], [388, 1.5, 98], [384, 1.9, 92]], at: [[330, 26, -30], [330, 30, -34], [330, 35, -38]], fov: [60, 56] },
      focus: [80, 95], shadow: { c: [330, 0, 5], size: 230 }, cap: ['Hyde Park, Chicago', 'Rockefeller Chapel'] },
    { id: 'nassau', set: 'princeton', dur: 6.2, look: 'gold',
      cam: { pos: [[-3.2, 1.1, 122], [-2.4, 1.3, 108], [-1.2, 1.6, 93], [-0.4, 1.9, 80]], at: [[0.5, 10, 0], [0.3, 11.5, 0], [0, 13, 0], [0, 14.5, -4]], fov: [33, 30.5] },
      tall: { pos: [[-2.4, 1.1, 112], [-1.8, 1.3, 102], [-0.9, 1.6, 92], [-0.3, 1.9, 84]], at: [[0.4, 13, 0], [0.2, 14.5, 0], [0, 16, 0], [0, 17, 0]], fov: [50, 46] },
      focus: [80, 85], shadow: { c: [0, 0, 55], size: 230 }, cap: ['Princeton, New Jersey', 'Nassau Hall'] },
    { id: 'blair', set: 'princeton', dur: 6.0, look: 'sunset', ease: 'in',
      cam: { pos: [[1.5, 1.5, 84], [1.2, 2.2, 62], [0.6, 4.6, 36], [0.1, 7.4, 14], [0, 8.4, -3]], at: [[0, 17, 0], [0, 15, 0], [0, 12, -4], [0, 10, -20], [0, 9, -50]], fov: [36, 40], local: 'blair' },
      tall: { pos: [[1.5, 1.5, 96], [1.2, 2.2, 72], [0.6, 4.6, 42], [0.1, 7.4, 16], [0, 8.4, -3]], at: [[0, 20, 0], [0, 18, 0], [0, 14, -4], [0, 10, -20], [0, 9, -50]], fov: [58, 56], local: 'blair' },
      focus: [80, 30], shadow: { c: [0, 0, 30], size: 180, local: 'blair' }, cap: ['Princeton, New Jersey', 'Blair Arch'], out: 'white', rayFade: [0.55, 0.8] },
    { id: 'mark', set: 'mark', dur: 5.6, look: 'mark',
      cam: { pos: [[-1.1, -0.2, 12.2], [0.7, -0.3, 11.0]], at: [[0, -0.98, 0], [0, -0.98, 0]], fov: [30, 30] },
      tall: { pos: [[-0.5, -0.5, 15.6], [0.4, -0.5, 14.6]], at: [[0, -0.75, 0], [0, -0.75, 0]], fov: [40, 40] },
      focus: [12.0, 11.0], shadow: { c: [0, 0, 0], size: 12 }, in: 'white' }
  ];
  // The light and air of each shot. Colours are linear light. sky: zenith, horizon and the warm band low by the sun.
  // lit: how bright the lamps behind windows are.
  var LOOKS = {
    dawn: { sun: { az: 58, el: 15, col: [1.0, 0.70, 0.44], k: 4.2 }, sky: { zen: [0.14, 0.27, 0.56], hor: [0.62, 0.66, 0.72], warm: [1.25, 0.6, 0.26], glow: 1.0, cloud: 0.44, ground: [0.09, 0.10, 0.07], k: 1.0 },
      fog: { d: 0.0034, fall: 0.075, col: [0.60, 0.68, 0.80], sun: [1.35, 0.92, 0.6], reach: 1.0 }, exp: 0.92, env: 1.0, wind: 0.8, lit: 0.35,
      grade: { lift: [0.0, 0.004, 0.012], gain: [1.03, 1.0, 0.97], gamma: 1.0, sat: 1.06, con: 1.13 }, rays: 0.0, bloom: 0.42 },
    dawn2: { sun: { az: 58, el: 17, col: [1.0, 0.74, 0.49], k: 4.2 }, sky: { zen: [0.13, 0.27, 0.58], hor: [0.60, 0.66, 0.74], warm: [1.1, 0.56, 0.26], glow: 1.0, cloud: 0.4, ground: [0.09, 0.10, 0.07], k: 1.0 },
      fog: { d: 0.003, fall: 0.07, col: [0.58, 0.68, 0.82], sun: [1.3, 0.92, 0.62], reach: 1.0 }, exp: 0.92, env: 1.0, wind: 0.8, lit: 0.35,
      grade: { lift: [0.0, 0.004, 0.012], gain: [1.03, 1.0, 0.97], gamma: 1.0, sat: 1.06, con: 1.13 }, rays: 0.0, bloom: 0.42 },
    gold: { sun: { az: -62, el: 17, col: [1.0, 0.66, 0.36], k: 5.0 }, sky: { zen: [0.16, 0.26, 0.50], hor: [0.70, 0.66, 0.60], warm: [1.1, 0.5, 0.18], glow: 0.9, cloud: 0.46, ground: [0.11, 0.09, 0.05], k: 0.95 },
      fog: { d: 0.0022, fall: 0.07, col: [0.66, 0.64, 0.62], sun: [1.2, 0.8, 0.45], reach: 0.9 }, exp: 0.95, env: 1.0, wind: 1.0, lit: 0.4,
      grade: { lift: [0.008, 0.004, 0.0], gain: [1.05, 1.0, 0.93], gamma: 1.0, sat: 1.08, con: 1.1 }, rays: 0.4, bloom: 0.45 },
    sunset: { sun: { az: 180, el: 9.5, col: [1.0, 0.56, 0.26], k: 5.4, local: 'blair' }, sky: { zen: [0.15, 0.22, 0.44], hor: [0.80, 0.58, 0.40], warm: [1.5, 0.6, 0.18], glow: 1.0, cloud: 0.52, ground: [0.10, 0.08, 0.05], k: 0.9 },
      fog: { d: 0.0035, fall: 0.05, col: [0.42, 0.38, 0.40], sun: [1.2, 0.68, 0.34], reach: 0.7 }, exp: 0.95, env: 1.45, wind: 1.0, lit: 0.95,
      grade: { lift: [0.01, 0.004, 0.0], gain: [1.06, 1.0, 0.9], gamma: 0.97, sat: 1.1, con: 1.1 }, rays: 0.5, bloom: 0.45 },
    mark: { sun: { az: 28, el: 24, col: [1.0, 0.95, 0.9], k: 0.72 }, sky: { zen: [0.012, 0.012, 0.014], hor: [0.02, 0.02, 0.024], warm: [0.3, 0.08, 0.03], glow: 0.0, cloud: 0.0, ground: [0.004, 0.004, 0.005], k: 1.0, studio: 1 },
      fog: { d: 0.0, fall: 0.05, col: [0, 0, 0], sun: [0, 0, 0], reach: 0 }, exp: 1.0, env: 0.9, wind: 0, lit: 0,
      grade: { lift: [0, 0, 0], gain: [1, 1, 1], gamma: 1.0, sat: 1.04, con: 1.06 }, rays: 0, bloom: 0.22 }
  };
  var DUR = 0; SHOTS.forEach(function (s) { s.t0 = DUR; DUR += s.dur; });

  /* ---------- shaders for the sky and the screen ---------- */
  var FS_VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  var SKY_FRAG = [
    'varying vec3 vDir; uniform vec3 uSunDir, uSunCol, uZen, uHor, uWarm, uGroundCol; uniform float uGlow, uCloud, uDisc, uTime, uK, uStudio; uniform sampler2D uNoise;',
    'float cl(vec2 p){ float n = texture2D(uNoise, p).r * 0.5 + texture2D(uNoise, p * 2.1 + 0.37).g * 0.28 + texture2D(uNoise, p * 4.6 + 0.71).b * 0.15 + texture2D(uNoise, p * 9.7).a * 0.07; return n; }',
    'void main(){',
    '  vec3 d = normalize(vDir); float y = d.y, h = pow(1.0 - clamp(y, 0.0, 1.0), 3.2);',
    '  vec3 col = mix(uZen, uHor, h);',
    '  float sd = max(dot(d, uSunDir), 0.0);',
    '  vec2 az = normalize(d.xz + 1e-5), saz = normalize(uSunDir.xz + 1e-5); float near = max(dot(az, saz), 0.0);',
    '  col += uWarm * pow(near, 5.0) * pow(h, 2.2) * 0.55;',                                            // the warm band low by the sun
    '  col += uSunCol * uGlow * (pow(sd, 8.0) * 0.07 + pow(sd, 64.0) * 0.32 + pow(sd, 700.0) * 1.6) * (0.35 + 0.65 * h);',
    '  if (uStudio > 0.5) { col = uHor + uWarm * pow(max(d.y, 0.0), 2.0) * 0.0; float top = smoothstep(0.25, 0.95, d.y); col += vec3(1.0, 0.98, 0.95) * top * 2.4; float k1 = pow(max(dot(d, normalize(vec3(-0.75, 0.22, 0.5))), 0.0), 7.0), k2 = pow(max(dot(d, normalize(vec3(0.8, 0.18, 0.45))), 0.0), 7.0); col += vec3(1.0, 0.36, 0.05) * k1 * 5.0 + vec3(0.62, 0.035, 0.03) * k2 * 7.0; gl_FragColor = vec4(col, 1.0); return; }',
    '  if (y > 0.0 && uCloud > 0.0) {',
    '    vec2 p = d.xz / (y + 0.16) * 0.105 + uTime * vec2(0.0016, 0.0009);',
    '    float n = cl(p), c = smoothstep(1.0 - uCloud, 1.0 - uCloud + 0.3, n + (texture2D(uNoise, p * 19.0).g - 0.5) * 0.05);',
    '    float n2 = cl(p + uSunDir.xz * 0.02), lit = clamp(0.5 + (n - n2) * 9.0, 0.0, 1.0);',
    '    vec3 dark = mix(uZen, uHor, 0.5) * 0.62 + uHor * 0.16, bright = uHor * 0.9 + uSunCol * (0.5 + 2.2 * pow(sd, 3.0)) * mix(0.5, 1.0, h);',
    '    vec3 cc = mix(dark, bright, lit * (1.0 - c * 0.45)) + uWarm * pow(near, 3.0) * pow(h, 1.4) * 0.5 * lit;',
    '    col = mix(col, cc, c * smoothstep(0.0, 0.14, y) * 0.94);',
    '  }',
    '  col += uSunCol * uDisc * 40.0 * smoothstep(0.99990, 0.99996, sd);',                                // the sun itself
    '  if (y < 0.0) col = mix(col, uGroundCol, smoothstep(0.0, -0.06, y));',
    '  gl_FragColor = vec4(col * uK, 1.0);',
    '}'
  ].join('\n');
  var COMMON = 'float luma(vec3 c){ return dot(c, vec3(0.2126, 0.7152, 0.0722)); }\n';
  var BLOOM_PRE = [
    'varying vec2 vUv; uniform sampler2D tSrc; uniform vec2 uTexel; uniform float uExp, uThr;', COMMON,
    'void main(){ vec3 s = (texture2D(tSrc, vUv + uTexel * vec2(-0.5, -0.5)).rgb + texture2D(tSrc, vUv + uTexel * vec2(0.5, -0.5)).rgb + texture2D(tSrc, vUv + uTexel * vec2(-0.5, 0.5)).rgb + texture2D(tSrc, vUv + uTexel * vec2(0.5, 0.5)).rgb) * 0.25 * uExp;',
    '  s = min(s, vec3(40.0)); float l = max(s.r, max(s.g, s.b)), kn = uThr * 0.6, soft = clamp(l - uThr + kn, 0.0, 2.0 * kn); soft = soft * soft / (4.0 * kn + 1e-4);',
    '  gl_FragColor = vec4(s * max(soft, l - uThr) / max(l, 1e-4) + s * 0.012, 1.0); }'
  ].join('\n');
  var BLOOM_DOWN = 'varying vec2 vUv; uniform sampler2D tSrc; uniform vec2 uTexel; void main(){ vec3 s = texture2D(tSrc, vUv).rgb * 4.0 + texture2D(tSrc, vUv + uTexel * vec2(-1.0, -1.0)).rgb + texture2D(tSrc, vUv + uTexel * vec2(1.0, -1.0)).rgb + texture2D(tSrc, vUv + uTexel * vec2(-1.0, 1.0)).rgb + texture2D(tSrc, vUv + uTexel * vec2(1.0, 1.0)).rgb; gl_FragColor = vec4(s / 8.0, 1.0); }';
  var BLOOM_UP = 'varying vec2 vUv; uniform sampler2D tSrc, tAdd; uniform vec2 uTexel; uniform float uMix; void main(){ vec3 s = texture2D(tSrc, vUv + uTexel * vec2(-2.0, 0.0)).rgb + texture2D(tSrc, vUv + uTexel * vec2(2.0, 0.0)).rgb + texture2D(tSrc, vUv + uTexel * vec2(0.0, -2.0)).rgb + texture2D(tSrc, vUv + uTexel * vec2(0.0, 2.0)).rgb + (texture2D(tSrc, vUv + uTexel * vec2(-1.0, -1.0)).rgb + texture2D(tSrc, vUv + uTexel * vec2(1.0, -1.0)).rgb + texture2D(tSrc, vUv + uTexel * vec2(-1.0, 1.0)).rgb + texture2D(tSrc, vUv + uTexel * vec2(1.0, 1.0)).rgb) * 2.0; gl_FragColor = vec4(texture2D(tAdd, vUv).rgb + s / 12.0 * uMix, 1.0); }';
  var RAY_MASK = [
    'varying vec2 vUv; uniform sampler2D tSrc, tDepth; uniform vec2 uSun, uAsp; uniform float uExp;',
    'void main(){ float d = texture2D(tDepth, vUv).r; vec3 c = min(texture2D(tSrc, vUv).rgb * uExp, vec3(12.0)); vec2 dv = (vUv - uSun) * uAsp; float fall = exp(-dot(dv, dv) * 7.0);',
    '  gl_FragColor = vec4(c * step(0.999999, d) * fall, 1.0); }'
  ].join('\n');
  var RAY_BLUR = 'varying vec2 vUv; uniform sampler2D tSrc; uniform vec2 uSun; uniform float uStep; void main(){ vec2 dl = (uSun - vUv) * uStep; vec3 a = vec3(0.0); for (int i = 0; i < 6; i++) a += texture2D(tSrc, vUv + dl * float(i)).rgb; gl_FragColor = vec4(a / 6.0, 1.0); }';
  var AO_FRAG = [
    'varying vec2 vUv; uniform sampler2D tDepth; uniform vec2 uPx, uTan; uniform float uNear, uFar, uRad, uProj, uInt;',
    'float vz(vec2 uv){ float d = texture2D(tDepth, uv).r; return uNear * uFar / ((uFar - uNear) * d - uFar); }',
    'vec3 vp(vec2 uv){ float z = vz(uv); return vec3((uv * 2.0 - 1.0) * uTan * -z, z); }',
    'float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }',
    'void main(){',
    '  float d0 = texture2D(tDepth, vUv).r; if (d0 >= 0.999999) { gl_FragColor = vec4(1.0, 1.0, 0.0, 1.0); return; }',
    '  vec3 p = vp(vUv), pr = vp(vUv + vec2(uPx.x, 0.0)), pl = vp(vUv - vec2(uPx.x, 0.0)), pu = vp(vUv + vec2(0.0, uPx.y)), pd = vp(vUv - vec2(0.0, uPx.y));',
    '  vec3 dx = abs(pr.z - p.z) < abs(p.z - pl.z) ? pr - p : p - pl, dy = abs(pu.z - p.z) < abs(p.z - pd.z) ? pu - p : p - pd;',
    '  vec3 n = normalize(cross(dx, dy));',
    '  float rad = uRad * clamp(-p.z * 0.06, 0.35, 2.2), rpx = clamp(rad * uProj / -p.z, 2.5, 60.0), rot = ign(gl_FragCoord.xy) * 6.2832, ao = 0.0, r2 = rad * rad;',
    '  for (int i = 0; i < 12; i++) { float a = (float(i) + 0.5) / 12.0, th = float(i) * 2.39996 + rot; vec3 q = vp(vUv + vec2(cos(th), sin(th)) * sqrt(a) * rpx * uPx) - p;',
    '    float vv = dot(q, q), f = max(r2 - vv, 0.0) / r2; ao += f * f * f * max(dot(q, n) - 0.012 * -p.z * 0.05 - 0.004, 0.0) / (sqrt(vv) + 0.004); }',
    '  gl_FragColor = vec4(clamp(1.0 - ao / 12.0 * uInt, 0.0, 1.0), -p.z, 0.0, 1.0); }'
  ].join('\n');
  var AO_BLUR = [
    'varying vec2 vUv; uniform sampler2D tSrc; uniform vec2 uDir;',
    'void main(){ vec2 c = texture2D(tSrc, vUv).rg; float s = c.r * 0.28, w = 0.28;',
    '  for (int i = 1; i <= 3; i++) { float g = i == 1 ? 0.22 : i == 2 ? 0.1 : 0.04; vec2 a = texture2D(tSrc, vUv + uDir * float(i)).rg, b = texture2D(tSrc, vUv - uDir * float(i)).rg;',
    '    float wa = g * max(0.0, 1.0 - abs(a.g - c.g) / (0.03 * c.g + 0.02)), wb = g * max(0.0, 1.0 - abs(b.g - c.g) / (0.03 * c.g + 0.02)); s += a.r * wa + b.r * wb; w += wa + wb; }',
    '  gl_FragColor = vec4(s / w, c.g, 0.0, 1.0); }'
  ].join('\n');
  var DOF_FRAG = [
    'varying vec2 vUv; uniform sampler2D tSrc, tDepth; uniform vec2 uPx; uniform float uNear, uFar, uFocus, uAp, uMax;',
    'float dist(vec2 uv){ float d = texture2D(tDepth, uv).r; return -uNear * uFar / ((uFar - uNear) * d - uFar); }',
    'float coc(float z){ return clamp(abs(1.0 / uFocus - 1.0 / z) * uAp, 0.0, 1.0); }',
    'float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }',
    'void main(){ float z0 = dist(vUv), c0 = coc(z0), rot = ign(gl_FragCoord.xy) * 6.2832; vec3 s = texture2D(tSrc, vUv).rgb; float w = 1.0;',
    '  for (int i = 0; i < 16; i++) { float a = (float(i) + 0.5) / 16.0, th = float(i) * 2.39996 + rot; vec2 uv = vUv + vec2(cos(th), sin(th)) * sqrt(a) * c0 * uMax * uPx;',
    '    float z = dist(uv), c = coc(z), k = (z < z0 - 0.05 * z0) ? smoothstep(0.0, 0.25, c) : 1.0; s += min(texture2D(tSrc, uv).rgb, vec3(20.0)) * k; w += k; }',
    '  gl_FragColor = vec4(s / w, c0); }'
  ].join('\n');
  var FINAL_FRAG = [
    'varying vec2 vUv; uniform sampler2D tScene, tBloom, tRays, tAO, tDof;',
    'uniform float uExp, uBloom, uRays, uAO, uDof, uFade, uWhite, uVig, uGrain, uCA, uTime, uSat, uCon, uGamma; uniform vec3 uLift, uGain, uRayCol; uniform vec2 uRes;', COMMON,
    'vec3 fit(vec3 v){ vec3 a = v * (v + 0.0245786) - 0.000090537, b = v * (0.983729 * v + 0.4329510) + 0.238081; return a / b; }',
    'vec3 film(vec3 c){ c = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777) * c; c = fit(c); return clamp(mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602) * c, 0.0, 1.0); }',
    'float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }',
    'vec3 scene(vec2 uv){ vec3 c = texture2D(tScene, uv).rgb; if (uDof > 0.0) { vec4 d = texture2D(tDof, uv); c = mix(c, d.rgb, smoothstep(0.08, 0.5, d.a) * uDof); } return c; }',
    'void main(){',
    '  vec2 c = vUv - 0.5; float r2 = dot(c, c);',
    '  vec3 col = scene(vUv);',
    '  if (uCA > 0.0) { col.r = scene(vUv - c * uCA * r2).r; col.b = scene(vUv + c * uCA * r2).b; }',
    '  if (uAO > 0.0) { float ao = texture2D(tAO, vUv).r; float l = luma(col) * uExp; ao = mix(ao, 1.0, smoothstep(0.5, 2.2, l) * 0.55); col *= mix(1.0, ao, uAO); }',
    '  col += texture2D(tBloom, vUv).rgb * uBloom / max(uExp, 1e-3);',
    '  col += texture2D(tRays, vUv).rgb * uRayCol * uRays / max(uExp, 1e-3);',
    '  col *= uExp;',
    '  col *= 1.0 - uVig * smoothstep(0.12, 0.62, r2);',
    '  col = mix(col, vec3(2.6, 2.3, 1.9), uWhite * uWhite);',
    '  col = film(col * 1.25);',
    '  col = pow(max(col, 0.0), vec3(uGamma)) * uGain + uLift * (1.0 - col);',
    '  float l2 = luma(col); col = mix(vec3(l2), col, uSat);',
    '  col = mix(col, col * col * (3.0 - 2.0 * col), uCon - 1.0);',
    '  col = mix(col, vec3(1.0), smoothstep(0.75, 1.0, uWhite));',
    '  col = pow(clamp(col, 0.0, 1.0), vec3(1.0 / 2.2));',
    '  float g = hash(gl_FragCoord.xy + fract(uTime * 7.13) * 311.0) + hash(gl_FragCoord.yx * 1.31 + fract(uTime * 3.7) * 173.0) - 1.0;',
    '  col += g * uGrain * (0.35 + 0.65 * (1.0 - abs(l2 * 2.0 - 1.0)));',
    '  col *= uFade;',
    '  gl_FragColor = vec4(col, 1.0);',
    '}'
  ].join('\n');

  /* ---------- the page furniture: the black cover, the bars, the labels, Skip ---------- */
  var CSS = [
    '#as-intro{position:fixed;inset:0;z-index:2147483600;background:#08090B;color:#F1F2F4;overflow:hidden;display:flex;align-items:center;justify-content:center;font-family:"Inter Tight","IBM Plex Sans",system-ui,-apple-system,"Segoe UI",sans-serif;-webkit-font-smoothing:antialiased;opacity:1;transition:opacity .9s ease;user-select:none;-webkit-user-select:none;touch-action:none}',
    '#as-intro:focus{outline:none}',
    '#as-intro.out{opacity:0;pointer-events:none}',
    '#as-intro.quick{transition-duration:.4s}',
    '#as-intro .ai-stage{position:relative;flex:none;background:#000;overflow:hidden}',
    '#as-intro canvas{position:absolute;inset:0;width:100%;height:100%;display:block;opacity:0;transition:opacity .5s ease}',
    '#as-intro.on canvas{opacity:1}',
    '#as-intro .ai-load{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:22px;transition:opacity .45s ease}',
    '#as-intro.on .ai-load{opacity:0;pointer-events:none}',
    '#as-intro .ai-mark{width:min(34vw,150px);aspect-ratio:1314/1009;background:url(' + SITE + 'logo/as-logo-dark-mode.svg) center/contain no-repeat;animation:ai-breathe 2.4s ease-in-out infinite}',
    '@keyframes ai-breathe{0%,100%{opacity:.5;transform:scale(.985)}50%{opacity:1;transform:none}}',
    '#as-intro .ai-bar{width:min(40vw,180px);height:2px;background:#22262C;border-radius:2px;overflow:hidden}',
    '#as-intro .ai-bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,#800000,#F58025);transition:width .25s ease}',
    '#as-intro .ai-cap{position:absolute;left:clamp(18px,4.2vw,64px);bottom:clamp(18px,7%,58px);pointer-events:none;opacity:0;transform:translateY(8px);transition:opacity .7s ease,transform .9s cubic-bezier(.2,.7,.2,1);text-shadow:0 1px 18px rgba(0,0,0,.55)}',
    '#as-intro .ai-cap.show{opacity:1;transform:none}',
    '#as-intro .ai-cap small{display:flex;align-items:center;gap:10px;font:600 clamp(10px,1.05vw,13px)/1 "IBM Plex Mono",ui-monospace,Menlo,monospace;letter-spacing:.16em;text-transform:uppercase;color:rgba(241,242,244,.86)}',
    '#as-intro .ai-cap small::before{content:"";width:22px;height:2px;background:var(--ai-acc,#F58025)}',
    '#as-intro .ai-cap b{display:block;margin-top:9px;font:600 clamp(20px,2.7vw,40px)/1.05 "Inter Tight",system-ui,sans-serif;letter-spacing:-.02em}',
    '#as-intro .ai-title{position:absolute;left:0;right:0;bottom:clamp(16px,8.5%,80px);text-align:center;pointer-events:none;opacity:0;transform:translateY(10px);transition:opacity 1s ease,transform 1.2s cubic-bezier(.2,.7,.2,1)}',
    '#as-intro .ai-title.show{opacity:1;transform:none}',
    '#as-intro.tall .ai-title{bottom:auto;top:66%}',
    '#as-intro .ai-title b{display:block;font:700 clamp(34px,6.4vw,92px)/.95 "Inter Tight",system-ui,sans-serif;letter-spacing:-.045em}',
    '#as-intro .ai-title span{display:block;margin-top:clamp(8px,1.3vw,16px);font:500 clamp(12px,1.5vw,20px)/1.2 "Inter Tight",system-ui,sans-serif;letter-spacing:-.01em;color:#A2A8B0}',
    '#as-intro .ai-skip{position:absolute;right:clamp(12px,2.4vw,28px);bottom:clamp(12px,2.4vw,24px);z-index:3;min-height:44px;padding:0 16px;border-radius:999px;border:1px solid rgba(241,242,244,.28);background:rgba(8,9,11,.5);color:#F1F2F4;font:600 13px/1 "Inter Tight",system-ui,sans-serif;letter-spacing:.01em;cursor:pointer;display:inline-flex;align-items:center;gap:8px;-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);transition:background-color .16s,border-color .16s,opacity .4s}',
    '#as-intro .ai-skip:hover{background:rgba(241,242,244,.14);border-color:rgba(241,242,244,.6)}',
    '#as-intro .ai-skip:focus-visible{outline:2px solid #F58025;outline-offset:3px}',
    '#as-intro .ai-skip kbd{font:600 10px/1 "IBM Plex Mono",ui-monospace,monospace;padding:3px 5px;border-radius:4px;border:1px solid rgba(241,242,244,.3);color:rgba(241,242,244,.75)}',
    '@media (pointer:coarse){#as-intro .ai-skip kbd{display:none}}',
    '@media (prefers-reduced-motion:reduce){#as-intro .ai-mark{animation:none}}'
  ].join('\n');

  /* ---------- play ---------- */
  function play(opts) {
    if (running) return running.promise;
    if (!D.body) return new Promise(function (ok) { D.addEventListener('DOMContentLoaded', function () { ok(play(opts)); }, { once: true }); });
    opts = opts || {};
    var P = params(), dev = ('film' in P) || opts.dev;
    var st = running = { stopped: false, done: null, cleanup: [] };
    st.promise = new Promise(function (ok) { st.done = ok; });

    // the cover goes up at once, before anything loads
    var style = D.createElement('style'); style.textContent = CSS; D.head.appendChild(style);
    var root = D.createElement('div'); root.id = 'as-intro'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', 'ASCoding intro film. Press Escape to skip.');
    root.innerHTML = '<div class="ai-stage"><canvas aria-hidden="true"></canvas><div class="ai-cap" aria-hidden="true"><small></small><b></b></div><div class="ai-title" aria-hidden="true"><b>ASCoding</b><span>Engineering, games, productivity &amp; experiments.</span></div></div>' +
      '<div class="ai-load" aria-hidden="true"><div class="ai-mark"></div><div class="ai-bar"><i></i></div></div>' +
      '<button type="button" class="ai-skip">Skip intro <kbd>Esc</kbd></button>';
    D.body.appendChild(root);
    var stage = root.querySelector('.ai-stage'), canvas = root.querySelector('canvas'), cap = root.querySelector('.ai-cap'), title = root.querySelector('.ai-title'), bar = root.querySelector('.ai-bar i'), skip = root.querySelector('.ai-skip');
    var prevOverflow = D.documentElement.style.overflow; D.documentElement.style.overflow = 'hidden';
    function progress(f) { bar.style.width = Math.round(clamp(f, 0, 1) * 100) + '%'; }
    function onKey(e) {
      if (e.key === 'Escape') { e.preventDefault(); finish('skip'); }
      else if (e.key === 'Tab') { e.preventDefault(); skip.focus(); }   // the only thing to tab to while the film is up
    }
    skip.addEventListener('click', function () { finish('skip'); });
    D.addEventListener('keydown', onKey, true);
    // the film takes the keyboard without drawing a ring round Skip; Tab goes to it
    var hadFocus = D.activeElement;
    root.tabIndex = -1; try { root.focus({ preventScroll: true }); } catch (e) {}

    var T = null, renderer = null, eng = null, raf = 0, finished = false, workers = [], giveUp = 0;
    function finish(why) {
      if (finished) return; finished = true; st.stopped = true;
      if (raf) cancelAnimationFrame(raf);
      clearInterval(giveUp);
      D.removeEventListener('keydown', onKey, true);
      workers.forEach(function (w) { try { w.terminate(); } catch (e) {} });
      if (opts.onEnding) { try { opts.onEnding(why); } catch (e) {} }
      if (why === 'fail' || why === 'slow') root.classList.add('quick');
      root.classList.add('out');
      D.documentElement.style.overflow = prevOverflow;
      try { if (hadFocus && hadFocus !== D.body && hadFocus.focus) hadFocus.focus({ preventScroll: true }); else root.blur(); } catch (e) {}
      setTimeout(function () {
        try { if (eng) eng.dispose(); } catch (e) {}
        if (st.ownThree && W.THREE === T && T) { try { delete W.THREE; delete W.__THREE__; } catch (e) { W.THREE = undefined; } }
        T = renderer = eng = null;
        if (root.parentNode) root.parentNode.removeChild(root);
        if (style.parentNode) style.parentNode.removeChild(style);
        running = null;
        if (opts.onDone) { try { opts.onDone(why); } catch (e) {} }
        st.done(why);
      }, why === 'fail' || why === 'slow' ? 420 : 950);
    }
    st.finish = finish;

    (function boot() {
      // how long loading may take before the page is shown instead; asked for by name, the film is given longer.
      // Only time with the tab in view counts: a tab in the background doesn't draw, so it can't finish loading.
      var left = dev ? 600 : (opts.patience || (opts.force ? 90 : 20));
      giveUp = setInterval(function () { if (D.hidden) return; left -= 0.5; if (left <= 0) { clearInterval(giveUp); if (!eng || !eng.started) finish('slow'); } }, 500);
      var ownThree = !(W.THREE && W.THREE.WebGLRenderer);   // loaded for the film alone: taken away again afterwards
      st.ownThree = ownThree;
      Promise.resolve().then(function () { return W.THREE && W.THREE.WebGLRenderer ? null : script(THREE_SRC); })
        .then(function () { return W.ASKit ? null : script(BASE + 'kit.js?v=' + VER); })
        .then(function () { return W.ASSurf ? null : script(BASE + 'surfaces.js?v=' + VER); })
        .then(function () {
          if (st.stopped) return;
          T = W.THREE;
          eng = new Engine();
          return eng.load();
        })
        .then(function () { clearInterval(giveUp); if (!st.stopped) eng.start(); })
        .catch(function (err) { clearInterval(giveUp); var msg = String(err && err.message ? err.message : err); if (W.console) console.warn('intro film:', msg); finish(/too slow|no graphics card/.test(msg) ? 'slow' : 'fail'); });
    })();

    /* ---------- the engine: everything that needs three.js ---------- */
    function Engine() {
      var self = this, Q, K = W.ASKit, S = W.ASSurf, U = S.U;
      var gl, scenes = {}, sets = {}, envs = {}, post = {}, cam, sun, sky, skyU, locals = {};
      var size = { w: 0, h: 0, cssW: 0, cssH: 0, scale: 1 }, tall = false;
      var clock = { t: 0, last: 0, paused: false }, cur = null, slow = 0, frames = 0;
      self.started = false;

      // 2: a computer with a real graphics card. 1: laptops with built-in graphics, phones and tablets. 0: Chromebooks and small machines.
      function pickQuality(gpu) {
        if (P.q !== undefined && P.q !== '') return clamp(parseInt(P.q, 10) || 0, 0, 2);
        var touch = matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches;
        var mem = navigator.deviceMemory || 8, cores = navigator.hardwareConcurrency || 4;
        if (/CrOS/.test(navigator.userAgent) || mem <= 2 || cores <= 2 || /Mali-[4T]|Adreno \(TM\) [1-5]\d\d|PowerVR|Intel.*(HD Graphics [2-5]\d\d\d?\b|HD Graphics\)|GMA)/i.test(gpu)) return 0;
        if (touch || mem <= 4 || cores <= 4 || /Intel|Mali|Adreno|Apple GPU|AMD Radeon\(TM\) (R\d|Vega \d) Graphics|Radeon Graphics/i.test(gpu)) return 1;
        return 2;
      }

      self.load = function () {
        renderer = new T.WebGLRenderer({ canvas: canvas, antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance' });
        gl = renderer.getContext();
        var info = '';
        try { var ext = gl.getExtension('WEBGL_debug_renderer_info'); info = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : ''; } catch (e) {}
        self.gpu = info;
        Q = pickQuality(info);
        // a computer with no graphics card to speak of draws this far too slowly to be worth showing
        if (!dev && !opts.force && /swiftshader|llvmpipe|software|basic render/i.test(info)) throw new Error('no graphics card');
        // nor does it start by itself on a Chromebook or a small machine (the home page asks the same question before loading this file)
        if (!dev && !opts.force && Q === 0) throw new Error('too slow for this computer');
        if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) throw new Error('no HDR buffers');
        renderer.setPixelRatio(1);
        renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
        renderer.toneMapping = T.NoToneMapping; renderer.outputColorSpace = T.LinearSRGBColorSpace;
        renderer.setClearColor(0x000000, 1);
        renderer.info.autoReset = false;
        canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); finish('fail'); });

        S.init(T, renderer, Q);
        cam = new T.PerspectiveCamera(36, 2, 0.25, 2400);
        sun = new T.DirectionalLight(0xffffff, 1); sun.castShadow = true;
        var sm = Q > 1 ? 4096 : Q > 0 ? 2048 : 1024;
        sm = Math.min(sm, renderer.capabilities.maxTextureSize);
        sun.shadow.mapSize.set(sm, sm); sun.shadow.bias = -0.00035; sun.shadow.normalBias = 0.045; sun.shadow.radius = Q > 0 ? 2.2 : 1.2;
        buildSky(); buildPost(); layout();
        W.addEventListener('resize', onResize);
        D.addEventListener('visibilitychange', onVis);
        progress(0.08);

        // the sets, each built in a worker of its own; the textures bake on the page meanwhile
        var names = ['chicago', 'princeton'], got = 0, total = names.length + 2;
        var only = P.only ? P.only.split(',') : null;
        if (only) names = names.filter(function (n) { return only.indexOf(n) >= 0; });
        total = names.length + 2;
        function step() { got++; progress(0.08 + 0.84 * got / total); }
        var jobs = names.map(function (n) { return buildSet(n).then(function (r) { sets[n] = r; step(); }); });
        return frame().then(function () {
          makeEnvs(); step();
          return Promise.all(jobs);
        }).then(function () {
          if (st.stopped) return;
          names.forEach(function (n) { scenes[n] = makeScene(n, sets[n]); sets[n] = null; });
          return makeMark();
        }).then(function () {
          step();
          if (st.stopped) return;
          return warm();
        }).then(function () {
          if (st.stopped) return;
          return measure();
        }).then(function () { progress(1); });
      };

      /* --- sets --- */
      function buildSet(name) {
        function local() {
          return (K.sets[name] ? Promise.resolve() : script(BASE + name + '.js?v=' + VER)).then(function () {
            var r = K.sets[name](Q), fin = K.finish(r.b);
            return { buckets: fin.buckets, meta: r.meta || {} };
          });
        }
        if (P.noworker !== undefined || !W.Worker) return local();
        return new Promise(function (ok) {
          var w, done = false;
          try { w = new Worker(BASE + 'worker.js?v=' + VER); } catch (e) { ok(local()); return; }
          workers.push(w);
          w.onmessage = function (e) { if (done) return; done = true; w.terminate(); if (e.data && e.data.error) { if (W.console) console.warn('intro film: worker', e.data.error); ok(local()); } else ok(e.data); };
          w.onerror = function (e) { if (done) return; done = true; try { w.terminate(); } catch (x) {} if (e && e.preventDefault) e.preventDefault(); ok(local()); };
          w.postMessage({ set: name, detail: Q, three: THREE_SRC });
        });
      }
      function drop() { this.array = null; }
      function makeScene(name, data) {
        var sc = new T.Scene(), tris = 0;
        Object.keys(data.buckets).forEach(function (id) {
          var bk = data.buckets[id], key = id.indexOf(':') >= 0 ? id.split(':')[1] : id;
          var g = new T.BufferGeometry();
          g.setAttribute('position', new T.BufferAttribute(bk.pos, 3)); g.setAttribute('normal', new T.BufferAttribute(bk.nrm, 3));
          g.setAttribute('uv', new T.BufferAttribute(bk.uv, 2)); g.setAttribute('color', new T.BufferAttribute(bk.col, 4, true));
          g.setIndex(new T.BufferAttribute(bk.idx, 1));
          g.computeBoundingSphere(); g.computeBoundingBox();
          // once the graphics card has a copy, the page lets go of its own (the sets are a hundred megabytes at the top quality)
          ['position', 'normal', 'uv', 'color'].forEach(function (n) { g.attributes[n].onUpload(drop); }); g.index.onUpload(drop);
          var m = new T.Mesh(g, S.material(key)), sh = S.shadows(key);
          m.castShadow = sh[0]; m.receiveShadow = sh[1]; m.name = id; m.matrixAutoUpdate = false;
          sc.add(m); tris += bk.tris;
        });
        sc.userData = { meta: data.meta || {}, tris: tris };
        if (data.meta && data.meta.locals) for (var k in data.meta.locals) locals[k] = data.meta.locals[k];
        return sc;
      }
      // a point given in a set's own frame (say, in front of Blair Arch) to where that is in the world
      function place(p, local) {
        var L = local && locals[local]; if (!L) return p;
        var c = Math.cos(L.rot), s = Math.sin(L.rot);
        return [L.x + p[0] * c + p[2] * s, (L.y || 0) + p[1], L.z - p[0] * s + p[2] * c];
      }

      /* --- the closing shot: the logo as a thing you could pick up --- */
      function makeMark() {
        var sc = scenes.mark = new T.Scene();
        sc.userData = { meta: {}, tris: 0 };
        return fetch(SITE + 'logo/as-logo-dark-mode.svg').then(function (r) { return r.text(); }).then(function (svg) {
          var b = new K.Builder(Q), layers = [], re = /<path fill="([^"]+)" d="([^"]+)"/g, m;
          while ((m = re.exec(svg))) layers.push({ fill: m[1], subs: svgSubpaths(m[2]) });
          // the drawing is 13140 by 10090 units with y up (the file flips it); bring it to about 3.4 m wide, centred
          var sc0 = 3.4 / 13140, cx = 6790, cy = 5265;
          var mats = { '#EF9438': 'markO', '#74140D': 'markM', '#FFF': 'markW' }, depth = { '#EF9438': 0.085, '#74140D': 0.085, '#FFF': 0.11 };
          layers.forEach(function (L) {
            // outer outlines and their holes: a sub-path inside another one, wound the other way, is a hole
            var polys = L.subs.map(function (p) { return p.map(function (q) { return [(q[0] - cx) * sc0, (q[1] - cy) * sc0]; }); }).filter(function (p) { return p.length > 2; });
            var info = polys.map(function (p) { var a = 0; for (var i = 0; i < p.length; i++) { var q = p[(i + 1) % p.length]; a += p[i][0] * q[1] - q[0] * p[i][1]; } return { p: p, a: a / 2 }; });
            var sign = 0; info.forEach(function (i2) { if (Math.abs(i2.a) > Math.abs(sign)) sign = i2.a; });
            var outers = info.filter(function (i2) { return i2.a * sign > 0; }), holes = info.filter(function (i2) { return i2.a * sign < 0; });
            function inside(pt, poly) { var c = false; for (var i = 0, j = poly.length - 1; i < poly.length; j = i++) { if ((poly[i][1] > pt[1]) !== (poly[j][1] > pt[1]) && pt[0] < (poly[j][0] - poly[i][0]) * (pt[1] - poly[i][1]) / (poly[j][1] - poly[i][1]) + poly[i][0]) c = !c; } return c; }
            b.set(mats[L.fill] || 'markW');
            outers.forEach(function (o) {
              var hs = holes.filter(function (h) { return inside(h.p[0], o.p); }).map(function (h) { return h.p; });
              b.extrude(o.p, hs, 0, depth[L.fill] || 0.09, { chamfer: 0.012, back: false });
            });
          });
          var fin = K.finish(b);
          var defs = { markO: { c: lin(239, 148, 56), r: 0.34, m: 0.0 }, markM: { c: lin(128, 22, 14), r: 0.3, m: 0.0 }, markW: { c: [0.8, 0.8, 0.78], r: 0.28, m: 0.0 } };
          Object.keys(fin.buckets).forEach(function (id) {
            var bk = fin.buckets[id], g = new T.BufferGeometry(), d = defs[id];
            g.setAttribute('position', new T.BufferAttribute(bk.pos, 3)); g.setAttribute('normal', new T.BufferAttribute(bk.nrm, 3)); g.setAttribute('uv', new T.BufferAttribute(bk.uv, 2)); g.setIndex(new T.BufferAttribute(bk.idx, 1));
            g.computeBoundingSphere();
            var mat = S.patch(new T.MeshStandardMaterial({ color: new T.Color(d.c[0], d.c[1], d.c[2]), roughness: d.r, metalness: d.m }), {});
            mat.envMapIntensity = 1.0;
            var mesh = new T.Mesh(g, mat); mesh.castShadow = true; mesh.receiveShadow = true; mesh.matrixAutoUpdate = false;
            sc.add(mesh); sc.userData.tris += bk.tris; self.markMats = (self.markMats || []).concat([mat]);
          });
          // its reflection: the same shapes upside down under a dark floor, fading out a little way down
          var FY = -1.335;
          sc.children.slice().forEach(function (m) {
            var rm = S.patch(new T.MeshStandardMaterial({ color: m.material.color.clone(), roughness: m.material.roughness, metalness: 0.0, transparent: true }), { under: [FY, 0.95, 0.9] });
            rm.envMapIntensity = 1.0;
            var r = new T.Mesh(m.geometry, rm); r.scale.y = -1; r.position.y = 2 * FY; r.renderOrder = 1; r.updateMatrix(); r.matrixAutoUpdate = false; sc.add(r); self.markMats.push(rm);
          });
          var fl = S.patch(new T.MeshStandardMaterial({ color: new T.Color(0.012, 0.012, 0.013), roughness: 0.5, metalness: 0.0, transparent: true, opacity: 0.66, depthWrite: false }), { spec: 0.12, pool: [0, FY, 0.4, 0.6, 8.0] });
          fl.envMapIntensity = 0.08;
          var floor = new T.Mesh(new T.PlaneGeometry(90, 44), fl); floor.rotation.x = -Math.PI / 2; floor.position.set(0, FY, 21.1); floor.receiveShadow = true; floor.renderOrder = 2; floor.updateMatrix(); floor.matrixAutoUpdate = false; sc.add(floor);
          // a wall close behind, lit in a pool, for the logo's shadow to slide across as the light moves; and the same wall again, seen in the floor
          [1, -1].forEach(function (up) {
            var wl = S.patch(new T.MeshStandardMaterial({ color: new T.Color(0.026, 0.028, 0.031), roughness: 0.92, metalness: 0.0 }), { spec: 0.2, pool: [0, up > 0 ? 0.1 : 2 * FY - 0.1, -0.9, 1.2, 8.5] });
            wl.envMapIntensity = 0.12;
            var back = new T.Mesh(new T.PlaneGeometry(90, 24), wl); back.position.set(0, FY + up * 12, -0.9); back.receiveShadow = up > 0; back.updateMatrix(); back.matrixAutoUpdate = false; sc.add(back);
            self.markMats.push(wl);
          });
          self.markMats.push(fl);
        }).catch(function () { /* no logo file: the closing shot is just the name */ });
      }
      // the outlines in an SVG path that only uses M, m, l, c and z (as the site's logo does), curves cut into short lines
      function svgSubpaths(d) {
        var tok = d.match(/[a-zA-Z]|-?\d*\.?\d+(?:e[-+]?\d+)?/g) || [], i = 0, x = 0, y = 0, sx = 0, sy = 0, cmd = '', out = [], curr = null;
        function num() { return parseFloat(tok[i++]); }
        while (i < tok.length) {
          if (/[a-zA-Z]/.test(tok[i])) cmd = tok[i++];
          if (cmd === 'M' || cmd === 'm') { var nx = num(), ny = num(); if (cmd === 'm') { nx += x; ny += y; } x = sx = nx; y = sy = ny; curr = [[x, y]]; out.push(curr); cmd = cmd === 'M' ? 'L' : 'l'; }
          else if (cmd === 'L' || cmd === 'l') { var lx = num(), ly = num(); if (cmd === 'l') { lx += x; ly += y; } x = lx; y = ly; curr.push([x, y]); }
          else if (cmd === 'C' || cmd === 'c') {
            var x1 = num(), y1 = num(), x2 = num(), y2 = num(), x3 = num(), y3 = num();
            if (cmd === 'c') { x1 += x; y1 += y; x2 += x; y2 += y; x3 += x; y3 += y; }
            var len = Math.hypot(x1 - x, y1 - y) + Math.hypot(x2 - x1, y2 - y1) + Math.hypot(x3 - x2, y3 - y2), n = clamp(Math.ceil(len / 55), 2, 14);
            for (var k = 1; k <= n; k++) { var t = k / n, u = 1 - t; curr.push([u * u * u * x + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3, u * u * u * y + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3]); }
            x = x3; y = y3;
          } else if (cmd === 'Z' || cmd === 'z') { x = sx; y = sy; }
          else i++;
        }
        // drop a closing point that repeats the first, and points that sit on top of the one before
        return out.map(function (p) {
          var q = []; p.forEach(function (pt) { var l = q[q.length - 1]; if (!l || Math.hypot(pt[0] - l[0], pt[1] - l[1]) > 1.5) q.push(pt); });
          if (q.length > 2 && Math.hypot(q[0][0] - q[q.length - 1][0], q[0][1] - q[q.length - 1][1]) < 1.5) q.pop();
          return q;
        });
      }

      /* --- sky and the light it gives --- */
      function buildSky() {
        skyU = { uSunDir: { value: new T.Vector3(0, 1, 0) }, uSunCol: { value: new T.Vector3(1, 1, 1) }, uZen: { value: new T.Vector3() }, uHor: { value: new T.Vector3() }, uWarm: { value: new T.Vector3() }, uGroundCol: { value: new T.Vector3() },
          uGlow: { value: 1 }, uCloud: { value: 0.4 }, uDisc: { value: 1 }, uTime: U.uTime, uK: { value: 1 }, uStudio: { value: 0 }, uNoise: U.uNoise };
        var mat = new T.ShaderMaterial({ uniforms: skyU, vertexShader: 'varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }', fragmentShader: SKY_FRAG, side: T.BackSide, depthWrite: false, depthTest: true });
        sky = new T.Mesh(new T.SphereGeometry(1, 48, 24), mat); sky.frustumCulled = false; sky.renderOrder = 1000; sky.matrixAutoUpdate = false;
      }
      function sunDir(look, out) {
        var s = look.sun, az = s.az * Math.PI / 180, el = s.el * Math.PI / 180;
        if (s.local && locals[s.local]) az += locals[s.local].rot;
        return out.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
      }
      function setSky(look) {
        var k = look.sky, s = look.sun;
        sunDir(look, skyU.uSunDir.value); skyU.uSunCol.value.set(s.col[0], s.col[1], s.col[2]).multiplyScalar(s.k * 0.5);
        skyU.uZen.value.fromArray(k.zen); skyU.uHor.value.fromArray(k.hor); skyU.uWarm.value.fromArray(k.warm); skyU.uGroundCol.value.fromArray(k.ground);
        skyU.uGlow.value = k.glow; skyU.uCloud.value = k.cloud; skyU.uK.value = k.k; skyU.uStudio.value = k.studio ? 1 : 0;
      }
      // the sky of each look, blurred into the picture three.js lights things from
      function makeEnvs() {
        var pm = new T.PMREMGenerator(renderer), sc = new T.Scene();
        sky.scale.setScalar(50); sky.updateMatrix(); sc.add(sky);
        Object.keys(LOOKS).forEach(function (name) {
          setSky(LOOKS[name]); skyU.uDisc.value = 0;
          envs[name] = pm.fromScene(sc, 0.02, 0.1, 100);
        });
        sc.remove(sky); pm.dispose(); skyU.uDisc.value = 1;
      }

      /* --- the screen side: buffers and passes --- */
      function buildPost() {
        var fsGeo = new T.PlaneGeometry(2, 2); post.scene = new T.Scene(); post.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
        post.quad = new T.Mesh(fsGeo, null); post.quad.frustumCulled = false; post.scene.add(post.quad);
        function mat(frag, uniforms) { return new T.ShaderMaterial({ uniforms: uniforms, vertexShader: FS_VERT, fragmentShader: frag, depthTest: false, depthWrite: false }); }
        post.m = {
          pre: mat(BLOOM_PRE, { tSrc: { value: null }, uTexel: { value: new T.Vector2() }, uExp: { value: 1 }, uThr: { value: 1.0 } }),
          down: mat(BLOOM_DOWN, { tSrc: { value: null }, uTexel: { value: new T.Vector2() } }),
          up: mat(BLOOM_UP, { tSrc: { value: null }, tAdd: { value: null }, uTexel: { value: new T.Vector2() }, uMix: { value: 1 } }),
          rmask: mat(RAY_MASK, { tSrc: { value: null }, tDepth: { value: null }, uSun: { value: new T.Vector2() }, uAsp: { value: new T.Vector2(1, 1) }, uExp: { value: 1 } }),
          rblur: mat(RAY_BLUR, { tSrc: { value: null }, uSun: { value: new T.Vector2() }, uStep: { value: 0.1 } }),
          ao: mat(AO_FRAG, { tDepth: { value: null }, uPx: { value: new T.Vector2() }, uTan: { value: new T.Vector2() }, uNear: { value: 0.25 }, uFar: { value: 2400 }, uRad: { value: 0.9 }, uProj: { value: 500 }, uInt: { value: 1.25 } }),
          aoblur: mat(AO_BLUR, { tSrc: { value: null }, uDir: { value: new T.Vector2() } }),
          dof: mat(DOF_FRAG, { tSrc: { value: null }, tDepth: { value: null }, uPx: { value: new T.Vector2() }, uNear: { value: 0.25 }, uFar: { value: 2400 }, uFocus: { value: 50 }, uAp: { value: 3 }, uMax: { value: 10 } }),
          fin: mat(FINAL_FRAG, { tScene: { value: null }, tBloom: { value: null }, tRays: { value: null }, tAO: { value: null }, tDof: { value: null },
            uExp: { value: 1 }, uBloom: { value: 0.5 }, uRays: { value: 0 }, uAO: { value: 0 }, uDof: { value: 0 }, uFade: { value: 0 }, uWhite: { value: 0 }, uVig: { value: 0.42 }, uGrain: { value: 0.03 }, uCA: { value: 0.006 }, uTime: U.uTime,
            uSat: { value: 1 }, uCon: { value: 1 }, uGamma: { value: 1 }, uLift: { value: new T.Vector3() }, uGain: { value: new T.Vector3(1, 1, 1) }, uRayCol: { value: new T.Vector3(1, 0.8, 0.6) }, uRes: { value: new T.Vector2() } })
        };
        post.black = new T.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); post.black.needsUpdate = true;
        post.white = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); post.white.needsUpdate = true;
        post.rts = [];
      }
      function rt(w, h, o) {
        o = o || {};
        var t = new T.WebGLRenderTarget(Math.max(1, w), Math.max(1, h), { type: o.type || T.HalfFloatType, format: T.RGBAFormat, depthBuffer: !!o.depth, samples: o.samples || 0, minFilter: T.LinearFilter, magFilter: T.LinearFilter, generateMipmaps: false });
        if (o.depth) { t.depthTexture = new T.DepthTexture(Math.max(1, w), Math.max(1, h)); t.depthTexture.type = T.UnsignedIntType; t.depthTexture.minFilter = t.depthTexture.magFilter = T.NearestFilter; }
        post.rts.push(t);
        return t;
      }
      function allocate() {
        post.rts.forEach(function (t) { if (t.depthTexture) t.depthTexture.dispose(); t.dispose(); }); post.rts = [];
        var w = size.w, h = size.h, hw = Math.ceil(w / 2), hh = Math.ceil(h / 2);
        var samples = P.msaa !== undefined ? parseInt(P.msaa, 10) || 0 : (Q > 0 ? 4 : 2);
        post.main = rt(w, h, { depth: true, samples: Math.min(samples, renderer.capabilities.maxSamples || 4) });
        post.bd = []; post.bu = [];
        var levels = Q > 0 ? 5 : 4, bw = hw, bh = hh;
        for (var i = 0; i < levels; i++) { post.bd.push(rt(bw, bh)); if (i < levels - 1) post.bu.push(rt(bw, bh)); bw = Math.ceil(bw / 2); bh = Math.ceil(bh / 2); }
        post.ray = [rt(Math.ceil(w / 4), Math.ceil(h / 4)), rt(Math.ceil(w / 4), Math.ceil(h / 4))];
        post.ao = Q > 0 ? [rt(hw, hh), rt(hw, hh)] : null;
        post.dof = Q > 1 ? rt(hw, hh) : null;
      }
      function pass(material, target) { post.quad.material = material; renderer.setRenderTarget(target || null); renderer.render(post.scene, post.cam); }

      function layout() {
        var vw = W.innerWidth, vh = W.innerHeight, asp = vw / vh;
        tall = asp < 1.15; root.classList.toggle('tall', tall);
        // a wide film with bars on ordinary screens; the whole screen on a phone held upright
        var film = tall ? asp : Math.max(asp, 2.0), cw = vw, chh = Math.round(vw / film);
        if (chh > vh) { chh = vh; cw = Math.round(vh * film); }
        stage.style.width = cw + 'px'; stage.style.height = chh + 'px';
        var dpr = Math.min(W.devicePixelRatio || 1, Q > 1 ? 2 : Q > 0 ? 1.5 : 1.25), budget = Q > 1 ? 3.4e6 : Q > 0 ? 1.7e6 : 0.9e6;
        var sc = Math.min(1, Math.sqrt(budget / (cw * dpr * chh * dpr))) * size.scale * (P.scale ? parseFloat(P.scale) : 1);
        size.cssW = cw; size.cssH = chh; size.w = Math.max(64, Math.round(cw * dpr * sc)); size.h = Math.max(64, Math.round(chh * dpr * sc));
        renderer.setSize(size.w, size.h, false);
        cam.aspect = size.w / size.h; cam.updateProjectionMatrix();
        allocate();
      }
      var rz = 0;
      function onResize() { clearTimeout(rz); rz = setTimeout(function () { if (!st.stopped) { layout(); if (clock.paused) draw(); } }, 120); }
      function onVis() { clock.last = 0; }

      /* --- a shot comes on --- */
      var tmpV = null, curve = {}, curveAt = {};
      function activate(shot) {
        cur = shot; var look = LOOKS[shot.look], sc = scenes[shot.set];
        if (!sc) return;
        setSky(look);
        var sd = skyU.uSunDir.value;
        U.uSunDir.value.copy(sd); U.uSunCol.value.setRGB(look.sun.col[0] * look.sun.k, look.sun.col[1] * look.sun.k, look.sun.col[2] * look.sun.k);
        var f = look.fog; U.uFog.value.set(f.d, f.fall, 0, f.reach); U.uFogCol.value.setRGB(f.col[0], f.col[1], f.col[2]); U.uFogSun.value.setRGB(f.sun[0], f.sun[1], f.sun[2]);
        U.uWind.value = look.wind; U.uLit.value.setRGB(1.6, 0.95, 0.42).multiplyScalar(look.lit === undefined ? 1 : look.lit); U.uGround.value = (shot.shadow.local && locals[shot.shadow.local] ? locals[shot.shadow.local].y || 0 : 0);
        sc.environment = envs[shot.look].texture; sc.environmentIntensity = look.env;
        sc.add(sky); sc.add(sun); sc.add(sun.target);
        sun.color.setRGB(look.sun.col[0], look.sun.col[1], look.sun.col[2]); sun.intensity = look.sun.k;
        var c = place(shot.shadow.c, shot.shadow.local), half = shot.shadow.size / 2;
        sun.target.position.set(c[0], c[1], c[2]); sun.position.set(c[0] + sd.x * 600, c[1] + sd.y * 600, c[2] + sd.z * 600);
        var sh = sun.shadow.camera; sh.left = -half; sh.right = half; sh.top = half; sh.bottom = -half; sh.near = 50; sh.far = 1200; sh.updateProjectionMatrix();
        sun.shadow.bias = -0.00012 * shot.shadow.size / 200; sun.shadow.normalBias = 0.03 * shot.shadow.size / 200 + 0.012;
        sun.updateMatrixWorld(); sun.target.updateMatrixWorld();
        renderer.shadowMap.needsUpdate = true;
        var g = look.grade, fu = post.m.fin.uniforms;
        fu.uLift.value.fromArray(g.lift); fu.uGain.value.fromArray(g.gain); fu.uGamma.value = g.gamma; fu.uSat.value = g.sat; fu.uCon.value = g.con;
        fu.uRayCol.value.set(look.sun.col[0], look.sun.col[1], look.sun.col[2]);
        // the camera's path
        var path = tall && shot.tall ? shot.tall : shot.cam, loc = shot.cam.local;
        curve = new T.CatmullRomCurve3(path.pos.map(function (p) { p = place(p, loc); return new T.Vector3(p[0], p[1], p[2]); }), false, 'centripetal');
        curveAt = new T.CatmullRomCurve3(path.at.map(function (p) { p = place(p, loc); return new T.Vector3(p[0], p[1], p[2]); }), false, 'centripetal');
        curve.fov = path.fov;
        // labels
        cap.classList.remove('show'); title.classList.remove('show');
        if (shot.cap) { clearTimeout(activate.t); activate.t = setTimeout(function () { if (cur !== shot || st.stopped) return; cap.querySelector('small').textContent = shot.cap[0]; cap.querySelector('b').textContent = shot.cap[1]; cap.style.setProperty('--ai-acc', shot.set === 'chicago' ? '#C0392B' : '#F58025'); cap.classList.add('show'); }, clock.paused ? 0 : 650); }
      }

      var vPos, vAt, vTmp, proj;
      function frameAt(t) {
        t = clamp(t, 0, DUR - 0.001);
        var shot = SHOTS[SHOTS.length - 1], i;
        for (i = 0; i < SHOTS.length; i++) if (t < SHOTS[i].t0 + SHOTS[i].dur) { shot = SHOTS[i]; break; }
        if (shot !== cur) activate(shot);
        if (!scenes[shot.set]) return null;
        var look = LOOKS[shot.look], lt = t - shot.t0, f = clamp(lt / shot.dur, 0, 1);
        var e = shot.ease === 'in' ? Math.pow(f, 1.7) : lerp(f, f * f * (3 - 2 * f), 0.55);
        vPos = vPos || new T.Vector3(); vAt = vAt || new T.Vector3(); vTmp = vTmp || new T.Vector3();
        if (P.cam) { var c = P.cam.split(',').map(parseFloat); vPos.set(c[0], c[1], c[2]); vAt.set(c[3], c[4], c[5]); cam.fov = c[6] || 40; }
        else {
          curve.getPoint(e, vPos); curveAt.getPoint(e, vAt);
          // the faint drift of a camera on a crane
          vPos.x += Math.sin(t * 0.83) * 0.02 + Math.sin(t * 1.9 + 1) * 0.008; vPos.y += Math.sin(t * 1.07 + 2) * 0.014;
          var fv = lerp(curve.fov[0], curve.fov[1], e);
          // the lens is given for a 16:9 screen: wider screens keep its width, narrower ones open it up to keep enough of it
          var a = cam.aspect, hf = 2 * Math.atan(Math.tan(fv * Math.PI / 360) * 16 / 9);
          cam.fov = a >= 16 / 9 ? 2 * Math.atan(Math.tan(hf / 2) / a) * 180 / Math.PI : tall ? fv : Math.min(70, 2 * Math.atan(Math.tan(hf / 2) / a) * 180 / Math.PI);
        }
        cam.position.copy(vPos); cam.lookAt(vAt); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
        if (shot.id === 'mark') {   // the light swings slowly across the logo, and its shadow with it
          var ma = lerp(-34, 30, e) * Math.PI / 180, me = 24 * Math.PI / 180, sd2 = U.uSunDir.value;
          sd2.set(Math.sin(ma) * Math.cos(me), Math.sin(me), Math.cos(ma) * Math.cos(me));
          sun.position.set(sd2.x * 600, sd2.y * 600, sd2.z * 600); sun.updateMatrixWorld();
          renderer.shadowMap.needsUpdate = true;
        }
        sky.position.copy(vPos); sky.scale.setScalar(2000); sky.updateMatrix();
        // labels go a little before the cut
        if (shot.cap && lt > shot.dur - 0.75) cap.classList.remove('show');
        if (shot.id === 'mark') { if (lt > 1.5) title.classList.add('show'); }
        // in and out
        var fu = post.m.fin.uniforms, fade = 1, white = 0;
        if (shot === SHOTS[0]) fade = sstep(0, 1.1, lt);
        if (shot.out === 'white') white = sstep(shot.dur - 1.15, shot.dur - 0.05, lt);
        if (shot.in === 'white') white = 1 - sstep(0.0, 1.3, lt);
        if (shot.id === 'nassau') fade = sstep(0, 0.55, lt);
        if (shot.id === 'chapel') fade = Math.min(1, 0.0 + sstep(-0.1, 0.3, lt));
        if (SHOTS[i + 1] && SHOTS[i + 1].id === 'nassau') fade *= 1 - sstep(shot.dur - 0.5, shot.dur, lt);
        if (shot.id === 'mark') fade *= 1 - sstep(shot.dur - 0.9, shot.dur - 0.05, lt);
        fu.uFade.value = fade; fu.uWhite.value = white;
        fu.uExp.value = look.exp; fu.uBloom.value = look.bloom + white * 1.5;
        post.rayAmt = look.rays;
        post.focus = shot.focus ? lerp(shot.focus[0], shot.focus[1], e) : 50;
        U.uTime.value = t;
        return shot;
      }

      function draw() {
        var shot = frameAt(clock.t); if (!shot) return;
        var sc = scenes[shot.set], m = post.m, w = size.w, h = size.h, fu = m.fin.uniforms, i;
        renderer.info.reset();
        renderer.setRenderTarget(post.main); renderer.clear(); renderer.render(sc, cam);
        var src = post.main.texture, depth = post.main.depthTexture, exp = fu.uExp.value;
        var nopost = P.nopost !== undefined;
        // bloom
        m.pre.uniforms.tSrc.value = src; m.pre.uniforms.uTexel.value.set(1 / w, 1 / h); m.pre.uniforms.uExp.value = exp; pass(m.pre, post.bd[0]);
        for (i = 1; i < post.bd.length; i++) { m.down.uniforms.tSrc.value = post.bd[i - 1].texture; m.down.uniforms.uTexel.value.set(1 / post.bd[i - 1].width, 1 / post.bd[i - 1].height); pass(m.down, post.bd[i]); }
        var last = post.bd[post.bd.length - 1];
        for (i = post.bu.length - 1; i >= 0; i--) { m.up.uniforms.tSrc.value = last.texture; m.up.uniforms.tAdd.value = post.bd[i].texture; m.up.uniforms.uTexel.value.set(0.5 / last.width, 0.5 / last.height); m.up.uniforms.uMix.value = 1.0; pass(m.up, post.bu[i]); last = post.bu[i]; }
        fu.tBloom.value = nopost ? post.black : last.texture;
        // shafts of light from the sun, when it is in front of the camera
        var rays = 0;
        if (post.rayAmt > 0 && !nopost) {
          proj = proj || new T.Vector3(); proj.copy(skyU.uSunDir.value).multiplyScalar(1000).add(cam.position).project(cam);
          var facing = vTmp.set(0, 0, -1).transformDirection(cam.matrixWorld).dot(skyU.uSunDir.value);
          if (facing > 0.15 && Math.abs(proj.x) < 1.6 && Math.abs(proj.y) < 1.6) {
            var su = (proj.x + 1) / 2, sv = (proj.y + 1) / 2;
            m.rmask.uniforms.tSrc.value = src; m.rmask.uniforms.tDepth.value = depth; m.rmask.uniforms.uSun.value.set(su, sv); m.rmask.uniforms.uAsp.value.set(w / h, 1); m.rmask.uniforms.uExp.value = exp; pass(m.rmask, post.ray[0]);
            m.rblur.uniforms.uSun.value.set(su, sv);
            m.rblur.uniforms.tSrc.value = post.ray[0].texture; m.rblur.uniforms.uStep.value = 1 / 6; pass(m.rblur, post.ray[1]);
            m.rblur.uniforms.tSrc.value = post.ray[1].texture; m.rblur.uniforms.uStep.value = 1 / 36; pass(m.rblur, post.ray[0]);
            rays = post.rayAmt * sstep(0.15, 0.5, facing);
            // under the arch the shafts would smear the hanging lantern's shadow across the vault: they thin out on the way in
            if (shot.rayFade) rays *= 1 - 0.62 * sstep(shot.rayFade[0], shot.rayFade[1], (clock.t - shot.t0) / shot.dur);
          }
        }
        fu.tRays.value = rays > 0 ? post.ray[0].texture : post.black; fu.uRays.value = rays;
        // soft shade in corners and under ledges
        if (post.ao && !nopost && P.noao === undefined && shot.id !== 'mark') {
          var th = Math.tan(cam.fov * Math.PI / 360), a = m.ao.uniforms;
          a.tDepth.value = depth; a.uPx.value.set(1 / post.ao[0].width, 1 / post.ao[0].height); a.uTan.value.set(th * cam.aspect, th); a.uNear.value = cam.near; a.uFar.value = cam.far; a.uProj.value = post.ao[0].height / (2 * th);
          pass(m.ao, post.ao[0]);
          m.aoblur.uniforms.tSrc.value = post.ao[0].texture; m.aoblur.uniforms.uDir.value.set(1 / post.ao[0].width, 0); pass(m.aoblur, post.ao[1]);
          m.aoblur.uniforms.tSrc.value = post.ao[1].texture; m.aoblur.uniforms.uDir.value.set(0, 1 / post.ao[0].height); pass(m.aoblur, post.ao[0]);
          fu.tAO.value = post.ao[0].texture; fu.uAO.value = 0.9;
        } else { fu.tAO.value = post.white; fu.uAO.value = 0; }
        // a lens: what is far from the point of focus goes soft
        if (post.dof && !nopost && P.nodof === undefined) {
          var d = m.dof.uniforms; d.tSrc.value = src; d.tDepth.value = depth; d.uPx.value.set(1 / post.dof.width, 1 / post.dof.height); d.uNear.value = cam.near; d.uFar.value = cam.far; d.uFocus.value = post.focus; d.uAp.value = shot.id === 'mark' ? 0.9 : 2.6; d.uMax.value = post.dof.height / 90;
          pass(m.dof, post.dof); fu.tDof.value = post.dof.texture; fu.uDof.value = 1;
        } else { fu.tDof.value = post.black; fu.uDof.value = 0; }
        fu.tScene.value = src; fu.uRes.value.set(w, h);
        pass(m.fin, null);
      }

      // draw each shot once, small, behind the cover: the programs are compiled and the sets are on the card before the film starts
      function warm() {
        var keep = { w: size.w, h: size.h }, i = 0;
        clock.paused = true;
        function one() {
          if (st.stopped || i >= SHOTS.length) return Promise.resolve();
          var shot = SHOTS[i++]; clock.t = shot.t0 + 0.01;
          if (scenes[shot.set]) { try { draw(); } catch (e) { return Promise.reject(e); } }
          return frame().then(one);
        }
        return one().then(function () { clock.paused = false; clock.t = 0; cur = null; });
      }

      // How long a frame really takes on this computer: each campus shot drawn twice (the first time also draws its
      // shadows) and the card made to finish before the clock is read. Too slow, and the picture is made smaller;
      // far too slow, and the film bows out before it has shown anything.
      function measure() {
        if (dev && P.bench === undefined) return Promise.resolve();
        var list = SHOTS.filter(function (s) { return s.set !== 'mark' && scenes[s.set]; }), px = new Uint8Array(4);
        function pass() {
          var n = 0, worst = 0;
          cur = null;
          function one() {
            if (st.stopped || n >= list.length * 2) return Promise.resolve(worst);
            var shot = list[n >> 1], second = n & 1; n++;
            clock.t = shot.t0 + shot.dur * 0.5;
            var t0 = performance.now();
            try { draw(); renderer.setRenderTarget(null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); } catch (e) { return Promise.reject(e); }
            if (second) worst = Math.max(worst, performance.now() - t0);
            return frame().then(one);
          }
          return one();
        }
        clock.paused = true;
        return pass().then(function (worst) {
          self.ms = worst;
          if (st.stopped || worst <= 24) return;
          if (worst > 90 && !opts.force) throw new Error('too slow (' + Math.round(worst) + ' ms a frame)');
          size.scale = clamp(Math.sqrt(19 / worst), 0.5, 1); layout();
          return pass().then(function (again) {
            self.ms = again;
            if (again > 48 && !opts.force) throw new Error('too slow (' + Math.round(again) + ' ms a frame)');
          });
        }).then(function () { clock.paused = false; clock.t = 0; cur = null; });
      }

      self.start = function () {
        self.started = true;
        root.classList.add('on');
        if (opts.onStart) { try { opts.onStart(); } catch (e) {} }
        if (P.t !== undefined && dev) { clock.paused = true; clock.t = parseFloat(P.t) || 0; draw(); W.__film = api(); D.documentElement.setAttribute('data-film', 'ready'); return; }
        if (dev) W.__film = api();
        clock.t = 0; clock.last = 0;
        raf = requestAnimationFrame(tick);
      };
      function tick(now) {
        if (st.stopped) return;
        raf = requestAnimationFrame(tick);
        if (D.hidden) { clock.last = 0; return; }
        var dt = clock.last ? Math.min(0.1, (now - clock.last) / 1000) : 0; clock.last = now;
        if (!clock.paused) clock.t += dt;
        if (clock.t >= DUR) { finish('end'); return; }
        draw();
        // a computer that can't keep up gets a smaller picture, then, if it still can't, the film ends early
        frames++;
        if (dt > 0 && frames > 20 && !dev) {
          slow = dt > 0.034 ? slow + dt : Math.max(0, slow - dt * 0.5);
          if (slow > 1.0) { slow = 0; if (size.scale > 0.5) { size.scale *= 0.8; layout(); } else if (dt > 0.09) finish('slow'); }
        }
      }
      function api() {
        return {
          seek: function (t) { clock.paused = true; clock.t = t; draw(); }, play: function () { clock.paused = false; clock.last = 0; if (!raf) raf = requestAnimationFrame(tick); },
          info: function () { var o = { q: Q, gpu: self.gpu, ms: self.ms, scale: size.scale, w: size.w, h: size.h, dur: DUR, calls: renderer.info.render.calls, tris: renderer.info.render.triangles, sets: {} }; for (var k in scenes) o.sets[k] = scenes[k].userData.tris; return o; },
          shots: SHOTS, looks: LOOKS, redraw: draw, renderer: renderer, scenes: scenes, cam: cam, three: T, canvas: canvas,
          relook: function () { makeEnvsAgain(); cur = null; draw(); },
          view: function (v) { P.cam = v || ''; draw(); }
        };
      }
      function makeEnvsAgain() { Object.keys(envs).forEach(function (k) { envs[k].dispose(); }); makeEnvs(); }

      self.dispose = function () {
        W.removeEventListener('resize', onResize); D.removeEventListener('visibilitychange', onVis);
        try {
          Object.keys(scenes).forEach(function (k) { scenes[k].traverse(function (o) { if (o.geometry) o.geometry.dispose(); }); });
          Object.keys(envs).forEach(function (k) { envs[k].dispose(); });
          post.rts.forEach(function (t) { if (t.depthTexture) t.depthTexture.dispose(); t.dispose(); });
          for (var k in post.m) post.m[k].dispose();
          (self.markMats || []).forEach(function (m) { m.dispose(); });
          if (sun.shadow.map) sun.shadow.map.dispose();
          sky.geometry.dispose(); sky.material.dispose(); post.quad.geometry.dispose(); post.black.dispose(); post.white.dispose();
          S.dispose();
          renderer.dispose(); renderer.forceContextLoss();
        } catch (e) {}
      };
    }
    return st.promise;
  }

  W.ASIntro = { play: play, stop: function () { if (running && running.finish) running.finish('skip'); }, get playing() { return !!running; }, duration: DUR, version: VER };
})();
