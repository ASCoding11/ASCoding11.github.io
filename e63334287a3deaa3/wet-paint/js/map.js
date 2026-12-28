/*
 * Wet Paint: the museum's plan (WP.MAP). No drawing here: the rooms, the doorways between them, and the grid that
 * walls, collisions and the little map are all worked out from. js/world.js turns it into things to look at.
 *
 * UNITS AND AXES: metres. +X is east, +Z is south, so the plan reads like a map with north at the top. Everything sits
 * on a grid of CELL (25 cm) squares.
 *
 * ROOMS are rectangles of floor, r: [west, north, east, south]; h is the height of the ceiling. `no` is a public room's
 * number on the map. Two rooms that share a wall are drawn exactly one cell apart, and that one-cell gap is the wall.
 * `out` marks ground outside the building (no walls round it); `staff` marks the rooms behind the scenes. DOORS name
 * two neighbouring rooms and how far along their shared wall the opening runs (east-west walls: from x to x;
 * north-south walls: from z to z); `top` is the height of its sides and `rise` how much higher its arch goes (0: flat).
 * Together the indoor rooms fill one rectangle, BUILDING, so the outside of the museum is four straight walls.
 *
 *   MAP.at(x, z)            the room there (or null), doorways counting as the room they were listed under first
 *   MAP.blocked(x, z)       true for walls, for anything outside, and for cells a prop stands on
 *   MAP.move(p, dx, dz, r)  slide a circle of radius r from p = {x, z} by (dx, dz), stopping at whatever is blocked
 *   MAP.block(x0, z0, x1, z1) / MAP.blockDisc(x, z, r)    mark the floor under a prop as blocked
 *   MAP.seats, looks, stands     where people sit, what they stop to look at and where they wait (js/props.js notes them down, js/crowd.js uses them)
 *   MAP.high                how high the furniture on each cell stands (js/world.js fills it in), for the camera
 *   MAP.check()             a report on the plan: rooms no one can reach, narrow doors, dead ends
 */
