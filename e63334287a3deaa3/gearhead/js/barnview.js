/*
 * Idle Garage Tycoon's old barn, inside: the wreck on its blocks and your hands on it (the rules are in barn.js, the shapes in wrecks.js).
 *
 *   var V = GH.BarnView({ renderer, core, el: the #barn element, tr, sfx, buzz, drive(car id), done(), lang })
 *   V.open()  V.close()  V.isOpen()  V.frame(dt) (instead of the town's picture)  V.event(e) (core.ev's 'barn')  V.key(k, down)
 *
 * It is a scene of its own, drawn instead of the town while it is open, so a phone never draws both.
 *
 * SIX KINDS OF WORK, all with one finger or the mouse; well beside the car the same finger turns the view, but a drag that starts
 * on the floor and goes to the car works on it from where it gets there (heading). Turned by hand, the view comes back to what is
 * left a moment later (back). Every bit is kept at once (core.barn.bit), nothing can be failed and nothing runs out of time.
 *   clear            drag a thing off the car and let it fly; then hose off the mud (rubbing, see the next line)
 *   rust paint shine rub (paint: a coat of primer, then your color): a small 3D picture of where you have been (mask) turns one surface into the next, in the shader below.
 *                    The car has six sides; a side finishes itself once nearly all of it is done, then the car turns to the nearest one
 *                    left. Rub on without finding anything and it turns so that you see what is left (sight).
 *   dents            a ring closes on the dent: a tap in time is worth two
 *   engine bed wheels drag a part to its glowing place, then hold on each bolt and let go in the green
 *   seat             follow the dots with the needle
 */
