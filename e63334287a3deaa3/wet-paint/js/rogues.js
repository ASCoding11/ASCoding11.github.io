/*
 * Wet Paint: the computer's two thieves (WP.rogues), for a round played as the guard. They are two of the visitors, taken
 * off the crowd's timetable (js/crowd.js), and they do what a player would: sketch, paint in a quiet corner, swap, carry
 * the tube out. Between times they wander and admire like everybody else.
 *
 *   var r = WP.rogues(k)     k: what js/heist.js lends them (its walking, its eyes, its fakes)
 *   r.step(dt)
 *   r.of(p)                  the thief this visitor is, or null
 *   r.wet(p)                 still leaving wet footprints? (js/prints.js)
 *   r.catch(t)               arrested: gives up what they carry. Returns how many are still free
 *   r.lock(t)                off to the Security Office, behind bars
 *   r.scare(x, z, far)       everybody is running: run too
 *   r.free()                 the round is over: back into the crowd
 *
 * WHAT GIVES THEM AWAY: a sketchbook held up at a picture on the list, a little easel in a corner, hands on a picture, and
 * running for it when they know you saw them. They will not start while a guard can see them, and stop when one does
 * (CLOSE, for drawing); the longer they have to wait, the more they dare. A tube on the back means nothing by itself.
 * THE RADIO: once one of them has been sketching for a moment, or painting for a few, somebody tells the guards which room (k.tip), at
 * most once every k.level.tip seconds (heist.js), so a guard on the move has somewhere to go and one who stands still never gets there in time.
 * WITNESSES: a visitor who really was near enough and had them in sight while they drew or painted, or saw the same person come back to a
 * picture they had drawn, is handed to heist.js (k.clue), which lets the player ask. No visitor there, no clue: a clue is always true.
 * DISGUISES (k.level.disguise): whoever has carried a picture out looks like another of the visitors from then on, changed while nobody can
 * see (t.change), and heist.js forgets the old look for the player (k.forget).
 * t.plan: 'roam', 'sketch', 'paint', 'swap', 'out', 'flee'; t.at: 'going' or 'there'.
 */
