/*
 * The helper of scans.js (S.full): takes the sharp pictures of walls and ground apart off the page's own thread, one when asked, so nothing stutters while
 * somebody plays already. A file holds three squares one above the other: the colour; the direction with the roughness; the height.
 */
'use strict';
importScripts('again.js');
var c = null, x = null;
onmessage = function (e) {
  var d = e.data, N = d.N;
  fetch(d.url).then(function (r) { if (!r.ok) throw new Error(d.url + ' ' + r.status); return r.blob(); }).then(function (b) { return createImageBitmap(b); }).then(function (im) {
    if (!c) { c = new OffscreenCanvas(N, N * 3); x = c.getContext('2d', { willReadFrequently: true }); x.setTransform(1, 0, 0, -1, 0, N * 3); }   // (upside down, as in S.load: the squares come out in reverse order)
    x.drawImage(im, 0, 0); im.close();
    var h = x.getImageData(0, 0, N, N).data, b = new Uint8Array(x.getImageData(0, N, N, N).data.buffer), a = new Uint8Array(x.getImageData(0, N * 2, N, N).data.buffer);
    for (var o = 0; o < a.length; o += 4) a[o + 3] = h[o];
    postMessage({ i: d.i, a: a, b: b }, [a.buffer, b.buffer]);
  }).catch(function (x) { postMessage({ i: d.i, bad: String(x && x.message || x) }); });
};
