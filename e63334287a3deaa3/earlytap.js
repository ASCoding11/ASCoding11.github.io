/*
 * A tap on a game's menu counts even while the game is still loading.
 *
 *   <script src="/e63334287a3deaa3/earlytap.js"></script>      first in the <head>. Not async or defer: it has to be there before
 *                                                              the menu can be seen
 *
 * A big game shows its menu at once, but its buttons only work when its scripts have arrived: seconds later on a slow phone
 * connection, and until December 2026 a tap in between did nothing at all. Now the button shows that it was pressed, a
 * small note says the game is loading, and the taps happen, in order, as soon as the page is ready.
 *
 * Only real taps on <button>s, and only until the page's own scripts have run (document.readyState). A game that starts
 * later than that (its own loading screen, modules) is not changed by this.
 */
(function () {
  'use strict';
  if (document.readyState !== 'loading' || window.BackRoomEarlyTap) return;
  window.BackRoomEarlyTap = 1;
  var taps = [], note = null;
  var es = /^es/i.test((function () { try { return localStorage.getItem('lang:v1'); } catch (e) { return ''; } })() || navigator.language || '');
  var css = document.createElement('style');
  css.textContent = '.early-tap{animation:early-tap .9s ease-in-out infinite alternate!important}@keyframes early-tap{to{opacity:.55}}' +
    '#earlyTap{position:fixed;left:50%;bottom:calc(14px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:2147483600;padding:9px 16px;border-radius:99px;' +
    'background:#14161f;color:#fff;font:600 15px/1.2 system-ui,sans-serif;white-space:nowrap;box-shadow:0 4px 18px rgba(0,0,0,.35);pointer-events:none}' +
    '@media (prefers-reduced-motion:reduce){.early-tap{animation:none!important;opacity:.6}}';

  function hold(e) {
    var b = e.isTrusted && e.target.closest && e.target.closest('button');
    if (!b || document.readyState !== 'loading') return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (b.disabled || taps[taps.length - 1] === b) return;
    taps.push(b); b.classList.add('early-tap');
    if (note) return;
    document.head.appendChild(css);
    note = document.createElement('div'); note.id = 'earlyTap'; note.setAttribute('role', 'status'); note.setAttribute('data-noi18n', '');
    note.textContent = es ? 'Cargando, ya empieza…' : 'Loading, almost there…';
    document.body.appendChild(note);
  }
  function drop() {
    if (note) note.remove(); note = null;
    taps.splice(0).forEach(function (b) { b.classList.remove('early-tap'); if (go && b.isConnected && !b.disabled && b.getClientRects().length) b.click(); });
  }
  var go = true;
  window.addEventListener('click', hold, true);
  // the page's own scripts have run: from here a tap goes straight to the game, so one more tap replaces the kept ones
  document.addEventListener('readystatechange', function () { window.removeEventListener('click', hold, true); if (taps.length) window.addEventListener('click', newer, true); });
  function newer(e) { if (e.isTrusted) { go = false; drop(); go = true; } }
  document.addEventListener('DOMContentLoaded', function () { setTimeout(function () { window.removeEventListener('click', newer, true); drop(); }, 0); });
})();
