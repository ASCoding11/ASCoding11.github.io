/* The test city: nothing to do but move (?ch=grey, &st=brick|neon|glass|grey, &hero=marlow|dez|pip). */
(function () {
  'use strict'; TL.Levels = TL.Levels || {};
  TL.Levels.grey = function () {
    var q = new URLSearchParams(location.search), st = q.get('st') || 'grey', who = q.get('hero') || 'dez';
    return { people: [q.get('skin') || 'kitsuit'], atmos: st, build: function (L) { var C = TL.City.build({ seed: 5, style: st }); L.root.add(C.root); },
      begin: function () { var H = TL.Hero(who, { skin: q.get('skin') || 'kitsuit' }); H.play(true); var r = TL.City.roofs(0, 20, 200, 25, 60)[0]; H.place(r.x, r.y, r.z, 0); }, draw: function (dt) { TL.City.frame(TL.R.camera.position); TL.FX.rain = TL.R.atmos.rain; TL.Geo.u.uTime.value = TL.G.time; } };
  };
})();
