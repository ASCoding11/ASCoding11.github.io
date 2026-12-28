/*
 * How a hero moves (TL.Body): one body for the player, the two companions and the tests. No drawing here.
 *
 *   b = TL.Body('marlow') · b.place(x, y, z, yaw) · b.ctl = { x, z: where to (world, length <= 1), look: Vector3 (aim), line, jump, dive, crawl, zip } · b.step(dt)
 *   b.c the middle of the body · b.v its speed · b.mode ground | air | swing | zip | wall (b.run: running, or crawling)
 *
 * THE SWING. A line only ever holds to a real box of the city (never the sky): TL.Lines.find. Real: gravity, a rigid length, the speed that comes
 * from height and goes back into it (the energy is worked out, so nothing leaks away step by step). Cheated, and nobody minds: a catch turns all of
 * the speed along the arc instead of losing the part the line would take; the pivot stands further out from the wall than the line's end does,
 * so arcs run down the street and not into the bricks; the line is reeled in so the arc clears the road; pushing on adds a little on the way down.
 */
(function () {
  'use strict';
  var T = THREE, M = TL.M, W = TL.W, V3 = T.Vector3, HALF = .95, R = .46, TAKE = .3;   // TAKE: how long a line takes to take his weight (s)
  // len: line length at a stroll and what speed adds · top: speed (m/s) pushing on can reach · pump: how hard (m/s2) · turn: how fast an arc bends (rad/s) · bend: how far a new line turns the flight toward where one steers (rad) · kick: a good release adds
  TL.HERO = {
    marlow: { run: 7.6, sprint: 11.2, accel: 30, jump: 9.6, grav: 23, air: 15, len: [25, .36], reach: 70, top: 35, pump: 5.6, turn: 1.25, bend: .62, kick: 3.6, up: 4.2, zip: 34, wall: 11.5, wallT: 1.9, crawl: 3.0, dive: 62, auto: 46, hands: 2 },
    dez:    { run: 9.6, sprint: 13.5, accel: 46, jump: 10.8, grav: 21, air: 21, len: [16, .32], reach: 58, top: 41, pump: 7.2, turn: 1.75, bend: .95, kick: 5.0, up: 5.2, zip: 42, wall: 15.5, wallT: 3.0, crawl: 4.4, dive: 66, auto: 48, hands: 1 },
    pip:    { run: 8.6, sprint: 11.8, accel: 40, jump: 10.6, grav: 18, air: 22, len: [18, .32], reach: 62, top: 36, pump: 6.0, turn: 1.6, bend: .85, kick: 4.2, up: 6.0, zip: 38, wall: 13, wallT: 2.4, crawl: 3.9, dive: 54, auto: 50, hands: 1 }
  };
  var h = new V3(), t0 = new V3(), t1 = new V3(), up = new V3(0, 1, 0), hit = {}, fl = {};

  TL.Body = function (who) {
    var K = TL.HERO[who], b = { who: who, K: K, c: new V3(), p: new V3(), v: new V3(), pc: new V3(), yaw: 0, mode: 'air', ctl: { x: 0, z: 0, look: new V3(0, 0, 1), line: false, jump: false, dive: false, crawl: false, zip: false },
      piv: new V3(), grip: new V3(), gripN: new V3(), L: 0, want: 0, side: 1, line: null, n: new V3(), run: false, t: 0, airT: 0, wait: 0, coyote: 0, fallV: 0, floor: 0, zipTo: null, chain: 0, diving: false, plunge: 0, spin: 0, k: 1, ev: function () {} };
    function set(m) { if (b.mode === m) return; var o = b.mode; b.mode = m; b.t = 0; b.plunge = 0; b.diving = false; b.ev('mode', m, o); }
    b.place = function (x, y, z, yaw) { b.c.set(x, y + HALF, z); b.pc.copy(b.c); b.v.set(0, 0, 0); b.yaw = yaw || 0; b.drop(); b.zipTo = b.hop = null; set('ground'); b.floor = y; b.p.set(x, y, z); };
    b.drop = function () { if (b.line) { b.ev('let', b.line); b.line = null; } };
    b.push = function (x, y, z) { b.drop(); b.hop = null; b.v.x += x; b.v.y += y; b.v.z += z; if (b.mode !== 'air') { set('air'); b.coyote = 0; } };
    function hspeed() { return Math.hypot(b.v.x, b.v.z); }
    // the way the arc should go: where the player steers, else on along the flight, else where they look
    function heading(o) { var c = b.ctl, s = hspeed(), m = Math.hypot(c.x, c.z); if (s > 5) o.set(b.v.x / s, 0, b.v.z / s); else o.set(c.look.x, 0, c.look.z).normalize(); if (m > .2) { var k = s > 5 ? .75 : 2; o.x += c.x / m * k; o.z += c.z / m * k; } if (o.lengthSq() < 1e-4) o.set(Math.sin(b.yaw), 0, Math.cos(b.yaw)); return o.normalize(); }

    function throwLine() {
      heading(h); var c0 = b.ctl, m0 = Math.hypot(c0.x, c0.z), v0 = hspeed(); if (m0 > .2 && v0 > 4) { var a0 = Math.atan2(b.v.x, b.v.z), d0 = M.clamp(M.wrap(Math.atan2(c0.x, c0.z) - a0), -K.bend, K.bend); h.set(Math.sin(a0 + d0), 0, Math.cos(a0 + d0)); } var sp = b.v.length(), a = TL.Lines.find(b.c, h, Math.min(K.reach * .72, K.len[0] + sp * K.len[1]), K.reach, b.side); if (!a) { b.wait = .12; if (b.v.y < -2 && b.plunge < 2 && b.c.y - W.floor(b.c.x, b.c.y, b.c.z, fl).y > 18) b.plunge++; b.ev('miss'); return false; } b.plunge = 0;
      b.grip.set(a.x, a.y, a.z); b.gripN.set(a.nx, a.ny, a.nz);
      // the pivot: out from the wall, over the way we are going
      t0.subVectors(b.grip, b.c); var along = t0.x * h.x + t0.z * h.z, sx = t0.x - h.x * along, sz = t0.z - h.z * along; b.piv.set(b.grip.x - sx * .62, b.grip.y, b.grip.z - sz * .62);
      b.L = b.c.distanceTo(b.piv); W.floor(b.c.x + h.x * along, b.c.y, b.c.z + h.z * along, fl); var fy = fl.y; W.floor(b.c.x, b.c.y, b.c.z, fl); var y5 = fl.y, up5 = b.c.y - HALF - y5; if (y5 > 5 && up5 < 7 && b.v.y < 3.5) { var d5 = 5 + sp * .55; W.floor(b.c.x + h.x * d5, b.c.y, b.c.z + h.z * d5, fl); if (fl.y > y5 - 3 || b.piv.y - Math.max(fy, y5) < 16) { b.wait = .08; return false; } }   // (a roof just under him that goes on, or no room to swing over it: he comes down and runs, and the line is for the edge. He used to dangle across it)
      b.want = Math.min(b.L, Math.max(7, b.piv.y - Math.max(fy, b.floorMin || -1e3) - 3.4)); b.line = { grip: b.grip, n: b.gripN, box: a.box, t: 0 };
      b.side = a.side ? -a.side : -b.side;
      // each new line is a turn as well: the flight comes round toward where the player steers, as far as this hero can (without it nobody new got round a corner)
      var cm = Math.hypot(b.ctl.x, b.ctl.z), hv = hspeed(), av = Math.atan2(b.v.x, b.v.z); b.bendA = 0; if (cm > .2 && hv > 4) { b.bendA = M.clamp(M.wrap(Math.atan2(b.ctl.x, b.ctl.z) - av), -K.bend, K.bend); var na = av + b.bendA; h.set(Math.sin(na), 0, Math.cos(na)); }
      // the catch: speed kept, turned along the arc
      sp = Math.max(sp, 13); t1.subVectors(b.c, b.piv).normalize(); var r = b.v.dot(t1); t0.copy(b.v).addScaledVector(t1, -r); if (t0.lengthSq() < 9) t0.copy(h).addScaledVector(t1, -h.dot(t1)); t0.normalize(); if (t0.x * h.x + t0.z * h.z < 0) t0.lerp(t1.copy(h), .9).normalize();
      // (which way he goes comes round to the arc in the first moments, as the line takes his weight: in swing. It used to be all in one frame, a kink in every catch)
      if (b.v.lengthSq() < 25 || b.v.dot(t0) < -.2 * b.v.length()) { b.v.copy(t0); b.bendA = 0; } b.v.setLength(sp); b.chain++; set('swing'); b.ev('throw', b.line); return true;
    }
    function letGo(kick) {
      t1.subVectors(b.c, b.piv).normalize(); var s = hspeed(), ang = Math.atan2(Math.hypot(b.c.x - b.piv.x, b.c.z - b.piv.z), b.piv.y - b.c.y) / M.D, rising = b.v.y > 0; h.set(b.v.x, 0, b.v.z).normalize();
      // the best moment is on the way up, before the top: a third to a half of the way round
      var good = rising ? M.sat(1 - Math.abs(ang - 42) / 22) : 0; if (kick) { b.v.y += K.up + 1.8 * good; b.v.addScaledVector(h, K.kick * (.35 + .65 * good)); } else { b.v.addScaledVector(h, K.kick * .4 * good); if (b.v.y > 9) { var y0 = b.v.y; b.v.y = 9 + (y0 - 9) * .35; b.v.addScaledVector(h, (y0 - b.v.y) * .55); } }   // held down, the flight stays long and low; a kick goes up
      b.drop(); b.wait = kick ? .3 : .16; set('air'); b.airT = 0; b.ev('release', good, kick); return good;
    }
    b.letGo = letGo;

    function toWall(nx, nz, box) {
      var c = b.ctl, into = -(b.v.x * nx + b.v.z * nz), wish = -(c.x * nx + c.z * nz), sp = b.v.length(); if (!box || box.y1 - (b.c.y - HALF) < .5 || box.y1 - box.y0 < 2.6) return false;
      // only somebody who steers into it, or flies straight at it, runs on a wall: brushed in passing, it is slid along and the swing goes on (with the line held all the time, as anybody new does, every touch became a run on a wall nobody had asked for)
      var meant = wish > .3 && into > sp * .2 || into > sp * .75 || b.mode === 'ground';
      if (!(c.line && sp > 7 && meant && !(b.spent > 0) || c.crawl || wish > .35 && b.mode === 'air' && !(c.line && sp > 7 && !meant))) return false;
      b.drop(); b.n.set(nx, 0, nz); b.box = box; b.rush = !c.line && sp > 12 && !c.crawl; b.run = b.rush || c.line && sp > 7 && !c.crawl && !(b.spent > 0);   // (rush: thrown at it with nothing held, the speed still takes him a few steps up before he hangs on. He used to stop dead against it)
      if (b.run) { // speed into the wall goes up it
        var tx = b.v.x + nx * into, tz = b.v.z + nz * into, tl = Math.hypot(tx, tz), vy = Math.max(b.v.y, 0) + Math.max(0, into) * .85; b.v.set(tx, vy, tz); var l = b.v.length(); if (l < 5) b.v.set(0, K.wall, 0); else b.v.multiplyScalar(M.clamp(sp, K.wall * .8, K.wall * 1.7) / l); b.stam = b.rush ? .28 : K.wallT; } else b.v.set(0, 0, 0);
      set('wall'); b.ev('wall', b.run); return true;
    }
    function land() {
      var vy = -b.v.y, s = hspeed(); b.fallV = vy; b.drop(); b.c.y = b.floor + HALF; b.v.y = 0; b.chain = 0; b.diving = false; b.wait = 0;
      var roll = s > 13 && vy > 7 || (b.ctl.dive || b.plunge > 1) && vy > 9; if (vy > 26 && !roll) { b.v.multiplyScalar(.15); b.stun = .42; } set('ground'); b.ev('land', vy, roll);
    }
    // -------------------------------------------------------------------- one step
    b.step = function (dt) {
      var c = b.ctl, m = Math.hypot(c.x, c.z), sp, s; b.pc.copy(b.c); b.t += dt; b.wait -= dt; b.spent = Math.max(0, (b.spent || 0) - dt); b.stun = Math.max(0, (b.stun || 0) - dt); if (b.mode !== 'ground') b.airT += dt; else b.airT = 0; if (b.held) return after(dt); if (b.act) { b.hop = null; b.act(dt); actMove(dt); return after(dt); }
      if (c.zip && b.mode !== 'zip' && !b.hop) { c.zip = false; var z = TL.Lines.zipAt(b.c, c.look, K.reach * 1.05); if (z) { b.drop(); b.zipTo = z; b.zipV = Math.max(18, b.v.length()); set('zip'); b.ev('zip', z); } else b.ev('miss'); }
      if (b.mode === 'ground') ground(dt, c, m); else if (b.mode === 'air') air(dt, c, m); else if (b.mode === 'swing') swing(dt, c, m); else if (b.mode === 'zip') zip(dt, c); else wall(dt, c, m);
      after(dt);
    };
    function after(dt) { b.p.set(b.c.x, b.c.y - HALF, b.c.z); var s = hspeed(); if (b.mode === 'wall') b.yaw = b.run ? M.dampAngle(b.yaw, Math.atan2(b.v.x, b.v.z), 14, dt) : M.dampAngle(b.yaw, Math.atan2(-b.n.x, -b.n.z), 14, dt); else if (b.face != null) b.yaw = M.dampAngle(b.yaw, b.face, 14, dt); else if (s > .6) b.yaw = M.dampAngle(b.yaw, Math.atan2(b.v.x, b.v.z), b.mode === 'ground' ? 13 : 7, dt); }
    // a blow, a dodge, being knocked about: something else says how fast (b.act = function (dt) that sets b.v), this only keeps it out of the walls
    function actMove(dt) {
      if (b.mode === 'swing' || b.mode === 'zip' || b.mode === 'wall') { b.drop(); b.zipTo = null; set('air'); }
      if (b.mode === 'ground' && b.v.y <= .5) { b.p.set(b.c.x, b.c.y - HALF, b.c.z); var y0 = b.p.y; W.move(b.p, b.v.x * dt, b.v.z * dt, .34, 1.7, .5); b.c.x = b.p.x; b.c.z = b.p.z; var g = W.ground(b.c.x, b.c.z, y0, .55); if (g.y < y0 - .55) { b.v.y = 0; set('air'); } else { b.floor = g.y; b.gbox = g.box; b.c.y = g.y + HALF; b.v.y = 0; } return; }
      if (b.mode === 'ground') { set('air'); b.coyote = 0; } var n = Math.max(1, Math.ceil(b.v.length() * dt / .4)), i; for (i = 0; i < n; i++) { var y1 = b.c.y - HALF; b.c.addScaledVector(b.v, dt / n); W.touch(b.c, R, hit); if (hit.n) { var vn = b.v.x * hit.x + b.v.y * hit.y + b.v.z * hit.z; if (vn < 0 && hit.y < .6) { b.v.x -= hit.x * vn; b.v.y -= hit.y * vn; b.v.z -= hit.z * vn; } } if (b.v.y <= 0) { g = W.floor(b.c.x, y1 + .3, b.c.z, fl); if (b.c.y - HALF <= g.y && y1 >= g.y - .5) { b.floor = g.y; b.gbox = g.box; b.fallV = -b.v.y; b.c.y = g.y + HALF; b.v.y = 0; set('ground'); b.ev('land', 3, false); return; } } }
    }
    function ground(dt, c, m) {
      var top = (c.line ? K.sprint : K.run) * (b.slow || 1); if (b.stun > 0) top = 0; var s = hspeed(), k = b.stun > 0 ? 7 : m < .1 ? s > K.sprint + 4 ? 16 : 32 : s > top ? 7 : K.accel;   // (nobody pushing: he stops, at any speed; speed beyond a run is only kept by somebody who is still going somewhere)
      if (b.rollT > 0) { b.rollT -= dt; k = 3; } var dx = c.x * top - b.v.x, dz = c.z * top - b.v.z, d = Math.hypot(dx, dz), a = Math.min(d, k * dt); if (d > 1e-5) { b.v.x += dx / d * a; b.v.z += dz / d * a; }
      b.p.set(b.c.x, b.c.y - HALF, b.c.z); var y0 = b.p.y; W.move(b.p, b.v.x * dt, b.v.z * dt, .34, 1.7, .5); var blk = W.lastHit.box, nx = W.lastHit.nx, nz = W.lastHit.nz; b.c.x = b.p.x; b.c.z = b.p.z;
      var g = W.ground(b.c.x, b.c.z, y0, .55); if (g.y < y0 - .55) { b.coyote = .12; b.v.y = 0; set('air'); } else { b.floor = g.y; b.gbox = g.box; b.c.y = M.approach(b.c.y, g.y + HALF, 7, dt); if (Math.abs(b.c.y - g.y - HALF) < .02) b.c.y = g.y + HALF; }
      if (blk && m > .2) { var into = -(c.x * nx + c.z * nz); if (into > .6 && (c.line || c.crawl)) { b.v.y = 3; b.c.y += .25; if (toWall(nx, nz, blk)) return; } else if (into > 0) { var vn = b.v.x * nx + b.v.z * nz; if (vn < 0) { b.v.x -= nx * vn; b.v.z -= nz * vn; } } }
      if (c.jump) jump(1);
    }
    function jump(k) { b.ctl.jump = false; var s = hspeed(); b.v.y = K.jump * k + Math.min(3, s * .18); b.coyote = 0; b.wait = .16; b.stun = 0; if (b.mode === 'ground' && b.ctl.line && s > 4) { b.v.x *= 1.18; b.v.z *= 1.18; } set('air'); b.ev('jump'); }
    function air(dt, c, m) {
      if (b.hop) return travel(dt); b.coyote -= dt; if (c.jump) { if (b.coyote > 0) return jump(1); b.ev('airJump'); }
      if (!c.line || b.kite) b.plunge = 0; b.diving = (c.dive || b.plunge > 1) && b.v.y < 4;   /* the line asked for twice, and every roof far below: down to them, quickly */ var g = K.grav + (b.diving ? 17 : 0); if (!b.diving && Math.abs(b.v.y) < 3) g *= .72;         // a breath at the top of the arc
      if (b.kite) g *= .30; b.v.y -= g * dt; var term = b.diving ? K.dive : b.kite ? 7 : 46; if (b.v.y < -term) b.v.y = M.damp(b.v.y, -term, 4, dt);
      if (m > .1) { var s0 = hspeed(), a = K.air * dt; b.v.x += c.x * a; b.v.z += c.z * a; var s1 = hspeed(), cap = Math.max(s0, 12); if (s1 > cap) { b.v.x *= cap / s1; b.v.z *= cap / s1; } } if (b.diving) { var s2 = hspeed(); if (s2 < 24) { heading(h); b.v.x += h.x * 7 * dt; b.v.z += h.z * 7 * dt; } }
      if (c.line && b.wait <= 0 && b.v.y < 3.5 && !b.kite) if (throwLine()) return;
      if (c.line) street(dt); travel(dt);
    }
    function swing(dt, c, m) {
      b.line.t += dt; street(dt); var r = t1.subVectors(b.c, b.piv), len = r.length(); r.divideScalar(len); if (b.L > b.want) b.L = Math.max(b.want, b.L - 13 * dt); var y0 = b.c.y, e = .5 * b.v.lengthSq() + K.grav * y0;
      b.v.y -= K.grav * dt; var s = b.v.length(); if (m > .15) { heading(h); // push on (only on the way down, and only while there is room under the top speed), and bend the arc
        t0.copy(b.v).normalize(); if (b.v.y < 2 && s < K.top) { var push = K.pump * dt * m; b.v.addScaledVector(t0, push); e += s * push; } var cr = b.v.x * c.z - b.v.z * c.x, hs = hspeed(); if (hs > 2) { var a = (b.v.x * c.x + b.v.z * c.z < 0 ? Math.sign(cr) || 1 : M.clamp(cr / hs / m * 1.3, -1, 1)) * K.turn * dt, cs = Math.cos(a), sn = Math.sin(a), x = b.v.x, z = b.v.z; b.v.x = x * cs - z * sn; b.v.z = x * sn + z * cs; // the pivot comes round with it a little, so a turn is a turn and not a spiral
          b.piv.x += (b.grip.x - b.piv.x) * .2 * dt; b.piv.z += (b.grip.z - b.piv.z) * .2 * dt; } }
      if (s > K.top) { b.v.multiplyScalar(1 - .10 * dt * (s / K.top)); e -= s * s * .10 * dt * (s / K.top); }
      if (b.line.t < TAKE) { var bs = b.line.t > TAKE - dt * 1.5 ? b.bendA : b.bendA * (1 - Math.exp(-dt * 13)), bc = Math.cos(bs), bn = Math.sin(bs), bx = b.v.x; b.bendA -= bs; b.v.x = bx * bc + b.v.z * bn; b.v.z = -bx * bn + b.v.z * bc; var vr0 = b.v.dot(r), sv = b.v.length(); b.v.addScaledVector(r, -vr0 * (1 - Math.exp(-dt * (6 + 34 * b.line.t / TAKE)))); b.v.setLength(sv); }
      b.c.addScaledVector(b.v, dt); r.subVectors(b.c, b.piv); len = r.length(); if (b.line.t < TAKE && len > b.L) b.L = len;   // (it pays out a little rather than pull him up short)
      if (len > b.L) { r.divideScalar(len); b.c.copy(b.piv).addScaledVector(r, b.L); var vr = b.v.dot(r); if (vr > 0) b.v.addScaledVector(r, -vr); // back to the speed that height leaves it
        var want = Math.sqrt(Math.max(9, 2 * (e - K.grav * b.c.y))), sn2 = b.v.length(); if (sn2 > 1) b.v.multiplyScalar(M.clamp(want / sn2, .9, 1.12)); }
      if (contact(dt)) return; var gy = W.floor(b.c.x, b.c.y, b.c.z, fl).y, sw = b.v.length();
      // an arc that would end in the ground is drawn in to one that just clears it, all its speed kept: the hub slides down the line toward him. (He used to smack into the street and lose a quarter of it, on the first swing of the game)
      if (b.v.y < -3 && b.line.t > TAKE * .5) { var room = b.c.y - HALF - gy - .7, dip = 1 - hspeed() / sw, Rn = Math.max(9, room / Math.max(dip, .02)); if (Rn < b.L) { r.subVectors(b.c, b.piv).normalize(); b.L = Math.max(Rn, b.L - 160 * dt); b.piv.copy(b.c).addScaledVector(r, -b.L); b.want = Math.min(b.want, b.L); } }
      if (b.c.y - HALF < gy + .05) { b.floor = gy; if (hspeed() > (gy > 5 ? 17 : 9)) {   // (slow, on a roof: he lets go and runs)
         b.c.y = gy + HALF + .06; b.v.y = Math.max(b.v.y, 1.5); b.want = Math.min(b.want, b.L - .6); var hk = hspeed(); if (hk < sw * .97) { b.v.x *= sw * .97 / hk; b.v.z *= sw * .97 / hk; } } else { land(); return; } }
      var ang = Math.atan2(Math.hypot(b.c.x - b.piv.x, b.c.z - b.piv.z), b.piv.y - b.c.y) / M.D; if (c.jump) { c.jump = false; letGo(true); return; } if (!c.line) { letGo(false); return; }
      if (b.v.y > 0 && ang > K.auto && b.line.t > .4 || b.line.t > .5 && b.c.y > b.piv.y - 2 || b.line.t > 5.5) letGo(false);
    }
    // a wall is coming that the player is not steering for: the flight bends down the street a little before it, the way somebody would who can see
    var way = null, wayT = 0; function street(dt) {
      var hs = hspeed(), c = b.ctl; if (hs < 9) return; var x = b.v.x / hs, z = b.v.z / hs, far = hs * .85 + 2; if ((wayT -= dt) <= 0) { wayT = .05; way = W.ray(b.c.x, b.c.y, b.c.z, x, 0, z, far, NOW); if (way && Math.abs(way.ny) < .5) way = { x: way.nx, z: way.nz, t: way.t }; else way = null; } if (!way) return;
      var into = -(x * way.x + z * way.z), m = Math.hypot(c.x, c.z); if (into <= .02 || m > .1 && -(c.x * way.x + c.z * way.z) > .8 * m && into > .8) return;   // (straight at it, and meant: he runs up it)
      var tx = -way.z, tz = way.x, on = m > .1 ? c.x * tx + c.z * tz : c.look.x * tx + c.look.z * tz; if (into < .8 || Math.abs(on) < .05) on = x * tx + z * tz; if (on < 0) { tx = -tx; tz = -tz; } var a = Math.atan2(tx * z - tz * x, x * tx + z * tz), k = Math.min(Math.abs(a), (1.1 + 2.4 * (1 - way.t / far)) * K.turn * dt) * Math.sign(a), cs = Math.cos(k), sn = Math.sin(k), vx = b.v.x, vz = b.v.z; b.v.x = vx * cs + vz * sn; b.v.z = -vx * sn + vz * cs;
      if (b.mode === 'swing' && Math.hypot(b.piv.x - b.grip.x, b.piv.z - b.grip.z) < 12) { b.piv.x += way.x * 5 * dt; b.piv.z += way.z * 5 * dt; }
    }
    // the top of a wall within reach of a hand and a foot: over it, and on, at the speed he had (it used to stop him dead)
    function over(vn) {
      var bx = hit.box, up = bx ? bx.y1 - (b.c.y - HALF) : 9; if (!(up > -.2 && up < 2.1) || vn > -2 || b.v.y < -16) return false; var l = Math.hypot(hit.x, hit.z) || 1; W.floor(b.c.x - hit.x / l * 1.1, bx.y1 + 1.2, b.c.z - hit.z / l * 1.1, fl); if (fl.y > bx.y1 + .5 || fl.y < bx.y1 - 2.5 || W.ray(b.c.x, bx.y1 + 1.2, b.c.z, -hit.x / l, 0, -hit.z / l, 1.6, NOW)) return false;
      if (W.blocked(b.c.x, bx.y1 + .1, b.c.z, .4, 1.6) || W.blocked(b.c.x - hit.x / l * 1.1, bx.y1 + .1, b.c.z - hit.z / l * 1.1, .4, 1.6)) return false;   // (room to stand up there: under the upside-down street of the last chapter the top of a house is where it hangs from, and he went in)
      b.drop(); b.hop = { y: bx.y1 + HALF + .06, t: .3, s: Math.max(hspeed(), 7) }; b.v.y = 0; b.wait = .3; set('air'); b.ev('vault'); return true;
    }
    // air and swing meet walls
    function contact(dt) {
      W.touch(b.c, R, hit); if (!hit.n) return false; var vn = b.v.x * hit.x + b.v.y * hit.y + b.v.z * hit.z;
      if (hit.y > .6) return false; if (hit.y < .5 && hit.y > -.3 && over(vn)) return true; if (Math.abs(hit.y) < .5) { var l = Math.hypot(hit.x, hit.z) || 1; if (toWall(hit.x / l, hit.z / l, hit.box)) return true; }
      if (vn < 0) { var s = b.v.length(); b.v.x -= hit.x * vn; b.v.y -= hit.y * vn; b.v.z -= hit.z * vn; var s1 = b.v.length(); if (b.mode === 'swing' && s1 > 2) { b.v.multiplyScalar(Math.min(1.6, s * .94 / s1)); if (Math.abs(b.piv.x - b.grip.x) + Math.abs(b.piv.z - b.grip.z) < 9) { b.piv.x += hit.x * .5; b.piv.z += hit.z * .5; } } else if (b.mode === 'air' && s1 > 6 && Math.abs(hit.y) < .5) b.v.multiplyScalar(Math.min(1.25, s * .9 / s1)); if (-vn > 9) b.ev('bump', -vn); } return false;
    }
    function travel(dt) {
      if (b.hop) { var o = b.hop; o.t -= dt; b.c.y = Math.min(o.y, b.c.y + 13 * dt); b.c.x += b.v.x * dt * .55; b.c.z += b.v.z * dt * .55; b.v.y = 0; if (b.c.y >= o.y - .01 || o.t <= 0) { b.hop = null; b.c.y = Math.max(b.c.y, o.y); b.v.y = 3.2; } return; }
      var n = Math.max(1, Math.ceil(b.v.length() * dt / .4)), i; for (i = 0; i < n; i++) {
        var y1 = b.c.y - HALF; b.c.addScaledVector(b.v, dt / n); if (b.v.y <= 0) { var g = W.floor(b.c.x, y1 + .1, b.c.z, fl); if (b.c.y - HALF <= g.y && y1 >= g.y - .3) { b.floor = g.y; b.gbox = g.box; land(); return; } } if (contact(dt / n)) return; }
    }
    function zip(dt, c) {
      var z = b.zipTo; if (c.jump) { b.launch = true; c.jump = false; } t0.set(z.x, z.y + HALF, z.z).sub(b.c); var d = t0.length(); b.zipV = Math.min(K.zip, b.zipV + 90 * dt); var st = b.zipV * dt;
      if (d <= st + .1 || b.t > 3) { b.c.set(z.x, z.y + HALF, z.z); h.set(t0.x, 0, t0.z); if (h.lengthSq() < .01) h.set(b.ctl.look.x, 0, b.ctl.look.z); h.normalize(); b.zipTo = null; if (b.launch) { b.launch = false; heading(h); b.v.set(h.x * (K.zip * .62), 11.5, h.z * (K.zip * .62)); b.wait = .25; set('air'); b.ev('launch'); } else { b.v.copy(h).multiplyScalar(2.5); b.floor = z.y; set('ground'); b.ev('perch'); } return; }
      b.v.copy(t0).multiplyScalar(b.zipV / d); b.c.addScaledVector(b.v, dt); W.touch(b.c, .3, hit); b.launchT = d / b.zipV;
    }
    function wall(dt, c, m) {
      var n = b.n, tx = n.z, tz = -n.x, side = c.x * tx + c.z * tz, on = -(c.x * n.x + c.z * n.z);           // on: into the wall, which is up it
      if (c.jump) { c.jump = false; var s = b.v.length(); if (b.run) { b.v.x += n.x * 9; b.v.z += n.z * 9; b.v.y = Math.max(b.v.y * .7, 0) + 8.5; } else { t0.set(c.look.x, 0, c.look.z); if (t0.dot(n) < .1) t0.copy(n); t0.normalize(); b.v.set(n.x * 6 + t0.x * 6, 10, n.z * 6 + t0.z * 6); } b.wait = .2; set('air'); b.ev('wallJump'); return; }
      if (b.run) {
        b.stam -= dt; s = b.v.length(); var ty = on * .9 + (Math.abs(side) > .3 ? .05 : .25); t0.set(tx * side, ty, tz * side); if (t0.lengthSq() < .02) t0.copy(b.v); t0.normalize(); t1.copy(b.v).normalize(); t1.lerp(t0, 1 - Math.exp(-3.4 * dt)).normalize(); var want = K.wall * (b.stam > 0 ? 1 : M.sat(1 + b.stam * 1.6)); s = s > want ? s - 7 * dt : M.damp(s, want, 5, dt); b.v.copy(t1).multiplyScalar(s); if (b.stam < 0) b.v.y -= 8 * dt;
        // out of breath: somebody climbing holds on and creeps; somebody going along it hops off, and has the next line in a moment (creeping sideways at a run, no hand could keep its hold)
        if (c.line) b.rush = false; if (!c.line && !(b.rush && on > .3) || b.stam < (b.rush ? -.25 : -.55)) { b.run = false; if (!c.line && !b.rush || on < (b.rush ? .3 : .5)) { b.v.addScaledVector(n, c.line ? 5 : 3); if (c.line) b.v.y = Math.max(b.v.y, 3); b.spent = c.line ? .9 : 0; b.wait = .15; set('air'); b.ev('off'); return; } }
      } else {
        // creeping, with the line held and steering anywhere but into the wall: off it, and swing (he crept down the wall instead, for as long as it took to work out why)
        b.offT = c.line && m > .1 && on < .35 * m ? (b.offT || 0) + dt : 0; if (b.offT > .12) { b.offT = 0; b.v.set(n.x * 5 + c.x * 4, 6, n.z * 5 + c.z * 4); b.spent = .9; b.wait = .2; set('air'); b.ev('wallJump'); return; }
        // and pushing on up it, he gets his breath back and runs again: a tall wall is climbed in bursts, not in a long creep
        b.rest = c.line && on > .5 ? (b.rest || 0) + dt : 0; if (b.rest > .55 && !(b.spent > 0)) { b.rest = 0; b.run = true; b.stam = K.wallT * .6; b.v.set(0, K.wall * .8, 0); b.ev('wall', true); return; }
        var k = K.crawl * (c.line ? 1.35 : 1); t0.set(tx * side * k, on * k, tz * side * k); b.v.lerp(t0, 1 - Math.exp(-12 * dt)); if (c.dive || c.crawl === false && on < -.5 && b.c.y - HALF - W.floor(b.c.x + n.x, b.c.y, b.c.z + n.z, fl).y < .3) { b.v.set(n.x * 3, 0, n.z * 3); set('air'); b.wait = .2; b.ev('off'); return; } }
      b.c.addScaledVector(b.v, dt);
      // still a wall there? a small ray into it: over the top, round the corner, or onto the next one
      var q = W.ray(b.c.x + n.x * .3, b.c.y, b.c.z + n.z * .3, -n.x, 0, -n.z, 1.6, NOW);
      if (!q) { var over = b.box && b.c.y > b.box.y1 - .1; if (over) { b.c.y = b.box.y1 + HALF + .05; b.c.x -= n.x * .5; b.c.z -= n.z * .5; if (b.run && b.v.y > 5) { var fw = 5 + b.v.y * .4; b.v.x -= n.x * fw; b.v.z -= n.z * fw; b.v.y = Math.min(b.v.y * .55, 8); b.wait = .2; set('air'); b.ev('vault'); } else { b.v.set(-n.x * 3, 0, -n.z * 3); b.floor = b.box.y1; set('ground'); b.ev('mantle'); } return; }
        // an outside corner: a runner flies off it, a crawler goes round
        if (b.run) { b.wait = .05; set('air'); b.ev('off'); return; } var sg = Math.sign(b.v.x * tx + b.v.z * tz) || 1, ox = tx * sg, oz = tz * sg; b.c.x += ox * .5 - n.x * .75; b.c.z += oz * .5 - n.z * .75; q = W.ray(b.c.x, b.c.y, b.c.z, -ox, 0, -oz, 2, NOW); if (!q) { set('air'); b.ev('off'); return; } n.set(q.nx, 0, q.nz).normalize(); b.box = q.box; b.c.x = q.x + n.x * R; b.c.z = q.z + n.z * R; b.v.set(0, 0, 0); return; }
      if (Math.abs(q.ny) < .5) { n.set(q.nx, 0, q.nz).normalize(); b.box = q.box; b.c.x = q.x + n.x * R; b.c.z = q.z + n.z * R; }
      W.touch(b.c, R - .06, hit); if (hit.n && Math.abs(hit.y) < .5 && hit.box && hit.box !== b.box && hit.x * n.x + hit.z * n.z < .6) { var hl = Math.hypot(hit.x, hit.z) || 1; n.set(hit.x / hl, 0, hit.z / hl); b.box = hit.box; if (b.run) { var vn = b.v.dot(n); b.v.addScaledVector(n, -vn); b.v.y += Math.abs(vn) * .7; } }
      var g = W.floor(b.c.x, b.c.y, b.c.z, fl); if (b.c.y - HALF < g.y && b.v.y < .1) { b.floor = g.y; b.c.y = g.y + HALF; b.v.y = 0; set('ground'); b.ev('land', 2, false); }
    }
    var NOW = { noWater: true };
    return b;
  };
})();
