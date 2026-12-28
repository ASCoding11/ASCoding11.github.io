/*
 * What the world is made of (SR.Mat). Twenty scanned surfaces in one texture array (assets/world/world.alb/nr.webp, made by
 * tools/world/textures.py), so a whole mine or town is one material: every corner of a mesh says which surface it is.
 *
 *   SR.Mat.load(prog) -> Promise                 the textures, half size on the low setting
 *   SR.Mat.world()  buildings and props: attributes uv (in tiles), color (tint x .5, openness), _mat (surface, wet, glow, 0)
 *   SR.Mat.rock(o)  caves and cliffs, textured from three sides by position; o { side, top, topM, sideM, cave }
 *   SR.Mat.level(name, prog) -> Promise {root, dyn, data}   a world file: the still parts by chunk, the moving parts by name
 *
 * The coast (a world file with `coast` in its .json) is drawn in a few big batches (three's BatchedMesh): all rock is one draw call,
 * all buildings and props another, near details a third. Every stretch of cliff, house and cell of props is an entry in a batch with
 * up to three levels of detail over the same corners. What it adds:
 *   SR.Mat.lod(lv, camera)      once a frame: picks the levels, near details, moored boats on the swell, which lamplight box is in use
 *   SR.Mat.make(lv, 'buoy')     a copy of a template (lv.dyn holds the originals, which are not in the scene): put it in the scene
 *                               yourself; near details and the far version switch by themselves. A plain .clone() also works, in full detail
 *   SR.Mat.u.uLit               how many of the town's windows are lit, 0..1 (follows the weather unless lv.lit is set)
 */
