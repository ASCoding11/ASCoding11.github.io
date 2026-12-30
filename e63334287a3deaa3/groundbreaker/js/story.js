/*
 * Who says what (GB.say). Every spoken line is in js/lines.js by id, with its recorded clip in assets/audio/vo*.
 *   yield GB.say('c1_wake')            waits for the line to finish (returns { done })
 *   GB.say('x', { now: 1 })            cuts in; { soft: 1 } is dropped if anybody is talking; { after: 1 } waits its turn (the default); once, gap (s)
 *   GB.hush() stops everybody. GB.talking is true while a line plays; GB.speaker is the actor name whose mouth is moving
 */
(function () {
  'use strict';
  var cur = null, q = [], times = {}; GB.talking = false; GB.LINES = GB.LINES || {};
  GB.WHO = { rafa: ['Rafa', '#ff8a6e'], mari: ['Marisol', '#a6dcae'], mari2: ['Mainstay', '#a6dcae'], olu: ['Olu', '#ffd45e'], dot: ['Dot', '#8fd3e8'], hush: ['Hush', '#d9c2f5'], ruth: ['Captain Adeyemi', '#ffb27a'], tally: ['The Tally', '#fff4dc'], radio: ['Radio', '#c9d6da'], man: ['Man', '#e8dcc6'], salas: ['Mr. Salas', '#e8dcc6'], woman: ['Woman', '#e8dcc6'], kid: ['Boy', '#e8dcc6'], girl: ['Girl', '#e8dcc6'] };
  GB.say = function (id, o) {
    o = o || {}; var l = GB.LINES[id], h = { id: id, done: false, o: o }; if (!l) { console.warn('no line ' + id); h.done = true; return h; } if (GB.G.skipping) { h.done = true; return h; }
    if (o.once && times[id] || o.gap && times[id] && GB.G.time - times[id] < o.gap || o.soft && (cur || q.length)) { h.done = true; return h; } times[id] = GB.G.time || .001; if (o.now) GB.hush(); q.push(h); if (!cur) next(); return h;
  };
  GB.hush = function () { if (cur) { if (cur.clip) cur.clip.stop(); cur.done = true; cur = null; } q.forEach(function (h) { h.done = true; }); q = []; GB.talking = false; GB.speaker = null; if (GB.Hud && GB.Hud.sub) GB.Hud.sub(null); };
  function next() {
    cur = q.shift() || null; GB.talking = !!cur; if (!cur) { GB.speaker = null; if (GB.Hud) GB.Hud.sub(null); GB.emit('line', null, null); return; } var l = GB.LINES[cur.id], w = GB.WHO[l[0]] || ['', '#fff'], s = GB.t(l[1]); cur.t = 0; cur.dur = Math.max(1.3, .55 + s.length * .055); cur.clip = GB.Audio && GB.Audio.voice ? GB.Audio.voice(cur.id, l[0]) : null; if (cur.clip && cur.clip.dur) cur.dur = cur.clip.dur + .22; GB.speaker = l[0]; if (GB.Hud) GB.Hud.sub(GB.t(w[0]), s, w[1]); GB.emit('line', cur.id, l[0]);
  }
  GB.storyFrame = function (real) { if (!cur || GB.G.paused) return; cur.t += real; if (cur.t >= cur.dur) { cur.done = true; next(); } };
  GB.resetLines = function () { GB.hush(); times = {}; };
})();
