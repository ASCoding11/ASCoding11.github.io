/*
 * The screens of Times Square (RP.Screens): every advert that moves, every ticker, marquee, lit sign and running bulb of this part of
 * town, all in one mesh, one draw call and one texture array.
 *
 *   RP.Screens.add([x, z, x, z ...], y0, y1, o)     a screen along that line, from left to right as you stand before it. It may bend:
 *                                                   round a corner, along a curve; the picture runs on across the bends
 *   RP.Screens.piece(a, b, c, d, o)                 a flat one anywhere in space: [x, y, z] of its foot from left to right, then its top
 *   o.kind    'ad'      adverts, one after another: o.ads: ids of tools/screens/ads.json (['fizz', 'kerb' ...]) or a list's name
 *                       below (LISTS), o.t: seconds for each
 *             'news' 'stocks'  a line of words that runs along (one row of lamps for each 1/20 of its height)
 *             'sign'    a printed sign lit from behind: o.s: 'HUBBARD', 't:HUBBARD' (upright), 'w:kerb' (words of an advert),
 *                       'x:time', 'x:date' (the game's own clock) · o.cut: only the letters stand there, not their ground
 *             'bulbs'   o.c: the ground's colour, o.b: metres from bulb to bulb; they chase each other
 *             'glow'    a plain lit colour o.c (o.wave: it wanders to o.c2 and back)
 *             'poster'  a printed advert that never changes
 *             'shops'   the street floor: shop after shop, o.b metres wide (8.5), each under its own name (o.ads; 'lobby': none), with the
 *                       photographed rooms of facade.js behind the glass
 *   o.k       how bright (1)  ·  o.off: metres it stands out from the line (0.3)  ·  o.rim: depth of its dark case (0.3; 0: none)
 *
 * Where: js/city/landmarks/timessquare.js, while it builds its shells (before init below runs). Pictures and words come from
 * assets/screens (tools/screens/README.md), fetched when you are within 1400 m; from further off a screen shows its average colour.
 *
 * What it does to the street: the screens within 100 m are gathered in groups of 16 m, and every group lights the ground, the people
 * and the cars before it in the colour of what is on just now (RP.Night.spot). No advert flashes: changes take half a second or more.
 *
 * For the light: RP.Screens.lights, up to 32 of { x, y, z, nx, nz, w, h, r, g, b } (middle, the way it faces, metres, linear colour times
 * brightness): the big screens within 170 m that face you, the ones that matter most first; brought up to date four times a second. The
 * objects are used again and again: read them, do not keep them.
 *
 * For a mission (words in English; their Spanish stands in the mission's own js/es file):
 *   RP.Screens.say(text, seconds)      the running lines say only this (20 s); say('') stops it
 *   RP.Screens.news(text)              one more headline among the others, until the page is left; what is to stay goes into NEWS below
 *   RP.Screens.show(what, seconds, o)  every advert gives way to this one picture (12 s): an id of tools/screens/ads.json, or words of your
 *                                      own, in o.c on o.c2 (white on night blue); show(null) stops it
 *   RP.Screens.last()                  the newest headline, as it is written
 *
 * The story shows up here: NEWS below follows RP.save.story, and after some missions an advert of its own joins every screen's round.
 */
