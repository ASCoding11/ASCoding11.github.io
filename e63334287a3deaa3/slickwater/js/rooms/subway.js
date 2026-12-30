/*
 * The subway under the streets (tools/rooms/rooms/subway.py): one station, that comes to whichever way down you take (js/city/subway.js knows them all) and hangs up that stop's name.
 * Down the stairs, through the turnstile ($3, or over it, and then the agent calls City Patrol), and a train from the platform to any stop its lines go to. It drives you there: the car you
 * ride in stands in a black tube under the mezzanine and the wall goes by outside. Whoever was looking for you stays behind.
 *   RP.Subway.stops()          every stop: { name, x, z, lines, ways: [[x, z, yaw] ...] }        .way(p)   the way down within reach of p, or null
 *   RP.Subway.down(w, then)    down there       .ride(stop)   from the platform to a stop          .now    the stop you are at, or null
 */
(function () {
  'use strict';
  var U = RP.Subway; if (!U || !RP.Rooms) return;
  var PI = Math.PI, HIGH = 600, FARE = 3, GATE = 13.4, TX = 5.75, ZC = 44, GAP = 15.4, IN = 8, STAY = 15, WAIT = 9, D = 78, RIDE = 11, CZ = 9.6, G = RP.G, t = function (s) { return RP.t(s); };
  var room, seek = null, list = null, near = null, tick = 0, paid = false, was = null, bars = [], cars = [], sign = null, folk = [], rail = null, run = null, trip = null, screen = null, side = 1, lost = false, ids = [], hurt = 0;
  U.now = null;
  function P() { return G.player; }
  function play(n, g, p) { if (RP.Audio.play) RP.Audio.play(n, { pos: p || P().pos, gain: g }); }
  function smooth(u) { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); }

  // ------------------------------------------------------------------ the stops: the entrances of one name that stand together
  var HOUSES = [[-843, -2150, 13], [-863, -2202, 19], [758, 6411, 11]];   // (those ways in are houses of their own: js/city/landmarks/stations.js)
  function there(x, z) { return x > -1770 && x < 4840 && z > -5350 && z < 7140 && !HOUSES.some(function (q) { return Math.hypot(x - q[0], z - q[1]) < q[2]; }); }   // (the State's list goes on past the edge of our city)
  // (28 St is three stops, Times Square one)
  U.stops = function () {
    if (list || !U.data) return list || []; var d = U.data, i, L = [];
    for (i = 0; i < d.e.length; i += 7) {
      var x = d.e[i] / 20, z = d.e[i + 1] / 20, w = d.t[d.e[i + 6]].split('|'), s = L.find(function (q) { var d = Math.hypot(q.x - x, q.z - z); return q.name === w[1] && (d < 120 || d < 700 && w[0].split(' ').some(function (l) { return q.lines.indexOf(l) >= 0; })); }); if (!w[1] || !there(x, z)) continue;
      if (!s) L.push(s = { name: w[1], x: x, z: z, lines: [], ways: [] }); if (!(d.e[i + 5] & 8)) s.ways.push([x, z, d.e[i + 2] * PI / 180]); w[0].split(' ').forEach(function (l) { if (l && s.lines.indexOf(l) < 0) s.lines.push(l); });
    }
    // two halves of one stop that only the last entrance joined
    for (i = L.length - 1; i > 0; i--) { var k = L.findIndex(function (q, j) { return j < i && q.name === L[i].name && Math.hypot(q.x - L[i].x, q.z - L[i].z) < 700 && q.lines.some(function (l) { return L[i].lines.indexOf(l) >= 0; }); }); if (k < 0) continue; L[k].ways = L[k].ways.concat(L[i].ways); L[i].lines.forEach(function (l) { if (L[k].lines.indexOf(l) < 0) L[k].lines.push(l); }); L.splice(i, 1); }
    L = L.filter(function (s) { return s.ways.length && s.lines.length; }); L.forEach(function (s) { s.lines.sort(); s.x = s.z = 0; s.ways.forEach(function (w) { s.x += w[0] / s.ways.length; s.z += w[1] / s.ways.length; }); }); list = L; return L;
  };
  function stopOf(name, x, z) { var b = null, bd = 1e9; U.stops().forEach(function (s) { var d = Math.hypot(s.x - x, s.z - z) + (s.name === name ? 0 : 1000); if (d < bd) { bd = d; b = s; } }); return b; }
  // the ways down that really stand there (js/city/props.js put them), with the spot in front of each
  U.way = function (p, r) {
    var best = null, bd = r || 2.6, e = Math.max(6, bd); [[0, 0], [e, 0], [-e, 0], [0, e], [0, -e]].map(function (q) { return RP.City.at(p.x + q[0], p.z + q[1]); }).forEach(function (T, i, all) {
      var A = T && T.props && T.props[7], j; if (!A || all.indexOf(T) < i) return; for (j = 0; j < A.length; j += 6) {
        var k = Math.floor(A[j + 5] / 10), m = A[j + 5] % 10, y = A[j + 3], o, s = Math.sin(y), c = Math.cos(y), x, z, d; if (k === 1 || k === 0 && m > 5) continue;
        o = k === 0 ? -(m % 6 > 2 ? 2.8 : 2.15) - 0.9 : k === 2 ? 1.1 : k === 3 ? 4.9 : 4.7; x = A[j] + s * o; z = A[j + 2] + c * o; d = Math.hypot(x - p.x, z - p.z); if (d < bd) { bd = d; best = { x: x, z: z, yaw: k ? y : y + PI, name: ((T.txt && T.txt[A[j + 4]]) || '').split('|')[1] || '' }; }
      }
    }); return best;
  };

  // ------------------------------------------------------------------ down, and up again
  U.down = function (w, then) {
    var s = stopOf(w.name, w.x, w.z), part = RP.part('subway', { out: null }), q; if (!s) return Promise.resolve(); paid = false; was = null; run = null; trip = null; U.now = s; U.out = w; part.out = [Math.round(w.x * 10) / 10, Math.round(w.z * 10) / 10, Math.round(w.yaw * 100) / 100]; RP.writeSave();
    RP.Rooms.move('subway', w.x, w.z, w.yaw + PI); q = room.points.front; return RP.Game.go({ x: q.x, y: q.y, z: q.z, yaw: q.yaw, then: function (p) { if (!RP.Rooms.ready('subway')) { U.now = null; return up2(w); } if (then) then(p); } });
  };
  function up2(w) { var p = P(); p.pos.set(w.x, RP.W.ground(w.x, w.z, 1.8).y, w.z); p.vel.set(0, 0, 0); p.yaw = w.yaw; p.ppos = null; p.fallStart = p.pos.y; RP.Cam.reset(p); }   // (the station never came, on a line too slow: back at the top of the stairs)
  function up() { var w = U.out; if (!w) return; U.now = null; play('door.metal', 0.25); RP.HUD.fade(function () { up2(w); }); }

  // ------------------------------------------------------------------ the signs
  var LINE = { 1: '#d8292f', 2: '#d8292f', 3: '#d8292f', 4: '#00863a', 5: '#00863a', 6: '#00863a', 7: '#a8329a', A: '#0a3fa0', C: '#0a3fa0', E: '#0a3fa0', B: '#f26a21', D: '#f26a21', F: '#f26a21', M: '#f26a21', J: '#8c5a2a', Z: '#8c5a2a', L: '#9a9c9f', N: '#f7c81e', Q: '#f7c81e', R: '#f7c81e', W: '#f7c81e' };
  function fit(c, s, w, size, font) { do { c.font = '700 ' + size + 'px ' + font; size -= 2; } while (c.measureText(s).width > w && size > 10); }
  function hang(r) {
    var T = THREE, cv = document.createElement('canvas'), c, s = U.now, F = 'Jost, "Helvetica Neue", Arial, sans-serif', V = [], UV = [], I = [], g, m; if (!s) return; cv.width = 1024; cv.height = 640; c = cv.getContext('2d'); c.textAlign = 'center'; c.textBaseline = 'middle';
    // the name in small stones on the wall: a frame of three colours, and the lines of the setting drawn over all of it
    [['#23443a', 0], ['#c79a3e', 14], ['#1f4f63', 26]].forEach(function (q) { c.fillStyle = q[0]; c.fillRect(q[1], q[1], 1024 - 2 * q[1], 200 - 2 * q[1]); }); c.fillStyle = '#f0e7cb'; fit(c, s.name.toUpperCase(), 900, 110, F); c.fillText(s.name.toUpperCase(), 512, 106); c.strokeStyle = 'rgba(20,24,24,0.3)'; c.lineWidth = 1.5; c.beginPath(); for (var i = 0; i <= 1024; i += 14) { c.moveTo(i, 0); c.lineTo(i, 200); } for (i = 0; i <= 200; i += 14) { c.moveTo(0, i); c.lineTo(1024, i); } c.stroke();
    [t('Uptown'), t('Downtown')].forEach(function (w, k) { var y = 200 + k * 130; c.fillStyle = '#121416'; c.fillRect(0, y, 1024, 130); c.fillStyle = '#e8e8e4'; c.fillRect(0, y + 8, 1024, 4); c.textAlign = 'left'; s.lines.slice(0, 9).forEach(function (l, j) { c.fillStyle = LINE[l] || '#70757a'; c.beginPath(); c.arc(62 + j * 74, y + 72, 32, 0, 7); c.fill(); c.fillStyle = 'NQRW'.indexOf(l) >= 0 ? '#111' : '#fff'; c.font = '700 40px ' + F; c.textAlign = 'center'; c.fillText(l, 62 + j * 74, y + 75); }); c.textAlign = 'left'; c.fillStyle = '#fff'; i = 40 + Math.min(9, s.lines.length) * 74; fit(c, w, 1000 - i, 64, F); c.fillText(w, i, y + 75); });
    c.textAlign = 'center'; c.fillStyle = '#121416'; c.fillRect(0, 460, 1024, 90); c.fillStyle = '#fff'; fit(c, s.name, 960, 66, F); c.fillText(s.name, 512, 508); c.fillStyle = '#8e2a22'; c.fillRect(0, 550, 1024, 90); c.fillStyle = '#fff'; i = t('Exit') + '  ·  ' + (RP.Gps && RP.Gps.corner(U.out.x, U.out.z) || s.name); fit(c, i, 960, 58, F); c.fillText(i, 512, 597);
    // x, y, z of its middle, half width, half height, the way its face looks, which picture (0 stones, 1 uptown, 2 downtown, 3 name, 4 exit)
    function put(x, y, z, w, h, yaw, k) {
      var n = V.length / 3, a = Math.cos(yaw) * w, b = -Math.sin(yaw) * w, y0 = [0, 200, 330, 460, 550][k], y1 = [200, 330, 460, 550, 640][k]; [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (q) { V.push(x + a * q[0], y + h * q[1], z + b * q[0]); UV.push((q[0] + 1) / 2, 1 - (q[1] < 0 ? y1 : y0) / 640); }); I.push(n, n + 1, n + 2, n, n + 2, n + 3);
    }
    for (i = 0; i < 5; i++) [-1, 1].forEach(function (q) { put(q * 7.44, 1.75, 30.4 + i * 9, 1.55, 0.31, -q * PI / 2, 0); });
    for (i = 0; i < 10; i++) [-1, 1].forEach(function (q) { var z = 26.6 + i * 4.5; put(q * 2.87, 1.9, z, 0.62 * 0.42, 0.42 * 0.055, q * PI / 2, 3); put(q * 2.7, 1.9, z - 0.18, 0.12, 0.0105, PI, 3); });
    [30.5, 46, 61.6].forEach(function (z) { [-1, 1].forEach(function (q) { put(q * 3.45, 2.85, z + 0.02, 0.8, 0.1, 0, q > 0 ? 1 : 2); put(q * 3.45, 2.85, z - 0.02, 0.8, 0.1, PI, q > 0 ? 1 : 2); }); });
    put(0, 5.86, 18.97, 1.1, 0.14, PI, 1); put(0, 5.56, 18.97, 1.1, 0.14, PI, 2); put(0, 5.86, 6.75, 1.1, 0.097, 0, 4); put(0, 3.7, 22.68, 1.5, 0.132, 0, 4); put(-5.97, 5.0, 12.9, 1.3, 0.254, PI / 2, 0);
    g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(V, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(UV, 2)); g.setIndex(I); var tx = new T.CanvasTexture(cv); tx.anisotropy = 8; if (T.SRGBColorSpace) tx.colorSpace = T.SRGBColorSpace; m = new T.MeshBasicMaterial({ map: tx, side: T.DoubleSide, color: 0xb4b4ac, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); sign = new T.Mesh(g, m); r.root.add(sign); sign.updateMatrixWorld(true);
  }

  // ------------------------------------------------------------------ the train: three copies of the car under the mezzanine, on one track or the other
  function build(r) {
    cars = [-1, 0, 1].map(function (i) { return { i: i, g: ['car', 'shut', 'dl', 'dr'].map(function (n) { var g = r.parts[n].g.clone(); g.matrixAutoUpdate = false; g.visible = false; r.root.add(g); return g; }), b: null }; });
    cars.forEach(function (c) { c.b = RP.W.addBox({ x: r.x, z: r.z, y0: r.fl - 1, y1: r.fl + 2.5, hx: 1.35, hz: 7.5, yaw: r.yaw, mat: 'metal', kind: 'train', room: 'subway', live: true }); c.b.off = true; r.boxes.push(c.b); }); r.parts.blur.g.matrixAutoUpdate = false;
  }
  function lay(r, k, z, open) {
    var yaw = k > 0 ? PI : 0, x = k * TX; cars.forEach(function (c) {
      var at = z + c.i * GAP, on = at > 2 && at < 88, w = r.at(x, 0, at); c.g.forEach(function (g, j) { g.visible = on; if (!on) return; var o = j > 1 ? (j === 2 ? -1 : 1) * open * 0.6 : 0; g.matrix.makeRotationY(yaw); g.matrix.setPosition(x, 0, at + (yaw ? -o : o)); g.updateMatrixWorld(true); }); c.b.off = !on; if (on) RP.W.shift(c.b, w.x, w.z, r.yaw, r.fl - 1, r.fl + 2.5);
    });
  }
  function trains(r, dt) {
    var p = P(), q = p && r.loc(p.pos.x, p.pos.z), z, u, k; if (!run) run = { k: 1, t: IN + STAY + IN, v: 0 };
    run.t += dt; k = run.k; if (run.t > IN * 2 + STAY + WAIT) { run = { k: -k, t: 0, v: 1, horn: 0 }; k = run.k; }
    if (run.t < IN) { u = 1 - run.t / IN; z = ZC - k * D * u * u; run.v = u; } else if (run.t < IN + STAY) { z = ZC; run.v = 0; } else if (run.t < IN * 2 + STAY) { u = (run.t - IN - STAY) / IN; z = ZC + k * D * u * u; run.v = u; } else { z = 999; run.v = 0; }
    u = run.t - IN; run.open = smooth(u / 0.9) * smooth((STAY - 1.4 - u) / 0.9); if (run.open > 0 && !run.rang) { run.rang = 1; play('bell', 0.25, r.at(k * 4.5, 1.6, ZC)); } lay(r, k, z, run.open); run.z = z;
    if (hurt > 0) hurt -= dt; if (q && hurt <= 0 && run.v > 0.12 && p.alive && p.pos.y < r.fl - 0.4 && q.x * k > 4.3 && Math.abs(q.z - z) < GAP * 1.5 + 1) { hurt = 1.5; p.takeDamage(45, { dir: new THREE.Vector3(r.s * k, 0.3, r.c * k).normalize(), force: 4, vehicle: true }); }
  }
  function noise(r) {
    var A = RP.Audio, on = trip || run && run.z < 200 && RP.Rooms.here === r, w = trip ? P().pos : r.at(run ? run.k * TX : 0, 0.5, run ? Math.max(20, Math.min(68, run.z)) : 40), v = trip ? 0.7 : run ? run.v : 0;
    if (!on) { if (rail) { rail.stop(0.8); rail = null; } return; } if (!rail && A.loop && (!RP.PlaceSound || !RP.PlaceSound.ready || RP.PlaceSound.ready('train.bridge'))) rail = A.loop('train.bridge', { pos: w, gain: 0.8, bus: 'amb', ref: 9, roll: 1.2, rev: 0.7, fade: 0.6 });
    if (rail) { rail.at(w.x, w.y, w.z); if (rail.gain) rail.gain(0.08 + 0.9 * v, 0.2); } if ((trip || v > 0.3 && P() && r.loc(P().pos.x, P().pos.z).z > 22) && RP.Cam.shakeK < 0.06) RP.Cam.shake(trip ? 0.012 : 0.01 * v);
  }

  // ------------------------------------------------------------------ where to: a list, the way the other lists of the game look
  function goes(k) { var s = U.now; return !s ? [] : U.stops().filter(function (q) { return q !== s && (k > 0 ? q.z < s.z : q.z >= s.z) && q.lines.some(function (l) { return s.lines.indexOf(l) >= 0; }); }).sort(function (a, b) { return k > 0 ? b.z - a.z : a.z - b.z; }); }
  U.goes = goes;
  function esc(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
  function page() {
    if (screen) return; screen = document.createElement('div'); screen.className = 'screen dress'; screen.id = 'subway'; screen.hidden = true; screen.innerHTML = '<div class="sheet"><p id="subWho" data-noi18n></p><h2 id="subWay" data-noi18n></h2><div id="subRows" class="wrows" data-noi18n></div><div class="row"><button type="button" class="btn" id="subDone" data-noi18n></button></div></div>'; document.getElementById('wardrobe').parentNode.appendChild(screen);
    screen.addEventListener('click', function (e) { var b = e.target.closest('button'), s; if (!b) return; if (b.id === 'subDone') return shut(); s = U.stops()[+b.getAttribute('data-s')]; if (s) { shut(); U.ride(s); } });
  }
  function shut() { RP.Game.keep(); RP.Game.pause(false); }
  function ask(k) {
    page(); side = k; var $ = function (i) { return document.getElementById(i); }, L = goes(k), g = RP.Gps && RP.Gps.goal, s = U.now, best = null, bd = g ? Math.hypot(g.x - s.x, g.z - s.z) - 150 : 0, all = U.stops(); if (g) L.forEach(function (q) { var d = Math.hypot(g.x - q.x, g.z - q.z); if (d < bd) { bd = d; best = q; } });
    function row(q, i) { return '<button type="button" class="pick" data-s="' + all.indexOf(q) + '">' + q.lines.filter(function (l) { return s.lines.indexOf(l) >= 0; }).slice(0, 4).map(function (l) { return '<i style="--c:' + (LINE[l] || '#70757a') + ';margin-inline-end:4px"></i>'; }).join('') + ' ' + esc(q.name) + '</button>'; }
    $('subWho').textContent = s.name; $('subWay').textContent = t(k > 0 ? 'Uptown' : 'Downtown'); $('subDone').textContent = t('Stay here'); $('subRows').innerHTML = (best ? '<fieldset><legend>' + t('Nearest to your marker') + '</legend>' + row(best) + '</fieldset>' : '') + '<fieldset><legend>' + t('Where to?') + '</legend>' + L.map(row).join('') + '</fieldset>';
    G.paused = true; RP.Game.sound(); RP.Game.unlock(); RP.Menu.show('subway'); var b = $('subRows').querySelector('button'); if (b) b.focus({ preventScroll: true });
  }
  U.ride = function (s) {
    if (!U.now || trip || RP.Rooms.here !== room) return false; var q = room.points.ride; trip = { to: s, t: 0, from: U.now }; RP.HUD.fade(function () { var p = P(); p.pos.set(q.x, q.y, q.z); p.vel.set(0, 0, 0); p.yaw = q.yaw; p.ppos = null; p.fallStart = q.y; RP.Cam.reset(p); RP.emit('sub', RP.t('Next stop') + ': ' + s.name, 4); }); return true;
  };
  function arrive() {
    var T = trip, s, w, K = RP.Police; if (!T || T.done) return; T.done = true; s = T.to; w = s.ways[0]; var near_ = RP.Gps && RP.Gps.goal; if (near_) s.ways.forEach(function (q) { if (Math.hypot(q[0] - near_.x, q[1] - near_.z) < Math.hypot(w[0] - near_.x, w[1] - near_.z)) w = q; });
    if (K && K.level > 0) { if (K.level < 3) K.clear(); else K.hid += 45; } RP.Clock.set((RP.Clock.h + (3 + Math.hypot(s.x - T.from.x, s.z - T.from.z) / 450) / 60) % 24); U.now = null;
    return RP.Game.go({ x: w[0] - Math.sin(w[2]) * 3.2, y: 0.15, z: w[1] - Math.cos(w[2]) * 3.2, yaw: w[2] + PI, then: function () { trip = null; seek = { x: w[0], z: w[1], n: 0 }; look(); } });
  }
  // the stairs one comes up by are put there with their street, a moment after it: until then, look again
  function look() {
    var p = P(), v = U.way(seek, 120), h; if (!v && ++seek.n < 90) return; h = v || RP.Roads.snap(seek.x, seek.z) || seek; seek = null;
    p.pos.set(h.x, RP.W.ground(h.x, h.z, 1.8).y, h.z); p.vel.set(0, 0, 0); p.yaw = h.yaw || 0; p.ppos = null; p.fallStart = p.pos.y; RP.Cam.reset(p);
  }
  U.arrive = arrive;

  // ------------------------------------------------------------------ the room
  room = RP.Rooms.add({
    id: 'subway', at: { x: 0, z: 0, yaw: 0 }, lift: HIGH, noWall: true, a: 1, b: 0.8, lazy: function () { return false; },
    // the two stairs, foot to top (flight() in tools/rooms/rooms/subway.py): platform to mezzanine, mezzanine to street
    flights: [{ line: [[0, 24.5], [0, 18.8]], y: [0, 3.15] }, { line: [[0, 6.85], [0, 1.15]], y: [3.15, 6.3] }],
    use: function (r) {
      var p = r.points; ids = []; build(r); hang(r); function use(id, u) { u.id = 'subway.' + id; ids.push(u.id); RP.Use.add(u); }
      bars = [RP.W.addBox({ x: r.at(0, 0, GATE).x, z: r.at(0, 0, GATE).z, y0: r.fl + 3.15, y1: r.fl + 4.13, hx: 2.0, hz: 0.09, yaw: r.yaw, mat: 'metal', kind: 'gate', room: 'subway', live: true })]; r.boxes.push(bars[0]);
      use('up', { at: p.up, r: 1.7, rank: 2, get label() { return RP.t('Up to the street'); }, fn: up });
      use('pay', { at: p.gate, r: 1.8, get label() { return RP.t('Through the turnstile') + ' · $' + FARE; }, when: function () { return !paid && r.loc(P().pos.x, P().pos.z).z < GATE; }, fn: function () { if (!RP.Cash.pay(FARE, 'subway')) return; paid = true; bars[0].off = true; RP.W.navStale = true; play('ui.click', 0.5); } });
      [1, -1].forEach(function (k) { use(k > 0 ? 'uptown' : 'downtown', { at: r.at(k * 3.7, 0, ZC), r: 24, rank: 1, get label() { return RP.t(k > 0 ? 'Get on: uptown' : 'Get on: downtown'); }, when: function () {
        if (!run || run.k !== k || run.open < 0.5 || trip || !goes(k).length) return false; var q = r.loc(P().pos.x, P().pos.z), z = q.z - ZC, m; if (q.x * k < 3.1 || q.x * k > 4.5) return false; m = z - Math.round(z / GAP) * GAP; return Math.abs(z) < GAP * 1.5 && [-4.9, 0, 4.9].some(function (d) { return Math.abs(m - d) < 1.3; }); }, fn: function () { ask(k); } }); });
      use('off', { at: p.ride, r: 9, rank: 3, get label() { return RP.t('Get off at') + ' ' + (trip ? trip.to.name : ''); }, when: function () { return !!trip && !trip.done && trip.t > 4; }, fn: arrive });
      use('climb', { at: r.at(0, -1.1, ZC), r: 40, get label() { return RP.t('Climb back up'); }, when: function () { return !trip && P().pos.y < r.fl - 0.6; }, fn: function () { var q = r.loc(P().pos.x, P().pos.z), w = r.at(q.x > 0 ? 3.4 : -3.4, 0, Math.max(20, Math.min(68, q.z))); P().pos.set(w.x, w.y, w.z); P().vel.set(0, 0, 0); } });
    },
    leave: function () { ids.forEach(RP.Use.del); cars = []; run = null; bars = []; home(); if (rail) { rail.stop(0.3); rail = null; } if (sign) { sign.geometry.dispose(); sign.material.map.dispose(); sign.material.dispose(); sign = null; } },
    step: function (r, dt) {
      if (!cars.length) return; var p = P(), here = RP.Rooms.here === r, q = p && r.loc(p.pos.x, p.pos.z); if (here && !folk.length) seat(r); else if (!here && folk.length) home();
      if (!here && !trip) { return; } trains(r, dt);
      if (trip) { trip.t += dt; var g = r.parts.blur.g, u = (trip.s = (trip.s || 0) + dt * 13 * smooth(trip.t / 3)) % 5; g.matrix.makeTranslation(0, 0, CZ - u); g.updateMatrixWorld(true); if (trip.t > RIDE && !trip.done) arrive(); return; }
      if (!here || !q || p.pos.y < r.fl + 2.4) { was = null; return; }
      // the turnstiles turn by themselves for whoever leaves; over them without paying is seen
      if (bars[0]) { var off = paid || q.z > GATE + 0.1; if (bars[0].off !== off && Math.abs(q.z - GATE) > 0.5) { bars[0].off = off; RP.W.navStale = true; } }
      if (was != null && was < GATE && q.z >= GATE && !paid && Math.abs(q.x) < 5.9) { RP.emit('sub', RP.t('Station agent') + ': ' + RP.t('Hey! That is three dollars!'), 3); if (RP.Police && RP.Police.level < 1) RP.Police.report({ level: 1, x: U.out.x, z: U.out.z, clothes: p.clothes }); }
      if (was != null && was > GATE && q.z <= GATE) paid = false; was = q.z;
    },
    frame: function (r) { var d = !(RP.night > 0.5); r.parts['sky.day'].show(d); r.parts['sky.dark'].show(!d); r.tb = d ? 0.8 : 0.12; if (cars.length) noise(r); }
  });
  function seat(r) {
    if (!RP.Crowd || RP.Crowd.ready && !RP.Crowd.ready()) return;
    [['agent', 'stand'], ['w0', 'text'], ['w1', 'stand'], ['w2', 'stand'], ['w3', 'text'], ['s0', 'sit'], ['s1', 'sit'], ['seat0', 'sit'], ['seat1', 'sit'], ['seat2', 'sit']].forEach(function (n) { var q = r.points[n[0]], h = q && RP.Crowd.add({ x: q.x, y: q.y, z: q.z, yaw: q.yaw, act: n[1], speed: 0, kind: 'guest', brolly: false, carry: null }); if (h) folk.push(h); });
  }
  function home() { folk.forEach(function (h) { RP.Crowd.remove(h); }); folk = []; }

  // ------------------------------------------------------------------ the ways down, all over town
  RP.sys.add('subway', { order: 72,
    clear: function () { folk = []; near = null; trip = null; seek = null; },
    start: function () { var p = P(); lost = !!p && p.pos.y > HIGH - 5; },   // (saved down here: the station isn't, so back to the stairs you came down)
    frame: function () {
      var p = P(), o; if (!p || G.loading) return; if (seek) look(); if (lost) { lost = false; o = RP.part('subway', { out: null }).out || [172, 866, PI]; RP.Game.go({ x: o[0], y: 0.15, z: o[1], yaw: o[2] }); return; }
      if (!RP.Use.all['subway.in']) RP.Use.add({ id: 'subway.in', at: { x: 0, y: -99, z: 0 }, r: 2.2, get label() { return RP.t('Down to the subway') + (near && near.name ? ' · ' + near.name : ''); }, when: function () { return !!near && !p.vehicle && !P().vehicle && !RP.Run.cur && !(RP.Story && RP.Story.now); }, fn: function () { if (near) U.down(near); } });
      if (--tick > 0) return; tick = 10; near = p.vehicle || p.pos.y > 12 ? null : U.way(p.pos); o = RP.Use.all['subway.in'].at; if (near) { o.x = near.x; o.y = p.pos.y; o.z = near.z; } else o.y = -99;
    } });
})();
