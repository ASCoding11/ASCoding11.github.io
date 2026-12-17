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
 * Swiping: on a touch screen, a sideways swipe on the open tab's content goes to the tab next to it, like turning a
 * page. The content follows the finger and the next tab's content slides in right beside it, so you can see both
 * tabs' games at once; the bubble slides between the two tabs as you go and the bar scrolls along with it. Let go past
 * a quarter of the way (or with a quick flick) and the next tab opens where its copy was, otherwise both spring back.
 * A sideways two-finger swipe on a trackpad does the same. Swipes that start on something that scrolls sideways by
 * itself, a text box, a slider, a canvas or anything marked data-no-swipe are left alone, and nothing happens while
 * the game search (gamesearch.js) has text in it, because then every tab's games show at once.
 *   swipe  false: no swiping
 *   panels function (): the elements that are the open tab's content (by default the open tab's aria-controls panel)
 *   peek   function (id): a copy (not in the page) of tab id's content, shown beside the open tab while you swipe
 *          (by default a copy of its aria-controls panel). tabs.js puts it in a .gs-peek box (kit.css) next to the
 *          open tab's first panel, takes the ids out and hides it from screen readers and taps.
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
    var cur = null, drag = null;
    function byId(id) { for (var i = 0; i < btns.length; i++) if (idOf(btns[i]) === id) return btns[i]; return null; }

    function slide() { if (!drag || !drag.on) bubble(cur, cur, 0); }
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
    function panels() {
      var a = opts.panels ? opts.panels() : [document.getElementById((cur && cur.getAttribute('aria-controls')) || '')];
      return Array.prototype.filter.call(a || [], function (p) { return p && p.getClientRects().length; });
    }
    function searching() {
      var q = document.querySelector('.gsearch input');
      return !!(q && q.value.trim());
    }
    // The bar is sticky (kit.css): while it is stuck to the top with the window scrolled down into the open tab,
    // scroll so the new tab's content starts just under the bar.
    function toTop() {
      var ps = panels(); if (!ps.length) return;
      var nr = nav.getBoundingClientRect(), top = ps[0].getBoundingClientRect().top;
      var gap = parseFloat(getComputedStyle(nav).marginBottom) || 16;
      if (top < nr.bottom + gap - 1) scrollBy(0, top - nr.bottom - gap);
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
    function neighbour(d) { var i = btns.indexOf(cur) + d; return i >= 0 && i < btns.length ? btns[i] : null; }
    var anims = [], busy = false, quiet = 0, GAP = 24;
    function stopAnims() { anims.forEach(function (a) { try { a.cancel(); } catch (e) {} }); anims = []; }
    function setMove(ps, x, o) {
      ps.forEach(function (p) { p.style.transform = x ? 'translate3d(' + x + 'px,0,0)' : ''; p.style.opacity = o < 1 ? String(o) : ''; });
    }
    function clip(ps, on) { document.documentElement.classList.toggle('gs-swiping', on); }
    function play(ps, from, to, ms, ease, keep) {
      return Promise.all(ps.map(function (p) {
        if (!p.animate) return Promise.resolve();
        var a = p.animate([from, to], { duration: ms, easing: ease, fill: keep ? 'forwards' : 'none' });
        anims.push(a);
        return new Promise(function (ok) { a.onfinish = a.oncancel = ok; });
      }));
    }
    // The tab next door, seen beside the open one while you swipe (a "peek"): a copy of its content that isn't part of
    // the page (no ids, hidden from screen readers, can't be tapped), laid next to the open tab's content and moved
    // with it, so both tabs' games show at once, like turning a page. When the page turns the real tab takes its place
    // in the same spot and the copy goes. opts.peek(id) can give the copy (an element not in the page); by default it
    // is a copy of that tab's aria-controls panel, shown.
    function peekOf(b) {
      if (!b) return null;
      var node = null;
      try {
        if (opts.peek) node = opts.peek(idOf(b));
        else {
          var p = document.getElementById(b.getAttribute('aria-controls') || '');
          if (p) { node = p.cloneNode(true); node.hidden = false; node.classList.remove('is-off'); }
        }
      } catch (e) { node = null; }
      if (!node || node.nodeType !== 1) return null;
      var g = document.createElement('div');
      g.className = 'gs-peek'; g.setAttribute('aria-hidden', 'true'); g.inert = true;
      g.appendChild(node);
      Array.prototype.forEach.call(g.querySelectorAll('[id],[aria-controls],[aria-labelledby],[role]'), function (e) {
        e.removeAttribute('id'); e.removeAttribute('aria-controls'); e.removeAttribute('aria-labelledby'); e.removeAttribute('role');
      });
      Array.prototype.forEach.call(g.querySelectorAll('[tabindex],a,button,input,select,textarea'), function (e) { e.tabIndex = -1; });
      return g;
    }
    // the peek for this side (-1: the next tab, on the right; 1: the one before, on the left), made the first time
    function peekFor(d, s) {
      var k = s < 0 ? 'next' : 'prev';
      if (k in d.pk) return d.pk[k];
      var g = d.pk[k] = peekOf(d[k]), p = d.ps[0];
      if (!g || !p || !p.parentNode) return (d.pk[k] = null);
      p.parentNode.insertBefore(g, p.nextSibling);
      // its top where the open tab's starts, or, scrolled down into a long tab, just under the stuck bar (where the
      // new tab's top will be once the page turns, toTop)
      var gr = g.getBoundingClientRect(), pr = d.pr, nr = nav.getBoundingClientRect();
      var gap = parseFloat(getComputedStyle(nav).marginBottom) || 16;
      var top = pr.top < nr.bottom + gap - 1 ? nr.bottom + gap : pr.top;
      g.style.left = (pr.left - gr.left) + 'px';
      g.style.top = (top - gr.top) + 'px';
      g.style.width = pr.width + 'px';
      // no taller than what can be seen (and the open tab), so the page never grows while you swipe
      var h = Math.max(pr.bottom - top, innerHeight - top);
      if (g.offsetHeight > h) g.style.height = Math.max(0, h) + 'px';
      return g;
    }
    function dropPeeks(d) {
      if (!d || !d.pk) return;
      ['next', 'prev'].forEach(function (k) { var g = d.pk[k]; if (g && g.parentNode) g.parentNode.removeChild(g); });
      d.pk = {};
    }
    function off(d, s) { return -s * (d.w + GAP); }   // where side s's peek sits while the open tab is in place
    function showPeeks(d, dx) {
      var s = dx < 0 ? -1 : 1, g = peekFor(d, s), o = d.pk[s < 0 ? 'prev' : 'next'];
      if (o) o.style.visibility = 'hidden';
      if (!g) return;
      g.style.visibility = '';
      g.style.transform = 'translate3d(' + (dx + off(d, s)) + 'px,0,0)';
    }
    // The tab content's CSS entrance (a fade up, games.css and the phone page) is taken off: one that is kept at its end
    // (fill-mode both) would hold the content in place while the swipe moves it, and a tab that slides in from a swipe
    // is already there. Cancelling it leaves the content as it ends up anyway.
    function settle(ps) {
      ps.forEach(function (p) {
        if (!p.getAnimations) return;
        p.getAnimations({ subtree: true }).forEach(function (a) {
          var t = a.effect && a.effect.target;
          if (t && (t === p || t.parentNode === p) && a.animationName) { try { a.cancel(); } catch (e) {} }
        });
      });
    }
    function begin(x) {
      stopAnims();
      if (lastPeek) { dropPeeks(lastPeek); lastPeek = null; }
      drag.on = true; drag.ps = panels(); drag.x = x; drag.pk = {};
      setMove(drag.ps, 0, 1); settle(drag.ps);
      drag.pr = drag.ps[0] ? drag.ps[0].getBoundingClientRect() : { left: 0, top: 0, width: innerWidth, bottom: innerHeight };
      drag.w = Math.max(200, (drag.ps[0] && drag.ps[0].offsetWidth) || innerWidth);
      drag.prev = neighbour(-1); drag.next = neighbour(1); drag.sl = nav.scrollLeft;
      drag.to = { prev: drag.prev && revealTo(drag.prev, drag.sl), next: drag.next && revealTo(drag.next, drag.sl) };
      nav.classList.add('gs-drag'); clip(drag.ps, true);
    }
    var lastPeek = null;   // a swipe whose peeks are still springing back out of sight
    // dx: how far the content has been pulled (negative: to the left, toward the next tab)
    function move(dx) {
      drag.dx = dx;
      var nb = dx < 0 ? drag.next : dx > 0 ? drag.prev : null, f = Math.min(1, Math.abs(dx) / drag.w);
      if (!nb) {   // no tab that way: a little give (or not moved yet)
        setMove(drag.ps, dx / (2.5 + Math.abs(dx) / 60), 1); bubble(cur, cur, 0);
        ['next', 'prev'].forEach(function (k) { if (drag.pk[k]) drag.pk[k].style.visibility = 'hidden'; });
        return;
      }
      setMove(drag.ps, dx, 1 - f * 0.45);
      showPeeks(drag, dx);
      bubble(cur, nb, f);
      var to = dx < 0 ? drag.to.next : drag.to.prev;
      if (to !== null && to !== undefined) nav.scrollLeft = drag.sl + (to - drag.sl) * f;
    }
    function finish(v) {
      var d = drag; drag = null; if (!d || !d.on) return;
      var dx = d.dx || 0, nb = dx < 0 ? d.next : d.prev, s = dx < 0 ? -1 : 1;
      var go = nb && (Math.abs(dx) > d.w * 0.25 || (Math.abs(dx) > 30 && v * s > 0.35));
      var x = d.ps.length ? d.ps[0].style.transform : '', o = d.ps.length ? (d.ps[0].style.opacity || '1') : '1';
      var from = { transform: x || 'none', opacity: o };
      var g = nb ? d.pk[s < 0 ? 'next' : 'prev'] : null;
      var gFrom = g ? { transform: g.style.transform || 'none' } : null;
      setMove(d.ps, 0, 1);
      nav.classList.remove('gs-drag');
      if (!go) {   // back to where it was, and the peek back out of sight
        slide();
        try { nav.scrollTo({ left: d.sl, behavior: 'smooth' }); } catch (e) { nav.scrollLeft = d.sl; }
        lastPeek = d;
        var back = [play(d.ps, from, { transform: 'none', opacity: 1 }, still() ? 0 : 260, 'cubic-bezier(.2,.9,.3,1)')];
        if (g) back.push(play([g], gFrom, { transform: 'translate3d(' + off(d, s) + 'px,0,0)' }, still() ? 0 : 260, 'cubic-bezier(.2,.9,.3,1)', true));
        Promise.all(back).then(function () { if (lastPeek === d) { dropPeeks(d); lastPeek = null; } if (!drag) clip(d.ps, false); });
        return;
      }
      bubble(nb, nb, 0);   // the bubble glides the rest of the way while the page turns
      busy = true;
      var left = d.w + GAP - Math.abs(dx);
      var ms = still() ? 0 : Math.max(140, Math.min(320, left / Math.max(1.6, Math.abs(v))));
      var ease = 'cubic-bezier(.2,.8,.3,1)';
      var turn = [play(d.ps, from, { transform: 'translate3d(' + (s * (d.w + GAP)) + 'px,0,0)', opacity: 0.55 }, ms, ease, true)];
      if (g) turn.push(play([g], gFrom, { transform: 'none' }, ms, ease, true));
      else turn.push(Promise.resolve());
      Promise.all(turn).then(function () {
        // the real tab takes the peek's place in the same moment, so nothing jumps
        pick(nb);
        var ps = panels();
        settle(ps);
        toTop();
        stopAnims();
        dropPeeks(d);
        if (g) { busy = false; if (!drag) { clip(d.ps, false); clip(ps, false); } return; }
        // no peek (a tab with no content of its own to copy): the new tab slides in after the old one, as before
        clip(ps, true);
        play(ps, { transform: 'translate3d(' + (-s * d.w * 0.3) + 'px,0,0)', opacity: 0 }, { transform: 'none', opacity: 1 }, still() ? 0 : 280, 'cubic-bezier(.2,.9,.3,1)').then(function () {
          busy = false;
          if (!drag) { clip(d.ps, false); clip(ps, false); }
        });
      });
    }
    if (opts.swipe !== false) {
      // touch: decide after a few pixels whether it's a sideways swipe (ours) or a scroll up or down (the page's)
      document.addEventListener('touchstart', function (e) {
        drag = null;
        if (busy || e.touches.length !== 1 || !nav.offsetWidth || searching()) return;
        var ps = panels(), t = e.target, inside = null;
        for (var i = 0; i < ps.length; i++) if (ps[i].contains(t)) { inside = ps[i]; break; }
        if (!inside || theirs(t, inside)) return;
        var c = e.touches[0];
        if (c.clientX < 14 || c.clientX > innerWidth - 14) return;   // the screen's edge is the browser's (Back)
        drag = { on: false, x0: c.clientX, y0: c.clientY, hist: [[performance.now(), c.clientX]] };
      }, { passive: true });
      document.addEventListener('touchmove', function (e) {
        if (!drag || e.touches.length !== 1) { if (drag && drag.on) finish(0); drag = null; return; }
        var c = e.touches[0], dx = c.clientX - drag.x0, dy = c.clientY - drag.y0;
        if (!drag.on) {
          if (Math.abs(dx) < 9 && Math.abs(dy) < 9) return;
          if (Math.abs(dx) <= Math.abs(dy) * 1.2) { drag = null; return; }   // a scroll: leave it to the page
          begin(c.clientX);
        }
        if (e.cancelable) e.preventDefault();
        var now = performance.now();
        drag.hist.push([now, c.clientX]); while (drag.hist.length > 2 && now - drag.hist[0][0] > 100) drag.hist.shift();
        move(c.clientX - drag.x);
      }, { passive: false });
      function release() {
        if (!drag) return;
        if (!drag.on) { drag = null; return; }
        var h = drag.hist, a = h[0], b = h[h.length - 1], dt = b[0] - a[0];
        finish(dt > 0 && performance.now() - b[0] < 80 ? (b[1] - a[1]) / dt : 0);
      }
      document.addEventListener('touchend', release, { passive: true });
      document.addEventListener('touchcancel', release, { passive: true });
      // a trackpad's sideways two-finger swipe: the content follows, and the tab turns once the fingers stop
      var wt = 0;
      document.addEventListener('wheel', function (e) {
        if (e.ctrlKey || Math.abs(e.deltaX) <= Math.abs(e.deltaY) * 1.2) return;
        if (drag && !drag.wheel) return;
        if (!drag) {
          // the trackpad keeps sending a swipe's tail for a while after the fingers lift: it doesn't turn another page
          var now = performance.now();
          if (busy || now < quiet) { quiet = Math.max(quiet, now + 200); if (now < quiet) e.preventDefault(); return; }
          if (Math.abs(e.deltaX) < 4 || !nav.offsetWidth || searching()) return;
          var ps = panels(), t = e.target, inside = null;
          for (var i = 0; i < ps.length; i++) if (ps[i].contains(t)) { inside = ps[i]; break; }
          if (!inside || theirs(t, inside)) return;
          drag = { on: false, wheel: true, acc: 0, x0: 0, hist: [] };
          begin(0);
        }
        e.preventDefault();   // and no Back or Forward from the browser's own swipe
        var d = e.deltaX * (e.deltaMode === 1 ? 16 : 1);
        drag.acc = Math.max(-drag.w, Math.min(drag.w, drag.acc - d));
        move(drag.acc);
        clearTimeout(wt);
        wt = setTimeout(function () {
          if (!drag || !drag.wheel) return;
          var a = Math.abs(drag.acc);
          // a trackpad swipe is short: a fifth of the way is enough
          if (a > drag.w * 0.12 && a <= drag.w * 0.25) drag.dx = (drag.acc < 0 ? -1 : 1) * (drag.w * 0.26);
          quiet = performance.now() + 450;
          finish(0);
        }, 140);
      }, { passive: false });
    }
    // .gs-stuck while the bar is stuck to the top of the window (kit.css)
    var sq = 0;
    function stuck() {
      sq = 0;
      var top = parseFloat(getComputedStyle(nav).top), r = nav.getBoundingClientRect();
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
