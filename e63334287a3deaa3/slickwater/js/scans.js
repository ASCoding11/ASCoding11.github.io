/*
 * Scanned surfaces (RP.Scans): photographed plaster, stone, paving, roof tiles, rock, soil and grass, packed by
 * tools/tex (every source is CC0, listed in CREDITS.md) and held in two texture arrays that the town material
 * (maptex.js), the land material (landmat.js) and the plants (flora.js) all read:
 *
 *   uSA  colour with the crevice shading multiplied in (sRGB); alpha: height, 0 deep to 1 proud
 *   uSB  red and green: the surface normal (y up the wall); blue: roughness        (not on Low)
 *
 *   uSR  the rooms behind the windows (tools/tex/rooms.py): 36 photographed rooms, 240 by 100 degrees each, read by facade.js
 *
 * The last layer, marks, is no surface: graffiti, posters and wall fittings (tools/tex/marks.html), colour times alpha, and alpha. facade.js reads it.
 *
 * High 1024 px a tile, Medium 512, Low 512 with the colour alone. Everybody starts with Low's pictures (0.8 MB in all, instead of
 * 3.3 on Medium and 9 on High); the sharp ones take their places once the title is up (S.full, js/scanwork.js), what is seen most first.
 * A layer goes to the graphics card as soon as its file arrives, so only one layer at a time is held in memory. RP.Scans.L lists the
 * layers: name, metres a tile covers, mean colour (linear), mean roughness (tools/tex/pack.py prints this table). Shaders divide a layer
 * by its mean, so a surface's average colour is whatever the material asks for and the photograph only brings the variation.
 */
