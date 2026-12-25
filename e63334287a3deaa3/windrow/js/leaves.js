/* Leaf Sweep: the leaves. Every leaf is a real thing with a place, a speed and a tumble; nothing is deleted by pointing.
   To stay cheap with tens of thousands of them:
   - leaves that have come to rest are "asleep" and cost nothing until a tool, a foot or a neighbour wakes them;
   - each leaf lives in one 0.25 m grid cell (a linked list per cell), so tools only look at the cells they reach;
   - leaves do not collide with each other one by one. A cell holds a stack: the more leaves in it, the higher the next
     one rests, a full cell turns sliding leaves away, and a leaf on a tall stack slides off onto a lower neighbour.
     That is what makes heaps against walls and windrows in front of the rake.
   - a leaf is two triangles: a flat card with one of four leaf shapes cut out of it by a small texture drawn here.
   They are drawn as instanced meshes, one per area and leaf shape, so a whole area is four draw calls. Each mesh keeps
   its leaves in the order of the 4 m tile they started in, and only the tiles where something moved are sent to the
   graphics card each frame.
   Stories can do more with the leaves through `leaves.X` (the extension object: the arrays, the cells, and helpers
   to wake, move, hold and release leaves), WR.leafHooks (a force on every awake leaf, and functions run every step),
   moving water (WR.flow: leaves drift with its current and never sleep while it carries them), nets (collectors that
   keep the leaves until someone empties them) and leaves that are HELD (up a tree, in a beak: they count as not cleared
   but are not on the ground and are not drawn until released). The story notes describe all of it. */
