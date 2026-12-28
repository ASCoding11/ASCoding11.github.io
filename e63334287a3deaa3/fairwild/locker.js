/*
 * Golf Tour's Locker: how its looks are drawn. Who may see it, what is owned, the odds and the screen are ../lockerkit.js; the
 * names and rarities are ../shop/catalog/fairwild.js (a look's number is its place in that list). Fetched by ../gameshop.js
 * (data-looks) for someone who may see it; it hooks in through window.GolfLooks (set up in index.html, which asks it to dress
 * the golfer, `dress`, and calls it once a frame, `frame`) and builds with the golfer's own shape kit (golfer.userData.kit).
 *
 * LOOKS ONLY:
 *   - the swing meter, the clubs' distances, the ball's flight and the wind know nothing about looks: a Platinum driver hits
 *     exactly as far as the plain one, and the ball is the same size
 *   - a club look is as long as the plain club and its head sits behind the ball in the same place
 *   - the bag has no collision, never stands on the line you are aiming along, and stays off greens
 *   - in a local match the looks are player 1's (like XP): everyone else plays in their own colour, so whose turn it is stays
 *     clear. Balls lying on the course always keep their player's colour
 * Online, nobody sees anybody else's golfer in this game, so nothing about looks is sent.
 */
(function () {
  'use strict';
  const LK = window.GolfLooks, GAME = LK && LK.game, T3 = window.THREE; if (!window.BackRoomLockerKit || !GAME || !GAME.golfer.userData.kit || LK.dress) return;
  const B = GAME.golfer.userData.kit, GS = GAME.GS, TOUCH = GAME.touch, NS = B.NS, PART = B.parts;
  const PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, abs = Math.abs, max = Math.max, min = Math.min, floor = Math.floor, hyp = Math.hypot;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, sat = (v) => clamp(v, 0, 1), mix = (a, b, t) => a + (b - a) * t, ease = (t) => (t = sat(t)) * t * (3 - 2 * t), sst = (a, b, x) => ease((x - a) / (b - a)), bell = (x, c, w) => Math.exp(-((x - c) / w) * ((x - c) / w));
  const rng = (s) => () => (s = s * 16807 % 2147483647) / 2147483647;
  const M4 = () => new T3.Matrix4(), at = (x, y, z) => M4().makeTranslation(x, y, z), rX = (a) => M4().makeRotationX(a), rY = (a) => M4().makeRotationY(a), rZ = (a) => M4().makeRotationZ(a), sc = (x, y, z) => M4().makeScale(x, y, z), mul = (...m) => m.reduce((a, b) => a.multiply(b), M4());
  const CALM = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  // the clock everything that glows or moves on its own goes by (slow for someone who asked for less motion); the Locker's small pictures all stop at one moment
  let still = null; const clock = () => still != null ? still : performance.now() / 1000 % 3600 * (CALM ? 0.15 : 1), uT = { get value() { return clock(); } };
  let KIT = null;

  // ---------------------------------------------------------------- colours
  // The golfer's palette (index.html PAL): what each number is. New colours are added after it, one for each colour a look asks for.
  const SHIRT = 0, COLLAR = 1, TROU = 2, CAP = 3, SKIN = 4, HAIR = 5, WHITE = 6, DARK = 7, STEEL = 8, BELT = 9, BRIM = 10, SADDLE = 13, SOCK = 16, JKT = 18, JTRIM = 19, CREST = 20;
  const extra = new Map(), lin = (hex) => new T3.Color(hex).convertSRGBToLinear();      // (the game keeps its colours as plain numbers: three.js's own conversion is off)
  // a colour with its cloth and shine. Cloth: 0 knit, 1 twill, 2 skin, 3 leather, 4 creases, 5 plain. Shine: 0 to 0.97, and 1 more for metal
  const C = (hex, cloth = 5, shine = 0) => { const k = hex + cloth + '_' + shine; let r = extra.get(k); if (r === undefined) { r = min(254, B.PAL.length); B.PAL[r] = lin(hex); B.DEF[r] = [cloth, shine]; extra.set(k, r); } return r; };
  const col = (hex, cloth = 5, shine = 0) => B.use(C(hex, cloth, shine));

  // ---------------------------------------------------------------- painted cloth
  // The golfer's own material with one more thing: a stack of painted pictures (tPat), wrapped round each piece of clothing. aP
  // says where on which picture a corner is (picture -1: none). A picture's see-through channel says how it shines: up to a half is
  // gloss, above that it glows. uFx is how the glow moves: 0 steady, 1 runs along the lines, 2 twinkles, 3 glitters as you turn.
  const LOOKS = [];
  function cloth(layers, size) {
    const n = size, data = new Uint8Array(n * n * 4 * layers), tex = new T3.DataArrayTexture(data, n, n, layers);
    tex.colorSpace = T3.SRGBColorSpace; tex.wrapS = T3.RepeatWrapping; tex.wrapT = T3.ClampToEdgeWrapping; tex.minFilter = T3.LinearMipmapLinearFilter; tex.magFilter = T3.LinearFilter; tex.generateMipmaps = true; tex.anisotropy = 4;
    const uFx = { value: 0 }, uGlow = { value: 1 }, mat = B.mat.clone(), base = B.mat.onBeforeCompile;
    mat.customProgramCacheKey = () => 'golf-look';
    mat.onBeforeCompile = (sh) => {
      base(sh); Object.assign(sh.uniforms, { tPat: { value: tex }, uFx, uGlow, uLt: uT });
      sh.vertexShader = 'attribute vec3 aP;varying vec3 vP;varying vec3 vOb;\n' + sh.vertexShader.replace('vGuv=uv;', 'vGuv=uv;vP=aP;vOb=position;');
      sh.fragmentShader = 'uniform highp sampler2DArray tPat;uniform float uFx,uGlow,uLt;varying vec3 vP;varying vec3 vOb;\nfloat lkH(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}\n' + sh.fragmentShader
        .replace('gGl=vGs.y', 'gMt=step(1.0001,vGs.y),gGl=vGs.y-gMt')
        .replace('vec4 gT=texture', 'float gHot=0.;if(vP.z>-.5){vec4 pt=texture(tPat,vec3(vP.xy,floor(vP.z+.5)));diffuseColor.rgb*=pt.rgb;gHot=max(0.,pt.a*2.-1.02);gGl=max(gGl,min(1.,pt.a*2.)*step(pt.a,.51));}\nvec4 gT=texture')
        .replace('reflectedLight.directDiffuse+=gadd*RECIPROCAL_PI;', [
          'if(gMt>.5){float my=grr.y+(gT.b-.5)*.05;vec3 me=mix(vec3(.10,.14,.05)*(gsky+.4),mix(gsky*1.25+.45,gsky*.38,smoothstep(.04,.85,my)),smoothstep(-.10,.14,my));reflectedLight.directDiffuse*=.22;reflectedLight.indirectDiffuse*=.22;',
          ' gadd=diffuseColor.rgb*me*3.0+mix(diffuseColor.rgb,vec3(1.),.35)*',
          '#if NUM_DIR_LIGHTS > 0',
          ' gsc2*(pow(gnh,70.)*2.2+pow(gnh,9.)*.35)*gGl+',
          '#endif',
          ' vec3(gfr*.5)*gsky;}',
          'if(gHot>0.){float k=1.;',
          ' if(uFx>.5&&uFx<1.5)k=.55+.6*pow(.5+.5*sin(uLt*2.6-vP.y*22.+vP.z*1.7),3.);',
          ' else if(uFx>1.5&&uFx<2.5){float h=lkH(floor(vec3(vP.xy*48.,vP.z)));k=.35+.95*pow(.5+.5*sin(uLt*(1.2+h*2.6)+h*40.),2.);}',
          ' else if(uFx>2.5){vec3 q=floor(vOb*230.);float h=lkH(q);k=.18+2.6*pow(max(0.,sin(h*60.+uLt*.8+dot(gV,vec3(9.,7.,5.))*2.)),24.);}',
          ' gadd+=(diffuseColor.rgb*2.6+.05)*gHot*k*uGlow;}',
          'reflectedLight.directDiffuse+=gadd*RECIPROCAL_PI;'].join('\n'));
    };
    const o = { mat, tex, uFx, uGlow, n,
      // draw the pictures again: paint[i](x) gets a canvas for picture i; the glow and shine go on a second one, in greys (x.lit)
      set(paint, W, H) { for (let l = 0; l < layers; l++) { const f = paint[l]; if (!f) continue; const d = sheet2(n, W[l], H[l], f); data.set(d, l * n * n * 4); } tex.needsUpdate = true; },
      free() { mat.dispose(); tex.dispose(); } };
    LOOKS.push(o); return o;
  }
  const cvA = document.createElement('canvas'), cvB = document.createElement('canvas');
  // a picture n across, painted in centimetres: 0,0 is the middle of the front at the top; w is the way round, h the height
  function sheet2(n, w, h, f) {
    cvA.width = cvA.height = cvB.width = cvB.height = n; const x = cvA.getContext('2d', { willReadFrequently: true }), y = cvB.getContext('2d', { willReadFrequently: true });
    for (const q of [x, y]) { q.setTransform(n / w, 0, 0, n / h, n / 2, 0); q.lineJoin = q.lineCap = 'round'; }
    y.fillStyle = '#000'; y.fillRect(-w / 2, 0, w, h); x.fillStyle = '#fff'; x.fillRect(-w / 2, 0, w, h); x.w = w; x.h = h; f(x, y, w, h);
    const d = x.getImageData(0, 0, n, n).data, e = y.getImageData(0, 0, n, n).data; for (let i = 0; i < d.length; i += 4) d[i + 3] = e[i]; return d;
  }
  const GLOW = '#fff', SHINE = (v) => { const g = Math.round(127 * v); return `rgb(${g},${g},${g})`; };
  // --- brushes (x: a canvas in centimetres)
  const fill = (x, c, a = -99, b = -99, w = 198, h = 198) => { x.fillStyle = c; x.fillRect(a, b, w, h); };
  const disc = (x, c, a, b, r, r2 = r) => { x.fillStyle = c; x.beginPath(); x.ellipse(a, b, r, r2, 0, 0, TAU); x.fill(); };
  const line = (x, c, w, ...p) => { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); for (let i = 0; i < p.length; i += 2) if (i) x.lineTo(p[i], p[i + 1]); else x.moveTo(p[i], p[i + 1]); x.stroke(); };
  const poly = (x, c, ...p) => { x.fillStyle = c; x.beginPath(); for (let i = 0; i < p.length; i += 2) if (i) x.lineTo(p[i], p[i + 1]); else x.moveTo(p[i], p[i + 1]); x.closePath(); x.fill(); };
  const put = (x, a, b, r, s, f) => { x.save(); x.translate(a, b); x.rotate(r); x.scale(s, s); f(x); x.restore(); };
  const grad = (x, y0, y1, ...cs) => { const g = x.createLinearGradient(0, y0, 0, y1); cs.forEach((c, i) => g.addColorStop(i / (cs.length - 1), c)); return g; };
  const star5 = (x, c, r, k = 0.42, n = 5) => { x.fillStyle = c; x.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i * PI / n - PI / 2, q = i % 2 ? r * k : r; x.lineTo(cos(a) * q, sin(a) * q); } x.closePath(); x.fill(); };
  const leafy = (x, c, l, w, vein) => { x.fillStyle = c; x.beginPath(); x.moveTo(0, -l); x.quadraticCurveTo(w, -l * 0.25, 0, l); x.quadraticCurveTo(-w, -l * 0.25, 0, -l); x.fill(); if (vein) { line(x, vein, l * 0.07, 0, -l * 0.8, 0, l * 1.15); for (let i = -2; i < 3; i++) { const y = i * l * 0.25, q = w * 0.42 * (1 - abs(i) * 0.2); line(x, vein, l * 0.045, 0, y + l * 0.1, q, y - l * 0.08); line(x, vein, l * 0.045, 0, y + l * 0.1, -q, y - l * 0.08); } } };
  const word = (x, c, s, a, b, h, w = 700, f = "'Barlow','Arial Narrow',Arial,sans-serif") => { x.fillStyle = c; x.font = `${w} ${h}px ${f}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, a, b); };
  // a woven check: sets of stripes both ways, the second set showing through the first the way threads cross
  const tartan = (x, w, h, size, ground, sett) => { fill(x, ground, -w / 2, 0, w, h); for (const way of [0, 1]) { x.globalAlpha = way ? 0.5 : 0.82; for (let o = -Math.ceil(w / size) * size; o < max(w, h) + size; o += size) for (const [p, q, c] of sett) { x.fillStyle = c; if (way) x.fillRect(-w / 2, o + p * size, w, q * size); else x.fillRect(o + p * size, 0, q * size, h); } } x.globalAlpha = 1; };
  const argyle = (x, w, h, a, b, cs, thread, y0 = 0) => { const n = Math.round(w / a), q = w / n; for (let j = 0; j * b < h + b; j++) for (let i = 0; i < n; i++) { const X = -w / 2 + i * q, Y = y0 + j * b; poly(x, cs[(i + j) % cs.length], X + q / 2, Y, X + q, Y + b / 2, X + q / 2, Y + b, X, Y + b / 2); } if (thread) { x.setLineDash([0.7, 0.55]); for (let i = -n; i < n * 2; i++) { const X = -w / 2 + i * q, k = Math.ceil(h / b) + 1; line(x, thread, 0.16, X, y0, X + k * q, y0 + k * b); line(x, thread, 0.16, X, y0, X - k * q, y0 + k * b); } x.setLineDash([]); } };
  const every = (w, step, f) => { const n = Math.round(w / step); for (let i = 0; i < n; i++) f(-w / 2 + (i + 0.5) * w / n, i, n); };

  // ---------------------------------------------------------------- wrapping: where on its picture each corner of a piece lies
  // Four pictures: the chest (100 cm round, 65 cm from the collar down), an arm (36 cm round: the upper arm, then the forearm), a leg
  // (40 cm round: hips, thigh, shin; the outside of either leg is a quarter of the way across) and hat and shoes.
  const W4 = [100, 36, 40, 60], H4 = [65, 72, 108, 60];
  const wrapped = new WeakSet();
  function wrap(geo, f) {
    const p = geo.attributes.position.array, r = geo.userData.roles, n = p.length / 3, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i += 3) { const q = [0, 1, 2].map((k) => { const o = (i + k) * 3; return f(p[o], p[o + 1], p[o + 2], r[i + k]) || [0, 0, -1]; });
      const us = q.map((v) => v[0]); if (q[0][2] >= 0 && max(...us) - min(...us) > 0.5) for (const v of q) if (v[0] < 0.5) v[0] += 1;      // (a triangle that crosses the back)
      for (let k = 0; k < 3; k++) a.set(q[k], (i + k) * 3); }
    geo.setAttribute('aP', new T3.BufferAttribute(a, 3)); wrapped.add(geo);
  }
  const round = (x, z, s = 1) => 0.5 - s * Math.atan2(z, x) / TAU;
  const none = () => null;
  const chestP = (x, y, z, r) => r === SHIRT || r === JKT ? [round(x, z), (0.52 - y) / 0.65, 0] : null;
  const PLACE = [
    [PART.chest, chestP], [B.poloCollar, none], ...Object.values(B.tops).map((m) => [m, chestP]),
    [PART.armL, (x, y, z, r) => r === SHIRT ? [round(x, z), (0.06 - y) / 0.80, 1] : null],
    [PART.sleeveUL, (x, y, z, r) => r === JKT ? [round(x, z), (0.06 - y) / 0.80, 1] : null], [PART.sleeveFL, (x, y, z, r) => r === JKT ? [round(x, z), 0.5 + (0.06 - y) / 0.72, 1] : null],
    [PART.pelvis, (x, y, z, r) => r === TROU ? [0.5 - abs(Math.atan2(z, x)) / TAU, (0.12 - y) / 1.08, 2] : null],
    ...[[PART.thighL, -1], [PART.thighR, 1]].map(([m, s]) => [m, (x, y, z, r) => r === TROU ? [round(x, z, s), 0.21 + (0.07 - y) / 1.30, 2] : null]),
    ...[[PART.shinL, -1], [PART.shinR, 1]].map(([m, s]) => [m, (x, y, z, r) => r === TROU ? [round(x, z, s), 0.61 + (0.03 - y) / 1.23, 2] : r === SOCK ? [round(x, z, s), 0.99, 2] : null]),
    [PART.footL, (x, y, z, r) => r === WHITE ? [0.05 + sat((x + 0.09) / 0.29) * 0.4, 0.80 + sat(-y / 0.095) * 0.19, 3] : r === SADDLE ? [0.55 + sat((x - 0.02) / 0.07) * 0.4, 0.80 + sat(-y / 0.095) * 0.19, 3] : null],
    ...Object.values(B.hats).map((m) => [m, (x, y, z, r) => r === CAP ? [round(x + 0.012, z), sat((0.145 - y) / 0.125) * 0.55, 3] : r === BRIM ? [0.5 - clamp(z / 0.32, -0.45, 0.45), 0.60 + sat((hyp(x, z) - 0.08) / 0.12) * 0.17, 3] : null])
  ];
  // the plain golfer's pieces wear the painted material while an outfit is on, and their own the rest of the time
  let SUIT = null;
  function painted(on) { for (const [m, f] of PLACE) { if (on && !wrapped.has(m.geometry)) wrap(m.geometry, f); m.material = on ? SUIT.mat : B.mat; } for (const [a, b] of [[PART.armR, PART.armL], [PART.sleeveUR, PART.sleeveUL], [PART.sleeveFR, PART.sleeveFL], [PART.footR, PART.footL]]) a.material = b.material; }

  let PLAIN = null; const plain = () => (PLAIN || (PLAIN = cloth(1, 4))).mat;      // the same material with nothing painted on it (it knows about metal)

  // ---------------------------------------------------------------- pieces a look adds
  // Built with the same kit as the golfer (B.use, B.tube, B.skin...), then hung on a part of the body and given a shadow.
  function made(part, mat, aP) { const m = B.piece(null, true); wrap(m.geometry, aP || none); m.material = mat; GAME.golfer.add(m); B.follow(m, part); GAME.addShadow(m); return m; }
  function unmade(m) {
    const cut = (a, f) => { for (let i = a.length - 1; i >= 0; i--) if (f(a[i])) a.splice(i, 1); };
    cut(B.FOL, (q) => q[0] === m); cut(B.geos, (g) => g === m.geometry); cut(GAME.gShadow, (q) => { if (q.userData.src !== m) return false; q.parent.remove(q); return true; }); GAME.golfer.remove(m); m.geometry.dispose();
  }

  // ================================================================ OUTFITS
  // What a look can add to the figure. Each builds with B and is closed into a piece by whoever calls it.
  const HAT = (y = 0.04, tilt = 0.08) => B.xf(mul(at(0, y, 0), rZ(tilt)));
  const strawHat = (crown, straw, dark, band, brim, curl) => {      // crown: rows; brim: how wide; curl(angle): how much its edge lifts there
    HAT(0.036, 0.07); const n = NS(28); col(straw, 1, 0.12); B.tube(B.smooth(crown, 2), n, (a, y) => 0.9 + 0.1 * sin(y * 900), { e: 0.95, cap1: 0.95 });
    const r0 = crown[0], g = [], nc = NS(32); for (let r = 0; r <= 4; r++) { const v = r / 4, row = []; for (let i = 0; i <= nc; i++) { const a = PI + i / nc * TAU, c = cos(a), s = sin(a); row.push([r0[1] + (r0[2] - 0.002 + brim * v) * c, r0[0] + 0.004 - 0.004 * v + curl(a, v), (r0[4] - 0.002 + brim * v) * s]); } g.push(row); }
    B.sheet(g, 0.0035, (r) => r === 4 ? 0.8 : 1 - 0.07 * (r % 2), C(dark), 0.8, { from: [0, -0.4, 0] });
    B.use(C(band), 1, 0.1); const y0 = crown[0][0]; B.tube([[y0 + 0.001, r0[1], r0[2] + 0.0016, r0[3] + 0.0016, r0[4] + 0.0016], [y0 + 0.024, r0[1], r0[2] + 0.0014, r0[3] + 0.0014, r0[4] + 0.0014]], n, 1, { e: 0.95 }); B.box(0.005, 0.02, 0.026, at(r0[1] - 0.01, y0 + 0.012, r0[4] + 0.002), 0.9); B.xf(null);
  };
  const shades = (frame, glass, wide = 1) => { for (const s of [-1, 1]) { const x = 0.0885; col(glass, 5, 0.94); B.ball(x - 0.002, 0.0005, s * 0.032, 0.007, 0.0155 * wide, 0.0225, NS(14), 1, { e: 0.8 }); col(frame, 5, 0.6); const p = []; for (let i = 0; i <= 18; i++) { const a = i / 18 * TAU; p.push([x + 0.003 - 0.004 * abs(cos(a)), 0.0005 + sin(a) * 0.0165 * wide, s * (0.032 + cos(a) * 0.0235)]); } B.tubeP(p, 0.0019, 6, 1); B.tubeP([[x - 0.006, 0.005, s * 0.0545], [x - 0.03, 0.006, s * 0.071], [0, 0.004, s * 0.0775], [-0.012, -0.006, s * 0.077]], 0.0021, 6, 1); } B.tubeP([[0.0925, 0.004, -0.010], [0.0945, 0.0065, 0], [0.0925, 0.004, 0.010]], 0.002, 6, 1); };
  // round the neck, lying on the shoulders: y(a) its height and r(a) how far out, a 0 at the front
  const neck = (a, off = 0, drop = 0) => { const c = cos(a), f = sst(0.2, 1, c); return [-0.002 + (0.083 + off + 0.045 * drop * f) * (c > 0 ? c * 1.02 : c * 1.0), 0.452 - 0.020 * sat(c) - drop * 0.10 * f + off * 0.3, (0.088 + off) * sin(a)]; };
  const front = (y, a, off = 0) => B.sfP(y, a, off);
  const bow = (c, y = 0.418) => { const p = front(y, 0, 0.010); for (const s of [-1, 1]) { col(c, 1, 0.12); B.ball(p[0], p[1], s * 0.022, 0.008, 0.013, 0.021, NS(10), (a, yy) => 1 - 0.25 * bell(yy, 0, 0.004), { e: 0.7 }); } B.ball(p[0] + 0.003, p[1], 0, 0.009, 0.0085, 0.0075, 8, 0.86); };
  const tie = (c, c2, y1 = 0.33) => { col(c, 1, 0.1); const y0 = 0.424, p = front(y0, 0, 0.007); B.ball(p[0], p[1], 0, 0.009, 0.0125, 0.0115, 8, 0.95); const rows = [[y0 - 0.008, 0.007], [mix(y0, y1, 0.5), 0.0135], [y1 + 0.004, 0.017]]; const g = rows.map(([y, w]) => [-1, 0, 1].map((k) => { const q = front(y, 0, 0.0065 + (k ? 0 : 0.0022)); return [q[0], y, k * w]; })); B.patch(g, (r, k) => k === 1 ? 1 : 0.86, { from: [0, 0.3, 0] }); if (c2) { col(c2, 1, 0.1); for (const f of [0.25, 0.5, 0.75]) { const y = mix(y0 - 0.008, y1, f), w = mix(0.008, 0.016, f), a = front(y, 0, 0.0092), b = front(y - 0.009, 0, 0.0092); B.patch([[-1, 0, 1].map((k) => [a[0] - abs(k) * 0.0019, y + k * 0.006, k * w]), [-1, 0, 1].map((k) => [b[0] - abs(k) * 0.0019, y - 0.006 + k * 0.006, k * w])], 1, { from: [0, 0.3, 0] }); } } };
  // breeches to just under the knee, bloused over long socks: the leg picture is trousers down to the knee and sock below it
  const plusFours = () => [-1, 1].map((s) => { const n = NS(18); B.use(TROU, 1, 0.02); B.tube(B.domed(B.smooth([[-0.150, 0, 0.060, 0.062, 0.060], [-0.140, 0.004, 0.082, 0.082, 0.080], [-0.105, 0.006, 0.096, 0.095, 0.092], [-0.05, 0.004, 0.092, 0.094, 0.089], [0.0, 0, 0.080, 0.082, 0.078]], 3), 0, 0.05), n, (a, y) => (1 - 0.2 * bell(y, -0.146, 0.012)) * (1 + 0.05 * sin(a * 9 + y * 20) * sst(-0.02, -0.12, y)), { cap0: 0.5, bump: (a, y) => 0.004 * sin(a * 9 + y * 20) * sst(-0.02, -0.10, y) });
    B.use(SOCK, 0, 0); B.tube(B.smooth([[-0.480, 0.002, 0.038, 0.040, 0.038], [-0.44, 0.001, 0.0395, 0.042, 0.0395], [-0.36, -0.001, 0.043, 0.048, 0.043], [-0.26, -0.004, 0.050, 0.061, 0.052], [-0.18, -0.004, 0.054, 0.063, 0.055], [-0.13, 0, 0.056, 0.060, 0.056]], 3), n, (a) => 1 - 0.2 * sat(-s * sin(a)));
    return made(s < 0 ? PART.shinL : PART.shinR, SUIT.mat, (x, y, z, r) => r === TROU || r === SOCK ? [round(x, z, s), 0.61 + (0.03 - y) / 1.23, 2] : null); });
  const shorts = (sock) => [-1, 1].flatMap((s) => { const n = NS(18), inner = (a) => 1 - 0.22 * sat(-s * sin(a));
    B.use(TROU, 1, 0); B.tube(B.domed(B.smooth([[-0.345, 0.006, 0.101, 0.098, 0.098], [-0.25, 0.006, 0.098, 0.096, 0.094], [-0.12, 0.005, 0.097, 0.097, 0.092], [0, 0, 0.095, 0.095, 0.092]], 3), 0, 0.07), n, (a, y) => inner(a) * (y < -0.33 ? 0.84 : 1), { bump: (a, y) => 0.003 * sin(a * 6 + 1) * sst(-0.05, -0.3, y) }); B.tube([[-0.345, 0.006, 0.101, 0.098, 0.098], [-0.345, 0.006, 0.094, 0.091, 0.091], [-0.30, 0.004, 0.08, 0.078, 0.076]], n, 0.42, { to: [0, -0.6, 0] });
    B.use(SKIN); B.tube(B.domed(B.smooth([[-B.THIGH, 0.004, 0.052, 0.050, 0.050], [-0.40, 0.006, 0.056, 0.052, 0.052], [-0.33, 0.005, 0.064, 0.062, 0.060], [-0.24, 0.004, 0.070, 0.070, 0.066]], 3), 0.05, 0), n, (a, y) => inner(a) * (1 - 0.3 * sst(-0.40, -0.32, y)));
    const th = made(s < 0 ? PART.thighL : PART.thighR, SUIT.mat, (x, y, z, r) => r === TROU ? [round(x, z, s), 0.21 + (0.07 - y) / 1.30, 2] : null);
    B.use(SKIN); B.tube(B.domed(B.smooth([[-0.44, 0, 0.033, 0.036, 0.034], [-0.36, -0.002, 0.036, 0.042, 0.037], [-0.26, -0.006, 0.042, 0.058, 0.047], [-0.17, -0.006, 0.046, 0.061, 0.050], [-0.08, 0, 0.049, 0.053, 0.048], [0, 0.003, 0.051, 0.049, 0.049]], 3), 0, 0.045), n, (a) => inner(a) * (1 + 0.05 * bell(a > PI ? a - TAU : a, 0, 0.3)));
    col(sock, 0, 0); B.tube(B.smooth([[-0.48, 0.002, 0.037, 0.039, 0.037], [-0.41, 0, 0.038, 0.041, 0.039], [-0.385, 0, 0.0405, 0.044, 0.0415], [-0.375, 0, 0.0405, 0.044, 0.0415]], 2), n, (a, y) => y > -0.39 ? 0.85 : 1, { cap1: 0.6 });
    return [th, made(s < 0 ? PART.shinL : PART.shinR, plain())]; });
  // hat and shoe painting: the crown, its brim, then the shoes (heel to toe, and the saddle over the laces)
  const cap = (x, y, c, brim, o = {}) => { fill(x, c, -30, 0, 60, 35); if (o.front) { fill(x, o.front, -5.0, 0, 10, 33); } if (o.f) o.f(x, y); fill(x, brim || c, -30, 35, 60, 12); if (o.shine) { fill(y, SHINE(o.shine), -30, 0, 60, 47); } };
  const shoe = (x, y, main, sad, o = {}) => { fill(x, main, -30, 47.5, 30, 13); fill(x, sad || main, 0, 47.5, 30, 13); fill(y, SHINE(o.shine == null ? 0.35 : o.shine), -30, 47.5, 60, 13); if (o.f) o.f(x, y); };
  const HATS = (c, brim, main, sad, o = {}) => (x, y) => { cap(x, y, c, brim, o); shoe(x, y, main, sad, o.shoe || {}); };
  const legs = (c, o = {}) => (x, y) => { fill(x, c); if (o.f) o.f(x, y); if (o.side) for (const [dx, w, q] of o.side) fill(x, q, -10 + dx - w / 2, 10, w, 98); };
  const polo = (x, c, o = {}) => { fill(x, c); if (o.yoke) fill(x, o.yoke, -50, 0, 100, 13); };
  const crest = (x, c1, c2, a = -9, b = 21.5, s = 1) => put(x, a, b, 0, s, (q) => { poly(q, c1, -1.6, -1.9, 1.6, -1.9, 1.6, 0.5, 0, 2.3, -1.6, 0.5); q.fillStyle = c2; q.fillRect(-0.28, -1.5, 0.56, 3.0); q.fillRect(-1.2, -0.7, 2.4, 0.5); });
  const flagpin = (x, c1, c2, a, b, s = 1) => put(x, a, b, 0, s, (q) => { line(q, c1, 0.35, 0, -2, 0, 2.2); poly(q, c2, 0.1, -2, 2.6, -1.1, 0.1, -0.2); q.strokeStyle = c1; q.lineWidth = 0.28; q.beginPath(); q.ellipse(0, 2.3, 1.6, 0.45, 0, 0, TAU); q.stroke(); });

  const OUT = [null,
    { // 1 Classic Polo
      hat: 'cap', top: 'polo', c: { collar: '#1c2f52', belt: '#5a3a22' },
      chest(x) { fill(x, '#f3ecd9'); fill(x, '#1c2f52', -50, 24.5, 100, 4.6); fill(x, '#b5343a', -50, 26.1, 100, 1.4); flagpin(x, '#1c2f52', '#b5343a', -9, 19.6, 0.85); },
      arm(x) { fill(x, '#f3ecd9'); fill(x, '#1c2f52', -18, 17.3, 36, 0.9); fill(x, '#b5343a', -18, 18.9, 36, 0.9); },
      leg: legs('#cdbf9b'), hat4: HATS('#1c2f52', '#1c2f52', '#f3ecd9', '#6a4526', { f: (x) => flagpin(x, '#f3ecd9', '#e0565b', 0, 19, 1.25) }) },
    { // 2 Plain Visor Set
      hat: 'visor', top: 'polo', c: { collar: '#ffffff', belt: '#f2f2ee' },
      chest(x) { fill(x, '#bfe3d4'); for (const s of [-1, 1]) { fill(x, '#fbfbf6', s * 25 - 4.5, 0, 9, 65); fill(x, '#4fa58a', s * 25 - 5, 0, 0.55, 65); fill(x, '#4fa58a', s * 25 + 4.5, 0, 0.55, 65); } },
      arm(x) { fill(x, '#fbfbf6'); fill(x, '#4fa58a', -18, 18.6, 36, 0.8); },
      leg: legs('#f6f5ef', { side: [[0, 0.7, '#4fa58a']] }), hat4: HATS('#fbfbf6', '#bfe3d4', '#fbfbf6', '#bfe3d4'),
      add: () => { shades('#f4f4f0', '#2d5a52'); return [made(PART.head, plain())]; } },
    { // 3 Navy Sweater
      hat: 'flat', top: 'vest', sleeves: 1, c: { trim: '#e9e2cf', collar: '#fbfaf4', belt: '#3a2a1c' },
      chest(x) { fill(x, '#22345a'); every(100, 12.5, (a) => { x.globalAlpha = 0.55; line(x, '#16233f', 0.35, a - 3.1, 0, a - 3.1, 65); line(x, '#16233f', 0.35, a + 3.1, 0, a + 3.1, 65); x.globalAlpha = 1; for (let k = 0; k < 11; k++) { const b = k * 6; x.lineWidth = 1.15; for (const s of [-1, 1]) { x.strokeStyle = s < 0 ? '#2f4675' : '#38528a'; x.beginPath(); x.moveTo(a + s * 1.7, b); x.bezierCurveTo(a + s * 1.7, b + 2, a - s * 1.7, b + 1.2, a - s * 1.7, b + 3); x.bezierCurveTo(a - s * 1.7, b + 4.8, a + s * 1.7, b + 4, a + s * 1.7, b + 6); x.stroke(); } } }); fill(x, '#e9e2cf', -50, 56.4, 100, 1.0); fill(x, '#c33d42', -50, 58, 100, 0.8);
        poly(x, '#fbfaf4', -9.5, 6, 9.5, 6, 0.4, 23, -0.4, 23); },
      arm(x) { fill(x, '#22345a'); for (const a of [-9, 0, 9]) line(x, '#30477a', 0.9, a, 0, a, 62); fill(x, '#e9e2cf', -18, 61.8, 36, 1.2); },
      leg: legs('#8d919b'), hat4: HATS('#33466e', '#22345a', '#5b3d26', '#3d2817', { f: (x) => { for (let i = -30; i < 30; i += 2.2) line(x, '#22345a', 0.3, i, 0, i + 6, 33); } }) },
    { // 4 Rain Jacket
      hat: 'bucket', top: 'wind', c: { trim: '#c98a12', collar: '#f5c02a', steel: 1 },
      chest(x, y) { fill(x, '#f5c02a'); fill(y, SHINE(0.55)); fill(x, '#dca51c', -50, 14, 100, 0.5); fill(x, '#dfe6e6', -50, 38, 100, 2.6); fill(y, SHINE(0.9), -50, 38, 100, 2.6); poly(x, '#e0a91d', -2.6, 0, 2.6, 0, 2.6, 65, -2.6, 65); for (const s of [-1, 1]) { x.fillStyle = '#e4ad1f'; x.fillRect(s * 13 - 5, 44, 10, 1.6); line(x, '#b98312', 0.35, s * 13 - 5, 45.6, s * 13 + 5, 45.6); } const r = rng(7); for (let i = 0; i < 170; i++) { const a = r() * 100 - 50, b = r() * 65, q = 0.18 + r() * 0.3; disc(x, '#fbd45e', a, b, q, q * 1.35); disc(x, '#fff0b4', a - q * 0.3, b - q * 0.4, q * 0.4); disc(y, SHINE(0.97), a, b, q, q * 1.35); } },
      arm(x, y) { fill(x, '#f5c02a'); fill(y, SHINE(0.55)); fill(x, '#dfe6e6', -18, 26, 36, 2.6); fill(y, SHINE(0.9), -18, 26, 36, 2.6); fill(x, '#c98a12', -18, 62, 36, 4); const r = rng(9); for (let i = 0; i < 60; i++) { const a = r() * 36 - 18, b = r() * 66; disc(x, '#fbd45e', a, b, 0.24, 0.36); disc(y, SHINE(0.97), a, b, 0.24, 0.36); } },
      leg: legs('#2a3b4f', { f: (x, y) => fill(y, SHINE(0.32)), side: [[0, 0.5, '#f5c02a']] }), hat4: HATS('#f5c02a', '#f5c02a', '#e23f33', '#e23f33', { shine: 0.5, shoe: { shine: 0.75 }, f: (x) => fill(x, '#dfe6e6', -30, 22.5, 60, 2.2) }),
      add: () => { const g = []; col('#e0a91d', 5, 0.4); for (let j = 0; j <= 6; j++) { const v = j / 6, row = []; for (let i = 0; i <= 14; i++) { const a = PI + (i / 14 - 0.5) * 3.5, k = sat(-cos(a)); row.push([-0.012 + (0.088 + 0.050 * sin(PI * v) * k) * cos(a), 0.478 - 0.150 * v * k - 0.012 * v, (0.094 + 0.024 * sin(PI * v)) * sin(a)]); } g.push(row); } B.sheet(g, 0.004, (r) => 1 - 0.12 * bell(r, 3, 1), C('#b98312'), 0.8, { from: [0, 0.3, 0] });   // the hood, lying down the back
        for (const [i, b] of [0.35, 0.24, 0.13, 0.02].entries()) { const p = front(b, 0, 0.006); col('#f7e4b0', 5, 0.6); B.ball(p[0], p[1], 0, 0.004, 0.0062, 0.0135, 8, 1); void i; } return [made(PART.chest, plain())]; } },
    { // 5 Striped Polo
      hat: 'cap', top: 'polo', c: { collar: '#fdfaf2', belt: '#f1ede2' },
      chest(x) { fill(x, '#fdfaf2'); for (let i = 0; i < 11; i++) fill(x, '#cf3a3c', -50, 7 + i * 6, 100, 3); },
      arm(x) { fill(x, '#fdfaf2'); for (let i = 0; i < 5; i++) fill(x, '#cf3a3c', -18, 2.5 + i * 5.4, 36, 2.7); },
      leg: legs('#22304d'), hat4: HATS('#fdfaf2', '#cf3a3c', '#fdfaf2', '#cf3a3c', { f: (x) => { fill(x, '#cf3a3c', -30, 19, 60, 2.4); fill(x, '#cf3a3c', -30, 24, 60, 1.2); } }) },
    { // 6 Tartan Set
      hat: 'none', top: 'vest', hide: 'shin', c: { trim: '#143a2c', collar: '#fbfaf4', belt: '#2a1c14' },
      chest(x) { fill(x, '#1d5a42'); for (let i = 0; i < 22; i++) line(x, '#17493a', 0.35, -50, 14 + i * 2.2, 50, 14 + i * 2.2); poly(x, '#fbfaf4', -9.5, 6, 9.5, 6, 0.4, 23, -0.4, 23); crest(x, '#d9b24a', '#8d2430', -10, 23, 1); },
      arm(x) { fill(x, '#fbfaf4'); },
      leg(x) { tartan(x, 40, 72, 10, '#8d2430', [[0, 0.26, '#173f3a'], [0.09, 0.06, '#0e2624'], [0.45, 0.05, '#e4c35a'], [0.6, 0.2, '#22304f'], [0.92, 0.04, '#f2eadb']]); argyle(x, 40, 110, 10, 11, ['#1d5a42', '#e9dfc4'], '#8d2430', 76); fill(x, '#1d5a42', -20, 70, 40, 7); },
      hat4: HATS('#8d2430', '#8d2430', '#3d2817', '#e9dfc4'),
      add: () => { const legsOn = plusFours(); tie('#8d2430', '#e4c35a', 0.30); const m1 = made(PART.chest, plain());
        // a round wool bonnet pulled to one side, with a pompom
        B.xf(mul(at(-0.004, 0.036, 0.004), rX(0.16), rZ(0.05))); B.use(CAP, 0, 0); B.tube(B.smooth([[0.004, -0.008, 0.099, 0.100, 0.085], [0.018, -0.008, 0.112, 0.112, 0.098], [0.034, -0.008, 0.124, 0.122, 0.112], [0.050, -0.008, 0.112, 0.110, 0.102], [0.062, -0.008, 0.066, 0.066, 0.060]], 3), NS(28), (a, y) => 1 - 0.12 * bell(y, 0.034, 0.004), { cap1: 0.96, apex1: [-0.008, 0.066, 0], bump: (a, y) => 0.0016 * sin(a * 14) * sst(0.03, 0.06, y) });
        col('#173f3a', 1, 0); B.tube([[-0.004, -0.008, 0.1005, 0.1015, 0.0865], [0.013, -0.008, 0.1005, 0.1015, 0.0865]], NS(24), 1); B.tube([[-0.004, -0.008, 0.1005, 0.1015, 0.0865], [-0.004, -0.008, 0.095, 0.096, 0.081]], NS(24), 0.6, { flip: true }); col('#d8323a', 0, 0); B.ball(-0.008, 0.076, 0, 0.021, 0.017, 0.021, NS(12), (a, y) => 0.82 + 0.3 * abs(sin(a * 5 + y * 400))); for (const s of [0.25, -0.25]) B.tubeP([[-0.104, 0.002, 0.01 * s], [-0.118, -0.03, 0.05 * s], [-0.112, -0.075, 0.09 * s]], [0.006, 0.007, 0.0065], 5, 0.9, { flat: 0.35 }); B.xf(null);
        return [...legsOn, m1, made(PART.head, SUIT.mat, (x, y, z, r) => r === CAP ? [0.5 + z * 3, 0.27 + x * 2.0, 3] : null)]; },
      tam: 1 },
    { // 7 Sunset Polo
      hat: 'cap', top: 'polo', c: { collar: '#4a2466', belt: '#2b1740' },
      chest(x, y) { fill(x, grad(x, 6, 52, '#4a2466', '#a3336f', '#ee5a4d', '#fb9440', '#ffcf5c')); for (const a of [0, 50, -50]) { disc(x, '#fff0a8', a, 38, 8.5, 8.5); disc(y, SHINE(1.0), a, 38, 0, 0); for (let i = 0; i < 4; i++) fill(x, ['#fb9440', '#f98842', '#f57a45', '#f06c48'][i], a - 10, 38 + i * 2.1 + 0.6, 20, 0.5 + i * 0.22); } x.globalAlpha = 0.9; for (let k = 0; k < 6; k++) { const a = -40 + k * 16, b = 17 + (k * 7) % 9; for (const s of [-1, 1]) { x.strokeStyle = '#3a1a4e'; x.lineWidth = 0.4; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + s * 1.2, b - 1.5, a + s * 2.5, b - 0.3); x.stroke(); } } x.globalAlpha = 1; const r = rng(5); for (let a = -50; a < 50; a += 0.9) { const h = 1.5 + 2.6 * abs(sin(a * 0.21)) + r() * 1.4; fill(x, '#3a1a4e', a, 50 - h, 1, h + 20); } },
      arm(x) { fill(x, grad(x, 0, 21, '#4a2466', '#a3336f', '#ee5a4d')); },
      leg: legs('#3c2258', { side: [[0, 0.8, '#fb9440']] }), hat4: HATS('#ee5a4d', '#4a2466', '#fbf3e4', '#ee5a4d', { f: (x) => { fill(x, grad(x, 0, 28, '#4a2466', '#a3336f', '#ee5a4d', '#fb9440'), -30, 0, 60, 34); disc(x, '#ffe58a', 0, 21, 3.4); } }) },
    { // 8 Autumn Vest
      hat: 'flat', top: 'vest', sleeves: 1, c: { trim: '#6b2f1c', collar: '#f3e6cc', belt: '#4a2c18' },
      chest(x) { argyle(x, 100, 70, 10, 13, ['#b4552a', '#d99a3a', '#7a3a22', '#d99a3a'], '#f3e6cc', 2); poly(x, '#f3e6cc', -9.5, 6, 9.5, 6, 0.4, 23, -0.4, 23); },
      arm(x) { fill(x, '#f3e6cc'); for (let i = -18; i < 18; i += 3) line(x, '#dcc79f', 0.25, i, 0, i, 70); for (let j = 0; j < 72; j += 3) line(x, '#e0b98a', 0.2, -18, j, 18, j); fill(x, '#dcc79f', -18, 61.5, 36, 0.5); },
      leg: legs('#6d4a2c', { f: (x) => { for (let i = -20; i < 20; i += 0.9) line(x, '#5b3c22', 0.34, i, 0, i, 108); } }), hat4: HATS('#8a5a34', '#6d4426', '#6b3f22', '#3f2412', { f: (x) => { const r = rng(3); for (let i = 0; i < 520; i++) disc(x, r() < 0.5 ? '#a87545' : '#6d4426', r() * 60 - 30, r() * 34, 0.28); put(x, 7.5, 21, 0.5, 1, (q) => { leafy(q, '#e0662a', 3.6, 3.4, '#ffd27a'); }); } }),
      add: () => { const g = [], cs = ['#c8452a', '#e8b13c', '#c8452a', '#8d2b22']; void g; for (let k = 0; k < 3; k++) { const p = []; for (let i = 0; i <= 26; i++) { const a = i / 26 * TAU; const q = neck(a, 0.004 + 0.007 * sin(k * 2.1 + a * 2), 0); p.push([q[0], q[1] - 0.004 + k * 0.013, q[2]]); } col(cs[k], 0, 0); B.tubeP(p, 0.0150, 8, (i) => 0.86 + 0.14 * (i % 2), { d0: false, d1: false }); }
        for (const [z, l, a] of [[0.022, 0.20, 0.05], [-0.012, 0.155, -0.05]]) { for (let k = 0; k < 7; k++) { const y0 = 0.436 - k * l / 7, y1 = 0.436 - (k + 1) * l / 7, p0 = front(y0, -a, 0.013), p1 = front(y1, -a, 0.013), w = 0.018 + k * 0.0008; col(cs[k % 2 ? 1 : 0], 0, 0); B.sheet([[-1, 0, 1].map((j) => [p0[0] - abs(j) * 0.003, y0, z + j * w - k * 0.001]), [-1, 0, 1].map((j) => [p1[0] - abs(j) * 0.003, y1, z + j * w - k * 0.001])], 0.007, 1, undefined, 0.75, { from: [0, 0.3, 0] }); } const ye = 0.436 - l; for (let j = -3; j <= 3; j++) { const p = front(ye, -a, 0.011); col('#e8b13c', 0, 0); B.tubeP([[p[0], ye, z + j * 0.0055], [p[0], ye - 0.018, z + j * 0.006]], 0.0016, 4, 0.9); } }
        return [made(PART.chest, plain())]; } },
    { // 9 Summer Whites
      hat: 'none', top: 'polo', c: { collar: '#fffdf6', belt: '#c9a26a' },
      chest(x) { fill(x, '#fbf8ee'); for (let i = -50; i < 50; i += 2.5) line(x, '#e9e3d1', 0.22, i, 0, i, 65); },
      arm(x) { fill(x, '#fbf8ee'); for (let i = -18; i < 18; i += 2.57) line(x, '#e9e3d1', 0.22, i, 0, i, 40); fill(x, '#dfd6bd', -18, 19, 36, 0.4); },
      leg: legs('#f7f3e6', { f: (x) => { x.globalAlpha = 0.5; for (let i = 0; i < 108; i += 1.3) line(x, '#ebe4d0', 0.25, -20, i, 20, i + 0.6); x.globalAlpha = 1; } }), hat4: HATS('#f2e6c6', '#e6d6ac', '#fdfbf2', '#c9a26a'),
      add: () => { strawHat([[0.004, -0.010, 0.1005, 0.1015, 0.0855], [0.034, -0.011, 0.097, 0.098, 0.081], [0.062, -0.012, 0.086, 0.086, 0.066], [0.074, -0.012, 0.066, 0.068, 0.045]], '#f4e8c8', '#d8c698', '#22304d', 0.062, (a, v) => 0.012 * v * v * (abs(sin(a)) - 0.45 * max(0, cos(a)))); const h = made(PART.head, plain());
        // a sky blue sweater round the shoulders, its sleeves tied in front
        const sky = '#8fbfe0', dk = '#6fa3c8', g = []; col(sky, 0, 0); for (let j = 0; j <= 7; j++) { const v = j / 7, row = []; for (let i = 0; i <= 18; i++) { const a = PI + (i / 18 - 0.5) * 3.7, k = sat(-cos(a)), Y = mix(0.470, 0.225, v * (0.35 + 0.65 * k)), q = Y > 0.44 ? neck(a, 0.012 + (0.47 - Y) * 0.6) : front(Y, a, 0.012 + 0.005 * sin(a * 7 + v * 5)); row.push([q[0], Y, q[2]]); } g.push(row); } B.sheet(g, 0.007, (r, c) => (r === 7 ? 0.86 : 1) * (0.96 + 0.05 * sin(c * 2.2)), C(dk), 0.8, { from: [0, 0.3, 0] });
        for (const s of [-1, 1]) { const p = []; for (let i = 0; i <= 7; i++) { const a = s * mix(1.45, 0.06, i / 7), q = i < 2 ? neck(a, 0.022) : front(mix(0.452, 0.372, ease((i - 1) / 6)), a, 0.017); p.push(q); } col(sky, 0, 0); B.tubeP(p, 0.0225, 9, (k) => 0.95 + 0.05 * (k % 2), { flat: 0.72 }); const e = front(0.372, 0, 0.026); B.tubeP([[e[0], 0.372, s * 0.004], [e[0] + 0.004, 0.335, s * 0.026], [e[0] - 0.004, 0.27, s * (s > 0 ? 0.034 : 0.028)], [e[0] - 0.008, s > 0 ? 0.215 : 0.235, s * 0.033]], [0.015, 0.0205, 0.0215, 0.0225], 8, (k) => k > 2 ? 0.86 : 1, { flat: 0.7 }); } col(dk, 0, 0); const k = front(0.372, 0, 0.026); B.ball(k[0], 0.372, 0, 0.018, 0.022, 0.024, 9, 1);
        return [h, made(PART.chest, plain())]; } },
    { // 10 Links Blazer
      hat: 'none', top: 'jacket', sleeves: 1, c: { trim: '#efe6cf', collar: '#fbfaf4', crest: '#d8b45a' },
      chest(x) { fill(x, '#1f2f56'); every(100, 10, (a) => { fill(x, '#efe6cf', a - 5, 0, 1.5, 65); fill(x, '#a83340', a - 3.2, 0, 1.2, 65); fill(x, '#efe6cf', a - 1.6, 0, 0.5, 65); }); fill(x, '#efe6cf', -50, 63.2, 100, 1.2); poly(x, '#fbfaf4', -10.4, 5, 10.4, 5, 0.4, 31.5, -0.4, 31.5); },
      arm(x) { fill(x, '#1f2f56'); every(36, 9, (a) => { fill(x, '#efe6cf', a - 4.5, 0, 1.4, 72); fill(x, '#a83340', a - 2.8, 0, 1.1, 72); }); fill(x, '#efe6cf', -18, 62, 36, 4); },
      leg: legs('#f4efe0'), hat4: HATS('#1f2f56', '#1f2f56', '#fbfaf4', '#5a3a22'),
      add: () => { strawHat([[0.004, -0.010, 0.1005, 0.1015, 0.0865], [0.030, -0.010, 0.1000, 0.1010, 0.0860], [0.058, -0.010, 0.0985, 0.0995, 0.0845], [0.062, -0.010, 0.094, 0.095, 0.080]], '#ecd59a', '#cbb173', '#1f2f56', 0.050, () => 0); HAT(0.036, 0.07); col('#a83340', 1, 0.1); B.tube([[0.011, -0.010, 0.1026, 0.1036, 0.0886], [0.018, -0.010, 0.1025, 0.1035, 0.0885]], NS(28), 1, { e: 0.95 }); B.xf(null); const h = made(PART.head, plain()); bow('#a83340'); return [h, made(PART.chest, plain())]; } },
    { // 11 Tropical Set
      hat: 'bucket', top: 'polo', hide: 'leg', c: { collar: '#0f6e74', belt: '#f7e7b8' },
      chest(x) { TROPIC(x, 100, 65, 1); }, arm(x) { TROPIC(x, 36, 40, 2); }, leg(x) { fill(x, '#f6d9a2'); for (let i = 0; i < 30; i++) { const r = rng(40 + i); r(); put(x, r() * 40 - 20, r() * 66, r() * 6, 0.7, (q) => leafy(q, '#eec27c', 4, 2.4)); } fill(x, '#ef6a5a', -20, 60, 40, 1.4); },
      hat4: (x, y) => { TROPIC(x, 60, 47, 3); shoe(x, y, '#fbf3e0', '#ef6a5a'); },
      add: () => { shades('#f7f1e2', '#e2574c', 1.15); const h = made(PART.head, plain()), L = shorts('#fbf3e0');
        // a garland of flowers
        const N = 26, fl = ['#ff7fa0', '#fffaf0', '#ffffff', '#ffe08a']; for (let i = 0; i < N; i++) { const a = i / N * TAU, c = cos(a), dr = sst(-0.1, 1, c); const Y = 0.458 - 0.155 * dr * dr, q = Y > 0.425 ? neck(a, 0.024) : front(Y, a * (0.72 - 0.12 * dr), 0.017); q[1] = Y; const out = Math.atan2(q[2], q[0]); B.xf(mul(at(q[0], q[1], q[2]), rY(-out), rX(i * 1.7))); col(fl[i % 4], 4, 0); for (let k = 0; k < 5; k++) { const b = k * TAU / 5; B.ball(0.004, cos(b) * 0.0145, sin(b) * 0.0145, 0.0065, 0.0128, 0.0128, 7, 1, { m: 4 }); } col('#ffd23c', 5, 0.2); B.ball(0.0115, 0, 0, 0.0055, 0.0062, 0.0062, 6, 1, { m: 3 }); } B.xf(null);
        return [h, ...L, made(PART.chest, plain())]; } },
    { // 12 Clubhouse Set
      hat: 'flat', top: 'vest', sleeves: 'u', hide: 'shin', c: { trim: '#3a2317', collar: '#fbfaf4', belt: '#2a1c14' },
      chest(x, y) { TWEED(x, 100, 65, '#6a5136', '#7d6345', '#54402a'); poly(x, '#fbfaf4', -9.5, 6, 9.5, 6, 0.4, 23, -0.4, 23); for (let i = 0; i < 5; i++) { disc(x, '#d8b45a', 0, 27 + i * 6, 0.75, 0.75); disc(y, SHINE(0.9), 0, 27 + i * 6, 0.75, 0.75); } for (const s of [-1, 1]) { line(x, '#3a2317', 0.4, s * 8, 46, s * 16, 45.2); line(x, '#3a2317', 0.4, s * 8.6, 31, s * 14, 30.4); } fill(x, '#7c2b34', 38, 14, 24, 51); fill(x, '#7c2b34', -62, 14, 24, 51); },
      arm(x) { fill(x, '#fbfaf4'); for (let i = -18; i < 18; i += 1.8) line(x, '#cfd9e6', 0.28, i, 0, i, 40); fill(x, '#7c2b34', -18, 14.5, 36, 1.7); fill(x, '#e9e4d6', -18, 27, 36, 3.2); },
      leg(x) { TWEED(x, 40, 72, '#6a5136', '#7d6345', '#54402a', 4); argyle(x, 40, 110, 10, 11, ['#7c2b34', '#d9b98a'], '#fbf3e0', 76); fill(x, '#7c2b34', -20, 70, 40, 7); },
      hat4: (x, y) => { TWEED(x, 60, 47, '#6a5136', '#7d6345', '#54402a', 2); shoe(x, y, '#4a2a17', '#e9dfc4', { shine: 0.55 }); },
      add: () => { const L = plusFours(); bow('#7c2b34', 0.416);
        const p = []; for (let i = 0; i <= 14; i++) { const t = i / 14, a = mix(0.02, 0.66, t); p.push(front(0.205 - 0.042 * sin(PI * t) * (1 - 0.25 * t) + 0.012 * t, a, 0.0045)); } col('#e0b84e', 5, 1.85); B.tubeP(p, 0.0019, 5, (k) => 0.75 + 0.3 * (k % 2)); const w = front(0.212, 0.70, 0.006); B.ball(w[0], w[1], w[2], 0.004, 0.011, 0.010, 10, 1);
        const m = made(PART.chest, plain()); col('#4a3524', 4, 0.1); for (const s of [-1, 1]) B.tubeP([[B.HX(-0.056, 0.002) + 0.003, -0.0565, s * 0.0015], [B.HX(-0.058, 0.012) + 0.0035, -0.0595, s * 0.011], [B.HX(-0.060, 0.022) + 0.0025, -0.0600, s * 0.022], [B.HX(-0.056, 0.030) + 0.001, -0.0535, s * 0.031]], [0.0042, 0.0050, 0.0034, 0.0014], 6, 0.95);
        return [...L, m, made(PART.head, plain())]; } },
    { // 13 Neon Pro Set
      hat: 'cap', top: 'qzip', sleeves: 1, fx: 1, glow: 1.25, c: { trim: '#20252f', collar: '#20252f', belt: '#0d0f14', steelHex: '#30e8ff' },
      chest(x, y) { fill(x, '#20252f'); fill(y, SHINE(0.28)); HEX(x, 100, 65, '#2b3240'); const L = (c, w, ...p) => { line(x, c, w, ...p); line(y, GLOW, w, ...p); }; for (const s of [-1, 1]) { L('#2fe3ff', 0.8, s * 5, 60, s * 5, 40, s * 12, 31, s * 12, 22, s * 22, 12, s * 38, 12, s * 45, 20, s * 45, 34, s * 38, 42, s * 38, 60); L('#ff3da0', 0.55, s * 8, 60, s * 8, 42, s * 15.5, 33, s * 15.5, 24, s * 23, 16.5, s * 36, 16.5, s * 41.5, 22, s * 41.5, 33, s * 34.5, 40.5, s * 34.5, 60); } for (const a of [50, -50]) { put(x, a, 27, 0, 1, (q) => { poly(q, '#ff3da0', 0, -6, 5.2, 3, -5.2, 3); poly(q, '#20252f', 0, -3.4, 3.1, 1.8, -3.1, 1.8); }); put(y, a, 27, 0, 1, (q) => { poly(q, GLOW, 0, -6, 5.2, 3, -5.2, 3); poly(q, SHINE(0.3), 0, -3.4, 3.1, 1.8, -3.1, 1.8); }); } },
      arm(x, y) { fill(x, '#20252f'); fill(y, SHINE(0.28)); HEX(x, 36, 72, '#2b3240'); for (const [c, w, a] of [['#2fe3ff', 0.8, 0], ['#ff3da0', 0.55, 2.6], ['#ff3da0', 0.55, -2.6]]) { const p = [a, 2, a, 72]; line(x, c, w, ...p); line(y, GLOW, w, ...p); } for (const b of [26, 61.5]) { fill(x, '#2fe3ff', -18, b, 36, 0.9); fill(y, GLOW, -18, b, 36, 0.9); } },
      leg(x, y) { fill(x, '#20252f'); fill(y, SHINE(0.2)); for (const [c, w, a] of [['#2fe3ff', 0.8, -10], ['#ff3da0', 0.55, -7.6]]) { const p = [a, 14, a, 66, a + 3, 72, a + 3, 82, a, 88, a, 106]; line(x, c, w, ...p); line(y, GLOW, w, ...p); } },
      hat4: (x, y) => { cap(x, y, '#20252f', '#20252f', { shine: 0.3 }); for (let i = -1; i < 2; i += 2) { const p = [i * 4, 28, i * 6, 16, i * 14, 6]; line(x, '#ff3da0', 0.7, ...p); line(y, GLOW, 0.7, ...p); } const t = [-3, 23, 0, 17, 3, 23, -3, 23]; line(x, '#2fe3ff', 0.7, ...t); line(y, GLOW, 0.7, ...t); fill(x, '#2fe3ff', -30, 43.6, 60, 1.6); fill(y, GLOW, -30, 43.6, 60, 1.6); shoe(x, y, '#20252f', '#20252f', { f: () => { for (const q of [x, y]) { q.fillStyle = q === x ? '#2fe3ff' : GLOW; q.fillRect(-28, 56.4, 28, 1.5); q.fillRect(4, 51, 22, 0.8); q.fillRect(4, 54, 22, 0.8); } } }); } },
    { // 14 Twilight Set
      hat: 'cap', top: 'wind', sleeves: 1, fx: 2, glow: 1.1, c: { trim: '#3a2f78', collar: '#3a2f78', belt: '#1a1840', steelHex: '#d9d4ff' },
      chest(x, y) { NIGHT(x, y, 100, 65, 4, grad(x, 4, 60, '#141a44', '#2b2566', '#5b3a86', '#b0608c')); for (const a of [50, -50]) { disc(x, '#fff2c4', a, 27, 7.4); disc(y, GLOW, a, 27, 7.4); disc(x, '#2b2566', a + 3.4, 25.4, 6.4); disc(y, '#000', a + 3.4, 25.4, 6.4); } const q = [[-16, 20], [-12, 26], [-15, 33], [-8, 37], [-4.6, 30], [-10, 45]]; for (const [i, j] of [[0, 1], [1, 2], [2, 3], [3, 4], [3, 5]]) { line(x, '#cfd0ff', 0.18, ...q[i], ...q[j]); line(y, '#b0b0b0', 0.18, ...q[i], ...q[j]); } for (const [a, b] of q) { put(x, a, b, 0, 1, (k) => star5(k, '#ffffff', 1.0, 0.3, 4)); put(y, a, b, 0, 1, (k) => star5(k, GLOW, 1.0, 0.3, 4)); } const r = rng(11); for (let a = -50; a < 50; a += 2.4) { const h = 2 + r() * 4.5; poly(x, '#17143a', a - 1.6, 62, a, 56 - h, a + 1.6, 62); } fill(x, '#17143a', -50, 58, 100, 8); },
      arm(x, y) { NIGHT(x, y, 36, 72, 6, grad(x, 0, 66, '#141a44', '#2b2566', '#5b3a86')); },
      leg(x, y) { fill(x, grad(x, 20, 108, '#141a44', '#1b1d4e', '#3a2f78')); STARS(x, y, 40, 108, 40, 9); },
      hat4: (x, y) => { cap(x, y, '#1b1d4e', '#3a2f78'); STARS(x, y, 60, 33, 26, 13); disc(x, '#fff2c4', 0, 19.5, 3.6); disc(y, GLOW, 0, 19.5, 3.6); disc(x, '#1b1d4e', 1.8, 18.7, 3.1); disc(y, '#000', 1.8, 18.7, 3.1); shoe(x, y, '#d9d4ff', '#3a2f78', { shine: 0.6 }); },
      add: () => { // a long scarf of evening cloud, one end over the shoulder
        for (let k = 0; k < 2; k++) { const p = []; for (let i = 0; i <= 26; i++) { const a = i / 26 * TAU, q = neck(a, 0.005 + 0.006 * sin(a * 3 + k * 2)); p.push([q[0], q[1] + 0.012 + k * 0.019, q[2]]); } col(k ? '#c989b8' : '#8d6bb8', 0, 0); B.tubeP(p, 0.0155, 8, 1, { d0: false, d1: false }); }
        const g = [], n = 16; for (let j = 0; j <= n; j++) { const v = j / n, y = 0.452 - 0.47 * v, a = PI - 0.42 - 0.10 * sin(v * 5), q = y > 0.40 ? neck(a, 0.020) : front(max(-0.06, y), a, 0.012 + 0.030 * v * v + 0.010 * sin(v * 9) * v); g.push([-1, -0.5, 0, 0.5, 1].map((s) => [q[0] - 0.004 * cos(s * 3), y, q[2] + s * (0.034 + 0.010 * v)])); }
        col('#a77abf', 0, 0); B.sheet(g, 0.005, (r, c) => (r > n - 3 ? 1.2 : 0.9 + 0.2 * r / n) * (c % 2 ? 0.95 : 1), C('#6a4f96'), 0.85, { from: [0.2, 0.2, 0] }); return [made(PART.chest, plain())]; } },
    { // 15 Golden Champion Set
      hat: 'none', top: 'jacket', sleeves: 1, fx: 3, glow: 1, c: { trim: '#8a5a12', collar: '#fffdf4', crest: '#c22f3a', belt: '#efe3c6' },
      chest(x, y) { BROCADE(x, y, 100, 65); fill(x, '#fff3c4', -50, 62.6, 100, 2); poly(x, '#fffdf4', -10.4, 5, 10.4, 5, 0.4, 31.5, -0.4, 31.5); poly(y, '#000', -10.4, 5, 10.4, 5, 0.4, 31.5, -0.4, 31.5); },
      arm(x, y) { BROCADE(x, y, 36, 72); fill(x, '#fffdf4', -18, 62, 36, 4); fill(y, '#000', -18, 62, 36, 4); },
      leg(x, y) { fill(x, '#fffaf0'); fill(x, '#e7b43c', -11.4, 10, 2.8, 98); fill(y, SHINE(0.8), -11.4, 10, 2.8, 98); },
      hat4: (x, y) => { cap(x, y, '#e7b43c', '#e7b43c'); shoe(x, y, '#e7b43c', '#fffaf0', { shine: 0.9 }); },
      add: () => { // a laurel wreath
        B.xf(mul(at(-0.004, 0.052, 0), rZ(0.16))); col('#d9a42e', 5, 1.8); const ring = []; for (let i = 0; i <= 30; i++) { const a = 0.24 + i / 30 * (TAU - 0.48); ring.push([-0.008 + 0.1035 * cos(a), 0, 0.0895 * sin(a)]); } B.tubeP(ring, 0.0027, 5, 1); for (let i = 0; i < 13; i++) for (const s of [-1, 1]) { const a = s * (0.24 + i / 13 * (PI - 0.35)), p = [-0.008 + 0.106 * cos(a), 0, 0.092 * sin(a)]; for (const u of [-1, 1]) { B.xf(mul(at(-0.004, 0.052, 0), rZ(0.16), at(...p), rY(-a - s * PI / 2), rZ(0.35 * u + 0.12), rY(0.25))); col(i % 2 ? '#f2c652' : '#d9a42e', 5, 1.82); B.ball(0.018, u * 0.007, 0, 0.021, 0.0085, 0.0028, 7, (k) => 0.85 + 0.2 * abs(cos(k)), { m: 5, e: 1 }); } } B.xf(null); const h = made(PART.head, SUIT.mat);
        // a medal on a red ribbon
        col('#c22f3a', 1, 0.15); for (const s of [-1, 1]) { const g = []; for (let i = 0; i <= 8; i++) { const v = i / 8, a = s * mix(1.15, 0.03, v ** 0.8), y = mix(0.448, 0.222, v ** 1.2), q = v < 0.12 ? neck(a, 0.018) : B.sfJ(y, a, 0.0085), b = B.sfJ(y, a + s * 0.10, 0.0085); g.push([[q[0], y, q[2]], [v < 0.12 ? q[0] - 0.006 : b[0], y + 0.004, v < 0.12 ? q[2] + s * 0.013 : b[2]]]); } B.sheet(g, 0.002, 1, undefined, 0.8, { from: [0, 0.3, 0] }); }
        const m = B.sfJ(0.196, 0, 0.012); col('#f2c652', 5, 1.88); B.xf(mul(at(m[0], m[1], 0), rZ(-PI / 2))); B.tube([[-0.0035, 0, 0.026, 0.026, 0.026], [-0.0025, 0, 0.0285, 0.0285, 0.0285], [0.0025, 0, 0.0285, 0.0285, 0.0285], [0.004, 0, 0.0255, 0.0255, 0.0255], [0.0028, 0, 0.0235, 0.0235, 0.0235]], NS(24), 1, { cap0: 1, cap1: 0.92 }); B.xf(null); col('#fff0b8', 5, 1.9); B.xf(mul(at(m[0] + 0.0045, m[1], 0), rY(PI / 2))); for (let k = 0; k < 5; k++) { const a = k * TAU / 5 + PI / 2; B.tubeP([[0, 0, 0], [cos(a) * 0.015, sin(a) * 0.015, 0]], [0.0042, 0.001], 5, 1); } B.xf(null);
        // braid on the shoulders
        for (const s of [-1, 1]) { const q = [0.012, 0.452, s * 0.150]; col('#d9a42e', 5, 1.75); B.ball(q[0] - 0.012, q[1] - 0.010, q[2], 0.044, 0.010, 0.040, NS(14), (a) => 0.85 + 0.2 * abs(sin(a * 12))); for (let i = 0; i < 13; i++) { const a = s * (0.25 + i / 12 * (PI - 0.5)), x = -0.0 + 0.043 * cos(a), z = q[2] + 0.039 * sin(a); B.tubeP([[x, 0.442, z], [x * 1.12, 0.415, q[2] + 0.046 * sin(a)]], 0.0028, 5, 0.95); } }
        return [h, made(PART.chest, plain())]; } }
  ];
  const STARS = (x, y, w, h, n, s) => { const r = rng(s * 977 + 5); for (let i = 0; i < n; i++) { const a = r() * w - w / 2, b = r() * h, q = 0.22 + r() * r() * 0.75; for (const k of [x, y]) put(k, a, b, 0, 1, (c) => (q > 0.6 ? star5(c, k === x ? '#fff6dc' : GLOW, q * 1.5, 0.28, 4) : disc(c, k === x ? '#eef0ff' : GLOW, 0, 0, q))); } };
  const NIGHT = (x, y, w, h, s, g) => { fill(x, g, -w / 2, 0, w, h); fill(y, SHINE(0.25)); x.globalAlpha = 0.16; const r = rng(s * 31 + 7); for (let i = 0; i < 16; i++) disc(x, i % 2 ? '#c98bd6' : '#8d8dff', r() * w - w / 2, r() * h, 4 + r() * 9, 1.5 + r() * 2.5); x.globalAlpha = 1; STARS(x, y, w, h * 0.85, Math.round(w * h / 60), s); };
  const HEX = (x, w, h, c) => { x.strokeStyle = c; x.lineWidth = 0.28; const s = 1.9; for (let j = 0; j * s * 1.5 < h + 3; j++) for (let i = -Math.ceil(w / s / 3.46) - 1; i * s * 1.732 < w / 2 + 3; i++) { const a = (i + (j % 2) / 2) * s * 1.732, b = j * s * 1.5; x.beginPath(); for (let k = 0; k < 7; k++) { const t = k * PI / 3 + PI / 6; x.lineTo(a + cos(t) * s, b + sin(t) * s); } x.stroke(); } };
  const TWEED = (x, w, h, a, b, c, s = 1) => { fill(x, a, -w / 2, 0, w, h); const q = 1.6; for (let j = 0; j * q < h; j++) for (let i = -Math.ceil(w / 2 / q); i * q < w / 2; i++) line(x, (i + (floor(j) % 2)) % 2 ? b : c, 0.42, i * q, j * q + ((i % 2) ? 1.6 : 0), (i + 1) * q, j * q + ((i % 2) ? 0 : 1.6)); const r = rng(s * 71 + 3); for (let i = 0; i < w * h / 9; i++) disc(x, ['#a6803f', '#8d3f35', '#e2d3b0'][i % 3], r() * w - w / 2, r() * h, 0.16); };
  const TROPIC = (x, w, h, s) => { fill(x, '#12818a', -w / 2, 0, w, h); const r = rng(s * 131 + 9), n = Math.round(w * h / 95); const ring = (f, a, b) => { for (const o of [-w, 0, w]) if (abs(a + o) < w / 2 + 9) { x.save(); x.translate(a + o, b); f(); x.restore(); } };
    for (let i = 0; i < n * 2; i++) { const a = r() * w - w / 2, b = r() * h, t = r() * 6.3, c = ['#0d5f5c', '#1f9d79', '#2fb58a', '#0f6e74'][i % 4], l = 4 + r() * 3; ring(() => { x.rotate(t); if (i % 3) leafy(x, c, l, 2.4, '#0b4f50'); else for (let k = -4; k <= 4; k++) put(x, 0, 0, k * 0.27, 1, (q) => { q.translate(0, -l * 0.8); leafy(q, c, l * 0.62, 0.7); }); }, a, b); }
    for (let i = 0; i < n; i++) { const a = -w / 2 + ((i * 0.618034) % 1) * w, b = (i + 0.5) / n * h, t = r() * 6.3, c = [['#ff6f61', '#ffd0a8'], ['#ffd35c', '#fff4cf'], ['#ff8fb4', '#ffe0ea']][i % 3]; ring(() => { x.rotate(t); for (let k = 0; k < 5; k++) put(x, 0, 0, k * TAU / 5, 1, (q) => { disc(q, c[0], 0, -2.3, 1.75, 2.2); disc(q, c[1], 0, -1.3, 0.65, 1.1); }); disc(x, '#9b1f3c', 0, 0, 0.75); line(x, '#fff1a8', 0.32, 0, 0, 1.4, -2.1); disc(x, '#ffd84a', 1.4, -2.1, 0.42); }, a, b); } };
  const BROCADE = (x, y, w, h) => { fill(x, '#d99f2b', -w / 2, 0, w, h); fill(y, SHINE(0.62)); const n = Math.round(w / 12.5), s = w / n; for (let j = 0; j * 9 < h + 9; j++) for (let i = 0; i < n + 1; i++) { const a = -w / 2 + (i + (j % 2) / 2) * s, b = j * 9 + 3; for (const k of [x, y]) { const lt = k === x ? '#ffe9a0' : GLOW, dk = k === x ? '#a86f14' : SHINE(0.4); put(k, a, b, 0, s / 12.5, (q) => { for (const e of [-1, 1]) { q.strokeStyle = dk; q.lineWidth = 0.42; q.beginPath(); q.moveTo(0, 6); q.bezierCurveTo(e * 5, 4, e * 5.4, -1, e * 1.6, -2.6); q.bezierCurveTo(e * -0.4, -3.4, e * 0.4, -0.6, e * 2.2, -0.9); q.stroke(); put(q, e * 3.9, 2.6, e * 0.9, 0.55, (v) => leafy(v, dk, 2.4, 1.3)); } put(q, 0, -1.4, 0, 0.62, (v) => { for (let z = -2; z <= 2; z++) put(v, 0, 2, z * 0.42, 1, (g) => { g.translate(0, -2.6); leafy(g, lt, 2.4, 1.0); }); }); disc(q, lt, 0, 3.4, 0.62); }); } } };

  // ---------------------------------------------------------------- putting an outfit on
  // Called by the game whenever it dresses the golfer (dressGolfer in index.html). False: the game puts its own clothes on.
  let bits = [], on = 0;
  const FIXED = [COLLAR, WHITE, STEEL, BELT, JTRIM, CREST, SOCK, SADDLE], keep = new Map();
  function strip() { for (const m of bits) unmade(m); bits = []; for (const [r, c] of keep) B.PAL[r].copy(c); keep.clear(); on = 0; GAME.golfer.userData.suit = null; }
  function outfit(no) {
    const L = OUT[no]; if (on === no) return !!L; if (on) strip();
    if (!L) { if (SUIT) painted(false); for (const k of ['thighL', 'thighR', 'shinL', 'shinR']) PART[k].visible = true; return false; }
    if (!SUIT) SUIT = cloth(4, TOUCH ? 256 : 512); on = no;
    for (const r of FIXED) keep.set(r, B.PAL[r].clone());
    const P = (r, h) => { if (h) B.PAL[r].copy(lin(h)); }, c = L.c;
    GAME.golferOutfit(0xffffff, 0xffffff, 0xffffff); GAME.golferWear(L.hat, L.top, 0xffffff);      // (white, so the pictures show as painted)
    P(COLLAR, c.collar); P(BELT, c.belt); P(JTRIM, c.trim); P(CREST, c.crest); P(STEEL, c.steelHex); B.PAL[BRIM].set(0xffffff);
    B.hairTop.visible = L.hat === 'visor' || no === 15; PART.sleeveUL.visible = PART.sleeveUR.visible = !!L.sleeves || L.top === 'qzip' || L.top === 'wind' || L.top === 'jacket'; PART.sleeveFL.visible = PART.sleeveFR.visible = PART.sleeveUL.visible && L.sleeves !== 'u';
    const lg = L.hide || ''; for (const k of ['shinL', 'shinR']) PART[k].visible = !lg; for (const k of ['thighL', 'thighR']) PART[k].visible = lg !== 'leg';
    SUIT.uFx.value = L.fx || 0; SUIT.uGlow.value = L.glow || 1; SUIT.set([L.chest, L.arm, L.leg, L.hat4], W4, H4);
    painted(true); if (L.add) bits = L.add();
    // the same pictures on the photo-real golfer (person.js): long sleeves 2, to the elbow 1; bare legs from the thigh 1, the knee 2
    GAME.golfer.userData.suit = { tex: SUIT.tex, fx: SUIT.uFx, glow: SUIT.uGlow, time: uT, no, arms: PART.sleeveFL.visible ? 2 : PART.sleeveUL.visible ? 1 : 0, bare: L.hide === 'leg' ? 1 : L.hide ? 2 : 0 };
    if (PART.sleeveFL.visible) for (const s of [-1, 1]) { B.use(JKT, L.cloth || 0, 0.04); B.ball(0, 0, 0, 0.0505, 0.0505, 0.0505, NS(16)); bits.push(made(s < 0 ? PART.foreL : PART.foreR, SUIT.mat, (x, y, z) => [round(x, z), 0.5 + (0.06 - y) / 0.72, 1])); }      // (cloth over a bent elbow)
    B.paint(); return true;
  }

  // under a long top the belt sits a touch further in, so it never pokes through the hem
  GAME.golfer.userData.after = (kind, a) => { if (on && OUT[on].top !== 'polo') PART.pelvis.matrix.scale(NARROW); if (LK.pose) LK.pose(kind, a); };
  const NARROW = new T3.Vector3(0.945, 1, 0.955);

  // ================================================================ BALLS
  // A ball's skin is a painted picture (36 round, 18 from top to bottom: tens of degrees), its dimples are the game's own, and what
  // makes it shine is `m`: [pearl sheen, metal, glow, ice]. aura is the light round it (none: just a ball). It never changes size.
  const spot = (x, c, a, b, r) => { const k = 1 / max(0.18, cos((b - 9) * PI / 18)); for (const o of [-36, 0, 36]) disc(x, c, a + o, b, r * k, r); };
  const both = (x, y, c, f) => { f(x, c); f(y, GLOW); };
  const arcs = (x, c, w, ...p) => { x.strokeStyle = c; x.lineWidth = w; for (const o of [-36, 0, 36]) { x.beginPath(); for (let i = 0; i < p.length; i += 2) if (i) x.lineTo(p[i] + o, p[i + 1]); else x.moveTo(p[i] + o, p[i + 1]); x.stroke(); } };
  const mark = (x, a, b, r, s, f) => { for (const k of [0, 1]) put(x, a - k * 18, b, r, s, f); };      // (a mark on both sides)
  const vein = (r, n, step) => { const p = []; let a = r() * 36 - 18, b = 2 + r() * 14, t = r() * 6.3; for (let i = 0; i < n; i++) { p.push(a, b); t += (r() - 0.5) * 1.5; a += cos(t) * step; b = clamp(b + sin(t) * step * 0.8, 0.5, 17.5); } return p; };
  const BALL = [null,
    { m: [1, 0, 0, 0], p(x, y) { fill(x, '#fbf7f2'); fill(y, SHINE(0.75)); x.globalAlpha = 0.5; const r = rng(3); for (let i = 0; i < 26; i++) spot(x, ['#ffe3ea', '#e2f0ff', '#fff2d8', '#e6fbf0'][i % 4], r() * 36 - 18, r() * 18, 1 + r() * 2.4); x.globalAlpha = 1; mark(x, 0, 9, 0, 1, (q) => { q.strokeStyle = '#c9a8c0'; q.lineWidth = 0.22; for (let i = 0; i < 5; i++) { q.beginPath(); q.arc(0, 1.1, 0.7 + i * 0.5, PI * 1.12, PI * 1.88); q.stroke(); } disc(q, '#ffffff', 0, 0.9, 0.62); }); } },
    { m: [0, 0, 0, 0], p(x, y) { fill(x, '#ffd21c'); fill(y, SHINE(0.45)); fill(x, '#ffc400', -18, 12.5, 36, 6); mark(x, 0, 8.4, 0, 1, (q) => { for (let i = 0; i < 12; i++) put(q, 0, 0, i * TAU / 12, 1, (k) => poly(k, '#f28a00', -0.42, -1.95, 0.42, -1.95, 0, i % 2 ? -3.0 : -3.7)); disc(q, '#f28a00', 0, 0, 1.6); disc(q, '#ffe98a', 0, 0, 1.18); }); } },
    { m: [0, 0, 0, 0], p(x, y) { for (let i = -18; i < 18; i += 3) fill(x, floor((i + 18) / 3) % 2 ? '#57b83e' : '#3f9c33', i, 0, 3.02, 18); fill(y, SHINE(0.4)); fill(x, '#fff8e4', -18, 14.2, 36, 0.5); mark(x, 0, 8.6, 0, 1.25, (q) => { disc(q, '#2b7424', 0, 2.2, 2.3, 0.75); flagpin(q, '#ffffff', '#ff4a3d', 0, 0, 1); }); } },
    { m: [0, 0, 0, 0], p(x, y) { fill(x, grad(x, 0, 18, '#2f86d6', '#6db9f0', '#cdeafc')); fill(y, SHINE(0.45)); const r = rng(12); for (let i = 0; i < 9; i++) { const a = -17 + i * 4, b = 5 + r() * 8, s = 0.7 + r() * 0.6; for (const o of [-36, 0, 36]) { x.fillStyle = '#ffffff'; for (const [u, v, q] of [[-1.5, 0, 0.75], [-0.6, -0.55, 0.95], [0.6, -0.3, 0.85], [1.5, 0.05, 0.6]]) { x.beginPath(); x.arc(a + o + u * s, b + v * s, q * s, 0, TAU); x.fill(); } x.fillRect(a + o - 1.6 * s, b, 3.2 * s, 0.62 * s); } } } },
    { m: [0.35, 0, 0, 0], p(x, y) { fill(x, '#ff8577'); fill(y, SHINE(0.55)); for (let j = 0; j < 4; j++) { x.strokeStyle = j % 2 ? '#ffd9cc' : '#ffb3a4'; x.lineWidth = 0.5; x.beginPath(); for (let i = -18.5; i <= 18.5; i += 0.25) x.lineTo(i, 11.6 + j * 1.15 + 0.4 * sin(i * TAU / 4 + j)); x.stroke(); } mark(x, 0, 7.2, 0, 1, (q) => { x.fillStyle = '#fff1e8'; q.beginPath(); q.moveTo(0, 2.4); for (let i = 0; i <= 8; i++) { const a = PI + 0.25 + i / 8 * (PI - 0.5); q.quadraticCurveTo(cos(a - 0.17) * 3.3, 2.2 + sin(a - 0.17) * 3.9, cos(a) * 2.9, 2.2 + sin(a) * 3.4); } q.closePath(); q.fill(); for (let i = -3; i <= 3; i++) line(q, '#ff8577', 0.17, i * 0.12, 2.0, sin(i * 0.38) * 2.55, 2.2 - cos(i * 0.38) * 2.9); }); } },
    { m: [0, 0, 0, 0], p(x, y) { fill(x, '#ff6a13'); fill(y, SHINE(0.35)); fill(x, '#1d1a18', -18, 7.3, 36, 3.4); for (const k of [-9, 9]) fill(x, '#1d1a18', k - 0.6, 0, 1.2, 18); for (const a of [0, 18, -18]) word(x, '#ffffff', 'RANGE', a, 9.1, 2.6, 900); const r = rng(8); for (let i = 0; i < 26; i++) { const a = r() * 36 - 18, b = r() * 18; arcs(x, 'rgba(70,30,10,.4)', 0.09, a, b, a + r() * 1.6 - 0.8, b + r() * 0.8); } } },
    { m: [0, 0, 0, 0], p(x, y) { fill(x, '#fffaf0', -18, 0, 36, 9); fill(x, '#d8263a', -18, 9, 36, 9); fill(x, '#16295a', -18, 8.35, 36, 1.3); fill(y, SHINE(0.5)); mark(x, 0, 9, 0, 1, (q) => { disc(q, '#fffaf0', 0, 0, 1.9); disc(q, '#16295a', 0, 0, 1.5); star5(q, '#fffaf0', 1.15); }); } },
    { m: [0, 0, 0, 0], p(x, y) { fill(x, '#fffdf5'); fill(y, SHINE(0.5)); const cs = ['#ff4d5e', '#23a6d9', '#ffc21a', '#3fb56b', '#a463d6', '#ff8a2b'], n = 34; for (let i = 0; i < n; i++) { const b = Math.acos(1 - 2 * (i + 0.5) / n) / PI * 18, a = ((i * 0.618034) % 1) * 36 - 18; spot(x, cs[i % 6], a, b, 1.02); } } },
    { m: [0, 0, 0.35, 0], p(x, y) { fill(x, grad(x, 0, 18, '#0d1440', '#17235f', '#0d1440')); fill(y, SHINE(0.6)); mark(x, 0, 8.4, 0.3, 1, (q) => { disc(q, '#ffdf8a', 0, 0, 2.6); disc(q, '#152056', 1.15, -0.4, 2.25); }); const r = rng(21); for (let i = 0; i < 46; i++) { const a = r() * 36 - 18, b = 1 + r() * 16, q = 0.18 + r() * r() * 0.6; if (hyp(((a + 45) % 18) - 9, b - 8.4) < 3.2) continue; const k = 1 / max(0.3, cos((b - 9) * PI / 18)); for (const c of [x, y]) { c.save(); c.translate(a, b); c.scale(k, 1); q > 0.42 ? star5(c, c === x ? '#ffe9b0' : GLOW, q * 1.7, 0.3, 4) : disc(c, c === x ? '#dfe6ff' : GLOW, 0, 0, q); c.restore(); } } } },
    { m: [0, 1, 0, 0], bump: 1.35, p(x, y) { fill(x, '#e2a62c'); fill(y, SHINE(0.95)); const h = 0.6 / 0.866; for (let j = 0; j * 1.039 < 18.5; j++) for (let i = 0; i < 31; i++) disc(x, '#c98a18', (i + (j & 1) * 0.5) * 1.2 - 18, j * 1.039, 0.36); void h; fill(x, '#f4c64f', -18, 8.5, 36, 1); mark(x, 0, 9, 0, 1, (q) => { disc(q, '#f4c64f', 0, 0, 2.3); disc(q, '#a86a0c', 0, 0, 2.0); disc(q, '#f4c64f', 0, 0, 1.75); poly(q, '#8d5606', -1.1, 0.65, -1.25, -0.7, -0.55, -0.1, 0, -1.0, 0.55, -0.1, 1.25, -0.7, 1.1, 0.65); }); } },
    { m: [0, 0, 0.2, 1], aura: 'frost', p(x, y) { fill(x, grad(x, 0, 18, '#a9d9f2', '#4fa3d6', '#8fcdec')); fill(y, SHINE(0.6)); const r = rng(33); const crystal = (q, l, n, c) => { for (let i = 0; i < 6; i++) put(q, 0, 0, i * PI / 3, 1, (k) => { line(k, c, l * 0.07, 0, 0, 0, -l); for (let j = 1; j <= n; j++) { const yy = -l * (0.25 + 0.6 * j / n), d = l * 0.34 * (1 - 0.6 * j / n); line(k, c, l * 0.055, 0, yy, d, yy - d); line(k, c, l * 0.055, 0, yy, -d, yy - d); } }); }; for (const a of [0, 18, -18]) put(x, a, 9, 0.2, 1, (q) => crystal(q, 3.9, 3, '#ffffff')); for (let i = 0; i < 16; i++) { const a = r() * 36 - 18, b = 2 + r() * 14; if (abs(((a + 45) % 18) - 9) < 4 && abs(b - 9) < 4) continue; x.save(); x.translate(a, b); x.scale(1 / max(0.35, cos((b - 9) * PI / 18)), 1); x.rotate(r()); crystal(x, 0.8 + r() * 1.0, 2, 'rgba(255,255,255,.9)'); x.restore(); } for (let i = 0; i < 7; i++) arcs(x, 'rgba(70,150,200,.35)', 0.12, ...vein(r, 7, 1.3)); } },
    { m: [0, 0, 1, 0], aura: 'halo', c: 0xb6ff1a, p(x, y) { fill(x, '#b4ff1f'); fill(y, '#a6a6a6'); for (const b of [3.2, 14.8]) { fill(x, '#10180a', -18, b - 0.45, 36, 0.9); fill(y, SHINE(0.4), -18, b - 0.45, 36, 0.9); } mark(x, 0, 9, 0, 1, (q) => poly(q, '#10180a', 0.6, -3.4, -2.0, 0.5, -0.2, 0.5, -0.7, 3.4, 2.0, -0.6, 0.2, -0.6)); mark(y, 0, 9, 0, 1, (q) => poly(q, SHINE(0.4), 0.6, -3.4, -2.0, 0.5, -0.2, 0.5, -0.7, 3.4, 2.0, -0.6, 0.2, -0.6)); } },
    { m: [0.3, 0, 1, 0], aura: 'pulse', c: 0x8d7bff, pulse: 1, p(x, y) { fill(x, '#241a4a'); fill(y, SHINE(0.95)); const r = rng(51); x.globalAlpha = 0.35; for (let i = 0; i < 26; i++) { const p = vein(r, 9, 2.2); arcs(x, ['#6f4fd0', '#2f8fb0', '#b35fd0', '#eae0ff'][i % 4], 0.6 + r() * 1.6, ...p); } x.globalAlpha = 1; for (let i = 0; i < 13; i++) { const p = vein(r, 12, 1.5), c = ['#7ff5ff', '#c79bff', '#ff9be0'][i % 3]; arcs(x, c, i % 3 ? 0.22 : 0.42, ...p); arcs(y, GLOW, i % 3 ? 0.22 : 0.42, ...p); } } },
    { m: [0, 0, 0, 2], aura: 'glint', facets: 1, p(x, y) { fill(x, '#f3f6ff'); fill(y, SHINE(1)); } },
    { m: [0, 0, 1, 0], aura: 'meteor', c: 0xff7a1e, rock: 1, p(x, y) { fill(x, '#3a2c28'); fill(y, SHINE(0.1)); const r = rng(77); for (let i = 0; i < 120; i++) spot(x, ['#4b3a34', '#2b201d', '#57443b'][i % 3], r() * 36 - 18, r() * 18, 0.25 + r() * 0.8); for (let i = 0; i < 8; i++) { const a = r() * 36 - 18, b = 3 + r() * 12, q = 0.9 + r() * 1.1; spot(x, '#1b1412', a, b, q); spot(x, '#6a5247', a + 0.12, b + 0.2, q * 0.86); spot(x, '#2a1f1b', a, b, q * 0.8); } for (let i = 0; i < 17; i++) { const p = vein(r, 8, 1.25); arcs(x, '#a81d06', 0.62, ...p); arcs(x, '#ff6a12', 0.36, ...p); arcs(x, '#ffd35a', 0.14, ...p); arcs(y, '#c4c4c4', 0.5, ...p); arcs(y, GLOW, 0.2, ...p); } } }
  ];
  const AURA = { halo: 0, pulse: 0, frost: 1, glint: 2, meteor: 3 };
  function makeBall(no) {
    const L = BALL[no], n = TOUCH ? 256 : 512, src = sheet2(n, 36, 18, L.p), d = new Uint8Array(src.length); for (let j = 0; j < n; j++) d.set(src.subarray(j * n * 4, (j + 1) * n * 4), (n - 1 - j) * n * 4);
    const tex = new T3.DataTexture(d, n, n); tex.colorSpace = T3.SRGBColorSpace; tex.wrapS = T3.RepeatWrapping; tex.minFilter = T3.LinearMipmapLinearFilter; tex.magFilter = T3.LinearFilter; tex.generateMipmaps = true; tex.anisotropy = 8; tex.needsUpdate = true;
    const o = GAME.ball0, uM = { value: new T3.Vector4(...L.m) }, uTm = { value: 0 };
    const mat = GAME.hazy(new T3.MeshPhongMaterial({ color: 0xffffff, map: tex, emissive: 0x101010, specular: L.m[1] ? 0x554422 : 0x5a5a5a, shininess: L.rock ? 6 : 60, normalMap: o.normalMap, flatShading: !!L.facets })); mat.normalScale.setScalar((L.bump || 1) * (L.rock ? 0.75 : L.facets ? 0 : 0.5));
    const base = mat.onBeforeCompile; mat.customProgramCacheKey = () => 'golf-ball' + (L.facets ? 1 : 0);
    mat.onBeforeCompile = (sh) => { base(sh); sh.uniforms.uM = uM; sh.uniforms.uTm = uTm;
      sh.vertexShader = 'varying vec3 vOb;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvOb=normalize(position);');
      sh.fragmentShader = 'uniform vec4 uM;uniform float uTm;varying vec3 vOb;\n' + sh.fragmentShader.replace('#include <map_fragment>', 'vec4 bT=texture2D(map,vMapUv);diffuseColor.rgb*=bT.rgb;float bH=max(0.,bT.a*2.-1.02),bG=min(1.,bT.a*2.)*step(bT.a,.51);')
        .replace('#include <opaque_fragment>', [
          '{vec3 bv=normalize(vViewPosition),bn=normalize(normal),br=(vec4(reflect(-bv,bn),0.)*viewMatrix).xyz;float bf=pow(1.-saturate(dot(bn,bv)),2.6),bs=smoothstep(-.35,.55,br.y);',
          'vec3 bsky=mix(vec3(.10,.13,.07),mix(vec3(.62,.70,.76),vec3(.32,.52,.84),smoothstep(.2,1.,br.y)),bs);',
          'vec3 bi=.5+.5*cos(6.2832*(dot(bn,bv)*1.15+vOb.y*.25+vec3(0.,.33,.67)));',
          'outgoingLight+=bsky*bf*bG*.55;',                                                       // a glossy edge
          'outgoingLight=mix(outgoingLight,outgoingLight*(.8+.42*bi)+bi*bf*.35,uM.x);',            // pearl
          'outgoingLight=mix(outgoingLight,diffuseColor.rgb*(bsky*2.9+.3)+pow(saturate(br.y),18.)*vec3(1.,.93,.7),uM.y*bG);',      // metal
          'if(uM.w>.5&&uM.w<1.5)outgoingLight=mix(outgoingLight,vec3(.72,.93,1.),bf*.6)+vec3(.0,.03,.05);',                       // ice
          'if(uM.w>1.5){float q=dot(bn,bv);vec3 fc=.5+.5*cos(6.2832*(dot(floor(bn*4.)+.5,vec3(.37,.61,.23))+q*1.6+uTm*.06+vec3(0.,.33,.67)));outgoingLight=mix(fc*fc*1.15,bsky*1.25,.28+.4*bf)+pow(saturate(br.y),8.)*.8+pow(q,14.)*.35;}',     // cut glass
          'outgoingLight+=(diffuseColor.rgb*1.5)*bH*uM.z;}\n#include <opaque_fragment>'].join('\n')); };
    let au = null; if (L.aura) {
      const u = { uC: { value: new T3.Color(L.c === undefined ? 0xffffff : L.c).convertSRGBToLinear() }, uTm, uK: { value: 1 }, uD: { value: new T3.Vector3(0, 1, 0) }, uR: { value: 1 } };
      const am = new T3.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: T3.CustomBlending, blendSrc: T3.OneFactor, blendDst: T3.OneFactor, blendSrcAlpha: T3.ZeroFactor, blendDstAlpha: T3.OneFactor, /* (light only, so the Locker's sky shows behind it) */ defines: { MODE: AURA[L.aura] },
        vertexShader: 'uniform float uR;varying vec2 vQ;void main(){vQ=position.xy*6.;vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);float s=length(modelViewMatrix[1].xyz)*uR;p.xy+=vQ*s;p.xyz*=1.-min(.4,3.2*s/max(.01,length(p.xyz)));p.xy*=1.;gl_Position=projectionMatrix*p;}',
        fragmentShader: ['uniform vec3 uC,uD;uniform float uTm,uK;varying vec2 vQ;',
          'float h1(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}',
          'float st(vec2 p,float s){p=abs(p)/s;return max(0.,1.-length(p))*.5+max(0.,1.-p.x-p.y*9.)+max(0.,1.-p.y-p.x*9.);}',
          'void main(){float r=length(vQ);vec3 c=vec3(0.);float e=smoothstep(3.,2.2,r);',
          '#if MODE==0', 'float g=exp(-max(0.,r-1.)*1.9)*.55*smoothstep(.55,1.05,r);c=uC*g*uK;',
          '#elif MODE==1', 'float g=exp(-max(0.,r-1.)*2.4)*.30*smoothstep(.6,1.05,r);c=vec3(.6,.9,1.)*g;for(int i=0;i<9;i++){float f=float(i),a=f*2.4+uTm*(.25+.05*mod(f,3.)),q=1.25+.9*fract(f*.37);vec2 p=vec2(cos(a)*q,fract(f*.61-uTm*.16)*3.2-1.6);float l=length(vQ-p);c+=vec3(.85,.97,1.)*(st(vQ-p,.24)*.9)*smoothstep(1.7,1.2,abs(p.y));}',
          '#elif MODE==2', 'for(int i=0;i<7;i++){float f=float(i),k=uTm*.55+f*.413,n=floor(k),w=fract(k);vec2 p=vec2(h1(vec2(f,n)),h1(vec2(n,f+3.)))*2.-1.;p=normalize(p)*(.55+.75*h1(vec2(f+7.,n)));vec3 q=.55+.45*cos(6.2832*(h1(vec2(n,f))+vec3(0.,.33,.67)));c+=q*st(vQ-p,.85*sin(w*3.1416)+.001)*sin(w*3.1416)*1.2;}',
          '#else', 'vec2 d=uD.xy;float sp=uD.z,a=dot(vQ,d),b=dot(vQ,vec2(-d.y,d.x));float g=exp(-max(0.,r-1.)*2.2)*.42*smoothstep(.6,1.05,r)*(.85+.15*sin(uTm*9.));c=uC*g;',
          'float len=mix(1.35,2.9,sp),t=clamp((a+.7)/(len+.7),0.,1.),w=mix(1.12,.18,pow(t,.75))*(.85+.35*n2(vec2(a*2.2-uTm*6.,1.7))),bb=b+(n2(vec2(a*1.6-uTm*5.,4.))-.5)*.6*t;',
          'float f=smoothstep(w,w*.35,abs(bb))*smoothstep(1.,.35,t)*smoothstep(-1.1,-.3,a)*(.35+.9*n2(vec2(b*3.,a*2.-uTm*7.)))*mix(.8,1.,sp);f*=mix(1.,.22,smoothstep(1.02,.8,r));c+=mix(vec3(1.,.16,.02),vec3(1.,.72,.2),f*f*1.4)*f*1.5;',
          'for(int i=0;i<6;i++){float q=float(i),k=fract(uTm*.7+q*.17);vec2 p=d*(1.+k*1.8)+vec2(-d.y,d.x)*(h1(vec2(q,floor(uTm*.7+q*.17)))-.5)*2.2;c+=vec3(1.,.55,.15)*smoothstep(.09*(1.-k)+.02,0.,length(vQ-p))*(1.-k);}',
          '#endif', 'gl_FragColor=vec4(c*e,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'].join('\n') });
      au = new T3.Mesh(auraGeo, am); au.frustumCulled = false; au.renderOrder = 4; au.raycast = () => {}; void 0; }
    const v = new T3.Vector3();
    return { L, mat, au, tick(cam, dir, sp) { const t = clock(); uTm.value = t; if (L.pulse) { const k = 0.72 + 0.4 * sin(t * 1.9); uM.value.z = k; if (au) au.material.uniforms.uK.value = k; } else if (au) au.material.uniforms.uK.value = 0.9 + 0.1 * sin(t * 3);
        if (au && L.rock) { const u = au.material.uniforms.uD.value; if (sp > 0.05 && dir) { v.copy(dir).negate().transformDirection(cam.matrixWorldInverse); const l = hyp(v.x, v.y); if (l > 0.15) u.set(v.x / l, v.y / l, sp * min(1, l * 1.3)); else u.set(0, 1, sp * 0.3); } else u.set(0, 1, 0); } },
      free() { mat.dispose(); tex.dispose(); if (au) { if (au.parent) au.parent.remove(au); au.material.dispose(); } } };
  }
  const auraGeo = new T3.PlaneGeometry(1, 1), cutGeo = (r) => { const g = new T3.IcosahedronGeometry(r, 1); const p = g.attributes.position, u = new Float32Array(p.count * 2); g.setAttribute('uv', new T3.BufferAttribute(u, 2)); return g; };
  GAME.ball0 = GAME.ball.material;

  // --- the ball in play: its skin, how it rolls, and the picture in the Spin box
  let now = 0, skin = null, geo0 = GAME.ball.geometry, geoCut = null; const last = new T3.Vector3(), step = new T3.Vector3(), ax = new T3.Vector3(), qq = new T3.Quaternion();
  function ballFrame(no, dt) {
    const b = GAME.ball;
    if (no !== now) { if (skin) skin.free(); skin = null; now = no; b.geometry = geo0; b.material = GAME.ball0; b.quaternion.identity(); if (no) { skin = makeBall(no); b.material = skin.mat; if (skin.L.facets) b.geometry = geoCut || (geoCut = cutGeo(geo0.parameters.radius)); if (skin.au) { skin.au.material.uniforms.uR.value = geo0.parameters.radius; b.add(skin.au); } b.quaternion.setFromEuler(new T3.Euler(0, 0, 0)); last.copy(b.position); } spinPic(no); }
    if (!skin) return;
    step.subVectors(b.position, last); last.copy(b.position); let d = step.length(), sp = 0;
    if (d > 1e-5 && d < 12) { sp = d / max(dt, 0.004); step.divideScalar(d); ax.set(step.z, 0, -step.x); if (ax.lengthSq() > 1e-4) { const roll = min(0.55, d / (geo0.parameters.radius * b.scale.x)), up = GS.sim && b.position.y - (GS.ball ? GS.ball.y || 0 : 0) > 1 ? -1 : 1; b.quaternion.premultiply(qq.setFromAxisAngle(ax.normalize(), roll * up)); } }
    else if (d < 1e-5 && (GS.mode === 'aim') && !GS.sim) { const y = GS.yaw || 0; qq.setFromAxisAngle(ax.set(0, 1, 0), y + PI / 2 + PI); b.quaternion.slerp(qq, 0.12); }      // (lined up again for the next shot, mark towards you)
    skin.tick(GAME.camera, step, sat(sp / 30));
  }
  const spinEl = document.getElementById('spinBall');
  function spinPic(no) { if (!spinEl) return; if (!no) { spinEl.style.background = ''; return; } spinEl.style.background = 'radial-gradient(circle at 36% 30%,rgba(255,255,255,.55),rgba(255,255,255,0) 38%),radial-gradient(circle at 42% 38%,rgba(0,0,0,0) 48%,rgba(0,0,0,.42) 100%),url(' + flatBall(no) + ') center/100% 100%'; }
  // the ball seen straight on, as a small picture
  function flatBall(no) {
    const L = BALL[no], n = 256, src = sheet2(n, 36, 18, L.p), z = 104, c = document.createElement('canvas'); c.width = c.height = z; const x = c.getContext('2d'), im = x.createImageData(z, z);
    for (let j = 0; j < z; j++) for (let i = 0; i < z; i++) { const a = (i + 0.5) / z * 2 - 1, b = 1 - (j + 0.5) / z * 2, rr = a * a + b * b, o = (j * z + i) * 4; if (rr > 1) continue; const f = Math.sqrt(1 - rr), u = 0.5 + Math.atan2(a, f) / TAU, v = Math.acos(b) / PI, q = (min(n - 1, floor(v * n)) * n + min(n - 1, floor(u * n))) * 4;
      if (L.facets) { const h = (floor(a * 3 + b * 1.7 + 9) * 0.21 + floor(b * 3 - a * 1.2 + 9) * 0.37 + rr * 0.3) % 1; for (let k = 0; k < 3; k++) im.data[o + k] = 150 + 100 * cos(TAU * (h + k / 3)); } else for (let k = 0; k < 3; k++) im.data[o + k] = src[q + k]; im.data[o + 3] = 255; }
    x.putImageData(im, 0, 0); return c.toDataURL();
  }
  // --- the ball in the Locker: big, on a tee
  function ballThing(no) {
    const g = new T3.Group(), R = 0.46, k = no ? makeBall(no) : null, geo = k && k.L.facets ? cutGeo(R) : new T3.SphereGeometry(R, 72, 48), m = new T3.Mesh(geo, k ? k.mat : GAME.ball0), tg = new T3.LatheGeometry([[0.0001, -0.6], [0.045, -0.4], [0.05, -0.12], [0.062, -0.04], [0.11, 0.012], [0.135, 0.045], [0.142, 0.06], [0.128, 0.062], [0.05, 0.02], [0.0001, 0.012]].map((q) => new T3.Vector2(q[0] * 1.25, q[1])), 32), tm = new T3.MeshLambertMaterial({ color: 0xead9ae, side: T3.DoubleSide }), tee = new T3.Mesh(tg, tm);
    tee.position.y = 0.26; m.position.y = 0.26 + R + 0.018; g.add(tee, m); if (k && k.au) { k.au.material.uniforms.uR.value = R; m.add(k.au); }
    return { g, free() { if (k) k.free(); geo.dispose(); tg.dispose(); tm.dispose(); }, draw(p, fit, yaw, thumb) { fit(24, 3.6, 0.98, 0.60); m.rotation.set(0, 0, 0); m.rotation.y = -PI / 2 + yaw + (thumb ? -0.25 : p.t * 0.45); m.rotation.x = 0; const e = new T3.Euler(0.12, m.rotation.y, 0, 'XYZ'); m.rotation.copy(e); p.cam.updateMatrixWorld(); p.cam.matrixWorldInverse.copy(p.cam.matrixWorld).invert(); if (k) k.tick(p.cam, null, 0); p.pod.scale.setScalar(0.62); p.blob.scale.setScalar(0.42); } };
  }

  // ================================================================ CLUBS
  // A set is a driver, an iron and a putter in one style, built to the plain clubs' lengths and lies (B.KINDS), so the head sits
  // behind the ball in the same place. They are pieces of the golfer like any other and take the plain club's matrix. Three painted
  // pictures go on them: the top of the driver (16 x 12 cm, seen from above), round the shaft and grip, and a plate (the back of the
  // iron, the top of the putter).
  const KN = B.KINDS, UP = '#fffffe', SH = '#fffffd', PL = '#fffffc';
  const paintR = (key, shine) => C(key, 5, shine), hue = (h, s = 0, c = 5) => C(h, c, s), metal = (h, s = 0.85) => C(h, 5, 1 + s);
  const headAt = (K) => { const Y = K.ed.clone().negate(), X = new T3.Vector3().crossVectors(Y, K.ez); return new T3.Matrix4().makeBasis(X, Y, K.ez).transpose().setPosition(0, -K.L, 0); };
  const spw = (v, e) => Math.sign(v) * abs(v) ** e;
  function shaftOf(kd, o) {
    const K = KN[kd], n = NS(14), y0 = -0.215, y1 = -K.L + 0.028, R0 = 0.0068, R1 = 0.0047, rs = (y) => mix(R0, R1, (y - y0) / (y1 - y0));
    // the grip: rubber, or a wrapped strip of leather whose turns stand out
    const gr = (y) => 0.0094 + 0.0036 * sat((y + 0.215) / 0.27), wr = !!o.wrap, rows = [], N = wr ? 40 : 6; for (let i = 0; i <= N; i++) { const y = mix(y0, 0.058, i / N), r = gr(y); rows.push([y, 0, r, r, r]); }
    B.use(o.grip); B.tube(B.domed(rows, 0, 0.005), NS(wr ? 18 : 14), (a, y) => wr ? 0.62 + 0.42 * abs(sin((y * 190 + a) / 2)) : y > 0.056 ? 0.7 : 1, { cap0: 1 });
    if (o.wrap2) { B.use(o.wrap2); const p = []; for (let i = 0; i <= 120; i++) { const y = mix(y0 + 0.004, 0.05, i / 120), a = i * 0.45, r = gr(y) + 0.0002; p.push([cos(a) * r, y, sin(a) * r]); } B.tubeP(p, 0.0012, 4, 1); }
    B.use(o.cap); B.tube([[y0 - 0.010, 0, 0.0080, 0.0080, 0.0080], [y0 - 0.006, 0, 0.0100, 0.0100, 0.0100], [y0 + 0.004, 0, 0.0104, 0.0104, 0.0104]], n, 1, { cap0: 1, cap1: 1 }); B.tube([[0.054, 0, 0.0134, 0.0134, 0.0134], [0.0605, 0, 0.0138, 0.0138, 0.0138], [0.0645, 0, 0.0118, 0.0118, 0.0118]], n, 1, { cap0: 1, cap1: 1 });
    // the shaft: painted, or one colour, with rings and steps
    B.use(o.shaft); const sr = []; for (let i = 0; i <= 8; i++) { const y = mix(y1, y0, i / 8); if (o.steps && i && i < 8) sr.push([y - 0.001, 0, rs(y) - 0.0002, rs(y) - 0.0002, rs(y) - 0.0002]); sr.push([y, 0, rs(y) + (o.steps ? 0.0002 : 0), rs(y) + (o.steps ? 0.0002 : 0), rs(y) + (o.steps ? 0.0002 : 0)]); } B.tube(sr, n, 1);
    for (const [f, r, w, e] of o.rings || []) { B.use(r); const y = mix(y0, y1, f), q = rs(y) + (e || 0.0012); B.tube([[y - w, 0, q, q, q], [y + w, 0, q, q, q]], n, 1, { cap0: 1, cap1: 1 }); }
    if (o.spiral) { B.use(o.spiral); const p = []; for (let i = 0; i <= 80; i++) { const y = mix(y0 - 0.02, y1 + 0.02, i / 80), a = i * 0.66, r = rs(y) + 0.0005; p.push([cos(a) * r, y, sin(a) * r]); } B.tubeP(p, 0.0013, 4, 1); }
    B.use(o.ferrule); B.tube([[-K.L + 0.021, 0, 0.0074, 0.0074, 0.0074], [-K.L + 0.040, 0, 0.0061, 0.0061, 0.0061]], n, 1, { cap0: 1, cap1: 1 }); B.use(o.cap); B.tube([[-K.L + 0.040, 0, 0.0067, 0.0067, 0.0067], [-K.L + 0.045, 0, 0.0067, 0.0067, 0.0067]], n, 1, { cap0: 1, cap1: 1 });
    B.xf(headAt(K)); K.up = [-K.ed.x, -K.ed.y, -K.ed.z]; K.gy = -K.hy + 0.001; return K;
  }
  const rivet = (r, x, y, z, s, m) => { B.use(r); B.ball(x, y, z, s, s, s * 0.6, 7, 1, { m: 4 }); void m; };
  function driver(o) {
    const K = shaftOf('wood', o), m = NS(24), q = o.square || 0, up = K.up;
    const src = o.old ? [[-0.004, 0.043, -0.012, -0.046], [0.002, 0.049, -0.004, -0.052], [0.018, 0.054, 0.003, -0.053], [0.042, 0.051, 0.002, -0.051], [0.066, 0.039, -0.006, -0.047], [0.086, 0.018, -0.018, -0.040]]
      : [[-0.006, 0.047, -0.008, -0.048], [-0.003, 0.0515, -0.004, -0.052], [0.004, 0.055 + q * 0.002, 0, -0.054], [0.022, 0.058 + q * 0.004, 0.004, -0.054], [0.047, 0.056 + q * 0.007, 0.002, -0.053], [0.072, 0.046 + q * 0.015, -0.005, -0.05], [0.092, 0.03 + q * 0.026, -0.014 + q * 0.002, -0.044], [0.102, 0.012 + q * 0.038, -0.022, -0.038]];
    const rows = B.smooth(src, 3), h = m / 2, e = 0.72 - q * 0.2;
    B.skin(rows.map((r) => { const p = [], t = []; for (let i = 0; i < m; i++) { const f = (i + 0.5) / m * TAU; p.push([0.06 + r[1] * spw(cos(f), e), (r[2] + r[3]) / 2 + (r[2] - r[3]) / 2 * spw(sin(f), e), r[0]]); t.push(sin(f) > -0.15 ? 1 : 0.85); } return { p, t }; }), { rf: (k, i) => k < 3 ? o.face : i < h - 1 ? o.crown : i === h - 1 || i === m - 1 ? o.trim : o.sole, cap0: 1, cr0: o.face, cap1: 1 });
    // the face: an insert or not, and its lines
    if (o.insert) { B.use(o.insert); B.box(0.040, 0.034, 0.002, at(0.060, -0.028, -0.0058)); for (const [a, b] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) rivet(o.cap, 0.060 + a * 0.015, -0.028 + b * 0.012, -0.0068, 0.0024); }
    B.use(o.line); for (let j = 0; j < 6; j++) for (const s of o.insert ? [0] : [-1, 1]) B.box(o.insert ? 0.034 : 0.026 - j * 0.0022, 0.0011, 0.0009, at(0.060 + s * (0.030 - j * 0.0012), -0.015 - j * 0.0056, o.insert ? -0.0070 : -0.0062));
    B.use(o.cap); B.box(0.004, 0.0010, 0.010, at(0.06, 0.0008 + (o.old ? 0.001 : 0), 0.004));      // (the mark you line up with)
    // the neck, whipped with thread on an old one
    B.use(o.old ? o.crown0 || o.sole : o.neck || o.trim); B.tubeP([[0.018, -0.018, 0.016], [0.007, -0.007, 0.007], [0, 0, 0], [up[0] * 0.022, up[1] * 0.022, up[2] * 0.022]], [0.0125, 0.0098, 0.0078, 0.0072], NS(10), 1, { d0: false, d1: false });
    if (o.old) { B.use(o.line); const p = []; const X = new T3.Vector3(1, 0, 0).addScaledVector(new T3.Vector3(...up), -up[0]).normalize(), Z = new T3.Vector3(...up).cross(X); for (let i = 0; i <= 90; i++) { const a = i * 0.7, y = -0.002 + i / 90 * 0.040, r = 0.0080; p.push([up[0] * y + (X.x * cos(a) + Z.x * sin(a)) * r, up[1] * y + (X.y * cos(a) + Z.y * sin(a)) * r, up[2] * y + (X.z * cos(a) + Z.z * sin(a)) * r]); } B.tubeP(p, 0.0013, 4, 1); }
    if (o.fins) { B.use(o.fins); for (const s of [-1, 0, 1]) B.box(0.0022, 0.007, 0.030, mul(at(0.06 + s * 0.022, 0.0005, 0.074), rX(0.16))); }
    if (o.gem) { const g = [0.06, -0.018, 0.100]; B.use(o.cap); B.ball(g[0], g[1], g[2], 0.0135, 0.0135, 0.006, 14, 1); B.use(o.gem); B.xf(mul(headAt(K), at(g[0], g[1], g[2] + 0.004))); B.skin([0, 1, 2].map((k) => { const r = [0.0105, 0.0085, 0.0045][k], p = [], t = []; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + k * 0.5; p.push([cos(a) * r, sin(a) * r, [0, 0.004, 0.0068][k]]); t.push(0.8 + 0.2 * (i % 2)); } return { p, t }; }), { cap1: 1.1 }); B.xf(headAt(K)); }
    if (o.weights) for (const s of [-1, 1]) { rivet(o.weights, 0.06 + s * 0.050, -0.026, 0.080, 0.0065); }
    B.xf(null);
  }
  // how each kind of iron is shaped behind the face: [height up the blade, how far behind the face plane]
  const BACK = { cavity: [[0.985, 0.005], [0.64, 0.0045], [0.42, 0.004], [0.2, 0.015], [0.04, 0.019]], muscle: [[0.985, 0.0035], [0.66, 0.0050], [0.52, 0.0105], [0.22, 0.0155], [0.04, 0.018]], blade: [[0.985, 0.0038], [0.72, 0.0062], [0.48, 0.0082], [0.24, 0.0108], [0.04, 0.0135]], hollow: [[0.985, 0.0062], [0.78, 0.0120], [0.46, 0.0155], [0.18, 0.0200], [0.04, 0.0220]] };
  function iron(o) {
    const K = shaftOf('iron', o), gy = K.gy, zf = -0.006, S = BACK[o.back], tall = o.old ? 0.94 : 1;
    const st = [[0.002, 0.02], [0.012, 0.027], [0.03, 0.033], [0.05, 0.039], [0.066, 0.0445], [0.078, 0.043], [0.085, 0.03]];
    B.skin(st.map(([x, h0]) => { const h = h0 * tall, q = [[gy + 0.002, zf, 1], [gy + h * 0.2, zf + 0.1 * h, 0.72], [gy + h * 0.4, zf + 0.2 * h, 1], [gy + h * 0.6, zf + 0.3 * h, 0.72], [gy + h * 0.8, zf + 0.4 * h, 1], [gy + h, zf + 0.5 * h, 1], ...S.map(([a, d]) => [gy + a * h, zf + 0.5 * a * h + d, 1])];
      return { p: q.map((v) => [x, v[0] + (x > 0.08 ? 0.006 : 0), v[1]]), t: q.map((v) => v[2]) }; }), { rf: (k, i) => i < 5 ? o.face : i === 7 || (i === 6 && o.back !== 'cavity') ? o.plate : i === 5 || i === 10 ? o.trim2 || o.body : o.body, cap0: 1, cap1: 1, cr0: o.body, cr1: o.body });
    B.use(o.line); for (let j = 0; j < 5; j++) { const y = 0.007 + j * 0.0052; B.box(0.046 - (4 - j) * 0.002, 0.0009, 0.0009, at(0.044, gy + y, zf + 0.5 * y - 0.0006)); }
    const bz = (a) => { for (let i = 0; i < 4; i++) if (a <= S[i][0] && a >= S[i + 1][0]) return mix(S[i][1], S[i + 1][1], (S[i][0] - a) / (S[i][0] - S[i + 1][0])); return S[0][1]; };
    if (o.badge) { const y = o.back === 'cavity' ? 0.52 : 0.30, h = 0.037 * tall; B.xf(mul(headAt(K), at(0.046, gy + y * h, zf + 0.5 * y * h + bz(y) + 0.0002), rX(o.back === 'cavity' ? -0.44 : -0.12))); B.use(o.badge); B.tube([[-0.001, 0, 0.0062, 0.0062, 0.0062], [0.0008, 0, 0.0062, 0.0062, 0.0062], [0.0014, 0, 0.0050, 0.0050, 0.0050]].map((r) => r), 14, 1, { cap0: 1, cap1: 1 }); B.xf(headAt(K)); }
    if (o.weights) rivet(o.weights, 0.070, gy + 0.009, zf + 0.0235, 0.0045);
    B.xf(null); B.use(o.hosel || o.body); B.tube([[-K.L - 0.03, 0, 0.0080, 0.0080, 0.0080], [-K.L + 0.021, 0, 0.0072, 0.0072, 0.0072]], NS(14), 1, { cap0: 1, cap1: 1 });
  }
  function putter(o) {
    const K = shaftOf('putter', o), gy = K.gy, up = K.up, m = NS(20), cx = 0.035, k = o.putt, yt = -0.006;
    const sec = (z, a, t, b, e = 0.42) => { const p = [], tt = []; for (let i = 0; i < m; i++) { const f = i / m * TAU; p.push([cx + a * spw(cos(f), e), (t + b) / 2 + (t - b) / 2 * spw(sin(f), e), z]); tt.push(1); } return { p, t: tt }; };
    const body = (rows, top = o.plate) => B.skin(rows.map((r) => sec(r[0], r[1], r[2] === undefined ? yt : r[2], r[3] === undefined ? gy : r[3])), { rf: (kk, i) => i > 0 && i < m / 2 - 1 ? top : i > m / 2 ? o.sole : o.body, cap0: 1, cr0: o.face, cap1: 1, cr1: o.body });
    if (k === 'blade') { body([[-0.002, 0.052], [0.004, 0.053], [0.010, 0.053], [0.0135, 0.052]]); body([[0.0136, 0.050, -0.018], [0.026, 0.049, -0.018], [0.031, 0.046, -0.0185]]); }
    else if (k === 'half') body(B.smooth([[-0.002, 0.050], [0.004, 0.0515], [0.018, 0.049], [0.034, 0.040], [0.047, 0.024], [0.053, 0.008]], 3));
    else if (k === 'block') body([[-0.002, 0.047], [0.002, 0.049], [0.040, 0.049], [0.044, 0.047]]);
    else if (k === 'wing') { body([[-0.002, 0.050], [0.004, 0.052], [0.016, 0.050], [0.022, 0.046]]); for (const s of [-1, 1]) { B.use(o.wing || o.body); B.box(0.011, 0.012, 0.050, mul(at(cx + s * 0.040, gy + 0.008, 0.044), rY(s * 0.10))); B.use(o.weights || o.body); B.tube([[gy + 0.001, cx + s * 0.043, 0.0095, 0.0095, 0.0095, 0.070], [gy + 0.015, cx + s * 0.043, 0.0095, 0.0095, 0.0095, 0.070]], 14, 1, { cap0: 1, cap1: 1 }); } B.use(o.body); B.box(0.076, 0.006, 0.008, at(cx, gy + 0.006, 0.062)); B.box(0.016, 0.010, 0.046, at(cx, gy + 0.008, 0.042)); }
    else if (k === 'gate') { body([[-0.002, 0.050], [0.004, 0.052], [0.014, 0.051], [0.018, 0.049]]); for (const s of [-1, 1]) { B.use(o.body); B.tubeP([[cx + s * 0.044, gy + 0.010, 0.016], [cx + s * 0.046, gy + 0.011, 0.040], [cx + s * 0.034, gy + 0.011, 0.062], [cx, gy + 0.011, 0.070]], 0.0055, 8, 1); } if (o.gem) { B.use(o.gem); B.ball(cx, gy + 0.014, 0.070, 0.0085, 0.0085, 0.0085, 8, 1, { m: 4 }); } }
    B.use(o.cap); const lz = k === 'blade' ? 0.005 : k === 'half' ? 0.024 : k === 'block' ? 0.021 : 0.009; B.box(0.0032, 0.0012, lz * 1.9, at(cx, yt + 0.0003, lz)); if (k !== 'blade') for (const s of [-1, 1]) B.box(0.0014, 0.0012, lz * 1.7, at(cx + s * 0.0215, yt + 0.0003, lz));
    B.use(o.hosel || o.body); B.tubeP([[0.006, -0.01, 0.008], [0, 0, 0], [up[0] * 0.02, up[1] * 0.02, up[2] * 0.02]], 0.0064, NS(10), 1, { d0: false }); B.xf(null);
  }
  // --- brushes for clubs (centimetres)
  const brushed = (x, w, h, a, b, n, s, up1) => { fill(x, a, -w, 0, w * 2, h); const r = rng(s); x.globalAlpha = 0.35; for (let i = 0; i < n; i++) { const u = r() * w - w / 2, v = r() * h, l = 0.8 + r() * 3; if (up1) line(x, r() < 0.5 ? b : '#ffffff', 0.03 + r() * 0.05, u, v, u, v + l); else line(x, r() < 0.5 ? b : '#ffffff', 0.03 + r() * 0.05, u, v, u + l, v); } x.globalAlpha = 1; };
  const woodgrain = (x, w, h, a, b, c, s, along) => { fill(x, a, -w, 0, w * 2, h); const r = rng(s); for (let i = 0; i < 26; i++) { const o = (i / 26 + r() * 0.03) * (along ? w : h), k = r() < 0.3 ? c : b; x.strokeStyle = k; x.globalAlpha = 0.25 + r() * 0.5; x.lineWidth = 0.05 + r() * 0.16; x.beginPath(); const L = along ? h : w; for (let q = 0; q <= 24; q++) { const t = q / 24 * L, d = 0.28 * sin(t * 0.5 + i * 0.35) + 0.12 * sin(t * 1.3 + i); along ? x.lineTo(o - w / 2 + d * 0.4, t) : x.lineTo(t - w / 2, o + d); } x.stroke(); } x.globalAlpha = 1; };
  const hammered = (x, y, w, h, a, b, c, s, n = 150) => { fill(x, a, -w, 0, w * 2, h); const r = rng(s); for (let i = 0; i < n; i++) { const u = r() * w - w / 2, v = r() * h, q = 0.35 + r() * 0.55; const g = x.createRadialGradient(u - q * 0.3, v - q * 0.3, 0, u, v, q); g.addColorStop(0, c); g.addColorStop(0.75, a); g.addColorStop(1, b); x.globalAlpha = 0.75; disc(x, g, u, v, q); } x.globalAlpha = 1; void y; };
  const weave = (x, w, h, q, a, b) => { fill(x, a, -w, 0, w * 2, h); for (let j = 0; j * q < h; j++) for (let i = -Math.ceil(w / 2 / q); i * q < w / 2; i++) { const k = (((i + j) % 4) + 4) % 4; if (k < 2) { const g = x.createLinearGradient(i * q, 0, (i + 1) * q, 0); g.addColorStop(0, a); g.addColorStop(0.5, b); g.addColorStop(1, a); x.fillStyle = g; x.fillRect(i * q, j * q, q, q); } else { const g = x.createLinearGradient(0, j * q, 0, (j + 1) * q); g.addColorStop(0, a); g.addColorStop(0.5, b); g.addColorStop(1, a); x.globalAlpha = 0.55; x.fillStyle = g; x.fillRect(i * q, j * q, q, q); x.globalAlpha = 1; } } };
  const scroll = (x, c, w, s) => { for (const e of [-1, 1]) { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(e * 1.4 * s, -1.4 * s, e * 3.6 * s, -0.8 * s, e * 3.2 * s, 0.6 * s); x.bezierCurveTo(e * 2.9 * s, 1.5 * s, e * 1.7 * s, 1.1 * s, e * 2.1 * s, 0.3 * s); x.stroke(); for (const [a, b, r] of [[1.0, -0.9, 0.4], [2.2, -1.35, 0.9], [3.3, -0.5, 1.9]]) put(x, e * a * s, b * s, e * r, s * 0.32, (q) => leafy(q, c, 1.6, 1.0)); } };
  // crown: 16 across, 12 front to back (0 at the face). shaft: 4 round, 80 down from the hands. plate: 12 x 6
  const SETS = [null,
    { // 1 Starter Set
      back: 'cavity', putt: 'half', M: { grip: hue('#2b6fd6', 0.15, 3), cap: hue('#ffffff', 0.4), shaft: paintR(SH, 0.4), ferrule: hue('#e8323c', 0.5), crown: paintR(UP, 0.8), sole: hue('#2b6fd6', 0.6), face: metal('#c9ced6', 0.6), trim: hue('#ffffff', 0.6), line: hue('#2a3140', 0.2), body: metal('#d3d7dd', 0.7), plate: paintR(PL, 0.5), badge: hue('#ffd23c', 0.5) },
      p: [(x) => { fill(x, '#e8323c'); poly(x, '#ffffff', -2.4, 0, 2.4, 0, 0.9, 12, -0.9, 12); poly(x, '#2b6fd6', -1.4, 0, 1.4, 0, 0.4, 12, -0.4, 12); }, (x) => { fill(x, '#ffffff'); fill(x, '#e8323c', -2, 30, 4, 3); fill(x, '#2b6fd6', -2, 35, 4, 1.4); }, (x) => { fill(x, '#e8323c'); fill(x, '#ffffff', -6, 2.6, 12, 0.7); }] },
    { // 2 Steel Set
      back: 'muscle', putt: 'blade', steps: 1, M: { grip: hue('#17191d', 0.15, 3), cap: metal('#e6e9ee', 0.9), shaft: metal('#dfe3e8', 0.95), ferrule: hue('#101114', 0.7), crown: 1 && C(UP, 5, 1.8), sole: metal('#a9b0ba', 0.8), face: metal('#8f97a2', 0.6), trim: metal('#eef1f5', 0.95), line: hue('#22262c', 0.2), body: metal('#ccd2da', 0.92), plate: C(PL, 5, 1.8), badge: metal('#ffffff', 0.95) },
      p: [(x) => { brushed(x, 16, 12, '#b9c0c9', '#7d858f', 260, 5); for (const s of [-1, 1]) line(x, '#5c646e', 0.14, s * 1.2, 0, s * 3.6, 12); put(x, 0, 6.5, 0, 1, (q) => { star5(q, '#6b737d', 1.5, 0.3, 4); }); }, null, (x) => { brushed(x, 12, 6, '#c2c9d2', '#7f8791', 200, 6); }] },
    { // 3 Wood Set
      back: 'blade', putt: 'block', old: 1, wrap: 1, M: { grip: hue('#7a4a26', 0.25, 3), cap: metal('#d9b25a', 0.85), shaft: paintR(SH, 0.5), ferrule: hue('#22140b', 0.4), crown: paintR(UP, 0.93), crown0: hue('#5a2814', 0.9), sole: metal('#c99e45', 0.8), face: hue('#6b3319', 0.85), trim: hue('#4a1f0f', 0.9), line: hue('#1c120b', 0.25), insert: hue('#f1e6cd', 0.6), body: metal('#9b9a94', 0.55), plate: metal('#a9a79f', 0.5), badge: 0, sole2: 1 },
      top: UP, p: [(x) => { woodgrain(x, 16, 12, '#8f4320', '#4d1f0d', '#c07038', 9); }, (x) => { woodgrain(x, 4, 80, '#c99355', '#9a6430', '#e0b57a', 4, 1); for (const q of [27, 28.2, 70, 71.2]) fill(x, '#1c120b', -2, q, 4, 0.7); }, (x) => { fill(x, '#b0aea6'); }] },
    { // 4 Blue Steel Set
      back: 'muscle', putt: 'half', steps: 1, M: { grip: hue('#10192c', 0.2, 3), cap: metal('#e6ecf5', 0.95), shaft: C(SH, 5, 1.9), ferrule: metal('#e6ecf5', 0.95), crown: C(UP, 5, 1.92), sole: metal('#16347a', 0.9), face: metal('#c4ccda', 0.8), trim: metal('#dfe7f5', 0.95), line: hue('#0c1530', 0.2), body: metal('#2f62c4', 0.94), plate: C(PL, 5, 1.9), badge: metal('#eef3fb', 0.95) },
      p: [(x) => { fill(x, grad(x, 0, 12, '#5e9df0', '#2a5ec4', '#16337a', '#3d2a86')); x.globalAlpha = 0.6; for (let i = 0; i < 7; i++) { x.strokeStyle = '#9cc6ff'; x.lineWidth = 0.09; x.beginPath(); x.ellipse(0, -2, 3 + i * 1.5, 3.4 + i * 1.7, 0, 0, TAU); x.stroke(); } x.globalAlpha = 1; put(x, 0, 6.8, 0, 0.8, (q) => scroll(q, '#e6f0ff', 0.18, 1)); }, (x) => { fill(x, grad(x, 22, 80, '#1b3f96', '#3f7ae0', '#1b3f96', '#5e9df0')); }, (x) => { fill(x, grad(x, 0, 6, '#5e9df0', '#1d439c')); }] },
    { // 5 Copper Set
      back: 'muscle', putt: 'blade', wrap: 1, wrap2: hue('#d98a4e', 0.3, 3), M: { grip: hue('#4a2a18', 0.2, 3), cap: metal('#e59a5f', 0.9), shaft: metal('#8d8f94', 0.85), ferrule: metal('#c8713a', 0.9), crown: C(UP, 5, 1.85), sole: metal('#a9582b', 0.8), face: metal('#b9bcc2', 0.6), trim: metal('#f0ad78', 0.9), line: hue('#3a1c0e', 0.2), body: metal('#c97440', 0.85), plate: C(PL, 5, 1.8), badge: metal('#5fae97', 0.4) },
      rings: [[0.05, metal('#e59a5f', 0.9), 0.006], [0.12, metal('#e59a5f', 0.9), 0.003], [0.92, metal('#e59a5f', 0.9), 0.005]], p: [(x, y) => { hammered(x, y, 16, 12, '#c76f39', '#7e3d19', '#ffbe8c', 7, 190); x.globalAlpha = 0.5; const r = rng(4); for (let i = 0; i < 40; i++) { const a = r() * TAU; disc(x, '#4fa08a', cos(a) * (5.6 + r() * 2), 5 + sin(a) * (5 + r()), 0.2 + r() * 0.5); } x.globalAlpha = 1; }, null, (x, y) => { hammered(x, y, 12, 6, '#c76f39', '#7e3d19', '#ffbe8c', 8, 70); }] },
    { // 6 Bronze Set
      back: 'blade', putt: 'half', old: 1, M: { grip: hue('#4b5230', 0.15, 3), cap: metal('#d3b06a', 0.85), shaft: paintR(SH, 0.5), ferrule: metal('#8a6630', 0.8), crown: C(UP, 5, 1.72), crown0: metal('#6f4d24', 0.75), sole: metal('#5f421f', 0.7), face: metal('#8f887a', 0.5), trim: metal('#c79a50', 0.85), line: metal('#d3b06a', 0.7), body: metal('#8a6431', 0.75), plate: C(PL, 5, 1.72), badge: metal('#e2c078', 0.85) },
      rings: [[0.06, metal('#c79a50', 0.85), 0.008], [0.5, metal('#c79a50', 0.85), 0.003]], p: [(x) => { fill(x, grad(x, 0, 12, '#8d6835', '#6a4a22', '#4c3418')); put(x, 0, 6.2, 0, 1.25, (q) => scroll(q, '#d8b56e', 0.22, 1)); x.strokeStyle = '#d8b56e'; x.lineWidth = 0.14; x.beginPath(); x.ellipse(0, 4.4, 5.1, 5.6, 0, 0, TAU); x.stroke(); put(x, 0, 3.0, 0, 1, (q) => { disc(q, '#d8b56e', 0, 0, 1.1); disc(q, '#5c3f1c', 0, 0, 0.88); flagpin(q, '#f0d28e', '#f0d28e', -0.25, 0, 0.32); }); }, (x) => { woodgrain(x, 4, 80, '#4a3018', '#2c1b0c', '#6d4a28', 14, 1); }, (x) => { fill(x, grad(x, 0, 6, '#946f3a', '#5f431f')); put(x, 0, 3.2, 0, 1.0, (q) => scroll(q, '#dcb972', 0.2, 1)); }] },
    { // 7 Titanium Set
      back: 'hollow', putt: 'wing', square: 1, M: { grip: hue('#22252d', 0.2, 3), cap: metal('#a89cf0', 0.95), shaft: C(SH, 5, 1.85), ferrule: metal('#3b3f4a', 0.8), crown: C(UP, 5, 1.8), sole: metal('#767c89', 0.8), face: metal('#a4abb8', 0.8), trim: metal('#7b6cf0', 0.95), line: hue('#1d2028', 0.2), body: metal('#8d94a2', 0.85), plate: C(PL, 5, 1.88), badge: 0, weights: metal('#ffb14a', 0.95), wing: metal('#6d7382', 0.85) },
      p: [(x) => { const g = x.createRadialGradient(0, 4, 1, 0, 4, 9); [['#9aa1ae', 0], ['#a4a9b6', 0.42], ['#d8b36a', 0.56], ['#c46a9e', 0.68], ['#6a5ae0', 0.82], ['#3aa0e0', 1]].forEach(([c, t]) => g.addColorStop(t, c)); fill(x, g); x.globalAlpha = 0.55; for (let j = 0; j < 5; j++) for (let i = -j - 1; i <= j + 1; i++) { const a = i * 1.25, b = 6.2 + j * 1.05; put(x, a, b, 0, 1, (q) => { q.fillStyle = '#23252e'; q.beginPath(); for (let k = 0; k < 6; k++) q.lineTo(cos(k * PI / 3) * 0.42, sin(k * PI / 3) * 0.42); q.fill(); }); } x.globalAlpha = 1; }, (x) => { fill(x, grad(x, 22, 80, '#8d94a2', '#8d94a2', '#d8b36a', '#c46a9e', '#6a5ae0', '#3aa0e0')); }, (x) => { fill(x, x.createLinearGradient(-6, 0, 6, 0)); const g = x.createLinearGradient(-5, 0, 5, 0); [['#3aa0e0', 0], ['#6a5ae0', 0.25], ['#c46a9e', 0.5], ['#d8b36a', 0.7], ['#9aa1ae', 1]].forEach(([c, t]) => g.addColorStop(t, c)); fill(x, g); }] },
    { // 8 Gold Set
      back: 'cavity', putt: 'half', wrap: 1, M: { grip: hue('#f4efe2', 0.2, 3), cap: metal('#f2c14a', 0.95), shaft: paintR(SH, 0.85), ferrule: metal('#f2c14a', 0.95), crown: C(UP, 5, 1.95), sole: metal('#c8901f', 0.9), face: metal('#e7dfc8', 0.8), trim: metal('#fff0b8', 0.97), line: hue('#3a2708', 0.2), body: metal('#eab53a', 0.95), plate: paintR(PL, 0.9), badge: metal('#ffe9a0', 0.97) },
      rings: [[0.04, metal('#f2c14a', 0.95), 0.007], [0.09, metal('#f2c14a', 0.95), 0.002], [0.5, metal('#f2c14a', 0.95), 0.004], [0.93, metal('#f2c14a', 0.95), 0.006]], p: [(x) => { fill(x, grad(x, 0, 12, '#f0bd42', '#d99a22', '#b87812')); poly(x, '#141210', -6.4, 2.2, 0, 11.6, 6.4, 2.2, 4.4, 0.6, -4.4, 0.6); line(x, '#fff0b8', 0.16, -5.4, 2.6, 0, 10.4, 5.4, 2.6); put(x, 0, 4.4, 0, 1.5, (q) => { poly(q, '#f2c14a', -1.1, 0.8, -1.35, -0.75, -0.6, -0.05, 0, -1.15, 0.6, -0.05, 1.35, -0.75, 1.1, 0.8); fill(q, '#f2c14a', -1.1, 1.0, 2.2, 0.3); }); }, (x) => { fill(x, '#141210'); for (const s of [-1, 1]) line(x, '#d99a22', 0.18, s, 20, s, 80); }, (x) => { fill(x, '#17130d'); for (let i = -6; i < 6; i += 0.8) line(x, '#d99a22', 0.12, i, 0, i + 2, 6); }] },
    { // 9 Carbon Pro Set
      back: 'hollow', putt: 'wing', square: 1, fx: 1, M: { grip: hue('#111317', 0.2, 3), cap: hue('#ff2b45', 0.7), shaft: paintR(SH, 0.8), ferrule: hue('#ff2b45', 0.7), crown: paintR(UP, 0.95), sole: hue('#0f1115', 0.8), face: metal('#4b505b', 0.8), trim: paintR(UP, 0.95), line: hue('#ff2b45', 0.4), body: hue('#1a1d23', 0.85), plate: paintR(PL, 0.9), badge: 0, fins: hue('#ff2b45', 0.7), weights: metal('#ff5468', 0.95), wing: hue('#16181d', 0.8) }, neck: hue('#0f1115', 0.8),
      p: [(x, y) => { weave(x, 16, 12, 0.5, '#0c0e12', '#4a505c'); fill(y, SHINE(0.95)); for (const s of [-1, 1]) for (const c of [x, y]) { const q = c === x ? '#ff2b45' : GLOW; line(c, q, 0.24, s * 1.4, 0, s * 2.2, 4.6, s * 5.0, 6.2, s * 5.4, 9.2, s * 3.6, 11.4); } fill(x, '#0c0e12', -1.0, 1.2, 2.0, 3.4); fill(x, '#ff2b45', -0.7, 1.5, 0.4, 2.8); fill(x, '#ff2b45', 0.3, 1.5, 0.4, 2.8); }, (x, y) => { weave(x, 4, 80, 0.5, '#0c0e12', '#474d59'); fill(y, SHINE(0.8)); for (const c of [x, y]) { const q = c === x ? '#ff2b45' : GLOW; for (const a of [-1, 1]) fill(c, q, a - 0.16, 22, 0.32, 58); for (let i = 0; i < 5; i++) fill(c, q, -2, 26 + i * 1.5, 4, 0.5); } }, (x, y) => { weave(x, 12, 6, 0.45, '#0c0e12', '#4a505c'); fill(y, SHINE(0.9)); for (const c of [x, y]) line(c, c === x ? '#ff2b45' : GLOW, 0.26, -4.6, 1, -2, 1, -1, 3.4, 4.6, 3.4); }] },
    { // 10 Platinum Tour Set
      back: 'muscle', putt: 'gate', wrap: 1, fx: 2, M: { grip: hue('#ffffff', 0.3, 3), cap: metal('#f4d79a', 0.95), shaft: C(SH, 5, 1.95), ferrule: metal('#f4d79a', 0.97), crown: C(UP, 5, 1.96), sole: metal('#dfe5ec', 0.96), face: metal('#d3dae2', 0.9), trim: metal('#f4d79a', 0.97), line: metal('#8fa0b4', 0.6), body: metal('#eef3f8', 0.97), plate: C(PL, 5, 1.95), badge: metal('#bfeaff', 0.97), gem: C(SH + 'g', 5, 0.95) }, spiral: metal('#f4d79a', 0.95),
      rings: [[0.03, metal('#f4d79a', 0.95), 0.006], [0.93, metal('#f4d79a', 0.95), 0.006]], p: [(x, y) => { brushed(x, 16, 12, '#e9eff5', '#b8c4d2', 160, 15); fill(y, SHINE(1)); put(x, 0, 7.4, 0, 1.45, (q) => scroll(q, '#a07a34', 0.17, 1)); x.strokeStyle = '#c69a4a'; x.lineWidth = 0.13; for (const k of [5.3, 5.7]) { x.beginPath(); x.ellipse(0, 4.6, k, k + 0.4, 0, 0, TAU); x.stroke(); } const r = rng(6); for (const q of [[0, 3.4, 1.15], [-2.6, 4.4, 0.6], [2.6, 4.4, 0.6], [-4.3, 6.4, 0.42], [4.3, 6.4, 0.42]]) { put(x, q[0], q[1], 0, q[2], (k) => { star5(k, '#7fd0f5', 1.25, 0.36, 4); }); put(y, q[0], q[1], 0, q[2], (k) => star5(k, GLOW, 1.25, 0.36, 4)); } for (let i = 0; i < 26; i++) { const a = r() * 12 - 6, b = r() * 11; disc(y, GLOW, a, b, 0.09); disc(x, '#a8e4ff', a, b, 0.09); } }, (x) => { fill(x, grad(x, 20, 80, '#f4f8fc', '#ccd8e6', '#f4f8fc')); }, (x, y) => { brushed(x, 12, 6, '#e9eff5', '#b8c4d2', 90, 16); fill(y, SHINE(1)); put(x, 0, 3.4, 0, 1.05, (q) => scroll(q, '#a07a34', 0.2, 1)); for (const s of [-1, 1]) { put(x, s * 4.6, 2.6, 0, 0.7, (q) => star5(q, '#7fd0f5', 1.2, 0.36, 4)); put(y, s * 4.6, 2.6, 0, 0.7, (q) => star5(q, GLOW, 1.2, 0.36, 4)); } }] }
  ];
  // building a set: three pieces (loose until somebody hangs them on the golfer) and their material
  function makeSet(no) {
    const L = SETS[no], c = cloth(3, TOUCH ? 128 : 256), o = Object.assign({}, L, L.M), W = [16, 4, 12], H = [12, 80, 6], roles = [C(UP + '', 5, 0)]; void roles; const isR = (r, key) => { for (const [k, v] of extra) if (v === r && k.startsWith(key)) return true; return false; }, kindOf = new Map();
    c.uFx.value = L.fx || 0; c.uGlow.value = 1; c.set(L.p.map((f) => f || ((x) => fill(x, '#ffffff'))), W, H);
    const out = {}; for (const [k, f] of [['wood', driver], ['iron', iron], ['putter', putter]]) {
      f(o); const g = B.piece(null, true), inv = headAt(KN[k]).invert(), v = new T3.Vector3(), gy = KN[k].gy; g.matrixAutoUpdate = false; g.material = c.mat;
      wrap(g.geometry, (x, y, z, r) => { let t = kindOf.get(r); if (t === undefined) kindOf.set(r, t = isR(r, UP) ? 0 : isR(r, SH + 'g') ? 3 : isR(r, SH) ? 1 : isR(r, PL) ? 2 : -1); if (t < 0) return null; if (t === 1) return [round(x, z), sat(-y / 0.80), 1]; if (t === 3) return [0.5 + 2.4 / 16 * 0, 3.4 / 12, 0]; v.set(x, y, z).applyMatrix4(inv); if (t === 0) return [0.5 + (v.x - 0.06) * 100 / 16, sat((v.z + 0.004) * 100 / 12), 0]; return k === 'iron' ? [0.5 + (v.x - 0.046) * 100 / 12, sat((0.044 - (v.y - gy)) * 100 / 6), 2] : [0.5 + (v.x - 0.035) * 100 / 12, sat((v.z + 0.002) * 100 / 6.4), 2]; });
      out[k] = g; }
    B.paint(); return { m: out, free() { for (const k in out) { const i = B.geos.indexOf(out[k].geometry); if (i >= 0) B.geos.splice(i, 1); out[k].geometry.dispose(); } c.free(); const j = LOOKS.indexOf(c); if (j >= 0) LOOKS.splice(j, 1); } };
  }
  // --- in the golfer's hands
  let cno = 0, cset = null, kindNow = 'iron', poseNow = 0;
  LK.pose = (kind, a) => { kindNow = kind; if (a !== undefined) poseNow = a; if (!cset) return; for (const k in KN) { const a = KN[k].club; a.visible = false; const b = cset.m[k]; b.visible = k === kind; if (b.visible) b.matrix.copy(a.matrix); else b.matrix.makeScale(0, 0, 0); } };
  function clubs(no) {
    if (no === cno) return; const G = GAME.golfer;
    if (cset) { for (const k in KN) { const m = cset.m[k]; G.remove(m); for (let i = GAME.gShadow.length - 1; i >= 0; i--) if (GAME.gShadow[i].userData.src === m) { const q = GAME.gShadow[i]; q.parent.remove(q); GAME.gShadow.splice(i, 1); } } cset.free(); cset = null; for (const k in KN) KN[k].club.visible = k === kindNow; }
    cno = no; if (no) { cset = makeSet(no); for (const k in KN) { G.add(cset.m[k]); GAME.addShadow(cset.m[k]); } LK.pose(kindNow); }      // (LK.dress stands the golfer up again)
  }
  // --- in the Locker: the three heads side by side as they stand at address, then the whole clubs
  function clubThing(no) {
    const g = new T3.Group(), s = no ? makeSet(no) : null, X = { wood: 0.012, iron: 0.150, putter: -0.128 }, Z = { wood: 0, iron: 0.05, putter: 0.065 }, hold = {};
    for (const k in KN) { const h = new T3.Group(), src = s ? s.m[k] : new T3.Mesh(KN[k].club.geometry, KN[k].club.material); src.matrixAutoUpdate = false; src.visible = true; const inv = headAt(KN[k]).invert(); src.matrix.copy(at(k === 'putter' ? -0.035 : -0.05, KN[k].hy, k === 'wood' ? -0.045 : -0.02).multiply(inv)); src.matrixWorldNeedsUpdate = true; h.add(src); h.position.set(X[k], 0, Z[k]); hold[k] = h; g.add(h); }
    return { g, free() { if (s) s.free(); }, draw(p, fit, yaw, thumb) {
      const T = 11, t = thumb ? 0 : p.t % T, w = t < 5 ? 0 : t < 6.6 ? ease((t - 5) / 1.6) : t < 9.4 ? 1 : 1 - ease((t - 9.4) / 1.6), tn = yaw + (thumb ? 0 : 0.35 * sin(p.t * 0.7));
      for (const k in hold) hold[k].rotation.y = (k === 'iron' ? -0.55 : k === 'wood' ? 2.62 - PI : 0.35) + tn;
      p.pod.visible = p.blob.visible = true; p.pod.scale.setScalar(0.30); p.blob.scale.setScalar(0.27); fit(mix(14.5, 27, w), mix(1.5, 2.55, w), mix(0.55, 0.72, w), mix(0.055, 0.42, w), 0); } };
  }

  // ================================================================ BAGS
  // A stand bag beside the golfer, leaning on its two legs, with irons and head covers in it. The painted pictures: right round the
  // bag (80 cm round, 90 from top to bottom), its big front pocket (28 x 50) and a head cover (30 round, 22 high).
  const BW = '#fffffb', PK = '#fffffa', HC = '#fffff9';
  const stitch = (x, c, w, ...p) => { x.setLineDash([0.9, 0.7]); line(x, c, w, ...p); x.setLineDash([]); };
  const TART = [[0, 0.24, '#1d4f3c'], [0.1, 0.05, '#0d2a20'], [0.42, 0.06, '#f0c64a'], [0.6, 0.22, '#1f2c5c'], [0.93, 0.04, '#ffffff']];
  const crownMark = (q, c, s = 1) => { poly(q, c, -3 * s, 2 * s, -3.7 * s, -2 * s, -1.6 * s, -0.1 * s, 0, -3.1 * s, 1.6 * s, -0.1 * s, 3.7 * s, -2 * s, 3 * s, 2 * s); fill(q, c, -3 * s, 2.5 * s, 6 * s, 0.9 * s); for (const [a, b] of [[-3.7, -2.4], [0, -3.6], [3.7, -2.4]]) disc(q, c, a * s, b * s, 0.55 * s); };
  const BAGS = [null,
    { // 1 Canvas Bag
      trim: hue('#8a5a30', 0.25, 3), rim: hue('#6b4423', 0.3, 3), base: hue('#5b3a1e', 0.25, 3), zip: metal('#c9a35a', 0.7), strap: hue('#8a5a30', 0.25, 3), leg: metal('#b8bcc2', 0.8), cover: 'sock', towel: 0, slim: 0.9,
      p: [(x) => { fill(x, '#d8c49a'); for (let i = 0; i < 90; i += 0.7) { x.globalAlpha = 0.25; line(x, '#b79f70', 0.18, -40, i, 40, i); } for (let i = -40; i < 40; i += 0.7) line(x, '#e8d9b8', 0.14, i, 0, i, 90); x.globalAlpha = 1; for (const b of [16, 60]) { fill(x, '#8a5a30', -40, b, 80, 4); stitch(x, '#ecd6a4', 0.3, -40, b + 0.7, 40, b + 0.7); stitch(x, '#ecd6a4', 0.3, -40, b + 3.3, 40, b + 3.3); } }, (x) => { fill(x, '#cdb688'); stitch(x, '#8a5a30', 0.35, -12, 4, 12, 4, 12, 46, -12, 46, -12, 4); fill(x, '#8a5a30', -14, 0, 28, 13); stitch(x, '#ecd6a4', 0.35, -13, 11.6, 13, 11.6); disc(x, '#d9b25a', 0, 11, 1.4); }, (x) => { fill(x, '#7a8a5a'); fill(x, '#d8c49a', -15, 8, 30, 3); fill(x, '#d8c49a', -15, 13, 30, 1.4); }] },
    { // 2 Green Carry Bag
      trim: hue('#1f6b3a', 0.1, 1), rim: hue('#123d22', 0.3), base: hue('#1b1f1d', 0.2), zip: hue('#ffb02e', 0.3), strap: hue('#1b1f1d', 0.05, 1), leg: metal('#c6ccd4', 0.85), cover: 'sock', towel: 0, bottle: 1,
      p: [(x, y) => { fill(x, '#3a9b57'); fill(y, SHINE(0.2)); for (const s of [-1, 1]) { poly(x, '#2a7a42', s * 10, 0, s * 40, 0, s * 40, 90, s * 22, 90); line(x, '#ffb02e', 0.6, s * 10, 0, s * 22, 90); } word(x, '#eafbe8', 'CARRY', 0, 9, 5, 900); }, (x, y) => { fill(x, '#2a7a42'); fill(y, SHINE(0.2)); line(x, '#ffb02e', 0.8, -12, 7, 12, 7); put(x, 0, 27, 0, 4, (q) => leafy(q, '#bfe8a8', 2.2, 1.7, '#2a7a42')); }, (x) => { for (let i = 0; i < 6; i++) fill(x, i % 2 ? '#ffb02e' : '#1f6b3a', -15, i * 3.7, 30, 3.8); }] },
    { // 3 Navy Bag
      trim: hue('#ffffff', 0.2, 1), rim: hue('#ffffff', 0.4), base: hue('#111a33', 0.2), zip: metal('#e4e8ee', 0.9), strap: hue('#18264a', 0.05, 1), leg: metal('#d6dbe2', 0.9), cover: 'sock', towel: hue('#c42f3c', 0, 0),
      p: [(x) => { fill(x, '#1c2c56'); for (const s of [-1, 1]) for (const a of [14, 30]) fill(x, '#ffffff', s * a - 0.35, 0, 0.7, 90); fill(x, '#c42f3c', -40, 13, 80, 2.4); fill(x, '#ffffff', -40, 12, 80, 0.8); fill(x, '#ffffff', -40, 15.6, 80, 0.8); }, (x) => { fill(x, '#1c2c56'); x.strokeStyle = '#ffffff'; x.lineWidth = 0.7; x.strokeRect(-12, 4, 24, 42); crest(x, '#ffffff', '#c42f3c', 0, 23, 3.6); }, (x) => { fill(x, '#1c2c56'); fill(x, '#c42f3c', -15, 9, 30, 3); fill(x, '#ffffff', -15, 6, 30, 1.2); fill(x, '#ffffff', -15, 14, 30, 1.2); }] },
    { // 4 Leather Bag
      trim: hue('#5b2f17', 0.4, 3), rim: hue('#4a2512', 0.45, 3), base: metal('#c79a4a', 0.8), zip: metal('#e0b75f', 0.9), strap: hue('#5b2f17', 0.4, 3), leg: hue('#6b4423', 0.4), cover: 'hide', towel: hue('#efe4cb', 0, 0), buckles: metal('#e0b75f', 0.9),
      p: [(x, y) => { fill(x, '#9a5a2c'); fill(y, SHINE(0.42)); const r = rng(5); x.globalAlpha = 0.16; for (let i = 0; i < 900; i++) disc(x, r() < 0.5 ? '#6d3a18' : '#c98a52', r() * 80 - 40, r() * 90, 0.3 + r() * 0.9); x.globalAlpha = 1; for (let i = -6; i < 7; i++) for (const s of [-1, 1]) { line(x, '#6d3a18', 0.3, i * 8, 24, i * 8 + s * 30, 58); } for (const b of [18, 60]) { fill(x, '#5b2f17', -40, b, 80, 5); stitch(x, '#e6c48e', 0.32, -40, b + 0.9, 40, b + 0.9); stitch(x, '#e6c48e', 0.32, -40, b + 4.1, 40, b + 4.1); } }, (x, y) => { fill(x, '#8a4d24'); fill(y, SHINE(0.42)); stitch(x, '#e6c48e', 0.4, -12.6, 2, 12.6, 2, 12.6, 48, -12.6, 48, -12.6, 2); put(x, 0, 27, 0, 3.2, (q) => scroll(q, '#5b2f17', 0.24, 1)); }, (x, y) => { fill(x, '#7a3f1c'); fill(y, SHINE(0.45)); stitch(x, '#e6c48e', 0.35, -15, 6, 15, 6); fill(x, '#efe4cb', -15, 15, 30, 7); }] },
    { // 5 Striped Bag
      trim: hue('#f7ecd4', 0.15, 1), rim: hue('#e0523c', 0.4), base: hue('#1f7f86', 0.3), zip: hue('#f7ecd4', 0.3), strap: hue('#e0523c', 0.1, 1), leg: metal('#c6ccd4', 0.85), cover: 'sock', towel: hue('#1f7f86', 0, 0),
      p: [(x) => { const cs = ['#e0523c', '#f7ecd4', '#1f7f86', '#f7ecd4', '#f2b134', '#f7ecd4']; for (let i = 0; i < 24; i++) fill(x, cs[i % 6], -40 + i * 80 / 24, 0, 80 / 24 + 0.05, 90); }, (x) => { const cs = ['#1f7f86', '#f7ecd4', '#e0523c', '#f7ecd4', '#f2b134', '#f7ecd4']; for (let i = -6; i < 22; i++) { poly(x, cs[(i + 6) % 6], -14, i * 4, 14, i * 4 - 22, 14, i * 4 - 18, -14, i * 4 + 4); } }, (x) => { const cs = ['#e0523c', '#f7ecd4', '#1f7f86', '#f2b134']; for (let i = 0; i < 8; i++) fill(x, cs[i % 4], -15, i * 2.75, 30, 2.8); }] },
    { // 6 Tartan Bag
      trim: hue('#3d2414', 0.35, 3), rim: hue('#3d2414', 0.4, 3), base: hue('#3d2414', 0.35, 3), zip: metal('#e0b75f', 0.85), strap: hue('#3d2414', 0.3, 3), leg: metal('#9aa0a8', 0.7), cover: 'argyle', towel: 0, buckles: metal('#e0b75f', 0.85),
      p: [(x) => { tartan(x, 80, 90, 16, '#b02634', TART); }, (x) => { x.save(); x.rotate(PI / 4); tartan(x, 90, 90, 11, '#b02634', TART); x.translate(0, -60); tartan(x, 90, 90, 11, '#b02634', TART); x.restore(); fill(x, '#3d2414', -14, 0, 28, 3); fill(x, '#3d2414', -14, 47, 28, 3); }, (x) => { argyle(x, 30, 24, 7.5, 9, ['#b02634', '#f0e2c0', '#1d4f3c', '#f0e2c0'], '#f0c64a', 0); }] },
    { // 7 Gold Trim Bag
      trim: metal('#e8b53c', 0.92), rim: metal('#f0c24c', 0.95), base: metal('#c98f1f', 0.85), zip: metal('#ffe08a', 0.95), strap: hue('#17140f', 0.35, 3), leg: metal('#e8b53c', 0.92), cover: 'gold', towel: hue('#f7eed8', 0, 0), buckles: metal('#f0c24c', 0.95),
      p: [(x, y) => { fill(x, '#17140f'); fill(y, SHINE(0.5)); x.globalAlpha = 0.5; for (let i = -12; i < 13; i++) for (const s of [-1, 1]) line(x, '#2f2a20', 0.25, i * 7, 0, i * 7 + s * 40, 90); x.globalAlpha = 1; for (const s of [-1, 1]) { for (const c of [x, y]) { const q = c === x ? '#e8b53c' : SHINE(1); line(c, q, 0.8, s * 13, 0, s * 13, 90); line(c, q, 0.35, s * 14.6, 0, s * 14.6, 90); line(c, q, 0.8, s * 32, 0, s * 32, 90); } } for (const c of [x, y]) { const q = c === x ? '#e8b53c' : SHINE(1); fill(c, q, -40, 14, 80, 0.9); fill(c, q, -40, 63, 80, 0.9); } }, (x, y) => { fill(x, '#17140f'); fill(y, SHINE(0.5)); for (const c of [x, y]) { const q = c === x ? '#e8b53c' : SHINE(1); c.strokeStyle = q; c.lineWidth = 0.7; c.strokeRect(-12, 4, 24, 42); put(c, 0, 25, 0, 1.6, (k) => crownMark(k, q)); } }, (x, y) => { fill(x, '#17140f'); fill(y, SHINE(0.5)); for (const c of [x, y]) for (const b of [4, 14, 16]) fill(c, c === x ? '#e8b53c' : SHINE(1), -15, b, 30, 0.8); }] },
    { // 8 Carbon Bag
      trim: hue('#ff8a1f', 0.6), rim: hue('#14171c', 0.8), base: hue('#14171c', 0.6), zip: hue('#ff8a1f', 0.6), strap: hue('#14171c', 0.2, 1), leg: hue('#1b1f26', 0.85), cover: 'sleek', towel: 0, fx: 1, glow: 1.1,
      p: [(x, y) => { weave(x, 80, 90, 2.0, '#0d0f13', '#454b57'); fill(y, SHINE(0.85)); for (const s of [-1, 1]) for (const c of [x, y]) { const q = c === x ? '#ff8a1f' : GLOW; line(c, q, 0.9, s * 14, 6, s * 14, 30, s * 22, 42, s * 22, 84); line(c, q, 0.5, s * 17, 6, s * 17, 29, s * 25, 41, s * 25, 84); fill(c, q, s * 34 - 2, 12, 4, 0.9); fill(c, q, s * 34 - 2, 15, 4, 0.9); fill(c, q, s * 34 - 2, 18, 4, 0.9); } }, (x, y) => { weave(x, 28, 50, 1.5, '#0d0f13', '#454b57'); fill(y, SHINE(0.85)); for (const c of [x, y]) { const q = c === x ? '#ff8a1f' : GLOW; for (let i = 0; i < 3; i++) line(c, q, 0.8, -8, 24 + i * 5, 0, 17 + i * 5, 8, 24 + i * 5); } }, (x, y) => { weave(x, 30, 22, 1.4, '#0d0f13', '#454b57'); fill(y, SHINE(0.85)); fill(x, '#ff8a1f', -15, 13, 30, 0.9); fill(y, GLOW, -15, 13, 30, 0.9); }] },
    { // 9 Crystal Bag
      trim: metal('#e4f3ff', 0.95), rim: metal('#e4f3ff', 0.95), base: metal('#b9d8ee', 0.9), zip: metal('#ffffff', 0.95), strap: hue('#dff1fb', 0.5), leg: metal('#e4f3ff', 0.95), cover: 'crystal', towel: 0, crystal: 1, fx: 2,
      p: [(x, y) => { fill(x, grad(x, 0, 90, '#bff0ff', '#4fb4ea', '#3d74d8', '#6a4fd0')); fill(y, '#a0a0a0'); }, (x) => fill(x, '#cfeeff'), (x) => fill(x, '#cfeeff')] },
    { // 10 Royal Tour Bag
      trim: metal('#f0c659', 0.95), rim: metal('#f0c659', 0.95), base: metal('#d9a634', 0.9), zip: metal('#ffe7a0', 0.95), strap: hue('#ffffff', 0.4, 3), leg: metal('#f0c659', 0.95), cover: 'royal', towel: hue('#ffffff', 0, 0), buckles: metal('#f0c659', 0.95), fx: 2, glow: 0.9, big: 1.16, tassel: hue('#f0c659', 0.3, 1),
      p: [(x, y) => { fill(x, '#fbf8f2'); fill(y, SHINE(0.55)); for (const s of [-1, 1]) { x.fillStyle = grad(x, 0, 90, '#6a2fb0', '#3f1a7a'); x.fillRect(s > 0 ? 13 : -40, 0, 27, 90); for (const c of [x, y]) { const q = c === x ? '#f0c659' : SHINE(1); line(c, q, 0.9, s * 13, 0, s * 13, 90); line(c, q, 0.35, s * 14.6, 0, s * 14.6, 90); } for (const b of [16, 38, 60, 82]) { put(x, s * 26.5, b, 0, 2.6, (q) => scroll(q, '#f0c659', 0.24, 1)); put(y, s * 26.5, b, 0, 2.6, (q) => scroll(q, SHINE(1), 0.24, 1)); } } STARS(x, y, 80, 90, 34, 5); fill(x, '#fbf8f2', -12.5, 0, 25, 90); fill(y, SHINE(0.55), -12.5, 0, 25, 90); }, (x, y) => { fill(x, '#fbf8f2'); fill(y, SHINE(0.55)); for (const c of [x, y]) { const q = c === x ? '#d9a634' : SHINE(1); c.strokeStyle = q; c.lineWidth = 0.7; c.strokeRect(-12.4, 3, 24.8, 44); put(c, 0, 19, 0, 2.0, (k) => crownMark(k, q)); put(c, 0, 36, 0, 3.0, (k) => scroll(k, q, 0.26, 1)); } for (const [a, b] of [[-7.4, 14.2], [0, 11.8], [7.4, 14.2]]) { disc(x, '#a04be0', a, b, 0.9); disc(y, GLOW, a, b, 0.9); } }, (x, y) => { fill(x, '#4d1f92'); for (const b of [3, 15]) { fill(x, '#f0c659', -15, b, 30, 1); fill(y, SHINE(1), -15, b, 30, 1); } for (let i = -2; i < 3; i++) put(x, i * 6, 9.6, 0, 0.5, (q) => crownMark(q, '#f0c659')); }] }
  ];
  function makeBag(no) {
    const L = BAGS[no], mat = cloth(3, TOUCH ? 256 : 512), M = L.big || 1, w = L.slim || 1; mat.uFx.value = L.fx || 0; mat.uGlow.value = L.glow || 1; mat.set(L.p, [80, 28, 30], [90, 50, 22]);
    const bw = C(BW, 1, 0.05), pk = C(PK, 1, 0.05), hc = C(HC, 0, 0), n = NS(30), LEAN = -0.20, TIP = mul(sc(M, M, M), at(0, 0.02, 0), rZ(LEAN)), hyL = 0.86;
    const rows = B.smooth([[0.03, 0, 0.118 * w, 0.112 * w, 0.122 * w], [0.12, 0, 0.121 * w, 0.113 * w, 0.126 * w], [0.4, 0, 0.119 * w, 0.112 * w, 0.124 * w], [0.66, 0, 0.122 * w, 0.115 * w, 0.128 * w], [0.80, 0, 0.130, 0.122, 0.137]], 3), sfB = B.surf(rows, 0.92);
    B.xf(TIP);
    if (L.crystal) { B.use(bw); B.tube(rows.map((r) => [r[0], r[1], r[2] * 0.86, r[3] * 0.86, r[4] * 0.86]), n, 1, { e: 0.92 }); }
    else { B.use(bw); B.tube(rows, n, (a, y) => 1 - 0.10 * bell(y, 0.17, 0.03) - 0.08 * bell(y, 0.60, 0.03), { e: 0.92, bump: (a, y) => 0.0025 * sin(a * 7 + y * 9) * bell(y, 0.42, 0.2) }); }
    B.use(L.base); B.tube([[-0.006, 0, 0.112 * w, 0.107 * w, 0.116 * w], [0.0, 0, 0.124 * w, 0.118 * w, 0.129 * w], [0.05, 0, 0.126 * w, 0.119 * w, 0.131 * w], [0.058, 0, 0.121 * w, 0.114 * w, 0.126 * w]], n, 1, { cap0: 0.6, cap1: 1, e: 0.92 });
    // the rim, its dark inside and the dividers
    B.use(L.trim); B.tube([[0.775, 0, 0.133, 0.125, 0.140], [0.785, 0, 0.137, 0.129, 0.144], [0.80, 0, 0.137, 0.129, 0.144]], n, 1, { e: 0.92, cap0: 1 }); B.use(L.rim); B.tube([[0.80, 0, 0.136, 0.128, 0.143], [0.845, 0, 0.142, 0.134, 0.149], [hyL, 0, 0.139, 0.131, 0.146], [hyL, 0, 0.121, 0.113, 0.128], [0.80, 0, 0.114, 0.107, 0.121]], n, (a, y) => y > 0.79 ? 1 : 0.5, { e: 0.92, from: [0, 0.6, 0] });
    B.use(C('#0b0c0e', 5, 0)); B.tube([[0.788, 0, 0.12, 0.113, 0.127], [0.79, 0, 0.12, 0.113, 0.127]], n, 1, { cap0: 1, cap1: 1, e: 0.92 }); B.use(L.rim); B.box(0.23, 0.030, 0.007, at(0, hyL - 0.022, 0)); B.box(0.007, 0.030, 0.24, at(0.02, hyL - 0.024, 0)); B.box(0.007, 0.028, 0.20, at(-0.06, hyL - 0.026, 0));
    if (!L.crystal) {
      // pockets: a big one in front, one on each side, a small one up high
      const pocket = (a, y, wd, h, dp, r) => { const p = sfB(y, a, 0), q = Math.atan2(p[2], p[0]); B.xf(mul(TIP, at(p[0], y, p[2]), rY(-q))); B.use(r); B.ball(-0.012, 0, 0, dp + 0.012, h / 2, wd / 2, NS(26), (aa, yy) => 1 - 0.18 * bell(yy, h * 0.30, 0.006), { e: 0.55, m: 9 }); B.use(L.zip); const z = []; for (let i = 0; i <= 14; i++) { const t = (i / 14 - 0.5) * 1.9; z.push([-0.012 + (dp + 0.0145) * spw(cos(t), 0.55) * 0.93, h * 0.315, sin(t) / 1 * wd * 0.475]); } B.tubeP(z, 0.0026, 5, (k) => k % 2 ? 0.8 : 1); B.tubeP([z[13], [z[13][0] + 0.004, z[13][1] - 0.022, z[13][2]]], [0.0026, 0.0040], 5, 1); };
      pocket(0, 0.32, 0.165, 0.40, 0.052, pk); pocket(1.62, 0.38, 0.150, 0.44, 0.034, bw); pocket(-1.62, 0.30, 0.150, 0.26, 0.030, bw); pocket(0, 0.645, 0.135, 0.115, 0.024, L.trim);
      B.xf(TIP); if (L.buckles) for (const y of [0.21, 0.645]) for (const s of [-1, 1]) { const m = mul(TIP, B.onSurf(sfB, y, s * 0.95, 0.004)); B.xf(null); B.use(L.buckles); B.box(0.004, 0.036, 0.026, m); B.use(L.trim); B.box(0.0055, 0.024, 0.015, m); }
      if (L.bottle) { const p = sfB(0.52, -1.75, 0.036); B.use(C('#e8f6ff', 5, 0.7)); B.tube([[0.44, p[0], 0.030, 0.030, 0.030, p[2]], [0.60, p[0], 0.031, 0.031, 0.031, p[2]], [0.625, p[0], 0.016, 0.016, 0.016, p[2]]], 14, 1, { cap0: 1, cap1: 1 }); B.use(C('#ff7a2e', 5, 0.4)); B.tube([[0.625, p[0], 0.018, 0.018, 0.018, p[2]], [0.655, p[0], 0.017, 0.017, 0.017, p[2]]], 14, 1, { cap0: 1, cap1: 1 }); }
    } else {
      // shards of crystal standing round it, flat-sided
      const r = rng(19); for (let i = 0; i < 22; i++) { const a = i * 2.39996, y0 = 0.05 + (i / 22) * 0.52, l = 0.17 + r() * 0.14, q = 0.026 + r() * 0.016, p = sfB(y0, a, -0.012), out = Math.atan2(p[2], p[0]), m = mul(TIP, at(p[0], y0, p[2]), rY(-out), rZ(-0.10 - r() * 0.16), rY(r())); B.xf(m); B.use(C(['#8fdcf8', '#3f9fe6', '#4a6fe0', '#7f62dc', '#c4f1ff'][i % 5], 5, 0.62)); for (let k = 0; k < 6; k++) { const u = k / 6 * TAU, v = (k + 1) / 6 * TAU, A = [cos(u) * q, 0, sin(u) * q], D = [cos(v) * q, 0, sin(v) * q], s = 0.62 + 0.38 * abs(sin(k * 1.9 + i)); B.skin([{ p: [A, D], t: s }, { p: [[A[0] * 0.95, l * 0.74, A[2] * 0.95], [D[0] * 0.95, l * 0.74, D[2] * 0.95]], t: s }], { open: true, from: [0, l * 0.4, 0] }); B.skin([{ p: [[A[0] * 0.95, l * 0.74, A[2] * 0.95], [D[0] * 0.95, l * 0.74, D[2] * 0.95]], t: min(1, s + 0.18) }, { p: [[q * 0.12, l, 0], [q * 0.12, l, 0.0005]], t: 1 }], { open: true, from: [0, l * 0.4, 0] }); } }
      B.xf(TIP);
    }
    // legs, their hinge, and rubber feet
    B.use(L.leg); B.xf(null); const top = new T3.Vector3(0.128, 0.735, 0).applyMatrix4(TIP); for (const s of [-1, 1]) { const f = [0.43 * M, 0.012, s * 0.22 * M]; B.use(L.leg); B.tubeP([[top.x, top.y, s * 0.045 * M], f], [0.0075, 0.0060], 8, 1); B.use(C('#17181b', 5, 0.2)); B.ball(f[0], 0.014, f[2], 0.017, 0.014, 0.017, 8, 1); } B.xf(TIP); B.use(L.trim); B.box(0.026, 0.040, 0.13, at(0.134, 0.735, 0));
    // the strap, down the back
    B.use(L.strap); const st = []; for (let i = 0; i <= 12; i++) { const t = i / 12; st.push([-0.122 - 0.085 * sin(PI * t) ** 0.8, mix(0.76, 0.22, t), 0.03 * sin(t * PI * 2)]); } B.tubeP(st, 0.026, 8, 1, { flat: 0.30, nrm: [0, 0, 1] });
    if (L.towel) { const g = []; B.use(L.towel); for (let j = 0; j <= 7; j++) { const row = []; for (let i = 0; i <= 5; i++) { const p = sfB(0.765, -1.25 - 0.10 * i, 0.012), v = j / 7; row.push([p[0] + 0.012 * sin(i * 2.1 + v * 3), 0.772 - v * 0.30 - 0.010 * sin(i * 1.3), p[2] - 0.050 * sin(PI * min(1, v * 1.4) * 0.5) - 0.008 * sin(i * 2.6)]); } g.push(row); } B.sheet(g, 0.004, (rr, c) => 0.9 + 0.1 * (c % 2), undefined, 0.8, { from: [0, 0.6, 0] }); }
    if (L.tassel) for (const s of [-1, 1]) { const p = sfB(0.77, s * 0.7, 0.016); B.use(L.tassel); B.tubeP([[p[0], 0.79, p[2]], [p[0] + 0.012, 0.70, p[2] * 1.03]], 0.003, 6, 1); B.ball(p[0] + 0.012, 0.695, p[2] * 1.03, 0.010, 0.010, 0.010, 8, 1); B.tube([[0.60, p[0] + 0.014, 0.014, 0.014, 0.014, p[2] * 1.03], [0.69, p[0] + 0.012, 0.007, 0.007, 0.007, p[2] * 1.03]], 12, (a) => 0.8 + 0.3 * abs(sin(a * 5)), { cap0: 0.8, cap1: 1 }); }
    // irons, then a driver, a wood and a putter under their covers
    const rr = rng(7), IR = [[0.07, -0.06], [0.075, 0.01], [0.07, 0.07], [0.0, -0.075], [0.0, 0.075], [-0.02, -0.02]]; for (const [i, [a, b]] of IR.entries()) { const h = 0.05 + 0.028 * (i % 3) + rr() * 0.015, tl = (rr() - 0.5) * 0.12; B.xf(mul(TIP, at(a, hyL - 0.06, b), rX(tl), rZ((rr() - 0.5) * 0.08), rY(1.2 + (rr() - 0.5) * 0.9 + i * 0.35))); B.use(L.crystal || L.big ? L.trim : metal('#cfd5dc', 0.9)); B.tubeP([[0, 0, 0], [0, 0.06 + h, 0]], 0.0062, 7, 1); const y = 0.06 + h; B.skin([[0, 0.012], [0.012, 0.020], [0.038, 0.032], [0.060, 0.040], [0.072, 0.036], [0.078, 0.022]].map(([x, d]) => ({ p: [[x, y - 0.004 - x * 0.35, -0.004], [x, y + d - x * 0.35, 0.010], [x, y + d - 0.002 - x * 0.35, 0.014], [x, y - x * 0.35, 0.012]], t: [1, 1, 0.9, 0.6] })), { cap0: 1, cap1: 1 }); }
    const CV = [[-0.062, 0.062, 0.215, 1], [-0.066, -0.052, 0.175, 0.86], [0.028, 0.008, 0.155, 0.62]]; for (const [i, [a, b, h, s]] of CV.entries()) { B.xf(mul(TIP, at(a, hyL - 0.03, b), rX(b * 0.9), rZ(-a * 0.5), rY(i * 1.3), sc(s, 1, s)));
      const k = L.cover, sock = (r) => { B.use(r); B.tube(B.domed(B.smooth([[-0.03, 0, 0.026, 0.026, 0.026], [h * 0.35, 0, 0.030, 0.030, 0.030], [h * 0.52, 0.006, 0.046, 0.044, 0.040], [h * 0.75, 0.012, 0.060, 0.052, 0.046], [h * 0.92, 0.012, 0.050, 0.046, 0.042]], 3), 0, 0.028), NS(18), (aa, y) => y < h * 0.36 ? 0.8 + 0.2 * abs(sin(aa * 8)) : 1, { cap1: 1 }); };
      if (k === 'crystal') { sock(C('#3f8fe0', 5, 0.7)); for (let c = 0; c < 5; c++) { B.xf(mul(TIP, at(a, hyL + h - 0.03, b), rY(c * 1.3 + i), rZ(-0.55 * (c > 0)))); B.use(C(['#c4f1ff', '#5fb8ee', '#8f74e6'][c % 3], 5, 0.7)); for (let e = 0; e < 5; e++) { const u = e / 5 * TAU, v = (e + 1) / 5 * TAU, q = 0.013, l = c ? 0.055 : 0.085; B.skin([{ p: [[cos(u) * q, 0, sin(u) * q], [cos(v) * q, 0, sin(v) * q]], t: 0.7 + 0.3 * abs(sin(e * 2)) }, { p: [[0, l, 0], [0, l, 0.0004]], t: 1 }], { open: true, from: [0, l * 0.3, 0] }); } } }
      else { sock(hc); if (k === 'sock' || k === 'argyle') { B.use(k === 'argyle' ? C('#f0c64a', 0, 0) : L.trim); B.ball(0.012, h + 0.030, 0, 0.026, 0.024, 0.026, NS(14), (aa, y) => 0.8 + 0.3 * abs(sin(aa * 5 + y * 300))); } else if (k === 'royal') { B.use(metal('#f0c659', 0.95)); const g = []; for (let q = 0; q <= 20; q++) g.push(q / 20 * TAU); B.skin([[h + 0.010, 0.030], [h + 0.022, 0.032]].map(([y, r]) => ({ p: g.slice(0, 20).map((u) => [0.012 + cos(u) * r, y, sin(u) * r]), t: 1 }))); for (let q = 0; q < 5; q++) { const u = q / 5 * TAU; B.tubeP([[0.012 + cos(u) * 0.032, h + 0.018, sin(u) * 0.032], [0.012 + cos(u) * 0.037, h + 0.052, sin(u) * 0.037]], [0.009, 0.0022], 6, 1); B.ball(0.012 + cos(u) * 0.037, h + 0.056, sin(u) * 0.037, 0.005, 0.005, 0.005, 6, 1); } } else if (k === 'gold') { B.use(L.trim); B.ball(0.012, h + 0.022, 0, 0.014, 0.012, 0.014, 12, 1); } } }
    B.xf(null); const g = B.piece(null, true), isR = (r, key) => { for (const [k, v] of extra) if (v === r && k.startsWith(key)) return true; return false; }, inv = TIP.clone().invert(), v = new T3.Vector3(), kd = new Map(); g.material = mat.mat; g.matrixAutoUpdate = true;
    wrap(g.geometry, (x, y, z, r) => { let t = kd.get(r); if (t === undefined) kd.set(r, t = isR(r, BW) ? 0 : isR(r, PK) ? 1 : isR(r, HC) ? 2 : -1); if (t < 0) return null; v.set(x, y, z).applyMatrix4(inv); return t === 0 ? [round(v.x, v.z), sat((0.80 - v.y) / 0.78), 0] : t === 1 ? [clamp(0.5 - v.z / 0.175, 0.01, 0.99), sat((0.525 - v.y) / 0.41), 1] : [round(x, z), sat((hyL + 0.24 - v.y) / 0.24), 2]; });
    B.paint(); return { g, M, free() { const i = B.geos.indexOf(g.geometry); if (i >= 0) B.geos.splice(i, 1); g.geometry.dispose(); mat.free(); const j = LOOKS.indexOf(mat); if (j >= 0) LOOKS.splice(j, 1); } };
  }
  // --- beside the golfer: a couple of steps behind their back, clear of the line, on grass, and never on a green
  let bagNo = 0, bag = null, bagAt = null;
  const bagSpot = () => { const H = GAME.H, b = GS.ball, d = GAME.aimDir(), up = GAME.camera.aspect < 0.8; if (!H || !b) return null; const st = [[-2.15, 0.35], [-2.3, -0.5], [-1.95, 1.15]];
    for (const [s, f] of up ? [[-1.62, 1.35], [-1.75, 0.8]] : st) { const x = b.x - d.z * s + d.x * f, z = b.z + d.x * s + d.z * f, k = H.surf(x, z); if (k >= 5 || GAME.nearTrunk(x, z)) continue; const y = H.h(x, z), sl = max(abs(H.h(x + 0.3, z) - H.h(x - 0.3, z)), abs(H.h(x, z + 0.3) - H.h(x, z - 0.3))); if (abs(y - H.h(b.x, b.z)) > 0.55 || sl > 0.32) continue; return [x, y, z, d.x, d.z]; } return null; };
  function bagFrame(no) {
    if (no !== bagNo) { if (bag) { for (let i = GAME.gShadow.length - 1; i >= 0; i--) if (GAME.gShadow[i].userData.src === bag.g) { const q = GAME.gShadow[i]; q.parent.remove(q); GAME.gShadow.splice(i, 1); } GAME.scene.remove(bag.g); bag.free(); bag = null; } bagNo = no; if (no) { bag = makeBag(no); bag.g.visible = false; GAME.scene.add(bag.g); GAME.addShadow(bag.g); } bagAt = null; }
    if (!bag) return; const m = GS.mode, put1 = (m === 'aim' || m === 'swing') && !GS.sim, c = GAME.clubObj();
    if (put1) { const s = c.putter || GS.lie >= 5 ? null : bagSpot(); bagAt = s; if (s) { bag.g.position.set(s[0], s[1] - 0.012, s[2]); bag.g.rotation.y = Math.atan2(-s[4], s[3]) + PI * 0.72; bag.g.updateMatrixWorld(); } }
    bag.g.visible = !!bagAt && GAME.golfer.visible && (put1 || m === 'flight');
  }
  function bagThing(no) { const g = new T3.Group(), b = no ? makeBag(no) : null; if (b) { g.add(b.g); b.g.position.set(-0.17 * b.M, 0, 0); } return { g, free() { if (b) b.free(); }, draw(p, fit, yaw, thumb) { fit(24, 3.7, 1.15, no ? 0.56 : 0.2); g.rotation.y = -PI / 2 + 0.55 + yaw + (thumb ? 0 : p.t * 0.35); p.pod.scale.setScalar(0.6); p.blob.scale.setScalar(0.42); } }; }

  // ================================================================ TRAILS
  // The game keeps every point the ball has passed (120 a second) and draws a thin white line through them. A look draws a ribbon
  // and a spray of small things through the same points instead, for as long as the line would have stayed.
  const NR = TOUCH ? 700 : 1000, NP = TOUCH ? 600 : 1300, STEP = 3;
  // [ribbon half-width in pixels, how many points for each thing, its size in pixels, how far it strays]
  const TRAIL = [null, [1.3, 2, 9, 1.1], [6, 3, 17, 0.8], [1.2, 3, 13, 1.0], [1.1, 5, 17, 1.5], [1.1, 6, 21, 1.6], [17, 7, 58, 0.8], [1.1, 5, 16, 1.7], [9, 5, 13, 1.4], [13, 4, 13, 1.2], [10, 3, 11, 1.1]];
  const NOISE = 'float h1(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}float sg(float a,float b,float x){return clamp((x-a)/(b-a),0.,1.);}';
  const OUT_C = 'gl_FragColor=vec4(o.rgb,o.a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
  function makeTrail(no) {
    const T = TRAIL[no], U = { uNow: { value: 0 }, uTm: uT, uU: { value: 0.0012 }, uBuf: { value: 600 }, uW: { value: T[0] }, uSz: { value: T[2] }, uSt: { value: T[3] }, uM: { value: 1 }, uFly: { value: 1 }, uHead: { value: new T3.Vector3() } }, seed = rng(no * 131 + 7);
    const opt = { uniforms: U, transparent: true, depthWrite: false, side: T3.DoubleSide, blending: T3.CustomBlending, blendSrc: T3.OneFactor, blendDst: T3.OneMinusSrcAlphaFactor, blendEquation: T3.AddEquation, defines: { MODE: no } };
    // --- the ribbon
    const rg = new T3.BufferGeometry(), rp = new Float32Array(NR * 6), rn = new Float32Array(NR * 6), rq = new Float32Array(NR * 6), ix = new Uint16Array((NR - 1) * 6); for (let i = 0; i < NR - 1; i++) ix.set([i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2], i * 6);
    const A = (a, n) => { const b = new T3.BufferAttribute(a, n); b.setUsage(T3.DynamicDrawUsage); return b; }; rg.setAttribute('position', A(rp, 3)); rg.setAttribute('aN', A(rn, 3)); rg.setAttribute('aQ', A(rq, 3)); rg.setIndex(new T3.BufferAttribute(ix, 1)); rg.setDrawRange(0, 0);
    const rib = new T3.Mesh(rg, new T3.ShaderMaterial(Object.assign({}, opt, {
      vertexShader: ['attribute vec3 aN,aQ;uniform float uNow,uU,uW,uM;varying vec3 vQ;varying float vA;',
        'void main(){vec4 a=modelViewMatrix*vec4(position,1.),b=modelViewMatrix*vec4(aN,1.);float z=max(.05,-a.z);vec2 d=b.xy/max(.05,-b.z)-a.xy/z;float l=length(d);d=l>1e-6?d/l:vec2(1.,0.);',
        'float ag=max(0.,(uNow-aQ.y)/120.),w=uW*uU*z;', '#if MODE==10', 'w*=mix(1.,.16,smoothstep(0.,1.5,ag));', '#elif MODE==6', 'w*=mix(.45,1.15,smoothstep(0.,1.6,ag));', '#elif MODE==2', 'w*=mix(.4,1.1,smoothstep(0.,1.,ag));', '#elif MODE==9', 'w*=mix(.35,1.,smoothstep(0.,.25,ag));', '#endif',
        'a.xy+=vec2(-d.y,d.x)*aQ.x*w;vQ=vec3(aQ.x,aQ.z*uM,z);vA=ag;gl_Position=projectionMatrix*a;}'].join('\n'),
      fragmentShader: ['uniform float uTm;varying vec3 vQ;varying float vA;', NOISE, 'void main(){float v=vQ.x,e=1.-abs(v),u=vQ.y;vec3 c=vec3(1.);float a=0.,g=0.;',
        '#if MODE==1', 'c=mix(vec3(.20,.50,.05),vec3(.62,.86,.22),n2(vec2(u*3.,1.)));a=min(1.,e*2.)*.62;',
        '#elif MODE==2', 'float n=n2(vec2(u*1.1,v*1.4+uTm*.15))*.65+n2(vec2(u*3.1,v*2.6))*.35;a=smoothstep(.05,.75,e+(n-.5)*1.1)*(.34+.4*exp(-vA*1.3));c=mix(vec3(.62,.42,.22),vec3(.93,.78,.54),n);',
        '#elif MODE==3', 'a=min(1.,e*2.)*.5;c=vec3(1.,.97,.88);g=.1;',
        '#elif MODE==4', 'a=min(1.,e*2.)*.42;c=vec3(.95,.62,.25);',
        '#elif MODE==5', 'a=min(1.,e*2.)*.42;c=vec3(.97,.98,.92);',
        '#elif MODE==6', 'float n=n2(vec2(u*.35-uTm*.12,v*1.2))*.6+n2(vec2(u*1.2+uTm*.2,v*2.4+3.))*.4;a=smoothstep(.0,.95,e*(.55+n))*(.40+.28*exp(-vA*.5));c=mix(vec3(.62,.76,.90),vec3(.97,.99,1.),n);',
        '#elif MODE==7', 'a=min(1.,e*2.)*.30;c=vec3(.72,.85,.22);',
        '#elif MODE==8', 'float k=u*1.15,t=abs(fract(k)-.5)*2.,t2=abs(fract(k*2.3+.3)-.5)*2.,ed=.16+.62*pow(t,2.6)+.34*pow(t2,4.);float q=abs(v);a=smoothstep(ed,ed-.10,q)*.86;c=mix(vec3(.30,.68,.98),vec3(.96,1.,1.),smoothstep(ed*.95,0.,q));g=.12*smoothstep(.12,0.,q);a*=mix(1.,.8,smoothstep(1.,4.,vA));',
        '#elif MODE==9', 'float b=(v*.5+.5)*6.999,i=floor(b),f=fract(b);vec3 A=i<1.?vec3(.52,.13,.80):i<2.?vec3(.16,.20,.86):i<3.?vec3(.06,.55,.92):i<4.?vec3(.10,.72,.24):i<5.?vec3(1.,.84,.08):i<6.?vec3(1.,.42,.04):vec3(.92,.06,.10);c=A*(.92+.16*sin(f*3.14));a=.88*smoothstep(0.,.10,e);c+=.55*exp(-vA*7.);float sh=pow(.5+.5*sin(u*.5-uTm*2.2),24.);c+=sh*.35;',
        '#elif MODE==10', 'float k=clamp(vA/1.5,0.,1.);vec3 h=k<.18?mix(vec3(1.,.98,.88),vec3(1.,.76,.22),k/.18):k<.5?mix(vec3(1.,.76,.22),vec3(.98,.22,.34),(k-.18)/.32):mix(vec3(.98,.22,.34),vec3(.36,.30,.98),(k-.5)/.5);float n=n2(vec2(u*2.-uTm*4.,v*2.5));a=smoothstep(0.,mix(.35,.9,k),e)*mix(1.,.62,k)*mix(1.,.55+.6*n,sg(.1,.5,k)*(1.-sg(.8,1.,k)));c=mix(h,vec3(1.),smoothstep(.6,1.,e)*(1.-k)*.8);g=.55*(1.-k)*e+.12;',
        '#endif', 'vec4 o=vec4(c*a+c*g*a,a);if(o.a<.004)discard;' + OUT_C + '}'].join('\n') })));
    // --- the small things
    const pg = new T3.BufferGeometry(), pp = new Float32Array(NP * 3), ps = new Float32Array(NP * 4), pi = new Float32Array(NP); for (let i = 0; i < NP; i++) { ps[i * 4] = seed(); ps[i * 4 + 1] = seed(); ps[i * 4 + 2] = seed(); ps[i * 4 + 3] = seed(); pi[i] = i * T[1]; }
    pg.setAttribute('position', A(pp, 3)); pg.setAttribute('aS', new T3.BufferAttribute(ps, 4)); pg.setAttribute('aI', new T3.BufferAttribute(pi, 1)); pg.setDrawRange(0, 0);
    const pts = new T3.Points(pg, new T3.ShaderMaterial(Object.assign({}, opt, {
      vertexShader: ['attribute vec4 aS;attribute float aI;uniform float uNow,uU,uBuf,uSz,uSt,uTm,uFly;varying vec4 vS;varying float vA,vF;',
        'void main(){float ag=max(0.,(uNow-aI)/120.);vec4 p=modelViewMatrix*vec4(position,1.);float z=max(.05,-p.z),k=uU*z,sz=uSz*(.6+.8*aS.x);vec2 o=(aS.yz-.5)*2.;vF=1.;',
        '#if MODE==1', 'float t=min(ag,2.);o=o*(4.+t*16.)*uSt+vec2(0.,10.*t-26.*t*t);vF=1.-smoothstep(1.,2.,ag);',
        '#elif MODE==2', 'float t=min(ag,2.5);o=o*(4.+t*7.)+vec2(0.,t*5.);sz*=.6+t*1.0;vF=(1.-smoothstep(.5,2.4,ag))*.8;',
        '#elif MODE==3', 'o=o*11.*uSt*smoothstep(-.1,.5,ag);float w=.5+.5*sin(uTm*(1.5+aS.w*3.)+aS.x*40.);vF=mix(1.,w*w,smoothstep(.1,.6,ag));sz*=.5+.7*vF;',
        '#elif MODE==4', 'float a=aI*.045+uTm*.7+aS.w*1.2;o=vec2(cos(a),sin(a)*.8)*(9.+8.*aS.x)*uSt*smoothstep(0.,.6,ag)+vec2(sin(uTm+aS.w*20.)*3.,-min(ag,14.)*2.2);vF=1.-smoothstep(9.,14.,ag);',
        '#elif MODE==5', 'float t=min(ag,16.);o=o*(6.+t*2.6)*uSt+vec2(t*1.6+sin(uTm*.8+aS.w*20.)*4.,t*(1.4+aS.x*2.2)+cos(uTm*.6+aS.w*9.)*3.);vF=smoothstep(0.,.2,ag)*(1.-smoothstep(10.,16.,ag));',
        '#elif MODE==6', 'float t=min(ag,6.);o=o*(7.+t*3.)+vec2(sin(uTm*.3+aS.w*20.)*4.,0.);sz*=.7+t*.09;vF=.30*smoothstep(0.,.5,ag)*(1.-smoothstep(4.,9.,ag)*.6);',
        '#elif MODE==7', 'o=o*13.*uSt*smoothstep(0.,1.2,ag)+vec2(sin(uTm*(.5+aS.w)+aS.x*30.),cos(uTm*(.7+aS.x*.6)+aS.w*30.))*7.;float w=sin(uTm*(1.1+aS.w*1.6)+aS.y*40.);vF=mix(1.,smoothstep(-.3,.8,w),smoothstep(0.,.6,ag));',
        '#elif MODE==8', 'float t=min(ag,9.);o=o*(8.+t*2.)*uSt+vec2(sin(uTm*.9+aS.w*20.)*3.,-t*(2.+3.*aS.x));vF=1.-smoothstep(5.,9.,ag);',
        '#elif MODE==9', 'o=o*(12.+10.*aS.w)*uSt;float w=.5+.5*sin(uTm*(2.+aS.w*3.)+aS.x*40.);vF=mix(1.,w*w*step(.55,aS.x),smoothstep(.2,1.4,ag));sz*=.5+.6*vF;',
        '#elif MODE==10', 'float t=min(ag,2.2);o=o*(3.+t*13.)*uSt+vec2(0.,-t*t*3.);float w=.5+.5*sin(uTm*(2.+aS.w*3.)+aS.x*40.);vF=mix(1.,.75*w*w*step(.6,aS.x),smoothstep(.5,1.9,ag));sz*=.5+.7*vF;',
        '#endif', 'p.xy+=o*k;vS=aS;vA=ag;gl_Position=projectionMatrix*p;float px=sz*uU*uBuf*projectionMatrix[1][1]*.5;gl_PointSize=vF<.01?0.:max(1.5,px);if(vF<.01)gl_Position=vec4(2.,2.,2.,1.);}'].join('\n'),
      fragmentShader: ['uniform float uTm;varying vec4 vS;varying float vA,vF;', NOISE, 'float st(vec2 p){p=abs(p);return clamp(max(0.,1.-length(p)*2.2)*1.2+max(0.,1.-p.x-p.y*8.)+max(0.,1.-p.y-p.x*8.),0.,1.);}',
        'void main(){vec2 q=vec2(gl_PointCoord.x,1.-gl_PointCoord.y)*2.-1.;float r=length(q);vec3 c=vec3(1.);float a=0.,g=0.;float ro=vS.w*6.283;',
        '#if MODE==1', 'ro+=vA*(vS.x-.5)*14.;q=mat2(cos(ro),-sin(ro),sin(ro),cos(ro))*q;q.x+=q.y*q.y*.25;a=smoothstep(.24,.12,abs(q.x)/max(.02,1.-q.y*q.y))*step(abs(q.y),1.);c=mix(vec3(.10,.34,.03),vec3(.50,.80,.14),vS.z)*(.85+.3*step(0.,q.x));',
        '#elif MODE==2', 'float n=n2(q*2.+vS.xy*20.);a=smoothstep(1.,.15,r+(n-.5)*.7)*.55;c=mix(vec3(.60,.42,.22),vec3(.92,.77,.52),n);',
        '#elif MODE==3', 'a=st(q);c=vS.z<.5?vec3(1.,.97,.86):vS.z<.75?vec3(1.,.82,.50):vec3(.80,.92,1.);g=.7;',
        '#elif MODE==4', 'ro+=uTm*(.6+vS.x);q=mat2(cos(ro),-sin(ro),sin(ro),cos(ro))*q;q.x/=max(.22,abs(sin(uTm*(1.2+vS.z)+vS.y*20.)));float w=.62*(1.-q.y*q.y)*(1.-.35*q.y);a=smoothstep(w,w-.12,abs(q.x))*step(abs(q.y),.98);c=vS.z<.3?vec3(.80,.16,.05):vS.z<.6?vec3(.95,.45,.06):vS.z<.85?vec3(.96,.70,.12):vec3(.45,.55,.12);c*=1.-.35*smoothstep(.07,.0,abs(q.x))-.18*smoothstep(.5,.9,fract(q.y*4.+abs(q.x)*2.));',
        '#elif MODE==5', 'ro=(vS.w-.5)*.9+sin(uTm*.7+vS.x*20.)*.3;q=mat2(cos(ro),-sin(ro),sin(ro),cos(ro))*q;vec2 h=q-vec2(0.,.35);float l=length(h),an=atan(h.x,h.y);float ray=smoothstep(.55,.95,cos(an*13.))*step(abs(an),2.0);a=ray*smoothstep(.62,.5,l)*.9+smoothstep(.62,.35,l)*step(abs(an),2.0)*.22;a=max(a,smoothstep(.05,.02,abs(q.x))*step(-.75,q.y)*step(q.y,.35)*.85);float sd=smoothstep(.13,.09,length((q-vec2(0.,-.78))*vec2(1.5,.7)));c=mix(vec3(1.),vec3(.45,.30,.14),sd);a=max(a,sd);',
        '#elif MODE==6', 'float n=n2(q*1.6+vS.xy*20.+uTm*.1);a=smoothstep(1.,0.,r+(n-.5)*.6);a*=a;c=vec3(.90,.95,1.);',
        '#elif MODE==7', 'a=smoothstep(.22,.10,r);g=exp(-r*3.6)*.9;c=mix(vec3(.80,1.,.20),vec3(1.,.86,.25),vS.z);a=max(a,g*.35);g*=1.6;',
        '#elif MODE==8', 'ro+=uTm*(vS.x-.5);float an=atan(q.y,q.x)+ro,s=abs(mod(an,1.0472)-.5236),x=r*cos(.5236-s),y=r*sin(.5236-s);a=smoothstep(.10,.03,y)*step(x,.95);a=max(a,smoothstep(.09,.03,abs(y-abs(x-.62)*.9))*step(.4,x)*step(x,.62));a=max(a,smoothstep(.09,.03,abs(y-abs(x-.36)*.9))*step(.2,x)*step(x,.36));c=mix(vec3(.72,.92,1.),vec3(1.),vS.z);a*=.95;',
        '#elif MODE==9', 'a=st(q);vec3 h=clamp(abs(mod(vS.z*6.+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.);c=mix(h,vec3(1.),.55);g=.7;',
        '#elif MODE==10', 'a=vS.x>.6?st(q):smoothstep(.55,.1,r);c=mix(vec3(1.,.80,.30),vA<1.?vec3(1.,.35,.20):vec3(.60,.62,1.),sg(.1,.9,vA));g=.8;',
        '#endif', 'a*=vF;vec4 o=vec4(c*a*(1.+g),a);if(o.a<.004)discard;' + OUT_C + '}'].join('\n') })));
    // --- the comet's head
    const g = new T3.Group(); rib.frustumCulled = pts.frustumCulled = false; rib.renderOrder = 3; pts.renderOrder = 4; g.add(rib, pts); g.matrixAutoUpdate = false; let hd = null;
    if (no === 10) { const hg = new T3.BufferGeometry(); hg.setAttribute('position', new T3.BufferAttribute(new Float32Array(3), 3)); hd = new T3.Points(hg, new T3.ShaderMaterial({ uniforms: Object.assign({ uK: { value: 0 } }, U), transparent: true, depthWrite: false, blending: T3.CustomBlending, blendSrc: T3.OneFactor, blendDst: T3.OneMinusSrcAlphaFactor,
      vertexShader: 'uniform float uU,uBuf,uK;void main(){vec4 p=modelViewMatrix*vec4(position,1.);float z=max(.05,-p.z);p.xyz*=1.-min(.3,10.*uU);gl_Position=projectionMatrix*p;gl_PointSize=uK<.01?0.:120.*uU*uBuf*projectionMatrix[1][1]*.5*z/max(.05,-p.z);}',
      fragmentShader: 'uniform float uTm,uK;void main(){vec2 q=gl_PointCoord*2.-1.;float r=length(q),a=uTm*.7;q=mat2(cos(a),-sin(a),sin(a),cos(a))*q;vec2 p=abs(q);float b=exp(-r*5.)*1.1+max(0.,1.-p.x*1.1-p.y*16.)*.9+max(0.,1.-p.y*1.1-p.x*16.)*.9;vec2 d=abs(vec2(q.x+q.y,q.x-q.y))*.7071;b+=max(0.,.6-d.x-d.y*14.)*.8+max(0.,.6-d.y-d.x*14.)*.8;b*=smoothstep(1.,.7,r)*uK;float al=min(1.,b)*.85;gl_FragColor=vec4(mix(vec3(1.,.62,.18),vec3(1.,.98,.9),min(1.,b))*(al+b*.35),al);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' })); hd.frustumCulled = false; hd.renderOrder = 5; g.add(hd); }
    let done = 0, m = 0, s = 0, np = 0;
    return { g, U, reset() { done = m = s = np = 0; U.uNow.value = 0; if (hd) hd.material.uniforms.uK.value = 0; rg.setDrawRange(0, 0); pg.setDrawRange(0, 0); },
      // P: the points so far (x, y, z), n: how many
      feed(P, n, dt) {
        if (n < done) this.reset(); const grew = n > done; if (grew) { U.uNow.value = n; } else U.uNow.value += dt * 120;
        if (hd) { const k = hd.material.uniforms.uK; const z = max(0, n - 7) * 3, w = n * 3 - 3, v = grew && n > 7 ? hyp(P[w] - P[z], P[w + 1] - P[z + 1], P[w + 2] - P[z + 2]) * 20 : 0, to = sat((v - 7) / 14); k.value += clamp(to - k.value, -dt * 2.5, dt * 8 + 0.02);      // (it fades as the ball slows, so you can see where it rolls)
         if (dt === 0) k.value = 1; if (n) { hd.geometry.attributes.position.array.set(P.subarray(n * 3 - 3, n * 3)); hd.geometry.attributes.position.needsUpdate = true; } }
        if (!grew || n < 2) return; const m0 = m; const put = (i, k) => { const q = min(n - 1, k), a = q * 3, b = min(n - 1, q + 2) * 3, c0 = q > n - 3 ? max(0, q - 2) * 3 : -1; for (let e = 0; e < 2; e++) { const o = (i * 2 + e) * 3; for (let w = 0; w < 3; w++) { rp[o + w] = P[a + w]; rn[o + w] = c0 >= 0 ? P[a + w] * 2 - P[c0 + w] : P[b + w]; } rq[o] = e ? 1 : -1; rq[o + 1] = q; rq[o + 2] = s; } };
        const dst = (a, b) => hyp(P[a * 3] - P[b * 3], P[a * 3 + 1] - P[b * 3 + 1], P[a * 3 + 2] - P[b * 3 + 2]);
        while (m * STEP < n - 1 && m < NR - 1) { const k = m * STEP; if (m) s += dst(k, k - STEP); put(m, k); m++; } const keep = s; s += m ? dst(n - 1, (m - 1) * STEP) : 0; put(m, n - 1); s = keep;
        const from = max(0, m0 - 1) * 6, cnt = (m + 1) * 6 - from; for (const k of ['position', 'aN', 'aQ']) { const t = rg.attributes[k]; t.clearUpdateRanges(); t.addUpdateRange(from, cnt); t.needsUpdate = true; } rg.setDrawRange(0, m * 6);
        const p0 = np; while (np * T[1] < n && np < NP) { const k = np * T[1] * 3; pp[np * 3] = P[k]; pp[np * 3 + 1] = P[k + 1]; pp[np * 3 + 2] = P[k + 2]; np++; } if (np > p0) { const t = pg.attributes.position; t.clearUpdateRanges(); t.addUpdateRange(p0 * 3, (np - p0) * 3); t.needsUpdate = true; pg.setDrawRange(0, np); }
        done = n; },
      free() { rg.dispose(); pg.dispose(); rib.material.dispose(); pts.material.dispose(); if (hd) { hd.geometry.dispose(); hd.material.dispose(); } if (g.parent) g.parent.remove(g); } };
  }
  let trNo = 0, tr = null; const bufV = new T3.Vector2();
  function trailFrame(no, dt) {
    if (no !== trNo) { if (tr) tr.free(); tr = null; trNo = no; GAME.trail.visible = !no; if (no) { tr = makeTrail(no); GAME.scene.add(tr.g); } }
    if (!tr) return; const n = GAME.trailGeo.drawRange.count, c = GAME.camera; GAME.renderer.getDrawingBufferSize(bufV); tr.U.uBuf.value = bufV.y; tr.U.uU.value = 2 * Math.tan(c.fov * PI / 360) / max(320, min(innerHeight, 900)) * (innerHeight < 500 ? 0.85 : 1);
    tr.g.visible = n > 1; tr.feed(GAME.trailGeo.attributes.position.array, Number.isFinite(n) ? n : 0, dt);
  }
  // --- in the Locker: a small shot over the turf, again and again
  function trailThing(no) {
    const g = new T3.Group(), k = no ? makeTrail(no) : null, N = 300, P = new Float32Array(N * 3), bg = new T3.SphereGeometry(0.030, 20, 14), b = new T3.Mesh(bg, GAME.ball0); let ln = null;
    for (let i = 0; i < N; i++) { const t = i / (N - 1), h = 4 * t * (1 - t); P[i * 3] = mix(-0.62, 0.62, t); P[i * 3 + 1] = 0.05 + h * 0.78 * (1 + 0.16 * (t - 0.5)); P[i * 3 + 2] = 0.10 * sin(t * PI) - 0.05; } g.add(b); if (k) { k.U.uM.value = 26; g.add(k.g); } else { const lg = new T3.BufferGeometry(); lg.setAttribute('position', new T3.BufferAttribute(P, 3)); ln = new T3.Line(lg, new T3.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8 })); g.add(ln); }
    let was = 0; return { g, free() { if (k) k.free(); bg.dispose(); if (ln) { ln.geometry.dispose(); ln.material.dispose(); } }, draw(p, fit, yaw, thumb, dt) {
      fit(24, 3.5, 0.72, 0.42); g.rotation.y = yaw * 0.9; const T = 6.2, t = thumb ? 0 : p.t % T, f = thumb ? 0.86 : min(1, t / 2.3), n = max(2, floor(f * N)); if (thumb || t < was) { if (k) k.reset(); } was = t; const q = (n - 1) * 3; b.position.set(P[q], P[q + 1], P[q + 2]);
      if (k) { p.R.getDrawingBufferSize(bufV); k.U.uBuf.value = bufV.y; k.U.uU.value = 2 * Math.tan(p.cam.fov * PI / 360) / 420; k.feed(P, n, dt); if (thumb) k.U.uNow.value = n; } else ln.geometry.setDrawRange(0, n); p.pod.scale.setScalar(0.66); p.blob.visible = false; } };
  }

  // ================================================================ WHAT IS WORN, AND WHEN
  let trying = null;      // the Locker's preview, while it is open
  const mine = () => { const L = GS.round && GS.round.local; return !L || L.cur === 0; };      // in a local match the looks are player 1's
  const worn = () => trying || (KIT && mine() ? KIT.worn() : {});
  LK.dress = () => { const k = worn(), ward = GS.mode === 'ward' && !trying, was = on * 100 + cno; clubs(ward ? 0 : k.clubs | 0); const ok = outfit(ward ? 0 : k.outfit | 0); if (was !== on * 100 + cno) GAME.golferPose(poseNow, kindNow); return ok; };      // (new pieces take up the pose the golfer is in)
  LK.plain = () => { if (KIT && KIT.worn().outfit) KIT.wear('outfit', 0); };      // something picked in Wardrobe: that is what you want to wear now
  LK.frame = (dt) => { if (trying) return; const k = worn(); ballFrame(k.ball | 0, dt); trailFrame(k.trail | 0, dt); bagFrame(k.bag | 0); };

  // ================================================================ THE LOCKER'S PREVIEW
  // The golfer is the game's own, borrowed for each picture (the title screen never shows it) and put straight back.
  let S = null;
  const turf = (r, n = 48) => { const g = new T3.CircleGeometry(r, n, 0, TAU); g.rotateX(-PI / 2); return g; };
  const stage = {
    thumbYaw: 0.35, sway: { clubs: 0.55, trail: 0.4 },
    setup(r) {
      r.toneMapping = T3.ACESFilmicToneMapping; r.toneMappingExposure = 1.0;
      const s = new T3.Scene(), cam = new T3.PerspectiveCamera(28, 1, 0.01, 40), sun = new T3.DirectionalLight(0xfff0d8, 3.0); sun.position.set(-1.6, 2.6, 2.6); const sky = new T3.HemisphereLight(0xcfe2ee, 0x6d7a4c, 1.9); s.add(sky, sun);
      const cv = document.createElement('canvas'); cv.width = cv.height = 512; const x = cv.getContext('2d'), rr = rng(17); x.fillStyle = '#3f7f33'; x.fillRect(0, 0, 512, 512); for (let i = 0; i < 8; i++) if (i % 2) { x.fillStyle = '#4b8f3a'; x.fillRect(i * 64, 0, 64, 512); } for (let i = 0; i < 9000; i++) { x.strokeStyle = rr() < 0.5 ? 'rgba(30,70,25,.35)' : 'rgba(150,200,95,.28)'; const a = rr() * 512, b = rr() * 512; x.beginPath(); x.moveTo(a, b); x.lineTo(a + rr() * 4 - 2, b - 3 - rr() * 4); x.stroke(); }
      const tex = new T3.CanvasTexture(cv); tex.colorSpace = T3.SRGBColorSpace; tex.anisotropy = 8;
      const pod = new T3.Group(), top = new T3.Mesh(turf(1), new T3.MeshLambertMaterial({ map: tex })), side = new T3.Mesh(new T3.CylinderGeometry(1, 0.985, 0.07, 48, 1, true), new T3.MeshLambertMaterial({ color: 0x5b4027 })), rim = new T3.Mesh(new T3.TorusGeometry(0.992, 0.014, 8, 64), new T3.MeshLambertMaterial({ color: 0x33682a })); side.position.y = -0.04; rim.rotation.x = PI / 2; rim.position.y = -0.006; pod.add(top, side, rim);
      const sh = document.createElement('canvas'); sh.width = sh.height = 64; const z = sh.getContext('2d'), g = z.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(6,20,8,.62)'); g.addColorStop(0.55, 'rgba(6,20,8,.3)'); g.addColorStop(1, 'rgba(6,20,8,0)'); z.fillStyle = g; z.fillRect(0, 0, 64, 64);
      const blob = new T3.Mesh(turf(1), new T3.MeshBasicMaterial({ map: new T3.CanvasTexture(sh), transparent: true, depthWrite: false })); blob.position.y = 0.004;
      s.add(pod, blob); S = { R: r, s, sun, sky, cam, pod, blob, it: null, slot: '', t: 0, last: 0 }; void 0;
    },
    show(k, slot) {
      const p = S; if (p.it) { p.s.remove(p.it.g); p.it.free(); p.it = null; } p.slot = slot; p.no = k[slot] | 0; trying = k; p.t = 0;
      if (GAME.golfer.userData.close) GAME.golfer.userData.close(); if (slot === 'outfit') GAME.dressGolfer();
      if (slot === 'ball') p.it = ballThing(p.no); else if (slot === 'clubs') p.it = clubThing(p.no); else if (slot === 'bag') p.it = bagThing(p.no); else if (slot === 'trail') p.it = trailThing(p.no); if (p.it) p.s.add(p.it.g);
    },
    draw(r, slot, yaw, aspect, thumb) {
      const p = S, c = p.cam, G = GAME.golfer, n = performance.now(), dt = thumb ? 0 : min(0.05, (n - (p.last || n)) / 1000); if (!thumb) p.last = n; p.t += dt * (CALM ? 0.3 : 1); still = thumb ? 1.3 : null; p.sun.intensity = slot === 'ball' ? 2.1 : slot === 'clubs' ? 2.0 : 3.0; p.sky.intensity = slot === 'clubs' ? 1.2 : 1.9; r.setClearColor(0, 0);
      const fit = (fov, d, h, y, x = 0) => { c.fov = min(80, 2 * Math.atan(Math.tan(fov * PI / 360) / max(0.5, min(1, aspect))) * 180 / PI); c.aspect = aspect; c.position.set(x, h, d); c.lookAt(0, y, 0); c.updateProjectionMatrix(); };
      const borrow = (place, seen) => { const o = [G.position.clone(), G.rotation.y, G.visible, G.scale.x], vis = G.children.map((m) => m.visible); place(); G.scale.setScalar(1); G.visible = true; if (seen) G.children.forEach((m) => { m.visible = m.visible && seen(m); }); p.s.add(G); try { r.render(p.s, c); } finally { GAME.scene.add(G); G.position.copy(o[0]); G.rotation.y = o[1]; G.visible = o[2]; G.scale.setScalar(o[3]); G.children.forEach((m, i) => { m.visible = vis[i]; }); } };
      p.pod.visible = p.blob.visible = true; p.pod.rotation.y = yaw * 1.0; p.pod.scale.setScalar(0.72); p.blob.scale.setScalar(0.5);
      if (slot === 'outfit') {
        // stand at the ball, swing, hold the finish for a good look, and set up again
        const T = 8.6, t = thumb ? 4 : (p.t + 2.4) % T; let a = 2.5; if (t < 0.9) a = -2.35 * ease(t / 0.9); else if (t < 1.35) a = mix(-2.35, 2.5, ((t - 0.9) / 0.45) ** 1.5); else if (t > 7.0) a = t < 7.7 ? 2.5 * (1 - ease((t - 7.0) / 0.7)) : 0;
        fit(thumb ? 23 : 25, 4.9, 1.35, 0.93); borrow(() => { GAME.golferPose(a, 'iron'); G.position.set(0, 0, 0); const f = ease((a + 0.2) / 2.2), q = yaw + mix(-PI / 2, PI - 0.55, f); G.rotation.y = q; const ox = 0.30 * (1 - f), m = 0.05; G.position.set(-cos(q) * ox - m * sin(q) * 0, 0, sin(q) * ox); });
      } else { p.it.draw(p, fit, yaw, thumb, dt); r.render(p.s, c); }
      still = null;
    },
    free() { const p = S; if (p) { if (p.it) p.it.free(); p.s.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material && o.material.map) o.material.map.dispose(); if (o.material) o.material.dispose(); }); } S = null; trying = null; GAME.dressGolfer(); }
  };

  // ---------------------------------------------------------------- words
  const DESC = {
    outfit: ['Cream, navy and a thin line of red. It never looks wrong.', 'Mint and white, with sunglasses and nothing on top.', 'Cable knit, a flat cap and grey trousers.', 'Yellow, waterproof, red boots. The drops are already on it.', 'Red hoops all the way down, and a cap to match.', 'Baggy tartan breeches, diamond socks and a bonnet with a pompom.', 'The sun goes down across your shirt.', 'Rust and gold diamonds, a tweedy cap and a scarf.', 'A straw hat, with a sweater tied round your shoulders.', 'Loud stripes, a crest on the pocket and a flat straw hat.', 'Flowers on the shirt, flowers on the hat, flowers round your neck.', 'Tweed all over, a bow tie, a watch chain and a fine moustache.', 'Black, with blue and pink lines that light up and run.', 'Stars that twinkle, a moon on your back and a long scarf.', 'A golden jacket, a laurel wreath and the medal to go with them.'],
    ball: ['White until the light catches it, then pink, blue and green.', 'A little sun on each side.', 'Mown stripes and a flag. Good luck finding it.', 'Small white clouds, all the way round.', 'A seashell above and waves below.', 'Borrowed from the practice range. Scuffs included.', 'White on top, red below, a star in the middle.', 'Six colours of dots, so you can see it spin.', 'A yellow moon and a sky full of stars.', 'Gold in every dimple, with a crown on it.', 'Ice blue with a snowflake, and it glitters.', 'Glows bright green, with a black bolt.', 'Dark marble, with bright veins that pulse.', 'No dimples. It’s cut like a jewel and flashes every colour.', 'Black rock, cracked open and still burning inside.'],
    clubs: ['Red, white and blue. Everybody’s first clubs.', 'Brushed steel heads on stepped steel shafts.', 'Polished wood, brass plates and leather grips.', 'Steel heated till it turned blue.', 'Hammered by hand, going green at the edges.', 'Old, dark and covered in scrollwork.', 'A square driver, with colours like oil on water.', 'Gold and black, with white grips.', 'Woven black, with red lights running through it.', 'Mirror bright, gold trimmed, and it glitters.'],
    bag: ['Plain canvas with leather bands. It has been everywhere.', 'Light, green, with a water bottle in the side.', 'Navy with white piping and a red towel.', 'Stitched brown leather, brass buckles and wooden legs.', 'Deckchair stripes, top to bottom.', 'Red tartan, with diamond covers on the clubs.', 'Black quilting, gold on every edge.', 'Woven black, with orange lines that light up.', 'Grown, not sewn. Blue crystals from top to bottom.', 'White and purple, gold all over, and bigger than yours.'],
    trail: ['You did hit a lot of grass.', 'A puff of sand, all the way to the flag.', 'Small warm sparks that fade as they hang.', 'Autumn leaves, turning round the line.', 'They drift off on the wind. Make a wish.', 'A soft white cloud with your ball at the front.', 'Fireflies come out and follow it.', 'Snowflakes that fall where the ball has been.', 'A whole rainbow, tee to green.', 'Your ball is a star now. The tail is on fire.']
  };
  const ES = {
    'Outfits': 'Trajes', 'Your Wardrobe': 'Tu armario', 'What you picked in Wardrobe.': 'Lo que elegiste en Wardrobe.', 'Balls': 'Bolas', 'Plain ball': 'Bola sencilla', 'White, with dimples.': 'Blanca, con hoyuelos.', 'Clubs': 'Palos', 'Plain clubs': 'Palos sencillos', 'Steel, graphite and a black driver.': 'Acero, grafito y un driver negro.', 'Bags': 'Bolsas', 'No bag': 'Sin bolsa', 'Somebody else is carrying it.': 'La lleva otra persona.', 'Trails': 'Estelas', 'White line': 'Línea blanca', 'A thin white line behind the ball.': 'Una línea blanca y fina detrás de la bola.',
    'Classic Polo': 'Polo clásico', 'Plain Visor Set': 'Conjunto con visera', 'Navy Sweater': 'Jersey azul marino', 'Rain Jacket': 'Chubasquero', 'Striped Polo': 'Polo a rayas', 'Tartan Set': 'Conjunto de tartán', 'Sunset Polo': 'Polo atardecer', 'Autumn Vest': 'Chaleco de otoño', 'Summer Whites': 'Blanco de verano', 'Links Blazer': 'Americana de rayas', 'Tropical Set': 'Conjunto tropical', 'Clubhouse Set': 'Conjunto de casa club', 'Neon Pro Set': 'Conjunto neón', 'Twilight Set': 'Conjunto crepúsculo', 'Golden Champion Set': 'Conjunto de campeón dorado',
    'Pearl White': 'Blanco perla', 'Sunny Yellow': 'Amarillo sol', 'Fairway Green': 'Verde calle', 'Sky Blue': 'Azul cielo', 'Coral Pink': 'Rosa coral', 'Range Orange': 'Naranja de prácticas', 'Two-Tone Ball': 'Bola bicolor', 'Dotted Ball': 'Bola de lunares', 'Midnight Navy': 'Azul medianoche', 'Gold Dimple': 'Hoyuelos de oro', 'Frost Ball': 'Bola de escarcha', 'Neon Lime': 'Lima neón', 'Marble Glow': 'Mármol brillante', 'Prism Ball': 'Bola prisma', 'Meteor Ball': 'Bola meteoro',
    'Starter Set': 'Juego de principiante', 'Steel Set': 'Juego de acero', 'Wood Set': 'Juego de madera', 'Blue Steel Set': 'Juego de acero azul', 'Copper Set': 'Juego de cobre', 'Bronze Set': 'Juego de bronce', 'Titanium Set': 'Juego de titanio', 'Gold Set': 'Juego de oro', 'Carbon Pro Set': 'Juego de carbono', 'Platinum Tour Set': 'Juego de platino',
    'Canvas Bag': 'Bolsa de lona', 'Green Carry Bag': 'Bolsa verde', 'Navy Bag': 'Bolsa azul marino', 'Leather Bag': 'Bolsa de cuero', 'Striped Bag': 'Bolsa de rayas', 'Tartan Bag': 'Bolsa de tartán', 'Gold Trim Bag': 'Bolsa con oro', 'Carbon Bag': 'Bolsa de carbono', 'Crystal Bag': 'Bolsa de cristal', 'Royal Tour Bag': 'Bolsa real',
    'Grass Clippings': 'Briznas de hierba', 'Dust Line': 'Línea de polvo', 'Soft Sparkle': 'Destello suave', 'Leaf Swirl': 'Remolino de hojas', 'Dandelion Seeds': 'Semillas de diente de león', 'Mist Trail': 'Rastro de niebla', 'Firefly Line': 'Línea de luciérnagas', 'Frost Wake': 'Estela de escarcha', 'Rainbow Arc': 'Arcoíris', 'Comet Arc': 'Cometa'
  };
  const ESD = {
    outfit: ['Crema, azul marino y una línea roja fina. Siempre queda bien.', 'Menta y blanco, con gafas de sol y nada en la coronilla.', 'Punto de ochos, gorra plana y pantalón gris.', 'Amarillo, impermeable y con botas rojas. Las gotas ya vienen puestas.', 'Rayas rojas de arriba abajo, con gorra a juego.', 'Bombachos de tartán, calcetines de rombos y una boina con pompón.', 'El sol se pone en tu camiseta.', 'Rombos cobrizos y dorados, gorra de lana y bufanda.', 'Sombrero de paja y un jersey atado a los hombros.', 'Rayas llamativas, escudo en el bolsillo y canotier.', 'Flores en la camisa, flores en el gorro y flores al cuello.', 'Tweed de pies a cabeza, pajarita, reloj de cadena y un buen bigote.', 'Negro, con líneas azules y rosas que se encienden y corren.', 'Estrellas que parpadean, una luna en la espalda y una bufanda larga.', 'Chaqueta dorada, corona de laurel y la medalla que las acompaña.'],
    ball: ['Blanca hasta que le da la luz; luego rosa, azul y verde.', 'Un pequeño sol a cada lado.', 'Césped a rayas y una bandera. Suerte para encontrarla.', 'Nubecitas blancas por todas partes.', 'Una concha arriba y olas abajo.', 'Prestada del campo de prácticas. Rasguños incluidos.', 'Blanca arriba, roja abajo y una estrella en medio.', 'Lunares de seis colores, para que la veas girar.', 'Una luna amarilla y un cielo lleno de estrellas.', 'Oro en cada hoyuelo, con una corona.', 'Azul hielo, con un copo de nieve, y destella.', 'Brilla en verde vivo, con un rayo negro.', 'Mármol oscuro con vetas brillantes que laten.', 'Sin hoyuelos. Está tallada como una joya y destella en todos los colores.', 'Roca negra, agrietada y aún ardiendo por dentro.'],
    clubs: ['Rojo, blanco y azul. Los primeros palos de todos.', 'Cabezas de acero cepillado en varillas de acero.', 'Madera pulida, placas de latón y puños de cuero.', 'Acero calentado hasta volverse azul.', 'Martillado a mano, con los bordes ya verdes.', 'Antiguo, oscuro y lleno de filigranas.', 'Un driver cuadrado, con colores de aceite sobre agua.', 'Oro y negro, con puños blancos.', 'Negro trenzado, recorrido por luces rojas.', 'Brillo de espejo, bordes de oro y destellos.'],
    bag: ['Lona sencilla con tiras de cuero. Ha estado en todas partes.', 'Ligera, verde y con una botella de agua al lado.', 'Azul marino, con ribetes blancos y una toalla roja.', 'Cuero marrón cosido, hebillas de latón y patas de madera.', 'Rayas de tumbona, de arriba abajo.', 'Tartán rojo, con fundas de rombos en los palos.', 'Acolchado negro, con oro en todos los bordes.', 'Negro trenzado, con líneas naranjas que se encienden.', 'Crecida, no cosida. Cristales azules de arriba abajo.', 'Blanca y morada, toda de oro y más grande que la tuya.'],
    trail: ['La verdad es que le diste a mucha hierba.', 'Una nube de arena hasta la bandera.', 'Chispas cálidas que se apagan en el aire.', 'Hojas de otoño que giran alrededor de la línea.', 'Se van con el viento. Pide un deseo.', 'Una nube blanca y suave, con tu bola delante.', 'Las luciérnagas salen y la siguen.', 'Copos de nieve que caen por donde pasó la bola.', 'Un arcoíris entero, del tee al green.', 'Tu bola ahora es una estrella. La cola está en llamas.']
  };
  for (const s in DESC) DESC[s].forEach((d, i) => { ES[d] = ESD[s][i]; });
  KIT = BackRoomLockerKit.create({
    game: 'fairwild', store: 'fairwild-locker', THREE: () => T3, stage, desc: DESC, es: ES, changed() { if (KIT) { GAME.dressGolfer(); } },
    slots: [
      { id: 'outfit', key: 'o', label: 'Outfits', plain: 'Your Wardrobe', plainDesc: 'What you picked in Wardrobe.' },
      { id: 'ball', key: 'b', label: 'Balls', plain: 'Plain ball', plainDesc: 'White, with dimples.' },
      { id: 'clubs', key: 'c', label: 'Clubs', plain: 'Plain clubs', plainDesc: 'Steel, graphite and a black driver.' },
      { id: 'bag', key: 'g', label: 'Bags', plain: 'No bag', plainDesc: 'Somebody else is carrying it.' },
      { id: 'trail', key: 't', label: 'Trails', plain: 'White line', plainDesc: 'A thin white line behind the ball.' }
    ],
    theme: { title: "'Fraunces',Georgia,serif", font: "'Barlow',system-ui,sans-serif", bg: 'rgba(8,24,17,.9)', panel: '#12291f', tile: '#1b3629', ink: '#f7f4ea', dim: '#b9c9bd', line: 'rgba(247,244,234,.16)', acc: '#e8b84a', 'acc-ink': '#1d1a10', r: '10px', stage: 'linear-gradient(#7fb0d6,#cfe0e2 58%,#dfe6d2)' },
    button(open) { const n = document.getElementById('tHelp'), b = document.createElement('button'); b.type = 'button'; b.id = 'lockBtn'; b.className = 'btn'; b.textContent = 'Locker'; b.addEventListener('click', open); n.before(b); return b; }
  });
  LK.kit = KIT; GAME.dressGolfer(); if (navigator.webdriver) LK.__t = { stage };
})();
