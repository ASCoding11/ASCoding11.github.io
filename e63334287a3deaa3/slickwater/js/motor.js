/*
 * What drives (RP.Motor): engines, tyres, wind and sirens for the car you're in and the ones that pass.
 *
 * Your own car is done properly: revs that climb, hang and drop as the gears change, loops recorded or worked out at four speeds blended
 * by the revs, duller when you lift off, then the road, the wind and the tyres on top. The cars round you are one loop each, for the
 * nearest few that move, bent by their speed towards or away from you (Doppler). Parked cars cost nothing.
 *
 * Helicopters (ty.air): the rotor close by, or only its beat from far off, and in the seat the beat through the floor and the turbine; harder as the blades bite, slapping when
 * it drops into its own wash. Boats: the revs run away when the propeller leaves the water, and the hull knocks on the waves.
 *
 * It reads RP.Vehicles.list: { pos, yaw, v (m/s), slip, screech, air, driver, dead, ty: { top, water, engine } }. What it can be told:
 *   ty.engine   'four' | 'sport' | 'v8' | 'diesel' | 'bike' | 'boat' (left out: guessed from the type)      ty.gears  how many
 *   v.siren     'wail' | 'yelp' | true: the siren sounds from it        v.thr  0 to 1, how hard its driver presses (left out: worked out)
 *   RP.Motor.list = function () { return [...]; }   more things with { pos, yaw, v, ty } to be heard, if traffic isn't in Vehicles.list
 */
