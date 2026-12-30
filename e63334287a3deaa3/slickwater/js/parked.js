/*
 * The cars at the kerb (RP.Parked): some 90,000 of them, where the tiles of the city say. Only those near enough to be seen are drawn (in the
 * same batched draws as every other car, cars.js), only those within 60 m are solid, and any of them becomes a real one (vehicles.js) the
 * moment somebody takes it, drives into it or shoots it.
 *
 *   hold E at the driver's door: picks the lock (quiet, about two seconds) · F: breaks the window (at once, loud, and some have alarms)
 *   RP.Parked.wake(box or car) → v         makes it a real vehicle       RP.Parked.nearest(x, z, r) → the car nearest to a place
 *   RP.Parked.clearAt(x, z, r)             nobody parks there (a mission's kerb, a garage's door)
 *   RP.Parked.keep(v)                      it is yours from now on: saved, and waiting at the garage
 *   RP.Parked.mine() → [{ kind, hex }]     RP.Parked.bring(i, x, z, yaw) → v    puts one of yours down
 *   RP.Parked.stand(name, [{ x, y, z, yaw, k, hex }])   cars in a yard (js/sets/kit.js), all of them together; null takes them away
 *   RP.Parked.stow(v, thing) → true        into the boot, when there is room (v.boot, V.ROOM); RP.Parked.unload(v) → what was in it
 * Which kind stands where, its colour and its dirt come from the place itself, so a street looks the same when you come back.
 */
