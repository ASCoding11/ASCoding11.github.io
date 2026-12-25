/*
 * Idle Woodshop Tycoon's treehouse: something to build with your own hands, a piece at a time, in the old maple in the south-west
 * of the Autumn Hills (numbers, places and the list of pieces: data.js D.HOUSE; how it looks: treehouse.js).
 *
 * A PIECE is one short job, and no two in a row are alike (the third thing in each line of D.HOUSE.parts):
 *   log    logs of any wood, brought to the circle by the tree      nail   no carrying: walk to each hammer round the tree
 *   wood   logs of one wood, picked from those you can cut now      paint  stop at the paint you like, then brush each spot
 *   plank  planks from the sawmill       furn   a few chairs from the workshop
 * A piece you carried for is made of the wood you brought most of, one you nailed matches the piece before it, and one you
 * painted has the color you chose: so the house looks the way its owner wants it. Every piece is +D.HOUSE.per on every sale
 * for good, and the house stays when a new camp starts. With the zip line up, the foot of the ladder takes you up to the
 * lookout and down the wire to the sawmill.
 *
 * ONCE MORE. When the last piece is up the house is made over, a piece a day (D.HOUSE.over): the same pieces in the same order, each by a
 * job it did not have the first time and in the wood or the paint it is given now. Such a piece adds more than the first time, pays some
 * minutes of income at once and hangs a lantern in the tree. Pieces are counted on: number 22 is the first one, made over.
 *
 * WHEN. Three new pieces a day at first, then two, then one (D.HOUSE.day), so the last ones are something to look forward
 * to. They wait: three days away are up to nine pieces to come back to, so nothing is ever lost, and there is no streak and no
 * countdown. A clock turned back gives nothing twice.
 * HOW MUCH. Logs: about D.HOUSE.sec seconds of work at the player's own axe, stack and boots. Planks: an armful and a half.
 * Chairs: a few. Nails and paint: always the same. It is fixed when the piece is begun. A new camp starts with a small axe
 * again, so there a piece already begun can only get smaller, and a wood that does not grow yet is swapped for one that does.
 * Helpers never touch it, and nothing here runs while the player is away.
 * Until December 2026 every piece was about 200 logs and five nails. One begun that way finishes in logs, as many as such a
 * piece takes now: whoever had brought that many already finds it done.
 *
 * Saved in the camp's save as one optional field, th: { d: the last day seen, o: pieces the player may have built by now,
 * n: built, w: the wood of each (or the wood whose color it was painted), g: brought for the next one, of: how many it takes
 * (0 = not begun), m: how many of each wood, h: nails in or spots painted, r: which camp it was measured in, and since the
 * jobs differ j: the job it was begun as, sp: the one wood it asks for, c: the paint chosen }.
 */
