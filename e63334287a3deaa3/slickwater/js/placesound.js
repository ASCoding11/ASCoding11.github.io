/*
 * What single places sound like (RP.PlaceSound), over the city's own sound (js/citysound.js): water in Washington Square, the hour from
 * Trinity's tower, a train on the Williamsburg Bridge, gulls and slack ropes at the piers, the harbour ferry, a drummer on upturned
 * buckets in Times Square, chess, courts and playgrounds, steam, a bus that lets itself down to the kerb. Where they are:
 * assets/sound/places.json (tools/sound/places.py); steam, buses, cabs, crossings and bridges are the game's own, found as you pass.
 *
 * Few at a time: never more than two that go on (the two you would hear best) and one short sound every three seconds or so
 * (RP.CitySound.hush, shared with the city's own). The recordings are in four packs (bridge, bells, water, town) that are only
 * loaded near something that needs them and let go again after a minute and a half.
 *
 *   RP.PlaceSound.on          false: silence, for tests
 *   RP.PlaceSound.now         what is going on: [name, metres, loudness], for tests
 *   RP.PlaceSound.seen.buckets = true     somebody has put a drummer there (kids, ball, chess the same). Nobody is drawn at these yet, so they
 *                             are heard from some way off only and stop as you come up to them; with this they play on beside you
 *   RP.PlaceSound.drummer     { x, z, on }: where he sits and whether he is playing just now
 *   RP.PlaceSound.toll(12)    the nearest church strikes twelve
 */
