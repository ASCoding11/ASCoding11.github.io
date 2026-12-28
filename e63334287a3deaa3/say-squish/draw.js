/*
 * Say Squish!: the drawing (window.SQDraw). Canvas 2D, everything made here in code.
 *
 * STYLE BRIEF
 *   Mood: loud, squashed, proud. Palette: slate-blue studio backdrop (background), honey floor (dominant), tomato (the one
 *   button and the countdown), mustard (the star, reward), plum ink for lines and words, cream paper. Nothing else is red.
 *   Shape: pillows: full round corners on people, panels, buttons. Light: one soft lamp, top left; a tinted dark line round
 *   everything that moves. Realism: cartoon, like squeezy toys on school photo day. Type: Titan One for titles and numbers,
 *   Patrick Hand (the pen on the back of a photo) for everything else.
 *
 * scene(c, V, o) draws the stage from a list of poses (V.ps: x y z flat down side off smile ouch air vx ...), the same way for the live game
 * and for a photo, so a photo is only a few numbers and every phone develops the same one. A body is drawn exactly as wide and tall as
 * the rules think it is (SQ.outline), because that is what decides who hides whom; hats and hands don't count.
 */
(function (G) {
  'use strict';
  var SQ = G.SQ, TAU = Math.PI * 2, C = { ink: '#2b2140', paper: '#fff6e3', paper2: '#f3e3c3', go: '#f2492f', goD: '#b52d18', star: '#ffc22e', starD: '#c98506', slate: '#50658f', slateL: '#93a9cb', slateD: '#34456b', floor: '#dd9f5e', floorL: '#ecb878', floorD: '#b87a40', wall: '#efe1c4', wallD: '#cdb48a', white: '#fffdf7', cheek: 'rgba(255,90,90,.42)', shade: 'rgba(43,33,64,.34)' };
  // eight people: body, dark line, shirt, shirt pattern, and something on their head, so nobody is told apart by colour alone
  var LOOKS = [
    { n: 'Beet', c: '#f0644c', l: '#ff9a80', d: '#7d1f1a', s: '#fff1d6', p: 'stripe', q: '#3f6fc0', h: 'tuft' },
    { n: 'Custard', c: '#f8c43a', l: '#ffe382', d: '#7a4a05', s: '#ff8a5c', p: 'dots', q: '#fff1d6', h: 'bow' },
    { n: 'Pea', c: '#69c46a', l: '#a9e99b', d: '#1f5a30', s: '#4a4f9c', p: 'vest', q: '#fff1d6', h: 'sprout' },
    { n: 'Gum', c: '#ff93b8', l: '#ffc5d8', d: '#8a2a55', s: '#fff1d6', p: 'stripe', q: '#45a29a', h: 'buns' },
    { n: 'Plum', c: '#9b74ea', l: '#c8aeff', d: '#40237f', s: '#ffce54', p: 'tie', q: '#d13f3f', h: 'beanie' },
    { n: 'Rice', c: '#f6ecd8', l: '#ffffff', d: '#6f5a45', s: '#e4574b', p: 'check', q: '#8e2f35', h: 'glasses' },
    { n: 'Puddle', c: '#46c3d6', l: '#9aecf2', d: '#0f5a6d', s: '#ff9d3f', p: 'zip', q: '#fff1d6', h: 'quiff' },
    { n: 'Crumb', c: '#b8794e', l: '#dfa878', d: '#532c15', s: '#bfe3f2', p: 'bowtie', q: '#c2342b', h: 'crown' }
  ];
  function lerp(a, b, t) { return a + (b - a) * t; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  // ---- the pillow: the same superellipse the rules use
  var PIL = (function () { var l = [], i, a, c, s; for (i = 0; i < 40; i++) { a = i / 40 * TAU; c = Math.cos(a); s = Math.sin(a); l.push([Math.sign(c) * Math.pow(Math.abs(c), 2 / 3), Math.sign(s) * Math.pow(Math.abs(s), 2 / 3)]); } return l; })();
  function pillow(c, w, h, bulge) { c.beginPath(); for (var i = 0; i < PIL.length; i++) { var p = PIL[i], k = 1 + (bulge || 0) * p[1]; c.lineTo(p[0] * w * k, p[1] * h); } c.closePath(); }
  function ell(c, x, y, rx, ry, a) { c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), a || 0, 0, TAU); }
  function star(c, x, y, r, a, inner) { c.beginPath(); for (var i = 0; i < 10; i++) { var q = i % 2 ? r * (inner || 0.5) : r, b = a - Math.PI / 2 + i * Math.PI / 5; c.lineTo(x + Math.cos(b) * q, y + Math.sin(b) * q); } c.closePath(); }
  // a heart, r from the middle to the side. full: 0 to 1, how much of it is left; cracked: it's over
  var LOVE = '#ff5f86';
  function heart(c, x, y, r, full, cracked) {
    function shape() { c.beginPath(); c.moveTo(0, r * 0.95); c.bezierCurveTo(-r * 1.55, -r * 0.05, -r * 0.95, -r * 1.2, 0, -r * 0.42); c.bezierCurveTo(r * 0.95, -r * 1.2, r * 1.55, -r * 0.05, 0, r * 0.95); c.closePath(); }
    c.save(); c.translate(x, y); c.lineJoin = 'round'; shape(); c.strokeStyle = C.ink; c.lineWidth = r * 0.42; c.stroke(); c.fillStyle = cracked ? '#a9a3b8' : full == null || full >= 1 ? LOVE : '#f7e6ea'; c.fill();
    if (full < 1 && !cracked) { c.save(); shape(); c.clip(); c.fillStyle = LOVE; c.fillRect(-r * 1.3, r - 1.95 * r * Math.max(0, full), r * 2.6, r * 2); c.restore(); }
    if (cracked) { c.strokeStyle = C.ink; c.lineWidth = r * 0.2; c.beginPath(); c.moveTo(r * 0.05, -r * 0.45); c.lineTo(-r * 0.25, -r * 0.05); c.lineTo(r * 0.2, r * 0.2); c.lineTo(-r * 0.05, r * 0.75); c.stroke(); } else { c.fillStyle = 'rgba(255,255,255,.7)'; ell(c, -r * 0.45, -r * 0.35, r * 0.17, r * 0.12, -0.6); c.fill(); }
    c.restore();
  }
  function rr(c, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }

  // ------------------------------------------------------------------ one squishy. u: pixels in one unit at its depth
  function shirt(c, L, w, h, u) {
    var top = h * 0.24, i, j; c.fillStyle = L.s; c.fillRect(-w * 1.1, top, w * 2.2, h); c.lineWidth = Math.max(1, u * 0.02);
    if (L.p === 'stripe') { c.fillStyle = L.q; for (i = 0; i < 3; i++) c.fillRect(-w, top + h * (0.14 + i * 0.24), w * 2, h * 0.11); }
    else if (L.p === 'dots') { c.fillStyle = L.q; for (j = 0; j < 3; j++) for (i = -3; i <= 3; i++) { ell(c, (i + (j % 2) * 0.5) * w * 0.34, top + h * (0.16 + j * 0.24), u * 0.035, u * 0.035); c.fill(); } }
    else if (L.p === 'vest') { c.fillStyle = L.q; c.beginPath(); c.moveTo(-w * 0.3, top); c.lineTo(w * 0.3, top); c.lineTo(0, top + h * 0.42); c.closePath(); c.fill(); }
    else if (L.p === 'dungaree') { c.fillStyle = L.q; c.fillRect(-w * 1.1, top, w * 2.2, h * 0.2); c.fillStyle = L.s; c.fillRect(-w * 0.55, top, w * 0.2, h * 0.3); c.fillRect(w * 0.35, top, w * 0.2, h * 0.3); c.fillStyle = C.star; ell(c, -w * 0.45, top + h * 0.24, u * 0.035, u * 0.035); c.fill(); ell(c, w * 0.45, top + h * 0.24, u * 0.035, u * 0.035); c.fill(); }
    else if (L.p === 'check') { c.fillStyle = L.q; c.globalAlpha = 0.5; for (i = -2; i <= 2; i++) c.fillRect(i * w * 0.42 - w * 0.08, top, w * 0.16, h); for (i = 0; i < 3; i++) c.fillRect(-w, top + h * (0.12 + i * 0.27), w * 2, h * 0.1); c.globalAlpha = 1; }
    else if (L.p === 'zip') { c.fillStyle = L.q; c.fillRect(-u * 0.02, top, u * 0.04, h); c.fillRect(-w, top + h * 0.5, w * 2, h * 0.08); }
    if (L.p === 'tie') { c.fillStyle = L.q; c.beginPath(); c.moveTo(-u * 0.05, top); c.lineTo(u * 0.05, top); c.lineTo(u * 0.075, top + h * 0.5); c.lineTo(0, top + h * 0.62); c.lineTo(-u * 0.075, top + h * 0.5); c.closePath(); c.fill(); }
    c.strokeStyle = L.d; c.globalAlpha = 0.55; c.beginPath(); c.moveTo(-w, top); c.lineTo(w, top); c.stroke(); c.globalAlpha = 1;
    if (L.p === 'bowtie' || L.p === 'vest') { c.fillStyle = L.p === 'vest' ? '#e2557c' : L.q; c.strokeStyle = L.d; c.beginPath(); c.moveTo(0, top + u * 0.03); c.lineTo(-u * 0.13, top - u * 0.045); c.lineTo(-u * 0.13, top + u * 0.105); c.closePath(); c.moveTo(0, top + u * 0.03); c.lineTo(u * 0.13, top - u * 0.045); c.lineTo(u * 0.13, top + u * 0.105); c.closePath(); c.fill(); c.stroke(); }
  }
  function facet(c, col, p) { c.fillStyle = col; c.beginPath(); for (var i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); c.fill(); }
  // The two wedding families' hats, sitting on (0, 0). Drawn on heads and in the badge that says who is winning.
  function lid(c, k, w, u) {
    var i, j, x, y;
    if (k === 'topper') {
      facet(c, '#2a3152', [-w * 0.4, 0, -w * 0.46, -u * 0.25, w * 0.46, -u * 0.25, w * 0.4, 0]);
      facet(c, '#7fa2ea', [-w * 0.41, -u * 0.03, -w * 0.425, -u * 0.1, w * 0.425, -u * 0.1, w * 0.41, -u * 0.03]);
      c.fillStyle = '#2a3152'; ell(c, 0, 0, w * 0.72, u * 0.05); c.fill(); return;
    }
    c.fillStyle = '#fff3d9'; ell(c, 0, -u * 0.03, w * 0.46, u * 0.15); c.fill();
    c.fillStyle = '#f49ab8'; ell(c, 0, u * 0.01, w * 0.86, u * 0.055); c.fill();
    for (i = -1; i < 2; i++) {
      x = i * w * 0.36; y = -u * (i ? 0.055 : 0.1);
      c.fillStyle = i ? '#fff' : '#ff5f8a'; for (j = 0; j < 5; j++) { ell(c, x + Math.cos(j * TAU / 5) * u * 0.045, y + Math.sin(j * TAU / 5) * u * 0.045, u * 0.036, u * 0.036); c.fill(); }
      c.fillStyle = '#ffcf3f'; ell(c, x, y, u * 0.03, u * 0.03); c.fill();
    }
  }
  function hat(c, L, w, h, u, t, m) {
    c.save(); if (G.SQMove.HATS[L.h]) { c.translate(0, -h - m.lift * u); c.rotate(m.lean * 0.45 + m.lift * 0.35); } else { c.translate(0, -h + u * 0.06); c.rotate(m.lean); c.scale(1, m.tall); c.translate(0, -u * 0.06); } c.lineWidth = Math.max(1.4, u * 0.035); c.strokeStyle = L.d; c.lineJoin = c.lineCap = 'round'; var i, k = Math.sin(t * 5) * 0.06;
    if (L.h === 'tuft') { c.fillStyle = L.d; for (i = -1; i <= 1; i++) { c.save(); c.rotate(i * 0.42 + k); ell(c, i * u * 0.05, -u * 0.09, u * 0.055, u * 0.15); c.fill(); c.restore(); } }
    else if (L.h === 'bow') { c.fillStyle = '#e2557c'; c.rotate(0.16); c.translate(u * 0.12, 0); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-u * 0.24, -u * 0.22, -u * 0.22, u * 0.06); c.closePath(); c.moveTo(0, 0); c.quadraticCurveTo(u * 0.24, -u * 0.22, u * 0.22, u * 0.06); c.closePath(); c.fill(); c.stroke(); ell(c, 0, 0, u * 0.055, u * 0.055); c.fill(); c.stroke(); }
    else if (L.h === 'sprout') { c.strokeStyle = L.d; c.beginPath(); c.moveTo(0, u * 0.02); c.lineTo(0, -u * 0.13); c.stroke(); c.fillStyle = L.l; c.save(); c.translate(0, -u * 0.13); for (i = -1; i < 2; i += 2) { c.save(); c.rotate(i * (0.95 + k)); ell(c, 0, -u * 0.11, u * 0.06, u * 0.12); c.fill(); c.stroke(); c.restore(); } c.restore(); }
    else if (L.h === 'buns') { c.fillStyle = L.d; for (i = -1; i < 2; i += 2) { ell(c, i * w * 0.52, u * 0.0, u * 0.13, u * 0.12); c.fill(); } }
    else if (L.h === 'topper' || L.h === 'bonnet') lid(c, L.h, w, u);
    else if (L.h === 'beanie') { c.fillStyle = '#2f9e8f'; c.beginPath(); c.moveTo(-w * 0.66, u * 0.1); c.quadraticCurveTo(-w * 0.6, -u * 0.2, 0, -u * 0.2); c.quadraticCurveTo(w * 0.6, -u * 0.2, w * 0.66, u * 0.1); c.closePath(); c.fill(); c.stroke(); c.fillStyle = C.paper; rr(c, -w * 0.72, u * 0.04, w * 1.44, u * 0.11, u * 0.05); c.fill(); c.stroke(); ell(c, 0, -u * 0.22, u * 0.075, u * 0.075); c.fill(); c.stroke(); }
    else if (L.h === 'quiff') { c.fillStyle = L.d; c.beginPath(); c.moveTo(-w * 0.42, u * 0.05); c.quadraticCurveTo(-w * 0.4, -u * 0.26, u * 0.12, -u * 0.24); c.quadraticCurveTo(w * 0.62, -u * 0.18, w * 0.3, u * 0.04); c.quadraticCurveTo(w * 0.1, -u * 0.06, -w * 0.42, u * 0.05); c.fill(); }
    else if (L.h === 'crown') { c.fillStyle = C.star; c.beginPath(); c.moveTo(-u * 0.2, u * 0.05); c.lineTo(-u * 0.24, -u * 0.17); c.lineTo(-u * 0.1, -u * 0.06); c.lineTo(0, -u * 0.22); c.lineTo(u * 0.1, -u * 0.06); c.lineTo(u * 0.24, -u * 0.17); c.lineTo(u * 0.2, u * 0.05); c.closePath(); c.fill(); c.stroke(); }
    else if (L.h === 'glasses') { c.fillStyle = '#5b3b28'; c.beginPath(); c.moveTo(-w * 0.6, u * 0.12); c.quadraticCurveTo(-w * 0.5, -u * 0.1, 0, -u * 0.06); c.quadraticCurveTo(w * 0.5, -u * 0.1, w * 0.6, u * 0.12); c.quadraticCurveTo(0, -u * 0.02, -w * 0.6, u * 0.12); c.fill(); }
    c.restore();
  }
  // ---- Too Many Hats: twelve of our own. Each is drawn sitting on y = 0, w = u * 0.5 or so across, and TALL_OF says how much of the next one's place it takes (in u)
  var TALL_OF = [0.3, 0.29, 0.22, 0.2, 0.3, 0.29, 0.25, 0.22, 0.25, 0.2, 0.25, 0.27];
  function topper(c, k, u) {
    var i; c.lineWidth = Math.max(1.2, u * 0.032); c.strokeStyle = C.ink; c.lineJoin = c.lineCap = 'round';
    function fill(f) { c.fillStyle = f; c.fill(); c.stroke(); }
    function oval(x, y, rx, ry, f, a) { ell(c, x * u, y * u, rx * u, ry * u, a); fill(f); }
    function box(x, y, w, h, r, f) { rr(c, x * u, y * u, w * u, h * u, r * u); fill(f); }
    function poly(l, f) { c.beginPath(); for (var i = 0; i < l.length; i += 2) c.lineTo(l[i] * u, l[i + 1] * u); c.closePath(); fill(f); }
    function dome(w, h, f, y) { y = y || 0; c.beginPath(); c.moveTo(-w * u, y * u); c.bezierCurveTo(-w * u, (y - h * 1.3) * u, w * u, (y - h * 1.3) * u, w * u, y * u); c.closePath(); fill(f); }
    if (k === 0) { box(-0.18, -0.34, 0.36, 0.32, 0.04, '#6c4bb0'); box(-0.18, -0.13, 0.36, 0.07, 0, '#ffc22e'); oval(0, -0.02, 0.31, 0.055, '#6c4bb0'); }            // a tall one
    else if (k === 1) { poly([-0.19, 0, 0, -0.36, 0.19, 0], '#ff6f91'); poly([-0.11, -0.15, 0.11, -0.15, 0.075, -0.22, -0.075, -0.22], '#fff6e3'); oval(0, -0.37, 0.055, 0.055, '#ffc22e'); }   // party cone
    else if (k === 2) { dome(0.26, 0.22, '#2f9e8f'); box(-0.28, -0.07, 0.56, 0.08, 0.04, '#fff6e3'); oval(0, -0.25, 0.07, 0.07, '#fff6e3'); }                                // bobble
    else if (k === 3) { oval(0, -0.02, 0.38, 0.07, '#efc86a'); box(-0.2, -0.2, 0.4, 0.17, 0.05, '#efc86a'); box(-0.2, -0.11, 0.4, 0.065, 0, '#d9486e'); }                    // straw boater
    else if (k === 4) { box(-0.17, -0.14, 0.34, 0.15, 0.02, C.white); oval(-0.13, -0.22, 0.12, 0.11, C.white); oval(0.13, -0.22, 0.12, 0.11, C.white); oval(0, -0.27, 0.13, 0.12, C.white); }   // baker's puff
    else if (k === 5) { poly([-0.2, -0.03, -0.055, -0.36, 0.055, -0.36, 0.2, -0.03], '#ff7a2f'); poly([-0.135, -0.18, 0.135, -0.18, 0.1, -0.26, -0.1, -0.26], C.white); box(-0.28, -0.06, 0.56, 0.08, 0.02, '#ff7a2f'); }   // road cone
    else if (k === 6) { poly([-0.21, 0, -0.14, -0.2, 0.14, -0.2, 0.21, 0], '#d07a4a'); box(-0.24, -0.04, 0.48, 0.06, 0.02, '#e08e5c'); c.beginPath(); c.moveTo(0, -0.2 * u); c.lineTo(0, -0.3 * u); c.stroke(); for (i = 0; i < 5; i++) oval(Math.cos(i * TAU / 5) * 0.055, -0.33 + Math.sin(i * TAU / 5) * 0.055, 0.045, 0.045, C.white); oval(0, -0.33, 0.035, 0.035, '#ffc22e'); }   // flowerpot
    else if (k === 7) { dome(0.24, 0.17, '#e4574b'); c.beginPath(); c.moveTo(0, -0.17 * u); c.lineTo(0, -0.25 * u); c.stroke(); oval(-0.11, -0.26, 0.11, 0.035, '#3f7fd0'); oval(0.11, -0.26, 0.11, 0.035, '#ffc22e'); oval(0, -0.26, 0.03, 0.03, C.ink); }   // propeller
    else if (k === 8) { c.beginPath(); c.arc(0.2 * u, -0.13 * u, 0.065 * u, -1.4, 1.6); c.stroke(); poly([-0.16, -0.22, 0.19, -0.22, 0.14, -0.03, -0.11, -0.03], '#8fd0e8'); oval(0.015, -0.22, 0.175, 0.04, '#c4e8f4'); oval(0.015, -0.02, 0.29, 0.045, '#8fd0e8'); }   // teacup
    else if (k === 9) { c.beginPath(); c.moveTo(-0.34 * u, -0.01 * u); c.bezierCurveTo(-0.36 * u, -0.1 * u, -0.1 * u, -0.1 * u, 0, -0.09 * u); c.bezierCurveTo(0.25 * u, -0.13 * u, 0.38 * u, -0.05 * u, 0.3 * u, 0.02 * u); c.bezierCurveTo(0.15 * u, 0.08 * u, -0.3 * u, 0.07 * u, -0.34 * u, -0.01 * u); fill(C.white); dome(0.13, 0.13, '#ffb52e', -0.05); }   // fried egg
    else if (k === 10) { oval(-0.02, -0.08, 0.2, 0.11, '#ffd23f'); oval(0.1, -0.2, 0.11, 0.1, '#ffd23f'); poly([0.18, -0.22, 0.31, -0.19, 0.19, -0.15], '#ff7a2f'); oval(0.12, -0.23, 0.018, 0.022, C.ink); }                                  // rubber duck
    else { poly([-0.23, 0, -0.19, -0.19, 0.19, -0.19, 0.23, 0], '#ff93b8'); poly([-0.19, -0.19, -0.13, -0.13, -0.07, -0.18, 0, -0.11, 0.07, -0.18, 0.13, -0.13, 0.19, -0.19], C.white); oval(0, -0.235, 0.06, 0.06, '#d13f3f'); }   // iced bun
  }
  // the pile on a head. It leans back from the way its owner is going, more the higher up, and sways a little
  function tower(c, p, h, u, t) {
    var i, y = -h + u * 0.1, x = 0, k, lean = clamp(-(p.vx || 0) * 0.028, -0.11, 0.11) + Math.sin((t || 0) * 3.1 + (p.i || 0) * 1.7) * 0.022, a = 0;
    for (i = 0; i < p.hats; i++) { k = SQ.hatOn(p.i, i); a += lean * 0.55; c.save(); c.translate(x, y); c.rotate(a + (i & 1 ? 0.05 : -0.05)); topper(c, k, u); c.restore(); x += Math.sin(a) * TALL_OF[k] * u * 0.82; y -= Math.cos(a) * TALL_OF[k] * u * 0.82; }
  }
  // Ah-Choo!: the three faces of a sneeze. p.tick = 0 to 1 while it builds, 2 once it has gone off, 3 if it was held in
  function sneezy(c, u, p, t, ex, ey, line, eye) {
    var k = Math.min(1, p.tick), i, wob = p.still ? 0 : Math.sin(t * 38) * u * 0.012 * k; c.save(); c.strokeStyle = C.ink; c.lineWidth = line * 1.5;
    if (p.tick === 2) { // eyes screwed shut, everything else wide open
      for (i = -1; i < 2; i += 2) { c.beginPath(); c.moveTo(i * (ex + u * 0.085), ey - u * 0.085); c.lineTo(i * (ex - u * 0.06), ey - u * 0.005); c.lineTo(i * (ex + u * 0.085), ey + u * 0.06); c.stroke(); }
      c.lineWidth = line; c.fillStyle = '#7c1f2e'; ell(c, 0, u * 0.235, u * 0.15, u * 0.115); c.fill(); c.stroke(); c.fillStyle = '#ff9a9a'; ell(c, 0, u * 0.3, u * 0.08, u * 0.04); c.fill();
    } else if (p.tick === 3) { // held in: cheeks like balloons and eyes that water
      eye(-ex, u * 0.115, u * 0.035, 0); eye(ex, u * 0.115, -u * 0.035, 0); c.lineWidth = line; for (i = -1; i < 2; i += 2) { c.fillStyle = '#ff8f86'; ell(c, i * u * 0.2, u * 0.2, u * 0.11, u * 0.095); c.fill(); c.stroke(); c.fillStyle = '#8fd8ff'; ell(c, i * (ex + u * 0.1), ey + u * 0.12, u * 0.03, u * 0.045); c.fill(); }
      c.beginPath(); c.moveTo(-u * 0.05, u * 0.225); c.quadraticCurveTo(-u * 0.025, u * 0.195, 0, u * 0.225); c.quadraticCurveTo(u * 0.025, u * 0.255, u * 0.05, u * 0.225); c.stroke();
    } else { // building: the head goes back, the eyes close, the mouth opens
      c.translate(wob, -u * 0.07 * k); if (k < 0.55) { eye(-ex, u * 0.095, 0, -u * 0.03); eye(ex, u * 0.095, 0, -u * 0.03); } else for (i = -1; i < 2; i += 2) { c.beginPath(); c.moveTo(i * ex - u * 0.075, ey); c.quadraticCurveTo(i * ex, ey - u * 0.075, i * ex + u * 0.075, ey); c.stroke(); }
      for (i = -1; i < 2; i += 2) { c.beginPath(); c.moveTo(i * (ex + u * 0.09), ey - u * 0.13); c.lineTo(i * (ex - u * 0.05), ey - u * (0.16 + 0.05 * k)); c.stroke(); } c.lineWidth = line; c.fillStyle = '#7c1f2e'; ell(c, 0, u * 0.215, u * (0.05 + 0.055 * k), u * (0.04 + 0.085 * k)); c.fill(); c.stroke();
    }
    k = p.tick >= 2 ? 1 : k; c.fillStyle = '#ff4f45'; ell(c, 0, u * 0.07, u * (0.055 + 0.045 * k), u * (0.045 + 0.04 * k)); c.fill(); c.lineWidth = line * 0.9; c.stroke(); c.fillStyle = 'rgba(255,255,255,.8)'; ell(c, -u * 0.025, u * 0.05, u * 0.022, u * 0.016); c.fill(); c.restore();
  }
  // what comes out: a ring of streaks and drops round (x, y). k: 0 just gone, 1 all over
  function spray(c, x, y, r, k) {
    var i, a, q = 1 - (1 - k) * (1 - k), n = 12, d, e; c.save(); c.lineCap = 'round';
    for (d = 0; d < 2; d++) for (i = 0; i < n; i++) {
      a = i * TAU / n + (i * 7 % 5) * 0.05; e = r * (0.62 + (i * 5 % 7) * 0.065) * (0.45 + 0.55 * q); c.globalAlpha = Math.min(1, (1 - k) * 1.8); c.strokeStyle = d ? '#e4f7a8' : C.ink; c.lineWidth = r * (d ? 0.045 : 0.085) * (1 - 0.5 * k); c.beginPath(); c.moveTo(x + Math.cos(a) * e * (0.76 + 0.14 * k), y + Math.sin(a) * e * 0.8 * (0.76 + 0.14 * k)); c.lineTo(x + Math.cos(a) * e, y + Math.sin(a) * e * 0.8); c.stroke();
      if (i % 2) { c.fillStyle = d ? '#cdeb7c' : C.ink; ell(c, x + Math.cos(a) * e * 1.17, y + Math.sin(a) * e * 0.94 + r * 0.25 * k * k, r * (d ? 0.045 : 0.066), r * (d ? 0.045 : 0.066)); c.fill(); }
    }
    c.restore();
  }
  // the face, drawn round (0, 0). m: what they are going through
  // Who Was It?: what the cloud does to whoever is in it, and the look of somebody who did it
  function yuck(c, u, ex, ey, line) {
    var i; c.strokeStyle = C.ink; c.lineWidth = line * 1.3;
    for (i = -1; i < 2; i += 2) { c.beginPath(); c.moveTo(i * (ex + u * 0.07), ey - u * 0.07); c.lineTo(i * (ex - u * 0.05), ey); c.lineTo(i * (ex + u * 0.07), ey + u * 0.07); c.stroke(); }
    c.fillStyle = 'rgba(120,190,40,.55)'; ell(c, -u * 0.23, u * 0.07, u * 0.085, u * 0.055); c.fill(); ell(c, u * 0.23, u * 0.07, u * 0.085, u * 0.055); c.fill();
    c.lineWidth = line; c.fillStyle = '#7c1f2e'; c.beginPath(); c.moveTo(-u * 0.14, u * 0.2); c.quadraticCurveTo(0, u * 0.07, u * 0.14, u * 0.2); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#ff8d8d'; rr(c, -u * 0.05, u * 0.16, u * 0.1, u * 0.15, u * 0.05); c.fill(); c.stroke();
  }
  function oops(c, u, ex, ey, line) {
    var i; c.strokeStyle = C.ink; c.lineWidth = line * 1.2;
    for (i = -1; i < 2; i += 2) { c.beginPath(); c.arc(i * ex, ey + u * 0.03, u * 0.07, Math.PI + 0.3, TAU - 0.3); c.stroke(); }
    c.fillStyle = 'rgba(255,90,110,.6)'; ell(c, -u * 0.23, u * 0.07, u * 0.085, u * 0.055); c.fill(); ell(c, u * 0.23, u * 0.07, u * 0.085, u * 0.055); c.fill();
    c.beginPath(); c.moveTo(-u * 0.11, u * 0.16); c.quadraticCurveTo(-u * 0.03, u * 0.11, u * 0.02, u * 0.16); c.quadraticCurveTo(u * 0.07, u * 0.2, u * 0.12, u * 0.14); c.stroke();
  }
  // ------------------------------------------------------------------ Who Was It?: a puff, the dog and the big cloud
  var STINK = { d: '#5d8a24', m: '#a5d649', l: '#cdef7c' };
  function lumps(c, x, y, r, list, grow) { c.beginPath(); list.forEach(function (q) { c.moveTo(x + q[0] * r + q[2] * r + grow, y + q[1] * r); c.arc(x + q[0] * r, y + q[1] * r, q[2] * r + grow, 0, TAU); }); c.fill(); }
  var SMALL = [[-0.62, 0.14, 0.58], [0, -0.22, 0.82], [0.66, 0.1, 0.56], [0.04, 0.3, 0.68]], BIG = [[-1.45, 0.3, 0.55], [-1.05, -0.3, 0.68], [-0.35, -0.75, 0.75], [0.45, -0.72, 0.7], [1.12, -0.25, 0.66], [1.48, 0.3, 0.52], [-0.45, 0.05, 0.85], [0.5, 0.08, 0.82], [0, 0.35, 0.7]];
  function fluff(c, x, y, r, list, line) { c.fillStyle = STINK.d; lumps(c, x, y, r, list, line); c.fillStyle = STINK.m; lumps(c, x, y, r, list, 0); c.fillStyle = STINK.l; lumps(c, x - r * 0.14, y - r * 0.2, r, list.map(function (q) { return [q[0], q[1], q[2] * 0.55]; }), 0); }
  // one puff: where on the floor it came up from, and the little cloud rising off it. age: seconds since it showed
  function puffed(c, b, age, X, Y, U) {
    var q = SQ.project(b.x, 0, b.z), k = clamp(age / SQ.WHO.hang, 0, 1), a = Math.min(1, age / 0.12, (1 - k) * 2.6), x = X(q.x), y = Y(q.y), u = U * q.s, r = u * (0.24 + 0.12 * Math.min(1, age * 3) + 0.06 * k), top = y - u * (0.3 + 0.85 * k), i;
    if (!(a > 0)) return; c.save(); c.globalAlpha = a; c.lineCap = 'round';
    for (i = 0; i < 2; i++) { c.strokeStyle = i ? STINK.m : STINK.d; c.lineWidth = u * (i ? 0.055 : 0.11); ell(c, x, y, u * 0.34, u * 0.13); c.stroke(); }
    c.globalAlpha = a * 0.92; fluff(c, x, top, r, SMALL, u * 0.035);
    c.strokeStyle = STINK.d; c.lineWidth = u * 0.04; for (i = -1; i < 2; i++) { var sx = x + i * r * 0.7, sy = top - r * (1.15 - Math.abs(i) * 0.15); c.beginPath(); c.moveTo(sx, sy); c.quadraticCurveTo(sx + r * 0.22, sy - r * 0.18, sx, sy - r * 0.36); c.quadraticCurveTo(sx - r * 0.22, sy - r * 0.54, sx, sy - r * 0.72); c.stroke(); }
    c.restore();
  }
  // a ring on the floor exactly as far as the cloud reaches
  function reach(c, x, z, X, Y) { var i, a, q; c.beginPath(); for (i = 0; i <= 36; i++) { a = i / 36 * TAU; q = SQ.project(x + Math.cos(a) * SQ.WHO.cloud, 0, z + Math.sin(a) * SQ.WHO.cloud); c[i ? 'lineTo' : 'moveTo'](X(q.x), Y(q.y)); } c.closePath(); }
  // your own ring: with the culprit inside it you are caught
  function mine(c, x, z, X, Y, U) { var i; c.save(); reach(c, x, z, X, Y); c.setLineDash([U * 0.13, U * 0.11]); c.lineCap = 'round'; for (i = 0; i < 2; i++) { c.strokeStyle = i ? C.paper : C.ink; c.lineWidth = U * (i ? 0.045 : 0.095); c.stroke(); } c.restore(); }
  // the dog, side on. face: which way it looks
  function pup(c, x, y, u, face, step, mood) {
    var i, s; c.save(); c.translate(x, y); c.scale(face < 0 ? -1 : 1, 1); c.lineJoin = c.lineCap = 'round'; var l = Math.max(1.5, u * 0.04); c.strokeStyle = C.ink; c.lineWidth = l;
    for (i = 0; i < 4; i++) { s = step ? Math.sin(step + (i % 2) * Math.PI + (i > 1 ? 1.6 : 0)) * u * 0.07 : 0; c.beginPath(); c.moveTo(u * (i < 2 ? -0.24 : 0.2) + u * (i % 2) * 0.09, -u * 0.22); c.lineTo(u * (i < 2 ? -0.24 : 0.2) + u * (i % 2) * 0.09 + s, -u * 0.03); c.strokeStyle = C.ink; c.lineWidth = u * 0.1 + l; c.stroke(); c.strokeStyle = i % 2 ? '#e9d4ae' : '#c9ab7e'; c.lineWidth = u * 0.1 - l; c.stroke(); }
    c.strokeStyle = C.ink; c.lineWidth = u * 0.09 + l; c.beginPath(); c.moveTo(-u * 0.34, -u * 0.38); c.quadraticCurveTo(-u * 0.56, -u * 0.46, -u * 0.5 + (step ? Math.sin(step * 2) * u * 0.05 : 0), -u * 0.68); c.stroke(); c.strokeStyle = '#f6e7c8'; c.lineWidth = u * 0.09 - l; c.stroke(); c.lineWidth = l; c.strokeStyle = C.ink;
    c.fillStyle = '#f6e7c8'; ell(c, -u * 0.04, -u * 0.34, u * 0.38, u * 0.22); c.fill(); c.stroke(); c.fillStyle = '#b87a40'; ell(c, -u * 0.13, -u * 0.43, u * 0.15, u * 0.1, -0.25); c.fill();
    c.fillStyle = '#e0486a'; rr(c, u * 0.15, -u * 0.53, u * 0.2, u * 0.09, u * 0.04); c.fill(); c.stroke();
    c.fillStyle = '#f6e7c8'; ell(c, u * 0.31, -u * 0.67, u * 0.23, u * 0.21); c.fill(); c.stroke(); ell(c, u * 0.49, -u * 0.6, u * 0.14, u * 0.11); c.fill(); c.stroke(); c.fillStyle = C.ink; ell(c, u * 0.6, -u * 0.64, u * 0.05, u * 0.042); c.fill();
    c.fillStyle = '#b87a40'; ell(c, u * 0.19, -u * 0.68, u * 0.085, u * 0.19, 0.3); c.fill(); c.stroke();
    if (mood === 'oops') { c.beginPath(); c.arc(u * 0.39, -u * 0.69, u * 0.045, Math.PI + 0.3, TAU - 0.3); c.stroke(); c.fillStyle = 'rgba(255,90,110,.65)'; ell(c, u * 0.39, -u * 0.6, u * 0.055, u * 0.035); c.fill(); }
    else { c.fillStyle = C.ink; ell(c, u * 0.38, -u * 0.71, u * 0.033, u * 0.042); c.fill(); c.fillStyle = '#ff8d8d'; if (mood) { rr(c, u * 0.46, -u * 0.53, u * 0.08, u * 0.11, u * 0.04); c.fill(); c.stroke(); } }
    c.restore();
  }
  // who it was, once it is out: a seat, n for the dog, or -1 while nobody is to know. Only ever a photo, or after the flash
  function blamed(V) { return V.kind !== 'who' ? -1 : V.photo ? V.who >= 0 ? V.who : -1 : V.S && (V.S.ph === 'show' || V.S.ph === 'over') ? SQ.culprit(V.S) : -1; }
  function face(c, L, u, p, t, sx, sy) {
    c.save(); c.scale(sx, sy); c.lineCap = c.lineJoin = 'round'; var line = Math.max(1.3, u * 0.034), ex = u * 0.135, ey = -u * 0.045, sm = p.smile || 0, i, tired = p.held > SQ.F.tired * 0.75, k; c.strokeStyle = c.fillStyle = C.ink; c.lineWidth = line;
    var look = clamp((p.vx || 0) * 0.4, -1, 1) * u * 0.03, blink = !p.still && (t * 0.37 + (p.i || 0) * 0.31) % 1 > 0.972;
    function eye(x, r, px, py) { c.fillStyle = C.white; ell(c, x, ey, r * 0.92, r * 1.3, x < 0 ? 0.09 : -0.09); c.fill(); c.fillStyle = p.red ? '#e0304e' : C.ink; ell(c, x * 0.94 + px, ey + py + r * 0.12, r * 0.6, r * 0.8); c.fill(); c.fillStyle = C.white; ell(c, x * 0.94 + px - r * 0.2, ey + py - r * 0.26, r * 0.22, r * 0.26); c.fill(); }
    // Biggest Fan: whoever got their photo has heart eyes in it
    if (p.yuck) yuck(c, u, ex, ey, line);
    else if (p.oops) oops(c, u, ex, ey, line);
    else if (p.tick) sneezy(c, u, p, t, ex, ey, line, eye);
    else if (p.got) { for (i = -1; i < 2; i += 2) heart(c, i * ex * 1.12, ey, u * 0.125); c.strokeStyle = C.ink; c.lineWidth = line; c.fillStyle = '#7c1f2e'; c.beginPath(); c.moveTo(-u * 0.15, u * 0.11); c.quadraticCurveTo(0, u * 0.34, u * 0.15, u * 0.11); c.closePath(); c.fill(); c.stroke(); }
    else if (p.down > 0) { for (i = -1; i < 2; i += 2) { c.beginPath(); c.moveTo(i * ex - u * 0.06, ey - u * 0.06); c.lineTo(i * ex + u * 0.06, ey + u * 0.06); c.moveTo(i * ex + u * 0.06, ey - u * 0.06); c.lineTo(i * ex - u * 0.06, ey + u * 0.06); c.stroke(); } c.fillStyle = '#7c1f2e'; ell(c, 0, u * 0.15, u * 0.09, u * 0.1); c.fill(); c.stroke(); c.fillStyle = '#ff8d8d'; ell(c, 0, u * 0.2, u * 0.05, u * 0.035); c.fill(); }
    else if (p.flat > 0) { eye(-ex * 1.15, u * 0.125, -u * 0.03, 0); eye(ex * 1.15, u * 0.125, u * 0.03, 0); c.fillStyle = C.ink; c.beginPath(); c.moveTo(-u * 0.12, u * 0.15); c.lineTo(u * 0.12, u * 0.15); c.stroke(); c.fillStyle = '#ff8d8d'; rr(c, -u * 0.045, u * 0.15, u * 0.11, u * 0.12, u * 0.05); c.fill(); c.stroke(); }
    // Biggest Fan: whoever has just spotted their fan glares at them. cross: which side the fan is on, -1 or 1
    else if (p.cross) { eye(-ex, u * 0.11, p.cross * u * 0.035, 0); eye(ex, u * 0.11, p.cross * u * 0.035, 0); c.strokeStyle = C.ink; c.lineWidth = line * 1.7; for (i = -1; i < 2; i += 2) { c.beginPath(); c.moveTo(i * (ex + u * 0.12), ey - u * 0.19); c.lineTo(i * u * 0.035, ey - u * 0.07); c.stroke(); } c.lineWidth = line * 1.2; c.beginPath(); c.moveTo(-u * 0.085, u * 0.2); c.quadraticCurveTo(0, u * 0.11, u * 0.085, u * 0.2); c.stroke(); }
    else if (p.air || p.shock) { eye(-ex, u * 0.105, look, -u * 0.02); eye(ex, u * 0.105, look, -u * 0.02); c.fillStyle = '#7c1f2e'; ell(c, 0, u * 0.16, u * 0.085, u * 0.1); c.fill(); c.stroke(); }
    else if (p.ouch > 0 || p.under) { for (i = -1; i < 2; i += 2) { c.beginPath(); c.moveTo(i * (ex + u * 0.06), ey - u * 0.06); c.lineTo(i * (ex - u * 0.045), ey); c.lineTo(i * (ex + u * 0.06), ey + u * 0.06); c.stroke(); } c.beginPath(); c.moveTo(-u * 0.12, u * 0.16); for (i = 0; i < 4; i++) c.lineTo(-u * 0.12 + u * 0.08 * (i + 0.5), u * (i % 2 ? 0.19 : 0.12)); c.lineTo(u * 0.16, u * 0.15); c.stroke(); }
    else {
      k = sm > 0.6 ? 1 : 0; if (blink) { for (i = -1; i < 2; i += 2) { c.beginPath(); c.moveTo(i * ex - u * 0.06, ey); c.lineTo(i * ex + u * 0.06, ey); c.stroke(); } } else if (tired) { eye(-ex, u * (0.09 + 0.02 * Math.sin(t * 31)), 0, 0); c.beginPath(); c.moveTo(ex - u * 0.07, ey); c.lineTo(ex + u * 0.07, ey - u * 0.012 * Math.sin(t * 37)); c.stroke(); } else { eye(-ex, u * (0.088 + 0.014 * sm), look, 0); eye(ex, u * (0.088 + 0.014 * sm), look, 0); }
      c.lineWidth = line * 1.15; c.beginPath(); k = sm * u * 0.05; c.moveTo(-ex - u * 0.07, ey - u * 0.13 - k * 0.6 + (1 - sm) * u * 0.005); c.lineTo(-ex + u * 0.05, ey - u * (0.115 + 0.03 * (1 - sm) * -1) - k); c.moveTo(ex + u * 0.07, ey - u * 0.13 - k * 0.6); c.lineTo(ex - u * 0.05, ey - u * (0.115 - 0.03 * (1 - sm)) - k); c.stroke(); c.lineWidth = line;
      if (sm > 0.12) { // the grin: teeth from ear to ear
        var gw = u * lerp(0.07, 0.215, sm), gh = u * lerp(0.02, 0.135, sm), gy = u * lerp(0.13, 0.1, sm), wob = tired ? Math.sin(t * 40) * u * 0.012 : 0; c.fillStyle = C.white; c.beginPath(); c.moveTo(-gw, gy + wob); c.quadraticCurveTo(0, gy + gh * 0.25, gw, gy - wob); c.quadraticCurveTo(gw * 0.86, gy + gh * 1.25, 0, gy + gh * 1.3); c.quadraticCurveTo(-gw * 0.86, gy + gh * 1.25, -gw, gy + wob); c.closePath(); c.fill(); c.stroke();
        if (sm > 0.5) { c.lineWidth = line * 0.5; c.beginPath(); for (i = -2; i <= 2; i++) { c.moveTo(i * gw * 0.34, gy + gh * 0.22); c.lineTo(i * gw * 0.32, gy + gh * (1.2 - Math.abs(i) * 0.12)); } c.moveTo(-gw * 0.86, gy + gh * 0.68); c.quadraticCurveTo(0, gy + gh * 0.9, gw * 0.86, gy + gh * 0.68); c.stroke(); c.fillStyle = C.cheek; ell(c, -gw * 1.08, gy - u * 0.005, u * 0.055, u * 0.035); c.fill(); ell(c, gw * 1.08, gy - u * 0.005, u * 0.055, u * 0.035); c.fill(); }
      } else { c.beginPath(); c.moveTo(-u * 0.055, u * 0.15); c.quadraticCurveTo(0, u * 0.13, u * 0.055, u * 0.15); c.stroke(); }
    }
    if (L.h === 'glasses' && !(p.flat > 0)) { c.strokeStyle = '#8e2f35'; c.lineWidth = line * 1.2; ell(c, -ex, ey, u * 0.128, u * 0.14); c.stroke(); ell(c, ex, ey, u * 0.128, u * 0.14); c.stroke(); c.beginPath(); c.moveTo(-ex + u * 0.125, ey); c.lineTo(ex - u * 0.125, ey); c.stroke(); }
    c.restore();
  }
  function person(c, L, p, o, x, y, U, t) {
    var u = o.s * U, w = o.w * U, h = o.h * U, i, line = Math.max(1.6, u * 0.045), j = p.jig || 0;
    c.save(); c.translate(x, y); c.rotate(-o.a); c.lineJoin = c.lineCap = 'round'; c.strokeStyle = L.d; c.lineWidth = line;
    // jelly: jig is a little spring the page keeps for each person; it bulges the bottom and never changes the outline the rules use by more than a hair
    var m = p.m || G.SQMove.still(p, [p], 0), f; if (p.gale) { m = blown(m, p.gale, t + (p.i || 0) * 0.7, p.tray || p.pie); c.transform(1, 0, p.gale * 0.07, 1, -p.gale * 0.07 * h, 0); } if (p.heel) c.transform(1, 0, p.heel * 0.13, 1, -p.heel * 0.13 * h, 0); c.fillStyle = L.d;
    for (i = 0; i < 2; i++) { f = m.feet[i]; c.lineWidth = u * 0.12; c.beginPath(); c.moveTo((i ? 1 : -1) * w * 0.42, h * 0.72); c.lineTo(f.x * u, f.y * u - u * 0.03); c.stroke(); ell(c, f.x * u, f.y * u, u * 0.14, u * 0.085, f.r); c.fill(); } c.lineWidth = line;
    // far arm behind the body, near arm in front
    function arm(s) {
      var q = m.hands[s > 0 ? 1 : 0], ax = s * w * 0.9, ay = h * 0.18, hx = q.x * u, hy = q.y * u, i;
      if (q.v) for (i = -1; i < 2; i += 2) { c.beginPath(); c.moveTo(hx, hy); c.lineTo(hx + i * u * 0.075, hy - u * 0.24); c.strokeStyle = L.d; c.lineWidth = u * 0.1 + line; c.stroke(); c.strokeStyle = L.c; c.lineWidth = u * 0.1 - line * 0.7; c.stroke(); }   // rabbit ears
      c.strokeStyle = L.d; c.lineWidth = u * 0.165 + line; c.beginPath(); c.moveTo(ax, ay); c.quadraticCurveTo(q.v ? (ax + hx) / 2 + s * u * q.e : s * (w + u * q.e), (ay + hy) / 2 + u * 0.05, hx, hy); c.stroke(); c.strokeStyle = L.c; c.lineWidth = u * 0.165 - line * 0.9; c.stroke(); c.strokeStyle = L.d; c.lineWidth = line;
    }
    var top = G.SQMove.HATS[L.h]; arm(-1); arm(1); if (!top) hat(c, L, w, h, u, p.still ? 0 : t, m.hat);
    pillow(c, w, h, SQ.PEAR + j * 0.1); var g = c.createRadialGradient(-w * 0.35, -h * 0.55, u * 0.05, 0, 0, Math.max(w, h) * 1.5); g.addColorStop(0, L.l); g.addColorStop(0.5, L.c); g.addColorStop(1, L.c); c.fillStyle = g; c.fill();
    c.save(); c.clip(); shirt(c, L, w, h, u); c.fillStyle = 'rgba(43,33,64,.12)'; c.beginPath(); c.rect(-w * 1.3, -h, w * 2.6, h * 2.2); c.ellipse(-w * 0.22, -h * 0.1, w * 1.06, h * 1.05, 0.1, 0, TAU, true); c.fill(); c.restore(); pillow(c, w, h, SQ.PEAR + j * 0.1); c.stroke(); if (top) hat(c, L, w, h, u, p.still ? 0 : t, m.hat);
    if (p.hats) tower(c, p, h, u, p.still ? 0.4 : t);
    var up = (0.8 / SQ.TALL - 0.5) * 2 * h; c.translate(0, -up); if (seen) seen.push([c.getTransform(), u, p, 1 + 0.42 * o.f, 1 - 0.45 * o.f]); face(c, L, u, p, t, 1 + 0.42 * o.f, 1 - 0.45 * o.f); if (p.cream) cream(c, u, p.cream, 1 + 0.42 * o.f, 1 - 0.45 * o.f); if (p.pie) pie(c, w + u * 0.26, up - h * 0.66, u * 0.72, 0.16); if (p.tray) { c.translate(0, up - h - u * 0.3); c.fillStyle = C.white; c.strokeStyle = C.ink; c.lineWidth = line * 0.8; ell(c, 0, 0, u * 0.36, u * 0.075); c.fill(); c.stroke(); wedge(c, -u * 0.02, -u * 0.02, u * 0.52); } c.restore();
  }

  // ------------------------------------------------------------------ cardboard cutouts, exactly the shape the rules use
  var CARD = [
    function (c, w, h, u) { c.fillStyle = '#3f9d63'; pillow(c, w * 0.93, h * 0.95, SQ.PEAR); c.fill(); c.strokeStyle = '#2a6f45'; c.lineWidth = u * 0.035; for (var i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(i * w * 0.2, -h * 0.86); c.quadraticCurveTo(i * w * 0.42, 0, i * w * 0.4, h * 0.9); c.stroke(); } c.fillStyle = C.paper; for (i = 0; i < 16; i++) { ell(c, ((i * 37) % 17 / 8.5 - 1) * w * 0.72, ((i * 23) % 19 / 9.5 - 1) * h * 0.8, u * 0.014, u * 0.035, i); c.fill(); } c.fillStyle = '#ff93b8'; for (i = 0; i < 5; i++) { ell(c, Math.cos(i * 1.256) * u * 0.085 + w * 0.25, -h * 0.84 + Math.sin(i * 1.256) * u * 0.085, u * 0.07, u * 0.07); c.fill(); } c.fillStyle = C.star; ell(c, w * 0.25, -h * 0.84, u * 0.05, u * 0.05); c.fill(); },
    function (c, w, h, u) { c.fillStyle = '#2f3b5c'; pillow(c, w * 0.93, h * 0.95, SQ.PEAR); c.fill(); c.fillStyle = C.white; ell(c, 0, h * 0.3, w * 0.62, h * 0.62); c.fill(); ell(c, -w * 0.24, -h * 0.34, w * 0.3, h * 0.24); c.fill(); ell(c, w * 0.24, -h * 0.34, w * 0.3, h * 0.24); c.fill(); c.fillStyle = '#ff9d3f'; c.beginPath(); c.moveTo(-w * 0.16, -h * 0.24); c.lineTo(w * 0.16, -h * 0.24); c.lineTo(0, -h * 0.06); c.closePath(); c.fill(); ell(c, -w * 0.32, h * 0.9, w * 0.24, h * 0.07); c.fill(); ell(c, w * 0.32, h * 0.9, w * 0.24, h * 0.07); c.fill(); },
    function (c, w, h, u) { c.fillStyle = '#f0b429'; pillow(c, w * 0.93, h * 0.95, SQ.PEAR); c.fill(); c.save(); pillow(c, w * 0.93, h * 0.95, SQ.PEAR); c.clip(); c.strokeStyle = '#a8740c'; c.lineWidth = u * 0.035; for (var i = -5; i < 6; i++) { c.beginPath(); c.moveTo(i * w * 0.38 - h, -h); c.lineTo(i * w * 0.38 + h, h); c.moveTo(i * w * 0.38 + h, -h); c.lineTo(i * w * 0.38 - h, h); c.stroke(); } c.fillStyle = '#3f9d63'; for (i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(i * w * 0.2 - w * 0.12, -h * 0.5); c.lineTo(i * w * 0.34, -h * 1.02); c.lineTo(i * w * 0.2 + w * 0.12, -h * 0.5); c.closePath(); c.fill(); } c.restore(); }
  ];
  function cutface(c, k, w, h, u) { var i, y = k === 1 ? -h * 0.34 : -h * 0.12, x = k === 1 ? w * 0.22 : w * 0.26; c.fillStyle = C.ink; for (i = -1; i < 2; i += 2) { ell(c, i * x, y, u * 0.035, u * 0.05); c.fill(); } if (k !== 1) { c.strokeStyle = C.ink; c.lineWidth = u * 0.035; c.lineCap = 'round'; c.beginPath(); c.moveTo(-w * 0.16, y + u * 0.14); c.quadraticCurveTo(0, y + u * 0.2, w * 0.16, y + u * 0.14); c.stroke(); } }
  function board(c, b, x, y, U) {
    var s = SQ.scaleAt(b.z), w = SQ.CUT.w / 2 * U * s, h = SQ.CUT.h / 2 * U * s, u = U * s, f = b.fall == null ? (b.down ? 1 : 0) : b.fall < 1 ? b.fall * b.fall : 1 - 0.36 * (b.fall - 1) * (1.5 - b.fall) * 4; c.save(); c.translate(x, y); c.lineJoin = 'round';
    if (!b.down) { c.strokeStyle = '#8a6238'; c.lineWidth = u * 0.07; c.beginPath(); c.moveTo(w * 0.55, -u * 0.5); c.lineTo(w * 1.02, u * 0.02); c.stroke(); }
    c.rotate(-b.down * f * 0.12); c.scale(1, 1 - 0.74 * f); c.translate(0, -h); pillow(c, w, h, SQ.PEAR); c.fillStyle = '#e8d2a4'; c.fill(); c.strokeStyle = '#8a6238'; c.lineWidth = Math.max(1.5, u * 0.045); if (f < 0.6) { (CARD[b.k] || CARD[0])(c, w, h, u); cutface(c, b.k, w, h, u); } else { c.fillStyle = '#c99c62'; c.fill(); c.lineWidth = u * 0.02; for (var i = -3; i < 4; i++) { c.beginPath(); c.moveTo(i * w * 0.25, -h * 0.8); c.lineTo(i * w * 0.25, h * 0.8); c.stroke(); } } c.lineWidth = Math.max(1.5, u * 0.045); pillow(c, w, h, SQ.PEAR); c.stroke(); c.restore();
  }
  // ------------------------------------------------------------------ Grandma, her cake, the baskets and the stools
  var CAKE = { top: '#ff93b8', side: '#ffe9c4', jam: '#d9486e', line: '#8a2a55' };
  // one slice, seen from the side
  function wedge(c, x, y, r) {
    c.lineJoin = 'round'; c.strokeStyle = CAKE.line; c.lineWidth = Math.max(1.2, r * 0.07); c.beginPath(); c.moveTo(x - r * 0.5, y); c.lineTo(x + r * 0.42, y); c.lineTo(x + r * 0.42, y - r * 0.5); c.lineTo(x - r * 0.5, y - r * 0.5); c.closePath(); c.fillStyle = CAKE.side; c.fill(); c.fillStyle = CAKE.jam; c.fillRect(x - r * 0.5, y - r * 0.3, r * 0.92, r * 0.09); c.beginPath(); c.moveTo(x - r * 0.5, y); c.lineTo(x + r * 0.42, y); c.lineTo(x + r * 0.42, y - r * 0.5); c.lineTo(x - r * 0.5, y - r * 0.5); c.closePath(); c.stroke();
    c.beginPath(); c.moveTo(x - r * 0.5, y - r * 0.5); c.lineTo(x + r * 0.42, y - r * 0.5); c.lineTo(x + r * 0.3, y - r * 0.68); c.closePath(); c.fillStyle = CAKE.top; c.fill(); c.stroke(); c.fillStyle = CAKE.jam; ell(c, x + r * 0.2, y - r * 0.68, r * 0.11, r * 0.11); c.fill(); c.stroke();
  }
  // part: how much is left, 0 to 1. Cut from the front, so you can see it going
  function gateau(c, x, y, r, part) {
    var h = r * 0.62, f = 0.4, a = Math.PI / 2 + (1 - part) * Math.PI, b = Math.PI / 2 + TAU - (1 - part) * Math.PI, i, q, s; c.lineJoin = 'round'; c.strokeStyle = CAKE.line; c.lineWidth = Math.max(1.4, r * 0.055); if (part <= 0.01) return;
    function on(q, up) { return [x + Math.cos(q) * r, y - (up ? h : 0) + Math.sin(q) * r * f]; }
    function wall(q0, q1) { if (q1 <= q0) return; c.beginPath(); for (i = 0; i <= 12; i++) { s = on(q0 + (q1 - q0) * i / 12, true); c.lineTo(s[0], s[1]); } for (i = 12; i >= 0; i--) { s = on(q0 + (q1 - q0) * i / 12); c.lineTo(s[0], s[1]); } c.closePath(); c.fillStyle = CAKE.top; c.fill(); c.stroke(); }
    function cut(q) { var o = on(q), e = on(q, true); c.beginPath(); c.moveTo(x, y); c.lineTo(o[0], o[1]); c.lineTo(e[0], e[1]); c.lineTo(x, y - h); c.closePath(); c.fillStyle = CAKE.side; c.fill(); c.stroke(); c.strokeStyle = CAKE.jam; c.lineWidth *= 1.6; c.beginPath(); c.moveTo(x, y - h * 0.5); c.lineTo(o[0], o[1] - h * 0.5); c.stroke(); c.lineWidth /= 1.6; c.strokeStyle = CAKE.line; }
    if (part < 0.99) { cut(a); cut(b); } if (part >= 0.99) wall(0, Math.PI); else { wall(a, Math.PI); wall(TAU, Math.min(b, TAU + Math.PI)); }
    c.beginPath(); if (part < 0.99) c.moveTo(x, y - h); for (i = 0; i <= 30; i++) { s = on(a + (b - a) * i / 30, true); c.lineTo(s[0], s[1]); } c.closePath(); c.fillStyle = '#ffc5d8'; c.fill(); c.stroke();
    c.fillStyle = CAKE.jam; for (i = 0; i < 9; i++) { q = a + (b - a) * (i + 0.5) / 9; ell(c, x + Math.cos(q) * r * 0.74, y - h + Math.sin(q) * r * f * 0.74 - r * 0.05, r * 0.085, r * 0.085); c.fill(); }
  }
  function table(c, x, y, u, part) {
    var T = u * 0.3; c.lineJoin = 'round'; c.strokeStyle = C.ink; c.lineWidth = Math.max(1.5, u * 0.04); c.fillStyle = C.white; c.beginPath(); c.moveTo(x - u * 0.62, y - u * 0.62 - T); for (var i = 0; i <= 6; i++) c.lineTo(x + u * (-0.7 + i * 1.4 / 6), y - u * (i % 2 ? 0.02 : 0.1)); c.lineTo(x + u * 0.62, y - u * 0.62 - T); c.closePath(); c.fill(); c.stroke(); c.save(); c.clip(); c.fillStyle = '#9bc6e8'; for (i = -3; i <= 3; i++) c.fillRect(x + i * u * 0.21 - u * 0.04, y - u * 1.3, u * 0.08, u * 1.3); c.restore();
    ell(c, x, y - u * 0.62 - T, u * 0.64, u * 0.21); c.fillStyle = C.white; c.fill(); c.stroke(); ell(c, x, y - u * 0.65 - T, u * 0.52, u * 0.16); c.fillStyle = '#dff3fb'; c.fill(); c.lineWidth *= 0.6; c.stroke(); gateau(c, x, y - u * 0.67 - T, u * 0.47, part);
  }
  // a cream pie from the side: a tin, a crust, a heap of cream and a cherry. (x, y) is the middle of the tin
  function pie(c, x, y, u, turn) {
    var i; c.save(); c.translate(x, y); c.rotate(turn || 0); c.lineJoin = 'round'; c.strokeStyle = C.ink; c.lineWidth = Math.max(1.5, u * 0.05);
    c.beginPath(); c.moveTo(-u * 0.4, -u * 0.06); c.lineTo(u * 0.4, -u * 0.06); c.lineTo(u * 0.28, u * 0.15); c.lineTo(-u * 0.28, u * 0.15); c.closePath(); c.fillStyle = '#b9c6d6'; c.fill(); c.stroke();
    c.beginPath(); c.moveTo(-u * 0.36, -u * 0.08); c.bezierCurveTo(-u * 0.46, -u * 0.3, -u * 0.22, -u * 0.36, -u * 0.18, -u * 0.36); c.bezierCurveTo(-u * 0.14, -u * 0.56, u * 0.14, -u * 0.56, u * 0.18, -u * 0.36); c.bezierCurveTo(u * 0.22, -u * 0.36, u * 0.46, -u * 0.3, u * 0.36, -u * 0.08); c.closePath(); c.fillStyle = C.white; c.fill(); c.stroke();
    c.beginPath(); for (i = 0; i < 5; i++) { c.moveTo(-u * 0.34 + i * u * 0.17 + u * 0.1, -u * 0.08); c.arc(-u * 0.34 + i * u * 0.17, -u * 0.08, u * 0.1, 0, TAU); } c.stroke(); c.fillStyle = '#e8a552'; c.fill();
    c.fillStyle = CAKE.jam; ell(c, 0, -u * 0.55, u * 0.09, u * 0.09); c.fill(); c.stroke(); c.restore();
  }
  // the sweet trolley. Full, its pie bobs so you can see it is there to be taken; empty, only the plate is left
  function trolley(c, x, y, u, full, t) {
    var i; c.save(); c.translate(x, y); c.lineJoin = c.lineCap = 'round'; c.strokeStyle = C.ink; c.lineWidth = Math.max(1.5, u * 0.045);
    for (i = -1; i < 2; i += 2) { ell(c, i * u * 0.3, -u * 0.05, u * 0.075, u * 0.075); c.fillStyle = C.slateD; c.fill(); c.stroke(); }
    for (i = -1; i < 2; i += 2) { c.beginPath(); c.moveTo(i * u * 0.36, -u * 0.12); c.lineTo(i * u * 0.36, -u * 0.52); c.lineWidth = u * 0.11; c.strokeStyle = C.ink; c.stroke(); c.lineWidth = u * 0.05; c.strokeStyle = C.starD; c.stroke(); }
    c.strokeStyle = C.ink; c.lineWidth = Math.max(1.5, u * 0.045); rr(c, -u * 0.46, -u * 0.2, u * 0.92, u * 0.1, u * 0.04); c.fillStyle = C.wall; c.fill(); c.stroke();
    rr(c, -u * 0.5, -u * 0.6, u, u * 0.13, u * 0.05); c.fillStyle = C.paper; c.fill(); c.stroke();
    c.beginPath(); for (i = 0; i < 5; i++) { c.moveTo(-u * 0.48 + i * u * 0.2, -u * 0.47); c.quadraticCurveTo(-u * 0.38 + i * u * 0.2, -u * 0.3, -u * 0.28 + i * u * 0.2, -u * 0.47); } c.fillStyle = '#e2606a'; c.fill(); c.stroke();
    ell(c, 0, -u * 0.62, u * 0.34, u * 0.06); c.fillStyle = C.white; c.fill(); c.stroke();
    if (full) pie(c, 0, -u * 0.8 - Math.abs(Math.sin((t || 0) * 3.2 + x)) * u * 0.07, u * 0.86, 0); else { c.fillStyle = '#e8a552'; [-0.14, 0.04, 0.17].forEach(function (q, n) { ell(c, q * u, -u * (0.63 + n % 2 * 0.012), u * 0.03, u * 0.02); c.fill(); }); }
    c.restore();
  }
  // cream on a face, in three stages: all over with two eyes looking out, then slipping, then a beard and a dollop. All three
  // count as creamed at the flash, so even the last has to show from across the room
  function cream(c, u, n, sx, sy) {
    var i, a, r, e, px, py; c.save(); c.scale(sx, sy); c.lineJoin = c.lineCap = 'round'; c.strokeStyle = C.ink; c.lineWidth = Math.max(1.4, u * 0.04); c.fillStyle = C.white;
    function blot(x, y, s, k) { c.beginPath(); for (i = 0; i <= 11; i++) { a = i / 11 * TAU; r = s * u * (1 + 0.17 * Math.sin(i * 2.4 + k)) * (i % 2 ? 0.86 : 1.1); if (i === 11) { r = s * u * (1 + 0.17 * Math.sin(k)) * 1.1; } px = x * u + Math.cos(a) * r; py = y * u + Math.sin(a) * r; if (!i) c.moveTo(px, py); else { e = a - TAU / 22; c.quadraticCurveTo(x * u + Math.cos(e) * r * 1.16, y * u + Math.sin(e) * r * 1.16, px, py); } } c.closePath(); c.stroke(); c.fill(); }
    function drip(x, y, l) { c.lineWidth = u * 0.13; c.strokeStyle = C.ink; c.beginPath(); c.moveTo(x * u, y * u); c.lineTo(x * u, (y + l) * u); c.stroke(); c.lineWidth = u * 0.075; c.strokeStyle = C.white; c.stroke(); c.strokeStyle = C.ink; c.lineWidth = Math.max(1.4, u * 0.04); }
    if (n > 2) { drip(-0.2, 0.2, 0.22); drip(0.14, 0.24, 0.16); blot(0, 0.02, 0.37, 1); }
    else if (n > 1) { drip(-0.19, 0.2, 0.3); drip(0.03, 0.24, 0.24); drip(0.21, 0.18, 0.26); blot(0.02, 0.15, 0.27, 2); blot(-0.1, -0.24, 0.14, 4); }
    else { drip(-0.12, 0.22, 0.26); drip(0.13, 0.22, 0.2); blot(0, 0.19, 0.2, 2); blot(0.16, -0.24, 0.1, 5); }
    if (n > 1) for (i = -1; i < 2; i += 2) { ell(c, i * u * 0.135, -u * 0.045, u * 0.085, u * 0.095); c.fillStyle = C.white; c.fill(); c.stroke(); ell(c, i * u * 0.135, -u * 0.03, u * 0.038, u * 0.05); c.fillStyle = C.ink; c.fill(); }
    else { c.beginPath(); c.moveTo(-u * 0.07, u * 0.17); c.quadraticCurveTo(0, u * 0.12, u * 0.07, u * 0.17); c.stroke(); }
    if (n > 2) { c.fillStyle = CAKE.jam; ell(c, u * 0.05, -u * 0.3, u * 0.075, u * 0.075); c.fill(); c.stroke(); }
    c.restore();
  }
  // a pie in the air, turning over, up and then down to the boards
  function flying(c, b, X, Y, U) { var a = SQ.pieAt(b), f = clamp((b.age || 0) / SQ.PIE.far, 0, 1), q = SQ.project(a.x, 0.95 + 0.3 * Math.sin(f * Math.PI) - 0.5 * f * f, a.z); pie(c, X(q.x), Y(q.y), U * q.s * 0.74, (Math.cos(b.down * Math.PI) < 0 ? -1 : 1) * (0.5 + (b.age || 0) * 11)); }
  function basket(c, x, y, u) {
    c.lineJoin = c.lineCap = 'round'; c.strokeStyle = '#5a3716'; c.lineWidth = u * 0.1; c.beginPath(); c.ellipse(x, y - u * 0.4, u * 0.36, u * 0.42, 0, Math.PI, TAU); c.stroke(); c.strokeStyle = '#c98a4a'; c.lineWidth = u * 0.045; c.stroke(); c.strokeStyle = '#5a3716'; c.lineWidth = Math.max(1.5, u * 0.04);
    ell(c, x, y - u * 0.4, u * 0.46, u * 0.15); c.fillStyle = '#7a4d22'; c.fill(); c.stroke(); c.beginPath(); c.moveTo(x - u * 0.46, y - u * 0.4); c.quadraticCurveTo(x, y - u * 0.18, x + u * 0.46, y - u * 0.4); c.lineTo(x + u * 0.36, y - u * 0.02); c.quadraticCurveTo(x, y + u * 0.12, x - u * 0.36, y - u * 0.02); c.closePath(); c.fillStyle = '#c98a4a'; c.fill(); c.save(); c.clip(); c.lineWidth = u * 0.025; for (var i = -4; i < 5; i++) { c.beginPath(); c.moveTo(x + i * u * 0.12, y - u * 0.5); c.lineTo(x + i * u * 0.095, y + u * 0.1); c.stroke(); } for (i = 0; i < 3; i++) { c.beginPath(); c.moveTo(x - u * 0.5, y - u * (0.27 - i * 0.1)); c.quadraticCurveTo(x, y - u * (0.06 - i * 0.1), x + u * 0.5, y - u * (0.27 - i * 0.1)); c.stroke(); } c.restore(); c.lineWidth = Math.max(1.5, u * 0.04); c.stroke();
    c.beginPath(); c.moveTo(x + u * 0.1, y - u * 0.29); c.lineTo(x + u * 0.44, y - u * 0.4); c.lineTo(x + u * 0.42, y - u * 0.12); c.closePath(); c.fillStyle = C.white; c.fill(); c.stroke();
  }
  // One Scarf: one length of knitting to a pair, in the pair's own colour, round both of them and slack or tight in between
  var WOOL = ['#c8453b', '#3b7dbd', '#e0a526', '#3d9467', '#8d5bb0', '#d96b34', '#2f98a0', '#cc5c94'];
  function pair(V, i) { var m = V.ps[i].mate; return m >= 0 && m < i ? m : i; }
  function other(V, i) { return V.ps[i].mate >= 0 ? SQ.knot({ hold: V.bits, n: V.ps.length, ps: V.ps, props: V.props || [] }, i) : null; }
  function ropes(V) { var l = []; V.ps.forEach(function (p, i) { var q = pair(V, i) === i && !p.off && other(V, i); if (q && !(q.off > 0)) l.push([(p.z + q.z) / 2, 200 + i]); }); return l; }
  function knit(c, l, u, col) {
    function go() { c.beginPath(); l.forEach(function (q, i) { if (i) c.lineTo(q[0], q[1]); else c.moveTo(q[0], q[1]); }); c.stroke(); } c.save(); c.lineJoin = 'round'; c.lineCap = 'butt';
    c.strokeStyle = C.ink; c.lineWidth = u * 0.2; go(); c.strokeStyle = col; c.lineWidth = u * 0.135; go(); c.strokeStyle = C.paper; c.setLineDash([u * 0.07, u * 0.17]); go(); c.restore();
  }
  function rope(c, V, i, X, Y, U, t, floor) {
    var p = V.ps[i], b = other(V, i), d = Math.hypot(b.x - p.x, b.z - p.z), S = SQ.SCARF, slack = Math.sqrt(Math.max(0, S.rest * S.rest - d * d)) * 0.45, l = [], j, k, q, u = 0, y; function end(e) { return (e.k === 8 ? 0.62 : e.down > 0.1 ? 0.2 : 0.4) + Math.max(0, e.y || 0); }
    for (j = 0; j < 13; j++) { k = j / 12; y = Math.max(0.05, lerp(end(p), end(b), k) - slack * 4 * k * (1 - k) + (slack || V.photo ? 0 : Math.sin(t * 46 + j) * 0.012)); q = SQ.project(lerp(p.x, b.x, k), floor ? 0 : y, lerp(p.z, b.z, k)); u = Math.max(u, q.s); l.push([X(q.x), Y(q.y)]); }
    if (floor) { c.strokeStyle = C.shade; c.lineWidth = U * 0.12; c.lineCap = 'round'; c.beginPath(); l.forEach(function (q, j) { if (j) c.lineTo(q[0], q[1]); else c.moveTo(q[0], q[1]); }); c.stroke(); } else knit(c, l, U * u, WOOL[i % 8]);
  }
  function wrap(c, o, x, y, U, col, at, end) {             // once round somebody, at this height on them, with or without the end hanging down
    var w = o.w * U, h = o.h * U, l = [], i, a; c.save(); c.translate(x, y); c.rotate(-o.a); for (i = 0; i < 9; i++) { a = i / 4 - 1; l.push([a * w * 0.98, h * (at + 0.13 * (1 - a * a))]); } if (end) knit(c, [[w * 0.42, h * (at + 0.1)], [w * 0.5, h * (at + 0.52)]], o.s * U, col); knit(c, l, o.s * U, col); c.restore();
  }
  function wound(V, i) {                                    // whose scarf somebody on the floor is wound up in. A friend's phone isn't told, so it takes the nearest one
    var p = V.ps[i], a = pair(V, i), n = -1, m = 9; if (!(p.down > 0.1)) return -1; if (p.by >= 0) return p.by; V.ps.forEach(function (q, j) { var b = pair(V, j) === j && j !== a && !q.off && other(V, j), d; if (!b) return; d = Math.hypot((q.x + b.x) / 2 - p.x, (q.z + b.z) / 2 - p.z); if (d < m) { m = d; n = j; } }); return n;
  }
  function stand(c, x, y, u, col, lean) {                   // the coat stand, on wheels, with somebody's hat and coat still on it
    var i, h = 1.62 * u; function line(w, s, f) { c.strokeStyle = C.ink; c.lineWidth = u * w; f(); c.stroke(); c.strokeStyle = s; c.lineWidth = u * (w - 0.07); f(); c.stroke(); } c.save(); c.translate(x, y); c.rotate(lean || 0); c.lineCap = c.lineJoin = 'round';
    for (i = -1; i < 2; i++) { line(0.13, '#8a5633', function () { c.beginPath(); c.moveTo(0, -u * 0.2); c.lineTo(i * u * 0.3, i ? -u * 0.06 : u * 0.02); }); ell(c, i * u * 0.3, i ? -u * 0.02 : u * 0.05, u * 0.06, u * 0.06); c.fillStyle = C.ink; c.fill(); }
    line(0.14, '#a96c40', function () { c.beginPath(); c.moveTo(0, -u * 0.15); c.lineTo(0, -h); }); [-1, 1].forEach(function (s) { line(0.12, '#a96c40', function () { c.beginPath(); c.moveTo(0, -h * 0.8); c.quadraticCurveTo(s * u * 0.26, -h * 0.8, s * u * 0.3, -h * 0.95); }); });
    c.strokeStyle = C.ink; c.lineWidth = Math.max(1.5, u * 0.045); c.fillStyle = '#5f7f8c'; c.beginPath(); c.moveTo(u * 0.27, -h * 0.9); c.quadraticCurveTo(u * 0.05, -h * 0.84, u * 0.06, -h * 0.7); c.lineTo(u * 0.02, -h * 0.4); c.quadraticCurveTo(u * 0.28, -h * 0.34, u * 0.52, -h * 0.4); c.lineTo(u * 0.47, -h * 0.72); c.quadraticCurveTo(u * 0.46, -h * 0.84, u * 0.27, -h * 0.9); c.fill(); c.stroke(); c.beginPath(); c.moveTo(u * 0.27, -h * 0.84); c.lineTo(u * 0.27, -h * 0.4); c.stroke();
    c.fillStyle = '#7b4a55'; ell(c, -u * 0.05, -h - u * 0.02, u * 0.3, u * 0.075); c.fill(); c.stroke(); c.beginPath(); c.moveTo(-u * 0.22, -h - u * 0.03); c.quadraticCurveTo(-u * 0.24, -h - u * 0.32, -u * 0.05, -h - u * 0.3); c.quadraticCurveTo(u * 0.14, -h - u * 0.32, u * 0.12, -h - u * 0.03); c.closePath(); c.fill(); c.stroke();
    knit(c, [[-u * 0.1, -u * 0.6], [0, -u * 0.57], [u * 0.1, -u * 0.6]], u * 1.25, col); c.restore();
  }
  /* The see-saw. Everybody's shadow is drawn here too, because it falls on the plank and not on the floor. */
  function seesaw(c, V, X, Y, U) {
    var e = V.half * 1.05, z0 = 1.4, z1 = 2.95, n = 10, i, a, b;
    function at(x, y, z) { var q = SQ.project(x, y, z); return [X(q.x), Y(q.y)]; }
    function on(x, z, d) { return at(x, SQ.height(V, x) - (d || 0), z); }
    function poly(l, fill, line) {
      c.beginPath(); l.forEach(function (q, i) { c[i ? 'lineTo' : 'moveTo'](q[0], q[1]); }); c.closePath();
      if (fill) { c.fillStyle = fill; c.fill(); } if (line) c.stroke();
    }
    c.lineJoin = c.lineCap = 'round'; c.strokeStyle = C.ink; c.lineWidth = Math.max(1.5, U * 0.04);
    poly([at(-e, 0, z0), at(e, 0, z0), at(e, 0, z1), at(-e, 0, z1)], C.shade);
    [z1 - 0.2, z0 + 0.2].forEach(function (z, i) {
      poly([at(-0.8, 0, z), at(-0.5, 0, z), at(0, 1.15, z), at(0.5, 0, z), at(0.8, 0, z), at(0.16, 1.62, z), at(-0.16, 1.62, z)], i ? '#4f86c6' : '#3c6aa3', true);
    });
    for (i = 0; i < n; i++) {
      a = -e + 2 * e * i / n; b = -e + 2 * e * (i + 1) / n;
      poly([on(a, z0), on(b, z0), on(b, z1), on(a, z1)], i % 2 ? C.paper : C.star);
      poly([on(a, z0), on(b, z0), on(b, z0, 0.2), on(a, z0, 0.2)], i % 2 ? '#d9cdb8' : C.starD);
    }
    poly([on(-e, z0), on(e, z0), on(e, z1), on(-e, z1)], null, true);
    poly([on(-e, z0), on(e, z0), on(e, z0, 0.2), on(-e, z0, 0.2)], null, true);
    a = on(0, z0, 0.1); c.fillStyle = '#4f86c6'; ell(c, a[0], a[1], U * 0.13, U * 0.13); c.fill(); c.stroke();
    V.ps.forEach(function (p) {
      if (p.off) return;
      var h = SQ.height(V, p.x), q = SQ.project(p.x, h, p.z), k = 1 - clamp((p.y - h) * 0.35, 0, 0.5);
      c.fillStyle = C.shade; ell(c, X(q.x) + U * 0.04, Y(q.y) + U * 0.02, U * 0.5 * q.s * k, U * 0.17 * q.s * k); c.fill();
    });
  }
  /* The cat that tips it: asleep (0), off to the right (1) or to the left (2). */
  function cat(c, V, p, X, Y, U, t) {
    var q = SQ.project(p.x, SQ.height(V, p.x), p.z), u = U * q.s * 1.22, nap = !p.down, f = p.down === 2 ? -1 : 1,
      s = nap || V.photo ? 0 : Math.sin((t || 0) * 11), hx = nap ? 0.34 : 0.46, hy = nap ? -0.24 : -0.56, i;
    function fat(w, col) { c.strokeStyle = col; c.lineWidth = w; c.stroke(); }
    c.save(); c.translate(X(q.x), Y(q.y)); c.rotate(-Math.atan(SQ.SEE.up * V.props[0].x / V.half)); c.scale(f, 1);
    c.lineJoin = c.lineCap = 'round'; var l = Math.max(1.5, u * 0.035);
    c.beginPath(); c.moveTo(-u * 0.44, -u * 0.22);
    if (nap) c.bezierCurveTo(-u * 0.75, -u * 0.02, -u * 0.3, u * 0.02, u * 0.05, -u * 0.05);
    else c.bezierCurveTo(-u * 0.8, -u * 0.3, -u * 0.5, -u * 0.75, -u * (0.72 + s * 0.05), -u * 0.86);
    fat(u * 0.13 + l * 2, C.ink); fat(u * 0.13, '#f2a24a');
    c.strokeStyle = C.ink; c.lineWidth = l; c.fillStyle = '#dd8a35';
    if (!nap) for (i = 0; i < 4; i++) { ell(c, u * (-0.3 + i * 0.2 + (i % 2 ? s : -s) * 0.05), -u * 0.08, u * 0.08, u * 0.1); c.fill(); c.stroke(); }
    c.fillStyle = '#f2a24a'; ell(c, 0, -u * (nap ? 0.25 : 0.36), u * 0.52, u * (nap ? 0.26 : 0.3)); c.fill(); c.stroke();
    c.strokeStyle = '#b9632a'; c.lineWidth = l * 1.7;
    for (i = 0; i < 3; i++) { c.beginPath(); c.moveTo(u * (-0.26 + i * 0.16), -u * (nap ? 0.46 : 0.6)); c.lineTo(u * (-0.28 + i * 0.16), -u * (nap ? 0.3 : 0.42)); c.stroke(); }
    c.translate(u * hx, u * (hy + s * 0.015)); c.strokeStyle = C.ink; c.lineWidth = l; c.fillStyle = '#f2a24a';
    [-1, 1].forEach(function (i) { c.beginPath(); c.moveTo(i * u * 0.21, -u * 0.06); c.lineTo(i * u * 0.2, -u * 0.32); c.lineTo(i * u * 0.05, -u * 0.18); c.closePath(); c.fill(); c.stroke(); });
    ell(c, 0, 0, u * 0.25, u * 0.21); c.fill(); c.stroke();
    c.fillStyle = '#e9e6f2'; ell(c, u * 0.02, u * 0.08, u * 0.12, u * 0.08); c.fill();
    [-1, 1].forEach(function (i) {
      if (nap) { c.beginPath(); c.arc(i * u * 0.1, -u * 0.04, u * 0.05, 0.2, Math.PI - 0.2); c.stroke(); }
      else { c.fillStyle = C.ink; ell(c, i * u * 0.1 + u * 0.01, -u * 0.03, u * 0.03, u * 0.045); c.fill(); }
      c.beginPath(); c.moveTo(i * u * 0.13, u * 0.07); c.lineTo(i * u * 0.33, u * 0.04); c.moveTo(i * u * 0.13, u * 0.1); c.lineTo(i * u * 0.32, u * 0.13); c.stroke();
    });
    c.fillStyle = '#e58a9a'; ell(c, u * 0.02, u * 0.04, u * 0.035, u * 0.025); c.fill();
    c.restore();
    if (nap) {
      c.strokeStyle = C.ink; c.lineWidth = l;
      for (i = 0; i < 2; i++) {
        var k = V.photo ? 0.5 : ((t || 0) * 0.6 + i * 0.5) % 1, zx = X(q.x) + u * (0.5 + i * 0.16 + k * 0.12), zy = Y(q.y) - u * (0.55 + i * 0.2 + k * 0.25), r = u * (0.07 + i * 0.025);
        c.globalAlpha = Math.sin(k * Math.PI); c.beginPath(); c.moveTo(zx - r, zy - r); c.lineTo(zx + r, zy - r); c.lineTo(zx - r, zy + r); c.lineTo(zx + r, zy + r); c.stroke();
      }
      c.globalAlpha = 1;
    }
  }
  function stool(c, x, y, u) {
    var h = SQ.SEAT * u, i; c.lineCap = 'round'; for (i = -1; i < 2; i++) { c.beginPath(); c.moveTo(x + i * u * 0.18, y - h * 0.8); c.lineTo(x + i * u * 0.28, y + (i ? 0 : u * 0.07)); c.strokeStyle = C.ink; c.lineWidth = u * 0.13; c.stroke(); c.strokeStyle = '#b87a40'; c.lineWidth = u * 0.06; c.stroke(); }
    c.strokeStyle = C.ink; c.lineWidth = Math.max(1.5, u * 0.045); ell(c, x, y - h * 0.82, u * 0.38, u * 0.15); c.fillStyle = C.starD; c.fill(); c.stroke(); ell(c, x, y - h, u * 0.38, u * 0.15); c.fillStyle = C.star; c.fill(); c.stroke(); ell(c, x - u * 0.08, y - h - u * 0.03, u * 0.17, u * 0.045); c.fillStyle = '#ffe28f'; c.fill();
  }
  // Grandma in her chair. eye: how far open, 0 to 1. She breathes, and she hardly fits behind the table
  function granny(c, x, y, u, eye, t, still) {
    var b = still || eye > 0.5 ? 0.3 : Math.sin(t * 1.9), h = u * (1.12 + 0.025 * b), w = u * (0.98 - 0.012 * b), cy = y - h - u * 0.2, up = eye > 0.5, i, fy = cy - h * 0.3, nod = up ? 0 : u * 0.05 * b; c.save(); c.lineJoin = c.lineCap = 'round'; c.strokeStyle = C.ink; c.lineWidth = u * 0.05;
    rr(c, x - u * 1.32, y - u * 2.42, u * 2.64, u * 2.5, u * 0.55); c.fillStyle = '#7f5a9e'; c.fill(); c.stroke(); c.fillStyle = '#a27fc0'; for (i = 0; i < 6; i++) { ell(c, x + (i % 3 - 1) * u * 0.85, y - u * (2.1 - Math.floor(i / 3) * 0.7), u * 0.05, u * 0.05); c.fill(); }
    // hair behind, body, shawl
    c.fillStyle = '#e9e6f2'; ell(c, x, cy - h * 1.06 + nod, u * 0.34, u * 0.27); c.fill(); c.stroke(); c.save(); c.translate(x, cy); pillow(c, w, h, SQ.PEAR); var g = c.createRadialGradient(-w * 0.35, -h * 0.5, u * 0.1, 0, 0, w * 1.6); g.addColorStop(0, '#ffe6d2'); g.addColorStop(0.5, '#f3c3a0'); g.addColorStop(1, '#e2a680'); c.fillStyle = g; c.fill(); c.save(); c.clip(); c.fillStyle = '#5fa08c'; c.fillRect(-w * 1.2, h * 0.16, w * 2.4, h); c.strokeStyle = '#d9efe2'; c.lineWidth = u * 0.03; for (i = -5; i < 6; i++) { c.beginPath(); c.moveTo(i * w * 0.25, h * 0.16); c.lineTo(i * w * 0.25 + h * 0.4, h); c.moveTo(i * w * 0.25, h * 0.16); c.lineTo(i * w * 0.25 - h * 0.4, h); c.stroke(); } c.fillStyle = '#e9e6f2'; c.beginPath(); c.ellipse(0, -h * 0.98, w * 1.02, h * 0.42, 0, 0, TAU); c.fill(); c.strokeStyle = C.ink; c.lineWidth = u * 0.035; c.stroke(); c.restore(); pillow(c, w, h, SQ.PEAR); c.strokeStyle = C.ink; c.lineWidth = u * 0.05; c.stroke(); c.restore();
    // the face: glasses, and what is going on behind them
    c.translate(x, fy + nod); for (i = -1; i < 2; i += 2) {
      var ex = i * u * 0.33, one = i < 0 ? eye : up ? eye : eye * 0.25; ell(c, ex, 0, u * 0.25, u * 0.25); c.fillStyle = '#fff'; c.fill(); if (one > 0.02) { c.save(); ell(c, ex, 0, u * 0.25, u * 0.25); c.clip(); c.fillStyle = C.ink; ell(c, ex, u * 0.04, u * (up ? 0.085 : 0.11), u * (up ? 0.085 : 0.11)); c.fill(); c.fillStyle = '#f0bb96'; c.fillRect(ex - u * 0.3, -u * 0.3, u * 0.6, u * 0.55 * (1 - one)); c.restore(); } else { c.save(); ell(c, ex, 0, u * 0.25, u * 0.25); c.clip(); c.fillStyle = '#f0bb96'; c.fillRect(ex - u * 0.3, -u * 0.3, u * 0.6, u * 0.6); c.restore(); c.beginPath(); c.arc(ex, -u * 0.04, u * 0.13, 0.25, Math.PI - 0.25); c.stroke(); }
      c.lineWidth = u * 0.055; ell(c, ex, 0, u * 0.25, u * 0.25); c.strokeStyle = '#8e2f35'; c.stroke(); c.strokeStyle = C.ink; c.lineWidth = u * 0.07; c.beginPath(); if (up) { c.moveTo(ex + i * u * 0.24, -u * 0.4); c.lineTo(ex - i * u * 0.2, -u * 0.27); } else { c.moveTo(ex + i * u * 0.2, -u * 0.31); c.quadraticCurveTo(ex, -u * 0.4, ex - i * u * 0.18, -u * 0.33); } c.strokeStyle = '#b9b3cc'; c.stroke(); c.strokeStyle = C.ink; c.lineWidth = u * 0.045; }
    c.strokeStyle = '#8e2f35'; c.lineWidth = u * 0.055; c.beginPath(); c.moveTo(-u * 0.08, 0); c.lineTo(u * 0.08, 0); c.stroke(); c.strokeStyle = C.ink; c.lineWidth = u * 0.045; c.fillStyle = '#7c1f2e'; if (up) { ell(c, 0, u * 0.42, u * 0.17, u * 0.12); c.fill(); c.stroke(); } else { ell(c, u * 0.02, u * 0.42, u * (0.075 + 0.03 * b), u * (0.06 + 0.03 * b)); c.fill(); c.stroke(); }
    if (!up && !still && eye < 0.02) { c.fillStyle = C.paper; c.strokeStyle = C.ink; c.textAlign = 'center'; for (i = 0; i < 3; i++) { var k = (t * 0.45 + i / 3) % 1; c.globalAlpha = Math.min(1, (1 - k) * 2.5, k * 6); c.font = '400 ' + Math.round(u * (0.2 + 0.24 * k)) + 'px "Titan One",sans-serif'; c.lineWidth = u * 0.07; c.strokeText('Z', u * (0.55 + 0.55 * k + 0.08 * Math.sin(k * 9)), -u * (0.35 + 1.05 * k)); c.fillText('Z', u * (0.55 + 0.55 * k + 0.08 * Math.sin(k * 9)), -u * (0.35 + 1.05 * k)); } }
    c.restore();
  }
  // what everybody is up to in the rounds that keep three bits for each of them, for the drawing only. Works on a live round and on a photo
  function poses(V) {
    var k = V.kind, ps = V.ps; function bit(i) { return V.bits > 0 ? V.bits >> 3 * i & 7 : 0; } ps.forEach(function (p) { p.tray = p.sat = p.under = p.tops = p.pie = p.last = false; p.team = p.mate = -1; p.cream = p.hats = 0; }); if (!SQ.BITS[k]) return;
    ps.forEach(function (p, i) { var v = bit(i); if (k === 'hats') { p.hats = p.off ? 0 : v; return; } if (k === 'wedding') { p.team = V.bits > 0 ? v & 1 : -1; return; }
      if (k === 'ball') { p.team = V.bits > 0 ? v & 1 : -1; return; } if (k === 'scarf') { p.mate = v; return; } if (k === 'pie' && !p.off) { p.cream = v >> 1; p.pie = !!(v & 1) && !(p.down > 0); return; } if (p.off || p.down > 0) return; if (k === 'cake') p.tray = !!(v & 1); else if (k === 'stools') p.sat = !!v && !p.air; else if (v && !p.air) { p.tops = true; ps.forEach(function (q, j) { if (j !== i && bit(j) === v - 1 && !q.air && !q.off && Math.hypot(q.x - p.x, q.z - p.z) < 0.7 && Math.abs(p.y - q.y - SQ.HEAD) < 0.5) q.under = true; }); } });
  }

  // the phone on its stick
  function handset(c, x, y, u, a) { c.save(); c.translate(x, y); c.rotate(a); rr(c, -u * 0.13, -u * 0.22, u * 0.26, u * 0.44, u * 0.05); c.fillStyle = C.ink; c.fill(); rr(c, -u * 0.1, -u * 0.18, u * 0.2, u * 0.34, u * 0.02); c.fillStyle = '#9aecf2'; c.fill(); c.fillStyle = C.white; ell(c, u * 0.05, -u * 0.12, u * 0.03, u * 0.03); c.fill(); c.restore(); }
  function stick(c, x, y, u) { c.lineCap = 'round'; c.strokeStyle = C.ink; c.lineWidth = u * 0.1; c.beginPath(); c.moveTo(x, y); c.lineTo(x + u * 0.2, y - u * 0.82); c.stroke(); c.strokeStyle = C.paper; c.lineWidth = u * 0.045; c.stroke(); handset(c, x + u * 0.22, y - u * 0.98, u * 1.15, 0.16); }
  /* Bad Photographer: whoever has the camera, seen from behind in front of the stage. x, y is the ground between their feet, lean how far the camera is
     being swung. The little screen on the back shows what is in the picture right now. */
  function snapper(c, V, i, x, y, U, lean, t) {
    var L = look(V, i), q = SQ.outline({ x: 0, y: 0, z: 0, vx: 0, flat: 0, down: 0, side: 1 }), w = q.w * U, h = q.h * U, u = U, line = Math.max(1.6, u * 0.045), f = V.S.frame, s, n, bw = u * 0.44, bh = u * 0.3, by = -h - u * 0.5, bx = lean * u * 0.5, dark = V.tw === 'dark' && V.S.ph === 'go';
    c.save(); c.lineJoin = c.lineCap = 'round'; c.fillStyle = C.shade; ell(c, x, y, w * 1.25, u * 0.13); c.fill(); c.translate(x, y - h - u * 0.12); c.fillStyle = L.d;
    for (s = -1; s < 2; s += 2) { ell(c, s * w * 0.48, h + u * 0.05, u * 0.15, u * 0.09); c.fill(); }
    c.rotate(lean * 0.16); c.strokeStyle = L.d; c.lineWidth = line;
    pillow(c, w, h, SQ.PEAR); c.fillStyle = L.c; c.fill(); c.save(); c.clip(); shirt(c, L, w, h, u); c.fillStyle = 'rgba(43,33,64,.14)'; c.beginPath(); c.rect(-w * 1.3, -h, w * 2.6, h * 2.2); c.ellipse(-w * 0.2, -h * 0.08, w * 1.06, h * 1.05, 0.1, 0, TAU, true); c.fill(); c.restore(); pillow(c, w, h, SQ.PEAR); c.stroke(); hat(c, L, w, h, u, t, { lift: 0, lean: -lean * 0.3, tall: 1 });
    c.save(); c.translate(bx, by); c.rotate(lean * 0.22);
    rr(c, -bw * 0.34, -bh - u * 0.15, bw * 0.68, u * 0.2, u * 0.04); c.fillStyle = C.paper; c.fill(); c.strokeStyle = C.ink; c.lineWidth = line * 0.8; c.stroke();
    rr(c, -bw, -bh, bw * 2, bh * 2, u * 0.09); c.fillStyle = '#4a3f66'; c.fill(); c.lineWidth = line; c.stroke(); c.fillStyle = '#ff6b57'; ell(c, bw * 0.84, -bh * 0.62, u * 0.04, u * 0.04); c.fill();
    var sh = bh * 1.62, sw = Math.min(bw * 1.45, sh * f.w / f.h); rr(c, -sw / 2 - bw * 0.06, -sh / 2, sw, sh, u * 0.03); c.fillStyle = dark ? '#123a2a' : '#c9f1f4'; c.fill(); c.save(); c.clip(); c.translate(-bw * 0.06, 0);
    V.S.ps.forEach(function (p, k) { if (p.off || SQ.behind(V.S, k)) return; var o = SQ.outline(p); ell(c, (o.x - f.x) / f.w * sw, (f.y - o.y) / f.h * sh, o.w / f.w * sw, o.h / f.h * sh); c.fillStyle = dark ? '#5fe08a' : look(V, k).c; c.fill(); }); c.restore();
    c.restore();
    // both arms up, holding it over their head
    for (s = -1; s < 2; s += 2) { var hx = bx + s * bw * 1.02, hy = by + bh * 0.55; for (n = 0; n < 2; n++) { c.beginPath(); c.moveTo(s * w * 0.82, -h * 0.1); c.quadraticCurveTo(s * (w + u * 0.24), -h * 0.62, hx, hy); c.strokeStyle = n ? L.c : L.d; c.lineWidth = n ? u * 0.165 - line * 0.9 : u * 0.165 + line; c.stroke(); } }
    c.restore();
  }

  // ------------------------------------------------------------------ the room: painted once per size, wider than the screen. Every kind of round has its own cloth
  var SETS = {
    ball: { a: '#bfe3ee', b: '#e6eedd', c: '#f1dcae', paint: 'huts', sky: ['#9fd3ea', '#f3ecd2'], how: 'once', f: ['#cda267', '#e2bd82', '#f1d5a2'], l: 'rgba(150,105,50,.1)' },
    cake: { a: '#ffe0c9', b: '#eeb29c', c: '#c07f78', paint: 'parlour', sky: ['#eda98f', '#ffdcc4'], how: 'mirror', hi: '#b8705f' }, stools: { a: '#d79fc4', b: '#9a5688', c: '#5c2c58', paint: 'drapes', sky: ['#5c2c58', '#b06a9c'], how: 'mirror', hi: '#3f1d3d' }, pile: { a: '#d8f1fb', b: '#8ccbea', c: '#5b9fce', paint: 'sky', tall: 5.7, wall: 'gym', top: '#f3e6c6' }, pie: { a: '#f0938c', b: '#c2505a', c: '#7a2a3a', paint: 'bakery', sky: ['#a83e4c', '#e07a78'], how: 'mirror', hi: '#6e2431' },
    scarf: { a: '#d6ece2', b: '#93c4b8', c: '#2f6468', paint: 'cloak', sky: ['#6db0ac', '#d2ebdf'], how: 'mirror', hi: '#3d7c7f', f: ['#c08a5c', '#d6a676', '#e6c094'], l: 'rgba(110,60,24,.18)' },
    ducks: { a: '#cfeaf0', b: '#9fd0c4', c: '#5f9a58', paint: 'pond', sky: ['#9ed4e8', '#e4f4ea'], how: 'once', f: ['#6fae5c', '#8cc46d', '#a9d784'], l: 'rgba(40,90,40,.13)' },
    seesaw: { a: '#e3f5fc', b: '#c3e6f7', c: '#8fc6e8', tall: 4.4, paint: 'park', sky: ['#86c2e6', '#e3f5fc'], how: 'mirror', f: ['#8fc47a', '#a3d08a', '#8abf70'], l: 'rgba(40,80,20,.14)' },
    sneeze: { a: '#f7e7bd', b: '#dfeab2', c: '#7a8f4e', paint: 'flowershow', sky: ['#f2dfae', '#eef0c4'], how: 'mirror', f: ['#a9c97a', '#b7d489', '#9dbf6e'], l: 'rgba(50,75,20,.16)' },
    pano: { a: '#ffd9b8', b: '#fff0d6', c: '#7b8fb0', paint: 'view', sky: ['#8fb0d8', '#ffe6c8'], how: 'tile', f: ['#e3c79a', '#ecd4ac', '#d9ba8a'], l: 'rgba(110,70,20,.14)' },
    wedding: { a: '#a9dcf0', b: '#e6f5ec', c: '#6f9c78', paint: 'church', sky: ['#8fcfec', '#eef8ee'], how: 'wide', f: ['#9fd08a', '#abd996', '#94c67e'], l: 'rgba(30,80,30,.14)' },
    fans: { a: '#8a83b8', b: '#b79cc0', c: '#5a5480', paint: 'stagedoor', sky: ['#5a5488', '#a78fb8'], how: 'once', hi: '#34304f', f: ['#a7a2bd', '#b5b0c9', '#9a95b2'], l: 'rgba(40,25,80,.16)' },
    class: { wall: 'hall', top: '#efe1c4', a: C.slateL, b: C.slate, c: C.slateD }, hide: { wall: 'maze', top: '#8fcbe4', bare: true, f: ['#6fa85a', '#86bd6b', '#9ccf7e'], l: 'rgba(30,80,30,.14)', a: '#8fc3a4', b: '#4c8a72', c: '#2b5a50' }, orders: { a: '#b79fd6', b: '#7a62a8', c: '#4a3a74' }, camera: { wall: 'prints', top: '#6d2a42', bare: true, f: ['#7d4a4a', '#a0665c', '#bb8172'], l: 'rgba(60,15,30,.2)', a: '#f2b3bb', b: '#cc6f88', c: '#7b3a58' },
    selfie: { a: '#ffe2ab', b: '#ffb98a', c: '#e98a86', paint: 'sea', sky: ['#ee8f8c', '#ffe2ab'], how: 'mirror' }, ice: { a: '#dff3fb', b: '#a9d3ea', c: '#7aa9cf', paint: 'snow', sky: ['#7fb2d8', '#e6f6fc'], how: 'mirror', f: ['#8fbcd8', '#c4e3f1', '#eaf8fd'], l: 'rgba(80,130,170,.22)' }, moon: { a: '#3a3f78', b: '#262a5a', c: '#181a3d', paint: 'space', sky: ['#14163a', '#3a3f78'], how: 'once', hi: '#14163a', f: ['#8d8aa0', '#b9b6c8', '#d8d5e2'], l: 'rgba(60,55,90,.12)' },
    hats: { a: '#cfe8dc', b: '#93c7b4', c: '#4f8a7c', paint: 'milliner', sky: ['#7fb8a8', '#dcefe2'], how: 'mirror', tall: 4.4, hi: '#3f6f64', f: ['#a86f4a', '#c08a60', '#d6a474'], l: 'rgba(80,40,20,.2)' },
    mirror: { a: '#c9c4f0', b: '#9d93d6', c: '#655a9e', paint: 'funhouse', sky: ['#7d74b8', '#d9d3f4'], how: 'mirror', hi: '#4a4178', f: ['#a98bbd', '#bda2cc', '#d3bedd'], l: 'rgba(60,30,100,.16)' },
    who: { a: '#d8eec6', b: '#b4d99b', c: '#6f9a58', paint: 'garden', sky: ['#a8d8ee', '#eef7d8'], how: 'mirror', hi: '#557a42', f: ['#86b866', '#9bc97a', '#b3da94'], l: 'rgba(40,90,30,.14)' },
    sea: { a: '#d9a066', b: '#c08349', c: '#9c6436', paint: 'cabin', f: ['#8a5a33', '#b98350', '#d3a06b'], l: 'rgba(80,44,20,.28)' },
    deck: { ship: 1, bare: 1, deck: 1, hi: '#8fd6f2', f: ['#a8743f', '#d3a266', '#ecc994'], l: 'rgba(96,56,24,.3)' },
    hold: { ship: 1, bare: 1, hold: 1, hi: '#6f4a2e', f: ['#6d4527', '#8d5f3a', '#a87850'], l: 'rgba(50,26,12,.34)' }
  };
  // At Sea is one twist but three parts of the ship, so two rounds at sea don't look alike
  var SHIP = { ball: 'deck', selfie: 'deck', scarf: 'deck', stools: 'hold', cake: 'hold' };
  function place(p) { var k = SQ.place(p); return k === 'sea' ? SHIP[p.kind] || k : k; }
  function paint(g, k, x, y, w, h, U, rnd) {
    var i, j, a, b; if (k === 'sea') { g.fillStyle = '#fff3c9'; ell(g, x + w * 0.24, y + h * 0.36, U * 0.62, U * 0.62); g.fill(); g.fillStyle = '#4aa6b5'; g.fillRect(x - w, y + h * 0.66, w * 2, h); g.fillStyle = 'rgba(255,255,255,.35)'; for (i = 0; i < 26; i++) { a = x + (rnd() * 2 - 1) * w; g.fillRect(a, y + h * (0.69 + rnd() * 0.3), U * (0.2 + rnd() * 0.4), U * 0.035); } g.strokeStyle = g.fillStyle = '#5a4467'; g.lineWidth = U * 0.14; g.lineCap = 'round'; for (i = -1; i < 2; i += 2) { a = x + i * w * 0.84; b = y + h * 0.3; g.beginPath(); g.moveTo(a, y + h); g.quadraticCurveTo(a + i * U * 0.1, y + h * 0.6, a - i * U * 0.3, b); g.stroke(); for (j = 0; j < 6; j++) { g.save(); g.translate(a - i * U * 0.3, b); g.rotate(j * 1.05 + 0.2); ell(g, U * 0.42, 0, U * 0.44, U * 0.1, 0.25); g.fill(); g.restore(); } } }
    else if (k === 'funhouse') {
      // a hall of mirrors: striped wallpaper, a row of wavy mirrors in gold frames and a string of bulbs
      for (i = -12; i < 12; i++) if (i & 1) { g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(x + i * U * 0.42, y + h - U * 5, U * 0.42, U * 5); }
      for (i = -3; i <= 3; i++) {
        a = x + i * U * 1.45; b = y + h - U * 1.55; g.fillStyle = '#e3b341'; ell(g, a, b, U * 0.48, U * (i & 1 ? 1.02 : 1.2)); g.fill(); g.fillStyle = '#bfe4ee'; ell(g, a, b, U * 0.38, U * (i & 1 ? 0.9 : 1.08)); g.fill();
        g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = U * 0.06; g.lineCap = 'round'; g.beginPath(); g.moveTo(a - U * 0.2, b - U * 0.55); g.quadraticCurveTo(a - U * 0.02, b - U * 0.2, a - U * 0.2, b + U * 0.2); g.stroke();
      }
      for (i = -14; i <= 14; i++) { a = x + i * U * 0.36; b = y + h - U * 3.15 + (i & 1) * U * 0.1; g.fillStyle = ['#ffd23f', '#ff6f91', '#7ce0c3'][(i + 30) % 3]; ell(g, a, b, U * 0.075, U * 0.09); g.fill(); }
    }
    else if (k === 'garden') {
      // a garden party: bunting, a clipped hedge and a long table with the good cloth on
      g.fillStyle = 'rgba(255,255,255,.85)'; [[-0.55, 0.16, 1], [0.34, 0.1, 1.2], [0.8, 0.28, 0.8]].forEach(function (q) { a = x + q[0] * w; b = y + q[1] * h; [[-0.45, 0.06, 0.4], [0, -0.06, 0.52], [0.48, 0.05, 0.38]].forEach(function (e) { ell(g, a + e[0] * U * q[2], b + e[1] * U, e[2] * U * q[2], U * 0.24 * q[2]); g.fill(); }); });
      for (i = -14; i <= 14; i++) { a = x + i * U * 0.55; g.fillStyle = (i & 1) ? '#5d9450' : '#67a058'; ell(g, a, y + h - U * (1.55 + rnd() * 0.16), U * 0.46, U * 0.46); g.fill(); }
      g.fillStyle = '#5d9450'; g.fillRect(x - w, y + h - U * 1.55, w * 2, U * 1.7); for (i = 0; i < 90; i++) { a = x + (rnd() - 0.5) * U * 14; b = y + h - U * rnd() * 1.8; g.fillStyle = i % 9 ? 'rgba(140,195,100,.5)' : ['#ffb3c8', '#fff3c9'][i & 1]; ell(g, a, b, U * 0.055, U * 0.038, rnd() * 3); g.fill(); }
      b = y + h - U * 0.82; g.fillStyle = '#fbf6e8'; g.fillRect(x - w, b, w * 2, U * 0.9); g.fillStyle = 'rgba(226,85,105,.32)'; for (i = -22; i < 22; i += 2) g.fillRect(x + i * U * 0.24, b, U * 0.24, U * 0.9); g.fillRect(x - w, b + U * 0.24, w * 2, U * 0.24);
      for (i = -4; i <= 4; i++) { a = x + i * U * 1.15; g.fillStyle = i & 1 ? '#f4a6b8' : '#f6d56a'; rr(g, a - U * 0.2, b - U * 0.26, U * 0.4, U * 0.26, U * 0.06); g.fill(); g.fillStyle = '#fff'; ell(g, a, b - U * 0.26, U * 0.2, U * 0.075); g.fill(); g.fillStyle = '#d9486e'; ell(g, a, b - U * 0.34, U * 0.05, U * 0.05); g.fill(); }
      g.strokeStyle = 'rgba(90,70,50,.7)'; g.lineWidth = U * 0.03; b = y + h - U * 3.2; for (i = -5; i < 5; i++) { a = x + i * U * 1.3; g.beginPath(); g.moveTo(a, b); g.quadraticCurveTo(a + U * 0.65, b + U * 0.4, a + U * 1.3, b); g.stroke(); for (j = 1; j < 5; j++) { var v = j / 5; facet(g, ['#ff8fae', '#fff6ea', '#8fb4f2', '#ffd76a'][(i + 12 + j) % 4], [a + v * U * 1.3 - U * 0.11, b + 1.6 * v * (1 - v) * U * 0.5, a + v * U * 1.3 + U * 0.11, b + 1.6 * v * (1 - v) * U * 0.5, a + v * U * 1.3, b + 1.6 * v * (1 - v) * U * 0.5 + U * 0.25]); } }
    }
    else if (k === 'flowershow') {
      // a flower show in a big tent: striped canvas, a table of prize blooms, two giants by the poles, and far too much pollen
      for (i = -7; i < 7; i++) if (i & 1) { g.fillStyle = 'rgba(240,140,130,.3)'; g.beginPath(); g.moveTo(x + i * U * 0.16, y + h - U * 4.6); g.lineTo(x + (i + 1) * U * 0.16, y + h - U * 4.6); g.lineTo(x + (i + 1) * U * 0.8, y + h - U * 2.2); g.quadraticCurveTo(x + (i + 0.5) * U * 0.8, y + h - U * 1.98, x + i * U * 0.8, y + h - U * 2.2); g.fill(); g.fillStyle = 'rgba(240,140,130,.13)'; g.fillRect(x + i * U * 0.8, y + h - U * 2.1, U * 0.8, U * 2.2); }
      g.fillStyle = '#f6efe0'; g.fillRect(x - w, y + h - U * 0.62, w * 2, U * 0.7); g.fillStyle = 'rgba(120,100,60,.16)'; for (i = -9; i < 10; i++) { g.beginPath(); g.moveTo(x + i * U * 0.6, y + h - U * 0.62); g.lineTo(x + i * U * 0.6 + U * 0.09, y + h); g.lineTo(x + i * U * 0.6 - U * 0.09, y + h); g.fill(); }
      var bloom = function (bx, by, r, col, n, tall) { var q, z; g.strokeStyle = '#5f8a45'; g.lineWidth = r * 0.2; g.lineCap = 'round'; g.beginPath(); g.moveTo(bx, by + tall); g.quadraticCurveTo(bx + r * 0.25, by + tall * 0.5, bx, by); g.stroke(); g.fillStyle = '#6f9d50'; ell(g, bx + r * 0.42, by + tall * 0.62, r * 0.42, r * 0.17, -0.5); g.fill(); for (q = 0; q < n; q++) { z = q * TAU / n; g.fillStyle = col; ell(g, bx + Math.cos(z) * r * 0.66, by + Math.sin(z) * r * 0.66, r * 0.42, r * 0.24, z); g.fill(); } g.fillStyle = '#a4683c'; ell(g, bx, by, r * 0.4, r * 0.4); g.fill(); g.fillStyle = 'rgba(255,230,150,.5)'; ell(g, bx - r * 0.1, by - r * 0.1, r * 0.2, r * 0.18); g.fill(); };
      for (i = -5; i < 6; i++) { a = x + (i + (rnd() - 0.5) * 0.2) * U * 0.78; b = U * (0.3 + rnd() * 0.28); bloom(a, y + h - U * 0.92 - b, U * (0.2 + rnd() * 0.07), ['#f2a0b5', '#f6d56a', '#c9a3e0', '#fff6ea', '#f0936f'][(i + 5) % 5], 9, b); g.fillStyle = '#c8794f'; g.beginPath(); g.moveTo(a - U * 0.16, y + h - U * 0.94); g.lineTo(a + U * 0.16, y + h - U * 0.94); g.lineTo(a + U * 0.12, y + h - U * 0.62); g.lineTo(a - U * 0.12, y + h - U * 0.62); g.fill(); }
      [-1, 1].forEach(function (q) { a = x + q * U * 2.25; bloom(a, y + h - U * 2.05, U * 0.56, '#f5c648', 15, U * 2.1); g.fillStyle = '#d8556a'; star(g, a + q * U * 0.05, y + h - U * 1.05, U * 0.2, 0); g.fill(); g.fillStyle = '#fff3d6'; ell(g, a + q * U * 0.05, y + h - U * 1.05, U * 0.1, U * 0.1); g.fill(); });
      for (i = 0; i < 70; i++) { g.fillStyle = i % 3 ? 'rgba(255,214,90,.55)' : 'rgba(255,250,215,.8)'; a = U * (0.018 + rnd() * 0.03); ell(g, x + (rnd() - 0.5) * U * 9, y + h - rnd() * U * 3.6, a, a); g.fill(); }
    }
    else if (k === 'park') { /* mostly sky: that is where the camera looks */
      g.fillStyle = 'rgba(255,255,255,.9)';
      [[-0.7, 0.2, 1], [0.12, 0.1, 1.25], [0.74, 0.34, 0.9], [-0.2, 0.48, 0.75]].forEach(function (q) {
        a = x + q[0] * w; b = y + q[1] * h; j = U * 0.42 * q[2];
        [[-1, 0, 0.7], [0, -0.3, 1], [1, 0, 0.75], [0, 0.2, 1.1]].forEach(function (r) { ell(g, a + r[0] * j, b + r[1] * j, j * r[2], j * r[2] * 0.62); g.fill(); });
      });
      g.fillStyle = '#a9d793'; ell(g, x - w * 0.55, y + h, w * 0.75, h * 0.2); g.fill();
      g.fillStyle = '#93c97e'; ell(g, x + w * 0.55, y + h, w * 0.85, h * 0.27); g.fill();
      [[-0.78, 0.17, 1], [-0.42, 0.19, 0.7], [0.5, 0.26, 0.85], [0.85, 0.22, 1.1]].forEach(function (q) {
        a = x + q[0] * w; b = y + h - q[1] * h * 0.8; j = U * 0.34 * q[2];
        g.fillStyle = '#a07c58'; g.fillRect(a - j * 0.14, b - j * 0.9, j * 0.28, j * 1.1);
        g.fillStyle = '#6fae63'; ell(g, a, b - j * 1.5, j * 0.85, j); g.fill();
        g.fillStyle = '#82bd72'; ell(g, a - j * 0.22, b - j * 1.75, j * 0.5, j * 0.55); g.fill();
      });
    }
    else if (k === 'stagedoor') {
      // the back of a theatre at dusk: bricks, the artists' door with its lamp, posters either side, a string of bulbs
      for (j = 0; j * U * 0.27 < h; j++) for (i = -Math.ceil(w / U / 0.62); i * U * 0.62 < w; i++) { a = x + (i + (j % 2) * 0.5) * U * 0.62; b = y + h - (j + 1) * U * 0.27; g.fillStyle = ['rgba(70,45,100,.12)', 'rgba(255,235,245,.09)', 'rgba(70,45,100,.05)'][Math.floor(rnd() * 3)]; g.fillRect(a + U * 0.02, b + U * 0.02, U * 0.58, U * 0.23); }
      var lit = g.createRadialGradient(x, y + h - U * 2.75, U * 0.1, x, y + h - U * 2.4, U * 2.3); lit.addColorStop(0, 'rgba(255,232,160,.75)'); lit.addColorStop(1, 'rgba(255,232,160,0)'); g.fillStyle = lit; g.fillRect(x - w, y, w * 2, h);
      rr(g, x - U * 0.78, y + h - U * 2.42, U * 1.56, U * 2.5, U * 0.08); g.fillStyle = '#6b4a63'; g.fill(); rr(g, x - U * 0.64, y + h - U * 2.28, U * 1.28, U * 2.4, U * 0.06); g.fillStyle = '#c25b62'; g.fill();
      g.fillStyle = '#a94a55'; rr(g, x - U * 0.48, y + h - U * 0.98, U * 0.96, U * 0.72, U * 0.05); g.fill(); g.fillStyle = '#f7d777'; star(g, x, y + h - U * 1.62, U * 0.36, 0); g.fill(); ell(g, x + U * 0.5, y + h - U * 1.12, U * 0.06, U * 0.06); g.fill();
      g.fillStyle = '#4d4470'; rr(g, x - U * 0.3, y + h - U * 2.86, U * 0.6, U * 0.17, U * 0.08); g.fill(); g.fillStyle = '#ffeeb0'; ell(g, x, y + h - U * 2.66, U * 0.17, U * 0.1); g.fill();
      [[-1.75, '#e8b04a', '#7a4b8f'], [1.75, '#6fb0b8', '#d8607a'], [-3.1, '#d98aa2', '#f3e3b0'], [3.1, '#b8c46e', '#5b5a92']].forEach(function (q, n) { a = x + q[0] * U; b = y + h - U * 1.25; g.save(); g.translate(a, b); g.rotate((rnd() - 0.5) * 0.09); g.fillStyle = '#f4ecdc'; g.fillRect(-U * 0.5, -U * 0.72, U, U * 1.36); g.fillStyle = q[1]; g.fillRect(-U * 0.44, -U * 0.66, U * 0.88, U * 0.94); g.fillStyle = q[2]; if (n % 2) { star(g, 0, -U * 0.2, U * 0.33, 0.2); g.fill(); } else { ell(g, 0, -U * 0.1, U * 0.27, U * 0.34); g.fill(); ell(g, 0, -U * 0.46, U * 0.16, U * 0.1); g.fill(); } g.fillStyle = 'rgba(60,40,90,.55)'; g.fillRect(-U * 0.36, U * 0.36, U * 0.72, U * 0.08); g.fillRect(-U * 0.26, U * 0.49, U * 0.52, U * 0.06); g.restore(); });
      g.strokeStyle = 'rgba(50,35,80,.6)'; g.lineWidth = U * 0.03; b = y + h - U * 3.25; for (i = -4; i < 4; i++) { a = x + i * U * 1.3; g.beginPath(); g.moveTo(a, b); g.quadraticCurveTo(a + U * 0.65, b + U * 0.42, a + U * 1.3, b); g.stroke(); for (j = 1; j < 5; j++) { var u = j / 5; g.fillStyle = ['#ffe9a0', '#ffc4a8', '#fff6d8'][(i + 8 + j) % 3]; ell(g, a + u * U * 1.3, b + 2 * u * (1 - u) * U * 0.42 + U * 0.07, U * 0.055, U * 0.075); g.fill(); } }
    }
    else if (k === 'view') {
      // a lookout: two rows of peaks with snow on, a lake, and pines along the near shore
      b = y + h;
      [[-0.4, 0.46, 0.34], [0.17, 0.42, 0.32], [-0.14, 0.62, 0.4], [0.4, 0.56, 0.36]].forEach(function (m) {
        var mx = x + m[0] * w, t = b - m[1] * h, mw = m[2] * w, d = b - t;
        facet(g, '#b9c3de', [mx - mw, b, mx, t, mx + mw, b]); facet(g, '#a4b0d2', [mx + mw * 0.12, b, mx, t, mx + mw, b]);
        facet(g, '#fffaf0', [mx - mw * 0.26, t + d * 0.26, mx, t, mx + mw * 0.26, t + d * 0.26, mx + mw * 0.12, t + d * 0.2, mx + mw * 0.02, t + d * 0.3, mx - mw * 0.1, t + d * 0.2]);
      });
      g.fillStyle = '#8fb0b4'; ell(g, x - w * 0.36, b - h * 0.08, w * 0.3, h * 0.17); g.fill(); g.fillStyle = '#7fa3a4'; ell(g, x + w * 0.3, b - h * 0.08, w * 0.36, h * 0.2); g.fill();
      g.fillStyle = '#9adbe0'; g.fillRect(x - w / 2, b - h * 0.14, w, h * 0.14); g.fillStyle = 'rgba(255,255,255,.55)';
      for (i = 0; i < 9; i++) g.fillRect(x - w * 0.48 + i * w * 0.11, b - h * (0.115 - (i * 5 % 4) * 0.022), w * 0.05, Math.max(1, U * 0.02));
      for (i = -4; i <= 4; i++) { if (!i) continue; a = x + i * w * 0.118; j = U * (0.5 + (i * i * 7 % 5) * 0.08); facet(g, '#5d8a72', [a - j * 0.3, b, a, b - j, a + j * 0.3, b]); facet(g, '#4d7863', [a, b, a, b - j, a + j * 0.3, b]); }
    }
    else if (k === 'church') {
      g.fillStyle = '#bfe2bf'; ell(g, x - w * 0.34, y + h * 1.04, w * 0.42, h * 0.34); g.fill(); g.fillStyle = '#add6ae'; ell(g, x + w * 0.36, y + h * 1.06, w * 0.46, h * 0.42); g.fill();
      a = x - w * 0.31; b = y + h;
      g.fillStyle = '#fbf6e8'; g.fillRect(a - U * 0.2, b - U * 1.1, U * 1.5, U * 1.1); g.fillStyle = '#f1e9d6'; g.fillRect(a - U * 0.75, b - U * 1.7, U * 0.62, U * 1.7);
      facet(g, '#d98a72', [a - U * 0.14, b - U * 1.08, a + U * 0.06, b - U * 1.6, a + U * 1.2, b - U * 1.6, a + U * 1.42, b - U * 1.08]); facet(g, '#c9775f', [a - U * 0.84, b - U * 1.68, a - U * 0.44, b - U * 2.5, a - U * 0.04, b - U * 1.68]);
      g.fillStyle = '#9cc3d6'; for (i = 0; i < 3; i++) { rr(g, a + U * (0.05 + i * 0.42), b - U * 0.82, U * 0.22, U * 0.46, U * 0.11); g.fill(); } g.fillStyle = '#a9714a'; rr(g, a - U * 0.6, b - U * 0.66, U * 0.32, U * 0.8, U * 0.16); g.fill();
      g.strokeStyle = '#fff'; g.lineWidth = U * 0.03; for (j = 0; j < 2; j++) { g.beginPath(); g.moveTo(x + (j - 1) * w * 0.5, y + h * 0.12); g.quadraticCurveTo(x + (j - 0.5) * w * 0.5, y + h * 0.34, x + j * w * 0.5, y + h * 0.12); g.stroke(); }
      for (i = 0; i < 28; i++) { a = (i % 14 + 0.5) / 14; j = x + (i < 14 ? a - 1 : a) * w * 0.5; b = y + h * (0.12 + 0.44 * a * (1 - a)); facet(g, ['#ff8fae', '#fff', '#8fb4f2', '#ffd76a'][i % 4], [j - U * 0.09, b, j + U * 0.09, b, j, b + U * 0.2]); }
      b = y + h; g.strokeStyle = '#fff'; g.lineWidth = U * 0.1; g.beginPath(); g.moveTo(x - U * 1.2, b); g.lineTo(x - U * 1.2, b - U * 1.35); g.arc(x, b - U * 1.35, U * 1.2, Math.PI, TAU); g.lineTo(x + U * 1.2, b); g.stroke();
      for (i = 0; i <= 44; i++) { a = i / 44; j = a < 0.2 ? [-1.2, -a / 0.2 * 1.35] : a > 0.8 ? [1.2, -(1 - a) / 0.2 * 1.35] : [-Math.cos((a - 0.2) / 0.6 * Math.PI) * 1.2, -1.35 - Math.sin((a - 0.2) / 0.6 * Math.PI) * 1.2]; g.fillStyle = i % 3 ? ['#6fae6c', '#82bd78'][i % 2] : ['#ff8fae', '#fff', '#ffd76a'][(i / 3) % 3]; ell(g, x + (j[0] + (rnd() - 0.5) * 0.14) * U, b + (j[1] + (rnd() - 0.5) * 0.1) * U, U * (0.09 + rnd() * 0.05), U * (0.09 + rnd() * 0.05)); g.fill(); }
    }
    else if (k === 'pond') {
      // the park pond: far trees, a strip of water with lily pads, reeds along the near bank
      g.fillStyle = 'rgba(255,255,255,.7)'; [[-0.5, 0.2, 1], [0.5, 0.14, 1.2]].forEach(function (q) { a = x + q[0] * w; b = y + q[1] * h; [[-0.45, 0.06, 0.4], [0, -0.06, 0.52], [0.48, 0.05, 0.38]].forEach(function (z) { ell(g, a + z[0] * U * q[2], b + z[1] * U, U * z[2] * q[2], U * z[2] * 0.62 * q[2]); g.fill(); }); });
      for (i = -9; i < 10; i++) { a = x + i * U * 0.98 + (rnd() - 0.5) * U * 0.4; b = U * (0.62 + rnd() * 0.36); g.fillStyle = ['#6aa57a', '#5b9670', '#7cb383'][(i + 9) % 3]; ell(g, a, y + h - U * 1.45 - b * 0.5, b * 0.86, b); g.fill(); }
      g.fillStyle = '#5f9a63'; g.fillRect(x - w, y + h - U * 1.5, w * 2, U * 0.4); g.fillStyle = '#62b3c4'; g.fillRect(x - w, y + h - U * 1.16, w * 2, U * 1.3); g.fillStyle = 'rgba(255,255,255,.34)';
      for (i = 0; i < 16; i++) { a = x + (rnd() - 0.5) * w * 2; b = y + h - U * (0.2 + rnd() * 0.84); g.fillRect(a, b, U * (0.3 + rnd() * 0.5), U * 0.035); }
      for (i = 0; i < 7; i++) { a = x + (i - 3) * U * 1.5 + (rnd() - 0.5) * U * 0.7; b = y + h - U * (0.42 + rnd() * 0.42); g.fillStyle = '#4f9a5b'; g.beginPath(); g.moveTo(a, b); g.ellipse(a, b, U * 0.27, U * 0.085, 0, 0.35, TAU - 0.1); g.closePath(); g.fill(); if (i % 3 === 1) { g.fillStyle = '#f3a6c0'; for (j = -1; j < 2; j++) { ell(g, a + j * U * 0.055, b - U * 0.06, U * 0.045, U * 0.075); g.fill(); } } }
      g.lineCap = 'round'; for (i = -5; i < 6; i++) { if (Math.abs(i) < 2) continue; for (j = 0; j < 4; j++) { a = x + i * U * 1.05 + j * U * 0.12; b = U * (0.62 + rnd() * 0.5); var tip = (rnd() - 0.5) * U * 0.3; g.strokeStyle = '#4d8a4a'; g.lineWidth = U * 0.045; g.beginPath(); g.moveTo(a, y + h + U * 0.05); g.quadraticCurveTo(a, y + h - b * 0.6, a + tip, y + h - b); g.stroke(); if (j === 1) { g.strokeStyle = '#7c5233'; g.lineWidth = U * 0.1; g.beginPath(); g.moveTo(a + tip * 0.8, y + h - b * 0.9); g.lineTo(a + tip, y + h - b * 1.12); g.stroke(); } } }
    }
    else if (k === 'huts') {
      g.fillStyle = 'rgba(255,255,255,.6)'; [[-0.6, 0.2, 1], [0.42, 0.12, 1.25], [0.86, 0.32, 0.8]].forEach(function (q) { a = x + q[0] * w; b = y + q[1] * h; [[-0.45, 0.06, 0.4], [0, -0.06, 0.52], [0.48, 0.05, 0.38]].forEach(function (e) { ell(g, a + e[0] * U * q[2], b + e[1] * U, e[2] * U * q[2], U * 0.24 * q[2]); g.fill(); }); });
      // a row of beach huts, each in its own stripes
      for (i = -7; i < 8; i++) { a = x + i * U * 1.42; b = y + h; var hw = U * 0.56, hh = U * (1.72 + (i & 1) * 0.12), hc = ['#7fb59b', '#d794ab', '#86b3d8', '#dfb36c', '#a78fc8'][(i + 10) % 5];
        g.fillStyle = C.paper; g.fillRect(a - hw, b - hh, hw * 2, hh); g.fillStyle = hc; for (j = 0; j < 7; j += 2) g.fillRect(a - hw + j * hw * 2 / 7, b - hh, hw * 2 / 7, hh);
        g.beginPath(); g.moveTo(a - hw * 1.24, b - hh + U * 0.05); g.lineTo(a, b - hh - U * 0.62); g.lineTo(a + hw * 1.24, b - hh + U * 0.05); g.closePath(); g.fill(); g.strokeStyle = C.paper; g.lineWidth = U * 0.09; g.lineJoin = 'round'; g.stroke();
        g.fillStyle = C.paper; rr(g, a - U * 0.24, b - U * 1.12, U * 0.48, U * 1.2, U * 0.05); g.fill(); g.strokeStyle = hc; g.lineWidth = U * 0.05; g.stroke(); g.fillStyle = hc; ell(g, a + U * 0.13, b - U * 0.5, U * 0.04, U * 0.04); g.fill(); }
    }
    else if (k === 'parlour') { g.fillStyle = 'rgba(255,250,235,.3)'; for (i = -14; i < 15; i += 2) g.fillRect(x + i * U * 0.3, y, U * 0.3, h); g.lineWidth = U * 0.07; [[-0.72, 0.3, 0.5, 0.62], [0.74, 0.34, 0.56, 0.5], [-0.42, 0.18, 0.3, 0.36]].forEach(function (q, n) { a = x + q[0] * w; b = y + q[1] * h; g.strokeStyle = C.starD; g.fillStyle = ['#8fc3a4', '#9bc6e8', '#fff1d6'][n]; rr(g, a - q[2] * U, b - q[3] * U, q[2] * 2 * U, q[3] * 2 * U, U * 0.06); g.fill(); g.stroke(); g.fillStyle = LOOKS[n * 2 + 2].c; ell(g, a, b + q[3] * U * 0.3, q[2] * U * 0.5, q[3] * U * 0.6); g.fill(); g.fillStyle = C.ink; ell(g, a - U * 0.08, b + U * 0.02, U * 0.03, U * 0.04); g.fill(); ell(g, a + U * 0.08, b + U * 0.02, U * 0.03, U * 0.04); g.fill(); }); }
    else if (k === 'drapes') { for (i = -9; i < 10; i++) { a = x + i * w * 0.115; var gr = g.createLinearGradient(a - w * 0.06, 0, a + w * 0.06, 0); gr.addColorStop(0, 'rgba(40,12,50,.42)'); gr.addColorStop(0.45, 'rgba(255,220,250,.2)'); gr.addColorStop(1, 'rgba(40,12,50,.42)'); g.fillStyle = gr; g.fillRect(a - w * 0.06, y, w * 0.12, h); } g.fillStyle = C.star; g.strokeStyle = C.starD; g.lineWidth = U * 0.04; for (i = -6; i < 7; i++) { ell(g, x + i * w * 0.17, y + U * 0.1, w * 0.088, U * 0.3); g.fill(); g.stroke(); } }
    else if (k === 'cloak') {                               // a cloakroom: a shelf of hats and cases over a long rail of coats and knitted scarves, and pale panelling below
      g.fillStyle = 'rgba(255,255,248,.22)'; for (i = -14; i < 15; i += 2) g.fillRect(x + i * U * 0.32, y, U * 0.32, h * 0.62); b = y + h * 0.62; g.fillStyle = '#f3ead6'; g.fillRect(x - w, b, w * 2, h * 0.5); g.strokeStyle = 'rgba(120,96,66,.26)'; g.lineWidth = U * 0.03;
      for (i = -14; i < 15; i++) { g.beginPath(); g.moveTo(x + i * U * 0.42, b); g.lineTo(x + i * U * 0.42, y + h); g.stroke(); } g.fillStyle = '#b98352'; g.fillRect(x - w, b - U * 0.04, w * 2, U * 0.1); b = y + h * 0.33; g.fillRect(x - w, b, w * 2, U * 0.09); g.fillStyle = 'rgba(40,70,72,.2)'; g.fillRect(x - w, b + U * 0.09, w * 2, U * 0.07);
      for (i = -8; i < 9; i++) {
        a = x + i * U * 0.78 + (rnd() - 0.5) * U * 0.12; g.fillStyle = ['#c9786c', '#5f93b0', '#93a866', '#9279ab', '#d8a45c'][(i + 10) % 5]; j = U * (0.95 + rnd() * 0.35); g.strokeStyle = 'rgba(60,40,40,.3)';
        g.beginPath(); g.moveTo(a, b + U * 0.16); g.quadraticCurveTo(a - U * 0.24, b + U * 0.2, a - U * 0.27, b + U * 0.42); g.lineTo(a - U * 0.3, b + j); g.lineTo(a + U * 0.3, b + j); g.lineTo(a + U * 0.27, b + U * 0.42); g.quadraticCurveTo(a + U * 0.24, b + U * 0.2, a, b + U * 0.16); g.fill(); g.beginPath(); g.moveTo(a, b + U * 0.3); g.lineTo(a, b + j); g.stroke();
        if (i % 3 === 0) { rr(g, a - U * 0.3, b - U * 0.36, U * 0.6, U * 0.36, U * 0.05); g.fill(); g.strokeRect(a - U * 0.08, b - U * 0.44, U * 0.16, U * 0.08); } else if (i % 3 === 1 || i % 3 === -2) { ell(g, a, b - U * 0.05, U * 0.3, U * 0.07); g.fill(); rr(g, a - U * 0.17, b - U * 0.3, U * 0.34, U * 0.26, U * 0.09); g.fill(); }
        else for (var kn = 0; kn < 9; kn++) { g.fillStyle = kn % 2 ? '#fff4dc' : i % 2 ? '#d9685c' : '#3f8f94'; g.fillRect(a + U * 0.3, b + U * (0.12 + kn * 0.13), U * 0.18, U * 0.135); if (kn < 6) g.fillRect(a + U * 0.46, b + U * (0.12 + kn * 0.13), U * 0.18, U * 0.135); }
      }
    }
    else if (k === 'milliner') {
      // a hat shop: striped paper, and shelves of hat boxes and hats on stands, well above the tallest pile's face
      g.fillStyle = 'rgba(255,250,235,.16)'; for (i = -9; i < 10; i += 2) g.fillRect(x + i * U * 0.42, y, U * 0.42, h);
      [1.75, 3.05].forEach(function (up, n) {
        b = y + h - U * up; g.fillStyle = '#7a4a30'; g.fillRect(x - w, b, w * 2, U * 0.11); g.fillStyle = 'rgba(30,50,40,.2)'; g.fillRect(x - w, b + U * 0.11, w * 2, U * 0.09);
        for (i = -4; i <= 4; i++) {
          a = x + (i + (n ? 0.5 : 0)) * U * 0.92; var sort = (i + 8 + n) % 3;
          if (sort) { g.fillStyle = ['#e79aa8', '#f1d28a', '#a9c4e0'][(i + 9 + n * 2) % 3]; rr(g, a - U * 0.27, b - U * 0.3, U * 0.54, U * 0.3, U * 0.04); g.fill(); g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(a - U * 0.29, b - U * 0.3, U * 0.58, U * 0.07); if (sort === 2) { g.fillStyle = 'rgba(122,74,48,.55)'; rr(g, a - U * 0.2, b - U * 0.52, U * 0.4, U * 0.21, U * 0.04); g.fill(); } }
          else { g.strokeStyle = '#7a4a30'; g.lineWidth = U * 0.05; g.beginPath(); g.moveTo(a, b); g.lineTo(a, b - U * 0.24); g.stroke(); g.save(); g.translate(a, b - U * 0.24); g.globalAlpha = 0.7; topper(g, (i + 9 + n * 5) % 12, U * 0.8); g.restore(); }
        }
      });
    }
    else if (k === 'bakery') {
      g.fillStyle = 'rgba(255,246,227,.13)'; for (i = -9; i < 10; i++) for (j = 0; j < 14; j++) if ((i + j) % 2) g.fillRect(x + i * U * 0.5, y + j * U * 0.5, U * 0.5, U * 0.5);
      [0.3, 0.52].forEach(function (q, n) {
        b = y + q * h; g.fillStyle = 'rgba(60,20,34,.34)'; g.fillRect(x - w * 0.92, b, w * 1.84, U * 0.09);
        for (i = -3; i < 4; i++) { a = x + (i + (n ? 0.45 : 0)) * w * 0.27; if (Math.abs(a - x) > w * 0.88) continue; g.fillStyle = 'rgba(255,238,206,.6)'; if ((i + n) % 2) { ell(g, a, b - U * 0.13, U * 0.32, U * 0.14); g.fill(); g.strokeStyle = 'rgba(150,80,50,.5)'; g.lineWidth = U * 0.03; for (j = -1; j < 2; j++) { g.beginPath(); g.moveTo(a + j * U * 0.13 - U * 0.03, b - U * 0.08); g.lineTo(a + j * U * 0.13 + U * 0.04, b - U * 0.2); g.stroke(); } } else { rr(g, a - U * 0.2, b - U * 0.24, U * 0.4, U * 0.24, U * 0.04); g.fill(); g.fillStyle = 'rgba(255,255,255,.75)'; ell(g, a, b - U * 0.25, U * 0.22, U * 0.08); g.fill(); g.fillStyle = 'rgba(217,72,110,.8)'; ell(g, a, b - U * 0.34, U * 0.05, U * 0.05); g.fill(); } }
      });
    }
    else if (k === 'sky') { g.fillStyle = 'rgba(255,255,255,.8)'; [[-0.6, 0.62, 1], [0.55, 0.42, 1.2], [-0.35, 0.2, 0.8], [0.72, 0.78, 0.7]].forEach(function (q) { a = x + q[0] * w; b = y + q[1] * h; [[0, 0, 0.42], [-0.42, 0.12, 0.28], [0.44, 0.1, 0.32], [0.16, -0.2, 0.3]].forEach(function (e) { ell(g, a + e[0] * U * q[2], b + e[1] * U * q[2], e[2] * U * q[2], e[2] * U * 0.74 * q[2]); g.fill(); }); });
      // a height chart, one step for every head
      for (j = -1; j < 2; j += 2) { a = x + j * w * 0.93; g.fillStyle = C.paper; g.strokeStyle = C.ink; g.lineWidth = U * 0.04; rr(g, a - U * 0.24, y + U * 0.2, U * 0.48, h, U * 0.1); g.fill(); g.stroke(); g.fillStyle = C.ink; g.textAlign = 'center'; g.font = '400 ' + Math.round(U * 0.3) + 'px "Titan One",sans-serif'; for (i = 0; i < 21; i++) { b = y + h - i * SQ.HEAD * 0.84 * U / 4; if (b < y + U * 0.45) break; g.fillRect(a - U * 0.24, b, U * (i % 4 ? 0.1 : 0.48), U * 0.035); if (i % 4 === 0 && i) g.fillText(String(i / 4), a, b - U * 0.06); } } }
    else if (k === 'snow') { for (i = 0; i < 7; i++) { a = x + (i / 3 - 1) * w; b = h * (0.35 + rnd() * 0.3); g.fillStyle = i % 2 ? '#6f97c2' : '#5b82b1'; g.beginPath(); g.moveTo(a - w * 0.42, y + h); g.lineTo(a, y + h - b); g.lineTo(a + w * 0.42, y + h); g.fill(); g.fillStyle = C.white; g.beginPath(); g.moveTo(a - w * 0.1, y + h - b * 0.76); g.lineTo(a, y + h - b); g.lineTo(a + w * 0.1, y + h - b * 0.76); g.lineTo(a + w * 0.03, y + h - b * 0.82); g.lineTo(a - w * 0.03, y + h - b * 0.72); g.closePath(); g.fill(); } g.fillStyle = 'rgba(255,255,255,.85)'; for (i = 0; i < 60; i++) { ell(g, x + (rnd() * 2 - 1) * w, y + rnd() * h, U * 0.035, U * 0.035); g.fill(); } }
    else if (k === 'cabin') { b = h / 9; for (i = 0; i < 9; i++) { g.fillStyle = i % 2 ? 'rgba(255,226,178,.13)' : 'rgba(84,42,16,.1)'; g.fillRect(x - w, y + i * b, w * 2, b); g.fillStyle = 'rgba(70,34,14,.32)'; g.fillRect(x - w, y + i * b, w * 2, U * 0.02); }
      for (i = -3; i <= 3; i++) { a = x + i * w / 3.2; g.fillStyle = '#7d4c28'; g.fillRect(a - U * 0.07, y, U * 0.14, h); g.fillStyle = 'rgba(255,220,170,.25)'; g.fillRect(a - U * 0.07, y, U * 0.03, h); }
      g.fillStyle = '#6d3f20'; g.fillRect(x - w, y + h * 0.78, w * 2, h * 0.035); g.fillStyle = '#d9a84c'; g.fillRect(x - w, y + h * 0.78, w * 2, h * 0.012); }
    else if (k === 'space') { g.fillStyle = C.paper; for (i = 0; i < 90; i++) { a = U * (0.012 + rnd() * 0.03); ell(g, x + (rnd() * 2 - 1) * w, y + rnd() * h, a, a); g.fill(); } a = x - w * 0.45; b = y + h * 0.3; g.fillStyle = '#4a9fd0'; ell(g, a, b, U * 0.72, U * 0.72); g.fill(); g.save(); ell(g, a, b, U * 0.72, U * 0.72); g.clip(); g.fillStyle = '#6cc07a'; ell(g, a - U * 0.3, b - U * 0.2, U * 0.36, U * 0.28, 0.5); g.fill(); ell(g, a + U * 0.36, b + U * 0.24, U * 0.3, U * 0.36, 0.3); g.fill(); g.fillStyle = 'rgba(20,20,60,.35)'; g.beginPath(); g.rect(a - U, b - U, U * 2, U * 2); g.ellipse(a - U * 0.2, b - U * 0.14, U * 0.74, U * 0.74, 0, 0, TAU, true); g.fill(); g.restore(); }
  }
  // A round that happens somewhere (T.sky) has no studio in it: its painting is the whole place, right across.
  // how it fills the width: once, or in copies (mirrored at the joins, or side by side)
  function spread(g, T, mid, bw, by, U, W) {
    var y = T.hi ? U * 0.3 : by - (T.tall || 3.5) * U, h = by - y, i, n, sg = g.createLinearGradient(0, 0, 0, by); sg.addColorStop(0, T.sky[0]); sg.addColorStop(1, T.sky[1]);
    g.save(); g.beginPath(); g.rect(0, 0, W, by + 1); g.clip(); g.fillStyle = sg; g.fillRect(0, 0, W, by + 1);
    if (T.how === 'mirror') for (n = Math.ceil(W / 4 / bw - 0.5), i = -n; i <= n; i++) {
      g.save(); g.beginPath(); g.rect(mid + (i * 2 - 1) * bw - 0.5, 0, bw * 2 + 1, by + 1); g.clip(); g.translate(mid + i * 2 * bw, 0); if (i & 1) g.scale(-1, 1);
      paint(g, T.paint, 0, y, bw, h, U, SQ.rng(7)); g.restore();
    } else if (T.how === 'tile') for (n = Math.ceil(W / 2 / bw / 1.3), i = n; i >= 0; i--) { paint(g, T.paint, mid - i * bw * 1.3, y, bw * 1.3, h, U, SQ.rng(7)); if (i) paint(g, T.paint, mid + i * bw * 1.3, y, bw * 1.3, h, U, SQ.rng(7)); }
    else paint(g, T.paint, mid, y, T.how === 'wide' ? bw * 2 : W / 2, h, U, SQ.rng(7));
    if (T.hi && T.paint !== 'space') { g.fillStyle = T.hi; g.fillRect(0, 0, W, U * 0.3); g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(0, U * 0.2, W, U * 0.05); g.fillStyle = 'rgba(30,10,30,.16)'; g.fillRect(0, U * 0.3, W, U * 0.09); }
    g.restore();
  }
  // the walls of the rounds that are played in a room of their own; sides: where the cloth ends
  function walls(g, k, mid, bw, by, U, W) {
    var i, j, x, y, e = bw + U * 0.35, rnd = SQ.rng(11), n = Math.ceil(W / U);
    function box(x, y, w, h, r, f, s) { g.fillStyle = f; rr(g, x, y, w, h, r); g.fill(); if (s) { g.strokeStyle = s; g.stroke(); } }
    function print(x, y, w, a, bad) {   // a photo that went wrong, on a peg
      g.save(); g.translate(x, y); g.rotate(a); g.lineWidth = U * 0.035; box(-w / 2, 0, w, w * 1.12, w * 0.04, C.white, 'rgba(43,33,64,.55)'); g.beginPath(); g.rect(-w * 0.41, w * 0.08, w * 0.82, w * 0.8); g.clip();
      g.fillStyle = ['#bfe0ea', '#ffd9a0', '#cfe3b4', '#d9c8ea'][bad]; g.fillRect(-w / 2, 0, w, w); g.fillStyle = [ '#ef6f5e', '#3f8f86', '#7a62a8', '#e0a02c' ][bad];
      if (bad === 0) { rr(g, -w * 0.3, -w * 0.2, w * 0.26, w * 0.8, w * 0.1); g.fill(); rr(g, w * 0.06, -w * 0.14, w * 0.26, w * 0.74, w * 0.1); g.fill(); }   // heads off
      else if (bad === 1) { ell(g, w * 0.16, w * 0.6, w * 0.42, w * 0.46); g.fill(); g.fillStyle = C.ink; ell(g, w * 0.02, w * 0.42, w * 0.05, w * 0.07); g.fill(); ell(g, w * 0.26, w * 0.42, w * 0.05, w * 0.07); g.fill(); }   // much too near
      else if (bad === 2) { g.fillStyle = '#e8ab84'; g.save(); g.rotate(-0.5); rr(g, -w * 0.5, w * 0.36, w * 0.62, w * 0.3, w * 0.15); g.fill(); g.restore(); }   // a thumb
      else { rr(g, w * 0.32, w * 0.3, w * 0.3, w * 0.7, w * 0.1); g.fill(); g.fillStyle = 'rgba(43,33,64,.25)'; g.fillRect(-w / 2, w * 0.74, w, w * 0.3); }   // nobody in it
      g.restore(); g.fillStyle = C.star; g.fillRect(x - U * 0.05, y - U * 0.08, U * 0.1, U * 0.24);
    }
    g.save(); g.beginPath(); g.rect(0, 0, W, by); g.clip();
    if (k === 'hall') {
      g.fillStyle = '#efe1c4'; g.fillRect(0, 0, W, by); g.fillStyle = '#7fa79a'; g.fillRect(0, by - U * 1.5, W, U * 1.5); g.fillStyle = '#5e8579'; g.fillRect(0, by - U * 1.58, W, U * 0.12); g.fillRect(0, by - U * 0.2, W, U * 0.2);
      g.fillStyle = 'rgba(30,60,50,.14)'; for (i = -n; i < n; i++) g.fillRect(mid + i * U * 0.8, by - U * 1.46, U * 0.05, U * 1.26);
      for (j = -1; j < 2; j += 2) for (i = 0; i < 3; i++) {
        x = mid + j * (e + U * (0.95 + i * 2.2)); y = by - U * 3.5; g.lineWidth = U * 0.05;
        if ((i + (j > 0)) % 2) {   // a window with the playing field in it
          box(x - U * 0.72, y, U * 1.44, U * 1.7, U * 0.06, '#bfe3f2', '#fffdf7'); g.fillStyle = '#a4cf86'; g.fillRect(x - U * 0.69, y + U * 1.18, U * 1.38, U * 0.49); g.fillStyle = '#7fb56b'; ell(g, x + U * 0.3, y + U * 1.12, U * 0.34, U * 0.3); g.fill();
          g.fillStyle = C.white; g.fillRect(x - U * 0.04, y, U * 0.08, U * 1.7); g.fillRect(x - U * 0.72, y + U * 0.8, U * 1.44, U * 0.08); g.fillRect(x - U * 0.82, y + U * 1.68, U * 1.64, U * 0.12);
        } else {   // the drawings from the little ones
          box(x - U * 0.8, y + U * 0.1, U * 1.6, U * 1.4, U * 0.05, '#c98f58', '#8a5a33');
          for (var q = 0; q < 4; q++) { g.save(); g.translate(x + (q % 2 ? 0.38 : -0.38) * U, y + (q < 2 ? 0.46 : 1.12) * U); g.rotate((rnd() - 0.5) * 0.3); box(-U * 0.28, -U * 0.24, U * 0.56, U * 0.48, U * 0.02, C.white); g.fillStyle = ['#ef6f5e', '#ffc22e', '#5fb0d8', '#7fb56b'][(q + i) % 4]; if (q % 2) star(g, 0, 0, U * 0.15, 0); else ell(g, 0, 0, U * 0.15, U * 0.12); g.fill(); g.restore(); }
        }
      }
    } else if (k === 'gym') {
      g.fillStyle = '#f3e6c6'; g.fillRect(0, 0, W, by); g.fillStyle = '#e2824e'; g.fillRect(0, by - U * 1.3, W, U * 1.3); g.fillStyle = '#b85c30'; g.fillRect(0, by - U * 1.38, W, U * 0.1); g.fillRect(0, by - U * 0.18, W, U * 0.18);
      for (j = -1; j < 2; j += 2) for (i = 0; i < 4; i++) {   // wall bars
        x = mid + j * (e + U * (0.8 + i * 1.75)); g.fillStyle = '#a86a36'; g.fillRect(x - U * 0.72, 0, U * 0.13, by); g.fillRect(x + U * 0.59, 0, U * 0.13, by);
        for (y = by - U * 0.4; y > 0; y -= U * 0.38) { g.fillStyle = '#d99a58'; g.fillRect(x - U * 0.7, y, U * 1.4, U * 0.11); g.fillStyle = 'rgba(80,40,10,.25)'; g.fillRect(x - U * 0.59, y + U * 0.11, U * 1.18, U * 0.05); }
      }
    } else if (k === 'maze') {
      var sk = g.createLinearGradient(0, 0, 0, by); sk.addColorStop(0, '#8fcbe4'); sk.addColorStop(1, '#eaf6ec'); g.fillStyle = sk; g.fillRect(0, 0, W, by);
      g.fillStyle = 'rgba(255,255,255,.8)'; for (i = -2; i < 3; i++) { x = mid + i * U * 4.1 + U; y = U * (0.75 + (i & 1) * 0.4); ell(g, x, y, U * 0.8, U * 0.2); g.fill(); ell(g, x - U * 0.2, y - U * 0.14, U * 0.36, U * 0.24); g.fill(); }
      [[3.55, '#7db98d', 1.9, 0.9], [2.75, '#4f9272', 2.6, 0]].forEach(function (h, r) {   // two rows of clipped hedge, the far one with shapes cut on top
        var t = by - h[0] * U; g.fillStyle = h[1]; g.fillRect(0, t, W, by - t);
        for (i = -7; i < 8; i++) { x = mid + (i + h[3] / 2) * h[2] * U; if (!r) { y = Math.abs(i) % 3; if (y === 0) { ell(g, x, t - U * 0.3, U * 0.42, U * 0.42); g.fill(); } else if (y === 1) { g.beginPath(); g.moveTo(x - U * 0.4, t); g.lineTo(x, t - U * 0.95); g.lineTo(x + U * 0.4, t); g.fill(); } else { ell(g, x, t - U * 0.16, U * 0.5, U * 0.26); g.fill(); ell(g, x + U * 0.34, t - U * 0.46, U * 0.2, U * 0.18); g.fill(); rr(g, x + U * 0.5, t - U * 0.5, U * 0.2, U * 0.09, U * 0.04); g.fill(); } } }   // ball, cone, bird
        g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(0, t, W, U * 0.1);
        for (i = 0; i < W / U * 26; i++) { x = rnd() * W; y = t + rnd() * (by - t); g.fillStyle = rnd() < 0.5 ? 'rgba(255,255,210,.1)' : 'rgba(10,50,40,.12)'; ell(g, x, y, U * (0.05 + rnd() * 0.07), U * 0.05, rnd() * 3); g.fill(); }
      });
      for (j = -1; j < 2; j += 2) { x = mid + j * (bw * 0.99 + U * 0.55); g.fillStyle = '#2f6a56'; g.beginPath(); g.moveTo(x - U * 0.62, by); g.lineTo(x - U * 0.62, by - U * 1.55); g.arc(x, by - U * 1.55, U * 0.62, Math.PI, 0); g.lineTo(x + U * 0.62, by); g.fill(); g.fillStyle = '#9ccf7e'; g.beginPath(); g.moveTo(x - U * 0.3, by); g.lineTo(x - U * 0.12, by - U * 0.8); g.lineTo(x + U * 0.12, by - U * 0.8); g.lineTo(x + U * 0.3, by); g.fill(); }   // ways in
      g.fillStyle = 'rgba(20,60,40,.25)'; g.fillRect(0, by - U * 0.14, W, U * 0.14);
    } else if (k === 'prints') {
      var dk = g.createLinearGradient(0, 0, 0, by); dk.addColorStop(0, '#6d2a42'); dk.addColorStop(1, '#c4687a'); g.fillStyle = dk; g.fillRect(0, 0, W, by);
      g.fillStyle = 'rgba(255,190,170,.09)'; for (i = -n; i < n; i++) if (i & 1) g.fillRect(mid + i * U * 0.7, 0, U * 0.7, by); g.fillStyle = '#5a2036'; g.fillRect(0, by - U * 0.24, W, U * 0.24);
      for (j = 0; j < 2; j++) {   // two lines of prints hung up to dry
        g.strokeStyle = '#f3d9b0'; g.lineWidth = U * 0.04; g.beginPath(); for (i = -4; i < 4; i++) { x = mid + (i + j / 2) * U * 5; y = U * (0.42 + j * 1.5); g.moveTo(x, y); g.quadraticCurveTo(x + U * 2.5, y + U * 0.5, x + U * 5, y); } g.stroke();
        for (i = -16; i < 16; i++) { var p = (i + 0.5) / 4, f = p - Math.floor(p); if (rnd() < (j ? 0.34 : 0.1)) { rnd(); continue; } print(mid + (p + j / 2) * U * 5, U * (0.42 + j * 1.5) + f * (1 - f) * U + U * 0.02, U * 0.92, (rnd() - 0.5) * 0.26, (i + 16 + j * 3) * 3 % 4); }
      }
    }
    g.restore();
  }
  function room(U, half, kind, wide) {
    var T = SETS[kind] || SETS.class, fc = T.f || [C.floorD, C.floor, C.floorL], W = Math.ceil(Math.max(half * 2 + 6, wide || 0) * U), H = Math.ceil(9 * U), base = H - Math.ceil(2.4 * U), c = document.createElement('canvas'), g = c.getContext('2d'), i, rnd = SQ.rng(7), mid = W / 2, back = SQ.project(0, 0, SQ.DEEP + 0.35), by = base - back.y * U, x, y, r; c.width = W; c.height = H;
    var ship = kind === 'sea' || !!T.ship, bw = (half + 0.75) * back.s * U; if (T.deck) sky(g, mid, by, U, W); else if (T.hold) hold(g, mid, bw, by, U, W); else if (T.wall) walls(g, T.wall, mid, bw, by, U, W); else if (!T.sky) { g.fillStyle = ship ? '#b57a42' : C.wall; g.fillRect(0, 0, W, by); g.fillStyle = ship ? '#6d4322' : C.wallD; g.fillRect(0, by - U * 0.16, W, U * 0.16);
    g.fillStyle = ship ? 'rgba(80,44,20,.16)' : 'rgba(43,33,64,.07)'; for (i = 0; i < W; i += U * 0.5) g.fillRect(i, 0, U * 0.25, by - U * 0.16); }
    // floor: boards running away from the camera
    var fl = g.createLinearGradient(0, by, 0, H); fl.addColorStop(0, fc[0]); fl.addColorStop(0.35, fc[1]); fl.addColorStop(1, fc[2]); g.fillStyle = fl; g.fillRect(0, by, W, H - by); g.strokeStyle = T.l || 'rgba(110,62,24,.28)'; g.lineWidth = Math.max(1, U * 0.015);
    if (T.paint !== 'space') for (i = -14; i <= 14; i++) { var a = SQ.project(i * 0.55, 0, SQ.DEEP + 0.35), b = SQ.project(i * 0.55, 0, -2.6); g.beginPath(); g.moveTo(mid + a.x * U, base - a.y * U); g.lineTo(mid + b.x * U, base - b.y * U); g.stroke(); }
    else for (i = 0; i < 22; i++) { a = SQ.project((rnd() * 2 - 1) * (half + 1.5), 0, rnd() * 5.4 - 1.4); r = U * (0.12 + rnd() * 0.3) * a.s; x = mid + a.x * U; y = base - a.y * U; g.fillStyle = 'rgba(70,64,100,.22)'; ell(g, x, y, r, r * 0.38); g.fill(); g.fillStyle = 'rgba(255,255,255,.28)'; ell(g, x, y + r * 0.1, r * 0.86, r * 0.26); g.fill(); }
    if (T.paint === 'snow') { g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = U * 0.03; for (i = 0; i < 26; i++) { a = SQ.project((rnd() * 2 - 1) * (half + 1), 0, rnd() * 5 - 1); x = mid + a.x * U; y = base - a.y * U; r = U * (0.2 + rnd() * 0.5); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + r * 0.6, y - r * 0.2, x + r, y + r * 0.04); g.stroke(); } }
    // the backdrop: a hand-painted cloth on a pole
    var top = by - (T.tall || 3.5) * U; if (T.sky) spread(g, T, mid, bw, by, U, W); else if (!T.bare) { g.save(); rr(g, mid - bw, top, bw * 2, by - top + U * 0.1, U * 0.08); g.clip(); var bd = g.createRadialGradient(mid, by - 1.7 * U, U * 0.3, mid, by - 1.7 * U, U * 4.2); bd.addColorStop(0, T.a); bd.addColorStop(0.55, T.b); bd.addColorStop(1, T.c); g.fillStyle = bd; g.fillRect(mid - bw, top, bw * 2, by - top + U);
    if (T.paint) paint(g, T.paint, mid, top, bw, by - top, U, rnd); else for (i = 0; i < 190; i++) { x = mid + (rnd() * 2 - 1) * bw; y = top + rnd() * (by - top); r = U * (0.12 + rnd() * 0.42); g.fillStyle = rnd() < 0.5 ? 'rgba(235,240,250,.06)' : 'rgba(30,34,66,.08)'; ell(g, x, y, r, r * (0.5 + rnd() * 0.6), rnd() * 3); g.fill(); } g.restore();
    g.strokeStyle = C.ink; g.lineWidth = U * 0.09; g.lineCap = 'round'; g.beginPath(); g.moveTo(mid - bw - U * 0.2, top); g.lineTo(mid + bw + U * 0.2, top); g.stroke(); g.lineWidth = U * 0.05; for (i = -1; i < 2; i += 2) { g.beginPath(); g.moveTo(mid + i * (bw + U * 0.12), top); g.lineTo(mid + i * (bw + U * 0.12), by + U * 0.12); g.stroke(); }
    // two studio lamps, one on each side, where there is no wall of its own
    if (!T.wall) for (i = -1; i < 2; i += 2) { x = mid + i * (bw + U * 0.95); y = by - 2.3 * U; g.strokeStyle = C.ink; g.lineWidth = U * 0.06; g.beginPath(); g.moveTo(x, y); g.lineTo(x, by + U * 0.35); g.moveTo(x, by); g.lineTo(x - U * 0.3, by + U * 0.42); g.moveTo(x, by); g.lineTo(x + U * 0.3, by + U * 0.42); g.stroke(); g.save(); g.translate(x, y); g.rotate(i * 0.42); g.fillStyle = C.white; g.lineWidth = U * 0.045; g.beginPath(); g.moveTo(-U * 0.62, U * 0.18); g.quadraticCurveTo(0, -U * 0.75, U * 0.62, U * 0.18); g.quadraticCurveTo(0, U * 0.02, -U * 0.62, U * 0.18); g.fill(); g.stroke(); g.restore(); } }
    // tape along the front edge
    g.strokeStyle = C.white; g.globalAlpha = 0.75; g.lineWidth = U * 0.07; g.setLineDash([U * 0.3, U * 0.16]); g.beginPath(); g.moveTo(mid - (half + 0.2) * U, base + U * 0.17); g.lineTo(mid + (half + 0.2) * U, base + U * 0.17); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
    return { c: c, U: U, half: half, kind: kind, mid: mid, base: base, wide: W / U };
  }
  var rooms = [];
  // soft: for a photo any size will do, so a photo never has to paint a new room (at a photo's scale one would be 4000 pixels wide)
  // wide: how much stage has to fit across; pr: how fine the screen is
  function roomFor(U, half, kind, soft, wide, pr) {
    var i, r, best = null, need = wide > half * 2 + 6 ? Math.ceil(wide / 3) * 3 : 0;
    for (i = 0; i < rooms.length; i++) { r = rooms[i]; if (r.half === half && r.kind === kind && r.U > 44 && (!best || r.wide > best.wide)) best = r; }
    if (soft && best) return best;
    U = soft ? clamp(U, 45, 100) : U * clamp(170 / U, 1, pr || 1);
    for (i = 0; i < rooms.length; i++) { r = rooms[i]; if (Math.abs(r.U - U) < 0.01 && r.half === half && r.kind === kind && r.wide > need - 0.01) return r; }
    r = room(U, half, kind, need); rooms.push(r); if (rooms.length > 4) rooms.shift(); return r;
  }
  // what is above the painting and below it, for a screen that shows more
  function around(kind) { var T = SETS[kind] || SETS.class; return [T.hi || (T.sky ? T.sky[0] : T.top || (kind === 'sea' ? '#b57a42' : C.wall)), T.f ? T.f[2] : C.floorL]; }

  // The wind twist. gale() is how hard it blows across the picture right now, below 0 to the left; a photo is always taken in the middle of a gust.
  // V.air is the fan itself (a = where the blades are, s = how fast they turn, g = the wind, t = when it was last drawn): the game makes it once, because V is copied for every frame.
  function gale(V, t) {
    var A = V.air || (V.air = {}); if (V.photo) { A.a = 0.4; A.s = 1; return SQ.fan(V); } var S = V.S, g = S ? SQ.gust(S) : 0, dt = clamp(t - (A.t || t), 0, 0.1), k = Math.min(1, dt * 9); A.t = t;
    A.g = (A.g || 0) + (Math.max(0, g) - (A.g || 0)) * k; A.s = (A.s || 0) + ((g < 0 ? 0.35 + 0.5 * (1 + g) : g > 0 ? 1 : 0.06) - (A.s || 0)) * k * 0.6; A.a = ((A.a || 0) + A.s * dt * 26) % TAU; return S ? SQ.fan(S) * A.g : 0;
  }
  // a big fan on a stand at the side it blows from; dir 1 = blows to the right, a = where the blades are, s = how fast they turn, g = how hard it blows
  function blower(c, x, y, u, dir, a, s, g, t) {
    var R = u * 0.74, i, q, k, l = Math.max(1.6, u * 0.04); c.save(); c.translate(x, y); ell(c, 0, 0, u * 0.62, u * 0.14); c.fillStyle = C.shade; c.fill(); c.scale(dir, 1); c.lineJoin = c.lineCap = 'round'; c.strokeStyle = C.ink;
    function bar(x0, y0, x1, y1, w, f) { c.beginPath(); c.moveTo(x0 * u, y0 * u); c.lineTo(x1 * u, y1 * u); c.lineWidth = w * u + l * 2; c.strokeStyle = C.ink; c.stroke(); c.lineWidth = w * u; c.strokeStyle = f; c.stroke(); }
    bar(-0.42, -0.04, 0, -0.42, 0.09, C.slateD); bar(0.42, -0.04, 0, -0.42, 0.09, C.slateD); bar(0, -0.42, 0, -1.2, 0.13, C.slate); c.translate(0, -1.62 * u); c.translate(Math.sin(t * 47) * u * 0.012 * s, 0); c.lineWidth = l;
    rr(c, -u * 0.46, -u * 0.24, u * 0.5, u * 0.48, u * 0.14); c.fillStyle = C.go; c.fill(); c.strokeStyle = C.ink; c.stroke();
    c.save(); c.scale(0.72, 1); ell(c, 0, 0, R, R); c.fillStyle = 'rgba(43,33,64,.42)'; c.fill();
    for (k = s > 0.3 ? 2 : 0; k >= 0; k--) { c.globalAlpha = k ? 0.28 : s > 0.3 ? 0.75 : 1; for (i = 0; i < 4; i++) { c.save(); c.rotate(a + i * TAU / 4 - k * 0.3); c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(R * 0.1, -R * 0.5, R * 0.2, -R * 0.95, R * 0.42, -R * 0.78); c.bezierCurveTo(R * 0.62, -R * 0.55, R * 0.3, -R * 0.12, 0, 0); c.fillStyle = C.star; c.fill(); if (!k) { c.lineWidth = l * 0.7; c.stroke(); } c.restore(); } } c.globalAlpha = 1;
    c.strokeStyle = C.white; c.lineWidth = l * 0.6; for (i = 0; i < 12; i++) { q = i * TAU / 12; c.beginPath(); c.moveTo(Math.cos(q) * R * 0.2, Math.sin(q) * R * 0.2); c.lineTo(Math.cos(q) * R, Math.sin(q) * R); c.stroke(); } ell(c, 0, 0, R * 0.62, R * 0.62); c.stroke();
    ell(c, 0, 0, R, R); c.strokeStyle = C.ink; c.lineWidth = u * 0.12 + l; c.stroke(); c.strokeStyle = C.slateL; c.lineWidth = u * 0.1 - l * 0.6; c.stroke(); ell(c, 0, 0, R * 0.2, R * 0.2); c.fillStyle = C.go; c.fill(); c.strokeStyle = C.ink; c.lineWidth = l; c.stroke(); c.restore();
    // ribbons: they hang when it is still, twitch when it starts up and stream out when it blows
    [[-0.38, C.go], [0.05, C.white], [0.44, C.star]].forEach(function (r, n) {
      var bx = u * 0.5, by = r[0] * u, w = Math.min(1, g + (s > 0.3 && g < 0.1 ? 0.18 : 0)), j, d; for (j = 0; j < 2; j++) { c.beginPath(); c.moveTo(bx, by); for (i = 1; i <= 6; i++) { d = i / 6 * u * 0.95; c.lineTo(bx + d * w, by + d * (1 - w) * 0.75 + Math.sin(i * 1.5 - t * 21 + n * 2) * u * 0.055 * w * (i / 3)); } c.strokeStyle = j ? r[1] : C.ink; c.lineWidth = j ? u * 0.07 : u * 0.07 + l * 1.6; c.stroke(); }
    }); c.restore();
  }
  // the wind itself: long curls and a few leaves, half of them behind everybody (part 0) and half in front (part 1)
  function gusts(c, V, X, Y, U, t, g, part) {
    var d = g < 0 ? -1 : 1, i, k, x, y, w = (V.half + 1.2) * 2, a = Math.abs(g); if (a < 0.05) return; c.save(); c.lineCap = c.lineJoin = 'round';
    for (i = part; i < 10; i += 2) {
      k = (t * (0.75 + 0.07 * (i % 4)) + i * 0.377) % 1; x = X(d * (k - 0.5) * w); y = Y(0.35 + (i * 0.618 % 1) * 2.5); c.globalAlpha = a * Math.sin(k * Math.PI) * (part ? 0.75 : 0.9);
      if (i % 3 === 2) { c.save(); c.translate(x, y + Math.sin(t * 6 + i) * U * 0.16); c.rotate(t * 7 * d + i); ell(c, 0, 0, U * 0.12, U * 0.055); c.fillStyle = i % 2 ? C.star : C.go; c.fill(); c.strokeStyle = C.ink; c.lineWidth = U * 0.02; c.stroke(); c.restore(); continue; }
      c.beginPath(); c.moveTo(x - d * U * 1.15, y + U * 0.05); c.quadraticCurveTo(x - d * U * 0.5, y - U * 0.1, x, y); if (i % 4 < 2) c.bezierCurveTo(x + d * U * 0.26, y + U * 0.02, x + d * U * 0.24, y - U * 0.26, x + d * U * 0.05, y - U * 0.18);
      c.strokeStyle = C.slate; c.lineWidth = U * 0.075; c.stroke(); c.strokeStyle = C.white; c.lineWidth = U * 0.045; c.stroke();
    } c.restore();
  }
  // somebody in it: hat and arms go with the wind (a copy, because the springs in move.js go on from their own)
  function blown(m, g, t, keep) {
    var a = Math.abs(g); return { feet: m.feet, hat: { lift: m.hat.lift + 0.03 * a, lean: clamp(m.hat.lean * (1 - a * 0.6) + g * 0.62 + Math.sin(t * 31) * 0.07 * a, -0.85, 0.85), tall: m.hat.tall * (1 + 0.12 * a) },
      hands: m.hands.map(function (q, i) { return q.v || keep ? q : { x: q.x + g * 0.2, y: q.y - a * 0.06 + Math.sin(t * 27 + i * 2) * 0.035 * a, e: q.e, v: q.v }; }) };
  }

  // the part of the floor an order talks about
  // the beach ball round: the left team is in dots on a dotted towel, the right team in stripes on a striped one, so nobody has to go by colour
  var SUIT = [{ s: '#4a63a8', p: 'tie', q: '#fff1d6', h: 'topper' }, { s: '#f49ab8', p: 'dots', q: '#fff6e8', h: 'bonnet' }];
  // Who is winning the wedding photo: that family's hat on a round badge, or a heart when nobody is.
  function crest(c, x, y, r, fam, won) {
    c.save(); c.translate(x, y);
    c.fillStyle = C.ink; ell(c, 0, 0, r * 1.13, r * 1.13); c.fill();
    c.fillStyle = fam < 0 ? C.paper : fam ? '#ffe3ec' : '#dbe5ff'; ell(c, 0, 0, r, r); c.fill();
    if (fam < 0) heart(c, 0, 0, r * 0.5, true); else { c.translate(0, r * 0.32); lid(c, SUIT[fam].h, r * 0.95, r * 2.5); c.translate(0, -r * 0.32); }
    if (won && fam >= 0) { c.fillStyle = C.ink; star(c, r * 0.8, r * 0.75, r * 0.6, 0); c.fill(); c.fillStyle = C.star; star(c, r * 0.8, r * 0.75, r * 0.42, 0); c.fill(); }
    c.restore();
  }
  function wins(pic) { return pic.kind !== 'wedding' ? -1 : (pic.rows || []).reduce(function (w, r) { return r && r.pts >= 100 ? r.by : w; }, -1); }
  var KIT = [{ s: '#3f7fd0', p: 'dots', q: '#fff1d6' }, { s: '#f08a2c', p: 'stripe', q: '#fff1d6' }], kits = {}, TOWEL = ['#6fa3dd', '#f5a75c'];
  function look(V, i) { var l = V.looks[i] % LOOKS.length, t = V.ps[i].team, wed = V.kind === 'wedding', k = l * 2 + t + (wed ? 100 : 0); return t >= 0 ? kits[k] || (kits[k] = Object.assign({}, LOOKS[l], (wed ? SUIT : KIT)[t])) : LOOKS[l]; }
  function patch(c, X, Y, a, b, n, f) { [[a, n], [b, n], [b, f], [a, f]].forEach(function (q, i) { var p = SQ.project(q[0], 0, q[1]); if (i) c.lineTo(X(p.x), Y(p.y)); else c.moveTo(X(p.x), Y(p.y)); }); c.closePath(); }
  function towels(c, V, X, Y, U, t) {
    var m = SQ.middle({ n: V.ps.length, hold: V.bits }), D = SQ.DEEP, b = V.props && V.props[0], bad = b && b.k === 7 ? (b.x > m ? 1 : 0) : -1, i, j, k, p, n = 0.1, f = D - 0.12;
    for (i = 0; i < 2; i++) { var l = i ? m + 0.07 : -V.half - 0.2, r = i ? V.half + 0.2 : m - 0.07; c.save(); c.lineJoin = 'round'; c.beginPath(); patch(c, X, Y, l, r, n, f); c.fillStyle = TOWEL[i]; c.fill(); c.clip(); c.fillStyle = 'rgba(255,246,226,.8)';
      if (i) for (j = 0; j < 5; j++) { c.beginPath(); patch(c, X, Y, l, r, n + 0.3 + j * 0.84, n + 0.72 + j * 0.84); c.fill(); }
      else for (j = 0; j < 6; j++) for (k = 0; k < 9; k++) { p = SQ.project(r - 0.35 - k * 0.66 - (j & 1) * 0.33, 0, n + 0.35 + j * 0.7); ell(c, X(p.x), Y(p.y), U * 0.17 * p.s, U * 0.08 * p.s); c.fill(); }
      // the half the ball is in is the half that gets spoiled: it goes dull as the ball rolls on to it
      if (i === bad) { c.beginPath(); patch(c, X, Y, l, r, n, f); c.fillStyle = 'rgba(43,33,64,.34)'; c.fill(); }
      c.beginPath(); patch(c, X, Y, l, r, n, f); c.strokeStyle = 'rgba(43,33,64,.35)'; c.lineWidth = U * 0.06; c.stroke(); c.restore(); }
    if (!V.photo && V.bits > 0 && !(V.props[0].down > 0)) [V.ps[SQ.front({ ps: V.ps, n: V.ps.length, hold: V.bits, props: V.props })]].forEach(function (q) { if (!q) return; p = SQ.project(q.x, 0, q.z); c.beginPath(); c.ellipse(X(p.x), Y(p.y), U * 0.66 * p.s, U * 0.27 * p.s, 0, 0, TAU); c.strokeStyle = C.ink; c.lineWidth = U * 0.13; c.stroke(); c.strokeStyle = C.star; c.lineWidth = U * 0.08; c.stroke(); });
  }
  // how high the ball is (it drops in at the start of every photo) and how squashed. A friend's phone is only told "falling" or "down", so the fall runs on its own clock
  function bounce(V, b, t) {
    var a = V.air, k, up, sq = 0; if (V.photo || !a) return [b.down > 0 ? 4.6 * (1 - (1 - b.down) * (1 - b.down)) : 0, 0];
    if (b.down > 0 && !(t - a.drop < 1.4)) a.drop = t; k = clamp((t - a.drop) / 0.75 || 0, 0, 1); up = a.drop == null ? 0 : 4.6 * (1 - k * k); if (a.kick) { a.kick = 0; a.hit = t; }
    k = Math.min(t - a.drop - 0.75 >= 0 ? t - a.drop - 0.75 : 9, t - a.hit >= 0 ? t - a.hit : 9); if (k < 0.4) sq = 0.2 * Math.cos(k * 17) * (1 - k / 0.4); return [up, sq];
  }
  // a duckling: it leans the way it walks, and puts on a bobble hat in the colour of whoever it follows
  var DUCKS = [];
  function duckling(c, V, p, i, x, y, u, t) {
    var lead = null, me = DUCKS[i] || (DUCKS[i] = { x: p.x, z: p.z, f: 1, go: 0 }), j, b, f, go, w, hat = p.down && V.ps[p.down - 1] ? look(V, p.down - 1).s : 0;
    if (V.photo) { b = p.down && V.ps[p.down - 1]; f = b ? (b.x < p.x ? -1 : 1) : i & 1 ? -1 : 1; go = 0.6; }
    else { j = Math.hypot(p.x - me.x, p.z - me.z); if (Math.abs(p.x - me.x) > 0.004) me.f = p.x > me.x ? 1 : -1; me.go += ((j > 0.004 ? 1 : 0) - me.go) * 0.2; me.x = p.x; me.z = p.z; f = me.f; go = me.go; }
    w = Math.sin(t * 17 + i * 1.9) * go; c.save(); c.translate(x, y); c.scale(f, 1); c.lineJoin = c.lineCap = 'round'; c.strokeStyle = C.ink; c.lineWidth = u * 0.035;
    c.fillStyle = '#f08a2c'; for (j = -1; j < 2; j += 2) { ell(c, j * u * 0.075 + u * 0.03, -u * 0.02 - Math.max(0, j * w) * u * 0.07, u * 0.075, u * 0.035); c.fill(); c.stroke(); }
    c.rotate(w * 0.13); c.translate(0, -Math.abs(w) * u * 0.03); c.fillStyle = '#ffd43f';
    c.beginPath(); c.moveTo(-u * 0.34, -u * 0.3); c.quadraticCurveTo(-u * 0.22, -u * 0.27, -u * 0.13, -u * 0.31); c.quadraticCurveTo(u * 0.2, -u * 0.36, u * 0.2, -u * 0.17); c.quadraticCurveTo(u * 0.15, -u * 0.03, -u * 0.04, -u * 0.04); c.quadraticCurveTo(-u * 0.27, -u * 0.05, -u * 0.34, -u * 0.3); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#f5b91f'; c.beginPath(); c.ellipse(-u * 0.06, -u * 0.18, u * 0.1, u * 0.062, -0.25 - w * 0.4, 0, TAU); c.fill();
    c.fillStyle = '#f08a2c'; c.beginPath(); c.moveTo(u * 0.24, -u * 0.47); c.quadraticCurveTo(u * 0.4, -u * 0.47, u * 0.41, -u * 0.41); c.quadraticCurveTo(u * 0.34, -u * 0.37, u * 0.23, -u * 0.38); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#ffd43f'; ell(c, u * 0.11, -u * 0.44, u * 0.165, u * 0.155); c.fill(); c.stroke(); c.fillStyle = C.ink; ell(c, u * 0.17, -u * 0.46, u * 0.026, u * 0.034); c.fill(); c.fillStyle = 'rgba(240,110,90,.45)'; ell(c, u * 0.1, -u * 0.39, u * 0.04, u * 0.026); c.fill();
    if (hat) { c.fillStyle = hat; c.beginPath(); c.moveTo(-u * 0.06, -u * 0.5); c.quadraticCurveTo(-u * 0.03, -u * 0.7, u * 0.09, -u * 0.7); c.quadraticCurveTo(u * 0.22, -u * 0.7, u * 0.26, -u * 0.52); c.closePath(); c.fill(); c.stroke(); c.lineWidth = u * 0.1; c.beginPath(); c.moveTo(-u * 0.05, -u * 0.51); c.quadraticCurveTo(u * 0.1, -u * 0.56, u * 0.25, -u * 0.53); c.stroke(); c.strokeStyle = C.paper; c.lineWidth = u * 0.045; c.stroke(); c.strokeStyle = C.ink; c.lineWidth = u * 0.03; c.fillStyle = C.paper; ell(c, u * 0.08, -u * 0.735, u * 0.06, u * 0.06); c.fill(); c.stroke(); }
    c.restore();
  }
  // where the next duckling walks on: a ring on the edge of the lawn that fills up over its last 3.6 seconds, and fades once it is on
  function doors(c, V, X, Y, U) {
    (V.props || []).forEach(function (b) {
      var w = (Math.abs(b.x) - V.half) / SQ.WALK, n = clamp(1 - w / 3.6, 0, 1), q, r;
      if (b.k !== 9 || b.down || w <= -0.5 || !n) return;
      q = SQ.project((b.x < 0 ? -1 : 1) * (V.half - 0.34), 0, b.z); r = U * q.s * 0.36;
      c.save(); c.translate(X(q.x), Y(q.y)); c.scale(1, 0.42); c.globalAlpha = Math.min(1, n * 5, 1 + w * 2);
      c.fillStyle = 'rgba(38,28,66,.28)'; ell(c, 0, 0, r, r); c.fill();
      c.fillStyle = C.star; ell(c, 0, 0, r * n, r * n); c.fill();
      c.lineWidth = r * 0.26; c.strokeStyle = C.ink; ell(c, 0, 0, r, r); c.stroke();
      c.lineWidth = r * 0.13; c.strokeStyle = C.star; ell(c, 0, 0, r, r); c.stroke(); c.restore();
    });
  }
  function beachball(c, x, y, r, turn, sq) {
    var P = [C.paper, '#45a29a', C.paper, C.star, C.paper, '#e07fae'], i, a; c.save(); c.translate(x, y - r * (1 - sq)); c.scale(1 + sq, 1 - sq); c.save(); ell(c, 0, 0, r, r); c.clip(); c.rotate(turn);
    for (i = 0; i < 6; i++) { a = i * TAU / 6; c.fillStyle = P[i]; c.beginPath(); c.moveTo(r * 0.22, -r * 0.16); c.quadraticCurveTo(Math.cos(a + 0.2) * r * 0.8, Math.sin(a + 0.2) * r * 0.8, Math.cos(a) * r * 1.5, Math.sin(a) * r * 1.5); c.lineTo(Math.cos(a + TAU / 6) * r * 1.5, Math.sin(a + TAU / 6) * r * 1.5); c.quadraticCurveTo(Math.cos(a + TAU / 6 + 0.2) * r * 0.8, Math.sin(a + TAU / 6 + 0.2) * r * 0.8, r * 0.22, -r * 0.16); c.fill(); }
    c.fillStyle = C.paper; ell(c, r * 0.22, -r * 0.16, r * 0.17, r * 0.17); c.fill(); c.strokeStyle = 'rgba(43,33,64,.3)'; c.lineWidth = r * 0.04; c.stroke(); c.restore();
    c.fillStyle = 'rgba(43,33,64,.16)'; c.beginPath(); c.arc(0, 0, r, -0.5, 2.4); c.arc(-r * 0.2, -r * 0.24, r * 1.02, 2.1, -0.2, true); c.fill(); c.fillStyle = 'rgba(255,255,255,.75)'; ell(c, -r * 0.42, -r * 0.5, r * 0.2, r * 0.12, -0.7); c.fill();
    ell(c, 0, 0, r, r); c.strokeStyle = '#4b3a66'; c.lineWidth = r * 0.085; c.stroke(); c.restore();
  }
  // the ball shows faintly through whoever stands in front of it: everybody has to know where it is, all the time
  var globe = null, thru = 0;
  function cover(q, x, y, U) { for (var i = 0; i < 13; i++) { var a = i * TAU / 12, d = i < 12 ? globe.r * 0.68 : 0, u = (globe.x + Math.cos(a) * d - x) / (q.w * U), v = (globe.y + Math.sin(a) * d - y) / (q.h * U); if (u * u + v * v < 1) globe.hid |= 1 << i; } }
  function through(c, U) {
    for (var i = 0, n = 0; i < 13; i++) n += globe.hid >> i & 1; thru += ((n > 3 ? 1 : 0) - thru) * 0.22; if (thru < 0.03) return;
    c.save(); c.globalAlpha = 0.46 * thru; beachball(c, globe.x, globe.foot, globe.r, globe.turn, globe.sq); c.globalAlpha = thru;
    [[C.ink, 0.13], [C.paper, 0.065]].forEach(function (k) { ell(c, globe.x, globe.y, globe.r * (1 + globe.sq), globe.r * (1 - globe.sq)); c.strokeStyle = k[0]; c.lineWidth = U * k[1]; c.stroke(); }); c.restore();
  }
  // on the photo: the half the ball was in is dull and crossed out, the other one is ticked
  function verdict(c, V, X, Y, U, W, H) {
    var b = V.props && V.props[0]; if (!b || b.k !== 7) return; var m = SQ.middle({ n: V.ps.length, hold: V.bits }), bad = b.x > m ? 1 : 0, p = SQ.project(m, 0, 0), q = SQ.project(m, 0, SQ.DEEP + 0.35), a = X(p.x), d = X(q.x), e = bad ? W + U : -U, i, w, x, y, s;
    c.fillStyle = 'rgba(43,33,64,.3)'; c.beginPath(); c.moveTo(a, H + U); c.lineTo(a, Y(p.y)); c.lineTo(d, Y(q.y)); c.lineTo(d, -U); c.lineTo(e, -U); c.lineTo(e, H + U); c.fill();
    c.save(); c.setLineDash([U * 0.22, U * 0.17]); c.lineCap = 'round'; c.strokeStyle = C.paper; c.lineWidth = U * 0.07; c.beginPath(); c.moveTo(a, H + U); c.lineTo(a, Y(p.y)); c.lineTo(d, Y(q.y)); c.lineTo(d, -U); c.stroke(); c.restore();
    c.lineCap = c.lineJoin = 'round'; for (i = 0; i < 2; i++) { w = i ? W - d : d; if (w < U * 0.7) continue; x = i ? d + w / 2 : w / 2; s = Math.min(U * 0.34, w * 0.3, H * 0.08); y = s * 1.9; [0, 1].forEach(function (k) { c.lineWidth = s * (k ? 0.38 : 0.72); c.strokeStyle = k ? (i === bad ? C.paper : C.star) : C.ink; c.beginPath(); if (i === bad) { c.moveTo(x - s, y - s); c.lineTo(x + s, y + s); c.moveTo(x + s, y - s * 0.9); c.lineTo(x - s * 0.9, y + s); } else { c.moveTo(x - s, y); c.lineTo(x - s * 0.2, y + s * 0.85); c.lineTo(x + s * 1.15, y - s); } c.stroke(); }); }
  }
  function zone(c, V, X, Y, U, t) {
    var h = V.half, D = SQ.DEEP, o = (V.order || '').split('+')[0], b = o === 'left' ? [-h - 0.2, -h * 0.3, 0, D] : o === 'right' ? [h * 0.3, h + 0.2, 0, D] : o === 'front' ? [-h - 0.2, h + 0.2, 0, 1.15] : o === 'back' ? [-h - 0.2, h + 0.2, D - 1.15, D] : null; if (!b) return; c.beginPath();
    [[b[0], b[2]], [b[1], b[2]], [b[1], b[3]], [b[0], b[3]]].forEach(function (q) { var p = SQ.project(q[0], 0, q[1]); c.lineTo(X(p.x), Y(p.y)); }); c.closePath(); c.fillStyle = C.star; c.globalAlpha = 0.5 + 0.18 * Math.sin(t * 9); c.fill(); c.globalAlpha = 1; c.strokeStyle = C.starD; c.lineWidth = U * 0.05; c.lineJoin = 'round'; c.stroke();
  }
  // V: { ps, looks, half, kind, tw, star: {x, z} or null, order (while it counts), props, hold, phone, photo }. o: { x: what the middle looks at (units), y: screen y of the front edge, U, W, H, t }
  // In the Dark: the lights are off until the flash. What still shows is everybody's eyes, your own pool of light, a spotlight that wanders about, and whatever the
  // round can't be played without, faintly. Nobody's rules change and nothing extra is sent: every phone works the same light out from the clock.
  var seen = null, shade = null;
  function lamp(S) { var T = S.len - S.t + S.shot * 3.7 + S.seed % 7; return { x: S.half * 0.85 * Math.sin(T * 0.9), z: 1.7 + 1.1 * Math.sin(T * 1.3 + 1) }; }
  function night(c, V, X, Y, U, o) {
    var S = V.S, k = S.ph === 'go' ? 1 : S.ph === 'ready' ? clamp(1 - S.t / 0.6, 0, 1) : 0; if (k <= 0) return;
    var all = (o.all || o.W) + 60, h = o.H + 60, R = 0.25, w = Math.ceil(all * R), g, q, i, L, m = c.getTransform();
    if (!shade) shade = document.createElement('canvas'); if (shade.width !== w || shade.height !== Math.ceil(h * R)) { shade.width = w; shade.height = Math.ceil(h * R); }
    g = shade.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'copy'; g.fillStyle = 'rgba(16,14,44,' + (o.me < 0 || SQ.behind(S, o.me) ? 0.84 : 0.95) * k + ')'; g.fillRect(0, 0, shade.width, shade.height);
    g.globalCompositeOperation = 'destination-out'; g.setTransform(R, 0, 0, R, 20 * R, 20 * R);
    function hole(x, y, z, r, a, hard) {
      var p = SQ.project(x, y, z), px = X(p.x), py = Y(p.y), f; r *= U * p.s; f = g.createRadialGradient(px, py, r * (hard || 0), px, py, r); f.addColorStop(0, 'rgba(0,0,0,' + a + ')'); f.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = f; g.fillRect(px - r, py - r, r * 2, r * 2); return [px, py, r];
    }
    if (S.ps[o.me] && !S.ps[o.me].off) { q = S.ps[o.me]; hole(q.x, q.y + 0.42, q.z, 1.05, 0.9, 0.25); }
    (V.props || []).forEach(function (b) {
      if (b.k === 3) hole(b.x, 0.95, b.z, 0.75 + 0.05 * Math.sin(o.t * 11) + 0.03 * Math.sin(o.t * 17), 0.62);            // the candles
      else if (b.k > 2 && !b.off) hole(b.x, 0.15, b.z, 0.5, 0.4);
    });
    if (V.star && V.star.x != null) hole(V.star.x, 0, V.star.z || 0, 0.6, 0.45); if (V.kind === 'cake') hole(0, 1.2, SQ.DEEP, 1.1, 0.22);
    L = S.ph === 'go' ? lamp(S) : null; if (L) L = hole(L.x, 0.4, L.z, 1.15, 0.93, 0.82);
    c.drawImage(shade, -20, -20, w / R, shade.height / R);
    if (L) { c.fillStyle = 'rgba(255,226,140,.13)'; ell(c, L[0], L[1], L[2] * 0.93, L[2] * 0.93); c.fill(); }
    // the eyes, on top of the dark, where nobody nearer is in the way
    var os = S.ps.map(function (p) { return p.off ? null : SQ.outline(p); }), cs = (V.props || []).map(function (b) { return b.k < 3 && !b.down ? SQ.cutout(b) : null; }), pile = V.kind === 'pile';
    function near(p) { return pile ? p.z - p.y * 0.5 : p.z; }
    c.globalAlpha = k;
    seen.forEach(function (e) {
      var u = e[1], p = e[2], n = S.ps.indexOf(p), a = n < 0 || !os[n] ? null : SQ.faceAt(os[n]), ex = u * 0.135, ey = -u * 0.045, r = u * 0.105, t = o.t, look = clamp((p.vx || 0) * 0.4, -1, 1) * u * 0.03, blink = (t * 0.37 + (p.i || 0) * 0.31) % 1 > 0.972;
      if (p.off || blink) return; c.setTransform(e[0]); c.scale(e[3], e[4]);
      [-1, 1].forEach(function (s) {
        if (a) { var dx = s * a.rx * 0.45, x = a.x + Math.cos(os[n].a) * dx, y = a.y + Math.sin(os[n].a) * dx; if (os.some(function (b, j) { return b && j !== n && near(S.ps[j]) < near(p) && SQ.inBody(b, x, y); }) || cs.some(function (b, j) { return b && V.props[j].z < p.z && SQ.inBody(b, x, y); })) return; }
        if (p.down > 0) { c.strokeStyle = C.white; c.lineWidth = u * 0.045; c.lineCap = 'round'; c.beginPath(); c.moveTo(s * ex - r * 0.7, ey - r * 0.7); c.lineTo(s * ex + r * 0.7, ey + r * 0.7); c.moveTo(s * ex + r * 0.7, ey - r * 0.7); c.lineTo(s * ex - r * 0.7, ey + r * 0.7); c.stroke(); return; }
        c.fillStyle = C.white; ell(c, s * ex, ey, r * 0.92, r * 1.3, s < 0 ? 0.09 : -0.09); c.fill(); c.fillStyle = C.ink; ell(c, s * ex * 0.94 + look, ey + r * 0.12, r * 0.6, r * 0.8); c.fill();
      });
    });
    c.setTransform(m); c.globalAlpha = 1;
  }
  // At Sea: the portholes, with a sea that stays level while the cabin doesn't, and the lamp that swings
  function cabin(c, V, X, Y, U, tip, t) {
    var i, j, q, r, z = SQ.DEEP + 0.35, n = V.half > 3.4 ? 2 : 1;
    for (i = -n; i <= n; i++) {
      q = SQ.project(i * Math.min(1.9, V.half * 0.72 / n), 2.75, z); r = U * q.s * 0.5; c.save(); c.translate(X(q.x), Y(q.y)); c.save(); ell(c, 0, 0, r, r); c.clip(); c.fillStyle = '#cdeefb'; c.fillRect(-r, -r, r * 2, r * 2);
      c.save(); c.rotate(-tip * 0.34); c.translate(0, r * (0.12 + 0.16 * Math.sin(t * 1.9 + i * 0.5))); c.fillStyle = '#58b4d9'; wave(c, r, -0.12, t * 1.4 + i * 2); c.fillStyle = '#2b86b8'; wave(c, r, 0.12, -t * 1.1 + i); c.restore();
      c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.moveTo(-r * 0.75, -r * 0.1); c.lineTo(-r * 0.05, -r); c.lineTo(r * 0.25, -r); c.lineTo(-r * 0.75, r * 0.3); c.fill(); c.restore();
      c.lineWidth = r * 0.26; c.strokeStyle = '#8f5f1e'; ell(c, 0, r * 0.05, r * 1.06, r * 1.06); c.stroke(); c.strokeStyle = '#d9a84c'; ell(c, 0, 0, r * 1.06, r * 1.06); c.stroke(); c.lineWidth = r * 0.05; c.strokeStyle = '#ffe3a1'; c.beginPath(); c.arc(0, 0, r * 1.13, 3.5, 5.2); c.stroke();
      c.fillStyle = '#8f5f1e'; for (j = 0; j < 8; j++) { ell(c, Math.cos(j * Math.PI / 4 + 0.4) * r * 1.06, Math.sin(j * Math.PI / 4 + 0.4) * r * 1.06, r * 0.05, r * 0.05); c.fill(); } c.restore();
    }
    lamps(c, V, X, Y, U, tip, t);
  }
  function lamps(c, V, X, Y, U, tip, t) {
    var i, q, r, z = SQ.DEEP + 0.35;
    for (i = -1; i <= 1; i += 2) { q = SQ.project(i * Math.min(3, V.half * 1.02), 5.4, z * 0.7); c.save(); c.translate(X(q.x), Y(q.y)); c.rotate(-tip * 0.3 + Math.sin(t * 2.3 + i) * 0.02); r = U * q.s; c.strokeStyle = '#5b3a1e'; c.lineWidth = r * 0.05; c.beginPath(); c.moveTo(0, -r * 2); c.lineTo(0, r * 1.75); c.stroke(); c.translate(0, r * 0.7);
    c.fillStyle = 'rgba(255,232,150,.22)'; ell(c, 0, r * 1.34, r * 0.62, r * 0.62); c.fill(); c.fillStyle = '#ffe9a8'; ell(c, 0, r * 1.32, r * 0.17, r * 0.2); c.fill(); c.fillStyle = '#c98f35'; c.beginPath(); c.moveTo(-r * 0.12, r * 1.02); c.lineTo(r * 0.12, r * 1.02); c.lineTo(r * 0.36, r * 1.26); c.lineTo(-r * 0.36, r * 1.26); c.fill(); c.restore(); }
  }
  // the open deck: what doesn't move (the room picture) and what does
  function sky(g, mid, by, U, W) {
    var b = g.createLinearGradient(0, 0, 0, by); b.addColorStop(0, '#8fd6f2'); b.addColorStop(0.25, '#8fd6f2'); b.addColorStop(1, '#f1f8e6'); g.fillStyle = b; g.fillRect(0, 0, W, by);
    [[-2.3, 4.3, 0.8], [2.2, 3.5, 0.62], [0.5, 5.2, 0.55]].forEach(function (q) {
      g.fillStyle = 'rgba(255,255,255,.8)'; [[-0.8, 0.1, 0.5, 0.3], [0, -0.12, 0.62, 0.48], [0.75, 0.08, 0.55, 0.34], [0, 0.2, 1.25, 0.24]].forEach(function (e) { ell(g, mid + (q[0] + e[0] * q[2]) * U, by - (q[1] - e[1] * q[2]) * U, e[2] * q[2] * U, e[3] * q[2] * U); g.fill(); });
    });
  }
  function deck(c, V, X, Y, U, tip, t) {
    var q = SQ.project(0, 0, SQ.DEEP + 0.35), k = U * q.s, x = X(q.x), y = Y(q.y), e = V.half + 0.75, w = 20 * k, i, j, a, b;
    c.save(); c.beginPath(); c.rect(x - w, y - 9 * k, w * 2, 9 * k); c.clip(); c.translate(x, y - (2 + 0.07 * Math.sin(t * 1.9)) * k); c.rotate(-tip * 0.1);
    c.fillStyle = '#8fc3a4'; ell(c, -1.7 * k, 0.06 * k, 1.1 * k, 0.42 * k); c.fill(); c.fillStyle = '#7ab292'; ell(c, -2.4 * k, 0.06 * k, 0.8 * k, 0.28 * k); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.moveTo(1.9 * k, -0.62 * k); c.lineTo(1.9 * k, -0.08 * k); c.lineTo(2.3 * k, -0.08 * k); c.fill(); c.fillStyle = '#f3a65a'; c.beginPath(); c.moveTo(1.84 * k, -0.5 * k); c.lineTo(1.84 * k, -0.08 * k); c.lineTo(1.6 * k, -0.08 * k); c.fill(); c.fillStyle = '#7d4c28'; c.fillRect(1.58 * k, -0.06 * k, 0.72 * k, 0.12 * k);
    for (j = 0; j < 4; j++) { c.fillStyle = ['#83cbe3', '#5fb8da', '#439fcb', '#2f8abb'][j]; c.beginPath(); c.moveTo(-w, 6 * k); for (i = 0; i <= 90; i++) c.lineTo((i / 45 - 1) * w, (j * (0.2 + j * 0.08) + (0.015 + 0.03 * j) * Math.sin(i * (1.5 - j * 0.2) + t * (j % 2 ? -1.3 : 1.5) + j * 2)) * k); c.lineTo(w, 6 * k); c.fill(); }
    c.restore(); c.save(); c.translate(x, y);
    c.strokeStyle = '#6d4322'; c.lineWidth = 0.035 * k; c.beginPath(); c.moveTo(-e * k, -5.3 * k); c.quadraticCurveTo(tip * 0.7 * k, -3.9 * k, e * k, -5.3 * k); c.stroke();
    for (i = 1; i < 12; i++) { a = i / 12; b = (-5.3 + 2.8 * a * (1 - a)) * k; j = ((a * 2 - 1) * e + 1.4 * a * (1 - a) * tip) * k; c.fillStyle = ['#ff5a5f', '#ffd23f', '#3ec1d3', '#fff'][i % 4]; c.beginPath(); c.moveTo(j - 0.15 * k, b); c.lineTo(j + 0.15 * k, b); c.lineTo(j + (0.05 * Math.sin(t * 3 + i) - tip * 0.12) * k, b + 0.36 * k); c.fill(); }
    for (i = -1; i < 2; i += 2) { c.fillStyle = '#7d4c28'; c.fillRect((i * e - 0.15) * k, -9 * k, 0.3 * k, 9 * k); c.fillStyle = 'rgba(255,220,170,.35)'; c.fillRect((i * e - 0.1) * k, -9 * k, 0.07 * k, 9 * k); }
    c.fillStyle = '#d9c7a2'; for (i = -26; i <= 26; i++) c.fillRect((i * 0.72 - 0.05) * k, -1.15 * k, 0.1 * k, 0.8 * k); c.fillStyle = '#fff6e2'; for (i = -26; i <= 26; i++) c.fillRect((i * 0.72 - 0.05) * k, -1.15 * k, 0.05 * k, 0.8 * k);
    c.fillStyle = '#f3e7cd'; c.fillRect(-w, -0.42 * k, w * 2, 0.42 * k); c.fillStyle = '#cfb98f'; c.fillRect(-w, -0.09 * k, w * 2, 0.09 * k);
    c.fillStyle = '#8a5a33'; c.fillRect(-w, -0.47 * k, w * 2, 0.07 * k); c.fillRect(-w, -1.24 * k, w * 2, 0.15 * k); c.fillStyle = '#c98d57'; c.fillRect(-w, -1.24 * k, w * 2, 0.05 * k);
    c.translate(-Math.min(2.1, e * 0.7) * k, -0.78 * k); c.rotate(-tip * 0.12); c.lineWidth = 0.21 * k; c.strokeStyle = '#fff'; ell(c, 0, 0, 0.36 * k, 0.36 * k); c.stroke(); c.strokeStyle = '#ff5a5f'; for (i = 0; i < 4; i++) { c.beginPath(); c.arc(0, 0, 0.36 * k, i * Math.PI / 2 + 0.42, i * Math.PI / 2 + 1.15); c.stroke(); }
    c.restore();
  }
  // the hold: timbers, crates and barrels at the back, and a net of oranges that swings with the lamps
  function hold(g, mid, bw, by, U, W) {
    var i, j, x, y, a, h = U * 0.44; for (i = 0; i * h < by; i++) { y = by - (i + 1) * h; g.fillStyle = i % 2 ? '#8b5e3c' : '#825636'; g.fillRect(0, y, W, h); g.fillStyle = 'rgba(48,24,10,.4)'; g.fillRect(0, y, W, U * 0.03); g.fillStyle = 'rgba(255,214,160,.08)'; g.fillRect(0, y + U * 0.03, W, U * 0.05); }
    for (i = -2; i <= 2; i++) { x = mid + i * bw * 0.46; g.fillStyle = '#5d3b22'; g.fillRect(x - U * 0.15, 0, U * 0.3, by); g.fillStyle = 'rgba(255,214,160,.16)'; g.fillRect(x - U * 0.15, 0, U * 0.06, by); g.fillStyle = '#4a2d18'; for (j = 1; j < 6; j++) { ell(g, x, by - j * U * 1.1, U * 0.045, U * 0.045); g.fill(); } }
    a = g.createLinearGradient(0, 0, 0, by); a.addColorStop(0, 'rgba(255,238,190,.34)'); a.addColorStop(1, 'rgba(255,238,190,.06)'); g.fillStyle = a; g.beginPath(); g.moveTo(mid - U * 0.8, 0); g.lineTo(mid + U * 0.8, 0); g.lineTo(mid + U * 2, by); g.lineTo(mid - U * 2, by); g.fill();
    function crate(x, y, w) { g.fillStyle = '#b98a54'; g.fillRect(x, y - w, w, w); g.fillStyle = 'rgba(70,38,14,.35)'; for (var n = 1; n < 4; n++) g.fillRect(x, y - w + n * w / 4, w, w * 0.025); g.strokeStyle = '#96683a'; g.lineWidth = w * 0.12; g.beginPath(); g.moveTo(x + w * 0.1, y - w * 0.1); g.lineTo(x + w * 0.9, y - w * 0.9); g.stroke(); g.strokeRect(x + w * 0.06, y - w * 0.94, w * 0.88, w * 0.88); g.strokeStyle = 'rgba(60,32,12,.6)'; g.lineWidth = w * 0.025; g.strokeRect(x, y - w, w, w); }
    function barrel(x, y, w) { var h = w * 1.25; g.fillStyle = '#9a6538'; g.beginPath(); g.moveTo(x - w * 0.38, y); g.quadraticCurveTo(x - w * 0.62, y - h / 2, x - w * 0.38, y - h); g.lineTo(x + w * 0.38, y - h); g.quadraticCurveTo(x + w * 0.62, y - h / 2, x + w * 0.38, y); g.fill(); g.strokeStyle = 'rgba(60,32,12,.5)'; g.lineWidth = w * 0.03; for (var n = -1; n < 2; n++) { g.beginPath(); g.moveTo(x + n * w * 0.18, y); g.quadraticCurveTo(x + n * w * 0.3, y - h / 2, x + n * w * 0.18, y - h); g.stroke(); } g.fillStyle = '#6f7480'; g.fillRect(x - w * 0.46, y - h * 0.86, w * 0.92, h * 0.08); g.fillRect(x - w * 0.46, y - h * 0.22, w * 0.92, h * 0.08); g.fillStyle = '#7c4f2a'; ell(g, x, y - h, w * 0.38, w * 0.08); g.fill(); }
    crate(mid - bw * 0.98, by, U * 0.95); crate(mid - bw * 0.98 + U * 1.02, by, U * 0.72); crate(mid - bw * 0.98 + U * 0.12, by - U * 0.95, U * 0.7); barrel(mid + bw * 0.98 - U * 0.45, by, U * 0.85); barrel(mid + bw * 0.98 - U * 1.35, by, U * 0.7); crate(mid + bw * 0.98 - U * 0.85, by - U * 1.06, U * 0.6);
  }
  function below(c, V, X, Y, U, tip, t) {
    var q = SQ.project(Math.min(1.3, V.half * 0.45), 5.4, SQ.DEEP + 0.35), r = U * q.s, i; c.save(); c.translate(X(q.x), Y(q.y)); c.rotate(-tip * 0.26 + Math.sin(t * 2 + 1) * 0.02); c.strokeStyle = '#d8c08c'; c.lineWidth = r * 0.045; c.beginPath(); c.moveTo(0, -r * 2); c.lineTo(0, r * 1.45); c.stroke(); c.translate(0, r * 1.95);
    [[-0.2, 0.16], [0.2, 0.18], [0, 0.3], [-0.12, -0.1], [0.14, -0.08], [0, 0.06]].forEach(function (o, n) { c.fillStyle = n % 2 ? '#f79a3a' : '#ffb14e'; ell(c, o[0] * r, o[1] * r, r * 0.19, r * 0.19); c.fill(); });
    c.lineWidth = r * 0.03; for (i = -1; i < 2; i++) { c.beginPath(); c.moveTo(0, -r * 0.5); c.quadraticCurveTo(i * r * 0.85 + r * 0.06, 0, 0, r * 0.52); c.stroke(); c.beginPath(); c.moveTo(-r * 0.36, i * r * 0.2); c.quadraticCurveTo(0, i * r * 0.2 + r * 0.14, r * 0.36, i * r * 0.2); c.stroke(); } c.restore(); lamps(c, V, X, Y, U, tip, t);
  }
  function wave(c, r, y, a) { c.beginPath(); c.moveTo(-r * 1.6, r * 2); for (var i = 0; i <= 12; i++) c.lineTo(r * (i / 12 * 3.2 - 1.6), r * (y + 0.07 * Math.sin(i * 1.3 + a))); c.lineTo(r * 1.6, r * 2); c.fill(); }
  /* Bad Mirror. of[i] is whose reflection i is, -1 for a real one. A pair wears the real one's colour: a ring round both pairs of feet. */
  function pairs(V) { var of = V.kind !== 'mirror' ? null : V.S && V.S.kind === 'mirror' ? SQ.cast(V.S) : V.of; return of && of.length === V.ps.length ? of : null; }
  // where a reflection of p would be
  function across(p) { return { x: -p.x, y: p.y, z: p.z, flat: p.flat, down: p.down, side: -(p.side || 1), vx: 0 }; }
  // the glass is seen edge on, so it is drawn a little wider than it is: the floor behind it tinted, a pale sheet and a gold frame
  function glass(c, V, X, Y, U) {
    function at(x, y, z) { var q = SQ.project(x, y, z); return [X(q.x), Y(q.y)]; }
    function path(l) { c.beginPath(); l.forEach(function (q, i) { c[i ? 'lineTo' : 'moveTo'](q[0], q[1]); }); c.closePath(); }
    var D = SQ.DEEP, e = V.half + 0.3, w = 0.13, H = 2.15, i;
    path([at(0, 0, 0), at(e, 0, 0), at(e, 0, D), at(0, 0, D)]); c.fillStyle = 'rgba(120,215,255,.22)'; c.fill();
    path([at(-w, 0, 0), at(w, 0, 0), at(w, H, 0), at(w * 0.7, H, D), at(-w * 0.7, H, D), at(-w, H, 0)]); c.fillStyle = 'rgba(200,244,255,.55)'; c.fill();
    c.lineJoin = c.lineCap = 'round';
    for (i = 0; i < 2; i++) {
      c.strokeStyle = i ? '#f2c14e' : C.ink; c.lineWidth = U * (i ? 0.075 : 0.13);
      path([at(-w, 0, 0), at(w, 0, 0), at(w, H, 0), at(-w, H, 0)]); c.stroke(); c.beginPath(); c.moveTo.apply(c, at(0, H, 0)); c.lineTo.apply(c, at(0, H, D)); c.lineTo.apply(c, at(0, 0, D)); c.stroke();
    }
    c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = U * 0.035; c.beginPath(); c.moveTo.apply(c, at(-w * 0.45, H * 0.62, 0)); c.lineTo.apply(c, at(w * 0.35, H * 0.88, 0)); c.moveTo.apply(c, at(-w * 0.45, H * 0.42, 0)); c.lineTo.apply(c, at(w * 0.45, H * 0.74, 0)); c.stroke();
  }
  // is i in my pair? (With an odd number of people one real one has two copying, and all three count.)
  function ours(of, me, i) { var real = of[i] < 0 ? i : of[i]; return me >= 0 && (real === me || real === of[me]); }
  // a spare sheet as big as the picture. People drawn on it are laid down as one see-through layer, so no arm shows through a body
  var spare = null, QUIET = 0.42;
  function sheet(c) {
    var a = c.canvas, g; if (!spare) spare = document.createElement('canvas'); if (spare.width !== a.width || spare.height !== a.height) { spare.width = a.width; spare.height = a.height; }
    g = spare.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, a.width, a.height); g.setTransform(c.getTransform()); return g;
  }
  function lay(c, a) { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = a; c.drawImage(spare, 0, 0); c.restore(); }
  function rings(c, V, of, me, X, Y, U, t) {
    V.ps.forEach(function (p, i) {
      if (p.off) return; var real = of[i] < 0 ? i : of[i], mine = ours(of, me, i), q = SQ.project(p.x, 0, p.z), r = U * q.s * (mine && !V.photo ? 0.6 + 0.04 * Math.sin(t * 7) : 0.54), k;
      if (me >= 0 && !mine) return;
      for (k = 0; k < 2; k++) { c.strokeStyle = k ? look(V, real).c : mine ? C.paper : C.ink; c.lineWidth = U * q.s * (k ? 0.11 : mine ? 0.21 : 0.16); ell(c, X(q.x), Y(q.y), r, r * 0.38); c.stroke(); }
    });
  }
  // the outline of where a copy should be, for your own pair while it is on and for every copy in a photo. Green once it is close enough to pay well
  function ghosts(c, V, of, me, X, Y, U) {
    V.ps.forEach(function (p, i) {
      var j = of[i]; if (j < 0 || !V.ps[j] || p.off || V.ps[j].off || !V.photo && i !== me && j !== me) return;
      var a = across(V.ps[j]), o = SQ.outline(a), good = Math.hypot(a.x - p.x, a.z - p.z, (a.y - p.y) * SQ.MIRROR.up) < SQ.MIRROR.far - (SQ.MIRROR.far - SQ.MIRROR.near) * 0.75, k;
      c.save(); c.translate(X(o.x), Y(o.y)); c.rotate(-o.a); c.setLineDash([U * 0.11, U * 0.08]); pillow(c, o.w * U, o.h * U, SQ.PEAR); c.fillStyle = good ? 'rgba(90,230,130,.3)' : 'rgba(255,255,255,.2)'; c.fill();
      for (k = 0; k < 2; k++) { c.strokeStyle = k ? (good ? '#4fd86b' : look(V, j).c) : C.ink; c.lineWidth = U * o.s * (k ? 0.06 : 0.11); c.stroke(); }
      c.restore();
    });
  }
  // an arrow from the real one to whoever copies them: yours only
  function link(c, V, of, me, X, Y, U, t) {
    V.ps.forEach(function (p, i) {
      var j = of[i]; if (j < 0 || i !== me && j !== me || p.off || !V.ps[j] || V.ps[j].off) return;
      var a = SQ.outline(V.ps[j]), b = SQ.outline(p), x0 = X(a.x), y0 = Y(a.y + a.h * 0.55), x1 = X(b.x), y1 = Y(b.y + b.h * 0.55), up = U * 0.75, mx = (x0 + x1) / 2, my = Math.min(y0, y1) - up, d = Math.atan2(y1 - my, x1 - mx), k, s = U * 0.16;
      c.save(); c.lineCap = c.lineJoin = 'round';
      for (k = 0; k < 2; k++) {
        c.strokeStyle = k ? look(V, j).c : C.paper; c.lineWidth = U * (k ? 0.07 : 0.14); c.setLineDash([U * 0.14, U * 0.13]); c.lineDashOffset = -t * U * 0.6; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(mx, my, x1, y1); c.stroke();
        c.setLineDash([]); c.beginPath(); c.moveTo(x1 - Math.cos(d - 0.55) * s, y1 - Math.sin(d - 0.55) * s); c.lineTo(x1, y1); c.lineTo(x1 - Math.cos(d + 0.55) * s, y1 - Math.sin(d + 0.55) * s); c.stroke();
      }
      c.restore();
    });
  }
  function scene(c, V, o) {
    seen = V.tw === 'dark' && !V.photo && V.S ? [] : null;
    var U = o.U, cx = o.W / 2, pr = o.pr || 1, r = roomFor(U, V.half, place(V), V.photo || o.soft, V.photo ? 0 : 2 * Math.max(cx - o.x * U, (o.all || o.W) - cx + o.x * U) / U + 0.4, pr), rs = U / r.U, X = function (v) { return cx + (v - o.x) * U; }, Y = function (v) { return o.y - v * U; }, p, q, k; if (Math.abs(rs - 1) < 0.001) c.drawImage(r.c, Math.round(X(0) - r.mid), Math.round(o.y - r.base)); else c.drawImage(r.c, Math.round((X(0) - r.mid * rs) * pr) / pr, Math.round((o.y - r.base * rs) * pr) / pr, r.c.width * rs, r.c.height * rs);
    // a wide screen shows more than the painting: its outermost bit goes on to the edge
    k = X(0) - r.mid * rs; q = k + r.c.width * rs; if (k > 0) c.drawImage(r.c, 0, 0, 2, r.c.height, 0, o.y - r.base * rs, k + 1, r.c.height * rs); if (q < (o.all || o.W)) c.drawImage(r.c, r.c.width - 2, 0, 2, r.c.height, q - 1, o.y - r.base * rs, (o.all || o.W) - q + 2, r.c.height * rs);
    if (V.photo && V.tw === 'dark') { c.fillStyle = 'rgba(20,18,60,.5)'; c.fillRect(-20, -20, (o.all || o.W) + 40, o.H + 40); }
    var tip = V.tw !== 'sea' ? 0 : V.photo ? SQ.fan(V) : V.S ? SQ.heel(V.S) : 0; if (V.tw === 'sea' || (SETS[place(V)] || {}).ship) ({ deck: deck, hold: below }[place(V)] || cabin)(c, V, X, Y, U, tip, o.t);
    var wind = 0; if (V.tw === 'wind') { wind = gale(V, o.t); k = SQ.fan(V.photo ? V : V.S || V); q = SQ.project(-k * (V.half + 0.15), 0, SQ.DEEP + 0.35); blower(c, X(q.x), Y(q.y), U * q.s * 1.15, k, V.air.a, V.air.s, Math.abs(wind), o.t); gusts(c, V, X, Y, U, o.t, wind, 0); }
    if (V.order) zone(c, V, X, Y, U, o.t); poses(V); var pile = V.kind === 'pile', left = 0; if (V.kind === 'ball') towels(c, V, X, Y, U, o.t); if (V.kind === 'cake' && V.props && V.props[0] && V.props[0].k === 3) { q = SQ.project(0, 0, SQ.DEEP + 0.3); granny(c, X(q.x), Y(q.y), U * q.s, V.eye || 0, o.t, V.photo); left = SQ.cakeLeft({ n: V.ps.length, hold: V.bits }) / SQ.cakeLeft({ n: V.ps.length, hold: 0 }); }
    // where the next stool lands
    if (V.kind === 'stools') (V.props || []).forEach(function (b) { if (!(b.due > 0 && b.due < 0.95)) return; q = SQ.project(b.x, 0, b.z); k = U * q.s * (0.5 + 0.45 * b.due); ell(c, X(q.x), Y(q.y), k, k * 0.42); c.fillStyle = 'rgba(255,194,46,.55)'; c.fill(); c.strokeStyle = C.ink; c.lineWidth = U * 0.09; c.stroke(); c.strokeStyle = C.star; c.lineWidth = U * 0.055; c.stroke(); });
    if (V.star) { q = SQ.project(V.star.x, 0, V.star.z); k = V.order === 'star' ? 1.45 : 1; c.save(); c.translate(X(q.x), Y(q.y)); c.scale(1, 0.46); c.rotate(o.t * 0.5); star(c, 0, 0, U * 0.62 * k * q.s, 0); c.fillStyle = C.star; c.fill(); c.lineWidth = U * 0.05; c.strokeStyle = C.starD; c.stroke(); c.restore(); }
    var of = pairs(V), me = !V.photo && o.me >= 0 ? o.me : -1; if (of) { glass(c, V, X, Y, U); rings(c, V, of, me, X, Y, U, o.t); }
    // Who Was It?: the dog joins the things on stage, and after the flash so does the cloud, on whoever it was
    var props = V.props || [], bad = blamed(V), at = null; if (V.kind === 'who') {
      if (!V.photo && V.S) { k = SQ.dog(V.S); props = props.filter(function (b) { return b.k !== 15; }).concat([{ x: k.x, z: k.z, k: 15, down: k.face, walk: k.walk }]); }
      if (bad >= 0) at = bad < V.ps.length ? V.ps[bad] : props.filter(function (b) { return b.k === 15; })[0] || null;
      if (at) { reach(c, at.x, at.z, X, Y); c.fillStyle = 'rgba(150,210,60,.45)'; c.fill(); c.strokeStyle = STINK.d; c.lineWidth = U * 0.06; c.stroke(); props = props.concat([{ x: at.x, z: at.z + 0.06, k: 16, down: 0 }]); }
      else if (me >= 0 && V.ps[me] && !V.ps[me].off) mine(c, V.ps[me].x, V.ps[me].z, X, Y, U);
    }
    var order = V.ps.map(function (p, i) { return [p.z - (pile ? p.y * 0.5 : 0), i, p.off || V.S && SQ.behind(V.S, i)]; }).filter(function (q) { return !q[2]; }).concat(props.map(function (b, i) { return [b.k === 6 ? SQ.pieAt(b).z - 0.02 : b.k === 10 ? 98 : b.k === 16 ? 97 : b.k === 11 ? b.z : b.down && b.k !== 7 && b.k !== 9 && b.k < 12 && !(b.k === 4 && V.kind === 'pie') ? 99 : b.z + (b.k === 5 ? 0.08 : -0.001), 100 + i]; })).concat(V.kind === 'scarf' ? ropes(V) : []).sort(function (a, b) { return b[0] - a[0]; });
    if (V.kind === 'ducks' && !V.photo) doors(c, V, X, Y, U);
    order.forEach(function (e) { if (e[1] >= 200) return rope(c, V, e[1] - 200, X, Y, U, o.t, 1); if (e[1] >= 100) { p = props[e[1] - 100]; if (p.k === 10 || p.k === 11 || p.k === 14 || p.k === 16) return; if (p.k === 15) { q = SQ.project(p.x, 0, p.z); c.fillStyle = C.shade; ell(c, X(q.x), Y(q.y), U * 0.42 * q.s, U * 0.11 * q.s); c.fill(); return; } if (p.k >= 12) { q = SQ.project(p.x, 0, p.z); c.fillStyle = C.shade; ell(c, X(q.x), Y(q.y), U * 0.3 * q.s, U * 0.09 * q.s); c.fill(); return; } if (p.k === 6) { if (p.x >= SQ.GONE) return; p = SQ.pieAt(p); q = SQ.project(p.x, 0, p.z); c.fillStyle = C.shade; ell(c, X(q.x), Y(q.y), U * 0.26 * q.s, U * 0.09 * q.s); c.fill(); return; } if (p.k === 7) { q = SQ.project(p.x, 0, p.z); k = 1 - bounce(V, p, o.t)[0] * 0.15; c.fillStyle = C.shade; ell(c, X(q.x) + U * 0.05, Y(q.y), U * 0.64 * q.s * k, U * 0.24 * q.s * k); c.fill(); return; } if (p.k === 9) { q = SQ.project(p.x, 0, p.z); c.fillStyle = C.shade; ell(c, X(q.x), Y(q.y), U * 0.25 * q.s, U * 0.085 * q.s); c.fill(); return; } k = p.due > 0 ? clamp(1 - p.due / 0.8, 0, 1) : 1; if (p.down && !(p.k === 4 && V.kind === 'pie') || !k) return; if (p.k === 5) k *= 0.8; q = SQ.project(p.x, 0, p.z); c.fillStyle = C.shade; ell(c, X(q.x) + U * 0.05, Y(q.y), U * 0.62 * q.s * k, U * (p.k > 2 ? 0.22 : 0.16) * q.s * k); c.fill(); return; } p = V.ps[e[1]]; if (p.tops && pile || V.kind === 'seesaw' && !p.off) return; q = SQ.project(p.x, 0, p.z); k = 1 - clamp(p.y * 0.35, 0, 0.5); c.fillStyle = C.shade; ell(c, X(q.x) + U * 0.05, Y(q.y) + U * 0.02, U * 0.56 * q.s * k, U * 0.2 * q.s * k); c.fill(); });
    if (V.phone) { q = SQ.project(V.phone.x, 0.35, V.phone.z); c.strokeStyle = C.star; c.lineWidth = U * 0.06; k = 0.5 + 0.12 * Math.sin(o.t * 6); ell(c, X(q.x), Y(q.y - 0.35 * q.s), U * k, U * k * 0.4); c.stroke(); handset(c, X(q.x), Y(q.y) - Math.sin(o.t * 4) * U * 0.06, U * 1.2, Math.sin(o.t * 3) * 0.3); }
    function one(e) {
      if (e[1] >= 200) return rope(c, V, e[1] - 200, X, Y, U, o.t);
      if (e[1] >= 100) { p = props[e[1] - 100]; if (p.k === 10) { seesaw(c, V, X, Y, U); return; } if (p.k === 11) { cat(c, V, p, X, Y, U, o.t); return; }
        if (p.k === 14) return; if (p.k === 15) { q = SQ.project(p.x, 0, p.z); pup(c, X(q.x), Y(q.y), U * q.s * 1.15, p.down, p.walk ? o.t * 16 : 0, bad === V.ps.length ? 'oops' : p.walk ? 'pant' : ''); return; } if (p.k === 16) { q = SQ.project(p.x, 0, p.z); k = U * q.s; fluff(c, X(q.x), Y(q.y) - k * 0.95, k * 0.78, BIG, k * 0.05); return; }
        if (p.k >= 12) { k = p.k === 13 ? clamp((p.age || 0) / SQ.HATS.fly, 0, 1) : -1; q = SQ.project(p.x, k < 0 ? 0 : (1 - k) * 1.1 + Math.sin(k * Math.PI) * (V.ps.length > 5 ? 1.2 : 0.6), p.z); c.save(); c.translate(X(q.x), Y(q.y)); if (k >= 0) { c.translate(0, -U * q.s * 0.12); c.rotate(o.t * 14 + e[1]); c.translate(0, U * q.s * 0.12); } topper(c, p.down | 0, U * q.s * (k >= 0 && V.ps.length > 5 ? 0.85 : 1.15)); c.restore(); return; } if (p.k === 6) { if (p.x < SQ.GONE) flying(c, p, X, Y, U); return; } q = SQ.project(p.x, p.up || 0, p.z); if (p.k === 4 && V.kind === 'pie') trolley(c, X(q.x), Y(q.y), U * q.s, !p.down, o.t); else if (p.k === 7) { k = bounce(V, p, o.t); q = SQ.project(p.x, k[0], p.z); globe = { x: X(q.x), foot: Y(q.y), r: U * q.s * SQ.BALL.r, turn: (p.x + p.z * 0.4) / SQ.BALL.r, sq: k[1], hid: 0 }; globe.y = globe.foot - globe.r * (1 - globe.sq); beachball(c, globe.x, globe.foot, globe.r, globe.turn, globe.sq); } else if (p.k === 9) duckling(c, V, p, e[1] - 100, X(q.x), Y(q.y), U * q.s, o.t); else if (p.k < 3) board(c, p, X(q.x), Y(q.y), U); else if (p.k === 3) table(c, X(q.x), Y(q.y), U * q.s, left); else if (p.k === 4) basket(c, X(q.x), Y(q.y), U * q.s); else if (p.k === 8) { left = V.ps.findIndex(function (a, i) { return other(V, i) === p; }); k = left < 0 ? null : V.ps[left]; stand(c, X(q.x), Y(q.y), U * q.s, WOOL[Math.max(0, left)], k && !k.off ? clamp((k.x - p.x) * 0.06, -0.12, 0.12) : 0); } else if (!(p.up > 20)) stool(c, X(q.x), Y(q.y), U * q.s); return; }
      var i = e[1], held = V.hold === i; p = V.ps[i]; q = SQ.outline(p); if (V.photo) p.m = G.SQMove.still(p, V.ps, V.shot); else if (V.give && !q.a) { k = clamp(-(p.jig || 0) * 0.15, -0.12, 0.12) * V.give; q.y += q.h * k; q.h *= 1 + k; q.w /= 1 + k; } p.gale = wind; p.heel = tip; if (globe && !p.off) cover(q, X(q.x), Y(q.y), U); person(c, look(V, i), p, q, X(q.x), Y(q.y), U, o.t); if (p.mate >= 0) { k = wound(V, i); if (k >= 0) { wrap(c, q, X(q.x), Y(q.y), U, WOOL[k % 8], -0.05); wrap(c, q, X(q.x), Y(q.y), U, WOOL[k % 8], 0.55); } wrap(c, q, X(q.x), Y(q.y), U, WOOL[pair(V, i) % 8], 0.3, k < 0); }
      if (held && !V.photo) stick(c, X(q.x) + (q.w + 0.14 * q.s) * U, Y(q.y) - 0.02 * U, U * q.s);
    }
    // Bad Mirror while it is on: everybody outside your pair is pale and behind it, or you can't find your partner in a crowd
    var all = c, pale = of && me >= 0 ? order.filter(function (e) { return e[1] < 100 && !ours(of, me, e[1]); }) : [];
    if (pale.length) { c = sheet(all); pale.forEach(one); c = all; lay(c, QUIET); order = order.filter(function (e) { return pale.indexOf(e) < 0; }); }
    globe = null; order.forEach(one); if (globe && !V.photo) through(c, U);
    if (wind) gusts(c, V, X, Y, U, o.t, wind, 1);
    // puffs go over everybody, so that where one came up is never hidden behind somebody
    if (V.kind === 'who' && !at) props.forEach(function (b) { if (b.k !== 14) return; var age = b.show ? 0.5 : V.S && !V.photo ? SQ.puffAge(V.S, b) : -1; if (age >= 0 && age < SQ.WHO.hang) puffed(c, b, age, X, Y, U); });
    if (at) { q = SQ.project(at.x, 0, at.z); k = U * q.s; c.save(); c.globalAlpha = 0.85; [[-0.8, 0.12, 0.2], [0.78, 0.1, 0.24], [0.2, 0.04, 0.15]].forEach(function (w) { fluff(c, X(q.x) + w[0] * k, Y(q.y) - w[1] * k, k * w[2], SMALL, k * 0.03); }); c.restore();
      var ty = Y(q.y) - k * (bad < V.ps.length ? 2.05 : 1.75); c.save(); c.font = '400 ' + Math.round(U * 0.24) + 'px "Titan One",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = U * 0.1; c.strokeStyle = C.ink; c.fillStyle = C.star; var tx = clamp(X(q.x), U * 0.75, o.W - U * 0.75), say = bad < V.ps.length ? 'IT WAS ME' : 'WOOF. ME'; ty = Math.max(ty, U * 0.22); c.strokeText(say, tx, ty); c.fillText(say, tx, ty); c.restore(); }
    if (of) { ghosts(c, V, of, me, X, Y, U); if (me >= 0) link(c, V, of, me, X, Y, U, o.t); }
    if (V.photo && V.kind === 'ball') verdict(c, V, X, Y, U, o.W, o.H);
    if (V.photo && V.kind === 'wedding') crest(c, Math.min(o.W, o.H) * 0.11, o.H - Math.min(o.W, o.H) * 0.11, Math.min(o.W, o.H) * 0.08, V.win, true);
    if (V.photo && V.kind === 'sneeze') V.ps.forEach(function (p) { if (p.tick === 2 && !p.off) { var n = SQ.outline(p); spray(c, X(n.x), Y(n.y) - U * 0.1, U * 1.55, 0.3); } });
    // evidence: whoever Grandma caught is ringed on the photo
    V.ps.forEach(function (p) { if (!V.photo || !p.shock || p.off) return; q = SQ.outline(p); c.lineCap = 'round'; for (var i = 0; i < 2; i++) { c.strokeStyle = i ? C.star : C.ink; c.lineWidth = U * (i ? 0.075 : 0.15); c.beginPath(); c.ellipse(X(q.x), Y(q.y), (q.w + 0.3 * q.s) * U, (q.h + 0.24 * q.s) * U, -0.08, -1.2, TAU - 0.95); c.stroke(); } });
    // in a selfie the arm holding the phone reaches out of the bottom of the picture
    if (V.photo && V.hold >= 0 && V.ps[V.hold]) { p = V.ps[V.hold]; q = SQ.outline(p); if (!p.off) { var L = LOOKS[V.looks[V.hold] % LOOKS.length], ax = X(q.x) + q.w * U * 0.75, ay = Y(q.y) + q.h * U * 0.45; c.lineCap = 'round'; c.beginPath(); c.moveTo(ax, ay); c.quadraticCurveTo(ax + U * 0.3, ay + U * 0.1, o.W * 0.93, o.H * 1.12); c.strokeStyle = L.d; c.lineWidth = U * 0.34; c.stroke(); c.strokeStyle = L.c; c.lineWidth = U * 0.25; c.stroke(); } }
    if (seen) { night(c, V, X, Y, U, o); seen = null; }
    return { X: X, Y: Y };
  }
  // a photo: just what was inside the frame, on its own canvas
  function photo(pic, looks, w, bare) {
    if (pic.wide && !bare) return joined(pic.wide, looks, w);
    var c = document.createElement('canvas'), f = pic.frame, U = w / f.w, h = Math.round(f.h * U); c.width = w; c.height = h; var ps = pic.at.map(function (p, i) { var q = {}; for (var k in p) q[k] = p[k]; q.i = i; q.still = true; q.red = pic.tw === 'dark'; var hs = pic.kind === 'sneeze' && pic.hold > 0 ? pic.hold >> 3 * i & 7 : 0; q.tick = !(hs & 1) || p.down > 0 || p.flat > 0 ? 0 : hs & 4 ? 3 : hs & 2 ? 2 : 0.95; q.got = pic.kind === 'fans' && !!pic.rows && !!pic.rows[i] && pic.rows[i].pts >= SQ.FANS.got; q.shock = pic.kind === 'cake' && !!pic.rows && !!pic.rows[i] && pic.rows[i].by === 99; return q; });
    var who = pic.kind === 'who' && pic.rows && pic.rows[0] && pic.rows[0].by >= 0 ? pic.rows[0].by : -1; if (who >= 0) { var src = who < ps.length ? ps[who] : (pic.props || []).filter(function (b) { return b.k === 15; })[0]; if (src) ps.forEach(function (q, i) { if (i === who) q.oops = true; else if (SQ.fumed(null, q, src)) q.yuck = true; }); }
    scene(c.getContext('2d'), { who: who, ps: ps, looks: looks, star: pic.star, half: pic.half, kind: pic.kind, tw: pic.tw, order: (pic.order || '').replace(/^.*>/, ''), props: pic.props, hold: pic.kind === 'selfie' ? pic.hold : -1, win: wins(pic), bits: SQ.BITS[pic.kind] ? pic.hold : 0, of: pic.kind === 'mirror' && pic.rows ? pic.rows.map(function (r) { return r.by; }) : null, eye: 1, photo: true, shot: pic.s | 0 }, { x: f.x, y: h + (f.y - f.h / 2) * U, U: U, W: w, H: h, t: 0.3 + pic.frame.x }); if (!bare) corners(c); return c;
  }
  function corners(c) { var w = c.width, h = c.height, g = c.getContext('2d'), v = g.createRadialGradient(w / 2, h / 2, h * 0.3, w / 2, h / 2, w * 0.75); v.addColorStop(0, 'rgba(255,250,230,.12)'); v.addColorStop(1, 'rgba(43,33,64,.22)'); g.fillStyle = v; g.fillRect(0, 0, w, h); }
  // A Panorama: its strips side by side, each a hair higher or lower than the last, as when a phone stitches one together.
  function joined(l, looks, w) {
    var c = document.createElement('canvas'), n = l.length, s = Math.round(w / n), b = l.map(function (p) { return photo(p, looks, s, true); }), j = Math.round(b[0].height * 0.012), g = c.getContext('2d'); c.width = s * n; c.height = b[0].height - 2 * j;
    b.forEach(function (q, i) { g.drawImage(q, i * s, -j + [0, 1, -0.6, 0.5][i % 4] * j); }); corners(c); return c;
  }
  function portrait(c, L, x, y, U, mood, t) { var p = { x: 0, y: 0, z: 0, flat: 0, down: 0, smile: 1, i: 0, vx: 0, held: 0 }; for (var k in mood || {}) p[k] = mood[k]; var o = SQ.outline(p); person(c, typeof L === 'number' ? LOOKS[L % LOOKS.length] : L, p, o, x, y - o.y * U, U, t || 0); }

  // the two little photos on the card before a round: right and wrong. 0 is always you
  function at(x, z, o) { var p = { x: x, y: 0, z: z, vx: 0, flat: 0, down: 0, side: 1, off: 0, smile: 1, held: 0, ouch: 0, air: false }; for (var k in o || {}) p[k] = o[k]; return p; }
  var EX = {
    class: [{ frame: { x: 0, y: 1.12, w: 2.7, h: 2.05 }, at: [at(0, 0.7), at(-1.05, 1.5, { smile: 0.9 }), at(1.05, 1.5, { smile: 0.6 })] }, { frame: { x: 0, y: 1.12, w: 2.7, h: 2.05 }, at: [at(0.35, 1.7, { smile: 0 }), at(0.05, 0.7), at(-1.35, 1.2, { down: 0.8, side: 1 })] }],
    hide: [{ frame: { x: 0, y: 1.1, w: 2.9, h: 2.2 }, at: [at(-0.62, 1.7, { smile: 0 }), at(0.95, 1.2, { smile: 0 })], props: [{ x: -0.62, z: 0.8, k: 0, down: 0 }] }, { frame: { x: 0, y: 1.1, w: 2.9, h: 2.2 }, at: [at(0.35, 0.8, { smile: 0 }), at(-0.8, 1.9, { smile: 0 })], props: [{ x: -0.8, z: 1, k: 1, down: 0 }] }],
    orders: [{ frame: { x: 0, y: 1.32, w: 3.2, h: 2.43 }, say: 'jump', at: [at(0, 0.9, { air: true, y: 0.75, smile: 0 }), at(-1, 1.6, { air: true, y: 0.6, smile: 0 }), at(1, 1.6, { air: true, y: 0.45, smile: 0 })] }, { frame: { x: 0, y: 1.32, w: 3.2, h: 2.43 }, say: 'jump', at: [at(0, 0.9, { smile: 0 }), at(-1, 1.6, { air: true, y: 0.6, smile: 0 }), at(1, 1.6, { air: true, y: 0.5, smile: 0 })] }],
    selfie: [{ frame: { x: 0.2, y: 1.04, w: 2.6, h: 1.98 }, hold: 0, at: [at(0.1, 0.7), at(-0.75, 1.3, { smile: 0.8 }), at(1.05, 1.5, { smile: 0 })] }, { frame: { x: 0.35, y: 1.04, w: 2.6, h: 1.98 }, hold: 1, at: [at(-0.95, 1.2, { smile: 0, ouch: 0.3 }), at(0.4, 0.7), at(1.2, 1.4)] }]
  };
  EX.cake = [{ frame: { x: -0.3, y: 2.12, w: 5.2, h: 3.95 }, hold: 1 | 2 << 3, at: [at(-1.15, 1.1), at(1.15, 1.3, { smile: 0.8 })], rows: [{ by: -1 }, { by: -1 }], props: [{ x: 0, z: 3, k: 3, down: 0 }, { x: -2, z: 0.8, k: 4, down: 0 }] }, { frame: { x: -0.3, y: 2.12, w: 5.2, h: 3.95 }, hold: 1 | 2 << 3, at: [at(-1, 1, { vx: -3.4, smile: 0 }), at(1.15, 1.3, { smile: 0.8 })], rows: [{ by: 99 }, { by: -1 }], props: [{ x: 0, z: 3, k: 3, down: 0 }, { x: -2, z: 0.8, k: 4, down: 0 }] }];
  EX.stools = [{ frame: { x: 0, y: 1.36, w: 3.3, h: 2.5 }, hold: 1, at: [at(-0.1, 0.8, { y: SQ.SEAT }), at(-1.2, 1.7, { smile: 0 }), at(1.15, 1.5, { down: 0.7, side: 1 })], props: [{ x: -0.1, z: 0.8, k: 5, down: 0 }] }, { frame: { x: 0, y: 1.36, w: 3.3, h: 2.5 }, hold: 8, at: [at(-0.95, 0.8, { smile: 0 }), at(0.45, 0.9, { y: SQ.SEAT })], props: [{ x: 0.45, z: 0.9, k: 5, down: 0 }] }];
  EX.pile = [{ frame: { x: 0, y: 2.34, w: 5.9, h: 4.47 }, hold: 2 | 1 << 6, at: [at(0.05, 1, { y: SQ.HEAD * 2 }), at(0, 1), at(-0.08, 1, { y: SQ.HEAD })] }, { frame: { x: 0, y: 2.34, w: 5.9, h: 4.47 }, hold: 1 << 6, at: [at(-1.4, 0.8, { smile: 0 }), at(0.6, 1), at(0.68, 1, { y: SQ.HEAD })] }];
  EX.pie = [{ frame: { x: 0, y: 1.42, w: 4.5, h: 3.42 }, hold: 1 | 6 << 3 | 4 << 6, at: [at(0, 0.7), at(-1.15, 1.2, { smile: 0 }), at(1.25, 1.3, { smile: 0 })] }, { frame: { x: 0, y: 1.42, w: 4.5, h: 3.42 }, hold: 6 | 1 << 3, at: [at(0, 0.7, { smile: 0 }), at(-1.2, 1.2), at(1.2, 1.3)] }];
  EX.scarf = [{ frame: { x: 0, y: 1.3, w: 4.9, h: 3.5 }, hold: 1 | 0 << 3 | 2 << 6, props: [{ x: 1.9, z: 2.3, k: 8, down: 0 }], at: [at(-1.45, 0.8), at(0.35, 0.9), at(-0.5, 0.45, { down: 0.45, smile: 0, by: 0 })] }, { frame: { x: 0, y: 1.3, w: 4.9, h: 3.5 }, hold: 1 | 0 << 3 | 2 << 6, props: [{ x: 1.9, z: 2.2, k: 8, down: 0 }], at: [at(-0.75, 0.8, { smile: 0 }), at(0.05, 0.9, { smile: 0 }), at(1.2, 1.2)] }];
  EX.ducks = [{ frame: { x: 0, y: 1.3, w: 4.9, h: 3.5 }, props: [{ x: -0.65, z: 0.7, k: 9, down: 1 }, { x: -0.1, z: 0.55, k: 9, down: 1 }, { x: 0.42, z: 0.7, k: 9, down: 1 }, { x: 0.95, z: 0.6, k: 9, down: 1 }, { x: 1.0, z: 2.0, k: 9, down: 2 }], at: [at(-1.45, 0.8), at(1.75, 1.9), at(0.1, 2.3, { smile: 0 })] }, { frame: { x: 0, y: 1.3, w: 4.9, h: 3.5 }, props: [{ x: -1.9, z: 0.6, k: 9, down: 0 }, { x: 0.75, z: 0.4, k: 9, down: 0 }, { x: -0.2, z: 1.8, k: 9, down: 0 }, { x: 1.15, z: 2.0, k: 9, down: 2 }], at: [at(-0.6, 0.6, { down: 0.45, smile: 0, by: 1 }), at(1.8, 1.7), at(0.7, 2.6, { smile: 0 })] }];
  EX.ball = [{ frame: { x: 0, y: 1.3, w: 4.9, h: 3.5 }, hold: 1 << 3 | 1 << 6, props: [{ x: 1.15, z: 0.9, k: 7, down: 0 }], at: [at(-1.3, 0.8), at(0.3, 2.1, { smile: 0 }), at(1.95, 1.9, { smile: 0 })] }, { frame: { x: 0, y: 1.3, w: 4.9, h: 3.5 }, hold: 1 << 3 | 1 << 6, props: [{ x: -1.75, z: 0.8, k: 7, down: 0 }], at: [at(-1, 1.9, { smile: 0 }), at(0.55, 0.9), at(1.65, 1.5)] }];
  EX.sneeze = [{ frame: { x: 0, y: 1.3, w: 4.6, h: 3.3 }, hold: 3 << 3 | 2 << 6, at: [at(-1.55, 0.9), at(0.75, 1), at(1.75, 1.9, { down: 0.75, side: 1, smile: 0 })] }, { frame: { x: 0, y: 1.3, w: 4.6, h: 3.3 }, hold: 2 | 3 << 3, at: [at(0.55, 0.8, { down: 0.75, side: 1, smile: 0 }), at(-0.75, 1), at(1.6, 1.7, { smile: 0.5 })] }];
  EX.seesaw = [{ frame: { x: 0, y: 4.6, w: 4.8, h: 2.9 }, props: [{ x: 0.9, z: 0, k: 10, down: 0 }, { x: -1.75, z: 1.42, k: 11, down: 0 }], at: [at(1.65, 1.9, { y: 2.85 }), at(0.75, 2.3, { y: 2.22 }), at(-0.8, 2, { y: 1.14, smile: 0 })] },
    { frame: { x: 0, y: 4.6, w: 4.8, h: 2.9 }, props: [{ x: -0.9, z: 0, k: 10, down: 0 }, { x: 1.75, z: 1.42, k: 11, down: 0 }], at: [at(1.0, 1.9, { y: 1.00, smile: 0 }), at(-0.75, 2.3, { y: 2.22 }), at(-1.65, 2, { y: 2.85 })] }];
  function sweep(mine) { var xs = [-1.65, -0.55, 0.55, 1.65], sm = [1, 0.7, 1, 0.8]; return xs.map(function (x, i) { var l = [at(mine[i] == null ? x + 9 : x, 1.2, { smile: sm[i] }), at(1.2, 2.1, { smile: 0.4 }), at(-1.95, 2.2, { smile: 0 })]; return { kind: 'pano', frame: { x: x, y: 1.3, w: 1.1, h: 2.6 }, at: l, rows: [{ pts: 0, by: 0 }], props: [], hold: -1, star: null, half: 2.2 }; }); }
  EX.pano = [{ wide: sweep([1, 1, 1, 1]) }, { wide: sweep([1]) }];
  EX.wedding = [{ frame: { x: 0, y: 1.3, w: 2.7, h: 2.7 }, hold: 64, rows: [{ pts: 100, by: 0 }], at: [at(-0.6, 1), at(0.55, 1.5, { smile: 0.6 }), at(1.8, 1.2, { smile: 0 })] }, { frame: { x: 0, y: 1.3, w: 2.7, h: 2.7 }, hold: 72, rows: [{ pts: 0, by: 0 }, { pts: 100, by: 1 }], at: [at(-1.8, 1, { smile: 0 }), at(-0.55, 1.4), at(0.6, 1)] }];
  EX.fans = [{ frame: { x: 0, y: 1.3, w: 4.9, h: 3.5 }, hold: 1 | 2 << 3, rows: [{ pts: 100 }], at: [at(-0.45, 1), at(0.6, 1.1, { smile: 0.5 }), at(-1.75, 2.2, { smile: 0 })] }, { frame: { x: 0, y: 1.3, w: 4.9, h: 3.5 }, hold: 1 | 2 << 3, at: [at(-1.35, 0.9), at(1.5, 1.6), at(0.35, 2.4, { smile: 0.4 })] }];
  EX.hats = [{ frame: { x: 0, y: 1.5, w: 4.9, h: 3.7 }, hold: 5 | 1 << 3, props: [{ x: 1.9, z: 1.7, k: 12, down: 8 }], at: [at(-0.45, 0.9), at(1.05, 1.4, { smile: 0.6 }), at(-1.75, 2, { smile: 0 })] }, { frame: { x: 0, y: 1.5, w: 4.9, h: 3.7 }, hold: 4 << 3 | 2 << 6, props: [{ x: -0.5, z: 0.5, k: 12, down: 0 }, { x: 0.3, z: 0.7, k: 12, down: 10 }], at: [at(-1.55, 1.1, { smile: 0 }), at(0.3, 1.5), at(1.7, 1.2, { smile: 0.6 })] }];
  EX.who = [{ frame: { x: 0, y: 1.3, w: 4.9, h: 3.5 }, rows: [{ by: 2 }, { by: 2 }, { by: 2 }], at: [at(-1.55, 0.8), at(0.55, 1.7, { smile: 0.4 }), at(1.35, 1.2, { smile: 0 })], props: [{ x: -0.3, z: 0.4, k: 15, down: 1 }] },
    { frame: { x: 0, y: 1.3, w: 4.9, h: 3.5 }, rows: [{ by: 2 }, { by: 2 }, { by: 2 }], at: [at(0.35, 0.8, { smile: 0 }), at(-1.6, 1.8, { smile: 0.6 }), at(1.15, 1.2, { smile: 0 })], props: [{ x: -1.6, z: 0.4, k: 15, down: 1 }] }];
  EX.mirror = [{ frame: { x: 0, y: 1.3, w: 3.9, h: 3 }, rows: [{ by: 1 }, { by: -1 }], at: [at(0.95, 1.1, { y: 0.6, air: true }), at(-0.95, 1.1, { y: 0.6, air: true })] }, { frame: { x: 0, y: 1.3, w: 3.9, h: 3 }, rows: [{ by: 1 }, { by: -1 }], at: [at(1.5, 2.1, { smile: 0.2 }), at(-0.75, 0.8, { y: 0.6, air: true })] }];
  EX.camera = [{ frame: { x: 0.35, y: 1.3, w: 2.7, h: 2.7 }, rows: [{ pts: 100 }], at: [at(0.3, 0.9), at(1.62, 1.2, { smile: 0.3 }), at(-2.3, 2, { smile: 0 })] }, { frame: { x: 1.1, y: 1.3, w: 2.7, h: 2.7 }, at: [at(-0.42, 1, { smile: 0 }), at(2.32, 1.3, { smile: 0.2 }), at(-2.2, 2, { smile: 0 })] }];
  function example(kind, tw, good, look, w) { var e = EX[kind][good ? 0 : 1], l = [look], i; for (i = 0; l.length < 3; i++) if (i !== look) l.push(i); if (e.wide) return photo({ kind: kind, tw: tw, wide: e.wide.map(function (q) { return Object.assign({ tw: tw }, q); }) }, l, w); return photo({ kind: kind, tw: tw, frame: e.frame, at: e.at, rows: e.rows, props: e.props || [], hold: e.hold == null ? -1 : e.hold, star: null, half: 2.2 }, l, w); }

  // the last picture of a show: everybody on the podium, the winner on top, last place under everything
  function podium(c, W, H, list, t, still) {
    var n = list.length, U = Math.min(W / 5.4, H / 4.35), y0 = H - U * 0.62, i, sc = SQ.scaleAt(1.5); scene(c, { ps: [], looks: [], half: 2.4, kind: 'class' }, { x: 0, y: y0 + U * 0.35, U: U, W: W, H: H, t: t, soft: true });
    function block(x, h, w, tx, col) { c.fillStyle = C.shade; ell(c, W / 2 + x * U, y0 - U * 0.02, w * U * 0.62, U * 0.14); c.fill(); rr(c, W / 2 + (x - w / 2) * U, y0 - h * U, w * U, h * U, U * 0.09); c.fillStyle = col; c.fill(); c.strokeStyle = C.ink; c.lineWidth = U * 0.05; c.stroke(); c.fillStyle = C.ink; c.font = '400 ' + Math.round(U * 0.46) + 'px "Titan One",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(tx, W / 2 + x * U, y0 - h * U * 0.48); c.textBaseline = 'alphabetic'; }
    function who(q, x, y, mood, k) { var p = { x: 0, y: 0, z: 0, flat: 0, down: 0, side: 1, smile: 1, i: q.i, vx: 0, held: 0, still: still }; for (var m in mood) p[m] = mood[m]; var o = SQ.outline(p), u = U * (k || 1), hop = p.hopUp || 0; if (p.give) { o.h *= 1 + p.give; o.w /= 1 + p.give; o.y = o.h; } c.fillStyle = C.shade; ell(c, W / 2 + x * U, y0 - y * U, u * 0.5, u * 0.13); c.fill(); person(c, LOOKS[q.look % LOOKS.length], p, o, W / 2 + x * U, y0 - (y + hop) * U - o.y * u, u, t + q.i); }
    // a real little hop: crouch, up, down, squash, get your breath back. High: how high, every: seconds
    function hops(k, high, every) { if (still) return { cheer: true }; var q = ((t + k) % every + every) % every, g = 7, v = Math.sqrt(2 * g * high), air = 2 * v / g; if (q < 0.16) return { cheer: true, lag: 0.9 * q / 0.16, give: -0.12 * q / 0.16 }; q -= 0.16; if (q < air) { var w = v - g * q; return { cheer: true, hopUp: v * q - g * q * q / 2, lag: w * 0.55, give: Math.abs(w) * 0.05 }; } q -= air; return { cheer: true, lag: -1.4 * Math.exp(-q * 9) * Math.cos(q * 22), give: -0.15 * Math.exp(-q * 9) * Math.cos(q * 22) }; }
    function has(m, a) { for (var k in a) m[k] = a[k]; return m; }
    var rest = list.slice(3), last = n > 3 ? rest.pop() : null;
    rest.forEach(function (q, j) { var s = j % 2 ? 1 : -1, x = s * (2 - (j > 1 ? 0.55 : 0)) * (j > 1 ? 1.12 : 1); who(q, j > 3 ? 0 : x, j > 1 ? 0.62 : 0.1, { smile: 0.25, ouch: j === 1 ? 0.2 : 0 }, j > 1 ? 0.78 : 0.86); });
    if (list[2]) block(1.12, 0.55, 1, '3', '#d99a6c'); if (list[1]) block(-1.12, 0.8, 1, '2', '#dfe3ec'); block(0, 1.18, 1.14, '1', C.star);
    if (list[2]) who(list[2], 1.12, 0.55, has({ smile: 0.7 }, hops(0.5, 0.07, 1.5)), 0.92); if (list[1]) who(list[1], -1.12, 0.8, has({ smile: 0.85 }, hops(0.9, 0.12, 1.3)), 0.92); who(list[0], 0, 1.18, has({ smile: 1 }, hops(0, 0.24, 1.05)), 1);
    if (last) who(last, rest.length ? 0 : -2, last && rest.length ? -0.38 : 0.05, { flat: 0.6, smile: 0 }, 0.9);
    // paper bits
    var rnd = SQ.rng(5), cols = [C.star, '#e2557c', '#45a29a', C.paper, '#9b74ea']; for (i = 0; i < 46; i++) { var x = rnd() * W, sp = 0.25 + rnd() * 0.4, y = ((rnd() + (still ? 0.3 : t * sp * 0.28)) % 1.1) * H, a = rnd() * 6 + (still ? 0 : t * 3 * sp); c.save(); c.translate(x + Math.sin(a) * U * 0.1, y); c.rotate(a); c.fillStyle = cols[i % 5]; c.fillRect(-U * 0.05, -U * 0.03, U * 0.1, U * 0.06 * Math.abs(Math.cos(a * 1.7)) + 1); c.restore(); }
    return sc;
  }

  G.SQDraw = { poses: poses, around: around, place: place, C: C, LOOKS: LOOKS, scene: scene, photo: photo, portrait: portrait, person: person, example: example, podium: podium, handset: handset, star: star, snapper: snapper, spray: spray, crest: crest, heart: heart, rr: rr, ell: ell, clear: function () { rooms = []; } };
})(window);
