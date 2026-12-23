/*
 * The menus' own parts (RP.Menu): Controls, where every key and button can be changed, and the tabs and bars of Settings.
 * js/main.js opens and closes the screens; what stands in them is filled here when one opens.
 * Changing a key hides the screen and shows #ask until a key or button comes: nothing else hears it (RP.In.capture).
 */
(function () {
  'use strict';
  var Mn = RP.Menu = {}, $ = function (id) { return document.getElementById(id); }, t = function (s, v) { return RP.t(s, v); };
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  // [action, words, more words]; '=' in front: fixed, with what is printed on it
  var KEYS = [
    ['Moving', [['up', 'Forward', 'Twice, holding the second time: sprint'], ['down', 'Backward'], ['left', 'Left'], ['right', 'Right'], ['sprint', 'Sprint', 'While held'], ['walk', 'Walk slowly'], ['jump', 'Jump, vault, climb', 'Dodge in a fist fight, roll while aiming'], ['stealth', 'Sneak', 'Behind a guard who hasn\'t seen you: take them down'], ['cover', 'Take cover', 'Aim to lean out, or fire without aiming'], ['interact', 'Use, pick up, swap']]],
    ['Fighting', [['aim', 'Aim', 'A quick tap of the right button keeps you aiming'], ['fire', 'Fire, or strike'], ['reload', 'Reload', 'With a full magazine: hit with the gun'], ['melee', 'Hit with what you hold'], ['throw', 'Throw', 'Again to set off a sticky charge'], ['wheel', 'Weapons', 'Hold to choose, tap for the one before'], ['prev', 'The weapon before'], ['drop', 'Drop the weapon']]],
    ['Driving', [['enter', 'Get in or out'], ['horn', 'Horn'], ['*', 'You drive with the keys you walk with. Jump is the handbrake.']]],
    ['Everything else', [['phone', 'Phone'], ['map', 'Map'], ['camera', 'First person'], ['pause', 'Pause', 'Esc always works too']]]
  ], PAD = [
    ['On foot', [['=Left stick', 'Move'], ['=Right stick', 'Look'], ['sprint', 'Sprint'], ['jump', 'Jump, vault, climb', 'Dodge in a fist fight, roll while aiming'], ['stealth', 'Sneak', 'Behind a guard who hasn\'t seen you: take them down'], ['cover', 'Take cover', 'Aim to lean out, or fire without aiming'], ['interact', 'Use, pick up, get in or out']]],
    ['Fighting', [['aim', 'Aim'], ['fire', 'Fire, or strike'], ['reload', 'Reload', 'With a full magazine: hit with the gun'], ['melee', 'Hit with what you hold'], ['throw', 'Throw', 'Again to set off a sticky charge'], ['wheel', 'Weapons', 'Hold to choose, tap for the one before'], ['drop', 'Drop the weapon']]],
    ['In a car', [['=7', 'Go'], ['=6', 'Brake and reverse'], ['=5', 'Handbrake'], ['=4', 'Aim and fire'], ['=1', 'Weapons'], ['=10', 'Horn']]],
    ['Everything else', [['phone', 'Phone'], ['map', 'Map'], ['camera', 'First person'], ['=9', 'Pause']]]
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
