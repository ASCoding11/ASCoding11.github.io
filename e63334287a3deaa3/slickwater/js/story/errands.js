/*
 * Work you can always do (BIBLE.md 7): cab fares, and Nell's deliveries.
 *
 *   Drive any cab and somebody will put a hand up. Stop beside them, take them where they say, the way they want: fast, gently, or any way at all.
 *   At the diner's door, Nell always has something to be taken somewhere.
 *   RP.Story.errands  { now: the job in hand, fare(), deliver(id), stop() }
 *
 * A job: { kind 'f'|'d', id, wish 'fast'|'soft'|null, to, name, pay, left, most, care 0..1 }. A story mission ends it, without a word. Nothing is lost by failing one but the tip.
 * Save, in the story's part: errands { f: fares done, d: deliveries done, fi, di: how far down the lists }.
 */
(function () {
  'use strict';
  var K = RP.Story, T = RP.Talk, G = RP.G, X = K.errands = { now: null }, idle = 0, hail = null, away = 0, shy = 0;
  var F = [['duck', 'fast'], ['soup', 'soft'], ['nap', 'soft'], ['late', 'fast'], ['lost', null], ['cello', 'soft'], ['spy', 'fast'], ['plant', 'soft'], ['exam', 'fast'], ['eggs', 'soft'], ['hiccup', 'fast'], ['hale', 'soft']];
  var D = [['soup', 'fast'], ['lobster', 'soft'], ['cake', 'fast'], ['glass', 'soft'], ['teeth', 'fast'], ['wasps', 'soft'], ['note', 'fast'], ['ice', 'fast']];
  var TO = ['bryantPark', 'chelseaMarket', 'chinatown', 'christopher', 'chrysler', 'columbusCircle', 'empireState', 'federalHall', 'flatiron', 'garden', 'grandCentral', 'guggenheim', 'highLine', 'koreatown', 'library', 'lincolnCenter', 'littleItaly', 'madisonPark', 'meatpacking', 'naturalHistory', 'rockefeller', 'seaport', 'soho', 'stMarks', 'tompkins', 'unionSquare', 'unitedNations', 'washingtonArch', 'woolworth', 'chelseaPiers', 'battery', 'intrepid'];

  var HAND = { soup: ['bag', '#a98558'], lobster: ['bag', '#e6e2da'], cake: ['cake'], glass: ['case', '#4a2d1b'], teeth: ['bag', '#e6e2da'], wasps: ['case', '#2b1b12'], ice: ['bag', '#a98558'] };   // what is in their hand on foot (js/story/kit.js, K.holds)
  function S() { var s = RP.part('story', { flags: {} }); return s.errands || (s.errands = { f: 0, d: 0, fi: 0, di: 0 }); }
  function cab() { var v = K.car0(), k = v && (v.ty && v.ty.kind || v.type); return v && /^(cab|cabsuv|taxi)$/.test(k) ? v : null; }
  function free() { return !RP.Run.cur && !G.over && !G.loading && G.player && G.player.alive !== false && !(RP.Alert && RP.Alert.level > 0) && !(RP.Police && RP.Police.level > 0); }
  function hot() { return RP.Alert && RP.Alert.level > 1 || RP.Police && RP.Police.level > 1; }
  // somewhere from 700 m to 2.4 km away, and how far it is by road
  function far() {
    var p = G.player.pos, L = TO.filter(function (n) { var q = RP.PLACES[n], d = Math.hypot(q.x - p.x, q.z - p.z); return d > 700 && d < 2400; }), n = L.length ? L[Math.floor(Math.random() * L.length)] : 'flatiron', c = K.curb(n), r = RP.Roads.route(p.x, p.z, c.x, c.z), P = r && r.P, m = 0;
    if (P) for (var i = 2; i < P.length; i += 2) m += Math.hypot(P[i] - P[i - 2], P[i + 1] - P[i - 1]); return { to: c, name: RP.PLACES[n].name, m: Math.max(m, Math.hypot(c.x - p.x, c.z - p.z)) };
  }
  function begin(kind, id, wish) {
    var o = far(), j = X.now = { kind: kind, id: id, wish: wish, to: o.to, name: o.name, m: o.m, care: 1, t: 0, v: 0, out: 0 }; if (wish === 'fast') j.left = j.most = 25 + o.m / 10.5; if (HAND[id] && kind === 'd') j.holds = HAND[id]; idle = 0;
    j.pay = Math.round((kind === 'f' ? 35 + o.m * 0.07 : 45 + o.m * 0.06) / 5) * 5; RP.Marks.add({ id: 'errand', x: o.to.x, z: o.to.z, y: o.to.y, r: 14, icon: 'goal', name: o.name, goal: true, edge: true });
    RP.HUD.objective(RP.t(kind === 'f' ? 'Passenger for: {p}' : 'Delivery for: {p}', { p: RP.t(o.name) }), wish === 'fast' ? 'As fast as you like. Faster.' : wish === 'soft' ? 'Gently: no knocks, no hard braking.' : 'Any way you like.');
    T.play('errands/' + kind + '-' + id); return j;
  }
  function tidy() { if (!X.now) return; X.now = null; RP.Marks.del('errand'); K.meter(null); RP.HUD.objective('', ''); idle = -14; }
  X.stop = function (say) { var j = X.now; tidy(); drop(); if (say && j && j.kind === 'f') T.play('errands/gone'); };
  X.fare = function () { var s = S(), q = F[s.fi++ % F.length]; return begin('f', q[0], q[1]); };
  X.deliver = function (id) { var s = S(), q = id ? D.filter(function (d) { return d[0] === id; })[0] : D[s.di++ % D.length]; return begin('d', q[0], q[1]); };
  function there() {
    var j = X.now, s = S(), good = j.wish === 'fast' ? j.left > 0 : j.wish === 'soft' ? j.care > 0.4 : true, tip = !good ? 0 : Math.round(j.pay * (j.wish === 'fast' ? 0.4 + 0.8 * j.left / j.most : j.wish === 'soft' ? j.care : 0.5) / 5) * 5; tidy(); s[j.kind]++; X.last = { good: good, tip: tip, pay: j.pay };
    RP.Cash.add(j.pay + tip, j.kind === 'f' ? 'Cab fare' : 'Nell’s delivery'); if (tip) RP.emit('toast', RP.t('${n}, and ${t} of that is a tip', { n: j.pay + tip, t: tip }));
    T.play('errands/' + (good ? j.kind + '-' + j.id + '-z' : j.kind === 'f' ? 'badfare' : 'baddrop'));
  }

  // ------------------------------------------------------------------ somebody with a hand up
  function drop() { if (!hail) return; var e = hail.e, i = G.ents.indexOf(e); if (i >= 0) { G.ents.splice(i, 1); if (e.actor) e.actor.dispose(); } if ((i = G.civilians.indexOf(e)) >= 0) G.civilians.splice(i, 1); RP.Marks.del('hail'); hail = null; }
  function call(v) {
    // on the pavement on the right, where the road ahead has one on both sides of the spot too (so not at a crossing)
    var c, d, o, x, z, y, e, g; function up(c, f, o) { var X = c.x + Math.sin(c.yaw) * f - Math.cos(c.yaw) * o, Z = c.z + Math.cos(c.yaw) * f + Math.sin(c.yaw) * o; g = RP.W.ground(X, Z, (c.y || 0) + 1.6).y; return g > (c.y || 0) + 0.08 && g < (c.y || 0) + 0.4 && [X, g, Z]; }
    for (d = 100; d < 190 && !e; d += 9) {
      c = RP.Roads.snap(v.pos.x + Math.sin(v.yaw) * d, v.pos.z + Math.cos(v.yaw) * d, v.yaw); if (!c || Math.cos(c.yaw - v.yaw) < 0.7 || Math.hypot(c.x - v.pos.x, c.z - v.pos.z) < 60 || Math.abs((c.y || 0) - W(c)) > 2) continue;   // (not on a bridge)
      for (o = 1.6; o < 7 && !e; o += 0.4) if ((g = up(c, 0, o + 0.5)) && up(c, 7, o + 0.5) && up(c, -7, o + 0.5) && !RP.W.blocked(g[0], g[1], g[2], 0.35, 1.7)) { g = up(c, 0, o + 0.5); x = g[0]; y = g[1]; z = g[2]; e = RP.AI.spawnCiv({ x: x, y: y, z: z, yaw: c.yaw + Math.PI / 2 }, { wander: 0 }); }
    }
    if (!e) return; if (e.scare) e.scare = function () {};
    hail = { e: e, x: x, z: z, t: 0 }; RP.Marks.add({ id: 'hail', x: x, z: z, y: y, icon: 'dot', name: 'Somebody wants a cab', edge: true }); RP.emit('toast', 'Somebody wants a cab');
  }
  function W(c) { return RP.W.base ? RP.W.base(c.x, c.z) : c.y; }

  function step(dt) {
    var j = X.now, v, d, sp, n; if (RP.Run.cur) { if (j || hail) X.stop(); return; }
    if (!j) {
      if (!free() || !RP.Run.done('wedding-cake')) { drop(); return; } v = cab(); if (!v) { if (hail && (shy += dt) > 15) drop(); return; } shy = 0;
      if (!hail) { idle += dt; if (idle > 12 && K.speed() > 3) { idle = 6; call(v); } return; }
      d = Math.hypot(hail.x - v.pos.x, hail.z - v.pos.z); hail.t += dt; if (d > 260 || hail.t > 90) { drop(); idle = -8; return; } if (d < 10 && K.speed() < 1) { drop(); X.fare(); } return;
    }
    j.t += dt; v = K.car0(); sp = K.speed(); if (hot() || G.over) return X.stop(true);
    if (j.kind === 'f') { if (!v || v.dead || !cab()) { away += dt; if (away > (v && !v.dead ? 1 : 14) || v && v.dead) return X.stop(true); return; } away = 0; }
    if (j.wish === 'fast') { j.left -= dt; K.meter(j.left > 0 ? 'Time' : null, Math.max(0, j.left / j.most), j.left < 15); }
    if (j.wish === 'soft') { n = v ? (j.v - sp) / dt : 0; if (v && n > 8.5 && n < 60) { j.care -= dt * 0.35; rough(j); } K.meter(j.kind === 'f' ? 'Comfort' : 'In one piece', Math.max(0, j.care), j.care < 0.5); } j.v = sp;
    d = K.to(j.to); if (!j.mid && (d < j.m * 0.55 || j.t > 25) && !T.busy()) { j.mid = true; T.play('errands/' + j.kind + '-' + j.id + '-m'); } if (d < 14 && sp < 1.5) there();
  }
  function rough(j) { if (j.kind === 'f' && !T.busy()) T.play('errands/rough'); }
  RP.on('crash', function (e) { var j = X.now; if (!j || !e || e.v !== K.car0() || !(e.dv > 1.8)) return; if (j.wish === 'soft') { j.care = Math.max(0, j.care - 0.07 * Math.min(6, e.dv)); } });
  // Nell, at the diner's door
  var door = 0;
  RP.sys.add('errands', { order: 84, clear: function () { X.now = null; hail = null; idle = 0; RP.Use.del('nell.job'); RP.Marks.del('errand'); RP.Marks.del('hail'); }, step: step, frame: function (dt) {
    if ((door -= dt) > 0) return; door = 0.6; var near = G.player && RP.Run.done('lunch-rush') && K.to('diner') < 60; if (near && !RP.Use.all['nell.job']) {
      var o = RP.PLACES.diner.door; RP.Use.add({ id: 'nell.job', at: { x: o[0], z: o[1] }, r: 2.6, label: 'Take a delivery for Nell', when: function (p) { return !X.now && !p.vehicle && free(); }, fn: function () { drop(); X.deliver(); } });
    } else if (!near) RP.Use.del('nell.job');
  } });
  RP.on('mission', function (id, st) { if (st !== 'done' || !RP.Phone) return; if (id === 'lunch-rush') RP.after(200, function () { RP.Phone.text('nell', 'There’s always something wants taking somewhere. Come to the door. Wear a jacket.'); }); if (id === 'wedding-cake') RP.after(200, function () { RP.Phone.text('odell', 'If you ever borrow a cab, people will get in it. That’s just what happens.'); }); });
})();
