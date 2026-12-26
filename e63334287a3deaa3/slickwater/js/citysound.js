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
    [900, 5700, 700, 0.55, 0.5], [-700, 1700, 700, 0.45, 0.6], [1700, 2900, 700, 0.6, 0.5]], OTHER = [0.35, 0.55];
  function sm(a, b, v) { v = (v - a) / (b - a); return v < 0 ? 0 : v > 1 ? 1 : v * v * (3 - 2 * v); }
  // people and cars through the day: hour, share
  var DAY = [[0, 0.3, 0.45], [2, 0.12, 0.25], [4, 0.04, 0.15], [6, 0.2, 0.45], [8, 0.8, 1], [10, 0.8, 0.9], [13, 1, 0.9], [17, 1, 1], [19, 0.95, 0.95], [21, 0.75, 0.75], [24, 0.3, 0.45]];
  function day(h, k) { for (var i = 1; i < DAY.length; i++) if (h <= DAY[i][0]) { var a = DAY[i - 1], b = DAY[i], u = (h - a[0]) / (b[0] - a[0]); return a[k] + (b[k] - a[k]) * u; } return 0.3; }
  // what is round a point: worked out for the ears of whoever stands there
  var _dk = { x: 0, y: 0, z: 0, yaw: 0 };
  S.scene = function (x, y, z, o) {
    o = o || o; F = F || {}; var C = RP.City, h = RP.Clock ? RP.Clock.h : 14, W = RP.Weather || {}, i, k, g = 0, w = 0, r = 0, e, C_ = C && C.kind;
    if (C_) for (i = 0; i < 17; i++) { var a = i * 2.4, d = i * 5.2; k = C.kind(x + Math.cos(a) * d, z + Math.sin(a) * d); if (k === 0 || k === 8) r++; else if (k === 4 || k === 5 || k === 11 || k === 12) g++; else if (k === 15) w++; }
    F.trees = Math.max(g / 17 * 0.8, trees(x, z));
    var P = OTHER[0], T = OTHER[1]; for (i = 0; i < NYC.length; i++) { var n = NYC[i], q = 1 - sm(0.45, 1, Math.hypot(x - n[0], z - n[1]) / n[2]); if (q > 0) { P = Math.max(P, OTHER[0] + (n[3] - OTHER[0]) * q); T = Math.max(T, OTHER[1] + (n[4] - OTHER[1]) * q); } }
    var R = RP.Roads, L = R && R.near ? R.near(x, z, 26) : null, wide = 0; if (L) for (i = 0; i < L.length; i++) if (L[i].e.w > wide) wide = L[i].e.w; F.ave = L ? sm(9, 17, wide) : 0.6;                // an avenue, or a side street between two of them
    // whose streets these are: AIR, by the names of js/gps.js; the day of the week; and what follows from both
    var zn = RP.Gps && RP.Gps.zone ? RP.Gps.zone(x, z) : '', B = AIR[zn], rest = RP.Traffic && RP.Traffic.rest ? RP.Traffic.rest() : 0, deck = null; F.zone = zn; F.air = B ? B[0] : null; F.rest = rest;
    if (L) for (i = 0; i < L.length; i++) if (L[i].e.deck && /brooklyn/i.test(L[i].e.deck.style || L[i].e.deck.name || '')) deck = L[i]; F.cables = 0; if (deck) { R.at(deck.e, deck.s, 0, _dk); if (y > _dk.y) F.cables = sm(434, 500, deck.s) * (1 - sm(1497, 1563, deck.s)); }      // (over the deck, and where the cables are: from one anchorage to the other)
    var work = rest ? 0 : hump(h, 8.4, 1.5) + hump(h, 12.9, 1.3) * 0.7 + hump(h, 17.6, 1.5); F.shoes = F.air === 'bankers' ? Math.min(1, work) : F.air === 'office' ? Math.min(1, work) * 0.7 : 0; F.lunch = F.air === 'office' && !rest ? hump(h, 13, 1.7) : 0;
    F.market = F.air === 'china' ? B[1] * (h > 6 && h < 19.5 ? sm(6, 7.6, h) * (1 - sm(17.5, 19.5, h)) * (h < 13 ? 1 : 0.75) : 0) : 0; F.kitchen = F.air === 'china' ? sm(10.5, 12, h) * (1 - sm(22, 23.8, h)) * (h > 17 ? 1 : 0.55) : 0;
    if (F.air === 'bankers') { var idle = rest === 2 ? 0.1 : rest ? 0.25 : h > 20 || h < 6 ? 0.45 : 1; P *= idle; T *= rest ? 0.3 : h > 21 || h < 5 ? 0.6 : 1; } else if (F.air === 'office' && rest) P *= 0.6;
    var late = F.air === 'les' || F.air === 'village' ? (h > 19 ? sm(19, 21.5, h) : h < 3.8 ? 1 - sm(F.air === 'les' ? 2.4 : 0.8, F.air === 'les' ? 3.8 : 2, h) : 0) * (rest === 1 || RP.Clock && RP.Clock.day % 7 === 5 ? 1 : 0.6) : 0;      // people out for the evening
    F.dawn = h > 4.6 && h < 8 ? sm(4.6, 5.4, h) * (1 - sm(6.8, 8, h)) : 0; F.h = h; F.dark = RP.night != null ? RP.night : (h < 6 || h > 20 ? 1 : 0); F.rain = W.rain || 0; F.green = g / 17; F.road = Math.min(1, r / 6);
    F.inPark = F.green > 0.55 && x > -300 && x < 640 && z < -1120 && z > -5320 ? 1 : F.green > 0.6 ? 0.7 : 0;
    // the rivers and the harbour: how near is water that isn't a pond (js/sea.js says what is land)
    var N = RP.Sea && RP.Sea.land, near_ = 0; if (N) for (i = 0; i < 24 && near_ < 1; i++) { var u = i % 8 * 0.785, l = i < 8 ? 28 : i < 16 ? 75 : 140; if (!N(x + Math.cos(u) * l, z + Math.sin(u) * l)) near_ = i < 8 ? 1 : i < 16 ? 0.6 : 0.25; if (near_ && i % 8 === 7) break; }
    F.water = Math.max(w > 4 ? 0.35 : 0, near_);
    // the highway along the river
    F.drive = 0; if (R && R.near && (F.water > 0.1 || x > 1500 || x < -900)) { L = R.near(x, z, 110); for (i = 0; i < L.length; i++) if (ROAD.test(L[i].e.name || '')) F.drive = Math.max(F.drive, 1 - sm(12, 110, Math.sqrt(L[i].d2))); F.drive *= (0.35 + 0.65 * Math.min(1, day(h, 2))) * (A.deck(x, y, z) ? 0.6 : 1); }      // (under it one hears the cars themselves: js/signature.js)
    F.canal = 0; if (L) for (i = 0; i < L.length; i++) if (/^Canal St/.test(L[i].e.name || '')) F.canal = 1; if (F.canal) { F.market *= 0.3; F.kitchen *= 0.4; }      // (lorries for the tunnel, not fish on ice: the market is round the corner)
    var In = RP.Rooms && RP.Rooms.here; if (In && In.def.lift && !UPSTAIRS.test(In.id)) y -= In.def.lift;      // (a room of the ground floor that is kept far above the roofs: no wind up there)
    F.deck = upThere(x, y, z); F.high = sm(18, 90, y); F.x = x; F.z = z; sign(F); if (F.sign && F.inPark < 0.5) { P *= F.sign.k[0]; T *= F.sign.k[1]; } F.under = A.under(x, y, z) ? 1 : 0; if (F.cables) P = 0; F.kind = A.indoor || y < -4 ? S.known(x, y, z) : null; F.room = F.kind === 'station' && !(A.indoor && room && room.quiet) ? 'tunnel' : A.indoor ? (F.kind && F.kind !== 'room' || !F.kind && A.place === 'hall' ? 'hall' : 'room') : A.place === 'tunnel' ? 'tunnel' : null; F.car = !!(RP.G && RP.G.player && (RP.G.player.vehicle || RP.G.player.car)); F.solemn = 1 - sm(75, 150, Math.hypot(x - 458, z - 5628));          // (the memorial at the World Trade Center: the city steps back there)
    F.show = show(x, z, h); F.people = Math.max(P * day(h, 1), late * 0.62, F.show * 1.2) * (1 - F.rain * 0.65) * (1 - F.inPark * 0.75) * (1 - fear); F.cars = T * day(h, 2) * (1 - F.inPark * 0.8); S.last = F; return F;
  };
  // up on the High Line: the street is nine metres down, behind the edge of the deck
  var UPSTAIRS = /^(office|penthouse|quiet|liftcar|clock|stacks)$/;
  function upThere(x, y, z) { var M = RP.Landmarks && RP.Landmarks.highLine, i, a, b, u, v, t; if (!M || y < 6 || y > 16 || x > -600) return 0; for (i = 0; i + 1 < M.length; i++) { a = M[i]; b = M[i + 1]; u = b[0] - a[0]; v = b[1] - a[1]; t = Math.max(0, Math.min(1, ((x - a[0]) * u + (z - a[1]) * v) / (u * u + v * v || 1))); if (Math.hypot(a[0] + u * t - x, a[1] + v * t - z) < (a[2] || 4) + 1.5) return 1; } return 0; }
  // how many trees stand round a point, 0 to 1 (a street with one every eight metres on both sides): the real ones (t.props[0]: x, y, z ... six numbers a tree), counted once a tile in squares of 16 m
  var grids = new WeakMap();
  function grid(t) {
    var A = t.props && t.props[0], q = grids.get(t); if (!A) return null; if (q && q.n === A.length) return q.g; q = { n: A.length, g: new Uint8Array(256) };
    for (var i = 0; i < A.length; i += 6) { var a = Math.floor((A[i] - t.x0) / 16), b = Math.floor((A[i + 2] - t.z0) / 16); if (a >= 0 && b >= 0 && a < 16 && b < 16 && q.g[b * 16 + a] < 255) q.g[b * 16 + a]++; }
    if (RP.City.trees) RP.City.trees(t.x0, t.z0, t.x0 + 256, t.z0 + 256, true, function (k, x, z) { var a = Math.floor((x - t.x0) / 16), b = Math.floor((z - t.z0) / 16), i = b * 16 + a; if (a >= 0 && b >= 0 && a < 16 && b < 16 && q.g[i] < 255) q.g[i]++; });      // (those on a park's own ground)
    grids.set(t, q); return q.g;
  }
  function trees(x, z) {
    var C = RP.City && RP.City.tiles, k, n = 0; if (!C) return 0;
    for (k in C) { var t = C[k]; if (!t || t.x0 > x + 48 || t.x0 + 256 < x - 48 || t.z0 > z + 48 || t.z0 + 256 < z - 48) continue; var g = grid(t); if (!g) continue;
      var a0 = Math.max(0, Math.floor((x - 48 - t.x0) / 16)), a1 = Math.min(15, Math.floor((x + 48 - t.x0) / 16)), b0 = Math.max(0, Math.floor((z - 48 - t.z0) / 16)), b1 = Math.min(15, Math.floor((z + 48 - t.z0) / 16));
      for (var b = b0; b <= b1; b++) for (var a = a0; a <= a1; a++) if (g[b * 16 + a]) n += g[b * 16 + a] * (1 - sm(12, 48, Math.hypot(t.x0 + a * 16 + 8 - x, t.z0 + b * 16 + 8 - z))); }
    return Math.min(1, n / 14);
  }
  // leaves in the wind (js/weather.js): made here from noise, no recording; one gust after another, left and right not quite together
  var leaf = null;
  function leaves(f, out, dt) {
    var W = RP.Weather, w = W && W.wind ? Math.hypot(W.wind[0], W.wind[1]) : 1.3, v = S.on && A.ok ? f.trees * Math.min(1, 0.22 + w * 0.15) * (1 - f.high) * out : 0; S.now.leaves = v; if (!leaf && v < 0.02) return; var c = A.ctx, t = c.currentTime, i;
    if (!leaf) {
      var g = c.createGain(), N = c.createBuffer(1, c.sampleRate * 3, c.sampleRate), d = N.getChannelData(0); for (i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; leaf = { g: g, s: [], next: 0, quiet: 0 }; g.gain.value = 0; g.connect(A.bus.amb);
      [[0.83, -0.7], [1, 0.7], [1.19, -0.4], [0.71, 0.4]].forEach(function (q) { var s = c.createBufferSource(), h = c.createBiquadFilter(), l = c.createBiquadFilter(), m = c.createGain(), p = c.createStereoPanner ? c.createStereoPanner() : c.createGain(); s.buffer = N; s.loop = true; s.playbackRate.value = q[0]; h.type = 'highpass'; h.frequency.value = 1500; l.type = 'lowpass'; l.frequency.value = 5200; m.gain.value = 0.4; if (p.pan) p.pan.value = q[1]; s.connect(h); h.connect(l); l.connect(m); m.connect(p); p.connect(g); s.start(0, Math.random() * 2.5); leaf.s.push({ s: s, l: l, m: m }); });
    }
    leaf.g.gain.setTargetAtTime(v * 0.052, t, 0.8); leaf.quiet = v < 0.02 ? leaf.quiet + dt : 0; if (leaf.quiet > 20) { still(); return; }
    if ((leaf.next -= dt) <= 0) { var up = Math.random(), T = 0.7 + Math.random() * 1.6; leaf.next = T * 1.5; leaf.s.forEach(function (q, i) { var u = Math.max(0.08, up * up * (0.75 + Math.random() * 0.5)); q.m.gain.setTargetAtTime(0.25 + u * 0.75, t + (i % 2) * 0.25, T * 0.5); q.l.frequency.setTargetAtTime((muffle > 0.9 ? 3600 + u * 3600 : 900), t + (i % 2) * 0.25, T * 0.5); }); }
  }
  S.leaf = function () { return leaf && leaf.g; };      // (for tests/leaves.js: the leaves alone)
  function still() { if (leaf) { leaf.s.forEach(function (q) { try { q.s.stop(); } catch (e) {} }); leaf.g.disconnect(); leaf = null; } }
  // the theatres, West 44th to 48th between Seventh and Eighth: everybody arrives at once for the curtain at eight and is let out at half past ten; matinees on Wednesday and Saturday; dark on Monday
  function show(x, z, h) {
    if (Math.abs(x + 185.3) < 130 && Math.abs(z - 1041) < 130) { var g = Math.hypot(x + 185.3, z - 1041); return S.game(h) ? Math.max(hump(h, 19.1, 0.9), hump(h, 22.4, 0.55)) * (1 - sm(80, 125, g)) : 0; }      // (Madison Square Garden: in for half past seven, out after ten)
    if (x < -285 || x > 12 || z < -275 || z > 100) return 0; var d = RP.Clock ? RP.Clock.day % 7 : 3, m = 99, i; if (d === 1) return 0; for (i = 0; i < 5; i++) m = Math.min(m, Math.abs(z - 72 + i * 79.3));
    var k = d === 0 ? Math.max(hump(h, 14.7, 0.75), hump(h, 17.6, 0.6)) : Math.max(hump(h, 19.75, 0.8), hump(h, 22.55, 0.6), d === 3 || d === 6 ? Math.max(hump(h, 13.75, 0.7), hump(h, 16.6, 0.6)) * 0.85 : 0); return k * (1 - 0.65 * sm(12, 32, m));
  }
  S.game = function () { var d = RP.Clock ? RP.Clock.day % 7 : 2; return d !== 0 && d !== 3; };      // (something is on at the Garden: every evening but Wednesday and Sunday)
  function hump(h, at, wide) { var d = Math.abs(h - at); return d >= wide ? 0 : 0.5 + 0.5 * Math.cos(Math.PI * d / wide); }
  var ROAD = /F ?D ?R|Franklin D|Henry Hudson|West Side Hwy|West St|Harlem River Dr|South St|^12 Av/i;
  // district -> [whose it is (also which passers-by: js/passers.js), how much of a market]
  var AIR = S.AIR = { 'Chinatown': ['china', 1], 'Little Italy': ['china', 0.35], 'Financial District': ['bankers'], 'Seaport': ['bankers'], 'The Battery': ['bankers'], 'Battery Park City': ['bankers'], 'Civic Center': ['bankers'], 'Midtown': ['office'], 'Midtown East': ['office'], 'Midtown South': ['office'], 'Garment District': ['office'], 'Murray Hill': ['office'], 'Flatiron District': ['office'], 'Hudson Yards': ['office'], 'Theater District': ['times'], "Hell's Kitchen": ['times'],
    'West Village': ['village'], 'Greenwich Village': ['village'], 'SoHo': ['village'], 'Nolita': ['village'], 'Union Square': ['village'], 'Meatpacking District': ['village'], 'Chelsea': ['village'], 'Hudson Square': ['village'], 'Tribeca': ['village'], 'Lower East Side': ['les'], 'East Village': ['les'], 'Alphabet City': ['les'], 'Two Bridges': ['les'], 'Central Park': ['park'], 'Upper East Side': ['uptown'], 'Upper West Side': ['uptown'], 'East Harlem': ['uptown'], 'Gramercy': ['uptown'], 'Kips Bay': ['uptown'] };
  // What tells one neighborhood from the next (tests/soundmap.js: without this twenty of thirty-one were the same street). [people, cars]: more or fewer than its corner of the map has;
  // beds: [background, from hour, to hour, how loud]; now: [sound, times an hour, from, to, how near, how far, loudness].
  var SIGN = S.SIGN = {
    "Hell's Kitchen": { k: [1.2, 1.1], beds: [['bar', 18, 1, 0.34]], now: [['siren.near', 16, 0, 24, 80, 170, 0.5], ['airbrake', 150, 6, 22, 15, 50, 0.4], ['glasses', 160, 17.5, 1, 6, 15, 0.3]] },                                       // (Ninth Avenue's tables, the bus ramps, the firehouse)
    'Hudson Yards': { k: [0.7, 0.8], beds: [['wind', 0, 24, 0.42]], now: [['hammer', 90, 7, 17, 60, 130, 0.6], ['clang.big', 34, 17, 7, 70, 160, 0.35]] },                                                                                        // (towers going up, wind between them, the train yard at night)
    Chelsea: { k: [0.9, 0.7], beds: [['bar', 20, 2, 0.24]], now: [['dog', 90, 7, 20, 12, 40, 0.35], ['bikebell', 60, 9, 21, 8, 25, 0.3], ['step.heel', 130, 20, 4, 5, 15, 0.15], ['glasses', 60, 20, 2, 8, 18, 0.25]] },
    'West Village': { k: [0.8, 0.45], beds: [['birds', 5, 19, 0.4]], now: [['bikebell', 70, 8, 22, 8, 25, 0.3], ['glasses', 40, 11, 1, 7, 16, 0.26], ['bell.small', 8, 9, 19, 90, 180, 0.3]] },
    'Meatpacking District': { k: [1, 0.6], beds: [['shoes', 11, 20, 0.2], ['bar', 21, 4, 0.28]], now: [['rolldown', 40, 5, 12, 25, 60, 0.35], ['step.heel', 260, 19, 4, 4, 14, 0.16]] },
    'Hudson Square': { k: [0.6, 1.3], beds: [], now: [['horn', 170, 7, 21, 25, 80, 0.4], ['truck', 80, 6, 24, 30, 80, 0.4], ['truck', 34, 0, 6, 30, 80, 0.4]] },                                                                                  // (everybody waits for the Holland Tunnel)
    Tribeca: { k: [0.6, 0.4], beds: [['birds', 6, 19, 0.2]], now: [['rolldown', 46, 7, 18, 25, 60, 0.35], ['kids', 40, 12, 17, 30, 60, 0.4], ['drip', 160, 19, 6, 4, 12, 0.22], ['pipe', 14, 19, 6, 20, 45, 0.18]] },
    Midtown: { k: [1.1, 1.15], beds: [], now: [['horn', 90, 7, 21, 20, 70, 0.4], ['siren.near', 10, 0, 24, 90, 180, 0.5], ['truck', 60, 21, 6, 30, 80, 0.35]] }, 'Theater District': { k: [1.2, 0.9], beds: [['bar', 17, 1, 0.2]], now: [['hoof', 40, 10, 24, 14, 30, 0.35]] },
    'Garment District': { k: [0.9, 0.7], beds: [], now: [['rack', 190, 7, 18.5, 6, 24, 0.4], ['rolldown', 50, 7, 20, 20, 55, 0.35], ['truck', 60, 20, 6, 25, 70, 0.4]] },
    'Greenwich Village': { k: [1, 0.6], beds: [['bar', 20, 3, 0.2]], now: [['skate', 40, 11, 23, 10, 30, 0.35], ['chess', 60, 10, 21, 4, 10, 0.3]] }, SoHo: { k: [1.15, 0.5], beds: [['shoes', 10.5, 20, 0.42]], now: [['step.heel', 240, 10, 23, 4, 14, 0.16], ['rolldown', 40, 19, 23.5, 20, 50, 0.4], ['glasses', 70, 19, 1, 8, 18, 0.25]] },
    'Midtown South': { k: [1, 1.1], beds: [], now: [['airbrake', 170, 6, 23, 14, 45, 0.4], ['rack', 70, 8, 18, 8, 28, 0.35], ['backing', 40, 22, 6, 30, 70, 0.35]] }, 'Flatiron District': { k: [1.1, 0.8], beds: [['shoes', 8, 19, 0.28], ['bar', 18, 1, 0.3]], now: [['bikebell', 110, 8, 20, 8, 25, 0.3]] },
    'Union Square': { k: [1.2, 0.8], beds: [['market', 8, 18, 0.5, 'market']], now: [['skate', 170, 10, 24, 6, 26, 0.4], ['chess', 160, 10, 20, 5, 12, 0.3]] },                                                                                  // (the farmers come on Monday, Wednesday, Friday and Saturday)
    'Financial District': { k: [1, 1], beds: [['shoes', 11.5, 14, 0.4]], now: [['hammer', 50, 8, 16, 60, 130, 0.5]] }, 'The Battery': { k: [0.8, 0.6], beds: [['birds', 6, 19, 0.25]], now: [['gull', 200, 5, 21, 15, 60, 0.4], ['halyard', 60, 19, 6, 20, 50, 0.3]] },
    'Battery Park City': { k: [0.8, 0.5], beds: [], now: [['bikebell', 50, 8, 21, 8, 25, 0.28], ['halyard', 80, 0, 24, 15, 45, 0.3]] }, 'Civic Center': { k: [0.9, 1], beds: [], now: [['siren.near', 24, 0, 24, 60, 150, 0.5], ['peal', 5, 12, 15, 60, 90, 0.35], ['flap', 120, 8, 18, 6, 18, 0.18]] },
    'Murray Hill': { k: [0.9, 0.8], beds: [['bar', 19, 3, 0.36]], now: [['dog', 70, 7, 11, 12, 40, 0.35], ['dog', 40, 11, 24, 12, 40, 0.35], ['horn', 80, 11, 20, 30, 90, 0.35]] },                                                                // (the bars of Third Avenue, the queue for the Midtown Tunnel)
    Gramercy: { k: [0.45, 0.35], beds: [['birds', 5, 20, 0.6]], now: [['bell.small', 14, 8, 20, 60, 140, 0.35], ['dog', 34, 18, 24, 20, 55, 0.3]] }, 'Midtown East': { k: [0.8, 1], beds: [], now: [['flag', 160, 0, 24, 10, 30, 0.35], ['hammer', 60, 8, 17, 60, 130, 0.55]] },        // (a hundred and ninety-three flags, and something always being built)
    'East Village': { k: [1.1, 0.7], beds: [['bar', 18, 4, 0.44]], now: [['motorbike', 60, 10, 3, 25, 80, 0.4], ['skate', 60, 11, 24, 8, 28, 0.35], ['glasses', 120, 18, 3, 6, 15, 0.28]] }, Nolita: { k: [1, 0.35], beds: [['bar', 10, 16, 0.26]], now: [['glasses', 210, 8, 22, 5, 14, 0.3], ['bikebell', 60, 8, 22, 8, 22, 0.28], ['rolldown', 60, 21, 24, 15, 45, 0.35], ['peal', 5, 11, 14, 60, 90, 0.3]] },
    'Little Italy': { k: [1, 0.4], beds: [['bar', 11, 24, 0.42]], now: [['glasses', 170, 11, 24, 5, 14, 0.3], ['chair', 60, 11, 24, 6, 16, 0.3]] }, 'Kips Bay': { k: [0.7, 0.8], beds: [], now: [['siren.near', 40, 0, 24, 60, 150, 0.5]] },                    // (Bellevue Hospital)
    Seaport: { k: [0.9, 0.4], beds: [['bar', 17, 23.5, 0.2]], now: [['gull', 150, 5, 21, 15, 60, 0.4], ['creak', 60, 0, 24, 20, 50, 0.35], ['halyard', 120, 0, 24, 15, 45, 0.32]] }, Chinatown: { k: [1.1, 0.6], beds: [], now: [['rolldown', 60, 18, 24, 15, 45, 0.4], ['can', 60, 20, 3, 15, 40, 0.3], ['bikebell', 60, 9, 23, 7, 22, 0.3]] },
    'Lower East Side': { k: [1.1, 0.8], beds: [['bar', 21, 4, 0.26]], now: [['rolldown', 70, 8, 12, 20, 50, 0.4], ['rolldown', 34, 12, 23, 20, 50, 0.4], ['bikebell', 90, 9, 24, 8, 25, 0.3], ['can', 40, 22, 5, 15, 40, 0.3]] }, 'Two Bridges': { k: [0.8, 0.6], beds: [], now: [['ball', 110, 9, 24, 20, 45, 0.4], ['dog', 24, 19, 2, 15, 45, 0.35], ['gull', 40, 6, 19, 30, 80, 0.3]] },
    'Alphabet City': { k: [0.8, 0.5], beds: [['birds', 5, 20, 0.55]], now: [['ball', 60, 10, 21, 25, 50, 0.35], ['motorbike', 50, 19, 3, 25, 80, 0.4], ['dog', 60, 17, 2, 15, 45, 0.35], ['skate', 40, 10, 24, 10, 30, 0.3]] }
  }, PLACE = { rolldown: 1, kids: 1, hoof: 1, chess: 1, 'bell.small': 1, peal: 1, gull: 1, creak: 1, halyard: 1 }, sg = { bar: 0 };      // (PLACE: js/placesound.js looks after their files)
  function within(h, a, b) { return a <= b ? h >= a && h < b : h >= a || h < b; }
  // how loud each of its backgrounds is just now, coming up and going down over half an hour
  function sign(f) { var q = SIGN[f.zone], i, b, h = f.h; for (i in sg) sg[i] = 0; if ((b = show(f.x, f.z, h)) > 0) { sg.lunch = b * 0.6; sg.shoes = b * 0.4; } f.sign = q || null; if (!q) return; for (i = 0; i < q.beds.length; i++) { b = q.beds[i]; if (b[4] === 'market' && !(RP.Clock && { 1: 1, 3: 1, 5: 1, 6: 1 }[RP.Clock.day % 7])) continue; if (b[1] === 0 && b[2] === 24) sg[b[0]] = b[3]; else if (within(h, b[1], b[2])) sg[b[0]] = b[3] * Math.min(1, 0.15 + Math.min((h - b[1] + 24) % 24, (b[2] - h + 24) % 24) * 2); } }
  // rooms people know, by what they are called (RP.Rooms' id, or the name of an indoor zone in RP.W): which echo (RP.Audio SPACE), which background, and what is heard now and then:
  // [clip, how many an hour, how near, how far, loudness]
  var KNOWN = S.KNOWN = [
    // rooms of js/rooms/, by their id (those of js/rooms/corner.js have a number behind it). own: a noise of nearsound.js that comes from one spot
    [/^clock$/, { echo: 'library', bed: { wind: 0.1 }, now: [['clang', 14, 5, 9, 0.12], ['flap', 30, 5, 12, 0.2]], own: 'tower' }],
    [/^stacks$/, { echo: 'library', bed: { hvac: 0.14 }, now: [['page', 160, 4, 14, 0.3], ['door.wood.shut', 8, 14, 24, 0.12]], own: 'rail' }],
    [/^arch$/, { echo: 'station', quiet: true, bed: { hall: 0.34 }, now: [['step.heel', 200, 6, 16, 0.24], ['chime', 10, 25, 45, 0.16]] }], [/^office$/, { echo: 'room', bed: { hvac: 0.24 }, now: [['phone.buzz', 40, 5, 14, 0.22], ['drawer', 50, 4, 10, 0.18], ['page', 60, 4, 10, 0.24], ['lift.ding', 14, 8, 14, 0.2]] }], [/^penthouse$/, { echo: 'room', bed: { wind: 0.16, hvac: 0.05 }, now: [] }],
    [/^pier$/, { echo: 'garage', bed: { river: 0.14, hvac: 0.08 }, now: [['drip', 160, 4, 14, 0.3], ['clang', 14, 8, 16, 0.1], ['pipe', 8, 12, 24, 0.14]] }], [/^seaport$/, { echo: 'concourse', bed: { market: 0.55, hvac: 0.3 }, now: [['till', 60, 4, 12, 0.22], ['case.stone', 90, 4, 12, 0.16], ['glasses', 50, 5, 12, 0.24], ['drip', 60, 3, 9, 0.2]] }],
    [/^gallery$/, { echo: 'concourse', bed: { hvac: 0.12 }, now: [['step.heel', 170, 4, 12, 0.22], ['page', 24, 4, 9, 0.25]] }],
    [/^nine$/, { echo: 'room', bed: { kitchen: 0.42, hvac: 0.12, bar: 0.16 }, now: [['glasses', 150, 3, 8, 0.3], ['till', 26, 4, 7, 0.25], ['chair', 60, 3, 8, 0.28]] }],
    [/^slice\d/, { echo: 'room', bed: { hvac: 0.36, kitchen: 0.12 }, now: [['door.metal', 60, 3, 5, 0.18], ['till', 50, 3, 5, 0.25], ['coins', 30, 3, 5, 0.2]] }], [/^grocer\d/, { echo: 'room', bed: { hvac: 0.5 }, now: [['till', 60, 3, 6, 0.25], ['can', 14, 4, 8, 0.1]], tube: true }],
    [/^laundry\d/, { echo: 'room', bed: { hvac: 0.16 }, now: [['coins', 90, 3, 6, 0.28], ['door.metal', 40, 3, 7, 0.2]], own: 'tumble' }], [/^cafe\d/, { echo: 'room', bed: { bar: 0.34, hvac: 0.1 }, now: [['spray', 80, 3, 5, 0.22], ['glasses', 220, 3, 7, 0.28], ['till', 40, 3, 5, 0.22], ['chair', 60, 3, 7, 0.24]] }],
    [/^(brownstone|parkflat)$/, { echo: 'room', bed: { hvac: 0.035 }, now: [], own: 'mantel' }], [/^parklobby$/, { echo: 'concourse', bed: { hvac: 0.1 }, now: [['lift.ding', 26, 6, 10, 0.22], ['step.heel', 60, 5, 12, 0.18]] }],
    [/^diner$/, { echo: 'room', bed: { bar: 0.3, kitchen: 0.14, hvac: 0.12 }, now: [['glasses', 200, 3, 8, 0.3], ['till', 30, 3, 6, 0.24], ['chair', 40, 3, 8, 0.24]] }], [/^bank$/, { echo: 'concourse', bed: { hvac: 0.14 }, now: [['page', 110, 4, 10, 0.26], ['step.heel', 90, 5, 14, 0.18], ['drawer', 50, 5, 9, 0.18]] }],
    [/^(law|records)$/, { echo: 'room', bed: { hvac: 0.2 }, now: [['page', 120, 4, 10, 0.28], ['drawer', 50, 4, 9, 0.2], ['phone.buzz', 12, 6, 12, 0.25]] }], [/^precinct$/, { echo: 'room', bed: { hvac: 0.24 }, now: [['phone.buzz', 40, 5, 12, 0.26], ['drawer', 60, 4, 10, 0.2], ['crackle', 60, 4, 10, 0.2], ['chair', 50, 4, 10, 0.26]] }],
    [/^loan$/, { echo: 'room', bed: { hvac: 0.07 }, now: [['coins', 20, 3, 6, 0.18]], own: 'mantel' }], [/^jewel$/, { echo: 'room', bed: { hvac: 0.12 }, now: [['drawer', 40, 3, 7, 0.16], ['keys.jingle', 20, 3, 7, 0.14]] }], [/^tower$/, { echo: 'concourse', bed: { hvac: 0.14 }, now: [['lift.ding', 60, 8, 16, 0.24], ['step.heel', 180, 5, 16, 0.2]] }],
    [/^tailor/i, { echo: 'room', bed: { hvac: 0.1 }, now: [['scissors', 200, 3, 8, 0.4], ['clippers', 70, 3, 8, 0.4], ['drawer', 25, 4, 9, 0.18]] }], [/^bodyshop/i, { echo: 'garage', bed: { hvac: 0.22 }, now: [['ratchet', 130, 4, 12, 0.4], ['grinder', 40, 6, 13, 0.4], ['compressor', 26, 8, 14, 0.4], ['clang', 40, 5, 13, 0.2]], tube: true }],
    [/^hardware/i, { echo: 'room', bed: { hvac: 0.1 }, now: [['drawer', 60, 4, 10, 0.22], ['keys.jingle', 40, 4, 9, 0.16], ['case.stone', 20, 4, 10, 0.12]] }], [/^deli/i, { echo: 'room', bed: { hvac: 0.5 }, now: [['till', 40, 4, 8, 0.25]], tube: true }],
    // (a bed may be a function of the scene; deep: next to nothing of the street gets in; still: while it says so nobody rattles)
    [/^concourse$/, { echo: 'concourse', bed: { hall: 1 }, now: [['chime', 26, 25, 45, 0.3], ['step.heel', 260, 14, 32, 0.2]] }],
    [/^cellar$/, { echo: 'room', deep: true, bed: { bar: function (f) { return f.h >= 18 || f.h < 4 ? 0.26 : 0.07; }, hvac: 0.07 }, now: [['glasses', 80, 3, 9, 0.2], ['chair', 24, 3, 8, 0.2], ['till', 8, 4, 8, 0.18]] }],
    [/^monarch$/, { echo: 'library', deep: true, still: playing, bed: { hall: function (f) { return playing() ? 0 : f.h >= 18 ? 0.34 : 0.1; }, hvac: 0.07 }, now: [['page', 90, 3, 12, 0.24], ['chair', 50, 4, 14, 0.24], ['step.heel', 30, 8, 18, 0.12]] }],
    [/central|terminal|concourse/i, { echo: 'concourse', bed: { hall: 1 }, now: [['chime', 26, 25, 45, 0.3], ['flap', 14, 12, 30, 0.12]] }],
    [/library|reading/i, { echo: 'library', bed: { hall: 0.12, hvac: 0.12 }, now: [['page', 420, 3, 12, 0.32], ['chair', 50, 6, 20, 0.35], ['door.wood.shut', 14, 25, 40, 0.1]] }],
    [/station|platform|subway/i, { echo: 'station', bed: { platform: 0.8 }, now: [['turnstile', 150, 8, 26, 0.4], ['swipe.bad', 26, 8, 26, 0.35], ['drip', 160, 4, 14, 0.3]] }],
    [/garage|parking|workshop/i, { echo: 'garage', bed: { hvac: 0.32 }, now: [['drip', 260, 3, 12, 0.35], ['pipe', 5, 14, 25, 0.12]], tube: true }],
    [/church|cathedral|chapel/i, { echo: 'church', bed: { hall: 0.06 }, now: [['door.wood.shut', 12, 25, 45, 0.12], ['page', 40, 6, 20, 0.35]] }], [/vault|strongroom/i, { echo: 'vault', bed: { hvac: 0.2 }, now: [] }]
  ], asked = {}, room = null;
  function playing() { return !!RP.Monarch && RP.Monarch.t >= 0; } function lies(k, f) { var v = room.bed[k]; return typeof v === 'function' ? v(f) : v; }
  S.known = function (x, y, z) {   // 'concourse', 'library' ...: the kind of room at a point, or null
    var h = RP.Rooms && RP.Rooms.here, q = !h && RP.W && RP.W.indoor ? RP.W.indoor(x, y, z) : null, n = h && h.id || q && q.name || '', k = asked[n]; if (k === undefined) { k = null; for (var i = 0; n && i < KNOWN.length; i++) if (KNOWN[i][0].test(n)) { k = KNOWN[i][1]; break; } asked[n] = k; }
    if (k !== room) { if (room || k) A.roomIs(k ? k.echo : null); room = k; S.own = k && k.own || null; if (tube) { tube.stop(0.3); tube = null; } } return k ? k.echo : null;
  };
  var tube = null;
  // the small sounds of a room, one at a time
  function inside(x, y, z, dt) {
    if (!room || room.still && room.still()) return; if (RP.PlaceSound) { RP.PlaceSound.ready('till'); for (var j = 0; j < room.now.length; j++) RP.PlaceSound.ready(room.now[j][0]); }      // (kept ready for as long as one is in there: a till that has to be fetched first is silent when you pay)
    if (room.tube && !tube && A.has('tube')) { _p.x = x + 3; _p.y = y + 1.2; _p.z = z + 2; tube = A.loop('tube', { pos: _p, gain: 0.34, bus: 'amb', ref: 2.5, roll: 1.3 }); }
    if ((S.hush = Math.max(0, (S.hush || 0) - (RP.PlaceSound ? 0 : dt))) > 0) return; for (var i = 0, a, d, e; i < room.now.length; i++) { e = room.now[i]; if (Math.random() > e[1] / 3600 * dt || RP.PlaceSound && !RP.PlaceSound.ready(e[0])) continue; a = Math.random() * 6.283; d = e[2] + Math.random() * (e[3] - e[2]); _p.x = x + Math.cos(a) * d; _p.z = z + Math.sin(a) * d; _p.y = y + (e[0] === 'chime' ? 8 : 0); if (A.play(e[0], { pos: _p, gain: e[4], bus: 'amb', ref: Math.max(3, e[2] * 0.6), rev: 0.9, wall: false, prio: 0 })) { S.events++; S.hush = 0.8; } return; }
  }
  // how loud each bed is, 0 to 1, from the scene
  var BEDS = S.BEDS = {
    avenue: function (f) { return f.cables ? 0 : (f.deck ? 0.45 : f.canal ? 1.7 : 1) * f.cars * f.road * (0.55 + f.ave * 0.75) * (1 - f.high * 0.85); }, street: function (f) { return (0.15 + f.cars * 0.75) * (1 - f.inPark * 0.6) * (1 - f.dark * 0.35) * (1 - f.high * 0.75) * (f.cables ? 0.15 : f.deck ? 0.35 : 1); }, crowd: function (f) { return Math.pow(f.people, 1.4) * 1.1 * (1 - f.high) * (1 - f.market * 0.75) * (1 - f.lunch * 0.4); },
    calm: function (f) { return (0.3 + f.high * 0.35) * (1 - f.dark * 0.6); }, night: function (f) { return f.dark * 0.5 * (1 - f.cars * 0.4); }, park: function (f) { return f.inPark * (0.75 - f.dark * 0.4); }, birds: function (f) { return f.h > 4.6 && f.h < 19.5 ? Math.max(f.inPark * 0.7 + f.green * 0.25, f.trees * 0.18 * (1 - f.cars * 0.5)) * (0.75 + f.dawn * 0.9) * (1 - f.rain) : 0; },
    river: function (f) { return f.water * (f.cables ? 0.35 : 0.9); }, rain: function (f) { return f.rain > 0.02 ? Math.min(1, 0.35 + f.rain) * (1 - f.high * 0.2) : 0; }, downpour: function (f) { return f.rain > 0.6 ? (f.rain - 0.6) * 1.6 : 0; }, wind: function (f) { return f.high * 0.62 + f.water * 0.25; },
    market: function (f) { return f.market * (1 - f.high) * (1 - f.rain * 0.4); }, kitchen: function (f) { return f.kitchen * 0.32 * (1 - f.high); }, lunch: function (f) { return f.lunch * 0.8 * (1 - f.high) * (1 - f.rain * 0.6); }, shoes: function (f) { return f.shoes * 0.6 * (1 - f.high) * (1 - f.rain * 0.4); },
    drive: function (f) { return f.drive * 0.75 * (1 - f.high * 0.5); }, cables: function (f) { return f.cables * 0.9; }
  }, INSIDE = { hall: function (f) { return f.kind ? (room && lies('hall', f) || 0) * (0.2 + 0.7 * day(f.h, 1)) : f.room === 'hall' ? 0.2 + 0.7 * day(f.h, 1) : 0; }, platform: function (f) { return f.room === 'tunnel' ? 0.8 : 0; } };
  S.room = null;                                          // a room may ask for a bed of its own: RP.CitySound.room = { bar: 0.7, hvac: 0.4 }
  var OUT = Object.keys(BEDS), IN = Object.keys(INSIDE), ALL = OUT.concat(IN, ['hvac', 'bar', 'play']);
  function set(name, v, near) {      // (near: in the room itself, not coming in from the street)
    var l = loops[name]; if (v < 0.015) { if (l) { l.gain(0, 0.8); quiet[name] = (quiet[name] || 0) + 0.33; if (quiet[name] > 40) { l.stop(0.2); delete loops[name]; quiet[name] = 0; A.free(name); } } return; }
    quiet[name] = 0; if (!A.has(name)) { if (!loading[name]) { loading[name] = 1; A.load([name], 1).then(function () { loading[name] = 0; }); } return; }
    if (!l) l = loops[name] = A.loop(name, { gain: 0.0001, bus: 'amb', lp: 18000, fade: 1 }); l.gain(v, 0.7); l.lp(near || muffle > 0.9 ? 18000 : 500 + 5000 * muffle * muffle, 0.3);
  }
  function mix(x, y, z, dt) {
    var f = S.scene(x, y, z), i, k, v, r = S.room, out = f.room === 'tunnel' ? 0 : f.room ? room && room.deep ? 0.04 : 0.2 : f.car ? 0.32 : 1; muffle = f.room ? 0.25 : f.car ? 0.45 : 1; out *= 1 - f.solemn * 0.7; leaves(f, out, dt || 0.33);
    for (i = 0; i < OUT.length; i++) { k = OUT[i]; if (room && f.room && room.bed[k]) { v = lies(k, f); S.now[k] = v; set(k, S.on ? v : 0, true); continue; } v = S.on ? BEDS[k](f) : 0; if (S.on && sg[k]) v = Math.max(v, sg[k] * (1 - f.rain * 0.6) * (k === 'wind' ? 1 : 1 - f.high)); v *= out; if (k === 'rain' && f.car) v *= 1.3; S.now[k] = v; set(k, v); }
    for (i = 0; i < IN.length; i++) { k = IN[i]; v = S.on && !(r && r[k] != null) ? INSIDE[k](f) : 0; if (r && r[k] != null) v = r[k]; S.now[k] = v; set(k, v); }
    for (i = OUT.length + IN.length; i < ALL.length; i++) { k = ALL[i]; v = S.on && (f.room ? r ? r[k] : room && lies(k, f) : k === 'bar' ? sg.bar * (1 - f.rain * 0.8) * (1 - f.high) * out : 0) || 0; S.now[k] = v; set(k, v); }
  }

  // ------------------------------------------------------------------ events: name, how many an hour of play (at most), when, [nearest, farthest], loudness, options
  var EVENTS = S.EVENTS = [
    ['horn.far', 130, function (f) { return f.cars * (1 - f.inPark * 0.7); }, 60, 160, 0.55], ['horn', 45, function (f) { return f.cars * f.road; }, 35, 120, 0.4], ['siren.far', 14, function (f) { return 0.4 + f.cars * 0.6; }, 260, 800, 0.62], ['siren.near', 4, function (f) { return f.road * 0.8; }, 90, 200, 0.55],
    ['airbrake', 40, function (f) { return f.cars * f.road + f.under * 5; }, 25, 80, 0.28], ['truck', 14, function (f) { return (f.h > 23 || f.h < 7 ? 1 : 0.15) * (1 - f.inPark); }, 40, 120, 0.4], ['motorbike', 10, function (f) { return f.road * 0.8; }, 40, 130, 0.45], ['caralarm', 3, function (f) { return f.dark * 0.8 + 0.2; }, 100, 260, 0.4],
    ['plane', 7, function (f) { return 0.5 + f.inPark * 0.5; }, 400, 700, 0.8], ['heli', 5, function (f) { return 0.4 + f.water * 0.6; }, 250, 500, 0.8], ['dog', 14, function (f) { return f.inPark * 0.9 + (1 - f.cars) * 0.3; }, 30, 90, 0.4], ['bird', 90, function (f) { return f.h > 4.6 && f.h < 19 ? Math.max(f.green, f.trees * 0.8) * (1 - f.rain) * (1 + f.dawn * 2) : 0; }, 10, 35, 0.2],
    ['pigeon', 26, function (f) { return f.h > 6 && f.h < 19.5 ? (1 - f.inPark * 0.4) * (1 - f.rain) * (1 - f.high) : 0; }, 6, 22, 0.16], ['flap', 18, function (f) { return f.h > 6 && f.h < 19.5 ? 0.6 * (1 - f.rain) : 0; }, 5, 18, 0.15],
    ['backing', 50, function (f) { return f.h > 4 && f.h < 7.5 && f.rest !== 2 ? (f.air === 'les' || f.air === 'china' ? 1 : 0.2) * (1 - f.inPark) : 0; }, 35, 80, 0.4], ['flag', 150, function (f) { return f.air === 'bankers' && f.people < 0.12 && !f.water ? 1 : 0; }, 14, 34, 0.3],
    ['thunder', 60, function (f) { return f.rain > 0.75 ? 1 : 0; }, 300, 900, 0.7]
  ], _p = { x: 0, y: 0, z: 0 }, last = null, STREET = { horn: 1, airbrake: 1, truck: 1, motorbike: 1, caralarm: 1, dog: 1, bird: 1, pigeon: 1, flap: 1, backing: 1, flag: 1 };      // (what is at street level: not up on a roof or over a river)
  var under = 60;                                        // seconds to the next train under the street
  function events(x, y, z, dt) {
    var f = F, i, e, a, d; if (!f || !A.has('horn')) return; if (f.room && f.room !== 'room') { trains(f, x, y, z, dt); return; }
    if (!(S.hush > 0)) for (i = 0; i < EVENTS.length; i++) {
      e = EVENTS[i]; if (e === last && e[1] < 60 || Math.random() > e[1] / 3600 * e[2](f) * (STREET[e[0]] ? f.cables ? 0 : 1 - f.high : 1 - f.high * 0.4) * dt) continue; last = e; a = Math.random() * 6.283; d = e[3] + Math.random() * (e[4] - e[3]); _p.x = x + Math.cos(a) * d; _p.z = z + Math.sin(a) * d; _p.y = e[0] === 'plane' || e[0] === 'heli' ? Math.max(y, 0) + 180 : f.high > 0.2 ? 2 : y + (e[0] === 'flap' || e[0] === 'bird' ? 6 : 2);
      if (e[0] === 'dog' && RP.NearSound && (a = RP.NearSound.dog(x, z, 12, 90))) { _p.x = a.pos.x; _p.y = a.pos.y + 0.6; _p.z = a.pos.z; }
      if (A.play(e[0], { pos: _p, gain: e[5] * (f.room ? 0.35 : f.car ? 0.6 : 1), bus: 'amb', ref: Math.max(8, e[3] * 0.7), roll: 0.8, far: 1000, rev: 0.6, prio: 0, wall: false, lp: f.room ? 900 : 0, vary: e[0] === 'horn' ? 0.12 : 0.05 })) { S.events++; S.hush = 1.2; } break;
    }
    if (f.sign && !(S.hush > 0) && !f.room && f.high < 0.3) for (i = 0, a = Math.floor(Math.random() * 9); i < f.sign.now.length; i++) {
      e = f.sign.now[(i + a) % f.sign.now.length]; if (!within(f.h, e[2], e[3]) && !(e[2] === 0 && e[3] === 24) || Math.random() > e[1] / 3600 * dt * (f.rain > 0.4 && !/siren|horn|truck|airbrake|drip/.test(e[0]) ? 0.3 : 1)) continue; if (PLACE[e[0]] && RP.PlaceSound && !RP.PlaceSound.ready(e[0])) continue;
      a = Math.random() * 6.283; d = e[4] + Math.random() * (e[5] - e[4]); _p.x = x + Math.cos(a) * d; _p.z = z + Math.sin(a) * d; _p.y = e[0] === 'flag' || e[0] === 'peal' || e[0] === 'bell.small' ? 14 : e[0] === 'step.heel' ? 0.1 : 1.4;
      if (A.play(e[0], { pos: _p, gain: e[6] * (f.car ? 0.6 : 1), bus: 'amb', ref: Math.max(3, e[4] * 0.7), roll: 0.9, far: 400, rev: 0.6, prio: 0, wall: false, vary: 0.06 })) { S.events++; S.hush = e[0] === 'step.heel' || e[0] === 'chess' ? 0.5 : 1.2; } break;
    }
    if (f.show > 0.25 && !(S.hush > 0) && !f.room && Math.random() < f.show * 0.09 * dt) { a = Math.random() * 6.283; d = 12 + Math.random() * 45; _p.x = x + Math.cos(a) * d; _p.y = 1.4; _p.z = z + Math.sin(a) * d; if (A.play(Math.random() < 0.65 ? 'horn' : 'step.heel', { pos: _p, gain: 0.36, bus: 'amb', ref: 10, roll: 0.9, far: 200, rev: 0.6, prio: 0, wall: false, vary: 0.1 })) { S.events++; S.hush = 1; } }      // (every cab in town, all at once)
    trains(f, x, y, z, dt);
  }
  // the subway: under the nearest of the city's 2,900 real gratings, clearer the nearer you stand; or felt near a station's stairs; and loud on a platform
  function grating(x, z, reach) { var g = RP.Subway && RP.Subway.data && RP.Subway.data.g, b = -1, bd = reach * reach * 400; if (!g) return null; x *= 20; z *= 20; for (var i = 0; i < g.length; i += 5) { var a = g[i] - x, c = g[i + 1] - z, d = a * a + c * c; if (d < bd) { bd = d; b = i; } } return b < 0 ? null : { x: g[b] / 20, y: 0, z: g[b + 1] / 20, d: Math.sqrt(bd) / 20 }; }
  S.grating = grating;
  function trains(f, x, y, z, dt) {
    under -= dt; if (under > 0) return; under = 50 + Math.random() * 110; var s = f.room === 'tunnel' ? { x: x + 6, y: y - 1, z: z + 18 } : grating(x, z, 45) || near(x, z, 7, 70); if (s && s.d < 7 && f.room !== 'tunnel') under = 24 + Math.random() * 22;      // (over a grating every train of four tracks is heard)
    if (!s) { under = 12; return; }
    if (A.play('subway', { pos: s, gain: f.room === 'tunnel' ? 0.36 : f.car ? 0.3 : 0.65, bus: 'amb', ref: 14, roll: 0.9, far: 300, rev: f.room === 'tunnel' ? 0.45 : 0.1, lp: f.room === 'tunnel' ? 0 : 340 + 900 * Math.max(0, 1 - s.d / 14), prio: 1, wall: false })) S.events++;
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

  S.stop = function () { still(); if (tube) { tube.stop(0.2); tube = null; } for (var k in loops) loops[k].stop(0.2); loops = {}; things.forEach(function (l) { if (l) l.stop(0.2); }); things = []; };
  S.under = function (s) { under = s; };                   // (tests: the next train in s seconds)
  S.tick = function (x, y, z, dt) { fear = Math.max(0, fear - dt / 25); mix(x, y, z, dt); events(x, y, z, dt); inside(x, y, z, dt); hums(x, y, z); };       // (three times a second)
  S.afraid = function () { return fear; }; S.fright = function (k) { fear = Math.min(1, Math.max(fear, k)); };
  RP.sys.add('citysound', {
    order: 91, init: function () { RP.on('heat', function (l) { if (l > 1) S.fright(0.35); }); RP.on('crime', function (c) { if (c && /shot|gun|fire|explo/.test(c.kind || c)) S.fright(0.8); }); },
    clear: function () { S.room = null; fear = 0; under = 40; },
    frame: function (dt, sdt, on) { if (!on || !A.ok || !A.ready) return; t += dt; if (t < 0.33) return; var p = RP.R.camera.position, d = t; t = 0; S.tick(p.x, p.y, p.z, d); }
  });
})();