(function () {
  'use strict';
  var T = THREE, S = RP.Screens = { list: [], groups: [], on: 0, tris: 0 }, M = RP.ScreenMap, R = RP.R;
  var KIND = { ad: 0, news: 1, stocks: 1, sign: 2, bulbs: 3, glow: 4, shops: 5, poster: 7, rim: 8 }, NW = 8, MAXS = 1536, TICK = M.layers, ROW = 64, NEWSROWS = 14;
  var LISTS = S.LISTS = {
    big: ['fizz', 'express', 'nimbus', 'kerb', 'pigeon', 'burger', 'band', 'goat'],
    big2: ['band', 'hush', 'tide', 'toys', 'fluff', 'air', 'gloss', 'donut'],
    big3: ['gloss', 'maybe', 'jelly', 'rent', 'huff', 'tap', 'plunk', 'moose'],
    shows: ['chowder', 'moose', 'baritone', 'duchess', 'automat', 'knock', 'gold'],
    town: ['hale', 'news', 'ny', 'bastion', 'jersey', 'tap', 'box', 'gus'],
    shop: ['kerb', 'stiff', 'sublet', 'tardy', 'gloss', 'hush', 'toys', 'car'],
    food: ['burger', 'slurp', 'donut', 'fizz', 'coffee', 'jelly', 'goat', 'tap'],
    film: ['express', 'tide', 'pigeon', 'rent', 'plunk', 'band', 'news', 'car'],
    calm: ['hale', 'sublet', 'tardy', 'car', 'air', 'coffee', 'hush', 'tap']
  };
  // [mission done, headline]; without a mission: always there
  S.NEWS = [
    [0, 'CITY SAYS POTHOLE ON 43RD STREET IS NOW A LANDMARK'], [0, 'MAYOR TO RIDE SUBWAY; SUBWAY DECLINES TO COMMENT'], [0, 'PIGEON ENTERS BANK, LEAVES WITH NOTHING, STILL AHEAD OF MOST CUSTOMERS'],
    [0, 'G TRAIN SEEN; EXPERTS CAUTIOUS'], [0, 'HOT DOG REACHES $9; HOT DOG WATER STILL FREE'], [0, 'COMMISSIONER HALE: "CRIME IS DOWN. LOOK UP."'], [0, 'WEATHER: YES'], [0, 'MAN FINDS PARKING SPOT, REFUSES TO LEAVE, NOW IN THIRD YEAR'],
    ['borrowed-time', 'CAR LEAVES TOW POUND WITHOUT PAPERS; OWNER "THRILLED"'], ['lunch-rush', 'LAWYERS ROBBED OF LUNCH; SOUP STILL AT LARGE'], ['wedding-cake', 'WEDDING OFF, CAKE OFF, BRIDE TO OPEN BAKERY'], ['slow-tail', 'ARMORED VAN FOLLOWED FOR HOURS "BY A VERY POLITE CAR"'],
    ['golden-gull', 'GOLDEN GULL GONE FROM AUCTION; BASTION SECURITY "AWAKE THE WHOLE TIME"'], ['shopping-list', 'POLICE SEEK TWO PEOPLE AND ONE VERY OLD CAR'], ['keep-it-running', 'CITY PATROL ASKS THIEVES TO "PLEASE SLOW DOWN"'], ['evidence', 'PRECINCT MISPLACES EVIDENCE, THEN MISPLACES REPORT ABOUT IT'],
    ['forty-seven', 'THE WEDDING RING ROBBERY: 47TH STREET ASKS WHO, HOW AND "WHY NOT THE BIG ONES?"'], ['dust-to-dust', 'RUBBISH TRUCK FINDS SAFE; SAFE FINDS NOTHING TO SAY']
  ];
  S.STOCKS = 'HALE 412.10 +8.02   BASTN 88.40 +1.15   FIZZ 31.07 -0.40   KERB 54.90 +2.31   NMBS 9.00 +0.00   MATTR 12.75 +0.05   PIGN 3.14 +1.59   COAL 0.02 -0.01   TAP 9.00 +9.00   GOAT 77.70 +7.07   SOUP 6.50 -0.25   CLAM 18.88 +3.33   ';
  // after a mission: this advert joins in
  S.JOIN = { 'golden-gull': 'wanted', 'wedding-cake': 'sale', 'dust-to-dust': 'garage' };

  // what is sold under a name: the room behind its window (js/scans.js, ROOMS)
  var ROOMS = { kerb: 11, stiff: 13, sublet: 10, tardy: 16, gloss: 17, hush: 10, toys: 9, donut: 0, coffee: 0, burger: 1, slurp: 2, jelly: 9, fizz: 4, oops: 19, bank: 19, goat: 5, huff: 19, fluff: 14, tap: 10, jersey: 18, maybe: 5, air: 17, nimbus: 10, car: 16, pigeon: 3, band: 6, sale: 12, moose: 18, chowder: 18, garage: 15, news: 32 };
  var adOf = {}, P = [], N = [], U = [], A = [], X = [], ver = 0, now = 0, tick0 = 0;
  M.ads.forEach(function (a, i) { adOf[a.id] = i; a.i = i; });
  function rec(o, w, h) {
    var kind = KIND[o.kind || 'ad'], s = { kind: kind, w: w, h: h, seed: o.seed == null ? (S.list.length * 0.381966) % 1 : o.seed, t: o.t || 8, k: o.k == null ? 1 : o.k, ads: [], c: RP.col(o.c || '#ffffff'), c2: RP.col(o.c2 || o.c || '#ffffff'), b: o.b || 0.3, cut: o.cut ? 1 : 0, o: o, i: S.list.length };
    if (kind === 0 || kind === 7 || kind === 5) { var l = typeof o.ads === 'string' ? LISTS[o.ads] : o.ads || LISTS.big; if (typeof o.ads === 'string') { var n = Math.floor(s.seed * 97) % l.length; l = l.slice(n).concat(l.slice(0, n)); } if (kind === 5) s.b = o.b || 8.5; s.ads = l.slice(0, NW).map(function (id) { if (id === 'lobby') return 200; if (adOf[id] == null) throw new Error('no advert ' + id); return adOf[id]; }); s.ids = s.ads.slice(); }
    if (kind === 1) { s.row = o.kind === 'stocks' ? NEWSROWS : 0; s.rows = o.kind === 'stocks' ? 2 : NEWSROWS; }
    if (kind === 2) { var id = o.s; if (id === 'x:time') s.at = [TICK, 0, 17 * ROW, 512, ROW]; else if (id === 'x:date') s.at = [TICK, 512, 17 * ROW, 768, ROW]; else s.at = M.at[id] || M.at['s:' + id]; if (!s.at) throw new Error('no sign ' + id); }
    if (S.list.length >= MAXS) throw new Error('too many screens'); S.list.push(s); return s;
  }
  function v(x, y, z, n, u, w, i) { P.push(x, y, z); N.push(n[0] * 127, n[1] * 127, n[2] * 127, 0); U.push(u, w); A.push(i); return P.length / 3 - 1; }
  function quad(a, b, c, d, n, u0, u1, i, n2) { var q = v(a[0], a[1], a[2], n, u0, 0, i); v(b[0], b[1], b[2], n2 || n, u1, 0, i); v(c[0], c[1], c[2], n2 || n, u1, 1, i); v(d[0], d[1], d[2], n, u0, 1, i); X.push(q, q + 1, q + 2, q, q + 2, q + 3); }
  var rim = null;
  // (every screen is known before the first picture; whoever builds a landmark again later, as tests/landmarks-each.js does, gets a dummy)
  function late(y0, y1) { return { x: 0, z: 0, nx: 0, nz: 1, y0: y0, y1: y1, w: 1, h: 1, ads: [], o: {}, i: -1, kind: -1 }; }
  S.add = function (L, y0, y1, o) {
    if (!P) return late(y0, y1); o = o || {}; var n = L.length / 2, D = [], len = 0, i, off = o.off == null ? 0.3 : o.off, dep = o.rim == null ? Math.min(off, 0.3) : o.rim, Q = [];
    for (i = 0; i + 1 < n; i++) { var dx = L[i * 2 + 2] - L[i * 2], dz = L[i * 2 + 3] - L[i * 2 + 1], l = Math.hypot(dx, dz); D.push([dx / l, dz / l, l]); }
    for (i = 0; i < n; i++) { var a = D[Math.max(0, i - 1)], b = D[Math.min(n - 2, i)], nx = -a[1] - b[1], nz = a[0] + b[0], k = 1 / Math.max(0.3, 1 + a[0] * b[0] + a[1] * b[1]); Q.push([L[i * 2] + nx * k * off, L[i * 2 + 1] + nz * k * off, nx * k, nz * k]); }
    for (i = 0; i + 1 < n; i++) { D[i][2] = Math.hypot(Q[i + 1][0] - Q[i][0], Q[i + 1][1] - Q[i][1]); len += D[i][2]; }
    var s = rec(o, len, y1 - y0), u = 0, sm = o.round; if (!rim) rim = rec({ kind: 'rim' }, 1, 1);
    for (i = 0; i + 1 < n; i++) {
      var p = Q[i], q = Q[i + 1], u1 = u + D[i][2] / len, nn = [-D[i][1], 0, D[i][0]], xx = 0; quad([p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]], sm ? norm([p[2], 0, p[3]]) : nn, u, u1, s.i, sm ? norm([q[2], 0, q[3]]) : nn);
      if (dep > 0.02) {
        var pb = [p[0] - p[2] * dep, p[1] - p[3] * dep], qb = [q[0] - q[2] * dep, q[1] - q[3] * dep];
        quad([p[0], y1, p[1]], [q[0], y1, q[1]], [qb[0], y1, qb[1]], [pb[0], y1, pb[1]], [0, 1, 0], 0, 1, rim.i); quad([pb[0], y0, pb[1]], [qb[0], y0, qb[1]], [q[0], y0, q[1]], [p[0], y0, p[1]], [0, -1, 0], 0, 1, rim.i);
        if (!i) quad([pb[0], y0, pb[1]], [p[0], y0, p[1]], [p[0], y1, p[1]], [pb[0], y1, pb[1]], [-D[0][0], 0, -D[0][1]], 0, 1, rim.i); if (i === n - 2) quad([q[0], y0, q[1]], [qb[0], y0, qb[1]], [qb[0], y1, qb[1]], [q[0], y1, q[1]], [D[i][0], 0, D[i][1]], 0, 1, rim.i);
      }
      u = u1;
      s.x = (s.x || 0) + (p[0] + q[0]) / 2 * D[i][2]; s.z = (s.z || 0) + (p[1] + q[1]) / 2 * D[i][2]; s.nx = (s.nx || 0) + nn[0] * D[i][2]; s.nz = (s.nz || 0) + nn[2] * D[i][2];
    }
    // the words of an advert stand on its longest straight stretch
    if (s.kind === 0) { var best = 0, run = 0, at = 0, u2 = 0; for (i = 0; i + 1 < n; i++) { if (i && D[i][0] * D[i - 1][0] + D[i][1] * D[i - 1][1] < (sm ? 0.5 : 0.97)) { run = 0; } run += D[i][2]; u2 += D[i][2]; if (run > best + 0.5) { best = run; at = u2 - run / 2; } } s.face = o.face || [at / len, best / len]; if (s.face[1] < 0.97) s.c = { r: s.face[0], g: s.face[1], b: 0 }; else s.c = { r: 0.5, g: 1, b: 0 }; }
    s.x /= len; s.z /= len; var nl = Math.hypot(s.nx, s.nz); if (nl > 1e-3) { s.nx /= nl; s.nz /= nl; } s.y0 = y0; s.y1 = y1; return s;
  };
  function norm(a) { var l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  S.piece = function (a, b, c, d, o) {
    if (!P) return late(a[1], c[1]); var e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], n = norm([e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]), s = rec(o || {}, Math.hypot(e[0], e[1], e[2]), Math.hypot(f[0], f[1], f[2]));
    quad(a, b, c, d, n, 0, 1, s.i); s.x = (a[0] + c[0]) / 2; s.z = (a[2] + c[2]) / 2; s.y0 = Math.min(a[1], c[1]); s.y1 = Math.max(a[1], c[1]); s.nx = n[0]; s.nz = n[2]; return s;
  };

  // ------------------------------------------------------------------ the material
  // tSd: eight numbers a screen: [w, h, kind, seed] [seconds, brightness, how many adverts, bulbs' spacing or the first row] [adverts 0..3] [4..7] [colour, cut] [colour 2, rows] [layer, x, y, -] [w, h]
  // tAd: five an advert: [ground colour, pictures] [colour of its name] [layer, x, y] x 3, [layer, x, y of its words]
  var VH = 'attribute float aI; uniform highp sampler2D tSd; uniform float uT; flat varying vec4 vA; flat varying vec4 vB; flat varying vec4 vC; flat varying vec4 vD; flat varying vec4 vE; flat varying vec2 vF; varying vec2 vQ; varying vec3 vNo;';
  var VP = 'int si = int(aI + 0.5); vA = texelFetch(tSd, ivec2(0, si), 0); vB = texelFetch(tSd, ivec2(1, si), 0); vC = texelFetch(tSd, ivec2(4, si), 0); vD = texelFetch(tSd, ivec2(5, si), 0); vE = texelFetch(tSd, ivec2(6, si), 0); vF = texelFetch(tSd, ivec2(7, si), 0).xy; vQ = uv; vNo = normal; if (vA.z > 4.5 && vA.z < 5.5) vE.x = aI;' +
    ' if (vA.z < 0.5 || vA.z > 6.5) { float p = uT / vB.x + vA.w * 7.0, i = floor(p); int n = int(vB.z), a = int(mod(i, vB.z)), b = int(mod(i + 1.0, vB.z)); vE = vec4(texelFetch(tSd, ivec2(2 + a / 4, si), 0)[a % 4], texelFetch(tSd, ivec2(2 + b / 4, si), 0)[b % 4], fract(p), i); }';
  var FH = [
    'uniform highp sampler2D tSd; uniform sampler2D tSigns; uniform highp sampler2D tAd; uniform highp sampler2DArray tSc; uniform float uT; uniform float uHas; uniform vec4 uGl; uniform vec4 uShow; flat varying vec4 vA; flat varying vec4 vB; flat varying vec4 vC; flat varying vec4 vD; flat varying vec4 vE; flat varying vec2 vF; varying vec2 vQ; varying vec3 vNo;',
    'vec3 scE; vec3 scD; float scR;',
    'float sh(float n){ return fract(sin(n * 127.1) * 43758.5453); }',
    // a piece of the sheets: q 0..1 over a box of b texels (of 2048), g: how q changes from pixel to pixel
    'vec4 sheet(vec3 at, vec2 b, vec2 q, vec4 g){ vec2 k = b / 2048.0; float e = max(length(g.xy * k), length(g.zw * k)) * 2048.0, m = clamp(e, 2.0, 24.0) * 0.6; q = clamp(q * b, vec2(m), b - m); return textureGrad(tSc, vec3((at.yz + vec2(q.x, b.y - q.y)) / 2048.0, at.x), vec2(g.x, -g.y) * k, vec2(g.z, -g.w) * k); }',
    'float cv1(float x, float a, float b, float w){ return clamp((min(x + w * 0.5, b) - max(x - w * 0.5, a)) / w, 0.0, 1.0); }',
    // the street floor. m: metres along and up, H: its height
    'vec3 scG; float scO;',
    'void shops(vec2 m, float L, float H, float bw, float seed, int si, vec4 g, vec3 v, vec3 P, vec3 V, vec3 N){',
    '  float n = max(1.0, floor(L / bw + 0.5)), sw = L / n, i = clamp(floor(m.x / sw), 0.0, n - 1.0), x = m.x - i * sw, r1 = sh(i * 3.7 + seed * 91.0), r2 = sh(i * 5.1 + seed * 57.0); vec2 w = max(vec2(length(g.xz) * L, length(g.yw) * H), vec2(1e-4)); int k = int(mod(i, 8.0)); float nn = texelFetch(tSd, ivec2(1, si), 0).z; k = int(mod(i, nn)); int id = int(texelFetch(tSd, ivec2(2 + k / 4, si), 0)[k % 4] + 0.5); bool lob = id > 150;',
    '  vec3 gr = lob ? vec3(0.10, 0.105, 0.11) : texelFetch(tAd, ivec2(0, id), 0).rgb, nm = lob ? vec3(1.0) : texelFetch(tAd, ivec2(1, id), 0).rgb; float room = lob ? 32.0 + floor(r1 * 3.99) : texelFetch(tAd, ivec2(1, id), 0).w; if (dot(gr, vec3(1.0)) < 0.12 && !lob) gr += 0.03;',
    '  float pier = 0.28, sH = lob ? 0.7 : clamp(H * 0.27, 1.2, 2.6), s0 = H - sH, dg = 0.18, door = sw * (r1 < 0.4 ? 0.5 : r1 < 0.7 ? 0.24 : 0.76); vec2 q = m; q.x = x; q -= v.xy / v.z * dg;',
    '  float inG = cv1(x, pier, sw - pier, w.x) * cv1(m.y, 0.0, s0, w.y), inP = cv1(q.x, pier, sw - pier, w.x) * cv1(q.y, 0.0, s0, w.y); float dw = 1.05, dr = cv1(q.x, door - dw, door + dw, w.x) * step(q.y, 2.5), sill = mix(0.32, 0.06, dr);',
    '  float pn = max(1.0, floor((sw - 2.0 * pier) / 2.6 + 0.5)), pw = (sw - 2.0 * pier) / pn, fx2 = abs(fract((q.x - pier) / pw + 0.5) - 0.5) * pw, fr = 1.0 - cv1(q.y, sill, 90.0, w.y); if (dr < 0.5) fr = max(fr, cv1(fx2, -0.035, 0.035, w.x)); else fr = max(fr, max(cv1(abs(q.x - door), -0.05, 0.05, w.x), cv1(abs(q.x - door), dw - 0.07, dw, w.x))); fr = max(fr, cv1(abs(q.y - 2.62), -0.06, 0.06, w.y) * (H > 5.0 ? 1.0 : 0.0)); if (dr > 0.5) fr = max(fr, cv1(abs(abs(q.x - door) - 0.14), -0.02, 0.02, w.x) * cv1(q.y, 0.9, 1.5, w.y));',
    '  vec3 frame = r2 < 0.4 ? vec3(0.03) : r2 < 0.75 ? vec3(0.30, 0.31, 0.32) : gr * 0.6 + 0.01, wall = r2 < 0.5 ? vec3(0.055, 0.057, 0.062) : vec3(0.27, 0.265, 0.25);',
    '  float glz = inG * inP * (1.0 - fr); vec3 c = mix(wall, frame, inG); scE = vec3(0.0); scR = 0.45;',
    // the name over the window
    '  vec2 t = vec2((x - sw * 0.5) / (sH * 2.6), (m.y - s0) / sH); float inS = cv1(x, 0.06, sw - 0.06, w.x) * cv1(m.y, s0 + 0.1, H - 0.05, w.y); vec3 sg = gr; float glow = 0.10; if (!lob && abs(t.x) < 0.5 && uHas > 0.5) { vec2 e = vec2(t.x + 0.5, 0.20 + (t.y - 0.04) * 0.80); vec4 aw = texelFetch(tAd, ivec2(5, id), 0); if (e.y > 0.21 && e.y < 0.995) { vec4 c4 = sheet(aw.xyz, vec2(512.0, 256.0), e, vec4(g.x * L / (sH * 2.6), g.y * H / sH * 0.8, g.z * L / (sH * 2.6), g.w * H / sH * 0.8)); sg = mix(sg, c4.rgb / max(c4.a, 0.02), c4.a); glow = max(glow, c4.a); } }',
    '  c = mix(c, sg * 0.8, inS); scE += sg * inS * glow * mix(0.35, 1.5, uNightK);',
    // a line of light along the top of the window
    '  float edge = cv1(abs(m.y - s0 + 0.05), -0.05, 0.05, w.y) * cv1(x, pier, sw - pier, w.x) * step(0.35, r2); scE += mix(vec3(1.0, 0.93, 0.82), nm, 0.4) * edge * mix(0.5, 1.6, uNightK); c = mix(c, vec3(0.7), edge);',
    '  scD = c * (1.0 - glz); scO = glz; if (glz > 0.002) { vec3 lc = mix(vec3(1.0, 0.86, 0.68), vec3(0.95, 0.98, 1.0), step(0.45, sh(i + seed * 13.0))); vec3 s = vec3(sw - 2.0 * pier, max(s0, 3.0), 8.0); vec3 ins = photo(vec2(clamp(q.x - pier, 0.02, s.x - 0.02), clamp(q.y, 0.02, s.y - 0.02)), vec3(-v.x, -v.y, v.z), s, room, r2 < 0.5 ? 1.0 : -1.0, lc * mix(0.55, 1.9, uNightK)); float Fr = 0.05 + 0.95 * pow(1.0 - clamp(v.z, 0.0, 1.0), 5.0); scE += glz * mix(ins, cityMirror(P, reflect(-V, N), 0.0), Fr); }',
    '}',
    // one advert on a screen (or a panel of it) r times as wide as high; t: 0..1 of its time, s: seconds
    'vec3 advert(int id, vec2 q, float r, float t, float s, vec4 g, float sd, vec2 fc){',
    '  if (id > 999) { bool bent = fc.y < 0.95; vec2 z = vec2(min(bent ? fc.y : 1.0, 2.0 / r), 0.0); z.y = z.x * r * 0.5; vec2 e = (q - vec2(bent ? fc.x : 0.5, 0.5)) / z + 0.5; return sheet(vec3(' + TICK.toFixed(1) + ', 0.0, 1152.0), vec2(1024.0, 512.0), clamp(e, vec2(0.0), vec2(1.0)), vec4(g.xy / z, g.zw / z)).rgb; }',
    '  vec4 a0 = texelFetch(tAd, ivec2(0, id), 0), a1 = texelFetch(tAd, ivec2(1, id), 0), aw = texelFetch(tAd, ivec2(5, id), 0); vec3 gr = a0.rgb, c;',
    '  float np = a0.w; vec2 pc = vec2(0.5), pz = vec2(1.0), wc, wz; float fade = 0.0; bool flip = fract(sd * 5.0 + float(id) * 0.5) > 0.5;',
    '  if (r < 0.8) { float hw = min(r * 0.47, 0.42); pz.y = 1.0 - hw * 0.8; pc.y = 1.0 - pz.y * 0.5; wz = vec2(min(0.94, hw * 2.0 / r), 0.0); wz.y = wz.x * r * 0.5; wc = vec2(0.5, max(hw * 0.5, wz.y * 0.55)); fade = smoothstep(1.0 - pz.y + 0.14, 1.0 - pz.y, q.y); }',
    '  else if (r < 1.7 || r < 1.95 && fc.y < 0.95) { wz.x = min(0.86 * fc.y, 1.2 / r); wz.y = wz.x * r * 0.5; wc = vec2(fc.x, wz.y * 0.5 + 0.03); fade = 0.92 * smoothstep(wz.y * 1.35, wz.y * 0.35, q.y); }',
    '  else { float pw = min(0.62, 1.35 / r); if (flip) q.x = 1.0 - q.x; pz.x = pw; pc.x = pw * 0.5; float rw = (1.0 - pw + 0.05); wz.x = min(rw * 0.94, 1.7 / r); wz.y = wz.x * r * 0.5; wc = vec2(1.0 - rw * 0.5, 0.5); fade = smoothstep(pw * 0.72, pw, q.x); if (flip) { q.x = 1.0 - q.x; pc.x = 1.0 - pc.x; wc.x = 1.0 - wc.x; } }',
    '  if (np < 0.5) { fade = 1.0; wc = vec2(0.5); wz.x = min(0.92, 1.7 / r); wz.y = wz.x * r * 0.5; }',
    '  c = gr * (0.72 + 0.5 * q.y);',
    '  if (fade < 0.999) { float cutt = np > 1.5 ? floor(min(s / 1.6, 7.0)) : 0.0; int pi = int(mod(cutt, np)); vec4 pa = texelFetch(tAd, ivec2(2 + pi, id), 0); vec2 e = (q - pc) / pz; float pr = pz.x * r / pz.y; vec2 k = pr > 1.0 ? vec2(1.0, 1.0 / pr) : vec2(pr, 1.0); float z = 0.94 - 0.10 * (np > 1.5 ? fract(s / 1.6) * 0.6 : t); vec2 dr = vec2(0.03 * (sh(float(id) + cutt) - 0.5) * 2.0, 0.0) * t; k *= z; c = mix(sheet(pa.xyz, vec2(512.0), 0.5 + e * k + dr, vec4(g.xy / pz * k, g.zw / pz * k)).rgb, c, fade); }',
    '  if (r >= 0.8 && r < 1.7) c *= mix(1.0, 0.75, fade * 0.4);',
    '  float in1 = smoothstep(0.05, 0.11, t); vec2 e = (q - wc - vec2(0.0, (1.0 - in1) * -0.05)) / wz + 0.5; if (in1 > 0.0 && all(greaterThan(e, vec2(0.0))) && all(lessThan(e, vec2(1.0)))) { vec4 w = sheet(aw.xyz, vec2(512.0, 256.0), e, vec4(g.xy / wz, g.zw / wz)); float sw = smoothstep(0.10, 0.0, abs(e.x + e.y * 0.3 - (t - 0.35) * 5.0)); c = mix(c, w.rgb / max(w.a, 0.02) + sw * 0.35, w.a * in1); }',
    '  return c;',
    '}'].join('\n');
  var FM = [
    '{',
    '  float kind = vA.z, k = vB.y; vec2 q = vQ, m = q * vA.xy; vec4 g = vec4(dFdx(q), dFdy(q)); float px = max(length(g.xy * vA.xy), length(g.zw * vA.xy)); scE = vec3(0.0); scD = vec3(0.012); scR = 0.45; vec3 V = normalize(-vFogDir); float face = clamp(dot(V, normalize(vNo)) * 1.6 + 0.35, 0.0, 1.0); float lamp = mix(uGl.x, uGl.y, uNightK);',
    '  if (kind < 0.5 || kind > 6.5 && kind < 7.5) {',
    '    float r = vA.x / vA.y; if (r > 3.4) { float n = floor(r / 2.4 + 0.5); q.x *= n; g.xz *= n; r /= n; q.x = fract(q.x); } else if (r < 0.34) { float n = floor(0.62 / r + 0.5); q.y *= n; g.yw *= n; r *= n; q.y = fract(q.y); }',
    '    int id = int(vE.x + 0.5); float t = vE.z, s = t * vB.x;',
    // the change: the next one comes in over the last 0.7 seconds
    '    float d = clamp((s - vB.x + 0.7) / 0.7, 0.0, 1.0); float edge = 0.0; if (d > 0.0 && vB.z > 1.5) { float w = sh(vE.w + vA.w * 9.0), x = w < 0.3 ? q.x : w < 0.55 ? 1.0 - q.y : w < 0.75 ? abs(q.x - 0.5) * 2.0 : sh(dot(floor(q * vec2(12.0 * r, 12.0)), vec2(1.0, 57.0)) + vE.w); d = d * d * (3.0 - 2.0 * d); if (x < d * 1.02) { id = int(vE.y + 0.5); t = 0.0; s = 0.0; } }',
    '    if (kind < 0.5 && uShow.y > 0.0 && (vQ.x + vQ.y * 0.25) / 1.25 < uShow.y * 1.01) { id = int(uShow.x + 0.5); t = uShow.z; s = uShow.w; }',
    '    if (kind > 6.5) { t = 0.5; s = 0.0; } vec2 fc = vC.y > 0.01 && vC.y < 0.99 ? vC.xy : vec2(0.5, 1.0);',
    '    vec3 c = uHas > 0.5 ? advert(id, q, r, t, s, g, vA.w, fc) : (id > 999 ? vec3(0.05, 0.08, 0.2) : texelFetch(tAd, ivec2(0, id), 0).rgb * 0.9 + 0.05);',
    '    if (kind > 6.5) { scD = c * 0.8; scR = 0.4; scE = c * k * uNightK * 0.55; }',
    '    else { float led = smoothstep(0.010, 0.003, px); if (led > 0.0) { vec2 f = fract(m * 62.5) - 0.5; c *= mix(1.0, 1.45 * smoothstep(0.5, 0.25, length(f)), led); } scE = c * k * lamp * mix(0.55, 1.0, face); scD = vec3(0.02) + c * 0.05; }',
    '  } else if (kind < 1.5) {',
    // a line of words on lamps, 20 rows high
    '    float rows = vD.w, x = m.x / vA.y * 64.0 + uT * vB.x * 10.0 / max(vA.y, 1.0) + vA.w * 9000.0, y = q.y * 1.12 - 0.06; vec2 dot0 = vec2(x, y * 64.0) / 3.2, f = fract(dot0) - 0.5; float w = px / vA.y * 20.0, near = smoothstep(0.7, 0.3, w); vec2 p = mix(vec2(x, y * 64.0), (floor(dot0) + 0.5) * 3.2, near);',
    '    float X = mod(p.x, 2048.0 * rows), row = floor(X / 2048.0) + vB.w; vec4 c = y < 0.0 || y > 1.0 ? vec4(0.0) : textureLod(tSc, vec3((X - 2048.0 * floor(X / 2048.0)) / 2048.0, ((row + 1.0) * 64.0 - clamp(p.y, 3.0, 61.0)) / 2048.0, ' + TICK.toFixed(1) + '), clamp(log2(px / vA.y * 64.0), 0.0, 4.0));',
    '    if (uHas < 0.5) c = vec4(0.35, 0.2, 0.05, 1.0); float dots = mix(1.0, 1.6 * smoothstep(0.52, 0.30, length(f)), near); scE = c.rgb * dots * k * lamp * 1.25 + vec3(0.02, 0.012, 0.004) * dots * lamp; scD = vec3(0.015);',
    '  } else if (kind < 2.5) {',
    '    vec4 c = uHas > 0.5 ? sheet(vE.xyz, vF, q, g) : vec4(0.4, 0.3, 0.2, 1.0); if (vC.w > 0.5) { if (c.a < 0.5) discard; } c.rgb /= max(c.a, 0.02); if (vF.y > 200.0 && vC.w < 0.5) c.rgb = mix(vC.rgb, c.rgb, c.a); scD = c.rgb * 0.75; scR = 0.35; scE = c.rgb * k * (0.10 + 0.75 * uNightK);',
    '    if (vE.x > ' + (TICK - 0.5).toFixed(1) + ' && vE.z < 1660.0) { scE = c.rgb * k * lamp * 1.2; scD = vec3(0.015); }',
    '  } else if (kind < 3.5) {',
    '    float b = vB.w, w = px / b; vec2 f = fract(m / b) - 0.5, id = floor(m / b); float ph = fract((id.x + id.y) / 3.0 - floor(uT * 5.0) / 3.0), on = 0.45 + 0.55 * step(ph, 0.4), l = length(f), bulb = mix(smoothstep(0.30, 0.16, l), 0.22, smoothstep(0.35, 0.9, w)), halo = mix(exp(-l * l * 9.0), 0.3, smoothstep(0.35, 0.9, w)); on = mix(on, 0.67, smoothstep(0.5, 1.2, w));',
    '    scD = mix(vC.rgb, vec3(0.75, 0.70, 0.6), bulb); scR = 0.35; scE = (vec3(1.0, 0.78, 0.42) * bulb * 2.6 + vC.rgb * vec3(1.0, 0.75, 0.42) * halo * 1.1) * on * k * mix(0.25, 1.0, uNightK);',
    '  } else if (kind < 4.5) { vec3 c = mix(vC.rgb, vD.rgb, 0.5 + 0.5 * sin(uT * 0.5 + q.y * 5.0 + vA.w * 6.3)); scE = c * k * mix(0.35, 1.0, uNightK) * mix(0.6, 1.0, face); scD = c * 0.5; }',
    '  else if (kind < 5.5) { vec3 N = normalize(vNo), Tn = normalize(vec3(N.z, 0.0, -N.x)); shops(m, vA.x, vA.y, vB.w, vA.w, int(vE.x + 0.5), g, vec3(dot(V, Tn), V.y, max(dot(V, N), 0.03)), cameraPosition + vFogDir, V, N); }',
    '  else { scD = vec3(0.022, 0.023, 0.026); scR = 0.5; }',
    '  diffuseColor.rgb = scD;',
    '}'].join('\n');
  var Un = S.U = { tSd: { value: null }, tAd: { value: null }, tSc: { value: null }, uT: { value: 0 }, uHas: { value: 0 }, uShow: { value: new T.Vector4() }, uGl: { value: new T.Vector4(0.95, 1.35, 0, 0) }, uNightK: RP.Facade.U.uNight }, sdA, adA, mesh, cv, cx;
  function material() {
    var hi = R.qname === 'high', lo = R.qname === 'low', m = new T.MeshStandardMaterial({ roughness: 0.5, metalness: 0 }); m.defines = { STANDARD: '', MIRROR_N: hi ? 7 : lo ? 0 : 5, MIRROR_K: hi ? '1.75' : '2.1' }; m.customProgramCacheKey = function () { return 'gb-screens'; };
    m.onBeforeCompile = function (s) {
      Object.assign(s.uniforms, RP.Facade.U, RP.Sky.U, Un); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VH + ' uniform float uFarP;').replace('#include <begin_vertex>', '#include <begin_vertex>\n' + VP);
      s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_pars_fragment>', '#include <lights_physical_pars_fragment>\n' + RP.Sky.GLSL + '\n' + RP.CityLight.MIRROR + '\nfloat h11(float n){ return fract(sin(n * 127.1) * 43758.5453); }\n' + RP.Facade.ROOM + '\nuniform float uNightK;\n' + FH).replace('#include <map_fragment>', FM).replace('#include <roughnessmap_fragment>', 'float roughnessFactor = scR;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += scE;');
    };
    return m;
  }
  function f32(a, w, h) { var t = new T.DataTexture(a, w, h, T.RGBAFormat, T.FloatType); t.minFilter = t.magFilter = T.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; return t; }
  function fill(s) {
    var a = sdA, o = s.i * 32, i, at = s.at || [0, 0, 0, 0, 0]; a.set([s.w, s.h, s.kind, s.seed, s.t, s.k, Math.max(1, s.ads.length), s.kind === 1 ? s.row : s.b], o); for (i = 0; i < 8; i++) a[o + 8 + i] = s.ads[i] || 0;
    a.set([s.c.r, s.c.g, s.c.b, s.cut, s.c2.r, s.c2.g, s.c2.b, s.rows || 0, at[0], at[1], at[2], 0, at[3], at[4], 0, 0], o + 16);
  }

  // ------------------------------------------------------------------ what a mission has to say
  var saying = null, extra = [], shown = null, CARD = 18, CARDH = 8;
  S.say = function (text, sec) { saying = text ? { t: String(text), end: now + (sec || 20) } : null; if (state === 2) words(); };
  S.news = function (text) { if (!text) return; extra.unshift(String(text)); extra.length = Math.min(3, extra.length); if (state === 2) words(); };
  S.last = function () { if (extra.length) return extra[0]; var d = (RP.save && RP.save.story || {}).done || {}, l = ''; S.NEWS.forEach(function (n) { if (n[0] && d[n[0]]) l = n[1]; }); return l; };
  S.show = function (what, sec, o) {
    if (!what) { if (shown) shown.end = Math.min(shown.end, now); return; } o = o || {}; var id = adOf[what], c;
    if (id == null) { c = RP.col(o.c2 || '#0a1a44'); shown = { words: String(what), c: o.c || '#ffffff', c2: o.c2 || '#0a1a44', avg: [c.r * 1.2 + 0.12, c.g * 1.2 + 0.12, c.b * 1.2 + 0.12] }; id = 1000; } else shown = { avg: M.ads[id].avg };
    shown.id = id; shown.t0 = now; shown.end = now + (sec || 12); if (state === 2) words();
  };
  function showing() {   // it wipes in and out over 0.8 seconds
    var u = Un.uShow.value; if (!shown) { u.y = 0; return; } var a = Math.min(1, (now - shown.t0) / 0.8), b = 1 - (now - shown.end) / 0.8; if (b <= 0) { shown = null; u.y = 0; return; } u.x = shown.id; u.y = Math.min(a, b); u.z = Math.min(1, (now - shown.t0) / Math.max(1, shown.end - shown.t0)); u.w = now - shown.t0;
  }

  // ------------------------------------------------------------------ the pictures
  // small.webp, all the sheets at a quarter of their size (tools/screens/small.js), comes before the title: every screen shows its picture from the
  // first moment, a little soft, and again whenever the real sheets are put away.
  // Those wait until the title is up (RP.sys.later), then come when you are within 1400 m; within 500 m of the square they go before everything else.
  var state = 0, tex = null, SIZE = 1024, queue = [], open = false, asked = false, came = [], first = null, small = null;
  function away() { var f = RP.G.focus || R.camera.position; return Math.hypot(f.x, f.z); }
  S.load = function () {
    RP.sys.later('screens', function () { open = true; if (!mesh || state || away() > 1400) return; load(); return new Promise(function (ok) { came.push(ok); }); }, 4);
    return fetch('assets/screens/small.webp?v=5').then(function (r) { if (!r.ok) throw new Error(r.status); return r.blob(); }).then(function (b) { return createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); }).then(function (im) { first = im; }).catch(function (e) { console.warn('screens', e); });
  };
  function preview() {   // (first: the sheets side by side, 512 each; the words are drawn on it like on the real ones)
    var n = TICK + 1, c = document.createElement('canvas'), g, a = new Uint8Array(512 * 512 * 4 * n), l; c.width = 512; c.height = 512; g = c.getContext('2d', { willReadFrequently: true });
    for (l = 0; l < n; l++) { g.clearRect(0, 0, 512, 512); g.drawImage(first, -512 * l, 0); a.set(g.getImageData(0, 0, 512, 512).data, 512 * 512 * 4 * l); } if (first.close) first.close(); first = null;
    small = new T.DataArrayTexture(a, 512, 512, n); small.format = T.RGBAFormat; small.type = T.UnsignedByteType; small.minFilter = T.LinearMipmapLinearFilter; small.magFilter = T.LinearFilter; small.generateMipmaps = true; small.encoding = T.sRGBEncoding; small.needsUpdate = true;
    R.renderer.initTexture(RP.picOnce(small)); var z = SIZE; tex = small; SIZE = 512; words(true); withTex(function (gl) { gl.generateMipmap(gl.TEXTURE_2D_ARRAY); }); tex = null; SIZE = z; rest();
  }
  function rest() { Un.tSc.value = small || blank; Un.uHas.value = small ? 1 : 0; }   // what shows while the real sheets are not there
  function arrived() { came.splice(0).forEach(function (f) { f(); }); }
  function withTex(fn) { var r = R.renderer, gl = r.getContext(); r.state.activeTexture(gl.TEXTURE0); r.state.bindTexture(gl.TEXTURE_2D_ARRAY, r.properties.get(tex).__webglTexture); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); fn(gl); r.state.unbindTexture(); }
  // packed where the card can read it (squeeze.js): a quarter of the room, and unpacked off the page's thread
  var pack = null, still = false;
  function loadPacked(A) {
    var base = 'assets/screens/', q = { size: [SIZE, SIZE] }, L = [], more = null, l; tex = A.tex; A.now = function (f) { return new Promise(function (ok) { queue.push(function () { ok(tex === A.tex ? f() : 0); }); }); };
    for (l = 0; l < TICK; l++) L.push(A.lay(l, { url: base + l + '.webp?v=4' }, q));
    if (M.more) L.push(fetch(base + 'more.webp?v=4').then(function (r) { if (!r.ok) throw new Error(r.status); return r.blob(); }).then(function (b) { return createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none', resizeWidth: SIZE, resizeHeight: SIZE * 384 / 2048, resizeQuality: 'high' }); }).then(function (im) { more = im; }));
    Promise.all(L).then(function () {   // (then the words, with those signs at their foot)
      if (tex !== A.tex) return; still = true; words(true); still = false; var c = document.createElement('canvas'), g; c.width = c.height = SIZE; g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.fillRect(0, 0, SIZE, SIZE); g.drawImage(cv, 0, 0); cv.width = cv.height = 1; if (more) { g.drawImage(more, 0, SIZE * 1664 / 2048); more.close(); }
      return createImageBitmap(c).then(function (m) { c.width = c.height = 1; return A.lay(TICK, { bmp: m }); }).then(function () { if (tex !== A.tex) return; Un.tSc.value = tex; Un.uHas.value = 1; state = 2; });
    }).then(arrived, function (e) { console.warn('screens', e); if (tex === A.tex) drop(); state = -1; arrived(); });
  }
  function load() {
    state = 1; SIZE = R.qname === 'high' ? 2048 : R.qname === 'low' ? 1024 : 1536; pack = RP.Squeeze && RP.Squeeze.array(SIZE, SIZE, TICK + 1, 'a', { aniso: R.aniso || 4 }); if (pack) return loadPacked(pack); tex = new T.DataArrayTexture(null, SIZE, SIZE, TICK + 1); tex.format = T.RGBAFormat; tex.type = T.UnsignedByteType; tex.wrapS = tex.wrapT = T.ClampToEdgeWrapping; tex.minFilter = T.LinearMipmapLinearFilter; tex.magFilter = T.LinearFilter; tex.generateMipmaps = true; tex.anisotropy = R.aniso || 4; tex.encoding = T.sRGBEncoding; tex.source.dataReady = false; tex.needsUpdate = true; R.renderer.initTexture(tex);
    var mine = tex, B = 8, h = SIZE / B, opt = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }, left = TICK + (M.more ? 1 : 0), base = 'assets/screens/', done = function () { if (--left) return; arrived(); queue.push(function () { if (tex !== mine) return; words(true); withTex(function (gl) { gl.generateMipmap(gl.TEXTURE_2D_ARRAY); }); Un.tSc.value = tex; Un.uHas.value = 1; state = 2; }); }, lost = function (e) { console.warn('screens', e); if (tex === mine) drop(); state = -1; arrived(); };
    for (var l = 0; l < TICK; l++) (function (l) {
      fetch(base + l + '.webp?v=5').then(function (r) { if (!r.ok) throw new Error(r.status); return r.blob(); }).then(function (b) { return createImageBitmap(b, Object.assign({ resizeWidth: SIZE, resizeHeight: SIZE, resizeQuality: 'high' }, opt)); }).then(function (im) {
        for (var i = 0; i < B; i++) (function (i) { queue.push(function () { if (tex === mine) withTex(function (gl) { gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0); band(gl, im, l, i * h, h); }); if (i === B - 1) done(); }); })(i);
      }).catch(lost);
    })(l);
    // (more signs, in the foot of the words' layer)
    if (M.more) fetch(base + 'more.webp?v=5').then(function (r) { if (!r.ok) throw new Error(r.status); return r.blob(); }).then(function (b) { return createImageBitmap(b, Object.assign({ resizeWidth: SIZE, resizeHeight: SIZE * 384 / 2048, resizeQuality: 'high' }, opt)); }).then(function (im) { queue.push(function () { if (tex === mine) withTex(function (gl) { gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, SIZE * 1664 / 2048, TICK, SIZE, SIZE * 384 / 2048, 1, gl.RGBA, gl.UNSIGNED_BYTE, im); }); done(); }); }).catch(lost);
  }
  function band(gl, im, l, y, h) { gl.pixelStorei(gl.UNPACK_SKIP_ROWS, y); gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, y, l, SIZE, h, 1, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0); }
  function drop() { arrived(); queue.length = 0; if (pack && tex === pack.tex) pack.dispose(); else if (tex) tex.dispose(); pack = tex = null; rest(); state = 0; }
  // the lines of words, drawn on a sheet of their own
  var said = '', clock = '', blank;
  function headlines() { if (saying) return [saying.t]; var d = (RP.save && RP.save.story || {}).done || {}, a = [], b = []; S.NEWS.forEach(function (n) { if (!n[0]) a.push(n[1]); else if (d[n[0]]) b.push(n[1]); }); b = extra.concat(b.slice(-3).reverse()); var o = []; a.forEach(function (x, i) { if (b.length && i % 3 === 0) o.push(b[(i / 3) % b.length]); o.push(x); }); return o; }
  function words(all) {
    var H = headlines().map(function (h) { return RP.t(h); }), key = H.join('|') + RP.t('SUNDAY'), t = Math.floor(RP.Clock.h * 60), hh = Math.floor(t / 60) % 24, ck = (hh % 12 || 12) + ':' + ('0' + t % 60).slice(-2) + (hh < 12 ? ' AM' : ' PM'), W = 2048, i, x, r; if (still) paper(0, CARD + CARDH);
    var line = function (row, rows, parts) {   // [colour, words] one after another, over and over, to fill the rows; what is too much for them is left out, two by two (words and what follows them)
      cx.fillStyle = '#000'; cx.fillRect(0, row * ROW, W, rows * ROW); cx.font = 'bold 54px "Arial Narrow", "Liberation Sans Narrow", Arial, "Liberation Sans", sans-serif'; var tot = 0, w = parts.map(function (p) { var q = cx.measureText(p[1]).width; tot += q; return q; }), n, pad; while (tot > rows * W && parts.length > 2) { parts = parts.slice(0, -2); tot -= w[parts.length] + w[parts.length + 1]; } n = Math.max(1, Math.floor(rows * W / tot)), pad = Math.max(0, (rows * W - n * tot) / (n * parts.length)); x = 0;
      for (r = 0; r < n * parts.length; r++) { var p = parts[r % parts.length], ww = w[r % parts.length]; cx.fillStyle = p[0]; for (i = Math.floor(x / W); i <= Math.floor((x + ww) / W) && i < rows; i++) { cx.save(); cx.beginPath(); cx.rect(0, (row + i) * ROW, W, ROW); cx.clip(); cx.fillText(p[1], x - i * W, (row + i) * ROW + 51); cx.restore(); } x += ww + pad; }
    };
    if (all || key !== said) { said = key; paper(0, 16); var a = []; H.forEach(function (h, i) { a.push([i & 1 ? '#ffd9a0' : '#ffb030', h], ['#ff5a2a', '   ●   ']); }); line(0, NEWSROWS, a); var b = []; S.STOCKS.split('   ').forEach(function (s) { if (!s) return; b.push(['#fff0d0', s.replace(/ [+-].*/, ' ')], [/ -/.test(s) ? '#ff5040' : '#50ff80', s.replace(/.* ([+-])/, '$1') + '     ']); }); line(NEWSROWS, 2, b); up(0, 16); }
    if (all || ck !== clock) { clock = ck; paper(17, 1); cx.fillStyle = '#000'; cx.fillRect(0, 17 * ROW, W, ROW); cx.font = 'bold 56px "Arial Narrow", Arial, "Liberation Sans", sans-serif'; cx.textAlign = 'center'; cx.fillStyle = '#ffb030'; cx.fillText(ck, 256, 17 * ROW + 52); cx.fillStyle = '#e8f4ff'; cx.fillText(Math.round(RP.Weather && RP.Weather.rain > 0.1 ? 58 : 66 - Math.abs(hh - 15) * 0.9) + '°F', 896, 17 * ROW + 52); cx.textAlign = 'left'; up(17, 1); }
    if (shown && shown.words && (all || !shown.drawn)) { shown.drawn = 1; card(RP.t(shown.words), shown.c, shown.c2); }
  }
  // words of a mission as a picture, 1024 x 512, as large as they fit
  function card(text, c, c2) {
    if (!cx) paper(CARD, 1); var w = text.split(/\s+/), y0 = CARD * ROW, size, lines, i, fit = function (z) { cx.font = 'bold ' + z + 'px "Arial Narrow", "Liberation Sans Narrow", Arial, "Liberation Sans", sans-serif'; lines = ['']; for (i = 0; i < w.length; i++) { var l = lines[lines.length - 1], n = l ? l + ' ' + w[i] : w[i]; if (l && cx.measureText(n).width > 960) lines.push(w[i]); else lines[lines.length - 1] = n; } return lines.length * z * 1.08 < 470 && lines.every(function (l) { return cx.measureText(l).width <= 960; }); };
    for (size = 230; size > 40 && !fit(size); size -= 8);
    paper(CARD, CARDH); fit(size); cx.fillStyle = c2; cx.fillRect(0, y0, 2048, CARDH * ROW); cx.fillStyle = c; cx.textAlign = 'center'; cx.textBaseline = 'middle'; lines.forEach(function (l, i) { cx.fillText(l, 512, y0 + 256 + (i - (lines.length - 1) / 2) * size * 1.08); }); cx.textAlign = 'left'; cx.textBaseline = 'alphabetic'; up(CARD, CARDH);
  }
  // the paper they are written on: only the rows that change, as large as the sheet they go to, and put away afterwards (all of them at 2048 took 13.6 MB for good)
  function paper(row, n) { if (still && row) return; if (still) n = CARD + CARDH; var k = SIZE / 2048; if (!cv) { cv = document.createElement('canvas'); cx = cv.getContext('2d', { willReadFrequently: true }); } if (!(still && cv.height === n * ROW * k && cv.width === SIZE)) { cv.width = SIZE; cv.height = n * ROW * k; } cx.setTransform(k, 0, 0, k, 0, -row * ROW * k); cx.textBaseline = 'alphabetic'; }
  function up(row, n) { if (still) return; var k = SIZE / 2048; if (pack && tex === pack.tex) { createImageBitmap(cv).then(function (m) { return pack && tex === pack.tex ? pack.strip(TICK, row * ROW * k, { bmp: m }) : m.close(); }); cv.width = cv.height = 1; return; } withTex(function (gl) { gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, row * ROW * k, TICK, SIZE, n * ROW * k, 1, gl.RGBA, gl.UNSIGNED_BYTE, cv); if (state === 2) gl.generateMipmap(gl.TEXTURE_2D_ARRAY); }); cv.width = cv.height = 1; }

  // ------------------------------------------------------------------ the light they throw
  function gather() {
    var G = {}; S.list.forEach(function (s) {
      if (s.x == null) return; var a = s.w * s.h, k = s.kind === 0 ? 1 : s.kind === 1 ? 0.5 : s.kind === 3 ? 0.9 : s.kind === 4 ? 0.7 : s.kind === 2 ? 0.35 : s.kind === 5 ? 0.5 : 0; if (!k || a * k < 5 || s.y0 > 90) return;
      // what hangs high lights the ground less
      a *= k * s.k / (1 + Math.pow(Math.max(0, (s.y0 + s.y1) / 2 - 8) / 26, 2)); var px = s.x + s.nx * 9, pz = s.z + s.nz * 9, key = Math.round(px / 16) + '_' + Math.round(pz / 16), g = G[key] || (G[key] = { x: 0, z: 0, a: 0, s: [], c: [0, 0, 0], y: 0, r: 0 }); g.x += px * a; g.z += pz * a; g.y += Math.min(14, (s.y0 + s.y1) / 2) * a; g.a += a; g.s.push([s, a]);
    });
    // and all of them together a wash of light over the whole square: wide soft pools, 44 m apart
    var B = {}; Object.keys(G).forEach(function (k) { var g = G[k], x = g.x / g.a + 0, z = g.z / g.a, key = Math.round(x / 44) + '_' + Math.round(z / 44), b = B[key] || (B[key] = { x: 0, z: 0, a: 0, s: [], c: [0, 0, 0], y: 0, wide: 1 }); b.x += g.x; b.z += g.z; b.y += 9 * g.a; b.a += g.a; g.s.forEach(function (q) { b.s.push([q[0], q[1]]); }); }); Object.keys(B).forEach(function (k) { if (B[k].a > 250) G['w' + k] = B[k]; });
    S.groups = Object.keys(G).map(function (k) { var g = G[k]; g.x /= g.a; g.z /= g.a; g.y = Math.max(4, g.y / g.a); g.r = Math.max(14, Math.min(40, 12 + Math.sqrt(g.a) * 1.25)); g.k = Math.min(1.9, Math.sqrt(g.a) * 0.085); if (g.wide) { g.r = 62; g.k = Math.min(1.1, Math.sqrt(g.a) * 0.018); g.s.sort(function (a, b) { return b[1] - a[1]; }); g.s.length = Math.min(8, g.s.length); g.a = g.s.reduce(function (t, q) { return t + q[1]; }, 0); } g.s.forEach(function (q) { q[1] /= g.a; }); return g; });
  }
  S.colour = function (s, t, o) {   // what a screen shines just now
    if (s.kind === 0 && shown && Un.uShow.value.y > 0.5) { o[0] = shown.avg[0]; o[1] = shown.avg[1]; o[2] = shown.avg[2]; } else if (s.kind === 0) { var p = t / s.t + s.seed * 7, a = M.ads[s.ads[Math.floor(p) % s.ads.length]]; o[0] = a.avg[0]; o[1] = a.avg[1]; o[2] = a.avg[2]; } else if (s.kind === 1) { o[0] = 0.75; o[1] = 0.42; o[2] = 0.12; } else if (s.kind === 5) { o[0] = 1; o[1] = 0.86; o[2] = 0.7; } else if (s.kind === 4) { o[0] = s.c.r; o[1] = s.c.g; o[2] = s.c.b; } else { o[0] = 1; o[1] = 0.74; o[2] = 0.42; } return o;
  };
  var _c = [0, 0, 0];
  function shine(dt) {
    var f = R.camera.position, i, j, e = 1 - Math.exp(-dt * 3); if (!(RP.Sky.lampK > 0.03)) return;
    for (i = 0; i < S.groups.length; i++) {
      var g = S.groups[i], d = Math.hypot(g.x - f.x, g.z - f.z); var R1 = g.wide ? 118 : 92; if (d > R1) continue; var c = [0, 0, 0]; for (j = 0; j < g.s.length; j++) { S.colour(g.s[j][0], now, _c); var w = g.s[j][1]; c[0] += _c[0] * w; c[1] += _c[1] * w; c[2] += _c[2] * w; }
      if (!g.on) { g.on = 1; g.c = c; } else for (j = 0; j < 3; j++) g.c[j] += (c[j] - g.c[j]) * e; var k = g.k * RP.M.clamp((R1 - d) / 25, 0, 1) * S.pour; 
      // a wall of light mixes on its way down: a third of its colour goes to white, and no pool is brighter than 2 (white cars burn out)
      var m = (g.c[0] + g.c[1] + g.c[2]) / 3, r = (g.c[0] * 0.65 + m * 0.35) * k, gr = (g.c[1] * 0.65 + m * 0.35) * k, b = (g.c[2] * 0.65 + m * 0.35) * k, q = Math.min(1, 2 / Math.max(r, gr, b, 0.001)); RP.Night.spot(g.x, g.y, g.z, g.r, r * q, gr * q, b * q);
    }
  }
  S.pour = 1.8;
  // the big ones round you, for js/city/light.js
  var big = null, pool = [], near = []; S.lights = [];
  function lights() {
    if (!big) big = S.list.filter(function (s) { return s.x != null && (s.kind === 0 || s.kind === 4 || s.kind === 1 || s.kind === 2 && !s.cut) && s.w * s.h > (s.kind === 0 ? 14 : 24); });
    var f = R.camera.position, i, o; near.length = 0;
    for (i = 0; i < big.length; i++) { var s = big[i], dx = f.x - s.x, dy = f.y - (s.y0 + s.y1) / 2, dz = f.z - s.z, d2 = dx * dx + dy * dy + dz * dz, c = dx * s.nx + dz * s.nz; if (dx * dx + dz * dz > 28900 || c < -4) { s.lc = null; continue; } s.lw = s.w * s.h * s.k * (0.25 + 0.75 * Math.max(0, c) / Math.sqrt(d2 + 1)) / (d2 + 200); near.push(s); }
    near.sort(function (a, b) { return b.lw - a.lw; }); S.lights.length = Math.min(32, near.length); var g = 0.95 + 0.4 * (RP.Night.k || 0);
    for (i = 0; i < S.lights.length; i++) { s = near[i]; o = S.lights[i] = pool[i] || (pool[i] = {}); S.colour(s, now, _c); var l = s.lc, m = s.k * g, j; if (!l) l = s.lc = [_c[0] * m, _c[1] * m, _c[2] * m]; else for (j = 0; j < 3; j++) l[j] += (_c[j] * m - l[j]) * 0.6; o.x = s.x; o.y = (s.y0 + s.y1) / 2; o.z = s.z; o.nx = s.nx; o.nz = s.nz; o.w = s.w; o.h = s.h; o.r = l[0]; o.g = l[1]; o.b = l[2]; }
  }

  // ------------------------------------------------------------------ in the game
  function story() { var d = (RP.save && RP.save.story || {}).done || {}, add = []; for (var k in S.JOIN) if (d[k]) add.push(adOf[S.JOIN[k]]); var key = add.join(); if (key === S.told) return; S.told = key; S.list.forEach(function (s) { if (s.kind !== 0 || !s.ids || s.o.own) return; s.ads = s.ids.slice(); add.forEach(function (a, i) { if (s.ads.length < NW) s.ads.push(a); else s.ads[(s.i + i * 3) % NW] = a; }); fill(s); }); Un.tSd.value.needsUpdate = true; }
  S.init = function () {
    if (!S.list.length) return; blank = new T.DataArrayTexture(new Uint8Array([90, 90, 90, 255]), 1, 1, 1); blank.needsUpdate = true; Un.tSc.value = blank;
    sdA = new Float32Array(MAXS * 32); S.list.forEach(fill); Un.tSd.value = f32(sdA, 8, MAXS);
    var n = M.ads.length, a = adA = new Float32Array(n * 24); M.ads.forEach(function (d, i) {
      var c = RP.col(d.c), e = RP.col(d.c2), p = (d.pics || []).filter(function (x) { return M.at['p:' + x]; }), w = M.at['w:' + d.id], o = i * 24, m = [0, 0, 0]; a.set([c.r, c.g, c.b, Math.min(3, p.length), e.r, e.g, e.b, ROOMS[d.id] == null ? 10 : ROOMS[d.id]], o); p.slice(0, 3).forEach(function (x, j) { a.set(M.at['p:' + x].slice(0, 3), o + 8 + j * 4); }); if (w) a.set(w.slice(0, 3), o + 20);
      if (p.length) { var q = M.at['p:' + p[0]], z = RP.col('#' + [5, 6, 7].map(function (j) { return ('0' + q[j].toString(16)).slice(-2); }).join('')); m = [z.r * 0.6 + c.r * 0.5, z.g * 0.6 + c.g * 0.5, z.b * 0.6 + c.b * 0.5]; } else m = [c.r, c.g, c.b]; d.avg = m.map(function (x) { return x * 1.35 + 0.06; });
    }); Un.tAd.value = f32(a, 6, n);
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new T.BufferAttribute(new Int8Array(N), 4, true)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(U), 2)); g.setAttribute('aI', new T.BufferAttribute(new Uint16Array(A), 1)); g.setIndex(X); g.computeBoundingSphere(); S.tris = X.length / 3; P = N = U = A = X = null;
    mesh = S.mesh = new T.Mesh(g, material()); mesh.name = 'screens'; mesh.matrixAutoUpdate = false; mesh.receiveShadow = true; R.scene.add(mesh); gather(); if (first) preview();
  };
  S.frame = function (dt) {
    if (!mesh) return; var f = RP.G.focus || R.camera.position, d = Math.hypot(f.x, f.z), t = performance.now();
    now += Math.min(0.1, dt || 0.016); if (now > 86400) now -= 86400; Un.uT.value = now; showing(); if (saying && now > saying.end) { saying = null; if (state === 2) words(); } if (d > 1000) S.lights.length = 0; else if (R.frame % 15 === 3 || !S.lights.length) lights();
    if (!open && !asked && d < 500) { asked = true; RP.sys.need('screens'); } if (state === 0 && open && d < 1400) load(); else if (state === 2 && d > 2000 || state === 1 && d > 2200) drop(); if (state === -1 && d > 2000) state = 0;
    if (queue.length) { do queue.shift()(); while (queue.length && (RP.CityLight.now || performance.now() - t < 1.5)); }
    if (state === 2 && R.frame % 60 === 7) { words(); story(); } if (d < 1200) shine(dt || 0.016); if (S.ball && RP.Night.k > 0.05) RP.Night.glow(S.ball[0], S.ball[1], S.ball[2], 5, 0.75 + 0.25 * Math.sin(now * 0.7), 0.8, 1);
  };
  S.ready = function () { return !mesh || !open || state === 2 || state === -1 || Math.hypot((RP.G.focus || R.camera.position).x, (RP.G.focus || R.camera.position).z) > 1400; };
  RP.sys.add('screens', { order: 13, load: S.load, init: S.init, frame: S.frame });
  void ver; void tick0;
})();
