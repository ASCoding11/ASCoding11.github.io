/* Leaf Sweep: the world engine. It knows nothing about any one place: the story being played is a plan
   (WR.PLANS[id], from js/story-<id>.js, loaded before this file) and everything here reads the active plan, WR.PLAN.
   - The story: ?story=<id> in the address if it names a plan, else the last one picked (localStorage 'windrow:story'),
     else 'main' (the original walled gardens, js/story-main.js).
   - The grid: every story is flat and sits on one grid of 0.25 m cells (WR.CELL) whose corner and size the plan gives.
     `solid` blocks the leaves, `pblock` blocks the player (they are the same except where a plan makes one without
     the other: water the leaves float on but nobody can walk in, a net only the leaves meet), `gtype` says what the
     ground is (how far a leaf slides on it), `inlet` marks the cells of a mulch chute or net, `areaOf` says which
     garden a cell belongs to, and `flow`/`curX`/`curZ` mark moving water and its current.
   - Things that stand still (ground, walls, hedges, trees, benches, bins, chutes, gates) are built from the plan's
     lists; the plan's own scenery comes from its draw(ctx). The shapes come from parts.js, plants.js and places.js and
     their surfaces from surfaces.js, all made in code; nothing is downloaded. STORIES.md (the story notes) describes
     every plan field. */