(function () {
  'use strict';
  var M = RP.M, W = RP.W, C = RP.Cars, V = RP.Vehicles, P = RP.Parked = { n: 0, shown: 0 };
  // how often each is seen at a kerb. Richer streets have more of the last ones
  var MIX = { saloon: 20, crossover: 21, suv: 13, hatch: 12, minivan: 6, pickup: 5, van: 5, blackcar: 4, cab: 2, cabsuv: 3, muscle: 1.6, sports: 1.2, scooter: 1.4 };
  // and where: what differs from that list in a part of the city (X.district of js/traffic.js; Harlem is uptown north of 96th Street). Work stands at Midtown's kerbs
  var HERE = {
    midtown: { saloon: 14, crossover: 15, suv: 15, hatch: 4, van: 20, blackcar: 13, cab: 5, cabsuv: 4, pickup: 5 },
    finance: { saloon: 15, crossover: 15, suv: 15, hatch: 4, van: 15, blackcar: 14, cab: 3 },
    uptown: { crossover: 27, suv: 20, hatch: 7, van: 3, pickup: 2, blackcar: 6, sports: 2.2, muscle: 0.6, cab: 1, cabsuv: 1.5 },
    harlem: { saloon: 26, minivan: 8, pickup: 4, blackcar: 5, muscle: 2.4, sports: 0.6 },
    village: { hatch: 15, suv: 11, scooter: 2.6, blackcar: 3 }, china: { van: 19, minivan: 11, hatch: 9, suv: 9, blackcar: 2 }
  }, SUM = {};
  var ROOM = V.ROOM = { saloon: 6, cab: 6, patrol: 6, suv: 10, cabsuv: 8, patrolsuv: 8, hatch: 4, crossover: 7, blackcar: 6, pickup: 14, minivan: 12, sports: 2, muscle: 4, van: 30, ambulance: 10, foodtruck: 12, boxtruck: 60, bus: 20, garbage: 40, fire: 10, motorbike: 0, ebike: 0, scooter: 0, icecream: 12, tagtruck: 60, schoolbus: 20, topdeck: 20 };
  var kinds = [], tiles = [], all = {}, taken = {}, holes = [], boxes = [], SOLID = 60;

  // where only one kind stands [x from, x to, z from, z to, kinds]: the cab stand under the bus terminal (js/city/landmarks/timessquare.js)
  var ONLY = [[-388, -338, 324.6, 327.4, ['cab', 'cabsuv', 'cab']]];
  function only(x, z, q) { for (var i = 0; i < ONLY.length; i++) { var o = ONLY[i]; if (x > o[0] && x < o[1] && z > o[2] && z < o[3]) return o[4][Math.floor(q * o[4].length)]; } return null; }
  function hash(x, z) { var n = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return n - Math.floor(n); }
  function place(x, z) { var d = RP.Traffic && RP.Traffic.district ? RP.Traffic.district(x, z) : ''; return d === 'uptown' && z < -4120 ? 'harlem' : HERE[d] ? d : ''; }
  function share(k, d) { var h = HERE[d]; return h && h[k] != null ? h[k] : MIX[k]; }
  function choose(r, x, z) { var d = place(x, z), i; if (!SUM[d] || SUM[d].n !== kinds.length) { SUM[d] = { n: kinds.length, s: 0 }; for (i = 0; i < kinds.length; i++) SUM[d].s += share(kinds[i], d); } r *= SUM[d].s; for (i = 0; i < kinds.length; i++) { r -= share(kinds[i], d); if (r < 0) return kinds[i]; } return kinds[0]; }
  // (on a drive or a ramp nobody parks in a lane: ten stood along the ramp by East 16th Street)
  function driven(x, z, yaw) { var B = RP.Props, s = Math.sin(yaw) * 1.8, c = Math.cos(yaw) * 1.8, i, h; if (!B || !B.lane) return false; for (i = -1; i < 2; i++) { h = B.lane(x + s * i, z + c * i, 1.65); if (h && (h.e.kind !== 'street' || h.e.name === 'FDR Drive')) return true; } return false; }
  function tileIn(t) {
    var A = t.props && t.props[3]; if (!A || !kinds.length || all[t.k]) return; var n = A.length / 6, L = [];
    for (var i = 0; i < n; i++) { var x = A[i * 6], z = A[i * 6 + 2], id = Math.round(x * 4) + '_' + Math.round(z * 4); if (taken[id] || t.kinds && t.kinds[Math.floor((z - t.z0) * 2) * 512 + Math.floor((x - t.x0) * 2)] === 15) continue;   // (15: water; six stood in the Lake)
       var r = hash(x, z), q = hash(z, x), k = only(x, z, q) || choose(r, x, z), yaw = A[i * 6 + 3] + (q - 0.5) * 0.045 + (k === 'scooter' ? 0.95 : 0);   // (a scooter stands at a slant to the kerb)
      if (driven(x, z, yaw)) continue;
      L.push({ x: x + (q - 0.5) * 0.16, y: A[i * 6 + 1] + (RP.Overpass ? RP.Overpass.at(x, z) : 0), z: z + (r - 0.5) * 0.16, yaw: yaw, k: k, r: r, q: q, id: id, h: null, box: null, t: t.k, gone: false }); }
    L.forEach(function (c) { if (!C.has(c.k)) { c.want = c.k; c.lean = c.k === 'scooter' ? 0.95 : 0; c.k = first(c.q); c.yaw -= c.lean; } });
    all[t.k] = { t: t, L: L, at: 0 }; tiles.push(all[t.k]); P.n += L.length;
  }
  // (until its own shapes are through, another car that is there stands in its place, and stays as long as you see it)
  function first(r) { var L = kinds.filter(C.has); return L[Math.floor(r * 7919) % L.length] || 'saloon'; }
  P.stand = function (name, list) {
    if (all[name]) tileOut({ k: name }); if (!list || !list.length) return; var x = 0, z = 0; list.forEach(function (c) { x += c.x / list.length; z += c.z / list.length; });
    var L = list.map(function (c, i) { var q = hash(c.z, c.x), k = c.k; return { x: c.x, y: c.y, z: c.z, yaw: c.yaw, k: C.has(k) ? k : null, want: C.has(k) ? null : k, lean: 0, hex: c.hex, r: hash(c.x, c.z), q: q, id: name + i, h: null, box: null, t: name, gone: false }; });
    all[name] = { t: { k: name, x0: x - 128, z0: z - 128 }, L: L, at: 0 }; tiles.push(all[name]); P.n += L.length;
  };
  function hue(c) { return c.hex || C.colour(c.k, c.q); }
  function tileOut(t) { var o = all[t.k]; if (!o) return; o.L.forEach(hide); tiles.splice(tiles.indexOf(o), 1); P.n -= o.L.length; delete all[t.k]; }
  function hide(c) { if (c.h) { C.free(c.h); c.h = null; P.shown--; } soft(c); }
  function soft(c) { if (c.box) { W.drop(c.box); if (boxes.length < 200) boxes.push(c.box); c.box = null; } }
  function solid(c) {
    var K = C.kinds[c.k], b = boxes.pop() || {}, s = Math.sin(c.yaw), co = Math.cos(c.yaw); b.x = c.x + s * (K.oz || 0); b.z = c.z + co * (K.oz || 0); b.y0 = c.y + 0.05; b.y1 = c.y + K.H; b.hx = K.W / 2; b.hz = K.L / 2; b.yaw = c.yaw; b.mat = 'car'; b.kind = 'car'; b.cover = true; b.dyn = true; b.parked = c; b.veh = null; b._cv = null; b.onHit = hit; c.box = W.addBox(b);
  }
  function hit(h, dir, def) { var v = P.wake(this && this.parked ? this : h.box); if (v) v.box.onHit(h, dir, def); }

  // ------------------------------------------------------------------ each frame a part of them is looked at
  function look(c, cam) {
    if (c.gone) return; if (!c.k) c.k = first(c.q); if (c.want && !c.h && C.has(c.want)) { soft(c); c.k = c.want; c.want = null; c.yaw += c.lean; }
    var dx = c.x - cam.x, dz = c.z - cam.z, d = Math.sqrt(dx * dx + dz * dz + (c.y - cam.y) * (c.y - cam.y)), l = C.lodAt(d, c.h ? c.h.lvl : 4);
    if (l > 3.5) { if (c.h) { C.free(c.h); c.h = null; P.shown--; } }
    else { if (!c.h) { if (C.left() < C.KEPT) return; c.h = C.add(c.k, hue(c), c.q * 65535 | 0); if (!c.h) return; P.shown++; C.dirt(c.h, 0.1 + c.r * c.r * 0.75); C.wheels(c.h, (c.q - 0.5) * 0.5 * (c.r > 0.6 ? 1 : 0.15), c.q * 6); C.put(c.h, c.x, c.y, c.z, c.yaw, 0, 0); } if (c.h.lvl !== l) C.lod(c.h, l); }
    var f = RP.G.focus || cam, e = Math.hypot(c.x - f.x, c.z - f.z); if (e < SOLID) { if (!c.box) solid(c); } else if (c.box && e > SOLID + 12) soft(c);
  }
  var last = { x: 0, y: 0, z: 0, v: 1 };
  P.frame = function () {
    if (!tiles.length) return; var cam = RP.R.camera.position, far = C.REACH[RP.R.qname][3] + 30, z = C.view(), first = P.shown < 5 || Math.abs(cam.x - last.x) + Math.abs(cam.z - last.z) + Math.abs(cam.y - last.y) > 15 || z < last.v * 0.75, i, j; last.x = cam.x; last.y = cam.y; last.z = cam.z; last.v = z;   // (all of them at once after a cut, or when a scope comes up)
    for (i = 0; i < tiles.length; i++) {
      var o = tiles[i], t = o.t, dx = Math.max(t.x0 - cam.x, 0, cam.x - t.x0 - 256), dz = Math.max(t.z0 - cam.z, 0, cam.z - t.z0 - 256), d = Math.sqrt(dx * dx + dz * dz), n = o.L.length; if (!n) continue; if (d > far && !o.on) continue; o.on = d <= far;
      // the tile you're in more often than the rest
      var m = first || !o.on ? n : Math.ceil(n * (d < 40 ? 0.34 : 0.10)); for (j = 0; j < m; j++) { if (o.at >= n) o.at = 0; look(o.L[o.at++], cam); }
    }
    // a taken car left far behind is towed away
    if ((P._t = (P._t || 0) + 1) % 60 === 0) for (i = V.list.length - 1; i >= 0; i--) { var v = V.list[i]; if (v.fromKerb && !v.driver && !v.ctl && !v.keep && Math.hypot(v.pos.x - cam.x, v.pos.z - cam.z) > 260) V.remove(v); }
  };

  // ------------------------------------------------------------------ taking one
  P.wake = function (b) {
    var c = b && b.parked || b; if (!c || c.gone || !c.k) return null; c.gone = true; taken[c.id] = 1; var hex = hue(c), h = c.h; if (h) P.shown--; c.h = null; soft(c);
    var v = V.spawn(c.k, c.x, c.z, c.yaw, hex, c.y, c.q * 65535 | 0); if (!v) return null; if (h) { C.free(v.h); v.h = h; v.num = h.num; v.turn = c.q * 6; v.dirt = h.dirty; } v.fromKerb = true; v.taken = true; v.locked = c.r > 0.07; return v;
  };
  P.nearest = function (x, z, r) { var best = null, bd = r || 4; for (var i = 0; i < tiles.length; i++) { var o = tiles[i]; if (x < o.t.x0 - 6 || x > o.t.x0 + 262 || z < o.t.z0 - 6 || z > o.t.z0 + 262) continue; for (var j = 0; j < o.L.length; j++) { var c = o.L[j]; if (c.gone) continue; var d = Math.hypot(c.x - x, c.z - z); if (d < bd) { bd = d; best = c; } } } return best; };
  P.clearAt = function (x, z, r) { for (var i = 0; i < tiles.length; i++) tiles[i].L.forEach(function (c) { if (!c.gone && Math.hypot(c.x - x, c.z - z) < r) { c.gone = true; hide(c); } }); };
  // the door of the car you stand at: the driver's when you're on that side, else the other one
  var _d = { x: 0, y: 0, z: 0 }, at = null, seen = 0;
  function mine(p) {
    if (++seen % 6 === 0 || !at || at.gone) at = p.state === 'move' && !p.vehicle ? P.nearest(p.pos.x, p.pos.z, 3.4) : null; if (!at) return null;
    var K = C.kinds[at.k], c = Math.cos(at.yaw), s = Math.sin(at.yaw), dx = p.pos.x - at.x, dz = p.pos.z - at.z, side = dx * c - dz * s > 0 ? 1 : -1, lx = side * (K.W / 2 + 0.45), lz = (K.seat ? K.seat[2] : 0) + 0.25; _d.x = at.x + lx * c + lz * s; _d.z = at.z - lx * s + lz * c; _d.y = at.y; return _d;
  }
  function crime(p, kind, v, loud) { RP.emit('crime', { kind: kind, pos: v.pos, by: p, victim: null, loud: loud }); }
  P.smash = function (p) {   // F at a locked car: the window goes
    var d = mine(p); if (!d || Math.hypot(d.x - p.pos.x, d.z - p.pos.z) > 1.7) return null; var r = at.r, dx = p.pos.x - at.x, dz = p.pos.z - at.z, v = P.wake(at); at = null; if (!v) return null;
    if (v.locked) { var left = dx * Math.cos(v.yaw) - dz * Math.sin(v.yaw) > 0; v.bits |= 1 << (left ? 3 : 4); if (v.h) C.broken(v.h, v.bits); if (RP.FX && RP.FX.glassBurst) RP.FX.glassBurst(d.x, v.pos.y + v.ty.h * 0.75, d.z, 0, 0); if (RP.Audio && RP.Audio.glass) RP.Audio.glass(v.pos); v.locked = false; RP.emit('broke', { kind: 'window', pos: v.pos, by: p }); if (r > 0.55) v.alarm = 14; crime(p, 'theft', v, r > 0.55 ? 70 : 35); } else crime(p, 'theft', v, 10); return v;
  };
  function pick(p) { if (!at) return; var v = P.wake(at); at = null; if (!v) return; v.locked = false; if (RP.Audio && RP.Audio.mech) RP.Audio.mech('open', p.pos); crime(p, 'theft', v, 7); V.enter(p, v); }
  // an alarm: all its lamps blink and the horn goes
  function alarms(dt) { for (var i = 0; i < V.list.length; i++) { var v = V.list[i]; if (!(v.alarm > 0)) continue; var was = v.alarm; v.alarm -= dt; v.ind = v.alarm > 0 && !v.dead ? 2 : 0; if (v.dead) v.alarm = 0; else if (Math.floor(was / 0.8) !== Math.floor(v.alarm / 0.8) && RP.Audio && RP.Audio.horn) RP.Audio.horn(v.pos, 0.35); } }

  // ------------------------------------------------------------------ yours
  function part() { return RP.part('cars', { owned: [] }); }
  P.mine = function () { return part().owned; };
  P.keep = function (v) { v.keep = true; v.fromKerb = false; part().owned.push({ kind: v.type, hex: v.hex }); v.mine = part().owned.length; RP.writeSave(); };
  P.bring = function (i, x, z, yaw) { var o = part().owned[i]; if (!o || !C.kinds[o.kind]) return null; for (var k = 0; k < V.list.length; k++) if (V.list[k].mine === i + 1) V.remove(V.list[k]); var v = V.spawn(o.kind, x, z, yaw, o.hex); if (v) { v.mine = i + 1; v.keep = true; v.dirt = 0.05; if (v.h) C.dirt(v.h, 0.05); } return v; };
  P.stow = function (v, thing) { v.boot = v.boot || []; if (v.boot.length >= (ROOM[v.type] || ROOM[(V.ALIAS[v.type] || {}).kind] || 4)) return false; v.boot.push(thing); return true; };
  P.unload = function (v) { var L = v.boot || []; v.boot = []; return L; };

  P.init = function () {
    var st = RP.sys.get('traffic'); if (st && st.by === 'stand') st.step = null;   // (js/stand.js put a dozen parked cars out while there were none)
    for (var k in MIX) if (C.kinds[k]) kinds.push(k); if (!RP.City || !RP.City.on) return; RP.City.on('tile', tileIn); RP.City.on('drop', tileOut); for (k in RP.City.tiles) tileIn(RP.City.tiles[k]);
  };
  P.start = function () { RP.Use.add({ id: 'kerb', at: function () { return RP.G.player ? mine(RP.G.player) : null; }, r: 1.7, label: 'Pick the lock', hold: 1.9, rank: -1, when: function (p) { return p.state === 'move' && !p.vehicle; }, fn: pick }); };
  P.clear = function () { taken = {}; if (RP.Use) RP.Use.del('kerb'); tiles.forEach(function (o) { o.L.forEach(function (c) { c.gone = false; }); }); };
  RP.sys.add('parked', { order: 31, init: P.init, start: P.start, clear: P.clear, step: alarms, frame: P.frame });
})();