(function () {
  'use strict';
  var A = RP.Audio, CS = RP.CitySound, S = RP.PlaceSound = { on: true, now: [], seen: {}, drummer: { x: 23, z: -52, on: false }, played: 0, train: null }, P = null, t = 0, busy = {}, want = {}, slots = [null, null], bells = [], _p = { x: 0, y: 0, z: 0 }, _q = { x: 0, y: 0, z: 0, yaw: 0 };
  var PACK = { fountain: 'water', falls: 'water', lapping: 'water', gull: 'water', ferry: 'water', creak: 'water', halyard: 'water', bell: 'bells', 'bell.small': 'bells', peal: 'bells', 'train.bridge': 'bridge', jazzdoor: 'jazzdoor', beatdoor: 'beatdoor', tram: 'shops', 'tram.tower': 'shops', 'eng.diesel.0': 'cars', 'lift.doors': 'things', 'lift.ding': 'things', page: 'things', chair: 'things', drip: 'things', chime: 'things', 'phone.buzz': 'things', crackle: 'things', turnstile: 'things', 'swipe.bad': 'things', glasses: 'block', till: 'shops', spray: 'shops', scissors: 'shops', clippers: 'shops', ratchet: 'shops', grinder: 'shops', compressor: 'shops', can: 'hits', clang: 'hits', pipe: 'hits', flap: 'city' };      // (everything else: town)
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function dist(x, z, a, b) { return Math.sqrt((a - x) * (a - x) + (b - z) * (b - z)); }
  // is it there to be played? If not, ask for its pack: the first time something is near, it comes a few seconds later
  S.ready = function (n) { return ready(n); }; function ready(name) { if (A.has(name)) { if (PACK[name]) want[PACK[name]] = 90; return true; } var k = PACK[name] || (/^(door|drawer|coins|keys|case|step)/.test(name) ? 'foley' : 'town'); want[k] = 90; if (!busy[k]) { busy[k] = 1; A.load([k]).then(function () { busy[k] = 0; }); } return false; }
  function once(name, x, y, z, o) {
    if (!ready(name)) return null; _p.x = x; _p.y = y; _p.z = z; o.pos = _p; o.bus = 'amb'; o.far = o.far || 900; if (o.wall == null) o.wall = false; if (o.prio == null) o.prio = 0; if (o.rev == null) o.rev = 0.4; o.gain = (o.gain || 1) * inside; var v = A.play(name, o); if (v) { S.played++; S.last = name; } return v;
  }
  var inside = 1;                                        // how much of the street gets in to where you are

  // ------------------------------------------------------------------ what goes on: [clip, how far it carries, loudness, ref, height, only from this far off when nobody is drawn there, when]
  function day(f, a, b) { return f.h >= a && f.h < b && f.rain < 0.15; }
  var GOES = {
    fountain: ['fountain', 75, 0.85, 7, 1, 0, function (f) { return 1; }], falls: ['falls', 90, 0.9, 9, 0, 0, function () { return 1; }], slip: ['lapping', 55, 0.8, 8, 0, 0, function () { return 1; }],
    buckets: ['buckets', 120, 0.75, 9, 0.6, 13, function (f) { S.drummer.on = day(f, 11, 23) && t % 100 < 62; return S.drummer.on ? 1 : 0; }], hoof: ['hoof', 55, 0.5, 6, 0.4, 0, function (f) { return day(f, 9, 22) && t % 70 < 26 ? 1 : 0; }]
  };
  // the memorial's two pools (js/city/parks/memorial.js): fifty-five metres a side, and the water comes down all four. It is heard from the edge nearest to you, not from the middle
  var POOL = [[396.8, 5549.2, 451.8, 5604.2], [463.3, 5651.4, 519.2, 5707.4]]; S.edge = function (q, x, z) { var a = Math.max(q[0], Math.min(q[2], x)), b = Math.max(q[1], Math.min(q[3], z)); if (a === x && b === z) { var m = [x - q[0], q[2] - x, z - q[1], q[3] - z], w = m.indexOf(Math.min.apply(null, m)); if (w === 0) a = q[0]; else if (w === 1) a = q[2]; else if (w === 2) b = q[1]; else b = q[3]; } return { x: a, z: b, d: dist(x, z, a, b) }; };
  function pools(x, y, z, n) { for (var i = 0; i < 2; i++) { var e = S.edge(POOL[i], x, z); if (e.d > 160) continue; ready('falls'); if (e.d < 110) n = put(n, 'pool' + i, 'falls', e.x, y > 30 ? 0 : -2.5, e.z, GOES.falls, 1.15 * Math.min(1, (110 - e.d) / 55), e.d); } return n; }
  var best = [null, null], cand = [];
  function goes(x, y, z, f) {
    var n = 0, k, G, L, i, d, v, c, j; for (k in GOES) {
      G = GOES[k]; L = P[k]; if (k === 'falls') n = pools(x, y, z, n); for (i = 0; i < L.length; i += 3) { if (k === 'falls' && L[i + 1] > 5000) continue; d = dist(x, z, L[i], L[i + 1]); if (d > G[1] * 1.6) continue; ready(G[0]); if (d > G[1]) continue; v = G[2] * G[6](f) * Math.min(1, L[i + 2]) * Math.min(1, (G[1] - d) / (G[1] * 0.4)); if (G[5] && !S.seen[k]) v *= Math.max(0, Math.min(1, (d - G[5]) / 8)); if (v > 0.02) n = put(n, k + i, G[0], L[i], y > 30 ? 0 : null, L[i + 1], G, v, d); }
    }
    // steam: from the city's own stacks
    var C = RP.City, T = C && C.at && C.at(x, z), q = T && T.stSteam, b = 26, bi = -1; if (q) for (i = 0; i < q.length; i += 3) { d = dist(x, z, q[i], q[i + 2]); if (d < b) { b = d; bi = i; } } if (bi >= 0 && ready('steam')) n = put(n, 'steam' + bi, 'steam', q[bi], q[bi + 1], q[bi + 2], STEAM, 0.35 * Math.min(1, (26 - b) / 10), b);
    // music behind a door: jazz in the Village in the evening, a bass drum on the Lower East Side at night (our own pieces, from the radio). One door in every fourth side street
    var a = f.air, dn = a === 'village' && (f.h >= 18.5 || f.h < 2) ? 'jazzdoor' : a === 'les' && (f.h >= 20.5 || f.h < 3.8) ? 'beatdoor' : null, R = RP.Roads; if (dn && R && R.near && y < 30) {
      var N = R.near(x, z, 46), e = null, m = 40; for (i = 0; i < N.length; i++) { k = N[i].e; if (k.i % 4 || k.kind !== 'street' || k.deck || k.L < 40) continue; R.at(k, k.L * (0.3 + k.i % 5 * 0.1), (k.i % 8 ? 1 : -1) * ((k.wr || 4) + 3.6), _q); d = dist(x, z, _q.x, _q.z); if (d < m) { m = d; e = k; _d.x = _q.x; _d.z = _q.z; } }
      if (e && ready(dn)) n = put(n, dn + e.i, dn, _d.x, 1.6, _d.z, DOOR, (dn === 'jazzdoor' ? 2 : 1.5) * Math.min(1, (40 - m) / 14), m);
    }
    // West 41st under the bus terminal: buses ticking over in the ramps above, on both sides, and the road's echo (js/audio.js: A.under)
    var u = A.under(x, y, z) || A.under(x + 22, y, z) || A.under(x - 22, y, z); if (u && ready('eng.diesel.0')) n = put(n, 'under', 'eng.diesel.0', x < -345 ? -372 : -318, 5.4, 316, IDLE, 0.42, 0);
    // the tram: in its cabin (js/story/tram.js), or under the rope as one goes over
    var tr = RP.Story && RP.Story.tram, X = RP.Transit && RP.Transit.cabins, o; if (tr && tr.riding) { if (ready('tram')) n = put(n, 'tram', 'tram', x, y + 2.2, z, CABIN, 0.45, 0); }
    else if (X) for (i = 0; i < X.length; i++) { o = X[i]; d = Math.hypot(o.x - x, o.y - y, o.z - z); if (d < 70 && Math.abs(o.v || 0) > 0.3 && ready('tram')) n = put(n, 'tram' + i, 'tram', o.x, o.y + 2, o.z, ROPE, 0.5 * Math.min(1, (70 - d) / 25), d); }
    // the car wash while it runs (js/sets/carwash.js)
    var w = RP.Sets && RP.Sets.get && RP.Sets.get('carwash'); if (w && dist(x, z, 1748.7, 4110) < 45 && ready('wash') && w.run > 0) n = put(n, 'wash', 'wash', 1748.7, 1.6, 4110, WASH, 0.8, 0);
    // the two that would be loudest here play; one that is playing already stays unless another is clearly louder
    best[0] = best[1] = null; for (i = 0; i < n; i++) { c = cand[i]; c.s = c.v * Math.min(1, c.G[3] / Math.max(c.d, 0.1)) * (slots[0] && slots[0].id === c.id || slots[1] && slots[1].id === c.id ? 1.5 : 1); if (!best[0] || c.s > best[0].s) { best[1] = best[0]; best[0] = c; } else if (!best[1] || c.s > best[1].s) best[1] = c; }
    for (j = 0; j < 2; j++) if (slots[j] && !(best[0] && best[0].id === slots[j].id) && !(best[1] && best[1].id === slots[j].id)) { slots[j].l.stop(0.5); slots[j] = null; }
    S.now.length = 0; for (j = 0; j < 2; j++) {
      c = best[j]; if (!c) continue; var s = slots[0] && slots[0].id === c.id ? slots[0] : slots[1] && slots[1].id === c.id ? slots[1] : null, g = Math.max(0.0001, c.v * inside); S.now.push([c.name, Math.round(c.d), +g.toFixed(2)]);
      if (!s) { if (!A.has(c.name)) continue; _p.x = c.x; _p.y = c.y == null ? y - 1.5 + c.G[4] : c.y; _p.z = c.z; s = { id: c.id, l: A.loop(c.name, { pos: _p, gain: g, bus: 'amb', ref: c.G[3], roll: 1, lp: 18000, fade: 0.8, rev: 0.12 }) }; if (!s.l) continue; slots[slots[0] ? 1 : 0] = s; }
      if (c.name === 'tram') s.l.at(c.x, c.y, c.z); s.l.gain(g, 0.5); s.l.lp(inside < 0.9 ? 1200 : 20000 / (1 + Math.max(0, c.d - 20) / 40), 0.4);
    }
  }
  var IDLE = [0, 0, 0, 9], CABIN = [0, 0, 0, 6], ROPE = [0, 0, 0, 12], DOOR = [0, 0, 0, 5], _d = { x: 0, z: 0 }, STEAM = [0, 0, 0, 3], WASH = [0, 0, 0, 7];
  function put(n, id, name, x, y, z, G, v, d) { var c = cand[n] || (cand[n] = {}); c.id = id; c.name = name; c.x = x; c.y = y; c.z = z; c.G = G; c.v = v; c.d = d; return n + 1; }

  // ------------------------------------------------------------------ now and then: how many an hour of play, and what it does (true when something was heard)
  function spot(k, x, z, a, b) { var L = P[k], m = b, w = -1; for (var i = 0; i < L.length; i += 3) { var d = dist(x, z, L[i], L[i + 1]); if (d < m) { m = d; w = i; } } return w >= 0 && (m > a || S.seen[k]) ? (S.d = m, w) : -1; }
  function vehicle(x, z, near, test) { var V = RP.Vehicles && RP.Vehicles.list, b = null, bd = near; if (V) for (var i = 0; i < V.length; i++) { var v = V[i], d = v.traffic ? dist(x, z, v.pos.x, v.pos.z) : 1e9; if (d < bd && test(v)) { bd = d; b = v; } } return b; }
  // a bus that kneels anywhere by the kerb: only as long as there are no stops (js/stops.js has them; what is heard there: 'bus' below)
  function isBus(v) { var c = v.traffic, p = c.p; return !RP.Stops && c.kind === 'bus' && Math.abs(v.v) < 0.3 && c.still >= 0.9 && !!p && p.kind === 0 && p.rank === p.of - 1 && !(RP.G.time - v.knelt < 90); } function isCab(v) { return v.traffic.cab && Math.abs(v.v) < 3; } function rolls(v) { return Math.abs(v.v) > 5; }
  var ferry = 60, OFTEN = [
    [260, function (x, y, z, f) { if (f.water < 0.2 || !day(f, 5, 20)) return 0; var a = rnd(0, 6.28), d = rnd(9, 45); return once('gull', x + Math.cos(a) * d, y + rnd(5, 14), z + Math.sin(a) * d, { gain: 0.5 * Math.min(1, f.water * 1.6), ref: 9, roll: 0.9, vary: 0.08 }); }],
    [110, function (x, y, z, f) { var i = spot('slip', x, z, 0, 60); return i >= 0 && once(Math.random() < 0.45 ? 'creak' : 'halyard', P.slip[i] + rnd(-3, 3), y, P.slip[i + 1] + rnd(-3, 3), { gain: 0.28, ref: 7 }); }],
    [90, function (x, y, z, f) { var i = day(f, 9, 19) ? spot('kids', x, z, 28, 130) : -1; return i >= 0 && once('kids', P.kids[i], y, P.kids[i + 1], { gain: 0.55, ref: 16, roll: 1, rev: 0.5 }); }],
    [500, function (x, y, z, f) { var i = day(f, 10, 22) && t % 90 < 50 ? spot('ball', x, z, 24, 90) : -1; if (i < 0 ) return 0; _p.x = P.ball[i] + rnd(-5, 5); _p.y = y - 1; _p.z = P.ball[i + 1] + rnd(-5, 5); return A.play('ball', { pos: _p, gain: 0.35 * inside, bus: 'amb', ref: 12, far: 300, rev: 0.4, wall: false, prio: 0 }); }],
    [800, function (x, y, z, f) { var i = day(f, 9, 21) ? spot('chess', x, z, 5, 26) : -1; return i >= 0 && once('chess', P.chess[i] + rnd(-6, 6), y - 0.8, P.chess[i + 1] + rnd(-4, 4), { gain: 0.45, ref: 4, rev: 0.2 }); }],
    [170, function (x, y, z, f) { var v = vehicle(x, z, 60, isBus); if (!v) return 0; v.knelt = RP.G.time; return once('kneel', v.pos.x, 0.6, v.pos.z, { gain: 0.3, ref: 8, wall: null }); }],
    [25, function (x, y, z, f) { var v = vehicle(x, z, 110, isCab); if (!v || !A.horn) return 0; _p.x = v.pos.x; _p.y = 1; _p.z = v.pos.z; A.horn(_p, 0.12, true); return 1; }],
    [120, function (x, y, z, f) { var v = vehicle(x, z, 30, rolls); return v && once('manhole', v.pos.x, 0, v.pos.z, { gain: 0.34, ref: 7, vary: 0.08, wall: null }); }],
    [260, function (x, y, z, f) { var o = f.rest === 2 ? 10.5 : 8, p = Math.max(1 - Math.pow((f.h - o) / 1.1, 2), f.h > 18.5 && f.h < 22.5 ? 0.12 : 0); if (f.green > 0.3 || f.water > 0.5 || y > 30 || Math.random() > p) return 0;      // (an hour of the day is two minutes: up they go round eight, one after the other, on Sundays later; and down in the evening)
      var a = rnd(0, 6.28), d = rnd(22, 50); return once('rolldown', x + Math.cos(a) * d, y, z + Math.sin(a) * d, { gain: 0.45, ref: 12, rev: 0.7 }); }],
    [900, function (x, y, z, f) {   // the ticking post for people who can't see the lights: at one junction in five
      var R = RP.Roads, b = null, m = 16; if (!R || !R.near) return 0; var L = R.near(x, z, 16); for (var i = 0; i < L.length; i++) for (var k = 0; k < 2; k++) { var n = R.N[k ? L[i].e.b : L[i].e.a]; if (!n || !n.sig || n.i * 7 % 5) continue; var d = dist(x, z, n.x, n.z); if (d < m) { m = d; b = n; } }
      if (!b || S.post && S.post.n === b.i) return 0; if (!ready('walk.tick')) return 0; if (S.post) S.post.l.stop(0.2); _p.x = b.x + 7; _p.y = y - 0.4; _p.z = b.z + 7; S.post = { n: b.i, x: b.x, z: b.z, l: A.loop('walk.tick', { pos: _p, gain: 0.36 * inside, bus: 'amb', ref: 3, roll: 1.5, fade: 0.2 }) }; return 0;
    }],
    [36, function (x, y, z, f) { var d = dist(x, z, P.ferry[0], P.ferry[1]); return d < 1500 && once('ferry', P.ferry[0] + rnd(-250, 150), 12, P.ferry[1] + rnd(150, 500), { gain: 1 * (1 - d / 2200), ref: 240, roll: 0.9, far: 2200, rev: 0.7, prio: 1, vary: 0.02 }); }]
  ];

  // ------------------------------------------------------------------ the hour: only the nearest tower strikes, on the hour between eight in the morning and ten at night
  S.toll = function (n, peal) {
    if (!P || !A.ok) return false; var L = P.bell, m = 430, w = -1, i, d; for (i = 0; i < L.length; i += 5) { d = dist(S.x, S.z, L[i], L[i + 1]) * (L[i + 4] ? 0.75 : 1); if (d < m) { m = d; w = i; } } if (w < 0 || !ready('bell')) return false;
    bells.length = 0; var big = L[w + 3] < 1, gap = big ? 2.5 : 2; for (i = 0; i < n; i++) bells.push([0.5 + i * gap, big ? 'bell' : 'bell.small', w]); if (peal && L[w + 4]) bells.push([n * gap + 2.5, 'peal', w]); return true;
  };
  // Sunday morning: they ring for the service, a round of it every minute and a bit from a quarter past ten until nearly twelve
  var service = 8; function sunday(f, dt) { if (!RP.Clock || RP.Clock.day % 7 || f.h < 10.25 || f.h > 11.8 || (service -= dt) > 0 || bells.length) return; service = S.toll(0, true) ? 60 + Math.random() * 25 : 4; }
  function ring(dt) {
    if (!bells.length) return; for (var i = 0; i < bells.length; i++) bells[i][0] -= dt; if (bells[0][0] > 0) return; var b = bells.shift(), L = P.bell, w = b[2];
    once(b[1], L[w], L[w + 2] * 0.8, L[w + 1], { gain: 0.8, ref: 60, roll: 1.1, rate: L[w + 3], vary: 0.004, far: 700, rev: 0.8, prio: 1 });
  }
  RP.on('hour', function (h) { h = Math.floor(h); if (S.on && P && h >= 8 && h <= 22) S.toll(h % 12 || 12, h === 12 || h === 18); });

  // ------------------------------------------------------------------ trains on the two bridges that carry them: the ones js/transit.js draws, each heard where it is
  var OUT = { manhattan: [440, 1746], williamsburg: [250, 2192] };      // (metres along the deck between the mouths of the tunnels: LINES in js/transit.js)
  function trains(x, y, z, dt) {
    var T = S.train, X = RP.Transit, L = X && X.trains, i, o, b = null, bd, R = RP.Roads; if (!L || !R) return;
    if (T) {
      bd = 90; T.s += T.v * dt; T.left -= dt; for (i = 0; i < L.length; i++) { o = L[i]; if (o.e === T.e && o.v * T.v > 0 && Math.abs(o.s - T.s) < bd) { bd = Math.abs(o.s - T.s); b = o; } }
      if (T.left < 0 || !b) { T.l.stop(0.8); S.train = null; return; } T.s = b.s; T.l.at(b.x, b.y, b.z); T.l.gain(T.g * inside, 0.4); return;
    }
    for (i = 0; i < L.length; i++) {
      o = L[i]; if (dist(x, z, o.x, o.z) > 420) continue; var q = S.deck[o.id], m = 1e9, ms = 0, s, d; if (!q) { q = S.deck[o.id] = []; for (s = 0; s <= o.e.L; s += 10) { R.at(o.e, s, 0, _q); q.push(_q.x, _q.z); } } for (s = 0; s < q.length; s += 2) { d = dist(x, z, q[s], q[s + 1]); if (d < m) { m = d; ms = s * 5; } }
      var W = OUT[o.id], to = ((W ? Math.max(W[0], Math.min(W[1], ms)) : ms) - o.s) / o.v; if (m > 330 || to < 2 || to > 14 || !ready('train.bridge')) continue;      // (the recording is a train that is here after fourteen seconds: one that comes out of its tunnel closer by starts further in)
      _p.x = o.x; _p.y = o.y; _p.z = o.z; T = { e: o.e, s: o.s, v: o.v, left: 17 + to, g: 1.1, l: A.loop('train.bridge', { pos: _p, gain: 1.1 * inside, bus: 'amb', ref: 26, roll: 1.1, fade: 0.5, rev: 0.3, start: 14 - to }) }; if (T.l) { S.train = T; S.played++; S.last = 'train.bridge'; } return;
    }
  }
  S.deck = [];
  // the tram's wheels go over the saddle of a tower: the whole cabin knocks (js/story/tram.js: three towers)
  var TOWER = [1582, 1900, 2260], tramX = 0; function tower(x, y, z) { var r = RP.Story && RP.Story.tram; if (!r || !r.riding) { tramX = 0; return; } for (var i = 0; i < TOWER.length; i++) if (tramX && (tramX - TOWER[i]) * (r.x - TOWER[i]) <= 0 && tramX !== r.x) { _p.x = x; _p.y = y + 2.4; _p.z = z; if (A.play('tram.tower', { pos: _p, gain: 0.7, bus: 'amb', ref: 6, rev: 0.1, prio: 4, wall: false })) { S.played++; S.last = 'tram.tower'; } } tramX = r.x; }

  // the shops one can go into: the bell over the door, and the till when somebody has paid
  var BELL = /^(tailor|hardware|deli|diner|loan|jewel)$/; RP.on('door', function (room, part, to) {
    if (!to || !A.ok || !BELL.test(room)) return; var r = RP.Rooms.all[room], q = r && r.parts[part]; if (!q || q.kind !== 'door' || /glass/.test(q.q.mat || '') || !street(r, q)) return; A.play('door.shop', { pos: r.at(q.q.at[0], 2.2, q.q.at[2]), gain: 0.45, ref: 3, rev: 0.4, vary: 0.02, wall: false });
  });
  function street(r, q) { var best = 1e9, k, p; for (k in r.parts) { p = r.parts[k]; if (p.kind === 'door' && p.q.at[2] < best) best = p.q.at[2]; } return q.q.at[2] < best + 0.6; }      // (the way in is the door nearest the street, z being the way in)
  // a bus at its shelter: lets itself down with a hiss and a beep while the two doors fold open; they shut; the brakes let go and it pulls out
  RP.on('bus', function (e) {
    if (!A.ok || !S.on || !e || !e.pos) return; var q = e.pos; if (!(dist2(q) < 3600)) return; function at(n, y, g, o) { o = o || {}; o.wall = null; o.gain = g; o.ref = o.ref || 8; once(n, q.x, y, q.z, o); }
    if (e.do === 'doors') { e.v.knelt = RP.G.time; at('kneel', 0.6, 0.3); A.play('lift.doors', { pos: { x: q.x, y: 1.4, z: q.z }, gain: 0.2, rate: 1.35, ref: 6, bus: 'amb', rev: 0.3, len: 1.3 }); }
    else if (e.do === 'shut') A.play('lift.doors', { pos: { x: q.x, y: 1.4, z: q.z }, gain: 0.22, rate: 1.2, ref: 6, bus: 'amb', rev: 0.3, len: 1.5 });
    else if (e.do === 'off') A.play('airbrake', { pos: { x: q.x, y: 0.6, z: q.z }, gain: 0.3, ref: 9, bus: 'amb', rev: 0.4 });
  });
  function stops(x, z) { var L = RP.Stops && RP.Stops.at; if (L) for (var i = 0; i < L.length; i++) if (dist(x, z, L[i].x, L[i].z) < 120) { ready('kneel'); ready('lift.doors'); return; } }      // (a bus has made up its mind to stop: its doors were silent the first time, still on their way here)
  function dist2(q) { var c = RP.R && RP.R.camera.position; return c ? (q.x - c.x) * (q.x - c.x) + (q.z - c.z) * (q.z - c.z) : 1e9; }
  RP.on('cash', function (n) { var h = RP.Rooms && RP.Rooms.here; if (n < 0 && h && /^(tailor|bodyshop|hardware|deli|diner)$/.test(h.id) && A.ok) { var c = h.points && (h.points.till || h.points.counter || h.points.clerk); A.play('till', { pos: c ? { x: c.x, y: (c.y || 0) + 1, z: c.z } : null, gain: 0.4, ref: 3, rev: 0.3, wall: false }); } });

  S.tick = function (x, y, z, dt) {
    var f = CS.last, k, i; S.x = x; S.z = z; if (!P || !f) return; t += dt; inside = f.room ? (f.room === 'tunnel' ? 0 : f.kind === 'garage' ? 0.4 : 0.2) : f.car ? 0.55 : 1;  stops(x, z); goes(x, y, z, f); sunday(f, dt); ring(dt); trains(x, y, z, dt); tower(x, y, z);
    if (S.post && (dist(x, z, S.post.x, S.post.z) > 22 || inside < 0.5)) { S.post.l && S.post.l.stop(0.2); S.post = null; }
    CS.hush = Math.max(0, (CS.hush || 0) - dt); if (inside >= 0.5 && f.solemn < 0.5 && y < 45 && CS.hush <= 0) { i = Math.floor(Math.random() * OFTEN.length); for (k = 0; k < OFTEN.length; k++) { var o = OFTEN[(i + k) % OFTEN.length]; if (Math.random() < o[0] / 3600 * dt && o[1](x, y, z, f)) { CS.hush = o[0] > 400 ? 0.4 : 2.5; break; } } }
    for (k in want) if (want[k] > 0 && (want[k] -= dt) <= 0 && !/^(things|hits|foley|city|block)$/.test(k)) A.free(k);      // (those five are everybody's: never let go from here)
  };
  S.stop = function () { for (var j = 0; j < 2; j++) if (slots[j]) { slots[j].l.stop(0.2); slots[j] = null; } if (S.train) { S.train.l.stop(0.2); S.train = null; } if (S.post) { S.post.l && S.post.l.stop(0.2); S.post = null; } bells.length = 0; };
  S.places = function () { return P; }; S.fetch = function () { return S.got || (S.got = fetch(A.base + 'places.json').then(function (r) { return r.json(); }).then(function (j) { P = j; }).catch(function (e) { console.warn('sound: no places', e); })); };
  RP.sys.add('placesound', {
    order: 92, clear: function () { S.stop(); },
    frame: function (dt, sdt, on) { if (!on || !S.on || !A.ok || !A.ready) return; S.acc = (S.acc || 0) + dt; if (S.acc < 0.33) return; var d = S.acc, p = RP.R.camera.position; S.acc = 0; if (!P) { if (A.has('horn')) S.fetch(); return; } S.tick(p.x, p.y, p.z, d); }
  });
})();
