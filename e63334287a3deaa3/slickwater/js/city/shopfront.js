/*
 * The street floor of every ordinary building (RP.Shopfront): shop windows with their signs, house doors, lobbies, loading doors.
 *
 * It is the middle of the walls' shader (js/city/facade.js puts GLSL in where its main says GROUNDFLOOR), worked out per pixel in metres:
 *   in    u along the wall (m), y above the street, L the wall's length, gh height of the street floor, shop (is it a shop front), base (the style's
 *         street floor without shops), si style, seed, cW cT cD the building's wall, trim and dark colours, w the size of a pixel, v the way to the eye,
 *         sn the way to the sun, uHr the hour (night.js)
 *   out   wall, fRough, nt (relief), fMetal, fSun, fOcc, fEmi, wGlass and cGlass (glass and what is behind it), f0
 */
(function () {
  'use strict';
  var S = RP.Shopfront = {};
  S.SIGNS = 'assets/tex/signs.webp?v=1';   // the shop signs, four across and 32 down (tools/signs); alpha: how much of it lights up at night
  // which room (tools/tex/rooms.py) goes with which sign (tools/signs), four a row from the top: a letter for each, a = 0
  S.TRADE = 'kacm tmkf jbtp cjcr lfma jakt kbcp aekj dkfk cmnj hpam kdkc ttpf mcaj skde nijf mnaj tlcf krld sqmf rhnt lfnl gjka njkd mcsn tjmc akgq aiko ckji kpte hsjm nkaj';

  S.GLSL = [
    '    float g = gh, sb = 0.0; bool side = L < 4.0;',
    '    if (shop) {',
    '      float n = max(1.0, floor(L / 6.2 + 0.5)), sw = L / n, si2 = clamp(floor(u / sw), 0.0, n - 1.0), sx = u - si2 * sw, id = si2 * 13.0 + seed + vD.y * 0.0, r1 = h11(id), r2 = h11(id + 2.3), r3 = h11(id + 6.1);',
    '      float pier = 0.32, signH = min(0.95, g * 0.24), sy1 = g - 0.22, sy0 = sy1 - signH, kick = 0.38 + 0.25 * r2, doorX = r3 < 0.5 ? pier + 0.7 : sw - pier - 0.7; if (r3 > 0.3 && r3 < 0.6) doorX = sw * 0.5;',
    '      float inS = cov(sx, pier, sw - pier, w.x), dr = cov(sx, doorX - 0.5, doorX + 0.5, w.x) * cov(y, 0.0, 2.35, w.y);',
    '      vec3 cS = mix(cD, mix(vec3(0.10, 0.10, 0.10), mix(vec3(0.35, 0.05, 0.04), vec3(0.03, 0.13, 0.09), r1), step(0.6, r2)), 0.7);',
    '      wall = mix(wall, cT * tS * 0.95, 1.0 - inS);',                               // pilasters
    '      vec3 sg = cS; float glow = 0.0, room4s = texelFetch(tSt, ivec2(int(r1 * 31.99), TRADES + int(r2 * 3.999)), 0).r;',
    '#ifdef SIGNS',
    '      { float row = floor(r1 * 31.99), col = floor(r2 * 3.999), asp = 7.6; float ks = min(1.0, (sw - 2.0 * pier) / (signH * asp * 0.96)); vec2 su = vec2((sx - sw * 0.5) / (signH * asp * ks) + 0.5, (y - (sy0 + sy1) * 0.5) / (signH * ks) + 0.5); if (abs(su.y - 0.5) > 0.45) su.x = 0.012; su = clamp(su, vec2(0.012, 0.04), vec2(0.988, 0.96)); vec2 k4 = vec2(1.0 / (signH * asp * 4.0), 1.0 / (signH * 32.0)) / ks; vec4 s = textureGrad(tSigns, vec2((col + su.x) * 0.25, 1.0 - (row + 1.0 - su.y) / 32.0), vec2(dFdx(u), dFdx(y)) * k4, vec2(dFdy(u), dFdy(y)) * k4); sg = s.rgb * s.rgb; glow = s.a; }',
    '#endif',
    '      float inB = inS * cov(y, sy0, sy1, w.y); vec3 front = mix(cS * 0.8 * (0.70 + 0.35 * big), sg, inB); { float e = inS * (line(y, sy1, 0.05, w.y) + line(y, sy0, 0.05, w.y)); front = mix(front, vec3(0.30, 0.30, 0.29), min(e, 1.0) * 0.8); } fRough = mix(fRough, 0.55, inS); nt *= 1.0 - inS; fMetal *= 1.0 - inS;',
    '      float open = shopOpen(uHr.x, h11(id + 8.8), step(r2, 0.5)); fEmi += sg * inB * uHr.y * (0.28 + 2.2 * glow) * mix(0.35, 1.0, open);',
    '      float dg = 0.22; vec2 q = vec2(sx, y) - v.xy / v.z * dg; float gx = cov(q.x, pier + 0.06, sw - pier - 0.06, w.x) * cov(sx, pier + 0.02, sw - pier - 0.02, w.x), gy = cov(q.y, kick, sy0 - 0.1, w.y);',
    '      float dgl = cov(q.x, doorX - 0.4, doorX + 0.4, w.x) * cov(q.y, 0.25, 2.2, w.y), fr = max(line(q.x, doorX - 0.5, 0.08, w.x), line(q.x, doorX + 0.5, 0.08, w.x)) * cov(q.y, 0.0, sy0, w.y); float panes = max(1.0, floor((sw - 2.0 * pier) / 1.9)); fr = max(fr, grid(q.x - pier, (sw - 2.0 * pier) / panes, 0.05, w.x)); fr = max(fr, line(q.y, 2.45, 0.06, w.y));',
    '      float glz = gx * mix(gy, dgl, cov(q.x, doorX - 0.5, doorX + 0.5, w.x) * step(q.y, 2.3)) * (1.0 - fr) * step(y, sy0);',
    '      float shut = (1.0 - open) * step(0.45, h11(id + 5.2));',                              // some have the shutter down
    '      if (shut > 0.5) { float s = inS * step(y, sy0); front = mix(front, (r1 < 0.6 ? vec3(0.27, 0.28, 0.28) : cS * 0.6 + 0.05) * (0.72 + 0.28 * sin(y * 78.0) * smoothstep(0.05, 0.015, w.y)) * (0.5 + 0.3 * big + 0.25 * streak) * (0.65 + 0.35 * smoothstep(0.0, 0.7, y)), s); if (near > 0.0 && h11(id + 12.0) < 0.55 * age + 0.2) front = over(front, paint(vec2(sx - sw * (0.38 + 0.24 * r2), y - 1.45), 2.1, h11(id + 14.0), dX, dY), s * 0.92 * near * (0.88 + 0.12 * sin(y * 78.0))); glz = 0.0; fRough = mix(fRough, 0.5, s); nt.y += s * 0.4 * cos(y * 78.0) * smoothstep(0.05, 0.015, w.y); }',
    '      else if (near > 0.0) {',   // the panel under the window, the door's handle, stickers by the door
    '        float pk = inS * cov(y, 0.0, kick - 0.06, w.y) * (1.0 - cov(sx, doorX - 0.5, doorX + 0.5, w.x)), pw = (sw - 2.0 * pier) / panes, px = abs(fract((sx - pier) / pw) - 0.5) * pw; float rim = max(line(px, pw * 0.5 - 0.11, 0.025, w.x) * cov(y, 0.09, kick - 0.13, w.y), (line(y, 0.09, 0.025, w.y) + line(y, kick - 0.13, 0.025, w.y)) * cov(px, -1.0, pw * 0.5 - 0.11, w.x)); front *= 1.0 - 0.55 * pk * rim * near; front *= 1.0 - 0.35 * pk * smoothstep(0.35, 0.0, y);',
    '        float hd = line(q.x, doorX + (r3 < 0.5 ? 0.33 : -0.33), 0.035, w.x) * cov(q.y, 0.85, 1.35, w.y) * inS; front = mix(front, vec3(0.62, 0.61, 0.58), hd); glz *= 1.0 - hd; fRough = mix(fRough, 0.3, hd);',
    '        if (h11(id + 16.0) < 0.3) { float side = r3 < 0.5 ? 1.0 : -1.0; vec4 st = mark((vec2((sx - doorX) * side - 0.52, y - 0.7)) / 0.55, vec2(3.0, 2.0), 1.0, dX / 0.55, dY / 0.55) * near * inS; front = over(front, st, 1.0); glz *= 1.0 - st.a; } }',
    '      wall = mix(wall, front, inS); wGlass = glz * inS; f0 = 0.06; fOcc *= mix(1.0, 0.8, inS * step(y, sy0));',
    '{ vec3 lc = mix(vec3(1.0, 0.80, 0.55), vec3(0.94, 0.97, 1.0), step(0.5, r2)); vec3 s = vec3(sw - 2.0 * pier, g, 6.5 + 2.0 * r3); cGlass = photo(vec2(clamp(q.x - pier, 0.02, s.x - 0.02), clamp(q.y, 0.02, g - 0.02)), vec3(-v.x, -v.y, v.z), s, room4s, r3 < 0.5 ? 1.0 : -1.0, lc * uHr.y * mix(0.14, 1.45, open)); }',
    '      fSun *= mix(1.0, sk > 0.0 ? cov(y + sn.y * sk * dg * 0.0, 0.0, sy0 - sn.y * sk * dg, w.y + 0.02) : 1.0, inS * step(y, sy0));',
    '    } else {',
    '      vec3 cB = base == 2.0 ? cT * 0.92 : base == 1.0 && si != 1 ? mix(cW, cT, step(0.5, h11(seed + 8.0))) : base == 3.0 ? mix(cT, vec3(0.16, 0.16, 0.17), 0.6) : cW * 0.95;',
    '      float rg = base == 2.0 || (base == 1.0 && si != 1 && P3.x >= 4.0) ? max(grid(y, 0.56, 0.035, w.y), grid(u + fract(floor(y / 0.56) * 0.5) * 1.3, 1.3, 0.03, w.x) * (base == 2.0 ? 1.0 : 0.0)) : 0.0;',
    '      wall = mix(wall, cB * (0.55 + 0.45 * tex) * (0.8 + 0.2 * big) * mix(1.0, 0.72 + 0.28 * smoothstep(0.0, 1.2, y), age) * (1.0 - 0.38 * rg), base == 0.0 ? 0.0 : 1.0);',
    '      if (base == 5.0) { cB = cT * 0.95; }',
    '      float gb = base == 5.0 ? L : base == 3.0 ? 3.1 : base == 4.0 ? 4.6 : base == 2.0 ? 3.3 : bw, ed = 0.4, n = max(1.0, floor((L - 2.0 * ed) / gb + 0.5)), sw = (L - 2.0 * ed) / n, k = clamp(floor((u - ed) / sw), 0.0, n - 1.0), sx = u - ed - (k + 0.5) * sw, rk = h11(k * 7.0 + seed); bool main = (wf & 12) != 0 || face == 1; float dk = main ? floor(n * (base == 1.0 ? (h11(seed + 1.0) < 0.5 ? 0.02 : 0.98) : 0.5)) : -9.0; bool door = abs(k - dk) < 0.5 && L > 3.5;',
    '      float ow = base == 3.0 ? sw - 0.3 : base == 4.0 ? min(3.4, sw - 0.8) : base == 2.0 ? min(2.1, sw - 0.9) : min(1.05, sw - 0.6), oh = base == 3.0 ? g - 0.55 : base == 4.0 ? min(3.4, g - 0.6) : base == 2.0 ? min(3.0, g - 0.75) : 1.75, os = base == 3.0 ? 0.12 : base == 4.0 ? (rk < 0.5 ? 0.0 : 1.2) : base == 2.0 ? 0.55 : max(0.9, g - oh - 0.7), dp = base == 3.0 ? 0.35 : 0.22;',
    '      if (base == 5.0) { door = false; ow = min(3.8, sw - 1.6); oh = min(3.9, g - 0.5); os = 0.0; dp = 0.35; }',
    '      if (door) { os = base == 1.0 && si == 1 ? 0.35 : 0.0; ow = base == 1.0 ? 1.25 : base == 4.0 ? ow : min(2.4, sw - 0.5); oh = min(base == 1.0 ? 2.75 : 2.9, g - os - 0.35); dp = 0.4; }',
    // what is fixed to the wall between the openings, and what is painted and pasted on it
    '      if (near > 0.0 && y < 3.4 && base != 3.0) { float gap = sx - 0.5 * sw * sign(sx), hs = h11(k * 3.0 + step(0.0, sx) + seed + 21.0); bool rough2 = base == 4.0 || base == 0.0 || si == 0 || si == 18;',   // gap: from the middle of the pier
    '        if (rough2 && y < 2.6) { float c9 = floor(u / 5.5), t9 = h11(c9 * 5.0 + seed + 40.0); if (t9 < 0.5 * age) { vec4 g = paint(vec2(u - (c9 + 0.2 + 0.6 * h11(c9 + 31.0)) * 5.5, y - 1.0 - 0.5 * t9), 1.1 + 1.0 * h11(c9 + seed + 3.0), h11(c9 + seed + 44.0), dX, dY); g.rgb *= 0.35 + 0.5 * tex; wall = over(wall, g, 0.8 * near); } else if (t9 > 0.90) { float n3 = floor((u - c9 * 5.5) / 0.72); if (n3 < 5.0) wall = over(wall, mark(vec2((fract((u - c9 * 5.5) / 0.72) - 0.5) * 0.72 + 0.5, y - 0.75), vec2(floor(h11(n3 + c9) * 2.999), 2.0), 1.0, dX, dY), near); } }',
    '        if (sw - (base == 1.0 ? 1.05 : 2.1) > 0.55) { if (door && gap < 0.0 == (h11(seed + 6.0) < 0.5) && base != 4.0) wall = over(wall, mark((vec2((sx - sign(sx) * ((base == 1.0 ? 1.25 : min(2.4, sw - 0.5)) * 0.5 + 0.34)), y - 1.45)) / 0.62 + 0.5, vec2(0.0, 3.0), 1.0, dX / 0.62, dY / 0.62), near);',
    '          else if (hs < 0.07 && L > 9.0) wall = over(wall, mark((vec2(gap, y - 0.75)) / 0.8 + 0.5, vec2(2.0, 3.0), 1.0, dX / 0.8, dY / 0.8), near); } }',
    '      if (L > 2.4 && (door || (base != 0.0 || rk < 0.6))) {',
    '        float inO = cov(sx, -ow * 0.5, ow * 0.5, w.x) * cov(y, os, os + oh, w.y); vec2 q = vec2(sx, y) - v.xy / v.z * dp; float inP = cov(q.x, -ow * 0.5, ow * 0.5, w.x) * cov(q.y, os, os + oh, w.y);',
    '        float tr = cov(sx, -ow * 0.5 - 0.16, ow * 0.5 + 0.16, w.x) * cov(y, os - 0.1, os + oh + 0.24, w.y) * (1.0 - inO); if (base < 3.0) wall = mix(wall, cT * tS, tr);',
    '        if (inO > 0.001) { vec3 cF = cD * 0.9; float f = 1.0, gz; vec2 g2 = vec2(q.x + ow * 0.5, q.y - os);',
    '          if (base == 5.0) { float pw = ow / 4.0, px = abs(fract(g2.x / pw) - 0.5) * pw, py = abs(fract(g2.y / 0.62) - 0.5) * 0.62, lights = cov(px, -1.0, pw * 0.5 - 0.09, w.x) * cov(g2.y, 1.86 + 0.08, 2.48 - 0.08, w.y); cF = vec3(0.42, 0.030, 0.022) * (0.8 + 0.2 * big) * (1.0 - 0.35 * max(line(px, pw * 0.5, 0.03, w.x), line(py, 0.31, 0.03, w.y))); f = 1.0 - lights; }',
    '          else if (base == 4.0 && (door || rk < 0.5)) { cF = mix(vec3(0.32, 0.33, 0.33), mix(vec3(0.10, 0.20, 0.16), vec3(0.24, 0.10, 0.08), h11(rk * 9.0)), step(0.45, rk + 0.3)) * (0.75 + 0.25 * sin(q.y * 60.0) * smoothstep(0.06, 0.02, w.y)) * (0.75 + 0.25 * big); }',
    '          else if (door) { float half2 = ow > 1.6 ? 1.0 : 0.0; f = max(1.0 - cov(g2.x, 0.12, ow - 0.12, w.x), 1.0 - cov(g2.y, 0.35, oh - 0.12, w.y)); f = max(f, line(g2.y, 2.2, 0.1, w.y)); if (half2 > 0.5) f = max(f, line(g2.x, ow * 0.5, 0.16, w.x)); cF = base == 1.0 ? mix(vec3(0.10, 0.035, 0.025), mix(vec3(0.03, 0.05, 0.045), vec3(0.16, 0.08, 0.035), h11(seed + 4.0)), h11(seed + 5.0)) : cD; if (base == 1.0) f = max(f, 1.0 - cov(g2.x, 0.3, ow - 0.3, w.x) * max(cov(g2.y, 1.1, 2.0, w.y), cov(g2.y, 2.3, oh - 0.14, w.y))); }',
    '          else { vec2 pn = base == 3.0 ? vec2(2.0, 1.0) : base == 2.0 ? vec2(3.0, 3.0) : vec2(1.0, 2.0); f = max(1.0 - cov(g2.x, 0.06, ow - 0.06, w.x), 1.0 - cov(g2.y, 0.06, oh - 0.06, w.y)); f = max(f, max(grid(g2.x, ow / pn.x, 0.05, w.x) * step(1.5, pn.x), grid(g2.y, oh / pn.y, 0.05, w.y) * step(1.5, pn.y))); if (base == 1.0) f = max(f, grid(q.x, 0.13, 0.016, w.x) * 0.9); }',
    '          gz = (1.0 - f) * inP; wall = mix(wall, mix(cB * 0.7, cF, inP), inO); wGlass = gz * inO; fRough = mix(fRough, 0.45, inO); nt *= 1.0 - inO; fOcc *= mix(1.0, 0.6, inO); fSun = mix(fSun, sk > 0.0 ? cov(q.y + sn.y * sk * dp, os, os + oh, w.y + 0.02) * cov(q.x + sn.x * sk * dp, -ow * 0.5, ow * 0.5, w.x + 0.02) : 0.0, inO);',
    '          float wide = base == 3.0 ? sw * 3.0 : 4.0; vec3 li = vec3(1.0, 0.86, 0.66) * uHr.y * (base == 1.0 ? step(rk, uHr.z) * 0.9 : base == 4.0 ? 0.25 : 0.5); wide = max(wide, sw); float rx = base == 3.0 ? mod(u - ed, wide) : base == 2.0 ? mod(k, 2.0) * sw + q.x + sw * 0.5 : clamp(q.x + 2.0, 0.05, 3.95); if (base == 2.0) wide = sw * 2.0; cGlass = photo(vec2(clamp(rx, 0.02, wide - 0.02), clamp(q.y, 0.02, g - 0.02)), vec3(-v.x, -v.y, v.z), vec3(wide, g, base == 1.0 ? 4.5 : 8.0), base == 1.0 ? 20.0 + floor(h11(seed + 2.2) * 11.99) : 32.0 + floor(h11(seed + 3.1) * 3.99), 1.0, li); f0 = 0.07; }',
    '        if (door && near > 0.0 && base != 4.0) { float nd = 2.0 + floor(h11(seed + 60.0) * 1.7), m = floor(100.0 + 899.0 * h11(seed + 61.0)), dx = sx / 0.17 + nd * 0.5, d = floor(dx); if (d >= 0.0 && d < nd) { float dg = mod(floor(m / pow(10.0, nd - 1.0 - d) + 0.01), 10.0); if (d < 0.5) dg = max(dg, 1.0); vec2 p = vec2(fract(dx), (y - os - oh + 0.44) / 0.24), c = vec2(mod(dg, 4.0) * 0.25, floor(dg / 4.0) * 0.33); if (p.y > 0.0 && p.y < 1.0) { vec2 kk = vec2(0.25 / 0.17, 0.33 / 0.24); vec4 mk = mark(vec2(c.x + p.x * 0.25, 1.0 - c.y - 0.33 * (1.0 - p.y)), vec2(3.0), 1.0, dX * kk, dY * kk) * near; wall = over(wall, mk, 1.0); wGlass *= 1.0 - mk.a; } } }',
    '      } }'
  ].join('\n');
})();
