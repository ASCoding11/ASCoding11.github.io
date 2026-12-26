/*
 * The Public Library's reading room (tools/rooms/rooms/library.py): the building is js/city/landmarks/midtown.js, the door its middle arch on Fifth Avenue. Open from ten to eight.
 * Three reasons to go up: ask at the delivery desk for the plans of a house with a safe in it (your number lights up, and at that safe the first click is already done: js/rooms/rob.js, `know`);
 * take a chair, read for an hour and be nobody while City Patrol looks for somebody; or the old map in its glass case at the end of the aisle. Who runs in here is told about it.
 *   points: library.front .mouth .counter .clerk .north .south .aisle .seat .shelf .catalog .bench .case.map .end
 */
(function () {
  'use strict';
  var PI = Math.PI, DOOR = { x: 547.0, y: 1.7, z: 320.9 }, OPEN = 10, SHUT = 20, ZM = 22, ids = [], folk = [], day = null, open = null, loud = 0, hushed = 0, times = 0, slip = null, nth = 0, read = 0;
  // the tables, as library.py has them: rows along x, one table on either side of the aisle, five chairs to a side
  var ROWS = [], i; for (i = 0; i < 11; i++) ROWS.push(-9.6 - 2.95 * i);
  function seat(row, west, k, s) { return [ROWS[row] + s * 0.42, ZM + (west ? 1 : -1) * 5.35 - 3.5 + (k + 0.5) * 1.4, -s * PI / 2, ROWS[row] + s * 1.28]; }   // where the feet are, which way they face, where one stands beside it
  var MINE = [2, 1, 0, 1];
  // rounds of those who walk about: along the shelves and back up the aisle
  var WEST = [[-8.0, 22.9], [-37.2, 22.9], [-38.4, 23.2], [-41.3, 23.4], [-41.3, 32.0], [-31, 32.2], [-20, 32.2], [-8.0, 32.0]], EAST = [[-8.0, 12.0], [-20, 11.8], [-31, 11.8], [-41.3, 12.0], [-41.3, 20.6], [-38.4, 20.8], [-37.2, 21.1], [-8.0, 21.1]];
  // houses whose plans are in the stacks: the room, what the desk calls them, what the plans say
  var PLANS = [['loan', 'The Second Kettle', 'One room, one bell, and a safe older than the house.'], ['law', 'Cole & Partners', 'The safe is behind the partner\'s desk. It always is.'], ['hardware', 'Nuts & Volts', 'They sell locks. Theirs is from 1931.'], ['tailor', 'Seams Likely', 'The safe is in the back room, under a pile of trousers since 1948.'],
    ['gallery', 'Plain White', 'Four white walls and one door the visitors never notice.'], ['deli', 'Cherry Street Deli', 'The safe stands where the ice used to.'], ['bank', 'Thrift & Harbor Savings', 'Built to keep the river out. Nobody thought of the door.']];
  function P() { return RP.G.player; }
  function isOpen() { var h = RP.Clock.h; return h >= OPEN && h < SHUT; }
  function busy() { var s = RP.Rob && RP.Rob.state('library'); return !!(s && (s.fear || s.alarm)); }
  function play(n, p, g) { if (RP.Audio.play) RP.Audio.play(n, { pos: p, gain: g }); }
  function put(q, yaw) { RP.HUD.fade(function () { var p = P(); p.pos.set(q.x, q.y, q.z); if (p.vel) p.vel.set(0, 0, 0); p.yaw = yaw; p.ppos = null; p.fallStart = q.y; if (RP.Cam.reset) RP.Cam.reset(p); RP.Cam.yaw = yaw; }); }
  function sub(who, t, sec) { RP.emit('sub', (who ? RP.t(who) + ': ' : '') + RP.t(t), sec || 4); }

  // ------------------------------------------------------------------ the people
  function add(r, x, z, yaw, o) { var w = r.at(x, 0, z), h = RP.Crowd.add(Object.assign({ x: w.x, y: r.fl, z: w.z, yaw: r.yaw + yaw, act: 'sit', speed: 0, kind: 'guest', brolly: false, carry: null }, o)); if (h) { h.p = [x, z]; h.held = h.wait = 0; folk.push(h); } return h; }
  function people(r) {
    if (!RP.Crowd || RP.Crowd.ready && !RP.Crowd.ready()) return; var n = 0, k, q, row, w, c, s, taken = {}, t = RP.Clock.h, full = t > 11 && t < 18 ? 30 : 18; taken[MINE.join()] = 1;
    for (k = 0; n < full && k < 200; k++) { row = (k * 7 + (k * k >> 3)) % 11; w = (k * 5 >> 1) % 2; c = (k * 3 + (k >> 2)) % 5; s = k * 11 % 4 < 2 ? 1 : -1; q = [row, w, c, s].join(); if (taken[q]) continue; taken[q] = 1; q = seat(row, w, c, s); if (add(r, q[0], q[1], q[2], {})) n++; }
    [[4.0, 19.0, -PI / 2], [4.0, 21.4, -PI / 2], [-4.0, 20.4, PI / 2]].forEach(function (b) { add(r, b[0], b[1], b[2], {}); });
    [[-15.2, 32.35, 0, 'stand'], [-29.4, 11.65, PI, 'text'], [1.5, 23.6, 0, 'stand'], [-3.2, 7.4, -PI / 2, 'stand']].forEach(function (b) { add(r, b[0], b[1], b[2], { act: b[3] }); });
    for (k = 0; k < 5; k++) { var L = k % 2 ? EAST : WEST, at = k * 3 % L.length, h = add(r, L[at][0], L[at][1], 0, { act: 'walk' }); if (h) { h.L = L; h.i = (at + 1) % L.length; h.pace = 0.85 + k % 3 * 0.12; } }
  }
  function home() { folk.forEach(function (h) { RP.Crowd.remove(h); }); folk = []; }
  function turn(h, to, k) { var d = Math.atan2(Math.sin(to - h.yaw), Math.cos(to - h.yaw)); h.yaw += Math.max(-k, Math.min(k, d)); }
  function ahead(h, x, z, dx, dz) { var ex = x - h.p[0], ez = z - h.p[1], f = ex * dx + ez * dz; return f > 0 && f < 0.85 && Math.abs(ex * dz - ez * dx) < 0.45; }
  function walk(r, dt) {
    var me = r.loc(P().pos.x, P().pos.z), j, h, o, g, dx, dz, d, w, stop, i;
    for (i = 0; i < folk.length; i++) {
      h = folk[i]; if (!h.L || h.hid) continue; if (h.wait > 0) { h.wait -= dt; h.speed = 0; h.act = 'stand'; turn(h, h.look, dt * 2.5); continue; }
      g = h.L[h.i]; dx = g[0] - h.p[0]; dz = g[1] - h.p[1]; d = Math.hypot(dx, dz); if (d < 0.2) { if ((g[1] > 32.1 || g[1] < 11.9)) { h.wait = 5 + (h.i * 5 + i) % 6; h.look = r.yaw + (g[1] > ZM ? 0 : PI); } h.i = (h.i + 1) % h.L.length; continue; } dx /= d; dz /= d;
      stop = ahead(h, me.x, me.z, dx, dz); for (j = 0; j < folk.length && !stop; j++) { o = folk[j]; stop = o !== h && o.act !== 'sit' && ahead(h, o.p[0], o.p[1], dx, dz); }
      if (stop && h.held < 1.6) { h.held += dt; h.speed = 0; continue; } if (!stop) h.held = Math.max(0, h.held - dt * 0.5); var sx = stop ? -dz * 0.7 : 0, sz = stop ? dx * 0.7 : 0;
      h.act = 'walk'; h.speed = h.pace; h.p[0] += (dx + sx) * h.pace * dt; h.p[1] += (dz + sz) * h.pace * dt; w = r.at(h.p[0], 0, h.p[1]); h.pos.set(w.x, r.fl, w.z); turn(h, r.yaw + Math.atan2(dx + sx, dz + sz), dt * 5);
    }
  }
  // ------------------------------------------------------------------ quiet, please
  function hush(r, dt) {
    var p = P(), v = p.vel ? Math.hypot(p.vel.x, p.vel.z) : 0; hushed = Math.max(0, hushed - dt); loud = v > 4.6 ? loud + dt : Math.max(0, loud - dt * 2); if (loud < 0.7 || hushed || !isOpen() || busy()) return; hushed = 14; loud = 0; times++;
    if (times % 3) sub('', times % 3 === 1 ? 'Thirty people, as one: "Shhh!"' : 'Somebody turns a page at you.', 3); else sub('Librarian', 'Walk, please. The books are not going anywhere. That is the whole idea.', 4.5);
  }
  // ------------------------------------------------------------------ the clocks on the screens, a face to either side
  var hands = null, _a = new THREE.Matrix4(), _b = new THREE.Matrix4();
  function clock(r) {
    var T = THREE, m = new T.MeshStandardMaterial({ color: 0x17130f, roughness: 0.5 }); hands = { g: new T.Group(), L: [], m: m, last: -1 };
    [[0.24, 0.036], [0.36, 0.022]].forEach(function (q, i) { var b = new T.BoxGeometry(q[1], q[0] + 0.06, 0.012); b.translate(0, q[0] / 2 - 0.03, 0.226 + i * 0.013); var I = new T.InstancedMesh(b, m, 4); I.frustumCulled = false; hands.g.add(I); hands.L.push(I); }); RP.R.scene.add(hands.g);
  }
  function tell(r) {
    var h = RP.Clock.h, t = Math.floor(h * 240), i, k, c; if (t === hands.last) return; hands.last = t;
    for (k = 0; k < 2; k++) { for (i = 0; i < 4; i++) { c = r.points['clock' + (i >> 1)]; _a.makeRotationY(r.yaw + (i % 2 ? -1 : 1) * PI / 2).setPosition(c.x, c.y, c.z); _b.makeRotationZ(k ? -h * 2 * PI : -h / 6 * PI); hands.L[k].setMatrixAt(i, _a.multiply(_b)); } hands.L[k].instanceMatrix.needsUpdate = true; }
  }
  // ------------------------------------------------------------------ the plans: a slip, a number, a book
  function plan() { var L = PLANS.filter(function (q) { var a = RP.Rooms.all[q[0]]; return a && a.def.rob && a.def.rob.safe && !(RP.Rob.know && RP.Rob.know[q[0]]); }); return L[nth % (L.length || 1)] || null; }
  RP.Rooms.add({
    id: 'library', at: { x: 541.6, z: 320.9, yaw: -PI / 2 }, lift: 200, noWall: true, sun: false, a: 1, b: 1,
    rob: {
      clerk: { kind: 'guest', name: 'Librarian' }, hours: isOpen, bell: 7, hey: 'Quietly, please. And on the other side of the desk.', plea: 'Not the town map! We have only just got it back!', goods: 'art', cases: { map: [1700, 2.6] }
    },
    use: function (r) {
      var p = r.points; ids = []; day = null; open = isOpen(); clock(r); r.parts.lit.show(!!(slip && slip.t <= 0));
      function use(id, u) { u.id = 'library.' + id; ids.push(u.id); RP.Use.add(u); }
      use('in', { at: DOOR, r: 2.6, get label() { return RP.t(isOpen() ? 'Go into the Public Library' : 'Closed until ten'); }, when: function () { return !P().vehicle; }, fn: function () { if (!isOpen()) { sub('', 'Locked. The lions are still on duty.'); return; } play('door.wood.shut', P().pos, 0.4); put(p.front, r.yaw); } });
      use('out', { at: p.front, r: 1.8, rank: 2, get label() { return RP.t('Down to Fifth Avenue'); }, fn: function () { play('door.wood.shut', P().pos, 0.4); put(DOOR, PI / 2); } });
      use('slip', { at: p.counter, r: 1.7, rank: 1, hold: 0.6, get label() { var q = plan(); return RP.t('Ask for the plans of') + ' ' + (q ? q[1] : ''); }, when: function () { return isOpen() && !busy() && !slip && !!(r.rob && r.rob.clerk) && !!plan(); }, fn: function () { slip = { q: plan(), t: 9 }; sub('Librarian', 'Fill in the slip. Thank you. You are 215. It comes up from under the park, so give it a moment.', 5); play('page', P().pos, 0.5); } });
      use('book', { at: p.counter, r: 1.7, rank: 2, get label() { return RP.t('Look at the plans'); }, when: function () { return !!slip && slip.t <= 0 && !busy(); }, fn: function () { var q = slip.q; slip = null; nth++; r.parts.lit.show(false); RP.Rob.know[q[0]] = 1; play('page', P().pos, 0.6); RP.emit('sub', q[1] + '. ' + RP.t(q[2]) + ' ' + RP.t('And the first number of the safe, in pencil, in the margin.'), 7); } });
      use('read', { at: p.seat, r: 1.3, hold: 0.8, get label() { return RP.t(RP.Sit && RP.Sit.on ? 'Read another chapter' : RP.Police && RP.Police.level > 0 ? 'Hide behind a book until they stop looking' : 'Sit down and read for an hour'); }, when: function () { return isOpen() && !busy() && !RP.G.mission && !(RP.Police && RP.Police.seen); }, fn: function () {
        RP.HUD.fade(function () { var K = RP.Police, w = P(), s = seat.apply(null, MINE); if (K && K.level > 0) { if (K.level < 3) K.clear(); else K.hid += 25; } if (RP.Clock.h + 1 < SHUT) RP.Clock.set(RP.Clock.h + 1); w.hp = Math.min(w.maxHp || 100, w.hp + 30); if (RP.Sit) RP.Sit.down(r.at(s[0], 0, s[1]), r.yaw + s[2], p.seat); }); sub('', READ[read++ % READ.length], 6); } });
      use('drawer', { at: p.catalog, r: 1.5, rank: -1, get label() { return RP.t('Pull out a drawer'); }, when: function () { return !busy(); }, fn: function () { play('drawer', P().pos, 0.5); sub('', 'Lobster to Locksmith. Somebody has kept the card for Locksmith.', 5); } });
      use('stacks', { at: p.shelf, r: 1.5, rank: -1, get label() { return RP.t('Take a book off the shelf'); }, when: function () { return !busy(); }, fn: function () { sub('', 'Bridges of the World, volume 9. Volume 8 ends in the middle of a bridge.', 5); } });
      use('south', { at: p.south, r: 1.5, rank: -1, get label() { return RP.t('Try the South Hall'); }, fn: function () { sub('', 'Locked. "By appointment", says the card. It does not say with whom.', 4); } });
      use('label', { at: p.end, r: 1.5, rank: -1, get label() { return RP.t('Read the label'); }, when: function () { return !busy(); }, fn: function () { sub('', 'The Town at the Point, 1660. Your street is under water on it. So is the bank.', 6); } });
    },
    leave: function () { ids.forEach(RP.Use.del); home(); if (hands) { hands.g.removeFromParent(); hands.L.forEach(function (I) { I.geometry.dispose(); I.dispose(); }); hands.m.dispose(); hands = null; } },
    step: function (r, dt) {
      if (slip && slip.t > 0 && (slip.t -= dt || 0.033) <= 0) { r.parts.lit.show(true); play('chime', r.points.counter, 0.5); if (RP.Rooms.here === r) sub('', 'Number 215 lights up on the board.', 3); }
      var here = RP.Rooms.here === r, o = isOpen(); if (!here) { if (folk.length) home(); return; } if (o !== open) { open = o; home(); if (!o) sub('', 'The lamps go out, one table after another. They are closing.', 5); } if (o && !folk.length) people(r);
      if (busy()) { folk.forEach(function (h) { h.hid = h.hid || h.act; h.act = 'cower'; h.speed = 0; }); return; } folk.forEach(function (h) { if (h.hid) { h.act = h.hid; h.hid = 0; } }); hush(r, dt || 0.033);
    },
    frame: function (r, dt) { if (RP.Rooms.here === r) walk(r, Math.min(dt, 0.1)); if (hands) { hands.g.visible = RP.Rooms.here === r; if (hands.g.visible) tell(r); } var d = !(RP.night > 0.5), k = !isOpen() ? 0.05 : d ? 0.6 : 0.85; if (r.ta !== k) r.ta = k; if (d === day) return; day = d; r.parts.day.show(d); }
  });
  var READ = ['An hour goes by. You now know a great deal about canals.', 'Chapter two. It was not the gardener. It is never the gardener.', 'You read the same page four times. It was a good page.', 'An atlas of streets that were never built. You would have liked Thirteen and a Half Avenue.'];
  RP.Library = { walk: function (dt) { walk(RP.Rooms.all.library, dt); }, hush: function (dt) { hush(RP.Rooms.all.library, dt); }, seat: seat, rounds: [WEST, EAST], get folk() { return folk; }, get slip() { return slip; }, plan: plan };   // (for tests/rooms-library.js)
  RP.sys.add('library', { clear: function () { folk = []; slip = null; }, init: function () {
    if (RP.Atlas && RP.Atlas.add) RP.Atlas.add({ key: 'nyplHall', sort: 'c', x: DOOR.x, z: DOOR.z, tier: 2, en: ['The Reading Room', 'Two hundred chairs, brass lamps, painted clouds. The desk will bring you the plans of nearly anything.'], es: ['La sala de lectura', 'Doscientas sillas, lámparas de latón y nubes pintadas. En el mostrador te traen los planos de casi todo.'] });
  } });
})();
