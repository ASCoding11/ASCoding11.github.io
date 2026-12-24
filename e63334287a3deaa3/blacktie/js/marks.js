/* Agent 00X - what hard driving leaves behind: dents and scratches in the bodywork, parts knocked off, tyre marks, tyre smoke.
 *
 * Dents. Cars of a type share their shapes (cars.js). One that has been hit shows its own copy of the points and normals, worked
 * out afresh from the shared shape with all its dents at once, when it is next drawn (MK.frame, one car a frame).
 *   MK.knock(v, o, nx, nz, k, rub)   two cars met: k m/s along (nx, nz), which points from o to v, rub m/s past each other
 *   MK.wall(v, nx, nz, k, x, z)      one car met something that stands still, k m/s; (x, z): which way it was going, m/s
 *   MK.rub(v, nx, nz, x, z, dt)      along a wall, for as long as it lasts: a stream of sparks, and scratches that grow longer
 *   MK.hit(v, x, y, z, nx, ny, nz, o)   one dent: the bodywork at (x, y, z), in the car's own metres (x its left, y up from the road,
 *                                    z forward), is driven in the way (nx, ny, nz) points. o: { deep, wide (m), hurt (0..1, how much paint
 *                                    is gone), long (m, how far the scratches reach along the side) }
 *   MK.wear(v, m, geo)               a surface of the car has this (shared) shape from now on: a door coming off its shell (aboard.js)
 *   MK.free(g)                       lets go of the copies under g, before it is thrown away
 * Scratches are kept in the paint's colours: how far blue stands above red (cars.js, C.paintwork).
 *
 * Tyres. V.drive says how hard they slide: v.tyre (the rear ones) and v.lock (all four, braking), 0..1. Each wheel that does lays
 * a dark ribbon on the road. All ribbons are one mesh, and the oldest pieces go first.
 */
