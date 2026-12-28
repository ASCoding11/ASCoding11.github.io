/*
 * Moving cars (RP.Traffic): the street round you, on the real lanes, lights and one-way streets of RP.Roads.
 *
 * Every car runs on rails: it follows a lane, keeps its distance (the "intelligent driver" rule: 1.2 s and 2 m), slows for bends, stops
 * for red lights and stop signs, takes a junction only when it has been let in, when nobody who goes first is coming and when there is
 * room on the far side, and changes lane or edges past what stands in its way. Physics (RP.Vehicles.drive) has a car only for the
 * second or two after a hard knock. All of it is worked out here in plain numbers, so tests/traffic-check.js can run it without a page.
 *
 *   RP.Traffic.cars              the records: { v: vehicle, p: piece of way it is on, s: metres along it, sp: speed, why: what it waits for }
 *   .hit(v, from) .eject(v, pos) .reseat(v) .step(v, dt)     what vehicles.js calls: rammed; its driver is thrown out; the driver's seat; (nothing)
 *   .take(v)                     hand a car over: it stays where it is and is yours now (police, story). .give(v) puts one of yours on the rails; true if it could
 *   .calm(id, x, z, r)           no new cars in there, and those that come turn off; .calm(id) ends it (a road block, a scene)
 *   .hail(pos)                   the nearest free cab pulls over by pos: it, or null
 *   .fright(x, z, r)             drivers within r of a shot or a crash take fright
 *   .density                     1: as many as the hour and the district have; missions may turn it down
 *   .sees(x, y, z)               is that spot on the screen, with nothing in front of it (peds.js, police.js use it too)
 *
 * On a vehicle of ours: v.traffic (the record), v.blink (-1 left, 1 right, 2 both), v.siren (police, ambulances: everybody makes way).
 * Any vehicle in RP.Vehicles.list, the player and everybody in RP.G.ents is something to stop for.
 */
