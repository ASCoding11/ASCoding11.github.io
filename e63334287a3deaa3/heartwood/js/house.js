/*
 * Idle Woodshop Tycoon's treehouse: something to build with your own hands, a piece at a time, in the old maple in the south-west
 * of the Autumn Hills (numbers, places and the list of pieces: data.js D.HOUSE; how it looks: treehouse.js).
 *
 * A PIECE. Carry logs to the spot by the tree yourself, any wood you like: the piece is made of the wood you brought most of,
 * so the house looks the way its owner wants it. Then nails show up round the tree, one after another: walk to each and the
 * hammer does the rest. Every piece is +D.HOUSE.per on every sale for good, and the house stays when a new camp starts.
 * With the zip line up, the foot of the ladder takes you up to the lookout and down the wire to the sawmill.
 *
 * WHEN. Three new pieces a day at first, then two, then one (D.HOUSE.day), so the last ones are something to look forward
 * to. They wait: three days away are up to nine pieces to come back to, so nothing is ever lost, and there is no streak and no
 * countdown. A clock turned back gives nothing twice.
 * HOW MUCH. A piece asks for about D.HOUSE.sec seconds of work at the player's own axe, stack and boots, fixed when the piece
 * is begun. A new camp starts with a small axe again, so there a piece already begun can only get smaller.
 * Helpers never touch it, and nothing here runs while the player is away.
 *
 * Saved in the camp's save as one optional field, th: { d: the last day seen, o: pieces the player may have built by now,
 * n: built, w: the wood of each, g: logs brought for the next one, of: how many it takes (0 = not begun), m: how many of each
 * wood, h: nails in, r: which camp it was measured in }.
 */
