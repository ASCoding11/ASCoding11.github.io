/*
 * The plan of the city and the big map.
 *
 * RP.Plan draws the city from above, for the small map (js/hud.js), the big one and the phone. Far: assets/city/map.png, 4 m a pixel (what each
 * number means: tools/city/overview.js), painted in our own colours. Near: the tiles that are in, a metre a pixel, so every building has its true
 * outline. Streets are shapes, so their edges are sharp at any size.
 *   Plan.draw(c, x0, z0, x1, z1, s)   on a canvas whose unit is a metre: the part from x0, z0 to x1, z1; s: pixels of the canvas to a metre
 *   Plan.stamp                        goes up when there is more to see (a tile was painted)
 *
 * RP.Map is the full map: M, a tap on the small map, or Map in the pause menu; the game waits. North is up. Drag, the wheel or two fingers;
 * W A S D or the arrow keys; + and -; on a pad the left stick moves it and the triggers zoom. A click on an empty place puts your own mark there
 * and the way to it is shown (RP.Marks 'pin'); a click on a mark picks it. It is drawn when something changed, not every frame.
 *   RP.Map.open(id)   id: a mark to begin at · RP.Map.pin(x, z) or pin(null)
 * RP.Map.watch(dt), from the old map, remembers which guards you have laid eyes on (g.known).
 */
