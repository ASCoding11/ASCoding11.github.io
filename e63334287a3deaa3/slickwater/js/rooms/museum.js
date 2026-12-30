/*
 * The Metropolitan Museum (tools/rooms/rooms/museum.py): the building is js/city/landmarks/uptown.js. Open from ten to nine: buy a ticket, look at things, read what it says beside them.
 * Two ways to be there at night: stay behind the lacquer screen upstairs until they have locked up, or the staff door on the 81st Street side, which goes to the guards' room and its fuse box.
 * After closing two guards walk their rounds with torches, one downstairs, one with the pictures. They see what is in front of them; what they see rings the bell.
 *   points: museum.front .mouth .counter .clerk .till .cat .south .north .foot .landing .horse .robed .sword .knights .chest .pictures .sketch .vase .big .hide .cabinet .case.crown .fuse .staffin .coats
 */
(function () {
  'use strict';
  var PI = Math.PI, T = THREE, DOOR = { x: 565.4, y: 0.15, z: -2996.4 }, SIDE = { x: 548.7, y: 0.15, z: -2951 }, OPEN = 10, SHUT = 21, UP = 5.04, S0 = 18.6, S1 = 27.56, G0 = 24.4, ZC = 10;
  var ids = [], folk = [], guards = [], paid = -1, day = null, open = null, spotted = 0, asked = 0, light = null, front = null, late = 0;
  function P() { return RP.G.player; }
  function isOpen() { var h = RP.Clock.h; return h >= OPEN && h < SHUT; }
  function busy() { var s = RP.Rob && RP.Rob.state('museum'); return !!(s && (s.fear || s.alarm)); }
  function play(n, p, g) { if (RP.Audio.play) RP.Audio.play(n, { pos: p, gain: g }); }
  function put(q, yaw, then) { RP.HUD.fade(function () { var p = P(); p.pos.set(q.x, q.y, q.z); if (p.vel) p.vel.set(0, 0, 0); p.yaw = yaw; p.ppos = null; p.fallStart = q.y; if (then) then(); if (RP.Cam.reset) RP.Cam.reset(p); RP.Cam.yaw = yaw; }); }
  function sub(who, t, sec) { RP.emit('sub', (who ? RP.t(who) + ': ' : '') + RP.t(t), sec || 4); }
  function height(x, z) { return Math.abs(x) < 4.1 && z > S0 ? z < S1 ? (z - S0) / (S1 - S0) * UP : UP : z > 30 ? UP : 0; }

  // ------------------------------------------------------------------ rounds, in the room's own metres. LOW: the hall and the two courts; HIGH: the pictures and the cabinet; ALL: up the stairs, round the pictures, down
  var LOW = [[4, 13.2], [13, 12.8], [20, 10.6], [G0 + 2, 10], [G0 + 4, 12.1], [G0 + 23, 12.1], [G0 + 23, 7.9], [G0 + 4, 7.9], [G0 + 2, 10], [20, 9.4], [13, 6.6], [0, 5.2], [-13, 6.6], [-20, 9.4], [-G0 - 2, 10], [-G0 - 3.4, 13.2], [-G0 - 22, 13.2], [-G0 - 22, 6.8], [-G0 - 3.4, 6.8], [-G0 - 2, 10], [-20, 10.6], [-13, 12.8], [-4, 13.2]],
    HIGH = [[0, 32.8], [-7.6, 33.6], [-8, 40], [0, 40], [4.4, 39.6], [7.4, 38], [9.4, 36.46], [12.7, 36.46], [13, 33.7], [18.3, 33.7], [18.3, 39.2], [13, 39.2], [12.7, 36.46], [9.4, 36.46], [7.6, 33.6]],
    ALL = [[-5, 14.8], [-2.4, 16.6], [-2.4, 27.4], [-0.8, 29.4], [-0.8, 32.8], [-7.6, 33.6], [-8, 40], [0, 40], [4.4, 39.6], [8, 36.2], [7.6, 33.6], [0.8, 32.8], [0.8, 29.4], [2.4, 27.4], [2.4, 16.6], [5, 14.8], [6.4, 10], [4.6, 5.6], [-4.6, 5.6], [-6.4, 10]],
    // who stands and looks: x, z, which way, what they do
    STAND = [[1.7, 5.2, 0, 'stand'], [-1.2, 5.0, 0, 'text'], [5.2, 10.6, -PI / 2, 'film'], [-5.4, 9, PI / 2, 'stand'], [G0 + 8.6, 9.2, PI / 2, 'film'], [G0 + 8.8, 11.2, PI / 2, 'stand'], [G0 + 21.6, 10.6, PI / 2, 'stand'], [G0 + 3.4, 11.9, 0, 'stand'], [-G0 - 7.4, 9.2, -PI / 2, 'film'], [-G0 - 13.6, 13.8, 0, 'stand'],
      [-G0 - 18.8, 6.4, PI, 'phone'], [-0.9, 38.9, 0, 'stand'], [0.4, 38.7, 0, 'chat'], [-8.8, 36.4, -PI / 2, 'stand'], [4.4, 32.4, PI, 'stand'], [14.2, 35.6, PI / 2 - 0.4, 'film'], [14.0, 37.4, PI / 2 + 0.4, 'stand'], [-17, 5.4, PI, 'text']];
  [HIGH, ALL, STAND].forEach(function (L) { L.forEach(function (q) { if (q[1] > 30) q[1] += 0.4; }); });   // (the upper floor lies a little further back)
  function person(r, x, z, yaw, o) { var w = r.at(x, 0, z), q = Object.assign({ x: w.x, y: r.fl + height(x, z), z: w.z, yaw: r.yaw + yaw, act: 'stand', speed: 0, kind: 'guest', brolly: false }, o), h = RP.Crowd.add(q); if (h) { h.p = [x, z]; h.held = 0; h.wait = 0; h.home = h.yaw; } return h; }
  function on(h, L, i, pace) { h.L = L; h.i = i; h.pace = pace; h.act = 'walk'; return h; }
  function dressed(n) { var p = P().pos, h = RP.Crowd.add({ x: p.x, y: p.y, z: p.z, body: n, far: true }), ok = !!h && h.body === n; if (h) RP.Crowd.remove(h); return ok; }   // the crowd gives somebody else when it hasn't drawn that body yet
  function people(r) {
    if (!RP.Crowd || RP.Crowd.ready && !RP.Crowd.ready()) return false; var i, h; var set = late >= 20 || ['door1', 'door2'].every(dressed);   // (the guards' uniforms may still be on the way; after twenty seconds anybody will do)
    if (isOpen()) {
      if (!folk.length) { STAND.forEach(function (s) { h = person(r, s[0], s[1], s[2], { act: s[3] }); if (h) folk.push(h); });
      for (i = 0; i < 9; i++) { var L = i % 3 === 2 ? ALL : i % 3 ? HIGH.slice().reverse() : LOW, k = Math.floor((i / 9 * 1.0 + 0.05) * L.length * 2.1) % L.length; h = person(r, L[k][0], L[k][1], 0, {}); if (h) folk.push(on(h, L, (k + 1) % L.length, 0.85 + (i * 7 % 5) * 0.08)); } }
      if (!set) return false;
      [[-3.4, 15.9, PI], [G0 + 1.4, 13.6, -PI / 2], [-G0 - 1.4, 13.8, PI / 2], [9.9, 33.2, -PI / 2]].forEach(function (s, j) { h = person(r, s[0], s[1], s[2], { body: j % 2 ? 'door2' : 'door1', pack: null, carry: null }); if (h) guards.push(h); });
    } else if (!set) return false; else [[LOW, 3], [HIGH, 1]].forEach(function (q, j) { h = person(r, q[0][q[1]][0], q[0][q[1]][1], 0, { body: j ? 'door2' : 'door1', pack: null, carry: null }); if (h) guards.push(on(h, q[0], q[1] + 1, 1.05)); });
    return true;
  }
  function home() { folk.concat(guards).forEach(function (h) { RP.Crowd.remove(h); }); folk = []; guards = []; spotted = 0; if (light) light.visible = false; }
  function turn(h, to, k) { var d = Math.atan2(Math.sin(to - h.yaw), Math.cos(to - h.yaw)); h.yaw += Math.max(-k, Math.min(k, d)); }
  function walk(r, dt) {
    var p = P().pos, me = r.loc(p.x, p.z), A = folk.concat(guards), i, j, h, o, g, dx, dz, d, w, stop, ex, ez, f;
    for (i = 0; i < A.length; i++) {
      h = A[i]; if (h.hid) continue; if (h.stare > 0) { h.stare -= dt; h.speed = 0; turn(h, Math.atan2(p.x - h.pos.x, p.z - h.pos.z), dt * 5); continue; } if (!h.L) { turn(h, h.home, dt * 2); continue; }
      if (h.wait > 0) { h.wait -= dt; h.speed = 0; if (h.torch != null) turn(h, h.torch + Math.sin(h.wait * 1.7) * 0.9, dt * 1.6); else h.act = 'stand'; continue; }
      g = h.L[h.i]; dx = g[0] - h.p[0]; dz = g[1] - h.p[1]; d = Math.hypot(dx, dz); if (d < 0.2) { h.i = (h.i + 1) % h.L.length; if (h.i % 3 === 0) { h.wait = guards.indexOf(h) >= 0 ? 2.8 : 4 + (h.i * 5 + i * 3) % 7; h.torch = guards.indexOf(h) >= 0 ? h.yaw : null; } continue; } dx /= d; dz /= d;
      stop = false; for (j = -1; j < A.length && !stop; j++) { if (j === i) continue; if (j >= 0) { o = A[j]; if (Math.abs(o.pos.y - h.pos.y) > 1.5) continue; ex = o.p[0] - h.p[0]; ez = o.p[1] - h.p[1]; } else { if (Math.abs(p.y - h.pos.y) > 1.5) continue; ex = me.x - h.p[0]; ez = me.z - h.p[1]; } f = ex * dx + ez * dz; stop = f > 0 && f < 0.8 && Math.abs(ex * dz - ez * dx) < 0.45; }
      if (stop && h.held < 1.6) { h.held += dt; h.speed = 0; continue; } if (!stop) h.held = Math.max(0, h.held - dt * 0.5); var sx = stop ? -dz * 0.8 : 0, sz = stop ? dx * 0.8 : 0;
      h.act = 'walk'; h.speed = h.pace; h.p[0] += (dx + sx) * h.pace * dt; h.p[1] += (dz + sz) * h.pace * dt; w = r.at(h.p[0], 0, h.p[1]); h.pos.set(w.x, r.fl + height(h.p[0], h.p[1]), w.z); turn(h, r.yaw + Math.atan2(dx + sx, dz + sz), dt * 5);
    }
  }
  // ------------------------------------------------------------------ what a guard sees: ten metres before them by night, less if you keep low; nothing through a wall or a plinth
  var SEE = { skip: function (b) { return b.see || b.off; }, res: {} };
  function sees(h) {
    var p = P(), dx = p.pos.x - h.pos.x, dz = p.pos.z - h.pos.z, d = Math.hypot(dx, dz), y = p.pos.y + (p.stealth ? 0.8 : 1.5), ey = h.pos.y + 1.6, far = isOpen() ? 12 : p.stealth ? 6.5 : 10.5; if (Math.abs(p.pos.y - h.pos.y) > 2 || d > far) return false;
    if (d > 1.3 && (dx * Math.sin(h.yaw) + dz * Math.cos(h.yaw)) < d * (isOpen() ? 0.2 : 0.72)) return false; if (d < 0.4) return true;
    var L = Math.hypot(dx, y - ey, dz); return !RP.W.ray(h.pos.x, ey, h.pos.z, dx / L, (y - ey) / L, dz / L, L - 0.25, SEE);
  }
  function watched() { return guards.some(sees); }
  function watch(r, dt) {   // several times a second
    if (busy() || P().alive === false) return; var me = r.loc(P().pos.x, P().pos.z), g = guards.filter(sees)[0], inHall = Math.abs(me.x) < 23.6 && me.z < 18.4; asked = Math.max(0, asked - dt);
    if (isOpen()) { if (g && !inHall && paid !== RP.Clock.day && !asked) { asked = 25; g.stare = 3; sub('Guard', 'Ticket, please. They are at the round desk, under the cat.'); } return; }
    if (!g) { spotted = Math.max(0, spotted - dt * 0.6); return; } spotted += dt * (Math.hypot(g.pos.x - P().pos.x, g.pos.z - P().pos.z) < 4 ? 2 : 1); g.stare = 1;
    if (spotted > 0.9) { spotted = -20; g.stare = 6; sub('Guard', 'Hey! We are closed!'); if (r.rob && r.rob.bell == null) r.rob.bell = 2.5; RP.emit('crime', { kind: 'trespass', pos: P().pos, by: P(), loud: 0 }); }
  }
  // ------------------------------------------------------------------ the torches: a cone of lit dust and a pool on the floor
  function lamps() {
    var n = 28, a = [], t = [], ix = [], i, k, R = 1.25, mk = function (vs, fs) { return new T.ShaderMaterial({ name: 'gbTorch', transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, vertexShader: vs, fragmentShader: fs + '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }); };
    for (k = 0; k < 2; k++) for (i = 0; i <= n; i++) { var q = i / n * 2 * PI; a.push(Math.cos(q) * (k ? R : 0.03), Math.sin(q) * (k ? R : 0.03), k); t.push(Math.cos(q), Math.sin(q), -R / LONG); if (!k && i < n) ix.push(i, i + 1, i + n + 1, i + 1, i + n + 2, i + n + 1); }
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(a, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(t, 3)); g.setIndex(ix); var pg = new T.PlaneGeometry(2, 2);
    // the cone is brightest where you look through most of it: its middle; it thins out with the way it has come
    var m = mk('uniform float cut; varying vec3 vN, vV; varying float h; void main(){ h = position.z * cut; vec3 p = vec3(mix(normalize(position.xy) * 0.03, normalize(position.xy) * ' + R.toFixed(3) + ', h), h * ' + LONG.toFixed(1) + '); vec4 e = modelViewMatrix * vec4(p, 1.0); vV = e.xyz; vN = normalMatrix * normal; gl_Position = projectionMatrix * e; }',
      'varying vec3 vN, vV; varying float h; void main(){ float r = abs(dot(normalize(vN), normalize(vV))); gl_FragColor = vec4(vec3(1.0, 0.88, 0.66), 0.17 * r * r * pow(1.0 - h, 1.6));'), pm = mk('varying vec2 v; void main(){ v = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      'uniform float k; varying vec2 v; void main(){ float r = length(v); gl_FragColor = vec4(vec3(1.0, 0.9, 0.7), k * (0.55 * smoothstep(1.0, 0.45, r) + 0.45 * smoothstep(0.5, 0.0, r)));'); pm.polygonOffset = true; pm.polygonOffsetFactor = pm.polygonOffsetUnits = -4;
    light = new T.Group(); light.beams = []; light.trash = [g, pg];
    for (i = 0; i < 2; i++) { var c = m.clone(), d = pm.clone(); c.uniforms = { cut: { value: 1 } }; d.uniforms = { k: { value: 0.4 } }; var o = new T.Mesh(g, c); o.pool = new T.Mesh(pg, d); o.frustumCulled = o.pool.frustumCulled = false; o.renderOrder = 7; o.pool.renderOrder = 6; light.add(o, o.pool); light.trash.push(c, d); light.beams.push(o); } m.dispose(); pm.dispose(); RP.R.scene.add(light);
  }
  var LONG = 7, RAY = { skip: function (b) { return b.see || b.off; }, res: {} };
  function shine() {   // a hand that is never quite still; the light falls on the floor some way ahead, or on whatever stands before it
    var night = !isOpen(), i, h, o, p, s, x, y, z, hit, d, t = performance.now() / 1000; if (!light) { if (!night) return; lamps(); } light.visible = night;
    for (i = 0; i < 2; i++) {
      o = light.beams[i]; h = guards[i]; p = o.pool; o.visible = p.visible = night && !!h && !h.hid; if (!o.visible) continue; var yaw = h.yaw + Math.sin(t * 0.9 + i * 2) * 0.09, dip = 0.2 + Math.sin(t * 1.3 + i) * 0.025; s = [Math.sin(yaw), Math.cos(yaw)]; x = h.pos.x + s[0] * 0.34 - s[1] * 0.22; y = h.pos.y + 1.12; z = h.pos.z + s[1] * 0.34 + s[0] * 0.22;
      o.position.set(x, y, z); o.rotation.set(dip, yaw, 0, 'YXZ'); var cd = Math.cos(dip), sd = -Math.sin(dip), floor = 1.1 / Math.sin(dip); if (o.near == null || (i + Math.floor(t * 20)) % 2) { hit = RP.W.ray(x, y, z, s[0] * cd, sd, s[1] * cd, 9, RAY); o.near = hit ? hit.t != null ? hit.t : hit.d != null ? hit.d : 9 : 9; } d = Math.min(o.near, floor); o.material.uniforms.cut.value = Math.min(1, d / LONG); var w = 0.03 + 1.22 * d / LONG;
      if (d < 0.3) { p.visible = false; continue; } p.position.set(x + s[0] * cd * (d - 0.04), y + sd * (d - 0.04), z + s[1] * cd * (d - 0.04)); if (floor <= o.near + 0.05) { p.position.y = h.pos.y + 0.02; p.rotation.set(-PI / 2, 0, -yaw, 'XYZ'); p.scale.set(w, w / Math.sin(dip) * 0.6, 1); } else { p.rotation.set(0, yaw + PI, 0, 'YXZ'); p.scale.set(w, w, 1); } p.material.uniforms.k.value = 0.62 / (1 + d * 0.35);
      if (RP.Night && RP.Night.beam) RP.Night.beam(x, y, z, s[0], s[1], 9, 0.3, 1, 0.9, 0.7);
    }
  }
  // ------------------------------------------------------------------ the staff door on the 81st Street side: the wing's own wall has none
  function sideDoor() {
    var c = document.createElement('canvas'), g = c.getContext('2d'), i; c.width = 256; c.height = 512; g.fillStyle = '#8b8371'; g.fillRect(0, 0, 256, 512); g.fillStyle = '#2f3a35'; g.fillRect(26, 60, 204, 452); g.strokeStyle = '#1d2521'; g.lineWidth = 5; g.strokeRect(46, 90, 164, 170); g.strokeRect(46, 290, 164, 190); for (i = 0; i < 90; i++) { g.fillStyle = 'rgba(' + (i % 2 ? '0,0,0' : '255,255,255') + ',.035)'; g.fillRect(26 + i * 47 % 180, 60 + i * 83 % 440, 26, 3); }
    g.fillStyle = '#b79a5a'; g.fillRect(196, 286, 12, 46); g.fillStyle = '#efe8d4'; g.fillRect(70, 112, 116, 44); g.fillStyle = '#2a2118'; g.font = '700 25px "Playfair Display", Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('STAFF', 128, 135); g.fillStyle = '#746c5b'; g.fillRect(0, 0, 256, 14);
    var t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; var b = new T.BoxGeometry(1.42, 2.75, 0.16), uv = b.attributes.uv, n = b.attributes.normal; for (i = 0; i < uv.count; i++) if (n.getZ(i) < 0.5) uv.setXY(i, 0.03, 0.99); front = new T.Mesh(b, new T.MeshStandardMaterial({ map: t, roughness: 0.6 })); front.position.set(547.27, 1.5, SIDE.z); front.rotation.y = PI / 2; front.castShadow = front.receiveShadow = true; RP.R.scene.add(front);
  }
  var SIGNS = {
    cat: ['Look up at the cat', 'The Great Cat. Limestone. Nobody knows who carved it, or how it got past the coat check.'], horse: ['Read the label', 'Horse, Refusing. The rider was added in 1880 and removed the same afternoon.'], robed: ['Read the label', 'Woman with a Jar. She has been waiting for somebody to take it since about 140.'],
    knights: ['Read the label', 'Four knights and their captain. Between them they fought in no battles at all, which is why they are in such good order.'], chest: ['Read the label', 'Strongbox, seventeen locks. The key is on display in Philadelphia.'], big: ['Read the label', 'Harbour, Morning. The painter lived across the river and never once took the ferry.']
  };
  RP.Rooms.add({
    id: 'museum', at: { x: 549.5, z: -2996.4, yaw: -PI / 2 }, lift: 120, noWall: true, sun: false, a: 1, b: 1, flights: [{ line: [[0, 18.3], [0, 27.9]], y: [0, UP] }],
    rob: {
      clerk: { kind: 'guest', name: 'Ticket desk' }, hours: isOpen, till: { cash: [340, 620] }, fuse: 'fuse', bell: 5, hey: 'The other side of the desk, please!', plea: 'Not the crown! It has its own postcard!', goods: 'art', sees: watched,
      cases: { crown: [2600, 2.4] },
      things: { sword: { part: 'loot.sword', cash: [620, 780], sec: 2, label: 'Take the sword' }, sketch: { part: 'loot.sketch', cash: [900, 1200], sec: 3, label: 'Lift the small picture off its hook' }, vase: { part: 'loot.vase', cash: [380, 520], sec: 1.4, label: 'Take the brass vase' } }
    },
    use: function (r) {
      var p = r.points; ids = []; day = null; open = isOpen(); if (RP.Chars && RP.Chars.fetch) ['door1', 'door2'].forEach(function (n) { Promise.resolve(RP.Chars.fetch(n)).catch(function () {}); });
      function use(id, u) { u.id = 'museum.' + id; ids.push(u.id); RP.Use.add(u); }
      function foot() { return !P().vehicle; }
      use('in', { at: DOOR, r: 2.4, get label() { return RP.t(isOpen() ? 'Go into the museum' : 'Closed until ten'); }, when: foot, fn: function () { if (!isOpen()) { sub('', 'Locked. There is a staff door on the 81st Street side.'); return; } play('door.wood.shut', P().pos, 0.4); put(p.front, r.yaw); } });
      use('out', { at: p.front, r: 1.8, rank: 2, get label() { return RP.t('Out to Fifth Avenue'); }, fn: function () { play('door.wood.shut', P().pos, 0.4); put(DOOR, PI / 2); } });
      use('side', { at: SIDE, r: 1.6, hold: 3, get label() { return RP.t('Pick the lock of the staff door'); }, when: foot, fn: function () { play('mech.open', P().pos, 0.5); RP.emit('crime', { kind: 'burglary', pos: P().pos, by: P(), loud: 4 }); put(p.staffin, r.yaw + PI); } });
      use('sideout', { at: p.staffin, r: 1.3, rank: 1, get label() { return RP.t('Out by the staff door'); }, fn: function () { play('door.wood.shut', P().pos, 0.4); put(SIDE, PI / 2); } });
      use('ticket', { at: p.counter, r: 1.7, rank: 1, get label() { return RP.t('Buy a ticket') + ' · $12'; }, when: function () { return isOpen() && !!(r.rob && r.rob.clerk) && !busy() && paid !== RP.Clock.day; }, fn: function () { if (RP.Cash.pay(12, 'ticket')) { paid = RP.Clock.day; sub('Ticket desk', 'Good all day. The pictures are up the stairs, the armour is on your right, and please do not feed the cat.', 5); } } });
      use('hide', { at: p.hide, r: 1.1, hold: 1, get label() { return RP.t('Wait behind the screen until they close'); }, when: function () { return isOpen() && !busy(); }, fn: function () { if (watched()) { sub('Guard', 'Out from behind there, please. It is four hundred years old.'); return; } put(p.hide, r.yaw + PI, function () { RP.Clock.set(22.2); home(); }); sub('', 'Footsteps, keys, a long silence. Now there is only you, and two torches.', 5); } });
      Object.keys(SIGNS).forEach(function (k) { use('look.' + k, { at: p[k], r: 1.5, rank: -1, get label() { return RP.t(SIGNS[k][0]); }, when: function () { return !busy(); }, fn: function () { sub('', SIGNS[k][1], 6); } }); });
    },
    leave: function () { ids.forEach(RP.Use.del); home(); if (light) { light.removeFromParent(); light.trash.forEach(function (g) { g.dispose(); }); light = null; } },
    step: function (r, dt) {
      var here = RP.Rooms.here === r, o = isOpen(), c; if (!here) { if (folk.length || guards.length) home(); return; }
      if (o !== open) { open = o; home(); }
      if (!guards.length) { if (people(r)) late = 0; else { late += dt; if (!folk.length) return; } } if (busy()) { folk.forEach(function (h) { h.hid = 1; h.act = 'cower'; h.speed = 0; }); return; } folk.forEach(function (h) { if (h.hid) { h.hid = 0; h.act = h.L ? 'walk' : 'stand'; } }); watch(r, dt);
    },
    frame: function (r, dt) { if (RP.Rooms.here === r) { walk(r, Math.min(dt, 0.1)); shine(); } var d = !(RP.night > 0.5), o = isOpen(), k = d ? 0.7 : o ? 0.8 : 0.07; if (r.ta !== k) r.ta = k; if (d === day) return; day = d; r.parts.day.show(d); }
  });
  RP.Museum = { walk: function (dt) { walk(RP.Rooms.all.museum, dt); }, watch: function (dt) { watch(RP.Rooms.all.museum, dt); }, routes: { LOW: LOW, HIGH: HIGH, ALL: ALL, STAND: STAND }, sees: sees, get folk() { return folk; }, get guards() { return guards; }, get paid() { return paid === RP.Clock.day; }, set paid(v) { paid = v ? RP.Clock.day : -1; } };   // (for tests/rooms-museum.js)
  RP.sys.add('museum', { clear: function () { folk = []; guards = []; }, frame: function () { var c = RP.R.camera.position, near = Math.abs(c.x - 560) < 180 && Math.abs(c.z - SIDE.z) < 180 && c.y < 90 && c.x > 547; if (near && !front) sideDoor(); if (front) front.visible = near; }, init: function () {
    if (RP.Atlas && RP.Atlas.add) RP.Atlas.add({ key: 'metHall', sort: 'c', x: DOOR.x, z: DOOR.z, tier: 2, en: ['Inside the Metropolitan', 'Three domes, a stone cat, a crown in a glass box. Buy a ticket, or stay behind when they lock up.'], es: ['Dentro del Metropolitan', 'Tres cúpulas, un gato de piedra y una corona en una vitrina. Compra una entrada, o quédate cuando cierren.'] });
  } });
})();
