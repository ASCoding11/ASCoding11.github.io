/*
 * Vehicles (RP.Vehicles): cars and a motorboat you can drive, GTA-style.
 *   F (or Use on a phone) by a door gets in; W/S throttle and brake/reverse, A/D steer, Space handbrake, F gets out
 *   (bails out with a tumble above 20 km/h). One-handed guns and SMGs fire from the driver's seat (aim with the
 *   right button, as on foot). Guards hit at speed go flying; bystanders are shoved clear and never hurt.
 * Every make and model is invented (Lucciola city car, Brezza Spider, Marea launch); no real cars, badges or brands.
 *
 * Model: made in code, front toward +Z (RP.Cars: cars.js for the three cars, craft.js for the launch).
 * Handling: an arcade bicycle model: speed along the heading, steering lock that shrinks with speed, a slip angle that
 * opens when cornering force passes the tyres' grip or the handbrake is on (the tail steps out, speed scrubs off).
 * The body follows the ground under its four wheels (pitch and roll), falls when the ground drops away, and is moved
 * as two circles (front and rear axle) through RP.W so walls and kerbs turn it realistically. A parked or driven car
 * is also a box in RP.W (cover, bullets, people), moved through the broad-phase grid as it goes.
 * Two cars that touch push each other: along the heading that is speed, across it a knock (v.kx, v.kz: metres a second
 * that the tyres take off again) and a bit of a spin (v.kw). See knock().
 * Damage: V.harm(v, amount, by, how). Under 45 % a car smokes, under 20 % it burns and pulls less; at nothing the engine
 * is dead, and a few seconds later the tank goes up (V.blow; at once when it was a blast that finished it). Never while
 * the player sits in it. V.roll throws a car over; V.fling sends it over the parapet and down the cliff.
 * Halcyon's saloons, who sits in them and how those drive: pursuit.js.
 */
