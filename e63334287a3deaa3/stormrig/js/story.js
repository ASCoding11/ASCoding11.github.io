/*
 * Who says what (SR.say). Every spoken line is in js/lines.js by id, with its voice clip in assets/audio/vo.
 *   yield SR.say('c1_wake')            waits for the line to finish (returns { done })
 *   SR.say('t_low', { now: 1 })        cuts in; { soft: 1 } is dropped if anybody is talking; { after: 1 } waits its turn (the default)
 *   SR.hush() stops everybody. SR.talking is true while a line plays
 *   yield SR.slide('wake')             what a skipped scene was about, on a plain dark page (SR.GIST in js/lines.js). The world stands still behind it until a press
 */
(function () {
  'use strict';
  var WHO = SR.WHO = { kit: ['Kit', '#f6eddc'], tern: ['Tern', '#a9dcec'], mor: ['Morwenna', '#ffc65c'], vane: ['Harbourmaster Vane', '#e3c9ff'], wr: ['Wrecker', '#ff9a62'], fore: ['Foreman', '#ff9a62'], den: ['Denzil', '#c8e6a0'], jago: ['Jago', '#c8e6a0'], tam: ['Tamsin', '#c8e6a0'], horn: ['Speaking pipe', '#ffc65c'] };
  var q = [], cur = null, times = {}; SR.LINES = SR.LINES || {};
  SR.line = function (id) { return SR.LINES[id] || ['', id]; };
  SR.say = function (id, o) {
    o = o || {}; var l = SR.LINES[id], h = { id: id, done: false, o: o }; if (!l) { console.warn('no line ' + id); h.done = true; return h; }
    if (o.once && times[id]) { h.done = true; return h; } if (o.gap && times[id] && SR.G.time - times[id] < o.gap) { h.done = true; return h; } if (o.soft && (cur || q.length)) { h.done = true; return h; } times[id] = SR.G.time || .001; if (o.now) SR.hush(); q.push(h); if (!cur) next(); return h;
  };
  SR.hush = function () { if (cur) { if (cur.clip) cur.clip.stop(); cur.done = true; cur = null; } q.forEach(function (h) { h.done = true; }); q = []; SR.talking = false; if (SR.Hud && SR.Hud.sub) SR.Hud.sub(null); };
  function next() {
    cur = q.shift() || null; SR.talking = !!cur; if (!cur) { if (SR.Hud) SR.Hud.sub(null); SR.emit('line', null, null, null); return; } var l = SR.LINES[cur.id], w = WHO[l[0]] || ['', '#fff'], s = SR.T(l[1]); cur.t = 0; cur.dur = Math.max(1.3, .55 + s.length * .055); cur.clip = SR.Audio && SR.Audio.voice ? SR.Audio.voice(cur.id, l[0]) : null; if (cur.clip && cur.clip.dur) cur.dur = cur.clip.dur + .22; if (SR.Hud) SR.Hud.sub(SR.T(w[0]), s, w[1]); SR.emit('line', cur.id, l[0], cur.o);
  }
  // how far the line has got, by the sound itself where there is any (the faces go by this)
  SR.lineTime = function () { if (!cur) return 99; var c = cur.clip, t = c && c.time ? c.time() : null; return t != null ? t : c && cur.t < .5 ? 0 : cur.t; };
  SR.storyFrame = function (real) { if (!cur || SR.G.paused) return; cur.t += real; if (cur.t >= cur.dur) { cur.done = true; next(); } };
  // one press goes on (jump, Enter, a click, or a finger anywhere), but not the one that skipped the scene, nor one from the pause menu
  SR.slide = function (id) { var l = SR.GIST[id], h = { id: id, done: !l, t: 0, taps: SR.In.taps }; if (!l) { console.warn('no gist ' + id); return h; } SR.sliding = h; SR.Hud.slide(l); return h; };
  SR.slideFrame = function (real) {
    var h = SR.sliding, I = SR.In; h.t += real; if (h.t < .4) { h.taps = I.taps; return; } if (!I.pressed('jump') && !I.pressed('ok') && !I.pressed('fire') && I.taps === h.taps) return;
    I.spend('jump'); I.spend('fire'); SR.sliding = null; h.done = true; SR.Hud.slide(null); if (SR.Audio) SR.Audio.play('uiTick', { vol: 1 });
  };
  SR.on('levelClear', function () { if (SR.sliding) { SR.sliding = null; SR.Hud.slide(null); } });
  SR.resetLines = function () { SR.hush(); times = {}; };
})();
