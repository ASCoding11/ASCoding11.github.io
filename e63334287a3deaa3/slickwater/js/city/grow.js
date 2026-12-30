/*
 * The Streets part's helper: takes the picture files apart and grows every tree and bush, off the page's own thread, once, while the
 * game loads (pool.js, P.load); and once more after the title, for the full pictures alone (P.rest). It runs the very same pool.js and trees.js as the page, only without a page: P.model here
 * keeps each plant's corners, packed as the graphics card wants them, and sends them over.
 */
'use strict';
self.window = self; importScripts('../again.js');
function rng(seed) { var a = seed >>> 0; return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }   // (as RP.M.rng in core.js, which wants a page)
onmessage = function (e) {
  try {
    self.RP = { M: { rng: rng }, R: { qname: e.data.q } }; importScripts('/lib/three/r187/three.min.js', 'pool.js');
    var P = RP.Pool, out = [], move = []; P.base = '../../'; P.noFar = e.data.noFar;
    P.model = function (name, o) { o.levels = o.levels.map(function (l) { return l.map(function (p) { var g = P.pack(p[1], P.leaf.nq); move.push(g.A.buffer); return g; }); }); out.push({ name: name, o: o }); return o; };
    importScripts('trees.js');
    var pics = P.pictures(e.data.q === 'low', function (k, i, px) { postMessage({ k: k, i: i, px: px }, k === 'far' ? px.c.concat(px.n).map(function (a) { return a.buffer; }) : [px.buffer]); }, e.data.first);
    if (e.data.first) RP.Flora.plants().forEach(function (f) { f(); }); if (e.data.first) postMessage({ models: out }, move);
    pics.then(function () { postMessage({ done: 1 }); }, function (x) { postMessage({ bad: String(x && x.stack || x) }); });
  } catch (x) { postMessage({ bad: String(x && x.stack || x) }); }
};
