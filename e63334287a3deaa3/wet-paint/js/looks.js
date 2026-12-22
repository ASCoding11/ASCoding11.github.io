/*
 * Wet Paint: who may see the locker (the looks in js/locker.js). Loaded last on index.html, and before the line-up on
 * cast.html, after ../shop/catalog/wet-paint.js. For everyone else this file does nothing at all: no button, nothing
 * fetched, read or saved.
 *
 * WP.LOCKER_PUBLIC is that file's `live`. While it isn't true only the site's captains (../captains.js) get the locker, or a
 * test that opens the page with ?locker=1 on localhost or in an automated browser. The one step that opens the shop for
 * this game is written in README.md, under Wet Paint, "Opening the locker's shop".
 */
(function () {
  'use strict';
  if (window.WP_LOCKED) return;
  var WP = window.WP = window.WP || {}, CAP = window.BackRoomCaptains, asked = false;
  WP.LOCKER_PUBLIC = (window.BACKROOM_CATALOG || []).some(function (d) { return d.game === 'wet-paint' && d.live === true; });
  // free(): a captain (or a test) may wear everything while nothing is on sale
  WP.lockerFree = function () { return !!(CAP && CAP.may(false, 'locker', 'wetpaint-locker')); };
  WP.lockerOn = function () { return WP.LOCKER_PUBLIC || WP.lockerFree(); };
  if (!document.getElementById('jobCard')) return;                    // cast.html only asks whether it is public
  function script(src) { return new Promise(function (ok, no) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = function () { no(new Error(src)); }; document.head.appendChild(s); }); }
  function load() {
    if (asked || !WP.museum) return; asked = true;
    var css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'locker.css'; document.head.appendChild(css);
    (window.BackRoomCosmetics ? Promise.resolve() : script('../cosmetics.js'))
      .then(function () { return WP.LOCKER_PUBLIC && !window.BackRoomWallet ? script('../wallet.js') : null; })
      .then(function () { return script('js/locker.js'); })
      .catch(function (e) { asked = false; try { console.error(e); } catch (e2) {} });
  }
  function sync() { if (WP.lockerOn()) load(); if (WP.locker) WP.locker.access(); }
  sync(); if (CAP) CAP.onChange(sync);
})();
