/*
 * Wet Paint: the base body (WP.BASE). Everyone in the game is this one body: a big ball for the body, a smaller ball on
 * top for the head, sunk into it and smoothed over so there is no neck; short arms and shorter legs. A character will
 * be this base plus its own colours, face, hair, hat and clothes (step two). Step one, this file as it stands, is only
 * the shape.
 *
 *   WP.BASE.SHAPE          the numbers that make the shape (the page's sliders move a copy of these)
 *   WP.BASE.VERSION        raised whenever those numbers change
 *   WP.BASE.RANGE          how far each may go: [least, most, step]
 *   WP.BASE.base(shape)    a full description for WP.Figure.create(), built from those numbers
 *
 * The shape is our own, from plain parts: two balls. Faces, outfits and names stay our own too.
 */
(function () {
  'use strict';
  var WP = window.WP = window.WP || {}, Fig = WP.Figure;

  // the unpainted base: modelling-clay grey, so the shape is all there is to look at
  var CLAY = { body: '#a9b6c6', dark: '#5d6a7c', line: '#3d4757' };

  var SHAPE = {
    height: 1.24,     // standing height, metres
    belly: 0.375,     // the big ball: half the body's width
    head: 0.22,       // the small ball: half the head's width
    sink: 0.38,       // how much of the head's height is sunk into the body (0 = sitting on top, 0.5 = up to its middle)
    blend: 0.7,       // how far the two are smoothed into each other (0 = two balls with a crease between)
    depth: 0.95,      // front to back, as a share of the width
    leg: 0.30,        // hip height: the legs are this long, less what the body hides
    arm: 0.40,        // arm length, shoulder to wrist
    limb: 1.25        // how thick the arms and legs are
  };
  var RANGE = {
    height: [0.95, 1.7, 0.01], belly: [0.26, 0.46, 0.005], head: [0.16, 0.34, 0.005], sink: [0.1, 0.7, 0.01], blend: [0, 1.6, 0.02], depth: [0.7, 1.05, 0.01],
    leg: [0.2, 0.55, 0.01], arm: [0.28, 0.62, 0.01], limb: [0.7, 1.5, 0.02]
  };

  function base(shape, id) {
    var s = {}, k; for (k in SHAPE) s[k] = shape && shape[k] !== undefined ? +shape[k] : SHAPE[k];
    var drop = 0.09, bot = s.leg - drop, h = Math.max(0.5, s.height - bot);
    var round = { h: h, belly: s.belly, head: s.head, sink: s.sink, blend: s.blend, depth: s.depth, headDepth: (s.depth + 1) / 2, fwd: s.belly * 0.06, sq: 2.05, drop: drop };
    round.shoulderT = Fig.roundDims(round).tj - 0.05;           // the arms come out just under where the head meets the body
    // the arms rest round the belly, not through it: the upper arm leans out from the shoulder just far enough to clear
    // it, then the forearm hangs as near straight down as the belly allows
    var INSET = 0.3, r0 = 0.058 * s.limb, shY = bot + h * round.shoulderT - r0 * 0.3, shX = Fig.roundShape(round, round.shoulderT)[0] - r0 * INSET, tilt, hang;
    function free(curve, from) {            // is the arm's middle clear of the body from here (in twelfths of its length) to the wrist?
      for (var i = from; i <= 12; i++) { var c = curve(s.arm * i / 12); if (shX + c[0] < Fig.roundShape(round, (shY + c[1] - bot) / h)[0] + r0 * 0.45) return false; }
      return true;
    }
    for (tilt = 0; tilt < 1.1; tilt += 0.02) if (free(Fig.armCurve(s.arm, tilt, tilt), 4)) break;
    for (hang = -0.2; hang < tilt; hang += 0.02) if (free(Fig.armCurve(s.arm, tilt, hang), 4)) break;
    return {
      id: id || 'base-body', name: 'Base body', role: 'visitor',
      skin: CLAY.body, hair: CLAY.dark, ink: CLAY.line,
      colors: { top: CLAY.body, bottom: CLAY.body, hand: CLAY.body, leg: CLAY.body },
      build: {
        round: round, leg: s.leg, hipGap: s.belly * 0.42, ankle: 0.07,
        legR: [0.082 * s.limb, 0.074 * s.limb, 0.066 * s.limb], trouser: 0,
        arm: { len: s.arm, r0: r0, r1: 0.05 * s.limb, sleeve: 0, cuff: 0, inset: INSET, tilt: tilt, hang: hang }, hand: 1.3 * Math.sqrt(s.limb),
        shoe: { len: 0.25, w: 0.13 * Math.sqrt(s.limb), h: 0.09, kind: 'round', color: CLAY.dark, sole: CLAY.line, heel: 0.085 }
      },
      // a stand-in face, only so the front reads as the front: the real faces come with the characters
      face: { eyeX: 0.075, eyeY: 0.03, eyeR: 1.7, brow: [0.05, 0.006, -0.002], browY: 0.062, browCol: CLAY.dark, nose: { kind: 'ball', r: 0.026 }, noseY: -0.035, noseCol: '#93a0b2',
        mouthY: -0.1, mouthW: 0.1, lipR: 0.006, lip: CLAY.line, ear: 0 },
      gait: { cadence: 1.75, stride: 0.56, knee: 0.8, bounce: 0.014, sway: 0.03, drop: 0.012, twist: 0.12, lean: 0.02, armSwing: 0.5, armOut: 0, elbow: 0.22,
        toe: 0.22, runCad: 1.15, smile: 0.5, headBob: 0.01 }
    };
  }

  // VERSION: raise it whenever SHAPE's numbers change, so the page drops a shape someone saved against the old ones
  WP.BASE = { VERSION: 2, SHAPE: SHAPE, RANGE: RANGE, CLAY: CLAY, base: base };
})();
