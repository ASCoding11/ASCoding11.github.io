/*
 * Grand Burglary's Locker (folder name slickwater): outfits, hats and masks for the player on foot, paint and liveries
 * for the player's own car, and horns. Everything is drawn or played in code here. ../lockerkit.js does the rest
 * (who may see it, what is owned, buying, the screen); the priced looks are in ../shop/catalog/slickwater.js.
 *
 * CARS HAVE ONE PLACE FOR LOOKS, js/garage.js, and one car that wears any: the player's own. It saves what is worn and
 * puts it on the car; a look from here is number 100 + its own (feed()). On screen the two are apart: what is bought with
 * the game's cash is in Odell's garage, what is bought with emeralds or earned is only in the Locker. The car wears one
 * paint and one horn, whichever was picked last in either place; a livery (only here) goes over any paint. The garage's
 * numbers 1 to 99 and its saves are untouched, and nothing sold here may look or sound like one of its cash items.
 *
 * LOOKS ONLY. Nothing in the game reads any of this:
 *   - an outfit or hat swaps the geometry of the figure's nine meshes (player.js builds them; this file only needs the
 *     joints, SW.player.rig). Same joints, same materials, same number of draw calls. The player's circle, speed and
 *     camera are untouched.
 *   - paint and livery are one material on the body mesh of the player's own car. veh.colour, the vehicle and its handling
 *     are untouched, and heat.js and peds.js never look at a colour: people and patrols recognise the same car. No paint or
 *     livery here is the patrol's white with a dark blue band.
 *   - a horn is a function in veh.hornSeq, where the garage's horns are lists of notes. The 'horn' event is the same.
 *
 * Hooks in the game: index.html loads the files; player.js: P.rig = J; audio.js: a horn may be a function; garage.js: G.apply
 * ends in SW.Locker.dress(veh), and G.drop(); hud.js: keys are left alone while the Locker is open, the garage lists only
 * items up to 99, says when something from the Locker is on instead, and the result card may show one small note.
 *
 * COST. Outfit: geometry for one figure, made when it changes and freed after. Car: one shader for every paint and livery
 * (kitMaterial), one material and at most one canvas texture, freed when taken off. No extra draw calls anywhere. Per
 * frame: one clock value.
 *
 * Earned looks count what the player does in this browser (kit.count): metres driven, by district and kind of car, the
 * longest drive without a crash, and times the Harbor Patrol was shaken off; and the save's finished jobs.
 */
