/*
 * The city's own sound (RP.CitySound): what New York does when nothing is happening. Real recordings of the city, chosen by where
 * you stand, the hour and the weather, in three layers:
 *   beds    long pieces that go round (crowd, avenue, street, calm, night, park, birds, river, rain, a station, a hall, a bar): BEDS
 *           says how loud each one is just now. Only what can be heard is loaded, and what has been silent for a while is let go
 *   events  a horn two blocks off, a siren, a garbage truck, pigeons, a train under the pavement: EVENTS, placed round you and rare
 *   things  the air conditioner, the vent and the grating you walk past (from the map's own props)
 * Indoors it is heard through the walls: quieter and dull. While shots are fired it steps back (RP.Audio.dip) and people go quiet.
 * It works out its mix three times a second and costs next to nothing in between. RP.CitySound.now shows the mix, for tests.
 */
(function () {
  'use strict';
  var A = RP.Audio, S = RP.CitySound = { now: {}, on: true, events: 0 }, loops = {}, quiet = {}, next = 0, things = [], fear = 0, t = 0, F = null, E = {}, loading = {}, muffle = 1, NYC = [
    // [x, z, how far it reaches, how many people, how much traffic]: districts by their middle, the strongest wins; anywhere else is OTHER
    [0, 0, 520, 1, 1], [500, 500, 900, 0.75, 1], [900, 236, 380, 0.8, 0.9], [560, -400, 800, 0.7, 0.95], [-250, 950, 420, 0.8, 0.95], [28, 3070, 800, 0.6, 0.45], [700, 3100, 700, 0.7, 0.55], [600, 3900, 600, 0.75, 0.6], [1353, 4659, 420, 0.85, 0.6],
    [900, 5700, 700, 0.55, 0.5], [2648, 5463, 500, 0.4, 0.3], [3630, 3485, 900, 0.4, 0.3], [-700, 1700, 700, 0.45, 0.6], [1700, 2900, 700, 0.6, 0.5]], OTHER = [0.35, 0.55];
  function sm(a, b, v) { v = (v - a) / (b - a); return v < 0 ? 0 : v > 1 ? 1 : v * v * (3 - 2 * v); }
  // people and cars through the day: hour, share
  var DAY = [[0, 0.3, 0.45], [2, 0.12, 0.25], [4, 0.04, 0.15], [6, 0.2, 0.45], [8, 0.8, 1], [10, 0.8, 0.9], [13, 1, 0.9], [17, 1, 1], [19, 0.95, 0.95], [21, 0.75, 0.75], [24, 0.3, 0.45]];
  function day(h, k) { for (var i = 1; i < DAY.length; i++) if (h <= DAY[i][0]) { var a = DAY[i - 1], b = DAY[i], u = (h - a[0]) / (b[0] - a[0]); return a[k] + (b[k] - a[k]) * u; } return 0.3; }
  // what is round a point: worked out for the ears of whoever stands there
  S.scene = function (x, y, z, o) {
    o = o || o; F = F || {}; var C = RP.City, h = RP.Clock ? RP.Clock.h : 14, W = RP.Weather || {}, i, k, g = 0, w = 0, r = 0, e, C_ = C && C.kind;
    if (C_) for (i = 0; i < 17; i++) { var a = i * 2.4, d = i * 5.2; k = C.kind(x + Math.cos(a) * d, z + Math.sin(a) * d); if (k === 0 || k === 8) r++; else if (k === 4 || k === 5 || k === 11 || k === 12) g++; else if (k === 15) w++; }
    var P = OTHER[0], T = OTHER[1]; for (i = 0; i < NYC.length; i++) { var n = NYC[i], q = 1 - sm(0.45, 1, Math.hypot(x - n[0], z - n[1]) / n[2]); if (q > 0) { P = Math.max(P, OTHER[0] + (n[3] - OTHER[0]) * q); T = Math.max(T, OTHER[1] + (n[4] - OTHER[1]) * q); } }
    F.h = h; F.dark = RP.night != null ? RP.night : (h < 6 || h > 20 ? 1 : 0); F.rain = W.rain || 0; F.green = g / 17; F.road = Math.min(1, r / 6);
    F.inPark = F.green > 0.55 && x > -300 && x < 640 && z < -1120 && z > -5320 ? 1 : F.green > 0.6 ? 0.7 : 0;
    // the rivers: the island's edges are roughly here; the harbour is south of the Battery
    F.water = Math.max(w > 4 ? 0.35 : 0, C && C.shore ? C.shore(x, z) : Math.max(1 - Math.abs(x - (z < 1200 ? -1420 : -1150 + (z - 1200) * 0.17)) / 160, z > 6400 ? 1 - Math.abs(z - 6700) / 260 : 0, 0));
    F.high = sm(18, 90, y); F.room = A.indoor ? (A.place === 'hall' ? 'hall' : 'room') : A.place === 'tunnel' ? 'tunnel' : null; F.car = !!(RP.G && RP.G.player && (RP.G.player.vehicle || RP.G.player.car)); F.solemn = 1 - sm(60, 150, Math.hypot(x - 175, z - 5480));          // (the memorial at the World Trade Center: the city steps back there)
    F.people = P * day(h, 1) * (1 - F.rain * 0.65) * (1 - F.inPark * 0.75) * (1 - fear); F.cars = T * day(h, 2) * (1 - F.inPark * 0.8); S.last = F; return F;
  };
  // how loud each bed is, 0 to 1, from the scene
  var BEDS = S.BEDS = {
    avenue: function (f) { return f.cars * f.road * 1.15 * (1 - f.high * 0.75); }, street: function (f) { return (0.15 + f.cars * 0.75) * (1 - f.inPark * 0.6) * (1 - f.dark * 0.35) * (1 - f.high * 0.3); }, crowd: function (f) { return Math.pow(f.people, 1.4) * 1.1 * (1 - f.high); },
    calm: function (f) { return (0.3 + f.high * 0.35) * (1 - f.dark * 0.6); }, night: function (f) { return f.dark * 0.5 * (1 - f.cars * 0.4); }, park: function (f) { return f.inPark * (0.75 - f.dark * 0.4); }, birds: function (f) { return f.h > 5 && f.h < 19.5 ? (f.inPark * 0.7 + f.green * 0.25) * (f.h < 8.5 ? 1.3 : 0.8) * (1 - f.rain) : 0; },
    river: function (f) { return f.water * 0.9; }, rain: function (f) { return f.rain > 0.02 ? Math.min(1, 0.35 + f.rain) * (1 - f.high * 0.2) : 0; }, downpour: function (f) { return f.rain > 0.6 ? (f.rain - 0.6) * 1.6 : 0; }, wind: function (f) { return f.high * 0.75 + f.water * 0.25; }
  }, INSIDE = { hall: function (f) { return f.room === 'hall' ? 0.2 + 0.7 * day(f.h, 1) : 0; }, platform: function (f) { return f.room === 'tunnel' ? 0.8 : 0; } };
  S.room = null;                                          // a room may ask for a bed of its own: RP.CitySound.room = { bar: 0.7, hvac: 0.4 }
  var OUT = Object.keys(BEDS), IN = Object.keys(INSIDE), ALL = OUT.concat(IN, ['hvac', 'bar', 'play']);
  function set(name, v) {
    var l = loops[name]; if (v < 0.015) { if (l) { l.gain(0, 0.8); quiet[name] = (quiet[name] || 0) + 0.33; if (quiet[name] > 40) { l.stop(0.2); delete loops[name]; quiet[name] = 0; A.free(name); } } return; }
    quiet[name] = 0; if (!A.has(name)) { if (!loading[name]) { loading[name] = 1; A.load([name]).then(function () { loading[name] = 0; }); } return; }
    if (!l) l = loops[name] = A.loop(name, { gain: 0.0001, bus: 'amb', lp: 18000, fade: 1 }); l.gain(v, 0.7); l.lp(muffle > 0.9 ? 18000 : 500 + 5000 * muffle * muffle, 0.3);
  }
  function mix(x, y, z) {
    var f = S.scene(x, y, z), i, k, v, r = S.room, out = f.room === 'tunnel' ? 0 : f.room ? 0.28 : f.car ? 0.5 : 1; muffle = f.room ? 0.25 : f.car ? 0.45 : 1; out *= 1 - f.solemn * 0.7;
    for (i = 0; i < OUT.length; i++) { k = OUT[i]; v = S.on ? BEDS[k](f) * out : 0; if (k === 'rain' && f.car) v *= 1.3; S.now[k] = v; set(k, v); }
    for (i = 0; i < IN.length; i++) { k = IN[i]; v = S.on && !(r && r[k] != null) ? INSIDE[k](f) : 0; if (r && r[k] != null) v = r[k]; S.now[k] = v; set(k, v); }
    for (i = OUT.length + IN.length; i < ALL.length; i++) { k = ALL[i]; v = S.on && f.room && r && r[k] || 0; S.now[k] = v; set(k, v); }
  }

  // ------------------------------------------------------------------ events: name, how many an hour of play (at most), when, [nearest, farthest], loudness, options
  var EVENTS = S.EVENTS = [
    ['horn.far', 130, function (f) { return f.cars * (1 - f.inPark * 0.7); }, 60, 160, 0.55], ['horn', 45, function (f) { return f.cars * f.road; }, 35, 120, 0.4], ['siren.far', 14, function (f) { return 0.4 + f.cars * 0.6; }, 200, 420, 0.8], ['siren.near', 4, function (f) { return f.road * 0.8; }, 90, 200, 0.55],
    ['airbrake', 40, function (f) { return f.cars * f.road; }, 25, 80, 0.28], ['truck', 14, function (f) { return f.h > 23 || f.h < 7 ? 1 : 0.15; }, 40, 120, 0.4], ['motorbike', 10, function (f) { return f.road * 0.8; }, 40, 130, 0.45], ['caralarm', 3, function (f) { return f.dark * 0.8 + 0.2; }, 100, 260, 0.4],
    ['plane', 7, function (f) { return 0.5 + f.inPark * 0.5; }, 400, 700, 0.8], ['heli', 5, function (f) { return 0.4 + f.water * 0.6; }, 250, 500, 0.8], ['dog', 14, function (f) { return f.inPark * 0.9 + (1 - f.cars) * 0.3; }, 30, 90, 0.4], ['bird', 90, function (f) { return f.h > 5 && f.h < 19 ? f.green * (1 - f.rain) : 0; }, 10, 35, 0.2],
    ['pigeon', 26, function (f) { return f.h > 6 && f.h < 19.5 ? (1 - f.inPark * 0.4) * (1 - f.rain) * (1 - f.high) : 0; }, 6, 22, 0.16], ['flap', 18, function (f) { return f.h > 6 && f.h < 19.5 ? 0.6 * (1 - f.rain) : 0; }, 5, 18, 0.15], ['ball', 10, function (f) { return f.court ? 1 : 0; }, 15, 50, 0.14],
    ['thunder', 60, function (f) { return f.rain > 0.75 ? 1 : 0; }, 300, 900, 1]
  ], _p = { x: 0, y: 0, z: 0 }, last = null;
  var under = 60;                                        // seconds to the next train under the street
  function events(x, y, z, dt) {
    var f = F, i, e, a, d; if (!f || !A.has('horn')) return; if (f.room && f.room !== 'room') { trains(f, x, y, z, dt); return; }
    for (i = 0; i < EVENTS.length; i++) {
      e = EVENTS[i]; if (e === last || Math.random() > e[1] / 3600 * e[2](f) * dt) continue; last = e; a = Math.random() * 6.283; d = e[3] + Math.random() * (e[4] - e[3]); _p.x = x + Math.cos(a) * d; _p.z = z + Math.sin(a) * d; _p.y = y + (e[0] === 'plane' || e[0] === 'heli' ? 180 : e[0] === 'flap' || e[0] === 'bird' ? 6 : 2);
      if (A.play(e[0], { pos: _p, gain: e[5] * (f.room ? 0.35 : f.car ? 0.6 : 1), bus: 'amb', ref: Math.max(8, e[3] * 0.7), roll: 0.8, far: 1000, rev: 0.6, prio: 0, wall: false, lp: f.room ? 900 : 0, vary: e[0] === 'horn' ? 0.12 : 0.05 })) S.events++; break;
    }
    trains(f, x, y, z, dt);
  }
  // the subway: felt through the gratings near a station's stairs, and loud on a platform
  function trains(f, x, y, z, dt) {
    under -= dt; if (under > 0) return; under = 50 + Math.random() * 110; var s = f.room === 'tunnel' ? { x: x + 6, y: y - 1, z: z + 18 } : near(x, z, 7, 70); if (!s) { under = 12; return; }
    if (A.play('subway', { pos: s, gain: f.room === 'tunnel' ? 1.1 : 0.5, bus: 'amb', ref: 14, roll: 0.9, far: 300, rev: f.room === 'tunnel' ? 0.8 : 0.1, lp: f.room === 'tunnel' ? 0 : 380, prio: 1, wall: false })) S.events++;
  }
  // the nearest thing of a kind (js/city: props are x, y, z, yaw, v1, v2), looked for in the tile you stand on and the ones beside it
  function near(x, z, kind, reach) {
    var C = RP.City, b = null, bd = reach * reach, seen = null; if (!C || !C.at) return null;
    for (var i = 0; i < 5; i++) { var tl = C.at(x + (i === 1 ? reach : i === 2 ? -reach : 0), z + (i === 3 ? reach : i === 4 ? -reach : 0)); if (!tl || tl === seen || !tl.props) continue; seen = tl; var p = tl.props[kind]; if (!p) continue; for (var j = 0; j < p.length; j += 6) { var dx = p[j] - x, dz = p[j + 2] - z, d = dx * dx + dz * dz; if (d < bd) { bd = d; b = { x: p[j], y: p[j + 1], z: p[j + 2], d: Math.sqrt(d) }; } } }
    return b;
  }
  S.near = near;
  // the machine you walk past: one hum at most from a vent (19) and one from an air conditioner (20), louder in summer heat than at night
  var HUM = [[19, 14, 0.5, 0.8], [20, 11, 0.4, 1.25]];
  function hums(x, y, z) {
    for (var i = 0; i < 2; i++) {
      var h = HUM[i], q = F.room || F.car ? null : near(x, z, h[0], h[1]), l = things[i]; if (q && Math.abs(q.y - y) > 9) q = null; if (!q) { if (l) { l.stop(0.5); things[i] = null; } continue; }
      if (!A.has('hvac')) { if (!loading.hvac) { loading.hvac = 1; A.load(['hvac']).then(function () { loading.hvac = 0; }); } continue; } if (!l) things[i] = A.loop('hvac', { pos: q, gain: h[2], rate: h[3], bus: 'amb', ref: 1.6, roll: 1.4, fade: 0.5 }); else l.at(q.x, q.y, q.z);
    }
  }

  S.stop = function () { for (var k in loops) loops[k].stop(0.2); loops = {}; things.forEach(function (l) { if (l) l.stop(0.2); }); things = []; };
  S.tick = function (x, y, z, dt) { fear = Math.max(0, fear - dt / 25); mix(x, y, z); events(x, y, z, dt); hums(x, y, z); };       // (three times a second)
  S.fright = function (k) { fear = Math.min(1, Math.max(fear, k)); };
  RP.sys.add('citysound', {
    order: 91, init: function () { RP.on('heat', function (l) { if (l > 1) S.fright(0.35); }); RP.on('crime', function (c) { if (c && /shot|gun|fire|explo/.test(c.kind || c)) S.fright(0.8); }); },
    clear: function () { S.room = null; fear = 0; under = 40; },
    frame: function (dt, sdt, on) { if (!on || !A.ok || !A.ready) return; t += dt; if (t < 0.33) return; var p = RP.R.camera.position, d = t; t = 0; S.tick(p.x, p.y, p.z, d); }
  });
})();
