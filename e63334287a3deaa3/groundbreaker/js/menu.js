/*
 * Everything that is not play (GB.Menu): the title, chapters, settings, pause, the end of a chapter, going down and getting up.
 *   Menu.play(id, cp) starts chapter 1..5 (from save point cp) · Menu.done(stats) chapter finished · Menu.fail(line)
 *   Menu.title() · GB.Levels[id]() gives the level (js/levels/*.js)
 */
(function () {
  'use strict';
  var G = GB.G, N = GB.Menu = { at: 'boot' }, root, t0 = 0, load, busy = false; GB.Levels = GB.Levels || {};
  N.CH = [null, ['Late', 'It arrives in the worst week, on a bus.'], ['Small Print', 'Learning the job from people who take the bus to it.'], ['Too Late Again', 'Get there before her, for once.'], ['Terms', 'Your grandmother would like a word.'], ['No Deal', 'They come for what they are owed.']];
  var ORDER = [1, 2, 3, 4, 5];
  function h(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function txt(s, v) { return GB.T(s, v).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
  function btn(label, fn, cls, sub) { var b = h('button', cls || '', '<span>' + txt(label) + '</span>' + (sub ? '<em>' + txt(sub) + '</em>' : '')); b.type = 'button'; b.addEventListener('click', function () { A('uiOk'); fn(); }); b.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') b.focus({ preventScroll: true }); }); b.addEventListener('focus', function () { A('uiTick', .4); }); return b; }
  function A(n, v) { if (GB.Audio) GB.Audio.play(n, { vol: v || .7 }); }
  function show(name, el) { root.innerHTML = ''; N.at = name; root.className = name || ''; if (el) { root.appendChild(el); var f = el.querySelector('[data-first],button'); if (f && !GB.touch) setTimeout(function () { f.focus({ preventScroll: true }); }, 40); } document.body.classList.toggle('menu', !!name); }
  N.init = function (host) {
    root = host; load = document.getElementById('load');
    GB.on('pauseKey', function () { if (N.at === 'pause') N.resume(); else if (N.at === 'set' && G.running) N.pause(); else if (!N.at && G.running && !G.noPause) N.pause(); }); GB.on('wantPause', function () { if (!N.at && G.running && !G.noPause) N.pause(); });
    document.addEventListener('visibilitychange', function () { if (document.hidden && G.running && !N.at && !GB.test) N.pause(); });
    root.addEventListener('keydown', function (e) { var l = Array.prototype.slice.call(root.querySelectorAll('button,input,select')), i = l.indexOf(document.activeElement); if (e.code === 'ArrowDown' || e.code === 'ArrowUp') { if (document.activeElement && /INPUT|SELECT/.test(document.activeElement.tagName) && document.activeElement.type !== 'checkbox' && e.code === '') return; e.preventDefault(); i = (i + (e.code === 'ArrowDown' ? 1 : -1) + l.length) % l.length; l[i].focus(); } else if (e.code === 'Escape') { if (N.at === 'pause') { e.stopPropagation(); } else if (N.back) { e.preventDefault(); N.back(); } } });
  };
  // a pad can work the menus too
  var padWait = 0; N.frame = function (real) { if (!N.at || GB.In.dev !== 'pad') return; padWait -= real; var l = Array.prototype.slice.call(root.querySelectorAll('button,input')), i = l.indexOf(document.activeElement), d = GB.In.move.y > .5 ? -1 : GB.In.move.y < -.5 ? 1 : 0; if (d && padWait <= 0) { padWait = .22; (l[(i + d + l.length) % l.length] || l[0]).focus(); } if (!d) padWait = 0; if (GB.In.take('jump') && l[i]) l[i].click(); };

  // the masthead, with a bite out of it
  function mark() { return '<div class="mast"><p><span>' + txt('The Verrano Courier') + '</span><span>' + txt('Late edition') + '</span></p><h1><i>GROUND</i><i>BREAKER</i></h1><p><span>' + txt('Local lad, 19, leaves hole in Calle Mayor') + '</span></p></div>'; }
  // whatever page held the sound back, the way on from it brings the sound back too
  function sound() { if (GB.Audio && GB.Audio.hold) GB.Audio.hold(false); }
  N.title = function () {
    busy = true; N.id = null; sound(); GB.hush(); if (GB.Hud) { (GB.Hud.on = false); GB.Hud.clear(); } GB.In.unlock(); G.paused = false; curtain(1); var go = function () { busy = false; curtain(0); draw(); };
    if (GB.Levels.title) GB.Main.start(GB.Levels.title(), {}, bar).then(function () { G.cine = true; go(); if (GB.R.lost) N.lost(); }).catch(oops); else { GB.Main.clear(); go(); }
    function draw() {
      var b = h('div', 'ttl', mark()), l = h('div', 'list'), s = GB.save, any = s.done[1] || s.ch > 1 || s.cp; N.back = null; if (any) l.appendChild(btn('Continue', function () { N.play(Math.min(5, s.ch), s.cpc === s.ch ? s.cp : 0); }, 'go', N.CH[Math.min(5, s.ch)][0])); l.appendChild(btn(any ? 'Start again' : 'Begin', function () { N.play(1); }, any ? '' : 'go')); l.appendChild(btn('Chapters', N.chapters)); l.appendChild(btn('Settings', function () { N.settings(N.title2); })); l.appendChild(btn('Controls', function () { N.controls(N.title2); }));
      b.appendChild(l); b.appendChild(h('p', 'foot', '<a href="/e63334287a3deaa3/">' + txt('Back Room') + '</a>' + (window.GB_PREVIEW ? '<span>' + txt('Preview build') + '</span>' : ''))); if (window.GB_PREVIEW && s.ch < 5) { var o = btn('Open every chapter (preview)', function () { s.ch = 5; [1, 2, 3, 4].forEach(function (c) { s.done[c] = s.done[c] || { t: 0 }; }); GB.writeSave(); draw(); }, 'tiny'); b.appendChild(o); } show('title', b); N.title2 = draw;
    }
  };
  N.chapters = function () {
    var b = h('div', 'pane'), l = h('div', 'chs'); b.appendChild(h('h2', '', txt('Chapters'))); ORDER.forEach(function (c) { var open = c <= GB.save.ch || GB.save.done[c], d = GB.save.done[c], e = btn(N.CH[c][0], function () { N.play(c); }, 'ch', open ? N.CH[c][1] : 'Finish the chapter before it first'); e.disabled = !open; e.insertBefore(h('i', '', String(c)), e.firstChild); if (d && d.t) e.appendChild(h('u', '', time(d.t))); l.appendChild(e); }); b.appendChild(l); b.appendChild(btn('Back', N.title2, 'back')); N.back = N.title2; show('chapters', b);
  };
  function time(s) { s = Math.round(s); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }

  N.play = function (id, cp) {
    if (busy) return; busy = true; var mk = GB.Levels[id]; if (!mk) { busy = false; return; } sound(); if (GB.Audio && GB.Audio.init) GB.Audio.init(); show(null); N.id = id; N.cp = cp || 0; GB.resetLines(); if (GB.Hud) { (GB.Hud.on = false); GB.Hud.clear(); } GB.In.lock(); curtain(1, typeof id === 'number' ? id : '', N.CH[id] ? N.CH[id][0] : String(id)); bar(0);
    if (typeof id === 'number') { GB.save.cpc = id; GB.save.cp = cp || 0; GB.writeSave(); } t0 = cp && N.time ? t0 : 0; N.time = cp ? N.time || 0 : 0; G.cine = false; G.noPause = false;
    return GB.Main.start(mk(), { cp: cp || 0 }, bar).then(function () { busy = false; curtain(0); GB.fade(0, .5); if (GB.Hud) (GB.Hud.on = true); if (GB.R.lost) N.lost(); }).catch(oops);
  };
  N.checkpoint = function (i) { if (typeof N.id === 'number') { GB.save.cpc = N.id; GB.save.cp = i; GB.writeSave(); } N.cp = i; if (GB.Hud && i) GB.Hud.toast('Saved', 1); };
  N.retry = function () { N.play(N.id, N.cp || 0); };
  function oops(e) { console.error(e && e.stack || e); window.__gb.err = String(e && e.stack || e); busy = false; curtain(0); var b = h('div', 'pane'); b.appendChild(h('h2', '', txt('That did not load'))); b.appendChild(h('p', '', txt('Check the connection and try again.'))); b.appendChild(btn('Try again', function () { location.reload(); }, 'go')); show('oops', b); }
  // a page over the stopped game that says what is wrong
  function halt(at, head, line) { GB.Main.pause(true); GB.In.unlock(); if (GB.Audio && GB.Audio.hold) GB.Audio.hold(true); var b = h('div', 'pane'); b.appendChild(h('h2', '', txt(head))); b.appendChild(h('p', '', txt(line))); N.back = null; show(at, b); return b; }
  // the phone took the graphics back (js/boot.js). Mostly it gives them back within a second or two; else a fresh page does, at the last save point
  var lostT = 0, from = null;
  // a fresh page is about to be opened: come back to this save point (js/boot.js reads it once)
  N.keep = function () { if (GB.G.running && GB.Levels[N.id] && N.id !== 'title') try { sessionStorage.setItem('groundbreaker:back', JSON.stringify({ id: N.id, cp: N.cp || 0 })); } catch (e) {} };
  N.lost = function () {
    clearTimeout(lostT); if (busy) return; if (N.at !== 'lost') { from = N.at; if (!from || from === 'pause') gone('Your device took back its graphics memory. One moment.'); }
    lostT = setTimeout(function wait() {
      if (!GB.R.lost) return; if (document.hidden) { lostT = setTimeout(wait, 2000); return; } gone('Your device took back its graphics memory. Your last save point is kept.')
        .appendChild(btn('Carry on', function () { if (from !== 'title' && from !== 'chapters' && from !== 'end') N.keep(); location.reload(); }, 'go'));
    }, 4000);
  };
  function gone(line) { return halt('lost', 'The picture is gone', line); }
  N.found = function () { clearTimeout(lostT); if (N.at !== 'lost') return; if (from === 'title' || from === 'chapters' || from === 'end') N.title(); else N.pause(); };
  // a fault that does not pass (js/main.js)
  N.jammed = function () { if (N.at || busy) return; var b = halt('jam', 'Something is stuck', 'A fault in the game, not yours. Your last save point still holds.'); b.appendChild(btn('Restart from the last save point', N.retry, 'go')); b.appendChild(btn('Quit to title', N.title)); };
  function curtain(on, n, name) { load.classList.toggle('on', !!on); if (on) { load.querySelector('small').textContent = n ? GB.T('Chapter {n}', { n: n }) : ''; load.querySelector('b').textContent = name ? GB.T(name) : ''; } }
  function bar(k) { load.querySelector('i').style.transform = 'scaleX(' + Math.max(.02, Math.min(1, k)) + ')'; } N.bar = bar; N.curtain = curtain;

  N.pause = function () {
    if (busy) return; GB.Main.pause(true); GB.In.unlock(); if (GB.Audio) GB.Audio.hold && GB.Audio.hold(true); var b = h('div', 'pane'); b.appendChild(h('h2', '', txt('Paused'))); b.appendChild(btn('Resume', N.resume, 'go')); b.appendChild(btn('Restart from the last save point', N.retry)); b.appendChild(btn('Settings', function () { N.settings(N.pause); })); b.appendChild(btn('Controls', function () { N.controls(N.pause); })); b.appendChild(btn('Quit to title', function () { GB.Main.pause(true); N.title(); })); N.back = null; show('pause', b);
  };
  N.resume = function () { if (GB.R.lost) return N.lost(); show(null); if (GB.Audio && GB.Audio.hold) GB.Audio.hold(false); GB.Main.pause(false); };

  var SETS = [['volume', 'Volume', 0, 1], ['music', 'Music', 0, 1], ['voice', 'Voices', 0, 1], ['sens', 'Look speed', .3, 2.5], ['invertY', 'Flip up and down'], ['assist', 'Aim help'], ['subtitles', 'Subtitles'], ['shake', 'Screen shake'], ['flashes', 'Bright flashes'], ['vibrate', 'Vibration'], ['difficulty', 'Difficulty', [['easy', 'Easy'], ['normal', 'Normal'], ['hard', 'Hard']]], ['quality', 'Graphics', [['', 'Automatic'], ['low', 'Low'], ['medium', 'Medium'], ['high', 'High']]]];
  N.settings = function (back) {
    var b = h('div', 'pane set'), f = h('div', 'rows'), st = GB.settings; b.appendChild(h('h2', '', txt('Settings'))); SETS.forEach(function (s) {
      var r = h('label', 'row', '<span>' + txt(s[1]) + '</span>'), i; if (Array.isArray(s[2])) { i = h('div', 'seg'); s[2].forEach(function (o) { var x = h('button', (st[s[0]] || '') === o[0] ? 'on' : '', txt(o[1])); x.type = 'button'; x.addEventListener('click', function (e) { e.preventDefault(); st[s[0]] = o[0] || null; if (s[0] === 'difficulty') st.difficulty = o[0]; i.querySelectorAll('button').forEach(function (q) { q.classList.toggle('on', q === x); }); done(s[0]); }); i.appendChild(x); }); r = h('div', 'row', r.innerHTML); }
      else if (s.length === 4) { i = h('input'); i.type = 'range'; i.min = s[2]; i.max = s[3]; i.step = .01; i.value = st[s[0]]; i.addEventListener('input', function () { st[s[0]] = +i.value; done(s[0]); }); } else { i = h('input'); i.type = 'checkbox'; i.checked = !!st[s[0]]; i.addEventListener('change', function () { st[s[0]] = i.checked; done(s[0]); }); } r.appendChild(i); f.appendChild(r); });
    var lg = h('div', 'row', '<span>' + txt('Language') + '</span><div data-lang-toggle></div>'); f.appendChild(lg); b.appendChild(f); b.appendChild(btn('Back', back, 'back')); N.back = back; show('set', b); if (window.BackRoomLang && BackRoomLang.apply) BackRoomLang.apply(lg);
    function done(k) { GB.saveSettings(); if (GB.Audio && GB.Audio.setVolume) GB.Audio.setVolume(); if (k === 'quality' && GB.R.setQuality) GB.R.setQuality(st.quality); }
  };
  N.controls = function (back) {
    var b = h('div', 'pane ctl'), K = [['Everywhere', [['move', 'Move'], ['look', 'Look'], ['use', 'Help somebody, use, hold to get up'], ['objective', 'Where to go'], ['jump', 'In a scene: skip it']]], ['Off the ground', [['jump', 'Jump. Hold and let go: leap'], ['sprint', 'Hold to fly where you look'], ['push', 'Flying: push harder'], ['brake', 'Flying: brake'], ['crouch', 'Hold to drop. From high up, a slam']]], ['Hands', [['fire', 'Punch. You go to whoever you look at. The third one throws them'], ['fire', 'Hold and let go: haymaker'], ['fire', 'While they are in the air: go after them'], ['fire', 'Just as their blow comes: fist to fist'], ['aim', 'Pick up a car, or somebody dazed. Again to throw'], ['clap', 'Clap: knocks back a crowd, blows out fire'], ['dodge', 'Dodge']]]]; b.appendChild(h('h2', '', txt('Controls'))); var w = h('div', 'cols'); K.forEach(function (k) { var c = h('section', '', '<h3>' + txt(k[0]) + '</h3>'); k[1].forEach(function (r) { c.appendChild(h('p', '', '<kbd>' + GB.Hud.key(r[0]) + '</kbd><span>' + txt(r[1]) + '</span>')); }); w.appendChild(c); }); b.appendChild(w); b.appendChild(btn('Back', back, 'back')); N.back = back; show('ctl', b);
  };

  // the end of a chapter
  N.done = function (rows, last) {
    var id = N.id, t = N.time + G.time, d = GB.save.done[id] || {}; if (typeof id === 'number') { d.t = d.t ? Math.min(d.t, t) : t; GB.save.done[id] = d; GB.save.ch = Math.max(GB.save.ch, Math.min(5, id + 1)); GB.save.cp = 0; GB.save.cpc = Math.min(5, id + 1); GB.writeSave(); } GB.Main.pause(true); GB.In.unlock(); if (GB.Hud) (GB.Hud.on = false); N.cp = 0;
    var b = h('div', 'pane end'); b.appendChild(h('small', '', typeof id === 'number' ? txt('Chapter {n}', { n: id }) : '')); b.appendChild(h('h2', '', txt(N.CH[id] ? N.CH[id][0] : id))); var ul = h('div', 'rows'); [['Time', time(t)]].concat(rows || []).forEach(function (r) { ul.appendChild(h('div', 'row', '<span>' + txt(r[0]) + '</span><b>' + r[1] + '</b>')); }); b.appendChild(ul);
    if (typeof id === 'number' && id < 5 && GB.Levels[id + 1]) b.appendChild(btn('Next chapter', function () { GB.In.lock(); N.play(id + 1); }, 'go', N.CH[id + 1][0])); b.appendChild(btn('Play it again', function () { N.play(id); })); b.appendChild(btn('Quit to title', N.title)); N.back = null; show('end', b); A('goal');
  };
  // down: a breath of black, then back at the last safe place
  N.fail = function (line, wait) { if (N.failing || busy) return; N.failing = true; N.time = (N.time || 0) + G.time; if (GB.Hud) GB.Hud.card('', line || 'He stays down', 2.6); GB.G.noPause = true; var s = GB.fade(1, wait || 2.2); var iv = setInterval(function () { if (!s.done) return; clearInterval(iv); N.failing = false; N.retry(); }, 60); };
})();