(function (root) {
  'use strict';
  var D = root.HW && root.HW.DATA || (typeof require === 'function' ? require('./data.js') : null);
  var H = D.HOUSE, R = H.parts.length, ALL = R * 2, HARD = 6, BLOW = 0.32, UP = 0.7, FALL = 0.35, SPEED = 14;
  var KIND = { log: 'log', wood: 'log', plank: 'plank', furn: 'furn' };   // what each job wants carried (nail and paint: nothing)

  function whole(v, max) { return typeof v === 'number' && isFinite(v) && v > 0 ? Math.min(max, Math.floor(v)) : 0; }

  function House(core, Daily) {
    var api = { all: ALL, first: R }, look = 0, ham = 0, wait = 0, dip = 0, no = false;
    var L = Math.hypot(H.land[0] - H.top[0], H.land[2] - H.top[2]), SLIDE = L / SPEED;
    function st() { return core.S.th; }
    function dist(P, q) { return Math.hypot(P.x - q[0], P.z - q[1]); }
    function round5(v, lo, hi) { return Math.max(lo, Math.min(hi, Math.round(v / 5) * 5)); }
    function cut(sp) { return Math.ceil(D.SPECIES[sp].hp / core.dmg()) * core.swingTime(); }   // seconds to fell one
    function inReach() { var l = core.woodsOn().filter(function (sp) { return cut(sp) <= HARD; }); return l.length ? l : [D.WOODS[0]]; }
    // the best pace, in logs a second, any of these woods can be felled at and brought to the tree (or to somewhere else: boat.js)
    function pace(woods, to) {
      var best = 0, v = core.moveSpeed(), cap = core.stackCap(); to = to || H.drop;
      woods.forEach(function (sp) {
        var w = D.SPECIES[sp], far = 0, n = 0;
        D.TREES.forEach(function (t, i) { if (t.sp === sp && core.treeOn(i)) { n++; far += Math.hypot(t.x - to[0], t.z - to[1]); } });
        if (n) best = Math.max(best, w.logs / (cut(sp) + 1.2 + w.logs / cap * (2 * far / n / v + 2)));
      });
      return best;
    }
    api.pace = pace; api.woods = inReach;
    function job(s) { return s.j || H.parts[s.n < R ? s.n : (s.n + H.over.shift) % R][2]; }
    // how many a piece takes: things to carry, nails or spots to paint
    function size(s) {
      var j = job(s), cap = core.stackCap();
      return j === 'nail' ? H.nails : j === 'paint' ? H.dabs : j === 'furn' ? Math.max(H.chairs[0], Math.min(H.chairs[1], Math.round(cap / 4))) :
        j === 'plank' ? round5(cap * 1.5, H.min, H.planks) : round5(H.sec * pace(j === 'wood' ? [s.sp || pickWood(s)] : inReach()), H.min, H.max);
    }
    // the one wood a 'wood' piece asks for: one you can cut, and not what the piece before it is made of
    function pickWood(s) { var all = inReach(), l = all.filter(function (sp) { return sp !== s.w[s.n - 1]; }); if (!l.length) l = all; return l[(s.n * 7) % l.length]; }
    api.open = function () { return core.areaOpen('hills'); };
    api.built = function () { var s = st(); return s ? s.n : 0; };
    api.mult = function () { var n = api.built(); return 1 + H.per * Math.min(n, R) + H.over.per * Math.max(0, n - R); };
    api.over = function () { return Math.max(0, api.built() - R); };   // how many are made over
    // what each piece is made of now, in the order of D.HOUSE.parts
    api.look = function () { var s = st(), w = s ? s.w : []; return w.slice(0, R).map(function (x, i) { return w[R + i] || x; }); };
    api.has = function (id) { for (var i = 0; i < Math.min(R, api.built()); i++) if (H.parts[i][0] === id) return true; return false; };
    // the piece being built now: { id, name, n (which one), job, k (the kind of thing to carry, '' if none), sp (the one wood it
    // asks for, or the paint chosen), got, of, nail (how many nails or dabs so far; -1 while there is something to carry) }
    api.now = function () {
      var s = st(); if (!s || !api.open() || s.n >= Math.min(s.o, ALL)) return null;
      var p = H.parts[s.n % R], j = job(s), k = KIND[j] || '';
      return { id: p[0], name: p[1], n: s.n, over: s.n >= R, job: j, k: k, sp: j === 'wood' ? s.sp || pickWood(s) : j === 'paint' ? s.c || '' : '', got: k ? s.g : s.h, of: s.of || size(s), nail: k ? -1 : s.h };
    };
    // the four paints to choose from: a different four for each painted piece; [] once one is chosen (or nothing to paint)
    api.pots = function () {
      var p = api.now(); if (!p || p.job !== 'paint' || p.sp) return [];
      return H.pots.map(function (q, i) { return { x: q[0], z: q[1], sp: H.paints[(p.n + i) % H.paints.length][0], name: H.paints[(p.n + i) % H.paints.length][1] }; });
    };
    api.zip = function () { return api.open() && api.has('zip'); };
    api.left = function () { var s = st(); return s ? Math.min(s.o, ALL) - s.n : 0; };
    api.wants = function () { var p = api.now(); return !!p && p.nail < 0; };
    api.spot = function () { var p = api.now(); return p && p.nail >= 0 && (p.job !== 'paint' || p.sp) ? H.spots[(p.n * 2 + p.nail) % H.spots.length] : null; };
    function begin(s, p) { if (s.of) return; s.j = p.job; if (p.job === 'wood') s.sp = p.sp; s.of = size(s); s.r = core.S.prestiges; }
    // the last thing in the player's arms this piece can use (-1: none); said once a visit when what they brought is no use here
    api.pick = function (stack) {
      var p = api.now(), i; if (!p || !p.k) return -1;
      for (i = stack.length - 1; i >= 0; i--) if (stack[i][0] === p.k && (p.job !== 'wood' || core.spOf(stack[i][1]) === p.sp)) return i;
      if (stack.length && !no) core.ev.push({ e: 'houseNo', job: p.job, sp: p.sp, name: p.name, left: p.of - p.got });
      no = true; return -1;
    };
    // one of them, out of the player's arms
    api.take = function (it) {
      var s = st(), sp = core.spOf(it[1]); begin(s, api.now()); no = true;
      s.g++; s.m[sp] = (s.m[sp] || 0) + 1;
      core.ev.push({ e: 'plank', k: it[0], sp: sp, n: s.g, of: s.of });
      if (s.g >= s.of) done(s);
    };
    function done(s) {
      var best = '', n = 0; D.WOODS.forEach(function (w) { if ((s.m[w] || 0) >= Math.max(1, n)) { n = s.m[w]; best = w; } });
      if (!best) best = job(s) === 'paint' && s.c || s.w[s.n - 1] || D.WOODS[0];
      s.w.push(best); s.n++; s.g = s.of = s.h = 0; s.m = {}; s.j = s.sp = s.c = ''; ham = 0;
      var p = H.parts[(s.n - 1) % R], over = s.n > R;
      core.ev.push({ e: 'house', part: p[0], name: p[1], n: s.n, sp: best, left: api.left(), over: over, all: s.n % R === 0, cash: over ? core.grant(core.cashFor(H.over.sec), 'house') : 0 });
    }
    // how many new pieces `days` days bring to a player who has had `o`
    function fresh(o, days) { var n = o; while (days-- > 0 && n < ALL) for (var i = 0; i < H.day.length; i++) if (n < H.day[i][0]) { n = Math.min(ALL, n + H.day[i][1]); break; } return n - o; }
    function today() {
      if (!api.open()) return;
      var s = st(), day = Daily.day(core.jobs.now()), more;
      if (!s) { core.S.th = { d: day, o: core.S.prestiges > 0 ? H.day[0][1] : H.first, n: 0, w: [], g: 0, of: 0, m: {}, h: 0, r: core.S.prestiges, j: '', sp: '', c: '' }; core.ev.push({ e: 'houseNew' }); return; }
      if (day > s.d) { more = fresh(s.o, day - s.d); s.d = day; if (more > 0) { s.o += more; core.ev.push({ e: 'houseDay', n: api.left(), over: s.n >= R, first: s.n >= R && s.o - more <= R }); } }
      // begun as two hundred logs and five nails, before the jobs were different: it stays logs, but no more than a piece takes now
      if (s.of && !s.j) { s.j = 'log'; s.h = 0; s.of = Math.min(s.of, size(s)); if (s.g >= s.of) { done(s); return; } }
      if (s.of && KIND[s.j] && s.r !== core.S.prestiges) {
        s.r = core.S.prestiges; if (s.j === 'wood' && inReach().indexOf(s.sp) < 0) s.sp = pickWood(s);
        s.of = Math.max(s.g + 1, Math.min(s.of, size(s))); if (!s.g) { s.of = 0; s.j = s.sp = ''; }
      }
      // (the wood it asks for is settled as soon as it can be read, so it never changes while you are out cutting it)
      if (s.n < Math.min(s.o, ALL) && job(s) === 'wood' && !s.of && (!s.sp || inReach().indexOf(s.sp) < 0)) s.sp = pickWood(s);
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
      // paint: stop at one of the pots and that is the color
      var pots = api.pots(), at = null; for (var pi = 0; pi < pots.length; pi++) if (Math.hypot(P.x - pots[pi].x, P.z - pots[pi].z) < 0.85) at = pots[pi];
      if (at && Math.hypot(P.vx, P.vz) < 1) { dip += dt; if (dip >= H.dip) { dip = 0; begin(st(), api.now()); st().c = at.sp; core.ev.push({ e: 'dip', sp: at.sp, name: at.name, x: at.x, z: at.z }); } } else dip = 0;
      if (no && dist(P, H.drop) > D.ZONE + 0.6) no = false;
      q = api.spot(); P.ham = -1;
      if (q && dist(P, q) < 1.1) {
        P.ham = (ham % BLOW) / BLOW; k = Math.floor(ham / BLOW); ham += dt;
        if (Math.floor(ham / BLOW) > k) {
          var s = st(); begin(s, api.now()); core.ev.push({ e: 'tap', x: q[0], z: q[1], c: s.c });
          if (k + 1 >= H.blows) { ham = 0; s.h++; core.ev.push({ e: 'nail', n: s.h, of: s.of, x: q[0], z: q[1], c: s.c }); if (s.h >= s.of) done(s); }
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
    var s = { d: whole(o.d, 1e7), o: Math.max(1, whole(o.o, ALL)), n: 0, w: [], g: 0, of: whole(o.of, H.max), m: {}, h: whole(o.h, H.nails), r: whole(o.r, 1e9), j: '', sp: D.SPECIES[o.sp] ? o.sp : '', c: '' };
    if (Array.isArray(o.w)) s.w = o.w.slice(0, whole(o.n, ALL)).map(function (w) { return D.SPECIES[w] ? w : 'pine'; });
    s.n = s.w.length; s.o = Math.max(s.o, s.n);
    if (s.of && o.m && typeof o.m === 'object') D.WOODS.forEach(function (w) { var n = whole(o.m[w], s.of - s.g); if (n) { s.m[w] = n; s.g += n; } });
    // (a job it was begun as, and the paint, only with the count that goes with them)
    if (s.of && (KIND[o.j] || o.j === 'nail' || o.j === 'paint')) s.j = o.j;
    if (s.j === 'paint') { if (H.paints.some(function (p) { return p[0] === o.c; })) s.c = o.c; else s.j = '', s.of = 0; }
    if (s.j === 'nail' || s.j === 'paint') { s.g = 0; s.m = {}; s.of = s.j === 'nail' ? H.nails : H.dabs; s.h = Math.min(s.h, s.of - 1); } else s.h = 0;
    return s;
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = House;
  else root.HWHouse = House;
})(typeof window !== 'undefined' ? window : globalThis);
