/*
 * Mission 5, The Blue Door (RP.Door): bring Nora, the accountant of mission 4, out of the town to a launch. Registered like
 * the others (missions.js); what is its own is here:
 *
 *   Nora       a townswoman with a mind of her own (c.brain, ai.js). c.mode: 'in' behind her door, 'come', 'wait', 'fetch' (her book),
 *              'lock' (the chain on the launch, LOCK seconds of it), 'held', 'hide', 'hop' and 'aboard'. Nothing hurts her: no hit, blast, fall or car does anything
 *   coming     she walks where you walked (tl.trail), a couple of metres behind and as fast as you do. She stops before a step that
 *              would put her in front of somebody's eyes (tl.hang), steps aside for you, and is never in your way (c.ko: you pass
 *              through her once you push). Left far behind, or stuck, she catches up, but only from and to places out of sight
 *   one press  Use says wait or come (Run.interact, set again every step), and she answers
 *   the meter  tl.meter, 0 to 1: how sure somebody is that it is her. Full: he calls out, a mark over his head (g.callT), and runs
 *              for her. Reached: she is held and led away, and there are CLOCK seconds to stop him, by any means. Out of time she gets
 *              away once by herself and hides; the second time the mission is over
 *   the men    lookouts with a brain (seek()): they want her, not you, until you give them a reason; then the brain goes and they are
 *              ordinary guards (guards.js), who can raise the alarm. In the harbour they are ordinary guards from the start; one of
 *              those, too, may go for her
 *   two ways   m.own.way: 'high' (stairs, terrace, back stairs, beach) or 'harbour' (arch, quay, mole). Any launch will do for either
 *   the lamp   twice while she is at the lock somebody stops a little way off and signals to Halcyon's boat (lamp()): left alone for
 *              SIGNAL seconds, more are put ashore, two who shoot at you (gunmen()) and one for her, and from then on there are only SHORT
 *              seconds to free her, once and not twice, their boat being close; the radio says why. Whoever stays with her can still win
 *   idling     without progress for a while somebody comes for her wherever she is (press()), and there is an end to waiting
 * A checkpoint remembers m.own: the way, the times caught and lost, the book, and who is down (by name: g.id. The runner's own numbers
 * are not used: g.no is cleared, because who is here depends on the way). Everybody and everything placed is gone at the next start.
 */
