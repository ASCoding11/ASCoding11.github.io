/*
 * Opinions about New York: whoever you're playing says something about a famous place when you go past it, in a mission or out of one, if it has been
 * quiet for a while and nobody is after you. Once a place for each of the two, kept in the save ('story'.sights); when all are said they begin again.
 * On a drive with nothing near, a word about the street itself (js/story/lines/ways.js), so what they name is always what the sign says.
 * The lines, and how to write them: js/story/lines/sights.js.
 */
(function () {
  'use strict';
  var T = RP.Talk, G = RP.G, QUIET = 13, LONG = 34, WAY = 20, NEAR = 125, ON_FOOT = 55, all = null, quiet = 0, tick = 0;
  function said() { var s = RP.part('story', { flags: {} }); return s.sights || (s.sights = {}); }
  function list() { if (!all) { all = []; for (var k in T.S) { var m = /^sights\/(\w+)-m$/.exec(k); if (m && RP.PLACES[m[1]] && T.S['sights/' + m[1] + '-j']) all.push(m[1]); } } return all; }
  // a mission's step with sights: false (or the whole mission) wants its silence
  function hush() { var r = RP.Run && RP.Run.cur || G.mission, st = r && r.def && r.def.steps[r.step]; return !!r && (r.def.sights === false || !!st && st.sights === false); }
  var X = RP.Story.sights = { list: list, next: function (p) {
    var w = p.who === 'mara' ? '-m' : '-j', far = p.vehicle ? NEAR : ON_FOOT, S = said(), best = null, bd = far, left = 0; list().forEach(function (n) { if (S[n + w]) return; left++; var o = RP.PLACES[n], d = Math.hypot(o.x - p.pos.x, o.z - p.pos.z); if (d < bd) { bd = d; best = n; } });
    if (!left) list().forEach(function (n) { delete S[n + w]; }); return best && best + w;
  } };
  // no place near, and a long drive in a mission: a word to nobody (js/story/lines/road.js)
  function road(p) { var w = p.who === 'mara' ? 'm' : 'j', S = said(), L = []; for (var i = 1; T.S['road/' + w + i]; i++) if (!S['road' + w + i]) L.push(i); if (!L.length) { for (i = 1; T.S['road/' + w + i]; i++) delete S['road' + w + i]; return; } i = L[Math.floor(Math.random() * L.length)]; S['road' + w + i] = 1; quiet = 0; T.play('road/' + w + i, { prio: 0 }); }
  // the street under the wheels, by its own sign, once it has been the same one for a little while (js/story/lines/ways.js)
  var on = '', since = 0, asked = false;
  X.key = function (name) { return String(name || '').replace(/^[EW] (?=\d|Houston)/, '').replace(/[^A-Za-z0-9]/g, '').toLowerCase(); };
  function way(p) {
    var y = p.pos.y || 0, k = X.key(RP.Roads.name(p.pos.x, p.pos.z, y)); if (k !== on) { on = k; since = quiet; return false; } if (quiet - since < 3) return false;
    k += p.who === 'mara' ? '-m' : '-j'; var S = said(); if (!T.S['ways/' + k] || S['way' + k]) return false; S['way' + k] = 1; quiet = 0; T.play('ways/' + k, { prio: 0 }); return true;
  }
  RP.sys.add('sights', { order: 86,
    clear: function () { asked = false; quiet = 0; tick = 0; on = ''; },
    step: function (dt) {
      var p = G.player; if (!p || !p.alive || G.over || G.loading || hush() || T.busy() || T.choice || RP.Story.locked || RP.Alert && RP.Alert.level > 0 || RP.Rooms && RP.Rooms.at && RP.Rooms.at(p.pos.x, p.pos.y || 0, p.pos.z)) { quiet = 0; return; }   // (nor indoors: nobody points at the street from a vault)
      quiet += dt; if (p.vehicle && !asked && quiet > 4) { asked = true; T.ready('ways'); T.ready('road'); }      // (their voices, a good while before the first word)
      if (quiet < QUIET || (tick -= dt) > 0) return; tick = 0.5; if (p.vehicle && Math.abs(p.vehicle.v || 0) < 3) return;
      if (Math.abs(p.pos.y || 0) > 12) return;                                    // (up a tower they've other things to think about)
      var k = RP.Story.sights.next(p); if (!k || !T.S['sights/' + k]) { if (p.vehicle && !p.vehicle.ty.water && !p.vehicle.ty.air && quiet > (RP.Run && RP.Run.cur ? WAY : WAY * 2) && way(p)) return; if (quiet > LONG && p.vehicle && RP.Run && RP.Run.cur) road(p); return; } said()[k] = 1; quiet = 0; T.play('sights/' + k, { prio: 0 });
    } });
})();
