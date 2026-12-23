/*
 * Windows you can look into (SR.Rooms). A ship's lit panes are taken out of its mesh and real ones hung in their place. Behind the
 * glass is one long lamp-lit saloon that exists only in the shader: a panelled wall three metres in, a ceiling with lamps, and people
 * standing at two distances from the glass, so the inside shifts as you go past. One draw call, no lights. All of it is painted below.
 *
 *   SR.Rooms(group, [2.62, 5.27, 7.77])   group: a ship's template (mat.js calls this), and the height of its floors. Copies of the
 *                                         template get the windows too
 *   SR.Rooms.k.value                      how bright the lamps in there burn (1; a script may make them flicker)
 */
(function () {
  'use strict';
  var T = THREE, M = SR.M, R = SR.R, WIDE = 8, TALL = 2.35, tex = null, K = { value: 1 };

  // ------------------------------------------------------------------ painting: the wall in the top half, the people in the bottom half
  function paint() {
    var small = R.q && R.q.small, W = small ? 1024 : 2048, H = W / 2, c = document.createElement('canvas'); c.width = W; c.height = H; var g = c.getContext('2d'), sx = W / WIDE, h2 = H / 2, sy = h2 / TALL, s = 41;
    function rnd(a, b) { s = (s * 16807) % 2147483647; return a + (b - a) * (s / 2147483647); }
    function X(m) { return m * sx; } function Y(m) { return h2 - m * sy; }
    function rect(x, y, w, h, f) { g.fillStyle = f; g.fillRect(X(x), Y(y + h), w * sx, h * sy); }
    function lit(x, y, r, a, col) { var q = g.createRadialGradient(X(x), Y(y), 0, X(x), Y(y), r * sx); q.addColorStop(0, 'rgba(' + col + ',' + a + ')'); q.addColorStop(1, 'rgba(' + col + ',0)'); g.fillStyle = q; g.fillRect(X(x - r), Y(y + r), 2 * r * sx, 2 * r * sy); }
    var i, x, q = g.createLinearGradient(0, Y(TALL), 0, Y(.9)); q.addColorStop(0, '#9a7443'); q.addColorStop(.5, '#7d5a32'); q.addColorStop(1, '#5c3f24'); g.fillStyle = q; g.fillRect(0, 0, W, h2);
    // boards on the wall, varnished panels below a brass rail
    for (i = 0; i < 40; i++) rect(i * .2, .95, .012, 1.4, 'rgba(30,16,6,.22)'); rect(0, 0, WIDE, .98, '#38200f');
    for (i = 0; i < 16; i++) { x = i * .5; rect(x + .05, .16, .40, .70, '#4a2c15'); rect(x + .05, .84, .40, .02, 'rgba(230,170,90,.35)'); rect(x + .43, .16, .02, .70, 'rgba(0,0,0,.35)'); } rect(0, .97, WIDE, .045, '#b98a3e'); rect(0, .955, WIDE, .015, 'rgba(0,0,0,.5)');
    // two doors with a round light in each, seat backs between them, pictures, lifejackets in a rack
    [1.1, 5.2].forEach(function (d) { rect(d - .06, 0, .92, 2.08, '#2b1809'); rect(d, 0, .80, 2.0, '#6b4322'); rect(d + .10, .2, .60, .72, '#573518'); g.fillStyle = '#2a1a0c'; g.beginPath(); g.ellipse(X(d + .4), Y(1.5), .19 * sx, .19 * sy, 0, 0, 7); g.fill(); g.fillStyle = '#c79c56'; g.beginPath(); g.ellipse(X(d + .4), Y(1.5), .15 * sx, .15 * sy, 0, 0, 7); g.fill(); rect(d + .70, .98, .05, .12, '#d2a552'); });
    [[2.2, 2.6], [6.3, 1.5]].forEach(function (b) { rect(b[0], .35, b[1], .72, '#5b1d1a'); for (var k = 0; k < b[1] / .32 - 1; k++) rect(b[0] + .3 + k * .32, .40, .015, .60, 'rgba(0,0,0,.3)'); rect(b[0], 1.05, b[1], .035, '#8a3a2c'); });
    [[2.5, .52, .34, '#6f8a92'], [3.9, .40, .46, '#7e8c70'], [7.0, .56, .36, '#8b8f94']].forEach(function (p) { rect(p[0] - .035, 1.42, p[1] + .07, p[2] + .07, '#2a190b'); rect(p[0], 1.455, p[1], p[2], p[3]); rect(p[0], 1.455, p[1], p[2] * .42, 'rgba(24,44,54,.75)'); rect(p[0] + p[1] * .38, 1.455 + p[2] * .38, p[1] * .2, p[2] * .10, '#1d1510'); });
    for (i = 0; i < 4; i++) { rect(.12 + i * .22, 1.35, .17, .40, '#b4501c'); rect(.12 + i * .22, 1.50, .17, .035, '#d9c9a4'); }
    // the lamps on the wall, and what they do to it
    g.globalCompositeOperation = 'lighter'; [.98, 3.2, 4.9, 6.5].forEach(function (l) { lit(l, 1.80, 1.15, .42, '255,176,84'); lit(l, 1.80, .30, .75, '255,206,130'); }); g.globalCompositeOperation = 'source-over'; [.98, 3.2, 4.9, 6.5].forEach(function (l) { rect(l - .015, 1.60, .03, .16, '#7a5726'); g.fillStyle = '#fff0cf'; g.beginPath(); g.ellipse(X(l), Y(1.82), .065 * sx, .085 * sy, 0, 0, 7); g.fill(); });

    // ---- the people. The light is behind them and above, so mostly shapes, with a warm edge; near enough the glass to have a face
    g.save(); g.translate(0, h2); g.beginPath(); g.rect(0, 0, W, h2); g.clip();
    var COAT = ['#1d2c3c', '#5a4a1c', '#4c1f1c', '#2c3a2c', '#3a3733', '#234246', '#5c3320', '#27243a', '#6a5a43'], SKIN = ['#a87450', '#6c4630', '#b98560', '#8c5c3e', '#4c3122'], HAIR = ['#1c130c', '#3c2614', '#6b6257', '#5b3418', '#0f0c0a'];
    function person(x, tall, o) {
      o = o || {}; var r = tall * .066, head = tall - r * 1.18, sh = tall * .815, w = tall * (o.w || .128), coat = COAT[Math.floor(rnd(0, COAT.length))], skin = SKIN[Math.floor(rnd(0, SKIN.length))], hair = HAIR[Math.floor(rnd(0, HAIR.length))], t = o.turn || 0; g.lineJoin = g.lineCap = 'round';
      function blob(cx, cy, rx, ry, f) { g.fillStyle = f; g.beginPath(); g.ellipse(X(cx), Y(cy), rx * sx, ry * sy, 0, 0, 7); g.fill(); }
      function limb(p, th, f) { g.strokeStyle = f; g.lineWidth = th * sx; g.beginPath(); p.forEach(function (q, i) { g[i ? 'lineTo' : 'moveTo'](X(q[0]), Y(q[1])); }); g.stroke(); }
      // coat, from the shoulders to the floor
      var f = g.createLinearGradient(0, Y(sh + .04), 0, Y(tall * .25)); f.addColorStop(0, M_(coat, 1.5)); f.addColorStop(.25, coat); f.addColorStop(1, M_(coat, .45)); g.fillStyle = f; g.beginPath(); g.moveTo(X(x - w * 1.05), Y(0)); g.lineTo(X(x - w * .98), Y(tall * .5)); g.quadraticCurveTo(X(x - w * 1.18), Y(sh - .10), X(x - w * .98), Y(sh - .02)); g.quadraticCurveTo(X(x - w * .5), Y(sh + .055), X(x), Y(sh + .06)); g.quadraticCurveTo(X(x + w * .5), Y(sh + .055), X(x + w * .98), Y(sh - .02)); g.quadraticCurveTo(X(x + w * 1.18), Y(sh - .10), X(x + w * .98), Y(tall * .5)); g.lineTo(X(x + w * 1.05), Y(0)); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(255,190,110,.55)'; g.lineWidth = .016 * sx; g.beginPath(); g.moveTo(X(x - w * 1.08), Y(sh - .13)); g.quadraticCurveTo(X(x - w * .9), Y(sh + .03), X(x - r * .9), Y(sh + .052)); g.moveTo(X(x + w * 1.08), Y(sh - .13)); g.quadraticCurveTo(X(x + w * .9), Y(sh + .03), X(x + r * .9), Y(sh + .052)); g.stroke();
      limb([[x, sh - .02], [x, tall * .52]], .010, 'rgba(0,0,0,.35)'); if (o.scarf) limb([[x - r * .8, sh + .045], [x, sh + .01], [x + r * .8, sh + .045]], .07, o.scarf);
      // neck, head, face
      limb([[x, sh], [x + t * r * .2, head]], r * 1.05, M_(skin, .62)); if (o.long) blob(x - t * r * .1, head - r * .45, r * 1.18, r * 1.75, hair); blob(x + t * r * .10, head, r * .90, r * 1.16, M_(skin, .92)); blob(x + t * r * .30, head - r * .22, r * .62, r * .82, skin);
      [-1, 1].forEach(function (e) { blob(x + t * r * .42 + e * r * .34, head + r * .05, r * .19, r * .13, 'rgba(28,14,8,.55)'); blob(x + t * r * .42 + e * r * .34, head + r * .03, r * .085, r * .085, '#120a06'); }); limb([[x + t * r * .55, head - r * .02], [x + t * r * .62, head - r * .34]], r * .12, 'rgba(60,28,14,.45)'); if (o.gasp) blob(x + t * r * .4, head - r * .66, r * .16, r * .17, '#1c0d08'); else limb([[x + t * r * .4 - r * .2, head - r * .64], [x + t * r * .4 + r * .2, head - r * .64]], r * .10, 'rgba(70,26,18,.75)');
      // hair or a hat, and the lamp on it
      g.fillStyle = o.hat || hair; g.beginPath(); g.ellipse(X(x - t * r * .06), Y(head + r * .30), r * 1.02 * sx, r * 1.02 * sy, 0, Math.PI, 0); g.fill(); if (o.hat) { limb([[x - r * .98, head + r * .32], [x + r * .98, head + r * .32]], r * .34, M_(o.hat, .7)); if (o.bob) blob(x, head + r * 1.42, r * .26, r * .26, M_(o.hat, 1.5)); }
      g.strokeStyle = 'rgba(255,205,130,.75)'; g.lineWidth = .012 * sx; g.beginPath(); g.ellipse(X(x - t * r * .06), Y(head + r * .30), r * 1.0 * sx, r * 1.0 * sy, 0, Math.PI * 1.12, Math.PI * 1.88); g.stroke();
      // arms: both hands on the glass, one over the mouth, pointing at you, or a child on one arm
      var A = { hands: [[1, .95, -.24, 1.30, .05], [-1, .95, -.24, 1.24, .05]], mouth: [[1, .98, -.30, 1.02, -.02]], point: [[1, .98, -.10, 1.75, .30]], up: [[1, 1.0, -.10, 1.25, .36], [-1, .98, -.30, .55, -.30]] }[o.arm]; if (A) A.forEach(function (a) { var ex = x + a[0] * w * 1.22, ey = sh - .27, hx = o.arm === 'mouth' ? x + t * r * .4 + r * .15 : x + a[0] * w * a[3], hy = o.arm === 'mouth' ? head - r * .75 : sh + a[4] * .5; limb([[x + a[0] * w * .92, sh - .06], [ex, ey], [hx, hy - .03]], .085, M_(coat, 1.12)); limb([[ex + a[0] * .035, ey], [hx + a[0] * .03, hy - .04]], .012, 'rgba(255,190,110,.4)'); blob(hx, hy + .02, .042, .055, skin); if (o.arm !== 'mouth') for (var n = -1; n < 3; n++) limb([[hx + (n - .5) * .022, hy + .04], [hx + (n - .5) * .032, hy + .10]], .017, skin); });
    }
    function M_(hex, k) { var n = parseInt(hex.slice(1), 16), f = function (v) { return Math.max(0, Math.min(255, Math.round(v * k))); }; return 'rgb(' + f(n >> 16) + ',' + f(n >> 8 & 255) + ',' + f(n & 255) + ')'; }
    person(.62, 1.70, { turn: .5, hat: '#7c2f1f', bob: 1 }); person(1.22, 1.62, { turn: -.3, long: 1, arm: 'mouth' }); person(2.02, 1.80, { turn: .2, arm: 'hands' }); person(2.62, 1.18, { arm: 'hands', hat: '#c08a2a', bob: 1, gasp: 1, w: .135 }); person(3.42, 1.68, { turn: -.6, scarf: '#a33b25' }); person(4.22, 1.76, { turn: .4, arm: 'point', gasp: 1, hat: '#22303c' }); person(4.86, 1.60, { long: 1, turn: .5, scarf: '#c9a45a' }); person(5.72, 1.24, { turn: -.3, gasp: 1, long: 1, w: .13 }); person(6.22, 1.82, { turn: -.4, arm: 'up' }); person(7.12, 1.66, { turn: .3, arm: 'hands', scarf: '#3f6a72', long: 1 }); person(7.62, 1.72, { turn: -.5, hat: '#2c2a26' });
    g.restore();
    var t = new T.CanvasTexture(c); t.wrapS = T.RepeatWrapping; t.wrapT = T.ClampToEdgeWrapping; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.anisotropy = small ? 2 : 4; return t;
  }

  // ------------------------------------------------------------------ the glass and what is behind it
  function glass() {
    if (!tex) tex = paint(); var m = new T.MeshBasicMaterial({ color: 0xffffff });
    m.onBeforeCompile = function (sh) {
      sh.uniforms.tRoom = { value: tex }; sh.uniforms.uRoomK = K; sh.uniforms.tNoise = { value: R.noise };
      // sideways, up and in, all in metres, whatever way the ship is heeling
      sh.vertexShader = 'attribute vec4 aPane; varying vec4 vPane; varying vec3 vIn; varying vec2 vAt;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vec3 pe = position - ( inverse( modelMatrix ) * vec4( cameraPosition, 1.0 ) ).xyz; vec3 pt = vec3( normal.z, 0.0, - normal.x ); vIn = vec3( dot( pe, pt ), pe.y, dot( pe, normal ) ); vAt = vec2( dot( position, pt ), aPane.z ); vPane = aPane;');
      sh.fragmentShader = ['uniform sampler2D tRoom; uniform sampler2D tNoise; uniform float uRoomK; varying vec4 vPane; varying vec3 vIn; varying vec2 vAt;',
        'const float TALL = ' + TALL.toFixed(2) + ', WIDE = ' + WIDE.toFixed(1) + ';', 'vec3 warm( vec3 c ) { c *= c; return mix( vec3( dot( c, vec3( 0.3, 0.59, 0.11 ) ) ) * vec3( 1.10, 1.0, 0.84 ), c, 0.66 ); }',
        // a row of people, so far in from the glass: colour, and how much of what is behind them they hide
        'vec4 crowd( vec2 at, vec2 st, float d, float off ) { vec2 p = at + st * d; vec4 c = texture2D( tRoom, vec2( p.x / WIDE + off, 0.5 * clamp( p.y / TALL, 0.004, 0.985 ) ), 1.3 ); return vec4( warm( c.rgb ), p.y < TALL ? c.a : 0.0 ); }'].join('\n') + '\n' + sh.fragmentShader.replace('#include <map_fragment>', [
        ' float into = max( vIn.z / length( vIn ) * -1.0, 0.14 ), far = length( vIn ); vec2 st = normalize( vIn ).xy / into;',
        ' vec2 q = vAt + st * 3.1; vec3 c = warm( texture2D( tRoom, vec2( q.x / WIDE, 0.5 + 0.5 * clamp( q.y / TALL, 0.015, 0.995 ) ), 0.8 ).rgb ) * 1.35;',
        // looking up, the ceiling comes first: pale boards, and a lamp every 2.4 m
        ' if ( q.y > TALL ) { float dn = ( TALL - vAt.y ) / max( st.y, 1e-3 ); vec2 p = vec2( vAt.x + st.x * dn, dn ), l = vec2( ( abs( fract( p.x / 2.4 ) - 0.5 ) ) * 2.4, p.y - 1.45 ); float r = length( l ); c = vec3( 0.62, 0.43, 0.23 ) * ( 0.22 + 0.95 * exp( - r * r * 1.3 ) ) * ( 0.86 + 0.14 * smoothstep( 0.02, 0.07, abs( fract( p.y * 5.0 ) - 0.5 ) ) ) + vec3( 1.0, 0.80, 0.50 ) * 2.6 * smoothstep( 0.17, 0.12, r ); }',
        ' if ( q.y < 0.0 ) c = vec3( 0.10, 0.055, 0.03 );',
        // the second row stands back and is lit more; the first is close to the glass
        ' vec4 b = crowd( vAt, st, 1.5, 0.37 ); c = mix( c, b.rgb * 0.72 + vec3( 0.022, 0.014, 0.007 ), b.a ); b = crowd( vAt, st, 0.42, 0.0 ); c = mix( c, b.rgb * 0.40 + vec3( 0.008, 0.006, 0.005 ), b.a * step( 0.30, vPane.w ) );',
        // some have a curtain drawn a little way across
        ' float cw = vPane.w > 0.62 ? 0.17 : 0.07, e = min( vPane.x, 1.0 - vPane.x ); if ( e < cw ) c = vec3( 0.20, 0.075, 0.045 ) * ( 0.62 + 0.38 * sin( e * 150.0 + vPane.w * 40.0 ) ) * ( 0.35 + 0.8 * vPane.y );',
        ' c *= 0.80 + 0.20 * smoothstep( 0.0, 0.10, min( e, min( vPane.y, 1.0 - vPane.y ) ) );',
        // breath on the inside of the glass, low down; salt and rain on the outside
        ' vec4 nz = texture2D( tNoise, vAt * vec2( 0.31, 0.13 ) + vPane.w ); float mist = smoothstep( 0.62, 0.0, vPane.y + 0.5 * nz.r - 0.25 ) * 0.42; c = mix( c, vec3( 0.40, 0.29, 0.17 ), mist ); c *= 0.86 + 0.28 * texture2D( tNoise, vAt * vec2( 1.9, 0.16 ) ).g;',
        // from a way off they are lights, not rooms
        ' c *= uRoomK * mix( 1.55, 3.4, smoothstep( 22.0, 130.0, far ) );',
        ' diffuseColor.rgb = c;', '#ifdef USE_FOG', ' diffuseColor.rgb = mix( diffuseColor.rgb, uSkyFog[ 1 ], ( 0.07 + 0.50 * pow( 1.0 - into, 4.0 ) ) * ( 0.7 + 0.6 * nz.b ) );', '#endif'].join('\n'));
    };
    m.customProgramCacheKey = function () { return 'sr-rooms'; }; return m;
  }

  // ------------------------------------------------------------------ finding a mesh's lit panes, and taking them out of it
  var va = new T.Vector3(), vb = new T.Vector3(), vc = new T.Vector3();
  SR.Rooms = function (group, floors) {
    var panes = {}, count = 0;
    group.children.forEach(function (m) {
      if (!m.isMesh || m.userData.lod > 1) return; var a = m.geometry.attributes, ix = m.geometry.index, hit = false; if (!a._mat || !ix) return;
      for (var i = 0; i < ix.count; i += 3) {
        var v = [ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)]; if (a._mat.getZ(v[0]) < .35 || a._mat.getZ(v[1]) < .35 || a._mat.getZ(v[2]) < .35) continue;
        va.fromBufferAttribute(a.position, v[0]); vb.fromBufferAttribute(a.position, v[1]); vc.fromBufferAttribute(a.position, v[2]); [va, vb, vc].forEach(function (p) { p.multiplyScalar(m.scale.x).add(m.position); });
        var area = vb.clone().sub(va).cross(vc.clone().sub(va)).length() / 2, ny = a.normal.getY(v[0]); if (area < .16 || Math.abs(ny) > .3) continue;   // a lantern's little faces, or a skylight
        var n = new T.Vector3(a.normal.getX(v[0]), 0, a.normal.getZ(v[0])).normalize(), key = Math.min(v[0], v[1], v[2]) + '|', q = null; for (var k in panes) if (panes[k].v.some(function (w) { return v.indexOf(w) >= 0; })) q = panes[k]; if (!q) q = panes[key] = { v: [], p: [], n: n }; v.forEach(function (w, j) { if (q.v.indexOf(w) < 0) { q.v.push(w); q.p.push([va, vb, vc][j].clone()); } });
        ix.setX(i + 1, v[0]); ix.setX(i + 2, v[0]); hit = true;
      }
      if (hit) ix.needsUpdate = true;
    });
    var pos = [], nor = [], pane = [], idx = [];
    for (var k in panes) {
      var q = panes[k], t = new T.Vector3(q.n.z, 0, -q.n.x), s0 = 1e9, s1 = -1e9, y0 = 1e9, y1 = -1e9, dn = 0; q.p.forEach(function (p) { var s = p.dot(t); s0 = Math.min(s0, s); s1 = Math.max(s1, s); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); dn += p.dot(q.n) / q.p.length; });
      var fl = floors[0]; floors.forEach(function (f) { if (f < y0) fl = f; }); var h = Math.abs(Math.sin(s0 * 12.99 + y0 * 78.2) * 43758.5) % 1, o = pos.length / 3;
      [[s0, y0, 0, 0], [s1, y0, 1, 0], [s1, y1, 1, 1], [s0, y1, 0, 1]].forEach(function (c) { pos.push(t.x * c[0] + q.n.x * dn, c[1], t.z * c[0] + q.n.z * dn); nor.push(q.n.x, 0, q.n.z); pane.push(c[2], c[3], c[1] - fl, h); }); idx.push(o, o + 1, o + 2, o, o + 2, o + 3); count++;
    }
    if (!count) return null; var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('aPane', new T.Float32BufferAttribute(pane, 4)); g.setIndex(idx); g.computeBoundingSphere();
    var w = new T.Mesh(g, glass()); w.name = 'rooms'; w.userData.lod = 0; w.userData.panes = count; group.add(w); return w;
  };
  SR.Rooms.k = K; SR.Rooms.paint = paint;
  SR.on('levelClear', function () { K.value = 1; if (tex) tex.dispose(); });
})();
