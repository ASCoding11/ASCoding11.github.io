/*
 * Everything that is not play (TW.Menu): the title, chapters, settings, pause, the end of a chapter, going down and getting up.
 *   Menu.play(id, cp) starts chapter 1..5, 'yard' (the practice yard) (from save point cp) · Menu.pick(id): the same, but asks where from if one is part of the way through · Menu.done(stats) chapter finished · Menu.fail(line)
 *   Menu.title() · TW.Levels[id]() gives the level (js/levels/*.js)
 */
(function () {
  'use strict';
  var G = TW.G, N = TW.Menu = { at: 'boot' }, root, load, busy = false; TW.Levels = TW.Levels || {};
  N.CH = [null, ['The last feast', 'Eleven guests too many, and one hammer.'], ['Low tide', 'A fishing village. No thunder. A leaking boat.'], ['The wrong bride', 'He wants a bride for it. Fetch a veil.'], ['Wheels', 'Two goats, one axle, no brakes.'], ['Nine steps', 'The sea stands up.']]; N.NAME = { yard: 'The practice yard', hold: 'The long night' };
  var ORDER = [1, 2, 3, 4, 5];
  function h(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function txt(s, v) { return TW.T(s, v).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
  function btn(label, fn, cls, sub) { var b = h('button', cls || '', '<span>' + txt(label) + '</span>' + (sub ? '<em>' + txt(sub) + '</em>' : '')); b.type = 'button'; b.addEventListener('click', function () { A('uiOk'); fn(); }); b.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') b.focus({ preventScroll: true }); }); b.addEventListener('focus', function () { A('uiTick', .4); }); return b; }
  function A(n, v) { if (TW.Audio) TW.Audio.play(n, { vol: v || .7 }); }
  N.put = function (name, el, back) { N.back = back; show(name, el); }; function show(name, el) { root.innerHTML = ''; N.at = name; root.className = name || ''; if (el) { root.appendChild(el); var f = el.querySelector('[data-first],button'); if (f && !TW.touch) setTimeout(function () { f.focus({ preventScroll: true }); }, 40); } document.body.classList.toggle('menu', !!name); }
  N.init = function (host) {
    root = host; load = document.getElementById('load');
    TW.on('pauseKey', function () { if (N.at === 'pause') N.resume(); else if (/^(set|ctl|runes|stones)$/.test(N.at) && G.running) N.pause(); else if (!N.at && G.running && !G.noPause) N.pause(); }); TW.on('wantPause', function () { if (!N.at && G.running && !G.noPause) N.pause(); });
    document.addEventListener('visibilitychange', function () { if (document.hidden && G.running && !N.at && !TW.test) N.pause(); });
    root.addEventListener('keydown', function (e) { var l = Array.prototype.slice.call(root.querySelectorAll('button,input,select')), i = l.indexOf(document.activeElement); if (e.code === 'ArrowDown' || e.code === 'ArrowUp') { if (document.activeElement && /INPUT|SELECT/.test(document.activeElement.tagName) && document.activeElement.type !== 'checkbox' && e.code === '') return; e.preventDefault(); i = (i + (e.code === 'ArrowDown' ? 1 : -1) + l.length) % l.length; l[i].focus(); } else if (e.code === 'Escape') { if (N.at === 'pause') { e.stopPropagation(); } else if (N.back) { e.preventDefault(); N.back(); } } });
  };
  // a pad can work the menus too
  var padWait = 0; N.frame = function (real) { if (!N.at || TW.In.dev !== 'pad') return; padWait -= real; var l = Array.prototype.slice.call(root.querySelectorAll('button,input')), i = l.indexOf(document.activeElement), d = TW.In.move.y > .5 ? -1 : TW.In.move.y < -.5 ? 1 : 0; if (d && padWait <= 0) { padWait = .22; (l[(i + d + l.length) % l.length] || l[0]).focus(); } if (!d) padWait = 0; if (TW.In.take('jump') && l[i]) l[i].click(); };

  function mark() { return '<div class="word"><svg viewBox="0 -7 220 99" aria-hidden="true"><path d="M110 9a6 6 0 1 1 .1 0M103 20v23c-7 3-22 4-40 10l4 17c16-3 30-2 43 10 13-12 27-13 43-10l4-17c-18-6-33-7-40-10V20z"/><path class="b" d="M74 60c10-1 18 4 24 1s4-10-2-9 2 11 14 13c12-2 20-14 14-13s-8 6-2 9 14-2 24-1"/><path d="M4 74c12 0 14-10 24-10s10 9 20 9M216 74c-12 0-14-10-24-10s-10 9-20 9"/></svg><h1>' + TW.GAME_NAME + '</h1></div>'; }
  N.title = function () {
    busy = true; TW.hush(); if (TW.Hud) { TW.Hud.show(false); TW.Hud.clear(); } TW.In.unlock(); G.paused = false; curtain(1); var go = function () { busy = false; curtain(0); draw(); };
    if (TW.Levels.title) TW.Main.start(TW.Levels.title(), {}, bar).then(function () { G.cine = true; go(); }).catch(oops); else { TW.Main.clear(); go(); }
    function draw() {
      var b = h('div', 'ttl', mark()), l = h('div', 'list'), s = TW.save, any = s.done[1] || s.ch > 1 || s.cp; N.back = null; var c0 = N.CH[s.cpc] ? s.cpc : Math.min(5, s.ch); if (any) l.appendChild(btn('Continue', function () { if (s.cp || !s.at[c0]) N.play(c0, c0 === s.cpc ? s.cp : 0, 'story'); else N.pick(c0, draw); }, 'go', N.CH[c0][0])); l.appendChild(btn(any ? 'Start again' : 'Begin', function () { N.play(1, 0, 'story'); }, any ? '' : 'go')); l.appendChild(btn('Chapters', N.chapters)); if (any) l.appendChild(btn('Runes', function () { TW.Runes.page(N.title2); }, TW.Runes.can() ? 'lit' : '')); if (TW.Levels.hold) { var bh = s.best.hold; l.appendChild(btn('The long night', function () { N.play('hold'); }, '', bh ? TW.T('Best: hour {h}, {n} felled', { h: bh.h, n: bh.k }) : 'Hold the yard until dawn')); } if (TW.Levels.yard) l.appendChild(btn('Practice yard', function () { N.play('yard'); })); l.appendChild(btn('Settings', function () { N.settings(N.title2); })); l.appendChild(btn('Controls', function () { N.controls(N.title2); }));
      b.appendChild(l); b.appendChild(h('p', 'foot', '<a href="/e63334287a3deaa3/">' + txt('Back Room') + '</a><a href="CREDITS.md">' + txt('Credits') + '</a>' + (window.TW_PREVIEW ? '<span>' + txt('Preview build') + '</span>' : ''))); if (window.TW_PREVIEW && s.ch < 5) { var o = btn('Open every chapter (preview)', function () { s.cpc = s.cpc || s.ch; s.ch = 5; [1, 2, 3, 4].forEach(function (c) { s.done[c] = s.done[c] || { t: 0 }; }); TW.writeSave(); draw(); }, 'tiny'); b.appendChild(o); } show('title', b); N.title2 = draw;
    }
  };
  N.chapters = function () {
    var b = h('div', 'pane'), l = h('div', 'chs'); b.appendChild(h('h2', '', txt('Chapters'))); ORDER.forEach(function (c) { var open = c <= TW.save.ch || TW.save.done[c], d = TW.save.done[c], e = btn(N.CH[c][0], function () { N.pick(c); }, 'ch', open && TW.save.at[c] ? 'You are part of the way through it' : open ? N.CH[c][1] : 'Finish the chapter before it first'); e.disabled = !open; e.insertBefore(h('i', '', String(c)), e.firstChild); if (d && d.t) e.appendChild(h('u', '', time(d.t))); l.appendChild(e); }); b.appendChild(l); b.appendChild(btn('Back', N.title2, 'back')); N.back = N.title2; show('chapters', b);
  };
  // part of the way through that one: carry on, or from the start? Begun again since, the story stands before the furthest point: then Carry on is the story's place, where Continue goes too, and the furthest is asked for by name
  N.pick = function (c, back) { var s = TW.save, far = s.at[c], at = c === s.cpc && s.cp || far, b; if (!at) return N.play(c); b = h('div', 'pane'); b.appendChild(h('h2', '', txt(N.CH[c][0]))); b.appendChild(h('p', '', txt('You are part of the way through it'))); b.appendChild(btn('Carry on', function () { N.play(c, at); }, 'go')); if (far > at) b.appendChild(btn('From your furthest save point', function () { N.play(c, far); })); b.appendChild(btn('From the start', function () { N.play(c, 0, 'anew'); })); b.appendChild(btn('Back', back || N.chapters, 'back')); N.back = back || N.chapters; show('pick', b); };
  function time(s) { s = Math.round(s); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }

  // ------------------------------------------------------------------ where one is, written down
  // Every chapter keeps its own place, and the story has one more that only the story's own run moves: an older chapter played again never takes it. Nothing is written before a run's first
  // save point, so a wrong tap loses nothing. how: 'story' (Continue, Begin, Start again), 'anew' (this chapter from its start: its old place goes at the first save point), or nothing
  function placed(id, cp) {
    var s = TW.save, t = N.whole ? Math.max(1, Math.round(N.time + G.time)) : 0; if (typeof id !== 'number' || !cp) return;
    if (N.how === 'anew' || !(s.at[id] > cp)) { s.at[id] = cp; s.tm[id] = t; } if (N.story) { s.cpc = id; s.cp = cp; s.ct = t; } TW.writeSave();
  }
  // the time goes on from where it stood at that save point. Not known (a place from an older version): then this run gives no best time
  function begun(id, cp, how) {
    var s = TW.save, t = !cp ? 0 : id === s.cpc && cp === s.cp && s.ct || s.at[id] === cp && s.tm[id] || 0; N.how = how; N.whole = !cp || t > 0; N.time = t;
    N.story = how === 'story' || id === s.cpc || !s.cp && s.cpc < 2 || id === s.ch && !s.done[id] || !!s.done[5];   // (after the end: whatever was played last)
  }
  function ended(id, t) {
    var s = TW.save, d = s.done[id] || {}; if (N.whole) d.t = d.t ? Math.min(d.t, t) : t; s.done[id] = d; s.ch = Math.max(s.ch, Math.min(5, id + 1)); delete s.at[id]; delete s.tm[id];
    if (N.story) { s.cpc = Math.min(5, id + 1); s.cp = s.ct = 0; } TW.writeSave();
  }
  // on: the same run goes on, from its last save point
  N.play = function (id, cp, how, on) {
    if (busy) return; if (!on) TW.falls = 0; busy = true; var mk = TW.Levels[id]; if (!mk) { busy = false; return; } if (TW.Audio && TW.Audio.init) TW.Audio.init(); show(null); N.id = id; N.cp = cp || 0; TW.resetLines(); if (TW.Hud) { TW.Hud.show(false); TW.Hud.clear(); } TW.In.lock(); curtain(1, typeof id === 'number' ? id : '', N.NAME[id] || N.CH[id][0]); bar(0);
    if (!on) begun(id, cp || 0, how); G.cine = false; G.noPause = false;
    return TW.Main.start(mk(), { cp: cp || 0 }, bar).then(function () { busy = false; curtain(0); if (TW.Hud) TW.Hud.show(true); }).catch(oops);
  };
  N.checkpoint = function (i) { if (i !== N.cp) TW.falls = 0; placed(N.id, i); N.cp = i; if (TW.Hud && i) TW.Hud.toast('Saved', 1); };
  N.retry = function () { if (busy) return; placed(N.id, N.cp); N.time = N.cp ? N.time + G.time : 0; N.play(N.id, N.cp || 0, N.how, true); };   // (before the first save point it is the chapter from its start, and the clock too)
  function oops(e) { console.error(e && e.stack || e); busy = false; curtain(0); var b = h('div', 'pane'); b.appendChild(h('h2', '', txt('That did not load'))); b.appendChild(h('p', '', txt('Check the connection and try again.'))); b.appendChild(btn('Try again', function () { location.reload(); }, 'go')); show('oops', b); }
  function curtain(on, n, name) { load.classList.toggle('on', !!on); if (on) { load.querySelector('small').textContent = n ? TW.T('Chapter {n}', { n: n }) : ''; load.querySelector('b').textContent = name ? TW.T(name) : ''; } }
  function bar(k) { load.querySelector('i').style.transform = 'scaleX(' + Math.max(.02, Math.min(1, k)) + ')'; } N.bar = bar; N.curtain = curtain;

  N.pause = function () {
    if (busy) return; TW.Main.pause(true); TW.In.unlock(); if (TW.Audio) TW.Audio.hold && TW.Audio.hold(true); var b = h('div', 'pane'); b.appendChild(h('h2', '', txt('Paused'))); if (TW.Hud.goalText) b.appendChild(h('p', 'now', txt(TW.Hud.goalText))); b.appendChild(btn('Resume', N.resume, 'go')); b.appendChild(btn('Runes', function () { TW.Runes.page(N.pause); }, TW.Runes.can() ? 'lit' : '')); b.appendChild(btn('Carved stones', function () { TW.Runes.stones(N.pause); })); b.appendChild(btn('Restart from the last save point', N.retry)); b.appendChild(btn('Settings', function () { N.settings(N.pause); })); b.appendChild(btn('Controls', function () { N.controls(N.pause); })); b.appendChild(btn('Quit to title', function () { TW.Main.pause(true); N.title(); })); N.back = null; show('pause', b);
  };
  N.resume = function () { show(null); if (TW.Audio && TW.Audio.hold) TW.Audio.hold(false); TW.Main.pause(false); };

  var SETS = [['volume', 'Volume', 0, 1], ['music', 'Music', 0, 1], ['voice', 'Voices', 0, 1], ['sens', 'Look speed', .3, 2.5], ['invertY', 'Flip up and down'], ['assist', 'Aim help'], ['subtitles', 'Subtitles'], ['shake', 'Screen shake'], ['flashes', 'Bright flashes'], ['vibrate', 'Vibration'], ['difficulty', 'Difficulty', [['easy', 'Easy'], ['normal', 'Normal'], ['hard', 'Hard']]], ['quality', 'Graphics', [['', 'Automatic'], ['low', 'Low'], ['medium', 'Medium'], ['high', 'High']]]];
  N.settings = function (back) {
    var b = h('div', 'pane set'), f = h('div', 'rows'), st = TW.settings; b.appendChild(h('h2', '', txt('Settings'))); SETS.forEach(function (s) {
      var r = h('label', 'row', '<span>' + txt(s[1]) + '</span>'), i; if (Array.isArray(s[2])) { i = h('div', 'seg'); s[2].forEach(function (o) { var x = h('button', (st[s[0]] || '') === o[0] ? 'on' : '', txt(o[1])); x.type = 'button'; x.addEventListener('click', function (e) { e.preventDefault(); st[s[0]] = o[0] || null; if (s[0] === 'difficulty') st.difficulty = o[0]; i.querySelectorAll('button').forEach(function (q) { q.classList.toggle('on', q === x); }); done(s[0]); }); i.appendChild(x); }); r = h('div', 'row', r.innerHTML); }
      else if (s.length === 4) { i = h('input'); i.type = 'range'; i.min = s[2]; i.max = s[3]; i.step = .01; i.value = st[s[0]]; i.addEventListener('input', function () { st[s[0]] = +i.value; done(s[0]); }); } else { i = h('input'); i.type = 'checkbox'; i.checked = !!st[s[0]]; i.addEventListener('change', function () { st[s[0]] = i.checked; done(s[0]); }); } r.appendChild(i); f.appendChild(r); });
    var lg = h('div', 'row', '<span>' + txt('Language') + '</span><div data-lang-toggle></div>'); f.appendChild(lg); b.appendChild(f); b.appendChild(btn('Back', back, 'back')); N.back = back; show('set', b); if (window.BackRoomLang && BackRoomLang.apply) BackRoomLang.apply(lg);
    function done(k) { TW.saveSettings(); if (TW.Audio && TW.Audio.setVolume) TW.Audio.setVolume(); if (k === 'quality' && TW.R.setQuality) TW.R.setQuality(st.quality); }
  };
  N.controls = function (back) {
    var b = h('div', 'pane ctl'), K = [['Getting about', [['move', 'Walk'], ['look', 'Look'], ['sprint', 'Run'], ['jump', 'Jump'], ['dodge', 'Dodge. At the very last moment, time slows and the hammer drinks'], ['use', 'Use, take, talk'], ['objective', 'Where to go']]], ['The hammer', [['fire', 'Strike: across, back, over the top. Running, it is a charge; in the air, it comes straight down'], ['hold', 'Keep the strike held: an upswing that throws them into the air'], ['use', 'Beside a giant on its knees: finish it'], ['aim', 'Tap to throw. Hold to draw back and aim, let go to throw. Look round while it flies and it bends. Press again: it comes back'], ['slam', 'Slam the ground. From a jump it is bigger']]], ['The rest of it', [['bolt', 'Lightning: on what you look at, or on the hammer wherever it is'], ['whirl', 'Hold: whirl the hammer and turn arrows back'], ['belt', 'The belt, when it is full: twice as strong for a while']]]]; b.appendChild(h('h2', '', txt('Controls'))); var w = h('div', 'cols'); K.forEach(function (k) { var c = h('section', '', '<h3>' + txt(k[0]) + '</h3>'); k[1].forEach(function (r) { c.appendChild(h('p', '', '<kbd>' + TW.Hud.key(r[0]) + '</kbd><span>' + txt(r[1]) + '</span>')); }); w.appendChild(c); }); b.appendChild(w); b.appendChild(btn('Back', back, 'back')); N.back = back; show('ctl', b);
  };

  // the end of a chapter
  N.done = function (rows, last) {
    var id = N.id, t = N.time + G.time; if (typeof id === 'number') ended(id, t); TW.Main.pause(true); TW.In.unlock(); if (TW.Hud) TW.Hud.show(false); N.cp = 0;
    var fc = typeof id === 'number' ? TW.Finds.count(id) : null; if (fc && fc[1]) rows = (rows || []).concat([['Carved stones', fc[0] + ' / ' + fc[1]]]); if (typeof id === 'number') rows = (rows || []).concat([['Silver', String(TW.save.silver)]]); var b = h('div', 'pane end'); b.appendChild(h('small', '', typeof id === 'number' ? txt('Chapter {n}', { n: id }) : '')); b.appendChild(h('h2', '', txt(N.NAME[id] || N.CH[id][0]))); var ul = h('div', 'rows'); (N.whole ? [['Time', time(t)]] : []).concat(rows || []).forEach(function (r) { ul.appendChild(h('div', 'row', '<span>' + txt(r[0]) + '</span><b>' + r[1] + '</b>')); }); b.appendChild(ul);
    if (typeof id === 'number' && id < 5) b.appendChild(btn('Next chapter', function () { N.pick(id + 1, N.title); }, 'go', N.CH[id + 1][0])); if (typeof id === 'number' && TW.Runes.can()) { var me = function () { show('end', b); N.back = null; }; b.appendChild(btn('Cut a rune', function () { TW.Runes.page(me); }, 'lit')); } b.appendChild(btn('Play it again', function () { N.play(id); })); b.appendChild(btn('Quit to title', N.title)); N.back = null; show('end', b); A('goal');
  };
  // the long night is over (js/levels/hold.js): r = { h: hour, k: felled, s: silver, best: true when it beat the old one }
  N.over = function (r) {
    if (N.failing || busy) return; N.failing = true; TW.G.noPause = true; if (TW.Hud) TW.Hud.card('', 'Down', 2.6); var t = G.time, s = TW.fade(1, 2.2), iv = setInterval(function () { if (!s.done) return; clearInterval(iv); N.failing = false; TW.Main.pause(true); TW.In.unlock(); if (TW.Hud) TW.Hud.show(false);
      var b = h('div', 'pane end'); b.appendChild(h('small', '', r.best ? txt('Your best night yet') : '')); b.appendChild(h('h2', '', txt('The long night'))); var ul = h('div', 'rows'); [['Hour', r.h], ['Felled', r.k], ['Time', time(t)], ['Silver', '+' + r.s]].forEach(function (q) { ul.appendChild(h('div', 'row', '<span>' + txt(q[0]) + '</span><b>' + q[1] + '</b>')); }); b.appendChild(ul); b.appendChild(btn('Once more', function () { N.play('hold'); }, 'go')); if (TW.Runes.can()) b.appendChild(btn('Cut a rune', function () { TW.Runes.page(function () { show('end', b); N.back = null; }); }, 'lit')); b.appendChild(btn('Quit to title', N.title)); N.back = null; show('end', b); A('goal'); }, 60);
  };
  // down: a breath of black, then back at the last safe place
  N.fail = function (line, wait) { if (N.failing || busy) return; N.failing = true; TW.falls++; if (TW.Hud) TW.Hud.card('', line || 'Down', 2.6); TW.G.noPause = true; var s = TW.fade(1, wait || 2.2); var iv = setInterval(function () { if (!s.done) return; clearInterval(iv); N.failing = false; N.retry(); }, 60); };
})();