(function () {
  'use strict';
  var M = RP.M, W = RP.W, G = RP.G, K = RP.Marks, $ = function (id) { return document.getElementById(id); }, t = RP.t;
  RP.map = RP.map || { spawns: [], rooms: [], vehicles: [] };                       // (what the copied files still ask for; js/stand.js steps aside when it is here)

  // ------------------------------------------------------------------ the plan
  var P = RP.Plan = { stamp: 0, roads: [] }, X0 = -1792, Z0 = -5376, PW = 1664, PH = 3136, PX = 4, CELL = 512;
  //            river      paved      street     park       lake       houses     taller     towers     pier       sports ground
  var INK = P.INK = ['#0d1b26', '#252d35', '#39434d', '#25412f', '#143043', '#313b45', '#3a4550', '#46525e', '#38342e', '#2e4334'], ROAD = ['#4a5560', '#626e7a'];
  P.X0 = X0; P.Z0 = Z0; P.X1 = X0 + PW * PX; P.Z1 = Z0 + PH * PX;
  function hex(h) { h = parseInt(h, 16); return (0xff000000 | (h & 255) << 16 | h & 0xff00 | h >> 16) >>> 0; }
  P.load = function () {
    var cv = P.base = document.createElement('canvas'); cv.width = cv.height = 4;
    return new Promise(function (ok, no) {
      var i = new Image(); i.onerror = function () { no(new Error('assets/city/map.png')); }; i.src = 'assets/city/map.png';
      i.onload = function () {
        var k = RP.touch ? 0.5 : 1, x; cv.width = PW * k; cv.height = PH * k; x = cv.getContext('2d', { willReadFrequently: true }); x.imageSmoothingEnabled = false; x.drawImage(i, 0, 0, cv.width, cv.height);
        var KEY = ['14304a', '7f8490', 'aab0ba', '3f6b45', '2b5f7d', '4c566b', '5a6580', '6f7ca0', '8a7864', '7a6a52'], to = new Map(), D = x.getImageData(0, 0, cv.width, cv.height), U = new Uint32Array(D.data.buffer), j, v;
        KEY.forEach(function (h, n) { to.set(hex(h), hex(INK[n === 2 ? 1 : n].slice(1))); }); for (j = 0; j < U.length; j++) { v = to.get(U[j]); if (v) U[j] = v; } x.putImageData(D, 0, 0); var g = P.base = document.createElement('canvas'); g.width = cv.width; g.height = cv.height; g.getContext('2d').drawImage(cv, 0, 0); cv.width = 1; ok();   // (streets are drawn as shapes)
      };
    });
  };
  P.init = function () {
    var by = {}; RP.Roads.E.forEach(function (e) {
      if (e.kind === 'ramp' && e.w < 5 || !e.P.length) return; var w = Math.max(6, Math.round(e.w / 4) * 4), big = e.w > 15 || e.kind === 'deck' || e.kind === 'highway', Q = e.P, key = Math.floor(Q[0] / CELL) + ',' + Math.floor(Q[1] / CELL) + ',' + w + (big ? 'm' : ''), r = by[key];
      if (!r) r = by[key] = { path: new Path2D(), w: w, big: big, x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9 };
      for (var i = 0; i < Q.length; i += 2) { r.path[i ? 'lineTo' : 'moveTo'](Q[i], Q[i + 1]); r.x0 = Math.min(r.x0, Q[i]); r.x1 = Math.max(r.x1, Q[i]); r.z0 = Math.min(r.z0, Q[i + 1]); r.z1 = Math.max(r.z1, Q[i + 1]); }
    });
    P.roads = Object.keys(by).map(function (k) { return by[k]; }).sort(function (a, b) { return (a.big ? 1 : 0) - (b.big ? 1 : 0) || a.w - b.w; });
  };
  // ---- the tiles that are in, painted a metre a pixel: 0.6 ms each, one a frame
  var todo = [], done = {}, C32 = INK.map(function (h) { return hex(h.slice(1)); }), OF = [1, 1, 1, 1, 3, 1, 1, 1, 1, 8, 9, 3, 3, 9, 4, 4, 9, 8], edge = hex('1c242b'), lit = hex('5b6874');
  RP.City.on('tile', function (q) { if (done[q.k]) done[q.k].old = true; if (todo.indexOf(q) < 0) todo.push(q); });
  RP.City.on('drop', function (q) { var i = todo.indexOf(q); if (i >= 0) todo.splice(i, 1); delete done[q.k]; });
  var img = null;
  function paint(q) {
    var o = done[q.k], cv = o && o.cv || document.createElement('canvas'), N = 256, x, own = q.own, kinds = q.kinds, h = q.h, U, i, j, n, c; if (!cv.width || cv.width !== N) cv.width = cv.height = N; x = cv.getContext('2d'); img = img || x.createImageData(N, N); U = new Uint32Array(img.data.buffer);
    for (j = 0; j < N; j++) for (i = 0; i < N; i++) {
      var a = j * N + i, id = own[a];
      if (id) {
        n = h[a] / 64; c = C32[n > 90 ? 7 : n > 25 ? 6 : 5];
        if (i < N - 1 && own[a + 1] !== id || j < N - 1 && own[a + N] !== id) c = edge; else if (i && own[a - 1] !== id || j && own[a - N] !== id) c = lit;
      } else { n = kinds[j * 2 * 512 + i * 2]; c = n === 255 ? C32[0] : n === 254 ? C32[5] : C32[OF[n]]; }
      U[a] = c;
    }
    x.putImageData(img, 0, 0); done[q.k] = { cv: cv, x: q.x0, z: q.z0 }; P.stamp++;
  }
  P.step = function () { if (todo.length) { var f = G.focus, b = 0, bd = 1e9; if (f && todo.length > 1) for (var i = 0; i < todo.length; i++) { var d = Math.abs(todo[i].x0 + 128 - f.x) + Math.abs(todo[i].z0 + 128 - f.z); if (d < bd) { bd = d; b = i; } } paint(todo.splice(b, 1)[0]); } };
  P.draw = function (c, x0, z0, x1, z1, s) {
    c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; var k = P.base.width / PW, sx = M.clamp((x0 - X0) / PX, 0, PW), sz = M.clamp((z0 - Z0) / PX, 0, PH), ex = M.clamp((x1 - X0) / PX, 0, PW), ez = M.clamp((z1 - Z0) / PX, 0, PH);
    if (ex > sx && ez > sz) c.drawImage(P.base, sx * k, sz * k, (ex - sx) * k, (ez - sz) * k, X0 + sx * PX, Z0 + sz * PX, (ex - sx) * PX, (ez - sz) * PX);
    if (s > 0.35) for (var id in done) { var q = done[id]; if (q.x < x1 && q.x + 256 > x0 && q.z < z1 && q.z + 256 > z0) c.drawImage(q.cv, q.x - 0.25, q.z - 0.25, 256.5, 256.5); }
    c.lineCap = c.lineJoin = 'round'; for (var i = 0; i < P.roads.length; i++) { var r = P.roads[i]; if (r.x1 < x0 || r.x0 > x1 || r.z1 < z0 || r.z0 > z1 || !r.big && s < 0.07) continue; c.lineWidth = Math.max(r.w * 0.86, (r.big ? 1.5 : 0.7) / s); c.strokeStyle = ROAD[r.big ? 1 : 0]; c.stroke(r.path); }
  };
  // the way there, over it
  P.way = function (c, s, wide) {
    var w = RP.Gps.path; if (!w) return; c.lineCap = c.lineJoin = 'round'; c.lineWidth = (wide || 6) * 1.7 / s; c.strokeStyle = 'rgba(12,16,20,.75)'; c.stroke(w); c.lineWidth = (wide || 6) / s; c.strokeStyle = '#ff9a3c'; c.stroke(w);
  };

  // ------------------------------------------------------------------ names of streets: straight runs of one name, longest first
  var runs = null;
  function names() {
    runs = []; var used = new Set(), R = RP.Roads, a = { x: 0, y: 0, z: 0, yaw: 0 };
    R.E.forEach(function (e) {
      if (used.has(e.i) || !RP.Gps.clean(e.name) || e.kind === 'ramp') return; used.add(e.i); var ends = [], yaw = Math.atan2(e.P[e.P.length - 2] - e.P[0], e.P[e.P.length - 1] - e.P[1]);
      [1, -1].forEach(function (dir) {
        var n = dir > 0 ? e.b : e.a, go = true, x = R.N[n].x, z = R.N[n].z, guard = 0;
        while (go && guard++ < 8) { go = false; var L = R.N[n].e; for (var i = 0; i < L.length; i++) { var o = R.E[L[i]]; if (used.has(o.i) || o.name !== e.name || o.kind === 'ramp') continue; var m = o.a === n ? o.b : o.a, w = Math.atan2(R.N[m].x - x, R.N[m].z - z) + (dir < 0 ? Math.PI : 0); if (Math.abs(M.wrap(w - yaw)) > 0.12) continue; used.add(o.i); n = m; x = R.N[m].x; z = R.N[m].z; go = true; break; } }
        ends.push(x, z);
      });
      var L = Math.hypot(ends[0] - ends[2], ends[1] - ends[3]); if (L > 24) runs.push({ name: e.name, x: (ends[0] + ends[2]) / 2, z: (ends[1] + ends[3]) / 2, L: L, a: Math.atan2(ends[1] - ends[3], ends[0] - ends[2]), w: e.w });
    });
    runs.forEach(function (r) { while (r.a > Math.PI / 2 + 0.01) r.a -= Math.PI; while (r.a <= -Math.PI / 2 + 0.01) r.a += Math.PI; }); runs.sort(function (a, b) { return b.w - a.w || b.L - a.L; });
  }

  // ------------------------------------------------------------------ which guards have you seen? In front of the camera, near enough, nothing in between. Five times a second
  var Mp = RP.Map = { labels: [], guards: 0 }, view = { x: 0, z: 0, s: 1 }, cv = null, c = null, w = 0, h = 0, seenT = 0, moved = false, dirty = false, pick = null, sight = 90;
  Mp.watch = function (dt) {
    if ((seenT -= dt) > 0) return; seenT = 0.2; if (!G.guards.length) return;
    var cam = RP.R.camera, m = cam.matrixWorld.elements, p = cam.position, fx = -m[8], fy = -m[9], fz = -m[10], ty = Math.tan(cam.fov * Math.PI / 360), lim = Math.cos(Math.atan(ty * Math.hypot(1, cam.aspect)) * 0.92);
    G.guards.forEach(function (g) {
      if (!g.alive || g.ghost) return; var x = g.pos.x - p.x, y = g.pos.y + 1.5 - p.y, z = g.pos.z - p.z, d = Math.hypot(x, y, z);
      if (d > sight || (x * fx + y * fy + z * fz) < d * lim || !W.los(p.x, p.y, p.z, g.pos.x, g.pos.y + 1.5, g.pos.z)) return; var k = g.known || (g.known = {}); k.x = g.pos.x; k.z = g.pos.z; k.t = G.time;
    });
  };

  // ------------------------------------------------------------------ the full map
  // colours of the marks, by what they are for
  var LOOK = Mp.LOOK = { goal: ['#ff9a3c', '#1a1006'], pin: ['#ff9a3c', '#1a1006'], heist: ['#ffcf8f', '#1a1006'], job: ['#ffcf8f', '#1a1006'], side: ['#eef0ec', '#10151b'], crew: ['#8bd3c7', '#0e1a18'], police: ['#6fb6ff', '#0b1622'] };
  Mp.look = function (o) { var q = LOOK[o.icon] || ['#c9d0cf', '#10151b']; return { back: o.color || q[0], ink: q[1] }; };
  Mp.pin = function (x, z) {
    if (x == null) { K.del('pin'); if (K.route === 'pin') K.goal(null); } else { K.add({ id: 'pin', x: x, z: z, icon: 'pin', name: 'Your mark', keep: true, edge: true, r: 9 }); if (!RP.Run || !RP.Run.cur || K.route !== 'goal') K.goal('pin'); }
    RP.Gps.again(); RP.emit('pin', x != null);
  };
  function around(id) { if (!K.all[id]) return; K.goal(id); RP.Gps.again(); }
  function ui() { return w > 1000 && h > 620 && RP.uiScale || 1; }
  function limits() {
    view.s = M.clamp(view.s, Math.max(0.05, h / (P.Z1 - P.Z0) * 0.9), 5); var a = w / 2 / view.s * 0.6, b = h / 2 / view.s * 0.6; view.x = M.clamp(view.x, Math.min(P.X0 + a, 0), Math.max(P.X1 - a, 0)); view.z = M.clamp(view.z, Math.min(P.Z0 + b, 0), Math.max(P.Z1 - b, 0));
  }
  function you() { var p = G.player; return p ? p.vehicle ? p.vehicle.pos : p.pos : G.focus; }
  // you, and the goal too when it isn't far
  Mp.centre = function () {
    moved = false; var p = you(), o = RP.Gps.goal, side = w > 760 ? 330 * ui() : 0, fw = w - side - 120, fh = h - 170; view.s = w < 760 ? 0.9 : 1.15;
    if (o) { var k = Math.min(fw / Math.max(1, Math.abs(p.x - o.x)), fh / Math.max(1, Math.abs(p.z - o.z))) * 0.86; if (k > 0.13) { view.s = Math.min(view.s, k); view.x = (p.x + o.x) / 2; view.z = (p.z + o.z) / 2; } else { view.x = p.x; view.z = p.z; view.s = 0.5; } } else { view.x = p.x; view.z = p.z; }
    view.x -= side / 2 / view.s; limits(); ask();
  };
  function zoom(f, x, y) { if (x == null) { x = w / 2; y = h / 2; } var X = view.x + (x - w / 2) / view.s, Z = view.z + (y - h / 2) / view.s; view.s *= f; limits(); view.x = X - (x - w / 2) / view.s; view.z = Z - (y - h / 2) / view.s; limits(); ask(); }
  Mp.zoom = zoom; Mp.view = view;
  Mp.go = function (x, z, s) { moved = true; view.x = x - (w > 760 ? 165 * ui() : 0) / (s || view.s); view.z = z; if (s) view.s = s; limits(); ask(); };
  Mp.open = function (id) {
    cv = $('mapView'); c = cv.getContext('2d'); if (!runs) names(); size(); pick = null; Mp.centre(); list(); say(); $('map').style.setProperty('--top', $('mapTop').offsetHeight + 'px'); if (id && K.all[id]) choose(K.all[id], true);
    if (document.fonts && document.fonts.load) Promise.all([document.fonts.load('600 13px "Hanken Grotesk"'), document.fonts.load('600 20px Jost')]).then(ask, function () {});
  };
  function size() { var k = Math.min(2, window.devicePixelRatio || 1); w = window.innerWidth; h = window.innerHeight; cv.width = Math.round(w * k); cv.height = Math.round(h * k); cv.k = k; }
  function shown() { return !!cv && !$('map').hidden; } Mp.shown = shown;
  function ask() { if (dirty) return; dirty = true; requestAnimationFrame(function () { if (dirty && shown()) draw(); dirty = false; }); }
  Mp.redraw = ask;

  // ---- what is on it: jobs first, then your mark, then places, nearest first
  var RANK = { goal: 0, heist: 1, job: 1, side: 3, pin: 2, crew: 2 };
  function marks() { return Object.keys(K.all).map(function (k) { return K.all[k]; }).filter(function (o) { return o.map !== false && K.where(o); }); }
  function away(o) { var a = K.where(o), p = you(); return Math.hypot(a.x - p.x, a.z - p.z); }
  function list() {
    var L = marks().sort(function (a, b) { return (RANK[a.icon] == null ? 4 : RANK[a.icon]) - (RANK[b.icon] == null ? 4 : RANK[b.icon]) || away(a) - away(b); }), box = $('mapList'), had = document.activeElement && document.activeElement.getAttribute && document.activeElement.getAttribute('data-id'); box.textContent = '';
    L.forEach(function (o) {
      var b = document.createElement('button'), q = Mp.look(o); b.className = 'pl'; b.setAttribute('data-id', o.id); b.innerHTML = '<i style="background:' + q.back + ';color:' + q.ink + '">' + RP.Icons.svg(o.icon) + '</i><b></b><span></span>'; b.children[1].textContent = RP.again(o.name || ''); b.children[2].textContent = RP.HUD.dist(away(o)); b.setAttribute('aria-pressed', !!pick && pick.id === o.id); b.onclick = function () { choose(o, true); }; box.appendChild(b); if (had === o.id) b.focus();
    });
    box.hidden = !L.length;
  }
  function say() {
    var p = you(), g = RP.HUD.obj && RP.HUD.obj.text; $('mapGoal').textContent = g ? RP.again(g) : [RP.Roads.corner(p.x, p.z), RP.Gps.district && t(RP.Gps.district)].filter(Boolean).join(', ');
    var b = $('mapPick'); b.hidden = !pick; if (!pick) return; var a = K.where(pick) || pick, on = K.route === pick.id; b.children[0].textContent = RP.again(pick.name || ''); b.children[1].textContent = [RP.Roads.corner(a.x, a.z), RP.HUD.dist(Math.hypot(a.x - p.x, a.z - p.z))].filter(Boolean).join(' · ');
    var go = $('mapWay'); go.textContent = t(pick.id === 'pin' ? 'Take it off' : on ? 'On the way there' : 'Show the way'); go.disabled = on && pick.id !== 'pin'; go.onclick = function () { if (pick.id === 'pin') { Mp.pin(null); pick = null; } else around(pick.id); RP.Audio.ui('tick'); list(); say(); ask(); };
  }
  function choose(o, go) { pick = o; if (go) { var a = K.where(o); Mp.go(a.x, a.z, Math.max(view.s, 0.8)); } RP.Audio.ui('tick'); list(); say(); ask(); }
  function hit(x, y) {
    var b = null, bd = 24, k; marks().forEach(function (o) { var a = K.where(o), d = Math.hypot(w / 2 + (a.x - view.x) * view.s - x, h / 2 + (a.z - view.z) * view.s - y); if (d < bd) { bd = d; b = o; } });
    if (b) return choose(b); var X = view.x + (x - w / 2) / view.s, Z = view.z + (y - h / 2) / view.s; if (X < P.X0 || X > P.X1 || Z < P.Z0 || Z > P.Z1) return; Mp.pin(X, Z); choose(K.all.pin);
  }
  Mp.press = function () { hit(w / 2 + (w > 760 ? 165 * ui() : 0), h / 2); };

  function draw() {
    var k = cv.k, s = view.s, p = G.player, at = you(), A = RP.Alert, taken = [], i, wide = w > 760, U = ui();
    var X = function (x) { return w / 2 + (x - view.x) * s; }, Y = function (z) { return h / 2 + (z - view.z) * s; };
    c.setTransform(k, 0, 0, k, 0, 0); c.fillStyle = INK[0]; c.fillRect(0, 0, w, h); c.setTransform(k * s, 0, 0, k * s, k * X(0), k * Y(0));
    var x0 = view.x - w / 2 / s, x1 = view.x + w / 2 / s, z0 = view.z - h / 2 / s, z1 = view.z + h / 2 / s; P.draw(c, x0, z0, x1, z1, s * k); P.way(c, s, (s > 0.4 ? 5 : 3.5) * U); c.setTransform(k, 0, 0, k, 0, 0);
    var area = RP.HUD.search && RP.HUD.search(); if (area) { c.beginPath(); c.arc(X(area.x), Y(area.z), area.r * s, 0, 6.2832); c.fillStyle = 'rgba(111,182,255,.16)'; c.fill(); c.strokeStyle = 'rgba(111,182,255,.8)'; c.lineWidth = 1.5; c.stroke(); }
    ['mapTop', 'mapZoom', 'mapPick', wide ? 'mapSide' : 'mapKeys'].forEach(function (id) { var e = $(id), r = e && !e.hidden && e.getBoundingClientRect(); if (r && r.width) taken.push([r.left, r.top, r.right, r.bottom]); });
    if (wide) taken.push([w - 190, h - 56, w, h]);
    var L = marks(), px = X(at.x), py = Y(at.z); taken.push([px - 13, py - 13, px + 13, py + 13]); L.forEach(function (o) { var a = K.where(o), x = X(a.x), y = Y(a.z); taken.push([x - 13, y - 13, x + 13, y + 13]); });
    function free(r) { if (r[2] < 0 || r[0] > w || r[3] < 0 || r[1] > h) return false; for (var j = 0; j < taken.length; j++) { var q = taken[j]; if (q[0] < r[2] && q[2] > r[0] && q[1] < r[3] && q[3] > r[1]) return false; } taken.push(r); return true; }
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; Mp.labels = [];
    // districts: far out, big and quiet
    if (s < 0.75) { c.font = '600 ' + (s < 0.16 ? 13 : 16) * U + 'px Jost, sans-serif'; RP.Gps.zones.forEach(function (q) { var n = t(q[0]), x = X((Math.max(q[1], P.X0) + Math.min(q[2], P.X1)) / 2), y = Y((q[3] + q[4]) / 2), m = c.measureText(n).width; if (m > (q[2] - q[1]) * s * 1.5 || !free([x - m / 2 - 3, y - 10 * U, x + m / 2 + 3, y + 10 * U])) return; c.lineWidth = 4; c.strokeStyle = 'rgba(13,20,27,.7)'; c.strokeText(n, x, y); c.fillStyle = 'rgba(238,240,236,.86)'; c.fillText(n, x, y); Mp.labels.push(n); }); }
    // places by name
    if (s > 0.5) { c.font = '600 ' + 13 * U + 'px "Hanken Grotesk", sans-serif'; for (var id in RP.PLACES) { var o = RP.PLACES[id], x = X(o.x), y = Y(o.z); if (x < 0 || y < 0 || x > w || y > h) continue; var n2 = t(o.name), m2 = c.measureText(n2).width; if (!free([x - m2 / 2 - 4, y - 9 * U, x + m2 / 2 + 4, y + 9 * U])) continue; c.lineWidth = 4; c.strokeStyle = 'rgba(13,20,27,.85)'; c.strokeText(n2, x, y); c.fillStyle = '#ffd9ae'; c.fillText(n2, x, y); Mp.labels.push(n2); } }
    // streets, along themselves
    if (s > 0.28 && runs) {
      var last = {}, count = 0; c.font = '500 ' + (s > 1 ? 13 : 12) * U + 'px "Hanken Grotesk", sans-serif';
      for (i = 0; i < runs.length && count < 170; i++) {
        var r = runs[i]; if (r.L * s < 44 || r.w < 7 && s < 0.6) continue; var rx = X(r.x), ry = Y(r.z), half = r.L * s / 2, ca = Math.cos(r.a), sa = Math.sin(r.a);
        if (rx < -half || ry < -half || rx > w + half || ry > h + half) continue; var tw = c.measureText(r.name).width; if (tw + 14 > half * 2) continue;
        var spots = half * 2 > 900 ? [0, -0.6, 0.6] : [0]; for (var u = 0; u < spots.length; u++) {
          var lx = rx + ca * half * spots[u], ly = ry + sa * half * spots[u], ex = Math.abs(ca) * tw / 2 + Math.abs(sa) * 7, ey = Math.abs(sa) * tw / 2 + Math.abs(ca) * 7, was = last[r.name]; if (was && was.some(function (q) { return Math.hypot(q[0] - lx, q[1] - ly) < 260; })) continue;
          if (!free([lx - ex - 2, ly - ey - 1, lx + ex + 2, ly + ey + 1])) continue; (last[r.name] = was || []).push([lx, ly]); c.save(); c.translate(lx, ly); c.rotate(r.a); c.lineWidth = 3.5; c.strokeStyle = 'rgba(20,27,34,.9)'; c.strokeText(r.name, 0, 0.5); c.fillStyle = r.w > 15 ? '#eef0ec' : 'rgba(238,240,236,.8)'; c.fillText(r.name, 0, 0.5); c.restore(); Mp.labels.push(r.name); count++;
        }
      }
    }
    var seen = G.guards.filter(function (g) { return g.alive && !g.ghost && g.known; }); Mp.guards = seen.length;
    seen.forEach(function (g) { var now = G.time - g.known.t < 0.5, x = X(g.known.x), y = Y(g.known.z); c.beginPath(); c.moveTo(x, y - 6); c.lineTo(x + 6, y); c.lineTo(x, y + 6); c.lineTo(x - 6, y); c.closePath(); c.lineWidth = 3; c.strokeStyle = 'rgba(12,16,20,.85)'; c.stroke(); c.fillStyle = now ? '#ff5a50' : '#7d4540'; c.fill(); });
    L.sort(function (a, b) { return (a === pick ? 1 : 0) - (b === pick ? 1 : 0); }).forEach(function (o) { var a = K.where(o), x = X(a.x), y = Y(a.z), big = o === pick; if (big) { c.beginPath(); c.arc(x, y, 19 * U, 0, 6.2832); c.lineWidth = 2; c.strokeStyle = '#eef0ec'; c.stroke(); } RP.Icons.mark(c, o.icon, x, y, (big ? 14 : 11.5) * U, Mp.look(o)); });
    if (p) { c.save(); c.translate(px, py); c.rotate(Math.PI - (p.vehicle ? p.vehicle.yaw : p.yaw)); c.scale(U, U); c.beginPath(); c.moveTo(0, -13); c.lineTo(9.5, 11); c.lineTo(0, 5.5); c.lineTo(-9.5, 11); c.closePath(); c.lineWidth = 3.5; c.strokeStyle = 'rgba(12,16,20,.9)'; c.stroke(); c.fillStyle = '#fff'; c.fill(); c.restore(); }
    if (Mp.aim) { var mx = w / 2 + (wide ? 165 * ui() : 0), my = h / 2; c.lineWidth = 2; c.strokeStyle = '#eef0ec'; c.beginPath(); c.arc(mx, my, 11, 0, 6.2832); c.moveTo(mx - 20, my); c.lineTo(mx - 6, my); c.moveTo(mx + 6, my); c.lineTo(mx + 20, my); c.moveTo(mx, my - 20); c.lineTo(mx, my - 6); c.moveTo(mx, my + 6); c.lineTo(mx, my + 20); c.stroke(); }
    // how long is that? a bar of a round length
    var unit = RP.HUD.miles && RP.HUD.miles() ? [100, 250, 500, 1000, 2640, 5280].map(function (f) { return [f * 0.3048, f < 2000 ? f + ' ft' : f === 2640 ? '½ mi' : '1 mi']; }) : [[50, '50 m'], [100, '100 m'], [250, '250 m'], [500, '500 m'], [1000, '1 km'], [2000, '2 km']], pickU = unit[0]; unit.forEach(function (q) { if (q[0] * s < 150) pickU = q; });
    var bx = w - 24, by = h - 24; if (wide) { c.lineWidth = 2; c.strokeStyle = '#eef0ec'; c.beginPath(); c.moveTo(bx - pickU[0] * s, by - 5); c.lineTo(bx - pickU[0] * s, by); c.lineTo(bx, by); c.lineTo(bx, by - 5); c.stroke(); c.textAlign = 'right'; c.font = '500 ' + 13 * U + 'px "Hanken Grotesk", sans-serif'; c.fillStyle = '#eef0ec'; c.fillText(pickU[1], bx, by - 14); }
    Mp.at = { you: [px, py], s: s };
  }

  // ---- moving it about
  var fingers = {}, far = 0, held = {}, hs = {};
  function init() {
    var v = $('mapView'); $('mapIn').onclick = function () { zoom(1.6); }; $('mapLess').onclick = function () { zoom(1 / 1.6); }; $('mapYou').onclick = Mp.centre;
    v.addEventListener('pointerdown', function (e) { if (e.button) return; if (!Object.keys(fingers).length) far = 0; else far = 99; fingers[e.pointerId] = [e.clientX, e.clientY]; Mp.aim = false; try { v.setPointerCapture(e.pointerId); } catch (x) {} });
    v.addEventListener('pointermove', function (e) {
      var f = fingers[e.pointerId], ids = Object.keys(fingers), o, d0, d1; if (!f) return; far += Math.abs(e.clientX - f[0]) + Math.abs(e.clientY - f[1]);
      if (ids.length > 1) { o = fingers[ids[0] == e.pointerId ? ids[1] : ids[0]]; d0 = Math.hypot(f[0] - o[0], f[1] - o[1]); d1 = Math.hypot(e.clientX - o[0], e.clientY - o[1]); if (d0 > 10 && d1 > 10) zoom(d1 / d0, o[0], o[1]); }
      else if (far > 7) { moved = true; view.x -= (e.clientX - f[0]) / view.s; view.z -= (e.clientY - f[1]) / view.s; limits(); ask(); }
      f[0] = e.clientX; f[1] = e.clientY;
    });
    v.addEventListener('pointerup', function (e) { if (fingers[e.pointerId] && Object.keys(fingers).length === 1 && far <= 7) hit(e.clientX, e.clientY); delete fingers[e.pointerId]; });
    v.addEventListener('pointercancel', function (e) { delete fingers[e.pointerId]; });
    v.addEventListener('wheel', function (e) { e.preventDefault(); zoom(Math.exp(-M.clamp(e.deltaY, -120, 120) * 0.0028), e.clientX, e.clientY); }, { passive: false });
    // (loaded before the menus' own listener, which would move between the buttons)
    var DIR = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1] };
    window.addEventListener('keydown', function (e) {
      if (!shown()) return; if (DIR[e.code]) { held[e.code] = DIR[e.code]; e.preventDefault(); } else if (e.key === '+' || e.key === '=') zoom(1.5); else if (e.key === '-') zoom(1 / 1.5); else if (e.code === 'KeyX') { Mp.pin(null); pick = null; list(); say(); ask(); }
    });
    window.addEventListener('keyup', function (e) { delete held[e.code]; }); window.addEventListener('blur', function () { held = {}; });
    window.addEventListener('resize', function () { fingers = {}; if (shown()) { size(); Mp.centre(); } });
    document.addEventListener('backroom:lang', function () { if (shown()) { list(); say(); ask(); } });
  }
  // keys and the stick, held: called once a picture by the 'map' system, also while the game waits
  Mp.move = function (dt) {
    if (!shown()) { held = {}; return; } var x = 0, y = 0, k; for (k in held) { x += held[k][0]; y += held[k][1]; }
    var L = navigator.getGamepads ? navigator.getGamepads() : [], g = null, i; for (i = 0; i < L.length; i++) if (L[i] && L[i].connected) { g = L[i]; break; }
    if (g) { var gx = g.axes[0] || 0, gy = g.axes[1] || 0; if (Math.hypot(gx, gy) > 0.18) { x += gx; y += gy; Mp.aim = true; } var z = (g.buttons[7] ? g.buttons[7].value : 0) - (g.buttons[6] ? g.buttons[6].value : 0); if (Math.abs(z) > 0.1) zoom(Math.exp(z * 1.6 * dt)); }
    if (x || y) { moved = true; var v = 760 * dt / view.s; view.x += x * v; view.z += y * v; limits(); ask(); }
  };
  RP.sys.add('map', { order: 90, load: P.load, init: function () { P.init(); init(); }, frame: function (dt, sdt, on) { P.step(); if (on && sdt) Mp.watch(sdt); Mp.move(dt); } });
})();
