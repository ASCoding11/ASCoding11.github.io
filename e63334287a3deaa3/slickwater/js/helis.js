/*
 * Helicopters (RP.Helis): how one flies, and where they stand. It is one of RP.Vehicles' vehicles (ty.air); vehicles.js calls fly() instead
 * of its tyres. ctl: throttle -1..1 (nose down, nose up), steer -1..1 (1: left), lift -1..1 (down, up).
 *
 *   .fly(v, dt)     one step: the rotor's speed, lean, climb, drag, the ground under the skids, the water
 *   .walls(v)       buildings are solid for its body, and worse for the rotor
 *   .shine(v, P)    its landing lamp, the coloured lights and the beacon
 *   .AT             the pads: [x, z, yaw, colour]; one stands at each near you
 *
 * The feel: it takes four seconds to spin up. You fly it by leaning: ahead to go, back to stop. Let go and it levels itself and comes to a
 * hover, and holds its height. Slow, A and D turn it on the spot; fast, it banks into the bend. Without an engine it sinks turning.
 */
(function () {
  'use strict';
  var T = THREE, W = RP.W, M = RP.M, V = RP.Vehicles, C = RP.Cars, H = RP.Helis = {}, _g = {}, CEIL = 430, SKID = [[1.1, 1.4], [-1.1, 1.4], [1.1, -1.4], [-1.1, -1.4]];
  V.HANDLING.heli = { kg: 1450, kw: 480, a0: 6.5, top: 62, mu: 1, drive: 'r', cg: 1.4, hz: 1, damp: 0.5, gears: 1 };
  function wreck(v) {   // dropped out of the sky: glass gone, belly and nose crushed, and it will burn
    if (!v.dead) V.damage(v, 200); v.willBurn = true; v.deadT = Math.max(v.deadT || 0, 2); v.bits |= 1022; if (v.h) { C.broken(v.h, v.bits); [[0, 0.7, 2.2, 0], [0.8, 0.7, 1.2, 2], [-0.8, 0.8, 0.6, 3], [0, 1.6, -4.4, 2]].forEach(function (d) { C.dent(v.h, d[0], d[1], d[2], 0.3, d[3]); }); } if (RP.FX && RP.FX.glassBurst) RP.FX.glassBurst(v.pos.x, v.pos.y + 1.4, v.pos.z, 0, 0); if (RP.Audio && RP.Audio.glass) RP.Audio.glass(v.pos);
  }
  function soft(x, k) { return M.clamp(x, -k, k); }

  H.fly = function (v, dt) {
    var t = v.ty, q = v.ctl, on = !!q && !v.dead, thr = on ? M.clamp((q.throttle || 0) - (q.brake || 0), -1, 1) : 0, st = on ? M.clamp(q.steer || 0, -1, 1) : 0, up = on ? M.clamp(q.lift || 0, -1, 1) : 0;
    v.spool = M.clamp((v.spool || 0) + (on ? dt / 4 : -dt / (v.air ? 5 : 9)), 0, 1); v.turn = (v.turn + (v.spool * v.spool * 21 + (v.spool > 0 ? 0.4 : 0)) * dt) % 62.8318; if (v.spool < 0.9 && !v.air) { thr = st = up = 0; }
    var s = Math.sin(v.yaw), c = Math.cos(v.yaw), vf = v.vx * s + v.vz * c, vl = v.vx * c - v.vz * s, sp = Math.hypot(vf, vl), y0 = -1e9, i, k, wx, wz, F = RP.FX;
    for (i = 0; i < 4; i++) { wx = v.pos.x + SKID[i][0] * c + SKID[i][1] * s; wz = v.pos.z - SKID[i][0] * s + SKID[i][1] * c; k = W.ground(wx, wz, v.pos.y + 0.4, 0.35, _g).y; if (k > y0) y0 = k; }
    if (y0 < W.water - 0.4) y0 = W.water - 1.6; var h = v.pos.y - y0, was = v.air; v.high = h;
    if (h > 0.06 || up > 0 && v.spool >= 0.9) {
      v.air = h > 0.06;
      if (v.dead) {   // no engine: it comes down turning, the rotor's own wind holding it back a little
        v.vy += (-9.8 - v.vy * 0.55) * dt; v.w += (2.6 * (v.uid & 1 ? 1 : -1) - v.w) * 0.8 * dt; v.pitch += (0.16 - v.pitch) * dt; v.roll += (0.2 - v.roll) * dt; v.vx *= 1 - 0.25 * dt; v.vz *= 1 - 0.25 * dt;
      } else {
        // asked for: a speed ahead; got by leaning, so never at once
        var want = thr > 0 ? thr * t.top : thr * 15, af = soft((want - vf) * (thr ? 0.55 : 0.8), thr ? t.a0 : 6), al = soft(-vl * 1.1, 7), low = M.clamp(1 - h / 7, 0, 1);
        if (h < 1.2) af *= 0.35 + 0.5 * h; v.vx += (af * s + al * c) * dt; v.vz += (af * c - al * s) * dt;
        var yawTo = st * (sp < 9 ? 1.25 : 11.5 / sp); v.w += (yawTo - v.w) * Math.min(1, 2.6 * dt); var turnL = v.w * Math.max(0, vf);   // (what the bend itself asks of the rotor)
        var vyTo = up > 0 ? up * 9 : up * M.lerp(8, 2.0, low); if (v.pos.y > CEIL) vyTo = Math.min(vyTo, (CEIL - v.pos.y) * 0.4); if (!v.driver && !up) vyTo = q ? 0 : -2; v.vy += (vyTo - v.vy) * Math.min(1, (up ? 1.5 : 2.2) * dt);
        k = Math.min(1, 2.6 * dt); var tm = RP.G.time + v.uid; v.pitch += (Math.atan(af / 9.8) * 0.52 + M.clamp(vf / t.top, -0.3, 1) * 0.14 + Math.sin(tm * 1.3) * 0.006 - v.pitch) * k; v.roll += (-M.clamp(Math.atan(turnL / 9.8) * 0.8 + Math.atan(al / 9.8) * (sp < 9 ? 0.5 : 0.1), -0.62, 0.62) + Math.sin(tm * 1.7) * 0.008 - v.roll) * k;
        v.ax = af; v.ay = al;
      }
      v.vx *= 1 - 0.012 * sp / t.top * dt * 60 * 0.1; v.vz *= 1 - 0.012 * sp / t.top * dt * 60 * 0.1;
    }
    // the end of the game: a wind that stops you before the line and turns you round
    if (v.air && !v.dead && RP.Boats.hold(v, 120, 16, dt)) { var gust = v.edge * v.edge; v.roll += Math.sin(RP.G.time * 5.1) * 0.16 * gust * dt * 3; v.pitch += Math.sin(RP.G.time * 3.7) * 0.12 * gust * dt * 3; v.vy += Math.sin(RP.G.time * 2.9) * 5 * gust * dt; if (v.driver && v.driver === RP.G.player && !v.told && v.edge > 0.25) { v.told = true; RP.emit('callout', RP.t('Radio') + ': ' + RP.t('That’s as far as this one goes')); if (RP.Audio && RP.Audio.mech) RP.Audio.mech('open', v.pos); } } else if (!v.edge) v.told = false;
    v.yaw = M.wrap(v.yaw + v.w * dt); v.pos.x += v.vx * dt; v.pos.z += v.vz * dt; v.pos.y += v.vy * dt; h = v.pos.y - y0;
    if (h <= 0 && v.vy <= 0.01) {   // on the skids
      if (was && v.vy < -0.5) { var hard = -v.vy + Math.max(0, sp - 9) * 0.35; if (RP.Audio && RP.Audio.impact) RP.Audio.impact('car', v.pos, Math.min(2, 0.3 + hard * 0.15)); if (hard > 5) { v.hit = Math.max(v.hit || 0, hard); V.damage(v, (hard - 5) * 9, v.pos.x + s * 2, v.pos.y + 0.6, v.pos.z + c * 2, 0, 0, hard); if (hard > 9) wreck(v); RP.emit('crash', { v: v, with: null, dv: hard, pos: v.pos, mat: 'stone' }); } }
      v.pos.y = y0; v.vy = 0; v.air = false; k = Math.max(0, 1 - (up > 0 ? 1 : 5) * dt); v.vx *= k; v.vz *= k; v.w *= Math.max(0, 1 - 6 * dt); v.pitch *= Math.max(0, 1 - 7 * dt); v.roll *= Math.max(0, 1 - 7 * dt);
    }
    if (v.pos.y < W.water - 0.5 && y0 < W.water - 1) { if (!v.dead) { V.damage(v, 200); v.willBurn = false; v.dead = true; if (F && F.splash) F.splash(v.pos.x, W.water, v.pos.z, 2.5); if (v.driver) { RP.emit('callout', RP.t('Flooded')); V.exit(v.driver); } } v.vx *= 0.96; v.vz *= 0.96; v.w *= 0.96; v.vy = Math.max(v.vy, -0.7); }
    v.v = v.vx * Math.sin(v.yaw) + v.vz * Math.cos(v.yaw); v.slip = 0; v.steer += (st * 0.4 - v.steer) * Math.min(1, 6 * dt); v.thr = 0.35 + 0.45 * Math.max(Math.abs(thr), Math.abs(up)); v.rpm = v.spool; v.load = v.thr; v.screech = 0; v.asleep = false;
    // the wind it makes: dust off the ground, spray off the water
    if (v.spool > 0.6 && h < 9 && F && RP.G.focus && Math.abs(RP.G.focus.x - v.pos.x) + Math.abs(RP.G.focus.z - v.pos.z) < 90) { v.sprT = (v.sprT || 0) - dt; if (v.sprT <= 0) { v.sprT = 0.07; var a = Math.random() * 6.283, d = 3 + Math.random() * 3, sea = y0 < W.water - 1, dx = Math.sin(a), dz = Math.cos(a); if (F.dust) F.dust(v.pos.x + dx * d, (sea ? W.water : y0) + 0.1, v.pos.z + dz * d, dx, 0.12, dz, sea ? '#dfe8ea' : '#a39c90', 1, 0.8, 3.2 * (1 - h / 11)); } }
  };

  // ------------------------------------------------------------------ buildings
  var RING = []; (function () { for (var i = 0; i < 12; i++) RING.push([Math.sin(i / 12 * 6.2832), Math.cos(i / 12 * 6.2832)]); })();
  function wall(x, z, y) { return RP.City && RP.City.height ? RP.City.height(x, z) > y || RP.Tops.solid(x, z, y) : false; }
  function push(v, x, z, y, blade) {   // out of a building, by the way its samples say is free
    var nx = 0, nz = 0, r, i; for (r = 0.8; r < 5 && !nx && !nz; r += 1) for (i = 0; i < 12; i++) if (!wall(x + RING[i][0] * r, z + RING[i][1] * r, y)) { nx += RING[i][0]; nz += RING[i][1]; }
    var l = Math.hypot(nx, nz), d; if (l < 0.05) { nx = v.pos.x - x; nz = v.pos.z - z; l = Math.hypot(nx, nz) || 1; } nx /= l; nz /= l; for (d = 0.1; d < 5 && wall(x + nx * d, z + nz * d, y); d += 0.15) { }
    v.pos.x += nx * d; v.pos.z += nz * d; struckAt(v, x, y, z, nx, nz, blade);
  }
  function struckAt(v, x, y, z, nx, nz, blade) {
    var vn = v.vx * nx + v.vz * nz, F = RP.FX; if (vn < 0) { v.vx -= 1.25 * vn * nx; v.vz -= 1.25 * vn * nz; } vn = Math.max(0, -vn); v.w += (RP.M.clamp(nx * Math.cos(v.yaw) - nz * Math.sin(v.yaw), -1, 1)) * Math.min(1.5, vn * 0.1);
    if (blade && F && F.sparks) F.sparks(x, y, z, nx, 0.2, nz, 10); var hurt = blade ? 2.5 + vn * 3 : Math.max(0, vn - 1.5) * 4, now = RP.G.time; if (hurt > 1 && !(now - v.struck < 0.25)) { v.struck = now; v.hit = Math.max(v.hit || 0, vn); if (blade) V.damage(v, hurt); else V.damage(v, hurt, x, y + 0.6, z, nx, nz, vn); if (RP.Audio && RP.Audio.impact) RP.Audio.impact('car', v.pos, blade ? 1.4 : 1); if (vn > 2.5) RP.emit('crash', { v: v, with: null, dv: vn, pos: { x: x, y: y, z: z }, mat: 'stone' }); }
  }
  // things the height picture doesn't know: landmarks, lamp posts, bridges' towers. Only the rotor asks here; bump() (vehicles.js) sees to the body
  var _b = []; _b._raw = true;
  function struck(v) {
    var y = v.pos.y + 2.9, cx = v.pos.x - Math.sin(v.yaw) * 0.45, cz = v.pos.z - Math.cos(v.yaw) * 0.45, l = W.near(cx, cz, 5, _b), n = W.nearN; for (var i = 0; i < n; i++) {
      var b = l[i]; if (b.veh || b.off || b.nocol || b.deck || b.y0 > y + 0.1 || b.y1 < y) continue; var q = W.toLocal(b, cx, cz, _l) || _l, ex = M.clamp(_l.x, -b.hx, b.hx), ez = M.clamp(_l.z, -b.hz, b.hz), dx = _l.x - ex, dz = _l.z - ez, d = Math.hypot(dx, dz); if (d > 4.8) continue;
      if (d < 0.01) { dx = _l.x; dz = _l.z; d = Math.hypot(dx, dz) || 1; W.toWorldDir(b, dx / d, dz / d, _n); d = 0; } else W.toWorldDir(b, dx / d, dz / d, _n); v.pos.x += _n.x * (4.82 - d); v.pos.z += _n.z * (4.82 - d); struckAt(v, cx - _n.x * d, y, cz - _n.z * d, _n.x, _n.z, true); return true;
    } return false;
  }
  var _l = { x: 0, z: 0 }, _n = { x: 0, z: 0 };
  H.walls = function (v) {
    if (!v.air && !v.spool) return; var c = Math.cos(v.yaw), s = Math.sin(v.yaw), i, x, z, y = v.pos.y + 0.7;
    for (i = 0; i < 5; i++) { var lz = [2.2, 0.9, -0.8, -3.6, -6.4][i]; for (var m = -1; m <= 1; m += 2) { var lx = m * (i < 3 && i ? 0.9 : 0.15); x = v.pos.x + lx * c + lz * s; z = v.pos.z - lx * s + lz * c; if (wall(x, z, y)) push(v, x, z, y, false); } }
    if (v.spool > 0.3 && !(v.air && struck(v))) for (i = 0; i < 12; i++) { x = v.pos.x - s * 0.45 + RING[i][0] * 4.9; z = v.pos.z - c * 0.45 + RING[i][1] * 4.9; if (wall(x, z, v.pos.y + 2.9)) { push(v, x, z, v.pos.y + 2.9, true); break; } }
  };

  // ------------------------------------------------------------------ light, sound, the blur of the rotor
  H.shine = function (v, P) {
    var N = RP.Night, a = v.ryaw == null ? v.yaw : v.ryaw, s = Math.sin(a), c = Math.cos(a), t = RP.G.time + v.uid * 0.3, on = v.spool > 0.05 && !v.dead; if (!on) return;
    var at = function (x, y, z, k, r, g, b) { N.glow(P.x + x * c + z * s, P.y + y, P.z - x * s + z * c, k, r, g, b); }; if (t % 1.1 < 0.1) { at(0, 2.7, -1.3, 1.1, 1, 0.08, 0.05); at(0, 0.5, -0.6, 0.8, 1, 0.08, 0.05); } if (!(RP.night > 0.2)) return;
    at(0.98, 1.74, -4.6, 0.3, 0.9, 0.05, 0.04); at(-0.98, 1.74, -4.6, 0.3, 0.05, 0.8, 0.25); at(0, 2.7, -7, 0.12, 0.7, 0.7, 0.7); if (v.ctl) { at(0, 0.6, 2.05, 0.6, 0.9, 0.9, 0.85); if (v.high < 45) N.spot(P.x + s * (4 + v.high * 0.5), Math.max(0.3, P.y - v.high + 2.5), P.z + c * (4 + v.high * 0.5), 9 + v.high * 0.3, 1.6, 1.55, 1.4); }
  };
  var disc = null, discs = [], snd = null, sndOf = null;
  function blur() {   // what the eye makes of blades that fast: a faint grey plate, darker in two bands that crawl round
    var u = { k: { value: 0 }, a: { value: 0 }, day: { value: 1 } }, m = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: u, vertexShader: 'varying vec2 q; void main() { q = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform float k, a, day; varying vec2 q; void main() { float r = length(q), t = atan(q.y, q.x) * 2.0 + a; float b = 0.5 + 0.5 * cos(t); b = pow(b, 5.0); float e = smoothstep(1.0, 0.985, r) * smoothstep(0.08, 0.16, r); vec3 c = mix(vec3(0.045), vec3(0.42, 0.31, 0.05), smoothstep(0.93, 0.945, r)); gl_FragColor = vec4(c * day, e * k * (0.10 + 0.30 * b)); }' });
    m.customProgramCacheKey = function () { return 'heliblur'; }; disc = disc || new T.CircleGeometry(1, 48); var o = new T.Mesh(disc, m); o.u = u; o.frustumCulled = false; o.renderOrder = 6; o.visible = false; RP.R.scene.add(o); return o;
  }
  var _q = new T.Quaternion(), _e = new T.Euler(), _p = new T.Vector3(), FLAT = new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), -Math.PI / 2), SIDE = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), Math.PI / 2);
  // on a phone: the slide button climbs, and the sneak button, which is put away while you drive, comes back to go down
  var fly = false, was = null;
  function buttons() {
    var p = RP.G.player, on = !!(p && p.vehicle && p.vehicle.ty.air); if (on === fly) return; fly = on; var up = document.getElementById('tHand'), dn = document.getElementById('tStealth'); if (!up || !dn) return;
    if (!was) { was = [up.innerHTML, dn.innerHTML, up.getAttribute('aria-label'), dn.getAttribute('aria-label')]; var st = document.createElement('style'); st.textContent = 'body.touch.driving.flying #tStealth{display:flex;--x:126px;--y:130px} body.touch.driving.flying :is(#tFire,#tAim){display:none}'; document.head.appendChild(st); }
    var arrow = function (d) { return '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" style="pointer-events:none"><path d="' + d + '"/></svg>'; };
    document.body.classList.toggle('flying', on); up.innerHTML = on ? arrow('M5 14l7-7 7 7M12 7v12') : was[0]; dn.innerHTML = on ? arrow('M5 10l7 7 7-7M12 17V5') : was[1]; up.setAttribute('aria-label', on ? RP.t('Climb') : was[2]); dn.setAttribute('aria-label', on ? RP.t('Descend') : was[3]);
  }
  H.frame = function () {
    if (RP.touch) buttons();
    var n = 0, L = V.list, best = null, bd = 1e9, cam = RP.R.camera.position; for (var i = 0; i < L.length; i++) {
      var v = L[i]; if (!v.ty.air || !(v.spool > 0.2)) continue; var P = v.rpos || v.pos, d = P.distanceTo(cam); if (d < bd) { bd = d; best = v; } if (d > 600) continue; _q.setFromEuler(_e.set(v.rpitch || 0, v.ryaw == null ? v.yaw : v.ryaw, v.rroll || 0, 'YXZ'));
      for (var j = 0; j < 2; j++) { var o = discs[n] || (discs[n] = blur()); n++; o.visible = true; o.u.day.value = 1 - 0.9 * M.clamp(RP.night || 0, 0, 1); o.u.k.value = M.smooth((v.spool - 0.2) / 0.7); o.u.a.value = RP.G.time * (j ? 9 : 5); _p.set(j ? 0.30 : 0, j ? 1.86 : 3.02, j ? -6.42 : -0.45).applyQuaternion(_q); o.position.copy(P).add(_p); o.quaternion.copy(_q).multiply(j ? SIDE : FLAT); o.scale.setScalar(j ? 0.93 : 5.22); }
    }
    for (; n < discs.length; n++) discs[n].visible = false;
    if (snd && sndOf !== best) { snd.stop(0.4); snd = null; } sndOf = best; if (best && !snd && RP.Audio && RP.Audio.loop) snd = RP.Audio.loop('heli', { pos: best.pos, gain: 0, bus: 'cars', ref: 14, roll: 0.9, fade: 0.3 });
    if (snd) { snd.at(best.pos.x, best.pos.y + 2, best.pos.z); snd.gain(best.spool * best.spool * 0.9, 0.2); snd.rate(0.45 + 0.6 * best.spool + (best.vy || 0) * 0.006, 0.2); }
  };

  // ------------------------------------------------------------------ the pads
  H.AT = [[274, 6330, 2.4, '#e9e7e0', 0.15], [-1162, 2184, -1.5, '#d8b23a', 0.15], [1603, 5561, 0.9, '#cfd6da', 0.15], [1809, 677, 1.3, '#e9e7e0', 0.15], [-470, 4223, -1.5, '#d8b23a', 0.15]];   // the last: how high the ground is
  
  var lie = [], last = [], wait = 0, marks = null;
  function paint() {   // a white H in a ring on every pad
    if (marks || !H.AT.length) return; var cv = document.createElement('canvas'); cv.width = cv.height = 256; var x = cv.getContext('2d'); x.strokeStyle = x.fillStyle = '#d9d6cc'; x.lineWidth = 9; x.beginPath(); x.arc(128, 128, 118, 0, 7); x.stroke(); x.fillRect(82, 66, 20, 124); x.fillRect(154, 66, 20, 124); x.fillRect(82, 118, 92, 20); x.globalCompositeOperation = 'destination-out'; var r = M.rng(77); for (var i = 0; i < 900; i++) { x.globalAlpha = r() * 0.5; x.fillRect(r() * 256, r() * 256, 1 + r() * 5, 1 + r() * 3); }
    var t = new T.CanvasTexture(cv); t.anisotropy = 8; var g = new T.PlaneGeometry(11, 11); g.rotateX(-Math.PI / 2); marks = new T.InstancedMesh(g, new T.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), H.AT.length); marks.material.name = 'helipad'; marks.frustumCulled = false; marks.receiveShadow = true;
    var m = new T.Matrix4(); H.AT.forEach(function (a, i) { m.makeRotationY(a[2]); m.setPosition(a[0], a[4] + 0.025, a[1]); marks.setMatrixAt(i, m); }); RP.R.scene.add(marks);
  }
  function keep(dt) {
    if ((wait -= dt) > 0) return; wait = 0.5; var p = RP.G.focus; if (!p) return; paint(); var see = false, own = false; for (var j = 0; j < V.list.length; j++) if (V.list[j].ty.air && V.list[j].used) own = true;   // (you have one: the pads stay free to land on)
   
    for (var i = 0; i < H.AT.length; i++) {
      var m = H.AT[i], v = lie[i], d = Math.hypot(m[0] - p.x, m[1] - p.z); if (d < 400) see = true; if (v && V.list.indexOf(v) < 0) v = lie[i] = null;
      if (!v) { if (!own && d < 300 && (d > 110 || !(last[i] < 300))) { v = lie[i] = V.spawn('heli', m[0], m[1], m[2], m[3], m[4]); if (v) { v.pos.y = m[4]; v.pad = m; v.dirt = 0.1; v.lights = 0; V.syncBox(v); } } }
      else if (v.used) { if (d > 380) lie[i] = null; } else if (d > 360) { V.remove(v); lie[i] = null; } last[i] = d;
    }
    if (marks) marks.visible = see;
  }
  RP.on('enter', function (v) { if (!v || !v.pad) return; v.pad = null; v.lights = null; RP.emit('crime', { kind: 'theft', pos: v.pos, by: v.driver, victim: null, loud: 40 }); if (!RP.touch) RP.emit('callout', RP.t('Space to climb, C to come down')); });
  RP.sys.add('helis', { order: 32, step: keep, frame: function () { H.frame(); }, clear: function () { lie.length = last.length = 0; wait = 0; if (snd) { snd.stop(0.1); snd = null; } } });
})();
