/*
 * "Where am I?" (RP.Here): the city says its own names, once, small and quiet, so that you come to know it.
 *   a neighborhood   the first time you have been in it for a moment
 *   a known place    the first time you stand before it (or roll by slowly) and look at it: the places of the map (js/atlas.js)
 * Once each from one start of the game to the next. Never over talk, a mission's card, a fight or a chase. Settings, Screen: "Names of places".
 *   the ways out    the four bridges and the four tunnels are shut: said as you drive up, again at the fence, and by the officer there if you walk or roll up to them.
 *                   Every time you come, also in a chase and with the names switched off: it is where the road ends
 *   RP.Here.said   what has been said: { 'd:SoHo': 1, 'p:flatiron': 1 }     RP.Here.on   what stands there now, or ''
 */
(function () {
  'use strict';
  var G = RP.G, t = RP.t, N = RP.Here = { said: {}, on: '' }, el = null, up = 0, rest = 0, look = 0, eye = null, eyeT = 0, zone = '', zoneT = 0;
  // one line for each neighborhood (Spanish: js/es/screens.js)
  var LINE = {
    'Central Park': 'All of it was built by hand, even the rocks that look wild.', 'Upper West Side': 'Books, bagels and brownstones between two parks.', 'East Harlem': 'El Barrio. Murals, music and the best food uptown.', 'Upper East Side': 'Doormen, museums and very small dogs.',
    'Hudson Yards': 'A glass town on top of a train yard.', "Hell's Kitchen": 'Nobody agrees on where the name came from. Everybody eats here.', 'Theater District': 'At eight the curtains go up. At seven the cabs give up.', 'Midtown East': 'Offices up to the clouds, and nobody walks slowly.', 'Midtown': 'The city other people mean when they say New York.',
    'Garment District': 'Racks of dresses still cross the street here on foot.', 'Murray Hill': 'Quiet streets, five minutes from all the noise.', 'Midtown South': 'Everybody looks up here. That gives the visitors away.', 'Meatpacking District': 'First meat, then night clubs, now handbags.', 'Chelsea': 'Two hundred galleries where the garages were.', 'Kips Bay': 'There was a bay once. They filled it in.',
    'Flatiron District': 'Where Broadway cuts across Fifth and leaves a slice.', 'Gramercy': 'It has a park, and you need a key.', 'West Village': 'The street grid gives up here. So will you.', 'Greenwich Village': 'Poets, chess and folk songs, now at a higher rent.', 'Alphabet City': 'Avenues A to D. After D comes the river.', 'East Village': 'Punk, pierogi and a dumpling at any hour.',
    'Hudson Square': 'Printers worked here. The floors could hold anything.', 'SoHo': 'South of Houston. Say it like a local: how-ston.', 'Nolita': 'North of Little Italy. Somebody needed a name to sell flats.', 'Little Italy': 'Smaller every year, and louder for it.', 'Chinatown': 'Fish on ice, gold in windows and no wide sidewalks.', 'Tribeca': 'The triangle below Canal. Warehouses with movie stars inside.',
    'Civic Center': 'Judges, clerks and people waiting for both.', 'Two Bridges': 'Two bridges overhead, one never quiet.', 'Lower East Side': 'Half the country has a grandmother from here.', 'The Battery': 'Named for the cannons. The gulls took over.', 'Battery Park City': 'New land. Ships used to dock where people now jog.', 'Seaport': 'Tall ships came in right to the end of the street.', 'Financial District': 'The oldest streets, the tallest money.', 'Roosevelt Island': 'Two miles long and one street wide.'
  };
  N.LINE = LINE;
  function busy() {
    var p = G.player, H = RP.HUD; return !p || !p.alive || G.over || rest > 0 || H.cardT > 0 || H.lineNow || H.subs.length || RP.Alert.level > 0 || RP.Police && RP.Police.level > 0 || RP.Hints && RP.Hints.cur;
  }
  // a line that wraps leaves its box as wide as it may be, and the empty half lay over your legs on a phone: the box is as wide as the longest line
  function tight() {
    var e = el.children[1], r = document.createRange(), L, i, l = 1e9, h = 0; e.style.width = ''; if (!e.textContent) return; r.selectNodeContents(e); L = r.getClientRects();
    for (i = 0; i < L.length; i++) { l = Math.min(l, L[i].left); h = Math.max(h, L[i].right); } if (L.length > 1 && h > l) e.style.width = Math.ceil((h - l) * el.offsetWidth / (el.getBoundingClientRect().width || 1)) + 1 + 'px';
  }
  // the box with the next turn stands above the small map: in a low window the card steps up, clear of it, and where there is no room above, to its right
  function fit() {
    var w = document.getElementById('way'), s = el.style; if (s.top) s.top = s.left = ''; if (RP.touch || !w || !w.classList.contains('on')) return;
    var a = el.getBoundingClientRect(), b = w.getBoundingClientRect(), z = b.width / (w.offsetWidth || 1) || 1; if (a.bottom < b.top - 5 || a.left > b.right || a.right < b.left || a.top > b.bottom) return;
    var o = document.getElementById('objective'), over = o && o.classList.contains('on') ? o.getBoundingClientRect().bottom : 0, up = b.top - 10 - a.height, base = el.offsetParent ? el.offsetParent.getBoundingClientRect() : { left: 0, top: 0 };
    if (up > over + 8) s.top = (up - base.top) / z + 'px'; else { s.left = (b.right + 14 - base.left) / z + 'px'; s.top = (b.bottom - a.height - base.top) / z + 'px'; }
  }
  function say(key, name, line) {
    N.said[key] = 1; N.on = name; el.children[0].textContent = name; el.children[1].textContent = line || ''; el.classList.add('on'); up = 4.6 + Math.min(2.4, (line || '').length / 40); rest = up + 7; RP.emit('here', key); tight(); fit();
  }
  N.say = say;
  function hush() { up = 0; N.on = ''; if (el) el.classList.remove('on'); }
  // ---- the ways off the island. told: how much has been said on this visit (1 on the way up, 2 at the fence, 3 by the officer)
  var MOUTH = { holland: 'Holland Tunnel', lincoln: 'Lincoln Tunnel', midtown: 'Midtown Tunnel', battery: 'Battery Tunnel' }, told = {}, turn = 0;
  var OFFICER = ['Bridge is closed. Best view in town, though. Then back the way you came.', 'Sorry, nobody gets across. You can turn around right here.', 'Closed until the engineers are happy. They are never happy. Turn around, please.'];
  function shut(p) {
    var H = RP.HUD, S = RP.Sets, C = RP.Roads.cuts || [], v = p.vehicle, a = v ? v.pos : p.pos, sp = v ? Math.hypot(v.vx, v.vz) : 0, i, k, o, l; if (!S || !p.alive || v && v.ty.air || H.cardT > 0) return;
    for (i = 0; i < C.length; i++) {
      var ramp = S.get('shut' + i + 'up'), hw = C[i].hw + 1; o = S.get('shut' + i); if (!o || !ramp) continue; k = 'shut' + i;
      l = S.local(o, a.x, a.z); if (Math.abs(l[0]) < hw && l[1] > -42 - sp * 2.5 && l[1] < 3 && a.y > o.y - 8 && a.y < o.y + 14) {
        if ((told[k] || 0) < 2) { told[k] = 2; say('x:' + k, t('The bridge is closed here'), t('Turn around: Manhattan is behind you.')); }
        else if (told[k] === 2 && up <= 0 && l[1] > -24 && sp < 3 && !(RP.Police && RP.Police.level) && !RP.Alert.level && !H.lineNow && !H.subs.length) { told[k] = 3; RP.emit('sub', t('Officer: ') + t(OFFICER[turn++ % OFFICER.length]), 4.5); }
        return;
      }
      l = S.local(ramp, a.x, a.z); if (Math.abs(l[0]) < hw && l[1] > 0 && l[1] < 110 && a.y > ramp.y - 1 && a.y < ramp.y + 9) { if (!told[k]) { told[k] = 1; say('x:' + k, t(C[i].name), t('Closed halfway across. Go up for the view, then turn around.')); } return; }
      if (told[k] && a.y < 6 && Math.hypot(l[0], l[1]) > 350) told[k] = 0;
    }
    // on the water: the middle of the river, under the bridges and between them
    var ov = RP.Roads.over ? RP.Roads.over(a.x, a.z) : -999; if (ov < -180) told.river = 0; else if (a.y < 4 && (p.state === 'swim' || v && v.ty.water)) { if (ov > -45 - sp * 2.5 && !told.river) { told.river = 1; say('x:river', t('The middle of the river'), t('The current turns everybody back here. Manhattan is behind you.')); } }
    for (k in MOUTH) { if (!(o = S.get(k))) continue; l = S.local(o, a.x, a.z); var d = Math.hypot(l[0], l[1]); if (d > 200) told[k] = 0; else if (!told[k] && l[1] < 4 && l[1] > -30 - sp * 1.5 && Math.abs(l[0]) < 9 && a.y < 4) { told[k] = 1; say('x:' + k, t(MOUTH[k]), t('Shut for now. Nobody drives off the island.')); } }
  }
  // the place you look at: near enough for its kind and in the middle of the view. Five times a second is plenty
  function before(p) {
    var L = RP.Atlas.places, c = RP.R.camera, m = c.matrixWorld.elements, fx = -m[8], fz = -m[10], l = Math.hypot(fx, fz) || 1, at = p.vehicle ? p.vehicle.pos : p.pos, best = null, b = 0.8, i; fx /= l; fz /= l;
    for (i = 0; i < L.length; i++) {
      var q = L[i], r = q.tier === 0 ? 85 : q.tier === 1 ? 55 : q.tier === 2 ? 38 : 26, x = q.x - at.x, z = q.z - at.z, d; if (x > r || x < -r || z > r || z < -r || q.sort === 'z' || q.sort === 'v' || N.said['p:' + q.key]) continue; d = Math.hypot(x, z); if (d > r) continue;
      var k = d < 12 ? 1 : (x * fx + z * fz) / d; k += (2 - q.tier) * 0.02; if (k > b) { b = k; best = q; }
    }
    return best;
  }
  function frame(dt, sdt, on) {
    if (!on || !sdt) { if (el && !on) hush(); return; } if (rest > 0) rest -= sdt; if (up > 0 && (up -= sdt) <= 0) hush();
    if (up > 0 && (RP.HUD.cardT > 0 || RP.Alert.level > 0)) { hush(); rest = 3; } if ((look -= sdt) > 0) return; look = 0.2; if (up > 0) fit(); var p = G.player; if (!p) return; shut(p); if (RP.settings.names === false) return;
    var d = RP.Gps.district; if (d !== zone) { zone = d; zoneT = 0; } else zoneT += 0.2; if (busy()) { eye = null; return; }
    if (d && zoneT > 1.6 && !N.said['d:' + d]) { say('d:' + d, t(d), LINE[d] ? t(LINE[d]) : ''); return; }
    if (!RP.Atlas.ready || p.vehicle && Math.hypot(p.vehicle.vx, p.vehicle.vz) > 7 || (p.vehicle && p.vehicle.ty.air)) { eye = null; return; }
    var q = before(p); if (!q || q !== eye) { eye = q; eyeT = 0; return; } if ((eyeT += 0.2) < 0.8) return; var w = RP.Atlas.words(q); say('p:' + q.key, w[0], w[1] || RP.Atlas.facts(q));
  }
  RP.sys.add('here', { order: 91, frame: frame, init: function () { el = document.getElementById('place'); }, start: function () { N.said = {}; told = {}; zone = ''; zoneT = 0; eye = null; rest = 4; hush(); }, clear: hush });
})();
