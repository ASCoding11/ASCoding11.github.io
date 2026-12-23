/*
 * Who says what (TW.say). Every spoken line is in js/lines.js by id, with its voice clip in assets/audio/vo.
 *   yield TW.say('c1_wake')            waits for the line to finish (returns { done })
 *   TW.say('t_low', { now: 1 })        cuts in; { soft: 1 } is dropped if anybody is talking; { after: 1 } waits its turn (the default)
 *   TW.hush() stops everybody. TW.talking is true while a line plays
 */
(function () {
  'use strict';
  var WHO = TW.WHO = { kit: ['Kit', '#f6eddc'], tern: ['Tern', '#a9dcec'], mor: ['Morwenna', '#ffc65c'], vane: ['Harbourmaster Vane', '#e3c9ff'], wr: ['Wrecker', '#ff9a62'], fore: ['Foreman', '#ff9a62'], den: ['Denzil', '#c8e6a0'], jago: ['Jago', '#c8e6a0'], tam: ['Tamsin', '#c8e6a0'], horn: ['Speaking pipe', '#ffc65c'] };
  var q = [], cur = null, times = {}; TW.LINES = TW.LINES || {};
  TW.line = function (id) { return TW.LINES[id] || ['', id]; };
  TW.say = function (id, o) {
    o = o || {}; var l = TW.LINES[id], h = { id: id, done: false, o: o }; if (!l) { console.warn('no line ' + id); h.done = true; return h; }
    if (o.once && times[id]) { h.done = true; return h; } if (o.gap && times[id] && TW.G.time - times[id] < o.gap) { h.done = true; return h; } if (o.soft && (cur || q.length)) { h.done = true; return h; } times[id] = TW.G.time || .001; if (o.now) TW.hush(); q.push(h); if (!cur) next(); return h;
  };
  TW.hush = function () { if (cur) { if (cur.clip) cur.clip.stop(); cur.done = true; cur = null; } q.forEach(function (h) { h.done = true; }); q = []; TW.talking = false; if (TW.Hud && TW.Hud.sub) TW.Hud.sub(null); };
  function next() {
    cur = q.shift() || null; TW.talking = !!cur; if (!cur) { if (TW.Hud) TW.Hud.sub(null); TW.emit('line', null, null); return; } var l = TW.LINES[cur.id], w = WHO[l[0]] || ['', '#fff'], s = TW.T(l[1]); cur.t = 0; cur.dur = Math.max(1.3, .55 + s.length * .055); cur.clip = TW.Audio && TW.Audio.voice ? TW.Audio.voice(cur.id, l[0]) : null; if (cur.clip && cur.clip.dur) cur.dur = cur.clip.dur + .22; if (TW.Hud) TW.Hud.sub(TW.T(w[0]), s, w[1]); TW.emit('line', cur.id, l[0]);
  }
  TW.storyFrame = function (real) { if (!cur || TW.G.paused) return; cur.t += real; if (cur.t >= cur.dur) { cur.done = true; next(); } };
  TW.resetLines = function () { TW.hush(); times = {}; };
})();
