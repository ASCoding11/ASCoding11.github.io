/*
 * Road Rascals: drawing (window.RHView). It reads the course and the players from core.js and never changes them.
 *
 * Everything that repeats (ground strips, vehicles, logs, trees, coins) is drawn with instancing: one Batch per model,
 * so the number of draw calls depends on how many different things are on screen, not how many. `still` batches are
 * refilled only when the rows on screen change; `live` ones (vehicles, logs, lights) every frame. Rows behind you are
 * dropped, so row 500 costs the same as row 5. Row r is at z = -r.
 */
(function () {
  'use strict';
  var T = window.THREE, R = window.RHCore, M = window.RHModels, CAST = window.RHCast, PI = Math.PI;
  var BACK = 9, AHEAD = 25, FAR = 21;
  function hex(c) { return new T.Color(c); }
  var WHITE = [1, 1, 1];
  function rgb(c) { var k = hex(c); return [k.r, k.g, k.b]; }
  function lerp(a, b, k) { return a + (b - a) * k; }

  // One material for everything solid. `aux` holds two numbers per point: how much of the instance's own colour it takes
  // (so a car's paint changes but not its windows) and how much it glows.
  function solidMat(o, lift) {      // lift: { value } of light it gives off all over, for players in the dark
    var m = new T.MeshLambertMaterial(Object.assign({ vertexColors: true }, o));
    if (lift) m.customProgramCacheKey = function () { return 'lift'; };
    m.onBeforeCompile = function (s) {
      if (lift) s.uniforms.lift = lift;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aux; varying float vGlow;')
        .replace('#include <color_vertex>', T.ShaderChunk.color_vertex.replace(/vColor(\.\w+)? \*= instanceColor(\.\w+)?;/, 'vColor.rgb *= mix(vec3(1.0), instanceColor.rgb, aux.x);') + '\nvGlow = aux.y;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGlow;' + (lift ? ' uniform float lift;' : ''))
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vColor.rgb * ' + (lift ? 'max(vGlow * 0.75, lift);' : 'vGlow * 0.75;'));
    };
    return m;
  }

  function Batch(scene, geo, mat, cap, o) { this.scene = scene; this.geo = geo; this.mat = mat; this.o = o || {}; this.n = 0; this.make(cap || 16); }
  Batch.prototype.make = function (cap) {
    var old = this.m, m = new T.InstancedMesh(this.geo, this.mat, cap); this.cap = cap;
    m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(cap * 3).fill(1), 3); m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    if (this.o.extra) { var g = this.geo.clone(); this.ex = new T.InstancedBufferAttribute(new Float32Array(cap * 4), 4); if (old) this.ex.array.set(old.geometry.attributes.ex.array); g.setAttribute('ex', this.ex); m.geometry = g; }
    m.frustumCulled = false; m.castShadow = !!this.o.cast; m.receiveShadow = this.o.recv !== false; if (this.o.order) m.renderOrder = this.o.order;
    if (old) { m.instanceMatrix.array.set(old.instanceMatrix.array); m.instanceColor.array.set(old.instanceColor.array); this.scene.remove(old); old.dispose(); }
    this.m = m; this.scene.add(m);
  };
  Batch.prototype.add = function (x, y, z, ry, sx, sy, sz, c) {
    if (this.n >= this.cap) this.make(this.cap * 2);
    var a = this.m.instanceMatrix.array, i = this.n * 16, s = Math.sin(ry || 0), k = Math.cos(ry || 0), cc = c || WHITE, j = this.n * 3, ca = this.m.instanceColor.array;
    if (sx == null) sx = 1; if (sy == null) sy = sx; if (sz == null) sz = sx;
    a[i] = k * sx; a[i + 1] = 0; a[i + 2] = -s * sx; a[i + 3] = 0; a[i + 4] = 0; a[i + 5] = sy; a[i + 6] = 0; a[i + 7] = 0; a[i + 8] = s * sz; a[i + 9] = 0; a[i + 10] = k * sz; a[i + 11] = 0; a[i + 12] = x; a[i + 13] = y; a[i + 14] = z; a[i + 15] = 1;
    ca[j] = cc[0]; ca[j + 1] = cc[1]; ca[j + 2] = cc[2];
    return this.n++;
  };
  Batch.prototype.done = function () { this.m.count = this.n; this.m.visible = this.n > 0; this.m.instanceMatrix.needsUpdate = true; this.m.instanceColor.needsUpdate = true; if (this.ex) this.ex.needsUpdate = true; };

  function View(canvas) {
    var self = this;
    this.canvas = canvas;
    this.gl = new T.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' });
    this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(28, 1, 1, 120);
    this.scene.fog = new T.Fog(0xffffff, 20, 50); this.scene.background = new T.Color(0xbfe8f2);
    this.sun = new T.DirectionalLight(0xffffff, 0.8); this.fill = new T.HemisphereLight(0xffffff, 0x888888, 0.5);
    this.scene.add(this.sun, this.sun.target, this.fill);
    this.mat = solidMat(); this.lift = { value: 0 }; this.whoMat = solidMat(null, this.lift); this.ghostMat = solidMat({ transparent: true, opacity: 0.42, depthWrite: true });
    this.time = { value: 0 }; this.waterMat = this.makeWater();
    this.glowMat = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 1, blending: T.AdditiveBlending, depthWrite: false, fog: false });
    this.shadeMat = new T.MeshBasicMaterial({ color: 0x1b1730, transparent: true, opacity: 0.26, depthWrite: false });
    this.still = {}; this.live = {}; this.geos = {}; this.actors = []; this.markers = [];
    this.pal = null; this.lo = 1e9; this.hi = -1; this.fx = ''; this.shake = 0; this.at = { x: 0, z: 0, y: 0 }; this.beat = 0;
    this.high = true; this.reduced = false;
    this.parts = []; this.sweeper = new T.Group();
    var a = new T.Mesh(M.mesh(M.SWEEP), this.mat), br = new T.Mesh(M.mesh(M.BRUSH), this.mat); a.castShadow = br.castShadow = true; a.position.z = 0.35; br.position.set(0, 0.42, 0.05); this.brush = br;
    this.sweeper.add(a, br); this.sweeper.visible = false; this.scene.add(this.sweeper);
    this.parcelGeo = M.mesh(M.BITS.gem); this.cubeGeo = M.mesh([M.b(0.9, 0.9, 0.9, 0, 0, 0, '#bfe9ff')]); this.iceMat = new T.MeshLambertMaterial({ color: 0xbfe9ff, transparent: true, opacity: 0.55 });
    this.setQuality(true);
    window.addEventListener('resize', function () { self.size(); }); this.size();
  }
  var P = View.prototype;

  P.makeWater = function () {
    var m = new T.MeshLambertMaterial({ color: 0xffffff }), time = this.time;
    m.onBeforeCompile = function (s) {
      s.uniforms.uT = time;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 ex; varying vec4 vEx; varying vec2 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvEx = ex; vec4 wq = instanceMatrix * vec4(position, 1.0); vP = wq.xz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vEx; varying vec2 vP; uniform float uT;\nfloat h2(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }')
        // ex: flow speed, kind (0 water, 1 open space), and nothing else yet. Blocky ripples drift with the current.
        .replace('#include <color_fragment>', '#include <color_fragment>\n{ vec2 q = vec2(vP.x - vEx.x * uT, vP.y);\n if (vEx.y < 0.5) { vec2 c = floor(q * vec2(1.6, 5.0)); float n = h2(c); float on = step(0.86, n); float w = fract(q.x * 1.6); on *= step(0.12, w) * step(w, 0.45 + n * 0.5); float g = h2(floor(q * vec2(0.8, 2.5)) + 7.0); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.88, step(0.7, g)); diffuseColor.rgb += on * (0.16 + 0.05 * sin(uT * 3.0 + n * 40.0)); }\n else { vec2 c = floor(vP * 5.0); float n = h2(c); vec2 f = fract(vP * 5.0) - 0.5; float d = step(max(abs(f.x), abs(f.y)), 0.1 + 0.16 * h2(c + 3.0)); diffuseColor.rgb += d * step(0.93, n) * (0.55 + 0.45 * sin(uT * 2.0 + n * 90.0)) * vec3(0.9, 0.85, 1.2) * 1.6; diffuseColor.rgb += vec3(0.10, 0.03, 0.16) * smoothstep(0.4, 1.0, h2(floor(vP * 0.5)) ); } }');
    };
    return m;
  };

  P.setQuality = function (high) {
    this.high = high; this.gl.setPixelRatio(Math.min(window.devicePixelRatio || 1, high ? 2 : 1.25));
    var s = this.sun, on = high; this.gl.shadowMap.enabled = true; this.gl.shadowMap.type = T.PCFSoftShadowMap;
    if (s.castShadow !== on) { s.castShadow = on; }
    s.shadow.mapSize.set(2048, 2048); s.shadow.bias = -0.0008; s.shadow.normalBias = 0.03; this.size();
  };
  P.size = function () {
    var w = this.canvas.clientWidth || window.innerWidth, h = this.canvas.clientHeight || window.innerHeight, a = w / h, tan = Math.tan(14 * PI / 180);
    this.gl.setSize(w, h, false); this.cam.aspect = a;
    this.dist = Math.max(18.5, Math.min(38, 4.5 / (tan * a))); this.portrait = a < 1;
    this.cam.updateProjectionMatrix();
    var c = this.sun.shadow.camera, half = Math.min(17, tan * this.dist * a + 5); c.left = -half; c.right = half; c.top = 17; c.bottom = -12; c.near = 1; c.far = 60; c.updateProjectionMatrix();
  };

  P.geo = function (key, list) { return this.geos[key] || (this.geos[key] = M.mesh(typeof list === 'function' ? list() : list)); };
  P.S = function (key, list, o) { return this.still[key] || (this.still[key] = new Batch(this.scene, this.geo(key, list), (o && o.mat) || this.mat, 16, o || { cast: true })); };
  P.D = function (key, list, o) { return this.live[key] || (this.live[key] = new Batch(this.scene, this.geo(key, list), (o && o.mat) || this.mat, 16, o || { cast: true })); };

  // The colours of a world, changed by the character's effect.
  P.palette = function (w) {
    var k = w + this.fx, c = this.pals || (this.pals = {}); if (c[k]) return c[k];
    var s = M.WORLDS[w], o = {}, night = this.fx === 'night' || this.fx === 'spooky', sp = this.fx === 'spooky';
    ['sky', 'a', 'a2', 'out', 'edge', 'road', 'water', 'deep', 'sun', 'fill', 'low'].forEach(function (n) { o[n] = hex(s[n]); });
    o.si = s.si; o.fi = s.fi; o.dark = s.dark;
    if (night && !s.dark || sp) {
      var sky = hex(sp ? '#4a2560' : '#1d2a55'), t = hex(sp ? '#8a5bb8' : '#6d86d6');
      ['a', 'a2', 'out', 'edge', 'road', 'water', 'deep'].forEach(function (n) { o[n].lerp(t, 0.36).multiplyScalar(sp ? 0.74 : 0.82); });
      o.sky = sky; o.sun = hex(sp ? '#ffb36b' : '#b9c6ff'); o.fill = hex(sp ? '#b58cff' : '#8fa0ec'); o.si = 0.5; o.fi = 0.48; o.dark = 1;
    }
    if (this.fx === 'rain') { o.sky.lerp(hex('#8796a8'), 0.6); o.si *= 0.6; o.fi *= 1.12; }
    o.A = [o.a.r, o.a.g, o.a.b]; o.A2 = [o.a2.r, o.a2.g, o.a2.b]; o.E = [o.edge.r, o.edge.g, o.edge.b]; o.RD = [o.road.r, o.road.g, o.road.b]; o.WT = [o.water.r, o.water.g, o.water.b]; o.DP = [o.deep.r, o.deep.g, o.deep.b];
    o.paint = s.paint.map(rgb);
    return (c[k] = o);
  };

  P.setCourse = function (C, fx) { this.C = C; if (fx !== undefined && fx !== this.fx) { this.fx = fx || ''; this.canvas.style.filter = this.fx === 'mono' ? 'grayscale(1) contrast(1.12) sepia(.18)' : ''; } this.lo = 1e9; this.hi = -1; this.parts.length = 0; this.pal = null; this.blooms = []; };
  P.setMarkers = function (list) {
    var self = this; this.markers.forEach(function (m) { self.scene.remove(m.g); m.tex.dispose(); m.g.children[0].material.dispose(); });
    this.markers = list.map(function (q) {
      var c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 512; c.height = 128;
      x.font = '900 62px Overpass, Arial, sans-serif'; var tw = Math.min(480, x.measureText(q.label).width + 56); x.fillStyle = q.color; x.beginPath(); x.roundRect(512 - tw, 14, tw, 100, 22); x.fill(); x.lineWidth = 7; x.strokeStyle = '#fff'; x.beginPath(); x.roundRect(512 - tw + 8, 22, tw - 16, 84, 15); x.stroke();
      x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(q.label, 512 - tw / 2, 68, tw - 40);
      var tex = new T.CanvasTexture(c), g = new T.Group(), s = new T.Mesh(new T.PlaneGeometry(3.4, 0.85), new T.MeshBasicMaterial({ map: tex, transparent: true, fog: false })); s.position.set(-8.3, 0.75, 0.1); s.rotation.set(-0.5, 0.1, 0);
      g.add(s); g.position.z = -q.row; self.scene.add(g); return { g: g, tex: tex, row: q.row, c: rgb(q.color) };
    });
  };

  P.laneY = function (l, x, t, p) {
    switch (l.k) { case 'road': case 'light': case 'belt': case 'ice': return -0.06; case 'rail': return -0.02; case 'water': return 0.1; case 'pads': return 0.06; case 'float': return 0.07 - R.floatAt(l, Math.round(x), t).y * 0.4; default: return p && p.sink ? -p.sink * 0.42 : 0; }
  };

  // Everything on the rows from lo to hi that doesn't move.
  P.fillStill = function (lo, hi) {
    var k, r, l, i, x, C = this.C, self = this, prev, pal, y, rn, w, z, next;
    for (k in this.still) this.still[k].n = 0;
    for (r = lo; r <= hi; r++) {
      l = C.lane(r); w = r < 0 ? C.lane(0).w : l.w; pal = this.palette(w); z = -r; prev = r > 0 ? C.lane(r - 1) : null; next = C.lane(r + 1);
      var shade = (r & 1) ? pal.A : pal.A2, flat = { recv: true };
      if (l.k === 'grass' || l.k === 'sand') this.S('g.grass', M.GROUND.grass, flat).add(0, 0, z, 0, 1, 1, 1, shade);
      else if (l.k === 'road' || l.k === 'light') { this.S('g.road', M.GROUND.road, flat).add(0, 0, z, 0, 1, 1, 1, pal.RD); if (next.k === 'road' || next.k === 'light') this.S('g.dash', M.GROUND.dash, flat).add(0, 0, z); }
      else if (l.k === 'rail') this.S('g.rail', M.GROUND.rail, flat).add(0, 0, z, 0, 1, 1, 1, [lerp(pal.A[0], 0.75, 0.5), lerp(pal.A[1], 0.72, 0.5), lerp(pal.A[2], 0.72, 0.5)]);
      else if (l.k === 'ice') { this.S('g.ice', M.GROUND.ice, flat).add(0, 0, z, 0, 1, 1, 1, shade); for (i = 0; i < 13; i++) if (!l.i[i] && !l.b[i]) this.S('snowtile', M.BITS.snowtile, flat).add(i - 6, 0.02, z); }
      else if (l.k === 'belt') this.S('g.belt', M.GROUND.belt, flat).add(0, 0, z);
      else { var b = this.S('g.water', function () { return [M.b(64, 0.2, 1.001, 0, -0.42, 0, '#ffffff', { r: 0.002 })]; }, { mat: this.waterMat, extra: 1 }); i = b.add(0, 0, z, 0, 1, 1, 1, l.k === 'water' && (r & 1) ? pal.DP : pal.WT); b.ex.array.set([l.k === 'water' ? l.dir * l.v * 0.8 : 0.12, w === 4 ? 1 : 0, 0, 0], i * 4); }
      // a kerb where dry ground meets the road or water
      if (l.k === 'grass' || l.k === 'sand' || l.k === 'ice') { if (prev && !/grass|sand|ice/.test(prev.k)) this.S('g.kerb', M.GROUND.kerb, flat).add(0, 0, z + 0.47, 0, 1, 1, 1, pal.E); if (!/grass|sand|ice/.test(next.k)) this.S('g.kerb', M.GROUND.kerb, flat).add(0, 0, z - 0.47, 0, 1, 1, 1, pal.E); }
      if (r < 0) { for (i = -6; i <= 6; i++) if ((i * 7 + r * 3) % 4 === 0 && (r < -6 || Math.abs(i) > 4)) this.prop(w, 1 + ((i + 20) % 3), i, 0, z, 0); }
      if (l.b && r >= 0) for (i = 0; i < 13; i++) if (l.b[i]) this.prop(w, l.b[i], i - 6, l.k === 'ice' ? -0.05 : 0, z, (l.sd >> i) % 5 * 0.12 - 0.24, l.k === 'ice' ? 4 : 0);
      if (l.k === 'sand') for (i = 0; i < 13; i++) { if (l.q[i]) this.S('quick', M.BITS.quick, flat).add(i - 6, 0.01, z, (i * 1.7) % 3); else if (!l.b[i]) this.S('firm', M.BITS.firm, flat).add(i - 6, 0, z); }
      if (l.k === 'pads') for (i = 0; i < 13; i++) if (l.p[i]) this.S('pad' + w, function () { return M.padOf(w); }).add(i - 6, 0, z, (l.sd >> i) % 7 * 0.2);
      if (l.up) for (i = 0; i < 13; i++) if (l.up[i]) this.S('launch', M.BITS.launch).add(i - 6, 0, z);
      if (l.gate) this.S('gate', M.BITS.gate).add(0, 0, z, 0, 1, 1, 1, pal.paint[w % 8]);
      if (l.fin) this.S('finish', M.BITS.finish).add(0, 0.005, z);
      if (l.k === 'light') { this.S('post', M.BITS.post).add(-6.9, -0.06, z); this.S('post', M.BITS.post).add(6.9, -0.06, z); }
      if (l.k === 'rail') { this.S('signal', M.BITS.signal).add(-6.9, 0, z); this.S('signal', M.BITS.signal).add(6.9, 0, z); }
      // scenery past the edges
      if (l.k === 'grass' || l.k === 'sand' || l.k === 'ice') {
        rn = R.rng((l.sd || r * 977 + 5) >>> 0); var room = next.k === 'grass' && (!prev || prev.k === 'grass');
        for (var s = -1; s <= 1; s += 2) {
          if (rn() < 0.75 && !l.gate && !l.fin) this.prop(w, 1 + Math.floor(rn() * 6), s * (7.35 + rn() * 0.5), 0.08, z, rn() * 0.6 - 0.3);
          for (x = 9.4 + rn() * 2; x < 20; x += 1.9 + rn() * 2.4) {
            i = rn() < 0.62 ? (rn() < 0.55 ? 0 : 1) : 2 + Math.floor(rn() * 2); if (i > 1 && !room && w !== 3) i = Math.floor(rn() * 2);
            this.S('deco' + w + i, M.DECO[w][i]).add(s * x, 0.08, z, i > 1 ? 0 : rn() * 1.5, 0.9 + rn() * 0.3); if (i > 1) x += 1.6;
            if (w === 3 && i === 1 && pal.dark > 0.5) this.pool(s * x, z);
          }
        }
      }
    }
    for (i = 0; i < (this.blooms || []).length; i++) { var q = this.blooms[i]; if (q[1] >= lo && q[1] <= hi) this.S('bloom', [M.b(0.05, 0.16, 0.05, 0, 0, 0, M.C.green), M.b(0.16, 0.06, 0.16, 0, 0.15, 0, '#ffffff', { t: 1 }), M.b(0.07, 0.05, 0.07, 0, 0.2, 0, M.C.yellow)]).add(q[0], 0, -q[1], q[2], 1, 1, 1, q[3]); }
    for (k in this.still) this.still[k].done();
  };
  P.prop = function (w, v, x, y, z, ry, only) { if (only) v = only; this.S('prop' + w + v, M.PROPS[w][v - 1]).add(x, y, z, ry); if (w === 3 && v === 1) this.pool(x, z); };
  P.bloom = function (x, r) { this.blooms.push([x + 0.3, r + 0.28, 0, rgb(['#f283a5', '#ffffff', '#ffc93c', '#b79bf0'][this.blooms.length % 4])]); if (this.blooms.length > 160) this.blooms.shift(); this.stale = true; };

  // Everything that moves, worked out for this very moment.
  P.fillLive = function (lo, hi, t, taken) {
    var k, r, l, i, x, D, C = this.C, w, z, tr, pal, st, m, c, f, set, night;
    for (k in this.live) this.live[k].n = 0;
    for (r = Math.max(0, lo); r <= hi; r++) {
      l = C.lane(r); w = l.w; z = -r; pal = this.palette(w); night = pal.dark > 0.3;
      if (l.k === 'road' || l.k === 'light') {
        D = R.run(l, t); set = this.fx === 'snack' ? 'snack' : this.fx === 'bath' ? 'bath' : R.WORLDS[w];
        for (i = 0; i < l.cars.length; i++) {
          c = l.cars[i]; x = R.mod(c.x + l.dir * D, l.S) - l.S / 2; if (x < -FAR || x > FAR) continue;
          m = M.V[set][c.s]; k = c.m % m.length; this.D('v.' + set + c.s + k, m[k]).add(x, -0.06 + (w === 4 ? Math.sin(t * 5 + i * 2) * 0.02 : 0), z, l.dir > 0 ? 0 : PI, 1, 1, 1, pal.paint[c.t]);
          if (!this.high) this.shade(x, z, c.n * 0.52, 0.5, -0.05);
          if (night) this.beam(x + l.dir * (c.n / 2 + 0.95), z, l.dir);
        }
        if (l.k === 'light') { st = R.lightAt(l, t); k = st === 'go' ? 'lampG' : st === 'stop' ? 'lampR' : 'lampY'; this.D(k, M.BITS[k]).add(-6.9, -0.06, z); this.D(k, M.BITS[k]).add(6.9, -0.06, z); if (st === 'ready') { this.D('lampR', M.BITS.lampR).add(-6.9, -0.06, z); this.D('lampR', M.BITS.lampR).add(6.9, -0.06, z); } }
      } else if (l.k === 'water') {
        D = R.run(l, t);
        for (i = 0; i < l.cars.length; i++) {
          c = l.cars[i]; x = R.mod(c.x + l.dir * D, l.S) - l.S / 2; if (x < -FAR || x > FAR) continue;
          this.D('log' + w + c.n, M.logOf.bind(null, w, c.n)).add(x, Math.sin(t * 2.2 + i * 1.9) * 0.015 - 0.0, z);
        }
      } else if (l.k === 'float') { for (i = 0; i < 13; i++) if (l.p[i]) { f = R.floatAt(l, i - 6, t); this.D('float', M.FLOAT).add(i - 6 + (f.wob ? Math.sin(t * 46) * 0.03 : 0), -f.y * 0.42 + (f.y ? 0 : Math.sin(t * 2 + i) * 0.012), z); } }
      else if (l.k === 'rail') {
        tr = R.trainAt(l, t);
        if (tr.on) for (i = 0; i < tr.n / 4; i++) { x = tr.x + l.dir * (tr.n / 2 - 2 - i * 4); if (Math.abs(x) < FAR + 6) { this.D('tr' + w + (i ? 'c' : 'e'), M.trainOf.bind(null, w, i ? 'car' : 'eng')).add(x, -0.02, z, l.dir > 0 ? 0 : PI); if (!this.high) this.shade(x, z, 2, 0.5, 0); } }
        if (tr.warn) { k = (t * 4 | 0) & 1 ? 'flashA' : 'flashB'; this.D(k, M.BITS[k]).add(-6.9, 0, z); this.D(k, M.BITS[k]).add(6.9, 0, z); }
      } else if (l.k === 'belt') { D = R.mod(l.dir * l.v * t, 1); for (i = -14; i < 14; i++) this.D('chev', M.BITS.chev, { recv: true }).add(i + D, -0.055, z, l.dir > 0 ? 0 : PI); }
      for (i = 0; i < l.coins.length; i++) if (!taken || !taken[r + ':' + i]) { c = l.coins[i]; this.D(c.v > 1 ? 'gem' : 'coin', c.v > 1 ? M.BITS.gem : M.BITS.coin).add(c.c, 0.05 + Math.sin(t * 4 + r) * 0.05, z, t * 3 + r); }
    }
    for (i = 0; i < this.markers.length; i++) { m = this.markers[i]; m.g.visible = m.row >= lo && m.row <= hi; if (m.g.visible) { this.D('line', M.BITS.line, { recv: true }).add(0, this.laneY(C.lane(m.row), 0, 0) > 0.05 ? 0.14 : 0.012, -m.row + 0.44, 0, 1, 1, 1, m.c); this.D('flag', M.BITS.flag).add(-6.75, 0, -m.row + 0.4, 0, 1, 1, 1, m.c); } }
    var p = this.parts, B = this.D('part', [M.b(1, 1, 1, 0, -0.5, 0, '#ffffff', { t: 1 })], { cast: false });
    for (i = 0; i < p.length; i++) { c = p[i]; f = c.s * Math.min(1, c.life * 4); B.add(c.x, c.y, c.z, c.a, f, f, f, c.c); }
  };
  P.shade = function (x, z, sx, sz, y) { this.D('shade', [M.b(2, 0.004, 2, 0, 0, 0, '#ffffff', { r: 0.001 })], { mat: this.shadeMat, recv: false }).add(x + 0.12, (y || 0) + 0.012, z - 0.08, 0, sx, 1, sz); };
  // A soft wedge of light on the road in front of a vehicle, only in the dark worlds.
  P.beam = function (x, z, dir) {
    if (!this.live.beam) { var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-0.95, 0, -0.26, -0.95, 0, 0.26, 1.3, 0, 0.62, 1.3, 0, -0.62], 3)); g.setAttribute('color', new T.Float32BufferAttribute([0.5, 0.4, 0.2, 0.5, 0.4, 0.2, 0, 0, 0, 0, 0, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.live.beam = new Batch(this.scene, g, this.glowMat, 32, { recv: false, order: 2 }); }
    this.live.beam.add(x, -0.03, z, dir > 0 ? 0 : PI);
  };
  // The light a player carries at night, so they are never lost against the ground.
  P.halo = function (x, z) {
    if (!this.live.halo) { var g = new T.CircleGeometry(1.35, 20); g.rotateX(-PI / 2); var c = new Float32Array(g.attributes.position.count * 3); c[0] = 0.34; c[1] = 0.29; c[2] = 0.17; g.setAttribute('color', new T.BufferAttribute(c, 3)); this.live.halo = new Batch(this.scene, g, this.glowMat, 8, { recv: false, order: 2 }); }
    this.live.halo.add(x, 0.09, z);
  };
  // A white ring on the ground under your own character, so you never lose it among the traffic.
  P.ring = function (x, y, z) {
    if (!this.live.ring) { var g = new T.RingGeometry(0.47, 0.56, 28); g.rotateX(-PI / 2); this.live.ring = new Batch(this.scene, g, new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85, depthWrite: false }), 2, { recv: false, order: 3 }); }
    this.live.ring.add(x, y + 0.035, z);
  };
  P.pool = function (x, z) {
    if (!this.still.pool) { var g = new T.CircleGeometry(1.7, 20); g.rotateX(-PI / 2); var n = g.attributes.position.count, c = new Float32Array(n * 3); c[0] = 0.42; c[1] = 0.32; c[2] = 0.14; g.setAttribute('color', new T.BufferAttribute(c, 3)); this.still.pool = new Batch(this.scene, g, this.glowMat, 16, { recv: false, order: 2 }); }
    this.still.pool.add(x, 0.1, z);
  };

  // ---------------- Little flying blocks ----------------
  P.burst = function (x, y, z, n, o) {
    if (this.reduced) n = Math.ceil(n / 3);
    for (var i = 0; i < n && this.parts.length < 420; i++) { var a = Math.random() * 6.28, s = (o.sp || 2) * (0.4 + Math.random() * 0.8), c = o.c[Math.floor(Math.random() * o.c.length)]; this.parts.push({ x: x + (Math.random() - 0.5) * (o.w || 0.3), y: y, z: z + (Math.random() - 0.5) * 0.3, vx: Math.cos(a) * s + (o.vx || 0), vy: (o.up || 2.5) * (0.5 + Math.random() * 0.8), vz: Math.sin(a) * s * 0.7, g: o.g == null ? 9 : o.g, s: (o.s || 0.12) * (0.6 + Math.random() * 0.8), a: a, life: (o.life || 0.6) * (0.7 + Math.random() * 0.6), c: rgbOf(c), fl: o.fl == null ? -9 : o.fl }); }
  };
  var cache = {}; function rgbOf(c) { return cache[c] || (cache[c] = rgb(c)); }
  P.stepParts = function (dt) { for (var p = this.parts, i = p.length - 1, q; i >= 0; i--) { q = p[i]; q.life -= dt; if (q.life <= 0) { p[i] = p[p.length - 1]; p.pop(); continue; } q.vy -= q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q.y < q.fl) { q.y = q.fl; q.vy *= -0.3; q.vx *= 0.6; q.vz *= 0.6; } } };
  // weather around the camera: rain, snow (also always in Snowdrop) and dust
  P.weather = function (dt, w, t) {
    var snow = this.fx === 'snow' || (w === 1 && this.fx !== 'rain'), n = this.fx === 'rain' ? 60 : snow ? 16 : w === 2 ? 5 : w === 4 ? 4 : 3, k = n * dt * (this.reduced ? 0.4 : 1), rain = this.fx === 'rain';
    while (k > 0) { if (Math.random() < k && this.parts.length < 380) this.parts.push({ x: this.at.x + (Math.random() - 0.5) * 24, y: w === 2 ? 0.3 + Math.random() : w === 4 ? 0 : 7, z: this.at.z + 5 - Math.random() * 18, vx: rain ? -1 : w === 2 ? 4 : -0.7, vy: rain ? -14 : snow || w === 0 ? -2 : w === 4 ? 0.7 : 0.1, vz: 0, g: 0, s: rain ? 0.05 : snow ? 0.08 : w === 0 ? 0.15 : 0.06, a: 0, life: rain ? 0.6 : 3, c: rgbOf(rain ? '#b9d4ea' : snow ? '#ffffff' : w === 2 ? '#e0b26a' : w === 4 ? '#9ff5ff' : w === 3 ? '#ffd98a' : ['#e8713a', '#f6b04a', '#c8402f'][this.parts.length % 3]), fl: -9 }); k--; }
  };

  // ---------------- Players ----------------
  P.actor = function (ch, o) {
    o = o || {}; var self = this, c = CAST.LIST[ch] || CAST.LIST[0], a = { ch: ch, c: c, g: new T.Group(), body: new T.Mesh(this.geo('c.' + c.id, c.m), o.ghost ? this.ghostMat : this.whoMat), sq: 1, sv: 0, rot: 0, y: 0, dead: 0, ghost: !!o.ghost };
    a.body.castShadow = !o.ghost; a.g.add(a.body); this.scene.add(a.g);
    a.kill = function () { self.scene.remove(a.g); if (a.extra) self.scene.remove(a.extra); var i = self.actors.indexOf(a); if (i >= 0) self.actors.splice(i, 1); };
    this.actors.push(a); return a;
  };
  P.land = function (a, hard) { a.sv -= hard ? 7 : 4.2; };
  // Put an actor where its player is. p is a core player, or anything shaped like one (another player's, from the network).
  P.pose = function (a, p, t, dt) {
    var l, x = R.posX(p), z = R.posZ(p), y, k, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0, want = [0, -PI / 2, PI, PI / 2][p.dir], B = a.body, el, w, fly = a.c.fx === 'float' ? 1.7 : 1;
    // a springy squash on landing
    a.sv += ((1 - a.sq) * (a.c.fx === 'wobble' ? 260 : 520) - a.sv * (a.c.fx === 'wobble' ? 9 : 26)) * dt; a.sq += a.sv * dt; a.sq = R.clamp(a.sq, 0.55, 1.4);
    var d = want - a.rot; d = R.mod(d + PI, 2 * PI) - PI; a.rot += d * Math.min(1, dt * 28);
    l = this.C.lane(Math.max(0, p.r)); w = l.w; y = this.laneY(l, x, t, p);
    if (p.alive) {
      if (a.dead) { a.dead = 0; a.vx = 0; B.visible = true; if (a.extra) { this.scene.remove(a.extra); a.extra = null; } a.sq = 0.6; }
      if (p.hop) {
        k = Math.min(1, p.ht / p.hd); y = lerp(this.laneY(this.C.lane(Math.max(0, p.fr)), p.fx, t), this.laneY(this.C.lane(p.tr), p.tx, t), k);
        if (p.fly) { y += 7.6 * k * (1 - k); rx = -k * PI * 2; sy = 1.1; } else if (!p.glide) { y += 4 * 0.46 * fly * k * (1 - k); sy = 1 + 0.2 * Math.sin(PI * k); rx = -0.16 * Math.sin(PI * k); } else rz = Math.sin(t * 30) * 0.05;
      } else sy = 1 + Math.sin(t * 5 + p.id * 2) * 0.018;
      sy *= a.sq; sx = sz = 1 / Math.sqrt(sy);
      if (p.bump > t) { k = (p.bump - t) / 0.07; x += R.DX[p.dir] * 0.12 * k; z += R.DR[p.dir] * 0.12 * k; }
      B.visible = !(p.inv > t && p.inv < t + 9 && ((t * 14 | 0) & 1));
      if (this.lift.value > 0.05 && !a.ghost) this.halo(x, -z);
      if (a.me && !this.menuOn) this.ring(x, this.laneY(this.C.lane(Math.max(0, Math.round(z))), x, t), -z);
      if (!this.high && y < 3) this.shade(x, -z, 0.3, 0.3, this.laneY(this.C.lane(Math.max(0, Math.round(z))), x, t));
    } else {
      if (!a.dead) { a.dead = 1; a.x0 = x; a.z0 = z; a.y0 = y; this.killFx(a, p, l, w); }
      el = Math.max(0, t - p.dt);
      switch (p.dk) {
        case 'car': sy = 0.09; sx = 1.32; sz = 1.28; y = this.laneY(l, x, t) + 0.01; rz = 0; k = Math.min(1, el * 18); sy = lerp(1, sy, k); sx = lerp(1, sx, k); sz = lerp(1, sz, k); break;
        case 'bonk': k = Math.min(1, el / 0.42); z = a.z0 - 1.05 * k; y = a.y0 + 4 * 0.9 * k * (1 - k); rx = PI / 2 * k; if (k === 1) y = 0.24; break;
        case 'train': x = a.x0 + (p.dv > 0 ? 1 : -1) * el * 5; z = a.z0 - el * 7; y = 0.4 + 11 * el - 9 * el * el; rx = -el * 9; rz = el * 7; sx = sy = sz = 1 + Math.min(1.4, el * 2.2); B.visible = el < 1.3; break;
        case 'sand': y = -0.42 - Math.min(0.5, el * 0.9); a.rot += dt * 5; break;
        case 'swept': case 'lost': x = a.x0 + p.dv * el; y = a.y0 - Math.max(0, el - 0.25) * 2.2; rz = -Math.sign(p.dv) * Math.min(1.6, el * 4); B.visible = el < 1; break;
        case 'sweep': k = Math.min(1, el / 0.35); y = 0.5 * k; sx = sy = sz = 1 - k * 0.9; rx = -el * 20; B.visible = k < 1; if (el > 0.75 && !a.extra) { a.extra = new T.Mesh(this.parcelGeo, this.mat); a.extra.castShadow = true; this.scene.add(a.extra); this.burst(x, 1.8, -a.z0 + 1.6, 14, { c: ['#ffc93c', '#fbf7ee', '#e2483d'], up: 3 }); } if (a.extra) { k = Math.min(1, (el - 0.75) / 0.7); a.extra.position.set(x, 1.9 + 3.4 * k * (1 - k) * 1.6 + 0.9 * k, -a.z0 + 1.6 + k * 0.6); a.extra.scale.setScalar(1.6); a.extra.rotation.y = k * 5; } break;
        default:     // in the water: under, then up again feet first; frozen in a block in Snowdrop; off among the stars in space
          if (w === 4) { y = a.y0 + el * 0.7; x += Math.sin(el) * 0.4; rx = el * 1.3; rz = el * 0.9; sx = sy = sz = Math.max(0, 1 - Math.max(0, el - 0.8) * 0.5); }
          else if (el < 0.45) y = -0.1 - el * 3.4;
          else if (w === 1) { y = -0.42 + Math.min(1, (el - 0.45) * 4) * 0.3 + Math.sin(t * 3) * 0.04; rz = Math.sin(t * 2) * 0.08; if (!a.extra) { a.extra = new T.Mesh(this.cubeGeo, this.iceMat); this.scene.add(a.extra); } a.extra.position.set(x, y - 0.05, -z); a.extra.rotation.z = rz; }
          else { y = 0.36 + Math.sin(t * 3) * 0.05 + Math.min(0, (el - 0.7) * 2); rx = PI; rz = Math.sin(el * 9) * 0.12; }
      }
      if (!this.high && el < 2 && /car|bonk/.test(p.dk)) this.shade(x, -z, 0.36, 0.32, -0.05);
    }
    a.x = x; a.z = z; a.g.position.set(x, y, -z); a.g.rotation.set(0, a.rot, 0); B.rotation.set(rx, 0, rz);
    if (rx || rz) { B.position.set(0, 0.35, 0); B.position.y = 0.35; var c = Math.cos(rx), s = Math.sin(rx); B.position.set(0.35 * Math.sin(rz), 0.35 - 0.35 * c * Math.cos(rz), -0.35 * s); } else B.position.set(0, 0, 0);
    B.scale.set(sx, sy, sz);
  };
  P.killFx = function (a, p, l, w) {
    var x = a.x0, z = -a.z0, k = p.dk;
    if (k === 'car' || k === 'bonk') this.burst(x, 0.3, z, 12, { c: ['#fbf7ee', '#ffc93c', '#f2f2f2'], up: 3, fl: -0.04 });
    else if (k === 'train') this.burst(x, 0.6, z, 22, { c: ['#ffc93c', '#f28a2e', '#fbf7ee'], sp: 4, up: 5 });
    else if (k === 'splash') this.burst(x, 0, z, w === 4 ? 10 : 24, { c: w === 4 ? ['#6ff0ff', '#ffffff'] : ['#ffffff', '#bdeaff', '#7fd0f0'], up: w === 4 ? 1 : 5.2, sp: 1.6, s: 0.14, life: 0.7 });
    else if (k === 'sand') this.burst(x, 0.1, z, 14, { c: ['#d59c4c', '#c78a3d', '#f3cb80'], up: 2 });
    else if (k === 'sweep') this.burst(x, 0.5, z, 16, { c: ['#7be0d2', '#d8dfd0', '#fbf7ee'], up: 4 });
    if (!a.ghost && a.me && !this.reduced) this.shake = k === 'train' ? 0.5 : k === 'car' || k === 'bonk' || k === 'sweep' ? 0.3 : 0.12;
  };

  // ---------------- A frame ----------------
  // f: { t, dt, x, r (what to look at), sweep, taken (coins already picked up), menu: 0..1 }
  P.frame = function (f) {
    var C = this.C, dt = f.dt, row = Math.max(0, Math.round(f.r)), lo = row - BACK, hi = row + (this.portrait ? AHEAD + 5 : AHEAD), w = C.lane(row + 1).w, pal = this.palette(w), k, i, s = this.sun, g = this.at;
    this.time.value = f.t % 1000; this.lift.value += ((pal.dark > 0.3 ? 0.38 : 0) - this.lift.value) * (this.lift.first ? Math.min(1, dt * 3) : 1); this.lift.first = 1;
    if (lo !== this.lo || hi !== this.hi || this.stale) { this.lo = lo; this.hi = hi; this.stale = false; this.fillStill(lo, hi); }
    // light and sky ease from one world to the next
    if (!this.pal) { this.pal = { sky: pal.sky.clone(), sun: pal.sun.clone(), fill: pal.fill.clone(), low: pal.low.clone(), si: pal.si, fi: pal.fi }; }
    k = Math.min(1, dt * 1.8); var c = this.pal; c.sky.lerp(pal.sky, k); c.sun.lerp(pal.sun, k); c.fill.lerp(pal.fill, k); c.low.lerp(pal.low, k); c.si += (pal.si - c.si) * k; c.fi += (pal.fi - c.fi) * k;
    this.scene.background.copy(c.sky); this.scene.fog.color.copy(c.sky); s.color.copy(c.sun); s.intensity = c.si; this.fill.color.copy(c.fill); this.fill.groundColor.copy(c.low); this.fill.intensity = c.fi;
    if (this.fx === 'disco' && !this.reduced) { this.beat += dt * 2; var hue = Math.floor(this.beat) * 0.17 % 1; this.fill.color.setHSL(hue, 0.75, 0.7); }
    // the camera: straight behind and above, so forward is exactly up the screen
    var sm = 1 - Math.exp(-dt * 7.5); if (f.snap) { g.x = f.x; g.z = -f.r; } g.x += (f.x * (this.portrait ? 0.82 : 0.5) - g.x) * sm; g.z += (-f.r - g.z) * sm;
    var D = this.dist * lerp(1, 0.52, f.menu || 0), dir = [0, 0.84, 0.6], n = Math.hypot(dir[0], dir[1], dir[2]), ah = lerp(lerp(this.portrait ? 3.6 : 3.2, this.portrait ? -1.6 : -3, this.res = (this.res || 0) + ((f.res ? 1 : 0) - (this.res || 0)) * Math.min(1, dt * 7)), 0.4, f.menu || 0);
    if (f.menu) { dir = [lerp(0, 0.3, f.menu), lerp(0.84, 0.46, f.menu), lerp(0.6, 0.95, f.menu)]; n = Math.hypot(dir[0], dir[1], dir[2]); }
    this.shake = Math.max(0, this.shake - dt * 1.1); var q = this.shake * this.shake;
    this.cam.position.set(g.x + dir[0] / n * D + (Math.random() - 0.5) * q * 2, dir[1] / n * D + (Math.random() - 0.5) * q * 2, g.z - ah + dir[2] / n * D);
    this.cam.lookAt(g.x, (f.menu || 0) * 0.55, g.z - ah);
    // on the menu, slide the picture into the space the buttons leave
    var W = this.canvas.clientWidth, H = this.canvas.clientHeight, mx = !f.menu ? 0 : W <= 760 && H > 520 ? 0 : H <= 520 ? Math.min(450, W * 0.5) / 2 : W <= 1060 ? 205 : 50, my = f.menu && W <= 760 && H > 520 ? -H * 0.1 : 0;
    if (f.menu) this.cam.setViewOffset(W, H, -mx * f.menu, -my * f.menu, W, H); else if (this.cam.view && this.cam.view.enabled) this.cam.clearViewOffset();
    // a marker's sign fades out before it slides under the score
    this.menuOn = f.menu > 0.5; if (this.markers.length) { this.cam.updateMatrixWorld(); for (var mi = 0; mi < this.markers.length; mi++) { var sg = this.markers[mi].g.children[0], pv = (this.pv = this.pv || new T.Vector3()).set(-8.3, 0.75, this.markers[mi].g.position.z).project(this.cam); sg.material.opacity = (pv.x + 1) * W / 2 < 380 ? R.clamp(((1 - pv.y) * H / 2 - 110) / 40, 0, 1) : 1; } }
    this.scene.fog.near = D + 7; this.scene.fog.far = D + (this.portrait ? 30 : 21);
    // the sun follows in whole steps of a shadow pixel, so shadows don't shimmer
    var px = 34 / 2048 * 4, sx = Math.round(g.x / px) * px, szz = Math.round((g.z - 4) / px) * px; s.position.set(sx - 9, 20, szz + 7); s.target.position.set(sx, 0, szz);
    this.stepParts(dt); this.weather(dt, w, f.t);
    this.fillLive(lo, hi, f.t, f.taken);
    if (f.sweep != null && f.sweep > lo - 2) { this.sweeper.visible = true; this.sweeper.position.z = -f.sweep + 0.1; this.brush.rotation.x -= dt * 13; this.sweeper.position.y = Math.abs(Math.sin(f.t * 9)) * 0.03; if (Math.random() < dt * 26) this.burst((Math.random() - 0.5) * 13, 0.1, -f.sweep - 0.6, 1, { c: ['#d8dfd0', '#c9c2b4', '#a5d763'], up: 2, s: 0.16 }); } else this.sweeper.visible = false;
  };
  P.draw = function () { for (var k in this.live) this.live[k].done(); this.gl.render(this.scene, this.cam); };
  // Where something in the world is on screen, in CSS pixels
  P.project = function (x, y, z) { var v = this._v || (this._v = new T.Vector3()); v.set(x, y, z).project(this.cam); return { x: (v.x + 1) / 2 * this.canvas.clientWidth, y: (1 - v.y) / 2 * this.canvas.clientHeight, on: v.z < 1 }; };

  // A character's portrait for the cast page and the results, drawn once each with this same renderer.
  P.portrait_ = {};
  P.face = function (i, size) {
    var c = CAST.LIST[i]; if (this.portrait_[i]) return this.portrait_[i];
    var S = this.fs; if (!S) { S = this.fs = { s: new T.Scene(), c: new T.PerspectiveCamera(24, 1, 0.1, 20), t: new T.WebGLRenderTarget(192, 192, { samples: 4 }), h: new T.HemisphereLight(0xffffff, 0xb8a890, 0.55), d: new T.DirectionalLight(0xfff0d8, 0.7) }; S.d.position.set(-2, 4, -4); S.s.add(S.h, S.d); S.c.position.set(-1.25, 1.35, -2.7); S.c.lookAt(0, 0.47, 0); }
    var m = new T.Mesh(this.geo('c.' + c.id, c.m), this.mat), g = this.gl, buf = new Uint8Array(192 * 192 * 4), cv = document.createElement('canvas'), x, im, y; S.s.add(m);
    var oc = new T.Color(); g.getClearColor(oc); var oa = g.getClearAlpha(); g.setClearColor(0, 0); g.setRenderTarget(S.t); g.clear(); g.render(S.s, S.c); g.readRenderTargetPixels(S.t, 0, 0, 192, 192, buf); g.setRenderTarget(null); g.setClearColor(oc, oa); S.s.remove(m);
    cv.width = cv.height = 192; x = cv.getContext('2d'); im = x.createImageData(192, 192); for (y = 0; y < 192; y++) im.data.set(buf.subarray((191 - y) * 768, (192 - y) * 768), y * 768); x.putImageData(im, 0, 0);
    return (this.portrait_[i] = cv.toDataURL());
  };
  window.RHView = View;
})();
