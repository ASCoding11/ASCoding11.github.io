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
/* A roof to fight on (?ch=brawl&hero=..&st=..&team=clip|glow|hem&foe=hand,hand,heavy&all=1&boss=crake). */
(function () {
  'use strict';
  TL.Levels.brawl = function () {
    var q = new URLSearchParams(location.search), st = q.get('st') || 'brick', who = q.get('hero') || 'marlow', team = q.get('team') || 'clip', all = q.get('all'), boss = q.get('boss'), foes = (q.get('foe') || 'hand,hand,thrower,heavy').split(',');
    return { hero: who, people: (all ? ['marlow', 'dez', 'pip'] : [who]).concat(TL.Foes.need(team), boss ? [boss === 'giant' ? 'hembig' : boss] : []), atmos: st, build: function (L) { L.city = TL.City.build({ seed: 5, style: st }); L.root.add(L.city.root); TL.Street.build(L); },
      begin: function (L) { var r = TL.Kit.roof(0, 20, 20, 60, 8), p = TL.Kit.clearOn(r); TL.Kit.play(L, [{ at: function () { return p; }, team: all ? ['marlow', 'dez', 'pip'] : null, go: function* (K) { var ar = K.area(r); L.ar = ar; yield .5; if (boss) { var c = K.clearOn(r, r.x + r.hx, r.z); L.boss = TL.Machines[boss](c.x, c.y, c.z, { area: ar }); TL.Hud.boss(L.boss, boss); yield function () { return false; }; } while (true) yield* K.fight(ar, team, [foes]); } }]); },
      draw: function (dt) { TL.City.frame(TL.R.camera.position); TL.Street.frame(dt); TL.FX.rain = TL.R.atmos.rain; TL.Geo.u.uTime.value = TL.G.time; }, step: function (dt) { TL.Machines.step(dt); } };
  };
  TL.Levels.free = function () { var f = TL.freeRun || { who: 'dez', st: 'brick' }; return { hero: f.who, people: [f.who], atmos: f.st, build: function (L) { L.city = TL.City.build({ seed: 5, style: f.st }); L.root.add(L.city.root); TL.Street.build(L); }, begin: function (L) { var r = TL.Kit.roof(0, 20, 25, 60, 5), p = TL.Kit.clearOn(r); TL.Kit.play(L, [{ at: function () { return p; }, go: function* () { TL.Audio && TL.Audio.music(f.st); yield function () { return false; }; } }]); TL.Hud.tip('Run and jump, then hold {sprint} to swing', 7); }, draw: function (dt) { TL.City.frame(TL.R.camera.position); TL.Street.frame(dt); TL.FX.rain = TL.R.atmos.rain; TL.Geo.u.uTime.value = TL.G.time; } }; };
})();
