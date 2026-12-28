/*
 * What the world is made of (TW.Mat). Twenty-four surfaces, scanned and drawn, in one texture array (assets/world/world.alb/nr.webp, made by
 * tools/world/textures.py), so a whole hall or village is one material: every corner of a mesh says which surface it is.
 *
 *   TW.Mat.load(prog) -> Promise                 the textures, half size on the low setting
 *   TW.Mat.world()  buildings and props: attributes uv (in tiles), color (tint x .5, openness), _mat (surface, wet, glow, 0)
 *   TW.Mat.ground(o) grass, mud, shingle and snow, painted on the corners; rock where it is steep
 *   TW.Mat.rock(o)  caves and cliffs, textured from three sides by position; o { side, top, topM, sideM, cave }
 *   TW.Mat.level(name, prog) -> Promise {root, dyn, data}   a world file: the still parts by chunk, the moving parts by name
 */
(function () {
  'use strict';
  var T = THREE, M = TW.M, Mt = TW.Mat = {}, R = TW.R, COLS = 4, S = 512;
  Mt.N = ['ROCK', 'CLIFF', 'MUD', 'PEBBLE', 'GRASS', 'TURF', 'PLANKS', 'TIMBER', 'BARK', 'BIRCH', 'STONE', 'THATCH', 'DAUB', 'SHAKE', 'SNOW', 'ICE', 'IRON', 'PLATE', 'WOOL', 'PAINT', 'LEATHER', 'FUR', 'SAND', 'CARVE']; Mt.L = {}; Mt.N.forEach(function (n, i) { Mt.L[n] = i; });
  var U = Mt.u = { tAlb: { value: null }, tNR: { value: null }, uGlowK: { value: 1 }, uTime: { value: 0 }, uSeeP: { value: new T.Vector4() } }, url = 'assets/world/', got = null;
  function bitmap(u) { return fetch(u).then(function (r) { if (!r.ok) throw new Error(u + ' ' + r.status); return r.blob(); }).then(function (b) { return createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); }); }
  Mt.pixels = function (u, w, h) { return bitmap(u).then(function (im) { var c = document.createElement('canvas'); c.width = w || im.width; c.height = h || im.height; var g = c.getContext('2d', { willReadFrequently: true, colorSpace: 'srgb' }); g.drawImage(im, 0, 0, c.width, c.height); if (im.close) im.close(); return g.getImageData(0, 0, c.width, c.height); }); };
  Mt.load = function (prog) {
    if (got) return got; var s = R.q.small ? 256 : S, n = Mt.N.length, rows = Math.ceil(n / COLS); function arr(f) { return Mt.pixels(url + f, COLS * s, rows * s).then(function (d) {
      var out = new Uint8Array(s * s * 4 * n), src = new Uint8Array(d.data.buffer), w = COLS * s * 4; for (var i = 0; i < n; i++) { var x0 = (i % COLS) * s * 4, y0 = (i / COLS | 0) * s; for (var y = 0; y < s; y++) out.set(src.subarray((y0 + y) * w + x0, (y0 + y) * w + x0 + s * 4), (i * s + (s - 1 - y)) * s * 4); }
      var t = new T.DataArrayTexture(out, s, s, n); t.format = T.RGBAFormat; t.type = T.UnsignedByteType; t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = R.q.aniso || 4; t.needsUpdate = true; t.onUpdate = function () { t.image.data = null; t.onUpdate = null; }; if (prog) prog(.5); return t; }); }
    return got = Promise.all([arr('world.alb.webp'), arr('world.nr.webp')]).then(function (a) { U.tAlb.value = a[0]; U.tNR.value = a[1]; });
  };
  var HEAD = ['uniform highp sampler2DArray tAlb; uniform highp sampler2DArray tNR; uniform sampler2D tNoise; uniform float uWetW; uniform float uGlowK; uniform float uTime;',
    'vec3 lin(vec3 c){ return c * (c * (c * 0.305306011 + 0.682171111) + 0.012522878); }',
    // bump a normal by a tile\'s slope, from how position and tile move across the screen
    'vec3 bumped(vec3 N, vec3 p, vec2 uv, vec2 b){ vec3 dpx = dFdx(p), dpy = dFdy(p); vec2 dx = dFdx(uv), dy = dFdy(uv); vec3 a = cross(dpy, N), c = cross(N, dpx); vec3 Tn = a * dx.x + c * dy.x, Bn = a * dx.y + c * dy.y; float k = inversesqrt(max(max(dot(Tn, Tn), dot(Bn, Bn)), 1e-12)); return normalize(N + (Tn * b.x + Bn * b.y) * k); }'].join('\n');
  function std(o) { var m = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0 }); m.envMapIntensity = .6; for (var k in o || {}) m[k] = o[k]; return m; }
  function wire(m, key, fn) { m.onBeforeCompile = function (sh) { for (var k in U) sh.uniforms[k] = U[k]; sh.uniforms.tNoise = { value: R.noise }; sh.uniforms.uWetW = R.wet; R.light(sh); fn(sh); }; m.customProgramCacheKey = function () { return 'tww-' + key; }; return m; }
  Mt.wire = wire; Mt.std = std;
  var DIRT = ['float gw = 0.0;'].join('\n');

  // ---------------------------------------------------------------- buildings and props
  // o.see: the same, but what stands between the view and the hero (uSeeP: his chest, and how far it has gone) dissolves in a grain, a little left of it.
  // Only for what can be in the way (K.slim in kit.js): a surface that can have holes costs more to draw
  var SEE = ['if ( uSeeP.w > 0.0 ) { vec3 sa = vWp - cameraPosition, sb = uSeeP.xyz - cameraPosition; float st = dot( sa, sb ) / dot( sb, sb ); vec3 so = sa - sb * st; so.y = max( 0.0, abs( so.y ) - 0.75 * st );',
    ' float sk = smoothstep( 1.25, 0.6, length( so ) / max( st, 0.05 ) ) * smoothstep( 0.97, 0.88, st ) * smoothstep( uSeeP.y - 0.9, uSeeP.y - 0.6, vWp.y ) * uSeeP.w;',
    ' if ( st > 0.0 && sk * 0.88 > fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) ) ) discard; }'].join('\n');
  Mt.world = function (o) {
    o = o || {}; return wire(std(o.mat), 'world' + (o.held ? 2 : 1) + (o.see ? 's' : ''), function (sh) { if (o.glow) sh.uniforms.uGlowK = o.glow;   // (o.glow: a glow of its own; o.held: it moves, so its dirt goes by its own tiles, not by where it is)
      sh.vertexShader = 'attribute vec4 _mat; attribute vec4 _tint; varying vec4 vMat; varying vec4 vTint; varying vec2 vTile; varying vec3 vNw;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vMat = _mat * 255.0; vTint = _tint; vTile = uv * 32.0; vec3 nin = normal;\n #ifdef USE_INSTANCING\n nin = mat3( instanceMatrix ) * nin;\n #endif\n vNw = normalize( mat3( modelMatrix ) * nin );');
      sh.fragmentShader = 'varying vec4 vMat; varying vec4 vTint; varying vec2 vTile; varying vec3 vNw;\n' + (o.see ? 'uniform vec4 uSeeP;\n' : '') + HEAD + '\n' + sh.fragmentShader
        .replace('#include <map_fragment>', [(o.see ? SEE + '\n' : '') + 'float lay = floor( vMat.x + 0.5 ), wAO = vTint.a; vec3 tx = lin( texture( tAlb, vec3( vTile, lay ) ).rgb ); vec3 nr = texture( tNR, vec3( vTile, lay ) ).rgb;',
          ' ' + (o.held ? 'vec4 nz = texture2D( tNoise, vTile * 0.21 ); vec4 nz2 = texture2D( tNoise, vTile * 0.47 + 0.3 );' : 'vec4 nz = texture2D( tNoise, vWp.xz * 0.045 + vWp.y * 0.031 ); vec4 nz2 = texture2D( tNoise, vWp.zy * 0.13 + vWp.x * 0.09 );'),
          ' vec3 tn = vTint.rgb * vTint.rgb * 4.0; tx *= tn; float grime = clamp( ( 1.0 - wAO ) * 1.1 + ( nz.r - 0.5 ) * 0.7, 0.0, 1.0 ); tx *= mix( vec3( 1.0 ), vec3( 0.50, 0.45, 0.40 ), grime * 0.75 ); tx *= 0.82 + 0.36 * nz2.g;',
          ' float wet = clamp( max( vMat.y / 255.0, uWetW * smoothstep( -0.4, 0.6, vNw.y ) ), 0.0, 1.0 ), pud = wet * smoothstep( 0.55, 0.75, nz.g + 0.14 * wet ) * smoothstep( 0.9, 0.99, vNw.y ); tx *= mix( 1.0, 0.52, wet * ( 0.6 + 0.4 * nz2.r ) );',
          ' diffuseColor.rgb = tx;'].join('\n'))
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp( nr.b * mix( 1.0, 0.45, wet ), 0.06, 1.0 ); roughnessFactor = mix( roughnessFactor, 0.07, pud );')
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = lay > 15.5 && lay < 17.5 ? 0.42 * ( 1.0 - grime ) : 0.0;')
        .replace('#include <normal_fragment_maps>', 'normal = bumped( normal, - vViewPosition, vTile, ( nr.rg * 2.0 - 1.0 ) * ( 1.0 - pud ) * 1.1 );')
        .replace('#include <emissivemap_fragment>', 'float gl = vMat.z / 255.0; totalEmissiveRadiance += tn * gl * gl * 9.0 * uGlowK;')
        .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= wAO; reflectedLight.indirectSpecular *= wAO; reflectedLight.directDiffuse *= 0.35 + 0.65 * wAO; reflectedLight.directSpecular *= wAO;');
    });
  };

  // ---------------------------------------------------------------- rock and turf, textured by position
  Mt.rock = function (o) {
    o = o || {}; var L = Mt.L, cave = !!o.cave; return wire(std(o.mat), 'rock' + (cave ? 'c' : 'l'), function (sh) {
      sh.vertexShader = 'attribute vec4 _tint; varying vec4 vTint; varying vec3 vNw;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vTint = _tint; vNw = normalize( mat3( modelMatrix ) * normal );');
      sh.fragmentShader = 'varying vec4 vTint; varying vec3 vNw;\n' + HEAD + ['', 'vec4 gA; vec3 gN;',
        // one surface from three sides; whiteout-blended normals in world space
        'void tri(vec3 p, vec3 n, vec3 w, float lay, out vec3 col, out vec3 nw, out float ro){ vec2 ux = p.zy, uy = p.xz, uz = p.xy; vec3 cx = vec3(0.0), cy = cx, cz = cx, rx = vec3(0.5, 0.5, 1.0), ry = rx, rz = rx;',
        ' if (w.x > 0.02) { cx = texture(tAlb, vec3(ux, lay)).rgb; rx = texture(tNR, vec3(ux, lay)).rgb; } if (w.y > 0.02) { cy = texture(tAlb, vec3(uy, lay)).rgb; ry = texture(tNR, vec3(uy, lay)).rgb; } if (w.z > 0.02) { cz = texture(tAlb, vec3(uz, lay)).rgb; rz = texture(tNR, vec3(uz, lay)).rgb; }',
        ' col = lin(cx * w.x + cy * w.y + cz * w.z); ro = rx.b * w.x + ry.b * w.y + rz.b * w.z; vec2 a = rx.rg * 2.0 - 1.0, b = ry.rg * 2.0 - 1.0, c = rz.rg * 2.0 - 1.0; nw = normalize(n + (vec3(0.0, a.y, a.x) * w.x + vec3(b.x, 0.0, b.y) * w.y + vec3(c.x, c.y, 0.0) * w.z) * 1.15); }'].join('\n') + '\n' + sh.fragmentShader
        .replace('#include <map_fragment>', ['vec3 Nw = normalize( vNw ), tw = pow( abs( Nw ), vec3( 5.0 ) ); tw /= tw.x + tw.y + tw.z; vec4 nz = texture2D( tNoise, vWp.xz * 0.021 + vWp.y * 0.017 ), nz2 = texture2D( tNoise, vWp.zx * 0.11 + vWp.y * 0.07 ); float wAO = vTint.a, wet, ro; vec3 tx, nrw;'].concat(cave ? [
          // the mine: hewn rock overhead and at the sides, trodden mud underfoot, water finding its way down
          ' vec3 c2, n2; float r2; tri( vWp * 0.37, Nw, tw, 0.0, tx, nrw, ro ); float fl = smoothstep( 0.55, 0.85, Nw.y + ( nz2.r - 0.5 ) * 0.35 ); if ( fl > 0.01 ) { vec2 q = vWp.xz * 0.62; c2 = lin( texture( tAlb, vec3( q, 2.0 ) ).rgb ); vec3 e = texture( tNR, vec3( q, 2.0 ) ).rgb; tx = mix( tx, c2 * 1.25, fl ); ro = mix( ro, e.b, fl ); nrw = normalize( mix( nrw, normalize( Nw + vec3( e.r * 2.0 - 1.0, 0.0, e.g * 2.0 - 1.0 ) ), fl ) ); }',
          ' float drip = smoothstep( 0.52, 0.72, texture2D( tNoise, vec2( ( vWp.x + vWp.z ) * 0.09, vWp.y * 0.012 ) ).g ) * ( 1.0 - fl ); wet = clamp( vTint.b * 2.0 - 1.0 + drip * 0.7 + fl * smoothstep( 0.5, 0.7, nz.g ) * 0.9, 0.0, 1.0 ); tx *= mix( vec3( 0.82, 0.80, 0.86 ), vec3( 1.12, 0.95, 0.78 ), nz.r ); tx *= 0.62 + 0.76 * vTint.r;',
          ' float cu = texture2D( tNoise, vec2( ( vWp.x - vWp.z ) * 0.21, vWp.y * 0.035 + nz.r * 0.2 ) ).r * 0.6 + texture2D( tNoise, vec2( ( vWp.x + vWp.z ) * 0.9, vWp.y * 0.16 ) ).g * 0.4; tx = mix( tx, vec3( 0.13, 0.24, 0.19 ) * ( 0.35 + nz2.g ), smoothstep( 0.60, 0.80, cu ) * smoothstep( 0.5, 0.7, nz.b ) * ( 1.0 - fl ) * 0.35 );'] : [
          // the coast: turf on top, broken rock where it is steep, a black wet band above the sea
          ' float dist = length( vViewPosition ), farK = smoothstep( 60.0, 420.0, dist ); vec3 c1, n1, g, gn; float r1, gr; tri( vWp * 0.30, Nw, tw, 0.0, tx, nrw, ro ); tri( vWp * 0.043 + 0.37, Nw, tw, 1.0, c1, n1, r1 ); tx = mix( tx, c1 * 1.15, 0.35 + 0.5 * farK ); nrw = normalize( mix( nrw, n1, 0.35 + 0.4 * farK ) );',
          ' float band = texture2D( tNoise, vec2( vWp.y * 0.09 + nz.r * 0.12, nz2.r * 0.02 ) ).g; tx *= mix( vec3( 0.74, 0.76, 0.84 ), vec3( 1.22, 1.10, 0.94 ), band );',
          ' float turf = smoothstep( 0.60, 0.80, Nw.y + ( nz2.r - 0.5 ) * 0.34 ) * smoothstep( 3.2, 6.5, vWp.y + ( nz.r - 0.5 ) * 6.0 ) * ( vTint.g * 2.0 > 1.0 ? 1.0 : vTint.g * 2.0 );',
          ' if ( turf > 0.01 ) { vec2 q = vWp.xz * 0.40, q2 = vWp.xz * 0.029; vec3 e1 = texture( tAlb, vec3( q, 4.0 ) ).rgb, e2 = texture( tAlb, vec3( q2, 5.0 ) ).rgb, en = texture( tNR, vec3( q, 4.0 ) ).rgb, eo = texture( tNR, vec3( q2, 5.0 ) ).rgb; g = lin( mix( e1, e2, 0.42 + 0.4 * farK ) ); g *= mix( vec3( 1.06, 0.96, 0.62 ), vec3( 0.72, 1.02, 0.72 ), nz.r ) * ( 0.75 + 0.5 * nz.g ); g = mix( g, vec3( 0.23, 0.115, 0.13 ) * ( 0.5 + nz2.g ), smoothstep( 0.60, 0.72, nz.b * 0.7 + nz2.b * 0.3 ) * 0.55 ); tx = mix( tx, g, turf ); ro = mix( ro, 0.93, turf ); nrw = normalize( mix( nrw, normalize( Nw + vec3( en.r * 2.0 - 1.0 + ( eo.r * 2.0 - 1.0 ) * 0.7, 0.0, en.g * 2.0 - 1.0 + ( eo.g * 2.0 - 1.0 ) * 0.7 ) ), turf ) ); }',
          ' float tide = smoothstep( 3.4, 1.0, vWp.y + ( nz2.r - 0.5 ) * 1.6 ); tx *= mix( 1.0, 0.34, tide ); tx = mix( tx, vec3( 0.05, 0.075, 0.035 ), smoothstep( 1.9, 0.5, vWp.y + nz2.g - 0.5 ) * 0.7 ); wet = clamp( tide + uWetW * smoothstep( -0.2, 0.7, Nw.y ) * ( 1.0 - 0.6 * turf ), 0.0, 1.0 ); tx *= vTint.r * 2.0; tx *= mix( 1.0, 0.62, uWetW * ( 1.0 - tide ) * 0.8 );']).concat([
          ' tx *= mix( 1.0, 0.58, wet * 0.55 ); diffuseColor.rgb = tx;']).join('\n'))
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp( ro * mix( 1.0, 0.36, wet ), 0.08, 1.0 );')
        .replace('#include <normal_fragment_maps>', 'normal = normalize( ( viewMatrix * vec4( nrw, 0.0 ) ).xyz );')
        .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= wAO; reflectedLight.indirectSpecular *= wAO * wAO; reflectedLight.directDiffuse *= 0.4 + 0.6 * wAO; reflectedLight.directSpecular *= wAO;');
    });
  };

  // ---------------------------------------------------------------- open country, by position: what grows or lies there is painted on the corners (_tint: mud, shingle, snow, openness)
  Mt.ground = function (o) {
    o = o || {}; var gr = o.grass || [1, 1, 1], far = o.far; return wire(std(o.mat), far ? 'landfar' : 'land', function (sh) {
      sh.uniforms.uGrass = { value: new T.Vector3(gr[0], gr[1], gr[2]) }; if (far) { sh.uniforms.tFar = { value: far.t }; sh.uniforms.uFar = { value: new T.Vector4(far.x, far.z, .5 / far.r, far.snow) }; } sh.vertexShader = 'attribute vec4 _tint; varying vec4 vTint; varying vec3 vNw;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vTint = _tint; vNw = normalize( mat3( modelMatrix ) * normal );');
      sh.fragmentShader = (far ? '#define FARLAND\nuniform sampler2D tFar; uniform vec4 uFar;\n' : '') + 'uniform vec3 uGrass; varying vec4 vTint; varying vec3 vNw;\n' + HEAD + ['', 'void lay2(vec2 q, float l, float k, inout vec3 c, inout vec3 r){ if (k < 0.01) return; c = mix(c, lin(texture(tAlb, vec3(q, l)).rgb), k); r = mix(r, texture(tNR, vec3(q, l)).rgb, k); }'].join('\n') + '\n' + sh.fragmentShader
        .replace('#include <map_fragment>', ['vec3 Nw = normalize( vNw );\n#ifdef FARLAND\n vec3 fp = texture2D( tFar, ( vWp.xz - uFar.xy ) * uFar.z + 0.5 ).rgb; { vec2 fn = fp.xy * 2.0 - 1.0; Nw = normalize( vec3( fn.x, sqrt( max( 0.02, 1.0 - dot( fn, fn ) ) ), fn.y ) ); }\n#endif\n vec4 nz = texture2D( tNoise, vWp.xz * 0.021 ), nz2 = texture2D( tNoise, vWp.zx * 0.11 ), nz3 = texture2D( tNoise, vWp.xz * 0.43 ); float wAO = vTint.a, farK = smoothstep( 40.0, 260.0, length( vViewPosition ) );',
          ' float hx = ( nz2.g - 0.5 ) * 0.55 + ( nz3.r - 0.5 ) * 0.45, wm = smoothstep( 0.38, 0.62, vTint.r + hx ), ws = smoothstep( 0.40, 0.60, vTint.g + hx * 0.7 ), wn = smoothstep( 0.40, 0.60, vTint.b + hx * 0.8 + ( Nw.y - 0.8 ) * 0.7 ) * smoothstep( 0.01, 0.10, vTint.b ), st = smoothstep( 0.80, 0.62, Nw.y + ( nz2.r - 0.5 ) * 0.22 );\n#ifdef FARLAND\n wAO *= clamp( 0.35 + fp.z * 1.3, 0.3, 1.15 ); st = smoothstep( 0.86, 0.66, Nw.y + ( nz.g - 0.5 ) * 0.34 + ( 0.5 - fp.z ) * 0.5 ) * smoothstep( 4.0, 14.0, vWp.y + nz.r * 14.0 );\n#endif',
          ' vec2 q = vWp.xz; vec3 r1 = vec3( 0.5, 0.5, 0.9 ), tx = vec3( 0.0 ); lay2( q * 0.42, 4.0, 1.0, tx, r1 ); { vec3 e = lin( texture( tAlb, vec3( q * 0.029, 5.0 ) ).rgb ); tx = mix( tx, e, 0.4 + 0.4 * farK ); } tx *= mix( vec3( 0.88, 0.79, 0.50 ), vec3( 0.55, 0.70, 0.44 ), smoothstep( 0.35, 0.65, nz.r ) ) * ( 0.62 + 0.62 * nz.g ) * uGrass; tx = mix( tx, vec3( 0.16, 0.085, 0.07 ) * ( 0.5 + nz2.g ), smoothstep( 0.56, 0.70, nz.b * 0.7 + nz2.b * 0.3 ) * 0.5 );',
          ' tx *= mix( 0.62, 1.0, smoothstep( 8.0, 42.0, length( vViewPosition ) ) );',
          ' vec3 md = tx; vec3 rm = r1; lay2( q * 0.55, 2.0, 1.0, md, rm ); { vec3 e = md, f = rm; lay2( vec2( q.x * 0.166 - q.y * 0.097, q.x * 0.097 + q.y * 0.166 ), 2.0, 1.0, e, f ); float mk = 0.35 + 0.5 * smoothstep( 6.0, 45.0, length( vViewPosition ) ); md = mix( md, e, mk ); rm = mix( rm, f, mk * 0.8 ); } md *= 0.75 + 0.5 * nz2.r; tx = mix( tx, md, wm ); r1 = mix( r1, rm, wm ); if ( ws > 0.01 ) { vec3 g1 = tx, g2 = r1; float sand = smoothstep( 0.45, 0.6, nz.b + ( nz2.b - 0.5 ) * 0.3 ); lay2( q * 0.6, 3.0, 1.0, g1, g2 ); lay2( q * 0.45, 22.0, sand, g1, g2 ); tx = mix( tx, g1 * ( 0.8 + 0.4 * nz2.g ), ws ); r1 = mix( r1, g2, ws ); }',
          ' vec3 nrw = normalize( Nw + vec3( r1.r * 2.0 - 1.0, 0.0, r1.g * 2.0 - 1.0 ) * ( 1.0 - 0.6 * farK ) ); float ro = r1.b;',
          ' if ( st > 0.01 ) { vec3 aw = abs( Nw ); vec2 u1 = aw.x > aw.z ? vWp.zy : vWp.xy, u2 = mat2( 0.83, 0.56, -0.56, 0.83 ) * u1; vec3 k1 = lin( texture( tAlb, vec3( u1 * 0.30, 0.0 ) ).rgb ), k2 = lin( texture( tAlb, vec3( u2 * 0.071 + 0.3, 0.0 ) ).rgb ), kn = texture( tNR, vec3( u1 * 0.30, 0.0 ) ).rgb, ko = texture( tNR, vec3( u2 * 0.071 + 0.3, 0.0 ) ).rgb; k1 = mix( k1, k2, 0.4 + 0.5 * farK ); kn = mix( kn, ko, 0.35 + 0.5 * farK );',
          '  float streak = texture2D( tNoise, vec2( ( vWp.x + vWp.z ) * 0.023 + nz.r * 0.05, vWp.y * 0.0045 ) ).g, patchy = texture2D( tNoise, u2 * 0.0061 ).r; k1 *= mix( 0.62, 1.22, streak * 0.6 + patchy * 0.5 ) * mix( vec3( 0.86, 0.90, 1.0 ), vec3( 1.12, 1.03, 0.90 ), patchy ); vec3 sd = aw.x > aw.z ? vec3( 0.0, kn.g * 2.0 - 1.0, kn.r * 2.0 - 1.0 ) : vec3( kn.r * 2.0 - 1.0, kn.g * 2.0 - 1.0, 0.0 ); tx = mix( tx, k1, st ); ro = mix( ro, kn.b, st ); nrw = normalize( mix( nrw, normalize( Nw + sd * ( 1.0 - 0.45 * farK ) ), st ) ); }',
          '#ifdef FARLAND\n { float wood = smoothstep( 0.47, 0.60, texture2D( tNoise, vWp.xz * 0.0052 ).r * 0.75 + nz.g * 0.25 ) * smoothstep( 74.0, 34.0, vWp.y + nz.r * 26.0 ) * smoothstep( 3.0, 9.0, vWp.y ) * smoothstep( 0.62, 0.80, Nw.y + 0.1 ) * ( 1.0 - wn ); vec4 tt = texture2D( tNoise, vWp.xz * 0.055 ); tx = mix( tx, vec3( 0.040, 0.062, 0.030 ) * ( 0.45 + 1.3 * tt.b ), wood * 0.85 );',
          '  float lie = smoothstep( uFar.w, uFar.w + 60.0, vWp.y + ( nz.r - 0.5 ) * 60.0 + ( 0.5 - fp.z ) * 190.0 ) * smoothstep( 0.45, 0.66, Nw.y + ( nz.g - 0.5 ) * 0.2 ); wn = max( wn, lie ); }\n#endif',
          ' if ( wn > 0.01 ) { vec3 s1 = lin( texture( tAlb, vec3( q * 0.31, 14.0 ) ).rgb ), sn = texture( tNR, vec3( q * 0.31, 14.0 ) ).rgb; s1 = mix( s1, vec3( 0.78, 0.82, 0.88 ), 0.45 ) * ( 0.86 + 0.2 * nz.g ); tx = mix( tx, s1, wn ); ro = mix( ro, 0.8, wn ); nrw = normalize( mix( nrw, normalize( Nw + vec3( sn.r * 2.0 - 1.0, 0.0, sn.g * 2.0 - 1.0 ) * 0.7 ), wn ) ); }',
          ' float tide = smoothstep( 1.5, 0.35, vWp.y + ( nz2.r - 0.5 ) * 0.7 ), pud = wm * smoothstep( 0.4, 0.8, uWetW ) * smoothstep( 0.60, 0.78, nz.g * 0.6 + nz2.g * 0.5 ) * 0.75 * smoothstep( 0.97, 0.995, Nw.y ), wet = clamp( tide + uWetW * ( 1.0 - wn ) * ( 0.35 + 0.65 * max( wm, st ) ), 0.0, 1.0 ); tx *= mix( 1.0, 0.45, wet ); tx = mix( tx, vec3( 0.05, 0.075, 0.035 ), smoothstep( 0.7, -0.2, vWp.y + nz2.g - 0.5 ) * 0.6 * ( 1.0 - wn ) * step( 0.3, st + ws ) ); tx *= 1.0 - 0.5 * pud; diffuseColor.rgb = tx;'].join('\n'))
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp( mix( ro * mix( 1.0, 0.45, wet ), 0.16, pud ), 0.06, 1.0 ); nrw = normalize( mix( nrw, Nw, pud ) );')
        .replace('#include <normal_fragment_maps>', 'normal = normalize( ( viewMatrix * vec4( nrw, 0.0 ) ).xyz );')
        .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= wAO; reflectedLight.indirectSpecular *= wAO * wAO; reflectedLight.directDiffuse *= 0.45 + 0.55 * wAO; reflectedLight.directSpecular *= wAO;');
    });
  };

  // ---------------------------------------------------------------- a map: <name>.glb (ground, still pieces, moving pieces, things there are many of), .json, and its light
  // -> { root, dyn: {name: Group}, inst: {name: InstancedMesh}, data }. js/kit.js puts it in place
  Mt.level = function (name, prog) {
    prog = prog || function () {}; var out = { root: new T.Group(), dyn: {}, inst: {}, fine: [], still: [], land: [], steps: [], geo: {}, data: null }, u = url + name, v = '?v=' + TW.ASSET_V;
    var js = fetch(u + '.json' + v).then(function (r) { return r.json(); }); return Promise.all([Mt.load(), js, TW.Chars.decoder().then(function () { return new Promise(function (ok, no) { var l = new T.GLTFLoader(); l.setMeshoptDecoder(window.MeshoptDecoder); l.load(u + '.glb' + v, ok, undefined, no); }); }), js.then(function (d) { return d.extra && d.extra.far ? Mt.pixels(u + '.far.webp' + v).then(function (p) { var t = new T.DataTexture(new Uint8Array(p.data.buffer), p.width, p.height, T.RGBAFormat); t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; out.far = t; return t; }) : null; })]).then(function (a) {
      prog(.6); function step(m, s, far) { out.steps.push({ g: m.geometry, near: m.geometry.index, far: far, c: s.center.clone(), r: s.radius, on: 0 }); } var d = out.data = a[1], ex = d.extra || {}, world = out.world = Mt.world(), land = out.landMat = Mt.ground({ grass: d.grass }), farm = a[3] ? Mt.ground({ grass: d.grass, far: { t: a[3], x: ex.far[0], z: ex.far[1], r: ex.far[2], snow: ex.snow == null ? 118 : ex.snow } }) : land, sh = R.q.shadow > 0, m4 = new T.Matrix4(), q = new T.Quaternion(), e3 = new T.Euler(), p3 = new T.Vector3(), s3 = new T.Vector3();
      a[2].scene.updateMatrixWorld(true); a[2].scene.children.slice().forEach(function (m) {
        var e = m.userData, far = null; if (m.isGroup && e.kind && m.children.length === 2) { var g2 = m, nn = m.name; far = g2.children[1].geometry.index; m = g2.children[0]; m.position.copy(g2.position); m.scale.copy(g2.scale); m.quaternion.copy(g2.quaternion); m.name = nn; m.userData = e; m.parent = null; } if (!m.isMesh) return; m.material = e.kind === 'land' ? m.name === 'far' ? farm : land : world; m.receiveShadow = true; m.castShadow = sh && !!e.shadow && !e.fine; m.matrixAutoUpdate = false; m.updateMatrix(); m.geometry.computeBoundingSphere();
        if (e.kind === 'dyn') { var g = new T.Group(), id = m.name.replace(/^dyn_/, ''); g.name = id; g.position.fromArray(e.piv); g.rotation.y = e.yaw || 0; g.add(m); m.castShadow = sh; out.root.add(g); out.dyn[id] = g; return; }
        if (e.kind === 'inst') { // many of one thing: one draw for each 40 m of ground, so that what is behind you costs nothing, and each can be taken away
          var nm = m.name.replace(/^inst_/, ''); out.geo[nm] = m; var l = d.insts[nm], tr = m.geometry.index.count / 3 * l.length, cells = {}, at = []; l.forEach(function (i, k) { var c = tr < 5000 ? '' : Math.floor(i[0] / 40) + '_' + Math.floor(i[2] / 40); (cells[c] = cells[c] || []).push(k); });
          Object.keys(cells).forEach(function (c) { var ks = cells[c], I = new T.InstancedMesh(m.geometry, world, ks.length); I.name = nm; I.castShadow = sh; I.receiveShadow = true; ks.forEach(function (k, j) { var i = l[k]; at[k] = [I, j]; m4.compose(p3.set(i[0], i[1], i[2]), q.setFromEuler(e3.set(0, i[3], 0)), s3.setScalar(i[4])).multiply(m.matrix); I.setMatrixAt(j, m4); }); I.computeBoundingSphere(); I.matrixAutoUpdate = false; out.root.add(I); if (far) { I.geometry = m.geometry.clone(); step(I, I.boundingSphere, far); } });
          out.inst[nm] = { set: function (k, mm) { at[k][0].setMatrixAt(at[k][1], mm); at[k][0].instanceMatrix.needsUpdate = true; } }; return; }
        m.matrixWorld.copy(m.matrix); m.matrixWorldAutoUpdate = false; out.root.add(m); if (far) step(m, m.geometry.boundingSphere.clone().applyMatrix4(m.matrix), far); (e.kind === 'land' ? out.land : e.fine ? out.fine : out.still).push(m);
      });
      return Mt.fields(name, d);
    }).then(function () { prog(1); return out; });
  };
  // pieces a way off are drawn with fewer triangles; a few are looked at each frame
  Mt.steps = function (l, cam) { var D = R.q.shadow ? 26 : 16, n = Math.min(l.length, 14); for (var i = 0; i < n; i++) { Mt.si = ((Mt.si || 0) + 1) % l.length; var s = l[Mt.si], d = cam.distanceTo(s.c) - s.r, w = s.on ? d > D - 3 : d > D; if (w !== !!s.on) { s.on = w; s.g.setIndex(w ? s.far : s.near); } } };
  // the ground's heights and surfaces from a picture, and the firelight as two boxes of numbers
  Mt.fields = function (name, d) {
    var u = url + name, c = d.land, v = d.vol, w = '?v=' + TW.ASSET_V; return Promise.all([Mt.pixels(u + '.map.webp' + w), v ? Mt.pixels(u + '.la.webp' + w) : null, v ? Mt.pixels(u + '.lb.webp' + w) : null]).then(function (p) {
      var n = c.nx * c.nz, q = p[0].data, H = new Float32Array(n), S_ = new Uint8Array(n); for (var i = 0; i < n; i++) { H[i] = (q[i * 4] * 256 + q[i * 4 + 1]) * .005 - 100; S_[i] = q[i * 4 + 2]; } d.hf = { x0: c.x0, z0: c.z0, cell: c.cell, nx: c.nx, nz: c.nz, h: H, s: S_ }; if (!v) return;
      function box(im) { var o = new Uint8Array(v.nx * v.ny * v.nz * 4), s = new Uint8Array(im.data.buffer), W_ = im.width; for (var k = 0; k < v.nz; k++) { var cx = (k / v.per | 0) * v.nx, cy = (k % v.per) * v.ny; for (var j = 0; j < v.ny; j++) { var a = ((cy + j) * W_ + cx) * 4; o.set(s.subarray(a, a + v.nx * 4), (k * v.ny + j) * v.nx * 4); } } return o; }
      d.light = { a: box(p[1]), b: box(p[2]), nx: v.nx, ny: v.ny, nz: v.nz, x: v.x, y: v.y, z: v.z, cell: v.cell };
    });
  };
})();
