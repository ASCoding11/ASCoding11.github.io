/*
 * Wet Paint: everyone else in the museum (WP.crowd): the visitors, who wander from picture to picture, and the guards,
 * who walk their rounds.
 *
 * THE TIMETABLE. Nobody here thinks on the spot. Where each person is at any moment is worked out from a seed and the
 * time alone: they stand somewhere for a while, walk to a free place at the museum's one walking pace (WP.PACE), stand
 * there, and so on. Two browsers given the same seed and the same clock therefore show the same people in the same
 * places, without sending any of it to each other. Nothing that differs between browsers (the frame rate, the player,
 * Math.random) may feed the timetable: keep those to the last step, below.
 *
 *   places   where a person can stop: in front of every labelled picture, round every thing marked look() in js/props.js,
 *            on the seats (towards the front edge, so the legs hang clear) and at the stand()s. Two places too close together are never used at once.
 *   ways     one map of distances per place (Dijkstra over the plan's 25 cm cells, kept once made); a walk is the way
 *            downhill on it, pulled straight and its corners rounded. Cells beside walls and in front of pictures cost
 *            more, so people go down the middle and round whoever is looking.
 *   legs     a person's walks and stops, this one first: { t0, t1, t2, path, len, place }: off at t0, there at t1, until t2. plan(t) makes the next ones, in time order.
 *
 * THE LAST STEP (js only this browser sees): each person is drawn a little off their timetable: to the right of the line
 * they walk on, and pushed aside by whoever they would bump into, the player included, sliding back afterwards.
 *
 * WHAT IS DRAWN: only people in the rooms world.see() is showing. Far ones use a lighter body and move their limbs less often.
 *
 *   var c = WP.crowd(scene, world, { visitors, guards, seed, time, phone, wear })       // wear: the guards' outfit (guardwear.js)
 *   c.step(dt, player, radius)    move on; returns how far the player is pushed: { x, z }
 *   c.draw(dt, camera, everyone, me, now)     after world.see(): show, pose and light those in view. me: the player, whom nobody may hide
 *   c.looks                       the ids of the few visitors everybody here is a copy of
 *   c.people                      [{ id, guard, x, z, yaw, state, place, ... }]
 *   c.take(p), c.back(p)          js/heist.js takes a guard off the timetable to look, chase and search, and gives them back afterwards
 *   c.gawp({ x, z } or null)      something is going on there: whoever stands nearby turns to look
 *   c.panic(x, z, far, but)       everybody on their feet within `far` metres runs for it, except `but`; c.wild: seconds until it is over
 *   c.gone(p, on)                 not in the museum (or back in it): a guard whose place the player takes
 *   c.rule                        null, or (p) => (place) => may this visitor go there next?, with .way(walk). Only in a round alone as the guard (js/clues.js)
 *   p.peek                        how far their head is turned over their shoulder (radians)
 *   p.tube, p.pad, p.easel        what they have on them (js/gear.js). A few visitors have been to the shop and carry a tube
 *
 * FOR AN ONLINE ROUND (js/online.js), where the same people have to be in the same places in every browser:
 *   c.open({ visitors, guards, seed, time, clock })   start again with other people. clock(): the time everybody shares, in seconds, if there is one
 *   c.add(id, guard, wear), c.drop(p)    another player's body, among the people. Whoever added it moves it (p.x, z, yaw, go, p.ctl.anim)
 *   c.seize(p, t, x, z)           a visitor by the collar at time t, by somebody standing at (x, z)
 *   c.rush(t, x, z, far, salt)    everybody near (x, z) runs for it, at time t
 * The last two leave the timetable alone: the person makes a trip (p.trip) worked out from it, the time and the salt, and ends up where the
 * timetable wants them, so that no two browsers ever disagree for longer than that.
 */
