/*
 * Builds one of the intro film's sets off the page's own thread (see intro/ in README.md), so the loading
 * mark keeps moving and the two sets are made at the same time. film.js starts one of these per set and falls back
 * to building on the page if workers aren't available.
 */
self.window = self;   // three.min.js sets window.THREE
self.onmessage = function (e) {
  try {
    if (!self.THREE) importScripts(e.data.three);
    if (!self.ASKit) importScripts('kit.js');
    if (!self.ASKit.sets[e.data.set]) importScripts(e.data.set + '.js');
    var r = self.ASKit.sets[e.data.set](e.data.detail), fin = self.ASKit.finish(r.b);
    self.postMessage({ buckets: fin.buckets, meta: r.meta || {} }, fin.transfer);
  } catch (err) {
    self.postMessage({ error: String((err && err.message) || err) });
  }
};