(function () {
  'use strict';
  var M = RP.M, G = RP.G, X = RP.Traffic = { cars: [], density: 1, spawned: 0, removed: 0, knots: 0 };
  var A = X.TUNE = {
    acc: 1.9, brake: 2.4, hard: 8, headway: 1.15, gap: 2.1,      // m/s2 pulling away, stopping, at worst · s and m to the car ahead
    lat: 2.7,                                                      // m/s2 sideways in a bend
    many: { low: 12, medium: 36, high: 46 },
    seen: 95, hidden: 38, far: 250, gone: 285, unseen: 165,        // m: nearest a car may appear in view, out of view · ring · removed beyond · removed out of view beyond
    honk: 2.2, dodge: 2.6                                          // s before a driver blows the horn, before they try to get round
  };
  var cars = X.cars, STEP = 2, think = 0;
  function R() { return RP.Roads; }
  function rnd(a, b) { return a + Math.random() * (b - a); }

  // ------------------------------------------------------------------ the ways: a lane of a street between two junctions, or a link through a junction
  // { id, L, m, h: metres between points, X, Z, Y, H: heading, C: the most speed there (it already slows for what comes in this piece), cars }
  var pieces = new Map(), links = new Map(), UID = 0;
  function make(P, y0, y1, Yf) {
    // P: [x, z ...]. Round off corners, then points every 2 m or so
    var n = P.length / 2, i, k, S = [0]; for (i = 1; i < n; i++) S.push(S[i - 1] + Math.hypot(P[i * 2] - P[i * 2 - 2], P[i * 2 + 1] - P[i * 2 - 1]));
    var L = Math.max(0.05, S[n - 1]), m = Math.max(2, Math.ceil(L / STEP) + 1), h = L / (m - 1), o = { id: ++UID, L: L, m: m, h: h, X: new Float32Array(m), Z: new Float32Array(m), Y: null, H: new Float32Array(m), C: new Float32Array(m), cars: [] }, j = 0;
    for (i = 0; i < m; i++) { var s = i * h; while (j < n - 2 && S[j + 1] < s) j++; var l = S[j + 1] - S[j] || 1e-6, t = M.clamp((s - S[j]) / l, 0, 1); o.X[i] = P[j * 2] + (P[j * 2 + 2] - P[j * 2]) * t; o.Z[i] = P[j * 2 + 1] + (P[j * 2 + 3] - P[j * 2 + 1]) * t; }
    if (y0 || y1 || Yf) { o.Y = new Float32Array(m); for (i = 0; i < m; i++) o.Y[i] = Yf ? Yf(i * h / L) : y0 + (y1 - y0) * i / (m - 1); }
    for (i = 0; i < m; i++) { var a = Math.max(0, i - 1), b = Math.min(m - 1, i + 1); k = Math.atan2(o.X[b] - o.X[a], o.Z[b] - o.Z[a]); o.H[i] = i ? o.H[i - 1] + M.wrap(k - o.H[i - 1]) : k; }
    return o;
  }
  // the speed at each point: the limit, the bends, and room to brake for the next bend
  function speeds(o, limit) {
    var i, w = Math.max(1, Math.round(3 / o.h)); for (i = 0; i < o.m; i++) { var a = Math.max(0, i - w), b = Math.min(o.m - 1, i + w), k = Math.abs(o.H[b] - o.H[a]) / ((b - a) * o.h || 1); o.C[i] = Math.min(limit, Math.max(2.4, Math.sqrt(A.lat / Math.max(k, 1e-4)))); }
    for (i = o.m - 2; i >= 0; i--) o.C[i] = Math.min(o.C[i], Math.sqrt(o.C[i + 1] * o.C[i + 1] + 2 * 1.7 * o.h)); return o;
  }
  var _p = { x: 0, y: 0, z: 0, yaw: 0 };
  // how much of the end of a street belongs to its junction: at least enough for a corner to be round
  function trim(e, atB) {
    var d = atB ? e.db : e.da, n = R().N[atB ? e.b : e.a], q = R().at(e, atB ? e.L : 0, 0).yaw + (atB ? 0 : Math.PI), bend = false;
    for (var i = 0; i < n.e.length; i++) { var o = R().E[n.e[i]]; if (o === e || !o.ok) continue; var y = R().at(o, o.a === n.i ? Math.min(5, o.L / 2) : Math.max(o.L - 5, o.L / 2), 0).yaw + (o.a === n.i ? 0 : Math.PI); if (Math.cos(y - q) < 0.9) bend = true; }
    return bend ? Math.max(d, 5) : d;
  }
  function order(l, dir) { return l.map(function (o, i) { return i; }).sort(function (a, b) { return (l[a] - l[b]) * dir; }); }   // left to right, as the driver sees them
  // Here and there the sidewalk is wider, or the roadway further over, than the street's own numbers say: all its lanes move sideways together
  // there, a little at a time, as far as the pavement allows. Every 3 m along the street; metres to add to a lane's place across it
  var asideOf = new Map();
  function plainEnd(n) { return n.e.filter(function (i) { return R().E[i].ok; }).length < 3; }
  function shifts(e) {
    var o = asideOf.get(e.i); if (o !== undefined) return o; var K = RP.City && RP.City.kind; o = null; if (!K || e.kind !== 'street' || e.deck || e.over) return null;
    var lo = 1e9, hi = -1e9, all = e.f.concat(e.r), n = Math.max(2, Math.ceil(e.L / 3) + 1), i, d, any = false; all.forEach(function (q) { lo = Math.min(lo, q); hi = Math.max(hi, q); }); o = new Float32Array(n);
    for (i = 0; i < n; i++) {
      var s = e.L * i / (n - 1), mid = (lo + hi) / 2, a = 0, b = 0, k; R().at(e, s, mid, _p); k = K(_p.x, _p.z); if (k === 255) return null; if (k !== 0 && k !== 8) continue;
      for (d = 0.5; d < 16; d += 0.5) { R().at(e, s, mid + d, _p); k = K(_p.x, _p.z); if (k !== 0 && k !== 8) break; b = d; } for (d = 0.5; d < 16; d += 0.5) { R().at(e, s, mid - d, _p); k = K(_p.x, _p.z); if (k !== 0 && k !== 8) break; a = d; }
      var h = (hi - lo) / 2, nb = h + 1.1 - b, na = h + 1.1 - a; if (nb > 0 && na < 0) o[i] = -Math.min(nb, -na, 3); else if (na > 0 && nb < 0) o[i] = Math.min(na, -nb, 3); if (o[i]) any = true;
    }
    if (any) { var g = 0.13 * e.L / (n - 1); if (plainEnd(R().N[e.a])) o[0] = 0; if (plainEnd(R().N[e.b])) o[n - 1] = 0;
      for (i = 1; i < n; i++) if (Math.abs(o[i]) < Math.abs(o[i - 1]) - g) o[i] = o[i - 1] - Math.sign(o[i - 1]) * g; for (i = n - 2; i >= 0; i--) if (Math.abs(o[i]) < Math.abs(o[i + 1]) - g) o[i] = o[i + 1] - Math.sign(o[i + 1]) * g;
      if (plainEnd(R().N[e.a])) for (i = 0; i < n && Math.abs(o[i]) > i * g; i++) o[i] = Math.sign(o[i]) * i * g; if (plainEnd(R().N[e.b])) for (i = n - 1; i >= 0 && Math.abs(o[i]) > (n - 1 - i) * g; i--) o[i] = Math.sign(o[i]) * (n - 1 - i) * g; }
    else o = null; asideOf.set(e.i, o); return o;
  }
  function aside(o, e, s) { if (!o) return 0; var f = M.clamp(s / e.L, 0, 1) * (o.length - 1), i = Math.min(o.length - 2, f | 0); return o[i] + (o[i + 1] - o[i]) * (f - i); }
  // Where a street goes straight on, its next piece's lanes may lie some metres beside its own, or be more or fewer. A car can't step sideways, so
  // the lanes bend to one another over the last metres: all of it on the piece with more lanes (it has the room), shared by two that have as many.
  function ends(e) { var a = trim(e, false), b = trim(e, true); if (a + b > e.L - 1) { var q = Math.max(0.05, e.L - 1) / (a + b); a *= q; b *= q; } return [a, b]; }
  function offs(e, dir) { return dir > 0 ? e.f : e.r; }
  function tip(e, dir, n, end) { var t = ends(e); R().at(e, (dir > 0) === end ? e.L - t[1] : t[0], offs(e, dir)[n], _p); return { x: _p.x, z: _p.z, y: _p.y, yaw: _p.yaw + (dir > 0 ? 0 : Math.PI) }; }
  function slip(e) { return !!(e.deck && e.deck.ramp); }   // (a ramp of the raised FDR Drive: tools/city/fdrramps.py)
  function small(e) { return e.kind === 'ramp' || slip(e); } function big(e) { return (e.kind === 'highway' || e.kind === 'deck') && !slip(e); }   // (a ramp, and a road that has ramps)
  function ahead(e, dir) {   // the piece that is this one's straight on, or null. Where a ramp leaves a road, that is the road
    var b = null, m = 1; R().next(e, dir).forEach(function (q) { var t = Math.abs(q.turn) + (slip(q.e) && !slip(e) || small(q.e) && big(e) ? 0.4 : 0); if (q.e.ok && !q.back && q.e !== e && Math.abs(q.turn) < 0.45 && t < m) { m = t; b = q; } }); return b;
  }
  function behind(e, dir) {   // and the one it is straight on for
    var N = R().N[dir > 0 ? e.a : e.b], b = null, t = 1; N.e.forEach(function (i) { var o = R().E[i]; if (o === e || !o.ok) return; [1, -1].forEach(function (d) { if ((d > 0 ? o.b : o.a) !== N.i || !offs(o, d).length) return; var q = ahead(o, d), u = q ? Math.abs(q.turn) + (slip(o) && !slip(e) || small(o) && big(e) ? 0.4 : 0) : 1; if (q && q.e === e && q.dir === dir && u < t) { t = u; b = { e: o, dir: d }; } }); }); return b;
  }
  function onto(a, da, n, b, db) {   // which lane of b lane n of a goes on as
    var l = offs(a, da), m = offs(b, db), k = order(l, da).indexOf(n), o = order(m, db), p = tip(a, da, n, true), c = Math.cos(p.yaw), s = Math.sin(p.yaw), g = 1e9, r = o[0], i;
    function off(e, dir, i, end) { var t = tip(e, dir, i, end); return (t.x - p.x) * c - (t.z - p.z) * s; }
    if (m.length > l.length && big(b) && (big(a) || small(a))) {   // more lanes on a drive: side by side as they are, where they lie
      var A = order(l, da).map(function (i) { return off(a, da, i, true); }), B = o.map(function (i) { return off(b, db, i, false); }), best = 0; for (i = 0; i <= m.length - l.length; i++) { var d = 0; A.forEach(function (x, j) { d += Math.abs(B[i + j] - x); }); if (d < g - 0.01) { g = d; best = i; } } return o[best + k];
    }
    if (m.length >= l.length && (slip(a) === slip(b) || m.length === l.length)) return o[k + (m.length > l.length && k * 2 >= l.length ? m.length - l.length : 0)];
    m.forEach(function (x, i) { var d = Math.abs(off(b, db, i, false)); if (d < g) { g = d; r = i; } }); return r;
  }
  // a lane of the drive that only leads up a ramp: the drive goes on with fewer lanes, none of them close to this one's end, and the ramp begins right there
  function leaves(e, dir, n) {
    if (!big(e) || offs(e, dir).length < 2) return false; var on = ahead(e, dir); if (!on || offs(on.e, on.dir).length >= offs(e, dir).length) return false; var p = tip(e, dir, n, true), c = Math.cos(p.yaw), s = Math.sin(p.yaw);
    function near(q) { return Math.min.apply(null, offs(q.e, q.dir).map(function (x, i) { var t = tip(q.e, q.dir, i, false); return Math.abs((t.x - p.x) * c - (t.z - p.z) * s); })); }
    return near(on) > 2.2 && R().next(e, dir).some(function (q) { return q.e.ok && !q.back && small(q.e) && near(q) < 1.2; });
  }
  function swing(e) { var t = ends(e); return Math.min(9, (e.L - t[0] - t[1]) * 0.14); }   // how far sideways its lanes can go over half its length
  // metres to add to the lane's place across the street, at its end or its beginning
  function joint(e, dir, n, end) {
    var o = end ? ahead(e, dir) : behind(e, dir); if (!o || end && leaves(e, dir, n)) return 0; var a = end ? { e: e, dir: dir } : o, b = end ? o : { e: e, dir: dir }, la = offs(a.e, a.dir).length, lb = offs(b.e, b.dir).length, i = n, j = -1, k;
    if (end) { if (la < lb) return 0; j = onto(a.e, a.dir, n, b.e, b.dir); } else { if (lb < la) return 0; for (k = 0, i = -1; k < la; k++) if (onto(a.e, a.dir, k, b.e, b.dir) === n) i = k; if (i < 0) return 0; j = n; }
    var p = tip(a.e, a.dir, i, true), q = tip(b.e, b.dir, j, false), dx = q.x - p.x, dz = q.z - p.z, w = dz * Math.sin(p.yaw) - dx * Math.cos(p.yaw), f = dx * Math.sin(p.yaw) + dz * Math.cos(p.yaw); if (Math.abs(p.y - q.y) > 2.5 || Math.abs(w) > 16 || f > 5 && Math.abs(w) < 0.3 * f) return 0;
    var ra = swing(a.e), rb = swing(b.e), h = la !== lb ? 1 : ra / (ra + rb), g = (end ? 1 : -1) * M.clamp(w * (end || la !== lb ? h : 1 - h), end ? -ra : -rb, end ? ra : rb); return Math.abs(g) > 0.8 && facing(e, dir, n, end, g) ? 0 : g;
  }
  // all the lanes of a piece bend over the same length at its end; where some run into one, everybody waits while there still is room side by side:
  // that many metres before the end
  var funnels = new Map();
  function funnel(e, dir) {
    var k = e.i * 2 + (dir > 0 ? 1 : 0), o = funnels.get(k); if (o) return o; var l = offs(e, dir), t = ends(e), h = (e.L - t[0] - t[1]) / 2, J = l.map(function (x, i) { return joint(e, dir, i, true); }), m = Math.max.apply(null, J.map(Math.abs)); o = { len: Math.min(h, Math.max(10, 7 * m)), stop: 1e9 }; var back = 0;
    for (var a = 0; a < l.length; a++) for (var b = a + 1; b < l.length; b++) { var d0 = (l[a] - l[b]) * dir, d1 = d0 + J[a] - J[b]; if (Math.abs(d1) > 2.4 && d0 * d1 > 0) continue; var u = 0; while (u < 1 && Math.abs(d0 + (d1 - d0) * M.smooth(u)) > 2.75) u += 0.04; back = Math.max(back, o.len * (1 - u) + 0.5); }
    if (back) o.stop = back; funnels.set(k, o); return o;
  }
  // would a lane that goes over sideways by w at that end lie on one of the other direction?
  function facing(e, dir, n, end, w) {
    var o = offs(e, dir)[n], z = offs(e, -dir), i, t = ends(e), s = (dir > 0) === end ? e.L - t[1] - 1 : t[0] + 1, bad = z.some(function (x) { return Math.abs(o + w * dir - x) < 2.6 && Math.abs(o + w * dir - x) < Math.abs(o - x); }); if (bad) return true;
    R().at(e, s, o + w * dir, _p); var x = _p.x, y = _p.y, zz = _p.z, yaw = _p.yaw + (dir > 0 ? 0 : Math.PI); R().at(e, s, o, _p); var x0 = _p.x, z0 = _p.z, L = R().near(x, zz, 14);
    for (i = 0; i < L.length; i++) { var q = L[i].e; if (q === e || !q.ok) continue; for (var k = 0; k < 2; k++) { var m = k ? q.r : q.f; for (var j = 0; j < m.length; j++) { R().at(q, L[i].s, m[j], _p); if (Math.cos(_p.yaw + (k ? Math.PI : 0) - yaw) > -0.7 || Math.abs(_p.y - y) > 3) continue; var d = Math.hypot(_p.x - x, _p.z - zz); if (d < 2.6 && d < Math.hypot(_p.x - x0, _p.z - z0)) return true; } } }
    return false;
  }
  X.lane = lane; X.shift = shift;   // (for tests; and js/stops.js, which brings a bus back to the kerb)
  function lane(e, dir, n) {
    var k = e.i * 16 + (dir > 0 ? 0 : 8) + n, o = pieces.get(k); if (o) return o;
    var l = dir > 0 ? e.f : e.r, off = l[n], tr = ends(e), ta = tr[0], tb = tr[1];
    var t0 = dir > 0 ? ta : tb, t1 = dir > 0 ? tb : ta, L = e.L - ta - tb, m = Math.max(2, Math.ceil(L / 3) + 1), P = [], Y = [], i, j, sh = shifts(e), j0 = joint(e, dir, n, false), j1 = joint(e, dir, n, true), l0 = Math.min(L / 2, Math.max(18, 7 * Math.abs(j0))), l1 = l.length > 1 && j1 ? Math.min(L / 2, funnel(e, dir).len) : Math.min(L / 2, Math.max(18, 7 * Math.abs(j1)));
    for (i = 0; i < m; i++) { var s = t0 + L * i / (m - 1), to = L * i / (m - 1), bend = (j0 ? j0 * M.smooth(1 - to / l0) : 0) + (j1 ? j1 * M.smooth(1 - (L - to) / l1) : 0); if (dir < 0) s = e.L - s; R().at(e, s, off + bend * dir + aside(sh, e, s), _p); P.push(_p.x, _p.z); Y.push(_p.y); }
    if (e.S.length > 2) for (j = 0; j < 4; j++) { var x = P[0], z = P[1]; for (i = 1; i < m - 1; i++) { var nx = (x + P[i * 2] * 2 + P[i * 2 + 2]) / 4, nz = (z + P[i * 2 + 1] * 2 + P[i * 2 + 3]) / 4; x = P[i * 2]; z = P[i * 2 + 1]; P[i * 2] = nx; P[i * 2 + 1] = nz; } }
    o = make(P, 0, 0, e.Y ? function (t) { t *= m - 1; var a = Math.min(m - 2, Math.floor(t)); return Y[a] + (Y[a + 1] - Y[a]) * (t - a); } : null); speeds(o, e.v);
    o.kind = 0; o.e = e; o.dir = dir; o.n = n; o.off = off * dir; o.rank = order(l, dir).indexOf(n); o.of = l.length; o.node = R().N[dir > 0 ? e.b : e.a]; o.ctl = R().ends(e, dir); o.go = null; o.circ = !!(R().N[e.a].circ || R().N[e.b].circ);
    o.plain = o.node.e.filter(function (i) { return R().E[i].ok; }).length < 3 && o.ctl !== 'lights' && o.ctl !== 'stop';
    if (o.plain && o.of > 1) { var on = R().next(e, dir).filter(function (q) { return q.e.ok && !q.back; }); if (on.length === 1 && (on[0].dir > 0 ? on[0].e.f : on[0].e.r).length < o.of) { o.plain = false; o.merge = true; } }      // (fewer lanes go on: they take turns)
    var cross = dir > 0 ? e.sb : e.sa, d1 = dir > 0 ? e.db : e.da;
    o.stop = o.plain ? o.L : Math.max(0, o.L - Math.max(0, Math.max(cross, d1 + 0.4) + 1.3 - t1)); if (!o.plain) o.stop = Math.min(o.stop, apart(o)); if (o.merge) o.stop = Math.min(o.stop, Math.max(o.L * 0.5, o.L - 8));
    if (l.length > 1 && !o.plain) { var fn = funnel(e, dir); if (fn.stop < 1e8) o.stop = Math.min(o.stop, Math.max(o.L - fn.stop, 0)); }
    o.open = open0(e, dir); o.tight = !o.plain && !o.open && o.stop < (o.ctl === 'lights' ? 11 : 6.5);     // (tight: no room to wait between two junctions that belong together)
    pieces.set(k, o); return o;
  }
  // does this piece only go on from the one before it, round a bend, say? Then who waits at its end may well stand on both
  function open0(e, dir) {
    var n = R().N[dir > 0 ? e.a : e.b], E = n.e.filter(function (i) { return R().E[i].ok; }); if (E.length !== 2) return false; var o = R().E[E[0] === e.i ? E[1] : E[0]]; if (o === e) return false;
    var d = o.b === n.i ? 1 : -1, c = R().ends(o, d); return c !== 'lights' && c !== 'stop' && (d > 0 ? o.f : o.r).length <= (dir > 0 ? e.f : e.r).length;
  }
  // where streets run together at a sharp angle (a slip road): one waits where there still is a car's width between them
  function apart(p) {
    var i, j, k, s = p.L, far = Math.min(30, p.L * 0.6), E = p.node.e; for (i = 0; i < E.length; i++) {
      var e = R().E[E[i]]; if (e === p.e || !e.ok) continue; for (k = 0; k < 2; k++) {
        var dir = k ? -1 : 1, l = k ? e.r : e.f; if ((k ? e.a : e.b) !== p.node.i) continue;                // (those that come in here)
        for (j = 0; j < l.length; j++) for (var d = 0; d < far; d += 1.5) { var m = p.L - d; at(p, m, _p); var x = _p.x, z = _p.z, b = 1e9; for (var t = Math.max(0, d - 8); t < d + 8; t += 1.5) { R().at(e, k ? t : e.L - t, l[j], _p); b = Math.min(b, Math.hypot(_p.x - x, _p.z - z)); } if (b > 2.9) break; s = Math.min(s, m - 1.5); }
      }
    } return Math.max(0, s);
  }
  // some streets of the map lie on top of one another where the real ones are at different heights: nobody goes there who can go elsewhere
  function clash(p) {
    if (p.bad != null) return p.bad; p.bad = false; if (p.e.kind === 'deck' || p.e.kind === 'highway') return false;
    for (var d = 0; d <= p.L && !p.bad; d += 6) {
      at(p, d, _p); var x = _p.x, z = _p.z, y = _p.y, L = R().near(x, z, 16); for (var i = 0; i < L.length && !p.bad; i++) { var o = L[i].e; if (o === p.e || !o.ok || o.a === p.e.a || o.b === p.e.a || o.a === p.e.b || o.b === p.e.b || o.L < p.e.L) continue; var A2 = o.f.concat(o.r); for (var j = 0; j < A2.length; j++) { R().at(o, L[i].s, A2[j], _p); if (Math.hypot(_p.x - x, _p.z - z) < 1.7 && Math.abs(_p.y - y) < 3 && L[i].s > o.da && L[i].s < o.L - o.db) { p.bad = true; break; } } }
    } return p.bad;
  }
  // a street that can only end in one short lane in front of a light: a car or two a round get out, so whoever can goes another way
  function thin(p) {
    if (p.thin != null) return p.thin; p.thin = false; var o = p, n = 0, wide = p.of; while (n++ < 5) { var L = R().next(o.e, o.dir).filter(function (q) { return q.e.ok && !q.back; }); if (L.length !== 1) break; o = lane(L[0].e, L[0].dir, 0); if (o.of === 1 && o.ctl === 'lights' && o.stop < 22 && wide > 1) { p.thin = true; break; } wide = Math.max(wide, o.of); }
    return p.thin;
  }
  // the way from the end of one lane to the beginning of another
  function link(a, b, turn) {
    var k = a.id * 65536 + b.id, o = links.get(k); if (o) return o;
    var x0 = a.X[a.m - 1], z0 = a.Z[a.m - 1], x1 = b.X[0], z1 = b.Z[0], h0 = a.H[a.m - 1], h1 = b.H[0], d = Math.hypot(x1 - x0, z1 - z0), P = [], c = d * (Math.cos(h1 - h0) < 0.3 ? 0.42 : 0.35);
    if (Math.cos(h1 - h0) < -0.7) c = Math.max(d * 0.7, 4);
    // straight on, but the next piece begins beside or even behind the end of this one: a short straight bit in front of it, and the car, which is
    // still where it was, comes over to it a little at a time (place)
    var sx = x1 - x0, sz = z1 - z0, f = sx * Math.sin(h0) + sz * Math.cos(h0), w = Math.abs(sz * Math.sin(h0) - sx * Math.cos(h0)), jump = null;
    if (Math.cos(h1 - h0) > 0.8 && w < 6 && f > -4 && (f < 0.3 || w > f * 0.6)) { var b0 = Math.max(0.3, Math.min(f, 4)); x0 = x1 - Math.sin(h1) * b0; z0 = z1 - Math.cos(h1) * b0; h0 = h1; d = b0; c = d * 0.35; jump = { x: a.X[a.m - 1] - x0, z: a.Z[a.m - 1] - z0 }; }
    var ax = x0 + Math.sin(h0) * c, az = z0 + Math.cos(h0) * c, bx = x1 - Math.sin(h1) * c, bz = z1 - Math.cos(h1) * c, m = Math.max(3, Math.ceil(d) + 2);
    for (var i = 0; i < m; i++) { var t = i / (m - 1), u = 1 - t; P.push(u * u * u * x0 + 3 * u * u * t * ax + 3 * u * t * t * bx + t * t * t * x1, u * u * u * z0 + 3 * u * u * t * az + 3 * u * t * t * bz + t * t * t * z1); }
    o = make(P, a.Y ? a.Y[a.m - 1] : 0, b.Y ? b.Y[0] : 0); speeds(o, Math.max(a.e.v, b.e.v)); o.kind = 1; o.from = a; o.to = b; o.turn = turn; o.node = a.node; o.jump = jump; o.hits = new Map(); links.set(k, o); return o;
  }
  // where one can go from a lane: the left lane turns left, the right one right, every one straight on
  function ways(p) {
    if (p.go) return p.go; var L = R().next(p.e, p.dir), out = [], any = L.filter(function (q) { return q.e.ok && !q.back; }); if (!any.length) any = L.filter(function (q) { return q.e.ok; }); if (!any.length) any = L;
    var away = leaves(p.e, p.dir, p.n);
    for (var pass = 0; pass < 2 && !out.length; pass++) any.forEach(function (q) {
      var l = q.dir > 0 ? q.e.f : q.e.r, side = q.turn > 0.45 ? 1 : q.turn < -0.45 ? -1 : 0, ord = order(l, q.dir), n, only, main = !side && ahead(p.e, p.dir);
      only = p.node.by && any.length === 1 && !q.back; if (!only && (!pass && side > 0 && p.rank !== p.of - 1 || !pass && side < 0 && p.rank !== 0)) return;
      if (side) n = ord[side > 0 ? Math.max(0, ord.length - 1 - (only ? p.of - 1 - p.rank : 0)) : only ? Math.min(p.rank, ord.length - 1) : 0];   /* (nowhere else to go: all its lanes turn, side by side) */ else if (main && main.e === q.e && main.dir === q.dir) { if (away) return; n = onto(p.e, p.dir, p.n, q.e, q.dir); } else {
        // straight on: the lane that lies ahead
        var h = p.H[p.m - 1], x = p.X[p.m - 1], z = p.Z[p.m - 1], b = 1e9, off = slip(q.e) && !slip(p.e) || small(q.e) && big(p.e) && any.length > 1; n = ord[0];
        if (!off && l.length === p.of || !off && any.length === 1 && l.length > p.of) { n = ord[p.rank + (l.length > p.of && p.rank * 2 >= p.of ? l.length - p.of : 0)]; } else l.forEach(function (o, i) { var t = lane(q.e, q.dir, i), s = Math.abs((t.X[0] - x) * Math.cos(h) - (t.Z[0] - z) * Math.sin(h)); if (s < b) { b = s; n = i; } }); if (off && b > (slip(q.e) ? 2.2 : least(p, q) + 0.5)) return;   // (up a ramp only from the lane it goes on from)
      }
      var to = lane(q.e, q.dir, n); if (to === p) return; out.push({ k: link(p, to, q.turn), side: side, w: q.back ? 0.02 : (side ? 0.22 : 1) * ((q.e.kind === 'ramp' || slip(q.e)) && p.e.kind !== 'ramp' && !slip(p.e) ? 0.3 : 1) * (0.5 + 0.25 * l.length) });
      if (slip(p.e) && slip(q.e) && p.of === 1 && l.length === 2) out.push({ k: link(p, lane(q.e, q.dir, 1 - n), q.turn), side: side, w: 1 });   // (one lane of a ramp becomes two)
    });
    return (p.go = out);
  }
  // how close the closest lane of this piece comes to a ramp that leaves at its end, metres sideways
  function least(p, q) {
    var b = 1e9; offs(p.e, p.dir).forEach(function (x, n) { var a = lane(p.e, p.dir, n), h = a.H[a.m - 1]; offs(q.e, q.dir).forEach(function (y, i) { var t = lane(q.e, q.dir, i); b = Math.min(b, Math.abs((t.X[0] - a.X[a.m - 1]) * Math.cos(h) - (t.Z[0] - a.Z[a.m - 1]) * Math.sin(h))); }); }); return b;
  }
  function at(p, s, out) {
    var f = M.clamp(s / p.h, 0, p.m - 1.0001), i = f | 0, t = f - i; out.x = p.X[i] + (p.X[i + 1] - p.X[i]) * t; out.z = p.Z[i] + (p.Z[i + 1] - p.Z[i]) * t; out.yaw = p.H[i] + (p.H[i + 1] - p.H[i]) * t; out.y = p.Y ? p.Y[i] + (p.Y[i + 1] - p.Y[i]) * t : 0; out.slope = p.Y ? (p.Y[i + 1] - p.Y[i]) / p.h : 0; return out;
  }
  // do two ways through a junction meet? the last metre of b that is in a's way, or -1
  // (long: one of the two is a bus or a truck in a bend, whose tail cuts the corner: they need more room side by side)
  function meet(a, b, long) {
    if (a.from === b.from) return -1; long = long && Math.abs(a.turn) + Math.abs(b.turn) > 0.3 ? 1 : 0; var id = b.id * 2 + long, near = long ? 11 : 5.8, r = a.hits.get(id); if (r !== undefined) return r; r = a.to === b.to ? b.L + 6 : -1;
    if (r < 0) for (var j = b.m - 1; j >= 0 && r < 0; j--) for (var i = 0; i < a.m; i++) { var dx = a.X[i] - b.X[j], dz = a.Z[i] - b.Z[j]; if (dx * dx + dz * dz < near) { r = (j + 1) * b.h; break; } }
    a.hits.set(id, r); return r;
  }

  // ------------------------------------------------------------------ things to stop for: every vehicle, the player on foot, people
  var OB = []; for (var _i = 0; _i < 260; _i++) OB.push({ x: 0, z: 0, y: 0, s: 0, c: 1, vx: 0, vz: 0, hl: 1, hw: 1, ref: null, car: null, man: false, free: false });
  var obN = 0, sirens = [];
  function gather() {
    var L = RP.Vehicles.list, i, o, v, p = G.player; obN = 0; sirens.length = 0;
    for (i = 0; i < L.length && obN < 150; i++) {
      v = L[i]; if (v.ty.water || v.ty.air) continue; o = OB[obN++]; o.x = v.pos.x; o.z = v.pos.z; o.y = v.pos.y; o.s = Math.sin(v.yaw); o.c = Math.cos(v.yaw); var sp = v.traffic && v.traffic.v === v ? v.traffic.sp : v.v || 0; o.vx = v.vel && !v.traffic ? v.vel.x : o.s * sp; o.vz = v.vel && !v.traffic ? v.vel.z : o.c * sp;
      o.hl = v.ty.len / 2; o.hw = v.ty.wid / 2; o.ref = v; o.car = v.traffic || null; o.man = false; o.free = !v.traffic || v.traffic.st === 1; if (v.siren && (Math.abs(sp) > 3 || v.hurry)) sirens.push(o);
    }
    var E = G.ents; for (i = 0; i < E.length && obN < 250; i++) { v = E[i]; if (!v.pos || v.vehicle || v.inCar || v.alive === false && !v.down) continue; man(v, v.pos, v.yaw, v.speed || 0); }
    if (p && E.indexOf(p) < 0 && !p.vehicle) man(p, p.pos, p.yaw, p.speed || 0);
    // a parcel trailer knocked off its bike: something to stop for and drive round
    var P = RP.Parcels && RP.Parcels.list; if (P) for (i = 0; i < P.length && obN < 256; i++) if (!P[i].v) RP.Parcels.spot(P[i], o = OB[obN++]), o.ref = P[i], o.car = null, o.man = false, o.free = true;
    var C = RP.Peds && RP.Peds.road; if (C) for (i = 0; i < C.length && obN < 258; i++) man(C[i], C[i].pos, C[i].yaw, C[i].speed || 0);
  }
  function man(e, q, yaw, sp) { var o = OB[obN++]; o.x = q.x; o.z = q.z; o.y = q.y; o.s = Math.sin(yaw || 0); o.c = Math.cos(yaw || 0); o.vx = o.s * sp; o.vz = o.c * sp; o.hl = o.hw = 0.35; o.ref = e; o.car = null; o.man = true; o.free = true; }

  // What is first in the way of c, going on along its pieces with a sideways offset that goes from c.lat to `to`: free metres in front of the bumper
  var hit = { g: 0, v: 0, o: null }, near = [];
  function scan(c, to, range, only) {
    var i, o, x = c.x, z = c.z, r = range + c.hl + 9, q = c.q, k = 0, p = c.p, s = c.s + c.hl, d = 0, lat = c.lat, step = 1.6, slope = (c.lock || 0.3) * step, n = 0, px = 0, pz = 0; hit.g = range; hit.v = 0; hit.o = null;
    for (i = 0; i < obN; i++) { o = OB[i]; if (o.car === c || o.ref === c.v || only && !only(o) || c.go > 0 && o.car && c.knots.indexOf(o.car) >= 0) continue; var dx = o.x - x, dz = o.z - z; if (dx * dx + dz * dz > r * r || Math.abs(o.y - c.y) > 3.2 || dx * c.fx + dz * c.fz < -c.hl) continue; near[n++] = o; } if (!n) return range;
    for (; d <= range; d += step) {
      while (s > p.L && k < q.length - 1) { s -= p.L; p = q[++k]; } if (s > p.L + 0.5) break; var f = Math.min(s / p.h, p.m - 1.0001), j = f | 0, t = f - j, h = p.H[j]; lat += M.clamp(to - lat, -slope, slope);
      var X0 = p.X[j] + (p.X[j + 1] - p.X[j]) * t, Z0 = p.Z[j] + (p.Z[j + 1] - p.Z[j]) * t, sn = Math.sin(h), cs = Math.cos(h), ox = c.ox * Math.max(0, 1 - d / 12), oz = c.oz * Math.max(0, 1 - d / 12); px = X0 - cs * lat + ox; pz = Z0 + sn * lat + oz;
      for (i = 0; i < n; i++) {
        o = near[i]; var al = Math.abs(o.s * sn + o.c * cs), ac = Math.sqrt(Math.max(0, 1 - al * al)), ex = o.x, ez = o.z, tm = 0, w = c.hw + (o.man ? 0.35 : 0.16);
        for (;;) {
          var ux = px - ex, uz = pz - ez, lx = Math.abs(ux * o.c - uz * o.s), lz = ux * o.s + uz * o.c;
          if (lx < o.hw + w * al + 0.2 * ac && Math.abs(lz) < o.hl + w * ac + 0.1 * al) { var back = Math.max(0, al * (o.hl) + ac * o.hw - Math.abs((ex - px) * sn + (ez - pz) * cs)); hit.g = Math.max(0, d - Math.min(step, back)); hit.v = Math.max(0, o.vx * sn + o.vz * cs); hit.o = o; return hit.g; }
          if (!o.free || tm || d < 0.1) break; tm = Math.min(1.4, d / Math.max(c.sp, 3)); ex += o.vx * tm; ez += o.vz * tm;             // (somebody not on rails: also where they will be when I get there)
        }
      }
      s += step;
    }
    return range;
  }

  // ------------------------------------------------------------------ the way ahead: c.q = [lane, link, lane, link, lane ...]
  function plan(c) {
    var q = c.q, l = -c.s, i; for (i = 0; i < q.length; i++) l += q[i].L;
    while (q.length < 9 && (l < 70 || q.length < 3)) { var p = q[q.length - 1], k = pick(c, p, null); if (!k) return; q.push(k, k.to); l += k.L + k.to.L; }
  }
  // (bent: how far it has turned on pieces that belong together, in quarter turns: nobody goes round in a circle there)
  function pick(c, p, not) {
    var W = ways(p), t = 0, i, w = [], bent = 0; for (i = c.q.indexOf(p); i > 1 && c.q[i].tight; i -= 2) bent += c.q[i - 1].turn; for (i = 0; i < W.length; i++) { var o = W[i], a = W.length > 1 && o.k === not ? 0 : o.w * (c.line && !o.side ? 12 : 1); if (calmed(o.k.to) || clash(o.k.to)) a *= 0.01; else if (thin(o.k.to)) a *= 0.06; if (Math.abs(bent + o.k.turn) > 2.6) a *= 0.01; var n = o.k.to.cars; if (n.length * 8 > o.k.to.L) a *= 0.15; t += a; w.push(a); }
    t *= Math.random(); for (i = 0; i < W.length; i++) if ((t -= w[i]) <= 0) return W[i].k; return W.length ? W[0].k : null;
  }
  function replan(c, i, not) { c.q.length = i + 1; var k = pick(c, c.q[i], not); if (k) c.q.push(k, k.to); plan(c); }

  // ------------------------------------------------------------------ junctions: who may go in
  var inside = new Map();                                       // junction → [{ c, k: the way they take through it }]
  function holds(c, k) { for (var i = 0; i < c.holds.length; i++) if (c.holds[i] === k) return true; return false; }
  function enter(c, k) { if (holds(c, k)) return; c.holds.push(k); var l = inside.get(k.node.i); if (!l) inside.set(k.node.i, l = []); l.push({ c: c, k: k }); }
  function free(c, k) { var i = c.holds.indexOf(k); if (i >= 0) c.holds.splice(i, 1); var l = inside.get(k.node.i); if (l) for (i = l.length - 1; i >= 0; i--) if (l[i].c === c && l[i].k === k) l.splice(i, 1); }
  function freeAll(c) { while (c.holds.length) free(c, c.holds[0]); }
  // (who already stands between two corners that belong together goes before anybody outside, or they wait for each other for good)
  function rank(c, p, k) { if (p.tight && (c.p === p || c.p.kind === 1 && c.p.to === p)) return 1e6; var w = c.wait + (c.owed || 0); return w > 10 ? 4 + w : (p.ctl === 'stop' ? 0 : k.turn < -0.45 ? 1 : k.turn > 0.45 ? 2 : 3); }
  // is somebody in there across our way, or coming who goes first?
  function clear(c, p, k, dist) {
    var l = inside.get(k.node.i), i, r, o, d; if (l) for (i = 0; i < l.length; i++) { o = l[i]; if (o.c === c || o.c.before && o.c.before.car === c && o.c.sp < 0.5) continue; r = meet(k, o.k, c.hl > 3.5 || o.c.hl > 3.5); if (r < 0) { if (o.k.from !== k.from || !(Math.abs(o.c.lat - c.lat) > 0.8) || c.p.kind === 1) continue; r = o.k.L; }   /* (side by side in one lane, a bus coming out of its stop, say: one after the other) */ if (o.c.p === o.k && o.c.s - o.c.hl > r + 0.5) continue; if (o.k.to === k.to && o.c.p === o.k.to && o.c.s > o.c.hl + 3) continue; c.vs = o.c; return false; }
    var mine = rank(c, p, k), need = 2.2 + (dist + k.L * 0.75) / Math.max(5, c.sp);
    for (i = 0; i < cars.length; i++) {
      o = cars[i]; if (o === c || o.st) continue; var op = o.p, ow = o.q[1], od = -o.s; if (op.kind === 1) { if (!op.to.tight) continue; od += op.L; op = op.to; ow = o.q[2]; } if (!ow || op.node !== k.node || op === p || holds(o, ow)) continue; if (meet(k, ow, c.hl > 3.5 || o.hl > 3.5) < 0) continue; r = rank(o, op, ow); if (r < mine || r === mine && (o.lineT < c.lineT || o.lineT === c.lineT && o.id < c.id)) continue;
      d = op.stop + od - o.hl; if (op.ctl === 'lights' && r < 1e6 && R().signal(k.node, op.e, G.time) === 'stop') continue; if (o.sp < 0.4 && (o.why === 'exit' || o.why === 'block' || o.wait > 6 && r < 4) || d / Math.max(o.sp, 1.5) > Math.max(1.2, need - c.wait * 0.12)) continue; c.vs = o; return false;
    }
    return true;
  }
  // no room for this one to wait between two junctions: a bus on a short piece would stand with its tail in the first
  function snug(c, p) { return p.tight || p.kind === 0 && !p.plain && !p.open && p.stop < c.hl * 2 + 2; }
  // is there room behind the junction, beyond everybody who is already on the way there?
  function room(c, k) {
    var t = k.to, want = c.hl * 2 + 2.5, l = inside.get(k.node.i), i, tail = 1e9, slow = true, o, who = null; for (i = 0; i < t.cars.length; i++) { o = t.cars[i]; if (o === c) continue; var e = o.s - o.hl; if (e < tail) { tail = e; slow = o.sp < 3.5; who = o; } } if (l) for (i = 0; i < l.length; i++) if (l[i].c !== c && l[i].k.to === t && l[i].c.p !== t) { want += l[i].c.hl * 2 + 2; slow = true; who = who || l[i].c; }
    // (at Columbus Circle, a short street that ends at a light: only with a place for certain, however the queue in it moves just now, or a tail is left standing across the other street)
    if (t.circ && t.ctl === 'lights' && t.stop > 9 && t.stop < 75) { var need = c.hl * 2 + 1; for (i = 0; i < t.cars.length; i++) if (t.cars[i] !== c) need += t.cars[i].hl * 2 + 2.2; if (l) for (i = 0; i < l.length; i++) if (l[i].c !== c && l[i].k.to === t && l[i].c.p !== t) need += l[i].c.hl * 2 + 2.2; if (need > t.stop) { c.vs = who || t.cars[0]; return false; } }
    if (tail < want && slow) { c.vs = who; return false; }
    // (anything else that stands there: the player's car, a wreck)
    var x = t.X[Math.min(t.m - 1, 3)], z = t.Z[Math.min(t.m - 1, 3)]; for (i = 0; i < obN; i++) { o = OB[i]; if (o.car || o.man || Math.abs(o.vx) + Math.abs(o.vz) > 2) continue; if (Math.hypot(o.x - x, o.z - z) < 5 && Math.abs(o.y - (t.Y ? t.Y[0] : 0)) < 3) return false; } return true;
  }
  // may c go in at the end of lane c.q[i]? dist: metres from the bumper to the stop line
  function ask(c, i, dist) {
    var p = c.q[i], k = c.q[i + 1], got = [], j = i, m; if (!k) return 'exit';
    for (m = 0; m < p.cars.length; m++) { var f = p.cars[m]; if (f !== c && (i || f.s > c.s) && !f.holds.length && !(Math.abs(f.lat - c.lat) > 2.3)) { c.vs = f; return 'queue'; } }      // (first those in front)
    if (p.ctl === 'lights' && !snug(c, p) && c.fear <= 0 && !c.v.siren && !(c.shoo > 0)) { var s = R().signal(p.node, p.e, G.time); if (s === 'stop') return 'light'; if (s === 'amber' && dist > c.sp * c.sp / (2 * 3.4)) return 'light'; }
    if (p.ctl === 'stop' && !p.tight && c.fear <= 0 && c.halted !== p) { if (dist < 1.6 && c.sp < 0.5) { c.halted = p; } return 'stop'; }
    // (a corner without a light, and the light a few metres behind it, where there is no room to wait: that one counts here)
    if (p.ctl !== 'lights' && !p.tight && k.to.tight && k.to.ctl === 'lights' && c.fear <= 0 && !c.v.siren && !(c.shoo > 0) && R().signal(k.to.node, k.to.e, G.time) !== 'go') return 'light';
    // junctions that belong together are taken in one go
    for (;;) { if (!clear(c, p, k, dist)) return 'yield'; got.push(k); var t = k.to; if (!snug(c, t) || !c.q[j + 3]) { if (!room(c, k)) return 'exit'; break; } j += 2; p = t; k = c.q[j + 1]; dist += 10; if (got.length > 5) break; }
    for (j = 0; j < got.length; j++) enter(c, got[j]); c.lineT = 1e9; c.wait = c.owed = 0; return '';
  }

  // ------------------------------------------------------------------ one car, some ten times a second
  function idm(c, g, lv, s0) { var v = c.sp, dv = v - lv, want = s0 + Math.max(0, v * A.headway + v * dv / (2 * Math.sqrt(A.acc * A.brake))); g = Math.max(0.05, g); return A.acc * (1 - Math.pow(v / Math.max(0.5, c.top), 4) - want * want / (g * g)); }
  function barrier(c, g) {                                      // a line to stop at: as late as is comfortable, and exactly there
    if (g <= 0.15) return -A.hard; var v = c.sp, need = v * v / (2 * g); return need < 1.3 ? Math.min(A.acc, (Math.sqrt(2 * 1.7 * g) - v) * 1.5) : -need * 1.12;
  }
  function mind(c, dt) {
    plan(c); var q = c.q, i, d, p = c.p, a = A.acc, why = '', v = c.sp; c.fear -= dt;
    var limit = 1.0 * c.pace; if (c.fear > 0) limit = 1.65;
    // (stuck behind something: at a crawl the wheel goes to its stop, or a car that stands three metres behind another never gets round it)
    c.lock = c.p.kind !== 1 && (c.block > 1.5 && v < 2 || c.lock > 0.3 && Math.abs(c.lt - c.lat) > 0.3) ? 0.75 : 0.3;
    // sirens: over to the right, and slower
    var give = 0; if (sirens.length && !c.v.siren) give = siren(c); else c.shoo = 0; if (give) { c.give = 2.4; } else c.give -= dt;
    // how fast here, and for the bends that come
    c.top = p.C[Math.min(p.m - 1, (c.s / p.h) | 0)] * limit; d = p.L - c.s; for (i = 1; i < q.length && d < 45; i++) { var w = Math.sqrt(Math.pow(q[i].C[0] * (c.fear > 0 ? 1.3 : c.pace), 2) + 2 * 1.9 * Math.max(0, d)); if (w < c.top) c.top = w; d += q[i].L; }
    if (c.give > 0 && c.fear <= 0 && !(c.shoo > 0)) c.top *= 0.35; if (c.haste > G.time) c.top *= 1.25; if (c.lock > 0.3) c.top = Math.min(c.top, 3); a = A.acc * (c.fear > 0 ? 1.8 : 1) * (1 - Math.pow(v / Math.max(0.5, c.top), 4));
    // the junctions ahead
    d = -c.s; for (i = 0; i < q.length && d < 55; i++) {
      var o = q[i]; if (o.kind === 1 || o.plain || !q[i + 1]) { d += o.L; continue; } var g = d + o.stop - c.hl; if (holds(c, q[i + 1])) {
        // the light changed and there is room to stop: not this time
        if (i === 0 && o.ctl === 'lights' && !snug(c, o) && c.fear <= 0 && !(c.shoo > 0) && g > 0.5) { var sg = R().signal(o.node, o.e, G.time); if (sg === 'stop' && g > v * v / 14 || sg === 'amber' && g > v * v / (2 * 3) + 1) { var kk = q[i + 1]; free(c, kk); for (var j = i + 3; j < q.length; j += 2) if (holds(c, q[j])) free(c, q[j]); } else { d += o.L; continue; } } else { d += o.L; continue; } }
      if (g < -2.5 && i === 0) { if (clear(c, o, q[1], 0) || c.wait > 3) { enter(c, q[1]); d += o.L; continue; } a = Math.min(a, -4); why = 'yield'; break; }
      var brake = v * v / (2 * A.brake) + 5; var red = o.ctl === 'lights' && !snug(c, o) && c.fear <= 0 && R().signal(o.node, o.e, G.time) !== 'go' || o.ctl === 'stop' && !o.tight && c.fear <= 0;
      if (g > brake && !red) { d += o.L; continue; } if (g < 14 && c.lineT > 1e8) c.lineT = G.time;
      why = g <= brake ? ask(c, i, g) : 'light'; if (!why) { d += o.L; continue; }
      a = Math.min(a, barrier(c, Math.max(0, g - 0.1))); if (why !== 'light') c.stopAt = o; break;
    }
    c.at = why; if (c.go > 0) { c.go -= dt; if (q[1] && c.p.kind !== 1 && !c.p.plain) { enter(c, q[1]); why = ''; a = Math.max(a, 1); } }
    // what is in the way
    var range = 9 + v * 2.6, to = c.lt; scan(c, to, range, null); var hg = hit.g, hv = hit.v, ho = hit.o; c.gap = hg; c.lead = hv; c.before = ho;
    // (from a wreck, or somebody who just stands in the road, far enough off to swing out round them)
    if (ho) { var b = idm(c, hg, hv, ho.man ? hv < 0.3 && c.p.of > 1 && c.p.kind !== 1 && c.p.stop - c.s > 14 ? 6.5 : 1.7 : hv < 0.3 && (ho.car ? ho.car.dead && c.p.of > 1 : ho.ref && !ho.ref.driver) && c.p.kind !== 1 && c.p.stop - c.s > 14 ? 6.5 : A.gap); if (b < a) { a = b; if (v < 2) why = ho.car && ho.car.st === 0 && !ho.car.task ? 'queue' : 'block'; } }
    // something that stands there and isn't waiting for anything: round it. (dead: how many cars back from it this one stands; the ones behind see that lane isn't moving and go round too, the nearest first)
    var dead = !ho || hv >= 0.6 || hg >= 22 ? 0 : !ho.car ? (ho.man ? 0 : 1) : ho.car.task || ho.car.st ? 1 : ho.car.dead ? ho.car.dead + 1 : 0; c.dead = dead > 7 ? 0 : dead;
    if (ho && hv < 0.6 && hg < 22 && (!ho.car || ho.car.task || ho.car.st || ho.car.why === 'block' || dead > 1 && c.wait > 2 + dead) && !(why === 'light')) {
      c.block += dt; if (c.block > A.honk && v < 1.5 && (c.honkT -= dt) <= 0 && ho.car !== c) { honk(c, ho.man ? 0.2 : 0.45); c.honkT = rnd(2.5, 7); }
      if (c.task && !c.task.on && c.block > 4) { c.task = null; c.lt = 0; }   // (its place is taken: never mind)
      if (!c.task && (!ho.man || c.block > A.dodge * 1.6) && !(c.p.kind === 1)) if (!shift(c, -1, true) && !shift(c, 1, true) && c.block > (ho.car && !ho.car.task ? 5 : 0.8)) { var l0 = c.lt; around(c, ho); if (c.lt === l0 && c.block > 4 && hg < 5 && v < 0.2 && !(c.back > 0) && roomBack(c) > 3.2) c.back = 1.8; }   // (no way past from so close: back a bit, if there is room)
    } else if (!ho || hv > 1) { c.block = Math.max(0, c.block - dt * 2); }
    var hm = home(c); if (c.lt !== hm && !c.task && (c.give <= 0 || hm)) { scan(c, hm, 9 + c.hl, null); if (!hit.o && c.p.kind !== 1) c.lt = hm; }
    if (c.give > 0 && !c.p.kind && !hm) { c.lt = Math.min(1.3, edge(c, 1)); } 
    // a slower car ahead, or a lane that suits them better: change
    if (c.kind === 'bus' && c.p.kind !== 1 && !c.task) { if (c.p.rank < c.p.of - 1 && Math.abs(c.lat) < 0.4 && (c.swapT -= dt) < 0) c.swapT = shift(c, 1) ? 4 : 1; }   // (a bus belongs by the kerb)
    else if (c.p.kind !== 1 && !c.task && c.p.of > 1 && Math.abs(c.lat) < 0.4 && (c.swapT -= dt) < 0) { c.swapT = rnd(2, 5); if (ho && hv < c.top * 0.7 && hg < 28 && why !== 'light' && c.p.stop - c.s > 30 || Math.random() < 0.05) if (!shift(c, Math.random() < 0.5 ? -1 : 1)) c.swapT = 1; }
    if (c.task) a = Math.min(a, chore(c, dt));
    c.held = Math.abs(c.lt - c.lat) > 0.05 && beside(c, c.lt > c.lat ? 1 : -1);
    // standing about: whose fault it is, and since when
    if (v < 0.3) { c.wait += dt; c.still += dt; c.jam += dt; } else { c.still = 0; if (v > 3) c.wait = c.jam = 0; } if (why === 'light') { c.still = Math.min(c.still, 1); c.owed = Math.min(90, (c.owed || 0) + c.wait); c.wait = 0; }   // (owed: what it waited in vain on earlier greens)
    if (c.wait > 1.5 && why === 'exit' && c.p.kind === 0 && !c.holds.length && q[2] && q[2].of > 1) beyond(c);
    if ((c.wait > 9 || c.jam > 60) && (why === 'yield' || why === 'exit') && c.p.kind !== 1 && !c.holds.length && ways(c.p).length > 1) { replan(c, 0, c.q[1]); c.wait = 4; c.jam = Math.min(c.jam, 45); }
    if (v < 0.4 && q[1] && c.p.kind !== 1 && holds(c, q[1]) && ho && ho.car && ho.car.p === c.p && !ho.car.holds.length && c.p.stop > c.s + c.hl) freeAll(c);      // let in too early: somebody in front hasn't been
    if (c.still > 9 && why !== 'light') { if (ring3(c, why, ho)) { if ((c.knot += dt) > 1.5) { c.go = 3.5; c.knot = 0; c.still = 0; X.knots++; } } else c.knot = 0; }
    c.why = v < 1 ? why : ''; c.a = M.clamp(a, -A.hard, A.acc * 1.8);
    var k = q[1] && c.p.kind !== 1 ? q[1] : c.p.kind === 1 ? c.p : null; c.v.blink = c.task ? (c.task.warn ? 2 : 1) : k && c.p.L - c.s < 45 ? (k.turn > 0.45 ? 1 : k.turn < -0.45 ? -1 : 0) : 0;
  }
  // no room in the lane it is meant to go to: into the one next to that, if there is room there and nobody from its own street beside it goes there
  function beyond(c) {
    var k = c.q[1], t = k.to, ord = order(t.dir > 0 ? t.e.f : t.e.r, t.dir); for (var d = -1; d < 2; d += 2) {
      var n = ord[t.rank + d]; if (n == null) continue; var u = lane(t.e, t.dir, n), l = link(c.p, u, k.turn); if (l.jump && Math.hypot(l.jump.x, l.jump.z) > 2 || u.tight) continue; if (!room(c, l) || !clear(c, c.p, l, 0)) continue;
      var own = false; for (var i = 0; i < cars.length && !own; i++) { var o = cars[i]; own = o !== c && o.p.kind === 0 && o.p.e === c.p.e && o.p.dir === c.p.dir && o.p !== c.p && (o.p.rank - c.p.rank) * d > 0 && o.p.stop - o.s < 14; } if (own) continue;
      c.q.length = 1; c.q.push(l, u); plan(c); return true;
    } return false;
  }
  // everybody waits for somebody else, round in a ring: the one with the lowest number just goes, and minds nobody in the ring
  function waits(c, why) { return why === 'yield' || why === 'exit' || why === 'queue' && !(c.before && c.before.car) ? c.vs : c.before && c.before.car; }
  function ring3(c, why) { var o = waits(c, why), n = 0; c.knots = []; while (o && o !== c && n++ < 9) { if (o.id < c.id || o.sp > 0.5 || o.st || o.why === 'light' || o.why === '') return false; c.knots.push(o); o = waits(o, o.why); } return o === c; }
  // how far a car may move over within the street: s 1 right, -1 left
  function edge(c, s) { var p = c.p, e = p.e; if (!e) return 0; var wr = p.dir > 0 ? e.wr : e.wl, wl = p.dir > 0 ? e.wl : e.wr, pr = p.dir > 0 ? e.park & 2 : e.park & 1, pl = p.dir > 0 ? e.park & 1 : e.park & 2; var kr = p.dir > 0 ? e.kr : e.kl, kl = p.dir > 0 ? e.kl : e.kr; return Math.max(0, s > 0 ? wr - (kr || (pr ? 2.35 : 0.3)) - p.off - c.hw : wl - (kl || (pl ? 2.35 : 0.3)) + p.off - c.hw); }
  // into the lane beside: side as the driver sees it. must: something stands in ours
  function shift(c, side, must) {
    var p = c.p, ord = order(p.dir > 0 ? p.e.f : p.e.r, p.dir), n = p.rank + side; if (n < 0 || n >= ord.length || p.stop - c.s < (must ? 7 : 22) || c.holds.length && holds(c, c.q[1])) return false;
    var t = lane(p.e, p.dir, ord[n]), s = Math.min(t.L, c.s * t.L / p.L), i; for (i = 0; i < t.cars.length; i++) { var o = t.cars[i], d = o.s - s; if (d >= 0 ? d < c.hl + o.hl + 2 + Math.max(0, c.sp - o.sp) * 2 + (o.sp < 1 ? 5 : 0) : o.holds.length && c.p.stop - c.s < 40 || -d < c.hl + o.hl + 1.5 + Math.max(0, o.sp - c.sp) * 2.2 + o.sp * 0.5) return false; if (Math.abs(d) < 26 && Math.abs(o.lat) > 0.8) return false; }
    for (i = 0; i < c.p.cars.length; i++) if (c.p.cars[i] !== c && Math.abs(c.p.cars[i].s - c.s) < 14 && Math.abs(c.p.cars[i].lat) > 0.8) return false;
    var lat = c.lat + p.off - t.off, old = { p: c.p, s: c.s, lat: c.lat, lt: c.lt, q: c.q }; c.p = t; c.s = s; c.lat = lat; c.lt = 0; c.q = [t]; plan(c); scan(c, 0, 14, null);
    if (hit.o && hit.g < (must ? 5.5 : 12) && hit.v < c.sp + 1) { c.p = old.p; c.s = old.s; c.lat = old.lat; c.lt = old.lt; c.q = old.q; return false; }
    gone(old.p, c); t.cars.push(c); c.block = 0; c.swapT = rnd(5, 12); c.blinkT = 2; return true;
  }
  // is there something right beside the car, on that side? (1 right, -1 left)
  function beside(c, s) {
    for (var i = 0; i < obN; i++) { var o = OB[i]; if (o.car === c || o.ref === c.v) continue; var dx = o.x - c.x, dz = o.z - c.z; if (dx * dx + dz * dz > 120 || Math.abs(o.y - c.y) > 3) continue; var f = dx * c.fx + dz * c.fz, l = (dz * c.fx - dx * c.fz) * s, al = Math.abs(o.s * c.fx + o.c * c.fz), ac = Math.sqrt(Math.max(0, 1 - al * al)); if (l > 0.3 && l < c.hw + o.hw * al + o.hl * ac + 0.45 && Math.abs(f) < c.hl + o.hl * al + o.hw * ac + 0.6) return true; } return false;
  }
  // past it inside the same street, or over the other side when nobody is coming
  var TRY = [-1, 1, -1.5, 1.5, -2, 2, -2.6, 2.6, -3.2, 3.2, -3.8];
  function around(c, ob) {
    if (c.p.kind === 1 || c.p.stop - c.s < 9 + (ob.hl + c.hl)) return; var el = edge(c, -1), er = edge(c, 1), want = c.gap + ob.hl * 2 + 5, i;
    for (i = 0; i < TRY.length; i++) { var t = TRY[i]; if (t > 0 && t > er + 0.1 || t < 0 && -t > el + 0.1 || Math.abs(t - c.lt) < 0.2) continue; scan(c, t, want + (over(c.p, t) ? 28 : 0), null); if (!hit.o) { c.lt = t; c.block = Math.min(c.block, 1); return; } }
  }
  function over(p, t) { var l = p.dir > 0 ? p.e.r : p.e.f; return t < 0 && l.length && p.off + t < 0.9; }
  function siren(c) {
    if (c.shoo > 0) c.shoo -= 0.1;
    for (var i = 0; i < sirens.length; i++) { var o = sirens[i], dx = c.x - o.x, dz = c.z - o.z, f = dx * o.s + dz * o.c, l = Math.abs(dx * o.c - dz * o.s); if (f > -3 && f < 70 && l < 15) { if (f > 3 && f < 30 && l < 3.2 && c.fx * o.s + c.fz * o.c > 0.6) c.shoo = 2.5; return 1; } } return 0;   // (shoo: right behind you: out of its way, through a red light too, once the corner is clear)
  }
  function honk(c, len) { c.v.honk = G.time; if (RP.Audio && RP.Audio.horn && c.near < 90) RP.Audio.horn(c.v.pos, len, Math.random() < 0.3); }

  // ------------------------------------------------------------------ cabs that pull over, vans that stop to unload
  // where a car keeps within its lane when nothing is in the way, metres to the right: 0, but a bus takes the bus lane beside the lane by the kerb
  function red(p) {
    if (p.red != null) return p.red; p.red = 0; var o = p.kind === 0 && p.rank === p.of - 1 && RP.Paint && RP.Paint.of(p.e); if (o) o.B.forEach(function (b) { if ((b[0] === 20 || b[0] === 25) && b[3] === p.dir) { var d = b[1] * p.dir - p.off; if (d > 1.5 && d < 5.5) p.red = d; } }); return p.red;
  }
  function home(c) { if (c.kind !== 'bus') return 0; var p = c.p, k = c.q[1]; if (p.kind === 1) return p.turn > -0.45 && p.turn < 0.45 ? red(p.to) : 0; return k && Math.abs(k.turn) > 0.45 && p.stop - c.s < 45 ? 0 : red(p); }
  function chore(c, dt) {
    var t = c.task, g = t.s - c.s; if (c.p !== t.p) { c.task = null; c.lt = 0; return A.acc; } if (g < 26) c.lt = t.lat; if (g > 0.4 && !t.on) return barrier(c, g);
    if (c.sp < 0.3) { t.on = true; t.t -= dt; if (t.then) { t.then(c); t.then = null; } if (t.t <= 0) { c.task = null; c.lt = 0; c.swapT = 1; } } return -3;
  }
  function pullover(c, s, secs, then, warn) { var r = edge(c, 1); c.task = { p: c.p, s: s, lat: Math.min(1.7, r), t: secs, then: then, warn: warn }; }
  function idle(c) {   // now and then a driver has something to do here
    if (c.task || c.p.kind === 1 || c.p.rank !== c.p.of - 1 || c.p.e.kind !== 'street' || c.fear > 0 || c.holds.length || c.give > 0) return; var s = c.s + 25 + c.sp * 3; if (s > c.p.stop - 16) return; var wide = c.p.of > 1 || edge(c, 1) + edge(c, -1) > 2.2; if (!wide) return;
    for (var i = 0; i < cars.length; i++) if (cars[i].task && Math.hypot(cars[i].x - c.x, cars[i].z - c.z) < 60) return;
    if (c.cab && Math.random() < 0.05) pullover(c, s, rnd(6, 13), null, false); else if (c.van && Math.random() < (c.p.of > 1 ? 0.35 : 0.06)) pullover(c, s, c.p.of > 1 ? rnd(35, 80) : rnd(15, 35), null, true);   // (double-parked, hazards on; not for long where nobody gets past)
  }

  // ------------------------------------------------------------------ moving, 60 times a second
  function gone(p, c) { var i = p.cars.indexOf(c); if (i >= 0) { p.cars[i] = p.cars[p.cars.length - 1]; p.cars.pop(); } }
  // free metres behind the back bumper, up to 9
  function roomBack(c) { var g = 9; for (var i = 0; i < obN; i++) { var o = OB[i]; if (o.car === c || o.ref === c.v) continue; var dx = o.x - c.x, dz = o.z - c.z, f = -(dx * c.fx + dz * c.fz), l = Math.abs(dx * c.fz - dz * c.fx); if (f > 0 && f < 9 + c.hl + o.hl && l < c.hw + o.hw + 0.4 && Math.abs(o.y - c.y) < 3) g = Math.min(g, f - c.hl - o.hl); } return g; }
  function move(c, dt) {
    if (c.back > 0) { c.back -= dt; c.sp = 0; if (c.s > c.hl + 1 && roomBack(c) > 1) { c.s -= 1.1 * dt; c.gap += 1.1 * dt; place(c, dt, 0, 0); } else c.back = 0; return; }
    c.sp = Math.max(0, c.sp + c.a * dt); var ds = c.sp * dt; c.gap += (c.lead - c.sp) * dt; if (c.before && c.gap < 0.6 && ds > 0) { ds = Math.min(ds, Math.max(0, c.gap - 0.25)); if (c.gap < 0.35) c.sp = Math.min(c.sp, c.lead); }
    c.s += ds; c.went += ds;
    while (c.s > c.p.L && c.q.length > 1) { gone(c.p, c); c.s -= c.p.L; c.q.shift(); c.last = c.p; c.p = c.q[0]; c.p.cars.push(c); if (c.p.jump) { c.ox += c.p.jump.x; c.oz += c.p.jump.z; } if (c.p.kind !== 1) { c.halted = null; c.lineT = 1e9; } if (c.task && c.task.p !== c.p) { c.task = null; c.lt = 0; } }
    if (c.s > c.p.L - 0.5 && c.q.length < 2 && !ways(c.p).length) c.out = true;   // (the edge of the map: it drives off it)
    if (c.s > c.p.L) { c.s = c.p.L; c.sp = 0; }
    if (c.holds.length && c.s > c.hl + 0.3) { for (var i = c.holds.length - 1; i >= 0; i--) if (c.q.indexOf(c.holds[i]) < 0) free(c, c.holds[i]); }
    var r = (0.05 + (c.lock || 0.3) * ds / Math.max(dt, 1e-3)) * dt, l0 = c.lat; if (c.p.kind === 1) c.lt = home(c); if (c.sp > 0.15 && !c.held) c.lat += M.clamp(c.lt - c.lat, -Math.min(r, 1.9 * dt), Math.min(r, 1.9 * dt)); place(c, dt, ds, ds > 1e-4 ? (c.lat - l0) / ds : 0);
  }
  var _q = { x: 0, y: 0, z: 0, yaw: 0, slope: 0 };
  function NEW() { return !!RP.Vehicles.place; }                 // (the Cars part's vehicles: v.rail, v.owner, V.place)
  function place(c, dt, ds, side) {
    at(c.p, c.s, _q); var sn = Math.sin(_q.yaw), cs = Math.cos(_q.yaw), far = Math.hypot(c.ox, c.oz), rate = far > 0.02 ? Math.min(0.16, 0.26 / far) : 0.16, k = Math.exp(-rate * ds), to = far > 0.02 ? Math.atan(M.clamp(rate * (c.ox * cs - c.oz * sn), -0.5, 0.5)) : 0; c.ox *= k; c.oz *= k; var x = _q.x - cs * c.lat + c.ox, z = _q.z + sn * c.lat + c.oz, yaw = _q.yaw - Math.atan(M.clamp(side, -0.75, 0.75)) - to, v = c.v, was = v.yaw;
    var ny = ds > 0 ? M.dampAngle(v.yaw, yaw, 1.1 * c.sp + 1.5, dt) : v.yaw, most = 1.75 * dt; ny = v.yaw + M.clamp(M.wrap(ny - v.yaw), -most, most); if (NEW()) RP.Vehicles.place(v, x, _q.y, z, ny, c.sp); v.yaw = ny; c.x = x; c.z = z; c.y = _q.y; c.fx = Math.sin(v.yaw); c.fz = Math.cos(v.yaw);
    v.pos.x = x; v.pos.z = z; v.pos.y = _q.y; v.v = c.sp; if (v.vel) { v.vel.x = c.fx * c.sp; v.vel.z = c.fz * c.sp; }
    v.pitch = M.damp(v.pitch || 0, -Math.atan(_q.slope) - M.clamp(c.a, -6, 3) * 0.006, 5, dt); v.braking = c.a < -0.7 || c.sp < 0.1; if (c.sp > 0.3 && !NEW()) v.steer = M.damp(v.steer || 0, M.clamp(M.wrap(v.yaw - was) / dt / c.sp * (v.ty.wb || 2.6), -0.6, 0.6), 8, dt); v.roll = M.damp(v.roll || 0, -M.clamp(M.wrap(v.yaw - was) / dt * c.sp * 0.008, -0.05, 0.05), 5, dt); v.slip = 0; v.air = false;
  }

  // ------------------------------------------------------------------ knocks, theft and fright
  // st 0 on the rails, 1 thrown about by the knock, 2 the driver has stopped and got out
  X.step = function () {};
  // a knock has taken the car off its rails (vehicles.js sets v.rail false): how hard was it?
  function knocked(c) {
    var v = c.v, k = Math.hypot(v.vx - c.fx * c.sp, v.vz - c.fz * c.sp), p = G.player, b = null, bd = 9; for (var i = 0; i < obN; i++) { var o = OB[i]; if (o.car === c || o.man) continue; var d = Math.hypot(o.x - c.x, o.z - c.z); if (d < bd) { bd = d; b = o; } }
    v.hit = k; c.ox += v.pos.x - c.x; c.oz += v.pos.z - c.z; X.hit(v, p && !b ? p.pos : b ? { x: b.x, y: 0, z: b.z } : v.pos); if (c.st !== 1) v.rail = true;
  }
  X.hit = function (v, from) {
    var c = v.traffic; if (!c || c.v !== v) return; var k = Math.max(v.hit || 0, Math.abs((v.v || 0) - c.sp)); if (c.hurtT > G.time) return; c.hurtT = G.time + 0.4; c.from = from; v.hit = 0;
    if (k > 3.5 && c.near < 80) { c.st = 1; c.t = Math.min(2, 0.5 + k * 0.1); freeAll(c); c.spin = (Math.random() - 0.5) * Math.min(1, k / 12); if (NEW()) v.rail = false; else v.v = v.v || c.sp; }
    else { var on = v.rail === false && v.vx != null ? v.vx * c.fx + v.vz * c.fz : c.sp; c.sp = M.clamp(on, Math.max(0, c.sp - 1.5), c.sp + 1.5); if (c.sp < 0.8) c.a = -1; else c.a = -2.5; if (k > 0.6 && RP.Audio && RP.Audio.bark && c.near < 30 && Math.random() < 0.4) RP.Audio.bark(v.pos, true); }   // (a nudge: it keeps the speed it has. It used to stand still at once, and whoever had only touched it drove into a wall)
    c.upset = Math.max(c.upset, k); if (k > 9 || v.dead) c.fear = 14; else if (!c.angry) c.angry = Math.random(); honk(c, 0.6);
  };
  function thrown(c, dt) {
    var v = c.v; c.t -= dt; if (NEW()) { var q = v.ctl || (v.ctl = {}); q.throttle = 0; q.steer = c.spin; q.brake = c.t < 0.9 ? 0.9 : 0.15; q.hand = 0; } else RP.Vehicles.drive(v, dt, 0, c.spin, c.t < 0.7); c.x = v.pos.x; c.z = v.pos.z; c.y = v.pos.y; c.sp = v.v; c.fx = Math.sin(v.yaw); c.fz = Math.cos(v.yaw);
    if (c.t > 0 || Math.abs(v.v) > 2.5) return; if (v.dead) { walk(c, true); return; }
    if (c.fear <= 0 && c.angry < 0.45 && G.player && dist(c, G.player.pos) < 16 && !G.player.aiming) { c.st = 2; c.t = rnd(7, 11); v.ctl = null; shout(c); return; }
    if (!back(c)) walk(c, true);
  }
  // onto the rails again from wherever it stands
  function back(c) {
    var v = c.v, s = R().snap(v.pos.x, v.pos.z, v.yaw, 14); if (!s || !s.e.ok || Math.cos(s.yaw - v.yaw) < 0.2) return false; var p = lane(s.e, s.dir, s.n), b = 0, bd = 1e9; for (var i = 0; i < p.m; i++) { var d = Math.hypot(p.X[i] - v.pos.x, p.Z[i] - v.pos.z); if (d < bd) { bd = d; b = i; } } if (bd > 9) return false;
    gone(c.p, c); freeAll(c); c.p = p; c.s = Math.min(p.L - 0.1, b * p.h); p.cars.push(c); c.q = [p]; c.lat = c.lt = 0; at(p, c.s, _q); c.ox = v.pos.x - _q.x; c.oz = v.pos.z - _q.z; c.sp = Math.max(0, Math.min(3, v.v)); c.a = 0; c.st = 0; c.task = null; c.halted = null; c.lineT = 1e9; v.ctl = null; v.rail = true; plan(c); return true;
  }
  function dist(c, p) { return Math.hypot(c.x - p.x, c.z - p.z); }
  function door(v, m) { var c = Math.cos(v.yaw), s = Math.sin(v.yaw), w = v.ty.wid / 2 + (m || 0.65), l = v.ty.doorZ || 0; return { x: v.pos.x + w * c + l * s, z: v.pos.z - w * s + l * c, y: v.pos.y, yaw: v.yaw + Math.PI / 2 }; }
  function driver(c, o) { var d = door(c.v); return RP.Peds && RP.Peds.add ? RP.Peds.add(d, o) : RP.AI && RP.AI.spawnCiv ? RP.AI.spawnCiv(d, { wander: 20, talk: o.mood === 'angry' }) : null; }
  function shout(c) { c.man = driver(c, { mood: 'angry', at: c.from, car: c.v }); if (RP.Audio && RP.Audio.bark) RP.Audio.bark(c.v.pos, true); c.v.blink = 2; }
  // the driver leaves it standing and runs
  function walk(c, scared) { var v = c.v, m = c.man || driver(c, { mood: scared ? 'run' : 'walk', at: c.from }); if (m && m.scare && scared) m.scare(c.from || v.pos, 4); X.take(v); v.left = G.time; }
  X.eject = function (v, pos) {
    var c = v.traffic; if (!c) return; c.from = pos; var m = driver(c, { mood: 'run', at: pos, robbed: true }); if (m && m.scare) m.scare(pos, 4); X.take(v); v.stolen = true; RP.emit('crime', { kind: 'carjack', pos: v.pos, by: G.player, victim: m || null, loud: 25, vehicle: v });
  };
  X.reseat = function () {};
  X.take = function (v) { var c = v.traffic; if (!c) return v; drop(c); v.traffic = null; v.blink = v.ind = 0; v.v = c.sp; if (NEW()) { v.owner = null; v.ctl = null; if (v.rail) { v.rail = false; v.vx = c.fx * c.sp; v.vz = c.fz * c.sp; } v.asleep = false; v.still = 0; } return v; };
  function drop(c) { freeAll(c); gone(c.p, c); var i = cars.indexOf(c); if (i >= 0) cars.splice(i, 1); }
  X.give = function (v, o) {
    var c = record(v), s = R().snap(v.pos.x, v.pos.z, v.yaw, 20); if (!s || !s.e.ok) return false; c.p = lane(s.e, s.dir, s.n); if (!back(c)) return false; v.traffic = c; for (var k in o || {}) c[k] = o[k]; cars.push(c); return true;
  };
  X.fright = function (x, z, r) { for (var i = 0; i < cars.length; i++) { var c = cars[i], d = Math.hypot(c.x - x, c.z - z); if (d < r && !c.v.siren && c.fear <= 0) { c.fear = rnd(6, 14); if (c.task) { c.task = null; c.lt = 0; } c.from = { x: x, y: 0, z: z }; if (d < 14 && c.sp < 1 && Math.random() < 0.35) c.flee = rnd(0.3, 1.2); } } };
  X.hail = function (pos) {
    var b = null, bd = 70; cars.forEach(function (c) { if (!c.cab || c.task || c.p.kind === 1 || c.st) return; var dx = pos.x - c.x, dz = pos.z - c.z, f = dx * c.fx + dz * c.fz, d = Math.hypot(dx, dz); if (f < 14 || d > bd || Math.abs(dx * c.fz - dz * c.fx) > 16 || c.s + f > c.p.stop - 4) return; bd = d; b = c; b.hs = c.s + f - 3; });
    if (b) { if (b.p.rank !== b.p.of - 1) { shift(b, 1); } pullover(b, b.hs, 14, null, false); } return b && b.v;
  };
  var calms = {}; X.calm = function (id, x, z, r) { if (x == null) delete calms[id]; else calms[id] = { x: x, z: z, r: r }; };
  function calmed(p) { for (var k in calms) { var o = calms[k], i = p.m >> 1; if (Math.hypot(p.X[i] - o.x, p.Z[i] - o.z) < o.r) return true; } return false; }

  // ------------------------------------------------------------------ coming and going
  // which kinds there are: by names the Cars part may bring, with what stands in until then. A share for each kind of place
  var KIND = {
    patrol: ['patrol'], cab: ['cab', 'berlina'], cabSuv: ['cabsuv', 'cab', 'berlina'], sedan: ['saloon', 'berlina'], hatch: ['hatch', 'city'], suv: ['crossover'], big: ['suv'], black: ['blackcar', 'berlina'], old: ['duchess'],
    pickup: ['pickup'], minivan: ['minivan'], sport: ['sports'], muscle: ['muscle'], van: ['van'], truck: ['boxtruck'], bus: ['bus'], trash: ['garbage'], food: ['foodtruck'], moto: ['motorbike'],
    ice: ['icecream'], tagged: ['tagtruck', 'boxtruck'], school: ['schoolbus'], tour: ['topdeck'], scooter: ['scooter']
  };
  var PAINT = { cab: ['#f0b01e', '#eeb127', '#f2b522'], cabSuv: ['#f0b01e', '#eeb127'], black: ['#0d0e10', '#121315'], van: ['#e9e9e6', '#dcdcd8', '#c9ccce', '#3f5a78'], truck: ['#e9e9e6', '#d8d3c8'], any: ['#17181b', '#1b1c1f', '#e8e8e6', '#dfe0e0', '#8d9298', '#a4a8ac', '#5b6067', '#5b6067', '#2a3345', '#6d1f22', '#33413a', '#8c7f6a'] };
  var has = {}; function kind(k) { if (has[k] !== undefined) return has[k]; var V = RP.Vehicles, l = KIND[k]; for (var i = 0; i < l.length; i++) if (V.type ? V.type(l[i]) : V.TYPES[l[i]]) return (has[k] = l[i]); return (has[k] = null); }
  var N96 = -4120;   // 96th Street
  // (Midtown after some 70 vehicles counted in photographs of 2018 to 2024: a good fifth yellow cabs, a fifth SUVs, nearly a tenth buses; a few more cabs here, they are what people look for)
  X.MIX = {
    midtown: { patrol: 1.6, cab: 18, cabSuv: 10, sedan: 12, suv: 17, black: 16, big: 9, van: 9, truck: 6, hatch: 2, bus: 6, minivan: 3, pickup: 1, sport: 1, moto: 1, tour: 1.5, ice: 0.6, tagged: 1.5, school: 0.6, scooter: 1 },
    uptown: { patrol: 1.6, cab: 18, cabSuv: 8, sedan: 20, suv: 20, black: 18, big: 9, van: 4, truck: 3, hatch: 4, bus: 3, minivan: 4, sport: 2, school: 1.5, ice: 0.6 },
    village: { patrol: 1.6, cab: 9, cabSuv: 4, sedan: 24, suv: 18, black: 6, big: 5, van: 9, truck: 5, hatch: 12, minivan: 4, pickup: 3, sport: 2, moto: 4, tagged: 3, ice: 0.6, school: 0.6, scooter: 3 },
    finance: { patrol: 1.6, cab: 14, cabSuv: 7, sedan: 16, suv: 13, black: 24, big: 8, van: 9, truck: 7, hatch: 3, bus: 2, tour: 1.5, tagged: 1 },
    china: { patrol: 1.6, cab: 7, cabSuv: 3, sedan: 20, suv: 15, black: 4, big: 4, van: 20, truck: 10, hatch: 8, minivan: 7, pickup: 3, moto: 3, tagged: 6, scooter: 3 },
    brooklyn: { patrol: 1.6, cab: 3, cabSuv: 1, sedan: 26, suv: 22, black: 5, big: 6, van: 8, truck: 6, hatch: 13, bus: 2, minivan: 5, pickup: 5, muscle: 2, moto: 2, tagged: 3, school: 1.5, ice: 0.6, scooter: 2 },
    fast: { patrol: 1.6, cab: 7, cabSuv: 3, sedan: 30, suv: 26, black: 8, big: 10, van: 7, hatch: 6, minivan: 5, pickup: 4, sport: 3 }
  };
  X.district = function (x, z) { return x > 2300 && z > 3000 || x > 2400 ? 'brooklyn' : z > 5000 ? 'finance' : z > 4100 && x > 850 ? 'china' : z > 2250 ? 'village' : z < -1150 ? 'uptown' : 'midtown'; };
  // how full the streets are through the day: 3 in the morning a fifth
  var DAY = [0.42, 0.3, 0.22, 0.18, 0.22, 0.4, 0.66, 0.92, 1.12, 1.05, 0.95, 0.95, 1, 1, 1, 1.05, 1.12, 1.2, 1.2, 1.08, 0.95, 0.82, 0.7, 0.55], AREA = { midtown: 1.1, uptown: 0.85, village: 0.8, finance: 0.8, china: 0.9, brooklyn: 0.65, fast: 1 };
  function hour() { return RP.Clock && RP.Clock.h != null ? RP.Clock.h : 13; }
  // the day of the week: 0 a working day, 1 Saturday, 2 Sunday
  X.rest = function () { var d = RP.Clock ? RP.Clock.day % 7 : 1; return d === 6 ? 1 : d === 0 ? 2 : 0; };
  // what an hour does to one kind of vehicle in one district: the garbage trucks before the city is up, deliveries in the morning, black cars
  // waiting for the bankers, cabs when the theaters let out, food on motorbikes at dinner; on Sunday hardly a truck
  function moment(k, d, h, r) {
    if (k === 'cab' || k === 'cabSuv') return (h > 22 || h < 5 ? 1.7 : 1) * (d === 'midtown' && h > 21.5 && h < 24 ? 1.4 : 1);
    if (k === 'truck' || k === 'van' || k === 'tagged') return (h > 20 || h < 5 ? 0.4 : h > 5 && h < 11 ? 1.6 : 1) * (r === 2 ? 0.25 : r ? 0.6 : 1);
    if (k === 'black') return d === 'finance' ? (r ? 0.35 : h > 17 && h < 22 || h > 6.5 && h < 9 ? 1.8 : 1) : d === 'uptown' && h > 7 && h < 9.5 && !r ? 1.5 : 1;
    if (k === 'moto') return h > 17.5 && h < 22 && d !== 'finance' ? 3 : 1; if (k === 'sport' || k === 'muscle') return h > 20 || h < 3 ? 2.2 : 1; if (k === 'bus') return h < 5.5 ? 0.3 : r === 2 ? 0.6 : 1;
    if (k === 'tour') return h > 9 && h < 20.5 ? 1.2 : 0; if (k === 'ice') return h > 11 && h < 22 ? 1 : 0; if (k === 'school') return r || !(h > 7 && h < 9.3 || h > 14.3 && h < 17) ? 0 : 1; if (k === 'scooter') return h < 6 ? 0.3 : 1;   // (it's summer: school buses are day camp's)
    return 1;
  }
  X.want = function () { var f = G.focus, h = hour(), i = Math.floor(h) % 24, d = DAY[i] + (DAY[(i + 1) % 24] - DAY[i]) * (h - Math.floor(h)), n = A.many[RP.R && RP.R.qname || 'medium'] || 36; if (RP.touch) n = Math.min(n, 18); var a = X.district(f.x, f.z), r = X.rest(); if (r) d *= h > 5 && h < 10 ? 0.6 : r === 2 ? 0.85 : 0.95; if (r && a === 'finance') d *= 0.55; return Math.round(n * d * AREA[a] * X.density / 1.1); };
  function choose(p, cab) {
    var a = X.district(p.X[0], p.Z[0]), m = X.MIX[p.e.kind === 'highway' || p.e.kind === 'deck' ? 'fast' : a], t = 0, k, h = hour(), r = X.rest(); var w = {};
    for (k in m) if (kind(k) && !(RP.Cars && RP.Cars.has && !RP.Cars.has(kind(k)))) { w[k] = m[k]; if ((k === 'bus' || k === 'tour') && (p.of < 2 || p.e.kind !== 'street')) w[k] = 0; if (k === 'bus') w[k] *= p.rank === p.of - 1 ? p.of : 0; w[k] *= moment(k, a, h, r); if (k === 'cab' || k === 'cabSuv') w[k] *= p.of < 2 ? 0.6 : cab || (p.e.kind === 'street' && a === 'midtown' ? 0.8 : 1); t += w[k]; } if (r < 2 && p.e.kind === 'street' && (h > 4.5 && h < 9 || h > 22.5) && kind('trash')) t += w.trash = h < 9 ? 7 : 4; t *= Math.random(); for (k in w) if ((t -= w[k]) <= 0) return k; return 'sedan';
  }
  // is the spot on the screen? 0 not, 1 it is. Buildings hide what is behind them
  var cam = { x: 0, y: 1.7, z: 0, fx: 0, fz: -1, tan: 1.2, flat: false };
  function look() { var c = RP.R && RP.R.camera; if (!c) return; var e = c.matrixWorld.elements, fx = -e[8], fz = -e[10], l = Math.hypot(fx, fz); cam.x = e[12]; cam.y = e[13]; cam.z = e[14]; cam.flat = l < 0.3; cam.fx = fx / (l || 1); cam.fz = fz / (l || 1); cam.tan = Math.tan(c.fov * Math.PI / 360) * c.aspect * 1.12 + 0.05; }
  function open(x, y, z) { var C = RP.City; if (!C || !C.height) return true; var dx = x - cam.x, dy = y - cam.y, dz = z - cam.z, n = Math.ceil(Math.hypot(dx, dz) / 5); for (var i = 1; i < n; i++) { var t = i / n; if (C.height(cam.x + dx * t, cam.z + dz * t) > cam.y + dy * t) return false; } return true; }
  X.sees = function (x, y, z) { var dx = x - cam.x, dz = z - cam.z, f = dx * cam.fx + dz * cam.fz; if (!cam.flat && (f < -3 || Math.abs(dx * cam.fz - dz * cam.fx) > Math.max(4, f * cam.tan + 3))) return false; return open(x, y, z); };
  X.open = open; X.cam = cam;
  var UIDC = 0;
  var OWNER = { eject: function (v, p) { X.eject(v, p && p.pos || v.pos); } };
  function record(v) { v.owner = OWNER; v.rail = true; return { id: ++UIDC, v: v, p: null, s: 0, q: [], sp: 0, a: 0, lat: 0, lt: 0, ox: 0, oz: 0, x: 0, y: 0, z: 0, fx: 0, fz: 1, hl: v.ty.len / 2, hw: v.ty.wid / 2, holds: [], pace: rnd(0.86, 1.1), top: 8, gap: 99, lead: 0, before: null, st: 0, t: 0, fear: 0, flee: 0, give: 0, block: 0, honkT: 0, wait: 0, still: 0, lineT: 1e9, halted: null, why: '', at: '', task: null, swapT: rnd(2, 8), off: 0, near: 0, went: 0, upset: 0, angry: 0, hurtT: 0, spin: 0, man: null, from: null, cab: false, van: false, line: false, go: 0, knot: 0, jam: 0, knots: null, vs: null, held: false, last: null }; }
  var ringT = 0, ring = [], sum = 0, ringX = 1e9, ringZ = 1e9, todo = null, next = [], nsum = 0;
  // the lanes round here, longer ones and those you can see down first. Worked out a few streets at a time, then taken into use
  function lanes(cx, cz) { ringX = cx; ringZ = cz; todo = R().near(cx, cz, A.far - 10); next = []; nsum = 0; }
  function ringUp(n) {
    while (todo && n-- > 0) {
      var h = todo.pop(); if (!h) { ring = next; sum = nsum; todo = null; return; } var e = h.e; if (!e.ok || e.kind === 'park') continue;
      for (var dir = 1; dir > -2; dir -= 2) { var l = dir > 0 ? e.f : e.r; for (var q = 0; q < l.length; q++) { var p = lane(e, dir, q); if (p.tight || p.L < 16 || clash(p)) continue; var i = p.m >> 1, w = p.L * (h.d < 30 ? 4 : h.d < 90 ? 2 : 1) * (e.kind === 'street' ? 1 : 1.2) * (open(p.X[i], 1.2, p.Z[i]) ? 2.5 : 1) * (l.length > 2 ? 2.2 : l.length > 1 ? 1.4 : 0.7); nsum += w; next.push({ p: p, w: w }); } }
    }
  }
  // Cabs come in packs down Seventh, Eighth and Broadway in Midtown: the first brings two to four more, close behind, before it or in the next lane, at
  // its own pace. A pack is only as big as there is room for, and nothing in it comes where another car might not
  var CABS = /^(7|8|Seventh|Eighth) Av|^Broadway/, pack = null;
  function cabs(p) { return p.e.kind === 'street' && p.of > 1 && CABS.test(p.e.name || '') && X.district(p.X[0], p.Z[0]) === 'midtown'; }
  // how many cabs are on this avenue already, round here
  function crew(p, x, z) { var n = 0; for (var i = 0; i < cars.length; i++) { var c = cars[i]; if (c.cab && Math.abs(c.x - x) < 260 && Math.abs(c.z - z) < 260 && (c.p.e || c.p.from.e).name === p.e.name) n++; } return n; }
  function come(fill) {
    if (!ring.length) return false; var t = Math.random() * sum, i = 0, s = 0, p = null, k = pack;
    if (k) { if (--k.tries < 0 || k.n < 1) pack = k = null; else { t = k.c.p.kind === 0 && k.c.p.e === k.e ? k.c.s : k.s; s = t - rnd(-24, 24); var q = k.dir > 0 ? k.e.f : k.e.r; p = lane(k.e, k.dir, Math.floor(Math.random() * q.length)); if (p.tight || s < 4 || s > p.stop - 5 || clash(p)) return false; } }
    if (!p) { while (i < ring.length - 1 && (t -= ring[i].w) > 0) i++; p = ring[i].p; s = rnd(4, Math.max(5, p.stop - 5)); } if (calmed(p)) return false; at(p, s, _q); var f = G.focus, d = Math.hypot(_q.x - f.x, _q.z - f.z); if (d > A.far - 6) return false;
    if (d < 14) return false; if (!fill) { if (d < A.hidden) return false; var vis = X.sees(_q.x, _q.y + 1, _q.z); if (d < A.seen ? vis : !vis && d > A.unseen - 15) return false; } if (!RP.test0 && RP.City && RP.City.at && !RP.City.at(_q.x, _q.z)) return false;
    for (i = 0; i < obN; i++) { var o = OB[i]; if (!o.man && Math.abs(o.x - _q.x) < 16 && Math.abs(o.z - _q.z) < 16 && Math.hypot(o.x - _q.x, o.z - _q.z) < 11 + o.hl) return false; }
    for (i = 0; i < p.cars.length; i++) if (Math.abs(p.cars[i].s - s) < 13) return false;
    var av = !k && cabs(p), many = av ? crew(p, _q.x, _q.z) : 0; k = k ? 'cab' : choose(p, av ? many > 5 ? 0.12 : 2.2 : 0); var ty = kind(k); if (!ty) return false; var T = RP.Vehicles.TYPES[ty]; if (T.len > 7 && (s < T.len || p.stop - s < T.len)) return false; var P = PAINT[k] || PAINT.any, v = RP.Vehicles.spawn(ty, _q.x, _q.z, _q.yaw, NEW() ? null : P[Math.floor(Math.random() * P.length)], _q.y); if (!v) return false;
    var c = record(v); v.traffic = c; c.p = p; c.s = s; c.q = [p]; c.kind = k; c.cab = k === 'cab' || k === 'cabSuv'; c.van = k === 'van' || k === 'truck' || k === 'tagged'; if (c.cab && _q.z < N96 && RP.Vehicles.paint && Math.random() < 0.6) RP.Vehicles.paint(v, '#6a9f3a');   // the green cabs, which may only be hailed up there
    c.line = k === 'bus' || k === 'tour' || Math.random() < 0.25; if (k === 'bus' || k === 'tour' || k === 'school' || k === 'tagged' || k === 'ice' || k === 'truck' || k === 'trash') c.pace = rnd(0.7, 0.85); if (c.cab) c.pace = rnd(1, 1.2);
    if (pack) { pack.n--; c.pace = pack.c.pace * rnd(0.98, 1.02); } else if (c.cab && av && many < 5) pack = { c: c, e: p.e, dir: p.dir, s: s, n: 2 + Math.floor(Math.random() * 3), tries: 40 }; p.cars.push(c); cars.push(c); plan(c);
    c.sp = Math.min(p.C[(s / p.h) | 0] * 0.85, p.ctl === 'lights' && R().signal(p.node, p.e, G.time) !== 'go' ? Math.sqrt(2 * 1.6 * Math.max(0, p.stop - s - c.hl)) : 99); for (i = 0; i < p.cars.length; i++) { o = p.cars[i]; if (o !== c && o.s > s) c.sp = Math.min(c.sp, Math.sqrt(o.sp * o.sp + 3 * Math.max(0, o.s - s - 9))); }
    place(c, 1 / 60, 0.01, 0); v.yaw = _q.yaw; if (v.g) { v.g.position.set(v.pos.x, v.pos.y, v.pos.z); v.g.rotation.y = v.yaw; } X.spawned++; if (X.onSpawn) X.onSpawn(c, d); obN = Math.min(obN, 250); return true;
  }
  function leave(c) { drop(c); RP.Vehicles.remove(c.v); X.removed++; if (X.onRemove) X.onRemove(c); }
  function going(c, dt) {
    var v = c.v, f = G.focus, d = Math.hypot(c.x - f.x, c.z - f.z); c.near = d; v.ind = v.blink === 2 ? 2 : -(v.blink || 0); if (v.keep || v.mission) return; var seen = d < A.gone && X.sees(c.x, c.y + 1, c.z); c.off = seen ? 0 : c.off + dt;
    if (d > A.gone || c.out && (d > 45 || !seen) || c.off > 5 && d > A.unseen || c.off > 2.5 && d > 25 && c.still > 14 || c.off > 6 && d > 60 && X.over > 0) { leave(c); if (X.over > 0) X.over--; }
  }

  // ------------------------------------------------------------------ the system
  var tick = 0, comeT = 0, goI = 0;
  // The street data has two flaws that make cars meet head-on; both are put right once, before the first lane is made (X.divided: how many).
  // A two-way street so narrow that both ways lie on one strip becomes one-way: southward, or eastward. And where two roads that run
  // opposite ways lie on one roadway (the FDR's two levels, drawn as one), each keeps to its own right half.
  function divide() {
    var E = R().E, todo = []; X.divided = 0; E.forEach(function (e) {
      if (!e.ok || e.kind === 'park') return; var a = R().at(e, e.L / 2, 0, _p), sn = Math.sin(a.yaw), cs = Math.cos(a.yaw);
      if (e.f.length && e.r.length) { if (Math.min.apply(null, e.f) - Math.max.apply(null, e.r) < 1.6) todo.push([e, Math.abs(cs) > Math.abs(sn) ? cs > 0 : sn > 0]); return; }
      if (e.L < 8 || !e.f.length && !e.r.length) return; var dir = e.f.length ? 1 : -1, n = e.kind === 'street' ? 3 : Math.max(3, Math.min(60, Math.round(e.L / 25))), met = 0, c = -1e9, i, j;
      for (i = 0; i < n; i++) {
        a = R().at(e, e.L * (0.08 + 0.84 * i / (n - 1)), 0, _p); var x = a.x, z = a.z, y = a.y, w = a.yaw + (dir > 0 ? 0 : Math.PI), dx = Math.sin(w), dz = Math.cos(w), L = R().near(x, z, 22), any = false;
        for (j = 0; j < L.length; j++) {
          var o = L[j].e; if (o === e || !o.ok || o.kind === 'park' || o.f.length > 0 === o.r.length > 0 || L[j].s < 0.5 || L[j].s > o.L - 0.5) continue; a = R().at(o, L[j].s, 0, _p); if (Math.abs(a.y - y) > 3) continue;
          var od = o.f.length ? 1 : -1; if (Math.cos(a.yaw + (od > 0 ? 0 : Math.PI) - w) > -0.95) continue; var d = (a.z - z) * dx - (a.x - x) * dz;       // (d: its middle, metres to our right)
          var lo = Math.max(dir > 0 ? -e.wl : -e.wr, d - (od > 0 ? o.wr : o.wl)), hi = Math.min(dir > 0 ? e.wr : e.wl, d + (od > 0 ? o.wl : o.wr)); if (hi - lo < 1.5) continue; any = true; c = Math.max(c, (lo + hi) / 2);
        } if (any) met++;
      }
      if (e.kind === 'deck' ? !met : met * 2 < n) return; var l = (dir > 0 ? e.f : e.r).map(function (q) { return q * dir; }), keep = l.filter(function (q) { return q > c + 1.3; }), wide = (dir > 0 ? e.wr : e.wl) - c; if (keep.length === l.length || wide < 2) return;
      if (keep.length < 2) keep = wide > 5.4 && l.length > 1 ? [c + wide * 0.27, c + wide * 0.76] : [c + wide / 2]; todo.push([e, null, dir, keep.map(function (q) { return q * dir; })]);
    });
    todo.forEach(function (q) { var e = q[0]; X.divided++; if (q[1] === true) e.r = []; else if (q[1] === false) e.f = []; else if (q[2] > 0) e.f = q[3]; else e.r = q[3]; });
    // (and a wide one-way street that lies partly on another gives up the lanes that run against it there)
    E.forEach(function (e) {
      if (!e.ok || e.kind === 'park' || e.f.length > 0 === e.r.length > 0 || e.L < 8) return; var dir = e.f.length ? 1 : -1, l = dir > 0 ? e.f : e.r; if (l.length < 2) return; var n = Math.max(3, Math.min(20, Math.round(e.L / 15))), hits = l.map(function () { return 0; }), some = false;
      for (var i = -3; i < n; i++) { if (i === 0 && !some) return; var s = e.L * (i < 0 ? 0.2 - i * 0.2 - 0.1 : 0.1 + 0.8 * i / (n - 1)), a = R().at(e, s, 0, _p), w = a.yaw + (dir > 0 ? 0 : Math.PI), y = a.y, L = R().near(a.x, a.z, 22).filter(function (h) { return h.e !== e && h.e.ok && h.e.kind !== 'park' && h.s > 0.5 && h.s < h.e.L - 0.5; }); if (!L.length) continue;
        l.forEach(function (off, k) { R().at(e, s, off, _p); var x = _p.x, z = _p.z; if (L.some(function (h) { return [1, -1].some(function (d) { return (d > 0 ? h.e.f : h.e.r).some(function (q) { R().at(h.e, h.s, q, _p); return Math.abs(_p.y - y) < 3 && Math.cos(_p.yaw + (d > 0 ? 0 : Math.PI) - w) < -0.85 && Math.hypot(_p.x - x, _p.z - z) < 2.2; }); }); })) { some = true; if (i >= 0) hits[k]++; } }); }
      var keep = l.filter(function (o, k) { return hits[k] < n * 0.2; }); if (keep.length === l.length || !keep.length) return; X.divided++; if (dir > 0) e.f = keep; else e.r = keep;
    });
  }
  X.divide = divide;
  X.start = function () {
    if (X.divided == null && RP.Roads.E.length) divide();
    look(); gather(); lanes(G.focus.x, G.focus.z); ringUp(1e9); var n = X.want(), i; for (i = 0; i < 600 && cars.length < n; i++) come(true); for (i = 0; i < 260; i++) X.run(1 / 30, true);
  };
  // after a jump, while the picture is still dark (Game.go, once the ground is there): the cars of the place before go, those here come, and drive for a moment so that they stand at the lights
  X.arrive = function () {
    var F = G.focus, i, n = 0, w = X.want(), t0; for (i = cars.length - 1; i >= 0; i--) { var c = cars[i]; if (c.v.keep || c.v.mission || c.v.driver) continue; if (Math.hypot(c.x - F.x, c.z - F.z) > A.gone) leave(c); else n++; }
    if (n >= w * 0.7) return; look(); gather(); lanes(F.x, F.z); ringUp(1e9); t0 = performance.now(); for (i = 0; i < 600 && cars.length < w && (i < 150 || performance.now() - t0 < 200); i++) come(true); t0 = performance.now(); for (i = 0; i < 120 && performance.now() - t0 < 120; i++) X.run(1 / 30, true);
  };
  X.clear = function () { while (cars.length) { var c = cars[0]; drop(c); c.v.traffic = null; c.v.owner = null; } inside.clear(); calms = {}; pieces.forEach(function (p) { p.cars.length = 0; }); links.forEach(function (p) { p.cars.length = 0; }); X.density = 1; pack = null; ring = []; todo = null; ringX = 1e9; };
  X.run = function (dt, quiet) {
    tick++; if (tick % 5 === 0 || quiet) gather(); var i, c;
    for (i = cars.length - 1; i >= 0; i--) {
      c = cars[i]; if (c.v.driver) { X.take(c.v); continue; }
      if (c.st === 1) { thrown(c, dt); continue; }
      if (c.st === 2) { c.sp = 0; c.t -= dt; c.v.v = 0; if (c.fear > 0 || c.t < 0 && !c.man) { c.st = 0; c.angry = 1; if (c.man && c.man.scare) { walk(c, true); continue; } back(c); } else if (c.t < 0) { if (homeward(c, dt)) { c.st = 0; c.angry = 1; back(c); } } continue; }
      if (c.v.dead) { c.from = c.from || c.v.pos; walk(c, true); continue; }
      if (c.flee > 0 && (c.flee -= dt) <= 0) { walk(c, true); continue; }
      if (c.v.rail === false && !quiet) { knocked(c); if (c.st) continue; }
      if (quiet) mind(c, dt); else if ((tick + c.id) % 5 === 0) mind(c, dt * 5); move(c, dt);
    }
    if (quiet) return;
    if (tick % 6 === 0) look(); if (cars.length) { goI = (goI + 1) % cars.length; c = cars[goI]; going(c, dt * cars.length); }
    if (tick % 40 === 0 && cars.length) { c = cars[Math.floor(Math.random() * cars.length)]; if (!c.st) idle(c); }
    var f = G.focus, fx = f.x + (f.vx || 0) * 3, fz = f.z + (f.vz || 0) * 3; if ((ringT -= dt) < 0 && (Math.hypot(fx - ringX, fz - ringZ) > 18 || ringT < -4)) { ringT = 0.8; lanes(fx, fz); } if (todo) ringUp(3);
    if ((comeT -= dt) < 0) { comeT = 0.1; var w = X.want(); X.over = Math.max(0, cars.length - w - 3); if (cars.length < w + (pack ? Math.min(3, pack.n) : 0)) for (i = 0; i < (pack ? 8 : 4); i++) if (come(false)) break; }
    if (tick % 60 === 0) litter();
  };
  // the driver who got out has said what there was to say and gets back in
  function homeward(c, dt) { var m = c.man; c.t2 = (c.t2 || 0) + dt; if (m && RP.Peds && RP.Peds.remove) RP.Peds.remove(m); else if (m) { var i = G.civilians.indexOf(m); if (i >= 0) G.civilians.splice(i, 1); i = G.ents.indexOf(m); if (i >= 0) G.ents.splice(i, 1); if (m.actor) m.actor.dispose(); } c.man = null; return true; }
  // cars left standing (stolen, wrecked) are cleared away once you are gone
  function litter() { var L = RP.Vehicles.list, f = G.focus; for (var i = L.length - 1; i >= 0; i--) { var v = L[i]; if (v.traffic || v.keep || v.mission && RP.Run.cur && RP.Run.cur.id === v.mission || v.driver || v.ai || !(v.left || v.stolen || v.was)) continue; var d = Math.hypot(v.pos.x - f.x, v.pos.z - f.z); if (d > 260 || d > 90 && !X.sees(v.pos.x, v.pos.y + 1, v.pos.z)) { RP.Vehicles.remove(v); return; } } }
  RP.sys.add('traffic', { order: 40, start: function () { X.start(); }, clear: function () { X.clear(); }, step: function (dt) { X.run(dt, false); } });
  // your horn: whoever is right in front of you changes lanes, goes over to the side or gets a move on; one in four hoots back and stays where they are.
  // Nobody runs a red light for it, and who has already been asked thinks about it for a while
  X.hoot = function (v) {
    var s = Math.sin(v.yaw), k = Math.cos(v.yaw), sp = Math.hypot(v.vx, v.vz), n = 0, L = cars.map(function (c) { var dx = c.x - v.pos.x, dz = c.z - v.pos.z; return { c: c, f: dx * s + dz * k - v.ty.len / 2 - c.hl, l: Math.abs(dx * k - dz * s) }; }).filter(function (q) { return q.f > -1 && q.f < 9 + sp * 1.4 && q.l < 2.4 && q.c.fx * s + q.c.fz * k > 0.6; }).sort(function (a, b) { return a.f - b.f; });
    L.slice(0, 2).forEach(function (q) {
      var c = q.c; if (c.st || c.v.siren || c.hootT > G.time) return; c.hootT = G.time + 6; if (c.id % 4 === 0) { honk(c, 0.7); return; } n++;
      if (c.task) { c.task.t = Math.min(c.task.t, 1.2); return; } if (c.p.kind === 1) { c.haste = G.time + 4; return; }
      if (c.why !== 'light' && !(c.kind === 'bus') && (shift(c, 1, c.sp < 3) || shift(c, -1, c.sp < 3))) { c.haste = G.time + 4; return; } if (edge(c, 1) > 0.7 && c.why !== 'light') c.give = 3; else c.haste = G.time + 5;
    }); return n;
  };
  RP.on('horn', function (v) { if (v && v.pos && v.ty) X.hoot(v); });
  RP.on('crime', function (o) { if (o && o.kind === 'shot' && o.pos) X.fright(o.pos.x, o.pos.z, 45); }); RP.on('crash', function (o) { if (o && o.dv > 9 && o.pos) X.fright(o.pos.x, o.pos.z, 18); });
  X._ = { lane: lane, link: link, ways: ways, at: at, inside: inside, scan: scan, OB: OB, hit: hit, meet: meet };
})();