(function (root) {
  'use strict';
  var D = root.HW && root.HW.DATA || (typeof require === 'function' ? require('./data.js') : null);
  var H = D.HOUSE, ALL = H.parts.length, HARD = 6, BLOW = 0.32, UP = 0.7, FALL = 0.35, SPEED = 14;

  function whole(v, max) { return typeof v === 'number' && isFinite(v) && v > 0 ? Math.min(max, Math.floor(v)) : 0; }

  function House(core, Daily) {
    var api = { all: ALL }, look = 0, ham = 0, wait = 0;
    var L = Math.hypot(H.land[0] - H.top[0], H.land[2] - H.top[2]), SLIDE = L / SPEED;
    function st() { return core.S.th; }
    function dist(P, q) { return Math.hypot(P.x - q[0], P.z - q[1]); }
    // the best pace, in logs a second, any wood in reach of the axe can be felled at and brought to the tree
    function size() {
      var best = 0, v = core.moveSpeed(), cap = core.stackCap();
      core.woodsOn().forEach(function (sp) {
        var w = D.SPECIES[sp], c = Math.ceil(w.hp / core.dmg()) * core.swingTime(), far = 0, n = 0;
        D.TREES.forEach(function (t, i) { if (t.sp === sp && core.treeOn(i)) { n++; far += Math.hypot(t.x - H.drop[0], t.z - H.drop[1]); } });
        if (c > HARD || !n) return;
        best = Math.max(best, w.logs / (c + 1.2 + w.logs / cap * (2 * far / n / v + 2)));
      });
      return Math.max(H.min, Math.min(H.max, Math.round(H.sec * best / 5) * 5));
    }
    api.open = function () { return core.areaOpen('hills'); };
    api.built = function () { var s = st(); return s ? s.n : 0; };
    api.mult = function () { return 1 + H.per * api.built(); };
    api.has = function (id) { for (var i = 0; i < api.built(); i++) if (H.parts[i][0] === id) return true; return false; };
    // the piece being built now: { id, name, n (which one), got, of, nail (how many are in, or -1 while it needs logs) }
    api.now = function () {
      var s = st(); if (!s || !api.open() || s.n >= Math.min(s.o, ALL)) return null;
      var p = H.parts[s.n]; return { id: p[0], name: p[1], n: s.n, got: s.g, of: s.of || size(), nail: s.of && s.g >= s.of ? s.h : -1 };
    };
    api.zip = function () { return api.open() && api.has('zip'); };
    api.left = function () { var s = st(); return s ? Math.min(s.o, ALL) - s.n : 0; };
    api.wants = function () { var p = api.now(); return !!p && p.nail < 0; };
    api.spot = function () { var p = api.now(); return p && p.nail >= 0 ? H.spots[(p.n * 2 + p.nail) % H.spots.length] : null; };
    // a log out of the player's arms
    api.take = function (it) {
      var s = st(), sp = core.spOf(it[1]); if (!s.of) { s.of = size(); s.r = core.S.prestiges; }
      s.g++; s.m[sp] = (s.m[sp] || 0) + 1;
      core.ev.push({ e: 'plank', sp: sp, n: s.g, of: s.of });
      if (s.g >= s.of) { s.h = 0; ham = 0; core.ev.push({ e: 'nails' }); }
    };
    function done(s) {
      var best = 'pine', n = 0; D.WOODS.forEach(function (w) { if ((s.m[w] || 0) >= Math.max(1, n)) { n = s.m[w]; best = w; } });
      s.w.push(best); s.n++; s.g = s.of = s.h = 0; s.m = {};
      core.ev.push({ e: 'house', part: H.parts[s.n - 1][0], name: H.parts[s.n - 1][1], n: s.n, sp: best, left: api.left(), all: s.n >= ALL });
    }
    // how many new pieces `days` days bring to a player who has had `o`
    function fresh(o, days) { var n = o; while (days-- > 0 && n < ALL) for (var i = 0; i < H.day.length; i++) if (n < H.day[i][0]) { n = Math.min(ALL, n + H.day[i][1]); break; } return n - o; }
    function today() {
      if (!api.open()) return;
      var s = st(), day = Daily.day(core.jobs.now()), more;
      if (!s) { core.S.th = { d: day, o: core.S.prestiges > 0 ? H.day[0][1] : H.first, n: 0, w: [], g: 0, of: 0, m: {}, h: 0, r: core.S.prestiges }; core.ev.push({ e: 'houseNew' }); return; }
      if (day > s.d) { more = fresh(s.o, day - s.d); s.d = day; if (more > 0) { s.o += more; core.ev.push({ e: 'houseDay', n: api.left() }); } }
      if (s.of && s.r !== core.S.prestiges) { s.r = core.S.prestiges; if (s.g < s.of) { s.of = Math.max(s.g, Math.min(s.of, size())); if (!s.g) s.of = 0; } }
    }
    // one step of the player's; true while the zip line carries them
    api.step = function (dt) {
      var S = core.S, P = S.p, q, k;
      look -= dt; if (look <= 0) { look = 1; today(); }
      if (P.ride > 0) {
        P.ride += dt; P.vx = P.vz = 0; P.chop = -1; P.moving = false; P.pad = '';
        var t = P.ride, a = H.top, b = H.land;
        if (t < UP) { k = t / UP; P.x = H.ride[0] + (a[0] - H.ride[0]) * k; P.z = H.ride[1] + (a[2] - H.ride[1]) * k; P.y = a[1] * k; }
        else if (t < UP + SLIDE) { k = (t - UP) / SLIDE; k = k * k * (3 - 2 * k) * 0.35 + k * 0.65; P.x = a[0] + (b[0] - a[0]) * k; P.z = a[2] + (b[2] - a[2]) * k; P.y = a[1] + (b[1] - a[1]) * k - 1.9 * Math.min(1, k * 12); P.fx = (b[0] - a[0]) / L; P.fz = (b[2] - a[2]) / L; if (!P.zip) { P.zip = 1; core.ev.push({ e: 'zip' }); } }
        else { k = Math.min(1, (t - UP - SLIDE) / FALL); P.x = b[0]; P.z = b[2]; P.y = (b[1] - 1.9) * (1 - k * k); if (k >= 1) { P.y = P.ride = P.zip = 0; core.ev.push({ e: 'zipEnd' }); } }
        return P.ride > 0;
      }
      q = api.spot(); P.ham = -1;
      if (q && dist(P, q) < 1.1) {
        P.ham = (ham % BLOW) / BLOW; k = Math.floor(ham / BLOW); ham += dt;
        if (Math.floor(ham / BLOW) > k) {
          core.ev.push({ e: 'tap', x: q[0], z: q[1] });
          if (k + 1 >= H.blows) { ham = 0; var s = st(); s.h++; core.ev.push({ e: 'nail', n: s.h, x: q[0], z: q[1] }); if (s.h >= H.nails) done(s); }
        }
      } else ham = 0;
      if (P.ham < 0 && api.zip() && dist(P, H.ride) < 0.9 && Math.hypot(P.vx, P.vz) < 1) { wait += dt; if (wait > 0.6) { wait = 0; P.ride = 0.001; core.ev.push({ e: 'climb' }); return true; } } else wait = 0;
      return false;
    };
    return api;
  }
  // a saved treehouse, every field checked; anything that makes no sense reads as not begun
  House.clean = function (o) {
    if (!o || typeof o !== 'object' || !whole(o.d, 1e7)) return null;
    var s = { d: whole(o.d, 1e7), o: Math.max(1, whole(o.o, ALL)), n: 0, w: [], g: 0, of: whole(o.of, H.max), m: {}, h: whole(o.h, H.nails - 1), r: whole(o.r, 1e9) };
    if (Array.isArray(o.w)) s.w = o.w.slice(0, whole(o.n, ALL)).map(function (w) { return D.SPECIES[w] ? w : 'pine'; });
    s.n = s.w.length; s.o = Math.max(s.o, s.n);
    if (s.of && o.m && typeof o.m === 'object') D.WOODS.forEach(function (w) { var n = whole(o.m[w], s.of - s.g); if (n) { s.m[w] = n; s.g += n; } });
    if (s.g < s.of) s.h = 0;
    return s;
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = House;
  else root.HWHouse = House;
})(typeof window !== 'undefined' ? window : globalThis);
