/*
 * THE LOCK ON THE OWNERS' OWN TOOLS (Motion Lab, the engine demo, the model viewers and the test and workshop pages in the
 * games' tests/ and tools/ folders). They are never open to players: only games go live (owner decision, January 2027).
 * It is the first script on the page, straight after the charset line:
 *   <script src="/e63334287a3deaa3/tools-gate.js"></script>
 *
 * A tool opens only
 *   - on localhost, or from a file on disk (development, and the scripts that drive these pages),
 *   - in a browser that holds the flag (sessionStorage or localStorage 'tools:preview' = '1', set by the admin page's
 *     Motion Lab tab, the way its cards set the unreleased games' flags),
 *   - for a captain signed in on the site (captains.js): the answer comes a moment later, and the page opens then.
 * Anyone else sees "Not available yet", and nothing below this script runs: <plaintext> turns the rest of the page into
 * text, which is then taken away.
 *
 * There is no switch to open them. Page-only gating, like the unreleased games': anyone who reads the source can set the
 * flag. It is not security. _tests/owner-tools.test.js fails when a tool page has no lock.
 */
(function () {
  var FLAG = 'tools:preview', DIR = '/e63334287a3deaa3/';
  function held(store) { try { return window[store].getItem(FLAG) === '1'; } catch (e) { return false; } }
  function hold() { try { sessionStorage.setItem(FLAG, '1'); } catch (e) {} return held('sessionStorage'); }
  if (location.protocol === 'file:' || /^(localhost|127\.0\.0\.1)$/.test(location.hostname)) return;
  if (held('sessionStorage') || held('localStorage')) { hold(); return; }

  window.TOOL_LOCKED = true;
  var lang = '';
  try { lang = localStorage.getItem('lang:v1') || ''; } catch (e) {}   // lang.js's setting, or the browser's own language
  var es = (lang || navigator.language || '').slice(0, 2) === 'es';
  if (es) document.documentElement.lang = 'es';
  document.write('<title>' + (es ? 'Todavía no está disponible' : 'Not available yet') + '</title><meta name="robots" content="noindex,nofollow,noarchive">' +
    '<meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<div id="tool-locked" style="display:flex;position:fixed;inset:0;z-index:99;background:#12151a;color:#eef0ec;font:17px/1.5 system-ui,sans-serif;align-items:center;justify-content:center;text-align:center;padding:24px">' +
    '<div><p style="font-size:26px;font-weight:700;margin:0 0 10px">' + (es ? 'Todavía no está disponible' : 'Not available yet') + '</p>' +
    '<p style="margin:0 0 18px;opacity:.75">' + (es ? 'Esta página no está abierta a los jugadores.' : 'This page isn’t open to players.') + '</p>' +
    '<a href="' + DIR + '" style="color:#ffb52e">' + (es ? 'Volver al Back Room' : 'Back to the Back Room') + '</a></div></div><plaintext hidden>');
  document.addEventListener('DOMContentLoaded', function () {
    var rest = document.querySelector('plaintext'), s = document.createElement('script');
    if (rest) rest.remove();
    function look(captain) { if (captain && hold()) location.reload(); }   // the flag is for this tab only, and no reload without it
    s.src = DIR + 'captains.js';
    s.onload = function () { var c = window.BackRoomCaptains; if (c) { c.ready.then(look); c.onChange(look); } };
    document.head.appendChild(s);
  });
})();
