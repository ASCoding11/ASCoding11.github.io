/*
 * Wet Paint: the museum, built (WP.world). Takes the plan in js/map.js and makes it something to stand inside: floors,
 * walls, arched doorways, ceilings, skirting and cornices, windows, the pictures on the walls (js/art.js) with the light
 * on them, the soft shade where walls and furniture meet the floor, and the front and back of the building.
 * js/props.js then furnishes the rooms.
 *
 * THE VIEW IT IS BUILT FOR. The camera follows the player from behind at about head height, so every wall has both
 * sides, every room a ceiling, and pictures can hang on all four walls. A WALL is worked on from the front, as you
 * would look at it: `side` is n, s, w or e (which wall of the room), distances along it run from left to right, and
 * `frame(room, side)` turns that into museum metres. Ceilings only have an underside, so a camera above the building
 * looks straight in (tests and maps use that).
 *
 * WHAT IS DRAWN. Each room is a group of about five meshes: its walls, ceiling and pictures (one unlit mesh, one sheet
 * of art), its floor, its furniture (WP.kit), its glass and its light. see(camera) shows
 * only the rooms that can be seen from where the camera is: it starts in the camera's room and looks through each
 * doorway in turn, narrowing the view to the opening (a "portal" walk), so a full museum costs a few rooms.
 *
 *   var world = WP.world(scene)
 *   world.see(camera)              show what the camera can see (every frame); see(null) shows everything
 *   world.shown[id]                whether a room was in view, for anything else that lives in one
 *   world.pictures                 [{ id, x, z, nx, nz, y, w, room, face, dep, pl, sheet }]: where each work hangs and which way it faces (face, dep: how far the picture and its frame stand off the wall)
 *   world.ready([ids])            finish these rooms' pictures now; warm(id) paints one more work, nearest rooms first
 *   world.ceiling(x, z)            how high the camera may go there
 *   world.lift(n, dt)              fade out free-standing screen n (MAP.SCREENS; -1: none) and bring the others back; no dt, at once
 *   world.seen(p)                  is picture p being drawn? Anything hung on or round one asks this, not shown[], or it floats when its screen fades
 *   world.warm(id)                 paint one more picture somewhere, nearest rooms to `id` first; false when all are done
 */
