/*
 * Code-made textures (RP.tex) and the foliage material (RP.mat.leaves), built once at start-up.
 *
 * The town and the land have their own materials in maptex.js; this file only makes what they and the effects borrow:
 *   rock, rockN  limestone for the land shader (colour and normal map)
 *   ground       scrub for the land shader's ledges
 *   leaves       an alpha card of overlapping leaves for tree crowns and bushes (build.js instances it)
 *   blob         a soft round spot (contact shadows, smoke, dust)
 *   hole         a bullet-hole / scorch decal
 * (Until December 2026 render.js also painted stucco, stone, paving, asphalt, roof, majolica, wood and sand textures
 * and a material for each, left over from before maptex.js; nothing drew with them.)
 */
(function () {
  'use strict';
  var T = THREE, M = RP.M, TEX = RP.tex = {};
  RP.mat = RP.mat || {};

  function canvas(n) { var c = document.createElement('canvas'); c.width = c.height = n; return c; }
  function tex(c, srgb, clamp) {
    var t = new T.CanvasTexture(c);
    t.wrapS = t.wrapT = clamp ? T.ClampToEdgeWrapping : T.RepeatWrapping; t.anisotropy = RP.R.aniso || 4;
    if (srgb) t.encoding = T.sRGBEncoding;
    t.needsUpdate = true; return t;
  }
  // tileable value noise, summed over a few periods
  function fbm(n, seed, periods, amps) {
    var out = new Float32Array(n * n);
    periods.forEach(function (period, k) {
      var g = new Float32Array(period * period), rnd = M.rng(seed + k * 17);
      for (var i = 0; i < g.length; i++) g[i] = rnd();
      for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) {
        var fx = x / n * period, fy = y / n * period, xi = Math.floor(fx), yi = Math.floor(fy), tx = fx - xi, ty = fy - yi;
        tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
        var x1 = (xi + 1) % period, y0 = yi % period, y1 = (yi + 1) % period;
        var v = (g[y0 * period + xi] * (1 - tx) + g[y0 * period + x1] * tx) * (1 - ty) + (g[y1 * period + xi] * (1 - tx) + g[y1 * period + x1] * tx) * ty;
        out[y * n + x] += v * amps[k];
      }
    });
    return out;
  }
  function paint(n, fn) {
    var c = canvas(n), x = c.getContext('2d'), img = x.createImageData(n, n), d = img.data;
    for (var j = 0; j < n; j++) for (var i = 0; i < n; i++) { var o = (j * n + i) * 4, v = fn(i, j); d[o] = v[0]; d[o + 1] = v[1]; d[o + 2] = v[2]; d[o + 3] = 255; }
    x.putImageData(img, 0, 0); return c;
  }
  // a height map -> a normal map, by finite differences (wrapping)
  function normalFrom(h, n, k) {
    var c = canvas(n), x = c.getContext('2d'), img = x.createImageData(n, n), d = img.data;
    for (var j = 0; j < n; j++) for (var i = 0; i < n; i++) {
      var nx = (h[j * n + (i + n - 1) % n] - h[j * n + (i + 1) % n]) * k, ny = (h[((j + n - 1) % n) * n + i] - h[((j + 1) % n) * n + i]) * k, il = 1 / Math.sqrt(nx * nx + ny * ny + 1), o = (j * n + i) * 4;
      d[o] = (nx * il * 0.5 + 0.5) * 255; d[o + 1] = (ny * il * 0.5 + 0.5) * 255; d[o + 2] = il * 255; d[o + 3] = 255;
    }
    x.putImageData(img, 0, 0); return tex(c, false);
  }

  RP.buildTextures = function () {
    var N = RP.R.qname === 'low' ? 256 : 512;
    // limestone: banded strata over noise
    var hr = fbm(N, 53, [3, 8, 21, 55], [0.45, 0.3, 0.17, 0.08]);
    TEX.rock = tex(paint(N, function (i, j) { var v = hr[j * N + i], band = Math.sin(j / N * 40 + v * 6) * 0.5 + 0.5, g = 150 + (v - 0.5) * 90 + band * 18; return [g + 8, g + 2, g - 10]; }), true);
    TEX.rockN = normalFrom(hr, N, 4);
    // scrub
    var hg = fbm(N, 61, [5, 17, 48, 120], [0.4, 0.3, 0.2, 0.1]);
    TEX.ground = tex(paint(N, function (i, j) { var v = hg[j * N + i]; return [90 + v * 60, 100 + v * 50, 48 + v * 22]; }), true);
    // leaves: about 1100 leaves of 2 to 6 cm on a 2 to 3 m card, each its own shade, some catching the light; tinted
    // per tree by the instance colour; a ragged edge, not a disc
    var lc = canvas(512), lx = lc.getContext('2d'), rr = M.rng(5);
    for (var k = 0; k < 1500; k++) {
      var x0 = 256 + (rr() - 0.5) * 452, y0 = 256 + (rr() - 0.5) * 452, rd = (x0 - 256) * (x0 - 256) + (y0 - 256) * (y0 - 256);
      if (rd > 222 * 222 || (rd > 170 * 170 && rr() < 0.55)) continue;
      var gg = 105 + rr() * 140; lx.fillStyle = 'rgb(' + (gg * 0.9 | 0) + ',' + (gg | 0) + ',' + (gg * 0.74 | 0) + ')';
      lx.beginPath(); lx.ellipse(x0, y0, 4 + rr() * 6, 2 + rr() * 3, rr() * 3.14, 0, 6.29); lx.fill();
      if (rr() < 0.5) { lx.fillStyle = 'rgba(255,255,235,0.25)'; lx.beginPath(); lx.ellipse(x0 - 1, y0 - 1, 2 + rr() * 2, 1, rr() * 3.14, 0, 6.29); lx.fill(); }
    }
    TEX.leaves = tex(lc, true, true);
    // a soft round spot
    var bc = canvas(64), bx = bc.getContext('2d'), gr = bx.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    bx.fillStyle = gr; bx.fillRect(0, 0, 64, 64);
    TEX.blob = tex(bc, false, true);
    // a bullet hole
    var dc = canvas(64), dx = dc.getContext('2d'), dg = dx.createRadialGradient(32, 32, 0, 32, 32, 30);
    dg.addColorStop(0, 'rgba(20,18,16,1)'); dg.addColorStop(0.18, 'rgba(40,36,32,0.95)'); dg.addColorStop(0.3, 'rgba(90,84,76,0.6)'); dg.addColorStop(1, 'rgba(120,110,100,0)');
    dx.fillStyle = dg; dx.fillRect(0, 0, 64, 64);
    TEX.hole = tex(dc, true, true);
  };

  RP.buildMaterials = function () {
    // foliage cards: a sway in the wind (phase from world position, so neighbouring trees move together), normals taken
    // as they come on both sides (build.js points them out from the clump's centre, so a crown shades as one round mass),
    // and leaves within about a metre of the camera dissolve so a camera backed into a bush sees past it
    var m = RP.mat.leaves = new T.MeshStandardMaterial({ map: TEX.leaves, alphaTest: 0.45, side: T.DoubleSide, roughness: 0.8 });
    RP.windU = { value: 0 };
    m.onBeforeCompile = function (sh) {
      sh.uniforms.uWind = RP.windU;
      sh.vertexShader = 'uniform float uWind;\n' + sh.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n vec4 wp0 = modelMatrix * vec4(position, 1.0); float sw = sin(uWind*1.7 + wp0.x*0.31 + wp0.z*0.23) + 0.5*sin(uWind*3.1 + wp0.x*0.9);\n transformed.x += sw * 0.0135 * max(position.y, 0.0); transformed.z += sw * 0.009 * max(position.y, 0.0);');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize(vNormal);')
        .replace('#include <alphatest_fragment>', '#include <alphatest_fragment>\n' + RP.NEAR_FADE_GLSL(0.4, 1.3));
    };
    m.customProgramCacheKey = function () { return 'leaves4'; };
  };

  // a dithered dissolve for whatever is between a and b metres from the camera (needs vViewPosition): leaves, and
  // in maptex.js the thin things a third-person camera ends up among (pergola beams, railings, lamp posts)
  RP.NEAR_FADE_GLSL = function (a, b) {
    return '{ float ign = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); if (ign > smoothstep(' + a.toFixed(2) + ', ' + b.toFixed(2) + ', length(vViewPosition))) discard; }';
  };
})();
