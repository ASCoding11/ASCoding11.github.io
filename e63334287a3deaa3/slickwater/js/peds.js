/*
 * People on the sidewalks (RP.Peds). They walk from corner to corner along both sides of every street, wait at crossings for the walk signal,
 * stop at windows, look at their phones, talk in pairs, hail cabs; they notice what happens, a moment late, and run, duck, dive, film or shout.
 * Nobody is ever killed: knocked down, they get up again and say what they think of it.
 *
 *   Peds.list                          everybody (m: pos, yaw, speed, state, look …). Peds.n() how many, Peds.road those on the roadway (traffic stops)
 *   Peds.add(spot, { mood, at, car, robbed, keep }) → m    somebody steps out here. mood: 'walk' | 'run' | 'angry' | 'stand' | 'cower' | 'film'
 *   Peds.remove(m) · Peds.release(m)   gone at once · keep no longer: goes on like everybody else
 *   Peds.near(x, z, r, fn)             fn(m, metres) for each one near a place
 *   Peds.scare(x, z, r, k, kind)       something happened there: k 1 a surprise, 2 a fright, 3 fear for their life; kind 'shot' 'fight' 'crash' 'car'
 *   Peds.call(m, secs, done)           this one takes out a phone and calls it in; done(true) after secs, done(false) when somebody stopped them
 *   Peds.act(m, pose, secs, face)      stand still like that: 'idle' 'text' 'talk' 'listen' 'phone' 'cower'; face: a point to look at
 *   Peds.go(m, x, z, speed, then)      walk straight there (a few metres: to a door, to a car)
 *   Peds.say(m, 'line')                a line under the picture, if you're near enough to hear it
 *   Peds.want(), Peds.density          how many there should be round here now; 1 is normal (a mission may thin them out)
 * m.scare(from, k), m.knock(vx, vz), m.takeDamage(...) are what cars, fists and bullets call. m.keep: never taken away, never sent anywhere.
 *
 * Near ones (RP.Peds.A.actors of them) are full actors in G.ents; the others are drawn by RP.Crowd. Everybody lives by the same rules.
 */
