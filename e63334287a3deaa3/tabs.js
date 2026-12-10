/*
 * Back Room tabs: the one bar of tabs the Back Room's pages share, like the three tabs on the home page. The Back Room
 * page (its game types, through layout.js), the phone page (one tab per game type) and the Daily Puzzles page (To play,
 * Done, All) all use it. The look is in kit.css (.gs-nav, .gs-bub, .gs-nb).
 *
 *   <nav class="gs-nav" role="tablist" aria-label="…">
 *     <span class="gs-bub" aria-hidden="true"></span>
 *     <button type="button" role="tab" id="…" data-tab="puzzles" aria-controls="<panel id>" aria-selected="false">…</button>
 *   </nav>
 *   var tabs = BRTabs.init(nav, { key: 'm:tab', hash: true, show: function (id, button) { … } });
 *
 * A tab's id is its data-tab (or its data-go without "gs-", the Back Room's own markup). Options:
 *   key    localStorage key that remembers the open tab between visits (left out: nothing is remembered)
 *   hash   true: #tab=<id> in the address opens that tab (a link straight to it), and picking a tab puts it back in the
 *          address with history.replaceState, so no history entries are added (a page inside a frame, like Daily
 *          Puzzles in the game layer, still closes with one Back). The address is only written while it is empty or
 *          already a #tab= one: invite and other links (#pt-…, #xj-…, #avis-miles) are left alone. Leave it off where
 *          the address isn't the page's own (the home page's copy of the Back Room, whose # is for invites).
 *   def    the tab to start on when nothing is remembered (default: the first)
 *   show   function (id, button): shows that tab's content. Without it each tab's aria-controls panel is shown and
 *          the others get the hidden attribute (a hidden panel's lazy pictures don't load until it opens).
 *   scroll false: never scroll the bar back into view after a pick (by default a pick made with the bar scrolled up
 *          past the top of the window brings the bar and its tab's content back into view)
 * The open tab gets aria-selected="true" and tabindex 0 (the others -1, so Tab goes straight past the bar); Left,
 * Right, Up, Down, Home and End move between tabs and open them. The bubble (.gs-bub) slides to the open tab, and the
 * bar gets data-on="<id>" (for each tab's colour) and data-tone from the open tab's data-tone (a, b or i: kit.css).
 * After every pick the bar fires a `brtabs:change` event ({ id }). init() returns { pick(id, opts), current(), slide() }
 * (also on nav.brTabs); pick(id, { focus, keep, quiet }) opens a tab, keep: true doesn't remember it, quiet: true
 * doesn't write the address.
 * Nothing is sent anywhere; the only thing stored is the key above.
 */
