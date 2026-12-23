/*
 * Props vs Hunters: what a hunter is DRAWN as (index.html loads this after props.js and before its own script).
 *
 *   const H = window.PHHunter(LOOK, S);      LOOK = window.PHLook(...) from props.js, S = the shape maker it was given
 *   H.make(hi, vest) -> { body, thigh, shin, arms: [{ k: material name, g: geometry }, ...], gun, tip: geometry }
 *
 * A toy figure in a navy jumpsuit and a hi-vis vest, 1.87 m to the top of the helmet, front +z. It stands in the space the first
 * figure did: a shot at a hunter is tested against a plain box (0.3 m each side of the middle, 1.8 m tall) in index.html, and nothing
 * here changes that. body is in the model's own space; thigh hangs from the hip (0.92 m up, 0.12 m to each side), shin from the knee
 * (KNEE below the hip); arms from the middle of the shoulders (1.42 m), already bent round the blaster; gun and tip are in the
 * blaster's own space, its muzzle at (0, 0.01, 0.78). wardrobe.js puts the same blaster in its own hunters' hands.
 */
window.PHHunter = function (LOOK, S) {
  'use strict';
  const PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, abs = Math.abs, lerp = (a, b, t) => a + (b - a) * t, KNEE = .41;
  const { rbox, turn, curve, sweep, tube, slab, front, roundRect, barSec } = S, { Look, ball, pic, axle, stud, sheet } = LOOK.kit;
  const NAVY = '#39415e', DEEP = '#2a3047', DARK = '#1f222b', GREY = '#565d6e', SKIN = '#e8b48f', PACK = '#4d5878', REFL = '#f6f2df';
  // a body part of stacked rings: [height, half its width, half its depth, how far forward, how square (2 an oval)]
  const loft = (g, rings, seg, o) => {
    o = o || {}; if (!S.hi) seg = Math.max(8, Math.round(seg * .55)); const st = g.n, m = rings.length, pw = (v, p) => Math.sign(v) * Math.pow(abs(v), 2 / p);
    for (let i = 0; i <= seg; i++) { const t = i / seg * TAU; for (const [y, w, d, z, p] of rings) g.v((o.x || 0) + pw(sin(t), p || 2.4) * w, y, (z || 0) + pw(cos(t), p || 2.4) * d, 0, 0, 0, i / seg, y); }
    for (let i = 0; i < seg; i++) for (let k = 0; k < m - 1; k++) { const a = st + i * m + k, b = a + m; g.q(a, b, b + 1, a + 1); } return g.soft(st);
  };
  const limb = (g, pts, r0, r1, seg, puff) => tube(g, curve(pts, 4), 1, seg, { size: (t) => { const r = lerp(r0, r1, t) * (1 + (puff || 0) * sin(t * PI * 5) * (S.hi ? 1 : 0)); return [r, r]; } });

  const torso = [[.875, .13, .1, 0, 2.6], [.9, .168, .118, 0, 2.8], [.96, .182, .126, 0, 2.8], [1.05, .182, .124, 0, 2.7], [1.16, .2, .13, 0, 2.6], [1.28, .222, .134, 0, 2.6], [1.37, .226, .126, 0, 2.5], [1.425, .19, .106, 0, 2.4], [1.462, .12, .086, 0, 2.2], [1.49, .082, .078, .004, 2], [1.53, .078, .076, .008, 2]];
  const vestR = [[1.066, .188, .126, 0, 2.7], [1.062, .2, .139, 0, 2.7], [1.075, .206, .145, 0, 2.7], [1.17, .221, .15, 0, 2.7], [1.28, .24, .152, 0, 2.7], [1.365, .243, .143, 0, 2.6], [1.42, .206, .122, 0, 2.5], [1.452, .15, .104, 0, 2.3], [1.458, .13, .096, 0, 2.2], [1.45, .12, .088, 0, 2.2]];
  const at = (R, y, i) => { for (let k = 2; k < R.length; k++) if (y <= R[k][0]) { const a = R[k - 1], b = R[k]; return lerp(a[i], b[i], (y - a[0]) / (b[0] - a[0] || 1)); } return R[R.length - 1][i]; };
  const band = (g, y, h, o) => loft(g, [[y, at(vestR, y, 1) - .004, at(vestR, y, 2) - .004, 0, 2.7], [y + .002, at(vestR, y, 1) + o, at(vestR, y, 2) + o, 0, 2.7], [y + h - .002, at(vestR, y + h, 1) + o, at(vestR, y + h, 2) + o, 0, 2.7], [y + h, at(vestR, y + h, 1) - .004, at(vestR, y + h, 2) - .004, 0, 2.7]], 40);

  function body(vest) {
    const L = new Look(.1), hy = 1.655; L.fh = .001;
    L.add('pvCloth', NAVY, (g) => { loft(g, torso, 32); for (const e of [-1, 1]) ball(g, e * .222, 1.405, 0, .082, .074, .084, 14, 9); loft(g, [[1.475, .098, .092, .004, 2.1], [1.5, .1, .094, .006, 2.1], [1.528, .094, .09, .008, 2.1], [1.53, .084, .08, .008, 2.1]], 22); });
    L.add('pvCloth', vest, (g) => { loft(g, vestR, 40); for (const e of [-1, 1]) rbox(g, e * .125 - .044, 1.095, .132, e * .125 + .044, 1.158, .163, .012, 1); });
    L.add('pvSatin', REFL, (g) => { band(g, 1.18, .034, .004); band(g, 1.315, .034, .004); for (const e of [-1, 1]) sheet(g, 1, 6, (u, v) => { const y = 1.349 + v * .098, w = at(vestR, y, 1); return [e * (.105 + (u - .5) * .034 * e), y, -at(vestR, y, 2) * Math.pow(1 - Math.pow(Math.min(.99, .11 / w), 2.6), 1 / 2.6) - .004]; }, .003); });
    // belt, buckle, pouches, the radio on the chest and its curly lead
    L.add('pvSatin', DARK, (g) => {
      loft(g, [[.93, .176, .12, 0, 2.8], [.932, .194, .138, 0, 2.8], [.978, .195, .138, 0, 2.8], [.98, .176, .12, 0, 2.8]], 34); rbox(g, .125, .872, .085, .212, .985, .165, .016, 1); rbox(g, -.222, .865, -.05, -.17, .98, .06, .016, 1); rbox(g, -.15, .88, .1, -.075, .972, .158, .012, 1); tube(g, [1.075, 1.17, 1.28, 1.33, 1.365, 1.42, 1.452].map((y) => [0, y, at(vestR, y, 2) + .001]), .0045, 5);
      rbox(g, .062, 1.23, .14, .122, 1.325, .184, .009, 1); tube(g, [[.108, 1.32, .163], [.108, 1.39, .163]], .0055, 6); if (S.hi) { const P = []; for (let i = 0; i <= 36; i++) { const t = i / 36; P.push([lerp(.075, .14, t) + .0055 * cos(t * TAU * 9), lerp(1.24, 1.15, t) - .05 * sin(t * PI), .176 + .0055 * sin(t * TAU * 9)]); } tube(g, P, .0022, 4, { caps: 0 }); }
    });
    L.add('pvMetal', '#c9ced6', (g) => { rbox(g, -.036, .936, .134, .036, .974, .1465, .005, 1); for (const e of [-1, 1]) for (const y of [1.11, 1.145]) if (S.hi) stud(g, e * .125, y, .163, '+z', .005, .002, 6); });
    L.add('pvSatin', '#7cf29c', (g) => rbox(g, .072, 1.285, .1835, .112, 1.31, .1855, .002, 0), { flat: 1 });
    // the pack: what you see most of your own hunter
    L.add('pvCloth', PACK, (g) => { rbox(g, -.158, 1.09, -.312, .158, 1.445, -.135, .05, 2, { crown: [.004, .006, .01] }); rbox(g, -.118, 1.11, -.352, .118, 1.262, -.3, .024, 2, { crown: [0, 0, .006] }); for (const e of [-1, 1]) rbox(g, e * .15, 1.11, -.285, e * .186, 1.26, -.175, .016, 1); });
    L.add('pvCloth', '#3d4664', (g) => { rbox(g, -.162, 1.372, -.318, .162, 1.452, -.14, .034, 2); rbox(g, -.122, 1.232, -.358, .122, 1.268, -.298, .01, 1); });
    L.add('pvSatin', DARK, (g) => {
      for (const e of [-1, 1]) { sweep(g, curve([[e * .085, 1.375, -.3], [e * .085, 1.34, -.3245], [e * .085, 1.27, -.36], [e * .085, 1.2, -.3605]], 2), barSec(.022, .004, .001), { side: [1, 0, 0] }); sweep(g, curve([[e * .12, 1.43, -.14], [e * .13, 1.468, -.06], [e * .13, 1.445, .055], [e * .135, 1.36, .137], [e * .14, 1.24, .155], [e * .165, 1.12, .128]], 3), barSec(.045, .012, .004), { side: [1, 0, 0] }); }
      tube(g, curve([[-.03, 1.44, -.225], [-.026, 1.474, -.225], [.026, 1.474, -.225], [.03, 1.44, -.225]], 3), .007, 6); turn(g, [[.014, 1.4], [.014, 1.46], [.0085, 1.48], [.006, 1.5], [.005, 1.83], [.008, 1.835], [.008, 1.85], [0, 1.853]], 8, { x: .125, z: -.25 });
    });
    L.add('pvSatin', REFL, (g) => { rbox(g, -.1, 1.128, -.3595, .1, 1.148, -.35, .003, 0); }); L.print('hunt', (g) => pic(g, .144, .036, 0, 1.33, -.3245, PI), { m: 'pvDecal', flat: 1 }); L.add('pvMetal', '#c9ced6', (g) => { for (const e of [-1, 1]) rbox(g, e * .085 - .016, 1.292, -.366, e * .085 + .016, 1.316, -.351, .003, 1); });
    // a rolled mat under the pack's lid straps
    L.add('pvCloth', vest, (g) => { axle(g, [[0, 0], [.04, .001, 1], [.043, .006], [.043, .294], [.04, .299, 1], [0, .3]], 16, 'x', -.15, 1.05, -.262); }); L.add('pvSatin', DARK, (g) => { for (const e of [-1, 1]) axle(g, [[.04, 0], [.0455, .001], [.0455, .017], [.04, .018]], 16, 'x', e * .09 - .009, 1.05, -.262); });
    // the head
    L.add('pvMatte', SKIN, (g) => { loft(g, [[hy - .176, .03, .04, .035, 2], [hy - .168, .075, .085, .024, 2.1], [hy - .145, .112, .122, .014, 2.2], [hy - .1, .143, .15, .006, 2.3], [hy - .04, .16, .164, 0, 2.3], [hy + .03, .168, .17, 0, 2.2], [hy + .09, .16, .165, 0, 2.1]], 28); ball(g, 0, hy - .064, .17, .024, .022, .026, 10); for (const e of [-1, 1]) ball(g, e * .165, hy - .045, .002, .02, .036, .028, 10); });
    L.add('pvSatin', '#7a3f35', (g) => tube(g, curve([[-.048, hy - .104, .1455], [-.02, hy - .1165, .1545], [.022, hy - .1165, .1545], [.052, hy - .1, .144]], 4), .0048, 6), { flat: 1 });
    // helmet: a shell with a rolled rim, a ridge along the top, ear cups on a band, and the vest's colour round it
    const sh = (o, y0) => [[y0, .186 + o, .194 + o, -.004, 2.15], [hy + .06, .194 + o, .202 + o, -.004, 2.15], [hy + .1, .19 + o, .198 + o, -.004, 2.12], [hy + .14, .172 + o, .181 + o, -.004, 2.1], [hy + .175, .14 + o, .149 + o, -.004, 2.05], [hy + .2, .096 + o, .104 + o, -.004, 2], [hy + .212, .05 + o, .056 + o, -.004, 2], [hy + .216, .001, .001, -.004, 2]];
    L.add('pvSatin', DEEP, (g) => { loft(g, [[hy + .035, .172, .18, -.004, 2.15], [hy + .014, .184, .192, -.004, 2.15], ...sh(0, hy + .02)], 36); loft(g, [[hy - .12, .1, .05, -.115, 2.3], [hy - .115, .15, .082, -.105, 2.3], [hy - .05, .178, .11, -.09, 2.3], [hy + .02, .186, .118, -.078, 2.3]], 26); sweep(g, curve([[0, hy + .115, .19], [0, hy + .19, .125], [0, hy + .222, 0], [0, hy + .19, -.135], [0, hy + .11, -.2]], 4), barSec(.06, .016, .006), { side: [1, 0, 0] }); });
    L.add('pvSatin', vest, (g) => loft(g, [[hy + .022, .186, .194, -.004, 2.15], [hy + .024, .1965, .2045, -.004, 2.15], [hy + .054, .199, .207, -.004, 2.15], [hy + .056, .19, .198, -.004, 2.15]], 36));
    L.add('pvSatin', DARK, (g) => {
      for (const e of [-1, 1]) { axle(g, [[.034, 0], [.054, .004], [.058, .014], [.056, .036], [.046, .046], [.02, .049], [0, .05]], 18, e > 0 ? 'x' : '-x', e * .158, hy - .035, -.006); tube(g, curve([[e * .165, hy - .07, .03], [e * .14, hy - .13, .055], [e * .06, hy - .176, .068], [0, hy - .182, .07]], 3), .0075, 6, { caps: 0 }); }
      // the goggles' frame and strap
      sheet(g, 14, 4, (u, v) => { const t = (u - .5) * 2.25, b = v * 2 - 1, q = .186 + .008 * (1 - b * b); return [sin(t) * q * .98, hy + .001 + b * .05 * (1 - .28 * Math.pow(abs(u - .5) * 2, 4)), cos(t) * q]; }, .022); loft(g, [[hy - .022, .18, .182, -.004, 2.2], [hy - .02, .1905, .1935, -.004, 2.2], [hy + .016, .1905, .1935, -.004, 2.2], [hy + .018, .18, .182, -.004, 2.2]], 30);
      if (S.hi) { tube(g, curve([[-.205, hy - .06, .01], [-.2, hy - .115, .07], [-.13, hy - .125, .15], [-.075, hy - .115, .178]], 3), .0052, 6); ball(g, -.068, hy - .114, .18, .014, .011, .011, 8); }
    });
    L.add('pvGloss', (x, y) => LOOK.kit.blend('#e2661a', '#ffc766', (y - hy + .045) / .09), (g) => sheet(g, 12, 4, (u, v) => { const t = (u - .5) * 1.86, b = v * 2 - 1, q = .205 + .0105 * (1 - b * b); return [sin(t) * q * .98, hy + .001 + b * .036 * (1 - .2 * Math.pow(abs(u - .5) * 2, 4)) + .006 * Math.pow(Math.max(0, 1 - abs(t) * 5), 1) * (b < 0 ? 1 : 0), cos(t) * q]; }, .006), { flat: 1 });
    L.add('pvGloss', '#fff0cc', (g) => { for (const [a, w] of [[-.52, .1], [-.36, .04]]) sheet(g, 1, 3, (u, v) => { const t = a + u * w + v * .14, b = (v * 2 - 1) * .74, q = .2092 + .0103 * (1 - b * b); return [sin(t) * q * .98, hy + .001 + b * .036, cos(t) * q]; }, .001); }, { flat: 1 });
    return L.done();
  }
  function thigh() {
    const L = new Look(.001); L.add('pvCloth', NAVY, (g) => { limb(g, [[0, .05, 0], [0, -.1, .008], [0, -.25, .01], [0, -KNEE - .015, .004]], .108, .088, 16, .02); });
    L.add('pvCloth', DEEP, (g) => { for (const e of [-1, 1]) { rbox(g, e * .084, -.255, -.05, e * .112, -.12, .062, .012, 1); rbox(g, e * .086, -.145, -.054, e * .117, -.115, .066, .006, 1); } }); return L.done();
  }
  function shin() {
    const L = new Look(.001), y = KNEE - .92; // the floor, seen from the knee
    L.add('pvCloth', NAVY, (g) => { ball(g, 0, .002, .004, .089, .085, .089, 16, 8); limb(g, [[0, .02, .004], [0, -.12, -.004], [0, -.24, -.008], [0, y + .2, -.006]], .088, .079, 16, .025); });
    L.add('pvSatin', DARK, (g) => {
      loft(g, [[y + .15, .07, .078, -.006, 2.2], [y + .155, .09, .094, -.006, 2.2], [y + .215, .088, .092, -.008, 2.2], [y + .222, .078, .082, -.008, 2.2]], 20);
      // the boot: heel to toe, fuller at the toe
      loft(g, [[y + .02, .09, .155, .05, 2.8], [y + .05, .098, .162, .052, 2.8], [y + .085, .095, .15, .042, 2.6], [y + .115, .09, .118, .014, 2.4], [y + .15, .085, .094, -.004, 2.3], [y + .175, .08, .088, -.006, 2.2]], 24);
      // knee pad and its strap
      sheet(g, 6, 6, (u, v) => { const [a, b] = LOOK.kit.squircle(u * 2 - 1, v * 2 - 1, 4), t = a * .82; return [sin(t) * .1, -.012 + b * .082, .004 + cos(t) * .1 + .014 * (1 - a * a) * (1 - b * b)]; }, .016); loft(g, [[-.058, .084, .084, .002, 2], [-.056, .0935, .0935, .002, 2], [-.034, .0935, .0935, .002, 2], [-.032, .084, .084, .002, 2]], 20);
    });
    L.add('pvSatin', GREY, (g) => { loft(g, [[y + .001, .09, .16, .05, 2.8], [y + .004, .102, .168, .052, 2.8], [y + .024, .103, .17, .052, 2.8], [y + .027, .09, .156, .05, 2.8]], 24); if (S.hi) for (let i = 0; i < 4; i++) tube(g, curve([[-.034, y + .118 + i * .026, .108 - i * .0145 + (i < 1 ? .006 : 0)], [0, y + .126 + i * .026, .121 - i * .016], [.034, y + .118 + i * .026, .108 - i * .0145 + (i < 1 ? .006 : 0)]], 2), .0042, 5, { caps: 0 }); }); return L.done();
  }
  function arms() {
    const L = new Look(.001); L.fh = -9;
    const R = [[.238, -.012, 0], [.283, -.14, -.012], [.29, -.236, .01], [.279, -.206, .1], [.265, -.158, .172]], F = [[-.238, -.012, 0], [-.196, -.12, .07], [-.085, -.196, .185], [.05, -.176, .31], [.168, -.136, .425]];
    L.add('pvCloth', NAVY, (g) => { limb(g, R, .08, .05, 14, .03); limb(g, F, .08, .05, 14, .03); });
    L.add('pvSatin', DARK, (g) => {
      // elbow pads, cuffs, gloves with fingers wrapped round the grip and under the fore end
      ball(g, .292, -.244, -.004, .054, .056, .056, 10); ball(g, -.092, -.212, .176, .052, .054, .054, 10);
      const cuff = (a, b) => tube(g, [a, b], .058, 12); cuff([.271, -.176, .142], [.266, -.162, .168]); cuff([.142, -.146, .397], [.168, -.137, .423]);
      rbox(g, .228, -.2, .162, .292, -.112, .232, .024, 2); rbox(g, .172, -.166, .418, .262, -.112, .53, .024, 2);
      for (let i = 0; i < 4; i++) { const y = -.122 - i * .021; if (i) tube(g, curve([[.29, y, .2], [.287, y - .002, .238], [.258, y - .003, .25], [.234, y, .236]], 2), .0112, 6); const z = .43 + i * .0255; tube(g, curve([[.246, -.148, z], [.288, -.146, z], [.301, -.12, z], [.294, -.096, z]], 2), .0118, 6); }
      tube(g, curve([[.288, -.12, .2], [.284, -.108, .245], [.274, -.104, .275]], 2), .0108, 6); tube(g, curve([[.236, -.12, .196], [.23, -.1, .222], [.23, -.094, .25]], 2), .0125, 6); tube(g, curve([[.2, -.128, .45], [.206, -.1, .46], [.22, -.084, .475]], 2), .0125, 6);
    });
    L.add('pvSatin', REFL, (g) => { tube(g, [[-.2, -.112, .066], [-.186, -.127, .081]], .0775, 14); tube(g, [[.281, -.128, -.0115], [.284, -.147, -.012]], .074, 14); }); return L.done();
  }
  // the blaster: a toy. gun: everything dark, tip: everything orange
  function blaster() {
    const plain = (fn) => { const L = new Look(.001); L.fh = -9; L.add('pvSatin', '#ffffff', fn, { flat: 1 }); return L.done()[0].g; };
    const gun = plain((g) => {
      const side = (O, w, b) => { const st = g.n; slab(g, O.map(([z, y]) => [z, y]), front(-w / 2), w, b, b); g.move(st, { ry: -PI / 2 }); };
      side([[-.055, -.045], [.16, -.05], [.45, -.044], [.47, -.03], [.47, .046], [.44, .062], [.02, .062], [-.055, .03]], .07, .012);                 // receiver
      side([[-.29, -.105], [-.275, -.115], [-.25, -.11], [-.06, -.045], [-.05, .025], [-.06, .034], [-.28, .03], [-.29, .02]], .052, .014); rbox(g, -.031, -.118, -.302, .031, .036, -.28, .008, 1);   // stock and its pad
      side([[.0, -.05], [.075, -.05], [.052, -.165], [.045, -.172], [-.01, -.172], [-.018, -.162]], .048, .014);                                  // grip
      side([[.19, -.045], [.285, -.045], [.3, -.205], [.292, -.214], [.215, -.214], [.206, -.206]], .046, .008); for (let i = 0; i < 3; i++) rbox(g, -.0255, -.18 + i * .04, .208, .0255, -.166 + i * .04, .294, .003, 1);   // magazine, ribbed
      tube(g, curve([[0, -.05, .085], [0, -.092, .1], [0, -.095, .15], [0, -.05, .18]], 3), .006, 6); tube(g, curve([[0, -.05, .125], [0, -.068, .122], [0, -.082, .13]], 2), .006, 6);
      axle(g, [[.0, 0], [.024, .001, 1], [.024, .05], [.019, .056], [.019, .262], [0, .264]], 14, 'z', 0, .01, .46); for (let i = 0; i < (S.hi ? 5 : 3); i++) axle(g, [[.018, 0], [.0265, .002], [.0265, .012], [.018, .014]], 14, 'z', 0, .01, .53 + i * .032);
      rbox(g, -.017, .058, .03, .017, .07, .42, .003, 1); if (S.hi) for (let i = 0; i < 12; i++) rbox(g, -.0195, .066, .04 + i * .031, .0195, .0755, .054 + i * .031, .002, 0);
      for (const z of [.085, .2]) rbox(g, -.018, .068, z - .014, .018, .09, z + .014, .004, 1); axle(g, [[.018, 0], [.03, .001, 1], [.031, .006], [.031, .034], [.022, .05], [.022, .15], [.031, .168], [.034, .176], [.034, .212], [.03, .214, 1], [.026, .204], [0, .202]], 18, 'z', 0, .108, .035);
      for (const e of [-1, 1]) { rbox(g, e * .034, -.012, .1, e * .0385, .034, .2, .006, 1); if (S.hi) for (const [z, y] of [[-.02, .012], [.06, -.028], [.4, .036]]) stud(g, e * .0345, y, z, e > 0 ? '+x' : '-x', .007, .003, 7); }
    });
    const tip = plain((g) => {
      axle(g, [[.021, 0], [.03, .002], [.032, .01], [.032, .058], [.028, .068], [.02, .07, 1], [.018, .06], [0, .058]], 16, 'z', 0, .01, .703); rbox(g, -.037, -.072, .275, .037, -.022, .462, .014, 2);
      for (const e of [-1, 1]) { rbox(g, e * .0335, .012, .235, e * .0375, .032, .43, .004, 1); rbox(g, e * .0335, -.004, .118, e * .0405, .024, .182, .005, 1); } axle(g, [[.0225, 0], [.0238, .002], [.0238, .014], [.0225, .016]], 16, 'z', 0, .108, .125);
    });
    return { gun, tip };
  }
  const made = {}, guns = {};
  return {
    KNEE,
    make(hi, vest) {
      vest = vest || '#ff7a1a'; const key = (hi ? 'h' : 'l') + vest; if (made[key]) return made[key]; const was = S.hi; S.hi = !!hi;
      try { const b = guns[hi] || (guns[hi] = blaster()); return made[key] = { body: body(vest), thigh: thigh(), shin: shin(), arms: arms(), gun: b.gun, tip: b.tip }; } finally { S.hi = was; }
    },
  };
};
