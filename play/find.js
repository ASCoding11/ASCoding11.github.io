/*
 * The search box and the game type tabs on the public Games page (play/index.html).
 *
 * The page itself has every game, grouped by type, and works without this file: this adds the box and the tabs in
 * #find, just above the games. The matching (typos, words that mean the same, the order of the results) is
 * /gamefind.js, the same as the Back Room's search. What it searches is on the cards, put there by
 * .claude/scripts/gen_play_pages.py: the name, the line, data-also (the game's other names) and data-words.
 *
 * Typing shows the games found, best first, in one grid in place of the groups; Enter opens the first one, Esc or ×
 * clears it, "/" jumps to the box. A tab shows one type and puts it in the address (/play/#sports), which is also where
 * each game page's "Sports game" link goes. Nothing is saved or sent.
 *
 * This page has only some of the games (see _docs/site/play.md), so a row under the tabs says what else there is, with
 * a button that opens the full list at its typed address. It's a button and not a link, like the home page's, and it
 * names no other company's game.
 */
(function () {
  'use strict';
  var host = document.getElementById('find');
  if (!host || !window.GameFind) return;
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

  var groups = Array.prototype.map.call(document.querySelectorAll('h2.pg-cat[id]'), function (h) {
    var grid = h.nextElementSibling;
    return { id: h.id, name: h.textContent.replace(/ games$/, ''), h: h, grid: grid, cards: Array.prototype.slice.call(grid.querySelectorAll('.pg-card')) };
  });
  var items = [];
  groups.forEach(function (g) {
    g.cards.forEach(function (c) {
      items.push({ card: c, name: c.querySelector('h3').textContent, old: (c.getAttribute('data-also') || '').split('|').filter(Boolean),
        words: c.getAttribute('data-words'), kind: g.name, line: c.querySelector('p').textContent });
    });
  });
  var index = GameFind.index(items), open = '', hits = [];

  // ---- The box ----
  var box = el('div', 'pg-box'), q = el('input'), x = el('button', 'pg-x', '×');
  box.setAttribute('role', 'search');
  box.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>';
  q.type = 'search'; q.placeholder = 'Search ' + items.length + ' games'; q.setAttribute('aria-label', 'Search games'); q.setAttribute('enterkeyhint', 'search');
  q.autocomplete = 'off'; q.spellcheck = false; q.setAttribute('autocapitalize', 'off'); q.setAttribute('autocorrect', 'off');
  x.type = 'button'; x.setAttribute('aria-label', 'Clear search'); x.hidden = true;
  box.append(q, x);

  // ---- The tabs ----
  var tabs = el('div', 'pg-tabs'); tabs.setAttribute('role', 'group'); tabs.setAttribute('aria-label', 'Game types');
  [{ id: '', name: 'All', cards: items }].concat(groups).forEach(function (g) {
    var b = el('button', 'pg-tab', g.name); b.type = 'button'; b.setAttribute('data-id', g.id);
    b.appendChild(el('small', '', String(g.cards.length)));
    b.addEventListener('click', function () {
      q.value = ''; show(g.id);
      try { history.replaceState(null, '', g.id ? '#' + g.id : location.pathname + location.search); } catch (e) {}
    });
    tabs.appendChild(b);
  });

  var msg = el('p', 'pg-msg'), found = el('div', 'pg-grid'); msg.setAttribute('aria-live', 'polite'); msg.hidden = true;
  found.classList.add('pg-off');
  // ---- The way to the rest of the games ----
  var more = el('div', 'pg-more'), moreText = el('p', ''), all = el('button', 'btn', 'See every game');
  all.type = 'button'; all.addEventListener('click', function () { location.href = '/backroom'; });
  more.append(moreText, all);
  host.append(box, tabs, msg, more);
  host.parentNode.insertBefore(found, host.nextSibling);

  function groupsShown(which) {   // '' every type, a type's id, or null for none (while searching)
    groups.forEach(function (g) { var off = which === null || (which && g.id !== which); g.h.classList.toggle('pg-off', !!off); g.grid.classList.toggle('pg-off', !!off); });
    tabs.querySelectorAll('.pg-tab').forEach(function (b) {
      var on = which !== null && b.getAttribute('data-id') === which; b.setAttribute('aria-pressed', on ? 'true' : 'false');
      if (on && tabs.scrollWidth > tabs.clientWidth) tabs.scrollLeft = b.offsetLeft - (tabs.clientWidth - b.offsetWidth) / 2;
    });
  }
  function moreSays(searching) { moreText.textContent = searching ? 'Not here? The full list has more games.' : 'There’s more: daily puzzles, word games and number games.'; }
  function show(id) { moreSays(false); open = id; hits = []; x.hidden = true; msg.hidden = true; found.textContent = ''; found.classList.add('pg-off'); groupsShown(id); }
  function run() {
    var text = q.value.trim(); if (!GameFind.norm(text)) { show(open); x.hidden = !q.value; return; }
    var r = GameFind.search(index, text), n; hits = r.hits; n = hits.length; x.hidden = false;
    groupsShown(null); moreSays(true);
    found.textContent = ''; found.classList.toggle('pg-off', !n);
    hits.forEach(function (h) { found.appendChild(h.item.card.cloneNode(true)); });
    msg.textContent = !n ? 'No games on this page match “' + text + '”.'
      : (r.fixed ? 'Showing results for “' + r.fixed + '”. ' : r.loose ? 'No game has all of those words. The closest: ' : '') + (n === 1 ? '1 game.' : n + ' games.');
    msg.hidden = false;
  }
  function clear() { q.value = ''; run(); }

  q.addEventListener('input', run);
  q.addEventListener('keydown', function (e) {
    if (e.isComposing) return;
    if (e.key === 'Enter' && hits.length) { e.preventDefault(); location.href = hits[0].item.card.href; }
    else if (e.key === 'Escape') { if (q.value) { e.preventDefault(); clear(); } else q.blur(); }
  });
  x.addEventListener('click', function () { clear(); q.focus(); });
  document.addEventListener('keydown', function (e) {
    if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable) return;
    e.preventDefault(); q.focus(); q.select();
  });

  function fromAddress() { var id = location.hash.slice(1); q.value = ''; show(groups.some(function (g) { return g.id === id; }) ? id : ''); }
  addEventListener('hashchange', fromAddress);
  fromAddress();
  if (open) host.scrollIntoView({ block: 'start' });   // opened from a game page's type link: start at the games
})();
