/*
 * Code-made textures (RP.tex) and the crown material (RP.mat.leaves, solid leafy masses), built once at start-up.
 *
 * The town and the land have their own materials in maptex.js; this file only makes what they and the effects borrow:
 *   rock, rockN  limestone for the land shader (colour and normal map)
 *   ground       scrub for the land shader's ledges
 *   leafCells    a 3-D cell texture the tree-crown shader draws its clumps and leaves from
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

  function leafCells() {
    var N = 48, C = 6, S = N / C, rnd = M.rng(77), pts = new Float32Array(C * C * C * 3), i, x, y, z;
    for (i = 0; i < C * C * C; i++) { pts[i * 3] = rnd(); pts[i * 3 + 1] = rnd(); pts[i * 3 + 2] = rnd(); }
    var d = new Uint8Array(N * N * N * 4), o = 0;
    for (z = 0; z < N; z++) for (y = 0; y < N; y++) for (x = 0; x < N; x++) {
      var px = (x + 0.5) / S, py = (y + 0.5) / S, pz = (z + 0.5) / S, cx = Math.floor(px), cy = Math.floor(py), cz = Math.floor(pz), best = 9, bx = 0, by = 0, bz = 0;
      for (var dz = -1; dz <= 1; dz++) for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) {
        var gx = cx + dx, gy = cy + dy, gz = cz + dz, k = (((gz % C) + C) % C * C + ((gy % C) + C) % C) * C + ((gx % C) + C) % C;
        var qx = px - (gx + pts[k * 3]), qy = py - (gy + pts[k * 3 + 1]), qz = pz - (gz + pts[k * 3 + 2]), dd = qx * qx + qy * qy + qz * qz;
        if (dd < best) { best = dd; bx = qx; by = qy; bz = qz; }
      }
      d[o++] = M.clamp(bx * 0.5 + 0.5, 0, 1) * 255; d[o++] = M.clamp(by * 0.5 + 0.5, 0, 1) * 255; d[o++] = M.clamp(bz * 0.5 + 0.5, 0, 1) * 255;
      d[o++] = M.clamp(Math.sqrt(best) / 1.2, 0, 1) * 255;
    }
    var t = new T.Data3DTexture(d, N, N, N);
    t.format = T.RGBAFormat; t.type = T.UnsignedByteType; t.minFilter = t.magFilter = T.LinearFilter;
    t.wrapS = t.wrapT = t.wrapR = T.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true;
    return t;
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
    // leaf cells: a tiling 3-D Worley field (6 cells a side, 8 texels a cell). Each texel holds the vector from the
    // nearest cell point (rgb) and the distance to it (a); the crown shader reads it twice, for clumps of leaves and
    // for single leaves, and bumps the surface along it (after Hunger Trials' crowns)
    TEX.leafCells = leafCells();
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

  // ------------------------------------------------------------------ crowns
  // Tree crowns, bushes, vines and climbers are solid lumpy balls (build.js B.leaf, one InstancedMesh a chunk), lit
  // like a rounded mass by their own radial normals, with the leaves drawn by the shader instead of cut-out cards:
  // clumps of leaves (darker gaps, each clump its own shade and warmth) and single pointed leaves inside them, both
  // bumped so the sun picks them out, faded before they would shimmer at a distance. Sun coming through the leaves
  // lights the far side of a crown (yellow-green), and the underside takes the sky. Fruit (iKind 0) is plain and
  // glossy. The shadow pass cuts the same clumps out, so the ground under a tree is dappled, not one black disc.
  var LEAF_GLSL = [
    'uniform highp sampler3D uLeafTex;',
    'vec3 lfHash(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }',
    'vec4 lfCell(vec3 p, out vec3 hc) { vec4 t = texture(uLeafTex, p / 6.0); vec3 r = t.xyz * 2.0 - 1.0; hc = lfHash(floor(p - r) + 0.5); return vec4(r, t.w * 1.2); }'
  ].join('\n');
  var TONE_GLSL = [
    'vec3 lfTone(vec3 p, float fp, out vec3 g) {',
    '  g = vec3(0.0); float S = 0.3;',
    '  float w1 = 1.0 - smoothstep(S * 0.08, S * 0.3, fp); if (w1 <= 0.0) return vec3(1.0);',
    '  vec3 hc; vec4 c = lfCell(p / S, hc);',
    '  g = -c.xyz * w1 * 0.9;',
    '  vec3 t = (1.0 - 0.42 * smoothstep(0.42, 0.8, c.w)) / 0.89 * (0.86 + 0.28 * hc.x) * mix(vec3(0.93, 1.0, 1.08), vec3(1.1, 1.03, 0.84), hc.y);',
    '  float S2 = S * 0.22, w2 = 1.0 - smoothstep(S2 * 0.1, S2 * 0.24, fp);',
    '  if (w2 > 0.0) { vec3 h2; vec4 c2 = lfCell(p / S2, h2); float q = dot(c2.xyz, normalize(h2 - 0.499));',
    '    float lf = 1.0 - smoothstep(0.46, 0.56, sqrt(max(c2.w * c2.w - 0.82 * q * q, 0.0)));',
    '    g += (h2.zxy - 0.5) * lf * w2 * 1.3; t *= mix(1.0, mix(0.74, 0.88 + 0.3 * h2.x, lf) / 0.94, w2); }',
    '  return mix(vec3(1.0), t, w1);',
    '}'
  ].join('\n');
  // vertex: the leaf pattern's coordinates (object space at the instance's scale, so leaves keep their size, offset per
  // instance so no two crowns match), the kind, and a sway in the wind that grows toward the top
  var VERT_PRE = 'uniform float uWind; attribute float iKind; varying vec3 vLP; varying float vKind;\n';
  var VERT_BODY = [
    '#include <begin_vertex>',
    'vKind = iKind;',
    '#ifdef USE_INSTANCING',
    ' vec3 iS = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));',
    ' vLP = position * iS + fract(instanceMatrix[3].xyz * vec3(0.0731, 0.0517, 0.0617)) * 37.0;',
    ' vec3 iW = (modelMatrix * instanceMatrix[3]).xyz;',
    ' float sw = sin(uWind * 1.6 + iW.x * 0.31 + iW.z * 0.23) + 0.45 * sin(uWind * 2.9 + iW.x * 0.9 + iW.z * 0.4);',
    ' float hk = clamp(position.y + 0.5, 0.0, 1.0) * iKind;',
    ' transformed.x += sw * 0.03 * hk / max(iS.x, 0.3); transformed.z += sw * 0.02 * hk / max(iS.z, 0.3);',
    '#else',
    ' vLP = position;',
    '#endif'
  ].join('\n');

  RP.buildMaterials = function () {
    var low = RP.R.qname === 'low', leafU = { value: TEX.leafCells };
    RP.windU = { value: 0 };
    var m = RP.mat.leaves = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0 });
    m.onBeforeCompile = function (sh) {
      sh.uniforms.uWind = RP.windU; sh.uniforms.uLeafTex = leafU;
      sh.vertexShader = VERT_PRE + sh.vertexShader.replace('#include <begin_vertex>', VERT_BODY);
      sh.fragmentShader = 'varying vec3 vLP; varying float vKind;\n' + LEAF_GLSL + '\n' + TONE_GLSL + '\n' + sh.fragmentShader
        .replace('#include <color_fragment>', [
          '#include <color_fragment>',
          'vec3 lfG = vec3(0.0); vec3 lfPx = dFdx(vLP), lfPy = dFdy(vLP);',
          low ? '' : 'if (vKind > 0.5) diffuseColor.rgb *= lfTone(vLP, max(length(lfPx), length(lfPy)), lfG);'
        ].join('\n'))
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n if (vKind < 0.5) roughnessFactor = 0.38;')
        .replace('#include <normal_fragment_maps>', [
          '#include <normal_fragment_maps>',
          'if (vKind > 0.5) {',
          '  vec3 lfSx = dFdx(-vViewPosition), lfSy = dFdy(-vViewPosition);',
          '  vec3 lfR1 = cross(lfSy, normal), lfR2 = cross(normal, lfSx); float lfDet = dot(lfSx, lfR1);',
          '  normal = normalize(abs(lfDet) * normal - sign(lfDet) * (dot(lfG, lfPx) * lfR1 + dot(lfG, lfPy) * lfR2));',
          '}'
        ].join('\n'))
        .replace('#include <lights_fragment_end>', [
          '#include <lights_fragment_end>',
          'if (vKind > 0.5) {',
          '  vec3 lfT = diffuseColor.rgb * vec3(0.8, 1.0, 0.42) * RECIPROCAL_PI;',
          '  #if NUM_DIR_LIGHTS > 0',
          '    vec3 lfL = directionalLights[0].direction;',
          '    reflectedLight.directDiffuse += directionalLights[0].color * lfT * max(-dot(normal, lfL), 0.0) * (0.3 + 0.7 * pow(max(-dot(normalize(vViewPosition), lfL), 0.0), 4.0));',
          '  #endif',
          '  #if NUM_HEMI_LIGHTS > 0',
          '    reflectedLight.indirectDiffuse += hemisphereLights[0].skyColor * lfT * 0.6 * max(-dot(normal, hemisphereLights[0].direction), 0.0);',
          '  #endif',
          '}'
        ].join('\n'))
        .replace('#include <alphatest_fragment>', '#include <alphatest_fragment>\n' + RP.NEAR_FADE_GLSL(1.1, 3.0));
    };
    m.customProgramCacheKey = function () { return 'crown1' + (low ? 'L' : ''); };
    // shadows with holes where the leaf clumps part
    var dm = RP.mat.leavesDepth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking });
    dm.onBeforeCompile = function (sh) {
      sh.uniforms.uWind = RP.windU; sh.uniforms.uLeafTex = leafU;
      sh.vertexShader = VERT_PRE + sh.vertexShader.replace('#include <begin_vertex>', VERT_BODY);
      sh.fragmentShader = 'varying vec3 vLP; varying float vKind;\n' + LEAF_GLSL + '\n' + sh.fragmentShader.replace('#include <alphatest_fragment>',
        '#include <alphatest_fragment>\n if (vKind > 0.5) { vec3 hc; vec4 c = lfCell(vLP / 0.3, hc); if (c.w > 0.62 + 0.25 * hc.z) discard; }');
    };
    dm.customProgramCacheKey = function () { return 'crownD1'; };
  };

  // a dithered dissolve for whatever is between a and b metres from the camera (needs vViewPosition): leaves, and
  // in maptex.js the thin things a third-person camera ends up among (pergola beams, railings, lamp posts)
  RP.NEAR_FADE_GLSL = function (a, b) {
    return '{ float ign = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); if (ign > smoothstep(' + a.toFixed(2) + ', ' + b.toFixed(2) + ', length(vViewPosition))) discard; }';
  };
})();