(function () {
  'use strict';
  var WR = window.WR = window.WR || {};
  var PLANS = WR.PLANS = WR.PLANS || {};
  WR.STORY_KEY = 'windrow:story';
  WR.saveKey = function (id) { return id === 'main' ? 'windrow:v1' : 'windrow:v1:' + id; };
  WR.storyInUrl = function () { var m = /[?&]story=([A-Za-z0-9_-]{1,24})(?:&|$)/.exec(location.search); return m ? m[1] : ''; };
  WR.pickStory = function () {
    var q = WR.storyInUrl(); if (q && PLANS[q] && PLANS[q].areas) return q;
    try { var s = localStorage.getItem(WR.STORY_KEY); if (s && PLANS[s] && PLANS[s].areas) return s; } catch (e) {}
    return 'main';
  };
  var STORY = WR.STORY = WR.pickStory(), plan = WR.PLAN = PLANS[STORY];
  if (!plan) throw new Error('Leaf Sweep: no plan for the story "' + STORY + '"');
  plan.id = STORY;
  /* Fine shapes, or plain ones for phones and the Low setting. Decided once, when the page opens, because the garden is
     built then: a change of graphics shows its shapes the next time the game is opened. */
  WR.fine = (function () {
    var q = null; ['main', STORY].forEach(function (id) { try { q = (JSON.parse(localStorage.getItem(WR.saveKey(id)) || '{}').set || {}).q || q; } catch (e) {} });
    return q ? q !== 'low' : !(window.matchMedia && matchMedia('(pointer:coarse)').matches);
  })();

  /* ---------- defaults, so a plan only says what is its own ---------- */
  var CANOPY0 = ['#d98a2b', '#c8502a', '#e2b53c', '#b83e25', '#d9a13a', '#a9ad3d', '#cf6f2a'];
  var GROUNDS0 = [
    { id: 'lawn', friction: 7.5, map: '#86a85c' }, { id: 'pave', friction: 3.2, map: '#c9c2b0' },
    { id: 'deck', friction: 4.2, map: '#c79a62', step: 'wood' }, { id: 'gravel', friction: 6.0, map: '#d6c8a4' }];
  var LOOK0 = { exposure: 1.0, sun: { pos: [-36, 30, 42], at: [-1.6, 0, 2], color: '#ffe2b4', intensity: 1.0, shadow: 40 }, hemi: { sky: '#bcd6f2', ground: '#9a8563', intensity: 0.62 }, ambient: 0.05,
    fog: { color: '#f1d9b0', near: 50, far: 230 }, far: '#74904a', sky: { stops: [[0, '#3a74bd'], [0.3, '#6fa6dc'], [0.43, '#a9cbe8'], [0.485, '#dfe6e4'], [0.5, '#f6dfb6'], [1, '#f1d3a2']], clouds: 11 } };
  function merge(base, over) { var o = {}, k; for (k in base) o[k] = base[k]; for (k in over || {}) o[k] = over[k] && typeof over[k] === 'object' && !Array.isArray(over[k]) && base[k] && typeof base[k] === 'object' && !Array.isArray(base[k]) ? merge(base[k], over[k]) : over[k]; return o; }
  WR.fillPlan = function (P) {
    if (P.__filled) return P; P.__filled = true;
    P.name = P.name || P.id; P.premise = P.premise || ''; P.grounds = P.grounds || GROUNDS0;
    ['gates', 'bins', 'chutes', 'trees', 'hedges', 'benches', 'overlays', 'tools', 'upgrades', 'hide'].forEach(function (k) { P[k] = P[k] || []; });
    P.order = P.order || P.areas.map(function (a, i) { return i; });
    P.first = P.first != null ? P.first : P.order[0]; P.reveal = P.reveal != null ? P.reveal : P.first;
    P.areas.forEach(function (a, i) { a.pal = a.pal || ['#d9a23a', '#c9822c', '#b8692a', '#e3bd55', '#8f5a2a']; if (i === P.first && a.open == null) a.open = 1; });
    P.gates.forEach(function (g) { if (g.from == null) g.from = P.first; });
    P.chutes.forEach(function (c) { c.kind = c.kind || 'chute'; });
    if (P.gateGround == null) P.gateGround = Math.min(3, P.grounds.length - 1);
    if (!P.spawn) { var a0 = P.areas[P.first]; P.spawn = { x: (a0.x0 + a0.x1) / 2, z: (a0.z0 + a0.z1) / 2, yaw: 0 }; }
    P.look = merge(LOOK0, P.look); P.canopy = P.canopy || CANOPY0;
    P.wallStyle = merge({ surf: 'brick', color: '#a86c54', cap: '#d6cdbb', piers: true }, P.wallStyle);
    P.hedgeStyle = merge({ h: 1.9, color: '#4a7a38' }, P.hedgeStyle);
    if (!P.titleCam) { var sp = P.spawn, fx = -Math.sin(sp.yaw), fz = -Math.cos(sp.yaw); P.titleCam = { x: sp.x - fx * 6, y: 4.2, z: sp.z - fz * 6, sx: 1.6, sz: 0.8, at: [sp.x + fx * 4, 1.0, sp.z + fz * 4], speed: 0.00004 }; }
    return P;
  };
  WR.fillPlan(plan);

  var CELL = WR.CELL = 0.25, X0 = WR.X0 = plan.grid.x0, Z0 = WR.Z0 = plan.grid.z0, GW = WR.GW = plan.grid.w, GH = WR.GH = plan.grid.h;
  WR.GROUND_FRICTION = plan.grounds.map(function (g) { return g.friction; });
  WR.AREAS = plan.areas;
  WR.QUALITY = { low: 14, medium: 24, high: 40 };   // leaves per square metre of open ground
  WR.GATES = plan.gates; WR.BINS = plan.bins; WR.CHUTES = plan.chutes; WR.CHUTE_HALF = 0.75;
  WR.TREES = plan.trees; WR.HEDGES = plan.hedges; WR.BENCHES = plan.benches;
  WR.SPAWN = plan.spawn; WR.ORDER = plan.order; WR.YARD = plan.first; WR.S = plan.S || 1;
  var TREES = plan.trees, HEDGES = plan.hedges, BENCHES = plan.benches;

  var N = GW * GH;
  var solid = WR.solid = new Uint8Array(N), pblock = WR.pblock = new Uint8Array(N), gtype = WR.gtype = new Uint8Array(N);
  var inlet = WR.inlet = new Int8Array(N).fill(-1), areaOf = WR.areaOf = new Int8Array(N).fill(-1);
  var flow = WR.flow = new Uint8Array(N), curX = WR.curX = new Float32Array(N), curZ = WR.curZ = new Float32Array(N);
  // runtime blocks (WR.block): how many blocks cover each cell for the leaves (rcL) and the player (rcP), and which
  // layers they actually closed (rset bit 1: leaves, bit 2: player; a cell that was already solid is left alone)
  var gateCell = WR.gateCell = new Uint8Array(N), rcL = new Uint8Array(N), rcP = new Uint8Array(N), rset = new Uint8Array(N);
  function ci(x) { return Math.floor((x - X0) / CELL); }
  function cj(z) { return Math.floor((z - Z0) / CELL); }
  WR.cellOf = function (x, z) { var i = ci(x), j = cj(z); return (i < 0 || j < 0 || i >= GW || j >= GH) ? -1 : i + j * GW; };
  WR.cellX = function (c) { return X0 + (c % GW + .5) * CELL; };
  WR.cellZ = function (c) { return Z0 + (((c / GW) | 0) + .5) * CELL; };
  // blocked for the player (what the spawn check and collide use); leafSolidAt: blocked for the leaves
  WR.solidAt = function (x, z) { var c = WR.cellOf(x, z); return c < 0 || pblock[c] === 1; };
  WR.leafSolidAt = function (x, z) { var c = WR.cellOf(x, z); return c < 0 || solid[c] === 1; };
  function rect(arr, x0, x1, z0, z1, v) {
    var i0 = Math.max(0, ci(x0 + 1e-6)), i1 = Math.min(GW - 1, ci(x1 - 1e-6)), j0 = Math.max(0, cj(z0 + 1e-6)), j1 = Math.min(GH - 1, cj(z1 - 1e-6));
    for (var j = j0; j <= j1; j++) for (var i = i0; i <= i1; i++) arr[i + j * GW] = v;
  }
  function disc(arr, x, z, r, v) {
    for (var j = cj(z - r); j <= cj(z + r); j++) for (var i = ci(x - r); i <= ci(x + r); i++) {
      var cx = X0 + (i + .5) * CELL - x, cz = Z0 + (j + .5) * CELL - z;
      if (cx * cx + cz * cz <= r * r && i >= 0 && j >= 0 && i < GW && j < GH) arr[i + j * GW] = v;
    }
  }
  // the cells a rectangle or a disc covers (the same rounding as rect and disc), for runtime changes
  WR.rectCells = function (x0, x1, z0, z1) { var out = [], i0 = Math.max(0, ci(x0 + 1e-6)), i1 = Math.min(GW - 1, ci(x1 - 1e-6)), j0 = Math.max(0, cj(z0 + 1e-6)), j1 = Math.min(GH - 1, cj(z1 - 1e-6)); for (var j = j0; j <= j1; j++) for (var i = i0; i <= i1; i++) out.push(i + j * GW); return out; };
  WR.discCells = function (x, z, r) { var out = []; for (var j = cj(z - r); j <= cj(z + r); j++) for (var i = ci(x - r); i <= ci(x + r); i++) { var cx = X0 + (i + .5) * CELL - x, cz = Z0 + (j + .5) * CELL - z; if (cx * cx + cz * cz <= r * r && i >= 0 && j >= 0 && i < GW && j < GH) out.push(i + j * GW); } return out; };
  WR.rect = rect; WR.disc = disc;
  var WALLS = WR.WALLS = [], TALL = 2.6, LOW = 1.15;   // [x0,x1,z0,z1,height]
  function wallX(z, xa, xb, gaps, h) { segs(xa, xb, gaps).forEach(function (s) { WALLS.push([s[0], s[1], z - .25, z + .25, h || TALL]); }); }
  function wallZ(x, za, zb, gaps, h) { segs(za, zb, gaps).forEach(function (s) { WALLS.push([x - .25, x + .25, s[0], s[1], h || TALL]); }); }
  function segs(a, b, gaps) {
    var out = [], at = a; (gaps || []).sort(function (p, q) { return p - q; }).forEach(function (g) { out.push([at, g - 1.5]); at = g + 1.5; });
    out.push([at, b]); return out;
  }
  function gateBox(g) { return g.axis === 'x' ? [g.x - 1.5, g.x + 1.5, g.z - .25, g.z + .25] : [g.x - .25, g.x + .25, g.z - 1.5, g.z + 1.5]; }
  WR.gateBox = gateBox;
  // what a plan's walls(W) and solids(G) are given
  var W = { x: wallX, z: wallZ, TALL: TALL, LOW: LOW, add: function (x0, x1, z0, z1, h) { WALLS.push([x0, x1, z0, z1, h || TALL]); } };
  var G = { rect: rect, disc: disc, solid: solid, pblock: pblock, gtype: gtype, flow: flow, curX: curX, curZ: curZ, areaOf: areaOf, cellOf: WR.cellOf, CELL: CELL, X0: X0, Z0: Z0, GW: GW, GH: GH,
    // shorthands, as a rectangle (x0, x1, z0, z1) or a disc (x, z, r): solid for both; for the player only (water the
    // leaves float on); for the leaves only (a low net, a grating); open for the player again (a bridge over water)
    both: function (x0, x1, z0, z1) { rect(solid, x0, x1, z0, z1, 1); rect(pblock, x0, x1, z0, z1, 1); },
    bothDisc: function (x, z, r) { disc(solid, x, z, r, 1); disc(pblock, x, z, r, 1); },
    player: function (x0, x1, z0, z1) { rect(pblock, x0, x1, z0, z1, 1); },
    playerDisc: function (x, z, r) { disc(pblock, x, z, r, 1); },
    leaf: function (x0, x1, z0, z1) { rect(solid, x0, x1, z0, z1, 1); },
    leafDisc: function (x, z, r) { disc(solid, x, z, r, 1); },
    walk: function (x0, x1, z0, z1) { rect(pblock, x0, x1, z0, z1, 0); },
    // moving water: leaves on these cells drift at (vx, vz) metres a second
    current: function (x0, x1, z0, z1, vx, vz) { rect(flow, x0, x1, z0, z1, 1); rect(curX, x0, x1, z0, z1, vx); rect(curZ, x0, x1, z0, z1, vz); },
    ground: function (x0, x1, z0, z1, g) { rect(gtype, x0, x1, z0, z1, g); } };

  WR.buildGrid = function (unlocked) {
    solid.fill(1); inlet.fill(-1); areaOf.fill(-1); flow.fill(0); curX.fill(0); curZ.fill(0); gateCell.fill(0); rcL.fill(0); rcP.fill(0); rset.fill(0);
    WR.AREAS.forEach(function (a, n) { rect(solid, a.x0, a.x1, a.z0, a.z1, 0); rect(gtype, a.x0, a.x1, a.z0, a.z1, a.ground); rect(areaOf, a.x0, a.x1, a.z0, a.z1, n); });
    plan.overlays.forEach(function (o) { o.rects.forEach(function (r) { rect(gtype, r[0], r[1], r[2], r[3], o.ground); }); });
    WALLS.length = 0; if (plan.walls) plan.walls(W);
    WALLS.forEach(function (w) { rect(solid, w[0], w[1], w[2], w[3], 1); });
    WR.GATES.forEach(function (g) { var b = gateBox(g); rect(solid, b[0], b[1], b[2], b[3], 0); rect(gtype, b[0], b[1], b[2], b[3], plan.gateGround); rect(gateCell, b[0], b[1], b[2], b[3], 1); });
    HEDGES.forEach(function (h) { rect(solid, h[0], h[1], h[2], h[3], 1); });
    TREES.forEach(function (t) { disc(solid, t[0], t[1], 0.38 * t[2], 1); });
    BENCHES.forEach(function (b) { if (b[2]) rect(solid, b[0] - .3, b[0] + .3, b[1] - .9, b[1] + .9, 1); else rect(solid, b[0] - .9, b[0] + .9, b[1] - .3, b[1] + .3, 1); });
    WR.BINS.forEach(function (b) { rect(solid, b.x - .7, b.x + .7, b.z - .7, b.z + .7, 1); });
    pblock.set(solid);   // until here everything blocks both
    if (plan.solids) plan.solids(G);
    WR.flowOn = false; for (var c = 0; c < N && !WR.flowOn; c++) if (flow[c]) WR.flowOn = true;
    WR.sealed = seal(solid, pblock, true);
    WR.GATES.forEach(function (g) { if (!(unlocked && unlocked[g.area])) { var b = gateBox(g); rect(solid, b[0], b[1], b[2], b[3], 1); rect(pblock, b[0], b[1], b[2], b[3], 1); } });
    WR.CHUTES.forEach(function (c, n) { var h = c.half || WR.CHUTE_HALF; rect(inlet, c.x - h, c.x + h, c.z - h, c.z + h, n); });
  };
  /* No leaf may rest where no tool can clear it. With every gate open, find the cells a player can stand in (walking
     from the start), then keep a free cell only if some standing spot within 2 m has a clear line to it (what the
     hands need). Any other free cell (a slot behind a bench, a pocket between props) is made solid, so leaves and
     feet simply cannot get in. A plan can keep cells the current clears instead (`sealKeep(c)`). Returns how many
     cells that was; with apply false it changes nothing and returns the list of cells it would have sealed. */
  function seal(sol, pb, apply) {
    var n = GW * GH, stand = new Uint8Array(n), seen = new Uint8Array(n), q = [], c, i, j, k, sealed = 0, R = 8, pt = { x: 0, z: 0 }, keep = plan.sealKeep;
    for (c = 0; c < n; c++) if (!pb[c]) { pt.x = X0 + (c % GW + .5) * CELL; pt.z = Z0 + (((c / GW) | 0) + .5) * CELL; if (!collideOn(pb, pt, 0.34)) stand[c] = 1; }
    c = WR.cellOf(WR.SPAWN.x, WR.SPAWN.z); seen[c] = 1; q.push(c);
    while (q.length) { c = q.pop(); for (k = 0; k < 4; k++) { var d = c + [1, -1, GW, -GW][k]; if (d >= 0 && d < n && stand[d] && !seen[d]) { seen[d] = 1; q.push(d); } } }
    var bad = [];
    for (c = 0; c < n; c++) {
      if (sol[c] || seen[c]) continue;
      if (keep && keep(c)) continue;
      var ci = c % GW, cj = (c / GW) | 0, ok = false;
      for (j = -R; j <= R && !ok; j++) for (i = -R; i <= R && !ok; i++) {
        var ni = ci + i, nj = cj + j; if (ni < 0 || nj < 0 || ni >= GW || nj >= GH || !seen[ni + nj * GW]) continue;
        var dist = Math.hypot(i, j) * CELL; if (dist > 2) continue;
        var steps = Math.ceil(dist / 0.1), clear = true;
        for (k = 1; k < steps && clear; k++) { var t = k / steps; if (sol[Math.floor(ni + .5 - i * t) + Math.floor(nj + .5 - j * t) * GW]) clear = false; }
        ok = clear;
      }
      if (!ok) bad.push(c);
    }
    if (!apply) return bad;
    for (k = 0; k < bad.length; k++) { sol[bad[k]] = 1; pb[bad[k]] = 1; sealed++; }
    return sealed;
  }
  /* Would making these cells solid strand any leaf ground (cells no standing spot can reach)? Checks the grid as it is
     now, with every gate counted as open, plus `cells`. Returns the cells that would be out of reach (empty: safe).
     For things a player places (a hurdle): about 20 ms on the biggest grid, so call it once per placement. */
  WR.strands = function (cells) {
    var s2 = solid.slice(), p2 = pblock.slice(), k;
    WR.GATES.forEach(function (g) { var b = gateBox(g); rect(s2, b[0], b[1], b[2], b[3], 0); rect(p2, b[0], b[1], b[2], b[3], 0); });
    for (k = 0; k < (cells || []).length; k++) { s2[cells[k]] = 1; p2[cells[k]] = 1; }
    return seal(s2, p2, false);
  };
  WR.openGate = function (area) {
    WR.GATES.forEach(function (g) { if (g.area === area) { var b = gateBox(g); rect(solid, b[0], b[1], b[2], b[3], 0); rect(pblock, b[0], b[1], b[2], b[3], 0); g.open = true; } });
  };
  /* Things placed or changed during play (a hurdle, a full net): block cells for the leaves and/or the player, and
     take the block away again later. o: { leaf (default true), player (default true), seal (default: when it blocks
     the player), leaves (whose leaves to move; default WR.leaves) }. Blocks are counted per cell, so two that overlap
     do not open a hole when one goes, and a cell that was already solid stays solid. Leaves in cells that become solid
     move out to the nearest free cell. With seal, any ground the block cuts off from every standing spot is blocked
     too (and opened again with it), so no leaf can be stranded. Returns a handle for unblock(). */
  WR.block = function (cells, o) {
    o = o || {}; var leaf = o.leaf !== false, player = o.player !== false, k, c, L2 = o.leaves || WR.leaves;
    var cut = (o.seal != null ? o.seal : player) ? WR.strands(cells) : [];   // worked out before anything changes
    for (k = 0; k < cells.length; k++) { c = cells[k]; if (c < 0 || c >= N) continue;
      if (leaf && rcL[c]++ === 0 && !solid[c]) { solid[c] = 1; rset[c] |= 1; }
      if (player && rcP[c]++ === 0 && !pblock[c]) { pblock[c] = 1; rset[c] |= 2; } }
    if (L2 && leaf) L2.evict(cells);
    var h = { cells: cells.slice(), leaf: leaf, player: player, on: true };
    if (cut.length) h.sub = WR.block(cut, { seal: false, leaves: L2 });   // the cut-off ground: closed to both
    return h;
  };
  // is cell c solid only because of a block placed during play?
  WR.runtimeSolid = function (c) { return (rset[c] & 1) === 1; };
  WR.unblock = function (h) {
    if (!h || !h.on) return; h.on = false; var opened = []; if (h.sub) WR.unblock(h.sub);
    for (var k = 0; k < h.cells.length; k++) { var c = h.cells[k]; if (c < 0 || c >= N) continue;
      if (h.leaf && rcL[c] && --rcL[c] === 0 && (rset[c] & 1)) { solid[c] = 0; rset[c] &= 2; opened.push(c); }
      if (h.player && rcP[c] && --rcP[c] === 0 && (rset[c] & 2)) { pblock[c] = 0; rset[c] &= 1; } }
    if (WR.leaves) WR.leaves.wakeNear(opened, 2);
  };
  // push a circle (the player) out of blocked cells; returns true if it touched anything
  function collideOn(arr, p, r) {
    var hit = false;
    for (var it = 0; it < 2; it++) {
      var i0 = ci(p.x - r), i1 = ci(p.x + r), j0 = cj(p.z - r), j1 = cj(p.z + r);
      for (var j = j0; j <= j1; j++) for (var i = i0; i <= i1; i++) {
        if (i >= 0 && j >= 0 && i < GW && j < GH && !arr[i + j * GW]) continue;
        var bx = X0 + i * CELL, bz = Z0 + j * CELL, qx = Math.max(bx, Math.min(p.x, bx + CELL)), qz = Math.max(bz, Math.min(p.z, bz + CELL));
        var dx = p.x - qx, dz = p.z - qz, d2 = dx * dx + dz * dz;
        if (d2 >= r * r) continue;
        hit = true;
        if (d2 > 1e-8) { var d = Math.sqrt(d2), k = (r - d) / d; p.x += dx * k; p.z += dz * k; }
        else { var cx = bx + CELL / 2, cz = bz + CELL / 2; if (Math.abs(p.x - cx) > Math.abs(p.z - cz)) p.x = cx + (p.x > cx ? 1 : -1) * (CELL / 2 + r); else p.z = cz + (p.z > cz ? 1 : -1) * (CELL / 2 + r); }
      }
    }
    return hit;
  }
  WR.collide = function (p, r) { return collideOn(pblock, p, r); };

  /* ---------- the garden, from the plan's lists ---------- */
  var kit = WR.kit, S = WR.surf, Builder = WR.Builder, lin = WR.lin, rng = WR.rng;
  // a gate's board: its garden's name, and what it costs while it is locked
  function signTexture(lines) {
    var c = document.createElement('canvas'), g = c.getContext('2d'), k; c.width = c.height = 512;
    g.fillStyle = '#6b4526'; g.fillRect(0, 136, 512, 240); g.fillStyle = '#7d5330'; g.fillRect(6, 142, 500, 228); g.fillStyle = '#f0e1bc'; g.fillRect(18, 154, 476, 204);
    var r = rng(lines[0].length * 31 + 7); for (k = 0; k < 60; k++) { g.fillStyle = 'rgba(150,110,60,' + (0.03 + r() * 0.05).toFixed(3) + ')'; g.fillRect(18, 154 + r() * 202, 476, 1 + r() * 2); }
    g.strokeStyle = '#a9824c'; g.lineWidth = 3; g.strokeRect(28, 164, 456, 184); g.fillStyle = '#8a6238'; [[34, 170], [478, 170], [34, 342], [478, 342]].forEach(function (q) { g.beginPath(); g.arc(q[0], q[1], 5, 0, 7); g.fill(); });
    g.fillStyle = '#3b2613'; g.textAlign = 'center'; g.font = '700 60px Fraunces, Georgia, serif'; g.fillText(lines[0], 256, lines[1] ? 244 : 276, 430);
    g.font = '600 46px Nunito, system-ui, sans-serif'; g.fillStyle = '#7a4a1e'; g.fillText(lines[1] || '', 256, 316, 430);
    var t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t;
  }
  /* the sky, painted on a canvas: a vertical gradient (`stops`), a glow round the sun at azimuth `az` (0..1 round the
     horizon) and soft clouds. o: { stops: [[0..1, colour], ...], glow: [[0..1, rgba], ...], glowR, sunY (0..1 down the
     canvas), clouds (how many banks), cloud (rgba), seed } */
  function skyTexture(az, o) {
    o = o || {};
    var c = document.createElement('canvas'); c.width = 1024; c.height = 512; var g = c.getContext('2d'), r = rng(o.seed || 31), gr = g.createLinearGradient(0, 0, 0, 512);
    (o.stops || LOOK0.sky.stops).forEach(function (s) { gr.addColorStop(s[0], s[1]); }); g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
    var sx = az * 1024, sy = 512 * (o.sunY != null ? o.sunY : 0.36), glowS = o.glow || [[0, 'rgba(255,244,214,.95)'], [0.07, 'rgba(255,236,190,.7)'], [0.35, 'rgba(255,214,150,.22)'], [1, 'rgba(255,214,150,0)']], gR = o.glowR || 300;
    if (o.glow !== false) [0, -1024, 1024].forEach(function (of) { var sg = g.createRadialGradient(sx + of, sy, 0, sx + of, sy, gR); glowS.forEach(function (s) { sg.addColorStop(s[0], s[1]); }); g.fillStyle = sg; g.fillRect(0, 0, 1024, 512); });
    var nC = o.clouds != null ? o.clouds : 11, cc = o.cloud || 'rgba(255,250,240,.3)', c0 = cc.replace(/[\d.]+\)$/, '0)');
    for (var i = 0; i < nC; i++) { var x = r() * 1024, y = 70 + r() * 120, n = 4 + (r() * 5 | 0), wv = 60 + r() * 90;
      for (var k = 0; k < n; k++) { var px = x + (r() - .5) * wv * 1.6, py = y + (r() - .5) * 16, rad = 16 + r() * 30; [0, -1024, 1024].forEach(function (of) { var cg = g.createRadialGradient(px + of, py, 0, px + of, py, rad * 1.8); cg.addColorStop(0, cc); cg.addColorStop(1, c0); g.fillStyle = cg; g.beginPath(); g.ellipse(px + of, py, rad * 1.8, rad * 0.7, 0, 0, 6.3); g.fill(); }); } }
    if (o.paint) o.paint(g, 1024, 512, r);   // a plan's own touches (stars, a moon, a sea haze)
    var t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t;
  }
  // everything a plan's draw(ctx) and its other hooks can use to make things is WR.kit; these two are the engine's own
  kit.signTexture = signTexture; kit.skyTexture = skyTexture; kit.gateBox = gateBox;
  // one flat sheet for each rectangle [x0, x1, z0, z1]
  function flat(list, y) { var p = [], n = []; list.forEach(function (b) { [[0, 2], [0, 3], [1, 2], [1, 2], [0, 3], [1, 3]].forEach(function (v) { p.push(b[v[0]], y, b[v[1]]); n.push(0, 1, 0); }); }); var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); return g; }

  WR.buildWorld = function (scene) {
    var T = WR.T || function (s) { return s; };
    var out = { gates: [], bins: [], collectors: [] }, L = plan.look;
    // light first, so the sky can put its glow where the sun is
    var sunPos = new THREE.Vector3().fromArray(L.sun.pos), sunAt = new THREE.Vector3().fromArray(L.sun.at), sd = sunPos.clone().sub(sunAt).normalize();
    var hemi = new THREE.HemisphereLight(lin(L.hemi.sky), lin(L.hemi.ground), L.hemi.intensity); scene.add(hemi); var amb = new THREE.AmbientLight(0xffffff, L.ambient); scene.add(amb);
    var dir = new THREE.DirectionalLight(lin(L.sun.color), L.sun.intensity); dir.position.copy(sunPos); dir.target.position.copy(sunAt); scene.add(dir); scene.add(dir.target);
    var sh = L.sun.shadow || 40, cam = dir.shadow.camera; cam.left = -sh; cam.right = sh; cam.top = sh; cam.bottom = -sh; cam.near = L.sun.near || 5; cam.far = L.sun.far || 150; dir.shadow.mapSize.set(2048, 2048); dir.shadow.bias = -0.0008; dir.shadow.normalBias = 0.03;
    out.sun = dir; out.sunDir = sd; out.hemi = hemi; out.amb = amb;
    S.look(L, sd, lin); function bare(o) { return merge(o, { clouds: 0 }); }   // the sky's own material draws the clouds
    var az = Math.atan2(sd.z, -sd.x) / (Math.PI * 2); if (az < 0) az += 1;
    var sky = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), S.sky(new THREE.MeshBasicMaterial({ map: skyTexture(az, bare(L.sky)), side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: false }))); sky.renderOrder = -10; scene.add(sky);
    out.sky = sky;
    scene.fog = new THREE.Fog(lin(L.fog.color), L.fog.near, L.fog.far);
    if (L.far) { var far = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), S.ground({ far: true })); far.material.color.copy(lin(L.far)); far.rotation.x = -Math.PI / 2; far.position.y = -0.03; far.receiveShadow = true; scene.add(far); out.far = far; }

    // the ground is one sheet: its material reads what is where from the grid
    S.grounds(plan.grounds, lin); S.gridMap(); var gm = S.ground(), sheets = WR.AREAS.map(function (a) { return [a.x0, a.x1, a.z0, a.z1]; }).concat(WR.GATES.map(gateBox));
    plan.overlays.forEach(function (o) { sheets = sheets.concat(o.rects); });
    var ground = new THREE.Mesh(flat(sheets, 0), gm); ground.receiveShadow = true; scene.add(ground); out.ground = ground; out.groundMats = plan.grounds.map(function () { return gm; });

    /* Three batches: B for everything solid, B.leaf for leaves and flowers, B.panes for windows. Walls, hedges and trees
       come first, then the benches and the plan's own scenery. */
    var B = new Builder(), glowB = new Builder(), k; B.leaf = new Builder(); B.panes = new Builder();
    kit.walls(B, WALLS, plan.wallStyle); HEDGES.forEach(function (h) { kit.hedge(B, h[0], h[1], h[2], h[3], plan.hedgeStyle.h, plan.hedgeStyle); });
    if (plan.dress !== false) kit.dress(B);
    TREES.forEach(function (t, n) { kit.tree(B, t[0], t[1], t[2], n + 1); });
    BENCHES.forEach(function (b) { kit.bench(B, b[0], b[1], b[2]); });
    var ctx = { plan: plan, scene: scene, B: B, glow: glowB, out: out, T: T, cellOf: WR.cellOf };
    for (k in WR.kit) ctx[k] = WR.kit[k];
    if (plan.draw) plan.draw(ctx);
    // chutes: an iron grate in a painted kerb. Nets: two posts, a frame and a mesh, with a heap that grows.
    WR.CHUTES.forEach(function (c, n) {
      var hh = c.half || WR.CHUTE_HALF, rec = { def: c, heap: null };
      if (c.kind === 'net') {
        if (c.draw !== false) {
          var N2 = kit.net(B, scene, c.x, c.z, hh, c.axis === 'z'); N2.heap.scale.set(hh * 1.2, .05, hh * 1.2); rec.panel = N2.panel; rec.heap = N2.heap;
        }
      } else {
        kit.chute(B, c.x, c.z, hh);
      }
      out.collectors[n] = rec;
    });
    // bins: a slatted compost crate with a flag; the leaf heap inside is its own thing so it can grow
    WR.BINS.forEach(function (b) { var heap = kit.bin(B, b.x, b.z); heap.position.set(b.x, .2, b.z); heap.scale.y = .3; scene.add(heap); out.bins.push({ def: b, heap: heap }); });
    var props = B.mesh(null, true); props.castShadow = props.receiveShadow = true; scene.add(props); out.props = props;
    if (B.leaf.p.length) { var green = B.leaf.mesh(S.leaves()); green.castShadow = green.receiveShadow = true; scene.add(green); out.leafage = green; }
    if (B.panes.p.length) { var panes = B.panes.mesh(S.pane()); scene.add(panes); out.panes = panes; }
    var glowM = glowB.mesh(new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })); scene.add(glowM); out.glow = glowM;
    // soft dark patches under the trees, for the setting without real shadows
    var bc = document.createElement('canvas'); bc.width = bc.height = 64; var bg2 = bc.getContext('2d'), bgr = bg2.createRadialGradient(32, 32, 4, 32, 32, 32); bgr.addColorStop(0, 'rgba(20,16,8,.5)'); bgr.addColorStop(1, 'rgba(20,16,8,0)'); bg2.fillStyle = bgr; bg2.fillRect(0, 0, 64, 64);
    var blobG = new THREE.PlaneGeometry(2, 2), blobM = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(bc), transparent: true, depthWrite: false });
    out.blobs = new THREE.Group(); TREES.forEach(function (t) { var m = new THREE.Mesh(blobG, blobM); m.rotation.x = -Math.PI / 2; m.position.set(t[0] + 1.1 * t[2], .021, t[1] - .9 * t[2]); m.scale.set(3.4 * t[2], 2.8 * t[2], 1); out.blobs.add(m); }); scene.add(out.blobs);
    // gates: two leaves of upright pales that swing open, an iron arch from pier to pier and a board hanging from it
    WR.GATES.forEach(function (g) {
      var grp = new THREE.Group(), leaves = [], top = 0; WALLS.forEach(function (w) { if (g.x > w[0] - 1.8 && g.x < w[1] + 1.8 && g.z > w[2] - 1.8 && g.z < w[3] + 1.8) top = Math.max(top, w[4]); });
      [-1, 1].forEach(function (side) { var m = kit.gateLeaf(side, g.color, plan.wallStyle.piers && top ? 0.33 : 0).mesh(); m.castShadow = m.receiveShadow = true; var piv = new THREE.Group(); piv.position.x = side * 1.5; piv.add(m); grp.add(piv); leaves.push({ piv: piv, side: side }); });
      if (g.from >= 0 && plan.arches !== false) { var arch = kit.overthrow(Math.max(2.6, top), top || 0).mesh(); arch.castShadow = true; grp.add(arch); }
      var sign = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.2), new THREE.MeshLambertMaterial({ transparent: true, alphaTest: 0.5 })); sign.position.set(0, 2.75, .034); sign.receiveShadow = true; grp.add(sign);
      var back = new THREE.Mesh(sign.geometry, sign.material); back.position.set(0, 2.75, -.034); back.rotation.y = Math.PI; back.receiveShadow = true; grp.add(back);   // readable from both sides
      var board = new Builder().as('timber').box(0, 0, -.034, 2.22, 1.05, .06, '#6b4526').mesh(); board.castShadow = true; sign.add(board);
      grp.position.set(g.x, 0, g.z); if (g.axis === 'z') grp.rotation.y = Math.PI / 2; scene.add(grp);
      out.gates.push({ def: g, leaves: leaves, sign: sign, back: back, open: 0, target: 0, group: grp });
    });
    // a gate's sign only shows once the garden it is reached from is open (`from` on the gate; -1: never)
    out.refreshSigns = function (state) {
      out.gates.forEach(function (G2) { var ar = G2.def.area, a = WR.AREAS[ar], un = state && state.unlocked[ar], from = G2.def.from;
        var show = !!state && from >= 0 && !!state.unlocked[from]; G2.sign.visible = G2.back.visible = show; if (!show) return;
        if (G2.sign.material.map) G2.sign.material.map.dispose();
        G2.sign.material.map = signTexture([T(a.name), un ? '' : T('Locked') + ' · ' + a.cost]); G2.sign.material.needsUpdate = true; });
    };
    /* Change the light during play (a dusk): any of sun { pos, at, color, intensity }, hemi { sky, ground, intensity },
       ambient, fog { color, near, far }, sky { tint } (multiplies the painted sky) or sky { stops, ... } (paints it
       again: slow, do it rarely; `map` hands it a picture painted already), far (colour). Colours are screen colours. The shadow map is drawn again when the sun
       has moved more than about half a degree. Exposure is the renderer's: game.js handles `exposure`. */
    var shadowDir = sd.clone(), tmpC = new THREE.Color(), now = L;
    out.setLook = function (o) {
      var pic = o.sky && o.sky.map; if (pic) { o = Object.assign({}, o, { sky: Object.assign({}, o.sky) }); delete o.sky.map; }   // (a picture is not part of a look)
      if (o.sun) { var S2 = o.sun; if (S2.pos) dir.position.fromArray(S2.pos); if (S2.at) dir.target.position.fromArray(S2.at); if (S2.color) dir.color.copy(lin(S2.color)); if (S2.intensity != null) dir.intensity = S2.intensity;
        if (S2.pos || S2.at) { out.sunDir.copy(dir.position).sub(dir.target.position).normalize(); dir.target.updateMatrixWorld(); if (out.sunDir.dot(shadowDir) < 0.99996) { shadowDir.copy(out.sunDir); dir.shadow.needsUpdate = true; } } }
      if (o.hemi) { if (o.hemi.sky) hemi.color.copy(lin(o.hemi.sky)); if (o.hemi.ground) hemi.groundColor.copy(lin(o.hemi.ground)); if (o.hemi.intensity != null) hemi.intensity = o.hemi.intensity; }
      if (o.ambient != null) amb.intensity = o.ambient;
      if (o.fog) { if (o.fog.color) scene.fog.color.copy(lin(o.fog.color)); if (o.fog.near != null) scene.fog.near = o.fog.near; if (o.fog.far != null) scene.fog.far = o.fog.far; }
      if (o.sky) { if (o.sky.tint) sky.material.color.copy(tmpC.set(o.sky.tint)); if (o.sky.stops || o.sky.paint) { var a2 = Math.atan2(out.sunDir.z, -out.sunDir.x) / (Math.PI * 2); if (a2 < 0) a2 += 1; var old = sky.material.map; now = merge(now, { sky: o.sky }); sky.material.map = pic || skyTexture(a2, bare(now.sky)); sky.material.needsUpdate = true; if (old) old.dispose(); } }
      if (o.far && out.far) out.far.material.color.copy(lin(o.far));
      now = merge(now, { sun: o.sun, sky: o.sky }); S.look(now, out.sunDir, lin);   // what glass, water and clouds show
    };
    if (plan.afterBuild) plan.afterBuild(ctx);
    out.ctx = ctx;
    return out;
  };
})();