(function () {
  'use strict';
  var G = RP.G, M = RP.M, X = RP.Peds = { list: [], road: [], density: 1, came: 0, went: 0 }, L = X.list, PI = Math.PI;
  var A = X.A = { many: { low: 50, medium: 122, high: 165 }, actors: { low: 6, medium: 8, high: 20 }, actorR: { low: 14, medium: 24, high: 34 }, far: { low: 70, medium: 105, high: 130 }, calm: 1.38, react: [0.1, 0.6] };
  function R() { return RP.Roads; }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function qn() { return RP.R && RP.R.qname || 'medium'; }
  function kindAt(x, z) { return RP.City && RP.City.kind ? RP.City.kind(x, z) : 1; }
  function floor(x, z) { return RP.City && RP.City.floor ? Math.max(0, RP.City.floor(x, z)) : 0.15; }

  // ------------------------------------------------------------------ sidewalks: both sides of every street, how wide they are, and the corners
  var WALK = [0, 1, 1, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1], sides = new Map(), rings = new Map(), _p = { x: 0, y: 0, z: 0, yaw: 0 }, _o = { x: 0, y: 0, z: 0, yaw: 0 };
  function side(e, sd) { var k = e.i * 2 + (sd > 0 ? 1 : 0), w = sides.get(k); if (!w) sides.set(k, w = { e: e, sd: sd, r: [], half: sd > 0 ? e.wr : e.wl, okT: -1e9, ok: false }); return w; }
  // from how far to how far beyond the curb one can walk at s (metres), measured from the city's own ground, every five metres
  var few = 0; function fronts(w, i, r) { if (few <= 0) return;   // shop fronts, stoops and what stands along them come further out than the lots do: known once their walls are there
    R().at(w.e, M.clamp(i * 5, 0, w.e.L), w.sd * (w.half + r[1]), _o); if (!RP.Collide || !RP.Collide.ready(_o.x, _o.z) || Math.hypot(_o.x - G.focus.x, _o.z - G.focus.z) > 90) return; r[3] = 1; few--; if (full(w, i, r) || r[2] < 1) return; var lo = r[0], hi = r[1], j, d, k = 9;
    for (j = -1; j < 2; j++) { var open = false; for (d = lo; d < hi + 0.15; d += 0.2) { R().at(w.e, M.clamp(i * 5 + j * 2.2, 0, w.e.L), w.sd * (w.half + d), _o); var y = floor(_o.x, _o.z); if (!RP.W.blocked(_o.x, (y == null ? 0.15 : y) + 0.25, _o.z, 0.3, 1.3)) open = true; else if (open && d > lo + (hi - lo) * 0.45) { k = Math.min(k, d - 0.2); break; } } }   // (from the curb outward: the walls are thin, and behind them it is free again)
    if (k < hi) { r[1] = Math.max(k, lo); if (r[0] > r[1]) r[0] = r[1]; }
  }
  // Does something fill the whole width here, from the curb to the houses (a stoop does, on some old streets)? Then the way leads round it, a step
  // down into the gutter, between it and the parked cars; r[4]: so it is here
  function free(w, s, d) { R().at(w.e, M.clamp(s, 0, w.e.L), w.sd * (w.half + d), _o); return !RP.W.blocked(_o.x, 0.4, _o.z, 0.28, 1.2); }
  function full(w, i, r) {
    var j, d, s, shut = false, hi = Math.max(r[1], 2.4), b; for (j = -2; j < 3 && !shut; j++) { s = i * 5 + j * 1.1; if (s < 1 || s > w.e.L - 1) continue; R().at(w.e, s, w.sd * (w.half + 1), _o); if (!WALK[kindAt(_o.x, _o.z)]) continue; for (d = 0.3; d <= hi; d += 0.3) if (free(w, s, d)) break; shut = d > hi; }
    if (!shut) return false; for (d = -0.5; d > -1.9; d -= 0.2) { for (b = 0, j = -2; j < 3; j++) if (!free(w, i * 5 + j * 1.1, d)) b++; if (!b) { r[0] = r[1] = d; r[2] = Math.max(r[2], 0.5); r[4] = 1; return true; } } r[2] = 0; return true;   // (no way at all: r[2] 0)
  }
  function range(w, s) {
    var i = Math.max(0, Math.round(s / 5)), r = w.r[i]; if (r) { if (!r[3]) fronts(w, i, r); return r; } var a = -1, n = 0, wide = 0, first = -1, d, j, k, ok;
    for (d = 0.5; d < 13; d += 0.5) {   // the widest way that's open all along, five metres either way: tree beds lie in the middle of some sidewalks
      ok = true; for (j = -4; j < 5 && ok; j++) { R().at(w.e, M.clamp(i * 5 + j * 1.25, 0, w.e.L), w.sd * (w.half + d), _o); k = kindAt(_o.x, _o.z); if (!WALK[k]) ok = false; }
      if (ok) { if (first < 0) first = d; n++; if ((n - 1) * 0.5 > wide || a < 0) { wide = (n - 1) * 0.5; a = d - wide; } } else { n = 0; if (k !== 11 && first >= 0 || d > 4 && first < 0) break; } if (d > 7 && k !== 6 && k !== 11) break; }
    if (a < 0) r = null; else { var b = a + wide, in0 = a > first ? 0.45 : 1.5; r = wide > 2.9 ? [a + in0, b - 0.45] : wide > 1.2 ? [a + Math.min(in0, 0.55), b - 0.4] : [a + wide / 2, a + wide / 2]; if (r[1] < r[0]) r[1] = r[0] = (r[0] + r[1]) / 2; r[2] = wide; }
    r = r || [0.9, 0.9, 0]; if (!RP.City || !RP.City.at || RP.City.at(_o.x, _o.z)) w.r[i] = r; return r;
  }
  function good(w) { if (w.okT > G.time - 20) return w.ok; var e = w.e; R().at(e, e.L / 2, 0, _o); w.ok = false; if (RP.City && RP.City.at && !RP.City.at(_o.x, _o.z)) return false; w.okT = G.time; if (e.kind !== 'street' && e.kind !== 'park' || e.deck || e.over || e.far || e.L < 5) return false; var n = 0, k = 0, s0 = Math.min(ringAt(e.a, e, true) + 6, e.L * 0.4), s1 = Math.max(e.L - ringAt(e.b, e, false) - 6, e.L * 0.6); for (var s = s0; s <= s1; s += Math.max(5, (s1 - s0) / 5.01)) { k++;   // (between the crossings: an avenue is wide)
    if (range(w, s)[2] >= 0.5) n++; } return (w.ok = n / k > 0.7); }
  function at(w, s, f, out) { var i = M.clamp(s / 5, 0, w.e.L / 5), a = range(w, Math.floor(i) * 5), b = range(w, Math.ceil(i) * 5), t = i - Math.floor(i), lo = a[0] + (b[0] - a[0]) * t, hi = a[1] + (b[1] - a[1]) * t; return R().at(w.e, M.clamp(s, 0, w.e.L), w.sd * (w.half + lo + (hi - lo) * f), out); }
  // the streets that meet at a junction, in order round it (each next one is to the right of the one before, as seen going out)
  function ring(n) {
    var o = rings.get(n); if (o) return o; var N = R().N[n]; o = N.e.map(function (i) { var e = R().E[i], a = e.a === n, y = R().at(e, a ? Math.min(4, e.L / 2) : Math.max(e.L - 4, e.L / 2), 0, _o).yaw + (a ? 0 : PI), d = a ? e.da : e.db, s = a ? e.sa : e.sb; return { e: e, a: a, yaw: M.wrap(y), at: s - d > 2.5 ? (s + d) / 2 : Math.min(e.L / 2, Math.max(d, 1) + 1.6), c: a ? e.ca : e.cb, sea: e.kind === 'highway' }; });
    o.sort(function (p, q) { return q.yaw - p.yaw; }); rings.set(n, o); return o;
  }
  function spot(q, r, off, j, out) { return R().at(q.e, q.a ? q.at + j : q.e.L - q.at - j, (q.a ? r : -r) * ((q.a ? r : -r) > 0 ? q.e.wr + off : q.e.wl + off), out); }   // (beside street q at its crossing, on its right (r 1) or left going out)

  // ------------------------------------------------------------------ somebody
  var UID = 0;
  function make(x, z, yaw) {
    var T = window.THREE, m = { id: ++UID, ped: true, civ: true, team: 'civ', alive: true, radius: 0.3, pos: T && T.Vector3 ? new T.Vector3(x, floor(x, z), z) : { x: x, y: 0, z: z }, yaw: yaw || 0, speed: 0, state: 'go', w: null, dir: 1, s: 0, f: Math.random(), q: [], tx: x, tz: z, top: rnd(1.12, 1.62), run: rnd(4.1, 5.4), bold: Math.random(),
      pose: 'idle', t: 0, next: rnd(6, 40), fear: 0, react: 0, plan: null, from: null, face: null, mate: null, lead: null, actor: null, h: null, ph: Math.random(), scale: rnd(0.96, 1.05), off: 0, near: 99, side: 0, stuck: 0, hits: 0, keep: false, think: Math.random() * 0.25, vx: 0, vz: 0, jit: rnd(-1.1, 1.1), y: 0, call: null, moved: 0 };
    m.y = m.pos.y; m.scare = function (from, k) { fright(m, from, k == null ? 3 : k >= 4 ? 3 : k, 'car'); }; m.knock = function (vx, vz) { knock(m, vx, vz); }; m.takeDamage = function (a, i) { hurt(m, a, i); }; return m;
  }
  // who they are: a place in the crowd (js/crowd.js), which gives them a body nobody near has. Bodies arrive while the game runs, so
  // the first ones may have to wait a moment, and one that's out of sight later gets a rarer body than the few there were at first
  var ACT = { idle: 'stand', text: 'text', talk: 'chat', listen: 'chat', phone: 'phone', cower: 'cower', sit: 'cower', hide: 'cower', seat: 'sit', film: 'film', lean: 'lean', leanText: 'leanText' }, DO = { seat: 'sit', film: 'film', lean: 'lean', leanText: 'leanText' };   // (DO: js/motion.js's acts, for those near you)
  var bodyT = 0;
  function look(m) {
    var C = RP.Crowd, o = { x: m.pos.x, y: m.y, z: m.pos.z, yaw: m.yaw, kind: 'guest' }, h; if (!C || !C.add || C.ready() < 6 && G.time < bodyT) return; if (m.wantF != null) { var B = RP.Chars.KINDS.guest.filter(function (n) { return !!RP.Chars.BODIES[n].fem === m.wantF; }); o.body = B[Math.floor(Math.random() * B.length)]; } if (m.body) o.body = m.body; else if (m.wantF == null) o.body = outfit(m);
    if (m.asIs) o.tint = 0; h = C.add(o); if (!h) return; if (m.asIs) h.size = 1; h.far = true; m.h = h; morning(m, h); aged(m, h); if (C.again) { m.hn = C.ready(); m.scale = h.size; m.fem = !!RP.Chars.BODIES[h.body].fem; return; }   // (somebody who sat there a moment ago keeps their colours: js/idlers.js)
    var n = C.TINTS.length, best = 0, bs = 1e9, t, i, q, d; for (t = 0; t < n; t++) { var sc = Math.random() * 0.2; for (i = 0; i < L.length; i++) { q = L[i].h; if (!q || q === h || q.body !== h.body || q.tint !== t) continue; d = Math.abs(q.pos.x - h.pos.x) + Math.abs(q.pos.z - h.pos.z); sc += d < 90 ? 2 - d / 60 : 0.1; } if (sc < bs) { bs = sc; best = t; } } h.tint = m.asIs ? 0 : best;
    m.hn = C.ready(); m.scale = h.size; m.fem = !!RP.Chars.BODIES[h.body].fem;
  }
  // the old take their time: their own walk is made for about a metre a second, and at everyone else's pace its short steps look like hurrying. Whoever walks with them goes at their pace
  function aged(m, h) { if (m.aged) { m.top = m.aged[0]; m.run = m.aged[1]; m.aged = null; } if (h.style !== 'old') return; var o = m.mate || m.lead; m.aged = [m.top, m.run]; m.top = Math.min(m.top, 0.86 + 0.24 * m.bold); m.run = Math.min(m.run, 4.1); if (o) o.top = Math.min(o.top, m.top); }
  // in the morning they have a coffee in their hand; and where people live, they are out with the dog before work and again after it (js/dogs.js has the dogs)
  function morning(m, h) { var t = hour(); if (t > 6.3 && t < 10.5 && !h.carry && Math.random() < (rest() ? 0.16 : 0.26)) h.carry = 'coffee'; else if (S.shop && !h.carry && Math.random() < S.shop) h.carry = 'bag'; }
  function dogs() {
    var D = RP.Dogs, h = hour(), k = district(), z = G.focus.z, n = h > 6 && h < 9.5 ? 1 : h > 17.5 && h < 21 ? 0.6 : 0, i; if (!D || !D.give || !n || RP.touch || k !== 'village' && k !== 'soho' && k !== 'uptown' && !(k === 'midtown' && z > 1300 && G.focus.x < 420)) return; n = Math.round(n * (qn() === 'low' ? 4 : qn() === 'high' ? 11 : 9)); if (D.list.length >= n) return;
    for (i = 0; i < 12; i++) { var m = L[Math.floor(Math.random() * L.length)]; if (!m || !m.h || m.dog || m.keep || m.mate || m.lead || m.state !== 'go' || m.h.carry === 'stroller' || m.h.carry === 'bag' || m.seen && m.near < 60 && fresh <= 0) continue; m.noDog = true; m.top = Math.min(m.top, 1.35); D.give(m); return; }
  }
  // onto the nearest sidewalk, going the way it points most nearly. A sidewalk's line runs on through the crossing to the middle of it: only the part between the corners counts,
  // and one across the street only when there is nothing on this side
  function over(x, z, u, v) { for (var i = 1, n = Math.ceil(Math.hypot(u - x, v - z) / 1.5), k = 0; i < n; i++) { var a = x + (u - x) * i / n, b = z + (v - z) * i / n; if (kindAt(a, b) === 0 && off(a, b)) { if (++k > 1) return true; } } return false; }
  function join(m, yaw) {
    var N = R().near(m.pos.x, m.pos.z, 45), b = null, bs = 1e9, dry = WALK[kindAt(m.pos.x, m.pos.z)] || !off(m.pos.x, m.pos.z); for (var i = 0; i < N.length; i++) { var h = N[i]; for (var sd = -1; sd < 2; sd += 2) { var w = side(h.e, sd); if (!good(w)) continue; var s0 = ringAt(h.e.a, h.e, true), s1 = h.e.L - ringAt(h.e.b, h.e, false), s = s1 > s0 ? M.clamp(h.s, s0, s1) : h.e.L / 2; at(w, s, m.f, _p); var d = Math.hypot(_p.x - m.pos.x, _p.z - m.pos.z); if (d < bs && dry && over(m.pos.x, m.pos.z, _p.x, _p.z)) d += 30; if (d < bs) { bs = d; b = w; m.s = s; } } }
    if (!b) return false; m.w = b; R().at(b.e, m.s, 0, _p); m.dir = Math.cos((yaw == null ? m.yaw : yaw) - _p.yaw) >= 0 ? 1 : -1; m.q.length = 0; aim(m); return true;
  }
  function aim(m) { if (!m.w) return; var ahead = M.clamp(m.s + m.dir * (2.6 + m.speed * 0.5), 0, m.w.e.L), e = m.w.e, end = m.dir > 0 ? e.L - ahead : ahead, f = m.f; if (end < 14) f *= 0.35 + 0.65 * Math.max(0, end - 7) / 7; at(m.w, ahead, m.state === 'window' ? 1 : f, _p);
    if (m.state !== 'window') for (var u = 0; u < 5 && (Math.hypot(_p.x - m.pos.x, _p.z - m.pos.z) < 1.9 || ((_p.x - m.pos.x) * Math.sin(_p.yaw) + (_p.z - m.pos.z) * Math.cos(_p.yaw)) * m.dir < 0) && ahead > 0 && ahead < e.L; u++) { ahead = M.clamp(ahead + m.dir * 2, 0, e.L); at(m.w, ahead, f, _p); }   // (inside a sharp bend the sidewalk's line folds back on itself, and they'd go round in it: on to beyond the fold)
    m.tx = _p.x; m.tz = _p.z; m.rim = false;
    if (kindAt(m.tx, m.tz) === 0 && off(m.tx, m.tz) && !range(m.w, m.s)[4]) { var a = ashore(_p, m); if (a) { m.tx = a.x; m.tz = a.z; m.rim = end < 16 && Math.hypot(a.x - m.pos.x, a.z - m.pos.z) < 1.8; } } }   // (where the curb is rounded, the straight line of the sidewalk ends in the road; rim: this is as far as it goes, they are at the corner)

  // the sidewalk you come onto when you turn the corner at node n without crossing anything: null, or { w, dir: which way it is walked toward the corner }
  function bend(w, n) {
    var e = w.e, Q = ring(n), k = Q.length, i = 0, a = n === e.a, c, j, z; if (k < 2) return null; while (i < k && (Q[i].e !== e || Q[i].a !== a)) i++; if (i >= k) return null; c = (a ? w.sd : -w.sd) > 0; j = c ? (i + 1) % k : (i + k - 1) % k; z = Q[j]; if (z.e === e) return null;
    var v = side(z.e, z.a ? (c ? -1 : 1) : c ? 1 : -1); return good(v) ? { w: v, dir: z.a ? -1 : 1, at: z.at } : null;
  }
  // Columbus Circle is made of short pieces that meet every few metres, and nobody may cross at each of those: only where it is painted, southwest and south
  var RING = [[-316, -1118], [-294, -1098]];
  function shut(z) { if (z.shut == null) { z.shut = false; R().at(z.e, z.a ? z.at : z.e.L - z.at, 0, _o); if (Math.hypot(_o.x + 278, _o.z + 1138) < 52) { spot(z, -1, 0, 0, _o); var x = _o.x, y = _o.z; spot(z, 1, 0, 0, _o); x = (x + _o.x) / 2; y = (y + _o.z) / 2; z.shut = !RING.some(function (q) { return Math.hypot(q[0] - x, q[1] - y) < 9; }); } } return z.shut; }
  // where to wait and where to arrive: where the curb curves away from the street that is up to some metres farther out
  var ALONG = [0, 1.5, -1.5, 3, -3, 4.5, 6];
  function kerb(z, r, off, j, out) {
    spot(z, r, off, j, out); if (WALK[kindAt(out.x, out.z)] || kindAt(out.x, out.z) === 255) return;
    for (var d = 0; d < 6.5; d += 0.7) for (var i = 0; i < ALONG.length; i++) { spot(z, r, off + d, j + ALONG[i], out); if (WALK[kindAt(out.x, out.z)]) { spot(z, r, off + d + 0.4, j + ALONG[i], out); if (!WALK[kindAt(out.x, out.z)]) spot(z, r, off + d, j + ALONG[i], out); return; } }
    spot(z, r, off, j, out);
  }
  // at a corner: which way on, and what has to be crossed to get there
  function corner(m) {
    var e = m.w.e, n = m.dir > 0 ? e.b : e.a, Q = ring(n), k = Q.length, i = 0, a = n === e.a, r = a ? m.w.sd : -m.w.sd, j, c, best = null, sum = 0, opt = []; while (i < k && (Q[i].e !== e || Q[i].a !== a)) i++; if (i >= k) return false; c = r > 0 ? i : (i + k - 1) % k; var back = Q[i].yaw + PI;
    for (j = 0; j < k; j++) for (var s = -1; s < 2; s += 2) {
      var q = Q[j], w = side(q.e, q.a ? s : -s); if (j === i && (k > 1 || s !== r)) continue; if (!good(w)) continue; var g = s > 0 ? j : (j + k - 1) % k, cw = (g - c + k) % k, cc = (c - g + k) % k, bad = function (from, cnt, st) { var u = 0; for (var t = 0; t < cnt; t++) { var z = Q[st > 0 ? (from + 1 + t) % k : (from - t + k * 2) % k]; if (z.sea || z.e.kind === 'ramp' && !z.c) u++; else if (shut(z)) u += 100; } return u; }, b1 = bad(c, cw, 1), b2 = bad(c, cc, -1), st = b1 !== b2 ? (b1 < b2 ? 1 : -1) : cw !== cc ? (cw < cc ? 1 : -1) : Math.random() < 0.5 ? 1 : -1, cnt = st > 0 ? cw : cc; if (k > 2 && (st > 0 ? b1 : b2) || (st > 0 ? b1 : b2) > 99) continue; if (k === 1) cnt = 0;
      var co = Math.cos(q.yaw - back), away = 1; if (m.fear > 0 && m.from) { R().at(q.e, q.a ? Math.min(20, q.e.L) : Math.max(0, q.e.L - 20), 0, _o); away = Math.hypot(_o.x - m.from.x, _o.z - m.from.z) > Math.hypot(m.pos.x - m.from.x, m.pos.z - m.from.z) ? 6 : 0.1; }
      var wt = (co > 0.7 ? 5 : co > -0.4 ? 1.4 : 0.15) * (q.e.w > 14 ? 1.5 : 1) * away / (1 + cnt * (m.fear > 0 ? 2 : 0.45)); if (m.near < 60 && close < wantC && !(m.fear > 0)) { var gy = q.yaw; if (Math.sin(gy) * (gx - m.pos.x) + Math.cos(gy) * (gz - m.pos.z) > 6) wt *= m.due > G.time ? 12 : 4; } sum += wt; opt.push({ w: w, q: q, s: s, st: st, n: cnt, wt: wt });
    }
    // nowhere to go on to: over this street and back along its other side, where there are lights
    if (!opt.length && Q[i].c && Q[i].c < 3 && !shut(Q[i]) && good(side(e, -m.w.sd)) && Math.random() < 0.7) { opt.push({ w: side(e, -m.w.sd), q: Q[i], s: -r, st: r > 0 ? -1 : 1, n: 1, wt: 1 }); sum = 1; }
    if (!opt.length) { m.dir = -m.dir; return true; } var t = Math.random() * sum; for (j = 0; j < opt.length; j++) { best = opt[j]; if ((t -= best.wt) <= 0) break; } if (m.bend) { for (j = 0; j < opt.length; j++) if (opt[j].w === m.bend && !opt[j].n) best = opt[j]; m.bend = null; }
    // the way there: along the corner to each crossing, wait, across
    m.q.length = 0; var at0 = c; for (j = 0; j < best.n; j++) { var x = best.st > 0 ? (at0 + 1) % k : at0, z = Q[x], rr = best.st > 0 ? -1 : 1; kerb(z, rr, 0.7 + Math.random() * 0.8, m.jit, _p); m.q.push({ x: _p.x, z: _p.z, k: 'curb', n: n, e: z.e, c: z.c }); kerb(z, -rr, 1.1, m.jit, _p); m.q.push({ x: _p.x, z: _p.z, k: 'over', n: n, e: z.e }); at0 = best.st > 0 ? (at0 + 1) % k : (at0 + k - 1) % k; }
    m.w = best.w; m.dir = best.q.a ? 1 : -1; m.s = best.q.a ? best.q.at : best.q.e.L - best.q.at; if (!m.q.length) aim(m); else step(m); return true;
  }
  function step(m) { var q = m.q[0]; if (q) { m.tx = q.x; m.tz = q.z; m.state = q.k === 'over' ? 'cross' : 'go'; } else { m.state = 'go'; aim(m); } }
  // may one go now? By the signal; at a stop sign or none when nothing is coming
  function clear(m, q) {
    if (q.c === 1 || q.c === 2) { var s = R().walk(q.n, q.e, G.time); if (s === 'walk') return true; if (s === 'flash') return m.bold > 0.9 && m.t < 1; return false; }
    var C = RP.Traffic && RP.Traffic.cars; if (C) for (var i = 0; i < C.length; i++) { var c = C[i], dx = m.pos.x - c.x, dz = m.pos.z - c.z, d = dx * dx + dz * dz; if (d > 900 || c.sp < 1.5) continue; var f = dx * c.fx + dz * c.fz; if (f > 0 && f < 6 + c.sp * 2 && Math.abs(dx * c.fz - dz * c.fx) < 7) return false; } return true;
  }

  // ------------------------------------------------------------------ every step
  var fast = [], fastT = 0, _n = { x: 0, z: 0 };
  function alarmed(m) { return m.state === 'flee' || m.state === 'cower' || m.state === 'dive' || m.state === 'down' || m.state === 'getup'; }
  function stepOne(m, dt) {
    m.t += dt; var p = m.pos, want = 0, tx = m.tx, tz = m.tz, st = m.state, dx, dz, d;
    if (m.react > 0 && (m.react -= dt) <= 0) { m.react = 0; decide(m); st = m.state; }
    if (m.actor && (st === 'flee' || st === 'cower' || st === 'angry')) m.actor.feel(st === 'angry' ? 'angry' : 'afraid', 2.5);
    if (st === 'down') { down(m); return; } if (st === 'getup') { m.speed = 0; if (m.t > 1.25) up(m); return; }
    if ((m.think -= dt) < 0) { m.think = 0.25; think(m); st = m.state; }
    if (m.fear > 0 && st !== 'cower') m.fear = Math.max(0, m.fear - dt * 0.18);
    if (m.lead) { var l = m.lead; if (l.gone || alarmed(l) || alarmed(m) || m.fear > 0) { part(m); st = m.state; } else { var sy = Math.sin(l.yaw), cy = Math.cos(l.yaw); tx = l.pos.x - cy * m.side + sy * 0.5; tz = l.pos.z + sy * m.side + cy * 0.5; if (l.state === 'curb' && !WALK[kindAt(tx, tz)]) { tx = l.pos.x - sy * 0.75; tz = l.pos.z - cy * 0.75; if (!WALK[kindAt(tx, tz)]) { var dr = ashore(l.pos); if (dr) { tx = dr.x; tz = dr.z; } } } m.w = l.w; m.dir = l.dir; m.s = l.s; dx = tx - p.x; dz = tz - p.z; d = Math.hypot(dx, dz); var fwd = dx * sy + dz * cy; want = l.speed < 0.15 && d < (l.state === 'curb' && kindAt(p.x, p.z) === 0 ? 0.3 : 1.1) ? 0 : l.state === 'curb' && l.speed < 0.3 ? Math.min(1.2, d * 1.6) : M.clamp(l.speed + (fwd - 0.5) * 1.6, 0, 3); m.state = l.state === 'cross' || m.state === 'cross' && kindAt(p.x, p.z) === 0 ? 'cross' : 'mate'; if (want < 0.15) { m.face = m.face || null; turn(m, l.state === 'curb' ? l.yaw : Math.atan2(l.pos.x - p.x, l.pos.z - p.z), dt, 3); } var on = l.state === 'curb' ? 0 : want * 0.8; go(m, tx + sy * on, tz + cy * on, want, dt); return; } }
    if (st === 'go' || st === 'cross') {
      if (m.q.length) { dx = tx - p.x; dz = tz - p.z; d = Math.hypot(dx, dz); want = m.top * (st === 'cross' ? 1.12 : 1); if (m.aged && st === 'cross') want = Math.max(want, 1.2); var rim = d < 3.5 && m.edge > G.time - 0.1 && m.q[0].k === 'curb', dry = (rim || d < 0.9 && m.q[0].k === 'curb') && !WALK[kindAt(p.x, p.z)] && !m.q[0].dry && ashore(p); if (dry) { m.q[0].x = dry.x; m.q[0].z = dry.z; m.q[0].dry = true; } else if (m.q[0].dry && !WALK[kindAt(p.x, p.z)] && (m.q[0].out = (m.q[0].out || 0) + dt) < 4) { /* first out of the road */ } else if (d < 0.45 || d < 1.1 && m.stuck > 0.6 || rim || m.q[0].k === 'curb' && d < 1.7 && WALK[kindAt(p.x, p.z)] && (m.q[0].by = (m.q[0].by || 0) + dt) > 1.6) {   // (held by the curb close by: they wait right there, up on the sidewalk; and so do they when others stand where they wanted to)
        var q = m.q[0]; if (q.k === 'curb' && !m.over && !clear(m, q)) { m.state = 'curb'; m.t = 0; m.pose = 'idle'; } else { m.over = false; m.q.shift(); step(m); } } }
      else if (m.w) { want = m.top; var e = m.w.e; if (m.rim || (m.dir > 0 ? m.s > e.L - (ringAt(e.b, e, false)) + m.jit : m.s < ringAt(e.a, e, true) + m.jit)) { m.rim = false; if (!corner(m)) m.dir = -m.dir; } }
      else if (!join(m)) { want = 0; }
    } else if (st === 'curb') { want = 0; var c0 = m.q[0]; if (!c0) { m.state = 'go'; } else { R().at(c0.e, c0.e.a === c0.n ? 3 : c0.e.L - 3, 0, _p); if (m.q[1]) turn(m, Math.atan2(m.q[1].x - p.x, m.q[1].z - p.z), dt, 4); if ((m.wt = (m.wt || 0) - dt) < 0) { m.wt = 0.3 + Math.random() * 0.3; if (clear(m, c0) || m.t > 100) { m.q.shift(); step(m); m.t = 0; } } } }
    else if (st === 'window') { if (m.t < 0) { want = m.top * 0.8; } else { want = 0; turn(m, m.look0, dt, 4); if (m.t > m.until) { m.state = 'go'; m.pose = 'idle'; } } if (m.t < 0 && m.t + dt >= 0) { R().at(m.w.e, m.s, 0, _p); m.look0 = _p.yaw - m.w.sd * PI / 2; m.pose = Math.random() < 0.3 ? 'text' : 'idle'; } }
    else if (st === 'act') { want = 0; if (m.face) turn(m, Math.atan2(m.face.x - p.x, m.face.z - p.z), dt, 6); if (m.t > m.until) { m.pose = 'idle'; m.face = null; m.state = 'go'; if (m.waits) { m.waits = 0; m.cab = null; } if (m.call) hangUp(m, true); if (m.after) { var af = m.after; m.after = null; af(m); } else if (!m.w) join(m); } }
    else if (st === 'to') { dx = m.gx - p.x; dz = m.gz - p.z; d = Math.hypot(dx, dz); tx = m.gx; tz = m.gz; want = Math.min(m.gs, 0.6 + d * 2); if (d < 0.35 || m.t > 14) { m.state = 'act'; m.until = 1e9; m.t = 0; want = 0; var th = m.then; m.then = null; if (th) th(m, d < 1.2); else { m.state = 'go'; join(m); } } }
    else if (st === 'angry') { var a = m.at && m.at.pos || m.at || G.player && G.player.pos; if (!a || m.t > m.until || Math.hypot(a.x - p.x, a.z - p.z) > 26) { calm(m); } else { dx = a.x - p.x; dz = a.z - p.z; d = Math.hypot(dx, dz); tx = a.x; tz = a.z; want = d > 2 ? m.top * 1.25 : 0; m.pose = 'talk'; if (want === 0) turn(m, Math.atan2(dx, dz), dt, 7); } }
    else if (st === 'film') { want = 0; var fr = m.from; if (fr) { dx = p.x - fr.x; dz = p.z - fr.z; d = Math.hypot(dx, dz); turn(m, Math.atan2(-dx, -dz), dt, 5); if (d < 9) { want = 1.3; tx = p.x + dx / d * 3; tz = p.z + dz / d * 3; } } if (m.t > m.until) calm(m); }
    else if (st === 'flee') { want = m.run; if (m.q.length) { dx = tx - p.x; dz = tz - p.z; if (dx * dx + dz * dz < 1.4 || m.stuck > 0.8) { m.q.shift(); step(m); m.state = 'flee'; } } else if (m.w) { var e2 = m.w.e; if (m.dir > 0 ? m.s > e2.L - ringAt(e2.b, e2, false) : m.s < ringAt(e2.a, e2, true)) { corner(m); m.state = 'flee'; } } else if (!join(m)) want = 0; if (m.t > m.until) { m.top = Math.max(m.top, m.aged ? 1.1 : 1.6); calm(m); } }
    else if (st === 'cower') { want = 0; if (m.t > m.until) { if (m.fear > 1.6 && Math.random() < 0.5) run(m); else calm(m); } }
    else if (st === 'dive') { var kd = Math.max(0, 1 - m.t / 0.55); p.x += m.vx * kd * dt; p.z += m.vz * kd * dt; m.speed = Math.hypot(m.vx, m.vz) * kd; if (m.t > 0.9) { if (Math.random() < 0.4 && m.near < 14) { mad(m, 5); } else run(m); } settle(m, dt); return; }
    if (want > 0 && m.w && !m.q.length && (st === 'go' || st === 'flee' || st === 'window')) { tx = m.tx; tz = m.tz; }
    go(m, tx, tz, want, dt);
    if (m.w && !m.q.length && (st === 'go' || st === 'flee' || st === 'window')) { R().at(m.w.e, M.clamp(m.s, 0, m.w.e.L), 0, _p); m.s += (Math.sin(m.yaw) * Math.sin(_p.yaw) + Math.cos(m.yaw) * Math.cos(_p.yaw)) * m.speed * dt; if ((m.at0 = (m.at0 || 0) - dt) < 0) { m.at0 = m.near < 40 ? 0.2 : 0.4; if (m.near < 75) sync(m); aim(m); } }   // (sync: whoever was pushed, or went round something, is not where their pace says; their next point would lie behind them)
  }
  function ringAt(n, e, a) { var Q = ring(n); for (var i = 0; i < Q.length; i++) if (Q[i].e === e && Q[i].a === a) return Q[i].at; return 2; }
  function turn(m, yaw, dt, k) { m.yaw = M.dampAngle(m.yaw, yaw, k || 6, dt); }
  function wall(x, z, y) { return !!(RP.W && RP.W.blocked && RP.W.blocked(x, y + 0.25, z, 0.26, 1.3)); }
  // round what stands on the sidewalk (hydrants, baskets, benches, planters, trees, bags of trash): of all the ways past it, the one nearest to where
  // they wanted to go. Looked at five times a second near you, half as often farther off. f: metres ahead, l: metres to the side
  var _nb = [], _iv = [], bagsOf = new WeakMap(), _k = { x: 0, y: 0, z: 0, yaw: 0 }; _nb._raw = true;
  function bags(x, z, r, fn) { var t = RP.City && RP.City.at && RP.City.at(x, z), A = t && t.props && t.props[9], g, i, k, a, b; if (!A) return; g = bagsOf.get(t); if (!g) { bagsOf.set(t, g = {}); for (i = 0; i < A.length; i += 6) { k = Math.floor(A[i] / 8) + ',' + Math.floor(A[i + 2] / 8); (g[k] || (g[k] = [])).push(A[i], A[i + 2]); } }
    for (a = Math.floor((x - r) / 8); a <= Math.floor((x + r) / 8); a++) for (b = Math.floor((z - r) / 8); b <= Math.floor((z + r) / 8); b++) if ((k = g[a + ',' + b])) for (i = 0; i < k.length; i += 2) fn(k[i], k[i + 1]); }
  X.inBags = function (x, z, r) { var hit = false; bags(x, z, 2, function (a, b) { if (Math.hypot(a - x, b - z) < BAG + r) hit = true; }); return hit; };
  var BAG = 0.6; X.dodge = true;
  // no farther out than a step or two from the curb
  function gutter(x, z) { for (var i = 0; i < 8; i++) if (WALK[kindAt(x + Math.sin(i * PI / 4) * 1.7, z + Math.cos(i * PI / 4) * 1.7)]) return true; return false; }
  function dodge(m, tx, tz) {
    m.dg = false; var W = RP.W, p = m.pos; if (!X.dodge || !W || !W.near || m.fy != null || m.door) return; var lane = m.w && !m.q.length && (m.state === 'go' || m.state === 'flee' || m.state === 'mate'), dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz), ux, uz, look = m.speed > 3 ? 6.5 : 4.2, n = 0, i, j; if (d < 0.9) return;
    if (lane) { var y = R().at(m.w.e, M.clamp(m.s, 0, m.w.e.L), 0, _k).yaw + (m.dir < 0 ? PI : 0); ux = Math.sin(y); uz = Math.cos(y); if (dx * ux + dz * uz < 0.3) lane = false; } if (!lane) { ux = dx / d; uz = dz / d; look = Math.min(look, d); }
    var nx = uz, nz = -ux, L0 = dx * nx + dz * nz, half = m.h && m.h.carry === 'stroller' ? 0.5 : 0.36, f0 = 9;
    function add(f, l, ef, el) { if (f + ef < -0.1 || f - ef > look) return; if (l - el > 5 || l + el < -5) return; var o = _iv[n] || (_iv[n] = [0, 0, 0]); n++; o[0] = l - el - half; o[1] = l + el + half; o[2] = f - ef; }
    var l = W.near(p.x + ux * look / 2, p.z + uz * look / 2, look / 2 + 1, _nb), ln = W.nearN; for (i = 0; i < ln; i++) { var b = l[i]; if (b.nocol || b.kind !== 'street' && (b.hx > 3 || b.hz > 3) || b.y0 > m.y + 1.4 || b.y1 < m.y + 0.25) continue; var bx = b.x - p.x, bz = b.z - p.z, a1 = b.c * ux - b.s * uz, a2 = b.s * ux + b.c * uz; add(bx * ux + bz * uz, bx * nx + bz * nz, b.hx * Math.abs(a1) + b.hz * Math.abs(a2), b.hx * Math.abs(a2) + b.hz * Math.abs(a1)); }
    bags(p.x + ux * look / 2, p.z + uz * look / 2, look / 2 + 1, function (x, z) { x -= p.x; z -= p.z; add(x * ux + z * uz, x * nx + z * nz, BAG, BAG); }); if (!n) return;
    for (var pass = 0; pass < 3; pass++) {   // (0 past all of it, 1 past what is close, 2 the same with a step down into the gutter: some stoops leave no other way)
      var best = null, bc = 1e9; for (i = -1; i < n * 2; i++) { var o = i < 0 ? null : _iv[i >> 1], c = !o ? L0 : i & 1 ? o[1] + 0.02 : o[0] - 0.02, q = Math.abs(c - L0) + 0.35 * Math.abs(c); if (o && pass && o[2] > 1.8 || q >= bc || c > 5 || c < -5) continue; for (j = 0; j < n; j++) if (c > _iv[j][0] && c < _iv[j][1] && !(pass && _iv[j][2] > 1.8)) break; if (j < n) continue;
        if (o) { var k = kindAt(p.x + ux * 1.2 + nx * c, p.z + uz * 1.2 + nz * c); if (!WALK[k] && !(k === 0 && (m.state === 'cross' || pass > 1 && gutter(p.x + ux * 1.2 + nx * c, p.z + uz * 1.2 + nz * c)))) continue; } best = c; bc = q; }
      if (best != null) break; }
    if (best == null || best === L0) return; for (j = 0; j < n; j++) if (_iv[j][2] < f0 && L0 > _iv[j][0] && L0 < _iv[j][1]) f0 = _iv[j][2]; var fw = M.clamp(f0, 0.5, 2.4); m.dg = true; m.dx = p.x + ux * fw + nx * best; m.dz = p.z + uz * fw + nz * best;
  }
  // Held up for more than a second: look for the way round, square by square (half a metre each, at most 8 m off), and walk it. One search at a time
  var GN = 33, GH = 0.5, _g = new Int16Array(GN * GN), _gq = new Int16Array(GN * GN), wayT = 0; X.ways = [0, 0, 0];
  function sync(m) { if (!m.w) return; for (var i = 0; i < 2; i++) { var o = R().at(m.w.e, M.clamp(m.s, 0, m.w.e.L), 0, _k); m.s = M.clamp(m.s + (m.pos.x - o.x) * Math.sin(o.yaw) + (m.pos.z - o.z) * Math.cos(o.yaw), 0, m.w.e.L); } }
  function wayRound(m, tx, tz) {
    var p = m.pos, h = GN >> 1, i, j, c, n = 0, a = 0, best = h * GN + h, bd = 1e9, t0 = performance.now(), road = m.state === 'cross', kerbed = !m.wet || m.edge > G.time - 2.5, deep = wall(p.x, p.z, m.y); if (m.w && !m.q.length) { sync(m); at(m.w, M.clamp(m.s + m.dir * 7, 0, m.w.e.L), m.f, _k); tx = _k.x; tz = _k.z; }
    _g.fill(-1); _g[best] = best; _gq[n++] = best;
    while (a < n && a < 700) { c = _gq[a++]; i = c % GN; j = (c - i) / GN; var x = p.x + (i - h) * GH, z = p.z + (j - h) * GH, d = Math.hypot(tx - x, tz - z); if (d < bd) { bd = d; best = c; if (d < 0.5) break; }
      for (var k = 0; k < 4; k++) { var u = i + (k === 0) - (k === 1), v = j + (k === 2) - (k === 3), e = v * GN + u; if (u < 0 || v < 0 || u >= GN || v >= GN || _g[e] >= 0 || _g[e] === -2) continue; var X1 = p.x + (u - h) * GH, Z1 = p.z + (v - h) * GH, q = kindAt(X1, Z1); if (!WALK[q] && !(q === 0 && (road || !kerbed && gutter(X1, Z1))) || wall(X1, Z1, m.y) && !(deep && Math.hypot(X1 - p.x, Z1 - p.z) < 1.1)) { _g[e] = -2; continue; } _g[e] = c; _gq[n++] = e; } }
    var L1 = []; for (c = best; _g[c] !== c; c = _g[c]) L1.push(p.x + (c % GN - h) * GH, p.z + (Math.floor(c / GN) - h) * GH); X.ways[0]++; X.ways[2] = Math.max(X.ways[2], performance.now() - t0);
    if (L1.length < 4 || bd > Math.hypot(tx - p.x, tz - p.z) - 0.7) return null; X.ways[1]++; var out = []; for (i = L1.length - 2; i >= 0; i -= 2) out.push({ x: L1[i], z: L1[i + 1] }); return out;
  }
  function straight(m, a) { var p = m.pos, d = Math.hypot(a.x - p.x, a.z - p.z), n = Math.ceil(d / 0.3); for (var i = 1; i <= n; i++) { var x = p.x + (a.x - p.x) * i / n, z = p.z + (a.z - p.z) * i / n; if (wall(x, z, m.y) || m.state !== 'cross' && kindAt(x, z) === 0 && !gutter(x, z)) return false; } return true; }
  // are they getting on? If not, m.way: the squares to walk over
  function getOn(m, tx, tz, want, dt) {
    if (m.way) { var W1 = m.way, a = W1[0]; m.wayT -= dt; if (Math.hypot(a.x - m.pos.x, a.z - m.pos.z) < 0.3) W1.shift(); else if ((m.wayL = (m.wayL || 0) - dt) < 0) { m.wayL = 0.25; for (var i = Math.min(W1.length - 1, 5); i > 0; i--) if (straight(m, W1[i])) { W1.splice(0, i); break; } } if (!W1.length || m.wayT < 0) { m.way = null; m.hT = 0; if (!m.q.length) { sync(m); aim(m); } } return; }
    if (want < 0.4 || m.lead || m.near > 65) { m.hT = 0; return; } if (!m.hT || Math.hypot(m.pos.x - m.hx, m.pos.z - m.hz) > 0.6) { m.hT = G.time; m.hx = m.pos.x; m.hz = m.pos.z; return; }
    if (G.time - m.hT < 1.1 || wayT > G.time && wayT < G.time + 1) return; wayT = G.time + 0.15; m.way = wayRound(m, tx, tz); m.wayT = 14; m.hT = G.time + (m.way ? 0 : m.wet ? 2 : 0); if (m.way) { m.stuck = 0; m.wet = false; } else if (!m.wet) m.wet = true; else { m.wet = false; m.lost = (m.lost || 0) + 1; }   // (first on the sidewalk; only if there is no way there, along the gutter)
      // (no way: they go once nobody looks)
  }
  // in the middle of the road without crossing it (a crossing given up, a push): the nearest sidewalk
  function off(x, z) { return !WALK[kindAt(x + 0.45, z)] && !WALK[kindAt(x - 0.45, z)] && !WALK[kindAt(x, z + 0.45)] && !WALK[kindAt(x, z - 0.45)]; }
  function ashore(p, m) {   // the nearest bit of sidewalk; m: rather on the far side of it, seen from them, than back the way they came
    var hx = m ? p.x - m.pos.x : 0, hz = m ? p.z - m.pos.z : 0; for (var d = 0.6; d < 14; d += 1) { var b = -1, bs = -1e9; for (var i = 0; i < 16; i++) { var s = Math.sin(i * PI / 8), c = Math.cos(i * PI / 8), k = m ? s * hx + c * hz : -i; if (k > bs && WALK[kindAt(p.x + s * d, p.z + c * d)]) { bs = k; b = i; } } if (b >= 0) return { x: p.x + Math.sin(b * PI / 8) * (d + 0.6), z: p.z + Math.cos(b * PI / 8) * (d + 0.6) }; } return null;
  }
  var SLIDE = [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.6, -1.6, 2.1, -2.1];
  // a step towards (tx, tz): round others, and for those near you round what stands in the way
  // Posts, bike racks and other small things on the sidewalk: nobody walks through one, they slip past it (whoever stands in one already comes out, a little each step)
  function post(m, x, z, y, s, dt) {
    var W = RP.W, b = W.blocked(x, y + 0.25, z, 0.26, 1.3); _ps.x = x; _ps.z = z; if (!b || b === true || !small(b)) return false;
    var dx = x - b.x, dz = z - b.z, lx = dx * b.c - dz * b.s, lz = dx * b.s + dz * b.c, ex = b.hx + 0.28 - Math.abs(lx), ez = b.hz + 0.28 - Math.abs(lz); if (ex <= 0 || ez <= 0) return false;
    var side = ex < ez, nx = side ? (lx < 0 ? -1 : 1) : 0, nz = side ? 0 : (lz < 0 ? -1 : 1), k = Math.min(side ? ex : ez, Math.max(s * 1.6, dt * 1.4)), wx = nx * b.c + nz * b.s, wz = -nx * b.s + nz * b.c;
    var hx = Math.sin(m.yaw), hz = Math.cos(m.yaw), f = hx * wx + hz * wz, a = hx * wz - hz * wx, g = Math.abs(a) > 0.25 ? (a > 0 ? 1 : -1) : m.go || (m.go = m.id & 1 ? 1 : -1); if (f < 0) { _ps.x += wz * g * s * -f; _ps.z -= wx * g * s * -f; }
    _ps.x += wx * k; _ps.z += wz * k; return true;
  }
  var _ps = { x: 0, z: 0 }; function small(b) { return b.kind === 'street' && b.hx < 1.3 && b.hz < 1.3 && b.y1 - b.y0 > 0.3; }
  function go(m, tx, tz, want, dt) {
    if (!m.door) getOn(m, tx, tz, want, dt); if (m.way && want > 0.1) { tx = m.way[0].x; tz = m.way[0].z; want = Math.min(want, 1.5); m.dg = false; } else if (want > 0.1 && m.near < 65) { if ((m.av = (m.av || 0) - dt) < 0) { m.av = m.near < 30 ? 0.22 : 0.45; dodge(m, tx, tz); } if (m.dg) { tx = m.dx; tz = m.dz; } } else m.dg = false;
    var p = m.pos; if (m.state === 'go' && !m.door && !(m.fear > 0) && !m.way && want > 0.1) { if ((m.offT = (m.offT || 0) - dt) < 0) { m.offT = 0.4; m.home = kindAt(p.x, p.z) === 0 && off(p.x, p.z) && !(m.w && range(m.w, m.s)[4]) ? ashore(p) : null; } if (m.home) { tx = m.home.x; tz = m.home.z; } }
    var dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz); m.want = want; m.speed = M.approach(m.speed, want, want > m.speed ? 4 : 6, dt); if (m.speed < 0.02) { m.speed = 0; settle(m, dt); return; }
    if (d > 0.05) turn(m, Math.atan2(dx / d + m.px, dz / d + m.pz), dt, m.speed > 3 ? 9 : 6);
    var s = m.speed * dt, x = p.x + Math.sin(m.yaw) * s, z = p.z + Math.cos(m.yaw) * s; x += m.px * dt * 0.7; z += m.pz * dt * 0.7;
    // nobody steps off the curb who isn't crossing: they go along it (but for the way round a stoop, range()[4])
    if (!m.door && !(m.fear > 0) && (m.state === 'go' || m.state === 'mate' || m.state === 'window') && kindAt(x, z) === 0 && off(x, z) && !off(p.x, p.z) && !(m.way && m.near < 65) && !(m.w && range(m.w, m.s)[4])) {
      var ty = Math.atan2(dx, dz), hit = false; for (var o = 0; o < SLIDE.length && !hit; o++) { var g1 = ty + SLIDE[o] * (m.slide || 1), x1 = p.x + Math.sin(g1) * 0.35, z1 = p.z + Math.cos(g1) * 0.35; if (WALK[kindAt(x1, z1)] || !off(p.x + (x1 - p.x) / 0.35 * s, p.z + (z1 - p.z) / 0.35 * s)) { hit = true; x = p.x + (x1 - p.x) / 0.35 * s; z = p.z + (z1 - p.z) / 0.35 * s; if (SLIDE[o]) { m.slide = SLIDE[o] * (m.slide || 1) > 0 ? 1 : -1; turn(m, g1, dt, 6); } } }
      if (!hit) { x = p.x; z = p.z; } m.edge = G.time; m.stuck += dt * (hit ? 0.35 : 1); if (m.stuck > 4) { m.stuck = 0; m.slide = -(m.slide || 1); if (m.w && !m.q.length) { m.dir = -m.dir; aim(m); } else if (m.q.length) { m.q.length = 0; join(m); } }
    }
    if (m.near < 45 && !m.door && !(m.state === 'to' && d < 1) && post(m, x, z, m.y, s, dt)) { if (RP.City.kind(_ps.x, _ps.z) || !RP.City.kind(p.x, p.z)) { x = _ps.x; z = _ps.z; } }
    if ((m.actor || m.dg || m.near < 65 && m.px * m.px + m.pz * m.pz > 0.02) && !m.door && wall(x, z, m.y)) {
      if (!wall(p.x, p.z, m.y)) { m.stuck += dt; var c = Math.cos(m.yaw), sn = Math.sin(m.yaw), g = m.go || (m.go = Math.random() < 0.5 ? 1 : -1), nx = p.x + c * g * s, nz = p.z - sn * g * s; if (!wall(nx, nz, m.y)) { x = nx; z = nz; } else { x = p.x; z = p.z; m.go = -g; } if (m.stuck > 1.5) { m.f = Math.random(); if (m.stuck > 4) { m.lost = (m.lost || 0) + 1; m.stuck = 0; m.dir = -m.dir; if (m.w && !m.q.length) aim(m); } } }
    } else if (m.stuck > 0) m.stuck = Math.max(0, m.stuck - dt * 0.7);
    m.moved += Math.hypot(x - p.x, z - p.z); p.x = x; p.z = z; settle(m, dt);
  }
  function settle(m, dt) { if (m.fy != null) m.fl = m.fy; else if (m.near < 60 || (m.id + tick) % 6 === 0) m.fl = floor(m.pos.x, m.pos.z); m.y = M.damp(m.y, m.fl == null ? 0.15 : m.fl, 14, dt); m.pos.y = m.y; }
  function part(m) { if (m.lead) { m.lead.mate = null; m.lead = null; } if (m.mate) { m.mate.lead = null; m.mate = null; } if (m.state === 'mate' || m.state === 'cross') { m.state = 'go'; m.q.length = 0; join(m); } }

  // now and then: something to do, somebody to look out for
  function think(m) {
    if (m.keep && !m.wild) return; var st = m.state; var P = G.player;
    if (P && m.near < 16 && P.alive !== false && RP.Cam && RP.Cam.aimRay && P.aiming && !P.vehicle && !alarmed(m)) { var D = RP.Weapons && RP.Weapons.DEFS[P.cur]; if (D && !D.melee) { var ray = RP.Cam.aimRay(), dx = m.pos.x - ray.o.x, dy = m.pos.y + 1.2 - ray.o.y, dz = m.pos.z - ray.o.z, l = Math.hypot(dx, dy, dz) || 1; if ((dx * ray.dir.x + dy * ray.dir.y + dz * ray.dir.z) / l > 0.965) { RP.emit('crime', { kind: 'brandish', pos: m.pos, by: P, victim: m, loud: 6 }); fright(m, P.pos, 3, 'gun'); return; } } }
    if (st === 'act' && close < wantC * 0.8 && m.fr && m.near < 34 && m.until < 200 && m.t > m.until - 0.5 && !m.waits && !m.call && !(m.linger > 60)) { m.until += 3; m.linger = (m.linger || 0) + 3; }   // (few people about: whoever stands there stays a little longer)
    if (st !== 'go' || m.q.length || m.lead || !m.w) return; m.next -= close < wantC && m.near < 30 && m.fr ? 0.5 : 0.25; if (m.next > 0) return; m.next = rnd(18, 70); var r = Math.random(), day = X.shops;
    if (m.mate) return; if (r < 0.3 * day && range(m.w, m.s)[2] > 2) { m.state = 'window'; m.t = -rnd(1, 2); m.until = rnd(4, 13); m.pose = 'idle'; } else if (r < 0.45) X.act(m, 'text', rnd(5, 15)); else if (r < 0.52 && RP.Traffic && RP.Traffic.hail && m.w.e.w > 9) hail(m);
  }
  // out to the curb, a cab pulls over, in and away
  function hail(m) {
    // from the curb, not from beside the lane: on the avenues a bike lane and its painted strip lie between the two. And no more than two to a block
    if (L.filter(function (o) { return (o.waits || o.hails) && Math.hypot(o.pos.x - m.pos.x, o.pos.z - m.pos.z) < 90; }).length > 1) return;
    at(m.w, m.s, 0, _p); m.hails = 1; X.go(m, _p.x, _p.z, 1.6, function (_, there) {
      m.hails = 0; if (!there || !WALK[kindAt(m.pos.x, m.pos.z)]) return calm(m); m.pose = 'talk'; m.t = 0; m.until = 40; R().at(m.w ? m.w.e : R().near(m.pos.x, m.pos.z, 20)[0].e, m.s, 0, _p); m.face = { x: _p.x, z: _p.z }; m.cabT = 0; m.waits = 1;
    });
  }
  function cabs(m, dt) {
    var v = m.cab; if (!v) { if ((m.cabT -= dt) > 0) return; m.cabT = 2; m.cab = RP.Traffic.hail(m.pos) || null; return; }
    var c = v.traffic; if (!c || !c.task) { m.cab = null; return; } if (c.sp < 0.2 && Math.hypot(v.pos.x - m.pos.x, v.pos.z - m.pos.z) < 18) { m.waits = 0; m.keepT = 1; var s = Math.sin(v.yaw), k = Math.cos(v.yaw), q = v.ty.wid / 2 + 0.45, ax = v.pos.x - k * q - s * 0.8, az = v.pos.z + s * q - k * 0.8, bx = v.pos.x + k * q - s * 0.8, bz = v.pos.z - s * q - k * 0.8, near = Math.hypot(ax - m.pos.x, az - m.pos.z) < Math.hypot(bx - m.pos.x, bz - m.pos.z); X.go(m, near ? ax : bx, near ? az : bz, 1.7, function (_, ok) { if (ok && m.cab === v && v.traffic) { if (RP.Audio && RP.Audio.mech && m.near < 25) RP.Audio.mech('close', m.pos); if (c.task) c.task.t = 1.2; X.remove(m); } else calm(m); }); }
  }

  // ------------------------------------------------------------------ reactions
  function calm(m) { m.fear = 0; m.from = null; m.pose = 'idle'; m.face = null; m.at = null; m.state = 'go'; m.t = 0; m.q.length = 0; if (m.keep) { m.state = 'act'; m.until = 1e9; return; } join(m); }
  function fright(m, from, k, kind) {
    if (m.state === 'down' || m.state === 'getup' || m.state === 'dive' || m.brave) return; if (k <= m.fear && m.state !== 'go') return; if (m.call && k >= 2 && m.from && from && Math.hypot(from.x - m.pos.x, from.z - m.pos.z) < 12) hangUp(m, false);
    m.fear = Math.max(m.fear, k); m.why = kind; m.from = { x: from.x, y: from.y || 0, z: from.z, pos: null }; if (m.react <= 0) m.react = rnd(A.react[0], A.react[1]) * (0.7 + 0.6 * m.bold);
  }
  function decide(m) {
    var f = m.from; if (!f) return; if (m.lead || m.mate) part(m); m.hails = 0; if (m.waits) { m.waits = 0; m.cab = null; } var d = Math.hypot(f.x - m.pos.x, f.z - m.pos.z), k = m.fear, r = Math.random(); if (m.call) return;
    if (m.why === 'gun') { r < 0.55 ? cower(m) : run(m); if (Math.random() < 0.6) X.say(m, one(PLEA)); return; }
    if (k >= 3) { if (d > 26 && m.bold > 0.72) film(m); else if (d < 9 ? r < 0.35 : r < 0.18) cower(m); else run(m); if (d < 10) scream(m); }
    else if (k >= 2) { if (d > 7 && r < (m.why === 'shot' ? 0.2 : 0.55)) film(m); else run(m); } else { m.state = 'film'; m.pose = m.bold > 0.55 ? 'text' : 'idle'; m.t = 0; m.until = rnd(3, 8); }
  }
  function run(m) { m.state = 'flee'; m.t = 0; m.until = rnd(7, 14); m.pose = 'idle'; m.q.length = 0; m.face = null; var y = m.from ? Math.atan2(m.pos.x - m.from.x, m.pos.z - m.from.z) : m.yaw; if (!join(m, y)) { m.gx = m.pos.x + Math.sin(y) * 20; m.gz = m.pos.z + Math.cos(y) * 20; } }
  function cower(m) { m.state = 'cower'; m.pose = 'cower'; m.t = 0; m.until = rnd(5, 11); m.speed = Math.min(m.speed, 1); }
  function film(m) { m.state = 'film'; m.pose = 'text'; m.t = 0; m.until = rnd(9, 22); }
  function mad(m, secs, at) { m.state = 'angry'; m.at = at || G.player; m.t = 0; m.until = secs || 7; m.fear = 0; X.say(m, one(CROSS)); }
  function dive(m, v) { var s = Math.sin(v.yaw), c = Math.cos(v.yaw), d = (m.pos.x - v.pos.x) * c - (m.pos.z - v.pos.z) * s, k = d >= 0 ? 1 : -1; if (m.lead || m.mate) part(m); m.vx = c * k * 6.6; m.vz = -s * k * 6.6; m.state = 'dive'; m.t = 0; m.fear = 2; m.from = { x: v.pos.x, y: 0, z: v.pos.z }; m.yaw = Math.atan2(m.vx, m.vz); if (m.actor) m.actor.move('roll'); if (Math.random() < 0.5) scream(m); if (v.driver) RP.emit('crime', { kind: 'nearmiss', pos: m.pos, by: v.driver, victim: m, loud: 14, vehicle: v }); }
  function scream(m) { if (RP.Audio && RP.Audio.scream && m.near < 60) RP.Audio.scream(m.pos, m.fem); }
  function hurt(m, amt, info) {
    info = info || {}; if (m.state === 'down') { if (m.actor && m.actor.rag && info.dir) RP.Rag.push(m.actor, info.dir.clone().multiplyScalar(info.force || 1), info.point); return; } var by = info.from || null, d = info.dir, k = d ? Math.hypot(d.x, d.z) || 1 : 1; m.hits += info.melee ? 1 : 3;
    if (by === G.player) RP.emit('crime', { kind: info.bullet || info.explosion ? 'shot' : 'assault', pos: m.pos, by: by, victim: m, loud: info.bullet ? 60 : 9 });
    if (info.bullet || info.explosion || info.vehicle || (info.force || 0) >= 2.5 || m.hits >= 3) { var f = Math.min(6, 1.6 + (info.force || 1)); knock(m, d ? d.x / k * f : 0, d ? d.z / k * f : 0, info.bullet ? 5 : 2); }
    else { if (m.actor && d) m.actor.flinch(-d.x, -d.z, 1, info.part || info.region, info.point); m.from = { x: by ? by.pos.x : m.pos.x, y: 0, z: by ? by.pos.z : m.pos.z }; m.fear = 3; if (m.bold > 0.9 && m.hits < 2) mad(m, 6, by); else { m.react = 0.12; m.why = 'fight'; } }
  }
  // off their feet: the ragdoll, then up again
  function knock(m, vx, vz, lie, from) {
    if (m.state === 'down') return; if (m.call) hangUp(m, false); if (m.lead || m.mate) part(m); m.hits = 0; m.fear = 3; m.from = { x: m.pos.x - vx, y: 0, z: m.pos.z - vz }; m.t = 0; m.lie = lie || 1.2; m.q.length = 0; if (!m.actor && RP.Chars && RP.Rag) dress(m, true);
    if (m.actor && RP.Rag) { if (from) from(m.actor); m.state = 'down'; m.down = true; var T = THREE, sp = Math.hypot(vx, vz), q = Math.min(1, 7 / Math.max(sp, 0.1)); m.actor._vel = new T.Vector3(Math.sin(m.yaw) * m.speed, 0, Math.cos(m.yaw) * m.speed); RP.Rag.start(m.actor, new T.Vector3(vx * q, 1.4 + Math.min(2.2, sp * 0.2), vz * q), m.actor.chest(new T.Vector3())); m.speed = 0; if (RP.Audio && RP.Audio.thud) RP.Audio.thud(m.pos, 1); scream(m); }
    else { m.state = 'dive'; m.vx = vx; m.vz = vz; }
  }
  function down(m) {
    var a = m.actor, g = a && a.rag; if (!g) { m.down = false; m.state = 'getup'; m.t = 0; return; } m.pos.x = g.p.pelvis.x; m.pos.z = g.p.pelvis.z; m.pos.y = m.y = RP.W.ground(g.p.pelvis.x, g.p.pelvis.z, g.p.pelvis.y).y; if (m.t < m.lie || !RP.Rag.settled(a)) return;
    var r = RP.Rag.release(a); m.pos.set(r.x, RP.W.ground(r.x, r.z, m.pos.y + 1).y, r.z); m.y = m.pos.y; m.yaw = r.yaw; a.root.position.copy(m.pos); a.root.rotation.y = m.yaw; a.move('getUp'); m.state = 'getup'; m.t = 0; m.down = false; m.speed = 0; m.bumped = false;
  }
  function up(m) { m.pose = 'idle'; if (Math.random() < 0.45 && m.near < 18 && !(G.player && G.player.aiming)) { mad(m, 6); } else { m.fear = 3; run(m); if (Math.random() < 0.5) X.say(m, one(HURT)); } }

  // calling it in: they stand (well away) with the phone at their ear, and whoever scares them off or knocks them down stops it
  X.call = function (m, secs, done) { if (m.call || m.state === 'down') return false; if (m.lead || m.mate) part(m); m.call = done || function () {}; m.callAt = secs; m.fear = Math.min(m.fear, 1); m.react = 0; m.state = 'act'; m.pose = 'phone'; m.t = 0; m.until = secs; m.face = m.from ? { x: m.from.x, z: m.from.z } : null; return true; };
  function hangUp(m, ok) { var f = m.call; m.call = null; if (m.pose === 'phone') m.pose = 'idle'; if (f) f(ok, m); }

  // ------------------------------------------------------------------ what they say (Spanish: js/es/life.js)
  var CROSS = ['Hey! I’m walking here!', 'Watch where you’re going!', 'What is wrong with you?', 'You blind or something?', 'Unbelievable. Un-be-lievable.', 'You got a problem, pal?', 'I should call somebody on you!', 'My coffee! That was my coffee!'],
    PLEA = ['Take it easy, take it easy!', 'Please! I don’t want any trouble!', 'Okay! Okay! I’m not moving!', 'Let’s not do anything crazy!'], HURT = ['Somebody help me!', 'I’m calling the patrol!', 'This city, I swear…', 'Get away from me!'], BUMP = ['Excuse you!', 'Hey, watch it!', 'Rude.', 'Pardon me, I guess.'], sayT = 0;
  X.LINES = { cross: CROSS, plea: PLEA, hurt: HURT, bump: BUMP };
  function one(l) { return l[Math.floor(Math.random() * l.length)]; }
  X.say = function (m, s, force) { if (!force && (G.time < sayT || m.near > 11)) return false; sayT = G.time + 5; if (RP.Audio && RP.Audio.bark) RP.Audio.bark(m.pos, true); RP.emit('sub', RP.t ? RP.t(s) : s, 2.2); return true; };

  // ------------------------------------------------------------------ full actors for those near you
  var lent = 0; X.lent = function () { return lent; };
  function dress(m, now) {
    if (m.actor) return true; if (!m.h) look(m); var C = RP.Crowd, h = m.h, a; if (!h || !now && madeT > G.time) return false; madeT = G.time + 0.06;
    a = RP.Chars.spawn('guest', { body: m.asIs ? m.body : h.body, tint: C.TINTS[h.tint] || 'none', plain: true }); RP.R.scene.add(a.root);
    h.own = true; h.actor = a; a.resetAnim(); if (a.feel) a.feel(null); a._idleAsk = undefined; a.root.scale.setScalar(m.scale); a.root.visible = true; a.phase = h.phase; a._fresh = 3; a.root.position.copy(m.pos); a.root.rotation.y = m.yaw; m.actor = a; lent++; G.ents.push(m); m.ppos = null; m.did = null; return true;
  }
  var madeT = 0;
  function undress(m) { var a = m.actor; if (!a) return; if (a.rag && RP.Rag) { RP.Rag.release(a); a.resetAnim(); } m.actor = null; lent--; var i = G.ents.indexOf(m); if (i >= 0) G.ents.splice(i, 1); a.root.visible = false; if (m.h) { m.h.phase = a.phase || 0; m.h.own = false; m.h.actor = null; } a.dispose(); }
  var near0 = [], swapT = 0;
  function dressing() {
    var n = Math.min(A.actors[qn()] || 13, RP.touch ? 7 : 99), r = A.actorR[qn()] || 24, i, m; near0.length = 0; for (i = 0; i < L.length; i++) { m = L[i]; m.rankD = m.near * (m.seen ? 1 : 1.6) * (m.actor ? 0.82 : 1) - (m.state === 'down' || m.state === 'getup' || m.keep && !m.extra ? 1e3 : 0); near0.push(m); } near0.sort(byD);
    for (i = 0; i < near0.length; i++) { m = near0[i]; if (m.actor && (i >= n || m.near > r * 1.2) && m.state !== 'down' && m.state !== 'getup') undress(m); } for (i = 0; i < Math.min(n, near0.length); i++) { m = near0[i]; if (!m.actor && m.near < r && !dress(m, false)) break; }
  }
  function byD(a, b) { return a.rankD - b.rankD; }
  function pose(m) { var p = m.pose; if (p === 'idle' || m.speed > 0.4) return null; if (!m.fem) return p; return p === 'text' || p === 'phone' ? 'textF' : p === 'talk' ? 'talkF' : p === 'listen' ? 'waitF' : p; }
  X.frame = function (dt) {
    var C = RP.Crowd, al = G.alpha == null ? 1 : G.alpha, i, m, cam = RP.R.camera.position; var news = 0;
    for (i = 0; i < L.length; i++) {
      m = L[i]; var a = m.actor, p = m.rpos && a ? m.rpos : m.pos;
      if (a) { if (!a.rag) { a.root.position.copy(p); a.root.rotation.y = (m.ryaw != null ? m.ryaw : m.yaw) + (m.dy || 0); var dw = m.speed < 0.2 && DO[m.pose] || null; if (a.act && (m.did || null) !== dw) { a.act(dw, a._fresh > 0 ? { fade: 0 } : undefined); m.did = dw; } a.setIdle(dw ? null : pose(m)); a.drive({ speed: m.speed, dir: 0, strafe: 0, ready: 0, stealth: 0, sprint: m.speed > 3.6 ? 1 : 0, turnRate: 0, goal: m.want || 0 }); } var h = Math.abs(cam.x - p.x) + Math.abs(cam.z - p.z); a.root.visible = h > 1.0 || Math.abs(cam.y - p.y - 1.5) > 1; if (m.seen || h < 40 || a.rag) a.update(dt); continue; }
      if (!m.h) { if (news++ > 6 || !C) continue; look(m); if (!m.h) { news = 99; continue; } }
      var h2 = m.h; h2.pos.set(m.pos.x, m.y, m.pos.z); h2.yaw = m.yaw + (m.dy || 0); h2.speed = m.speed; h2.act = m.speed > 0.2 ? 'walk' : ACT[m.pose] || 'stand';
    }
  };

  // ------------------------------------------------------------------ coming and going
  // how many of them there are at each full hour, by district (1: as many as js/crowd.js should have here; Times Square a little more). A working day; and the weekend.
  // Midtown and Wall Street live by the office: 8:30, 12:30, 17:30. The Villages and the Lower East Side are fullest at ten at night
  var DAYS = {
    midtown: [0.5, 0.3, 0.16, 0.1, 0.1, 0.2, 0.5, 1.0, 1.32, 1.18, 0.9, 1.0, 1.34, 1.3, 1.0, 0.98, 1.12, 1.35, 1.28, 1.08, 1.0, 0.95, 0.88, 0.68],
    finance: [0.1, 0.07, 0.05, 0.05, 0.07, 0.18, 0.5, 0.95, 1.2, 0.95, 0.62, 0.72, 1.1, 1.05, 0.7, 0.66, 0.85, 1.12, 0.85, 0.5, 0.34, 0.25, 0.18, 0.13],
    village: [0.95, 0.66, 0.42, 0.24, 0.1, 0.12, 0.26, 0.5, 0.64, 0.55, 0.52, 0.6, 0.74, 0.74, 0.66, 0.66, 0.74, 0.84, 0.92, 1.0, 1.08, 1.16, 1.2, 1.12],
    china: [0.62, 0.42, 0.28, 0.16, 0.1, 0.16, 0.36, 0.64, 0.86, 0.96, 1.06, 1.12, 1.18, 1.16, 1.1, 1.08, 1.1, 1.12, 1.08, 1.02, 1.0, 1.0, 1.0, 0.84],
    uptown: [0.2, 0.12, 0.07, 0.05, 0.06, 0.16, 0.36, 0.62, 0.72, 0.6, 0.52, 0.55, 0.64, 0.62, 0.6, 0.66, 0.68, 0.72, 0.7, 0.6, 0.52, 0.45, 0.38, 0.28],
    soho: [0.4, 0.24, 0.14, 0.08, 0.06, 0.1, 0.24, 0.46, 0.62, 0.62, 0.7, 0.86, 1.04, 1.1, 1.08, 1.06, 1.1, 1.16, 1.16, 1.04, 0.92, 0.84, 0.74, 0.58],
    brooklyn: [0.2, 0.13, 0.08, 0.05, 0.06, 0.12, 0.26, 0.46, 0.56, 0.48, 0.44, 0.48, 0.56, 0.56, 0.5, 0.5, 0.54, 0.62, 0.6, 0.54, 0.48, 0.42, 0.34, 0.26] };
  var OFF = {   // (Saturday; Sunday's mornings are emptier still, and nobody is at work)
    midtown: [0.7, 0.5, 0.3, 0.18, 0.12, 0.12, 0.16, 0.24, 0.36, 0.54, 0.76, 0.96, 1.12, 1.18, 1.2, 1.2, 1.18, 1.16, 1.14, 1.12, 1.08, 1.04, 1.0, 0.86],
    finance: [0.12, 0.08, 0.05, 0.04, 0.05, 0.07, 0.1, 0.14, 0.2, 0.26, 0.34, 0.4, 0.42, 0.42, 0.4, 0.38, 0.36, 0.32, 0.28, 0.24, 0.2, 0.18, 0.16, 0.14],
    soho: [0.6, 0.4, 0.24, 0.14, 0.08, 0.08, 0.12, 0.2, 0.34, 0.58, 0.92, 1.22, 1.38, 1.44, 1.46, 1.46, 1.44, 1.4, 1.32, 1.16, 1.0, 0.94, 0.88, 0.76],
    village: [1.2, 0.95, 0.66, 0.4, 0.2, 0.12, 0.16, 0.24, 0.36, 0.54, 0.72, 0.88, 0.98, 1.0, 1.0, 1.0, 1.0, 1.02, 1.06, 1.12, 1.18, 1.24, 1.28, 1.26] };
  function lively(k, h, r) { var T = r && OFF[k] || DAYS[k] || DAYS.village, i = Math.floor(h) % 24, d = T[i] + (T[(i + 1) % 24] - T[i]) * (h - Math.floor(h)); if (r && !OFF[k]) d *= h > 5 && h < 10 ? 0.6 : 1.08; if (r === 2) { if (h > 5 && h < 11) d *= 0.6; else if (h > 20 || h < 4) d *= 0.75; } return d; }
  X.lively = lively;
  // where the city's visitors go: cameras, couples, a slower step
  var SIGHTS = [[-8, -40, 190], [758, 6225, 80], [606, 1760, 110], [390, 321, 120], [886, 6000, 90], [552, 321, 80], [565, 3090, 90]]; function sight() { var f = G.focus, i, o; for (i = 0; i < SIGHTS.length; i++) { o = SIGHTS[i]; if (Math.hypot(f.x - o[0], f.z - o[1]) < o[2]) return true; } return false; }
  function hour() { return RP.Clock && RP.Clock.h != null ? RP.Clock.h : 13; }
  function district() { var f = G.focus; if (f.x > 540 && f.x < 1010 && f.z > 3480 && f.z < 4110) return 'soho'; return RP.Traffic && RP.Traffic.district ? RP.Traffic.district(f.x, f.z) : 'village'; }
  // who walks here at this hour. New Yorkers by what they wear (tools/people/who.py): suits, work clothes, scrubs, running things; the rest are everybody else
  var WEAR = {}; 'nym14 nym15 nym16 nym17 nym18 nym19 nyf13 nyf14 nyf15 nyf16'.split(' ').forEach(function (n) { WEAR[n] = 'suit'; }); WEAR.nym22 = WEAR.nym24 = 'work'; WEAR.nym20 = WEAR.nym21 = WEAR.nyf17 = 'site';   // (site: yellow vests, off a building site)
  WEAR.nym23 = WEAR.nyf18 = 'med'; WEAR.scrubsm = WEAR.scrubsf = 'duty'; WEAR.medicm = WEAR.medicf = 'crew'; WEAR.build1 = WEAR.build2 = 'build'; WEAR.parks1 = 'park'; WEAR.nym25 = WEAR.nyf19 = 'sport'; X.WEAR = WEAR;
  function rest() { return RP.Traffic && RP.Traffic.rest ? RP.Traffic.rest() : 0; }
  // S: how likely each of them is, how many come in twos, how many stand about, how many of those are looking through a phone at the sights,
  // how fast they go, and which way the stream runs (1 downtown, -1 uptown). Made again every few seconds
  var S = { suit: 1, work: 1, site: 1, med: 1, duty: 1, build: 1, park: 1, sport: 1, pair: 0.2, stand: 0.12, film: 0, pace: 1, flow: 0, shop: 0 }, sT = 0; X.mix = S;
  // round the World Trade Center memorial it is quiet: people walk slowly, or stand; nobody poses, no scenes in the street (events.js)
  X.quiet = function (x, z) { return Math.abs(x - 450) < 150 && Math.abs(z - 5642) < 170; };
  function scene() {
    var k = district(), h = hour(), r = rest(), am = h > 6.5 && h < 9.8, pm = h > 16.3 && h < 19, rush = !r && (am || pm), late = h > 21 || h < 5, dawn = h >= 4.5 && h < 7.5;
    S.suit = r ? 0.3 : late || dawn ? 0.5 : 1; S.work = dawn ? 3 : r ? 0.5 : h > 16 ? 0.7 : 1.2; S.site = h >= 5 && h < 18 ? r ? 0.3 : dawn ? 2.5 : 0.9 : h >= 18 && h < 19.5 && !r ? 0.4 : 0.02; S.med = late ? 0.25 : 0.6; S.duty = late ? 0.05 : 0.2; S.crew = 0.03; S.build = !r && h >= 5.5 && h < 16.5 ? h > 14 || h < 7.5 || h > 11.5 && h < 13 ? 1.2 : 0.5 : 0.01; S.park = h >= 7 && h < 16.5 ? 0.4 : 0.01; S.sport = dawn ? 4 : h < 10 ? 1.8 : late ? 0.3 : 0.9; S.pair = 0.2; S.stand = 0.12; S.film = 0; S.pace = 1; S.flow = 0; S.shop = 0;
    if (k === 'finance') { S.suit *= r ? 1 : 7.5; S.pair = r ? 0.3 : 0.14; S.film = r ? 0.4 : 0.12; if (rush) S.flow = am ? 0.45 : -0.45; }
    else if (k === 'midtown') { S.suit *= rush ? 2.4 : 1.1; S.pair = 0.24; S.stand = late ? 0.14 : 0.17; S.film = late && h < 5 ? 0 : 0.35; if (rush) S.flow = am ? 0.2 : -0.2; }
    else if (k === 'uptown') { S.suit *= 1.3; S.med *= 4; S.duty *= 5; S.sport *= 1.8; S.pair = 0.24; S.stand = 0.08; }
    else if (k === 'china') { S.suit *= 0.4; S.work *= 1.6; S.pair = 0.26; S.stand = 0.2; S.film = 0.12; }
    else if (k === 'soho') { S.suit *= 0.5; S.work *= 0.6; S.pair = r ? 0.42 : 0.3; S.stand = 0.16; S.film = 0.3; S.shop = h > 10.5 && h < 21 ? r ? 0.3 : 0.16 : 0; }   // (bags in both hands)
    else if (k === 'village') { S.suit *= 0.5; S.pair = h > 18 || h < 3 || r ? 0.36 : 0.24; S.stand = h > 18 && h < 24 ? 0.18 : 0.13; }
    if (sight() && h > 8.5 && h < 23.5) { S.film = Math.max(S.film, 0.55); S.stand += 0.06; S.pair += 0.1; }
    if (rush) { S.pace = 1.12; S.stand *= 0.6; S.pair *= 0.7; } else if (r) { S.pace = 0.92; S.pair += 0.08; } if (h >= 2.5 && h < 5) { S.stand = 0.06; S.film = 0; } if (X.quiet(G.focus.x, G.focus.z)) { S.pace = 0.82; S.film = 0; S.stand = Math.max(S.stand, 0.2); }
  }
  // three to choose from: the one whose clothes are seen least round here
  function outfit(m) { var b = null, bs = 1e9, t, i, q; for (t = 0; t < 3; t++) { var n = wears(), k = Math.random() * 0.3; for (i = 0; i < L.length; i++) { q = L[i]; if (q.h && q.h.body === n && Math.abs(q.pos.x - m.pos.x) + Math.abs(q.pos.z - m.pos.z) < 80) k++; } if (k < bs) { bs = k; b = n; } } return b; }
  function wears() { var Z = RP.Crowd && RP.Crowd.shapes || {}, B = RP.Chars.KINDS.guest.filter(function (n) { return Z[n]; }), t = 0, i, P = [], f = RP.Crowd && RP.Crowd.fit, p = G.focus; if (!B.length) return null; for (i = 0; i < B.length; i++) t += P[i] = (S[WEAR[B[i]]] || 1) * (f && p ? f(B[i], p.x, p.z) : 1); t *= Math.random(); for (i = 0; i < B.length; i++) if ((t -= P[i]) <= 0) return B[i]; return B[0]; }
  // parks that fill up at an hour of their own: x, z, from, to, how much. js/spots.js asks too, for the benches
  var FULL = [[390, 321, 11.8, 14.5, 0.25], [585, 3125, 13, 21, 0.5]];
  X.full = function () { if (RP.touch) return 0; var F = G.focus, h = hour(), o = 0; for (var i = 0; i < FULL.length; i++) { var q = FULL[i]; o = Math.max(o, q[4] * M.clamp(2 - Math.hypot(F.x - q[0], F.z - q[1]) / 65, 0, 1) * M.clamp(Math.min(h - q[2], q[3] - h) * 2, 0, 1)); } return o; };
  function square() { var F = G.focus; return RP.touch ? 0 : M.clamp(1.8 - Math.hypot((F.x + 8) * 1.6, F.z + 40) / 130, 0, 1); }   // (how much this is Times Square)
  function reach() { return (A.far[qn()] || 90) * (1 - 0.2 * square()); }
  X.want = function () { var h = hour(), k = district(), n = A.many[qn()] || 84, d = lively(k, h, rest()); if (RP.touch) n = Math.min(n, 26); if (RP.Weather && RP.Weather.wet > 0.4) d *= 0.65; return Math.min(212, Math.round(n * d * X.density * (1 + (0.45 + 0.4 * M.clamp(Math.min(h - 17.5, 24 - h), 0, 1)) * square() + X.full()))); };   // (Times Square is the fullest place there is, most of all between dinner and the end of the shows; js/crowd.js draws 300 at most)
  var walks = [], sum = 0, wx = 1e9, wz = 1e9, todo = null, nx = [], ns = 0, wT = 0, comeT = 0, tick = 0, goI = 0; X.shops = 1;
  function round() { scene(); wx = G.focus.x; wz = G.focus.z; todo = R().near(wx, wz, reach() + 5); nx = []; ns = 0; }
  function more(n) { var sq = square(), office = /midtown|uptown/.test(district()); while (todo && n-- > 0) { var h = todo.pop(); if (!h) { walks = nx; sum = ns; todo = null; return; } for (var sd = -1; sd < 2; sd += 2) { var w = side(h.e, sd); if (!good(w) || h.e.L < 14) continue; var q = h.e.L * (h.e.w > 14 ? 1.7 : 1) * Math.min(1.6, range(w, h.e.L / 2)[2] / 3) * (h.d < 45 ? 1.8 : 1); if (sq > 0.2) q *= h.e.w > 14 || /^(Broadway|7 Av)/.test(h.e.name || '') ? 1 + 1.4 * sq : 1 - 0.55 * sq; if (office && h.e.w <= 14 && !/^(Broadway|7 Av)$/.test(h.e.name || '')) q *= 0.45; ns += q; nx.push({ w: w, q: q, d: h.d }); } } }
  var _c = { x: 0, y: 0, z: 0, yaw: 0 }, back = 0;   // (back: how many are out of your sight; a good third of them, so that the street behind you is alive too)
  // front: how many stand or walk in your sight, near enough to tell what they wear. The street you look down comes first: goal() says how many it should
  // have, a full avenue, a third of that in a side street; those behind you and behind the buildings get what is left
  var front = 0, close = 0, wantC = 0, coming = 0, extra = 0, wantF = 0, wantN = 0, NEAR = 80, IN = 61; X.front = function () { return [close, wantC, front, wantF, back, wantN, coming, extra, X.out]; };
  function behind() { back = front = close = coming = extra = 0; for (var i = 0; i < L.length; i++) { var m = L[i]; if (m.seen) { if (m.fr) { front++; if (m.near < 40) close++; } } else if (!m.extra) { back++; if (m.near < 45 && m.state !== 'curb' && !leaving(m)) coming++; } if (m.extra) extra++; } wantN = X.want(); wantF = goal(); wantC = Math.round(wantF * 0.36); stage(); }   // (close: within 40 m, where you really notice them)
  var GOAL = { midtown: [44, 14], uptown: [26, 9], finance: [32, 18], soho: [40, 18], china: [26, 22], village: [28, 18], brooklyn: [10, 6] }, gT = 0, wide = false, mine = null;
  function goal() {
    var F = G.focus, k = district(), g = GOAL[k] || GOAL.village, i, N, b = 1e9; if (G.time > gT || gT > G.time + 2) { gT = G.time + 1; N = R().near(F.x, F.z, 30); wide = false; mine = null; for (i = 0; i < N.length; i++) if (N[i].d < b && N[i].e.kind === 'street') { b = N[i].d; mine = N[i]; wide = N[i].e.w > 14 || N[i].d < 14 && /^(Broadway|7 Av)$/.test(N[i].e.name || ''); } }
    var n = (wide ? g[0] : g[1]) * lively(k, hour(), rest()), sq = square(); n = n * (1 - sq) + Math.max(n, 56 * lively(k, hour(), rest())) * sq; if (X.quiet(F.x, F.z)) n = Math.min(n, 12); if (RP.Weather && RP.Weather.wet > 0.4) n *= 0.65; return Math.round(Math.min(n * X.density * (RP.touch ? 0.36 : qn() === 'low' ? 0.42 : qn() === 'high' ? 1.2 : 1), 80));
  }
  // really in the picture (RP.Traffic.sees is generous, so that nothing goes too early), and no wall between
  function inView(x, y, z, d) {
    var C = RP.R && RP.R.camera; if (d > NEAR || !C || !RP.W || !RP.W.los) return false; var e = C.matrixWorld.elements, p = C.position, dx = x - p.x, dz = z - p.z, l = Math.hypot(e[8], e[10]); if (l < 0.3) return false; var f = -(dx * e[8] + dz * e[10]) / l, t = Math.tan(C.fov * PI / 360) * C.aspect; return f > 1 && Math.abs(dx * e[10] - dz * e[8]) / l < f * t && RP.W.los(p.x, p.y, p.z, x, y + 1.5, z);
  }
  X.inView = inView; X.room = room;
  // out of a house door and onto the sidewalk (near you, so that the street fills from its own houses too): every house number's door is known (assets/map/doors.bin, the big map's), to the metre. Not where a stoop is before it
  var doors = null, doorT = 0; X.out = 0; X.doors = function () { return doors; };
  function loadDoors() {
    if (doors || typeof DecompressionStream !== 'function') return; doors = new Map(); fetch('assets/map/doors.bin?v=1').then(function (q) { return new Response(q.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); }).then(function (b) {
      var v = new DataView(b), n = v.getUint32(4, true), u = new Uint8Array(b), o = 8 + v.getUint32(0, true) + n * 2, i, x = 0, z = 0, k, c; for (i = 0; i < n; i++) { x = (x + (u[o + i] | u[o + n + i] << 8)) << 16 >> 16; z = (z + (u[o + n * 2 + i] | u[o + n * 3 + i] << 8)) << 16 >> 16; k = (x >> 6) * 4096 + (z >> 6); c = doors.get(k); if (!c) doors.set(k, c = []); c.push(x, z); }
    }).catch(function () {});
  }
  function exit() {
    if (!doors || !RP.W || !RP.W.ray) return null; var F = G.focus, glass = wide && Math.random() < 0.5, x = gx + rnd(-26, 26), z = gz + rnd(-26, 26), c = !glass && doors.get((Math.floor(x) >> 6) * 4096 + (Math.floor(z) >> 6)), i = 0; if (!c && !glass) return null; if (c) { i = Math.floor(Math.random() * c.length / 2) * 2; x = c[i]; z = c[i + 1]; } var d = Math.hypot(x - F.x, z - F.z); if (d < 13 || d > 52) return null;
    var N = R().near(x, z, 26), h = null, b = 1e9; for (i = 0; i < N.length; i++) if (N[i].d < b && N[i].e.kind === 'street') { b = N[i].d; h = N[i]; } if (!h || h.s < 4 || h.s > h.e.L - 4) return null; var w = side(h.e, h.side > 0 ? 1 : -1); if (!good(w) || range(w, h.s)[2] < 1.4) return null; at(w, h.s, 0.75, _c); if (glass) { x = _c.x + (_c.x - R().at(h.e, h.s, 0, _o).x); z = _c.z + (_c.z - _o.z); } if (!inView(_c.x, 0.15, _c.z, d) || wall(_c.x, _c.z, 0.15)) return null;
    var dx = x - _c.x, dz = z - _c.z, y = _c.yaw + PI / 2, nx = Math.sin(y), nz = Math.cos(y); if (dx * nx + dz * nz < 0) { nx = -nx; nz = -nz; } var hi = RP.W.ray(_c.x, 1.6, _c.z, nx, 0, nz, 7), lo = RP.W.ray(_c.x, 0.55, _c.z, nx, 0, nz, 7); if (!hi || !lo || hi.t - lo.t > 0.25 || hi.t < 0.4 || glass && !(hi.box && hi.box.mat === 'glass')) return null;   // (a block-long building has one number and many doors: there out of its glass front)
    for (i = 0; i < L.length; i++) if (Math.abs(L[i].pos.x - _c.x) + Math.abs(L[i].pos.z - _c.z) < 2.5) return null;
    var m = make(_c.x + nx * (hi.t + 0.5), _c.z + nz * (hi.t + 0.5), Math.atan2(-nx, -nz)); m.door = true; m.top *= S.pace; m.speed = 0.9; m.near = d; m.seen = m.fr = true; m.y = m.pos.y = floor(_c.x, _c.z); m.s = h.s; L.push(m); X.came++; X.out++; front++; if (d < 40) close++;
    X.go(m, _c.x, _c.z, 1.3, function (q, there) { if (!there) return X.remove(m); m.door = false; m.state = 'go'; if (join(m, m.yaw + (Math.random() < 0.5 ? 1 : -1) * PI / 2)) return; m.lost = 2; }); return m;
  }
  RP.sys.add('peddoors', { order: 41, init: loadDoors });
  // how many there may be in all: those who sit and stand about (js/spots.js, js/outings.js) are not taken from the ones who walk
  function room() { var all = RP.touch ? 90 : qn() === 'low' ? 150 : qn() === 'high' ? 280 : 215; all = Math.min(all, RP.Crowd ? RP.Crowd.MAX - 8 - Math.max(0, RP.Crowd.list.length - L.length) : all); return Math.min(all, extra + wantN + M.clamp(Math.max(wantF - front, (wantC - close) * 2.5), 0, 40)); }
  // the piece of street you are looking at: whoever comes out of your sight comes toward it, or the street empties while you stand there
  var gx = 0, gz = 0; function stage() { var C = RP.R && RP.R.camera, F = G.focus; if (!C) { gx = F.x; gz = F.z; return; } var e = C.matrixWorld.elements, l = Math.hypot(e[8], e[10]) || 1; gx = F.x - e[8] / l * 28; gz = F.z - e[10] / l * 28; }
  function leaving(m) { return Math.sin(m.yaw) * (gx - m.pos.x) + Math.cos(m.yaw) * (gz - m.pos.z) < 0; }
  function come(fill) {
    if (!walks.length) return null; var few = close < wantC && (!fill || close * wantF <= front * wantC || front >= wantF), lack = few || front < wantF, F = G.focus, far = reach(), T = RP.Traffic, eye = T && T.sees, turnTo = null, bn = null, t, i, w, s, f = Math.random(), k, d, see;
    if (few && !fill && doorT < G.time) for (k = 0; k < 4; k++) if (exit()) { doorT = G.time + 0.7; return null; }
    if (few && !fill && (coming > wantC * 1.2 || Math.random() < 0.3 && front < wantF)) { few = false; lack = front < wantF; }   // (some come from far ahead all the same)
    function any() { t = Math.random() * sum; i = 0; while (i < walks.length - 1 && (t -= walks[i].q) > 0) i++; w = walks[i].w; s = rnd(3, w.e.L - 3); at(w, s, f, _c); }
    for (k = lack ? 6 : 1; k > 0; k--) {   // While the street before you is too empty, only places there will do: in sight from 61 m on; and for those close to you behind your back or round a corner, on their way into the picture
      if (!lack) { any(); break; }
      if (few && !fill && k > 2 && mine && mine.e.L > 14) {   // on your own block, a few steps behind the camera, or round the corner from the next street: they walk past you, and no light holds them up
        R().at(mine.e, mine.s, 0, _c); t = Math.sin(_c.yaw) * (gx - F.x) + Math.cos(_c.yaw) * (gz - F.z) > 0 ? -1 : 1; w = side(mine.e, (mine.side > 0 ? 1 : -1) * (Math.random() < 0.8 ? 1 : -1)); if (!good(w)) continue; s = (Math.sin(_c.yaw) * (F.x - _c.x) + Math.cos(_c.yaw) * (F.z - _c.z)) + mine.s; d = Math.min(34, (t < 0 ? s : w.e.L - s) - 6); if (Math.random() < 0.2) t = -t;   // (a few from the far end)
        if (d > 8 && Math.random() < 0.5) { s += t * rnd(7, d); turnTo = null; } else { turnTo = w; bn = bend(w, t < 0 ? w.e.a : w.e.b); if (!bn) { turnTo = null; continue; } w = bn.w; s = bn.at + rnd(3, 26); if (bn.dir > 0) s = w.e.L - s; if (s < 3 || s > w.e.L - 3) { turnTo = null; continue; } }
        at(w, s, f, _c); if (range(w, s)[2] >= 0.5 && Math.hypot(_c.x - F.x, _c.z - F.z) >= 7 && !(eye && eye(_c.x, 1.4, _c.z))) break; turnTo = null; continue;
      }
      t = fill ? (few ? rnd(6, 40) : rnd(10, NEAR)) : few ? -rnd(14, 40) : rnd(IN, NEAR + 5); var ux = (gx - F.x) / 28, uz = (gz - F.z) / 28, N = R().near(F.x + ux * t, F.z + uz * t, 24), h = N[Math.floor(Math.random() * N.length)]; if (!h || h.e.L < 14) continue; w = side(h.e, mine && h.e === mine.e && Math.random() < 0.35 ? (mine.side > 0 ? 1 : -1) : Math.random() < 0.5 ? 1 : -1); if (!good(w)) continue;
      s = M.clamp(h.s + rnd(-9, 9), 3, h.e.L - 3); at(w, s, f, _c); d = Math.hypot(_c.x - F.x, _c.z - F.z); if (d > (few ? 44 : NEAR + 6) || d < (fill ? 5 : 14)) continue; if (!eye) break;
      see = eye(_c.x, 1.4, _c.z); if (fill || !few) { if (see && (fill || d > IN) && inView(_c.x, 0.15, _c.z, Math.min(d, NEAR))) break; if (!fill && !see && back < wantN * 0.5 && d < 60) break; } else if (!see) break;
    }
    if (lack && !k) { if (back + front > wantN * 0.6) return null; any(); } if (!lack && !fill && L.length - extra >= wantN) return null; if (range(w, s)[2] < 0.5 || !WALK[kindAt(_c.x, _c.z)] || wall(_c.x, _c.z, 0.15) || X.inBags(_c.x, _c.z, 0.3)) return null; d = Math.hypot(_c.x - F.x, _c.z - F.z); if (d > far || d < 5) return null;
    if (!fill) { see = eye ? eye(_c.x, 1.4, _c.z) || inView(_c.x, 0.15, _c.z, d) : d < 60; if (see ? d < IN : d < (few ? 7 : 18) || d > far * 0.78 || back > wantN * (few ? 0.45 : 0.5)) return null; } else if (back > wantN * 0.36 && RP.Traffic && RP.Traffic.sees && !RP.Traffic.sees(_c.x, 1.4, _c.z)) return null; for (i = 0; i < L.length; i++) if (Math.abs(L[i].pos.x - _c.x) + Math.abs(L[i].pos.z - _c.z) < 1.6) return null;
    if (front > wantF * (wide ? fill ? 1.5 : 1.25 : 1.1) && inView(_c.x, 0.15, _c.z, d)) return null;   // (a side street isn't an avenue)
    var m = make(_c.x, _c.z, _c.yaw), q = _c.yaw; m.w = w; m.s = s; m.f = f; m.dir = !fill && Math.random() < (few ? 1 : 0.8) ? (Math.sin(q) * (gx - _c.x) + Math.cos(q) * (gz - _c.z) > 0 ? 1 : -1) : Math.random() < 0.5 + S.flow * Math.cos(q) ? 1 : -1; m.top *= S.pace; m.yaw = q + (m.dir > 0 ? 0 : PI); m.speed = m.top; m.near = d; m.seen = fill && RP.Traffic && RP.Traffic.sees ? RP.Traffic.sees(m.pos.x, 1.4, m.pos.z) : d > IN; if (!m.seen) back++; else if ((m.fr = inView(m.pos.x, m.y, m.pos.z, d))) { front++; if (d < 40) close++; } m.y = m.pos.y; L.push(m); X.came++; aim(m); if (few && !fill) m.due = G.time + 60; if (turnTo) { m.bend = turnTo; m.dir = bn.dir; m.yaw = q + (m.dir > 0 ? 0 : PI); aim(m); } var r = few && !fill ? 1 : Math.random();
    var sd = Math.random() < 0.5 ? 0.72 : -0.72; if (r < S.pair && !fill && !m.seen && eye && eye(m.pos.x - Math.cos(m.yaw) * sd, 1.4, m.pos.z + Math.sin(m.yaw) * sd)) r = 1;   // (the first is round the corner, but you'd see the second appear: then they come alone)
    if (r < S.pair) { var n = make(_c.x, _c.z, m.yaw); n.f = f; n.w = w; n.s = s; n.side = sd; n.pos.x -= Math.cos(m.yaw) * n.side; n.pos.z += Math.sin(m.yaw) * n.side; n.near = d; if (WALK[kindAt(n.pos.x, n.pos.z)]) { if (Math.random() < 0.45) { m.state = n.state = 'act'; m.pose = 'talk'; n.pose = m.pose === 'talk' && Math.random() < 0.5 ? 'listen' : 'talk'; m.speed = n.speed = 0; m.until = n.until = rnd(15, 70); m.face = n.pos; n.face = m.pos; m.yaw = Math.atan2(n.pos.x - m.pos.x, n.pos.z - m.pos.z); n.yaw = m.yaw + PI; } else { n.lead = m; m.mate = n; n.top = m.top = Math.min(m.top, 1.35); n.speed = m.speed; n.state = 'mate'; } L.push(n); X.came++; } }
    else if (r < S.pair + S.stand) { r = (r - S.pair) / S.stand; m.state = 'act'; m.pose = r < 0.58 ? 'text' : r < 0.75 ? 'phone' : 'idle'; if (Math.random() < S.film) m.pose = sight() ? 'film' : 'text'; m.until = rnd(8, 60); m.speed = 0; var f0 = m.f; m.f = Math.random() < 0.7 ? 1 : 0; at(w, s, m.f, _c); if (!fill && !m.seen && eye && eye(_c.x, 1.4, _c.z)) { m.f = f0; at(w, s, f0, _c); }   // (by the wall or the curb you might see them appear: then where they are)
      m.pos.x = _c.x; m.pos.z = _c.z; m.yaw = _c.yaw + w.sd * PI / 2 * (m.f ? 1 : -1) + rnd(-0.6, 0.6); if (m.f) m.yaw = _c.yaw + w.sd * PI / 2 + rnd(-0.7, 0.7); }
    return m;
  }
  function drop(i) { var m = L[i]; m.gone = true; if (m.call) hangUp(m, false); if (m.lead) { m.lead.mate = null; m.lead = null; } if (m.mate) { var n = m.mate; n.lead = null; m.mate = null; n.state = 'go'; n.q.length = 0; n.w = m.w; n.dir = m.dir; n.s = m.s; aim(n); } undress(m); if (m.h) { RP.Crowd.remove(m.h); m.h = null; } L[i] = L[L.length - 1]; L.pop(); X.went++; if (X.onRemove) X.onRemove(m); }
  X.remove = function (m) { var i = L.indexOf(m); if (i >= 0) drop(i); };
  X.release = function (m) { m.keep = m.extra = m.wild = false; m.fy = null; m.brave = false; calm(m); };
  X.shown = function () { var n = 0; for (var i = 0; i < L.length; i++) if (L[i].seen) n++; return n; };
  X.n = function () { return L.length; };
  X.add = function (p, o) {
    o = o || {}; var m = make(p.x, p.z, p.yaw); if (p.y != null) { m.y = m.pos.y = p.y; } m.keep = !!o.keep; m.robbed = !!o.robbed; if (o.fem != null) m.wantF = !!o.fem; m.body = o.body || null; m.asIs = !!(o.body && o.asIs); m.near = Math.hypot(p.x - G.focus.x, p.z - G.focus.z); m.seen = true; var a = o.at && o.at.pos || o.at; m.from = a ? { x: a.x, y: 0, z: a.z } : null; L.push(m); X.came++;
    if (m.near < 40) dress(m, true); if (o.mood === 'run') { m.fear = 3; run(m); if (o.robbed) X.say(m, one(HURT)); } else if (o.mood === 'angry') mad(m, 9); else if (o.mood === 'cower') { m.fear = 3; cower(m); } else if (o.mood === 'film') film(m); else if (o.mood === 'stand' || o.keep) { m.state = 'act'; m.until = 1e9; m.pose = o.pose || 'idle'; } else join(m); return m;
  };
  X.near = function (x, z, r, fn) { for (var i = L.length - 1; i >= 0; i--) { var m = L[i]; if (!m) continue; var d = Math.hypot(m.pos.x - x, m.pos.z - z); if (d < r) fn(m, d); } };
  X.scare = function (x, z, r, k, kind) { var f = { x: x, y: 0, z: z }; X.near(x, z, r, function (m, d) { if (!m.keep || m.wild) fright(m, f, d > r * 0.6 ? Math.max(1, k - 1) : k, kind); }); };
  X.act = function (m, p, secs, face) { m.state = 'act'; m.pose = p || 'idle'; m.t = 0; m.until = secs || 5; m.face = face || null; };
  X.go = function (m, x, z, sp, then) { m.state = 'to'; m.pose = 'idle'; m.gx = x; m.gz = z; m.gs = sp || m.top; m.then = then || null; m.t = 0; m.face = null; };
  X.angry = function (m, secs, at) { mad(m, secs, at); }; X.flee = run; X.down = knock; X.join = join; X.range = range; X.side = side; X.at = at; X.good = good;

  function going(m) {
    var F = G.focus, far = A.far[qn()] || 90, d = Math.hypot(m.pos.x - F.x, m.pos.z - F.z); m.near = d; m.seen = !RP.Traffic || !RP.Traffic.sees || RP.Traffic.sees(m.pos.x, m.y + 1.3, m.pos.z); m.fr = m.seen && inView(m.pos.x, m.y, m.pos.z, d); if (m.keep) return false; m.off = m.seen ? 0 : m.off + L.length / 60 / 3; m.nf = m.fr || d > NEAR ? 0 : (m.nf || 0) + L.length / 60 / 3; if (m.waits || m.call || m.due > G.time && d < 50) return false; return d > far * 1.18 || m.off > 5 && d > far * 0.8 || m.off > 6 && d > 35 && (back > wantN * 0.55 || L.length > room() + 2) || m.off > 3 && d > 25 && back > wantN * (front < wantF || close < wantC ? 0.25 : 0.36) && leaving(m) || (close < wantC || front < wantF) && L.length > room() - 6 && m.nf > 4 && d > 26 && leaving(m) && m.state !== 'curb' && m.state !== 'cross';   // (no room, and too few before you: whoever is on their way out of the picture makes room, even just outside its edge)
  }
  // everybody keeps out of everybody's way: a push to the side, to the right when they come straight at each other
  var row = []; function west(a, b) { return a.pos.x - b.pos.x; }   // (from west to east: whoever is more than 1.6 m further on needn't be looked at)
  function crowd() {
    var P = G.player, n = L.length, i, j; row.length = n; for (i = 0; i < n; i++) { L[i].px = 0; L[i].pz = 0; row[i] = L[i]; } row.sort(west); for (i = 0; i < n; i++) { var a = row[i]; if (a.near > 60 && (a.id + tick) % 3) continue; for (j = i + 1; j < n; j++) { var b = row[j], dx = b.pos.x - a.pos.x; if (dx > 1.6) break; var dz = b.pos.z - a.pos.z; if (dz > 1.6 || dz < -1.6) continue; var d2 = dx * dx + dz * dz; if (d2 > ((a.lead === b || b.lead === a) ? 0.2 : 2.2)) continue; if (d2 < 0.0025) { dx = Math.sin(a.id * 2.4); dz = Math.cos(a.id * 2.4); d2 = 1; } var d = Math.sqrt(d2), k = Math.max(0, 1.45 - d) * 0.8; if (a.speed > 0.1) shove(a, -dx / d, -dz / d, k); if (b.speed > 0.1) shove(b, dx / d, dz / d, k); } }
    if (P && P.pos && !P.vehicle) X.near(P.pos.x, P.pos.z, 1.7, function (m, d) { var dx = (m.pos.x - P.pos.x) / (d || 1), dz = (m.pos.z - P.pos.z) / (d || 1); if (m.speed > 0.1) shove(m, dx, dz, (1.7 - d) * 1.1); if (d < 0.75 && m.state !== 'down' && !m.keep && (P.speed || 0) > 4.4 && !(m.bumpT > G.time)) { m.bumpT = G.time + 4; if (m.actor) m.actor.move('stumble'); X.say(m, one(BUMP)); if (!alarmed(m)) { m.from = { x: P.pos.x, y: 0, z: P.pos.z }; X.act(m, 'idle', 1.6, P.pos); } } });
  }
  function shove(m, x, z, k) { var s = Math.sin(m.yaw), c = Math.cos(m.yaw), f = x * s + z * c, r = -x * c + z * s; if (f < -0.2 && Math.abs(r) < 0.5) r = r < 0 ? -0.8 : 0.8; r *= k; m.px += -c * r + s * Math.min(0, f) * k * 0.25; m.pz += s * r + c * Math.min(0, f) * k * 0.25; }
  // cars that come at people: they jump, if they see it in time
  function cars(dt) {
    var V = RP.Vehicles && RP.Vehicles.list, i, j; if (!V) return; if ((fastT -= dt) < 0) { fastT = 0.15; fast.length = 0; for (i = 0; i < V.length; i++) { var v = V[i], sp = Math.abs(v.v || 0); if (v.ty.water || v.ty.air || sp < 4.5 || v.traffic && v.traffic.st === 0 && v.traffic.fear <= 0) continue; fast.push(v); } }
    for (i = 0; i < fast.length; i++) { v = fast[i]; var s = Math.sin(v.yaw), c = Math.cos(v.yaw), vx = v.vx != null ? v.vx : s * v.v, vz = v.vz != null ? v.vz : c * v.v, q = Math.hypot(vx, vz); if (q < 4) continue; for (j = 0; j < L.length; j++) { var m = L[j], dx = m.pos.x - v.pos.x, dz = m.pos.z - v.pos.z; if (dx > 26 || dx < -26 || dz > 26 || dz < -26 || m.state === 'down' || m.state === 'dive' || m.state === 'getup') continue; var f = (dx * vx + dz * vz) / q - v.ty.len / 2, l = Math.abs(dx * vz - dz * vx) / q; if (f < -1 || f > q * 1.25 || l > v.ty.wid / 2 + 1.0) continue; m.warn = (m.warn || 0) + dt; m.warnT = G.time; if (m.warn > 0.12 + 0.3 * (1 - m.bold) || f / q < 0.35 && m.warn > 0.1) { m.warn = 0; dive(m, v); } } }
  }
  // after a jump to another part of town (a new game, a fast trip): the street there is full at once, as soon as its ground has come
  var lx = 1e9, lz = 1e9, fresh = 0;
  function jumped(dt) {
    var F = G.focus; if (Math.hypot(F.x - lx, F.z - lz) > 60 && lx < 1e8) { for (var i = L.length - 1; i >= 0; i--) if (!L[i].keep) drop(i); walks = []; round(); fresh = 6; } lx = F.x; lz = F.z; if (fresh <= 0) return; fresh -= dt; var t0 = performance.now(); while (todo && performance.now() - t0 < 1.2) more(1); if (todo) return;   // (a little a step, or the picture stops)
    if (!walks.length || tick % 60 === 0) { if (!todo && tick % 15 === 0) round(); if (!walks.length) return; } behind(); var n = room(); for (i = 0; i < 260 && L.length < n && performance.now() - t0 < 1.8; i++) come(true); if (L.length >= n * 0.92) { fresh = 0; madeT = 0; dressing(); }
  }
  // the same while the picture is still dark (Game.go, once the ground is there): 0.4 s at most, the rest comes as above
  X.arrive = function () {
    var F = G.focus, t0, i, n; if (Math.hypot(F.x - lx, F.z - lz) > 60 && L.length) { behind(); if (lx < 1e8 || L.length < room() * 0.92) for (i = L.length - 1; i >= 0; i--) if (!L[i].keep) drop(i); }
    lx = F.x; lz = F.z; behind(); n = room(); if (L.length >= n * 0.92) return; sides.clear(); walks = []; round(); more(1e9); behind(); n = room(); t0 = performance.now(); for (i = 0; i < 4000 && L.length < n && (i < 200 || performance.now() - t0 < 400); i++) come(true);   // (the clock starts here: in a new game finding the sidewalks took all of it, and nobody came)
    for (i = 0; i < L.length; i++) going(L[i]); fresh = L.length < n * 0.92 ? 6 : 0; if (RP.Chars && RP.R && RP.R.scene) for (i = 0; i < 20; i++) { madeT = 0; dressing(); }
  };
  X.start = function () { var C = RP.Crowd, k; bodyT = G.time + 6; if (C && C.update && RP.R && RP.R.camera) for (k = 0; k < 40 && C.ready() < 6; k++) C.update(0.13);   // (behind the loading picture: the first six bodies)
    lent = 0; round(); more(1e9); behind(); var n = room(), i; for (i = 0; i < 4000 && L.length < n; i++) come(true); for (i = 0; i < L.length; i++) going(L[i]); fresh = L.length < n * 0.9 ? 6 : 0; if (RP.Chars && RP.R && RP.R.scene) { madeT = 0; for (i = 0; i < 20; i++) { madeT = 0; dressing(); } } };
  X.clear = function () { while (L.length) drop(L.length - 1); lent = 0; X.road.length = 0; X.density = 1; walks = []; todo = null; wx = lx = 1e9; fresh = 0; sides.clear(); fast.length = 0; };
  // a park writes its beds and paths into the ground when it comes (js/city/parks.js): measure the sidewalks again then, and now and then
  var again = 0, seenParks = -1, lostT = 0;
  function remeasure(dt) { again += dt; if ((lostT -= dt) > 0) return; lostT = 1; lost(); var n = 0, i = 1, B = RP.Parks && RP.Parks.by, k; for (k in B) { if (B[k].state >= 2) n += i; i++; } if (n === seenParks && again < 30) return; if (n !== seenParks) for (i = L.length - 1; i >= 0; i--) if (!L[i].keep && L[i].state !== 'down' && kindAt(L[i].pos.x, L[i].pos.z) === 11) drop(i);   // (its beds and fences came up round them)
    again = 0; seenParks = n; sides.forEach(function (w) { w.r = []; }); }
  function lost() { for (var i = L.length - 1; i >= 0; i--) if (L[i].lost > 1 && !L[i].keep && (!L[i].seen && L[i].near > 12 || L[i].near > 50)) drop(i); }   // caught behind a fence, and nobody is looking
  // pushed aside, or along a wall: you see them turn the way they really go (m.dy, on top of m.yaw, which says where they want to), so nobody sidles
  function facing(m, ox, oz, dt) {
    if (m.near > 45 || m.gone) { m.dy = 0; return; } var x = m.pos.x - ox, z = m.pos.z - oz, a = 0; if (x * x + z * z > 0.16 * dt * dt && m.speed > 0.3 && m.state !== 'down' && m.state !== 'getup' && m.state !== 'dive') { a = M.wrap(Math.atan2(x, z) - m.yaw); if (Math.abs(a) < 0.4) a = 0; }
    if (a || m.dy) { m.dy = M.damp(m.dy || 0, a, 9, dt); if (!a && Math.abs(m.dy) < 0.01) m.dy = 0; }
  }
  X.step = function (dt) { remeasure(dt);
    tick++; few = 3; jumped(dt); var i; X.shops = hour() > 9 && hour() < 21 ? 1 : 0.25; if (tick % 4 === 0) crowd(); cars(dt); X.road.length = 0;
    for (i = L.length - 1; i >= 0; i--) { var m = L[i]; if (!m) continue; if (m.warn && G.time - m.warnT > 0.5) m.warn = 0; if (m.px == null) { m.px = 0; m.pz = 0; } var half = m.near > 50 && !m.actor && (m.state === 'go' || m.state === 'mate' || m.state === 'act' || m.state === 'curb' || m.state === 'cross'); if (!half) { var ox = m.pos.x, oz = m.pos.z; stepOne(m, dt); facing(m, ox, oz, dt); } else if ((m.id + tick) & 1) stepOne(m, dt * 2); if (m.waits) cabs(m, dt);   // (half as often from 50 m on: two centimetres at a time)
      if (!m.gone && (m.state === 'cross' || m.y < 0.08) && m.state !== 'act') X.road.push(m); }
    for (i = 0; i < 3 && L.length; i++) { goI = (goI + 1) % L.length; if (going(L[goI])) drop(goI); else { m = L[goI]; if (m.h && !m.actor && !m.seen && m.near > 25 && m.hn < 30 && !m.keep && RP.Crowd.ready() > m.hn + 2) { RP.Crowd.remove(m.h); m.h = null; look(m); } } }
    if ((swapT -= dt) < 0 && RP.Chars && RP.R && RP.R.scene) { swapT = 0.15; dressing(); } if ((wT -= dt) < 0 && (Math.hypot(G.focus.x - wx, G.focus.z - wz) > 14 || !walks.length && !todo)) { wT = 0.6; round(); } if (todo) more(4);
    if ((comeT -= dt) < 0) { comeT = 0.05; if ((sT += 0.05) > 3) { sT = 0; scene(); } if (tick % 45 < 3) dogs(); behind(); if (L.length < room()) { var t0 = performance.now(); for (i = 0; i < 5; i++) if (come(false) || performance.now() - t0 > 0.7) break; } }
    var N = RP.Combat && RP.Combat.noises; if (N && tick % 6 === 0) for (i = 0; i < N.length; i++) { var n = N[i]; if (n.ped || n.kind !== 'shot' && n.kind !== 'explosion') continue; n.ped = true; X.scare(n.p.x, n.p.z, Math.min(70, n.r * 0.75), 3, 'shot'); }
  };
  RP.sys.add('crowd', { order: 41, start: X.start, clear: X.clear, step: X.step, frame: function (dt, sdt, on) { X.frame(on === false ? 0 : sdt == null ? dt : sdt); } });
  RP.on('crash', function (o) { if (o && o.pos && (o.dv || 0) > 5) X.scare(o.pos.x, o.pos.z, 26, 1, 'crash'); });
  RP.on('crime', function (o) { if (!o || !o.pos) return; if (o.kind === 'assault' || o.kind === 'hitrun') X.scare(o.pos.x, o.pos.z, 20, 2, 'fight'); else if (o.kind === 'carjack') X.scare(o.pos.x, o.pos.z, 14, 1, 'fight'); });
})();
