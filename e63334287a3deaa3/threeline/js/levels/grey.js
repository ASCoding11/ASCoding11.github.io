/* The test city: nothing to do but move (?ch=grey, &st=brick|neon|glass|grey, &hero=marlow|dez|pip). */
(function () {
  'use strict'; TL.Levels = TL.Levels || {};
  TL.Levels.grey = function () {
    var q = new URLSearchParams(location.search), st = q.get('st') || 'grey', who = q.get('hero') || 'dez';
    return { people: [q.get('skin') || who], atmos: st, build: function (L) { var C = TL.City.build({ seed: 5, style: st }); L.root.add(C.root); },
      begin: function () { var H = TL.Hero(who, { skin: q.get('skin') || who }); H.play(true); var r = TL.City.roofs(0, 20, 200, 25, 60)[0]; H.place(r.x, r.y, r.z, 0); }, draw: function (dt) { TL.City.frame(TL.R.camera.position); TL.FX.rain = TL.R.atmos.rain; TL.Geo.u.uTime.value = TL.G.time; } };
  };
  // the cast, side by side (?ch=cast&who=a,b,c&st=brick): for tests/people.js
  TL.Levels.cast = function () {
    var q = new URLSearchParams(location.search), st = q.get('st') || 'grey', who = (q.get('who') || 'marlow,dez,pip').split(',');
    return { people: who, atmos: st, build: function (L) { L.root.add(TL.City.build({ seed: 5, style: st }).root); }, begin: function (L) { var r = TL.City.roofs(0, 20, 200, 25, 60)[0]; r.y += 16; L.at = r; L.cast = [];
      who.forEach(function (n, i) { [0, Math.PI / 2, Math.PI].forEach(function (y, k) { var a = TL.Chars.spawn(n, {}); TL.R.scene.add(a.root); a.root.position.set(r.x + (i * 3 + k) * -.95 + who.length * 1.4 - .9, r.y, r.z); a.root.rotation.y = y + .25; L.cast.push(a); }); }); },
      draw: function (dt) { var r = this.at, c = TL.R.camera; TL.City.frame(c.position); this.cast.forEach(function (a) { a.drive({ speed: 0, dir: 0, strafe: 0, ready: 0, stealth: 0, sprint: 0, turnRate: 0, accel: 0 }); a.update(dt || 1 / 60); }); c.position.set(r.x, r.y + 1.15, r.z + (this.back || 6.4)); c.fov = 24; c.lookAt(r.x, r.y + .95, r.z); c.updateProjectionMatrix(); c.updateMatrixWorld(); }, end: function () { this.cast.forEach(function (a) { a.dispose(); }); } };
  };
})();
