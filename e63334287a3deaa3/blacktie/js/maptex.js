/*
 * The town's surfaces (RP.MapTex): one material, RP.mat.town, for everything static a map builds (walls, paving, roofs,
 * doors, signs, railings...).
 *
 * A vertex carries a material id (RP.MT.<name>); the shader looks that id up in a small table (one column per id, made
 * from the def(...) lines below), so a whole chunk of town is one draw call. A surface's colour is up to two things
 * multiplied together:
 *
 *   a scan      photographed plaster, stone, paving, roof tiles, planks (RP.Scans, scans.js), with its own normals and
 *               roughness, brought to the average colour the def asks for (`mean`) and tinted by the vertex colour
 *   a picture   for what has to be drawn: windows, shutters, doors, railings, signs, awnings, majolica, the cathedral's
 *               front. One layer per kind in a texture array painted in code at start-up (LAYERS and PAINT below); the
 *               normals of these come from their brightness (Medium and High)
 *
 * Lime plaster also weathers (`wear`): stained, cracked patches of the `aged` scan come through in drifts a few metres
 * across, so a street of painted houses never repeats.
 *
 * To add a scanned surface: a line in tools/tex/layers.json and in RP.Scans.L, then a def(...). To add a picture: a
 * painter in PAINT and its name in LAYERS, then a def(...). Painters draw on a canvas whose bottom edge is v = 0; tiling
 * layers must wrap at the edges (use tile() to draw things that cross them).
 */