(function () {
  'use strict';
  var T = THREE, RP = window.RP, M = RP.M, MK = RP.Marks = {};
  // most: dents a car can have; deep: the deepest (m); part: from how hard a hit something comes off (m/s)
  var TN = MK.TUNE = { most: 7, deep: 0.24, part: 8 };
  function rnd(a, b) { return a + Math.random() * (b - a); }

  // ------------------------------------------------------------------ what happened to it
  MK.hit = function (v, x, y, z, nx, ny, nz, o) {
    if (v.ty.water || v.gone || !(o.deep > 0.01 || o.hurt > 0.04)) return;
    var L = v.dents || (v.dents = []), now = RP.G.time, old = null, best = 0.45 * 0.45, i, d, q;
    for (i = 0; i < L.length; i++) { d = L[i]; q = (d.x - x) * (d.x - x) + (d.y - y) * (d.y - y) + (d.z - z) * (d.z - z); if (q < best && d.nx * nx + d.ny * ny + d.nz * nz > 0.5) { best = q; old = d; } }
    if (old) {   // the same place again: deeper, unless it is still the same blow
      var was = old.deep + old.hurt; old.deep = now - old.t < 0.25 ? Math.max(old.deep, o.deep) : Math.min(TN.deep, old.deep + o.deep * 0.6); old.wide = Math.max(old.wide, o.wide); old.long = Math.max(old.long, o.long || 0); old.hurt = Math.min(1, now - old.t < 0.25 ? Math.max(old.hurt, o.hurt) : old.hurt + o.hurt * 0.6); old.t = now; if (old.deep + old.hurt - was < 0.02) return;
    } else {
      if (L.length >= TN.most) { var w = 0; for (i = 1; i < L.length; i++) if (L[i].deep + L[i].hurt * 0.04 < L[w].deep + L[w].hurt * 0.04) w = i; if (L[w].deep + L[w].hurt * 0.04 > o.deep + o.hurt * 0.04) return; L.splice(w, 1); }
      L.push({ x: x, y: y, z: z, nx: nx, ny: ny, nz: nz, deep: Math.min(TN.deep, o.deep), wide: o.wide, long: o.long || 0.4, hurt: Math.min(1, o.hurt), t: now, s: rnd(0, 6.28) });
    }
    v.dentN = (v.dentN || 0) + 1;
  };
  // where on the outline of v, in its own metres, something lies that pushes it the way (nx, nz)
  function facing(v, nx, nz, out) {
    var c = Math.cos(v.yaw), s = Math.sin(v.yaw), r = nx * c - nz * s, f = nx * s + nz * c, w = v.ty.wid / 2 - 0.04, l = v.ty.len / 2 - 0.1;
    out.x = Math.abs(r) > 0.2 ? -Math.sign(r) * w : 0; out.z = Math.abs(f) > 0.2 ? -Math.sign(f) * l : 0; out.nx = r; out.nz = f; return out;
  }
  function paint(v) { var m = v.g.userData.paint; return m && m.material.color; }
  function world(v, x, z, out) { var c = Math.cos(v.yaw), s = Math.sin(v.yaw); out.x = v.pos.x + x * c + z * s; out.z = v.pos.z - x * s + z * c; return out; }
  // the point of v's outline that is nearest to (x, z) in the world
  function onto(v, x, z, out) { var c = Math.cos(v.yaw), s = Math.sin(v.yaw), dx = x - v.pos.x, dz = z - v.pos.z, w = v.ty.wid / 2, l = v.ty.len / 2; out.x = M.clamp(dx * c - dz * s, -w, w); out.z = M.clamp(dx * s + dz * c, -l, l); return out; }
  var _p = {}, _q = {}, _a = {}, _b = {};
  function dent(v, x, z, nx, nz, k, rub) {
    var c = Math.cos(v.yaw), s = Math.sin(v.yaw);
    MK.hit(v, x, v.ty.h * 0.36 + rnd(-0.05, 0.05), z, nx * c - nz * s, 0, nx * s + nz * c, { deep: M.clamp((k - 2) * 0.0145, 0, TN.deep), wide: M.clamp(0.42 + k * 0.024, 0.42, 0.88), hurt: M.clamp(k * 0.055 + rub * 0.035, 0, 0.92), long: M.clamp(0.35 + rub * 0.045, 0.35, 1.3) });
  }
  MK.knock = function (v, o, nx, nz, k, rub) {
    // their bodies touch half way between the point of each that is nearest to the other's middle
    world(v, onto(v, o.pos.x, o.pos.z, _p).x, _p.z, _a); world(o, onto(o, v.pos.x, v.pos.z, _q).x, _q.z, _b);
    var x = (_a.x + _b.x) / 2, z = (_a.z + _b.z) / 2, y = (v.pos.y + o.pos.y) / 2 + 0.5, hv = v.yaw - v.slip, ho = o.yaw - o.slip;
    onto(v, x, z, _p); dent(v, _p.x, _p.z, nx, nz, k, rub); onto(o, x, z, _q); dent(o, _q.x, _q.z, -nx, -nz, k, rub);
    var vx = (Math.sin(hv) * v.v + Math.sin(ho) * o.v) * 0.5, vz = (Math.cos(hv) * v.v + Math.cos(ho) * o.v) * 0.5;
    if (k < 3) { if (rub > 3) RP.FX.scrape(x, y, z, vx, vz, nx * 0.2, nz * 0.2, 0.05); return; }
    RP.FX.crash(x, y, z, vx, vz, k, paint(Math.random() < 0.5 ? v : o)); if (k > TN.part && !v.ty.water) part(v, x, y, z, vx, vz, k);
  };
  MK.wall = function (v, nx, nz, k, x, z) {
    var t = Math.hypot(x, z) || 1; if (!nx && !nz) { nx = -x / t; nz = -z / t; }   // (a bank of earth: straight against the way it was going)
    facing(v, nx, nz, _p); dent(v, _p.x, _p.z, nx, nz, k, Math.abs(x * nz - z * nx)); world(v, _p.x, _p.z, _a);
    RP.FX.crash(_a.x, v.pos.y + 0.5, _a.z, x * 0.5 + nx * 2, z * 0.5 + nz * 2, k, paint(v), true); if (k > TN.part) part(v, _a.x, v.pos.y + 0.5, _a.z, x * 0.4 + nx * 2, z * 0.4 + nz * 2, k);
  };
  MK.rub = function (v, nx, nz, x, z, dt) {
    if (!nx && !nz || v.ty.water) return; var sp = Math.hypot(x, z); if (sp < 4) return; facing(v, nx, nz, _p); world(v, _p.x, _p.z, _a);
    RP.FX.scrape(_a.x, v.pos.y + rnd(0.3, 0.62), _a.z, x, z, nx, nz, dt);
    v.rubT = (v.rubT || 0) + dt; if (v.rubT > 0.25) { v.rubT = 0; var c = Math.cos(v.yaw), s = Math.sin(v.yaw); MK.hit(v, _p.x || 0, v.ty.h * 0.36, _p.z * 0.6, nx * c - nz * s, 0, nx * s + nz * c, { deep: 0, wide: 0.4, hurt: M.clamp(sp * 0.02, 0.1, 0.5), long: 0.9 }); }
  };

  // on its roof or its side, or against the rocks; and blown up from inside
  MK.crush = function (v) { var s = Math.random() < 0.5 ? 1 : -1; MK.hit(v, s * v.ty.wid * 0.36, v.ty.h * 0.94, rnd(-0.9, 0.7), -s * 0.45, -0.89, 0, { deep: 0.17, wide: 0.85, hurt: 0.8, long: 0.9 }); };
  MK.burst = function (v) { [[0, 0.8, 1.35, 0, 1, 0], [0, 0.85, -1.4, 0, 0.9, -0.4], [0.7, 0.6, 0.2, 1, 0, 0], [-0.7, 0.6, -0.2, -1, 0, 0]].forEach(function (d) { MK.hit(v, d[0] + rnd(-0.2, 0.2), d[1], d[2] + rnd(-0.3, 0.3), d[3], d[4], d[5], { deep: rnd(0.1, 0.22), wide: 0.8, hurt: 0 }); }); };

  // ------------------------------------------------------------------ something comes off
  var KIT = null;
  function part(v, x, y, z, vx, vz, k) {
    if (!RP.Items || !RP.Items.debris) return; var C = RP.Cars, n = k > 14 ? 2 : 1;
    if (!KIT) {
      KIT = { cap: new C.Bag(), blade: new C.Bag(), ring: new C.Bag() };
      KIT.cap.turn([[0, 0.034], [0.05, 0.03], [0.085, 0.014], [0.15, 0.02], [0.168, 0]], 18, 'trim', 'chrome'); KIT.blade.rbox(0.62, 0.075, 0.035, 0.014, 'trim', 'chrome', C.place(0, 0, 0)); KIT.blade.rbox(0.6, 0.02, 0.02, 0.006, 'trim', 'rubber', C.place(0, 0, 0.022));
      KIT.ring.turn([[0.075, 0], [0.082, 0.022], [0.1, 0.022], [0.104, 0]], 16, 'trim', 'chrome'); Object.keys(KIT).forEach(function (q) { KIT[q] = KIT[q].finish().trim; });
    }
    for (var i = 0; i < n; i++) {
      var m = new T.Mesh(KIT[['cap', 'blade', 'ring'][Math.floor(Math.random() * 3)]], C.mats().trim); m.position.set(x, y + 0.1, z); m.rotation.set(rnd(0, 6), rnd(0, 6), rnd(0, 6));
      RP.Items.debris(m, new T.Vector3(vx * rnd(0.6, 1.1) + rnd(-2, 2), rnd(2.2, 4.4), vz * rnd(0.6, 1.1) + rnd(-2, 2)));
    }
  }

  // ------------------------------------------------------------------ the dents in the metal
  var ACT = [], _o = [0, 0, 0];
  // how far a point of the car has moved: in, crumpled, less and less towards the dent's edge; and just behind a blow from
  // the front, the back or the side the panel's top buckles up into a ridge
  function moved(x, y, z, out) {
    var ox = 0, oy = 0, oz = 0;
    for (var i = 0; i < ACT.length; i++) {
      var d = ACT[i], qx = x - d.x, qy = y - d.y, qz = z - d.z, e = (qx * qx + qy * qy * 1.2 + qz * qz) / (d.wide * d.wide); if (e >= 1) continue;
      var w = (1 - e) * (1 - e), h = d.deep * w * (0.72 + 0.28 * Math.sin(x * 17 + d.s) * Math.sin(y * 24 + d.s * 1.7) + 0.2 * Math.sin((x + z) * 23 + y * 11 + d.s * 3)), a = (qx * d.nx + qy * d.ny + qz * d.nz) / d.wide - 0.4;
      ox += d.nx * h; oz += d.nz * h; oy += d.ny * h; if (!d.ny) oy += d.deep * 0.55 * Math.exp(-a * a * 30) * (1 - e) * M.clamp(qy * 5 + 0.2, -0.25, 1);
    }
    out[0] = ox; out[1] = oy; out[2] = oz;
  }
  MK.live = 0;   // copies in use
  function copy(b, paint) {   // its own points, normals and (paint) colours; the rest stays the shared shape's
    MK.live++; var g = new T.BufferGeometry(), A = b.attributes; g.setIndex(b.index);
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(A.position.array), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(A.normal.array), 3)); if (A.uv) g.setAttribute('uv', A.uv);
    if (A.color) g.setAttribute('color', paint ? new T.BufferAttribute(new Float32Array(A.color.array), 3) : A.color);
    if (!b.boundingSphere) b.computeBoundingSphere(); g.boundingSphere = b.boundingSphere.clone(); g.boundingSphere.radius += 0.1; g.userData = { of: b, paint: paint }; return g;
  }
  function drop(g) { if (!g || !g.userData.of) return; MK.live--; var of = g.userData.of.attributes; g.setIndex(null); ['uv', 'color'].forEach(function (k) { if (g.attributes[k] === of[k]) g.deleteAttribute(k); }); g.dispose(); }   // (what it shares is not its to throw away)
  function bend(v, m) {
    var u = m.userData, g = m.geometry, b = g.userData.of || g, i, j, n; if (u.bent === v.dentN && g !== b) return false; u.bent = v.dentN;
    if (g === b) g = m.geometry = copy(b, /paint/.test(m.material.name));
    var B = b.attributes.position.array, N = b.attributes.normal.array, P = g.attributes.position.array, Q = g.attributes.normal.array, L = v.dents, e = 0.02; P.set(B); Q.set(N); ACT = L.filter(function (d) { return d.deep > 0.01; });
    for (i = 0; i < B.length && ACT.length; i += 3) {
      var x = B[i], y = B[i + 1], z = B[i + 2], on = false; for (j = 0; j < ACT.length && !on; j++) { var d = ACT[j], qx = x - d.x, qy = y - d.y, qz = z - d.z; on = qx * qx + qy * qy * 1.2 + qz * qz < d.wide * d.wide; } if (!on) continue;
      moved(x, y, z, _o); var mx = _o[0], my = _o[1], mz = _o[2]; P[i] = x + mx; P[i + 1] = y + my; P[i + 2] = z + mz;
      // the normal: two short steps along the surface, moved with it
      var nx = N[i], ny = N[i + 1], nz = N[i + 2], tx, ty, tz, l; if (Math.abs(ny) < 0.9) { tx = nz; ty = 0; tz = -nx; } else { tx = 0; ty = -nz; tz = ny; } l = e / Math.hypot(tx, ty, tz); tx *= l; ty *= l; tz *= l;
      var sx = ny * tz - nz * ty, sy = nz * tx - nx * tz, sz = nx * ty - ny * tx;
      moved(x + tx, y + ty, z + tz, _o); tx += _o[0] - mx; ty += _o[1] - my; tz += _o[2] - mz; moved(x + sx, y + sy, z + sz, _o); sx += _o[0] - mx; sy += _o[1] - my; sz += _o[2] - mz;
      nx = ty * sz - tz * sy; ny = tz * sx - tx * sz; nz = tx * sy - ty * sx; l = Math.hypot(nx, ny, nz); if (l > 1e-9) { Q[i] = nx / l; Q[i + 1] = ny / l; Q[i + 2] = nz / l; }
    }
    g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
    if (g.userData.paint) {
      var C = b.attributes.color.array, D = g.attributes.color.array; for (i = 0, n = B.length; i < n; i += 3) {
        var h = 0; for (j = 0; j < L.length; j++) { var r = L[j], ax = B[i] - r.x, ay = B[i + 1] - r.y, az = B[i + 2] - r.z, al = (ax * r.nz - az * r.nx) / Math.max(r.long, r.wide * 0.7), de = (ax * r.nx + ay * r.ny + az * r.nz) / 0.4, up = r.ny ? 0 : ay / 0.3, q = al * al + de * de + up * up; if (q < 1.5625) h += r.hurt * Math.min(1, 1.25 - Math.sqrt(q)); }
        D[i + 2] = C[i + 2] + Math.min(1, h);
      }
      g.attributes.color.needsUpdate = true;
    }
    return true;
  }
  MK.wear = function (v, m, geo) { if (m.geometry !== geo) drop(m.geometry); m.geometry = geo; m.userData.bent = -1; if (v.dents) bend(v, m); };
  MK.shape = function (m) { return m.geometry.userData.of || m.geometry; };
  MK.free = function (g) { g.traverse(function (o) { if (o.isMesh && o.geometry.userData.of) { var b = o.geometry.userData.of; drop(o.geometry); o.geometry = b; o.userData.bent = -1; } }); };
  function dress(v) {
    var u = v.g.userData, did = false, D = u.doors; function one(m) { if (m && m.visible && m.parent && m.material && bend(v, m)) did = true; }
    v.g.children.forEach(function (m) { if (m.isMesh && m !== u.seat && m !== u.wheel && (m !== u.shade || RP.R.q.shadow)) one(m); }); if (D && v.lod === 0) [D.l, D.r].forEach(function (p) { if (p) p.children.forEach(one); }); return did;
  }

  // ------------------------------------------------------------------ rubber on the road
  var SK = null;
  function ribbons() {
    var n = RP.R.qname === 'low' ? 420 : 900, g = new T.BufferGeometry(), ix = new Uint16Array(n * 6), i, q;
    for (i = 0; i < n; i++) { q = i * 4; ix.set([q, q + 1, q + 2, q + 2, q + 1, q + 3], i * 6); }
    g.setIndex(new T.BufferAttribute(ix, 1)); g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 12), 3).setUsage(T.DynamicDrawUsage)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(n * 16), 4).setUsage(T.DynamicDrawUsage));
    var m = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, toneMapped: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -3 }); m.name = 'tyre marks';
    SK = { n: n, i: 0, used: 0, m: new T.Mesh(g, m) }; SK.m.frustumCulled = false; SK.m.renderOrder = 1; SK.m.name = 'tyres'; RP.R.scene.add(SK.m);
  }
  // one piece of road, from a to b: each { x, y, z, sx, sz (half its width across), a (how dark) }
  function lay(a, b) {
    var P = SK.m.geometry.attributes.position, C = SK.m.geometry.attributes.color, i = SK.i, p = P.array, c = C.array, k = i * 12, q = i * 16; SK.i = (i + 1) % SK.n; SK.used = Math.min(SK.n, SK.used + 1);
    [[a, 1], [a, -1], [b, 1], [b, -1]].forEach(function (e, j) { var o = e[0], s = e[1]; p[k + j * 3] = o.x + o.sx * s; p[k + j * 3 + 1] = o.y; p[k + j * 3 + 2] = o.z + o.sz * s; c[q + j * 4] = c[q + j * 4 + 1] = c[q + j * 4 + 2] = 0.012; c[q + j * 4 + 3] = o.a * 0.62; });
    P.addUpdateRange(k, 12); C.addUpdateRange(q, 16); P.needsUpdate = C.needsUpdate = true; SK.m.geometry.setDrawRange(0, SK.used * 6); SK.m.visible = true;
  }
  function road(p, y) { return RP.W.ground(p.x, p.z, y + 0.35, 0.35).y + 0.014; }
  function wheel(v, i, dark) {
    var S = v.treads || (v.treads = [null, null, null, null]), was = S[i]; if (dark < 0.07 && !was) return;
    var x = v.ty.track / 2 * (i % 2 ? -1 : 1), z = v.ty.wb / 2 * (i < 2 ? 1 : -1), p = world(v, x, z, { y: 0, sx: 0, sz: 0, a: dark });
    if (!was) { p.a = 0; p.y = road(p, v.pos.y); S[i] = p; return; }
    var dx = p.x - was.x, dz = p.z - was.z, L = Math.hypot(dx, dz); if (L > 4) { S[i] = null; return; } if (L < (dark < 0.07 ? 0.05 : 0.32)) return;
    p.sx = -dz / L * 0.068; p.sz = dx / L * 0.068; if (!was.sx && !was.sz) { was.sx = p.sx; was.sz = p.sz; } if (dark < 0.07) p.a = 0; p.y = road(p, v.pos.y); lay(was, p); S[i] = p.a ? p : null;
  }
  function tyres(v, dt, cam) {
    var off = v.air || v.fly || v.flip || v.gone, r = off ? 0 : v.tyre || 0, f = off ? 0 : v.lock || 0; if (!r && !f && !v.treads) return;
    if (Math.abs(v.pos.x - cam.x) + Math.abs(v.pos.z - cam.z) > 130) { v.treads = null; return; }
    for (var i = 0; i < 4; i++) wheel(v, i, i < 2 ? f : Math.max(f, r));
    var sp = Math.hypot(Math.sin(v.yaw - v.slip) * v.v + v.kx, Math.cos(v.yaw - v.slip) * v.v + v.kz), k = Math.max(r, f * 0.6); if (k < 0.42 || sp < 5) return;
    v.puffT = (v.puffT || 0) - dt; if (v.puffT > 0) return; v.puffT = 0.05 / RP.R.q.particles; world(v, v.ty.track / 2 * (Math.random() < 0.5 ? 1 : -1), -v.ty.wb / 2, _a); RP.FX.tyre(_a.x, v.pos.y, _a.z, Math.sin(v.yaw) * v.v, Math.cos(v.yaw) * v.v, k);
  }

  MK.frame = function (dt) {
    var L = RP.Vehicles.list, cam = RP.R.camera.position, done = false;
    for (var i = 0; i < L.length; i++) { var v = L[i]; if (v.ty.water) continue; if (dt > 0) tyres(v, dt, cam); if (!done && v.dents && v.lod < 2) done = dress(v); }
  };
  // (made at the first start, so that R.warm has its shader ready before the first skid)
  MK.clear = function () { if (!SK) ribbons(); SK.i = SK.used = 0; SK.m.visible = false; SK.m.geometry.setDrawRange(0, 0); };
})();
