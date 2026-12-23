/*
 * Who says what (GB.say). Every spoken line is in js/lines.js by id, with its voice clip in assets/audio/vo.
 *   yield GB.say('c1_wake')            waits for the line to finish (returns { done })
 *   GB.say('t_low', { now: 1 })        cuts in; { soft: 1 } is dropped if anybody is talking; { after: 1 } waits its turn (the default)
 *   GB.hush() stops everybody. GB.talking is true while a line plays
 */
(function () {
  'use strict';
  var WHO = GB.WHO = { kit: ['Kit', '#f6eddc'], tern: ['Tern', '#a9dcec'], mor: ['Morwenna', '#ffc65c'], vane: ['Harbourmaster Vane', '#e3c9ff'], wr: ['Wrecker', '#ff9a62'], fore: ['Foreman', '#ff9a62'], den: ['Denzil', '#c8e6a0'], jago: ['Jago', '#c8e6a0'], tam: ['Tamsin', '#c8e6a0'], horn: ['Speaking pipe', '#ffc65c'] };
  var q = [], cur = null, times = {}; GB.LINES = GB.LINES || {};
  GB.line = function (id) { return GB.LINES[id] || ['', id]; };
  GB.say = function (id, o) {
    o = o || {}; var l = GB.LINES[id], h = { id: id, done: false, o: o }; if (!l) { console.warn('no line ' + id); h.done = true; return h; }
    if (o.once && times[id]) { h.done = true; return h; } if (o.gap && times[id] && GB.G.time - times[id] < o.gap) { h.done = true; return h; } if (o.soft && (cur || q.length)) { h.done = true; return h; } times[id] = GB.G.time || .001; if (o.now) GB.hush(); q.push(h); if (!cur) next(); return h;
  };
  GB.hush = function () { if (cur) { if (cur.clip) cur.clip.stop(); cur.done = true; cur = null; } q.forEach(function (h) { h.done = true; }); q = []; GB.talking = false; if (GB.Hud && GB.Hud.sub) GB.Hud.sub(null); };
  function next() {
    cur = q.shift() || null; GB.talking = !!cur; if (!cur) { if (GB.Hud) GB.Hud.sub(null); GB.emit('line', null, null); return; } var l = GB.LINES[cur.id], w = WHO[l[0]] || ['', '#fff'], s = GB.T(l[1]); cur.t = 0; cur.dur = Math.max(1.3, .55 + s.length * .055); cur.clip = GB.Audio && GB.Audio.voice ? GB.Audio.voice(cur.id, l[0]) : null; if (cur.clip && cur.clip.dur) cur.dur = cur.clip.dur + .22; if (GB.Hud) GB.Hud.sub(GB.T(w[0]), s, w[1]); GB.emit('line', cur.id, l[0]);
  }
  GB.storyFrame = function (real) { if (!cur || GB.G.paused) return; cur.t += real; if (cur.t >= cur.dur) { cur.done = true; next(); } };
  GB.resetLines = function () { GB.hush(); times = {}; };
})();
