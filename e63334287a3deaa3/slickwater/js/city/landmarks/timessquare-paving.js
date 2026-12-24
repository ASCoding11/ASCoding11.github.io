/*
 * What Times Square is paved with, 42nd to 47th Street, from house to house: since 2016 charcoal slabs of concrete 0.5 by 1.5 m laid along Broadway (squarer ones north of 46th), some of them with steel discs let in,
 * white strips here and there, the subway's wide black gratings; round the red steps a paler grey with speckled slabs strewn in. After photographs (credits/timessquare.md).
 * The slabs' real pattern isn't known to us: sizes and which slab is which are read off pictures or left to chance.
 *
 * It draws nothing of its own: a few lines more in the ground's shader (js/city/ground.js), put in as it is made. If the line it looks for is ever gone, the old paving stays and the console says so.
 */
(function () {
  'use strict';
  var G = RP.Ground, init = G.init, AT = 'if (cl == 2) { if (walk == 1 || walk == 2)';
  // the gratings: x, z, x, z
  var GR = [[-19.5, -74, -14.2, -58], [-15.5, -52, -11.2, -38], [27.4, 90, 32.6, 116], [29, 122, 33, 136], [13.4, 168, 19.4, 186], [24, 200, 29.6, 218], [-31, -140, -27, -124]].map(function (g) { return 'step(' + g[0].toFixed(1) + ', P.x) * step(P.x, ' + g[2].toFixed(1) + ') * step(' + g[1].toFixed(1) + ', P.z) * step(P.z, ' + g[3].toFixed(1) + ')'; }).join(' + ');
  var CODE = [
    'if (up && (cl == 1 || cl == 5 || cl == 6) && P.z > -174.0 && P.z < 230.0 && P.x > -19.0 + 0.275 * min(P.z, 0.0) && P.x < (P.z < -1.0 ? 15.0 : 21.0 + 0.172 * P.z)) {',
    '  vec2 wx = vec2(length(vec2(dFdx(P.x), dFdy(P.x))), length(vec2(dFdx(P.z), dFdy(P.z)))) + 1e-4; bool lng = P.z > -88.0; vec2 z = lng ? vec2(1.52, 0.51) : vec2(1.22, 0.76), pq = lng ? P.zx : P.xz; if (lng) wx = wx.yx; float row = floor(pq.y / z.y), sx = pq.x + z.x * 0.25 * floor(h21(vec2(row, 7.0)) * 4.0); vec2 f = vec2(floor(sx / z.x), row); float a = h21(f + 3.0), b = h21(f + 19.0), fine = smoothstep(1.4, 0.3, w), pale = smoothstep(-93.0, -96.0, P.z);',
    '  float j = max(grid(sx, z.x, 0.009, wx.x), grid(pq.y, z.y, 0.009, wx.y)); if (lng) wx = wx.yx; vec3 s = mix(vec3(0.050, 0.050, 0.051), vec3(0.108, 0.107, 0.104), pale) * (1.0 + 0.26 * (a - 0.5) * fine); float sp = step(mix(0.93, 0.76, pale), b);',
    '  s = mix(s, mix(vec3(0.080, 0.080, 0.079), vec3(0.205, 0.203, 0.195), pale) * (w < 0.03 ? mix(1.0, 0.62 + 0.76 * h21(floor(P.xz / 0.016)), smoothstep(0.03, 0.01, w)) : 1.0), sp * mix(0.9, 1.0, pale) * fine);',
    '  if (w < 0.05) { vec2 d = fract(P.xz / 0.152) - 0.5; float k = step(0.62, h21(floor(f / vec2(2.0, 3.0)) + 31.0)) * step(0.35, b) * step(0.45, h21(floor(P.xz / 0.152) + 5.0)) * smoothstep(0.105 + w * 3.0, 0.095 - w, length(d)) * smoothstep(0.05, 0.02, w) * (1.0 - pale); s = mix(s, vec3(0.42, 0.42, 0.43), k * 0.8); gMetal = k * 0.7; }',
    // white strips, one or two in every stretch of nine metres
    '  { vec2 g = floor(P.xz / vec2(7.32, 9.12)), o = P.xz - (g + 0.5) * vec2(7.32, 9.12) - (vec2(h21(g + 2.0), h21(g + 6.0)) - 0.5) * vec2(3.0, 5.0); if (h21(g + 13.0) < 0.3) o = o.yx; float k = step(0.42, h21(g + 21.0)) * step(abs(o.x), 1.22) * cov(o.y, -0.075, 0.075, w); s = mix(s, vec3(0.40, 0.40, 0.38), k); j *= 1.0 - k; }',
    '  float gr = clamp(' + GR + ', 0.0, 1.0); s *= (1.0 - 0.55 * j) * (0.86 + 0.20 * n2 + 0.10 * n1); s *= 1.0 - 0.30 * smoothstep(0.58, 0.80, vn(P.xz * 0.9 + 44.0)) * fine;',
    '  if (gr > 0.0) { float bar = grid(P.x, 0.032, 0.007, wx.x), fr = max(grid(P.z, 1.52, 0.05, wx.y), grid(P.x, 0.88, 0.05, wx.x)); s = mix(s, mix(mix(vec3(0.008), vec3(0.10, 0.098, 0.095), max(bar, grid(P.z, 0.10, 0.008, wx.y))), vec3(0.095, 0.092, 0.088), fr), gr); }',
    '  if (w < 0.02) { vec2 g = floor(P.xz / 0.24), o = (fract(P.xz / 0.24) - 0.5 - (vec2(h21(g + 5.0), h21(g + 8.0)) - 0.5) * 0.7) * 0.24; s = mix(s, vec3(0.035), step(h21(g + 3.0), 0.34) * smoothstep(0.016, 0.010, length(o)) * smoothstep(0.02, 0.008, w) * 0.7 * (1.0 - gr)); }',
    '  c = s; nn *= 0.35; gRough = mix(0.62, 0.52, a); hgt = 0.6; }'].join('\n');
  G.init = function () {
    init.apply(this, arguments); var was = G.mat && G.mat.onBeforeCompile; if (!was) return;
    G.mat.onBeforeCompile = function (s) { was.apply(this, arguments); if (s.fragmentShader.indexOf(AT) < 0) { console.warn('timessquare-paving: the ground has changed, the slabs are not laid'); return; } s.fragmentShader = s.fragmentShader.replace(AT, CODE + '\n' + AT); };
  };
})();
