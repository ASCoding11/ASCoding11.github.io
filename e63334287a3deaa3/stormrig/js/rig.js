/* Stormrig: rigs. A rig (a suit of armour, a machine, a bench full of parts) is ONE skinned mesh whose "bones" are its plates.
   Every plate follows a body joint (or stands still) and can be moved by itself: folded, slid, thrown off, bolted on. The
   paint comes from a table of zones, with edge wear, soot in the corners and a clear coat, so nothing here needs a texture
   of its own. Models are made by tools/rigs. */
(function () {
  'use strict';
  var SR = window.SR = window.SR || {}, T = window.THREE, Rig = SR.Rig = {};
  var M4 = T.Matrix4, V3 = T.Vector3, Q4 = T.Quaternion;

  function lin(h) { var f = function (v) { v /= 255; return v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return [f(h >> 16 & 255), f(h >> 8 & 255), f(h & 255)]; }
  Rig.lin = lin;
  // zone: colour, roughness, metalness, clear coat, how much the edges wear, what shows under the paint, pattern, glow
  var ZONES = Rig.ZONES = [
    /* 0 shell   */ { c: 0xdfd7c6, r: .36, m: 0, k: 1, w: .55, u: 0x6d6a66 },
    /* 1 under   */ { c: 0x141c2c, r: .46, m: .15, k: .7, w: .5, u: 0x59606c },
    /* 2 trim    */ { c: 0xe8541a, r: .42, m: 0, k: .8, w: .5, u: 0x5c4a40 },
    /* 3 steel   */ { c: 0x8d949c, r: .34, m: 1, k: 0, w: .3, u: 0xd5dade },
    /* 4 brass   */ { c: 0xb98a3c, r: .30, m: 1, k: 0, w: .45, u: 0xf0cf86 },
    /* 5 rubber  */ { c: 0x15171b, r: .78, m: 0, k: 0, w: .15, u: 0x2b2e33 },
    /* 6 glass   */ { c: 0x05090d, r: .07, m: .2, k: 1, w: 0, u: 0x05090d },
    /* 7 lens    */ { c: 0x3a2a10, r: .10, m: 0, k: 1, w: 0, u: 0x3a2a10, e: 0 },
    /* 8 spark   */ { c: 0x1a2430, r: .30, m: .8, k: 0, w: 0, u: 0x1a2430, e: 1 },
    /* 9 iron    */ { c: 0x3b3f44, r: .58, m: .85, k: 0, w: .8, u: 0x8b8f94, p: 1 },
    /* 10 patch  */ { c: 0x7c2f22, r: .62, m: 0, k: .1, w: 1, u: 0x4a4744, p: 1 },
    /* 11 strap  */ { c: 0xd2571c, r: .86, m: 0, k: 0, w: .3, u: 0x8c3c18, p: 2 },
    /* 12 copper */ { c: 0xa85d38, r: .33, m: 1, k: 0, w: .4, u: 0xe2a07c },
    /* 13 dark   */ { c: 0x0c0e12, r: .62, m: .3, k: 0, w: .25, u: 0x33373d },
    /* 14 charge */ { c: 0x10141a, r: .30, m: 0, k: .5, w: 0, u: 0x10141a, e: 2 },
    /* 15 white  */ { c: 0xf4f2ec, r: .50, m: 0, k: .3, w: .3, u: 0x77736c },
    /* 16 rim    */ { c: 0xe8541a, r: .42, m: 0, k: .8, w: .5, u: 0x5c4a40 }     // trim (2) that shows for two or three millimetres round a plate
  ];
  Rig.px = { value: .002 };        // how much of the world one dot of the picture covers, a metre away (fx.js keeps it)
  // the four things that can glow, each with its own colour and strength: 0 lens, 1 spark, 2 charge, 3 visor edge
  Rig.material = function (opts) {
    opts = opts || {}; var coat = opts.coat !== false && T.MeshPhysicalMaterial, m = coat ? new T.MeshPhysicalMaterial({ clearcoat: 1, clearcoatRoughness: .09 }) : new T.MeshStandardMaterial();
    var Z = ZONES.map(function (z, i) { return Object.assign({}, z, opts.zones && opts.zones[i]); });
    var A = [], B = [], C = [], n = Z.length;
    Z.forEach(function (z) { var c = lin(z.c), u = lin(z.u); A.push(new T.Vector4(c[0], c[1], c[2], z.r)); B.push(new T.Vector4(u[0], u[1], u[2], z.w)); C.push(new T.Vector4(z.m, z.k, z.p || 0, z.e === undefined ? -1 : z.e)); });
    var U = m.userData.u = { zA: { value: A }, zB: { value: B }, zC: { value: C }, tWear: { value: opts.wear || Rig.wear || null }, uGlow: { value: [new T.Vector4(1, .62, .22, 1), new T.Vector4(.45, .75, 1, 0), new T.Vector4(1, .66, .26, 1), new T.Vector4(.5, .85, 1, .5)] },
      uDirt: { value: opts.dirt === undefined ? .35 : opts.dirt }, uSoot: { value: 0 }, uWet: { value: 0 }, uCharge: { value: 1 }, uFlash: { value: 0 }, uHit: { value: new T.Vector4(0, 0, -99, 0) }, uHitR: { value: 1 }, uHero: { value: new T.Color(opts.hero || 0) }, uCut: { value: opts.cut || null }, uPx: Rig.px };
    m.userData.zones = function (o) { ZONES.forEach(function (z, i) { z = Object.assign({}, z, o && o[i]); var c = lin(z.c), u = lin(z.u); A[i].set(c[0], c[1], c[2], z.r); B[i].set(u[0], u[1], u[2], z.w); }); };   // other colours on plates that are already made
    m.envMapIntensity = opts.env === undefined ? 1 : opts.env; m.metalness = 1; m.roughness = 1;
    m.onBeforeCompile = function (s) {
      Object.keys(U).forEach(function (k) { if (U[k].value !== null) s.uniforms[k] = U[k]; });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uPx; attribute vec4 _mat; varying vec3 vRg; varying vec2 vRu; varying vec3 vRo; flat varying float vRz; flat varying float vRp;')
        // a rim is two or three millimetres of colour round a plate. From where the hero is played that is a third of a dot, and comes out as dashes that crawl: so its
        // outer edge moves out until it is a good dot wide (the panel under it is one skin, nothing tears)
        .replace('#include <skinning_vertex>', '#ifdef USE_SKINNING\n transformed = ( bindMatrixInverse * ( boneMatX * ( bindMatrix * vec4( transformed, 1.0 ) ) ) ).xyz;\n#endif' + (opts.fine ? '\n if ( _mat.x > 15.5 && _mat.y > 128. ) transformed += objectNormal * clamp( - uPx * 1.15 * ( modelViewMatrix * vec4( transformed, 1.0 ) ).z - .0026, 0., .011 );' : ''))
        .replace('#include <skinnormal_vertex>', '#ifdef USE_SKINNING\n objectNormal = mat3( boneMatX ) * objectNormal;\n#endif')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n vRz = _mat.x; vRp = _mat.w; vRg = vec3( _mat.y / 255., _mat.z / 255., 0. ); vRu = uv * 16.; vRo = position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', [
        '#include <common>', 'varying vec3 vRg; varying vec2 vRu; varying vec3 vRo; flat varying float vRz; flat varying float vRp;\n' + SR.R.keep('vRg', 1),
        'uniform vec4 zA[' + n + ']; uniform vec4 zB[' + n + ']; uniform vec4 zC[' + n + ']; uniform sampler2D tWear; uniform vec4 uGlow[4]; uniform float uDirt; uniform float uSoot; uniform float uWet; uniform float uCharge; uniform float uFlash; uniform vec4 uHit; uniform float uHitR; uniform vec3 uHero;',
        'vec4 rgA, rgB, rgC, rgW; float rgRough, rgMetal, rgCoat; vec3 rgGlow;',
        'float rgH( float n ) { return fract( sin( n * 12.9898 ) * 43758.5453 ); }'].join('\n'))
        .replace('#include <color_fragment>', [
          'int zi = int( vRz + .5 ); rgA = zA[ zi ]; rgB = zB[ zi ]; rgC = zC[ zi ]; rgGlow = vec3( 0. );',
          'rgW = texture2D( tWear, vRu * 2.1 + rgH( vRp ) ); vec4 wB = texture2D( tWear, vRu * .55 + rgH( vRp + 7. ) );',
          'float ao = vRg.y, ed = vRg.x, thin = 0.;',
          // bevels are two or three millimetres wide too: where that is less than a dot of the picture nothing that narrow glints, and no paint is worn off it. A rim goes a little
          // darker with distance, and is as dark as the gap it is in only from very far away (opts.fine: how much wider than the light suit's they are)
          opts.fine ? 'float px = .5 * ( abs( dFdx( vViewPosition.x ) ) + abs( dFdy( vViewPosition.y ) ) ) / ' + opts.fine.toFixed(2) + '; thin = ( zi == 16 ? 1. : smoothstep( .3, .7, ed ) ) * smoothstep( .0013, .0034, px ); if ( zi == 16 ) { ao = mix( ao, 1., .5 ); rgA.rgb = mix( rgA.rgb, zA[ 1 ].rgb, .25 * smoothstep( .004, .010, px ) + .67 * smoothstep( .010, .024, px ) ); } else if ( zi == 3 || zi == 4 || zi == 12 ) rgA.rgb *= 1. - thin * .6;' : '',
          'vec3 col = rgA.rgb * ( 1. + ( rgH( vRp + 3. ) - .5 ) * .07 ) * ( .93 + .14 * wB.g ); rgRough = rgA.a; rgMetal = rgC.x; rgCoat = rgC.y;',
          // pattern 1: riveted, rusted plate. 2: woven webbing. 3: ribbed hose. 4: riveted plate somebody looks after
          'if ( rgC.z == 1. || rgC.z == 4. ) { float rn = wB.g * .62 + wB.a * .42 + ( rgW.g - .5 ) * .22; float ru = smoothstep( .54, .70, rn + ( .72 - ao ) * .22 - ( rgC.z == 4. ? .13 : 0. ) ) * .9; vec3 rc = mix( vec3( .085, .032, .016 ), vec3( .235, .085, .030 ), smoothstep( .25, .8, rgW.g * .7 + rgW.b * .3 ) ); col = mix( col, rc, ru ); rgRough = mix( rgRough, .9, ru ); rgMetal *= 1. - ru * .92; }',
          'else if ( rgC.z == 2. ) { vec2 w = vRu * 420.; float th = sin( w.x ) * sin( w.y + floor( w.x / 3.1416 ) * 3.1416 ); col *= .82 + .18 * th; }',
          // paint worn off the edges, deepest where the blotches are; scratches through the coat
          'float wn = smoothstep( .35, .8, ed * ( .35 + 1.15 * rgW.g ) + rgW.r * .15 ) * rgB.a * ( 1. - thin ); float sc = rgW.r * rgB.a * ( .25 + .5 * wB.g ); float un = clamp( wn + sc * .6, 0., 1. );',
          'col = mix( col, rgB.rgb, un ); rgRough = mix( rgRough, .42, un * ( 1. - rgMetal ) ); rgCoat *= 1. - un; rgRough += ( rgW.g - .5 ) * .16 + ( rgW.b - .5 ) * .06 + ( 1. - ao ) * .16;',
          // soot and salt settle where the sky cannot reach
          'float so = uDirt * smoothstep( .95, .35, ao + ( wB.g - .5 ) * .5 ); col *= mix( vec3( 1. ), vec3( .34, .30, .27 ), so * ( 1. - .4 * rgC.x ) ); rgCoat *= 1. - so * .8; rgRough = mix( rgRough, .85, so * .6 );',
          // what fire and shot have left on it: it spreads in blotches, from the corners out
          'if ( uSoot > .004 ) { float st = mix( .74, .36, uSoot ), sb = smoothstep( st, st + .15, wB.g * .62 + wB.a * .42 + ( rgW.g - .5 ) * .2 + ( .8 - ao ) * .3 ) * min( 1., uSoot * 4. ); col = mix( col, vec3( .020, .017, .015 ), sb * .80 ); rgCoat *= 1. - sb; rgRough = mix( rgRough, .92, sb * .9 ); rgMetal *= 1. - sb * .6; }',
          'col *= mix( 1., .72, uWet * ( 1. - rgMetal ) ); rgRough = mix( rgRough, .16, uWet * .55 );',
          'rgCoat *= 1. - thin; rgRough = mix( rgRough, max( rgRough, .75 ), thin ); rgMetal *= 1. - thin * .5;',
          'if ( rgC.w >= 0. ) { int g = int( rgC.w + .5 ); vec4 gl = uGlow[ g ]; float k = gl.a; if ( g == 2 ) k *= smoothstep( 0., .02, uCharge - vRg.x );  if ( g == 0 ) { k *= .75 + .25 * sin( vRu.y * 900. ); } rgGlow = gl.rgb * k; }',
          'diffuseColor.rgb = col;'].join('\n'))
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp( rgRough, .05, 1. );').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = rgMetal;')
        .replace('#include <normal_fragment_maps>', [
          '#include <normal_fragment_maps>', '{ vec3 dpx = dFdx( vViewPosition ), dpy = dFdy( vViewPosition ); float hh = rgW.b * .00003 * step( .5, rgA.a ) - rgW.r * .00005; float fd = smoothstep( 9., 2.5, length( vViewPosition ) );',
          ' if ( rgC.z == 1. || rgC.z == 4. ) hh += wB.g * .0011 + rgW.g * .0008 + rgW.b * .00012;',
          ' if ( fd > 0. ) { vec3 r1 = cross( dpy, normal ), r2 = cross( normal, dpx ); float dt = dot( dpx, r1 ); vec3 gr = sign( dt ) * ( dFdx( hh ) * r1 + dFdy( hh ) * r2 ), nb = abs( dt ) * normal + gr; float nl = length( nb ); if ( nl > 1e-9 ) normal = normalize( mix( normal, nb / nl, fd ) ); } }'].join('\n'))
        .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\n material.clearcoat = rgCoat;\n#endif')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += rgGlow' + (opts.facet ? ' * ( .10 + 1.7 * pow( 1. - saturate( dot( normal, normalize( vViewPosition ) ) ), 1.5 ) + .5 * smoothstep( .012, .0, length( vRo.xy ) ) )' : '') + ' + vec3( .6, .8, 1. ) * uFlash;\n'
          // a blow: the iron lights up round the place that was struck, along its edges, and is dark again before you have seen it (uHit: where, as the eye sees it, and how hard)
          + ' if ( uHit.w > .003 ) { vec3 hq = ( vViewPosition + uHit.xyz ) / uHitR; totalEmissiveRadiance += vec3( 1., .60, .26 ) * uHit.w * exp( - dot( hq, hq ) * 1.6 ) * ( .035 + 1.7 * vRg.x * vRg.x + 1.1 * pow( 1. - saturate( dot( normal, normalize( vViewPosition ) ) ), 2. ) ); }')
        .replace('#include <aomap_fragment>', '#include <aomap_fragment>\n { float a = vRg.y; float am = mix( a, 1., .1 ); reflectedLight.indirectDiffuse *= am; reflectedLight.indirectSpecular *= mix( a * a, 1., .08 ); reflectedLight.directDiffuse *= mix( a, 1., .55 ); reflectedLight.directSpecular *= mix( a, 1., .4 ); float hv = saturate( dot( normal, normalize( vViewPosition ) ) ); vec3 hb = normalize( viewMatrix[ 1 ].xyz * .85 - vec3( 0., 0., .6 ) ); float hk = 1. - smoothstep( .22, .8, length( fwidth( normal ) ) ), hu = saturate( dot( normal, hb ) ); reflectedLight.indirectSpecular += uHero * ( ( pow( hu, 1.6 ) * .9 + pow( 1. - hv, 3. ) * .35 ) * smoothstep( 0., .3, hv ) * hk * ( .3 + .7 * a ) + .07 * a * diffuseColor.rgb );\n#ifdef USE_CLEARCOAT\n clearcoatSpecularIndirect *= mix( a * a, 1., .08 ); clearcoatSpecularDirect *= mix( a, 1., .4 );\n#endif\n }');
      // the lamp a suit wears stands inside its own outline and there are no shadows from it: it would light every ledge of the suit from within
      if (opts.fine) s.fragmentShader = s.fragmentShader.replace('#include <lights_pars_begin>', T.ShaderChunk.lights_pars_begin.replace(/light\.color = pointLight\.color([^;]*);/, 'light.color = pointLight.color$1 * ( pointLight.decay > 2.005 ? smoothstep( .5, 1.2, lightDistance ) : 1. );'));
      Rig.oneBone(s); SR.R.light(s); if (opts.see) SR.R.giveWay(s, opts.see); if (opts.lens) SR.R.lens(s, .62, 1.1);   // (see: a machine that gives way when it stands between the eye and the hero; lens: what the hero wears)
      if (opts.patch) opts.patch(s);
    };
    m.customProgramCacheKey = function () { return 'sr-rig-' + (coat ? 'c' : 's') + (opts.key || '') + (opts.facet ? 'f' : '') + (opts.see ? 'w' + opts.see : '') + (opts.lens ? 'l' : '') + (opts.fine || ''); };
    return m;
  };
  // something small made here rather than in Blender, in the same paint: parts = [[geometry, zone, x, y, z, turn x, turn y, turn z, edge wear 0..1], ...]
  Rig.bake = function (parts) {
    var P = [], N = [], U = [], K = [], I = [], m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(0, 0, 0, 'YXZ'), v = new T.Vector3(), n = new T.Vector3(), nm = new T.Matrix3(), one = new T.Vector3(1, 1, 1), base = 0;
    parts.forEach(function (p, k) {
      var g = p[0], a = g.attributes.position, b = g.attributes.normal, z = g.attributes._zone, i; m.compose(v.set(p[2] || 0, p[3] || 0, p[4] || 0), p[5] && p[5].isQuaternion ? p[5] : q.setFromEuler(e.set(p[5] || 0, p[6] || 0, p[7] || 0)), one); nm.getNormalMatrix(m);
      for (i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i); n.fromBufferAttribute(b, i); var ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z); U.push((ax > ay && ax > az ? v.z : v.x) / 16, (ay > ax && ay > az ? v.z : v.y) / 16); v.applyMatrix4(m); n.applyMatrix3(nm).normalize(); P.push(v.x, v.y, v.z); N.push(n.x, n.y, n.z); K.push(z ? z.getX(i) : p[1], Math.round((p[8] == null ? .35 : p[8]) * 255), 238, k % 251); }
      if (g.index) for (i = 0; i < g.index.count; i++) I.push(g.index.getX(i) + base); else for (i = 0; i < a.count; i++) I.push(i + base); base += a.count;
    });
    var o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); o.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); o.setAttribute('_mat', new T.Uint8BufferAttribute(K, 4)); o.setIndex(I); o.computeBoundingSphere(); return o;
  };
  // a round bar from one point to another, for the same
  Rig.bar = function (a, b, r0, r1, zone, sides) { var d = new T.Vector3().subVectors(b, a), L = d.length(), g = new T.CylinderGeometry(r1 == null ? r0 : r1, r0, L, sides || 8, 1); return [g, zone, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()), 0, 0, .2]; };
  // every vertex belongs to exactly one plate, so fetch one matrix rather than blend four
  Rig.oneBone = function (s) { s.vertexShader = s.vertexShader.replace('#include <skinbase_vertex>', '#ifdef USE_SKINNING\n mat4 boneMatX = getBoneMatrix( skinIndex.x );\n#endif').replace('#include <skinning_vertex>', '#ifdef USE_SKINNING\n transformed = ( bindMatrixInverse * ( boneMatX * ( bindMatrix * vec4( transformed, 1.0 ) ) ) ).xyz;\n#endif'); };
  Rig.depthMaterial = function () { var m = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }); m.onBeforeCompile = Rig.oneBone; m.customProgramCacheKey = function () { return 'sr-rig-depth'; }; return m; };

  // ---------------------------------------------------------------- loading
  Rig.protos = {};
  // the fine one and the plain one in one geometry: the picture draws the first, its shadow only needs the second
  function flat(p) { if (!p.isInterleavedBufferAttribute) return p; var d = p.data, s = p.itemSize, x = new d.array.constructor(p.count * s), i, j; for (i = 0; i < p.count; i++) for (j = 0; j < s; j++) x[i * s + j] = d.array[i * d.stride + p.offset + j]; return { array: x, itemSize: s, normalized: p.normalized }; }
  function both(a, b) {
    var g = new T.BufferGeometry(), na = a.attributes.position.count, k, x, i; for (k in a.attributes) { var p = a.attributes[k], q = b.attributes[k]; if (!q) continue; p = flat(p); q = flat(q); if (p.array.constructor !== q.array.constructor || p.itemSize !== q.itemSize || p.normalized !== q.normalized) return null; x = new p.array.constructor(p.array.length + q.array.length); x.set(p.array); x.set(q.array, p.array.length); g.setAttribute(k, new T.BufferAttribute(x, p.itemSize, p.normalized)); }
    x = new Uint32Array(a.index.count + b.index.count); x.set(a.index.array); for (i = 0; i < b.index.count; i++) x[a.index.count + i] = b.index.array[i] + na; g.setIndex(new T.BufferAttribute(x, 1)); g.boundingSphere = a.boundingSphere; g.n0 = a.index.count; g.n1 = b.index.count; return g;
  }
  Rig.parse = function (gltf, name) {
    var P = { name: name, lods: [], plates: null, extra: {} };
    gltf.scene.traverse(function (o) {
      if (o.userData && o.userData.plates) { P.plates = o.userData.plates; P.extra = o.userData; }
      if (!o.isMesh) return; var g = o.geometry, a = g.attributes._mat, n = a.count, si = new Uint8Array(n * 4), sw = new Uint8Array(n * 4);
      for (var i = 0; i < n; i++) { si[i * 4] = a.getW(i); sw[i * 4] = 255; }
      g.setAttribute('skinIndex', new T.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(sw, 4, true)); g.boundingSphere = new T.Sphere(new V3(0, 1, 0), 2.6); P.lods.push(g);
    });
    if (P.lods.length > 1) P.both = both(P.lods[0], P.lods[1]);
    P.index = {}; P.plates.forEach(function (p, i) { P.index[p.name] = i; p.pivot = new V3().fromArray(p.pivot); if (p.axis) p.axis = new V3().fromArray(p.axis).normalize(); p.out = new V3().fromArray(p.out || [0, 0, 1]); });
    return Rig.protos[name] = P;
  };

  // Some plates of a rig by themselves (what lies on the bench, what Kit carries): a geometry with only those in it, made once and kept. Without it a
  // helmet on a shelf would cost as much to draw as the whole suit
  Rig.cut = function (P, names) {
    var key = names.slice().sort().join(' '), all = P.cuts || (P.cuts = {}); if (all[key]) return all[key];
    var s = P.both || P.lods[0], n0 = P.both ? s.n0 : s.index.count, m = s.attributes._mat, ix = s.index, want = {}, map = new Int32Array(m.count).fill(-1), I = [], V = [], m0 = -1, i, j, v, k, g = new T.BufferGeometry(); names.forEach(function (n) { want[P.index[n]] = 1; });
    for (i = 0; i < ix.count; i += 3) { if (i === n0) m0 = I.length; if (!want[m.getW(ix.getX(i))]) continue; for (j = 0; j < 3; j++) { v = ix.getX(i + j); if (map[v] < 0) { map[v] = V.length; V.push(v); } I.push(map[v]); } } if (m0 < 0) m0 = I.length;
    for (k in s.attributes) { var a = flat(s.attributes[k]), w = a.itemSize, x = new a.array.constructor(V.length * w); for (i = 0; i < V.length; i++) for (j = 0; j < w; j++) x[i * w + j] = a.array[V[i] * w + j]; g.setAttribute(k, new T.BufferAttribute(x, w, a.normalized)); }
    g.setIndex(new T.BufferAttribute(V.length > 65535 ? new Uint32Array(I) : new Uint16Array(I), 1)); g.boundingSphere = s.boundingSphere; g.n0 = m0; g.n1 = I.length - m0; g.userData.keep = true; return all[key] = g;
  };

  // ---------------------------------------------------------------- one rig in the world
  var dummy = new T.Bone(), I4 = new M4(), mA = new M4(), mB = new M4(), vA = new V3(), qA = new Q4(), one = new V3(1, 1, 1);
  Rig.make = function (P, mat, o) {
    o = o || {}; var n = P.plates.length, bones = []; for (var i = 0; i < n; i++) bones.push(dummy);
    var sk = new T.Skeleton(bones, bones.map(function () { return I4; })); sk.update = function () { if (sk.boneTexture) sk.boneTexture.needsUpdate = true; }; // plates write the matrices themselves
    var mk = function (g) { var m = new T.SkinnedMesh(g, mat); m.bindMode = 'detached'; m.bind(sk, I4); m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true; m.customDepthMaterial = Rig.depth || (Rig.depth = Rig.depthMaterial()); return m; };
    var R = { proto: P, mat: mat, u: mat.userData.u, skeleton: sk, meshes: (o.only ? [Rig.cut(P, o.only)] : P.lods).map(mk), group: new T.Group(), plates: [], by: {} }, B = o.only ? Rig.cut(P, o.only) : P.both; if (B && B.n1) { R.meshes[0].geometry = B; R.meshes[0].onBeforeRender = function () { B.setDrawRange(0, B.n0); }; R.meshes[0].onBeforeShadow = function () { B.setDrawRange(B.n0, B.n1); }; }
    R.meshes.forEach(function (m, i) { m.visible = i === 0; R.group.add(m); });
    P.plates.forEach(function (p, i) { var q = { i: i, def: p, joint: p.joint, on: true, pos: new V3(), rot: new Q4(), turn: 0, slide: 0, scale: 1, free: null, m: new M4() }; R.plates.push(q); R.by[p.name] = q; });
    R.lod = function (k) { R.meshes.forEach(function (m, i) { m.visible = i === k; }); };
    /* joints(name) -> Matrix4 taking bind space to the space the mesh is drawn in (joint matrix x inverse bind matrix) */
    R.update = function (joints) {
      var a = sk.boneMatrices;
      for (var i = 0; i < n; i++) {
        var q = R.plates[i], p = q.def, m = q.m;
        if (!q.on) { a.fill(0, i * 16, i * 16 + 16); a[i * 16 + 15] = 1; continue; }
        if (q.free) m.copy(q.free); else { if (joints) m.copy(joints(q.joint, p)); else m.identity(); }
        // its own movement, round its pivot: a hinge (turn), a slide, a loose offset
        if (q.turn || q.slide || q.scale !== 1 || q.pos.lengthSq() || Math.abs(q.rot.w) < .999999) {
          vA.copy(p.pivot).add(q.pos); if (q.slide && p.slide) vA.addScaledVector(p.slideV || (p.slideV = new V3().fromArray(p.slide)), q.slide);
          qA.copy(q.rot); if (q.turn && p.axis) qA.multiply(R._q.setFromAxisAngle(p.axis, q.turn)); mA.compose(vA, qA, R._s.setScalar(q.scale)); mB.makeTranslation(-p.pivot.x, -p.pivot.y, -p.pivot.z); m.multiply(mA).multiply(mB);
        }
        m.toArray(a, i * 16);
      }
      if (sk.boneTexture) sk.boneTexture.needsUpdate = true;
    };
    R._q = new Q4(); R._s = new V3();
    R.dispose = function () { sk.dispose(); };
    R.update(null); return R;
  };
})();