(function () {
  'use strict';
  var T = THREE, S = RP.Scans = {};
  var DIR = 'assets/tex/', VERSION = 1;
  S.L = [
    ['brick', 1.4, 0.2616, 0.1293, 0.0798, 0.92],
    ['brickold', 2.5, 0.1175, 0.0469, 0.0179, 0.80],
    ['brickmix', 1.7, 0.1309, 0.0716, 0.0476, 0.91],
    ['brickbuff', 1.4, 0.2525, 0.1609, 0.1022, 0.82],
    ['stone', 2.4, 0.1153, 0.1003, 0.0756, 0.75],
    ['stucco', 2.4, 0.6092, 0.6164, 0.4873, 0.49],
    ['concrete', 2.7, 0.2619, 0.2331, 0.1592, 0.74],
    ['ashlar', 3, 0.4080, 0.3172, 0.2245, 0.83],
    ['asphalt', 4, 0.0462, 0.0455, 0.0417, 0.71],
    ['patchy', 6, 0.0441, 0.0432, 0.0396, 0.70],
    ['walk', 2.4, 0.2525, 0.2394, 0.2303, 0.99],
    ['pavers', 3.5, 0.3311, 0.3089, 0.2551, 0.53],
    ['hex', 1.6, 0.3972, 0.3242, 0.2343, 0.87],
    ['setts', 1.8, 0.2626, 0.2547, 0.2329, 0.52],
    ['herring', 1.6, 0.3585, 0.1803, 0.1331, 0.46],
    ['lawn', 1.6, 0.1134, 0.1439, 0.0307, 0.26],
    ['meadow', 2, 0.2710, 0.1998, 0.0899, 0.69],
    ['dirt', 3, 0.1402, 0.1001, 0.0590, 0.90],
    ['planks', 2, 0.0767, 0.0544, 0.0413, 0.74],
    ['tar', 2.2, 0.0478, 0.0422, 0.0349, 0.86],
    ['rock', 4, 0.3794, 0.3215, 0.2583, 0.63],
    ['marks', 1, 1, 1, 1, 1]
  ];
  S.id = {}; S.L.forEach(function (l, i) { S.id[l[0]] = i; });
  S.size = function (name) { return S.L[S.id[name]][1]; };
  // what to multiply a layer by so that its average comes out as the colour (r, g, b), linear
  S.gain = function (name, r, g, b) { var l = S.L[S.id[name]]; return [r / l[2], g / l[3], b / l[4]]; };
  S.rough = function (name, r) { return r / S.L[S.id[name]][5]; };   // the same for roughness
  // GLSL for a material that reads the scans: the arrays, and one constant per layer (SCAN_plaster, ...) with its number
  S.glsl = function () {
    return 'uniform highp sampler2DArray uSA;\n' + (S.uSB.value ? 'uniform highp sampler2DArray uSB;\n' : '') +
      S.L.map(function (l, i) { return '#define SCAN_' + l[0] + ' ' + i + '.0'; }).join('\n') + '\n' +
      // the soft stains of old walls (big: how much of the picture a pixel covers). Runs are thirty times as high as they are wide; read the usual
      // way that made the card take a row of samples for each, a quarter of all that a wall costs. One is enough: they have no fine lines
      'float stain(vec2 uv, float big){ return textureLod(uSA, vec3(uv, SCAN_stucco), log2(max(1.0, big * float(textureSize(uSA, 0).x)))).g * 1.62; }\n';
  };
  S.uSA = { value: null }; S.uSB = { value: null };

  // an empty texture array on the graphics card, filled a layer at a time by put()
  function make(N, srgb) {
    var t = new T.DataArrayTexture(null, N, N, S.L.length);
    t.format = T.RGBAFormat; t.type = T.UnsignedByteType; t.wrapS = t.wrapT = T.RepeatWrapping;
    t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = RP.R.aniso || 4;
    if (srgb) t.encoding = T.sRGBEncoding;
    t.source.dataReady = false;   // allocate only
    t.needsUpdate = true;
    RP.R.renderer.initTexture(t);
    return t;
  }
  function withTex(t, fn) {
    var r = RP.R.renderer, gl = r.getContext();
    r.state.activeTexture(gl.TEXTURE0); r.state.bindTexture(gl.TEXTURE_2D_ARRAY, r.properties.get(t).__webglTexture);
    fn(gl);
    r.state.unbindTexture();
  }
  function put(t, layer, N, px) {
    withTex(t, function (gl) {
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
      gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, layer, N, N, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    });
  }
  function picture(url) {
    return new Promise(function (res, rej) {
      var im = new Image();
      im.onload = function () { res(im); }; im.onerror = function () { rej(new Error(url)); };
      im.src = url;
    });
  }

  // the rooms: one picture, 4 across and 9 down
  S.ROOMS = [20, 12, 4]; S.uSR = { value: null };
  S.loadRooms = function () {
    var q = RP.R.qname, w = q === 'high' ? 768 : q === 'low' ? 384 : 512, h = w / 2, n = 36, A = RP.Squeeze && RP.Squeeze.array(w, h, n, 'c', { aniso: 2 }), t = A ? A.tex : new T.DataArrayTexture(null, w, h, n);   // (packed where the card can read it: squeeze.js)
    if (!A) { t.format = T.RGBAFormat; t.type = T.UnsignedByteType; t.wrapS = t.wrapT = T.ClampToEdgeWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = 2; t.encoding = T.sRGBEncoding; t.source.dataReady = false; t.needsUpdate = true; }
    return picture(DIR + 'rooms.webp?v=1').then(function (im) { return im.decode ? im.decode().then(function () { return im; }, function () { return im; }) : im; }).then(function (im) {
      if (!A) RP.R.renderer.initTexture(t); var c = document.createElement('canvas'), x, i; c.width = w; c.height = h; x = c.getContext('2d', { willReadFrequently: true }); x.setTransform(1, 0, 0, -1, 0, h); x.imageSmoothingQuality = 'high';
      if (A) return new Promise(function (ok, no) {
        i = 0; (function one() { if (i >= n) { S.uSR.value = t; c.width = c.height = 1; return ok(); } x.drawImage(im, (i % 4) * 1024, (i >> 2) * 512, 1024, 512, 0, 0, w, h); A.lay(i++, { px: new Uint8Array(x.getImageData(0, 0, w, h).data.buffer), w: w, h: h }).then(one, no); })();
      });
      return new Promise(function (ok) {   // (two rooms a picture: people may be playing already)
        i = 0; (function some() {
          withTex(t, function (gl) {
            gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
            for (var k = 0; k < (RP.test ? n : 2) && i < n; k++, i++) { x.drawImage(im, (i % 4) * 1024, (i >> 2) * 512, 1024, 512, 0, 0, w, h); gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, w, h, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(x.getImageData(0, 0, w, h).data.buffer)); }
            if (i >= n) gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
          });
          if (i < n) return setTimeout(some, 30); S.uSR.value = t; c.width = c.height = 1; ok();
        })();
      });
    });
  };

  function marks(N) {
    return picture(DIR + 'marks.webp?v=1').then(function (im) {
      var d = document.createElement('canvas'), y, px, k, a; d.width = d.height = N; y = d.getContext('2d', { willReadFrequently: true }); y.setTransform(1, 0, 0, -1, 0, N); y.imageSmoothingQuality = 'high'; y.drawImage(im, 0, 0, N, N); px = y.getImageData(0, 0, N, N).data;
      for (k = 0; k < px.length; k += 4) if (px[k + 3] < 255) { a = Math.pow(px[k + 3] / 255, 1 / 2.2); px[k] *= a; px[k + 1] *= a; px[k + 2] *= a; } d.width = d.height = 1; return new Uint8Array(px.buffer);
    });
  }
  // Low, after the title: the same pictures again, now packed (squeeze.js), in place of those from S.load. 8 MB on the card instead of 30, and lighter to draw: they cover most of the screen
  S.pack = function () {
    var old = S.uSA.value, N = old.image.width, A = RP.Squeeze && RP.Squeeze.array(N, N, S.L.length, 'a', { repeat: true, aniso: RP.R.aniso || 4 }), c, x, i = 0; if (!A) return Promise.resolve();
    c = document.createElement('canvas'); c.width = c.height = N; x = c.getContext('2d', { willReadFrequently: true }); x.setTransform(1, 0, 0, -1, 0, N);
    function plain(l) { return picture(DIR + l[0] + '.low.webp?v=' + VERSION).then(function (im) { return im.decode ? im.decode().then(function () { return im; }, function () { return im; }) : im; }).then(function (im) { x.drawImage(im, 0, 0, N, N); var p = new Uint8Array(x.getImageData(0, 0, N, N).data.buffer), o; for (o = 0; o < p.length; o += 4) p[o + 3] = p[o + 1]; return p; }); }
    return new Promise(function (ok) {
      function end(e) { c.width = c.height = 1; if (e) { console.warn('surfaces stay unpacked: ' + (e.message || e)); A.dispose(); } else { S.uSA.value = A.tex; S.packed = true; old.dispose(); } ok(); }
      (function one() { if (i >= S.L.length) return end(); var k = i++, l = S.L[k]; (l[0] === 'marks' ? marks(N) : plain(l)).then(function (p) { return A.lay(k, { px: p, w: N, h: N }); }).then(function () { setTimeout(one, 20); }, end); })();
    });
  };

  // onProgress(done 0..1). Resolves when every layer is on the card.
  S.load = function (onProgress) {
    var q = RP.R.qname, low = q === 'low', N = q === 'high' ? 1024 : 512, small = low || !RP.test, done = 0;   // (tests get the sharp ones at once)
    var A = S.uSA.value = make(N, true), B = low ? null : (S.uSB.value = make(N, false));
    var c = document.createElement('canvas'); c.width = N; c.height = small ? N : N * 3; if (small) RP.sys.later('surfaces', low ? S.pack : S.full, 0.95);
    var x = c.getContext('2d', { willReadFrequently: true });
    x.setTransform(1, 0, 0, -1, 0, c.height);   // upside down, so a texture's v runs up the picture; the squares come out in reverse order
    var bytes = new Uint8Array(N * N * 4), words = new Uint32Array(bytes.buffer), n2 = N * N;
    return Promise.all(S.L.map(function (l, i) {
      if (l[0] === 'marks') return marks(N).then(function (px) { put(A, i, N, px); done++; if (onProgress) onProgress(done / S.L.length); });
      return picture(DIR + l[0] + (small ? '.low' : '.' + N) + '.webp?v=' + VERSION).then(function (im) {
        var k, o; if (small) x.drawImage(im, 0, 0, N, N); else x.drawImage(im, 0, 0);
        if (small) {   // no height: how light a texel is stands in for how proud it is
          bytes.set(x.getImageData(0, 0, N, N).data);
          for (k = 0, o = 0; k < n2; k++, o += 4) bytes[o + 3] = bytes[o + 1];
          put(A, i, N, bytes); if (B) { words.fill((255 << 24 | Math.round(l[5] * 255) << 16 | 128 << 8 | 128) >>> 0); put(B, i, N, bytes); }   // (flat, and as rough as it is on average)
        } else {
          var h = x.getImageData(0, 0, N, N).data, nr = x.getImageData(0, N, N, N).data, col = new Uint32Array(x.getImageData(0, N * 2, N, N).data.buffer);
          for (k = 0, o = 0; k < n2; k++, o += 4) words[k] = (col[k] & 0xffffff) | (h[o] << 24);
          put(A, i, N, bytes);
          bytes.set(nr); put(B, i, N, bytes);
        }
        done++; if (onProgress) onProgress(done / S.L.length);
      });
    })).then(function () {
      [A, B].forEach(function (t) { if (t) withTex(t, function (gl) { gl.generateMipmap(gl.TEXTURE_2D_ARRAY); }); });
      c.width = c.height = 1;
    });
  };
  // the sharp pictures, after the title. Without a helper, or without one of the files, the small one stays
  S.ORDER = ['asphalt', 'walk', 'brick', 'brickold', 'stone', 'ashlar', 'brickmix', 'concrete', 'brickbuff', 'patchy', 'stucco', 'tar', 'setts', 'pavers', 'hex', 'lawn', 'herring', 'dirt', 'meadow', 'rock', 'planks'];
  S.full = function () {
    var A = S.uSA.value, B = S.uSB.value, N = A.image.width, l = S.ORDER.slice(), n = 0, w = null;
    function mips() { [A, B].forEach(function (t) { withTex(t, function (gl) { gl.generateMipmap(gl.TEXTURE_2D_ARRAY); }); }); }
    return new Promise(function (ok) {
      function end(e) { if (w) w.terminate(); w = null; if (e) console.warn('surfaces stay small: ' + (e.message || e)); if (n) mips(); ok(); }
      function ask() { if (!l.length) { S.sharp = true; return end(); } var k = l.shift(); w.postMessage({ i: S.id[k], N: N, url: new URL(DIR + k + '.' + N + '.webp?v=' + VERSION, document.baseURI).href }); }
      try { w = new Worker('js/scanwork.js?v=' + VERSION); } catch (e) { return end(e); }
      w.onerror = function (e) { if (w) end(e); };
      w.onmessage = function (e) {   // (one upload a turn; what is far away reads the smaller sizes, made anew every seventh layer)
        var d = e.data; if (d.bad) { console.warn('surfaces: ' + d.bad); return ask(); }
        put(A, d.i, N, d.a); setTimeout(function () { put(B, d.i, N, d.b); if (++n % 7 === 0) mips(); setTimeout(ask, 20); }, 20);
      };
      ask();
    });
  };
})();