(function () {
  'use strict';
  var T = THREE, M = RP.M, W = RP.W, G = RP.G;
  var V = function (x, z, y) { return { x: x, z: z, y: y }; };
  var CLOCK = 48, HARD = 38, LOST = 2, CALL = 1.3, GRAB = 0.5, PATIENCE = 80, END = 330;   // s to free her; times lost; s he stands and calls; s within reach; s before somebody comes; s without progress at all
  var DOOR = V(36.52, 10.6, 3.15), STEP_OUT = V(36.1, 12.6, 3.1), LANE = V(24, -4.4, 5), BOOK = V(24.7, -34.4, 5), WATCH = { sight: 17, fov: 84 }, NEAR = 14, WALL = 9.64;   // (the wall her door is in)
  // the way each part goes: the marker is on the next of these not yet passed; the last one ends the part
  var WAYS = {
    high: [[V(46, -3, 11.2), V(50, -43, 13)], [V(33, -46, 12.8), V(18, -54, 9.3), V(-4, -57.5, 7), V(-16.5, -28.5, 5), V(-31, -20, 4), V(-32, 7, 2.6)], [V(-14.5, 24, 2.2), V(-14.5, 34, 0.4)]],
    harbour: [[V(0.5, -4, 5), V(0.5, 10, 2.6), V(17, 24, 1.6)], [V(32, 27, 1.6), V(33.5, 41, 2.2)], [V(33, 50, 2.2)]]
  };
  var BEACH = [-14.5, 37.3, -1.6];
  // who is about: [id, x, z, y or null, the ways he looks by turns, or the points he walks between]
  var MEN = {
    first: [['lane', 9.5, -9, null, [1.25, -1.7]], ['court', 15.5, -37, null, [0.35, -1.9]], ['front1', -33, 3, null, [0]], ['front2', -31.6, 1.6, null, [0]]],
    high: [['passage', 63, -24, 13, null, [[63, -37], [63, -12]]], ['porch', 30, -27, 13, [0.1, 3.0]], ['bend', 9.5, -57, null, [1.25, -1.5]], ['street', -6, -47, null, null, [[-6, -47], [-4.5, -68]]], ['arcade', -13, -20, null, null, [[-13, -14], [-13, -31]]], ['foot', -30, 3, null, [2.9, 0.9]]]
  };
  // the harbour's men, ordinary guards: [id, type, x, z, y or null, yaw]
  var HARBOUR = [['h1', 'sentry', -6, 13, null, 1.2], ['h2', 'sentry', 7.5, 15.5, null, -1.4], ['h4', 'sentry', 21, 25.5, null, -1.8], ['h5', 'sentry', 30, 26, null, -1.8]];
  var LATE = [['sentry', 32, 40], ['sentry', 33, 53]];   // (they come along the mole as you set out for it)
  var LOCK = 84, COMERS = [4, 16, 31, 44, 57], LAMPS = [28, 54], SIGNAL = { easy: 11, normal: 7, hard: 6 }, LANDED = [3, 5], SHORT = { easy: 30, normal: 18, hard: 14 };   // s she needs for the lock on the launch's chain; when somebody comes for her meanwhile, when one comes to signal, how long his lamp has to burn, when those he has called come, and how long there is to free her after that
  var OUTS = [V(-27, 12), V(-5, -66), V(62, -12, 13), V(8, -10), V(33, 30), V(18, -40), V(-36, -26)];   // where she would be led to: a car, a lane, a side door
  var SEA = { high: [V(-37, 54, 0), V(-36, 84, 0), V(-34, 230, 0)], harbour: [V(10, 74, 0), V(-15, 103, 0), V(-34, 230, 0)] };   // round the rocks off the beach, or round the end of the breakwater
  var _v = new T.Vector3(), _s = new T.Vector3();

  // ------------------------------------------------------------------ small things
  function flat(a, b) { return Math.hypot(a.x - b.x, a.z - b.z); }
  function far(a, b) { return Math.hypot(a.x - b.x, a.z - b.z, (a.y || 0) - (b.y || 0)); }
  function floor(x, z, y) { return W.ground(x, z, (y == null ? W.terrainH(x, z) + 0.9 : y) + 0.5).y; }
  function radio(m, wait, text, dur, must) { RP.after(wait, function () { if (G.mission === m && !G.over && !m.losing) RP.emit('sub', text, dur || 5, must); }); }
  function once(m, key, fn) { if (m.tl.did[key]) return; m.tl.did[key] = 1; fn(); }
  function say(text, dur) { RP.emit('sub', text, dur || 2.4, true); }
  function calm(g) { return g.alive && !g.down && !g.ghost && !(g.stagger > 0) && (g.state === 'idle' || g.state === 'patrol' || g.state === 'suspicious'); }
  function mine() { var m = G.mission; return m && m.id === 'door' && m.tl && !G.over ? m : null; }
  // with you, on her own feet
  function along(m) { var n = m.tl.nora; return (n.mode === 'come' || n.mode === 'wait') && !m.tl.after && far(n.pos, G.player.pos) < NEAR; }

  // ------------------------------------------------------------------ eyes
  // would somebody who is calm see a person standing there, the way he looks now? (all: whichever way he may turn)
  function eyed(x, y, z, all) {
    for (var i = 0; i < G.guards.length; i++) {
      var g = G.guards[i]; if (!calm(g) || g.mode === 'chase' || g.mode === 'hold' || g.mode === 'lamp') continue;
      var dx = x - g.pos.x, dz = z - g.pos.z, d = Math.hypot(dx, dz), r = Math.min(20, g.ty.sight); if (d > r || Math.abs(y - g.pos.y) > 6) continue;
      var a = Math.atan2(dx, dz), f = g.ty.fov * Math.PI / 360 + 0.12, on = Math.abs(M.wrap(a - g.yaw - (g.gaze || 0))) < f || d < 1.6;
      if (!on && all) on = (g.looks || []).some(function (l) { return Math.abs(M.wrap(a - l)) < f; }) || !!g.beat && d < 9;
      if (on && (W.los(g.pos.x, g.pos.y + 1.6, g.pos.z, x, y + 1.5, z) || W.los(g.pos.x, g.pos.y + 1.6, g.pos.z, x, y + 0.9, z))) return true;
    }
    return false;
  }
  // can the player's camera see somebody standing there? (by its place and heading, so it holds whether or not a picture is being drawn)
  function onScreen(x, y, z) {
    var cam = RP.R.camera, c = cam.position, p = G.player.pos; if (Math.hypot(c.x - p.x, c.z - p.z) > 9) c = _s.set(p.x - Math.sin(RP.Cam.yaw) * 3, p.y + 1.8, p.z - Math.cos(RP.Cam.yaw) * 3);
    var dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz), half = Math.atan(Math.tan(cam.fov * Math.PI / 360) * Math.max(cam.aspect || 1.6, 0.6)) + 0.2;
    var a = Math.atan2(dx, dz), e = cam.matrixWorld.elements; if (d > 2 && Math.abs(M.wrap(a - RP.Cam.yaw)) > half && Math.abs(M.wrap(a - Math.atan2(-e[8], -e[10]))) > half) return false;   // (where it is turning to, and where it looks as drawn)
    return [0.3, 0.75, 1.2, 1.7].some(function (h) { return W.los(c.x, c.y, c.z, x, y + h, z) || W.los(p.x, p.y + 1.6, p.z, x, y + h, z); });
  }
  // how much room there is to pass: of the eight cells round it, those one can stand in at the same height
  function room(x, z, y) { var n = 0, N = W.nav; for (var i = -1; i < 2; i++) for (var j = -1; j < 2; j++) { if (!i && !j) continue; var c = W.navCell(x + i, z + j); if (c >= 0 && N.ok[c] && Math.abs(N.h[c] - y) < 0.7) n++; } return n; }
  function stand(x, z, y) { var c = W.navCell(x, z); return c >= 0 && W.nav.ok[c] === 1 && Math.abs(W.nav.h[c] - y) < 0.8 && !W.blocked(x, W.nav.h[c] + 0.1, z, 0.34, 1.5); }
  function steps(way, x, z) { return way.length ? way.reduce(function (d, q) { var n = d + Math.hypot(q.x - x, q.z - z); x = q.x; z = q.z; return n; }, 0) : 0; }   // (how long a path is)
  // a place near (x, z) to stand in: roomy, and nobody looks at it (o.walk: no further than that on foot)
  function nook(x, z, y, r0, r1, o) {
    var best = null, bs = -1e9; o = o || {};
    for (var r = r0; r <= r1; r += Math.max(0.9, (r1 - r0) / 5)) for (var k = 0; k < (r ? 12 : 1); k++) {
      var a = k * 0.5236 + r, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r, c = W.navCell(px, pz); if (c < 0 || !W.nav.ok[c]) continue; var h = W.nav.h[c];
      if (Math.abs(h - y) > (o.rise || 1.6) || !stand(px, pz, h)) continue;
      var s = Math.min(6, room(px, pz, h)) - r * (o.near == null ? 0.7 : o.near); if (o.unseen && onScreen(px, h, pz)) continue; if (eyed(px, h, pz, true)) s -= 6; if (o.score) s += o.score(px, pz, h);
      if (s > bs) { var way = r > 1 ? W.path(x, z, px, pz, 1600, y) : 1; if (!way || o.walk && steps(way, x, z) > o.walk) continue; bs = s; best = V(px, pz, h); }
    }
    return best;
  }

  // ------------------------------------------------------------------ Nora
  var STAIR = [V(-15, 27, 1.2), V(-15, 24, 1.9), V(-15, 21, 2.6)];   // (up from the beach: the paths would take these from the side, where there is a kerb)
  // caught on a corner that the way cuts too fine (the side of a flight of steps, say): one try at the next points of it exactly,
  // and if that is no good a step or two to where there is room; then on. (tx, tz): where to
  // Nora, going round something, does not go round it into somebody's view: she stands until he looks away
  function blind(c, dt) {
    if (c !== G.mission.tl.nora || G.mission.tl.after || c.stop && !c.back) return false; var q = c.lead && c.lead[0] || c.back && (c.path && c.path[c.pathI] || c.back); if (!q) return false;
    var d = flat(c.pos, q) || 1; if (![0.2, 0.45, 0.7].some(function (r) { var k = Math.min(1, r / d); return eyed(c.pos.x + (q.x - c.pos.x) * k, c.pos.y, c.pos.z + (q.z - c.pos.z) * k); }) || eyed(c.pos.x, c.pos.y, c.pos.z)) return false; halt(c, dt); G.mission.tl.hang = true; if (c.back) { c.back = c.lead = c.path = null; c.stop = 1; c.speed = 0; return true; } if (c.lead && (c.leadT -= dt) <= 0) { c.lead = c.path = null; c.stuckT = 0; } return true;
  }
  function loose(c, tx, tz, dt) {
    if (blind(c, dt)) return true;
    var L = c.lead, q, k, a, x, z, s, best = -1, off;
    if (L) { q = L[0]; c.leadT -= dt; if (straight(c, q.x, q.z, 2.4, dt) < 0.22) { L.shift(); c.leadT = 2; } if (!L.length || c.leadT <= 0) { c.lead = null; c.path = null; c.stuckT = 0; c.tried = L.length ? !c.tried : false; } return true; }
    if (c.lift || !(c.stuckT > 1.1)) return false; c.leadT = 1.1;   // (below a ledge, ai.js has them up it by then)
    if (flat(c.pos, STAIR[1]) < 4.5 && c.pos.y < 2.5 && tz < STAIR[2].z) { c.leadT = 3; c.lead = STAIR.slice(); return true; }
    if (!c.tried) { L = W.path(c.pos.x, c.pos.z, tx, tz, 4000, c.pos.y); if (L && L.length > 1) { c.lead = L.slice(0, 5).map(function (n) { return V(n.x, n.z); }); return true; } }
    off = Math.random() * 6.28; for (k = 0; k < 12; k++) { a = off + k * 0.5236; x = c.pos.x + Math.sin(a) * 1.3; z = c.pos.z + Math.cos(a) * 1.3; if (!stand(x, z, c.pos.y) || W.blocked(c.pos.x + Math.sin(a) * 0.65, c.pos.y + 0.3, c.pos.z + Math.cos(a) * 0.65, 0.3, 1.2)) continue; s = room(x, z, c.pos.y) + Math.random() * 4; if (s > best) { best = s; q = V(x, z); } }
    c.tried = false; if (best < 0) return false; c.lead = [q]; return true;
  }
  function walk(c, x, z, sp, dt) { if (loose(c, x, z, dt)) return Math.hypot(x - c.pos.x, z - c.pos.z); var mv = RP.AI.goTo(c, x, z, dt); RP.AI.moveBody(c, mv.dx, mv.dz, Math.min(sp, Math.max(0.8, mv.d * 3)), dt, true); return mv.d; }
  function straight(c, x, z, sp, dt) { var dx = x - c.pos.x, dz = z - c.pos.z, d = Math.hypot(dx, dz); RP.AI.moveBody(c, d ? dx / d : 0, d ? dz / d : 0, sp, dt, true); return d; }
  function halt(c, dt) { c.speed = M.approach(c.speed, 0, 9, dt); }
  function look(c, at, dt) { c.yaw = M.approachAngle(c.yaw, Math.atan2(at.x - c.pos.x, at.z - c.pos.z), 5, dt); }
  function nora(m, c, dt) {
    var tl = m.tl, p = G.player; c.state = 'idle'; c.ko = false; c.stealth = c.low = false; tl.hang = false;
    if (c.mode === 'in') { c.speed = 0; return; }
    if (c.mode === 'out') { if (straight(c, STEP_OUT.x, STEP_OUT.z, 1.3, dt) < 0.3 || c.pos.z > STEP_OUT.z - 0.2) { c.mode = 'come'; c.speed = 0; } return; }
    if (c.mode === 'aboard' && tl.boat) { c.pos.copy(tl.boat.pos); c.path = null; } if (c.mode === 'held' || c.mode === 'aboard') return;   // (placed by whoever has her, or by the launch)
    if (c.mode === 'hop') return hop(m, c, dt);
    trail(tl, p); if (flat(c.pos, p.pos) < 1.1 && Math.hypot(RP.In.move.x, RP.In.move.y) > 0.25 && !p.vehicle) { c.soft = (c.soft || 0) + dt; if (c.soft > 0.1) c.ko = true; } else c.soft = 0;   // (whatever she is doing, you are never held up by her)
    if (c.mode === 'lock') return lock(m, c, dt);
    if (tl.berth && !tl.after && (c.mode === 'come' || c.mode === 'wait')) { var b = shore(tl.berth, c); if (walk(c, b.x, b.z, 3.4, dt) < 0.5 || c.stuckT > 1) { c.path = null; halt(c, dt); } return; }   // (the launch is there: she goes to it)
    if (c.mode === 'hide') {
      var h = c.hide; if (flat(c.pos, h) > 0.7 && c.stuckT < 3) walk(c, h.x, h.z, 5.2, dt); else { halt(c, dt); c.low = true; look(c, p.pos, dt); }
      if (far(c.pos, p.pos) < 3.4) { c.mode = 'come'; tl.trail.length = 0; tl.safe = G.time + 4; restore(m); say('Nora: You came back. Good. I had started counting bricks.', 3); }
      return;
    }
    if (c.mode === 'fetch') {
      if (flat(c.pos, BOOK) > 0.55 && c.stuckT < 2.5 && !c.took) { walk(c, BOOK.x, BOOK.z, 3.6, dt); return; }
      halt(c, dt); c.yaw = M.approachAngle(c.yaw, 1.2, 5, dt); if (!c.took) { c.took = 0.01; c.actor.playFull('pickup', { fade: 0.15 }); } c.took += dt;
      if (c.took > 1.7) { c.took = 0; m.own.book = true; c.mode = 'come'; c.path = null; tl.mesh.visible = false; tl.held.visible = true; RP.Audio.ui('ok'); say('Nora: Got it. Six years, and it still smells of basil.', 3); RP.emit('toast', 'Nora has her account book'); progress(m); }
      return;
    }
    // ---- waiting: at the roomiest place close by that nobody looks at
    if (c.mode === 'wait' && tl.after !== c.chased) c.chased = null;
    if (c.mode === 'wait' && !tl.after) {
      var s = c.spot; if (s && flat(c.pos, s) > 0.4 && c.stuckT < 1.5) walk(c, s.x, s.z, 1.7, dt); else { c.spot = null; halt(c, dt); c.low = true; look(c, p.pos, dt); aside(c, p, dt); if (tl.spied && tl.meter > 0.2 && (c.moveT = (c.moveT || 0) - dt) <= 0) { c.moveT = 1.5; c.spot = nook(c.pos.x, c.pos.z, c.pos.y, 1.5, 7); } }
      return;
    }
    follow(m, c, dt);
  }
  // where you have been, a point every 0.7 m, as long as one can walk there
  function trail(tl, p) {
    var L = tl.trail, q = L[L.length - 1]; if (p.vehicle || !p.alive) return;
    if (q && flat(q, p.pos) < 0.7) return; if (!stand(p.pos.x, p.pos.z, p.pos.y) && !(q && flat(q, p.pos) < 1.2 && Math.abs(q.y - p.pos.y) < 0.5)) return;
    L.push(V(p.pos.x, p.pos.z, p.pos.y)); if (L.length > 160) L.shift();
  }
  function open(ax, az, ay, bx, bz) {   // clear ground all the way, straight across
    var d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / 0.5), h = ay; for (var i = 1; i <= n; i++) { var x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n, c = W.navCell(x, z); if (c < 0 || !W.nav.ok[c] || Math.abs(W.nav.h[c] - h) > 0.65 || W.blocked(x, W.nav.h[c] + 0.3, z, 0.34, 1.2)) return false; h = W.nav.h[c]; } return true;
  }
  function ahead(c, L, r) { var x = c.pos.x, z = c.pos.z; for (var i = 0; i < L.length; i++) { var d = Math.hypot(L[i].x - x, L[i].z - z); if (d >= r) return V(x + (L[i].x - x) * r / d, z + (L[i].z - z) * r / d); r -= d; x = L[i].x; z = L[i].z; } return V(x, z); }
  // would she be in somebody's view on the next r metres of that way
  function seenOn(c, L, r) { for (var i = 0; i * 0.3 < r; i++) { var q = ahead(c, L, 0.3 + i * 0.3); if (eyed(q.x, floor(q.x, q.z, c.pos.y), q.z)) return true; } return false; }
  function follow(m, c, dt) {
    var tl = m.tl, p = G.player, L = tl.trail, d = far(c.pos, p.pos), chased = !!tl.after, keepOff = chased ? 1.25 : 2.3, i;
    // where to: along your footsteps; straight to you across open ground; by the streets if the footsteps are a way off
    while (L.length > 1 && flat(c.pos, L[0]) < 0.8) L.shift();
    if ((c.lookT = (c.lookT || 0) - dt) <= 0) {
      c.lookT = 0.2; if (d < 9 && L.length > 1 && open(c.pos.x, c.pos.z, c.pos.y, p.pos.x, p.pos.z)) L.splice(0, L.length - 1);
      else for (i = Math.min(L.length - 1, 6); i > 0; i--) if (open(c.pos.x, c.pos.z, c.pos.y, L[i].x, L[i].z)) { L.splice(0, i); break; }
    }
    var gap = L.length ? flat(c.pos, L[0]) : d; for (i = 1; i < L.length; i++) gap += flat(L[i], L[i - 1]); if (L.length) gap += flat(L[L.length - 1], p.pos); gap = Math.max(gap, d);
    if (p.vehicle) gap = d; c.gap = gap;
    var off = !L.length || flat(c.pos, L[0]) > 3 || c.stuckT > 1.2 || c.streets > 0; if (c.streets > 0) c.streets -= dt; else if (c.stuckT > 1.2) { c.streets = 2.5; c.path = null; c.stuckT = 0; }
    var to = off ? (p.vehicle && p.vehicle.ty.water ? shore(p.vehicle, c) : p.pos) : L[0];
    // left behind, or stuck, and nobody looking at the one place or the other
    if (gap > 13 || c.stuckN > 2) catchUp(m, c, gap, dt); else c.awayT = 0;
    c.stuckN = c.stuckT > 0.8 ? (c.stuckN || 0) + dt : Math.max(0, (c.stuckN || 0) - dt * 0.5);
    c.low = p.stealth && gap < 7;
    var going = c.go ? gap > keepOff : gap > keepOff + 0.7; c.go = going;
    if (!going) { halt(c, dt); if (!c.speed || c.speed < 0.3) look(c, chased ? tl.after.pos : p.pos, dt); aside(c, p, dt); return; }
    var sp = Math.max(1.3, Math.min(7.1, p.speed + (gap - keepOff) * 1.3)); if (chased) sp = Math.max(sp, 4.7); if (c.low) sp = Math.min(sp, 2.6);
    // a step into somebody's view is not taken; seen already, she gets out of it
    if (!chased && (c.eyeT = (c.eyeT || 0) - dt) <= 0) {
      c.eyeT = 0.1; if (off && !c.back) RP.AI.goTo(c, to.x, to.z, 0); var P2 = off && c.path && !c.back ? c.path.slice(c.pathI) : off ? [to] : L.slice(0, 8), far1 = sp * 0.1 + sp * sp / 24 + 0.7;   // (as far as she needs to stop in, along the way she will go)
      var hit = seenOn(c, P2, far1); if (!hit && c.back && off) { P2 = W.path(c.pos.x, c.pos.z, to.x, to.z, 4000, c.pos.y); hit = !!P2 && seenOn(c, P2.slice(P2.snapped ? 0 : 1), far1); }   // (out of view again: the way on is the one round the corner, not through the wall)
      c.stop = hit ? eyed(c.pos.x, c.pos.y, c.pos.z) ? 2 : 1 : 0;
      if (c.stop === 2 && !c.back) { c.back = nook(c.pos.x, c.pos.z, c.pos.y, 1.2, 7, { near: 1 }); if (c.back && eyed(c.back.x, c.back.y, c.back.z)) c.back = null; }
      if (c.back && c.stop !== 2 && (c.stop === 0 || flat(c.pos, c.back) < 0.6 || c.stuckT > 1)) { c.back = null; c.path = null; }
    }
    if (!chased && c.stop) {
      tl.hang = true; c.hangT = (c.hangT || 0) + dt; c.go = false;
      if (c.stop === 1 && !c.back) { c.speed = M.approach(c.speed, 0, 14, dt); c.low = true; look(c, to, dt); aside(c, p, dt); return; }
      if (c.back) { walk(c, c.back.x, c.back.z, 3.8, dt); return; }
    } else c.hangT = 0;
    if (off) walk(c, to.x, to.z, sp, dt); else straight(c, to.x, to.z, sp, dt);
  }
  // where to step aboard from: the place to stand nearest to the launch, on her side of it
  function shore(v, c) {
    if (v.shore && v.shore.t > G.time - 1) return v.shore; var b = null, bs = 1e9, i, r; for (r = 1.5; r < 5; r += 0.5) for (i = 0; i < 16; i++) { var a = i * 0.3927, x = v.pos.x + Math.cos(a) * r, z = v.pos.z + Math.sin(a) * r, n = W.navCell(x, z); if (n < 0 || !W.nav.ok[n] || !stand(x, z, W.nav.h[n])) continue; var s = r * 1.5 + Math.hypot(x - c.pos.x, z - c.pos.z) * 0.3; if (s < bs) { bs = s; b = V(x, z, W.nav.h[n]); } }
    b = b || V(v.pos.x, v.pos.z, 0); b.t = G.time; return (v.shore = b);
  }
  function catchUp(m, c, gap, dt) {
    var tl = m.tl, p = G.player; if (tl.after || onScreen(c.pos.x, c.pos.y, c.pos.z)) { c.awayT = 0; return; }
    c.awayT = (c.awayT || 0) + dt; if (c.awayT < 0.7 || tl.hang && !(gap > 26 && c.hangT > 6)) return; c.awayT = 0.35;
    var L = tl.trail, to = null, i, q; for (i = L.length - 1; i > 0 && !to; i -= 2) { q = L[i]; if (far(q, p.pos) > 5 && far(q, p.pos) < gap - 4 && stand(q.x, q.z, q.y) && !onScreen(q.x, q.y, q.z) && !eyed(q.x, q.y, q.z)) to = q; }
    if (to) L.splice(0, L.indexOf(to));
    else { to = nook(p.pos.x, p.pos.z, p.pos.y, 5, 12, { unseen: true, near: 0.1 }); if (!to || eyed(to.x, to.y, to.z) || far(to, p.pos) > gap - 3) return; L.length = 0; }
    c.pos.set(to.x, floor(to.x, to.z, to.y), to.z); c.path = c.back = c.lead = c.lift = null; c.stop = 0; c.eyeT = 0; c.stuckT = c.stuckN = 0; c.speed = p.speed; c.yaw = Math.atan2(p.pos.x - to.x, p.pos.z - to.z); tl.jumps++;
  }
  // she steps out of your way, and if there is no room for that you walk past her as if she had
  function aside(c, p, dt) {
    var d = flat(c.pos, p.pos), I = RP.In.move, on = Math.hypot(I.x, I.y) > 0.25; if (d > 1.35 || Math.abs(c.pos.y - p.pos.y) > 1.3 || !on || p.vehicle) { c.push = 0; return; }
    var a = RP.Cam.yaw - Math.atan2(I.x, I.y), hx = Math.sin(a), hz = Math.cos(a), dx = c.pos.x - p.pos.x, dz = c.pos.z - p.pos.z; if (hx * dx + hz * dz < 0.15 * d) { c.push = 0; return; }
    c.push = (c.push || 0) + dt; if (c.push > 0.12) c.ko = true;
    var side = dx * hz - dz * hx >= 0 ? 1 : -1, k; for (k = 0; k < 2; k++, side = -side) { var sx = hz * side, sz = -hx * side; if (stand(c.pos.x + sx * 0.8, c.pos.z + sz * 0.8, c.pos.y)) { RP.AI.moveBody(c, sx, sz, 2.4, dt, false); c.stuckT = 0; return; } }
  }
  function command(m) {
    var tl = m.tl, c = tl.nora, w = c.mode === 'wait'; if (!w && c.mode !== 'come') return;
    var A = w ? ['Nora: Coming.', 'Nora: On my way.', 'Nora: Coming. Lead on.'] : ['Nora: Waiting here.', 'Nora: I will wait.', 'Nora: Waiting. Not for ever.'], n = tl.words = (tl.words || 0) + 1;
    say(A[(n >> 1) % 3], 2); RP.Audio.ui('tick'); c.path = c.back = c.lead = null; c.stop = c.eyeT = c.awayT = c.stuckT = 0; c.go = false; c.mode = w ? 'come' : 'wait'; if (!w) { c.spot = nook(c.pos.x, c.pos.z, c.pos.y, 0, 3.6); }
  }

  // ------------------------------------------------------------------ the men looking for her
  function man(m, q) {
    if (m.own.down.indexOf(q[0]) >= 0 || m.tl.men[q[0]]) return null;
    var y = q[3], g = RP.AI.spawnGuard('sentry', { x: q[1], z: q[2], y: y, yaw: q[4] ? q[4][0] : q[5] ? Math.atan2(q[5][0][0] - q[1], q[5][0][1] - q[2]) : 0 }, { weapon: 'corsa' });
    g.id = q[0]; g.no = null; g.ty = Object.assign({}, g.ty, WATCH); g.looks = q[4]; g.beat = q[5]; g.bi = 0; g.home = V(g.pos.x, g.pos.z, g.pos.y); g.lt = Math.random() * 2; hunter(m, g, 'post'); m.tl.men[q[0]] = g; return g;
  }
  function hunter(m, g, mode) { if (!g.home || g.home.x == null) g.home = V(g.pos.x, g.pos.z, g.pos.y); g.lt = g.lt || 0; g.seeks = true; g.mode = mode; g.brain = function (o, dt) { seek(m, g, dt); };
    // with his mind on her he never sees your fist coming: one blow puts him down, before he can call it in
    if (!g.eased) { g.eased = true; var hurt = g.takeDamage; g.takeDamage = function (n, i) { if (g.brain && i && i.melee && i.from === G.player && /call|chase|hold|lamp/.test(g.mode)) return hurt.call(g, 9999, Object.assign({}, i, { takedown: true })); return hurt.call(g, n, i); }; } }
  // back to being an ordinary guard: he has you to think about now
  function drop(m, g) {
    if (m.tl.after === g) m.tl.after = null; if (m.tl.captor === g) free(m); g.brain = null; g.mode = 'post';
    if (g.mark) { g.mark = false; g.callT = 0; if (g.alive && g.state === 'combat' && RP.Alert.level === 0 && RP.Alert.enabled) g.callT = g.callT0 = 1.6; }
  }
  function loud(g) { return RP.Combat.noises.some(function (n) { return (n.kind === 'shot' || n.kind === 'explosion') && n.p.distanceTo(g.pos) < n.r * 0.75; }); }
  function mark(g, k) { g.mark = true; g.callT0 = 1; g.callT = k; }
  function unmark(g) { if (g.mark) { g.mark = false; g.callT = 0; } }
  function seek(m, g, dt) {
    var tl = m.tl, c = tl.nora, p = G.player, d, mv;
    if (g.state !== 'idle' && g.state !== 'patrol' || g.mode !== 'hold' && !g.deaf && loud(g)) return drop(m, g);
    g.state = 'idle'; g.aware = 0; g.sees = false; g.actor._up = null; g.lt += dt; g.gaze = 0;
    if (g.mode === 'call') {   // he has seen her: he stands, points and says so
      g.speed = M.approach(g.speed, 0, 10, dt); look(g, c.pos, dt); g.t += dt; mark(g, Math.max(0.02, 1 - g.t / CALL)); if (g.t >= CALL) { g.mode = 'chase'; g.t = g.out = g.reach = 0; g.path = null; } return;
    }
    if (g.mode === 'chase') {
      if (c.mode === 'held' || c.mode === 'hop' || c.mode === 'aboard' || c.mode === 'hide') return giveUp(m, g);
      g.t += dt; mark(g, 0.02); d = far(g.pos, c.pos); if (d > 0.75) { if (d < 1.5 || !loose(g, c.pos.x, c.pos.z, dt)) { mv = RP.AI.goTo(g, c.pos.x, c.pos.z, dt); RP.AI.moveBody(g, mv.dx, mv.dz, 4.5, dt, true); } } else { g.speed = M.approach(g.speed, 0, 10, dt); look(g, c.pos, dt); }
      g.reach = d < 1.15 ? g.reach + dt : Math.max(0, g.reach - dt); if (g.reach > GRAB) return grab(m, g);
      if ((g.eT = (g.eT || 0) - dt) <= 0) { g.eT = 0.2; g.clear = d < 24 && W.los(g.pos.x, g.pos.y + 1.6, g.pos.z, c.pos.x, c.pos.y + 1.2, c.pos.z); } g.out = g.clear ? 0 : g.out + dt;
      if (!g.sent && (g.out > 5 || g.t > 22) || g.stuckT > 5 || g.t > 60) giveUp(m, g); return;
    }
    if (g.mode === 'lamp') {   // to his place, and then the lamp
      mark(g, 0.02); if (!g.lit && flat(g.pos, g.to) > 1.3 && !(g.stuckT > 3)) { if (!loose(g, g.to.x, g.to.z, dt)) { mv = RP.AI.goTo(g, g.to.x, g.to.z, dt); RP.AI.moveBody(g, mv.dx, mv.dz, 3.6, dt, true); } return; }
      if (!g.lit) { g.lit = true; tl.sig = tl.sigN; RP.Audio.ui('alert'); RP.emit('callout', 'He is signalling: stop him'); } g.speed = M.approach(g.speed, 0, 10, dt); look(g, V(g.pos.x, g.pos.z + 40), dt); return;
    }
    if (g.mode === 'hold') {
      mark(g, 0.02); var o = g.to; if (o && flat(g.pos, o) > 1.4 && !(g.stuckT > 3)) { if (!loose(g, o.x, o.z, dt)) { mv = RP.AI.goTo(g, o.x, o.z, dt); RP.AI.moveBody(g, mv.dx, mv.dz, 0.95, dt, true); } } else g.speed = M.approach(g.speed, 0, 8, dt);
      var s = Math.sin(g.yaw), k = Math.cos(g.yaw), x = g.pos.x + s * 0.5 + k * 0.3, z = g.pos.z + k * 0.5 - s * 0.3; c.pos.x = M.damp(c.pos.x, x, 9, dt); c.pos.z = M.damp(c.pos.z, z, 9, dt); c.pos.y = M.damp(c.pos.y, floor(c.pos.x, c.pos.z, g.pos.y), 14, dt); c.yaw = M.approachAngle(c.yaw, g.yaw, 6, dt); c.speed = g.speed; return;
    }
    if (g.mode === 'sweep') {   // the two who come for her along the front, and whoever is sent later
      var w = g.way[g.wi]; if (!w) { g.mode = 'post'; g.home = V(g.pos.x, g.pos.z, g.pos.y); return; }
      if (g.rest > 0) { g.rest -= dt; g.speed = M.approach(g.speed, 0, 8, dt); g.yaw += dt * 0.8; return; }
      if (walk(g, w.x, w.z, w.v || 1.7, dt) < 1.2 || g.stuckT > 3) { g.wi++; g.path = null; g.stuckT = 0; g.rest = w.rest || 0; } return;
    }
    if (g.beat) { var b = g.beat[g.bi]; if (g.rest > 0) { g.rest -= dt; g.speed = M.approach(g.speed, 0, 8, dt); return; } if (flat(g.pos, V(b[0], b[1])) < 1 || g.stuckT > 3) { g.bi = (g.bi + 1) % g.beat.length; g.rest = 2.2; g.path = null; g.stuckT = 0; } else { mv = RP.AI.goTo(g, b[0], b[1], dt); RP.AI.moveBody(g, mv.dx, mv.dz, 1.35, dt, true); } return; }
    if (flat(g.pos, g.home) > 1 && !(g.stuckT > 3)) { mv = RP.AI.goTo(g, g.home.x, g.home.z, dt); RP.AI.moveBody(g, mv.dx, mv.dz, 1.6, dt, true); return; }
    g.speed = M.approach(g.speed, 0, 8, dt); if (g.looks) g.yaw = M.approachAngle(g.yaw, g.looks[Math.floor(g.lt / 4.6) % g.looks.length], 1.8, dt); else g.yaw += Math.sin(g.lt * 0.7) * 0.5 * dt;
  }
  function giveUp(m, g) { if (m.tl.after === g) { m.tl.after = null; m.tl.meter = 0.25; m.tl.safe = G.time + 2.5; } unmark(g); g.blind = G.time + 20; g.mode = 'post'; g.path = null; g.stuckT = 0; g.sent = g.deaf = false; if (g.plain) { g.seeks = false; g.brain = null; } }
  // he is sure it is her
  function spotted(m, g, how) {
    var tl = m.tl; if (tl.after || tl.captor || m.losing) return; if (!g.brain) { if (!g.seeks) g.plain = true; RP.AI.release(g); g.state = 'idle'; g.sus = null; g.act = null; g.path = null; g.crouch = 0; hunter(m, g, 'call'); }
    g.mode = 'call'; g.t = 0; if (tl.nora.mode === 'lock') g.sent = true; tl.after = g; tl.nora.back = tl.nora.lead = null; tl.meter = 1; RP.Audio.ui('alert'); RP.emit('sub', 'Sentry: There! That is her!', 2.6, true); RP.emit('callout', 'He has seen Nora: get between them');
    once(m, 'seen', function () { radio(m, 1.4, 'Radio: Stop him before he reaches her, or run, and take her with you.', 4, true); });
  }
  function grab(m, g) {
    var tl = m.tl, c = tl.nora; tl.after = null; tl.captor = g; g.mode = 'hold'; g.t = 0; g.path = null; c.mode = 'held'; c.alive = false; c.spot = c.lift = null; g.lift = null;   // (not alive: for as long as he has her no blow or bullet meant for him stops at her)
    m.own.caught++; tl.total = tl.clock = tl.called ? SHORT[RP.settings.difficulty] || SHORT.normal : RP.settings.difficulty === 'hard' ? HARD : CLOCK; if (RP.Goals.lose) RP.Goals.lose('safe');
    var P = G.player.pos, best = null, bs = -1e9; OUTS.forEach(function (o) { var d = flat(o, g.pos); if (d < 14 || d > 75) return; var s = flat(o, P) - d * 0.4; if (s > bs) { bs = s; best = o; } }); g.to = best;
    RP.Audio.ui('alert'); RP.HUD.objective('Free Nora', 'Stop the man who has her: from behind, with your fists, or any way you like.'); say('Nora: Let go! I have not finished the wages!', 3); once(m, 'held', function () { radio(m, 2.6, 'Radio: They have her. He is walking her to a car. Stop him.', 4, true); });
    g.sent = g.deaf = false;
  }
  function free(m) {
    var tl = m.tl, c = tl.nora; tl.captor = null; c.alive = true; c.mode = 'come'; c.pos.y = floor(c.pos.x, c.pos.z, c.pos.y); c.path = null; c.stuckT = 0; tl.trail.length = 0; tl.meter = 0; tl.safe = G.time + 6; progress(m); restore(m); RP.Audio.ui('ok');
    say(m.own.caught > 1 ? 'Nora: Again. Thank you, again.' : 'Nora: Thank you. I shall put that down under sundries.', 3); RP.emit('callout', 'Nora is free');
  }
  function clockOut(m) {
    var tl = m.tl, c = tl.nora, g = tl.captor; m.own.lost++; if (tl.called && m.step === 5) { tl.clock = 0; return RP.Run.lose('They have taken Nora', 'Their boat was close, and she is on it. Stop the man with the lamp before he is done, or be quick to whoever takes her.'); } if (m.own.lost >= LOST) { tl.clock = 0; return RP.Run.lose('They have taken Nora', 'She was led away twice. The line under the objective shows how long you have: go for the man who holds her.'); }
    tl.captor = null; unmark(g); g.mode = 'post'; g.stagger = 2.6; g.actor.playFull('stagger', { fade: 0.05 }); g.path = null; c.alive = true; c.path = null; c.stuckT = 0; c.mode = 'hide'; tl.safe = G.time + 14; tl.meter = 0;
    c.hide = nook(g.pos.x, g.pos.z, g.pos.y, 13, 26, { rise: 6, near: 0, score: function (x, z) { return Math.random() * 2; } }) || nook(c.pos.x, c.pos.z, c.pos.y, 3, 10) || V(c.pos.x, c.pos.z, c.pos.y); progress(m);
    RP.HUD.objective('Go to Nora', 'She has slipped away from him and is hiding at the marker.'); say('Radio: She has trodden on his foot and run. She is hiding: go to the marker. It will not work twice.', 5.5);
  }
  // how sure anybody is, of her
  function watch(m, dt) {
    var tl = m.tl, c = tl.nora, up = c.mode === 'come' || c.mode === 'wait' || c.mode === 'fetch' || c.mode === 'lock'; tl.rise = false;
    G.guards.forEach(function (g) { if (g.seeks && !g.plain && !g.brain && g.alive && !g.down && RP.Alert.level === 0 && (g.state === 'idle' || g.state === 'patrol') && !loud(g)) hunter(m, g, 'post'); });
    if (tl.captor) { if (!tl.captor.alive || tl.captor.down || tl.captor.state === 'combat' || tl.captor.stagger > 0) { var g0 = tl.captor; drop(m, g0); if (tl.captor) free(m); } else if ((tl.clock -= dt) <= 0) clockOut(m); return; }
    if (tl.after && (!tl.after.alive || tl.after.down || !tl.after.brain || tl.after.state === 'combat')) { var g1 = tl.after; tl.after = null; tl.meter = 0; drop(m, g1); progress(m); }
    if (!up || tl.after) { if (!tl.after) tl.meter = Math.max(0, tl.meter - dt * 0.2); tl.spied = null; return; }
    if ((tl.eT -= dt) <= 0) {
      tl.eT = 0.1; tl.spy = 0; tl.spied = null; c.vis = c.low ? 0.6 : 1; c.stealth = c.low; c.aiming = c.fireHeld = false;
      G.guards.forEach(function (g) { if (!calm(g) || g.mode === 'lamp' || g.blind > G.time || loud(g) || far(g.pos, c.pos) > 20 || Math.abs(g.pos.y - c.pos.y) > 6) return; var k = RP.AI.sight(g, c); if (k > tl.spy) { tl.spy = k; tl.spied = g; } });
      if (G.time < tl.safe) { tl.spy = 0; tl.spied = null; }
    }
    if (tl.spied) { tl.meter = Math.min(1, tl.meter + (0.16 + tl.spy * 0.95) * dt); tl.rise = true; if (tl.meter >= 1) spotted(m, tl.spied); } else tl.meter = Math.max(0, tl.meter - dt * 0.16);
    // in a fight one of them may go for her, if you leave her on her own
    if (RP.Alert.level > 0 && RP.AI.squad.on) {
      tl.fight = (tl.fight || 0) + dt; if (tl.fight > 14 && far(c.pos, G.player.pos) > 6.5) { var b = null, bd = 26; G.guards.forEach(function (g) { var d = far(g.pos, c.pos); if (g.alive && !g.down && !g.ty.stay && !(g.stagger > 0) && d < bd && far(g.pos, G.player.pos) > 7 && W.los(g.pos.x, g.pos.y + 1.6, g.pos.z, c.pos.x, c.pos.y + 1.2, c.pos.z)) { bd = d; b = g; } }); tl.fight = b ? -8 : 11; if (b) { b.seeks = false; b.deaf = true; spotted(m, b); } }
    } else tl.fight = Math.min(tl.fight || 0, 8);
  }

  // ------------------------------------------------------------------ no standing about
  function progress(m) { m.tl.slack = 0; m.tl.idle = 0; m.tl.best = 1e9; }
  function press(m, dt) {
    var tl = m.tl, c = tl.nora, P = G.player.pos; if (tl.captor || tl.after || m.losing) return;
    var d = G.objPos ? far(G.objPos, P) : 0; if (d < tl.best - 5) { tl.best = d; if (tl.slack > 0) { tl.slack = 0; tl.idle = 0; } } tl.slack += dt; tl.idle += dt;
    if (tl.idle > END) return RP.Run.lose('The launch could not wait', 'Keep Nora moving. The marker shows where to.');
    if (tl.slack > PATIENCE - 25) once(m, 'hurry' + m.step, function () { RP.emit('sub', 'Radio: They are going from door to door. Do not stay in one place.', 4, true); });
    if (tl.slack > PATIENCE && (c.mode === 'come' || c.mode === 'wait' || c.mode === 'hide')) {
      tl.slack = PATIENCE - 8; if (c.mode === 'hide') { c.mode = 'wait'; c.spot = null; restore(m); } if (send(m)) tl.slack = PATIENCE - 40;
    }
  }

  // ------------------------------------------------------------------ the launch
  function launch(r) { var b = null, bd = r || 1e9; RP.Vehicles.list.forEach(function (v) { if (!v.ty.water || v.dead) return; var d = flat(v.pos, G.player.pos); if (d < bd) { bd = d; b = v; } }); return b; }
  // out of it again: there is nothing to do in the launch without her. By the usual way, or back where you last stood if that finds no room
  function ashore(m, v) {
    var p = G.player, q = m.tl.foot; v.v = 0; if (G.time < p.busyT || p.st < 0.3) return; if (m.own.way === 'harbour') RP.Vehicles.exit(p); if (!p.vehicle || !q) return;   // (off the beach there is no quay to climb)
    v.driver = p.vehicle = null; v.box.see = false; p.actor.stopFull(0.2); RP.Player.setState(p, 'move'); p.pos.copy(q); p.fallStart = q.y; p.vel.set(0, 0, 0); p.yaw = Math.atan2(v.pos.x - q.x, v.pos.z - q.z);
  }
  function board(m, dt) {
    var tl = m.tl, c = tl.nora, v = tl.boat && !tl.boat.dead ? tl.boat : launch(16); tl.berth = null; if (c.mode === 'aboard') return; if (v && far(c.pos, G.player.pos) < 14 && flat(c.pos, v.pos) < 15) tl.berth = v;
    if (v && !tl.open) { if (G.player.vehicle === v) { ashore(m, v); if (!(G.time < tl.chainT)) { tl.chainT = G.time + 6; RP.emit('sub', 'Radio: It is on its chain. Let Nora see to the lock.', 4, true); } } if (tl.berth && !tl.after && (c.mode === 'come' || c.mode === 'wait') && flat(c.pos, shore(v, c)) < 0.9) { c.mode = 'lock'; tl.lockAt = v; c.path = null; once(m, 'lock', function () { say('Nora: A chain, and a lock with four figures. Give me a minute. I am good with figures.', 4); radio(m, 4.2, 'Radio: They have seen the launch. Keep them off her until it opens.', 4, true); }); aim(m, 'Keep them away from Nora', 'She is opening the lock on the launch. Stop anybody who comes for her.'); } return; }
    if (v && G.player.vehicle === v && (c.mode === 'held' || c.mode === 'hide')) ashore(m, v);
    if (!v || c.mode !== 'come' && c.mode !== 'wait' || tl.after && (G.player.vehicle !== v || far(tl.after.pos, c.pos) < 3)) return;   // (with you at the wheel she jumps, whoever is behind her)
    var by = flat(c.pos, v.pos), sh = shore(v, c); tl.byT = by < 5.2 ? (tl.byT || 0) + dt : 0;   // (from the edge; from where she is if she can't get there)
    if (by < 5.2 && (by < 2.6 || flat(c.pos, sh) < 0.7 || tl.byT > 3) && Math.abs(v.v) < 1.5 && Math.abs(c.pos.y - v.pos.y) < 4 && far(c.pos, G.player.pos) < 9) { tl.boat = v; c.mode = 'hop'; c.ko = true; c.lift = null; c.t = RP.Aboard.enter(c.actor, v, c.pos, -1); if (c.actor.way) c.actor.way.seat = -1; say('Nora: After six years of paperwork. Mind your feet.', 2.6); }
  }
  // four figures, one after another. It stops while she is chased or held, and goes on from where it was
  function lock(m, c, dt) {
    var tl = m.tl, v = tl.lockAt && !tl.lockAt.dead ? tl.lockAt : tl.berth || launch(20); if (!v || tl.after)   /* (her launch, however far you are: you go after the man with the lamp) */ { c.mode = 'come'; c.path = null; return; } halt(c, dt); c.low = true; look(c, v.pos, dt); aside(c, G.player, dt); tl.lock = (tl.lock || 0) + dt; tl.slack = tl.idle = 0;
    tl.sent = tl.sent || 0; if (tl.sent < COMERS.length && tl.lock > COMERS[tl.sent] && send(m)) tl.sent++; tl.lamps = tl.lamps || 0; if (tl.lamps < LAMPS.length && tl.lock > LAMPS[tl.lamps] && !tl.lampMan && lampMan(m)) tl.lamps++;
    if (tl.lock > LOCK * 0.5) once(m, 'half', function () { say('Nora: Two of them. The third is sticking.', 2.4); });
    if (tl.lock > LOCK) { tl.open = true; c.mode = 'come'; c.path = null; RP.Audio.ui('ok'); say('Nora: Open. It was his birthday. It is always his birthday.', 3.4); aim(m, 'Get Nora aboard the launch', m.def.steps[5].sub); }
  }
  // the man with the lamp: where he will stand (some way from her, with nothing over him), and what it costs to let him finish
  function lampMan(m) {
    var tl = m.tl, c = tl.nora, at = RP.AI.wayIn({ x: c.pos.x, z: c.pos.z, y: c.pos.y }, G.player) || nook(c.pos.x, c.pos.z, c.pos.y, 20, 40, { unseen: true, near: -0.05, rise: 4 }); if (!at) return false;
    var to = nook(c.pos.x, c.pos.z, c.pos.y, 12, 20, { near: 0, rise: 4, walk: 26, score: function (x, z) { return -0.2 * Math.hypot(x - at.x, z - at.z); } }) || at;
    var g = RP.AI.spawnGuard('sentry', at, { weapon: 'corsa' }); g.no = null; g.ty = Object.assign({}, g.ty, WATCH); g.home = V(to.x, to.z, to.y); g.lt = 0; if (RP.Warm) RP.Warm(g); hunter(m, g, 'lamp'); g.to = to; tl.lampMan = g; tl.sigN = tl.sig = SIGNAL[RP.settings.difficulty] || SIGNAL.normal;
    if (!tl.lamp) { tl.lamp = thing('lamp', 0.16, 0.22, 0.16, '#ffe9a8', true); RP.R.scene.add(tl.lamp); }
    once(m, 'lamp1', function () { RP.emit('sub', 'Radio: One of them has a lamp. If he signals to their boat, more of them will come. Leave Nora at the lock and stop him.', 5.5, true); }); return true;
  }
  function lamp(m, dt) {
    var tl = m.tl, g = tl.lampMan; if (tl.ashore && tl.ashore.length && G.time > tl.ashore[0] && m.step === 5 && (tl.ashore.length % 2 ? send(m, true) : gunmen(m))) tl.ashore.shift(); if (!g) return; var on = g.alive && !g.down && g.brain && g.mode === 'lamp' && !(g.stagger > 0);
    if (!on) { tl.lampMan = null; tl.lamp.visible = false; unmark(g); if (!m.losing) RP.emit('callout', 'No signal: well done'); return; }
    var s = Math.sin(g.yaw), k = Math.cos(g.yaw); tl.lamp.visible = !!g.lit && (G.time * 1.6) % 1 < 0.6; tl.lamp.position.set(g.pos.x + s * 0.42, g.pos.y + 1.45, g.pos.z + k * 0.42);
    if (g.lit && (tl.sig -= dt) <= 0) { tl.sig = 0; tl.called = (tl.called || 0) + 1; m.tip = 'Tip: stop the man with the lamp before he is done. Every signal brings more of them.'; g.mode = 'post'; g.lit = false; tl.lampMan = null; tl.lamp.visible = false; unmark(g); tl.ashore = (tl.ashore || []).slice(tl.ashore && tl.ashore.length % 2).concat(LANDED.map(function (t) { return G.time + t; })); RP.Audio.ui('alert'); RP.emit('callout', 'He has signalled: more of them are coming'); RP.emit('sub', tl.did.lamp2 ? 'Radio: Another signal, and more of them.' : 'Radio: Their boat has seen the lamp and put men ashore, some for you and one for Nora. Next time, stop him before he is done.', 5.5, true); tl.did.lamp2 = 1; }
  }
  // the first from the boat (two of them, one on Easy, and one more after a second signal) have no eyes for her: they come for you, shooting, so that the last can take her
  function gunmen(m) { var c = m.tl.nora, L = { easy: ['sentry', 'sentry'], hard: ['shotgunner', 'elite', 'elite'] }[RP.settings.difficulty] || ['shotgunner', 'enforcer', 'enforcer']; for (var i = 0; i < L.length - (m.tl.called > 1 ? 0 : 1); i++) { var g = RP.AI.arrive(L[i], { x: c.pos.x, z: c.pos.z, y: c.pos.y }); g.no = null; if (RP.Warm) RP.Warm(g); } return true; }
  // somebody comes straight for her, from out of sight
  function send(m, close) {   // (close: off their boat, so from nearer by)
    var c = m.tl.nora, at = close && nook(c.pos.x, c.pos.z, c.pos.y, 13, 20, { unseen: true, near: 0, rise: 4, walk: 30 }) || RP.AI.wayIn({ x: c.pos.x, z: c.pos.z, y: c.pos.y }, G.player) || nook(c.pos.x, c.pos.z, c.pos.y, 20, 40, { unseen: true, near: -0.05, rise: 4 }); if (!at) return false;
    var g = RP.AI.spawnGuard('sentry', at, { weapon: 'corsa' }); g.no = null; g.ty = Object.assign({}, g.ty, WATCH); g.home = V(at.x, at.z, at.y); g.lt = 0; if (RP.Warm) RP.Warm(g); hunter(m, g, 'post'); g.sent = true; spotted(m, g); return true;
  }
  // (the seat height is where the hips are, and the sitting clip's hips are that much above its root; feet forward, as at the wheel)
  function legs(v, a) { var b = a.bones, K = RP.Chars.ikPole, s = v.ty.seat; if (!K || !b.foot_l) return; a.root.updateMatrixWorld(true); ['l', 'r'].forEach(function (d, i) { _s.set(-s[0] + (i ? -0.1 : 0.12), 0.36, s[2] + 0.74).applyQuaternion(v.g.quaternion).add(v.g.position); b['thigh_' + d].getWorldPosition(_v).add(new T.Vector3(0, 1, 0.6).applyQuaternion(v.g.quaternion)); K(b['thigh_' + d], b['calf_' + d], b['foot_' + d], _s, _v, 1); }); }
  function seat(v, out) { var s = v.ty.seat; return out.set(-s[0], s[1] - 0.655, s[2]).applyQuaternion(v.g.quaternion).add(v.g.position); }
  // (how she gets in is aboard.js's, like everybody; here only the time it takes)
  function hop(m, c, dt) {
    c.ko = true; c.speed = 0; if ((c.t -= dt) > 0) return; c.mode = 'aboard'; c.alive = false; if (!c.actor.way) c.actor.playFull('sitIdle', { fade: 0.2, loop: true, hold: true });   // (not alive: a passenger, nobody walks into her or aims at her)
  }

  // ------------------------------------------------------------------ on the screen: where she is and what she is doing, and the names of the two ways
  var TAGS = null, RECTS = ['objective', 'tail', 'clock', 'alert', 'minimap', 'br', 'subs', 'prompt', 'callout', 'card', 'speed', 'objMark', 'tWheel', 'tUse', 'tPause', 'stealthTag'];
  function tag(k) {
    if (!TAGS) TAGS = {};   // (their looks: .dtag in index.html)
    if (!TAGS[k]) { var e = document.createElement('div'); e.className = 'dtag'; e.id = 'dtag-' + k; e.innerHTML = '<i></i><b></b><span></span>'; document.getElementById('hud').appendChild(e); TAGS[k] = e; }
    return TAGS[k];
  }
  function hideTags() { if (TAGS) for (var k in TAGS) TAGS[k].classList.remove('on'); }
  function rects(tl) {
    var now = performance.now(); if (tl.rects && now - tl.rectT < 250 && Math.abs(G.time - tl.rectG) < 0.25) return tl.rects; tl.rectT = now; tl.rectG = G.time; tl.rects = [];
    RECTS.forEach(function (id) { var e = document.getElementById(id); if (!e) return; if (id === 'subs' || id === 'objective') { [].forEach.call(e.children, function (c) { put(c); }); } else put(e); }); function put(e) { var c = getComputedStyle(e); if (c.visibility === 'hidden' || +c.opacity < 0.05) return; var r = e.getBoundingClientRect(); if (r.width > 1 && r.height > 1) tl.rects.push([r.left - 4, r.top - 4, r.right + 4, r.bottom + 4]); }
    if (RP.touch) { var k = 250 * (parseFloat(getComputedStyle(document.body).getPropertyValue('--k')) || 1); tl.rects.push([innerWidth - k, innerHeight - k, innerWidth, innerHeight]); }
    return tl.rects;
  }
  function place(tl, k, x, y, z, name, text, bad, edge, taken) {
    var e = tag(k), cam = RP.R.camera, ui = RP.uiScale || 1, sw = innerWidth, sh = innerHeight, p = G.player; _v.set(x, y, z).applyMatrix4(cam.matrixWorldInverse); var behind = _v.z > -0.2, ox, oy;
    if (behind) { ox = _v.x * 1e4; oy = 1e4 * (Math.abs(_v.z) + 0.5); } else { _v.applyMatrix4(cam.projectionMatrix); ox = _v.x * 0.5 * sw; oy = -_v.y * 0.5 * sh; }
    if (e._n !== name) { e._n = name; e.children[1].textContent = name; } if (e._t !== text) { e._t = text; e.lastChild.textContent = text; e._w = 0; } if (!e._w) { e._w = e.offsetWidth * ui; e._h = e.offsetHeight * ui; }
    var w = e._w / 2 + 14, h = e._h / 2 + 8, hx = sw / 2 - w - 4, hy = sh / 2 - h - 4, off = behind || Math.abs(ox) > hx || Math.abs(oy) > hy; if (off) { if (!edge) { e.classList.remove('on'); return; } var q = Math.min(hx / Math.max(1e-3, Math.abs(ox)), hy / Math.max(1e-3, Math.abs(oy))); ox *= q; oy *= q; }
    var X = sw / 2 + ox, Y = sh / 2 + oy, R = rects(tl).concat(taken), n, i, hit = true;
    for (n = 0; n < 7 && hit; n++) { hit = false; for (i = 0; i < R.length; i++) { var r = R[i]; if (X + w < r[0] || X - w > r[2] || Y + h < r[1] || Y - h > r[3]) continue; hit = true;
      var up = Y + h - r[1], dn = r[3] - Y + h, lf = X + w - r[0], rt = r[2] - X + w; if (r[1] - 2 * h < 2) up = 1e9; if (r[3] + 2 * h > sh - 2) dn = 1e9; if (r[0] - 2 * w < 2) lf = 1e9; if (r[2] + 2 * w > sw - 2) rt = 1e9; var s = Math.min(up, dn, lf, rt); if (s > 1e8) continue; if (s === up) Y -= up + 1; else if (s === dn) Y += dn + 1; else if (s === lf) X -= lf + 1; else X += rt + 1; } }
    // pushed to and fro between two of them: the nearest gap
    if (hit) for (n = 1; n < 60 && hit; n++) { var q1 = 14 + 3.2 * n, a1 = n * 2.4, X1 = sw / 2 + ox + Math.cos(a1) * q1 * 1.3, Y1 = sh / 2 + oy + Math.sin(a1) * q1; if (X1 - w < 2 || X1 + w > sw - 2 || Y1 - h < 2 || Y1 + h > sh - 2) continue; hit = R.some(function (r) { return !(X1 + w < r[0] || X1 - w > r[2] || Y1 + h < r[1] || Y1 - h > r[3]); }); if (!hit) { X = X1; Y = Y1; } }
    e.style.transform = 'translate(' + ((X - e._w / 2) / ui).toFixed(1) + 'px,' + ((Y - e._h / 2) / ui).toFixed(1) + 'px)'; var a = Math.atan2(oy, ox); e.style.setProperty('--r', a.toFixed(2) + 'rad'); e.style.setProperty('--e', (Math.min(e._w / 2 / Math.max(0.05, Math.abs(Math.cos(a))), e._h / 2 / Math.max(0.05, Math.abs(Math.sin(a)))) / ui + 2).toFixed(0) + 'px');
    e.classList.toggle('edge', off); e.classList.toggle('bad', !!bad); e.classList.toggle('dim', !bad && !off && Math.hypot(ox, oy) < 26); e.classList.toggle('on', !hit); if (!hit) taken.push([X - w, Y - h, X + w, Y + h]);
  }
  function tags(m) {   // each drawn frame
    var tl = m.tl, c = tl.nora, p = G.player; if (!p || !p.alive || G.over || RP.Cam.scoped || RP.HUD.cardT > 0 || m.step < 1 || tl.bye != null) return hideTags();
    var taken = [], d = far(c.pos, p.pos), k = c.mode, t = k === 'held' ? RP.t('Caught · {n} s', { n: Math.ceil(tl.clock) }) : tl.after ? 'Seen!' : k === 'hide' ? 'Hiding' : k === 'fetch' ? 'Getting her book' : k === 'lock' ? RP.t('At the lock · {n} s', { n: Math.max(1, Math.ceil(LOCK - (tl.lock || 0))) }) : k === 'wait' ? 'Waiting' : tl.hang ? 'Hanging back' : 'Coming';
    if (k === 'hop' || k === 'aboard' || k === 'in') tag('nora').classList.remove('on'); else { c.actor.head(_v); place(tl, 'nora', _v.x, _v.y + 0.42, _v.z, RP.t('Nora') + ' · ', RP.t(t) + (d > 12 ? ' · ' + Math.round(d) + ' m' : ''), k === 'held' || !!tl.after, d > 4 || k === 'held' || !!tl.after, taken); }
    var two = m.step === 2; [['up', 30, 8.6, -2.6, 'Back stairs', 'longer and quiet'], ['sea', 0.5, 7.6, -4.4, 'Harbour', 'short and guarded']].forEach(function (q) { if (two) place(tl, q[0], q[1], q[2], q[3], RP.t(q[4]) + ': ', RP.t(q[5]), false, true, taken); else if (TAGS && TAGS[q[0]]) TAGS[q[0]].classList.remove('on'); });
    var lm = tl.lampMan; if (lm) place(tl, 'lamp', lm.pos.x, lm.pos.y + 2.1, lm.pos.z, RP.t('Lamp') + ' · ', lm.lit ? Math.ceil(tl.sig) + ' s' : Math.round(far(lm.pos, p.pos)) + ' m', true, true, taken); else if (TAGS && TAGS.lamp) TAGS.lamp.classList.remove('on');
    var bk = m.step > 1 && m.step < 5 && !m.own.book && flat(p.pos, BOOK) < 75; if (bk) place(tl, 'book', BOOK.x, 6.4, BOOK.z, RP.t('Account book') + ' · ', Math.round(flat(p.pos, BOOK)) + ' m', false, false, taken); else if (TAGS && TAGS.book) TAGS.book.classList.remove('on');
  }

  // ------------------------------------------------------------------ things: her book, and the door that opens
  var GEO = {};
  function geo(k, x, y, z) { return GEO[k] || (GEO[k] = new T.BoxGeometry(x, y, z)); }
  function thing(k, x, y, z, col, lit) { var m = new T.Mesh(geo(k, x, y, z), lit ? new T.MeshBasicMaterial({ color: RP.col(col) }) : new T.MeshLambertMaterial({ color: RP.col(col) })); m.userData.is = 'door'; return m; }
  function toss(o) { if (!o) return; if (o.parent) o.parent.remove(o); o.traverse(function (x) { if (x.material && !x.userData.kept) x.material.dispose(); }); }

  // ------------------------------------------------------------------ the mission
  function fresh() { return { way: '', caught: 0, lost: 0, book: false, down: [] }; }
  function good(k) {
    var o = fresh(), n = function (v) { return typeof v === 'number' && isFinite(v) && v > 0 ? Math.min(9, Math.floor(v)) : 0; }; if (!k || typeof k !== 'object') return o;
    o.way = k.way === 'high' || k.way === 'harbour' ? k.way : ''; o.caught = n(k.caught); o.lost = Math.min(LOST - 1, n(k.lost)); o.book = k.book === true; if (Array.isArray(k.down)) o.down = k.down.filter(function (s) { return typeof s === 'string'; }).slice(0, 30); return o;
  }
  function people(m, way) {   // the men of a way: placed before you can see where they stand, or let in from out of sight
    var tl = m.tl; if (tl.put[way]) return; tl.put[way] = true; DEF.shooters = way === 'harbour' ? 1 : 2;   // (a fight with somebody to look after: one of them fires at a time)
    if (way === 'high') return MEN.high.forEach(function (q) { man(m, q); });
    HARBOUR.forEach(function (q) { if (m.own.down.indexOf(q[0]) >= 0) return; var y = q[4], g = RP.AI.spawnGuard(q[1], { x: q[2], z: q[3], y: y, yaw: q[5] }, { holds: q[2] > 18 }); g.id = q[0]; g.no = null; tl.men[q[0]] = g; });
  }
  function beach(m) { var tl = m.tl; if (tl.brought) return; tl.brought = RP.Vehicles.spawn('boat', BEACH[0], BEACH[1], BEACH[2]); }
  var AT = [V(-22, 15), V(33.5, 13.4), V(24, -4.4), V(24, -4.4), null, null, null];
  function setup(m) {
    DEF.shooters = 2;
    var S = m.step, k = m.own = good(m.own), P = G.player, c; if (S > 2 && !k.way) k.way = 'high';
    var tl = m.tl = { did: {}, men: {}, put: {}, trail: [], meter: 0, spy: 0, eT: 0, safe: S ? G.time + 4 : 0, slack: 0, idle: 0, best: 1e9, jumps: 0, line: '', good: true, wi: 0, boat: null };
    if (S && !RP.Run.cpPos) { var q = AT[S]; if (!q) { var L = WAYS[k.way][Math.min(S, 5) - 4]; q = L[L.length - 1]; } if (S === 6) q = k.way === 'high' ? V(-14.5, 34, 0.5) : V(33, 50, 2.2); P.pos.set(q.x, floor(q.x, q.z, q.y), q.z); RP.Cam.reset(P); }
    var at = RP.Run.cpPos && S ? RP.Run.cpPos : P.pos;
    c = tl.nora = RP.AI.spawnCiv(V(DOOR.x, DOOR.z - 0.9, DOOR.y), { kind: 'guest', body: 'civf1', tint: '#e9dcc3', wander: 0 }); c.name = 'Nora'; c.mode = 'in'; c.away = true;
    c.scare = function () {}; c.takeDamage = function () {}; c.brain = function (o, dt) { nora(m, c, dt); };
    var a = c.actor, up = a.update, dr = a.drive; a.drive = function (s) { s.stealth = c.low ? 1 : 0; if (c.mode === 'aboard') s.speed = 0; return dr.call(a, s); };
    a.update = function (dt) { var v = tl.boat; var sits = c.mode === 'aboard' && v && !a.way; if (sits) { seat(v, a.root.position); a.root.quaternion.copy(v.g.quaternion); } up.call(a, dt); if (sits) legs(v, a); if (tl.held.visible && a.bones.hand_l) { a.root.updateMatrixWorld(true); a.root.worldToLocal(a.bones.hand_l.getWorldPosition(_v)); tl.held.position.set(_v.x, _v.y - 0.04, _v.z + 0.04); } if (G.mission === m) tags(m); };
    if (S) { c.away = false; c.mode = 'come'; var s = nook(at.x, at.z, at.y, 1.5, 4) || V(at.x, at.z, at.y); c.pos.set(s.x, floor(s.x, s.z, s.y), s.z); }
    // her book, in the court below the cathedral stairs; and under her arm once she has it
    tl.mesh = RP.Items.book('accounts'); tl.mesh.userData.is = 'door'; tl.mesh.position.set(25.45, floor(25.2, -34.7, 5) + 0.03, -34.7); tl.mesh.rotation.y = 0.5; tl.mesh.visible = !k.book; RP.R.scene.add(tl.mesh);
    tl.held = RP.Items.book('accounts'); tl.held.userData.is = 'door'; tl.held.quaternion.set(0.5, 0.5, -0.5, 0.5); tl.held.visible = k.book; a.root.add(tl.held);
    MEN.first.forEach(function (q, i) { if (S < 3 || i === 1) man(m, q); }); if (S === 2) ['front1', 'front2'].forEach(function (id, i) { var g = tl.men[id]; if (g) { g.pos.set(33 - i * 5, floor(33 - i * 5, 12.4, 3), 12.4); sweep(m, i, true); } });
    if (S > 2) { people(m, k.way); if (k.way === 'high') beach(m); }
    [[-9, -21, 0.4], [-8, -20.4, -2.4], [4, -31, 2], [4.8, -31.8, -1.1]].forEach(function (f, i) { var o = RP.AI.spawnCiv({ x: f[0], z: f[1], yaw: f[2] }, { kind: 'guest', body: ['civm1', 'civf2', 'civm3', 'civm1'][i], wander: 0, talk: true }); tl.last = o; });
    RP.Run.pickup('health', 5.6, 12.6, 2.6); RP.Run.pickup('armour', -3.6, 11.4, 2.6); RP.Run.pickup('health', 24, 22.6, 2.2); RP.Run.pickup('ammo', 17.5, 21, 2.2); RP.Run.pickup('armour', -9.5, 11.6, 2.6);
  }
  function sweep(m, i, late) { var g = m.tl.men['front' + (i + 1)]; if (!g || !g.brain) return; g.mode = 'sweep'; g.wi = 0; g.rest = i * 1.4; g.way = (late ? [] : [V(-20 + i, 13 + i * 1.4), V(4, 17 + i * 1.4), V(32 - i * 2.4, 13.4 + i)]).concat([{ x: 34 - i * 5, z: 12.6, rest: 9 + i * 3 }, { x: 27, z: 9.5 + i, rest: 5 }, V(6 + i * 6, 14), V(33, 13)]); if (!late) g.way.forEach(function (w) { w.v = 1.9; }); }
  // the next point of this part of the way not yet passed; true at the last of them, with her
  function leg(m, L) {
    var tl = m.tl, P = G.player.pos; if (tl.legOf !== L) { tl.legOf = L; tl.wi = 0; }
    while (tl.wi < L.length - 1) { var a = L[tl.wi], b = L[tl.wi + 1]; if (flat(P, a) < 6.5 && Math.abs(P.y - a.y) < 3 || flat(P, b) < flat(a, b) - 2 && Math.abs(P.y - b.y) < 4) { tl.wi++; tl.best = 1e9; } else break; }
    var q = L[tl.wi]; if (!tl.captor && tl.nora.mode !== 'hide') G.objPos = (G.objPos || new T.Vector3()).set(q.x, q.y, q.z);
    return tl.wi === L.length - 1 && flat(P, q) < 5.5 && Math.abs(P.y - q.y) < 3;
  }
  function restore(m) { var s = m.def.steps[m.step], o = m.tl.said; if (s) RP.HUD.objective(o ? o[0] : s.text, o ? o[1] : s.sub); }
  function aim(m, text, sub) { m.tl.said = [text, sub]; RP.HUD.objective(text, sub); }
  // what every step after the door does
  // townspeople who ran from a fight used to stop for good in the mouth of a lane: they go home afterwards, and nobody stays in your way
  function clearWay(dt) {
    var p = G.player; G.civilians.forEach(function (o) {
      if (o.brain || !o.alive || o.state === 'flee' || o.state === 'duck' || !o.home) return; var off = flat(o.pos, o.home) > 3; if (!off && !(o.nigh > 0)) return;
      o.nigh = off && far(o.pos, p.pos) < 1.4 ? (o.nigh || 0) + dt : 0; if (o.nigh > 1.5) { o.nigh = o.fear = 0; o.scare(p.pos, 4); return; }
      if (o.state === 'idle' && !o.path && (o.homeT = (o.homeT || 0) - dt) <= 0) { o.homeT = 4; o.path = W.path(o.pos.x, o.pos.z, o.home.x, o.home.z, 4000, o.pos.y); o.pathI = o.path && o.path.snapped ? 0 : 1; }
    });
  }
  function run(m, dt) {
    var tl = m.tl, c = tl.nora, p = G.player; RP.Alert.prog = Math.min(RP.Alert.prog, 4.9);   // (never the top alert: a helicopter over a quay is no place for her)
    watch(m, dt); lamp(m, dt); press(m, dt); clearWay(dt); if (m.losing) return; if (p.state === 'move' && p.onGround && !p.vehicle && p.pos.y > 0.2) (tl.foot = tl.foot || new T.Vector3()).copy(p.pos);
    if (c.mode === 'held' || c.mode === 'hide') G.objPos = (G.objPos || new T.Vector3()).copy(c.mode === 'held' ? c.pos : c.hide);
    // the book: she goes for it herself once you bring her near and nobody looks
    if (!m.own.book && m.step > 1 && m.step < 6 && (c.mode === 'come' || c.mode === 'wait') && !tl.after && flat(c.pos, BOOK) < 7 && Math.abs(c.pos.y - BOOK.y) < 2 && far(p.pos, c.pos) < 14 && !eyed(BOOK.x, BOOK.y, BOOK.z)) { c.mode = 'fetch'; c.path = null; c.stuckT = 0; c.took = 0; say('Nora: That is the pot. One moment.', 2.4); }
    // one press: wait, or come
    if ((c.mode === 'come' || c.mode === 'wait') && !p.vehicle) { if (!tl.cmd || tl.cmd.w !== c.mode) tl.cmd = { w: c.mode, label: c.mode === 'wait' ? 'Nora, come' : 'Nora, wait here', p: p.pos, r: 99, fn: function () { command(m); } }; tl.cmd.p = p.pos; RP.Run.interact = tl.cmd; } else RP.Run.interact = null;
    // the line under the objective
    var t, ok = false, k = c.mode, d = Math.round(far(c.pos, p.pos)); tl.eye = tl.after || tl.spied || k === 'held' ? 2 : tl.hang ? 1 : 0;
    if (tl.lampMan && tl.lampMan.lit && k !== 'held') { t = RP.t('He is signalling: {n} s', { n: Math.ceil(tl.sig) }); tl.eye = 2; } else if (k === 'held') t = RP.t('Time to free Nora: {n} s', { n: Math.ceil(tl.clock) }); else if (k === 'hide') t = 'Nora is hiding at the marker'; else if (tl.after) t = 'He is after Nora: stop him'; else if (tl.spied) t = 'Somebody can see Nora'; else if (tl.hang) t = 'Nora is hanging back: he would see her'; else if (k === 'fetch') { t = 'Nora is getting her book'; ok = true; } else if (k === 'lock') { t = RP.t('Nora is opening the lock: {n} s', { n: Math.max(1, Math.ceil(LOCK - (tl.lock || 0))) }); ok = true; }
    else if (p.vehicle && !p.vehicle.ty.water) t = 'Nora will not get into a car'; else if (k === 'wait') { t = RP.t('Nora is waiting · {n} m', { n: d }); ok = true; } else if (c.gap > 16 && k === 'come') t = RP.t('Nora is behind you · {n} m', { n: d }); else { t = k === 'aboard' ? 'Nora is aboard' : tl.berth && flat(c.pos, tl.berth.pos) < 6 ? 'Nora is at the launch' : 'Nora is with you'; ok = true; }
    tl.line = t; tl.good = ok;
  }
  function keep(m) { m.own.down = m.own.down.concat(Object.keys(m.tl.men).filter(function (id) { return !m.tl.men[id].alive && m.own.down.indexOf(id) < 0; })); }

  // ------------------------------------------------------------------ the last scene
  function sea(m, dt) {
    var tl = m.tl, p = G.player, c = tl.nora, v = tl.boat; tl.t = (tl.t || 0) + dt; tl.line = ''; RP.Run.interact = null;
    if (tl.bye != null) { tl.bye -= dt; return tl.bye <= 0; }
    if (!v || v.dead) { RP.Run.lose('Launch wrecked', 'Ease off near the rocks, the piers and the other boats.'); return false; }
    if (p.vehicle !== v) { G.objPos = (G.objPos || new T.Vector3()).set(v.pos.x, v.pos.y, v.pos.z); tl.off = (tl.off || 0) + dt; if (tl.off > 40) RP.Run.lose('The launch could not wait', 'Take the wheel, and get her out to sea.'); return false; } tl.off = 0;
    var out = p.pos.z > 74; if (!out && tl.t > 26) once(m, 'go', function () { RP.emit('sub', 'Radio: The marker is out past the breakwater. Whenever you are ready.', 4, true); }); if (!out && tl.t > 90) { RP.Run.lose('The launch could not wait', 'They have closed the harbour. Take her straight out to sea.'); return false; }
    var L = tl.sea || (tl.sea = flat(SEA.high[0], v.pos) < flat(SEA.harbour[0], v.pos) ? SEA.high : SEA.harbour); tl.si = tl.si || 0; while (tl.si < 2 && (flat(p.pos, L[tl.si]) < 15 || p.pos.z > L[tl.si].z + 8)) tl.si++; var q = L[tl.si]; if (!tl.there && flat(p.pos, L[2]) < 22) { tl.there = true; aim(m, 'Let her drift', 'Look back at the town.'); } if (tl.there) G.objPos = null; else G.objPos = (G.objPos || new T.Vector3()).set(q.x, q.y, q.z);
    if (p.pos.z > 48) { tl.talk = (tl.talk || 0) - dt; if (tl.talk <= 0) { var K = TALK(m), i = tl.n = tl.n || 0; if (i < K.length) { RP.emit('sub', K[i], 4.6, true); tl.n++; tl.talk = 4.4; } else if (p.pos.z > 84) { tl.bye = 2.2; G.objPos = null; } } }
    return false;
  }
  function TALK(m) {
    return ['Nora: Six years I looked at this water through a window. It is bigger from here.', 'Radio: Good evening, Nora. We have only ever met in green ink.', 'Nora: You sound taller in writing.',
      'Radio: A ledger, a square, a fast car, a man in a straw hat. It was all to get you as far as this boat.',
      m.own.book ? 'Nora: Then you had better have this. Every payment, every name, and I never blotted a page.' : 'Nora: My book is still in its flower pot. No matter. I know every line of it.',
      'Radio: By breakfast nobody will be answering the telephone at Halcyon.', 'Nora: And what do I do at breakfast?', 'Radio: Whatever you like. That was rather the point.', 'Nora: Then slow down a little, please. I want to see the lights come on.'];
  }

  var DEF = {
    id: 'door', num: 5, title: 'The Blue Door', where: 'Amalfi · that evening',
    blurb: 'Halcyon has found out the Bureau\'s accountant. Knock at the blue door tonight and bring her out. They are looking for her, not for you.',
    tips: ['Tip: tell Nora to wait round a corner, deal with the man ahead, then call her.', 'Tip: if a man runs at Nora, any blow will stop him. If he has hold of her, it frees her.', 'Tip: a lookout sees only the way he faces. The small map shows which way that is.'],
    atmos: 'dusk', start: { x: -22, z: 15, y: 2.6, yaw: Math.PI / 2 }, alert: true, reinforce: [['sentry', 'sentry']], armour: 100, shooters: 2,
    loadout: { corsa: 60, tern: 210, frag: 2, smoke: 2, _start: 'fists', _throw: 'smoke' },
    setup: setup, clearView: function (m) { return m.step > 0 && m.step < 6 && !G.over; },   // (camera.js: an upright phone sees past your shoulder)
    clear: function () { var m = G.mission, tl = m && m.tl; hideTags(); if (!tl) return; [tl.mesh, tl.held, tl.lamp].forEach(toss); RP.TailBeats.clear(tl); if (TAGS) { for (var k in TAGS) TAGS[k].remove(); TAGS = null; } },
    steps: [
      { text: 'Knock at the blue door', sub: { keys: 'On the seafront, by the fish shop. Press E there.', pad: 'On the seafront, by the fish shop. Press Y there.', touch: 'On the seafront, by the fish shop. Tap the button there.' }, at: V(36.5, 11.6, 3),
        enter: function (m) {
          G.guards.forEach(function (g) { g.no = null; }); if (m.step) return; radio(m, 1.5, 'Radio: That evening, then. The blue door on the seafront. She answers to Nora.', 4.5); radio(m, 6.5, 'Radio: Halcyon has people out looking for her. They do not care about you, as long as you keep your gun in your jacket.', 5);
          RP.Run.interactable('Knock', V(36.5, 11.6, 3), 2.2, function () { knock(m); });
        },
        check: function (m, dt) {
          var tl = m.tl, c = tl.nora; if (tl.knock != null) return opening(m, dt);
          tl.t0 = (tl.t0 || 0) + dt; if (tl.t0 > 45) once(m, 'late', function () { RP.emit('sub', 'Radio: They are at the end of the seafront already. Knock.', 4, true); }); if (tl.t0 > 45) once(m, 'come', function () { sweep(m, 0); sweep(m, 1); });
          if (tl.t0 > 95) RP.Run.lose('Too late', 'They reached the blue door before you did.'); return false;
        } },
      { text: 'Take Nora up the steps', sub: { keys: 'Press E and she waits. Press it again and she comes. A man watches the top.', pad: 'Press Y and she waits. Press it again and she comes. A man watches the top.', touch: 'Tap the button and she waits. Tap again and she comes. A man watches the top.' }, at: LANE, checkpoint: true,
        enter: function (m) {
          if (m.step !== 1) return; var tl = m.tl; tl.nora.away = false; sweep(m, 0); sweep(m, 1);
          say('Nora: You are late. Not the front: they are coming along it. The steps, on the left.', 4.5); radio(m, 5, 'Radio: She goes where you go. Tell her to wait, and she waits. Say come, and she comes.', 5, true);
        },
        check: function (m, dt) { run(m, dt); if (m.losing) return false; return flat(G.player.pos, LANE) < 5 && G.player.pos.y > 4 && along(m) && m.tl.nora.pos.z < 2; } },
      { text: 'Choose the way out', sub: 'Back stairs, right: longer, few men. Harbour, by the arch: short, a fight.', at: null, checkpoint: true,
        enter: function (m) {
          if (m.step !== 2) return; var tl = m.tl; radio(m, 0.5, 'Nora: Two ways. The back stairs, over the cathedral terrace and down to the beach. Or through the arch to the harbour, where they are.', 6, true);
          if (!m.own.book) radio(m, 7, 'Nora: And my account book. It is in a flower pot in the court below the cathedral stairs. It would be a pity.', 5, true);
        },
        check: function (m, dt) {
          run(m, dt); if (m.losing) return false; var p = G.player.pos, w = ''; if (p.x < 6 && p.z > -11 || p.z > 3) people(m, 'harbour'); if (p.x > 27.4 && p.y > 5) people(m, 'high');
          if (along(m)) { if (p.x > 31 && p.y > 6.5 && p.z < 0) w = 'high'; else if (p.z > 8 && p.x < 30 || p.z > -2.5 && Math.abs(p.x - 0.5) < 4) w = 'harbour'; } if (w) m.own.way = w; return !!w;
        } },
      { text: 'Take Nora across', sub: '', at: null, checkpoint: true,
        enter: function (m) {
          if (m.step !== 3) return; var hi = m.own.way === 'high'; people(m, m.own.way); if (hi) beach(m); progress(m); m.reinforce = hi ? [['sentry', 'sentry']] : [];
          if (hi) aim(m, 'Get Nora across the cathedral terrace', 'Behind the cathedral, or past its porch. One man each side: look first.'); else aim(m, 'Get Nora to the quay', 'They hold the seafront. Leave her in cover, clear the way, then call her.');
          radio(m, 0.6, hi ? 'Radio: The quiet way. The launch is coming round to the beach for you.' : 'Radio: The harbour it is. Leave her behind something solid before you start.', 4.5);
        },
        check: function (m, dt) { return part(m, dt, 0); } },
      { text: 'Get Nora down to the water', sub: '', at: null, checkpoint: true,
        enter: function (m) {
          if (m.step !== 4) return; var hi = m.own.way === 'high'; progress(m);
          if (hi) aim(m, 'Get Nora down the back stairs', 'Down the lane, across the main street, behind the arcade and down to the sea.'); else aim(m, 'Get Nora to the mole', 'Along the quay. The launch is at the far end.');
          if (hi) radio(m, 0.8, 'Nora: I used to bring my lunch up here. Nobody ever looks up.', 4); else { radio(m, 0.8, 'Nora: Is it always this loud, your work?', 3); RP.after(4, function () { if (G.mission === m && !m.losing) LATE.forEach(function (q) { var g = RP.AI.arrive(q[0], { x: q[1], z: q[2] }); g.no = null; }); }); radio(m, 5, 'Radio: More of them, coming along the mole.', 3.5); }
        },
        check: function (m, dt) { return part(m, dt, 1); } },
      { text: 'Get Nora aboard the launch', sub: { keys: 'Bring her to the launch. E to take the wheel.', pad: 'Bring her to the launch. Y to take the wheel.', touch: 'Bring her to the launch. Tap the button to take the wheel.' }, at: null, checkpoint: true,
        enter: function (m) { if (m.step !== 5) return; m.tl.said = null; progress(m); radio(m, 0.6, 'Radio: There is your launch. Nora first.', 3); },
        check: function (m, dt) { run(m, dt); if (m.losing) return false; var tl = m.tl; board(m, dt); leg(m, WAYS[m.own.way][2]); if (tl.boat && tl.boat.dead && (tl.nora.mode === 'aboard' || tl.nora.mode === 'hop')) RP.Run.lose('Launch wrecked', 'The launch is your way out. Keep the shooting away from it.');   // (no other will do: she is in that one)
          if (!launch(120) && !tl.boat) RP.Run.lose('Launch wrecked', 'The launch is your way out. Keep the shooting away from it.'); return tl.nora.mode === 'aboard' && G.player.vehicle === tl.boat; } },
      { text: 'Take Nora out to sea', sub: 'South, away from the coast.', at: null,
        enter: function (m) {
          if (m.step !== 6) return; var tl = m.tl, c = tl.nora, P = G.player; m.tl.said = null; if (m.own.book) RP.Goals.earn('book');
          if (!tl.boat) { tl.boat = launch(); if (tl.boat) { c.mode = 'aboard'; c.alive = false; c.actor.playFull('sitIdle', { fade: 0, loop: true, hold: true }); P.st = 1; if (!P.vehicle) RP.Vehicles.enter(P, tl.boat); } }
          // it is over for the men on the shore: they stand and watch her go
          RP.Alert.reset(false); G.guards.forEach(function (g) { if (!g.alive) return; unmark(g); g.seeks = false; RP.AI.release(g); g.state = 'idle'; g.aware = 0; g.sees = false; g.brain = function (o, dt) { g.state = 'idle'; g.speed = M.approach(g.speed, 0, 6, dt); if (tl.boat) look(g, tl.boat.pos, dt); }; });
        },
        check: function (m, dt) { return sea(m, dt); } }
    ],
    rate: function (m) { return [['Way out', m.own.way === 'harbour' ? 'The harbour' : 'The back stairs'], ['Times Nora was caught', m.own.caught], ['Account book', m.own.book], ['Time', RP.Run.time()]]; }
  };
  function hot() { return G.guards.some(function (g) { return g.alive && !g.down && !g.brain && g.state === 'combat' && far(g.pos, G.player.pos) < 22; }); }   // (no checkpoint in the middle of a fight)
  function part(m, dt, i) { run(m, dt); if (m.losing) return false; var on = leg(m, WAYS[m.own.way][i]); var v = launch(9); return along(m) && !hot() && (on || !!v && G.time > m.tl.safe); }
  // she opens, comes out, and it shuts behind her (the door of mission 4, tailbeats.js)
  function knock(m) { var tl = m.tl; tl.knock = 0; RP.Audio.thud(V(DOOR.x, DOOR.z, DOOR.y + 1), 0.4); G.objPos = null; tl.nora.pos.set(DOOR.x, DOOR.y, WALL - 0.8); }
  function opening(m, dt) {
    var tl = m.tl, c = tl.nora, t = tl.knock += dt; if (t > 0.7) c.away = false; if (t > 0.8 && c.mode === 'in') { c.mode = 'out'; c.yaw = 0; }
    return RP.TailBeats.door(m, null, t, dt) && c.mode === 'come';
  }
  DEF.steps.forEach(function (s) { var c = s.check; s.check = function (m, dt) { var over = c(m, dt); if (over) keep(m); return over; }; });   // (what the next checkpoint remembers)
  RP.missions.register(DEF);
  var O = RP.missions.order; O.splice(O.indexOf('free'), 0, O.pop());   // (before free roam, after the four)

  RP.on('guardDown', function () { var m = mine(); if (m) m.tl.slack = Math.min(m.tl.slack, 20); });
  RP.Door = { MEN: MEN, HARBOUR: HARBOUR, WAYS: WAYS, BOOK: BOOK, LANE: LANE, eyed: eyed, onScreen: onScreen, spotted: function (m, g) { spotted(m, g); }, grab: function (m, g) { if (!g.seeks) hunter(m, g, 'chase'); grab(m, g); }, room: room, good: good };
})();