(function () {
  'use strict';
  var WP = window.WP = window.WP || {}, T = THREE, PI = Math.PI, MAP = WP.MAP, PAL = MAP.PAL, ART = WP.ART, CELL = MAP.CELL, B = MAP.BUILDING;
  function lin(hex) { return new T.Color(hex).convertSRGBToLinear(); }
  // a palette colour made lighter or darker the way paint would be (in screen values), ready for a vertex
  var tones = {};
  function tone(hex, k) {
    var id = hex + Math.round(k * 100), c = tones[id]; if (c) return c; k = Math.round(k * 100) / 100;
    c = new T.Color(hex); c.r = Math.min(1, c.r * k); c.g = Math.min(1, c.g * k); c.b = Math.min(1, c.b * (k < 1 ? k + (1 - k) * 0.12 : k)); c.convertSRGBToLinear(); return (tones[id] = [c.r, c.g, c.b]);
  }
  function rng(seed) { return ART.rng(seed); }

  // ------------------------------------------------------------------ flat, unlit surfaces that share a room's sheet of art
  function Surf(sheet) { this.sheet = sheet; this.p = []; this.c = []; this.t = []; this.i = []; }
  // four corners, bottom left first and anticlockwise seen from the front. place: a work's place on the sheet (or none: plain
  // colour); sub: which part of it, [left, bottom, right, top] from 0 to 1
  Surf.prototype.quad = function (a, b, c, d, cols, place, sub) {
    var n = this.p.length / 3, q = [a, b, c, d], k, col, each = Array.isArray(cols[0]), s = sub || [0, 0, 1, 1];
    for (k = 0; k < 4; k++) { this.p.push(q[k][0], q[k][1], q[k][2]); col = each ? cols[k] : cols; this.c.push(col[0], col[1], col[2]); this.t.push([place || null, k === 0 || k === 3 ? s[0] : s[2], k < 2 ? s[1] : s[3]]); }
    this.i.push(n, n + 1, n + 2, n, n + 2, n + 3);
  };
  // the same, for a plain patch that has to face (nx, ny, nz) whichever way round its corners were given
  Surf.prototype.to = function (n, q, col) {
    var a = q[0], b = q[1], c = q[2], ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    var f = (uy * vz - uz * vy) * n[0] + (uz * vx - ux * vz) * n[1] + (ux * vy - uy * vx) * n[2];
    if (f >= 0) this.quad(q[0], q[1], q[2], q[3], col); else this.quad(q[1], q[0], q[3], q[2], Array.isArray(col[0]) ? [col[1], col[0], col[3], col[2]] : col);
  };
  Surf.prototype.geometry = function () {
    var g = new T.BufferGeometry(), sh = this.sheet.pack(), w = sh.whiteAt(), uv = new Float32Array(this.t.length * 2), k, t, c;
    for (k = 0; k < this.t.length; k++) { t = this.t[k]; if (!t[0]) { uv[k * 2] = w[0]; uv[k * 2 + 1] = w[1]; } else { c = sh.uv(t[0]); uv[k * 2] = c.u0 + (c.u1 - c.u0) * t[1]; uv[k * 2 + 1] = c.v0 + (c.v1 - c.v0) * t[2]; } }
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2));
    g.setIndex(this.p.length / 3 > 65535 ? new T.Uint32BufferAttribute(this.i, 1) : new T.Uint16BufferAttribute(this.i, 1));
    g.computeBoundingSphere(); return g;
  };

  // ------------------------------------------------------------------ floors: a small tiling drawing for each kind
  function hash(i, j) { var n = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return n - Math.floor(n); }
  function mixHex(a, b, t) { var A = new T.Color(a), B = new T.Color(b); A.lerp(B, t); return '#' + A.getHexString(); }
  function speckle(g, s, r, n, a) { for (var i = 0; i < n; i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,' + a + ')' : 'rgba(30,25,30,' + a + ')'; g.fillRect(r() * s, r() * s, 1 + r() * 2, 1 + r() * 2); } }
  var FLOORS = {
    herringbone: { m: 2, px: 512, c: PAL.woodA, draw: function (g, s, r) {
      var n = 8, cs = s / n, i, j, k, a, b;
      function brick(x, y, w, h, t) {
        g.fillStyle = mixHex(mixHex(PAL.woodA, PAL.woodB, t), PAL.woodC, hash(x + 3, y) * 0.5); g.fillRect(x, y, w, h);
        g.strokeStyle = 'rgba(70,40,20,.32)'; g.lineWidth = 2; g.strokeRect(x + 1, y + 1, w - 2, h - 2);
        g.fillStyle = 'rgba(70,40,20,.1)'; if (w > h) { g.fillRect(x + 6, y + h * 0.35, w - 12, 1.5); g.fillRect(x + 10, y + h * 0.68, w - 26, 1.5); } else { g.fillRect(x + w * 0.35, y + 6, 1.5, h - 12); g.fillRect(x + w * 0.68, y + 10, 1.5, h - 26); }
      }
      for (j = -1; j < n; j++) for (i = -1; i < n; i++) { k = (((i - j) % 4) + 4) % 4; a = i * cs; b = j * cs; if (k === 0) brick(a, b, 2 * cs, cs, hash(i, j)); else if (k === 3) brick(a, b, cs, 2 * cs, hash(i, j)); }
    } },
    plank: { m: 2, px: 512, c: PAL.woodC, draw: function (g, s, r) { planks(g, s, r, PAL.woodC, PAL.woodA); } },
    walnut: { m: 2, px: 512, c: PAL.walnutA, draw: function (g, s, r) { planks(g, s, r, PAL.walnutA, PAL.walnutB, PAL.walnutC); } },
    marble: { m: 2, px: 512, c: PAL.marbleA, draw: function (g, s, r) {
      var i, j, k, x, y;
      for (j = 0; j < 2; j++) for (i = 0; i < 2; i++) { g.fillStyle = (i + j) % 2 ? PAL.marbleB : PAL.marbleA; g.fillRect(i * s / 2, j * s / 2, s / 2, s / 2); }
      for (k = 0; k < 14; k++) { x = r() * s; y = r() * s; g.strokeStyle = k % 2 ? 'rgba(255,255,255,.35)' : 'rgba(120,125,130,.16)'; g.lineWidth = 1 + r() * 1.5; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + (r() - 0.5) * 120, y + (r() - 0.5) * 120, x + (r() - 0.5) * 160, y + (r() - 0.5) * 160, x + (r() - 0.5) * 220, y + (r() - 0.5) * 220); g.stroke(); }
      g.fillStyle = 'rgba(90,90,95,.3)'; g.fillRect(0, 0, s, 2); g.fillRect(0, s / 2 - 1, s, 2); g.fillRect(0, 0, 2, s); g.fillRect(s / 2 - 1, 0, 2, s);
    } },
    slab: { m: 3, px: 512, c: PAL.slabA, draw: function (g, s, r) {
      var xs = [0, s * 0.3, s * 0.68, s], ys = [0, s * 0.36, s * 0.62, s], i, j;
      for (j = 0; j < 3; j++) for (i = 0; i < 3; i++) { g.fillStyle = mixHex(PAL.slabA, PAL.slabB, hash(i * 3 + 1, j * 5)); g.fillRect(xs[i], ys[j], xs[i + 1] - xs[i], ys[j + 1] - ys[j]); g.strokeStyle = 'rgba(90,80,65,.4)'; g.lineWidth = 3; g.strokeRect(xs[i] + 0.5, ys[j] + 0.5, xs[i + 1] - xs[i], ys[j + 1] - ys[j]); }
      speckle(g, s, r, 500, 0.08);
    } },
    concrete: { m: 4, px: 256, c: PAL.concrete, draw: function (g, s, r) { g.fillStyle = PAL.concrete; g.fillRect(0, 0, s, s); speckle(g, s, r, 700, 0.06); g.fillStyle = 'rgba(60,60,60,.2)'; g.fillRect(0, 0, s, 1.5); g.fillRect(0, 0, 1.5, s); } },
    slate: { m: 2, px: 512, c: PAL.slateA, draw: function (g, s, r) {
      var i, j, q = s / 4; for (j = 0; j < 4; j++) for (i = 0; i < 4; i++) { g.fillStyle = mixHex(PAL.slateA, PAL.slateB, hash(i * 5 + 2, j * 3)); g.fillRect(i * q, j * q, q, q); }
      speckle(g, s, r, 500, 0.06); g.fillStyle = 'rgba(40,45,55,.35)'; for (i = 0; i < 4; i++) { g.fillRect(i * q, 0, 2.4, s); g.fillRect(0, i * q, s, 2.4); }
    } },
    terrazzo: { m: 2, px: 512, c: PAL.terrazzo, draw: function (g, s, r) {
      var cols = ['#d98a6a', '#6f9a94', '#dcb45a', '#8a7a86', '#b9ae9c', '#f8f4ea'], i, k, x, y, a, n, dx, dy; g.fillStyle = PAL.terrazzo; g.fillRect(0, 0, s, s);
      for (i = 0; i < 420; i++) { x = r() * s; y = r() * s; n = 3 + r() * 7; a = r() * 6.28; g.fillStyle = cols[Math.floor(r() * cols.length)]; g.globalAlpha = 0.8;
        for (dy = -1; dy <= 1; dy++) for (dx = -1; dx <= 1; dx++) { g.beginPath(); for (k = 0; k < 5; k++) g.lineTo(x + dx * s + Math.cos(a + k * 1.256) * n * (0.6 + hash(i, k) * 0.6), y + dy * s + Math.sin(a + k * 1.256) * n * (0.6 + hash(k, i) * 0.6)); g.closePath(); g.fill(); } }
      g.globalAlpha = 1; g.fillStyle = PAL.brassLight; g.fillRect(0, 0, s, 2.5); g.fillRect(0, 0, 2.5, s);
    } },
    moss: { m: 1, px: 256, c: PAL.mossA, draw: function (g, s, r) { carpet(g, s, r, PAL.mossA, PAL.mossB); } },
    carpet: { m: 1, px: 256, c: PAL.carpetA, draw: function (g, s, r) { carpet(g, s, r, PAL.carpetA, PAL.carpetB); } },
    carpet2: { m: 1, px: 256, c: PAL.carpetC, draw: function (g, s, r) { carpet(g, s, r, PAL.carpetC, mixHex(PAL.carpetC, '#ffffff', 0.16)); } },
    tile: { m: 1, px: 256, c: PAL.tileA, draw: function (g, s, r) { var i, j, q = s / 4; for (j = 0; j < 4; j++) for (i = 0; i < 4; i++) { g.fillStyle = (i + j) % 2 ? PAL.tileB : PAL.tileA; g.fillRect(i * q, j * q, q, q); } g.fillStyle = 'rgba(70,80,70,.28)'; for (i = 0; i < 4; i++) { g.fillRect(i * q, 0, 1.6, s); g.fillRect(0, i * q, s, 1.6); } } },
    lino: { m: 2, px: 256, c: PAL.lino, draw: function (g, s, r) { g.fillStyle = PAL.lino; g.fillRect(0, 0, s, s); speckle(g, s, r, 900, 0.07); } },
    tarmac: { m: 4, px: 256, c: PAL.tarmac, draw: function (g, s, r) { g.fillStyle = PAL.tarmac; g.fillRect(0, 0, s, s); speckle(g, s, r, 1600, 0.09); } },
    paving: { m: 2, px: 256, c: PAL.paving, draw: function (g, s, r) {
      var j, i, q = s / 4; for (j = 0; j < 4; j++) for (i = -1; i < 2; i++) { var x = (i + (j % 2) * 0.5) * s / 2; g.fillStyle = mixHex(PAL.paving, PAL.slabB, hash(i + 2, j) * 0.7); g.fillRect(x, j * q, s / 2, q); g.strokeStyle = 'rgba(90,80,65,.35)'; g.lineWidth = 2; g.strokeRect(x + 0.5, j * q + 0.5, s / 2, q); }
    } }
  };
  function planks(g, s, r, A, B, C) {
    var n = 8, hgt = s / n, j, x, x0, w, k = 0, ink = C ? 'rgba(35,18,12,' : 'rgba(70,40,20,';
    function board(x, j, w, col) { g.fillStyle = col; g.fillRect(x, j * hgt, w, hgt); g.fillStyle = ink + '.32)'; g.fillRect(x, j * hgt, 2, hgt); g.fillStyle = ink + '.1)'; g.fillRect(x + 8, j * hgt + hgt * 0.4, w - 20, 1.5); g.fillRect(x + 14, j * hgt + hgt * 0.7, w - 44, 1.5); }
    for (j = 0; j < n; j++) {
      x = x0 = -r() * s * 0.4;                                                    // each row wraps: what runs off the right comes back on the left
      while (x < x0 + s) { w = s * (0.3 + r() * 0.3); if (x + w > x0 + s - s * 0.12) w = x0 + s - x; var c = mixHex(A, B, hash(k++, j)); if (C && hash(j, k) > 0.7) c = mixHex(c, C, 0.6); board(x, j, w, c); if (x < 0) board(x + s, j, w, c); x += w; }
      g.fillStyle = ink + '.32)'; g.fillRect(0, j * hgt, s, 2);
    }
  }
  function carpet(g, s, r, a, b) {
    var i, j, q = s / 4; g.fillStyle = a; g.fillRect(0, 0, s, s); g.fillStyle = b;
    for (j = 0; j <= 4; j++) for (i = 0; i <= 4; i++) { diamond(i * q, j * q, q * 0.2); diamond(i * q + q / 2, j * q + q / 2, q * 0.1); }
    function diamond(x, y, d) { g.beginPath(); g.moveTo(x, y - d); g.lineTo(x + d, y); g.lineTo(x, y + d); g.lineTo(x - d, y); g.closePath(); g.fill(); }
    speckle(g, s, r, 300, 0.04);
  }
  var TINT = {  dock: 0.96, stores: 0.9, security: 0.97, staff: 1.03, corridor: 0.93, hall: 1.0, court: 0.97 };
  function floorTexture(kind) {
    var F = FLOORS[kind], c = document.createElement('canvas'); c.width = c.height = F.px; F.draw(c.getContext('2d'), F.px, rng(kind.length * 97 + kind.charCodeAt(0)));
    var t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t;
  }

  // ------------------------------------------------------------------ shade: where walls and furniture meet the floor
  function chamfer(d, w, h) {
    var x, y, k, v, b = 1.4142;
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) { k = y * w + x; v = d[k]; if (x > 0) v = Math.min(v, d[k - 1] + 1); if (y > 0) { v = Math.min(v, d[k - w] + 1); if (x > 0) v = Math.min(v, d[k - w - 1] + b); if (x < w - 1) v = Math.min(v, d[k - w + 1] + b); } d[k] = v; }
    for (y = h - 1; y >= 0; y--) for (x = w - 1; x >= 0; x--) { k = y * w + x; v = d[k]; if (x < w - 1) v = Math.min(v, d[k + 1] + 1); if (y < h - 1) { v = Math.min(v, d[k + w] + 1); if (x < w - 1) v = Math.min(v, d[k + w + 1] + b); if (x > 0) v = Math.min(v, d[k + w - 1] + b); } d[k] = v; }
  }
  function sm(t) { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); }
  var DIM = { jewel: 0.26, reading: 0.1, stores: 0.1, dock: 0.06, corridor: 0.05, security: 0.12 };      // rooms kept darker than the rest
  function shadeTexture(pools) {
    var S = 4, w = MAP.W * S, h = MAP.D * S, n = w * h, dw = new Float32Array(n), dp = new Float32Array(n), i, j, c, k, kd, a, b, BIG = 1e6;
    for (j = 0; j < h; j++) for (i = 0; i < w; i++) { c = (j >> 2) * MAP.W + (i >> 2); k = j * w + i; dw[k] = MAP.kind[c] === 1 ? 0 : BIG; dp[k] = MAP.prop[c] ? 0 : BIG; }
    chamfer(dw, w, h); chamfer(dp, w, h);
    var cv = document.createElement('canvas'); cv.width = w; cv.height = h; var g = cv.getContext('2d'), img = g.createImageData(w, h), d = img.data, PXM = S / CELL;
    for (j = 0; j < h; j++) for (i = 0; i < w; i++) {
      c = (j >> 2) * MAP.W + (i >> 2); k = j * w + i; kd = MAP.kind[c];
      a = 0.36 * Math.pow(1 - sm(dw[k] / (0.95 * PXM)), 2); b = 0.3 * (1 - sm(dp[k] / (0.42 * PXM)));
      a = 1 - (1 - a) * (1 - b);
      if (kd >= 2) a = 1 - (1 - a) * (1 - (DIM[MAP.ROOMS[kd - 2].id] || 0));
      d[k * 4] = 35; d[k * 4 + 1] = 27; d[k * 4 + 2] = 40; d[k * 4 + 3] = Math.round(a * 255);
    }
    g.putImageData(img, 0, 0);
    function px(x) { return (x - MAP.x0) * PXM; } function pz(z) { return (z - MAP.z0) * PXM; }
    pools.forEach(function (p) {                    // light let in from above: a soft-edged patch of warm white
      var s, steps = 6, f = (p.f || 0.5) * PXM;
      if (p.r) for (s = 0; s < steps; s++) { g.fillStyle = 'rgba(255,246,222,' + (p.a / steps) + ')'; var q = f * (1 - s / steps); g.beginPath(); g.ellipse(px(p.x), pz(p.z), px(p.x + p.r) - px(p.x) + q, pz(p.z + p.r) - pz(p.z) + q, 0, 0, Math.PI * 2); g.fill(); }
      else for (s = 0; s < steps; s++) { g.fillStyle = 'rgba(255,246,222,' + (p.a / steps) + ')'; var e = f * (1 - s / steps); g.fillRect(px(p.b[0]) - e, pz(p.b[1]) - e, px(p.b[2]) - px(p.b[0]) + 2 * e, pz(p.b[3]) - pz(p.b[1]) + 2 * e); }
    });
    var t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.generateMipmaps = false; t.minFilter = T.LinearFilter; return t;
  }

  // ------------------------------------------------------------------ light: soft patches laid over walls and floors
  // one small picture: left half, the light a lamp throws down a wall; top right, a round pool; bottom right, sun through a window
  function glowTexture() {
    var S = 256, c = document.createElement('canvas'), g, img, d, i, j, u, v, e, a, k; c.width = S * 2; c.height = S * 2; g = c.getContext('2d'); img = g.createImageData(S * 2, S * 2); d = img.data;
    for (j = 0; j < S * 2; j++) for (i = 0; i < S * 2; i++) {
      if (i < S) { u = Math.abs((i + 0.5) / S * 2 - 1); v = (j + 0.5) / (S * 2); e = u / (0.3 + 0.66 * Math.sqrt(v)); a = (1 - sm(e)) * sm(v * 9) * (1 - sm((v - 0.25) / 0.75)); }
      else if (j < S) { u = (i - S + 0.5) / S * 2 - 1; v = (j + 0.5) / S * 2 - 1; a = Math.pow(1 - sm(Math.sqrt(u * u + v * v)), 1.3); }
      else { u = (i - S + 0.5) / S; v = (j - S + 0.5) / S; e = Math.min(sm((u - 0.04) * 14), sm((0.96 - u) * 14), sm((v - 0.04) * 14), sm((0.96 - v) * 10)); a = e * (1 - v * 0.55); if (Math.abs(u - 0.5) < 0.035 || Math.abs(v - 0.36) < 0.03 || Math.abs(v - 0.68) < 0.03) a *= 0.25; }
      k = (j * S * 2 + i) * 4; a = Math.round(a * 255); d[k] = d[k + 1] = d[k + 2] = a; d[k + 3] = 255;
    }
    g.putImageData(img, 0, 0); var t = new T.CanvasTexture(c); return t;                 // straight values, not a picture: no colour conversion
  }
  var GLOW = { wash: [0.002, 0.002, 0.498, 0.998], pool: [0.502, 0.502, 0.998, 0.998], sun: [0.502, 0.002, 0.998, 0.498] };
  // light is laid over what is under it as a screen (glowMat, below: it can near white but never pass it); rooms with a pale floor or pale walls still take less
  var FLOORGLOW = { cafe: 0.75, shop: 0.7, modern: 0.6, hall: 0.8, cloak: 0.8, court: 0.6, antiq: 0.8, corridor: 0.5, dock: 0.5, stores: 0.5, security: 0.6, studio: 0.6, staff: 0.6 }, WALLGLOW = { modern: 0.5, hall: 0.75, court: 0.75, studio: 0.4 };
  function Glow(id) { this.floor = FLOORGLOW[id] || 1; this.wall = WALLGLOW[id] || 1; this.p = []; this.c = []; this.uv = []; this.i = []; }
  Glow.prototype.quad = function (kind, q, hex, k) {
    if (kind !== 'wash') k *= this.floor; else k *= this.wall;
    var u = GLOW[kind], c = lin(hex || '#ffe9c4'), n = this.p.length / 3, uv = [u[0], u[1], u[2], u[1], u[2], u[3], u[0], u[3]], i;
    for (i = 0; i < 4; i++) { this.p.push(q[i][0], q[i][1], q[i][2]); this.c.push(c.r * k, c.g * k, c.b * k); this.uv.push(uv[i * 2], uv[i * 2 + 1]); }
    this.i.push(n, n + 1, n + 2, n, n + 2, n + 3);
  };

  // ------------------------------------------------------------------ how each room is finished
  // paper: wallpaper; dado: a different lower wall, h high; skirt, cornice, rail (for hanging pictures), door (its casing) and
  // ceil: colours; lamp: how pictures are lit ('arm': a brass light on the frame; 'track': spots on the ceiling); tint: the light on the furniture
  var trimWhite = '#f1eadb', brass = '#c79a3a', oak = '#6b4a34';
  var STYLE = {
    hall:     { skirt: '#cfc4ad', skirtH: 0.24, cornice: '#f4ecdc', rail: '#e2d6bf', door: '#efe6d4', ceil: '#f3ecdf', lamp: 'arm' },
    cloak:    { skirt: '#8f7a5e', cornice: '#efe6d4', door: '#e2d3b8', ceil: '#f1e9da', dado: { h: 1.0, col: '#c9b48f', cap: '#a98a5e' } },
    cafe:     { skirt: '#7f9a94', cornice: '#f1eadb', door: '#f1eadb', ceil: '#f4efe2', dado: { h: 1.3, col: '#f3efe4', paper: 'walltile', cap: '#7f9a94' }, lamp: 'arm' },
    shop:     { skirt: '#b98a4e', cornice: '#f6efdf', door: '#f1e6cc', ceil: '#f8f1e2', lamp: 'track' },
    reading:  { skirt: oak, skirtH: 0.2, cornice: oak, rail: oak, door: oak, ceil: '#d9cdb2', paper: 'stripe', dado: { h: 0.9, col: '#7a563c', cap: '#5b3f2c' }, lamp: 'arm' },
    grand:    { skirt: '#e6dcc6', skirtH: 0.26, cornice: trimWhite, rail: brass, door: trimWhite, ceil: '#efe8d8', paper: 'ogee', dado: { h: 0.5, col: '#3f6963', cap: '#c9b98f' }, lamp: 'arm' },
    portrait: { skirt: '#e9dccb', skirtH: 0.24, cornice: trimWhite, rail: brass, door: trimWhite, ceil: '#f0e6da', paper: 'damask', dado: { h: 0.5, col: '#a8756f', cap: '#e9dccb' }, lamp: 'arm' },
    land:     { skirt: '#f1eadb', skirtH: 0.2, cornice: '#f4f1e8', rail: '#f1eadb', door: '#f4f1e8', ceil: '#e4edf0', lamp: 'arm' },
    court:    { skirt: '#b9ae98', skirtH: 0.3, cornice: '#ece4d2', door: '#efe7d6', ceil: '#ece5d6' },
    antiq:    { skirt: '#b08a4a', skirtH: 0.2, cornice: '#c9a25a', door: '#e6d3a6', ceil: '#ecdcb4', dado: { h: 0.7, col: '#b98f4a', cap: '#9a7434' }, lamp: 'track' },
    modern:   { skirt: '#dcd8ce', skirtH: 0.08, door: null, ceil: '#e9e6de', lamp: 'track' },
    jewel:    { skirt: '#2c2a3e', skirtH: 0.2, cornice: '#2c2a3e', rail: brass, door: '#b8892f', ceil: '#2f3350', paper: 'diamond2', lamp: 'arm', tint: '#d9d2ea' },
    corridor: { skirt: '#6d6a64', skirtH: 0.12, door: '#7d8a8c', ceil: '#e4e1d8', dado: { h: 1.05, col: '#9fb0ac', cap: '#6f8480' } },
    dock:     { skirt: '#6d6a64', skirtH: 0.12, door: '#7d8a8c', ceil: '#c9c5ba', dado: { h: 1.2, col: '#b3ada0' } },
    stores:   { skirt: '#6d6a64', skirtH: 0.12, door: '#7d8a8c', ceil: '#c9c5ba' },
    security: { skirt: '#6d6a64', skirtH: 0.12, door: '#7d8a8c', ceil: '#dcd9cf', dado: { h: 1.0, col: '#8d97a3', cap: '#6d7783' } },
    studio:   { skirt: '#cfcabd', skirtH: 0.12, door: '#7d8a8c', ceil: '#f4f2ea' },
    staff:    { skirt: '#8a9a78', skirtH: 0.12, door: '#7d8a8c', ceil: '#efece2', dado: { h: 1.0, col: '#98a884', cap: '#7c8c68' } }
  };
  var TURN = { n: 0, s: PI, w: PI / 2, e: -PI / 2 }, SHINE = { n: 1, s: 0.95, w: 0.97, e: 0.92 };
  // a wall seen from its front: (ox, oz) its left end, (dx, dz) towards its right, (nx, nz) out of it, L its length
  function frameOf(r, side) {
    if (side === 'n') return { ox: r[0], oz: r[1], dx: 1, dz: 0, nx: 0, nz: 1, L: r[2] - r[0], ry: 0, side: side };
    if (side === 's') return { ox: r[2], oz: r[3], dx: -1, dz: 0, nx: 0, nz: -1, L: r[2] - r[0], ry: PI, side: side };
    if (side === 'w') return { ox: r[0], oz: r[3], dx: 0, dz: -1, nx: 1, nz: 0, L: r[3] - r[1], ry: PI / 2, side: side };
    return { ox: r[2], oz: r[1], dx: 0, dz: 1, nx: -1, nz: 0, L: r[3] - r[1], ry: -PI / 2, side: side };
  }
  function on(F, a, y, o) { return [F.ox + F.dx * a + F.nx * o, y, F.oz + F.dz * a + F.nz * o]; }        // a point a along the wall, y up, o out from it
  function along(F, u) { return F.dx ? (u - F.ox) * F.dx : (u - F.oz) * F.dz; }                               // from an x (or z) in the museum to a distance along the wall
  function cuts(list, L) { list = list.filter(function (v) { return v >= -1e-6 && v <= L + 1e-6; }).sort(function (a, b) { return a - b; }); return list.filter(function (v, i) { return i === 0 || v - list[i - 1] > 1e-4; }); }
  function archY(d, t) { return d.top + (d.rise ? d.rise * Math.sqrt(Math.max(0, 1 - (2 * t - 1) * (2 * t - 1))) : 0); }      // how high a doorway is, t of the way across it
  var ARC = 14;

  WP.world = function (scene) {
    var rooms = {}, pictures = [], pools = [], stats = { tris: 0, meshes: 0, wallTris: 0, propTris: 0 };
    function roomFor(id) {
      if (rooms[id]) return rooms[id];
      var sh = ART.sheet(id), o = rooms[id] = { id: id, R: MAP.room[id] || null, sheet: sh, S: new Surf(sh), kit: WP.kit(), glass: WP.kit(), glow: new Glow(id), floor: { p: [], uv: [], c: [], i: [] }, style: STYLE[id] || {}, group: new T.Group(), from: 0 };
      o.group.name = 'room-' + id; return o;
    }

    // ---- floors
    function floorQuad(o, room, r) {
      var F = FLOORS[room.floor], f = o.floor, n = f.p.length / 3, t = TINT[room.id] || 1, k;
      f.p.push(r[0], 0, r[3], r[2], 0, r[3], r[2], 0, r[1], r[0], 0, r[1]);
      f.uv.push(r[0] / F.m, -r[3] / F.m, r[2] / F.m, -r[3] / F.m, r[2] / F.m, -r[1] / F.m, r[0] / F.m, -r[1] / F.m);
      for (k = 0; k < 4; k++) f.c.push(t, t, t);
      f.i.push(n, n + 1, n + 2, n, n + 2, n + 3);
    }
    MAP.ROOMS.forEach(function (R) { floorQuad(roomFor(R.id), R, R.r); });
    MAP.DOORS.forEach(function (d) { if (d.r) floorQuad(roomFor(d.a), MAP.room[d.a], d.r); });

    // ---- walls
    // wall(o, F, H, opts): the wall F of a room, H high. ops: the openings in it, [{ a0, a1, d }]; shade darkens towards corners
    function wall(o, F, H, hex, st, ops, out) {
      var S = o.S, L = F.L, paper = st.paper ? o.sheet.use(st.paper) : null, dado = st.dado, dp = dado && dado.paper ? o.sheet.use(dado.paper) : null, dh = dado ? dado.h : 0, A = [0, 0.55, L - 0.55, L], Y = [0, 0.4, H - 0.6, H], i, j, k, q;
      if (dado) Y.push(dh);
      if (paper || dp) { for (i = 1; i < L; i++) A.push(i); for (i = 1; i < H; i++) if (paper || i < dh) Y.push(i); }
      ops.forEach(function (op) { A.push(op.a0, op.a1); if (op.d.rise) for (k = 1; k < ARC; k++) A.push(op.a0 + (op.a1 - op.a0) * k / ARC); });
      A = cuts(A, L); Y = cuts(Y, H);
      function lum(a, y) { var c = Math.min(a, L - a), e = out ? 1 : 0.88 + 0.12 * Math.min(1, c / 0.55), v = y < 0.4 ? 0.86 + 0.14 * y / 0.4 : y > H - 0.6 ? 1 - 0.1 * (y - H + 0.6) / 0.6 : 1; return SHINE[F.side] * e * v; }
      function cell(a, b, ya, yb, y1) {        // ya, yb: the bottom at its left and right; y1: the top
        var m = (Math.max(ya, yb) + y1) / 2, low = dado && m < dh, h = low ? dado.col : hex, pl = low ? dp : paper, ia = Math.floor(a + 1e-4), iy = Math.floor(Math.min(ya, yb) + 1e-4), n = S.t.length;
        S.quad(on(F, a, ya, 0), on(F, b, yb, 0), on(F, b, y1, 0), on(F, a, y1, 0), [tone(h, lum(a, ya)), tone(h, lum(b, yb)), tone(h, lum(b, y1)), tone(h, lum(a, y1))], pl, pl ? [a - ia, ya - iy, b - ia, y1 - iy] : null);
        if (pl && ya !== yb) S.t[n + 1][2] = yb - iy;
      }
      for (i = 0; i < A.length - 1; i++) {
        var a = A[i], b = A[i + 1], mid = (a + b) / 2, op = null; for (k = 0; k < ops.length; k++) if (mid > ops[k].a0 && mid < ops[k].a1) op = ops[k];
        if (!op) { for (j = 0; j < Y.length - 1; j++) cell(a, b, Y[j], Y[j], Y[j + 1]); continue; }
        var w = op.a1 - op.a0, ya = archY(op.d, (a - op.a0) / w), yb = archY(op.d, (b - op.a0) / w), top = op.d.top + op.d.rise, first = true;
        for (j = 0; j < Y.length; j++) { if (Y[j] < top + 0.08) continue; if (first) { cell(a, b, ya, yb, Y[j]); first = false; } else cell(a, b, Y[j - 1], Y[j - 1], Y[j]); }
      }
    }
    // the woodwork (or plaster) along a wall: skirting, dado cap, picture rail, cornice, and the casing of each doorway
    function trims(o, F, H, st, ops) {
      var K = o.kit, L = F.L, edge = 0.13, runs = [], x = 0; K.push(F.ox, 0, F.oz, F.ry); 
      ops.slice().sort(function (p, q) { return p.a0 - q.a0; }).forEach(function (op) { runs.push([x, op.a0 - (st.door ? edge : 0)]); x = op.a1 + (st.door ? edge : 0); }); runs.push([x, L]);
      runs.forEach(function (r) {
        var w = r[1] - r[0], c = (r[0] + r[1]) / 2, h = st.skirtH || 0.18; if (w < 0.02) return;
        if (st.skirt) { K.box(c, 0, 0.02, w, h, 0.04, st.skirt, { skip: 'bn' }); if (h > 0.18) K.box(c, h, 0.013, w, 0.035, 0.026, st.skirt, { skip: 'bn' }); }
        if (st.dado && st.dado.cap) K.box(c, st.dado.h - 0.03, 0.022, w, 0.06, 0.044, st.dado.cap, { skip: 'n' });
      });
      if (st.cornice) { K.box(L / 2, H - 0.1, 0.07, L, 0.1, 0.14, st.cornice, { skip: 'tn' }); K.box(L / 2, H - 0.2, 0.035, L, 0.1, 0.07, st.cornice, { skip: 'tn' }); }
      if (st.rail) K.box(L / 2, H - 0.62, 0.016, L, 0.045, 0.032, st.rail, { skip: 'n' });
      ops.forEach(function (op) {
        var d = op.d, w = op.a1 - op.a0, c = (op.a0 + op.a1) / 2, k, col = st.door; if (!col) return;
        [op.a0 - edge / 2, op.a1 + edge / 2].forEach(function (a) { K.box(a, 0, 0.03, edge, d.top + (d.rise ? 0.02 : 0), 0.06, col, { skip: 'n' }); K.box(a, 0, 0.04, edge + 0.04, 0.26, 0.08, col, { skip: 'n' }); });
        if (!d.rise) { K.box(c, d.top, 0.03, w + 2 * edge, edge, 0.06, col, { skip: 'n' }); return; }
        [op.a0 - edge / 2, op.a1 + edge / 2].forEach(function (a) { K.box(a, d.top - 0.05, 0.045, edge + 0.07, 0.1, 0.09, col, { skip: 'n' }); });
        var rx = w / 2 + edge / 2, ry = d.rise + edge / 2;
        for (k = 0; k < ARC; k++) {
          var t0 = PI - PI * k / ARC, t1 = PI - PI * (k + 1) / ARC, x0 = c + Math.cos(t0) * rx, y0 = d.top + Math.sin(t0) * ry, x1 = c + Math.cos(t1) * rx, y1 = d.top + Math.sin(t1) * ry, len = Math.sqrt((x1 - x0) * (x1 - x0) + (y1 - y0) * (y1 - y0));
          K.box((x0 + x1) / 2, (y0 + y1) / 2 - edge / 2, 0.03, len + 0.025, edge, 0.06, col, { rz: Math.atan2(y1 - y0, x1 - x0), skip: 'new' });
        }
        K.box(c, d.top + d.rise - 0.04, 0.05, 0.2, 0.26, 0.1, col, { skip: 'n' });                       // the keystone
      });
      K.pop();
    }
    function opsOn(R, F) {                     // the doorways in one wall of a room, as distances along it
      var out = [];
      R.doors.forEach(function (d) {
        if (!d.r) return; var dx = d.x, dz = d.z, r = R.r, side = dz < r[1] ? 'n' : dz > r[3] ? 's' : dx < r[0] ? 'w' : 'e'; if (side !== F.side) return;
        var a = along(F, d.at[0]), b = along(F, d.at[1]); out.push({ a0: Math.min(a, b), a1: Math.max(a, b), d: d });
      });
      return out;
    }
    MAP.ROOMS.forEach(function (R) {
      if (R.out) return;
      var o = roomFor(R.id), st = o.style, r = R.r, H = R.h;
      ['n', 's', 'w', 'e'].forEach(function (side) { var F = frameOf(r, side), ops = opsOn(R, F); wall(o, F, H, PAL[R.wall], st, ops); trims(o, F, H, st, ops); });
      // the ceiling, darker towards the walls
      var X = cuts([r[0], r[0] + 1.1, r[2] - 1.1, r[2]], 1e9), Z = cuts([r[1], r[1] + 1.1, r[3] - 1.1, r[3]], 1e9), i, j;
      function cl(x, z) { return tone(st.ceil, x <= r[0] || x >= r[2] || z <= r[1] || z >= r[3] ? 0.84 : 0.97); }
      for (j = 0; j < Z.length - 1; j++) for (i = 0; i < X.length - 1; i++) o.S.quad([X[i], H, Z[j]], [X[i + 1], H, Z[j]], [X[i + 1], H, Z[j + 1]], [X[i], H, Z[j + 1]], [cl(X[i], Z[j]), cl(X[i + 1], Z[j]), cl(X[i + 1], Z[j + 1]), cl(X[i], Z[j + 1])]);
    });
    // the thickness of the wall inside each doorway: two sides, the underside, and a strip across the floor
    MAP.DOORS.forEach(function (d) {
      if (!d.r) return;
      var o = roomFor(d.a), r = d.r, S = o.S, hex = (STYLE[d.a] || STYLE[d.b] || {}).door || '#e4e0d6', k, ew = d.ew, a0 = d.at[0], a1 = d.at[1], b0 = ew ? r[1] : r[0], b1 = ew ? r[3] : r[2];
      if (d.name === 'shutter') hex = '#8d979c';
      function P(a, y, b) { return ew ? [a, y, b] : [b, y, a]; }
      function N(n) { return ew ? [n, 0, 0] : [0, 0, n]; }
      S.to(N(1), [P(a0, 0, b0), P(a0, 0, b1), P(a0, d.top, b1), P(a0, d.top, b0)], tone(hex, 0.84)); S.to(N(-1), [P(a1, 0, b0), P(a1, 0, b1), P(a1, d.top, b1), P(a1, d.top, b0)], tone(hex, 0.78));
      var n = d.rise ? ARC : 1; for (k = 0; k < n; k++) { var t0 = k / n, t1 = (k + 1) / n, pa = a0 + d.w * t0, pb = a0 + d.w * t1; S.to([0, -1, 0], [P(pa, archY(d, t0), b0), P(pb, archY(d, t1), b0), P(pb, archY(d, t1), b1), P(pa, archY(d, t0), b1)], tone(hex, 0.7)); }
      o.kit.box((r[0] + r[2]) / 2, 0.001, (r[1] + r[3]) / 2, ew ? d.w : 0.25, 0.008, ew ? 0.25 : d.w, d.staff ? '#8e9499' : '#c3b79f', { skip: 'b' }); 
    });
    // the free-standing screens: both faces, both ends, and a cap
    MAP.SCREENS.forEach(function (sc, n) {
      var o = roomFor(sc.room), r = sc.r, h = sc.h, hex = PAL[sc.wall]; sc.n = n;
      sc.faces = { s: { ox: r[0], oz: r[3], dx: 1, dz: 0, nx: 0, nz: 1, L: r[2] - r[0], ry: 0, side: 'n', room: sc.room, screen: sc }, n: { ox: r[2], oz: r[1], dx: -1, dz: 0, nx: 0, nz: -1, L: r[2] - r[0], ry: PI, side: 's', room: sc.room, screen: sc } };
      [sc.faces.s, sc.faces.n, { ox: r[0], oz: r[1], dx: 0, dz: 1, nx: -1, nz: 0, L: r[3] - r[1], ry: -PI / 2, side: 'e' }, { ox: r[2], oz: r[3], dx: 0, dz: -1, nx: 1, nz: 0, L: r[3] - r[1], ry: PI / 2, side: 'w' }].forEach(function (F) { wall(o, F, h, hex, {}, [], true); });
      var K = o.kit; K.box((r[0] + r[2]) / 2, h, (r[1] + r[3]) / 2, r[2] - r[0] + 0.08, 0.06, 0.33, '#e6dcc6'); K.box((r[0] + r[2]) / 2, 0, (r[1] + r[3]) / 2, r[2] - r[0] + 0.06, 0.14, 0.31, '#cfc4ad', { skip: 'b' }); 
    });

    // ---- things on walls
    function wallOf(roomId, side) { return typeof side === 'object' ? side : frameOf(MAP.room[roomId].r, side || 'n'); }
    // hang(room, id, u, y, side): a work with its middle at u (an x on a north or south wall, a z on the others) and y up.
    // side: n, s, w, e, or one face of a free-standing screen (MAP.SCREENS[i].faces.n)
    var FR = { gold: [0.1, 0.075, ART.C.gold], wood: [0.08, 0.06, ART.C.wood], black: [0.04, 0.05, '#201c22'], white: [0.04, 0.05, '#f2efe8'], stone: [0.07, 0.06, ART.C.stone], board: [0.07, 0.05, ART.C.wood], none: [0, 0.02, '#d8d0c0'], bare: [0, 0.035, '#e9e2d2'] };
    function hang(roomId, id, u, y, side, opt) {
      var o = roomFor(roomId), S = o.S, F = wallOf(roomId, side), a = along(F, u), pl = o.sheet.use(id), d = pl.def, f = FR[d.frame || 'none'], fw = f[0], dep = f[1], col = f[2], w = d.w / 2, h = d.h / 2; opt = opt || {};
      if (y === undefined) y = 1.5;
      var X0 = a - w - fw, X1 = a + w + fw, Y0 = y - h - fw, Y1 = y + h + fw, x0 = a - w, x1 = a + w, y0 = y - h, y1 = y + h, hex = PAL[MAP.room[roomId].wall], k = opt.dim ? 0.85 : 1;
      function flat(p0, q0, p1, q1, z, c, pic) { S.quad(on(F, p0, q0, z), on(F, p1, q0, z), on(F, p1, q1, z), on(F, p0, q1, z), c, pic); }
      flat(X0 + 0.05, Y0 - 0.09, X1 + 0.05, Y1 - 0.06, 0.003, tone(F.screen ? PAL[F.screen.wall] : hex, 0.76));                        // its shadow
      S.quad(on(F, X0, Y1, dep), on(F, X1, Y1, dep), on(F, X1, Y1, 0), on(F, X0, Y1, 0), tone(col, 1.12)); S.quad(on(F, X0, Y0, 0), on(F, X1, Y0, 0), on(F, X1, Y0, dep), on(F, X0, Y0, dep), tone(col, 0.55));
      S.quad(on(F, X0, Y0, 0), on(F, X0, Y0, dep), on(F, X0, Y1, dep), on(F, X0, Y1, 0), tone(col, 0.82)); S.quad(on(F, X1, Y0, dep), on(F, X1, Y0, 0), on(F, X1, Y1, 0), on(F, X1, Y1, dep), tone(col, 0.72));
      if (fw) {                                                       // a moulded frame: a flat outer band, then a slope down to the picture
        var m = d.frame === 'gold' ? 0.45 : d.frame === 'wood' ? 0.4 : 0.8, mx = fw * (1 - m), zi = d.frame === 'black' || d.frame === 'white' ? dep * 0.55 : dep * 0.35, a0 = X0 + mx, a1 = X1 - mx, b0 = Y0 + mx, b1 = Y1 - mx;
        flat(X0, Y0, X1, b0, dep, tone(col, 0.94)); flat(X0, b1, X1, Y1, dep, tone(col, 1.06)); flat(X0, b0, a0, b1, dep, tone(col, 1)); flat(a1, b0, X1, b1, dep, tone(col, 0.97));
        S.quad(on(F, a0, b1, dep), on(F, x0, y1, zi), on(F, x1, y1, zi), on(F, a1, b1, dep), tone(col, 0.66)); S.quad(on(F, a0, b0, dep), on(F, a1, b0, dep), on(F, x1, y0, zi), on(F, x0, y0, zi), tone(col, 1.2));
        S.quad(on(F, a0, b0, dep), on(F, x0, y0, zi), on(F, x0, y1, zi), on(F, a0, b1, dep), tone(col, 0.78)); S.quad(on(F, a1, b1, dep), on(F, x1, y1, zi), on(F, x1, y0, zi), on(F, a1, b0, dep), tone(col, 1.1));
        flat(x0, y0, x1, y1, zi, [k, k, k], pl);
      } else flat(x0, y0, x1, y1, dep, [k, k, k], pl);
      if (d.title) {                                                  // the label under it, and the light on it
        var tl = o.sheet.use('tag-' + id), tw = tl.def.w / 2, th = tl.def.h / 2, ty = Y0 - 0.1 - th;
        flat(a - tw + 0.012, ty - th - 0.018, a + tw + 0.012, ty + th - 0.008, 0.01, tone(F.screen ? PAL[F.screen.wall] : hex, 0.8)); flat(a - tw, ty - th, a + tw, ty + th, 0.018, [1, 1, 1], tl);
        if (!opt.unlit) {
          var gw = w + fw + 0.55, gt = Y1 + (F.screen ? 0.12 : 0.55), gb = Math.max(0.05, Y0 - 0.55); if (F.screen) gt = Math.min(gt, F.screen.h);
          var g0 = a - gw, g1 = a + gw; if (F.screen) { g0 = Math.max(g0, 0); g1 = Math.min(g1, F.L); }                                 // no light past the end of a screen: there is no wall there
          o.glow.quad('wash', [on(F, g0, gb, 0.009), on(F, g1, gb, 0.009), on(F, g1, gt, 0.009), on(F, g0, gt, 0.009)], '#ffdc9c', 0.34);
          o.glow.quad('pool', [on(F, a - gw * 0.9, 0.034, 1.9), on(F, a + gw * 0.9, 0.034, 1.9), on(F, a + gw * 0.9, 0.034, 0.1), on(F, a - gw * 0.9, 0.034, 0.1)], '#ffcf86', 0.18);
          var K = o.kit, lamp = F.screen ? 'arm' : o.style.lamp, lw = Math.min(0.9, d.w * 0.42), H = MAP.room[roomId].h, xi;
          K.push(F.ox, 0, F.oz, F.ry); 
          if (lamp === 'arm') { K.bar(a, Y1 + 0.02, 0.02, a, Y1 + 0.12, 0.17, 0.012, brass, 5); K.bar(a - lw / 2, Y1 + 0.13, 0.18, a + lw / 2, Y1 + 0.13, 0.18, 0.026, brass, 8); }
          else if (lamp === 'track') for (xi = 0; xi < (d.w > 1.7 ? 2 : 1); xi++) { var tx = a + (d.w > 1.7 ? (xi - 0.5) * d.w * 0.5 : 0); K.bar(tx, H - 0.1, 1.05, tx, H - 0.16, 1.0, 0.014, '#2c2730', 5); K.bar(tx, H - 0.14, 1.04, tx, H - 0.31, 0.86, 0.045, '#2c2730', 9, { r1: 0.055 }); }
          K.pop();
        }
      }
      pictures.push({ id: id, x: F.ox + F.dx * a, z: F.oz + F.dz * a, nx: F.nx, nz: F.nz, y: y, w: d.w + 2 * fw, room: roomId, screen: F.screen ? F.screen.n : -1, face: zi === undefined ? dep : zi, dep: dep, pl: pl, sheet: o.sheet });
    }
    // sticker(room, id, u, y, side, out): a sign or notice lying flat on a wall: no frame, no light, no label
    function sticker(roomId, id, u, y, side, out) {
      var o = roomFor(roomId), F = wallOf(roomId, side), a = along(F, u), pl = o.sheet.use(id), w = pl.def.w / 2, h = pl.def.h / 2, z = out || 0.02;
      o.S.quad(on(F, a - w, y - h, z), on(F, a + w, y - h, z), on(F, a + w, y + h, z), on(F, a - w, y + h, z), [1, 1, 1], pl);
    }
    // pic(room, id, four corners): a work on anything else (an easel, a table, a floor sign)
    function pic(roomId, id, q) { var o = roomFor(roomId); o.S.quad(q[0], q[1], q[2], q[3], [1, 1, 1], o.sheet.use(id)); }
    // onWall(room, u, side, fn): draw with the room's kit standing at the wall: x to the right, y up, z out of it
    function onWall(roomId, u, side, fn) { var o = roomFor(roomId), F = wallOf(roomId, side), p = on(F, along(F, u), 0, 0); o.kit.push(p[0], 0, p[2], F.ry); fn(o.kit); o.kit.pop(); }
    // a window: the view, its frame and bars, a sill, curtains if asked, and the patch of light it lets in
    var facade = [];
    function win(roomId, side, u, q) {
      q = q || {}; var o = roomFor(roomId), F = wallOf(roomId, side), a = along(F, u), w = q.w || 1.4, h = q.h || 1.8, y0 = q.y === undefined ? 0.95 : q.y, hw = w / 2, pl = o.sheet.use(q.view || 'view'), col = q.col || o.style.door || '#efe6d4', K = o.kit, i;
      o.S.quad(on(F, a - hw, y0, 0.012), on(F, a + hw, y0, 0.012), on(F, a + hw, y0 + h, 0.012), on(F, a - hw, y0 + h, 0.012), [1, 1, 1], pl);
      K.push(F.ox, 0, F.oz, F.ry); 
      K.box(a - hw - 0.05, y0 - 0.05, 0.04, 0.1, h + 0.1, 0.08, col, { skip: 'n' }); K.box(a + hw + 0.05, y0 - 0.05, 0.04, 0.1, h + 0.1, 0.08, col, { skip: 'n' }); K.box(a, y0 + h, 0.05, w + 0.28, 0.12, 0.1, col, { skip: 'n' }); K.box(a, y0 - 0.09, 0.09, w + 0.3, 0.09, 0.18, col, { skip: 'n' });
      K.box(a, y0, 0.026, 0.04, h, 0.028, col, { skip: 'n' }); for (i = 1; i < 3; i++) K.box(a, y0 + h * i / 3 - 0.02, 0.026, w, 0.036, 0.026, col, { skip: 'n' });
      if (q.curtain) {
        K.bar(a - hw - 0.34, y0 + h + 0.26, 0.14, a + hw + 0.34, y0 + h + 0.26, 0.14, 0.02, brass, 7); K.ball(a - hw - 0.36, y0 + h + 0.26, 0.14, 0.04, 0.04, 0.04, brass, 7); K.ball(a + hw + 0.36, y0 + h + 0.26, 0.14, 0.04, 0.04, 0.04, brass, 7);
        [-1, 1].forEach(function (s) { for (i = 0; i < 3; i++) K.cyl(a + s * (hw + 0.06 + i * 0.11), 0.06, 0.13, 0.075, 0.055, y0 + h + 0.18, q.curtain, 8, { sz: 0.8, bottom: true }); });
      }
      K.pop();
      if (!q.dark) o.glow.quad('sun', [on(F, a - hw - 0.5, 0.036, 2.9), on(F, a + hw - 0.3, 0.036, 2.9), on(F, a + hw + 0.05, 0.036, 0.5), on(F, a - hw - 0.05, 0.036, 0.5)], '#ffdf9e', side === 's' ? 0.56 : 0.34);
      if (side === 's') facade.push({ x: u, w: w, h: h, y: y0 });
    }

    function lit(roomId, q, hex, k) { var o = roomFor(roomId); o.S.quad(q[0], q[1], q[2], q[3], tone(hex, k || 1)); }        // a patch that shines: lamps and light panels
    function skylight(roomId, x0, z0, x1, z1, y, n, m) {                                                                    // panes of sky let into a ceiling, n across and m down
      var o = roomFor(roomId), pl = o.sheet.use('skylight'), i, j, w = (x1 - x0) / n, d = (z1 - z0) / m;
      for (j = 0; j < m; j++) for (i = 0; i < n; i++) o.S.quad([x0 + i * w, y, z0 + j * d], [x0 + (i + 1) * w, y, z0 + j * d], [x0 + (i + 1) * w, y, z0 + (j + 1) * d], [x0 + i * w, y, z0 + (j + 1) * d], [1, 1, 1], pl);
    }
    function glow(roomId, kind, q, hex, k) { roomFor(roomId).glow.quad(kind, q, hex, k); }
    Object.keys(rooms).forEach(function (id) { rooms[id].from = rooms[id].kit.i.length; });                                   // what comes after this is furniture
    if (WP.dress) WP.dress({ kit: function (id) { return roomFor(id).kit; }, glass: function (id) { return roomFor(id).glass; }, hang: hang, sticker: sticker, pic: pic, onWall: onWall, win: win, lit: lit, skylight: skylight, glow: glow,
      block: MAP.block, disc: MAP.blockDisc, pool: function (p) { pools.push(p); }, rng: rng, facade: facade, outWall: function (roomId, side) { var F = side === 'front' ? frameOf([B[0], B[3], B[2], B[3]], 'n') : side === 'back' ? frameOf([B[0], B[1], B[2], B[1]], 's') : side === 'west' ? frameOf([B[0], B[1], B[0], B[3]], 'e') : frameOf([B[2], B[1], B[2], B[3]], 'w'); return F; },
      wall: function (roomId, F, H, hex, ops) { wall(roomFor(roomId), F, H, hex, {}, ops || [], true); }, doorOps: function (F, names) { return MAP.DOORS.filter(function (d) { return names.indexOf(d.name) >= 0; }).map(function (d) { var a = along(F, d.at[0]), b = along(F, d.at[1]); return { a0: Math.min(a, b), a1: Math.max(a, b), d: d }; }); }, tone: tone });

    // ---- how high the furniture stands, cell by cell, so the camera can stay out of it
    MAP.ROOMS.forEach(function (R) {
      var o = rooms[R.id]; if (!o) return;
      o.kit.heights(2.1, o.from, function (ax, az, bx, bz, top) { if (top < 0.5) return; for (var j = MAP.cj(az); j <= MAP.cj(bz); j++) for (var i = MAP.ci(ax); i <= MAP.ci(bx); i++) if (i >= 0 && j >= 0 && i < MAP.W && j < MAP.D) { var c = j * MAP.W + i; if (top > MAP.high[c]) MAP.high[c] = top; } });
    });

    // ---- into the scene
    var floorMats = {}, glowMat = new T.MeshBasicMaterial({ map: glowTexture(), vertexColors: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcColorFactor, premultipliedAlpha: true, transparent: true, depthWrite: false });
    function add(o, m, name, tris) { m.name = name + '-' + o.id; o.group.add(m); stats.meshes++; stats.tris += tris; }
    Object.keys(rooms).forEach(function (id) {
      var o = rooms[id], g, m;
      if (o.S.i.length) { g = o.S.geometry(); add(o, new T.Mesh(g, new T.MeshBasicMaterial({ map: o.sheet.texture, vertexColors: true })), 'walls', o.S.i.length / 3); stats.wallTris += o.S.i.length / 3; }
      if (o.floor.i.length) {
        g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(o.floor.p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(o.floor.uv, 2)); g.setAttribute('color', new T.Float32BufferAttribute(o.floor.c, 3)); g.setIndex(o.floor.i);
        m = floorMats[o.R.floor] || (floorMats[o.R.floor] = new T.MeshBasicMaterial({ map: floorTexture(o.R.floor), vertexColors: true })); add(o, new T.Mesh(g, m), 'floor', o.floor.i.length / 3);
      }
      if (o.kit.tris()) { m = o.kit.mesh(null, o.style.tint); add(o, m, 'things', o.kit.tris()); stats.propTris += o.kit.tris(); stats.meshes++; }
      if (o.glass.tris()) add(o, o.glass.mesh('glass'), 'glass', o.glass.tris());
      if (o.glow.i.length) { g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(o.glow.p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(o.glow.c, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(o.glow.uv, 2)); g.setIndex(o.glow.i); m = new T.Mesh(g, glowMat); m.renderOrder = 2; add(o, m, 'glow', o.glow.i.length / 3); }
      scene.add(o.group);
    });
    // ---- a free-standing screen between the camera and the player fades out, with everything on it, down to its skirting.
    // Its triangles are left out of the room's meshes only while it is away; a see-through copy of just those is drawn while it fades
    var lifts = MAP.SCREENS.map(function (sc) {
      var r = sc.r, x0 = r[0] - 0.1, x1 = r[2] + 0.1, z0 = r[1] - 0.34, z1 = r[3] + 0.34, parts = [];
      rooms[sc.room].group.traverse(function (m) {
        if (!m.isMesh || !m.geometry.index || /^floor/.test(m.name)) return; var g = m.geometry, all = m.full || (m.full = g.index), p = g.attributes.position, gone = [], on = m.on || (m.on = new Uint8Array(all.count / 3)), i, k, v, top, inside;
        for (i = 0; i < all.count; i += 3) { inside = true; top = 0; for (k = 0; k < 3 && inside; k++) { v = all.getX(i + k); inside = p.getX(v) > x0 && p.getX(v) < x1 && p.getZ(v) > z0 && p.getZ(v) < z1; top = Math.max(top, p.getY(v)); } if (inside && top > 0.15) { gone.push(all.getX(i), all.getX(i + 1), all.getX(i + 2)); on[i / 3] |= 1 << sc.n; } }
        if (!gone.length) return; var c = new T.BufferGeometry(), t = WP.Figure.copyOf(m.material), q; Object.keys(g.attributes).forEach(function (n) { c.setAttribute(n, g.attributes[n]); }); c.setIndex(gone); t.transparent = true; q = new T.Mesh(c, t); q.renderOrder = m.renderOrder; q.visible = false; parts.push({ m: m, q: q });
      });
      parts.forEach(function (a) { a.m.parent.add(a.q); }); return { a: 1, parts: parts, bit: 1 << sc.n };
    });
    function without(m, mask) {
      if (!mask) return m.full; var k = m.less || (m.less = {}), l, i; if (k[mask]) return k[mask];
      for (l = [], i = 0; i < m.full.count; i += 3) if (!(m.on[i / 3] & mask)) l.push(m.full.getX(i), m.full.getX(i + 1), m.full.getX(i + 2)); return (k[mask] = new T.BufferAttribute(m.full.count > 65535 || m.geometry.attributes.position.count > 65535 ? new Uint32Array(l) : new Uint16Array(l), 1));
    }
    // lift(n, dt): take screen n away (-1: none) and put the others back; no dt, at once
    function lift(n, dt) {
      var mask = 0, moved = false; lifts.forEach(function (c, i) { var to = i === n ? 0 : 1; if (c.a !== to) { c.a = dt === undefined ? to : to ? Math.min(1, c.a + dt / 0.2) : Math.max(0, c.a - dt / 0.12); moved = true; } if (c.a < 1) mask |= c.bit; });
      if (moved) lifts.forEach(function (c) { c.parts.forEach(function (p) { p.m.geometry.setIndex(without(p.m, p.m.on.length ? mask : 0)); p.q.visible = c.a > 0 && c.a < 1; p.q.material.opacity = c.a; }); });
    }
    function seen(p) { return !!shown[p.room] && !(p.screen >= 0 && lifts[p.screen].a < 0.5); }                                  // is this picture being drawn? (its glow and its fake ask)

    var shade = new T.Mesh(new T.PlaneGeometry(MAP.x1 - MAP.x0, MAP.z1 - MAP.z0), new T.MeshBasicMaterial({ map: shadeTexture(pools), transparent: true, depthWrite: false }));
    shade.rotation.x = -PI / 2; shade.position.set((MAP.x0 + MAP.x1) / 2, 0.006, (MAP.z0 + MAP.z1) / 2); shade.renderOrder = 1; shade.name = 'shade'; scene.add(shade); stats.meshes++; stats.tris += 2;

    // ---- outdoors: the sky, the grass and the road (js/props.js draws the hedges, trees and houses)
    var outdoors = new T.Group(); outdoors.name = 'outdoors'; scene.add(outdoors);
    (function () {
      var g = new T.SphereGeometry(120, 24, 12), p = g.attributes.position, c = new Float32Array(p.count * 3), hi = lin('#8fc3e2'), lo = lin('#eaf1ea'), k, t; for (k = 0; k < p.count; k++) { t = sm(p.getY(k) / 120 * 2.2); c[k * 3] = lo.r + (hi.r - lo.r) * t; c[k * 3 + 1] = lo.g + (hi.g - lo.g) * t; c[k * 3 + 2] = lo.b + (hi.b - lo.b) * t; }
      g.setAttribute('color', new T.BufferAttribute(c, 3)); var m = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide, depthWrite: false })); m.position.set(22, 0, 16); m.renderOrder = -1; outdoors.add(m);
      function strip(w, d, hex, y, z) { var q = new T.Mesh(new T.PlaneGeometry(w, d), new T.MeshBasicMaterial({ color: lin(hex) })); q.rotation.x = -PI / 2; q.position.set(22, y, z); outdoors.add(q); }
      strip(230, 200, PAL.grass, -0.03, 16); strip(230, 7, PAL.tarmac, -0.02, 42.6); strip(230, 1.6, PAL.paving, -0.015, 38.35); strip(230, 1.6, PAL.paving, -0.015, 46.9);
      stats.meshes += 5; stats.tris += 580;
    })();
    stats.pictures = pictures.length;

    // ---- what can be seen
    var shown = {}, wedge = new T.Vector3(), all = Object.keys(rooms), pending = {};
    function door(d, from) { return d.a === from.id ? MAP.room[d.b] : MAP.room[d.a]; }
    function walk(R, cx, cz, lx, lz, rx, rz, via, depth) {       // (lx, lz) and (rx, rz): the left and right edges of the view
      shown[R.id] = true; if (depth > 9) return;
      var ll = Math.sqrt(lx * lx + lz * lz) || 1, rl = Math.sqrt(rx * rx + rz * rz) || 1; lx /= ll; lz /= ll; rx /= rl; rz /= rl; var mx = lx + rx, mz = lz + rz;
      R.doors.forEach(function (d) {
        if (d === via || !d.r) return;
        var ew = d.ew, e = 0.02, px = ew ? d.at[0] + e : d.x, pz = ew ? d.z : d.at[0] + e, qx = ew ? d.at[1] - e : d.x, qz = ew ? d.z : d.at[1] - e, ax = px - cx, az = pz - cz, bx = qx - cx, bz = qz - cz, near = Math.abs(ew ? d.z - cz : d.x - cx) < 0.45 && (ew ? cx > d.at[0] - 0.4 && cx < d.at[1] + 0.4 : cz > d.at[0] - 0.4 && cz < d.at[1] + 0.4);
        if (near) { walk(door(d, R), cx, cz, lx, lz, rx, rz, d, depth + 1); return; }
        if (ax * bz - az * bx < 0) { var t = ax; ax = bx; bx = t; t = az; az = bz; bz = t; }                              // a is the left end now (x east, z south: a positive cross product turns right)
        var fa = ax * mx + az * mz, fb = bx * mx + bz * mz, cut; if (fa < 0.01 && fb < 0.01) return;                        // behind us; or partly, and then only the part in front counts
        if (fa < 0.01) { cut = (0.01 - fa) / (fb - fa); ax += (bx - ax) * cut; az += (bz - az) * cut; } else if (fb < 0.01) { cut = (0.01 - fb) / (fa - fb); bx += (ax - bx) * cut; bz += (az - bz) * cut; }
        // cut the opening to the view: keep the later of the two left edges and the earlier of the two right ones
        var Lx = ax, Lz = az, Rx = bx, Rz = bz;
        if (lx * bz - lz * bx <= 0 || ax * rz - az * rx <= 0) return;                                                     // all of it is off one side
        if (lx * az - lz * ax < 0) { Lx = lx; Lz = lz; } if (bx * rz - bz * rx < 0) { Rx = rx; Rz = rz; }
        if (Lx * Rz - Lz * Rx <= 0) return;
        walk(door(d, R), cx, cz, Lx, Lz, Rx, Rz, d, depth + 1);
      });
    }
    // a room seen before its pictures are ready: the one we are in is finished at once; one through a doorway shows blank
    // canvases for the few frames it takes, 10 ms at a time, rather than stopping the game
    var clock = window.performance || Date, slice = 0;
    function soon(id, now) {
      var sh = rooms[id].sheet; if (now) sh.paint(); else while (sh.done < sh.items.length && clock.now() < slice) sh.paint(1);
      if (sh.done >= sh.items.length) pending[id] = 1; else sh.blank();
    }
    function see(cam, fallback) {
      var k, id, R = null; slice = clock.now() + 10;
      if (!cam) { all.forEach(function (i) { shown[i] = true; }); }
      else {
        for (k = 0; k < all.length; k++) shown[all[k]] = false;
        var p = cam.position; var c = MAP.ci(p.x) >= 0 && MAP.cj(p.z) >= 0 && MAP.ci(p.x) < MAP.W && MAP.cj(p.z) < MAP.D ? MAP.cj(p.z) * MAP.W + MAP.ci(p.x) : -1, dr = c >= 0 ? MAP.door[c] : 0; R = MAP.at(p.x, p.z) || fallback;
        // the widest the view gets, left and right, among the four corners of the screen; kept under a half turn
        var f = wedge.set(0, 0, -1).applyQuaternion(cam.quaternion), fx = f.x, fz = f.z, fl = Math.sqrt(fx * fx + fz * fz) || 1, half = 0; fx /= fl; fz /= fl;
        var th = Math.tan(cam.fov * PI / 360); for (k = 0; k < 2; k++) { f = wedge.set(cam.aspect * th, k ? th : -th, -1).applyQuaternion(cam.quaternion); var fw = f.x * fx + f.z * fz, sd = Math.abs(f.x * -fz + f.z * fx); half = Math.max(half, Math.atan2(sd, fw)); }
        half = Math.min(half + 0.06, 1.5);
        var cs = Math.cos(half), sn = Math.sin(half), lx = fx * cs + fz * sn, lz = fz * cs - fx * sn, rx = fx * cs - fz * sn, rz = fz * cs + fx * sn;
        if (dr) { var d = MAP.DOORS[dr - 1]; walk(MAP.room[d.a], p.x, p.z, lx, lz, rx, rz, d, 0); walk(MAP.room[d.b], p.x, p.z, lx, lz, rx, rz, d, 0); }
        else if (R) walk(R, p.x, p.z, lx, lz, rx, rz, null, 0);
      }
      var out = !cam || shown.steps || shown.yard; if (rooms.grounds) shown.grounds = out; outdoors.visible = out;
      for (k = 0; k < all.length; k++) { id = all[k]; rooms[id].group.visible = !!shown[id]; if (shown[id] && !pending[id]) soon(id, !cam || (R && R.id === id) || (fallback && fallback.id === id)); }
    }
    function warm(id) {                        // nearest rooms first
      var q = [id], got = {}, k, R; got[id] = 1;
      while (q.length) { k = q.shift(); if (rooms[k] && rooms[k].sheet.done < rooms[k].sheet.items.length) { rooms[k].sheet.paint(1); return rooms[k].sheet; } R = MAP.room[k]; if (R) R.doors.forEach(function (d) { var n = door(d, R).id; if (!got[n]) { got[n] = 1; q.push(n); } }); }
      return rooms.grounds && !rooms.grounds.sheet.paint(1) ? rooms.grounds.sheet : null;
    }
    function ready(ids) { return ids.map(function (id) { rooms[id].sheet.paint(); pending[id] = 1; return rooms[id].sheet.texture; }); }       // finish these rooms' pictures now
    function ceiling(x, z) {
      var i = MAP.ci(x), j = MAP.cj(z), c, d, R; if (i < 0 || j < 0 || i >= MAP.W || j >= MAP.D) return 60; c = j * MAP.W + i;
      if (MAP.door[c]) { d = MAP.DOORS[MAP.door[c] - 1]; return archY(d, Math.max(0, Math.min(1, ((d.ew ? x : z) - d.at[0]) / d.w))); }
      R = MAP.at(x, z); return R && !R.out ? R.h : 60;
    }
    // the lights go out in one room (null: on again everywhere): its walls and floor here, everything else in it through WP.Figure.dark. lit(id): what a plain material there is multiplied by
    var NIGHT = new T.Color(0.2, 0.23, 0.36), DAY = new T.Color(1, 1, 1), out = null, nightFloor = null;
    function dark(id) {
      id = id || null; if (out === id) return; if (out) gloom(out, false); out = id; if (out) gloom(out, true); var b = WP.Figure.dark, r = out ? MAP.room[out].r : [0, 0, 0, 0]; b.box.value.set(r[0], r[1], r[2], r[3]); b.tint.value.copy(out ? NIGHT : DAY);
    }
    function gloom(id, on) {
      rooms[id].group.children.forEach(function (m) {
        var n = m.name.split('-')[0]; if (n === 'walls') m.material.color.copy(on ? NIGHT : DAY); else if (n === 'glow') m.visible = !on;
        else if (n === 'floor') { if (on) { m.__day = m.material; nightFloor = m.material = m.material.clone(); m.material.color.copy(NIGHT); } else { m.material = m.__day; nightFloor.dispose(); } }
      });
      lifts.forEach(function (c) { c.parts.forEach(function (p) { if (p.m.parent !== rooms[id].group) return; var n = p.m.name.split('-')[0]; if (n === 'walls') p.q.material.color.copy(on ? NIGHT : DAY); else if (n === 'glow') p.q.material.color.setScalar(on ? 0 : 1); }); });      // and the copies that fade with a screen
    }
    function lit(id) { return id && id === out ? NIGHT : null; }
    return { dark: dark, lit: lit, see: see, shown: shown, seen: seen, lift: lift, lifts: lifts, rooms: rooms, pictures: pictures, stats: stats, warm: warm, ready: ready, ceiling: ceiling, FLOORS: FLOORS };
  };
  WP.world.FLOORS = FLOORS;
})();
