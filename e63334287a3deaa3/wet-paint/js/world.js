/*
 * Wet Paint: the museum, built (WP.world). Takes the plan in js/map.js and makes it something to look at: floors,
 * walls, the pictures on them (js/art.js), the soft shade where walls and furniture meet the floor, and the ground
 * outside. js/props.js then furnishes the rooms.
 *
 * THE VIEW IT IS BUILT FOR. The camera always looks north and down, so a wall shows its south side and its top, never
 * its north side: north faces are not built, and pictures hang only on south-facing wall. A wall SOUTH of the player
 * would hide them, so every wall sinks to a low kerb (LOW) wherever it is south of the player's z (uZ): the vertex
 * shader does it from the vertex's own z, so walls running north-south slope down beside the player, and pictures and
 * frames (part of the same mesh) go down with their wall. Things that must stay up (a canvas on an easel) set sk = 0.
 *
 * DRAW CALLS: one mesh for every wall and picture, one per kind of floor, one for the shade, one for the ground, and
 * two per furnished room (its kit and the kit's ink line), which the camera culls room by room.
 *
 *   var world = WP.world(scene)   -> { setZ(z), pictures: [{ id, x, z, w, room }], stats }
 */
(function () {
  'use strict';
  var WP = window.WP = window.WP || {}, T = THREE, PI = Math.PI, MAP = WP.MAP, PAL = MAP.PAL, ART = WP.ART, CELL = MAP.CELL, H = MAP.WALL_H, LOW = 0.12;
  function lin(hex) { return new T.Color(hex).convertSRGBToLinear(); }
  // a palette colour made lighter or darker the way paint would be (in screen values), ready for a vertex
  function tone(hex, k) { var c = new T.Color(hex); c.r = Math.min(1, c.r * k); c.g = Math.min(1, c.g * k); c.b = Math.min(1, c.b * (k < 1 ? k + (1 - k) * 0.12 : k)); c.convertSRGBToLinear(); return [c.r, c.g, c.b]; }
  function rng(seed) { return ART.rng(seed); }

  // ------------------------------------------------------------------ flat, unlit surfaces that share the picture atlas
  function Surf() { this.p = []; this.c = []; this.uv = []; this.sk = []; this.i = []; }
  Surf.prototype.quad = function (a, b, c, d, cols, uv, sink) {
    var n = this.p.length / 3, w = ART.white(), q = [a, b, c, d], k, col, each = Array.isArray(cols[0]);
    for (k = 0; k < 4; k++) { this.p.push(q[k][0], q[k][1], q[k][2]); col = each ? cols[k] : cols; this.c.push(col[0], col[1], col[2]); this.sk.push(sink === 0 ? 0 : sink === 2 ? 2 : 1); }
    if (uv) this.uv.push(uv.u0, uv.v0, uv.u1, uv.v0, uv.u1, uv.v1, uv.u0, uv.v1); else this.uv.push(w[0], w[1], w[0], w[1], w[0], w[1], w[0], w[1]);
    this.i.push(n, n + 1, n + 2, n, n + 2, n + 3);
  };
  Surf.prototype.geometry = function () {
    var g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2)); g.setAttribute('sk', new T.Float32BufferAttribute(this.sk, 1));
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
    plank: { m: 2, px: 512, c: PAL.woodC, draw: function (g, s, r) {
      var n = 8, hgt = s / n, j, x, w, k = 0;
      for (j = 0; j < n; j++) { x = -r() * s * 0.4; while (x < s) { w = s * (0.3 + r() * 0.3); g.fillStyle = mixHex(PAL.woodC, PAL.woodA, hash(k++, j)); g.fillRect(x, j * hgt, w, hgt); if (x + w > s) g.fillRect(x - s, j * hgt, w, hgt);
        g.fillStyle = 'rgba(70,40,20,.3)'; g.fillRect(x, j * hgt, 2, hgt); g.fillStyle = 'rgba(70,40,20,.08)'; g.fillRect(x + 8, j * hgt + hgt * 0.4, w - 20, 1.5); x += w; }
        g.fillStyle = 'rgba(70,40,20,.3)'; g.fillRect(0, j * hgt, s, 2); }
    } },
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
    carpet: { m: 1, px: 256, c: PAL.carpetA, draw: function (g, s, r) { carpet(g, s, r, PAL.carpetA, PAL.carpetB); } },
    carpet2: { m: 1, px: 256, c: PAL.carpetC, draw: function (g, s, r) { carpet(g, s, r, PAL.carpetC, mixHex(PAL.carpetC, '#ffffff', 0.16)); } },
    tile: { m: 1, px: 256, c: PAL.tileA, draw: function (g, s, r) { var i, j, q = s / 4; for (j = 0; j < 4; j++) for (i = 0; i < 4; i++) { g.fillStyle = (i + j) % 2 ? PAL.tileB : PAL.tileA; g.fillRect(i * q, j * q, q, q); } g.fillStyle = 'rgba(70,80,70,.28)'; for (i = 0; i < 4; i++) { g.fillRect(i * q, 0, 1.6, s); g.fillRect(0, i * q, s, 1.6); } } },
    lino: { m: 2, px: 256, c: PAL.lino, draw: function (g, s, r) { g.fillStyle = PAL.lino; g.fillRect(0, 0, s, s); speckle(g, s, r, 900, 0.07); } },
    tarmac: { m: 4, px: 256, c: PAL.tarmac, draw: function (g, s, r) { g.fillStyle = PAL.tarmac; g.fillRect(0, 0, s, s); speckle(g, s, r, 1600, 0.09); } },
    paving: { m: 2, px: 256, c: PAL.paving, draw: function (g, s, r) {
      var j, i, q = s / 4; for (j = 0; j < 4; j++) for (i = -1; i < 2; i++) { var x = (i + (j % 2) * 0.5) * s / 2; g.fillStyle = mixHex(PAL.paving, PAL.slabB, hash(i + 2, j) * 0.7); g.fillRect(x, j * q, s / 2, q); g.strokeStyle = 'rgba(90,80,65,.35)'; g.lineWidth = 2; g.strokeRect(x + 0.5, j * q + 0.5, s / 2, q); }
    } }
  };
  function carpet(g, s, r, a, b) {
    var i, j, q = s / 4; g.fillStyle = a; g.fillRect(0, 0, s, s); g.fillStyle = b;
    for (j = 0; j <= 4; j++) for (i = 0; i <= 4; i++) { diamond(i * q, j * q, q * 0.2); diamond(i * q + q / 2, j * q + q / 2, q * 0.1); }
    function diamond(x, y, d) { g.beginPath(); g.moveTo(x, y - d); g.lineTo(x + d, y); g.lineTo(x, y + d); g.lineTo(x - d, y); g.closePath(); g.fill(); }
    speckle(g, s, r, 300, 0.04);
  }
  var TINT = { portrait: 0.9, cloak: 0.94, shop: 1.04, dock: 0.96, stores: 0.9, security: 0.97, staff: 1.03, corridor: 0.93, hall: 1.0, court: 0.97 };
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
  var DIM = { jewel: 0.3, reading: 0.1, stores: 0.1, dock: 0.06, corridor: 0.05, security: 0.12 };      // rooms kept darker than the rest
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

  WP.world = function (scene) {
    var uZ = { value: 1e4 }, W = new Surf(), pictures = [], kits = {}, order = [], G = WP.kit(), pools = [], stats = { tris: 0, meshes: 0 };
    Object.keys(ART.WORKS).forEach(function (id) { ART.use(id); });          // every work has its place on the atlas before any corner is asked for

    // ---- floors
    var byKind = {};
    function floorQuad(room, r) {
      var F = FLOORS[room.floor], o = byKind[room.floor] || (byKind[room.floor] = { p: [], uv: [], c: [], i: [] }), n = o.p.length / 3, t = TINT[room.id] || 1, k;
      o.p.push(r[0], 0, r[3], r[2], 0, r[3], r[2], 0, r[1], r[0], 0, r[1]);
      o.uv.push(r[0] / F.m, -r[3] / F.m, r[2] / F.m, -r[3] / F.m, r[2] / F.m, -r[1] / F.m, r[0] / F.m, -r[1] / F.m);
      for (k = 0; k < 4; k++) o.c.push(t, t, t);
      o.i.push(n, n + 1, n + 2, n, n + 2, n + 3);
    }
    MAP.ROOMS.forEach(function (R) { floorQuad(R, R.r); });
    MAP.DOORS.forEach(function (d) { if (d.r) floorQuad(MAP.room[d.a], d.r); });
    Object.keys(byKind).forEach(function (kind) {
      var o = byKind[kind], g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(o.p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(o.uv, 2)); g.setAttribute('color', new T.Float32BufferAttribute(o.c, 3)); g.setIndex(o.i);
      var m = new T.Mesh(g, new T.MeshBasicMaterial({ map: floorTexture(kind), vertexColors: true })); m.name = 'floor-' + kind; scene.add(m); stats.meshes++; stats.tris += o.i.length / 3;
    });
    // the ground outside: grass, with a road along the front
    var ground = new T.Mesh(new T.PlaneGeometry(260, 260), new T.MeshBasicMaterial({ color: lin(PAL.grass) })); ground.rotation.x = -PI / 2; ground.position.set(22, -0.03, 16); scene.add(ground);
    var road = new T.Mesh(new T.PlaneGeometry(260, 7), new T.MeshBasicMaterial({ color: lin(PAL.tarmac) })); road.rotation.x = -PI / 2; road.position.set(22, -0.02, 42.6); scene.add(road);
    var kerb = new T.Mesh(new T.PlaneGeometry(260, 1.4), new T.MeshBasicMaterial({ color: lin(PAL.paving) })); kerb.rotation.x = -PI / 2; kerb.position.set(22, -0.015, 38.4); scene.add(kerb);
    stats.meshes += 3; stats.tris += 6;

    // ---- walls, straight from the grid
    var kind = MAP.kind, GW = MAP.W, GD = MAP.D, i, j, a, b, x, z, cap = tone(PAL.inkSoft, 1);
    function wallAt(ii, jj) { return ii >= 0 && jj >= 0 && ii < GW && jj < GD && kind[jj * GW + ii] === 1; }
    function colourOf(ii, jj, self) {         // the paint on a wall face: the room it looks into (or the screen's own colour)
      var s = MAP.screen[self]; if (s) return PAL[MAP.SCREENS[s - 1].wall];
      if (ii < 0 || jj < 0 || ii >= GW || jj >= GD) return PAL.outside;
      var k = kind[jj * GW + ii]; return k >= 2 ? PAL[MAP.ROOMS[k - 2].wall] : PAL.outside;
    }
    function face(p0, p1, hex, k) {           // an upright strip from p0 to p1 (left to right, seen from its front): skirting, then wall
      var lo = tone(hex, k * 0.62), mid = tone(hex, k * 0.93), hi = tone(hex, k);
      W.quad([p0[0], 0, p0[1]], [p1[0], 0, p1[1]], [p1[0], LOW, p1[1]], [p0[0], LOW, p0[1]], lo);
      W.quad([p0[0], LOW, p0[1]], [p1[0], LOW, p1[1]], [p1[0], H, p1[1]], [p0[0], H, p0[1]], [mid, mid, hi, hi]);
    }
    for (j = 0; j < GD; j++) {
      z = MAP.z0 + j * CELL;
      for (i = 0; i < GW; i++) {              // tops: one strip for each run of wall along the row
        if (!wallAt(i, j)) continue;
        a = i; while (wallAt(i + 1, j)) i++;
        W.quad([MAP.x0 + a * CELL, H, z + CELL], [MAP.x0 + (i + 1) * CELL, H, z + CELL], [MAP.x0 + (i + 1) * CELL, H, z], [MAP.x0 + a * CELL, H, z], cap);
      }
      for (i = 0; i < GW; i++) {              // south faces, joined while they look into the same colour
        if (!wallAt(i, j) || wallAt(i, j + 1)) continue;
        a = i; b = colourOf(i, j + 1, j * GW + i);
        while (wallAt(i + 1, j) && !wallAt(i + 1, j + 1) && colourOf(i + 1, j + 1, j * GW + i + 1) === b) i++;
        face([MAP.x0 + a * CELL, z + CELL], [MAP.x0 + (i + 1) * CELL, z + CELL], b, 1);
      }
      for (i = 0; i < GW; i++) {              // west and east faces, a cell at a time so the slope has corners to bend at
        if (!wallAt(i, j)) continue;
        x = MAP.x0 + i * CELL;
        if (!wallAt(i - 1, j)) face([x, z], [x, z + CELL], colourOf(i - 1, j, j * GW + i), 0.86);
        if (!wallAt(i + 1, j)) face([x + CELL, z + CELL], [x + CELL, z], colourOf(i + 1, j, j * GW + i), 0.78);
      }
    }

    // ---- pictures
    var FR = { gold: [0.09, 0.06, ART.C.gold], wood: [0.07, 0.05, ART.C.wood], black: [0.035, 0.04, '#201c22'], white: [0.035, 0.04, '#f2efe8'], stone: [0.06, 0.05, ART.C.stone], board: [0.06, 0.04, ART.C.wood], none: [0, 0.015, '#d8d0c0'], bare: [0, 0.03, '#e9e2d2'] };
    // hang(id, x, z, y): a work on a south-facing wall whose face is at z, centred on x, its middle y metres up
    function HQ(a, b, c, d, cols, uv) { W.quad(a, b, c, d, cols, uv, 2); }       // sk 2: goes right under the floor when its wall sinks, instead of lying on the kerb
    function hang(id, x, z, y, room) {
      var u = ART.use(id), d = u.def, uv = ART.corners(u), f = FR[d.frame || 'none'], fw = f[0], dep = f[1], w = d.w / 2, h = d.h / 2, zz = z + dep, col = f[2], X0 = x - w - fw, X1 = x + w + fw, Y0 = y - h - fw, Y1 = y + h + fw;
      var wallHex = room ? PAL[MAP.room[room].wall] : PAL.plaster;
      HQ([X0 + 0.05, Y0 - 0.06, z + 0.004], [X1 + 0.05, Y0 - 0.06, z + 0.004], [X1 + 0.05, Y1 - 0.05, z + 0.004], [X0 + 0.05, Y1 - 0.05, z + 0.004], tone(wallHex, 0.8));    // its shadow on the wall
      HQ([X0, Y0, zz], [X1, Y0, zz], [X1, Y1, zz], [X0, Y1, zz], tone(col, 1));
      HQ([X0, Y1, zz], [X1, Y1, zz], [X1, Y1, z], [X0, Y1, z], tone(col, 1.15));                                             // top edge
      HQ([X0, Y0, z], [X0, Y0, zz], [X0, Y1, zz], [X0, Y1, z], tone(col, 0.8)); HQ([X1, Y0, zz], [X1, Y0, z], [X1, Y1, z], [X1, Y1, zz], tone(col, 0.7));
      if (d.frame === 'gold') HQ([x - w - 0.025, y - h - 0.025, zz + 0.002], [x + w + 0.025, y - h - 0.025, zz + 0.002], [x + w + 0.025, y + h + 0.025, zz + 0.002], [x - w - 0.025, y + h + 0.025, zz + 0.002], tone(ART.C.goldDark, 1));
      HQ([x - w, y - h, zz + 0.004], [x + w, y - h, zz + 0.004], [x + w, y + h, zz + 0.004], [x - w, y + h, zz + 0.004], [1, 1, 1], uv);
      if (d.title) { var lx = X1 + 0.14, ly = Math.max(0.95, y - h + 0.06); HQ([lx - 0.08, ly - 0.05, z + 0.012], [lx + 0.08, ly - 0.05, z + 0.012], [lx + 0.08, ly + 0.05, z + 0.012], [lx - 0.08, ly + 0.05, z + 0.012], tone(PAL.paper, 1)); }
      pictures.push({ id: id, x: x, z: z, w: d.w + 2 * fw, room: room || null });
    }
    // pic(id, [four corners, anticlockwise from bottom left, seen from the front]): a work on anything else; it stays up
    function pic(id, q, bright) { var b = bright === undefined ? 1 : bright; W.quad(q[0], q[1], q[2], q[3], [b, b, b], ART.corners(ART.use(id)), 0); }
    function northFace(roomId) { return MAP.room[roomId].r[1]; }               // z of the south face of a room's north wall

    function kitFor(roomId) { if (!kits[roomId]) { kits[roomId] = WP.kit(); order.push(roomId); } return kits[roomId]; }
    if (WP.dress) WP.dress({ kit: kitFor, glass: G, hang: function (roomId, id, x, y) { hang(id, x, northFace(roomId), y === undefined ? 1.22 : y, roomId); }, hangAt: hang, pic: pic,
      block: MAP.block, disc: MAP.blockDisc, pool: function (p) { pools.push(p); }, rng: rng });

    // ---- into the scene
    var wallMat = new T.MeshBasicMaterial({ map: ART.texture(), vertexColors: true });
    wallMat.onBeforeCompile = function (sh) {
      sh.uniforms.uZ = uZ;
      sh.vertexShader = 'uniform float uZ;\nattribute float sk;\n' + sh.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n\ttransformed.y = mix( transformed.y, min( transformed.y, ' + LOW.toFixed(3) + ' - ( sk - 1.0 ) * 0.4 ), min( sk, 1.0 ) * smoothstep( uZ - 0.3, uZ + 0.4, position.z ) );');
    };
    var walls = new T.Mesh(W.geometry(), wallMat); walls.name = 'walls'; walls.frustumCulled = false; scene.add(walls); stats.meshes++; stats.tris += W.i.length / 3; stats.wallTris = W.i.length / 3;
    order.forEach(function (id) { var grp = kits[id].mesh(); grp.name = 'room-' + id; scene.add(grp); stats.meshes += 2; stats.tris += kits[id].tris() * 2; });
    if (G.tris()) { var gm = G.mesh('glass'); gm.name = 'glass'; scene.add(gm); stats.meshes++; stats.tris += G.tris(); }
    var shade = new T.Mesh(new T.PlaneGeometry(MAP.x1 - MAP.x0, MAP.z1 - MAP.z0), new T.MeshBasicMaterial({ map: shadeTexture(pools), transparent: true, depthWrite: false }));
    shade.rotation.x = -PI / 2; shade.position.set((MAP.x0 + MAP.x1) / 2, 0.006, (MAP.z0 + MAP.z1) / 2); shade.renderOrder = 1; shade.name = 'shade'; scene.add(shade); stats.meshes++; stats.tris += 2;
    stats.pictures = pictures.length; stats.propTris = stats.tris - stats.wallTris;

    return { setZ: function (z) { uZ.value = z; }, pictures: pictures, stats: stats, kits: kits, FLOORS: FLOORS };
  };
  WP.world.FLOORS = FLOORS;
})();
