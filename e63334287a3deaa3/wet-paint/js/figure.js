/*
 * Wet Paint: figures (WP.Figure). Every character is modelled, painted and animated here, in code: no model files.
 *
 * THE LOOK (see the style brief at the top of ../index.html, the museum page): soft vinyl-toy
 * colour, smooth shading with a warm key light, a little shine and no lines drawn round anything. Two kinds of body are built here: the game's own (build.round: a soft, slightly
 * squared body, widest at the hips, with the head rising out of it in one shell; see roundShape below) and the tall, tapered
 * people of the saved museum models (a torso profile, a neck and a separate head), which keep the older cel-shaded look
 * with an ink line: Fig.toon = true before the first figure is made.
 *
 * ONE CHARACTER = ONE SKINNED MESH: one draw call, however many clothes, hats and bags it wears. buildTemplate() makes a character once from its entry
 * (the base body in basebody.js, the tall saved set in museummodels.js): the body from `build`, the face from `face`, and the
 * hair, hats and props from its `extras(X)` function, which gets the small modelling kit below. Colours go on a
 * 1024 x 1024 canvas (the atlas): plain parts point at a small swatch, the torso, arms, legs, head and skirt get a
 * region each that the character's `paint` functions draw stripes, buttons and pockets on. Every copy of a character
 * shares its template's geometry, texture and materials.
 *
 *   var f = WP.Figure.create(def)        def is a character's description
 *   scene.add(f.root)                    a Group: position = feet on the floor, rotation.y = facing (+Z at 0)
 *   f.play('walk')                       idle, admire, walk, run, sneak, reach, kneel, sit, caught, cheer (cross-fades)
 *   f.update(dt)                         once a frame
 *   f.height, f.walkSpeed, f.runSpeed    metres, and metres a second that match the feet
 *
 * UNITS AND AXES: metres, feet at the origin, facing +Z, +X is the character's LEFT. Bones are axis-aligned at rest
 * (arms and legs straight down), so a pose is just angles: rotation about X swings a hanging limb back (+) or
 * forward (-) and bends the spine forward (+); about Z lifts the left arm out (+) and the right arm out (-).
 *
 * ANIMATION is code too: each entry of ANIM fills a pose (angles per bone, face values, hip offset) from the time
 * and the character's `gait`, so the same walk comes out as a shuffle, a strut or a lope. update() cross-fades
 * between poses, stands the lowest foot on the floor (so crouching and tiptoes need no hand-set heights), blinks,
 * and swings the three hanging bones (tail, dangle, bag) like pendulums that stay plumb.
 */
