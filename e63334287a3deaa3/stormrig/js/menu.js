/*
 * Everything that is not play (SR.Menu): the title, chapters, settings, pause, the end of a chapter, going down and getting up.
 *   Menu.play(id, cp) starts chapter 1..5 or 'patrol' (from checkpoint cp) · Menu.done(stats) chapter finished · Menu.fail(line)
 *   Menu.title() · SR.Levels[id]() gives the level (js/levels/*.js) · Menu.back: what Esc does on the page that is up
 */
(function () {
  'use strict';
  var G = SR.G, N = SR.Menu = { at: 'boot' }, root, load, busy = false; SR.Levels = SR.Levels || {};
  N.CH = [null, ['Wheal Sorrow', 'Held under the sea, with a bench, a hammer and an idea.'], ['Boiling Point', 'A tonne and a half of boiler plate stands up.'], ['The Penny Light', 'Home. Build the one that flies.'], ['False Light', 'Somebody is lighting ships onto the rocks.'], ['The Eye', 'Through the storm wall, to whoever is making it.']];
  var ORDER = [1, 2, 3, 4, 5];
  function h(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function txt(s, v) { return SR.T(s, v).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
  function btn(label, fn, cls, sub) { var b = h('button', cls || '', '<span>' + txt(label) + '</span>' + (sub ? '<em>' + txt(sub) + '</em>' : '')); b.type = 'button'; b.addEventListener('click', function () { A('uiOk'); fn(); }); b.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') b.focus({ preventScroll: true }); }); b.addEventListener('focus', function () { A('uiTick', .4); }); return b; }
  function A(n, v) { if (SR.Audio) SR.Audio.play(n, { vol: v || .7 }); }
  // a pane that is too tall for the screen: its heading and its buttons stay, what is between them scrolls and fades out where it goes on
  function middle(el) {
    var k = Array.prototype.slice.call(el.children), a = 0, z = k.length; k.forEach(function (e, i) { if (e.tagName === 'H2' || e.classList.contains('tabs')) a = i + 1; }); while (z > a && (k[z - 1].tagName === 'BUTTON' || k[z - 1].classList.contains('two'))) z--; if (!el.classList.contains('pane') || z <= a || z === k.length) return;
    var m = h('div', 'mid'), f = function () { m.style.minHeight = Math.min(110, m.scrollHeight) + 'px'; m.classList.toggle('more', m.scrollHeight > m.clientHeight + (m.classList.contains('more') ? 34 : 4)); }; el.insertBefore(m, k[a]); k.slice(a, z).forEach(function (e) { m.appendChild(e); }); if (window.ResizeObserver) new ResizeObserver(function () { requestAnimationFrame(f); }).observe(m); setTimeout(f, 0);
  }
  function show(name, el) { N.redo = null; root.innerHTML = ''; N.at = name; root.className = name || ''; if (el) { middle(el); root.appendChild(el); var f = el.querySelector('[data-first]') || el.querySelector('button'); if (f && !SR.touch) setTimeout(function () { f.focus({ preventScroll: true }); }, 40); } document.body.classList.toggle('menu', !!name); }
  N.init = function (host) {
    root = host; load = document.getElementById('load'); SR.on('lang', function () { if (N.redo) N.redo(); });   // a page that is open changes its language where it stands
    // Esc, P or Start: one step back, always, and only here (main.js calls it once a press). lost: the Esc that took the mouse away has already opened the menu
    var lost = -1e9; SR.on('pauseKey', function () { if (performance.now() - lost < 350) return; if (!N.at) { if (G.running && !G.noPause) N.pause(); } else if (N.at === 'pause') leave(); else if (N.back) { A('uiOk'); N.back(); } });
    SR.on('wantPause', function () { if (!N.at && G.running && !G.noPause) { lost = performance.now(); N.pause(); } });
    document.addEventListener('visibilitychange', function () { if (document.hidden && G.running && !N.at && !SR.test) N.pause(); });
    document.addEventListener('pointerlockchange', function () { if (N.at || SR.Wait.asks()) SR.In.unlock(); });   // the browser can hand the mouse over a moment after the chapter that wanted it has failed
    root.addEventListener('keydown', function (e) { if (e.repeat && /Enter|Space/.test(e.code)) return e.preventDefault(); var l = Array.prototype.slice.call(root.querySelectorAll('button,input,select,a[href]')), i = l.indexOf(document.activeElement), side = i >= 0 && l[i].classList.contains('tile'); if (e.code === 'ArrowDown' || e.code === 'ArrowUp' || side && (e.code === 'ArrowLeft' || e.code === 'ArrowRight')) { if (document.activeElement && /INPUT|SELECT/.test(document.activeElement.tagName) && document.activeElement.type !== 'checkbox' && e.code === '') return; e.preventDefault(); l = l.filter(function (x) { return !x.disabled; }); i = l.indexOf(document.activeElement); i = (i + (/Down|Right/.test(e.code) ? 1 : -1) + l.length) % l.length; l[i].focus(); } });
  };
  // a pad can work the menus too
  var padWait = 0; N.frame = function (real) { if (!N.at || SR.In.dev !== 'pad') return; padWait -= real; var l = Array.prototype.slice.call(root.querySelectorAll('button:not(:disabled),input,a[href]')), i = l.indexOf(document.activeElement), side = i >= 0 && l[i].classList.contains('tile') ? SR.In.move.x : 0, d = SR.In.move.y > .5 || side < -.5 ? -1 : SR.In.move.y < -.5 || side > .5 ? 1 : 0; if (d && padWait <= 0) { padWait = .22; (l[(i + d + l.length) % l.length] || l[0]).focus(); } if (!d) padWait = 0; if (SR.In.take('jump') && l[i]) l[i].click(); };

  function mark() { return '<div class="word"><svg viewBox="-7 0 134 120" aria-hidden="true"><path d="M60 112V46M60 46 44 30V8M60 46 76 30V8"/><path class="b" d="M22 84a42 42 0 0 1 0-48M98 84a42 42 0 0 0 0-48M8 94a60 60 0 0 1 0-68M112 94a60 60 0 0 0 0-68"/></svg><h1>' + SR.GAME_NAME.toUpperCase() + '</h1></div>'; }
  // the picture behind the menus: a still (in game.css), then ten seconds of the game that go round (assets/ui/title.mp4)
  var film = null; function home(on) {
    document.body.classList.toggle('home', on); if (!on) { document.body.classList.remove('boot'); if (film) { film.pause(); film.removeAttribute('src'); film.load(); film.remove(); film = null; } return; }
    var c = navigator.connection; if (film || window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches || c && c.saveData) return; var v = film = h('video'); v.muted = v.loop = v.playsInline = true; v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('aria-hidden', 'true'); v.disableRemotePlayback = true; v.addEventListener('playing', function () { v.classList.add('on'); }); v.src = 'assets/ui/title.mp4?v=' + SR.ASSET_V; document.getElementById('home').appendChild(v); var p = v.play(); if (p && p.catch) p.catch(function () {});
  }
  // whatever page held the sound back (pause, a fault), the way on from it brings the sound back too
  function sound() { if (SR.Audio && SR.Audio.hold) SR.Audio.hold(document.hidden); }
  N.title = function () {
    if (SR.R.stale()) return location.reload();   // (another quality was chosen while a chapter was running: R.setQuality)
    bank(); home(true); busy = true; sound(); SR.hush(); if (SR.Hud) { SR.Hud.show(false); SR.Hud.clear(); } SR.In.unlock(); G.paused = false; if (!document.body.classList.contains('boot')) curtain(1); var go = function () { busy = false; curtain(0); draw(); setTimeout(function () { document.body.classList.remove('boot'); }, 700); };
    if (SR.Levels.title) SR.Main.start(SR.Levels.title(), {}, bar).then(function () { G.cine = true; go(); }).catch(oops); else { SR.Main.clear(); go(); }
    function draw() {
      var b = h('div', 'ttl', mark()), l = h('div', 'list'), s = SR.save, any = s.done[1] || s.ch > 1 || s.cp, on = N.CH[s.cpc] ? s.cpc : Math.min(5, s.ch), over = s.done[5] && !s.cp; N.back = null; if (over) l.appendChild(patrol()); else if (any) l.appendChild(btn('Continue', function () { N.play(on, s.cpc === on ? s.cp : 0); }, 'go', N.CH[on][0])); l.appendChild(btn(any ? 'Start again' : 'Begin', function () { if (any) sure(); else N.play(1); }, any ? '' : 'go')); l.appendChild(btn('Chapters', N.chapters)); if (s.done[3] && !over) l.appendChild(btn('Patrol', function () { N.play('patrol'); }, '', 'Fly the coast')); if (s.done[3]) l.appendChild(btn('Paint', N.paint)); l.appendChild(btn('Settings', function () { N.settings(N.title2); })); l.appendChild(btn('Controls', function () { N.controls(N.title2); }));
      b.appendChild(l); b.appendChild(h('p', 'foot', '<a href="/e63334287a3deaa3/">' + txt('Back Room') + '</a><a href="#credits" data-cr>' + txt('Credits') + '</a>' + (window.SR_PREVIEW ? '<span>' + txt('Preview build') + '</span>' : ''))); if (window.SR_PREVIEW && s.ch < 5) { var o = btn('Open every chapter (preview)', function () { s.ch = 5; [1, 2, 3, 4].forEach(function (c) { s.done[c] = s.done[c] || { t: 0 }; }); SR.writeSave(); draw(); }, 'tiny'); b.appendChild(o); } b.querySelector('[data-cr]').addEventListener('click', function (e) { e.preventDefault(); A('uiOk'); N.credits(); }); show('title', b); N.title2 = draw;
    }
  };
  // whose work is in the game. 100STYLE's licence (CC BY 4.0) asks for its name, its link and "changed" where players can see them: keep this page. CREDITS.md has every file
  var CREDITS = [['People', 'Microsoft Rocketbox avatar library (MIT licence), changed for this game.', ['github.com/microsoft/microsoft-rocketbox']],
    ['Movement', 'The 100STYLE dataset by Ian Mason (CC BY 4.0), changed for this game. Also the CMU Graphics Lab Motion Capture Database, Microsoft Rocketbox and Quaternius.', ['ianxmason.github.io/100style', 'creativecommons.org/licenses/by/4.0', 'mocap.cs.cmu.edu', 'quaternius.com']],
    ['Surfaces', 'Rock, grass, metal and wood scans from Poly Haven (CC0).', ['polyhaven.com']],
    ['Voices', 'Spoken by Kokoro, a computer voice. No real person was copied.', ['huggingface.co/hexgrad/Kokoro-82M']],
    ['Everything else', 'The story, the suits, the machines, the coast, the sounds and the music were made for this game. Its people and places are invented.', []]];
  N.credits = function () {
    var b = h('div', 'pane crd'); b.appendChild(h('h2', '', txt('Credits')));
    CREDITS.forEach(function (c) { b.appendChild(h('p', '', '<b>' + txt(c[0]) + '</b>' + txt(c[1]) + '<span>' + c[2].map(function (u) { return '<a href="https://' + u + '" target="_blank" rel="noopener noreferrer">' + u + '</a>'; }).join('') + '</span>')); });
    b.appendChild(btn('Back', N.title2, 'back')); N.back = N.title2; show('credits', b); N.redo = N.credits;
  };
  // once the story is told, this is what there is to do: on the last card and on the title
  function patrol(name) { var p = SR.save.best.patrol, n = p && p.nights || 0; return btn(name || 'Patrol', function () { SR.In.lock(); N.play('patrol'); }, 'go', n ? SR.t('Night {n}', { n: n + 1 }) : 'The coast by night. Lamps you keep earn new paint'); }
  function sure() { var b = h('div', 'pane'); b.appendChild(h('h2', '', txt('Start again'))); b.appendChild(h('p', 'now', txt('Back to the first minute of the story. The chapters you have finished stay open.'))); b.appendChild(btn('Start again', function () { N.play(1, 0, true); }, 'go')); b.appendChild(btn('Back', N.title2, 'back')); N.back = N.title2; show('chapters', b); }
  N.chapters = function () {
    var b = h('div', 'pane'), l = h('div', 'chs'); b.appendChild(h('h2', '', txt('Chapters')));
    if (SR.save.best.open || SR.save.done[1]) { var first = btn('Before the storm', function () { N.play(1, 0, 'only'); }, 'ch', 'One minute in the finished rig, where the story opens.'); first.insertBefore(h('i', '', '0'), first.firstChild); l.appendChild(first); } ORDER.forEach(function (c) { var open = c <= SR.save.ch || SR.save.done[c], d = SR.save.done[c], at = open && SR.save.at[c], e = btn(N.CH[c][0], function () { if (at) part(c, at); else N.play(c); }, at ? 'ch part' : 'ch', at ? 'You are part of the way through. Your place is saved' : open ? N.CH[c][1] : 'Finish the chapter before it first'); e.disabled = !open; e.insertBefore(h('i', '', String(c)), e.firstChild); if (d && d.t) e.appendChild(h('u', '', time(d.t))); l.appendChild(e); }); b.appendChild(l); b.appendChild(btn('Back', N.title2, 'back')); N.back = N.title2; show('chapters', b);
  };
  // a chapter that is begun: on from its save point, or from the beginning
  function part(c, at) { var b = h('div', 'pane'); b.appendChild(h('h2', '', txt(N.CH[c][0]))); b.appendChild(btn('Carry on from the last save point', function () { N.play(c, at); }, 'go')); b.appendChild(btn('From the beginning', function () { N.anew = c; N.play(c); })); b.appendChild(btn('Back', N.chapters, 'back')); N.back = N.chapters; show('chapters', b); }
  // what colour the Kittiwake is
  N.paint = function () {
    var b = h('div', 'pane pnt'), l = h('div', 'tiles'), S = SR.Suit; b.appendChild(h('h2', '', txt('Paint'))); S.LIVERY.forEach(function (p, i) { var open = S.open(i), e = btn(p.name, function () { SR.save.livery = i; SR.writeSave(); l.querySelectorAll('.tile').forEach(function (q, j) { q.classList.toggle('on', j === i); q.setAttribute('aria-pressed', j === i); }); }, 'tile' + (SR.save.livery === i ? ' on' : ''), open ? '' : p.ch === 5 ? 'Finish the story' : p.ch ? SR.t('Finish chapter {n}', { n: p.ch }) : SR.t('Patrol lamps: {n} of {of}', { n: S.lamps(), of: p.lamps })); e.disabled = !open; e.setAttribute('aria-pressed', SR.save.livery === i); if (SR.save.livery === i) e.setAttribute('data-first', ''); e.insertBefore(h('img'), e.firstChild); e.firstChild.src = 'assets/ui/paint' + i + '.webp'; e.firstChild.alt = ''; e.firstChild.width = 384; e.firstChild.height = 480; l.appendChild(e); }); b.appendChild(l); b.appendChild(btn('Back', N.title2, 'back')); N.back = N.title2; show('chapters', b);
  };
  function time(s) { s = Math.round(s); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }

  // where one is: the chapter and save point "Continue" goes to, and (at) the save point this chapter keeps while others are opened.
  // That one goes down again only if the player has asked to begin the chapter anew (N.anew), not when the chapter before it runs on into it
  function keep(id, cp) { var s = SR.save; s.cpc = id; s.cp = cp; if (cp && (N.anew === id || !(s.at[id] > cp))) s.at[id] = cp; SR.writeSave(); }
  // The time a chapter has taken so far. The game's clock begins at nought in every place that is built, so what it shows goes onto the chapter's own clock whenever
  // that place is left: put down, restarted, out to the title, on to another place, or the end. Only once each time (N.on), and never the clock of the title's own scene
  function bank() { if (N.on) N.time = (N.time || 0) + G.time; N.on = false; }
  // fresh: from the opening on, seen or not (js/levels/opening.js); 'only': just that, and back to the title, with the story's own place kept
  N.play = function (id, cp, fresh) {
    if (busy) return; busy = true; N.fresh = fresh || false; var mk = SR.Levels[id]; if (!mk) { busy = false; return; } if (N.tried === 1) N.tried = 2; else { N.tried = 0; N.seen = {}; } sound(); if (SR.Audio && SR.Audio.init) SR.Audio.init(); show(null); bank(); if (!cp || N.id !== id || N.cp !== cp) { N.time = N.kos = 0; N.book = {}; N.whole = !cp; } if (fresh === true) N.anew = id; else if (N.anew !== id) N.anew = 0; N.id = id; N.cp = cp || 0; SR.resetLines(); if (SR.Hud) { SR.Hud.show(false); SR.Hud.clear(); } SR.In.lock(); var lv = mk(); home(false);
    if (typeof id === 'number' && fresh !== 'only') keep(id, cp || 0); G.cine = false; G.noPause = false;
    return enter(id, lv, cp || 0);
  };
  // the way into a chapter. The first time there is a lot to fetch: the loading screen (js/wait.js). After that most of it is in memory, so it stays black and
  // that screen only comes if it takes long after all. Building a place holds the whole page, so on a computer that needs long for it the screen has to be up
  // before: took = how long each place took the last time. inside = a move to another place in the middle of a chapter: black too, if the computer is quick
  var took = {}, slow = 0, LONG = 2500; function enter(id, lv, cp, inside) {
    var key = id + (lv.place || ''), was = took[key], t = 0, first = !SR.test && (was === undefined ? !inside || slow > LONG : was > LONG), cover = function () { return SR.Wait.show(id, lv.quiet, inside && cp); }, late = first ? 0 : setTimeout(function () { if (busy) cover(); }, 1500);
    bar(0); curtain(1, typeof id === 'number' && !lv.quiet && SR.test ? id : '', SR.test ? lv.quiet ? SR.GAME_NAME : id === 'patrol' ? 'Patrol' : N.CH[id][0] : '');
    return (first ? cover() : Promise.resolve()).then(function () { t = performance.now(); return SR.Main.start(lv, { cp: cp }, bar); }).then(function () { N.on = true; clearTimeout(late); t = performance.now() - t; if (was === undefined) { slow = t; took[key] = 0; } else took[key] = t; busy = false; curtain(0); if (SR.Hud) SR.Hud.show(true); }).catch(function (e) { clearTimeout(late); oops(e); });
  }
  N.checkpoint = function (i) { if (typeof N.id === 'number') keep(N.id, i); N.cp = i; if (SR.Hud && i) SR.Hud.toast('Saved', 1); };
  // somewhere else in the same chapter, behind a picture that is already black. fresh: the clock starts again
  N.swap = function (cp, fresh) {
    if (busy) return; busy = true; bank(); if (fresh) { N.time = 0; N.book = {}; N.tried = 0; N.seen = {}; } N.cp = cp; if (typeof N.id === 'number') keep(N.id, cp); SR.hush(); if (SR.Hud) { SR.Hud.show(false); SR.Hud.clear(); }
    setTimeout(function () { enter(N.id, SR.Levels[N.id](), cp, true); }, 0);   // not from inside a step: the world it is standing in goes away
  };
  // what the end card counts: the same numbers for the whole chapter, returns to a save point included
  N.tally = function (d) { var b = N.book || (N.book = {}); for (var k in d) if (b[k] == null) b[k] = d[k]; return b; };
  SR.on('ko', function (f) { if (f.D && !f.friend) N.kos = (N.kos || 0) + 1; });   // everyone laid out since the chapter began, falls included
  // nobody picks the player up (a chapter that did not think of it): back to the last save point after nine seconds. By the game's own clock: by the wall's, a
  // slow computer got here before the story did
  SR.on('playerDown', SR.again); SR.on('caught', SR.again);
  var fell = 0; SR.on('playerDown', function () { var L = G.level, iv = setInterval(function () { if (G.level !== L || !G.player || !G.player.dead || N.failing || busy) return clearInterval(iv); if (G.time - fell > 9) { clearInterval(iv); console.warn('stormrig: nobody came for the player'); N.fail('The rig is down'); } }, 400); fell = G.time; });
  // tried: back at a save point after a failure. The scenes that were already seen from here (N.seen) pass by at once
  N.retry = function () { N.tried = 1; N.play(N.id, N.cp || 0, N.fresh); };
  function oops(e) { console.error(e && e.stack || e); busy = false; N.back = null; SR.In.unlock(); if (SR.Wait.up()) return SR.Wait.fail('That did not load. Check the connection and try again.'); curtain(0); var b = h('div', 'pane'); b.appendChild(h('h2', '', txt('That did not load'))); b.appendChild(h('p', '', txt('Check the connection and try again.'))); b.appendChild(btn('Try again', function () { location.reload(); }, 'go')); show('oops', b); }
  // the graphics have been taken away (R.watchLoss): the game waits. Not back some seconds after somebody looks at the page: only a reload helps
  var wait = 0; N.lost = function (on) {
    clearInterval(wait); if (!on) { if (N.at === 'gone') { if (G.level) N.pause(); else N.title2(); } return; } if (G.running && !N.at) N.pause(); var t = 0;
    wait = setInterval(function () { if (document.hidden || (t += .5) < 6) return; clearInterval(wait); var b = h('div', 'pane'); b.appendChild(h('h2', '', txt('The picture is gone'))); b.appendChild(h('p', '', txt('Your device took the graphics back while the game was away. The last save point still holds.'))); b.appendChild(btn('Reload', function () { location.reload(); }, 'go')); N.back = null; show('gone', b); }, 500);
  };
  // the game has broken down and can't go on by itself (main.js counts the faults)
  N.jammed = function () {
    if (N.at || busy) return; SR.Main.pause(true); SR.In.unlock(); if (SR.Audio && SR.Audio.hold) SR.Audio.hold(true); var b = h('div', 'pane'); b.appendChild(h('h2', '', txt('Something has jammed'))); b.appendChild(h('p', '', txt('A fault in the game, not yours. The last save point still holds.')));
    b.appendChild(btn('Restart from the last save point', N.retry, 'go')); b.appendChild(btn('Quit to title', function () { N.title(); })); N.back = null; show('jam', b);
  };
  function curtain(on, n, name) { if (!on) SR.Wait.done(); load.classList.toggle('on', !!on); if (on) { load.querySelector('small').textContent = n ? SR.T('Chapter {n}', { n: n }) : ''; load.querySelector('b').textContent = name ? SR.T(name) : ''; } }
  function bar(k) { SR.Wait.part(k); load.querySelector('i').style.transform = 'scaleX(' + Math.max(.02, Math.min(1, k)) + ')'; } N.bar = bar; N.curtain = curtain;

  N.pause = function () {
    if (busy) return; SR.Main.pause(true); SR.In.unlock(); if (SR.Audio) SR.Audio.hold && SR.Audio.hold(true); var b = h('div', 'pane'); b.appendChild(h('h2', '', txt('Paused'))); if (SR.Hud.goalText) b.appendChild(h('p', 'now', txt(SR.Hud.goalText))); b.appendChild(btn('Resume', N.resume, 'go')); b.appendChild(btn('Restart from the last save point', N.retry)); b.appendChild(btn('Settings', function () { N.settings(N.pause); })); b.appendChild(btn('Controls', function () { N.controls(N.pause); })); b.appendChild(btn('Quit to title', function () { SR.Main.pause(true); N.title(); })); N.back = null; show('pause', b);
  };
  // Out of the pause menu, back to play. After an Esc a browser gives the mouse back only to a click or another key: so the menu goes, and the picture waits for one
  function leave() { if (SR.In.dev !== 'kbm' || SR.In.lastKey !== 'Escape') return N.resume(); A('uiOk'); N.back = N.pause; show('ready', btn('Click to go on', N.resume, 'rdy')); }
  N.resume = function () { show(null); if (SR.Audio && SR.Audio.hold) SR.Audio.hold(false); SR.Main.pause(false); };

  var SETS = [['volume', 'Volume', 0, 1], ['music', 'Music', 0, 1], ['voice', 'Voices', 0, 1], ['sens', 'Look speed', .3, 2.5], ['invertY', 'Flip up and down'], ['assist', 'Aim help'], ['subtitles', 'Subtitles'], ['shake', 'Screen shake'], ['flashes', 'Bright flashes'], ['vibrate', 'Vibration'], ['difficulty', 'Difficulty', [['easy', 'Easy'], ['normal', 'Normal'], ['hard', 'Hard']]], ['quality', 'Graphics', [['', 'Automatic'], ['low', 'Low'], ['medium', 'Medium'], ['high', 'High']]]];
  N.settings = function (back, lang) {
    var b = h('div', 'pane set'), f = h('div', 'rows'), st = SR.settings; b.appendChild(h('h2', '', txt('Settings'))); SETS.forEach(function (s) {
      var r = h('label', 'row', '<span>' + txt(s[1]) + '</span>'), i; if (Array.isArray(s[2])) { i = h('div', 'seg'); s[2].forEach(function (o) { var x = h('button', (st[s[0]] || '') === o[0] ? 'on' : '', txt(o[1])); x.type = 'button'; x.addEventListener('click', function (e) { e.preventDefault(); st[s[0]] = o[0] || null; if (s[0] === 'difficulty') st.difficulty = o[0]; i.querySelectorAll('button').forEach(function (q) { q.classList.toggle('on', q === x); }); done(s[0]); }); i.appendChild(x); }); r = h('div', 'row', r.innerHTML); }
      else if (s.length === 4) { i = h('input'); i.type = 'range'; i.min = s[2]; i.max = s[3]; i.step = .01; i.value = st[s[0]]; i.addEventListener('input', function () { st[s[0]] = +i.value; done(s[0]); }); } else { i = h('input'); i.type = 'checkbox'; i.checked = !!st[s[0]]; i.addEventListener('change', function () { st[s[0]] = i.checked; done(s[0]); }); } r.appendChild(i); f.appendChild(r); });
    var lg = h('div', 'row', '<span>' + txt('Language') + '</span><div data-lang-toggle></div>'); f.appendChild(lg); b.appendChild(f); b.appendChild(btn('Back', back, 'back')); N.back = back; show('set', b); N.redo = function () { N.settings(back, true); }; if (window.BackRoomLang && BackRoomLang.apply) BackRoomLang.apply(lg);
    if (lang && !SR.touch) setTimeout(function () { var q = lg.querySelector('[aria-checked=true]'); if (q) q.focus({ preventScroll: true }); }, 60);
    function done(k) { SR.saveSettings(); if (SR.Audio && SR.Audio.setVolume) SR.Audio.setVolume(); if (k === 'quality') { SR.R.setQuality(st.quality); var w = f.querySelector('.wait') || f.appendChild(h('p', 'now wait')); w.textContent = SR.R.stale() ? SR.t('The new graphics start when you are back at the title.') : ''; } }
  };
  // the Controls page: one suit at a time, the one in use first, with what every move is good for. On a keyboard there is the way to other keys as well (SR.In.keys)
  var CTL = [
    ['foot', 'On foot', 'No armour, and nothing to hide behind but the dark.', [['crouch', 'Crouch', 'Quieter, and much harder to see'], ['sprint', 'Run', 'Fast, and loud'], ['fire', 'Throw a bolt', 'Hold, aim, let go. Guards go to look at the noise'], ['jump', 'Roll', 'While you are moving']]],
    ['kettle', 'The Kettle', 'The first suit: steam and boiler plate. Slow, and very hard to stop. Slam, charge and Boil Over cost steam, and every blow that lands brings some back.', [['fire', 'Ram', 'Three in a row: the third one throws them'], ['aim', 'Rivets', 'Hold, for anyone who keeps away'], ['sprat', 'Hook', 'Reels them in, pulls things down, carries you over a gap'], ['melee', 'Slam', 'Both fists on the floor. Everyone round you goes down'], ['sprint', 'Charge', 'Straight through them, and through planks'], ['beam', 'Boil Over', 'Every valve at once: throws everyone near, mends the hull'], ['jump', 'Hop', 'On a jet of steam']]],
    ['bird', 'Kittiwake', 'The second suit: light, quick, and it flies. The Big Light costs a charge. Lightning brings them all back.', [['sprint', 'Fly', 'Hold it and look where you want to go. The longer, the faster'], ['jump', 'Take off, rise'], ['crouch', 'Come down'], ['dash', 'Dash', 'In the air, to that side. Shakes off rockets'], ['fire', 'Blast', 'Hold to keep firing'], ['aim', 'Heavy blast', 'Hold until it is full, let go'], ['sprat', 'Sprats', 'Small rockets. Hold, sweep across them, let go'], ['beam', 'The Big Light', 'A beam that cuts what nothing else will'], ['melee', 'Punch', 'From the air a dive strike: down on top of them'], ['storm', 'Catch the lightning', 'Under a storm: hold, with a fist in the air']]]
  ], ALL = [['move', 'Move'], ['look', 'Look'], ['use', 'Use, take, climb in'], ['objective', 'Where to go'], ['skip', 'Skip a scene'], ['pause', 'Pause']];
  N.controls = function (back, kind, keys) {
    var P = G.running && G.player, ch = SR.save.cpc || SR.save.ch || 1, dev = SR.In.dev, b = h('div', 'pane ctl'), t = h('div', 'seg tabs'), w = h('div', 'cols'), two = h('div', 'two'), C, x; kind = kind || (P ? P.kind : ch === 1 ? 'foot' : ch === 2 ? 'kettle' : 'bird');
    function list(l, kind) { var g = h('div', 'ks'); l.forEach(function (r) { if (r[0] === 'pause' && dev === 'touch') return; var k = SR.Hud.key(r[0], kind); g.appendChild(h('kbd', '', k.replace(/&/g, '&amp;').replace(/</g, '&lt;'))); g.appendChild(h('span', '', (r[2] && k === SR.T(r[1]) ? '' : '<b>' + txt(r[1]) + '</b>') + (r[2] ? txt(r[2]) : ''))); }); return g; }
    b.appendChild(h('h2', '', txt('Controls'))); CTL.forEach(function (c) { if (c[0] === kind) C = c; var q = h('button', c[0] === kind ? 'on' : '', txt(c[1])); q.type = 'button'; if (c[0] === kind && !keys) q.setAttribute('data-first', ''); q.addEventListener('click', function () { A('uiOk'); N.controls(back, c[0]); }); t.appendChild(q); }); b.appendChild(t);
    var a = h('section', 'all'), e = h('section', '', '<h3>' + txt('Everywhere') + '</h3>'); CTL.forEach(function (c) { var q = h('div', c === C ? 'on' : ''); q.appendChild(h('p', 'say', txt(c[2]))); q.appendChild(list(c[3], c[0])); a.appendChild(q); });   // (all three lie on each other, so that the page keeps its height from one to the next)
     e.appendChild(list(ALL, kind)); w.appendChild(a); w.appendChild(e); b.appendChild(w);
    if (dev === 'kbm') { x = btn('Change keys', function () { SR.In.keys.open({ onClose: function () { N.controls(back, kind, true); } }); }); if (keys) x.setAttribute('data-first', ''); two.appendChild(x); } two.appendChild(btn('Back', back, 'back')); b.appendChild(two); show('ctl', b); N.back = back; N.redo = function () { N.controls(back, kind, keys); };
  };

  // the end of a chapter goes into the books: the best time (only of a chapter played from its start: N.whole), how far the story has come, new paint (a row of its own). Answers how long it took
  var got = 0; function book(rows) {
    bank(); var id = N.id, t = N.time, d = SR.save.done[id] || {}; if (typeof id === 'number') { if (N.whole) d.t = d.t ? Math.min(d.t, t) : t; SR.save.done[id] = d; N.anew = 0; N.whole = true; SR.save.ch = Math.max(SR.save.ch, Math.min(5, id + 1)); delete SR.save.at[id]; keep(Math.min(5, id + 1), 0); } N.time = N.kos = 0; N.book = {}; N.cp = 0;
    var B = SR.save.best, had = B.paint || [0]; got = 0; SR.Suit.LIVERY.forEach(function (p, i) { if (SR.Suit.open(i) && had.indexOf(i) < 0) { had = had.concat(i); rows.unshift(['New paint', txt(p.name)]); got = i; } }); if (had !== B.paint) { B.paint = had; SR.writeSave(); } return t;
  }
  // straight on into the next chapter, behind a picture that is already black. What an end card would have said waits in N.past until the next chapter has a quiet moment for it (N.told)
  N.next = function (rows) {
    if (busy) return; var id = N.id; rows = rows || []; N.past = { id: id, t: book(rows), rows: rows }; busy = true; N.fresh = false; N.tried = 0; N.seen = {}; N.id = id + 1; SR.resetLines(); if (SR.Hud) { SR.Hud.show(false); SR.Hud.clear(); } G.cine = false; G.noPause = false;
    setTimeout(function () { enter(N.id, SR.Levels[N.id](), 0, true); }, 0);   // not from inside a step: the world it is standing in goes away
  };
  N.told = function (id) { var p = N.past; if (!p || p.id !== id) return; N.past = null; SR.Hud.toast(SR.T(N.CH[id][0]) + ' · ' + time(p.t) + p.rows.filter(function (r) { return r[1]; }).map(function (r) { return ' · ' + SR.T(r[0]) + ': ' + r[1]; }).join('')); };
  // Behind the card the world goes on: whoever was in it stands there, beside the words (above them on an upright phone), in the new paint if there is any.
  // st: what the chapter wants to be seen: { a: where the eye stands round them (0 = in front), d: how far, h: how high, fov, c(out): the middle of it, sway }
  function stage(st) {
    N.st = st; var P = G.player, V = THREE.Vector3, c = new V(), e = new V(), f = new V(), r = new V(), u = new V(), t0 = performance.now(), up = new V(0, 1, 0); G.cine = true; P.god = P.frozen = true; P.auto = null; P.dark = P.soot = 0; P.actor.root.visible = true; if (got && P.kind === 'bird') SR.Suit.repaint(P.suit.mat, got);
    function eye() {
      var tm = (performance.now() - t0) / 1000, a = (st.yaw == null ? P.actor.root.rotation.y : st.yaw) + (st.a || 0) + (st.sway == null ? .13 : st.sway) * Math.sin(tm * .19 - .6), d = (st.d || 4.6) * (innerWidth < innerHeight ? 1.12 : 1); if (st.c) st.c(c); else c.copy(P.cpos); e.set(c.x + Math.sin(a) * d, c.y + (st.h || 0), c.z + Math.cos(a) * d);
      // the eye looks past them, so that they stand where the words are not
      var q = innerWidth / innerHeight, k = Math.tan((st.fov || 34) * Math.PI / 360) * (q < 1 ? Math.min(2.05, 1.05 / q) : 1); f.subVectors(c, e); d = f.length(); f.divideScalar(d); r.crossVectors(f, up).normalize(); u.crossVectors(r, f); c.addScaledVector(r, q < 1 ? 0 : -(st.x || .40) * k * q * d).addScaledVector(u, q < 1 ? -(st.y || .48) * k * d : 0); return e;
    }
    SR.Cam.cine = { pos: eye, at: function () { return c; }, fov: st.fov || 34, cut: true }; SR.fade(0, 1.3);
  }
  N.done = function (rows, st) {
    rows = rows || []; var id = N.id, t = book(rows), D = SR.save.done, all = 0; SR.In.unlock(); if (SR.Hud) SR.Hud.show(false); if (st && G.player) stage(st); else SR.Main.pause(true); if (id === 5 && [1, 2, 3, 4, 5].every(function (c) { all += D[c] && D[c].t || 0; return D[c] && D[c].t; })) rows.push(['All five chapters, best times', time(all)]);
    var b = h('div', 'pane end'); b.appendChild(h('small', '', typeof id === 'number' ? txt('Chapter {n}', { n: id }) : '')); b.appendChild(h('h2', '', txt(id === 'patrol' ? 'Patrol' : N.CH[id][0]))); var ul = h('div', 'rows'); rows.splice(rows.filter(function (r) { return r[0] === 'New paint'; }).length, 0, ['Time', time(t)]); rows.forEach(function (r) { ul.appendChild(h('div', 'row', '<span>' + txt(r[0]) + '</span><b>' + r[1] + '</b>')); }); b.appendChild(ul);
    if (got) { var n = got, w = btn('Wear it from now on', function () { SR.save.livery = n; SR.writeSave(); w.disabled = true; w.firstChild.textContent = SR.T('It is on the rig'); var g = b.querySelector('.go'); if (g) g.focus(); }, 'wear', SR.Suit.LIVERY[n].name); b.appendChild(w); }
    if (id === 5 || id === 'patrol') b.appendChild(patrol(id === 5 ? '' : 'Next night')); else b.appendChild(btn('Next chapter', function () { SR.In.lock(); N.play(id + 1); }, 'go', N.CH[id + 1][0])); if (id !== 'patrol') b.appendChild(btn('Play it again', function () { N.play(id); })); b.appendChild(btn('Quit to title', N.title)); b.querySelector('.go').setAttribute('data-first', ''); N.back = null; show('end', b); A('goal');
  };
  // down: a breath of black, then back at the last safe place
  N.fail = function (line, wait) { if (N.failing || busy) return; N.failing = true; bank(); if (SR.Hud) { SR.Hud.lost(true); SR.Hud.card('', line || 'The rig is down', 2.6); } SR.G.noPause = true; SR.stopScripts('story'); var s = SR.fade(1, wait || 2.2); var iv = setInterval(function () { var stuck = N.at === 'jam'; if (!s.done && !stuck) return; clearInterval(iv); N.failing = false; if (!stuck) N.retry(); }, 60); };
})();
