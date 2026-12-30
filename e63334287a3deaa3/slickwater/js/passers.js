/*
 * What one overhears in passing (RP.Passers): a snatch of somebody's telephone call, a vendor, two people about their landlord. The lines, by
 * the kind of people a district has, are in tools/sound/passers.py (packs pass.<group>, about 150 KB each, fetched where they are needed).
 *
 * It is always somebody who is there (RP.Peds) and could be saying it: a call from one with a phone at the ear, half a conversation from two
 * who walk together, a vendor's cry from one who stands still; a man's voice from a man. One at a time, half a minute or so apart, none
 * twice within ten minutes, and nobody at all while the story speaks, in a car, in the rain, or when people are afraid. No words on the screen: it is
 * the street, not the story.
 *
 *   RP.Passers.on        false: silence (a mission that wants the street to itself)
 *   RP.Passers.now       { who, line, end } or null     RP.Passers.said   how many so far     RP.Passers.used   line -> when (game seconds)
 */
(function () {
  'use strict';
  var A = RP.Audio, S = RP.Passers = { on: true, now: null, said: 0, used: {}, last: null }, T = 0, wait = 12, have = {}, AGAIN = 600;
  function able(m) { return m && !m.gone && m.alive !== false && !m.down && !m.fear && !m.call && !m.keep && (m.state === 'go' || m.state === 'act' || m.state === 'mate' || m.state === 'curb'); }
  // how somebody could be speaking just now: p into a phone, t to somebody beside them, c to the whole street; one who walks alone may have a call in the ear (e)
  function manner(m) { return m.pose === 'phone' ? 'p' : m.mate || m.lead || m.pose === 'talk' ? 't' : m.speed < 0.3 && m.pose !== 'text' ? 'c' : m.state === 'go' && m.speed > 0.3 && m.id % 3 === 0 ? 'e' : null; }
  function fits(q, m, how, f) { var w = q[2]; return q[1] === (how === 'e' ? 'p' : how) && (m.stall || (q[0] === 'f') === !!m.fem) && !(w === 'd' && (f.h < 7 || f.h > 19.5) || w === 'n' && f.h > 5 && f.h < 19 || w === 'w' && (f.rest || f.h < 7 || f.h > 20) || w === 'e' && !f.rest); }
  function pack(g) { var k = 'pass.' + g; have[k] = 150; if (A.has(k + '.0')) return true; if (have[k + '?']) return false; have[k + '?'] = 1; A.load([k], 6).then(function () { have[k + '?'] = 0; }); return false; }
  function speak(x, y, z, f) {
    var L = RP.Peds && RP.Peds.list, I = A.index(), G = [f.inPark > 0.5 ? 'park' : f.air || 'any', 'any'], best = null, bs = 1e9, i, g, k, m, how, W, d; if (!L || !I) return false; for (g = 0; g < 2; g++) pack(G[g]);
    for (i = 0; i < L.length; i++) {
      m = L[i]; if (!able(m) || !(how = manner(m))) continue; d = Math.hypot(m.pos.x - x, m.pos.z - z); if (d < 1.2 || d > (how === 'c' ? 20 : 9) || Math.abs(m.pos.y + 1.6 - y) > 4) continue;
      for (g = 0; g < 2; g++) {
        W = I['pass.' + G[g]]; if (!W || !A.has('pass.' + G[g] + '.0')) continue;
        for (k = 0; k < W.who.length; k++) { var id = 'pass.' + G[g] + '.' + k; if (!fits(W.who[k], m, how, f) || S.used[id] != null && T - S.used[id] < AGAIN) continue; var s = d + g * 5 + (how === 'e' ? 5 : 0) + Math.random() * 6; if (s < bs) { bs = s; best = { who: m, line: id, how: how }; } }
      }
    }
    // a market has its sellers behind the stalls, whether or not somebody stands there
    if (f.market > 0.3 && (!best || Math.random() < 0.3) && (W = I['pass.' + G[0]]) && A.has('pass.' + G[0] + '.0')) {
      m = { stall: true, fear: 0 }; for (k = 0; k < W.who.length; k++) { id = 'pass.' + G[0] + '.' + k; if (fits(W.who[k], m, 'c', f) && !(S.used[id] != null && T - S.used[id] < AGAIN) && Math.random() < 0.5) { d = Math.random() * 6.283; m.pos = { x: x + Math.cos(d) * 11, y: y - 1.6, z: z + Math.sin(d) * 11 }; best = { who: m, line: id, how: 'c' }; break; } }
    }
    if (!best) return false; m = best.who; var c = best.how === 'c', v = A.play(best.line, { pos: { x: m.pos.x, y: m.pos.y + 1.6, z: m.pos.z }, follow: m.pos, up: 1.6, bus: 'voice', gain: c ? 0.3 : 0.24, ref: c ? 4.5 : 2.4, roll: 1.25, far: 40, rev: 0.25, vary: 0, prio: 2, hrtf: true });
    if (!v) return false; best.end = T + (v.end - A.ctx.currentTime); best.v = v; S.now = best; S.last = best.line; S.used[best.line] = T; S.said++; return true;
  }
  S.hush = function () { if (S.now) { var g = S.now.v.g.gain, t = A.ctx.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(0, t, 0.08); S.now = null; } };
  S.tick = function (x, y, z, dt) {
    T += dt; var f = RP.CitySound.last, k, p = RP.G.player; if (!f) return; for (k in have) if (have[k] > 1 && (have[k] -= dt) <= 1) { have[k] = 0; A.free(k); }
    var no = !S.on || A.duck.on() || f.room || p && (p.vehicle || p.car) || f.rain > 0.4 || f.high > 0.2 || f.solemn > 0.5 || RP.Alert && RP.Alert.level > 0 || RP.Police && RP.Police.level > 0 || RP.CitySound.afraid() > 0.1 || RP.Talk && RP.Talk.now;
    if (S.now) { if (no || S.now.who.fear > 1 || S.now.who.down) S.hush(); else if (T > S.now.end) S.now = null; if (!S.now) wait = 16 + Math.random() * 24; return; }
    if (no) { wait = Math.max(wait, 6); return; } if ((wait -= dt) > 0) return; if (!speak(x, y, z, f)) wait = 1;
  };
  // The steps of who walks past you: the two nearest people within seven metres, a sound for each time a foot comes down; leather, rubber or a heel, always the same for the same
  // person. On Belgian block (SoHo) they are louder and uneven.
  var feet = [], look = 0; S.steps = 0; S.walk = function (x, y, z, dt) {
    var L = RP.Peds && RP.Peds.list, i, m, d, a, b, da = 7, db = 7; if (!L) return; if ((look -= dt) < 0) { look = 0.25; a = b = null; for (i = 0; i < L.length; i++) { m = L[i]; if (m.gone || m.speed < 0.5 || Math.abs(m.pos.y + 1.6 - y) > 3) continue; d = Math.hypot(m.pos.x - x, m.pos.z - z); if (d < da) { b = a; db = da; a = m; da = d; } else if (d < db) { b = m; db = d; } } feet[0] = a; feet[1] = b; }
    for (i = 0; i < 2; i++) {
      m = feet[i]; if (!m || m.gone || m.down) continue; m.foot = (m.foot || 0) + m.speed * dt; var run = m.speed > 2.6, len = run ? 1.15 : m.fem ? 0.66 : 0.74; if (m.foot < len) continue; m.foot = m.foot > len * 2 ? 0 : m.foot - len; var heel = m.fem ? m.id % 5 < 2 : m.id % 7 === 0, st = A.stones(m.pos.x, m.pos.z), wood = RP.CitySound.last && RP.CitySound.last.deck && m.pos.y > 6;      // (the High Line's long planks are hollow underfoot)
     
      if (A.play(wood ? 'step.wood' : heel ? 'step.heel' : run ? 'step.run' : 'step.stone', { pos: m.pos, gain: (wood ? 0.1 : heel ? 0.075 : 0.05) * (run ? 1.7 : 1) * (st ? 1.25 : 1), rate: 0.9 + m.id % 9 * 0.025, vary: st ? 0.12 : 0.04, ref: 2, roll: 1.4, bus: 'steps', rev: 0.35, prio: 0, wall: false, delay: st ? Math.random() * 0.05 : 0 })) S.steps++;
    }
  };
  S.next = function (s) { wait = s || 0; };              // (tests)
  RP.sys.add('passers', { order: 92.5, clear: function () { S.now = null; wait = 15; }, frame: function (dt, sdt, on) { if (!on || !sdt || !A.ok || !A.ready) return; var q = RP.R.camera.position, g = RP.G.player; if (g && !g.vehicle && !A.indoor) S.walk(q.x, q.y, q.z, sdt); S.acc = (S.acc || 0) + dt; if (S.acc < 0.3) return; var d = S.acc, c = RP.R.camera.position; S.acc = 0; S.tick(c.x, c.y, c.z, d); } });
})();
