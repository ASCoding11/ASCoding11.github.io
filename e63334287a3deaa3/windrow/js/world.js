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
     lists; the plan's own scenery comes from its draw(ctx). All shapes and textures are made here in code; nothing is
     downloaded. STORIES.md (the story notes) describes every plan field. */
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

  /* ---------- defaults, so a plan only says what is its own ---------- */
  var CANOPY0 = ['#d98a2b', '#c8502a', '#e2b53c', '#b83e25', '#d9a13a', '#a9ad3d', '#cf6f2a'];
  var GROUNDS0 = [
    { id: 'lawn', tex: 'lawn', scale: 0.5, friction: 7.5, map: '#86a85c' }, { id: 'pave', tex: 'pave', scale: 0.5, friction: 3.2, map: '#c9c2b0' },
    { id: 'deck', tex: 'deck', scale: 0.8, friction: 4.2, map: '#c79a62', step: 'wood' }, { id: 'gravel', tex: 'gravel', scale: 0.6, friction: 6.0, map: '#d6c8a4' }];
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
    P.wallStyle = merge({ tex: 'brick', scale: 0.42, cap: '#d6cdbb', piers: true }, P.wallStyle);
    P.hedgeStyle = merge({ tex: 'hedge', h: 1.9, scale: 0.5 }, P.hedgeStyle);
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

  /* ---------- small helpers for making things ---------- */
  function rng(seed) { var s = seed >>> 0; return function () { s = (s + 0x6D2B79F5) | 0; var t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  WR.rng = rng;
  function canvas(n, fn) { var c = document.createElement('canvas'); c.width = c.height = n; fn(c.getContext('2d'), n); return c; }
  function tex(c, rep) { var t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; t.encoding = THREE.sRGBEncoding; if (rep) t.repeat.set(rep, rep); return t; }
  WR.tex = tex;
  function speckle(g, n, count, cols, min, max, r) { for (var i = 0; i < count; i++) { g.fillStyle = cols[(r() * cols.length) | 0]; var s = min + r() * (max - min); g.fillRect(r() * n, r() * n, s, s); } }
  function texLawn() { var r = rng(11); return canvas(512, function (g, n) {
    g.fillStyle = '#5c8c3a'; g.fillRect(0, 0, n, n);
    for (var i = 0; i < 900; i++) { g.fillStyle = ['rgba(70,115,45,.35)', 'rgba(110,160,70,.3)', 'rgba(60,100,40,.3)'][(r() * 3) | 0]; g.beginPath(); g.ellipse(r() * n, r() * n, 10 + r() * 26, 8 + r() * 18, r() * 3, 0, 6.3); g.fill(); }
    g.lineWidth = 1.3; g.lineCap = 'round'; for (i = 0; i < 9000; i++) { var x = r() * n, y = r() * n; g.strokeStyle = ['rgba(140,185,85,.6)', 'rgba(48,88,34,.55)', 'rgba(96,146,60,.6)', 'rgba(170,200,100,.4)'][(r() * 4) | 0]; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - .5) * 5, y - 3 - r() * 7); g.stroke(); }
  }); }
  function texPave() { var r = rng(12); return canvas(512, function (g, n) {
    g.fillStyle = '#6f6a60'; g.fillRect(0, 0, n, n);
    for (var y = 0; y < 4; y++) for (var x = -1; x < 3; x++) { var ox = (y % 2) * 128 + x * 256, sh = 158 + (r() * 30 | 0), oy = y * 128;
      [ox, ox - n].forEach(function (px) { g.fillStyle = 'rgb(' + (sh + 10) + ',' + (sh + 3) + ',' + (sh - 12) + ')'; g.fillRect(px + 4, oy + 4, 248, 120);
        g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(px + 4, oy + 4, 248, 3); g.fillRect(px + 4, oy + 4, 3, 120); g.fillStyle = 'rgba(0,0,0,.14)'; g.fillRect(px + 4, oy + 121, 248, 3); g.fillRect(px + 249, oy + 4, 3, 120); }); }
    speckle(g, n, 5200, ['rgba(0,0,0,.05)', 'rgba(255,255,255,.06)', 'rgba(90,70,40,.07)'], 1, 5, r);
  }); }
  function texDeck() { var r = rng(13); return canvas(256, function (g, n) {
    for (var p = 0; p < 4; p++) { var sh = r(); g.fillStyle = 'rgb(' + (150 + sh * 26 | 0) + ',' + (104 + sh * 20 | 0) + ',' + (62 + sh * 14 | 0) + ')'; g.fillRect(0, p * 64, n, 64);
      g.strokeStyle = 'rgba(80,48,22,.22)'; g.lineWidth = 1; for (var k = 0; k < 9; k++) { var y = p * 64 + 5 + r() * 54; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(80, y + r() * 6 - 3, 170, y + r() * 6 - 3, n, y); g.stroke(); }
      g.fillStyle = '#4c311a'; g.fillRect(0, p * 64, n, 3); var jx = r() * n; g.fillRect(jx, p * 64, 2, 64); g.fillStyle = '#3a2513'; g.fillRect(jx + 6, p * 64 + 14, 3, 3); g.fillRect(jx + 6, p * 64 + 46, 3, 3); }
  }); }
  function texGravel() { var r = rng(14); return canvas(256, function (g, n) { g.fillStyle = '#b9a987'; g.fillRect(0, 0, n, n); speckle(g, n, 5200, ['#a59373', '#cbbd9c', '#948264', '#d8ccae', '#857456'], 2, 5, r); }); }
  function texBrick() { var r = rng(15); return canvas(512, function (g, n) {
    g.fillStyle = '#c9bda8'; g.fillRect(0, 0, n, n);
    for (var y = 0; y < 16; y++) for (var x = -1; x < 8; x++) { var ox = x * 64 + (y % 2) * 32, t = r(), dk = r() < .12 ? -34 : 0;
      g.fillStyle = 'rgb(' + (158 + t * 36 + dk | 0) + ',' + (88 + t * 24 + dk * .6 | 0) + ',' + (64 + t * 18 + dk * .5 | 0) + ')'; g.fillRect(ox + 2, y * 32 + 2, 60, 28);
      g.fillStyle = 'rgba(255,230,200,.13)'; g.fillRect(ox + 2, y * 32 + 2, 60, 3); g.fillStyle = 'rgba(40,10,0,.16)'; g.fillRect(ox + 2, y * 32 + 27, 60, 3); }
    speckle(g, n, 3600, ['rgba(0,0,0,.06)', 'rgba(255,240,220,.07)'], 1, 4, r);
  }); }
  function texHedge() { var r = rng(16); return canvas(256, function (g, n) {
    g.fillStyle = '#2f5a2c'; g.fillRect(0, 0, n, n);
    for (var i = 0; i < 2600; i++) { g.fillStyle = ['#356a31', '#28502a', '#417a38', '#234724', '#4d8a3e'][(r() * 5) | 0]; g.beginPath(); g.ellipse(r() * n, r() * n, 2 + r() * 4, 1.5 + r() * 2.5, r() * 3.14, 0, 6.3); g.fill(); }
  }); }
  var TEXTURES = { lawn: texLawn, pave: texPave, deck: texDeck, gravel: texGravel, brick: texBrick, hedge: texHedge };
  // a texture by name, or a plan's own function(kit) that returns a canvas
  function texCanvas(t) { return typeof t === 'function' ? t(WR.kit) : TEXTURES[t](); }

  // colours are written as ordinary screen colours and turned into linear light here (the renderer shows sRGB)
  function lin(c) { return new THREE.Color(c).convertSRGBToLinear(); }
  WR.lin = lin;
  // a pile of boxes, cylinders and blobs with a colour each, drawn as one mesh
  function Builder() { this.p = []; this.n = []; this.c = []; }
  Builder.prototype.add = function (geo, color, x, y, z, ry, jitter) {
    var g = geo.index ? geo.toNonIndexed() : geo, m = new THREE.Matrix4().makeRotationY(ry || 0); m.setPosition(x, y, z); g.applyMatrix4(m);
    var P = g.attributes.position.array, N = g.attributes.normal.array, col = lin(color), j = jitter || 0;
    for (var i = 0; i < P.length; i += 9) { var k = 1 + (Math.sin(i * 12.9898 + x * 7.1) * 43758.5453 % 1) * j;
      for (var v = 0; v < 9; v += 3) { this.p.push(P[i + v], P[i + v + 1], P[i + v + 2]); this.n.push(N[i + v], N[i + v + 1], N[i + v + 2]); this.c.push(col.r * k, col.g * k, col.b * k); } }
    g.dispose(); return this;
  };
  Builder.prototype.box = function (x, y, z, w, h, d, color, ry) { return this.add(new THREE.BoxGeometry(w, h, d), color, x, y, z, ry); };
  Builder.prototype.cyl = function (x, y, z, rt, rb, h, color, seg) { return this.add(new THREE.CylinderGeometry(rt, rb, h, seg || 10), color, x, y, z); };
  Builder.prototype.blob = function (x, y, z, r, color, sy, seed) {
    var g = new THREE.IcosahedronGeometry(r, 1), P = g.attributes.position.array, rr = rng((seed || 1) * 977 + 5), cache = {};
    for (var i = 0; i < P.length; i += 3) { var key = P[i].toFixed(2) + P[i + 1].toFixed(2) + P[i + 2].toFixed(2), k = cache[key] || (cache[key] = 0.82 + rr() * 0.36); P[i] *= k; P[i + 1] *= k * (sy || 1); P[i + 2] *= k; }
    g.computeVertexNormals(); return this.add(g, color, x, y, z, 0, 0.16);
  };
  // a smooth ball, stretched to (rx,ry,rz)
  Builder.prototype.ball = function (x, y, z, rx, ry, rz, color, seg) { var g = new THREE.SphereGeometry(1, seg || 10, Math.max(6, (seg || 10) - 2)); g.scale(rx, ry, rz); g.computeVertexNormals(); return this.add(g, color, x, y, z); };
  // ready-made triangles: positions, normals, colours (already linear)
  Builder.prototype.raw = function (P, N, C) { for (var i = 0; i < P.length; i++) { this.p.push(P[i]); this.n.push(N[i]); this.c.push(C[i]); } return this; };
  Builder.prototype.mesh = function (mat) {
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    return new THREE.Mesh(g, mat || new THREE.MeshLambertMaterial({ vertexColors: true }));
  };
  WR.Builder = Builder;
  // boxes sharing one repeating texture, with texture coordinates taken from where each face is in the world
  function texBoxes(list, h0, y0, scale) {
    var p = [], n = [], uv = [];
    list.forEach(function (b) {
      var h = h0 || b[4], g = new THREE.BoxGeometry(b[1] - b[0], h, b[3] - b[2]).toNonIndexed(); g.translate((b[0] + b[1]) / 2, y0 + h / 2, (b[2] + b[3]) / 2);
      var P = g.attributes.position.array, N = g.attributes.normal.array;
      for (var i = 0; i < P.length; i += 3) { p.push(P[i], P[i + 1], P[i + 2]); n.push(N[i], N[i + 1], N[i + 2]);
        if (Math.abs(N[i + 1]) > .5) uv.push(P[i] * scale, P[i + 2] * scale); else if (Math.abs(N[i]) > .5) uv.push(P[i + 2] * scale, P[i + 1] * scale); else uv.push(P[i] * scale, P[i + 1] * scale); }
    });
    var G2 = new THREE.BufferGeometry(); G2.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); G2.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); G2.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return G2;
  }
  function groundGeo(list, y, scale) {
    var p = [], n = [], uv = [];
    list.forEach(function (b) { [[0, 2], [0, 3], [1, 2], [1, 2], [0, 3], [1, 3]].forEach(function (v) { p.push(b[v[0]], y, b[v[1]]); n.push(0, 1, 0); uv.push(b[v[0]] * scale, b[v[1]] * scale); }); });
    var G2 = new THREE.BufferGeometry(); G2.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); G2.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); G2.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return G2;
  }
  function signTexture(lines) {
    var t = new THREE.CanvasTexture(canvas(256, function (g) {
      g.fillStyle = '#6b4526'; g.fillRect(0, 64, 256, 128); g.fillStyle = '#f3e3bd'; g.fillRect(6, 70, 244, 116);
      g.fillStyle = '#3b2613'; g.textAlign = 'center'; g.font = '700 30px Fraunces, Georgia, serif'; g.fillText(lines[0], 128, 116, 232);
      g.font = '600 24px Nunito, system-ui, sans-serif'; g.fillStyle = '#7a4a1e'; g.fillText(lines[1] || '', 128, 160, 232);
    })); t.encoding = THREE.sRGBEncoding; return t;
  }


  /* ---------- the things that stand in a garden ---------- */
  // a tree: a tapered trunk with two limbs and a crown of rounded, lumpy masses, lighter on top and darker beneath.
  // `crown` (optional) is the Builder the crown goes into, so a story can give trees crowns it can change or hide.
  function tree(B, x, z, s, n, fine, crown) {
    var H = 3.1 * s, bark = '#5b4332', g, k, CB = crown || B, CANOPY = plan.canopy;
    B.cyl(x, H / 2, z, 0.17 * s, 0.33 * s, H, bark, 9); B.cyl(x, 0.12, z, 0.34 * s, 0.5 * s, 0.24, bark, 9);
    [[0.62, 0.9, 1.5], [-0.55, 2.6, 1.3], [0.4, 4.4, 1.1]].forEach(function (b) {
      g = new THREE.CylinderGeometry(0.06 * s, 0.12 * s, b[2] * s, 6); g.translate(0, b[2] * s / 2, 0); g.rotateZ(b[0]); g.rotateY(b[1] + n); B.add(g, bark, x, H * 0.72, z); });
    var c1 = lin(CANOPY[n % CANOPY.length]), c2 = lin(CANOPY[(n + 3) % CANOPY.length]), col = new THREE.Color();
    [[0, 1.15, 0, 2.05], [1.25, 0.45, 0.45, 1.4], [-1.15, 0.6, -0.7, 1.5], [0.25, 0.4, -1.25, 1.25], [-0.4, 1.95, 0.35, 1.2], [0.3, 0.5, 1.2, 1.15]].forEach(function (L, li) {
      var r = L[3] * s, geo = new THREE.IcosahedronGeometry(1, fine ? 2 : 1), P = geo.attributes.position.array, pp = [], nn = [], cc = [], sd = n * 1.7 + li * 2.3;
      for (k = 0; k < P.length; k += 3) {
        var nx = P[k], ny = P[k + 1], nz = P[k + 2], d = 1 + 0.15 * Math.sin(3.1 * nx + sd) * Math.sin(2.7 * ny + sd * 1.3) + 0.11 * Math.sin(4.7 * nz + sd * 2.1) + 0.06 * Math.sin(9 * nx + 7 * nz + sd);
        pp.push(x + L[0] * s + nx * r * d, H + L[1] * s + ny * r * d * 0.8, z + L[2] * s + nz * r * d); nn.push(nx, ny, nz);
        var mix = 0.5 + 0.5 * Math.sin(5.3 * nx + 4.1 * nz + sd * 3), shade = 0.58 + 0.5 * Math.max(0, ny * 0.5 + 0.5) + 0.12 * Math.sin(11 * nx + 13 * ny + 9 * nz + sd);
        col.copy(c1).lerp(c2, mix * 0.35); cc.push(col.r * shade, col.g * shade, col.b * shade);
      }
      CB.raw(pp, nn, cc); geo.dispose();
    });
  }
  function bench(B, x, z, turned) {
    var ry = turned ? Math.PI / 2 : 0, wood = '#9a6638', wood2 = '#8a5a30', iron = '#2d2b2a', q;
    function at(lx, y, lz, w, h, d, c) { var X = turned ? lz : lx, Zz = turned ? lx : lz; B.box(x + X, y, z + Zz, w, h, d, c, ry); }
    for (q = 0; q < 3; q++) at(0, 0.44, -0.16 + q * 0.16, 1.8, 0.04, 0.13, q % 2 ? wood2 : wood);
    for (q = 0; q < 2; q++) at(0, 0.66 + q * 0.17, 0.25, 1.8, 0.12, 0.04, q % 2 ? wood2 : wood);
    [-0.82, 0.82].forEach(function (e) { at(e, 0.22, -0.2, 0.06, 0.44, 0.06, iron); at(e, 0.44, 0.24, 0.06, 0.88, 0.06, iron); at(e, 0.6, 0, 0.07, 0.05, 0.5, iron); at(e, 0.4, 0, 0.05, 0.05, 0.46, iron); });
  }
  /* a garden house facing -z: door, lit windows with shutters, roof, chimney, a step and pots. Hs = { x0, x1, z0, z1 }
     (its footprint; mark it solid in the plan's solids()), pots = [[x, z], ...]. `o` may change the colours: wall, trim,
     roof, roof2, door (the defaults are the Walled Gardens' house). */
  function house(B, glow, Hs, pots, o) {
    o = o || {};
    var cx = (Hs.x0 + Hs.x1) / 2, z0 = Hs.z0, z1 = Hs.z1, zc = (z0 + z1) / 2, w = Hs.x1 - Hs.x0, d = z1 - z0, wall = o.wall || '#eadfc4', trim = o.trim || '#f6f1e4', roof = o.roof || '#a4543a', green = o.door || '#35604a', q;
    B.box(cx, 1.55, zc, w, 3.1, d, wall); B.box(cx, 0.3, zc, w + 0.12, 0.6, d + 0.12, '#9a5b42');
    // roof: two slopes, a ridge, gable ends, a chimney
    var half = d / 2 + 0.35, rise = 1.9, len = Math.hypot(half, rise), ang = Math.atan2(rise, half), g1 = new THREE.BoxGeometry(w + 0.8, 0.16, len); g1.rotateX(-ang); B.add(g1, roof, cx, 3.1 + rise / 2, zc - half / 2);
    var g2 = new THREE.BoxGeometry(w + 0.8, 0.16, len); g2.rotateX(ang); B.add(g2, o.roof2 || '#93482f', cx, 3.1 + rise / 2, zc + half / 2);
    B.box(cx, 3.1 + rise + 0.04, zc, w + 0.9, 0.14, 0.24, '#7d3d28');
    var wc = lin(wall), gp = [], gn = [], gcc = [];
    [-1, 1].forEach(function (sd) { var X = cx + sd * w / 2, pts = sd < 0 ? [[z0, 3.1], [z1, 3.1], [zc, 3.1 + rise]] : [[z1, 3.1], [z0, 3.1], [zc, 3.1 + rise]]; pts.forEach(function (p2) { gp.push(X, p2[1], p2[0]); gn.push(sd, 0, 0); gcc.push(wc.r, wc.g, wc.b); }); });
    B.raw(gp, gn, gcc);
    B.box(cx + 3.1, 4.9, zc + 0.9, 0.75, 1.7, 0.75, '#9a5b42'); B.box(cx + 3.1, 5.8, zc + 0.9, 0.9, 0.12, 0.9, '#d8d0c0');
    // the door, its step and a small canopy
    var zf = z0 - 0.02;
    B.box(cx, 1.2, zf, 1.36, 2.4, 0.1, trim); B.box(cx, 1.14, zf - 0.04, 1.06, 2.16, 0.08, green);
    [[-0.26, 1.62], [0.26, 1.62], [-0.26, 0.66], [0.26, 0.66]].forEach(function (pn) { B.box(cx + pn[0], pn[1], zf - 0.085, 0.36, pn[1] > 1 ? 0.72 : 0.8, 0.02, '#2b4f3d'); });
    B.ball(cx + 0.4, 1.12, zf - 0.11, 0.045, 0.045, 0.045, '#e0b53a'); B.box(cx, 2.56, zf - 0.34, 1.9, 0.1, 0.8, roof);
    B.box(cx, 0.09, z0 - 0.42, 2.0, 0.18, 0.84, '#c9c2b2'); B.box(cx, 0.045, z0 - 0.98, 2.3, 0.09, 0.34, '#bdb5a4'); B.box(cx, 0.105, z0 - 0.5, 0.95, 0.03, 0.5, '#7b5536');
    // windows with shutters; the glass is its own bright mesh so it glows a little
    [-3.05, 3.05].forEach(function (wx0) {
      var wx = cx + wx0;
      B.box(wx, 1.75, zf, 1.56, 1.46, 0.1, trim); glow.box(wx, 1.75, zf - 0.03, 1.36, 1.26, 0.06, '#ffd88c');
      B.box(wx, 1.75, zf - 0.07, 0.05, 1.26, 0.03, trim); B.box(wx, 1.75, zf - 0.07, 1.36, 0.05, 0.03, trim); B.box(wx, 1.0, zf - 0.07, 1.7, 0.07, 0.2, trim);
      [-1, 1].forEach(function (sd) { B.box(wx + sd * 0.98, 1.75, zf - 0.03, 0.38, 1.46, 0.05, green); });
      B.box(wx, 0.86, zf - 0.2, 1.5, 0.2, 0.26, '#7b5536'); for (q = 0; q < 6; q++) B.ball(wx - 0.62 + q * 0.25, 1.02, zf - 0.2, 0.15, 0.13, 0.13, ['#c8452a', '#e08a32', '#d9a23a'][q % 3], 7);
    });
    glow.ball(cx + 0.95, 2.05, zf - 0.12, 0.09, 0.12, 0.09, '#fff2c8'); B.box(cx + 0.95, 2.22, zf - 0.08, 0.05, 0.2, 0.14, '#2d2b2a');
    (pots || []).forEach(function (pt, i) { B.cyl(pt[0], 0.22, pt[1], 0.26, 0.19, 0.44, '#b0623f', 12); B.ball(pt[0], 0.62, pt[1], 0.3, 0.3, 0.3, i ? '#4d8a3e' : '#3f7d3a', 9); });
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
  // everything a plan's draw(ctx) and its other hooks can use to make things (also WR.kit)
  WR.kit = { rng: rng, lin: lin, Builder: Builder, tex: tex, canvas: canvas, speckle: speckle, textures: TEXTURES, texCanvas: texCanvas, texBoxes: texBoxes, groundGeo: groundGeo,
    signTexture: signTexture, skyTexture: skyTexture, tree: tree, bench: bench, house: house, gateBox: gateBox };

  WR.buildWorld = function (scene) {
    var T = WR.T || function (s) { return s; };
    var out = { gates: [], bins: [], collectors: [] }, L = plan.look;
    // light first, so the sky can put its glow where the sun is
    var sunPos = new THREE.Vector3().fromArray(L.sun.pos), sunAt = new THREE.Vector3().fromArray(L.sun.at), sd = sunPos.clone().sub(sunAt).normalize();
    var hemi = new THREE.HemisphereLight(lin(L.hemi.sky), lin(L.hemi.ground), L.hemi.intensity); scene.add(hemi); var amb = new THREE.AmbientLight(0xffffff, L.ambient); scene.add(amb);
    var dir = new THREE.DirectionalLight(lin(L.sun.color), L.sun.intensity); dir.position.copy(sunPos); dir.target.position.copy(sunAt); scene.add(dir); scene.add(dir.target);
    var sh = L.sun.shadow || 40, cam = dir.shadow.camera; cam.left = -sh; cam.right = sh; cam.top = sh; cam.bottom = -sh; cam.near = L.sun.near || 5; cam.far = L.sun.far || 150; dir.shadow.mapSize.set(2048, 2048); dir.shadow.bias = -0.0008; dir.shadow.normalBias = 0.03;
    out.sun = dir; out.sunDir = sd; out.hemi = hemi; out.amb = amb;
    var az = Math.atan2(sd.z, -sd.x) / (Math.PI * 2); if (az < 0) az += 1;
    var sky = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.MeshBasicMaterial({ map: skyTexture(az, L.sky), side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: false })); sky.renderOrder = -10; scene.add(sky);
    out.sky = sky;
    scene.fog = new THREE.Fog(lin(L.fog.color), L.fog.near, L.fog.far);
    if (L.far) { var far = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), new THREE.MeshLambertMaterial({ color: lin(L.far) })); far.rotation.x = -Math.PI / 2; far.position.y = -0.03; scene.add(far); out.far = far; }

    // ground, one mesh per surface
    var GR = plan.grounds, mats = GR.map(function (g) { return texCanvas(g.tex); }).map(function (c) { return new THREE.MeshLambertMaterial({ map: tex(c) }); });
    var lists = GR.map(function () { return []; });
    WR.AREAS.forEach(function (a) { lists[a.ground].push([a.x0, a.x1, a.z0, a.z1]); });
    lists.forEach(function (l, i) { if (!l.length) return; var m = new THREE.Mesh(groundGeo(l, 0, GR[i].scale), mats[i]); m.receiveShadow = true; scene.add(m); });
    plan.overlays.forEach(function (o) { var rects = o.gates ? o.rects.concat(WR.GATES.map(gateBox)) : o.rects; if (!rects.length) return; var m = new THREE.Mesh(groundGeo(rects, o.y != null ? o.y : 0.012, GR[o.ground].scale), mats[o.ground]); m.receiveShadow = true; scene.add(m); });
    out.groundMats = mats;
    // walls with piers and caps; hedges
    var piers = [], B = new Builder(), glowB = new Builder(), k, WS = plan.wallStyle, capC = WS.cap;
    WALLS.forEach(function (w) {
      var alongX = (w[1] - w[0]) > (w[3] - w[2]), a0 = alongX ? w[0] : w[2], a1 = alongX ? w[1] : w[3], n = Math.max(1, Math.round((a1 - a0) / 4.2)), h = w[4];
      if (capC) B.box((w[0] + w[1]) / 2, h + 0.06, (w[2] + w[3]) / 2, w[1] - w[0] + 0.14, 0.12, w[3] - w[2] + 0.14, capC);
      if (WS.piers) for (var q = 0; q <= n; q++) { var t = a0 + (a1 - a0) * q / n, px = alongX ? t : (w[0] + w[1]) / 2, pz = alongX ? (w[2] + w[3]) / 2 : t;
        piers.push([px - 0.34, px + 0.34, pz - 0.34, pz + 0.34, h + 0.22]); B.box(px, h + 0.29, pz, 0.84, 0.14, 0.84, capC); B.box(px, h + 0.41, pz, 0.5, 0.1, 0.5, capC); }
    });
    if (WALLS.length) { var brick = new THREE.MeshLambertMaterial({ map: tex(texCanvas(WS.tex)) });
      var wall = new THREE.Mesh(texBoxes(WALLS.concat(piers), 0, 0, WS.scale), brick); wall.castShadow = wall.receiveShadow = true; scene.add(wall); out.walls = wall; }
    if (HEDGES.length) { var HS = plan.hedgeStyle, hedge = new THREE.Mesh(texBoxes(HEDGES, HS.h, 0, HS.scale), new THREE.MeshLambertMaterial({ map: tex(texCanvas(HS.tex)) })); hedge.castShadow = hedge.receiveShadow = true; scene.add(hedge); out.hedges = hedge; }

    // props, all one mesh: trees, benches, then the plan's own scenery
    TREES.forEach(function (t, n) { tree(B, t[0], t[1], t[2], n + 1, !!t[3]); });
    BENCHES.forEach(function (b) { bench(B, b[0], b[1], b[2]); });
    var ctx = { plan: plan, scene: scene, B: B, glow: glowB, out: out, T: T, cellOf: WR.cellOf };
    for (k in WR.kit) ctx[k] = WR.kit[k];
    if (plan.draw) plan.draw(ctx);
    // chutes: a dark grate with a painted border. Nets: two posts, a frame and a mesh, with a heap that grows.
    WR.CHUTES.forEach(function (c, n) {
      var hh = c.half || WR.CHUTE_HALF, rec = { def: c, heap: null };
      if (c.kind === 'net') {
        if (c.draw !== false) {
          var nb = new Builder(), along = c.axis === 'z';
          [-1, 1].forEach(function (s) { nb.cyl(c.x + (along ? 0 : s * (hh + .06)), .55, c.z + (along ? s * (hh + .06) : 0), .05, .06, 1.1, '#6f4a2a', 6); });
          nb.box(c.x, 1.08, c.z, along ? .06 : hh * 2 + .2, .06, along ? hh * 2 + .2 : .06, '#5a3c22');
          B.raw(nb.p, nb.n, nb.c);
          var mesh = new THREE.Mesh(new THREE.PlaneGeometry(hh * 2, 1), new THREE.MeshLambertMaterial({ color: lin('#d8d0b8'), transparent: true, opacity: .35, side: THREE.DoubleSide, depthWrite: false }));
          mesh.position.set(c.x, .55, c.z); if (!along) mesh.rotation.y = 0; else mesh.rotation.y = Math.PI / 2; scene.add(mesh); rec.panel = mesh;
          var hb = new Builder(); hb.ball(0, 0, 0, .55, .4, .55, '#a8672b', 10); hb.ball(.2, .1, -.15, .3, .26, .3, '#c8822c', 8);
          var heap = hb.mesh(); heap.position.set(c.x, .1, c.z); heap.scale.set(hh * 1.2, .05, hh * 1.2); heap.visible = false; scene.add(heap); rec.heap = heap;
        }
      } else {
        B.box(c.x, .006, c.z, hh * 2, .012, hh * 2, '#17130f');
        for (var q = -3; q <= 3; q++) B.box(c.x + q * .21, .024, c.z, .05, .024, hh * 2, '#4c4a46');
        [[0, -1], [0, 1], [-1, 0], [1, 0]].forEach(function (s) { B.box(c.x + s[0] * (hh + .07), .016, c.z + s[1] * (hh + .07), s[0] ? .14 : hh * 2 + .28, .03, s[0] ? hh * 2 + .28 : .14, '#e0b53a'); });
      }
      out.collectors[n] = rec;
    });
    // bins: a slatted compost crate with a flag; the leaf heap inside is its own mesh so it can grow
    WR.BINS.forEach(function (b, n) {
      [[-.66, 0, .08, 1.4], [.66, 0, .08, 1.4], [0, -.66, 1.4, .08], [0, .66, 1.4, .08]].forEach(function (s) { for (var q = 0; q < 3; q++) B.box(b.x + s[0], .2 + q * .34, b.z + s[1], s[2], .26, s[3], q % 2 ? '#a9743f' : '#96653a'); });
      [[-.66, -.66], [.66, -.66], [-.66, .66], [.66, .66]].forEach(function (s) { B.box(b.x + s[0], .6, b.z + s[1], .13, 1.2, .13, '#6f4a2a'); B.box(b.x + s[0], 1.22, b.z + s[1], .17, .05, .17, '#5a3c22'); });
      B.cyl(b.x + .66, 1.95, b.z + .66, .03, .03, 1.5, '#6f4a2a', 5); B.box(b.x + .66 + .19, 2.5, b.z + .66 - .19, .54, .32, .03, '#e2572f', Math.PI / 4);
      var hb = new Builder(); hb.ball(0, 0, 0, .6, .5, .6, '#a8672b', 10); hb.ball(.2, .1, -.15, .35, .3, .35, '#c8822c', 8); hb.ball(-.22, .08, .18, .32, .28, .32, '#b8552a', 8);
      var heap = hb.mesh(); heap.position.set(b.x, .2, b.z); heap.scale.y = .3; scene.add(heap);
      out.bins.push({ def: b, heap: heap });
    });
    var props = B.mesh(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); props.castShadow = props.receiveShadow = true; scene.add(props);
    var glowM = glowB.mesh(new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })); scene.add(glowM);
    out.props = props; out.glow = glowM;
    // soft dark patches under the trees, for the setting without real shadows
    var bc = document.createElement('canvas'); bc.width = bc.height = 64; var bg2 = bc.getContext('2d'), bgr = bg2.createRadialGradient(32, 32, 4, 32, 32, 32); bgr.addColorStop(0, 'rgba(20,16,8,.5)'); bgr.addColorStop(1, 'rgba(20,16,8,0)'); bg2.fillStyle = bgr; bg2.fillRect(0, 0, 64, 64);
    var blobG = new THREE.PlaneGeometry(2, 2), blobM = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(bc), transparent: true, depthWrite: false });
    out.blobs = new THREE.Group(); TREES.forEach(function (t) { var m = new THREE.Mesh(blobG, blobM); m.rotation.x = -Math.PI / 2; m.position.set(t[0] + 1.1 * t[2], .021, t[1] - .9 * t[2]); m.scale.set(3.4 * t[2], 2.8 * t[2], 1); out.blobs.add(m); }); scene.add(out.blobs);
    // gates: two slatted leaves that swing open, and a sign over each
    WR.GATES.forEach(function (g) {
      var grp = new THREE.Group(), leaves = [];
      [-1, 1].forEach(function (side) {
        var gb = new Builder(); for (var q = 0; q < 5; q++) gb.box(side * -(0.16 + q * .29), 0.92 + q * 0.035, 0, .2, 1.7 + q * 0.07, .06, q % 2 ? '#3f6b52' : '#386049'); gb.box(side * -.72, .45, .05, 1.4, .1, .05, '#2c4a3a'); gb.box(side * -.72, 1.45, .05, 1.4, .1, .05, '#2c4a3a');
        var m = gb.mesh(); m.castShadow = true; var piv = new THREE.Group(); piv.position.x = side * 1.5; piv.add(m); grp.add(piv); leaves.push({ piv: piv, side: side });
      });
      var sign = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.2), new THREE.MeshBasicMaterial({ transparent: true })); sign.position.set(0, 2.75, .02); grp.add(sign);
      var back = new THREE.Mesh(sign.geometry, sign.material); back.position.set(0, 2.75, -.02); back.rotation.y = Math.PI; grp.add(back);   // readable from both sides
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
       again: slow, do it rarely), far (colour). Colours are screen colours. The shadow map is drawn again when the sun
       has moved more than about half a degree. Exposure is the renderer's: game.js handles `exposure`. */
    var shadowDir = sd.clone(), tmpC = new THREE.Color();
    out.setLook = function (o) {
      if (o.sun) { var S2 = o.sun; if (S2.pos) dir.position.fromArray(S2.pos); if (S2.at) dir.target.position.fromArray(S2.at); if (S2.color) dir.color.copy(lin(S2.color)); if (S2.intensity != null) dir.intensity = S2.intensity;
        if (S2.pos || S2.at) { out.sunDir.copy(dir.position).sub(dir.target.position).normalize(); dir.target.updateMatrixWorld(); if (out.sunDir.dot(shadowDir) < 0.99996) { shadowDir.copy(out.sunDir); dir.shadow.needsUpdate = true; } } }
      if (o.hemi) { if (o.hemi.sky) hemi.color.copy(lin(o.hemi.sky)); if (o.hemi.ground) hemi.groundColor.copy(lin(o.hemi.ground)); if (o.hemi.intensity != null) hemi.intensity = o.hemi.intensity; }
      if (o.ambient != null) amb.intensity = o.ambient;
      if (o.fog) { if (o.fog.color) scene.fog.color.copy(lin(o.fog.color)); if (o.fog.near != null) scene.fog.near = o.fog.near; if (o.fog.far != null) scene.fog.far = o.fog.far; }
      if (o.sky) { if (o.sky.tint) sky.material.color.copy(tmpC.set(o.sky.tint)); if (o.sky.stops || o.sky.paint) { var a2 = Math.atan2(out.sunDir.z, -out.sunDir.x) / (Math.PI * 2); if (a2 < 0) a2 += 1; var old = sky.material.map; sky.material.map = skyTexture(a2, merge(L.sky, o.sky)); sky.material.needsUpdate = true; if (old) old.dispose(); } }
      if (o.far && out.far) out.far.material.color.copy(lin(o.far));
    };
    if (plan.afterBuild) plan.afterBuild(ctx);
    out.ctx = ctx;
    return out;
  };
})();
