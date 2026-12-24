/*
 * Drawing the sports games' looks: used by the locker.js of Fastbreak, Blitzline and Pitchside (3D people made with ../modelkit.js) and fetched
 * only with it (gameshop.js data-looks: lookfx.js, then this, then locker.js).
 *
 *   const S = SportLooks({ high })   high: false on phones
 *   Shirts: S.rows(seed) a steady row of numbers; S.line .poly .star5 and the patterns (waves, rope, pines, city, weave, heavens, damask,
 *      laurel ...) paint a MK.kit picture, u being one 1024th of its width; S.lamp(g, how much, draw) paints something that shines, and
 *      S.cloth(material, fx, helmet fx) makes it (S.CLOTH: glow, neon, holo, stars, gold, chrome). S.apart(a, b): how different two colours look.
 *   Shoes: S.shoes(list) -> { of(no, fine), wear(o, no, fine) }: each entry the colours and extras of one shoe (see shoe()).
 *      S.studs() puts a boot's plate and studs under it.
 *   Sky: S.SKY (add your own), S.skyMaker(renderer, kind), S.heavensOf(sky, kind), S.LOOKUP for a floor that reflects it.
 *   Stadiums: S.domeOf (a roof of struts), S.sticksOf (lights held up in a crowd).
 *   Light and bits: S.effects(scene, small) -> air, floor (S.MARK), bits, rib, beams; S.boom; S.pulse .ease .hop .stand for poses.
 *   S.time.value is the clock everything here moves by: add to it once a frame.
 *
 * Looks only: nothing here is read by a game's rules.
 */
