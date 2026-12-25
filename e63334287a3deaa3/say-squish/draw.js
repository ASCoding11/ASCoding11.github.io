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
  function hat(c, L, w, h, u, t, m) {
    c.save(); if (G.SQMove.HATS[L.h]) { c.translate(0, -h - m.lift * u); c.rotate(m.lean * 0.45 + m.lift * 0.35); } else { c.translate(0, -h + u * 0.06); c.rotate(m.lean); c.scale(1, m.tall); c.translate(0, -u * 0.06); } c.lineWidth = Math.max(1.4, u * 0.035); c.strokeStyle = L.d; c.lineJoin = c.lineCap = 'round'; var i, k = Math.sin(t * 5) * 0.06;
    if (L.h === 'tuft') { c.fillStyle = L.d; for (i = -1; i <= 1; i++) { c.save(); c.rotate(i * 0.42 + k); ell(c, i * u * 0.05, -u * 0.09, u * 0.055, u * 0.15); c.fill(); c.restore(); } }
    else if (L.h === 'bow') { c.fillStyle = '#e2557c'; c.rotate(0.16); c.translate(u * 0.12, 0); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-u * 0.24, -u * 0.22, -u * 0.22, u * 0.06); c.closePath(); c.moveTo(0, 0); c.quadraticCurveTo(u * 0.24, -u * 0.22, u * 0.22, u * 0.06); c.closePath(); c.fill(); c.stroke(); ell(c, 0, 0, u * 0.055, u * 0.055); c.fill(); c.stroke(); }
    else if (L.h === 'sprout') { c.strokeStyle = L.d; c.beginPath(); c.moveTo(0, u * 0.02); c.lineTo(0, -u * 0.13); c.stroke(); c.fillStyle = L.l; c.save(); c.translate(0, -u * 0.13); for (i = -1; i < 2; i += 2) { c.save(); c.rotate(i * (0.95 + k)); ell(c, 0, -u * 0.11, u * 0.06, u * 0.12); c.fill(); c.stroke(); c.restore(); } c.restore(); }
    else if (L.h === 'buns') { c.fillStyle = L.d; for (i = -1; i < 2; i += 2) { ell(c, i * w * 0.52, u * 0.0, u * 0.13, u * 0.12); c.fill(); } }
    else if (L.h === 'beanie') { c.fillStyle = '#2f9e8f'; c.beginPath(); c.moveTo(-w * 0.66, u * 0.1); c.quadraticCurveTo(-w * 0.6, -u * 0.2, 0, -u * 0.2); c.quadraticCurveTo(w * 0.6, -u * 0.2, w * 0.66, u * 0.1); c.closePath(); c.fill(); c.stroke(); c.fillStyle = C.paper; rr(c, -w * 0.72, u * 0.04, w * 1.44, u * 0.11, u * 0.05); c.fill(); c.stroke(); ell(c, 0, -u * 0.22, u * 0.075, u * 0.075); c.fill(); c.stroke(); }
    else if (L.h === 'quiff') { c.fillStyle = L.d; c.beginPath(); c.moveTo(-w * 0.42, u * 0.05); c.quadraticCurveTo(-w * 0.4, -u * 0.26, u * 0.12, -u * 0.24); c.quadraticCurveTo(w * 0.62, -u * 0.18, w * 0.3, u * 0.04); c.quadraticCurveTo(w * 0.1, -u * 0.06, -w * 0.42, u * 0.05); c.fill(); }
    else if (L.h === 'crown') { c.fillStyle = C.star; c.beginPath(); c.moveTo(-u * 0.2, u * 0.05); c.lineTo(-u * 0.24, -u * 0.17); c.lineTo(-u * 0.1, -u * 0.06); c.lineTo(0, -u * 0.22); c.lineTo(u * 0.1, -u * 0.06); c.lineTo(u * 0.24, -u * 0.17); c.lineTo(u * 0.2, u * 0.05); c.closePath(); c.fill(); c.stroke(); }
    else if (L.h === 'glasses') { c.fillStyle = '#5b3b28'; c.beginPath(); c.moveTo(-w * 0.6, u * 0.12); c.quadraticCurveTo(-w * 0.5, -u * 0.1, 0, -u * 0.06); c.quadraticCurveTo(w * 0.5, -u * 0.1, w * 0.6, u * 0.12); c.quadraticCurveTo(0, -u * 0.02, -w * 0.6, u * 0.12); c.fill(); }
    c.restore();
  }
  // the face, drawn round (0, 0). m: what they are going through
  function face(c, L, u, p, t, sx, sy) {
    c.save(); c.scale(sx, sy); c.lineCap = c.lineJoin = 'round'; var line = Math.max(1.3, u * 0.034), ex = u * 0.135, ey = -u * 0.045, sm = p.smile || 0, i, tired = p.held > SQ.F.tired * 0.75, k; c.strokeStyle = c.fillStyle = C.ink; c.lineWidth = line;
    var look = clamp((p.vx || 0) * 0.4, -1, 1) * u * 0.03, blink = !p.still && (t * 0.37 + (p.i || 0) * 0.31) % 1 > 0.972;
    function eye(x, r, px, py) { c.fillStyle = C.white; ell(c, x, ey, r * 0.92, r * 1.3, x < 0 ? 0.09 : -0.09); c.fill(); c.fillStyle = C.ink; ell(c, x * 0.94 + px, ey + py + r * 0.12, r * 0.6, r * 0.8); c.fill(); c.fillStyle = C.white; ell(c, x * 0.94 + px - r * 0.2, ey + py - r * 0.26, r * 0.22, r * 0.26); c.fill(); }
    if (p.down > 0) { for (i = -1; i < 2; i += 2) { c.beginPath(); c.moveTo(i * ex - u * 0.06, ey - u * 0.06); c.lineTo(i * ex + u * 0.06, ey + u * 0.06); c.moveTo(i * ex + u * 0.06, ey - u * 0.06); c.lineTo(i * ex - u * 0.06, ey + u * 0.06); c.stroke(); } c.fillStyle = '#7c1f2e'; ell(c, 0, u * 0.15, u * 0.09, u * 0.1); c.fill(); c.stroke(); c.fillStyle = '#ff8d8d'; ell(c, 0, u * 0.2, u * 0.05, u * 0.035); c.fill(); }
    else if (p.flat > 0) { eye(-ex * 1.15, u * 0.125, -u * 0.03, 0); eye(ex * 1.15, u * 0.125, u * 0.03, 0); c.fillStyle = C.ink; c.beginPath(); c.moveTo(-u * 0.12, u * 0.15); c.lineTo(u * 0.12, u * 0.15); c.stroke(); c.fillStyle = '#ff8d8d'; rr(c, -u * 0.045, u * 0.15, u * 0.11, u * 0.12, u * 0.05); c.fill(); c.stroke(); }
    else if (p.air) { eye(-ex, u * 0.105, look, -u * 0.02); eye(ex, u * 0.105, look, -u * 0.02); c.fillStyle = '#7c1f2e'; ell(c, 0, u * 0.16, u * 0.085, u * 0.1); c.fill(); c.stroke(); }
    else if (p.ouch > 0) { for (i = -1; i < 2; i += 2) { c.beginPath(); c.moveTo(i * (ex + u * 0.06), ey - u * 0.06); c.lineTo(i * (ex - u * 0.045), ey); c.lineTo(i * (ex + u * 0.06), ey + u * 0.06); c.stroke(); } c.beginPath(); c.moveTo(-u * 0.12, u * 0.16); for (i = 0; i < 4; i++) c.lineTo(-u * 0.12 + u * 0.08 * (i + 0.5), u * (i % 2 ? 0.19 : 0.12)); c.lineTo(u * 0.16, u * 0.15); c.stroke(); }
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
    var m = p.m || G.SQMove.still(p, [p], 0), f; c.fillStyle = L.d;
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
    var up = (0.8 / SQ.TALL - 0.5) * 2 * h; c.translate(0, -up); face(c, L, u, p, t, 1 + 0.42 * o.f, 1 - 0.45 * o.f); c.restore();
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
  // the phone on its stick
  function handset(c, x, y, u, a) { c.save(); c.translate(x, y); c.rotate(a); rr(c, -u * 0.13, -u * 0.22, u * 0.26, u * 0.44, u * 0.05); c.fillStyle = C.ink; c.fill(); rr(c, -u * 0.1, -u * 0.18, u * 0.2, u * 0.34, u * 0.02); c.fillStyle = '#9aecf2'; c.fill(); c.fillStyle = C.white; ell(c, u * 0.05, -u * 0.12, u * 0.03, u * 0.03); c.fill(); c.restore(); }
  function stick(c, x, y, u) { c.lineCap = 'round'; c.strokeStyle = C.ink; c.lineWidth = u * 0.1; c.beginPath(); c.moveTo(x, y); c.lineTo(x + u * 0.2, y - u * 0.82); c.stroke(); c.strokeStyle = C.paper; c.lineWidth = u * 0.045; c.stroke(); handset(c, x + u * 0.22, y - u * 0.98, u * 1.15, 0.16); }

  // ------------------------------------------------------------------ the room: painted once per size, wider than the screen. Every kind of round has its own cloth
  var SETS = {
    class: { a: C.slateL, b: C.slate, c: C.slateD }, hide: { a: '#8fc3a4', b: '#4c8a72', c: '#2b5a50' }, orders: { a: '#b79fd6', b: '#7a62a8', c: '#4a3a74' },
    selfie: { a: '#ffe2ab', b: '#ffb98a', c: '#e98a86', paint: 'sea' }, ice: { a: '#dff3fb', b: '#a9d3ea', c: '#7aa9cf', paint: 'snow', f: ['#8fbcd8', '#c4e3f1', '#eaf8fd'], l: 'rgba(80,130,170,.22)' }, moon: { a: '#3a3f78', b: '#262a5a', c: '#181a3d', paint: 'space', f: ['#8d8aa0', '#b9b6c8', '#d8d5e2'], l: 'rgba(60,55,90,.12)' }
  };
  function paint(g, k, x, y, w, h, U, rnd) {
    var i, a, b; if (k === 'sea') { g.fillStyle = '#fff3c9'; ell(g, x + w * 0.24, y + h * 0.36, U * 0.62, U * 0.62); g.fill(); g.fillStyle = '#4aa6b5'; g.fillRect(x - w, y + h * 0.66, w * 2, h); g.fillStyle = 'rgba(255,255,255,.35)'; for (i = 0; i < 26; i++) { a = x + (rnd() * 2 - 1) * w; g.fillRect(a, y + h * (0.69 + rnd() * 0.3), U * (0.2 + rnd() * 0.4), U * 0.035); } g.strokeStyle = g.fillStyle = '#5a4467'; g.lineWidth = U * 0.14; g.lineCap = 'round'; for (i = -1; i < 2; i += 2) { a = x + i * w * 0.84; b = y + h * 0.3; g.beginPath(); g.moveTo(a, y + h); g.quadraticCurveTo(a + i * U * 0.1, y + h * 0.6, a - i * U * 0.3, b); g.stroke(); for (var j = 0; j < 6; j++) { g.save(); g.translate(a - i * U * 0.3, b); g.rotate(j * 1.05 + 0.2); ell(g, U * 0.42, 0, U * 0.44, U * 0.1, 0.25); g.fill(); g.restore(); } } }
    else if (k === 'snow') { for (i = 0; i < 7; i++) { a = x + (i / 3 - 1) * w; b = h * (0.35 + rnd() * 0.3); g.fillStyle = i % 2 ? '#6f97c2' : '#5b82b1'; g.beginPath(); g.moveTo(a - w * 0.42, y + h); g.lineTo(a, y + h - b); g.lineTo(a + w * 0.42, y + h); g.fill(); g.fillStyle = C.white; g.beginPath(); g.moveTo(a - w * 0.1, y + h - b * 0.76); g.lineTo(a, y + h - b); g.lineTo(a + w * 0.1, y + h - b * 0.76); g.lineTo(a + w * 0.03, y + h - b * 0.82); g.lineTo(a - w * 0.03, y + h - b * 0.72); g.closePath(); g.fill(); } g.fillStyle = 'rgba(255,255,255,.85)'; for (i = 0; i < 60; i++) { ell(g, x + (rnd() * 2 - 1) * w, y + rnd() * h, U * 0.035, U * 0.035); g.fill(); } }
    else if (k === 'space') { g.fillStyle = C.paper; for (i = 0; i < 90; i++) { a = U * (0.012 + rnd() * 0.03); ell(g, x + (rnd() * 2 - 1) * w, y + rnd() * h, a, a); g.fill(); } a = x - w * 0.45; b = y + h * 0.3; g.fillStyle = '#4a9fd0'; ell(g, a, b, U * 0.72, U * 0.72); g.fill(); g.save(); ell(g, a, b, U * 0.72, U * 0.72); g.clip(); g.fillStyle = '#6cc07a'; ell(g, a - U * 0.3, b - U * 0.2, U * 0.36, U * 0.28, 0.5); g.fill(); ell(g, a + U * 0.36, b + U * 0.24, U * 0.3, U * 0.36, 0.3); g.fill(); g.fillStyle = 'rgba(20,20,60,.35)'; g.beginPath(); g.rect(a - U, b - U, U * 2, U * 2); g.ellipse(a - U * 0.2, b - U * 0.14, U * 0.74, U * 0.74, 0, 0, TAU, true); g.fill(); g.restore(); }
  }
  function room(U, half, kind) {
    var T = SETS[kind] || SETS.class, fc = T.f || [C.floorD, C.floor, C.floorL], W = Math.ceil((half * 2 + 6) * U), H = Math.ceil(9 * U), base = H - Math.ceil(2.4 * U), c = document.createElement('canvas'), g = c.getContext('2d'), i, rnd = SQ.rng(7), mid = W / 2, back = SQ.project(0, 0, SQ.DEEP + 0.35), by = base - back.y * U, x, y, r; c.width = W; c.height = H;
    g.fillStyle = C.wall; g.fillRect(0, 0, W, by); g.fillStyle = C.wallD; g.fillRect(0, by - U * 0.16, W, U * 0.16);
    g.fillStyle = 'rgba(43,33,64,.07)'; for (i = 0; i < W; i += U * 0.5) g.fillRect(i, 0, U * 0.25, by - U * 0.16);
    // floor: boards running away from the camera
    var fl = g.createLinearGradient(0, by, 0, H); fl.addColorStop(0, fc[0]); fl.addColorStop(0.35, fc[1]); fl.addColorStop(1, fc[2]); g.fillStyle = fl; g.fillRect(0, by, W, H - by); g.strokeStyle = T.l || 'rgba(110,62,24,.28)'; g.lineWidth = Math.max(1, U * 0.015);
    if (T.paint !== 'space') for (i = -14; i <= 14; i++) { var a = SQ.project(i * 0.55, 0, SQ.DEEP + 0.35), b = SQ.project(i * 0.55, 0, -2.6); g.beginPath(); g.moveTo(mid + a.x * U, base - a.y * U); g.lineTo(mid + b.x * U, base - b.y * U); g.stroke(); }
    else for (i = 0; i < 22; i++) { a = SQ.project((rnd() * 2 - 1) * (half + 1.5), 0, rnd() * 5.4 - 1.4); r = U * (0.12 + rnd() * 0.3) * a.s; x = mid + a.x * U; y = base - a.y * U; g.fillStyle = 'rgba(70,64,100,.22)'; ell(g, x, y, r, r * 0.38); g.fill(); g.fillStyle = 'rgba(255,255,255,.28)'; ell(g, x, y + r * 0.1, r * 0.86, r * 0.26); g.fill(); }
    if (T.paint === 'snow') { g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = U * 0.03; for (i = 0; i < 26; i++) { a = SQ.project((rnd() * 2 - 1) * (half + 1), 0, rnd() * 5 - 1); x = mid + a.x * U; y = base - a.y * U; r = U * (0.2 + rnd() * 0.5); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + r * 0.6, y - r * 0.2, x + r, y + r * 0.04); g.stroke(); } }
    // the backdrop: a hand-painted cloth on a pole
    var bw = (half + 0.75) * back.s * U, top = by - 3.5 * U; g.save(); rr(g, mid - bw, top, bw * 2, by - top + U * 0.1, U * 0.08); g.clip(); var bd = g.createRadialGradient(mid, by - 1.7 * U, U * 0.3, mid, by - 1.7 * U, U * 4.2); bd.addColorStop(0, T.a); bd.addColorStop(0.55, T.b); bd.addColorStop(1, T.c); g.fillStyle = bd; g.fillRect(mid - bw, top, bw * 2, by - top + U);
    if (T.paint) paint(g, T.paint, mid, top, bw, by - top, U, rnd); else for (i = 0; i < 190; i++) { x = mid + (rnd() * 2 - 1) * bw; y = top + rnd() * (by - top); r = U * (0.12 + rnd() * 0.42); g.fillStyle = rnd() < 0.5 ? 'rgba(235,240,250,.06)' : 'rgba(30,34,66,.08)'; ell(g, x, y, r, r * (0.5 + rnd() * 0.6), rnd() * 3); g.fill(); } g.restore();
    g.strokeStyle = C.ink; g.lineWidth = U * 0.09; g.lineCap = 'round'; g.beginPath(); g.moveTo(mid - bw - U * 0.2, top); g.lineTo(mid + bw + U * 0.2, top); g.stroke(); g.lineWidth = U * 0.05; for (i = -1; i < 2; i += 2) { g.beginPath(); g.moveTo(mid + i * (bw + U * 0.12), top); g.lineTo(mid + i * (bw + U * 0.12), by + U * 0.12); g.stroke(); }
    // two studio lamps, one on each side
    for (i = -1; i < 2; i += 2) { x = mid + i * (bw + U * 0.95); y = by - 2.3 * U; g.strokeStyle = C.ink; g.lineWidth = U * 0.06; g.beginPath(); g.moveTo(x, y); g.lineTo(x, by + U * 0.35); g.moveTo(x, by); g.lineTo(x - U * 0.3, by + U * 0.42); g.moveTo(x, by); g.lineTo(x + U * 0.3, by + U * 0.42); g.stroke(); g.save(); g.translate(x, y); g.rotate(i * 0.42); g.fillStyle = C.white; g.lineWidth = U * 0.045; g.beginPath(); g.moveTo(-U * 0.62, U * 0.18); g.quadraticCurveTo(0, -U * 0.75, U * 0.62, U * 0.18); g.quadraticCurveTo(0, U * 0.02, -U * 0.62, U * 0.18); g.fill(); g.stroke(); g.restore(); }
    // tape along the front edge
    g.strokeStyle = C.white; g.globalAlpha = 0.75; g.lineWidth = U * 0.07; g.setLineDash([U * 0.3, U * 0.16]); g.beginPath(); g.moveTo(mid - (half + 0.2) * U, base + U * 0.17); g.lineTo(mid + (half + 0.2) * U, base + U * 0.17); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
    return { c: c, U: U, half: half, kind: kind, mid: mid, base: base };
  }
  var rooms = [];
  // soft: for a photo any size will do, so a photo never has to paint a new room (at a photo's scale one would be 4000 pixels wide)
  function roomFor(U, half, kind, soft) { if (soft) { for (var j = 0; j < rooms.length; j++) if (rooms[j].half === half && rooms[j].kind === kind && rooms[j].U > 44) return rooms[j]; U = clamp(U, 45, 100); } for (var i = 0; i < rooms.length; i++) if (Math.abs(rooms[i].U - U) < 0.01 && rooms[i].half === half && rooms[i].kind === kind) return rooms[i]; var r = room(U, half, kind); rooms.push(r); if (rooms.length > 4) rooms.shift(); return r; }

  // the part of the floor an order talks about
  function zone(c, V, X, Y, U, t) {
    var h = V.half, D = SQ.DEEP, o = V.order, b = o === 'left' ? [-h - 0.2, -h * 0.3, 0, D] : o === 'right' ? [h * 0.3, h + 0.2, 0, D] : o === 'front' ? [-h - 0.2, h + 0.2, 0, 1.15] : o === 'back' ? [-h - 0.2, h + 0.2, D - 1.15, D] : null; if (!b) return; c.beginPath();
    [[b[0], b[2]], [b[1], b[2]], [b[1], b[3]], [b[0], b[3]]].forEach(function (q) { var p = SQ.project(q[0], 0, q[1]); c.lineTo(X(p.x), Y(p.y)); }); c.closePath(); c.fillStyle = C.star; c.globalAlpha = 0.5 + 0.18 * Math.sin(t * 9); c.fill(); c.globalAlpha = 1; c.strokeStyle = C.starD; c.lineWidth = U * 0.05; c.lineJoin = 'round'; c.stroke();
  }
  // V: { ps, looks, half, kind, tw, star: {x, z} or null, order (while it counts), props, hold, phone, photo }. o: { x: what the middle looks at (units), y: screen y of the front edge, U, W, H, t }
  function scene(c, V, o) {
    var U = o.U, r = roomFor(U, V.half, V.tw || V.kind || 'class', V.photo || o.soft), rs = U / r.U, cx = o.W / 2, X = function (v) { return cx + (v - o.x) * U; }, Y = function (v) { return o.y - v * U; }, p, q, k; if (Math.abs(rs - 1) < 0.001) c.drawImage(r.c, Math.round(X(0) - r.mid), Math.round(o.y - r.base)); else c.drawImage(r.c, X(0) - r.mid * rs, o.y - r.base * rs, r.c.width * rs, r.c.height * rs);
    // a wide screen shows more than the painting: its outermost bit goes on to the edge
    k = X(0) - r.mid * rs; q = k + r.c.width * rs; if (k > 0) c.drawImage(r.c, 0, 0, 2, r.c.height, 0, o.y - r.base * rs, k + 1, r.c.height * rs); if (q < (o.all || o.W)) c.drawImage(r.c, r.c.width - 2, 0, 2, r.c.height, q - 1, o.y - r.base * rs, (o.all || o.W) - q + 2, r.c.height * rs);
    if (V.order) zone(c, V, X, Y, U, o.t);
    if (V.star) { q = SQ.project(V.star.x, 0, V.star.z); k = V.order === 'star' ? 1.45 : 1; c.save(); c.translate(X(q.x), Y(q.y)); c.scale(1, 0.46); c.rotate(o.t * 0.5); star(c, 0, 0, U * 0.62 * k * q.s, 0); c.fillStyle = C.star; c.fill(); c.lineWidth = U * 0.05; c.strokeStyle = C.starD; c.stroke(); c.restore(); }
    var order = V.ps.map(function (p, i) { return [p.z, i, p.off]; }).filter(function (q) { return !q[2]; }).concat((V.props || []).map(function (b, i) { return [b.down ? 99 : b.z - 0.001, 100 + i]; })).sort(function (a, b) { return b[0] - a[0]; });
    order.forEach(function (e) { if (e[1] >= 100) { p = V.props[e[1] - 100]; if (p.down) return; q = SQ.project(p.x, 0, p.z); c.fillStyle = C.shade; ell(c, X(q.x) + U * 0.05, Y(q.y), U * 0.62 * q.s, U * 0.16 * q.s); c.fill(); return; } p = V.ps[e[1]]; q = SQ.project(p.x, 0, p.z); k = 1 - clamp(p.y * 0.35, 0, 0.5); c.fillStyle = C.shade; ell(c, X(q.x) + U * 0.05, Y(q.y) + U * 0.02, U * 0.56 * q.s * k, U * 0.2 * q.s * k); c.fill(); });
    if (V.phone) { q = SQ.project(V.phone.x, 0.35, V.phone.z); c.strokeStyle = C.star; c.lineWidth = U * 0.06; k = 0.5 + 0.12 * Math.sin(o.t * 6); ell(c, X(q.x), Y(q.y - 0.35 * q.s), U * k, U * k * 0.4); c.stroke(); handset(c, X(q.x), Y(q.y) - Math.sin(o.t * 4) * U * 0.06, U * 1.2, Math.sin(o.t * 3) * 0.3); }
    order.forEach(function (e) {
      if (e[1] >= 100) { p = V.props[e[1] - 100]; q = SQ.project(p.x, 0, p.z); board(c, p, X(q.x), Y(q.y), U); return; }
      var i = e[1], held = V.hold === i; p = V.ps[i]; q = SQ.outline(p); if (V.photo) p.m = G.SQMove.still(p, V.ps, V.shot); else if (V.give && !q.a) { k = clamp(-(p.jig || 0) * 0.15, -0.12, 0.12) * V.give; q.y += q.h * k; q.h *= 1 + k; q.w /= 1 + k; } person(c, LOOKS[V.looks[i] % LOOKS.length], p, q, X(q.x), Y(q.y), U, o.t);
      if (held && !V.photo) stick(c, X(q.x) + (q.w + 0.14 * q.s) * U, Y(q.y) - 0.02 * U, U * q.s);
    });
    // in a selfie the arm holding the phone reaches out of the bottom of the picture
    if (V.photo && V.hold >= 0 && V.ps[V.hold]) { p = V.ps[V.hold]; q = SQ.outline(p); if (!p.off) { var L = LOOKS[V.looks[V.hold] % LOOKS.length], ax = X(q.x) + q.w * U * 0.75, ay = Y(q.y) + q.h * U * 0.45; c.lineCap = 'round'; c.beginPath(); c.moveTo(ax, ay); c.quadraticCurveTo(ax + U * 0.3, ay + U * 0.1, o.W * 0.93, o.H * 1.12); c.strokeStyle = L.d; c.lineWidth = U * 0.34; c.stroke(); c.strokeStyle = L.c; c.lineWidth = U * 0.25; c.stroke(); } }
    return { X: X, Y: Y };
  }
  // a photo: just what was inside the frame, on its own canvas
  function photo(pic, looks, w) {
    var c = document.createElement('canvas'), f = pic.frame, U = w / f.w, h = Math.round(f.h * U); c.width = w; c.height = h; var ps = pic.at.map(function (p, i) { var q = {}; for (var k in p) q[k] = p[k]; q.i = i; q.still = true; return q; });
    scene(c.getContext('2d'), { ps: ps, looks: looks, star: pic.star, half: pic.half, kind: pic.kind, tw: pic.tw, order: pic.order, props: pic.props, hold: pic.kind === 'selfie' ? pic.hold : -1, photo: true, shot: pic.s | 0 }, { x: f.x, y: h + (f.y - f.h / 2) * U, U: U, W: w, H: h, t: 0.3 + pic.frame.x }); var g = c.getContext('2d'), v = g.createRadialGradient(w / 2, h / 2, h * 0.3, w / 2, h / 2, w * 0.75); v.addColorStop(0, 'rgba(255,250,230,.12)'); v.addColorStop(1, 'rgba(43,33,64,.22)'); g.fillStyle = v; g.fillRect(0, 0, w, h); return c;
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
  function example(kind, tw, good, look, w) { var e = EX[kind][good ? 0 : 1], l = [look], i; for (i = 0; l.length < 3; i++) if (i !== look) l.push(i); return photo({ kind: kind, tw: tw, frame: e.frame, at: e.at, props: e.props || [], hold: e.hold == null ? -1 : e.hold, star: null, half: 2.2 }, l, w); }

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

  G.SQDraw = { C: C, LOOKS: LOOKS, scene: scene, photo: photo, portrait: portrait, person: person, example: example, podium: podium, handset: handset, star: star, rr: rr, ell: ell, clear: function () { rooms = []; } };
})(window);
