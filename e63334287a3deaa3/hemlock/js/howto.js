/*
 * Starving Trials: the controls card. Every match begins with it, and the pause screen and the lobby open it again.
 *   Solo: you stand on your stone with the match held still behind it, until you press Start (or any key).
 *   Online: the match waits for nobody, so it lies over the countdown and goes by itself two seconds before the end
 *   (or as soon as you press anything).
 * It lists what main.js's input() and ui.js's touch buttons really do: change it when they change. Not shown with ?test
 * (add &card to see it there).
 */
(function () {
  'use strict';
  const HK = window.HK, M = HK.Match, UI = HK.UI, G = HK.Game, $ = id => document.getElementById(id), L = (s, v) => HK.t(s, v);
  const KEYS = [
    ['Move', [['W A S D', 'Walk'], ['W W', 'Sprint: tap twice, hold the second'], ['C', 'Crouch (hold)'], ['Space', 'Jump'], ['Mouse', 'Look and aim']]],
    ['Fight', [['Click', 'Swing. Hold it for a heavy cut'], ['Shift', 'Block (hold). Bow: aim'], ['1 2 3 4', 'Choose from your belt'], ['G', 'Throw what you hold'], ['Q', 'Drop it']]],
    ['Survive', [['E', 'Pick up, climb a tree'], ['R', 'Eat'], ['Click', 'Bandage or charcoal root: hold it, then click'], ['Tab', 'Bag'], ['L', 'Logbook: what is safe to eat'], ['M', 'Map and fog wall'], ['Z', 'Sleep']]]
  ];
  const TOUCH = [
    ['Move', [['Left stick', 'Walk'], ['Run', 'Sprint (tap)'], ['Duck', 'Crouch (tap)'], ['Jump', 'Jump'], ['Drag right side', 'Look and aim']]],
    ['Fight', [['Hit', 'Swing. Hold it for a heavy cut'], ['Block', 'Block (hold). Bow: aim'], ['Belt', 'Tap a slot to hold it'], ['Throw', 'Throw what you hold']]],
    ['Survive', [['Use', 'Pick up, climb a tree'], ['Eat', 'Eat'], ['Hit', 'Bandage or charcoal root: tap its slot, then Hit'], ['Pack', 'Bag'], ['Log', 'Logbook: what is safe to eat'], ['Map', 'Map and fog wall'], ['Sleep', 'Sleep']]]
  ];
  let mode = '', after = null, t0 = 0, tick = 0;
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  function draw() {
    if (!mode) return;
    $('howGrid').innerHTML = (HK.isTouch ? TOUCH : KEYS).map(([h, rows]) => '<section><h3>' + esc(L(h)) + '</h3>' + rows.map(([k, t]) =>
      '<p>' + (HK.isTouch ? [k] : k.split(' ')).map(x => '<kbd>' + esc(x.length > 1 ? L(x) : x) + '</kbd>').join('') + '</p><span>' + esc(L(t)) + '</span>').join('') + '</section>').join('');
    $('howGo').textContent = L(mode === 'solo' ? 'Start the match' : mode === 'count' ? 'Ready' : 'Back');
    count();
  }
  function count() {
    const s = Math.max(0, Math.ceil(-M.time()));
    $('howNote').textContent = mode === 'count' ? L('Starts in {n}', { n: s }) : mode === 'solo' ? L('The match starts when you do. This is in the pause menu too.') : '';
  }
  /* m: 'solo' (the match waits), 'count' (over an online countdown) or 'look' (from the pause screen or the lobby) */
  G.howto = function (m, then) {
    mode = m; after = then || null; t0 = performance.now(); clearInterval(tick);
    if (m === 'solo') { G.paused = true; G.hush(); UI.screen = 'howto'; if (document.pointerLockElement) document.exitPointerLock(); }
    if (m === 'count') tick = setInterval(() => { if (M.phase !== 'count' || M.mode !== 'online' || M.time() > -2) close(); else count(); }, 200);
    $('howto').className = 'screen dim ' + m; $('howto').hidden = false; document.body.classList.add('howto'); draw(); $('howGo').focus({ preventScroll: true });
  };
  const hide = () => { $('howto').hidden = true; document.body.classList.remove('howto'); };
  function close() {
    if (!mode) return; const m = mode, f = after; mode = ''; after = null; clearInterval(tick);
    if (document.activeElement === $('howGo')) $('howGo').blur();
    hide();
    if (m === 'solo') { UI.screen = ''; G.paused = false; G.hush(); G.relock(); }
    else if (m === 'count' && M.phase !== 'menu' && !document.pointerLockElement) G.relock();
    if (f) f();
  }
  G.howtoDraw = draw;
  G.howtoOff = () => { after = null; if (mode === 'solo') { mode = ''; hide(); } else close(); };      // (the match it belonged to is gone)
  const press = e => {
    if (!mode) return;
    if (e.type === 'keydown') {
      if (e.repeat || (e.metaKey || e.ctrlKey || e.altKey)) return;
      e.preventDefault(); e.stopPropagation();
      if (performance.now() - t0 < 250) return;      // (the Enter that opened it)
    } else {
      if (performance.now() - t0 < 250) return;
      if (mode === 'look' && !e.target.closest('#howGo')) return;      // (reading it: only the button, or a key)
    }
    HK.Sfx.unlock(); HK.Sfx.play('ui'); close();
  };
  window.addEventListener('keydown', press, true);
  $('howto').addEventListener('click', press);
  document.addEventListener('mousedown', e => { if (mode === 'count' && document.pointerLockElement) press(e); }, true);      // (the mouse is held by the game: a click lands nowhere)
  document.addEventListener('backroom:lang', draw);
  for (const id of ['btnHowPause', 'btnHowLobby']) $(id).addEventListener('click', () => { HK.Sfx.unlock(); HK.Sfx.play('ui'); G.howto('look'); });
})();
