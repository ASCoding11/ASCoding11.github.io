/*
 * Wet Paint: six spare visitors (WP.CAST, added to cast.js's list). They are not in the game: with the museum full of exact
 * doubles, three looks are enough, and three are easier to learn and to hide among. These are kept, whole and
 * working, on museummodels.html with the rest of the spares. Load after cast.js; never on index.html or cast.html, where
 * every visitor in the list walks the museum.
 */
(function () {
  'use strict';
  var WP = window.WP, K = WP.TAILOR, C = WP.CASTPAL, add = K.add, mix = WP.Figure.mix, PI = Math.PI, TAU = PI * 2;
  var onHead = K.onHead, hat = K.hat, lump = K.lump, specs = K.specs, tache = K.tache, beard = K.beard, buttons = K.buttons, strap = K.strap, ring = K.ring, bob = K.bob, rng = K.rng, lerp = K.lerp, clamp = K.clamp;

  add('magnolia', 'Magnolia', 'visitor',
    ['The Opera Fan', 'Dressed for the opera, which starts at eight. The museum has better acoustics, and she has been asked not to test them again.', 'Glides, chin up, as though there is a carpet.', 'A hand on her heart. She may sing.'],
    ['La aficionada a la ópera', 'Vestida para la ópera, que empieza a las ocho. El museo tiene mejor acústica, y ya le pidieron que no la pruebe otra vez.', 'Se desliza, mentón en alto, como si hubiera alfombra.', 'Una mano en el corazón. Puede que cante.'],
    function () {
      return {
        shape: { height: 0.03, belly: 0.005 }, skin: '#8d5636', hair: C.raven, colors: { top: C.plum, bottom: C.plum, leg: '#8d5636', hand: C.pearl, sleeve: '#8d5636', skirt: C.plum },
        build: { arm: { sleeve: 0 }, skirt: { from: 0.42, to: 0.1, r: 0.45, rz: 0.44, curve: 0.7, swing: 0.75 }, shoe: { color: C.gold, sole: C.plumDark, kind: 'point' } },
        face: { eyeR: 1.6, eyeX: 0.076, lash: 0.026, brow: [0.05, 0.0065, 0.006], browY: 0.07, nose: { kind: 'ball', r: 0.027, w: 1.15 }, noseCol: '#7a4429', noseY: -0.036, mouthY: -0.088, mouthW: 0.062, lip: C.lips, lipR: 0.012, blush: '#b8553f' },
        paint: {
          arm: function (P) { P.band(0, P.s(0.55), C.pearl); P.band(P.s(0.57), P.s(0.53), mix(C.pearl, '#000000', 0.1)); },       // long gloves
          skirt: function (P) { P.vstripes(22, C.plumDark, 0.18); P.band(0, 0.06, C.gold); }
        },
        extras: function (X) {
          var h = X.m.head, i, a;
          // turban: a big soft wrap with a twist at the front, a brooch and a feather
          bob(X, { front: 0.1, down: -0.02, pad: 0.012, part: 0.4 }, C.raven);
          var w = X.region(120, 70, C.turquoise); for (i = 0; i < 7; i++) w.P.line([[0, i / 6 + 0.1], [0.3, i / 6 - 0.06], [0.5, i / 6 + 0.02], [0.7, i / 6 - 0.06], [1, i / 6 + 0.1]], 1.7, mix(C.turquoise, '#000000', 0.24));
          X.add(X.warp(onHead(X, X.ball({ rx: 0.252, ry: 0.15, rz: 0.25, rings: 12, segs: 26 }), [0, 0.17, -0.02], [-0.2, 0, 0]), function (x, y, z) { var n = 1 + 0.022 * Math.sin(y * 95 + Math.abs(x) * 24); return [x * n, y, h.cz + (z - h.cz) * n]; }), w.r, 'head');
          X.add(onHead(X, X.ball({ rx: 0.05, ry: 0.075, rz: 0.04, rings: 8, segs: 12 }), [0, 0.19, 0.212], [-0.3, 0, 0.1]), mix(C.turquoise, '#ffffff', 0.16), 'head');
          X.add(onHead(X, X.ball({ rx: 0.024, ry: 0.03, rz: 0.014, rings: 6, segs: 10 }), [0, 0.19, 0.25], [-0.2, 0, 0]), C.gold, 'head', 0.6);
          var f = []; for (i = 0; i <= 8; i++) { a = i / 8; f.push([0.01 + 0.06 * a * a, 0.23 + 0.2 * a - 0.03 * a * a * a, 0.215 - 0.17 * a * a]); }
          X.add(onHead(X, X.tube(f, function (t) { return 0.008 + 0.032 * Math.sin(Math.min(1, t * 1.02) * PI) * (0.4 + t * 0.6); }, { rs: 7 }), [0, 0, 0]), C.peach, 'head', 0.8);
          X.sym(X.xf(X.ball({ rx: 0.018, ry: 0.026, rz: 0.018, rings: 6, segs: 8 }), { p: X.on(h.cy - 0.055, 1.5, 0.014) }), C.gold, 'head', 0.6);
          // pearls, and a fluffy stole off the shoulders
          for (i = 0; i < 15; i++) { a = lerp(-1.25, 1.25, i / 14); var y = X.round.join - 0.035 - 0.05 * Math.cos(a) * Math.cos(a); X.add(X.cling(X.xf(X.ball({ rx: 0.0165, ry: 0.0165, rz: 0.0165, rings: 5, segs: 7 }), { p: X.on(y, a, 0.012) })), C.pearl, null, 0.4); }
          var st = [], j, t; for (j = 0; j <= 9; j++) { t = 1 - j / 9; st.push(X.on(X.round.join - 0.085 - 0.27 * t, 0.5 - 0.1 * Math.sin(t * PI * 0.8), 0.028)); }
          for (j = 1; j < 30; j++) { a = lerp(0.5, TAU - 0.5, j / 30); st.push(X.on(X.round.join - 0.085 + 0.02 * Math.pow(Math.sin(a), 2) - 0.03 * (0.5 - 0.5 * Math.cos(a)), a, 0.03 + 0.045 * Math.pow(Math.sin(a), 4))); }
          for (j = 9; j >= 0; j--) { t = 1 - j / 9; st.push(X.on(X.round.join - 0.085 - 0.27 * t, -0.5 + 0.1 * Math.sin(t * PI * 0.8), 0.028)); }
          st = new THREE.CatmullRomCurve3(st.map(function (q) { return new THREE.Vector3(q[0], q[1], q[2]); })).getSpacedPoints(84).map(function (v) { return [v.x, v.y, v.z]; });
          X.add(X.cling(X.warp(X.tube(st, function (q) { return 0.05 * (1 - 0.35 * Math.pow(Math.abs(q * 2 - 1), 10)); }, { rs: 9 }), function (x, y, z) { var v = 0.011 * Math.sin(x * 61 + y * 47) + 0.009 * Math.sin(z * 73 - y * 58 + 1) + 0.007 * Math.sin((x + z) * 97); return [x * (1 + v * 2.2), y + v, z * (1 + v * 2.2)]; })), C.mint);
          X.belt(0.6, 0.045, 0.012, C.gold, null, 0.6);
        },
        gait: { cadence: 1.4, stride: 0.44, bounce: 0.004, sway: 0.03, twist: 0.14, chin: -0.08, armOut: 0.12, admire: 'heart', smile: 0.7 }
      };
    });

  add('quill', 'Professor Quill', 'visitor',
    ['The Lecturer', 'Will explain any picture in the building to anyone standing near it. He is right about four times in ten.', 'Quick little steps, late for a lecture he gave yesterday.', 'Points at the important bit, then at another one.'],
    ['El catedrático', 'Explica cualquier cuadro del edificio a quien tenga cerca. Acierta unas cuatro veces de cada diez.', 'Pasitos rápidos, tarde para una clase que dio ayer.', 'Señala la parte importante, y luego otra.'],
    function () {
      return {
        shape: { height: 0.04, belly: -0.01 }, skin: '#f3cdb2', hair: C.white, colors: { top: C.wine, bottom: C.brown, sleeve: C.mustard, leg: C.brown },
        build: { trouser: 1, trouserR: 0.012, arm: { cuff: 0.012 }, shoe: { color: C.chestnut, sole: C.brown } },
        face: { eyeR: 1.35, eyeX: 0.078, brow: [0.07, 0.014, 0.006], browY: 0.078, browCol: C.white, nose: { kind: 'cone', len: 0.095, r: 0.027, droop: 0.12 }, noseCol: '#e59c82', noseY: -0.022, mouthY: -0.098, mouthW: 0.07, blush: '#f0a08c' },
        paint: {
          torso: function (P) { P.band(P.y(0.4), P.y(0.905), C.wine); P.band(P.y(0.862), P.y(0.905), C.white); P.poly([[0.44, P.y(0.9)], [0.56, P.y(0.9)], [0.5, P.y(0.72)]], C.white); },
          arm: function (P) { P.dot(0.0, P.s(0.5), 9, C.leather); P.dot(1.0, P.s(0.5), 9, C.leather); P.band(P.s(1), P.s(0.95), C.white); tweed(P, C.mustard, 9, 14); }
        },
        extras: function (X) {
          var i, r = rng(5), h = X.m.head;
          // a cloud of white hair that has never met a comb
          bob(X, { front: 0.135, down: -0.05, pad: 0.03, part: 0.4 }, C.white);
          [[0, 0.215, 0.12, 0.085, 0.06], [0.085, 0.24, 0.04, 0.1, 0.085], [-0.09, 0.235, 0.05, 0.095, 0.08], [0.01, 0.275, -0.03, 0.12, 0.09], [0.19, 0.15, 0.03, 0.09, 0.1], [-0.195, 0.145, 0.025, 0.092, 0.1], [0.225, 0.04, -0.02, 0.075, 0.095], [-0.23, 0.035, -0.02, 0.075, 0.09], [0.12, 0.19, -0.13, 0.11, 0.11], [-0.12, 0.185, -0.135, 0.115, 0.11], [0.0, 0.1, -0.21, 0.12, 0.12], [0.15, 0.03, -0.17, 0.09, 0.1], [-0.15, 0.025, -0.17, 0.09, 0.1]].forEach(function (q, n) {
            X.add(onHead(X, lump(X, { rx: q[3], ry: q[4], rz: q[3], rings: 8, segs: 12 }, n + 2, 0.1, 3.4), [q[0], q[1], q[2]], [0.3 * r(), r(), 0.4 * (r() - 0.5)]), C.white, 'head', 0.8);
          });
          specs(X, { rx: 0.05, ry: 0.05, r: 0.0065, color: C.brass, half: true, y: -0.012, pad: 0.034 });
          tache(X, { w: 0.05, y: 0.03, r0: 0.015, r1: 0.005, droop: 0.012, color: C.white });
          // tweed jacket, bow tie
          var j = X.region(300, 130, C.mustard); tweed(j.P, C.mustard, 44, 12); j.P.rect(0, 0, 0.014, 1, C.mustardDark); j.P.rect(0.986, 0, 1, 1, C.mustardDark); [0.1, 0.9].forEach(function (u) { j.P.rect(u - 0.05, 0.26, u + 0.05, 0.31, C.mustardDark); });
          j.P.poly([[0, 0.5], [0.045, 0.82], [0.05, 1], [0, 1]], C.mustardDark); j.P.poly([[1, 0.5], [0.955, 0.82], [0.95, 1], [1, 1]], C.mustardDark);
          X.add(X.layer({ y0: function (a) { return 0.35 + 0.05 * Math.pow(Math.max(0, Math.cos(a)), 6); }, y1: 0.875, a0: function (k) { return 0.16 + 0.3 * k; }, a1: function (k) { return TAU - 0.16 - 0.3 * k; }, hang: 0.6, rings: 11, segs: 30, pad: function (k) { return 0.024 + 0.006 * (1 - k); } }), j.r);
          buttons(X, [0.68, 0.61, 0.54], 0, C.brass, 0.012);
          bow(X, 0.885, C.bottle, 0.066);
        },
        gait: { cadence: 2.1, stride: 0.42, bounce: 0.012, lean: 0.07, armSwing: 0.32, elbow: 0.7, admire: 'point', smile: 0.5 }
      };
    });

  add('kofi', 'Kofi', 'visitor',
    ['The DJ', 'Plays three nights a week and naps in the reading room in between. The headphones are on. The music is not.', 'Every step lands on the beat. Which beat is up to him.', 'Nods along, as if the painting has a rhythm.'],
    ['El DJ', 'Pincha tres noches por semana y entre medias duerme la siesta en la sala de lectura. Lleva los auriculares puestos. Sin música.', 'Cada paso cae al ritmo. Cuál, lo decide él.', 'Mueve la cabeza, como si el cuadro tuviera ritmo.'],
    function () {
      return {
        shape: { height: -0.01, belly: -0.005 }, skin: '#6f4529', hair: C.raven, colors: { top: C.orange, bottom: C.teal, sleeve: C.orange, leg: C.teal },
        build: { trouser: 0.95, trouserR: 0.018, arm: { cuff: 0.014 }, shoe: { color: C.white, sole: C.orange, kind: 'boot', w: 0.165 } },
        face: { eyeR: 1.5, eyeX: 0.076, brow: [0.056, 0.01, 0.003], browY: 0.064, nose: { kind: 'ball', r: 0.031, w: 1.25, h: 0.85 }, noseCol: '#8a583a', noseY: -0.032, mouthY: -0.09, mouthW: 0.095, lip: '#2b140e', lipR: 0.008 },
        paint: {
          torso: function (P) { zigzag(P, P.y(0.34), P.y(0.9)); },
          arm: function (P) { zigzag(P, P.s(0.94), 1, 5); P.band(P.s(1), P.s(0.93), C.violet); },
          leg: function (P) { P.rect(0.71, 0, 0.79, 1, C.white); }
        },
        extras: function (X) {
          var h = X.m.head;
          X.add(onHead(X, lump(X, { rx: 0.31, ry: 0.25, rz: 0.27, rings: 14, segs: 24 }, 3, 0.03, 4), [0, 0.165, -0.075], [-0.25, 0, 0]), C.raven, 'head');
          // headphones: an arc over the hair, big cups on the ears
          var P = [], i; for (i = 0; i <= 16; i++) { var a = lerp(-0.06, PI + 0.06, i / 16); P.push([Math.cos(a) * 0.318, 0.05 + Math.sin(a) * 0.375, -0.055]); }
          X.add(onHead(X, X.tube(P, 0.017, { rs: 7 }), [0, 0, 0]), C.yellow, 'head', 0.8);
          X.sym(X.xf(X.ball({ rx: 0.045, ry: 0.082, rz: 0.075, sq: 2.6, rings: 8, segs: 14 }), { p: [0.258 * h.rx / 0.2215, h.cy + 0.02, h.cz - 0.02], r: [0, 0, 0.1] }), C.yellow, 'head');
          X.sym(X.xf(X.ball({ rx: 0.018, ry: 0.052, rz: 0.048, rings: 6, segs: 12 }), { p: [0.258 * h.rx / 0.2215 + 0.042, h.cy + 0.024, h.cz - 0.02], r: [0, 0, 0.1] }), C.violet, 'head', 0.7);
          X.add(X.xf(X.ball({ rx: 0.034, ry: 0.024, rz: 0.018, rings: 6, segs: 10 }), { p: [0, X.m.mouthY - 0.036, X.headPt(0, X.m.mouthY - 0.036) + 0.004] }), C.raven, 'head', 0.7);
          ring(X, -0.03, 0.026, C.violet, { rs: 8 });
          X.belt(0.345, 0.05, 0.02, C.violet, null, 0.8);
        },
        gait: { cadence: 1.55, stride: 0.5, bounce: 0.03, sway: 0.045, drop: 0.05, headBob: 0.09, armSwing: 0.6, admire: 'nod', smile: 0.6 }
      };
    });

  add('dunn', 'Skipper Dunn', 'visitor',
    ['The Old Sailor', 'Forty years at sea. Has stood before the shipwreck painting for an hour, and says that is not how you do it.', 'Rolls from side to side. The floor has not moved.', 'Rocks on his heels, hands behind him, unconvinced by the waves.'],
    ['El viejo marinero', 'Cuarenta años en el mar. Lleva una hora ante el cuadro del naufragio y dice que así no se hace.', 'Se balancea de lado a lado. El suelo no se ha movido.', 'Se mece sobre los talones, manos atrás, sin creerse las olas.'],
    function () {
      return {
        shape: { height: -0.02, belly: 0.012 }, skin: '#e8b08c', hair: C.white, colors: { top: C.navy, bottom: C.navy, sleeve: C.yellow, leg: C.navy },
        build: { trouser: 0.7, trouserR: 0.012, arm: { cuff: 0.022, flare: 0.01 }, shoe: { color: C.rubber, sole: C.grey, kind: 'boot', w: 0.165 } },
        face: { eyeR: 1.3, eyeX: 0.07, brow: [0.07, 0.013, -0.004], browY: 0.058, browCol: C.white, nose: { kind: 'ball', r: 0.042, h: 0.9 }, noseCol: '#d8694c', noseY: -0.036, mouthY: -0.105, mouthW: 0.06, blush: '#e07a5c' },
        paint: { torso: function (P) { P.hstripes(P.y(0.4), P.y(0.905), 9, C.white, 0.42); }, arm: function (P) { P.band(P.s(1), P.s(0.88), C.yellowDark); } },
        extras: function (X) {
          var h = X.m.head;
          beard(X, { len: 0.12, lip: 0.02, color: C.white, pad: 0.05, waves: 13, w: 1.4, ear: 0.09 }); tache(X, { w: 0.066, y: 0.032, r0: 0.021, r1: 0.009, droop: 0.03, color: C.white });
          bob(X, { front: 0.12, down: -0.06, pad: 0.014, part: 0.42 }, C.white);
          // sou'wester: the brim is short in front and long down the back
          hat(X, 0.095, [[0.98, 0], [1.42, -0.02], [1.46, -0.012], [1.4, 0.0], [1.05, 0.022], [1.02, 0.07], [0.9, 0.12], [0.6, 0.15], [0.02, 0.158]], C.yellow, { segs: 28, r: [-0.14, 0, 0], warp: function (x, y, z) { var l = Math.sqrt(x * x + z * z), b = l > 0.215 ? (l - 0.215) / 0.09 : 0, k = 0.5 - 0.5 * Math.cos(Math.atan2(x, z)); return [x * (1 + 0.06 * b * k), y - 0.075 * b * k * k + 0.02 * b * (1 - k), z - 0.1 * b * k * k * (z < 0 ? 1 : 0)]; } });
          hat(X, 0.118, [[1.075, -0.002], [1.1, 0.006], [1.09, 0.022], [1.06, 0.028]], C.yellowDark, { r: [-0.14, 0, 0] });
          // the oilskin: hangs from the belly, open at the top over a striped jersey
          var j = X.region(300, 130, C.yellow); j.P.band(0, 0.04, C.yellowDark); j.P.rect(0, 0, 0.02, 1, C.yellowDark); j.P.rect(0.98, 0, 1, 1, C.yellowDark); j.P.band(0.76, 0.785, C.yellowDark); j.P.line([[0.5, 0.04], [0.5, 0.76]], 1.8, C.yellowDark); [0.1, 0.9].forEach(function (u) { j.P.rect(u - 0.055, 0.2, u + 0.055, 0.38, mix(C.yellow, '#ffffff', 0.14)); j.P.rect(u - 0.06, 0.34, u + 0.06, 0.4, C.yellowDark); });
          X.add(X.layer({ y0: function (a) { return 0.27 + 0.012 * Math.sin(a * 7); }, y1: 0.885, a0: function (k) { return 0.1 + 0.42 * Math.pow(k, 3); }, a1: function (k) { return TAU - 0.1 - 0.42 * Math.pow(k, 3); }, hang: 1, rings: 12, segs: 32, pad: function (k) { return 0.026 + 0.035 * (1 - k) * (1 - k); } }), j.r);
          ring(X, -0.035, 0.03, C.yellow, { a0: 0.62, a1: TAU - 0.62, n: 24 });
          [0.7, 0.59, 0.48].forEach(function (y) { var z = X.torsoPt(0, y, 0.045) + (y < X.round.wide ? 0.008 : 0); X.add(X.cling(X.xf(X.ball({ rx: 0.045, ry: 0.012, rz: 0.011, rings: 6, segs: 10 }), { p: [0, y, z] })), C.bark, null, 0.5); });
        },
        gait: { cadence: 1.3, stride: 0.5, sway: 0.065, drop: 0.09, twist: 0.08, armOut: 0.14, armSwing: 0.3, admire: 'heels', smile: 0.2, toe: 0.32 }
      };
    });

  add('lotte', 'Lotte', 'visitor',
    ['The Baker', 'On her break from the café kitchen. Everything she touches ends up with a little flour on it, the bench included.', 'Brisk and bouncy, one eye on the clock.', 'Tilts her head. It needs ten more minutes.'],
    ['La panadera', 'En su descanso de la cocina del café. Todo lo que toca acaba con un poco de harina, el banco también.', 'Ágil y saltarina, con un ojo en el reloj.', 'Inclina la cabeza. Le faltan diez minutos.'],
    function () {
      return {
        shape: { height: -0.05, belly: 0.008, head: 0.004 }, skin: '#f8d3b8', hair: C.chestnut, colors: { top: C.pinkPale, bottom: C.grey, sleeve: C.pinkPale, leg: C.grey },
        build: { trouser: 1, trouserR: 0.012, arm: { sleeve: 0.5, cuff: 0.024 }, shoe: { color: C.white, sole: C.grey } },
        face: { eyeR: 1.75, eyeX: 0.08, lash: 0.018, brow: [0.04, 0.007, 0.004], browY: 0.07, browCol: C.chestnut, nose: { kind: 'ball', r: 0.022 }, noseCol: '#ee9b86', noseY: -0.03, mouthY: -0.082, mouthW: 0.085, blush: '#f7808a' },
        paint: {
          torso: function (P) { P.vstripes(34, C.pink, 0.45, 0.1, P.y(0.9)); P.band(0, P.y(0.42), C.grey); },
          arm: function (P) { P.vstripes(8, C.pink, 0.45, P.s(0.44), 1); P.band(P.s(0.5), P.s(0.43), C.white); },
          leg: function (P) { P.vstripes(8, C.greyDark, 0.2); P.hstripes(0, 1, 10, C.greyDark, 0.2); },
          head: function (P, f) { var q = P.at(-0.12, f.eyeY - 0.06); P.dot(q[0], q[1], 5, C.flour); P.dot(q[0] + 0.012, q[1] + 0.012, 3, C.flour); }
        },
        extras: function (X) {
          var h = X.m.head, i;
          bob(X, { front: 0.105, down: -0.045, pad: 0.02, part: 0.42 }, C.chestnut);
          X.add(onHead(X, lump(X, { rx: 0.085, ry: 0.08, rz: 0.075, rings: 9, segs: 14 }, 8, 0.05, 3), [0, -0.01, -0.27]), C.chestnut, 'head');
          // toque: a tall band and a puffy top that flops to one side
          hat(X, 0.105, [[1.0, -0.01], [1.05, 0], [1.03, 0.09], [0.98, 0.098]], C.white, { r: [-0.1, 0, 0.04] });
          X.add(X.warp(onHead(X, X.ball({ rx: 0.245, ry: 0.115, rz: 0.235, rings: 12, segs: 30 }), [-0.02, 0.27, -0.03], [-0.1, 0, 0.12]), function (x, y, z) { var a = Math.atan2(x, z - h.cz), n = 1 + 0.045 * Math.sin(a * 9); return [x * n, y, h.cz + (z - h.cz) * n]; }), C.white, 'head');
          // apron: bib and skirt over the front, ties round the back with a bow
          var ap = X.region(170, 130, C.white); ap.P.band(0, 0.035, C.pink); ap.P.rect(0.3, 0.2, 0.7, 0.42, mix(C.white, '#c9b9a0', 0.35)); ap.P.rect(0.31, 0.21, 0.69, 0.41, C.white); [[0.62, 0.62, 7], [0.4, 0.7, 5], [0.7, 0.12, 6]].forEach(function (q) { ap.P.dot(q[0], q[1], q[2], mix(C.white, '#cdbfa8', 0.4)); });
          X.add(X.layer({ y0: function (a) { return 0.3 + 0.05 * a * a; }, y1: 0.86, a0: function (k) { return -lerp(1.3, 0.5, Math.pow(clamp((k - 0.3) / 0.35, 0, 1), 1)); }, a1: function (k) { return lerp(1.3, 0.5, Math.pow(clamp((k - 0.3) / 0.35, 0, 1), 1)); }, hang: 0.9, rings: 12, segs: 18, pad: 0.022 }), ap.r);
          strap(X, [[0.56, 1.2], [0.56, 2.2], [0.56, PI]], 0.014, C.white, 0.012); strap(X, [[0.56, -1.2], [0.56, -2.2], [0.56, -PI]], 0.014, C.white, 0.012);
          [1, -1].forEach(function (k) { X.add(X.cling(X.xf(X.ball({ rx: 0.075, ry: 0.036, rz: 0.018, rings: 6, segs: 10 }), { p: X.on(0.575, PI - k * 0.2, 0.026), r: [0, k * 0.2, k * -0.3] })), C.white, null, 0.7); });
          for (i = 0; i < 2; i++) strap(X, [[0.845, (i ? -1 : 1) * 0.42], [0.885, (i ? -1 : 1) * 0.62], [0.905, (i ? -1 : 1) * 1.3], [0.9, (i ? -1 : 1) * PI]], 0.016, C.white, 0.014);
        },
        gait: { cadence: 2.1, stride: 0.5, bounce: 0.026, sway: 0.024, armSwing: 0.55, elbow: 0.5, admire: 'tilt', smile: 0.8 }
      };
    });

  add('wren', 'Wren', 'visitor',
    ['The Violinist', 'Early for rehearsal and hiding from the conductor. The case holds a violin. Mostly.', 'Neat, even steps, exactly in four-four.', 'Still as a statue, then a tiny bow.'],
    ['La violinista', 'Llegó temprano al ensayo y se esconde del director. En el estuche hay un violín. Casi siempre.', 'Pasos limpios e iguales, en cuatro por cuatro exacto.', 'Quieta como una estatua, y luego una pequeña reverencia.'],
    function () {
      return {
        shape: { height: 0.0, belly: -0.02, head: 0.002 }, skin: '#f3d2ae', hair: C.raven, colors: { top: C.ink, bottom: C.ink, sleeve: C.ink, leg: C.ink, skirt: C.tartan },
        build: { trouser: 1, skirt: { from: 0.38, to: 0.16, r: 0.43, rz: 0.42, curve: 0.75, swing: 0.75 }, shoe: { color: C.ox, sole: C.ink } },
        face: { eyeR: 1.6, eyeX: 0.074, lash: 0.02, brow: [0.045, 0.0065, 0.0], browY: 0.062, nose: { kind: 'ball', r: 0.021 }, noseCol: '#e8ab84', noseY: -0.032, mouthY: -0.082, mouthW: 0.05, blush: '#f0a58c' },
        paint: { torso: function (P) { P.vstripes(40, '#36323d', 0.4, P.y(0.5), P.y(0.9)); }, arm: function (P) { P.vstripes(9, '#36323d', 0.4); }, skirt: function (P) { tartan(P); } },
        extras: function (X) {
          var h = X.m.head, i;
          // hair swept up into a high ponytail with a big ribbon; a parted fringe and a long strand either side of the face
          bob(X, { front: 0.135, down: -0.055, pad: 0.015, part: 0.42, steep: 2.4 }, C.raven);
          [1, -1].forEach(function (k) {
            X.add(X.layer({ a0: k > 0 ? 0.06 : -1.12, a1: k > 0 ? 1.12 : -0.06, rings: 5, segs: 12, y1: function () { return h.cy + 0.16; }, y0: function (a) { return h.cy + 0.088 + 0.045 * Math.pow(1 - Math.min(1, Math.abs(a) / 0.95), 2) + 0.006 * Math.sin(a * 14); }, pad: 0.026 }), C.raven, 'head', 0.6);
            var P = [], j; for (j = 0; j <= 8; j++) P.push(X.on(h.cy + 0.13 - 0.235 * j / 8, k * lerp(1.1, 0.98, Math.sin(j / 8 * PI)), 0.024)); X.add(X.tube(P, function (t) { return 0.03 * (1 - 0.6 * t * t); }, { rs: 7 }), C.raven, 'head', 0.7);
          });
          var ty = h.cy + 0.205, tz = h.cz - 0.115; X.pivot('tail', [0, ty, tz], 0.32);
          X.add(X.tube([[0, ty - 0.03, tz + 0.03], [0, ty + 0.05, tz - 0.035], [0, ty + 0.045, tz - 0.12], [0, ty - 0.05, tz - 0.185], [0.01, ty - 0.18, tz - 0.2], [0.02, ty - 0.33, tz - 0.17]], function (t) { return 0.036 + 0.036 * Math.sin(Math.min(1, t * 1.1) * PI) - 0.024 * t * t; }, { rs: 10 }), C.raven, 'tail');
          X.sym(X.xf(X.warp(X.ball({ rx: 0.085, ry: 0.05, rz: 0.024, rings: 7, segs: 12 }), function (x, y, z) { return [x, y * (0.4 + 0.8 * (x / 0.085 + 1) / 2), z]; }), { p: [0.078, ty + 0.055, tz - 0.012], r: [0, 0.15, 0.32] }), C.tartan, 'head', 0.8);
          X.add(X.xf(X.ball({ rx: 0.03, ry: 0.034, rz: 0.03, rings: 6, segs: 10 }), { p: [0, ty + 0.048, tz - 0.01] }), '#8c222d', 'head', 0.7);
          ring(X, -0.012, 0.028, C.ink, { rs: 8, pad: 0.004 });
          X.belt(0.56, 0.034, 0.012, C.ox, null, 0.6);
          // the violin case across her back, on a strap
          var by = 0.7, part = X.loft([[-0.3, 0.004, 0.02], [-0.295, 0.075, 0.045], [-0.2, 0.115, 0.05], [-0.09, 0.075, 0.05], [0.0, 0.092, 0.05], [0.07, 0.05, 0.046], [0.27, 0.036, 0.042], [0.3, 0.004, 0.02]].map(function (q) { return { y: q[0], rx: q[1], rz: q[2], sq: 2.6 }; }), 18), bz = -X.torsoAt(by).rz - 0.055;
          X.add(X.xf(part, { p: [0.02, by, bz], r: [0.16, 0, -0.62] }), C.chestnut, 'chest');
          X.add(X.xf(X.ball({ rx: 0.03, ry: 0.012, rz: 0.012, rings: 5, segs: 8 }), { p: [0.02, by - 0.02, bz - 0.055], r: [0.16, 0, -0.62] }), C.brass, 'chest', 0.6);
          strap(X, [[0.88, 0.95], [0.72, 0.1], [0.56, -0.9], [0.52, -1.7]], 0.013, C.chestnut, 0.012); strap(X, [[0.88, 0.95], [0.9, 1.6], [0.82, 2.4]], 0.013, C.chestnut, 0.012);
        },
        gait: { cadence: 1.75, stride: 0.46, sway: 0.012, drop: 0.015, armSwing: 0.3, admire: 'bow', smile: 0.35, toe: 0.05 }
      };
    });

  // ------------------------------------------------------------------ patterns only they wear
  function bow(X, y, color, w) {
    [1, -1].forEach(function (k) { X.add(X.cling(X.xf(X.warp(X.ball({ rx: w, ry: 0.042, rz: 0.02, rings: 7, segs: 12 }), function (x, yy, z) { var t = (x * k / w + 1) / 2; return [x, yy * (0.35 + 0.9 * t), z]; }), { p: [k * w * 0.85, y, X.torsoPt(k * 0.05, y, 0.028)], r: [-0.2, k * 0.25, 0] })), color, null, 0.7); });
    X.add(X.cling(X.xf(X.ball({ rx: 0.021, ry: 0.025, rz: 0.02, rings: 6, segs: 9 }), { p: [0, y, X.torsoPt(0, y, 0.036)] })), mix(color, '#000000', 0.2), null, 0.6);
  }
  function tweed(P, col, nu, nv) { var a = mix(col, '#000000', 0.14), b = mix(col, '#ffffff', 0.2); P.clip(function () { for (var i = 0; i < nu; i++) P.rect(i / nu, 0, i / nu + 0.0032, 1, i % 4 ? a : b); for (var j = 0; j < nv; j++) P.band(j / nv, j / nv + 0.008, j % 3 ? a : b); }); }
  function zigzag(P, v0, v1, n) {
    var cols = [C.violet, C.white, C.orange, C.yellow], nz = n || 13, rows = 7, i, j;
    for (j = -1; j <= rows; j++) { var y = v0 + (v1 - v0) * j / rows, h = (v1 - v0) / rows, pts = []; for (i = 0; i <= nz * 2; i++) pts.push([i / (nz * 2), y + (i % 2 ? h * 0.9 : 0)]); for (i = nz * 2; i >= 0; i--) pts.push([i / (nz * 2), y + h * 0.55 + (i % 2 ? h * 0.9 : 0)]); band(P, v0, v1, pts, cols[(j + 4) % 4]); }
  }
  function band(P, v0, v1, pts, col) { P.poly(pts.map(function (p) { return [p[0], clamp(p[1], v0, v1)]; }), col); }
  function tartan(P) { P.vstripes(16, '#7f1f2b', 0.34); P.c.save(); P.c.globalAlpha = 0.6; P.hstripes(0, 1, 4, '#7f1f2b', 0.36); P.c.restore(); for (var i = 0; i < 16; i++) P.rect((i + 0.64) / 16, 0, (i + 0.68) / 16, 1, C.yellow); [0.17, 0.42, 0.67, 0.92].forEach(function (v) { P.band(v, v + 0.018, C.yellow); }); P.band(0, 0.03, C.ink); }
})();
