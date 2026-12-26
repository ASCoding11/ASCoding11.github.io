/*
 * Pictures packed for the graphics card (RP.Squeeze). A picture as it comes out of its file takes four bytes a pixel, twice: once here and once on the
 * card, and a third more there for its smaller sizes. The people alone came to 350 MB here and 460 there on Medium. Packed (BC7, BC5: every
 * computer's card reads them as they are) it is one byte a pixel, on the card only, and drawing is quicker too, because more of it fits close to
 * the chip. No eye sees the difference (48 to 50 dB). The work is done by a helper off the page's thread (squeezework.js), 0.1 to 0.2 s a person.
 * A phone's card reads other kinds: there the pictures stay as they are, at half size, and go from the page's memory once they are on the card.
 *
 *   .can()                 packed pictures, on this machine?          (?plain in the address: never)
 *   .ask(what, kind, { div, small, size, cut, flip })   a Promise for what squeezework.js says; what: { buf, type } a file, { px, w, h } four bytes a pixel, { bmp } a bitmap (both are given away)
 *   .array(w, h, n, kind, { repeat, aniso })            an array of n pictures on the card, empty; null where this machine can't: then do it the old way.
 *       .tex   its texture                              (kinds: 'c' colour, 'a' colour with a cut-out, 'd' four numbers, 'n' two, 'r' one)
 *       .lay(i, what, o)   packs a picture, all its smaller sizes with it, and lays it in at i: a Promise; what: as above, or { url }
 *       .strip(i, y, what) the same for a strip of a picture from row y down (y and its height a multiple of 32): what changes while you look, like words on a screen
 *   .canvas(cv, kind, { aniso })            what is drawn on a canvas as a packed texture: a Promise; the canvas shrinks to a dot
 *   .model({ low, small })                  for GLTFLoader.register: a model's pictures come packed (userData.packed); userData.small: its colours, small x small
 *   .info                  { n: pictures, ms: the helper's time, mb: on the card, was: unpacked }
 */
