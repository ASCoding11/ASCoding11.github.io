/*
 * PREVIEW GATE for the tycoon games (Idle Woodshop Tycoon, Idle Mine Tycoon, Idle Garage Tycoon). Load it as the FIRST script in the game's <head>:
 *   <script src="/e63334287a3deaa3/tycoon-gate.js"></script>
 *
 * The tycoon games sell passes and boosts for emeralds (tycoon-shop.js), so they stay hidden until payments are open
 * to everyone. While PREVIEW is true a tycoon page opens only in a browser that holds the preview flag
 * (sessionStorage or localStorage 'tycoons:preview' = '1', set by the tycoon buttons on the admin page), or on
 * localhost (development and tests). Anyone else is sent to the Back Room before any game script loads, and the games
 * have no Back Room card, phone row, typed address or What's new entry.
 *
 * TO OPEN THEM: set PREVIEW to false (together with wallet.js PAYMENTS.enabled), then give each game its Back Room
 * card, phone row, 404.html GO entry and What's new file (every text, ready to paste, is in tycoon-launch.md next to this file).
 *
 * Page-only gating like Hunger Trials's and Agent 00X's: anyone who reads the source can set the flag. It is not security.
 */
(function () {
  var PREVIEW = true;
  window.TYCOONS_PREVIEW = PREVIEW;
  if (!PREVIEW) return;
  var ok = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  try { ok = ok || sessionStorage.getItem('tycoons:preview') === '1' || localStorage.getItem('tycoons:preview') === '1'; } catch (e) {}
  if (ok) { try { sessionStorage.setItem('tycoons:preview', '1'); } catch (e) {} return; }
  window.TYCOONS_LOCKED = true;
  location.replace('/e63334287a3deaa3/');
  document.write('<style>body>*{display:none!important}</style>');
})();
