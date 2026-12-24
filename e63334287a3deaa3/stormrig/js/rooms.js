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
    var small = R.q && R.q.small, W = small ? 1024 : 2048, H = W / 2, c = document.createElement('canvas'); c.width = W; c.height = H; var g = c.getContext('2d'), sx = W / WIDE, h2 = H / 2, sy = h2 / TALL;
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

    // ---- the people. The light is behind them and above, so they have a warm edge; near enough the glass to have a face. Their clothes must read as clothes
    // through wet glass and lamplight: clear colours, a pattern or a collar on each, and nothing brown or tan (in that light it looks like bare skin)
    g.save(); g.translate(0, h2); g.beginPath(); g.rect(0, 0, W, h2); g.clip();
    var SKIN = ['#b07b56', '#6f4832', '#c49069', '#8f5f41', '#4f3425'], HAIR = ['#1c130c', '#4a2d16', '#8b8378', '#6d3c18', '#0f0c0a', '#b89254'], CREAM = '#e4dac2', INK = '#1b2a44';
    function M_(hex, k) { var n = parseInt(hex.slice(1), 16), f = function (v) { return Math.max(0, Math.min(255, Math.round(v * k))); }; return 'rgb(' + f(n >> 16) + ',' + f(n >> 8 & 255) + ',' + f(n & 255) + ')'; }
    function person(x, tall, o) {
      var r = tall * .066, head = tall - r * 1.18, sh = tall * .815, w = tall * (o.w || .128), c = o.c, sl = o.sl || c, skin = SKIN[o.s || 0], hair = HAIR[o.h || 0], t = o.turn || 0, hs = o.hair || 'short', fx = x + t * r * .30; g.lineJoin = g.lineCap = 'round';
      function blob(cx, cy, rx, ry, f) { g.fillStyle = f; g.beginPath(); g.ellipse(X(cx), Y(cy), rx * sx, ry * sy, 0, 0, 7); g.fill(); }
      function limb(p, th, f) { g.strokeStyle = f; g.lineWidth = th * sx; g.beginPath(); p.forEach(function (q, i) { g[i ? 'lineTo' : 'moveTo'](X(q[0]), Y(q[1])); }); g.stroke(); }
      function poly(p, f) { g.fillStyle = f; g.beginPath(); p.forEach(function (q, i) { g[i ? 'lineTo' : 'moveTo'](X(q[0]), Y(q[1])); }); g.closePath(); g.fill(); }
      function body() { g.beginPath(); g.moveTo(X(x - w * .92), Y(0)); g.lineTo(X(x - w * .84), Y(tall * .52)); g.quadraticCurveTo(X(x - w * 1.0), Y(sh - .16), X(x - w * 1.02), Y(sh - .06)); g.quadraticCurveTo(X(x - w * .92), Y(sh + .022), X(x - r * .75), Y(sh + .05)); g.lineTo(X(x + r * .75), Y(sh + .05)); g.quadraticCurveTo(X(x + w * .92), Y(sh + .022), X(x + w * 1.02), Y(sh - .06)); g.quadraticCurveTo(X(x + w * 1.0), Y(sh - .16), X(x + w * .84), Y(tall * .52)); g.lineTo(X(x + w * .92), Y(0)); g.closePath(); }
      function arm(p, k) { limb(p, .100, M_(sl, .42)); limb(p, .084, M_(sl, k || .95)); limb(p.map(function (q) { return [q[0] - .014, q[1] + .006]; }), .030, M_(sl, 1.22)); }
      function hand(hx, hy, open) { blob(hx, hy + .015, .040, .052, skin); if (open) for (var n = -1; n < 3; n++) limb([[hx + (n - .5) * .021, hy + .04], [hx + (n - .5) * .031, hy + .098]], .017, skin); else blob(hx, hy - .03, .032, .04, M_(skin, .85)); }
      // long hair behind the shoulders, then arms that hang, the body, and what is worn on it
      if (hs === 'long') { blob(x - t * r * .1, head - r * .75, r * 1.22, r * 2.1, M_(hair, .8)); } var down = { mouth: [-1], point: [-1], up: [], hands: [] }[o.arm] || [-1, 1];
      down.forEach(function (e) { var h0 = [x + e * w * 1.16, sh - .62]; arm([[x + e * w * .95, sh - .07], [x + e * w * 1.24, sh - .34], h0], .8); hand(h0[0], h0[1] - .03); });
      var f = g.createLinearGradient(0, Y(sh + .04), 0, Y(tall * .3)); f.addColorStop(0, M_(c, 1.22)); f.addColorStop(.3, c); f.addColorStop(1, M_(c, .6)); body(); g.fillStyle = f; g.fill(); g.save(); body(); g.clip(); var y, k;
      if (o.wear === 'stripe') for (y = sh - .055; y > tall * .3; y -= .072) rect(x - w * 1.3, y, w * 2.6, .031, INK);
      if (o.wear === 'knit') { for (k = -7; k < 8; k++) limb([[x + k * w * .16, sh + .06], [x + k * w * .14, tall * .3]], .007, 'rgba(0,0,0,.24)'); }
      if (o.wear === 'isle') { [[.055, CREAM], [.115, INK], [.175, CREAM]].forEach(function (q, j) { for (k = -9; k < 10; k++) { var u = x + (k + (j & 1 ? .5 : 0)) * .042; poly([[u - .018, sh - q[0]], [u, sh - q[0] + .021], [u + .018, sh - q[0]], [u, sh - q[0] - .021]], q[1]); } }); rect(x - w * 1.3, sh - .225, w * 2.6, .010, CREAM); }
      if (o.wear === 'coat' || o.wear === 'oil') { limb([[x + .012, sh - .16], [x + .012, tall * .2]], .009, 'rgba(0,0,0,.5)'); for (k = 0; k < 4; k++) { blob(x - .040, sh - .20 - k * .13, .013, .013, o.wear === 'oil' ? '#2b2620' : '#dcb765'); if (o.wear === 'coat') blob(x + .062, sh - .20 - k * .13, .013, .013, '#dcb765'); } }
      if (o.wear === 'denim') { limb([[x - w * 1.1, sh - .145], [x + w * 1.1, sh - .145]], .007, 'rgba(10,18,32,.6)'); [-1, 1].forEach(function (e) { limb([[x + e * w * .46, sh - .15], [x + e * w * .34, tall * .5]], .006, 'rgba(10,18,32,.5)'); rect(x + e * w * .5 - .045, sh - .25, .09, .008, 'rgba(10,18,32,.6)'); }); limb([[x, sh], [x, tall * .3]], .010, 'rgba(10,18,32,.6)'); }
      if (o.wear === 'waist') { poly([[x - w * 1.2, sh - .02], [x - r * .5, sh + .05], [x, sh - .25], [x + r * .5, sh + .05], [x + w * 1.2, sh - .02], [x + w * 1.2, 0], [x - w * 1.2, 0]], INK); [-1, 1].forEach(function (e) { poly([[x + e * w * .74, sh + .1], [x + e * w * 1.4, sh + .1], [x + e * w * 1.4, 0], [x + e * w * .92, 0]], CREAM); }); poly([[x - .018, sh + .01], [x + .018, sh + .01], [x + .012, sh - .20], [x, sh - .23], [x - .012, sh - .20]], '#9c2f33'); }
      if (o.wear === 'life') { [-1, 1].forEach(function (e) { poly([[x + e * .022, sh - .10], [x + e * r * .85, sh + .06], [x + e * w * .78, sh + .02], [x + e * w * .82, tall * .50], [x + e * .022, tall * .50]], '#d8431f'); rect(Math.min(x + e * .022, x + e * w * .82), sh - .235, w * .82 - .022, .042, CREAM); rect(Math.min(x + e * .022, x + e * w * .82), sh - .43, w * .82 - .022, .042, CREAM); }); blob(x, sh - .214, .024, .024, '#2b2620'); blob(x, sh - .41, .024, .024, '#2b2620'); }
      var q2 = g.createLinearGradient(X(x - w * 1.05), 0, X(x + w * 1.05), 0); q2.addColorStop(0, 'rgba(6,8,14,.50)'); q2.addColorStop(.28, 'rgba(6,8,14,0)'); q2.addColorStop(.72, 'rgba(6,8,14,0)'); q2.addColorStop(1, 'rgba(6,8,14,.50)'); g.fillStyle = q2; g.fillRect(X(x - w * 1.3), Y(tall), w * 2.6 * sx, tall * sy); g.restore();
      g.strokeStyle = 'rgba(255,196,120,.6)'; g.lineWidth = .013 * sx; g.beginPath(); g.moveTo(X(x - w * 1.03), Y(sh - .07)); g.quadraticCurveTo(X(x - w * .92), Y(sh + .022), X(x - r * .85), Y(sh + .048)); g.moveTo(X(x + w * 1.03), Y(sh - .07)); g.quadraticCurveTo(X(x + w * .92), Y(sh + .022), X(x + r * .85), Y(sh + .048)); g.stroke();
      // neck, collar, head: skull and jaw, ears, brows that go up in the middle (nobody in there is happy), eyes, nose, mouth
      limb([[x, sh + .015], [x + t * r * .2, head - r * .3]], r * 1.0, M_(skin, .60)); if (o.wear === 'coat' || o.wear === 'oil' || o.wear === 'denim' || o.wear === 'waist') [-1, 1].forEach(function (e) { poly([[x + e * r * .55, sh + .085], [x + e * r * 1.15, sh + .02], [x + e * r * .75, sh - .11], [x + e * .008, sh - .03]], o.wear === 'waist' ? CREAM : M_(c, 1.45)); }); else limb([[x - r * .62, sh + .042], [x, sh + .018], [x + r * .62, sh + .042]], o.wear === 'knit' ? .062 : .030, o.wear === 'life' ? '#d8431f' : M_(c, 1.35));
      if (o.scarf) { limb([[x - r * .8, sh + .050], [x, sh + .018], [x + r * .8, sh + .050]], .068, o.scarf); limb([[x + r * .3, sh], [x + r * .42, sh - .24]], .058, M_(o.scarf, .86)); }
      if (hs === 'bob') blob(x + t * r * .02, head - r * .12, r * 1.16, r * 1.30, M_(hair, .85)); [-1, 1].forEach(function (e) { if (hs !== 'long' && hs !== 'bob') blob(x + t * r * .05 + e * r * .90, head - r * .06, r * .15, r * .24, M_(skin, .72)); });
      blob(x + t * r * .10, head + r * .12, r * .90, r * 1.00, M_(skin, .94)); blob(x + t * r * .16, head - r * .38, r * .68, r * .76, M_(skin, .94)); blob(fx, head - r * .12, r * .60, r * .78, skin); if (o.beard) { blob(fx, head - r * .78, r * .60, r * .44, hair); limb([[x + t * r * .1 - r * .78, head - r * .1], [fx - r * .45, head - r * .7]], r * .26, hair); limb([[x + t * r * .1 + r * .78, head - r * .1], [fx + r * .45, head - r * .7]], r * .26, hair); }
      [-1, 1].forEach(function (e) { var ex = fx + e * r * .34, ey = head + r * .04; blob(ex, ey + r * .03, r * .22, r * .16, M_(skin, .58)); blob(ex, ey, r * .155, r * .095, '#d9cdbb'); blob(ex + t * r * .05, ey, r * .078, r * .092, '#140c08'); limb([[ex - e * r * .17, ey + r * .34], [ex + e * r * .20, ey + r * .24]], r * .10, M_(hair, .9)); });
      limb([[fx + r * .03, head + r * .02], [fx + t * r * .14 + r * .02, head - r * .32], [fx + t * r * .10 - r * .10, head - r * .36]], r * .075, M_(skin, .62)); if (o.gasp) { blob(fx, head - r * .68, r * .17, r * .20, '#3a120e'); } else { limb([[fx - r * .22, head - r * .70], [fx, head - r * .64], [fx + r * .22, head - r * .70]], r * .085, o.beard ? '#5b2a22' : M_(skin, .5)); }
      // hair or a hat, and the lamp on it
      if (!o.hat && hs !== 'bald') { g.fillStyle = hair; g.beginPath(); g.ellipse(X(x - t * r * .06), Y(head + r * .26), r * 1.02 * sx, r * 1.02 * sy, 0, Math.PI * .96, Math.PI * .04); g.quadraticCurveTo(X(x + t * r * .3), Y(head + r * (hs === 'curly' ? .45 : .75)), X(x - r * 1.0), Y(head + r * .30)); g.fill(); if (hs === 'curly') for (k = 0; k < 9; k++) { var an = Math.PI * (.02 + k * .12); blob(x + Math.cos(an) * r * 1.0, head + r * .3 + Math.sin(an) * r * .95, r * .34, r * .34, hair); } if (hs === 'bun') blob(x - t * r * .2, head + r * 1.45, r * .42, r * .36, hair); }
      if (hs === 'bald') [-1, 1].forEach(function (e) { blob(x + e * r * .88, head + r * .16, r * .17, r * .34, hair); });
      if (o.hat) { g.fillStyle = o.hat; g.beginPath(); g.ellipse(X(x - t * r * .06), Y(head + r * .30), r * 1.06 * sx, r * 1.06 * sy, 0, Math.PI, 0); g.fill(); limb([[x - r * .98, head + r * .36], [x + r * .98, head + r * .36]], r * .34, M_(o.hat, .72)); if (o.bob) blob(x, head + r * 1.46, r * .28, r * .28, CREAM); }
      g.strokeStyle = 'rgba(255,208,140,.7)'; g.lineWidth = .010 * sx; g.beginPath(); g.ellipse(X(x - t * r * .06), Y(head + r * .30), r * 1.03 * sx, r * 1.03 * sy, 0, Math.PI * 1.14, Math.PI * 1.86); g.stroke();
      // the other arms: hands on the glass, one over the mouth, pointing at you, waving
      var A = { hands: [[1, .95, -.24, 1.30, .05], [-1, .95, -.24, 1.24, .05]], mouth: [[1, .98, -.30, 1.02, -.02]], point: [[1, .98, -.10, 1.75, .30]], up: [[1, 1.0, -.10, 1.25, .36], [-1, .98, -.30, .55, -.30]] }[o.arm]; if (A) A.forEach(function (a) { var ex = x + a[0] * w * 1.22, ey = sh - .27, hx = o.arm === 'mouth' ? fx + r * .15 : x + a[0] * w * a[3], hy = o.arm === 'mouth' ? head - r * .85 : sh + a[4] * .5; arm([[x + a[0] * w * .92, sh - .06], [ex, ey], [hx, hy - .03]], 1.0); hand(hx, hy, o.arm !== 'mouth'); });
    }
    person(.62, 1.70, { turn: .5, s: 0, c: '#2c4f86', wear: 'coat', hat: '#a8352c', bob: 1 }); person(1.22, 1.62, { turn: -.3, s: 1, h: 4, hair: 'long', arm: 'mouth', c: '#3b8a78', wear: 'knit' }); person(2.02, 1.80, { turn: .2, s: 4, h: 4, arm: 'hands', c: CREAM, wear: 'stripe', beard: 1 });
    person(2.62, 1.18, { s: 2, arm: 'hands', hat: '#d9a323', bob: 1, gasp: 1, w: .135, c: '#e8dfc8', sl: '#4d7fb8', wear: 'life' }); person(3.42, 1.68, { turn: -.6, s: 2, h: 2, hair: 'bun', c: '#6d88ad', wear: 'denim', scarf: '#b23a30' }); person(4.22, 1.76, { turn: .4, s: 0, h: 1, arm: 'point', gasp: 1, hair: 'short', c: '#22365c', wear: 'life' });
    person(4.86, 1.60, { turn: .5, s: 3, h: 0, hair: 'curly', c: '#a33343', wear: 'isle' }); person(5.72, 1.24, { turn: -.3, s: 1, h: 4, hair: 'bob', gasp: 1, w: .13, c: '#d9b02c', wear: 'oil' }); person(6.22, 1.82, { turn: -.4, s: 2, h: 3, arm: 'up', c: CREAM, wear: 'waist', beard: 1 }); person(7.12, 1.66, { turn: .3, s: 0, h: 5, hair: 'long', arm: 'hands', c: '#4a9184', wear: 'coat' }); person(7.66, 1.72, { turn: -.5, s: 3, h: 2, hair: 'bald', c: '#3a5d94', wear: 'knit', beard: 1 });
    g.restore();
    var t = new T.CanvasTexture(c); t.wrapS = T.RepeatWrapping; t.wrapT = T.ClampToEdgeWrapping; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.anisotropy = small ? 2 : 4; return t;
  }

  // ------------------------------------------------------------------ the glass and what is behind it
  function glass() {
    if (!tex) tex = paint(); var m = new T.MeshBasicMaterial({ color: 0xffffff });
    m.onBeforeCompile = function (sh) {
      sh.uniforms.tRoom = { value: tex }; sh.uniforms.uRoomK = K; sh.uniforms.tNoise = { value: R.noise }; sh.uniforms.uTime = SR.FX.time;
      // sideways, up and in, all in metres, whatever way the ship is heeling
      sh.vertexShader = 'attribute vec4 aPane; varying vec4 vPane; varying vec3 vIn; varying vec2 vAt;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vec3 pe = position - ( inverse( modelMatrix ) * vec4( cameraPosition, 1.0 ) ).xyz; vec3 pt = vec3( normal.z, 0.0, - normal.x ); vIn = vec3( dot( pe, pt ), pe.y, dot( pe, normal ) ); vAt = vec2( dot( position, pt ), aPane.z ); vPane = aPane;');
      sh.fragmentShader = ['uniform sampler2D tRoom; uniform sampler2D tNoise; uniform float uRoomK, uTime; varying vec4 vPane; varying vec3 vIn; varying vec2 vAt;',
        'const float TALL = ' + TALL.toFixed(2) + ', WIDE = ' + WIDE.toFixed(1) + ';', 'vec3 warm( vec3 c ) { c *= c; return mix( vec3( dot( c, vec3( 0.3, 0.59, 0.11 ) ) ) * vec3( 1.10, 1.0, 0.84 ), c, 0.66 ); }',
        // a row of people, so far in from the glass: colour, and how much of what is behind them they hide. They lean with the ship and shift from foot to foot
        'vec4 crowd( vec2 at, vec2 st, float d, float off, float soft ) { vec2 p = at + st * d; float hi = clamp( p.y / 1.6, 0.0, 1.1 ), q = p.x + off * WIDE; p.x += hi * ( 0.030 * sin( uTime * 0.9 + q * 1.3 ) + 0.012 * sin( uTime * 2.3 + q * 2.9 ) ); p.y += 0.007 * sin( uTime * 2.9 + q * 2.1 ) * hi; vec4 c = texture2D( tRoom, vec2( p.x / WIDE + off, 0.5 * clamp( p.y / TALL, 0.004, 0.985 ) ), soft ); c.rgb *= c.rgb; return vec4( mix( vec3( dot( c.rgb, vec3( 0.3, 0.59, 0.11 ) ) ), c.rgb, 0.84 ) * vec3( 1.10, 0.96, 0.78 ), p.y < TALL ? c.a : 0.0 ); }'].join('\n') + '\n' + sh.fragmentShader.replace('#include <map_fragment>', [
        ' float into = max( vIn.z / length( vIn ) * -1.0, 0.14 ), far = length( vIn ); vec2 st = normalize( vIn ).xy / into;',
        ' vec2 q = vAt + st * 3.1; vec3 c = warm( texture2D( tRoom, vec2( q.x / WIDE, 0.5 + 0.5 * clamp( q.y / TALL, 0.015, 0.995 ) ), 0.8 ).rgb ) * 1.35;',
        // looking up, the ceiling comes first: pale boards, and a lamp every 2.4 m
        ' if ( q.y > TALL ) { float dn = ( TALL - vAt.y ) / max( st.y, 1e-3 ); vec2 p = vec2( vAt.x + st.x * dn, dn ), l = vec2( ( abs( fract( p.x / 2.4 ) - 0.5 ) ) * 2.4, p.y - 1.45 ); float r = length( l ); c = vec3( 0.62, 0.43, 0.23 ) * ( 0.22 + 0.95 * exp( - r * r * 1.3 ) ) * ( 0.86 + 0.14 * smoothstep( 0.02, 0.07, abs( fract( p.y * 5.0 ) - 0.5 ) ) ) + vec3( 1.0, 0.80, 0.50 ) * 2.6 * smoothstep( 0.17, 0.12, r ); }',
        ' if ( q.y < 0.0 ) c = vec3( 0.10, 0.055, 0.03 );',
        // the second row stands back and is lit more; the first is close to the glass
        ' vec4 b = crowd( vAt, st, 1.5, 0.37, 1.2 ); c = mix( c, b.rgb * 0.72 + vec3( 0.022, 0.014, 0.007 ), b.a ); b = crowd( vAt, st, 0.42, 0.0, 0.1 ); c = mix( c, b.rgb * mix( 0.24, 0.52, smoothstep( 0.9, 1.5, vAt.y + st.y * 0.42 ) ) + vec3( 0.010, 0.007, 0.005 ), b.a * step( 0.30, vPane.w ) );',
        // some have a curtain drawn a little way across
        ' float cw = vPane.w > 0.62 ? 0.17 : 0.07, e = min( vPane.x, 1.0 - vPane.x ); if ( e < cw ) c = vec3( 0.20, 0.075, 0.045 ) * ( 0.62 + 0.38 * sin( e * 150.0 + vPane.w * 40.0 ) ) * ( 0.35 + 0.8 * vPane.y );',
        ' c *= 0.80 + 0.20 * smoothstep( 0.0, 0.10, min( e, min( vPane.y, 1.0 - vPane.y ) ) );',
        // breath on the inside of the glass, low down; salt and rain on the outside
        ' vec4 nz = texture2D( tNoise, vAt * vec2( 0.31, 0.13 ) + vPane.w ); float mist = smoothstep( 0.62, 0.0, vPane.y + 0.5 * nz.r - 0.25 ) * 0.28; c = mix( c, vec3( 0.33, 0.27, 0.20 ), mist ); c *= 0.86 + 0.28 * texture2D( tNoise, vAt * vec2( 1.9, 0.16 ) ).g;',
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