(function () {
  'use strict';
  var WP = window.WP = window.WP || {};
  var CELL = 0.25, BUILDING = [0, 0, 45.25, 33.25], ROOF = 5.4;

  // ---- the museum's colours, named once. Oxblood (WP danger colour) is kept for the guards and never used here.
  var PAL = {
    paper: '#f3ece0', ink: '#231d24', inkSoft: '#4a4048', brass: '#b8892f', brassLight: '#d9b566',
    // walls
    plaster: '#efcdaa', stone: '#cbc3d6', teal: '#4f7f78', rose: '#c79a93', sky: '#a9bfcc', ochre: '#d7b46a', white: '#e4e0d9',
    night: '#465171', sage: '#b7c3a3', butter: '#ecd9a0', forest: '#5f7a62', grey: '#cfcabd', outside: '#c9bda6',
    // floors
    woodA: '#c59a66', woodB: '#b3854f', woodC: '#d2ab7a', marbleA: '#e6dfd0', marbleB: '#b9c6c9', slabA: '#e1d9c8', slabB: '#d3cab6',
    concrete: '#b3b0b2', tileA: '#ebe4d2', tileB: '#9bb5a6', carpetA: '#3f4b6b', carpetB: '#4a5879', carpetC: '#6e5a7a',
    lino: '#c9c5b4', walnutA: '#8a5c40', walnutB: '#754a33', walnutC: '#9a6b4b', mossA: '#7d9463', mossB: '#8ba271', slateA: '#8f9ba3', slateB: '#7f8c95', terrazzo: '#e8dcc6',
    tarmac: '#8d8a86', paving: '#d8cfbd', grass: '#a9bb8a'
  };

  var ROOMS = [
    { id: 'yard',     name: 'Loading Yard',       r: [0.25, -5, 12, 0],          floor: 'tarmac',  wall: 'outside', out: true },
    { id: 'dock',     name: 'Loading Dock',       r: [0.25, 0.25, 9, 4.25], h: 3.4,      floor: 'concrete', wall: 'grey',   staff: true },
    { id: 'stores',   name: 'The Stores',         r: [9.25, 0.25, 18, 4.25], h: 2.9,     floor: 'concrete', wall: 'grey',   staff: true },
    { id: 'security', name: 'Security Office',    r: [18.25, 0.25, 25, 4.25], h: 2.7,    floor: 'lino',    wall: 'grey',    staff: true },
    { id: 'studio',   name: 'Conservation Studio', r: [25.25, 0.25, 36, 4.25], h: 3.2,   floor: 'lino',    wall: 'white',   staff: true },
    { id: 'staff',    name: 'Staff Room',         r: [36.25, 0.25, 45, 4.25], h: 2.7,    floor: 'lino',    wall: 'sage',    staff: true },
    { id: 'corridor', name: 'Staff Corridor',     r: [0.25, 4.5, 45, 6.75], h: 2.6,      floor: 'lino',    wall: 'grey',    staff: true },
    { id: 'antiq', no: 10,    name: 'Antiquities',        r: [0.25, 7, 11, 16], h: 3.6,          floor: 'slab',    wall: 'ochre' },
    { id: 'court', no: 9,    name: 'Sculpture Court',    r: [11.25, 7, 27, 16], h: 4.8,         floor: 'marble',  wall: 'stone' },
    { id: 'modern', no: 11,   name: 'Modern Wing',        r: [27.25, 7, 37.5, 16], h: 3.8,       floor: 'concrete', wall: 'white' },
    { id: 'jewel', no: 12,    name: 'Jewel Room',         r: [37.75, 7, 45, 16], h: 3.3,         floor: 'carpet',  wall: 'night' },
    { id: 'portrait', no: 7, name: 'Portrait Gallery',   r: [0.25, 16.25, 12, 24.75], h: 3.6,   floor: 'walnut',   wall: 'rose' },
    { id: 'grand', no: 6,    name: 'Grand Gallery',      r: [12.25, 16.25, 32.75, 24.75], h: 4.2, floor: 'herringbone', wall: 'teal' },
    { id: 'land', no: 8,     name: 'Landscape Room',     r: [33, 16.25, 45, 24.75], h: 3.6,     floor: 'moss',   wall: 'sky' },
    { id: 'cafe', no: 3,     name: 'Café',               r: [0.25, 25, 11, 33], h: 3.3,         floor: 'tile',    wall: 'sage' },
    { id: 'cloak', no: 2,    name: 'Cloakroom',          r: [11.25, 25, 15, 33], h: 3.0,        floor: 'slate',   wall: 'plaster' },
    { id: 'hall', no: 1,     name: 'Entrance Hall',      r: [15.25, 25, 30, 33], h: 3.9,        floor: 'marble',  wall: 'plaster' },
    { id: 'shop', no: 4,     name: 'Gift Shop',          r: [30.25, 25, 40, 33], h: 3.3,        floor: 'terrazzo',   wall: 'butter' },
    { id: 'reading', no: 5,  name: 'Reading Room',       r: [40.25, 25, 45, 33], h: 3.5,        floor: 'carpet2', wall: 'forest' },
    { id: 'steps',    name: 'Forecourt',          r: [13, 33.25, 32.25, 37.5],   floor: 'paving',  wall: 'outside', out: true }
  ];
  // a: the room the doorway counts as part of; at: how far along the shared wall it runs
  var DOORS = [
    { a: 'hall', b: 'steps', at: [21, 24], name: 'main' },
    { a: 'grand', b: 'hall', at: [20.5, 24.5] },
    { a: 'court', b: 'grand', at: [20.5, 24.5] },
    { a: 'portrait', b: 'grand', at: [19, 22] },
    { a: 'grand', b: 'land', at: [19, 22] },
    { a: 'antiq', b: 'portrait', at: [4, 6.5] },
    { a: 'portrait', b: 'cafe', at: [4, 6.5] },
    { a: 'antiq', b: 'court', at: [10, 12.5] },
    { a: 'court', b: 'modern', at: [10, 12.5] },
    { a: 'modern', b: 'jewel', at: [10.5, 12.5] },
    { a: 'modern', b: 'land', at: [34.5, 36.5] },
    { a: 'jewel', b: 'land', at: [41, 43] },
    { a: 'land', b: 'shop', at: [35, 37.5] },
    { a: 'land', b: 'reading', at: [41.5, 43.5] },
    { a: 'hall', b: 'shop', at: [27.5, 30] },
    { a: 'shop', b: 'reading', at: [28, 30] },
    { a: 'cafe', b: 'cloak', at: [27.5, 29.5] },
    { a: 'cloak', b: 'hall', at: [27.5, 29.5] },
    { a: 'corridor', b: 'antiq', at: [7, 8.5], staff: true },
    { a: 'corridor', b: 'court', at: [13, 14.5], staff: true },
    { a: 'corridor', b: 'modern', at: [31, 32.5], staff: true },
    { a: 'dock', b: 'corridor', at: [5, 7], staff: true },
    { a: 'stores', b: 'corridor', at: [12, 13.5], staff: true },
    { a: 'security', b: 'corridor', at: [20.5, 22], staff: true },
    { a: 'studio', b: 'corridor', at: [28, 30], staff: true },
    { a: 'staff', b: 'corridor', at: [39, 40.5], staff: true },
    { a: 'dock', b: 'stores', at: [1.5, 3.5], staff: true },
    { a: 'stores', b: 'security', at: [1.5, 3], staff: true },
    { a: 'studio', b: 'staff', at: [1.5, 3], staff: true },
    { a: 'yard', b: 'dock', at: [2.5, 6.5], staff: true, name: 'shutter' }
  ];

  DOORS.forEach(function (d) {
    var w = d.at[1] - d.at[0];
    if (d.staff) { d.top = d.name === 'shutter' ? 2.7 : 2.0; d.rise = 0; }
    else if (w >= 3) { d.top = 2.15; d.rise = 0.7; }
    else { d.top = 2.05; d.rise = 0.42; }
  });

  // free-standing screens inside a room, h high, with pictures on both sides
  var SCREENS = [
    { room: 'grand', r: [14.5, 22.25, 18.5, 22.5], wall: 'white', h: 2.5 },
    { room: 'grand', r: [26.5, 22.25, 30.5, 22.5], wall: 'white', h: 2.5 },
    { room: 'modern', r: [29.5, 13.25, 33, 13.5], wall: 'grey', h: 2.5 }
  ];

  var byId = {}; ROOMS.forEach(function (r, i) { r.i = i; r.doors = []; byId[r.id] = r; r.cx = (r.r[0] + r.r[2]) / 2; r.cz = (r.r[1] + r.r[3]) / 2; });

  // ---- the grid. kind: 0 nothing, 1 wall, 2 + n = floor of room n. door: 0, or 1 + the doorway's number.
  var x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  ROOMS.forEach(function (r) { x0 = Math.min(x0, r.r[0]); z0 = Math.min(z0, r.r[1]); x1 = Math.max(x1, r.r[2]); z1 = Math.max(z1, r.r[3]); });
  x0 -= 4 * CELL; z0 -= 4 * CELL; x1 += 4 * CELL; z1 += 4 * CELL;
  var W = Math.round((x1 - x0) / CELL), D = Math.round((z1 - z0) / CELL);
  var kind = new Uint8Array(W * D), door = new Uint8Array(W * D), prop = new Uint8Array(W * D), high = new Float32Array(W * D), problems = [];
  function ci(x) { return Math.floor((x - x0) / CELL + 1e-6); }
  function cj(z) { return Math.floor((z - z0) / CELL + 1e-6); }
  function fill(r, v, arr) {
    for (var j = cj(r[1]); j < cj(r[3]); j++) for (var i = ci(r[0]); i < ci(r[2]); i++) (arr || kind)[j * W + i] = v;
  }
  ROOMS.forEach(function (r) { fill(r.r, 2 + r.i); });
  DOORS.forEach(function (d, n) {
    var a = byId[d.a], b = byId[d.b], A = a.r, B = b.r, r = null, near = function (p, q) { return Math.abs(p - q) < 1e-6; };
    if (near(A[3] + CELL, B[1])) r = [d.at[0], A[3], d.at[1], B[1]];                   // b is south of a
    else if (near(B[3] + CELL, A[1])) r = [d.at[0], B[3], d.at[1], A[1]];
    else if (near(A[2] + CELL, B[0])) r = [A[2], d.at[0], B[0], d.at[1]];              // b is east of a
    else if (near(B[2] + CELL, A[0])) r = [B[2], d.at[0], A[0], d.at[1]];
    if (!r) { problems.push('door ' + d.a + '-' + d.b + ': the two rooms do not share a wall'); return; }
    d.ew = r[3] - r[1] < r[2] - r[0] + 1e-6 && near(r[3] - r[1], CELL);                 // true: the opening is in an east-west wall
    var lo = d.ew ? Math.max(A[0], B[0]) : Math.max(A[1], B[1]), hi = d.ew ? Math.min(A[2], B[2]) : Math.min(A[3], B[3]);
    if (d.at[0] < lo + CELL - 1e-6 || d.at[1] > hi - CELL + 1e-6) problems.push('door ' + d.a + '-' + d.b + ': runs past the end of the shared wall');
    d.r = r; d.n = n; d.w = d.at[1] - d.at[0]; d.x = (r[0] + r[2]) / 2; d.z = (r[1] + r[3]) / 2;
    fill(r, 2 + a.i); fill(r, n + 1, door);
    a.doors.push(d); b.doors.push(d);
  });
  // walls: every empty cell that touches the floor of an indoor room
  (function () {
    var i, j, a, b, k, r;
    for (j = 0; j < D; j++) for (i = 0; i < W; i++) {
      k = kind[j * W + i]; if (k < 2 || ROOMS[k - 2].out) continue;
      for (b = -1; b <= 1; b++) for (a = -1; a <= 1; a++) {
        r = (j + b) * W + i + a;
        if (kind[r] === 0) kind[r] = 1;
      }
    }
  })();

  var screen = new Uint8Array(W * D);
  SCREENS.forEach(function (sc, n) { fill(sc.r, 1); fill(sc.r, n + 1, screen); });

  function cellAt(x, z) { var i = ci(x), j = cj(z); return i < 0 || j < 0 || i >= W || j >= D ? -1 : j * W + i; }
  function at(x, z) { var c = cellAt(x, z), k = c < 0 ? 0 : kind[c]; return k >= 2 ? ROOMS[k - 2] : null; }
  function blockedCell(i, j) { if (i < 0 || j < 0 || i >= W || j >= D) return true; var c = j * W + i; return kind[c] < 2 || prop[c] === 1; }
  function blocked(x, z) { return blockedCell(ci(x), cj(z)); }
  function block(ax, az, bx, bz) { for (var j = cj(az + 1e-4); j <= cj(bz - 1e-4); j++) for (var i = ci(ax + 1e-4); i <= ci(bx - 1e-4); i++) if (i >= 0 && j >= 0 && i < W && j < D) prop[j * W + i] = 1; }
  function blockDisc(x, z, r) {
    for (var j = cj(z - r); j <= cj(z + r); j++) for (var i = ci(x - r); i <= ci(x + r); i++) {
      var px = x0 + (i + 0.5) * CELL - x, pz = z0 + (j + 0.5) * CELL - z;
      if (px * px + pz * pz <= r * r && i >= 0 && j >= 0 && i < W && j < D) prop[j * W + i] = 1;
    }
  }
  // open(): is the straight way from one point to another free of walls and furniture, its end included?
  function open(ax, az, bx, bz) { for (var n = Math.ceil(Math.max(Math.abs(bx - ax), Math.abs(bz - az)) / (CELL * 0.2)) || 1, k = 1; k <= n; k++) if (blocked(ax + (bx - ax) * k / n, az + (bz - az) * k / n)) return false; return true; }
  // tight(): how deep the circle is in the nearest wall or furniture (0: it has room)
  function tight(x, z, r) {
    var d2 = r * r, i, j, i1 = ci(x + r), j1 = cj(z + r), ax, az, ex, ez;
    for (j = cj(z - r); j <= j1; j++) for (i = ci(x - r); i <= i1; i++) if (blockedCell(i, j)) { ax = x0 + i * CELL; az = z0 + j * CELL; ex = x - Math.max(ax, Math.min(x, ax + CELL)); ez = z - Math.max(az, Math.min(z, az + CELL)); d2 = Math.min(d2, ex * ex + ez * ez); }
    return r - Math.sqrt(d2);
  }
  // move(): step, then push the circle out of every blocked cell it overlaps (twice, so corners settle)
  function move(p, dx, dz, r) {
    var steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dz)) / (CELL * 0.8))), s, n, i, wx, wz, was;
    function fits(x, z) { return tight(x, z, r) <= Math.max(0.03, was + 1e-6) && open(wx, wz, x, z); }
    for (s = 0; s < steps; s++) {
      wx = p.x; wz = p.z; p.x += dx / steps; p.z += dz / steps; if (p.x < x0 + r) p.x = x0 + r; if (p.x > x1 - r) p.x = x1 - r; if (p.z < z0 + r) p.z = z0 + r; if (p.z > z1 - r) p.z = z1 - r;
      // (the cells to test are fixed before any push: a loop that followed the body could be led away without end)
      for (n = 0; n < 2; n++) for (var i0 = ci(p.x - r), i1 = ci(p.x + r), j1 = cj(p.z + r), j0 = cj(p.z - r), j = j0; j <= j1; j++) for (i = i0; i <= i1; i++) {
        if (!blockedCell(i, j)) continue;
        var ax = x0 + i * CELL, az = z0 + j * CELL, qx = Math.max(ax, Math.min(p.x, ax + CELL)), qz = Math.max(az, Math.min(p.z, az + CELL));
        var ex = p.x - qx, ez = p.z - qz, d2 = ex * ex + ez * ez;
        if (d2 >= r * r) continue;
        if (d2 > 1e-9) { var d = Math.sqrt(d2); p.x += ex / d * (r - d); p.z += ez / d * (r - d); }
        else {                                // the middle is inside the cell: leave by the nearest side
          var l = p.x - ax, rr = ax + CELL - p.x, u = p.z - az, dn = az + CELL - p.z, m = Math.min(l, rr, u, dn);
          if (m === l) p.x = ax - r; else if (m === rr) p.x = ax + CELL + r; else if (m === u) p.z = az - r; else p.z = az + CELL + r;
        }
      }
      // Squeezed into a corner or a slot, the pushes can lead through a wall, or hold the body where it can never leave. So a step counts only if the way is
      // clear and it ends with room for the body; if not, slide along one wall, or stay.
      if (blocked(wx, wz)) continue;
      was = tight(wx, wz, r); if (was > 0.05 ? open(wx, wz, p.x, p.z) : fits(p.x, p.z)) continue;      // (put down somewhere too tight: pushed out, as long as it isn't through a wall)
      p.x = wx + dx / steps; p.z = wz; if (Math.abs(dx) > 1e-6 && fits(p.x, p.z)) continue;
      p.x = wx; p.z = wz + dz / steps; if (Math.abs(dz) > 1e-6 && fits(p.x, p.z)) continue;
      p.x = wx; p.z = wz;
    }
    return p;
  }

  // check(): can a body of radius `r` walk from the entrance hall to every room, and does every room have a second way out?
  function check(r) {
    r = r || 0.42;
    var out = problems.slice(), pad = Math.ceil(r / CELL - 0.5), open = new Uint8Array(W * D), i, j, a, b, ok, seen = new Uint8Array(W * D), q = [], c, reach = {};
    for (j = 0; j < D; j++) for (i = 0; i < W; i++) {          // a cell is open if the body's middle can stand there
      ok = !blockedCell(i, j);
      for (b = -pad; ok && b <= pad; b++) for (a = -pad; ok && a <= pad; a++) if (a * a + b * b <= pad * pad + 1 && blockedCell(i + a, j + b)) ok = false;
      open[j * W + i] = ok ? 1 : 0;
    }
    var h = byId.hall; c = cellAt(h.cx, h.cz + 2.5); q.push(c); seen[c] = 1;
    while (q.length) {
      c = q.pop(); reach[kind[c] - 2] = (reach[kind[c] - 2] || 0) + 1;
      [c - 1, c + 1, c - W, c + W].forEach(function (n) { if (n >= 0 && n < W * D && open[n] && !seen[n]) { seen[n] = 1; q.push(n); } });
    }
    ROOMS.forEach(function (rm) {
      if (!reach[rm.i]) out.push(rm.id + ': cannot be reached from the entrance hall');
      if (rm.doors.length < 2 && !rm.out) out.push(rm.id + ': a dead end (one doorway)');
    });
    DOORS.forEach(function (d) {
      if (!d.r) return;
      if (d.w < (d.staff ? 1.5 : 2) - 1e-6) out.push('door ' + d.a + '-' + d.b + ': only ' + d.w + ' m wide');
      if (!seen[cellAt(d.x, d.z)]) out.push('door ' + d.a + '-' + d.b + ': something stands in it');
    });
    return { problems: out, reach: reach, open: open, seen: seen };
  }

  WP.MAP = { seats: [], looks: [], stands: [], CELL: CELL, BUILDING: BUILDING, ROOF: ROOF, PAL: PAL, ROOMS: ROOMS, DOORS: DOORS, SCREENS: SCREENS, screen: screen, room: byId, x0: x0, z0: z0, x1: x1, z1: z1, W: W, D: D, kind: kind, door: door, prop: prop, high: high,
    ci: ci, cj: cj, at: at, blocked: blocked, blockedCell: blockedCell, block: block, blockDisc: blockDisc, tight: tight, move: move, check: check };
})();
