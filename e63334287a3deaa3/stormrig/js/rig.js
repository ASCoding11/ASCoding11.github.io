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
    /* 15 white  */ { c: 0xf4f2ec, r: .50, m: 0, k: .3, w: .3, u: 0x77736c }
  ];
  // the four things that can glow, each with its own colour and strength: 0 lens, 1 spark, 2 charge, 3 visor edge
  Rig.material = function (opts) {
    opts = opts || {}; var coat = opts.coat !== false && T.MeshPhysicalMaterial, m = coat ? new T.MeshPhysicalMaterial({ clearcoat: 1, clearcoatRoughness: .09 }) : new T.MeshStandardMaterial();
    var Z = ZONES.map(function (z, i) { return Object.assign({}, z, opts.zones && opts.zones[i]); });
    var A = [], B = [], C = [], n = Z.length;
    Z.forEach(function (z) { var c = lin(z.c), u = lin(z.u); A.push(new T.Vector4(c[0], c[1], c[2], z.r)); B.push(new T.Vector4(u[0], u[1], u[2], z.w)); C.push(new T.Vector4(z.m, z.k, z.p || 0, z.e === undefined ? -1 : z.e)); });
    var U = m.userData.u = { zA: { value: A }, zB: { value: B }, zC: { value: C }, tWear: { value: opts.wear || Rig.wear || null }, uGlow: { value: [new T.Vector4(1, .62, .22, 1), new T.Vector4(.45, .75, 1, 0), new T.Vector4(1, .66, .26, 1), new T.Vector4(.5, .85, 1, .5)] },
      uDirt: { value: opts.dirt === undefined ? .35 : opts.dirt }, uWet: { value: 0 }, uCharge: { value: 1 }, uFlash: { value: 0 }, uHero: { value: new T.Color(opts.hero || 0) }, uCut: { value: opts.cut || null } };
    m.envMapIntensity = opts.env === undefined ? 1 : opts.env; m.metalness = 1; m.roughness = 1;
    m.onBeforeCompile = function (s) {
      Object.keys(U).forEach(function (k) { if (U[k].value !== null) s.uniforms[k] = U[k]; });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 _mat; varying vec3 vRg; varying vec2 vRu; varying vec3 vRo; flat varying float vRz; flat varying float vRp;')
        .replace('#include <skinning_vertex>', '#ifdef USE_SKINNING\n transformed = ( bindMatrixInverse * ( boneMatX * ( bindMatrix * vec4( transformed, 1.0 ) ) ) ).xyz;\n#endif')
        .replace('#include <skinnormal_vertex>', '#ifdef USE_SKINNING\n objectNormal = mat3( boneMatX ) * objectNormal;\n#endif')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n vRz = _mat.x; vRp = _mat.w; vRg = vec3( _mat.y / 255., _mat.z / 255., 0. ); vRu = uv * 16.; vRo = position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', [
        '#include <common>', 'varying vec3 vRg; varying vec2 vRu; varying vec3 vRo; flat varying float vRz; flat varying float vRp;',
        'uniform vec4 zA[' + n + ']; uniform vec4 zB[' + n + ']; uniform vec4 zC[' + n + ']; uniform sampler2D tWear; uniform vec4 uGlow[4]; uniform float uDirt; uniform float uWet; uniform float uCharge; uniform float uFlash; uniform vec3 uHero;',
        'vec4 rgA, rgB, rgC, rgW; float rgRough, rgMetal, rgCoat; vec3 rgGlow;',
        'float rgH( float n ) { return fract( sin( n * 12.9898 ) * 43758.5453 ); }'].join('\n'))
        .replace('#include <color_fragment>', [
          'int zi = int( vRz + .5 ); rgA = zA[ zi ]; rgB = zB[ zi ]; rgC = zC[ zi ]; rgGlow = vec3( 0. );',
          'rgW = texture2D( tWear, vRu * 2.1 + rgH( vRp ) ); vec4 wB = texture2D( tWear, vRu * .55 + rgH( vRp + 7. ) );',
          'float ao = vRg.y, ed = vRg.x;',
          'vec3 col = rgA.rgb * ( 1. + ( rgH( vRp + 3. ) - .5 ) * .07 ) * ( .93 + .14 * wB.g ); rgRough = rgA.a; rgMetal = rgC.x; rgCoat = rgC.y;',
          // pattern 1: riveted, rusted plate. 2: woven webbing. 3: ribbed hose. 4: riveted plate somebody looks after
          'if ( rgC.z == 1. || rgC.z == 4. ) { float rn = wB.g * .62 + wB.a * .42 + ( rgW.g - .5 ) * .22; float ru = smoothstep( .54, .70, rn + ( .72 - ao ) * .22 - ( rgC.z == 4. ? .13 : 0. ) ) * .9; vec3 rc = mix( vec3( .085, .032, .016 ), vec3( .235, .085, .030 ), smoothstep( .25, .8, rgW.g * .7 + rgW.b * .3 ) ); col = mix( col, rc, ru ); rgRough = mix( rgRough, .9, ru ); rgMetal *= 1. - ru * .92; }',
          'else if ( rgC.z == 2. ) { vec2 w = vRu * 420.; float th = sin( w.x ) * sin( w.y + floor( w.x / 3.1416 ) * 3.1416 ); col *= .82 + .18 * th; }',
          // paint worn off the edges, deepest where the blotches are; scratches through the coat
          'float wn = smoothstep( .35, .8, ed * ( .35 + 1.15 * rgW.g ) + rgW.r * .15 ) * rgB.a; float sc = rgW.r * rgB.a * ( .25 + .5 * wB.g ); float un = clamp( wn + sc * .6, 0., 1. );',
          'col = mix( col, rgB.rgb, un ); rgRough = mix( rgRough, .42, un * ( 1. - rgMetal ) ); rgCoat *= 1. - un; rgRough += ( rgW.g - .5 ) * .16 + ( rgW.b - .5 ) * .06 + ( 1. - ao ) * .16;',
          // soot and salt settle where the sky cannot reach
          'float so = uDirt * smoothstep( .95, .35, ao + ( wB.g - .5 ) * .5 ); col *= mix( vec3( 1. ), vec3( .34, .30, .27 ), so * ( 1. - .4 * rgC.x ) ); rgCoat *= 1. - so * .8; rgRough = mix( rgRough, .85, so * .6 );',
          'col *= mix( 1., .72, uWet * ( 1. - rgMetal ) ); rgRough = mix( rgRough, .16, uWet * .55 );',
          'if ( rgC.w >= 0. ) { int g = int( rgC.w + .5 ); vec4 gl = uGlow[ g ]; float k = gl.a; if ( g == 2 ) k *= smoothstep( 0., .02, uCharge - vRg.x );  if ( g == 0 ) { k *= .75 + .25 * sin( vRu.y * 900. ); } rgGlow = gl.rgb * k; }',
          'diffuseColor.rgb = col;'].join('\n'))
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp( rgRough, .05, 1. );').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = rgMetal;')
        .replace('#include <normal_fragment_maps>', [
          '#include <normal_fragment_maps>', '{ vec3 dpx = dFdx( vViewPosition ), dpy = dFdy( vViewPosition ); float hh = rgW.b * .00003 * step( .5, rgA.a ) - rgW.r * .00005; float fd = smoothstep( 9., 2.5, length( vViewPosition ) );',
          ' if ( rgC.z == 1. || rgC.z == 4. ) hh += wB.g * .0011 + rgW.g * .0008 + rgW.b * .00012;',
          ' if ( fd > 0. ) { vec3 r1 = cross( dpy, normal ), r2 = cross( normal, dpx ); float dt = dot( dpx, r1 ); vec3 gr = sign( dt ) * ( dFdx( hh ) * r1 + dFdy( hh ) * r2 ); normal = normalize( mix( normal, normalize( abs( dt ) * normal + gr ), fd ) ); } }'].join('\n'))
        .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\n material.clearcoat = rgCoat;\n#endif')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += rgGlow + vec3( .6, .8, 1. ) * uFlash;')
        .replace('#include <aomap_fragment>', '#include <aomap_fragment>\n { float a = vRg.y; float am = mix( a, 1., .1 ); reflectedLight.indirectDiffuse *= am; reflectedLight.indirectSpecular *= mix( a * a, 1., .08 ); reflectedLight.directDiffuse *= mix( a, 1., .55 ); reflectedLight.directSpecular *= mix( a, 1., .4 ); float hv = saturate( dot( normal, normalize( vViewPosition ) ) ); reflectedLight.indirectSpecular += uHero * ( pow( 1. - hv, 2.6 ) * smoothstep( 0., .25, hv ) * ( .3 + .7 * a ) + .05 * a * diffuseColor.rgb );\n#ifdef USE_CLEARCOAT\n clearcoatSpecularIndirect *= mix( a * a, 1., .08 ); clearcoatSpecularDirect *= mix( a, 1., .4 );\n#endif\n }');
      Rig.oneBone(s); SR.R.light(s);
      if (opts.patch) opts.patch(s);
    };
    m.customProgramCacheKey = function () { return 'sr-rig-' + (coat ? 'c' : 's') + (opts.key || ''); };
    return m;
  };
  // every vertex belongs to exactly one plate, so fetch one matrix rather than blend four
  Rig.oneBone = function (s) { s.vertexShader = s.vertexShader.replace('#include <skinbase_vertex>', '#ifdef USE_SKINNING\n mat4 boneMatX = getBoneMatrix( skinIndex.x );\n#endif').replace('#include <skinning_vertex>', '#ifdef USE_SKINNING\n transformed = ( bindMatrixInverse * ( boneMatX * ( bindMatrix * vec4( transformed, 1.0 ) ) ) ).xyz;\n#endif'); };
  Rig.depthMaterial = function () { var m = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }); m.onBeforeCompile = Rig.oneBone; m.customProgramCacheKey = function () { return 'sr-rig-depth'; }; return m; };

  // ---------------------------------------------------------------- loading
  Rig.protos = {};
  Rig.parse = function (gltf, name) {
    var P = { name: name, lods: [], plates: null, extra: {} };
    gltf.scene.traverse(function (o) {
      if (o.userData && o.userData.plates) { P.plates = o.userData.plates; P.extra = o.userData; }
      if (!o.isMesh) return; var g = o.geometry, a = g.attributes._mat, n = a.count, si = new Uint8Array(n * 4), sw = new Uint8Array(n * 4);
      for (var i = 0; i < n; i++) { si[i * 4] = a.getW(i); sw[i * 4] = 255; }
      g.setAttribute('skinIndex', new T.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(sw, 4, true)); g.boundingSphere = new T.Sphere(new V3(0, 1, 0), 2.6); P.lods.push(g);
    });
    P.index = {}; P.plates.forEach(function (p, i) { P.index[p.name] = i; p.pivot = new V3().fromArray(p.pivot); if (p.axis) p.axis = new V3().fromArray(p.axis).normalize(); p.out = new V3().fromArray(p.out || [0, 0, 1]); });
    return Rig.protos[name] = P;
  };

  // ---------------------------------------------------------------- one rig in the world
  var dummy = new T.Bone(), I4 = new M4(), mA = new M4(), mB = new M4(), vA = new V3(), qA = new Q4(), one = new V3(1, 1, 1);
  Rig.make = function (P, mat, o) {
    o = o || {}; var n = P.plates.length, bones = []; for (var i = 0; i < n; i++) bones.push(dummy);
    var sk = new T.Skeleton(bones, bones.map(function () { return I4; })); sk.update = function () { if (sk.boneTexture) sk.boneTexture.needsUpdate = true; }; // plates write the matrices themselves
    var mk = function (g) { var m = new T.SkinnedMesh(g, mat); m.bindMode = 'detached'; m.bind(sk, I4); m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true; m.customDepthMaterial = Rig.depth || (Rig.depth = Rig.depthMaterial()); return m; };
    var R = { proto: P, mat: mat, u: mat.userData.u, skeleton: sk, meshes: P.lods.map(mk), group: new T.Group(), plates: [], by: {} };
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