(function () {
  'use strict';
  const SW = window.SW;
  if (!SW || !window.BackRoomLockerKit) return;
  const Lk = SW.Locker = { kit: null };

  // =====================================================================================================
  // a small builder for flat-faced shapes. A colour is '#hex' or ['#hex', 'surface'] (render.js, SW.R.SURF)
  // =====================================================================================================
  const lin = {};
  const colOf = (h) => lin[h] || (lin[h] = SW.lin(h));
  function Geo() { this.p = []; this.c = []; this.s = []; this.m = null; }
  Geo.prototype.tri = function (a, b, c, col) {
    const surf = typeof col === 'string' ? 0 : SW.R.SURF[col[1]] || 0, k = colOf(typeof col === 'string' ? col : col[0]), e = this.m && this.m.elements;
    [a, b, c].forEach((q) => {
      let x = q[0], y = q[1], z = q[2];
      if (e) { const X = x, Y = y, Z = z; x = e[0] * X + e[4] * Y + e[8] * Z + e[12]; y = e[1] * X + e[5] * Y + e[9] * Z + e[13]; z = e[2] * X + e[6] * Y + e[10] * Z + e[14]; }
      this.p.push(x, y, z); this.c.push(k.r, k.g, k.b); this.s.push(surf);
    });
  };
  // everything fn adds is turned (radians, Y then X then Z) and moved
  Geo.prototype.at = function (x, y, z, rx, ry, rz, fn) {
    const was = this.m, m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0, 'YXZ')).setPosition(x, y, z);
    this.m = was ? was.clone().multiply(m) : m; fn(this); this.m = was; return this;
  };
  // two rings of [x, z] points joined up, and closed at both ends unless open
  Geo.prototype.rings = function (a, y0, b, y1, col, open) {
    const n = a.length, P = (r, y) => [r[0], y, r[1]];
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; this.tri(P(a[i], y0), P(b[j], y1), P(a[j], y0), col); this.tri(P(a[i], y0), P(b[i], y1), P(b[j], y1), col); }
    if (!open) for (let i = 1; i < n - 1; i++) { this.tri(P(b[0], y1), P(b[i + 1], y1), P(b[i], y1), col); this.tri(P(a[0], y0), P(a[i], y0), P(a[i + 1], y0), col); }
    return this;
  };
  // player.js's own shape: a box with its upright edges cut by ch; the top may be another size (tw, td) and off centre (ox, oz)
  Geo.prototype.box = function (cx, y0, cz, w, d, y1, ch, col, tw, td, ox, oz) {
    tw = tw === undefined ? w : tw; td = td === undefined ? d : td; ox = ox || 0; oz = oz || 0;
    const ring = (W, D, C, x, z) => [[-W / 2 + C, -D / 2], [W / 2 - C, -D / 2], [W / 2, -D / 2 + C], [W / 2, D / 2 - C], [W / 2 - C, D / 2], [-W / 2 + C, D / 2], [-W / 2, D / 2 - C], [-W / 2, -D / 2 + C]].map((q) => [q[0] + x, q[1] + z]);
    return this.rings(ring(w, d, ch, cx, cz), y0, ring(tw, td, ch * Math.min(tw / w, td / d), cx + ox, cz + oz), y1, col);
  };
  // a round (n-sided) solid from [radius, y] pairs, bottom to top; sz stretches it along z
  Geo.prototype.turn = function (cx, cz, prof, n, col, sz) {
    const ring = (r) => { const o = []; r = Math.max(1e-4, r); for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * Math.PI * 2; o.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r * (sz || 1)]); } return o; };
    for (let k = 0; k < prof.length - 1; k++) this.rings(ring(prof[k][0]), prof[k][1], ring(prof[k + 1][0]), prof[k + 1][1], col, true);
    const a = ring(prof[0][0]), ya = prof[0][1], b = ring(prof[prof.length - 1][0]), yb = prof[prof.length - 1][1];
    for (let i = 1; i < n - 1; i++) { this.tri([a[0][0], ya, a[0][1]], [a[i][0], ya, a[i][1]], [a[i + 1][0], ya, a[i + 1][1]], col); this.tri([b[0][0], yb, b[0][1]], [b[i + 1][0], yb, b[i + 1][1]], [b[i][0], yb, b[i][1]], col); }
    return this;
  };
  // a flat shape on a plane z, seen from +z (dir 1) or -z (dir -1). pts [x, y] round a convex outline
  Geo.prototype.flat = function (pts, z, col, dir) {
    let ar = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; ar += a[0] * b[1] - b[0] * a[1]; }
    const P = (ar > 0) === (dir > 0) ? pts : pts.slice().reverse(), V = (q) => [q[0], q[1], z];
    for (let i = 1; i < P.length - 1; i++) this.tri(V(P[0]), V(P[i]), V(P[i + 1]), col);
    return this;
  };
  // the same, seen from both sides
  Geo.prototype.card = function (pts, col, col2) { return this.flat(pts, 0.004, col, 1).flat(pts, -0.004, col2 || col, -1); };
  Geo.prototype.build = function () {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('surf', new THREE.BufferAttribute(new Uint8Array(this.s), 1)); g.computeVertexNormals(); g.computeBoundingSphere(); return g;
  };

  // =====================================================================================================
  // the figure. The nine parts of player.js's buildFigure, by joint: torso (with the head), and an upper arm (sh),
  // forearm (el), thigh (hp) and shin (kn) on each side. Same sizes; an outfit gives colours and extra pieces.
  // =====================================================================================================
  const PLAIN = { top: '#ff7a59', legs: '#3b4046', skin: '#b9825c', shoe: '#1e2022', sole: '#f1ece0', shirt: '#f1ece0', hair: '#14202a' };
  const PARTS = ['torso', 'shR', 'shL', 'elR', 'elL', 'hpR', 'hpL', 'knR', 'knL'];
  // the jacket body's width, depth and corner at height y (0.04 .. 0.5), so bands sit on it
  const girth = (y) => { const t = SW.sat((y - 0.04) / 0.46); return [0.36 + 0.1 * t, 0.22 + 0.02 * t, 0.06 * Math.min((0.36 + 0.1 * t) / 0.36, (0.22 + 0.02 * t) / 0.22)]; };
  const band = (g, y0, y1, col, out) => { const o = (out === undefined ? 0.006 : out) * 2, a = girth(y0), b = girth(y1); return g.box(0, y0, 0, a[0] + o, a[1] + o, y1, a[2], col, b[0] + o, b[1] + o); };
  // a band round an upper arm, a forearm, a thigh or a shin
  const cuff = (g, w, d, y0, y1, col, out) => { const o = (out || 0.008) * 2; return g.box(0, y0, 0, w + o, d + o, y1, 0.035, col); };

  function person(o, hat) {
    const c = Object.assign({}, PLAIN, o || {}), out = {}, H = hat || {};
    const t = out.torso = new Geo();
    t.box(0, -0.08, 0, 0.34, 0.21, 0.06, 0.05, c.belt || c.legs).box(0, 0.04, 0, 0.36, 0.22, 0.5, 0.06, c.top, 0.46, 0.24).box(0, 0.5, 0.005, 0.44, 0.22, 0.56, 0.08, c.yoke || c.top, 0.34, 0.2);
    t.box(0, 0.5, 0.06, 0.16, 0.1, 0.57, 0.03, c.collar || c.shirt).box(0, 0.55, 0, 0.1, 0.1, 0.62, 0.03, c.skin);
    if (!H.whole) {
      t.box(0, 0.6, 0.005, 0.2, 0.23, 0.84, 0.05, c.skin, 0.21, 0.23);
      if (!H.top) t.box(0, 0.76, -0.01, 0.22, 0.25, 0.85, 0.06, c.hair);
      t.box(0, 0.64, -0.12, 0.2, 0.04, 0.82, 0.02, c.hair);
      if (!H.face) t.box(0.05, 0.72, 0.114, 0.035, 0.02, 0.745, 0.008, c.hair).box(-0.05, 0.72, 0.114, 0.035, 0.02, 0.745, 0.008, c.hair);
      if (!H.nose) t.box(0, 0.68, 0.12, 0.035, 0.03, 0.72, 0.008, c.skin);
    }
    if (c.torso) c.torso(t); if (H.draw) H.draw(t);
    for (let s = -1; s <= 1; s += 2) {
      const k = s < 0 ? 'R' : 'L', a = out['sh' + k] = new Geo(), f = out['el' + k] = new Geo(), h = out['hp' + k] = new Geo(), n = out['kn' + k] = new Geo();
      a.box(0, -0.29, 0, 0.12, 0.13, 0.02, 0.035, c.sleeve || c.top, 0.14, 0.15); if (c.upper) c.upper(a, s);
      f.box(0, -0.22, 0, 0.1, 0.11, 0, 0.03, c.fore || c.top); if (c.cuff !== null) f.box(0, -0.235, 0, 0.11, 0.12, -0.2, 0.03, c.cuff || c.shirt);
      f.box(0, -0.33, 0.005, 0.08, 0.09, -0.235, 0.025, c.glove || c.skin); if (c.lower) c.lower(f, s);
      h.box(0, -0.45, 0, 0.14, 0.16, 0.04, 0.04, c.legs, 0.16, 0.18); if (c.thigh) c.thigh(h, s);
      n.box(0, -0.37, 0, 0.12, 0.13, 0.02, 0.035, c.shin || c.legs, 0.14, 0.15).box(0, -0.45, 0.05, 0.12, 0.27, -0.37, 0.04, c.shoe).box(0, -0.45, 0.05, 0.125, 0.275, -0.435, 0.04, c.sole); if (c.calf) c.calf(n, s);
    }
    return out;
  }
  const lapels = (g, col, bottom) => { for (let s = -1; s <= 1; s += 2) g.at(s * 0.1, 0.5, 0.128, -0.02, 0, s * 0.2, () => g.box(0, bottom - 0.5, 0, 0.05, 0.014, 0.05, 0.004, col, 0.1, 0.014)); };
  const bow = (g, col) => { for (let s = -1; s <= 1; s += 2) g.box(s * 0.038, 0.545, 0.135, 0.056, 0.028, 0.6, 0.006, col); g.box(0, 0.555, 0.142, 0.024, 0.03, 0.59, 0.005, col); };
  // two coat tails behind the hips, hanging a little away from the legs
  const tails = (g, col, lining, len, w) => { for (let s = -1; s <= 1; s += 2) g.at(s * 0.088, 0.06, -0.112, 0.3, 0, s * 0.05, () => { g.box(s * -0.02, -len, 0, w * 0.38, 0.014, 0, 0.004, col, w, 0.02, s * 0.02); g.box(s * -0.02, -len + 0.015, 0.012, w * 0.34, 0.008, -0.01, 0.003, lining, w * 0.9, 0.008, s * 0.02); }); };
  const GOLD = ['#ffac24', 'metal'], GOLD2 = ['#cc7416', 'metal'], STEEL = ['#c4d0d8', 'metal'], BRASS = ['#dc8f38', 'metal'], CYAN = ['#1fdcff', 'lamp'], PINK = ['#ff2fa0', 'lamp'];

  const OUTFIT = {
    // ---- priced
    1: { top: '#f6f1e4', legs: '#234a6b', shoe: '#7a4a2a', fore: PLAIN.skin, cuff: null, collar: '#2f8f95', shin: PLAIN.skin,
      torso(g) { for (let i = 0; i < 4; i++) band(g, 0.09 + i * 0.105, 0.135 + i * 0.105, '#2f8f95'); g.at(0, 0.47, -0.125, -0.12, 0, 0, () => g.box(0, -0.13, 0, 0.3, 0.016, 0.07, 0.01, '#2f8f95')); g.at(0, 0.47, -0.135, -0.12, 0, 0, () => g.box(0, -0.115, 0, 0.26, 0.008, -0.1, 0.003, '#f6f1e4')); },
      upper(g) { cuff(g, 0.125, 0.135, -0.14, -0.09, '#2f8f95', 0.004); cuff(g, 0.12, 0.13, -0.29, -0.245, '#2f8f95', 0.008); }, calf(g) { cuff(g, 0.135, 0.145, -0.08, 0.02, '#2f5f88', 0.008); } },
    2: { top: '#f4c430', legs: '#3b4046', shoe: '#2f8f95', cuff: '#c9991c', collar: '#f4c430', belt: '#f4c430',
      torso(g) { g.at(0, 0.5, -0.13, 0.35, 0, 0, () => g.box(0, -0.12, -0.02, 0.26, 0.09, 0.1, 0.03, '#e0ad1e', 0.32, 0.13)); g.at(0, 0.565, -0.06, -0.3, 0, 0, () => g.box(0, -0.03, 0, 0.26, 0.2, 0.04, 0.05, '#c9991c', 0.3, 0.2));
        g.box(0, 0.02, 0.118, 0.025, 0.012, 0.5, 0.003, '#c9991c'); for (let i = 0; i < 4; i++) g.box(0.035, 0.1 + i * 0.11, 0.126, 0.05, 0.016, 0.125 + i * 0.11, 0.004, '#2a2e33'); band(g, 0.2, 0.235, '#f6f1e4', 0.005); },
      upper(g) { cuff(g, 0.12, 0.13, -0.2, -0.165, '#f6f1e4', 0.006); }, thigh(g, s) { g.box(s * 0.005, -0.36, 0, 0.205, 0.25, 0.03, 0.05, '#f4c430', 0.175, 0.2).box(s * 0.005, -0.33, 0, 0.213, 0.258, -0.295, 0.05, '#f6f1e4'); }, calf(g) { g.box(0, -0.38, 0, 0.15, 0.17, -0.12, 0.04, '#2f8f95').box(0, -0.15, 0, 0.158, 0.178, -0.115, 0.04, '#f6f1e4'); } },
    3: { top: '#2f9fa5', yoke: '#f6f1e4', legs: '#2a2e33', shin: PLAIN.skin, shoe: '#f6f1e4', sole: '#ff7a59', cuff: '#2a2e33', glove: '#2a2e33', collar: '#2a2e33',
      torso(g) { band(g, 0.43, 0.5, '#f6f1e4', 0.003);
        g.box(0, 0.06, -0.2, 0.36, 0.15, 0.44, 0.03, '#ff7a59', 0.38, 0.16).box(0, 0.36, -0.205, 0.395, 0.185, 0.475, 0.03, '#d8563f').box(0, 0.23, -0.283, 0.3, 0.012, 0.275, 0.003, ['#f6f1e4', 'lamp']).box(-0.1, 0.31, -0.3, 0.03, 0.02, 0.38, 0.004, STEEL).box(0.1, 0.31, -0.3, 0.03, 0.02, 0.38, 0.004, STEEL);
        for (let s = -1; s <= 1; s += 2) g.box(s * 0.135, 0.06, 0.12, 0.045, 0.02, 0.52, 0.005, '#d8563f').box(s * 0.135, 0.5, 0, 0.045, 0.27, 0.57, 0.005, '#d8563f'); },
      upper(g) { cuff(g, 0.12, 0.13, -0.16, -0.12, '#f6f1e4', 0.006); }, calf(g) { cuff(g, 0.13, 0.14, -0.03, 0.02, '#2a2e33', 0.006); cuff(g, 0.12, 0.13, -0.37, -0.27, '#f6f1e4', 0.006); } },
    4: { top: '#8a2f7a', legs: '#2a2338', shoe: ['#1c1626', 'metal'], sole: '#1c1626', collar: '#f6f1e4', belt: '#1c1626',
      torso(g) { g.flat([[-0.075, 0.5], [0.075, 0.5], [0.03, 0.14], [-0.03, 0.14]], 0.127, '#f6f1e4', 1); lapels(g, '#1c1626', 0.17); bow(g, '#1c1626'); tails(g, '#8a2f7a', '#1c1626', 0.36, 0.17);
        for (let i = 0; i < 2; i++) g.box(0, 0.07 + i * 0.05, 0.12, 0.022, 0.016, 0.092 + i * 0.05, 0.005, GOLD); g.box(0.15, 0.37, 0.125, 0.055, 0.014, 0.41, 0.004, '#ff7a59'); g.box(0, 0.14, -0.119, 0.13, 0.012, 0.165, 0.004, '#5f1f55'); for (let s = -1; s <= 1; s += 2) g.box(s * 0.05, 0.138, -0.124, 0.026, 0.012, 0.167, 0.004, GOLD); g.box(0, 0.52, -0.09, 0.2, 0.06, 0.585, 0.02, '#1c1626'); },
      upper(g) { g.box(0, -0.02, 0, 0.15, 0.16, 0.035, 0.04, '#a03c8e'); }, lower(g, s) { g.box(s * 0.054, -0.19, -0.02, 0.012, 0.02, -0.17, 0.003, GOLD); }, thigh(g, s) { g.box(s * 0.077, -0.45, 0, 0.012, 0.035, 0.02, 0.003, '#8a2f7a'); }, calf(g, s) { g.box(s * 0.068, -0.37, 0, 0.012, 0.035, 0.02, 0.003, '#8a2f7a'); } },
    5: { top: '#4a35a0', yoke: '#5b43bd', legs: '#2f2566', shoe: '#5b43bd', sole: CYAN, cuff: CYAN, collar: PINK, glove: '#2f2566',
      torso(g) { band(g, 0.045, 0.07, CYAN, 0.006); for (let s = -1; s <= 1; s += 2) g.box(s * 0.14, 0.5, 0, 0.02, 0.235, 0.572, 0.004, PINK);
        g.box(0, 0.07, 0.115, 0.016, 0.02, 0.5, 0.003, PINK);
        for (let i = 0; i < 3; i++) for (let s = -1; s <= 1; s += 2) { const y = 0.36 - i * 0.095, w = 0.15 - i * 0.02; g.flat([[0, y - 0.075], [s * w, y + 0.03], [s * w, y + 0.075], [0, y - 0.03]], -0.128, i === 1 ? PINK : CYAN, -1); } },
      upper(g, s) { g.box(s * 0.066, -0.29, 0, 0.012, 0.022, 0.02, 0.003, CYAN); }, lower(g, s) { g.box(s * 0.052, -0.2, 0, 0.012, 0.022, 0, 0.003, CYAN); }, thigh(g, s) { g.box(s * 0.077, -0.45, 0, 0.012, 0.022, 0.02, 0.003, PINK); }, calf(g, s) { g.box(s * 0.067, -0.37, 0, 0.012, 0.022, 0.02, 0.003, PINK); } },
    6: { top: GOLD, yoke: GOLD, legs: '#f6f1e4', shoe: GOLD2, sole: '#7a1230', collar: '#f6f1e4', belt: '#7a1230', cuff: '#f6f1e4', glove: '#f6f1e4',
      torso(g) { g.flat([[-0.085, 0.5], [0.085, 0.5], [0.035, 0.12], [-0.035, 0.12]], 0.127, '#f6f1e4', 1); lapels(g, '#7a1230', 0.14); bow(g, '#7a1230'); band(g, 0.045, 0.1, '#7a1230', 0.008);
        for (let i = 0; i < 3; i++) g.box(0, 0.16 + i * 0.09, 0.132, 0.02, 0.014, 0.18 + i * 0.09, 0.005, ['#8fe8ff', 'lamp']); tails(g, GOLD, '#7a1230', 0.48, 0.17); g.box(0, 0.51, -0.085, 0.24, 0.07, 0.6, 0.02, '#7a1230');
        // the diamond on the back: a faceted gem on a crimson plate
        g.flat([[-0.125, 0.365], [-0.066, 0.445], [0.066, 0.445], [0.125, 0.365], [0, 0.165]], -0.126, '#7a1230', -1); g.flat([[-0.1, 0.36], [-0.055, 0.42], [0.055, 0.42], [0.1, 0.36], [0, 0.2]], -0.131, ['#8fe8ff', 'lamp'], -1);
        g.flat([[-0.055, 0.42], [0, 0.36], [-0.1, 0.36]], -0.135, ['#d8fbff', 'lamp'], -1); g.flat([[0.055, 0.42], [0.1, 0.36], [0, 0.36]], -0.135, ['#4fb8e0', 'lamp'], -1); g.flat([[-0.035, 0.36], [0.035, 0.36], [0, 0.2]], -0.135, ['#d8fbff', 'lamp'], -1); },
      upper(g, s) { g.box(s * 0.015, 0.0, 0, 0.2, 0.2, 0.045, 0.05, GOLD2, 0.16, 0.17); for (let i = -2; i <= 2; i++) g.box(s * 0.095, -0.06, i * 0.036, 0.018, 0.024, 0.005, 0.004, GOLD); }, lower(g) { cuff(g, 0.1, 0.11, -0.2, -0.15, '#7a1230', 0.012); },
      thigh(g, s) { g.box(s * 0.077, -0.45, 0, 0.014, 0.045, 0.02, 0.003, GOLD); }, calf(g, s) { g.box(s * 0.067, -0.37, 0, 0.014, 0.045, 0.02, 0.003, GOLD); } },
    // ---- earned
    61: { top: '#f6f1e4', legs: '#3f6fb0', shoe: '#7a4a2a', fore: PLAIN.skin, cuff: null, collar: '#f6f1e4', glove: '#e2b23e',
      torso(g) { band(g, 0.03, 0.2, '#3f6fb0', 0.012); g.box(0, 0.18, 0.118, 0.25, 0.022, 0.42, 0.01, '#3f6fb0').box(0, 0.27, 0.132, 0.13, 0.014, 0.37, 0.006, '#325a92').box(0.03, 0.31, 0.14, 0.014, 0.012, 0.43, 0.003, STEEL);
        for (let s = -1; s <= 1; s += 2) { g.at(s * 0.065, 0.34, -0.128, 0, 0, s * -0.36, () => g.box(0, -0.18, 0, 0.05, 0.016, 0.2, 0.005, '#3f6fb0')); g.box(s * 0.12, 0.42, 0.126, 0.05, 0.02, 0.52, 0.005, '#3f6fb0').box(s * 0.13, 0.5, 0, 0.05, 0.25, 0.568, 0.005, '#3f6fb0').box(s * 0.12, 0.4, 0.138, 0.035, 0.012, 0.435, 0.005, BRASS); }
        band(g, 0.0, 0.06, '#7a4a2a', 0.022); g.box(-0.13, -0.07, -0.135, 0.1, 0.05, 0.07, 0.01, '#5f3820').box(-0.15, 0.02, -0.145, 0.025, 0.02, 0.17, 0.004, STEEL).box(-0.15, 0.15, -0.145, 0.06, 0.024, 0.2, 0.01, STEEL).box(-0.1, 0.03, -0.145, 0.028, 0.028, 0.14, 0.008, '#d8563f').box(0.14, -0.06, -0.13, 0.08, 0.04, 0.06, 0.01, '#5f3820').box(0, 0.01, 0.14, 0.06, 0.014, 0.055, 0.004, BRASS); },
      upper(g) { cuff(g, 0.12, 0.13, -0.29, -0.23, '#ff7a59', 0.012); }, thigh(g, s) { g.box(0, -0.4, 0.083, 0.1, 0.014, -0.28, 0.006, '#325a92').box(s * 0.02, -0.16, -0.09, 0.1, 0.014, -0.04, 0.006, '#325a92'); }, calf(g) { cuff(g, 0.12, 0.13, -0.37, -0.31, '#8fb0dc', 0.01); } },
    62: { top: '#fbf8f1', legs: '#6f7f8c', shoe: '#2a2e33', belt: '#fbf8f1', cuff: '#2f8f95', collar: '#fbf8f1',
      torso(g) { for (let i = 0; i < 3; i++) for (let s = -1; s <= 1; s += 2) g.box(s * 0.055, 0.2 + i * 0.1, 0.125, 0.028, 0.016, 0.228 + i * 0.1, 0.007, '#2f8f95'); band(g, -0.03, 0.08, '#2f8f95', 0.012);
        g.box(0, 0.53, 0.01, 0.2, 0.2, 0.585, 0.05, '#ff7a59').box(0.02, 0.45, 0.13, 0.05, 0.02, 0.55, 0.008, '#ff7a59', 0.03, 0.02);
        for (let s = -1; s <= 1; s += 2) { g.at(s * 0.05, 0.035, -0.14, 0, 0, s * 0.5, () => g.box(0, -0.035, 0, 0.1, 0.025, 0.035, 0.01, '#2f8f95')); g.at(s * 0.03, 0.02, -0.142, 0.1, 0, s * 0.16, () => g.box(0, -0.2, 0, 0.045, 0.012, 0, 0.004, '#2f8f95')); }
        // the diner's fish on the back
        g.flat([[-0.12, 0.33], [-0.05, 0.38], [0.04, 0.37], [0.075, 0.33], [0.04, 0.29], [-0.05, 0.28]], -0.127, '#2f8f95', -1); g.flat([[0.06, 0.33], [0.13, 0.385], [0.13, 0.275]], -0.127, '#2f8f95', -1); g.box(-0.075, 0.332, -0.13, 0.014, 0.006, 0.346, 0.002, '#fbf8f1'); },
      upper(g) { cuff(g, 0.125, 0.135, -0.29, -0.26, '#2f8f95', 0.004); }, thigh(g, s) { g.box(0, -0.42, 0.1, 0.17, 0.016, 0.05, 0.005, '#2f8f95'); g.box(s * -0.005, -0.3, 0.11, 0.1, 0.01, -0.16, 0.004, '#287a80'); for (let i = 0; i < 4; i++) cuff(g, 0.145, 0.165, -0.42 + i * 0.12, -0.38 + i * 0.12, '#e6eaec', 0.006); }, calf(g) { for (let i = 0; i < 3; i++) cuff(g, 0.125, 0.135, -0.34 + i * 0.12, -0.3 + i * 0.12, '#e6eaec', 0.006); } }
  };

  // ---- hats and masks. The head is 0.2 wide, from y 0.6 to 0.85, its face at z 0.12.
  // whole: covers the head; top / face / nose: which of the plain head's own pieces it takes the place of
  const HAT = {
    1: { nose: true, draw(g) {
      const C = '#2f8f95', D = '#f6f1e4'; g.box(0, 0.6, 0.005, 0.226, 0.262, 0.715, 0.055, C, 0.232, 0.262); g.at(0, 0.61, 0.133, 0.08, 0, 0, () => g.card([[-0.095, 0.01], [0.095, 0.01], [0, -0.13]], C));
      [[-0.06, 0.68], [0.06, 0.68], [0, 0.65], [-0.03, 0.61], [0.045, 0.615]].forEach((q) => g.box(q[0], q[1] - 0.009, 0.139, 0.018, 0.006, q[1] + 0.009, 0.002, D)); for (let s = -1; s <= 1; s += 2) for (let i = 0; i < 3; i++) g.box(s * 0.116, 0.63 + (i % 2) * 0.045, -0.06 + i * 0.06, 0.006, 0.018, 0.648 + (i % 2) * 0.045, 0.002, D);
      g.box(0, 0.645, -0.15, 0.06, 0.05, 0.7, 0.015, '#287a80'); for (let s = -1; s <= 1; s += 2) g.at(s * 0.02, 0.665, -0.16, 0.35, 0, s * 0.42, () => g.box(0, -0.17, 0, 0.07, 0.012, 0, 0.003, C, 0.035, 0.012)); } },
    2: { whole: true, draw(g) {
      const C = '#c9a06a', K = '#3a2818'; g.box(0, 0.575, 0.005, 0.285, 0.29, 0.9, 0.025, C, 0.27, 0.27); for (let i = 0; i < 5; i++) for (let s = -1; s <= 1; s += 2) g.at(-0.104 + i * 0.052, 0.9, 0.005 + s * 0.128, 0, 0, 0, () => g.card([[-0.026, -0.005], [0.026, -0.005], [0, 0.035]], C, '#a8824f'));
      for (let s = -1; s <= 1; s += 2) g.box(s * 0.06, 0.72, 0.147, 0.055, 0.012, 0.775, 0.004, K); g.box(0, 0.638, 0.151, 0.1, 0.006, 0.656, 0.002, K); for (let s = -1; s <= 1; s += 2) g.at(s * 0.058, 0.652, 0.151, 0, 0, s * 0.8, () => g.box(0, -0.009, 0, 0.04, 0.006, 0.009, 0.002, K));
      g.box(0, 0.6, -0.139, 0.2, 0.01, 0.64, 0.003, '#b48c58'); for (let s = -1; s <= 1; s += 2) g.at(0, 0.765, -0.142, 0, 0, s * 0.785, () => g.box(0, -0.065, 0, 0.026, 0.008, 0.065, 0.002, '#d8563f')); } },
    3: { top: true, draw(g) {
      const C = '#8c8460', D = '#5c573e'; g.box(0, 0.755, -0.01, 0.228, 0.258, 0.8, 0.06, D); g.at(0, 0.8, 0.0, 0.1, 0, 0, () => { g.box(0, -0.012, 0.005, 0.27, 0.3, 0.03, 0.08, C, 0.3, 0.33); g.box(0, 0.03, 0.005, 0.3, 0.33, 0.075, 0.09, C, 0.2, 0.22); g.box(0, 0.073, -0.005, 0.03, 0.03, 0.088, 0.008, D); for (let i = -1; i <= 1; i++) g.box(i * 0.07, 0.0, 0.005, 0.014, 0.334, 0.034, 0.003, D, 0.014, 0.34); band2(g, D); });
      g.at(0, 0.775, 0.12, 0.28, 0, 0, () => g.box(0, -0.012, 0.045, 0.2, 0.12, 0.006, 0.05, D)); } },
    4: { whole: true, draw(g) {
      const C = '#ee7a2e', W = '#fbf3e4', K = '#2a1a14'; g.box(0, 0.6, -0.01, 0.2, 0.21, 0.7, 0.06, W, 0.29, 0.27).box(0, 0.7, -0.01, 0.29, 0.27, 0.86, 0.07, C, 0.25, 0.24).box(0, 0.86, -0.01, 0.25, 0.24, 0.885, 0.06, C, 0.14, 0.14);
      g.at(0, 0.7, 0.12, Math.PI / 2, 0, 0, () => { g.box(0, 0, -0.012, 0.15, 0.1, 0.13, 0.03, C, 0.055, 0.045); g.box(0, 0, 0.02, 0.13, 0.05, 0.122, 0.02, W, 0.045, 0.03); g.box(0, 0.125, -0.008, 0.045, 0.04, 0.155, 0.012, K); });
      for (let s = -1; s <= 1; s += 2) { g.at(s * 0.09, 0.86, -0.02, 0, 0, s * -0.2, () => { g.box(0, 0, 0, 0.1, 0.05, 0.1, 0.012, C, 0.05, 0.035); g.box(0, 0.1, 0, 0.05, 0.035, 0.145, 0.008, K, 0.008, 0.01); g.flat([[-0.03, 0.01], [0.03, 0.01], [0, 0.09]], 0.027, W, 1); }); g.at(s * 0.075, 0.765, 0.125, 0, s * 0.25, s * 0.35, () => g.box(0, -0.014, 0, 0.055, 0.014, 0.014, 0.004, K)); g.at(s * 0.14, 0.69, 0.05, 0, 0, s * -0.5, () => g.box(0, -0.04, 0, 0.03, 0.12, 0.05, 0.01, W, 0.01, 0.06)); }
      g.box(0, 0.62, -0.15, 0.09, 0.02, 0.82, 0.008, W, 0.03, 0.02); } },
    5: { face: true, draw(g) {
      const V = '#8a3fc0', F = ['#2fc0b0', '#8a3fc0', '#ffc93c', '#ff7a59', '#2fc0b0'];
      for (let s = -1; s <= 1; s += 2) g.at(s * 0.058, 0.735, 0.128, 0, s * 0.28, s * 0.16, () => { g.box(0, -0.042, 0, 0.13, 0.016, 0.045, 0.006, GOLD); g.box(0, -0.034, 0.006, 0.114, 0.016, 0.037, 0.006, V); g.box(0, -0.012, 0.012, 0.055, 0.014, 0.014, 0.005, '#f6f1e4'); g.box(0, -0.011, 0.016, 0.02, 0.014, 0.012, 0.005, '#14202a'); });
      g.box(0, 0.715, -0.018, 0.234, 0.28, 0.75, 0.05, GOLD);
      // a fan of plumes over the head, standing across it so it shows from in front and behind
      F.forEach((c, i) => { const a = (i - 2) * 0.36; g.at(0, 0.8, -0.05 - Math.abs(i - 2) * 0.012, -0.18, 0, -a, () => { const L = 0.36 - Math.abs(i - 2) * 0.035; g.card([[-0.012, 0], [0.012, 0], [0.045, L * 0.55], [0.036, L * 0.86], [0, L], [-0.036, L * 0.86], [-0.045, L * 0.55]], c); g.box(0, 0, 0, 0.008, 0.016, L * 0.86, 0.002, GOLD); g.box(0, L * 0.68, 0, 0.034, 0.016, L * 0.8, 0.006, i % 2 ? '#ffc93c' : '#f6f1e4'); }); });
      g.box(0, 0.8, 0.095, 0.045, 0.03, 0.85, 0.01, ['#ff4f7a', 'lamp']); } },
    6: { whole: true, draw(g) {
      const n = 10, GL = ['#7fe6ee', 'lamp']; g.turn(0, 0, [[0.245, 0.5], [0.25, 0.53], [0.2, 0.575], [0.155, 0.6], [0.19, 0.64], [0.21, 0.72], [0.195, 0.81], [0.14, 0.885], [0.06, 0.915]], n, BRASS); g.turn(0, 0, [[0.262, 0.505], [0.262, 0.53]], n, GOLD2); g.turn(0, 0, [[0.172, 0.59], [0.172, 0.614]], n, GOLD2); g.turn(0, 0, [[0.04, 0.9], [0.05, 0.93], [0.02, 0.96]], 8, GOLD2);
      const port = (ry, r, y) => g.at(Math.sin(ry) * 0.185, y, Math.cos(ry) * 0.185, 0, ry, 0, () => g.at(0, 0, 0, Math.PI / 2, 0, 0, () => { g.turn(0, 0, [[r, 0], [r, 0.035], [r * 0.8, 0.045]], 10, GOLD2); g.turn(0, 0, [[r * 0.76, 0.03], [r * 0.76, 0.048]], 10, GL); for (let k = -1; k <= 1; k++) g.box(k * r * 0.42, 0.04, 0, 0.009, r * 1.5, 0.056, 0.002, BRASS); }));
      port(0, 0.088, 0.725); port(Math.PI / 2, 0.06, 0.73); port(-Math.PI / 2, 0.06, 0.73);
      for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + 0.39; g.box(Math.sin(a) * 0.236, 0.53, Math.cos(a) * 0.236, 0.03, 0.03, 0.558, 0.008, STEEL); }
      g.box(0, 0.65, -0.21, 0.07, 0.07, 0.75, 0.015, GOLD2); g.at(0, 0.7, -0.245, 0.45, 0, 0, () => g.turn(0, 0, [[0.026, -0.24], [0.026, 0.02]], 8, '#d8563f')); } },
    7: { top: true, face: true, nose: true, draw(g) {
      const N = '#3a2a66', n = 12; g.turn(0, -0.005, [[0.2, 0.805], [0.215, 0.815], [0.2, 0.832]], n, GOLD); g.turn(0, -0.005, [[0.126, 0.83], [0.128, 0.9]], n, GOLD); g.turn(0, -0.005, [[0.124, 0.9], [0.14, 1.12]], n, N); g.turn(0, -0.005, [[0.147, 1.115], [0.147, 1.135], [0.13, 1.142]], n, GOLD);
      const gem = (z, d) => g.flat([[-0.035, 0.9], [0, 0.945], [0.035, 0.9], [0, 0.85]], z, ['#ff1f4a', 'lamp'], d).flat([[-0.05, 0.9], [0, 0.965], [0.05, 0.9], [0, 0.832]], z - d * 0.004, GOLD, d); gem(0.142, 1); gem(-0.152, -1);
      for (let s = -1; s <= 1; s += 2) for (let i = 0; i < 2; i++) g.at(s * (0.14 + i * 0.012), 0.92 + i * 0.03, -0.02 - i * 0.03, -0.25 - i * 0.3, 0, s * -0.42, () => g.card([[-0.018, 0], [0.018, 0], [0.034, 0.14], [0, 0.22], [-0.034, 0.14]], GOLD, GOLD));
      g.box(0, 0.605, 0.122, 0.2, 0.035, 0.81, 0.012, GOLD, 0.215, 0.03).box(0, 0.675, 0.147, 0.035, 0.035, 0.76, 0.01, GOLD, 0.03, 0.012); for (let s = -1; s <= 1; s += 2) { g.at(s * 0.055, 0.745, 0.139, 0, 0, s * 0.2, () => g.box(0, -0.017, 0, 0.06, 0.014, 0.017, 0.005, '#2a1a10')); g.at(s * 0.055, 0.745, 0.147, 0, 0, s * 0.2, () => g.box(0, -0.009, 0, 0.034, 0.01, 0.009, 0.003, ['#fff2b0', 'lamp'])); } g.box(0, 0.635, 0.142, 0.07, 0.01, 0.645, 0.003, '#7a4a08'); } },
    // ---- earned
    61: { whole: true, draw(g) {
      const W = '#fbf8f1', n = 10; g.turn(0, -0.01, [[0.13, 0.585], [0.155, 0.62], [0.168, 0.72], [0.158, 0.8], [0.12, 0.87], [0.05, 0.9]], n, W, 1.12); g.box(0, 0.685, 0.1, 0.27, 0.19, 0.79, 0.06, '#2c5f78', 0.25, 0.17).box(0, 0.79, 0.09, 0.262, 0.2, 0.812, 0.06, '#ff7a59', 0.24, 0.18).box(0, 0.6, 0.115, 0.17, 0.13, 0.665, 0.05, '#ff7a59', 0.2, 0.13).box(0, 0.75, 0.192, 0.14, 0.008, 0.765, 0.003, '#8fd0d6');
      for (let s = -1; s <= 1; s += 2) { ribs(g, s * 0.05); g.box(s * 0.166, 0.69, 0, 0.02, 0.07, 0.76, 0.01, '#2a2e33'); } g.box(0, 0.84, -0.14, 0.2, 0.1, 0.865, 0.02, '#ff7a59', 0.22, 0.07, 0, -0.04); g.box(0, 0.67, -0.194, 0.1, 0.02, 0.77, 0.006, '#ffc93c').box(0, 0.69, -0.206, 0.024, 0.01, 0.752, 0.003, '#14202a'); } },
    62: { draw(g) {
      const W = '#fbf8f1', G = '#9fb0bc', Y = '#ffb52e'; g.turn(0, -0.01, [[0.125, 0.835], [0.145, 0.86], [0.12, 0.885]], 9, '#b08a4f'); g.turn(0, -0.01, [[0.13, 0.862], [0.118, 0.9], [0.09, 0.9]], 9, '#d8b878'); [[0.13, 0.4], [-0.12, 2.1], [0.02, 3.6]].forEach((q) => g.at(q[0], 0.87, -0.05 + q[1] * 0.02, 0.4, q[1], 0.9, () => g.box(0, -0.05, 0, 0.012, 0.012, 0.07, 0.003, '#8a6a38')));
      g.at(0, 0.89, -0.02, 0, 0, 0, () => { g.at(0, 0.06, 0, Math.PI / 2 - 0.25, 0, 0, () => g.box(0, -0.13, 0, 0.07, 0.06, 0.02, 0.02, W, 0.14, 0.13).box(0, 0.02, 0, 0.14, 0.13, 0.12, 0.045, W, 0.075, 0.07));
        for (let s = -1; s <= 1; s += 2) { g.at(s * 0.075, 0.075, -0.02, Math.PI / 2 - 0.2, 0, s * 0.1, () => { g.box(0, -0.18, 0, 0.02, 0.03, 0.09, 0.006, G, 0.026, 0.11); g.box(0, -0.21, 0, 0.012, 0.014, -0.15, 0.003, '#2a2e33', 0.021, 0.035); }); }
        g.box(0, 0.09, 0.1, 0.08, 0.08, 0.2, 0.025, W, 0.085, 0.09).box(0, 0.2, 0.1, 0.085, 0.09, 0.225, 0.025, W, 0.05, 0.05); g.at(0, 0.165, 0.14, Math.PI / 2 + 0.08, 0, 0, () => g.box(0, 0, 0, 0.032, 0.032, 0.075, 0.008, Y, 0.014, 0.016)); for (let s = -1; s <= 1; s += 2) g.box(s * 0.043, 0.17, 0.118, 0.006, 0.016, 0.187, 0.002, '#14202a'); }); } }
  };
  // the helmet's two stripes, over the top and down the back, just off its surface
  function ribs(g, x) {
    const P = [[-0.196, 0.62], [-0.212, 0.72], [-0.2, 0.8], [-0.15, 0.874], [-0.05, 0.908], [0.05, 0.904], [0.13, 0.866]];
    for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1], q = [[x - 0.018, a], [x + 0.018, a], [x + 0.018, b], [x - 0.018, b]].map((k) => [k[0], k[1][1], k[1][0]]); g.tri(q[0], q[2], q[1], '#ff7a59'); g.tri(q[0], q[3], q[2], '#ff7a59'); }
  }
  // the flat cap's check, across it
  function band2(g, col) { for (let i = -1; i <= 1; i++) g.box(0, 0.0, 0.005 + i * 0.08, 0.304, 0.014, 0.034, 0.003, col, 0.31, 0.014); }

  // geometry for the parts a look changes: only what differs from the plain figure
  function figureParts(outfit, hat) {
    const o = OUTFIT[outfit], h = HAT[hat]; if (!o && !h) return null;
    const p = person(o, h), out = {}; (o ? PARTS : ['torso']).forEach((k) => { out[k] = p[k].build(); }); return out;
  }
  // the figure's own meshes, by joint name (each joint's first mesh, from player.js's buildFigure)
  function meshesOf(rig) { const m = {}; PARTS.forEach((k) => { const c = rig[k] && rig[k].children.filter((x) => x.isMesh)[0]; if (c) m[k] = c; }); return PARTS.every((k) => m[k]) ? m : null; }
  function dresser(meshes) {
    const own = {}; let mine = null, key = '0:0'; PARTS.forEach((k) => { own[k] = meshes[k].geometry; });
    return { set(outfit, hat) {
      const k2 = (OUTFIT[outfit] ? outfit : 0) + ':' + (HAT[hat] ? hat : 0); if (k2 === key) return; key = k2;
      const next = figureParts(outfit, hat); PARTS.forEach((k) => { meshes[k].geometry = next && next[k] || own[k]; });
      if (mine) for (const k in mine) mine[k].dispose(); mine = next;
    } };
  }

  // =====================================================================================================
  // cars: one material for paint and livery together. Everything is placed from the car's own coordinates, so the
  // shared body geometry is not touched and needs no texture coordinates.
  // =====================================================================================================
  /* a base colour, b the colour it shifts to at a glancing angle (shift 0..1, wave: how much that varies along the
     body), c the colour at the sills (fade), flake glitter, metal, rough, fx: [stars, gleam, foam line] */
  const PAINT = {
    1: { a: '#f27fb2', metal: 0.15, rough: 0.3 },
    2: { a: '#a80f30', b: '#ff9aa8', shift: 0.75, wave: 0.12, metal: 0.45, rough: 0.42 },
    3: { a: '#a088e4', b: '#ffe6fb', shift: 0.4, wave: 0.1, flake: 0.9, metal: 0.7, rough: 0.3 },
    4: { a: '#10c08a', b: '#8a35f0', c: '#2b6cff', shift: 1, wave: 0.42, fade: 0.55, flake: 0.35, metal: 0.55, rough: 0.2 },
    5: { a: '#ff9a12', b: '#ffd070', c: '#ff3318', shift: 0.3, wave: 0.1, fade: 0.95, flake: 0.6, metal: 0.5, rough: 0.16, fx: [0, 1, 0] },
    61: { a: '#e8be68', c: '#12889c', b: '#ffeab8', shift: 0.25, metal: 0.25, rough: 0.3, fx: [0, 0, 1] },
    62: { a: '#3b2a96', b: '#9a4fe0', shift: 0.6, wave: 0.15, metal: 0.55, rough: 0.25, fx: [1, 0, 0] }
  };

  // ---- liveries are painted in metres on one canvas: the side (z along the car, y up) above, the top (z, x) below.
  // The nose and tail faces fold down from the top, so what is on the boot lid runs on down the back.
  const SPAN = 5.4, SIDEH = 2.4, HALFW = 1.05, GAP = 0.1;
  const poly = (g, pts, col) => { g.fillStyle = col; g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.fill(); };
  const rect = (g, x0, y0, x1, y1, col) => { g.fillStyle = col; g.fillRect(Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0), Math.abs(y1 - y0)); };
  const all = (g, col) => rect(g, -SPAN, -SPAN, SPAN, SPAN, col);
  // the crown, its foot at (z, 0) and its points toward the nose
  function crown(g, z, s, col, gem) {
    poly(g, [[z, -s * 0.5], [z, s * 0.5], [z + s * 0.78, s * 0.62], [z + s * 0.38, s * 0.29], [z + s, 0], [z + s * 0.38, -s * 0.29], [z + s * 0.78, -s * 0.62]], col);
    [[0.86, 0.62], [1.08, 0], [0.86, -0.62]].forEach((q) => { g.fillStyle = col; g.beginPath(); g.arc(z + s * q[0], s * q[1], s * 0.1, 0, 7); g.fill(); }); rect(g, z - s * 0.2, -s * 0.5, z - s * 0.07, s * 0.5, col);
    [-0.3, 0, 0.3].forEach((y) => { g.fillStyle = gem; g.beginPath(); g.arc(z + s * 0.17, s * y, s * 0.075, 0, 7); g.fill(); });
  }
  const wavy = (g, z0, z1, y, amp, len, ph, down, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(z0, down); for (let z = z0; z <= z1 + 0.001; z += 0.04) { const t = ((z / len + ph) % 1 + 1) % 1; g.lineTo(z, y + amp * (t < 0.62 ? Math.pow(t / 0.62, 1.8) : 1 - (t - 0.62) / 0.38)); } g.lineTo(z1, down); g.closePath(); g.fill(); };
  const FLAGS = [
    (g, x, y, s) => { rect(g, x, y, x + s, y + s, '#f6f1e4'); rect(g, x + s * 0.36, y, x + s * 0.64, y + s, '#2f6fd0'); rect(g, x, y + s * 0.36, x + s, y + s * 0.64, '#2f6fd0'); },
    (g, x, y, s) => { rect(g, x, y, x + s, y + s, '#ffc93c'); poly(g, [[x, y], [x + s, y + s], [x, y + s]], '#e2402f'); },
    (g, x, y, s) => { rect(g, x, y, x + s, y + s, '#1f93a0'); rect(g, x + s * 0.27, y + s * 0.27, x + s * 0.73, y + s * 0.73, '#f6f1e4'); },
    (g, x, y, s) => { rect(g, x, y, x + s, y + s, '#f6f1e4'); rect(g, x, y, x + s / 2, y + s / 2, '#e2402f'); rect(g, x + s / 2, y + s / 2, x + s, y + s, '#e2402f'); },
    (g, x, y, s) => { for (let i = 0; i < 4; i++) rect(g, x + s * i / 4, y, x + s * (i + 1) / 4, y + s, i % 2 ? '#ffc93c' : '#2a4fa8'); }
  ];
  const flag = (g, i, x, y, s) => { rect(g, x - 0.025, y - 0.025, x + s + 0.025, y + s + 0.025, '#14202a'); FLAGS[i % 5](g, x, y, s); };
  const checks = (g, d, y0, rows, s) => { for (let i = 0; i < 26; i++) for (let j = 0; j < rows; j++) { const z = -d.hl + i * s; if (z > 1.1 || (z > -0.25 && (i * 7 + j * 5) % 9 < (z + 0.25) * 6)) continue; rect(g, z, y0 + j * s, z + s + 0.002, y0 + (j + 1) * s + 0.002, (i + j) % 2 ? '#1a1d22' : '#f6f1e4'); } };
  /* side(g, d) and top(g, d): d = { L length, W width, H height, hl half the length, sill, belt (top of the flat side), pale (the car's own paint is) }.
     glow: how much the bright parts shine; metal: how metallic the bright parts are; drift: a pulse runs along the car */
  const LIVERY = {
    1: { side(g, d) { rect(g, -3, d.sill + 0.13, 3, d.sill + 0.2, '#14202a'); rect(g, -3, d.sill + 0.145, 3, d.sill + 0.185, d.pale ? '#e2502c' : '#f6f1e4'); },
      top(g, d) { for (let s = -1; s <= 1; s += 2) { rect(g, -3, s * 0.07, 3, s * 0.4, '#14202a'); rect(g, -3, s * 0.1, 3, s * 0.37, d.pale ? '#e2502c' : '#f6f1e4'); } } },
    2: { side(g, d) { const h = d.belt - d.sill; wavy(g, -3, 3, d.sill + h * 0.5, 0.2, 0.86, 0.2, 0, '#f6f1e4'); wavy(g, -3, 3, d.sill + h * 0.42, 0.2, 0.86, 0.2, 0, '#5fc6c4'); wavy(g, -3, 3, d.sill + h * 0.2, 0.18, 0.7, 0.55, 0, '#f6f1e4'); wavy(g, -3, 3, d.sill + h * 0.13, 0.18, 0.7, 0.55, 0, '#1f7f8c'); },
      top(g, d) { for (let e = -1; e <= 1; e += 2) [[1.12, '#f6f1e4', 0], [1.05, '#5fc6c4', 0], [0.7, '#f6f1e4', 0.5], [0.63, '#1f7f8c', 0.5]].forEach((q) => { g.fillStyle = q[1]; g.beginPath(); g.moveTo(e * 3, -2); for (let x = -1.4; x <= 1.4; x += 0.03) g.lineTo(e * (d.hl - q[0] - 0.17 * Math.abs(Math.sin((x / 0.5 + q[2]) * Math.PI))), x); g.lineTo(e * 3, 2); g.closePath(); g.fill(); }); } },
    3: { side(g, d) { all(g, '#f28a24'); const h = d.belt - d.sill; g.fillStyle = '#ffe6b8'; g.beginPath(); g.moveTo(-3, 0); for (let z = -3; z <= 3; z += 0.1) g.lineTo(z, d.sill + h * (0.2 + 0.07 * Math.sin(z * 4))); g.lineTo(3, 0); g.fill();
        for (let i = 0; i < 16; i++) { const z = -2.8 + i * 0.37, up = i % 2, l = h * (0.62 + 0.2 * Math.sin(i * 2.3)), y0 = up ? d.belt + 0.06 : d.sill - 0.02, k = up ? -1 : 1; g.fillStyle = '#1e1712'; g.beginPath(); g.moveTo(z - 0.075, y0); g.quadraticCurveTo(z + 0.02, y0 + k * l * 0.5, z + 0.2, y0 + k * l); g.quadraticCurveTo(z + 0.13, y0 + k * l * 0.42, z + 0.085, y0); g.closePath(); g.fill(); }
        if (d.H > 2) for (let i = 0; i < 16; i++) { const z = -2.8 + i * 0.37; g.fillStyle = '#1e1712'; g.beginPath(); g.moveTo(z, d.H); g.quadraticCurveTo(z + 0.04, d.H - 0.5, z + 0.24, d.H - 0.8 - 0.2 * (i % 2)); g.quadraticCurveTo(z + 0.2, d.H - 0.4, z + 0.16, d.H); g.fill(); } },
      top(g) { all(g, '#f28a24'); for (let s = -1; s <= 1; s += 2) for (let i = 0; i < 18; i++) { const z = -3 + i * 0.35, l = 0.62 + 0.22 * Math.sin(i * 1.9); g.fillStyle = '#1e1712'; g.beginPath(); g.moveTo(z - 0.08, s * 1.05); g.quadraticCurveTo(z, s * (1.05 - l * 0.6), z + 0.17, s * (1.05 - l * 1.25)); g.quadraticCurveTo(z + 0.12, s * (1.05 - l * 0.5), z + 0.08, s * 1.05); g.closePath(); g.fill(); } } },
    4: { glow: 1, drift: 1,
      side(g, d) { all(g, '#231a5c'); const h = d.belt - d.sill; for (let z = -4; z < 4; z += 0.3) { g.strokeStyle = '#45f0ff'; g.lineWidth = 0.022; g.beginPath(); g.moveTo(z, d.sill - 0.1); g.lineTo(z + 0.35, d.sill + h * 0.62); g.stroke(); } for (let i = 0; i < 4; i++) { const y = d.sill + h * 0.62 * (1 - Math.pow(1 - i / 3, 1.6)); rect(g, -3, y - 0.011, 3, y + 0.011, '#45f0ff'); } rect(g, -3, d.sill + h * 0.66, 3, d.sill + h * 0.76, '#ff4fb8'); if (d.H > 2) { rect(g, -3, 1.3, 3, 1.34, '#45f0ff'); rect(g, -3, 1.45, 3, 1.53, '#ff4fb8'); } },
      top(g, d) { all(g, '#231a5c'); for (let x = -1.2; x <= 1.21; x += 0.24) rect(g, -3, x - 0.012, 3, x + 0.012, '#45f0ff'); for (let z = -3; z <= 3; z += 0.24) rect(g, z - 0.012, -2, z + 0.012, 2, '#45f0ff');
        // a striped sun on the bonnet, one on the roof and one going down over the tail
        [[d.hl - 0.78, 0.5], [-d.hl + 0.12, 0.62], [-0.35, 0.36]].forEach((q) => { g.save(); g.beginPath(); g.arc(q[0], 0, q[1] + 0.07, 0, 7); g.fillStyle = '#231a5c'; g.fill(); g.beginPath(); g.arc(q[0], 0, q[1], 0, 7); g.clip(); rect(g, q[0] - 1, -1, q[0] + 1, 1, '#ff4fb8'); rect(g, q[0] + q[1] * 0.35, -1, q[0] + 1, 1, '#ffb347'); for (let i = 0; i < 5; i++) rect(g, q[0] - q[1] + i * q[1] * 0.27, -1, q[0] - q[1] + i * q[1] * 0.27 + q[1] * (0.17 - i * 0.025), 1, '#231a5c'); g.restore(); }); } },
    5: { metal: 1, glow: 0.28, drift: 1,
      side(g, d) { all(g, '#7a1230'); const h = d.belt - d.sill, G = '#ffc93c', y = d.sill + h * 0.55; rect(g, -3, 0, 3, d.sill + h * 0.2, G); rect(g, -3, d.sill + h * 0.25, 3, d.sill + h * 0.29, G); rect(g, -3, d.belt - 0.075, 3, d.belt - 0.035, G);
        // a laurel branch along the doors
        g.strokeStyle = G; g.lineWidth = 0.022; g.beginPath(); g.moveTo(-1.5, y); g.lineTo(1.5, y); g.stroke(); for (let i = 0; i < 14; i++) for (let s = -1; s <= 1; s += 2) { g.save(); g.translate(-1.45 + i * 0.2, y); g.rotate(s * 0.62); g.fillStyle = G; g.beginPath(); g.ellipse(0.085, 0, 0.088, 0.032, 0, 0, 7); g.fill(); g.restore(); }
        if (d.H > 2) { g.save(); g.translate(-0.6, 1.4); g.rotate(Math.PI / 2); crown(g, 0, 0.55, G, '#ff3f6a'); g.restore(); for (let z = -2.6; z < 2.6; z += 0.4) poly(g, [[z, 2.12], [z + 0.1, 2.2], [z + 0.2, 2.12], [z + 0.1, 2.04]], G); } },
      top(g, d) { all(g, '#7a1230'); const G = '#ffc93c'; for (let z = -3; z < 3; z += 0.36) for (let x = -1.26; x < 1.3; x += 0.36) poly(g, [[z, x], [z + 0.05, x + 0.05], [z + 0.1, x], [z + 0.05, x - 0.05]], '#a02848'); for (let s = -1; s <= 1; s += 2) { rect(g, -3, s * 0.72, 3, s * 0.78, G); rect(g, -3, s * 0.64, 3, s * 0.665, G); }
        [[d.hl - 1.02, 0.62], [-0.75, 0.52], [-d.hl + 0.14, 0.42]].forEach((q) => { g.fillStyle = '#7a1230'; g.fillRect(q[0] - q[1] * 0.25, -q[1] * 0.75, q[1] * 1.5, q[1] * 1.5); crown(g, q[0], q[1], G, '#ff3f6a'); }); } },
    61: { side(g, d) { checks(g, d, d.sill - 0.03, 12, (d.belt - d.sill + 0.06) / 4); }, top(g, d) { checks(g, d, -1.05, 10, 0.21); rect(g, -3, -2, -d.hl + 0.1, 2, '#ff7a59'); } },
    62: { side(g, d) { const h = d.belt - d.sill, s = h * 0.62, y = d.sill + h * 0.2, n = Math.floor((d.L - 0.5) / (s + 0.09)); for (let i = 0; i < n; i++) flag(g, i, -n * (s + 0.09) / 2 + i * (s + 0.09), y, s); if (d.H > 2) for (let i = 0; i < 5; i++) flag(g, i + 2, -2.1 + i * 0.66, 1.42, 0.55); },
      top(g, d) { const s = 0.34; [-d.hl + 0.1, -0.52, d.hl - 0.62].forEach((z, k) => { for (let i = -2; i <= 2; i++) flag(g, i + 2 + k * 2, z, i * 0.4 - s / 2, s); }); } }
  };
  const BELT = { hatch: 0.92, sedan: 0.92, coupe: 0.84, pickup: 1.14, van: 1.12 }, SILL = { hatch: 0.2, sedan: 0.2, coupe: 0.16, pickup: 0.34, van: 0.28 };
  const dims = (type) => { const s = SW.vehicles.TYPES[type]; return { L: s.length, W: s.width, H: s.height, hl: s.length / 2, belt: BELT[type] || 0.92, sill: SILL[type] || 0.2 }; };
  function liveryTexture(no, type, pale) {
    const px = SW.low ? 512 : 1024, k = px / SPAN, cv = document.createElement('canvas'), L = LIVERY[no], d = Object.assign(dims(type), { pale: pale }); cv.width = cv.height = px;
    const g = cv.getContext('2d');
    g.save(); g.beginPath(); g.rect(0, 0, px, (SIDEH + GAP / 2) * k); g.clip(); g.setTransform(k, 0, 0, -k, SPAN / 2 * k, SIDEH * k); L.side(g, d); g.restore();
    g.save(); g.beginPath(); g.rect(0, (SIDEH + GAP / 2) * k, px, px); g.clip(); g.setTransform(k, 0, 0, k, SPAN / 2 * k, (SIDEH + GAP + HALFW) * k); L.top(g, d); g.restore();
    const t = new THREE.CanvasTexture(cv); t.premultiplyAlpha = true; t.anisotropy = 4; return t;      // decoded in the shader, like every colour in this game (SW.lin)
  }

  const uTime = { value: 0 };
  const HEAD = `
    varying vec3 vOP, vON; uniform vec4 uKDim, uKK, uKFx; uniform vec3 uKB, uKC, uKL; uniform float uKT; uniform sampler2D uKMap;
    float kH(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  `;
  const BODY = `
    {
      vec3 n = abs(vON), c = diffuseColor.rgb, V = normalize(vViewPosition), e = vec3(0.0);
      float f = 1.0 - clamp(abs(dot(normalize(normal), V)), 0.0, 1.0), z = vOP.z / uKDim.x + 0.5, y = clamp((vOP.y - uKDim.z) / (uKDim.y - uKDim.z), 0.0, 1.0), near = 1.0 - smoothstep(12.0, 34.0, length(vViewPosition));
      vec2 q = n.x > max(n.y, n.z) ? vOP.zy : n.y > n.z ? vOP.zx : vOP.xy;
      c = mix(c, uKB, uKK.x * smoothstep(0.12, 0.85, f + uKK.y * sin(z * 6.2 + y * 2.2)));
      if (uKFx.z > 0.5) {                                                   // the tide: sea below, a line of foam, sand above
        float h = 0.7 + 0.045 * sin(vOP.z * 5.0 + uKT * 0.9) + 0.025 * sin(vOP.z * 11.0 - uKT * 0.7), hy = vOP.y / uKDim.w, l = n.y > max(n.x, n.z) ? 1.0 : hy - h, w = fwidth(hy) + 0.01;
        c = mix(uKC * (0.75 + 0.5 * hy), c, smoothstep(-w, w, l)); c = mix(c, vec3(0.92), smoothstep(0.065 + w, 0.065 - w, abs(l - 0.03)));
        c = mix(c, vec3(0.92), smoothstep(0.015 + w, 0.0, abs(l + 0.13 + 0.03 * sin(vOP.z * 8.0))) * 0.6 * min(1.0, 0.02 / w));
      } else c = mix(c, uKC, uKK.z * (1.0 - smoothstep(0.02, 0.62, y)));
      if (uKK.w > 0.0) { float s = kH(floor(q * 26.0)); s = smoothstep(0.86, 1.0, s) * (0.35 + 0.65 * fract(s * 57.0 + f * 5.0)); c += (uKB * 0.75 + 0.12) * s * uKK.w * near; }
      if (uKFx.x > 0.5) { vec2 g = q * 5.5, i = floor(g); float s = kH(i), t = 0.55 + 0.45 * sin(uKT * 1.6 + s * 40.0); vec2 o = vec2(kH(i + 3.1), kH(i + 7.7)) * 0.6 + 0.2; float r = length(fract(g) - o); float a = step(0.42, s) * smoothstep(0.05 + 0.1 * s, 0.02 + 0.06 * s, r) * near; c = mix(c, vec3(1.0, 0.95, 0.8), a); e += vec3(0.9, 0.85, 0.7) * a * t; }
      float sweep = fract(uKT * 0.16) * 2.4 - 0.7, gl = exp(-pow(abs(z + y * 0.22 - sweep) * 9.0, 2.0));
      if (uKFx.y > 0.5) { c += vec3(1.0, 0.9, 0.6) * gl * 0.5; e += vec3(1.0, 0.75, 0.3) * gl * 0.35; }
      #ifdef STANDARD
        float kM = metalnessFactor, kR = roughnessFactor;
      #endif
      if (uKL.x > 0.5) {
        vec2 uv = vec2(vOP.z / ${SPAN.toFixed(1)} + 0.5, 0.0);
        if (n.x > max(n.y, n.z)) uv.y = 1.0 - (${SIDEH.toFixed(2)} - vOP.y) / ${SPAN.toFixed(1)};
        else { uv.y = 1.0 - (${(SIDEH + GAP + HALFW).toFixed(2)} + vOP.x) / ${SPAN.toFixed(1)}; if (n.z > n.y) uv.x = sign(vON.z) * (uKDim.x * 0.5 - abs(vOP.y - uKDim.w)) / ${SPAN.toFixed(1)} + 0.5; }
        vec4 t = texture2D(uKMap, uv); vec3 l = pow(t.rgb / max(t.a, 0.01), vec3(2.2)); float br = smoothstep(0.22, 0.5, max(l.r, max(l.g, l.b)));
        c = mix(c, l, t.a); e = mix(e, l * br * uKL.y * (0.45 + (uKFx.w > 0.5 ? gl * 1.1 : 0.0)), t.a);
        #ifdef STANDARD
          kM = mix(kM, 0.12 + uKL.z * br * 0.7, t.a); kR = mix(kR, 0.32 - uKL.z * br * 0.14, t.a);
        #endif
      }
      diffuseColor.rgb = c; totalEmissiveRadiance += e;
      #ifdef STANDARD
        metalnessFactor = kM; roughnessFactor = kR;
      #endif
    }
  `;
  let blank = null;
  function kitMaterial(paint, livery, type, colour, texture) {
    const p = PAINT[paint] || {}, L = LIVERY[livery] || null, d = dims(type), base = SW.lin(p.a || SW.PAL[colour] || SW.PAL.carA), fx = p.fx || [0, 0, 0];
    if (!blank) { blank = new THREE.DataTexture(new Uint8Array(4), 1, 1); blank.needsUpdate = true; }
    const m = SW.low ? new THREE.MeshLambertMaterial({ color: base, flatShading: true })
      : new THREE.MeshStandardMaterial({ color: base, roughness: p.rough || 0.28, metalness: p.metal || 0.32, flatShading: true, envMapIntensity: 1.25 });
    const U = { uKDim: { value: new THREE.Vector4(d.L, d.H, d.sill, d.belt) }, uKK: { value: new THREE.Vector4(p.shift || 0, p.wave || 0, p.fade || 0, p.flake || 0) }, uKFx: { value: new THREE.Vector4(fx[0], fx[1], fx[2], L && L.drift || 0) },
      uKB: { value: SW.lin(p.b || '#ffffff') }, uKC: { value: SW.lin(p.c || '#ffffff') }, uKL: { value: new THREE.Vector3(L ? 1 : 0, L && L.glow || 0, L && L.metal || 0) }, uKT: uTime, uKMap: { value: texture || blank } };
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOP, vON;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOP = position; vON = normal;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + HEAD).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + BODY);
      if (sh.fragmentShader.indexOf('uKMap, uv') < 0 || sh.vertexShader.indexOf('vOP = position') < 0) SW.errors.push('locker: paint shader patch did not apply');
    };
    m.customProgramCacheKey = () => 'sw-locker-car-1'; m.name = 'locker-car';
    return m;
  }
  // materials and textures for one renderer, made once each and freed when nothing wears them
  function carSet() {
    const mats = {}, texs = {};
    return {
      mats: mats, texs: texs,
      get(paint, livery, type, colour) {
        paint = PAINT[paint] ? paint : 0; livery = LIVERY[livery] ? livery : 0; if (!paint && !livery) return null;
        const base = SW.lin(paint ? PAINT[paint].a : SW.PAL[colour]), pale = base.g > 0.42, tk = livery + type + (pale ? 'p' : ''), k = (paint || colour) + '|' + tk; if (mats[k]) return mats[k];
        if (livery && !texs[tk]) texs[tk] = liveryTexture(livery, type, pale);
        const m = mats[k] = kitMaterial(paint, livery, type, colour, texs[tk]); m.userData.tk = livery ? tk : ''; return m;
      },
      sweep(used) { const t = {}; for (const k in mats) { if (used.indexOf(mats[k]) < 0) { mats[k].dispose(); delete mats[k]; } else t[mats[k].userData.tk] = 1; } for (const k in texs) if (!t[k]) { texs[k].dispose(); delete texs[k]; } }
    };
  }

  // =====================================================================================================
  // horns: short tunes on oscillators, like the rest of js/audio.js. HORN[no](c, d, t, a) plays on context c into node d
  // at time t with level a and returns when it ends. Every one is under 1.5 s and about as loud as the stock horn.
  // =====================================================================================================
  let last = null;                                   // the horn still sounding: pressing again cuts it off
  function voice(c, d, t, lp) {
    if (last && last.c === c) { try { last.g.gain.cancelScheduledValues(t); last.g.gain.setTargetAtTime(0, t, 0.012); } catch (e) {} }
    const g = c.createGain(), f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; f.connect(g); g.connect(d); last = { c: c, g: g }; return f;
  }
  function note(c, d, t, type, f0, dur, amp, o) {
    o = o || {}; const s = c.createOscillator(), e = c.createGain(), at = o.at || 0.01, rel = o.rel || 0.04, end = t + dur + rel * 6; s.type = type; s.frequency.setValueAtTime(f0, t); if (o.to) s.frequency.exponentialRampToValueAtTime(o.to, t + (o.glide || dur)); if (o.det) s.detune.value = o.det;
    if (o.vib) { const l = c.createOscillator(), k = c.createGain(); l.frequency.value = 6; k.gain.value = o.vib; l.connect(k); k.connect(s.detune); l.start(t); l.stop(end); }
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(amp, t + at); if (o.decay) e.gain.setTargetAtTime(0, t + at, o.decay); else { e.gain.setValueAtTime(amp, t + dur); e.gain.setTargetAtTime(0, t + dur, rel); }
    s.connect(e); e.connect(d); s.start(t); s.stop(end); return end;
  }
  function hiss(c, d, t, f0, dur, amp, q) {
    const n = Math.floor(c.sampleRate * dur), b = c.createBuffer(1, n, c.sampleRate), v = b.getChannelData(0); for (let i = 0; i < n; i++) v[i] = Math.random() * 2 - 1;
    const s = c.createBufferSource(), f = c.createBiquadFilter(), e = c.createGain(); s.buffer = b; f.type = 'bandpass'; f.frequency.value = f0; f.Q.value = q || 1; e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(amp, t + 0.02); e.gain.setValueAtTime(amp, t + dur * 0.6); e.gain.linearRampToValueAtTime(0, t + dur); s.connect(f); f.connect(e); e.connect(d); s.start(t); return t + dur;
  }
  const HORN = {
    0(c, d, t, a) { const f = voice(c, d, t, 2200); note(c, f, t, 'square', 440, 0.32, 0.11 * a); return note(c, f, t, 'sawtooth', 554, 0.32, 0.11 * a, { det: 6 }); },
    1(c, d, t, a) { const f = voice(c, d, t, 6000); let e = 0; [[0, 560, 1500, 0.3], [0.36, 1500, 480, 0.34]].forEach((n) => { e = note(c, f, t + n[0], 'sine', n[1], n[3], 0.2 * a, { to: n[2], glide: n[3] * 0.9, at: 0.03, rel: 0.04 }); note(c, f, t + n[0], 'triangle', n[1] * 2, n[3], 0.035 * a, { to: n[2] * 2, glide: n[3] * 0.9, at: 0.03, rel: 0.04 }); hiss(c, f, t + n[0], 2600, n[3], 0.03 * a, 0.8); }); return e; },
    2(c, d, t, a) { const f = voice(c, d, t, 9000); let e = 0; [0, 0.13, 0.42, 0.55].forEach((q, i) => { [[1, 0.17], [2.41, 0.1], [3.9, 0.06]].forEach((h) => { e = Math.max(e, note(c, f, t + q, 'sine', 2093 * h[0], 0.02, h[1] * a * (i % 2 ? 0.8 : 1), { at: 0.002, decay: 0.1, rel: 0.12 })); }); }); return e; },
    3(c, d, t, a) { a *= 0.8; const f = voice(c, d, t, 7000); let e = 0; [[0, 784, 1], [0.14, 659, 0.8], [0.28, 784, 0.9], [0.42, 1047, 1], [0.64, 880, 0.85], [0.78, 1047, 1]].forEach((n) => { [[1, 0.2, 0.3], [2.01, 0.12, 0.2], [3.02, 0.05, 0.1], [4.1, 0.03, 0.05]].forEach((h) => { e = Math.max(e, note(c, f, t + n[0], 'sine', n[1] * h[0], 0.04, h[1] * n[2] * a, { at: 0.003, decay: h[2], rel: 0.1 })); }); }); [[0, 262], [0.42, 349], [0.78, 262]].forEach((q) => note(c, f, t + q[0], 'triangle', q[1], 0.05, 0.1 * a, { at: 0.004, decay: 0.2, rel: 0.1 })); return e; },
    4(c, d, t, a) { const f = voice(c, d, t, 3800); let e = 0; [[0, 523, 0.11], [0.13, 659, 0.11], [0.26, 784, 0.11], [0.39, 659, 0.11], [0.52, 1047, 0.42]].forEach((n, i) => { [[1, 0.1], [2, 0.06], [3, 0.03], [0.5, 0.06]].forEach((h) => { e = Math.max(e, note(c, f, t + n[0], h[0] === 1 ? 'square' : 'sine', n[1] * h[0], n[2], h[1] * a, { at: 0.012, rel: 0.02, vib: i === 4 ? 22 : 0 })); }); }); [[0, 131], [0.26, 147], [0.52, 131]].forEach((q, i) => { [1, 1.26, 1.5].forEach((v) => note(c, f, t + q[0], 'triangle', q[1] * v, i === 2 ? 0.42 : 0.16, 0.06 * a, { rel: 0.03 })); }); return e; },
    5(c, d, t, a) { const f = voice(c, d, t, 3000); let e = 0; const br = (q, v, l, k) => { note(c, f, t + q, 'sawtooth', v, l, 0.07 * a * k, { at: 0.02, rel: 0.035, vib: l > 0.3 ? 12 : 0 }); e = Math.max(e, note(c, f, t + q, 'square', v, l, 0.035 * a * k, { at: 0.02, rel: 0.035, det: -8 })); };
      [[0, 392, 0.09], [0.12, 392, 0.05], [0.2, 392, 0.05], [0.28, 523, 0.16], [0.47, 659, 0.16]].forEach((n) => { br(n[0], n[1], n[2], 1); br(n[0], n[1] * 0.75, n[2], 0.7); }); [[784, 1], [659, 0.8], [523, 0.8], [262, 0.8]].forEach((n) => br(0.66, n[0], 0.5, n[1])); [0, 0.66].forEach((q) => note(c, f, t + q, 'sine', 98, 0.05, 0.22 * a, { to: 65, decay: 0.09, rel: 0.1 })); return e; },
    61(c, d, t, a) { const f = voice(c, d, t, 3400); let e = 0; [[0, 0.16], [0.26, 0.62]].forEach((n) => { [[587, 0.13], [740, 0.11], [880, 0.09]].forEach((h) => { e = Math.max(e, note(c, f, t + n[0], 'triangle', h[0] * 0.94, n[1], h[1] * a, { to: h[0], glide: 0.07, at: 0.03, rel: 0.05, vib: 10 })); }); hiss(c, f, t + n[0], 1900, n[1] + 0.08, 0.13 * a, 0.8); }); return e; }
  };
  const hush = () => { if (last) { const t = last.c.currentTime; try { last.g.gain.cancelScheduledValues(t); last.g.gain.setTargetAtTime(0, t, 0.015); } catch (e) {} last = null; } };
  const tunes = {}, tuneOf = (no) => tunes[no] || (tunes[no] = (c, d, t, a) => HORN[no](c, d, t, a));
  // hearing one in the Locker, the way the garage lets you try a horn
  Lk.hear = (no) => { Lk.heard = no; return !!(SW.audio && HORN[no] && SW.audio.play('horn', { seq: tuneOf(no), preview: true })); };

  // ---- what a horn looks like in the Locker (they are heard, not seen, on the road). Each fits a 0.7 m ball round 0, 0, 0
  const bell = (g, x, y, z, len, r, col, inner, n) => g.at(x, y, z, Math.PI / 2, 0, 0, () => { g.turn(0, 0, [[r * 0.28, -len], [r * 0.3, -len * 0.45], [r * 0.5, -len * 0.16], [r, 0]], n || 12, col); g.turn(0, 0, [[r * 0.86, 0.001], [r * 0.86, 0.006]], n || 12, inner); });
  const HORNLOOK = {
    0(g) { g.at(0, 0, 0, Math.PI / 2, 0, 0, () => { g.turn(0, 0, [[0.3, -0.08], [0.34, 0], [0.3, 0.06], [0.2, 0.09]], 14, '#5a626a'); g.turn(0, 0, [[0.09, 0.08], [0.09, 0.12]], 10, STEEL); }); g.box(0, -0.45, -0.06, 0.09, 0.05, 0, 0.01, STEEL); },
    1(g) { g.at(0, 0, 0, 0, 0, -0.75, () => { g.turn(0, 0, [[0.085, -0.5], [0.085, 0.3]], 14, '#ff7a59'); g.turn(0, 0, [[0.098, -0.5], [0.098, -0.43]], 14, GOLD); g.turn(0, 0, [[0.098, 0.12], [0.098, 0.18]], 14, GOLD); g.turn(0, 0, [[0.085, 0.3], [0.07, 0.42], [0.045, 0.56]], 14, '#2f8f95'); g.box(0, 0.2, 0.075, 0.09, 0.03, 0.27, 0.01, '#14202a'); g.turn(0, 0, [[0.022, -0.72], [0.022, -0.5]], 8, STEEL); g.turn(0, 0, [[0.07, -0.8], [0.09, -0.76], [0.07, -0.71]], 12, '#2f8f95'); }); },
    2(g) { g.turn(0, 0, [[0.36, -0.16], [0.38, -0.12], [0.36, 0.05], [0.26, 0.19], [0.12, 0.26], [0.03, 0.28]], 16, ['#e8f0f4', 'metal']); g.turn(0, 0, [[0.4, -0.2], [0.4, -0.15]], 16, STEEL); g.turn(0, 0, [[0.045, 0.27], [0.045, 0.32]], 8, STEEL); g.box(0.42, -0.2, 0.1, 0.2, 0.09, -0.15, 0.03, STEEL).box(0.52, -0.21, 0.1, 0.1, 0.12, -0.13, 0.04, '#ff7a59'); g.box(0, -0.42, 0, 0.16, 0.3, -0.2, 0.04, '#3b4046'); },
    3(g) { g.at(0, 0, 0, 0.5, 0, 0, () => { g.turn(0, 0, [[0.5, -0.4], [0.52, 0.12]], 22, '#d8433a'); g.turn(0, 0, [[0.535, -0.2], [0.535, -0.12]], 22, '#f6f1e4'); g.turn(0, 0, [[0.55, 0.09], [0.56, 0.12], [0.55, 0.15], [0.5, 0.15]], 22, STEEL); g.turn(0, 0, [[0.5, 0.15], [0.01, 0.152]], 22, '#7f909c'); for (let i = 0; i < 6; i++) { const q = i * Math.PI / 3; g.turn(Math.sin(q) * 0.33, Math.cos(q) * 0.33, [[0.135, 0.15], [0.12, 0.19], [0.01, 0.215]], 12, '#e4ecf0'); } g.turn(0, 0, [[0.14, 0.15], [0.12, 0.19], [0.01, 0.215]], 12, '#e4ecf0'); for (let i = -1; i <= 1; i += 2) g.at(i * 0.2, 0.28, 0.1, 0.5, 0, i * 0.9, () => { g.turn(0, 0, [[0.022, -0.1], [0.022, 0.42]], 8, '#c9a06a'); g.turn(0, 0, [[0.02, -0.16], [0.05, -0.12], [0.02, -0.06]], 8, '#ff7a59'); }); }); },
    4(g) { const C = [GOLD, '#d8433a', '#2f9fa5']; g.box(0, -0.5, 0, 1.1, 0.36, -0.12, 0.05, '#8a3fc0').box(0, -0.13, 0, 1.18, 0.42, -0.07, 0.05, GOLD).box(0, -0.56, 0, 1.18, 0.42, -0.5, 0.05, GOLD); for (let i = -3; i <= 3; i++) { const h = 0.62 - Math.abs(i) * 0.12; g.turn(i * 0.15, 0, [[0.055, -0.07], [0.055, h], [0.07, h + 0.03]], 10, C[(i + 6) % 3]); g.box(i * 0.15, 0.02, 0.055, 0.06, 0.02, 0.06, 0.008, '#14202a'); } for (let i = -4; i <= 4; i++) g.box(i * 0.11, -0.42, 0.18, 0.09, 0.05, -0.36, 0.006, i % 2 ? '#14202a' : '#fbf8f1'); for (let i = -2; i <= 2; i++) g.box(i * 0.22, -0.28, 0.18, 0.09, 0.03, -0.19, 0.012, ['#ffd86a', 'lamp']); },
    5(g) { for (let i = -1; i <= 1; i++) g.at(i * 0.3, i ? 0.16 : 0.34, 0.45, 0, i * 0.22, 0, () => { bell(g, 0, 0, 0, 1.05, 0.2, GOLD, '#7a1230', 14); g.at(0, -0.06, -0.45, 0, Math.PI / 2, 0, () => { g.card([[-0.24, 0], [0.24, 0], [0.24, -0.34], [0, -0.46], [-0.24, -0.34]], '#9a1a3e'); for (let s = -1; s <= 1; s += 2) g.at(0, -0.29, 0, 0, 0, 0, () => g.flat([[-0.12, 0], [0.12, 0], [0.12, 0.06], [-0.12, 0.06]], s * 0.012, GOLD, s).flat([[-0.12, 0.06], [-0.03, 0.06], [-0.13, 0.17]], s * 0.012, GOLD, s).flat([[-0.06, 0.06], [0.06, 0.06], [0, 0.2]], s * 0.012, GOLD, s).flat([[0.03, 0.06], [0.12, 0.06], [0.13, 0.17]], s * 0.012, GOLD, s)); }); }); },
    61(g) { g.turn(0, 0, [[0.2, -0.5], [0.2, -0.42], [0.09, -0.36], [0.09, -0.12], [0.21, -0.06], [0.21, 0]], 14, BRASS); g.turn(0, 0, [[0.21, 0.07], [0.21, 0.42], [0.17, 0.5], [0.05, 0.54]], 14, BRASS); g.turn(0, 0, [[0.15, 0], [0.15, 0.08]], 12, '#2a1a10'); g.turn(0, 0, [[0.225, 0.2], [0.225, 0.24]], 14, GOLD2); g.box(0.17, -0.3, 0, 0.3, 0.05, -0.25, 0.01, STEEL).box(0.32, -0.42, 0, 0.05, 0.05, -0.24, 0.015, '#d8563f'); [[-0.34, 0.12, 0.13], [-0.46, 0.28, 0.17], [-0.3, 0.42, 0.12], [0.36, 0.2, 0.12], [0.46, 0.36, 0.15]].forEach((q) => g.turn(q[0], 0, [[q[2] * 0.55, q[1] - q[2]], [q[2], q[1] - q[2] * 0.35], [q[2], q[1] + q[2] * 0.35], [q[2] * 0.5, q[1] + q[2]]], 8, '#f4f8fa')); }
  };

  // =====================================================================================================
  // wearing it in the game
  // =====================================================================================================
  let me = null, wornNow = { outfit: 0, mask: 0, paint: 0, livery: 0, horn: 0 };
  const cars = carSet(), SHOP = 100, CAR = ['paint', 'livery', 'horn'];                 // SHOP: a look's number here + 100 is its number in the garage
  /* garage.js calls this last whenever it puts everything worn on the player's own car. */
  Lk.dress = (v) => {
    const G = SW.garage; if (!G || !v || v.removed || !v.mesh || !SW.vehicles.TYPES[v.type]) return; if (!Lk.kit || !Lk.kit.on()) { cars.sweep([]); return; }
    const p = G.worn('paint'), l = G.worn('livery'), it = G.item('paint', p), m = cars.get(p > SHOP ? p - SHOP : 0, l > SHOP ? l - SHOP : 0, v.type, it && it.key || v.colour);
    if (m) v.mesh.userData.paint.material = m; cars.sweep(m ? [m] : []);
  };
  // what the garage says under a list while something from the Locker is on the car instead
  Lk.instead = (slot) => (SW.garage.worn(slot) > SHOP ? SW.T(slot === 'horn' ? 'A horn from the Locker is on your car. Pick one here to use it instead.' : 'A paint from the Locker is on your car. Pick one here to wear it instead.') : '');
  /* The garage knows the shop looks this player has, and no others; and what is worn there and here is the same. */
  function feed() {
    const G = SW.garage, K = Lk.kit; if (!G || !K) return; const on = K.on();
    if (on && !G.slots.some((s) => s.id === 'livery')) { G.addSlot({ id: 'livery', name: 'Livery', apply: null, hidden: true }); }
    CAR.forEach((s) => K.items[s].forEach((it) => {
      const n = SHOP + it.no; if (!has(it)) { G.drop(s, n); return; }
      if (!G.item(s, n)) G.add(s, { n: n, name: it.name, seq: s === 'horn' ? tuneOf(it.no) : null }); G.grant(s, n);
    }));
    if (!on) { if (G.slots.some((s) => s.id === 'livery')) G.drop('livery'); G.apply(G.own); return; }
    CAR.forEach((s) => { const want = wornNow[s] ? SHOP + wornNow[s] : 0, now = G.worn(s); if (want ? now !== want : now > SHOP) G.wear(s, want); }); G.apply(G.own);
  }
  function changed(k) { wornNow = k; if (me) me.set(k.outfit, k.mask); feed(); }
  SW.on('garage:worn', (slot, n) => { const K = Lk.kit, no = n > SHOP ? n - SHOP : 0; if (K && K.on() && CAR.indexOf(slot) >= 0 && K.worn()[slot] !== no) K.wear(slot, no); });

  const calm = () => !!SW.settings.reduceMotion || !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

  // ---- what the player has done, for the earned looks: buffered, and written every 100 m or when something happens
  const run = { m: 0, clean: 0, d: '', v: '' };
  const KINDS = ['hatch', 'sedan', 'coupe', 'pickup', 'van'];
  function flush() {
    const k = Lk.kit, m = Math.round(run.m); if (!k || m < 1) return; run.m -= m;
    k.count('m', m); if (run.d) k.count('d-' + run.d, m); if (KINDS.indexOf(run.v) >= 0) k.count('v-' + run.v, m); k.best('clean', Math.floor(run.clean));
  }
  function drove(v, dt) {
    if (!v.vel || !v.pos) return;
    const m = Math.sqrt(v.vel.x * v.vel.x + v.vel.z * v.vel.z) * dt; if (!(m > 0) || m > 2) return;
    const ch = SW.city.chunkAt(v.pos.x, v.pos.z), d = ch ? ch.district : '';
    if (d !== run.d || v.type !== run.v) { flush(); run.d = d; run.v = v.type; }
    run.m += m; run.clean += m; if (run.m >= 100) flush();
  }
  const count = (k) => (Lk.kit ? Lk.kit.counter(k) : 0), job = (id) => { const m = SW.save.missions[id]; return m && m.done ? 1 : 0; };
  const reached = (pre, names, need) => { let n = 0; names.forEach((x) => { if (count(pre + x) >= need) n++; }); return n; };
  const PLACES = Object.keys(SW.DISTRICTS || {});
  const EARNED = [
    { slot: 'outfit', no: 61, name: 'Odell’s Overalls', rarity: 'uncommon', desc: 'Blue work dungarees over a white tee, with a tool belt and a wrench at the back.', how: 'Finish the job Borrowed Time.', of: 1, at: () => job('borrowed-time') },
    { slot: 'outfit', no: 62, name: 'Brine Diner Whites', rarity: 'rare', desc: 'A cook’s white jacket, a teal apron tied in a bow and the diner’s fish on the back.', how: 'Finish the job Lunch Rush.', of: 1, at: () => job('lunch-rush') },
    { slot: 'mask', no: 61, name: 'Getaway Helmet', rarity: 'rare', desc: 'A white racing helmet with coral stripes, a tinted visor and a small spoiler.', how: 'Drive 50 km in all.', of: 50, at: () => count('m') / 1000 },
    { slot: 'mask', no: 62, name: 'Gull Lodger', rarity: 'epic', desc: 'A gull has made its nest on your head. It is not leaving.', how: 'Shake off the Harbor Patrol 10 times.', of: 10, at: () => count('lost') },
    { slot: 'paint', no: 61, name: 'Tide Fade', rarity: 'rare', desc: 'Sand on top, sea at the sills, and a line of foam that moves between them.', how: 'Drive 2 km in each of the five districts.', of: 5, at: () => reached('d-', PLACES, 2000) },
    { slot: 'paint', no: 62, name: 'Midnight Shift', rarity: 'epic', desc: 'Deep violet with twinkling stars.', how: 'Shake off the Harbor Patrol 5 times from heat level 2.', of: 5, at: () => count('lost2') },
    { slot: 'livery', no: 61, name: 'Clean Sheet', rarity: 'rare', desc: 'Checks from the tail that break up toward the nose, and a coral edge at the back.', how: 'Drive 5 km in a row without a crash.', of: 5, at: () => count('clean') / 1000 },
    { slot: 'livery', no: 62, name: 'Signal Flags', rarity: 'epic', desc: 'Harbor signal flags along both sides, over the roof and across the tail.', how: 'Drive 1 km in each of the Pip, Marlow, Skimmer, Drayman and Loadstar.', of: 5, at: () => reached('v-', KINDS, 1000) },
    { slot: 'horn', no: 61, name: 'Ferry Whistle', rarity: 'epic', desc: 'A steam whistle: one short, one long. Pick it to hear it.', how: 'Shake off the Harbor Patrol 3 times at the wheel of a Loadstar van.', of: 3, at: () => count('lostvan') }
  ];

  // =====================================================================================================
  // the preview: its own copies of everything, so closing the Locker frees it all. Lights as in the game (render.js).
  // =====================================================================================================
  let S = null;
  function wheelParts(g, r, w, x, z) {
    g.at(x, r, z, 0, 0, Math.PI / 2, () => { g.turn(0, 0, [[r, -w / 2], [r, w / 2]], 14, ['#1e2022', 'rubber']); g.turn(0, 0, [[r * 0.62, -w / 2 - 0.012], [r * 0.62, w / 2 + 0.012]], 8, STEEL); g.turn(0, 0, [[r * 0.2, -w / 2 - 0.02], [r * 0.2, w / 2 + 0.02]], 6, '#3b4046'); });
  }
  const stage = {
    thumbYaw: 0.5,
    setup(r) {
      const TR = SW.TUNING.render; r.outputEncoding = THREE.sRGBEncoding; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = TR.exposure;
      const sc = new THREE.Scene(), bin = [], keep = (x) => { bin.push(x); return x; };
      if (!SW.low) {
        const es = new THREE.Scene(), dome = new THREE.Mesh(new THREE.SphereGeometry(50, 24, 12), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, toneMapped: false, uniforms: { a: { value: SW.lin(SW.PAL.skyTop) }, b: { value: SW.lin(SW.PAL.sky) }, c: { value: SW.lin(SW.PAL.sand) } }, vertexShader: 'varying vec3 v; void main() { v = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec3 v; uniform vec3 a, b, c; void main() { vec3 k = v.y > 0.0 ? mix(b, a, pow(v.y, 0.6)) : c * 0.45; gl_FragColor = vec4(k, 1.0); }' }));
        es.add(dome); const pm = new THREE.PMREMGenerator(r), rt = keep(pm.fromScene(es, 0.02, 0.1, 100)); pm.dispose(); dome.geometry.dispose(); dome.material.dispose(); sc.environment = rt.texture;
      }
      const vc = keep(SW.low ? new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }) : new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.85, metalness: 0, envMapIntensity: TR.envIntensity }));
      if (!SW.low) { vc.onBeforeCompile = SW.R.vc.onBeforeCompile; vc.customProgramCacheKey = SW.R.vc.customProgramCacheKey; }
      sc.add(new THREE.HemisphereLight(SW.lin(SW.PAL.fill).getHex(), SW.lin(SW.PAL.sand).getHex(), SW.low ? TR.hemiLow : TR.hemi));
      const sun = new THREE.DirectionalLight(SW.lin(SW.PAL.sun).getHex(), TR.sun); sun.position.set(-3, 5, 5); sc.add(sun);
      const spot = new THREE.Mesh(keep(new THREE.CircleGeometry(1, 32)), keep(new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.28, depthWrite: false }))); spot.rotation.x = -Math.PI / 2; spot.position.y = 0.004; sc.add(spot);
      const mesh = (geo) => new THREE.Mesh(geo, vc);
      // the person: the plain figure from the same code, in the game's standing pose
      const man = new THREE.Group(), J = {}, plain = person(null, null), grp = (p, x, y, z) => { const o = new THREE.Group(); o.position.set(x, y, z); p.add(o); return o; };
      const hips = grp(man, 0, 0.93, 0); J.torso = grp(hips, 0, 0, 0);
      for (let s = -1; s <= 1; s += 2) { const k = s < 0 ? 'R' : 'L'; J['sh' + k] = grp(J.torso, s * 0.27, 0.47, 0); J['el' + k] = grp(J['sh' + k], 0, -0.28, 0); J['hp' + k] = grp(hips, s * 0.1, -0.04, 0); J['kn' + k] = grp(J['hp' + k], 0, -0.44, 0); J['sh' + k].rotation.z = s * 0.1; J['el' + k].rotation.x = -0.22; J['hp' + k].rotation.x = s * 0.06; J['kn' + k].rotation.x = 0.05; }
      PARTS.forEach((k) => J[k].add(mesh(keep(plain[k].build())))); sc.add(man);
      // the car: a Skimmer in its first colour
      const M = SW.vehicles.TYPES.coupe.model, car = new THREE.Group(), own = keep(SW.R.paint('carA').clone()), paint = new THREE.Mesh(keep(M.paint.clone()), own), g = new Geo();
      M.wheels.forEach((w) => wheelParts(g, M.rw, M.ww, w.x, w.z)); M.lamps.forEach((l) => g.box(l.x, l.y - l.sy / 2, l.z, l.sx, l.sz, l.y + l.sy / 2, 0.01, ['#a83424', 'lamp']));
      car.add(paint, mesh(keep(M.detail.clone())), mesh(keep(g.build()))); sc.add(car);
      const horn = mesh(new THREE.BufferGeometry()); sc.add(horn);
      S = { sc: sc, bin: bin, man: man, dress: dresser(meshesOf(J)), car: car, paint: paint, own: own, set: carSet(), horn: horn, hornNo: -1, spot: spot, cam: new THREE.PerspectiveCamera(30, 1, 0.1, 60), t0: performance.now() };
    },
    show(k, slot) {
      const isCar = slot === 'paint' || slot === 'livery', isHorn = slot === 'horn'; S.man.visible = !isCar && !isHorn; S.car.visible = isCar; S.horn.visible = isHorn; S.spot.visible = !isHorn;
      if (S.man.visible) S.dress.set(k.outfit, k.mask);
      if (isCar) { S.paint.material = S.set.get(k.paint, k.livery, 'coupe', 'carA') || S.own; S.set.sweep([S.paint.material]); }
      if (isHorn && S.hornNo !== k.horn) { S.hornNo = k.horn; S.horn.geometry.dispose(); const g = new Geo(); (HORNLOOK[k.horn] || HORNLOOK[0])(g); S.horn.geometry = g.build(); }
    },
    draw(r, slot, yaw, aspect, thumb) {
      const c = S.cam, isCar = slot === 'paint' || slot === 'livery'; let rad = 0.98, y = 0.93, up = 0.1;
      if (isCar) { rad = 2.32; y = 0.55; up = 0.42; S.car.rotation.y = yaw + 0.35; S.spot.scale.set(1.15, 2.35, 1); S.spot.rotation.z = yaw + 0.35; }
      else if (slot === 'horn') { rad = 0.76; y = 0.02; up = 0.16; S.horn.rotation.y = yaw + 0.15; }
      else { S.man.rotation.y = yaw; S.spot.scale.set(0.42, 0.42, 1); if (slot === 'mask') { rad = 0.46; y = 1.72; up = 0.08; } }
      const half = Math.atan(Math.tan(Math.PI / 12) * Math.min(1, aspect)), dist = rad * 1.04 / Math.sin(half) * (isCar && aspect > 1.2 ? 0.8 : 1);
      c.aspect = aspect; c.updateProjectionMatrix(); c.position.set(0, y + dist * Math.sin(up), dist * Math.cos(up)); c.lookAt(0, y, 0);
      const was = uTime.value; uTime.value = thumb || calm() ? 2.6 : 2.6 + (performance.now() - S.t0) / 1000; r.render(S.sc, c); uTime.value = was;
    },
    free() { if (!S) return; S.dress.set(0, 0); S.set.sweep([]); S.horn.geometry.dispose(); S.bin.forEach((x) => x.dispose()); if (blank) blank.dispose(); S = null; }
  };

  // =====================================================================================================
  // words, the button, and joining in with the game
  // =====================================================================================================
  const ES = {
    'A horn from the Locker is on your car. Pick one here to use it instead.': 'Tu auto lleva una bocina del Vestuario. Elige una aquí para usarla en su lugar.', 'A paint from the Locker is on your car. Pick one here to wear it instead.': 'Tu auto lleva una pintura del Vestuario. Elige una aquí para ponerla en su lugar.',
    'Locker': 'Vestuario', 'Outfits': 'Ropa', 'Hats and masks': 'Gorros y máscaras', 'Paint': 'Pintura', 'Livery': 'Decoración', 'Horn': 'Bocina',
    'Coral jacket': 'Chaqueta coral', 'Your own jacket and dark trousers. Outfits show when you are on foot.': 'Tu chaqueta y tus pantalones oscuros. La ropa se ve cuando vas a pie.',
    'Bare head': 'Cabeza descubierta', 'Just your own hair. Hats and masks never change who recognizes you.': 'Solo tu pelo. Los gorros y las máscaras nunca cambian quién te reconoce.',
    'The car’s own paint': 'La pintura del auto', 'As it came, or in a respray from Odell’s garage. Goes on your own car, the one Odell gives you when Borrowed Time is done.': 'Como vino, o con una pintura del taller de Odell. Se pone en tu propio auto, el que te da Odell cuando terminas Tiempo Prestado.',
    'No livery': 'Sin decoración', 'Just the paint. A livery goes on your own car, the one Odell gives you when Borrowed Time is done.': 'Solo la pintura. La decoración se pone en tu propio auto, el que te da Odell cuando terminas Tiempo Prestado.',
    'The car’s own horn': 'La bocina del auto', 'The car’s own note, or a horn from Odell’s garage. A horn goes on your own car, the one Odell gives you when Borrowed Time is done.': 'La nota del auto, o una bocina del taller de Odell. La bocina se pone en tu propio auto, el que te da Odell cuando terminas Tiempo Prestado.',
    'Deckhand Stripes': 'Rayas de marinero', 'A white jersey with teal stripes, a sailor collar and rolled-up trousers.': 'Un jersey blanco con rayas turquesa, cuello marinero y pantalones remangados.',
    'Harbor Raincoat': 'Impermeable del puerto', 'A long yellow raincoat with its hood down, pale bands and teal boots.': 'Un impermeable amarillo largo con la capucha bajada, bandas claras y botas turquesa.',
    'Bike Courier': 'Mensajero en bici', 'A teal and white top, shorts, and a big coral delivery bag on your back.': 'Una camiseta turquesa y blanca, pantalón corto y una gran bolsa de reparto coral a la espalda.',
    'Velvet Tuxedo': 'Esmoquin de terciopelo', 'A plum dinner jacket with coat tails, black lapels, a bow tie and gold buttons.': 'Una chaqueta color ciruela con faldones, solapas negras, pajarita y botones dorados.',
    'Neon Night Jacket': 'Chaqueta de neón', 'A violet jacket and trousers with glowing cyan and pink piping, chevrons on the back and lit-up soles.': 'Chaqueta y pantalón violetas con ribetes brillantes cian y rosa, galones en la espalda y suelas luminosas.',
    'Golden Heist Tux': 'Esmoquin del golpe dorado', 'A gold tailcoat with fringed shoulders, a crimson sash and a shining diamond on the back.': 'Un frac dorado con flecos en los hombros, fajín carmesí y un diamante brillante en la espalda.',
    'Odell’s Overalls': 'Mono de Odell', 'Blue work dungarees over a white tee, with a tool belt and a wrench at the back.': 'Un peto azul de trabajo sobre camiseta blanca, con cinturón de herramientas y una llave inglesa detrás.',
    'Brine Diner Whites': 'Uniforme de La Salmuera', 'A cook’s white jacket, a teal apron tied in a bow and the diner’s fish on the back.': 'Chaqueta blanca de cocina, un delantal turquesa atado con un lazo y el pez de la cafetería en la espalda.',
    'Knotted Bandana': 'Pañuelo anudado', 'A spotted teal bandana over your nose and mouth, knotted at the back.': 'Un pañuelo turquesa de lunares sobre la nariz y la boca, anudado detrás.',
    'Paper Bag': 'Bolsa de papel', 'A paper bag with two eye holes and a drawn-on smile. A red cross marks the back.': 'Una bolsa de papel con dos agujeros y una sonrisa dibujada. Una cruz roja marca la parte de atrás.',
    'Flat Cap': 'Gorra plana', 'A wide checked cap with a short peak.': 'Una gorra ancha de cuadros con visera corta.',
    'Fox Head': 'Cabeza de zorro', 'A whole fox’s head: pointed ears, white cheeks and a long snout.': 'Una cabeza de zorro completa: orejas puntiagudas, mejillas blancas y hocico largo.',
    'Masquerade Plume': 'Antifaz de plumas', 'A violet and gold eye mask with a tall fan of five feathers.': 'Un antifaz violeta y dorado con un gran abanico de cinco plumas.',
    'Brass Diver': 'Buzo de latón', 'An old diving helmet in polished brass, with glowing portholes and an air hose.': 'Un viejo casco de buzo de latón pulido, con ojos de buey brillantes y una manguera de aire.',
    'Golden Phantom': 'Fantasma dorado', 'A gold mask with glowing eyes under a winged top hat set with red gems.': 'Una máscara dorada de ojos brillantes bajo una chistera alada con gemas rojas.',
    'Getaway Helmet': 'Casco de huida', 'A white racing helmet with coral stripes, a tinted visor and a small spoiler.': 'Un casco blanco de carreras con rayas coral, visera tintada y un pequeño alerón.',
    'Gull Lodger': 'Gaviota inquilina', 'A gull has made its nest on your head. It is not leaving.': 'Una gaviota ha hecho su nido en tu cabeza. No piensa irse.',
    'Taffy Pink': 'Rosa caramelo', 'A clean, glossy candy pink. No car in town comes in it.': 'Un rosa dulce, limpio y brillante. Ningún auto de la ciudad viene así.',
    'Ruby Velvet': 'Terciopelo rubí', 'Deep ruby red that turns rosy where the light skims it.': 'Rojo rubí intenso que se vuelve rosado donde roza la luz.',
    'Lilac Flake': 'Lila con destellos', 'Metallic lilac with bright flakes that glitter up close.': 'Lila metálico con escamas brillantes que centellean de cerca.',
    'Aurora Chameleon': 'Camaleón aurora', 'Shifts from green to blue to violet as the car turns.': 'Cambia de verde a azul y a violeta cuando el auto gira.',
    'Golden Hour Gleam': 'Brillo de la hora dorada', 'Flaked gold that sinks into sunset orange, with a gleam that sweeps along the car.': 'Oro con destellos que se funde en naranja de atardecer, con un brillo que recorre el auto.',
    'Tide Fade': 'Marea', 'Sand on top, sea at the sills, and a line of foam that moves between them.': 'Arena arriba, mar abajo y una línea de espuma que se mueve entre los dos.',
    'Midnight Shift': 'Turno de medianoche', 'Deep violet with twinkling stars.': 'Violeta profundo con estrellas que titilan.',
    'Twin Racing Stripes': 'Doble franja de carreras', 'Two stripes from nose to tail and a thin one along each side: cream, or coral on a pale car.': 'Dos franjas del morro a la cola y una fina en cada lado: crema, o coral en un auto claro.',
    'Harbor Waves': 'Olas del puerto', 'Two rows of breaking waves along the sides, with more rolling in at each end.': 'Dos filas de olas rompiendo en los lados y más olas en cada extremo.',
    'Tiger Sprint': 'Tigre veloz', 'Tiger stripes over the whole car, with a pale belly. Covers the paint.': 'Rayas de tigre en todo el auto, con el vientre claro. Cubre la pintura.',
    'Neon Grid Wrap': 'Cuadrícula de neón', 'A glowing cyan grid with striped pink suns, and a pulse that runs along the car. Covers the paint.': 'Una cuadrícula cian brillante con soles rosas a rayas y un pulso que recorre el auto. Cubre la pintura.',
    'Golden Crown Wrap': 'Corona dorada', 'Crimson with real gold shine: crowns on the hood, roof and tail, and laurels down the doors. Covers the paint.': 'Carmesí con brillo de oro: coronas en el capó, el techo y la cola, y laureles en las puertas. Cubre la pintura.',
    'Clean Sheet': 'Hoja limpia', 'Checks from the tail that break up toward the nose, and a coral edge at the back.': 'Cuadros desde la cola que se deshacen hacia el morro, y un borde coral atrás.',
    'Signal Flags': 'Banderas de señales', 'Harbor signal flags along both sides, over the roof and across the tail.': 'Banderas de señales del puerto en los lados, el techo y la cola.',
    'Slide Whistle': 'Silbato de émbolo', 'A swoop up, then a swoop down. Pick it to hear it.': 'Sube silbando y baja silbando. Elígela para oírla.',
    'Bicycle Bell': 'Timbre de bici', 'Ring-ring, ring-ring, on a bright little bell. Pick it to hear it.': 'Rin-rin, rin-rin, con un timbre pequeño y claro. Elígela para oírla.',
    'Steel Drum': 'Tambor metálico', 'A sunny little run of notes on a steel drum. Pick it to hear it.': 'Una melodía corta y alegre en un tambor metálico. Elígela para oírla.',
    'Fairground Organ': 'Órgano de feria', 'A five-note tune on steam organ pipes, with chords underneath. Pick it to hear it.': 'Una melodía de cinco notas en tubos de órgano, con acordes debajo. Elígela para oírla.',
    'Grand Fanfare': 'Gran fanfarria', 'Royal trumpets in harmony, with drums and a big last chord. Pick it to hear it.': 'Trompetas reales en armonía, con tambores y un gran acorde final. Elígela para oírla.',
    'Ferry Whistle': 'Silbato del ferry', 'A steam whistle: one short, one long. Pick it to hear it.': 'Un silbato de vapor: uno corto y uno largo. Elígela para oírla.',
    'Finish the job Borrowed Time.': 'Termina el trabajo Tiempo Prestado.', 'Finish the job Lunch Rush.': 'Termina el trabajo Hora del Almuerzo.', 'Drive 50 km in all.': 'Conduce 50 km en total.', 'Shake off the Harbor Patrol 10 times.': 'Pierde a la Patrulla del Puerto 10 veces.',
    'Drive 2 km in each of the five districts.': 'Conduce 2 km en cada uno de los cinco distritos.', 'Shake off the Harbor Patrol 5 times from heat level 2.': 'Pierde a la Patrulla del Puerto 5 veces con nivel de búsqueda 2.', 'Drive 5 km in a row without a crash.': 'Conduce 5 km seguidos sin chocar.',
    'Drive 1 km in each of the Pip, Marlow, Skimmer, Drayman and Loadstar.': 'Conduce 1 km con cada uno: Pip, Marlow, Skimmer, Drayman y Loadstar.', 'Shake off the Harbor Patrol 3 times at the wheel of a Loadstar van.': 'Pierde a la Patrulla del Puerto 3 veces al volante de una furgoneta Loadstar.'
  };
  const DESC = {
    outfit: ['A white jersey with teal stripes, a sailor collar and rolled-up trousers.', 'A long yellow raincoat with its hood down, pale bands and teal boots.', 'A teal and white top, shorts, and a big coral delivery bag on your back.', 'A plum dinner jacket with coat tails, black lapels, a bow tie and gold buttons.', 'A violet jacket and trousers with glowing cyan and pink piping, chevrons on the back and lit-up soles.', 'A gold tailcoat with fringed shoulders, a crimson sash and a shining diamond on the back.'],
    mask: ['A spotted teal bandana over your nose and mouth, knotted at the back.', 'A paper bag with two eye holes and a drawn-on smile. A red cross marks the back.', 'A wide checked cap with a short peak.', 'A whole fox’s head: pointed ears, white cheeks and a long snout.', 'A violet and gold eye mask with a tall fan of five feathers.', 'An old diving helmet in polished brass, with glowing portholes and an air hose.', 'A gold mask with glowing eyes under a winged top hat set with red gems.'],
    paint: ['A clean, glossy candy pink. No car in town comes in it.', 'Deep ruby red that turns rosy where the light skims it.', 'Metallic lilac with bright flakes that glitter up close.', 'Shifts from green to blue to violet as the car turns.', 'Flaked gold that sinks into sunset orange, with a gleam that sweeps along the car.'],
    livery: ['Two stripes from nose to tail and a thin one along each side: cream, or coral on a pale car.', 'Two rows of breaking waves along the sides, with more rolling in at each end.', 'Tiger stripes over the whole car, with a pale belly. Covers the paint.', 'A glowing cyan grid with striped pink suns, and a pulse that runs along the car. Covers the paint.', 'Crimson with real gold shine: crowns on the hood, roof and tail, and laurels down the doors. Covers the paint.'],
    horn: ['A swoop up, then a swoop down. Pick it to hear it.', 'Ring-ring, ring-ring, on a bright little bell. Pick it to hear it.', 'A sunny little run of notes on a steel drum. Pick it to hear it.', 'A five-note tune on steam organ pipes, with chords underneath. Pick it to hear it.', 'Royal trumpets in harmony, with drums and a big last chord. Pick it to hear it.']
  };
  const panel = () => { const n = document.getElementById('locker'); return n && !n.hidden ? n : null; };
  Lk.isOpen = () => !!panel();

  // one button in the title menu, one in the pause menu and one in Odell's garage, in the game's own style
  const CSS = `
    #locker .lk-card{clip-path:polygon(18px 0,100% 0,100% calc(100% - 18px),calc(100% - 18px) 100%,0 100%,0 18px);border:0;box-shadow:inset 0 6px 0 var(--sw-sea);padding-top:20px}
    #locker .lk-head h2{text-transform:uppercase;letter-spacing:.01em}
    #locker .lk-b,#locker .lk-tabs button{font-family:var(--lk-title);font-weight:400;letter-spacing:.03em}
    #locker .lk-go,#locker .lk-x{clip-path:polygon(8px 0,100% 0,100% calc(100% - 8px),calc(100% - 8px) 100%,0 100%,0 8px)}
    #locker .lk-x{background:var(--lk-line);border-color:transparent}
    #locker .lk-b:focus-visible,#locker .lk-x:focus-visible{outline-offset:-4px}
    @media (max-width:640px){#locker .lk-tabs{flex-wrap:wrap}#locker .lk-tabs button{padding:7px 8px;font-size:13px}#locker .lk-card{padding-top:18px}}
    @media (max-height:480px){#locker .lk-card{padding-top:14px}#locker .lk-tabs button{padding:7px 9px;font-size:13px}#locker .lk-tabs{gap:4px}}
    .res-d .lk-note{flex-wrap:nowrap;justify-content:space-between;margin:8px 0 0;border-radius:0;border:0;background:rgba(246,241,228,.12);color:inherit;font-family:inherit}.res-d .lk-note button{border-radius:0;font-family:inherit;flex:none}
    @media (max-height:520px){.scr-title .menu:has(.sw-locker-btn) .primary{grid-column:auto}
      .scr-pause .menu:has(.sw-locker-btn){display:grid;grid-template-columns:1fr 1fr}}`;
  function button(open) {
    const made = [], add = () => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn sw-locker-btn'; b.innerHTML = '<span class="face"></span>'; b.firstChild.textContent = SW.T('Locker'); b.onclick = open; made.push(b); return b; };
    ['title', 'pause'].forEach((n) => {
      const menu = document.querySelector('.scr-' + n + ' .menu'); if (!menu) return;
      const set = menu.querySelector('[data-act="settings"]'); menu.insertBefore(add(), set ? set.nextSibling : null);
    });
    const drive = document.querySelector('.scr-garage .menu.row'); if (drive) drive.appendChild(add());
    if (!made.length) return null;
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    return { remove() { made.forEach((b) => b.remove()); st.remove(); } };
  }
  // picking a horn plays it, whatever its state (the kit keeps clicks inside its screen, so listen on the way in)
  document.addEventListener('click', (e) => {
    const p = panel(), t = p && e.target.closest && e.target.closest('.lk-t'); if (!t) return;
    const tab = p.querySelector('.lk-tabs [aria-selected=true]'); if (tab && tab.dataset.slot === 'horn') Lk.hear(+t.dataset.no);
  }, true);

  // whether this player has a look, by lockerkit.js's own rules (the kit does not say so itself): captains have them all
  function has(it) {
    const B = window.BackRoomCaptains, C = window.BackRoomCosmetics; if (!Lk.kit.on()) return false; if (B && (B.captain() || B.test('locker', 'slickwater:locker'))) return true;
    try { return it.earn ? it.at() >= it.of : !!C && C.owned().items.indexOf(it.id) >= 0; } catch (e) { return false; }
  }
  Lk.won = (el) => { if (Lk.kit) Lk.kit.won(el); };
  function make() {
    if (!SW.vehicles || !SW.city || !SW.player) return;
    Lk.kit = window.BackRoomLockerKit.create({
      game: 'slickwater', store: 'slickwater:locker',
      slots: [
        { id: 'outfit', key: 'o', label: 'Outfits', plain: 'Coral jacket', plainDesc: 'Your own jacket and dark trousers. Outfits show when you are on foot.' },
        { id: 'mask', key: 'm', label: 'Hats and masks', plain: 'Bare head', plainDesc: 'Just your own hair. Hats and masks never change who recognizes you.' },
        { id: 'paint', key: 'p', label: 'Paint', plain: 'The car’s own paint', plainDesc: 'As it came, or in a respray from Odell’s garage. Goes on your own car, the one Odell gives you when Borrowed Time is done.' },
        { id: 'livery', key: 'l', label: 'Livery', plain: 'No livery', plainDesc: 'Just the paint. A livery goes on your own car, the one Odell gives you when Borrowed Time is done.' },
        { id: 'horn', key: 'h', label: 'Horn', plain: 'The car’s own horn', plainDesc: 'The car’s own note, or a horn from Odell’s garage. A horn goes on your own car, the one Odell gives you when Borrowed Time is done.' }
      ],
      desc: DESC, earned: EARNED, es: ES, changed: changed, button: button, stage: stage, THREE: () => window.THREE,
      theme: { bg: 'rgba(20,32,42,.82)', panel: '#14202a', tile: '#22323e', ink: '#f6f1e4', dim: '#c3cbc9', line: 'rgba(246,241,228,.24)', acc: '#ff7a59', 'acc-ink': '#14202a', stage: 'radial-gradient(circle at 50% 36%,#6fa9b8,#2b5563 58%,#1a3240)', title: "'Archivo Black','Arial Black',Impact,sans-serif", font: "'Archivo','Segoe UI',system-ui,Arial,sans-serif", r: '0px' }
    });
    changed(Lk.kit.worn());
  }
  SW.on('player:enter', flush); SW.on('player:exit', flush);
  SW.on('state', () => { flush(); hush(); feed(); });
  SW.on('game:start', () => { run.clean = 0; }); SW.on('respawn', () => { run.clean = 0; });
  SW.on('veh:crash', (a, b) => { const v = SW.player && SW.player.vehicle; if (v && (a === v || b === v)) { flush(); run.clean = 0; } });
  SW.on('mission:done', () => { if (Lk.kit) Lk.kit.sync(); });
  SW.on('heat:lost', () => { const k = Lk.kit; if (!k) return; const v = SW.player && SW.player.vehicle; k.count('lost'); if (SW.heat && SW.heat.level >= 2) k.count('lost2'); if (v && v.type === 'van') k.count('lostvan'); });
  window.addEventListener('pagehide', flush);
  SW.system({ name: 'locker', order: 95,
    init() { const m = SW.player && SW.player.rig && meshesOf(SW.player.rig); if (m) me = dresser(m); make(); },
    step(dt) { const P = SW.player; if (P && P.mode === 'car' && P.vehicle && P.vehicle.driver === 'player') drove(P.vehicle, dt); },
    frame() { if (wornNow.paint || wornNow.livery) uTime.value = calm() ? 2.6 : SW.time % 3600; if (SW.state === 'play' && Lk.isOpen()) SW.game.pause(); }
  });
  if (navigator.webdriver) Lk._t = { OUTFIT: OUTFIT, HAT: HAT, PAINT: PAINT, LIVERY: LIVERY, HORN: HORN, HORNLOOK: HORNLOOK, EARNED: EARNED, ES: ES, DESC: DESC, cars: cars, run: run, flush: flush, worn: () => wornNow };
})();