(function () {
  'use strict';
  if (window.BRTabs) return;
  var HASH_RE = /^#tab=([a-z0-9-]{1,40})$/;
  function ls(k, v) {
    try {
      if (v === undefined) return localStorage.getItem(k);
      localStorage.setItem(k, v);
    } catch (e) { return null; }
  }
  function still() { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } }
  function idOf(b) {
    var t = b.getAttribute('data-tab');
    if (t) return t;
    return (b.getAttribute('data-go') || '').replace(/^gs-/, '');
  }

  function init(nav, opts) {
    if (!nav) return null;
    if (nav.brTabs) return nav.brTabs;
    opts = opts || {};
    var btns = Array.prototype.slice.call(nav.querySelectorAll('[role="tab"]'));
    if (!btns.length) return null;
    var bub = nav.querySelector('.gs-bub');
    if (!bub) { bub = document.createElement('span'); bub.className = 'gs-bub'; bub.setAttribute('aria-hidden', 'true'); nav.insertBefore(bub, nav.firstChild); }
    var cur = null;
    function byId(id) { for (var i = 0; i < btns.length; i++) if (idOf(btns[i]) === id) return btns[i]; return null; }

    function slide() {
      var b = cur; if (!b || !b.offsetWidth) return;
      nav.style.setProperty('--bx', b.offsetLeft + 'px'); nav.style.setProperty('--by', b.offsetTop + 'px');
      nav.style.setProperty('--bw', b.offsetWidth + 'px'); nav.style.setProperty('--bh', b.offsetHeight + 'px');
    }
    // The bar scrolls sideways when its tabs don't fit (kit.css): keep the open tab in view, and mark which sides
    // have more tabs past the edge (.gs-more-l, .gs-more-r) so kit.css can fade them.
    function edges() {
      var max = nav.scrollWidth - nav.clientWidth;
      nav.classList.toggle('gs-more-l', max > 1 && nav.scrollLeft > 1);
      nav.classList.toggle('gs-more-r', max > 1 && nav.scrollLeft < max - 1);
    }
    function reveal(b) {
      if (nav.scrollWidth <= nav.clientWidth + 1) return;
      var l = b.offsetLeft - 24, r = b.offsetLeft + b.offsetWidth + 24 - nav.clientWidth;
      var to = l < nav.scrollLeft ? l : r > nav.scrollLeft ? r : null;
      if (to !== null) { try { nav.scrollTo({ left: Math.max(0, to), behavior: still() || !nav.classList.contains('ready') ? 'auto' : 'smooth' }); } catch (e) { nav.scrollLeft = Math.max(0, to); } }
    }
    function writeHash(id) {
      if (!opts.hash) return;
      var h = location.hash;
      if (h && !HASH_RE.test(h)) return;
      if (h === '#tab=' + id) return;
      try { history.replaceState(history.state, '', location.pathname + location.search + '#tab=' + id); } catch (e) {}
    }
    function pick(b, o) {
      o = o || {};
      if (typeof b === 'string') b = byId(b);
      if (!b) return false;
      var was = cur;
      cur = b;
      btns.forEach(function (x) {
        var on = x === b;
        x.setAttribute('aria-selected', on ? 'true' : 'false'); x.tabIndex = on ? 0 : -1;
        if (!opts.show) { var p = document.getElementById(x.getAttribute('aria-controls') || ''); if (p) p.hidden = !on; }
      });
      var id = idOf(b);
      nav.setAttribute('data-on', id);
      var tone = b.getAttribute('data-tone'); if (tone) nav.setAttribute('data-tone', tone); else nav.removeAttribute('data-tone');
      if (opts.show) opts.show(id, b);
      slide();
      if (!o.keep && opts.key) ls(opts.key, id);
      if (!o.quiet) writeHash(id);
      if (o.focus) b.focus({ preventScroll: true });
      reveal(b);
      if (was !== b) { try { nav.dispatchEvent(new CustomEvent('brtabs:change', { detail: { id: id } })); } catch (e) {} }
      return true;
    }

    // The first tab: #tab=<id> in the address, else the one remembered, else def, else the first.
    var m = opts.hash ? HASH_RE.exec(location.hash) : null;
    var first = (m && byId(m[1])) || (opts.key && byId(ls(opts.key) || '')) || (opts.def && byId(opts.def)) || btns[0];
    pick(first, { keep: !m, quiet: true });

    nav.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[role="tab"]'); if (!b || !nav.contains(b)) return;
      e.preventDefault();
      var off = b !== cur;
      pick(b);
      // after a long tab the bar can be scrolled up out of sight: bring it, and the tab's content, back into view
      if (off && opts.scroll !== false) {
        var r = nav.getBoundingClientRect();
        if (r.top < 0) nav.scrollIntoView({ behavior: still() ? 'auto' : 'smooth', block: 'start' });
      }
    });
    nav.addEventListener('keydown', function (e) {
      var i = btns.indexOf(document.activeElement); if (i < 0) return;
      var n = btns.length, k = e.key;
      var j = k === 'ArrowRight' || k === 'ArrowDown' ? (i + 1) % n : k === 'ArrowLeft' || k === 'ArrowUp' ? (i - 1 + n) % n : k === 'Home' ? 0 : k === 'End' ? n - 1 : -1;
      if (j < 0) return;
      e.preventDefault(); pick(btns[j], { focus: true });
    });
    if (opts.hash) addEventListener('hashchange', function () { var h = HASH_RE.exec(location.hash); if (h && byId(h[1])) pick(h[1], { quiet: true }); });
    nav.addEventListener('scroll', edges, { passive: true });
    // a mouse wheel over a bar that scrolls moves it sideways, until it reaches the end (then the page scrolls)
    nav.addEventListener('wheel', function (e) {
      if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      var max = nav.scrollWidth - nav.clientWidth; if (max <= 1) return;
      var d = e.deltaY * (e.deltaMode === 1 ? 16 : 1);
      if ((d < 0 && nav.scrollLeft <= 0) || (d > 0 && nav.scrollLeft >= max - 1)) return;
      e.preventDefault(); nav.scrollLeft += d;
    }, { passive: false });
    addEventListener('resize', function () { slide(); edges(); });
    if (window.ResizeObserver) new ResizeObserver(function () { slide(); edges(); if (cur) reveal(cur); }).observe(nav);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(slide, function () {});
    // the bubble only animates once it is in place, so it doesn't fly in from the left as the page opens
    requestAnimationFrame(function () { requestAnimationFrame(function () { slide(); nav.classList.add('ready'); }); });

    var api = {
      pick: function (id, o) { return pick(id, o); },
      current: function () { return cur ? idOf(cur) : ''; },
      slide: slide
    };
    edges();
    nav.brTabs = api;
    return api;
  }
  window.BRTabs = { init: init };
})();
