/*
 * What is heard only from a few steps away (RP.NearSound): the doors of a car as somebody gets in or out, a delivery rider's chain and bell, dogs on
 * their leads (claws, tags, a bark at another dog), the breath people catch when a shot falls.
 * Nothing here is placed by chance: every sound belongs to something js/board.js, js/couriers.js, js/dogs.js or js/peds.js has there just now, and is
 * heard where that is. Chain, claws and tags are made here from noise; the rest are clips of the packs foley, block, far and guns.
 *
 *   RP.NearSound.on            false: silence, for tests
 *   RP.NearSound.played        { door, bell, bark, gasp, claws }: how often, for tests       .rider, .pack   the one whose chain, whose dogs are heard
 */
(function () {
  'use strict';
  var A = RP.Audio, S = RP.NearSound = { on: true, played: { door: 0, bell: 0, bark: 0, gasp: 0, claws: 0 }, rider: null, pack: null }, _p = { x: 0, y: 0, z: 0 }, now = 0, fright = null;
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function far(p) { var c = RP.R.camera.position; return Math.hypot(p.x - c.x, p.y == null ? 0 : p.y + 1 - c.y, p.z - c.z); }
  function play(n, x, y, z, o) { _p.x = x; _p.y = y; _p.z = z; o.pos = _p; if (o.rev == null) o.rev = 0.25; return A.play(n, o); }

  // ------------------------------------------------------------------ car doors: opened when they reach it, shut when they sit (js/board.js draws the body, and says how far a door stands open)
  function door(v, side, open) {
    var t = v.ty, c = Math.cos(v.yaw), s = Math.sin(v.yaw), x = (side || 1) * t.wid / 2, z = t.doorZ || 0, big = t.h > 2.1 || t.len > 6.2; if (far(v.pos) > 45) return;
    if (play(open ? 'car.open' : 'car.shut', v.pos.x + x * c + z * s, v.pos.y + 0.9, v.pos.z - x * s + z * c, { gain: open ? 0.34 : 0.5, ref: 4, rate: big ? 0.84 : t.wid < 1.82 ? 1.07 : 1, vary: 0.04, prio: 4, bus: 'cars' })) S.played.door++;
  }
  function shuts(t) { return t && !t.two && !t.air && !t.water; }
  var going = [];                                        // [vehicle, side, open already?, the time it shuts at the latest]
  function doors() {
    var B = RP.Board, i, j, g, L = B && B.list || []; for (i = 0; i < L.length; i++) { for (j = 0; j < going.length && going[j].o !== L[i]; j++); if (j === going.length && shut.indexOf(L[i]) < 0) { L[i].v && shuts(L[i].v.ty) && far(L[i].v.pos) < 45 && (going = going.filter(function (g) { return g.o || g.v !== L[i].v || g.open; })).push({ o: L[i], v: L[i].v, side: L[i].sd || 1, open: false, end: now + 3 }); } }
    for (i = going.length - 1; i >= 0; i--) {
      g = going[i]; if (g.from > now) continue; var d = g.o ? L.indexOf(g.o) >= 0 && B.door ? B.door(g.v) : null : now < g.end ? { side: g.side, open: 1 } : null; if (d) g.side = d.side;
      if (!g.open && (!d || d.open > 0.04)) { g.open = true; g.was = 0; door(g.v, g.side, true); g.min = now + 0.28; }      // (one who jumps in: still two sounds, and in that order)
      if (d) { if (g.was > 0.3 && d.open < 0.12) d = null; else g.was = Math.max(g.was || 0, d.open); } if (!d && now >= g.min) { door(g.v, g.side, false); going.splice(i, 1); if (g.o) shut.push(g.o); }
    }
    for (i = shut.length - 1; i >= 0; i--) if (L.indexOf(shut[i]) < 0) shut.splice(i, 1);
  }
  var shut = []; function seat(v) { if (!v || !shuts(v.ty) || RP.Board && RP.Board.list.some(function (o) { return o.v === v; })) return; going.push({ o: null, v: v, side: 1, open: false, from: now + 0.07, end: now + 0.65 }); }      // (a moment's wait: js/board.js may be about to draw this one, and then its door says when)
  RP.on('enter', seat); RP.on('leave', seat);

  // ------------------------------------------------------------------ made from noise: a second of a freewheel, two of claws and tags
  var made = {}, noise = null;
  function make(name) {
    if (made[name]) return made[name]; var c = A.ctx, r = 22050, n = r * (name === 'chain' ? 1 : name === 'rail' || name === 'tumble' ? 5 : 2), b = c.createBuffer(1, n, r), d = b.getChannelData(0), i, k, q;
    function tick(at, len, f, amp) { var y = 0, w = 0, a = Math.floor(at * r) % n; for (i = 0; i < len * r * 5; i++) { w = Math.sin(6.283 * f * i / r) * 0.5 + (Math.random() - 0.5); y += (w - y) * 0.75; d[(a + i) % n] += y * amp * Math.exp(-i / (len * r)); } }
    function ring(at, len, f, amp) { var a = Math.floor(at * r) % n; for (i = 0; i < len * r * 6; i++) d[(a + i) % n] += amp * Math.min(1, i / 22) * Math.exp(-i / (len * r)) * Math.sin(6.283 * f * i / r); }
    function hum(amp, f, t) { var y = 0, z = 0, a = 1 - Math.exp(-6.283 * f / r), h = Math.round(t * n / r) * 6.283 / n, m = Math.floor(r * 0.25), x = new Float32Array(n + m), e; for (i = 0; i < n + m + r; i++) { y += (Math.random() * 2 - 1 - y) * a; z += (y - z) * a; if (i >= r) x[i - r] = z; } for (i = 0; i < n; i++) { e = Math.min(1, i / m); d[i] += amp * ((x[i] * Math.sqrt(e) + (i < m ? x[n + i] * Math.sqrt(1 - e) : 0)) * 4 + Math.sin(h * i) * 0.14 + Math.sin(h * 2 * i) * 0.06); } }
    if (name === 'chain') { for (k = 0; k < 22; k++) tick(k / 22 + rnd(-0.003, 0.003), 0.0032, 3100 + (k % 2) * 500, k % 11 ? 0.32 : 0.55); }                                     // (a pawl over its teeth; one in eleven is louder: the hub isn't quite round)
    else if (name === 'tower' || name === 'mantel') for (k = 0; k < 2; k++) {                                                  // (tick, and a lower tock, a second each)
      var big = name === 'tower', F = big ? [[172, 0.09, 0.5], [610, 0.05, 0.34], [1430, 0.03, 0.2], [2890, 0.014, 0.14]] : [[1180, 0.018, 0.4], [2650, 0.011, 0.3], [4300, 0.006, 0.18]]; F.forEach(function (f) { ring(k + 0.01, f[1], f[0] * (k ? 0.87 : 1), f[2]); if (big) ring(k + 0.085, f[1] * 0.7, f[0] * 1.21, f[2] * 0.35); });      // (the big one: the pallet falls, and the wheel after it)
    } else if (name === 'rail') { hum(0.22, 210, 95); for (k = 0; k < 10; k++) { tick(k / 2 + rnd(-0.02, 0.02), 0.012, 900, 0.3); tick(k / 2 + 0.11, 0.01, 1050, 0.2); } }                                        // (small wheels, a joint in the rail every half second)
    else if (name === 'tumble') { hum(0.4, 150, 58); for (k = 0; k < 5; k++) { ring(k + rnd(0, 0.06), 0.07, 74, 0.5); ring(k + 0.45 + rnd(0, 0.08), 0.05, 96, 0.28); if (k === 1 || k === 3) tick(k + 0.7, 0.012, 2400, 0.22); } }      // (wet cloth goes over once a second, and somebody left a coin in a pocket)
    else for (k = 0; k < 16; k++) { q = k / 8 + (k % 2 ? 0.035 : 0) + rnd(-0.012, 0.012); tick(q, 0.0045, 1900 + rnd(0, 900), rnd(0.25, 0.5)); if (k % 4 === 1 || Math.random() < 0.15) { tick(q + 0.04, 0.03, 5200 + rnd(0, 700), 0.1); tick(q + 0.055, 0.026, 6700, 0.07); } }      // (four feet, and a tag that swings against its ring)
    return (made[name] = b);
  }
  function loop(name, g, ref) {   // one that goes along with something
    var c = A.ctx, s = c.createBufferSource(), a = c.createGain(), p = c.createPanner(); s.buffer = make(name); s.loop = true; p.panningModel = 'equalpower'; p.distanceModel = 'inverse'; p.refDistance = ref ? 2.5 : 2; p.rolloffFactor = 1.3; a.gain.value = 0; s.connect(a); a.connect(p); p.connect(ref ? A.bus.amb : A.bus.steps); s.start(0, Math.random());
    return { g: a, s: s, p: p, at: function (q, y, v, rate) { var t = c.currentTime; if (p.positionX) { p.positionX.setTargetAtTime(q.x, t, 0.03); p.positionY.setTargetAtTime(q.y + y, t, 0.03); p.positionZ.setTargetAtTime(q.z, t, 0.03); } else p.setPosition(q.x, q.y + y, q.z); a.gain.setTargetAtTime(v * g, t, 0.12); s.playbackRate.setTargetAtTime(rate, t, 0.1); }, stop: function () { a.gain.setTargetAtTime(0, c.currentTime, 0.08); s.stop(c.currentTime + 0.5); setTimeout(function () { p.disconnect(); }, 700); } };
  }
  var chain = null, claws = null;

  // ------------------------------------------------------------------ riders
  function riders() {
    var b = null, m = 22, i, j, r, d, L = [RP.Couriers && RP.Couriers.list, RP.Outings && RP.Outings.bikes]; for (j = 0; j < 2; j++) if (L[j]) for (i = 0; i < L[j].length; i++) {
      r = L[j][i]; if (!r.v || !r.v.pos) continue; d = far(r.v.pos); var sp = r.sp == null ? Math.abs(r.v.v || 0) : r.sp;
      if (r.v === (S.rider && S.rider.v)) d *= 0.7; if (d < m) { m = d; b = r; }
      if (j === 0 && d < 40) { if (sp < 1.2 && r.block && !(r.rang > now)) { r.rang = now + rnd(9, 20); if (r.block !== true && (r.block.state || r.block === RP.G.player || r.block.isPlayer) && play('bikebell', r.v.pos.x, r.v.pos.y + 1, r.v.pos.z, { gain: 0.36, ref: 5, bus: 'amb', vary: 0.06 })) S.played.bell++; } }      // (somebody on foot stands in the lane)
    }
    S.rider = b; if (!b) { if (chain) { chain.stop(); chain = null; } return; } var v = b.sp == null ? Math.abs(b.v.v || 0) : b.sp; if (!chain) chain = loop('chain', 0.85); chain.at(b.v.pos, 0.4, v > 0.5 ? Math.min(1, 0.35 + v / 9) : 0, Math.max(0.3, Math.min(1.7, v / 5.5)));
  }

  // ------------------------------------------------------------------ dogs: the nearest person who has some, all their dogs at once
  var barkT = 5;
  function dogs(dt) {
    var L = RP.Dogs && RP.Dogs.list, b = null, m = 13, i, d, n = 0, sp = 0; if (!L) return; for (i = 0; i < L.length; i++) { d = far(L[i].pos); if (d < m) { m = d; b = L[i]; } }
    S.pack = b ? b.m : null; if (b) for (i = 0; i < L.length; i++) if (L[i].m === b.m) { n++; sp = Math.max(sp, L[i].speed || 0); } S.n = n;
    if (!b) { if (claws) { claws.stop(); claws = null; } } else { if (!claws) { claws = loop('claws', 0.62); S.played.claws++; } claws.at(b.pos, 0.1, sp > 0.25 ? Math.min(1.5, 0.6 + n * 0.18) : 0, Math.max(0.7, Math.min(2, sp / 1.25 * (n > 2 ? 1.25 : 1)))); }
    if ((barkT -= dt) > 0) return; barkT = 0.5; for (i = 0; i < L.length; i++) {
      var a = L[i], why = fright && now - fright.t < 1.5 && Math.hypot(a.pos.x - fright.x, a.pos.z - fright.z) < 60; if (far(a.pos) > 60) continue; if (!why) for (d = i + 1; d < L.length; d++) if (L[d].m !== a.m && Math.hypot(L[d].pos.x - a.pos.x, L[d].pos.z - a.pos.z) < 5) { why = Math.random() < 0.3; break; }
      if (why && A.has('dog')) { if (bark(a)) { S.played.bark++; barkT = rnd(14, 30); } else barkT = 4; return; }
    }
  }
  function bark(a) { var small = a.breed && a.breed[0] < 0.7 || typeof a.breed === 'number' && a.breed > 2 && a.breed < 7; return play('dog', a.pos.x, a.pos.y + 0.6, a.pos.z, { gain: 0.42, ref: 6, bus: 'amb', rate: small ? 1.32 : 0.98, vary: 0.05, len: rnd(1.4, 3), rev: 0.5 }); }
  S.dog = function (x, z, a, b) { var L = RP.Dogs && RP.Dogs.list, i, d, m = b, w = null; if (L) for (i = 0; i < L.length; i++) { d = Math.hypot(L[i].pos.x - x, L[i].pos.z - z); if (d > a && d < m) { m = d; w = L[i]; } } return w; };      // (js/citysound.js: a dog that barks now and then is one that is there, when there is one)

  // ------------------------------------------------------------------ one thing in a room that never stops (js/citysound.js, KNOWN: own): the works behind Grand Central's clock, the book train under the
  // ceiling of the stacks, the dryers of a laundromat, a clock on the mantel in the homes one breaks into
  var OWN = { tower: [0.5, 2.5, ['hand', 'back', 'bench']], rail: [0.34, 2.4, null], tumble: [0.42, 1, ['dryer', 'machines', 'back', 'clerk']], mantel: [0.16, 1.2, ['mantel', 'parlour', 'living', 'desk']] }, own = null;
  function room() {
    var R = RP.Rooms && RP.Rooms.here, k = R && RP.CitySound && RP.CitySound.own, q, G, p, i, c = RP.R.camera.position; if (own && own.k !== k) { own.l.stop(); own = null; } if (!k || !OWN[k]) return; G = OWN[k]; if (!own) own = { k: k, l: loop(k, G[0], G[0]) };
    if (k === 'rail') { p = R.parts && R.parts.car0; p = p && (p.g || p.o || p.mesh || p.group); if (p && p.getWorldPosition) { q = p.getWorldPosition(_v || (_v = new THREE.Vector3())); own.l.at(q, 0, 1, 1); return; } }
    for (i = 0; G[2] && i < G[2].length && !(p = R.points && R.points[G[2][i]]); i++); p = p && p.x != null ? p : { x: c.x + 3, y: c.y - 1, z: c.z + 2 }; own.l.at(p, G[1], 1, 1);
  }
  var _v = null;

  // ------------------------------------------------------------------ a shot, a crash: those nearest catch their breath, not all in the same moment
  function start(q, k) { fright = { x: q.x, z: q.z, t: now }; var P = RP.Peds, n = 0, last = S.gaspT || -9; if (!P || !P.near || now - last < 4 || !A.ok) return; S.gaspT = now;
    var c = RP.R.camera.position, L = []; P.near(c.x, c.z, 15, function (m, d) { if (m.state !== 'down' && !m.keep && Math.hypot(m.pos.x - q.x, m.pos.z - q.z) < k) L.push([d, m]); }); L.sort(function (a, b) { return a[0] - b[0]; });
    if (!A.has('breath.gasp')) { A.load(['guns'], 3); return; } for (; n < Math.min(3, L.length); n++) (function (m, i) { setTimeout(function () { if (m.gone || !S.on) return; if (play('breath.gasp', m.pos.x, (m.pos.y || 0) + 1.55, m.pos.z, { gain: 0.3, ref: 2.5, rate: rnd(1.02, 1.34), bus: 'voice' in A.bus ? 'voice' : 'amb', len: 0.62, prio: 3 })) S.played.gasp++; play('cloth', m.pos.x, 1.1, m.pos.z, { gain: 0.2, ref: 2, bus: 'steps' }); }, 160 + i * rnd(90, 210)); })(L[n][1], n);
  }
  var seen = null; function shots() { var N = RP.Combat && RP.Combat.noises, i; if (!N || !N.length) { seen = null; return; } for (i = N.length - 1; i >= 0; i--) { var o = N[i]; if (o.ears || o.kind !== 'shot' && o.kind !== 'explosion') continue; o.ears = true; start(o.p, 60); return; } }
  RP.on('crash', function (o) { if (o && o.pos && (o.dv || 0) > 5) start(o.pos, 26); });

  S.restless = function () { barkT = 0; };               // (tests: another bark may come at once)
  S.stop = function () { if (chain) chain.stop(); if (claws) claws.stop(); if (own) own.l.stop(); chain = claws = own = null; going.length = 0; };
  S.tick = function (dt) { now += dt; doors(); S.acc = (S.acc || 0) + dt; if (S.acc < 0.09) return; riders(); dogs(S.acc); room(); shots(); S.acc = 0; };
  RP.sys.add('nearsound', { order: 90.6, clear: S.stop, frame: function (dt, sdt, on) { if (!S.on || !A.ok || !A.ready) return; if (on === false) { if (chain || claws || own) S.stop(); return; } S.tick(dt); } });
})();