(function () {
  'use strict';
  var T = THREE, M = SR.M, Mt = SR.Mat = {}, R = SR.R, COLS = 4, S = 512;
  Mt.N = ['ROCK', 'CLIFF', 'MUD', 'GRAVEL', 'GRASS', 'TURF', 'PLANKS', 'TIMBER', 'PAINTWOOD', 'BRICK', 'STONE', 'ASHLAR', 'PLASTER', 'SLATE', 'COBBLES', 'CONCRETE', 'RUST', 'PLATE', 'CORRUG', 'PAINT']; Mt.L = {}; Mt.N.forEach(function (n, i) { Mt.L[n] = i; });
  var U = Mt.u = { tAlb: { value: null }, tNR: { value: null }, uGlowK: { value: 1 }, uTime: { value: 0 }, uLit: { value: .55 }, uRock: { value: new THREE.Vector2(1, 1) } }, url = 'assets/world/', VER = '?v=' + SR.ASSET_V, got = null;
  function bitmap(u) { return fetch(u + VER).then(function (r) { if (!r.ok) throw new Error(u + ' ' + r.status); return r.blob(); }).then(function (b) { return createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); }); }
  Mt.pixels = function (u, w, h) { return bitmap(u).then(function (im) { var c = document.createElement('canvas'); c.width = w || im.width; c.height = h || im.height; var g = c.getContext('2d', { willReadFrequently: true, colorSpace: 'srgb' }); g.drawImage(im, 0, 0, c.width, c.height); if (im.close) im.close(); return g.getImageData(0, 0, c.width, c.height); }); };
  Mt.load = function (prog) {
    if (got) return got; var s = R.q.small ? 256 : S, n = Mt.N.length, rows = Math.ceil(n / COLS); function arr(f) { return Mt.pixels(url + f, COLS * s, rows * s).then(function (d) {
      var out = new Uint8Array(s * s * 4 * n), src = new Uint8Array(d.data.buffer), w = COLS * s * 4; for (var i = 0; i < n; i++) { var x0 = (i % COLS) * s * 4, y0 = (i / COLS | 0) * s; for (var y = 0; y < s; y++) out.set(src.subarray((y0 + y) * w + x0, (y0 + y) * w + x0 + s * 4), (i * s + (s - 1 - y)) * s * 4); }
      var t = new T.DataArrayTexture(out, s, s, n); t.format = T.RGBAFormat; t.type = T.UnsignedByteType; t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = R.q.aniso || 4; t.needsUpdate = true; t.onUpdate = function () { t.image.data = null; t.onUpdate = null; }; if (prog) prog(.5); return t; }); }
    return got = Promise.all([arr('world.alb.webp'), arr('world.nr.webp')]).then(function (a) { U.tAlb.value = a[0]; U.tNR.value = a[1]; });
  };
  // the graphics were lost and are back: these two are thrown out of memory once they are on the card (onUpdate above), so they are read again
  Mt.again = function () { if (!got) return Promise.resolve(); return got.then(function () { var was = [U.tAlb.value, U.tNR.value]; got = null; return Mt.load().then(function () { was.forEach(function (t) { if (t) t.dispose(); }); }); }); };
  var HEAD = ['uniform highp sampler2DArray tAlb; uniform highp sampler2DArray tNR; uniform sampler2D tNoise; uniform float uWetW; uniform float uGlowK; uniform float uTime; uniform vec2 uRock;',
    'vec3 lin(vec3 c){ return c * (c * (c * 0.305306011 + 0.682171111) + 0.012522878); }',
    // bump a normal by a tile\'s slope, from how position and tile move across the screen
    'vec3 bumped(vec3 N, vec3 p, vec2 uv, vec2 b){ vec3 dpx = dFdx(p), dpy = dFdy(p); vec2 dx = dFdx(uv), dy = dFdy(uv); vec3 a = cross(dpy, N), c = cross(N, dpx); vec3 Tn = a * dx.x + c * dy.x, Bn = a * dx.y + c * dy.y; float k = inversesqrt(max(max(dot(Tn, Tn), dot(Bn, Bn)), 1e-12)); return normalize(N + (Tn * b.x + Bn * b.y) * k); }'].join('\n');
  function std(o) { var m = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0 }); m.envMapIntensity = .6; for (var k in o || {}) m[k] = o[k]; return m; }
  function wire(m, key, fn) { m.onBeforeCompile = function (sh) { for (var k in U) sh.uniforms[k] = U[k]; sh.uniforms.tNoise = { value: R.noise }; sh.uniforms.uWetW = R.wet; R.light(sh); fn(sh); sh.vertexShader = sh.vertexShader.replace('vWp = ( modelMatrix * wpq ).xyz;', '\n#ifdef USE_BATCHING\n wpq = batchingMatrix * wpq;\n#endif\n vWp = ( modelMatrix * wpq ).xyz;').replace('mat3( modelMatrix ) * normal', 'MAT_N * normal').replace('void main() {', '#ifdef USE_BATCHING\n#define MAT_N ( mat3( modelMatrix ) * mat3( batchingMatrix ) )\n#else\n#define MAT_N mat3( modelMatrix )\n#endif\nvoid main() {'); }; m.customProgramCacheKey = function () { return 'srw-' + key; }; return m; }
  var DIRT = ['float gw = 0.0;'].join('\n');

  // ---------------------------------------------------------------- buildings and props
  Mt.world = function (o) {
    o = o || {}; return wire(std(o.mat), 'world' + (o.coast ? 'c' : '') + (o.two ? 2 : 1), function (sh) {
      if (!o.coast) R.giveWay(sh);
      sh.vertexShader = 'uniform float uLit; attribute vec4 _mat; attribute vec4 _tint; varying vec4 vMat; varying vec4 vTint; varying vec2 vTile; varying vec3 vNw;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vMat = _mat * 255.0; vTint = _tint; vTile = uv * 32.0; vNw = normalize( mat3( modelMatrix ) * normal );\n' + [
        // a house from the kit wears its own limewash, its own door, and has its own windows lit (house.py marks them in _mat.w)
        '#ifdef USE_BATCHING_COLOR', 'if ( vMat.w > 0.5 ) { vec4 own = getBatchingColor( getIndirectIndex( gl_DrawID ) );', ' if ( vMat.w > 254.5 ) vTint.rgb = min( vTint.rgb * own.rgb * 2.0, 1.0 );', ' else if ( vMat.w > 253.5 ) { float k = floor( own.a * 7.0 ); vTint.rgb *= k < 1.0 ? vec3( 1.0 ) : k < 2.0 ? vec3( 0.45, 0.80, 1.25 ) : k < 3.0 ? vec3( 0.50, 1.00, 0.85 ) : k < 4.0 ? vec3( 1.15, 1.30, 0.70 ) : k < 5.0 ? vec3( 0.60, 0.75, 0.80 ) : k < 6.0 ? vec3( 0.95, 1.40, 1.70 ) : vec3( 1.25, 1.20, 0.90 ); }',
        ' else { float h = fract( sin( vMat.w * 12.9898 + own.a * 78.233 ) * 43758.5453 ), h2 = fract( h * 91.7 ); if ( h < uLit ) { vTint.rgb = mix( vec3( 0.50, 0.375, 0.235 ), vec3( 0.50, 0.43, 0.345 ), h2 ); vMat.z *= 0.72 + 0.28 * h2; } else { vMat.z = 0.0; vMat.y = 255.0; } } }', '#endif'].join('\n'));
      sh.fragmentShader = 'varying vec4 vMat; varying vec4 vTint; varying vec2 vTile; varying vec3 vNw;\n' + R.keep('vMat', 255) + R.keep('vTint', 2) + HEAD + '\n' + sh.fragmentShader
        .replace('#include <color_fragment>', '')
        .replace('#include <map_fragment>', ['float lay = floor( vMat.x + 0.5 ), wAO = vTint.a; vec3 tx = lin( texture( tAlb, vec3( vTile, lay ) ).rgb ); vec3 nr = texture( tNR, vec3( vTile, lay ) ).rgb;', o.coast ? ' if ( ( lay > 11.5 && lay < 12.5 ) || ( lay > 14.5 && lay < 17.5 ) || lay > 18.5 ) { vec2 v2 = vec2( vTile.x * 0.34 + vTile.y * 0.11, vTile.y * 0.34 - vTile.x * 0.11 ) + 0.37; tx = mix( tx, lin( texture( tAlb, vec3( v2, lay ) ).rgb ), 0.55 ); }' : '',
          ' vec4 nz = texture2D( tNoise, vWp.xz * 0.045 + vWp.y * 0.031 ); vec4 nz2 = texture2D( tNoise, vWp.zy * 0.13 + vWp.x * 0.09 );',
          ' vec3 tn = vTint.rgb * vTint.rgb * 4.0; tx *= tn; float grime = clamp( ( 1.0 - wAO ) * 1.1 + ( nz.r - 0.5 ) * 0.7, 0.0, 1.0 ); tx *= mix( vec3( 1.0 ), vec3( 0.50, 0.45, 0.40 ), grime * 0.75 ); tx *= 0.82 + 0.36 * nz2.g;',
          ' float wet = clamp( max( vMat.y / 255.0, uWetW * smoothstep( -0.4, 0.6, vNw.y ) ), 0.0, 1.0 ), pud = wet * smoothstep( 0.55, 0.75, nz.g + 0.14 * wet ) * smoothstep( 0.9, 0.99, vNw.y ); tx *= mix( 1.0, 0.52, wet * ( 0.6 + 0.4 * nz2.r ) );',
          ' diffuseColor.rgb = tx;'].join('\n'))
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp( nr.b * mix( 1.0, 0.45, wet ), 0.06, 1.0 ); roughnessFactor = mix( sqrt( min( 1.0, roughnessFactor * roughnessFactor + 0.24 * clamp( length( fwidth( vTile ) ) * 14.0, 0.0, 1.0 ) ) ), 0.07, pud );'   /* stones too small to be seen one by one still scatter the light: no sheet of sun on far wet paving */)
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = lay > 15.5 && lay < 18.5 ? 0.35 * ( 1.0 - grime ) : 0.0;')
        .replace('#include <normal_fragment_maps>', 'normal = bumped( normal, - vViewPosition, vTile, ( nr.rg * 2.0 - 1.0 ) * ( 1.0 - pud ) * 1.1 );')
        .replace('#include <emissivemap_fragment>', 'float gl = vMat.z / 255.0; totalEmissiveRadiance += tn * gl * gl * 9.0 * uGlowK;')
        .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= wAO; reflectedLight.indirectSpecular *= wAO; reflectedLight.directDiffuse *= 0.35 + 0.65 * wAO; reflectedLight.directSpecular *= wAO;' + (!o.coast ? '' :
          '\n { float q = max( reflectedLight.directSpecular.r, max( reflectedLight.directSpecular.g, reflectedLight.directSpecular.b ) ); if ( q > 0.5 ) reflectedLight.directSpecular *= mix( 1.0, ( 0.5 + 0.5 * ( 1.0 - exp( ( 0.5 - q ) * 2.0 ) ) ) / q, smoothstep( 0.8, 0.95, vNw.y ) ); }'   /* a low sun on wet paving is bright, not a hole burnt in the picture */));
    });
  };

  // ---------------------------------------------------------------- rock and turf, textured by position
  SR.on('atmos', function (a) { var k = a.rock || [1, 1]; U.uRock.value.set(k[0], k[1]); });
  Mt.rock = function (o) {
    o = o || {}; var L = Mt.L, cave = !!o.cave, lite = !cave && R.q.detail === 0; return wire(std(o.mat), 'rock' + (cave ? 'c' : lite ? 'l0' : 'l'), function (sh) {
      sh.vertexShader = 'attribute vec4 _tint; varying vec4 vTint; varying vec3 vNw;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vTint = _tint; vNw = normalize( mat3( modelMatrix ) * normal );');
      sh.fragmentShader = (lite ? '#define LITE\n' : '') + 'varying vec4 vTint; varying vec3 vNw;\n' + R.keep('vTint', 1) + HEAD + ['', 'vec4 gA; vec3 gN;'].concat(cave ? [] : [
        // jointed rock: tall blocks side by side, their level cracks at different heights, each broken again into small ones. Gives metres to the nearest big and small crack, a number for the small block and one for the big
        'float h11(float p){ p = fract(p * 0.1031); p *= p + 33.33; p *= p + p; return fract(p); }',
        'vec2 joint(float x, float s){ float i = floor(x), f = x - i, a = h11(i + s) * 0.62; bool lo = f < a; float k = lo ? i - 1.0 : i, l = lo ? f + 1.0 - h11(k + s) * 0.62 : f - a, r = lo ? a - f : 1.0 - f + h11(k + 1.0 + s) * 0.62; l += step(h11(k + s + 1301.0), 0.36) * 9.0; r += step(h11(k + s + 1302.0), 0.36) * 9.0; return vec2(min(l, r), k); }',
        'vec4 blocks(vec2 q, float s, float granite){ vec2 a = joint(q.x * 0.155, s), b = joint(q.y * 0.098, a.y * 3.0 + s + 700.0); float n = a.y * 13.0 + b.y * 37.0 + s, big = h11(n + 911.0), f = granite > h11(n + 411.0) ? 0.60 : 1.25; vec2 c = joint(q.x * 0.47, n + 100.0), d = joint(q.y * f, n * 3.0 + c.y * 5.0 + 300.0); return vec4(min(a.x * 6.45, b.x * 10.2), min(c.x * 2.13, d.x / f), h11(n + c.y * 7.0 + d.y * 19.0 + 57.0), big); }']).concat([
        // one surface from three sides; whiteout-blended normals in world space
        'void tri(vec3 p, vec3 n, vec3 w, float lay, out vec3 col, out vec3 nw, out float ro){ vec2 ux = p.zy, uy = p.xz, uz = p.xy; vec3 cx = vec3(0.0), cy = cx, cz = cx, rx = vec3(0.5, 0.5, 1.0), ry = rx, rz = rx;',
        ' if (w.x > 0.02) { cx = texture(tAlb, vec3(ux, lay)).rgb; rx = texture(tNR, vec3(ux, lay)).rgb; } if (w.y > 0.02) { cy = texture(tAlb, vec3(uy, lay)).rgb; ry = texture(tNR, vec3(uy, lay)).rgb; } if (w.z > 0.02) { cz = texture(tAlb, vec3(uz, lay)).rgb; rz = texture(tNR, vec3(uz, lay)).rgb; }',
        ' col = lin(cx * w.x + cy * w.y + cz * w.z); ro = rx.b * w.x + ry.b * w.y + rz.b * w.z; vec2 a = rx.rg * 2.0 - 1.0, b = ry.rg * 2.0 - 1.0, c = rz.rg * 2.0 - 1.0; nw = normalize(n + (vec3(0.0, a.y, a.x) * w.x + vec3(b.x, 0.0, b.y) * w.y + vec3(c.x, c.y, 0.0) * w.z) * 1.15); }']).join('\n') + '\n' + sh.fragmentShader
        .replace('#include <map_fragment>', ['vec3 Nw = dot( vNw, vNw ) > 1e-8 ? normalize( vNw ) : vec3( 0.0, 1.0, 0.0 ), tw = pow( abs( Nw ), vec3( 5.0 ) ); tw /= tw.x + tw.y + tw.z; vec4 nz = texture2D( tNoise, vWp.xz * 0.021 + vWp.y * 0.017 ), nz2 = texture2D( tNoise, vWp.zx * 0.11 + vWp.y * 0.07 ); float wAO = vTint.a, wet, ro, wetR = 1.0; vec3 tx, nrw;'].concat(cave ? [
          // the mine: hewn rock overhead and at the sides, trodden mud underfoot, water finding its way down
          // (the picture is laid a quarter turn round, a little larger, in every other patch, so its long cracks do not come back every few metres)
          ' vec3 c2, n2, wq = vWp * 0.37 + ( nz.r - 0.5 ) * 0.14; float r2, va = smoothstep( 0.47, 0.57, nz.g + ( nz2.g - 0.5 ) * 0.34 ); tx = vec3( 0.0 ); nrw = Nw; ro = 0.9; if ( va < 0.99 ) tri( wq, Nw, tw, 0.0, tx, nrw, ro );',
          ' if ( va > 0.01 ) { tri( wq.yxz * 0.79 + 0.41, Nw.yxz, tw.yxz, 0.0, c2, n2, r2 ); tx = mix( tx, c2, va ); nrw = normalize( mix( nrw, n2.yxz, va ) ); ro = mix( ro, r2, va ); } float fl = smoothstep( 0.55, 0.85, Nw.y + ( nz2.r - 0.5 ) * 0.35 ); if ( fl > 0.01 ) { vec2 q = vWp.xz * 0.62; c2 = lin( texture( tAlb, vec3( q, 2.0 ) ).rgb ); vec3 e = texture( tNR, vec3( q, 2.0 ) ).rgb; tx = mix( tx, c2 * 1.25, fl ); ro = mix( ro, e.b, fl ); nrw = normalize( mix( nrw, normalize( Nw + vec3( e.r * 2.0 - 1.0, 0.0, e.g * 2.0 - 1.0 ) ), fl ) ); }',
          // close to, the same stone once more, much finer: only what is lighter or darker than its surroundings, and how it is dented
          ' float gk = 1.0 - smoothstep( 1.6, 6.5, length( vViewPosition ) ); if ( gk > 0.01 ) { bool gx = tw.x > 0.5, gy = !gx && tw.y > 0.5; vec3 gp = vec3( ( gx ? vWp.zy : gy ? vWp.xz : vWp.xy ) * 3.1 + nz2.rg * 0.2, fl > 0.5 ? 2.0 : 0.0 ), g1 = texture( tAlb, gp ).rgb, g0 = textureLod( tAlb, gp, 5.0 ).rgb, ge = texture( tNR, gp ).rgb; vec2 gd = ( ge.rg * 2.0 - 1.0 ) * gk * 1.1;',
          '  tx *= mix( 1.0, clamp( dot( g1, vec3( 0.33 ) ) / max( dot( g0, vec3( 0.33 ) ), 0.04 ), 0.4, 1.9 ), gk * .9 ); nrw = normalize( nrw + ( gx ? vec3( 0.0, gd.y, gd.x ) : gy ? vec3( gd.x, 0.0, gd.y ) : vec3( gd, 0.0 ) ) ); }',
          ' vec2 dw = vec2( nz.r - 0.5, nz2.r - 0.5 ); float drip = smoothstep( 0.56, 0.78, texture2D( tNoise, vec2( ( vWp.x * 0.83 + vWp.z * 0.71 ) * 0.041 + dw.x * 0.16 + dw.y * 0.05, vWp.y * 0.030 + dw.x * 0.12 ) ).g * 0.62 + texture2D( tNoise, vec2( ( vWp.x * 0.62 - vWp.z * 0.88 ) * 0.0173 + dw.y * 0.09 + 0.4, vWp.y * 0.013 ) ).r * 0.45 ) * ( 1.0 - fl ); wet = clamp( vTint.b * 2.0 - 1.0 + drip * 0.7 + fl * smoothstep( 0.5, 0.7, nz.g ) * 0.9, 0.0, 1.0 ); tx *= mix( vec3( 0.82, 0.80, 0.86 ), vec3( 1.12, 0.95, 0.78 ), nz.r ); tx *= 0.62 + 0.76 * vTint.r;',
          ' float cu = texture2D( tNoise, vec2( ( vWp.x * 0.91 - vWp.z * 0.77 ) * 0.137 + dw.y * 0.22, vWp.y * 0.051 + nz.r * 0.3 ) ).r * 0.6 + texture2D( tNoise, vec2( ( vWp.x * 0.7 + vWp.z ) * 0.61 + dw.x * 0.4, vWp.y * 0.17 ) ).g * 0.4; tx = mix( tx, vec3( 0.13, 0.24, 0.19 ) * ( 0.35 + nz2.g ), smoothstep( 0.60, 0.80, cu ) * smoothstep( 0.5, 0.7, nz.b ) * ( 1.0 - fl ) * 0.35 );'] : [
          // the coast: granite and slate, broken along its joints, stained and grown over; turf on top; black, white and green bands above the sea
          ' float dist = length( vViewPosition ), farK = smoothstep( 60.0, 420.0, dist ), midK = 1.0 - smoothstep( 35.0, 170.0, dist ); vec3 Fn = cross( dFdx( vWp ), dFdy( vWp ) ); float Fl = length( Fn ); Fn = Fl > 0.0 ? Fn / Fl : Nw; Fn *= dot( Fn, Nw ) < 0.0 ? - 1.0 : 1.0; vec2 jw = vec2( nz.r - 0.5, nz2.r - 0.5 );',
          ' float turf = smoothstep( 0.56, 0.76, Nw.y + ( nz2.r - 0.5 ) * 0.40 + ( nz2.g - 0.5 ) * 0.16 ) * smoothstep( 3.6, 7.0, vWp.y + ( nz.r - 0.5 ) * 7.0 ) * min( vTint.g * 2.0, 1.0 ); vec3 Rn = normalize( mix( Nw, Fn, 0.72 * ( 1.0 - turf ) ) ); vec3 rw = pow( abs( Rn ), vec3( 5.0 ) ); rw /= rw.x + rw.y + rw.z;',
          // (LITE: the version for weak machines. One side of the rock at a time, fewer stains, plainer grass)
          '#ifdef LITE', ' rw = rw * rw * rw; rw /= rw.x + rw.y + rw.z;', '#endif',
          ' vec3 c1, n1, g; float r1; tri( vWp * 0.27, Rn, rw, 0.0, tx, nrw, ro );',
          '#ifdef LITE', ' vec2 cq = ( rw.x > 0.5 ? vWp.zy : rw.y > 0.5 ? vWp.xz : vWp.xy ) * 0.057 + jw * 0.05 + 0.37; c1 = lin( texture( tAlb, vec3( cq, 1.0 ) ).rgb ); n1 = nrw;', '#else',
          ' tri( vWp.zyx * 0.057 + jw.xyx * 0.05 + 0.37, Rn.zyx, rw.zyx, 1.0, c1, n1, r1 ); n1 = n1.zyx;', '#endif',
          ' float l0 = dot( tx, vec3( 0.3, 0.55, 0.15 ) ), l1 = dot( c1, vec3( 0.3, 0.55, 0.15 ) ), lum = mix( l0, l1, 0.42 + 0.38 * farK ) * 1.25; tx = mix( tx, c1, 0.42 + 0.38 * farK );',
          // two kinds of stone, a stretch of each
          ' vec4 nk_ = texture2D( tNoise, vWp.xz * 0.00151 + 0.13 ); float kind = smoothstep( 0.40, 0.62, nk_.r + ( nz.r - 0.5 ) * 0.25 ), bed = texture2D( tNoise, vec2( vWp.y * 0.0131 + jw.x * 0.17 + ( vWp.x - vWp.z ) * 0.0011, jw.y * 0.06 + vWp.x * 0.0009 ) ).r; vec3 hue = mix( vec3( 0.90, 0.97, 1.10 ), vec3( 1.20, 1.00, 0.80 ), kind ); hue = mix( hue, vec3( 1.32, 0.97, 0.66 ), smoothstep( 0.58, 0.86, bed ) * 0.75 ); tx = mix( tx, lum * hue, 0.62 ) * ( 0.80 + 0.42 * bed );',
          // joints: tall cracks and short ones, the big ones open and dark
          ' vec2 jk = vec2( rw.x, rw.z ) / ( rw.x + rw.z + 0.001 ); float side = 1.0 - smoothstep( 0.55, 0.85, abs( Rn.y ) ), pxm = max( length( dFdx( vWp ) ), length( dFdy( vWp ) ) ); vec2 bw = ( vec2( nk_.r, nk_.a ) - 0.5 ) * vec2( 11.0, 6.0 ) + jw * vec2( 1.3, 0.55 ) + ( vec2( nz2.r, nz2.a ) - 0.5 ) * vec2( 0.17, 0.09 ); vec4 B = vec4( 0.0 );',
          ' if ( jk.x > 0.03 ) B += blocks( vec2( vWp.z, vWp.y + vWp.z * 0.07 ) + bw, 0.0, kind ) * jk.x; if ( jk.y > 0.03 ) B += blocks( vec2( vWp.x, vWp.y - vWp.x * 0.06 ) + bw, 5000.0, kind ) * jk.y; float chip = ( l0 - 0.28 ) * 0.22 + ( nz2.g - 0.5 ) * 0.06;',
          ' float open_ = smoothstep( 0.42, 0.66, nz.g + ( B.w - 0.5 ) * 0.55 ), w1 = 0.07 + 0.36 * open_, w2 = 0.030 + 0.075 * fract( B.z * 7.31 ), d1 = B.x + chip, d2 = B.y + chip * 0.35; float k1 = ( 1.0 - smoothstep( w1 * 0.25, w1 + pxm * 1.3, d1 ) ) * min( 1.0, w1 * 2.2 / pxm ) * side * ( 0.45 + 0.55 * open_ ), k2 = ( 1.0 - smoothstep( w2 * 0.25, w2 + pxm * 1.3, d2 ) ) * min( 1.0, w2 * 1.8 / pxm ) * side * midK * ( 0.35 + 0.65 * smoothstep( 0.40, 0.60, nz2.r + ( B.z - 0.5 ) * 0.5 ) );',
          ' float jh = ( smoothstep( 0.0, 0.85, B.x + chip * 0.22 ) * 0.42 * ( 0.35 + 0.65 * open_ ) + smoothstep( 0.0, 0.26, B.y + chip * 0.10 ) * 0.085 * midK ) * side; vec3 px = dFdx( vWp ), py = dFdy( vWp ), gx = cross( py, Rn ), gy = cross( Rn, px ); float dt = dot( px, gx ); vec3 jg = ( gx * dFdx( jh ) + gy * dFdy( jh ) ) * sign( dt ) / max( abs( dt ), 1e-6 ); jg *= min( 1.0, 0.9 / max( length( jg ), 1e-4 ) ); nrw = normalize( mix( nrw, n1, 0.36 + 0.34 * farK ) - jg * ( 1.0 - 0.9 * farK ) );',
          // every block sits a little differently and has its own shade
          ' float tq = fract( B.z * 13.7 ); nrw = normalize( nrw + ( vec3( - Rn.z, 0.0, Rn.x ) * ( B.z - 0.5 ) + vec3( 0.0, tq - 0.5, 0.0 ) ) * 0.34 * side * midK + vec3( - Rn.z, 0.0, Rn.x ) * ( B.w - 0.5 ) * 0.22 * side ); tx *= ( 1.0 - 0.66 * k1 ) * ( 1.0 - 0.50 * k2 ) * mix( 1.0, ( 0.80 + 0.40 * tq ), side * ( 0.35 + 0.65 * midK ) ) * mix( 1.0, 0.84 + 0.32 * B.w, side ); tx = mix( tx, tx * vec3( 1.16, 0.98, 0.82 ), side * smoothstep( 0.55, 0.95, B.w ) );',
          // close to, the grain of the stone itself
          '#ifndef LITE', ' float gk = 1.0 - smoothstep( 4.0, 15.0, dist ); if ( gk > 0.01 ) { vec4 gr = texture2D( tNoise, ( rw.x > 0.5 ? vWp.zy : rw.y > 0.5 ? vWp.xz : vWp.xy ) * 3.7 ); tx *= 1.0 + gk * ( ( gr.g - 0.53 ) * 0.50 + ( gr.b - 0.42 ) * 0.24 ); ro = clamp( ro - gk * ( gr.b - 0.42 ) * 0.22, 0.1, 1.0 ); }', '#endif',
          // water marks, rust from the tin lodes, lichen, the white under where birds sit
          ' float st = texture2D( tNoise, vec2( ( vWp.x * 0.83 + vWp.z * 0.71 ) * 0.031 + jw.x * 0.12, vWp.y * 0.0095 + jw.y * 0.05 ) ).g * 0.6',
          '#ifdef LITE', ' + nz.r * 0.4;', '#else', ' + texture2D( tNoise, vec2( ( vWp.x * 0.62 - vWp.z * 0.88 ) * 0.0127 + jw.y * 0.07, vWp.y * 0.0041 + 0.3 ) ).r * 0.4;', '#endif',
          ' float up_ = smoothstep( - 0.25, 0.35, Rn.y ); tx *= mix( 1.0, 0.56, smoothstep( 0.52, 0.72, st ) * side ); tx = mix( tx, lum * vec3( 1.75, 0.88, 0.40 ), smoothstep( 0.60, 0.80, 1.0 - st + ( nz.b - 0.5 ) * 0.4 ) * side * 0.42 );',
          // under a storm the warm stone goes the colour of slate (an atmosphere's rock: how much of its own colour it keeps, and how light it stays)
          ' tx = mix( dot( tx, vec3( 0.3, 0.55, 0.15 ) ) * vec3( 0.94, 0.99, 1.08 ), tx, uRock.x ) * uRock.y;',
          '#ifdef LITE', ' float lic = nz2.g * 0.78', '#else', ' float lic = nz2.g * 0.42 + texture2D( tNoise, vWp.xz * 0.43 + vWp.y * 0.31 ).g * 0.36', '#endif',
          ' + l0 * 0.75 * ( 1.0 - 0.6 * farK ); tx = mix( tx, vec3( 0.36, 0.215, 0.035 ) * ( 0.6 + lic ), smoothstep( 0.55, 0.74, lic ) * smoothstep( 3.2, 5.0, vWp.y + jw.x * 3.0 ) * smoothstep( 17.0, 8.0, vWp.y + jw.y * 8.0 ) * up_ * 0.60 ); tx = mix( tx, vec3( 0.26, 0.29, 0.21 ) * ( 0.5 + lic ), smoothstep( 0.52, 0.72, 1.0 - lic + ( nz.r - 0.5 ) * 0.5 ) * smoothstep( 7.0, 15.0, vWp.y ) * up_ * 0.50 );',
          '#ifndef LITE',
          ' float gwh = texture2D( tNoise, vec2( ( vWp.x - vWp.z ) * 0.0047 + jw.y * 0.1, vWp.y * 0.0093 + B.w * 0.21 ) ).r, gu = smoothstep( 0.50, 0.74, texture2D( tNoise, vec2( ( vWp.x * 0.8 + vWp.z ) * 0.147 + jw.x * 0.3, vWp.y * 0.013 + B.w ) ).g ) * smoothstep( 0.60, 0.74, gwh ) * smoothstep( 0.45, 0.60, B.w ) * smoothstep( 9.0, 17.0, vWp.y ) * side; tx = mix( tx, vec3( 0.50, 0.49, 0.45 ), gu * 0.62 * ( 1.0 - turf ) );',
          '#endif',
          ' if ( turf > 0.01 ) { vec2 q = vWp.xz * 0.40, q2 = vWp.xz * 0.029; vec3 e1 = texture( tAlb, vec3( q, 4.0 ) ).rgb, e2 = texture( tAlb, vec3( q2, 5.0 ) ).rgb, en = texture( tNR, vec3( q, 4.0 ) ).rgb, eo = texture( tNR, vec3( q2, 5.0 ) ).rgb; vec4 nf = texture2D( tNoise, vWp.zx * 0.31 + jw * 0.4 ); g = lin( mix( e1, e2, 0.30 + 0.5 * farK ) ); float nk = 1.0 - smoothstep( 10.0, 42.0, dist );',
          '#ifndef LITE', '  if ( nk > 0.01 ) { vec3 e3 = lin( texture( tAlb, vec3( vWp.zx * 1.37, 4.0 ) ).rgb ); g = mix( g, e3 * 1.2, nk * 0.55 ); en = mix( en, texture( tNR, vec3( vWp.zx * 1.37, 4.0 ) ).grb, nk * 0.5 ); }', '#endif',
          '  float gl = dot( g, vec3( 0.3, 0.55, 0.15 ) ); gl = mix( gl, 0.105, - 0.35 ); g = mix( g, max( gl, 0.012 ) * mix( vec3( 1.42, 1.04, 0.48 ), vec3( 0.82, 1.10, 0.52 ), smoothstep( 0.30, 0.68, nz.r + ( nf.g - 0.5 ) * 0.3 ) ), 0.68 ) * ( 0.60 + 0.42 * nz.g + 0.34 * nf.r );',
          '  float he = nz.b * 0.50 + nz2.b * 0.22 + texture2D( tNoise, vWp.xz * 0.0063 ).g * 0.45 + ( nf.g - 0.5 ) * 0.42; g = mix( g, mix( vec3( 0.066, 0.056, 0.030 ), vec3( 0.135, 0.076, 0.070 ), smoothstep( 0.38, 0.62, nf.g ) ) * ( 0.45 + 0.7 * nf.r + gl * 2.6 ), smoothstep( 0.62, 0.86, he ) * 0.72 ); g = mix( g, mix( vec3( 0.045, 0.060, 0.020 ), vec3( 0.34, 0.235, 0.022 ), smoothstep( 0.46, 0.62, nf.g ) ) * ( 0.5 + 0.8 * nf.r ), smoothstep( 0.70, 0.78, nz2.r * 0.55 + nz.g * 0.42 + ( nf.r - 0.5 ) * 0.25 ) * smoothstep( 0.50, 0.62, he ) * 0.8 ); g *= 0.72 + 0.28 * smoothstep( 0.55, 0.95, turf );',
          '  float fm = smoothstep( 0.44, 0.20, vTint.b ); if ( fm > 0.01 ) { vec2 fq = vWp.xz * 0.00117 + jw * 0.010; float fc = texture2D( tNoise, fq ).b, fd = texture2D( tNoise, fq * 1.93 + 0.31 ).r, fe = texture2D( tNoise, vWp.zx * 0.0021 + 0.7 ).r; vec3 fg = mix( vec3( 0.105, 0.128, 0.040 ), mix( vec3( 0.190, 0.155, 0.070 ), vec3( 0.125, 0.092, 0.060 ), smoothstep( 0.55, 0.6, fe ) ), smoothstep( 0.46, 0.54, fd ) ); g = mix( g, fg * ( 0.75 + 0.5 * nz2.g ) * ( 0.85 + 0.3 * sin( dot( vWp.xz, vec2( 0.9, 0.5 ) ) * 1.3 ) * midK ), fm * 0.8 ); g = mix( g, mix( vec3( 0.050, 0.060, 0.024 ), vec3( 0.13, 0.12, 0.10 ), nz2.r ), fm * ( 1.0 - smoothstep( 0.030, 0.085, fc ) ) * 0.85 ); }',
          '  tx = mix( tx, g, turf ); ro = mix( ro, 0.93, turf ); nrw = normalize( mix( nrw, normalize( Nw + vec3( en.r * 2.0 - 1.0 + ( eo.r * 2.0 - 1.0 ) * 0.7, 0.0, en.g * 2.0 - 1.0 + ( eo.g * 2.0 - 1.0 ) * 0.7 ) * ( 1.0 - 0.5 * farK ) ), turf ) ); }',
          // the coves have sand and shingle
          ' float sand = smoothstep( 0.55, 0.75, vTint.b + ( nz2.r - 0.5 ) * 0.2 ) * smoothstep( 0.62, 0.86, Nw.y ) * ( 1.0 - turf ); if ( sand > 0.01 ) { vec3 sg = lin( texture( tAlb, vec3( vWp.xz * 0.55, 3.0 ) ).rgb ); float sl = dot( sg, vec3( 0.3, 0.55, 0.15 ) ); tx = mix( tx, mix( sg, vec3( 0.42, 0.34, 0.23 ) * ( 0.75 + sl ), smoothstep( 0.35, 0.6, nz.g ) ), sand ); ro = mix( ro, 0.9, sand ); nrw = normalize( mix( nrw, Nw, sand * 0.8 ) ); }',
          ' float yy = vWp.y + ( nz2.r - 0.5 ) * 1.7 + ( nz.r - 0.5 ) * 1.2, tide = smoothstep( 3.6, 2.0, yy ) * ( 1.0 - sand * 0.6 ); tx = mix( tx, lum * vec3( 0.20, 0.20, 0.21 ), tide * ( 1.0 - smoothstep( 1.7, 0.9, yy ) * 0.6 ) * 0.88 ); tx = mix( tx, vec3( 0.23, 0.215, 0.185 ) * ( 0.4 + nz2.g ), smoothstep( 1.8, 1.0, yy ) * smoothstep( 0.42, 0.62, lic ) * ( 1.0 - sand ) * 0.55 ); tx = mix( tx, vec3( 0.045, 0.070, 0.020 ) * ( 0.6 + nz2.g ), smoothstep( 1.0, 0.1, yy + ( nz2.b - 0.5 ) * 0.9 ) * ( 1.0 - sand ) * 0.85 );',
          ' wet = clamp( tide * 0.85 + uWetW * smoothstep( -0.2, 0.7, Nw.y ) * ( 1.0 - 0.6 * turf ) + smoothstep( 0.62, 0.78, st ) * side * uWetW * 0.8, 0.0, 1.0 ); tx *= 0.62 + 0.76 * vTint.r; tx *= mix( 1.0, 0.66, uWetW * ( 1.0 - tide ) * 0.8 ); wAO *= 1.0 - 0.55 * k1; vec3 nv_ = fwidth( nrw ); ro = sqrt( min( 1.0, ro * ro * mix( 1.0, 0.15, wet ) + min( dot( nv_, nv_ ) * 0.55, 0.6 ) ) ); wetR = 0.0;']).concat([
          ' tx *= mix( 1.0, 0.58, wet * 0.55 ); diffuseColor.rgb = tx;']).join('\n'))
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp( ro * mix( 1.0, 0.36, wet * wetR ), 0.08, 1.0 );')
        .replace('#include <normal_fragment_maps>', 'normal = normalize( ( viewMatrix * vec4( nrw, 0.0 ) ).xyz );')
        // the sun cannot light a grain on a face that is turned away from it
        .replace('#include <lights_fragment_begin>', cave ? '#include <lights_fragment_begin>' : T.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= smoothstep( - 0.05, 0.20, dot( normalize( ( viewMatrix * vec4( mix( Rn, Nw, 0.35 ), 0.0 ) ).xyz ), directLight.direction ) );'))
        .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= wAO; reflectedLight.indirectSpecular *= wAO * wAO; reflectedLight.directDiffuse *= 0.4 + 0.6 * wAO; reflectedLight.directSpecular *= wAO;');
    });
  };

  // a world that will be wanted soon: its files are fetched now and wait in the browser's own store
  Mt.warm = function (name) { (name === 'mine' ? ['.json', '.glb', '.la.webp', '.lb.webp', '.map.webp'] : ['.json', '.glb.gz', '.hf.webp', '.sea.webp', '.vol.webp']).forEach(function (e) { fetch(url + name + e + VER).then(function (r) { return r.arrayBuffer(); }).catch(function () {}); }); };

  // ---------------------------------------------------------------- a world file: <name>.glb (still pieces, moving pieces), .json (collision, places, lamps)
  Mt.level = function (name, prog) {
    prog = prog || function () {}; var out = { root: new T.Group(), dyn: {}, fine: [], still: [], rock: [], data: null }, u = url + name;
    if (name === 'coast') return Mt.coast(name, prog, out);
    return Promise.all([Mt.load(), fetch(u + '.json' + VER).then(function (r) { return r.json(); }), SR.Chars.decoder().then(function (d) { return new Promise(function (ok, no) { var l = new T.GLTFLoader(); l.setMeshoptDecoder(window.MeshoptDecoder); l.load(u + '.glb' + VER, ok, undefined, no); }); })]).then(function (a) {
      prog(.6); out.data = a[1]; var world = out.world = Mt.world(), rock = out.rockMat = Mt.rock({ cave: !!a[1].cave }), sh = R.q.shadow > 0;
      a[2].scene.updateMatrixWorld(true); a[2].scene.children.slice().forEach(function (o) {
        var e = o.userData, m = o; if (!m.isMesh) return; m.material = e.kind === 'rock' ? rock : world; m.receiveShadow = true; m.castShadow = sh && !!(a[1].cave || e.shadow) && !e.fine; m.matrixAutoUpdate = false; m.updateMatrix(); m.geometry.computeBoundingSphere();
        if (e.kind === 'dyn') { var g = new T.Group(), id = m.name.replace(/^dyn_/, ''); g.name = id; g.position.fromArray(e.piv); g.rotation.y = e.yaw || 0; g.add(m); m.castShadow = sh; out.root.add(g); out.dyn[id] = g; } else { m.matrixWorld.copy(m.matrix); m.matrixWorldAutoUpdate = false; out.root.add(m); (e.kind === 'rock' ? out.rock : e.fine ? out.fine : out.still).push(m); } });
      var d = a[1]; return d.cave ? Mt.cave(name, d) : null;
    }).then(function () { prog(1); return out; });
  };
  // the mine: its walls and roof as grids, and the lamplight as two boxes of numbers
  Mt.cave = function (name, d) {
    var u = url + name, c = d.cave, v = d.vol; return Promise.all([Mt.pixels(u + '.map.webp'), Mt.pixels(u + '.la.webp'), Mt.pixels(u + '.lb.webp')]).then(function (p) {
      var n = c.nx * c.nz, q = p[0].data, D = new Float32Array(n), H = new Float32Array(n), F = new Float32Array(n); for (var i = 0; i < n; i++) { D[i] = (q[i * 4] - 128) * .05; H[i] = q[i * 4 + 1] * .2; F[i] = (q[i * 4 + 2] - 200) * .02; }
      d.grids = { cave: { x0: c.x0, z0: c.z0, cell: c.cell, nx: c.nx, nz: c.nz, d: D, c: H }, hf: { x0: c.x0, z0: c.z0, cell: c.cell, nx: c.nx, nz: c.nz, h: F } };
      function box(im) { var o = new Uint8Array(v.nx * v.ny * v.nz * 4), s = new Uint8Array(im.data.buffer), w = im.width; for (var k = 0; k < v.nz; k++) { var cx = (k / v.per | 0) * v.nx, cy = (k % v.per) * v.ny; for (var j = 0; j < v.ny; j++) { var a = ((cy + j) * w + cx) * 4; o.set(s.subarray(a, a + v.nx * 4), (k * v.ny + j) * v.nx * 4); } } return o; }
      d.light = { a: box(p[1]), b: box(p[2]), nx: v.nx, ny: v.ny, nz: v.nz, x: v.x, y: v.y, z: v.z, cell: v.cell };
    });
  };
  // ---------------------------------------------------------------- the coast: read straight out of the packed file into big shared buffers
  function unzip(b) {   // the file is gzipped whole; some servers undo that on the way
    if (b[0] !== 31 || b[1] !== 139) return Promise.resolve(b);
    if (window.DecompressionStream) return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer().then(function (a) { return new Uint8Array(a); });
    return Promise.resolve(inflate(b));
  }
  function inflate(s) {   // for browsers without the above
    var p = 10, bb = 0, bn = 0, f = s[3], o, n = 0; if (f & 4) p += 2 + s[p] + (s[p + 1] << 8); if (f & 8) while (s[p++]); if (f & 16) while (s[p++]); if (f & 2) p += 2; o = new Uint8Array((s[s.length - 4] | s[s.length - 3] << 8 | s[s.length - 2] << 16 | s[s.length - 1] << 24) >>> 0);
    function bits(k) { while (bn < k) { bb |= s[p++] << bn; bn += 8; } var v = bb & ((1 << k) - 1); bb >>>= k; bn -= k; return v; }
    function tree(L) { var c = new Uint16Array(16), at = new Uint16Array(16), y = new Uint16Array(L.length), i; for (i = 0; i < L.length; i++) c[L[i]]++; c[0] = 0; for (i = 1; i < 16; i++) at[i] = at[i - 1] + c[i - 1]; for (i = 0; i < L.length; i++) if (L[i]) y[at[L[i]]++] = i; return { c: c, s: y }; }
    function sym(t) { var code = 0, first = 0, idx = 0; for (var l = 1; l < 16; l++) { code |= bits(1); var c = t.c[l]; if (code - c < first) return t.s[idx + code - first]; idx += c; first = first + c << 1; code <<= 1; } return -1; }
    var LB = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258], LE = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0], DB = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577], end = 0, i;
    while (!end) {
      end = bits(1); var ty = bits(2), lt, dt; if (!ty) { bb = bn = 0; var m = s[p] | s[p + 1] << 8; p += 4; o.set(s.subarray(p, p + m), n); p += m; n += m; continue; }
      if (ty === 1) { var L = new Uint8Array(288); for (i = 0; i < 288; i++) L[i] = i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8; lt = tree(L); dt = tree(new Uint8Array(30).fill(5)); }
      else { var hl = bits(5) + 257, hd = bits(5) + 1, hc = bits(4) + 4, C = new Uint8Array(19), O = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15]; for (i = 0; i < hc; i++) C[O[i]] = bits(3); var ct = tree(C), A = new Uint8Array(hl + hd); for (i = 0; i < hl + hd;) { var y = sym(ct); if (y < 16) A[i++] = y; else { var v = y === 16 ? A[i - 1] : 0, r = y === 16 ? 3 + bits(2) : y === 17 ? 3 + bits(3) : 11 + bits(7); while (r--) A[i++] = v; } } lt = tree(A.subarray(0, hl)); dt = tree(A.subarray(hl)); }
      for (;;) { var c = sym(lt); if (c < 256) o[n++] = c; else if (c === 256) break; else { c -= 257; var ln = LB[c] + bits(LE[c]), d = sym(dt), ds = DB[d] + bits(d < 4 ? 0 : (d >> 1) - 1); while (ln--) { o[n] = o[n - ds]; n++; } } }
    }
    return o;
  }
  // a batch whose corners and indices we fill in ourselves (three's own way copies every number through a function call)
  function batch(max, g, mat) { var b = new T.BatchedMesh(max, 4, 4, mat); b.geometry.dispose(); b.geometry = g; b._geometryInitialized = true; b.frustumCulled = false; b.receiveShadow = true; b.matrixAutoUpdate = b.matrixWorldAutoUpdate = false; return b; }
  // into the shadows goes a plainer version of everything: nobody sees the difference, and it is a third of the work
  function shade(b, map) { b.onBeforeShadow = function (r, o, c, sc, g, m) { var I = b._instanceInfo, i, k, n = I.length; for (i = 0; i < n; i++) { k = I[i].geometryIndex; if (map[k] != null) { I[i].was = k; I[i].geometryIndex = map[k]; } } T.BatchedMesh.prototype.onBeforeShadow.call(b, r, o, c, sc, g, m); for (i = 0; i < n; i++) if (I[i].was != null) { I[i].geometryIndex = I[i].was; I[i].was = null; } }; }
  function entry(b, p, at, n) { var c = p.max, r = new T.Box3(new T.Vector3(0, 0, 0), new T.Vector3(c[0], c[1], c[2])), s = r.getBoundingSphere(new T.Sphere()); b._geometryInfo.push({ vertexStart: p.v0, vertexCount: p.n, reservedVertexCount: p.n, indexStart: at, indexCount: n, reservedIndexCount: n, start: at, count: n, boundingBox: r, boundingSphere: s, active: true }); return b._geometryCount++; }
  var COBBLES = 14;   // (their tile in tools/world/textures.py)
  Mt.coast = function (name, prog, out) {
    var u = url + name, t0; return Promise.all([Mt.load(), fetch(u + '.json' + VER).then(function (r) { return r.json(); }), fetch(u + '.glb.gz' + VER).then(function (r) { if (!r.ok) throw new Error(u + ' ' + r.status); return r.arrayBuffer(); }).then(function (b) { return unzip(new Uint8Array(b)); }), SR.Chars.decoder(), Mt.pixels(u + '.hf.webp'), Mt.pixels(u + '.sea.webp'), Mt.pixels(u + '.vol.webp')]).then(function (a) {
      prog(.6); t0 = performance.now(); var d = out.data = a[1], b = a[2], dv = new DataView(b.buffer, b.byteOffset), jl = dv.getUint32(12, true), j = JSON.parse(new TextDecoder().decode(b.subarray(20, 20 + jl))), bin = b.subarray(28 + jl), D = window.MeshoptDecoder, sh = R.q.shadow > 0;
      out.world = Mt.world({ coast: 1 }); out.rockMat = Mt.rock({}); out.sets = []; out.moving = []; out.tpl = {};
      // what is in the file
      var P = j.nodes.map(function (nd) { var pr = j.meshes[nd.mesh].primitives[0], at = pr.attributes, ac = j.accessors, e = nd.extras; return { name: nd.name, e: e, at: at, ix: pr.indices, n: ac[at.POSITION].count, ni: ac[pr.indices].count, big: ac[pr.indices].componentType === 5125, max: ac[at.POSITION].max.map(function (q) { return q / 65535; }), o: nd.translation, s: nd.scale[0], rock: e.kind === 'rock' }; });
      function view(i, to) { var x = j.bufferViews[i].extensions.EXT_meshopt_compression; D.decodeGltfBuffer(to, x.count, x.byteStride, bin.subarray(x.byteOffset, x.byteOffset + x.byteLength), x.mode, x.filter); }
      function vb(p, a, to) { view(j.accessors[p.at[a]].bufferView, to); }
      function ib(p, to, at, base) { var k = p.big ? 4 : 2, q = new Uint8Array(p.ni * k), s, i; view(j.accessors[p.ix].bufferView, q); s = p.big ? new Uint32Array(q.buffer) : new Uint16Array(q.buffer); for (i = 0; i < p.ni; i++) to[at + i] = s[i] + base; }
      function heap(L, rock) {   // all the pieces of one kind of surface in one set of buffers
        var V = 0, I = 0; L.forEach(function (p) { p.v0 = V; p.i0 = I; V += p.n; I += p.ni; }); var pos = new Uint16Array(V * 4), nor = new Int8Array(V * 4), tin = new Uint8Array(V * 4), uv = rock ? null : new Uint16Array(V * 2), mt = rock ? null : new Uint8Array(V * 4), ix = V > 65535 ? new Uint32Array(I) : new Uint16Array(I), by = function (a) { return new Uint8Array(a.buffer); }, bp = by(pos), bn = by(nor), bu = uv && by(uv);
        L.forEach(function (p) {
          vb(p, 'POSITION', bp.subarray(p.v0 * 8, (p.v0 + p.n) * 8)); vb(p, '_TINT', tin.subarray(p.v0 * 4, (p.v0 + p.n) * 4)); ib(p, ix, p.i0, p.v0);
          if (rock) normals(pos, nor, ix, p); else { vb(p, 'NORMAL', bn.subarray(p.v0 * 4, (p.v0 + p.n) * 4)); vb(p, 'TEXCOORD_0', bu.subarray(p.v0 * 4, (p.v0 + p.n) * 4)); vb(p, '_MAT', mt.subarray(p.v0 * 4, (p.v0 + p.n) * 4)); }
          if (p.e.bn != null) { var x = j.bufferViews[p.e.bn].extensions.EXT_meshopt_compression, q = new Int16Array(x.count * 4); view(p.e.bn, by(q)); for (var i = 0; i < x.count; i++) { var k = ((q[i * 4] & 65535) + p.v0) * 4; nor[k] = q[i * 4 + 1]; nor[k + 1] = q[i * 4 + 2]; nor[k + 2] = q[i * 4 + 3]; } } });
        var g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 4, true)); g.setAttribute('normal', new T.BufferAttribute(nor, 4, true)); g.setAttribute('_tint', new T.BufferAttribute(tin, 4, true)); if (!rock) { g.setAttribute('uv', new T.BufferAttribute(uv, 2, true)); g.setAttribute('_mat', new T.BufferAttribute(mt, 4, true)); } g.setIndex(new T.BufferAttribute(ix, 1)); return g;
      }
      var acc = new Float32Array(3 * 65536);
      function normals(pos, nor, ix, p) {   // rock: from its finest level, big faces counting for more
        if (p.n * 3 > acc.length) acc = new Float32Array(p.n * 3); else acc.fill(0, 0, p.n * 3); var e = p.i0 + p.e.lods[0], v0 = p.v0, i, k;
        for (i = p.i0; i < e; i += 3) { var a = ix[i], b = ix[i + 1], c = ix[i + 2], a4 = a * 4, b4 = b * 4, c4 = c * 4, ux = pos[b4] - pos[a4], uy = pos[b4 + 1] - pos[a4 + 1], uz = pos[b4 + 2] - pos[a4 + 2], vx = pos[c4] - pos[a4], vy = pos[c4 + 1] - pos[a4 + 1], vz = pos[c4 + 2] - pos[a4 + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; a = (a - v0) * 3; b = (b - v0) * 3; c = (c - v0) * 3; acc[a] += x; acc[a + 1] += y; acc[a + 2] += z; acc[b] += x; acc[b + 1] += y; acc[b + 2] += z; acc[c] += x; acc[c + 1] += y; acc[c + 2] += z; }
        for (i = 0; i < p.n; i++) { var X = acc[i * 3], Y = acc[i * 3 + 1], Z = acc[i * 3 + 2], l = 127 / (Math.sqrt(X * X + Y * Y + Z * Z) || (Y = 1)); k = (v0 + i) * 4;   // (faces without a size say no way: up, or it is no number for the card)
          nor[k] = X * l; nor[k + 1] = Y * l; nor[k + 2] = Z * l; }
      }
      var rk = P.filter(function (p) { return p.rock; }), wd = P.filter(function (p) { return !p.rock && p.e.kind !== 'dyn'; }), dy = P.filter(function (p) { return p.e.kind === 'dyn'; }), by = {}; P.forEach(function (p) { by[p.name] = p; });
      var m4 = new T.Matrix4(), q4 = new T.Quaternion(), UP = new T.Vector3(0, 1, 0), v3 = new T.Vector3(), s3 = new T.Vector3(), PLAIN = new T.Vector4(.5, .5, .5, 0), own = new T.Vector4();
      // ---- rock
      var single = rk.filter(function (p) { return p.name.slice(0, 2) !== 'm_'; }), rb = out.rockBatch = batch(single.length + d.inst.length, heap(rk, true), out.rockMat); rb.castShadow = sh; rk.forEach(function (p) { var at = p.i0; p.ids = p.e.lods.map(function (n) { var id = n ? entry(rb, p, at, n) : -1; at += n; return id; }); });
      // where a piece stands: its own corner and size inside whatever it is part of
      function stand(b, p, x, y, z, yaw, sx, sy, sz, ids, near, far, o) { q4.setFromAxisAngle(UP, yaw); m4.compose(v3.set(x, y, z), q4, s3.set(sx, sy, sz)); var a = p.o, k = p.s, e = m4.elements; own.set(a[0], a[1], a[2], 1).applyMatrix4(m4); e[12] = own.x; e[13] = own.y; e[14] = own.z; for (var i = 0; i < 12; i++) e[i] *= k; var id = b.addInstance(ids.find(function (g) { return g >= 0; })); b.setMatrixAt(id, m4); own.set(p.max[0] / 2, p.max[1] / 2, p.max[2] / 2, 1).applyMatrix4(m4); var r = Math.sqrt(p.max[0] * p.max[0] + p.max[1] * p.max[1] + p.max[2] * p.max[2]) / 2 * k * Math.max(sx, sy, sz), st = Object.assign({ b: b, i: id, g: ids, x: own.x, y: own.y, z: own.z, r: r, a: near, c: far, cur: -9, e: 1e9, nm: p.name }, o); if (!yaw && ids.length > 2 && b === rb) { st.hx = p.max[0] / 2 * k * sx; st.hy = p.max[1] / 2 * k * sy; st.hz = p.max[2] / 2 * k * sz; } out.sets.push(st); b.setVisibleAt(id, false); return st; }
      rk.forEach(function (p) { while (p.ids.length < 4) p.ids.push(p.ids[p.ids.length - 1]); }); var dark = {}; rk.forEach(function (p) { dark[p.ids[0]] = p.ids[1]; dark[p.ids[1]] = p.ids[2]; }); shade(rb, dark);
      single.forEach(function (p) { stand(rb, p, 0, 0, 0, 0, 1, 1, 1, p.ids, 105, 360, { e: 1000 }); });
      d.inst.forEach(function (q) { var p = by['m_' + q[0]]; stand(rb, p, q[1], q[2], q[3], q[4], q[5], q[5], q[5], p.ids, 90 * q[5], 300 * q[5], { e: 850 * q[5] }); });
      // ---- buildings and props; the things only drawn near to are a batch of their own over the same buffers, without shadows
      var wg = heap(wd, false), cells = wd.filter(function (p) { return p.e.kind === 'cell'; }), wb = out.worldBatch = batch(cells.length + d.kits.length, wg, out.world), fb = out.fineBatch = batch(cells.length + d.kits.length, wg, out.world); wb.castShadow = sh;
      var dim = {}; wd.forEach(function (p) { var l = p.e.lods, i = p.i0; p.ids = [l[0] ? entry(wb, p, i, l[0]) : -1, l[2] ? entry(wb, p, i + l[0] + l[1], l[2]) : -1]; p.fid = l[1] ? entry(fb, p, i + l[0], l[1]) : -1; if (p.ids[0] >= 0 && p.ids[1] >= 0 && !p.e.room) dim[p.ids[0]] = p.ids[1]; }); shade(wb, dim);
      cells.forEach(function (p) { var in_ = p.e.room; if (p.ids[0] >= 0 || p.ids[1] >= 0) wb.setColorAt(stand(wb, p, 0, 0, 0, 0, 1, 1, 1, [p.ids[0], p.ids[1], p.ids[1]], in_ ? 60 : 95, 1500).i, PLAIN); if (p.fid >= 0) fb.setColorAt(stand(fb, p, 0, 0, 0, 0, 1, 1, 1, [p.fid, -1, -1], in_ ? 16 : 46, 1e9).i, PLAIN); });
      d.kits.forEach(function (q) { var p = by['k_' + q[0]]; own.set(q[8], q[9], q[10], q[11]); var c = own.clone(), far = q[0].length < 3 || q[0][0] === 'u' ? 2600 : q[0].slice(0, 5) === 'thorn' ? 800 : 420; if (p.ids[0] >= 0) wb.setColorAt(stand(wb, p, q[1], q[2], q[3], q[4], q[5], q[6], q[7], [p.ids[0], p.ids[1], p.ids[1]], far > 1e3 ? 85 : far > 420 ? 60 : 50, far).i, c); if (p.fid >= 0) fb.setColorAt(stand(fb, p, q[1], q[2], q[3], q[4], q[5], q[6], q[7], [p.fid, -1, -1], 40, 1e9).i, c); });
      [rb, wb, fb].forEach(function (b) { out.root.add(b); });
      // the cobbled floors as they are drawn, for what stands on them (W.setFloors): every level face of the cobbles outdoors
      var fl = [], XY = wg.attributes.position.array, MA = wg.attributes._mat.array, IX = wg.index.array, c3 = [0, 0, 0, 0, 0, 0, 0, 0, 0];
      cells.forEach(function (p) { if (p.e.room) return; for (var i = p.i0; i < p.i0 + p.e.lods[0]; i += 3) { if (MA[IX[i] * 4] !== COBBLES) continue; for (var k = 0; k < 9; k++) c3[k] = p.o[k % 3] + XY[IX[i + (k / 3 | 0)] * 4 + k % 3] / 65535 * p.s;
          var ux = c3[3] - c3[0], uy = c3[4] - c3[1], uz = c3[5] - c3[2], vx = c3[6] - c3[0], vy = c3[7] - c3[1], vz = c3[8] - c3[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; if (ny > 0 && ny * ny > .81 * (nx * nx + ny * ny + nz * nz)) Array.prototype.push.apply(fl, c3); } });
      out.floors = new Float32Array(fl);
      // and the drawn land itself (the stretches of rock, not the loose pieces): the faces anybody could stand on
      var rl = [], XR = rb.geometry.attributes.position.array, IR = rb.geometry.index.array;
      single.forEach(function (p) { for (var i = p.i0; i < p.i0 + p.e.lods[0]; i += 3) { for (var k = 0; k < 9; k++) c3[k] = p.o[k % 3] + XR[IR[i + (k / 3 | 0)] * 4 + k % 3] / 65535 * p.s;
          var ux = c3[3] - c3[0], uy = c3[4] - c3[1], uz = c3[5] - c3[2], vx = c3[6] - c3[0], vy = c3[7] - c3[1], vz = c3[8] - c3[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; if (ny > 0 && ny * ny > .56 * (nx * nx + ny * ny + nz * nz)) rl.push(c3[0], c3[1], c3[2], c3[3], c3[4], c3[5], c3[6], c3[7], c3[8]); } });
      out.land = new Float32Array(rl);
      // ---- parts that move, and templates to copy
      dy.forEach(function (p) {
        var g = heap([p], false), grp = new T.Group(), id = p.name.slice(4), at = 0; grp.name = id; g.boundingBox = new T.Box3(new T.Vector3(), new T.Vector3().fromArray(p.max)); g.boundingSphere = g.boundingBox.getBoundingSphere(new T.Sphere());
        p.e.lods.forEach(function (n, i) { if (!n) return; var h = new T.BufferGeometry(); for (var k in g.attributes) h.setAttribute(k, g.attributes[k]); h.setIndex(new T.BufferAttribute(g.index.array.subarray(at, at + n), 1)); h.boundingBox = g.boundingBox; h.boundingSphere = g.boundingSphere; at += n; var m = new T.Mesh(h, out.world); m.position.fromArray(p.o); m.scale.setScalar(p.s); m.receiveShadow = true; m.castShadow = sh && i !== 1; m.userData.lod = i; m.visible = i < 2; m.updateMatrix(); m.matrixAutoUpdate = false; grp.add(m); });
        grp.position.fromArray(p.e.piv); grp.rotation.y = p.e.yaw || 0; if (p.e.hide) grp.visible = false; if (grp.children.some(function (m) { return m.userData.lod === 2; })) { out.tpl[id] = grp; if (id === 'marigold') SR.Rooms(grp, [2.62, 5.27, 7.77]); } else out.root.add(grp); out.dyn[id] = grp; });
      d.masts.forEach(function (q, i) { var g = Mt.make(out, 'mast'); g.position.set(q[0], q[1], q[2]); g.rotation.y = q[3]; g.name = 'mast' + i; out.dyn['mast' + i] = g; out.root.add(g); });
      ['smack0', 'smack1', 'smack2', 'smack3'].forEach(function (id) { if (out.tpl[id]) heal(out.tpl[id]); });
      out.boats = d.moored.map(function (q) { var g = Mt.make(out, q[0]); g.position.set(q[1], 0, q[2]); g.rotation.set(0, q[3], 0, 'YXZ'); g.userData.at = q; out.root.add(g); return g; });
      // ---- what stops you
      var f = d.hf, H = new Float32Array(f.nx * f.nz), s = a[4].data; for (var i = 0; i < H.length; i++) H[i] = (s[i * 4] * 256 + s[i * 4 + 1]) * .05 - 40; f.h = H;
      var V = a[6].data, W0 = a[6].width, x = 0, y = 0, rh = 0; var jj; d.vols.forEach(function (v) { var nx = v.n[0], ny = v.n[1], nz = v.n[2], o = v.d = new Int8Array(nx * ny * nz); for (var k = 0; k < nz; k += 3) { if (x + nx > W0) { x = 0; y += rh; rh = 0; } for (var c = 0; c < 3 && k + c < nz; c++) for (var jj = 0; jj < ny; jj++) { var at = (k + c) * nx * ny + jj * nx, fr = ((y + jj) * W0 + x) * 4 + c; for (var ii = 0; ii < nx; ii++) o[at + ii] = V[fr + ii * 4] - 128; } x += nx; if (ny > rh) rh = ny; } });
      // the sea's picture: how deep, how white, and (half size, below) how open to the swell
      var S = d.sea, sp = a[5].data, nn = S.nx * S.nz, hx = S.nx >> 1, hz = S.nz >> 1; S.d = new Uint8Array(nn); S.f = new Uint8Array(nn); S.e = new Uint8Array(hx * hz); for (i = 0; i < nn; i++) { S.d[i] = sp[i * 4 + 1]; S.f[i] = sp[(nn + i) * 4 + 1]; } for (jj = 0; jj < hz; jj++) for (i = 0; i < hx; i++) S.e[jj * hx + i] = sp[((S.nz * 2 + jj) * S.nx + i) * 4 + 1];
      out.ms = performance.now() - t0; return Promise.all(d.lights.map(function (v) { return Promise.all(['a', 'b'].concat(v.room ? ['s'] : []).map(function (k) { return Mt.pixels(u + '.' + v.name + k + '.webp'); })).then(function (p) {
        function box(im, k) { var o = new Uint8Array(v.nx * v.ny * v.nz * 4), s = new Uint8Array(im.data.buffer), w = im.width; for (k = 0; k < v.nz; k++) { var cx = (k / v.per | 0) * v.nx, cy = (k % v.per) * v.ny; for (var j = 0; j < v.ny; j++) { var a = ((cy + j) * w + cx) * 4; o.set(s.subarray(a, a + v.nx * 4), (k * v.ny + j) * v.nx * 4); } } return o; }
        v.a = box(p[0]); v.b = box(p[1]); if (p[2]) { var s = box(p[2]); for (var i = 0; i < s.length; i += 4) { v.a[i + 3] = s[i]; v.b[i + 3] = s[i + 1]; } } }); })); }).then(function () { prog(1); return out; });
  };
  /*
   * The mine: what the rock hides is not drawn. tools/world/see.js looked out from every spot of a grid and noted which pieces can be seen from there
   * (data.see: `sets`, bits in base 36, and `run`, the grid as runs of set numbers; 0 = nobody can stand there). A piece is drawn if the camera's spot
   * or the shadow lamp's sees it, and only what the lamp sees throws a shadow. Somewhere the list knows nothing about, everything is drawn.
   */
  Mt.seen = function (lv) {
    var s = lv.data.see, by = {}, all = lv.rock.concat(lv.still, lv.fine); if (!s) return; all.forEach(function (m) { by[m.name] = m; }); var order = s.names.map(function (n) { return by[n]; });
    if (order.some(function (m) { return !m; }) || order.length !== all.length) { console.warn('mine.json was made for another mine.glb: run tools/world/see.js'); return; }
    var of = new Uint16Array(s.nx * s.nz), k = 0, i; for (i = 0; i < s.run.length; i += 2) { of.fill(s.run[i], k, k + s.run[i + 1]); k += s.run[i + 1]; }
    lv.eye = { s: s, of: of, sets: [null].concat(s.sets.map(function (t) { return Uint32Array.from(t.split('.'), function (w) { return parseInt(w, 36); }); })), m: order, cast: order.map(function (m) { return m.castShadow; }), a: -1, b: -1 };
  };
  function spotOf(E, p) { var s = E.s, i = Math.floor((p.x - s.x0) / s.cell), j = Math.floor((p.z - s.z0) / s.cell); return i < 0 || j < 0 || i >= s.nx || j >= s.nz ? 0 : E.of[j * s.nx + i]; }
  // out: with the eye inside the rock (cam.js backs it in there), the places where its view comes out of it: what can be seen from any of them is drawn
  Mt.see = function (lv, p, lamp, out) {
    var E = lv.eye; if (!E) return; var a = E.off ? 0 : spotOf(E, p), b = lamp ? spotOf(E, lamp) : -1, o = 0, j; if (out && out.length && !E.off) for (j = 0; j < out.length; j++) o = (o * 8191 + spotOf(E, out[j])) % 1e9; if (a === E.a && b === E.b && o === E.o) return; E.a = a; E.b = b; E.o = o;
    var A = E.sets[a]; if (o) { var U_ = E.many || (E.many = new Uint32Array(E.sets[1].length)); U_.fill(0); if (A) out = out.concat(p); for (j = 0; j < out.length; j++) { var S_ = E.sets[spotOf(E, out[j])]; if (S_) for (var z = 0; z < U_.length; z++) U_[z] |= S_[z]; } A = U_; } var B = b < 0 ? null : E.sets[b]; for (var i = 0, n = E.m.length; i < n; i++) { var w = i >> 5, q = 1 << (i & 31), lit = b >= 0 && (!B || !!(B[w] & q)); E.m[i].visible = !A || !!(A[w] & q) || lit; E.m[i].castShadow = E.cast[i] && (lit || b < 0); }
  };
  // a copy of a template that looks after its own detail
  // the fishing boats' sterns were built facing inward, so nobody ever saw them: whatever lies against its own normals is turned round
  function heal(o) {
    var a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), q = new T.Vector3();
    o.traverse(function (m) {
      var g = m.isMesh && m.geometry, x = g && g.index, p, n, i, i0, i1, i2; if (!x || !g.attributes.normal || g.userData.healed) return; g.userData.healed = true; p = g.attributes.position; n = g.attributes.normal;
      for (i = 0; i < x.count; i += 3) { i0 = x.getX(i); i1 = x.getX(i + 1); i2 = x.getX(i + 2); a.fromBufferAttribute(p, i0); b.fromBufferAttribute(p, i1).sub(a); c.fromBufferAttribute(p, i2).sub(a); b.cross(c); q.fromBufferAttribute(n, i0); c.fromBufferAttribute(n, i1); q.add(c); c.fromBufferAttribute(n, i2); q.add(c); if (b.dot(q) < 0) { x.setX(i + 1, i2); x.setX(i + 2, i1); } }
      x.needsUpdate = true;
    });
  }
  /*
   * The drawn rock's height, for standing figures (W.rise): the upward faces of the finest level, sorted into 4 m squares, a piece
   * at a time, when the camera comes near it or somebody stands on it. A big piece takes 70 ms to sort, so it is done a little each
   * frame (skin.work, from Mt.lod): until every piece under a spot is ready skin() says null there. skin(x, z, lo, hi): the highest of them between lo
   * and hi there, or null.
   */
  function skinOf(lv) {
    var rb = lv.rockBatch, geo = rb.geometry, P = geo.attributes.position.array, IX = geo.index.array, CELL = 4, queue = [];
    var parts = lv.sets.filter(function (s) { return s.b === rb; }).map(function (s) { var g = s.g.filter(function (i) { return i >= 0; })[0], info = rb._geometryInfo[g], m = rb.getMatrixAt(s.i, new T.Matrix4()); return { info: info, m: m, box: info.boundingBox.clone().applyMatrix4(m), at: null, job: null }; });
    var scratch = null, spans = null;   // (kept from piece to piece: arrays thrown away by the thousand are what stalls a frame)
    // the three steps of the sorting, each over a run of faces. (Plain functions: inside a generator every number is a new object)
    function face(q, i, w) {   // one face into the world at scratch[w]: kept only if it faces up (nobody stands on the side of a thing)
      var e = q.m.elements, T = scratch, k, a, x, y, z;
      for (k = 0; k < 3; k++) { a = IX[i + k] * 4; x = P[a] / 65535; y = P[a + 1] / 65535; z = P[a + 2] / 65535; T[w + k * 3] = e[0] * x + e[4] * y + e[8] * z + e[12]; T[w + k * 3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; T[w + k * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; }
      var ux = T[w + 3] - T[w], uy = T[w + 4] - T[w + 1], uz = T[w + 5] - T[w + 2], wx = T[w + 6] - T[w], wy = T[w + 7] - T[w + 1], wz = T[w + 8] - T[w + 2], ny = uz * wx - ux * wz, nX = uy * wz - uz * wy, nZ = ux * wy - uy * wx;
      return ny > 0 && ny * ny > .01 * (nX * nX + ny * ny + nZ * nZ) ? w + 9 : w;
    }
    function faces(q, i, end, w) { for (; i < end; i += 3) w = face(q, i, w); return w; }
    function span(T3, o, B, nx, count, m) {
      var x0 = Math.floor((Math.min(T3[o], T3[o + 3], T3[o + 6]) - B.min.x) / CELL), x1 = Math.floor((Math.max(T3[o], T3[o + 3], T3[o + 6]) - B.min.x) / CELL), z0 = Math.floor((Math.min(T3[o + 2], T3[o + 5], T3[o + 8]) - B.min.z) / CELL), z1 = Math.floor((Math.max(T3[o + 2], T3[o + 5], T3[o + 8]) - B.min.z) / CELL), j, k;
      spans[m] = x0; spans[m + 1] = x1; spans[m + 2] = z0; spans[m + 3] = z1; for (j = z0; j <= z1; j++) for (k = x0; k <= x1; k++) count[j * nx + k + 1]++;
      return (x1 - x0 + 1) * (z1 - z0 + 1);
    }
    // (a step is over after 128 faces, or sooner if they are big ones lying over thousands of squares)
    function spread(T3, o, end, B, nx, count) { for (var put = 0, t = 0; o < end && t < 128 && put < 2000; o += 9, t++) put += span(T3, o, B, nx, count, o / 9 * 4); return o; }
    function fill(list, put, nx, t, end) { var j, k, i, done = 0, n = 0; for (; t < end && n < 128 && done < 2000; t++, n++) { i = t * 4; done += (spans[i + 1] - spans[i] + 1) * (spans[i + 3] - spans[i + 2] + 1); for (j = spans[i + 2]; j <= spans[i + 3]; j++) for (k = spans[i]; k <= spans[i + 1]; k++) list[put[j * nx + k]++] = t * 9; } return t; }
    function* build(q) {   // (stops every few hundred faces, to be taken up again next frame)
      var i0 = q.info.start, n = q.info.count, B = q.box, nx = Math.floor((B.max.x - B.min.x) / CELL) + 1, nz = Math.floor((B.max.z - B.min.z) / CELL) + 1, i, c, w = 0, STEP = 128;
      if (!scratch) { var most = parts.reduce(function (t, p) { return Math.max(t, p.info.count); }, 0); scratch = new Float32Array(most * 3); spans = new Int32Array(most / 3 * 4); yield; }
      for (i = 0; i < n; i += STEP * 3) { w = faces(q, i0 + i, i0 + Math.min(n, i + STEP * 3), w); yield; }
      var T3 = scratch.slice(0, w); yield;
      var count = new Int32Array(nx * nz + 1), tris = w / 9;
      for (i = 0; i < w;) { i = spread(T3, i, w, B, nx, count); yield; }
      for (c = 1; c <= nx * nz; c++) { count[c] += count[c - 1]; if (!(c & 16383)) yield; }
      yield; var list = new Int32Array(count[nx * nz]); yield; var put = count.slice(0, nx * nz); yield;
      for (i = 0; i < tris;) { i = fill(list, put, nx, i, tris); yield; }
      q.tri = T3; q.nx = nx; q.at = count; q.list = list;
    }
    function skin(x, z, lo, hi) {
      var p, q, B, wait = false;
      for (p = 0; p < parts.length; p++) { q = parts[p]; if (q.at) continue; B = q.box; if (x < B.min.x || x > B.max.x || z < B.min.z || z > B.max.z || lo > B.max.y || hi < B.min.y) continue; want(q); if (!q.asked && queue.indexOf(q) > 1) { queue.splice(queue.indexOf(q), 1); queue.splice(1, 0, q); } q.asked = true; wait = true; }
      if (wait) return null;
      return look(x, z, lo, hi);
    }
    function want(q) { if (!q.at && !q.job) { q.job = build(q); queue.push(q); } }
    // a slice of the sorting: about ms of it. Pieces near `near` (the camera) are lined up before anybody is on them
    skin.work = function (ms, near) { if (near) for (var p = 0; p < parts.length; p++) { var B = parts[p].box; if (near.x > B.min.x - 14 && near.x < B.max.x + 14 && near.z > B.min.z - 14 && near.z < B.max.z + 14 && near.y > B.min.y - 8 && near.y < B.max.y + 8) want(parts[p]); } var end = performance.now() + ms; while (queue.length && performance.now() < end) if (queue[0].job.next().done) queue.shift().job = null; return queue.length; };
    return skin;
    function look(x, z, lo, hi) {
      var best = null;
      for (var p = 0; p < parts.length; p++) {
        var q = parts[p], B = q.box; if (x < B.min.x || x > B.max.x || z < B.min.z || z > B.max.z || lo > B.max.y || hi < B.min.y) continue;
        var T3 = q.tri, c = Math.floor((z - B.min.z) / CELL) * q.nx + Math.floor((x - B.min.x) / CELL);
        for (var i = q.at[c], end = q.at[c + 1]; i < end; i++) {
          var o = q.list[i], ax = T3[o], az = T3[o + 2], ux = T3[o + 3] - ax, uz = T3[o + 5] - az, vx = T3[o + 6] - ax, vz = T3[o + 8] - az, d = ux * vz - vx * uz; if (!d) continue;
          var px = x - ax, pz = z - az, a = (px * vz - vx * pz) / d, b = (ux * pz - px * uz) / d; if (a < -1e-4 || b < -1e-4 || a + b > 1.0001) continue;
          var y = T3[o + 1] + a * (T3[o + 4] - T3[o + 1]) + b * (T3[o + 7] - T3[o + 1]); if (y >= lo && y <= hi && (best === null || y > best)) best = y;
        }
      }
      return best;
    }
  }
  Mt.make = function (lv, id) { var g = lv.tpl[id].clone(); g.userData.lod = -1; lv.moving.push(g); return g; };
  var _mp = new T.Vector3(), LODK = { low: .62, medium: 1, high: 1.35 };
  function detail(g, d) { var l = d < (g.userData.near || 55) ? 0 : d < (g.userData.far || 190) ? 1 : 2; if (l === g.userData.lod) return; g.userData.lod = l; g.children.forEach(function (m) { var k = m.userData.lod; if (k === 0) m.visible = l < 2; else if (k === 1) m.visible = l === 0; else if (k === 2) m.visible = l === 2; }); }
  Mt.lod = function (lv, cam) {
    if (SR.W.skin) SR.W.skin.work(1, cam.position);
    var S = lv.sets, p = cam.position; if (!S || !(p.x * p.y * p.z * 0 === 0)) return; var k = LODK[R.qname] || 1, i, n = S.length, z = lv.data.zones && lv.data.zones[0], room = z && p.x > z.x0 && p.x < z.x1 && p.z > z.z0 && p.z < z.z1 && p.y > z.y0 && p.y < z.y1 ? .3 : 1;   // from indoors the rocks are only seen through a window
    var inn = room !== 1, dl = lv.dyn.doorL, shut = inn && dl && Math.abs(dl.rotation.y) + Math.abs(lv.dyn.doorR.rotation.y) < .06;   // and nothing far off is: not behind the back wall, and with the doors shut not to seaward either
    for (i = 0; i < n; i++) {
      var s = S[i], dx = s.x - p.x, dy = s.y - p.y, dz = s.z - p.z, h = s.cur, q = s.b === lv.rockBatch ? k * room : k, a = s.a * q, c = s.c * q, d, gone = inn && (shut || s.z - (s.hz || s.r) - p.z > .17 * (Math.abs(dx) + (s.hx || s.r))); if (s.hx) { dx = Math.max(Math.abs(dx) - s.hx, 0); dy = Math.max(Math.abs(dy) - s.hy, 0); dz = Math.max(Math.abs(dz) - s.hz, 0); d = Math.sqrt(dx * dx + dy * dy + dz * dz); } else d = Math.sqrt(dx * dx + dy * dy + dz * dz) - s.r;
      var l = gone && d > 70 ? 9 : d < (h === 0 ? a * 1.07 : a) ? 0 : d < (h === 1 ? c * 1.05 : c) ? 1 : d < (h === 2 ? s.e * 1.04 : s.e) * q ? 2 : 3; if (l === h) continue;
      s.cur = l; var g = l === 9 ? -1 : s.g[l]; if (g < 0 || (s.b === lv.worldBatch && l === 2 && s.c < 900)) s.b.setVisibleAt(s.i, false); else { s.b.setGeometryIdAt(s.i, g); s.b.setVisibleAt(s.i, true); }
    }
    for (i = lv.moving.length - 1; i >= 0; i--) { var m = lv.moving[i]; if (!m.parent) continue; m.getWorldPosition(_mp); detail(m, _mp.distanceTo(p) / k); }
    if (lv.dyn.gantryL && z) { var near = Math.hypot(p.x + 300, p.z - 72) < 75; if (near !== lv.near) { lv.near = near; lv.dyn.gantryL.visible = lv.dyn.gantryR.visible = lv.dyn.press.visible = near; } }   // nobody can see into the boathouse from further off
    // boats at their moorings ride the swell
    var W_ = SR.Water; if (W_ && W_.on) for (i = 0; i < lv.boats.length; i++) { var b = lv.boats[i], q = b.userData.at, X = q[1], Z = q[2], dd = Math.hypot(X - p.x, Z - p.z); if (dd > 260 * k) continue; var L = q[0] === 'punt' ? 1.4 : 3.2, sn = Math.sin(q[3]), cs = Math.cos(q[3]), y0 = W_.height(X, Z), yf = W_.height(X + sn * L, Z + cs * L), yb = W_.height(X - sn * L, Z - cs * L), yr = W_.height(X + cs * 1.2, Z - sn * 1.2); b.position.y = (y0 * 2 + yf + yb) / 4; b.rotation.x = -Math.atan2(yf - yb, 2 * L) * .8; b.rotation.z = Math.atan2(yr - y0, 1.2) * .5 + Math.sin(W_.t * .9 + i * 1.7) * .02; }
    Mt.lights(lv, p);
  };
  R.later.push(function (L) { var l = L.lv && L.lv.data.lights; if (l) l.forEach(function (v) { R.volTex(v).forEach(function (t) { R.renderer.initTexture(t); }); }); });
  // the lamplight box round the camera: inside the boathouse, or over the quay
  Mt.lights = function (lv, p) {
    var L = lv.data.lights, best = null, i; if (!L || !L.length) return; for (i = 0; i < L.length; i++) { var v = L[i], x1 = v.x + v.nx * v.cell, z1 = v.z + v.nz * v.cell, dx = Math.max(v.x - p.x, p.x - x1, 0), dz = Math.max(v.z - p.z, p.z - z1, 0), d = Math.hypot(dx, dz) - (v === lv.lit3 ? 40 : 0); if (d < 700 && (!best || d < best.d)) best = { v: v, d: d }; }
    v = best && best.v; if (v === lv.lit3) return; lv.lit3 = v; R.setVolume(v || null);
  };
  // more windows are lit the darker it is
  SR.on('atmos', function (a) { var k = M.sat((a.sunI || 0) * .55 + (a.hemiI || 0) * .35); Mt.u.uLit.value = M.lerp(.74, .12, M.smooth(k)); });
  // put a loaded world's collision and light in place
  Mt.use = function (lv) {
    var d = lv.data; if (d.coast) {
      var W = SR.W, vb = {}; W.skin = skinOf(lv); d.hf.sea = d.sea; d.sea.lamps = d.lamps.filter(function (l) { return l.show && l.p[1] < 26; }).map(function (l) { return { p: l.p, col: l.col, k: l.big ? 2.2 : 1 }; }); W.setTerrain(d.hf); W.setFloors(lv.floors, lv.land); d.vols.forEach(function (v) { vb[v.name] = v; if (v.model) return; var a = v.at || [0, 0, 0, 0, 1]; put(v, a[0], a[3], a[1], a[2], a[4]); }); d.inst.forEach(function (q) { put(vb[q[0]], q[1], q[2], q[3], q[4], q[5]); });
      function put(v, x, y, z, yaw, s) { var c = v.cell * s, own = yaw || v.at; W.addVol({ x0: x + v.lo[0] * s, y0: y + v.lo[1] * s, z0: z + v.lo[2] * s, cell: c, nx: v.n[0], ny: v.n[1], nz: v.n[2], d: v.d, k: d.vk * s, yaw: yaw, cx: own ? x : x + v.lo[0] * s + v.n[0] * c / 2, cz: own ? z : z + v.lo[2] * s + v.n[2] * c / 2 }); }
      lv.boxes = d.boxes.map(function (b) { return W.addBox(Object.assign({}, b)); }); (d.zones || []).forEach(function (z) { W.addZone(z); }); if (d.nav && lv.nav !== false) W.buildNav(1, d.nav); (SR.G.level && SR.G.level.root || R.scene).add(lv.root); Mt.lod(lv, R.camera); return;
    }
    if (d.grids) { Mt.seen(lv); SR.W.cave = d.grids.cave; SR.W.setTerrain(d.grids.hf); R.setVolume(d.light); } lv.boxes = d.boxes.map(function (b) { return SR.W.addBox(Object.assign({}, b)); }); (SR.G.level && SR.G.level.root || R.scene).add(lv.root); };
})();
