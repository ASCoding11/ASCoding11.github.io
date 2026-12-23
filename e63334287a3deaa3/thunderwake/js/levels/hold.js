/*
 * The long night: hold the yard from dusk until dawn, twelve hours that take about a minute each, and then the night after that if you are still up.
 * Every hour has more of them and, from the fourth, something wrong with it (TWIST). After the third, sixth and ninth you borrow a rune until morning.
 * Best night in the save: TW.save.best.hold = { h: the hour reached, k: felled }. The map is the practice yard's.
 */
(function () {
  'use strict';
  var T = THREE, M = TW.M, G = TW.G, K = TW.Kit, F = TW.FX, V3 = T.Vector3; TW.Levels = TW.Levels || {};
  // the sky, from this hour on, its music and how much of the fighting is in that
  var SKY = [[1, 'honey', 'tide'], [3, 'drowned', 'fog'], [5, 'snow', 'fight', .1], [7, 'squall', 'fight', .7], [9, 'thunder', 'serpent', 1], [11, 'noon', 'thrym'], [12, 'noon', 'fight', 1]];
  // what one costs out of the hour's purse, from which hour it comes, how many of it at once
  var COST = { draug: [1, 1, 9], draugb: [1.2, 1, 9], jotun: [3.2, 2, 4], cask: [1.6, 3, 4], jotunb: [2.8, 3, 4], bull: [5.5, 4, 2], caller: [5, 6, 2] };
  var TWIST = {
    run: { t: 'They are in a hurry', D: { run: 1.3, walk: 1.5 } }, hide: { t: 'Thick hides, and more silver on them', hp: 1.4, worth: 1.6 }, casks: { t: 'Somebody has opened the cellar', more: 'cask' },
    sky: { t: 'The lightning is not looking where it falls', sky: true }, thirst: { t: 'A thirsty hammer: every blow feeds it twice', charge: true }, horns: { t: 'Horns, a lot of horns', more: 'bull' }, ice: { t: 'The antlers have come', more: 'caller' }
  };
  TW.Levels.hold = function () {
    var L = { id: 'hold', people: ['draug', 'draugb', 'jotun', 'jotunb'], atmos: 'honey', water: { level: 0, swell: .8, chop: .8 }, storm: true, bounds: { x0: -58, x1: 58, z0: -58, z1: 58 }, assets: function (p) { return K.load('yard', p).then(function (l) { L.lv = l; }); } }, off = [], hour = 0, felled = 0, silver0 = 0, over = false, twist = null, bolts = 0, P, order = [], s0;
    function on(n, f) { off.push(TW.on(n, f)); }
    L.build = function () { K.use(L, L.lv); TW.W.buildNav(1); };
    L.end = function () { off.forEach(function (f) { if (typeof f === 'function') f(); }); TW.Runes.giveBack(); if (TW.Front) TW.Front.clear(); };
    L.hour = function (n) { if (n) hour = n - 1; return hour; };
    L.step = function (dt) {
      if (twist && twist.sky && !P.dead && !over) { bolts -= dt; if (bolts < 0) { bolts = M.rnd(1.5, 2.6); var a = Math.random() * 6.283, r = Math.random() < .4 ? M.rnd(0, 2) : M.rnd(4, 13), p = P.pos.clone(); p.x += Math.sin(a) * r; p.z += Math.cos(a) * r; p.y = TW.W.ground(p.x, p.z, p.y + 2, .5).y; warn(p); } }
    };
    // lightning that says where first
    function warn(p) { F.ring(p.x, p.y + .06, p.z, 2.2, .3, 1.05, [.9, 1.6, 3], { a: .8 }); TW.run(function* () { for (var i = 0; i < 6; i++) { F.arcs(p.x, p.y + .2, p.z, 1.2, 1); yield .17; } if (over) return; TW.Storm.strike(p, { dmg: 60, k: .8, jumps: 0 }); if (!P.dead && Math.hypot(P.pos.x - p.x, P.pos.z - p.z) < 1.9) P.hurt(14, { kind: 'bolt', dir: new V3(0, 1, 0), at: P.cpos.clone(), from: p.clone() }); }, 'hold'); }
    function place() { // somewhere they can walk in from, not on top of anybody
      for (var i = 0; i < 30; i++) { var a = Math.random() * 6.283, r = M.rnd(17, 27), x = P.pos.x * .3 + Math.sin(a) * r, z = P.pos.z * .3 + Math.cos(a) * r; if (Math.abs(x) > 50 || Math.abs(z) > 50 || Math.hypot(x - P.pos.x, z - P.pos.z) < 11) continue; var h = TW.W.terrainH(x, z); if (h < .8) continue; var pt = TW.W.path(x, z, P.pos.x, P.pos.z, 9000, h); if (pt && pt.length) return [x, z]; }
      return [s0.x, s0.z + 14];
    }
    function add(k) {
      var q = place(), tw = twist || {}, grow = 1 + .035 * (hour - 1), o = { hp: (TW.Foes.KINDS[k].hp) * grow * (tw.hp || 1) }; if (/^jotun/.test(k) && hour > 4 && Math.random() < .35) o.shield = true; var D = TW.Foes.KINDS[k]; if (tw.D) { o.D = {}; for (var n in tw.D) o.D[n] = D[n] * tw.D[n]; } o.D = o.D || {}; o.D.worth = (D.worth || 1) * (tw.worth || 1) * .6;
      var m = K.wave([[k, q[0], q[1], o]], 'h')[0], y = m.pos.y; if (D.body === 'draug' || /^draug/.test(k)) F.puff(q[0], y + .3, q[1], 7, { s0: .5, s1: 2.6, speed: 2.4, a: .55, col: [.42, .52, .48] }); else { F.puff(q[0], y + .4, q[1], 8, { s0: .8, s1: 3.4, speed: 3, a: .5, col: [.72, .8, .86] }); F.chips(q[0], y + .2, q[1], 0, 1, 0, 14, [.6, .72, .82], { speed: 6 }); } return m;
    }
    function buy(n) { // what the hour brings, small ones first
      var purse = 4 + n * 2.4, l = [], had = {}, ks = Object.keys(COST).filter(function (k) { return COST[k][1] <= n; }), min = 1; if (twist && twist.more) { var c = twist.more, w = c === 'cask' ? 5 : 2; for (var i = 0; i < w; i++) { l.push(c); purse -= COST[c][0] * .7; had[c] = (had[c] || 0) + 1; } }
      while (purse >= min) { var k = ks[Math.floor(Math.pow(Math.random(), n > 6 ? .8 : 1.15) * ks.length)], q = COST[k]; if (q[0] > purse) { if (purse < 1.2) break; k = 'draug'; q = COST.draug; } else if ((had[k] || 0) >= q[2] + Math.floor(n / 6)) k = 'draug', q = COST.draug; had[k] = (had[k] || 0) + 1; purse -= q[0]; l.push(k); }
      return l.sort(function (a, b) { return COST[a][0] - COST[b][0] + (Math.random() - .5) * 5; });
    }
    function best() { var b = TW.save.best.hold, up = !b || hour > b.h || hour === b.h && felled > b.k; if (up) { TW.save.best.hold = { h: hour, k: felled }; TW.writeSave(); } return up; }
    function* borrow() {
      var l = []; TW.Runes.LIST.forEach(function (g) { g[1].forEach(function (r) { if (!TW.Runes.has(r[0]) && (!r[5] || TW.Runes.has(r[5]))) l.push(r); }); }); if (l.length < 2) { TW.Runes.give(30, P.cpos.clone()); return; } var a = l.splice(Math.floor(Math.random() * l.length), 1)[0], b = l[Math.floor(Math.random() * l.length)];
      TW.Hud.card(TW.T('Borrow a rune until morning'), '', 9); yield .3; TW.Hud.tip(TW.T(a[1]) + ': ' + TW.T(a[2]) + '<br>' + TW.T(b[1]) + ': ' + TW.T(b[2]), 14); var n = yield* K.choose(a[1], b[1], { sec: 14, or: 0 }), r = n ? b : a; TW.Hud.tip(null); TW.Runes.lend(r[0]); P.hammer.n = TW.TUNING.hammer.charges; TW.Storm.sip(P.cpos.clone().add(new V3(0, 1.5, 0))); TW.Audio.play('charged'); TW.Hud.toast(r[1], 2);
    }
    L.begin = function () {
      var cp = L.opts && L.opts.at; if (cp) hour = cp; P = G.player = TW.Hero({}); s0 = K.spot('start'); P.place(s0.x, null, s0.z, s0.yaw); TW.Cam.snap(s0.yaw, -.08); P.hammer.n = 2; silver0 = TW.save.silver; var I = TW.Storm.iron, prev = null; L.lv.data.extra.iron.forEach(function (p) { var o = { p: new V3(p[0], p[1], p[2]), r: .3, links: [] }; if (prev) { o.links.push(prev); prev.links.push(o); } prev = o; I.push(o); }); K.bank('vox');
      on('ko', function (f) { if (G.level === L && f && f.tag === 'h') felled++; }); on('hit', function (f, d, h) { if (twist && twist.charge && h && /strike|heavy|punch/.test(h.kind) && P.earn) P.earn(0, d); });
      on('playerDown', function () { if (G.level !== L || over) return; over = true; var up = best(); TW.Menu.over({ h: hour, k: felled, s: TW.save.silver - silver0, best: up }); });
      if (TW.test && !/hold/.test(location.search)) return; TW.run(night, 'hold');
    };
    function* night() {
      yield 1.2; TW.Hud.card('The long night', 'Twelve hours until dawn', 4.5); yield 3.6;
      while (true) {
        hour++; var h = (hour - 1) % 12 + 1, lap = Math.floor((hour - 1) / 12), s = null, i, l, q; SKY.forEach(function (e) { if (e[0] === h) s = e; }); if (s) { if (hour > 1) { var fd = TW.fade(1, .5); yield .55; TW.R.setAtmos(s[1]); if (TW.Front) TW.Front.set(/thunder|squall/.test(s[1]) ? 1 : 0, true); TW.fade(0, .8); } K.music(s[2], 1.2); TW.Audio.heat && TW.Audio.heat(s[3] || 0); K.amb(s[1] === 'thunder' || s[1] === 'squall' || s[1] === 'noon' ? { amWind: .4, amStorm: .3 } : { amWind: .2 }); }
        twist = null; if (hour > 3) { if (!order.length) { order = Object.keys(TWIST).filter(function (k) { return !(k === 'ice' && hour < 6); }); order.sort(function () { return Math.random() - .5; }); } if (h % 2 === 0 || lap) twist = TWIST[order.pop()]; } bolts = 2.5;
        TW.Hud.card(TW.T('Hour {n}', { n: hour }), twist ? twist.t : '', 3.2); TW.Audio.play('horn', { vol: .35 }); yield 1.6; q = buy(hour); l = q.length; var room = Math.min(TW.R.q.small ? 6 : 8, 3 + Math.floor(hour * .7)), total = l;
        while (q.length || TW.Foes.alive('h')) { var a = TW.Foes.alive('h'); TW.Hud.goal(TW.T('Hour {n}', { n: hour }), { n: total - q.length - a, of: total }); if (q.length && a < room) { add(q.shift()); yield M.rnd(.5, 1.4); } else yield .25; }
        TW.Hud.goal(null); best(); TW.slow(.35, .5); P.hp = Math.min(P.hpMax, P.hp + P.hpMax * .3); TW.Runes.give(4 + hour * 2, P.cpos.clone().add(new V3(0, 1, 0))); yield 1.8;
        if (h === 12) { TW.fade(1, .8); yield .9; twist = null; TW.R.setAtmos('after'); if (TW.Front) TW.Front.clear(); TW.fade(0, 1.6); K.music('after', 1); K.amb({ amWind: .15 }); TW.Hud.card('Dawn', 'You held it all night', 6); TW.Runes.give(60, P.cpos.clone().add(new V3(0, 1, 0))); P.hp = P.hpMax; yield 9; TW.Hud.card('', 'And here comes the next one', 3); yield 3; }
        else if (h % 3 === 0) { yield* borrow(); yield 1.4; }
      }
    }
    return L;
  };
})();
