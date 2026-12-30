/* 1. Borrowed Time (BIBLE.md, part 4 and mission 1): out of the tow pound in Walter's car, away from two kinds of trouble, then the way Walter wrote down for his own funeral: City Hall, the Woolworth Building, the Seaport, South Street and home under the shut bridge. Those he knew join in behind, one at a time: a cab, an ice-cream truck, the guard who was after you, a fish van. */
(function () {
  'use strict';
  var K = RP.Story, T = RP.Talk, DUST = '#77756f', GREEN = '#1f3d2e';
  var CAR = { x: 2693.7, z: 4605.7, yaw: -2.509 }, GATE = { x: 2664.2, z: 4565.4, yaw: -2.509, r: 8 }, PETE = { x: 2688.5, z: 4604, yaw: 1.23 }, WASH = 'carWash';
  function lady(mm) { var v = K.car(mm, 'duchess', 'duchess', CAR, mm.washed ? GREEN : DUST); v.tough = 0.9; return v; }   // (the first drive of the game: nobody should lose it to a taxi)
  function bare(on) { var b = typeof document !== 'undefined' && document.body; if (b && b.classList) b.classList.toggle('shot', on); }   // (black, and two voices: no map or speedometer over it)
  function wreck(mm) { var d = mm.cars.duchess; return d && d.dead ? "You wrecked your father's hearse" : mm.left > 40 ? 'You left the Duchess behind' : null; }
  // away from her for long: she's not a bicycle
  function mind(mm, dt) { var d = mm.cars.duchess; if (!d || K.in(d) || K.off(d) < 45) { mm.left = 0; return; } mm.left = (mm.left || 0) + dt; if (mm.left > 6) K.bark('away'); }
  // a retry puts you back in her, whole, where the step begins
  function back(mm, at) { mm.left = 0; if (!mm.retry) return; var d = lady(mm); K.put(d, K.curb(at, at.yaw)); K.paint(d, mm.washed ? GREEN : DUST); K.sit(d); }

  // the way he wrote down, a goal at a time (Broadway only goes downtown, and South Street brings you back)
  var HALL = { x: 813, z: 5215, r: 16 }, SOUTH = { x: 1470, z: 5768, r: 16 }, SLIP = { x: 1970, z: 5043, r: 16 };
  var NEAR = { x: 992, z: 4711, yaw: -0.079 };   // (650 m short of City Hall: the drive down there from the car wash is left out)
  var DOLORES = { x: 799, y: 0, z: 5420 }, CARMINE = { x: 1523, y: 0, z: 5654 }, hoots = 0; RP.on('horn', function () { hoots++; });

  // ------------------------------------------------------------------ who drives along: each behind the one before, by the way the Duchess went
  var LINE = { cab: ['taxi', '#e8b420', 10], ice: ['icecream', null, 18], pete: ['bastionTruck', '#8d9094', 27], fish: ['van', '#dfe8ea', 27] };
  function behind(f) { var v = K.car0() || RP.G.player, y = v.yaw || 0; return K.curb({ x: v.pos.x - Math.sin(y) * f, y: v.pos.y, z: v.pos.z - Math.cos(y) * f }, y); }
  // at: he stands there at the curb, and pulls out when you come by
  function join(mm, id, at) {
    var o = LINE[id], v; if (mm.cars[id]) return; at = at && K.curb(at); if (at && RP.Parked && RP.Parked.clearAt) RP.Parked.clearAt(at.x, at.z, 8); v = K.car(mm, id, o[0], at || behind(48 + o[2]), o[1]); if (!v) return; v.tough = 0.95; (mm.line = mm.line || []).push(id);
    K.mark(mm, id, function () { return v.pos; }, T.NAMES[id === 'cab' ? 'sal' : id === 'fish' ? 'carmine' : id] || 'Dolores', 'dot'); if (at) { K.halt(v); v.waits = 1e9; } else pull(v, id);
  }
  function pull(v, id) {
    var o = LINE[id]; v.waits = 0; K.drive(K.now, v, v.along = { to: function () { return K.car0() || RP.G.player; }, near: o[2], speed: 18, wild: 0.2, trail: true }); if (RP.Audio && RP.Audio.horn) RP.Audio.horn(v.pos, 0.35, true);
  }
  function along(mm, dt) {
    (mm.line || []).forEach(function (id) {
      var v = mm.cars[id], near = LINE[id][2], d; if (!v || v.dead || id === 'pete' && mm.bye) return; d = K.off(v); if (v.waits) { v.waits = Math.min(v.waits, d); if (d < 13 || d > v.waits + 9 && v.waits < 60 || v.waits < 200 && d > 260) { pull(v, id); K.once(mm, id); } return; } v.along.speed = Math.max(8, Math.min(24, 11 + (d - near) * 0.3));
      v.far = d > 130 ? (v.far || 0) + dt : 0; if (v.far > 4 && K.speed() > 3) { v.far = 0; mm.strays = (mm.strays || 0) + 1; K.put(v, behind(55 + near)); }       // (they know the way: whoever is left behind turns up again)
    });
    var ice = mm.cars.ice; if (ice && !ice.dead && !T.busy() && (mm.tuneT = (mm.tuneT || 0) - dt) <= 0) { mm.tuneT = 26; tune(ice.pos, false); }
  }
  // "Pop Goes the Weasel" (English, 1850s), as an ice-cream truck plays it, and never as far as the pop: Walter repaired it. The end comes at the garage
  var SONG = [[0, 0], [0, 2], [2, 3], [2, 5], [4, 6], [7, 7], [4, 8], [0, 9], [0, 12], [0, 14], [2, 15], [2, 17], [4, 18], [0, 21], [0, 24], [0, 26], [2, 27], [2, 29], [4, 30], [7, 31], [4, 32], [0, 33]], POP = [[9, 0], [2, 5], [5, 7], [4, 9], [0, 12]];
  function tune(pos, pop) {
    var A = RP.Audio; if (!A || !A.ok || !A.ctx || !A.out) return; var c = A.ctx, out = A.out(pos, 0.5, 0.3, { bus: 'cars', ref: 9 }), t0 = c.currentTime + 0.05;
    (pop ? POP : SONG).forEach(function (n) { var t = t0 + n[1] * 0.145; [1, 2.76].forEach(function (m, k) { var o = c.createOscillator(), g = c.createGain(); o.type = k ? 'sine' : 'triangle'; o.frequency.value = 784 * Math.pow(2, n[0] / 12) * m; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(k ? 0.05 : 0.2, t + 0.006); g.gain.exponentialRampToValueAtTime(0.001, t + (k ? 0.25 : 0.9)); o.connect(g); g.connect(out); o.start(t); o.stop(t + 1); }); });
  }

  var GUESTS = ['nym13', 'nyf12', 'nym24', 'nyf05', 'nym16', 'nyf10'];   // (fetched on the way there: the opening shouldn't wait for them)
  function leg(o) {
    return { id: o.id, sights: o.sights, text: o.text, sub: o.sub, at: function () { return K.at(o.at); }, checkpoint: true,
      enter: function (mm) { if (RP.Chars && RP.Chars.need) RP.Chars.need.apply(RP.Chars, GUESTS).catch(function () {}); if (mm.retry) mm.washed = true; mm.hop = mm.retry ? 2 : 0; back(mm, o.from); mm.chat = mm.t + 3; mm.still = 0; hoots = 0; K.patrol(false); if (mm.retry) o.line.forEach(function (id) { join(mm, id); }); },     // (they have lost her: from here on it's a drive with your father's list, and a dent in a taxi doesn't end it)
      check: function (mm, dt) { mind(mm, dt); along(mm, dt); if (o.hop && !K.hop(mm, mm.cars.duchess, o.from, o.at, function () { mm.chat = mm.t + 2; })) return false; if (K.in(mm.cars.duchess) && K.heat() === 0 && mm.t > mm.chat) o.talk(mm, dt); return o.done ? o.done(mm, dt) : K.in(mm.cars.duchess) && K.near(o.at, 24); }, fail: wreck };
  }
  // after so many quiet seconds somebody else turns up behind you, and it's talked about
  function comes(mm, dt, wait, id, scene) { if (mm.cars[id]) return true; mm.still = T.busy() ? 0 : (mm.still || 0) + dt; if (mm.still > wait && K.speed() > 4) { mm.still = 0; join(mm, id); K.once(mm, scene || id); } return false; }

  // all of them at once, outside the garage
  function honk(mm) { ['cab', 'fish', 'cab'].forEach(function (id, i) { RP.after(0.15 + i * 0.4, function () { var v = mm.cars[id]; if (v && RP.Audio) RP.Audio.horn(v.pos, 0.6, i === 1); }); }); if (mm.cars.ice) tune(mm.cars.ice.pos, false); mm.tuneT = 1e9; }
  // the end: everybody outside the garage, on the sidewalk by the Duchess, the others in a row behind her, and Jonah out of the car. f: metres along the curb, r: to the right of it
  function stage(mm) {
    var g = K.curb('garage'), s = Math.sin(g.yaw), c = Math.cos(g.yaw), d = mm.cars.duchess, i, at = function (f, r, h) { return { x: g.x + s * f - c * r, y: g.y + (h || 0), z: g.z + c * f + s * r, yaw: g.yaw + Math.PI }; };
    if (RP.Parked && RP.Parked.clearAt) { RP.Parked.clearAt(g.x, g.z, 9); for (i = 1; i < 5; i++) { var q = at(-i * 8, 0); RP.Parked.clearAt(q.x, q.z, 7); } }
    ['cab', 'ice', 'fish'].forEach(function (id, n) { join(mm, id); var v = mm.cars[id], w; if (!v || v.dead) return; w = at(-9 - n * 8.5, 0); w.yaw = g.yaw; v.waits = 0; K.put(v, w); K.halt(v); K.unmark(mm, id); });
    K.put(d, g); K.halt(d); K.person(mm, 'mara', at(5.4, 2.7)); K.person(mm, 'nell', at(6.6, 3.7)); K.person(mm, 'odell', at(6.9, 2.2));
    for (i = 0; i < 8; i++) K.person(mm, 'mourner' + i, at(8.6 + (i >> 2) * 1.4 + (i % 3) * 0.3, 2 + (i % 4) * 0.8), GUESTS[i] || 'guest');
    var me = at(3, 2.6); me.yaw = g.yaw; K.be('jonah', me);
    if (typeof THREE !== 'undefined' && THREE.CylinderGeometry && RP.R && RP.R.scene) { var t = mm.tin = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.17, 20), new THREE.MeshStandardMaterial({ color: '#9c2f25', roughness: 0.45, metalness: 0.5 })); t.castShadow = true; RP.R.scene.add(t); }
    var her = function () { return at(5.4, 2.7, 1.28); }, wide = function () { K.shot(at(-1.4, 2.1, 1.95), at(5.2, 2.6, 1.15), 42, 0.12); }, close = function () { K.shot(at(2.3, 3.35, 1.62), her, 37, 0.05); }, row = function () { K.shot(at(7.2, 0.4, 1.75), at(-8, 0.6, 1.0), 44, 0.1); };
    wide(); K.say(mm, 'arrive', { do: { mara: close, honk: function () { row(); honk(mm); }, her: close, tin: function () { if (mm.tin) mm.tin.visible = false; wide(); }, pop: function () { row(); if (mm.cars.ice) tune(mm.cars.ice.pos, true); }, odell: function () { K.shot(at(5, 1.5, 1.6), at(6.9, 2.2, 1.5), 30, 0.04); } }, then: function () { K.shot(null); K.lock(false); mm.over = true; } });
  }
  // afterwards they don't vanish: the Duchess and the procession stay at the curb, hers to take and theirs for as long as you're about, and the guests stand and talk till you have gone
  function linger(mm) {
    ['duchess', 'cab', 'ice', 'fish'].forEach(function (id) { var v = mm.cars[id]; if (!v || v.dead) return; delete mm.cars[id]; if (id === 'duchess') K.paint(v, GREEN); K.halt(v); v.ctl = { throttle: 0, brake: 1, steer: 0 }; v.mission = null; v.keep = v.waits = false; v.left = true; });
    var men = {}, k, spot = K.curb('garage'); for (k in mm.men) if (/^mourner/.test(k)) { men[k] = mm.men[k]; delete mm.men[k]; }
    RP.after(4, function look() { var p = RP.G.player; if (p && Math.hypot(p.pos.x - spot.x, p.pos.z - spot.z) < 70 && !K.now) return RP.after(4, look); for (var i in men) K.gone({ men: men }, i); });
  }
  // Pete has to go: somebody has stolen a car
  function bye(mm) { var v = mm.cars.pete; if (!v || mm.bye) return; mm.bye = true; if (!v.dead) { K.once(mm, 'bye'); K.drive(mm, v, { to: 'pier36', speed: 13, wild: 0.2 }); } }

  K.mission({
    id: 'borrowed-time', num: 1, title: 'Borrowed Time', kind: 'story', who: 'jonah', giver: 'odell', at: 'pier36', needs: [], pay: 400, reward: function () { return T.flag('blamed') ? 300 : 400; },
    people: ['nell', 'nym22', 'odell'], later: GUESTS,
    blurb: "It is Walter's funeral, and he wanted one last ride in his own car. His car is in the tow pound.",
    clear: function (mm) { bare(false); if (mm.over) linger(mm); if (mm.tin) { RP.R.scene.remove(mm.tin); mm.tin = null; } },
    setup: function (mm) { mm.dirt = 0; mm.touched = false; lady(mm); K.person(mm, 'pete', PETE, 'guard', { calm: false }); },
    steps: [
      { id: 'out', text: 'Get the Duchess out of the pound', sub: { keys: 'Go! The gate is closing: go through it, or through the fence.', pad: 'Right trigger to go. The gate is closing: go through it, or through the fence.', touch: 'Hold Go. The gate is closing: go through it, or through the fence.' }, at: GATE,
        enter: function (mm) {
          K.sit(lady(mm)); K.lock(true); mm.free = false; var go = function () { if (mm.free) return; mm.free = true; mm.t0 = mm.t; bare(false); K.lock(false); RP.emit('scene', 'engine'); K.bark('gate'); }; mm.go = go; bare(true);
          K.say(mm, 'open', { do: { go: go, who: T.card, show: function () { mm.shown = true; bare(false); RP.emit('scene', 'show'); }, catch: function () { RP.emit('scene', 'engine'); } }, then: go });
        },
        check: function (mm) { if (!mm.free && mm.shown && RP.In && RP.In.move && RP.In.move.y > 0.5) { T.hush(); mm.go(); } return mm.free && (K.to(CAR) > 60 || K.near(GATE, 8)); } },

      { id: 'truck', text: 'Lose the Bastion truck', sub: 'It is heavy and slow. Any sharp corner beats it.', at: function () { return K.at(WASH); }, checkpoint: true,   // (the way to the wash from here on: outside the gate a new player sees only pavement)
        enter: function (mm) {
          back(mm, GATE); mm.truckT = 0; var t = K.car(mm, 'truck', 'bastionTruck', { x: 2685.6, z: 4591.8, yaw: -2.509 }, '#8d9094'); K.drive(mm, t, { to: function () { return RP.G.player; }, near: 9, speed: 17, wild: 0.35 }); K.say(mm, 'truck');
        },
        check: function (mm, dt) {
          var t = mm.cars.truck; mind(mm, dt); mm.truckT += dt; if (mm.truckT > 12) K.bark('ram'); mm.farT = K.off(t) > 110 ? (mm.farT || 0) + dt : 0;
          if (!mm.shook && (t.dead || mm.farT > 2.5 || mm.truckT > 75)) { mm.shook = true; K.halt(t); T.hush(); K.say(mm, 'truckdone'); } return !!mm.said.truckdone;       // (after 75 s Pete manages it by himself)
        }, fail: wreck },

      { id: 'patrol', text: 'Get away from City Patrol', sub: 'They are looking for a gray coupe. Get out of sight, or wash her on Allen Street.', at: null, checkpoint: true,
        enter: function (mm) {
          back(mm, GATE); mm.washing = false; mm.hint = mm.t + 40; var to = T.flag('named') ? RP.PLACES.tompkins : T.flag('blamed') ? K.curb('garage') : {};   // (where Pete sent them)
          mm.tells = to.x == null ? 25 : 0; mm.tellT = 5; K.wanted({ level: 1, easy: true, x: to.x, z: to.z, wait: to.x == null ? 0 : 20, car: { kind: 'coupe', color: DUST } }); K.say(mm, 'patrol'); K.mark(mm, 'wash', WASH, 'Car wash', 'wash');
        },
        check: function (mm, dt) {
          mind(mm, dt); var d = mm.cars.duchess; if (K.seen()) { mm.touched = true; K.bark('seen'); } if (mm.t > mm.hint) { mm.hint = mm.t + 35; K.bark('nag'); }
          if (!mm.washed && !mm.washing && K.in(d) && K.near(WASH, 7) && K.speed() < 5) {
            mm.washing = true; K.lock(true); K.say(mm, 'wash', { do: { wash: function () { mm.washed = true; K.paint(d, GREEN); K.forget('car'); RP.emit('scene', 'wash'); } }, then: function () { mm.washing = false; K.lock(false); } });
          }
          // nobody gave him a name, so he makes himself useful: he reads out where you are
          if (mm.tells > 0 && !mm.washing && !mm.washed && K.heat() > 0) {
            mm.tells -= dt; var P = RP.Police, h = RP.G.player.pos; if (P && P.where) { P.hid = 0; if ((mm.tellT -= dt) <= 0) { mm.tellT = 5; P.where.x = h.x; P.where.z = h.z; P.where.t = RP.G.time; } } K.bark('tells');
          }
          if (mm.washing || K.heat() > 0) return false; K.unmark(mm, 'wash'); if (!mm.washed) K.say(mm, 'lost'); return true;
        }, fail: wreck },

      leg({ id: 'hall', sights: false, text: 'Drive the way Walter wrote down', sub: { keys: 'First past City Hall. It says to honk: {horn}.', pad: 'First past City Hall. It says to honk: {horn}.', touch: 'First past City Hall. It says to honk.' }, at: HALL, from: NEAR, hop: true, line: [],
        talk: function (mm, dt) { K.once(mm, 'plan'); if (comes(mm, dt, 3, 'cab')) K.fill(mm, dt, 4, 'streets'); },
        done: function (mm, dt) {
          var d = mm.cars.duchess; if (!K.in(d)) return false; if (K.near(HALL, 130) && hoots) mm.hooted = true; if (!K.near(HALL, 26) && !(mm.by && !K.near(HALL, 60))) return false; mm.by = true;
          if (!mm.hooted && K.near(HALL, 60)) { if (!mm.byT) K.tip('Honk. It is on his list'); mm.byT = (mm.byT || 0) + dt; if (mm.byT < 15) return false; }     // (yours to do, on a phone and a pad as well. Jonah does it only for those who wait, or drive on)
          T.set('hooted', !!mm.hooted); if (!mm.hooted && RP.Audio) RP.Audio.horn(d.pos, 0.5, true); T.hush(); join(mm, 'cab'); if (mm.cars.cab && RP.Audio) RP.after(0.9, function () { if (mm.cars.cab) RP.Audio.horn(mm.cars.cab.pos, 0.5, true); }); K.say(mm, 'hoot'); return true;
        } }),

      leg({ id: 'south', sights: false, text: 'Down Broadway, then left to the Seaport', sub: 'Past the Woolworth Building. Hats off. Not too fast: you are being followed, nicely.', at: SOUTH, from: HALL, line: ['cab'],
        talk: function (mm, dt) { join(mm, 'ice', DOLORES); K.once(mm, 'hat'); if (mm.said.ice && comes(mm, dt, 5, 'pete')) K.fill(mm, dt, 5, !mm.begun.clock ? 'clock' : !mm.begun.streets ? 'streets' : 'hands'); } }),

      leg({ id: 'river', sights: false, text: 'Up South Street', sub: 'Under the raised road, with the windows down.', at: SLIP, from: SOUTH, line: ['cab', 'ice'],
        talk: function (mm, dt) { join(mm, 'ice'); join(mm, 'fish', CARMINE); if (mm.said.fish) K.fill(mm, dt, 5, mm.said.eat ? 'shut' : mm.said.loan ? 'eat' : 'loan'); if (mm.said.shut && !T.busy()) bye(mm); } }),

      leg({ id: 'home', sights: false, text: 'Take the Duchess to the garage', sub: 'It is under the Manhattan Bridge.', at: function () { var g = K.curb('garage'); return { x: g.x, z: g.z, r: 9 }; }, from: SLIP, line: ['cab', 'ice', 'fish'],
        talk: function (mm, dt) { bye(mm); K.once(mm, 'sister'); K.fill(mm, dt, 3, 'last'); },
        done: function (mm) { if (!K.near(K.curb('garage'), 11)) return false; if (K.heat() > 0) { K.bark('heat'); return false; } return K.in(mm.cars.duchess) && K.speed() < 3; } }),

      { id: 'arrive', text: '', checkpoint: true,
        enter: function (mm) { if (mm.retry) mm.washed = true; back(mm, 'garage'); mm.hp = mm.cars.duchess.hp; if (mm.hp < 75) T.set('dented'); T.set('dusty', !mm.washed); mm.tuneT = 1e9; K.lock(true); T.hush(); K.fade(function () { if (K.now === mm) stage(mm); }); },
        check: function (mm, dt) {
          var t = mm.tin, b = mm.men.mara && mm.men.mara.actor && mm.men.mara.actor.bones; if (t && b && b.hand_r) { b.hand_r.getWorldPosition(t.position); t.position.y -= 0.12; }
          return mm.over; } }
    ],
    medals: [
      { id: 'presentable', text: 'Presentable: the Duchess hardly dented', test: function (mm) { return mm.hp >= 85; } },
      { id: 'late', text: 'Late, but not that late: under 7:00', test: function (mm) { return mm.t < 420; } },
      { id: 'scenic', text: 'Never seen by City Patrol after the first report', test: function (mm) { return !mm.touched; } },
      { id: 'line', text: 'Nobody left behind: never lost the others', test: function (mm) { return !mm.strays && !!mm.line; } }
    ]
  });
})();
