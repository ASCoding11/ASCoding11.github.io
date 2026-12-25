/*
 * Favorites (Back Room page and the home page's copy of it). Every game card (article.gc with a picture) gets a small
 * star in its top corner, next to the "more" button: tap it to make the game a favorite, tap again to take it off.
 * Favorites show in their own tab, Favorites, the first in the bar of game types: the page's markup has its tab
 * (data-go="gs-favs") and its section (section.gs.gs-favs, with an empty .gc-grid), and this fills the grid with copies
 * of the favorite games' cards, in the order they were starred. layout.js runs the tabs and counts the cards, and
 * opens Favorites first whenever there are any (otherwise the first game type). The phone page (m/) has its own
 * Favorites tab, in its own script, reading and writing the same list.
 *
 * STORAGE. localStorage `br:favs`: a JSON array of game folders ("slipstream", "hype-cycle-exchange"), the same key the
 * phone page uses, and in account-nudge.js's KEYS so a Google account carries it to the player's other devices.
 * window.BackRoomFavs = { KEY, list(), has(id), toggle(id) }; a `backroom:favs` event on document after a change.
 * Nothing is sent anywhere except through account-nudge.js's account save.
 */
(function () {
  'use strict';
  if (window.BackRoomFavs) return;
  var KEY = 'br:favs', ID_RE = /^[a-z0-9-]{1,48}$/;
  var doc = document;
  var T = function (s, v) { return window.BackRoomLang ? BackRoomLang.t(s, v) : String(s).replace(/\{(\w+)\}/g, function (m, k) { return v && v[k] != null ? v[k] : m; }); };
  if (window.BackRoomLang) BackRoomLang.add({
    'Favorites': 'Favoritos', 'Your favorite games, a tap away.': 'Tus juegos favoritos, a un toque.',
    'Tap the ☆ on any game to keep it here.': 'Toca la ☆ de cualquier juego para guardarlo aquí.',
    'Add {n} to Favorites': 'Agregar {n} a Favoritos', 'Remove {n} from Favorites': 'Quitar {n} de Favoritos'
  });

  function read() {
    var a = [];
    var raw = null;
    try { raw = localStorage.getItem(KEY); a = JSON.parse(raw || '[]'); }
    catch (e) { a = []; if (raw) try { localStorage.setItem(KEY + ':unread', raw); } catch (e2) {} }   // damaged: keep a copy before the next star replaces it
    if (!Array.isArray(a)) a = [];
    var out = [];
    a.forEach(function (id) { if (typeof id === 'string' && ID_RE.test(id) && out.indexOf(id) < 0) out.push(id); });
    return out.slice(0, 100);
  }
  function write(a) { try { localStorage.setItem(KEY, JSON.stringify(a)); } catch (e) {} }
  function has(id) { return read().indexOf(id) >= 0; }
  function toggle(id) {
    if (!ID_RE.test(id || '')) return false;
    var a = read(), i = a.indexOf(id), on = i < 0;
    if (on) a.push(id); else a.splice(i, 1);
    write(a);
    render();
    try { doc.dispatchEvent(new CustomEvent('backroom:favs', { detail: { id: id, on: on, list: a.slice() } })); } catch (e) {}
    return on;
  }

  // A card's game: the folder its picture links to (like layout.js's cardKey).
  function keyOf(card) {
    var a = card.querySelector('a.shot[href]') || card.querySelector('.actions a[href]');
    var m = a && /\/([a-z0-9-]+)\/?(?:[?#].*)?$/.exec(a.getAttribute('href'));
    return m ? m[1] : '';
  }
  function nameOf(card) { var h = card.querySelector('.body > h3'); return h ? h.textContent.trim() : ''; }

  var STAR = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M12 2.8l2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3-4.6-4.4 6.3-.9z"/></svg>';
  function setStar(b, on) {
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
    b.classList.toggle('on', on);
    var n = b.getAttribute('data-name') || '';
    var label = on ? T('Remove {n} from Favorites', { n: n }) : T('Add {n} to Favorites', { n: n });
    b.setAttribute('aria-label', label); b.title = label;
  }
  function addStar(card) {
    var id = keyOf(card); if (!id || !card.querySelector('a.shot')) return;
    var b = card.querySelector(':scope > .gc-fav');
    if (!b) {
      b = doc.createElement('button'); b.type = 'button'; b.className = 'gc-fav';
      b.setAttribute('data-fav', id); b.setAttribute('data-name', nameOf(card)); b.setAttribute('data-noi18n', '');
      b.innerHTML = STAR;
      card.appendChild(b);
    }
    setStar(b, has(id));
  }

  var CSS =
    '.br-games .gc .gc-fav{position:absolute;top:10px;right:46px;z-index:4;display:grid;place-items:center;width:30px;height:30px;padding:0;border-radius:50%;' +
      'border:1px solid rgba(255,255,255,.16);background:rgba(8,9,11,.58);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);color:#FFFFFF;cursor:pointer;' +
      'transition:transform .15s,background-color .2s,color .2s}' +
    '.br-games .gc .gc-fav svg{fill:none;stroke:currentColor;stroke-width:2;stroke-linejoin:round}' +
    '.br-games .gc .gc-fav.on{color:#FFC93C}' +
    '.br-games .gc .gc-fav.on svg{fill:currentColor}' +
    '.br-games .gc .gc-fav:hover{background:rgba(8,9,11,.78)}' +
    '.br-games .gc .gc-fav:active{transform:scale(.88)}' +
    '.br-games .gc .gc-fav:focus-visible{outline:2px solid var(--br-b-t,#FFB066);outline-offset:2px}' +
    '.br-games .gc .gc-fav.pop svg{animation:gc-fav-pop .35s cubic-bezier(.3,1.5,.5,1)}' +
    '@keyframes gc-fav-pop{0%{transform:scale(.6)}100%{transform:scale(1)}}' +
    '.br-games .gc .gc-genre{max-width:calc(100% - 94px)}' +
    // every tab (--gs-n on the bar, thirteen of them): no counts, and close enough together to fit a laptop without scrolling
    '@media (min-width:561px){.br-games .gs-nav:has(.gs-favs){grid-template-columns:repeat(var(--gs-n,7),auto);justify-content:space-between}' +
      '.br-games .gs-nav:has(.gs-favs) .gs-nb small{display:none}' +
      '.br-games .gs-nav:has(.gs-favs) .gs-nb{padding:0 8px;gap:6px;font-size:15px}}' +
    // a smaller window: the names without their icons, so every tab still shows
    '@media (min-width:561px) and (max-width:1240px){.br-games .gs-nav:has(.gs-favs) .gs-nb svg{display:none}}' +
    '@media (min-width:561px) and (max-width:860px){.br-games .gs-nav:has(.gs-favs) .gs-nb{padding:0 4px;font-size:14px}}' +
    // a wide card has its picture on the left: the star sits by the "i", at the picture's top right (like games.css)
    '@media (min-width:960px), (min-width:561px) and (max-width:879px){.br-games .gc-grid:not([data-ev]) > .gc.wide .gc-fav{right:auto;left:calc(56% - 78px)}}' +
    '@media (min-width:561px){.br-games .gc-grid[data-ev] > .gc[data-ev-w] .gc-fav{right:auto;left:calc(56% - 78px)}}' +
    // while a card's info is open it covers the card: the star waits under it
    '.br-games .gc:has(.gc-more[open]) .gc-fav{display:none}' +
    '@media (max-width:560px){.br-games .gc .gc-fav{top:6px;right:38px;width:26px;height:26px}.br-games .gc .gc-fav svg{width:14px;height:14px}.br-games .gc .gc-genre{max-width:calc(100% - 78px)}}' +
    '.gs-favs .fav-empty{margin:0;padding:22px 18px;border:1px dashed var(--ink-3);border-radius:18px;color:var(--ink-2);font-size:15px;line-height:1.45;text-align:center}' +
    '.gs-favs .fav-empty[hidden]{display:none}' +
    // the search looks through the game types themselves, so the copies here stay out of it
    '.br-games:has(.gsearch input:not(:placeholder-shown)) .gs.gs-favs{display:none!important}' +
    '@media (prefers-reduced-motion: reduce){.br-games .gc .gc-fav{transition:none}.br-games .gc .gc-fav.pop svg{animation:none}}';

  var games, sec, grid, empty;
  function originals() {
    var out = {};
    games.querySelectorAll('section.gs:not(.gs-favs) article.gc').forEach(function (c) { var id = keyOf(c); if (id && !out[id]) out[id] = c; });
    return out;
  }
  // A copy of a card. Not cloneNode: a cloned picture gets its src before its loading="lazy", so the browser fetched
  // the big copy of every card's picture at once, even with the tab closed. Read as HTML, it waits until it's shown.
  function copyOf(card) { var t = doc.createElement('template'); t.innerHTML = card.outerHTML; return t.content.firstElementChild; }
  function render() {
    if (!games) return;
    var list = read();
    games.querySelectorAll('.gc-fav[data-fav]').forEach(function (b) { setStar(b, list.indexOf(b.getAttribute('data-fav')) >= 0); });
    if (!grid) return;
    var src = originals(), want = list.filter(function (id) { return src[id]; });
    var now = Array.prototype.map.call(grid.querySelectorAll(':scope > article.gc'), function (c) { return c.getAttribute('data-fav-of'); });
    if (now.join(',') !== want.join(',')) {
      var keep = {};
      grid.querySelectorAll(':scope > article.gc').forEach(function (c) { keep[c.getAttribute('data-fav-of')] = c; });
      var frag = doc.createDocumentFragment();
      want.forEach(function (id) {
        var c = keep[id];
        if (!c) {
          c = copyOf(src[id]);
          c.setAttribute('data-fav-of', id);
          c.classList.remove('gs-hide');
          var d = c.querySelector('details[open]'); if (d) d.open = false;
          addStar(c);
        }
        frag.appendChild(c);
      });
      grid.textContent = '';
      grid.appendChild(frag);
    }
    if (empty) empty.hidden = want.length > 0;
  }

  function init() {
    games = doc.querySelector('section.br-games');
    if (!games) return;
    if (!doc.getElementById('gc-fav-css')) { var st = doc.createElement('style'); st.id = 'gc-fav-css'; st.textContent = CSS; doc.head.appendChild(st); }
    sec = games.querySelector('section.gs-favs');
    grid = sec && sec.querySelector('.gc-grid');
    if (sec && !sec.querySelector('.fav-empty')) {
      empty = doc.createElement('p'); empty.className = 'fav-empty'; empty.textContent = 'Tap the ☆ on any game to keep it here.';
      sec.insertBefore(empty, grid);
    } else if (sec) empty = sec.querySelector('.fav-empty');
    games.querySelectorAll('section.gs:not(.gs-favs) article.gc').forEach(addStar);
    render();
    games.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('.gc-fav[data-fav]'); if (!b || !games.contains(b)) return;
      e.preventDefault(); e.stopPropagation();
      var on = toggle(b.getAttribute('data-fav'));
      // the star that was pressed (the one in Favorites may have just gone): a small pop on the ones still there
      games.querySelectorAll('.gc-fav[data-fav="' + b.getAttribute('data-fav') + '"]').forEach(function (x) {
        if (!on) return; x.classList.remove('pop'); void x.offsetWidth; x.classList.add('pop');
      });
    });
    // another tab, or the account save bringing favorites from another device
    addEventListener('storage', function (e) { if (e.key === KEY) render(); });
    // the Spanish labels follow the language switch
    doc.addEventListener('backroom:lang', function () { render(); });
  }

  window.BackRoomFavs = { KEY: KEY, list: read, has: has, toggle: toggle };
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init); else init();
})();
