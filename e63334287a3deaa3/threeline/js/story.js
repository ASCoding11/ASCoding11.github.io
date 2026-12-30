/*
 * Who says what (TL.say). Every line is in js/script.js by id, with its recorded voice in assets/audio/vo*.bin.
 *   yield TL.say('c1_a')               waits for it to finish
 *   { now: 1 } cuts in · { soft: 1 } is dropped if anybody is talking · { once: 1 } · { gap: seconds }
 */
(function () {
  'use strict';
  var WHO = TL.WHO = { marlow: ['Marlow', '#c3d66e'], dez: ['Dez', '#ff7db4'], pip: ['Pip', '#ffd447'], ada: ['Ada Quill', '#cfc4ff'], nell: ['Nell Quill', '#b7e0b0'], benny: ['Benny', '#e8c9a0'], jo: ['Jo', '#e8c9a0'], mags: ['Mags', '#8fe0ee'], win: ['Win', '#8fe0ee'], mum: ['Mum', '#bfe0ff'], teo: ['Teo', '#bfe0ff'], crake: ['Tolly Crake', '#ff9a62'], halogen: ['Halogen', '#ffe27a'], clip: ['Clipper', '#ff9a62'], glow: ['Glowjack', '#7fe9ff'], folk: ['Somebody', '#f6efdf'] };
  var q = [], cur = null, times = {}; TL.LINES = TL.LINES || {};
  TL.say = function (id, o) { o = o || {}; var l = TL.LINES[id], h = { id: id, done: false, o: o }; if (!l) { console.warn('no line ' + id); h.done = true; return h; } if (o.once && times[id] || o.gap && times[id] && TL.G.time - times[id] < o.gap || o.soft && (cur || q.length)) { h.done = true; return h; } times[id] = TL.G.time || .001; if (o.now) TL.hush(); q.push(h); if (!cur) next(); return h; };
  TL.hush = function () { if (cur) { if (cur.clip) cur.clip.stop(); cur.done = true; cur = null; } q.forEach(function (h) { h.done = true; }); q = []; TL.talking = false; TL.emit('line', null, null); if (TL.Hud && TL.Hud.sub) TL.Hud.sub(null); };
  TL.lastWord = function () { q.forEach(function (h) { h.done = true; }); q = []; };   // whoever is talking finishes, and nobody starts after them
  function next() { cur = q.shift() || null; TL.talking = !!cur; if (!cur) { TL.Hud.sub(null); TL.emit('line', null, null); return; } var l = TL.LINES[cur.id], w = WHO[l[0]] || ['', '#fff'], s = TL.T(l[1]); cur.t = 0; cur.dur = Math.max(1.3, .55 + s.length * .058); cur.clip = TL.Audio && TL.Audio.voice ? TL.Audio.voice(cur.id, l[0]) : null; if (cur.clip) cur.dur = cur.clip.dur + .22; TL.Hud.sub(s, TL.T(w[0]), w[1]); TL.emit('line', cur.id, l[0]); }
  TL.storyFrame = function (real) { if (!cur || TL.G.paused) return; cur.t += real; if (cur.t >= cur.dur) { cur.done = true; next(); } };
  TL.resetLines = function () { TL.hush(); times = {}; };
})();
