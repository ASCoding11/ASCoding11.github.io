/* The practice yard: a field above the sea with something for every power to be tried on. Endless; nobody here is a story. */
(function () {
  'use strict';
  var T = THREE, M = TW.M, G = TW.G, K = TW.Kit; TW.Levels = TW.Levels || {};
  TW.Levels.yard = function () {
    var L = { id: 'yard', people: ['draug', 'draugb', 'jotun', 'jotunb'], atmos: 'yard', water: { level: 0, swell: .8, chop: .8 }, storm: true, bounds: { x0: -58, x1: 58, z0: -58, z1: 58 }, assets: function (p) { return K.load('yard', p).then(function (l) { L.lv = l; }); } };
    L.build = function () { K.use(L, L.lv); K.yardNav(L.root); };
    var LESSONS = [
      ['{aim} throws. Look round while it flies. {aim} calls it back', [['draug', 6, -10], ['draug', -6, -11], ['draugb', 0, -15]]],
      ['Keep the strike held: an upswing that throws them into the air', [['jotun', 4, -13], ['draug', -7, -9], ['draug', 0, -12]]],
      ['Hold {aim} until it glows, then let go: it nails a big one to the spot', [['jotunb', -5, -14], ['jotunb', 6, -14], ['draug', 0, -10]]],
      ['Dodge. At the very last moment, time slows and the hammer drinks', [['jotun', 0, -14], ['bull', 9, -10]]],
      ['{slam} brings the ground up. Shields drop. From a jump it is bigger', [['jotun', 0, -14, { shield: true }], ['jotun', 9, -8, { shield: true }], ['jotunb', -9, -9, { shield: true }]]],
      ['Beside a giant on its knees: finish it', [['jotun', 3, -12], ['jotunb', -4, -12]]],
      ['The one with the antlers brings up the ice, and looks after the others. Go for it first', [['caller', 2, -18], ['jotun', 6, -11], ['jotunb', -6, -11]]],
      ['Whatever is in that barrel goes off. Hit it while it is still among them', [['cask', 0, -16], ['draug', 2, -14], ['draug', -2, -14], ['draugb', 0, -13], ['cask', 9, -12]]]
    ];
    L.begin = function () {
      var P = G.player = TW.Hero({}), s = K.spot('start'); P.place(s.x, null, s.z, s.yaw); TW.Cam.snap(s.yaw, -.08); P.hammer.n = 3; var I = TW.Storm.iron, prev = null; L.lv.data.extra.iron.forEach(function (p) { var o = { p: new T.Vector3(p[0], p[1], p[2]), r: .3, links: [] }; if (prev) { o.links.push(prev); prev.links.push(o); } prev = o; I.push(o); });
      if (!TW.test || /wave/.test(location.search)) TW.run(function* () { // one move at a time, against whoever it is good for
        yield 2; for (var n = 0; ; n++) { var q = LESSONS[n % LESSONS.length]; TW.Hud.tip(q[0], 13); yield n ? 1.2 : 5; K.wave(q[1].map(function (e) { return [e[0], e[1], e[2], Object.assign({}, e[3], { D: { worth: .2 } })]; }), 'w'); /* practice pays little */ yield K.clear('w'); yield 2.4; }
      });
      TW.on('playerDown', down);
    };
    function down() { if (G.level === L) TW.Menu.fail(); } return L;
  };
})();