(function () {
  'use strict';
  var A = RP.Audio, M = RP.Motor = { list: null, rpm: 0, gear: 0, near: 0 }, loading = false, me = null, others = [], sirens = [], _q = [], SMALL = RP.touch || /Mobi/.test(navigator.userAgent), MANY = SMALL ? 4 : 8, tick = 0;
  // revs of the four loops (as in tools/sound/engine.py), the red line, gears (each one's top speed as a share of the car's), how loud
  var KIND = M.KIND = {
    four: { at: [990, 2000, 3500, 5600], idle: 850, red: 6100, gears: [0.2, 0.38, 0.6, 0.82, 1.08], g: 0.5 }, sport: { at: [860, 2400, 4400, 7200], idle: 900, red: 7600, gears: [0.24, 0.42, 0.61, 0.8, 1.06], g: 0.6 }, v8: { at: [800, 1700, 3100, 5200], idle: 700, red: 5600, gears: [0.26, 0.46, 0.72, 1.08], g: 0.62 },
    diesel: { at: [620, 1100, 1700, 2400], idle: 620, red: 2500, gears: [0.12, 0.22, 0.36, 0.54, 0.76, 1.06], g: 0.65 }, bike: { at: [1150, 2800, 5000, 8000], idle: 1200, red: 8800, gears: [0.25, 0.42, 0.6, 0.8, 1.05], g: 0.55 }, boat: { at: [650, 1400, 2500, 3900], idle: 700, red: 4100, gears: [1.02], g: 0.6 }
  };
  KIND.ebike = Object.assign({}, KIND.bike, { g: 0.035, as: 'bike' });      // (an electric one: the motorcycle's hum, a long way down)
  M.kind = function (v) { var t = v.ty || {}, n = (v.type || t.kind || ''); if (/ebike/.test(n + (t.kind || ''))) return 'ebike'; n = (v.type || '') + ' ' + (t.name || ''); return KIND[t.engine] ? t.engine : t.water ? 'boat' : /truck|bus|van|lorry|fire|garbage/i.test(n) ? 'diesel' : /bike|moto|scoot/i.test(n) ? 'bike' : /spider|sport|super/i.test(n) ? 'sport' : /polic|cruiser|muscle|suv|pick/i.test(n) ? 'v8' : t.top > 42 ? 'sport' : 'four'; };
  function pack() { if (A.has('eng.four.1')) return true; if (!loading) { loading = true; A.load(['cars'], 1).then(function () { loading = false; }); } return false; }

  // ------------------------------------------------------------------ yours
  function start(v) {
    var k = M.kind(v), K = KIND[k], L = []; for (var i = 0; i < 4; i++) L.push(A.loop('eng.' + (K.as || k) + '.' + i, { gain: 0, bus: 'cars', lp: 3000, fade: 0.05 }));
    me = { v: v, k: K, L: L, rpm: 0, want: 0, gear: 0, load: 0, cut: 0, was: v.v, road: A.loop('road', { gain: 0, bus: 'cars', lp: 900 }), air: A.loop('air', { gain: 0, bus: 'cars', lp: 2500 }), wet: A.loop('wet', { gain: 0, bus: 'cars' }), setts: A.loop('setts', { gain: 0, bus: 'cars', lp: 3000 }), on: 0, look: 0, skid: A.loop('skid', { gain: 0, bus: 'cars', fade: 0.02 }), slip: 0 };
    if (!v.dead) A.play('eng.start', { bus: 'cars', gain: 0.4 }); me.hold = 0.45;
  }
  function stop() { if (!me) return; me.L.concat(me.road, me.air, me.wet, me.setts, me.skid).forEach(function (l) { if (l) l.stop(0.18); }); me = null; }
  function mine(v, dt) {
    if (me && me.v !== v) stop(); if (!v || v.ty.air) return; if (!me) start(v); var K = me.k, ty = v.ty, sp = Math.abs(v.v), u = sp / ty.top, G = K.gears, i, acc = (v.v - me.was) / Math.max(dt, 0.001); me.was = v.v;
    var thr = v.thr != null ? v.thr : RP.In && RP.In.move ? Math.abs(RP.In.move.y) * (RP.In.move.y * v.v < -0.5 ? 0 : 1) : acc > 0.5 ? 1 : 0; if (v.dead) thr = 0;
    me.hold = Math.max(0, me.hold - dt); me.cut = Math.max(0, me.cut - dt); me.load += ((me.cut > 0 ? 0 : thr) - me.load) * Math.min(1, dt * 9);
    // gears: up near the red line when you press, sooner when you don't; down when the revs would be low
    if (ty.water) { me.want = v.air && thr > 0.2 ? K.red * 1.04 : K.idle + (K.red - K.idle) * Math.min(1, u * 0.75 + thr * 0.3); hull(v, u, dt); }
    else {
      var up = 0.72 + 0.24 * thr, share = u / G[me.gear]; if (me.cut <= 0) { if (share > up && me.gear < G.length - 1) { me.gear++; me.cut = 0.16; } else if (me.gear > 0 && u / G[me.gear - 1] < up - 0.3) { me.gear--; me.cut = 0.1; } }
      share = u / G[me.gear]; me.want = Math.max(K.idle, K.red * share); if (me.gear === 0) me.want = Math.max(me.want, K.idle + thr * (K.red * 0.32) * (1 - Math.min(1, share * 1.6))); if (v.air) me.want = K.idle + (K.red - K.idle) * thr * 0.95; me.want = Math.min(me.want + (v.screech ? K.red * 0.08 * thr : 0), K.red);
    }
    me.rpm = me.rpm || K.idle; me.rpm += (me.want - me.rpm) * Math.min(1, dt * (me.want > me.rpm ? 7 : 5)); var r = me.rpm, g = v.dead || me.hold > 0.2 ? 0 : K.g * (0.34 + 0.4 * me.load + 0.26 * r / K.red); M.rpm = r; M.gear = me.gear;
    for (i = 0; i < 4; i++) {
      var a = K.at[i], lo = K.at[i - 1], hi = K.at[i + 1], w = r <= a ? (lo ? Math.max(0, (r - lo) / (a - lo)) : 1) : hi ? Math.max(0, 1 - (r - a) / (hi - a)) : 1, l = me.L[i]; if (!l) continue; l.gain(Math.sin(w * Math.PI / 2) * g, 0.05); l.rate(Math.max(0.4, Math.min(2.5, r / a)), 0.04); l.lp(700 + 1500 * r / K.red + 5200 * me.load, 0.08);
    }
    var on = !v.air && !ty.water, wet = RP.Weather ? RP.Weather.wet || 0 : 0; if (me.road) { me.road.gain(on ? Math.min(0.5, u * 0.55) : 0, 0.12); me.road.rate(0.7 + u * 0.7); }
    if ((me.look -= dt) < 0) { me.look = 0.12; me.on = !ty.water && A.stones(v.pos.x, v.pos.z) ? 1 : 0; } if (me.setts) { me.setts.gain(on && me.on ? Math.min(0.6, sp / 11) : 0, 0.06); me.setts.rate(Math.max(0.35, Math.min(2.4, sp / 8)), 0.08); }      // (Belgian block: slower than it feels)
    if (me.air) { me.air.gain(Math.min(0.55, u * u * (ty.open ? 0.75 : 0.4) + (ty.water ? u * 0.3 : 0)), 0.2); me.air.rate(0.7 + u * 0.6); } if (me.wet) me.wet.gain(ty.water ? (v.air ? 0.02 : 0.05 + u * 0.5) : on ? wet * Math.min(0.4, u * 0.8) : 0, 0.15);
    var s = v.screech ? Math.min(1, Math.abs(v.slip || 0) * 1.6 + 0.25) * (1 - wet * 0.65) : 0; me.slip += (s - me.slip) * Math.min(1, dt * 14); if (me.skid) { me.skid.gain(me.slip * 0.5, 0.03); me.skid.rate(0.88 + 0.16 * me.slip + 0.1 * u); }
  }

  // the bow on the waves: seldom at a crawl, several a second flat out, harder in rough water. (The big slaps after a jump are js/boats.js's.)
  var knock = 0; function hull(v, u, dt) {
    if (v.air || u < 0.18) return; if ((knock -= dt * (0.4 + u * 1.8 + (RP.Weather && RP.Weather.rain || 0))) > 0) return; knock = 0.35 + Math.random() * 0.75; if (rotorPack()) A.play('hull', { gain: 0.1 + 0.4 * u * Math.random(), rate: 0.85 + 0.3 * u, bus: 'cars', prio: 2, vary: 0.1 });
  }
  var asking = false; function rotorPack() { if (A.has('rotor.near')) return true; if (!asking) { asking = true; A.load(['rotor']).then(function () { asking = false; }); } return false; }

  // ------------------------------------------------------------------ helicopters: the nearest one, yours or not
  A.not.heli = true; var fly = null; M.fly = null;
  var unit = { ty: { air: true }, spool: 1, pos: { x: 0, y: 0, z: 0 }, vy: 0 }; function own_(v) { return v && v.ty && v.ty.air && v.spool > 0.03; }
  function rotor(ear, dt, own) {
    var L = RP.Vehicles && RP.Vehicles.list, b = null, bd = 1400, i, v, d; if (L) for (i = 0; i < L.length; i++) { v = L[i]; if (!v.ty || !v.ty.air || !(v.spool > 0.03)) continue; d = v === own ? 0 : Math.hypot(v.pos.x - ear.x, v.pos.y - ear.y, v.pos.z - ear.z); if (d < bd) { bd = d; b = v; } }
    var u = RP.Police && RP.Police.heli; if (u && !own_(own) && (d = Math.hypot(u.x - ear.x, u.y - ear.y, u.z - ear.z)) < bd) { unit.pos.x = u.x; unit.pos.y = u.y; unit.pos.z = u.z; unit.vx = u.vx || 0; unit.vz = u.vz || 0; unit.w = 0; b = unit; }      // (the patrol's is no vehicle of js/vehicles.js, and was silent)
    if (fly && fly.v !== b) { [fly.near, fly.far, fly.seat, fly.wind].forEach(function (l) { l && l.stop(0.3); }); fly = M.fly = null; } if (!b || !rotorPack()) return; v = b; var P = v.rpos || v.pos;
    if (!fly) fly = M.fly = { v: v, load: 0.5, far: A.loop('rotor.far', { pos: P, gain: 0, bus: 'cars', ref: 55, roll: 0.9, lp: 900, rev: 0.25 }), near: A.loop('rotor.near', { pos: P, gain: 0, bus: 'cars', ref: 13, roll: 1.15, lp: 9000, rev: 0.15 }), seat: A.loop('rotor.in', { gain: 0, bus: 'cars', lp: 6000 }), wind: A.loop('air', { gain: 0, bus: 'cars', lp: 2500 }) }; if (!fly.near || !fly.far || !fly.seat) { fly = null; return; }
    var q = v.ctl || {}, s = Math.min(1, v.spool), on = v === own, sp = Math.hypot(v.vx || 0, v.vz || 0), vy = v.vy || 0, bite = Math.max(0, Math.min(1, 0.45 + (q.lift || 0) * 0.35 + Math.abs(q.throttle || 0) * 0.12 + Math.min(0.2, sp / 200))), slap = v.high > 3 && vy < -2.5 && sp < 22 ? Math.min(1, (-vy - 2.5) / 5) : Math.min(0.5, Math.abs(v.w || 0) * 0.4);
    fly.load += (bite - fly.load) * Math.min(1, dt * 3); fly.slap = (fly.slap || 0) + (slap - (fly.slap || 0)) * Math.min(1, dt * 4); var l = fly.load, r = (0.42 + 0.58 * s) * (1 - 0.045 * (l - 0.45)), g = s * s, dx = P.x - ear.x, dy = P.y - ear.y, dz = P.z - ear.z, dd = Math.hypot(dx, dy, dz) || 1, dop = 1;
    if (!on) dop = 343 / Math.max(240, 343 + ((v.vx || 0) * dx + vy * dy + (v.vz || 0) * dz) / dd); var under = Math.max(0, Math.min(1, dy / dd)), nk = 1 - Math.max(0, Math.min(1, (dd - 45) / 130));       // (the blades throw their sound down: under it is the loudest place)
    fly.near.at(P.x, P.y + 2.4, P.z); fly.far.at(P.x, P.y + 2.4, P.z); fly.near.rate(r * dop, 0.12); fly.far.rate(r * dop, 0.12); fly.seat.rate(r, 0.12);
    fly.near.gain(2.6 * g * (on ? 0.24 : (0.55 + 0.35 * l + 0.25 * under) * (0.15 + 0.85 * nk)), 0.12); fly.near.lp(on ? 1500 : 2500 + 6500 * nk, 0.2); fly.far.gain(2 * g * (on ? 0.1 * fly.slap : (0.5 + 0.3 * l + 0.3 * under) * (1 - 0.6 * nk) + fly.slap * 0.5), 0.12); fly.far.lp(on ? 700 : 380 + 900 * Math.max(0, 1 - dd / 500), 0.2);
    fly.seat.gain(on ? 1.8 * g * (0.3 + 0.32 * l + 0.2 * fly.slap) : 0, 0.12); fly.seat.lp(1200 + 4800 * l, 0.2); if (fly.wind) { var w = Math.min(1, Math.hypot(sp, vy) / 65); fly.wind.gain(on ? 0.65 * w * w + 0.05 * g : 0, 0.25); fly.wind.rate(0.75 + 0.6 * w, 0.2); }
  }

  // ------------------------------------------------------------------ the others
  function closest(ear, out) {
    var L = RP.Vehicles ? RP.Vehicles.list : [], X = M.list ? M.list() : null, own = RP.G && RP.G.player && (RP.G.player.vehicle || (RP.G.player.car && RP.G.player.car.pos ? RP.G.player.car : null)); out.length = 0;
    for (var pass = 0; pass < 2; pass++) { var S = pass ? X : L; if (!S) continue; for (var i = 0; i < S.length; i++) { var v = S[i]; if (!v || v === own || v.dead || v.ty && v.ty.air || !v.pos || !(v.driver || Math.abs(v.v || 0) > 0.4 || v.on || v.siren)) continue; var dx = v.pos.x - ear.x, dz = v.pos.z - ear.z, d = dx * dx + dz * dz; if (d > 8100) continue; v._ear = d * (v.siren ? 0.2 : 1); out.push(v); } }
    out.sort(function (a, b) { return a._ear - b._ear; }); if (out.length > MANY) out.length = MANY; return out;
  }
  function pass(ear, evx, evz) {
    var L = closest(ear, _q), i, j, o, v, wet = RP.Weather && RP.Weather.wet || 0; M.near = L.length;
    for (i = others.length - 1; i >= 0; i--) { o = others[i]; if (L.indexOf(o.v) < 0) { o.eng.stop(0.2); if (o.tyre) o.tyre.stop(0.2); if (o.setts) o.setts.stop(0.2); if (o.wet) o.wet.stop(0.2); others.splice(i, 1); } }
    for (i = 0; i < L.length; i++) {
      v = L[i]; o = null; for (j = 0; j < others.length; j++) if (others[j].v === v) { o = others[j]; break; }
      if (!o) { var k = M.kind(v), K = KIND[k]; o = { v: v, K: K, n: 0, was: v.v || 0, load: 0.3, eng: A.loop('eng.' + (K.as || k) + '.1', { pos: v.pos, gain: 0, bus: 'cars', ref: 4, roll: 1.15, lp: 2500, rev: 0.12, fade: 0.2 }), tyre: A.loop(v.ty && v.ty.water ? 'wet' : 'tyre', { pos: v.pos, gain: 0, bus: 'cars', ref: 3.5, roll: 1.2, fade: 0.2 }) }; if (!o.eng) return; others.push(o); }
      var sp = Math.abs(v.v || 0), u = sp / ((v.ty && v.ty.top) || 30), G = o.K.gears, q = 0; while (q < G.length - 1 && u > G[q] * 0.7) q++; var r = Math.max(o.K.idle, o.K.red * Math.min(1, u / G[q]) * 0.8), dx = v.pos.x - ear.x, dz = v.pos.z - ear.z, d = Math.hypot(dx, dz) || 1;
      o.load += (((v.v - o.was) * 10 > 0.6 ? 1 : 0.25) - o.load) * 0.25; o.was = v.v; var away = ((Math.sin(v.yaw || 0) * (v.v || 0) - evx) * dx + (Math.cos(v.yaw || 0) * (v.v || 0) - evz) * dz) / d, dop = 343 / Math.max(250, 343 + away);
      o.eng.at(v.pos.x, v.pos.y + 0.5, v.pos.z); o.eng.rate(Math.min(2.2, Math.max(0.42, r / o.K.at[1])) * dop, 0.12); o.eng.gain(o.K.g * (0.24 + 0.3 * o.load + 0.16 * u), 0.15); o.eng.lp(900 + 2600 * o.load, 0.2); if (o.tyre) { o.tyre.at(v.pos.x, v.pos.y, v.pos.z); o.tyre.gain(Math.min(1.3, sp / 13) * (1 - wet * 0.3), 0.15); o.tyre.rate((0.8 + u * 0.5) * dop, 0.12); }
      if (!(v.ty && v.ty.water)) { var st = d < 45 && sp > 0.8 && A.stones(v.pos.x, v.pos.z); if (st && !o.setts) o.setts = A.loop('setts', { pos: v.pos, gain: 0, bus: 'cars', ref: 3.5, roll: 1.15, fade: 0.15 }); if (o.setts) { if (!st) { o.setts.stop(0.2); o.setts = null; } else { o.setts.at(v.pos.x, v.pos.y, v.pos.z); o.setts.gain(Math.min(1.1, sp / 9), 0.12); o.setts.rate(Math.max(0.35, Math.min(2.2, sp / 8)) * dop, 0.12); } } }
      // tyres on a wet road hiss: the sound that says it is raining, even with your back to the traffic
      if (!(v.ty && v.ty.water)) { var hs = wet > 0.25 && sp > 1.5 && d < 70; if (hs && !o.wet) o.wet = A.loop('wet', { pos: v.pos, gain: 0, bus: 'cars', ref: 4.5, roll: 1.15, fade: 0.25 }); if (o.wet) { if (!hs) { o.wet.stop(0.3); o.wet = null; } else { o.wet.at(v.pos.x, v.pos.y, v.pos.z); o.wet.gain(wet * Math.min(0.75, sp / 16), 0.15); o.wet.rate((0.8 + 0.35 * Math.min(1, sp / 20)) * dop, 0.12); } } }
      if (v.screech && !o.n) { A.play('skid', { pos: v.pos, gain: 0.5, bus: 'cars', ref: 6, len: 0.9 }); o.n = 12; } if (o.n) o.n--;
    }
    // sirens: heard from much further than engines, two at a time
    var V = RP.Vehicles ? RP.Vehicles.list : [], X = M.list ? M.list() : null, best = _s; best[0] = best[1] = null; var d0 = 1e9, d1 = 1e9;
    for (var ps = 0; ps < 2; ps++) { var S = ps ? X : V; if (S) for (i = 0; i < S.length; i++) { v = S[i]; if (!v || !v.siren || v.dead) continue; d = Math.hypot(v.pos.x - ear.x, v.pos.z - ear.z); if (d > 500) continue; if (d < d0) { d1 = d0; best[1] = best[0]; d0 = d; best[0] = v; } else if (d < d1) { d1 = d; best[1] = v; } } }
    for (i = sirens.length - 1; i >= 0; i--) { o = sirens[i]; if ((o.v !== best[0] && o.v !== best[1]) || o.mode !== (o.v.siren === 'yelp' ? 'yelp' : 'wail')) { o.l.stop(0.15); sirens.splice(i, 1); } }
    for (i = 0; i < 2; i++) {
      v = best[i]; if (!v) continue; o = null; for (j = 0; j < sirens.length; j++) if (sirens[j].v === v) o = sirens[j]; if (!o) { var md = v.siren === 'yelp' ? 'yelp' : 'wail', l = A.loop('siren.' + md, { pos: v.pos, gain: 0, bus: 'cars', ref: 11, roll: 0.95, lp: 6000, rev: 0.45, rate: i ? 1.035 : 1 }); if (!l) return; sirens.push(o = { v: v, mode: md, l: l, r: i ? 1.035 : 1 }); }
      dx = v.pos.x - ear.x; dz = v.pos.z - ear.z; d = Math.hypot(dx, dz) || 1; away = ((Math.sin(v.yaw || 0) * (v.v || 0) - evx) * dx + (Math.cos(v.yaw || 0) * (v.v || 0) - evz) * dz) / d; o.l.at(v.pos.x, v.pos.y + 1.4, v.pos.z); o.l.rate(o.r * 343 / Math.max(250, 343 + away), 0.1); o.l.gain(me && !me.v.ty.open ? 0.16 : 0.25, 0.15); o.l.lp(Math.max(900, 6500 - d * 14), 0.2);
    }
  }
  var _s = [null, null], ex = 0, ez = 0, has = false;
  M.stop = function () { stop(); others.forEach(function (o) { o.eng.stop(0.1); if (o.tyre) o.tyre.stop(0.1); if (o.setts) o.setts.stop(0.1); if (o.wet) o.wet.stop(0.1); }); sirens.forEach(function (o) { o.l.stop(0.1); }); if (fly) { [fly.near, fly.far, fly.seat, fly.wind].forEach(function (l) { l && l.stop(0.2); }); fly = M.fly = null; } others = []; sirens = []; has = false; };
  M.tick = function (ear, dt) {                          // every frame; the others ten times a second
    var p = RP.G && RP.G.player, v = p && (p.vehicle || (p.car && p.car.pos ? p.car : null)); if (!pack()) return; if (A.sfxBus.gain) A.sfxBus.gain.value = 0;      // (the old engine in vehicles.js plays into this one: silent once the real ones are here)
    mine(v, dt); rotor(ear, dt, v); tick += dt; if (tick < 0.1) return; var vx = has ? (ear.x - ex) / tick : 0, vz = has ? (ear.z - ez) / tick : 0; if (vx * vx + vz * vz > 6400) vx = vz = 0; ex = ear.x; ez = ear.z; has = true; tick = 0; pass(ear, vx, vz);
  };
  RP.sys.add('motor', { order: 92, clear: function () { M.stop(); }, frame: function (dt, sdt, on) { if (!A.ok || !A.ready) return; if (!on || !sdt) { return; } M.tick(RP.R.camera.position, sdt); } });
})();