(function () {
  'use strict';
  var T = THREE, M = RP.M, W = RP.W;
  var V = RP.Vehicles = { list: [] };
  var CELL = 8;   // RP.W's broad-phase cell (world.js)

  V.TYPES = {
    city:   { name: 'Lucciola', len: 3.45, wid: 1.56, h: 1.42, wheelR: 0.28, wb: 2.25, track: 1.32, top: 27, accel: 6.2, brake: 15, grip: 0.95, mass: 0.75, seat: [0.36, 0.47, -0.25], doorZ: -0.1, cols: ['#c8402f', '#e9e2cf', '#7fb2c4', '#e2b23a', '#3d6b4f'] },
    spider: { name: 'Brezza Spider', len: 4.15, wid: 1.74, h: 1.16, wheelR: 0.32, wb: 2.45, track: 1.46, top: 46, accel: 10.5, brake: 19, grip: 1.2, mass: 1, open: true, seat: [0.38, 0.4, -0.62], doorZ: -0.4, cols: ['#8f1d22', '#1c2a3f', '#d9d4c6', '#1d1d1f'] },
    berlina: { name: 'Halcyon saloon', len: 4.4, wid: 1.76, h: 1.44, wheelR: 0.31, wb: 2.7, track: 1.5, top: 40, accel: 8, brake: 17, grip: 1.05, mass: 1.25, seat: [0.38, 0.46, -0.2], doorZ: -0.1, cols: ['#15171a', '#1d2026'] },
    boat:   { name: 'Marea launch', len: 6.4, wid: 2.1, h: 1.1, top: 19, accel: 5.5, brake: 5, grip: 0.6, mass: 1.6, water: true, seat: [0.4, 0.66, -0.62], doorZ: -0.6, cols: ['#6b4026'] }
  };

  // ------------------------------------------------------------------ models (their shapes: cars.js, craft.js)
  // merge a group's direct mesh children by material (one draw call per material); `skip` meshes stay as they are
  function mergeChildren(g, skip) {
    var by = new Map(), drop = [];
    g.children.forEach(function (o) {
      if (!o.isMesh || (skip && skip.indexOf(o) >= 0)) return;
      o.updateMatrix(); var geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); geo.applyMatrix4(o.matrix);
      ['uv', 'uv1', 'uv2', 'color'].forEach(function (k) { if (geo.attributes[k] && k !== 'uv') geo.deleteAttribute(k); });
      if (!geo.attributes.uv) geo.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2));
      if (!by.has(o.material)) by.set(o.material, []); by.get(o.material).push(geo); drop.push(o);
    });
    drop.forEach(function (o) { g.remove(o); });
    by.forEach(function (list, mat) {
      var n = 0; list.forEach(function (q) { n += q.attributes.position.count; });
      var P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2), k = 0;
      list.forEach(function (q) { P.set(q.attributes.position.array, k * 3); N.set(q.attributes.normal.array, k * 3); U.set(q.attributes.uv.array, k * 2); k += q.attributes.position.count; });
      var mg = new T.BufferGeometry(); mg.setAttribute('position', new T.BufferAttribute(P, 3)); mg.setAttribute('normal', new T.BufferAttribute(N, 3)); mg.setAttribute('uv', new T.BufferAttribute(U, 2));
      var m = new T.Mesh(mg, mat); m.castShadow = true; g.add(m);
    });
    return g;
  }
  V.mergeChildren = mergeChildren;

  // ------------------------------------------------------------------ spawn
  // the model alone (a THREE.Group, nose toward +z). The shapes and paints are made once and shared by every car on the road
  V.model = function (type, hex) { return RP.Cars.model(type, hex || V.TYPES[type].cols[0]); };
  // with the light shape shown past FAR_D, and the one that casts the shadow
  function modelCopy(type, hex) { var g = V.model(type, hex), far = g.userData.far = RP.Cars.far(type, hex); g.add(far); g.add(g.userData.shade = RP.Cars.shade(type)); return g; }
  // make every road vehicle's shapes ahead of time (at a mission's start, behind the fade), so none is built mid-drive; and
  // cut their doors, or the first one to open costs a stutter
  V.prewarm = function () { for (var k in V.TYPES) if (!V.TYPES[k].water) V.TYPES[k].cols.forEach(function (hex, i) { var g = modelCopy(k, hex); if (!i) RP.Aboard.prepare(k, g); }); };
  V.spawn = function (type, x, z, yaw, hex, yNear) {   // yNear: the road's height there, where a bridge or viaduct is above the land
    var ty = V.TYPES[type]; if (!ty) return null;
    hex = hex || ty.cols[Math.floor(Math.random() * ty.cols.length)];
    var g = modelCopy(type, hex);
    var y = ty.water ? W.water : W.ground(x, z, (yNear == null ? (W.terrainH ? W.terrainH(x, z) : 0) : yNear) + 1.2).y;   // on the street, not on a roof above it
    var v = { type: type, ty: ty, g: g, pos: new T.Vector3(x, y, z), yaw: yaw || 0, v: 0, slip: 0, steer: 0, vy: 0, pitch: 0, roll: 0, air: false, driver: null, hp: 100, spinA: 0, bobT: Math.random() * 6, kx: 0, kz: 0, kw: 0 };
    g.position.copy(v.pos); g.rotation.set(0, v.yaw, 0, 'YXZ');
    RP.R.scene.add(g);
    v.box = W.addBox({ x: x, z: z, y0: y - (ty.water ? 0.5 : 0), y1: y + (ty.water ? DECK : ty.h), hx: ty.wid / 2, hz: ty.len / 2, yaw: v.yaw, mat: 'car', cover: !ty.water, kind: 'car', dyn: true });
    v.box._cells = cellsOf(v.box); v.box.veh = v;
    // bullets on the bodywork: sparks, damage; a finished car smokes and its engine dies
    v.box.onHit = function (hit, dir, def, who, k) {
      if (v.dead) return; var dm = (def && def.dmg || 10) * (k || 1); harm(v, dm * (v.ai && !v.driver ? 0.42 : v.driver ? 0.09 : 0.22), who || (v.driver ? null : RP.G.player));
      if (v.traffic && RP.Traffic) RP.Traffic.hit(v, v.pos.clone().addScaledVector(dir || _a.set(0, 0, 1), -10));
      // through the glass (or over the side of an open car or the launch): the driver is hit too
      if (v.driver && v.driver.alive && hit && hit.y > v.pos.y + V.belt(v) && v.driver.takeDamage) {
        v.driver.takeDamage(dm * 0.36, { from: who, dir: dir, bullet: true, region: 'torso', weapon: def, point: new T.Vector3(hit.x, hit.y, hit.z) });
      }
    };
    v.full = v.hp; V.list.push(v); return v;
  };
  // above this (metres over the road) there is glass, or nothing: a round goes in to whoever sits there
  V.belt = function (v) { return v.ty.water ? 0.5 : v.ty.open ? 0.72 : 0.88; };
  // ------------------------------------------------------------------ damage, and how a car ends
  // by: whose doing it was (the player, or null); how: 'blast' for an explosion
  function harm(v, amt, by, how) {
    if (v.dead || !(amt > 0)) return; if (v.driver && v.driver === RP.G.player) amt *= RP.diff().dmgTaken; v.hp -= amt; if (by) v.by = by;
    if (v.hp <= 0) kill(v, how);
  }
  function kill(v, how) {
    if (v.dead) return; v.dead = true; v.hp = 0;
    if (v.driver) RP.emit('callout', RP.t('The {v} is finished', { v: RP.t(v.ty.name) }));
    if (!v.ty.water) v.fuse = how === 'blast' ? 0.12 : v.crew ? 1.3 + Math.random() * 1.3 : 5 + Math.random() * 3;
    if (v.crew) RP.Pursuit.lost(v, how);
  }
  V.harm = harm; V.kill = kill;
  // the tank goes up. A burnt-out shell is left, still good for cover
  V.blow = function (v) {
    if (v.burnt || v.ty.water) return; v.dead = v.burnt = true; v.hp = 0; v.fuse = null;
    var p = v.driver, at = new T.Vector3(v.pos.x, v.pos.y + 0.7, v.pos.z), s = Math.random() < 0.5 ? 1 : -1, c = Math.cos(v.yaw) * s, d = -Math.sin(v.yaw) * s;
    if (p) { V.exit(p, false); if (p.vehicle) { p.vehicle = null; v.driver = null; } if (p.alive) RP.Player.tumble(p, new T.Vector3(c * 4, 4, d * 4), v.box); }
    if (v.men) RP.Pursuit.burnt(v);
    v.box.off = true; RP.Combat.explode(at, 5.5, 105, v.by || null, v); v.box.off = !!v.fly;
    char(v); RP.Marks.burst(v); if (!v.fly) { v.vy = 4.4; v.air = true; v.pos.y += 0.27; v.kx += (Math.random() - 0.5) * 2.4; v.kz += (Math.random() - 0.5) * 2.4; v.kw += s * 0.9; }
    v.ash = 26;
  };
  // no paint left and no glass: everything the same burnt black (one material, shared by every wreck)
  var _burnt = null;
  function char(v) {
    if (!_burnt) { _burnt = new T.MeshStandardMaterial({ color: RP.col('#1b1613'), roughness: 0.95, metalness: 0.1, side: T.DoubleSide }); _burnt.name = 'burnt'; }
    var u = v.g.userData, gl = u.glass && u.glass.material, panes = [];
    v.g.traverse(function (o) { if (!o.isMesh || o === u.shade) return; if (o.material === gl) panes.push(o); else o.material = _burnt; });   // (panes: an open door has its own)
    panes.forEach(function (o) { RP.Marks.free(o); o.parent.remove(o); });
    u.tail = u.glass = null;   // (no lamps to switch any more)
  }
  // thrown over: the body goes round its long axis (dir 1: to its left) n half turns, sliding on as it goes, and stays as it lands
  V.roll = function (v, dir, n) { if (v.flip || v.fly || v.ty.water) return; v.flip = { dir: dir, n: n, t: 0, T: 0.4 + n * 0.34, a: 0, up: 0 }; v.slip = 0; };
  function stepFlip(v, dt) {
    var f = v.flip; if (f.t >= f.T) return; f.t = Math.min(f.T, f.t + dt); var u = f.t / f.T, was = Math.floor(f.a / Math.PI + 0.5);
    f.a = Math.PI * f.n * (1 - (1 - u) * (1 - u)); f.up = Math.abs(Math.sin(Math.PI * f.n * u)) * 0.35 * (1 - u);
    if (Math.floor(f.a / Math.PI + 0.5) !== was) bang(v, 1.1);
  }
  function bang(v, k) {
    var x = v.pos.x, y = v.pos.y, z = v.pos.z; RP.Audio.crash(v.pos, k); RP.Marks.crush(v); RP.FX.sparks(x, y + 0.25, z, 0, 0.8, 0, 16);
    if (!v.burnt) RP.FX.glassBurst(x, y + 0.8, z, 0, 0); RP.FX.dust(x, y + 0.3, z, 0, 1, 0, '#a89e8d', 7, 0.9, 3);
  }
  // a car lying over is drawn turned about the middle of its body, not about the road under it (after its place and turn are set)
  V.lay = function (v) {
    var f = v.flip; if (!f) return; var a = f.a * f.dir, g = v.g, h = v.ty.h * 0.5, y = Math.abs(Math.cos(a)) * h + Math.abs(Math.sin(a)) * v.ty.wid * 0.5 + f.up, c = Math.cos(g.rotation.y), s = Math.sin(g.rotation.y), q = Math.sin(a) * h;
    g.position.x += q * c; g.position.z -= q * s; g.position.y += y - Math.cos(a) * h; g.rotation.z += a;
  };
  // over the parapet and down the cliff, turning over as it falls: it goes up in flames on the rocks, or into the sea
  V.fling = function (v, x, y, z) {
    if (v.fly || v.ty.water) return; v.dead = true; v.hp = 0; v.fuse = null; v.box.off = true; v.kx = v.kz = v.kw = 0; if (v.crew) RP.Pursuit.lost(v, 'edge');
    var side = x * Math.cos(v.yaw) - z * Math.sin(v.yaw), on = x * Math.sin(v.yaw) + z * Math.cos(v.yaw);   // (it trips over the wall: it turns the way it is going)
    v.fly = { x: x, y: y, z: z, wx: M.clamp(on * 0.16, -2.2, 2.2), wz: M.clamp(-side * 0.5, -3.6, 3.6), n: 0, wet: 0, t: 0, y0: v.pos.y }; bang(v, 1.3); RP.FX.chunks(v.pos.x, v.pos.y + 0.7, v.pos.z, 0, 1, 0, '#b8ab94', 16);
  };
  function stepFly(v, dt) {
    var f = v.fly, P = v.pos, g;
    if (f.wet) { f.wet += dt; f.x *= 0.97; f.z *= 0.97; P.x += f.x * dt; P.z += f.z * dt; P.y -= Math.min(1.1, 0.25 + f.wet * 0.3) * dt; v.pitch = M.damp(v.pitch, 0.7, 0.8, dt); if (f.wet > 7) { v.gone = true; v.g.visible = false; } return; }   // it floats a moment, then sinks by the nose
    f.y -= 12 * dt; P.x += f.x * dt; P.y += f.y * dt; P.z += f.z * dt; v.pitch += f.wx * dt; v.roll += f.wz * dt; v.yaw += (f.wy || 0) * dt;
    f.t += dt; g = W.ground(P.x, P.z, P.y + 2, 0.5, _g).y; if (f.t < 0.9 && P.y > f.y0 - 1.5) return;   // (it scrapes over the wall: only the ground beyond stops it)
    if (g < W.water - 0.6 && P.y < W.water + 0.1) { RP.FX.splash(P.x, W.water, P.z, 4.5); RP.Audio.splash(P, 1.6); f.x *= 0.3; f.z *= 0.3; f.wet = 0.01; P.y = W.water; return; }
    if (g >= W.water - 0.6 && P.y < g + 0.5) {
      P.y = g + 0.5; f.n++; bang(v, 1.4);
      var n = W.terrainN(P.x, P.z, _a), vn = f.x * n.x + f.y * n.y + f.z * n.z; if (!v.burnt && (vn < -7 || f.n > 1)) V.blow(v); if (vn < 0) { f.x -= 1.35 * vn * n.x; f.y -= 1.35 * vn * n.y; f.z -= 1.35 * vn * n.z; } f.x *= 0.72; f.y *= 0.72; f.z *= 0.72;
      if (f.n > 7 || (f.n > 2 && f.x * f.x + f.y * f.y + f.z * f.z < 6)) { v.fly = null; v.gone = true; v.pos.y -= 0.2; }
    }
  }
  // an explosion: hurt by how near it was (from the bodywork, not the middle), pushed away from it, lifted when it was close
  V.blast = function (pos, radius, dmg, owner, but) {
    V.list.slice().forEach(function (v) {
      if (v === but || v.gone || v.fly) return;
      var dx = v.pos.x - pos.x, dz = v.pos.z - pos.z, c = Math.cos(v.yaw), s = Math.sin(v.yaw), ax = Math.max(0, Math.abs(dx * c - dz * s) - v.ty.wid / 2), az = Math.max(0, Math.abs(dx * s + dz * c) - v.ty.len / 2), ay = Math.max(0, pos.y - v.pos.y - v.ty.h, v.pos.y - pos.y);
      var d = Math.sqrt(ax * ax + ay * ay + az * az); if (d >= radius) return;
      var off = v.box.off; v.box.off = true; var clear = W.los(pos.x, pos.y + 0.4, pos.z, v.pos.x, v.pos.y + 0.9, v.pos.z); v.box.off = off; if (!clear) return;
      var l = Math.hypot(dx, dz) || 1, k = Math.min(1, 1.5 * (1 - d / radius)) * (v.ty.water ? 0.5 : 1), his = owner && owner.team === 'player';
      shove(v, dx / l * k * 5, dz / l * k * 5, 0); v.kw += (Math.random() - 0.5) * 2 * k;
      if (k > 0.55 && !v.ty.water && !v.driver) { v.vy = 3.6 * k; v.air = true; v.pos.y += 0.27; }
      harm(v, dmg * k * (v.driver ? v.driver === owner ? 0.3 : 0.42 : 1.35), his ? owner : null, 'blast');
      if (v.traffic && RP.Traffic) RP.Traffic.hit(v, pos);
    });
  };
  // a push in metres a second: along the car it changes its speed, across it sends it sideways. at: 1 at the front axle, -1 at the rear one
  function shove(v, x, z, at) {
    var h = v.yaw - v.slip, s = Math.sin(h), c = Math.cos(h), f = x * s + z * c, lx = x - f * s, lz = z - f * c;
    v.v += f; v.kx += lx; v.kz += lz; v.kw = M.clamp(v.kw + (lx * Math.cos(v.yaw) - lz * Math.sin(v.yaw)) * (at || 0) * 0.15, -2.6, 2.6);
  }
  V.shove = shove;
  // Two cars touching: n points from the other one (o) to this one (v), at: the axle of v that met it. They part, each with its
  // share of the push; the player's car counts for more than it weighs against Halcyon's. Returns how fast they met (m/s)
  function weight(v, o) { return (v.ty.mass || 1) * (o.ai && v.driver && v.driver === RP.G.player ? 1.7 : 1) * (v.dead ? 0.8 : 1); }
  function knock(v, o, nx, nz, at) {
    var hv = v.yaw - v.slip, ho = o.yaw - o.slip, rx = Math.sin(hv) * v.v + v.kx - Math.sin(ho) * o.v - o.kx, rz = Math.cos(hv) * v.v + v.kz - Math.cos(ho) * o.v - o.kz, rel = -(rx * nx + rz * nz);
    var pl = RP.G.player, mine = v.driver && v.driver === pl ? v : o.driver && o.driver === pl ? o : null, foe = mine === v ? o : v, x = (v.pos.x + o.pos.x) / 2, z = (v.pos.z + o.pos.z) / 2;
    // side against side: metal on metal for as long as they rub
    var slide = Math.abs(rx * nz - rz * nx); if (slide > 3 || rel > 2) { v.rub = 0.14; if (slide > 3 && rel < 1.5 && Math.random() < 0.3) RP.Marks.knock(v, o, nx, nz, Math.max(0, rel), slide); }
    if (!(rel > 0.05)) return 0;
    var ma = weight(v, o), mb = weight(o, v), j = 1.3 * rel / (1 / ma + 1 / mb), f = (x - o.pos.x) * Math.sin(o.yaw) + (z - o.pos.z) * Math.cos(o.yaw);
    shove(v, nx * j / ma, nz * j / ma, at); shove(o, -nx * j / mb, -nz * j / mb, M.clamp(f / (o.ty.wb || 2.5) * 2, -1, 1));
    if (rel < 1.5) return rel;
    if (mine) mine.hit = Math.max(mine.hit || 0, rel); else if (rel > 3) RP.Audio.crash(v.pos, rel * 0.11);
    RP.Marks.knock(v, o, nx, nz, rel, slide);
    if (mine && rel > 9) RP.G.hitstop = 0.05;
    [v, o].forEach(function (q) { harm(q, Math.max(0, rel - 3) * (q === mine ? 0.34 : q.ai && mine ? 2.2 : 0.7), mine && q !== mine ? pl : null); });
    if (mine && foe.crew) RP.Pursuit.rammed(foe, mine, rel, nx, nz);
    if (o.traffic && RP.Traffic) RP.Traffic.hit(o, v.pos.clone(), true); if (v.traffic && RP.Traffic && rel > 6) RP.Traffic.hit(v, o.pos.clone(), true);
    return rel;
  }
  // a Halcyon saloon with its crew, that many metres behind the player on the road
  V.chaser = function (behind) { return RP.Pursuit.send(behind); };
  // take one vehicle out of the world (traffic leaving)
  V.remove = function (v) {
    RP.Marks.free(v.g); if (v.g.parent) v.g.parent.remove(v.g); v.box.off = true;
    (v.box._cells || []).forEach(function (k) { var l = W.grid[k]; if (l) { var i = l.indexOf(v.box); if (i >= 0) l.splice(i, 1); } });
    var i = V.list.indexOf(v); if (i >= 0) V.list.splice(i, 1);
  };
  V.clear = function () {
    V.list.forEach(function (v) { RP.Marks.free(v.g); if (v.g.parent) v.g.parent.remove(v.g); v.box.off = true; });
    V.list = []; _one = null; RP.Sea.calm(); RP.Pursuit.clear();
  };
  function cellsOf(b) {
    var out = [], gx0 = Math.floor((b.x - b.r) / CELL), gx1 = Math.floor((b.x + b.r) / CELL), gz0 = Math.floor((b.z - b.r) / CELL), gz1 = Math.floor((b.z + b.r) / CELL);
    for (var gx = gx0; gx <= gx1; gx++) for (var gz = gz0; gz <= gz1; gz++) out.push(gx + ',' + gz);
    return out;
  }
  // move the vehicle's RP.W box (through the broad-phase grid when it crosses cells)
  function syncBox(v) {
    var b = v.box; b.x = v.pos.x; b.z = v.pos.z; b.yaw = v.yaw; b.c = Math.cos(v.yaw); b.s = Math.sin(v.yaw);
    b.y0 = v.pos.y - (v.ty.water ? 0.5 : 0); b.y1 = v.pos.y + (v.ty.water ? DECK : v.ty.h);
    var cells = cellsOf(b), old = b._cells;
    if (cells.join('|') === old.join('|')) return;
    old.forEach(function (k) { var l = W.grid[k]; if (l) { var i = l.indexOf(b); if (i >= 0) l.splice(i, 1); } });
    cells.forEach(function (k) { (W.grid[k] = W.grid[k] || []).push(b); });
    b._cells = cells;
  }

  // ------------------------------------------------------------------ getting in and out
  var DECK = 0.56;   // the launch's deck above the water: what one stands on (it was as high as the screen, and whoever stood on board stood in the air)
  function doorPoint(v, out) { var c = Math.cos(v.yaw), s = Math.sin(v.yaw), lx = v.ty.wid / 2 + 0.55, lz = v.ty.doorZ; return out.set(v.pos.x + lx * c + lz * s, v.pos.y, v.pos.z - lx * s + lz * c); }
  var _dp = new T.Vector3(), _a = new T.Vector3(), _b = new T.Vector3();
  V.near = function (p) {
    var best = null, bd = 2.3;
    V.list.forEach(function (v) {
      if (v.driver || v.dead || v.crew || (v.traffic && Math.abs(v.v) > 3)) return;
      var d = Math.min(doorPoint(v, _dp).distanceTo(p.pos), Math.hypot(v.pos.x - p.pos.x, v.pos.z - p.pos.z) - v.ty.wid / 2);
      if (Math.abs(v.pos.y - p.pos.y) < (v.ty.water ? 2.6 : 1.8) && d < bd) { bd = d; best = v; }   // (a launch rides 1.7 m under a quay and bobs)
    });
    return best;
  };
  // what can be used at the wheel: one-handed guns and SMGs
  V.fits = function (id) { var d = RP.Weapons.DEFS[id]; return !!d && (d.oneHand && !d.melee || d.cat === 'smg' || !!d.unarmed); };
  V.enter = function (p, v) {
    if (p.state !== 'move' || v.driver || p.st < 0.3) return false;   // (not on the frame you got out)
    var cold = !v.traffic && !v.ai, side = RP.Aboard.side(v, p.pos), from = p.pos.clone(); if (v.men) RP.Pursuit.empty(v);
    if (v.traffic && RP.Traffic) RP.Traffic.eject(v, p.pos, side);     // the driver is thrown out and runs
    v.driver = p; v.had = true; p.vehicle = v; RP.Player.setState(p, 'drive');
    v.box.see = true;   // sight passes through the glass to the driver (bullets still hit the bodywork; see onHit)
    p.speed = 0; p.cover = null; p.reload = null; p.melee = null; p.stealth = false; p.sprinting = false; RP.Player.dropThrow(p);
    if (!V.fits(p.cur) || p.cur === 'fists') {
      var alt = RP.Items.slotOf(p, 'pistol') || RP.Items.slotOf(p, 'smg');
      RP.Player.equip(p, alt || 'fists', true);
    }
    p.busyT = RP.G.time + RP.Aboard.enter(p.actor, v, from, side);     // (seen getting in; nothing at the wheel answers before he has it in his hands)
    if (!p.actor.way) p.actor.playFull('sitIdle', { fade: 0.2, loop: true, hold: true });
    RP.Audio.getIn(v, cold, p.busyT - RP.G.time);
    RP.emit('toast', v.ty.name);
    return true;
  };
  V.exit = function (p, bail) {
    var v = p.vehicle; if (!v) return;
    var c = Math.cos(v.yaw), s = Math.sin(v.yaw), side = 0, slow = Math.abs(v.v) <= 5.5 && !v.dead, AB = RP.Aboard, at = null, up = null, w = v.ty.wid / 2, hl = v.ty.len / 2;
    var spot = function (lx, lz, most) {   // room to stand there?
      var x = v.pos.x + lx * c + lz * s, z = v.pos.z - lx * s + lz * c, off = v.box.off; v.box.off = true;
      var g = W.ground(x, z, v.pos.y + most, 0.3), y = g.y, ok = (v.ty.water ? y > W.water - 0.25 && y < v.pos.y + most : !g.water && Math.abs(y - v.pos.y) < most) && !W.blocked(x, y + 0.1, z, 0.3, 1.5); v.box.off = off; return ok ? { x: x, y: y, z: z } : null;
    };
    if (v.ty.water) {   // onto a quay or a beach alongside; onto a high quay it is a climb, from the deck
      [1, -1].some(function (sd) { return [0.35, 0.6, 0.9, 1.25].some(function (d) { var q = spot(sd * (w + d), v.ty.doorZ, 2.5); if (!q) return false; side = sd; at = q; if (q.y - v.pos.y - DECK > 0.55) up = { q: q, d: d }; return true; }); });
      if (!at) { RP.emit('callout', 'Get alongside a quay first'); return; }
    } else {   // by the driver's door if there is room, else by the other one, else over the back or the bonnet
      [1, -1].some(function (sd) { at = AB.place(v, sd); if (at) side = sd; return !!at; });
      if (!at) at = spot(0, -hl - 0.8, 1.3) || spot(0, hl + 0.8, 1.3); if (!at) { var n = W.navSnap(v.pos.x + (w + 0.6) * c, v.pos.z - (w + 0.6) * s, 6, v.pos.y); at = n >= 0 ? W.navPt(n) : { x: v.pos.x + (w + 0.6) * c, y: v.pos.y, z: v.pos.z - (w + 0.6) * s }; }
    }
    if (up) { var nx = side * c, nz = -side * s, lz0 = v.ty.doorZ; at = { x: v.pos.x + side * (w - 0.2) * c + lz0 * s, y: v.pos.y + DECK, z: v.pos.z - side * (w - 0.2) * s + lz0 * c }; }
    p.pos.set(at.x, at.y, at.z); v.driver = null; p.vehicle = null; p.yaw = v.yaw; v.box.see = false;
    RP.Player.setState(p, 'move'); p.actor.way = null; p.busyT = 0; p.wheelW = 1; if (p.actor.held) p.actor.held.visible = true;   // (still on his way in: the gun was put away)
    if (slow && side) {
      p.vel.set(0, 0, 0); if (up) p.yaw = Math.atan2(nx, nz); p.busyT = RP.G.time + AB.leave(p.actor, v, side, p);
      if (up) p.then = function () { RP.Player.climb(p, new T.Vector3(nx, 0, nz), up.q.y, up.d + 0.15); };
    } else { p.actor.stopFull(0.2); p.vel.set(Math.sin(v.yaw) * v.v, 0, Math.cos(v.yaw) * v.v); }
    if (bail && Math.abs(v.v) > 5.5 && RP.Player.tumble) RP.Player.tumble(p, new T.Vector3((side || 1) * c * 2.6 - s * v.v * 0.1, 1.3, -(side || 1) * s * 2.6 - c * v.v * 0.1), v.box);   // (as fast as the car was going, and a push away from it)
    RP.Audio.getOut(v);
  };

  // ------------------------------------------------------------------ driving
  var _w = { x: 0, z: 0 }, _g = {}, _edge = {}, _f = new T.Vector3(), _r = new T.Vector3();
  // Ground rising steeper than about 35 degrees is a wall to a car, and like any wall it is slid along: `at` (an axle that
  // was at x0, z0) keeps only the part of its step that runs across the slope. Returns how squarely it was met, 0 to 1.
  function hillside(at, x0, z0, y0, yRef) {
    var mx = at.x - x0, mz = at.z - z0, run = Math.hypot(mx, mz); if (run < 1e-4) return 0;
    if ((W.ground(at.x, at.z, yRef, 0.5).y - y0) / run <= 0.7) return 0;
    var e = 0.7, gx = W.terrainH(at.x + e, at.z) - W.terrainH(at.x - e, at.z), gz = W.terrainH(at.x, at.z + e) - W.terrainH(at.x, at.z - e), gl = Math.hypot(gx, gz);
    if (gl < 0.1) { at.x = x0; at.z = z0; return 1; }
    gx /= gl; gz /= gl; _w.x = -gx; _w.z = -gz; var into = mx * gx + mz * gz; if (into <= 0) return 0;
    at.x -= gx * into * 1.15; at.z -= gz * into * 1.15;
    if ((W.ground(at.x, at.z, yRef, 0.5).y - y0) / run > 0.9) { at.x -= gx * 0.12; at.z -= gz * 0.12; if ((W.ground(at.x, at.z, yRef, 0.5).y - y0) / run > 0.9) { at.x = x0 - gx * 0.02; at.z = z0 - gz * 0.02; } }
    return into / run;
  }
  // help: what a pursuer gets on top of its own { accel, grip, brake } (times; see pursuit.js)
  function drive(v, dt, thr, st, hb, help) {
    var ty = v.ty, top = ty.top * (help && help.top || 1), acc = ty.accel * (help && help.accel || 1), brk = ty.brake * (help && help.brake || 1);
    if (v.dead) { thr = 0; hb = true; } else if (v.hp < v.full * 0.2) acc *= 0.72;   // (burning, it pulls less)
    var over_ = v.flip ? 0.25 : 1;   // (on its side or roof no tyre bites)
    // throttle, brake, reverse
    if (thr > 0.05) { if (v.v < -0.5) v.v += brk * dt; else v.v += acc * thr * (1 - M.clamp(v.v / top, 0, 1) * 0.92) * dt; }
    else if (thr < -0.05) { if (v.v > 0.6) v.v -= brk * -thr * dt; else v.v = Math.max(-top * 0.28, v.v + acc * 0.7 * thr * dt); }
    var drag = v.air && !ty.water ? 0.2 : (ty.water ? 0.9 : 0.35) + 0.0022 * v.v * v.v + (hb ? v.flip ? 5 : 7 : 0);
    v.v -= Math.sign(v.v) * Math.min(Math.abs(v.v), drag * dt);
    if (v.air) thr = 0;
    // steering: less lock at speed; slip opens past the grip limit or on the handbrake
    var sp = Math.abs(v.v), lock = M.lerp(0.62, 0.11, M.clamp(sp / top, 0, 1));
    v.steer = M.damp(v.steer, st * lock, ty.water ? 3 : 9, dt);
    var wb = ty.wb || ty.len * 0.5, yawRate = v.air ? 0 : v.v / wb * Math.tan(v.steer) * (ty.water ? M.clamp(sp / 4, 0, 1) : 1) * over_;
    var latA = Math.abs(v.v * yawRate), limit = 9.5 * ty.grip * (help && help.grip || 1) * (hb ? 0.45 : 1);
    var over = Math.max(0, latA - limit) / limit;
    var slipT = (over > 0 || hb && sp > 4 ? Math.sign(yawRate) * Math.min(0.6, 0.18 + over * 0.6) : 0) * (ty.water ? 1.6 : 1);
    v.slip = M.damp(v.slip, slipT, slipT ? 3.5 : 5, dt);
    if (hb && sp > 4) yawRate *= 1.35;
    if (Math.abs(v.slip) > 0.05) v.v -= Math.sign(v.v) * Math.abs(v.slip) * 9 * dt;
    v.yaw += (yawRate + v.kw) * dt;
    // how hard the tyres slide, for the marks they leave (marks.js): sideways, on the handbrake, pushed, spinning from a standstill; locked by the brakes
    v.tyre = ty.water || sp < 1.5 ? 0 : M.clamp(Math.max((Math.abs(v.slip) - 0.1) * 4.5, hb && sp > 3 ? 0.85 : 0, (Math.hypot(v.kx, v.kz) - 1.8) * 0.3, thr > 0.6 && v.v > 0 && v.v < 5 && acc > 9 ? 0.5 : 0), 0, 1); v.lock = thr < -0.6 && v.v > 5 && !ty.water ? 0.6 : 0;
    v.screech = (Math.abs(v.slip) > 0.14 || v.kx * v.kx + v.kz * v.kz > 6) && sp > 6 && !ty.water && !v.flip;
    // the sea has no wall round it: out at the map's edge a current turns the bow for home and carries the boat back
    var ed = ty.water && !v.film ? W.edge(v.pos.x, v.pos.z, 30, _edge) : null, ek = ed ? ed.k : 0;
    if (ek > 0) {
      var outw = -(Math.sin(v.yaw) * ed.x + Math.cos(v.yaw) * ed.z), hm = M.wrap(Math.atan2(ed.x, ed.z) - v.yaw);
      if (outw > -0.6) v.yaw += (hm < 0 ? -1 : 1) * Math.min(Math.abs(hm), Math.min(1, ek * 2.2) * 1.3 * dt);
      if (outw > 0) v.v -= v.v * outw * ek * 2.2 * dt;
      if (v.driver && v.driver === RP.G.player && outw > 0) RP.Player.edge(v.driver, 'The current turns you back');
    }
    // move as two circles (front and rear axle) so walls and kerbs turn the body
    var head = v.yaw - v.slip, dx = (Math.sin(head) * v.v + v.kx + (ek ? ed.x * ek * 6 : 0)) * dt, dz = (Math.cos(head) * v.v + v.kz + (ek ? ed.z * ek * 6 : 0)) * dt, half = (ty.wb || ty.len * 0.6) / 2, rad = ty.wid / 2 + 0.05;
    _f.set(v.pos.x + Math.sin(v.yaw) * half, v.pos.y, v.pos.z + Math.cos(v.yaw) * half); _r.set(v.pos.x - Math.sin(v.yaw) * half, v.pos.y, v.pos.z - Math.cos(v.yaw) * half);
    var fx = _f.x + dx, fz = _f.z + dz, rx = _r.x + dx, rz = _r.z + dz;
    // what a knock left it with: the tyres take the sideways part off in about a third of a second (not in the air)
    if (v.kx || v.kz || v.kw) {
      if (!v.air) { var kd = Math.exp(-(ty.water ? 1.2 : v.flip ? 0.9 : 3.2) * dt); v.kx *= kd; v.kz *= kd; } v.kw *= Math.exp(-(v.air ? 0.5 : 2.6) * dt);
      if (v.kx * v.kx + v.kz * v.kz < 0.01) v.kx = v.kz = 0; if (Math.abs(v.kw) < 0.02) v.kw = 0;
    }
    v.box.off = true; _w.x = _w.z = 0; v.wall = null;
    if (ty.water) {
      // open water only: piers, breakwaters, rocks and other boats turn the hull along themselves; the shore and shallows stop it
      _f.y = _r.y = W.water - 0.5; var bump = null;
      W.move(_f, dx, dz, rad, 1.3, 0.05); if (W.lastHit.box) { bump = 1; _w.x = W.lastHit.nx; _w.z = W.lastHit.nz; } W.move(_r, dx, dz, rad, 1.3, 0.05); if (W.lastHit.box) bump = 1;
      var gf = W.ground(_f.x, _f.z, W.water + 0.3).y, gr = W.ground(_r.x, _r.z, W.water + 0.3).y;
      if (gf > W.water - 0.45 || gr > W.water - 0.45) { _f.set(fx - dx, 0, fz - dz); _r.set(rx - dx, 0, rz - dz); _w.x = _w.z = 0; v.v *= -0.25; v.hit = Math.abs(v.v); }
      else if (bump) { var bk = M.clamp((Math.hypot(_f.x - fx, _f.z - fz) + Math.hypot(_r.x - rx, _r.z - rz)) / Math.max(1e-3, sp * dt), 0, 1); if (bk > 0.35 && sp * bk > 3) v.hit = sp * bk * 0.7; v.v *= 1 - 0.6 * bk * bk; }
      // the wake (sea.js), and drops thrown up at the bow
      RP.Sea.wake(v); v.wakeT = (v.wakeT || 0) - dt;
      if (sp > 5 && v.wakeT <= 0 && RP.G.player && RP.G.player.pos.distanceTo(v.pos) < 60) { v.wakeT = 0.03; RP.FX.spray(v, M.clamp(sp / 16, 0.3, 1)); }
    } else {
      var fy0 = W.ground(_f.x, _f.z, v.pos.y + 0.7, 0.5).y, ry0 = W.ground(_r.x, _r.z, v.pos.y + 0.7, 0.5).y;
      var ox0 = _f.x, oz0 = _f.z, ox1 = _r.x, oz1 = _r.z;
      _f.y = fy0; _r.y = ry0;   // each axle from its own ground: on a steep road the middle's height put the front one inside the hill
      var car = null, ca = 0, cx = 0, cz = 0, LH = W.lastHit;
      if (W.move(_f, dx, dz, rad, 1.2, 0.32)) { _w.x = LH.nx; _w.z = LH.nz; } if (LH.box) { if (LH.box.veh) { car = LH.box.veh; ca = 1; cx = LH.nx; cz = LH.nz; } else v.wall = LH.box; }
      W.move(_r, dx, dz, rad, 1.2, 0.32); if (LH.box) { if (LH.box.veh) { ca = car === LH.box.veh ? 0 : -1; car = LH.box.veh; cx = LH.nx; cz = LH.nz; } else v.wall = v.wall || LH.box; }
      // no driving up hillsides and cliffs (see hillside above)
      // (stairs and kerbs are boxes and are handled by the step height above; this is the terrain itself)
      if (!v.air) {
        var sq = Math.max(hillside(_f, ox0, oz0, fy0, v.pos.y + 0.7), hillside(_r, ox1, oz1, ry0, v.pos.y + 0.7));
        if (sq > 0) { if (sq > 0.5 && sp > 3) v.hit = sp * sq * 0.6; v.v *= 1 - 0.6 * sq * sq; v.kx *= 0.6; v.kz *= 0.6; }
      }
      var mv = Math.max(sp, Math.hypot(dx, dz) / dt), lost = Math.hypot(_f.x - fx, _f.z - fz) + Math.hypot(_r.x - rx, _r.z - rz);
      // into another car: they push each other
      if (car && car !== v && !car.ty.water) { knock(v, car, cx, cz, ca); lost = 0; }
      if (lost > 0.02 * Math.max(1, mv * dt * 20)) {
        var hitK = M.clamp(lost / Math.max(1e-3, mv * dt), 0, 1); if (sp > 2) v.rub = 0.14;   // (rub: bodywork along a wall, for as long as it's heard)
        // an impact is speed lost at once: only a real hit (more than 3 m/s gone) shakes and damages the car;
        // leaning on a wall or scraping a parapet just slows it
        if (hitK > 0.35 && mv * hitK > 3) {
          // the player's car is tougher than the rest (it has to last a chase)
          v.hit = Math.max(v.hit || 0, mv * hitK); harm(v, (mv * hitK - 3) * (v.driver === RP.G.player ? 0.4 : 0.8), v.by);
          if (!ty.water) RP.Marks.wall(v, _w.x, _w.z, mv * hitK, dx / dt, dz / dt);
        } else if (sp > 5) RP.Marks.rub(v, _w.x, _w.z, dx / dt, dz / dt, dt);
        v.v *= 1 - 0.7 * hitK * hitK; if (v.wall || _w.x || _w.z) { var kn = v.kx * _w.x + v.kz * _w.z; if (kn < 0) { v.kx -= 1.2 * kn * _w.x; v.kz -= 1.2 * kn * _w.z; } }   // (squarely: stopped in a few frames; at a slant: a scrape, and the wall turns you along it)
      }
    }
    v.pos.x = (_f.x + _r.x) / 2; v.pos.z = (_f.z + _r.z) / 2;   // (its own box stays out of the ground queries below: a low car would climb onto itself)
    var ny = Math.atan2(_f.x - _r.x, _f.z - _r.z); v.yaw += M.wrap(ny - v.yaw);
    // met at a slant, a wall or a bank turns the car along itself (nose first, going forward)
    if ((_w.x || _w.z) && v.v > 0.5) {
      var hx = Math.sin(v.yaw), hz = Math.cos(v.yaw), dn = hx * _w.x + hz * _w.z;
      if (dn < -0.03 && dn > -0.85) v.yaw += M.clamp(M.wrap(Math.atan2(hx - _w.x * dn, hz - _w.z * dn) - v.yaw), -2.4 * dt, 2.4 * dt);
    }
    // the ground under the wheels: height, pitch, roll; falling
    if (ty.water) {
      float(v, dt, sp, v.steer * sp * 0.035);
    } else {
      var hf = W.tread(_f.x, _f.z, v.pos.y, 0.7, 0.5, _g).y, hr = W.tread(_r.x, _r.z, v.pos.y, 0.7, 0.5, _g).y;
      var c = Math.cos(v.yaw), s = Math.sin(v.yaw), tw = ty.track / 2;
      var hl = W.tread(v.pos.x + c * tw, v.pos.z - s * tw, v.pos.y, 0.7, 0.5, _g).y, hrr = W.tread(v.pos.x - c * tw, v.pos.z + s * tw, v.pos.y, 0.7, 0.5, _g).y;
      var gy = (hf + hr) / 2;
      // a wheel hangs only so far: past that the car rests on the others (one over an edge or up a bank had laid it on its side, sunk in the road)
      if (Math.abs(hf - hr) > ty.wb * 0.9) { gy = Math.max(hf, hr) - ty.wb * 0.45; if (hf > hr) hr = hf - ty.wb * 0.9; else hf = hr - ty.wb * 0.9; }
      hl = M.clamp(hl, gy - 0.22, gy + 0.22); hrr = M.clamp(hrr, gy - 0.22, gy + 0.22);
      if (v.pos.y > gy + 0.25) { v.air = true; v.vy -= 9.8 * 1.6 * dt; v.pos.y += v.vy * dt; if (v.pos.y <= gy) { v.pos.y = gy; if (v.dead && v.vy < -2.5) RP.Audio.crash(v.pos, 0.7); if (v.vy < -6) { v.hit = -v.vy; harm(v, -v.vy * 2, v.by); } v.vy = 0; v.air = false; } }
      else { v.air = false; v.vy = 0; v.pos.y = M.damp(v.pos.y, gy, 22, dt); }
      var pt = Math.atan2(hr - hf, ty.wb), rl = Math.atan2(hl - hrr, ty.track);
      v.lie = v.lie || [0, 0]; v.lie[0] = pt; v.lie[1] = rl;   // how the road lies under it (fx.js: the dark beneath the car)
      v.pitch = M.damp(v.pitch, v.air ? v.pitch : pt - M.clamp((v.v - (v._lv || 0)) / Math.max(dt, 1e-3), -20, 20) * 0.004, 10, dt);
      v.roll = M.damp(v.roll, v.air ? v.roll : rl - M.clamp(v.v * yawRate * 0.012, -0.12, 0.12), 10, dt);
      if (hf < W.water - 0.35 && hr < W.water - 0.35) { v.dead = true; v.v = 0; v.fuse = null; if (v.driver) { RP.emit('callout', 'Flooded'); V.exit(v.driver); } }
    }
    v._lv = v.v;
    v.box.off = false;
  }
  // a hull on the swell: at speed the bow lifts and it leans into the turn
  var _ride = {};
  function float(v, dt, sp, lean) {
    RP.Sea.ride(v.pos.x, v.pos.z, v.yaw, 2.4, 0.85, _ride); v.bobT += dt;
    v.pos.y = M.damp(v.pos.y, W.water + _ride.y + Math.sin(v.bobT * 1.3) * 0.02 + Math.min(0.22, sp * 0.012), 9, dt);
    v.pitch = M.damp(v.pitch, _ride.pitch - Math.min(0.14, sp * 0.008) + Math.sin(v.bobT * 1.1) * 0.012, 4, dt); v.roll = M.damp(v.roll, _ride.roll + lean + Math.sin(v.bobT * 0.8) * 0.02, 4, dt);
  }
  // people in the way
  function hitPeople(v) {
    var pl = RP.G.player;
    var sp = Math.abs(v.v); if (sp < 0.8) return;
    var c = Math.cos(v.yaw), s = Math.sin(v.yaw), hx = v.ty.wid / 2 + 0.3, hz = v.ty.len / 2 + 0.3, dir = Math.sign(v.v);
    function local(e) { var dx = e.pos.x - v.pos.x, dz = e.pos.z - v.pos.z; _a.set(dx * c - dz * s, 0, dx * s + dz * c); return Math.abs(_a.x) < hx && Math.abs(_a.z) < hz && Math.abs(e.pos.y - v.pos.y) < 1.6; }
    RP.G.guards.forEach(function (g) {
      if (!g.alive || g.seat || !local(g)) return;
      var imp = new T.Vector3(Math.sin(v.yaw) * dir, 0.45, Math.cos(v.yaw) * dir).multiplyScalar(Math.min(9, sp * 0.7));
      if (sp > 4 && !v.traffic) { g.takeDamage(sp * 7, { dir: imp.clone().normalize(), force: Math.min(6, sp * 0.4), from: v.driver, vehicle: true }); v.v *= 0.9; RP.Cam.shake(0.25); RP.Audio.crash(g.pos, 0.6); }
      else { g.pos.x += Math.sign(_a.x || 1) * c * 0.06; g.pos.z -= Math.sign(_a.x || 1) * s * 0.06; }
    });
    // a Halcyon car into the player on foot
    if (v.ai && pl && pl.alive && !pl.vehicle && pl.state !== 'ragdoll' && local(pl) && sp > 4) {
      pl.takeDamage(sp * 3.5, { dir: new T.Vector3(Math.sin(v.yaw) * dir, 0, Math.cos(v.yaw) * dir) });
      if (pl.alive && RP.Player.tumble) RP.Player.tumble(pl, new T.Vector3(Math.sin(v.yaw) * dir * sp * 0.5, 2.5, Math.cos(v.yaw) * dir * sp * 0.5));
      v.v *= 0.7;
    }
    RP.G.civilians.forEach(function (cv) {
      if (!v.traffic && cv.pos.distanceTo(v.pos) < 9 && sp > 3 && cv.scare) cv.scare(v.pos, 4);
      if (!local(cv)) return;
      var sd = Math.sign(_a.x || 1); cv.pos.x += sd * c * (hx - Math.abs(_a.x) + 0.05); cv.pos.z -= sd * s * (hx - Math.abs(_a.x) + 0.05);   // shoved clear, never hurt
    });
  }

  // the player rides in the seat (a film uses it too, js/cine.js)
  V.sit = function (p) {
    var v = p.vehicle, c = Math.cos(v.yaw), s = Math.sin(v.yaw), se = v.ty.seat; p.yaw = v.yaw;
    p.pos.set(v.pos.x + se[0] * c + se[2] * s, v.pos.y + se[1] - 0.63 * (p.actor.height / 1.8) * 1.04, v.pos.z - se[0] * s + se[2] * c);   // seat height is where the hips sit (the sitting clip's hips are 0.63 m above its root)
  };
  // the driver each frame (called from the player's state machine)
  V.stepDriver = function (p, dt) {
    var v = p.vehicle, I = RP.In;
    var thr = I.move.y, st = -I.move.x, hb = I.down('jump'), busy = RP.G.time < p.busyT; if (busy) { thr = st = 0; hb = false; }
    drive(v, dt, thr, st, hb); hitPeople(v);
    if (v.hit > 3) { RP.Cam.shake(Math.min(0.9, v.hit * 0.05)); RP.Audio.crash(v.pos, v.hit * 0.11); if (v.hit > 15) p.takeDamage(Math.min(20, (v.hit - 12) * 1.1), {}); }   // (a big smash hurts; scrapes and knocks don't)
    v.hit = 0;
    V.sit(p); p.speed = 0; p.vel.set(Math.sin(v.yaw) * v.v, 0, Math.cos(v.yaw) * v.v); p.onGround = true;
    p.noise = Math.abs(v.v) > 2 ? 22 : 8;
    if (!busy && (I.pressed('enter') || I.pressed('interact'))) V.exit(p, true);
  };
  // level of detail by camera distance: 0 the full car, 1 one mesh, 2 not drawn. A full car is some 16,000 triangles: beyond
  // 9 m Low draws only the nearest one so (_one, given up only to one that is clearly nearer)
  var FAR_D = { low: 21, medium: 50, high: 80 }, _one = null;
  function setLod(v, lvl) {
    if (v.lod === lvl) return; v.lod = lvl;
    var g = v.g, far = g.userData.far;
    g.visible = lvl < 2;
    g.children.forEach(function (c) { c.visible = c === far ? lvl === 1 : c === g.userData.shade ? lvl < 2 : lvl === 0; });
  }
  V.update = function (dt) {
    var p = RP.G.player, cam = RP.R.camera, qn = RP.R.qname, farD = FAR_D[qn] || 50;
    var low = qn === 'low', od = 1e9; if (low) { if (_one && (_one.driver === p || V.list.indexOf(_one) < 0)) _one = null; if (_one) od = cam.position.distanceTo(_one.pos) - 2; V.list.forEach(function (v) { var d = v === _one || v.driver === p ? 1e9 : cam.position.distanceTo(v.pos); if (d < od) { od = d; _one = v; } }); }
    var hideD = Math.max(160, ((RP.B && RP.B.range && RP.B.range.civ) || 240) * 1.5);
    for (var i = 0; i < V.list.length; i++) {
      var v = V.list[i]; if (v.gone && !v.g.visible) continue;
      var cd = cam.position.distanceTo(v.pos);
      setLod(v, v.driver === p || (cd < farD && (!low || cd < 9 || v === _one)) ? 0 : cd < hideD ? 1 : 2); if (v.lod === 1) RP.Cars.size(v.g.userData.far, cd);
      if (v.gone) { /* lies where it fell */ }
      else if (v.fly) stepFly(v, dt);
      else if (v.film) v.film(v, dt);   // (a film drives it, js/cine.js)
      else if (v.traffic && RP.Traffic) RP.Traffic.step(v, dt);
      else if (v.crew) RP.Pursuit.step(v, dt);
      else if (!v.driver && (Math.abs(v.v) > 0.05 || v.air || v.kx || v.kz || v.kw)) { drive(v, dt, 0, 0, true); hitPeople(v); v.hit = 0; }   // rolls to a stop
      else if (!v.driver && v.ty.water && cd < 200) float(v, dt, 0, 0);   // lies at its berth
      if (v.flip) stepFlip(v, dt);
      // the fire reaches the tank (the one you have just climbed out of gives you time to get clear)
      if (v.fuse != null) { if (v.driver) v.fuse = Math.max(v.fuse, 2.4); else if (!(v.had && p && p.alive && p.pos.distanceTo(v.pos) < 7)) v.fuse -= dt; if (v.fuse <= 0) V.blow(v); }
      if (v.hp < v.full * 0.45 && cd < 220) RP.FX.burn(v, dt);
      var g = v.g; g.position.copy(v.pos); g.rotation.set(v.pitch, v.yaw, v.roll, 'YXZ'); V.lay(v);
      v.spinA += v.v * dt / (v.ty.wheelR || 1);
      for (var k = 0; k < g.userData.wheels.length; k++) { var w = g.userData.wheels[k]; w.spin.rotation.x = v.spinA; if (w.front) w.piv.rotation.y = v.steer; }
      if (v.lod === 0 && dt > 0) RP.Cars.spinBlur(g, v.type, v.v);
      if (g.userData.wheel) g.userData.wheel.rotation.z = -v.steer * 2.2;
      // lamps on while somebody drives it; the brake lamps when it slows (held a moment, so they don't flicker)
      if (v.lod === 0 && dt > 0) { var sp1 = Math.abs(v.v); if (sp1 < (v.sp0 || 0) - 1.6 * dt - 1e-4) v.brT = 0.22; else v.brT = Math.max(0, (v.brT || 0) - dt); v.sp0 = sp1; RP.Cars.lamps(g, !v.dead && (v.driver || v.traffic || v.crew), !v.dead && v.brT > 0); }
      if (!v.fly && !v.gone) syncBox(v);
    }
    // prompt
    if (p && p.alive && (p.state === 'move' || p.state === 'swim') && !RP.HUD.interact) { var nv = V.near(p); if (nv && p.state === 'swim' && !nv.ty.water) nv = null; V._near = nv;   // (swimming, a launch alongside)
      if (nv) RP.HUD.interact = RP.t(nv.ty.water || nv.traffic ? 'Take the {v}' : 'Drive the {v}', { v: RP.t(nv.ty.name) }); } else V._near = null;
    // a driver who was killed or thrown out leaves the car
    V.list.forEach(function (v) { if (v.driver && (v.driver.state !== 'drive' || !v.driver.alive)) { v.driver.vehicle = null; v.driver = null; v.box.see = false; } });
  };
  V.drive = drive; V.hitPeople = hitPeople; V.syncBox = syncBox;
  V.interact = function (p) { if (p.vehicle) return false; var v = V._near || V.near(p); return v ? V.enter(p, v) : false; };

  // the driver's hands on the wheel (called after the actor's pose is made)
  var _hl = new T.Vector3(), _hr = new T.Vector3(), _pl = new T.Vector3();
  V.pose = function (p) {
    var v = p.vehicle, a = p.actor, b = a.bones, w = v.g.userData.wheel; if (!w || !RP.Chars.ikPole) return;
    w.updateMatrixWorld(true);
    _hl.set(0.16, 0.02, 0).applyMatrix4(w.matrixWorld); _hr.set(-0.16, 0.02, 0).applyMatrix4(w.matrixWorld);
    var rq = a.root.quaternion;
    b.upperarm_l.getWorldPosition(_pl).add(_a.set(0.4, -1, 0).applyQuaternion(rq)); RP.Chars.ikPole(b.upperarm_l, b.lowerarm_l, b.hand_l, _hl, _pl, 1);
    // feet to the pedals, knees up (the sitting clip is a chair; a car seat is lower with the legs out in front)
    var vp = v.rpos || v.pos, vy = v.ryaw != null ? v.ryaw : v.yaw;
    var c = Math.cos(vy), sn = Math.sin(vy), se = v.ty.seat, fy = vp.y + (v.ty.water ? 0.36 : 0.26);
    ['l', 'r'].forEach(function (sd, i) {
      var lx = se[0] + (i ? -0.11 : 0.13), lz = se[2] + 0.78;
      _hl.set(vp.x + lx * c + lz * sn, fy, vp.z - lx * sn + lz * c);
      b['thigh_' + sd].getWorldPosition(_pl).add(_a.set(0, 1, 0.6).applyQuaternion(rq));
      RP.Chars.ikPole(b['thigh_' + sd], b['calf_' + sd], b['foot_' + sd], _hl, _pl, 1);
    });
    w.updateMatrixWorld(true); _hl.set(0.16, 0.02, 0).applyMatrix4(w.matrixWorld);
    if (p.wheelW != null ? p.wheelW > 0.01 : !p.aiming && !(p.hipT > 0)) { b.upperarm_r.getWorldPosition(_pl).add(_a.set(-0.4, -1, 0).applyQuaternion(rq)); RP.Chars.ikPole(b.upperarm_r, b.lowerarm_r, b.hand_r, _hr, _pl, p.wheelW == null ? 1 : M.smooth(p.wheelW)); }
  };
})();