(function () {
  'use strict';
  var WP = window.WP = window.WP || {}, PI = Math.PI;
  WP.PACE = 1.43;                                     // metres a second. Everyone walks at it, the player too: a thief who walks looks like a visitor

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function wrap(a) { while (a > PI) a -= 2 * PI; while (a < -PI) a += 2 * PI; return a; }
  // the timetable's dice (mulberry32): whole-number arithmetic, the same everywhere
  function dice(a) { return function () { a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  // ==================================================================== places and ways: the same for every crowd
  function Floor(world) {
    var MAP = WP.MAP, W = MAP.W, D = MAP.D, N = W * D, CELL = MAP.CELL, open = MAP.check(0.42).open, places = [], posts = [];
    function cx(c) { return MAP.x0 + (c % W + 0.5) * CELL; }
    function cz(c) { return MAP.z0 + (Math.floor(c / W) + 0.5) * CELL; }
    function cell(x, z) { return MAP.cj(z) * W + MAP.ci(x); }
    function free(x, z, room) { var c = cell(x, z), R; if (!open[c] || MAP.door[c]) return false; R = MAP.at(x, z); return !!R && (!room || R.id === room); }
    // the nearest free cell to (x, z) within `far` metres, in that room
    function near(x, z, room, far) {
      var best = -1, bd = far * far, i, j, i0 = MAP.ci(x), j0 = MAP.cj(z), n = Math.ceil(far / CELL), c, dx, dz, d;
      for (j = -n; j <= n; j++) for (i = -n; i <= n; i++) { c = (j0 + j) * W + i0 + i; if (c < 0 || c >= N) continue; dx = cx(c) - x; dz = cz(c) - z; d = dx * dx + dz * dz; if (d <= bd && free(cx(c), cz(c), room)) { bd = d; best = c; } }
      return best;
    }
    function put(list, kind, c, room, tx, tz, more) {   // tx, tz: what they face
      if (c < 0 || list.length > 480 || (list === places && posts.some(function (q) { return (q.x - cx(c)) * (q.x - cx(c)) + (q.z - cz(c)) * (q.z - cz(c)) < 0.8; }))) return null;
      var p = { n: list.length, kind: kind, c: c, x: cx(c), z: cz(c), room: room, a: Math.atan2(tx - cx(c), tz - cz(c)), clash: [] }; for (var k in more || {}) p[k] = more[k]; list.push(p); return p;
    }

    // where the guards stop: beside a doorway, or in a corner with the whole room in view
    [['hall', 20.0, 25.95, 0.2], ['hall', 24.9, 32.1, PI], ['grand', 13.5, 20.6, PI / 2], ['grand', 31.5, 20.4, -PI / 2], ['grand', 25.6, 23.6, PI], ['court', 13.0, 15.2, PI * 0.8], ['court', 24.0, 7.7, 0], ['portrait', 6.1, 17.4, 0], ['portrait', 6.1, 23.6, PI],
      ['antiq', 7.2, 12.6, PI * 1.2], ['modern', 35.0, 14.0, -PI * 0.7], ['modern', 30.4, 7.9, 0.4], ['jewel', 40.0, 13.6, PI * 0.8], ['jewel', 43.2, 8.4, -0.6], ['land', 33.9, 20.6, PI / 2], ['land', 42.6, 23.9, PI * 1.1], ['shop', 34.6, 28.6, -PI / 2], ['cafe', 6.6, 28.2, 0.6],
      ['reading', 41.2, 28.6, PI / 2], ['corridor', 25, 5.6, PI / 2], ['corridor', 9, 5.6, -PI / 2], ['security', 21.4, 3.2, PI], ['steps', 22.5, 36.6, PI]].forEach(function (q) { if (!MAP.room[q[0]]) return; var p = put(posts, 'post', near(q[1], q[2], q[0], 1.2), q[0], 0, 0); if (p) p.a = q[3]; });

    // where the visitors stop, never on a guard's spot
    world.pictures.forEach(function (p) {
      var d = WP.ART.WORKS[p.id], out = clamp(0.95 + p.w * 0.5, 1.3, 2.1), many, i, o, c, u, x, z; if (!d.title || MAP.room[p.room].staff) return;
      many = p.w > 2.4 ? 3 : p.w > 1.35 ? 2 : 1;
      for (i = 0; i < many; i++) {
        u = (i - (many - 1) / 2) * Math.min(1.05, p.w / many + 0.2);
        // straight in front if that is free, or a step to one side of a bench, a rope or a guard's spot
        [0, 0.45, -0.45, 0.8, -0.8].some(function (s) {
          for (o = out; o < out + 1.3; o += 0.25) { x = p.x + p.nx * o + p.nz * (u + s); z = p.z + p.nz * o - p.nx * (u + s); c = near(x, z, p.room, 0.3); if (c >= 0 && put(places, 'art', c, p.room, p.x + p.nz * u * 0.4, p.z - p.nx * u * 0.4, { work: p.id })) return true; }
          return false;
        });
      }
    });
    MAP.looks.forEach(function (q, n) {
      var many = q.r > 0.9 ? 5 : 3, i, a, c, got = [];
      for (i = 0; i < 12 && got.length < many; i++) {
        a = (i * 5 % 12 + n) / 12 * 2 * PI; c = near(q.x + Math.sin(a) * (q.r + 0.72), q.z + Math.cos(a) * (q.r + 0.72), q.room, 0.35); if (c < 0) continue;
        if (got.some(function (g) { return Math.abs(cx(g) - cx(c)) + Math.abs(cz(g) - cz(c)) < 1.1; })) continue;
        got.push(c); put(places, 'look', c, q.room, q.x, q.z);
      }
    });
    MAP.seats.forEach(function (s, n) {                // a bench can be sat on from either side, if both are clear: take turns
      if (MAP.room[s.room].staff) return;
      var k, a, c, i; for (i = 0; i < 2; i++) { a = s.a + ((i + n) % 2) * PI; c = near(s.x + Math.sin(a) * 0.72, s.z + Math.cos(a) * 0.72, s.room, 0.4); k = c >= 0 && Math.cos(Math.atan2(cx(c) - s.x, cz(c) - s.z) - a) > 0.75; if (k) { put(places, 'sit', c, s.room, cx(c) + Math.sin(a), cz(c) + Math.cos(a), { sx: s.x + Math.sin(a) * 0.13, sz: s.z + Math.cos(a) * 0.13 }).a = a; break; } }
    });
    MAP.stands.forEach(function (s) { var p = put(places, 'wait', near(s.x, s.z, s.room, 0.6), s.room, 0, 0); if (p) p.a = s.a; });

    [places, posts].forEach(function (list) { list.forEach(function (p) { list.forEach(function (q) { var x = (p.sx || p.x) - (q.sx || q.x), z = (p.sz || p.z) - (q.sz || q.z), u = p.x - q.x, v = p.z - q.z; if (p !== q && (x * x + z * z < 0.72 || u * u + v * v < 0.6)) p.clash.push(q.n); }); }); });

    // what a cell costs to cross (0: cannot): 2 in the open, 3 near a wall or furniture, 5 where people stand and look
    function costs(all) {
      var cost = new Uint8Array(N), c, a, b, R, tight, r;
      for (c = 0; c < N; c++) {
        if (!open[c]) continue; R = MAP.ROOMS[MAP.kind[c] - 2]; if (!R || ((R.id === 'yard' || R.staff) && !all)) continue;
        if (MAP.door[c] && MAP.DOORS[MAP.door[c] - 1].staff && !all) continue;
        tight = false; for (b = -3; b <= 3 && !tight; b++) for (a = -3; a <= 3; a++) if (a * a + b * b <= 9 && !(MAP.kind[c + b * W + a] >= 2 && !MAP.prop[c + b * W + a])) { tight = true; break; }
        cost[c] = tight ? 3 : 2;
      }
      places.forEach(function (p) { for (b = -2; b <= 2; b++) for (a = -2; a <= 2; a++) { r = p.c + b * W + a; if (a * a + b * b <= 5 && cost[r] && !MAP.door[r]) cost[r] = 5; } });
      return cost;
    }
    var COST = { visitor: costs(false), guard: costs(true) }, HOP = [[1, 0, 10], [-1, 0, 10], [0, 1, 10], [0, -1, 10], [1, 1, 14], [1, -1, 14], [-1, 1, 14], [-1, -1, 14]].map(function (h) { return [h[1] * W + h[0], h[2], h[0], h[1]]; });

    // the distance from everywhere to one place: buckets by distance (Dial's way), whole numbers only. It can be worked out
    // a little at a time: warm(ms) does so for places nobody has asked for yet, so that setting off never holds up a frame.
    var maps = {}, M = 80, job = null, left = [], clock = window.performance || Date;
    function begin(kind, p) { var j = { key: kind + p.n, cost: COST[kind], f: new Uint16Array(N).fill(65535), B: [], d: 0, left: 1 }, i; for (i = 0; i < M; i++) j.B.push([]); j.f[p.c] = 0; j.B[0].push(p.c); return j; }
    function run(j, stop) {
      var cost = j.cost, f = j.f, B = j.B, d = j.d, more = j.left, q, i, k, c, n, e, h;
      while (more) {
        q = B[d % M];
        for (i = 0; i < q.length; i++) {
          c = q[i]; more--; if (f[c] !== d) continue;
          for (k = 0; k < 8; k++) {
            h = HOP[k]; n = c + h[0]; if (!cost[n]) continue; if (k > 3 && !(cost[c + h[2]] && cost[c + h[3] * W])) continue;
            e = d + h[1] * cost[n]; if (e < f[n]) { f[n] = e; B[e % M].push(n); more++; }
          }
        }
        q.length = 0; d++;
        if (stop && (d & 15) === 0 && clock.now() > stop) { j.d = d; j.left = more; return false; }
      }
      maps[j.key] = f; return true;
    }
    function field(kind, p) {
      var key = kind + p.n; if (maps[key]) return maps[key];
      if (job && job.key === key) { run(job); job = null; } else run(begin(kind, p));
      return maps[key];
    }
    places.forEach(function (p) { left.push(['visitor', p]); }); posts.forEach(function (p) { left.push(['guard', p]); });
    function warm(ms) {
      while (!job && left.length) { var q = left.pop(); if (!maps[q[0] + q[1].n]) job = begin(q[0], q[1]); }
      if (job && run(job, clock.now() + ms)) job = null; return !!(job || left.length);
    }
    // the way from cell a to place p: downhill, then straight where nothing dearer is in the way, then with rounded corners
    function way(kind, a, p) {
      var f = field(kind, p), cost = COST[kind], cells = [a], c = a, k, n, h, best, bn, guard = 0; if (f[a] === 65535) return null;
      while (c !== p.c && guard++ < 4000) {
        best = 1e9; bn = -1;
        for (k = 0; k < 8; k++) { h = HOP[k]; n = c + h[0]; if (f[n] === 65535 || (k > 3 && !(cost[c + h[2]] && cost[c + h[3] * W]))) continue; var v = f[n] + h[1] * cost[c]; if (f[n] < f[c] && v < best) { best = v; bn = n; } }
        if (bn < 0) return null; c = bn; cells.push(c);
      }
      function clear(i, j) {                           // a straight walk from cells[i] to cells[j], over nothing dearer than the way round
        var most = 0, q, x = cx(cells[i]), z = cz(cells[i]), dx = cx(cells[j]) - x, dz = cz(cells[j]) - z, m = Math.ceil(Math.max(Math.abs(dx), Math.abs(dz)) / (CELL * 0.5)), r;
        for (q = i; q <= j; q++) most = Math.max(most, cost[cells[q]]);
        for (q = 1; q < m; q++) { r = cost[cell(x + dx * q / m, z + dz * q / m)]; if (!r || r > most) return false; }
        return true;
      }
      var pts = [[cx(a), cz(a)]], i = 0, j, lo, hi;
      while (i < cells.length - 1) { lo = i + 1; for (hi = Math.min(cells.length - 1, i + 64), j = hi; j > lo; j -= (j - lo > 12 ? 4 : 1)) if (clear(i, j)) break; i = Math.max(j, lo); pts.push([cx(cells[i]), cz(cells[i])]); }
      for (k = 0; k < 2; k++) {                        // cut the corners, twice
        var out = [pts[0]];
        for (i = 1; i < pts.length - 1; i++) {
          var P = pts[i], A = pts[i - 1], C = pts[i + 1], la = Math.sqrt((P[0] - A[0]) * (P[0] - A[0]) + (P[1] - A[1]) * (P[1] - A[1])), lc = Math.sqrt((P[0] - C[0]) * (P[0] - C[0]) + (P[1] - C[1]) * (P[1] - C[1])), ka = Math.min(0.3, 0.32 / (k + 1) / la), kc = Math.min(0.3, 0.32 / (k + 1) / lc);
          out.push([P[0] + (A[0] - P[0]) * ka, P[1] + (A[1] - P[1]) * ka], [P[0] + (C[0] - P[0]) * kc, P[1] + (C[1] - P[1]) * kc]);
        }
        if (pts.length > 1) out.push(pts[pts.length - 1]); pts = out;
      }
      var len = 0; pts.forEach(function (q, n) { if (n) { var u = q[0] - pts[n - 1][0], w = q[1] - pts[n - 1][1]; len += Math.sqrt(u * u + w * w); } q[2] = len; });
      return { pts: pts, len: len };
    }
    // spots shut in behind a counter or a rope: nobody goes there
    var front = places.filter(function (p) { return p.room === 'hall'; })[0]; places.forEach(function (p) { p.shut = field('visitor', front)[p.c] === 65535; });
    // the nearest cell someone of that kind can walk to (some floor is shut in between furniture)
    function on(kind, x, z) {
      var cost = COST[kind], c = cell(x, z), i, j, n, d, best = -1, bd = 1e9, all = field(kind, kind === 'guard' ? posts[0] : front); if (cost[c] && all[c] < 65535) return c;
      for (j = -6; j <= 6; j++) for (i = -6; i <= 6; i++) { n = c + j * W + i; d = i * i + j * j; if (n >= 0 && n < N && cost[n] && all[n] < 65535 && d < bd) { bd = d; best = n; } } return best < 0 ? c : best;
    }
    // can they walk straight there?
    function straight(kind, x, z, tx, tz) { var cost = COST[kind], dx = tx - x, dz = tz - z, m = Math.ceil(Math.max(Math.abs(dx), Math.abs(dz)) / (CELL * 0.5)), q; for (q = 1; q < m; q++) if (!cost[cell(x + dx * q / m, z + dz * q / m)]) return false; return true; }
    // a way to any spot at all: its map is thrown away after the next few
    var odd = []; function route(kind, x, z, tx, tz) { var c = on(kind, tx, tz), p = { n: '@' + c, c: c }, w = way(kind, on(kind, x, z), p), key = kind + p.n; if (odd.indexOf(key) < 0) { odd.push(key); if (odd.length > 6) delete maps[odd.shift()]; } return w; }
    return { places: places, posts: posts, way: way, warm: warm, on: on, straight: straight, route: route, field: field, near: near, maps: maps, cost: COST };
  }

  // ==================================================================== a crowd
  WP.crowd = function (scene, world, o) {
    var T = THREE, MAP = WP.MAP, Fig = WP.Figure, floor = Floor(world), roll = null, shopRoll = null, guardRoll = null, people = [], time = 0, tock = null, extra = 0, RAD = 0.36, SIT = 0.75, TURN = 0.35;      // TURN: seconds to turn round before setting off
    // the looks: the cast's fixed set of visitors, every one of them, every day
    var types = WP.CAST.filter(function (c) { return c.role === 'visitor'; }).map(function (c) { return c.id; });

    // ------------------------------------------------------------------ the timetable
    var taken = { visitor: [], guard: [] };            // how many people hold each place, or one that clashes with it
    function hold(p, place, by) { var t = taken[p.kind]; t[place.n] = (t[place.n] || 0) + by; place.clash.forEach(function (n) { t[n] = (t[n] || 0) + by; }); }
    function die(p) { return p.guard ? guardRoll() : roll(); }       // the guards have dice of their own: whatever they get up to, the visitors' timetable stays as it is
    function stay(p, place) { return p.guard ? 5 + guardRoll() * 9 : place.kind === 'sit' ? 16 + roll() * 26 : place.kind === 'wait' ? 6 + roll() * 12 : 8 + roll() * 20; }
    // how much more a room draws people than its few places would by themselves: without this the cafe and the halls stand empty
    var DRAW = { cafe: 2.6, reading: 4, hall: 1.9, cloak: 3, shop: 1.7, jewel: 1.5, antiq: 1.15, portrait: 1.15, grand: 0.8, court: 0.85 };
    function choose(p) {
      var list = p.guard ? floor.posts : floor.places, t = taken[p.kind], w = [], sum = 0, i, q, d, k, dx, dz, r, club = o.party && !p.guard && p.n < o.party.n, rule = !p.guard && c.rule && c.rule(p);
      for (i = 0; i < list.length; i++) {
        q = list[i]; w[i] = 0; if (t[i] || q.shut || (o.shut && q.room === o.shut && !p.guard) || q === p.place || p.lately.indexOf(q.n) >= 0 || (rule && !rule(q))) continue;
        dx = q.x - p.place.x; dz = q.z - p.place.z; d = dx * dx + dz * dz;
        // mostly somewhere near, now and then right across the museum. (Only + - * /: exp and the like differ between browsers.)
        k = p.guard ? 1 / (1 + (d - 80) * (d - 80) / 9000) : 1 / (1 + d / 60) + 0.05;
        if (!p.guard) { k *= q.kind === 'sit' ? 0.9 : q.kind === 'wait' ? 0.7 : 1; if (q.room === 'steps') k *= 0.35; k *= DRAW[q.room] || 1; if (club && q.room === o.party.room) k *= 40; }
        w[i] = k; sum += k;
      }
      if (!sum) return p.place;
      r = die(p) * sum; for (i = 0; i < list.length; i++) if (w[i] && (r -= w[i]) <= 0) return list[i];
      return p.place;
    }
    // does that walk go through that room? Its corners may all lie outside while a straight stretch between two of them cuts across, so it is the stretches that count
    function through(w, id) {
      var r = MAP.room[id].r; return w.pts.some(function (q, i) {
        var p = w.pts[i ? i - 1 : 0], lo = 0, hi = 1, n, d, a, b; for (n = 0; n < 2; n++) { d = q[n] - p[n]; if (!d) { if (p[n] <= r[n] || p[n] >= r[n + 2]) return false; continue; } a = (r[n] - p[n]) / d; b = (r[n + 2] - p[n]) / d; if (a > b) { d = a; a = b; b = d; } if (a > lo) lo = a; if (b < hi) hi = b; } return p === q || lo < hi;
      });
    }
    function until(p) { return p.legs[p.legs.length - 1].t2; }
    function soonest() { var b = 0, i; for (i = 1; i < people.length; i++) if (until(people[i]) < until(people[b])) b = i; return people[b]; }
    function next(p) {                                 // their stop is over: free the place, pick another and work out the walk
      var from = p.place, t0 = until(p), to, w, n, rule = !p.guard && c.rule && c.rule(p); hold(p, from, -1); for (n = 0; n < 6; n++) { to = choose(p); w = to === from ? null : floor.way(p.kind, from.c, to); if (p.guard || !w || ((!o.shut || !through(w, o.shut)) && (!rule || rule.way(w)))) break; w = null; to = from; } if (!w || w.pts.length < 2) { w = null; to = from; }
      hold(p, to, 1); p.lately.push(from.n); if (p.lately.length > (p.guard ? 5 : 4)) p.lately.shift(); p.place = to;
      var t1 = t0 + (w ? TURN + w.len / WP.PACE : 0); p.legs.push({ t0: t0, t1: t1, t2: t1 + stay(p, to), path: w && w.pts, len: w ? w.len : 0, place: to, k: 0 });
    }
    // plan(t): everyone's timetable, in the order things happen, up to t. Late arrivals to a game replay it from the start.
    function plan(t, most) { var n = 0, p; while (people.length && until(p = soonest()) <= t) { next(p); if (most && ++n >= most) return false; } return true; }

    // take(p): off the timetable. From now on whoever called moves them (p.x, z, yaw, go and p.ctl.anim; p.ctl.face to have them turn), until give back(p): on
    // with the round from wherever they are
    function take(p) { if (p.ctl) return p.ctl; hold(p, p.place, -1); p.legs = [{ t0: time, t1: time, t2: Infinity, path: null, len: 0, place: p.place, k: 0 }]; p.leg = p.legs[0]; p.k = 0; p.ox = p.oz = 0; return p.ctl = { anim: null }; }
    function back(p) {
      if (!p.ctl) return; var c = floor.on(p.kind, p.x, p.z), to, w, n; p.ctl = null; p.place = { n: -1, c: c, x: p.x, z: p.z, clash: [], room: '' }; for (n = 0; n < 6; n++) { to = choose(p); if (p.guard || !o.shut || to.n < 0 || !(w = floor.way(p.kind, c, to)) || !through(w, o.shut)) break; } if (to.n < 0) to = (p.guard ? floor.posts : floor.places)[0];
      w = floor.way(p.kind, c, to); hold(p, to, 1); p.place = to; if (w && w.pts.length < 2) w = null; var t1 = time + (w ? TURN + w.len / WP.PACE : 0); p.legs = [{ t0: time, t1: t1, t2: t1 + stay(p, to), path: w && w.pts, len: w ? w.len : 0, place: to, k: 0 }];
    }

    // a wrong arrest: everyone nearby runs, somewhere out of sight, and then goes on with their day. Not part of the timetable
    var FLEE = 2.9, dark = { x: 0, z: 0 };
    // ctl.face: which way somebody taken off the timetable is to turn (the collar, a guard's hand on their shoulder). Quickly, half round in
    // a third of a second, but never from one frame to the next
    function swing(p, dt) { var d = wrap(p.ctl.face - p.yaw); p.yaw = wrap(p.yaw + clamp(d * (1 - Math.exp(-dt * 16)), -11 * dt, 11 * dt)); if (Math.abs(d) < 0.01) p.ctl.face = null; }
    function panic(x, z, far, but) { c.wild = Math.max(c.wild, 7); people.forEach(function (p) { var dx = p.x - x, dz = p.z - z; if (!p.guard && !p.ctl && !p.gone && p !== but && p.sit < 0.05 && !p.seated && dx * dx + dz * dz < far * far) p.flee = { wait: Math.random() * 0.7, x: x, z: z, pts: null, k: 1, t: 0 }; }); }
    function run(p, dt) {
      var e = p.flee, i, q, best = null, bd = -1, d, dx, dz, w; e.t += dt; if (e.t < e.wait) return;
      if (!e.pts) {
        for (i = 0; i < 14; i++) { q = floor.places[Math.floor(Math.random() * floor.places.length)]; if (q.shut || q.kind === 'sit' || (o.shut && q.room === o.shut) || !floor.maps['visitor' + q.n]) continue; dx = q.x - p.x; dz = q.z - p.z; d = dx * dx + dz * dz; if (d < 50 || d > 420) continue; d = (q.x - e.x) * (q.x - e.x) + (q.z - e.z) * (q.z - e.z) - d * 0.4; if (d > bd) { bd = d; best = q; } }
        w = best && floor.way('visitor', floor.on('visitor', p.x, p.z), best); if (!w || w.pts.length < 2 || (o.shut && through(w, o.shut))) { p.flee = null; return; } take(p); e.pts = w.pts;
      }
      q = e.pts[Math.min(e.k, e.pts.length - 1)]; dx = q[0] - p.x; dz = q[1] - p.z; d = Math.sqrt(dx * dx + dz * dz); if (d < 0.35) e.k++;
      if (e.k >= e.pts.length || e.t > 6.5) { p.flee = null; back(p); return; }
      d = d || 1; dark.x = p.x; dark.z = p.z; MAP.move(p, dx / d * FLEE * dt + p.ox, dz / d * FLEE * dt + p.oz, 0.3); p.ox = p.oz = 0; p.go += (Math.sqrt((p.x - dark.x) * (p.x - dark.x) + (p.z - dark.z) * (p.z - dark.z)) / Math.max(dt, 1e-4) - p.go) * (1 - Math.exp(-dt * 8)); p.yaw = wrap(p.yaw + clamp(wrap(Math.atan2(dx, dz) - p.yaw), -9 * dt, 9 * dt));
    }
    function gone(p, on) { if (p.gone === on) return; p.gone = on; if (on) { take(p); p.x = -60; p.z = -60; if (p.fig) scene.remove(p.fig.root); p.shown = false; } else { var q = p.guard ? floor.posts[p.n % floor.posts.length] : floor.places[0]; p.x = q.x; p.z = q.z; back(p); } }

    function cast() {
      var i, id, guard, kind, list, q, bag = [], p, n, club = o.party ? floor.places.filter(function (s) { return s.room === o.party.room && !s.shut; }) : null; if (club) o.party.n = Math.min(Math.round(o.visitors * o.party.share), Math.floor(club.length * 0.55)); taken = { visitor: [], guard: [] }; roll = dice(o.seed | 0); shopRoll = dice((o.seed | 0) ^ 0x2f6b1d37); guardRoll = dice((o.seed | 0) ^ 0x5bd1e995);
      for (i = 0; i < o.visitors + o.guards; i++) {
        guard = i >= o.visitors; kind = guard ? 'guard' : 'visitor'; if (!guard) { if (!bag.length) bag = types.slice(); id = bag.splice(Math.floor(roll() * bag.length), 1)[0]; } else id = (i - o.visitors) % 2 ? 'hobbs' : 'vale';
        p = { n: i, id: id, guard: guard, tube: !guard && shopRoll() < 0.17, pad: false, easel: false, gone: false, flee: null, kind: kind, lately: [], place: null, seed: guard ? guardRoll() : roll(), x: 0, z: 0, yaw: 0, ox: 0, oz: 0, vx: 0, vz: 0, go: 0, state: 'idle', up: 0, fig: null, shown: false, clock: 0 };
        list = guard ? floor.posts : club && i < o.party.n ? club : floor.places; n = 0; do { if (n++ > 60) list = guard ? floor.posts : floor.places; q = list[Math.floor(die(p) * list.length)]; } while (taken[kind][q.n] || q.shut || (!guard && o.shut && q.room === o.shut)); p.place = q; hold(p, q, 1);
        p.legs = [{ t0: 0, t1: 0, t2: die(p) * 14, path: null, len: 0, place: q, k: 0 }]; people.push(p);
      }
    }
    cast();

    // where the timetable has someone at time t: fills `at`
    var at = { x: 0, z: 0, dx: 0, dz: 0, walk: false, a: 0, sit: 0 };
    function along(P, d, g) {                          // d metres down a path; g.k remembers how far it had got
      var a, b, k; if (g.k >= P.length - 1 || P[g.k][2] > d) g.k = 0; while (g.k < P.length - 2 && P[g.k + 1][2] <= d) g.k++;
      a = P[g.k]; b = P[g.k + 1]; k = (d - a[2]) / Math.max(1e-6, b[2] - a[2]); at.x = a[0] + (b[0] - a[0]) * k; at.z = a[1] + (b[1] - a[1]) * k; k = Math.max(1e-6, b[2] - a[2]); at.dx = (b[0] - a[0]) / k; at.dz = (b[1] - a[1]) / k; at.a = Math.atan2(at.dx, at.dz);
    }
    function where(p, t) {
      while (p.legs.length > 1 && p.legs[0].t2 <= t) p.legs.shift(); p.leg = p.legs[0];
      if (p.trip) { if (t < p.trip.end) return onTrip(p.trip, t); p.trip = null; }
      return onLeg(p, p.leg, t);
    }
    function onLeg(p, g, t) {
      var q = g.place, d, k; at.sit = 0; at.walk = t < g.t1 && !!g.path;
      if (at.walk) { d = Math.max(0, t - g.t0 - TURN) * WP.PACE; along(g.path, d, g); at.left = g.len - d; }
      else {
        at.x = q.x; at.z = q.z; at.dx = at.dz = 0; at.a = q.a; at.left = 0;
        if (p.guard) at.a += 0.6 * Math.sin((t - g.t1) * 0.8);          // a guard at a post looks from side to side
        if (q.kind === 'sit') { k = Math.min(1, (t - g.t1 - 0.35) / SIT, (g.t2 - t - 0.1) / SIT); k = clamp(k, 0, 1); at.sit = k = k * k * (3 - 2 * k); at.x += (q.sx - q.x) * k; at.z += (q.sz - q.z) * k; }
      }
      return at;
    }
    // ---- trips: something happened to a visitor in an online round. parts: [{ t, x, z, a } to stand there, { t, path, v } to go down a path], each until the
    // next begins; end: when they are back at a stop of their own timetable. Everything in one comes from the timetable, the time it began and
    // dice of its own, so every browser makes the same trip, however late it hears of it.
    function onTrip(trip, t) {
      var i = trip.parts.length - 1, q, d; while (i > 0 && trip.parts[i].t > t) i--; q = trip.parts[i]; at.sit = 0; at.walk = !!q.path;
      if (q.path) { d = Math.min(q.path.len, Math.max(0, t - q.t) * q.v); along(q.path.pts, d, q); at.left = q.path.len - d; if (at.left <= 0) at.walk = false; } else { at.x = q.x; at.z = q.z; at.a = q.a; at.dx = at.dz = 0; at.left = 0; }
      return at;
    }
    function there(p, t) { var i = 0; if (p.trip && t < p.trip.end) return onTrip(p.trip, t); while (i < p.legs.length - 1 && p.legs[i].t2 <= t) i++; return onLeg(p, p.legs[i], t); }
    // home(p, trip, x, z, t): from (x, z) at t, on to the first of their own stops they can still be at
    function home(p, trip, x, z, t) {
      var c = floor.on('visitor', x, z), n, i, g, w, t1, v = WP.PACE * 1.1; for (n = 0; n < 12; n++) {
        for (i = 0; i < p.legs.length; i++) { g = p.legs[i]; if (g.t2 < t + 2) continue; w = floor.way('visitor', c, g.place); if (!w) continue; t1 = t + w.len / v; if (Math.max(t1, g.t1) > g.t2 - 1) continue; if (w.pts.length > 1) trip.parts.push({ t: t, path: w, v: v, k: 0 }); trip.parts.push({ t: t1, x: g.place.x, z: g.place.z, a: g.place.a }); trip.end = Math.max(t1, g.t1) + 0.01; p.trip = trip; return; }
        plan(until(p));                                // none of those: see what they do next
      }
    }
    function seize(p, t, x, z) {
      if (!p || p.guard || p.net || time - t > 40) return; var s = there(p, t), q = { t: t, x: s.x, z: s.z, a: Math.atan2(x - s.x, z - s.z) }; p.trip = null; home(p, { parts: [q], end: 0, held: t + 2.6 }, q.x, q.z, t + 2.6);
    }
    var REFUGE = null;
    function rush(t, x, z, far, salt) {
      if (time - t > 40) return; c.wild = Math.max(c.wild, 7); if (!REFUGE) refuges();
      people.slice().forEach(function (p) {
        if (p.guard || p.net || (p.trip && t < p.trip.end)) return; var s = there(p, t), dx = s.x - x, dz = s.z - z, r, best = null, bd = -1e9, w, len, q, sx = s.x, sz = s.z; if (s.sit > 0.02 || dx * dx + dz * dz > far * far) return;
        r = dice((salt | 0) ^ (p.n + 1) * 7919); q = { t: t, x: sx, z: sz, a: Math.atan2(-dx, -dz) }; var go = t + r() * 0.7;
        REFUGE.forEach(function (f) { var a = (f.x - sx) * (f.x - sx) + (f.z - sz) * (f.z - sz), b = (f.x - x) * (f.x - x) + (f.z - z) * (f.z - z), k = b - a * 0.4 + r() * 60; if (a > 36 && a < 520 && k > bd) { bd = k; best = f; } });
        w = best && floor.way('visitor', floor.on('visitor', sx, sz), best); if (!w || w.pts.length < 2) return;
        len = Math.min(w.len, 6 * FLEE); w = cut(w, len); best = w.pts[w.pts.length - 1]; home(p, { parts: [q, { t: go, path: w, v: FLEE, k: 0 }, { t: go + w.len / FLEE, x: best[0], z: best[1], a: Math.atan2(x - best[0], z - best[1]) }], end: 0 }, best[0], best[1], go + w.len / FLEE + 1.5 + r() * 3);
      });
    }
    function cut(w, len) { if (w.len <= len) return w; var o = [], i; for (i = 0; i < w.pts.length && w.pts[i][2] < len; i++) o.push(w.pts[i]); along(w.pts, len, { k: 0 }); o.push([at.x, at.z, len]); return { pts: o, len: len }; }
    // somewhere to run to: one place in every public room, their maps worked out beforehand
    function refuges() { var got = {}; REFUGE = floor.places.filter(function (q) { if (q.shut || q.kind === 'sit' || q.room === 'steps' || got[q.room]) return false; got[q.room] = true; floor.field('visitor', q); return true; }); }

    // ------------------------------------------------------------------ the last step: what this browser makes of it
    var gawp = null, push = { x: 0, z: 0 }, box = { x: 0, z: 0 }, LANE = 0.2;
    // will: which way the player wants to go, m/s. Whoever stands or walks in that way steps to one side, and to the other if there is no room there
    function aside(p, dx, dz, d, will, dt) {
      var go = will ? Math.sqrt(will.x * will.x + will.z * will.z) : 0, nx, nz; if (go < 0.4 || p.sit > 0.1 || p.seated || p.ctl || (dx * will.x + dz * will.z) / (d * go) < 0.3) { p.press = 0; return; }
      nx = -will.z / go; nz = will.x / go; if (!p.press) p.way = dx * nx + dz * nz < 0 ? -1 : 1; p.press = (p.press || 0) + dt; if (p.press > 1) { p.press = 0.01; p.way = -p.way; }
      p.ox += nx * p.way * dt * 2.6; p.oz += nz * p.way * dt * 2.6;
    }
    function step(dt, me, radius, will) {
      if (tock && dt > 0) { d = tock(); if (d > time + 1 || d < time - 2) people.forEach(function (q) { q.live = false; }); time = d < time - 2 ? time : Math.max(time, d); } else time += dt;
      if (c.wild > 0) c.wild -= dt; plan(time); if (dt > 0) { plan(time + 5, 1); floor.warm(0.6); }
      var i, j, p, q, w, x, z, dx, dz, d, r, k, s, live, wx, wz, seat; push.x = push.z = 0;
      for (i = 0; i < people.length; i++) {
        p = people[i]; if (p.gone) { p.live = false; continue; } if (p.flee && dt > 0) run(p, dt); if (p.ctl) { if (typeof p.ctl.face === 'number') swing(p, dt); p.tx = p.x; p.tz = p.z; p.sit = p.lx = p.lz = p.dx = p.dz = 0; p.walk = p.seated = false; p.live = true; continue; }
        w = where(p, time); p.tx = w.x; p.tz = w.z; p.sit = w.sit; p.walk = w.walk; p.want = w.a; p.lx = p.lz = 0;
        if (w.walk) { k = Math.min(1, w.left / 0.8, Math.max(0, p.leg.len - w.left) / 0.8); p.lx = -w.dz * LANE * k; p.lz = w.dx * LANE * k; p.dx = w.dx; p.dz = w.dz; } else p.dx = p.dz = 0;      // keep right
        dx = p.x - me.x; dz = p.z - me.z; live = p.live = p.shown || dx * dx + dz * dz < 200;
        if (!live) { p.ox = p.oz = 0; p.vx = (p.tx - p.x) / Math.max(dt, 1e-3); p.vz = (p.tz - p.z) / Math.max(dt, 1e-3); p.x = p.tx; p.z = p.tz; p.yaw = p.want; p.go = w.walk ? WP.PACE : 0; }
      }
      if (dt <= 0) return push;
      for (i = 0; i < people.length; i++) {            // make room for each other
        p = people[i]; if (!p.live) continue;
        for (j = i + 1; j < people.length; j++) {
          q = people[j]; if (!q.live) continue; dx = q.x - p.x; dz = q.z - p.z; d = dx * dx + dz * dz; if (d > 6.3) continue; d = Math.sqrt(d) || 0.01;
          if (d < 2 * RAD + 0.04) {
            k = (2 * RAD + 0.04 - d) * (1 - Math.exp(-dt * 45)); r = give(p) + give(q); if (!r) continue; dx /= d; dz /= d;
            if (p.walk && dx * p.dx + dz * p.dz > 0.7) { s = dx; dx -= dz * 0.8; dz += s * 0.8; }      // square on: slip past, not back
            s = give(p) / r; p.ox -= dx * k * s; p.oz -= dz * k * s; s = give(q) / r; q.ox += dx * k * s; q.oz += dz * k * s;
          }
          if (p.walk) dodge(p, q, dt); if (q.walk) dodge(q, p, dt);
        }
        dx = p.x - me.x; dz = p.z - me.z; d = Math.sqrt(dx * dx + dz * dz) || 0.01; r = RAD + radius; if (d < r + 0.12) aside(p, dx, dz, d, will, dt); else p.press = 0;
        if (d < r) {                                   // the player: whoever is walking or standing gives way a little, whoever sits does not
          s = p.sit > 0.1 || p.ctl ? 0 : p.walk ? 0.6 : 0.3; k = r - d; push.x -= dx / d * k * (1 - s); push.z -= dz / d * k * (1 - s); p.ox += dx / d * k * s; p.oz += dz / d * k * s;
        } else if (p.walk) dodge(p, me, dt);
      }
      for (i = 0; i < people.length; i++) {
        p = people[i]; if (!p.live || p.ctl) continue;
        k = Math.exp(-dt * (p.walk ? 0.9 : 1.6)); p.ox *= k; p.oz *= k; d = Math.sqrt(p.ox * p.ox + p.oz * p.oz); if (d > 0.9) { p.ox *= 0.9 / d; p.oz *= 0.9 / d; }
        // aside from the timetable's spot only as far as the floor allows; then ease over to it
        x = p.x; z = p.z; seat = p.sit > 0 || p.seated; box.x = p.tx; box.z = p.tz; if (seat) { box.x += p.ox; box.z += p.oz; } else { MAP.move(box, p.lx + p.ox, p.lz + p.oz, RAD); p.ox = box.x - p.tx - p.lx; p.oz = box.z - p.tz - p.lz; }
        k = 1 - Math.exp(-dt * 7); wx = (box.x - x) * k; wz = (box.z - z) * k; d = Math.sqrt(wx * wx + wz * wz); s = (p.trip ? 4.6 : 2.1) * dt; if (d > s) { wx *= s / d; wz *= s / d; }
        if (seat || d > 0.9 * k) { p.x += wx; p.z += wz; p.seated = p.sit > 0 || (seat && MAP.blocked(p.x, p.z)); }                  // on and off a bench, which is blocked floor (or left a long way behind)
        else { box.x = x; box.z = z; MAP.move(box, wx, wz, RAD); p.x = box.x; p.z = box.z; }
        k = 1 - Math.exp(-dt * 9); p.vx += ((p.x - x) / dt - p.vx) * k; p.vz += ((p.z - z) / dt - p.vz) * k; p.go = Math.sqrt(p.vx * p.vx + p.vz * p.vz);
        s = p.walk && p.go > 0.35 ? Math.atan2(p.vx, p.vz) : gawp && !p.walk && !p.guard && p.sit < 0.1 && (gawp.x - p.x) * (gawp.x - p.x) + (gawp.z - p.z) * (gawp.z - p.z) < 20 ? Math.atan2(gawp.x - p.x, gawp.z - p.z) : p.want; p.yaw = wrap(p.yaw + clamp(wrap(s - p.yaw) * (1 - Math.exp(-dt * (p.walk ? 9 : 5))), -7 * dt, 7 * dt));
      }
      return push;
    }
    function give(p) { return p.trip && time < p.trip.held ? 0 : p.flee ? 0.5 : p.sit > 0.1 || p.ctl ? 0 : p.walk ? 1 : 0.25; }
    // someone ahead, a second or so away and in the way: start drifting to the side they are not on
    function dodge(p, q, dt) {
      var dx = q.x - p.x, dz = q.z - p.z, on = dx * p.dx + dz * p.dz, side = dx * -p.dz + dz * p.dx, gap = 2 * RAD + 0.12, s;      // side: how far to the right of our line they are
      if (on < 0.1 || on > 1.7 || Math.abs(side) > gap) return;
      s = (side > 0.06 ? -1 : 1) * (1 - Math.abs(side) / gap) * dt * 1.5; p.ox += -p.dz * s; p.oz += p.dx * s;
    }

    // ------------------------------------------------------------------ the bodies, made a kind at a time
    var kinds = {}, wantKinds = [], spot = new T.Vector3(), ball = new T.Sphere(), frustum = new T.Frustum(), pv = new T.Matrix4(), NEAR = o.phone ? 4.2 : 7, tick = 0, blobs, M = new T.Matrix4(), stats = { shown: 0, far: 0, posed: 0 };
    var spare = {}, CAP = people.length + 12;
    function kindOf(p) { return p.guard && p.wear ? p.id + '/' + p.wear : p.id; }
    function wanted(p) { var k = kindOf(p); if (!kinds[k] && wantKinds.indexOf(k) < 0) wantKinds.push(k); }
    people.forEach(wanted);
    function make(p) {
      if (p.fig) return p.fig; var k = kindOf(p), def = kinds[k], old = spare[k] && spare[k].pop(); if (old) { p.fig = old.fig; p.solid = old.solid; p.soft = old.soft; p.isFar = old.isFar; return p.fig; }
      if (!def) { def = kinds[k] = WP.castMember(p.id, p.guard ? p.wear || o.wear : undefined); if (o.phone) def.atlas = 512; }
      p.fig = Fig.create(def, { seed: p.seed, anim: 'idle' }); return p.fig;
    }
    function shelve(p) {                               // out of the scene, and the body kept for the next of that kind
      var f = p.fig, k = kindOf(p); if (!f) return; ['tube', 'pad', 'easel'].forEach(function (n) { WP.gear.put(f, n, false); }); scene.remove(f.root); if (p.faded) { f.mesh.material = p.solid; p.faded = false; } f.root.visible = true;
      (spare[k] = spare[k] || []).push({ fig: f, solid: p.solid, soft: p.soft, isFar: p.isFar }); p.fig = null; p.shown = false;
    }
    // disguise(p, id): one visitor, from now on, looks like another of them. For when nobody is looking
    function disguise(p, id) { if (p.id === id) return; shelve(p); p.id = id; wanted(p); }
    // dress(outfit): every guard in another outfit (guardwear.js), without starting again
    function dress(wear) {
      o.wear = wear; people.forEach(function (p) {
        if (!p.guard || p.wear) return; delete kinds[p.id]; (spare[p.id] || []).forEach(function (q) { q.fig.dispose(); }); delete spare[p.id]; wanted(p); if (!p.fig) return;
        p.fig.dispose(); p.fig = p.solid = p.soft = null; p.faded = p.isFar = p.shown = false;
      });
    }
    // ready(): build one more kind of person; false when there is nothing left to do
    function ready() { var i, id = wantKinds.shift(); if (!id) return false; for (i = 0; i < people.length; i++) if (kindOf(people[i]) === id) make(people[i]); return true; }
    if (o.blob) { blobs = new T.InstancedMesh(o.blob.geometry, o.blob.material, CAP); blobs.frustumCulled = false; blobs.renderOrder = 1.5; blobs.count = 0; scene.add(blobs); }
    function inView(x, z) {                            // is this spot in a room that is being drawn (either room, in a doorway)?
      var c = MAP.cj(z) * MAP.W + MAP.ci(x), d = MAP.door[c], R; if (d) { d = MAP.DOORS[d - 1]; return !!(world.shown[d.a] || world.shown[d.b]); }
      R = MAP.at(x, z); return !!R && !!world.shown[R.id];
    }
    function act(p, f) {
      var st = p.trip && time < p.trip.held ? 'caught' : p.ctl && p.ctl.anim ? p.ctl.anim : (p.ctl || p.trip) && p.go > 2.42 ? 'run' : p.sit > 0.45 ? 'sit' : p.go > 0.28 ? 'walk' : p.walk || p.sit > 0 ? 'idle' : null, k = p.leg.place.kind, since = time - p.leg.t1;
      if (!st) st = (k === 'art' || k === 'look') && since > 0.5 && (time + p.seed * 40) % 17 < 12 ? 'admire' : 'idle';
      if (st === 'reach' && p.guard) st = 'arrest';           // (a guard's hands are never on a picture: that is somebody's collar)
      p.state = st; f.play(st, st === 'sit' ? 0.45 : st === 'walk' ? 0.22 : st === 'arrest' ? 0.16 : 0.4); f.rate = st === 'walk' ? clamp(p.go / f.walkSpeed, 0.2, 2.6) : st === 'run' ? clamp(p.go / f.runSpeed, 0.6, 2) : 1;
    }
    // veil(p, c, me): how much of p to draw. Whoever stands between the camera and the player, or right at the camera, turns see-through; a guard less so
    function veil(p, c, me, y) {
      var s = Math.sqrt((c.x - p.x) * (c.x - p.x) + (c.y - y) * (c.y - y) + (c.z - p.z) * (c.z - p.z)), a = clamp((s - 0.6) / 1, 0, 1), dx, dz, L, t, side, k; if (!me) return clamp((s - 0.5) / 0.45, 0, 1);
      dx = me.x - c.x; dz = me.z - c.z; L = Math.sqrt(dx * dx + dz * dz); if (L < 0.6) return a; dx /= L; dz /= L; t = (p.x - c.x) * dx + (p.z - c.z) * dz; if (t < 0.1 || t > L - 0.3) return a;
      if (c.y + (1.0 - c.y) * t / L > 1.75) return a;                                                         // the camera looks over their head
      side = Math.abs((p.x - c.x) * dz - (p.z - c.z) * dx); k = clamp((0.4 + 0.42 * t / L - side) / 0.28, 0, 1); return Math.min(a, 1 - k * (p.guard ? 0.5 : 0.78));
    }
    function draw(dt, camera, everyone, me, now) {
      var i, p, f, d, k, far, see, n = 0, c = camera.position, near, y, s, gap; tick++; stats.shown = stats.far = stats.posed = 0;
      pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse.copy(camera.matrixWorld).invert()); frustum.setFromProjectionMatrix(pv);
      for (i = 0; i < people.length; i++) {
        p = people[i]; if (p.gone) continue; p.clock += dt; see = everyone || inView(p.x, p.z) || inView(p.x + 0.4, p.z) || inView(p.x - 0.4, p.z) || inView(p.x, p.z + 0.4) || inView(p.x, p.z - 0.4);
        if (see) { ball.center.set(p.x, 0.75, p.z); ball.radius = 1.2; see = frustum.intersectsSphere(ball); }
        f = p.fig;
        if (see && !f) {                               // someone not made yet: at once if their kind has been, or if they are close; else their kind is next
          k = kindOf(p); if (kinds[k] || everyone || c.distanceTo(ball.center) < 9) f = make(p); else if (wantKinds[0] !== k) { s = wantKinds.indexOf(k); if (s > 0) { wantKinds.splice(s, 1); wantKinds.unshift(k); } }
        }
        if (!f) continue;
        if (!see) { if (p.shown) { p.shown = false; scene.remove(f.root); } continue; }
        d = c.distanceTo(ball.center); if (!p.shown) { p.shown = true; scene.add(f.root); p.clock = Math.max(p.clock, 0.02); gap = 0; } else gap = d < NEAR ? 0 : d < NEAR * 2.2 ? 1 : 2;
        stats.shown++; f.root.position.set(p.x, 0, p.z); f.root.rotation.y = p.yaw;
        far = d > NEAR * (p.isFar ? 0.9 : 1); if (far !== p.isFar) { p.isFar = far; f.far(far); } if (far) stats.far++;
        if (dt > 0 && gap && (tick + i) % (gap + 1)) { /* not this frame */ } else { act(p, f); f.update(Math.min(0.1, p.clock)); p.clock = 0; stats.posed++; carry(p, f, 'tube'); carry(p, f, 'pad'); carry(p, f, 'easel'); if (p.peek) WP.gear.look(f, p.peek); if (f.gear) WP.gear.follow(f); }
        // someone between the camera and the player turns see-through before the camera is inside them
        near = veil(p, c, me, clamp(c.y, 0.3, f.height - 0.25)); p.veil = p.veil === undefined || now || !dt ? near : p.veil + (near - p.veil) * (1 - Math.exp(-dt * 11)); if (p.veil > 0.985) p.veil = 1; fade(p, f, p.veil);
        if (blobs && n < CAP) { s = p.fig.def.build.round.belly; M.makeRotationX(-PI / 2); M.scale(spot.set(s * 3.1, s * 2.7, 1)); M.setPosition(p.x, 0.041, p.z); blobs.setMatrixAt(n++, M); }
      }
      if (blobs) { blobs.count = n; blobs.instanceMatrix.needsUpdate = true; }
    }
    function carry(p, f, n) { var on = p[n]; if (on ? !(f.gear && f.gear[n] && f.gear[n].g.visible) : f.gear && f.gear[n] && f.gear[n].g.visible) WP.gear.put(f, n, on); }
    function fade(p, f, a) {
      if (a >= 1) { if (p.faded) { f.mesh.material = p.solid; f.mesh.renderOrder = 0; p.faded = false; f.root.visible = true; stow(f, false); } return; }
      if (!p.solid) { p.solid = f.mesh.material; f.own(); p.soft = f.mesh.material; p.soft.transparent = true; }
      if (!p.faded) { f.mesh.material = p.soft; f.mesh.renderOrder = 5; p.faded = true; }      // drawn after the player (3), who would otherwise be hidden by someone hardly there
      p.soft.opacity = a; f.root.visible = a > 0.03; stow(f, a < 0.6);
    }
    function stow(f, on) {                             // what they carry has no see-through version: it is left out until they are solid again
      if (!f.gear || !!f.stowed === on) return; f.stowed = on; Object.keys(f.gear).forEach(function (n) { var g = f.gear[n] && f.gear[n].g; if (g) g.traverse(function (m) { m.layers.set(on ? 1 : 0); }); });
    }
    function open(q) {
      people.forEach(shelve); people.length = 0; o.visitors = q.visitors; o.guards = q.guards; o.seed = q.seed; o.party = q.party || null; o.shut = q.shut || ''; tock = null; gawp = null; c.wild = 0; cast(); begin(q.time || 0); tock = q.clock || null; people.forEach(wanted); if (tock) refuges();
    }
    function begin(t) { time = t; plan(t); people.forEach(function (p) { p.live = false; }); step(0, { x: -99, z: -99 }, 0); }
    function add(id, guard, wear) {
      var place = { n: -1, kind: '', x: 0, z: 0, room: '', clash: [], a: 0 }, p = { n: 900 + extra++, id: id, guard: guard, wear: wear || null, net: true, tube: false, pad: false, easel: false, gone: false, flee: null, kind: guard ? 'guard' : 'visitor', lately: [], place: place, seed: (extra * 0.37) % 1, x: -60, z: -60, yaw: 0, ox: 0, oz: 0, vx: 0, vz: 0, go: 0, state: 'idle', up: 0, fig: null, shown: false, clock: 0, ctl: { anim: null } };
      p.legs = [{ t0: time, t1: time, t2: Infinity, path: null, len: 0, place: place, k: 0 }]; p.leg = p.legs[0]; people.push(p); wanted(p); return p;
    }
    function drop(p) { var i = people.indexOf(p); if (i < 0) return; shelve(p); people.splice(i, 1); }
    var c = { wild: 0 }; begin(o.time || 0);
    var all = { people: people, looks: types, step: step, draw: draw, ready: ready, dress: dress, disguise: disguise, take: take, back: back, through: through, gawp: function (at) { gawp = at; }, where: where, plan: plan, floor: floor, stats: stats, time: function (t) { if (t !== undefined) { time = t; plan(t); people.forEach(function (p) { p.live = false; }); } return time; }, panic: panic, gone: gone, open: open, add: add, drop: drop, seize: seize, rush: rush, there: function (p, t) { var q = there(p, t); return { x: q.x, z: q.z, a: q.a, walk: q.walk, sit: q.sit }; } }; for (var k in all) c[k] = all[k]; return c;
  };
})();
