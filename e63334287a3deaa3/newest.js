/*
 * New (Back Room page, the home page's copy of it, and the phone page): a tab with the ten most recently released
 * games, newest first. It works it out by itself from What's new (news.js), so it stays right as games are added:
 *
 *   1. news.js's entries (window.BackRoomNews.entries, newest first) with kind 'game', a game launch each;
 *   2. each game the entry names in `games`, by its folder (news.js's own rule: 'Name:folder', or the name in lower
 *      case with dashes), so a game renamed on its card later still matches; then by the name on a card; and only
 *      then by its picture in the entry's img ('m/thumbs/<folder>.jpg'), when the entry has one picture per game
 *      (an entry's pictures aren't always its new games, so they come last);
 *   3. games with no card on the page (archived, daily puzzles, previews) are skipped, and each game counts once.
 *
 * The page's markup has the tab (data-go="gs-new", right after Favorites) and its section (section.gs.gs-new, with
 * an empty .gc-grid); this fills the grid with copies of the games' cards, like favorites.js does for Favorites, so
 * their stars, "i" and Play buttons (with data-invite) work exactly as in the games' own sections. layout.js runs
 * the tabs, counts the cards and remembers the tab (#tab=new opens it); the game search leaves the copies out.
 * The phone page builds its own New tab in its inline script and asks this file which games to put in it: it calls
 * BackRoomNewest.pick(find, byName) once a `backroom:newest` event (on document) says What's new is in.
 *
 * window.BackRoomNewest = { N, ready, pick(find, byName) }: find(folder) and byName(name) return the key of the game
 * on that page, or ''. Nothing is stored and nothing is sent anywhere.
 */
(function () {
  'use strict';
  if (window.BackRoomNewest) return;
  var N = 10, doc = document, ID_RE = /^[a-z0-9-]{1,48}$/;
  var API = window.BackRoomNewest = { N: N, ready: false, pick: pick };

  function slug(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''); }
  // a folder from an entry's picture: m/thumbs/<folder>.jpg or <folder>/preview.jpg
  function imgDir(p) {
    var m = /(?:^|\/)thumbs\/([a-z0-9-]+)\.[a-z]+$/i.exec(p || '') || /^\/?(?:e63334287a3deaa3\/)?([a-z0-9-]+)\/preview[\w.-]*$/i.exec(p || '');
    return m ? m[1].toLowerCase() : '';
  }

  // The keys of the N newest games on the page, newest first.
  function pick(find, byName) {
    var out = [], seen = {};
    var news = window.BackRoomNews && BackRoomNews.entries;
    if (!Array.isArray(news)) return out;
    function take(k) { if (k && !seen[k]) { seen[k] = 1; out.push(k); return true; } return false; }
    for (var i = 0; i < news.length && out.length < N; i++) {
      var e = news[i];
      if (!e || e.kind !== 'game' || !Array.isArray(e.games)) continue;
      // the entry's pictures, when there's one per game (in the same order): a game that matched neither way
      // (renamed, no folder given) is the game in its picture. Otherwise they're not used, since an entry's pictures
      // can show other games too.
      var dirs = Array.isArray(e.dirs) ? e.dirs : [], imgs = Array.isArray(e.img) ? e.img : [];
      e.games.forEach(function (n, j) {
        var d = dirs[j] || slug(n);
        take((ID_RE.test(d) && find(d)) || (byName && byName(String(n))) || (imgs.length === e.games.length && find(imgDir(imgs[j]))) || '');
      });
    }
    return out.slice(0, N);
  }

  // Calls fn once What's new (news.js) has its entries (it loads after this file in the home page's copy), and the
  // stars (favorites.js) are on the cards to copy, where the page has Favorites.
  function whenNews(fn) {
    var n = 0;
    (function wait() {
      if (window.BackRoomNews && Array.isArray(BackRoomNews.entries) && (!sec || !games.querySelector('section.gs-favs') || window.BackRoomFavs)) { fn(); return; }
      if (n++ < 150) setTimeout(wait, 100); else fn();   // no What's new after 15 s: the tab says so instead of staying blank
    })();
  }

  var CSS =
    '.br-games .gs-new{--gs-c:var(--br-a);--gs-ink:var(--br-a-ink);--gs-t:var(--br-a-t)}' +
    '.gs-new .new-empty{margin:0;padding:22px 18px;border:1px dashed var(--ink-3);border-radius:18px;color:var(--ink-2);font-size:15px;line-height:1.45;text-align:center}' +
    '.gs-new .new-empty[hidden]{display:none}' +
    // the search looks through the game types themselves, so the copies here stay out of it
    '.br-games:has(.gsearch input:not(:placeholder-shown)) .gs.gs-new{display:none!important}';

  var games, sec, grid, empty, cnt;
  function keyOf(card) {
    var a = card.querySelector('a.shot[href]') || card.querySelector('.actions a[href]');
    var m = a && /\/([a-z0-9-]+)\/?(?:[?#].*)?$/.exec(a.getAttribute('href'));
    return m ? m[1] : '';
  }
  function originals() {
    var out = {};
    games.querySelectorAll('section.gs:not(.gs-favs):not(.gs-new) article.gc').forEach(function (c) {
      var id = keyOf(c); if (id && c.querySelector('a.shot') && !out[id]) out[id] = c;
    });
    return out;
  }
  // A copy of a card. Not cloneNode: a cloned picture gets its src before its loading="lazy", so the browser fetched
  // the big copy of every card's picture at once, even with the tab closed. Read as HTML, it waits until it's shown.
  function copyOf(card) { var t = doc.createElement('template'); t.innerHTML = card.outerHTML; return t.content.firstElementChild; }
  function render() {
    if (!grid) return;
    var src = originals(), names = {};
    Object.keys(src).forEach(function (id) { var h = src[id].querySelector('.body > h3'); if (h) names[h.textContent.trim().toLowerCase()] = id; });
    var want = pick(function (d) { return src[d] ? d : ''; }, function (n) { return names[n.trim().toLowerCase()] || ''; });
    var now = Array.prototype.map.call(grid.querySelectorAll(':scope > article.gc'), function (c) { return c.getAttribute('data-new-of'); });
    if (now.join(',') !== want.join(',')) {
      var frag = doc.createDocumentFragment();
      want.forEach(function (id) {
        var c = copyOf(src[id]);
        c.setAttribute('data-new-of', id);
        c.classList.remove('gs-hide');
        var d = c.querySelector('details[open]'); if (d) d.open = false;
        frag.appendChild(c);
      });
      grid.textContent = '';
      grid.appendChild(frag);
    }
    if (empty) empty.hidden = want.length > 0;
    if (cnt) cnt.textContent = want.length === 1 ? '1 game' : want.length + ' games';
  }

  function init() {
    games = doc.querySelector('section.br-games');
    sec = games && games.querySelector('section.gs-new');
    if (sec) {
      if (!doc.getElementById('gs-new-css')) { var st = doc.createElement('style'); st.id = 'gs-new-css'; st.textContent = CSS; doc.head.appendChild(st); }
      grid = sec.querySelector('.gc-grid');
      cnt = sec.querySelector('.gs-n');
      empty = sec.querySelector('.new-empty');
      if (!empty && grid) {
        empty = doc.createElement('p'); empty.className = 'new-empty'; empty.textContent = 'New games show up here as soon as they come out.'; empty.hidden = true;   // until What's new is in
        sec.insertBefore(empty, grid);
      }
    }
    whenNews(function () {
      API.ready = true;
      render();
      try { doc.dispatchEvent(new CustomEvent('backroom:newest')); } catch (e) {}
    });
  }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init); else init();
})();