(function () {
  'use strict';
  var S = RP.Squeeze = { info: { n: 0, ms: 0, mb: 0, was: 0 } }, VERSION = 1, W = null, wait = {}, ids = 0, can = null, WRAP = { 33071: 'ClampToEdgeWrapping', 33648: 'MirroredRepeatWrapping' };
  S.helper = typeof Worker === 'function' && typeof OffscreenCanvas === 'function' && typeof createImageBitmap === 'function' && !/[?&]plain\b/.test(location.search);
  S.can = function () { if (can == null) { var x = RP.R && RP.R.renderer && RP.R.renderer.extensions; if (!x) return false; can = S.helper && x.has('EXT_texture_compression_bptc') && x.has('EXT_texture_compression_rgtc'); } return can; };
  S.ask = function (what, kind, o) {
    if (!W) { W = new Worker('js/squeezework.js?v=' + VERSION); W.onmessage = function (e) { var d = e.data, f = wait[d.id]; delete wait[d.id]; if (!f) return; if (d.bad) f[1](new Error(d.bad)); else f[0](d); }; W.onerror = function () { S.helper = can = false; for (var k in wait) { wait[k][1](new Error('squeezework.js')); delete wait[k]; } }; }
    return new Promise(function (ok, no) { var id = ++ids; wait[id] = [ok, no]; W.postMessage(Object.assign({ id: id, kind: kind }, what, o), what.bmp ? [what.bmp] : what.px ? [what.px.buffer] : []); });
  };
  // [three.js's name, the card's number] of each kind
  var KIND = { c: ['RGBA_BPTC_Format', 36493], a: ['RGBA_BPTC_Format', 36493], d: ['RGBA_BPTC_Format', 36492], n: ['RED_GREEN_RGTC2_Format', 36285], r: ['RED_RGTC1_Format', 36283] };
  S.file = function (url) { return fetch(url).then(function (r) { if (!r.ok) throw new Error(url + ' ' + r.status); return r.arrayBuffer(); }).then(function (b) { return { buf: b, type: /\.png/.test(url) ? 'image/png' : /\.jpe?g/.test(url) ? 'image/jpeg' : 'image/webp' }; }); };
  S.array = function (w, h, n, kind, o) {
    if (!S.can()) return null; o = o || {}; var T = THREE, r = RP.R.renderer, gl = r.getContext(), L = [], x = w, y = h, A = {};
    for (;;) { L.push({ width: x, height: y, data: null }); if (x === 1 && y === 1) break; x = Math.max(1, x >> 1); y = Math.max(1, y >> 1); }
    var t = A.tex = new T.CompressedArrayTexture(L, w, h, n, T[KIND[kind][0]], T.UnsignedByteType); t.wrapS = t.wrapT = o.repeat ? T.RepeatWrapping : T.ClampToEdgeWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.anisotropy = o.aniso || 1;
    if (kind === 'c' || kind === 'a') t.encoding = T.sRGBEncoding; t.source.dataReady = false; t.needsUpdate = true; r.initTexture(t);   // (room on the card, nothing in it yet)
    function up(i, y0, R, part) {
      if (A.gone) return; r.state.activeTexture(gl.TEXTURE0); r.state.bindTexture(gl.TEXTURE_2D_ARRAY, r.properties.get(t).__webglTexture);
      R.mips.forEach(function (m, l) { var top = y0 >> l; if (part && (top & 3 || y0 % (1 << l) || m[1] & 3)) return; gl.compressedTexSubImage3D(gl.TEXTURE_2D_ARRAY, l, 0, top, i, m[0], m[1], 1, KIND[kind][1], R.data, m[2], m[3]); }); r.state.unbindTexture();
      S.info.n++; S.info.ms += R.ms; S.info.mb += R.data.length / 1048576; S.info.was += R.w * R.h * 5.33 / 1048576; return R;
    }
    A.lay = function (i, what, q) { return (what.url ? S.file(what.url) : Promise.resolve(what)).then(function (f) { return S.ask(f, kind, q); }).then(function (R) { if (R.w !== w || R.h !== h) throw new Error('squeeze: ' + R.w + ' x ' + R.h + ' in an array of ' + w + ' x ' + h); return A.now ? A.now(function () { return up(i, 0, R); }) : up(i, 0, R); }); };
    A.strip = function (i, y0, what, q) { return S.ask(what, kind, Object.assign({ levels: 4 }, q)).then(function (R) { return up(i, y0, R, true); }); };
    A.dispose = function () { A.gone = true; t.dispose(); }; return A;
  };
  // what the helper sent as a texture. Once it is on the card nothing of it stays here
  S.texture = function (r, kind) {
    var T = THREE, t; S.info.n++; S.info.ms += r.ms; S.info.was += r.w * r.h * 5.33 / 1048576;
    if (r.bmp) { t = new T.Texture(r.bmp); t.minFilter = T.LinearMipmapLinearFilter; t.onUpdate = function () { this.image.close(); }; S.info.mb += r.w * r.h * 5.33 / 1048576; }
    else { t = new T.CompressedTexture(r.mips.map(function (m) { return { width: m[0], height: m[1], data: r.data.subarray(m[2], m[2] + m[3]) }; }), r.w, r.h, kind === 'n' ? T.RED_GREEN_RGTC2_Format : T.RGBA_BPTC_Format, T.UnsignedByteType); t.minFilter = T.LinearMipmapLinearFilter; t.onUpdate = function () { this.mipmaps.forEach(function (m) { m.data = null; }); }; S.info.mb += r.data.length / 1048576; }
    t.magFilter = T.LinearFilter; t.flipY = false; t.userData.packed = true; if (r.small) t.userData.small = r.small; t.needsUpdate = true; return t;
  };
  S.canvas = function (cv, kind, o) {
    return createImageBitmap(cv, { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }).then(function (m) { cv.width = cv.height = 1; return S.ask({ bmp: m }, kind); }).then(function (r) { var t = S.texture(r, kind); if (kind === 'c' || kind === 'a') t.encoding = THREE.sRGBEncoding; t.anisotropy = o && o.aniso || 1; return t; });
  };
  S.model = function (o) {
    return function (parser) {
      return { name: 'EXT_texture_webp', loadTexture: function (i) {   // (in place of the loader's own of that name)
        var T = THREE, j = parser.json, d = j.textures[i], e = d.extensions && d.extensions.EXT_texture_webp; if (!e) return null;
        var im = j.images[e.source], dir = (j.materials || []).some(function (m) { return m.normalTexture && m.normalTexture.index === i; }), kind = !S.can() ? 'p' : dir ? 'n' : 'c', sm = (j.samplers || [])[d.sampler] || {};
        var old = function () { return parser.loadTextureImage(i, e.source, parser.textureLoader); }; if (!S.helper || im.bufferView == null || kind === 'p' && dir && !o.low) return old(); if (o.low && dir) return Promise.resolve(null);   // (Low has no directions)
        return parser.getDependency('bufferView', im.bufferView).then(function (b) { return S.ask({ buf: b, type: im.mimeType }, kind, { div: o.low ? 2 : 1, small: dir ? 0 : o.small || 0 }); }).then(function (r) {
          var t = S.texture(r, kind); t.wrapS = T[WRAP[sm.wrapS] || 'RepeatWrapping']; t.wrapT = T[WRAP[sm.wrapT] || 'RepeatWrapping']; t.name = im.name || ''; parser.associations.set(t, { textures: i }); return t;
        }).catch(function (x) { console.warn('squeeze: ' + (x && x.message || x)); return old(); });
      } };
    };
  };
})();
