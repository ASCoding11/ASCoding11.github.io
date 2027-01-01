/*
 * Everything that is not play (TL.Menu): a transit map on cream paper. The title is the map of the story, five stops on three lines.
 *   Menu.play(id, cp, how) · Menu.pick(id): the same, but asks where from if one is part of the way through · Menu.checkpoint(i) · Menu.done(rows) · Menu.fail(line) · Menu.title() · Menu.pause() · TL.Levels[id]() gives the level (js/levels/*.js)
 */
(function () {
  'use strict';
  var G = TL.G, N = TL.Menu = { at: 'boot' }, root, load, busy = false; TL.Levels = TL.Levels || {};
  N.CH = [null, ['Last Tram', 'Marlow. A dead line, a falling wall, and supper going cold.'], ['No Stopping', 'Dez. Rain, neon and a parcel that was due an hour ago.'], ['Be Home By Six', 'Pip. The first winter, a kite, and machines that forgot what people are.'], ['Selvedge', 'All three. Nobody trusts anybody.'], ['One City', 'All three. The sky is full of streets.']];
  function h(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; } function txt(s, v) { return TL.T(s, v).replace(/&/g, '&amp;').replace(/</g, '&lt;'); } function A(n, v) { if (TL.Audio) TL.Audio.play(n, { vol: v || .6 }); }
  function btn(label, fn, cls, sub) { var b = h('button', cls || '', '<i></i><span>' + txt(label) + '</span>' + (sub ? '<em>' + txt(sub) + '</em>' : '')); b.type = 'button'; b.addEventListener('click', function () { if (TL.Audio) TL.Audio.init(); A('uiOk'); fn(); }); b.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') b.focus({ preventScroll: true }); }); b.addEventListener('focus', function () { A('uiMove', .25); }); return b; }
  function show(name, el) { root.innerHTML = ''; N.at = name; root.className = name || ''; if (el) { root.appendChild(el); var f = el.querySelector('[data-first],.go,button:not([disabled])'); if (f && !TL.touch) setTimeout(function () { f.focus({ preventScroll: true }); }, 40); } document.body.classList.toggle('menu', !!name); }
  N.init = function (host) {
    root = host; load = document.getElementById('load'); TL.on('pauseKey', function () { if (N.at === 'pause') N.resume(); else if (N.back) N.back(); else if (!N.at && G.running && !busy) N.pause(); });
    TL.on('wantPause', function () { if (!N.at && G.running && !busy) N.pause(); }); document.addEventListener('visibilitychange', function () { if (document.hidden && G.running && !N.at && !TL.test) N.pause(); }); document.addEventListener('pointerlockchange', function () { if (!document.pointerLockElement && G.running && !N.at && !busy && !TL.touch && !TL.test && TL.In.dev === 'kbm' && !G.paused) N.pause(); });
    root.addEventListener('keydown', function (e) { var l = items(), i = l.indexOf(document.activeElement), d = e.code === 'ArrowDown' || e.code === 'KeyS' ? 1 : e.code === 'ArrowUp' || e.code === 'KeyW' ? -1 : 0; if (d) { if (/range/.test(document.activeElement.type)) { if (e.code[0] !== 'A') return; } l[(i + d + l.length) % l.length].focus(); e.preventDefault(); } });
    TL.on('lang', function () { if (N.at === 'title') N.title(); });
  };
  function items() { return Array.prototype.slice.call(root.querySelectorAll('button:not([disabled]),input')); }
  var padWait = 0; N.frame = function (real) { if (!N.at || TL.In.dev !== 'pad') return; padWait -= real; var l = items(), i = l.indexOf(document.activeElement), d = TL.In.move.y > .5 ? -1 : TL.In.move.y < -.5 ? 1 : 0; if (d && padWait <= 0) { padWait = .22; (l[(i + d + l.length) % l.length] || l[0]).focus(); } if (Math.abs(TL.In.move.x) > .5 && padWait <= 0 && l[i] && l[i].type === 'range') { padWait = .1; l[i].value = +l[i].value + Math.sign(TL.In.move.x) * .05; l[i].dispatchEvent(new Event('input')); } if (TL.In.take('jump') && l[i]) l[i].click(); if (TL.In.take('dodge') && N.back) N.back(); };

  // whatever page held the sound back, the way on from it brings the sound back too
  function off() { if (TL.Audio) TL.Audio.hold(false); }
  // three lines come in from three sides, run together at Selvedge, and end at One City
  var STOPS = [[160, 372], [330, 130], [330, 502], [600, 300], [820, 300]], SIDE = [[-1, 44], [0, -30], [0, 52], [0, -34], [0, 58]];
  function map(s) {
    var far = s.done[5] ? 5 : Math.max(s.ch, 1), P = '<svg class="map" viewBox="' + (innerWidth < innerHeight ? '50 40 880 560' : '30 0 910 620') + '" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><g class="grid">'; for (var x = -200; x < 1200; x += 80) P += '<path d="M' + x + ' -200V820"/>'; for (var y = -180; y < 820; y += 80) P += '<path d="M-200 ' + y + 'H1200"/>'; P += '<path class="river" d="M-200 560C100 520 220 640 420 590S700 420 900 520 1200 480 1240 470"/></g>';
    P += '<g class="rt"><path class="m" pathLength="1" d="M-240 372H440L512 300H1240"/><path class="d" pathLength="1" d="M-240 -40L-70 130H350L505 285H1240"/><path class="p" pathLength="1" d="M-240 502H374L514 315H1240" transform="translate(0,0)"/></g>'; STOPS.forEach(function (q, i) { var n = i + 1, open = n <= far, big = i > 2; P += '<g class="stop' + (open ? '' : ' shut') + (big ? ' big' : '') + '" transform="translate(' + q[0] + ' ' + q[1] + ')">' + (big ? '<rect x="-13" y="-27" width="26" height="54" rx="13"/>' : '<circle r="13"/>') + '<text x="0" y="' + SIDE[i][1] + '">' + txt(N.CH[n][0]) + '</text></g>'; }); return P + '</svg>';
  }
  N.title = function () {
    busy = true; N.id = null; off(); TL.hush(); TL.Hud.show(false); TL.Hud.clear(); TL.In.unlock(); G.paused = false; TL.Main.clear(); if (TL.Audio) TL.Audio.music('title'); busy = false; curtain(0); N.back = null; var s = TL.save, any = s.done[1] || s.ch > 1 || s.cp, b = h('div', 'ttl', map(s)), side = h('div', 'side'); side.appendChild(h('h1', '', 'Three<wbr>line')); var l = h('div', 'list');
    if (any) { var c = N.CH[s.cpc] ? s.cpc : Math.min(5, s.ch); l.appendChild(btn('Continue', function () { if (s.cp || !s.at[c]) N.play(c, c === s.cpc ? s.cp : 0, 'story'); else N.pick(c, N.title); }, 'go', N.CH[c][0])); } l.appendChild(btn(any ? 'Start again' : 'Begin', function () { N.play(1, 0, 'story'); }, any ? '' : 'go')); l.appendChild(btn('Chapters', N.chapters)); l.appendChild(btn('Free swing', N.free)); l.appendChild(btn('Controls', function () { N.controls(N.title); })); l.appendChild(btn('Settings', function () { N.settings(N.title); })); side.appendChild(l);
    var ft = h('p', 'foot', '<a href="/e63334287a3deaa3/">' + txt('Back Room') + '</a><a href="CREDITS.md" target="_blank" rel="noopener">' + txt('Credits') + '</a>'); side.appendChild(ft); b.appendChild(side); if (window.TL_PREVIEW) { ft.appendChild(h('span', '', txt('Preview build'))); if (s.ch < 5) { var o = btn('Open every chapter', function () { s.cpc = s.cpc || s.ch; s.ch = 5; TL.writeSave(); N.title(); }, 'tiny'); ft.appendChild(o); } } show('title', b);
  };
  N.chapters = function () { var b = h('div', 'pane'), l = h('div', 'chs'); b.appendChild(h('h2', '', txt('Chapters'))); [1, 2, 3, 4, 5].forEach(function (c) { var open = c <= TL.save.ch, d = TL.save.done[c], e = btn(N.CH[c][0], function () { N.pick(c); }, 'ch c' + c, open && TL.save.at[c] ? 'You are part of the way through it' : open ? N.CH[c][1] : 'Finish the chapter before it first'); e.disabled = !open; if (d && d.t) e.appendChild(h('u', '', time(d.t))); l.appendChild(e); }); b.appendChild(l); b.appendChild(btn('Back', N.title, 'back')); N.back = N.title; show('chapters', b); };
  // part of the way through that one: carry on, or from the start? Begun again since, the story stands before the furthest point: then Carry on is the story's place, where Continue goes too, and the furthest is asked for by name
  N.pick = function (c, back) { var s = TL.save, far = s.at[c], at = c === s.cpc && s.cp || far, b; if (!at) return N.play(c); b = h('div', 'pane'); b.appendChild(h('h2', '', txt(N.CH[c][0]))); b.appendChild(h('p', '', txt('You are part of the way through it'))); b.appendChild(btn('Carry on', function () { N.play(c, at); }, 'go')); if (far > at) b.appendChild(btn('From your furthest save point', function () { N.play(c, far); })); b.appendChild(btn('From the start', function () { N.play(c, 0, 'anew'); })); b.appendChild(btn('Back', back || N.chapters, 'back')); N.back = back || N.chapters; show('pick', b); };
  N.free = function () { var b = h('div', 'pane'), l = h('div', 'chs'), who = 'dez', st = 'brick', w = h('div', 'seg'), c = h('div', 'seg'); b.appendChild(h('h2', '', txt('Free swing'))); b.appendChild(h('p', '', txt('A city, a line, and nowhere to be.'))); [['marlow', 'Marlow'], ['dez', 'Dez'], ['pip', 'Pip']].forEach(function (x) { w.appendChild(sel(x, function () { who = x[0]; }, x[0] === who)); }); [['brick', 'Brick'], ['neon', 'Neon'], ['glass', 'Glass']].forEach(function (x) { c.appendChild(sel(x, function () { st = x[0]; }, x[0] === st)); }); l.appendChild(w); l.appendChild(c); b.appendChild(l); b.appendChild(btn('Go', function () { TL.freeRun = { who: who, st: st }; N.play('free'); }, 'go')); b.appendChild(btn('Back', N.title, 'back')); N.back = N.title; show('free', b); };
  function sel(x, f, on) { var e = h('button', on ? 'on ' + x[0] : x[0], txt(x[1])); e.type = 'button'; e.addEventListener('click', function () { Array.prototype.forEach.call(e.parentNode.children, function (q) { q.classList.remove('on'); }); e.classList.add('on'); f(); A('uiMove'); }); return e; }
  function time(s) { s = Math.round(s); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }

  // ------------------------------------------------------------------ where one is, written down
  // Every chapter keeps its own place, and the story has one more that only the story's own run moves: an older chapter played again never takes it. Nothing is written before a run's first
  // save point, so a wrong tap loses nothing. how: 'story' (Continue, Begin, Start again), 'anew' (this chapter from its start: its old place goes at the first save point), or nothing
  function placed(id, cp) {
    var s = TL.save, t = N.whole ? Math.max(1, Math.round(N.time + G.time)) : 0; if (typeof id !== 'number' || !cp) return;
    if (N.how === 'anew' || !(s.at[id] > cp)) { s.at[id] = cp; s.tm[id] = t; } if (N.story) { s.cpc = id; s.cp = cp; s.ct = t; } TL.writeSave();
  }
  // the time goes on from where it stood at that save point. Not known (a place from an older version): then this run gives no best time
  function begun(id, cp, how) {
    var s = TL.save, t = !cp ? 0 : id === s.cpc && cp === s.cp && s.ct || s.at[id] === cp && s.tm[id] || 0; N.how = how; N.whole = !cp || t > 0; N.time = t;
    N.story = how === 'story' || id === s.cpc || !s.cp && s.cpc < 2 || id === s.ch && !s.done[id] || !!s.done[5];   // (after the end: whatever was played last)
  }
  function ended(id, t) {
    var s = TL.save, d = s.done[id] || {}; if (N.whole) d.t = d.t ? Math.min(d.t, t) : t; s.done[id] = d; s.ch = Math.max(s.ch, Math.min(5, id + 1)); delete s.at[id]; delete s.tm[id];
    if (N.story) { s.cpc = id === 5 ? 0 : id + 1; s.cp = s.ct = 0; } TL.writeSave();
  }
  // on: the same run goes on, from its last save point
  N.play = function (id, cp, how, on) {
    if (busy) return Promise.resolve(); busy = true; N.failing = false; var mk = TL.Levels[id]; if (!mk) { busy = false; return Promise.resolve(); } off(); if (TL.Audio && !TL.test) TL.Audio.init(); show(null); N.back = null; N.id = id; N.cp = cp || 0; TL.resetLines(); TL.Hud.show(false); TL.Hud.clear(); TL.In.lock(); var num = typeof id === 'number'; curtain(1, num ? id : '', num ? N.CH[id][0] : '');
    if (!on) begun(id, cp || 0, how); G.cine = false; return TL.Main.start(mk(), { cp: cp || 0 }, bar).then(function () { busy = false; curtain(0); TL.Hud.show(true); if (num && !cp) TL.Hud.card(TL.T('Chapter {n}', { n: id }), N.CH[id][0], 3.4); if (TL.R.lost) N.lost(); }).catch(oops);
  };
  N.checkpoint = function (i) { placed(N.id, i); if (i && i !== N.cp && typeof N.id === 'number') TL.Hud.toast('Saved'); N.cp = i; };
  N.retry = function () { if (busy) return Promise.resolve(); placed(N.id, N.cp); N.time += G.time; return N.play(N.id, N.cp || 0, N.how, true); };
  function oops(e) { console.error(e && e.stack || e); window.__tl && (__tl.err = String(e && e.stack || e)); busy = false; curtain(0); var b = h('div', 'pane'); b.appendChild(h('h2', '', txt('That did not load'))); b.appendChild(h('p', '', txt('Check the connection and try again.'))); b.appendChild(btn('Try again', function () { location.reload(); }, 'go')); show('oops', b); } N.oops = oops;
  function curtain(on, n, name) { load.classList.toggle('on', !!on); if (on) { bar(0); load.querySelector('small').textContent = n ? TL.T('Chapter {n}', { n: n }) : ''; load.querySelector('b').textContent = name ? TL.T(name) : ''; } } function bar(k) { load.style.setProperty('--k', Math.max(.02, Math.min(1, k))); } N.bar = bar;

  N.pause = function () {
    if (busy) return; TL.Main.pause(true); TL.In.unlock(); if (TL.Audio) TL.Audio.hold(true); var b = h('div', 'pane'); b.appendChild(h('h2', '', txt('Paused'))); if (TL.Hud.goalText) b.appendChild(h('p', 'now', txt(TL.Hud.goalText))); b.appendChild(btn('Resume', N.resume, 'go')); if (N.id !== 'free') b.appendChild(btn('Restart from the last save point', function () { off(); N.retry(); })); b.appendChild(btn('Controls', function () { N.controls(N.pause); })); b.appendChild(btn('Settings', function () { N.settings(N.pause); })); b.appendChild(btn('Quit to title', function () { off(); N.title(); })); N.back = null; show('pause', b);
  };
  N.resume = function () { if (TL.R.lost) return N.lost(); show(null); N.back = null; off(); TL.Main.pause(false); };

  // a page over the stopped game that says what is wrong
  function halt(at, head, line) { TL.Main.pause(true); TL.In.unlock(); if (TL.Audio) TL.Audio.hold(true); var b = h('div', 'pane'); b.appendChild(h('h2', '', txt(head))); b.appendChild(h('p', '', txt(line))); N.back = null; show(at, b); return b; }
  function outside(at) { return !N.id || at === 'end' || at === 'pick'; }   // no chapter is being played
  // the phone took the graphics back (js/boot.js). Mostly it gives them back within a second or two; else a fresh page does, at the last save point
  var lostT = 0, from = null;
  // a fresh page is about to be opened: come back to this save point (js/boot.js reads it once)
  N.keep = function () { if (G.running && TL.Levels[N.id]) try { sessionStorage.setItem('threeline:back', JSON.stringify({ id: N.id, cp: N.cp || 0, how: N.how, free: TL.freeRun })); } catch (e) {} };
  N.lost = function () {
    clearTimeout(lostT); if (busy) return; if (N.at !== 'lost') { from = N.at; if (!from || from === 'pause') gone('Your device took back its graphics memory. One moment.'); }
    lostT = setTimeout(function wait() { if (!TL.R.lost) return; if (document.hidden) { lostT = setTimeout(wait, 2000); return; } gone('Your device took back its graphics memory. Your last save point is kept.').appendChild(btn('Carry on', function () { if (!outside(from)) N.keep(); location.reload(); }, 'go')); }, 4000);
  };
  function gone(line) { return halt('lost', 'The picture is gone', line); }
  N.found = function () { clearTimeout(lostT); if (N.at !== 'lost') return; if (outside(from)) N.title(); else N.pause(); };
  // a fault that does not pass (js/main.js)
  N.jammed = function () { if (N.at || busy) return; var b = halt('jam', 'Something is stuck', 'A fault in the game, not yours. Your last save point still holds.'); b.appendChild(btn('Restart from the last save point', N.retry, 'go')); b.appendChild(btn('Quit to title', N.title)); };

  var SETS = [['volume', 'Volume', 0, 1], ['music', 'Music', 0, 1], ['voice', 'Voices', 0, 1], ['sens', 'Look speed', .3, 2.5], ['invertY', 'Flip up and down'], ['subtitles', 'Subtitles'], ['shake', 'Screen shake'], ['flashes', 'Bright flashes'], ['vibrate', 'Vibration'], ['difficulty', 'Difficulty', [['easy', 'Easy'], ['normal', 'Normal'], ['hard', 'Hard']]], ['quality', 'Picture', [['', 'Automatic'], ['low', 'Low'], ['medium', 'Medium'], ['high', 'High']]]];
  N.settings = function (back) {
    var b = h('div', 'pane set'), f = h('div', 'rows'), st = TL.settings; b.appendChild(h('h2', '', txt('Settings'))); SETS.forEach(function (s) { var r = h(Array.isArray(s[2]) ? 'div' : 'label', 'row', '<span>' + txt(s[1]) + '</span>'), i; if (Array.isArray(s[2])) { i = h('div', 'seg'); s[2].forEach(function (o) { i.appendChild(sel(o, function () { st[s[0]] = o[0] || null; done(s[0]); }, (st[s[0]] || '') === o[0])); }); } else if (s.length === 4) { i = h('input'); i.type = 'range'; i.min = s[2]; i.max = s[3]; i.step = .01; i.value = st[s[0]]; i.addEventListener('input', function () { st[s[0]] = +i.value; done(s[0]); }); } else { i = h('input'); i.type = 'checkbox'; i.checked = !!st[s[0]]; i.addEventListener('change', function () { st[s[0]] = i.checked; done(s[0]); }); } r.appendChild(i); f.appendChild(r); });
    var lg = h('div', 'row', '<span>' + txt('Language') + '</span><div data-lang-toggle></div>'); f.appendChild(lg); b.appendChild(f); b.appendChild(btn('Back', back, 'back')); N.back = back; show('set', b); if (window.BackRoomLang && BackRoomLang.apply) BackRoomLang.apply(lg); function done(k) { TL.saveSettings(); if (TL.Audio) TL.Audio.setVolume(); if (k === 'quality') TL.R.setQuality(st.quality); }
  };
  N.controls = function (back) {
    var b = h('div', 'pane ctl'), K = [['Getting about', [['sprint', 'Hold: throw a line and swing, run, run up walls'], ['jump', 'Jump. On a line: let go with a kick'], ['zip', 'Pull yourself to an edge; jump as you arrive to fly off it'], ['crouch', 'Dive. On a wall: drop off'], ['trick', 'Turn over in the air'], ['use', 'Use, tie, help (hold)'], ['objective', 'Where to go']]], ['People in the way', [['fire', 'Strike. Hold: throw them up. On a line: kick'], ['pull', 'Pull them in, or catch what they throw. Hold: wrap them up'], ['dodge', 'Dodge: best at the last moment'], ['special', 'Your own move, when it is full'], ['heal', 'Mend: costs a thread']]], ['All three', [['next', 'Change person'], ['together', 'Three lines, one knot']]]];
    b.appendChild(h('h2', '', txt('Controls'))); var c = h('div', 'cols'); K.forEach(function (s) { var d = h('div', '', '<h3>' + txt(s[0]) + '</h3>'); s[1].forEach(function (r) { d.appendChild(h('p', '', '<kbd>' + txt(TL.Hud.key(r[0])) + '</kbd><span>' + txt(r[1]) + '</span>')); }); c.appendChild(d); }); b.appendChild(c); b.appendChild(h('p', 'hint', txt('Pip: hold jump in the air to open the kite. Strike while diving on the ground trips people.'))); b.appendChild(btn('Back', back, 'back')); N.back = back; show('ctl', b);
  };
  N.done = function (rows) {
    var id = N.id, t = (N.time || 0) + G.time, num = typeof id === 'number'; if (num) ended(id, t); TL.Main.pause(true); TL.In.unlock(); TL.Hud.show(false); TL.fade(0, .1); N.back = null; if (TL.Audio) TL.Audio.music('title', 2.5);
    var b = h('div', 'pane end'); b.appendChild(h('small', '', num ? txt('Chapter {n}', { n: id }) : '')); b.appendChild(h('h2', '', txt(N.CH[id][0]))); var ul = h('div', 'rows'); (N.whole ? [['Time', time(t)]] : []).concat(rows || []).forEach(function (r) { ul.appendChild(h('div', 'row', '<span>' + txt(r[0]) + '</span><b>' + txt(String(r[1])) + '</b>')); }); b.appendChild(ul); if (num && id < 5) b.appendChild(btn('Next chapter', function () { N.pick(id + 1, N.title); }, 'go', N.CH[id + 1][0])); if (id === 5) b.appendChild(h('p', 'now', txt('Thank you for playing.'))); b.appendChild(btn('Play it again', function () { N.play(id); })); b.appendChild(btn('Quit to title', N.title)); show('end', b); if (TL.Audio) A('goal');
  };
  // down: a breath, then back at the last safe place
  N.fail = function (line) { if (N.failing || busy) return; N.failing = true; TL.Hud.card('', line || 'The line went slack', 2.4); var s = TL.fade(1, 1.8), off2 = TL.on('drawn', function () { if (!s.done) return; off2(); N.retry().then(function () { TL.fade(0, .5); }); }); };
})();
