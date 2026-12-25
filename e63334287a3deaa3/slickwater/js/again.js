/*
 * A file that doesn't arrive is asked for again. A phone loses its connection in a lift, or between Wi-Fi and the street; 700 files are fetched before and
 * after the title and more on every drive, and one of them missing was a room whose door stayed shut or a park that never came, until the page was loaded anew.
 *
 *   fetch('assets/…')            as ever, everywhere (workers bring this file in themselves): tried again by itself. A 404 is an answer and comes back at once.
 *   fetch('assets/…', { progress: function (bytes, of) {} })      tells how far it is
 *   RP.retry(function () { return a promise; })      the same for anything else that may be tried twice
 *   RP.picture(url)              -> promise of an <img> that is there
 *
 * How long: after 0.5, 1, 2, 4, 8 and 16 s, then it is given up. Without any connection it waits for the connection, however long that takes. A connection that
 * hangs (nothing at all has come for 20 s, then 40, 80 …) is cut, and asked again. Runs in the page and in workers; needs nothing. tests/lost-check.js
 */
(function (G) {
  'use strict';
  var RP = G.RP = G.RP || {}, real = G.fetch, WAIT = [0.5, 1, 2, 4, 8, 16], HANG = 20, open = new Set(), last = 0, tick = 0, timer = null, still = HANG;
  RP.lost = { again: 0, gone: 0, cut: 0 };   // (how often it asked again, gave up, cut)
  function offline() { return G.navigator && G.navigator.onLine === false; }
  function pause(s) { return new Promise(function (ok) { setTimeout(ok, s * 1000); if (offline()) G.addEventListener('online', function () { setTimeout(ok, 300); }, { once: true }); }); }   // (not every worker is told)
  RP.retry = function (fn) {
    var n = 0; function go() { return fn().catch(function (e) { if (n >= WAIT.length) { RP.lost.gone++; throw e; } RP.lost.again++; return pause(offline() ? 5 : WAIT[n++]).then(go); }); }
    return go();
  };
  function watch() {   // (a page that slept or was busy has missed this clock too: that is no silence)
    var now = Date.now(); if (now - tick > 7000) last = now; tick = now; if (!open.size) { clearInterval(timer); timer = null; still = HANG; return; }
    if (now - last > still * 1000 && !offline()) { last = now; still *= 2; RP.lost.cut++; open.forEach(function (c) { c.abort(); }); }
  }
  function whole(url, opt) {
    var c = new AbortController(); open.add(c); if (!timer) { tick = last = Date.now(); timer = setInterval(watch, 5000); }
    return real.call(G, url, Object.assign({}, opt, { signal: c.signal })).then(function (r) {
      last = Date.now(); if (r.status >= 500 || r.status === 429) throw new Error(url + ' ' + r.status); if (!r.ok || !r.body) return r;
      var rd = r.body.getReader(), L = [], n = 0; return rd.read().then(function more(q) {
        last = Date.now(); if (!q.done) { L.push(q.value); n += q.value.length; if (opt && opt.progress) opt.progress(n, +r.headers.get('Content-Length') || 0); return rd.read().then(more); }
        var b = L[0], o = 0; if (L.length !== 1) { b = new Uint8Array(n); L.forEach(function (p) { b.set(p, o); o += p.length; }); } return new Response(b, { status: r.status, headers: { 'Content-Type': r.headers.get('Content-Type') || '' } });
      });
    }).then(function (r) { open.delete(c); return r; }, function (e) { open.delete(c); throw e; });
  }
  if (real) G.fetch = function (url, opt) { return typeof url === 'string' && /(^|\/slickwater\/|\.\.\/)assets\//.test(url) && !(opt && (opt.method || opt.signal)) ? RP.retry(function () { return whole(url, opt); }) : real.apply(G, arguments); };
  var asked = {};
  RP.picture = function (url) {   // (two that ask for the same one at the same time share it: the map was fetched twice)
    return asked[url] || (asked[url] = G.fetch(url).then(function (r) { if (!r.ok) throw new Error(url + ' ' + r.status); return r.blob(); }).then(function (b) {
      return new Promise(function (ok, no) { var i = new Image(), u = URL.createObjectURL(b), end = function (f, v) { return function () { URL.revokeObjectURL(u); f(v); }; }; i.onload = end(ok, i); i.onerror = end(no, new Error(url)); i.src = u; });
    }).finally(function () { delete asked[url]; }));
  };
})(self);