(function (root) {
  'use strict';
  var GH = root.GH, D = GH.DATA, MK = root.MK, W = GH.Wrecks, PI = Math.PI, TAU = PI * 2;
  var CAR = {}; D.CARS.forEach(function (c) { CAR[c.id] = c; });
  // rubbing: how wide the tool is, and how much one pass does (rust and paint want going over)
  var RUB = { wash: [1.12, 330], rust: [0.78, 66], prime: [1.05, 330], paint: [0.84, 95], shine: [0.84, 84] }, FIT = { engine: 1, bed: 1, wheels: 1 }, STAND = { engine: 1, seat: 1 }, BUTTONS = 6;
  var SIDES = 6, CELL = 0.07, FULL = 0.87, OLD_SEAT = '#8b7d6a', BLOCKS = 0.2;
  // [name, what to do, what it says when done]
  var TEXT = {
    clear: ['Clear it out', 'Throw the junk off the car', 'All cleared!'], wash: ['Hose it down', 'Wash the mud off, side by side', 'All cleared!'], rust: ['Scrub off the rust', 'Rub the rust off, side by side', 'The rust is gone!'], dents: ['Knock out the dents', 'Tap when the ring meets the circle', 'Smooth as new!'],
    engine: ['Build the engine', 'Drag a part to the glow. Hold each bolt, let go in the green', 'It has a heart again!'], prime: ['Spray the primer', 'A gray coat first, so the paint holds', 'What a color!'], paint: ['Spray the paint', 'Pick a color and spray every side', 'What a color!'], bed: ['Build the bed', 'Drag a board to the glow. Hold each bolt, let go in the green', 'Ready to carry hay!'],
    seat: ['Sew the seat', 'Follow the dots with the needle', 'Soft and new!'], buttons: ['Button it down', 'Hold each button until it sits snug', 'Soft and new!'], wheels: ['Put it together', 'Drag a part to the glow. Hold each bolt, let go in the green', 'It stands on its own wheels!'], shine: ['Polish it', 'Rub until it gleams', 'Like a mirror!']
  };
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function near(a, b) { var d = (b - a) % TAU; return d > PI ? d - TAU : d < -PI ? d + TAU : d; }   // the short way round

  // ---------- the car's skin: rust, bare metal, paint and polish, one turning into the next where the mask says so
  var GLSL = [
    'uniform sampler3D uMask; uniform vec3 uMn, uSz; uniform vec2 uHalf; uniform float uFrom, uTo, uSide, uPulse; uniform vec3 uMud; uniform vec4 uDent[10]; varying vec3 vObj;',
    'float bh(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }',
    'float bn(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(bh(i), bh(i + vec3(1,0,0)), f.x), mix(bh(i + vec3(0,1,0)), bh(i + vec3(1,1,0)), f.x), f.y), mix(mix(bh(i + vec3(0,0,1)), bh(i + vec3(1,0,1)), f.x), mix(bh(i + vec3(0,1,1)), bh(i + vec3(1,1,1)), f.x), f.y), f.z); }',
    'vec4 bLook(float w, vec3 base, float n, out float rough){',
    '  if (w > 3.5) { rough = .85; return vec4(vec3(.50, .51, .51) * (.96 + .08 * bn(vObj * 40.)), 0.); }',
    '  if (w < -.5) { rough = 1.; float g = smoothstep(.52, .66, bn(vObj * 5.3)); return vec4(mix(uMud * (.72 + .5 * bn(vObj * 17.)), mix(uMud, vec3(.36, .47, .20), .75), g * .8), 0.); }',
    '  if (w < .5) { float s = smoothstep(.40, .54, n + .12 * bn(vObj * 9.) - .06); vec3 ru = mix(vec3(.47, .22, .10), vec3(.80, .42, .16), bn(vObj * 24.)); rough = .92; return vec4(mix(mix(base, vec3(.60, .55, .48), .5) * .82, ru, s), 0.); }',
    '  if (w < 1.5) { rough = .40; return vec4(vec3(.58, .62, .68) * (.88 + .18 * bn(vObj * vec3(60., 60., 7.))), .45); }',
    '  if (w < 2.5) { rough = .62; return vec4(mix(base, vec3(.85), .10), 0.); }',
    '  rough = .2; return vec4(base, .14); }'
  ].join('\n');
  function skin(env, u) {
    var m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, envMap: env, envMapIntensity: 0.72, side: THREE.DoubleSide });
    m.onBeforeCompile = function (s) {
      Object.assign(s.uniforms, u);
      s.vertexShader = 'varying vec3 vObj;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vObj = position;');
      s.fragmentShader = GLSL + '\n' + s.fragmentShader
        .replace('#include <color_fragment>', '#include <color_fragment>\n float bN = bn(vObj * 3.1) * .62 + bn(vObj * 8.7) * .38, bR0, bR1, bK = smoothstep(.40, .60, texture(uMask, (vObj - uMn) / uSz).r + (bn(vObj * 11.) - .5) * .3);\n vec4 bA = bLook(uFrom, diffuseColor.rgb, bN, bR0), bB = bLook(uTo, diffuseColor.rgb, bN, bR1), bC = mix(bA, bB, bK); float bRust = (1. - step(.5, uFrom)) * (1. - bK * step(-.5, uFrom));\n diffuseColor.rgb = bC.rgb;')
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(bR0, bR1, bK);')
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor = bC.a;')
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n { float h = bRust * bn(vObj * 26.) * .006, sh = 0.; for (int i = 0; i < 10; i++) { float q = distance(vObj, uDent[i].xyz) / .24; float d = uDent[i].w * exp(-q * q * 3.); h -= d * .075; sh += d; }\n  vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1) * faceDirection; vec3 gr = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2); normal = normalize(abs(det) * normal - gr); diffuseColor.rgb *= 1. - .35 * min(1., sh); }')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n { float a = floor(atan(vObj.x / uHalf.x, vObj.z / uHalf.y) / 6.2831853 * 6. + .5); if (a < -.5) a += 6.; if (abs(a - uSide) < .5) totalEmissiveRadiance += vec3(1., .92, .6) * uPulse * (1. - bK); }');
    };
    return m;
  }

  // ---------- rays against a bag of triangles: quick enough for every move of a finger
  function Tris(list) {   // list: [name, geometry]
    var P = [], who = [];
    list.forEach(function (q) { var g = q[1], p = g.attributes.position.array, ix = g.index ? g.index.array : null, n = ix ? ix.length : p.length / 3; for (var i = 0; i < n; i++) { var v = (ix ? ix[i] : i) * 3; P.push(p[v], p[v + 1], p[v + 2]); if (i % 3 === 0) who.push(q[0]); } });
    this.p = new Float32Array(P); this.who = who; this.n = who.length;
  }
  Tris.prototype.ray = function (ox, oy, oz, dx, dy, dz, min) {
    var p = this.p, best = 1e9, hit = -1;
    for (var i = 0, k = 0; i < this.n; i++, k += 9) {
      var ax = p[k], ay = p[k + 1], az = p[k + 2], ex = p[k + 3] - ax, ey = p[k + 4] - ay, ez = p[k + 5] - az, fx = p[k + 6] - ax, fy = p[k + 7] - ay, fz = p[k + 8] - az;
      var hx = dy * fz - dz * fy, hy = dz * fx - dx * fz, hz = dx * fy - dy * fx, a = ex * hx + ey * hy + ez * hz; if (a > -1e-9 && a < 1e-9) continue;
      var f = 1 / a, sx = ox - ax, sy = oy - ay, sz = oz - az, u = f * (sx * hx + sy * hy + sz * hz); if (u < 0 || u > 1) continue;
      var qx = sy * ez - sz * ey, qy = sz * ex - sx * ez, qz = sx * ey - sy * ex, v = f * (dx * qx + dy * qy + dz * qz); if (v < 0 || u + v > 1) continue;
      var t = f * (fx * qx + fy * qy + fz * qz); if (t > (min || 1e-4) && t < best) { best = t; hit = i; }
    }
    if (hit < 0) return null; var n = this.normal(hit); if (n.x * dx + n.y * dy + n.z * dz > 0) n.negate();
    return { t: best, p: new THREE.Vector3(ox + dx * best, oy + dy * best, oz + dz * best), n: n, who: this.who[hit] };
  };
  Tris.prototype.normal = function (i) { var p = this.p, k = i * 9, a = new THREE.Vector3(p[k + 3] - p[k], p[k + 4] - p[k + 1], p[k + 5] - p[k + 2]), b = new THREE.Vector3(p[k + 6] - p[k], p[k + 7] - p[k + 1], p[k + 8] - p[k + 2]); return a.cross(b).normalize(); };

  // n places for dents, the same every time: round the car, on the doors, the wings, the bonnet and the lid. Always n of them, or the
  // job could not be finished: where a lid has nothing to hit (an open car's seats), the dent goes on the side there
  function dents(all, sz, n) {
    var out = [];
    function far(h) { return out.every(function (d) { return d.p.distanceTo(h.p) > 0.3; }); }
    for (var i = 0; i < n; i++) {
      var best = null;
      for (var k = 0; k < 90 && !best; k++) {
        var top = (i % 4 === 3) === (k < 24), a = (i + 0.5 + (k % 2 ? 1 : -1) * k * 0.06) / n * TAU, sx = Math.sin(a), cz = Math.cos(a), h;
        if (top) h = all.ray(sx * sz.W * 0.24, 4, cz * sz.L * 0.36, 0, -1, 0); else h = all.ray(sx * sz.W * 0.5 + sx * 3, sz.belt * (0.62 + 0.16 * (i % 3)), cz * sz.L * 0.42 + cz * 3, -sx, 0, -cz);
        if (h && h.who === 'paint' && (top ? h.n.y > 0.6 : h.n.y < 0.75) && far(h)) best = h;
      }
      if (best) out.push(best);
    }
    return out;
  }

  GH.BarnView = function (o) {
    var B = o.core.barn, tr = o.tr, el = o.el, R = o.renderer, q = function (id) { return document.getElementById(id); };
    var scene = null, camera, mat, carM, shell = null, U, isOpen = false, t = 0;
    var car = null, job = null, phase = '', done = [], G = null, pendingEv = null;   // car: the wreck on the stand; job: what is being done; G: that kind of work's own things
    var cam = { az: 0.7, el: 0.3, d: 7, x: 0, y: 0.6, z: 0 }, want = { az: 0.7, el: 0.3, d: 7, x: 0, y: 0.6, z: 0 }, zoom = 1, ptr = null, held = {}, clip = { top: 0, low: 0 }, turned = false, idle = 0;
    var stage2 = false;   // the second half of a job in two: the hose after the junk, the paint after the primer
    var v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), carZ = 0, carY = 0, carYv = 0, combo = 0, soundT = 0;

    // ---------- the barn itself
    function build() {
      scene = new THREE.Scene(); scene.background = new THREE.Color('#5b3a26');
      camera = new THREE.PerspectiveCamera(36, 1, 0.08, 60); scene.add(camera);
      scene.add(new THREE.HemisphereLight(0xfff4e4, 0x9a8068, 0.62)); var s = new THREE.DirectionalLight(0xffeccb, 1.0); s.position.set(5, 8, 7); scene.add(s);
      mat = MK.mat({ env: 0.7, more: { envMap: GH.models.reflect } });
      var RN = MK.rand(5), WD = { r: 0.9 }, P = function (g, c, m) { return MK.paint(g, c, m || WD); }, mix = function (a, b) { return MK.mix ? MK.mix(a, b, RN()) : a; };
      var fl = []; for (var i = -8; i < 8; i++) for (var j = 0; j < 3; j++) fl.push(P(MK.at(MK.box(0.975, 0.08, 5.3, 0.02), i + 0.5, -0.04, -5.35 + j * 5.35 + (i % 2) * 0.0), mix('#8a6240', '#6f4c30')));
      fl.push(P(MK.at(MK.cube(16, 0.04, 16, 0), 0, -0.1, 0), '#4a301d')); scene.add(new THREE.Mesh(MK.join(fl), mat));
      // four walls; each is only drawn while the camera is on its inner side
      shell = [[0, -1], [1, 0], [0, 1], [-1, 0]].map(function (n, w) {
        var l = [], g = new THREE.Group(), k; for (k = 0; k < 16; k++) { if (w === 2 && k > 4 && k < 11) continue; l.push(P(MK.at(MK.cube(0.97, 5.4, 0.1, 0.01), k - 7.5, 2.7, 0), mix('#a24630', '#863626'))); }
        for (k = -8; k <= 8; k += 4) l.push(P(MK.at(MK.cube(0.24, 5.4, 0.2, 0.02), k, 2.7, 0.14), '#6d452a')); l.push(P(MK.at(MK.cube(16, 0.24, 0.2, 0.02), 0, 5.2, 0.14), '#6d452a'));
        if (w !== 2) l.push(P(MK.at(MK.cube(16, 0.2, 0.16, 0.02), 0, 1.5, 0.12), '#6d452a'));
        if (w === 0) {   // the workbench, with tools over it
          l.push(P(MK.at(MK.box(5, 0.12, 0.9, 0.03), -3, 0.95, 0.65), '#c98a4b')); [-5.3, -3, -0.7].forEach(function (x) { l.push(P(MK.at(MK.cube(0.14, 0.95, 0.7, 0.02), x, 0.47, 0.65), '#8a5a2e')); });
          l.push(P(MK.at(MK.box(3.6, 1.2, 0.06, 0.02), -3, 2.2, 0.2), '#e2c38f')); [[-4.3, '#e8322a'], [-3.8, '#c9d0d8'], [-3.3, '#ffb02e'], [-2.8, '#c9d0d8'], [-2.3, '#2f8cff'], [-1.8, '#c9d0d8']].forEach(function (p, z) { l.push(P(MK.at(MK.box(0.09, 0.5 + (z % 3) * 0.14, 0.05, 0.02), p[0], 2.1, 0.27), p[1]), P(MK.at(MK.box(0.24, 0.12, 0.07, 0.03), p[0], 2.42 + (z % 3) * 0.07, 0.27), '#8d949d', { r: 0.4, m: 0.6 })); });
          l.push(P(MK.at(MK.box(0.7, 0.4, 0.42, 0.04), -4.6, 1.2, 0.65), '#e8322a', { r: 0.4 })); [0, 1, 2].forEach(function (z) { l.push(P(MK.at(MK.turn([[0, 0], [0.13, 0], [0.13, 0.3], [0, 0.3]], 14), -2.4 + z * 0.4, 1.01, 0.6), ['#22c7b8', '#ff7fb0', '#ffd21f'][z], { r: 0.4 })); });
          l.push(P(MK.at(MK.box(1.6, 1.1, 0.06, 0.02), 4, 2.5, 0.16), '#8fd3ff', { r: 0.2, e: 0.5 }), P(MK.at(MK.cube(1.8, 0.1, 0.12, 0.01), 4, 3.1, 0.18), '#6d452a'), P(MK.at(MK.cube(1.8, 0.1, 0.12, 0.01), 4, 1.9, 0.18), '#6d452a'), P(MK.at(MK.cube(0.07, 1.2, 0.1, 0.01), 4, 2.5, 0.2), '#6d452a'));
        }
        if (w === 1 || w === 3) { for (k = 0; k < 5; k++) l.push(MK.at(W.toy('hay').clone(), (w === 1 ? 4.6 : -5) + (k % 3) * 1.24 - (k > 2 ? -0.6 : 0), 0.36 + (k > 2 ? 0.72 : 0), 0.75, 0, 0, 0, 1.95)); l.push(P(MK.at(MK.box(1.6, 1.1, 0.06, 0.02), w === 1 ? -3 : 3, 2.9, 0.1), '#8fd3ff', { r: 0.2, e: 0.5 })); }
        if (w === 1) for (k = 0; k < 3; k++) l.push(MK.at(W.toy('tyre').clone(), -5.6, 0.2 + k * 0.39, 0.8, 0, k, 0, 1.9)); if (w === 3) l.push(MK.at(W.toy('churn').clone(), -1.6, 0.3, 0.6, 0, 0, 0, 1.5), MK.at(W.toy('box').clone(), -0.6, 0.3, 0.7, 0, 0.3, 0, 1.7));
        if (w === 2) { l.push(P(MK.at(MK.cube(6.4, 4.6, 0.02, 0), 0, 2.3, -0.3), function (x, y) { return y < 1.1 ? '#8fd06a' : y < 1.35 ? '#5fae5a' : '#a6e0ff'; }, { r: 1, e: 0.55 })); [-3.2, 3.2].forEach(function (x) { l.push(P(MK.at(MK.cube(0.3, 4.8, 0.24, 0.02), x, 2.4, 0.1), '#fff4e0')); }); l.push(P(MK.at(MK.cube(6.7, 0.3, 0.24, 0.02), 0, 4.75, 0.1), '#fff4e0')); for (k = 5; k < 11; k++) l.push(P(MK.at(MK.cube(0.97, 0.7, 0.1, 0.01), k - 7.5, 5.05, 0), '#a9402b')); }
        g.add(new THREE.Mesh(MK.join(l), mat)); g.position.set(n[0] * 7.6, 0, n[1] * 7.6); g.rotation.y = Math.atan2(-n[0], -n[1]); g.userData.n = n; scene.add(g); return g;
      });
      parts = Bits(260); tool = tools(); scene.add(tool.g);
      // a soft shadow for the car and one for the stand
      var c2 = document.createElement('canvas'), cx = c2.getContext('2d'); c2.width = c2.height = 64; var gr = cx.createRadialGradient(32, 32, 4, 32, 32, 32); gr.addColorStop(0, 'rgba(40,18,8,.62)'); gr.addColorStop(0.55, 'rgba(40,18,8,.42)'); gr.addColorStop(1, 'rgba(40,18,8,0)'); cx.fillStyle = gr; cx.fillRect(0, 0, 64, 64);
      var sm = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c2), transparent: true, depthWrite: false }); shades = [0, 1].map(function () { var m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), sm); m.rotation.x = -PI / 2; m.position.y = 0.012; scene.add(m); return m; }); shades[1].position.z = 2.6;
    }
    var parts, tool, shades;

    // little boxes that fly: rust flakes, straw, sparks, paint, confetti
    function Bits(n) {
      var g = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial(), n), L = [], at = 0, M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(), C = new THREE.Color();
      g.frustumCulled = false; for (var i = 0; i < n; i++) { L.push({ l: 0 }); g.setColorAt(i, C.set('#fff')); } scene.add(g);
      return {
        add: function (p, k, cols, sp, size, up, life) { for (var i = 0; i < k; i++) { var b = L[at]; b.x = p.x; b.y = p.y; b.z = p.z; b.vx = (Math.random() - 0.5) * sp; b.vy = (Math.random() - 0.2) * sp + (up || 0); b.vz = (Math.random() - 0.5) * sp; b.l = b.m = (life || 0.8) * (0.6 + Math.random() * 0.7); b.s = size * (0.6 + Math.random() * 0.8); b.r = Math.random() * 6; g.setColorAt(at, C.set(cols[Math.floor(Math.random() * cols.length)])); at = (at + 1) % n; } g.instanceColor.needsUpdate = true; },
        step: function (dt) { for (var i = 0; i < n; i++) { var b = L[i], s = 0; if (b.l > 0) { b.l -= dt; b.vy -= 7 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (b.y < 0.02) { b.y = 0.02; b.vy *= -0.3; b.vx *= 0.8; b.vz *= 0.8; } s = b.s * Math.min(1, Math.max(0, b.l) / b.m * 2.5); } E.set(b.r + b.l * 5, b.r, b.l * 4); g.setMatrixAt(i, M4.compose(v1.set(b.x || 0, b.y || -9, b.z || 0), Q.setFromEuler(E), S.set(s, s, s * 0.5))); } g.instanceMatrix.needsUpdate = true; }
      };
    }
    // what your hand holds: a wire brush, a spray gun, a polishing pad, a rubber mallet
    function tools() {
      var g = new THREE.Group(), T = {}, P = MK.paint, WD = { r: 0.8 }, ST = { r: 0.35, m: 0.6 };
      T.rust = [P(MK.at(MK.box(0.13, 0.06, 0.3, 0.02), 0, 0.09, 0), '#c98a4b', WD), P(MK.at(MK.cube(0.11, 0.07, 0.26, 0.005), 0, 0.03, 0), '#aeb6c0', ST), P(MK.at(MK.box(0.05, 0.05, 0.24, 0.02), 0, 0.1, 0.24, -0.25), '#a8622c', WD)];
      T.shine = [P(MK.at(MK.turn([[0, 0], [0.15, 0], [0.16, 0.05], [0, 0.07]], 20), 0, 0, 0), '#fff4e0', WD), P(MK.at(MK.turn([[0, 0], [0.07, 0], [0.06, 0.16], [0, 0.18]], 16), 0, 0.06, 0), '#2f8cff', { r: 0.4 })];
      T.paint = [P(MK.at(MK.box(0.05, 0.05, 0.22, 0.015), 0, 0.46, 0.06), '#c9d0d8', ST), P(MK.at(MK.box(0.045, 0.2, 0.06, 0.015), 0, 0.42, 0.16, 0.3), '#3a3f48', WD), P(MK.at(MK.turn([[0, 0], [0.07, 0], [0.07, 0.15], [0, 0.17]], 16), 0, 0.49, 0.04), '#ff7a1a', { r: 0.4 })];
      T.wash = [P(MK.at(MK.turn([[0, 0], [0.035, 0], [0.05, 0.3], [0, 0.32]], 14), 0, 0.42, 0), '#2f8cff', { r: 0.4 }), P(MK.at(MK.box(0.05, 0.16, 0.05, 0.015), 0, 0.62, 0.07, 0.5), '#ffd21f', WD)];
      T.dents = [P(MK.at(MK.turn([[0, 0], [0.07, 0], [0.08, 0.02], [0.08, 0.16], [0.07, 0.18], [0, 0.18]], 18), 0, 0, 0), '#2b2f36', { r: 0.8 }), P(MK.at(MK.box(0.04, 0.04, 0.46, 0.015), 0, 0.09, 0.26), '#c98a4b', WD)];
      Object.keys(T).forEach(function (k) { T[k] = new THREE.Mesh(MK.join(T[k]), mat); T[k].visible = false; g.add(T[k]); });
      return { g: g, show: function (k) { for (var i in T) T[i].visible = i === k; }, at: function (p, n, k) { g.position.lerp(p, k); v2.set(0, 1, 0); g.quaternion.slerp(new THREE.Quaternion().setFromUnitVectors(v2, n), k); } };
    }

    // ---------- the wreck
    function stage() {   // which surfaces the skin goes from and to, by the jobs behind us
      var js = D.WRECKS[job.nth].jobs.map(function (j) { return j[0]; }), at = function (k) { return js.indexOf(k); }, past = function (k) { return at(k) >= 0 && at(k) < job.job; }, last = at('shine') >= 0 ? 2 : 3;
      if (job.kind === 'clear') return [-1, 0]; if (job.kind === 'rust') return [0, 1]; if (job.kind === 'paint') return stage2 ? [4, last] : [1, 4]; if (job.kind === 'shine') return [2, 3];
      var s = past('shine') ? 3 : past('paint') ? last : past('rust') ? 1 : 0; return [s, s];
    }
    function past(k) { var js = D.WRECKS[job.nth].jobs; for (var i = 0; i < job.job; i++) if (js[i][0] === k) return true; return false; }
    function colors() { var l = B.look(), mine = phase === 'all' && o.core.S.cars.filter(function (c) { return c.id === job.car; })[0]; if (mine) return { paint: mine.c.paint >= 0 ? D.PAINTS[mine.c.paint] : CAR[job.car].col, seat: D.BARN.seats[mine.c.seat || 0] }; return { paint: l.paint >= 0 ? D.PAINTS[l.paint] : CAR[job.car].col, seat: past('seat') ? D.BARN.seats[l.seat] : D.WRECKS[job.nth].jobs.some(function (j) { return j[0] === 'seat'; }) ? OLD_SEAT : D.BARN.seats[0] }; }
    function drop(g) { g.traverse(function (x) { if (x.geometry) x.geometry.dispose(); }); if (g.parent) g.parent.remove(g); }
    function dress() {   // draws the body in today's colors
      var c = colors(), r = W.parts(job.car, { paint: c.paint, seat: c.seat, detail: 1 });
      ['skin', 'trim', 'glass', 'lamp', 'tail'].forEach(function (k) { if (car[k]) { drop(car[k]); car[k] = null; } });
      var P = r.parts, sk = [P.paint]; if (P.second) sk.push(P.second); car.skin = new THREE.Mesh(sk.length > 1 ? MK.join(sk) : P.paint, carM);
      car.trim = new THREE.Mesh(P.seat ? MK.join([P.trim, P.seat]) : P.trim, car.trimM); if (P.glass) car.glass = new THREE.Mesh(P.glass, mat); if (P.lamp) car.lamp = new THREE.Mesh(P.lamp, mat); if (r.tail && r.tail.index) car.tail = new THREE.Mesh(r.tail, mat);
      ['skin', 'trim', 'glass', 'lamp', 'tail'].forEach(function (k) { if (car[k]) car.g.add(car[k]); });
      car.trimM.color.set(past('paint') || (job.kind === 'paint' && phase === 'done') ? '#ffffff' : '#a59a8a'); fitted();
    }
    function putCar() {
      if (car) { drop(car.g); drop(car.blocks); car = null; }
      var id = job.car, sz = W.CARS[id].size, b = W.parts(id, { detail: 0 }), P = b.parts, list = Object.keys(P).map(function (k) { return [k, P[k]]; });
      car = { id: id, size: sz, g: new THREE.Group(), all: new Tris(list), trimM: MK.mat({ env: 0.7, more: { envMap: GH.models.reflect } }), kit: {}, blocks: new THREE.Group() };
      var bk = []; [1, -1].forEach(function (x) { [0.62, -0.62].forEach(function (z) { for (var i = 0; i < 2; i++) bk.push(MK.paint(MK.at(MK.box(0.42 - i * 0.06, 0.2, 0.3, 0.02), x * sz.W * 0.3, 0.1 + i * 0.2, z * sz.wb[0], 0, i * 0.2), i ? '#b97a3e' : '#a8622c', { r: 0.9 })); }); });
      car.blocks.add(new THREE.Mesh(MK.join(bk), mat)); scene.add(car.blocks); scene.add(car.g);
      var bb = new THREE.Box3(); [P.paint, P.second].forEach(function (g) { if (g) { g.computeBoundingBox(); bb.union(g.boundingBox); } }); car.box = bb;
      var md = MK.rgb(id === 'sandpiper' ? '#e2c78e' : '#7b5c3c'); U.uMud.value.set(md[0], md[1], md[2]);
      U.uMn.value.copy(bb.min).addScalar(-CELL); U.uSz.value.copy(bb.max).sub(bb.min).addScalar(CELL * 2); U.uHalf.value.set(sz.W / 2, sz.L / 2);
      var N = car.n = ['x', 'y', 'z'].map(function (a) { return Math.ceil(U.uSz.value[a] / CELL); }); U.uSz.value.set(N[0] * CELL, N[1] * CELL, N[2] * CELL);
      car.mask = new Uint8Array(N[0] * N[1] * N[2]); if (car.tex) car.tex.dispose(); if (U.uMask.value) U.uMask.value.dispose();
      var x = new THREE.Data3DTexture(car.mask, N[0], N[1], N[2]); x.format = THREE.RedFormat; x.type = THREE.UnsignedByteType; x.minFilter = x.magFilter = THREE.LinearFilter; x.unpackAlignment = 1; x.needsUpdate = true; U.uMask.value = x;
      // spots on the skin that a hand can reach, to know how much of a side is done
      car.spots = []; var A = car.all, rnd = MK.rand(9), area = [], sum = 0, i; for (i = 0; i < A.n; i++) { var w = A.who[i] === 'paint' || A.who[i] === 'second', k = i * 9, p = A.p; v1.set(p[k + 3] - p[k], p[k + 4] - p[k + 1], p[k + 5] - p[k + 2]).cross(v2.set(p[k + 6] - p[k], p[k + 7] - p[k + 1], p[k + 8] - p[k + 2])); sum += w ? v1.length() : 0; area.push(sum); }
      for (i = 0; i < 900; i++) { var a = rnd() * sum, lo = 0, hi = A.n - 1; while (lo < hi) { var mi = (lo + hi) >> 1; if (area[mi] < a) lo = mi + 1; else hi = mi; } var u = rnd(), v = rnd(); if (u + v > 1) { u = 1 - u; v = 1 - v; } k = lo * 9; p = A.p; var X = p[k] + (p[k + 3] - p[k]) * u + (p[k + 6] - p[k]) * v, Y = p[k + 1] + (p[k + 4] - p[k + 1]) * u + (p[k + 7] - p[k + 1]) * v, Z = p[k + 2] + (p[k + 5] - p[k + 2]) * u + (p[k + 8] - p[k + 2]) * v, n = A.normal(lo); if (n.y < -0.25 || Y < sz.clr + 0.06 || A.ray(X, Y, Z, n.x, n.y, n.z, 0.03)) continue; car.spots.push([X, Y, Z, side(X, Z)]); }
      dress();
    }
    function side(x, z) { var a = Math.floor(Math.atan2(x / (car.size.W / 2), z / (car.size.L / 2)) / TAU * SIDES + 0.5); return a < 0 ? a + SIDES : a; }
    function cell(x, y, z) { var N = car.n, m = U.uMn.value, i = Math.floor((x - m.x) / CELL), j = Math.floor((y - m.y) / CELL), k = Math.floor((z - m.z) / CELL); return i < 0 || j < 0 || k < 0 || i >= N[0] || j >= N[1] || k >= N[2] ? -1 : i + N[0] * (j + N[1] * k); }
    function stamp(p, r, gain) {   // gain over 255 does it in one pass; less adds up
      var m = U.uMn.value, N = car.n, a = [Math.floor((p.x - r - m.x) / CELL), Math.floor((p.y - r - m.y) / CELL), Math.floor((p.z - r - m.z) / CELL)], n = Math.ceil(r * 2 / CELL) + 1;
      for (var k = Math.max(0, a[2]); k < Math.min(N[2], a[2] + n); k++) for (var j = Math.max(0, a[1]); j < Math.min(N[1], a[1] + n); j++) for (var i = Math.max(0, a[0]); i < Math.min(N[0], a[0] + n); i++) {
        var dx = m.x + (i + 0.5) * CELL - p.x, dy = m.y + (j + 0.5) * CELL - p.y, dz = m.z + (k + 0.5) * CELL - p.z, v = gain * (1 - (dx * dx + dy * dy + dz * dz) / (r * r)), c = i + N[0] * (j + N[1] * k); if (v <= 0) continue; if (gain < 255) v += car.mask[c]; if (v > car.mask[c]) car.mask[c] = v > 255 ? 255 : v;
      }
      U.uMask.value.needsUpdate = true;
    }
    function fillSide(s) { var N = car.n, m = U.uMn.value; for (var k = 0; k < N[2]; k++) for (var i = 0; i < N[0]; i++) if (side(m.x + (i + 0.5) * CELL, m.z + (k + 0.5) * CELL) === s) for (var j = 0; j < N[1]; j++) car.mask[i + N[0] * (j + N[1] * k)] = 255; U.uMask.value.needsUpdate = true; }
    function share(s) { var a = 0, n = 0; car.spots.forEach(function (q) { if (q[3] === s) { n++; var c = cell(q[0], q[1], q[2]); if (c >= 0 && car.mask[c] > 110) a++; } }); return n ? a / n : 1; }
    // the parts already on: pieces of finished jobs and of this one
    function fitted() {
      ['bed', 'wheels'].forEach(function (kind) {
        var ps = car.kit[kind] || (car.kit[kind] = W.pieces(car.id, kind, { wheels: 1 }).map(function (p) { if (p.geo) { p.mesh = new THREE.Mesh(p.geo, mat); car.g.add(p.mesh); } return p; }));
        ps.forEach(function (p, i) { var on = past(kind) || (job.kind === kind && !!done[i]); if (p.mesh) p.mesh.visible = on; if (p.own && car[p.own]) car[p.own].visible = on; });
      });
      if (job.car === 'firecrest' && car.tail) car.tail.visible = true;
    }

    // ---------- starting a job
    function load() {
      var j = B.now(); pendingEv = null; combo = 0; tool && tool.show('');
      if (G && G.end) G.end(); G = null;
      if (!j) { phase = 'all'; return show(shown == null ? D.WRECKS.length - 1 : shown); }
      var fresh = !job || !car || job.car !== j.car; job = j; stage2 = false; done = []; for (var i = 0; i < j.bits; i++) done.push(B.isDone(i));
      phase = j.ready ? 'work' : 'wait'; turned = false;
      if (fresh) putCar(); else dress();
      coat(); U.uSide.value = -1;
      for (i = 0; i < 10; i++) U.uDent.value[i].set(0, -9, 0, 0);
      G = phase === 'work' || j.kind === 'clear' ? make(j.kind) : null; if (!past('dents') && !(G && j.kind === 'dents')) showDents();
      carZ = STAND[j.kind] && phase === 'work' ? -3.3 : 0; if (fresh) { car.g.position.z = carZ; carY = raised(); car.g.position.y = carY; }
      hud();   // first: the camera wants to know what room the cards leave
      if (G && phase === 'work') { next(); if (fresh) Object.assign(cam, want, { az: want.az - 0.9, d: want.d * 1.25 }); } else { want.az = 0.7; want.el = 0.3; aim(null); if (fresh) Object.assign(cam, want); }
      hud();
    }
    // every car is done: the stand shows them off, whichever you pick, as you have them now
    var shown = null;
    function show(i) {
      var n = D.WRECKS[i].jobs.length; shown = i; job = { nth: i, car: D.WRECKS[i].id, job: n, of: n, kind: '', bits: 0 }; stage2 = false; done = []; putCar(); coat(); U.uSide.value = -1; for (var k = 0; k < 10; k++) U.uDent.value[k].set(0, -9, 0, 0);
      carZ = carY = 0; car.g.position.set(0, 0, 0); car.blocks.visible = false; hud(); want.el = 0.3; aim(null); G = { spin: true };
    }
    function coat() { var s = stage(); U.uFrom.value = s[0]; U.uTo.value = s[1]; car.mask.fill(0); U.uMask.value.needsUpdate = true; }
    function raised() { return past('wheels') || (job.kind === 'wheels' && done.slice(0, 4).every(Boolean)) ? 0 : BLOCKS; }
    function left() { return done.filter(function (d) { return !d; }).length; }
    // one bit done: kept at once; what follows is only show
    function bit(i, p, word, gold) {
      if (done[i] || phase !== 'work') return; done[i] = true; B.bit(i); if (word) say(word, p, gold);
      if (left()) { o.sfx('tick'); next(); } else finish();
      hud();
    }
    function finish() {
      phase = 'done'; if (G.close) G.close(); tool.show(''); o.sfx(job.job === job.of - 1 ? 'fanfare' : 'win'); o.buzz([20, 40, 60]);
      var p = new THREE.Vector3(0, 1.6, STAND[job.kind] ? 2.6 : 0), C = ['#ff3d5e', '#ffd21f', '#2fd17a', '#1fc8ff', '#9a4dff', '#ffffff']; for (var i = 0; i < 4; i++) parts.add(p, 40, C, 7, 0.09, 4.5, 2);
      if (job.kind === 'paint') car.trimM.color.set('#ffffff'); U.uSide.value = -1;
      hud(); if (job.kind !== 'engine' && job.kind !== 'seat') { want.el = 0.3; aim(null); G.spin = true; }
      o.done();
    }

    // ---------- where to look: the whole car, or (on a narrow screen) the part being worked on. f: [x, z] on the car
    function aim(f, kind) {
      var w = innerWidth, h = innerHeight, free = Math.max(120, h - clip.top - clip.low), tan = Math.tan(camera.fov * PI / 360), sz = car ? car.size : { L: 4, W: 1.8, roof: 1.4 };
      if (kind === 'stand' || kind === 'seat') { want.x = 0; want.y = kind === 'seat' ? 1.14 : 1.12; want.z = 2.6; want.d = Math.max((kind === 'seat' ? 0.8 : 0.86) / (tan * free / h), 0.8 / (tan * camera.aspect)); return; }
      var s = Math.abs(Math.sin(want.az)), c = Math.abs(Math.cos(want.az)), hw = (s * sz.L + c * sz.W) / 2 + 0.25, hh = sz.roof * 0.5 + 0.12 + 0.28 * Math.sin(want.el) + (kind === 'wide' ? 0.3 : 0), dw = hw / (tan * camera.aspect), dh = hh / (tan * free / h), k = 0;
      if (f && dw > dh * 1.5) { k = 1 - dh * 1.5 / dw; dw = dh * 1.5; }   // too long for this screen: come closer and look at the part itself
      want.x = f ? f[0] * k : 0; want.z = carZ + (f ? f[1] * k : 0); want.y = sz.roof * 0.46 + BLOCKS * 0.6; want.d = Math.max(dw, dh) + (s * sz.W + c * sz.L) * 0.42;
    }
    function facing(x, z) { return Math.atan2(x / (car.size.W / 2), z / (car.size.L / 2)) * 0.75 + Math.atan2(x, z) * 0.25; }
    function look(x, z, el, more) { want.az = cam.az + near(cam.az, facing(x, z) + (more || 0)); if (el != null) want.el = el; aim([x, z]); }
    function next() { if (G && G.next) G.next(); }
    function rubs() { return phase !== 'work' || !G ? null : G.hose ? G.hose() : G.missing ? G : null; }
    // the view was turned by hand and nothing has been touched since: back to what is left to do
    function back() { turned = false; idle = 0; var r = rubs(); if (r) r.next(true); else if (job.kind === 'seat') { want.az = cam.az + near(cam.az, 0); want.el = 0.62; aim(null, 'seat'); } else next(); }
    /* A finger that came down beside the car: is it on its way there? x0, y0: a little back along its path. True within a finger's
       breadth of the car's place on the screen, or when the line it draws leads there. */
    function heading(x0, y0, x, y) {
      var X = [1e9, -1e9], Y = [1e9, -1e9], s = car.size, m = Math.max(26, innerHeight * 0.05), t0 = 0, t1 = 1e9; [-1, 1].forEach(function (a) { [0, 1].forEach(function (b) { [-1, 1].forEach(function (c) { var p = onScreen(world(v1.set(a * s.W / 2, b * s.roof, c * s.L / 2))); X = [Math.min(X[0], p.x), Math.max(X[1], p.x)]; Y = [Math.min(Y[0], p.y), Math.max(Y[1], p.y)]; }); }); });
      [[x, x - x0, X], [y, y - y0, Y]].forEach(function (q) { var a = q[2][0] - m, b = q[2][1] + m; if (Math.abs(q[1]) < 0.01) { if (q[0] < a || q[0] > b) t1 = -1; return; } a = (a - q[0]) / q[1]; b = (b - q[0]) / q[1]; t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b)); });
      return t0 <= t1;
    }
    function onScreen(p) { v2.copy(p).project(camera); return { x: (v2.x + 1) / 2 * innerWidth, y: (1 - v2.y) / 2 * innerHeight, z: v2.z }; }
    function ray(x, y) { return v2.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2, 0.5).unproject(camera).sub(camera.position).normalize().clone(); }
    function hitCar(x, y) { var d = ray(x, y), c = camera.position, g = car.g.position; return car.all.ray(c.x - g.x, c.y - g.y, c.z - g.z, d.x, d.y, d.z); }
    function world(p) { return new THREE.Vector3().copy(p).add(car.g.position); }
    function showDents() { dentSpots().forEach(function (s, i) { U.uDent.value[i].set(s.p.x, s.p.y, s.p.z, 1); }); }
    function dentSpots() { return car.dents || (car.dents = dents(car.all, car.size, D.WRECKS[job.nth].jobs.reduce(function (n, j) { return j[0] === 'dents' ? j[1] : n; }, 0))); }

    // ---------- the kinds of work. Each has some of: next() (look at what is left), down(x, y) → true when it takes the finger, move, up, step(dt), end
    function make(kind) { return kind === 'clear' ? Clear() : kind === 'paint' ? Paint() : RUB[kind] ? Rub(kind) : kind === 'dents' ? Dents() : FIT[kind] ? Fit(kind) : Seat(); }

    function Clear() {
      var hose = null, J = W.junk(job.car), g = new THREE.Group(), drag = null, L = J.map(function (j, i) {
        var geo = W.toy(j[0]), m = new THREE.Mesh(geo, mat); if (!geo.boundingBox) geo.computeBoundingBox(); var h = car.all.ray(j[1], 5, j[2], 0, -1, 0), y = h ? h.p.y + BLOCKS : 0;
        m.position.set(j[1], y - geo.boundingBox.min.y - (j[0] === 'blanket' ? 0.06 : 0), j[2]); m.rotation.y = j[3]; m.visible = !done[i]; g.add(m); return { m: m, k: j[0], i: i, home: m.position.clone(), v: new THREE.Vector3(), fly: 0 };
      }); scene.add(g);
      function beast(b) { return b.k === 'hen' || b.k === 'crab'; }
      function go(b, vx, vy) {
        b.fly = 0.001; var r = v1.setFromMatrixColumn(camera.matrixWorld, 0).clone();
        if (beast(b)) { b.v.set(b.m.position.x || 0.4, 0, b.m.position.z || 0.4).setLength(2.6); b.v.y = 3; o.sfx(b.k === 'hen' ? 'hen' : 'pop'); if (b.k === 'hen') parts.add(b.m.position, 14, ['#fff4e0', '#ffffff'], 2.4, 0.07, 1, 1.4); }
        else { var s = Math.hypot(vx, vy) || 1, k = Math.min(6.5, 3 + s * 0.004); b.v.copy(r).multiplyScalar(vx / s * k); b.v.y = 2.4 + Math.max(0, -vy / s) * 2.6; b.v.addScaledVector(v1.setFromMatrixColumn(camera.matrixWorld, 2), -1.6); o.sfx('whoosh'); parts.add(b.m.position, 12, b.k === 'hay' ? ['#e8bf4f', '#d8a636'] : ['#d9c9ac', '#c9b48e'], 2.2, 0.05, 0.6); }
        bit(b.i, b.m.position);
      }
      function find(x, y) { var best = null, bd = 1e9; L.forEach(function (b) { if (b.fly || done[b.i]) return; var s = onScreen(b.m.position), d = Math.hypot(s.x - x, s.y - y), r = Math.max(34, 0.34 / (Math.tan(camera.fov * PI / 360) * camera.position.distanceTo(b.m.position)) * innerHeight / 2); if (d < r && d + s.z * 40 < bd) { bd = d + s.z * 40; best = b; } }); return best; }
      return {
        next: function () {
          if (!L.some(function (q) { return !done[q.i]; })) { stage2 = true; if (!hose) hose = Rub('wash', J.length); return hose.next(); }
          var b = L.filter(function (q) { return !done[q.i]; }), c = null, bd = 1e9; b.forEach(function (q) { var d = Math.abs(near(cam.az, Math.atan2(q.home.x, q.home.z * 0.6))); if (d < bd) { bd = d; c = q; } }); if (c && bd > 0.9) look(c.home.x || 0.3, c.home.z, 0.42); else want.el = 0.42; aim(c ? [c.home.x, c.home.z] : null, 'wide'); },
        down: function (x, y) { if (hose) return hose.down(x, y); var b = find(x, y); if (!b) return false; if (beast(b)) { go(b, 0, 0); return true; } drag = { b: b, x: x, y: y, x0: x, y0: y, t: t, vx: 0, vy: 0 }; o.sfx('pop'); return true; },
        move: function (x, y) { if (hose) return hose.move(x, y); if (!drag) return; var b = drag.b, k = camera.position.distanceTo(b.m.position) * Math.tan(camera.fov * PI / 360) * 2 / innerHeight, dt = Math.max(0.008, t - drag.t); b.m.position.addScaledVector(v1.setFromMatrixColumn(camera.matrixWorld, 0), (x - drag.x) * k).addScaledVector(v1.setFromMatrixColumn(camera.matrixWorld, 1), -(y - drag.y) * k); drag.vx = drag.vx * 0.6 + (x - drag.x) / dt * 0.4; drag.vy = drag.vy * 0.6 + (y - drag.y) / dt * 0.4; drag.x = x; drag.y = y; drag.t = t; if (Math.hypot(x - drag.x0, y - drag.y0) > innerHeight * 0.34) { go(b, drag.vx, drag.vy); drag = null; } },
        up: function () { if (hose) return hose.up(); if (!drag) return; var b = drag.b, dx = drag.x - drag.x0, dy = drag.y - drag.y0; if (Math.hypot(dx, dy) > 34) go(b, dx, dy); else { b.back = 1; b.hop = 0.35; } drag = null; },
        step: function (dt) {
          if (hose) hose.step(dt);
          L.forEach(function (b) {
            var m = b.m; if (b.back) { m.position.lerp(b.home, Math.min(1, dt * 12)); if (m.position.distanceTo(b.home) < 0.01) b.back = 0; }
            if (b.hop > 0) { b.hop -= dt; m.rotation.z = Math.sin(b.hop * 40) * 0.12 * Math.max(0, b.hop) / 0.35; }
            if (!b.fly) { if (!done[b.i] && beast(b)) { m.rotation.z = Math.sin(t * 3 + b.i) * 0.05; m.position.y = b.home.y + Math.abs(Math.sin(t * 2.3)) * 0.03; } return; } if (!m.visible) return;
            b.fly += dt; b.v.y -= 9 * dt; m.position.addScaledVector(b.v, dt);
            if (beast(b)) { if (m.position.y < 0.22) { m.position.y = 0.22; b.v.y = 1.5; } m.rotation.y = Math.atan2(b.v.x, b.v.z) + (b.k === 'crab' ? PI / 2 : 0); m.rotation.z = Math.sin(t * 24) * 0.14; if (b.fly > 2.4) m.visible = false; }
            else { m.rotation.x += dt * 5; m.rotation.z += dt * 3.5; if (m.position.y < 0.2 && b.v.y < 0) { b.v.y *= -0.35; m.position.y = 0.2; b.v.x *= 0.6; b.v.z *= 0.6; if (!b.hit) { b.hit = 1; o.sfx('thud', 5); parts.add(m.position, 8, ['#d9c9ac'], 1.6, 0.06, 0.4); } } if (b.fly > 0.9) { var s = Math.max(0, 1 - (b.fly - 0.9) * 3); m.scale.setScalar(s || 1e-3); if (!s) m.visible = false; } }
          });
        },
        hose: function () { return hose; },
        targets: function () { return L.filter(function (b) { return !done[b.i] && !b.fly && find(onScreen(b.m.position).x, onScreen(b.m.position).y) === b; }).map(function (b) { return b.m.position; }); },
        end: function () { scene.remove(g); }
      };
    }

    function Paint() {
      var r = null;
      function turnTo() { var two = done.slice(0, SIDES).every(Boolean); if (r && two === stage2) return; stage2 = two; coat(); r = Rub(two ? 'paint' : 'prime', two ? SIDES : 0); if (two) { o.sfx('done'); hud(); } }
      return { next: function (hand) { turnTo(); r.next(hand); }, down: function (x, y) { return r.down(x, y); }, move: function (x, y) { r.move(x, y); }, up: function () { r.up(); }, step: function (dt) { r.step(dt); }, hose: function () { return r; } };
    }

    // off: the number of its first bit, when it comes second in a job
    function Rub(kind, off) {
      off = off || 0; var spray = kind === 'paint' || kind === 'prime', K = RUB[kind], cur = -1, last = null, on = false, dirty = 0, rate = 0, C = { rust: ['#a4522a', '#c9702f', '#7a3a1c'], shine: ['#ffffff', '#fff7c2'], wash: ['#8fd8ff', '#dff6ff', '#7b5c3c'], prime: ['#d3d5d3'] }[kind], r = clamp(0.15 + car.size.L * 0.021, 0.2, 0.28) * K[0];
      for (var i = 0; i < SIDES; i++) if (done[off + i]) fillSide(i);
      function mark(x, y) {
        var h = hitCar(x, y); if (!h) { last = null; return false; } var p = h.p;
        if (last && last.distanceTo(p) < 1.2) { var n = Math.min(8, Math.ceil(last.distanceTo(p) / (r * 0.5))); for (var i = 1; i <= n; i++) stamp(v1.copy(last).lerp(p, i / n), r, K[1]); rate = Math.min(1, rate + last.distanceTo(p) * 2.2); } else stamp(p, r, K[1]);
        last = p.clone(); dirty = 1; tool.show(spray ? 'paint' : kind); tool.at(world(p).addScaledVector(h.n, 0.01), h.n, 0.6);
        if (Math.random() < 0.7) { if (kind === 'wash') parts.add(world(p).addScaledVector(h.n, 0.08), 4, C, 2.2, 0.05, 0.7, 0.6); else if (spray) parts.add(world(p).addScaledVector(h.n, 0.18), 2, C || [colors().paint], 0.9, 0.05, 0, 0.35); else parts.add(world(p).addScaledVector(h.n, 0.05), kind === 'rust' ? 3 : 1, C, 1.6, kind === 'rust' ? 0.045 : 0.05, 0.4, 0.7); }
        return true;
      }
      function spot(i) { var a = i / SIDES * TAU; return [Math.sin(a) * car.size.W / 2, Math.cos(a) * car.size.L * 0.36]; }
      // how far round the corner to look so that most of what is left of side i is in sight (0: straight at it)
      function sight(i) {
        var m = car.spots.filter(function (q) { return q[3] === i && !(car.mask[cell(q[0], q[1], q[2])] > 110); }), s = spot(i), az = facing(s[0], s[1]), best = 0, bn = -1; if (!m.length || m.length > 70) return 0;
        [0, -0.5, 0.5].forEach(function (d) {
          var c = Math.cos(0.42) * want.d, x = Math.sin(az + d) * c, y = want.y - car.g.position.y + Math.sin(0.42) * want.d, z = Math.cos(az + d) * c, n = 0;
          m.forEach(function (q) { var dx = q[0] - x, dy = q[1] - y, dz = q[2] - z, l = Math.hypot(dx, dy, dz), h = car.all.ray(x, y, z, dx / l, dy / l, dz / l); if (h && Math.hypot(h.p.x - q[0], h.p.y - q[1], h.p.z - q[2]) < r) n++; });
          if (n > bn + 1) { bn = n; best = d; }
        });
        return best;
      }
      var got = 0, dry = 0;   // dry: seconds of rubbing that found nothing left
      return {
        // the side to do next: the one after the last when that is finished, else the nearest. hand: the view was turned by hand, so it only moves when no side that is left faces you
        next: function (hand) {
          var best = -1, bd = 1e9; for (var i = 0; i < SIDES; i++) if (!done[off + i]) { var s = spot(i), d = Math.abs(near(cam.az, facing(s[0], s[1]))) + (cur >= 0 && done[off + cur] && i === (cur + 1) % SIDES ? -0.6 : 0); if (d < bd) { bd = d; best = i; } }
          cur = best; got = dry = 0; if (cur < 0) return; U.uSide.value = cur; if (hand === true && bd < 0.6) { prog(share(cur)); return; } var p = spot(cur); look(p[0], p[1], 0.42, sight(cur)); if (off || hand) prog(share(cur));
        },
        down: function (x, y) { on = mark(x, y); return on; },
        move: function (x, y) { if (on) mark(x, y); },
        up: function () { on = false; last = null; tool.show(''); },
        step: function (dt) {
          rate = Math.max(0, rate - dt * 3); soundT -= dt; if (on && rate > 0.08 && soundT <= 0) { soundT = spray ? 0.16 : 0.13; o.sfx(spray || kind === 'wash' ? 'spray' : kind === 'rust' ? 'scrape' : 'buff', rate); }
          if (dirty && (dirty += dt) > 1.12) {
            dirty = 0; for (var i = 0; i < SIDES; i++) if (!done[off + i] && share(i) >= FULL) { fillSide(i); var a = i / SIDES * TAU, p = world(v1.set(Math.sin(a) * car.size.W / 2, 0.9, Math.cos(a) * car.size.L / 2)); parts.add(p, 24, ['#ffffff', '#fff27a', '#bff0ff'], 3, 0.06, 1.5, 0.9); bit(off + i, p, tr('Side done!')); break; }
            if (phase === 'work') prog(share(cur));
            var w = 0; for (i = 0; i < SIDES; i++) if (!done[off + i]) w += share(i); if (w > got + 0.004) { got = w; dry = 0; }
          }
          if (on && (dry += dt) > 1.8) this.next();   // rubbing where nothing is left: show what is
        },
        missing: function () { return car.spots.filter(function (q) { return q[3] === cur && !(car.mask[cell(q[0], q[1], q[2])] > 110); }).map(function (q) { return onScreen(world(v1.set(q[0], q[1], q[2]))); }); },
        box: function () { var m = this.missing(), k = Math.tan(camera.fov * PI / 360) * 2 / innerHeight; if (!m.length) return null; var X = m.map(function (s) { return s.x; }), Y = m.map(function (s) { return s.y; }); return { x0: Math.min.apply(null, X), x1: Math.max.apply(null, X), y0: Math.min.apply(null, Y), y1: Math.max.apply(null, Y), r: r / (k * cam.d) }; }
      };
    }

    function Dents() {
      var L = dentSpots().map(function (s, i) { return { p: s.p, n: s.n, left: done[i] ? 0 : 6, i: i }; }), cur = null, ph = 0, hit = 0, g = new THREE.Group();
      var ringG = new THREE.RingGeometry(0.17, 0.2, 40), M = function (c, op) { return new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: op, depthTest: false, side: THREE.DoubleSide }); }, base = new THREE.Mesh(ringG, M('#ffffff', 0.95)), ring = new THREE.Mesh(ringG.clone(), M('#ffd21f', 1)); base.renderOrder = ring.renderOrder = 5; g.add(base); g.add(ring); scene.add(g);
      function depth() { L.forEach(function (d) { U.uDent.value[d.i].set(d.p.x, d.p.y, d.p.z, d.left / 6); }); } depth();
      function scale() { return 2.7 - 1.7 * Math.min(1.25, ph / 0.8); }
      function set(d) { cur = d; ph = 0; if (!d) { g.visible = false; return; } g.visible = true; g.position.copy(world(d.p)).addScaledVector(d.n, 0.015); g.quaternion.setFromUnitVectors(v1.set(0, 0, 1), d.n); if (d.n.y > 0.7) look(d.p.x || 0.2, d.p.z, 0.75); else look(d.p.x + d.n.x * 0.5, d.p.z + d.n.z * 0.8, 0.28); }
      function strike() {
        var ok = Math.abs(scale() - 1) < 0.24, d = cur; d.left = Math.max(0, d.left - (ok ? 2 : 1)); depth(); hit = 0.2; tool.show('dents'); tool.g.position.copy(world(d.p)).addScaledVector(d.n, 0.25); tool.at(tool.g.position, d.n, 1);
        combo = ok ? combo + 1 : 0; o.sfx('bong', ok ? Math.min(6, combo) : -3); o.buzz(ok ? 25 : 12); parts.add(world(d.p), ok ? 18 : 7, ok ? ['#fff27a', '#ffffff'] : ['#c9d0d8'], 2.6, 0.05, 0.8); if (ok) say(combo > 1 ? tr('Perfect x{n}', { n: combo }) : tr('Perfect!'), world(d.p), true); ph = 0;
        if (!d.left) bit(d.i, world(d.p), ok ? '' : tr('Smooth!'));
      }
      return {
        next: function () { var best = null, bd = 1e9; L.forEach(function (d) { if (done[d.i]) return; var a = Math.abs(near(cam.az, Math.atan2(d.p.x, d.p.z * 0.5))); if (a < bd) { bd = a; best = d; } }); set(best); },
        down: function (x, y) {
          var best = null, bd = 76; L.forEach(function (d) { if (done[d.i] || d.n.dot(v1.copy(camera.position).sub(world(d.p))) < 0) return; var s = onScreen(world(d.p)), e = Math.hypot(s.x - x, s.y - y) - (d === cur ? 22 : 0); if (e < bd) { bd = e; best = d; } });
          if (!best) return false; if (best !== cur) set(best); else strike(); return true;
        },
        press: function () { if (cur) strike(); }, move: function () {}, up: function () {},
        step: function (dt) { ph += dt; if (ph > 1.15) ph = 0; if (cur) { var s = Math.max(0.5, scale()); ring.scale.setScalar(s); ring.material.color.set(Math.abs(s - 1) < 0.24 ? '#2fff8a' : '#ffd21f'); } if (hit > 0) { hit -= dt; if (cur || L.length) tool.g.position.lerp(v1.copy(tool.g.position), 0); if (hit <= 0) tool.show(''); } },
        now: function () { return cur && { p: world(cur.p), off: Math.abs(scale() - 1) }; },
        close: function () { g.visible = false; }, end: function () { scene.remove(g); ringG.dispose(); }
      };
    }

    // parts from a tray at the bottom of the screen onto their places
    function Fit(kind) {
      var stand = kind === 'engine', S = stand ? 1.25 : 1, hold = null, tight = null, g = new THREE.Group(), base = new THREE.Vector3(), L, block = null, ghostM = new THREE.MeshBasicMaterial({ color: '#ffe14a', transparent: true, opacity: 0.4, depthWrite: false, depthTest: false });
      if (stand) {
        var bl = W.block(job.car); block = new THREE.Group(); block.add(new THREE.Mesh(bl.geo, mat)); block.scale.setScalar(S); block.position.set(0, 0.82, 2.6); base.copy(block.position); scene.add(block);
        var sl = bl.len * S / 2 + 0.1, st = [MK.paint(MK.at(MK.box(0.72, 0.07, sl * 2, 0.02), 0, 0.72, 2.6), '#e8322a', { r: 0.4 })]; [[-0.3, 0.08 - sl], [0.3, 0.08 - sl], [-0.3, sl - 0.08], [0.3, sl - 0.08]].forEach(function (p) { st.push(MK.paint(MK.at(MK.cube(0.09, 0.7, 0.09, 0.01), p[0], 0.35, 2.6 + p[1]), '#e8322a', { r: 0.4 })); }); g.add(new THREE.Mesh(MK.join(st), mat));
        L = W.pieces(job.car, 'engine').map(function (p) { p.mesh = new THREE.Mesh(p.geo, mat); block.add(p.mesh); return p; });
      } else L = car.kit[kind];
      scene.add(g);
      L = L.map(function (p, i) {
        var geo = p.geo || (car[p.own] && car[p.own].geometry), q = { i: i, p: p, geo: geo, tray: null, s: 1, k: 0 }; if (!geo.boundingBox) geo.computeBoundingBox(); geo.boundingBox.getCenter(v1); q.c = v1.clone(); q.r = geo.boundingBox.getSize(v2).length() / 2;
        q.g = new THREE.Group(); var m = new THREE.Mesh(geo, mat); m.position.copy(q.c).negate(); q.g.add(m); q.g.visible = false; g.add(q.g);
        q.ghost = new THREE.Mesh(geo, ghostM); q.ghost.renderOrder = 4; q.ghost.visible = false; (stand ? block : car.g).add(q.ghost); return q;
      });
      function place(q) { return stand ? v1.copy(q.c).multiplyScalar(S).add(base).clone() : world(q.c); }
      function ready() { return L.filter(function (q) { return !done[q.i] && (q.p.after || []).every(function (a) { return done[a]; }); }); }
      function show() { if (stand) L.forEach(function (q) { q.p.mesh.visible = done[q.i]; }); else fitted(); }
      var tray = [];
      // the engine's last bit: three pulls on the starter cord
      var cord = null;
      function starter() {
        cord = { n: 0, y: 0, down: null, rev: 0, h: new THREE.Mesh(MK.join([MK.paint(MK.at(MK.box(0.1, 0.03, 0.03, 0.012), 0, 0, 0), '#ff3d5e', { r: 0.4 }), MK.paint(MK.at(MK.box(0.02, 0.05, 0.02, 0.006), 0, 0.035, 0), '#2b2f36')]), mat), s: new THREE.Mesh(new THREE.BoxGeometry(0.004, 1, 0.004), new THREE.MeshBasicMaterial({ color: '#fff4e0' })) }; g.add(cord.h); g.add(cord.s);
      }
      function cordAt() { return { x: innerWidth / 2, y: innerHeight * 0.6 + cord.y }; }
      function pullStep(dt) {
        if (!cord.down) cord.y += (0 - cord.y) * Math.min(1, dt * 12); var s = cordAt(), d = ray(s.x, s.y); cord.h.position.copy(camera.position).addScaledVector(d, 1.0 / d.dot(v1.set(0, 0, -1).applyQuaternion(camera.quaternion))); cord.h.quaternion.copy(camera.quaternion);
        var a = v1.copy(base).setY(base.y + 0.3), b = cord.h.position; cord.s.position.copy(a).lerp(b, 0.5); cord.s.scale.y = a.distanceTo(b); cord.s.quaternion.setFromUnitVectors(v2.set(0, 1, 0), a.clone().sub(b).normalize());
        cord.rev = Math.max(0, cord.rev - dt); var k = cord.n >= 3 ? 1 : cord.rev; block.position.set(Math.sin(t * 70) * 0.012 * k, base.y + Math.abs(Math.sin(t * 53)) * 0.014 * k, base.z); if (k > 0.05 && Math.random() < 0.5) parts.add(v1.copy(base).setY(base.y + 0.5), 1, ['#d9d9d9', '#b9b9b9'], 0.7, 0.09, 1.2, 0.9);
        if (cord.n >= 3) { cord.t += dt; o.engine(true, 0.25 + 0.5 * Math.abs(Math.sin(cord.t * 2.6)), 0.6); if (cord.t > 1.7) { o.engine(false); bit(L.length, base, tr('It runs!'), true); } }
      }
      function pull(y) { if (cord.n >= 3 || !cord.down) return; cord.y = clamp(y - cord.down, 0, innerHeight * 0.24); if (cord.y >= innerHeight * 0.2) { cord.down = null; cord.n++; cord.rev = 0.8; o.sfx('pull', cord.n); o.buzz(30); if (cord.n >= 3) cord.t = 0; say(tr(['Cough!', 'Splutter!', 'Vroom!'][cord.n - 1]), base, cord.n >= 3); hud(); } }
      function fill() { tray = tray.filter(function (q) { return !done[q.i]; }); ready().forEach(function (q) { if (tray.indexOf(q) < 0 && tray.length < 4) tray.push(q); }); L.forEach(function (q) { q.g.visible = tray.indexOf(q) >= 0; }); }
      function slot(i) { var n = tray.length, w = Math.min(innerWidth - 24, 460), step = Math.min(112, w / 4); return { x: innerWidth / 2 + (i - (n - 1) / 2) * step, y: innerHeight - clip.low / 2 - 4, r: Math.min(step * 0.5, clip.low * 0.44), step: step }; }
      function turnTo(q) { var c = q.c; if (stand) { want.az = cam.az + near(cam.az, Math.abs(c.x) > 0.08 ? Math.sign(c.x) * 0.95 : Math.abs(c.z) > 0.3 ? (c.z > 0 ? 0.25 : 2.7) : near(0, cam.az) > 0 ? 0.6 : -0.6); want.el = 0.38; aim(null, 'stand'); } else { var x = Math.abs(c.x) > 0.3 ? c.x : 0.45 * (Math.sin(cam.az) >= 0 ? 1 : -1); look(x, Math.abs(c.z) > 0.4 ? c.z : 0.6, kind === 'bed' ? 0.42 : 0.3); } }
      // a part's bolts, on the side that faces out: four nuts on a wheel, three on a board, two on the rest
      function bolts(q) {
        var b = q.geo.boundingBox, s = b.getSize(new THREE.Vector3()), T = place(q), out = []; if (q.p.wheel) { for (var i = 0; i < 4; i++) { var a = PI / 4 + [0, 2, 1, 3][i] * PI / 2; out.push(new THREE.Vector3(T.x + Math.sign(q.c.x) * s.x * 0.5, T.y + Math.sin(a) * s.y * 0.15, T.z + Math.cos(a) * s.y * 0.15)); } return out; }
        var ax = s.x >= s.y && s.x >= s.z ? 'x' : s.z >= s.y ? 'z' : 'y', tw = v2.copy(camera.position).sub(T).normalize().multiplyScalar(Math.min(s.x, s.y, s.z) * 0.5 * S + 0.02); (kind === 'bed' ? [-1, 0, 1] : [-1, 1]).forEach(function (d) { var p = T.clone().add(tw); p[ax] += d * s[ax] * 0.32 * S; out.push(p); }); return out;
      }
      var bolt = new THREE.Mesh(MK.paint(MK.at(MK.turn([[0, 0], [0.05, 0], [0.05, 0.035], [0.03, 0.045], [0, 0.045]], 6), 0, 0, 0, PI / 2), '#f4f7fb', { r: 0.25, m: 0.8 }), mat); bolt.visible = false; g.add(bolt);
      function clunk() { var q = hold.q; tight = { q: q, k: 0, down: true, n: 0, good: 0, b: bolts(q) }; hold = null; q.g.visible = false; (stand ? q.p.mesh : q.p.mesh || car[q.p.own]).visible = true; q.ghost.visible = false; o.sfx('clunk'); o.buzz(20); parts.add(place(q), 8, ['#ffffff', '#fff27a'], 1.6, 0.05, 0.4); }
      function fix(good) {
        var q = tight.q, at = tight.b[tight.n]; combo = good ? combo + 1 : 0; if (good) tight.good++; o.sfx(good ? 'cp' : 'wrench'); o.buzz(good ? 20 : 8); parts.add(at, good ? 14 : 5, good ? ['#2fff8a', '#ffffff'] : ['#c9d0d8'], 2, 0.05, 0.6);
        if (tight.n + 1 < tight.b.length) { if (good) say(tr('Perfect!'), at, true); tight.n++; tight.k = 0; tight.down = false; return; }
        good = tight.good === tight.b.length; tight = null; ringAt(null); bolt.visible = false; tray = tray.filter(function (z) { return z !== q; }); bit(q.i, place(q), good && combo > 1 ? tr('Perfect x{n}', { n: combo }) : tr(q.p.name), good); fill(); show(); if (kind === 'wheels' && carY && raised() === 0) o.sfx('thud', 6); }
      // the board they lie on, right in front of the camera
      var board = new THREE.Group(), bb = [['#fffaf0', 0, 6], ['#6b4a30', 0.004, 0]]; bb.forEach(function (c) { var m = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: c[0] })); m.position.z = c[1]; board.add(m); }); scene.add(board); var boardK = '';
      function lay(tan, fwd) {
        var n = tray.length, D1 = 1.16, z = slot(0), k = [n, innerWidth, innerHeight].join(), c = ray(innerWidth / 2, z.y), px = tan * D1; board.visible = n > 0 && phase === 'work'; if (!n) return;
        board.position.copy(camera.position).addScaledVector(c, D1 / c.dot(fwd)); board.quaternion.copy(camera.quaternion);
        if (k !== boardK) { boardK = k; bb.forEach(function (c, i) { var w = (n * z.step + 10 + c[2]) * px / 2, h = (clip.low - 16 + c[2]) * px / 2, r = Math.min(h, 20 * px), s = new THREE.Shape(); s.absarc(w - r, h - r, r, 0, PI / 2); s.absarc(r - w, h - r, r, PI / 2, PI); s.absarc(r - w, r - h, r, PI, PI * 1.5); s.absarc(w - r, r - h, r, PI * 1.5, TAU); board.children[i].geometry.dispose(); board.children[i].geometry = new THREE.ShapeGeometry(s, 6); }); }
      }
      show(); fill();
      return {
        next: function () { fill(); if (stand && !tray.length && !cord) { starter(); hud(); } if (stand) { want.az = cam.az + near(cam.az, 0.5); want.el = 0.38; aim(null, 'stand'); } else { want.el = 0.32; if (ready()[0]) turnTo(ready()[0]); else aim(null); } },
        down: function (x, y, touch) {
          if (tight) { tight.down = true; return true; }
          if (cord) { var cs = cordAt(); if (cord.n < 3 && Math.abs(x - cs.x) < 80 && Math.abs(y - cs.y) < 70) { cord.down = y - cord.y || 1; return true; } return false; }
          for (var i = 0; i < tray.length; i++) { var s = slot(i); if (Math.abs(x - s.x) < Math.max(26, s.r * 1.2) && Math.abs(y - s.y) < Math.max(30, s.r * 1.4)) { hold = { q: tray[i], x: x, y: y, lift: touch ? 58 : 0 }; tray[i].k = 0; turnTo(tray[i]); o.sfx('pop'); return true; } }
          return false;
        },
        move: function (x, y) { if (hold) { hold.x = x; hold.y = y; } else if (cord) pull(y); },
        up: function () { if (cord) cord.down = null; if (tight) { tight.down = false; if (tight.k >= 0.66) fix(true); } else if (hold) { hold.q.k = 0; hold = null; o.sfx('pop'); } },
        step: function (dt) {
          ghostM.opacity = 0.34 + 0.2 * Math.sin(t * 6); var tan = Math.tan(camera.fov * PI / 360) * 2 / innerHeight, fwd = v1.set(0, 0, -1).applyQuaternion(camera.quaternion).clone(), av = tray; lay(tan, fwd);
          L.forEach(function (q) { q.ghost.visible = !done[q.i] && !tight && (hold ? hold.q === q : false); });
          av.forEach(function (q, i) {
            if (tight && tight.q === q) return; q.g.visible = phase === 'work';
            if (hold && hold.q === q) {
              var T = place(q), y = hold.y - hold.lift, d = ray(hold.x, y), n = fwd, k = v2.copy(T).sub(camera.position).dot(n) / Math.max(0.2, d.dot(n)); q.k = Math.min(1, q.k + dt * 7);
              q.g.position.lerp(v2.copy(camera.position).addScaledVector(d, k), q.k); q.g.rotation.set(0, 0, 0); q.g.scale.setScalar(q.g.scale.x + (S - q.g.scale.x) * q.k); var s = onScreen(T);
              if (q.k > 0.6 && Math.hypot(s.x - hold.x, s.y - y) < Math.max(44, Math.min(80, q.r * S / (tan * camera.position.distanceTo(T)) * 0.45))) clunk(); return;
            }
            var z = slot(i), D0 = 1.0, dr = ray(z.x, z.y), at = v2.copy(camera.position).addScaledVector(dr, D0 / dr.dot(fwd)), sc = z.r * tan * D0 / q.r; q.g.position.copy(at); q.g.scale.setScalar(sc * (1 + 0.04 * Math.sin(t * 3 + i))); q.g.rotation.set(0.35, t * 0.7 + i, 0);
          });
          if (tight) { bolt.visible = true; bolt.position.copy(tight.b[tight.n]); bolt.lookAt(v1.copy(bolt.position).multiplyScalar(2).sub(place(tight.q)).lerp(camera.position, tight.q.p.wheel ? 0 : 1)); bolt.rotateZ(-tight.k * 9); bolt.scale.setScalar(tight.q.p.wheel ? 1 : 0.8);
            if (tight.down) { tight.k += dt / 0.75; soundT -= dt; if (soundT <= 0) { soundT = 0.11; o.sfx('ratchet', tight.k); } } var a = onScreen(tight.b[tight.n]); ringAt(a, tight.k); if (tight.k >= 1) fix(false); }
          if (cord && phase === 'work') pullStep(dt); else if (cord) cord.h.visible = cord.s.visible = false;
          if (G && G.fly) { G.fly += dt; var e = Math.min(1, G.fly / 0.9); e = e * e * (3 - 2 * e); block.position.set(0, base.y + Math.sin(e * PI) * 1.5, base.z + (carZ + car.size.L * 0.3 - base.z) * e); block.scale.setScalar(S * (1 - 0.35 * e)); if (e >= 1 && block.visible) { block.visible = false; o.sfx('thud', 7); parts.add(world(v1.set(0, 0.8, car.size.L * 0.3)), 24, ['#ffffff', '#d9c9ac'], 3, 0.07, 1.2, 0.8); carYv = -1.2; } }
        },
        cord: function () { return cord && { at: cordAt(), n: cord.n }; },
        now: function () { var q = hold ? hold.q : tray[0], i = tray.indexOf(q); return q && { from: slot(i), to: onScreen(place(q)) }; }, tight: function () { return tight ? tight.k || 1e-3 : 0; },
        close: function () { board.visible = false; L.forEach(function (q) { q.g.visible = false; q.ghost.visible = false; }); ringAt(null); if (stand) { G.fly = 0.001; want.az = 0.75; want.el = 0.3; aim(null); want.z = -1.4; want.d += 1.4; } },
        end: function () { ringAt(null); scene.remove(g); drop(board); L.forEach(function (q) { q.ghost.parent.remove(q.ghost); }); if (block) { scene.remove(block); L.forEach(function (q) { q.geo.dispose(); }); o.engine(false); } }
      };
    }

    // a seat on the bench: zigzag seams from the front edge, over the cushion and up its back, then three across
    function Seat() {
      var n = job.bits - BUTTONS, up = n - 3, g = new THREE.Group(), w = up * 0.24, S = 1.05, cushion = MK.mat({ env: 0.4 }), L = [], at = 0, cur = -1, on = false, tr0 = 0;
      var geo = [MK.paint(MK.at(MK.box(w + 0.1, 0.2, 0.72, 0.07, 3), 0, 0.1, 0.05), '#ffffff', { r: 0.62 }), MK.paint(MK.at(MK.box(w + 0.1, 0.72, 0.18, 0.07, 3), 0, 0.52, -0.33, -0.2), '#ffffff', { r: 0.62 })], body = new THREE.Mesh(MK.join(geo), cushion); g.add(body);
      var tb = [MK.paint(MK.at(MK.box(Math.max(1.5, w + 0.6), 0.1, 1.1, 0.03), 0, -0.05, 0), '#c98a4b', { r: 0.9 })]; [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (p) { tb.push(MK.paint(MK.at(MK.cube(0.1, 0.72, 0.1, 0.01), p[0] * Math.max(1.5, w + 0.6) * 0.44, -0.44, p[1] * 0.45), '#8a5a2e', { r: 0.9 })); }); g.add(new THREE.Mesh(MK.join(tb), mat)); g.position.set(0, 0.8, 2.6); g.scale.setScalar(S); scene.add(g);
      // where a seam runs: u from the front edge of the cushion (0) over the fold (0.5) to the top of the back (1), a from side to side
      function spot(a, u) { if (u < 0.5) return new THREE.Vector3(a, 0.212, 0.36 - u * 2 * 0.56); var e = (u - 0.5) * 2; return new THREE.Vector3(a, 0.27 + e * 0.52, -0.178 - e * 0.106); }
      function zig(u) { return Math.abs((u % 1) * 2 - 1) * 2 - 1; }
      for (var i = 0; i < n; i++) { var pts = [], N = 26, k; for (k = 0; k <= N; k++) pts.push(i < up ? spot((i - (up - 1) / 2) * 0.24 + zig(k / N * 3) * 0.075 * (i % 2 ? 1 : -1), k / N) : spot((k / N - 0.5) * w * 0.96, [0.22, 0.66, 0.88][i - up] + zig(k / N * up) * 0.05)); L.push(pts); }
      var dots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0105, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffffff' }), n * 27), sew = new THREE.InstancedMesh(new THREE.BoxGeometry(0.014, 0.012, 0.034), new THREE.MeshBasicMaterial({ color: '#ffe9a8' }), n * 27), M4 = new THREE.Matrix4(), O = new THREE.Object3D(); dots.frustumCulled = sew.frustumCulled = false; g.add(dots); g.add(sew);
      var needle = new THREE.Mesh(MK.join([MK.paint(MK.at(MK.turn([[0, 0], [0.012, 0.05], [0.012, 0.24], [0, 0.26]], 8), 0, 0, 0, 0.5, 0, -0.5), '#e4e8ee', { r: 0.2, m: 0.9 })]), mat); g.add(needle);
      function draw() { for (var i = 0, q = 0; i < n; i++) for (var k = 0; k < 27; k++, q++) { var sewn = done[i] || (i === cur && k < at), P = L[i][k], next = L[i][Math.min(26, k + 1)]; O.position.copy(P); O.scale.setScalar(sewn || (i !== cur && done[i]) ? 0 : i === cur ? 1 : 0.55); O.rotation.set(0, 0, 0); O.updateMatrix(); dots.setMatrixAt(q, O.matrix); O.scale.setScalar(sewn && k < 26 ? 1 : 0); O.position.lerp(next, 0.5); O.lookAt(v1.copy(O.position).multiplyScalar(2).sub(P)); if (P.distanceTo(next) > 1e-4) O.lookAt(next); O.updateMatrix(); sew.setMatrixAt(q, O.matrix); } dots.instanceMatrix.needsUpdate = sew.instanceMatrix.needsUpdate = true; }
      function wp(p) { return g.localToWorld(p.clone()); }
      // then the buttons: three along the cushion, three along the back
      var press = null, knobM = new THREE.MeshBasicMaterial({ color: '#ffe14a' }), knobG = MK.paint(MK.turn([[0, 0], [0.05, 0], [0.055, 0.015], [0.03, 0.035], [0, 0.038]], 18), '#ffffff', { r: 0.5 }), knobs = [];
      for (i = 0; i < BUTTONS; i++) { var B1 = new THREE.Mesh(knobG, knobM), back = i > 2; B1.userData = { at: spot((i % 3 - 1) * w * 0.31, back ? 0.78 : 0.24), n: back ? new THREE.Vector3(0, 0.2, 0.98) : new THREE.Vector3(0, 1, 0), k: 0 }; B1.position.copy(B1.userData.at); B1.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B1.userData.n); B1.visible = false; g.add(B1); knobs.push(B1); }
      function sewn() { return done.slice(0, n).every(Boolean); }
      function tint() { cushion.color.set(D.BARN.seats[B.look().seat]); } tint();
      function trace(x, y) { var moved = false; for (var z = 0; z < 6 && at < 27 && cur >= 0; z++) { var a = onScreen(wp(L[cur][at])); if (Math.hypot(a.x - x, a.y - y) < 40) { at++; moved = true; } else break; } if (!moved) return; soundT = 0; if (t - tr0 > 0.07) { tr0 = t; o.sfx('stitch', at / 27); } if (at >= 27) { var i = cur, p = wp(L[i][26]); on = false; bit(i, p, tr('Neat!'), true); } draw(); }
      return {
        tint: tint, stage: function () { return sewn() ? 'buttons' : 'seat'; },
        next: function () {
          cur = done.indexOf(false); at = 0; if (sewn()) { cur = -1; if (!knobs[0].visible) { knobs.forEach(function (b, i) { b.visible = true; b.userData.k = done[n + i] ? 1 : 0; }); hud(); } want.az = cam.az + near(cam.az, 0); want.el = 0.62; aim(null, 'seat'); draw(); return; }
          want.az = cam.az + near(cam.az, cur < up ? (cur - (up - 1) / 2) * 0.12 : 0); want.el = 0.62; aim(null, 'seat'); draw();
        },
        down: function (x, y) {
          if (sewn()) { var best = -1, bd = 64; knobs.forEach(function (b, i) { if (done[n + i]) return; var a = onScreen(g.localToWorld(b.position.clone())), e = Math.hypot(a.x - x, a.y - y); if (e < bd) { bd = e; best = i; } }); if (best < 0) return false; press = { i: best, k: 0 }; return true; }
          if (cur < 0) return false; var a = onScreen(wp(L[cur][Math.min(26, at)])); if (Math.hypot(a.x - x, a.y - y) > 70) return false; on = true; trace(x, y); return true;
        },
        move: function (x, y) { if (on) trace(x, y); }, up: function () { on = false; press = null; },
        // the thread needs a moment to pull a button in: hold it
        step: function (dt) {
          if (press) { var b = knobs[press.i], p = g.localToWorld(b.position.clone()); press.k += dt / 0.45; b.userData.k = Math.min(1, press.k); ringAt(onScreen(p), press.k * 0.66); if (press.k >= 1) { var i = n + press.i; press = null; ringAt(null); o.sfx('bong', 3); bit(i, p, tr('Snug!'), true); } } else if (phase === 'work' && sewn()) ringAt(null);
          knobs.forEach(function (b, i) { var d = done[n + i], u = b.userData; if (!d && !(press && press.i === i)) u.k += (0 - u.k) * Math.min(1, dt * 9); var s = d ? 1 : 1.25 + 0.16 * Math.sin(t * 6 + i); b.scale.set(s, s * (1 - 0.35 * u.k), s); b.position.copy(b.userData.at).addScaledVector(b.userData.n, 0.03 * (1 - u.k)); b.material = d ? cushion : knobM; });
          needle.visible = cur >= 0 && phase === 'work'; if (needle.visible) { needle.position.lerp(L[cur][Math.min(26, at)], 0.4); needle.position.y += on ? 0 : 0.0; needle.rotation.x = Math.sin(t * 5) * 0.08; } 
          dots.material.color.set(Math.sin(t * 6) > 0 ? '#ffffff' : '#ffe14a'); },
        buttons: function () { return sewn() ? knobs.filter(function (b, i) { return !done[n + i]; }).map(function (b) { return onScreen(g.localToWorld(b.position.clone())); }) : null; },
        now: function () { return cur < 0 ? [] : L[cur].slice(at).map(function (p) { return onScreen(wp(p)); }); },
        close: function () { draw(); ringAt(null); want.el = 0.4; }, end: function () { scene.remove(g); }
      };
    }

    // ---------- the page over it
    function say(txt, p, gold) { if (!txt) return; var s = onScreen(p), d = document.createElement('div'); d.className = 'brw' + (gold ? ' gold' : ''); d.textContent = txt; d.style.left = clamp(s.x, 80, innerWidth - 80) + 'px'; d.style.top = clamp(s.y - 40, clip.top + 20, innerHeight - clip.low - 20) + 'px'; q('brFx').appendChild(d); setTimeout(function () { d.remove(); }, 1000); }
    function ringAt(a, k) { var r = q('brRing'); r.hidden = !a; if (!a) return; r.style.left = a.x + 'px'; r.style.top = a.y + 'px'; r.style.setProperty('--p', Math.min(100, k * 100) + '%'); r.classList.toggle('in', k >= 0.66); }
    function prog(k) { q('brBar').style.width = Math.round(clamp(k / FULL, 0, 1) * 100) + '%'; }
    function when(s) { s = Math.max(60, Math.ceil(s / 60) * 60); return root.Tycoon.time(s); }
    function pct() { return '+' + Math.round(D.BARN.per * 100 * B.done()) + '%'; }
    function hud() {
      if (!isOpen) return; var low = '', main = '', c = job && CAR[job.car], x = job && TEXT[phase === 'work' && G && G.stage ? G.stage() : job.kind === 'clear' && stage2 ? 'wash' : job.kind === 'paint' && !stage2 && phase === 'work' ? 'prime' : job.kind], work = phase === 'work', rub = work && (stage2 || !!RUB[job.kind]);
      el.className = 'k-' + (job ? job.kind : 'none') + ' p-' + phase;
      q('brOut').textContent = '‹ ' + tr('Leave'); q('brL').title = q('brR').title = tr('Turn the car'); q('brL').setAttribute('aria-label', tr('Turn the car')); q('brR').setAttribute('aria-label', tr('Turn the car'));
      q('brName').textContent = c ? c.name : tr('The old barn'); q('brOf').textContent = c ? phase === 'all' ? tr(c.cat) : tr('Job {n} of {m}', { n: job.job + 1, m: job.of }) : '';
      q('brJob').textContent = x && work ? tr(x[0]) : ''; q('brTip').textContent = x && work ? tr(x[1]) : ''; q('brDots').hidden = !work; q('brBarB').hidden = !rub; if (rub) prog(0);
      if (work && job.kind === 'engine' && left() === 1 && !done[job.bits - 1]) { q('brJob').textContent = tr('Start it up'); q('brTip').textContent = tr('Pull the cord down, three times'); }
      if (work) q('brDots').innerHTML = done.map(function (d) { return '<i' + (d ? ' class="on"' : '') + '></i>'; }).join('');
      if (work && job.kind === 'paint' && stage2) { var l = B.look().paint; low = '<div class="brsw">' + [CAR[job.car].col].concat(D.PAINTS).map(function (p, i) { return '<button type="button" class="swatch' + (i - 1 === l ? ' on' : '') + '" data-paint="' + (i - 1) + '" style="background:' + p + '" aria-label="' + tr('Color {n}', { n: i + 1 }) + '"></button>'; }).join('') + '</div>'; }
      if (work && job.kind === 'seat') low = '<div class="brsw">' + D.BARN.seats.map(function (p, i) { return '<button type="button" class="swatch' + (i === B.look().seat ? ' on' : '') + '" data-seat="' + i + '" style="background:' + p + '" aria-label="' + tr('Color {n}', { n: i + 1 }) + '"></button>'; }).join('') + '</div>';
      if (phase === 'done') {
        var whole = job.job === job.of - 1, nx = B.now(); main = whole ? tr('The {c} runs again!', { c: c.name }) : tr(x[2]);
        low = '<div class="brend"><div class="brs">' + (whole ? tr('It is in your collection now, for good.') + ' ' + (B.paid > 0 ? '<b>+' + o.money(B.paid) + '</b> · ' : '') : '') + tr('+{p}% income for good', { p: Math.round(D.BARN.per * 100) }) + ' · ' + tr('barn bonus {p}', { p: pct() }) + '</div><div class="acts">' + (whole ? '<button type="button" class="btn green" data-do="drive">' + tr('Drive it') + '</button>' : '') + (nx && nx.ready ? '<button type="button" class="btn gold" data-do="next">' + (whole ? tr('Next wreck') : tr('Next: {j}', { j: tr(TEXT[nx.kind][0]) })) + '</button>' : nx ? '<span class="brwait">' + tr('Next crate of parts in {t}', { t: when(B.next()) }) + '</span>' : '') + (whole || !(nx && nx.ready) ? '<button type="button" class="btn ghost" data-do="out">' + tr('Leave') + '</button>' : '') + '</div></div>';
      }
      if (phase === 'wait') { main = tr('Next: {j}', { j: tr(x[0]) }); low = '<div class="brend"><div class="brs">' + tr('Next crate of parts in {t}', { t: when(B.next()) }) + '. ' + tr('Crates come every few hours, whether you play or not, and wait for you.') + '</div>' + list() + '</div>'; }
      if (phase === 'all') { main = tr('All six run again!'); low = '<div class="brend"><div class="brs">' + tr('barn bonus {p}', { p: pct() }) + '</div><div class="brls">' + D.WRECKS.map(function (w, i) { return '<button type="button" class="ok' + (i === shown ? ' on' : '') + '" data-car="' + i + '">' + CAR[w.id].name + '</button>'; }).join('') + '</div><div class="acts"><button type="button" class="btn green" data-do="drive">' + tr('Drive it') + '</button></div></div>'; }
      q('brMain').textContent = main; q('brMain').hidden = !main; q('brLow').innerHTML = low; q('brLow').hidden = !low; measure();
    }
    function list() { var n = B.now(); return '<div class="brls">' + D.WRECKS.map(function (w, i) { var d = i < n.nth, on = i === n.nth; return '<span class="' + (d ? 'ok' : on ? 'on' : '') + '">' + (d ? '✓ ' + CAR[w.id].name : on ? CAR[w.id].name + ' ' + n.job + '/' + n.of : '?') + '</span>'; }).join('') + '</div>'; }
    function measure() { var h = innerHeight, r = q('brTop').getBoundingClientRect(), l = q('brLow').hidden ? null : q('brLow').getBoundingClientRect(); clip.top = r.bottom; clip.low = l ? h - l.top : 0; if (phase === 'work' && job && FIT[job.kind]) clip.low = h < 500 ? 88 : 118; if (clip.low < 20) clip.low = 20; el.style.setProperty('--low', (l ? h - l.top : 0) + 'px'); }

    // ---------- fingers, mouse and keys
    var pad = q('brPad');
    pad.addEventListener('pointerdown', function (e) { e.preventDefault(); if (ptr) return; try { pad.setPointerCapture(e.pointerId); } catch (x) {} ptr = { id: e.pointerId, x: e.clientX, y: e.clientY, turn: !(phase === 'work' && G && G.down(e.clientX, e.clientY, e.pointerType === 'touch')) }; });
    pad.addEventListener('pointermove', function (e) {
      if (!ptr || e.pointerId !== ptr.id) return; var x = e.clientX, y = e.clientY, dx = x - ptr.x, dy = y - ptr.y;
      if (!ptr.turn) { if (G && phase === 'work') G.move(x, y); }
      else if (rubs()) {   // on the floor: the moment it touches the car it works, till then it only turns the view if it is not on its way there
        if (ptr.ax == null) { ptr.ax = ptr.x; ptr.ay = ptr.y; } var n = Math.min(12, Math.ceil(Math.hypot(dx, dy) / 14)); for (var i = 1; i <= n && ptr.turn; i++) if (G.down(ptr.x + dx * i / n, ptr.y + dy * i / n)) ptr.turn = false;
        if (!ptr.turn) G.move(x, y); else { var d = Math.hypot(x - ptr.ax, y - ptr.ay); if (d > 14 && !heading(ptr.ax, ptr.ay, x, y)) turn(dx * -0.008, dy * 0.005); if (d > 40) { ptr.ax = x - (x - ptr.ax) * 40 / d; ptr.ay = y - (y - ptr.ay) * 40 / d; } }
      } else turn(dx * -0.008, dy * 0.005);
      if (ptr) { ptr.x = x; ptr.y = y; }
    });
    function up(e) { if (!ptr || e.pointerId !== ptr.id) return; var w = !ptr.turn; ptr = null; if (w && G && phase === 'work' && G.up) G.up(); }
    pad.addEventListener('pointerup', up); pad.addEventListener('pointercancel', up);
    pad.addEventListener('wheel', function (e) { e.preventDefault(); zoom = clamp(zoom * root.Tycoon.zoomBy(e), 0.6, 1.4); }, { passive: false });
    pad.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    function turn(a, e) { turned = true; idle = 0; want.az += a; cam.az += a; want.el = clamp(want.el + (e || 0), 0.06, 1.15); if (car && phase !== 'work') { var y = want.el; aim(null); want.el = y; } }
    ['brL', 'brR'].forEach(function (id) { var b = q(id), s = id === 'brL' ? -1 : 1; b.addEventListener('pointerdown', function (e) { e.preventDefault(); held[id] = s; }); ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (n) { b.addEventListener(n, function () { held[id] = 0; }); }); });
    root.Tycoon.cmdKey(function () { held = {}; });
    addEventListener('blur', function () { held = {}; });      // a key let go of in another window is never heard of here: the car would turn for ever
    q('brOut').addEventListener('click', function () { api.close(); });
    q('brLow').addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.paint != null) { if (B.pick('paint', +b.dataset.paint)) { o.sfx('pop'); dress(); hud(); } }
      if (b.dataset.seat != null) { if (B.pick('seat', +b.dataset.seat)) { o.sfx('pop'); if (G.tint) G.tint(); hud(); } }
      if (b.dataset.car != null) { o.sfx('pop'); show(+b.dataset.car); }
      if (b.dataset.do) act(b.dataset.do);
    });
    function act(k) { if (k === 'next') { o.sfx('pop'); load(); } if (k === 'out') api.close(); if (k === 'drive') { var id = job.car; api.close(); o.drive(id); } }
    window.Tycoon.onSize(function () { if (isOpen) { measure(); sizeCam(); if (phase === 'work') next(); else if (car) aim(null); } });
    function sizeCam() { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }

    var api = {
      isOpen: function () { return isOpen; },
      open: function () {
        if (isOpen || !B.open()) return false;
        if (!scene) { U = { uMask: { value: null }, uMn: { value: new THREE.Vector3() }, uSz: { value: new THREE.Vector3(1, 1, 1) }, uHalf: { value: new THREE.Vector2(1, 1) }, uFrom: { value: 0 }, uTo: { value: 0 }, uSide: { value: -1 }, uPulse: { value: 0 }, uMud: { value: new THREE.Vector3() }, uDent: { value: [] } }; for (var i = 0; i < 10; i++) U.uDent.value.push(new THREE.Vector4(0, -9, 0, 0)); build(); carM = skin(GH.models.reflect, U); }
        isOpen = true; el.hidden = false; document.body.classList.add('barn'); zoom = 1; ptr = null; held = {}; sizeCam(); measure(); load(); return true;
      },
      close: function () { if (!isOpen) return; if (G && G.end) G.end(); G = null; job = null; if (car) { drop(car.g); drop(car.blocks); car = null; } isOpen = false; el.hidden = true; document.body.classList.remove('barn'); q('brFx').textContent = ''; o.done(); },
      // a crate that comes in while you wait for it
      crate: function () { if (isOpen && phase === 'wait') load(); else if (isOpen && phase === 'done') hud(); },
      key: function (k, down) { if (k === 'a' || k === 'arrowleft') held.k1 = down ? -1 : 0; else if (k === 'd' || k === 'arrowright') held.k2 = down ? 1 : 0; else if (k === 'w' || k === 'arrowup') held.up = down ? 1 : 0; else if (k === 's' || k === 'arrowdown') held.dn = down ? -1 : 0; else if (down && (k === ' ' || k === 'e' || k === 'enter')) { if (phase === 'work') { if (G.press) G.press(); } else { var b = q('brLow').querySelector('[data-do]'); if (b) act(b.dataset.do); } } },
      frame: function (dt) {
        t += dt; var h = (held.brL || 0) + (held.brR || 0) + (held.k1 || 0) + (held.k2 || 0), e = (held.up || 0) + (held.dn || 0), k = 1 - Math.exp(-dt * 5.5); if (h || e) turn(h * dt * 1.7, e * dt * 0.8);
        if (turned && phase === 'work' && G) { idle = ptr ? 0 : idle + dt; if (idle > (rubs() ? 1.1 : 4)) back(); }
        if (car) { if (G && G.spin && phase !== 'work' && !ptr) want.az += dt * 0.35; var g = car.g.position; g.z += (carZ - g.z) * k; car.blocks.position.z = g.z; var to = raised(); carYv += ((to - carY) * 160 - carYv * 14) * Math.min(dt, 0.03); carY += carYv * Math.min(dt, 0.03); g.y = carY; car.blocks.visible = to > 0; shades[0].position.z = g.z; shades[0].scale.set(car.size.W * 1.5, car.size.L * 1.2, 1); shades[1].visible = !!G && phase !== 'all' && !!STAND[job.kind]; shades[1].scale.set(job.kind === 'seat' ? 2.4 : 1.5, 1.7, 1); }
        ['az', 'el', 'x', 'y', 'z'].forEach(function (a) { cam[a] += (want[a] - cam[a]) * k; }); cam.d += (want.d * zoom - cam.d) * k;
        var w = innerWidth, hh = innerHeight; camera.setViewOffset(w, hh, 0, Math.round(hh / 2 - (clip.top + (hh - clip.low)) / 2), w, hh);
        camera.position.set(cam.x + Math.sin(cam.az) * Math.cos(cam.el) * cam.d, Math.max(0.25, cam.y + Math.sin(cam.el) * cam.d), cam.z + Math.cos(cam.az) * Math.cos(cam.el) * cam.d); camera.lookAt(cam.x, cam.y, cam.z); camera.updateMatrixWorld();
        shell.forEach(function (s) { var n = s.userData.n; s.visible = camera.position.x * n[0] + camera.position.z * n[1] < 7.5; });
        U.uPulse.value = 0.10 + 0.09 * Math.sin(t * 5); if (G && G.step) G.step(dt); parts.step(dt); if (phase === 'wait') { waitT -= dt; if (waitT <= 0) { waitT = 20; hud(); } }
        R.render(scene, camera);
      },
      // for the tests: where things are on the screen
      probe: function () { return { phase: phase, job: job, done: done.slice(), cam: cam, want: want, G: G, clip: clip, onScreen: onScreen, car: car, camera: camera, scene: scene, bit: function (i) { bit(i, null); } }; }
    };
    var waitT = 20;
    return api;
  };
  GH.BarnView.TEXT = TEXT; GH.BarnView.dents = function (id, n) { var P = W.parts(id, { detail: 0 }).parts; return dents(new Tris(Object.keys(P).map(function (k) { return [k, P[k]]; })), W.CARS[id].size, n); };
})(typeof window !== 'undefined' ? window : globalThis);
