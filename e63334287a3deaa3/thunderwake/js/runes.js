/*
 * What is earned and what it buys (TW.Runes): silver from the beaten, from chests and carved stones; runes cut with it; and the things that
 * lie off the path (TW.Finds). Kept in the save: { silver, runes: {id: 1}, finds: {id: 1} }.
 *
 *   TW.Runes.has('skip')   TW.Runes.give(n, from: Vector3)   TW.Runes.page(back)   (the menu's page)
 *   TW.Finds.put('c1a', 'stone' | 'chest', x, z, yaw, { y, n: silver })     a stone's words are TW.Finds.VERSE[id]
 *   Every number a rune changes is one in TW.TUNING: they are worked out again from the plain ones when a chapter starts or a rune is cut.
 */
(function () {
  'use strict';
  var T = THREE, M = TW.M, G = TW.G, F = TW.FX, V3 = T.Vector3, N = TW.Runes = {}, D = TW.Finds = { here: [] }, base = null, motes = [], v0 = new V3(), v1 = new V3(); N.show = 0;
  function A(n, o) { if (TW.Audio) TW.Audio.play(n, o); }
  // id, name, what it does, price, how its sign is cut (strokes in a box 10 wide, 16 high)
  N.LIST = [
    ['The hammer', [
      ['skip', 'Second guest', 'A thrown hammer goes on from the first one it hits to another near by.', 90, 'M3 1V15M3 2L8 5V9'],
      ['home', 'Rough homecoming', 'The hammer hits much harder on its way back, and knocks giants down.', 130, 'M5 1V15M1 5L5 1L9 5'],
      ['crack', 'Groundbreaker', 'The third blow and the held blow split the ground and shake everyone near.', 170, 'M2 1V15M2 1L8 6L2 11'],
      ['quick', 'Quick shoulder', 'Full draw in half the time, and a pinned giant stays pinned longer.', 110, 'M3 1V15M3 6L8 1M3 12L8 7']]],
    ['The storm', [
      ['long', 'Long lightning', 'Lightning jumps to more of them, and further.', 90, 'M8 1L2 6L8 10L2 15'],
      ['spark', 'Fourth spark', 'Room for one more bolt.', 150, 'M5 1V15M1 11L9 5'],
      ['pull', 'The eye of it', 'The whirl drags them in from all round, and lasts half as long again.', 130, 'M1 1L9 15M9 1L1 15'],
      ['after', 'Following thunder', 'Slip a blow at the last moment and lightning answers it, for nothing.', 170, 'M2 1V15M8 1V15M2 5L8 9']]],
    ['The body', [
      ['back', 'Broad back', 'A quarter more health.', 80, 'M3 1V15M3 4L8 8L3 12'],
      ['back2', 'Broader back', 'Another quarter.', 160, 'M2 1V15M2 1L8 4L2 8L8 12L2 15', 'back'],
      ['wind', 'Second wind', 'Finishing a giant heals twice as much, and so does every one you fell.', 120, 'M5 1V15M1 8L5 4L9 8'],
      ['feet', "Goat's feet", 'Dodge again at once, and stay out of reach longer.', 110, 'M8 1L2 8L8 15'],
      ['belt', 'Tighter belt', 'The belt lasts half as long again.', 170, 'M1 4L9 12M9 4L1 12M5 1V15']]]
  ]; var BY = {}; N.LIST.forEach(function (g) { g[1].forEach(function (r) { BY[r[0]] = r; }); });
  N.lent = {};   // runes borrowed for one night (js/levels/hold.js)
  N.has = function (id) { return !!(TW.save.runes[id] || N.lent[id]); }; N.owns = function (id) { return !!TW.save.runes[id]; }; N.by = function (id) { return BY[id]; };
  N.lend = function (id) { N.lent[id] = 1; settle(); }; N.giveBack = function () { N.lent = {}; apply(); };
  function apply() {
    var U = TW.TUNING, h = U.hammer, b = U.hero; if (!base) base = JSON.parse(JSON.stringify(U)); var B = base.hammer, C = base.hero, r = Object.assign({}, TW.save.runes, N.lent);
    h.backDmg = B.backDmg * (r.home ? 1.7 : 1); h.draw = B.draw * (r.quick ? .5 : 1); h.pin = B.pin * (r.quick ? 1.7 : 1); h.jumps = B.jumps + (r.long ? 3 : 0); h.jumpLen = B.jumpLen * (r.long ? 1.4 : 1); h.charges = B.charges + (r.spark ? 1 : 0); h.whirlT = B.whirlT * (r.pull ? 1.5 : 1);
    b.hp = C.hp * (1 + (r.back ? .25 : 0) + (r.back2 ? .25 : 0)); b.dodgeCool = r.feet ? .02 : C.dodgeCool; b.dodgeSafe = C.dodgeSafe * (r.feet ? 1.4 : 1); U.belt.t = base.belt.t * (r.belt ? 1.5 : 1);
  } N.apply = apply; apply();
  function settle() { apply(); var P = G.player; if (P) { var k = P.hp / P.hpMax; if (P.hpMax < TW.TUNING.hero.hp && !P.hpOwn) { P.hpMax = TW.TUNING.hero.hp; P.hp = P.hpMax * k; } } }
  N.cut = function (id) { var r = BY[id]; if (!r || N.owns(id) || TW.save.silver < r[3] || r[5] && !N.owns(r[5])) return false; TW.save.silver -= r[3]; TW.save.runes[id] = 1; settle(); TW.writeSave(); A('charged'); A('hamStone', { vol: .7 }); return true; };
  N.can = function () { return N.LIST.some(function (g) { return g[1].some(function (r) { return !N.owns(r[0]) && TW.save.silver >= r[3] && (!r[5] || N.owns(r[5])); }); }); };

  // ------------------------------------------------------------------ silver: it scatters, and comes to him
  var WORTH = { draug: 4, draugb: 5, jotun: 13, jotunb: 11 };
  N.give = function (n, from) {
    if (!(n > 0)) return; TW.save.silver += Math.round(n); N.show = 5; if (!from) { A('silver', { vol: .5 }); return; } var k = M.clamp(Math.round(n / 3), 2, 12); for (var i = 0; i < k; i++) { var a = Math.random() * 6.283, s = M.rnd(1.2, 3.4); motes.push({ p: from.clone(), v: new V3(Math.sin(a) * s, M.rnd(2.5, 5), Math.cos(a) * s), t: -M.rnd(0, .25), y: from.y - 1.2 }); }
  };
  TW.on('ko', function (f, h) { if (!f || f.friend || f.o && f.o.silver === 0 || G.cine || typeof f.kind !== 'string') return; var w = f.o && f.o.silver || (WORTH[f.body || f.kind] || 0) * (f.D && f.D.worth || 1) * (h && h.kind === 'finish' ? 1.5 : 1); if (w) N.give(w, f.c); });
  TW.on('smashed', function (b) { if (b && /cask|chest|basket|tub|pot|keg/.test(b.kind || '') && Math.random() < .4) N.give(M.rnd(2, 5) | 0, new V3(b.x, (b.y0 + b.y1) / 2, b.z)); });
  TW.on('drawn', function (real) { if (N.show > 0) N.show -= real; });
  TW.on('ribbons', function (dt) {
    var P = G.player; dt = dt || 0; if (!motes.length || !P) return; for (var i = motes.length - 1; i >= 0; i--) {
      var m = motes[i]; m.t += dt; if (m.t < 0) continue; if (m.t < .45) { m.v.y -= 14 * dt; m.p.addScaledVector(m.v, dt); if (m.p.y < m.y + .1) { m.p.y = m.y + .1; m.v.y *= -.4; } } else { v0.subVectors(P.cpos, m.p); var L = v0.length(); if (L < .5 || m.t > 3) { motes.splice(i, 1); if (m.t < 3) { A('silver', { vol: .28, rate: M.rnd(.95, 1.25) }); } continue; } m.v.lerp(v0.multiplyScalar((9 + m.t * 9) / L), 1 - Math.exp(-7 * dt)); m.p.addScaledVector(m.v, dt); }
      v1.copy(m.p).addScaledVector(m.v, -.03); F.line(v1, m.p, .03, [2.2, 2.3, 2.5], .8, 2); F.glow(m.p.x, m.p.y, m.p.z, .16, [.8, .85, 1], .04, 1);
    }
  });

  // ------------------------------------------------------------------ the page in the menu
  function el(t, c, h) { var e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; } function tx(s, v) { return TW.T(s, v).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
  N.sign = function (p) { return '<svg viewBox="-1 -1 12 18" aria-hidden="true"><path d="' + p + '"/></svg>'; };
  N.page = function (back) {
    var b = el('div', 'pane runes'), keep = null; function draw() {
      b.innerHTML = ''; b.appendChild(el('h2', '', tx('Runes'))); b.appendChild(el('p', 'purse', '<i></i><b>' + TW.save.silver + '</b> ' + tx('silver'))); var w = el('div', 'cols'); N.LIST.forEach(function (g) {
        var c = el('section', '', '<h3>' + tx(g[0]) + '</h3>'); g[1].forEach(function (r) { var own = N.owns(r[0]), shut = r[5] && !N.owns(r[5]), poor = TW.save.silver < r[3], x = el('button', 'rune' + (own ? ' own' : poor || shut ? ' poor' : ''), N.sign(r[4]) + '<span><b>' + tx(r[1]) + '</b><em>' + tx(r[2]) + '</em></span><u>' + (own ? tx('Cut') : shut ? '&ndash;' : r[3]) + '</u>'); x.type = 'button'; x.setAttribute('aria-disabled', own || poor || shut ? 'true' : 'false'); x.addEventListener('click', function () { if (own) return; if (!N.cut(r[0])) { A('empty', { vol: .6 }); return; } keep = r[0]; draw(); }); x.dataset.id = r[0]; c.appendChild(x); }); w.appendChild(c);
      }); b.appendChild(w); var x = el('button', 'back', '<span>' + tx('Back') + '</span>'); x.type = 'button'; x.addEventListener('click', back); b.appendChild(x); if (keep) { var q = b.querySelector('[data-id="' + keep + '"]'); if (q) q.focus({ preventScroll: true }); }
    } draw(); TW.Menu.put('runes', b, back);
  };
  N.stones = function (back) {
    var b = el('div', 'pane stones'), ids = Object.keys(D.VERSE), n = ids.filter(function (i) { return TW.save.finds[i]; }).length; b.appendChild(el('h2', '', tx('Carved stones'))); b.appendChild(el('p', 'now', tx('{n} of {of} found', { n: n, of: ids.length }))); var l = el('div', 'verses'); ids.forEach(function (i) { var got = TW.save.finds[i], c = +i.charAt(1); l.appendChild(el('blockquote', got ? '' : 'no', got ? tx(D.VERSE[i]).replace(/\n/g, '<br>') + '<small>' + tx(TW.Menu.CH[c][0]) + '</small>' : '<small>' + tx('Still standing somewhere in “{ch}”.', { ch: TW.T(TW.Menu.CH[c][0]) }) + '</small>')); }); b.appendChild(l); var x = el('button', 'back', '<span>' + tx('Back') + '</span>'); x.type = 'button'; x.addEventListener('click', back); b.appendChild(x); TW.Menu.put('stones', b, back);
  };

  // ------------------------------------------------------------------ things to find
  D.VERSE = {
    c1a: 'The hall was full and the horns went round.\nThe loudest man counted nobody.\nThe quiet one counted the shields.',
    c1b: 'A good axe wants a whetstone.\nA good arm wants something worth doing.\nBoth go dull on boasting.',
    c1c: 'I raised this for my brother, who went out on the ice.\nHe said he would be back by supper.\nI still set the bowl.',
    c2a: 'Cattle die, kin die, boats rot on the slip.\nThe one who shared the last fish\nis still talked about.',
    c2b: 'The sea keeps what it likes and gives back what it does not.\nIt gave back my hat.',
    c2c: 'Row with the one in front of you.\nNobody ever crossed a fjord\nby pulling hardest.',
    c3a: 'Eat before you go visiting.\nThe hungry guest looks greedy\nand the greedy guest looks hungry.',
    c3b: 'Frost built this house and frost will want it back.\nWipe your feet.',
    c3c: 'She asked for gold and he brought gold.\nShe asked for silence\nand he told her all about it.',
    c4a: 'Two goats, one cart.\nThey have been arguing since the world was made\nand have never once been late.',
    c4b: 'Whoever finds this has come too far north.\nSo had I. The view is good.',
    c4c: 'Let a sleeping thing sleep.\nIt has had a longer day than you.',
    c5a: 'The ash shook, and the fish swam where the eagles nest.\nThen it was over, and somebody had to sweep.',
    c5b: 'He walked nine steps.\nNobody writes down who walked behind him\nin case he fell.',
    c5c: 'Bright was the morning after.\nThey found the game pieces in the grass\nand could not remember whose turn it was.'
  };
  D.put = function (id, kind, x, z, yaw, o) {
    o = o || {}; var y = o.y != null ? o.y : TW.W.ground(x, z, TW.W.terrainH(x, z) + 1, .4).y, had = !!TW.save.finds[id], g = new T.Group(), n = o.n || (kind === 'stone' ? 40 : 60), f = { id: id, kind: kind, had: had, pos: new V3(x, y, z), g: g }; D.here.push(f); g.position.set(x, y, z); g.rotation.y = yaw || 0;
    if (kind === 'stone') { g.add(TW.Props.make('vstone')); TW.W.addBox({ x: x, z: z, y0: y, y1: y + 1.4, hx: .34, hz: .2, yaw: yaw || 0, mat: 'stone', kind: 'vstone' }); }
    else { g.add(TW.Props.make('vchest')); f.lid = TW.Props.make('vlid'); f.lid.position.set(0, .36, -.23); if (had) f.lid.rotation.x = -1.9; g.add(f.lid); TW.W.addBox({ x: x, z: z, y0: y, y1: y + .5, hx: .42, hz: .24, yaw: yaw || 0, mat: 'wood', kind: 'vchest' }); }
    TW.R.scene.add(g); g.traverse(function (q) { q.matrixAutoUpdate = true; });
    if (kind === 'chest' && had) return f; f.use = TW.Use.add({ pos: new V3(x, y + .8, z), r: 2.1, h: 2.4, label: kind === 'stone' ? 'Read the stone' : 'Open the chest', hold: kind === 'stone' ? 0 : .5, once: kind !== 'stone', when: function () { return !G.cine && !(G.player && G.player.S && G.player.S.fightT > 0 && TW.Foes.alive()); }, act: function () { open(f, n); } }); return f;
  };
  D.got = function (id, pos) { open({ id: id, kind: 'stone', pos: pos }, 40); };   /* one that was read in passing (the flight) */
  function open(f, n) {
    var first = !TW.save.finds[f.id]; TW.save.finds[f.id] = 1; if (f.kind === 'stone') { TW.Hud.verse(D.VERSE[f.id]); A('hamStone', { vol: .4 }); } else { f.t = 0; A('hamWood'); A('silver'); }
    if (first) { N.give(n, f.pos.clone().setY(f.pos.y + (f.kind === 'stone' ? 1.2 : .6))); if (f.kind === 'stone') TW.Hud.toast('A carved stone', 1); } TW.writeSave(); TW.emit('found', f);
  }
  D.count = function (ch) { var a = 0, b = 0; for (var k in D.VERSE) if (+k.charAt(1) === ch) { b++; if (TW.save.finds[k]) a++; } return [a, b]; };
  D.clear = function () { D.here.forEach(function (f) { if (f.g.parent) f.g.parent.remove(f.g); }); D.here.length = 0; motes.length = 0; };
  TW.on('drawn', function (real) { for (var i = 0; i < D.here.length; i++) { var f = D.here[i]; if (f.t != null && f.t < 1) { f.t = Math.min(1, f.t + real / .5); f.lid.rotation.x = -1.9 * M.back(f.t); } if (!TW.save.finds[f.id] && !G.cine) { var d = f.pos.distanceTo(TW.R.camera.position); if (d < 45 && Math.random() < real * 5) F.p({ x: f.pos.x + M.rnd(-.4, .4), y: f.pos.y + M.rnd(.2, 1.3), z: f.pos.z + M.rnd(-.4, .4), vx: 0, vy: M.rnd(.3, .8), vz: 0, life: 1.3, s0: .03, s1: .01, r: f.kind === 'stone' ? .8 : 2.4, g: f.kind === 'stone' ? 1.8 : 1.7, b: f.kind === 'stone' ? 3 : .7, tile: F.TILE.EMBER || 0, grav: -.2 }); } } });
})();
