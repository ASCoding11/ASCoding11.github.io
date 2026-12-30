/*
 * Say Squish!: how a bean's loose parts move (window.SQMove): hands, feet and whatever is on its head. Looks only: the rules never read any of this,
 * and nothing here changes a body's outline, which decides who hides whom.
 *
 * - Hands are little weights on springs. They chase a pose, so they trail when a bean runs, fly up when it drops and slap down when it lands.
 * - Feet stand still on the floor until the body has moved on, then take a step. That way they never slide, however a bean is pushed. On ice they do.
 * - A hat isn't glued on: when the head drops away it hangs in the air for a moment. Hair and bows lean and stretch instead.
 * tick(V, dt) keeps p.m for everybody in a live picture. still(p, ps, shot) gives the same thing for a photo, from the photo's numbers alone, so
 * every phone develops the same one. Places in p.m are in body widths from the middle of the body, y down, the way person() in draw.js draws.
 */
(function (G) {
  'use strict';
  var SQ = G.SQ, clamp = SQ.clamp, FOOT = 0.21, HATS = { topper: 1, bonnet: 1, bow: 1, beanie: 1, crown: 1 };
  function mix(a, b, k) { return a + (b - a) * k; }
  function ease(k) { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }
  // from the body to the picture and back
  function out(o, x, y) { var c = Math.cos(o.a), s = -Math.sin(o.a); return [o.x + (x * c - y * s) * o.s, o.y - (x * s + y * c) * o.s]; }
  function back(o, X, Y) { var c = Math.cos(o.a), s = -Math.sin(o.a), x = (X - o.x) / o.s, y = (o.y - Y) / o.s; return [x * c + y * s, y * c - x * s]; }
  // something thrown out quickly and pulled back slowly, over and over: legs in the air, arms on the floor
  function kick(t) { t = (t % 1 + 1) % 1; return t < 0.22 ? ease(t / 0.22) : 1 - ease((t - 0.22) / 0.78); }

  // ------------------------------------------------------------------ poses for a photo. For the raised side (0) and the other (1): out from the body, down from the shoulder, and how far the elbow sticks out
  var POSES = [
    [[0.14, -0.42, 0.08], [0.05, 0.24, 0.08]],      // a wave
    [[0.26, -0.36, 0.14], [0.26, -0.36, 0.14]],     // ta-da
    [[-0.03, 0.27, 0.36], [-0.03, 0.27, 0.36]],     // hands on hips
    [[0.02, -0.72, 0.17], [-0.03, 0.27, 0.36]],     // one fist up
    [[0.36, -0.08, 0.2], [-0.03, 0.27, 0.36]],      // look at them
    [[0.2, -0.5, 0.05], [0.3, 0.14, 0.2]]           // disco
  ];
  // rabbit ears behind the head of whoever stands just in front. Only some people, only some photos
  function ears(p, ps, shot) {
    if (((p.i || 0) + shot) % 4 || !ps || p.smile < 0.55) return null; var a = SQ.project(p.x, 0, p.z), best = null, far = 1;
    ps.forEach(function (q) { if (q === p || q.off || q.flat > 0 || q.down > 0 || q.air || q.z > p.z - 0.05 || q.z < p.z - 1.5) return; var b = SQ.project(q.x, 0, q.z), x = b.x - a.x, s = x < 0 ? -1 : 1, X = b.x, Y = b.y + (SQ.TALL + 0.17) * b.s, d = Math.hypot(X - a.x - s * 0.45 * a.s, Y - a.y - 0.55 * a.s); if (Math.abs(x) > 0.5 && d < far) { far = d; best = { X: X, Y: Y, s: s }; } }); return best;
  }
  // where a hand wants to be: [x, y, elbow]. m: what the feet are doing (only while live), t: seconds
  function hand(p, o, s, m, t, ps, shot, e) {
    var w = o.w / o.s, h = o.h / o.s, ay = h * 0.18, k, r, vy = p.vy == null ? -5 : p.vy, v = m ? Math.hypot(m.vx, m.vz) : Math.abs(p.vx || 0), run = clamp(v / 3, 0, 1);
    if (p.holds && s > 0 && !(p.down > 0) && !(p.flat > 0)) return [w + 0.12, ay - 0.18, 0.08];
    if (s > 0 && p.pie && !(p.flat > 0)) return [w + 0.24, -h * 0.66 + 0.1, 0.16];             // a pie, held up at the side, ready to go
    if (s > 0 && m && m.fling > 0) { k = m.fling / 0.28; return [w + 0.3 + 0.3 * Math.sin(k * Math.PI), ay - (h * 0.9 + 0.1) * k, 0.04]; }   // and gone
    if (p.tray) return [s * 0.27, -h - 0.22, 0.2];                                     // a slice of cake, over your head where nobody can reach it
    if (p.under && !(p.flat > 0)) return [s * 0.36, -h + 0.02, 0.3];                    // holding somebody up
    if (m && p.cling && !(p.down > 0)) return [s * 0.3, -h - 0.06, 0.24];           // just lost a hat: both hands on the rest, and nobody can take another
    if (p.sat) return [s * (w + 0.03), h * 0.8, 0.14];                                  // holding on to the seat
    if (p.tops) return [s * (w + 0.32), ay - 0.16, 0.02];                               // arms out, for balance
    if (p.down > 0) { if (m && p.down < 0.22) return [s * (w + 0.06), ay + 0.3, 0.1]; return [s * (w + 0.2), ay - 0.02 - 0.26 * kick(t * 3.1 + (s > 0 ? 0.5 : 0)), 0.12]; }
    if (p.flat > 0 && o.f > 0.3) return [s * (w + 0.15), h * 0.55, 0.1];
    if (p.air) { k = clamp((2.5 - vy) / 5, 0, 1); return [s * (w + mix(0.14, 0.2, k)), ay + mix(0.2, -0.42, k), 0.08]; }
    if (p.cheer) return [s * (w + 0.18), ay - 0.44 + (p.lag || 0) * 0.07, 0.06];
    if (v > 4.3) return [s * (w + 0.26), ay - 0.26, 0.08];
    r = [s * (w + 0.1 + 0.05 * run), ay + 0.17 - 0.17 * run * (m ? m.pump[s > 0 ? 0 : 1] : (s > 0 ? 1 : -1)), 0.08];
    k = ease((p.smile - 0.3) / 0.4); if (!k) return r;
    if (e && e.s === s) { var b = back(o, e.X, e.Y); return [mix(r[0], b[0], k), mix(r[1], b[1], k), 0.16, k > 0.8]; }
    var i = p.i || 0, q = POSES[(i + shot * 5) % POSES.length][(i + shot + (s > 0 ? 1 : 0)) % 2 || e ? 0 : 1]; if (e) q = POSES[2][0]; return [mix(r[0], s * (w + q[0]), k), mix(r[1], ay + q[1], k), mix(0.08, q[2], k)];
  }

  // ------------------------------------------------------------------ live
  function dot(X, Y) { return { x: X, y: Y, vx: 0, vy: 0, tx: X, ty: Y }; }
  // a weight on a spring, in the picture. k: how stiff, c: how quickly it calms down, b: how much of the body's own speed it is given (the rest is lag)
  function swing(q, X, Y, k, c, b, dt) {
    if (Math.hypot(X - q.x, Y - q.y) > 1.7) { q.x = q.tx = X; q.y = q.ty = Y; q.vx = q.vy = 0; return; }
    var n = Math.max(1, Math.ceil(dt * 100)), d = dt / n, ux = (X - q.tx) / dt * b, uy = (Y - q.ty) / dt * b, x0 = q.tx, y0 = q.ty, i, f;
    for (i = 1; i <= n; i++) { f = i / n; q.vx += ((x0 + (X - x0) * f - q.x) * k - (q.vx - ux) * c) * d; q.vy += ((y0 + (Y - y0) * f - q.y) * k - (q.vy - uy) * c) * d; q.x += q.vx * d; q.y += q.vy * d; } q.tx = X; q.ty = Y;
  }
  function fresh(p, o) {
    var m = { X: p.x, Z: p.z, vx: 0, vz: 0, pump: [0, 0], hands: [], feet: [], hat: { lift: 0, lean: 0, tall: 1 }, H: [], F: [], air: false, t: (p.i || 0) * 0.37 }, i, q;
    for (i = 0; i < 2; i++) { q = hand(p, o, i ? 1 : -1, m, 0, null, 0); q = out(o, q[0], q[1]); m.H.push(dot(q[0], q[1])); m.F.push({ x: p.x + (i ? FOOT : -FOOT), z: p.z, a: 0, T: 0, fx: 0, fz: 0, up: 0, d: dot(0, 0) }); }
    q = out(o, 0, -o.h / o.s - 0.2); m.top = dot(q[0], q[1]); m.cap = { y: 0, v: 0, top: null }; return m;
  }
  function feet(p, o, m, dt, ice, on) {
    var w = o.w / o.s, h = o.h / o.s, i, f, s, q, v = Math.hypot(m.vx, m.vz), hx, hz, dx, dz, d, T = mix(0.17, 0.12, clamp(v / 3.5, 0, 1)), stand = !p.air && !(p.down > 0) && !p.sat, side = FOOT * w / 0.5, l;
    for (i = 0; i < 2; i++) {
      f = m.F[i]; s = i ? 1 : -1; hx = p.x + s * side; hz = p.z;
      if (!stand) { // in the air or on your back: feet dangle
        l = p.down > 0 ? [s * (FOOT + 0.05), h + 0.05 + (m.air && p.down < 0.2 ? 0 : 0.13 * kick(m.t * 3.4 + i * 0.5))] : p.sat ? [s * 0.2, h + 0.17] : [s * (FOOT - 0.01), h + (p.vy > 2 ? 0.13 : p.vy > -3 ? 0.03 : 0.1)]; q = out(o, l[0], l[1]); if (!m.air) { l = SQ.project(f.x, 0, f.z); f.d = dot(l.x, l.y + f.up * o.s); } swing(f.d, q[0], q[1], 330, 17, 0.75, dt); q = back(o, f.d.x, f.d.y); m.feet[i] = { x: clamp(q[0], -0.6, 0.6), y: clamp(q[1], h * 0.6, h + 0.26), r: p.sat ? 0 : s * 0.4 }; continue;
      }
      if (m.air) { f.x = clamp(f.d.x / o.s, hx - 0.15, hx + 0.15); f.z = hz; f.a = f.up = 0; }
      if (ice) { f.x += m.vx * 0.82 * dt - (p.mx || 0) * 1.5 * dt; f.z += m.vz * 0.82 * dt - (p.mz || 0) * 1.5 * dt; }
      if (f.a > 0) { // on its way: lands ahead of the body by as much as it will be behind when it leaves
        f.a = Math.min(1, f.a + dt / f.T); l = f.T * (1.5 - f.a); dx = clamp(m.vx * l, -0.27, 0.27); dz = clamp(m.vz * l, -0.24, 0.24); q = ease(f.a); f.x = mix(f.fx, hx + dx, q); f.z = mix(f.fz, hz + dz, q); f.up = (0.09 + 0.03 * Math.min(v, 3.5)) * 4 * f.a * (1 - f.a); if (f.a >= 1) { f.a = f.up = 0; if (on) on(v); }
      } else {
        dx = f.x - hx; dz = f.z - hz; d = Math.hypot(dx, dz); var g = m.F[1 - i], e = Math.hypot(g.x - p.x + s * side, g.z - p.z);
        if (d > (v > 0.4 ? 0.12 : 0.05) && !g.a && (d >= e || g.a)) { f.a = 0.001; f.T = T; f.fx = f.x; f.fz = f.z; }
      }
      dx = f.x - hx; dz = f.z - hz; d = Math.hypot(dx, dz); if (d > 0.42) { f.x = hx + dx * 0.42 / d; f.z = hz + dz * 0.42 / d; }           // knocked faster than anybody can step: dragged along
      q = SQ.project(f.x, p.y, f.z); q = back(o, q.x, q.y + f.up * o.s); m.feet[i] = { x: q[0], y: q[1] - 0.013, r: 0 };
      m.pump[i] = v > 0.3 ? clamp(((f.x - hx) * m.vx + (f.z - hz) * m.vz) / v / 0.2, -1, 1) : 0;
    }
    m.air = !stand;
  }
  function tick(V, dt) {
    if (!(dt > 0)) return; var S = V.S, ice = V.tw === 'ice', shot = S ? S.shot | 0 : 0, g = S && S.f ? S.f.fall : 20;
    V.ps.forEach(function (p, n) {
      if (p.off) { p.m = null; return; } var o = SQ.outline(p), m = p.m || (p.m = fresh(p, o)), i, s, q, e, h = o.h / o.s, r = Math.min(1, dt * 25), jump = Math.hypot(p.x - m.X, p.z - m.Z) > 1.2; if (jump) { m = p.m = fresh(p, o); r = 0; }
      m.t += dt; m.vx += ((p.x - m.X) / dt - m.vx) * r; m.vz += ((p.z - m.Z) / dt - m.vz) * r; m.X = p.x; m.Z = p.z;
      if (m.had && !p.pie) m.fling = 0.28; else if (m.fling > 0) m.fling -= dt; m.had = !!p.pie; feet(p, o, m, dt, ice, function (v) { if (p.vj != null) p.vj += Math.min(2.6, v * 0.8); }); e = p.air || p.down > 0 || p.flat > 0 || p.tray || p.sat || p.tops || p.under ? null : ears(p, V.ps, shot);
      for (i = 0; i < 2; i++) {
        s = i ? 1 : -1; q = hand(p, o, s, m, m.t, V.ps, shot, e); var x = q[0], y = q[1], d = m.H[i], T = out(o, x, y); if (p.holds && s > 0) { d.x = d.tx = T[0]; d.y = d.ty = T[1]; d.vx = d.vy = 0; } else swing(d, T[0], T[1], 190, 13, 0.5, dt);
        T = back(o, d.x, d.y); var ax = s * o.w / o.s * 0.9, ay = h * 0.18, l = Math.hypot(T[0] - ax, T[1] - ay), max = p.tray || p.under || p.cling || e && e.s === s ? 1.3 : 0.8; if (l > max) { T[0] = ax + (T[0] - ax) * max / l; T[1] = ay + (T[1] - ay) * max / l; q = out(o, T[0], T[1]); d.x = q[0]; d.y = q[1]; } m.hands[i] = { x: T[0], y: T[1], e: hand(p, o, s, m, m.t, V.ps, shot, e)[2], v: !!q[3] };
      }
      // the head: hair and bows trail behind a point just above it; a hat has only its own weight
      q = out(o, 0, -h - 0.2); swing(m.top, q[0], q[1], 420, 15, 0.55, dt); q = back(o, m.top.x, m.top.y); m.hat.lean = clamp(q[0] * 3.4, -0.6, 0.6); m.hat.tall = 1 + clamp(-(q[1] + h + 0.2) * 3, -0.35, 0.6);
      var top = p.y + h * 2, c = m.cap; if (c.top == null || o.a) { c.y = top; c.v = 0; } else { var hv = (top - c.top) / dt; c.v -= g * (c.v > 0 ? 1.05 : 0.68) * dt; c.y += c.v * dt; if (c.y <= top) { c.y = top; q = hv - c.v; c.v = hv + (q > 2.5 && hv < 1 ? q * 0.28 : 0); if (hv > 0 && c.v > 7) c.v = 7; } if (c.y > top + 0.6) { c.y = top + 0.6; c.v = Math.min(c.v, 0); } } c.top = top; m.hat.lift = c.y - top;
    });
  }

  // ------------------------------------------------------------------ one moment, from numbers alone
  function still(p, ps, shot) {
    var o = SQ.outline(p), h = o.h / o.s, w = o.w / o.s, v = p.vx || 0, t = (p.i || 0) * 0.37 + (p.down || 0) * 1.7, m = { hands: [], feet: [], hat: { lift: 0, lean: clamp(-v * 0.09, -0.4, 0.4), tall: 1 } }, i, s, q, k, e = p.air || p.down > 0 || p.flat > 0 || p.tray || p.sat || p.tops || p.under ? null : ears(p, ps, shot | 0), run = clamp(Math.abs(v) / 3, 0, 1);
    for (i = 0; i < 2; i++) { s = i ? 1 : -1; q = hand(p, o, s, null, t, ps, shot | 0, e); m.hands.push({ x: q[0] - (p.cheer ? 0 : clamp(v * 0.03, -0.1, 0.1)), y: q[1], e: q[2], v: !!q[3] });
      if (p.air) m.feet.push({ x: s * FOOT, y: h + 0.08, r: s * 0.4 }); else if (p.sat) m.feet.push({ x: s * 0.2, y: h + 0.17, r: 0 }); else if (p.down > 0) m.feet.push({ x: s * (FOOT + 0.05), y: h + 0.05 + 0.13 * kick(t * 3.4 + i * 0.5), r: s * 0.3 }); else { k = run * s * (v < 0 ? -1 : 1); m.feet.push({ x: s * FOOT * w / 0.5 + (v < 0 ? -1 : 1) * k * 0.2, y: h - 0.013 - (k < 0 ? 0.1 * -k : 0), r: 0 }); } }
    // caught just after the head went away from under it
    k = SQ.F.flat - p.flat; if (p.flat > 0 && k < 0.42) { m.hat.lift = Math.max(0, 0.7 * Math.min(1, k / 0.08) - 5.5 * Math.max(0, k - 0.05) * Math.max(0, k - 0.05)); m.hat.lean = 0.2; m.hat.tall = 1.4; } if (p.air) { m.hat.lift = 0.09; m.hat.tall = 1.2; } if (p.lag) { m.hat.lift = Math.max(0, -p.lag * 0.1); m.hat.tall = 1 - p.lag * 0.15; } return m;
  }
  G.SQMove = { tick: tick, still: still, kick: kick, HATS: HATS };
  if (typeof module === 'object' && module.exports) module.exports = G.SQMove;
})(typeof window === 'object' ? window : { SQ: require('./core.js') });
