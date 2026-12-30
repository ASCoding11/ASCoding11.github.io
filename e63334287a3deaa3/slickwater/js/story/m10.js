/*
 * 10. Dust to Dust (BIBLE.md): cut off a rubbish truck, hold the car level beside it, find one tin in forty, lose Bastion. Then the tape, and nothing on the screen but the road; and what
 * can't be said in a car is said to a wall, in the whispering arch under Grand Central (js/rooms/arch.js). It has four corners. Saves: drove (Marlow helps in 12) or tapelent (she brings it back in 16).
 */
(function () {
  'use strict';
  var K = RP.Story, T = RP.Talk, GREEN = '#4f7a4a', DARK = '#2f5a45', BARGE = 'chelseaPiers', BESIDE = 9, HOLD = 5, LEAP = 0.8;       // m from the truck that counts as beside it; s to hold it there
  var START = { x: 1330, z: 3900 };
  function truck(mm, at) { var t = K.car(mm, 'truck', 'rubbishTruck', at || K.curb(START), GREEN); T.as.crew = t; t.car = t; return t; }
  function roll(mm, t, slow) { K.drive(mm, t, { to: K.curb(BARGE), near: 6, speed: slow ? 7.5 : 8, wild: 0.2 }); }
  function duchess(mm, at) { return K.car(mm, 'duchess', 'coupe', at || K.curb('diner'), DARK); }
  function by(t, f) { return { x: t.pos.x + Math.sin(t.yaw) * f, z: t.pos.z + Math.cos(t.yaw) * f, yaw: t.yaw }; }
  function bastion(mm) { [0, 1].forEach(function (i) { K.drive(mm, K.car(mm, 'b' + i, 'bastionTruck', K.curb(by(mm.cars.duchess, -70 - i * 25), mm.cars.duchess.yaw), '#8d9094'), { to: function () { return mm.cars.duchess; }, near: 6, speed: 14 + i, wild: 0.5 }); }); }
  function barge(mm) { var t = mm.cars.truck, b = K.at(BARGE); return mm.go !== false && Math.hypot(t.pos.x - b.x, t.pos.z - b.z) < 60 ? 'The barge has gone. With him on it' : null; }
  // ------------------------------------------------------------------ in the truck's mouth: Mara on her knees among forty tins, and the press behind her. All of it goes with the truck as it is drawn
  // (the mouth, tools/cars/kinds/heavy.mjs: 2.3 m wide, its floor 0.8 to 1.05 above the road, from 4.05 to 5 m behind the truck's middle)
  var bin = null, KNEE = { r: 0.1, h: 0.99, f: -4.56 };
  function out(t, r, h, f) { var p = t.rpos || t.pos, y = t.ryaw == null ? t.yaw : t.ryaw, s = Math.sin(y), c = Math.cos(y); return { x: p.x + r * c + f * s, y: p.y + h, z: p.z - r * s + f * c }; }
  function fill() {   // three draws: the bags, the tins, his; and the press
    var g = new THREE.Group(), o = new THREE.Object3D(), i, m, std = function (c, r, k) { return new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: k || 0 }); }, rnd = function (i) { var v = Math.sin(i * 91.7 + 3.1) * 43758.5; return v - Math.floor(v); };
    m = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.2, 2), std('#191a1d', 0.38), 11); for (i = 0; i < 11; i++) { o.position.set(-1.0 + i * 0.2, 0.99 + rnd(i) * 0.05, -4.36 - rnd(i + 20) * 0.3); o.rotation.set(rnd(i) * 3, i, 0); o.scale.set(1.1, 0.75 + rnd(i + 9) * 0.3, 1); o.updateMatrix(); m.setMatrixAt(i, o.matrix); } g.add(m);
    var C = ['#5d6166', '#1c3f58', '#7a5514', '#2f4a29', '#8a836f', '#45200f', '#23282f', '#6b2a10'], col = new THREE.Color(); m = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.06, 0.06, 0.16, 14), std('#ffffff', 0.42, 0.45), 39);
    for (i = 0; i < 39; i++) { var side = i % 2 ? 1 : -1, x = side * (0.36 + rnd(i) * 0.68), up = i > 27; o.position.set(x, (up ? 1.27 : 1.13) + rnd(i + 50) * 0.05, -4.46 - rnd(i + 80) * 0.4); o.rotation.set(i % 3 ? Math.PI / 2 * (rnd(i + 4) > 0.5 ? 1 : 0.86) : 0.1, 0, rnd(i + 7) * 3); o.scale.setScalar(0.85 + rnd(i + 30) * 0.35); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, col.set(C[i % 8])); } g.add(m);
    var his = new THREE.Group(), a = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.17, 20), std('#7c1f17', 0.45, 0.5)), b = new THREE.Mesh(new THREE.CylinderGeometry(0.0665, 0.0665, 0.028, 20, 1, true), std('#d9c9ae', 0.6, 0.3)); his.add(a, b); his.visible = false;
    var pr = new THREE.Mesh(new THREE.BoxGeometry(2.24, 0.34, 0.07), std('#5f6468', 0.45, 0.6)); g.add(pr); g.traverse(function (e) { e.castShadow = e.receiveShadow = true; e.frustumCulled = false; }); RP.R.scene.add(g); RP.R.scene.add(his); return { g: g, his: his, press: pr, at: -9 };
  }
  function empty() { if (!bin) return; var p = RP.G.player; [bin.g, bin.his].forEach(function (g) { RP.R.scene.remove(g); g.traverse(function (e) { if (e.geometry) e.geometry.dispose(); if (e.material) e.material.dispose(); }); }); bin = null; K.shot(null); if (p) { p.ghost = false; if (p.state === 'ride') { RP.Player.setState(p, 'move'); if (p.actor) { p.actor.stopFull(0); if (p.actor.reach) p.actor.reach(null); if (p.actor.lookAt) p.actor.lookAt(null); } } } }
  function hop(mm, t) {   // she is in it, and the picture is from just behind the truck
    if (typeof THREE === 'undefined' || !RP.R || !RP.R.scene || !RP.Player.setState) return; var p = RP.G.player; if (bin) empty(); bin = fill(); p.ghost = true; p.stealth = false;
    view(mm, t);
  }
  function view(mm, t) { K.shot(function () { draw(mm, t); return mm.right ? out(t, -0.35, 1.72, -6.9) : out(t, 1.05, 2.05, -8.1); }, function () { return mm.right ? out(t, 0.12, 1.42, -4.8) : out(t, 0.05, 0.98, -4.7); }, mm.right ? 34 : 42, 0.02, !mm.right); }   // (nearer once she has him)
  function draw(mm, t) {
    if (!bin) return; var q = out(t, 0, 0, 0), p = RP.G.player, k = Math.max(0, Math.min(1, (RP.G.time - bin.at) / 1.1)), d = Math.sin(k * Math.PI), h; bin.g.position.set(q.x, q.y, q.z); bin.g.rotation.y = t.ryaw == null ? t.yaw : t.ryaw; bin.press.position.set(0, 1.86 - d * 0.5, -4.4); bin.press.rotation.x = -0.45 + d * 0.3;
    h = d > 0.25 && !mm.right ? 'cower' : 'hide'; if (h !== bin.pose && p.actor && p.state === 'ride') { bin.pose = h; p.actor.playFull(h, { fade: 0.2, loop: true, hold: true }); }
    if (h = mm.right && p.actor && p.actor.bones && p.actor.bones.hand_r) { h.getWorldPosition(bin.his.position); h = ahead(p, 0.08, 0.04); bin.his.position.x += h.x - p.pos.x; bin.his.position.y += 0.05; bin.his.position.z += h.z - p.pos.z; } bin.his.visible = !!h;
  }
  function ahead(p, f, l) { var q = p.pos, s = Math.sin(p.yaw), c = Math.cos(p.yaw); return { x: q.x + s * f + c * l, y: q.y, z: q.z + c * f - s * l }; }   // (f ahead of her, l to her left)
  // she holds him up and looks at him (before js/player.js moves her: asked for a picture later, the hand would trail behind the truck)
  RP.sys.add('storyTin', { order: 19, frame: function (dt, sdt) {
    var mm = K.now, p = RP.G.player, a = p && p.actor, q; if (!bin || !mm || !mm.right || !a || !a.reach || p.state !== 'ride') return; bin.up = Math.min(1, (bin.up || 0) + (sdt || 0) / 0.7); q = p.rpos || p.pos; var o = ahead(p, 0.66, -0.02); o = new THREE.Vector3(q.x + o.x - p.pos.x, q.y + 0.5, q.z + o.z - p.pos.z); a.reach(o, bin.up * bin.up * (3 - 2 * bin.up)); if (a.lookAt) a.lookAt(o);
  } });
  function ride(mm, t) {   // where she is, every step
    var p = RP.G.player, b = bin ? out({ pos: t.pos, yaw: t.yaw }, KNEE.r, KNEE.h, KNEE.f) : by(t, -2); p.pos.x = b.x; p.pos.z = b.z; p.pos.y = bin ? b.y : (t.pos.y || 0) + 1.4; if (!bin) return;
    p.yaw = t.yaw + 2.5; p.speed = 0; if (p.vel && p.vel.set) p.vel.set(0, 0, 0); if (p.state !== 'ride' && p.alive) { RP.Player.setState(p, 'ride'); bin.pose = 'hide'; if (p.actor) p.actor.playFull('hide', { fade: 0, loop: true, hold: true }); }
  }
  // the step before: she stands on the roof of the car, and jumps
  function roof(mm, v) { var e = K.person(mm, 'mara', by(v, 0)); if (!e) return; e.ghost = true; if (e.actor && e.actor.playFull) e.actor.playFull('hide', { fade: 0, loop: true, hold: true }); up(mm, v); }
  function up(mm, v) {
    var e = mm.men.mara, t = mm.cars.truck, k = mm.jump == null ? 0 : Math.min(1, (mm.t - mm.jump) / LEAP), a, b; if (!e || !e.pos || !v) return; a = out({ pos: v.pos, yaw: v.yaw }, 0, (v.ty && v.ty.h || 1.4) - 0.03, -0.6); if (k > 0) { b = out({ pos: t.pos, yaw: t.yaw }, KNEE.r, KNEE.h, KNEE.f); a.x += (b.x - a.x) * k; a.z += (b.z - a.z) * k; a.y += (b.y - a.y) * k + Math.sin(k * Math.PI) * 1.1; }
    e.pos.x = a.x; e.pos.y = a.y; e.pos.z = a.z; e.yaw = k > 0 ? Math.atan2(t.pos.x - v.pos.x, t.pos.z - v.pos.z) : v.yaw; if (e.vel && e.vel.set) e.vel.set(0, 0, 0); e.air = 0;
  }
  function press(mm, t) { mm.press = 0; if (bin) bin.at = RP.G.time; if (RP.Audio && RP.Audio.play) RP.Audio.play('clang', { pos: t.pos, gain: 0.5, rate: 0.6, ref: 7, rev: 0.3, prio: 6 }); }
  function mood() { return T.flag('crewfed') ? 'crewfed' : T.flag('crewrobbed') ? 'crewrobbed' : 'crewplain'; }

  K.more.arch = { star1: [1.15, 0, 11.1, Math.PI], star3: [0.1, 0, 8.3, 0] };

  K.mission({
    id: 'dust-to-dust', num: 10, title: 'Dust to Dust', kind: 'story', who: 'jonah', giver: 'nell', at: 'diner', needs: ['forty-seven'], pay: 1000,
    people: ['marlow', 'nell'],
    blurb: "Nell's nephew has tidied the diner. He has thrown out the bottles, the old papers and a coffee tin. That coffee tin.",
    setup: function (mm) { K.be('jonah'); mm.wrong = 0; mm.hurt = false; }, clear: empty,
    steps: [
      { id: 'chase', text: 'Cut off the garbage truck', sub: 'It has a route to do. You do not.', at: function () { var t = K.now.cars.truck; return t ? { x: t.pos.x, z: t.pos.z, r: 10 } : null; },
        enter: function (mm) { K.face(K.person(mm, 'nell', K.spot('street', 'diner', 2, 4.5))); K.face(K.person(mm, 'mara', K.spot('street2', 'diner', 3.4, 5))); duchess(mm); truck(mm); K.say(mm, 'open', { do: { go: function () { mm.go = true; roll(mm, mm.cars.truck); } } }); },
        check: function (mm, dt) {
          if (!mm.go) return false; var v = K.car0(), t = mm.cars.truck; if (v && !mm.off) { mm.off = true; K.gone(mm, 'mara'); T.as.mara = v; v.car = v; K.say(mm, 'drive'); }
          if (mm.said.drive) K.fill(mm, dt, mm.said.way2 ? 38 : 20, ['way1', 'way2', 'way3', 'way4', 'way5'].filter(function (n) { return !mm.said[n]; })[0] || 'way6'); return !!v && K.off(t) < 16;
        },
        fail: function (mm) { return mm.cars.truck.dead ? 'You hit the truck. With him in it' : barge(mm); } },

      { id: 'level', text: 'Hold the car beside the truck', sub: 'Close, and at its speed. Mara is on the roof.', at: null, checkpoint: true,
        enter: function (mm) {
          if (mm.retry) { var t = truck(mm); K.put(t, K.curb(START)); K.put(duchess(mm), by(t, -14)); K.sit(mm.cars.duchess); } var v = K.car0(); T.as.mara = v; if (v) v.car = v; roll(mm, truck(mm), true); mm.held = 0; mm.jump = null; T.hush(); K.say(mm, mood()); if (v) roof(mm, v);
        },
        check: function (mm, dt) {
          var v = K.car0(), t = mm.cars.truck; if (!v) return false; up(mm, v); var d = K.off(t), same = Math.abs(K.speed() - (t.vel ? Math.hypot(t.vel.x, t.vel.z) : Math.abs(t.v || 0))) < 3.2, on = d < BESIDE + (mood() === 'crewfed' ? 2.5 : 0) && same;
          mm.held = Math.max(0, mm.held + (on ? dt : -dt * 0.5)); K.meter('Level', Math.min(1, mm.held / HOLD), !on); if (!on && d < 30 && !T.busy()) K.bark('level');
          if (mm.held >= HOLD && !mm.leapt && !T.busy(2)) { mm.leapt = true; K.meter(null); K.say(mm, 'leap', { prio: 3, do: { leap: function () { mm.jump = mm.t; var e = mm.men.mara; if (e && e.actor && e.actor.playFull) e.actor.playFull('vault', { fade: 0.1, speed: 1.1 / LEAP }); } } }); } return !!mm.said.leap && !(mm.t < mm.jump + LEAP);
        },
        fail: function (mm) { return mm.cars.truck.dead ? 'You hit the truck. With him in it' : barge(mm); } },

      { id: 'tins', text: 'Find him', sub: 'Forty tins. His wore a seat belt.', at: null, checkpoint: true,
        enter: function (mm) {
          var t = truck(mm); if (mm.retry) K.put(t, K.curb(START)); roll(mm, t, true); mm.jonahs = K.car0() || duchess(mm); if (mm.retry) K.put(mm.jonahs, by(t, -14)); K.gone(mm, 'mara'); K.be('mara', by(t, -2)); K.lock(true); hop(mm, t); T.as.jonah = null; delete T.as.jonah; mm.round = 0; mm.found = false; mm.press = 0; K.drive(mm, mm.jonahs, { to: function () { return t; }, near: 11, speed: 14, wild: 0.3, trail: true }); look(mm);
        },
        check: function (mm, dt) { var t = mm.cars.truck; ride(mm, t); mm.press += dt; if (mm.press > 15) press(mm, t); K.meter('Press', mm.press / 15, mm.press > 11); if (!mm.found) return false; K.meter(null); empty(); return true; } },

      { id: 'off', text: 'Lose Bastion', at: null, checkpoint: true,
        enter: function (mm) {
          K.lock(false); var v = mm.jonahs || duchess(mm); mm.cars.duchess = mm.cars.duchess || v; if (mm.retry) { K.put(v, K.curb(START)); } K.halt(v); K.be('jonah'); K.sit(v); T.as.mara = v; v.car = v; if (mm.cars.truck) roll(mm, mm.cars.truck); K.say(mm, 'back', { then: function () { K.say(mm, 'bastion'); } }); bastion(mm); mm.clear = 0;
        },
        check: function (mm, dt) {
          var near = 999; ['b0', 'b1'].forEach(function (k) { var b = mm.cars[k]; if (b && !b.dead) near = Math.min(near, K.off(b)); }); mm.clear = near > 130 && K.heat() === 0 ? mm.clear + dt : 0;
          if (mm.clear > 2 && mm.said.bastion && !mm.away) { mm.away = true; ['b0', 'b1'].forEach(function (k) { if (mm.cars[k]) K.halt(mm.cars[k]); }); K.say(mm, 'lostthem'); } return !!mm.said.lostthem;
        },
        fail: function (mm) { return mm.cars.duchess && mm.cars.duchess.dead ? "Walter's car. With Walter in it" : null; } },

      // no goal but this, no meter, no police: the road, and him
      { id: 'tape', sights: false, text: 'Listen', sub: 'Nobody is after you. Just drive.', at: null, checkpoint: true,
        enter: function (mm) {
          if (mm.retry) { K.put(duchess(mm), K.curb(START)); K.be('jonah'); K.sit(mm.cars.duchess); } var v = K.car0(); T.as.mara = v; if (v) v.car = v; ['truck', 'b0', 'b1'].forEach(function (k) { var c = mm.cars[k]; if (c && K.off(c) > 60) { K.halt(c); RP.Vehicles.remove(c); delete mm.cars[k]; } });
          K.wantedOff(); RP.emit('tape', true); mm.drove = 0; mm.long = 0;
          K.say(mm, 'tape', { do: { clock: function () { RP.emit('clockwind', K.car0()); } }, then: function () { mm.heard = true; mm.after = mm.t; T.save('tape'); } });
        },
        check: function (mm, dt) { if (K.speed() > 3) mm.drove += dt; mm.long += dt; if (!mm.heard) return false; return mm.t > mm.after + 2.5; } },

      { id: 'under', sights: false, text: 'Take Mara to Grand Central', sub: 'She has something to say, and not in a car', at: function () { return K.curb('arch'); }, checkpoint: true,
        enter: function (mm) { if (mm.retry) { K.put(duchess(mm), K.curb(START)); K.be('jonah'); K.sit(mm.cars.duchess); } var v = K.car0(); T.as.mara = v; if (v) v.car = v; RP.emit('tape', false); K.say(mm, 'where'); },
        check: function (mm, dt) { if (!mm.said.where) return false; if (K.speed() > 3) K.fill(mm, dt, mm.said.under1 ? 17 : 8, ['under1', 'under2', 'under3', 'under4', 'under5'].filter(function (n) { return !mm.said[n]; })[0] || 'under5'); return K.near(K.curb('arch'), 22) && K.speed() < 3 && !T.busy(); },
        fail: function (mm) { return mm.cars.duchess && mm.cars.duchess.dead ? "Walter's car. With Walter in it" : null; } },

      // one corner each, and the wall between them
      { id: 'corner', sights: false, text: 'Go to your corner', sub: 'Across from hers. Nose to the wall', at: function () { var mm = K.now, q; if (!mm || !mm.said.corners || mm.walled) return null; q = K.spot('arch.jonah', 'arch', -4, 6); return { x: q.x, y: q.y, z: q.z, r: 1 }; }, checkpoint: true,
        enter: function (mm) {
          K.patrol(false); mm.inArch = true; mm.over = mm.walled = false;
          K.room('arch', function () {
            var v = K.car0(), at = function (n, f, r) { return K.spot('arch.' + n, 'arch', f, r); }; if (v) K.halt(v); K.be('jonah', at('in', 0, 4)); K.person(mm, 'mara', at('mara', 5, 4)); K.say(mm, 'corners');
            K.use(mm, 'wall', at('jonah', -4, 6), 'Talk to the wall', 0, function () { mm.walled = true; }, function () { return !!mm.said.corners; });
          });
        },
        check: function (mm) { return mm.walled; } },

      { id: 'wall', sights: false, text: '', at: null,
        enter: function (mm) {
          var p = RP.G.player, at = function (n, f, r) { return K.spot('arch.' + n, 'arch', f, r); }, c = at('jonah', -4, 6); p.pos.x = c.x; p.pos.z = c.z; p.yaw = c.yaw || 0; if (RP.Cam && RP.Cam.reset) { RP.Cam.reset(p); RP.Cam.yaw = p.yaw + 0.5; } K.lock(true); T.hush();
          K.say(mm, 'wall', { do: {
            // (one cut: Marlow and Jonah on the star in the middle, Mara still in her corner)
            turn: function () { K.fade(function () {
              if (K.now !== mm) return; var a = at('star1', 1, 7), m; p.pos.x = a.x; p.pos.z = a.z; K.person(mm, 'marlow', at('star3', 3, 8)); m = mm.men.marlow; p.yaw = Math.atan2(m.pos.x - p.pos.x, m.pos.z - p.pos.z);
              ['marlow', 'mara'].forEach(function (k) { K.face(mm.men[k], k === 'mara' ? m.pos : null); }); if (RP.Cam && RP.Cam.reset) { RP.Cam.reset(p); RP.Cam.yaw = p.yaw + 0.42; }
            }); },
            left: function () { K.fade(function () { K.gone(mm, 'marlow'); K.face(mm.men.mara); }); }
          }, then: function () { mm.over = true; } });
        },
        check: function (mm) { if (!mm.over) return false; K.lock(false); K.patrol(true); return true; } }
    ],
    medals: [
      { id: 'recycling', text: 'Recycling: nobody hurt', test: function (mm) { return !mm.hurt; } },
      { id: 'one', text: 'One go: the first tin was him', test: function (mm) { return !mm.wrong; } },
      { id: 'long', text: 'The long way: heard the tape to the end while driving', test: function (mm) { return mm.heard && mm.drove > mm.long * 0.7; } }
    ]
  });
  function look(mm) { if (K.now !== mm || mm.found) return; mm.press = 0; mm.round++; var no = mm.wrong; K.say(mm, mm.round % 2 ? 'tins1' : 'tins2', { do: { wrong: function () { mm.wrong++; }, right: function () { mm.right = true; if (bin) view(mm, mm.cars.truck); } }, then: function () { if (mm.right) mm.found = true; else { if (mm.wrong === no) press(mm, mm.cars.truck); look(mm); } } }); }
  RP.on('down', function (e, by) { var mm = K.now; if (mm && mm.id === 'dust-to-dust' && by === RP.G.player) mm.hurt = true; });
})();
