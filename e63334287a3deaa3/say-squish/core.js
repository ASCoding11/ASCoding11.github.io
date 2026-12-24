/*
 * Say Squish!: the rules (window.SQ). No drawing, no clock, no Math.random: one seeded stream per match, fixed steps of
 * 1/60 s, so node can play whole matches (tests/rules.mjs) and every phone can work out the same photo from the same numbers.
 *
 * THE STAGE, seen from the camera: x runs left to right (0 is the middle), z runs away from the camera (0 is the front
 * edge, DEEP the back), y is up. A squishy is a disc of radius R on the floor with a pillow standing on it.
 * THE PICTURE: project() turns a place on the stage into the flat picture, in units (1 = one squishy at the front edge).
 * judge() takes DOTS over each face and counts the ones that are inside the frame and not behind somebody nearer. The
 * drawing uses the same project() and the same body outline (inBody), so what scores is what you see.
 */
(function (G) {
  'use strict';
  var HZ = 60, DT = 1 / HZ, R = 0.5, DEEP = 4.2, RISE = 0.6, TAU = Math.PI * 2;
  var F = {                                   // how it feels
    run: 3.5, grip: 15, stop: 13,             // top speed, how fast you get to it, how fast you stop
    hop: 6.5, lunge: 4.0, fall: 20,           // up, forward, gravity
    wait: 0.95,                               // between hops: get your breath back
    push: 0.62, knock: 5.6, heavy: 3,         // ordinary shoving; what a hop into somebody does; how much heavier you are standing still
    flat: 1.15, down: 0.85,                   // seconds spent squashed after somebody lands on you; seconds on your back
    grin: 0.7, still: 0.9,                    // seconds of standing still to a full smile; what counts as still (speed)
    tired: 2.6                                // seconds a full smile lasts before the cheeks give up; moving rests them
  };
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function rng(seed) { var s = seed >>> 0 || 1; return function () { s = s + 0x6D2B79F5 | 0; var t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  // ------------------------------------------------------------------ the picture
  var TALL = 1.34, WIDE = 1, PEAR = 0.13, FACE = 0.8, FR = 0.33;      // a body's height and width, how much wider the bottom is than the top, where the middle of its face is, how big the face is
  function scaleAt(z) { return 1 / (1 + 0.08 * z); }
  function project(x, y, z) { var s = scaleAt(z); return { x: x * s, y: z * RISE * s + y * s, s: s }; }      // y up, from the front edge of the stage
  // the outline of somebody in the picture: middle, half width, half height, turn. Squashed people are low and wide.
  function outline(p) {
    var f = p.flat > 0 ? squash(p.flat) : 0, h = TALL * (1 - 0.52 * f), w = WIDE * (1 + 0.42 * f), a = tilt(p), q = project(p.x, p.y, p.z);
    var cy = q.y + h * 0.5 * q.s; if (a) cy = q.y + (h * 0.5 * Math.abs(Math.cos(a)) + w * 0.5 * Math.abs(Math.sin(a))) * q.s;
    return { x: q.x, y: cy, w: w * 0.5 * q.s, h: h * 0.5 * q.s, a: a, s: q.s, f: f };
  }
  function squash(t) { return t > F.flat - 0.08 ? (F.flat - t) / 0.08 : clamp(t / 0.3, 0, 1); }
  function tilt(p) { if (!(p.down > 0)) return 0; var t = F.down - p.down, k = t < 0.14 ? t / 0.14 : p.down < 0.2 ? p.down / 0.2 : 1; return p.side * k * 1.75; }
  function inBody(o, x, y) {                                // a gumdrop: a superellipse, wider at the bottom
    var dx = x - o.x, dy = y - o.y, c = Math.cos(o.a), s = Math.sin(o.a), v = (dy * c - dx * s) / o.h, u = Math.abs((dx * c + dy * s) / (o.w * (1 - PEAR * v))); v = Math.abs(v);
    return u < 1 && v < 1 && u * u * u + v * v * v < 1;
  }
  function faceAt(o) { var up = (FACE / TALL - 0.5) * 2 * o.h; return { x: o.x - Math.sin(o.a) * up, y: o.y + Math.cos(o.a) * up, rx: FR * o.s * (1 + 0.42 * o.f), ry: FR * o.s * (1 - 0.45 * o.f) }; }
  var DOTS = (function () { var l = [[0, 0]], i; for (i = 0; i < 8; i++) l.push([Math.cos(i * TAU / 8) * 0.5, Math.sin(i * TAU / 8) * 0.5]); for (i = 0; i < 12; i++) l.push([Math.cos(i * TAU / 12) * 0.92, Math.sin(i * TAU / 12) * 0.92]); return l; })();
  function inFrame(f, x, y) { return x > f.x - f.w / 2 && x < f.x + f.w / 2 && y > f.y - f.h / 2 && y < f.y + f.h / 2; }
  // how much of everybody's face the camera sees (0 to 1), who is hiding it, and how much was simply outside the frame
  function judge(ps, frame) { var os = ps.map(outline); return ps.map(function (p, i) { return look(ps, os, i, frame); }); }
  function look(ps, os, i, frame) {
      var p = ps[i], f = faceAt(os[i]), see = 0, out = 0, by = {}, n, d, x, y, k, hid;
      for (n = 0; n < DOTS.length; n++) {
        d = DOTS[n]; x = f.x + d[0] * f.rx; y = f.y + d[1] * f.ry;
        if (!inFrame(frame, x, y)) { out++; continue; }
        hid = -1; for (k = 0; k < ps.length; k++) if (k !== i && ps[k].z < p.z && !ps[k].off && inBody(os[k], x, y)) { hid = k; break; }
        if (hid < 0) see++; else by[hid] = (by[hid] || 0) + 1;
      }
      var top = -1; for (k in by) if (top < 0 || by[k] > by[top]) top = +k;
      return { see: p.off ? 0 : see / DOTS.length, out: p.off ? 1 : out / DOTS.length, by: top };
  }

  // ------------------------------------------------------------------ a round
  // o: { n, seed, bots: [skill or null for a person], kind }
  function newRound(o) {
    var a, rand = rng(o.seed), n = o.n, S = { kind: o.kind || 'class', n: n, seed: o.seed >>> 0, rand: rand, tick: 0, ph: 'ready', t: 1.6, shot: 0, shots: o.shots || 6, ps: [], ev: [], pics: [], bots: o.bots || [], half: 1.45 + 0.11 * n, frame: null };
    var i, k, seat = []; for (i = 0; i < n; i++) seat.push(i); for (i = n - 1; i > 0; i--) { k = Math.floor(rand() * (i + 1)); a = seat[i]; seat[i] = seat[k]; seat[k] = a; }
    for (i = 0; i < n; i++) S.ps.push({ i: i, x: (seat[i] - (n - 1) / 2) * (S.half * 1.7 / n), y: 0, z: 0.8 + (seat[i] % 3) * 1.1, vx: 0, vy: 0, vz: 0, mx: 0, mz: 0, hop: false, cd: 0, held: 0, safe: 0, used: false, flat: 0, down: 0, side: 1, off: 0, smile: 0, ouch: 0, air: false, face: 1, sum: 0, st: { hops: 0, flats: 0, got: 0, falls: 0, best: 0, none: 0, star: 0 }, ai: null });
    aim(S); return S;
  }
  // the photographer never stays put: every picture is somewhere else along the stage and a different size
  function aim(S) {
    var was = S.frame, n = S.n, w = (1.1 + 0.16 * n) * (0.86 + S.rand() * 0.3), room = Math.max(0.2, S.half - w / 2 + 0.15), x, i = 0;
    do x = (S.rand() * 2 - 1) * room; while (was && Math.abs(x - was.x) < room * 0.6 && ++i < 20);
    // and it looks at one row: the front, the middle or the back. The first one is wide, so everybody sees how it works
    var h = 1.45 + S.rand() * 0.6, row = 0.2 + S.rand() * (DEEP - 0.6), q = project(0, FACE, row); if (S.shot === 0) { h = 2.3; row = 1.3; q = project(0, FACE, row); }
    S.to = { x: x, y: Math.max(h / 2 + 0.05, q.y), w: w, h: h }; if (!was) S.frame = { x: 0, y: 1.4, w: w, h: 2.3 };
    var edge = Math.max(0.1, w / 2 - 0.6); S.star = { x: clamp((x + (S.rand() * 2 - 1) * edge) / q.s, -S.half + 0.5, S.half - 0.5), z: Math.max(0.12, row - 0.45) }; S.len = 5.4 + S.rand() * 1.8;
  }
  function pan(S) { var f = S.frame, t = S.to, k = Math.min(1, 3.2 * DT), dx = clamp((t.x - f.x) * k, -2.6 * DT, 2.6 * DT); f.x += dx; f.w += (t.w - f.w) * k; f.h += (t.h - f.h) * k; f.y += (t.y - f.y) * k; }
  var STAR = 0.62;
  function onStar(S) { var b = null, bd = STAR; S.ps.forEach(function (p) { if (p.off) return; var d = Math.hypot(p.x - S.star.x, p.z - S.star.z); if (d < bd) { bd = d; b = p; } }); return b ? b.i : -1; }

  function step(S, inputs) {
    S.ev.length = 0; S.tick++; S.t -= DT;
    if (S.ph === 'ready') { if (S.t <= 0) { S.ph = 'go'; S.t = S.len; } }
    else if (S.ph === 'show') { if (S.t <= 0) { S.shot++; if (S.shot >= S.shots) { S.ph = 'over'; S.t = 0; } else { aim(S); S.ph = 'go'; S.t = S.len; S.ev.push({ k: 'go' }); } } return; }
    else if (S.ph === 'over') return;
    var i, p, a; pan(S);
    for (i = 0; i < S.n; i++) { p = S.ps[i]; a = S.bots[i] != null ? G.SQ.think(S, p, S.bots[i]) : inputs && inputs[i]; p.mx = a ? clamp(a.mx, -1, 1) : 0; p.mz = a ? clamp(a.mz, -1, 1) : 0; p.hop = !!(a && a.hop); }
    for (i = 0; i < S.n; i++) move(S, S.ps[i]);
    for (var k = 0; k < 2; k++) for (i = 0; i < S.n; i++) { a = S.flip ? S.n - 1 - i : i; for (var j = a + 1; j < S.n; j++) touch(S, S.ps[a], S.ps[j], k); } S.flip = !S.flip;
    for (i = 0; i < S.n; i++) { p = S.ps[i]; edges(S, p); smile(p); }
    if (S.ph === 'go' && S.t <= 0) snap(S);
  }
  function move(S, p) {
    p.cd = Math.max(0, p.cd - DT); p.flat = Math.max(0, p.flat - DT); p.down = Math.max(0, p.down - DT); p.ouch = Math.max(0, p.ouch - DT); p.safe = Math.max(0, p.safe - DT);
    if (p.off > 0) { p.off -= DT; if (p.off <= 0) { p.off = 0; p.y = 0; p.x = clamp((S.rand() * 2 - 1) * S.half, -S.half + 0.6, S.half - 0.6); p.z = DEEP; p.vx = p.vz = p.vy = 0; p.air = false; S.ev.push({ k: 'back', p: p.i }); } return; }
    var m = Math.hypot(p.mx, p.mz), mx = p.mx, mz = p.mz, slow = p.flat > 0 ? 0.5 : 1; if (m > 1) { mx /= m; mz /= m; m = 1; } if (m < 0.12) mx = mz = m = 0;
    if (p.down > 0) { mx = mz = m = 0; }
    if (!p.air) {
      var g = m ? F.grip : p.down > 0 ? 4 : F.stop, tx = mx * F.run * slow, tz = mz * F.run * slow, k = Math.min(1, g * DT); p.vx += (tx - p.vx) * k; p.vz += (tz - p.vz) * k;
      if (p.hop && !p.cd && p.down <= 0) { p.air = true; p.used = false; p.cd = F.wait + 0.6; p.vy = F.hop * (p.flat > 0 ? 0.6 : 1); if (m) { p.vx = mx * F.lunge; p.vz = mz * F.lunge; } p.st.hops++; S.ev.push({ k: 'hop', p: p.i }); }
    } else { p.vx += (mx * F.run - p.vx) * Math.min(1, 2 * DT); p.vz += (mz * F.run - p.vz) * Math.min(1, 2 * DT); p.vy -= F.fall * DT; p.y += p.vy * DT; if (p.y <= 0) { p.y = 0; p.air = false; p.cd = F.wait; S.ev.push({ k: 'land', p: p.i }); } }
    p.x += p.vx * DT; p.z += p.vz * DT; if (Math.abs(p.vx) > 0.4) p.face = p.vx < 0 ? -1 : 1;
  }
  function mass(p) { return p.down > 0 || p.flat > 0 ? 0.6 : p.air ? 1 : Math.hypot(p.mx, p.mz) < 0.12 ? F.heavy : 1; }
  function hurt(p, v) { if (v > 1.7) { p.smile *= v > 3 ? 0 : 0.35; p.ouch = Math.max(p.ouch, clamp(v * 0.12, 0.2, 0.6)); } }
  function fell(S, p, dx) { if (p.down > 0.3) return; p.down = F.down; p.side = dx < 0 ? 1 : -1; p.smile = 0; p.st.falls++; S.ev.push({ k: 'fell', p: p.i }); }
  function touch(S, a, b, again) {
    if (a.off || b.off) return; var dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz), min = R * 2 * 0.96; if (d >= min) return;
    var ha = TALL * (a.flat > 0 ? 0.5 : a.down > 0 ? 0.6 : 1), hb = TALL * (b.flat > 0 ? 0.5 : b.down > 0 ? 0.6 : 1), up = a.y > b.y ? a : b, lo = up === a ? b : a, hl = up === a ? hb : ha;
    if (up.y > lo.y + hl) return;
    // a hop from close by is a barge (below). From further off you are already over their head, and come down on it
    if (up.air && !lo.air && up.y > 0.45) {
      if (up.vy < 0 && up.y < 1 && !again && !lo.safe && !up.used) { lo.flat = F.flat; lo.safe = 2.4; lo.smile = 0; lo.ouch = 0.5; lo.vx *= 0.2; lo.vz *= 0.2; lo.st.flats++; up.st.got++; up.used = true; up.vy = 3.8; S.ev.push({ k: 'flat', p: lo.i, by: up.i }); return; }
      if (up.vy > 0) return;
    }
    if (d < 0.001) { dx = 0.01; dz = 0; d = 0.01; } var nx = dx / d, nz = dz / d, o = min - d, ma = mass(a), mb = mass(b), wa = mb / (ma + mb), wb = 1 - wa;
    a.x -= nx * o * wa * 0.8; a.z -= nz * o * wa * 0.8; b.x += nx * o * wb * 0.8; b.z += nz * o * wb * 0.8;
    var rv = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz; if (rv <= 0) return;
    // a hop into somebody is a barge: it knocks them, and a quick one knocks them over
    var ba = a.air && !b.air && !a.used, bb = b.air && !a.air && !b.used, j;
    if ((ba || bb) && !again && rv > 1.8) {
      var who = ba ? a : b, hit = ba ? b : a, sx = ba ? nx : -nx, sz = ba ? nz : -nz, f = clamp(rv / F.lunge, 0.4, 1.3); hit.vx += sx * F.knock * f; hit.vz += sz * F.knock * f; who.vx *= 0.35; who.vz *= 0.35; who.used = true;
      hurt(hit, 5); if (f > 0.85 && !hit.safe) { fell(S, hit, sx); hit.safe = 2.4; } who.st.got++; S.ev.push({ k: 'bonk', p: hit.i, by: who.i, v: f }); return;
    }
    j = rv * F.push; a.vx -= nx * j * wa * 1.2; a.vz -= nz * j * wa * 1.2; b.vx += nx * j * wb * 1.2; b.vz += nz * j * wb * 1.2; hurt(a, rv * wa); hurt(b, rv * wb);
    if (rv > 2.2 && !again) S.ev.push({ k: 'bump', p: a.i, by: b.i, v: rv });
  }
  function edges(S, p) {
    if (p.off) return; if (p.z < 0) { p.z = 0; if (p.vz < 0) p.vz *= -0.2; } if (p.z > DEEP) { p.z = DEEP; if (p.vz > 0) p.vz *= -0.2; }
    if (Math.abs(p.x) > S.half + 0.25) { p.off = 1.5; p.smile = 0; p.flat = p.down = 0; p.side = p.x < 0 ? -1 : 1; p.st.off = (p.st.off || 0) + 1; S.ev.push({ k: 'off', p: p.i, s: p.side }); }
  }
  function smile(p) {
    if (p.off || p.down > 0 || p.flat > 0 || p.ouch > 0 || p.air) { p.smile = Math.max(0, p.smile - DT * (p.air ? 1 : 4)); return; }
    var v = Math.hypot(p.vx, p.vz), want = Math.hypot(p.mx, p.mz) < 0.12; if (want && v < F.still) { if (p.smile > 0.98) p.held += DT; if (p.held > F.tired) p.smile = Math.max(0.2, p.smile - DT * 1.2); else p.smile = Math.min(1, p.smile + DT / F.grin); } else { p.smile = Math.max(0, p.smile - DT * 3.5); if (v > 0.6) p.held = Math.max(0, p.held - DT * 12); }
  }
  function snap(S) {
    var j = judge(S.ps, S.frame), star = onStar(S), rows = S.ps.map(function (p, i) {
      var v = j[i].see < 0.1 ? 0 : j[i].see, pts = Math.round(100 * v * (0.5 + 0.5 * p.smile)), st = i === star && v > 0; if (st) pts *= 2;
      p.sum += pts; p.st.best = Math.max(p.st.best, pts); if (!pts) p.st.none++; if (st) p.st.star++; return { see: v, out: j[i].out, by: j[i].by, smile: p.smile, star: st, pts: pts };
    });
    S.pics.push({ frame: { x: S.frame.x, y: S.frame.y, w: S.frame.w, h: S.frame.h }, star: S.star, at: S.ps.map(function (p) { return { x: p.x, y: p.y, z: p.z, flat: p.flat, down: p.down, side: p.side, off: p.off, smile: p.smile, ouch: p.ouch, face: p.face, air: p.air, vx: p.vx }; }), rows: rows });
    S.ph = 'show'; S.t = 3.6; S.ev.push({ k: 'snap', n: S.shot });
  }

  // ------------------------------------------------------------------ bots. They see what a player sees and use the same thumb and button.
  // skill 0 to 1: how often they look, how good the spots they notice are, how well they time it. bold: how much they'd rather shove than look for a gap.
  function think(S, p, skill) {
    var A = p.ai; if (!A) A = p.ai = { t: S.rand() * 0.4, x: p.x, z: p.z, hop: 0, bold: S.rand(), late: 0.45 + S.rand() * 0.6 };
    var left = S.ph === 'go' ? S.t : 9, i, q, a, ex, e; A.t -= DT; A.hop = Math.max(0, A.hop - DT);
    if (A.t <= 0) { A.t = 0.6 - 0.35 * skill + S.rand() * 0.25; pick(S, p, A, skill, left); }
    var dx = A.x - p.x, dz = A.z - p.z, d = Math.hypot(dx, dz), hop = false;
    if (left < A.late && d < 0.7 || d < 0.13) {
      if (p.held > F.tired * 0.8 && left > 1.2) return { mx: S.rand() < 0.5 ? 1 : -1, mz: 0, hop: false };          // rest the cheeks
      return { mx: 0, mz: 0, hop: false };
    }
    // somebody else has the good place: hop at them, if there is time to get up and smile again. From close it's a barge, from further off you land on their head
    if (left < 3.6 && left > 0.9 && !A.hop && !p.air && p.down <= 0 && !p.cd) {
      if (!S.now || S.tick - S.now.at > 8) { S.now = judge(S.ps, S.to); S.now.at = S.tick; }
      var mine = S.now[p.i].see, top = 0.25; q = null;
      for (i = 0; i < S.n; i++) { a = S.ps[i]; if (a === p || a.off || a.safe) continue; e = Math.hypot(a.x - p.x, a.z - p.z); ex = S.now[i].see * (Math.hypot(a.x - S.star.x, a.z - S.star.z) < STAR ? 1.6 : 1) - mine - (e > 2.2 ? 9 : 0); if (ex > top) { top = ex; q = a; } }
      if (q && S.rand() < (0.01 + 0.05 * A.bold) * (0.3 + skill)) { hop = true; A.hop = 3 - 1.5 * A.bold; dx = q.x - p.x; dz = q.z - p.z; d = Math.hypot(dx, dz); A.x = q.x; A.z = q.z; A.t = 0.7; }
    }
    return { mx: dx / Math.max(d, 0.35), mz: dz / Math.max(d, 0.35), hop: hop };
  }
  function pick(S, p, A, skill, left) {
    var best = -1e9, i, k, q, n = 3 + Math.round(skill * 9), kx = p.x, kz = p.z, reach = Math.max(0.6, left * 2.6), f = S.to, w = f.w / 2 - 0.2, wx = p.x, wz = p.z, wy = p.y, os = S.ps.map(outline);
    for (i = 0; i < n; i++) {
      var x = i === 0 ? A.x : i === 1 ? S.star.x : clamp(f.x + (S.rand() * 2 - 1) * w, -S.half + 0.3, S.half - 0.3), z = i === 0 ? A.z : i === 1 ? S.star.z : i % 2 ? S.rand() * DEEP : clamp(S.star.z + S.rand() * 1.6 - 1, 0, DEEP), dist = Math.hypot(x - wx, z - wz), crowd = 0; if (dist > reach && i) continue;
      p.x = x; p.z = z; p.y = 0; os[p.i] = outline(p); var see = look(S.ps, os, p.i, f).see; for (k = 0; k < S.n; k++) { q = S.ps[k]; if (q !== p && !q.off) crowd += Math.max(0, 1 - Math.hypot(q.x - x, q.z - z)); }
      var v = see * (Math.hypot(x - S.star.x, z - S.star.z) < STAR * 0.6 ? 1.85 : 1) - crowd * (0.3 - 0.25 * A.bold) - dist * 0.07 + (S.rand() - 0.5) * (0.7 - 0.6 * skill) + (i ? 0 : 0.12); if (v > best) { best = v; kx = x; kz = z; }
    }
    p.x = wx; p.z = wz; p.y = wy; A.x = kx; A.z = kz;
  }

  G.SQ = { HZ: HZ, DT: DT, R: R, DEEP: DEEP, RISE: RISE, F: F, TALL: TALL, WIDE: WIDE, PEAR: PEAR, FACE: FACE, STAR: STAR, clamp: clamp, rng: rng, project: project, scaleAt: scaleAt, outline: outline, faceAt: faceAt, inBody: inBody, judge: judge, look: look, newRound: newRound, step: step, think: think, onStar: onStar, snap: snap };
  if (typeof module === 'object' && module.exports) module.exports = G.SQ;
})(typeof window === 'object' ? window : globalThis);
