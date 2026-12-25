/*
 * 8. Evidence (BIBLE.md): get arrested by an officer who'd rather go home, answer Marlow, and meanwhile Mara fetches the notebook. Nobody in here is an enemy.
 */
(function () {
  'use strict';
  var K = RP.Story, T = RP.Talk, P = 'precinct', BLUE = '#2d3f63', CREEP = 2.2, POLITE = 15.5, HK = { x: -690, z: -88 };   // m/s the floor doesn't mind; m/s that looks bored; where Mara left the Duchess: West 46th Street, Hell's Kitchen
  var ANNOY = { honk: ['Honk his horn', 0.3], lean: ['Lean on his car', 0.2], dance: ['Dance for him', 0.25], insult: ['Say something about his car', 0.3], hydrant: ['Open the hydrant', 0.45], hat: ['Take his hat', 1] };
  function sp(n, f, r) { return K.spot('precinct.' + n, P, f, r); }
  function cruiser(mm, at) { return K.car(mm, 'patrol', 'patrol', at, BLUE); }
  function out(mm) { for (var k in mm.men) K.gone(mm, k); }
  var DO = { 'true': function () { K.now.trues++; }, lie: function () { K.now.lies++; }, lift: function () { K.now.named = true; } };
  function chain(mm, L, o, then) { var i = 0; (function next() { if (K.now !== mm) return; var n = L[i++]; if (!n) return then(); K.say(mm, n, { do: o, then: next }); })(); }

  K.more.precinct = { night4: [6.4, 4.1, 8.7, 3.14] };   // just inside the doorway you come through from the roof, with their back to it: the first one to be quiet around
  K.mission({
    id: 'evidence', num: 8, title: 'Evidence', kind: 'story', who: 'jonah', giver: 'fenn', at: 'garden', needs: ['keep-it-running'], pay: 1500,
    people: ['marlow', 'patrol', 'patrolf', 'sentry'],
    blurb: "Walter's notebook is in a City Patrol evidence cage. The way in is easy. You just have to be arrested.",
    wear: function (mm, step) { return step === 'out' || step === 'end' ? { jonah: { hat: 'patrol' } } : null; },   // (Ed's)
    setup: function (mm) { K.be('jonah'); mm.trues = mm.lies = 0; mm.rough = false; mm.hat = false; },
    steps: [
      { id: 'arrest', text: 'Get arrested', sub: 'He would rather not. Nothing too serious.', at: function () { var v = K.now.cars.patrol; return v ? { x: v.pos.x, z: v.pos.z, r: 5 } : 'garden'; },
        enter: function (mm) {
          var c = K.curb('garden'), s = Math.sin(c.yaw), k = Math.cos(c.yaw), v = cruiser(mm, c), at = function (f, r) { return { x: c.x + s * f - k * r, y: c.y, z: c.z + k * f + s * r }; }; mm.cross = 0; mm.did = {};
          K.face(K.person(mm, 'officer', at(1.5, 3.4), 'officer')); K.say(mm, 'open');
          var where = { honk: at(0.6, -1.9), lean: at(-2.6, 1.9), dance: at(4.2, 4.2), insult: at(3.2, 0.6), hydrant: at(-6, 3.6), hat: at(1.5, 4.6) };
          Object.keys(ANNOY).forEach(function (id) {
            (function offer() {
              K.use(mm, id, where[id], ANNOY[id][0], id === 'hat' ? 1 : id === 'hydrant' ? 1.2 : 0, function () {
                if (id === 'hat') { mm.hat = true; T.hush(); return K.say(mm, 'hat', { then: function () { mm.cross = 1; } }); }
                mm.cross += ANNOY[id][1] * (mm.did[id] ? 0.4 : 1); mm.did[id] = (mm.did[id] || 0) + 1; RP.emit('antic', id, v); K.bark(id); if (id === 'honk' || id === 'lean' || id === 'dance') soon(mm, 3, offer);
              }, function () { return mm.said.open && mm.cross < 1; });
            })();
          });
        },
        check: function (mm, dt) {
          later(mm); if (!mm.hat || mm.cross < 1) K.meter(mm.said.open ? 'His patience' : null, Math.max(0, 1 - mm.cross), mm.cross > 0.6);
          if (mm.cross >= 1 && !mm.nick && !T.busy(0)) { mm.nick = true; K.meter(null); K.say(mm, 'arrested'); } return !!mm.said.arrested;
        },
        fail: function (mm) { return K.heat() > 2 ? 'Arrested, yes. By everyone' : null; } },

      { id: 'booking', text: 'Answer the sergeant', film: ['boyle', 'marlow'], at: null, checkpoint: true,
        enter: function (mm) {
          K.meter(null); K.fade(function () { K.wantedOff(); out(mm); K.be('jonah', sp('desk', 0, 6)); K.lock(true); K.face(K.person(mm, 'boyle', sp('boyle', 1.6, 6), 'officer')); if (RP.Clock) RP.Clock.set(23);
            chain(mm, ['booking'], DO, function () { K.fade(function () { K.be('jonah', sp('room', 6, 7)); K.face(K.person(mm, 'marlow', sp('marlow', 7.4, 7))); chain(mm, ['marlow1', 'marlow2'], DO, function () { mm.asked = true; }); }); }); });
        },
        check: function (mm) { if (!mm.asked) return false; K.lock(false); return true; } },

      { id: 'inside', text: 'Get the notebook', sub: 'Quietly. They are only at work.', at: function () { return sp('cage', 16, 7); }, checkpoint: true,
        enter: function (mm) {
          mm.noise = 0; mm.book = mm.open = false; T.hush(); K.lock(false);
          K.fade(function () { out(mm); K.be('mara', sp('roof', -8, 7)); K.vest(); for (var i = 0, n = Math.max(2, 5 - K.tries()); i < n; i++) K.guard(mm, 'desk' + i, sp('night' + i, -2 + i * 5, 5.5 + (i % 2) * 3), { calm: true, passive: i > 1, asleep: i === 2 || i === 3, officer: true }); K.say(mm, K.tries() === 1 ? 'insidetip' : 'inside'); });
          K.use(mm, 'cage', sp('cage', 16, 7), 'Pick the cage', 3.5, function () { mm.open = true; RP.emit('door', 'precinct.cage', true); K.use(mm, 'book', sp('notebook', 17.5, 7), 'Take the notebook', 0.6, function () { K.say(mm, 'cage', { then: function () { mm.book = true; } }); }); });
        },
        check: function (mm, dt) {
          mm.noise = Math.max(0, Math.min(1, mm.noise + (K.speed() > CREEP ? 0.5 : -0.3) * dt)); K.meter('Noise', mm.noise, mm.noise > 0.6);
          if (mm.noise >= 1) { mm.noise = 0.25; K.bark('shh'); for (var k in mm.men) if (/^desk/.test(k) && RP.AI.alertGuard) RP.AI.alertGuard(mm.men[k], RP.G.player.pos, true); }
          for (var j in mm.men) if (/^desk/.test(j) && (!mm.men[j].alive || mm.men[j].ko)) mm.rough = true; if (mm.book) K.meter(null); return mm.book;
        } },

      { id: 'marlow', text: 'Answer Marlow', film: ['marlow'], at: null, checkpoint: true,
        enter: function (mm) { K.meter(null); K.fade(function () { out(mm); K.be('jonah', sp('room', 6, 7)); K.lock(true); K.face(K.person(mm, 'marlow', sp('marlow', 7.4, 7))); chain(mm, ['marlow3', 'marlow4'], DO, function () { K.gone(mm, 'marlow'); mm.left = true; }); }); },
        check: function (mm) { return mm.left; } },

      { id: 'cell', text: 'Wait', sub: 'Somebody is coming.', film: ['mara'], at: null, checkpoint: true,
        enter: function (mm) { K.fade(function () { out(mm); K.be('jonah', sp('cell', 9, 7)); K.lock(true); K.face(K.person(mm, 'mara', sp('bars', 10.4, 7))); K.say(mm, 'cell', { do: { unlock: function () { RP.emit('door', 'precinct.cell', true); } }, then: function () { mm.free = true; } }); }); },
        check: function (mm) { if (!mm.free) return false; K.lock(false); return true; } },

      { id: 'out', sights: false, text: 'Drive out. Politely', sub: 'You are Ed. You are bored. The Duchess is on West 46th Street.', at: function () { var c = K.curb(HK); return { x: c.x, z: c.z, r: 9 }; }, checkpoint: true,
        enter: function (mm) {
          out(mm); K.lock(false); mm.blown = false; mm.t0 = 0; var c = K.curb(P), v = cruiser(mm, c); K.put(v, c); if (mm.retry || K.off(v) > 60) K.be('jonah', sp('ramp', -4, 5)); T.as.mara = v; v.car = v; K.say(mm, 'garage');
          for (var i = 0; i < 3; i++) K.face(K.person(mm, i ? 'officer' + i : 'officer', sp('gate' + i, 12 + i * 14, 4.8), 'officer'));
        },
        check: function (mm, dt) {
          var v = mm.cars.patrol; if (!K.in(v)) return false; if (!mm.t0) mm.t0 = mm.t; var far = K.to(P);
          if (!mm.blown && far < 60) for (var k in mm.men) if (/^officer/.test(k) && !mm.men[k].waved && Math.hypot(mm.men[k].pos.x - v.pos.x, mm.men[k].pos.z - v.pos.z) < 9) { mm.men[k].waved = true; RP.emit('wave', mm.men[k]); K.bark('wave'); }
          if (!mm.blown && far < 450 && K.speed() > POLITE) { mm.fast = (mm.fast || 0) + dt; if (mm.fast > 1.5) blow(mm); } else mm.fast = 0;
          if (far > 90) K.once(mm, 'radio', { do: { blown: function () { blow(mm); } } }); if (mm.said.radio && K.heat() === 0 && K.speed() > 3) K.fill(mm, dt, 10, mm.said.out1 ? 'out2' : 'out1');
          return K.near(K.curb(HK), 13) && K.speed() < 3 && !!mm.said.radio && !T.busy(1) && K.calm();
        },
        fail: function (mm) { return mm.cars.patrol.dead ? "Ed's going to be asked about that" : null; } },

      { id: 'end', text: '',
        enter: function (mm) {
          K.lock(true); K.fade(function () {
            if (K.now !== mm) return; out(mm); delete T.as.mara; var c = K.curb(HK), v = mm.cars.patrol, y = c.y || 0; if (RP.Parked && RP.Parked.clearAt) [-9, -3, 3, 8].forEach(function (f) { var o = K.spot('', HK, f, 0); RP.Parked.clearAt(o.x, o.z, 4); });
            if (v) { K.halt(v); if (K.in(v)) RP.Vehicles.exit(RP.G.player); K.put(v, Object.assign(K.spot('', HK, -9, 0), { yaw: c.yaw })); } mm.duch = K.car(mm, 'duchess', 'coupe', c, '#2f5a45'); K.put(mm.duch, c);
            var j = K.spot('', HK, 1.7, 1.75), m = K.spot('', HK, 0.1, 1.9); K.be('jonah', { x: j.x, y: j.y, z: j.z, yaw: c.yaw - 2.5 }); K.person(mm, 'mara', { x: m.x, y: m.y, z: m.z, yaw: c.yaw + 0.5 }); view(7.2, 3.6, 1.7, 0.3, 1.0, 1.15, 40);
            K.say(mm, 'end', { do: { ticket: function () { view(3.6, 3.4, 1.65, 1.3, 1.2, 1.35, 38); }, book: function () { K.look(mm.men.mara, 2.3); }, both: function () { view(4.4, 3.2, 1.6, 0.7, 1.7, 1.4, 34); }, torch: function () { view(-0.5, 1.5, 1.42, 1.0, -0.1, 0.92, 40); }, face: function () { K.look(mm.men.mara, 1.9); } }, then: function () { mm.over = true; T.save('notebook'); if (!mm.lies) T.save('marlowtrue'); if (mm.hat) T.save('hat'); K.shot(null); K.lock(false); } });
          });
        },
        check: function (mm) { return mm.over; } }
    ],
    medals: [
      { id: 'hat', text: 'Hat', test: function (mm) { return mm.hat; } },
      { id: 'hand', text: 'Not a hand laid: nobody hurt', test: function (mm) { return !mm.rough; } },
      { id: 'straight', text: 'Straight answers: told Marlow nothing false', test: function (mm) { return !mm.lies; } }
    ]
  });
  // a camera on West 46th Street: metres along the curb and in from it, and how high; from, then at
  function view(f, r, h, f2, r2, h2, fov) { var a = K.spot('', HK, f, r), b = K.spot('', HK, f2, r2), y = K.curb(HK).y || 0; K.shot({ x: a.x, y: y + h, z: a.z }, { x: b.x, y: y + h2, z: b.z }, fov, 0.06); }
  function blow(mm) { if (mm.blown) return; mm.blown = true; K.wanted({ level: 1, car: { kind: 'patrol', color: BLUE } }); }
  // something to do again in a few seconds of the game's own time (so pausing pauses it)
  function soon(mm, s, fn) { (mm.soon = mm.soon || []).push([mm.t + s, fn]); }
  function later(mm) { if (!mm.soon) return; mm.soon = mm.soon.filter(function (q) { if (mm.t < q[0]) return true; q[1](); return false; }); }
})();
