/*
 * Faster game and page opens: when the pointer rests on a link to another page of this site (a game's Play button or
 * picture, a card), or a finger or the keyboard lands on one, that page starts downloading straight away, so it is
 * already here (or on its way) by the time the click comes. Hover for a moment, tap, or focus; nothing else.
 *
 *   loaded with <script src="/prefetch.js" defer></script> on the home page (and its copy of the Back Room), the Back
 *   Room page and the Games page (projects/); see README.md, "Faster opens".
 *
 * Only the page itself is fetched (<link rel="prefetch">: low priority, no scripts run, nothing is shown or counted), and
 * only for addresses on this site that end in "/" (game folders and pages), never /api/. The browser keeps it for five
 * minutes, which also covers the home page opening a game in its own full-screen layer. Each address once, at most 12
 * a page, and never with Data Saver on or on a 2G connection.
 */
(function () {
  if (window.__sitePrefetch) return;
  window.__sitePrefetch = 1;
  var c = navigator.connection;
  if (c && (c.saveData || /(^|-)2g$/.test(c.effectiveType || ''))) return;
  var l0 = document.createElement('link');
  if (!(l0.relList && l0.relList.supports && l0.relList.supports('prefetch'))) return;

  var done = {}, n = 0, MAX = 12, timer = 0;
  function urlOf(t) {
    var a = t && t.closest && t.closest('a[href]');
    if (!a || a.hasAttribute('download')) return '';
    var u;
    try { u = new URL(a.href, location.href); } catch (e) { return ''; }
    if (u.origin !== location.origin || !/\/$/.test(u.pathname) || /^\/api\//.test(u.pathname)) return '';
    if (u.pathname === location.pathname) return '';
    return u.origin + u.pathname + u.search;
  }
  function warm(u) {
    if (!u || done[u] || n >= MAX) return;
    done[u] = 1; n++;
    var l = document.createElement('link');
    l.rel = 'prefetch'; l.href = u; l.as = 'document';
    document.head.appendChild(l);
  }
  // A pointer that only passes over a card on its way somewhere else fetches nothing.
  document.addEventListener('mouseover', function (e) {
    var u = urlOf(e.target);
    clearTimeout(timer);
    if (u && !done[u]) timer = setTimeout(function () { warm(u); }, 90);
  }, { passive: true });
  document.addEventListener('mouseout', function () { clearTimeout(timer); }, { passive: true });
  document.addEventListener('touchstart', function (e) { warm(urlOf(e.target)); }, { passive: true });
  document.addEventListener('focusin', function (e) { warm(urlOf(e.target)); });
})();
