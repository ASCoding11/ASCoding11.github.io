/*
 * The full map (RP.Map): M, the button over the small map on a phone, or Map in the pause menu. The game waits while it
 * is open (main.js, openMap); M, Esc, P, B on a pad or Close shut it.
 * It is drawn on one canvas from the same shapes as the small map (mapkit.js, K.minimap), north up: ground, streets,
 * buildings, the rooms of any indoor zone (W.zones), place names, gates, you, the goal (RP.G.objPos), the mission's way
 * out (`out` in missions.js) and guards. Only guards you have laid eyes on are there (`watch`), each where you last saw
 * them: `g.known` = { x, z, t }. It is drawn when something changes, not every frame.
 * Drag or the arrow keys move it, the wheel, + and -, or two fingers zoom.
 */
(function () {
  'use strict';
  var M = RP.M, W = RP.W, $ = function (id) { return document.getElementById(id); }, SIGHT = 90;
  var Mp = RP.Map = { labels: [], guards: 0 }, view = { x: 0, z: 0, s: 1 }, rooms = null, cv = null, c = null, w = 0, h = 0, seenT = 0, moved = false;
  // names on the map: [x, z, name, from this many px a metre up]
  var PLACES = [[-3, -20, 'Piazza', 0.5], [36, -20, 'Cathedral', 0.9], [-50, 24, 'Waterfront', 1.2], [40, 44, 'Harbour', 0.3], [-168, 46, 'Villa Calcara', 0.3], [-150, -14, 'Lemon terraces', 1.2], [-9, -90, 'Main street', 0.9], [132, 40, 'Watchtower', 0.5],
    [335, 14, 'First tunnel', 0.2], [466, 44, 'Belvedere', 0.2], [640, -16, 'Lemon farm', 0.2], [880, 16, 'Viaduct', 0.2], [880, -50, 'Cove', 1], [1012, 60, 'Bus stop', 0.8], [1160, 14, 'Second tunnel', 0.2], [1385, -150, 'Top road', 0.6], [1458, -56, 'Piazzetta', 0.3], [1390, -28, 'Church square', 0.7], [1420, 6, 'Beach', 0.6], [-177, 22, 'Study', 4]];
  var GATES = [[-136, 13, 'Villa gate'], [-171, 7, 'Service gate'], [-178, 66, 'Cliff steps'], [0.5, 7.5, 'Porta della Marina']];

  // which guards have you seen? In front of the camera, near enough, nothing in between. Five times a second.
  Mp.watch = function (dt) {
    if ((seenT -= dt) > 0) return; seenT = 0.2;
    var cam = RP.R.camera, m = cam.matrixWorld.elements, p = cam.position, fx = -m[8], fy = -m[9], fz = -m[10], ty = Math.tan(cam.fov * Math.PI / 360), lim = Math.cos(Math.atan(ty * Math.hypot(1, cam.aspect)) * 0.92);
    RP.G.guards.forEach(function (g) {
      if (!g.alive || g.ghost || g.seat) return; var x = g.pos.x - p.x, y = g.pos.y + 1.5 - p.y, z = g.pos.z - p.z, d = Math.hypot(x, y, z);
      if (d > SIGHT || (x * fx + y * fy + z * fz) < d * lim || !W.los(p.x, p.y, p.z, g.pos.x, g.pos.y + 1.5, g.pos.z)) return;
      var k = g.known || (g.known = {}); k.x = g.pos.x; k.z = g.pos.z; k.t = RP.G.time;
    });
  };

  // the inside of each indoor zone: its floor, and the walls that stand on it
  function findRooms() {
    rooms = W.zones.filter(function (q) { return q.indoor; }).map(function (q) {
      var walls = new Path2D();
      W.boxes.forEach(function (b) {
        if (b.y0 > q.y0 + 1.6 || b.y1 < q.y0 + 3.4 || b.x < q.x0 - 1 || b.x > q.x1 + 1 || b.z < q.z0 - 1 || b.z > q.z1 + 1) return; var cs = Math.cos(b.yaw), sn = Math.sin(b.yaw);
        [[-b.hx, -b.hz], [b.hx, -b.hz], [b.hx, b.hz], [-b.hx, b.hz]].forEach(function (o, i) { walls[i ? 'lineTo' : 'moveTo'](b.x + o[0] * cs + o[1] * sn, b.z - o[0] * sn + o[1] * cs); }); walls.closePath();
      });
      return { q: q, walls: walls };
    });
    rooms.of = RP.map;
  }

  function limits() {
    var mm = RP.map.minimap, lo = Math.max(w / mm.w, 0.12); view.s = M.clamp(view.s, lo, 14);
    // never past the edge of the world (up and down it may be shorter than the screen: then it stays in the middle)
    var a = w / 2 / view.s, b = Math.min(mm.h, h / view.s) / 2; view.x = M.clamp(view.x, mm.x0 + a, Math.max(mm.x0 + a, mm.x0 + mm.w - a)); view.z = M.clamp(view.z, mm.z0 + b, mm.z0 + mm.h - b);
  }
  // you and the goal both in view, clear of the words above and below
  Mp.centre = function () {
    moved = false;
    var p = RP.G.player.pos, o = RP.G.objPos || p, top = $('mapTop').offsetHeight + 34, low = $('mapKey').offsetHeight + 34, free = Math.max(80, h - top - low);
    view.s = Math.min((w - 90) / Math.max(1, Math.abs(p.x - o.x)), free / Math.max(1, Math.abs(p.z - o.z)), Math.min(w, free) / 100); limits();
    view.x = (p.x + o.x) / 2; view.z = (p.z + o.z) / 2 + (low - top) / 2 / view.s; limits(); draw();
  };
  function zoom(f, x, y) {   // about a point on the screen: the pointer, or (buttons and keys) you, until you move the map
    if (x == null) { x = moved ? w / 2 : Mp.at.you[0]; y = moved ? h / 2 : Mp.at.you[1]; } var X = view.x + (x - w / 2) / view.s, Z = view.z + (y - h / 2) / view.s;
    view.s *= f; limits(); view.x = X - (x - w / 2) / view.s; view.z = Z - (y - h / 2) / view.s; limits(); draw();
  }
  Mp.zoom = zoom;
  Mp.open = function () { cv = $('mapView'); c = cv.getContext('2d'); if (!rooms || rooms.of !== RP.map) findRooms(); $('mapGoal').textContent = RP.again(RP.HUD.obj.text); $('mapOut').hidden = !way(); size(); Mp.centre(); };
  function size() { var k = Math.min(2, window.devicePixelRatio || 1); w = window.innerWidth; h = window.innerHeight; cv.width = Math.round(w * k); cv.height = Math.round(h * k); cv.k = k; }
  function shown() { return cv && !$('map').hidden; }
  function way() { var m = RP.G.mission; return m && m.def.out; }

  function draw() {
    var mm = RP.map.minimap, k = cv.k, s = view.s, p = RP.G.player, A = RP.Alert, taken = [], i;
    var X = function (x) { return w / 2 + (x - view.x) * s; }, Y = function (z) { return h / 2 + (z - view.z) * s; };
    c.setTransform(k, 0, 0, k, 0, 0); c.fillStyle = '#14304a'; c.fillRect(0, 0, w, h);
    c.setTransform(k * s, 0, 0, k * s, k * X(0), k * Y(0)); c.imageSmoothingEnabled = true; c.drawImage(mm.canvas, mm.x0, mm.z0, mm.w, mm.h);
    c.lineCap = c.lineJoin = 'round';
    var x0 = view.x - w / 2 / s, x1 = view.x + w / 2 / s, z0 = view.z - h / 2 / s, z1 = view.z + h / 2 / s;
    mm.roads.forEach(function (r) { if (r.x1 < x0 || r.x0 > x1 || r.z1 < z0 || r.z0 > z1) return; c.lineWidth = Math.max(r.w, 1.6 / s); c.strokeStyle = r.main ? '#a9afb9' : '#8d95a3'; c.stroke(r.path); });
    c.fillStyle = '#8d95a3'; mm.squares.forEach(function (q) { c.fillRect(q[0], q[1], q[2] - q[0], q[3] - q[1]); });
    for (var id in mm.cells) { var at = id.split(','), q = mm.cells[id]; if ((+at[0] + 2) * mm.cell < x0 || (+at[0] - 1) * mm.cell > x1 || (+at[1] + 2) * mm.cell < z0 || (+at[1] - 1) * mm.cell > z1) continue; if (q.house) { c.fillStyle = '#4c566b'; c.fill(q.house); } if (q.mark) { c.fillStyle = '#b3965a'; c.fill(q.mark); } }
    rooms.forEach(function (r) { var q = r.q; c.fillStyle = '#9b917f'; c.fillRect(q.x0, q.z0, q.x1 - q.x0, q.z1 - q.z0); c.fillStyle = '#2b3244'; c.fill(r.walls); });
    c.setTransform(k, 0, 0, k, 0, 0);
    if (A.level > 0 && A.searchCentre) { c.beginPath(); c.arc(X(A.searchCentre.x), Y(A.searchCentre.z), A.searchR * s, 0, 6.2832); c.fillStyle = 'rgba(224,74,60,.17)'; c.fill(); c.strokeStyle = 'rgba(240,110,96,.75)'; c.lineWidth = 1.5; c.stroke(); }
    // names keep clear of the marks, the words round the edge and each other: most important first
    ['mapTop', 'mapKey', 'mapZoom'].forEach(function (id) { var r = $(id).getBoundingClientRect(); taken.push([r.left, r.top, r.right, r.bottom]); });
    var spot = function (x, y, r) { taken.push([x - r, y - r, x + r, y + r]); }, o = RP.G.objPos, e = way(), px = X(p.pos.x), py = Y(p.pos.z);
    spot(px, py, 11); if (o) spot(X(o.x), Y(o.z), 11); if (e) spot(X(e.x), Y(e.z), 11);
    var seen = RP.G.guards.filter(function (g) { return g.alive && !g.ghost && g.known; }); Mp.labels = []; seen.forEach(function (g) { spot(X(g.known.x), Y(g.known.z), 7); });
    if (e) name(X(e.x), Y(e.z), 'Way out', '#a8e6b6'); if (s > 1.3) GATES.forEach(function (g) { var x = X(g[0]), y = Y(g[1]); gate(x, y, '#e9dcb6'); name(x, y, g[2], '#e9dcb6'); }); PLACES.forEach(function (q) { if (s >= q[3]) name(X(q[0]), Y(q[1]), q[2], '#ffffff', true); });
    seen.forEach(function (g) { var now = RP.G.time - g.known.t < 0.5, x = X(g.known.x), y = Y(g.known.z); c.beginPath(); c.arc(x, y, 5.5, 0, 6.2832); c.lineWidth = 4; c.strokeStyle = 'rgba(8,12,22,.85)'; c.stroke(); if (now) { c.fillStyle = '#ea5546'; c.fill(); } else { c.fillStyle = 'rgba(8,12,22,.6)'; c.fill(); c.lineWidth = 2.2; c.strokeStyle = '#ff8577'; c.stroke(); } }); Mp.guards = seen.length;
    if (e && !(o && Math.hypot(e.x - o.x, e.z - o.z) < 3)) gate(X(e.x), Y(e.z), '#8fd6a0');
    if (o) { c.save(); c.translate(X(o.x), Y(o.z)); c.rotate(Math.PI / 4); c.fillStyle = '#f2c14e'; c.strokeStyle = '#10131c'; c.lineWidth = 2.5; c.beginPath(); c.rect(-6.5, -6.5, 13, 13); c.stroke(); c.fill(); c.restore(); }
    c.save(); c.translate(px, py); c.rotate(Math.PI - p.yaw); c.beginPath(); c.moveTo(0, -12); c.lineTo(9, 10); c.lineTo(0, 5); c.lineTo(-9, 10); c.closePath(); c.lineWidth = 3.5; c.strokeStyle = 'rgba(8,12,22,.9)'; c.stroke(); c.fillStyle = '#fff'; c.fill(); c.restore();
    Mp.at = { you: [px, py], goal: o ? [X(o.x), Y(o.z)] : null, out: e ? [X(e.x), Y(e.z)] : null, s: s };

    function name(x, y, text, col, on) {   // on: written over the spot itself, not beside a mark
      text = RP.t(text); c.font = '600 14px Barlow, system-ui, sans-serif'; c.textBaseline = 'middle'; c.textAlign = 'left'; var n = c.measureText(text).width, T = on ? [[-n / 2, 0], [-n / 2, -18], [-n / 2, 18]] : [[13, 0], [-13 - n, 0], [-n / 2, -21], [-n / 2, 21]], j, r;
      for (j = 0; j < T.length; j++) {
        r = [x + T[j][0] - 3, y + T[j][1] - 9, x + T[j][0] + n + 3, y + T[j][1] + 9]; if (r[0] < 4 || r[1] < 4 || r[2] > w - 4 || r[3] > h - 4 || taken.some(function (t) { return t[0] < r[2] && t[2] > r[0] && t[1] < r[3] && t[3] > r[1]; })) continue;
        taken.push(r); Mp.labels.push(text); c.lineWidth = 3.5; c.strokeStyle = 'rgba(8,12,22,.85)'; c.strokeText(text, r[0] + 3, y + T[j][1]); c.fillStyle = col; c.fillText(text, r[0] + 3, y + T[j][1]); return;
      }
    }
    function gate(x, y, col) { c.beginPath(); c.moveTo(x - 5, y + 6); c.lineTo(x - 5, y - 1); c.arc(x, y - 1, 5, Math.PI, 0); c.lineTo(x + 5, y + 6); c.lineWidth = 5; c.strokeStyle = 'rgba(8,12,22,.85)'; c.stroke(); c.lineWidth = 2.4; c.strokeStyle = col; c.stroke(); }
  }

  // ---- moving it about
  var fingers = {};
  Mp.init = function () {
    var v = $('mapView'); $('mapIn').onclick = function () { zoom(1.5); }; $('mapLess').onclick = function () { zoom(1 / 1.5); }; $('mapYou').onclick = Mp.centre;
    v.addEventListener('pointerdown', function (e) { fingers[e.pointerId] = [e.clientX, e.clientY]; try { v.setPointerCapture(e.pointerId); } catch (x) {} });
    v.addEventListener('pointermove', function (e) {
      var f = fingers[e.pointerId], ids = Object.keys(fingers), o, d0, d1; if (!f) return;
      if (ids.length > 1) { o = fingers[ids[0] == e.pointerId ? ids[1] : ids[0]]; d0 = Math.hypot(f[0] - o[0], f[1] - o[1]); d1 = Math.hypot(e.clientX - o[0], e.clientY - o[1]); if (d0 > 10 && d1 > 10) zoom(d1 / d0, o[0], o[1]); }
      else { moved = true; view.x -= (e.clientX - f[0]) / view.s; view.z -= (e.clientY - f[1]) / view.s; limits(); draw(); }
      f[0] = e.clientX; f[1] = e.clientY;
    });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (n) { v.addEventListener(n, function (e) { delete fingers[e.pointerId]; }); });
    v.addEventListener('wheel', function (e) { e.preventDefault(); zoom(Math.exp(-M.clamp(e.deltaY, -120, 120) * 0.0025), e.clientX, e.clientY); }, { passive: false });
    // (before main.js's own listener, which would move between the buttons)
    window.addEventListener('keydown', function (e) {
      if (!shown()) return; var d = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1] }[e.code];
      if (d) { moved = true; view.x += d[0] * 70 / view.s; view.z += d[1] * 70 / view.s; limits(); draw(); e.preventDefault(); } else if (e.key === '+' || e.key === '=') zoom(1.5); else if (e.key === '-') zoom(1 / 1.5);
    });
    window.addEventListener('resize', function () { fingers = {}; if (shown()) { size(); Mp.centre(); } });
    document.addEventListener('backroom:lang', function () { if (shown()) Mp.open(); });
  };
  Mp.init();
})();