(function () {
  'use strict';
  var WR = window.WR, CELL = WR.CELL, GW = WR.GW, GH = WR.GH, X0 = WR.X0, Z0 = WR.Z0, PLAN = WR.PLAN;
  var CAP = 26, HARD = 40, LH = 0.014, BASE = 0.024, MAXSTEP = 0.22;
  var DEAD = 0, SLEEP = 1, AWAKE = 2, TOBAG = 3, SINK = 4, HELD = 5;
  var SAVE_GONE = 65535, SAVE_HELD = 65534;   // saved instead of a position: gone for good; held (the next number is who holds it)
  // what a story adds to every step: force(i, dt, X) runs for each awake leaf on the ground or in the air (change X.vx,
  // X.vy, X.vz); each function in step runs once a step as step(dt, X). Register them from a plan hook (onLoad).
  var HOOKS = WR.leafHooks = { force: null, step: [] };
  // nets that are full are blocked for the leaves (WR.block); the handles live here, shared by every Leaves
  var netH = [];
  var TILE = 4, TW = Math.ceil(GW * CELL / TILE), TH = Math.ceil(GH * CELL / TILE), TILES = TW * TH;
  /* The four shapes, drawn on one picture: a beech leaf, a long willow leaf, a five-pointed maple and a lobed oak leaf.
     half(t) is how wide each side is at t (0 the tip, 1 the stalk), as a share of the leaf's length; the maple is drawn
     from its angles instead. `big` makes a shape larger on the ground. */
  function bump(t, a, b) { return Math.max(0, 1 - Math.pow((t - a) / b, 2)); }
  var SHAPES = [
    { big: 1, half: function (t) { return 0.285 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.82)), 0.8) * (0.965 + 0.035 * Math.abs(Math.sin(t * 40))); }, veins: 8 },
    { big: 1.05, half: function (t) { return 0.125 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.9)), 0.75) * (0.96 + 0.04 * Math.abs(Math.sin(t * 60))); }, veins: 12 },
    { big: 1.25, maple: true },
    { big: 1.15, half: function (t) { return t < 0.02 ? 0 : 0.05 * Math.sqrt(Math.min(1, t * 6) * Math.max(0, Math.min(1, (1 - t) * 9))) + 0.115 * bump(t, 0.10, 0.10) + 0.185 * bump(t, 0.30, 0.105) + 0.215 * bump(t, 0.51, 0.105) + 0.165 * bump(t, 0.71, 0.095) + 0.08 * bump(t, 0.87, 0.075); }, veins: 5 }
  ];
  // [x, z] all the way round shape k, both from -0.5 to 0.5
  function outline(sh, r) {
    var out = [], k, n = 60;
    if (sh.maple) {   // five fingers with teeth on their edges, opening from a point near the stalk
      var F = [[0, 0.60, 0.40], [0.86, 0.52, 0.36], [-0.86, 0.52, 0.36], [1.78, 0.36, 0.34], [-1.78, 0.36, 0.34]];
      for (k = 0; k < 240; k++) { var a = k / 240 * 6.2832 - Math.PI, q = 0.17; F.forEach(function (f) { var d = Math.abs(a - f[0]) / f[2]; if (d < 1) q = Math.max(q, 0.17 + (f[1] - 0.17) * Math.pow(1 - d, 0.85) * (1 + 0.14 * Math.sin(d * 14 + 0.6) * (1 - d) * d * 4)); }); if (Math.abs(a) > 2.5) q *= 1 - 0.4 * (Math.abs(a) - 2.5) / 0.64; out.push([Math.sin(a) * q * 0.86, 0.12 - Math.cos(a) * q]); }
      return out;
    }
    var w = r() * 9; for (k = 0; k <= n; k++) { var t = k / n; out.push([sh.half(t) * (1 + 0.04 * Math.sin(t * 9 + w)), -0.48 + t * 0.88]); } for (k = n; k >= 0; k--) { t = k / n; out.push([-sh.half(t) * (1 + 0.04 * Math.sin(t * 8 + w * 2)), -0.48 + t * 0.88]); } return out;
  }
  var atlas = null;
  function leafAtlas() {
    if (atlas) return atlas;
    var c = document.createElement('canvas'), n = WR.fine ? 256 : 128, r = WR.rng(909); c.width = c.height = n * 2; var g = c.getContext('2d');
    SHAPES.forEach(function (sh, k) {
      var ox = (k % 2) * n + n / 2, oz = ((k / 2) | 0) * n + n / 2, sc = n * 0.98, P = outline(sh, r), i, u = n / 128;
      g.save(); g.beginPath(); g.rect(ox - n / 2, oz - n / 2, n, n); g.clip(); g.translate(ox, oz); g.lineCap = 'round'; g.lineJoin = 'round';
      g.strokeStyle = '#b9a486'; g.lineWidth = 3.2 * u; g.beginPath(); g.moveTo(0, n * 0.2); g.quadraticCurveTo(n * 0.01, n * 0.4, n * 0.035, n * 0.48); g.stroke();   // the stalk
      g.beginPath(); P.forEach(function (q, j) { if (j) g.lineTo(q[0] * sc, q[1] * sc); else g.moveTo(q[0] * sc, q[1] * sc); }); g.closePath(); g.fillStyle = '#f4f4f4'; g.fill(); g.lineWidth = 2 * u; g.strokeStyle = '#d8cbb8'; g.stroke(); g.clip();
      // uneven colour, dry brown patches towards the edge, and the fold: one half in a little shade
      for (i = 0; i < 26; i++) { var bx = (r() - 0.5) * n, bz = (r() - 0.5) * n, br = (6 + r() * 20) * u, bg = g.createRadialGradient(bx, bz, 0, bx, bz, br), v = r() < 0.55 ? '255,255,255' : '196,176,150'; bg.addColorStop(0, 'rgba(' + v + ',.5)'); bg.addColorStop(1, 'rgba(' + v + ',0)'); g.fillStyle = bg; g.fillRect(-n / 2, -n / 2, n, n); }
      for (i = 0; i < P.length; i += 3) if (r() < 0.45) { g.fillStyle = 'rgba(128,92,58,' + (0.12 + r() * 0.2).toFixed(2) + ')'; g.beginPath(); g.arc(P[i][0] * sc, P[i][1] * sc, (2 + r() * 6) * u, 0, 7); g.fill(); }
      var sd = g.createLinearGradient(-n * 0.3, 0, n * 0.3, 0); sd.addColorStop(0, 'rgba(60,40,24,.02)'); sd.addColorStop(0.495, 'rgba(60,40,24,.22)'); sd.addColorStop(0.505, 'rgba(60,40,24,0)'); sd.addColorStop(1, 'rgba(60,40,24,.16)'); g.fillStyle = sd; g.fillRect(-n / 2, -n / 2, n, n);
      for (i = 0; i < 260 * u; i++) { g.fillStyle = r() < 0.5 ? 'rgba(80,56,34,.16)' : 'rgba(255,255,255,.2)'; g.fillRect((r() - 0.5) * n, (r() - 0.5) * n, 1 + r(), 1 + r()); }
      function vein(x0, z0, x1, z1, w) { [['rgba(76,50,28,.42)', 1, 0.8], ['rgba(255,246,224,.75)', 0, 0]].forEach(function (q) { g.strokeStyle = q[0]; g.lineWidth = w * u * (q[1] ? 1.7 : 0.8); g.beginPath(); g.moveTo(x0 * n + q[2] * u, z0 * n + q[2] * u); g.quadraticCurveTo((x0 + x1) / 2 * n + q[2] * u, (z0 * 0.42 + z1 * 0.58) * n + q[2] * u, x1 * n + q[2] * u, z1 * n + q[2] * u); g.stroke(); }); }
      if (sh.maple) { [[0, -0.46], [0.36, -0.2], [-0.36, -0.2], [0.29, 0.18], [-0.29, 0.18]].forEach(function (q) { vein(0, 0.12, q[0], q[1], 1.9); for (i = 1; i < 5; i++) { var t = i / 5, mx = q[0] * t, mz = 0.12 + (q[1] - 0.12) * t, dx = q[0], dz = q[1] - 0.12, l = Math.hypot(dx, dz), e = 0.10 * (1 - t * 0.5); [1, -1].forEach(function (s2) { vein(mx, mz, mx + (dx / l * 0.8 - dz / l * s2 * 0.8) * e, mz + (dz / l * 0.8 + dx / l * s2 * 0.8) * e, 0.8); }); } }); }
      else { vein(0, 0.42, 0, -0.46, 2); for (i = 1; i <= sh.veins; i++) { var tt = i / (sh.veins + 1), hw = Math.max(0.05, sh.half(Math.max(0.03, tt - 0.06))) * 0.95; vein(0, -0.48 + tt * 0.88 + 0.03, hw, -0.48 + (tt - 0.10) * 0.88, 0.95); vein(0, -0.48 + tt * 0.88 + 0.03, -hw, -0.48 + (tt - 0.10) * 0.88, 0.95); } }
      g.restore();
    });
    atlas = new THREE.CanvasTexture(c); atlas.anisotropy = 4; atlas.encoding = THREE.sRGBEncoding; return atlas;
  }
  // a flat card 1 long and 1 wide, showing shape k of the atlas
  function leafGeo(k) {
    var u0 = (k % 2) * .5, v0 = 1 - ((k / 2) | 0) * .5, g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-.5, 0, -.5, -.5, 0, .5, .5, 0, .5, -.5, 0, -.5, .5, 0, .5, .5, 0, -.5], 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute([u0, v0, u0, v0 - .5, u0 + .5, v0 - .5, u0, v0, u0 + .5, v0 - .5, u0 + .5, v0], 2));
    return g;
  }
  // each leaf is one flat card, but its light is worked out as if it were folded along the middle and curled at the edge
  WR.leafMaterial = leafMaterial;   // (the leaves in your sack use it too)
  function leafMaterial() {
    var m = new THREE.MeshLambertMaterial({ map: leafAtlas(), alphaTest: 0.45, side: THREE.DoubleSide }); m.color.setScalar(1.28); if (!WR.fine) return m;   // the picture's veins and shading darken it: the leaves must stay the brightest thing on the ground
    return WR.surf.patch(m, 'fallen', function (sh) { sh.fragmentShader = WR.surf.swap(sh.fragmentShader, ['#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{vec2 q_=fract(vMapUv*2.0)-0.5;vec3 e1_=dFdx(-vViewPosition),e2_=dFdy(-vViewPosition);vec2 a_=dFdx(vMapUv),b_=dFdy(vMapUv);float d_=a_.x*b_.y-a_.y*b_.x;vec3 t_=normalize((e1_*b_.y-e2_*a_.y)*(d_<0.0?-1.0:1.0)+1e-9);float f_=clamp(q_.x*9.0,-1.0,1.0)*0.30+q_.x*1.1;normal=normalize(normal-t_*f_);}']); });
  }

  // carry: what the Leaves this one replaces held (heldTally()), so a change of quality keeps it held
  function Leaves(scene, state, mul, carry) {
    var self = this, A = WR.AREAS, solid = WR.solid, gtype = WR.gtype, inlet = WR.inlet, FR = WR.GROUND_FRICTION, c0;
    var flow = WR.flow, curX = WR.curX, curZ = WR.curZ, CH = WR.CHUTES;
    // open ground of each area in square metres, and so how many leaves it gets at this quality (`mul` a square metre).
    // Blocks placed during play do not change it (so saved leaves still fit), nor do gate gaps unless the plan says so
    // (the Walled Gardens does, as it always has; elsewhere no leaf is ever scattered in a gateway, so an area lies the
    // same whether its gates are open or shut).
    var open = A.map(function () { return 0; }), gateCell = WR.gateCell, gates = !!PLAN.countGateCells, rs = WR.runtimeSolid, sOk = PLAN.scatterOk;
    for (c0 = 0; c0 < GW * GH; c0++) if ((!solid[c0] || rs(c0)) && WR.areaOf[c0] >= 0 && inlet[c0] < 0 && (gates || !gateCell[c0]) && (!sOk || sOk(c0))) open[WR.areaOf[c0]] += CELL * CELL;
    var counts = open.map(function (m2, i) { return Math.max(40, Math.round(m2 * mul * (A[i].dense || 1))); }), N = counts.reduce(function (s, v) { return s + v; }, 0);
    this.N = N; this.counts = counts; this.mul = mul; this.scene = scene; this.open = open;
    this.w = A.map(function (a, i) { return a.units / counts[i]; });        // acorn worth of one leaf, before upgrades
    this.fill = A.map(function (a, i) { return a.leaves / counts[i]; });    // how much sack one leaf takes
    this.alive = A.map(function () { return 0; });
    var px = this.px = new Float32Array(N), py = this.py = new Float32Array(N), pz = this.pz = new Float32Array(N);
    var vx = new Float32Array(N), vy = new Float32Array(N), vz = new Float32Array(N);
    var yaw = new Float32Array(N), pit = new Float32Array(N), rol = new Float32Array(N), spin = new Float32Array(N), rp = new Float32Array(N), rr = new Float32Array(N);
    var scl = new Float32Array(N), off = new Float32Array(N), idle = new Float32Array(N), tmr = new Float32Array(N);
    var st = this.st = new Uint8Array(N), area = this.area = new Uint8Array(N), rank = new Uint8Array(N), aux = new Int16Array(N), shape = new Uint8Array(N), holder = new Uint16Array(N);
    var lcell = new Int32Array(N).fill(-1), next = new Int32Array(N), prev = new Int32Array(N), aidx = new Int32Array(N).fill(-1);
    var meshOf = new Uint8Array(N), slot = new Uint16Array(N), tileOf = new Uint16Array(N);
    var head = new Int32Array(GW * GH).fill(-1), cnt = this.cnt = new Uint8Array(GW * GH);
    var awake = new Int32Array(N), awakeN = 0;
    this.awakeCount = function () { return awakeN; };
    var meshes = this.meshes = [], meshDirty = [], tileDirty = [], tileStart = [], mat = leafMaterial(), geos = [0, 1, 2, 3].map(leafGeo);
    this.touched = A.map(function () { return false; });
    function cellOf(x, z) { var ci = Math.floor((x - X0) / CELL), cj = Math.floor((z - Z0) / CELL); return (ci < 0 || cj < 0 || ci >= GW || cj >= GH) ? -1 : ci + cj * GW; }
    var firstOf = this.firstOf = [], heldN = {};
    (function () { var f = 0; counts.forEach(function (n, i) { firstOf[i] = f; f += n; }); })();
    // units waiting to be paid for an area: in the sack, and in any net
    function pend(ai) { var u = state.bagUnits[ai] || 0, nets = state.nets; if (nets) for (var k = 0; k < nets.length; k++) if (nets[k] && nets[k].u) u += nets[k].u[ai] || 0; return u; }
    this.pend = pend;

    /* 1. where every leaf starts: from the save, or scattered (drifts under trees and along the edges, a thinner
          layer everywhere else). `want[i]` = 1 if leaf i is on the ground. */
    var want = new Uint8Array(N), tmpCnt = new Uint8Array(GW * GH);
    function b64(u8) { var t = ''; for (var k = 0; k < u8.length; k += 8192) t += String.fromCharCode.apply(null, u8.subarray(k, k + 8192)); return btoa(t); }
    function unb64(t) { var b = atob(t), u = new Uint8Array(b.length); for (var k = 0; k < b.length; k++) u[k] = b.charCodeAt(k); return u; }
    function scatter(ai, first, keepShare) {
      var a = A[ai], q = WR.rng(900 + ai * 31 + counts[ai]), spots = [], k, lim = Math.max(8, Math.round(mul * 0.55 * (a.dense || 1)));
      WR.TREES.forEach(function (t) { if (t[0] > a.x0 && t[0] < a.x1 && t[1] > a.z0 && t[1] < a.z1) { spots.push([t[0], t[1], 2.2]); spots.push([t[0], t[1], 1.2]); } });
      var extra = 8 + Math.round((a.x1 - a.x0) * (a.z1 - a.z0) / 30);
      for (k = 0; k < extra; k++) { var e = q(), ex = a.x0 + 1 + q() * (a.x1 - a.x0 - 2), ez = a.z0 + 1 + q() * (a.z1 - a.z0 - 2);
        if (e < .6) { if (q() < .5) ex = q() < .5 ? a.x0 + .7 : a.x1 - .7; else ez = q() < .5 ? a.z0 + .7 : a.z1 - .7; }
        spots.push([ex, ez, 0.9 + q() * 1.5]); }
      for (k = 0; k < counts[ai]; k++) {
        var id = first + k, keep = q() < keepShare, tries = 0, x, z, c, ok;
        do {
          if (tries < 40 && q() < .5) { var sp = spots[(q() * spots.length) | 0], g = Math.sqrt(-2 * Math.log(1 - q() * .999)) * sp[2] * .6, th = q() * 6.283; x = sp[0] + Math.cos(th) * g; z = sp[1] + Math.sin(th) * g; }
          else { x = a.x0 + .3 + q() * (a.x1 - a.x0 - .6); z = a.z0 + .3 + q() * (a.z1 - a.z0 - .6); }
          c = cellOf(x, z); tries++; ok = c >= 0 && !solid[c] && inlet[c] < 0 && WR.areaOf[c] === ai && (gates || !gateCell[c]) && (tmpCnt[c] < lim || tries > 40) && (!sOk || sOk(c));
        } while (!ok && tries < 400);
        yaw[id] = q() * 6.283; px[id] = x; pz[id] = z;
        if (keep && ok) { want[id] = 1; tmpCnt[c]++; }
      }
    }
    var pristine = [];
    (function () {
      var saved = state.leaves && state.leafMul === mul ? state.leaves : null, first = 0;
      A.forEach(function (a, ai) {
        var sv = saved && saved[ai], done = pend(ai) / a.units + (state.gone[ai] || 0), loaded = false;
        if (sv) {
          try {
            var u = new Uint16Array(unb64(sv).buffer); if (u.length !== counts[ai] * 2) throw 0;
            for (var k = 0; k < counts[ai]; k++) { var id = first + k; yaw[id] = (id * 2.399) % 6.283; px[id] = (a.x0 + a.x1) / 2; pz[id] = (a.z0 + a.z1) / 2;
              if (u[k * 2] === SAVE_GONE) continue;
              if (u[k * 2] === SAVE_HELD) { want[id] = 2; holder[id] = u[k * 2 + 1]; continue; }
              var x = X0 + u[k * 2] / 100, z = Z0 + u[k * 2 + 1] / 100, c = cellOf(x, z);
              // saved to the nearest centimetre, which can round a leaf lying against a wall into the wall: step it back out
              for (var nq = 0; nq < 8 && (c < 0 || solid[c]); nq++) { var nx2 = x + [.03, -.03, 0, 0, .03, -.03, .03, -.03][nq], nz2 = z + [0, 0, .03, -.03, .03, -.03, -.03, .03][nq], c9 = cellOf(nx2, nz2); if (c9 >= 0 && !solid[c9]) { x = nx2; z = nz2; c = c9; } }
              if (c < 0 || solid[c]) continue;
              px[id] = x; pz[id] = z; want[id] = 1; }
            loaded = true; self.touched[ai] = true;
          } catch (e) { loaded = false; }
        }
        // an area saved as '' is untouched (all its leaves) or, once it is cleared, empty: what is gone says which
        if (!loaded) { scatter(ai, first, saved && sv === '' && done >= 0.999 ? 0 : Math.max(0, 1 - done)); self.touched[ai] = done > 0; if (!self.touched[ai]) pristine.push(ai); }
        first += counts[ai];
      });
    })();
    this.serialize = function () {
      var out = [], first = 0;
      A.forEach(function (a, ai) {
        if (!self.touched[ai] || self.alive[ai] === 0) { out.push(''); first += counts[ai]; return; }
        var u = new Uint16Array(counts[ai] * 2);
        for (var k = 0; k < counts[ai]; k++) { var id = first + k; if (st[id] === HELD) { u[k * 2] = SAVE_HELD; u[k * 2 + 1] = holder[id]; } else if (st[id] !== SLEEP && st[id] !== AWAKE) { u[k * 2] = u[k * 2 + 1] = SAVE_GONE; } else { u[k * 2] = Math.round((px[id] - X0) * 100); u[k * 2 + 1] = Math.round((pz[id] - Z0) * 100); } }
        out.push(b64(new Uint8Array(u.buffer))); first += counts[ai];
      });
      return out;
    };

    // each leaf's colour, from its area's palette (and again if locker.js changes the palette)
    function tint(m) {
      var o = m.userData, pal = A[o.ai].pal, q3 = WR.rng(o.seed), col = new THREE.Color();
      for (var k = 0; k < o.n; k++) { col.set(pal[(q3() * pal.length) | 0]).convertSRGBToLinear(); var b = 0.75 + q3() * 0.4; col.r *= b; col.g *= b; col.b *= b; m.setColorAt(k, col); }
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
    this.tint = function () { meshes.forEach(tint); };

    /* 2. shape, size, colour, and a slot in a mesh. Slots go tile by tile, so leaves that lie together sit together
          in the buffer and a tool working in one corner only re-sends that corner. */
    (function () {
      var r = WR.rng(4242), i = 0, first = 0;
      A.forEach(function (a, ai) {
        var base = meshes.length, lists = [[], [], [], []], k, s2;
        for (k = 0; k < counts[ai]; k++, i++) {
          var q = r(); s2 = q < .34 ? 0 : q < .56 ? 1 : q < .8 ? 2 : 3; area[i] = ai; shape[i] = s2; meshOf[i] = base + s2;
          scl[i] = (0.2 + r() * 0.11) * SHAPES[s2].big * (mul < 20 ? 1.12 : 1); off[i] = r() * 0.012; rp[i] = (r() - .5) * .55; rr[i] = (r() - .5) * .55;
          tileOf[i] = Math.min(TW - 1, Math.max(0, Math.floor((px[i] - X0) / TILE))) + Math.min(TH - 1, Math.max(0, Math.floor((pz[i] - Z0) / TILE))) * TW;
          lists[s2].push(i);
        }
        for (s2 = 0; s2 < 4; s2++) {
          var L = lists[s2]; L.sort(function (p, q2) { return tileOf[p] - tileOf[q2]; });
          var starts = new Int32Array(TILES + 1), t = 0;
          for (k = 0; k < L.length; k++) { while (t <= tileOf[L[k]]) starts[t++] = k; slot[L[k]] = k; }
          while (t <= TILES) starts[t++] = L.length;
          var m = new THREE.InstancedMesh(geos[s2], mat, Math.max(1, L.length)); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
          m.frustumCulled = true; m.receiveShadow = true; m.matrixAutoUpdate = false; m.instanceMatrix.array.fill(0);
          m.boundingSphere = new THREE.Sphere(new THREE.Vector3((a.x0 + a.x1) / 2, 0, (a.z0 + a.z1) / 2), Math.hypot(a.x1 - a.x0, a.z1 - a.z0) / 2 + 9);
          m.userData = { ai: ai, seed: 77 + ai * 13 + s2, n: L.length }; tint(m);
          meshes.push(m); meshDirty.push(false); tileDirty.push(new Uint8Array(TILES)); tileStart.push(starts); scene.add(m);
        }
        first += counts[ai];
      });
    })();

    /* Leaf litter: the crumbs and dust that lie wherever leaves do. One see-through sheet over the whole garden whose
       opacity comes from a small texture with one pixel per grid cell (how many leaves are in it). It fades out about a
       second after a cell is emptied, which is what shows the clean lawn, paving and decking coming back. */
    var litterDirty = true, litterT = 0, lit = new Uint8Array(GW * GH * 4), litTex = new THREE.DataTexture(lit, GW, GH, THREE.RGBAFormat);
    litTex.magFilter = litTex.minFilter = THREE.LinearFilter; litTex.needsUpdate = true;
    var litC = document.createElement('canvas'), litN = WR.fine ? 512 : 256; litC.width = litC.height = litN;
    (function (g) { var q = WR.rng(5150), cols = ['#8a5a2a', '#a06a2e', '#6f4a26', '#b9822f', '#7a4a22', '#c08a3a', '#5e4126'], u = litN / 256;
      function at(f) { var x = q() * litN, y = q() * litN, a = q() * 6.283; [0, -litN, litN].forEach(function (dx) { [0, -litN, litN].forEach(function (dy) { if (x + dx < -12 * u || y + dy < -12 * u || x + dx > litN + 12 * u || y + dy > litN + 12 * u) return; g.save(); g.translate(x + dx, y + dy); g.rotate(a); f(); g.restore(); }); }); }
      for (var k = 0; k < 260; k++) { var gr = (3 + q() * 7) * u, al = 0.10 + q() * 0.16; g.globalAlpha = al; g.fillStyle = '#4e3520'; at(function () { g.beginPath(); g.ellipse(0, 0, gr, gr * 0.6, 0, 0, 6.3); g.fill(); }); }   // damp dust under them
      for (k = 0; k < 1500; k++) { var l = (1.6 + q() * 4.6) * u, w = l * (0.3 + q() * 0.4), bite = q() < 0.5 ? q() * 0.8 : 0; g.fillStyle = cols[(q() * cols.length) | 0]; g.globalAlpha = 0.55 + q() * 0.45;
        at(function () { g.beginPath(); g.moveTo(-l, 0); g.quadraticCurveTo(-l * 0.2, -w * 1.5, l * (1 - bite), -w * bite * 0.6); g.lineTo(l * (0.9 - bite), w * 0.3); g.quadraticCurveTo(-l * 0.2, w * 1.4, -l, 0); g.fill(); if (l > 4 * u) { g.strokeStyle = 'rgba(50,30,14,.5)'; g.lineWidth = 0.7 * u; g.beginPath(); g.moveTo(-l, 0); g.lineTo(l * 0.7, 0); g.stroke(); } }); }
      g.globalAlpha = 0.6; g.strokeStyle = '#5a4026'; g.lineWidth = u; for (k = 0; k < 50; k++) { var sx = (q() - .5) * 16 * u, sy = (q() - .5) * 16 * u; at(function () { g.beginPath(); g.moveTo(0, 0); g.lineTo(sx, sy); g.stroke(); }); } })(litC.getContext('2d'));
    var litMap = new THREE.CanvasTexture(litC); litMap.encoding = THREE.sRGBEncoding; litMap.wrapS = litMap.wrapT = THREE.RepeatWrapping; litMap.repeat.set(GW * CELL / 1.7, GH * CELL / 1.7); litMap.anisotropy = 4;
    var litGeo = new THREE.PlaneGeometry(GW * CELL, GH * CELL); litGeo.rotateX(-Math.PI / 2);
    (function (uv) { for (var k = 0; k < uv.count; k++) uv.setY(k, 1 - uv.getY(k)); })(litGeo.attributes.uv);
    var litter = new THREE.Mesh(litGeo, new THREE.MeshLambertMaterial({ map: litMap, alphaMap: litTex, transparent: true, depthWrite: false }));
    litter.position.set(X0 + GW * CELL / 2, 0.016, Z0 + GH * CELL / 2); litter.receiveShadow = true; litter.renderOrder = 1; scene.add(litter);
    function litterUpdate(dt, all) {
      litterT += dt; if (!all && (!litterDirty || litterT < 0.2)) return; litterT = 0;
      var moving = false, changed = false;
      for (var c = GW, o = GW * 4 + 1, end = cnt.length - GW; c < end; c++, o += 4) { var want = (cnt[c] * 2 + cnt[c - 1] + cnt[c + 1] + cnt[c - GW] + cnt[c + GW]) * 70; if (want > 255) want = 255; var have = lit[o]; if (have === want) continue;
        if (all) have = want; else if (have < want) have = Math.min(want, have + 70); else { have = Math.max(want, have - 30); } lit[o] = have; changed = true; if (have !== want) moving = true; }
      litterDirty = moving; if (changed) litTex.needsUpdate = true;   // (the sheet is only sent to the graphics card when it differs)
    }

    function write(i, s) {
      var m = meshOf[i], a = meshes[m].instanceMatrix.array, o = slot[i] * 16; meshDirty[m] = true; tileDirty[m][tileOf[i]] = 1;
      if (s === 0) { a[o] = a[o + 5] = a[o + 10] = 0; a[o + 1] = a[o + 2] = a[o + 4] = a[o + 6] = a[o + 8] = a[o + 9] = 0; a[o + 13] = -50; return; }
      var k = scl[i] * (s || 1), cy = Math.cos(yaw[i]), sy = Math.sin(yaw[i]), cp = Math.cos(pit[i]), sp = Math.sin(pit[i]), cr = Math.cos(rol[i]), sr = Math.sin(rol[i]);
      a[o] = (cy * cr + sy * sp * sr) * k; a[o + 1] = cp * sr * k; a[o + 2] = (-sy * cr + cy * sp * sr) * k; a[o + 3] = 0;
      a[o + 4] = (-cy * sr + sy * sp * cr) * k; a[o + 5] = cp * cr * k; a[o + 6] = (sy * sr + cy * sp * cr) * k; a[o + 7] = 0;
      a[o + 8] = sy * cp * k; a[o + 9] = -sp * k; a[o + 10] = cy * cp * k; a[o + 11] = 0;
      a[o + 12] = px[i]; a[o + 13] = py[i]; a[o + 14] = pz[i]; a[o + 15] = 1;
    }
    function link(i, c) { lcell[i] = c; next[i] = head[c]; prev[i] = -1; if (head[c] >= 0) prev[head[c]] = i; head[c] = i; rank[i] = cnt[c]; cnt[c]++; litterDirty = true; }
    function unlink(i) {
      var c = lcell[i], rk = rank[i]; if (c < 0) return;
      if (prev[i] >= 0) next[prev[i]] = next[i]; else head[c] = next[i];
      if (next[i] >= 0) prev[next[i]] = prev[i];
      cnt[c]--; lcell[i] = -1; litterDirty = true;
      for (var j = head[c]; j >= 0; j = next[j]) if (rank[j] > rk) { rank[j]--; if (st[j] === SLEEP) { py[j] -= LH; write(j); } }
    }
    function wake(i) { if (st[i] !== SLEEP) return; st[i] = AWAKE; idle[i] = 0; aidx[i] = awakeN; awake[awakeN++] = i; }
    function unawake(i) { var k = aidx[i]; if (k < 0) return; var last = awake[--awakeN]; awake[k] = last; aidx[last] = k; aidx[i] = -1; }
    function kill(i) { if (st[i] === DEAD) return; if (st[i] === HELD) heldN[holder[i]]--; unawake(i); if (lcell[i] >= 0) unlink(i); st[i] = DEAD; self.alive[area[i]]--; write(i, 0); }
    function rest(i) { return BASE + rank[i] * LH + off[i]; }
    this.wake = wake;

    /* 3. put the leaves that are on the ground into their cells */
    for (var li = 0; li < N; li++) {
      if (want[li] === 1) { link(li, cellOf(px[li], pz[li])); py[li] = rest(li); pit[li] = rp[li]; rol[li] = rr[li]; st[li] = SLEEP; self.alive[area[li]]++; write(li); }
      else if (want[li] === 2) { st[li] = HELD; heldN[holder[li]] = (heldN[holder[li]] || 0) + 1; self.alive[area[li]]++; write(li, 0); }
      else { st[li] = DEAD; }
    }
    litterUpdate(0, true); meshDirty.fill(false); tileDirty.forEach(function (t) { t.fill(0); });
    // share of an area's leaves that are out of the garden for good (not on the ground, not in the sack)
    this.share = function (ai) { return Math.max(0, Math.min(1, 1 - (this.alive[ai] * this.w[ai] + pend(ai)) / A[ai].units)); };

    /* ---------- one step ---------- */
    var time = 0; this.onGone = null; this.moved = 0;
    var fullNow = [];
    // (glove: where the glove is, grab.js, which leaves picked up by hand go to; every other leaf on its way into the sack goes to `bag`)
    this.step = function (dt, bag, glove) {
      time += dt; var moved = 0, F = HOOKS.force, flowOn = WR.flowOn, SH = HOOKS.step, fl, stuck;
      for (var sh = 0; sh < SH.length; sh++) SH[sh](dt, X);
      for (var n = awakeN - 1; n >= 0; n--) {
        var i = awake[n], s = st[i];
        if (s === TOBAG && aux[i] === 1 && glove && glove.on) {   // swept along by the glove, or up after it once it has left the ground
          tmr[i] += dt; var own = (i * 37 % 101) / 101, gx = px[i] - glove.x, gz = pz[i] - glove.z, kg;
          if (glove.lift) { kg = 1 - Math.exp(-dt * (4 + tmr[i] * 60)); px[i] -= gx * kg; pz[i] -= gz * kg; py[i] += (glove.y - py[i]) * kg; pit[i] += dt * (3 + own * 9); rol[i] += dt * (own - 0.5) * 12; }
          else {
            // side: how far it lies to one side of the middle. The glove pushes along what it reaches, towards where the heap is to be; the front and back close in
            var side = gx * glove.rx + gz * glove.rz, along = gx * -glove.rz + gz * glove.rx, was = side; if (side > glove.s) side = glove.s + (side - glove.s) * Math.exp(-dt * 30);
            if (tmr[i] > 0.10) { kg = 1 - Math.exp(-dt * (4 + own * 5)); along -= along * kg; side += (glove.e - side) * kg * (side < glove.e ? 0.9 : 0.25); if (side > glove.s - 0.12) py[i] += (glove.y + 0.03 + own * 0.20 - py[i]) * (1 - Math.exp(-dt * 10)); }
            kg = Math.min(1, Math.abs(was - side) * 14); px[i] = glove.x + side * glove.rx - along * glove.rz; pz[i] = glove.z + side * glove.rz + along * glove.rx; pit[i] += kg * (0.4 + own); yaw[i] += kg * (own - 0.5) * 2; rol[i] += kg * (0.5 - own) * 1.6;
          }
          if (tmr[i] > 0.27 + own * 0.06) { var arg = area[i]; kill(i); if (self.onGone) self.onGone(arg, self.w[arg], 'bag', i, true); } else write(i, 1);
          continue;
        }
        if (s === TOBAG) {
          tmr[i] += dt; var k = Math.min(1, dt * 14);
          px[i] += (bag.x - px[i]) * k; py[i] += (bag.y - py[i]) * k; pz[i] += (bag.z - pz[i]) * k; pit[i] += dt * 9; yaw[i] += dt * 7;
          if (tmr[i] > 0.24) { var ar = area[i]; kill(i); if (self.onGone) self.onGone(ar, self.w[ar], 'bag', i); } else write(i, 1 - tmr[i] * 2.4);
          continue;
        }
        if (s === SINK) {
          tmr[i] += dt; py[i] -= dt * 1.1; yaw[i] += dt * 8; var ch = CH[aux[i]]; px[i] += (ch.x - px[i]) * dt * 5; pz[i] += (ch.z - pz[i]) * dt * 5;
          if (tmr[i] > 0.32) { var ar2 = area[i]; kill(i); if (ch.kind === 'net') self.netArrived(aux[i]); if (self.onGone) self.onGone(ar2, self.w[ar2], ch.kind === 'net' ? 'net' : 'chute', aux[i]); } else write(i, 1 - tmr[i] * 2.6);
          continue;
        }
        var c = lcell[i], ry = rest(i), ground = py[i] <= ry + 0.004, f;
        fl = flowOn && flow[c] === 1; stuck = false;
        if (ground) {
          py[i] = ry; if (vy[i] < 0) vy[i] = 0;
          f = 1 / (1 + FR[gtype[c]] * dt); vx[i] *= f; vz[i] *= f; spin[i] *= f;
          var kk = Math.min(1, dt * 9); pit[i] += (rp[i] - pit[i]) * kk; rol[i] += (rr[i] - rol[i]) * kk;
          // moving water carries what floats on it along with its current
          if (fl) { var kc = Math.min(1, dt * 3); vx[i] += (curX[c] - vx[i]) * kc; vz[i] += (curZ[c] - vz[i]) * kc; }
        } else {
          vy[i] -= 4.6 * dt; f = 1 / (1 + 1.5 * dt); vx[i] *= f; vz[i] *= f; vy[i] *= 1 / (1 + 2.4 * dt);
          var ph = time * 5.3 + i; vx[i] += Math.sin(ph) * 0.7 * dt; vz[i] += Math.cos(ph * 1.3) * 0.7 * dt;
          pit[i] += (spin[i] * .9 + 1.5) * dt; rol[i] += spin[i] * .6 * dt;
        }
        if (F !== null) F(i, dt, X);
        yaw[i] += spin[i] * dt;
        var sp2 = vx[i] * vx[i] + vz[i] * vz[i];
        if (sp2 > 1e-5 || !ground) {
          var mvx = vx[i] * dt, mvz = vz[i] * dt, mv = mvx * mvx + mvz * mvz;
          if (mv > MAXSTEP * MAXSTEP) { mv = MAXSTEP / Math.sqrt(mv); mvx *= mv; mvz *= mv; }   // never more than one cell a step, so nothing skips through a wall
          // (rounded to what the arrays can hold first, so the cell tested is the cell the leaf really ends in)
          var nx = Math.fround(px[i] + mvx), nz = Math.fround(pz[i] + mvz), c1 = cellOf(nx, pz[i]);
          if (c1 < 0 || solid[c1]) { vx[i] *= -0.12; nx = px[i]; }
          var c2 = cellOf(nx, nz);
          if (c2 < 0 || solid[c2]) { vz[i] *= -0.12; nz = pz[i]; c2 = cellOf(nx, nz); if (c2 < 0 || solid[c2]) { nx = px[i]; c2 = c; } }
          py[i] += vy[i] * dt;
          if (c2 !== c) {
            var full = cnt[c2] >= HARD || ((ground || py[i] < BASE + cnt[c2] * LH) && cnt[c2] >= CAP && cnt[c2] >= cnt[c]);
            if (full) { var t = vx[i]; vx[i] = vz[i] * (i & 1 ? .5 : -.5); vz[i] = t * (i & 1 ? -.5 : .5); nx = px[i]; nz = pz[i]; }
            else { unlink(i); link(i, c2); if (fl && ((c2 % GW) - (c % GW)) * curX[c] + (((c2 / GW) | 0) - ((c / GW) | 0)) * curZ[c] > 0) wakeWater(c); c = c2; }
          }
          if (fl) { var ddx = nx - px[i], ddz = nz - pz[i]; stuck = ddx * ddx + ddz * ddz < 4e-8; }   // held against a bank by the current
          px[i] = nx; pz[i] = nz; ry = rest(i); if (py[i] < ry) py[i] = ry;
          moved += Math.sqrt(sp2);
          if (inlet[c] >= 0 && py[i] < 0.22 && catches(inlet[c])) { st[i] = SINK; tmr[i] = 0; aux[i] = inlet[c]; unlink(i); if (flowOn && flow[c] === 1) wakeWater(c); self.touched[area[i]] = true; continue; }
        }
        if (ground && (sp2 < 0.004 || stuck)) {
          idle[i] += dt;
          if (idle[i] > 0.3) {
            // too high on the heap? slide off onto the lowest neighbour
            var low = -1, lc = cnt[c] - 4;
            if (rank[i] >= cnt[c] - 2 && cnt[c] > 5) { var nb = [c - 1, c + 1, c - GW, c + GW]; for (var q = 0; q < 4; q++) { var d = nb[(q + i) & 3]; if (d >= 0 && d < solid.length && !solid[d] && cnt[d] < lc) { lc = cnt[d]; low = d; } } }
            if (low >= 0) { var dd = low - c; vx[i] = dd === 1 ? 1.1 : dd === -1 ? -1.1 : 0; vz[i] = dd === GW ? 1.1 : dd === -GW ? -1.1 : 0; idle[i] = 0; }
            else { st[i] = SLEEP; vx[i] = vz[i] = vy[i] = spin[i] = 0; pit[i] = rp[i]; rol[i] = rr[i]; unawake(i); }
          }
        } else idle[i] = 0;
        write(i);
      }
      this.moved = moved; litterUpdate(dt);
      if (fullNow.length) { for (var fk = 0; fk < fullNow.length; fk++) if (!netH[fullNow[fk]]) netH[fullNow[fk]] = WR.block(netCells(fullNow[fk]), { player: false, seal: false, leaves: self }); fullNow.length = 0; }
      for (var m = 0; m < meshes.length; m++) {
        if (!meshDirty[m]) continue; meshDirty[m] = false;
        var at = meshes[m].instanceMatrix, td = tileDirty[m], ts = tileStart[m], from = -1;
        for (var t2 = 0; t2 <= TILES; t2++) {
          var on = t2 < TILES && td[t2] === 1; if (on) td[t2] = 0;
          if (on && from < 0) from = ts[t2]; else if (!on && from >= 0) { if (ts[t2] > from) at.addUpdateRange(from * 16, (ts[t2] - from) * 16); from = -1; }
        }
        at.needsUpdate = true;
      }
    };

    // a leaf has just moved on downstream out of cell c: the ones queued behind it (upstream, asleep because they were
    // held up) wake and move up. Only moves with the current do this, so a pile jostling sideways still settles.
    function wakeWater(c) {
      var i0 = c % GW, j0 = (c / GW) | 0, ux = curX[c], uz = curZ[c], i2, j2, ni, nj, d, l;
      for (j2 = -1; j2 <= 1; j2++) for (i2 = -1; i2 <= 1; i2++) {
        if (i2 * ux + j2 * uz >= 0) continue; ni = i0 + i2; nj = j0 + j2; if (ni < 0 || nj < 0 || ni >= GW || nj >= GH) continue;
        d = ni + nj * GW; if (flow[d] !== 1) continue; for (l = head[d]; l >= 0; l = next[l]) wake(l); }
    }

    /* Nets: a collector of kind 'net' takes leaves until it holds `cap` of them (state.nets[k].n, kept by game.js), then
       its cells turn solid for the leaves, which pile up against it, until it is emptied (emptyNet). Chutes take all. */
    var inFlight = [];
    function catches(k) {
      var d = CH[k]; if (d.kind !== 'net' || !d.cap) return true;
      var nt = state.nets && state.nets[k], n = (nt ? nt.n : 0) + (inFlight[k] || 0);   // the leaves on their way in count too
      if (n >= d.cap) { if (fullNow.indexOf(k) < 0) fullNow.push(k); return false; }
      inFlight[k] = (inFlight[k] || 0) + 1; if (n + 1 >= d.cap && fullNow.indexOf(k) < 0) fullNow.push(k);
      return true;
    }
    function netCells(k) { var d = CH[k], h = d.half || WR.CHUTE_HALF; return WR.rectCells(d.x - h, d.x + h, d.z - h, d.z + h); }
    this.netArrived = function (k) { if (inFlight[k] > 0) inFlight[k]--; };
    this.emptyNet = function (k) { if (netH[k]) { WR.unblock(netH[k]); netH[k] = null; } };
    // after loading: nets that are already full are blocked at the end of the first step
    CH.forEach(function (d, k) { if (d.kind === 'net' && d.cap && state.nets && state.nets[k] && state.nets[k].n >= d.cap && !netH[k]) fullNow.push(k); });

    /* ---------- what tools do to leaves ---------- */
    function eachIn(x0, z0, x1, z1, fn) {
      var i0 = Math.max(0, Math.floor((x0 - X0) / CELL)), i1 = Math.min(GW - 1, Math.floor((x1 - X0) / CELL)), j0 = Math.max(0, Math.floor((z0 - Z0) / CELL)), j1 = Math.min(GH - 1, Math.floor((z1 - Z0) / CELL));
      for (var j = j0; j <= j1; j++) for (var ii = i0; ii <= i1; ii++) { var c = ii + j * GW; if (!cnt[c]) continue; for (var l = head[c]; l >= 0;) { var nl = next[l]; fn(l); l = nl; } }
    }
    function freeDist(ox, oz, dx, dz, max) { for (var d = 0.2; d < max; d += 0.2) { var c = cellOf(ox + dx * d, oz + dz * d); if (c < 0 || solid[c]) return d; } return max; }
    this.freeDist = freeDist;
    // blower: a cone from (ox,oy,oz) along (dx,dy,dz). Force fades with distance and with angle off the middle; walls stop it.
    var BINS_N = 13, reach = new Float32Array(BINS_N);
    this.blow = function (ox, oy, oz, dx, dy, dz, range, half, power, dt) {
      var hl = Math.hypot(dx, dz) || 1, hx = dx / hl, hz = dz / hl, base = Math.atan2(hz, hx), cosH = Math.cos(half), b, hit = 0;
      for (b = 0; b < BINS_N; b++) { var an = base + (b / (BINS_N - 1) * 2 - 1) * half; reach[b] = freeDist(ox, oz, Math.cos(an), Math.sin(an), range) + 0.2; }
      var ex = ox + dx * range, ez = oz + dz * range, pad = Math.sin(half) * range + .3;
      eachIn(Math.min(ox, ex) - pad, Math.min(oz, ez) - pad, Math.max(ox, ex) + pad, Math.max(oz, ez) + pad, function (l) {
        if (st[l] > AWAKE) return;
        var lx = px[l] - ox, ly = py[l] - oy, lz = pz[l] - oz, d = Math.sqrt(lx * lx + ly * ly + lz * lz); if (d > range || d < 0.05) return;
        var ca = (lx * dx + ly * dy + lz * dz) / d; if (ca < cosH) return;
        var ang = Math.atan2(lz, lx) - base; if (ang > Math.PI) ang -= 6.283; else if (ang < -Math.PI) ang += 6.283;
        var bi = Math.round((ang / half * .5 + .5) * (BINS_N - 1)); if (bi < 0) bi = 0; else if (bi >= BINS_N) bi = BINS_N - 1;
        if (Math.hypot(lx, lz) > reach[bi]) return;
        var fd = 1 - d / range, fa = (ca - cosH) / (1 - cosH), f = power * Math.pow(fd, 1.25) * (0.25 + 0.75 * fa) * dt, hd = Math.hypot(lx, lz) || 1;
        // leaves low in a heap are sheltered by the ones on top
        var cov = cnt[lcell[l]] - 1 - rank[l]; if (cov > 2) f *= 2 / cov;
        wake(l); vx[l] += (hx * .72 + lx / hd * .28) * f; vz[l] += (hz * .72 + lz / hd * .28) * f;
        vy[l] += f * (0.3 + ((l * 7919) % 13) / 13 * 0.55); spin[l] += (((l * 31) % 17) / 8.5 - 1) * f * 4; hit++;
        self.touched[area[l]] = true;
      });
      return hit;
    };
    // rake: leaves under the head (a line from a to b, `rad` thick) are carried along with it at (hvx,hvz)
    this.rake = function (ax, az, bx, bz, rad, hvx, hvz) {
      var ex = bx - ax, ez = bz - az, el = ex * ex + ez * ez || 1, hit = 0;
      eachIn(Math.min(ax, bx) - rad, Math.min(az, bz) - rad, Math.max(ax, bx) + rad, Math.max(az, bz) + rad, function (l) {
        if (st[l] > AWAKE) return;
        var t = ((px[l] - ax) * ex + (pz[l] - az) * ez) / el; t = t < 0 ? 0 : t > 1 ? 1 : t;
        var qx = px[l] - (ax + ex * t), qz = pz[l] - (az + ez * t); if (qx * qx + qz * qz > rad * rad) return;
        if (py[l] > 0.5) return;
        wake(l); var j = ((l * 131) % 11) / 11 - .5; vx[l] = hvx * (1 + j * .12) ; vz[l] = hvz * (1 + j * .12); spin[l] += j * 3; if (vy[l] < .3 && (l & 7) === 0) vy[l] += .5; hit++;
        self.touched[area[l]] = true;
      });
      return hit;
    };
    // how much sack the leaves on their way into it will take
    this.coming = function () { var s = 0; for (var n = 0; n < awakeN; n++) if (st[awake[n]] === TOBAG) s += self.fill[area[awake[n]]]; return s; };
    // what leaf i looks like: which of the four shapes, and its colour
    this.look = function (i) { var c = meshes[meshOf[i]].instanceColor.array, k = slot[i] * 3; return { shape: shape[i], r: c[k], g: c[k + 1], b: c[k + 2] }; };
    // hands: the nearest leaves inside the circle fly to the sack. Returns how many were taken.
    var cand = [];
    // (`reachOver`: for the last few leaves of a garden the clear-line rule is dropped, so none can be stranded behind a bench)
    this.scoop = function (cx, cz, rad, max, ex, ez, reachOver) {
      cand.length = 0;
      eachIn(cx - rad, cz - rad, cx + rad, cz + rad, function (l) { if (st[l] > AWAKE) return; var d = (px[l] - cx) * (px[l] - cx) + (pz[l] - cz) * (pz[l] - cz); if (d < rad * rad) cand.push(l, d); });
      var took = 0;
      while (took < max && cand.length) {
        var best = 1, k; for (k = 3; k < cand.length; k += 2) if (cand[k] < cand[best]) best = k;
        var l = cand[best - 1]; cand[best - 1] = cand[cand.length - 2]; cand[best] = cand[cand.length - 1]; cand.length -= 2;
        var dx = px[l] - ex, dz = pz[l] - ez, d = Math.hypot(dx, dz) || 1; if (!reachOver && freeDist(ex, ez, dx / d, dz / d, d) < d - 0.05) continue;
        if (st[l] === SLEEP) { st[l] = AWAKE; aidx[l] = awakeN; awake[awakeN++] = l; }
        unlink(l); st[l] = TOBAG; aux[l] = 1; tmr[l] = 0; took++; self.touched[area[l]] = true;
      }
      return took;
    };
    // walking through leaves kicks them along
    this.kick = function (x, z, rad, kx, kz) {
      eachIn(x - rad, z - rad, x + rad, z + rad, function (l) {
        if (st[l] > AWAKE) return; var qx = px[l] - x, qz = pz[l] - z, d2 = qx * qx + qz * qz; if (d2 > rad * rad) return;
        if (cnt[lcell[l]] - 1 - rank[l] > 3) return;
        wake(l); var d = Math.sqrt(d2) || 1; vx[l] += kx * .55 + qx / d * .5; vz[l] += kz * .55 + qz / d * .5; if (py[l] < .1) vy[l] += .35 + ((l * 13) % 7) * .05; spin[l] += ((l % 5) - 2) * 1.2;
        self.touched[area[l]] = true;
      });
    };
    // landing in leaves: they jump up and outward from the feet
    this.burst = function (x, z, rad, power) {
      eachIn(x - rad, z - rad, x + rad, z + rad, function (l) {
        if (st[l] > AWAKE) return; var qx = px[l] - x, qz = pz[l] - z, d = Math.sqrt(qx * qx + qz * qz); if (d > rad) return;
        var k = power * (1 - d / rad * 0.6), j = ((l * 97) % 23) / 23; wake(l); d = d || 1;
        vx[l] += qx / d * k * (1.2 + j); vz[l] += qz / d * k * (1.2 + j); vy[l] += k * (1.1 + j * 1.4); spin[l] += (j - .5) * 14; self.touched[area[l]] = true;
      });
    };
    // chutes with the Draught grates reward draw nearby leaves in
    this.pull = function (x, z, rad, power, dt) {
      eachIn(x - rad, z - rad, x + rad, z + rad, function (l) {
        if (st[l] > AWAKE) return; var qx = x - px[l], qz = z - pz[l], d = Math.hypot(qx, qz); if (d > rad || d < .01) return;
        wake(l); var f = power * (1 - d / rad * .6) * dt / d; vx[l] += qx * f; vz[l] += qz * f;
      });
    };
    // the nearest few leaves that belong to an area and are still on the ground: for the leaf finder
    this.nearest = function (x, z, ai, n, out) {
      out.length = 0; var first = 0, k; for (k = 0; k < ai; k++) first += counts[k];
      for (k = first; k < first + counts[ai]; k++) { if (st[k] !== SLEEP && st[k] !== AWAKE) continue; var d = (px[k] - x) * (px[k] - x) + (pz[k] - z) * (pz[k] - z);
        if (out.length < n * 3) out.push(px[k], pz[k], d); else { var worst = 2; for (var q = 5; q < out.length; q += 3) if (out[q] > out[worst]) worst = q; if (d < out[worst]) { out[worst - 2] = px[k]; out[worst - 1] = pz[k]; out[worst] = d; } } }
      return out;
    };
    this.eachAlive = function (fn, stride) { for (var k = 0; k < N; k += stride || 1) if (st[k] === SLEEP || st[k] === AWAKE) fn(px[k], pz[k], area[k]); };
    this.countIn = function (x, z, rad) { var n = 0; eachIn(x - rad, z - rad, x + rad, z + rad, function (l) { if (st[l] <= AWAKE && (px[l] - x) * (px[l] - x) + (pz[l] - z) * (pz[l] - z) < rad * rad) n++; }); return n; };
    // test scripts only: take every leaf of an area off the ground except `keep` of them
    this._testClear = function (ai, keep) { var first = 0, k, left = 0; for (k = 0; k < ai; k++) first += counts[k]; for (k = first; k < first + counts[ai]; k++) if (st[k] === SLEEP || st[k] === AWAKE || st[k] === HELD) { if (left < keep) left++; else kill(k); } self.touched[ai] = true; };
    this._cellOfLeaf = function (k) { return st[k] === SLEEP || st[k] === AWAKE ? lcell[k] : -1; };
    this.dispose = function () { scene.remove(litter); litGeo.dispose(); litTex.dispose(); litMap.dispose(); litter.material.dispose(); meshes.forEach(function (m) { scene.remove(m); m.dispose && m.dispose(); }); geos.forEach(function (g) { g.dispose(); }); mat.dispose(); };

    /* ---------- the extension object (leaves.X): what a story's code can use ----------
       Leaf i is one index into the arrays. Its state st[i] is DEAD (gone for good), SLEEP (resting, costs nothing),
       AWAKE (moving), TOBAG (flying into the sack), SINK (going down a chute or into a net) or HELD (off the ground,
       not drawn, still counted: see hold and release). A resting leaf lies in one grid cell (lcell[i]); the leaves of a
       cell are a list (head[c], next[i]), cnt[c] of them, and rank[i] is how high in that cell's stack leaf i lies. */
    // the free cell nearest to cell c (within R cells), or -1; a cell already HARD-full is passed over
    function freeNear(c, R) {
      if (c < 0) return -1;
      var i0 = c % GW, j0 = (c / GW) | 0, best = -1, bd = 1e9, r, i2, j2, d;
      for (r = 0; r <= R; r++) {
        for (j2 = -r; j2 <= r; j2++) for (i2 = -r; i2 <= r; i2++) {
          if (Math.abs(i2) !== r && Math.abs(j2) !== r) continue;
          var ni = i0 + i2, nj = j0 + j2; if (ni < 0 || nj < 0 || ni >= GW || nj >= GH) continue;
          d = ni + nj * GW; if (solid[d] || cnt[d] >= HARD) continue;
          var dd = i2 * i2 + j2 * j2; if (dd < bd) { bd = dd; best = d; }
        }
        if (best >= 0) return best;
      }
      return -1;
    }
    function clampCell(x, z) { return cellOf(Math.max(X0 + .01, Math.min(X0 + GW * CELL - .01, x)), Math.max(Z0 + .01, Math.min(Z0 + GH * CELL - .01, z))); }
    // a leaf can end up outside the area its mesh was sized for: grow that mesh's bounds so it is never culled wrongly
    var vtmp = new THREE.Vector3();
    function widen(i) { var bs = meshes[meshOf[i]].boundingSphere; vtmp.set(px[i], py[i], pz[i]); if (bs.distanceToPoint(vtmp) > -1) { bs.radius += 1; bs.expandByPoint(vtmp); } }
    // put a resting leaf somewhere else at once (false if (x, z) is blocked)
    function move(i, x, z) {
      var s = st[i]; if (s !== SLEEP && s !== AWAKE) return false; var c = cellOf(x, z); if (c < 0 || solid[c]) return false;
      unlink(i); px[i] = x; pz[i] = z; link(i, c); if (s === SLEEP || py[i] < rest(i)) py[i] = rest(i); write(i); widen(i); self.touched[area[i]] = true; return true;
    }
    // take a leaf off the ground and keep it, held by `h` (a number 0..65533 the story chooses: a tree, a bird)
    function hold(i, h) {
      var s = st[i]; if (s !== SLEEP && s !== AWAKE) return false;
      unawake(i); if (lcell[i] >= 0) unlink(i); st[i] = HELD; holder[i] = h; heldN[h] = (heldN[h] || 0) + 1;
      vx[i] = vy[i] = vz[i] = spin[i] = 0; write(i, 0); self.touched[area[i]] = true; return true;
    }
    // let a held leaf go at (x, y, z) with a speed: it falls and tumbles like any other (a blocked spot: the nearest free one)
    function release(i, x, y, z, ax, ay, az) {
      if (st[i] !== HELD) return false;
      var c = cellOf(x, z); if (c < 0 || solid[c]) { c = freeNear(c >= 0 ? c : clampCell(x, z), 40); if (c < 0) return false; x = WR.cellX(c); z = WR.cellZ(c); }
      heldN[holder[i]]--; px[i] = x; pz[i] = z; link(i, c); py[i] = Math.max(y, rest(i));
      vx[i] = ax || 0; vy[i] = ay || 0; vz[i] = az || 0; spin[i] = ((i % 7) - 3) * 1.5; pit[i] = rp[i]; rol[i] = rr[i];
      st[i] = SLEEP; wake(i); write(i); widen(i); self.touched[area[i]] = true; return true;
    }
    // send a leaf into the sack (as a grab does; the story makes sure there is room)
    function toBag(i) {
      var s = st[i]; if (s !== SLEEP && s !== AWAKE) return false;
      if (s === SLEEP) { st[i] = AWAKE; aidx[i] = awakeN; awake[awakeN++] = i; }
      unlink(i); st[i] = TOBAG; aux[i] = 0; tmr[i] = 0; self.touched[area[i]] = true; return true;
    }
    // a leaf gone for good, paid for as `how` ('chute' pays at once; game.js treats any other word the same way)
    function collect(i, how, idx) { if (st[i] === DEAD) return false; var ar = area[i]; self.touched[ar] = true; kill(i); if (self.onGone) self.onGone(ar, self.w[ar], how || 'chute', idx == null ? -1 : idx); return true; }
    // cells that have just turned solid: their leaves move to the nearest free cell and wake
    this.evict = function (cells) {
      for (var k = 0; k < cells.length; k++) { var c = cells[k]; if (c < 0 || !solid[c] || !cnt[c]) continue;
        for (var l = head[c]; l >= 0;) { var nl = next[l], d = freeNear(c, 40);
          if (d >= 0) { unlink(l); px[l] = WR.cellX(d) + (((l * 37) % 17) / 17 - .5) * CELL * .7; pz[l] = WR.cellZ(d) + (((l * 53) % 19) / 19 - .5) * CELL * .7; link(l, d); py[l] = rest(l); wake(l); write(l); widen(l); }
          l = nl; } }
    };
    // wake the leaves within r cells of these cells (after a block is taken away, so they can move into the space)
    this.wakeNear = function (cells, r) {
      r = r == null ? 1 : r;
      for (var k = 0; k < cells.length; k++) { var c = cells[k], i0 = c % GW, j0 = (c / GW) | 0;
        for (var j2 = -r; j2 <= r; j2++) for (var i2 = -r; i2 <= r; i2++) { var ni = i0 + i2, nj = j0 + j2; if (ni < 0 || nj < 0 || ni >= GW || nj >= GH) continue; for (var l = head[ni + nj * GW]; l >= 0; l = next[l]) wake(l); } }
    };
    function wakeRect(x0, z0, x1, z1) { eachIn(x0, z0, x1, z1, wake); }
    function heldIn(h) { var out = []; for (var k = 0; k < N; k++) if (st[k] === HELD && holder[k] === h) out.push(k); return out; }
    // how many leaves each holder has, by area (a new Leaves made for another quality takes this as `carry`)
    this.heldTally = function () { var by = {}; for (var k = 0; k < N; k++) if (st[k] === HELD) { var h = holder[k]; (by[h] = by[h] || A.map(function () { return 0; }))[area[k]]++; } return { counts: counts.slice(), by: by }; };
    var X = this.X = {
      N: N, counts: counts, firstOf: firstOf, w: this.w, fill: this.fill, alive: this.alive, touched: this.touched,
      px: px, py: py, pz: pz, vx: vx, vy: vy, vz: vz, yaw: yaw, pit: pit, rol: rol, spin: spin, scl: scl, st: st, area: area, holder: holder,
      lcell: lcell, head: head, next: next, cnt: cnt, rank: rank,
      DEAD: DEAD, SLEEP: SLEEP, AWAKE: AWAKE, TOBAG: TOBAG, SINK: SINK, HELD: HELD, CAP: CAP, HARD: HARD, LH: LH, BASE: BASE,
      CELL: CELL, GW: GW, GH: GH, X0: X0, Z0: Z0,
      cellOf: cellOf, eachIn: eachIn, freeDist: freeDist, freeNear: freeNear, wake: wake, draw: write, rest: rest, move: move, hold: hold, release: release,
      toBag: toBag, collect: collect, evict: this.evict, wakeNear: this.wakeNear, wakeRect: wakeRect, heldIn: heldIn,
      heldCount: function (h) { return heldN[h] || 0; }, widen: widen, awakeCount: this.awakeCount, isAwake: function (i) { return aidx[i] >= 0; }, time: function () { return time; }
    };

    /* ---------- after loading ---------- */
    // leaves that lie on moving water are carried off at once
    if (WR.flowOn) for (var fi = 0; fi < N; fi++) if (st[fi] === SLEEP && flow[lcell[fi]] === 1) wake(fi);
    var heldBefore = 0, hk; for (hk in heldN) heldBefore += heldN[hk];
    if (carry) {
      // the same share of each area's leaves stays with each holder
      for (hk in carry.by) for (var ca = 0; ca < A.length; ca++) {
        var keepN = Math.round((carry.by[hk][ca] || 0) * counts[ca] / (carry.counts[ca] || counts[ca]));
        for (var ck = firstOf[ca] + counts[ca] - 1; ck >= firstOf[ca] && keepN > 0; ck--) if (st[ck] === SLEEP && hold(ck, +hk)) keepN--;
      }
    } else if (PLAN.leafStart) pristine.forEach(function (ai) { PLAN.leafStart(ai, X); self.touched[ai] = false; });
    var heldAfter = 0; for (hk in heldN) heldAfter += heldN[hk];
    if (heldAfter !== heldBefore) litterUpdate(0, true);
  }
  WR.Leaves = Leaves;

  /* Loose leaves that are only for show: the ones poured out of the sack, puffs at a chute, a few drifting off the trees. */
  function Fx(scene, max) {
    var geo = leafGeo(2), mesh = new THREE.InstancedMesh(geo, leafMaterial(), max);
    mesh.frustumCulled = false; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(mesh);
    var P = [], m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3(), col = new THREE.Color(), nextSlot = 0;
    for (var i = 0; i < max; i++) { P.push({ life: 0 }); m4.makeScale(0, 0, 0); mesh.setMatrixAt(i, m4); mesh.setColorAt(i, col.set('#c8822c')); }
    this.spawn = function (x, y, z, vx, vy, vz, life, color, size, floorY) {
      var p = P[nextSlot]; p.x = x; p.y = y; p.z = z; p.vx = vx; p.vy = vy; p.vz = vz; p.life = p.max = life; p.s = size || .24; p.a = Math.random() * 6; p.b = Math.random() * 6; p.fl = floorY == null ? -1 : floorY;
      mesh.setColorAt(nextSlot, col.set(color).convertSRGBToLinear()); mesh.instanceColor.needsUpdate = true; nextSlot = (nextSlot + 1) % max;
    };
    this.step = function (dt) {
      var any = false;
      for (var i = 0; i < max; i++) { var p = P[i]; if (p.life <= 0) continue; any = true; p.life -= dt;
        p.vy -= 4.5 * dt; p.vx *= 1 - dt; p.vz *= 1 - dt; p.vy *= 1 - 1.8 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.a += dt * 5; p.b += dt * 3.3;
        if (p.y < p.fl) { p.y = p.fl; p.vx = p.vz = 0; }
        var k = p.life <= 0 ? 0 : Math.min(1, p.life * 5) * p.s; e.set(p.a, p.b, p.a * .5); q.setFromEuler(e); v.set(p.x, p.y, p.z); sc.set(k, k, k); m4.compose(v, q, sc); mesh.setMatrixAt(i, m4); }
      if (any) mesh.instanceMatrix.needsUpdate = true;
    };
  }
  WR.Fx = Fx;
})();