(function () {
  'use strict';
  var T = THREE, M = RP.M;
  var X = RP.MapTex = {};
  X.veilU = { value: 150 };   // how far off railings are drawn (m)
  X.glowU = { value: 1 };   // how brightly lamps glow: set from the time of day (RP.Sea.atmos)
  var LAYERS = ['white', 'facade', 'majolica', 'rail', 'signs', 'awning', 'duomo', 'tiles', 'rug', 'art', 'books', 'roadsigns'];
  X.LAYERS = LAYERS;
  // invented shop names for the sign layer (2 columns x 8 rows); RP.MapTex.SIGNS[i] -> uv rectangle via X.signUV(i)
  X.SIGNS = ['CAFFÈ CAMPANILE', 'PASTICCERIA TRE LIMONI', 'TRATTORIA SCOGLIO ROSSO', 'CERAMICHE ONDA BLU', 'GELATERIA NUVOLA', 'ALIMENTARI DONNA ILDE',
    'SANDALI DEL VICOLO', 'LINO E SALE', 'FORNO VECCHIO', 'PESCHERIA L\'ANCORA', 'ALBERGO GINESTRA', 'RISTORANTE IL GOZZO', 'OROLOGERIA SETTE SCALINI',
    'CARTA E MARE · LIBRI', 'LIDO MEDUSA', 'EDICOLA'];
  X.SELLS = ['bread', 'bread', 'tables', 'plates', 'ices', 'fruit', 'sandals', 'clothes', 'bread', 'fish', 'tables', 'tables', 'clocks', 'books', 'bottles', 'papers'];   // what stands in the window under each (openings.js)
  X.signUV = function (i) { var c = i % 2, r = Math.floor(i / 2) % 8; return [c * 0.5, 1 - (r + 1) / 8, c * 0.5 + 0.5, 1 - r / 8]; };

  // ------------------------------------------------------------------ material table
  var MT = RP.MT = {}, DEF = RP.MTDEF = {}, nId = 0, IDS = 64, SC = RP.Scans;
  // def(name, picture, roughness, metalness, options). flags: 1 cut-out (alpha test), 2 gloss from alpha (glass in window
  // pictures), 8 a road (its lines, wheel tracks, patches and dust are drawn by the shader: u = metres from the middle / 4),
  // 16 washing (it moves in the wind: v = metres below the line it hangs on), 256 thin cloth: the sun shines through it, 64 cloth overhead (it and washing melt away
  // round the camera and in front of the player), 32 the open ground itself on something built
  // (uvs in metres of the map; red = metres from its trodden edge / 4), 128 the water in a fountain's basin (it ripples, and
  // mirrors the walls round it rather than the low sky behind them). ns: how strong the picture's own normals are. dirt: how much of the slow stains over everything shows (a
  // wall takes more than a floor people walk on). macro: how much the tone drifts over tens of metres. scan: the photographed surface, um: how many metres one unit of
  // this material's uvs covers (the builders give uvs in metres / uvs), mean: its average colour (linear; [1, 1, 1] when
  // it only adds grain to a picture), turn: the scan a quarter round, sn: how strong its normals are, wear: how much weathered plaster comes through
  function def(name, layer, rough, metal, o) {
    o = o || {}; if (DEF[name]) throw new Error('maptex: ' + name + ' is defined twice');
    var m = o.mean || [1, 1, 1];
    DEF[name] = { id: nId, layer: LAYERS.indexOf(layer), rough: rough, metal: metal || 0, emis: o.emis || 0, flags: o.flags || 0, ns: o.ns == null ? 1 : o.ns,
      macro: o.macro || 0, thin: !!o.thin, tint: o.tint ? (o.tint.isColor ? o.tint : RP.col(o.tint)) : null, cls: o.cls || null, dbl: !!o.dbl, dirt: o.dirt || 0,
      scan: o.scan ? SC.id[o.scan] : -1, suv: (o.turn ? -1 : 1) * (o.scan ? (o.um || 1) / SC.size(o.scan) : 1), sn: o.sn == null ? 1 : o.sn, mean: m, gain: o.scan ? SC.gain(o.scan, m[0], m[1], m[2]) : [1, 1, 1], rk: o.scan ? SC.rough(o.scan, rough) : 1, wear: o.wear || 0 };
    MT[name] = nId++; if (nId > IDS) throw new Error('maptex: more than ' + IDS + ' materials');   // (one too many reads rubbish and shines white)
  }
  var LIME = [0.78, 0.755, 0.70];   // whitewash: what the painted houses' colours are laid over
  def('stucco', 'white', 0.92, 0, { scan: 'plaster', um: 3, mean: LIME, macro: 1.1, ns: 0, sn: 0.75, wear: 0.13, dirt: 0.34 });
  def('aged', 'white', 0.93, 0, { scan: 'plaster', um: 3, mean: [0.75, 0.72, 0.66], macro: 1.2, ns: 0, sn: 0.8, wear: 0.27, dirt: 0.42 });
  def('facade', 'facade', 0.9, 0, { scan: 'plaster', um: 3.2, macro: 0.8, ns: 0.5, sn: 1.6, wear: 0.13, dirt: 0.32 });
  def('stone', 'white', 0.8, 0, { scan: 'ashlar', um: 1.5, mean: [0.57, 0.525, 0.44], macro: 0.6, ns: 0, sn: 1.5, dirt: 0.3 });
  def('rubble', 'white', 0.95, 0, { scan: 'rubble', um: 2.2, mean: [0.43, 0.385, 0.315], macro: 1, ns: 0, sn: 1.2, dirt: 0.3 });
  def('paving', 'white', 0.62, 0, { scan: 'slabs', um: 3, mean: [0.44, 0.405, 0.345], macro: 0.9, ns: 0, sn: 3, dirt: 0.16 });
  def('basalt', 'white', 0.66, 0, { scan: 'setts', um: 2.4, mean: [0.165, 0.155, 0.143], macro: 0.9, ns: 0, sn: 3, dirt: 0.14 });
  def('asphalt', 'white', 0.9, 0, { scan: 'asphalt', um: 4, mean: [0.105, 0.099, 0.091], macro: 1, ns: 0, sn: 2, dirt: 0.22 });
  def('roof', 'white', 0.85, 0, { scan: 'coppi', um: 1.25, mean: [0.31, 0.14, 0.08], macro: 0.9, ns: 0, sn: 1.1, dirt: 0.3 });
  def('majolica', 'majolica', 0.2, 0.05, { ns: 0.4 });
  def('wood', 'white', 0.75, 0, { scan: 'planks', um: 1, mean: [0.42, 0.29, 0.18], ns: 0, sn: 2.5 });   // (its boards stand upright on a wall)
  def('board', 'white', 0.75, 0, { scan: 'planks', um: 1, turn: true, mean: [0.42, 0.29, 0.18], ns: 0, sn: 2.5 });   // (the same lying down: slats, rails and beams longer than they are high)
  def('paint', 'white', 0.55, 0, { ns: 0 });
  def('metal', 'white', 0.35, 0.85, { ns: 0, thin: true });
  def('glass', 'white', 0.05, 0.5, { ns: 0, tint: '#3a4c58', cls: 'flat' });
  def('dark', 'white', 1, 0, { ns: 0, tint: '#16120f', cls: 'flat' });
  def('fabric', 'white', 0.9, 0, { ns: 0, dbl: true });
  def('washing', 'white', 0.94, 0, { ns: 0, dirt: 0, macro: 0, dbl: true, flags: 272 });
  def('lamp', 'white', 1, 0, { ns: 0, emis: 5.5, tint: new T.Color(1, 0.78, 0.44), cls: 'flat' });
  def('gold', 'white', 0.3, 1, { ns: 0, tint: '#c9a24a' });
  def('rail', 'rail', 0.5, 0.5, { flags: 1, ns: 0, cls: 'veil', dbl: true, thin: true });
  def('sign', 'signs', 0.6, 0, { ns: 0, cls: 'flat' });
  def('awning', 'awning', 0.9, 0, { ns: 0, dbl: true, flags: 320 });
  def('hedge', 'white', 0.95, 0, { ns: 0, flags: 64 });   // the dark inside of a hedge: gone where its leaves are
  def('rock', 'white', 0.95, 0, { scan: 'rock', um: 2, mean: [0.36, 0.335, 0.29], macro: 1, ns: 0, sn: 1.2, dirt: 0.3 });
  def('concrete', 'white', 0.9, 0, { scan: 'concrete', um: 3, mean: [0.36, 0.345, 0.315], macro: 1, ns: 0, sn: 2.2, dirt: 0.3 });
  def('duomo', 'duomo', 0.4, 0.3, { ns: 0.5, dirt: 0.14 });
  def('marble', 'white', 0.6, 0, { scan: 'ashlar', um: 1.5, mean: [0.76, 0.725, 0.65], macro: 0.5, ns: 0, sn: 1, dirt: 0.24 });
  def('dressed', 'white', 0.66, 0, { scan: 'plaster', um: 2, mean: [0.74, 0.70, 0.62], macro: 0.6, ns: 0, sn: 0.5, dirt: 0.34 });   // smooth stone without joints: mouldings, shafts, arches
  def('tiles', 'tiles', 0.28, 0, { ns: 0.3 });
  // indoors: smooth plaster; planed wood, its grain along the piece; cloth; lacquer; a lampshade, a mirror
  def('lime', 'white', 0.9, 0, { macro: 0.35, ns: 0.25 });
  def('timber', 'white', 0.5, 0, { scan: 'planks', um: 1, turn: true, mean: [0.36, 0.30, 0.25], ns: 0, sn: 0.7 });
  def('cloth', 'white', 0.95, 0, { ns: 0 });
  def('gloss', 'white', 0.12, 0, { ns: 0 });
  def('shade', 'white', 1, 0, { ns: 0, emis: 1.1, tint: new T.Color(1, 0.80, 0.50), cls: 'flat' });
  def('mirror', 'white', 0.03, 1, { ns: 0, tint: '#c9cfd0' });
  def('rug', 'rug', 0.95, 0, { ns: 0 });
  def('art', 'art', 0.5, 0, { ns: 0.3 });
  def('books', 'books', 0.7, 0, { ns: 0.35 });
  def('leaf', 'white', 0.55, 0, { ns: 0, dbl: true });
  def('water', 'white', 0.04, 0.6, { ns: 0, tint: '#2f8f96', cls: 'flat', flags: 128 });
  def('bark', 'white', 0.95, 0, { scan: 'bark', um: 1, mean: [0.60, 0.56, 0.50], ns: 0, sn: 1.4, thin: true });
  def('flags', 'white', 0.75, 0, { scan: 'flags', um: 3, mean: [0.35, 0.33, 0.29], macro: 0.9, ns: 0, sn: 2.2, dirt: 0.16 });
  def('clay', 'white', 0.85, 0, { scan: 'plaster', um: 1, mean: [1, 1, 1], ns: 0, sn: 1.5 });   // terracotta pots (the colour comes with the vertices)

  def('drystone', 'white', 0.95, 0, { scan: 'drystone', um: 2.5, mean: [0.40, 0.365, 0.30], macro: 1, ns: 0, sn: 1.4, dirt: 0.45 });   // the lemon terraces' walls
  def('turf', 'white', 0.96, 0, { scan: 'meadow', um: 1, mean: [1, 1, 1], ns: 0, sn: 1.1, flags: 32 });   // the ground on top of them
  def('earth', 'white', 0.96, 0, { scan: 'scree', um: 1.7, mean: [0.150, 0.108, 0.075], macro: 0.5, ns: 0, sn: 1.6, dirt: 0 });   // the beds of trees in paving
  def('road', 'white', 0.92, 0, { scan: 'asphalt', um: 4, mean: [0.168, 0.160, 0.147], macro: 0.8, ns: 0, sn: 1.5, dirt: 0.34, flags: 8 });
  def('roadsign', 'roadsigns', 0.4, 0, { ns: 0 });
  def('canvas', 'white', 0.92, 0, { ns: 0, dbl: true, flags: 320 });   // sailcloth, its colours with the vertices: parasols
  def('stick', 'white', 0.6, 0, { ns: 0, flags: 64 });   // what holds it open

  // ------------------------------------------------------------------ painting helpers
  function canvas(n) { var c = document.createElement('canvas'); c.width = c.height = n; return c; }
  // tileable value noise, summed octaves
  function tnoise(n, period, seed) {
    var g = new Float32Array(period * period), rnd = M.rng(seed), out = new Float32Array(n * n);
    for (var i = 0; i < g.length; i++) g[i] = rnd();
    for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) {
      var fx = x / n * period, fy = y / n * period, xi = Math.floor(fx), yi = Math.floor(fy), tx = fx - xi, ty = fy - yi;
      tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
      var a = g[(yi % period) * period + xi % period], b = g[(yi % period) * period + (xi + 1) % period];
      var c = g[((yi + 1) % period) * period + xi % period], d = g[((yi + 1) % period) * period + (xi + 1) % period];
      out[y * n + x] = (a + (b - a) * tx) * (1 - ty) + (c + (d - c) * tx) * ty;
    }
    return out;
  }
  function fbm(n, seed, periods, amps) {
    var out = new Float32Array(n * n);
    for (var k = 0; k < periods.length; k++) { var t = tnoise(n, periods[k], seed + k * 17); for (var i = 0; i < out.length; i++) out[i] += t[i] * amps[k]; }
    return out;
  }
  function paint(c, fn) {
    var n = c.width, x = c.getContext('2d'), img = x.createImageData(n, n), d = img.data;
    for (var j = 0; j < n; j++) for (var i = 0; i < n; i++) { var o = (j * n + i) * 4, v = fn(i, j); d[o] = v[0]; d[o + 1] = v[1]; d[o + 2] = v[2]; d[o + 3] = 255; }
    x.putImageData(img, 0, 0); return x;
  }
  // draw something nine times, shifted by the canvas size, so strokes that leave one edge come back on the other
  function tile(x, n, fn) { for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) { x.save(); x.translate(dx * n, dy * n); fn(); x.restore(); } }
  function grey(v, a) { v = Math.round(M.clamp(v, 0, 255)); return 'rgba(' + v + ',' + v + ',' + v + ',' + (a == null ? 1 : a) + ')'; }
  function rgb(r, g, b, a) { return 'rgba(' + Math.round(r) + ',' + Math.round(g) + ',' + Math.round(b) + ',' + (a == null ? 1 : a) + ')'; }

  // ------------------------------------------------------------------ the layers
  var PAINT = {};
  PAINT.white = function (c) { var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.width); };
  function stuccoBase(c, seed, contrast) {
    var n = c.width, h = fbm(n, seed, [3, 7, 19, 53], [0.4, 0.3, 0.2, 0.1]), rnd = M.rng(seed * 7 + 1);
    var x = paint(c, function (i, j) { var v = h[j * n + i], g = 226 + (v - 0.5) * contrast + (M.hash2(i * 1.3, j * 1.7) - 0.5) * 9; return [g + 5, g + 2, g - 5]; });
    // hairline cracks
    x.lineWidth = Math.max(1, n / 512);
    for (var k = 0; k < 7; k++) {
      var px = rnd() * n, py = rnd() * n, a = rnd() * 6.28;
      x.strokeStyle = grey(120, 0.28);
      tile(x, n, function () {
        x.beginPath(); x.moveTo(px, py); var qx = px, qy = py, aa = a;
        for (var s = 0; s < 14; s++) { aa += (rnd() - 0.5) * 0.9; qx += Math.cos(aa) * n * 0.025; qy += Math.sin(aa) * n * 0.025 + n * 0.006; x.lineTo(qx, qy); }
        x.stroke();
      });
    }
    return x;
  }
  // old lime plaster: rain streaks, flaked patches showing the darker render underneath, repaint patches
  function agedBase(c, seed) {
    var n = c.width, x = stuccoBase(c, seed, 60), rnd = M.rng(seed * 3 + 5), s = n / 512;
    for (var k = 0; k < 12; k++) {
      var sx = rnd() * n, sy = rnd() * n, len = n * (0.18 + rnd() * 0.5), w = (3 + rnd() * 12) * s, dark = rnd() < 0.75;
      tile(x, n, function () {
        var g = x.createLinearGradient(0, sy, 0, sy + len);
        g.addColorStop(0, dark ? 'rgba(92,84,70,0.17)' : 'rgba(255,252,244,0.2)'); g.addColorStop(1, dark ? 'rgba(92,84,70,0)' : 'rgba(255,252,244,0)');
        x.fillStyle = g; x.fillRect(sx, sy, w, len);
      });
    }
    for (k = 0; k < 2; k++) {   // a patch or two where the plaster has gone thin
      var fx = rnd() * n, fy = rnd() * n, fr = n * (0.05 + rnd() * 0.05);
      tile(x, n, function () {
        var g2 = x.createRadialGradient(fx, fy, fr * 0.2, fx, fy, fr); g2.addColorStop(0, 'rgba(176,160,138,0.3)'); g2.addColorStop(1, 'rgba(176,160,138,0)');
        x.fillStyle = g2; x.save(); x.translate(fx, fy); x.scale(1.6, 0.8); x.translate(-fx, -fy); x.beginPath(); x.arc(fx, fy, fr, 0, 6.283); x.fill(); x.restore();
      });
    }
    for (k = 0; k < 3; k++) {   // repaint patches
      var rx = rnd() * n, ry = rnd() * n;
      tile(x, n, function () { x.fillStyle = 'rgba(255,250,240,0.16)'; x.fillRect(rx, ry, n * (0.1 + rnd() * 0.2), n * (0.08 + rnd() * 0.15)); });
    }
    return x;
  }
  // One bay of a house front painted flat: plaster with a shuttered window. Houses map one tile per bay and storey
  // (3.2 m), so their real windows (drawn only near the camera) sit exactly over these. Window: 0.316 of the tile
  // wide, from 1.0 to 2.5 m up; each shutter 0.17 of the tile.
  X.BAY = { hw: 0.158, sh: 0.17, y0: 1.0 / 3.2, y1: 2.5 / 3.2 };
  function facadeLayer(c, seed, variant) {
    var n = c.width, x = agedBase(c, seed), Bz = X.BAY;
    var wl = n * (0.5 - Bz.hw), wr = n * (0.5 + Bz.hw), yt = n * (1 - Bz.y1), yb = n * (1 - Bz.y0), sw = n * Bz.sh;
    // stain under the sill, soft shadow under the lintel
    var g = x.createLinearGradient(0, yb, 0, yb + n * 0.22); g.addColorStop(0, 'rgba(90,82,70,0.22)'); g.addColorStop(1, 'rgba(90,82,70,0)');
    x.fillStyle = g; x.fillRect(wl - n * 0.02, yb, (wr - wl) + n * 0.04, n * 0.22);
    x.fillStyle = '#20262b'; x.fillRect(wl, yt, wr - wl, yb - yt);
    x.fillStyle = 'rgba(190,200,205,0.35)'; x.fillRect(wl + n * 0.012, yt + n * 0.012, (wr - wl) / 2 - n * 0.018, yb - yt - n * 0.024);   // a pane catching the sky
    x.strokeStyle = '#e9e4d8'; x.lineWidth = Math.max(1.5, n / 170); x.strokeRect(wl, yt, wr - wl, yb - yt);
    x.beginPath(); x.moveTo(n / 2, yt); x.lineTo(n / 2, yb); x.stroke();
    // shutters, open against the wall (variant 1: closed over the window)
    var sc = variant ? '#7c9584' : '#6f8a7a';
    function shutter(x0, w) {
      x.fillStyle = sc; x.fillRect(x0, yt, w, yb - yt);
      x.strokeStyle = 'rgba(30,45,38,0.35)'; x.lineWidth = Math.max(1, n / 512);
      for (var yy = yt + 3; yy < yb; yy += Math.max(3, n / 110)) { x.beginPath(); x.moveTo(x0 + 2, yy); x.lineTo(x0 + w - 2, yy); x.stroke(); }
      x.strokeStyle = 'rgba(30,45,38,0.5)'; x.strokeRect(x0, yt, w, yb - yt);
    }
    if (variant) { shutter(wl, (wr - wl) / 2); shutter(n / 2, (wr - wl) / 2); }
    else { shutter(wl - sw - n * 0.012, sw); shutter(wr + n * 0.012, sw); }
    x.fillStyle = '#e4ded0'; x.fillRect(wl - n * 0.03, yb, (wr - wl) + n * 0.06, n * 0.035);   // sill
    x.fillStyle = 'rgba(40,36,30,0.3)'; x.fillRect(wl - n * 0.03, yb + n * 0.035, (wr - wl) + n * 0.06, n * 0.012);
  }
  PAINT.facade = function (c) { facadeLayer(c, 13, 0); };
  // majolica fish-scale tiles: yellow, green and blue glaze in zigzag bands (the church domes)
  PAINT.majolica = function (c) {
    var n = c.width, rows = 12, cols = 8, COLS = [[236, 190, 44], [34, 122, 78], [236, 190, 44], [40, 92, 150]];
    paint(c, function (i, j) {
      var v = j / n * rows, r = Math.floor(v), fv = v - r, u = i / n * cols + (r % 2) * 0.5, cu = Math.floor(u), fu = u - cu;
      // a scale is a disc hanging from the row above; where two discs miss, the scale of the row above shows
      var dx = fu - 0.5, dy = fv - 0.15, in1 = dx * dx + dy * dy * 0.55 < 0.26;
      var rr = in1 ? r : r - 1, cc = in1 ? cu : Math.floor(u + 0.5);
      var k = ((rr + Math.floor(cc / 2) * 0) % 4 + 4) % 4, zig = (Math.floor((cc + (rr % 2 ? 0 : 0)) / 1) + rr) % 4;
      var col = COLS[((zig % 4) + 4) % 4];
      var edge = in1 ? Math.abs(Math.sqrt(dx * dx + dy * dy * 0.55) - 0.5) < 0.035 : false;
      var sh = edge ? 0.5 : 0.82 + 0.3 * (1 - fv) + (M.hash2(cc * 3.3, rr * 7.7) - 0.5) * 0.14;
      return [col[0] * sh, col[1] * sh, col[2] * sh];
    });
  };
  // wrought-iron railing, cut out: 1 tile = 1 m wide and 1 m tall
  // a metre of iron railing: a flat handrail, a row of rings under it, square bars between two thin rails
  PAINT.rail = function (c, mask) {
    var n = c.width, x = c.getContext('2d'), m = mask.getContext('2d'), i;
    x.fillStyle = '#242220'; x.fillRect(0, 0, n, n);
    m.fillStyle = '#000'; m.fillRect(0, 0, n, n); m.fillStyle = '#fff'; m.strokeStyle = '#fff';
    m.fillRect(0, 0, n, n * 0.045); m.fillRect(0, n * 0.165, n, n * 0.016); m.fillRect(0, n * 0.93, n, n * 0.02);
    for (i = 0; i < 8; i++) {
      m.fillRect((i + 0.5) / 8 * n - n * 0.008, n * 0.17, n * 0.016, n * 0.83);
      m.lineWidth = n * 0.012; m.beginPath(); m.arc((i + 0.5) / 8 * n, n * 0.105, n * 0.052, 0, 6.283); m.stroke();
      if (i % 2) { m.beginPath(); m.arc((i + 0.5) / 8 * n - n * 0.035, n * 0.52, n * 0.035, -1.2, 1.7); m.stroke(); m.beginPath(); m.arc((i + 0.5) / 8 * n + n * 0.035, n * 0.52, n * 0.035, 1.45, 4.35); m.stroke(); }
    }
  };
  PAINT.signs = function (c) {
    var n = c.width, x = c.getContext('2d'), cw = n / 2, ch = n / 8;
    var BG = ['#efe6cf', '#23402f', '#6e1f24', '#1f3350', '#d9b45a', '#f3efe6', '#2b2a28', '#8a3b22'], FG = ['#3a2c1c', '#f0e6c8', '#f3e4c0', '#f2ead8', '#3a2412', '#1f3a5c', '#e9c66a', '#f6ead2'];
    X.SIGNS.forEach(function (name, i) {
      var cx = (i % 2) * cw, cy = Math.floor(i / 2) * ch, k = (i * 3 + (i >> 1)) % BG.length;
      x.fillStyle = BG[k]; x.fillRect(cx, cy, cw, ch);
      x.strokeStyle = FG[k]; x.lineWidth = Math.max(1, n / 300); x.strokeRect(cx + ch * 0.1, cy + ch * 0.1, cw - ch * 0.2, ch - ch * 0.2);
      x.fillStyle = FG[k]; x.textAlign = 'center'; x.textBaseline = 'middle';
      var fs = ch * 0.44; x.font = '600 ' + fs + 'px Georgia, "Times New Roman", serif';
      var w = x.measureText(name).width, max = cw - ch * 0.5; if (w > max) { fs *= max / w; x.font = '600 ' + fs + 'px Georgia, "Times New Roman", serif'; }
      x.fillText(name, cx + cw / 2, cy + ch / 2 + fs * 0.04);
    });
  };
  // road signs, four by four, the plain shapes any driver knows. A triangle (cells 0-3, one metre to a cell), a disc (4-6,
  // 0.7 m), a square plate (7-11, 0.8 m); the last row holds two long ones (12 and 14, half a cell high)
  PAINT.roadsigns = function (c) {
    var n = c.width, x = c.getContext('2d'), S = n / 4, RED = '#b3261c', INK = '#1b1a18', PALE = '#efece2', BLUE = '#1d4f91', P2 = Math.PI * 2, i;
    x.fillStyle = PALE; x.fillRect(0, 0, n, n); x.lineJoin = 'round'; x.lineCap = 'round';
    function cell(i, fn) { x.save(); x.beginPath(); x.rect((i % 4) * S, Math.floor(i / 4) * S, i > 11 ? S * 2 : S, S); x.clip(); x.translate((i % 4) * S + S / 2, Math.floor(i / 4) * S + S / 2); x.scale(S, S); fn(); x.restore(); }   // drawn in cells, from the middle, y down
    function path(P, close) { x.beginPath(); P.forEach(function (p, k) { if (k) x.lineTo(p[0], p[1]); else x.moveTo(p[0], p[1]); }); if (close) x.closePath(); }
    function text(t, y, h, col, wide) { x.fillStyle = col; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 ' + h + 'px "Arial Narrow", Arial, sans-serif'; x.save(); x.translate(0, y); var w = x.measureText(t).width; if (w > wide) x.scale(wide / w, 1); x.fillText(t, 0, 0); x.restore(); }
    var TRI = [[-0.45, 0.39], [0.45, 0.39], [0, -0.39]];
    function tri(fn) { return function () { x.fillStyle = RED; x.fillRect(-0.5, -0.5, 1, 1); x.save(); x.translate(0, 0.07); x.scale(0.72, 0.72); x.translate(0, -0.05); path(TRI, true); x.fillStyle = PALE; x.fill(); x.restore(); x.strokeStyle = x.fillStyle = INK; fn(); }; }
    cell(0, tri(function () { x.lineWidth = 0.075; x.beginPath(); x.moveTo(0.05, 0.27); x.bezierCurveTo(0.05, 0.12, -0.12, 0.16, -0.1, 0.02); x.stroke(); path([[-0.19, 0.04], [-0.02, 0.04], [-0.1, -0.1]], true); x.fill(); }));   // a bend
    cell(1, tri(function () { path([[-0.24, 0.28], [-0.24, 0.0], [-0.14, 0.05], [-0.1, 0.16], [-0.02, 0.19], [0.02, 0.28]], true); x.fill(); [[0, 0.02, 0.045], [0.08, 0.13, 0.04], [0.15, 0.24, 0.045], [0.04, 0.12, 0.026]].forEach(function (q) { x.beginPath(); x.arc(q[0], q[1], q[2], 0, P2); x.fill(); }); }));   // falling rocks
    cell(2, tri(function () { x.lineWidth = 0.045; [-1, 1].forEach(function (s) { x.beginPath(); x.moveTo(s * 0.17, 0.27); x.lineTo(s * 0.17, 0.2); x.lineTo(s * 0.07, 0.12); x.lineTo(s * 0.07, -0.04); x.stroke(); }); }));   // the road narrows
    cell(3, tri(function () { path([[-0.045, -0.1], [0.045, -0.1], [0.025, 0.13], [-0.025, 0.13]], true); x.fill(); x.beginPath(); x.arc(0, 0.215, 0.042, 0, P2); x.fill(); }));
    function disc(fn) { return function () { x.fillStyle = RED; x.fillRect(-0.5, -0.5, 1, 1); x.fillStyle = PALE; x.beginPath(); x.arc(0, 0, 0.325, 0, P2); x.fill(); fn(); }; }
    cell(4, disc(function () { text('50', 0.02, 0.4, INK, 0.5); }));
    cell(5, disc(function () { [[-0.14, INK], [0.14, RED]].forEach(function (q) { x.fillStyle = q[1]; x.fillRect(q[0] - 0.1, -0.02, 0.2, 0.09); x.fillRect(q[0] - 0.065, -0.09, 0.13, 0.08); x.fillRect(q[0] - 0.095, 0.06, 0.045, 0.05); x.fillRect(q[0] + 0.05, 0.06, 0.045, 0.05); }); }));   // no overtaking
    cell(6, function () { x.fillStyle = BLUE; x.fillRect(-0.5, -0.5, 1, 1); x.strokeStyle = x.fillStyle = PALE; x.lineWidth = 0.1; path([[-0.16, -0.16], [0.1, 0.1]]); x.stroke(); path([[0.2, 0.2], [0.17, -0.06], [-0.06, 0.17]], true); x.fill(); });   // keep right
    function chevron(s) { return function () { x.fillStyle = INK; x.fillRect(-0.5, -0.5, 1, 1); x.fillStyle = PALE; path([[-0.2 * s, -0.42], [0.06 * s, -0.42], [0.3 * s, 0], [0.06 * s, 0.42], [-0.2 * s, 0.42], [0.04 * s, 0]], true); x.fill(); }; }
    cell(7, chevron(1)); cell(8, chevron(-1));
    cell(9, function () { x.fillStyle = BLUE; x.fillRect(-0.5, -0.5, 1, 1); x.strokeStyle = PALE; x.lineWidth = 0.02; x.strokeRect(-0.44, -0.44, 0.88, 0.88); text('P', 0.04, 0.74, PALE, 0.8); });
    [10, 11].forEach(function (i) { cell(i, function () { x.fillStyle = '#e8e4d8'; x.fillRect(-0.5, -0.5, 1, 1); text('SP 88', -0.2, 0.2, INK, 0.8); text(i === 10 ? '9' : '10', 0.14, 0.42, INK, 0.7); }); });
    cell(12, function () { x.translate(0.5, 0); x.fillStyle = '#5c3a22'; x.fillRect(-1, -0.25, 2, 0.5); x.strokeStyle = PALE; x.lineWidth = 0.014; x.strokeRect(-0.97, -0.225, 1.94, 0.45); text('BELVEDERE', 0.015, 0.24, PALE, 1.3); path([[0.74, -0.09], [0.88, 0], [0.74, 0.09]]); x.lineWidth = 0.045; x.stroke(); });
    cell(14, function () { x.translate(0.5, 0); x.fillStyle = '#cfc8b9'; x.fillRect(-1, -0.25, 2, 0.5); x.strokeStyle = 'rgba(60,52,42,.5)'; x.lineWidth = 0.012; x.strokeRect(-0.95, -0.2, 1.9, 0.4); x.font = '600 0.2px Georgia, "Times New Roman", serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = 'rgba(255,250,236,.6)'; x.fillText('GALLERIA SPERONE', 0.006, 0.028, 1.74); x.fillStyle = '#4a4238'; x.fillText('GALLERIA SPERONE', 0, 0.02, 1.74); });
  };
  // awnings and umbrellas: four striped cloths side by side (terracotta, green, navy, yellow against cream)
  PAINT.awning = function (c) {
    var n = c.width, x = c.getContext('2d'), CO = ['#b9502f', '#3f7350', '#2c4f7c', '#e2b23a'];
    for (var q = 0; q < 4; q++) for (var s = 0; s < 8; s++) {
      x.fillStyle = s % 2 ? '#f4eede' : CO[q]; x.fillRect((q * 8 + s) * n / 32, 0, n / 32 + 1, n);
    }
    var g = x.createLinearGradient(0, 0, 0, n); g.addColorStop(0, 'rgba(0,0,0,0.0)'); g.addColorStop(1, 'rgba(60,40,20,0.18)');
    x.fillStyle = g; x.fillRect(0, 0, n, n);
  };
  // the cathedral's striped front above the porch: bands of pale and grey stone, a row of interlaced blind arches,
  // three windows; the top 36 % is the gable with its gold mosaic field (mapped onto a triangle)
  // The cathedral's mosaics. Below the diagonal: half its gable, from the middle (u 0) to one corner (u 1), up to the peak
  // (v 1); the front shows it twice, mirrored. Above the diagonal, round (0.8, 0.8): the field over each door
  PAINT.duomo = function (c) {
    var n = c.width, x = c.getContext('2d'), W = 10.35, H = 5.56, i, k, a, P2 = Math.PI * 2;
    var BLUE = '#1f4478', DEEP = '#16335c', GOLD = '#e0b24a', PALE = '#f0e2b4', GREEN = '#2f6b45', LEAF = '#4b8a52', LEMON = '#f2cf3c', RED = '#a8452f';
    function dot(cx, cy, r, f) { x.fillStyle = f; x.beginPath(); x.arc(cx, cy, r, 0, P2); x.fill(); }
    x.fillStyle = GOLD; x.fillRect(0, 0, n, n);
    x.save(); x.setTransform(n / W, 0, 0, -n / H, 0, n);   // metres from the middle of the gable's foot, y up
    var g = x.createRadialGradient(0, 2.3, 1.2, 0, 2.3, 9); g.addColorStop(0, '#f0cd6a'); g.addColorStop(0.45, '#d9a840'); g.addColorStop(1, '#a87a2a'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    // the sea along the foot: three rows of waves
    for (k = 2; k >= 0; k--) for (i = -1; i < 24; i++) { a = i * 0.5 + (k % 2) * 0.25; dot(a, 0.28 + k * 0.2, 0.27, k % 2 ? BLUE : DEEP); x.strokeStyle = PALE; x.lineWidth = 0.035; x.beginPath(); x.arc(a, 0.28 + k * 0.2, 0.25, 0.5, 2.64); x.stroke(); }
    // lemon trees on a low hill, smaller towards the corner
    [[3.15, 2.75], [5.35, 1.95], [7.25, 1.2]].forEach(function (t) {
      var h = t[1], r = h * 0.27, by = 0.86;
      x.fillStyle = GREEN; x.beginPath(); x.ellipse(t[0], 0.8, h * 0.42, 0.16, 0, 0, P2); x.fill();
      x.strokeStyle = '#5d3d22'; x.lineWidth = h * 0.055; x.beginPath(); x.moveTo(t[0], by); x.lineTo(t[0], by + h * 0.45); x.moveTo(t[0], by + h * 0.26); x.lineTo(t[0] - r * 0.6, by + h * 0.5); x.moveTo(t[0], by + h * 0.26); x.lineTo(t[0] + r * 0.6, by + h * 0.5); x.stroke();
      [[-0.7, 0], [0.7, 0], [0, 0.35], [-0.42, 0.75], [0.42, 0.75], [0, 1.05]].forEach(function (q) { dot(t[0] + q[0] * r, by + h * 0.52 + q[1] * r, r * 0.62, GREEN); });
      for (i = 0; i < 22; i++) { a = i * 2.4; var q = Math.sqrt(i / 22) * r * 1.15; x.fillStyle = i % 3 ? LEAF : '#7fae5e'; x.beginPath(); x.ellipse(t[0] + Math.cos(a) * q, by + h * 0.62 + Math.sin(a) * q * 0.95, r * 0.17, r * 0.08, a, 0, P2); x.fill(); }
      for (i = 0; i < 8; i++) { a = i * 2.4 + 0.7; q = Math.sqrt((i + 0.5) / 8) * r * 1.05; dot(t[0] + Math.cos(a) * q, by + h * 0.6 + Math.sin(a) * q, Math.max(0.065, r * 0.13), LEMON); }
    });
    // the roundel: a sun over a branch of lemons
    dot(0, 2.45, 1.72, PALE); dot(0, 2.45, 1.62, RED); dot(0, 2.45, 1.5, PALE); dot(0, 2.45, 1.42, BLUE); dot(0, 2.45, 0.98, DEEP);
    for (i = 0; i < 16; i++) { a = i / 16 * P2; var l = i % 2 ? 1.12 : 1.32; x.fillStyle = i % 2 ? PALE : GOLD; x.beginPath(); x.moveTo(Math.cos(a - 0.13) * 0.62, 2.45 + Math.sin(a - 0.13) * 0.62); x.lineTo(Math.cos(a) * l, 2.45 + Math.sin(a) * l); x.lineTo(Math.cos(a + 0.13) * 0.62, 2.45 + Math.sin(a + 0.13) * 0.62); x.fill(); }
    dot(0, 2.45, 0.66, GOLD); dot(0, 2.45, 0.56, PALE);
    x.fillStyle = GREEN; [0.6, 2.54].forEach(function (b) { x.beginPath(); x.ellipse(Math.cos(b) * 0.3, 2.6 + Math.sin(b) * 0.2, 0.26, 0.1, b, 0, P2); x.fill(); });
    x.fillStyle = LEMON; x.beginPath(); x.ellipse(0, 2.36, 0.27, 0.35, 0, 0, P2); x.fill();
    // a scroll of leaves up the slope, and the frame
    for (i = 0; i < 40; i++) { var t = 0.06 + i / 40 * 0.9, sx = W * t, sy = H * (1 - t) - 0.72; if (sy < 0.95 || sx < 1.9) continue; x.fillStyle = i % 2 ? GREEN : LEAF; x.beginPath(); x.ellipse(sx, sy + (i % 2 ? 0.12 : -0.12), 0.15, 0.06, i % 2 ? 0.9 : -1.6, 0, P2); x.fill(); }
    function edge(d, w, f) { x.strokeStyle = f; x.lineWidth = w; x.beginPath(); x.moveTo(-0.2, H - d + 0.1); x.lineTo(W + 0.2, -d - 0.1); x.stroke(); }
    edge(0.2, 0.46, DEEP); edge(0.2, 0.3, PALE); for (i = 0; i < 60; i++) { t = i / 60; x.fillStyle = i % 2 ? RED : BLUE; x.beginPath(); x.ellipse(W * t, H * (1 - t) - 0.2, 0.075, 0.075, 0, 0, P2); x.fill(); }
    x.fillStyle = DEEP; x.fillRect(0, 0, W, 0.1);
    x.restore();
    // over the doors
    x.save(); x.beginPath(); x.moveTo(n, n * 0.04); x.lineTo(n, n * 0.3); x.lineTo(n * 0.62, n * 0.3); x.lineTo(n * 0.62, n * 0.04); x.clip(); x.setTransform(n * 0.06, 0, 0, -n * 0.08, n * 0.8, n * 0.22);
    x.fillStyle = '#c99a3c'; x.fillRect(-3, -1, 6, 4); dot(0, 0.7, 0.5, DEEP); dot(0, 0.7, 0.44, PALE); dot(0, 0.7, 0.38, BLUE); for (i = 0; i < 8; i++) { a = i / 8 * P2; x.fillStyle = PALE; x.beginPath(); x.ellipse(Math.cos(a) * 0.2, 0.7 + Math.sin(a) * 0.2, 0.13, 0.05, a, 0, P2); x.fill(); } dot(0, 0.7, 0.09, LEMON);
    [-1, 1].forEach(function (e) { x.strokeStyle = GREEN; x.lineWidth = 0.05; x.beginPath(); x.moveTo(e * 0.5, 0.42); x.quadraticCurveTo(e * 0.85, 0.7, e * 1.3, 0.3); x.stroke(); for (i = 0; i < 7; i++) { a = 0.55 + i * 0.11; x.fillStyle = i % 2 ? LEAF : GREEN; x.beginPath(); x.ellipse(e * a, 0.52 - Math.abs(a - 0.85) * 0.3 + (i % 2 ? 0.1 : -0.08), 0.1, 0.045, e * (i % 2 ? 0.9 : -0.7), 0, P2); x.fill(); } dot(e * 0.8, 0.36, 0.07, LEMON); });
    x.fillStyle = DEEP; x.fillRect(-3, 0, 6, 0.1);
    x.restore();
    // set in small stones, each a little lighter or darker, the gold ones the most
    var im = x.getImageData(0, 0, n, n), d = im.data, s = Math.max(2, Math.round(n / 170));
    for (var j = 0; j < n; j++) for (i = 0; i < n; i++) {
      k = (j * n + i) * 4; var cj = Math.floor(j / s), ci = Math.floor((i + (cj % 2) * s * 0.5) / s), gold = d[k] > 150 && d[k + 2] < 120, v = 1 + (M.hash2(ci * 1.7, cj * 2.3) - 0.5) * (gold ? 0.42 : 0.26); if (j % s === 0) v *= 0.86;
      d[k] = Math.min(255, d[k] * v); d[k + 1] = Math.min(255, d[k + 1] * v); d[k + 2] = Math.min(255, d[k + 2] * v);
    }
    x.putImageData(im, 0, 0);
  };
  // riggiole, glazed by hand (floors, stair risers, church friezes): four make a rosette in faded blue and ochre
  PAINT.tiles = function (c) {
    var n = c.width, x = c.getContext('2d'), k = 4, s = n / k, i, j, q, rnd = M.rng(31);
    var BLUE = '#7d93a8', PALE = '#b9c3c8', OCHRE = '#c9a566', SAGE = '#93a184';
    for (j = 0; j < k; j++) for (i = 0; i < k; i++) {
      var g = 214 + rnd() * 16; x.fillStyle = rgb(g + 5, g, g - 16); x.fillRect(i * s, j * s, s, s);
      x.save(); x.beginPath(); x.rect(i * s, j * s, s, s); x.clip(); x.translate((i + (i % 2 ? 0 : 1)) * s, (j + (j % 2 ? 0 : 1)) * s); x.scale(i % 2 ? 1 : -1, j % 2 ? 1 : -1);   // (0, 0): where the four meet
      x.lineWidth = s * 0.035; x.strokeStyle = BLUE;
      x.beginPath(); x.arc(0, 0, s * 0.8, 0, 1.571); x.stroke(); x.beginPath(); x.arc(0, 0, s * 0.72, 0, 1.571); x.lineWidth = s * 0.012; x.stroke();
      for (q = 0; q < 3; q++) { var a = q * 0.7854; x.save(); x.rotate(a); x.fillStyle = q === 1 ? PALE : BLUE; x.beginPath(); x.moveTo(s * 0.16, 0); x.quadraticCurveTo(s * 0.4, -s * 0.17, s * 0.66, 0); x.quadraticCurveTo(s * 0.4, s * 0.17, s * 0.16, 0); x.fill(); x.fillStyle = q === 1 ? BLUE : PALE; x.beginPath(); x.moveTo(s * 0.26, 0); x.quadraticCurveTo(s * 0.4, -s * 0.07, s * 0.55, 0); x.quadraticCurveTo(s * 0.4, s * 0.07, s * 0.26, 0); x.fill(); x.restore(); }
      x.fillStyle = OCHRE; x.beginPath(); x.arc(0, 0, s * 0.17, 0, 6.283); x.fill(); x.fillStyle = '#e3dcc8'; x.beginPath(); x.arc(0, 0, s * 0.075, 0, 6.283); x.fill();
      x.fillStyle = SAGE; x.beginPath(); x.arc(s, s, s * 0.3, 0, 6.283); x.fill(); x.fillStyle = '#ddd5c0'; x.beginPath(); x.arc(s, s, s * 0.2, 0, 6.283); x.fill(); x.fillStyle = OCHRE; x.beginPath(); x.arc(s, s, s * 0.1, 0, 6.283); x.fill();
      x.restore();
      x.strokeStyle = 'rgba(112,102,84,0.55)'; x.lineWidth = Math.max(1, n / 340); x.strokeRect(i * s, j * s, s, s);
    }
    for (q = 0; q < 260; q++) { x.fillStyle = 'rgba(' + (rnd() < 0.6 ? '236,230,214,' : '90,80,64,') + (rnd() * 0.1).toFixed(3) + ')'; x.beginPath(); x.ellipse(rnd() * n, rnd() * n, n * (0.004 + rnd() * 0.05), n * (0.003 + rnd() * 0.02), rnd() * 3, 0, 6.283); x.fill(); }   // wear
  };

  // a carpet, its long side up: border, field and medallion, one quarter drawn four times
  PAINT.rug = function (c) {
    var n = c.width, x = c.getContext('2d'), h = n / 2, RED = '#7d2a26', NAVY = '#22304a', SAND = '#cdb083', BLUE = '#5d7f93', ROSE = '#b2604a', i;
    x.fillStyle = SAND; x.fillRect(0, 0, n, n);
    function el(px, py, a, b, col, r) { x.fillStyle = col; x.beginPath(); x.ellipse(px * h, py * h, a * h, b * h, r || 0, 0, 6.283); x.fill(); }
    function flower(px, py, s, a, b) { for (var k = 0; k < 6; k++) el(px + Math.cos(k * 1.047) * s * 0.62, py + Math.sin(k * 1.047) * s * 0.42, s * 0.4, s * 0.27, a, k * 1.047); el(px, py, s * 0.34, s * 0.23, b); }
    for (i = 0; i < 4; i++) {
      x.save(); x.translate(h, h); x.scale(i % 2 ? -1 : 1, i > 1 ? -1 : 1);   // (0, 0): the middle of the carpet; 1: its edge
      x.fillStyle = NAVY; x.fillRect(0, 0, h * 0.95, h * 0.965); x.fillStyle = SAND; x.fillRect(0, 0, h * 0.71, h * 0.8); x.fillStyle = RED; x.fillRect(0, 0, h * 0.685, h * 0.783);
      for (var k = 0; k < 6; k++) { flower(0.83, 0.07 + k * 0.145, 0.1, k % 2 ? ROSE : SAND, k % 2 ? SAND : BLUE); if (k < 5) el(0.83, 0.142 + k * 0.145, 0.025, 0.02, BLUE); } for (k = 0; k < 4; k++) { flower(0.09 + k * 0.2, 0.882, 0.1, k % 2 ? SAND : ROSE, k % 2 ? BLUE : SAND); }
      el(0.685, 0.783, 0.34, 0.24, SAND); el(0.685, 0.783, 0.315, 0.222, NAVY); flower(0.56, 0.695, 0.13, ROSE, SAND);   // the corner piece
      x.fillStyle = RED; x.strokeStyle = SAND; x.lineWidth = n * 0.006;
      [[0.36, 0.46, SAND], [0.335, 0.435, NAVY], [0.24, 0.31, SAND], [0.222, 0.29, RED]].forEach(function (q) { x.fillStyle = q[2]; x.beginPath(); x.moveTo(0, -1); x.lineTo(0, q[1] * h); x.quadraticCurveTo(q[0] * h * 0.42, q[1] * h * 0.74, q[0] * h * 0.62, q[1] * h * 0.6); x.quadraticCurveTo(q[0] * h * 0.72, q[1] * h * 0.3, q[0] * h, 0); x.lineTo(0, -1); x.fill(); });
      flower(0.0, 0.0, 0.17, SAND, BLUE); flower(0.17, 0.2, 0.07, SAND, ROSE); flower(0, 0.36, 0.06, ROSE, SAND); flower(0.28, 0, 0.06, ROSE, SAND);
      [[0.5, 0.12], [0.42, 0.34], [0.55, 0.4], [0.2, 0.52], [0.34, 0.62], [0.1, 0.68], [0.6, 0.25]].forEach(function (q, k) { flower(q[0], q[1], 0.062, k % 2 ? SAND : BLUE, k % 2 ? NAVY : SAND); el(q[0] + 0.07, q[1] + 0.05, 0.03, 0.012, ROSE, 0.7); });
      x.restore();
    }
    var y, rnd = M.rng(5); for (y = 0; y < n; y++) { x.fillStyle = rnd() < 0.5 ? 'rgba(0,0,0,' + rnd() * 0.13 + ')' : 'rgba(255,240,210,' + rnd() * 0.09 + ')'; x.fillRect(0, y, n, 1); }   // the wool's own bands
    x.fillStyle = '#d9cba8'; x.fillRect(0, 0, n, n * 0.012); x.fillRect(0, n * 0.988, n, n * 0.012);
  };
  // four shelves of books, 1.5 m of each: leather and cloth spines, gilt bands, a few leaning, a few gaps
  PAINT.books = function (c) {
    var n = c.width, x = c.getContext('2d'), rnd = M.rng(12), h = n / 4, COL = ['#5e2320', '#2d4437', '#2a3650', '#7b5a34', '#3b2e28', '#a58d66', '#4c2f38', '#37504f', '#6b452d', '#b7a47e', '#26262a', '#7d3a2c'], r, i;
    x.fillStyle = '#17110c'; x.fillRect(0, 0, n, n);
    for (r = 0; r < 4; r++) for (var u = 0; u < n;) {
      var set = rnd() < 0.3 ? 3 + Math.floor(rnd() * 5) : 1, w0 = n * (0.014 + rnd() * 0.02), hh = h * (0.6 + rnd() * 0.27), col = COL[Math.floor(rnd() * COL.length)]; if (rnd() < 0.05) { u += w0 * 2; continue; }
      for (i = 0; i < set && u < n; i++) {
        var w = set > 1 ? w0 : w0 * (0.8 + rnd() * 0.4), y0 = (r + 1) * h - hh, g = x.createLinearGradient(u, 0, u + w, 0); x.fillStyle = col; x.fillRect(u, y0, w - 1, hh);
        g.addColorStop(0, 'rgba(0,0,0,0.5)'); g.addColorStop(0.3, 'rgba(255,240,210,0.16)'); g.addColorStop(0.6, 'rgba(0,0,0,0.02)'); g.addColorStop(1, 'rgba(0,0,0,0.6)');
        x.fillStyle = rnd() < 0.75 ? 'rgba(206,170,96,0.75)' : 'rgba(230,222,200,0.6)'; if (set > 1 || rnd() < 0.7) { [0.1, 0.13, 0.86].forEach(function (b) { x.fillRect(u, y0 + hh * b, w - 1, Math.max(1, h * 0.012)); }); x.fillRect(u + w * 0.28, y0 + hh * (0.24 + rnd() * 0.04), w * 0.42, hh * (0.1 + rnd() * 0.16)); }
        x.fillStyle = g; x.fillRect(u, y0, w - 1, hh); u += w;
      }
    }
    for (r = 0; r < 4; r++) { var d = x.createLinearGradient(0, r * h, 0, (r + 1) * h); d.addColorStop(0, 'rgba(0,0,0,0.75)'); d.addColorStop(0.45, 'rgba(0,0,0,0.12)'); d.addColorStop(1, 'rgba(0,0,0,0.05)'); x.fillStyle = d; x.fillRect(0, r * h, n, h); }   // the shelf above shades them
  };
  // four paintings, laid on in strokes from a scene worked out point by point: the coast at sunset, lemons and a jug, a
  // town on its hill, a bay by moonlight
  PAINT.art = function (c) {
    var n = c.width, x = c.getContext('2d'), h = n / 2, rnd = M.rng(77), mix = function (a, b, t) { t = M.clamp(t, 0, 1); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; };
    var SC4 = [function (u, v) {   // u right, v down, 0 to 1
      var g = Math.exp(-((u - 0.36) * (u - 0.36) * 9 + (v - 0.44) * (v - 0.44) * 30)), cl = 0.62 + 0.22 * v + Math.sin(v * 17) * 0.03 + Math.sin(v * 41) * 0.012;
      if (u > cl && v > 0.2 + (1 - u) * 0.35) return mix([120, 78, 66], [214, 150, 96], Math.sin(u * 40 + v * 23) * 0.3 + 0.45 - (u - cl) * 1.4);
      if (v < 0.52) return mix(mix([64, 92, 132], [236, 160, 98], v * 1.9), [255, 232, 170], g * 1.2);
      return mix(mix([92, 110, 128], [30, 66, 84], (v - 0.52) * 2.3), [255, 206, 130], Math.max(0, 1 - Math.abs(u - 0.36) * (7 - v * 4)) * (0.5 + 0.5 * Math.sin(v * 130)));
    }, function (u, v) {
      var r = [54, 46, 38], k; if (v > 0.66) r = mix([196, 178, 146], [128, 104, 78], (v - 0.66) * 2 + Math.abs(u - 0.4)); else r = mix([74, 78, 58], [38, 34, 28], u * 0.9 + v * 0.3);
      var jx = (u - 0.68) / (0.13 + 0.03 * Math.sin(v * 9)), jy = (v - 0.52) / 0.27; if (Math.abs(jx) < 1 && Math.abs(jy) < 1) r = mix(mix([226, 224, 212], [70, 92, 128], jx * 0.7 + 0.35), [44, 82, 140], Math.sin(v * 60) * Math.cos(u * 60) > 0.45 ? 0.8 : 0);
      [[0.3, 0.7, 0.12], [0.47, 0.76, 0.115], [0.16, 0.77, 0.1], [0.37, 0.56, 0.1]].forEach(function (q) { k = Math.hypot((u - q[0]) / 1.2, v - q[1]) / q[2]; if (k < 1) r = mix([250, 218, 84], [150, 104, 26], (u - q[0] + v - q[1]) / q[2] * 0.42 + 0.4); });
      return r;
    }, function (u, v) {
      var hill = 0.62 - 0.42 * Math.sin(u * 2.5 + 0.2) + Math.sin(u * 19) * 0.012; if (v < hill) return mix([96, 142, 188], [214, 222, 214], v * 1.5 + Math.max(0, Math.sin(u * 7 + v * 13)) * 0.25);
      if (v > 0.8) return mix([42, 96, 128], [118, 168, 176], Math.sin(v * 90 + u * 8) * 0.5 + 0.3);
      var a = Math.floor(u * 13 + Math.floor(v * 12) * 0.5), b = Math.floor(v * 12), q = M.hash2(a, b), W4 = [[236, 214, 168], [226, 160, 120], [240, 232, 216], [204, 112, 88], [232, 190, 96]]; if (q < 0.2) return [92, 112, 66];
      var fu = (u * 13 + b * 0.5) % 1, fv = (v * 12) % 1; if (fu > 0.35 && fu < 0.55 && fv > 0.35 && fv < 0.75) return [70, 74, 80]; return mix(W4[Math.floor(q * 24) % 5], [110, 84, 84], fu > 0.78 ? 0.55 : 0);
    }, function (u, v) {
      var m = Math.hypot(u - 0.62, v - 0.24), ld = 0.5 - 0.16 * Math.max(0, 0.42 - u) * 2.4 + Math.sin(u * 15) * 0.01; if (m < 0.055) return [252, 244, 210];
      if (v < ld) return mix(mix([20, 30, 58], [64, 86, 118], v * 1.6), [168, 178, 176], Math.exp(-m * 9)); if (v < 0.52) return [18, 22, 32];
      return mix([20, 34, 56], [226, 220, 180], Math.max(0, 1 - Math.abs(u - 0.62) * (9 - v * 6)) * (0.45 + 0.55 * Math.sin(v * 150 + u * 20)));
    }];
    SC4.forEach(function (fn, k) {
      x.save(); x.beginPath(); x.rect((k % 2) * h, (1 - (k >> 1)) * h, h, h); x.clip(); x.translate((k % 2) * h, (1 - (k >> 1)) * h); x.lineCap = 'round';
      for (var pass = 0; pass < 3; pass++) for (var i = 0, cnt = [500, 1500, 2200][pass]; i < cnt; i++) {
        var u = rnd(), v = rnd(), p = fn(u, v), j = (rnd() - 0.5) * 26, l = [0.06, 0.032, 0.016][pass], a = (rnd() - 0.5) * 1.1 + (k === 1 ? 0.8 : 0);
        x.strokeStyle = rgb(p[0] + j, p[1] + j, p[2] + j * 0.8); x.lineWidth = h * [0.05, 0.022, 0.011][pass]; x.beginPath(); x.moveTo((u - Math.cos(a) * l) * h, (v - Math.sin(a) * l) * h); x.lineTo((u + Math.cos(a) * l) * h, (v + Math.sin(a) * l) * h); x.stroke();
      }
      x.restore();
    });
  };

  // ------------------------------------------------------------------ build the arrays and the materials
  X.build = function () {
    if (RP.mat.town) return;
    var R = RP.R, low = R.qname === 'low', high = R.qname === 'high';
    var N = low ? 256 : 512, NN = low ? 0 : high ? 512 : 256, L = LAYERS.length;
    var data = new Uint8Array(N * N * 4 * L), ndata = NN ? new Uint8Array(NN * NN * 4 * L) : null;
    var nsOf = {}; for (var k in DEF) { var d = DEF[k]; nsOf[d.layer] = Math.max(nsOf[d.layer] || 0, d.ns); }
    X.canvases = {};
    for (var l = 0; l < L; l++) {
      var c = canvas(N), mask = canvas(N), name = LAYERS[l];
      PAINT[name](c, mask);
      if (RP.test) X.canvases[name] = c;
      var px = c.getContext('2d').getImageData(0, 0, N, N).data, usesMask = PAINT[name].length > 1, mk = usesMask ? mask.getContext('2d').getImageData(0, 0, N, N).data : null;
      var cut = name === 'rail', off = l * N * N * 4;
      for (var j = 0; j < N; j++) {
        var src = (N - 1 - j) * N * 4, dst = off + j * N * 4;   // flip rows: v = 0 is the bottom of the canvas
        for (var i = 0; i < N * 4; i += 4) {
          data[dst + i] = px[src + i]; data[dst + i + 1] = px[src + i + 1]; data[dst + i + 2] = px[src + i + 2];
          data[dst + i + 3] = mk ? (cut ? mk[src + i] : 255 - mk[src + i]) : 255;
        }
      }
      if (ndata && nsOf[l] > 0) {
        // normals from brightness (joints and cracks are dark, so they read as recessed)
        var s = N / NN, lum = new Float32Array(NN * NN), o;
        for (j = 0; j < NN; j++) for (i = 0; i < NN; i++) { o = off + ((j * s) * N + i * s) * 4; lum[j * NN + i] = (data[o] * 0.3 + data[o + 1] * 0.59 + data[o + 2] * 0.11) / 255; }
        var no = l * NN * NN * 4, st = 2.2 * (NN / 256);
        for (j = 0; j < NN; j++) for (i = 0; i < NN; i++) {
          var hl = lum[j * NN + (i + NN - 1) % NN], hr = lum[j * NN + (i + 1) % NN], hd = lum[((j + NN - 1) % NN) * NN + i], hu = lum[((j + 1) % NN) * NN + i];
          var nx = (hl - hr) * st, ny = (hd - hu) * st, il = 1 / Math.sqrt(nx * nx + ny * ny + 1);
          o = no + (j * NN + i) * 4; ndata[o] = (nx * il * 0.5 + 0.5) * 255; ndata[o + 1] = (ny * il * 0.5 + 0.5) * 255; ndata[o + 2] = il * 255; ndata[o + 3] = 255;
        }
      } else if (ndata) { var n0 = l * NN * NN * 4; for (i = 0; i < NN * NN * 4; i += 4) { ndata[n0 + i] = 128; ndata[n0 + i + 1] = 128; ndata[n0 + i + 2] = 255; ndata[n0 + i + 3] = 255; } }
    }
    function arr(d, n, srgb) {
      var t = new T.DataArrayTexture(d, n, n, L);
      t.format = T.RGBAFormat; t.type = T.UnsignedByteType; t.wrapS = t.wrapT = T.RepeatWrapping;
      t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = R.aniso || 4;
      if (srgb) t.encoding = T.sRGBEncoding;
      t.needsUpdate = true; return t;
    }
    var tArr = X.tArr = arr(data, N, true), tArrN = ndata ? arr(ndata, NN, false) : null;
    // the def table, one column per material id: picture layer, roughness, metalness, glow / flags (+ 4 thin), normals of
    // the picture, macro, dirt / scan layer, scan repeats per uv unit, normals of the scan, wear / gain of the
    // scan (rgb), its roughness multiplier
    var defs = new Float32Array(IDS * 4 * 4);
    function row(d, r, a, b, c, e) { var o = (r * IDS + d.id) * 4; defs[o] = a; defs[o + 1] = b; defs[o + 2] = c; defs[o + 3] = e; }
    for (k in DEF) {   // (Low mirrors nothing: there bare gold and looking-glass would be black)
      d = DEF[k];
      row(d, 0, d.layer, d.rough, ndata || d.metal < 1 ? d.metal : 0.2, d.emis); row(d, 1, d.flags + (d.thin ? 4 : 0), d.ns, d.macro, d.dirt);
      row(d, 2, d.scan, d.suv, d.sn, d.wear); row(d, 3, d.gain[0], d.gain[1], d.gain[2], d.rk);
    }
    var tDef = new T.DataTexture(defs, IDS, 4, T.RGBAFormat, T.FloatType);
    tDef.minFilter = tDef.magFilter = T.NearestFilter; tDef.generateMipmaps = false; tDef.needsUpdate = true;

    var mAged = SC.L[SC.id.aged], f4 = function (v) { return v.toFixed(4); };
    // A road seven metres wide. rx metres from its middle, rz along it, rf how wide a pixel is on it: what is narrower than
    // a pixel fades by its share of it, so the lines stay calm far away. An old coast road: worn where the wheels run,
    // oily between them, patched, cracked and sealed with tar, dust and grit along its edges, its paint half gone
    var ROAD_HEAD = [
      '  if ((tFl & 8) != 0) {',
      '    float rx = vUvm.x * 4.0, ra = abs(rx), rz = vUvm.y * 4.0; vec2 rf = (abs(tDx) + abs(tDy)) * (4.0 / abs(vD2.y)) + 1e-4;',
      '    float rn = tNoise(vWP.xz * 0.8), rm = tNoise(vWP.xz * 3.1 + 7.0), rTr = exp(-pow((ra - 0.92) / 0.27, 2.0)) + exp(-pow((ra - 2.5) / 0.27, 2.0));'
    ], ROAD_LINES = [
      //   the lines: one down the middle, one along each edge
      '    #define rLine(c, w) (clamp(((w) * 0.5 - abs(c)) / rf.x + 0.5, 0.0, 1.0) * min(1.0, (w) / rf.x))',
      '    float rL = max(rLine(rx, 0.13), rLine(ra - 3.14, 0.11));',
      '    if (rL > 0.0) { float rW = smoothstep(0.3, 0.62, rm * 0.45 + rn * 0.3 + (1.0 - tS.a) * 0.42 - rTr * 0.1); rL *= mix(0.35, 1.0, rW) * (1.0 - 0.55 * rDu); tC = mix(tC, vec3(0.62, 0.61, 0.57), rL * 0.86); tRough = mix(tRough, 0.6, rL); tNt *= 1.0 - 0.5 * rL; }',
      '  }'
    ];
    var ROAD_LOW = ROAD_HEAD.concat(['    float rDu = smoothstep(2.95, 3.6, ra + (rn - 0.5) * 0.9); tC *= 1.0 - 0.13 * rTr * (0.5 + rn); tC = mix(tC, vec3(0.27, 0.235, 0.175), rDu * 0.6);'], ROAD_LINES).join('\n');
    var ROAD = ROAD_HEAD.concat([
      '    tC *= 1.0 - 0.17 * rTr * (0.45 + rn); tRough *= 1.0 - 0.14 * rTr;',
      '    tC *= 1.0 - 0.2 * exp(-pow((ra - 1.72 + (rm - 0.5) * 0.12) / 0.2, 2.0)) * smoothstep(0.35, 0.8, rn);',
      //   patches where it was dug up: newer, darker, their joints sealed with tar
      '    vec2 rc = vec2(floor(rz / 19.0), step(0.0, rx)); float rh = tHash(rc + 3.0), rT = 0.0;',
      '    if (rh > 0.5) { float h1 = tHash(rc + 11.0), h2 = tHash(rc + 23.0), h3 = tHash(rc + 31.0); vec2 q = vec2(fract(rz / 19.0) * 19.0, ra), ct = vec2(4.0 + 11.0 * h1, 0.9 + 1.7 * h2), hs = vec2(0.6 + 3.4 * h3 * h3, 0.45 + 0.75 * tHash(rc + 41.0));',
      '      vec2 e = hs - abs(q - ct) + (rm - 0.5) * 0.05; float d = min(e.x, e.y), aw = max(rf.x, rf.y), pt = smoothstep(-aw, aw, d); tC *= mix(1.0, 0.7 + 0.22 * h2, pt); tRough *= 1.0 - 0.06 * pt; rT = (1.0 - smoothstep(0.022, 0.03 + aw, abs(d))) * min(1.0, 0.05 / aw) * step(0.3, h3); }',
      //   cracks, sealed: one that wanders along the lane, others across it
      '    float rw1 = 0.32 + (tNoise(vec2(rz * 0.21, 1.7)) - 0.5) * 1.5 + (tNoise(vec2(rz * 1.3, 9.0)) - 0.5) * 0.3, on1 = smoothstep(0.52, 0.6, tNoise(vec2(rz * 0.045, 5.0)));',
      '    float rs = floor(rz / 8.0), rw2 = (0.2 + 0.6 * tHash(vec2(rs, 2.0))) * 8.0 + (tNoise(vec2(rx * 0.9 + rs * 7.0, 4.0)) - 0.5) * 1.1 + (tNoise(vec2(rx * 4.0, rs)) - 0.5) * 0.18, on2 = step(0.62, tHash(vec2(rs, 6.0)));',
      '    rT = max(rT, max((1.0 - smoothstep(0.014, 0.024 + rf.x, abs(rx - rw1))) * on1 * min(1.0, 0.045 / rf.x), (1.0 - smoothstep(0.012, 0.022 + rf.y, abs(fract(rz / 8.0) * 8.0 - rw2))) * on2 * min(1.0, 0.04 / rf.y)));',
      '    tC = mix(tC, vec3(0.045, 0.043, 0.042), rT * 0.78); tRough = mix(tRough, 0.72, rT); tNt *= 1.0 - 0.7 * rT;',
      //   grit and earth washed in from the sides
      '    float rDu = ra + (rn - 0.5) * 1.1 + (rm - 0.5) * 0.35; rDu = smoothstep(2.9, 3.75, rDu);',
      '    if (rDu > 0.0) { vec4 g = textureGrad(uSA, vec3(vUvm * 1.68, SCAN_scree), tDx * 1.68, tDy * 1.68); vec3 gc = g.rgb * vec3(' + SC.gain('scree', 0.27, 0.235, 0.175).map(f4).join(', ') + '); rDu = clamp((rDu * 1.5 - 0.55 + (g.a - tS.a) * 0.7) * 2.6, 0.0, 1.0) * 0.9; tC = mix(tC, gc, rDu); tRough = mix(tRough, 0.95, rDu); }'
    ], ROAD_LINES).join('\n');
    // the open ground, by the very rules of landmat.js (same photographs, same drifts in the same places), so that no seam
    // shows where a strip laid behind a wall meets the land. Near its edge people have trodden the grass away
    var G = RP.Land.TONES, v3 = function (a) { return 'vec3(' + a.map(f4).join(', ') + ')'; }, inv = function (n) { return (1 / SC.size(n)).toFixed(5); };
    var TURF = [
      '  if ((tFl & 32) != 0) {',
      '    vec2 gP = vWP.xz, gx = tDx / abs(vD2.y), gy = tDy / abs(vD2.y); float gBig = tNoise(gP * 0.011) * 0.6 + tNoise(gP * 0.037 + 7.0) * 0.4, gD = vCol.r * 4.0 + (tNoise(gP * 0.6 + 31.0) - 0.5) * 1.1 + (tNoise(gP * 2.3) - 0.5) * 0.4;',
      '    float gVeg = mix(0.02, 0.7, smoothstep(0.75, 1.75, gD) * 0.85 + 0.15 * smoothstep(0.5, 0.15, gD));',
      '    vec4 ga = textureGrad(uSA, vec3(vUvm * ' + inv('scree') + ', SCAN_scree), gx * ' + inv('scree') + ', gy * ' + inv('scree') + ');',
      '    float gDry = smoothstep(0.25, 0.8, gBig * 0.55 + tNoise(gP * 0.23 + 13.0) * 0.45 + (0.5 - gVeg) * 0.5), gPat = tNoise(gP * 0.16 + 2.0) * 0.6 + tNoise(gP * 0.71) * 0.4;',
      '    vec3 gm = mix(vec3(dot(tC, vec3(0.33))), tC, 0.6) * mix(' + v3(G.GRASS) + ', ' + v3(G.STRAW) + ', gDry); float gv = smoothstep(0.0, 0.34, gVeg * 1.5 - 0.42 + (gPat - 0.5) * 0.9 + (tS.a - ga.a) * 0.55);',
      '    tC = mix(ga.rgb * ' + v3(SC.gain('scree', G.EARTH[0], G.EARTH[1], G.EARTH[2])) + ', gm, gv) * mix(1.0, textureGrad(uSA, vec3(gP.yx * 0.021, SCAN_scree), gx.yx * 0.021, gy.yx * 0.021).g * ' + f4(1 / SC.L[SC.id.scree][3]) + ', 0.42); tRough = 0.95; tTint = vec3(1.0);',
      '    float gF = smoothstep(45.0, 150.0, length(vViewPosition)) * smoothstep(0.35, 0.75, gVeg);',
      '    if (gF > 0.0) { float gs = textureGrad(uSA, vec3(gP * 0.0148, SCAN_pebbles), gx * 0.0148, gy * 0.0148).a, gc = smoothstep(0.12, 0.3, gs - 0.36 * smoothstep(0.35, 0.8, tNoise(gP * 0.05 + 4.0))), gh = tNoise(gP * 0.33);',
      '      tC = mix(tC, mix(tC * 0.8, ' + v3(G.SCRUB) + ' * (0.45 + 1.5 * gs) * mix(vec3(0.82, 1.0, 0.95), vec3(1.5, 1.22, 0.9), gh * gh), gc), gF); }',
      '  }'].join('\n');
    RP.mat.town = make(false); RP.mat.veil = make(true);
    // the material of everything built. veil: the same for see-through ironwork, blended instead of cut out
    function make(veil) {
    var town = new T.MeshStandardMaterial({ roughness: 1, metalness: 0, transparent: veil, depthWrite: !veil });
    town.defines = Object.assign({}, town.defines, tArrN ? { TOWN_NORMALS: '' } : {}, veil ? { TOWN_VEIL: '' } : {});
    town.onBeforeCompile = function (sh) {
      sh.uniforms.uVeil = X.veilU;
      sh.uniforms.tArr = { value: tArr }; sh.uniforms.tArrN = { value: tArrN }; sh.uniforms.tDef = { value: tDef }; sh.uniforms.uGlow = X.glowU;
      sh.uniforms.uSA = SC.uSA; sh.uniforms.uSB = SC.uSB; sh.uniforms.uWind = RP.windU; sh.uniforms.uFoc = RP.Flora.focU;
      sh.vertexShader = [
        'attribute vec4 aCol; uniform highp sampler2D tDef; uniform float uWind;',
        'flat varying vec4 vD0; flat varying vec4 vD1; flat varying vec4 vD2; flat varying vec4 vD3;',
        'varying vec3 vCol; varying vec2 vUvm; varying vec3 vWP; varying vec3 vWN;'
      ].join('\n') + '\n' + sh.vertexShader
        .replace('#include <begin_vertex>', [
          '#include <begin_vertex>',
          'int tMi = int(aCol.a * 255.0 + 0.5);',
          'vD0 = texelFetch(tDef, ivec2(tMi, 0), 0); vD1 = texelFetch(tDef, ivec2(tMi, 1), 0); vD2 = texelFetch(tDef, ivec2(tMi, 2), 0); vD3 = texelFetch(tDef, ivec2(tMi, 3), 0);',
          'if ((int(vD1.x + 0.5) & 16) != 0) { vec3 wP = (modelMatrix * vec4(transformed, 1.0)).xyz; float wT = uWind * 1.6 + wP.x * 0.45 + wP.z * 0.33, wA = uv.y * uv.y * 0.055 * (0.55 + 0.45 * sin(uWind * 0.37 + wP.x * 0.06)); transformed += normal * sign(normal.x + normal.z + 0.001) * wA * (sin(wT) + 0.45 * sin(wT * 2.7 + uv.y * 3.0) + 0.5); }',
          'vCol = aCol.rgb * aCol.rgb; vUvm = uv; vWP = (modelMatrix * vec4(transformed, 1.0)).xyz; vWN = mat3(modelMatrix) * normal;'
        ].join('\n'));
      sh.fragmentShader = [
        'uniform highp sampler2DArray tArr; uniform float uGlow; uniform float uVeil; uniform vec4 uFoc; uniform float uWind;',
        '#ifdef TOWN_NORMALS', 'uniform highp sampler2DArray tArrN;', '#endif',
        SC.glsl(),
        'flat varying vec4 vD0; flat varying vec4 vD1; flat varying vec4 vD2; flat varying vec4 vD3;',
        'varying vec3 vCol; varying vec2 vUvm; varying vec3 vWP; varying vec3 vWN;',
        'float tHash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }',
        'float tNoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(tHash(i), tHash(i+vec2(1.,0.)), f.x), mix(tHash(i+vec2(0.,1.)), tHash(i+vec2(1.,1.)), f.x), f.y); }',
        'float tRough = 1.0; float tMetal = 0.0; float tEmis = 0.0; vec2 tNt = vec2(0.0);'
      ].join('\n') + '\n' + sh.fragmentShader
        .replace('#include <map_fragment>', [
          'int tFl = int(vD1.x + 0.5), tCut = tFl & 3;',
          'bool tTn = vD2.y < 0.0; vec2 tUv = (tTn ? vUvm.yx : vUvm) * abs(vD2.y), tDx = dFdx(tUv), tDy = dFdy(tUv);',   // (before any discard or branch: derivatives need every pixel of the quad to run them)
          'vec4 tTx = vD0.x > 0.5 ? texture(tArr, vec3(vUvm, vD0.x)) : vec4(1.0);',
          '#ifdef TOWN_VEIL', 'if (tTx.a < 0.01) discard; diffuseColor.a = tTx.a * (1.0 - smoothstep(uVeil * 0.7, uVeil, length(vViewPosition)));', '#else', 'if (tCut == 1 && tTx.a < 0.5) discard;', '#endif',
          // thin things (beams, poles, railings, lamp posts) dissolve within a metre of the camera, and where they cross the line
          // to the player: a third-person camera that ends up among a pergola's beams, or with a lamp post right in front of
          // the player's back, sees past them instead of through a screen of brown bars. Awnings, umbrellas and washing hang
          // just where the camera flies, and it goes through cloth: they melt away in a wider round, like leaves (flora.js)
          'if ((tFl & 84) != 0) { bool nC = (tFl & 80) != 0; vec3 nP = -vViewPosition; float nT = dot(nP, uFoc.xyz) / max(dot(uFoc.xyz, uFoc.xyz), 1e-3), nK = nC ? smoothstep(1.0, 2.6, length(nP)) : smoothstep(0.3, 1.1, length(nP));',
          '  if (nT < (nC ? 0.95 : 0.8)) { vec3 nQ = nP - uFoc.xyz * clamp(nT, 0.0, 1.0); if (!nC) nQ.y *= 0.3; float nD = length(nQ); nK = min(nK, mix(1.0, nC ? smoothstep(0.45, 1.1, nD) : smoothstep(0.24, 0.42, nD), uFoc.w)); }',   // (a post: from the feet to over the head)
          '  if (nK < 1.0 && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) > nK - 0.001) discard; }',
          'float tGl = tCut == 2 ? 1.0 - tTx.a : 0.0;',
          'tRough = vD0.y; tMetal = mix(vD0.z, 0.9, tGl); tEmis = vD0.w;',
          // macro variation: slow drifts of tone across walls and paving so the tiling never reads
          'float tMac = 1.0, tMn = 0.5;',
          'if (vD1.z > 0.0) { vec2 mp = vWP.xz * 0.045 + vWP.y * vec2(0.071, 0.043); tMn = tNoise(mp) * 0.6 + tNoise(mp * 3.7 + 11.0) * 0.4; tMac = 1.0 + (tMn - 0.5) * 0.3 * vD1.z; }',
          'vec3 tTint = vCol;',
          'if (vD2.x > -0.5) {',
          '  vec4 tS = textureGrad(uSA, vec3(tUv, vD2.x), tDx, tDy); vec3 tC = tS.rgb * vD3.rgb;',
          '  #ifdef TOWN_NORMALS',
          '  vec3 tB = textureGrad(uSB, vec3(tUv, vD2.x), tDx, tDy).xyz; tNt = (tB.xy * 2.0 - 1.0) * vD2.z; if (tTn) tNt = tNt.yx; tRough = clamp(tB.z * vD3.w, 0.05, 1.0);',
          // a photograph of stains and damp eight metres across, over everything: what stops a long wall or a square
          // from reading as one tile repeated
          '  float tGr = textureGrad(uSA, vec3(tUv.yx * 0.37 + 0.17, SCAN_aged), tDx.yx * 0.37, tDy.yx * 0.37).g * ' + f4(1 / mAged[3]) + ';',
          '  tC *= mix(1.0, tGr, vD1.w); tRough = clamp(tRough * mix(1.0, 1.8 - 0.8 * tGr, 0.8 * vD1.w), 0.05, 1.0);',
          '  #endif',
          '  if (vD2.w > 0.0) {',   // weathered plaster: old layers showing through in drifts, and rain streaks down the wall
          '    float tAl = vWP.x * vWN.z - vWP.z * vWN.x, tVert = 1.0 - min(1.0, abs(vWN.y) * 1.4); vec2 tWp = vec2(tAl, vWP.y * 1.15) + vWP.xz * 0.13;',
          '    float tW = tNoise(tWp * 0.31 + 3.0) * 0.55 + tNoise(tWp * 0.93) * 0.3 + tNoise(tWp * 3.7 + 9.0) * 0.15 + (0.5 - tS.a) * 0.12;',
          '    tW = smoothstep(0.0, 0.11, tW - 0.79 + 0.45 * vD2.w);',
          '    if (tW > 0.0) {',   // (the photograph's stains halved, and the paint gone chalky: old plaster is paler and greyer, not brown)
          '      vec3 tO = textureGrad(uSA, vec3(tUv, SCAN_aged), tDx, tDy).rgb; float tOl = dot(tO, vec3(0.3, 0.55, 0.15)) * ' + f4(1 / (mAged[2] * 0.3 + mAged[3] * 0.55 + mAged[4] * 0.15)) + ';',
          '      vec3 tOc = vec3(0.70, 0.675, 0.62) * mix(1.0, tOl, 0.6) * mix(vec3(1.0), tO / max(dot(tO, vec3(0.3, 0.55, 0.15)), 0.02) * vec3(0.81, 1.02, 1.42), 0.35);',
          '      tC = mix(tC, tOc, tW * 0.7); tTint = mix(tTint, mix(tTint, vec3(dot(tTint, vec3(0.3, 0.55, 0.15))), 0.4), tW * 0.7);',
          '      #ifdef TOWN_NORMALS',
          '      vec3 tOn = textureGrad(uSB, vec3(tUv, SCAN_aged), tDx, tDy).xyz; tNt = mix(tNt, (tOn.xy * 2.0 - 1.0) * vD2.z * 1.5, tW * 0.7);',
          '      #endif',
          '    }',
          '    float tSk = tNoise(vec2(tAl * 2.3, vWP.y * 0.13 + 5.0)) * 0.6 + tNoise(vec2(tAl * 7.1, vWP.y * 0.21)) * 0.4;',
          '    tC *= 1.0 - tVert * (0.05 + vD2.w * 0.5) * smoothstep(0.52, 0.82, tSk);',
          '    #ifdef TOWN_NORMALS',   // where the plaster has come off the stones show, a finger's breadth deeper: a lit lip below, a shaded one above
          '    float tFk = tNoise(tWp * 0.27 + 31.0) * 0.5 + tNoise(tWp * 1.1 + 7.0) * 0.3 + tNoise(tWp * 4.7 + 3.0) * 0.14 + tNoise(tWp * 17.0) * 0.06 - 0.862 + 0.6 * vD2.w, tFw = max(0.004, fwidth(tFk));',
          '    if (tVert > 0.8 && tFk > -0.03) {',
          '      vec3 tFr = textureGrad(uSA, vec3(tUv * 1.5, SCAN_rubble), tDx * 1.5, tDy * 1.5).rgb * vec3(' + SC.gain('rubble', 0.40, 0.355, 0.29).map(f4).join(', ') + '); float tFi = smoothstep(-tFw, tFw, tFk), tFe = smoothstep(0.028, 0.0, abs(tFk));',
          '      vec3 tFn = textureGrad(uSB, vec3(tUv * 1.5, SCAN_rubble), tDx * 1.5, tDy * 1.5).xyz; tC = mix(tC * (1.0 - 0.10 * tFe), tFr * (1.0 - 0.45 * tFe), tFi); tTint = mix(tTint, vec3(0.93, 0.92, 0.90), tFi); tNt = mix(tNt, (tFn.xy * 2.0 - 1.0) * 1.1, tFi); tRough = mix(tRough, 0.95, tFi);',
          '    }',
          '    #endif',
          '  }',
          low ? ROAD_LOW : ROAD,
          TURF,
          '  tTx.rgb *= mix(tC, vec3(1.0), tGl);',
          '}',
          'tRough = mix(tRough, 0.06, tGl);',
          'diffuseColor.rgb *= tTx.rgb * tTint * tMac;',
          // a lamp that is out is a pane of greyish glass
          'vec3 tGw = diffuseColor.rgb * tEmis * uGlow; if (tEmis > 0.0) { float tOn = min(1.0, uGlow * 1.6); diffuseColor.rgb = mix(vec3(0.24, 0.25, 0.24), diffuseColor.rgb * 0.6, tOn); tRough = mix(0.12, 0.5, tOn); }'
        ].join('\n'))
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = tRough;')
        // cloth with the sun behind it glows in its own colour, deeper than from the front. Its own shadow would always lie on it, so the town's
        // map is asked a little way towards the sun
        .replace('#include <lights_fragment_begin>', [
          '#include <lights_fragment_begin>',
          '#if NUM_DIR_LIGHTS > 0 && defined( USE_FOG )',
          'if ((tFl & 256) != 0) { float cN = -dot(geometryNormal, directionalLights[0].direction); if (cN > 0.0) { vec3 cP = cameraPosition + vFogDir + vec3(uSunMap[0].x, 1.0, uSunMap[0].y) * (0.5 * uSunMap[3].x);',
          '  reflectedLight.directDiffuse += directionalLights[0].color * BRDF_Lambert(material.diffuseColor * mix(vec3(1.0), diffuseColor.rgb, 0.5)) * (0.5 * cN * sunMap(cP, 1.0, 1.0)); } }',
          '#endif'
        ].join('\n'))
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = tMetal;')
        .replace('#include <normal_fragment_maps>', [
          '#include <normal_fragment_maps>',
          '#ifdef TOWN_NORMALS',
          'if (vD1.y > 0.0 || vD2.x > -0.5) {',
          '  vec2 tNn = tNt * (1.0 - tGl); if (vD1.y > 0.0 && vD0.x > 0.5) tNn += (texture(tArrN, vec3(vUvm, vD0.x)).xy * 2.0 - 1.0) * vD1.y;',
          '  vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition); vec2 st0 = dFdx(vUvm), st1 = dFdy(vUvm);',
          '  vec3 q1p = cross(q1, normal), q0p = cross(normal, q0);',
          '  vec3 tT = q1p * st0.x + q0p * st1.x, tBt = q1p * st0.y + q0p * st1.y;',
          '  float tDet = max(dot(tT, tT), dot(tBt, tBt)); float tSl = tDet == 0.0 ? 0.0 : inversesqrt(tDet);',
          '  normal = normalize(tT * (tNn.x * tSl) + tBt * (tNn.y * tSl) + normal);',
          '}',
          '#endif',
          'if ((tFl & 128) != 0) { vec2 wP = vWP.xz, wA = vec2(9.1, 4.3), wB = vec2(-6.2, 11.7), wC = vec2(15.3, -10.9), wD = vec2(-3.1, -5.7);',   // (four small waves crossing)
          '  vec2 wG = (wA * 0.0042 * cos(dot(wP, wA) + uWind * 4.1) + wB * 0.0034 * cos(dot(wP, wB) - uWind * 5.3) + wC * 0.0022 * cos(dot(wP, wC) + uWind * 6.7) + wD * 0.005 * cos(dot(wP, wD) - uWind * 3.2)) * (1.0 - smoothstep(12.0, 34.0, length(vViewPosition)));',
          '  normal = normalize((viewMatrix * vec4(-wG.x, 1.0, -wG.y, 0.0)).xyz); }'
        ].join('\n'))
        .replace('#include <lights_fragment_maps>', [
          '#include <lights_fragment_maps>',
          '#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )',
          'if ((tFl & 128) != 0) radiance = mix(iblIrradiance * vec3(0.13, 0.12, 0.1), radiance, smoothstep(0.22, 0.75, inverseTransformDirection(reflect(-geometryViewDir, geometryNormal), viewMatrix).y));',
          '#endif'
        ].join('\n'))
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += tGw;');
    };
    town.customProgramCacheKey = function () { return 'town13' + (tArrN ? 'N' : '') + (veil ? 'V' : ''); };
    return town;
    }
    // the town's shadows: a depth material that cuts out what the town shader cuts out (railings)
    var depth = X.depth = new T.MeshDepthMaterial();
    depth.onBeforeCompile = function (sh) {
      sh.uniforms.tArr = { value: tArr }; sh.uniforms.tDef = { value: tDef };
      sh.vertexShader = 'attribute vec4 aCol; uniform highp sampler2D tDef; flat varying vec2 vDc; varying vec2 vUvm;\n' + sh.vertexShader
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n int tMi = int(aCol.a * 255.0 + 0.5); vDc = vec2(texelFetch(tDef, ivec2(tMi, 0), 0).x, texelFetch(tDef, ivec2(tMi, 1), 0).x); vUvm = uv;');
      sh.fragmentShader = 'uniform highp sampler2DArray tArr; flat varying vec2 vDc; varying vec2 vUvm;\n' + sh.fragmentShader
        .replace('#include <alphatest_fragment>', [
          'if ((int(vDc.y + 0.5) & 3) == 1 && texture(tArr, vec3(vUvm, vDc.x)).a < 0.5) discard;',
          '#include <alphatest_fragment>'
        ].join('\n'));
    };
    depth.customProgramCacheKey = function () { return 'townDepth3'; };
  };
})();
