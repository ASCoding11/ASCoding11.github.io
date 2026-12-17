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
 * Swiping: on a touch screen, a sideways swipe on the open tab's content goes to the tab next to it, like pages side
 * by side. The content follows the finger and the next tab's content slides in right beside it, from wherever you've
 * scrolled to (its top lines up just under the bar), so you can stop halfway and see both; the bubble slides between
 * the two tabs as you go and the bar scrolls along with it. Let go past a fifth of the way (or with a quick flick) and
 * the next tab opens exactly where its copy was, otherwise both spring back. The tabs next to the open one fetch their
 * first pictures in idle moments, so they're ready. Touches are pointer events with touch-action: pan-y on the tab
 * panels and no listener that can cancel, so scrolling up and down never waits for this script.
 * A sideways two-finger swipe on a trackpad does the same. Swipes that start on something that scrolls sideways by
 * itself, a text box, a slider, a canvas or anything marked data-no-swipe are left alone, and nothing happens while
 * the game search (gamesearch.js) has text in it, because then every tab's games show at once.
 *   swipe  false: no swiping
 *   panels function (): the elements that are the open tab's content (by default the open tab's aria-controls panel)
 *   peek   function (id): a copy (not in the page) of tab id's content, shown beside the open tab while you swipe
 *          (by default a copy of its aria-controls panel). tabs.js puts it in a fixed box (.gs-ghost) on <body>, inside
 *          copies of its panel's parents so the page's styles apply, and hides it from screen readers and taps.
 * kit.css keeps the bar stuck to the top of the window while you scroll down a long tab (.gs-nav is sticky), so the
 * bar is always there to see and use; picking a tab while scrolled down puts the new tab's top just under the bar.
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

    function slide() { if (!drag || !drag.on) bubble(cur, cur, 0); }   // (drag: the swipe below, while a finger is on it)
    // the bubble f of the way from tab a to tab b (0: on a, 1: on b); slide() puts it on the open tab
    function bubble(a, b, f) {
      if (!a || !a.offsetWidth || !b) return;
      function l(p, q) { return p + (q - p) * f; }
      nav.style.setProperty('--bx', l(a.offsetLeft, b.offsetLeft) + 'px'); nav.style.setProperty('--by', l(a.offsetTop, b.offsetTop) + 'px');
      nav.style.setProperty('--bw', l(a.offsetWidth, b.offsetWidth) + 'px'); nav.style.setProperty('--bh', l(a.offsetHeight, b.offsetHeight) + 'px');
    }
    // The bar scrolls sideways when its tabs don't fit (kit.css): keep the open tab in view, and mark which sides
    // have more tabs past the edge (.gs-more-l, .gs-more-r) so kit.css can fade them.
    function edges() {
      var max = nav.scrollWidth - nav.clientWidth;
      nav.classList.toggle('gs-more-l', max > 1 && nav.scrollLeft > 1);
      nav.classList.toggle('gs-more-r', max > 1 && nav.scrollLeft < max - 1);
    }
    // where the bar has to scroll to for tab b to be in view (from scrolled to `from`), or null when it already is
    function revealTo(b, from) {
      if (nav.scrollWidth <= nav.clientWidth + 1) return null;
      var l = b.offsetLeft - 24, r = b.offsetLeft + b.offsetWidth + 24 - nav.clientWidth;
      var to = l < from ? l : r > from ? r : null;
      return to === null ? null : Math.max(0, Math.min(nav.scrollWidth - nav.clientWidth, to));
    }
    function reveal(b) {
      var to = revealTo(b, nav.scrollLeft);
      if (to !== null) { try { nav.scrollTo({ left: to, behavior: still() || !nav.classList.contains('ready') ? 'auto' : 'smooth' }); } catch (e) { nav.scrollLeft = to; } }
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
      // a tab that opens from a swipe is already in place: no entrance animation (kit.css)
      document.documentElement.classList.toggle('gs-swiped', !!o.swipe);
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
        else toTop();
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

    // ---------------- Swiping between tabs ----------------
    // Like pages side by side: the open tab's content follows the finger, and a copy of the next tab's content (a
    // "ghost", drawn over the page from wherever you've scrolled to) slides in beside it. When the swipe completes,
    // the real tab opens exactly where its copy was and the copy goes. Touches use pointer events with
    // touch-action: pan-y on the tab panels, so the browser keeps scrolling up and down on its own without waiting for
    // this script (a touchmove listener that can cancel would make every scroll on the page wait for it).
    var W = 0, drag = null, settle = null, noClick = 0, quiet = 0, ghosts = [];
    function contentOf(b) { return b && document.getElementById(b.getAttribute('aria-controls') || ''); }
    function panels() {
      var a = opts.panels ? opts.panels() : [contentOf(cur)];
      return Array.prototype.filter.call(a || [], function (p) { return p && p.getClientRects().length; });
    }
    function searching() {
      var q = document.querySelector('.gsearch input');
      return !!(q && q.value.trim());
    }
    // Just under the bar where it sticks (its sticky top + its height + its margin). Not where the bar is right now: a
    // long tab swapped for a short one can leave the bar's own section, and so the bar, above the window for a moment.
    function underBar() {
      var cs = getComputedStyle(nav), t = parseFloat(cs.top);
      return (isNaN(t) ? 0 : t) + nav.offsetHeight + (parseFloat(cs.marginBottom) || 16);
    }
    // where a tab's content starts on screen once it opens: where the open one starts, or just under the stuck bar
    function topFor(ps) {
      var t = ps.length ? ps[0].getBoundingClientRect().top : 0;
      return Math.max(t, underBar());
    }
    // The bar is sticky (kit.css): while it is stuck to the top with the window scrolled down into the open tab,
    // scroll so the new tab's content starts just under the bar.
    function toTop() {
      var ps = panels(); if (!ps.length) return;
      var top = ps[0].getBoundingClientRect().top, under = underBar();
      if (top < under - 1) scrollBy(0, top - under);
    }
    // a swipe that starts on any of these is theirs, not the tabs'
    function theirs(t, stop) {
      for (var e = t; e && e !== stop && e.nodeType === 1; e = e.parentNode) {
        var tag = e.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'CANVAS' || tag === 'VIDEO' || e.isContentEditable || e.hasAttribute('data-no-swipe')) return true;
        if (e.scrollWidth > e.clientWidth + 2) { var ox = getComputedStyle(e).overflowX; if (ox === 'auto' || ox === 'scroll') return true; }
      }
      return false;
    }
    function insidePanel(t) {
      var ps = panels();
      for (var i = 0; i < ps.length; i++) if (ps[i].contains(t)) return ps[i];
      return null;
    }
    function neighbour(d) { var i = btns.indexOf(cur) + d; return i >= 0 && i < btns.length ? btns[i] : null; }
    function tx(el, x) { el.style.transform = x ? 'translate3d(' + x + 'px,0,0)' : ''; }

    // A copy of tab b's content (opts.peek's, or its panel's), in a fixed box over the page that starts at `top` and
    // runs to the bottom of the window. It's added to <body>, away from what Edit layout and the search watch, and sits
    // inside copies of its panel's parents (same tags and classes, nothing else), so the page's styles (.br-games .gc,
    // .wrap) dress it exactly like the real thing.
    // The copy is built ahead, in idle moments, for the tabs next to the open one (ready), so a swipe only has to put
    // it on the page; one built at the moment a finger starts moving could stall that first move on a slow phone.
    var ready = {};
    function build(b) {
      var src = contentOf(b); if (!src) return null;
      var c = opts.peek ? opts.peek(idOf(b)) : src.cloneNode(true);
      if (!c) return null;
      c.removeAttribute('id'); c.hidden = false; c.classList.remove('is-off'); c.style.transform = ''; c.style.willChange = ''; c.style.touchAction = '';
      var inner = c, root = c;
      for (var p = src.parentNode; p && p !== document.body && p.nodeType === 1; p = p.parentNode) {
        var s = document.createElement(p.tagName);
        if (p.className && typeof p.className === 'string') s.className = p.className;
        s.appendChild(root); root = s;
      }
      root.className = (root.className ? root.className + ' ' : '') + 'gs-ghost';
      root.setAttribute('aria-hidden', 'true'); root.inert = true;
      root.style.cssText = 'position:fixed;left:0;top:0;width:100%;margin:0;overflow:hidden;pointer-events:none;z-index:7;background:var(--ground);will-change:transform;contain:layout paint;visibility:hidden';
      return { root: root, inner: inner };
    }
    function makeGhost(b, top) {
      var id = idOf(b), made = ready[id] || build(b); delete ready[id];
      if (!made) return null;
      var root = made.root, inner = made.inner;
      document.body.appendChild(root);
      // measured where it lies untransformed, then lined up with the open tab: same left edge, its top at `top`
      var rr = root.getBoundingClientRect(), cr = inner.getBoundingClientRect();
      var ref = panels()[0], left = ref ? ref.getBoundingClientRect().left - (parseFloat(ref.style.transform.replace(/^translate3d\(/, '')) || 0) : cr.left;
      var y = top - (cr.top - rr.top);
      root.style.top = y + 'px'; root.style.left = (left - cr.left) + 'px';
      root.style.height = Math.max(0, innerHeight - y) + 'px';
      tx(root, -2 * W); root.style.visibility = '';
      ghosts.push(root);
      return root;
    }
    function dropGhosts(but) {
      ghosts = ghosts.filter(function (g) { if (g === but) return true; if (g.parentNode) g.parentNode.removeChild(g); return false; });
    }
    // Pictures for the tabs next to the open one, fetched while nothing else is happening, so they're ready when you
    // swipe or tap across (the page's own pictures only load once their tab shows).
    function preload() {
      if (drag || settle) return;
      // copies only for these two, built afresh after each pick (a tab's games can change while it's closed)
      var keep = {}; [neighbour(-1), neighbour(1)].forEach(function (b) { if (b) keep[idOf(b)] = 1; });
      Object.keys(ready).forEach(function (k) { if (!keep[k]) delete ready[k]; });
      Object.keys(keep).forEach(function (k) { if (!ready[k]) ready[k] = build(byId(k)); });
      [neighbour(-1), neighbour(1)].forEach(function (b) {
        var src = contentOf(b); if (!src || src.__pre === idOf(b)) return;
        src.__pre = idOf(b);
        var id = idOf(b), list = src.querySelector('[data-mode]') ? src.querySelectorAll('[data-mode="' + id + '"] img') : src.querySelectorAll('img');
        Array.prototype.slice.call(list, 0, 8).forEach(function (im) {
          if (im.complete && im.naturalWidth) return;
          var p = new Image();
          var sz = (im.getAttribute('sizes') || '').replace(/^\s*auto\s*,?\s*/, '');
          if (im.getAttribute('srcset')) { if (sz) p.sizes = sz; p.srcset = im.getAttribute('srcset'); }
          p.src = im.currentSrc || im.getAttribute('src') || '';
        });
      });
    }
    function later(fn) { if (window.requestIdleCallback) requestIdleCallback(fn, { timeout: 1500 }); else setTimeout(fn, 400); }

    function begin() {
      endSettle();
      dropGhosts();
      drag.on = true; drag.ps = panels(); W = innerWidth;
      drag.geo = btns.map(function (b) { return [b.offsetLeft, b.offsetTop, b.offsetWidth, b.offsetHeight]; });
      drag.i = btns.indexOf(cur); drag.prev = neighbour(-1); drag.next = neighbour(1); drag.sl = nav.scrollLeft;
      drag.to = { prev: drag.prev && revealTo(drag.prev, drag.sl), next: drag.next && revealTo(drag.next, drag.sl) };
      drag.top = topFor(drag.ps); drag.g = {};
      // the open tab's CSS entrance animation (fill-mode both) would hold it still over the swipe's transform: cancel it
      drag.ps.forEach(function (p) {
        p.style.willChange = 'transform';
        if (p.getAnimations) p.getAnimations().forEach(function (a) { if (window.CSSAnimation && a instanceof CSSAnimation) a.cancel(); });
      });
      nav.classList.add('gs-drag');
    }
    function geoBubble(j, f) {   // the bubble f of the way from the open tab to tab j, from sizes measured once
      var a = drag.geo[drag.i], b = drag.geo[j]; if (!a || !b) return;
      function l(k) { return a[k] + (b[k] - a[k]) * f; }
      nav.style.setProperty('--bx', l(0) + 'px'); nav.style.setProperty('--by', l(1) + 'px');
      nav.style.setProperty('--bw', l(2) + 'px'); nav.style.setProperty('--bh', l(3) + 'px');
    }
    // dx: how far the content has been pulled (negative: to the left, toward the next tab)
    function move(dx) {
      drag.dx = dx;
      var side = dx < 0 ? 'next' : 'prev', nb = drag[side], f = Math.min(1, Math.abs(dx) / W);
      var other = drag.g[side === 'next' ? 'prev' : 'next']; if (other) tx(other, -2 * W);
      if (!nb) {   // no tab that way: a little give
        drag.ps.forEach(function (p) { tx(p, dx / (2.5 + Math.abs(dx) / 60)); });
        geoBubble(drag.i, 0); return;
      }
      drag.ps.forEach(function (p) { tx(p, dx); });
      var g = drag.g[side] || (drag.g[side] = makeGhost(nb, drag.top));
      if (g) tx(g, dx + (dx < 0 ? W : -W));
      geoBubble(btns.indexOf(nb), f);
      var to = drag.to[side];
      if (to !== null && to !== undefined) nav.scrollLeft = drag.sl + (to - drag.sl) * f;
    }
    function animate(el, from, to, ms) {
      if (!el.animate || ms <= 0) { tx(el, to); return null; }
      tx(el, to);
      return el.animate([{ transform: 'translate3d(' + from + 'px,0,0)' }, { transform: 'translate3d(' + to + 'px,0,0)' }], { duration: ms, easing: 'cubic-bezier(.22,.8,.3,1)' });
    }
    function endSettle() { if (settle) { var s = settle; settle = null; s(); } }
    function finish(v) {
      var d = drag; drag = null; if (!d || !d.on) return;
      noClick = performance.now() + 350;
      var dx = d.dx || 0, side = dx < 0 ? 'next' : 'prev', nb = d[side], s = dx < 0 ? -1 : 1, g = d.g[side];
      var go = !!(nb && g && (Math.abs(dx) > W * 0.22 || (Math.abs(dx) > 24 && v * s > 0.3)));
      var end = go ? s * W : 0, left = Math.abs(end - dx);
      var ms = still() ? 0 : Math.round(Math.max(140, Math.min(320, left / Math.max(Math.abs(v), 1.4))));
      nav.classList.remove('gs-drag');
      if (go) bubble(nb, nb, 0); else slide();
      if (!go) { try { nav.scrollTo({ left: d.sl, behavior: 'smooth' }); } catch (e) { nav.scrollLeft = d.sl; } }
      var anims = [], from = nb ? dx : dx / (2.5 + Math.abs(dx) / 60);
      d.ps.forEach(function (p) { anims.push(animate(p, from, end, ms)); });
      if (g) anims.push(animate(g, dx + (dx < 0 ? W : -W), end + (dx < 0 ? W : -W), ms));
      var done = false;
      function after() {
        if (done) return; done = true; settle = null;
        anims.forEach(function (a) { if (a) try { a.cancel(); } catch (e) {} });
        d.ps.forEach(function (p) { tx(p, 0); p.style.willChange = ''; });
        if (!go) { dropGhosts(); later(preload); return; }
        // the real tab opens under its copy, then the copy goes a moment later (its pictures are already loaded)
        pick(nb, { swipe: true });
        toTop();
        dropGhosts(g);
        requestAnimationFrame(function () { requestAnimationFrame(function () { setTimeout(function () { if (!settle && !drag) dropGhosts(); }, 60); }); });
      }
      settle = after;
      if (ms <= 0) after(); else setTimeout(after, ms);
    }

    if (opts.swipe !== false && window.PointerEvent) {
      // the panels keep vertical scrolling and pinch-zoom for the browser, and give sideways moves to this script
      btns.forEach(function (b) { var p = contentOf(b); if (p) p.style.touchAction = 'pan-y pinch-zoom'; });
      document.documentElement.classList.add('gs-pager');
      document.addEventListener('pointerdown', function (e) {
        if (e.pointerType === 'mouse' || !e.isPrimary) return;
        if (drag && drag.on) return;
        drag = null;
        if (!nav.offsetWidth || searching()) return;
        var inside = insidePanel(e.target);
        if (!inside || theirs(e.target, inside)) return;
        if (e.clientX < 14 || e.clientX > innerWidth - 14) return;   // the screen's edge is the browser's (Back)
        drag = { id: e.pointerId, on: false, x0: e.clientX, y0: e.clientY, hist: [] };
      }, { passive: true });
      document.addEventListener('pointermove', function (e) {
        if (!drag || drag.wheel || e.pointerId !== drag.id) return;
        var dx = e.clientX - drag.x0, dy = e.clientY - drag.y0;
        if (!drag.on) {
          if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
          if (Math.abs(dx) <= Math.abs(dy)) { drag = null; return; }   // a scroll: the browser's
          drag.x = e.clientX; begin();
        }
        var now = performance.now();
        drag.hist.push([now, e.clientX]); while (drag.hist.length > 2 && now - drag.hist[0][0] > 90) drag.hist.shift();
        move(e.clientX - drag.x);
      }, { passive: true });
      function release(e) {
        if (!drag || drag.wheel || e.pointerId !== drag.id) return;
        if (!drag.on) { drag = null; return; }
        var h = drag.hist, a = h[0], b = h[h.length - 1], dt = b ? b[0] - a[0] : 0;
        finish(e.type === 'pointerup' && dt > 0 && performance.now() - b[0] < 80 ? (b[1] - a[1]) / dt : 0);
      }
      document.addEventListener('pointerup', release, { passive: true });
      document.addEventListener('pointercancel', release, { passive: true });
      // a tap that ends a swipe isn't a click on the card under it
      document.addEventListener('click', function (e) { if (performance.now() < noClick) { e.preventDefault(); e.stopPropagation(); } }, true);

      // a trackpad's sideways two-finger swipe: the content follows, and the tab turns once the fingers stop. The
      // listener is passive (it never holds up scrolling); kit.css's overscroll-behavior-x stops the browser's own
      // Back and Forward swipe on these pages.
      var wt = 0;
      document.addEventListener('wheel', function (e) {
        if (e.ctrlKey || Math.abs(e.deltaX) <= Math.abs(e.deltaY) * 1.2) return;
        if (drag && !drag.wheel) return;
        if (!drag) {
          // the trackpad keeps sending a swipe's tail for a while after the fingers lift: it doesn't turn another page
          var now = performance.now();
          if (settle || now < quiet) { quiet = Math.max(quiet, now + 200); return; }
          if (Math.abs(e.deltaX) < 4 || !nav.offsetWidth || searching()) return;
          var inside = insidePanel(e.target);
          if (!inside || theirs(e.target, inside)) return;
          drag = { on: false, wheel: true, acc: 0, hist: [] };
          begin();
        }
        var d = e.deltaX * (e.deltaMode === 1 ? 16 : 1);
        drag.acc = Math.max(-W, Math.min(W, drag.acc - d));
        move(drag.acc);
        clearTimeout(wt);
        wt = setTimeout(function () {
          if (!drag || !drag.wheel) return;
          var a = Math.abs(drag.acc);
          // a trackpad swipe is short: an eighth of the way is enough
          if (a > W * 0.12 && a <= W * 0.22) drag.dx = (drag.acc < 0 ? -1 : 1) * (W * 0.23);
          quiet = performance.now() + 450;
          finish(0);
        }, 140);
      }, { passive: true });
      nav.addEventListener('brtabs:change', function () { ready = {}; later(preload); });
      later(preload);
    }
    // .gs-stuck while the bar is stuck to the top of the window (kit.css)
    var sq = 0, stickTop = NaN;
    function stuck() {
      sq = 0;
      if (isNaN(stickTop)) stickTop = parseFloat(getComputedStyle(nav).top);
      var top = stickTop, r = nav.getBoundingClientRect();
      nav.classList.toggle('gs-stuck', !isNaN(top) && scrollY > 0 && r.height > 0 && Math.abs(r.top - top) < 1.5);
    }
    addEventListener('scroll', function () { if (!sq) sq = requestAnimationFrame(stuck); }, { passive: true });
    nav.addEventListener('scroll', edges, { passive: true });
    // a mouse wheel over a bar that scrolls moves it sideways, until it reaches the end (then the page scrolls)
    nav.addEventListener('wheel', function (e) {
      if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      var max = nav.scrollWidth - nav.clientWidth; if (max <= 1) return;
      var d = e.deltaY * (e.deltaMode === 1 ? 16 : 1);
      if ((d < 0 && nav.scrollLeft <= 0) || (d > 0 && nav.scrollLeft >= max - 1)) return;
      e.preventDefault(); nav.scrollLeft += d;
    }, { passive: false });
    addEventListener('resize', function () { stickTop = NaN; slide(); edges(); });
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
