/*
 * Who says what (TL.say). Every spoken line is in js/lines.js by id, with its voice clip in assets/audio/vo.
 *   yield TL.say('c1_wake')            waits for the line to finish (returns { done })
 *   TL.say('t_low', { now: 1 })        cuts in; { soft: 1 } is dropped if anybody is talking; { after: 1 } waits its turn (the default)
 *   TL.hush() stops everybody. TL.talking is true while a line plays
 */
(function () {
  'use strict';
  var WHO = TL.WHO = { kit: ['Kit', '#f6eddc'], tern: ['Tern', '#a9dcec'], mor: ['Morwenna', '#ffc65c'], vane: ['Harbourmaster Vane', '#e3c9ff'], wr: ['Wrecker', '#ff9a62'], fore: ['Foreman', '#ff9a62'], den: ['Denzil', '#c8e6a0'], jago: ['Jago', '#c8e6a0'], tam: ['Tamsin', '#c8e6a0'], horn: ['Speaking pipe', '#ffc65c'] };
  var q = [], cur = null, times = {}; TL.LINES = TL.LINES || {};
  TL.line = function (id) { return TL.LINES[id] || ['', id]; };
  TL.say = function (id, o) {
    o = o || {}; var l = TL.LINES[id], h = { id: id, done: false, o: o }; if (!l) { console.warn('no line ' + id); h.done = true; return h; }
    if (o.once && times[id]) { h.done = true; return h; } if (o.gap && times[id] && TL.G.time - times[id] < o.gap) { h.done = true; return h; } if (o.soft && (cur || q.length)) { h.done = true; return h; } times[id] = TL.G.time || .001; if (o.now) TL.hush(); q.push(h); if (!cur) next(); return h;
  };
  TL.hush = function () { if (cur) { if (cur.clip) cur.clip.stop(); cur.done = true; cur = null; } q.forEach(function (h) { h.done = true; }); q = []; TL.talking = false; if (TL.Hud && TL.Hud.sub) TL.Hud.sub(null); };
  function next() {
    cur = q.shift() || null; TL.talking = !!cur; if (!cur) { if (TL.Hud) TL.Hud.sub(null); TL.emit('line', null, null); return; } var l = TL.LINES[cur.id], w = WHO[l[0]] || ['', '#fff'], s = TL.T(l[1]); cur.t = 0; cur.dur = Math.max(1.3, .55 + s.length * .055); cur.clip = TL.Audio && TL.Audio.voice ? TL.Audio.voice(cur.id, l[0]) : null; if (cur.clip && cur.clip.dur) cur.dur = cur.clip.dur + .22; if (TL.Hud) TL.Hud.sub(TL.T(w[0]), s, w[1]); TL.emit('line', cur.id, l[0]);
  }
  TL.storyFrame = function (real) { if (!cur || TL.G.paused) return; cur.t += real; if (cur.t >= cur.dur) { cur.done = true; next(); } };
  TL.resetLines = function () { TL.hush(); times = {}; };
})();
