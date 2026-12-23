/*
 * Wet Paint: the base body (WP.BASE). Everyone in the game is this one body: a soft-cornered block, widest at the hips and
 * narrower at the shoulders, that runs straight up into a round head with no neck; smooth arms that grow out of the
 * shoulders and end in mittens; legs long enough to stride on, about two fifths of the height. A character is this base plus its own colours, face, hair and clothes
 * (js/cast.js). This file is only the shape.
 *
 *   WP.BASE.SHAPE          the numbers that make the shape (the page's sliders move a copy of these)
 *   WP.BASE.VERSION        raised whenever those numbers change
 *   WP.BASE.RANGE          how far each may go: [least, most, step]
 *   WP.BASE.base(shape)    a full description for WP.Figure.create(), built from those numbers
 *
 * The shape is our own, from plain parts. Faces, outfits and names stay our own too.
 */
(function () {
  'use strict';
  var WP = window.WP = window.WP || {}, Fig = WP.Figure;

  // the unpainted base: modelling-clay grey, so the shape is all there is to look at
  var CLAY = { body: '#b9c4d2', dark: '#6b7889', sole: '#eef1f5' };

  var SHAPE = {
    height: 1.46,     // standing height, metres
    belly: 0.216,     // half the width at the hips, the widest place
    chest: 0.19,      // half the width at the shoulders
    head: 0.182,      // half the width of the head
    neck: 0.55,       // how far it nips in between shoulders and head (0 = not at all, 1 = a clear waist)
    square: 0.72,     // how boxy the body is (0 = an egg, 1 = nearly a box)
    depth: 0.88,      // front to back, as a share of the width
    leg: 0.6,         // hip height: the legs are this long, less what the body hides
    arm: 0.41,        // arm length, shoulder to wrist
    limb: 0.86        // how thick the arms and legs are
  };
  // CUT: the body the clothes, hats and poses are drawn on (the shape before this one). Every height and width in cast.js and guardwear.js
  // is a place on that body, and figure.js carries it over to the shape in use, so changing SHAPE never means cutting the clothes again
  var CUT = { height: 1.24, belly: 0.274, chest: 0.226, head: 0.2, neck: 0.4, square: 0.72, depth: 0.88, leg: 0.32, arm: 0.34, limb: 1 };
  var RANGE = {
    height: [1.05, 1.8, 0.01], belly: [0.17, 0.46, 0.005], chest: [0.14, 0.4, 0.004], head: [0.14, 0.34, 0.004], neck: [0, 1, 0.02], square: [0, 1, 0.02], depth: [0.7, 1.05, 0.01],
    leg: [0.3, 0.8, 0.01], arm: [0.26, 0.62, 0.01], limb: [0.6, 1.5, 0.02]
  };

  // the shell of a body with these numbers: its shape, and how high off the floor it starts
  function shell(s) {
    var drop = 0.105, bot = s.leg - drop;
    return { bot: bot, rd: { h: Math.max(0.5, s.height - bot), belly: s.belly, chest: s.chest, head: s.head, neck: s.neck, square: s.square, depth: s.depth, headDepth: 0.98, fwd: s.belly * 0.05, drop: drop } };
  }
  // differs: how this one's size differs from the standard (cast.js, shape): its clothes were drawn on a CUT that differs as much
  function base(shape, id, differs) {
    var s = {}, cloth = {}, k; for (k in SHAPE) { s[k] = shape && shape[k] !== undefined ? +shape[k] : SHAPE[k]; cloth[k] = CUT[k] + (differs && differs[k] || 0); }
    var S = shell(s), round = S.rd, bot = S.bot, h = round.h;
    round.shoulderT = Fig.roundDims(round).tj - 0.1;            // the arms come out just under where the head meets the body
    // the arms rest beside the body, not through it: the upper arm leans out from the shoulder just far enough to clear
    // it, then the forearm hangs as near straight down as the hips allow
    var INSET = 0.62, r0 = 0.073 * s.limb, shY = bot + h * round.shoulderT - r0 * 0.3, shX = Fig.roundShape(round, round.shoulderT)[0] - r0 * INSET, tilt, hang;
    function free(curve, from) {            // is the arm's middle clear of the body from here (in twelfths of its length) to the wrist?
      for (var i = from; i <= 12; i++) { var c = curve(s.arm * i / 12); if (shX + c[0] < Fig.roundShape(round, (shY + c[1] - bot) / h)[0] + r0 * 0.4) return false; }
      return true;
    }
    var least = 9, a, c; tilt = hang = 0.6;
    for (a = 0; a < 1.1; a += 0.03) for (c = Math.max(0, a - 0.36); c <= a; c += 0.03) if (a + c < least && free(Fig.armCurve(s.arm, a, c), 5)) { least = a + c; tilt = a; hang = c; }
    return {
      id: id || 'base-body', name: 'Base body', role: 'visitor',
      skin: CLAY.body, hair: CLAY.dark,
      colors: { top: CLAY.body, bottom: CLAY.body, hand: CLAY.body, leg: CLAY.body },
      build: {
        round: round, cut: shell(cloth), leg: s.leg, hipGap: s.belly * 0.47, ankle: 0.075,
        legR: [0.116 * s.limb, 0.094 * s.limb, 0.082 * s.limb], trouser: 0,
        arm: { len: s.arm, r0: r0, r1: 0.051 * s.limb, sleeve: 0, cuff: 0, inset: INSET, tilt: tilt, hang: hang }, hand: Math.sqrt(s.limb),
        shoe: { len: 0.25, w: 0.158 * Math.sqrt(s.limb), h: 0.102, kind: 'round', color: CLAY.dark, sole: CLAY.sole, heel: 0.1 }
      },
      // a stand-in face, only so the front reads as the front: the real faces come with the characters
      face: { eyeX: 0.07, eyeY: 0.0, eyeR: 1.95, brow: [0.05, 0.0085, -0.002], browY: 0.066, browCol: CLAY.dark, nose: { kind: 'ball', r: 0.021 }, noseY: -0.044, noseCol: '#a9b5c5',
        mouthY: -0.082, mouthW: 0.075, lip: '#4a5566', ear: 0 },
      gait: { step: 1, bounce: 0, sway: 0.022, drop: 0.045, twist: 0.13, lean: 0.02, armSwing: 0.5, armOut: 0, elbow: 0.24, toe: 0.14, smile: 0.5, headBob: 0.012 }
    };
  }

  // VERSION: raise it whenever SHAPE's numbers change, so the page drops a shape someone saved against the old ones
  WP.BASE = { VERSION: 5, SHAPE: SHAPE, CUT: CUT, RANGE: RANGE, CLAY: CLAY, base: base };
})();
