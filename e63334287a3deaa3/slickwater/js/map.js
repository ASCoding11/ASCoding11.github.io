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
 * and the way to it is shown (RP.Marks 'pin'); a click on a mark, a sign, a stop or a name shows its card, with "Take me there". The box at the top
 * finds streets, crossings, places and stops. What there is to see and find: js/atlas.js. It is drawn when something changed, not every frame.
 *   RP.Map.open(id)   id: a mark to begin at · RP.Map.pin(x, z, name, key) or pin(null)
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
  // the whole city in our colours, half as fine as the file: the big map has shapes of its own (js/atlas.js), this is for the edge of the small one
  // and for the moment before those are in
  P.load = function () {
    return RP.picture('assets/city/map.png').then(function (i) {
      var k = 0.5, cv = document.createElement('canvas'), W = cv.width = PW * k, H = cv.height = PH * k, o = cv.getContext('2d'), N = 196, s = document.createElement('canvas'), x, y, D, U, j, v, to = new Map();
      ['14304a', '7f8490', 'aab0ba', '3f6b45', '2b5f7d', '4c566b', '5a6580', '6f7ca0', '8a7864', '7a6a52'].forEach(function (h, n) { to.set(hex(h), hex(INK[n === 2 ? 1 : n].slice(1))); });   // (streets are drawn as shapes)
      s.width = W; s.height = N; x = s.getContext('2d', { willReadFrequently: true }); x.imageSmoothingEnabled = false;
      for (y = 0; y < H; y += N) { x.drawImage(i, 0, y / k, PW, N / k, 0, 0, W, N); D = x.getImageData(0, 0, W, N); U = new Uint32Array(D.data.buffer); for (j = 0; j < U.length; j++) { v = to.get(U[j]); if (v) U[j] = v; } o.putImageData(D, 0, y); }
      s.width = 1; P.base = cv;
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
  // (only those the small map can show; the others are painted when you come near)
  var tiles = {}, done = {}, C32 = INK.map(function (h) { return hex(h.slice(1)); }), OF = [1, 1, 1, 1, 3, 1, 1, 1, 1, 8, 9, 3, 3, 9, 4, 4, 9, 8], edge = hex('1c242b'), lit = hex('5b6874');
  RP.City.on('tile', function (q) { tiles[q.k] = q; if (done[q.k]) done[q.k].old = true; });
  RP.City.on('drop', function (q) { delete tiles[q.k]; if (done[q.k]) done[q.k].cv.width = 1; delete done[q.k]; });
  function apart(q) { var f = G.focus; return f ? Math.max(Math.abs(q.x0 + 128 - f.x), Math.abs(q.z0 + 128 - f.z)) : 0; }
  function isNear(q) { return apart(q) < 620; }
  var img = null, askedFor = false, At = RP.Atlas;
  function paint(q) {
    var o = done[q.k], cv = o && o.cv || document.createElement('canvas'), N = 256, x, own = q.own, kinds = q.kinds, h = q.h, U, i, j, n, c, all = At.blocks(null, q.x0, q.z0); if (!cv.width || cv.width !== N) cv.width = cv.height = N; x = cv.getContext('2d'); img = img || x.createImageData(N, N); U = new Uint32Array(img.data.buffer);
    for (j = 0; j < N; j++) for (i = 0; i < N; i++) {
      var a = j * N + i, id = own[a];
      if (id && !all) {
        n = h[a] / 64; c = C32[n > 90 ? 7 : n > 25 ? 6 : 5];
        if (i < N - 1 && own[a + 1] !== id || j < N - 1 && own[a + N] !== id) c = edge; else if (i && own[a - 1] !== id || j && own[a - N] !== id) c = lit;
      } else { n = kinds[j * 2 * 512 + i * 2]; c = all && (id || n === 254) ? C32[1] : n === 255 ? C32[0] : n === 254 ? C32[5] : C32[OF[n]]; }
      U[a] = c;
    }
    x.putImageData(img, 0, 0); if (all) At.blocks(x, q.x0, q.z0, [INK[5], INK[6], INK[7]], '#1c242b');   // (every house there is, hand-made ones too: the tile itself has a gap where one of those stands)
    done[q.k] = { cv: cv, x: q.x0, z: q.z0, x0: q.x0, z0: q.z0 }; P.stamp++;
  }
  P.again = function () { for (var k in done) done[k].old = true; };
  P.step = function () {
    if (!askedFor && G.running && G.time > 6) { askedFor = true; At.houses(); }   // (once you are in the street: nothing more to wait for at the start)
    var b = null, bd = 560, k, d; for (k in tiles) { if (done[k] && !done[k].old) continue; d = apart(tiles[k]); if (d < bd) { bd = d; b = tiles[k]; } } if (b) paint(b);
    for (k in done) if (!isNear(done[k])) { done[k].cv.width = 1; delete done[k]; }
  };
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

  // ------------------------------------------------------------------ which guards have you seen? In front of the camera, near enough, nothing in between. Five times a second
  var Mp = RP.Map = { labels: [], guards: 0 }, view = { x: 0, z: 0, s: 1 }, cv = null, c = null, w = 0, h = 0, seenT = 0, dirty = false, pick = null, sight = 90, At = RP.Atlas, found = [], sel = -1;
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
  // your mark; when it stands for a place (its name and key) it is where you'd get out, at its door or the curb
  Mp.pin = function (x, z, name, key) {
    if (x == null) { K.del('pin'); if (K.route === 'pin') K.goal(null); } else { K.del('pin'); K.add({ id: 'pin', x: x, z: z, icon: 'pin', name: name || 'Your mark', of: key || null, keep: true, edge: true, r: 9 }); if (key || !RP.Run || !RP.Run.cur || K.route !== 'goal') K.goal('pin'); }
    RP.Gps.again(); RP.emit('pin', x != null);
  };
  function called(o) { var q = o.of && At.ready && At.places.find(function (p) { return p.key === o.of; }); return q ? At.words(q)[0] : RP.again(o.name || ''); }   // (a mark on a place has its name, in the language of now)
  function around(id) { if (!K.all[id]) return; K.goal(id); RP.Gps.again(); }
  function ui() { return w > 1000 && h > 620 && RP.uiScale || 1; }
  function limits() {
    view.s = M.clamp(view.s, Math.max(0.05, Math.min(h / (P.Z1 - P.Z0) * 0.9, w / 4200)), 9); var a = w / 2 / view.s * 0.6, b = h / 2 / view.s * 0.6; view.x = M.clamp(view.x, Math.min(P.X0 + a, 0), Math.max(P.X1 - a, 0)); view.z = M.clamp(view.z, Math.min(P.Z0 + b, 0), Math.max(P.Z1 - b, 0));
  }
  function you() { var p = G.player; return p ? p.vehicle ? p.vehicle.pos : p.pos : G.focus; }
  // you, and the goal too when it isn't far
  Mp.centre = function () {
    var p = you(), o = RP.Gps.goal, side = w > 760 ? 330 * ui() : 0, fw = w - side - 120, fh = h - 170; view.s = w < 760 ? 0.9 : 1.15;
    if (o) { var k = Math.min(fw / Math.max(1, Math.abs(p.x - o.x)), fh / Math.max(1, Math.abs(p.z - o.z))) * 0.86; if (k > 0.13) { view.s = Math.min(view.s, k); view.x = (p.x + o.x) / 2; view.z = (p.z + o.z) / 2; } else { view.x = p.x; view.z = p.z; view.s = 0.5; } } else { view.x = p.x; view.z = p.z; }
    view.x -= side / 2 / view.s; limits(); ask();
  };
  // ---- it glides: what asks for another view says where to, and Mp.move takes it there (at once in tests and for less motion)
  var to = null, slide = null, calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)');
  function glide(rate, f) {
    if (to) { view.x = to.x; view.z = to.z; view.s = to.s; } var a = to ? to.from : { x: view.x, z: view.z, s: view.s }; slide = null; f(); if (RP.test && !Mp.glides || calm && calm.matches) { to = null; return; }
    to = { x: view.x, z: view.z, s: view.s, rate: rate, from: a }; view.x = a.x; view.z = a.z; view.s = a.s; ask();
  }
  function halt() { to = slide = null; }
  function flow(dt) {
    if (to) {
      var e = 1 - Math.exp(-to.rate * dt), s0 = view.s, s = s0 * Math.pow(to.s / s0, e), k = Math.abs(1 / to.s - 1 / s0) > 1e-5 / s0 ? (1 / s0 - 1 / s) / (1 / s0 - 1 / to.s) : e;   // (the point under the mouse stays under it)
      view.x += (to.x - view.x) * k; view.z += (to.z - view.z) * k; view.s = s; if (Math.abs(s / to.s - 1) < 0.002 && Math.hypot(view.x - to.x, view.z - to.z) * view.s < 0.4) { view.x = to.x; view.z = to.z; view.s = to.s; to = null; } else { to.from.x = view.x; to.from.z = view.z; to.from.s = view.s; } ask();
    } else if (slide) { view.x += slide.x * dt / view.s; view.z += slide.y * dt / view.s; var q = Math.exp(-4.2 * dt); slide.x *= q; slide.y *= q; if (Math.hypot(slide.x, slide.y) < 12) slide = null; limits(); ask(); }
  }
  function zoom(f, x, y) { if (x == null) { x = w / 2; y = h / 2; } var X = view.x + (x - w / 2) / view.s, Z = view.z + (y - h / 2) / view.s; view.s *= f; limits(); view.x = X - (x - w / 2) / view.s; view.z = Z - (y - h / 2) / view.s; limits(); ask(); }
  Mp.PICS = 'battery belvedere bethesda bowBridge bryantPark chelseaPiers chrysler cityHall eastRiverPark empireState federalHall flatiron gallery garden grandCentral greatLawn guggenheim haleMeridian highLine hudsonYards intrepid jewelStreet koreatown liberty library lincolnCenter littleItaly madisonPark meatpacking memorial met metLife naturalHistory oculus reservoir rockefeller seaport sheepMeadow soho stMarks stPatricks stockExchange tompkins unitedNations washingtonArch woolworth worldTrade'.split(' ');   // (the famous places that have a small picture: tools/map/shots.py fills this in)
  Mp.zoom = zoom; Mp.view = view; Mp.picked = function () { return pick; };
  Mp.go = function (x, z, s) { to = slide = null; view.x = x - (w > 760 ? 165 * ui() : 0) / (s || view.s); view.z = z; if (s) view.s = s; limits(); ask(); };
  Mp.open = function (id) {
    cv = $('mapView'); c = cv.getContext('2d'); size(); pick = null; clearFind(); At.load().then(function () { ask(); say(); }, function () {}); Mp.centre(); help(); At.only = null; chips(); list(); say(); $('map').style.setProperty('--top', $('mapTop').offsetHeight + 'px'); if (document.activeElement === $('mapFind')) $('mapBack').focus({ focusVisible: false }); if (id && K.all[id]) choose(K.all[id], true);
    if (document.fonts && document.fonts.load) new Promise(function (ok) { var l = document.getElementById('letters'); if (l && l.media !== 'all') l.addEventListener('load', ok); else ok(); }).then(function () { return Promise.all([document.fonts.load('600 13px "Hanken Grotesk"'), document.fonts.load('600 20px Jost')]); }).then(ask, function () {});
  };
  function size() { var k = Math.min(2, window.devicePixelRatio || 1); w = window.innerWidth; h = window.innerHeight; cv.width = Math.round(w * k); cv.height = Math.round(h * k); cv.k = k; }
  function shown() { return !!cv && !$('map').hidden; } Mp.shown = shown;
  function ask() { if (dirty) return; dirty = true; requestAnimationFrame(function () { if (dirty && shown()) draw(); dirty = false; }); }
  Mp.redraw = ask; Mp.drawNow = function () { draw(); };

  // ---- what is on it: jobs first, then your mark, then places, nearest first
  var RANK = { goal: 0, heist: 1, job: 1, side: 3, pin: 2, crew: 2 };
  function marks() { return Object.keys(K.all).map(function (k) { return K.all[k]; }).filter(function (o) { return o.map !== false && K.where(o); }); }
  // the buttons that show one kind of place alone; the nearest few come into the picture, and on a wide screen they are listed
  function chips() {
    var b = $('mapShow'), p; if (!b.firstChild) At.SHOW.forEach(function (q) { var e = document.createElement('button'); e.onclick = function () { alone(At.only === q ? null : q); }; b.appendChild(e); });
    At.SHOW.forEach(function (q, i) { var e = b.children[i]; e.innerHTML = RP.Icons.svg(q[1]) + '<span></span>'; e.lastChild.textContent = t(q[0]); e.setAttribute('aria-pressed', At.only === q); });
  }
  function alone(q) { At.load().then(function () { At.only = q; RP.Audio.ui('tick'); clearFind(); pick = null; say(); chips(); list(); var e = q && $('mapShow').children[At.SHOW.indexOf(q)]; if (e) e.scrollIntoView({ block: 'nearest', inline: 'nearest' }); if (q) glide(7, near); ask(); }, function () {}); }
  function near() {
    var p = you(), L = At.shown(p.x, p.z).slice(0, 4), side = w > 760 ? 330 * ui() : 0, top = side ? 0 : $('mapShow').getBoundingClientRect().bottom, dx = 60, dz = 60; if (h <= 480) { side = 0; top = $('mapShow').getBoundingClientRect().bottom; } if (!L.length) return; L.forEach(function (o) { dx = Math.max(dx, Math.abs(o.x - p.x)); dz = Math.max(dz, Math.abs(o.z - p.z)); });
    view.x = p.x; view.z = p.z; view.s = Math.min(1.6, (w - side - 90) / 2 / dx, (h - top - 90) / 2 / dz); limits(); view.x = p.x - side / 2 / view.s; view.z = p.z - top / 2 / view.s; limits();
  }
  function away(o) { var a = K.where(o), p = you(); return Math.hypot(a.x - p.x, a.z - p.z); }
  function list() {
    var L = marks().sort(function (a, b) { return (RANK[a.icon] == null ? 4 : RANK[a.icon]) - (RANK[b.icon] == null ? 4 : RANK[b.icon]) || away(a) - away(b); }), box = $('mapList'), had = document.activeElement && document.activeElement.getAttribute && document.activeElement.getAttribute('data-id'); box.textContent = '';
    if (At.only) { var me = you(); At.shown(me.x, me.z).slice(0, 14).forEach(function (o) { var b = document.createElement('button'), a = At.words(o); b.className = 'pl own'; b.innerHTML = '<i>' + RP.Icons.svg(At.only[1]) + '</i><b></b><span></span>'; b.children[1].textContent = a[0]; b.children[2].textContent = RP.HUD.dist(Math.hypot(o.x - me.x, o.z - me.z)); b.setAttribute('aria-pressed', !!pick && pick.key === o.key); b.onclick = function () { choose(o, true, Math.max(view.s, 1.2)); }; box.appendChild(b); }); box.hidden = false; return; }
    L.forEach(function (o) {
      var b = document.createElement('button'), q = Mp.look(o); b.className = 'pl'; b.setAttribute('data-id', o.id); b.innerHTML = '<i style="background:' + q.back + ';color:' + q.ink + '">' + RP.Icons.svg(o.icon) + '</i><b></b><span></span>'; b.children[1].textContent = called(o); b.children[2].textContent = RP.HUD.dist(away(o)); b.setAttribute('aria-pressed', !!pick && pick.key === 'm' + o.id); b.onclick = function () { choose(o, true); }; box.appendChild(b); if (had === o.id) b.focus();
    });
    box.hidden = !L.length;
  }
  // the way there in words: the first turns, when this is where you are going
  function steps(a) {
    var L = $('mpTurns'), p = you(), g = G.player, car = g && g.vehicle, w = null, many = M.clamp(Math.floor((window.innerHeight - 480) / 30) - 1, 0, window.innerWidth < 760 ? 3 : 6); L.textContent = ''; if (a && many && !(car && (car.ty.water || car.ty.air))) w = RP.Gps.find(p.x, p.z, a.x, a.z, !car); L.hidden = !w; if (!w) return;
    var T = w.turns.slice(0, many), at = 0; T.forEach(function (q) { var i = document.createElement('li'); i.innerHTML = RP.Icons.svg(q.dir) + '<b></b><span></span>'; i.children[1].textContent = q.name || t(q.dir === 'left' ? 'Left' : q.dir === 'right' ? 'Right' : q.dir === 'uturn' ? 'Turn back' : 'Exit'); i.children[2].textContent = RP.HUD.dist(q.s - at); at = q.s; L.appendChild(i); });
    var e = document.createElement('li'), n = w.turns.length - T.length; e.innerHTML = RP.Icons.svg('goal') + '<b></b><span></span>'; e.children[1].textContent = n > 0 ? t(n === 1 ? '1 more turn, then there' : '{n} more turns, then there', { n: n }) : t('You are there'); e.children[2].textContent = RP.HUD.dist(w.L - at); L.appendChild(e);
  }
  function say() {
    var p = you(), g = RP.HUD.obj && RP.HUD.obj.text, b = $('mapPick'); $('mapGoal').textContent = g ? RP.again(g) : [RP.Gps.corner(p.x, p.z), t(RP.Gps.zone(p.x, p.z))].filter(Boolean).join(', ');
    b.hidden = !pick; if (!pick) return; var o = pick, mk = o.mark, a = mk ? K.where(o.mark) || o.mark : o, words = mk ? [called(o.mark), ''] : At.words(o), pin = K.all.pin, far = RP.HUD.dist(Math.hypot(a.x - p.x, a.z - p.z)), cor = o.sort === 'b' || o.sort === 'a' ? '' : RP.Gps.corner(a.x, a.z), off = !At.reach(a.x, a.z);
    var what = mk ? '' : At.what(o), zone = o.sort === 'n' ? '' : RP.Gps.zone(a.x, a.z); $('mpName').textContent = words[0]; $('mpMeta').textContent = [what, !mk && o.use == null && At.address(o) || cor || (zone && t(zone)), far && String(far).replace(' ', '\u00A0')].filter(Boolean).join(' · ');
    var line = $('mpLine'), fact = mk ? '' : At.facts(o); line.textContent = words[1] || ''; line.hidden = !words[1]; $('mpFact').textContent = fact; $('mpFact').hidden = !fact; var bl = $('mpStops'); bl.textContent = ''; bl.hidden = !o.lines; (o.lines || '').split('').forEach(function (l) { var i = document.createElement('i'), q = At.lineColor(l); i.textContent = l; i.style.background = q[0]; i.style.color = q[1]; bl.appendChild(i); });
    var pic = $('mpPic'), src = !mk && o.tier === 0 && Mp.PICS.indexOf(o.key) >= 0 ? 'assets/map/shots/' + o.key + '.webp' : ''; if (pic.getAttribute('src') !== src) { if (src) pic.src = src; else pic.removeAttribute('src'); } pic.hidden = !src;
    steps(mk ? K.route === mk.id && a : pin && pin.of === o.key && K.route === 'pin' && a);
    var mine = mk && mk.id === 'pin' || !mk && pin && pin.of === o.key, on = mk && K.route === mk.id, go = $('mapWay'); go.hidden = o.sort === 'y' || o.key === 'memorial' || !mk && off; go.textContent = t(mine ? 'Take it off' : on ? 'On the way there' : 'Take me there'); go.disabled = !!on && !mine; go.className = 'btn' + (mine ? '' : ' primary');
    go.onclick = function () { if (mine) { Mp.pin(null); if (mk) pick = null; } else if (mk) around(mk.id); else { var f = At.foot(o); Mp.pin(f[0], f[1], o.en ? o.en[0] : o.name, o.key); } RP.Audio.ui('tick'); list(); say(); beside(pick && (pick.mark ? K.where(pick.mark) : pick)); ask(); };
    if (off && !mk && o.sort !== 'y') { line.hidden = false; line.textContent = [words[1], t(!At.beyond(o.x, o.z) ? 'No road goes there.' : words[1] ? 'The bridges are shut for now.' : 'Across the water. The bridges are shut for now.')].filter(Boolean).join(' '); }
  }
  // the card stands on the right of a wide map, at the foot of a tall one: the place it is about moves out from under it
  function beside(a) {
    if (!a || !h) return; if (w <= 760) { var top = $('mapPick').getBoundingClientRect().top, y = h / 2 + (a.z - view.z) * view.s; if (h > 480 && y > top - 40) { view.z += (y - ($('mapTop').offsetHeight + top) / 2) / view.s; limits(); } return; }
    if (h <= 480) return; var u = ui(), left = w - 500 * u, x = w / 2 + (a.x - view.x) * view.s; if (x > left - 40) { view.x += (x - (330 * u + left) / 2) / view.s; limits(); }
  }
  function choose(o, go, s) { if (!o.mark && !At.told) At.near().then(function () { At.told = true; if (shown() && pick) { say(); ask(); } }); if (!o.key && o.id) o = { mark: o, key: 'm' + o.id }; pick = o; RP.Audio.ui('tick'); list(); say(); glide(6.5, function () { var a = o.mark ? K.where(o.mark) : o; if (go) Mp.go(a.x, a.z, s || Math.max(view.s, 0.8)); beside(a); }); ask(); }
  Mp.choose = choose;
  function hit(x, y) {
    var b = null, bd = 24, X = view.x + (x - w / 2) / view.s, Z = view.z + (y - h / 2) / view.s; marks().forEach(function (o) { var a = K.where(o), d = Math.hypot(w / 2 + (a.x - view.x) * view.s - x, h / 2 + (a.z - view.z) * view.s - y); if (d < bd) { bd = d; b = o; } });
    if (b) return choose(b); bd = 1e9; At.signs.forEach(function (q) { var d = Math.hypot(q.x - x, q.y - y); if (d < (q.r || 20) && d < bd) { bd = d; b = q.o; } }); if (b) return choose(b);
    if (view.s > 0.85 && (b = At.ready && At.at(X, Z)) && !At.beyond(X, Z)) return choose(b);
    if (X < P.X0 || X > P.X1 || Z < P.Z0 || Z > P.Z1) return; if (!At.island(X, Z) || At.beyond(X, Z)) { pick = null; list(); say(); ask(); return; } Mp.pin(X, Z); choose(K.all.pin);
  }

  // ---- looking something up
  var browse = false;   // (nothing typed yet: the known places, nearest first)
  function known(p) { return At.places.filter(function (o) { return o.tier === 0 && At.reach(o.x, o.z); }).sort(function (a, b) { return Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z); }).slice(0, 16); }
  function clearFind() { var f = $('mapFind'); browse = false; f.value = ''; found = []; sel = -1; $('mapFound').textContent = ''; $('map').classList.remove('finding'); }
  function look() {
    if (/^\s*\d/.test($('mapFind').value) && !look.near) { look.near = true; At.near().then(function () { if ($('mapFind').value.trim()) look(); }); }
    var f = $('mapFind'), box = $('mapFound'), p = you(), txt = f.value; found = txt.trim() ? At.find(txt, p.x, p.z) : browse && At.ready ? known(p) : []; sel = found.length ? 0 : -1; box.textContent = ''; $('map').classList.toggle('finding', !!txt.trim() || browse && !!found.length);
    if (!txt.trim() && found.length) { var hd = document.createElement('p'); hd.className = 'hd'; hd.textContent = t('Known places, nearest first'); box.appendChild(hd); }
    found.forEach(function (o, i) {
      var b = document.createElement('button'), a = At.words(o), z = o.sort === 'n' ? '' : t(RP.Gps.zone(o.x, o.z)); b.className = 'pl'; b.innerHTML = '<i>' + RP.Icons.svg(At.icon(o)) + '</i><b></b><span></span><em></em>'; b.children[1].textContent = a[0]; b.children[2].textContent = RP.HUD.dist(Math.hypot(o.x - p.x, o.z - p.z)); b.children[3].textContent = [At.what(o), z].filter(Boolean).join(' · '); b.onclick = function () { take(i); }; box.appendChild(b);
    });
    if (!found.length && txt.trim()) { var e = document.createElement('p'); e.textContent = t(At.ready ? 'Nothing by that name here. The city ends at 110th Street.' : 'One moment…'); box.appendChild(e); if (!At.ready) At.load().then(function () { if (f.value === txt) look(); }, function () {}); } light();
  }
  function light() { Array.prototype.forEach.call($('mapFound').querySelectorAll('.pl'), function (b, i) { b.classList.toggle('on', i === sel); if (i === sel) b.scrollIntoView({ block: 'nearest' }); }); }
  function take(i) { var o = found[i]; if (!o) return; clearFind(); $('mapFind').blur(); choose(o, true, o.sort === 'n' ? 0.55 : o.sort === 'a' ? Math.max(view.s, 0.7) : 1.7); }
  // a controller: the stick moves the map under the ring, A takes what is in it, X lists the known places, Y is back to you, LB and RB go through the kinds of place, B goes one step back.
  // js/menu.js asks here first; true: that was it
  Mp.pad = function (b) {
    var here = $('map').classList.contains('finding'), way = $('mapWay');
    if (b === 'a') { if (here && found.length) take(Math.max(0, sel)); else if (Mp.aim) Mp.press(); else return false; Mp.aim = false; if (pick && !way.hidden && !way.disabled) way.focus(); ask(); return true; }
    if (b === 'b') { if (here) clearFind(); else if (pick) { pick = null; list(); say(); } else if (At.only) alone(null); else return false; ask(); return true; }
    if (b === 'lb' || b === 'rb') { var S = At.SHOW, n = S.length + 1, j = (S.indexOf(At.only) + 1 + (b === 'rb' ? 1 : n - 1)) % n; alone(S[j - 1] || null); return true; }   // (round, with 'everything' between the last and the first)
    if (b === 'x') { if (here) clearFind(); else { browse = true; look(); } return true; } if (b === 'y') { clearFind(); glide(7, Mp.centre); return true; }
    Mp.aim = false; ask(); if (!here || !found.length) return false; if (b === 'u' || b === 'd') { sel = (sel + (b === 'd' ? 1 : found.length - 1)) % found.length; light(); } return true;
  };
  function help() { $('mapPad').innerHTML = [[0, 'Choose'], [5, 'One kind'], [2, 'Known places'], [3, 'Back to you'], [1, 'Close']].map(function (q) { return '<span><kbd>' + (q[0] === 5 ? RP.In.padName(4) + ' ' : '') + RP.In.padName(q[0]) + '</kbd>' + t(q[1]) + '</span>'; }).join(''); }
  Mp.press = function () { hit(w / 2 + (w > 760 ? 165 * ui() : 0), h / 2); };

  function draw() {
    var k = cv.k, s = view.s, p = G.player, at = you(), A = RP.Alert, taken = [], i, wide = w > 760, U = ui();
    var X = function (x) { return w / 2 + (x - view.x) * s; }, Y = function (z) { return h / 2 + (z - view.z) * s; };
    c.setTransform(k, 0, 0, k, 0, 0); c.fillStyle = At.CLAY.water; c.fillRect(0, 0, w, h); c.setTransform(k * s, 0, 0, k * s, k * X(0), k * Y(0));
    var x0 = view.x - w / 2 / s, x1 = view.x + w / 2 / s, z0 = view.z - h / 2 / s, z1 = view.z + h / 2 / s, V = { c: c, X: X, Y: Y, x0: x0, z0: z0, x1: x1, z1: z1, s: s, w: w, h: h, U: U, on: pick }; if (s > 0.4) At.near();
    if (At.ready) At.draw(V); else P.draw(c, x0, z0, x1, z1, s * k); P.way(c, s, (s > 0.4 ? 5 : 3.5) * U); c.setTransform(k, 0, 0, k, 0, 0);
    var area = RP.HUD.search && RP.HUD.search(); if (area) { c.beginPath(); c.arc(X(area.x), Y(area.z), area.r * s, 0, 6.2832); c.fillStyle = 'rgba(111,182,255,.16)'; c.fill(); c.strokeStyle = 'rgba(111,182,255,.8)'; c.lineWidth = 1.5; c.stroke(); }
    ['mapTop', 'mapShow', 'mapZoom', 'mapPick', 'mapBack', 'mapSide'].forEach(function (id) { var e = $(id), r = e && !e.hidden && e.getBoundingClientRect(); if (r && r.width) taken.push([r.left, r.top, r.right, r.bottom]); });
    if (wide) taken.push([w - 190, h - 56, w, h]);
    var L = marks(), px = X(at.x), py = Y(at.z); taken.push([px - 13, py - 13, px + 13, py + 13]); L.forEach(function (o) { var a = K.where(o), x = X(a.x), y = Y(a.z); taken.push([x - 13, y - 13, x + 13, y + 13]); });
    // is there room? One box, or several that belong together (all: some of it may hang over the edge of the screen)
    function clash(r) { for (var j = 0; j < taken.length; j++) { var q = taken[j]; if (q[0] < r[2] && q[2] > r[0] && q[1] < r[3] && q[3] > r[1]) return true; } return false; }
    function free(r, all) { if (!all) { if (r[2] < 0 || r[0] > w || r[3] < 0 || r[1] > h || clash(r)) return false; taken.push(r); return true; } for (var j = 0; j < r.length; j++) if (clash(r[j])) return false; for (j = 0; j < r.length; j++) taken.push(r[j]); return true; }
    if (At.ready) At.names(V, free, pick); Mp.labels = At.labels; c.textAlign = 'center'; c.textBaseline = 'middle';
    var seen = G.guards.filter(function (g) { return g.alive && !g.ghost && g.known; }); Mp.guards = seen.length;
    seen.forEach(function (g) { var now = G.time - g.known.t < 0.5, x = X(g.known.x), y = Y(g.known.z); c.beginPath(); c.moveTo(x, y - 6); c.lineTo(x + 6, y); c.lineTo(x, y + 6); c.lineTo(x - 6, y); c.closePath(); c.lineWidth = 3; c.strokeStyle = 'rgba(12,16,20,.85)'; c.stroke(); c.fillStyle = now ? '#ff5a50' : '#7d4540'; c.fill(); });
    var pm = pick && pick.mark; L.sort(function (a, b) { return (a === pm ? 1 : 0) - (b === pm ? 1 : 0); }).forEach(function (o) { var a = K.where(o), x = X(a.x), y = Y(a.z), big = o === pm; if (big) { c.beginPath(); c.arc(x, y, 19 * U, 0, 6.2832); c.lineWidth = 2; c.strokeStyle = '#eef0ec'; c.stroke(); } RP.Icons.mark(c, o.icon, x, y, (big ? 14 : 11.5) * U, Mp.look(o)); });
    if (p) { c.save(); c.translate(px, py); c.rotate(Math.PI - (p.vehicle ? p.vehicle.yaw : p.yaw)); c.scale(U, U); c.beginPath(); c.moveTo(0, -13); c.lineTo(9.5, 11); c.lineTo(0, 5.5); c.lineTo(-9.5, 11); c.closePath(); c.lineWidth = 3.5; c.strokeStyle = 'rgba(12,16,20,.9)'; c.stroke(); c.fillStyle = '#fff'; c.fill(); c.restore(); }
    if (Mp.aim) { var mx = w / 2 + (wide ? 165 * ui() : 0), my = h / 2; c.lineWidth = 2; c.strokeStyle = '#eef0ec'; c.beginPath(); c.arc(mx, my, 11, 0, 6.2832); c.moveTo(mx - 20, my); c.lineTo(mx - 6, my); c.moveTo(mx + 6, my); c.lineTo(mx + 20, my); c.moveTo(mx, my - 20); c.lineTo(mx, my - 6); c.moveTo(mx, my + 6); c.lineTo(mx, my + 20); c.stroke(); }
    // how long is that? a bar of a round length
    var unit = RP.HUD.miles && RP.HUD.miles() ? [100, 250, 500, 1000, 2640, 5280].map(function (f) { return [f * 0.3048, f < 2000 ? f + ' ft' : f === 2640 ? '½ mi' : '1 mi']; }) : [[50, '50 m'], [100, '100 m'], [250, '250 m'], [500, '500 m'], [1000, '1 km'], [2000, '2 km']], pickU = unit[0]; unit.forEach(function (q) { if (q[0] * s < 150) pickU = q; });
    var bx = pick ? w - 500 * U : w - 24, by = h - 24; if (wide) { c.lineWidth = 2; c.strokeStyle = '#eef0ec'; c.beginPath(); c.moveTo(bx - pickU[0] * s, by - 5); c.lineTo(bx - pickU[0] * s, by); c.lineTo(bx, by); c.lineTo(bx, by - 5); c.stroke(); c.textAlign = 'right'; c.font = '500 ' + 13 * U + 'px "Hanken Grotesk", sans-serif'; c.fillStyle = '#eef0ec'; c.fillText(pickU[1], bx, by - 14); }
    Mp.at = { you: [px, py], s: s };
  }

  // ---- moving it about
  var trail = [], fingers = {}, far = 0, held = {}, hs = {};
  function init() {
    var v = $('mapView'); $('mapFind').placeholder = t('Address, corner, stop or place'); $('mapIn').onclick = function () { glide(11, function () { zoom(1.6); }); }; $('mapLess').onclick = function () { glide(11, function () { zoom(1 / 1.6); }); }; $('mapYou').onclick = function () { glide(7, Mp.centre); };
    v.addEventListener('pointerdown', function (e) { if (e.button) return; if (!Object.keys(fingers).length) far = 0; else far = 99; fingers[e.pointerId] = [e.clientX, e.clientY]; Mp.aim = false; halt(); trail.length = 0; try { v.setPointerCapture(e.pointerId); } catch (x) {} });
    v.addEventListener('pointermove', function (e) {
      var f = fingers[e.pointerId], ids = Object.keys(fingers), o, d0, d1; if (!f) return; far += Math.abs(e.clientX - f[0]) + Math.abs(e.clientY - f[1]);
      if (ids.length > 1) { o = fingers[ids[0] == e.pointerId ? ids[1] : ids[0]]; d0 = Math.hypot(f[0] - o[0], f[1] - o[1]); d1 = Math.hypot(e.clientX - o[0], e.clientY - o[1]); if (d0 > 10 && d1 > 10) zoom(d1 / d0, o[0], o[1]); }
      else if (far > 7) { view.x -= (e.clientX - f[0]) / view.s; view.z -= (e.clientY - f[1]) / view.s; trail.push([performance.now(), e.clientX, e.clientY]); if (trail.length > 6) trail.shift(); limits(); ask(); }
      f[0] = e.clientX; f[1] = e.clientY;
    });
    v.addEventListener('pointerup', function (e) { if (fingers[e.pointerId] && Object.keys(fingers).length === 1 && far <= 7) hit(e.clientX, e.clientY); else if (Object.keys(fingers).length === 1 && trail.length > 2 && !(calm && calm.matches)) { var a = trail[0], b = trail[trail.length - 1], dt = (b[0] - a[0]) / 1000; if (performance.now() - b[0] < 60 && dt > 0.008) { slide = { x: M.clamp(-(b[1] - a[1]) / dt, -3200, 3200), y: M.clamp(-(b[2] - a[2]) / dt, -3200, 3200) }; if (Math.hypot(slide.x, slide.y) < 120) slide = null; } } delete fingers[e.pointerId]; });
    v.addEventListener('pointercancel', function (e) { delete fingers[e.pointerId]; });
    v.addEventListener('wheel', function (e) { e.preventDefault(); var d = e.deltaMode ? e.deltaY * 32 : e.deltaY; glide(16, function () { zoom(Math.exp(-M.clamp(d, -120, 120) * 0.0034), e.clientX, e.clientY); }); }, { passive: false });
    // (loaded before the menus' own listener, which would move between the buttons)
    var DIR = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1] };
    window.addEventListener('keydown', function (e) {
      if (!shown() || e.target === $('mapFind')) return; if (e.key === '/') { e.preventDefault(); $('mapFind').focus(); } else if (DIR[e.code]) { held[e.code] = DIR[e.code]; e.preventDefault(); } else if (e.key === '+' || e.key === '=') glide(11, function () { zoom(1.5); }); else if (e.key === '-') glide(11, function () { zoom(1 / 1.5); }); else if (e.code === 'KeyX') { Mp.pin(null); pick = null; list(); say(); ask(); }
    });
    var f = $('mapFind'), open = function () { if (!f.value.trim() && !browse) { browse = true; look(); } }; f.addEventListener('input', look); f.addEventListener('click', open); $('mapFound').addEventListener('mousedown', function (e) { e.preventDefault(); });
    f.addEventListener('blur', function () { setTimeout(function () { if (browse && !f.value.trim() && document.activeElement !== f && !document.body.classList.contains('padnav')) clearFind(); }, 200); });
    f.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { if (!found.length) open(); else { sel = (sel + (e.key === 'ArrowDown' ? 1 : found.length - 1)) % found.length; light(); } e.preventDefault(); } else if (e.key === 'Enter') { take(Math.max(0, sel)); e.preventDefault(); } else if (e.key === 'Escape') { clearFind(); f.blur(); e.preventDefault(); }
      e.stopPropagation();
    }); f.addEventListener('keyup', function (e) { e.stopPropagation(); });
    window.addEventListener('keyup', function (e) { delete held[e.code]; }); window.addEventListener('blur', function () { held = {}; });
    window.addEventListener('resize', function () { fingers = {}; if (!shown()) return; if (document.activeElement === $('mapFind')) { size(); ask(); } else { size(); Mp.centre(); } });
    document.addEventListener('backroom:lang', function () { $('mapFind').placeholder = t('Address, corner, stop or place'); if (shown()) { list(); say(); ask(); } });
  }
  // keys and the stick, held: called once a picture by the 'map' system, also while the game waits
  Mp.move = function (dt) {
    if (!shown()) { held = {}; halt(); return; } flow(dt); var x = 0, y = 0, k; for (k in held) { x += held[k][0]; y += held[k][1]; }
    var L = navigator.getGamepads ? navigator.getGamepads() : [], g = null, i; for (i = 0; i < L.length; i++) if (L[i] && L[i].connected) { g = L[i]; break; }
    if (g) { var gx = g.axes[0] || 0, gy = g.axes[1] || 0; if (Math.hypot(gx, gy) > 0.18) { if (!browse) { x += gx; y += gy; Mp.aim = true; } if (!document.body.classList.contains('padnav')) document.body.classList.add('padnav'); } var z = (g.buttons[7] ? g.buttons[7].value : 0) - (g.buttons[6] ? g.buttons[6].value : 0); if (Math.abs(z) > 0.1) halt(), zoom(Math.exp(z * 1.6 * dt)); }
    if (x || y) { halt(); var v = 760 * dt / view.s; view.x += x * v; view.z += y * v; limits(); ask(); }
  };
  RP.sys.add('map', { order: 90, load: P.load, init: function () { P.init(); init(); }, frame: function (dt, sdt, on) { if (cv && cv.width > 1 && !shown()) cv.width = cv.height = 1; P.step(); if (on && sdt) Mp.watch(sdt); Mp.move(dt); } });
})();