window.SportLooks = function (opt) {
  'use strict';
  const T = window.THREE, X = window.LookFx, MK = window.MK, K = X.KIND, HIGH = opt.high, PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, abs = Math.abs, sqrt = Math.sqrt, rnd = Math.random, clamp = X.clamp, mix = X.mix, step = X.step;
  const sp = (a, b) => a + (b - a) * rnd(), V = (x, y, z) => new T.Vector3(x, y, z), time = { value: 0 };
  // a steady row of numbers for a picture, so it comes out the same each time it is painted
  const rows = (seed) => { let s = seed >>> 0 || 1; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

  // ---------- shirts ----------
  // What should shine is rubbed a little thin with light(): the cloth's shader reads that from the picture's alpha.
  function light(g, k, draw) { g.save(); g.globalCompositeOperation = 'destination-out'; g.globalAlpha = 0.5 * k; g.fillStyle = g.strokeStyle = '#000'; g.shadowBlur = 0; draw(); g.restore(); }
  function lamp(g, k, draw) { draw(); light(g, k, draw); }
  const line = (g, pts, w, u) => { g.lineWidth = w * u; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0] * u, p[1] * u) : g.moveTo(p[0] * u, p[1] * u)); g.stroke(); };
  const poly = (g, pts, u) => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0] * u, p[1] * u) : g.moveTo(p[0] * u, p[1] * u)); g.closePath(); g.fill(); };
  const star5 = (g, x, y, r, a) => { g.beginPath(); for (let i = 0; i < 10; i++) { const q = i % 2 ? r * 0.44 : r, t = (a || 0) - PI / 2 + i * PI / 5; g.lineTo(x + cos(t) * q, y + sin(t) * q); } g.closePath(); g.fill(); };
  function waves(g, u, y) { ['#f2ead6', '#4fa3b5', '#0a2c40'].forEach((c, k) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, y * u); for (let x = 0; x <= 1024; x += 8) g.lineTo(x * u, (y - 62 + k * 20 + sin(x / 1024 * TAU * 8 + k * 1.3) * 10) * u); g.lineTo(1024 * u, y * u); g.fill(); }); }
  function rope(g, x, y, h, u) { g.fillStyle = '#e6d3a4'; g.fillRect((x - 15) * u, y, 30 * u, h); g.strokeStyle = '#a67b3e'; g.lineWidth = 5 * u; g.save(); g.beginPath(); g.rect((x - 15) * u, y, 30 * u, h); g.clip(); for (let q = -20; q < h / u + 20; q += 17) { g.beginPath(); g.moveTo((x - 17) * u, y + (q + 15) * u); g.quadraticCurveTo(x * u, y + (q + 12) * u, (x + 17) * u, y + (q - 6) * u); g.stroke(); } g.restore(); g.fillStyle = '#e8604c'; g.fillRect((x - 25) * u, y, 6 * u, h); g.fillRect((x + 19) * u, y, 6 * u, h); }
  function pines(g, u, y, c, seed, h) { const R = rows(seed); g.fillStyle = c; for (let x = -10; x < 1040;) { const w = sp2(R, 26, 46), t = h * sp2(R, 0.62, 1); for (let k = 0; k < 4; k++) { const a = y - t + k * t * 0.2, b = w * (0.4 + k * 0.2); poly(g, [[x, a], [x + b, a + t * 0.36], [x - b, a + t * 0.36]], u); } x += w * 1.05; } }
  const sp2 = (R, a, b) => a + (b - a) * R();
  function tubes(g, x, y, h, u, a, b) { for (const s of [-1, 1]) { const D = () => { g.lineWidth = 7 * u; g.beginPath(); g.moveTo((x + s * 17) * u, y); g.lineTo((x + s * 17) * u, y + h); g.stroke(); }; g.save(); g.strokeStyle = s < 0 ? a : b; g.shadowColor = s < 0 ? a : b; g.shadowBlur = 16 * u; lamp(g, 1, D); g.restore(); } }
  function city(g, u, y, seed, k, c, lit) { const R = rows(seed), D = []; for (let x = -8; x < 1030;) { const w = sp2(R, 26, 62) * k, h = sp2(R, 40, 150) * k * (0.7 + 0.5 * sin(x / 1024 * TAU * 2 + 1)); g.fillStyle = c; g.fillRect(x * u, (y - h) * u, w * u + 1, h * u); if (R() < 0.3) g.fillRect((x + w * 0.46) * u, (y - h - 26 * k) * u, 4 * u, 27 * k * u); if (lit) for (let a = x + 6 * k; a < x + w - 8 * k; a += 11 * k) for (let b = y - h + 8 * k; b < y - 6; b += 14 * k) if (R() < 0.56) D.push([a, b, R()]); x += w; } if (lit) lamp(g, 1, () => { for (const d of D) { if (g.globalCompositeOperation === 'source-over') g.fillStyle = d[2] < 0.62 ? '#ffd98a' : d[2] < 0.85 ? '#ffb066' : '#aee3ff'; g.fillRect(d[0] * u, d[1] * u, 5.4 * k * u, 7.4 * k * u); } }); }
  function weave(g, u, y0, h) { g.save(); g.beginPath(); g.rect(0, y0 * u, 1024 * u, h * u); g.clip(); for (let y = -1; y < h / 32 + 1; y++) for (let x = -1; x < 33; x++) { const X0 = x * 32 + (y & 1 ? 16 : 0), Y = y0 + y * 32, t = (x * 7 + y * 13) % 5; g.fillStyle = ['#f1f3ff', '#a9b2dc', '#d3d9f2', '#8f99cc', '#c2caea'][(t + 5) % 5]; poly(g, [[X0, Y - 16], [X0 + 16, Y + 8], [X0, Y + 32], [X0 - 16, Y + 8]], u); } g.restore(); light(g, 0.8, () => g.fillRect(0, y0 * u, 1024 * u, h * u)); }
  function heavens(g, u, y0, h, seed) { const R = rows(seed); g.save(); g.beginPath(); g.rect(0, y0 * u, 1024 * u, h * u); g.clip(); const f = g.createLinearGradient(0, y0 * u, 0, (y0 + h) * u); f.addColorStop(0, '#120c3c'); f.addColorStop(0.55, '#0b1440'); f.addColorStop(1, '#1b0b46'); g.fillStyle = f; g.fillRect(0, y0 * u, 1024 * u, h * u);
    for (let i = 0; i < 26; i++) { const x = R() * 1024, y = y0 + h * (0.5 + 0.34 * sin(x / 1024 * TAU * 2 + seed)) + sp2(R, -50, 50), r = sp2(R, 60, 150), c = ['120,60,220', '40,120,230', '230,70,170', '40,190,210'][i % 4]; for (const o of [-1024, 0, 1024]) { const q = g.createRadialGradient((x + o) * u, y * u, 0, (x + o) * u, y * u, r * u); q.addColorStop(0, 'rgba(' + c + ',.34)'); q.addColorStop(1, 'rgba(' + c + ',0)'); g.fillStyle = q; g.fillRect((x + o - r) * u, (y - r) * u, r * 2 * u, r * 2 * u); } }
    const D = []; for (let i = 0; i < 330 * h / 512; i++) D.push([R() * 1024, y0 + R() * h, R()]); lamp(g, 1, () => { for (const d of D) { if (g.globalCompositeOperation === 'source-over') g.fillStyle = d[2] < 0.6 ? '#ffffff' : d[2] < 0.8 ? '#bfe0ff' : '#ffd9f0'; g.beginPath(); g.arc(d[0] * u, d[1] * u, (d[2] > 0.93 ? 4.6 : 1.4 + d[2] * 1.7) * u, 0, 7); g.fill(); } }); g.restore(); }
  function gilt(g, a, y0, y1) { const f = g.createLinearGradient(0, y0, 0, y1); [[0, '#ffe9a0'], [0.3, '#e9b33a'], [0.5, '#fff2bd'], [0.7, '#d1921f'], [1, '#f5cf6a']].forEach((q) => f.addColorStop(q[0], q[1])); return f; }
  function damask(g, u, y0, h) { g.save(); g.beginPath(); g.rect(0, y0 * u, 1024 * u, h * u); g.clip(); const D = () => { for (let j = -1; j < h / 56 + 1; j++) for (let i = 0; i < 17; i++) { const x = (i * 64 + (j & 1 ? 32 : 0)) * u, y = (y0 + j * 56) * u; g.beginPath(); g.moveTo(x, y - 25 * u); g.quadraticCurveTo(x + 9 * u, y - 6 * u, x, y + 8 * u); g.quadraticCurveTo(x - 9 * u, y - 6 * u, x, y - 25 * u); g.fill(); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x, y + 14 * u); g.bezierCurveTo(x + s * 10 * u, y + 8 * u, x + s * 13 * u, y - 4 * u, x + s * 23 * u, y - 9 * u); g.bezierCurveTo(x + s * 24 * u, y + 6 * u, x + s * 14 * u, y + 15 * u, x, y + 14 * u); g.fill(); } g.beginPath(); g.arc(x, y + 21 * u, 3.4 * u, 0, 7); g.fill(); } }; g.fillStyle = 'rgba(208,152,36,.66)'; D(); light(g, 0.7, D); g.restore(); }
  function ombre(g, u, a, b) { const f = g.createLinearGradient(0, a * u, 0, b * u); f.addColorStop(0, 'rgba(226,166,42,0)'); f.addColorStop(1, 'rgba(226,166,42,.92)'); g.fillStyle = f; g.fillRect(0, a * u, 1024 * u, (b - a) * u); g.fillStyle = 'rgba(226,166,42,.92)'; g.fillRect(0, b * u, 1024 * u, 60 * u); for (let i = 0; i < 6; i++) light(g, 0.16 + i * 0.06, () => g.fillRect(0, (a + (b - a) * (0.35 + i * 0.11)) * u, 1024 * u, (b - a) * u * 0.11 + 1)); }
  function laurel(g, x, y, r, u) { for (const s of [-1, 1]) for (let i = 0; i < 10; i++) { const a = PI / 2 + s * (0.34 + i * 0.235), px = x + cos(a) * r * 1.02, py = y + sin(a) * r * 0.94; for (const o of [-1, 1]) { g.save(); g.translate(px * u, py * u); g.rotate(a + s * (PI / 2 + o * 0.52)); g.beginPath(); g.ellipse(12 * u, 0, 15 * u, 5.4 * u, 0, 0, 7); g.fill(); g.restore(); } } }
  // cloth that shines: gl is how much of the light a place gives (from the picture's alpha)
  const CLOTH = {
    glow: 'totalEmissiveRadiance += diffuseColor.rgb * gl * 1.1;',
    neon: 'float pu = pow(.5 + .5 * sin(vBod.y * 7. - uT * 3.2), 6.); totalEmissiveRadiance += diffuseColor.rgb * gl * (.75 + 1.1 * pu);',
    holo: 'float ho = dot(normalize(vViewPosition), normal) * 1.15 + vBod.y * .55 + vBod.x * .7 + uT * .07; vec3 rb = .5 + .5 * cos(6.2832 * (ho + vec3(0., .33, .67))); float lu = dot(diffuseColor.rgb, vec3(.33)); diffuseColor.rgb = mix(diffuseColor.rgb, rb * (.25 + lu * .95), gl * .82); totalEmissiveRadiance += rb * gl * lu * .22;',
    stars: 'vec2 sc = floor(vMapUv * 70.); float sh = fract(sin(dot(sc, vec2(12.99, 78.23))) * 43758.5); totalEmissiveRadiance += diffuseColor.rgb * gl * (.55 + 1.5 * pow(.5 + .5 * sin(uT * (1.4 + sh * 2.4) + sh * 40.), 3.)); float co = fract(uT * .19) * 2.6 - .8, dl = vBod.y - (1.72 - co * .75) - vBod.x * .45, al = vBod.x * 1.7 - co * .9 + .35; totalEmissiveRadiance += vec3(.55, .8, 1.) * 2.2 * exp(-dl * dl * 5200.) * smoothstep(-.55, 0., al) * step(al, 0.);',
    gold: 'float sw = fract(uT * .22) * 3.4 - .6, sd = vBod.y + vBod.x * .55 - sw; totalEmissiveRadiance += (vec3(1., .86, .5) * gl * 1.5 + vec3(.16, .13, .07)) * exp(-sd * sd * 90.) + diffuseColor.rgb * gl * .22;\n#ifdef STANDARD\nmetalnessFactor = mix(metalnessFactor, .55, gl); roughnessFactor = mix(roughnessFactor, .26, gl);\n#endif',
    // a made-up room in a mirror: dark ground, a bright line at eye level, light overhead
    chrome: 'vec3 rv = reflect(-normalize(vViewPosition), normal); float ry = rv.y + .07 * sin(rv.x * 6. + 1.); vec3 ch = mix(vec3(.02, .025, .04), vec3(.13, .16, .22), smoothstep(-1., -.10, ry)); ch = mix(ch, vec3(.42, .62, .95), smoothstep(-.05, .02, ry)); ch = mix(ch, vec3(.95, .98, 1.), smoothstep(.18, .62, ry)); ch = mix(ch, vec3(.40, .48, .62), smoothstep(.66, .95, ry)); ch += vec3(1.3) * pow(clamp(dot(rv, normalize(vec3(-.45, .75, .5))), 0., 1.), 60.); vec3 tn = diffuseColor.rgb; diffuseColor.rgb = mix(diffuseColor.rgb, tn * .18, gl); totalEmissiveRadiance += ch * tn * gl * .92;'
  };
  // fx: the whole picture's shine; or, with cap given (null for none), fx is the shirt's (the top half) and cap the helmet's (under it)
  function cloth(mat, fx, cap) {
    if (!fx && !cap) return; const old = mat.onBeforeCompile, on = (n) => n ? 'float gl = clamp((1. - diffuseColor.a) * 2., 0., 1.); ' + CLOTH[n] : '';
    mat.onBeforeCompile = (s, r) => { if (old) old.call(mat, s, r); s.uniforms.uT = time; s.vertexShader = 'varying vec3 vBod;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vBod = position;');
      s.fragmentShader = 'uniform float uT;\nvarying vec3 vBod;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n ' + (cap === undefined ? 'if (vMapUv.y > .055) { ' + on(fx) + '\n }' : 'if (vMapUv.y > .5) { ' + on(fx) + '\n } else if (vMapUv.y > .055) { ' + on(cap) + '\n }')); };
    const k = mat.customProgramCacheKey; mat.customProgramCacheKey = () => (k ? k.call(mat) : '') + ':sl-' + fx + (cap === undefined ? '' : '-' + cap); mat.needsUpdate = true;
  }
  // telling the teams apart: how far one colour is from another, as the eye sees it
  function seen(c) { const q = MK.rgb(c), l = Math.cbrt(0.4122 * q[0] + 0.5363 * q[1] + 0.0515 * q[2]), m = Math.cbrt(0.2119 * q[0] + 0.6807 * q[1] + 0.1074 * q[2]), s = Math.cbrt(0.0883 * q[0] + 0.2817 * q[1] + 0.63 * q[2]); return [0.2105 * l + 0.7936 * m - 0.0041 * s, 1.978 * l - 2.4286 * m + 0.4506 * s, 0.0259 * l + 0.7828 * m - 0.8087 * s]; }
  function apart(a, b) { a = seen(a); b = seen(b); return Math.hypot(a[0] - b[0], (a[1] - b[1]) * 1.6, (a[2] - b[2]) * 1.6); }

  // ---------- shoes ----------
  // One shoe is a sole and an upper wrapped round its own rings (MK.loft), with stripes, laces and badges laid on it as skins that
  // follow its curves (MK.patch): u runs heel to toe, and the angle round it is 0 on the outside, a quarter turn at the top. It is
  // measured for a person one metre tall, like the rest of MK.human, and goes on over the game's own shoe.
  const UP = [{ z: -0.0385, y: 0.024, w: 0.0135, f: 0.026, b: 0.014, n: 2.4 }, { z: -0.031, y: 0.023, w: 0.0205, f: 0.038, b: 0.015, n: 2.5 }, { z: -0.012, y: 0.022, w: 0.0225, f: 0.0425, b: 0.016, n: 2.6 }, { z: 0.012, y: 0.022, w: 0.0225, f: 0.0405, b: 0.016, n: 2.5 }, { z: 0.034, y: 0.021, w: 0.0226, f: 0.0320, b: 0.015, n: 2.4 }, { z: 0.058, y: 0.0195, w: 0.0250, f: 0.0225, b: 0.013, n: 2.4 }, { z: 0.082, y: 0.0185, w: 0.0252, f: 0.0165, b: 0.012, n: 2.4 }, { z: 0.103, y: 0.0175, w: 0.0190, f: 0.0125, b: 0.010, n: 2.4 }, { z: 0.1145, y: 0.0165, w: 0.0090, f: 0.0070, b: 0.007, n: 2.4 }];
  const SOLE = (y, f, b, k) => [{ z: -0.041, w: 0.0165 }, { z: -0.031, w: 0.0232 }, { z: -0.008, w: 0.0238 }, { z: 0.026, w: 0.0222 }, { z: 0.060, w: 0.0268 }, { z: 0.086, w: 0.0268 }, { z: 0.106, w: 0.0205 }, { z: 0.1185, w: 0.0105 }].map((r) => ({ z: r.z, y: y + (k || 0) * Math.max(0, r.z - 0.084) * 0.16, w: r.w, f, b, n: 4 }));
  const CUFF = (h) => [{ y: 0.050, z: -0.009, w: 0.0222, f: 0.0270, b: 0.0265, n: 2.2 }, { y: 0.050 + (h - 0.05) * 0.5, z: -0.010, w: 0.0205, f: 0.0240, b: 0.0250, n: 2.2 }, { y: h, z: -0.0115, w: 0.0212, f: 0.0245, b: 0.0250, n: 2.2 }];
  const QTR = PI / 2;
  // the parts of one shoe: S its colours and shapes, fine: close up
  function shoe(S, fine) {
    const L = [], add = (g, c, o) => { if (g) L.push(MK.paint(g, c, o)); return g; }, seg = fine ? 40 : 12, sub = fine ? 7 : 2, matt = { r: S.r == null ? 0.6 : S.r, m: S.m || 0 };
    const skin = (a, t, c, o) => { o = o || {}; return add(MK.patch(UP, { axis: 'z', a, t, grid: fine ? o.fine || [6, 30] : o.grid || [2, 6], off: o.off || 0.0009 }), c, o.s || matt); };
    // a stripe along both sides: mid and half its width are angles, by how far along it is (0-1)
    const flank = (mid, half, t, c, o) => { for (const s of [0, 1]) skin((q) => { const m = mid(q), h = half(q); return s ? [PI - m + h, PI - m - h] : [m - h, m + h]; }, t, c, o); };
    const H = { L, add, skin, flank, fine, seg, sub };
    if (S.sole) S.sole(H); else {
      add(MK.loft(SOLE(0.0034, 0.0034, 0.0034, 1), { axis: 'z', seg: Math.max(12, seg >> 1), sub: fine ? 4 : 1 }), S.out || '#2a2c33', { r: 0.75 });
      add(MK.loft(SOLE(0.0115, 0.0085, 0.0062, 0.6), { axis: 'z', seg: Math.max(12, seg >> 1), sub: fine ? 4 : 1 }), S.mid || '#ffffff', S.midS || { r: 0.65 });
      if (S.line) add(MK.loft(SOLE(0.0112, 0.0012, 0.0012, 0.6).map((r) => Object.assign(r, { w: r.w + 0.0009, z: r.z * 1.008 })), { axis: 'z', seg: Math.max(12, seg >> 1), sub: fine ? 4 : 1 }), S.line, { r: 0.6 });
    }
    add(MK.loft(UP, { axis: 'z', seg, sub }), S.c, matt);
    if (S.toe) skin([-0.35, PI + 0.35], [0.80, 0.995], S.toe, { fine: [26, 8], grid: [8, 2], off: 0.0011, s: S.toeS });
    if (S.guard) for (const s of [0, 1]) skin((q) => { const h = 0.10 + 0.55 * Math.pow(abs(q - 0.42) * 1.7, 2); return s ? [PI + 0.6, PI - h] : [-0.6, h]; }, [0.02, 0.98], S.guard, { fine: [6, 40], grid: [2, 8] });
    if (S.heel) skin((q) => { const h = 0.95 - q * 0.75; return [PI - h - 0.001 + 0.0, PI + 0.55]; }, [0.03, 0.27], S.heel, { off: 0.0017 }), skin((q) => { const h = 0.95 - q * 0.75; return [-0.55, h]; }, [0.03, 0.27], S.heel, { off: 0.0017 });
    // the throat: a tongue, a row of laces and the panel they go through
    if (S.eye) for (const s of [-1, 1]) skin([QTR + s * 0.34, QTR + s * 0.80], [0.42, 0.70], S.eye, { fine: [6, 12], grid: [2, 3], off: 0.0013 });
    if (!S.bare) { skin([QTR - 0.36, QTR + 0.36], [0.40, 0.72], S.tongue || S.c, { fine: [6, 10], grid: [2, 2], off: 0.0007 }); const n = fine ? 6 : 3; for (let i = 0; i < n; i++) { const t = 0.435 + i / n * 0.27; if (fine) for (const s of [-1, 1]) { const g = MK.patch(UP, { axis: 'z', a: (q) => [QTR + s * (0.52 - q * 1.04) - 0.09, QTR + s * (0.52 - q * 1.04) + 0.09], t: [t, t + 0.040], grid: [3, 8], off: 0.0026 }); add(g, S.lace || '#ffffff', { r: 0.85 }); } else skin([QTR - 0.55, QTR + 0.55], [t, t + 0.035], S.lace || '#ffffff', { grid: [2, 1], off: 0.002 }); } }
    // the collar: high ones go up the ankle
    const h = S.high ? 0.084 : 0.0585, C = CUFF(h); if (S.high) add(MK.loft(C, { seg: Math.max(10, seg >> 1), sub: fine ? 4 : 1, cap: 'none' }), S.cuff || S.c, matt);
    const rim = (S.high ? [C[2]] : [{ y: h, z: -0.0115, w: 0.0195, f: 0.0250, b: 0.0225, n: 2.2 }])[0], pts = []; for (let i = 0; i <= (fine ? 36 : 10); i++) { const a = i / (fine ? 36 : 10) * TAU; pts.push([cos(a) * rim.w, rim.y + (S.high ? 0 : 0.0018 - sin(a) * 0.0024) + (sin(a) > 0.5 && S.high ? (sin(a) - 0.5) * 0.008 : 0), rim.z + sin(a) * (sin(a) > 0 ? rim.f : rim.b)]); }
    add(MK.tube(pts, S.pad || 0.0036, fine ? 10 : 5), S.rim || S.cuff || S.tongue || S.c, { r: 0.85 }); add(MK.at(MK.ball(rim.w * 0.96, 0.0012, (rim.f + rim.b) / 2 * 0.96, fine ? 28 : 8), 0, rim.y - 0.0008, rim.z + (rim.f - rim.b) / 2), S.in || '#1c1a22', { r: 0.95 });
    add(MK.at(MK.box(0.021, 0.021, 0.0042, 0.0019, 2), 0, h + (S.high ? 0.0045 : 0.0045), S.high ? 0.0128 : 0.0158, -0.30), S.tab || S.tongue || S.c, matt); // the top of the tongue
    if (S.pull !== false) add(MK.tube([[0, h - 0.012, -0.0370], [0, h - 0.004, -0.0432], [0, h + 0.004, -0.0372]], 0.0016, fine ? 8 : 4), S.pull || S.lace || '#ffffff', { r: 0.8 });
    if (S.more) S.more(H);
    return L;
  }
  const tri = (q) => 1 - abs(q * 2 - 1), glowS = { r: 0.5, e: 0.55 };
  const shine = (hi, lo, c) => (x, y, z, nx, ny, nz) => { const t = clamp(0.5 + 0.5 * sin((ny * 1.5 + nz * 0.8 + abs(nx) * 0.3) * 4.2), 0, 1); return MK.mix(MK.mix(lo, c, clamp(ny * 0.8 + 0.5, 0, 1)), hi, t * t); };
  const rainbow = (t, s, l) => X.hsl(t, s == null ? 0.95 : s, l == null ? 0.6 : l).map((v) => Math.pow(clamp(v, 0, 1), 2.2));
  // a small raised picture on the outside and inside of the ankle or the heel
  function badge(H, y, z, r, c, c2, draw) { for (const s of [-1, 1]) { H.add(MK.at(MK.ball(0.0016, r, r, H.fine ? 26 : 8), s * 0.0215, y, z), c, { r: 0.6 }); if (H.fine && draw) draw(s, c2); } }
  function wing(H) { // three layers of golden feathers standing off the heel
    for (const s of [-1, 1]) for (let i = 0; i < (H.fine ? 9 : 4); i++) {
      const n = H.fine ? 9 : 4, q = i / (n - 1), a = 2.80 - q * 1.10, len = 0.050 + 0.026 * sin(q * PI * 0.8) - q * 0.010, w = 0.0088, out = [[0, -w * 0.45], [len * 0.55, -w * 0.62], [len * 0.92, -w * 0.30], [len, w * 0.10], [len * 0.86, w * 0.52], [len * 0.4, w * 0.62], [0, w * 0.45]];
      const g = MK.at(MK.slab(out, 0.0016, 0.0004), 0, 0, 0, 0, 0, a), P = g.attributes.position.array; // drawn in x (along) and y (up), then turned to lie along the shoe and lean outwards
      for (let k = 0; k < P.length; k += 3) { const x = P[k], y = P[k + 1], z = P[k + 2], d = Math.hypot(x, y); P[k] = s * (0.0225 + (0.010 + 0.004 * q) * sin(d * 22) + 0.0016 * (i % 2) + z * 0.6); P[k + 1] = 0.032 + y * 0.92; P[k + 2] = -0.006 + x * 0.98; }
      const ix = []; for (let k = 0; k < P.length / 3; k += 3) ix.push(k, s > 0 ? k + 1 : k + 2, s > 0 ? k + 2 : k + 1); g.setIndex(ix); g.computeVertexNormals(); H.add(g, (x, y, z) => { const d = clamp(Math.hypot(y - 0.032, z + 0.006) / len, 0, 1); return MK.mix(i % 2 ? '#b8690a' : '#d98a12', '#ffd873', d * d); }, { r: 0.28, m: 0.3, e: 0.20 });
    }
  }
  // every shoe of a game, for a person a metre tall: of(no, fine) one of them, fine: close up. wear(o, no, fine): put a pair on MK.human's o
  function shoes(LIST) {
    const made = {}, of = (no, fine) => { const k = no + (fine ? 'f' : ''); return made[k] || (made[k] = MK.join(shoe(LIST[no], fine).map((g) => { if (g.attributes.uv) g.deleteAttribute('uv'); return g; }))); };
    return { of, wear(o, no, fine) {
      const S = LIST[no], more = o.extra; o.shoes = { c: typeof S.mid === 'string' ? S.mid : '#1c1a22', sole: S.out || '#1c1a22', high: 0.2, soleH: 0.008 };
      o.extra = (add, J) => { if (more) more(add, J); for (const s of [1, -1]) { let g = of(no, fine).clone(); if (s < 0) g = MK.mirror(g); g.scale(o.h, o.h, o.h); g.translate(s * J.hipX, 0, 0); add(g, s > 0 ? 'ftL' : 'ftR'); } };
    } };
  }

  // the plate and studs under a boot: o.nubs for a turf shoe, o.blade for flat ones, ps and ss how they shine
  const SPOTS = [[-0.013, -0.031], [0.013, -0.031], [-0.014, -0.012], [0.014, -0.012], [-0.017, 0.046], [0.017, 0.046], [-0.019, 0.066], [0.019, 0.066], [-0.016, 0.088], [0.015, 0.088], [0, 0.106]];
  function studs(H, plate, stud, o) {
    o = o || {}; const f = H.fine; H.add(MK.loft(SOLE(0.0088, 0.0026, 0.0026, 0.7).map((r) => Object.assign(r, { w: r.w * 0.97 })), { axis: 'z', seg: f ? 26 : 12, sub: f ? 5 : 1 }), plate, o.ps || { r: 0.35 });
    if (o.nubs) { for (let i = 0; i < (f ? 13 : 5); i++) for (const x of f ? [-0.6, 0, 0.6] : [-0.6, 0.6]) { const z = -0.032 + i / (f ? 12 : 4) * 0.135, w = z < 0.03 ? 0.021 : z < 0.09 ? 0.024 : 0.015; H.add(MK.at(MK.turn([[0, 0], [0.0030, 0], [0.0036, 0.0068], [0, 0.0070]], f ? 8 : 4), x * w + (i % 2 ? 0.003 : -0.003), 0, z), stud, o.ss || { r: 0.8 }); } return; }
    for (const [x, z] of SPOTS) { if (!f && x === 0) continue; const r = o.blade ? 0.0030 : 0.0046, g = MK.turn([[0, 0], [r * 0.62, 0], [r * 0.80, 0.0012], [r * 1.25, 0.0074], [0, 0.0076]], f ? 14 : 5); if (o.blade) g.scale(1, 1, 2.3); H.add(MK.at(g, x, 0, z), stud, o.ss || { r: 0.4 }); }
  }

  // ---------- the sky, for places without a roof ----------
  // Worked out once into a picture of every direction (again a few times a second when it moves), which the sky and the floor's
  // reflection then only have to look up. e is how high above the horizon a direction points; the horizon sits a little below eye
  // level, so it can be seen over the front rows from where the camera looks down at the game.
  const NOISE = 'float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y);}float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*ns(p);p=p*2.03+vec2(3.1,1.7);a*=.5;}return s;}';
  const SKY = {
    dusk: { fps: 0, w: HIGH ? 2048 : 1024, src: `vec3 c=mix(vec3(1.,.56,.17),vec3(.93,.24,.19),smoothstep(0.,.16,e));c=mix(c,vec3(.36,.10,.34),smoothstep(.12,.42,e));c=mix(c,vec3(.045,.035,.17),smoothstep(.36,1.1,e));
      float sx=wrap(az-.30),sd=length(vec2(sx,e-.052));c+=vec3(1.3,.62,.16)*exp(-sd*7.)+vec3(1.,.5,.2)*.45*exp(-abs(e)*16.);
      float cl=fb(vec2(wx*7.,e*34.+wy*3.));float m=smoothstep(.46,.72,cl)*smoothstep(.0,.03,e)*smoothstep(.6,.1,e);c=mix(c,mix(vec3(1.,.42,.22),vec3(.42,.10,.30),smoothstep(.48,.74,cl)),m*.8);
      c=mix(c,vec3(3.2,2.3,1.1),smoothstep(.0405,.0385,sd)*(1.-m*.5));
      if(e<0.){float d=min(.16/max(.004,-e),26.);vec2 q=vec2(sin(az),cos(az))*d;float f=fb(q*1.7+4.),g=fb(q*1.7+vec2(4.4,4.3));vec3 lo=mix(vec3(.30,.09,.27),vec3(1.,.50,.30),clamp((f-g)*3.4+.42+.5*(f-.5),0.,1.));lo=mix(lo,vec3(1.,.60,.26),exp(-d*.0)*smoothstep(3.,26.,d)*.85);lo+=vec3(.9,.45,.14)*exp(-abs(sx)*3.6)*smoothstep(1.,14.,d)*.5;c=mix(lo,c,smoothstep(-.012,0.,e));}` },
    space: { stars: true, fps: 0, w: HIGH ? 2048 : 1024, src: `vec3 c=mix(vec3(.055,.05,.20),vec3(.012,.014,.06),smoothstep(0.,.8,e));c+=vec3(.12,.08,.34)*exp(-abs(e)*8.);
      vec2 r=vec2(wrap(az-.2)*cos(e)*.8+e*.75,e*.8-wrap(az-.2)*.62*.55);float bn=exp(-r.y*r.y*22.);float f=fb(vec2(wx,wy)*3.+e*4.),g=fb(vec2(wy,wx)*6.+e*9.);c+=bn*(vec3(.30,.13,.50)*f*f*.95+vec3(.10,.20,.46)*g*g*.8)*(.15+.85*smoothstep(.34,.66,g));
      c+=vec3(.30,.05,.24)*smoothstep(.5,.85,fb(vec2(wx*2.+7.,e*5.)))*.45+vec3(.02,.12,.22)*smoothstep(.5,.85,fb(vec2(wy*2.+3.,e*5.+8.)))*.45;
      vec2 pp=vec2(wrap(az+.42)*cos(e),e-.125);float pr=length(pp);float ti=pp.y+pp.x*.30;vec2 rg=vec2(pp.x*.957+pp.y*-.29,(pp.y*.957+pp.x*.29)*4.6);float rr=length(rg);float ring=smoothstep(.112,.118,rr)*smoothstep(.196,.188,rr)*(.55+.45*sin(rr*260.))*(1.-smoothstep(.150,.153,rr)*smoothstep(.160,.157,rr));
      if(pr<.082){vec3 n=vec3(pp/.082,0.);n.z=sqrt(max(0.,1.-dot(n.xy,n.xy)));float li=clamp(dot(n,normalize(vec3(.7,.45,.55))),0.,1.);float bd=.5+.5*sin((ti*70.)+fb(pp*40.)*2.2);vec3 pc=mix(vec3(.80,.36,.22),vec3(1.,.74,.46),bd);c=mix(c,pc*(li*1.25+.03),smoothstep(.082,.0795,pr));}
      float fr=step(0.,-(pp.y*.957+pp.x*.29));float hid=(1.-fr)*step(pr,.080);c+=vec3(1.,.82,.60)*ring*.85*(1.-hid);c+=vec3(.5,.28,.16)*exp(-max(0.,pr-.08)*26.)*.35;
      if(e<0.)c=mix(vec3(.02,.016,.07),c,exp(e*9.));` },
    harbor: { fps: 0, w: HIGH ? 2048 : 1024, src: `vec3 c=mix(vec3(.62,.80,.90),vec3(.16,.42,.78),smoothstep(0.,.55,e));c=mix(c,vec3(.05,.20,.55),smoothstep(.5,1.4,e));
      float cl=fb(vec2(wx*4.+2.,e*13.+wy*4.));c=mix(c,vec3(1.05,1.03,1.),smoothstep(.50,.70,cl)*smoothstep(.01,.10,e)*smoothstep(1.,.3,e)*.92);c=mix(c,c*vec3(.86,.90,.97),smoothstep(.62,.80,cl)*smoothstep(.02,.10,e)*.5);
      float sx=wrap(az+.75);c+=vec3(1.,.85,.55)*exp(-length(vec2(sx,e-.34))*9.)*1.2;
      if(e<.0){float d=min(.12/max(.003,-e),40.);vec2 q=vec2(sin(az),cos(az))*d;float w=fb(q*vec2(3.2,5.)+1.);c=mix(vec3(.02,.20,.34),vec3(.06,.40,.52),w);c=mix(c,vec3(.42,.66,.78),smoothstep(6.,40.,d)*.75);c+=vec3(1.,.9,.7)*pow(ns(q*vec2(9.,16.)),9.)*exp(-abs(sx)*2.6)*2.6;}
      float hl=(.018+.050*fb(vec2(wx*5.+3.,wy*5.)))*smoothstep(.35,.75,ns(vec2(wx*1.7+4.,wy*1.7+9.)));if(e>-.004&&e<hl){c=mix(vec3(.20,.42,.40),vec3(.40,.60,.62),smoothstep(0.,.05,e));}
      for(int i=0;i<9;i++){float k=float(i),a0=-1.5+k*.37+.13*sin(k*5.1),sz=.034+.020*fract(k*.618);vec2 p=vec2(wrap(az-a0),e+.012+.006*fract(k*.37))/sz;if(p.y>0.&&p.y<2.4){float l=p.x+.06,h=1.-p.y/2.4;if(l>0.&&l<.80*h)c=mix(vec3(1.,.98,.93),vec3(.96,.42,.34),step(.5,fract(k*.5))*.0+step(.72,fract(k*.41)));if(l<-.10&&l>-.62*h)c=vec3(.93,.95,.97);}if(p.y<=0.&&p.y>-.30&&abs(p.x)<.75+p.y*.9)c=vec3(.10,.16,.24);}` },
    aurora: { stars: true, fps: 14, w: 512, src: `vec3 c=mix(vec3(.012,.07,.115),vec3(.006,.014,.05),smoothstep(0.,.7,e));
      for(int i=0;i<3;i++){float k=float(i);float bx=wrap(az+k*.55-.5);float w=.052+.05*k+.040*sin(az*3.1+uT*.10+k*2.1)+.026*sin(az*7.3-uT*.16+k*4.)+.07*(fb(vec2(wx*2.2+k*3.,wy*2.2+uT*.03))-.5);float h=e-w;float ry=.30+.70*ns(vec2(az*46.+k*11.+sin(e*20.+uT*.4)*.3,uT*.35));ry*=.65+.35*ns(vec2(az*13.-uT*.12,k*7.));float cur=smoothstep(-.012,.012,h)*exp(-max(h,0.)*(9.5-k*1.6))*ry*(.35+.95*ns(vec2(az*2.6+k*5.,uT*.07)));vec3 q=mix(vec3(.10,1.,.50),vec3(.10,.72,.95),smoothstep(.01,.09,h));q=mix(q,vec3(.62,.22,1.),smoothstep(.06,.22,h));q=mix(q,vec3(1.,.25,.62),smoothstep(.20,.46,h)*.6);c+=q*cur*(1.15-.2*k);}
      c+=vec3(.03,.30,.22)*exp(-max(e,0.)*5.)*.55;`, hills: `float m1=.026+.066*fb(vec2(wx*3.6+9.,wy*3.6))-.012,m2=.012+.055*fb(vec2(wx*5.+2.,wy*5.+6.));float rg=ns(vec2(az*60.,e*150.));
      if(e<m1){float s=smoothstep(m1-.030,m1,e+.010*rg);c=mix(vec3(.020,.075,.12),vec3(.30,.58,.62),s*.72);}if(e<m2)c=mix(vec3(.010,.040,.070),vec3(.12,.30,.36),smoothstep(m2-.02,m2,e+.008*rg)*.6);if(e<-.01)c=mix(vec3(.030,.10,.14),c,exp((e+.01)*22.));` }
  };
  const DIP = 0.185, VERT = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
  function skyMaker(r, kind) { // one for each renderer: the game's and the Locker's
    const Q = SKY[kind], rt = new T.WebGLRenderTarget(Q.w, Q.w / 2, { depthBuffer: false, wrapS: T.RepeatWrapping, minFilter: T.LinearFilter, magFilter: T.LinearFilter }), sc = new T.Scene(), cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const m = new T.ShaderMaterial({ uniforms: { uT: time }, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: VERT, fragmentShader: 'varying vec2 vUv;uniform float uT;' + NOISE + 'float wrap(float a){return mod(a+3.14159265,6.2831853)-3.14159265;}void main(){float ph=vUv.x*6.2831853,qv=vUv.y*2.-1.,th=1.5707963+.06-sign(qv)*qv*qv*1.65;vec3 d=vec3(-cos(ph)*sin(th),cos(th),sin(ph)*sin(th));float e=1.5707963-th+' + DIP.toFixed(3) + ',az=atan(d.x,-d.z),wx=d.x,wy=d.z;' + Q.src + (Q.hills || '') + 'gl_FragColor=vec4(sqrt(max(c,0.)/3.),1.);}' });
    const mesh = new T.Mesh(new T.PlaneGeometry(2, 2), m); mesh.frustumCulled = false; sc.add(mesh); let at = -1e9;
    return { tex: rt.texture, tick(force) { if (!force && (!Q.fps || time.value - at < 1 / Q.fps)) return; at = time.value; const o = r.getRenderTarget(), sh = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; r.setRenderTarget(rt); r.render(sc, cam); r.setRenderTarget(o); r.shadowMap.autoUpdate = sh; }, free() { rt.dispose(); m.dispose(); } };
  }
  const LOOKUP = 'vec3 skyAt(sampler2D s, vec3 d) { float q = asin(clamp(d.y, -1., 1.)) + .06; vec2 u = vec2(atan(d.z, -d.x) / 6.2831853, .5 + .5 * sign(q) * sqrt(abs(q) / 1.65)); if (u.x < 0.) u.x += 1.; vec3 c = textureLod(s, u, 0.).rgb; return c * c * 3.; }\n';
  const DOTS = (() => { let g = null; return () => { if (g) return g; const R = rows(88), P = [], C = [], n = HIGH ? 1500 : 700; for (let i = 0; i < n; i++) { const a = R() * TAU, e = -DIP + Math.pow(R(), 1.3) * 1.5, b = R(); P.push(sin(a) * cos(e) * 90, sin(e) * 90, -cos(a) * cos(e) * 90); C.push(b, R(), R(), Math.pow(R(), 5)); } g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('aS', new T.Float32BufferAttribute(C, 4)); return g; }; })();
  // the sky itself and its stars, about 95 metres off (scale the group for a bigger place): keep it at the camera
  function heavensOf(sky, kind) {
    const g = new T.Group(), dome = new T.Mesh(new T.SphereGeometry(95, 48, 32), new T.ShaderMaterial({ uniforms: { uS: { value: sky.tex } }, side: T.BackSide, depthWrite: false, toneMapped: false, vertexShader: 'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'precision highp float;varying vec3 vD;uniform sampler2D uS;' + LOOKUP + (SKY[kind].hills ? NOISE : '') + 'void main(){vec3 d=normalize(vD),c=skyAt(uS,d);' + (SKY[kind].hills ? 'float e=asin(d.y)+' + DIP.toFixed(3) + ';if(e<.13&&e>-.02){float az=atan(d.x,-d.z),wx=d.x,wy=d.z;' + SKY[kind].hills + '}' : '') + 'gl_FragColor=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),1.);}' })); dome.renderOrder = -10; dome.frustumCulled = false; g.add(dome); g.dome = dome;
    if (SKY[kind].stars) { const s = new T.Points(DOTS(), new T.ShaderMaterial({ uniforms: { uT: time, uP: { value: 1 } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: 'attribute vec4 aS;uniform float uT,uP;varying vec4 vC;void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);float t=.6+.4*sin(uT*(1.+aS.z*2.4)+aS.y*40.);gl_PointSize=(1.3+aS.w*4.6)*uP;vC=vec4(mix(vec3(.70,.82,1.),vec3(1.,.88,.72),aS.y),(.30+.70*aS.x)*t);}', fragmentShader: 'varying vec4 vC;void main(){vec2 p=gl_PointCoord*2.-1.;float r=length(p);float a=smoothstep(1.,.1,r);gl_FragColor=vec4(vC.rgb,a*vC.a);}' })); s.renderOrder = -9; s.frustumCulled = false; s.onBeforeRender = (r) => { s.material.uniforms.uP.value = r.getContext().drawingBufferHeight / 760; }; g.add(s); }
    return g;
  }

  // ---------- things in the air and on the floor ----------
  const BLEND = { transparent: true, depthWrite: false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, side: T.DoubleSide };
  const MARK = { spot: 0, ring: 1, star: 2, sun: 3, crack: 4, tile: 5 };
  // shapes lying on the floor that grow and fade: add({ x, z, s0, s1 (size in metres), r (turn), c, a, life, kind, glow })
  function marks(scene, max) {
    const g = new T.BufferGeometry(), P = new Float32Array(max * 12), U = new Float32Array(max * 8), C = new Float32Array(max * 16), Q = new Float32Array(max * 12), ix = [], L = []; for (let i = 0; i < max; i++) { U.set([-1, -1, 1, -1, 1, 1, -1, 1], i * 8); const k = i * 4; ix.push(k, k + 1, k + 2, k, k + 2, k + 3); }
    [['position', P, 3], ['aU', U, 2], ['aC', C, 4], ['aK', Q, 3]].forEach(([n, a, k]) => { const b = new T.BufferAttribute(a, k); b.setUsage(T.DynamicDrawUsage); g.setAttribute(n, b); }); g.setIndex(ix);
    const o = new T.Mesh(g, new T.ShaderMaterial(Object.assign({ vertexShader: 'attribute vec2 aU;attribute vec4 aC;attribute vec3 aK;varying vec2 vU;varying vec4 vC;varying vec3 vK;void main(){vU=aU;vC=aC;vK=aK;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying vec2 vU;varying vec4 vC;varying vec3 vK;float h(float n){return fract(sin(n*91.7)*4758.5);}void main(){vec2 p=vU;float r=length(p),t=atan(p.x,p.y),a=0.,k=vK.x;vec3 c=vC.rgb;if(k<.5)a=pow(max(0.,1.-r),1.6);else if(k<1.5)a=smoothstep(1.,.9,r)*smoothstep(.62,.88,r);else if(k<2.5){float m=abs(mod(t+.62832,1.25664)-.62832),e=r*cos(m)*.86+r*sin(m)*.62;a=smoothstep(.60,.54,e);c=mix(c,vec3(1.),.7*smoothstep(.38,.05,e));a=max(a,.45*pow(max(0.,1.-r),1.5));}else if(k<3.5){float w=cos(t*12.);a=smoothstep(-.1,.25,w)*smoothstep(1.,.35,r)*smoothstep(.28,.36,r)+smoothstep(.27,.22,r);c=mix(c,vec3(1.),smoothstep(.34,.0,r));}else if(k<4.5){float n=t*2.7+vK.z*9.,i=floor(n),f=fract(n),w=mix(h(i),h(i+1.),f)*.34;a=smoothstep(.075,.0,abs(r-.52-w))*1.2+.30*pow(max(0.,1.-r),2.);c=mix(c,vec3(1.),smoothstep(.03,.0,abs(r-.52-w)));}else{float q=max(abs(p.x),abs(p.y));a=smoothstep(1.,.93,q)*(.35+.65*smoothstep(.55,1.,q));}a=clamp(a*vC.a,0.,1.);if(a<.004)discard;gl_FragColor=vec4(c*a,a*(1.-vK.y));}' }, BLEND)));
    o.frustumCulled = false; o.renderOrder = 6; o.visible = false; scene.add(o);
    return { mesh: o, clear() { L.length = 0; o.visible = false; }, add(p) { p.t = 0; if (L.length >= max) L.shift(); L.push(p); }, step(dt) {
      let n = 0; for (const p of L) { p.t += dt; if (p.t >= p.life) continue; L[n] = p; const q = p.t / p.life, s = mix(p.s0, p.s1 == null ? p.s0 : p.s1, 1 - (1 - q) * (1 - q)) / 2, r = (p.r || 0) + (p.spin || 0) * p.t, c = cos(r) * s, d = sin(r) * s, a = (p.a == null ? 1 : p.a) * Math.min(1, p.t * 14) * (1 - q * q), y = (p.y || 0) + 0.022 + (n % 9) * 0.0012; P.set([p.x - c - d, y, p.z + c - d, p.x + c - d, y, p.z + c + d, p.x + c + d, y, p.z - c + d, p.x - c + d, y, p.z - c - d], n * 12); for (let i = 0; i < 4; i++) { C.set([p.c[0], p.c[1], p.c[2], a], (n * 4 + i) * 4); Q.set([p.kind || 0, p.glow || 0, p.t * 7 % 1 > 0.5 ? 1 : 0], (n * 4 + i) * 3); } n++; }
      L.length = n; g.setDrawRange(0, n * 6); o.visible = n > 0; if (n) for (const k of ['position', 'aC', 'aK']) g.attributes[k].needsUpdate = true; } };
  }
  // beams of light from the roof: set(i, from, to, colour, strength)
  function beams(scene, n) {
    const geo = new T.CylinderGeometry(0.09, 1, 1, 28, 1, true); geo.translate(0, -0.5, 0); const L = []; for (let i = 0; i < n; i++) { const m = new T.Mesh(geo, new T.ShaderMaterial(Object.assign({}, { uniforms: { uC: { value: new T.Color(1, 1, 1) }, uA: { value: 0 } }, vertexShader: 'varying vec2 vUv;varying vec3 vN,vP;void main(){vUv=uv;vec4 p=modelViewMatrix*vec4(position,1.);vP=p.xyz;vN=normalize(normalMatrix*normal);gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec2 vUv;varying vec3 vN,vP;uniform vec3 uC;uniform float uA;void main(){float e=abs(dot(normalize(vN),normalize(vP)));float a=pow(e,1.7)*(.10+.90*pow(vUv.y,2.2))*uA;gl_FragColor=vec4(uC*a,a);}', transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor, toneMapped: false }))); m.visible = false; m.frustumCulled = false; m.renderOrder = 5; scene.add(m); L.push(m); }
    const D = V(0, -1, 0), d = V(0, 0, 0); return { L, set(i, a, b, c, k, w) { const m = L[i]; m.visible = k > 0.004; if (!m.visible) return; d.subVectors(b, a); const l = d.length(); m.position.copy(a); m.quaternion.setFromUnitVectors(D, d.divideScalar(l)); m.scale.set(w || 1.3, l, w || 1.3); m.material.uniforms.uC.value.setRGB(c[0], c[1], c[2]); m.material.uniforms.uA.value = k; }, off() { for (const m of L) m.visible = false; } };
  }
  const bitG = () => new T.PlaneGeometry(1, 0.62), bitM = () => new T.MeshLambertMaterial({ side: T.DoubleSide, emissive: 0x555555 });
  function effects(scene, small) { return { air: X.points(scene, small ? 420 : 700), floor: marks(scene, 90), bits: X.pieces(scene, bitG(), small ? 260 : 520, bitM()), rib: [X.ribbon(scene, 26, 9), X.ribbon(scene, 26, 7), X.ribbon(scene, 24, 3)], beams: beams(scene, 6), step(dt) { this.air.step(dt); this.floor.step(dt); this.bits.step(dt); }, clear() { this.air.clear(); this.floor.clear(); this.bits.clear(); this.rib.forEach((r) => r.clear()); this.beams.off(); } }; }
  const RAIN = (h) => X.hsl(h, 0.95, 0.62), GOLD = [1, 0.78, 0.30], PALE = [1, 0.96, 0.80];

  // fireworks: boom(points, where, size, two colours)
  // Any key, tap or click goes straight on from a short show: ready() says whether there is one to skip, go() skips it. The rest
  // of that tap is swallowed, so it can't press a button that comes up under the finger. The way out and Pause still work.
  function skipOn(ready, go) {
    const eat = () => { const end = () => { removeEventListener('click', no, true); removeEventListener('pointerdown', end, true); removeEventListener('pointerup', up, true); }, no = (e) => { e.stopImmediatePropagation(); e.preventDefault(); end(); }, up = () => setTimeout(end, 350); addEventListener('click', no, true); addEventListener('pointerdown', end, true); addEventListener('pointerup', up, true); };
    for (const n of ['pointerdown', 'keydown']) addEventListener(n, (e) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || /^(F\d+|Tab|Shift|Control|Alt|Meta)$/.test(e.key || '') || e.target && e.target.closest && e.target.closest('.lk,#back,#pauseB') || !ready()) return;
      e.stopImmediatePropagation(); e.preventDefault(); if (n === 'pointerdown') eat(); go();
    }, true);
  }
  const PARTY = [[1, 0.30, 0.42], [1, 0.78, 0.24], [0.24, 0.90, 0.92], [0.46, 0.92, 0.38], [0.76, 0.46, 1], [1, 1, 1]];
  function boom(A, x, y, z, k, c, c2) { A.add({ x, y, z, life: 0.26, c: [1, 0.95, 0.85], kind: K.puff, glow: 0.8, s0: 0.6 * k, s1: 2.3 * k, a: 0.75, quick: 1 }); const n = HIGH ? 64 : 34; for (let i = 0; i < n; i++) { const e = Math.acos(1 - 2 * (i + 0.5) / n), a = i * 2.39996, s = sp(4.4, 5.4) * k; A.add({ x, y, z, vx: sin(e) * cos(a) * s, vy: cos(e) * s, vz: sin(e) * sin(a) * s * 0.5, drag: 1.5, g: 1.7 * k, life: sp(1.0, 1.7), c: i % 3 ? c : c2, kind: i % 4 ? K.dot : K.star, glow: 0.42, s0: 0.40 * k, s1: 0.07 * k }); } }

  // ---------- what a stadium can have ----------
  const lin = (c) => new T.Color().fromArray(MK.rgb(c));
  // a dome of struts, triangle by triangle
  function domeOf(D, R, cz) { // R: its three half widths, cz: where its middle is. D: d how fine, r how thick, c and c2 its colours, glass
    const g = new T.Group(), base = new T.IcosahedronGeometry(1, D.d), E = new T.EdgesGeometry(base, 0.01).attributes.position.array, at = (i) => V(E[i] * R[0], E[i + 1] * R[1], E[i + 2] * R[2] + cz), list = []; for (let i = 0; i < E.length; i += 6) if (E[i + 1] > -0.02 && E[i + 4] > -0.02) list.push([at(i), at(i + 3)]);
    const im = new T.InstancedMesh(new T.CylinderGeometry(D.r, D.r, 1, 6, 1), new T.MeshBasicMaterial({ fog: false }), list.length), o = new T.Object3D(), up = V(0, 1, 0), d = V(0, 0, 0), a = lin(D.c), b = lin(D.c2), c = new T.Color(); list.forEach(([p, q], i) => { d.subVectors(q, p); o.position.copy(p).addScaledVector(d, 0.5); o.scale.set(1, d.length(), 1); o.quaternion.setFromUnitVectors(up, d.normalize()); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, c.copy(b).lerp(a, clamp(0.25 + 0.6 * abs(d.x) + 0.3 * (o.position.y / R[1]), 0, 1))); }); im.frustumCulled = false; g.add(im);
    if (D.glass) { const m = new T.Mesh(base, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.BackSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor, uniforms: { uT: time }, vertexShader: 'varying vec3 vP,vN;void main(){vP=(modelMatrix*vec4(position,1.)).xyz;vN=normalize(position);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}', fragmentShader: 'varying vec3 vP,vN;uniform float uT;void main(){vec3 fn=normalize(cross(dFdx(vP),dFdy(vP)));vec3 v=normalize(vP-cameraPosition);float f=1.-abs(dot(v,fn));float h=fract(sin(dot(floor(fn*40.),vec3(12.9,78.2,37.7)))*43758.5);float sh=pow(max(0.,dot(reflect(v,fn),normalize(vec3(-.3,.8,.4)))),14.);gl_FragColor=vec4((vec3(.10,.34,.40)*pow(f,2.)*.45+vec3(.35,.8,.9)*sh*.55)*(.5+.7*h)*smoothstep(-.02,.06,vN.y),0.);}' })); m.scale.set(R[0], R[1], R[2]); m.position.z = cz; m.renderOrder = -7; m.frustumCulled = false; g.add(m); } else base.dispose();
    im.renderOrder = -8; return g;
  }
  // lights held up in the crowd, in waves of colour (k: how bright)
  function sticksOf(list, cols, k) { const n = Math.min(list.length, HIGH ? 1500 : 500), P = new Float32Array(n * 3), A = new Float32Array(n * 4), pal = cols.map(lin); for (let i = 0; i < n; i++) { const s = list[Math.floor(rnd() * list.length)]; P.set([s.x, s.y + 1.15, s.z], i * 3); const c = pal[Math.floor(rnd() * pal.length)]; A.set([c.r, c.g, c.b, rnd()], i * 4); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('aS', new T.BufferAttribute(A, 4));
    const m = new T.Points(g, new T.ShaderMaterial({ uniforms: { uT: time, uP: { value: 1 }, uK: { value: k || 0.55 } }, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor, vertexShader: 'attribute vec4 aS;uniform float uT,uP,uK;varying vec4 vC;void main(){vec3 p=position;p.x+=.25*sin(uT*2.2+p.z*.16);p.y+=.15*abs(sin(uT*2.2+p.z*.16));vec4 q=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*q;float w=.5+.5*sin(p.z*.09+p.x*.05-uT*1.4);gl_PointSize=min(26.,uP*(.55+.35*w)/max(1.,-q.z));vC=vec4(aS.rgb,uK*(.30+.70*w)*(.6+.4*sin(uT*3.*(.5+aS.w)+aS.w*50.)));}', fragmentShader: 'varying vec4 vC;void main(){float r=length(gl_PointCoord*2.-1.);float a=exp(-r*r*5.)*smoothstep(1.,.7,r)*vC.a;gl_FragColor=vec4((sqrt(vC.rgb)+.45*exp(-r*r*16.))*a,0.);}' })); m.frustumCulled = false; m.onBeforeRender = (r, sc2, cam) => { m.material.uniforms.uP.value = r.getContext().drawingBufferHeight / Math.tan(cam.fov * PI / 360) * 0.75; }; return m; }


  // ---------- poses ----------
  const pulse = (t, a, w) => Math.exp(-Math.pow((t - a) / w, 2)), ease = (a, b, t) => step(a, b, t);
  function hop(Q, t, h) { const q = clamp(t, 0, 1), a = sin(q * PI); Q.ll = Q.rl = 0.42 * (1 - a) + 0.06; Q.lk = Q.rk = 0.86 * (1 - a) + 0.12; Q.lf = Q.rf = 0.40 * (1 - a) - 0.5 * a; Q.float = a > 0.12 ? 1 : 0; return a * h; }
  function stand(Q, w) { Q.ll = Q.rl = 0.10; Q.lk = Q.rk = 0.20; Q.lf = Q.rf = 0.10; Q.lz = Q.rz = w || 0.12; }

  return { K, PI, TAU, sin, cos, abs, sqrt, rnd, hex: X.hex, clamp, mix, step, sp, any: (a) => a[Math.floor(rnd() * a.length)], V, time, rows, sp2, light, lamp, line, poly, star5, waves, rope, pines, tubes, city, weave, heavens, gilt, damask, ombre, laurel, CLOTH, cloth, seen, apart,
    UP, SOLE, CUFF, QTR, shoe, shoes, tri, glowS, shine, rainbow, badge, wing, SKY, DIP, NOISE, LOOKUP, skyMaker, heavensOf, DOTS, MARK, marks, beams, effects, RAIN, GOLD, PALE, studs, PARTY, boom, domeOf, sticksOf, lin, skipOn, pulse, ease, hop, stand };
};
