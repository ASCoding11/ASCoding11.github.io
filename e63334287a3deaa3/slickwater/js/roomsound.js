/*
 * What happens in a room and is heard once (RP.RoomSound): the house claps at the Monarch, the curtain goes up and down, eight pairs of shoes on the boards, feet on the marble of Grand Central, the whisper
 * that comes round the corner of its low hall, hands at The Cellar when a song is over. All of it is made in js/signature.js, out of noise and tones; the steps are those of js/audio.js.
 *
 *   A room that wants the hands of its guests says RP.emit('applause', { pos, people, room }): the bigger the house, the louder and the longer.
 *   RP.RoomSound.log   what was heard, [name, second], for tests/rooms-heard.js
 */
(function () {
  'use strict';
  var A = RP.Audio, S = RP.RoomSound = { log: [] }, was = -1, told = null, feet = new WeakMap(), now = 0, _p = { x: 0, y: 0, z: 0 };
  var NEED = { monarch: ['clapping', 'curtain'], concourse: ['whisper'], cellar: ['clapping'] };
  function once(n, p, g, o) { if (RP.Signature.once(n, p, g, o)) S.log.push([n, +now.toFixed(1)]); }
  function clap(p, people, k) { once('clapping', p, 0.75 * k * Math.min(1, 0.3 + people / 30), { ref: 9, rev: 0.5 }); }

  // the nearest few who walk: a step every 0.72 m of the way they really go
  function steps(L, mat, dt, loud) {
    var c = RP.R.camera.position, i, h, q, d, n = 0; for (i = 0; i < L.length; i++) {
      h = L[i]; if (!h || h.hid || !(h.speed > 0.2)) continue; d = Math.hypot(h.pos.x - c.x, h.pos.y + 1.5 - c.y, h.pos.z - c.z); if (d > 26) continue;
      q = feet.get(h); if (q == null) q = Math.random() * 0.72; q += h.speed * dt; if (q > 0.72) { q %= 0.72; if (n < 3) { n++; S.steps = (S.steps || 0) + 1; A.step(mat, h.pos, loud); } } feet.set(h, q);
    }
  }
  function show(r, dt) {      // js/rooms/monarch.js tells how far the number is
    var M = RP.Monarch, t = M.t, p = r.points.stage, scared = M.cast.some(function (h) { return h.hid; }), full = M.folk.length; if (t < was - 1) was = -1;
    function at(s) { return was >= 0 && was < s && t >= s && t < s + 1.5; }      // (not when a test jumps ahead)
    if (!scared && t >= 0) {
      if (at(1.2) || at(61.5)) once('curtain', p, 0.5, { ref: 9, rev: 0.4 }); [14.2, 26.2, 38.2].forEach(function (s) { if (at(s)) clap(house(M, p), full, 0.45); }); if (at(54.6)) clap(house(M, p), full, 1); if (at(59)) clap(house(M, p), full, 0.8);
      steps(M.cast, 'wood', dt, 0.8);
    }
    was = t;
  }
  function house(M, p) { var x = 0, y = 0, z = 0, n = 0; M.folk.forEach(function (h) { x += h.pos.x; y += h.pos.y; z += h.pos.z; n++; }); if (!n) return p; _p.x = x / n; _p.y = y / n + 1; _p.z = z / n; return _p; }      // (from the middle of those who sit there)
  function hall(r, dt) { var C = RP.Concourse; if (told != null && C.told && !told) once('whisper', r.points.whisper, 0.5, { ref: 1.6, rev: 0.25 }); told = C.told; steps(C.folk, 'stone', dt, 0.7); }

  S.tick = function (dt) {
    now += dt; var r = RP.Rooms && RP.Rooms.here, n = r && NEED[r.id], i; if (!n) { was = -1; told = null; return; } for (i = 0; i < n.length; i++) RP.Signature.ready(n[i]); if (S.log.length > 60) S.log.shift();
    if (r.id === 'monarch' && RP.Monarch) show(r, dt); else if (r.id === 'concourse' && RP.Concourse) hall(r, dt);
  };
  RP.on('applause', function (q) { var r = RP.Rooms && RP.Rooms.here; if (q && r && r.id === q.room && q.people > 0) clap(q.pos, q.people, 0.7); });
  RP.sys.add('roomsound', { order: 92.8, clear: function () { was = -1; told = null; }, frame: function (dt, sdt, live) { if (live && A.ok && A.ready && RP.Signature) S.tick(sdt); } });
})();
