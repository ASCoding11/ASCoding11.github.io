/*
 * Who says what (TW.say). Every spoken line is in js/lines.js by id, with its voice clip in assets/audio/vo.
 *   yield TW.say('c1_wake')            waits for the line to finish (returns { done })
 *   TW.say('t_low', { now: 1 })        cuts in; { soft: 1 } is dropped if anybody is talking; { after: 1 } waits its turn (the default)
 *   TW.hush() stops everybody. TW.talking is true while a line plays
 */
(function () {
  'use strict';
  var WHO = TW.WHO = { magni: ['Magni', '#f0b45c'], modi: ['Modi', '#9fc0e6'], ragna: ['Ragna', '#e8d48a'], bersi: ['Bersi', '#cbb79c'], tove: ['Tove', '#f08a70'], thrym: ['Thrym', '#a9d6dc'], busla: ['Busla', '#c9b4e6'], giant: ['Giant', '#a9bcc4'], gate: ['Gatekeeper', '#a9bcc4'], drown: ['From the sea', '#7fb8a4'], eagle: ['The eagle', '#d9c79a'], folk: ['Villager', '#d8cbb0'], rider: ['Rider', '#a9bcc4'] };
  var q = [], cur = null, times = {}; TW.LINES = TW.LINES || {};
  TW.line = function (id) { return TW.LINES[id] || ['', id]; };
  TW.say = function (id, o) {
    o = o || {}; var l = TW.LINES[id], h = { id: id, done: false, o: o }; if (!l) { console.warn('no line ' + id); h.done = true; return h; } if (TW.G.skipping) { h.done = true; return h; }
    if (o.once && times[id]) { h.done = true; return h; } if (o.gap && times[id] && TW.G.time - times[id] < o.gap) { h.done = true; return h; } if (o.soft && (cur || q.length)) { h.done = true; return h; } times[id] = TW.G.time || .001; if (o.now) TW.hush(); q.push(h); if (!cur) next(); return h;
  };
  TW.saying = function () { return cur; };      // (the line that plays now: { id, t, dur, clip })
  TW.hush = function () { if (cur) { if (cur.clip) cur.clip.stop(); cur.done = true; cur = null; } q.forEach(function (h) { h.done = true; }); q = []; TW.talking = false; if (TW.Hud && TW.Hud.sub) TW.Hud.sub(null); };
  function next() {
    cur = q.shift() || null; TW.talking = !!cur; if (!cur) { if (TW.Hud) TW.Hud.sub(null); TW.nowWho = null; TW.emit('line', null, null); return; } var l = TW.LINES[cur.id], w = WHO[l[0]] || ['', '#fff'], s = TW.T(l[1]); cur.t = 0; cur.dur = Math.max(1.3, .55 + s.length * .055); cur.clip = TW.Audio && TW.Audio.voice ? TW.Audio.voice(cur.id, l[0]) : null; if (cur.clip && cur.clip.dur) cur.dur = cur.clip.dur + .22; if (TW.Hud) TW.Hud.sub(TW.T(w[0]), s, w[1]); TW.nowWho = l[0]; TW.emit('line', cur.id, l[0]);
  }
  TW.storyFrame = function (real) { if (!cur || TW.G.paused) return; cur.t += real; if (cur.t >= cur.dur) { cur.done = true; next(); } };
  // what he has to say about his own work, now and then
  function mine() { var P = TW.G.player; return P && !P.dead && !TW.G.cine && TW.test !== 'mute'; } function any(p, n, o) { if (mine()) TW.say(p + (1 + Math.floor(Math.random() * n)), Object.assign({ soft: 1 }, o)); }
  TW.on('kneel', function () { if (!TW.save.knelt && mine()) { TW.save.knelt = 1; TW.writeSave(); TW.slow(.35, .7); TW.say('x_k1', { soft: 1 }); } }); TW.on('finish', function () { if (Math.random() < .5) TW.after(1.1, function () { any('x_f', 4, { gap: 25 }); }); }); TW.on('slip', function () { if (Math.random() < .5) any('x_s', 3, { gap: 18 }); }); TW.on('found', function (f) { if (f.kind === 'stone' && Math.random() < .6) TW.after(4, function () { any('x_v', 2, { gap: 400 }); }); });
  TW.resetLines = function () { TW.hush(); times = {}; };
})();
