/*
 * Idle Mine Tycoon art: everything is drawn in code on a 2D canvas, in a bright cartoon style (thick dark outlines, candy
 * colours, round shapes). No file is needed, but if these images are in motherlode/img/ they are used instead of the
 * drawn characters (each a single character on a transparent background, facing right, feet at the bottom centre,
 * square, 256-512 px):
 *   img/miner.png  img/operator.png (the lift operator)  img/carrier.png (a warehouse worker)  img/manager.png
 *   img/ores.png   8 square ore icons in one row, left to right: coal, copper, iron, silver, gold, ruby, emerald, diamond
 * List the ones that are there in IMAGES below (so nothing is fetched that isn't there); a broken one is skipped.
 * Characters from images are animated by the same code: a bob while walking, a squash and stretch, a tilt for
 * each pickaxe swing, and a flip when walking left.
 *
 * MLArt.slacker(ctx, x, y, o)  someone sitting down on the job (o.sk: 0 napping, 1 on the phone, 2 coffee), o.hat
 * MLArt.bubble(ctx, x, y, sk, t) the thought bubble over a slacker; MLArt.foreman(ctx, x, y, o) the Foreman with his clipboard
 * MLArt.rails / minecart(ctx, x, y, o)  the surface railway and the minecart train (o.wagons, o.fill, o.driver)
 * MLArt.miner(ctx, x, y, o)    feet at (x, y). o: { s: scale, dir: 1 right / -1 left, mode: 'walk'|'dig'|'idle'|'carry',
 *                              t: seconds (walk cycle), swing: 0..1 (dig), ore: ore colour carried, gold: gold helmet, tint }
 * MLArt.operator / carrier / manager(ctx, x, y, o)   the same idea
 * MLArt.ore(ctx, i, x, y, size)                       an ore icon centred at (x, y)
 * MLArt.rockTile(pal, id)                             a 512 px canvas of a mine's rock, for createPattern (js/deep.js buries things in it)
 * plus the buildings, lift, crate, truck, clouds and UI shapes used by game.js.
 *
 * MLArt.look = { worker, cart, theme, pet }: what the player is wearing (looks.js sets it; null is the game's own look).
 *   worker  { shirt, pants, boots, hat, pick, hand: { shirt, hat }, behind(c, o, t), over(c, o, t), hatFn(c, hand, t) }
 *   cart    { wagon, rim, boiler, cab, side(c, x, top, w, y, i, t), engine(c, ex, y, t) }
 *   theme   { steel, wheel, cage, roof, wall, door, beam, head(c, cx, top, t), house(c, x, y, w, h, t), post(c, bx, y0, t) }
 *   pet     fn(c, t, walking), drawn standing at (0, 0) facing right; the functions run in the part's own coordinates.
 */
