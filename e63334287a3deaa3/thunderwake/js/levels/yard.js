/* The practice yard: a field above the sea with something for every power to be tried on. Endless; nobody here is a story. */
(function () {
  'use strict';
  var T = THREE, M = TW.M, G = TW.G, K = TW.Kit; TW.Levels = TW.Levels || {};
  TW.Levels.yard = function () {
    var L = { id: 'yard', people: ['draug', 'draugb', 'jotun', 'jotunb'], atmos: 'yard', water: { level: 0, swell: .8, chop: .8 }, storm: true, bounds: { x0: -58, x1: 58, z0: -58, z1: 58 }, assets: function (p) { return K.load('yard', p).then(function (l) { L.lv = l; }); } }, wait = 0, n = 0;
    L.build = function () { K.use(L, L.lv); TW.W.buildNav(1); };
    L.begin = function () {
      var P = G.player = TW.Hero({}), s = K.spot('start'); P.place(s.x, null, s.z, s.yaw); TW.Cam.snap(s.yaw, -.08); P.hammer.n = 3; var I = TW.Storm.iron, prev = null; L.lv.data.extra.iron.forEach(function (p) { var o = { p: new T.Vector3(p[0], p[1], p[2]), r: .3, links: [] }; if (prev) { o.links.push(prev); prev.links.push(o); } prev = o; I.push(o); });
      if (!TW.test || /wave/.test(location.search)) TW.run(function* () { yield 2; TW.Hud.tip('{aim} throws. Look round while it flies. {aim} calls it back', 9); yield 6; while (true) { yield K.clear('w'); yield 2.5; var w = [[['draug', 6, -10], ['draug', -6, -11], ['draugb', 0, -15]], [['jotun', 4, -13], ['draug', -7, -9]], [['jotunb', -5, -14], ['jotunb', 6, -14], ['draug', 0, -10]], [['jotun', 0, -14], ['jotun', 9, -8], ['jotunb', -9, -9], ['draugb', 3, 12]]][n++ % 4]; K.wave(w, 'w'); } });
      TW.on('playerDown', down);
    };
    function down() { if (G.level === L) TW.Menu.fail(); } return L;
  };
})();
