/*
 * Keyed Up: screens and flow. The rules are in core.js, the online part in net.js, the 3D scene in scene.js (the game
 * runs without it, with plain progress bars), sound in sound.js.
 *
 * One round state (rs) drives everything. Online the host writes it and everyone shows it; in practice this page is the
 * host and there is no network at all.
 *   rs: id, ph lobby|count|race|over, t0 (GO, server clock), tx passage id, set {kind,len,bots,hc}, pl racers in this
 *   race [{id,n,c,s start letter,b usual speed}], bots [{id,n,c,wpm,seed}], dl deadline, wins {id:n}, as auto-start time,
 *   res [{id,ms,ch,ac,w}] (who has finished so far; the full order once it is over).
 * Saved in this browser: keyedup:name (plain text), color, set, recent, recentk (the kind of text each recent speed was on), best, hc, room, mute.
 */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var Net = window.KUNet, clamp = KU.clamp;

  // ---------------- small things ----------------
  var store = {
    get: function (k, d) { try { var v = localStorage.getItem('keyedup:' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem('keyedup:' + k, JSON.stringify(v)); } catch (e) {} }
  };
  function T(s, v) {
    if (window.BackRoomLang) return BackRoomLang.t(s, v);
    return v ? s.replace(/\{(\w+)\}/g, function (m, k) { return k in v ? v[k] : m; }) : s;
  }
  function sfx(name, a) { try { var S = window.KUSound; if (S && S[name]) S[name](a); } catch (e) {} }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function setText(node, t) { if (node.textContent !== String(t)) node.textContent = t; }
  function cleanName(s) {
    s = String(s == null ? '' : s).replace(/[<>\u0000-\u001f]/g, '').replace(/\s+/g, ' ').trim().slice(0, 14);
    try { if (s && window.NameFilter) s = NameFilter.clean(s); } catch (e) {}
    return s;
  }
  function inkOn(hex) { var n = parseInt(hex.slice(1), 16); return ((n >> 16) * 299 + (n >> 8 & 255) * 587 + (n & 255) * 114) / 1000 > 140 ? '#1b1a19' : '#fff8f0'; }
  var toastT = 0;
  function toast(msg, ms) { var t = $('toast'); t.textContent = msg; t.style.opacity = 1; clearTimeout(toastT); toastT = setTimeout(function () { t.style.opacity = 0; }, ms || 1800); }
  function ordinal(n) {
    if (window.BackRoomLang && BackRoomLang.get() === 'es') return n + '.º';
    var t = n % 100; return n + (t > 10 && t < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
  }
  function textOf(id) { var t = ''; try { t = window.KUText ? KUText.get(id) : ''; } catch (e) {} return t || 'The quick brown fox jumps over the lazy dog, then naps in the warm afternoon sun until supper.'; }
  function pickId(kind, len) {
    var id = '';
    try { id = KUText.pick(kind, len, G.recentTx, Math.random); } catch (e) {}
    id = id || 's:0';
    G.recentTx.push(id); if (G.recentTx.length > 12) G.recentTx.shift();
    return id;
  }

  // ---------------- saved things ----------------
  var saved = store.get('set', {}) || {};
  var SET = {
    kind: KU.KINDS.indexOf(saved.kind) >= 0 ? saved.kind : 's', len: KU.LENS.indexOf(saved.len) >= 0 ? saved.len : 'short',
    num: clamp(saved.num | 0 || 3, 1, 5), level: Object.prototype.hasOwnProperty.call(KU.LEVELS, saved.level) ? saved.level : 'match', hc: saved.hc ? 1 : 0
  };
  function saveSet() { store.set('set', SET); }
  function loadName() { try { return cleanName(localStorage.getItem('keyedup:name') || ''); } catch (e) { return ''; } }
  // This tab's place in the room and in the race, so that a reload carries on where it was.
  var tab = {
    get: function (k) { try { return JSON.parse(sessionStorage.getItem('keyedup:' + k)); } catch (e) { return null; } },
    set: function (k, v) { try { if (v == null) sessionStorage.removeItem('keyedup:' + k); else sessionStorage.setItem('keyedup:' + k, JSON.stringify(v)); } catch (e) {} }
  };
  function recent() { var a = store.get('recent', []); return Array.isArray(a) ? a : []; }
  function recentKinds() { return store.get('recentk', []); }
  function bests() { var b = store.get('best', {}); return b && typeof b === 'object' ? b : {}; }
  function myHC() { return KU.cleanHCSave(store.get('hc', null)); }
  var colorIx = clamp(store.get('color', 1) | 0, 0, 7);

  var G = {
    screen: 'menu', mode: null, // 'practice' | 'online'
    name: loadName(), rs: null, host: false, hostUid: null, he: 0, maxHe: 0, lastRS: null,
    race: null,              // this page's view of the race now being run (see newRace)
    test: null,              // the typing test (see startTest)
    pausedAt: 0, pausedMs: 0, hidden: false, endAt: 0, recentTx: [], overDone: '', lastP: '', lastPT: 0,
    topId: 0                 // the highest race number seen in this room: a new race always takes a fresh one
  };
  // one race, whoever hosts it (after a split, two hosts could have given the same number to two races)
  function keyOf(rs) { return rs.id + '.' + rs.t0; }
  function isBot(id) { return /^b\d$/.test(id); }
  function initialOf(name) { return (name.match(/[A-Za-z0-9]/) || ['?'])[0].toUpperCase(); }
  function solo() { return G.mode === 'practice'; }
  function now() { return solo() ? (G.pausedAt || Date.now()) - G.pausedMs : Net.now(); }
  function myId() { return solo() ? 'me' : Net.uid; }
  function myName() { return G.name || T('Player'); }
  function partyRoom() { return !!Net.room && /^ku-p[a-hjkmnp-z2-9]{6}$/.test(Net.room); }

  // ---------------- the 3D scene and sound ----------------
  var calm = false;
  try { calm = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  var cv = $('cv'), scene = null;
  try { scene = window.KUScene && KUScene.create(cv, { calm: calm }); } catch (e) { console.warn('Keyed Up: no 3D', e); }
  if (!scene) cv.hidden = true;
  var COLORS = (scene && scene.colors && scene.colors.length === 8 && scene.colors.every(KU.hexOk)) ? scene.colors : KU.COLORS;
  function sc(name) { if (!scene) return undefined; try { return scene[name].apply(scene, Array.prototype.slice.call(arguments, 1)); } catch (e) { console.warn('Keyed Up scene', name, e); } }
  var muted = !!store.get('mute', false);
  function setMuted(m) {
    muted = m; store.set('mute', m); sfx('mute', m);
    $('mute').textContent = m ? '♪̸' : '♪'; $('mute').style.opacity = m ? .55 : 1; $('mute').setAttribute('aria-label', T(m ? 'Sound off' : 'Sound on')); $('mute').setAttribute('aria-pressed', String(m));
  }
  function unlock() { sfx('unlock'); }

  // ---------------- the text box: every letter comes through here ----------------
  var box = $('type'), boxWas = '', composing = false, typer = null;
  function clearBox() { box.value = ''; boxWas = ''; }
  // Letters from now on. What a phone's keyboard is still composing was typed before: it stays in its box (emptying that, or
  // moving the focus, would shut the keyboard) and only what comes after it counts.
  function freshBox() { if (composing) boxWas = box.value; else clearBox(); }
  function focusBox() { if (!box.disabled) try { box.focus({ preventScroll: true }); } catch (e) { box.focus(); } }
  function caretEnd() { try { var n = box.value.length; if (box.selectionStart !== n || box.selectionEnd !== n) box.setSelectionRange(n, n); } catch (e) {} }
  // may letters typed at time t count?
  function live(t) {
    if (!typer || typer.done || G.pausedAt) return false;
    if (G.test) return G.test.phase === 'run' && t >= G.test.t0 && t <= G.test.t0 + G.test.dur;
    var R = G.race, rs = G.rs;
    return !!(R && R.racing && rs && (rs.ph === 'count' || rs.ph === 'race') && t >= rs.t0 && t <= rs.dl + 200);
  }
  // the clock at the moment the key was pressed, even if a slow frame held the event back
  function stampOf(e) { var late = e && e.timeStamp ? performance.now() - e.timeStamp : 0; return (G.test ? Date.now() : now()) - (late > 0 && late < 2000 ? late : 0); }
  function press(ch, t) {
    var r = typer.type(ch);
    if (!r) return;
    if (r === 'err') { sfx('err'); if (!G.test) sc('event', myId(), 'err'); }
    else {
      sfx('key', ch);
      if (r === 'word') { sfx('word'); if (!G.test) sc('event', myId(), 'word'); }
    }
    if (G.test) testKey(r, ch, t);
  }
  function onInput(e) {
    var v = box.value, d = KU.inputDiff(boxWas, v), t = stampOf(e);
    boxWas = v;
    if (!live(t)) { if (!composing) clearBox(); return; }
    var ins = d.ins;
    if (ins.length > 30 && !composing) { clearBox(); toast(T('Pasting is switched off')); return; }
    for (var i = 0; i < d.back && !typer.done; i++) typer.back();
    for (var k = 0; k < ins.length && !typer.done; k++) press(ins.charAt(k), t);
    // empty the box after a finished word, so phone keyboards never rewrite what is behind it
    if (!composing && !typer.wrong && (typer.pos === typer.floor() || box.value.length > 60)) clearBox();
    afterType(t);
  }
  function backOnEmpty() { var t = stampOf(); if (typer && live(t) && typer.back()) afterType(t); }
  box.addEventListener('input', onInput);
  box.addEventListener('beforeinput', function (e) {
    var t = e.inputType || '';
    if (/insertFromPaste|insertFromDrop|insertFromYank|history/.test(t)) { e.preventDefault(); return; }
    if (composing) return;
    if (!live(stampOf(e))) { if (e.cancelable) e.preventDefault(); return; }
    if (t === 'deleteContentBackward' && box.value === '' && e.cancelable) { e.preventDefault(); backOnEmpty(); }
  });
  box.addEventListener('compositionstart', function () { composing = true; });
  box.addEventListener('compositionend', function () { composing = false; if (!typer || !live(stampOf()) || (!typer.wrong && typer.pos === typer.floor())) clearBox(); });
  ['paste', 'drop', 'cut', 'copy', 'contextmenu'].forEach(function (n) { box.addEventListener(n, function (e) { e.preventDefault(); if (n === 'paste' || n === 'drop') toast(T('Pasting is switched off')); }); });
  box.addEventListener('keydown', function (e) {
    if (e.repeat && e.key.length === 1) e.preventDefault(); // a key held down types one letter
    if (/^(Arrow|Home|End|PageUp|PageDown|Delete)/.test(e.key)) e.preventDefault();
    if (e.key === 'Enter') e.preventDefault();
    if (e.key === 'Backspace' && box.value === '' && !e.isComposing) { e.preventDefault(); backOnEmpty(); }
  });
  ['select', 'pointerup', 'focus'].forEach(function (n) { box.addEventListener(n, function () { setTimeout(caretEnd, 0); hintSig = null; }); });
  box.addEventListener('blur', function () { hintSig = null; });
  var caps = false;
  ['keydown', 'keyup'].forEach(function (n) { addEventListener(n, function (e) { if (e.getModifierState && e.key !== 'Unidentified') caps = e.getModifierState('CapsLock'); }, true); });

  // ---------------- the passage card ----------------
  var caretLine = 0, caretX = 0, caretY = 0, letters = [], wordOf = [], words = [], curWord = null, painted = 0, lines = 3, scrollY = 0, hintSig = null;
  function renderPassage(text, start) {
    caretLine = 0; letters = []; wordOf = []; words = []; curWord = null; scrollY = 0;
    var frag = document.createDocumentFragment(), parts = text.split(/( )/);
    parts.forEach(function (w) {
      if (!w) return;
      var holder = frag, wd = null;
      if (w !== ' ') { wd = el('span', 'wd'); frag.appendChild(wd); holder = wd; words.push(wd); }
      for (var i = 0; i < w.length; i++) {
        var c = el('i', letters.length < start ? 'skip' : '', w.charAt(i));
        holder.appendChild(c); letters.push(c); wordOf.push(wd);
      }
    });
    var caret = el('span'); caret.id = 'caret'; frag.appendChild(caret);
    $('text').replaceChildren(frag); $('text').style.transform = '';
    painted = start;
  }
  function paintPassage() {
    if (!typer || !letters.length) return;
    var pos = typer.pos, bad = typer.wrong.length, lo = Math.max(typer.start, Math.min(painted, pos) - 8), hi = Math.min(letters.length, Math.max(painted, pos) + 8);
    for (var i = lo; i < hi; i++) {
      var cls = i < pos ? 'ok' : i < pos + bad ? 'bad' : '';
      if (letters[i].className !== cls) letters[i].className = cls;
    }
    painted = pos; paintEcho();
    var at = Math.min(letters.length - 1, pos + bad), wd = wordOf[at] || wordOf[at + 1] || null;
    if (wd !== curWord) { if (curWord) curWord.classList.remove('cur'); if (wd) wd.classList.add('cur'); curWord = wd; }
    placeCaret();
  }
  // the bar under the passage: this word as it was really typed, the wrong letters in red
  function paintEcho() {
    var e = $('echo'), bad = typer.wrong, c = e.children;
    setText(c[0], typer.done ? '' : letters.slice(typer.floor(), typer.pos).map(function (l) { return l.textContent; }).join(''));
    setText(c[1], bad); setText(c[3], typer.all ? '' : T('What you type shows here'));
    e.classList.toggle('bad', !!bad); e.scrollLeft = 9999;
  }
  function placeCaret() {
    var caret = $('caret'); if (!caret || !letters.length) return;
    var pos = typer ? typer.pos + typer.wrong.length : 0, end = pos >= letters.length, c = letters[Math.min(pos, letters.length - 1)];
    var lh = parseFloat(getComputedStyle($('text')).lineHeight) || 40;
    var x = c.offsetLeft + (end ? c.offsetWidth : 0), line = Math.max(0, Math.round((c.offsetTop - (lh - c.offsetHeight) / 2) / lh));
    // it slides along a line, and jumps to the next one rather than crossing the text
    caret.style.transition = line === caretLine ? '' : 'none'; caretLine = line;
    caret.style.transform = 'translate(' + (x - 1) + 'px,' + (line * lh) + 'px)';
    var total = Math.max(1, Math.round($('text').scrollHeight / lh));
    var top = clamp(lines > 2 ? line - 1 : line, 0, Math.max(0, total - lines)) * lh;
    if (top !== scrollY) { scrollY = top; $('text').style.transform = 'translateY(' + -top + 'px)'; }
    caretX = x; caretY = line * lh - top;
  }
  var busyT = 0;
  function afterType(t) {
    paintPassage(); hintSig = null;
    var c = $('caret'); if (c) { c.classList.add('busy'); clearTimeout(busyT); busyT = setTimeout(function () { c.classList.remove('busy'); }, 600); }
    if (G.test) { if (typer.done) testMore(); return; }
    var R = G.race; if (!R || !R.racing) return;
    if (typer.done && !R.finMs) {
      R.finMs = Math.max(1, Math.round(t - G.rs.t0)); R.local = true; R.wpmAt = 0;
      sfx('finish', liveStanding().place); sc('event', myId(), 'finish', liveStanding().place);
      clearBox(); sendP(true);
      if (solo() || G.host) hostTick();
    } else sendP(false);
  }

  function sendP(force) {
    var R = G.race;
    if (solo() || !R || !R.racing || !typer || G.test || !Net.refs) return;
    var s = KU.makeP(R.id, typer, R.finMs);
    if (s === G.lastP) return;
    if (!force && performance.now() - G.lastPT < 200) return;
    G.lastP = s; G.lastPT = performance.now(); Net.upd({ p: s });
    tab.set('run', { room: Net.room, key: R.key, pos: typer.pos, right: typer.right, all: typer.all, missed: typer.missed, fin: R.finMs });
  }
  // After a reload in mid-race: the letters already typed, or the finish the host has written down.
  function restoreRun(R, rs) {
    var o = tab.get('run'), len = R.text.length, was = rs.res.filter(function (x) { return x.id === myId(); })[0];
    if (o && o.room === Net.room && o.key === R.key) {
      typer.pos = KU.num(o.pos, typer.start, len, typer.start) | 0; typer.right = KU.num(o.right, 0, 1e5, 0) | 0; typer.all = Math.max(typer.right, KU.num(o.all, 0, 1e5, 0) | 0);
      if (o.missed && typeof o.missed === 'object') Object.keys(o.missed).slice(0, 99).forEach(function (k) { if (k.length === 1 && o.missed[k] > 0) typer.missed[k] = o.missed[k] | 0; });
      if (typer.done) R.finMs = KU.num(o.fin, 0, KU.MAX_RACE_MS, 0) | 0;
      R.local = R.finMs > 0;
    }
    if (was && was.ms && !R.local) { // the host's word for it: shown, never saved
      typer.pos = len; R.finMs = was.ms;
    }
    if (typer.pos > typer.start) sendP(true);
  }

  // ---------------- screens ----------------
  var SCREENS = ['menu', 'lobby', 'race'];
  function show(name) {
    G.screen = name;
    SCREENS.forEach(function (s) { $(s).hidden = s !== name; });
    $('back').hidden = name !== 'menu'; $('leave').hidden = name === 'menu';
    $('pauseBtn').hidden = !(name === 'race' && solo() && !G.test);
    if (name !== 'race') { $('results').hidden = true; $('pause').hidden = true; clearTags(); box.blur(); }
    sc('phase', name === 'menu' ? 'menu' : name === 'lobby' ? 'lobby' : G.rs && G.rs.ph !== 'lobby' ? G.rs.ph : 'menu');
    layout();
  }

  // ---------------- fitting the screen (phones: only the part the keyboard leaves) ----------------
  var sizeSig = '', barsOn = false;
  function fit() {
    var vv = window.visualViewport, app = $('app'), h = innerHeight;
    if (vv && Math.abs(vv.scale - 1) < .01) {
      h = Math.round(vv.height);
      if (Math.abs(h - innerHeight) > 2) { app.style.bottom = 'auto'; app.style.height = h + 'px'; app.style.top = Math.round(vv.offsetTop) + 'px'; }
      else app.style.bottom = app.style.height = app.style.top = '';
    }
    app.classList.toggle('compact', h <= 560);
    app.classList.toggle('tiny', h <= 300);
    layout();
  }
  function layout() {
    var app = $('app'), H = app.clientHeight, W = app.clientWidth;
    if (G.screen === 'race') {
      var tiny = app.classList.contains('tiny');
      $('text').style.width = '';
      var lh = parseFloat(getComputedStyle($('text')).lineHeight) || 40, total = Math.max(1, Math.round($('text').scrollHeight / lh));
      var low = tiny || (H <= 420 && W > H), echo = tiny ? 0 : $('echo').offsetHeight + 8;
      lines = low ? 2 : Math.max(3, H <= 560 ? 3 : Math.min(total, Math.floor((H * (W <= 640 ? .35 : .42) - echo) / lh)));
      $('view').style.height = lines * lh + 'px';
      // a tall phone screen: a track taller than it is wide only shows more desk
      $('track').style.maxHeight = W < H && !G.test ? Math.round(W * 1.05) + 'px' : '';
      var th = $('track').clientHeight;
      // too low for cars, or too crowded for them to be told apart behind their name tags
      var bars = !scene || tiny || th < 120 || (racers.length > 5 && th < 260 && W <= 640);
      if (bars !== barsOn) { barsOn = bars; $('bars').hidden = !bars; if (bars) buildBars(); }
      if (G.test) $('bars').hidden = true;
      $('tags').hidden = barsOn || !!G.test;
      placeCaret(); hintSig = null;
    }
    placeCanvas();
  }
  function placeCanvas() {
    if (!scene) return;
    var app = $('app').getBoundingClientRect(), x = 0, y = 0, w = app.width, h = app.height, off = false;
    if (G.screen === 'race') {
      var r = $('track').getBoundingClientRect();
      x = 0; y = r.top - app.top; h = r.height; off = barsOn || !!G.test || h < 40;
    } else if (G.screen === 'lobby') {
      var l = $('lbTrack').getBoundingClientRect();
      y = l.top - app.top; h = l.height; off = h < 40;
    }
    cv.hidden = off;
    var sig = [off, x, y, w, h].map(Math.round).join();
    if (sig === sizeSig || off) { sizeSig = sig; return; }
    sizeSig = sig;
    cv.style.left = x + 'px'; cv.style.top = y + 'px'; cv.style.width = w + 'px'; cv.style.height = h + 'px';
    sc('size');
  }

  // ---------------- racers on the track: 3D cars with name tags, or the plain bars ----------------
  var racers = [], tagEls = {}, barEls = {};
  function clearTags() { $('tags').replaceChildren(); tagEls = {}; }
  function setRacers(list) {
    racers = list;
    sc('setRacers', list.map(function (r) { return { id: r.id, name: r.name, color: r.color, initial: initialOf(r.name), me: !!r.me, ghost: !!r.ghost, bot: !!r.bot }; }));
    clearTags();
    list.forEach(function (r) {
      var t = el('div', 'tag' + (r.me ? ' me' : '')); t.append(el('span', '', r.ghost ? T('Your best') : r.name), el('b'));
      t.style.setProperty('--c', r.color); t.hidden = true; $('tags').appendChild(t); tagEls[r.id] = t;
    });
    buildBars();
  }
  function buildBars() {
    barEls = {};
    $('bars').style.setProperty('--n', racers.length);
    $('bars').replaceChildren.apply($('bars'), racers.map(function (r) {
      var row = el('div', 'bar' + (r.me ? ' me' : '')), nm = el('span', 'nm', r.ghost ? T('Your best') : r.name), lane = el('span', 'lane'), fill = el('span', 'fill'), dot = el('span', 'dot'), wpm = el('b', 'wpm', G.race && G.race.wpm[r.id] >= 0 ? G.race.wpm[r.id] : '');
      row.style.setProperty('--c', r.color); lane.append(fill, dot); row.append(nm, wpm, lane);
      if (r.ghost) row.style.opacity = .5;
      barEls[r.id] = { row: row, fill: fill, dot: dot, wpm: wpm };
      return row;
    }));
  }
  function carAt(id, p, speed, gone) {
    sc('progress', id, p, speed);
    var b = barEls[id];
    if (b && barsOn) { var pc = (p * 100).toFixed(1) + '%'; b.dot.style.left = pc; b.fill.style.width = pc; b.row.classList.toggle('gone', !!gone); }
    if (tagEls[id]) tagEls[id].classList.toggle('gone', !!gone);
  }
  function placeTags() {
    if (!scene || barsOn || G.screen !== 'race') return;
    var h = $('track').clientHeight, w = $('track').clientWidth;
    for (var i = 0; i < racers.length; i++) {
      var r = racers[i], t = tagEls[r.id], p = t && sc('label', r.id);
      if (!t) continue;
      if (!p || !p.vis) { t.hidden = true; continue; }
      t.hidden = false;
      var half = (t._w || (t._w = t.offsetWidth)) / 2, th = t._h || (t._h = t.offsetHeight);
      t.style.transform = 'translate(' + Math.round(clamp(p.x, half + 2, w - half - 2)) + 'px,' + Math.round(clamp(p.y - 3, th, h)) + 'px) translate(-50%,-100%)';
    }
  }

  // ---------------- the race on this page ----------------
  // R: id, racing (I am in it), finMs, seen {id: progress last heard}, gone {id}, done {id: place} (finish shown),
  //    local (the last letter was typed on this page: only that is ever saved), count (last number shown), text
  function newRace(rs) {
    var me = null; for (var i = 0; i < rs.pl.length; i++) if (rs.pl[i].id === myId()) me = rs.pl[i];
    var text = textOf(rs.tx), R = G.race = { id: rs.id, racing: !!me, finMs: 0, local: false, seen: Object.create(null), gone: {}, done: {}, count: -1, text: text, key: keyOf(rs), wpm: {}, wpmAt: 0 };
    stopTest(true);
    G.lastP = ''; G.endAt = 0;
    typer = new KU.Typer(text, me ? me.s : 0);
    clearBox();
    if (me && !solo()) restoreRun(R, rs);
    show('race');
    $('results').hidden = true; $('pause').hidden = true; $('testHead').hidden = true; $('stats').hidden = false;
    $('pauseBtn').hidden = !solo();
    renderPassage(text, me ? me.s : 0);
    var list = rs.pl.map(function (r) { return { id: r.id, name: r.id === myId() ? myName() : r.n, color: r.c, me: r.id === myId(), bot: isBot(r.id), start: r.s }; });
    var best = solo() && bests()[rs.set.kind + ':' + rs.set.len];
    if (best > 0 && me && !me.s) { R.best = best; list.push({ id: 'ghost', name: T('Your best'), color: list.filter(function (r) { return r.me; })[0].color, ghost: true, start: 0 }); }
    setRacers(list);
    sc('phase', 'count');
    barsOn = false; $('bars').hidden = true; sizeSig = '';
    layout();
    $('pass').classList.toggle('wait', !me);
    box.disabled = !me;
    list.forEach(function (r) { carAt(r.id, r.start / text.length, 0); });
    paintPassage(); hintSig = null;
    $('enTag').textContent = window.BackRoomLang && BackRoomLang.get() === 'es' ? 'En inglés' : '';
    if (me) focusBox();
  }

  // everyone's progress right now: {ch letters along the passage, ms finish time or 0}
  function progressOf(r, t) {
    var R = G.race, rs = G.rs, len = R.text.length, since = t - rs.t0;
    if (r.ghost) return { ch: KU.ghostChars(R.best, since, len), ms: 0 };
    var done = rs.res.filter(function (x) { return x.id === r.id; })[0];
    if (rs.ph === 'over' && done) return { ch: done.ch, ms: done.ms };
    if (r.me && typer) return { ch: typer.pos, ms: R.finMs };
    if (r.bot) {
      var bot = rs.bots.filter(function (b) { return b.id === r.id; })[0];
      if (!bot) return { ch: r.start, ms: 0 };
      var ch = KU.botChars(bot, since, len, r.start);
      return { ch: ch, ms: ch >= len ? KU.botFinish(bot, len, r.start) : 0 };
    }
    var o = Net.others.get(r.id), p = o && KU.parseP(o.p, rs.id, len);
    if (p) { p.ch = Math.max(p.ch, r.start); R.seen[r.id] = p; }
    if (done) return { ch: done.ch, ms: done.ms };
    return R.seen[r.id] || { ch: r.start, ms: 0 };
  }
  function liveStanding() {
    var t = now(), rows = racers.filter(function (r) { return !r.ghost; }).map(function (r) { var p = progressOf(r, t); return { id: r.id, ms: p.ms, ch: p.ch }; });
    var order = KU.rank(rows), ix = order.map(function (x) { return x.id; }).indexOf(myId());
    return { place: ix + 1, of: order.length, order: order };
  }
  function present(id) { return solo() || id === myId() || isBot(id) || Net.live(id); }

  function drawRace() {
    var R = G.race, rs = G.rs; if (!R || !rs || rs.ph === 'lobby') return;
    var t = now(), len = R.text.length, go = t >= rs.t0, stand = go ? liveStanding() : null;
    // countdown
    var n = rs.ph === 'over' ? -1 : !go ? Math.min(3, Math.ceil((rs.t0 - t) / 1000)) : t - rs.t0 < 700 ? 0 : -1;
    if (n !== R.count) {
      R.count = n;
      var c = $('count');
      if (n < 0) c.hidden = true;
      else { c.hidden = false; c.replaceChildren(el('b', n ? '' : 'go', n || T('GO'))); sc('count', n); if (n) sfx('count', n); else { sfx('go'); sc('phase', 'race'); freshBox(); } }
    }
    // everyone's speed, once a second so the numbers can be read
    var tNow = performance.now(), fresh = rs.ph !== 'over' && tNow - R.wpmAt >= 1000 || !R.wpmAt;
    if (fresh) R.wpmAt = tNow;
    for (var i = 0; i < racers.length; i++) {
      var r = racers[i], p = progressOf(r, t), here = r.ghost || present(r.id);
      var typed = p.ch - r.start, ms = p.ms || Math.max(1, t - rs.t0);
      var spd = !go || p.ms || !here ? 0 : clamp((r.ghost ? R.best : KU.wpm(typed, ms)) / 120, 0, 1);
      var away = !here && !p.ms;
      if (away !== !!R.gone[r.id]) { R.gone[r.id] = away; sc('event', r.id, away ? 'gone' : 'back'); } // a dropped line or a reload can come back
      carAt(r.id, p.ch / len, spd, away);
      if (fresh || (p.ms && !R.done[r.id])) showWpm(R, r, !go ? -1 : r.ghost ? R.best : p.ms || t - rs.t0 > 1500 ? KU.wpm(typed, ms) : 0);
      if (p.ms && !r.ghost && !R.done[r.id] && p.ms <= t - rs.t0 + 50) {
        R.done[r.id] = 1;
        if (!r.me && stand) sc('event', r.id, 'finish', stand.order.map(function (x) { return x.id; }).indexOf(r.id) + 1);
      }
    }
    // the numbers
    var stats;
    if (!R.racing) stats = [['Watching', '·'], ['Racers', rs.pl.length], ['Time', clock(go ? t - rs.t0 : 0)], ['Next', T('Soon')]];
    else {
      var spent = R.finMs || (go ? t - rs.t0 : 0);
      stats = [['Place', stand ? ordinal(stand.place) + '/' + stand.of : '–'], ['WPM', Math.max(0, R.wpm[myId()] | 0)],
        ['Accuracy', Math.floor(KU.accuracy(typer.right, typer.all)) + '%'], ['Time', clock(spent)]];
    }
    stats.forEach(function (s, i) { setText($('k' + (i + 1)), T(s[0])); setText($('v' + (i + 1)), s[1]); });
    // the line above the track
    var ban = '';
    if (rs.ph !== 'over') {
      if (!R.racing) ban = T('Race in progress. You are in the next one.');
      else if (R.finMs) ban = T('Finished! Waiting for the others…');
      else if (rs.dl - t < 30000 && rs.res.length && go) ban = T('{n} s left', { n: Math.max(0, Math.ceil((rs.dl - t) / 1000)) });
      else if (!go && me(rs) && me(rs).s) ban = T('Head start: {n} %', { n: Math.round(me(rs).s / len * 100) });
    }
    $('banner').hidden = !ban; setText($('banner'), ban);
    drawHint(rs, go);
  }
  // the speed on a racer's name tag and bar (-1: not started)
  function showWpm(R, r, v) {
    v = v < 0 ? -1 : Math.round(v); R.wpm[r.id] = v;
    var s = v < 0 ? '' : String(v), t = tagEls[r.id], b = barEls[r.id];
    if (t && t.lastChild.textContent !== s) { t.lastChild.textContent = s; t._w = 0; }
    if (b) setText(b.wpm, s);
  }
  function me(rs) { for (var i = 0; i < rs.pl.length; i++) if (rs.pl[i].id === myId()) return rs.pl[i]; return null; }
  function clock(ms) { var s = Math.max(0, ms) / 1000; return s < 60 ? s.toFixed(1) : Math.floor(s / 60) + ':' + ('0' + Math.floor(s % 60)).slice(-2); }
  function drawHint(rs, go) {
    var R = G.race, on = R && R.racing && !R.finMs && rs.ph !== 'over';
    setHint(on ? hintFor(go ? 'Type this text now!' : 'Get ready to type this text') : ['']);
  }
  // [the words, red, points at the first word]
  function hintFor(start) {
    if (document.activeElement !== box) return [matchMedia('(pointer: coarse)').matches ? 'Tap here to bring up the keyboard' : 'Click here to type', false, !typer.all];
    if (caps) return ['Caps Lock is on', true];
    if (typer.wrong) return ['Backspace to fix', true];
    return typer.all ? [''] : [start, false, true];
  }
  // Until the first letter is typed the first word beats like a drum and the hint sits right above it.
  function setHint(h) {
    var sig = h.join('|'), n = $('hint');
    if (sig === hintSig) return;
    hintSig = sig;
    n.hidden = !h[0]; n.textContent = h[0] ? T(h[0]) : ''; n.classList.toggle('red', !!h[1]);
    $('pass').classList.toggle('start', !!h[2]); n.classList.toggle('point', !!h[2]);
    // over the word it is about, inside the card
    var v = $('view'), half = n.offsetWidth / 2;
    n.style.left = h[2] ? clamp(v.offsetLeft + caretX + 14, half + 6, $('pass').clientWidth - half - 6) + 'px' : '';
    n.style.top = h[2] ? Math.max(-16, v.offsetTop + caretY - n.offsetHeight + 2) + 'px' : '';
    n.style.setProperty('--tip', h[2] ? clamp(v.offsetLeft + caretX + 14 - (parseFloat(n.style.left) - half), 14, 2 * half - 14) + 'px' : '');
  }

  // ---------------- the host: starting, running and ending a race ----------------
  function lobbyRS(prev) {
    return { id: prev ? prev.id : 0, ph: 'lobby', t0: 0, dl: 0, as: 0, tx: '', set: prev ? Object.assign({}, prev.set) : { kind: SET.kind, len: SET.len, bots: 0, hc: 0 }, pl: [], bots: [], wins: prev ? Object.assign({}, prev.wins) : {}, res: [] };
  }
  function setRS(rs) {
    G.rs = rs;
    if (!solo() && G.host) Net.pubRS(rs, G.he);
    applyRS();
  }
  // the live people, longest here first: a ninth who slips in waits, never somebody who was here before
  function humansHere() { return solo() ? ['me'] : Net.liveIds().sort(function (a, b) { return joinedAt(a) - joinedAt(b) || (a < b ? -1 : 1); }); }
  function nodeOf(id) { return Net.others.get(id); }
  // Everyone's colour: their own pick unless somebody who came before has it.
  function colorsFor(ids) {
    var out = {}, taken = [];
    ids.slice().sort(function (a, b) { return joinedAt(a) - joinedAt(b) || (a < b ? -1 : 1); }).forEach(function (id) {
      var want = id === myId() ? COLORS[colorIx] : (nodeOf(id) || {}).c;
      if (!want || COLORS.indexOf(want) < 0 || taken.indexOf(want) >= 0) want = COLORS.filter(function (c) { return taken.indexOf(c) < 0; })[0] || COLORS[0];
      out[id] = want; taken.push(want);
    });
    return out;
  }
  function joinedAt(id) { return id === myId() ? Net.j : (nodeOf(id) || {}).j || 0; }
  function hcOf(id) { if (id === myId()) { var h = myHC(); return h ? KU.parseHC(KU.hcString(h)) : null; } return KU.parseHC((nodeOf(id) || {}).hc); }

  // What "Match me" goes by: the handicap for this kind of text, else recent races (none: 35).
  function usual(kind) { var h = myHC(); return h ? [h[kind]] : KU.recentAs(recent(), recentKinds(), kind); }

  function startRace() {
    var prev = G.rs; if (!G.host || !prev || (prev.ph !== 'lobby' && prev.ph !== 'over')) return false;
    var humans = humansHere().slice(0, KU.MAX_RACERS), pub = !solo() && Net.isPublic, set = Object.assign({}, prev.set);
    var nBots = solo() ? SET.num : partyRoom() ? 0 : pub ? (humans.length < 2 ? 4 - humans.length : 0) : set.bots ? Math.max(0, 4 - humans.length) : 0;
    if (humans.length + nBots < 2) return false;
    var colors = solo() ? { me: COLORS[colorIx] } : colorsFor(humans);
    var tx = pickId(set.kind, set.len), text = textOf(tx);
    var bots = KU.makeBots(nBots, solo() ? SET.level : 'match', usual(set.kind), Math.random, humans.map(function (id) { return colors[id]; }));
    bots.forEach(function (b, i) { var free = COLORS.filter(function (c) { return humans.every(function (h) { return colors[h] !== c; }); }); b.c = free[i % free.length] || b.c; });
    var pl = humans.map(function (id) {
      var h = hcOf(id);
      return { id: id, n: id === myId() ? myName() : (nodeOf(id) || {}).n || 'Player', c: colors[id], s: 0, b: h ? h[set.kind] : 0 };
    }).concat(bots.map(function (b) { return { id: b.id, n: b.n, c: b.c, s: 0, b: b.wpm }; }));
    if (set.hc) {
      var max = Math.max.apply(null, pl.map(function (r) { return r.b; }));
      pl.forEach(function (r) { r.s = KU.handicapStart(text, r.b, max); });
    }
    var t0 = Math.round(now() + KU.COUNT_MS);
    G.endAt = 0;
    G.topId = Math.max(G.topId, prev.id) + 1;
    setRS({ id: G.topId, ph: 'count', t0: t0, dl: KU.deadline(t0, 0), as: 0, tx: tx, set: set, pl: pl, bots: bots, wins: keepWins(prev.wins, humans), res: [] });
    return true;
  }

  // A public room can see dozens of people come and go: when the list gets long, only those still here keep their count.
  function keepWins(wins, here) {
    var out = {}, all = Object.keys(wins).length > 20;
    Object.keys(wins).forEach(function (k) { if (!all || here.indexOf(k) >= 0) out[k] = wins[k]; });
    return out;
  }

  function hostTick() {
    var rs = G.rs; if (!G.host || !rs || (!solo() && !Net.linked)) return; // cut off: nobody else hears it, so nothing is decided
    var t = now();
    if (rs.ph === 'lobby') {
      if (solo() || !Net.isPublic) return;
      var alone = humansHere().length < 2, want = alone ? 1 : 0, wait = alone ? 15000 : 12000;
      if (!rs.as || rs.set.bots !== want) setRS(Object.assign({}, rs, { as: Math.round(t + wait), set: Object.assign({}, rs.set, { bots: want }) }));
      else if (t >= rs.as) startRace();
      return;
    }
    if (rs.ph === 'count') { if (t >= rs.t0) setRS(Object.assign({}, rs, { ph: 'race' })); return; }
    if (rs.ph === 'race') { runRace(rs, t); return; }
    if (rs.ph === 'over' && !solo() && Net.isPublic && t >= rs.as && rs.as) {
      var o = lobbyRS(rs); o.set = { kind: KU.KINDS[Math.floor(Math.random() * 2)], len: ['short', 'medium'][Math.floor(Math.random() * 2)], bots: 0, hc: 0 }; setRS(o);
    }
  }
  function resultRow(r, p, ms, elapsed) {
    var len = G.race.text.length, ch = ms ? len : p.ch;
    return { id: r.id, ms: ms, ch: ch, ac: isBot(r.id) || !p.all ? 100 : Math.round(KU.accuracy(p.right, p.all) * 10) / 10, w: Math.round(KU.wpm(ch - r.s, ms || elapsed) * 10) / 10 };
  }
  function runRace(rs, t) {
    var R = G.race; if (!R || R.key !== keyOf(rs)) return;
    var len = R.text.length, since = t - rs.t0, res = rs.res.slice(), have = {}, changed = false, waiting = false;
    res.forEach(function (x) { have[x.id] = 1; });
    var limit = rs.dl - rs.t0 + (solo() ? 0 : KU.END_GRACE_MS);
    rs.pl.forEach(function (r) {
      if (have[r.id]) return;
      var bot = rs.bots.filter(function (b) { return b.id === r.id; })[0], p, ms = 0;
      if (bot) { ms = KU.botFinish(bot, len, r.s); if (ms > since) return; p = { ch: len }; }
      else {
        p = r.id === myId() ? (typer && R.finMs ? { ch: len, ms: R.finMs, right: typer.right, all: typer.all } : null) : (function () { var o = nodeOf(r.id); return (o && KU.parseP(o.p, rs.id, len)) || R.seen[r.id]; })(); // (seen: finished, then left)
        if (p && p.ms) ms = p.ms;
        else { if (present(r.id)) waiting = true; return; }
      }
      if (ms <= limit) { res.push(resultRow(r, p, ms, since)); changed = true; }
    });
    // the last minute starts with the first person home: a fast computer racer never cuts a slow typist short
    var first = res.reduce(function (m, x) { return x.ms && !isBot(x.id) && (!m || x.ms < m) ? x.ms : m; }, 0);
    var dl = Math.round(KU.deadline(rs.t0, first));
    if (!waiting) { if (!G.endAt) G.endAt = t + 1200; } else G.endAt = 0;
    if ((G.endAt && t >= G.endAt) || t > rs.t0 + limit) { endRace(Object.assign({}, rs, { dl: dl, res: res }), t); return; }
    if (changed || dl !== rs.dl) setRS(Object.assign({}, rs, { dl: dl, res: res }));
  }
  function endRace(rs, t) {
    var R = G.race, len = R.text.length, have = {}, res = rs.res.slice(), span = rs.dl - rs.t0, elapsed = Math.max(1, Math.min(t - rs.t0, span));
    res.forEach(function (x) { have[x.id] = 1; });
    rs.pl.forEach(function (r) {
      if (have[r.id]) return;
      var bot = rs.bots.filter(function (b) { return b.id === r.id; })[0], p, ms = 0;
      if (bot) { ms = KU.botFinish(bot, len, r.s); if (ms > span) { ms = 0; p = { ch: KU.botChars(bot, span, len, r.s) }; } else p = { ch: len }; }
      else if (r.id === myId() && typer && R.racing) p = { ch: typer.pos, right: typer.right, all: typer.all };
      else { var o = nodeOf(r.id); p = (o && KU.parseP(o.p, rs.id, len)) || R.seen[r.id] || { ch: r.s }; p.ch = Math.max(p.ch, r.s); }
      res.push(resultRow(r, p, ms, elapsed));
    });
    res = KU.rank(res);
    var wins = Object.assign({}, rs.wins);
    if (!solo() && res[0] && res[0].ms && !isBot(res[0].id)) wins[res[0].id] = (wins[res[0].id] || 0) + 1;
    G.endAt = 0;
    setRS(Object.assign({}, rs, { ph: 'over', res: res, wins: wins, as: !solo() && Net.isPublic ? Math.round(now() + 14000) : 0 }));
  }

  // ---------------- everyone: follow the round state ----------------
  function applyRS() {
    var rs = G.rs; if (!rs || !G.mode) return;
    if (rs.ph === 'lobby') {
      G.race = null;
      if (G.screen !== 'lobby' && !G.test) show('lobby');
      if (!G.test) $('results').hidden = true; // (the typing test's own result is up there too)
      renderLobby();
      return;
    }
    var key = keyOf(rs);
    if (!G.race || G.race.key !== key) {
      // someone who comes in after it is over waits in the lobby
      if (rs.ph === 'over') { if (G.screen !== 'lobby' && !G.test) show('lobby'); renderLobby(); return; }
      newRace(rs);
    }
    if (rs.ph === 'over' && G.overDone !== key) { G.overDone = key; finishRace(rs); }
    else if (rs.ph === 'over') renderRematch();
  }

  // ---------------- the results ----------------
  function finishRace(rs) {
    var R = G.race, id = myId(), mine = rs.res.filter(function (x) { return x.id === id; })[0], note = {};
    drawRace();
    $('count').hidden = true; $('banner').hidden = true; $('hint').hidden = true; hintSig = null;
    sc('phase', 'over');
    box.blur();
    var kind = rs.set.kind, key = kind + ':' + rs.set.len;
    var humans = rs.pl.filter(function (r) { return !isBot(r.id); });
    // What is saved comes from this page's own typing and clock (keep), never from what the host says about it.
    var typed = R.racing ? typer.typed : 0, S = window.BackRoomStats;
    var kept = KU.keep({ local: R.racing && R.local, typed: typed, ms: R.finMs, late: R.racing && !R.finMs && now() >= rs.dl ? now() - rs.t0 : 0 }), w = kept.w;
    note.w = R.local ? w : R.finMs && mine ? mine.w : KU.wpm(typed, Math.max(1, Math.min(now(), rs.dl) - rs.t0));
    var had = myHC();
    if (had && R.local) note.usual = Math.round(w - had[kind]);
    if (kept.board) {
      var was = recent(), kinds = recentKinds();
      if (!Array.isArray(kinds) || kinds.length !== was.length) kinds = was.map(function () { return 's'; });
      store.set('recent', was.concat([w]).slice(-5)); store.set('recentk', kinds.concat([kind]).slice(-5));
      if (S) { S.max('wpm', Math.round(w)); S.add('races', 1); }
      var b = bests();
      if (!typer.start && !(b[key] >= w)) { note.best = !!b[key]; b[key] = w; store.set('best', b); }
    }
    // the handicap also learns from a short run after a head start, and from a slow typist's race that ran out of time
    if (kept.learn) moveHC(kind, kept.learn, R.local ? KU.hcFromRecent(recent(), recentKinds()) : KU.hcFrom(kept.learn, kind));
    // a win counts however few letters a head start left to type
    if (!solo() && R.racing && R.local && w <= KU.TOP_WPM && mine && mine.ms && rs.res[0] === mine && humans.length >= 2 && S) S.add('wins', 1);
    // a head start isn't a fair rating, so handicap races never count for Elo
    if (!solo() && R.racing && mine && !rs.set.hc && humans.length >= 2 && window.BackRoomElo) {
      try {
        var order = rs.res.map(function (x) { return x.id; }), mi = order.indexOf(id);
        BackRoomElo.report({ id: Net.room + ':' + rs.id + ':' + rs.t0, won: mi === 0 && R.local, opp: order.filter(function (u) { return u !== id; }).map(function (u) { return { u: u, bot: isBot(u) ? 1 : 0, s: order.indexOf(u) > mi ? 1 : 0 }; }) });
      } catch (e) {}
    } else if (R.racing) {
      // no rating to come: an Unranked player's results are settled now, not carried onto the ranked boards by a later match
      try { if (window.BackRoomRanked && BackRoomRanked.settle) BackRoomRanked.settle(false); } catch (e) {}
    }
    R.note = note;
    var wait = R.finMs ? 700 : 100;
    setTimeout(function () { if (G.race === R && G.rs && G.rs.ph === 'over') { renderResults(G.rs); $('results').hidden = false; G.resAt = performance.now(); } }, wait);
  }
  // made: the handicap for somebody who has none yet (null: not yet)
  function moveHC(kind, w, made) {
    var hc = myHC();
    if (hc) { hc[kind] = Math.round(KU.moveBase(hc[kind], w) * 10) / 10; hc.r++; store.set('hc', hc); }
    else if (made) store.set('hc', made);
    sendHC();
  }
  function figure(label, value, cls) { var f = el('div', 'fig' + (cls ? ' ' + cls : '')); f.append(el('b', '', value), el('small', '', T(label))); return f; }
  function capRow(title, list, unit) {
    var row = el('div', 'caps'); row.appendChild(el('span', '', T(title)));
    list.forEach(function (m) { var w = el('span'); w.append(el('span', 'cap', m.k === ' ' ? T('space') : m.k), el('span', '', unit(m))); row.appendChild(w); });
    return row;
  }
  function renderResults(rs) {
    var R = G.race, card = $('resCard'), id = myId(), mine = rs.res.filter(function (x) { return x.id === id; })[0], racer = me(rs), note = R.note || {}, len = R.text.length;
    var place = mine ? rs.res.indexOf(mine) + 1 : 0, out = [];
    var winner = rs.res[0], wn = winner && nameIn(rs, winner.id);
    out.push(el('h2', '', !R.racing ? T('{n} wins!', { n: wn }) : !mine || !mine.ms ? T('Didn\'t finish') : place === 1 ? T('You win!') : T('You came {n}', { n: ordinal(place) })));
    if (R.racing && mine) {
      var figs = el('div', 'figs'), typed = typer.typed, ms = R.local ? R.finMs : mine.ms;
      figs.append(figure('WPM', Math.round(note.w), 'hero'), figure('Accuracy', Math.floor(typer.all ? KU.accuracy(typer.right, typer.all) : 100) + '%'), figure(ms ? 'Time' : 'Letters', ms ? clock(ms) : typed));
      out.push(figs);
      var pills = el('p', 'sub');
      var say = [];
      if (note.best) say.push(T('New best for this text!'));
      if (rs.set.hc) say.push(racer.s ? T('Head start: {n} %', { n: Math.round(racer.s / len * 100) }) : T('Head start: none'));
      if (rs.set.hc && note.usual != null) say.push(T('{n} WPM on your usual', { n: (note.usual >= 0 ? '+' : '') + note.usual }));
      say.forEach(function (s) { pills.append(el('span', 'pill', s), document.createTextNode(' ')); });
      if (say.length) { pills.style.marginBottom = '12px'; out.push(pills); }
      var miss = KU.topMissed(typer.missed, 3);
      out.push(miss.length ? capRow('Missed most', miss, function (m) { return '×' + m.n; }) : el('p', 'sub', T('No missed letters. Clean!')));
    }
    var table = el('table'), head = el('tr');
    ['#', 'Racer', 'WPM', 'Acc', 'Time', solo() ? null : 'Wins'].forEach(function (h, i) { if (h) head.appendChild(el('th', i === 3 ? 'x' : '', h === '#' ? h : T(h))); });
    table.appendChild(head);
    rs.res.forEach(function (x, i) {
      var r = rs.pl.filter(function (p) { return p.id === x.id; })[0] || { c: COLORS[0], s: 0 }, tr = el('tr', x.id === id ? 'me' : ''), name = el('td'), dot = el('span', 'dot');
      dot.style.setProperty('--c', r.c); name.append(dot, document.createTextNode(x.id === id ? T('{n} (you)', { n: myName() }) : nameIn(rs, x.id)));
      if (rs.set.hc && r.s) name.appendChild(el('small', '', ' +' + Math.round(r.s / len * 100) + '%'));
      tr.append(el('td', '', i + 1), name, el('td', '', Math.round(x.w)), el('td', 'x', isBot(x.id) ? '–' : Math.floor(x.ac) + '%'), el('td', '', x.ms ? clock(x.ms) : T('Didn\'t finish')));
      if (!solo()) tr.appendChild(el('td', '', isBot(x.id) ? '–' : rs.wins[x.id] || 0));
      table.appendChild(tr);
    });
    out.push(table);
    var rm = el('p', 'sub'); rm.id = 'rmMsg'; rm.style.marginBottom = '10px'; out.push(rm);
    var btns = el('div', 'btns');
    var again = el('button', 'key orange big', T('Race again')); again.type = 'button'; again.id = 'again';
    again.onclick = function () {
      unlock(); sfx('ui');
      if (solo() || G.host) { if (!startRace()) toast(T(ALONE), 2600); }
      else { Net.upd({ rm: rs.id }); again.disabled = true; setText($('rmMsg'), T('Asked the host for another race…')); }
    };
    btns.appendChild(again);
    if (!solo() && G.host && !Net.isPublic) { var back = el('button', 'key', T('Change text')); back.type = 'button'; back.id = 'toLobby'; back.onclick = function () { sfx('ui'); setRS(lobbyRS(G.rs)); }; btns.appendChild(back); }
    var quit = el('button', 'key', T(solo() ? 'Menu' : 'Leave')); quit.type = 'button'; quit.id = 'resQuit'; quit.onclick = toMenu; btns.appendChild(quit);
    out.push(btns);
    card.replaceChildren.apply(card, out);
    renderRematch();
  }
  function nameIn(rs, id) { var r = rs.pl.filter(function (p) { return p.id === id; })[0]; return id === myId() ? myName() : r ? r.n : 'Player'; }
  var ALONE = 'Nobody else is here. You need a friend to race again.';
  function renderRematch() {
    var rs = G.rs, m = $('rmMsg'); if (!m || !rs || rs.ph !== 'over' || solo()) return;
    if (Net.isPublic) { setText(m, T('The next race starts in a moment.')); if ($('again')) $('again').hidden = true; return; }
    if (!G.host) return;
    var asked = []; Net.others.forEach(function (o, k) { if (o.rm === rs.id && Net.live(k)) asked.push(o.n); });
    setText(m, asked.length ? T('{n} wants to race again!', { n: asked.join(', ') }) : humansHere().length < 2 && (partyRoom() || !rs.set.bots) ? T(ALONE) : '');
  }

  // ---------------- the lobby ----------------
  function seg(node, items, get, set) {
    node.replaceChildren.apply(node, items.map(function (it) {
      var b = el('button', 'key', it[1]); b.type = 'button'; b.dataset.v = it[0];
      b.onclick = function () { unlock(); sfx('ui'); set(it[0]); paintSeg(node, get()); };
      return b;
    }));
    paintSeg(node, get());
  }
  function paintSeg(node, v) { for (var i = 0; i < node.children.length; i++) node.children[i].setAttribute('aria-pressed', String(node.children[i].dataset.v === String(v))); }
  var KIND_NAMES = [['s', 'Sentences'], ['w', 'Common words'], ['n', 'Numbers & symbols']], LEN_NAMES = [['short', 'Short'], ['medium', 'Medium'], ['long', 'Long']];
  function hostSet(k, v) {
    if (!G.host || !G.rs || (G.rs.ph !== 'lobby' && G.rs.ph !== 'over')) return;
    var set = Object.assign({}, G.rs.set); set[k] = v; if (k === 'kind' || k === 'len') { SET[k] = v; saveSet(); }
    setRS(Object.assign({}, G.rs, { set: set }));
  }
  seg($('lKind'), KIND_NAMES, function () { return G.rs ? G.rs.set.kind : SET.kind; }, function (v) { hostSet('kind', v); });
  seg($('lLen'), LEN_NAMES, function () { return G.rs ? G.rs.set.len : SET.len; }, function (v) { hostSet('len', v); });
  $('lBots').onchange = function () { hostSet('bots', this.checked ? 1 : 0); };
  $('lHc').onchange = function () { hostSet('hc', this.checked ? 1 : 0); };
  var lobbySig = '';
  function renderLobby() {
    var rs = G.rs; if (G.screen !== 'lobby' || !rs || solo()) return;
    var pub = Net.isPublic, party = partyRoom(), ids = humansHere(), colors = colorsFor(ids), mine = myHC();
    var secs = pub && rs.ph === 'lobby' && rs.as ? Math.max(0, Math.ceil((rs.as - Net.now()) / 1000)) : -1;
    var sig = JSON.stringify([ids.map(function (id) { var o = nodeOf(id) || {}; return [id, id === myId() ? myName() : o.n, colors[id], id === myId() ? mine && KU.hcString(mine) : o.hc, rs.wins[id] | 0]; }), rs.set, rs.ph, G.host, G.hostUid, secs, Net.room, window.BackRoomLang && BackRoomLang.get()]);
    if (sig === lobbySig) return;
    lobbySig = sig;
    sc('setRacers', ids.slice(0, KU.MAX_RACERS).map(function (id) { var n = id === myId() ? myName() : (nodeOf(id) || {}).n || 'Player'; return { id: id, name: n, color: colors[id], initial: initialOf(n), me: id === myId() }; }));
    setText($('lbRoom'), pub ? T('Quick race') : T('Room {r}', { r: Net.room.slice(3) }));
    $('copyInv').hidden = pub;
    $('lbList').replaceChildren.apply($('lbList'), ids.slice(0, KU.MAX_RACERS).map(function (id) {
      var name = id === myId() ? myName() : (nodeOf(id) || {}).n || 'Player', li = el('li'), car = el('span', 'car', initialOf(name));
      car.style.setProperty('--c', colors[id]); car.style.setProperty('--on', inkOn(colors[id]));
      li.append(car, el('span', 'nm', id === myId() ? T('{n} (you)', { n: name }) : name));
      if (id === G.hostUid && !pub) li.appendChild(el('small', '', T('host')));
      if (rs.set.hc) { var h = hcOf(id); li.appendChild(el('small', '', h ? Math.round(h[rs.set.kind]) + ' WPM' : T('no handicap yet'))); }
      if (rs.wins[id]) li.appendChild(el('small', 'wins', T('Wins: {n}', { n: rs.wins[id] })));
      return li;
    }));
    $('lbSet').hidden = pub;
    paintSeg($('lKind'), rs.set.kind); paintSeg($('lLen'), rs.set.len);
    $('lKind').classList.toggle('locked', !G.host); $('lLen').classList.toggle('locked', !G.host);
    $('lBots').checked = !party && !!rs.set.bots; $('lBots').disabled = !G.host || party; $('lBotsL').hidden = party;
    $('lHc').checked = !!rs.set.hc; $('lHc').disabled = !G.host;
    var can = ids.length >= 2 || (rs.set.bots && !party);
    $('startRace').hidden = !G.host || pub; $('startRace').disabled = !can;
    $('lbTest').hidden = !!mine && !rs.set.hc;
    $('lbTest').textContent = T(mine ? 'Take the typing test again' : 'Typing test');
    var msg;
    if (pub) msg = secs >= 0 ? T('The race starts in {n} s…', { n: secs }) : T(rs.ph === 'over' ? 'The next race starts in a moment.' : 'Getting the race ready…');
    else if (G.host) msg = can ? T('Press Start when everyone is in.') : party ? T('Waiting for your party to join.') : T('Waiting for a friend, or add computer racers.');
    else msg = T('Waiting for the host to start.');
    if (rs.set.hc && !mine) msg += ' ' + T('Take the typing test to get a head start.');
    setText($('lbMsg'), msg);
  }

  // ---------------- the typing test ----------------
  var TEST_KINDS = ['w', 's', 'n'], TEST_NAMES = { w: 'Common words', s: 'Sentences', n: 'Numbers & symbols' }, ROUND_MS = 20000;
  function startTest() {
    cancelJoin();
    unlock(); sfx('ui');
    var from = G.screen === 'lobby' ? 'lobby' : 'menu';
    G.test = { from: from, round: 0, phase: 'count', t0: 0, dur: ROUND_MS, rounds: [], times: {}, missed: {}, chars: 0, right: 0, all: 0, last: 0, count: -1 };
    show('race');
    $('race').classList.add('testing'); $('testHead').hidden = false; $('stats').hidden = false; $('banner').hidden = true; $('results').hidden = true; $('pauseBtn').hidden = true; $('leave').hidden = true;
    clearTags(); $('bars').hidden = true; barsOn = false;
    box.disabled = false; $('pass').classList.remove('wait');
    nextRound();
    focusBox();
  }
  function testText(kind) {
    // long passages back to back, so nobody runs out in 20 seconds
    var a = textOf(pickId(kind, 'long')); return a + ' ' + textOf(pickId(kind, 'long'));
  }
  function nextRound() {
    var X = G.test, kind = TEST_KINDS[X.round];
    X.phase = 'count'; X.t0 = Date.now() + 3000; X.chars = 0; X.right = 0; X.all = 0; X.last = 0; X.count = -1;
    var text = testText(kind);
    typer = new KU.Typer(text, 0);
    clearBox(); renderPassage(text, 0); layout(); painted = 0; paintPassage();
    setText($('testTitle'), T('Typing test · round {n} of 3 · {k}', { n: X.round + 1, k: T(TEST_NAMES[kind]) }));
  }
  function testMore() {
    var X = G.test;
    X.chars += typer.typed; X.right += typer.right; X.all += typer.all; mergeMissed(X, typer.missed);
    var text = testText(TEST_KINDS[X.round]);
    typer = new KU.Typer(text, 0); freshBox(); renderPassage(text, 0); layout(); paintPassage();
  }
  function mergeMissed(X, m) { Object.keys(m).forEach(function (k) { X.missed[k] = (X.missed[k] || 0) + m[k]; }); }
  function testKey(r, ch, t) {
    var X = G.test;
    if (r !== 'err' && X.last) { var d = t - X.last; if (d > 0 && d < 3000) (X.times[ch] || (X.times[ch] = [])).push(d); }
    X.last = t;
  }
  function drawTest() {
    var X = G.test; if (!X || X.phase === 'done') return;
    var t = Date.now(), since = t - X.t0, n = since < 0 ? Math.min(3, Math.ceil(-since / 1000)) : since < 600 ? 0 : -1;
    if (X.phase === 'count' && since >= 0) { X.phase = 'run'; freshBox(); }
    if (n !== X.count) {
      X.count = n;
      if (n < 0) $('count').hidden = true;
      else { $('count').hidden = false; $('count').replaceChildren(el('b', n ? '' : 'go', n || T('GO'))); if (n) sfx('count', n); else sfx('go'); }
    }
    var run = clamp(since, 0, X.dur), chars = X.chars + typer.typed;
    [['Round', (X.round + 1) + '/3'], ['WPM', run > 1500 ? Math.round(KU.wpm(chars, run)) : 0], ['Accuracy', Math.floor(KU.accuracy(X.right + typer.right, X.all + typer.all)) + '%'], ['Time left', Math.ceil((X.dur - run) / 1000)]]
      .forEach(function (s, i) { setText($('k' + (i + 1)), T(s[0])); setText($('v' + (i + 1)), s[1]); });
    setHint(hintFor(X.phase === 'run' ? 'Type this text now!' : 'Get ready to type this text'));
    if (since >= X.dur) endRound();
  }
  function endRound() {
    var X = G.test;
    X.chars += typer.typed; X.right += typer.right; X.all += typer.all; mergeMissed(X, typer.missed);
    X.rounds.push({ kind: TEST_KINDS[X.round], wpm: KU.wpm(X.chars, X.dur), acc: KU.accuracy(X.right, X.all), chars: X.chars });
    typer.pos = typer.start; typer.wrong = '';
    X.round++;
    sfx('finish', 2);
    if (X.round < 3) { nextRound(); return; }
    finishTest();
  }
  function finishTest() {
    var X = G.test; X.phase = 'done';
    $('count').hidden = true; $('hint').hidden = true; box.blur();
    var by = {}; X.rounds.forEach(function (r) { by[r.kind] = r; });
    var got = KU.hcFromTest(by), hc = got.hc, ok = !!hc; // a part left out: keep what there was
    if (ok) hc.t = Date.now();
    if (ok) { store.set('hc', hc); sendHC(); }
    var miss = KU.topMissed(X.missed, 3), slow = KU.slowKeys(X.times, 3);
    var accAll = X.rounds.reduce(function (s, r) { return s + r.acc; }, 0) / 3, adv = KU.advice(accAll, miss, slow);
    var card = $('resCard'), out = [el('h2', '', T('Your typing handicap'))], figs = el('div', 'figs');
    figs.appendChild(figure('WPM', ok ? Math.round(KU.hcNumber(hc)) : '–', 'hero'));
    X.rounds.forEach(function (r) { var f = figure(TEST_NAMES[r.kind], Math.round(r.wpm)); f.appendChild(el('small', '', ' · ' + Math.floor(r.acc) + '%')); figs.appendChild(f); });
    out.push(figs);
    if (!ok) out.push(el('p', 'advice', got.short.length === 3 ? T('Too little was typed to set a handicap. Your old one is kept.') : T('Too few letters in this part to set a handicap: {k}. Nothing was changed.', { k: got.short.map(function (k) { return T(TEST_NAMES[k]); }).join(', ') })));
    else {
      if (miss.length) out.push(capRow('Missed most', miss, function (m) { return '×' + m.n; }));
      if (slow.length) out.push(capRow('Slowest keys', slow, function (m) { return (m.ms / 1000).toFixed(2) + ' s'; }));
      out.push(el('p', 'advice', T(adv[0], { k: adv[1] })));
    }
    var btns = el('div', 'btns');
    var use = el('button', 'key orange big', T(X.from === 'lobby' ? 'Back to the room' : ok ? 'Race with it' : 'Menu')); use.type = 'button'; use.id = 'testUse';
    use.onclick = function () { sfx('ui'); var from = X.from; stopTest(); if (from === 'menu' && ok) { SET.hc = 1; saveSet(); $('pHc').checked = true; } };
    var redo = el('button', 'key', T('Take it again')); redo.type = 'button'; redo.id = 'testAgain';
    redo.onclick = function () { var from = X.from; stopTest(); if (from === 'lobby' && G.screen !== 'lobby') return; startTest(); };
    btns.append(use, redo); out.push(btns);
    card.replaceChildren.apply(card, out);
    $('results').hidden = false;
  }
  // silent: a race is starting and takes the screen itself
  function stopTest(silent) {
    var X = G.test; if (!X) return;
    G.test = null; typer = null; clearBox(); $('race').classList.remove('testing');
    $('testHead').hidden = true; $('count').hidden = true; $('hint').hidden = true; $('results').hidden = true; hintSig = null;
    paintHC();
    if (silent) return;
    lobbySig = '';
    show(X.from);
    if (X.from === 'lobby') applyRS();
  }
  $('testBtn').onclick = startTest; $('lbTest').onclick = startTest; $('testQuit').onclick = function () { stopTest(); };
  function sendHC() { paintHC(); if (!solo() && Net.refs) Net.upd({ hc: KU.hcString(myHC()) }); }
  function paintHC() {
    var h = myHC();
    $('hcLine').replaceChildren.apply($('hcLine'), h ? [document.createTextNode(T('Your typing handicap') + ': '), el('b', '', Math.round(KU.hcNumber(h)) + ' WPM')] : [document.createTextNode(T('No handicap yet. One minute tells you your speed.'))]);
  }

  // ---------------- online ----------------
  function onNode(uid, v) {
    if (!v || typeof v !== 'object') return;
    var prev = Net.others.get(uid);
    var o = {
      n: cleanName(v.n) || 'Player', c: KU.hexOk(v.c) ? v.c : '', j: +v.j || +v.ts || 0, ts: Math.min(+v.ts || 0, Net.now() + 5000),
      he: (typeof v.he === 'number' && v.he >= 0 && v.he < 1e6) ? v.he | 0 : 0, p: typeof v.p === 'string' ? v.p.slice(0, 80) : '',
      hc: typeof v.hc === 'string' && v.hc.length < 16 ? v.hc : '', rm: typeof v.rm === 'number' && isFinite(v.rm) ? v.rm | 0 : -1,
      rs: typeof v.rs === 'string' && v.rs.length < 8000 ? v.rs : '', rsOk: false, parsed: null
    };
    if (o.rs) {
      if (prev && prev.rs === o.rs) { o.rsOk = prev.rsOk; o.parsed = prev.parsed; }
      else { var p = null; try { p = JSON.parse(o.rs); } catch (e) {} o.parsed = KU.cleanRS(p, cleanName); o.rsOk = !!o.parsed; }
    }
    o.heard = prev ? (prev.ts !== o.ts ? Net.awake() : prev.heard) : 0; // (0: an old node somebody left behind)
    Net.others.set(uid, o);
    if (o.rsOk && o.he > G.maxHe) G.maxHe = o.he;
    if (o.rsOk && o.parsed.id < 1e8) G.topId = Math.max(G.topId, o.parsed.id);
    if (!prev && G.mode === 'online' && performance.now() - Net.joinedAt > 2500 && Net.live(uid)) toast(T('{n} joined', { n: o.n }), 1400);
    if (o.rsOk && !G.host && uid === G.hostUid && (!prev || prev.rs !== o.rs)) follow(o.parsed);
    if (G.host && document.hidden) hostTick(); // a hidden tab's timers crawl: the race moves on with what comes in
  }
  function follow(rs) {
    // a head start never reaches past the text this page has
    if (rs.tx) { var end = textOf(rs.tx).length - 1; rs.pl.forEach(function (r) { r.s = Math.min(r.s, end); }); }
    G.lastRS = rs; G.rs = rs; applyRS();
  }
  function onGone(uid) {
    var o = Net.others.get(uid); if (!o) return;
    // remember how far they got: their car stays on the track
    if (G.race && G.rs) { var p = KU.parseP(o.p, G.rs.id, G.race.text.length); if (p) G.race.seen[uid] = p; }
    Net.others.delete(uid);
    if (uid === G.hostUid) G.hostUid = null;
    if (G.mode === 'online') { toast(T('{n} left', { n: o.n }), 1400); tick(); }
  }
  Net.on.node = onNode; Net.on.gone = onGone; Net.on.tick = function () { tick(); };
  Net.on.mine = function () { var h = myHC(), o = { n: myName(), c: COLORS[colorIx] };
    if (h) o.hc = KU.hcString(h);
    if (G.mode !== 'online') return o;
    if (G.lastP) o.p = G.lastP;
    if (G.host && G.rs) { o.rs = JSON.stringify(G.rs); o.he = G.he; }
    return o;
  };

  function tick() {
    if (!G.mode) return;
    if (solo()) { if (!G.pausedAt) hostTick(); return; }
    if (!Net.refs || !Net.loaded || performance.now() - Net.joinedAt < 1500) return;
    var h = Net.elect(G.host, G.he);
    if (h !== G.hostUid) {
      G.hostUid = h; lobbySig = '';
      if (h === myId()) becomeHost();
      else { if (G.host) stopHost(); var o = Net.others.get(h); if (o && o.rsOk) follow(o.parsed); }
    }
    hostTick();
    sendP(false);
    renderLobby(); renderRematch();
  }
  function becomeHost() {
    G.host = true; G.he = G.maxHe + 1; G.maxHe = G.he; G.endAt = 0;
    var base = G.lastRS || lobbyRS(null);
    if (G.lastRS && base.ph !== 'lobby' && base.ph !== 'over') {
      toast(T('You are the host now'));
      if (!G.race || G.race.key !== keyOf(base)) { G.rs = base; applyRS(); }
    }
    Net.rsStr = ''; setRS(base);
    if (base.ph === 'over' && G.race && G.race.note && !$('results').hidden) renderResults(base); // the host's buttons
  }
  function stopHost() { G.host = false; G.he = 0; Net.rsStr = ''; Net.upd({ rs: '', he: 0 }); }

  // A code, or a whole invite link pasted in. A link to something else gives nothing.
  function sanitizeRoom(s) {
    s = String(s || '').toLowerCase().trim();
    var link = /(?:^|[#/\s])ku-([a-z0-9-]{1,17})/.exec(s);
    return link ? link[1] : /[/#]/.test(s) ? '' : s.replace(/[^a-z0-9-]/g, '').slice(0, 17);
  }
  // Joining takes seconds, and practice or the typing test can be started meanwhile: that calls the join off (a new joinNo),
  // and if it still gets in it leaves again. One attempt at a time: the next waits for the last to be done.
  var joining = false, joinNo = 0, joinWas = Promise.resolve();
  function joinButtons(on) { $('create').disabled = $('joinRoom').disabled = $('quick').disabled = !on; }
  function cancelJoin() {
    if (!joining) return;
    joinNo++; joining = false; joinButtons(true); tab.set('in', null);
    if (G.mode === 'online') G.mode = null;
    $('quickMsg').textContent = $('netMsg').textContent = '';
  }
  async function goOnline(code, quick) {
    if (joining) return;
    saveName(); unlock(); sfx('ui');
    var msg = quick ? $('quickMsg') : $('netMsg');
    var say = function (s, bad) { msg.textContent = s; msg.classList.toggle('err', !!bad); if (s && bad) msg.scrollIntoView({ block: 'nearest' }); };
    var no = ++joinNo, before = joinWas, free; joinWas = new Promise(function (r) { free = r; });
    var off = function () { return no !== joinNo; };
    joining = true; joinButtons(false);
    say(T('Connecting…'));
    try {
      await before; if (off()) return;
      var room, pub = quick || /^pub-[1-4]$/.test(code);
      if (quick) room = await Net.quickRoom();
      else { await Net.init(); room = Net.PREFIX + '-' + code; }
      if (off()) return;
      G.mode = 'online'; G.rs = null; G.host = false; G.hostUid = null; G.he = 0; G.maxHe = 0; G.lastRS = null; G.race = null; G.overDone = ''; G.lastP = ''; G.topId = 0; lobbySig = '';
      await Net.join(room, pub);
      if (off()) { Net.leave(); return; }
      say(''); tab.set('in', room);
      sc('setRacers', [{ id: myId(), name: myName(), color: COLORS[colorIx], initial: initialOf(myName()), me: true }]); // the others follow in a moment
      show('lobby'); $('invMsg').textContent = '';
      setText($('lbRoom'), pub ? T('Quick race') : T('Room {r}', { r: room.slice(3) }));
      $('lbList').replaceChildren(); $('lbSet').hidden = true; $('startRace').hidden = true; setText($('lbMsg'), T('Joining…'));
    } catch (e) { Net.leave(); if (off()) return; G.mode = null; say(T(e.message || String(e)), true); }
    finally { free(); if (!off()) { joining = false; joinButtons(true); } }
  }

  function startPractice() {
    cancelJoin();
    saveName(); unlock(); sfx('ui');
    G.mode = 'practice'; G.host = true; G.hostUid = 'me'; G.pausedAt = 0; G.pausedMs = 0; G.race = null; G.overDone = '';
    var prev = lobbyRS(null); prev.set = { kind: SET.kind, len: SET.len, bots: 1, hc: SET.hc };
    G.rs = prev;
    startRace();
  }
  function pause() {
    if (!solo() || G.screen !== 'race' || !G.rs || G.rs.ph === 'over' || G.pausedAt) return;
    G.pausedAt = Date.now(); $('pause').hidden = false; box.blur();
  }
  function resume() {
    if (!G.pausedAt) return;
    G.pausedMs += Date.now() - G.pausedAt; G.pausedAt = 0; $('pause').hidden = true; clearBox(); focusBox();
  }
  function toMenu() {
    stopTest(true);
    if (G.mode === 'online') { Net.leave(); tab.set('in', null); tab.set('run', null); }
    G.mode = null; G.host = false; G.rs = null; G.race = null; typer = null; G.pausedAt = 0; G.pausedMs = 0; G.lastRS = null; G.hostUid = null;
    clearBox(); $('count').hidden = true; lobbySig = '';
    racers = []; sc('setRacers', demoRacers());
    paintHC();
    show('menu');
  }
  function demoRacers() { return [0, 1, 2, 3].map(function (i) { var c = (colorIx + i) % 8; return { id: 'demo' + i, name: i ? '' : myName(), color: COLORS[c], initial: i ? 'KUP'.charAt(i - 1) : initialOf(myName()), me: !i }; }); }

  // ---------------- menu ----------------
  function saveName() {
    G.name = cleanName($('name').value); $('name').value = G.name;
    try { if (G.name) localStorage.setItem('keyedup:name', G.name); } catch (e) {}
  }
  function swatches() {
    $('colors').replaceChildren.apply($('colors'), COLORS.map(function (c, i) {
      var b = el('button', 'key', i === colorIx ? '✓' : ''); b.type = 'button'; b.style.setProperty('--c', c); b.style.color = inkOn(c);
      b.setAttribute('aria-pressed', String(i === colorIx)); b.setAttribute('aria-label', T('Car colour {n}', { n: i + 1 }));
      b.onclick = function () { colorIx = i; store.set('color', i); unlock(); sfx('ui'); swatches(); sc('setRacers', demoRacers()); };
      return b;
    }));
  }
  function menuSegs() {
    seg($('pKind'), KIND_NAMES.map(function (k) { return [k[0], k[1]]; }), function () { return SET.kind; }, function (v) { SET.kind = v; saveSet(); });
    seg($('pLen'), LEN_NAMES, function () { return SET.len; }, function (v) { SET.len = v; saveSet(); });
    seg($('pNum'), [1, 2, 3, 4, 5].map(function (n) { return [n, String(n)]; }), function () { return SET.num; }, function (v) { SET.num = +v; saveSet(); });
    seg($('pLevel'), [['match', 'Match me'], ['easy', 'Easy'], ['medium', 'Medium'], ['hard', 'Hard'], ['pro', 'Pro']], function () { return SET.level; }, function (v) { SET.level = v; saveSet(); });
  }
  $('name').value = G.name;
  $('name').addEventListener('change', function () { saveName(); sc('setRacers', demoRacers()); });
  $('pHc').checked = !!SET.hc; $('pHc').onchange = function () { SET.hc = this.checked ? 1 : 0; saveSet(); };
  $('practice').onclick = startPractice;
  $('quick').onclick = function () { goOnline('', true); };
  $('create').onclick = function () { goOnline(String(1000 + Math.floor(Math.random() * 9000))); };
  $('joinRoom').onclick = function () {
    var code = sanitizeRoom($('room').value);
    if (!code) { $('netMsg').textContent = T('Type a room code first.'); $('netMsg').classList.add('err'); $('room').focus(); return; }
    $('room').value = code; store.set('room', code); goOnline(code);
  };
  $('room').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); $('joinRoom').click(); } });
  $('startRace').onclick = function () { unlock(); sfx('ui'); startRace(); };
  $('copyInv').onclick = function () {
    var url = location.origin + '/#' + Net.room, m = $('invMsg');
    var done = function (ok) { m.textContent = ok ? T('Invite link copied. Friends open it and press Join.') : url; };
    if (navigator.clipboard) navigator.clipboard.writeText(url).then(function () { done(true); }).catch(function () { done(false); }); else done(false);
  };
  $('leave').onclick = function () { sfx('ui'); toMenu(); };
  $('pauseBtn').onclick = pause; $('resume').onclick = resume; $('pauseQuit').onclick = toMenu;
  $('mute').onclick = function () { unlock(); setMuted(!muted); if (G.screen === 'race' && live(stampOf())) focusBox(); };

  // clicking or tapping anywhere on the race screen goes back to typing
  $('race').addEventListener('pointerdown', function (e) {
    if (e.target.closest('button,a') || box.disabled) return;
    if (e.target !== box) e.preventDefault();
    unlock(); focusBox();
  });
  $('race').addEventListener('click', function (e) { if (!e.target.closest('button,a') && !box.disabled) focusBox(); });
  addEventListener('keydown', function (e) {
    var tag = (e.target && e.target.tagName) || '', inField = (tag === 'INPUT' && e.target.type !== 'checkbox') || tag === 'TEXTAREA';
    if (e.key === 'Escape') {
      if (G.pausedAt) resume(); else if (G.test && G.test.phase !== 'done') stopTest(); else pause();
      return;
    }
    if (inField || e.ctrlKey || e.metaKey || e.altKey) return;
    if ((e.key === 'm' || e.key === 'M') && G.screen !== 'race') setMuted(!muted);
  });
  // A letter typed with the focus elsewhere goes into the box, before the chat (T) or Firefox's quick find can take it.
  // Somebody still typing when the results come up types into nothing.
  addEventListener('keydown', function (e) {
    var typing = G.screen === 'race' && !box.disabled && $('pause').hidden;
    if (!typing || e.key.length !== 1 || e.ctrlKey || e.metaKey || e.altKey || document.activeElement === box) return;
    if (document.activeElement && /^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName) || (document.activeElement || {}).shadowRoot) return;
    if ($('results').hidden) { if (G.rs && G.rs.ph === 'over' && !G.test) e.stopImmediatePropagation(); else { focusBox(); e.stopImmediatePropagation(); } }
    else if (performance.now() - G.resAt < 1500) e.stopImmediatePropagation();
  }, true);
  document.addEventListener('visibilitychange', function () {
    G.hidden = document.hidden;
    if (G.hidden) { pause(); if (G.test && G.test.phase !== 'done') stopTest(); }
    else { last = performance.now(); undrawn = worst = 0; tick(); }
  });
  document.addEventListener('touchmove', function (e) { if (G.screen === 'race' && !e.target.closest('.over')) e.preventDefault(); }, { passive: false });
  if (window.visualViewport) { visualViewport.addEventListener('resize', fit); visualViewport.addEventListener('scroll', fit); }
  addEventListener('resize', fit);
  if (window.ResizeObserver) new ResizeObserver(function () { layout(); }).observe($('track'));
  document.addEventListener('backroom:lang', function () { paintHC(); swatches(); menuSegsPaint(); setMuted(muted); lobbySig = ''; renderLobby(); if (G.rs && G.rs.ph === 'over' && G.race && !$('results').hidden) renderResults(G.rs); if (window.BackRoomLang) fit(); });
  function menuSegsPaint() { paintSeg($('pKind'), SET.kind); paintSeg($('pLen'), SET.len); paintSeg($('pNum'), SET.num); paintSeg($('pLevel'), SET.level); }

  // ---------------- the loop ----------------
  var last = performance.now(), tickT = 0, drawAt = 0, undrawn = 0, worst = 0, cost = 16;
  function frame(t) {
    requestAnimationFrame(frame);
    Net.pulse(4000);
    if (G.hidden) return;
    var gap = Math.max(0, t - last), dt = Math.min(.1, gap / 1000); last = t; undrawn += dt; worst = Math.max(worst, gap);
    tickT -= dt; if (tickT <= 0) { tickT = .1; tick(); }
    if (G.test) drawTest();
    else if (G.screen === 'race' && !G.pausedAt) drawRace();
    // Where drawing the track takes long (cost: the longest frame since the last picture, smoothed), it is drawn 4 to 10 times a
    // second, so that typing, the timers and what comes in from the others get their turn.
    if (scene && !cv.hidden && !G.pausedAt && (cost < 45 || t - drawAt >= Math.min(240, Math.max(100, cost * 2)))) {
      cost += (Math.min(250, worst) - cost) * .15; worst = 0; drawAt = t;
      sc('frame', Math.min(.25, undrawn)); undrawn = 0; placeTags();
    }
  }

  // ---------------- boot ----------------
  menuSegs(); swatches(); paintHC(); setMuted(muted);
  sc('setRacers', demoRacers());
  var savedRoom = store.get('room', ''); $('room').value = typeof savedRoom === 'string' ? sanitizeRoom(savedRoom) : '';
  var inv = /^#ku-([a-z0-9-]{1,17})$/.exec(location.hash);
  if (inv) {
    $('room').value = inv[1];
    $('netMsg').textContent = T('You were invited to room {r}. Press Join.', { r: inv[1] });
    $('joinRoom').classList.add('orange'); $('create').classList.remove('orange');
    requestAnimationFrame(function () { $('joinRoom').scrollIntoView({ block: 'center' }); });
  }
  show('menu'); fit();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { layout(); });
  requestAnimationFrame(frame);
  // reloaded inside a room: straight back in
  try {
    var wasIn = /^ku-([a-z0-9-]{1,17})$/.exec(tab.get('in') || ''), nav = performance.getEntriesByType('navigation')[0];
    if (wasIn && nav && nav.type === 'reload') goOnline(wasIn[1]); else tab.set('in', null);
  } catch (e) {}

  // Test hook: only for automated browsers.
  if (navigator.webdriver) window.__ku = {
    G: G, KU: KU, Net: Net, SET: SET, COLORS: COLORS, scene: scene, startPractice: startPractice, startRace: startRace, goOnline: goOnline, startTest: startTest, stopTest: stopTest, toMenu: toMenu,
    pause: pause, resume: resume, tick: tick, hostTick: hostTick, setRS: setRS, now: now, fit: fit, myHC: myHC,
    get typer() { return typer; },
    // types through the real input path, one character at a time
    type: function (s) { for (var i = 0; i < s.length; i++) { box.value += s[i]; box.dispatchEvent(new InputEvent('input', { inputType: 'insertText', data: s[i] })); } },
    back: function () { if (box.value) { box.value = box.value.slice(0, -1); box.dispatchEvent(new InputEvent('input', { inputType: 'deleteContentBackward' })); } else backOnEmpty(); },
    rest: function () { return typer ? typer.text.slice(typer.pos) : ''; }
  };
})();