(function () {
  'use strict';
  if (window.WP_LOCKED) return;
  var WP = window.WP, MAP = WP.MAP, PI = Math.PI, SKETCH = 4.2, PAINT = 16, SWAP = 4, WIND = 18, NERVE = 20, RUN = 3.52, BEND = 1.2, HELD = 1.87, CLOSE = 5, EYES = 11, PEEK = 1.3, WET = ['#ff9a8c', '#7cc4ff', '#ffc44d', '#d3b0ff', '#62e6b0'];
  function wrap(a) { while (a > PI) a -= 2 * PI; while (a < -PI) a += 2 * PI; return a; }
  function rnd(a, b) { return a + Math.random() * (b - a); }

  WP.rogues = function (k) {
    var crowd = k.crowd, floor = k.floor, job = k.job, pos = k.pos, list = [], quiet = k.level.tip > 1e6 ? 1e9 : 20, quick = k.level.quick || 1, wind = k.level.wind || WIND, doors = floor.places.filter(function (q) { return q.kind !== 'sit' && !q.shut && q.room !== 'steps' && q.room !== k.shut; });
    // quiet corners to paint in, some of them where only the staff go
    var corners = []; ['cloak', 'reading', 'cafe', 'antiq', 'jewel', 'shop', 'stores', 'studio', 'staff', 'dock'].forEach(function (id) { var R = MAP.room[id], r = R.r; if (id === k.shut) return; [[r[0] + 1.1, r[1] + 1.1], [r[2] - 1.1, r[1] + 1.1], [r[0] + 1.1, r[3] - 1.1], [r[2] - 1.1, r[3] - 1.1]].forEach(function (q) { var c = floor.near(q[0], q[1], id, 1.6), x, z; if (c < 0) return; x = MAP.x0 + (c % MAP.W + 0.5) * MAP.CELL; z = MAP.z0 + (Math.floor(c / MAP.W) + 0.5) * MAP.CELL; if (floor.field('guard', floor.posts[0])[c] < 65535) corners.push({ x: x, z: z, room: id, staff: !!R.staff, a: Math.atan2(x - R.cx, z - R.cz) }); }); });

    (function pickTwo() {
      var able = crowd.people.filter(function (p) { return !p.guard && !p.ctl && p.sit < 0.05 && !p.seated && (p.x - pos.x) * (p.x - pos.x) + (p.z - pos.z) * (p.z - pos.z) > 60; }), n, p, t;
      for (n = 0; n < (k.level.thieves || 2) && able.length; n++) { p = able.splice(Math.floor(Math.random() * able.length), 1)[0]; crowd.take(p); p.flee = null; t = { p: p, was: p.id, change: false, i: n, vx: 0, vz: 0, path: null, k: 0, ask: 0, gx: 0, gz: 0, plan: 'roam', at: 'going', to: null, w: null, wait: 0, left: 0, roams: n ? 2 : 1, dare: 0, breath: wind, hot: 0, paint: 0, carry: null, caught: false, stuck: 0, seen: 0, tube: p.tube }; list.push(t); }
    })();

    function kind(t) { var R = MAP.at(t.p.x, t.p.z); return (R && R.staff) || !R || (t.to && t.to.staff) ? 'guard' : 'visitor'; }
    function me() { return { x: pos.x, z: pos.z, yaw: k.o.facing() }; }
    function eyed(t, far) { return k.sees(me(), t.p.x, t.p.z, far, 0.95) > 0; }                                     // can the player see them?
    function badge(t) { return k.guards.some(function (g) { return !g.p.gone && k.sees(g.p, t.p.x, t.p.z, 9, 1.05) > 0 ? (t.by = g, true) : false; }); }      // or one of the others?
    function away(q) { return Math.sqrt((q.x - pos.x) * (q.x - pos.x) + (q.z - pos.z) * (q.z - pos.z)); }
    function off(t, q) { return Math.sqrt((q.x - t.p.x) * (q.x - t.p.x) + (q.z - t.p.z) * (q.z - t.p.z)); }
    function clearHands(t) { t.p.ctl.anim = null; t.p.pad = t.p.easel = false; }
    function head(t, plan, q) { t.plan = plan; t.at = 'going'; t.to = q; t.path = null; t.ask = 0; t.wait = 0; t.stuck = 0; clearHands(t); }
    function pickFrom(all, score) { var best = null, bs = -1e9, i, q, s; for (i = 0; i < 16; i++) { q = all[Math.floor(Math.random() * all.length)]; s = score(q); if (s > bs) { bs = s; best = q; } } return best; }
    function roam(t) { var q = pickFrom(doors, function (q) { var d = off(t, q); return -Math.abs(d - 9) + Math.random() * 6 - (list.some(function (u) { return u !== t && u.to === q; }) ? 50 : 0); }); head(t, 'roam', q); t.left = rnd(4, 9); }
    function front(w) { return floor.places.filter(function (q) { return q.work === w.id && !q.shut && k.within(w.p, q) < 9; })[0]; }
    function tip(t, what) { var R = MAP.at(t.p.x, t.p.z); if (quiet > 0 || !R || eyed(t, 14)) return; quiet = k.level.tip; k.tip(R, what); }
    function clue(t, what) {
      var R = MAP.at(t.p.x, t.p.z), best = null, bd = 81; if (!R || t.told === what + (t.w && t.w.id)) return;
      crowd.people.forEach(function (q) { var dx = q.x - t.p.x, dz = q.z - t.p.z, d = dx * dx + dz * dz; if (q.guard || q.gone || q.ctl || q.flee || q.jailed || d >= bd || !k.line(q.x, q.z, t.p.x, t.p.z)) return; bd = d; best = q; });
      if (best && k.clue(best, t, what, R)) t.told = what + (t.w && t.w.id);
    }
    // what next?
    function plan(t) {
      if (t.carry) { var a = k.OUT[0], b = k.OUT[1]; head(t, 'out', off(t, a) + (away(a) < 9 ? 25 : 0) < off(t, b) + (away(b) < 9 ? 25 : 0) + 14 ? a : { x: b.x, z: b.z, room: b.room, staff: true }); return; }
      if (t.roams > 0) { t.roams--; roam(t); return; }
      if (!t.w) { var free = job.wanted.filter(function (w) { return w.step < 3 && !list.some(function (u) { return !u.caught && u.w === w; }); }); t.w = free.length ? pickFrom(free, function (w) { return -off(t, w.p) + rnd(0, 20) + (away(w.p) < 8 ? -15 : 0); }) : null; if (!t.w) { roam(t); return; } }
      if (t.w.step === 0) head(t, 'sketch', front(t.w)); else if (t.w.step === 1) head(t, 'paint', pickFrom(corners, function (q) { return Math.min(14, away(q)) * 1.4 - off(t, q) * 0.5 + rnd(0, 14) - (list.some(function (u) { return u !== t && u.to === q; }) ? 60 : 0); })); else head(t, 'swap', front(t.w));
    }
    // with a picture on their back they make for a way out, if they can be there before the guard
    function exit(t, kd, a, b) {
      var best = null, bd = 1e9; k.OUT.forEach(function (o) { var f = floor.field(kd, { n: '!' + o.room, c: floor.on(kd, o.x, o.z) }), m = f[a] / 50, g = f[b] / 50; if (f[a] === 65535 || g < m + 1.5 || m > 60 || m >= bd) return; bd = m; best = { x: o.x, z: o.z, room: o.room, staff: o.room === 'yard', out: true }; }); return best;
    }
    function flee(t, long) {
      t.called = false; t.slow = 0; t.p.peek = 0;
      // somewhere they can be before the guard, and not past the guard on the way
      var kd = kind(t), a = floor.on(kd, t.p.x, t.p.z), b = floor.on(kd, pos.x, pos.z), q = pickFrom(doors, function (q) { var f = floor.field(kd, q), m = f[a] / 50, g = f[b] / 50; return f[a] === 65535 ? -99 : Math.min(8, g - m) * 2.5 + Math.min(14, away(q)) * 0.5 - Math.abs(m - 16) * 0.3 + rnd(0, 4); }); if (t.w && t.w.step === 2 && t.w.fake) roll(t.w, 0); q = !long && t.carry && exit(t, kd, a, b) || q; head(t, 'flee', q); t.hot = NERVE; t.left = q.out ? 40 : long || rnd(8, 13); t.roams = 1 + Math.round(Math.random());
    }
    function roll(w, to) { w.prog = to; if (w.fake) { w.fake.show(to); w.fake.group.visible = to > 0 && k.world.seen(w.p); } }

    // a colour got wrong, for a guard to see: one of the bigger shapes in the pot that is furthest off, if the copy still passes
    function slip(c) {
      var big = c.shapes.filter(function (s) { return s.n > c.paint.length * 0.03 && s.n < c.paint.length * 0.2; }), s = big[Math.floor(Math.random() * big.length)], i, k; if (!s) return; k = c.fits.map(function (f, n) { return [f[s.k], n]; }).sort(function (a, b) { return a[0] - b[0]; })[0]; if (k[0] > 0) return;
      i = c.shape.indexOf(c.shapes.indexOf(s)); WP.easel.fill(c, i % c.sw * 3 + 1, Math.floor(i / c.sw) * 3 + 1, k[1]); WP.easel.rate(c); if (c.like < WP.easel.ENOUGH) { WP.easel.fill(c, i % c.sw * 3 + 1, Math.floor(i / c.sw) * 3 + 1); WP.easel.rate(c); }
    }
    // another look than now, once the player cannot see it happen
    function change(t) {
      var ids = Object.keys(job.LOOKS).filter(function (id) { return id !== t.p.id; }); if (away(t.p) < 6 || eyed(t, 40)) return;
      t.change = false; crowd.disguise(t.p, ids[Math.floor(Math.random() * ids.length)]); k.forget();
    }
    function act(t, dt) {
      var p = t.p, w = t.w, q = t.to, d, seen, ok; t.breath = Math.min(wind, t.breath + dt * 0.6); t.hot -= dt;
      if (t.plan === 'flee') {
        t.left -= dt; t.breath -= dt * 1.6; t.slow -= dt; d = Math.atan2(t.vx, t.vz); if (Math.abs(wrap(d - (t.way === undefined ? d : t.way))) > 0.35) t.bend = 0.8; else t.bend = (t.bend || 0) - dt; t.way = t.way === undefined ? d : wrap(t.way + wrap(d - t.way) * Math.min(1, dt * 4));      // quick round a corner, a little slower than the guard on the straight
        d = k.go(t, q.x, q.z, t.slow > 0 ? HELD : t.breath > 0 ? (k.level.run || RUN) * (t.bend > 0 ? BEND : 1) : WP.PACE, dt, kind(t)); k.help(t, dt); t.hid = away(t.p) > 5 && !k.line(pos.x, pos.z, t.p.x, t.p.z) ? (t.hid || 0) + dt : 0;      // out of sight for a moment: walk on like anybody else
        if (d < 0.6 || t.left < 0 || t.breath <= 0 || t.hid > (k.level.hide || 1.6)) { t.hid = 0; t.plan = 'roam'; plan(t); } return;
      }
      if (t.at === 'going') {
        if (t.plan === 'out' && t.carry && !t.belled && off(t, q) < 14) { t.belled = true; k.warn(t.carry, q); }
        d = k.go(t, q.x, q.z, WP.PACE, dt, kind(t)); if (p.go < 0.1) t.stuck += dt; else t.stuck = Math.max(0, t.stuck - dt);
        if (d < 0.3 || (t.stuck > 2.5 && d < 1.2)) { t.at = 'there'; t.wait = 0; t.stuck = 0; } else if (t.stuck > 4) { t.roams = Math.max(t.roams, 1); plan(t); } return;
      }
      k.walk(t, 0, 0, dt); if (q.a !== undefined) k.face(t, q.a, dt); t.wait += dt;
      if (t.plan === 'roam') { p.ctl.anim = t.wait > 0.5 && t.wait < t.left - 1 ? 'admire' : null; if (t.wait > t.left) plan(t); return; }
      if (t.plan === 'out') { w = t.carry; w.step = 4; t.carry = null; t.w = null; t.belled = false; p.tube = t.tube; t.roams = 1; t.change = !!k.level.disguise; k.gone(w); if (job.state === 'on') plan(t); return; }
      if (t.plan === 'sketch') {
        ok = t.dare > 30 || !(eyed(t, EYES) && away(p) < 8); if (!p.pad) { p.ctl.anim = 'admire'; if (t.wait > 1 && ok) { p.pad = true; t.left = SKETCH * quick; } else if (t.wait > 9) { t.dare += 9; t.roams = 1; plan(t); } return; }
        p.ctl.anim = 'sketch'; if (eyed(t, CLOSE)) { t.dare += 4; t.roams = 1; plan(t); return; } t.left -= dt; if (t.left < SKETCH * quick - 1.2) { tip(t, 'sketch'); clue(t, 'sketch'); } if (t.left <= 0 && WP.ART.loaded(w.id)) { w.step = 1; w.by = t; k.copyOf(w); t.paint = 0; t.roams = Math.random() < 0.5 ? 1 : 0; plan(t); } return;
      }
      if (t.plan === 'paint') {
        if (!p.easel) { if (t.wait > 0.8) { if (eyed(t, EYES)) { t.roams = 1; plan(t); return; } p.easel = true; } return; }
        p.ctl.anim = 'kneel'; if (eyed(t, 8)) { t.seen += dt; if (t.seen > 0.5) { t.seen = 0; if (away(p) < 5) flee(t); else { t.roams = 1; plan(t); } return; } } else t.seen = 0;
        t.paint += dt; if (t.paint > 5) { tip(t, 'paint'); clue(t, 'paint'); } if (t.paint > PAINT * quick) { WP.easel.auto(w.copy, rnd(0.84, 0.99), rnd(0.02, 0.12)); if (Math.random() < (k.level.slips || 0)) slip(w.copy); w.step = 2; t.roams = Math.random() < 0.5 ? 1 : 0; t.dare = 0; plan(t); } return;
      }
      if (t.plan === 'swap') {
        if (!(w.prog > 0)) {
          p.ctl.anim = 'admire'; if (w.by === t) clue(t, 'back'); seen = eyed(t, EYES) || badge(t); if (t.wait > 1.2 && !k.watched(w, p) && (!seen || (t.dare > 40 && away(p) > 5))) {
            if (t.rung !== w) { t.rung = w; t.wind = k.level.notice; k.warn(w); } if ((t.wind -= dt) > 0) { t.wait -= dt; return; } if (!w.fake) k.hang(w); roll(w, 0.001); t.seen = 0; } else if (t.wait > 12) { t.dare += 12; t.roams = 1; plan(t); } return;
        }
        p.ctl.anim = 'reach'; if (q) k.face(t, Math.atan2(-w.p.nx, -w.p.nz), dt); roll(w, w.prog + dt / SWAP / quick / k.slow / (k.level.fumble || 1));
        if (eyed(t, EYES)) { t.seen += dt; if (t.seen > 0.7) { flee(t); return; } } else if (badge(t)) { t.seen += dt; if (t.seen > 0.9) { flee(t); k.radio(w, p, t.to); return; } } else t.seen = Math.max(0, t.seen - dt);
        if (w.prog >= 1) { w.step = 3; w.fake.done = true; w.fake.roll.visible = false; t.carry = w; p.tube = true; t.rung = null; k.prints.wet(p, WET[Math.floor(Math.random() * WET.length)], k.level.wet); t.dare = 0; t.roams = Math.random() < 0.5 ? 1 : 0; if (t.roams) { t.roams = 0; roam(t); } else plan(t); }
      }
    }
    // nerves: every few seconds a look over the shoulder. No visitor does that
    function peek(t, dt) {
      var p = t.p, a = p.ctl && p.ctl.anim; if (t.plan === 'flee' || (a && a !== 'admire')) { p.peek = 0; t.nerves = 1; return; } t.nerves = (t.nerves === undefined ? 2 : t.nerves) - dt; if (t.nerves < -PEEK) { t.nerves = rnd(0.6, 1.4) * (k.level.nerves || 4); t.over = Math.random() < 0.5 ? 1 : -1; }
      p.peek = t.nerves < 0 ? (t.over || 1) * 1.35 * Math.sin(Math.min(1, -t.nerves / PEEK) * PI) : 0;
    }
    return {
      list: list,
      step: function (dt) {
        quiet -= dt;
        list.forEach(function (t) {
          if (t.caught || job.state !== 'on') return; if (!t.to) plan(t); act(t, dt); peek(t, dt); if (t.change) change(t);
          // you, running straight at somebody who has something to hide
          if (t.plan !== 'flee' && t.breath > 3 && k.o.speed() > 2.53 && (t.hot > 0 || t.carry || (k.hunted(t) && away(t.p) < 6 && Math.abs(wrap(Math.atan2(t.p.x - pos.x, t.p.z - pos.z) - k.o.facing())) < 0.35) || t.p.pad || t.p.easel || (t.w && t.w.prog > 0)) && away(t.p) < 8 && eyed(t, 8.5)) flee(t);
        });
        k.prints.step(dt);
        job.wanted.forEach(function (w) { if (w.fake && w.step < 3) w.fake.group.visible = w.prog > 0 && k.world.seen(w.p); });
      },
      of: function (p) { return list.filter(function (t) { return t.p === p && !t.caught; })[0] || null; },
      wet: function (p) { return k.prints.on(p); },
      catch: function (t) { k.prints.dry(t.p); t.p.peek = 0; t.caught = true; t.p.jailed = true; if (t.carry) { k.putBack(t.carry); t.carry.told = false; } else if (t.w && t.w.step === 2 && t.w.fake) k.putBack(t.w); t.carry = t.w = null; k.hud(); return list.filter(function (u) { return !u.caught; }).length; },
      lock: function (t) { var p = t.p; p.tube = t.tube; p.ctl.anim = null; p.go = 0; p.x = t.i ? 20.8 : 21.8; p.z = 2.95; p.yaw = 0; job.barsUp(true); },
      scare: function (x, z, far) { list.forEach(function (t) { var dx = t.p.x - x, dz = t.p.z - z; if (!t.caught && dx * dx + dz * dz < far * far) { flee(t, 5); t.breath = wind; } }); },
      free: function () { list.forEach(function (t) { t.p.jailed = t.p.pad = t.p.easel = false; t.p.peek = 0; t.p.tube = t.tube; crowd.disguise(t.p, t.was); crowd.back(t.p); }); list = []; k.prints.clear(); }
    };
  };
})();
