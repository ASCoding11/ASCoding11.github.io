/*
 * Scanned surfaces (RP.Scans): photographed plaster, stone, paving, roof tiles, rock, soil and grass, packed by
 * tools/tex (every source is CC0, listed in CREDITS.md) and held in two texture arrays that the town material
 * (maptex.js), the land material (landmat.js) and the plants (flora.js) all read:
 *
 *   uSA  colour with the crevice shading multiplied in (sRGB); alpha: height, 0 deep to 1 proud
 *   uSB  red and green: the surface normal (y up the wall); blue: roughness        (not on Low)
 *
 * High 1024 px a tile, Medium 512, Low 512 with the colour alone. A layer goes to the graphics card as soon as its file
 * arrives, so only one layer at a time is held in memory. RP.Scans.L lists the layers: name, metres a tile covers,
 * mean colour (linear), mean roughness (tools/tex/pack.py prints this table). Shaders divide a layer by its mean, so a
 * surface's average colour is whatever the material asks for and the photograph only brings the variation.
 */
(function () {
  'use strict';
  var T = THREE, S = RP.Scans = {};
  var DIR = 'assets/tex/', VERSION = 5;
  S.L = [
    ['plaster', 3, 0.3984, 0.3920, 0.3719, 0.70],
    ['aged', 3, 0.6140, 0.4825, 0.3459, 0.62],
    ['ashlar', 3, 0.3618, 0.2772, 0.1691, 0.51],
    ['rubble', 2, 0.3240, 0.2577, 0.1779, 0.83],
    ['drystone', 2.5, 0.1153, 0.0958, 0.0651, 0.52],
    ['slabs', 4, 0.2334, 0.1902, 0.1414, 0.38],
    ['flags', 3, 0.1941, 0.1775, 0.1464, 0.81],
    ['setts', 2.5, 0.1322, 0.1103, 0.0868, 0.94],
    ['asphalt', 4, 0.2366, 0.2212, 0.2095, 0.93],
    ['coppi', 2.5, 0.2546, 0.0707, 0.0221, 0.92],
    ['planks', 2, 0.0752, 0.0533, 0.0404, 0.74],
    ['concrete', 2.2, 0.2497, 0.2181, 0.1523, 0.78],
    ['cliff', 20, 0.2943, 0.2666, 0.2318, 0.88],
    ['crag', 8.1, 0.2663, 0.1838, 0.1144, 0.87],
    ['rock', 2, 0.3203, 0.2641, 0.2015, 0.90],
    ['scree', 3, 0.1542, 0.1237, 0.0773, 0.83],
    ['meadow', 2.5, 0.3317, 0.3098, 0.1147, 0.46],
    ['lawn', 1.6, 0.1115, 0.1405, 0.0305, 0.26],
    ['pebbles', 2.2, 0.1826, 0.1536, 0.1222, 0.81],
    ['bark', 2.1, 0.1702, 0.1349, 0.1055, 0.69],
    ['palmbark', 1.3, 0.3235, 0.2714, 0.2161, 0.70],
    ['pinebark', 2, 0.1209, 0.0773, 0.0472, 0.71]
  ];
  S.id = {}; S.L.forEach(function (l, i) { S.id[l[0]] = i; });
  S.size = function (name) { return S.L[S.id[name]][1]; };
  // what to multiply a layer by so that its average comes out as the colour (r, g, b), linear
  S.gain = function (name, r, g, b) { var l = S.L[S.id[name]]; return [r / l[2], g / l[3], b / l[4]]; };
  S.rough = function (name, r) { return r / S.L[S.id[name]][5]; };   // the same for roughness
  // GLSL for a material that reads the scans: the arrays, and one constant per layer (SCAN_plaster, ...) with its number
  S.glsl = function () {
    return 'uniform highp sampler2DArray uSA;\n' + (S.uSB.value ? 'uniform highp sampler2DArray uSB;\n' : '') +
      S.L.map(function (l, i) { return '#define SCAN_' + l[0] + ' ' + i + '.0'; }).join('\n') + '\n';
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
      // (through three's own state, which remembers these: set behind its back, the next picture to arrive, the sky's, came out upside down)
      var st = RP.R.renderer.state; st.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); st.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); st.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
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

  // onProgress(done 0..1). Resolves when every layer is on the card.
  S.load = function (onProgress) {
    var q = RP.R.qname, low = q === 'low', N = q === 'high' ? 1024 : 512, done = 0;
    var A = S.uSA.value = make(N, true), B = low ? null : (S.uSB.value = make(N, false));
    var c = document.createElement('canvas'); c.width = N; c.height = low ? N : N * 3;
    var x = c.getContext('2d', { willReadFrequently: true });
    x.setTransform(1, 0, 0, -1, 0, c.height);   // upside down, so a texture's v runs up the picture; the squares come out in reverse order
    var bytes = new Uint8Array(N * N * 4), words = new Uint32Array(bytes.buffer), n2 = N * N;
    return Promise.all(S.L.map(function (l, i) {
      return picture(DIR + l[0] + (low ? '.low' : '.' + N) + '.webp?v=' + VERSION).then(function (im) {
        x.drawImage(im, 0, 0);
        var k, o;
        if (low) {   // no height: how light a texel is stands in for how proud it is
          bytes.set(x.getImageData(0, 0, N, N).data);
          for (k = 0, o = 0; k < n2; k++, o += 4) bytes[o + 3] = bytes[o + 1];
          put(A, i, N, bytes);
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
})();
