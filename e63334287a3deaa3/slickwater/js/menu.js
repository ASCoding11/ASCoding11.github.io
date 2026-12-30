/*
 * The menus (RP.Menu): the title, the pause menu, jobs, settings and controls, and getting about in them without a mouse.
 *   .show(id)     that screen, or null for the street (also RP.showScreen)     .open()   the one that is up     .back()   one step back
 *   .map(from)    the whole map; Close goes back to 'pause' or to the street   .pad(dt)  a controller in the menus, once a frame
 *   .build()      once, when everything is loaded: what the buttons do         .offer()  Continue or New game    .pauseText()
 * js/main.js starts, pauses and ends the game (RP.Game); it asks for a screen here.
 * Changing a key hides the screen and shows #ask until a key or button comes: nothing else hears it (RP.In.capture).
 */
(function () {
  'use strict';
  var Mn = RP.Menu = {}, $ = function (id) { return document.getElementById(id); }, t = function (s, v) { return RP.t(s, v); };
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function Game() { return RP.Game; }
  var G = RP.G, M = RP.M;

  // ------------------------------------------------------------------ which screen is up, and getting about in it
  function showScreen(id) {
    document.querySelectorAll('.screen').forEach(function (s) { s.hidden = s.id !== id; }); document.body.classList.toggle('inmenu', !!id); $('hud').hidden = !!id && id !== 'pause'; if (RP.touch) $('touch').hidden = !!id;
    // every screen opens with a control focused (keyboard and gamepad start from it); the game itself has none
    if (id) focusFirst(id); else if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  }
  Mn.show = RP.showScreen = showScreen;
  // ---- menus without a mouse: arrows, the d-pad or the left stick move between a screen's controls, Enter or A presses, Esc or B goes
  // back, left and right change a setting
  function curScreen() { return document.querySelector('.screen:not([hidden])'); }
  function focusables(scr) { return Array.prototype.filter.call(scr.querySelectorAll('button, a.btn, select, input'), function (el) { return !el.hidden && el.offsetParent !== null; }); }
  function focusFirst(id) { var scr = $(id), el = scr && (scr.querySelector('.mcard[aria-current=true], .btn.primary:not([hidden])') || focusables(scr)[0]); if (el) try { el.focus({ preventScroll: true }); } catch (e) {} }
  function moveFocus(d) { var scr = curScreen(); if (!scr) return; var L = focusables(scr), i = L.indexOf(document.activeElement); i = i < 0 ? (d > 0 ? 0 : L.length - 1) : (i + d + L.length) % L.length; if (L[i]) { L[i].focus(); if (L[i].scrollIntoView) L[i].scrollIntoView({ block: 'nearest' }); } }
  function adjust(d) {   // left / right on a setting; false if the focused control is not one
    var el = document.activeElement; if (!el) return false;
    if (el.tagName === 'SELECT') { var n = M.clamp(el.selectedIndex + d, 0, el.options.length - 1); if (n !== el.selectedIndex) { el.selectedIndex = n; el.dispatchEvent(new Event('change', { bubbles: true })); } return true; }
    if (el.type === 'range') { if (d > 0) el.stepUp(); else el.stepDown(); el.dispatchEvent(new Event('change', { bubbles: true })); return true; } return false;
  }
  function goBack() { var scr = curScreen(), b = scr && scr.querySelector('#wearDone, #carDone, #photoDone, #missionsBack, #credBack, #repBack, #setBack, #ctlBack, #mapBack, #subDone, #pResume, #noteOk'); if (b) b.click(); }
  var mp = { dir: '', t: 0, a: false, b: false, x: false, y: false };
  function menuPad(dt) {
    if (RP.Photo && RP.Photo.on) { mp.b = true; return; }   // (js/photo.js reads the controller itself)
    if (window.GameShop && window.GameShop.isOpen()) { var sp = RP.In.firstPad(); if (sp && sp.buttons[1] && sp.buttons[1].pressed) { mp.b = true; window.GameShop.close(); } return; }   // (the shop lies over everything: B closes it)
    if (!curScreen() || !navigator.getGamepads) return; var pads = navigator.getGamepads(), gp = null, i; for (i = 0; i < pads.length; i++) if (pads[i] && pads[i].connected) { gp = pads[i]; break; } if (!gp) return;
    var B = function (n) { return !!(gp.buttons[n] && gp.buttons[n].pressed); }, map = RP.Map && RP.Map.shown() && RP.Map.pad, ax = map ? 0 : gp.axes[0] || 0, ay = map ? 0 : gp.axes[1] || 0, dir = B(12) || ay < -0.6 ? 'u' : B(13) || ay > 0.6 ? 'd' : B(14) || ax < -0.6 ? 'l' : B(15) || ax > 0.6 ? 'r' : '', go = false;
    if (dir !== mp.dir) { mp.dir = dir; mp.t = 0.38; go = !!dir; } else if (dir) { mp.t -= dt; if (mp.t <= 0) { mp.t = 0.13; go = true; } }
    if (go) { document.body.classList.add('padnav'); if (map && map(dir)) { /* the map's own list */ } else if (dir === 'u') moveFocus(-1); else if (dir === 'd') moveFocus(1); else if (!adjust(dir === 'r' ? 1 : -1)) moveFocus(dir === 'r' ? 1 : -1); }
    var a = B(0), b = B(1), x = B(2), y = B(3); if (map) { if (x && !mp.x) { document.body.classList.add('padnav'); map('x'); } if (y && !mp.y) map('y'); var lb = B(4), rb = B(5); if (lb && !mp.lb || rb && !mp.rb) { document.body.classList.add('padnav'); map(rb ? 'rb' : 'lb'); } mp.lb = lb; mp.rb = rb; if (a && !mp.a && map('a')) mp.a = a; if (b && !mp.b && map('b')) mp.b = b; } mp.x = x; mp.y = y;
    if (a && !mp.a && document.activeElement && document.activeElement !== document.body) { document.body.classList.add('padnav'); document.activeElement.click(); } if (b && !mp.b) goBack(); mp.a = a; mp.b = b;
  }
  window.addEventListener('keydown', function (e) {
    if (!curScreen() || e.defaultPrevented) return; var el = document.activeElement, plain = !el || el === document.body || el.tagName === 'BUTTON' || el.tagName === 'A';
    if (e.code === 'ArrowDown' || (plain && e.code === 'ArrowRight')) { moveFocus(1); e.preventDefault(); } else if (e.code === 'ArrowUp' || (plain && e.code === 'ArrowLeft')) { moveFocus(-1); e.preventDefault(); } else if (e.code === 'Escape' && !G.running) goBack();
  });
  window.addEventListener('mousemove', function () { document.body.classList.remove('padnav'); });
  // ------------------------------------------------------------------ what the buttons do
  // the full map: the game waits behind it, and Close goes back to where it was opened from
  var mapFrom = null;
  function openMap(from) { if (!G.running || G.over || G.loading) return; mapFrom = from; G.paused = true; Game().sound(); if (RP.HUD.wheelOn) RP.HUD.closeWheel(false); showScreen('map'); Game().unlock(); RP.Map.open(); }
  function pauseText() { var o = RP.HUD.obj || {}, m = RP.Run.cur; $('pObj').textContent = o.text ? RP.again(o.text) : RP.Gps.corner(G.focus.x, G.focus.z); $('pHint').textContent = RP.HUD.keyed(o.sub); $('pSmooth').hidden = !(RP.Hints && RP.Hints.slow && RP.Hints.lower()); $('pClothes').hidden = !(RP.Locker && RP.Locker.may()); $('pCars').hidden = !(RP.MyCars && RP.MyCars.may()); $('pShop').hidden = !(RP.Locker && RP.Locker.shop()); $('pRestart').hidden = $('pLeave').hidden = !m; }
  // the EN | ES switch: lang.js turns the page's own text over; what was put together here is made again
  document.addEventListener('backroom:lang', function () { offer(); listJobs(); if (G.running) pauseText(); });
  function offer() { var on = Game().saved(); $('btnGoOn').hidden = !on; $('btnPlay').classList.toggle('primary', !on); $('btnPlay').textContent = RP.t('New game'); sure = false; var w = $('goOnWhere'); $('btnGoOn').after(w); $('btnPlay').classList.remove('sure'); w.textContent = on ? why() || where() : ''; w.classList.toggle('why', on && !!why()); w.hidden = !on; }
  // under Continue: who, where or in which job, how many jobs are done, the money
  // back after the graphics card gave up (js/main.js): said once, until you play
  var WHY = { stop: 'The graphics card stopped for a moment. Your place is saved.', low: 'The graphics card ran out of room, so the picture is simpler now. Your place is saved.',
    out: 'The browser closed the game to free memory. Your place is saved.', less: 'The browser closed the game to free memory. Low graphics need less (Settings).' };   // (the last two: js/report.js knows)
  function why() { var k = null; try { k = sessionStorage.getItem('slickwater:why'); } catch (e) {} if (!k && RP.Report && RP.Report.out()) k = RP.R.qname === 'low' ? 'out' : 'less'; return k && WHY[k] ? RP.t(WHY[k]) : ''; }
  function where() {
    var y = RP.save.you || {}, S = RP.save.story || {}, job = S.cur && RP.missions.list[S.cur.id], n = 0, all = RP.missions.order.length, z = RP.Gps.zone(y.x, y.z); for (var k in S.done || {}) if (RP.missions.list[k]) n++;
    return [y.who === 'mara' ? 'Mara' : 'Jonah', job ? RP.t(job.title) : z && RP.t(z), RP.t('{n} of {m} jobs', { n: n, m: all }), '$' + RP.Cash.n.toLocaleString('en-US')].filter(Boolean).join(' · ');
  }
  var sure = false;
  function mmss(s) { s = Math.round(s); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
  // Jobs: the ones that have been done, to play again, and the one that waits; beside them the chosen one with what its medals ask for
  var picked = null;
  function kindOf(d) { return d.kind === 'heist' ? RP.t('Heist') : d.kind === 'side' ? RP.t('Side job') : RP.t('Mission {n}', { n: d.num }); }
  function medal(on) { return '<svg viewBox="0 0 24 24" class="medal' + (on ? ' on' : '') + '" aria-hidden="true"><circle cx="12" cy="12" r="9"/>' + (on ? '<path d="M7.8 12.300l3 3 5.600-6"/>' : '') + '</svg>'; }
  function wonOf(id, m) { var o = ((RP.save.story || {}).done || {})[id]; return !!(o && o.medals && o.medals[m.id]); }
  function listJobs() {
    var done = (RP.save.story || {}).done || {}, L = RP.missions.list, all = RP.missions.order, ids = all.filter(function (id) { return done[id] || RP.Run.open(id); }), n = 0, m = 0, of = 0;
    all.forEach(function (id) { if (done[id]) n++; (L[id].medals || []).forEach(function (q) { of++; if (wonOf(id, q)) m++; }); });
    $('jobTally').textContent = RP.t('{n} of {all} jobs done', { n: n, all: all.length }) + (of ? ' \u00B7 ' + RP.t('{n} of {m} medals', { n: m, m: of }) : '');
    if (ids.indexOf(picked) < 0) picked = ids.filter(function (id) { return !done[id]; })[0] || ids[ids.length - 1] || null;   // (the one that waits first)
    $('missionList').innerHTML = ids.map(function (id) {
      var d = L[id]; return '<button class="mcard" data-m="' + id + '"><span class="mnum">' + (d.num || '') + '</span><b>' + esc(RP.t(d.title)) + '</b>' + (done[id] ? '<span class="won">' + (d.medals || []).map(function (q) { return medal(wonOf(id, q)); }).join('') + '</span>' : '<span class="mnew">' + esc(RP.t('New')) + '</span>') + '</button>';
    }).join('') || '<p>' + esc(RP.t('Nothing yet. The first one finds you.')) + '</p>';
    $('missionList').querySelectorAll('[data-m]').forEach(function (b) { var id = b.getAttribute('data-m'); b.onfocus = function () { pickJob(id); }; b.onclick = function () { pickJob(id); $('jobPlay').focus(); }; });
    pickJob(picked);
  }
  function pickJob(id) {
    picked = id; var d = id && RP.missions.list[id], o = d && ((RP.save.story || {}).done || {})[id]; $('missionList').querySelectorAll('[data-m]').forEach(function (b) { b.setAttribute('aria-current', b.getAttribute('data-m') === id); }); $('jobPick').hidden = !d; if (!d) return;
    $('jobKind').textContent = kindOf(d); $('jobName').textContent = RP.t(d.title); $('jobWhat').textContent = RP.t(d.blurb || ''); $('jobBest').textContent = o ? RP.t('Best {v}', { v: mmss(o.best) }) : ''; $('jobPlay').textContent = RP.t(o ? 'Play again' : 'Play');
    // 'Four tiers: most of the cake got there': its name, then what it asks. One with a name only keeps its secret
    $('jobMedals').innerHTML = (d.medals || []).map(function (m) { var w = RP.t(m.text), k = w.indexOf(': '), won = wonOf(id, m); return '<li' + (won ? ' class="on"' : '') + '>' + medal(won) + '<span><b>' + esc(k > 0 ? w.slice(0, k) : w) + '</b>' + (k > 0 ? ' ' + esc(w.charAt(k + 2).toUpperCase() + w.slice(k + 3)) : won ? '' : ' ' + esc(RP.t('Find out'))) + '</span></li>'; }).join('');
  }
  function playJob() {
    var id = picked, at = id && RP.Run.place(RP.missions.list[id].at); if (!at) return; RP.Audio.init(); Game().told(); if (!G.running) { G.running = true; RP.Clock.set(Game().hour()); }
    showScreen(null); G.paused = false; Game().lock(); Game().go(at, { fresh: true, wait: RP.Run.cast(id), then: function () { Game().sound(); RP.Run.start(id, 0); } });
  }
  // the title's dial turns until the number of the line you are on stands under the mark
  var turned = 0;
  function dial(el) { var L = focusables($('title')), i = L.indexOf(el); if (i < 0) return; var want = -36 * i, d = ((want - turned) % 360 + 540) % 360 - 180; turned += d; $('dialG').style.transform = 'rotate(' + turned + 'deg)'; }
  function buildMenus() {
    edges();
    offer(); listJobs();
    $('btnGoOn').onclick = function () { Game().play('load'); };
    $('btnPlay').onclick = function () { if (Game().saved() && !sure) { sure = true; $('btnPlay').textContent = RP.t('Start over? Press again'); $('goOnWhere').textContent = RP.t('Jobs and money go back to zero.'); $('btnPlay').after($('goOnWhere')); $('btnPlay').classList.add('sure'); return; } Game().play('new'); };
    // (Jobs opens with the one that comes next in view, a few before it)
    $('btnMissions').onclick = function () { picked = null; listJobs(); showScreen('missions'); var L = $('missionList'), c = L.querySelector('[aria-current=true]'); if (c) { var q = c.getBoundingClientRect(), z = L.getBoundingClientRect(); L.scrollTop += q.top - z.top - (z.height - q.height) * 0.4; } }; $('jobPlay').onclick = playJob;
    $('title').addEventListener('focusin', function (e) { dial(e.target); }); $('title').addEventListener('mouseover', function (e) { var b = e.target.closest('.menu .btn'); if (b) dial(b); }); $('title').querySelector('.menu').addEventListener('mouseleave', function () { dial(document.activeElement); }); $('missionsBack').onclick = function () { showScreen('title'); };
    $('btnSettings').onclick = function () { RP.Audio.init(); openSettings('title'); }; $('btnControls').onclick = function () { openControls('title'); };
    $('pResume').onclick = function () { Game().pause(false); }; $('pRestart').onclick = function () { showScreen(null); G.paused = false; Game().lock(); RP.Run.retry(); }; $('pLeave').onclick = function () { Game().leave(); };
    $('pSmooth').onclick = function () { var q = RP.Hints.lower(); if (!q) return; Game().keep(); RP.R.setQuality(q); }; $('pSettings').onclick = function () { openSettings('pause'); }; $('pMap').onclick = function () { openMap('pause'); }; $('mapBack').onclick = function () { Game().pause(mapFrom === 'pause'); }; $('pControls').onclick = function () { openControls('pause'); };
    $('pQuit').onclick = function () { Game().keep(); Game().title(); };
    $('noteOk').onclick = function () { try { localStorage.setItem('slickwater:note', '2'); } catch (e) {} showScreen('title'); };
    if (RP.touch) { $('tPause').addEventListener('click', function () { Game().pause(true); }); $('tMap').addEventListener('click', function () { openMap(null); }); }
    $('btnCredits').onclick = function () { RP.Credits.draw(); showScreen('credits'); $('credBody').scrollTop = 0; }; $('credBack').onclick = function () { showScreen('settings'); $('btnCredits').focus(); };
    $('btnReport').onclick = function () { RP.Report.draw(); $('repCopy').textContent = RP.t('Copy'); showScreen('report'); }; $('repBack').onclick = function () { showScreen('settings'); $('btnReport').focus(); };
    $('repCopy').onclick = function () { var b = this; if (navigator.clipboard) navigator.clipboard.writeText(RP.Report.text()).then(function () { b.textContent = RP.t('Copied'); }, function () { b.textContent = RP.t('Take a picture instead'); }); else b.textContent = RP.t('Take a picture instead'); };
    $('setBack').onclick = function () { RP.saveSettings(); if (qWant && qWant !== RP.R.qname) { if (G.running) Game().keep(); RP.R.setQuality(qWant); return; } showScreen(setFrom); };
  }
  // the controls of the device in hand first, the others a tab away
  function openControls(from) { showTab(RP.touch && RP.In.lastDevice !== 'pad' ? 'touch' : RP.In.lastDevice === 'pad' ? 'pad' : 'keys'); $('ctlBack').onclick = function () { showScreen(from); }; showScreen('controls'); }
  function showTab(k) {
    document.querySelectorAll('#ctlTabs .btn').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-c') === k); b.onclick = function () { showTab(b.getAttribute('data-c')); }; });
    document.querySelectorAll('.ctl').forEach(function (c) { c.hidden = c.getAttribute('data-c') !== k; }); document.querySelectorAll('.ctl [data-ic]').forEach(function (s) { if (!s.firstChild) s.innerHTML = RP.HUD.icon(s.getAttribute('data-ic')); });
  }
  var setFrom = 'title', qWant = null;
  function openSettings(from) {
    setFrom = from; qWant = null; showScreen('settings'); var S = RP.settings, f = $('setForm'), i, el;
    for (i = 0; i < f.elements.length; i++) { el = f.elements[i]; if (!el.name) continue; var v = el.name === 'quality' ? RP.R.qname : S[el.name]; if (el.type === 'checkbox') el.checked = !!v; else if (v != null) el.value = v; }
    f.onchange = function (e) {
      var t = e.target; if (!t.name) return; if (t.name === 'quality') { qWant = t.value; $('qNote').hidden = qWant === RP.R.qname; return; }   // applied by Done (the page reloads)
      S[t.name] = t.type === 'checkbox' ? t.checked : t.type === 'range' ? parseFloat(t.value) : t.value; if (t.name === 'volume') RP.Audio.setVolume(S.volume); if (t.name === 'music' && RP.Music.setVolume) RP.Music.setVolume(); RP.saveSettings(); RP.emit('setting', t.name);
    };
  }

  Mn.open = curScreen; Mn.back = goBack; Mn.pad = menuPad; Mn.map = openMap; Mn.pauseText = pauseText; Mn.offer = offer; Mn.build = buildMenus;
  // a list that goes on below its edge says so (the class fades it out there)
  function goesOn(el) { el.classList.toggle('more', el.scrollHeight - el.clientHeight - el.scrollTop > 14); }
  function edges() { document.querySelectorAll('.sheet.tall>.body, .wrows').forEach(function (el) { var f = function () { goesOn(el); }; el.addEventListener('scroll', f, { passive: true }); new ResizeObserver(f).observe(el); new MutationObserver(f).observe(el, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] }); }); }
  // a finished job's medals, for the card in the street: what each is called, and whether you have it
  Mn.medals = function (id) { return ((RP.missions.list[id] || {}).medals || []).map(function (m) { return '<span' + (wonOf(id, m) ? ' class="on"' : '') + '>' + medal(wonOf(id, m)) + esc(RP.t(m.text).split(': ')[0]) + '</span>'; }).join(''); };

  // ------------------------------------------------------------------ Controls
  // [action, words, more words]; '=' in front: fixed, with what is printed on it
  var KEYS = [
    ['Moving', [['up', 'Forward', 'Twice, holding the second time: sprint'], ['down', 'Backward'], ['left', 'Left'], ['right', 'Right'], ['sprint', 'Sprint', 'Forward twice does this. Or set a key to hold'], ['walk', 'Walk slowly'], ['jump', 'Jump, vault, climb', 'Dodge in a fist fight, roll while aiming'], ['stealth', 'Sneak', 'Behind a guard who hasn\'t seen you: take them down'], ['cover', 'Take cover', 'Aim to lean out, or fire without aiming'], ['interact', 'Use, pick up, swap']]],
    ['Fighting', [['aim', 'Aim', 'A quick tap of the right button keeps you aiming'], ['fire', 'Fire, or strike'], ['reload', 'Reload', 'With a full magazine: hit with the gun'], ['melee', 'Hit with what you hold', 'Sneaking, with nobody in reach: whistle, and they come to look'], ['throw', 'Throw', 'Again to set off a sticky charge'], ['wheel', 'Weapons', 'Hold to choose, tap for the one before'], ['prev', 'The weapon before'], ['drop', 'Drop the weapon']]],
    ['Driving', [['enter', 'Get in or out'], ['horn', 'Horn'], ['radio', 'Radio: next station', 'With Shift: the one before'], ['*', 'You drive with the keys you walk with. Jump is the handbrake, Sneak looks back while you hold it, and First person changes the view: behind the car, further back, close, from the seat.']]],
    ['Everything else', [['switch', 'Change over: Mara or Jonah'], ['phone', 'Phone'], ['map', 'Map'], ['camera', 'First person'], ['pause', 'Pause', 'Esc always works too']]]
  ], PAD = [
    ['On foot', [['=Left stick', 'Move'], ['=Right stick', 'Look'], ['sprint', 'Sprint'], ['jump', 'Jump, vault, climb', 'Dodge in a fist fight, roll while aiming'], ['stealth', 'Sneak', 'Behind a guard who hasn\'t seen you: take them down'], ['cover', 'Take cover', 'Aim to lean out, or fire without aiming'], ['interact', 'Use, pick up, get in or out']]],
    ['Fighting', [['aim', 'Aim'], ['fire', 'Fire, or strike'], ['reload', 'Reload', 'With a full magazine: hit with the gun'], ['melee', 'Hit with what you hold', 'Sneaking, with nobody in reach: whistle, and they come to look'], ['throw', 'Throw', 'Again to set off a sticky charge'], ['wheel', 'Weapons', 'Hold to choose, tap for the one before'], ['drop', 'Drop the weapon']]],
    ['In a car', [['=7', 'Go'], ['=6', 'Brake and reverse'], ['=5', 'Handbrake'], ['=4', 'Aim and fire'], ['=1', 'Weapons'], ['=10', 'Horn'], ['=13', 'Radio: next station'], ['=11', 'Look back', 'While held'], ['=15', 'Change the view']]],
    ['Everything else', [['switch', 'Change over: Mara or Jonah'], ['phone', 'Phone'], ['map', 'Map'], ['camera', 'First person'], ['=9', 'Pause']]]
  ], WORDS = {}; KEYS.concat(PAD).forEach(function (g) { g[1].forEach(function (r) { if (/^\w/.test(r[0])) WORDS[r[0]] = r[1]; }); });
  Mn.said = function () { var L = []; KEYS.concat(PAD).forEach(function (g) { L.push(g[0]); g[1].forEach(function (r) { L.push(r[1]); if (r[2]) L.push(r[2]); if (/^=[A-Z]/.test(r[0])) L.push(r[0].slice(1)); }); }); return L; };   // (tests: is all of it in Spanish)

  function name(d, c) { return d === 'pad' ? RP.In.padName(c) : t(RP.In.keyName(c)); }
  function list(d) {
    var I = RP.In, h = '';
    (d === 'pad' ? PAD : KEYS).forEach(function (g) {
      h += '<section><h3>' + esc(t(g[0])) + '</h3>';
      g[1].forEach(function (r) {
        if (r[0] === '*') { h += '<p>' + esc(t(r[1])) + '</p>'; return; }
        var fixed = r[0][0] === '=', w = fixed ? r[0].slice(1) : '', b = fixed ? [] : I.binds(d, r[0]), i, k = '';
        if (fixed) k = '<kbd>' + esc(/^\d/.test(w) ? I.padName(+w) : t(w)) + '</kbd>';
        else for (i = 0; i < (d === 'pad' ? 1 : 2); i++) k += '<button class="key' + (b[i] == null ? ' none' : '') + '" data-a="' + r[0] + '" data-n="' + i + '" aria-label="' + esc(t(r[1]) + ': ' + (b[i] == null ? t('not set') : name(d, b[i]))) + '">' + (b[i] == null ? '+' : esc(name(d, b[i]))) + '</button>';
        h += '<div class="bind"><span>' + esc(t(r[1])) + (r[2] ? '<small>' + esc(t(r[2])) + '</small>' : '') + '</span>' + k + '</div>';
      });
      h += '</section>';
    });
    return h;
  }
  function fill() {
    ['keys', 'pad'].forEach(function (d) { document.querySelector('.ctl[data-c=' + d + ']').innerHTML = list(d); }); usual();
  }
  function shown() { var p = document.querySelector('#ctlTabs [aria-pressed=true]'); return p ? p.getAttribute('data-c') : 'keys'; }
  function usual() { var d = shown(); $('ctlUsual').hidden = !RP.settings[d]; }
  function note(s) { $('ctlNote').textContent = s || ''; }

  // ------------------------------------------------------------------ waiting for a key
  var ask = null;
  function begin(d, a, n) {
    var I = RP.In; ask = { d: d, a: a, n: n, t: 0, free: false, got: null }; I.capture = true; note('');
    $('askWhat').textContent = t(WORDS[a]); $('askHow').textContent = t(d === 'pad' ? 'Press a button' : 'Press a key or a mouse button'); $('askOut').textContent = t(d === 'pad' ? 'Menu or Options: leave it as it is' : 'Esc: leave it as it is. Delete: nothing on it');
    $('controls').hidden = true; $('ask').hidden = false; if (d === 'pad') ask.id = setInterval(padTick, 30);
  }
  function finish(code, how) {
    var q = ask, I = RP.In, had = ''; if (!q) return; ask = null; clearInterval(q.id);
    if (how === 'set') had = I.bind(q.d, q.a, q.n, code); else if (how === 'clear') I.bind(q.d, q.a, q.n, null);
    setTimeout(function () {   // (the click or the letting go of the key belongs to this still)
      I.capture = false; $('ask').hidden = true; $('controls').hidden = false; fill();
      var b = document.querySelector('.ctl[data-c=' + q.d + '] [data-a=' + q.a + '][data-n="' + q.n + '"]'); if (b) b.focus();
      if (had) { var c = I.binds(q.d, had); note(c.length ? t('{a} is on {k} now', { a: t(WORDS[had]), k: name(q.d, c[0]) }) : t('{a} has nothing on it now', { a: t(WORDS[had]) })); }
      else if (how === 'bad') note(t('The browser keeps that key for itself'));
    }, 60);
  }
  function padTick() {   // the button that opened this has to come up first, and the one that is chosen as well
    var gp = RP.In.firstPad(), any = -1, i; if (!ask) return; if (!gp) { finish(null, 'no'); return; }
    for (i = 0; i < 16; i++) if (gp.buttons[i] && (gp.buttons[i].pressed || gp.buttons[i].value > 0.5)) { any = i; break; }
    if (any < 0) { if (ask.got != null) { if (ask.got === 9) finish(null, 'no'); else finish(ask.got, 'set'); } else ask.free = true; } else if (ask.free && ask.got == null) ask.got = any;
  }
  function key(e) {
    if (!ask) return; e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat || e.type !== 'keydown') return;
    if (e.code === 'Escape') finish(null, 'no'); else if (ask.d === 'pad') return; else if (e.code === 'Delete') finish(null, 'clear'); else if (!RP.In.canBind(e.code)) finish(null, 'bad'); else finish(e.code, 'set');
  }
  function mouse(e) { if (!ask) return; e.preventDefault(); e.stopImmediatePropagation(); if (e.type === 'mousedown') { if (ask.d === 'keys') ask.got = 'Mouse' + e.button; else finish(null, 'no'); } else if (e.type === 'mouseup' && ask.got) finish(ask.got, 'set'); }

  // ------------------------------------------------------------------ the tabs and bars of Settings
  function tab(k) { document.querySelectorAll('#setTabs .btn').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-s') === k); }); document.querySelectorAll('#setForm .set').forEach(function (g) { g.hidden = g.getAttribute('data-s') !== k; }); $('setForm').parentNode.scrollTop = 0; }
  function bar(el) { el.style.setProperty('--v', ((el.value - el.min) / (el.max - el.min) * 100).toFixed(1) + '%'); }
  function bars() { document.querySelectorAll('#setForm input[type=range]').forEach(bar); }
  function look() { document.body.style.setProperty('--ts', RP.settings.touchSize || 1); }

  RP.sys.add('menu', { order: 93, init: function () {
    var opened = function (id, f) { new MutationObserver(function () { if (!$(id).hidden) f(); }).observe($(id), { attributes: true, attributeFilter: ['hidden'] }); };
    fill(); opened('controls', function () { if (!RP.In.capture) { fill(); } }); opened('settings', bars);
    $('controls').addEventListener('click', function (e) {
      var b = e.target.closest('.key'); if (b) { begin(b.closest('.ctl').getAttribute('data-c'), b.getAttribute('data-a'), +b.getAttribute('data-n')); return; }
      if (e.target.closest('#ctlTabs')) { note(''); document.querySelector('#controls .body').scrollTop = 0; setTimeout(usual, 0); }
    });
    $('ctlUsual').onclick = function () { var d = shown(); RP.In.unbind(d); fill(); note(t(d === 'pad' ? 'All buttons are back where they were' : 'All keys are back where they were')); $('ctlBack').focus(); };
    ['keydown', 'keyup'].forEach(function (n) { window.addEventListener(n, key, true); }); ['mousedown', 'mouseup', 'click', 'contextmenu', 'auxclick'].forEach(function (n) { window.addEventListener(n, mouse, true); });
    document.querySelectorAll('#setTabs .btn').forEach(function (b) { b.onclick = function () { tab(b.getAttribute('data-s')); }; }); tab('game');
    ['input', 'change'].forEach(function (n) { $('setForm').addEventListener(n, function (e) { if (e.target.type === 'range') bar(e.target); }); }); look(); RP.on('setting', look);
  } });
})();