(function () {
  'use strict';
  var A = {};
  var INK = '#2a1840';
  A.INK = INK;
  A.look = { worker: null, cart: null, theme: null, pet: null };

  // ---------------------------------------------------------------- optional images
  // IMAGES: the files that are really in img/ (without .png). Add a name here when its image is added, so the game
  // never asks the server for a file that isn't there.
  var IMAGES = [];   // any of: 'miner', 'operator', 'carrier', 'manager', 'ores'
  var IMG = {};
  IMAGES.forEach(function (n) {
    var im = new Image();
    im.onload = function () { IMG[n] = im; A.changed = (A.changed || 0) + 1; };
    im.onerror = function () {};
    im.src = 'img/' + n + '.png';
  });
  A.has = function (n) { return !!IMG[n]; };

  // ---------------------------------------------------------------- helpers
  function rr(c, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  A.rr = rr;
  function fs(c, fill, lw) { c.fillStyle = fill; c.fill(); if (lw !== 0) { c.lineWidth = lw || 3; c.strokeStyle = INK; c.stroke(); } }
  function circ(c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); }
  A.circ = circ;
  function hex(h) { h = h.replace('#', ''); if (h.length === 3) h = h.replace(/./g, '$&$&'); var n = parseInt(h, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function mix(a, b, t) { var A1 = hex(a), B1 = hex(b); return 'rgb(' + Math.round(A1[0] + (B1[0] - A1[0]) * t) + ',' + Math.round(A1[1] + (B1[1] - A1[1]) * t) + ',' + Math.round(A1[2] + (B1[2] - A1[2]) * t) + ')'; }
  A.mix = mix;
  function shade(c, k) { return k >= 0 ? mix(c, '#ffffff', k) : mix(c, '#000000', -k); }
  A.shade = shade;
  function rnd(seed) { var s = seed >>> 0 || 1; return function () { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; }; }
  A.rnd = rnd;
  function ease(t) { return t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t); }

  // An image-based character, feet at (0,0) after the caller's transform. h: height in world px.
  function sprite(c, im, h, o) {
    var bob = o.mode === 'walk' || o.mode === 'carry' ? Math.abs(Math.sin(o.t * 9)) * 4 : 0;
    var sq = o.mode === 'dig' ? 1 + 0.08 * Math.sin(o.swing * Math.PI) : 1 + 0.03 * Math.sin(o.t * 4);
    c.save();
    c.translate(0, -bob);
    if (o.mode === 'dig') c.rotate((ease(o.swing) - 0.4) * 0.35);
    c.scale(1 / Math.sqrt(sq), sq);
    c.drawImage(im, -h / 2, -h, h, h);
    c.restore();
  }

  // ---------------------------------------------------------------- characters
  // Shared chibi body: big round head, overalls over a shirt, chunky boots. Every crew member shares one uniform
  // (orange shirt, blue overalls) so the mine reads as one team; col: { shirt, pants, skin, hair }.
  var BOOT = '#5a3320', GLOVE = '#ffe0a8';
  function face(c, x, y, r, skin, hair, mood) {
    // ears, head, hair at the temples, then a friendly face looking a little to the right
    circ(c, x - r + 1, y + 1, 4); fs(c, skin, 2.5);
    circ(c, x, y, r); fs(c, skin, 3);
    c.fillStyle = hair; c.beginPath(); c.moveTo(x - r + 2, y - 6); c.quadraticCurveTo(x - r + 1, y + 4, x - r + 6, y + 6); c.lineTo(x - r + 7, y - 4); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,110,130,.45)'; c.beginPath(); c.ellipse(x + 9, y + 5, 3.6, 2.4, 0, 0, Math.PI * 2); c.fill(); c.beginPath(); c.ellipse(x - 5, y + 5, 3, 2.2, 0, 0, Math.PI * 2); c.fill();
    if (mood === 'shut') { c.strokeStyle = INK; c.lineWidth = 2.2; c.beginPath(); c.arc(x + 6, y - 1, 2.6, 0.15, Math.PI - 0.15); c.moveTo(x - 0.5, y - 1); c.arc(x - 2.6, y - 1, 2.4, 0.15, Math.PI - 0.15); c.stroke(); }
    else {
      c.fillStyle = '#fff'; c.beginPath(); c.ellipse(x + 6, y - 1, 3.2, 3.9, 0, 0, Math.PI * 2); c.fill(); c.beginPath(); c.ellipse(x - 2.5, y - 1, 3, 3.7, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = INK; circ(c, x + 7, y - 0.5, 2.1); c.fill(); circ(c, x - 1.6, y - 0.5, 2); c.fill();
      c.fillStyle = '#fff'; circ(c, x + 7.7, y - 1.4, 0.8); c.fill(); circ(c, x - 1, y - 1.4, 0.75); c.fill();
    }
    c.strokeStyle = INK; c.lineWidth = 1.8; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x + 3.5, y - 6.5); c.lineTo(x + 8.5, y - 7.2); c.moveTo(x - 4.5, y - 6.2); c.lineTo(x - 0.8, y - 6.8); c.stroke();
    c.fillStyle = shade(skin, -0.12); circ(c, x + 3, y + 2.6, 1.7); c.fill();
    c.fillStyle = '#8a2a3a'; c.beginPath(); c.moveTo(x - 0.5, y + 6); c.quadraticCurveTo(x + 3, y + 11, x + 7, y + 6); c.closePath(); c.fill();
    c.lineWidth = 1.8; c.stroke();
  }
  A.face = face;
  // An arm from the shoulder to (x2, y2): a sleeve in the shirt colour and a round glove.
  function arm(c, x1, y1, x2, y2, shirt) {
    c.lineCap = 'round';
    c.strokeStyle = INK; c.lineWidth = 9; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
    c.strokeStyle = shirt; c.lineWidth = 5.5; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
    circ(c, x2, y2, 4.2); fs(c, GLOVE, 2.5);
  }
  A.arm = arm;
  function body(c, o, col, t) {
    var walk = o.mode === 'walk' || o.mode === 'carry';
    var leg = walk ? Math.sin(t * 12) * 5 : 0;
    var bob = walk ? Math.abs(Math.cos(t * 12)) * 2.5 : Math.sin(t * 3) * 0.6;
    c.fillStyle = 'rgba(0,0,0,.22)'; c.beginPath(); c.ellipse(0, 0, 16, 4, 0, 0, Math.PI * 2); c.fill();
    c.lineCap = 'round';
    [[-5, leg], [5, -leg]].forEach(function (L) {
      c.strokeStyle = INK; c.lineWidth = 10; c.beginPath(); c.moveTo(L[0], -16); c.lineTo(L[0] + L[1] * 0.6, -5); c.stroke();
      c.strokeStyle = col.pants; c.lineWidth = 6; c.beginPath(); c.moveTo(L[0], -16); c.lineTo(L[0] + L[1] * 0.6, -5); c.stroke();
      rr(c, L[0] + L[1] * 0.6 - 5, -7, 12, 7, 3.5); fs(c, col.boots || BOOT, 2.5);
    });
    c.translate(0, -bob);
    // shirt, then the overall bib with a pocket and two straps
    rr(c, -13, -39, 26, 26, 10); fs(c, col.shirt, 3);
    c.save(); rr(c, -13, -39, 26, 26, 10); c.clip();
    c.fillStyle = col.pants; c.fillRect(-13, -24, 26, 12); rr(c, -9, -31, 18, 10, 3); c.fill();
    c.fillStyle = shade(col.pants, -0.2); rr(c, -4, -28, 8, 5, 1.5); c.fill();
    c.restore();
    c.strokeStyle = col.pants; c.lineWidth = 3.5; c.beginPath(); c.moveTo(-6, -30); c.lineTo(-8, -38); c.moveTo(6, -30); c.lineTo(8, -38); c.stroke();
    c.fillStyle = '#ffd21f'; circ(c, -6, -29.5, 1.7); c.fill(); circ(c, 6, -29.5, 1.7); c.fill();
    rr(c, -13, -39, 26, 26, 10); c.lineWidth = 3; c.strokeStyle = INK; c.stroke();
    face(c, 1, -54, 15, col.skin, col.hair || '#5a3a20', o.mood);
    return bob;
  }
  function helmet(c, colr, lamp, gold) {
    var base = gold ? '#ffd21f' : colr;
    c.beginPath(); c.arc(1, -61, 16, Math.PI, 0); c.closePath(); fs(c, base, 3);
    c.strokeStyle = shade(base, -0.18); c.lineWidth = 3; c.beginPath(); c.moveTo(1, -76); c.lineTo(1, -62); c.stroke();
    c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.ellipse(-6, -69, 5, 2.6, -0.5, 0, Math.PI * 2); c.fill();
    rr(c, -17, -63, 37, 5, 2.5); fs(c, shade(base, -0.12), 2.5);
    if (lamp) { circ(c, 13, -67, 4.2); fs(c, '#fffbe0', 2.5); c.fillStyle = 'rgba(255,250,200,.35)'; c.beginPath(); c.moveTo(16, -70); c.lineTo(34, -76); c.lineTo(34, -58); c.lineTo(16, -64); c.closePath(); c.fill(); }
  }
  function pickaxe(c, ang, len, steel) {
    c.save(); c.rotate(ang);
    c.strokeStyle = INK; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -len); c.stroke();
    c.strokeStyle = '#c47a3a'; c.lineWidth = 4; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -len); c.stroke();
    c.beginPath(); c.moveTo(-15, -len + 7); c.quadraticCurveTo(0, -len - 8, 17, -len + 4); c.lineTo(15, -len + 9); c.quadraticCurveTo(0, -len - 1, -13, -len + 11); c.closePath();
    fs(c, steel || '#d9e4f2', 2.5);
    c.fillStyle = 'rgba(255,255,255,.8)'; c.beginPath(); c.moveTo(-9, -len + 4); c.quadraticCurveTo(0, -len - 3, 8, -len + 2); c.lineTo(8, -len + 3.5); c.quadraticCurveTo(0, -len - 1.2, -9, -len + 5.5); c.closePath(); c.fill();
    c.restore();
  }
  // One uniform for the miners (orange shirt, blue overalls, yellow hard hat); hired hands wear teal and a sky-blue hat.
  var MINER = { shirt: '#ff8a3d', pants: '#2f6bff' }, HAND = { shirt: '#22c4b4', pants: '#2f6bff', hat: '#8fe0ff' };
  var SHIRTS = ['#ff8a3d', '#ff8a3d', '#ff8a3d', '#ff8a3d', '#ff8a3d', '#ff8a3d'];
  var SKINS = ['#ffd2a8', '#f1b98a', '#c98a5e', '#8d5a3b', '#ffe0c4', '#e0a070'];
  var HAIRS = ['#5a3a20', '#2a1a14', '#8a4a20', '#1a1210', '#c0702a', '#3a2418'];

  A.miner = function (c, x, y, o) {
    var s = o.s || 1, t = o.t || 0, k = o.k || 0;
    c.save(); c.translate(x, y); c.scale(s * (o.dir || 1), s);
    if (IMG.miner) { sprite(c, IMG.miner, 84, o); if (o.mode === 'carry' && o.ore) oreLump(c, -2, -50, o.ore); c.restore(); return; }
    var K = A.look.worker, U = K ? (o.hand ? K.hand : K) : o.hand ? HAND : MINER;
    var col = { shirt: U.shirt, pants: U.pants || (K && K.pants), boots: K && K.boots, skin: SKINS[k % SKINS.length], hair: HAIRS[(k * 7) % HAIRS.length] };
    var dig = o.mode === 'dig';
    var sw = dig ? ease(o.swing) : 0;
    if (K && K.behind) K.behind(c, o, t);
    body(c, o, col, t);
    if (K && K.over) K.over(c, o, t);
    if (dig) {
      // swing: raised back (-2.1 rad) down to striking forward (0.6 rad), the arm follows the handle
      var ang = -2.1 + sw * 2.7;
      c.save(); c.translate(2, -32); pickaxe(c, ang, 40, K && K.pick); c.restore();
      arm(c, -3, -35, 2 + Math.sin(ang) * 14, -32 - Math.cos(ang) * 14, col.shirt);
    } else if (o.mode === 'carry') {
      arm(c, -6, -35, -12, -70, col.shirt);
    } else {
      var sway = o.mode === 'walk' ? Math.sin(t * 12) * 0.5 : 0;
      c.save(); c.translate(-6, -34); c.rotate(-2.6 + sway * 0.3); pickaxe(c, 0, 34, K && K.pick); c.restore();
      arm(c, 0, -35, 6 + sway * 6, -23, col.shirt);
    }
    if (K && K.hatFn) K.hatFn(c, o.hand, t); else helmet(c, K ? U.hat : o.hand ? HAND.hat : '#ffd21f', true, o.gold);
    if (o.mode === 'carry' && o.ore) oreLump(c, -10, -84 + (o.oreBob || 0), o.ore);
    c.restore();
  };
  function oreLump(c, x, y, ore) {
    c.save(); c.translate(x, y);
    c.beginPath(); c.moveTo(-14, 6); c.lineTo(-11, -6); c.lineTo(-2, -12); c.lineTo(10, -8); c.lineTo(15, 4); c.lineTo(6, 10); c.lineTo(-8, 10); c.closePath();
    fs(c, ore.col, 3);
    c.fillStyle = ore.hi; c.beginPath(); c.moveTo(-8, -3); c.lineTo(-2, -8); c.lineTo(2, -4); c.lineTo(-4, 1); c.closePath(); c.fill();
    c.restore();
  }
  A.oreLump = oreLump;

  A.carrier = function (c, x, y, o) {
    var s = o.s || 1, t = o.t || 0, k = o.k || 0;
    c.save(); c.translate(x, y); c.scale(s * (o.dir || 1), s);
    if (IMG.carrier) { sprite(c, IMG.carrier, 84, o); if (o.load && o.ore) oreLump(c, 14, -44, o.ore); c.restore(); return; }
    var col = { shirt: '#22c55e', pants: '#7a4a2c', skin: SKINS[(k + 2) % SKINS.length], hair: HAIRS[k % HAIRS.length] };
    body(c, o, col, t);
    arm(c, 2, -34, 16, -30, col.shirt);
    if (o.load && o.ore) oreLump(c, 18, -40, o.ore);
    // cap instead of a helmet
    c.beginPath(); c.arc(1, -60, 15, Math.PI, 0); c.closePath(); fs(c, col.shirt, 3);
    rr(c, 2, -63, 22, 5, 2.5); fs(c, shade(col.shirt, -0.2), 2.5);
    c.restore();
  };
  A.operator = function (c, x, y, o) {
    var s = o.s || 1;
    c.save(); c.translate(x, y); c.scale(s, s);
    if (IMG.operator) { sprite(c, IMG.operator, 80, o); c.restore(); return; }
    var K = A.look.worker, col = { shirt: K ? K.shirt : '#3fb6ff', pants: K ? K.pants : '#2a4a9a', boots: K && K.boots, skin: '#ffd2a8', hair: '#5a3a20' }, id = { mode: 'idle' };
    if (K && K.behind) K.behind(c, id, o.t || 0);
    body(c, id, col, o.t || 0);
    if (K && K.over) K.over(c, id, o.t || 0);
    arm(c, 4, -34, 14, -45, col.shirt);
    if (K && K.hatFn) K.hatFn(c, false, o.t || 0); else helmet(c, K ? K.hat : '#ff8a1f', false, o.gold);
    c.restore();
  };
  // Someone sitting down on the job, feet at (x, y), facing right. o: { s, t, sk: 0 nap | 1 phone | 2 coffee, hat, shirt, k }.
  A.slacker = function (c, x, y, o) {
    var s = o.s || 1, t = o.t || 0, k = o.k || 0, sk = o.sk || 0;
    var col = { shirt: o.shirt || SHIRTS[k % SHIRTS.length], pants: o.pants || '#2f6bff', skin: SKINS[k % SKINS.length] }, K = A.look.worker, hat = o.hat || '#ffd21f';
    if (K) { var KU = o.hat === HAND.hat ? K.hand : K; col.shirt = KU.shirt; col.pants = K.pants; hat = KU.hat; }
    var br = sk === 0 ? Math.sin(t * 2.2) * 1.2 : 0;
    c.save(); c.translate(x, y); c.scale(s, s);
    c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(4, 0, 22, 4.5, 0, 0, Math.PI * 2); c.fill();
    // legs straight out in front, boots up
    c.lineCap = 'round';
    [[-2, -6], [3, -3]].forEach(function (L) {
      c.strokeStyle = INK; c.lineWidth = 9; c.beginPath(); c.moveTo(L[0], L[1] - 4); c.lineTo(L[0] + 18, L[1] - 2); c.stroke();
      c.strokeStyle = col.pants; c.lineWidth = 5; c.beginPath(); c.moveTo(L[0], L[1] - 4); c.lineTo(L[0] + 18, L[1] - 2); c.stroke();
      rr(c, L[0] + 18, L[1] - 9, 6, 11, 3); fs(c, '#6b3b1f', 2.5);
    });
    c.translate(-4, br);
    if (sk === 0) c.rotate(-0.12);
    rr(c, -12, -32, 24, 26, 9); fs(c, col.shirt, 3);
    rr(c, -10, -22, 20, 16, 6); fs(c, col.pants, 0);
    rr(c, -12, -32, 24, 26, 9); c.lineWidth = 3; c.strokeStyle = INK; c.stroke();
    var hx = sk === 0 ? 4 : 1, hy = sk === 0 ? -44 : -47;
    circ(c, hx, hy, 14); fs(c, col.skin, 3);
    c.fillStyle = 'rgba(255,110,130,.55)'; circ(c, hx + 8, hy + 5, 3.2); c.fill();
    c.strokeStyle = INK; c.lineWidth = 2.2;
    if (sk === 0) { c.beginPath(); c.arc(hx + 6, hy - 1, 2.5, 0.2, Math.PI - 0.2); c.moveTo(hx - 1.5, hy - 1); c.arc(hx - 1, hy - 1, 2.3, 0.2, Math.PI - 0.2); c.stroke(); c.beginPath(); c.arc(hx + 3, hy + 6, 2.2 + Math.max(0, br), 0, Math.PI * 2); c.stroke(); }
    else { c.fillStyle = INK; circ(c, hx + 7, hy - 1 + (sk === 1 ? 2 : 0), 2.3); c.fill(); circ(c, hx, hy - 1 + (sk === 1 ? 2 : 0), 2.2); c.fill(); c.beginPath(); c.arc(hx + 4, hy + 5, 3, 0.2, Math.PI - 0.4); c.stroke(); }
    // arms and what they hold
    c.lineCap = 'round';
    function arm(x2, y2) { A.arm(c, 2, -26, x2, y2, col.shirt); }
    if (sk === 1) {
      arm(14, -36);
      c.save(); c.translate(16, -40); c.rotate(-0.25);
      rr(c, -4, -9, 9, 15, 2.5); fs(c, '#3a2a4a', 2);
      c.fillStyle = 0.5 + 0.5 * Math.sin(t * 7) > 0.3 ? '#8fe0ff' : '#c8f2ff'; c.fillRect(-2, -7, 5, 10);
      c.restore();
    } else if (sk === 2) {
      arm(14, -28);
      rr(c, 11, -36, 11, 12, 3); fs(c, '#fff', 2.5);
      c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.arc(23, -30, 3.5, -Math.PI / 2, Math.PI / 2); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 2.5; var ph = (t * 0.9) % 1; c.globalAlpha = 1 - ph;
      c.beginPath(); c.moveTo(16, -40 - ph * 10); c.quadraticCurveTo(12, -45 - ph * 10, 16, -50 - ph * 10); c.stroke(); c.globalAlpha = 1;
    } else arm(14, -10);
    // hat
    c.beginPath(); c.arc(hx, hy - 4, 15, Math.PI, 0); c.closePath(); fs(c, hat, 3);
    rr(c, hx - 17, hy - 6, 36, 5, 2.5); fs(c, shade(hat, -0.15), 2.5);
    c.restore();
  };
  // The thought bubble over a slacker at (x, y) (its tail tip). sk: 0 Zzz, 1 phone, 2 coffee.
  A.bubble = function (c, x, y, sk, t, s) {
    s = s || 1; var bob = Math.sin(t * 3) * 3;
    c.save(); c.translate(x, y + bob); c.scale(s, s);
    c.beginPath(); c.moveTo(-6, -14); c.lineTo(0, 0); c.lineTo(8, -14); c.closePath(); fs(c, '#fff', 3);
    rr(c, -28, -52, 56, 40, 16); fs(c, '#fff', 3.5);
    c.fillStyle = '#fff'; c.fillRect(-5, -16, 12, 5);
    if (sk === 0) {
      c.font = '700 15px Fredoka,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      for (var i = 0; i < 3; i++) { var ph = (t * 0.9 + i / 3) % 1; c.globalAlpha = Math.min(1, 1.6 - ph * 1.4); c.fillStyle = '#6b5bff'; c.font = '700 ' + (10 + i * 4) + 'px Fredoka,sans-serif'; c.fillText('Z', -14 + i * 12, -24 - i * 4 - ph * 3); }
      c.globalAlpha = 1;
    } else { c.font = '22px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(sk === 1 ? '\uD83D\uDCF1' : '\u2615', 0, -31); }
    c.restore();
  };
  // The Foreman: hard hat, hi-vis vest, clipboard. o: { s, dir, mode: 'walk'|'idle', t, a: alpha }.
  A.foreman = function (c, x, y, o) {
    var s = o.s || 1, t = o.t || 0;
    c.save(); c.translate(x, y); c.scale(s * (o.dir || 1), s); if (o.a != null) c.globalAlpha = o.a;
    var col = { shirt: '#ffe14a', pants: '#3a3f6a', skin: '#f1b98a', hair: '#8a8a9a' };
    body(c, o, col, t);
    // hi-vis vest: orange with two silver stripes
    c.save(); rr(c, -13, -39, 26, 26, 10); c.clip();
    c.fillStyle = '#ff7a1a'; c.fillRect(-13, -39, 9, 26); c.fillRect(4, -39, 9, 26);
    c.fillStyle = '#eef4ff'; c.fillRect(-13, -27, 9, 3); c.fillRect(4, -27, 9, 3); c.fillRect(-13, -20, 9, 3); c.fillRect(4, -20, 9, 3);
    c.restore(); rr(c, -13, -39, 26, 26, 10); c.lineWidth = 3; c.strokeStyle = INK; c.stroke();
    // a grey moustache
    c.fillStyle = '#8a8a9a'; c.beginPath(); c.ellipse(4, -50, 6, 2.4, 0, 0, Math.PI * 2); c.fill(); c.lineWidth = 1.5; c.stroke();
    arm(c, 3, -34, 14, -30, '#ff7a1a');
    c.save(); c.translate(16, -36); c.rotate(0.15); rr(c, -6, -10, 14, 18, 3); fs(c, '#c98a4b', 2.5); c.fillStyle = '#fff'; c.fillRect(-4, -6, 10, 12);
    c.strokeStyle = '#8b5cf6'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-2, -3); c.lineTo(4, -3); c.moveTo(-2, 0); c.lineTo(4, 0); c.moveTo(-2, 3); c.lineTo(2, 3); c.stroke(); c.restore();
    helmet(c, '#ffffff', false, false);
    c.restore();
  };
  // The railway on the surface from x0 to x1, rail top at y.
  A.rails = function (c, x0, x1, y) {
    c.fillStyle = '#8a6a4a'; c.fillRect(x0, y + 4, x1 - x0, 6);
    for (var x = x0 + 4; x < x1; x += 15) { rr(c, x, y + 2, 9, 7, 2); fs(c, '#7a4a2c', 2); }
    rr(c, x0, y - 1, x1 - x0, 5, 2); fs(c, '#c7d6ee', 2.5);
  };
  A.WAGON = 40;                                                     // a wagon's length; the engine is 44
  A.trainLen = function (n, ww) { return 44 + n * ((ww || A.WAGON) + 4); };
  // The minecart train, left end at x, rail top at y, engine at the right. o: { wagons, ww (wagon length), fill 0..1,
  // ore, t, run (wheels turn and the chimney puffs), driver (true: someone drives), sk (slacking driver), gold }.
  A.minecart = function (c, x, y, o) {
    var P = A.look.cart, n = o.wagons || 1, ww = o.ww || A.WAGON, t = o.t || 0, spin = o.run ? t * 14 : 0;
    function wheel(wx) { circ(c, wx, y - 5, 6.5); fs(c, '#3a2a4a', 2); c.save(); c.translate(wx, y - 5); c.rotate(spin); c.strokeStyle = '#d9e4f2'; c.lineWidth = 2; c.beginPath(); c.moveTo(-4, 0); c.lineTo(4, 0); c.stroke(); c.restore(); }
    for (var i = 0; i < n; i++) {
      var wx = x + i * (ww + 4), top = y - 34;
      if (i) { c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.moveTo(wx - 5, y - 14); c.lineTo(wx + 1, y - 14); c.stroke(); }
      if (o.fill > 0.02 && o.ore) { var hh = 6 + Math.min(1, o.fill) * 16; c.beginPath(); c.moveTo(wx + 4, top + 3); c.quadraticCurveTo(wx + ww / 2, top + 3 - hh * 2, wx + ww - 4, top + 3); c.closePath(); c.fillStyle = o.ore.col; c.fill(); c.lineWidth = 2.5; c.strokeStyle = INK; c.stroke(); c.fillStyle = o.ore.hi; circ(c, wx + ww * 0.42, top - hh * 0.4, 2.6); c.fill(); }
      c.beginPath(); c.moveTo(wx, top); c.lineTo(wx + ww, top); c.lineTo(wx + ww - 5, y - 8); c.lineTo(wx + 5, y - 8); c.closePath(); fs(c, P ? P.wagon : o.gold ? '#ffd21f' : '#9aa6c0', 3);
      if (P && P.side) { c.save(); c.clip(); P.side(c, wx, top, ww, y, i, t); c.restore(); c.beginPath(); c.moveTo(wx, top); c.lineTo(wx + ww, top); c.lineTo(wx + ww - 5, y - 8); c.lineTo(wx + 5, y - 8); c.closePath(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke(); }
      rr(c, wx - 2, top - 3, ww + 4, 6, 3); fs(c, P ? P.rim : o.gold ? '#ffb21f' : '#6c7894', 2.5);
      if (!P || !P.side) { c.fillStyle = 'rgba(42,24,64,.25)'; c.fillRect(wx + 8, top + 8, ww - 16, 3); }
      wheel(wx + 10); wheel(wx + ww - 10);
    }
    var ex = x + n * (ww + 4), et = y - 40;
    c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.moveTo(ex - 5, y - 14); c.lineTo(ex + 1, y - 14); c.stroke();
    rr(c, ex, y - 30, 44, 22, 6); fs(c, P ? P.boiler : '#ff4f5e', 3);                           // boiler
    rr(c, ex + 2, et - 8, 20, 22, 4); fs(c, P ? P.cab : '#ffd21f', 3);                        // cab
    rr(c, ex + 5, et - 4, 14, 9, 3); fs(c, '#8fe0ff', 2);
    rr(c, ex + 32, y - 44, 8, 15, 2); fs(c, '#3a2a4a', 2.5);                     // chimney
    if (o.run) for (var p = 0; p < 3; p++) { var ph = (t * 1.6 + p / 3) % 1; c.globalAlpha = 0.8 * (1 - ph); circ(c, ex + 36 - ph * 18, y - 50 - ph * 22, 4 + ph * 6); fs(c, '#fff', 0); }
    c.globalAlpha = 1;
    if (P && P.engine) P.engine(c, ex, y, t);
    wheel(ex + 10); wheel(ex + 34);
    if (o.sk != null && o.sk >= 0) { /* the driver is sitting by the track (drawn by the caller) */ }
    else if (o.driver) { circ(c, ex + 12, et - 13, 8); fs(c, '#ffd2a8', 2.5); c.beginPath(); c.arc(ex + 12, et - 16, 9, Math.PI, 0); c.closePath(); fs(c, A.look.worker ? A.look.worker.hat : '#22c55e', 2.5); c.fillStyle = INK; circ(c, ex + 15, et - 13, 1.6); c.fill(); }
  };

  // A manager's portrait in a circle of radius r centred at (x, y). kind: 'shaft' | 'lift' | 'yard'.
  A.manager = function (c, x, y, r, kind, k) {
    c.save(); c.translate(x, y);
    circ(c, 0, 0, r); c.fillStyle = kind === 'lift' ? '#8fe0ff' : kind === 'yard' ? '#b8ffb0' : '#fff2a0'; c.fill();
    c.save(); circ(c, 0, 0, r - 1); c.clip();
    var s = r / 30;
    if (IMG.manager) { c.drawImage(IMG.manager, -r * 1.05, -r * 0.95, r * 2.1, r * 2.1); }
    else {
      c.scale(s, s);
      var skin = SKINS[(k || 0) % SKINS.length];
      rr(c, -22, 12, 44, 30, 12); fs(c, kind === 'lift' ? '#2f6bff' : kind === 'yard' ? '#16a34a' : '#8b5cf6', 3);
      c.beginPath(); c.moveTo(-6, 12); c.lineTo(0, 22); c.lineTo(6, 12); c.closePath(); fs(c, '#fff', 2);
      c.beginPath(); c.moveTo(-2, 15); c.lineTo(2, 15); c.lineTo(3, 28); c.lineTo(0, 31); c.lineTo(-3, 28); c.closePath(); fs(c, '#ff4f5e', 1.5);
      face(c, -2, -2, 15, skin, HAIRS[(k || 0) % HAIRS.length]);
      if ((k || 0) % 2) { c.fillStyle = HAIRS[(k || 0) % HAIRS.length]; c.beginPath(); c.ellipse(1, 3.5, 6.5, 2.4, 0, 0, Math.PI * 2); c.fill(); c.lineWidth = 1.5; c.strokeStyle = INK; c.stroke(); }
      // bowler hat
      c.beginPath(); c.ellipse(0, -14, 18, 4.5, 0, 0, Math.PI * 2); fs(c, '#3a2a4a', 2.5);
      c.beginPath(); c.arc(0, -15, 11, Math.PI, 0); c.closePath(); fs(c, '#3a2a4a', 2.5);
      rr(c, -11, -18, 22, 4, 1); c.fillStyle = '#ffd21f'; c.fill();
    }
    c.restore();
    circ(c, 0, 0, r); c.lineWidth = 3; c.strokeStyle = INK; c.stroke();
    c.restore();
  };

  // ---------------------------------------------------------------- ores
  A.ore = function (c, i, x, y, size, ore) {
    var shape = ore && ore.shape || (i === 0 ? 'lump' : i <= 4 ? 'nugget' : 'gem');
    if (IMG.ores && i < 8) {
      var w = IMG.ores.width / 8, h = IMG.ores.height;
      c.drawImage(IMG.ores, w * i, 0, w, h, x - size / 2, y - size / 2, size, size);
      return;
    }
    c.save(); c.translate(x, y); var k = size / 40; c.scale(k, k);
    if (shape === 'lump') {   // coal, obsidian, meteorite: a dark lump
      c.beginPath(); c.moveTo(-16, 6); c.lineTo(-12, -10); c.lineTo(2, -16); c.lineTo(15, -6); c.lineTo(14, 10); c.lineTo(0, 16); c.lineTo(-12, 13); c.closePath(); fs(c, ore.col, 3);
      c.fillStyle = ore.hi; c.beginPath(); c.moveTo(-8, -6); c.lineTo(1, -11); c.lineTo(4, -5); c.lineTo(-5, 0); c.closePath(); c.fill();
    } else if (shape === 'nugget') {   // metals: nugget
      c.beginPath(); c.moveTo(-17, 4); c.quadraticCurveTo(-16, -12, -2, -14); c.quadraticCurveTo(14, -15, 17, -2); c.quadraticCurveTo(18, 12, 2, 14); c.quadraticCurveTo(-14, 15, -17, 4); c.closePath(); fs(c, ore.col, 3);
      c.fillStyle = ore.hi; c.beginPath(); c.ellipse(-5, -6, 6, 3.5, -0.5, 0, Math.PI * 2); c.fill();
      c.fillStyle = shade(ore.col, -0.25); c.beginPath(); c.ellipse(6, 6, 5, 3, 0.3, 0, Math.PI * 2); c.fill();
    } else {          // gems: faceted
      c.beginPath(); c.moveTo(-16, -5); c.lineTo(-8, -15); c.lineTo(8, -15); c.lineTo(16, -5); c.lineTo(0, 17); c.closePath(); fs(c, ore.col, 3);
      c.fillStyle = ore.hi; c.beginPath(); c.moveTo(-8, -15); c.lineTo(-3, -5); c.lineTo(-16, -5); c.closePath(); c.fill();
      c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.moveTo(-3, -5); c.lineTo(3, -5); c.lineTo(0, 17); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(42,24,64,.45)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-16, -5); c.lineTo(16, -5); c.moveTo(-8, -15); c.lineTo(-3, -5); c.lineTo(0, 17); c.lineTo(3, -5); c.lineTo(8, -15); c.stroke();
    }
    c.restore();
  };

  // ---------------------------------------------------------------- rock and scenery
  // One tile of a mine's rock, repeated over the whole screen: big quiet patches and a few pebbles, so it reads as rock and not as a pattern.
  // Everything is drawn nine times, once for each neighbour, so nothing is cut at the edge.
  var tiles = {}, TILE = 512;
  A.rockTile = function (pal, id) {
    if (tiles[id]) return tiles[id];
    var cv = document.createElement('canvas'); cv.width = cv.height = TILE;
    var c = cv.getContext('2d'), R = rnd(id.length * 977 + 13);
    c.fillStyle = pal.rock[0]; c.fillRect(0, 0, TILE, TILE);
    function wrap(fn) { for (var dx = -TILE; dx <= TILE; dx += TILE) for (var dy = -TILE; dy <= TILE; dy += TILE) fn(dx, dy); }
    function lump(x, y, r, a, col) { c.fillStyle = col; wrap(function (dx, dy) { c.beginPath(); c.ellipse(x + dx, y + dy, r * 1.5, r, a, 0, Math.PI * 2); c.fill(); }); }
    var x, y, r, a, i, soft = mix(pal.rock[0], pal.rock[1], 0.55), deep = mix(pal.rock[0], pal.rock[1], 0.95);
    for (i = 0; i < 20; i++) lump(R() * TILE, R() * TILE, 26 + R() * 44, R() * 0.5 - 0.25, i % 3 ? soft : deep);
    // stones: a dark edge under, a light one on top
    for (i = 0; i < 15; i++) {
      x = R() * TILE; y = R() * TILE; r = 7 + R() * 11; a = R() * 0.7 - 0.35;
      lump(x, y + 2.5, r + 1, a, pal.rock[2]); lump(x, y, r, a, pal.rock[1]); lump(x - r * 0.25, y - r * 0.35, r * 0.5, a, mix(pal.rock[0], pal.rock[1], 0.3));
    }
    for (i = 0; i < 34; i++) lump(R() * TILE, R() * TILE, 1.6 + R() * 2.6, 0, R() < 0.5 ? shade(pal.rock[0], 0.2) : pal.rock[2]);
    // a few cracks
    c.strokeStyle = pal.rock[2]; c.lineWidth = 2.5; c.lineCap = c.lineJoin = 'round';
    for (i = 0; i < 6; i++) { x = R() * TILE; y = R() * TILE; var p = [[0, 0]]; for (var j = 0; j < 3; j++) p.push([p[j][0] + 10 + R() * 14, p[j][1] + R() * 22 - 11]); wrap(function (dx, dy) { c.beginPath(); p.forEach(function (q) { c.lineTo(x + dx + q[0], y + dy + q[1]); }); c.stroke(); }); }
    tiles[id] = cv;
    return cv;
  };
  A.cloud = function (c, x, y, s, a) {
    c.save(); c.translate(x, y); c.scale(s, s); c.globalAlpha = a == null ? 1 : a;
    c.fillStyle = '#fff';
    [[0, 0, 26], [26, -10, 30], [56, 0, 24], [28, 8, 26], [-20, 8, 18], [78, 8, 16]].forEach(function (p) { circ(c, p[0], p[1], p[2]); c.fill(); });
    c.fillStyle = 'rgba(160,190,255,.35)'; c.beginPath(); c.ellipse(28, 20, 56, 8, 0, 0, Math.PI * 2); c.fill();
    c.restore();
  };
  A.sun = function (c, x, y, r, t) {
    c.save(); c.translate(x, y);
    c.rotate(t * 0.15);
    c.fillStyle = 'rgba(255,240,140,.55)';
    for (var i = 0; i < 12; i++) { c.rotate(Math.PI / 6); c.beginPath(); c.moveTo(r * 0.9, -7); c.lineTo(r * 1.65, 0); c.lineTo(r * 0.9, 7); c.closePath(); c.fill(); }
    c.restore();
    circ(c, x, y, r); var g = c.createRadialGradient(x - r * 0.3, y - r * 0.3, 2, x, y, r); g.addColorStop(0, '#fffbd0'); g.addColorStop(1, '#ffd21f');
    c.fillStyle = g; c.fill(); c.lineWidth = 3; c.strokeStyle = '#ffb21f'; c.stroke();
  };
  // A night sky (Comet Crater): a crescent moon with a soft halo. A.nightStars scatters twinkling stars over a box.
  A.moon = function (c, x, y, r) {
    var h = c.createRadialGradient(x, y, r * 0.6, x, y, r * 2.6); h.addColorStop(0, 'rgba(210,225,255,.35)'); h.addColorStop(1, 'rgba(210,225,255,0)');
    c.fillStyle = h; c.fillRect(x - r * 2.6, y - r * 2.6, r * 5.2, r * 5.2);
    circ(c, x, y, r); c.fillStyle = '#f4f7ff'; c.fill(); c.lineWidth = 3; c.strokeStyle = '#b9c4ee'; c.stroke();
    c.fillStyle = '#d5dcf6'; [[-r * 0.3, -r * 0.2, r * 0.22], [r * 0.25, r * 0.3, r * 0.16], [r * 0.3, -r * 0.4, r * 0.1]].forEach(function (b) { circ(c, x + b[0], y + b[1], b[2]); c.fill(); });
  };
  A.nightStars = function (c, x0, y0, w, h, t, n) {
    var R = rnd(4711);
    for (var i = 0; i < (n || 40); i++) {
      var sx = x0 + R() * w, sy = y0 + R() * h, tw = 0.55 + 0.45 * Math.sin(t * (1 + R() * 2) + i);
      c.globalAlpha = tw; A.star4(c, sx, sy, 2.5 + R() * 4, i % 5 === 0 ? '#ffe9a0' : '#fff');
    }
    c.globalAlpha = 1;
  };
  // The headframe over the lift: a steel A-frame with a spinning wheel. x: left of the shaft column, w its width.
  A.headframe = function (c, x, w, top, ang, col, gold) {
    var cx = x + w / 2, base = 0, H = A.look.theme;
    var steel = H ? H.steel : gold ? '#ffd21f' : col;
    c.lineCap = 'round';
    function beam(x1, y1, x2, y2, lw) {
      c.strokeStyle = INK; c.lineWidth = lw + 5; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
      c.strokeStyle = steel; c.lineWidth = lw; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
    }
    beam(x + 6, base, cx - 8, top + 20, 9); beam(x + w - 6, base, cx + 8, top + 20, 9);
    for (var k = 1; k < 4; k++) { var yy = base + (top + 20 - base) * k / 4, ww = (w / 2 - 6) * (1 - k / 4) + 8; beam(cx - ww, yy, cx + ww, yy, 5); }
    // wheel
    circ(c, cx, top + 14, 24); fs(c, H ? H.wheel : shade(steel, 0.3), 4);
    c.save(); c.translate(cx, top + 14); c.rotate(ang);
    c.strokeStyle = INK; c.lineWidth = 3;
    for (var s = 0; s < 4; s++) { c.rotate(Math.PI / 4); c.beginPath(); c.moveTo(-20, 0); c.lineTo(20, 0); c.stroke(); }
    c.restore();
    circ(c, cx, top + 14, 6); fs(c, INK, 0);
    if (H && H.head) H.head(c, cx, top, A.clock || 0);
  };
  // The Golden Headframe, standing on the ground at (cx, y): its floors (up to six drawn, each narrower than the last), a wheel on
  // top, and a flag that says how many floors there are.
  var TOWER = [['#ffc93c', '#ffb21f'], ['#ff7a8a', '#f45a70'], ['#5fdc8c', '#38c270'], ['#6cb8ff', '#3f98f2'], ['#b98cff', '#9a66f0'], ['#c9f6ff', '#93e4f5']];   // gold, ruby, emerald, sapphire, amethyst, diamond, and gold again
  A.tower = function (c, cx, y, floors, t) {
    if (!(floors > 0)) return;
    // each new floor paints one storey, from the bottom up; the fifth one, the big one, finishes the colour
    var n = Math.min(6, floors), fh = 21, i, k, cyc = Math.floor((floors - 1) / 5), did = floors - cyc * 5;
    rr(c, cx - 43, y - 8, 86, 9, 3); fs(c, '#8a5cff', 3);
    for (i = 0; i < n; i++) {
      var w = 72 - i * 8, b = y - 8 - i * fh, wn = w > 50 ? 3 : 2;
      rr(c, cx - w / 2 + 3, b - fh + 3, w - 6, fh - 2, 3); fs(c, TOWER[(i < did || did === 5 ? cyc : cyc - 1) % TOWER.length][i % 2], 3);
      for (k = 0; k < wn; k++) { rr(c, cx + (k - (wn - 1) / 2) * 16 - 4, b - 15, 8, 9, 2); fs(c, '#fff8d8', 1.8); }
      rr(c, cx - w / 2, b - fh, w, 6, 3); fs(c, '#ffe27a', 2.5);
    }
    var ty = y - 8 - n * fh, wv = Math.sin((t || 0) * 4) * 2;
    c.strokeStyle = INK; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(cx, ty - 14); c.lineTo(cx, ty - 50); c.stroke();
    c.beginPath(); c.moveTo(cx + 1, ty - 51); c.quadraticCurveTo(cx + 16, ty - 55 + wv, cx + 34, ty - 50); c.lineTo(cx + 34, ty - 33); c.quadraticCurveTo(cx + 16, ty - 38 + wv, cx + 1, ty - 33); c.closePath(); fs(c, '#ff4f8b', 2.5);
    c.fillStyle = '#fff'; c.font = '700 14px Fredoka,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(floors), cx + 18, ty - 42 + wv * 0.5);
    circ(c, cx, ty - 13, 12); fs(c, '#ffe27a', 3);
    c.save(); c.translate(cx, ty - 13); c.rotate((t || 0) * 0.8); c.strokeStyle = INK; c.lineWidth = 2; for (k = 0; k < 3; k++) { c.rotate(Math.PI / 3); c.beginPath(); c.moveTo(-9, 0); c.lineTo(9, 0); c.stroke(); } c.restore();
    A.star4(c, cx + 34 * Math.sin((t || 0) * 0.9), y - 16 - (n * fh - 8) * Math.abs(Math.cos((t || 0) * 0.7)), 6, '#fff');
  };
  A.cage = function (c, x, y, w, h, o) {
    var frame = A.look.theme ? A.look.theme.cage : o.gold ? '#ffd21f' : o.col || '#ff8a1f';
    rr(c, x, y, w, h, 10); fs(c, 'rgba(255,255,255,.25)', 3.5);
    if (o.fill > 0) {
      var hh = 6 + o.fill * (h * 0.38);
      c.save(); rr(c, x + 4, y + 4, w - 8, h - 8, 8); c.clip();
      c.beginPath(); c.moveTo(x + 4, y + h - 4); c.quadraticCurveTo(x + w / 2, y + h - 4 - hh * 2, x + w - 4, y + h - 4); c.closePath();
      c.fillStyle = o.ore ? o.ore.col : '#c06d36'; c.fill(); c.lineWidth = 2.5; c.strokeStyle = INK; c.stroke();
      c.restore();
    }
    if (o.sk != null && o.sk >= 0) A.slacker(c, x + w * 0.36, y + h - 6, { s: 0.66, t: o.t, sk: o.sk, hat: '#ff8a1f', shirt: '#3fb6ff' });
    else if (o.op !== false) A.operator(c, x + w * 0.36, y + h - 6, { s: 0.72, t: o.t, gold: o.gold });
    c.lineWidth = 6; c.strokeStyle = INK;
    rr(c, x, y, w, h, 10); c.stroke();
    c.lineWidth = 4; c.strokeStyle = frame;
    rr(c, x, y, w, h, 10); c.stroke();
    // bars
    c.strokeStyle = INK; c.lineWidth = 2.5;
    c.beginPath(); c.moveTo(x + w * 0.72, y + 6); c.lineTo(x + w * 0.72, y + h - 6); c.moveTo(x + w - 10, y + 6); c.lineTo(x + w - 10, y + h - 6); c.stroke();
    rr(c, x - 4, y - 10, w + 8, 12, 5); fs(c, frame, 3);
    if (o.gold) { c.fillStyle = '#fff'; c.font = '700 11px Fredoka,sans-serif'; c.textAlign = 'center'; c.fillText('★', x + w / 2, y - 0.5); }
  };
  A.crate = function (c, x, y, w, h, fill, ore, full) {
    // wooden crate, the top of the ore heap showing
    if (fill > 0.02) {
      var hh = Math.min(1, fill) * 26 + 4;
      c.beginPath(); c.moveTo(x + 2, y + 4); c.quadraticCurveTo(x + w / 2, y + 4 - hh * 2, x + w - 2, y + 4); c.closePath();
      c.fillStyle = ore.col; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke();
      c.fillStyle = ore.hi; circ(c, x + w * 0.4, y + 4 - hh * 0.6, 3.5); c.fill(); circ(c, x + w * 0.62, y + 2 - hh * 0.35, 2.5); c.fill();
    }
    rr(c, x, y, w, h, 6); fs(c, '#e8a050', 3.5);
    c.strokeStyle = '#a8602a'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(x + 4, y + h / 2); c.lineTo(x + w - 4, y + h / 2); c.moveTo(x + 6, y + 5); c.lineTo(x + w - 6, y + h - 5); c.stroke();
    // (the FULL tag goes on the crate's front: above it is the manager's round picture, which would cover it)
    if (full) { rr(c, x + w / 2 - 23, y + h / 2 - 11, 46, 21, 8); fs(c, '#ff4f5e', 3); c.fillStyle = '#fff'; c.font = '700 13px Fredoka,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(A.L('FULL'), x + w / 2, y + h / 2); }
  };
  A.pile = function (c, x, y, w, fill, ore) {
    var hh = 8 + Math.min(1, fill) * 46;
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + w / 2, y - hh * 2, x + w, y); c.closePath();
    c.fillStyle = ore.col; c.fill(); c.lineWidth = 3.5; c.strokeStyle = INK; c.stroke();
    var R = rnd(7);
    for (var i = 0; i < 6 + fill * 10; i++) {
      var px = x + 10 + R() * (w - 20), top = y - (1 - Math.pow((px - x - w / 2) / (w / 2), 2)) * hh;
      var py = top + 6 + R() * Math.max(2, y - top - 10);
      c.fillStyle = R() < 0.5 ? ore.hi : shade(ore.col, -0.25); circ(c, px, py, 2 + R() * 3); c.fill();
    }
  };
  // The warehouse building (x, y = ground), w wide.
  A.warehouse = function (c, x, y, w, pal) {
    var h = 92, H = A.look.theme;
    rr(c, x, y - h, w, h, 6); fs(c, H ? H.wall : '#fff4e0', 3.5);
    c.fillStyle = 'rgba(42,24,64,.08)'; for (var i = 1; i < 6; i++) c.fillRect(x + i * w / 6 - 1, y - h + 4, 2, h - 8);
    // roof
    c.beginPath(); c.moveTo(x - 14, y - h + 4); c.lineTo(x + w / 2, y - h - 46); c.lineTo(x + w + 14, y - h + 4); c.closePath(); fs(c, H ? H.roof : pal.accent, 3.5);
    c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 3; c.beginPath(); c.moveTo(x + 4, y - h - 4); c.lineTo(x + w / 2, y - h - 36); c.stroke();
    // big door
    rr(c, x + w / 2 - 30, y - 62, 60, 62, 8); fs(c, H ? H.door : '#ffb21f', 3.5);
    c.strokeStyle = H ? shade(H.door, -0.3) : '#c47a00'; c.lineWidth = 3; c.beginPath(); c.moveTo(x + w / 2 - 26, y - 56); c.lineTo(x + w / 2 + 26, y - 4); c.moveTo(x + w / 2 + 26, y - 56); c.lineTo(x + w / 2 - 26, y - 4); c.stroke();
    // window
    circ(c, x + w / 2, y - h - 14, 10); fs(c, '#8fe0ff', 3);
    if (H && H.house) H.house(c, x, y, w, h, A.clock || 0);
  };
  // The break room sign on the warehouse (level 1-3), with a steaming cup.
  A.breakSign = function (c, x, y, level, t) {
    rr(c, x - 38, y - 15, 76, 30, 10); fs(c, '#fff', 3);
    c.font = '20px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = INK; c.fillText('\u2615', x - 20, y + 1);
    for (var i = 0; i < 3; i++) A.star4(c, x + 2 + i * 12, y, 5.5, i < level ? '#ffd21f' : '#e4dcef');
    c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 3; c.lineCap = 'round';
    for (var k = 0; k < 2; k++) { var ph = (t * 0.8 + k * 0.5) % 1; c.globalAlpha = 1 - ph; c.beginPath(); c.moveTo(x - 22 + k * 6, y - 16 - ph * 18); c.quadraticCurveTo(x - 28 + k * 6, y - 24 - ph * 18, x - 22 + k * 6, y - 32 - ph * 18); c.stroke(); }
    c.globalAlpha = 1;
  };
  // The market truck, ground at y, facing left; bed fill 0..1.
  A.truck = function (c, x, y, fill, ore, t, bounce) {
    c.save(); c.translate(x, y - (bounce || 0));
    rr(c, -40, -54, 54, 34, 6); fs(c, '#ffd21f', 3.5);                     // bed
    if (fill > 0.02) { c.beginPath(); c.moveTo(-38, -54); c.quadraticCurveTo(-13, -54 - fill * 40, 12, -54); c.closePath(); c.fillStyle = ore.col; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke(); rr(c, -40, -54, 54, 34, 6); fs(c, '#ffd21f', 3.5); }
    c.fillStyle = '#ff8a1f'; c.fillRect(-36, -42, 46, 6);
    rr(c, -70, -48, 34, 30, 8); fs(c, '#ff4f5e', 3.5);                   // cab
    rr(c, -64, -43, 18, 12, 4); fs(c, '#8fe0ff', 2.5);
    rr(c, -74, -24, 92, 10, 4); fs(c, '#5a4a6a', 3);
    [-56, 0].forEach(function (wx) { circ(c, wx, -12, 11); fs(c, '#2a1840', 0); circ(c, wx, -12, 5); fs(c, '#d9e4f2', 2); });
    c.restore();
  };
  // Scenery beside the mine: a round tree, a pine (snowy in the frost mine), a cactus (ruby), and for the deep mines
  // a rock spire, a boulder and a crystal cluster; and a flower.
  A.tree = function (c, x, y, s, kind, pal) {
    c.save(); c.translate(x, y); c.scale(s, s);
    if (kind === 'cactus') {
      rr(c, -10, -90, 20, 90, 10); fs(c, '#3fbf5a', 3.5);
      rr(c, -34, -66, 14, 34, 7); fs(c, '#3fbf5a', 3); rr(c, -26, -40, 18, 12, 6); fs(c, '#3fbf5a', 0);
      rr(c, 20, -76, 14, 30, 7); fs(c, '#3fbf5a', 3); rr(c, 8, -52, 18, 12, 6); fs(c, '#3fbf5a', 0);
      c.fillStyle = '#ff4f8b'; circ(c, 0, -94, 6); c.fill();
    } else if (kind === 'spire') {        // Cinder Gorge: a dark rock spire with a glowing crack
      c.beginPath(); c.moveTo(-22, 0); c.lineTo(-14, -52); c.lineTo(-4, -96); c.lineTo(8, -60); c.lineTo(22, 0); c.closePath(); fs(c, '#4a2238', 3.5);
      c.fillStyle = '#6a3350'; c.beginPath(); c.moveTo(-14, -52); c.lineTo(-4, -96); c.lineTo(0, -50); c.closePath(); c.fill();
      c.strokeStyle = '#ff8a3a'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(4, -6); c.lineTo(0, -26); c.lineTo(6, -40); c.stroke();
      c.fillStyle = 'rgba(255,150,60,.35)'; circ(c, 2, -22, 12); c.fill();
    } else if (kind === 'boulder') {      // Comet Crater: a pitted grey boulder
      c.beginPath(); c.moveTo(-30, 0); c.quadraticCurveTo(-36, -34, -10, -44); c.quadraticCurveTo(22, -52, 32, -22); c.quadraticCurveTo(36, -4, 28, 0); c.closePath(); fs(c, '#7f8cc0', 3.5);
      c.fillStyle = '#a9b6ea'; c.beginPath(); c.ellipse(-8, -32, 12, 6, -0.3, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#5a66a0'; [[10, -18, 6], [-14, -12, 4], [18, -34, 3.5]].forEach(function (b) { circ(c, b[0], b[1], b[2]); c.fill(); });
    } else if (kind === 'crystal') {      // Prism Deep: a cluster of pastel crystals
      [[-16, 0.75, '#ff9ad5', -0.3], [14, 0.85, '#9fe8ff', 0.28], [0, 1.15, '#c9acff', 0]].forEach(function (k) {
        c.save(); c.translate(k[0], 0); c.rotate(k[3]); c.scale(k[1], k[1]);
        c.beginPath(); c.moveTo(-11, 0); c.lineTo(-11, -48); c.lineTo(0, -66); c.lineTo(11, -48); c.lineTo(11, 0); c.closePath(); fs(c, k[2], 3.5);
        c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.moveTo(-11, -48); c.lineTo(0, -66); c.lineTo(-2, -44); c.lineTo(-2, 0); c.lineTo(-11, 0); c.closePath(); c.fill();
        c.restore();
      });
    } else if (kind === 'pine') {
      c.fillStyle = '#7a4a2c'; c.fillRect(-6, -16, 12, 16); c.strokeStyle = INK; c.lineWidth = 3; c.strokeRect(-6, -16, 12, 16);
      [[-16, 46], [-46, 38], [-74, 28]].forEach(function (L) { c.beginPath(); c.moveTo(-L[1], L[0]); c.lineTo(0, L[0] - 46); c.lineTo(L[1], L[0]); c.closePath(); fs(c, '#2fae6a', 3.5); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-L[1] * 0.45, L[0] - 25); c.lineTo(0, L[0] - 46); c.lineTo(L[1] * 0.45, L[0] - 25); c.closePath(); c.fill(); });
    } else {
      c.fillStyle = '#8a5a34'; c.fillRect(-7, -40, 14, 40); c.strokeStyle = INK; c.lineWidth = 3; c.strokeRect(-7, -40, 14, 40);
      [[-22, -58, 26], [20, -60, 24], [0, -80, 30]].forEach(function (b) { circ(c, b[0], b[1], b[2]); fs(c, pal && pal.hill2 || '#36b04a', 3.5); });
      c.fillStyle = 'rgba(255,255,255,.35)'; circ(c, -8, -92, 8); c.fill();
      c.fillStyle = '#ff4f5e'; [[-20, -62], [14, -70], [2, -48]].forEach(function (a) { circ(c, a[0], a[1], 4); c.fill(); });
    }
    c.restore();
  };
  A.flower = function (c, x, y, col) {
    c.strokeStyle = '#2f9b45'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 12); c.stroke();
    c.fillStyle = col; for (var i = 0; i < 5; i++) { var a = i * Math.PI * 0.4; circ(c, x + Math.cos(a) * 4, y - 14 + Math.sin(a) * 4, 3.2); c.fill(); }
    c.fillStyle = '#ffd21f'; circ(c, x, y - 14, 2.4); c.fill();
  };
  A.signpost = function (c, x, y, w, h, can) {
    c.fillStyle = '#7a4a2c'; c.fillRect(x + 14, y + h - 4, 10, 30); c.fillRect(x + w - 24, y + h - 4, 10, 30);
    c.strokeStyle = INK; c.lineWidth = 3; c.strokeRect(x + 14, y + h - 4, 10, 30); c.strokeRect(x + w - 24, y + h - 4, 10, 30);
    rr(c, x, y, w, h, 14); fs(c, can ? '#ffcf6a' : '#e8b878', 4);
    c.strokeStyle = 'rgba(122,74,44,.4)'; c.lineWidth = 2; for (var i = 1; i < 3; i++) { c.beginPath(); c.moveTo(x + 8, y + i * h / 3); c.lineTo(x + w - 8, y + i * h / 3); c.stroke(); }
  };
  // A rounded button in the scene. style: 'up' (green, can buy), 'off' (grey), 'gold', 'pink', 'blue', 'red'.
  // Returns the colour for its label: A.text outlines every label in ink, so the label itself is never ink.
  var BTN = { up: ['#b6ff7a', '#2fcf4a', '#ffffff'], off: ['#e9e3f3', '#b3a6c6', '#f6f1fc'], gold: ['#fff07a', '#ffb21f', INK], pink: ['#ffb0e0', '#d04dff', '#ffffff'], blue: ['#a8ecff', '#2f9bff', '#ffffff'], red: ['#ffb0a0', '#ff4f5e', '#ffffff'] };
  A.button = function (c, x, y, w, h, style, press) {
    var b = BTN[style] || BTN.off, dy = press ? 3 : 0;
    rr(c, x, y + 5, w, h, h / 2.4); c.fillStyle = INK; c.fill();
    rr(c, x, y + dy, w, h, h / 2.4);
    var g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, b[0]); g.addColorStop(1, b[1]);
    c.fillStyle = g; c.fill(); c.lineWidth = 3.5; c.strokeStyle = INK; c.stroke();
    c.fillStyle = 'rgba(255,255,255,.45)'; rr(c, x + 8, y + dy + 4, w - 16, h * 0.28, h * 0.14); c.fill();
    return b[2];
  };
  // an emoji in the text is drawn (../tycoon-icons.js), a little larger than the letters
  var ICO = typeof window !== 'undefined' && window.TycoonIcons;
  A.text = function (c, s, x, y, size, fill, align, weight) {
    c.font = (weight || 700) + ' ' + size + 'px Fredoka,ui-rounded,system-ui,sans-serif';
    var bits = ICO && ICO.split(String(s)), is = size * 1.3;
    if (bits) {
      var w = bits.map(function (b) { return b[1] ? is : c.measureText(b[0]).width; }), all = w.reduce(function (a, b) { return a + b; }, 0), at = align === 'left' ? x : align === 'right' ? x - all : x - all / 2;
      bits.forEach(function (b, i) { if (b[1]) ICO.draw(c, b[0], at + is / 2, y - size * 0.06, is, INK); else A.text(c, b[0], at, y, size, fill, 'left', weight); at += w[i]; });
      return;
    }
    c.textAlign = align || 'center'; c.textBaseline = 'middle';
    c.lineJoin = 'round'; c.lineWidth = Math.max(3, size / 5); c.strokeStyle = INK; c.strokeText(s, x, y);
    c.fillStyle = fill || '#fff'; c.fillText(s, x, y);
  };
  A.plainText = function (c, s, x, y, size, fill, align, weight) {
    c.font = (weight || 700) + ' ' + size + 'px Fredoka,ui-rounded,system-ui,sans-serif';
    c.textAlign = align || 'center'; c.textBaseline = 'middle'; c.fillStyle = fill || INK; c.fillText(s, x, y);
  };
  // "HIRE" in the round slot of a manager still to be hired (x, y: the word's centre). A word too long for the circle, like
  // the Spanish one, gets a white label of its own, so its ends aren't lost on the dark tunnel around it.
  A.hireWord = function (c, s, x, y) {
    c.font = '700 11px Fredoka,ui-rounded,system-ui,sans-serif';
    var w = c.measureText(s).width, big = w > 44;
    if (big) { rr(c, x - w / 2 - 6, y - 8, w + 12, 17, 7); fs(c, '#fff', 2.5); }
    A.plainText(c, s, x, y + (big ? 1 : 0), 11, INK);
  };
  A.coin = function (c, x, y, r, spin) {
    var sx = Math.max(0.15, Math.abs(Math.cos(spin || 0)));
    c.save(); c.translate(x, y); c.scale(sx, 1);
    circ(c, 0, 0, r); c.fillStyle = '#ffd21f'; c.fill(); c.lineWidth = Math.max(1.5, r * 0.22); c.strokeStyle = '#b86e00'; c.stroke();
    circ(c, 0, 0, r * 0.62); c.strokeStyle = '#ffb21f'; c.lineWidth = Math.max(1, r * 0.14); c.stroke();
    c.fillStyle = '#fff7b0'; circ(c, -r * 0.3, -r * 0.3, r * 0.22); c.fill();
    c.restore();
  };
  A.star4 = function (c, x, y, r, col) {
    c.fillStyle = col || '#fff'; c.beginPath();
    c.moveTo(x, y - r); c.quadraticCurveTo(x, y, x + r, y); c.quadraticCurveTo(x, y, x, y + r); c.quadraticCurveTo(x, y, x - r, y); c.quadraticCurveTo(x, y, x, y - r); c.fill();
  };
  // The tutorial hand: a white glove pointing down at (x, y) (fingertip).
  A.hand = function (c, x, y, s) {
    c.save(); c.translate(x, y); c.scale(s, s); c.rotate(-0.35);
    rr(c, -6, 0, 12, 34, 6); fs(c, '#fff', 3);
    rr(c, -16, 22, 34, 30, 12); fs(c, '#fff', 3);
    rr(c, -6, 0, 12, 30, 6); c.fillStyle = '#fff'; c.fill();
    c.strokeStyle = INK; c.lineWidth = 2.5; c.beginPath(); c.moveTo(4, 30); c.lineTo(4, 40); c.moveTo(11, 30); c.lineTo(11, 40); c.stroke();
    rr(c, -14, 50, 30, 10, 4); fs(c, '#ff4f8b', 3);
    c.restore();
  };
  A.fs = fs; A.helmet = helmet;   // for looks.js
  A.L = function (s, v) {
    try { if (window.BackRoomLang) return BackRoomLang.t(s, v); } catch (e) {}
    return v ? String(s).replace(/\{(\w+)\}/g, function (m, k) { return k in v ? v[k] : m; }) : s;
  };

  window.MLArt = A;
})();