(function () {
  'use strict';
  var T = THREE, PI = Math.PI, TAU = PI * 2;
  var WP = window.WP = window.WP || {};
  var Fig = WP.Figure = {};
  var INK = Fig.INK = '#231b24';
  var OUTLINE = 0.009;      // ink line, metres (a part's `ow` scales it: small things get a finer line)

  var BONES = ['root', 'hips', 'spine', 'chest', 'neck', 'head', 'armL', 'foreL', 'handL', 'armR', 'foreR', 'handR',
    'thighL', 'shinL', 'footL', 'thighR', 'shinR', 'footR', 'browL', 'browR', 'eyeL', 'eyeR', 'mouth', 'mouthO', 'tail', 'dangle', 'bag'];
  var PARENT = { hips: 'root', spine: 'hips', chest: 'spine', neck: 'chest', head: 'neck', armL: 'chest', foreL: 'armL', handL: 'foreL',
    armR: 'chest', foreR: 'armR', handR: 'foreR', thighL: 'hips', shinL: 'thighL', footL: 'shinL', thighR: 'hips', shinR: 'thighR', footR: 'shinR',
    browL: 'head', browR: 'head', eyeL: 'head', eyeR: 'head', mouth: 'head', mouthO: 'head', tail: 'head', dangle: 'chest', bag: 'foreL' };
  // rotation order: the trunk turns, then nods, then tilts; an upper arm or thigh spins about its own length first
  var ORDER = { hips: 'YXZ', spine: 'YXZ', chest: 'YXZ', neck: 'YXZ', head: 'YXZ', armL: 'XZY', armR: 'XZY', thighL: 'XZY', thighR: 'XZY' };
  var POSED = ['hips', 'spine', 'chest', 'neck', 'head', 'armL', 'foreL', 'handL', 'armR', 'foreR', 'handR', 'thighL', 'shinL', 'footL', 'thighR', 'shinR', 'footR'];
  var SCAL = ['px', 'py', 'pz', 'browY', 'browA', 'smile', 'open', 'eye', 'blink'];
  var BI = {}, SWAP = [];
  BONES.forEach(function (n, i) { BI[n] = i; });
  BONES.forEach(function (n, i) { var o = /L$/.test(n) ? n.slice(0, -1) + 'R' : /R$/.test(n) ? n.slice(0, -1) + 'L' : n; SWAP[i] = BI[o] === undefined ? i : BI[o]; });
  Fig.BONES = BONES;

  // ------------------------------------------------------------------ small maths
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function smooth(k) { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }
  function spow(v, e) { return v < 0 ? -Math.pow(-v, e) : Math.pow(v, e); }
  function selli(x, n) { x = Math.abs(x); return x >= 1 ? 0 : Math.pow(1 - Math.pow(x, n), 1 / n); }   // superellipse: y for x
  function noise(x) { return Math.sin(x) * 0.6 + Math.sin(x * 2.3 + 1.7) * 0.3 + Math.sin(x * 4.1 + 0.3) * 0.1; }
  function dwell(t, period, hold) { var x = (t / period) % 1; if (x < 0) x += 1; var tri = x < 0.5 ? x * 2 : 2 - x * 2; return smooth((tri - 0.5) / Math.max(0.05, 1 - hold) + 0.5); }
  function hex(c) { var n = parseInt(c.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function mix(a, b, k) { a = hex(a); b = hex(b); return '#' + [0, 1, 2].map(function (i) { return ('0' + Math.round(lerp(a[i], b[i], k)).toString(16)).slice(-2); }).join(''); }
  Fig.mix = mix;

  // ------------------------------------------------------------------ parts: plain arrays in model space
  // { pos, uv, idx, skin } where skin is one array per vertex of [bone, weight, bone, weight ...], or part.bone = one bone.
  function newPart() { return { pos: [], uv: [], idx: [], far: [], skin: [] }; }
  function thin(n) {                                  // which of n rows to keep: the first, the last, and evenly between
    var s = n - 1, k = s <= 4 ? s : Math.max(4, Math.round(s / (s > 20 ? 2.4 : 2))), out = [], i;
    for (i = 0; i <= k; i++) out.push(Math.round(i * s / k)); return out;
  }
  function grid(part, rows, n) {
    for (var j = 0; j < rows - 1; j++) for (var i = 0; i < n - 1; i++) { var a = j * n + i, b = a + 1, c = a + n, d = c + 1; part.idx.push(a, b, d, a, d, c); }
    // the same surface from fewer of the same points, for a figure far away: about every other ring and column
    var J = thin(rows), I = thin(n), v = part.far;
    for (j = 0; j < J.length - 1; j++) for (i = 0; i < I.length - 1; i++) { a = J[j] * n + I[i]; b = J[j] * n + I[i + 1]; c = J[j + 1] * n + I[i]; d = J[j + 1] * n + I[i + 1]; v.push(a, b, d, a, d, c); }
    return part;
  }
  // loft: a skin over rings stacked upwards (ascending y). ring = { x, y, z, rx, rz, sq, v, w }.
  // u runs round the ring: 0.5 is the front (+Z), 0.75 the character's left (+X), the seam is at the back.
  function loft(rings, segs) {
    var part = newPart();
    rings.forEach(function (r, j) {
      var e = 2 / (r.sq || 2);
      for (var i = 0; i <= segs; i++) {
        var u = i / segs, th = (u - 0.5) * TAU, sx = spow(Math.sin(th), e), cz = spow(Math.cos(th), e);
        part.pos.push((r.x || 0) + sx * r.rx, r.y, (r.z || 0) + cz * r.rz);
        part.uv.push(u, r.v === undefined ? j / (rings.length - 1) : r.v);
        part.skin.push(typeof r.w === 'function' ? r.w(th) : (r.w || null));
      }
    });
    return grid(part, rings.length, segs + 1);
  }
  // ball: an ellipsoid, or with sq > 2 a rounded box. taper > 0 makes it wider below the middle.
  function ball(o) {
    var nr = o.rings || 10, e = 2 / (o.sq || 2), rings = [];
    var a0 = o.lat0 === undefined ? -PI / 2 : o.lat0, a1 = o.lat1 === undefined ? PI / 2 : o.lat1;
    for (var j = 0; j <= nr; j++) {
      var a = lerp(a0, a1, j / nr), c = Math.max(1e-5, spow(Math.cos(a), e)), s = spow(Math.sin(a), e), tp = 1 - (o.taper || 0) * s;
      rings.push({ y: s * o.ry, rx: c * o.rx * tp, rz: c * o.rz, sq: o.sq, v: (s + 1) / 2 });
    }
    return loft(rings, o.segs || 14);
  }
  // lathe: profile of [radius, y] pairs, ascending y
  function lathe(prof, o) {
    o = o || {};
    return loft(prof.map(function (p, i) { return { y: p[1], rx: Math.max(1e-5, p[0]), rz: Math.max(1e-5, p[0] * (o.depth || 1)), sq: o.sq, v: i / (prof.length - 1) }; }), o.segs || 16);
  }
  // tube along a line of points; r is a number or a function of 0..1 along it; o.closed joins the ends; o.w(t) gives skin
  function tube(pts, r, o) {
    o = o || {};
    var rs = o.rs || 6, P = pts.map(function (p) { return new T.Vector3(p[0], p[1], p[2]); }), n = P.length, i, k;
    if (o.closed) { P.push(P[0].clone()); n++; }
    var tan = P.map(function (p, i) {
      var a = P[o.closed ? (i - 1 + n - 1) % (n - 1) : Math.max(0, i - 1)], b = P[o.closed ? (i + 1) % (n - 1) : Math.min(n - 1, i + 1)];
      return b.clone().sub(a).normalize();
    });
    var up = Math.abs(tan[0].y) < 0.9 ? new T.Vector3(0, 1, 0) : new T.Vector3(1, 0, 0), N = up.addScaledVector(tan[0], -up.dot(tan[0])).normalize();
    var rings = [];
    for (i = 0; i < n; i++) {
      N.addScaledVector(tan[i], -N.dot(tan[i])).normalize();
      var t = i / (n - 1);
      rings.push({ c: P[i], N: N.clone(), B: new T.Vector3().crossVectors(tan[i], N), r: typeof r === 'function' ? r(t) : r, t: t });
    }
    if (!o.closed && o.caps !== false) {
      var f = rings[0], l = rings[n - 1];
      rings.unshift({ c: f.c.clone().addScaledVector(tan[0], -f.r * 0.7), N: f.N, B: f.B, r: 1e-5, t: 0 });
      rings.push({ c: l.c.clone().addScaledVector(tan[n - 1], l.r * 0.7), N: l.N, B: l.B, r: 1e-5, t: 1 });
    }
    var part = newPart(), v = new T.Vector3();
    rings.forEach(function (g) {
      for (k = 0; k <= rs; k++) {
        var a = k / rs * TAU;
        v.copy(g.c).addScaledVector(g.N, Math.cos(a) * g.r).addScaledVector(g.B, Math.sin(a) * g.r);
        part.pos.push(v.x, v.y, v.z); part.uv.push(k / rs, g.t); part.skin.push(o.w ? o.w(g.t) : null);
      }
    });
    return grid(part, rings.length, rs + 1);
  }
  // xf: scale, then turn, then move a part. o = { p: [x,y,z], r: [x,y,z], s: number | [x,y,z] }
  function xf(part, o) {
    var s = o.s === undefined ? [1, 1, 1] : typeof o.s === 'number' ? [o.s, o.s, o.s] : o.s, r = o.r || [0, 0, 0], p = o.p || [0, 0, 0];
    var m = new T.Matrix4().compose(new T.Vector3(p[0], p[1], p[2]), new T.Quaternion().setFromEuler(new T.Euler(r[0], r[1], r[2], o.order || 'XYZ')), new T.Vector3(s[0], s[1], s[2]));
    var v = new T.Vector3();
    for (var i = 0; i < part.pos.length; i += 3) { v.set(part.pos[i], part.pos[i + 1], part.pos[i + 2]).applyMatrix4(m); part.pos[i] = v.x; part.pos[i + 1] = v.y; part.pos[i + 2] = v.z; }
    return part;
  }
  function warp(part, fn) {
    for (var i = 0; i < part.pos.length; i += 3) { var q = fn(part.pos[i], part.pos[i + 1], part.pos[i + 2]); part.pos[i] = q[0]; part.pos[i + 1] = q[1]; part.pos[i + 2] = q[2]; }
    return part;
  }
  // mirror: the same part on the character's other side (bones swapped left for right)
  function mirror(part) {
    var q = { pos: part.pos.slice(), uv: part.uv.slice(), idx: [], far: [], ow: part.ow, gloss: part.gloss, along: part.along, fix: part.fix, bone: part.bone === undefined ? undefined : SWAP[part.bone] }, i;
    q.skin = part.skin.map(function (s) { if (!s) return s; var o = s.slice(); for (var k = 0; k < o.length; k += 2) o[k] = SWAP[o[k]]; return o; });
    for (i = 0; i < q.pos.length; i += 3) q.pos[i] = -q.pos[i];
    for (i = 0; i < part.idx.length; i += 3) q.idx.push(part.idx[i], part.idx[i + 2], part.idx[i + 1]);
    for (i = 0; i < part.far.length; i += 3) q.far.push(part.far[i], part.far[i + 2], part.far[i + 1]);
    return q;
  }
  // smooth normals, welded where vertices share a place (seams and poles), so shading and the ink line have no cracks
  function normals(part) {
    var p = part.pos, n = new Float32Array(p.length), acc = {}, keys = [], i, a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3();
    for (i = 0; i < p.length; i += 3) { var k = Math.round(p[i] * 1e4) + ',' + Math.round(p[i + 1] * 1e4) + ',' + Math.round(p[i + 2] * 1e4); keys.push(k); if (!acc[k]) acc[k] = [0, 0, 0]; }
    for (i = 0; i < part.idx.length; i += 3) {
      var i0 = part.idx[i] * 3, i1 = part.idx[i + 1] * 3, i2 = part.idx[i + 2] * 3;
      a.set(p[i0], p[i0 + 1], p[i0 + 2]); b.set(p[i1], p[i1 + 1], p[i1 + 2]).sub(a); c.set(p[i2], p[i2 + 1], p[i2 + 2]).sub(a); b.cross(c);
      [i0, i1, i2].forEach(function (ix) { var t = acc[keys[ix / 3]]; t[0] += b.x; t[1] += b.y; t[2] += b.z; });
    }
    for (i = 0; i < p.length; i += 3) { var t = acc[keys[i / 3]], l = Math.sqrt(t[0] * t[0] + t[1] * t[1] + t[2] * t[2]) || 1; n[i] = t[0] / l; n[i + 1] = t[1] / l; n[i + 2] = t[2] / l; }
    return n;
  }

  // ------------------------------------------------------------------ the atlas: one canvas per character
  // Sizes below are in 512ths of the canvas; AK scales them, so the atlas can be made sharper or lighter in one place.
  // A description may ask for a smaller sheet (def.atlas, in px): the museum's crowd does on a phone.
  var AT = 1024, AK = AT / 512;
  function Atlas(size) {
    AT = size || 1024; AK = AT / 512;
    var c = this.canvas = document.createElement('canvas'); c.width = c.height = AT;
    this.ctx = c.getContext('2d'); this.ctx.fillStyle = '#808080'; this.ctx.fillRect(0, 0, AT, AT);
    this.sw = {}; this.n = 0; this.x = 6 * AK; this.y = 56 * AK; this.rowH = 0;
  }
  Atlas.prototype.swatch = function (color) {        // a 16 px square of one colour: three rows of 32 along the top
    if (this.sw[color]) return this.sw[color];
    var i = this.n++, q = 16 * AK, cx = (i % 32) * q, cy = Math.floor(i / 32) * q;
    this.ctx.fillStyle = color; this.ctx.fillRect(cx, cy, q, q);
    return (this.sw[color] = [(cx + q / 2) / AT, 1 - (cy + q / 2) / AT]);
  };
  Atlas.prototype.region = function (w, h) {
    w *= AK; h *= AK;
    if (this.x + w + 6 * AK > AT) { this.x = 6 * AK; this.y += this.rowH + 12 * AK; this.rowH = 0; }
    var r = { x: this.x, y: this.y, w: w, h: h }; this.x += w + 12 * AK; this.rowH = Math.max(this.rowH, h);
    return r;
  };
  // Painter: draws on one region in the part's own coordinates. u 0..1 goes round (0.5 = front, 0.75 = the character's
  // left), v 0..1 goes up. Sizes in px are 512ths of the atlas (P.k turns them into real pixels for your own drawing in
  // clip()). Everything is clipped to the region plus a small bleed, so mipmaps don't pull in neighbours.
  function Painter(atlas, r) { this.c = atlas.ctx; this.r = r; this.k = AK; }
  Painter.prototype = {
    X: function (u) { return this.r.x + u * this.r.w; },
    Y: function (v) { return this.r.y + (1 - v) * this.r.h; },
    clip: function (fn) { var c = this.c, r = this.r; c.save(); c.beginPath(); c.rect(r.x - 5 * AK, r.y - 5 * AK, r.w + 10 * AK, r.h + 10 * AK); c.clip(); fn(c); c.restore(); return this; },
    fill: function (col) { return this.clip(function (c) { c.fillStyle = col; c.fillRect(0, 0, AT, AT); }); },
    rect: function (u0, v0, u1, v1, col) {
      var s = this, e = 6 * AK, b0 = u0 <= 0 ? e : 0, b1 = u1 >= 1 ? e : 0, t0 = v0 <= 0 ? e : 0, t1 = v1 >= 1 ? e : 0;
      return this.clip(function (c) { c.fillStyle = col; c.fillRect(s.X(u0) - b0, s.Y(v1) - t1, s.X(u1) - s.X(u0) + b0 + b1, s.Y(v0) - s.Y(v1) + t0 + t1); });
    },
    band: function (v0, v1, col) { return this.rect(0, v0, 1, v1, col); },
    vstripes: function (n, col, duty, v0, v1, shift) {         // n stripes all the way round
      for (var i = 0; i < n; i++) { var u = (i + (shift || 0)) / n; this.rect(u, v0 === undefined ? 0 : v0, u + (duty || 0.5) / n, v1 === undefined ? 1 : v1, col); }
      return this;
    },
    hstripes: function (v0, v1, n, col, duty) {
      for (var i = 0; i < n; i++) { var v = v0 + (v1 - v0) * i / n; this.band(v, v + (v1 - v0) / n * (duty || 0.5), col); }
      return this;
    },
    dot: function (u, v, px, col, soft) {
      var s = this; px *= AK;
      return this.clip(function (c) {
        var x = s.X(u), y = s.Y(v);
        if (soft) { var g = c.createRadialGradient(x, y, 0, x, y, px); g.addColorStop(0, col); g.addColorStop(1, col.length === 7 ? col + '00' : col); c.fillStyle = g; } else c.fillStyle = col;
        c.beginPath(); c.arc(x, y, px, 0, TAU); c.fill();
      });
    },
    line: function (pts, px, col) {
      var s = this;
      return this.clip(function (c) { c.strokeStyle = col; c.lineWidth = px * AK; c.lineCap = c.lineJoin = 'round'; c.beginPath(); pts.forEach(function (p, i) { c[i ? 'lineTo' : 'moveTo'](s.X(p[0]), s.Y(p[1])); }); c.stroke(); });
    },
    poly: function (pts, col) {
      var s = this;
      return this.clip(function (c) { c.fillStyle = col; c.beginPath(); pts.forEach(function (p, i) { c[i ? 'lineTo' : 'moveTo'](s.X(p[0]), s.Y(p[1])); }); c.closePath(); c.fill(); });
    }
  };

  // ------------------------------------------------------------------ shared materials
  // soft(): what everything in the game is made of: smooth, matt plastic, like a vinyl toy. Light wraps round a shape instead of
  // stopping at a line, the shaded side keeps its colour, edges catch a little light, and creases are darkened from a value
  // baked into the mesh. o: any MeshLambertMaterial settings, plus
  //   baked   the mesh has the `soft` attribute: [open sky 0..1, gloss 0..1] at each corner
  //   gloss   one gloss for the whole mesh, when it has not
  //   clear   what stands between the camera and the player is cut away round them, and so is what touches the camera, in dots
  //           with a soft edge (only at corners whose `loose` attribute is 1). uClear: the player's middle, and how strong (0: off)
  var uClear = { value: new T.Vector4(0, 0, 0, 0) }, CLEAR = [
    '#ifdef SOFT_CLEAR', 'if ( vLoose > 0.5 && uClear.w > 0.0 ) {',
    '  vec3 cd = vClear - cameraPosition, cm = uClear.xyz - cameraPosition; float cl = length( cm ), ck = dot( cd, cm ) / cl, cg = 0.0;',
    '  if ( ck > 0.02 ) {', // where this line of sight passes the player: beside and above or below their middle, in body sizes
    '    vec3 co = cd * ( cl / ck ) - cm, cr = normalize( vec3( - cm.z, 0.0, cm.x ) ); float cx = dot( co, cr ) / 0.62, cy = length( co - cr * dot( co, cr ) ) / 0.72;',
    '    cg = ( 1.0 - smoothstep( 0.72, 1.12, length( vec2( cx, cy ) ) ) ) * ( 1.0 - smoothstep( cl - 0.2, cl - 0.06, ck ) );',
    '  }',
    '  cg = max( cg, 1.0 - smoothstep( 0.55, 1.15, length( cd ) ) ) * uClear.w;',
    '  vec2 cp = mod( floor( gl_FragCoord.xy ), 4.0 ); vec2 cq = mod( cp, 2.0 ), cs = floor( cp * 0.5 );', // a 4 x 4 pattern of 16 steps, evenly spread
    '  float ct = ( 4.0 * ( cq.x * 2.0 + cq.y * 3.0 - cq.x * cq.y * 4.0 ) + ( cs.x * 2.0 + cs.y * 3.0 - cs.x * cs.y * 4.0 ) + 0.5 ) / 16.0;',
    '  if ( cg > ct ) discard;', '}', '#endif'].join('\n');
  var LAMBERT = T.ShaderChunk.lights_lambert_pars_fragment.replace(/void RE_Direct_Lambert[\s\S]*?\n}/, [
    'vec3 softSpec = vec3( 0.0 ); float softGloss = 0.0;',
    'void RE_Direct_Lambert( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {',
    '  float w = saturate( ( dot( geometryNormal, directLight.direction ) + 0.38 ) / 1.38 ); w = mix( w, w * w * ( 3.0 - 2.0 * w ), 0.6 );',
    '  reflectedLight.directDiffuse += w * directLight.color * BRDF_Lambert( material.diffuseColor );',
    '  float h = saturate( dot( geometryNormal, normalize( directLight.direction + geometryViewDir ) ) );',
    '  softSpec += directLight.color * w * ( softGloss * softGloss * 0.5 * pow( h, 90.0 ) + softGloss * 0.10 * pow( h, 14.0 ) );',
    '}'].join('\n'));
  var DARK = Fig.dark = { box: { value: new T.Vector4(0, 0, 0, 0) }, tint: { value: new T.Color(1, 1, 1) } };      // a room without light, [west, north, east, south], and what is left of the colours there (js/world.js)
  function softShader(sh) {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n#ifdef SOFT_BAKED\nattribute vec2 soft;\n#endif\nvarying vec2 vSoft; varying vec2 vFloor;\n#ifdef SOFT_CLEAR\nattribute float loose; varying float vLoose; varying vec3 vClear;\n#endif')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvFloor = ( modelMatrix * vec4( transformed, 1.0 ) ).xz;\n#ifdef SOFT_CLEAR\nvLoose = loose; vClear = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;\n#endif')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef SOFT_BAKED\nvSoft = soft;\n#else\nvSoft = vec2( 1.0, SOFT_GLOSS );\n#endif');
    sh.uniforms.uClear = uClear; sh.uniforms.uDark = DARK.box; sh.uniforms.uDarkTint = DARK.tint; sh.fragmentShader = sh.fragmentShader.replace('#include <lights_lambert_pars_fragment>', 'varying vec2 vSoft; varying vec2 vFloor; uniform vec4 uDark; uniform vec3 uDarkTint;\n#ifdef SOFT_CLEAR\nuniform vec4 uClear; varying float vLoose; varying vec3 vClear;\n#endif\n' + LAMBERT)
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n' + CLEAR)
      .replace('#include <lights_lambert_fragment>', '#include <lights_lambert_fragment>\n\tsoftGloss = vSoft.y;')
      .replace('vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;', [
        'float sky = vSoft.x, edge = 1.0 - saturate( dot( normal, normalize( vViewPosition ) ) ); edge *= edge * edge;',
        'vec3 outgoingLight = reflectedLight.directDiffuse * mix( 0.55, 1.0, sky ) + reflectedLight.indirectDiffuse * mix( 0.3, 1.0, sky );',
        // the shaded side stays rich instead of going grey, and the rim picks up the room
        'float dim = saturate( 1.0 - dot( outgoingLight, vec3( 0.333 ) ) / max( 0.02, dot( diffuseColor.rgb, vec3( 0.333 ) ) ) );',
        'outgoingLight *= mix( vec3( 1.0 ), pow( max( diffuseColor.rgb, vec3( 0.02 ) ), vec3( 0.35 ) ) / max( 0.05, dot( pow( max( diffuseColor.rgb, vec3( 0.02 ) ), vec3( 0.35 ) ), vec3( 0.333 ) ) ), dim * 0.7 );',
        'outgoingLight += softSpec * sky + diffuseColor.rgb * edge * 0.22 * sky;',
        'if ( vFloor.x > uDark.x && vFloor.x < uDark.z && vFloor.y > uDark.y && vFloor.y < uDark.w ) outgoingLight *= uDarkTint;'].join('\n\t'));
  }
  function soft(o) {
    var p = {}, k, m; for (k in o) if (k !== 'baked' && k !== 'gloss' && k !== 'clear') p[k] = o[k];
    m = new T.MeshLambertMaterial(p); m.defines = {}; if (o.baked) m.defines.SOFT_BAKED = ''; else m.defines.SOFT_GLOSS = (o.gloss || 0.0001).toFixed(4); if (o.clear) m.defines.SOFT_CLEAR = '';
    m.onBeforeCompile = softShader; m.customProgramCacheKey = softKey; return m;
  }
  function softKey() { return 'soft'; }
  // a copy that keeps the shading (three.js leaves onBeforeCompile behind)
  function copyOf(m) { var c = m.clone(), k; c.defines = {}; for (k in m.defines) c.defines[k] = m.defines[k]; c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; return c; }
  Fig.soft = soft; Fig.copyOf = copyOf; Fig.clear = uClear.value;

  // The saved museum models (museummodels.html) keep the look they were made in: Fig.toon = true before the first figure is
  // built gives flat bands of light and an ink line, and nothing else on the site uses it.
  Fig.toon = false;
  var ramp = null, uOutline = { value: OUTLINE }, outlineMat = null;
  function toonRamp() {
    if (ramp) return ramp;
    var steps = [112, 112, 112, 112, 186, 255, 255, 255], d = new Uint8Array(steps.length * 4);     // shadow, a half tone, light
    steps.forEach(function (v, i) { d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = 255; });
    ramp = new T.DataTexture(d, steps.length, 1, T.RGBAFormat);
    ramp.minFilter = ramp.magFilter = T.NearestFilter; ramp.generateMipmaps = false; ramp.needsUpdate = true;
    return ramp;
  }
  function inkMaterial() {
    if (outlineMat) return outlineMat;
    outlineMat = new T.MeshBasicMaterial({ color: new T.Color(INK).convertSRGBToLinear(), side: T.BackSide });
    outlineMat.onBeforeCompile = function (sh) {       // push every vertex out along its normal before the bones move it
      sh.uniforms.uOutline = uOutline;
      sh.vertexShader = 'uniform float uOutline;\nattribute float ow;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n\ttransformed += normalize( normal ) * uOutline * ow;');
    };
    return outlineMat;
  }

  // ------------------------------------------------------------------ build a character once
  // A round body (build.round) is body and head in one shell, with no neck: a soft-cornered block, wide at the hips and
  // narrower at the shoulders, that runs up into a round head. `belly`, `chest` and `head` are half widths at the hips, the
  // shoulders and the head, `h` the whole height. `square` (0 .. 1) is how boxy it is: how tight the corners at the bottom
  // are and how flat the sides and front. `neck` (0 .. 1) is how far it nips in between the shoulders and the head.
  // depth / headDepth = how deep each is for its width, fwd = how far the belly sticks out in front.
  // roundDims(rd): where things sit, as fractions of the height (0 base .. 1 crown): tb the widest place, th the middle of the head, tj the join
  var DIMS = new WeakMap();
  function roundDims(rd) {
    var d = DIMS.get(rd); if (d) return d;
    var hh = rd.head * 1.06, ch = rd.h - hh, top = ch - hh * 0.12, y, a, best = 0, tb = 0.3, tj = top * 0.95 / rd.h;
    d = { H: rd.h, ch: ch, hh: hh, top: top, k: lerp(0.17, 0.05, rd.neck === undefined ? 0.4 : rd.neck), nb: lerp(2.3, 4.6, rd.square || 0), sq: lerp(2, 3, rd.square || 0) };
    for (y = 0; y < top; y += rd.h / 200) { a = bodyW(rd, d, y); if (a > best) { best = a; tb = y / rd.h; } if (y > ch - hh && a > headW(rd, d, y)) tj = y / rd.h; }
    d.tb = tb; d.th = ch / rd.h; d.tj = clamp(tj + 0.01, 0.2, 0.9); DIMS.set(rd, d); return d;
  }
  function bodyW(rd, d, y) {
    var t = 2 * y / d.top - 1, w; if (t <= -1) return 0;
    w = lerp(rd.belly, rd.chest, smooth((t + 0.75) / 1.5));
    return w * (t > 0 ? 1 - Math.pow(t, 3) : Math.pow(1 - Math.pow(-t, d.nb), 1 / d.nb));        // below 0 past its top, so that it leaves the head alone gently
  }
  function headW(rd, d, y) { var t = (y - d.ch) / d.hh; return t <= -1 || t >= 1 ? 0 : rd.head * Math.pow(1 - Math.pow(Math.abs(t), 2.15), 1 / 2.15); }
  // roundShape(rd, t): [half width, half depth, forward shift, squareness] at t = 0 (its base) .. 1 (its crown)
  function roundShape(rd, t) {
    t = clamp(t, 0, 1);
    var d = roundDims(rd), y = t * rd.h, a = bodyW(rd, d, y), c = headW(rd, d, y), h = Math.max(d.k - Math.abs(a - c), 0) / d.k, x, up = smooth((t - d.tj + 0.16) / 0.2);
    x = c <= 0 && t < d.th ? Math.max(a, 0) : Math.max(a, c) + h * h * d.k / 4;
    return [x, x * lerp(rd.depth, rd.headDepth === undefined ? rd.depth : rd.headDepth, up), (rd.fwd || 0) * Math.exp(-Math.pow((t - d.tb) / 0.3, 2)), lerp(d.sq, 2.12, up)];
  }
  Fig.roundDims = roundDims; Fig.roundShape = roundShape;
  // carry(a, b): from a place on round body a to the same place on round body b (each { rd, bot }): the base, the widest place and the shoulders of one
  // land on the other's, the head is the same head larger or smaller, and in between it eases. Above the crown and below the base it runs straight on
  function carry(a, b) {
    function marks(q) { var D = roundDims(q.rd), c = q.bot + D.th * q.rd.h, r = q.rd.h * (1 - D.th); return { c: c, r: r, at: [q.bot, q.bot + 0.17 * q.rd.h, q.bot + (D.tj - 0.1) * q.rd.h, q.bot + D.tj * q.rd.h, c - r * 0.45, c] }; }
    var A = marks(a), B = marks(b), n = A.at.length, d = [], s = [], i, head = B.r / A.r;
    for (i = 0; i < n - 1; i++) d.push((B.at[i + 1] - B.at[i]) / (A.at[i + 1] - A.at[i]));
    for (i = 0; i < n; i++) s.push(i === 0 ? d[0] : i === n - 1 ? head : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));      // slopes that never overshoot
    function up(y) {
      if (y >= A.c) return B.c + (y - A.c) * head; if (y <= A.at[0]) return B.at[0] * Math.max(0, y) / A.at[0];
      for (i = 0; y > A.at[i + 1]; i++); var w = A.at[i + 1] - A.at[i], t = (y - A.at[i]) / w, u = t * t, v = u * t;
      return (2 * v - 3 * u + 1) * B.at[i] + (v - 2 * u + t) * w * s[i] + (3 * u - 2 * v) * B.at[i + 1] + (v - u) * w * s[i + 1];
    }
    function place(p) {
      var y = clamp(p[1], a.bot + 0.06 * a.rd.h, A.c), q = roundShape(a.rd, (y - a.bot) / a.rd.h), r = roundShape(b.rd, (up(y) - b.bot) / b.rd.h);
      return [p[0] * r[0] / q[0], up(p[1]), r[2] + (p[2] - q[2]) * r[1] / q[1]];
    }
    return { y: up, p: place, head: head };
  }
  Fig.toonRamp = toonRamp;
  // armCurve(len, a1, a2): the line of an arm at rest whose upper half leans out by a1 and whose forearm hangs at a2
  // (radians from straight down), easing from one to the other through the elbow. Returns f(d) = [across, down (negative),
  // angle there] for a point d metres along the arm from the shoulder.
  function armCurve(len, a1, a2) {
    var N = 48, L = len * 1.6, de = len * 0.5, w = len * 0.22, tab = [[0, 0]], i, a, x = 0, y = 0;
    function ang(d) { return lerp(a1, a2, smooth((d - (de - w)) / (2 * w))); }
    for (i = 1; i <= N; i++) { a = ang((i - 0.5) * L / N); x += Math.sin(a) * L / N; y -= Math.cos(a) * L / N; tab.push([x, y]); }
    return function (d) {
      if (d <= 0) return [d * Math.sin(a1), -d * Math.cos(a1), a1];
      var f = Math.min(d, L) / L * N, i0 = Math.min(N - 1, Math.floor(f)), k = f - i0;
      return [lerp(tab[i0][0], tab[i0 + 1][0], k), lerp(tab[i0][1], tab[i0 + 1][1], k), ang(d)];
    };
  }
  Fig.armCurve = armCurve;
  var TEMPLATES = {};
  Fig.template = function (def) { return TEMPLATES[def.id] || (TEMPLATES[def.id] = buildTemplate(def)); };
  // forget(id): drop a built character and free its geometry, texture and material. Dispose its figures first.
  Fig.forget = function (id) { var t = TEMPLATES[id]; if (!t) return; t.geo.dispose(); t.geoFar.dispose(); t.tex.dispose(); t.mat.dispose(); delete TEMPLATES[id]; };

  function buildTemplate(def) {
    var b = def.build, f = def.face, col = def.colors, A = new Atlas(def.atlas), parts = [], rest = {}, rd = b.round, rdBot = 0, rdD = rd && roundDims(rd), cutting = false, over = null, own = null;
    function roundAt(y) { return roundShape(rd, (y - rdBot) / rd.h); }
    function roundW(te) {                   // which bones carry the round shell at this height
      if (cutting) te = (over.y(rdBot + te * rd.h) - own.rdBot) / own.rd.h;
      var rdD = own ? own.rdD : roundDims(rd);
      var wh = smooth((te - (rdD.tj - 0.11)) / 0.2), wc = (1 - wh) * smooth((te - rdD.tj * 0.42) / 0.26), wsp = (1 - wh - wc) * smooth((te - rdD.tj * 0.08) / 0.3);
      return [BI.hips, 1 - wh - wc - wsp, BI.spine, wsp, BI.chest, wc, BI.head, wh];
    }
    if (rd) {             // stand-ins, so the rest of the builder finds the torso, neck and head it expects
      rdBot = b.leg - (rd.drop === undefined ? 0.09 : rd.drop);
      var rdTop = rdBot + rd.h, rdSh = rdBot + rd.h * (rd.shoulderT === undefined ? rdD.tj - 0.05 : rd.shoulderT), rdFace = rdBot + rd.h * (rd.faceT === undefined ? rdD.th : rd.faceT), rdF = roundAt(rdFace);
      b = Object.assign({}, b, { torso: rdSh - b.leg, cap: 0, sq: rdF[3], neck: [0, roundAt(rdSh)[0] * 0.8], head: { rx: rdF[0], ry: rdTop - rdFace, rz: rdF[1], z: rdF[2], sq: rdF[3], taper: 0 } });
    }
    var hipY = b.leg, shY = hipY + b.torso, capH = b.cap === undefined ? 0.05 : b.cap, crotch = 0.09;
    var neckY = shY + capH, headY = neckY + b.neck[0], hd = b.head, hcy = rd ? rdFace : headY + hd.ry * 0.82, hcz = hd.z === undefined ? 0.012 : hd.z;
    var spineY = hipY + 0.28 * b.torso, chestY = hipY + 0.6 * b.torso;
    if (rd) { spineY = rdBot + rd.h * rdD.tj * 0.46; chestY = rdBot + rd.h * rdD.tj * 0.72; neckY = rdBot + rd.h * (rdD.tj - 0.08); headY = rdBot + rd.h * (rdD.tj - 0.03); }

    // ---- round bodies: how far a place is from the body's surface (below 0 inside it), and which way that surface faces there
    var TAB = [], TN = 160, j0;
    if (rd) for (j0 = 0; j0 <= TN; j0++) TAB.push(roundShape(rd, j0 / TN));
    function bodyDist(x, y, z) {
      var c = 0.01, yy = clamp(y, rdBot + c, rdBot + rd.h - c), f = (yy - rdBot) / rd.h * TN, i = Math.min(TN - 1, Math.floor(f)), k = f - i, a = TAB[i], e = TAB[i + 1], over = Math.abs(y - yy);
      var rx = lerp(a[0], e[0], k), rz = lerp(a[1], e[1], k), n = lerp(a[3], e[3], k), d;
      d = (Math.pow(Math.pow(Math.abs(x) / rx, n) + Math.pow(Math.abs(z - lerp(a[2], e[2], k)) / rz, n), 1 / n) - 1) * Math.min(rx, rz);
      d /= Math.sqrt(1 + Math.pow((e[0] - a[0]) * TN / rd.h, 2));                    // near the crown and the base the surface lies flat: across is further than out
      return over ? Math.sqrt(over * over + Math.pow(Math.max(d + c, 0), 2)) - c : d;
    }
    function bodyNormal(x, y, z, out) {
      var h = 0.004; out[0] = bodyDist(x + h, y, z) - bodyDist(x - h, y, z); out[1] = bodyDist(x, y + h, z) - bodyDist(x, y - h, z); out[2] = bodyDist(x, y, z + h) - bodyDist(x, y, z - h);
      var l = Math.sqrt(out[0] * out[0] + out[1] * out[1] + out[2] * out[2]) || 1; out[0] /= l; out[1] /= l; out[2] /= l; return out;
    }
    // melt(): a part that grows out of the body instead of being stuck to it. Where it comes near the surface it swells a little
    // (`fill`, metres) and its shading turns into the body's, so there is no seam. near: how far off that starts; upto: only this
    // far down the part (part.along); pad: how thick the cloth on the body is there
    function melt(part, o) {
      var nn = normals(part), i, q = [0, 0, 0];
      function k(i, x, y, z) { var a = part.along && o.upto ? 1 - smooth((part.along[i] - o.upto * 0.4) / (o.upto * 0.6)) : 1; return a <= 0 ? 0 : a * (1 - smooth((bodyDist(x, y, z) - (o.pad || 0)) / o.near)); }
      if (o.fill) for (i = 0; i < part.pos.length / 3; i++) { var v = k(i, part.pos[i * 3], part.pos[i * 3 + 1], part.pos[i * 3 + 2]); v *= v * o.fill; part.pos[i * 3] += nn[i * 3] * v; part.pos[i * 3 + 1] += nn[i * 3 + 1] * v; part.pos[i * 3 + 2] += nn[i * 3 + 2] * v; }
      part.fix = function (n, p) {
        for (var i = 0; i < p.length / 3; i++) {
          var a = i * 3, v = k(i, p[a], p[a + 1], p[a + 2]); if (v <= 0) continue; bodyNormal(p[a], p[a + 1], p[a + 2], q);
          var x = lerp(n[a], q[0], v), y = lerp(n[a + 1], q[1], v), z = lerp(n[a + 2], q[2], v), l = Math.sqrt(x * x + y * y + z * z) || 1; n[a] = x / l; n[a + 1] = y / l; n[a + 2] = z / l;
        }
      };
      return part;
    }

    // THE CUT. Clothes, hair and hats are drawn on one standard body (BASE.CUT), whatever shape this one is. onCut(fn) runs fn with every measure
    // in here (heights, the kit, the painters) taken on that body; add() then carries what was made over to the real one. over.y(height) and
    // over.p([x, y, z]) do that for a place: the hips, the shoulders and the head go where this body has them, and widths follow
    if (rd && b.cut) {
      own = { rd: rd, rdBot: rdBot, rdD: rdD, TAB: TAB, hcy: hcy, hcz: hcz, hd: hd, hipY: hipY, b: b };
      over = carry(b.cut, { rd: rd, bot: rdBot });
    }
    function onCut(fn) {
      if (!over) return fn();
      var c = b.cut, D = roundDims(c.rd), face, q, j; rd = c.rd; rdBot = c.bot; rdD = D; TAB = []; for (j = 0; j <= TN; j++) TAB.push(roundShape(rd, j / TN));
      hipY = rdBot + (rd.drop || 0.105); face = rdBot + rd.h * D.th; q = roundAt(face); hcy = face; hcz = q[2]; hd = { rx: q[0], ry: rdBot + rd.h - face, rz: q[1], z: q[2], sq: q[3], taper: 0 };
      b = Object.assign({}, own.b, { torso: rdBot + rd.h * (D.tj - 0.1) - hipY }); cutting = true;
      try { fn(); } finally { cutting = false; rd = own.rd; rdBot = own.rdBot; rdD = own.rdD; TAB = own.TAB; hcy = own.hcy; hcz = own.hcz; hd = own.hd; hipY = own.hipY; b = own.b; }
    }

    function add(part, paint, bone, ow) {
      var i, uv = part.uv, q; if (cutting) for (i = 0; i < part.pos.length; i += 3) { q = over.p([part.pos[i], part.pos[i + 1], part.pos[i + 2]]); part.pos[i] = q[0]; part.pos[i + 1] = q[1]; part.pos[i + 2] = q[2]; }
      if (ow !== undefined) part.ow = ow;
      if (bone !== undefined && bone !== null) part.bone = typeof bone === 'string' ? BI[bone] : bone;
      if (typeof paint === 'string') { var s = A.swatch(paint); for (i = 0; i < uv.length; i += 2) { uv[i] = s[0]; uv[i + 1] = s[1]; } }
      else if (paint) for (i = 0; i < uv.length; i += 2) { uv[i] = (paint.x + clamp(uv[i], 0, 1) * paint.w) / AT; uv[i + 1] = 1 - (paint.y + (1 - clamp(uv[i + 1], 0, 1)) * paint.h) / AT; }
      parts.push(part); return part;
    }
    function sym(part, paint, bone, ow) { var a = add(part, paint, bone, ow); parts.push(mirror(a)); return a; }

    // ---- torso: a profile of [t, half width, half depth, forward shift], t = 0 at the hips, 1 at the shoulders
    var shape = b.shape;
    function shapeAt(t) {
      if (rd) return roundAt(hipY + t * b.torso);
      t = clamp(t, 0, 1);
      var i = 0; while (i < shape.length - 2 && shape[i + 1][0] < t) i++;
      var p0 = shape[Math.max(0, i - 1)], p1 = shape[i], p2 = shape[i + 1], p3 = shape[Math.min(shape.length - 1, i + 2)], dt = p2[0] - p1[0], k = (t - p1[0]) / dt, out = [];
      var k2 = k * k, k3 = k2 * k, h00 = 2 * k3 - 3 * k2 + 1, h10 = k3 - 2 * k2 + k, h01 = -2 * k3 + 3 * k2, h11 = k3 - k2;
      for (var c = 1; c < 4; c++) {
        var m1 = (p2[c] - p0[c]) / ((p2[0] - p0[0]) || 1), m2 = (p3[c] - p1[c]) / ((p3[0] - p1[0]) || 1);
        out.push(h00 * p1[c] + h10 * dt * m1 + h01 * p2[c] + h11 * dt * m2);
      }
      return out;
    }
    function torsoAt(y) { var s = shapeAt((y - hipY) / b.torso); return { rx: s[0], rz: s[1], z: s[2], sq: rd ? s[3] : b.sq || 2 }; }
    function torsoPt(x, y, pad) { var s = torsoAt(y); return s.z + (s.rz + (pad || 0)) * selli(x / (s.rx + (pad || 0)), s.sq); }
    function torsoW(y) {
      var d = 0.11 * b.torso, wc = smooth((y - (chestY - d)) / (2 * d)), ws = (1 - wc) * smooth((y - (spineY - d)) / (2 * d));
      return [BI.hips, 1 - wc - ws, BI.spine, ws, BI.chest, wc];
    }
    var yBot = rd ? rdBot : hipY - crotch, yTop = rd ? rdBot + rd.h : neckY, s0 = shapeAt(0), s1 = shapeAt(1), nr = b.neck[1], rings = [], j;
    function tv(y) { return ((cutting ? over.y(y) : y) - yBot) / (yTop - yBot); }
    var n = hd.sq || 2, rT, PT, rH, PH;
    function headC(y) { return selli(clamp((y - hcy) / hd.ry, -0.985, 0.985), n); }
    function headRx(y) { if (rd) return roundAt(y)[0]; var s = clamp((y - hcy) / hd.ry, -0.985, 0.985); return hd.rx * headC(y) * (1 - (hd.taper || 0) * s); }
    function headPt(x, y) { if (rd) return torsoPt(x, y); return hcz + hd.rz * headC(y) * selli(x / headRx(y), n); }      // z of the face at (x, y)
    var eyeY = hcy + f.eyeY, eyeX = f.eyeX;
    if (rd) {
      // ---- the round body: one shell from the base to the crown, with extra rings where the head meets the body.
      // hips below, the middle on spine and chest, everything above the join on the head
      var tRing = [], tq;
      for (j = 0; j <= 30; j++) tRing.push((1 - Math.cos(PI * j / 30)) / 2);
      for (j = 0; j <= 8; j++) tRing.push(clamp(rdD.tj - 0.09 + j * 0.0225, 0.01, 0.99));
      tRing.sort(function (p, q) { return p - q; });
      for (j = 0, tq = -1; j < tRing.length; j++) {
        var te = tRing[j]; if (te - tq < 0.008 && te < 1) continue; tq = te;
        var ye = rdBot + te * rd.h, se = roundAt(ye);
        rings.push({ y: ye, rx: Math.max(se[0], 1e-4), rz: Math.max(se[1], 1e-4), z: se[2], sq: se[3], v: te, w: roundW(te) });
      }
      rT = rH = A.region(384, 256); PT = PH = new Painter(A, rT);
      PT.t = function (t) { return tv(hipY + t * b.torso); };
      PT.y = function (y) { return tv(y); };                                    // v for a height in metres
      PT.at = function (x, y) { var q = roundAt(y); return [0.5 + Math.asin(spow(clamp(x / q[0], -1, 1), q[3] / 2)) / TAU, tv(y)]; };
      PT.x = function (x, t) { return PT.at(x, hipY + t * b.torso)[0]; };
      onCut(function () { PT.fill(col.top); PT.band(0, tv(rdBot + rd.h * (b.waist === undefined ? rdD.tb * 0.85 : b.waist)), col.bottom);
      PT.band(tv(rdBot + rd.h * (b.collar === undefined ? rdD.tj : b.collar)), 1, def.skin);              // above the join it is all head
      if (def.paint && def.paint.torso) def.paint.torso.call(def, PT); });
    } else {
      [[1, 1e-4, 1e-4], [0.93, 0.42, 0.5], [0.55, 0.82, 0.85], [0.25, 0.95, 0.96]].forEach(function (c) {
        var y = hipY - crotch * c[0];
        rings.push({ y: y, rx: s0[0] * c[1], rz: s0[1] * c[2], z: s0[2], sq: b.sq, v: tv(y), w: [BI.hips, 1] });
      });
      for (j = 0; j <= 14; j++) {
        var tt = j / 14, s = shapeAt(tt), y = hipY + tt * b.torso;
        rings.push({ y: y, rx: s[0], rz: s[1], z: s[2], sq: b.sq, v: tv(y), w: torsoW(y) });
      }
      [0.45, 0.8, 1].forEach(function (k) {          // the shoulders round over into the neck
        var a = k * PI / 2, y = shY + capH * Math.sin(a), rr = nr * 1.12;
        rings.push({ y: y, rx: rr + (s1[0] - rr) * Math.cos(a), rz: rr + (s1[1] - rr) * Math.cos(a), z: s1[2], sq: lerp(b.sq || 2, 2, k), v: tv(y), w: [BI.chest, 1] });
      });
      rT = A.region(256, 192); PT = new Painter(A, rT);
      PT.t = function (t) { return tv(hipY + t * b.torso); };
      PT.x = function (x, t) { return 0.5 + Math.asin(clamp(x / shapeAt(t)[0], -1, 1)) / TAU; };      // u for a place x metres to the character's left of centre, on the front
      PT.fill(col.top); PT.band(0, PT.t(b.waist === undefined ? 0.1 : b.waist), col.bottom);
      if (def.paint && def.paint.torso) def.paint.torso.call(def, PT);
      add(loft(rings, 24), rT);

      // ---- neck and head
      add(loft([
        { y: neckY - 0.035, rx: nr * 1.05, rz: nr * 1.05, z: s1[2], w: [BI.chest, 1] },
        { y: neckY + 0.005, rx: nr, rz: nr, z: s1[2], w: [BI.chest, 0.5, BI.neck, 0.5] },
        { y: lerp(neckY, headY, 0.5), rx: nr * 0.96, rz: nr * 0.96, z: lerp(s1[2], hcz - 0.006, 0.5), w: [BI.neck, 1] },
        { y: headY + 0.035, rx: nr, rz: nr, z: hcz - 0.006, w: [BI.head, 1] }
      ], 10), col.neck || def.skin);

      rH = A.region(128, 128); PH = new Painter(A, rH);
      PH.at = function (x, y) { return [0.5 + Math.asin(clamp(x / headRx(y), -1, 1)) / TAU, ((y - hcy) / hd.ry + 1) / 2]; };
      PH.fill(def.skin);
    }
    if (f.blush) [1, -1].forEach(function (k) { var q = PH.at(k * (eyeX + 0.014), eyeY - 0.042); PH.dot(q[0], q[1], 11, f.blush, true); });
    if (def.paint && def.paint.head) onCut(function () { def.paint.head.call(def, PH, over ? { eyeX: eyeX / over.head, eyeY: hcy + f.eyeY / over.head } : { eyeX: eyeX, eyeY: eyeY }); });
    if (rd) add(loft(rings, 32), rT, null, 1); else add(xf(ball({ rx: hd.rx, ry: hd.ry, rz: hd.rz, sq: hd.sq, taper: hd.taper, rings: 14, segs: 20 }), { p: [0, hcy, hcz] }), rH, 'head');

    // ---- the face of a round body: glossy oval eyes that lie in the head, soft brows, a nose and ears that grow out of it
    if (rd) {
      var er = f.eyeR || 1, eyeZ = headPt(eyeX, eyeY), en = bodyNormal(eyeX, eyeY, eyeZ, [0, 0, 0]), ey = Math.atan2(en[0], en[2]), ep = -Math.asin(clamp(en[1], -1, 1)), dark = f.eyeCol || '#1d1a22';
      var eye = function (q) { q.lit = true; return q; }, eL = [0.0128 * er, 0.0188 * er];
      sym(eye(xf(ball({ rx: eL[0], ry: eL[1], rz: 0.0085, rings: 10, segs: 16 }), { p: [eyeX, eyeY, eyeZ], r: [ep, ey, 0], order: 'YXZ' })), dark, 'eyeL', 0).gloss = 1;
      parts[parts.length - 1].gloss = 1;
      [1, -1].forEach(function (k) {                 // the light in them: on the same side in both, a big one above and a small one below
        [[0.32, 0.36, 0.30], [-0.36, -0.42, 0.15]].forEach(function (h, i) {
          var x = k * eyeX + h[0] * eL[0], y = eyeY + h[1] * eL[1], q = eye(xf(ball({ rx: eL[0] * h[2], ry: eL[0] * h[2] * 1.12, rz: 0.0024, rings: 5, segs: 9 }), { p: [x, y, headPt(k * eyeX, eyeY) + 0.0072 + (k * h[0] < 0 ? 0.0012 : -0.0012) ], r: [ep, k * ey, 0], order: 'YXZ' }));
          add(q, i ? '#8f8a9a' : '#ffffff', k > 0 ? 'eyeL' : 'eyeR', 0);
        });
      });
      rest.eyeL = [eyeX, eyeY, eyeZ]; rest.eyeR = [-eyeX, eyeY, eyeZ];
      var br = f.brow || [0.05, 0.009, 0], browY = eyeY + (f.browY || 0.055), bp = [];
      for (j = 0; j <= 8; j++) { var bx = eyeX + (j / 8 - 0.5) * br[0], by = browY + (j / 8 - 0.5) * 2 * br[2] - Math.pow(j / 4 - 1, 2) * (f.arch || 0.005); bp.push([bx, by, headPt(bx, by) + br[1] * 0.25]); }
      sym(eye(tube(bp, function (t) { return br[1] * (0.72 + 0.28 * Math.sin(Math.PI * Math.min(1, t * 1.15 + 0.1))); }, { rs: 8 })), f.browCol || def.hair, 'browL', 0);
      rest.browL = [eyeX, browY, headPt(eyeX, browY)]; rest.browR = [-eyeX, browY, rest.browL[2]];
      var nose = f.nose, noseY = hcy + f.noseY, noseZ = headPt(0, noseY), noseCol = f.noseCol || mix(def.skin, '#d4614f', 0.14);
      add(melt(xf(ball({ rx: nose.r * (nose.w || 1), ry: nose.r * (nose.h || 1), rz: nose.r, rings: 10, segs: 16 }), { p: [0, noseY, noseZ + nose.r * 0.12] }), { near: nose.r * 0.55 }), noseCol, 'head', 0.7).gloss = 0.35;
      var mY = hcy + f.mouthY, mw = f.mouthW, mp = [], lipCol = f.lip || mix(def.skin, '#5a1f24', 0.72);
      for (j = 0; j <= 12; j++) { var mx = (j / 12 - 0.5) * mw, my = mY + (f.grin || 0.013) * (Math.pow(2 * mx / mw, 2) - 0.5); mp.push([mx, my, headPt(mx, my) + 0.001]); }
      add(eye(tube(mp, f.lipR || 0.0046, { rs: 6 })), lipCol, 'mouth', 0);
      add(eye(xf(ball({ rx: 0.02, ry: 0.023, rz: 0.005, rings: 7, segs: 12 }), { p: [0, mY - 0.004, headPt(0, mY - 0.004)] })), '#5b2230', 'mouthO', 0);
      add(eye(xf(ball({ rx: 0.012, ry: 0.009, rz: 0.004, rings: 5, segs: 9 }), { p: [0, mY - 0.016, headPt(0, mY - 0.016) + 0.003] })), '#e0757c', 'mouthO', 0);
      rest.mouth = rest.mouthO = [0, mY, headPt(0, mY)];
      var earY = eyeY - 0.012, earX = headRx(earY);
      if (f.ear) sym(melt(xf(ball({ rx: 0.017 * f.ear, ry: 0.036 * f.ear, rz: 0.026 * f.ear, rings: 9, segs: 14 }), { p: [earX * 0.985, earY, hcz - 0.006], r: [0, -0.3, -0.12] }), { near: 0.012 }), def.skin, 'head', 0.7);
    } else {
    // ---- face: bead eyes, brows, nose, mouth, ears
    er = f.eyeR || 1; eyeZ = headPt(eyeX, eyeY); var eyeTurn = Math.asin(clamp(eyeX / headRx(eyeY), -1, 1)) * 0.8, ink = def.ink || INK;
    sym(xf(ball({ rx: 0.0155 * er, ry: 0.0215 * er, rz: 0.011, rings: 6, segs: 8 }), { p: [eyeX, eyeY, eyeZ - 0.002], r: [0, eyeTurn, 0] }), ink, 'eyeL', 0.25);
    add(xf(ball({ rx: 0.0042 * er, ry: 0.0042 * er, rz: 0.003, rings: 4, segs: 6 }), { p: [eyeX + 0.0045 * er, eyeY + 0.0075 * er, eyeZ + 0.0085] }), '#ffffff', 'eyeL', 0);
    add(xf(ball({ rx: 0.0042 * er, ry: 0.0042 * er, rz: 0.003, rings: 4, segs: 6 }), { p: [-eyeX + 0.0045 * er, eyeY + 0.0075 * er, eyeZ + 0.0085] }), '#ffffff', 'eyeR', 0);
    rest.eyeL = [eyeX, eyeY, eyeZ]; rest.eyeR = [-eyeX, eyeY, eyeZ];
    if (f.lash) [0.25, 0.75, 1.2].forEach(function (a) {          // lashes: three short strokes off the outer corner
      var c = Math.cos(a), si = Math.sin(a), x0 = eyeX + 0.0155 * er * c, y0 = eyeY + 0.0215 * er * si, x1 = x0 + f.lash * c, y1 = y0 + f.lash * si * 0.9;
      sym(tube([[x0, y0, headPt(x0, y0) + 0.004], [x1, y1, headPt(x1, y1) + 0.007]], function (t) { return 0.0042 - 0.0022 * t; }, { rs: 5 }), ink, 'eyeL', 0);
    });
    br = f.brow || [0.03, 0.0045, 0]; browY = eyeY + (f.browY || 0.04); bp = [];
    for (j = 0; j <= 4; j++) { bx = eyeX + (j / 4 - 0.5) * br[0]; by = browY + (j / 4 - 0.5) * 2 * br[2] - Math.pow(j / 2 - 1, 2) * 0.003; bp.push([bx, by, headPt(bx, by) + 0.003]); }
    sym(tube(bp, br[1], { rs: 5 }), f.browCol || def.hair, 'browL', 0.3);
    rest.browL = [eyeX, browY, headPt(eyeX, browY)]; rest.browR = [-eyeX, browY, rest.browL[2]];
    nose = f.nose; noseY = hcy + f.noseY; noseZ = headPt(0, noseY); noseCol = f.noseCol || mix(def.skin, '#d4614f', 0.28); var np;
    if (nose.kind === 'ball') np = xf(ball({ rx: nose.r * (nose.w || 1), ry: nose.r * (nose.h || 1), rz: nose.r, rings: 8, segs: 10 }), { p: [0, noseY, noseZ + nose.r * 0.45] });
    else {       // a cone pointing forwards; `droop` tips it down (+) or up (-), `flat` squashes it into a wedge
      var L = nose.len, R = nose.r;
      np = xf(lathe([[R, -0.012], [R * 0.96, L * 0.25], [R * 0.72, L * 0.62], [R * 0.42, L * 0.9], [1e-5, L]], { segs: 10, depth: nose.flat || 1 }), { p: [0, noseY, noseZ - 0.004], r: [PI / 2 + (nose.droop || 0), 0, 0] });
    }
    add(np, noseCol, 'head', 0.7);
    mY = hcy + f.mouthY; mw = f.mouthW; mp = [];
    for (j = 0; j <= 8; j++) { mx = (j / 8 - 0.5) * mw; my = mY + 0.011 * (Math.pow(2 * mx / mw, 2) - 0.5); mp.push([mx, my, headPt(mx, my) + (f.mouthZ || 0) + 0.0025]); }
    add(tube(mp, f.lipR || 0.0042, { rs: 5 }), f.lip || mix(def.skin, '#4a1c22', 0.78), 'mouth', 0.3);
    add(xf(ball({ rx: 0.015, ry: 0.019, rz: 0.006, rings: 6, segs: 8 }), { p: [0, mY - 0.003, headPt(0, mY) + (f.mouthZ || 0) + 0.002] }), '#4a1c26', 'mouthO', 0.3);
    rest.mouth = rest.mouthO = [0, mY, headPt(0, mY)];
    earY = eyeY - 0.012; earX = headRx(earY);
    if (f.ear) sym(xf(ball({ rx: 0.011 * f.ear, ry: 0.027 * f.ear, rz: 0.019 * f.ear, rings: 6, segs: 8 }), { p: [earX * 0.99 + 0.004 * f.ear, earY, hcz - 0.012], r: [0, -0.35, 0] }), def.skin, 'head', 0.7);
    }

    // ---- limbs: a tube with two bones, cloth down to `cover` (a fraction of its length from the top) and skin below
    function limb(o) {
      var len = o.y1 - o.y0, ext = (o.ext || 0) / len, fs = [], rr = [], i, fj = (o.y1 - o.yj) / len, cover = o.cover, r = o.r, bl = (o.blend || 0.075) * len;
      if (o.soft) bl = Math.max(bl, Math.min(o.soft, 0.45 * len * Math.min(fj, 1 - fj)));     // a short, thick limb bends over more of its length, or the joint folds
      for (i = 0; i <= 10; i++) fs.push(i / 10 * (1 + ext));
      fs.push(fj - 0.08, fj - 0.035, fj + 0.035, fj + 0.08);
      var hem = cover > 0.03 && cover < 1 + ext - 0.03;
      if (hem) fs.push(cover - 0.007, cover + 0.007);
      fs.sort(function (a, b) { return a - b; });
      fs = fs.filter(function (v, i) { return !i || v - fs[i - 1] > 0.0035; });
      function skinR(v) { v = Math.min(v, 1); return v < fj ? lerp(r[0], r[1], smooth(v / fj)) : lerp(r[1], r[2], smooth((v - fj) / (1 - fj))); }
      function radius(v) { return v <= cover ? skinR(v) + o.cloth + (o.flare || 0) * Math.pow(v / Math.max(cover, 0.01), 2.2) : skinR(v); }
      function ring(y, rad, v) {
        var wl = smooth((o.yj + bl - y) / (2 * bl));
        return { x: o.x, z: o.z, y: y, rx: rad, rz: rad, v: clamp(v, 0, 1), w: [o.upper, 1 - wl, o.lower, wl] };
      }
      var total = 1 + ext, last = fs[fs.length - 1];
      rr.push(ring(o.y1 - last * len - 0.004, 1e-5, 0));
      for (i = fs.length - 1; i >= 0; i--) rr.push(ring(o.y1 - fs[i] * len, radius(fs[i]), 1 - fs[i] / total));
      var R0 = radius(0);
      [0.5, 1, 1.35].forEach(function (a) { rr.push(ring(o.y1 + R0 * Math.sin(a) * 0.9, R0 * Math.cos(a), 1)); });
      rr.push(ring(o.y1 + R0 * 0.9, 1e-5, 1));
      return loft(rr, o.segs || 10);
    }
    // softLimb: the round body's arms and legs, one smooth shape from inside the body to the finger tips or the ankle.
    // o.size(d) = [half across, half front to back] d metres down from the joint; o.w(d) = the bones that carry it there;
    // stops = the d of each ring; total = the d that is v = 0 in its painting; o.shut: it ends in a round cap by itself
    function softLimb(o) {
      var rings = [], along = [], i, k, n = o.segs || 16;
      for (i = o.stops.length - 1; i >= 0; i--) { var d = o.stops[i], q = o.size(d); rings.push({ x: o.x, z: o.z + (q[2] || 0), y: o.y - d, rx: Math.max(q[0], 1e-5), rz: Math.max(q[1], 1e-5), sq: q[3] || 2, v: clamp(1 - d / o.total, 0, 1), w: o.w(d) }); for (k = 0; k <= n; k++) along.push(d); }
      var part = loft(rings, n); part.along = along; return part;
    }
    function spread(list) { list.sort(function (a, b) { return a - b; }); return list.filter(function (v, i) { return !i || i === list.length - 1 || v - list[i - 1] > 0.0025; }); }
    var ar = b.arm, shx = s1[0] - ar.r0 * (ar.inset === undefined ? 0.3 : ar.inset), shy = shY - ar.r0 * 0.3, shz = s1[2];
    var ye = shy - ar.len * 0.5, yw = shy - ar.len, sleeve = ar.sleeve, hs = b.hand || 1, handCol = col.hand || def.skin, handLen = 0.128 * hs, aext = rd ? handLen : sleeve > 1 ? (sleeve - 1) * ar.len : 0;
    var rA = A.region(96, 160), PA = new Painter(A, rA);
    PA.s = function (k) { return 1 - k * ar.len / (ar.len + aext); };       // k = fraction of the arm down from the shoulder
    PA.fill(rd ? handCol : def.skin); if (rd) PA.band(PA.s(1.03), 1, def.skin); PA.band(PA.s(sleeve), 1, col.sleeve || col.top);
    if (def.paint && def.paint.arm) def.paint.arm.call(def, PA);
    // The arm need not rest straight down: the upper arm can lean out from the shoulder by `tilt` and the forearm hang at
    // `hang` (radians from straight down; hang defaults to tilt), curving through the elbow, so the arm lies round a body
    // that is wider lower down. Every pose then starts from there.
    var tl = ar.tilt || 0, tl2 = ar.hang === undefined ? tl : ar.hang, bendArm = armCurve(ar.len, tl, tl2);
    function out(q) { var c = bendArm(shy - q[1]), ox = q[0] - shx; return [shx + c[0] + ox * Math.cos(c[2]), shy + c[1] + ox * Math.sin(c[2]), q[2]]; }
    function lean(part) { return tl || tl2 ? warp(part, function (x, y, z) { return out([x, y, z]); }) : part; }
    var hx = b.hipGap, ya = b.ankle || 0.075, yk = ya + (hipY - ya) * 0.52;
    var rL = A.region(96, 128), PL = new Painter(A, rL);
    PL.s = function (k) { return 1 - k; };                                  // k = fraction of the leg down from the hip
    PL.fill(col.leg || def.skin); if (col.sock) PL.band(0, PL.s(col.sockTop || 0.82), col.sock);
    PL.band(PL.s(b.trouser), 1, col.bottom);
    if (def.paint && def.paint.leg) def.paint.leg.call(def, PL);
    var sh = b.shoe, heel = sh.heel || 0.07, i1;
    if (rd) {
      // ---- arms: from under the shoulder, a little thinner at the wrist, into a mitten of a hand
      var aL = ar.len, cov = sleeve * aL, cl = ar.cuff === undefined ? 0.008 : ar.cuff, stA = [-0.95, -0.8, -0.55, -0.25].map(function (k) { return k * ar.r0; });
      for (i1 = 0; i1 <= 12; i1++) stA.push(i1 / 12 * aL); for (i1 = 1; i1 <= 10; i1++) stA.push(aL + handLen * Math.sin(i1 / 10 * PI / 2)); if (sleeve > 0.03) stA.push(cov - 0.012, cov - 0.003, cov, cov + 0.004);
      var sizeA = function (d) {
        var r, h, c;
        if (d < 0) { c = Math.sqrt(Math.max(0, 1 - Math.pow(d / (ar.r0 * 0.955), 2))); return [ar.r0 * c, ar.r0 * c]; }
        r = d < aL ? lerp(ar.r0, ar.r1, smooth(d / aL * 0.96)) : ar.r1;
        if (d > aL) {
          h = (d - aL) / handLen; c = h < 0.5 ? 1 : Math.pow(Math.max(0, 1 - Math.pow((h - 0.5) / 0.5, 2.3)), 1 / 2.3);
          r = [lerp(ar.r1, 0.049 * hs, smooth(h / 0.4)) * c, lerp(ar.r1, 0.069 * hs, smooth(h / 0.45)) * c, 0.004 * smooth(h), 2.2];
        } else r = [r, r];
        if (d <= cov) { c = cl + (ar.flare || 0) * Math.pow(d / Math.max(cov, 0.01), 2.2); c *= d > cov - 0.0025 ? 0.55 : 1; r[0] += c; r[1] += c; }
        return r;
      };
      var weighA = function (d) {
        var c = 1 - smooth((d + ar.r0 * 0.9) / (ar.r0 * 2.2)), e = smooth((d - aL * 0.5 + 0.085) / 0.17), h = smooth((d - aL + 0.035) / 0.055);
        return [BI.chest, c, BI.armL, (1 - c) * (1 - e), BI.foreL, (1 - c) * e * (1 - h), BI.handL, (1 - c) * e * h];
      };
      sym(melt(lean(softLimb({ x: shx, y: shy, z: shz, stops: spread(stA), size: sizeA, w: weighA, total: aL + aext })), { near: 0.045, fill: 0.012, upto: 0.17, pad: b.cloth || 0 }), rA);
      var thumb = lean(xf(ball({ rx: 0.0225 * hs, ry: 0.041 * hs, rz: 0.0235 * hs, rings: 9, segs: 14 }), { p: [shx - 0.002, yw - 0.038 * hs, shz + 0.066 * hs], r: [-0.5, 0, 0] })); thumb.lit = true; sym(thumb, handCol, 'handL'); parts[parts.length - 1].lit = true;
      // ---- legs: short and thick, straight out of the hips
      var lL = hipY - ya, tr = b.trouser * lL, tc = b.trouserR === undefined ? 0.008 : b.trouserR, stL = [-0.9, -0.7, -0.4].map(function (k) { return k * b.legR[0]; });
      for (i1 = 0; i1 <= 10; i1++) stL.push(i1 / 10 * lL); if (b.trouser > 0.03 && b.trouser < 0.9) stL.push(tr - 0.012, tr - 0.003, tr, tr + 0.004); if (b.trouser >= 0.9) tr = lL; stL.push(lL + 0.004, lL + 0.008);
      var sizeL = function (d) {
        var r, c; if (d < 0) { c = Math.sqrt(Math.max(0, 1 - Math.pow(d / (b.legR[0] * 0.905), 2))); return [b.legR[0] * c, b.legR[0] * c]; }
        if (d > lL + 0.006) return [0, 0]; r = d < lL * 0.5 ? lerp(b.legR[0], b.legR[1], smooth(d / lL * 2)) : lerp(b.legR[1], b.legR[2], smooth(d / lL * 2 - 1));
        if (d <= tr) { c = tc + (b.hem || 0) * Math.pow(d / Math.max(tr, 0.01), 2.2); r += c * (d > tr - 0.0025 && tr < lL ? 0.55 : 1); } else if (tr === lL) r += tc + (b.hem || 0) - 0.006;
        return [r, r];
      };
      var weighL = function (d) { var c = 1 - smooth((d + 0.075) / 0.15), e = smooth((d - (hipY - yk) + 0.055) / 0.11); return [BI.hips, c, BI.thighL, (1 - c) * (1 - e), BI.shinL, (1 - c) * e]; };
      sym(melt(softLimb({ x: hx, y: hipY, z: 0, stops: spread(stL), size: sizeL, w: weighL, total: lL }), { near: 0.06, fill: 0.004, upto: 0.16 }), rL);
      // ---- shoes: a rounded upper with a low toe, on a thick sole
      var boot = sh.kind === 'boot', upper = xf(ball({ rx: sh.w / 2, ry: sh.h * 0.66, rz: sh.len / 2, sq: 2.35, rings: 12, segs: 18 }), {});
      warp(upper, function (x, y, z) { var k = z / (sh.len / 2); if (k > -0.1) y *= y > 0 ? 1 - 0.34 * smooth((k + 0.1) / 0.9) : 1; return [x * (1 - 0.07 * k * k), y, z]; });
      sym(xf(upper, { p: [hx, sh.h * 0.5, sh.len / 2 - heel] }), sh.color, 'footL').gloss = sh.gloss === undefined ? 0.3 : sh.gloss; parts[parts.length - 1].gloss = parts[parts.length - 2].gloss;
      sym(xf(ball({ rx: sh.w / 2 * 1.04, ry: 0.023, rz: sh.len / 2 * 1.035, sq: 2.6, rings: 7, segs: 18 }), { p: [hx, 0.023, sh.len / 2 - heel] }), sh.sole || '#f4f1ea', 'footL');
      if (boot) sym(xf(lathe([[b.legR[2] - 0.01, ya - 0.045], [b.legR[2] + 0.014, ya - 0.03], [b.legR[2] + 0.018, ya + 0.02], [b.legR[2] + 0.02, ya + 0.05], [b.legR[2] + 0.012, ya + 0.062], [b.legR[2] - 0.01, ya + 0.06]], { segs: 18 }), { p: [hx, 0, 0] }), sh.color, 'shinL').gloss = 0.3;
    } else {
    sym(lean(limb({ x: shx, z: shz, y1: shy, yj: ye, y0: yw, r: [ar.r0, lerp(ar.r0, ar.r1, 0.6), ar.r1], cover: sleeve, cloth: ar.cuff || 0.006, flare: ar.flare, ext: aext, upper: BI.armL, lower: BI.foreL, soft: rd ? ar.r0 * 0.9 : 0 })), rA);
    
    sym(lean(xf(ball({ rx: 0.023 * hs, ry: 0.05 * hs, rz: 0.037 * hs, rings: 7, segs: 10 }), { p: [shx, yw - 0.034 * hs, shz + 0.004] })), handCol, 'handL');
    sym(lean(xf(ball({ rx: 0.0115 * hs, ry: 0.022 * hs, rz: 0.0125 * hs, rings: 5, segs: 8 }), { p: [shx - 0.005, yw - 0.02 * hs, shz + 0.036 * hs], r: [0.55, 0, 0] })), handCol, 'handL');
    sym(limb({ x: hx, z: 0, y1: hipY, yj: yk, y0: ya, r: b.legR, cover: b.trouser, cloth: b.trouserR || 0.006, flare: b.hem, upper: BI.thighL, lower: BI.shinL, blend: 0.06, soft: rd ? b.legR[1] * 0.9 : 0 }), rL);
    var shoe = ball({ rx: sh.w / 2, ry: sh.h * 0.62, rz: sh.len / 2, sq: 2.5, rings: 9, segs: 12 });
    warp(shoe, function (x, y, z) {
      var k = z / (sh.len / 2);
      if (sh.kind === 'point') x *= 1 - 0.72 * Math.pow(Math.max(0, k), 1.6);
      if (k > 0) y = Math.min(y, sh.h * 0.62 * (1 - (sh.kind === 'boot' ? 0.2 : 0.42) * k * k));                // the toe is lower than the instep
      return [x, Math.max(y, -sh.h * 0.38), z];
    });
    sym(xf(shoe, { p: [hx, sh.h * 0.38, sh.len / 2 - heel] }), sh.color, 'footL');
    sym(xf(ball({ rx: sh.w / 2 * (sh.kind === 'point' ? 0.9 : 1.05), ry: 0.013, rz: sh.len / 2 * 1.03, sq: 2.5, rings: 4, segs: 12 }), { p: [hx, 0.012, sh.len / 2 - heel] }), sh.sole || INK, 'footL');
    if (sh.kind === 'boot') sym(xf(lathe([[b.legR[2] + 0.012, ya - 0.02], [b.legR[2] + 0.02, ya + 0.03], [b.legR[2] + 0.021, ya + 0.075], [b.legR[2] + 0.012, ya + 0.082]], { segs: 10 }), { p: [hx, 0, 0] }), sh.color, 'shinL');
    }

    // ---- skirt or coat tails: hangs from the hips, and swings with whichever thigh is nearer
    if (b.skirt) {
      var sk = b.skirt, yT = hipY + sk.from * b.torso, sT = shapeAt(sk.from), sr = [];
      for (j = 0; j <= 7; j++) {
        var k = j / 7, yy = lerp(sk.to, yT, k), d = 1 - k, e = Math.pow(d, sk.curve || 0.75);
        sr.push({ y: yy, rx: lerp(sT[0] - 0.004, sk.r, e), rz: lerp(sT[1] - 0.004, sk.rz, e), z: lerp(sT[2], sk.z || 0, d), sq: sk.sq || b.sq, v: k,
          w: (function (d) { return function (th) { var kk = clamp(d * (sk.swing === undefined ? 0.8 : sk.swing), 0, 0.9), l = 0.5 + 0.5 * Math.sin(th); return [BI.hips, 1 - kk, BI.thighL, kk * l, BI.thighR, kk * (1 - l)]; }; })(d) });
      }
      var rS = A.region(256, 128), PS = new Painter(A, rS);
      PS.fill(col.skirt || col.bottom);
      if (def.paint && def.paint.skirt) def.paint.skirt.call(def, PS);
      add(loft(sr, 24), rS);
    }

    // ---- resting places of the bones
    rest.root = [0, 0, 0]; rest.hips = [0, hipY, 0]; rest.spine = [0, spineY, 0]; rest.chest = [0, chestY, 0]; rest.neck = [0, neckY, s1[2]]; rest.head = [0, headY, hcz - 0.006];
    rest.armL = [shx, shy, shz]; rest.foreL = out([shx, ye, shz]); rest.handL = out([shx, yw, shz]);
    rest.thighL = [hx, hipY, 0]; rest.shinL = [hx, yk, 0]; rest.footL = [hx, ya, 0];
    ['arm', 'fore', 'hand', 'thigh', 'shin', 'foot'].forEach(function (k) { var l = rest[k + 'L']; rest[k + 'R'] = [-l[0], l[1], l[2]]; });
    rest.tail = [0, hcy, hcz - hd.rz]; rest.dangle = [0, neckY - 0.02, s1[2] + s1[1]]; rest.bag = out([shx, lerp(ye, yw, 0.55), shz]);

    var m = { hipY: hipY, shY: shY, neckY: neckY, headY: headY, H: hcy + hd.ry, spineY: spineY, chestY: chestY, torso: b.torso,
      head: { cx: 0, cy: hcy, cz: hcz, rx: hd.rx, ry: hd.ry, rz: hd.rz }, sh: { x: shx, y: shy, z: shz }, elbowY: ye, wristY: yw, neckR: nr,
      hipX: hx, kneeY: yk, ankleY: ya, thighLen: hipY - yk, shinLen: yk - ya, heel: heel + 0.01, toe: sh.len - heel - 0.02,
      belly: rd ? rd.belly : 0, eye: { x: eyeX, y: eyeY, z: eyeZ }, mouthY: mY, noseY: noseY, noseZ: noseZ, earX: earX, earY: earY, dangles: {},
      armTilt: tl, armHang: tl2, stiff: rd ? (rd.stiff === undefined ? 0.5 : rd.stiff) : 0, armClear: rd ? (rd.armClear === undefined ? 0.3 : rd.armClear) : 0 };

    // ---- hair, hats and props: the character's own function, with this kit
    var X = { m: m, def: def, melt: rd ? melt : null, bodyDist: rd ? bodyDist : null, ball: ball, lathe: lathe, tube: tube, loft: loft, xf: xf, warp: warp, mirror: mirror, add: add, sym: sym, mix: mix,
      round: rd ? { bot: rdBot, h: rd.h, join: rdBot + rdD.tj * rd.h, wide: rdBot + rdD.tb * rd.h } : null, headPt: headPt, headRx: headRx, torsoAt: torsoAt, torsoPt: torsoPt,
      // a shell that hugs the skull: hair, a beanie, a bandana. front/back/side set the edge (-1 chin .. 1 crown), band keeps only a strip
      shell: function (o) {
        var sc = o.scale || 1.05, e = 2 / n, nrg = o.rings || 9, segs = o.segs || 20, part = newPart();
        if (rd) {       // on a round body the cap follows the head's own top: -1 .. 1 run from as far below the face as the crown is above it
          var topY = rdBot + rd.h;
          for (var jj = 0; jj <= nrg; jj++) for (var ii = 0; ii <= segs; ii++) {
            var uu = ii / segs, ang = (uu - 0.5) * TAU, l0 = o.line ? o.line(ang) : lerp(o.front, o.back, (1 - Math.cos(ang)) / 2) + (o.side || 0) * Math.pow(Math.sin(ang), 2);
            var l1 = o.band ? Math.min(1, l0 + o.band) : 1, lv = lerp(l0, l1, Math.sin(jj / nrg * PI / 2)), yy = Math.min(hcy + lv * hd.ry, topY - 1e-4), q = roundAt(yy);
            part.pos.push(spow(Math.sin(ang), 2 / q[3]) * q[0] * sc, hcy + (yy - hcy) * sc, q[2] + spow(Math.cos(ang), 2 / q[3]) * q[1] * sc);
            part.uv.push(uu, jj / nrg); part.skin.push(null);
          }
          return grid(part, nrg + 1, segs + 1);
        }
        function lat(y) { return Math.asin(clamp(spow(clamp(y, -1, 1), 1 / e), -1, 1)); }
        for (var j = 0; j <= nrg; j++) for (var i = 0; i <= segs; i++) {
          var u = i / segs, th = (u - 0.5) * TAU, y0 = o.line ? o.line(th) : lerp(o.front, o.back, (1 - Math.cos(th)) / 2) + (o.side || 0) * Math.pow(Math.sin(th), 2);
          var y1 = o.band ? Math.min(1, y0 + o.band) : 1, a = lerp(lat(y0), lat(y1), j / nrg), c = Math.max(1e-5, spow(Math.cos(a), e)), s = spow(Math.sin(a), e);
          part.pos.push(spow(Math.sin(th), e) * c * hd.rx * (1 - (hd.taper || 0) * s) * sc, hcy + s * hd.ry * sc, hcz + spow(Math.cos(th), e) * c * hd.rz * sc);
          part.uv.push(u, j / nrg); part.skin.push(null);
        }
        return grid(part, nrg + 1, segs + 1);
      },
      // a band that hugs the torso at a height: belts, straps round the waist
      belt: function (y, h, pad, color, bone, ow) {
        var a = torsoAt(y - h / 2), c = torsoAt(y + h / 2);
        return add(loft([{ y: y - h / 2, rx: a.rx - 0.004, rz: a.rz - 0.004, z: a.z, sq: a.sq }, { y: y - h / 2, rx: a.rx + pad, rz: a.rz + pad, z: a.z, sq: a.sq },
          { y: y + h / 2, rx: c.rx + pad, rz: c.rz + pad, z: c.z, sq: c.sq }, { y: y + h / 2, rx: c.rx - 0.004, rz: c.rz - 0.004, z: c.z, sq: c.sq }], 24), color, bone || 'hips', ow === undefined ? 0.6 : ow);
      },
      // ---- the round body's wardrobe
      // cling: a part laid on the body bends with it (each point follows the bones that carry the shell at its height)
      cling: function (part) { for (var i = 0; i < part.pos.length / 3; i++) part.skin[i] = roundW(clamp((part.pos[i * 3 + 1] - rdBot) / rd.h, 0, 1)); part.bone = undefined; return part; },
      // on: a place on the body: y metres up, `a` radians round from the front (+ towards the character's left), pad off the surface
      on: function (y, a, pad) { var q = roundAt(y), e = 2 / q[3]; pad = pad || 0; return [spow(Math.sin(a), e) * (q[0] + pad), y, q[2] + spow(Math.cos(a), e) * (q[1] + pad)]; },
      // layer: cloth over the body, from height y0 up to y1 and from angle a0 round to a1 (default: all the way round). Any of
      // these may be functions: y0(angle), y1(angle), pad(k, angle) with k = 0 at the hem .. 1 at the top, a0(k), a1(k).
      // hang: 1 lets it fall straight from the widest part of the body instead of tucking in under the belly.
      layer: function (o) {
        var nr = o.rings || 10, ns = o.segs || 26, part = newPart(), e, wide = roundAt(rdBot + rdD.tb * rd.h), wideY = rdBot + rdD.tb * rd.h, i, j;
        function val(v, x, y) { return typeof v === 'function' ? v(x, y) : v; }
        var open = o.a0 !== undefined, cols = [], rows = [-1];
        for (i = 0; i <= ns; i++) cols.push(i / ns);
        if (open) { cols.unshift(-1); cols.push(2); }                 // an open edge turns in to the body, so the cloth has a thickness
        for (j = 0; j <= nr; j++) rows.push(j / nr); rows.push(2);
        rows.forEach(function (kr) {
          var k = clamp(kr, 0, 1), A0 = open ? val(o.a0, k) : -PI, A1 = open ? val(o.a1, k) : PI;
          cols.forEach(function (cr) {
            var u = clamp(cr, 0, 1), a = lerp(A0, A1, u), y = lerp(val(o.y0, a), val(o.y1, a), k), q = roundAt(y).slice(), pad = val(o.pad === undefined ? 0.02 : o.pad, k, a); e = 2 / q[3];
            if (o.hang && y < wideY) { q[0] = lerp(q[0], wide[0], o.hang); q[1] = lerp(q[1], wide[1], o.hang); q[2] = lerp(q[2], wide[2], o.hang); }
            if (cr < 0 || cr > 1 || kr < 0 || kr > 1) pad = o.hang && kr < 0 ? pad - 0.022 : -0.004;
            part.pos.push(spow(Math.sin(a), e) * (q[0] + pad), y, q[2] + spow(Math.cos(a), e) * (q[1] + pad));
            part.uv.push(u, k); part.skin.push(roundW(clamp((y - rdBot) / rd.h, 0, 1)));
          });
        });
        return grid(part, rows.length, cols.length);
      },
      // hug: something with a thickness of its own laid on the body and standing out from it squarely (hair, above all): from the
      // edge y0(angle) up to y1 (default: over the crown), `pad`(k, angle, y) metres thick, k = 0 at the edge .. 1 at the top.
      // Its edge is rounded over; `lip` is how far up the rounding goes
      hug: function (o) {
        var nr = o.rings || 16, ns = o.segs || 40, part = newPart(), top = rdBot + rd.h, y1 = o.y1 === undefined ? top - 0.0006 : o.y1, i, j, q = [0, 0, 0], lip = o.lip || 0.16;
        for (j = -1; j <= nr; j++) for (i = 0; i <= ns; i++) {
          var a = (i / ns - 0.5) * TAU, k = Math.max(0, j / nr), y0 = typeof o.y0 === 'function' ? o.y0(a) : o.y0, y = lerp(y0, y1, Math.sin(k * PI / 2)), s = roundAt(y), e = 2 / s[3], x = spow(Math.sin(a), e) * s[0], z = s[2] + spow(Math.cos(a), e) * s[1];
          var p = typeof o.pad === 'function' ? o.pad(k, a, y) : o.pad, r = k < lip ? Math.sqrt(Math.max(0, 1 - Math.pow(1 - k / lip, 2))) : 1; p = j < 0 ? -0.006 : lerp(0.35, 1, r) * p; bodyNormal(x, y, z, q);
          if (k > 0.97) { var up = (k - 0.97) / 0.03; q[0] *= 1 - up; q[2] *= 1 - up; q[1] = lerp(q[1], 1, up); }
          if (j === nr && o.y1 === undefined) x = z = 0;                    // closed over the crown
          part.pos.push(x + q[0] * p, y + q[1] * p, z + q[2] * p); part.uv.push(i / ns, k); part.skin.push(null);
        }
        return grid(part, nr + 2, ns + 1);
      },
      // a piece of the atlas to paint on: P draws on it, r is what add() wants
      region: function (w, h, fill) { var r = A.region(w, h), P = new Painter(A, r); if (fill) P.fill(fill); return { r: r, P: P }; },
      arm: out,          // where a place on the straight arm (x, y, z) really is, once the arm is bent round the belly
      // where a hanging bone is hung from, and how long the thing on it is (for its swing)
      pivot: function (name, p, len) { rest[name] = cutting ? over.p(p) : p; m.dangles[name] = len || 0.2; }
    };
    m.over = over && over.p;
    if (def.extras) onCut(function () {                // the kit's own measures, on the body the clothes are drawn on
      if (cutting) {
        var h = over.head, y = function (v) { return hcy + (v - own.hcy) / h; };
        X.m = Object.assign({}, m, { head: { cx: 0, cy: hcy, cz: hcz, rx: hd.rx, ry: hd.ry, rz: hd.rz }, eye: { x: eyeX / h, y: y(eyeY), z: hcz + (eyeZ - own.hcz) / h }, mouthY: y(mY), noseY: y(noseY), noseZ: hcz + (noseZ - own.hcz) / h, earX: earX / h, earY: y(earY), belly: rd.belly });
        X.round = { bot: rdBot, h: rd.h, join: rdBot + rdD.tj * rd.h, wide: rdBot + rdD.tb * rd.h };
      }
      def.extras.call(def, X);
    });

    // ---- one geometry
    var nv = 0, ni = 0;
    // bake(): how much open sky each corner of a part sees (creases, armpits and the soles of the feet see little), by feeling
    // outwards from it for the body, the arms, the legs and the floor; and how glossy the part is
    var limbs = [];
    if (rd) {
      [[0.1, ar.len * 0.55], [ar.len * 0.55, ar.len + handLen * 0.6]].forEach(function (d) { limbs.push([out([shx, shy - d[0], shz]), out([shx, shy - d[1], shz]), ar.r1 * 0.95]); });
      limbs.push([[hx, hipY - 0.02, 0], [hx, ya, 0], b.legR[1] * 0.95]);
    }
    function near(x, y, z) {
      var d = Math.min(bodyDist(x, y, z), y + 0.004), i, l, k, a, b, c, dx, dy, dz, sx, w; 
      for (i = 0; i < limbs.length; i++) { l = limbs[i]; a = l[0]; b = l[1]; for (k = -1; k <= 1; k += 2) { sx = x * k; dx = b[0] - a[0]; dy = b[1] - a[1]; dz = b[2] - a[2]; w = clamp(((sx - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / (dx * dx + dy * dy + dz * dz), 0, 1); c = Math.sqrt(Math.pow(sx - a[0] - dx * w, 2) + Math.pow(y - a[1] - dy * w, 2) + Math.pow(z - a[2] - dz * w, 2)) - l[2]; if (c < d) d = c; } }
      return d;
    }
    function bake(p, n, sf, o) {
      var i, a, x, y, z, occ, in0, q = [0, 0, 0], g = p.gloss === undefined ? 0.16 : p.gloss, S = [0.018, 0.05, 0.11], W = [0.28, 0.34, 0.38], k;
      for (i = 0; i < p.pos.length / 3; i++) {
        a = i * 3; x = p.pos[a]; y = p.pos[a + 1]; z = p.pos[a + 2]; sf[o + i * 2 + 1] = g; if (p.lit) { sf[o + i * 2] = 1; continue; }
        in0 = p.fix ? bodyDist(x, y, z) : 0; if (in0 < 0) { bodyNormal(x, y, z, q); x -= q[0] * in0; y -= q[1] * in0; z -= q[2] * in0; }       // the hidden end of a limb: as if it were on the surface
        for (occ = 0, k = 0; k < 3; k++) occ += W[k] * (1 - clamp(near(x + n[a] * S[k], y + n[a + 1] * S[k], z + n[a + 2] * S[k]) / S[k], 0, 1));
        sf[o + i * 2] = clamp(1 - occ * 1.05, 0, 1);
      }
    }
    parts.forEach(function (p) { nv += p.pos.length / 3; ni += p.idx.length; });
    var pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), si = new Uint16Array(nv * 4), sw = new Float32Array(nv * 4), ow = new Float32Array(nv), sf = new Float32Array(nv * 2);
    var idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni), vo = 0, io = 0, far = [];
    function size(a) { var lo = [9, 9, 9], hi = [-9, -9, -9], i, k; for (i = 0; i < a.length; i++) { k = i % 3; if (a[i] < lo[k]) lo[k] = a[i]; if (a[i] > hi[k]) hi[k] = a[i]; } return Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]); }
    parts.forEach(function (p) {
      var c = p.pos.length / 3, i, k;
      var pn = normals(p); if (p.fix) p.fix(pn, p.pos); pos.set(p.pos, vo * 3); nor.set(pn, vo * 3); uv.set(p.uv, vo * 2); if (rd) bake(p, pn, sf, vo * 2);
      for (i = 0; i < c; i++) {
        var s = p.skin[i], o = (vo + i) * 4;
        ow[vo + i] = p.ow === undefined ? 1 : p.ow;
        if (!s) { si[o] = p.bone === undefined ? BI.root : p.bone; sw[o] = 1; continue; }
        var pairs = []; for (k = 0; k < s.length; k += 2) if (s[k + 1] > 0.001) pairs.push([s[k], s[k + 1]]);
        pairs.sort(function (a, b) { return b[1] - a[1]; }); pairs.length = Math.min(4, pairs.length);
        var sum = pairs.reduce(function (t, q) { return t + q[1]; }, 0);
        pairs.forEach(function (q, k) { si[o + k] = q[0]; sw[o + k] = q[1] / sum; });
      }
      for (i = 0; i < p.idx.length; i++) idx[io + i] = p.idx[i] + vo;
      if (size(p.pos) > 0.026) for (i = 0; i < p.far.length; i++) far.push(p.far[i] + vo);       // from afar, buttons and glints are gone
      vo += c; io += p.idx.length;
    });
    var geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setAttribute('normal', new T.BufferAttribute(nor, 3)); geo.setAttribute('uv', new T.BufferAttribute(uv, 2));
    geo.setAttribute('skinIndex', new T.BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new T.BufferAttribute(sw, 4)); if (Fig.toon) geo.setAttribute('ow', new T.BufferAttribute(ow, 1)); else if (rd) geo.setAttribute('soft', new T.BufferAttribute(sf, 2)); geo.setIndex(new T.BufferAttribute(idx, 1));
    geo.boundingSphere = new T.Sphere(new T.Vector3(0, m.H * 0.5, 0), m.H * 0.85);
    geo.boundingBox = new T.Box3(new T.Vector3(-m.H * 0.6, -0.1, -m.H * 0.6), new T.Vector3(m.H * 0.6, m.H * 1.3, m.H * 0.6));

    var geoFar = new T.BufferGeometry(); Object.keys(geo.attributes).forEach(function (k) { geoFar.setAttribute(k, geo.attributes[k]); });
    geoFar.setIndex(new T.BufferAttribute(nv > 65535 ? new Uint32Array(far) : new Uint16Array(far), 1)); geoFar.boundingSphere = geo.boundingSphere; geoFar.boundingBox = geo.boundingBox;

    var tex = new T.CanvasTexture(A.canvas);
    tex.encoding = T.sRGBEncoding; tex.anisotropy = 4;
    var mat = Fig.toon ? new T.MeshToonMaterial({ map: tex, gradientMap: toonRamp() }) : soft({ map: tex, baked: !!rd, gloss: 0.12 });
    return { geo: geo, geoFar: geoFar, tex: tex, mat: mat, rest: rest, m: m, verts: nv, tris: ni / 3, trisFar: far.length / 3, atlas: A.canvas };
  }

  // ------------------------------------------------------------------ gait: how one character carries itself
  var GAIT = { cadence: 0.92, stride: 0.42, knee: 0.95, kneeLift: 0, bounce: 0, sway: 0.012, drop: 0.035, twist: 0.09, lean: 0.03,
    armSwing: 0.4, armOut: 0.1, elbow: 0.18, elbowSwing: 0.35, toe: 0.07, arms: 'swing', stoop: 0, neck: 0, chin: 0, runCad: 1,
    admire: 'gaze', smile: 0.45, headBob: 0.02, step: 1, lapel: [-0.5, -1.0, 0.3, 2.3] };   // lapel: [swing, twist, out, elbow] of the hand-on-lapel arm

  // ------------------------------------------------------------------ poses
  function newPose() { var p = { post: 1, ftL: {}, ftR: {} }; POSED.forEach(function (n) { p[n] = [0, 0, 0]; }); return p; }
  function resetPose(p, g) {
    POSED.forEach(function (n) { var a = p[n]; a[0] = a[1] = a[2] = 0; });
    p.px = p.py = p.pz = 0; p.ground = 1; p.seat = 0; p.browY = 0; p.browA = 0; p.smile = g.smile; p.open = 0; p.eye = 1; p.blink = 0; p.post = 1; p.ikL = p.ikR = null; p.feet = p.stay = p.high = 0;
  }
  // arm(): values are for the LEFT arm (ry < 0 turns the elbow's bend in towards the body, rz > 0 lifts it out); the right mirrors
  function arm(p, S, rx, ry, rz, el, hand) {
    var k = S === 'L' ? 1 : -1, a = p['arm' + S];
    a[0] = rx; a[1] = k * ry; a[2] = k * rz; p['fore' + S][0] = -el; if (hand !== undefined) p['hand' + S][0] = hand;
  }
  function hang(p, g, swL, swR, elbow, free) {       // the arms as this character carries them when nothing else is asked of them
    var st = free ? 'swing' : g.arms, o = g.armOut;
    arm(p, 'L', swL, 0, o, elbow + Math.max(0, -swL) * g.elbowSwing);
    arm(p, 'R', swR, 0, o, elbow + Math.max(0, -swR) * g.elbowSwing);
    if (st === 'pocket') { arm(p, 'L', -0.3 + swL * 0.1, -1.0, o + 0.1, 1.5); arm(p, 'R', -0.3 + swR * 0.1, -1.0, o + 0.1, 1.5); }
    else if (st === 'behind') { arm(p, 'L', 0.4 + swL * 0.08, -1.9, 0.12, 1.2); arm(p, 'R', 0.4 + swR * 0.08, -1.9, 0.12, 1.2); }
    else if (st === 'lapel') { var lp = g.lapel; arm(p, 'R', lp[0] + swR * 0.06, lp[1], lp[2], lp[3]); }
    if (g.arms === 'bag') arm(p, 'L', -0.1 + swL * 0.15, -0.35, o, 1.45);           // she never lets go of it, even running
  }
  // hand(): put a hand at a place on the character: [x, y, z] in metres as it stands at rest, moving with its chest. `out`
  // is which way the elbow points (default: out and down). w fades it in over whatever arm() asked for.
  function hand(p, S, at, w, out) { p['ik' + S] = { at: at, w: w === undefined ? 1 : w, out: out || [S === 'L' ? 1 : -1, -0.5, -0.1] }; }
  // at(): hand() for a round body, with the place given on the standard one (1.24 m tall, belly 0.375) and scaled to this one.
  // Useful places: chin (0.07, 0.89, 0.27), heart (0.05, 0.79, 0.33), side of the belly (0.2, 0.66, 0.36), hip (0.39, 0.6, 0.06)
  function at(p, f, S, x, y, z, w, out) {
    var kx = f.m.belly / 0.375, ky = f.m.H / 1.24, c = f.def.build.cut, q = [(S === 'L' ? x : -x) * kx, y * ky, z * kx]; if (c) { kx = c.rd.belly / 0.375; q = f.m.over([(S === 'L' ? x : -x) * kx, y * (c.bot + c.rd.h) / 1.24, z * kx]); }
    hand(p, S, q, w, out && [S === 'L' ? out[0] : -out[0], out[1], out[2]]);
  }
  // ---- feet that stand on the floor. A round body's pose says where each foot is, not how each leg is bent: foot() gives the ankle's place
  // (metres, the character's own space, y up from the floor), how far the toes point up (pitch) and out (yaw), and whether it carries any
  // weight; update() then bends the legs to get there (Figure.plant). hips = how high the hips are if the legs reach.
  function foot(p, S, x, y, z, pitch, yaw, held) { var q = p['ft' + S]; q.x = x; q.y = y; q.z = z; q.pitch = pitch; q.yaw = yaw; q.held = held; q.bow = 0; p.feet = 1; }
  // roll(): the ankle of a foot that is tipped over its heel (pitch > 0) or its toes (pitch < 0) while that edge stays put: [up, forward]
  var RL = [0, 0]; function roll(m, pitch) { var c = Math.cos(pitch), s = Math.sin(pitch), e = pitch > 0 ? m.heel : -m.toe * 0.92; RL[0] = m.ankleY * c + e * s; RL[1] = e * c - m.ankleY * s - e; return RL; }
  // The run's shape is a real one's: MotionKit's `runGame`, measured (radians; lengths in leg lengths) and drawn a little smaller for short legs.
  // RUN.arm, .el: the left upper arm against the chest (+ behind) and its elbow, twelve times a cycle from its foot coming down; .y, .z, .pitch: a
  // foot from leaving the floor (0) to landing (8): how much higher, how far from half way between (it trails, then whips through), how it tips
  var RUN = { arm: [1.01, 0.64, 0.23, -0.04, -0.25, -0.38, -0.38, 0.2, 0.79, 0.98, 1.05, 1.06], el: [1.39, 1.42, 1.48, 1.54, 1.6, 1.63, 1.64, 1.64, 1.64, 1.6, 1.49, 1.4],
    y: [0, 0.3, 0.4, 0.44, 0.36, 0.3, 0.28, 0.15, 0], z: [0, -0.36, -0.51, -0.5, -0.12, 0.23, 0.37, 0.27, 0], pitch: [-1, -1.31, -1.45, -1.57, -1.3, -0.4, 0.2, 0.3, 0.05] };
  // curve(): a smooth line through a table; u from 0 to 1, going round (loop) or from end to end
  function curve(T, u, loop) {
    var n = T.length, x = loop ? (u - Math.floor(u)) * n : clamp(u, 0, 1) * (n - 1), i = Math.floor(x), k = x - i, q = function (j) { return T[loop ? (j + n) % n : clamp(j, 0, n - 1)]; }, a = q(i - 1), b = q(i), c = q(i + 1), d = q(i + 2);
    return b + 0.5 * k * (c - a + k * (2 * a - 5 * b + 4 * c - d + k * (3 * (b - c) + d - a)));
  }
  // stride(): walking and running, for a round body. The ground a cycle covers follows from the speed (f.pace), and a foot on the floor moves back
  // exactly as fast as the body goes forward, so it never slides. u = how far each foot is through its cycle: heel down at 0, toes off at D
  function stride(p, t, g, f, run) {
    var m = f.m, U = (m.thighLen + m.shinLen) / 0.51, v = f.pace, L, D, front, w, i, TA = TAU * f.ph, c, s2, k;
    if (run) { L = 1.86 * Math.pow(v / 3.3, 0.55) * U; D = 0.28; front = 0.4; } else { L = 1.0 * g.step * Math.pow(v / 1.3, 0.55) * U; D = clamp(0.6 - 0.05 * (v - 1.3), 0.5, 0.64); front = 0.47; }
    f.ph += f.dt * v / L; if (f.ph > 1e4) f.ph -= 1e4; var a = f.ph * TAU, up = run ? 0.05 : 0.38, off = run ? 1.0 : 0.8, wide = run ? 0.55 : 0.78, liftK = clamp(v / (run ? 3.3 : 1.3), 0.35, 1.25);
    up *= Math.min(1, liftK); off *= Math.min(1, liftK);
    ['L', 'R'].forEach(function (S, i) {
      var u = f.ph + i * 0.5, x = (i ? -1 : 1) * m.hipX * wide, yaw = (i ? -1 : 1) * g.toe * (run ? 0.4 : 1), pitch, z, y, h, q; u -= Math.floor(u);
      if (u < D) {                                     // on the floor: down on the heel, flat, up on the toes
        h = u / D; pitch = h < 0.2 ? up * (1 - smooth(h / 0.2)) : h > 0.5 ? -off * Math.pow((h - 0.5) / 0.5, 1.7) : 0;
        q = roll(m, pitch); foot(p, S, x, q[0], L * D * front - L * u + q[1], pitch, yaw, 1); return;
      }
      h = (u - D) / (1 - D); q = roll(m, -off); var y0 = q[0], z0 = L * D * (front - 1) + q[1]; q = roll(m, up); var y1 = q[0], z1 = L * D * front + q[1], h2 = h * h, h3 = h2 * h, T = -L * (1 - D) * 0.5;
      z = (2 * h3 - 3 * h2 + 1) * z0 + (h3 - 2 * h2 + h) * T + (3 * h2 - 2 * h3) * z1 + (h3 - h2) * T;
      if (run) {                                       // the heel comes up behind, the knee drives through, the shin reaches out
        k = m.thighLen + m.shinLen; z = lerp(z0, z1, h) + curve(RUN.z, h) * 0.42 * k * liftK; y = lerp(y0, y1, smooth(h)) + curve(RUN.y, h) * 0.85 * k * liftK; pitch = curve(RUN.pitch, h) * Math.min(1, liftK);
        foot(p, S, x, y, z, pitch, yaw, 0); return;
      }
      k = Math.sin(PI * Math.pow(h, 0.8)) * 0.055; y = lerp(y0, y1, smooth(h)) + (k + g.bounce) * liftK * Math.sin(PI * h);
      pitch = lerp(-off - 0.15 * Math.sin(PI * Math.min(1, h * 1.6)), up, smooth((h - 0.12) / 0.75));
      foot(p, S, x, y, z, pitch, yaw, 0);
    });
    c = Math.cos(a); s2 = Math.cos(a - TAU * D / 2);       // c: which leg is in front; s2: which one the weight is on (+ the left)
    k = Math.cos(2 * (a - TAU * (run ? (D + 0.5) / 2 : D / 2)));      // up in the air between two steps of a run; over the standing leg of a walk
    p.high = m.hipY * (run ? 0.94 : 0.985) + (run ? 0.048 : 0.009 + g.bounce) * k * liftK;
    p.px = g.sway * s2 * (run ? 0.5 : 1); p.hips[1] = -g.twist * c * (run ? 1.7 : 1); p.hips[2] = g.drop * s2 * (run ? 0.8 : 1); p.hips[0] = run ? 0.21 + g.lean : 0.02 + g.lean * 0.6;
    p.spine[2] = -g.drop * s2 * 2; p.chest[2] = -g.drop * s2 * 0.9; p.spine[1] = g.twist * c * (run ? 2.2 : 0.9); p.chest[1] = g.twist * c * (run ? 3.4 : 1.5); p.spine[0] = run ? 0.08 : g.lean * 0.8;
    p.head[1] = -p.hips[1] - p.spine[1] - p.chest[1]; p.head[0] = (run ? -0.2 : -0.02) - g.lean * 0.6 + g.headBob * Math.cos(2 * a - 0.6); p.head[2] = g.drop * s2 * 0.35;
    // the arms go against the legs, a touch late, and the elbow folds on the way forward and opens on the way back. Running, the elbow is driven back
    // behind and the fist comes no higher than the chest
    if (run) ['L', 'R'].forEach(function (S, i) {
      var u = f.ph + i * 0.5, r = curve(RUN.arm, u, true), b = clamp((r + 0.38) / 1.44, 0, 1), A = clamp(g.armSwing * 2.3, 0.75, 1.1) * Math.pow(liftK, 0.7);
      arm(p, S, (r - 0.3) * A + 0.32, lerp(-0.5, -0.15, b), g.armOut + 0.08 + 0.16 * b, curve(RUN.el, u, true), 0.08 * (1 - 2 * b));
    });
    else {
      var A = g.armSwing * Math.pow(liftK, 0.7), la = Math.cos(a - 0.3), lb = Math.cos(a - 0.75), e = g.elbow, es = 0.3 + g.elbow * 0.5;
      arm(p, 'L', A * la - 0.08, -0.12, g.armOut, e + es * (0.5 - 0.5 * lb), 0.1 * lb); arm(p, 'R', -A * la - 0.08, -0.12, g.armOut, e + es * (0.5 + 0.5 * lb), -0.1 * lb);
    }
    if (g.arms === 'bag') arm(p, 'L', -0.1, -0.35, g.armOut, 1.45);
    if (run) { p.smile = 0; p.open = 0.3; p.browY = 0.5; }
  }
  // rest(): both feet flat under the hips and there they stay: the figure turns and drifts over them until one has to take a step (Figure.steps)
  function rest(p, f, wide, toe) { var m = f.m; p.stay = 1; p.high = m.hipY * 0.997; foot(p, 'L', m.hipX * wide, m.ankleY, 0, 0, toe, 1); foot(p, 'R', -m.hipX * wide, m.ankleY, 0, 0, -toe, 1); }
  // heels(): up on the toes (h > 0) or back on the heels (h < 0), both feet, in a standing pose
  function heels(p, f, h) { var q = roll(f.m, -h); ['ftL', 'ftR'].forEach(function (n) { p[n].pitch = -h; p[n].y = q[0]; }); p.high += q[0] - f.m.ankleY; }
  function legIK(p, S, m, dz, dy) {                    // put a foot dz forward and dy below its hip, flat
    var L1 = m.thighLen, L2 = m.shinLen, d = clamp(Math.sqrt(dz * dz + dy * dy), 0.05, L1 + L2 - 0.003);
    var kn = PI - Math.acos(clamp((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1)), th = -(Math.atan2(dz, dy) + Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1)));
    p['thigh' + S][0] = th; p['shin' + S][0] = kn; p['foot' + S][0] = -(th + kn);
  }
  function stand(p, t, g, f, calm) {                   // weight from foot to foot, breathing, a wandering look
    var w, k = calm === undefined ? 1 : calm;
    if (f.m.belly) {                                   // the weight goes over one leg for a while, then the other; that hip rides up, the shoulders lean back over it, the other knee gives
      w = dwell(t + f.seed * 40, 9 + f.seed * 5, 0.75) * 2 - 1; var b = Math.sin(t * 1.55 + f.seed * 5);
      rest(p, f, 1.0, g.toe + 0.04); p.px = 0.03 * w * k; p.hips[2] = 0.055 * w * k; p.spine[2] = -0.12 * w * k; p.head[2] = 0.03 * w * k; p.high -= 0.002 + 0.009 * k * Math.abs(w); p.hips[1] = 0.05 * w * k; p.chest[1] = -0.05 * w * k;
      p.ftL.bow = w < 0 ? 0.35 * -w * k : 0; p.ftR.bow = w > 0 ? 0.35 * w * k : 0;
      p.chest[0] = 0.028 * b; p.high += 0.0025 * b; p.head[1] = 0.42 * noise(t * 0.31 + f.seed * 20) * k; p.head[0] = 0.09 * noise(t * 0.37 + f.seed * 7) * k - 0.02 * b;
      hang(p, g, 0.05 * Math.sin(t * 0.9) - 0.05, 0.05 * Math.sin(t * 0.9 + 1) - 0.05, g.elbow + 0.02 * b); p.armL[2] += 0.02 * b; p.armR[2] -= 0.02 * b; return;
    }
    w = Math.sin(t * 0.55 + f.seed * 9);
    p.hips[2] = 0.035 * w * k; p.px = -0.014 * w * k; p.spine[2] = -0.03 * w * k;
    p.thighL[2] = p.thighR[2] = -0.035 * w * k; p.thighL[1] = g.toe; p.thighR[1] = -g.toe;
    p.thighL[0] = p.thighR[0] = -0.03; p.shinL[0] = p.shinR[0] = 0.06; p.footL[0] = p.footR[0] = -0.03;
    p.chest[0] = 0.016 * Math.sin(t * 1.5 + f.seed * 5);
    p.head[1] = 0.3 * noise(t * 0.23 + f.seed * 20) * k; p.head[0] = 0.05 * noise(t * 0.31 + f.seed * 7) * k;
    hang(p, g, 0.03 * Math.sin(t * 0.9), 0.03 * Math.sin(t * 0.9 + 1), g.elbow);
  }
  function locomote(p, t, g, run) {
    var cad = g.cadence * (run ? 1.5 * g.runCad : 1), ph = t * cad * TAU, s = Math.sin(ph), c = Math.cos(ph);
    var A = run ? clamp(g.stride * 1.75, 0.6, 0.95) : g.stride, kneeK = run ? 1.75 : g.knee, lift = run ? 0.32 + g.kneeLift : g.kneeLift;
    ['L', 'R'].forEach(function (S, i) {
      var a = ph + i * PI, sa = Math.sin(a), sw = Math.max(0, Math.cos(a + 0.35));        // sw: 0..1 through this leg's swing
      var th = -A * sa - lift * sw, kn = (run ? 0.22 : 0.05) + kneeK * Math.pow(sw, 1.3) + 0.14 * A * Math.max(0, Math.sin(a - 0.6));
      var ft = -0.3 * Math.pow(Math.max(0, sa), 2) + 0.5 * Math.pow(Math.max(0, -sa), 1.5) + 0.28 * sw;      // toes up to land, heel up to push off
      p['thigh' + S][0] = th; p['thigh' + S][1] = (i ? -1 : 1) * g.toe; p['shin' + S][0] = kn; p['foot' + S][0] = ft - th - kn;
    });
    p.hips[1] = -g.twist * s * (run ? 1.5 : 1); p.hips[2] = -g.drop * c;
    p.px = -g.sway * c * (run ? 0.6 : 1); p.py = run ? 0.06 * s * s + g.bounce : g.bounce * Math.max(0, Math.cos(2 * ph));
    p.spine[0] = run ? 0.2 + g.lean * 1.4 : g.lean; p.spine[2] = g.drop * c * 0.8;
    p.chest[1] = g.twist * s * (run ? 3.2 : 2); p.head[1] = -g.twist * s * (run ? 1.7 : 1);
    p.head[0] = (run ? -0.14 : 0) + g.headBob * Math.cos(2 * ph);
    var S = run ? Math.max(0.8, g.armSwing * 1.7) : g.armSwing;
    hang(p, g, S * s, -S * s, run ? 1.3 : g.elbow, run);
    if (run) { p.smile = 0; p.open = 0.25; p.browY = 0.5; }
  }

  var ANIM = Fig.ANIM = {};
  // something small to do now and then, so that nobody stands like a post: rub the back of the head, look at the shoes, pull the hem straight, have a
  // stretch. k: how far into it. Everybody does all of them, the player too, so none of it tells anybody apart
  var FIDGET = [
    function (p, t, f, k) { at(p, f, 'R', 0.2, 1.06 + 0.012 * Math.sin(t * 13), -0.12, k, [1, 0.2, 0]); p.head[0] += 0.16 * k; p.head[2] += 0.1 * k; },
    function (p, t, f, k) { p.head[0] += 0.42 * k; p.ftR.pitch += 0.3 * k * Math.max(0, Math.sin(t * 6)); p.spine[0] += 0.1 * k; },
    function (p, t, f, k) { at(p, f, 'L', 0.2, 0.5 - 0.02 * Math.sin(t * 7), 0.33, k, [1, 0, -0.3]); at(p, f, 'R', 0.2, 0.5 - 0.02 * Math.sin(t * 7), 0.33, k, [1, 0, -0.3]); p.head[0] += 0.3 * k; },
    function (p, t, f, k) { at(p, f, 'L', 0.38, 0.6, 0.05, k, [1, 0.25, -0.5]); at(p, f, 'R', 0.38, 0.6, 0.05, k, [1, 0.25, -0.5]); p.spine[0] -= 0.2 * k; p.chest[0] -= 0.1 * k; p.head[0] -= 0.1 * k; p.browY += 0.4 * k; }
  ];
  function fidget(p, t, f) {
    var T = 11 + f.seed * 6, x = (t + f.seed * 31) / T, n = Math.floor(x), k = (x - n) * T; if (k > 2.8) return; k = smooth(k / 0.6) * smooth((2.8 - k) / 0.7); if (k > 0.001) FIDGET[(n * 7 + Math.floor(f.seed * 50)) % FIDGET.length](p, t, f, k);
  }
  ANIM.idle = function (p, t, g, f) { stand(p, t, g, f); if (f.m.belly) fidget(p, t, f); };
  ANIM.walk = function (p, t, g, f) { if (f.m.belly) stride(p, t, g, f, false); else locomote(p, t, g, false); };
  ANIM.run = function (p, t, g, f) { if (f.m.belly) stride(p, t, g, f, true); else locomote(p, t, g, true); };
  ANIM.sneak = function (p, t, g, f) {                   // the tiptoe: bent low, knees high, hands up like paws, head darting
    var ph = t * 0.78 * TAU;
    ['L', 'R'].forEach(function (S, i) {
      var a = ph + i * PI, sa = Math.sin(a), sw = Math.max(0, Math.cos(a + 0.3)), th = -(0.62 + 0.38 * sa) - 0.45 * sw, kn = 1.05 + 0.75 * Math.pow(sw, 1.2);
      p['thigh' + S][0] = th; p['shin' + S][0] = kn; p['foot' + S][0] = 0.45 * sw + 0.3 * Math.max(0, -sa) - th - kn - 0.05; p['thigh' + S][1] = (i ? -1 : 1) * 0.12;
      arm(p, S, -0.55 + 0.1 * sa, -0.35, 0.3, 1.95, 0.9);
    });
    p.spine[0] = 0.42; p.neck[0] = -0.2; p.head[0] = -0.2; p.head[1] = 0.55 * dwell(t + 0.4, 2.6, 0.55) * 2 - 0.55;
    p.hips[1] = -0.08 * Math.sin(ph); p.px = -0.02 * Math.cos(ph);
    if (f.m.belly) { at(p, f, 'L', 0.17, 0.82 + 0.015 * Math.sin(ph), 0.33, 1, [1, -0.3, 0]); at(p, f, 'R', 0.17, 0.82 - 0.015 * Math.sin(ph), 0.33, 1, [1, -0.3, 0]); }
    if (f.m.belly) {                                   // long, slow steps, toes down first, each knee lifted high
      var m = f.m, L = 0.86, D = 0.62; f.pace = 0.62; f.ph += f.dt * f.pace / L; ph = f.ph * TAU;
      ['L', 'R'].forEach(function (S, i) {
        var u = f.ph + i * 0.5, h, q, x = (i ? -1 : 1) * m.hipX * 0.9, y; u -= Math.floor(u);
        if (u < D) { h = u / D; h = h < 0.2 ? -0.5 * (1 - smooth(h / 0.2)) : -0.75 * smooth((h - 0.55) / 0.45); q = roll(m, h); foot(p, S, x, q[0], L * D * 0.55 - L * u + q[1], h, (i ? -1 : 1) * 0.1, 1); return; }
        h = (u - D) / (1 - D); q = roll(m, lerp(-0.75, -0.5, h)); y = q[0] + 0.15 * Math.sin(PI * h); foot(p, S, x, y, lerp(L * D * -0.45, L * D * 0.55, smooth(h)) + q[1], lerp(-0.75, -0.5, h) + 0.45 * Math.sin(PI * h), (i ? -1 : 1) * 0.1, 0);
      });
      p.high = m.hipY * 0.84 + 0.012 * Math.cos(2 * ph); p.hips[0] = 0.24; p.hips[1] = -0.12 * Math.cos(ph); p.px = 0.03 * Math.cos(ph - TAU * D / 2); p.spine[0] = 0.5; p.head[0] = -0.42; p.neck[0] = 0;
    }
    p.post = 0.3; p.browA = 0.28; p.browY = -0.3; p.smile = 0.1; p.eye = 0.85;
  };
  ANIM.reach = function (p, t, g, f) {                // up on tiptoe, one hand working high, the other steadying
    stand(p, t, g, f, 0.25);
    var w = Math.sin(t * 5.5);
    if (f.m.belly) {
      at(p, f, 'R', 0.27 + 0.03 * Math.cos(t * 2.7), 1.17 + 0.03 * w, 0.2, 1, [1, -0.4, 0]); at(p, f, 'L', 0.3, 1.0, 0.32, 1, [1, -0.8, 0]);
      heels(p, f, 0.62); p.spine[0] = -0.1; p.head[0] = -0.22; p.head[1] = -0.08; p.browA = 0.2; p.smile = 0.15; p.eye = 0.85; return;
    }
    arm(p, 'R', -2.55 + 0.05 * w, 0, 0.12, 0.22 + 0.16 * w, 0.2 * w); arm(p, 'L', -1.95, 0, 0.22, 0.55);
    p.footL[0] += 0.62; p.footR[0] += 0.62; p.spine[0] = -0.06; p.neck[0] = -0.2; p.head[0] = -0.3; p.head[1] = -0.08;
    p.post = 0.2; p.browY = 0.4; p.smile = 0.05;
  };
  ANIM.arrest = function (p, t, g, f) {               // a guard has somebody: a step in, one hand out to their collar with a tug, the other fist on the hip
    stand(p, t, g, f, 0.15);
    var a = f.life - f.since, k = smooth(a / 0.2), u = clamp((a - 0.18) / 0.34, 0, 1), tug = Math.sin(u * PI) * (1 - 0.3 * u);
    p.spine[0] = 0.17 * k - 0.12 * tug; p.chest[1] = 0.3 * k - 0.16 * tug; p.head[1] = -0.24 * k; p.head[0] = -0.08 + 0.1 * tug; p.browA = 0.3; p.browY = -0.2; p.eye = 0.9; p.smile = -0.3; p.post = 0.3;
    if (f.m.belly) { at(p, f, 'R', 0.07, 0.9 + 0.03 * tug, lerp(0.3, 0.6, k) - 0.1 * tug, 1, [1, -0.7, 0]); at(p, f, 'L', 0.385, 0.6, 0.1, 1, [1, 0.25, -0.5]); return; }
    arm(p, 'R', -1.5 * k, 0, 0.02, 0.2 + 0.5 * tug); arm(p, 'L', 0.2, -1.55, 0.72, 1.7);
  };
  ANIM.kneel = function (p, t, g, f) {                // down on one knee, working on the floor
    var m = f.m, w = Math.sin(t * 5), c = Math.cos(t * 5);
    if (m.belly) {                                    // one knee down, the other foot flat in front
      var h = m.thighLen * 0.97 + 0.05, back = -m.shinLen * 0.93;
      foot(p, 'L', m.hipX * 1.25, m.ankleY, m.thighLen * 0.95, 0, 0.12, 1); foot(p, 'R', -m.hipX * 1.05, m.toe * 0.92 * Math.sin(1.15) + m.ankleY * Math.cos(1.15), back, -1.15, -0.05, 0); p.high = h; p.ftL.bow = 0.25;
      p.spine[0] = 0.26; p.chest[0] = 0.16; p.head[0] = 0.16 + 0.08 * noise(t * 0.5);
      at(p, f, 'L', 0.24 + 0.02 * c, 0.52 + 0.02 * w, 0.5); at(p, f, 'R', 0.1 - 0.09 * c, 0.6 - 0.05 * w, 0.54);
      p.post = 0.2; p.browA = 0.15; p.smile = 0.1; return;
    }
    p.ground = 0; p.seat = m.thighLen + 0.05;
    p.thighR[0] = 0.12; p.shinR[0] = 1.5; p.footR[0] = 1.15;
    legIK(p, 'L', m, m.thighLen * 0.72, p.seat - m.ankleY);
    p.spine[0] = 0.42; p.chest[0] = 0.2; p.neck[0] = 0.1; p.head[0] = 0.1 + 0.12 * noise(t * 0.5);
    arm(p, 'L', -0.7 + 0.1 * w, -0.3, 0.1 + 0.07 * c, 0.5); arm(p, 'R', -0.85 - 0.1 * w, -0.3, 0.1 - 0.07 * c, 0.4);
    p.post = 0.2; p.browA = 0.15; p.smile = 0.1;
  };
  ANIM.sit = function (p, t, g, f) {                  // on a bench 45 cm high
    var m = f.m;
    if (m.belly) {                                    // the ball rests on the seat and the feet swing clear of the floor
      p.ground = 0; p.seat = 0.45 + 0.09 * m.H / 1.24 - 0.012; var kick = Math.sin(t * 2.2 + f.seed * 9);
      p.thighL[0] = -1.28 - 0.05 * kick; p.thighR[0] = -1.28 + 0.05 * kick; p.shinL[0] = 0.75 + 0.22 * kick; p.shinR[0] = 0.75 - 0.22 * kick; p.footL[0] = p.footR[0] = 0.15;
      p.thighL[1] = 0.16; p.thighR[1] = -0.16; if (f.def.build.skirt) { p.thighL[0] = p.thighR[0] = -0.42; p.shinL[0] = 0.3 + 0.15 * kick; p.shinR[0] = 0.3 - 0.15 * kick; }      // a skirt hangs over the edge of the seat
      p.pz = 0.06; p.spine[0] = 0.02; p.chest[0] = 0.016 * Math.sin(t * 1.5);
      p.head[1] = 0.4 * noise(t * 0.25 + f.seed * 20); p.head[0] = 0.06 * noise(t * 0.3);
      at(p, f, 'L', 0.27, 0.56, 0.3); at(p, f, 'R', 0.27, 0.56, 0.3); p.post = 0.4; return;
    }
    p.ground = 0; p.seat = 0.54;
    legIK(p, 'L', m, m.thighLen * 0.96, p.seat - m.ankleY); legIK(p, 'R', m, m.thighLen * 0.96, p.seat - m.ankleY);
    p.thighL[1] = 0.1; p.thighR[1] = -0.1;
    p.spine[0] = 0.07; p.chest[0] = 0.016 * Math.sin(t * 1.5);
    p.head[1] = 0.35 * noise(t * 0.25 + f.seed * 20); p.head[0] = 0.06 * noise(t * 0.3);
    arm(p, 'L', -0.62, -0.25, 0.1, 0.72); arm(p, 'R', -0.62, -0.25, 0.1, 0.72);
    if (g.arms === 'bag') arm(p, 'L', -0.5, -0.5, 0.1, 1.3);
    p.post = 0.6;
  };
  ANIM.caught = function (p, t, g, f) {               // hands up, knees knocking
    stand(p, t, g, f, 0);
    var q = Math.sin(t * 34) * 0.012;
    arm(p, 'L', -0.25, 0, 2.5 + q * 3, 0.55); arm(p, 'R', -0.25, 0, 2.5 - q * 3, 0.55);
    p.thighL[0] = -0.3; p.thighR[0] = -0.3; p.shinL[0] = 0.6 + q * 6; p.shinR[0] = 0.6 - q * 6; p.footL[0] = -0.3; p.footR[0] = -0.3;
    p.thighL[2] = -0.14; p.thighR[2] = 0.14; p.thighL[1] = -0.2; p.thighR[1] = 0.2;
    if (f.m.belly) { at(p, f, 'L', 0.42, 1.13 + q * 2, 0.1, 1, [1, -1, 0]); at(p, f, 'R', 0.42, 1.13 - q * 2, 0.1, 1, [1, -1, 0]); p.high = f.m.hipY * 0.955; p.ftL.bow = -0.55 + q * 9; p.ftR.bow = -0.55 - q * 9; }       // knock-kneed
    p.px = q * 0.5; p.spine[0] = -0.05; p.head[1] = 0.5 * Math.sin(t * 3.1); p.head[0] = -0.05;
    p.post = 0.3; p.browY = 1.2; p.browA = -0.3; p.open = 1; p.eye = 1.3; p.smile = -0.6;
  };
  ANIM.cheer = function (p, t, g, f) {                // got away with it
    stand(p, t, g, f, 0);
    var ph = t * 5.2, h = Math.abs(Math.sin(ph)), low = 1 - h, w = Math.sin(ph);
    p.py = 0.15 * h * h; p.hips[1] = 0.45 * Math.sin(t * 2.6);
    p.thighL[0] = p.thighR[0] = -0.5 * low; p.shinL[0] = p.shinR[0] = 0.95 * low; p.footL[0] = p.footR[0] = -0.45 * low + 0.6 * h;
    if (f.m.belly) { p.high -= 0.075 * low * low; heels(p, f, 0.75 * h); p.ftL.y += p.py; p.ftR.y += p.py; p.ftL.bow = p.ftR.bow = 0.5 * low; }
    arm(p, 'L', -0.2, 0, 2.3 + 0.35 * w, 0.6 - 0.45 * w); arm(p, 'R', -0.2, 0, 2.3 - 0.35 * w, 0.6 + 0.45 * w);
    p.spine[0] = -0.1 + 0.1 * low; p.head[0] = -0.2; p.head[2] = 0.12 * w;
    p.post = 0.2; p.browY = 0.9; p.smile = 1; p.open = 0.75;
  };
  // admire: what each character does in front of a painting. A thief can do it too, to pass for one of the crowd.
  var ADMIRE = {
    gaze: function (p, t) { p.head[0] = -0.1; },
    sketch: function (p, t) {                         // a pad on the left arm, quick strokes with the right, eyes up and down
      var up = dwell(t, 3.2, 0.5), w = Math.sin(t * 9);
      arm(p, 'L', -0.45, -0.75, 0.1, 1.5); arm(p, 'R', -0.55 + 0.05 * w, -0.85 + 0.12 * Math.cos(t * 9), 0.16, 1.55 + 0.08 * w, 0.2 * w);
      p.head[0] = lerp(0.42, -0.14, up); p.head[1] = lerp(0.14, 0, up); p.browA = 0.12; p.smile = 0.2;
    },
    snap: function (p, t) {                           // camera held at his belly: frames the shot looking down, clicks, beams up at the result
      var k = dwell(t, 4.4, 0.55), click = Math.max(0, Math.sin(t * TAU / 4.4 * 2)) * (1 - k);
      arm(p, 'L', -0.35 - 0.05 * k, -0.6, 0.3, 1.2 + 0.08 * k + 0.03 * click); arm(p, 'R', -0.35 - 0.05 * k, -0.6, 0.3, 1.2 + 0.08 * k + 0.03 * click);
      p.spine[0] = lerp(0.1, -0.1, k); p.neck[0] = 0.12 * (1 - k); p.head[0] = lerp(0.4, -0.1, k); p.smile = lerp(0.3, 1, k); p.browY = 0.6 * k; p.eye = lerp(0.8, 1, k);
    },
    peer: function (p, t) {                           // nose almost on the canvas, a hand at her glasses
      var k = dwell(t, 5, 0.6);
      p.spine[0] = 0.3 * k; p.neck[0] = 0.22 * k; p.head[0] = -0.3 * k; p.head[2] = 0.1 * Math.sin(t * 0.7);
      arm(p, 'R', lerp(-0.2, -1.15, k), -0.7, 0.18, lerp(0.6, 2.25, k)); p.eye = lerp(1, 0.6, k); p.browA = 0.15 * k; p.smile = 0.3;
    },
    phone: function (p, t) {                          // on his phone; glances up now and then, unimpressed
      var up = dwell(t + 1, 6, 0.8), w = Math.sin(t * 7);
      arm(p, 'R', -0.42, -0.9, 0.12, 1.75, 0.08 * w); arm(p, 'L', -0.2, -0.95, 0.18, 1.12);
      p.head[0] = lerp(0.5, -0.08, up); p.neck[0] = 0.12 * (1 - up); p.browY = lerp(-0.4, 0.3, up); p.smile = 0.05;
    },
    chin: function (p, t) {                           // one arm folded, fingers at her chin, head tipping one way then the other
      var k = dwell(t, 7, 0.7) * 2 - 1;
      arm(p, 'L', -0.15, -1.35, 0.12, 1.55); arm(p, 'R', -0.5, -1.0, 0.1, 2.4);
      p.head[2] = 0.16 * k; p.head[0] = -0.12; p.spine[0] = -0.05; p.browY = 0.5 + 0.4 * Math.max(0, k); p.browA = 0.14; p.smile = -0.25; p.eye = 0.8;
    },
    map: function (p, t) {                            // map held out in both hands; down at the map, up at the wall, round the room
      var up = dwell(t, 5.5, 0.55), lost = Math.sin(t * 0.9) * up;
      arm(p, 'L', -0.62, -0.42, 0.14, 1.2); arm(p, 'R', -0.62, -0.42, 0.14, 1.2);
      p.head[0] = lerp(0.45, -0.1, up); p.head[1] = 0.5 * lost; p.browY = 0.5 * up; p.browA = -0.12 * up; p.smile = 0.15;
    },
    twirl: function (p, t) {                          // weight on one leg, a fist on the hip, the other hand at his moustache
      var w = Math.sin(t * 4);
      arm(p, 'L', 0.2, -1.55, 0.72, 1.7); arm(p, 'R', -0.75 + 0.04 * w, -1.0, 0.12, 2.35 + 0.06 * Math.cos(t * 4), 0.3 * w);
      p.hips[2] = 0.09; p.spine[2] = -0.1; p.px = -0.03; p.thighL[2] = p.thighR[2] = -0.09; p.thighR[0] = -0.16; p.shinR[0] = 0.3; p.footR[0] = 0.1;
      p.head[2] = -0.12; p.head[0] = -0.16; p.browY = 0.8; p.smile = 0.8;
    },
    frame: function (p, t) {                          // arms straight out, thumbs making a frame, one eye shut
      var k = dwell(t, 6, 0.65), w = Math.sin(t * 0.8);
      arm(p, 'L', lerp(-0.3, -1.42, k), -0.2, 0.06 + 0.05 * w * k, lerp(0.6, 0.3, k), -0.9 * k); arm(p, 'R', lerp(-0.3, -1.42, k), -0.2, 0.06 - 0.05 * w * k, lerp(0.6, 0.3, k), -0.9 * k);
      p.spine[0] = -0.08 * k; p.head[2] = 0.14 * k; p.winkL = k; p.browA = 0.2 * k; p.smile = 0.3;
    },
    rock: function (p, t) {                           // hands behind his back, rocking heel to toe, a slow look left and right
      var r = Math.sin(t * 1.3);
      p.footL[0] += 0.16 * Math.max(0, r) - 0.1 * Math.max(0, -r); p.footR[0] = p.footL[0]; p.pz = 0.02 * r;
      arm(p, 'L', 0.4, -1.9, 0.12, 1.2); arm(p, 'R', 0.4, -1.9, 0.12, 1.2);
      p.head[1] = 0.6 * Math.sin(t * 0.45); p.head[0] = -0.06; p.spine[0] = -0.06; p.browA = 0.18; p.browY = -0.2; p.smile = -0.3;
    },
    cap: function (p, t) {                            // pushes the cap back up, snaps to attention, peeks round, and it slides again
      var k = dwell(t, 4.2, 0.6);
      arm(p, 'R', lerp(-0.1, -1.6, k), -0.5, 0.25, lerp(0.3, 2.3, k)); arm(p, 'L', 0, 0, 0.06, 0.05);
      p.spine[0] = -0.08; p.head[0] = lerp(0.05, -0.25, k); p.head[1] = 0.45 * Math.sin(t * 1.1) * (1 - k); p.browY = 0.8 * k; p.smile = 0.7;
    },
    // ---- the round cast's (cast.js): arms are placed by where the hands go, since they have a belly to get round
    lean: function (p, t, g, f) {                     // bends in close, freezes, straightens up very slowly
      var k = dwell(t, 6, 0.6); p.spine[0] = 0.5 * k; p.head[0] = -0.28 * k; p.head[2] = 0.12 * Math.sin(t * 0.8) * k; p.eye = lerp(1, 0.7, k); p.browA = 0.2 * k;
      at(p, f, 'L', 0.24, 0.62, 0.32, k); at(p, f, 'R', 0.24, 0.62, 0.32, k); p.smile = 0.5;
    },
    heart: function (p, t, g, f) {                    // a hand on her heart, then the other arm sweeps out for the high note
      var k = dwell(t, 7, 0.55), v = Math.sin(t * 13) * k; at(p, f, 'R', 0.05, 0.79, 0.335, 1, [1, -0.6, 0]);
      at(p, f, 'L', lerp(0.3, 0.5, k), lerp(0.55, 1.0, k), lerp(0.25, 0.28, k), 1, [0.6, -1, 0]); p.head[0] = lerp(-0.05, -0.28, k); p.chest[0] -= 0.12 * k; p.open = 0.8 * k + 0.05 * v; p.browY = 0.9 * k; p.blink = 0.85 * smooth((k - 0.6) / 0.3); p.smile = 0.7;
    },
    point: function (p, t, g, f) {                    // points here, points there, chin up, explaining
      var a = dwell(t, 4.6, 0.6), w = Math.sin(t * 7) * 0.012; at(p, f, 'R', lerp(0.5, 0.3, a), lerp(0.98, 0.93, a) + w, lerp(0.24, 0.38, a), 1, [1, -0.8, 0]); at(p, f, 'L', 0.2, 0.67, -0.33);
      p.head[1] = lerp(-0.3, 0.12, a); p.head[0] = -0.12; p.browY = 0.5 + 0.4 * Math.sin(t * 1.9); p.open = 0.28 + 0.25 * Math.sin(t * 8.5) * Math.sin(t * 2.3); p.smile = 0.4;
    },
    hips: function (p, t, g, f) {                     // hands on hips, head one way, then the other
      var k = dwell(t, 6.4, 0.7) * 2 - 1; at(p, f, 'L', 0.385, 0.6, 0.1, 1, [1, 0.25, -0.5]); at(p, f, 'R', 0.385, 0.6, 0.1, 1, [1, 0.25, -0.5]);
      p.head[2] = 0.16 * k; p.head[0] = -0.08; p.spine[2] = -0.05 * k; p.hips[2] = 0.06 * k; p.px = 0.03 * k; p.ftL.bow = Math.max(0, -k) * 0.35; p.ftR.bow = Math.max(0, k) * 0.35; p.browY = 0.4; p.smile = 0.8;
    },
    nod: function (p, t, g, f) {                      // eyes shut, nodding to something only he can hear, a finger on one earphone
      var b = Math.sin(t * 6.2); p.head[0] = 0.02 + 0.13 * b; p.py = 0; p.high -= 0.012 * Math.max(0, b);
      at(p, f, 'R', 0.29, 1.03, 0.05, 1, [1, -0.6, 0.2]); at(p, f, 'L', 0.33, 0.6 + 0.03 * b, 0.24); p.head[2] = 0.08 * Math.sin(t * 3.1); p.blink = dwell(t, 5, 0.7) * 0.95; p.smile = 0.8;
    },
    heels: function (p, t, g, f) {                    // hands behind him, rocking heel to toe, unconvinced
      var r = Math.sin(t * 1.3); heels(p, f, 0.2 * r); p.pz = 0.03 * r; p.spine[0] = -0.06 + 0.05 * r;
      at(p, f, 'L', 0.17, 0.68, -0.34, 1, [1, 0, -0.3]); at(p, f, 'R', 0.17, 0.66, -0.34, 1, [1, 0, -0.3]); p.head[0] = -0.1; p.head[2] = 0.1 * Math.sin(t * 0.6); p.browA = 0.05; p.browY = 0.15; p.smile = 0.3;
    },
    tilt: function (p, t, g, f) {                     // hand to her chin, head right over on one side
      var k = dwell(t, 5.4, 0.7) * 2 - 1; at(p, f, 'R', 0.085, 0.885, 0.285, 1, [1, -0.7, 0]); at(p, f, 'L', 0.17, 0.68, 0.36, 1, [1, -0.4, 0]); p.head[2] = -0.2 * k; p.head[0] = -0.05; p.browY = 0.6; p.browA = -0.1; p.smile = 0.35;
    },
    bow: function (p, t, g, f) {                      // still, hands folded; then a small, exact bow
      var k = clamp(Math.sin(t * 0.9) * 4 - 2.6, 0, 1); k = smooth(k); at(p, f, 'L', 0.16, 0.67, 0.355, 1, [1, -0.4, 0]); at(p, f, 'R', 0.16, 0.655, 0.365, 1, [1, -0.4, 0]);
      p.spine[0] = 0.55 * k; p.chest[0] += 0.3 * k; p.head[0] = 0.25 * k - 0.05; p.head[1] *= 0.3; p.blink = k; p.smile = 0.4;
    },
    goal: function (p, t, g, f) {                     // arms folded on his belly ... and then both in the air
      var k = dwell(t, 6, 0.75), b = Math.abs(Math.sin(t * 7)) * k; at(p, f, 'L', lerp(0.18, 0.44, k), lerp(0.68, 1.15, k) + 0.02 * b, lerp(0.36, 0.06, k), 1, [1, -1, 0]); at(p, f, 'R', lerp(0.18, 0.44, k), lerp(0.68, 1.15, k) + 0.02 * b, lerp(0.36, 0.06, k), 1, [1, -1, 0]);
      p.py = 0.05 * b; p.head[0] = -0.14 * k; p.browY = k; p.open = 0.9 * k; p.smile = 0.8;
    },
    squint: function (p, t, g, f) {                   // nose nearly on the canvas, a hand at her glasses, counting
      var k = dwell(t, 6, 0.7), c = Math.sin(t * 3.4); p.spine[0] = 0.5 * k; p.head[0] = -0.3 * k; p.head[1] = 0.12 * c * k; at(p, f, 'R', lerp(0.3, 0.17, k), lerp(0.6, 1.02, k), lerp(0.28, 0.24, k), 1, [1, -0.6, 0.1]); p.eye = lerp(1, 0.62, k); p.browA = 0.15 * k; p.smile = 0.3;
    },
    belt: function (p, t, g, f) {                     // on watch: feet planted, thumbs in his belt, a slow look from side to side
      var k = Math.sin(t * 0.55), s = clamp(k * 1.8, -1, 1); at(p, f, 'L', 0.25, 0.575, 0.325, 1, [1, 0, -0.2]); at(p, f, 'R', 0.25, 0.575, 0.325, 1, [1, 0, -0.2]);
      p.hips[2] = p.spine[2] = 0; p.px = 0; p.head[1] = 0.75 * s; p.chest[1] = 0.12 * s; p.head[0] = -0.03; p.spine[0] = -0.06; p.browA = 0.2; p.browY = -0.25; p.eye = 0.8; p.smile = -0.35;
    },
    tiptoe: function (p, t, g, f) {                   // up on her toes, a hand over her eyes, looking round over everyone's heads
      var k = dwell(t, 5, 0.65); heels(p, f, 0.6 * k); at(p, f, 'R', 0.15, 1.085, 0.225, k, [1, 0, 0]); at(p, f, 'L', 0.385, 0.6, 0.1, 1, [1, 0.25, -0.5]);
      p.head[1] = 0.6 * Math.sin(t * 1.25) * k; p.head[0] = -0.08 * k; p.browY = 0.7 * k; p.eye = lerp(1, 0.85, k); p.smile = 0.2;
    }
  };
  ANIM.admire = function (p, t, g, f) { stand(p, t, g, f, 0.35); (ADMIRE[g.admire] || ADMIRE.gaze)(p, t, g, f); };

  // a sketchbook held against the belly (js/gear.js), quick strokes, eyes up at the picture and down again
  ANIM.sketch = function (p, t, g, f) {
    stand(p, t, g, f, 0.2); if (!f.m.belly) { ADMIRE.sketch(p, t); return; }
    var up = dwell(t, 2.4, 0.4), w = Math.sin(t * 13), z = f.def.build.round.belly * f.def.build.round.depth + 0.14, y = 0.72;
    at(p, f, 'L', 0.13, y - 0.1, z + 0.02); at(p, f, 'R', 0.09 + 0.03 * w, y - 0.01 + 0.02 * Math.cos(t * 9), z);
    p.head[0] = lerp(0.3, -0.1, up); p.browA = 0.14; p.smile = 0.2; p.post = 0.2;
  };

  Fig.ANIMS = ['idle', 'admire', 'walk', 'run', 'sneak', 'reach', 'kneel', 'sit', 'caught', 'cheer'];

  // ------------------------------------------------------------------ a figure in the world
  var E = new T.Euler(), Q = new T.Quaternion(), QA = new T.Quaternion(), QB = new T.Quaternion(), QC = new T.Quaternion(), V = new T.Vector3(), VA = new T.Vector3(), VB = new T.Vector3();

  function Figure(def, opts) {
    opts = opts || {};
    var tp = Fig.template(def), self = this, rest = tp.rest;
    this.def = def; this.m = tp.m; this.template = tp; this.height = tp.m.H;
    this.g = {}; Object.keys(GAIT).forEach(function (k) { self.g[k] = def.gait && def.gait[k] !== undefined ? def.gait[k] : GAIT[k]; });
    this.seed = opts.seed === undefined ? Math.random() : opts.seed;
    this.bones = {};
    var list = BONES.map(function (n) { var bn = new T.Bone(); bn.name = n; self.bones[n] = bn; return bn; });
    BONES.forEach(function (n) {
      var p = PARENT[n], r = rest[n], bn = self.bones[n];
      if (!p) { bn.position.set(r[0], r[1], r[2]); return; }
      bn.position.set(r[0] - rest[p][0], r[1] - rest[p][1], r[2] - rest[p][2]); self.bones[p].add(bn);
    });
    this.bones.root.updateMatrixWorld(true);
    // the bones are not in the scene: they are worked out in the figure's own space, in update() and only then, so a
    // figure that is not posed this frame (far away, or out of sight) costs nothing but its place
    this.skeleton = new T.Skeleton(list); this.skeleton.fresh = true;
    var sk = this.skeleton, work = sk.update; sk.update = function () { if (sk.fresh) { sk.fresh = false; work.call(sk); } };
    this.mesh = new T.SkinnedMesh(tp.geo, tp.mat); this.mesh.bindMode = T.DetachedBindMode; this.mesh.bind(this.skeleton, new T.Matrix4());
    this.mesh.castShadow = true; this.mesh.boundingSphere = tp.geo.boundingSphere.clone();
    this.root = new T.Group(); this.root.add(this.mesh);
    if (Fig.toon && opts.outline !== false) { this.ink = new T.SkinnedMesh(tp.geo, inkMaterial()); this.ink.bindMode = T.DetachedBindMode; this.ink.bind(this.skeleton, this.mesh.bindMatrix); this.ink.boundingSphere = tp.geo.boundingSphere.clone(); this.root.add(this.ink); }
    this.off = { thigh: new T.Vector3(tp.m.hipX, 0, 0), shin: new T.Vector3(0, -tp.m.thighLen, 0), foot: new T.Vector3(0, -tp.m.shinLen, 0) };
    this.browRest = this.bones.browL.position.y;
    this.pose = newPose(); this.q = POSED.map(function () { return new T.Quaternion(); }); this.qFrom = POSED.map(function () { return new T.Quaternion(); }); this.qTo = POSED.map(function () { return new T.Quaternion(); });
    this.s = {}; this.sFrom = {}; SCAL.forEach(function (k) { self.s[k] = self.sFrom[k] = 0; });
    this.anim = opts.anim || 'idle'; this.t = this.seed * 10; this.life = this.seed * 10; this.rate = 1; this.fade = 0; this.fadeT = 0; this.blinkAt = this.life + 1 + this.seed * 3;
    this.ph = this.seed; this.pace = 0; this.dt = 0; this.hipsAt = tp.m.hipY; this.hipsFrom = tp.m.hipY; this.move = { x: 0, z: 0, yaw: 0, v: 0, a: 0, w: 0, on: false };
    this.ft = [0, 1].map(function (i) { return { x: (i ? -1 : 1) * tp.m.hipX, y: tp.m.ankleY, z: 0, pitch: 0, yaw: 0, held: 1, bow: 0 }; }); this.ftFrom = [{}, {}]; this.down = [null, null];
    this.dangles = Object.keys(tp.m.dangles).map(function (n) {
      return { bone: self.bones[n], len: tp.m.dangles[n], ax: 0, az: 0, ox: 0, oz: 0, last: new T.Vector3(), vel: new T.Vector3(), acc: new T.Vector3(), init: false };
    });
    var st = 4 * tp.m.thighLen * 2 * Math.sin(this.g.stride) * 0.92;       // ground covered by one full cycle (two steps)
    this.walkSpeed = st * this.g.cadence;
    if (tp.m.belly) this.walkSpeed = 1.3;               // a round body's stride fits itself to the speed: these are only what a rate of 1 means
    this.runSpeed = tp.m.belly ? 3.3 : 4 * tp.m.thighLen * 2 * Math.sin(clamp(this.g.stride * 1.75, 0.6, 0.95)) * 1.05 * this.g.cadence * 1.5 * this.g.runCad;
    this.update(0);
  }
  Figure.prototype.play = function (name, fade) {
    if (name === this.anim || !ANIM[name]) return this;
    for (var i = 0; i < POSED.length; i++) this.qFrom[i].copy(this.q[i]);
    var self = this; SCAL.forEach(function (k) { self.sFrom[k] = self.s[k]; }); this.hipsFrom = this.hipsAt;
    for (i = 0; i < 2; i++) for (var n in this.ft[i]) this.ftFrom[i][n] = this.ft[i][n];
    this.anim = name; this.since = this.life; this.fade = fade === undefined ? 0.3 : fade; this.fadeT = 0;
    return this;
  };
  // two bones to a point: turns the shoulder and the elbow so the wrist lands where hand() asked (or as near as the arm is long)
  var IA = new T.Vector3(), IB = new T.Vector3(), IC = new T.Vector3(), ID = new T.Vector3(), IE = new T.Vector3(), IQ = new T.Quaternion(), IR = new T.Quaternion();
  Figure.prototype.solve = function (o, S) {
    var r = this.template.rest, sh = r['arm' + S], el = r['fore' + S], wr = r['hand' + S], ia = POSED.indexOf('arm' + S), jf = POSED.indexOf('fore' + S);
    IA.set(el[0] - sh[0], el[1] - sh[1], el[2] - sh[2]); IB.set(wr[0] - el[0], wr[1] - el[1], wr[2] - el[2]);
    var L1 = IA.length(), L2 = IB.length(); IA.divideScalar(L1); IB.divideScalar(L2);
    IC.set(o.at[0] - sh[0], o.at[1] - sh[1], o.at[2] - sh[2]); var d = clamp(IC.length(), Math.abs(L1 - L2) + 0.01, L1 + L2 - 0.004); IC.normalize();
    ID.set(o.out[0], o.out[1], o.out[2]); ID.addScaledVector(IC, -ID.dot(IC)).normalize();
    var c = (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), sn = Math.sqrt(Math.max(0, 1 - c * c));
    IE.copy(IC).multiplyScalar(c).addScaledVector(ID, sn);                                      // which way the upper arm points
    IQ.setFromUnitVectors(IA, IE);
    IC.multiplyScalar(d).addScaledVector(IE, -L1).normalize();                                 // and the forearm
    IR.copy(IQ).invert(); IC.applyQuaternion(IR); IR.setFromUnitVectors(IB, IC);
    this.qTo[ia].slerp(IQ, o.w); this.qTo[jf].slerp(IR, o.w);
  };
  // ---- the legs of a round body
  // feel(): how it is being moved about, from its place in the world: speed, change of speed and turning, which it leans into
  Figure.prototype.feel = function (dt) {
    if (dt <= 0) return; var q = this.move, r = this.root, x = r.position.x, z = r.position.z, yaw = r.rotation.y, dx = x - q.x, dz = z - q.z, w = yaw - q.yaw, v; w -= TAU * Math.round(w / TAU); q.x = x; q.z = z; q.yaw = yaw;
    if (!q.on || dx * dx + dz * dz > 0.36) { q.on = true; q.v = q.a = q.w = 0; return; }
    v = (dx * Math.sin(yaw) + dz * Math.cos(yaw)) / dt; var k = 1 - Math.exp(-dt * 14), was = q.v; q.v += (v - q.v) * k; q.a += (clamp((q.v - was) / dt, -12, 12) - q.a) * (1 - Math.exp(-dt * 10)); q.w += (clamp(w / dt, -5, 5) - q.w) * (1 - Math.exp(-dt * 8));
  };
  // steps(): the feet of somebody standing stay where they are on the floor while the body turns or is pushed, until one is too far
  // from where it belongs; then it takes a step there, one foot at a time. This is also how a walk ends: on the feet as they were
  Figure.prototype.steps = function (dt, p) {
    var r = this.root, X = r.position.x, Z = r.position.z, A = r.rotation.y, c = Math.cos(A), sn = Math.sin(A), i, d, q, far = 0, most = 0, busy = false, e, t, w = [];
    for (i = 0; i < 2; i++) {
      q = p[i ? 'ftR' : 'ftL']; w[i] = [X + q.x * c + q.z * sn, Z - q.x * sn + q.z * c, A + q.yaw]; d = this.down[i];
      if (!d) { e = this.ft[i]; d = this.down[i] = { x: X + e.x * c + e.z * sn, z: Z - e.x * sn + e.z * c, a: A + e.yaw, k: 1, new: 1 }; if (!this.move.on) { d.x = w[i][0]; d.z = w[i][1]; d.a = w[i][2]; } }
      t = d.a - w[i][2]; t -= TAU * Math.round(t / TAU); e = Math.sqrt((d.x - w[i][0]) * (d.x - w[i][0]) + (d.z - w[i][1]) * (d.z - w[i][1])); if (e > 0.75) { d.x = w[i][0]; d.z = w[i][1]; d.a = w[i][2]; d.k = 1; e = t = 0; }
      d.turn = t; if (d.k < 1) busy = true; e = e / 0.11 + Math.abs(t) / 0.42; if (e > most) { most = e; far = i; }
    }
    if (!busy && most > (this.down[far].new ? 0.3 : 1)) { d = this.down[far]; d.new = 0; d.k = 0; d.x0 = d.x; d.z0 = d.z; d.t0 = d.turn; d.hurry = 1; }
    for (i = 0; i < 2; i++) {
      q = p[i ? 'ftR' : 'ftL']; d = this.down[i]; e = 0;
      // (the further behind the feet are, the quicker the step, while it is under way too: somebody stepping in quickly went down into the splits)
      if (d.k < 1) { d.hurry = Math.max(d.hurry, clamp(most * 0.8, 1, 4)); d.k = Math.min(1, d.k + dt / 0.3 * d.hurry); t = smooth(d.k); d.x = lerp(d.x0, w[i][0], t); d.z = lerp(d.z0, w[i][1], t); d.a = w[i][2] + d.t0 * (1 - t); e = Math.sin(PI * d.k); }
      t = d.a - A; t -= TAU * Math.round(t / TAU); q.x = (d.x - X) * c - (d.z - Z) * sn; q.z = (d.x - X) * sn + (d.z - Z) * c; q.yaw = clamp(t, -1.3, 1.3); q.y += 0.05 * e; q.pitch -= 0.3 * e * (1 - d.k); p.high -= 0.008 * e;
    }
  };
  // reach(): hips no higher than the legs that carry them are long, easing into the limit
  Figure.prototype.reach = function (at, qh) {
    var i, q, m = this.m, L = (m.thighLen + m.shinLen) * 0.997, y, d; for (i = 0; i < 2; i++) { q = this.ft[i]; if (!q.held) continue; VA.set((i ? -1 : 1) * m.hipX, 0, 0).applyQuaternion(qh); d = L * L - Math.pow(q.x - at.x - VA.x, 2) - Math.pow(q.z - at.z - VA.z, 2); y = q.y + Math.sqrt(Math.max(0.01, d)) - VA.y; d = clamp(0.5 + (at.y - y) / 0.016, 0, 1); at.y = lerp(at.y, y, d) - 0.004 * d * (1 - d) * 4; }
  };
  // leg(i): bend thigh, knee and ankle so that foot i is where this.ft[i] says, the knee over the toes (bow: turned out from there)
  var XA = new T.Vector3(1, 0, 0), YA = new T.Vector3(0, 1, 0), ZA = new T.Vector3(0, 0, 1);
  Figure.prototype.leg = function (i, at, qh) {
    var m = this.m, q = this.ft[i], L1 = m.thighLen, L2 = m.shinLen, o = 11 + i * 3, bn = this.bones, S = i ? 'R' : 'L', d, z, y, A, B, tz;
    QA.copy(qh).invert(); VA.set(q.x, q.y, q.z).sub(at).applyQuaternion(QA); VA.x -= (i ? -1 : 1) * m.hipX;
    tz = Math.atan2(VA.x, -VA.y); y = Math.sqrt(VA.x * VA.x + VA.y * VA.y); z = VA.z; d = clamp(Math.sqrt(y * y + z * z), Math.abs(L1 - L2) + 0.02, L1 + L2 - 0.0015);
    A = Math.atan2(z, y); B = Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));
    this.q[o].setFromAxisAngle(ZA, tz).multiply(QB.setFromAxisAngle(XA, -A)).multiply(QB.setFromAxisAngle(YA, q.yaw * 0.7 + (i ? -1 : 1) * q.bow)).multiply(QB.setFromAxisAngle(XA, -B));
    this.q[o + 1].setFromAxisAngle(XA, PI - Math.acos(clamp((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1)));
    QC.copy(qh).multiply(this.q[o]).multiply(this.q[o + 1]).invert(); this.q[o + 2].copy(QC).multiply(QB.setFromAxisAngle(YA, q.yaw)).multiply(QB.setFromAxisAngle(XA, -q.pitch));
    bn['thigh' + S].quaternion.copy(this.q[o]); bn['shin' + S].quaternion.copy(this.q[o + 1]); bn['foot' + S].quaternion.copy(this.q[o + 2]);
  };
  Figure.prototype.update = function (dt) {
    dt = Math.min(dt, 0.1);
    var p = this.pose, g = this.g, self = this, i, name, a, k = 1, s = this.s, bn = this.bones;
    this.t += dt * this.rate; this.life += dt;
    resetPose(p, g); p.winkL = 0; this.dt = dt; if (this.m.belly) { this.pace = this.anim === 'run' ? this.runSpeed * this.rate : this.walkSpeed * this.rate; this.feel(dt); }
    ANIM[this.anim](p, this.t, g, this);
    p.spine[0] += g.stoop * p.post; p.neck[0] += g.neck * p.post; p.head[0] += g.chin * p.post;
    var m = this.m;
    // a round body is one ball: it bends at the waist only so far (stiff: 0 bends as posed, 1 not at all), or it creases
    if (p.feet && m.belly) { p.hips[0] += clamp(this.move.a * 0.03, -0.13, 0.17); p.hips[2] -= clamp(this.move.w * this.move.v * 0.028, -0.16, 0.16); p.head[2] += clamp(this.move.w * this.move.v * 0.014, -0.08, 0.08); if (p.stay) p.head[1] += clamp(this.move.w * 0.12, -0.4, 0.4); }       // into a start, back from a stop, into a turn
    if (m.stiff) { k = 1 - m.stiff; p.spine[0] *= k; p.spine[2] *= k; p.chest[0] *= k; p.chest[2] *= k; k = 1; }
    // arms that rest leaning out round a belly (armTilt, armHang): the poses are written for arms that hang straight
    // down, so as an arm lifts clear of hanging the lean is taken back out and the bend built into its elbow straightened,
    // and a raised arm points where the pose says instead of that much further over
    // armClear: with no neck the head sits between the shoulders, so an arm raised above them keeps at least this much
    // lean away from it
    if (m.armTilt || m.armHang || m.armClear) for (i = 0; i < 2; i++) {
      var side = i ? -1 : 1, ua = p[i ? 'armR' : 'armL'], fa = p[i ? 'foreR' : 'foreL'], rz = side * ua[2];
      var th = Math.acos(clamp(Math.cos(rz) * Math.cos(ua[0]), -1, 1)), lift = smooth(th - 0.3);            // th: how far the arm is from hanging
      if (m.armClear && Math.sin(rz) < Math.sin(m.armClear)) rz = lerp(rz, Math.cos(rz) >= 0 ? m.armClear : PI - m.armClear, smooth((th - 1.7) / 0.8));
      ua[2] = side * (rz - m.armTilt * lift); fa[2] += side * (m.armTilt - m.armHang) * lift;
    }
    if (this.fade > 0) { this.fadeT += dt; k = smooth(this.fadeT / this.fade); if (k >= 1) this.fade = 0; }
    for (i = 0; i < POSED.length; i++) {
      name = POSED[i]; a = p[name]; E.set(a[0], a[1], a[2], ORDER[name] || 'XYZ'); Q.setFromEuler(E);
      this.qTo[i].copy(Q);
    }
    if (p.ikL) this.solve(p.ikL, 'L'); if (p.ikR) this.solve(p.ikR, 'R');
    for (i = 0; i < POSED.length; i++) {
      Q.copy(this.qTo[i]); if (k < 1) Q.copy(QA.copy(this.qFrom[i]).slerp(Q, k));
      this.q[i].copy(Q); bn[POSED[i]].quaternion.copy(Q);
    }
    SCAL.forEach(function (n) { s[n] = k < 1 ? lerp(self.sFrom[n], p[n], k) : p[n]; });

    var low = 1e9, qh = this.q[0], high;
    if (p.feet) {                                       // the feet are where the pose wants them (or still where they stood): the legs bend to reach them
      if (p.stay) this.steps(dt, p); else this.down[0] = this.down[1] = null;
      for (i = 0; i < 2; i++) { a = p[i ? 'ftR' : 'ftL']; o = this.ft[i]; for (name in a) o[name] = k < 1 && name !== 'held' ? lerp(this.ftFrom[i][name], a[name], k) : a[name]; }
      high = k < 1 ? lerp(this.hipsFrom, p.high, k) : p.high; if (dt > 0 || this.hipsAt) this.hipsAt = high; V.set(s.px, high + s.py, s.pz); this.reach(V, qh);
      this.hipsAt = V.y - s.py; for (i = 0; i < 2; i++) this.leg(i, V, qh); bn.hips.position.copy(V);
    } else {                                            // stand the lowest heel or toe on the floor
    this.down[0] = this.down[1] = null;
    for (i = 0; i < 2; i++) {
      var o = 11 + i * 3, sg = i ? -1 : 1;
      QA.copy(qh).multiply(this.q[o]); QB.copy(QA).multiply(this.q[o + 1]); QC.copy(QB).multiply(this.q[o + 2]);
      V.copy(this.off.thigh); V.x *= sg; V.applyQuaternion(qh);
      V.add(VA.copy(this.off.shin).applyQuaternion(QA)).add(VA.copy(this.off.foot).applyQuaternion(QB)); a = this.ft[i]; a.x = V.x; a.y = V.y; a.z = V.z; a.held = 0; a.bow = 0;
      low = Math.min(low, V.y + VA.set(0, -this.m.ankleY, -this.m.heel).applyQuaternion(QC).y, V.y + VB.set(0, -this.m.ankleY, this.m.toe).applyQuaternion(QC).y); VA.set(0, 0, 1).applyQuaternion(QC); a.pitch = Math.asin(clamp(VA.y, -1, 1)); a.yaw = Math.atan2(VA.x, VA.z);
    }
    high = lerp(p.seat, -low, p.ground); if (k < 1) high = lerp(this.hipsFrom, high, k); this.hipsAt = high;
    bn.hips.position.set(s.px, high + s.py, s.pz); for (i = 0; i < 2; i++) { a = this.ft[i]; a.x += s.px; a.y += high + s.py; a.z += s.pz; }
    }

    // face
    if (this.life > this.blinkAt + 0.14) this.blinkAt = this.life + 1.8 + Math.random() * 3.5;
    var bl = Math.max(s.blink, this.life > this.blinkAt ? Math.sin((this.life - this.blinkAt) / 0.14 * PI) : 0), ex = lerp(1, s.eye, 0.5);
    bn.eyeL.scale.set(ex, Math.max(0.07, s.eye * (1 - Math.max(bl, p.winkL))), 1); bn.eyeR.scale.set(ex, Math.max(0.07, s.eye * (1 - bl)), 1);
    bn.browL.position.y = bn.browR.position.y = this.browRest + s.browY * 0.011;
    bn.browL.rotation.z = s.browA; bn.browR.rotation.z = -s.browA;
    var arc = s.open > 0.6 ? 0.001 : 1;
    bn.mouth.scale.set((1 - 0.4 * s.open) * arc, Math.max(0.1, Math.abs(s.smile)) * arc, arc); bn.mouth.rotation.z = s.smile < 0 ? PI : 0;
    bn.mouthO.scale.setScalar(Math.max(0.001, s.open));

    // hanging things: plumb, and swung by how their hook is thrown about
    bn.root.updateMatrixWorld(true); this.skeleton.fresh = true;
    if (this.dangles.length && dt > 0) {
      this.root.updateWorldMatrix(true, false);
      this.root.getWorldQuaternion(QA);
      this.dangles.forEach(function (d) {
        V.setFromMatrixPosition(d.bone.matrixWorld).applyMatrix4(self.root.matrixWorld);
        if (!d.init) { d.last.copy(V); d.init = true; }
        VA.copy(V).sub(d.last).divideScalar(dt); VB.copy(VA).sub(d.vel).divideScalar(dt); d.vel.copy(VA); d.last.copy(V);
        d.acc.lerp(VB.clampLength(0, 40), 0.3);
        VB.copy(d.acc).applyQuaternion(QB.copy(QA).invert());
        var w2 = 9.8 / d.len * 2.2;
        d.ox += (-w2 * d.ax - 5 * d.ox + VB.z / d.len) * dt; d.ax = clamp(d.ax + d.ox * dt, -1, 1);
        d.oz += (-w2 * d.az - 5 * d.oz - VB.x / d.len) * dt; d.az = clamp(d.az + d.oz * dt, -1, 1);
        QB.setFromRotationMatrix(d.bone.parent.matrixWorld);
        d.bone.quaternion.copy(QB.invert()).multiply(QC.setFromEuler(E.set(d.ax, 0, d.az, 'XYZ'))); d.bone.updateMatrixWorld(true);
      });
    }
    return this;
  };
  // its own copies of the shared materials, for one that is drawn differently from the rest (the player fades up close)
  Figure.prototype.own = function () { this.mesh.material = copyOf(this.mesh.material); return this; };
  // far(true): the same figure from far fewer triangles, for one that is small on the screen
  Figure.prototype.far = function (on) { var g = on ? this.template.geoFar : this.template.geo; if (this.mesh.geometry !== g) { this.mesh.geometry = g; if (this.ink) this.ink.geometry = g; } return this; };
  Figure.prototype.dispose = function () { this.skeleton.dispose(); if (this.root.parent) this.root.parent.remove(this.root); };

  Fig.create = function (def, opts) { return new Figure(def, opts); };
  Fig.heightOf = function (def) { return Fig.template(def).m.H; };
})();
