/*
 * Parts for drawing looks in the three.js games (r128 and the r187 layer): used by a game's locker.js (../lockerkit.js) and
 * fetched only with it (gameshop.js data-looks), so a game opens no slower for a player who can't see its looks.
 *
 *   LookFx.points(scene, max)   soft things in the air: puffs, dots, bubbles, glints, squares, petals, hearts
 *      .add({ x,y,z, vx,vy,vz, g (gravity), drag, s0,s1 (size in metres at birth and end), life, c ([r,g,b] 0-1 as seen),
 *             a (alpha), glow (0 paint, 1 light), kind (KIND), spin, sway })     .step(dt)   .clear()
 *   LookFx.ribbon(scene, along, across)   a band through the last few metres of a path
 *      .push(x,y,z)  .step(dt, t, metres, right [x,z] or null for square to the path, shape)   shape(q 0-1 along, v -1..1 across, t, out) fills
 *             out.x (to the right, metres), out.y (up), out.c [r,g,b], out.a, out.glow
 *   LookFx.pieces(scene, geometry, max, material)   solid bits that fly, turn and fall (instanced)
 *      .add({ x,y,z, vx,vy,vz, g, drag, s, life, c, spin (0: stays upright), floor, end(p) (when it is over) })   .step(dt)   .clear()
 *   LookFx.ballMap(size, paint)   a picture for a sphere, painted by direction so it has no seam and no pinched poles:
 *             paint(x, y, z, out) fills out[0..2] (0-1). LookFx.noise(x,y,z), .fbm(x,y,z,n), .ridge(x,y,z,n)
 *   LookFx.room(renderer, colours)   light to reflect in a preview, which can't use the game's own
 *   LookFx.hsl(h, s, l) -> [r,g,b];  LookFx.hex('#rrggbb') -> [r,g,b]
 *
 * Positions are kept as the game's own numbers minus fx.origin {x,y,z} (default 0), for games that move their world
 * under the camera: set .origin before stepping. `near`: metres from the camera over which soft things fade away, so
 * nothing worn by the player can cover what is ahead. Looks only: nothing here is read by a game's rules.
 */
(function () {
  'use strict';
  if (window.LookFx) return;
  var T = window.THREE, ZERO = { x: 0, y: 0, z: 0 };
  var KIND = { puff: 0, dot: 1, bubble: 2, glint: 3, square: 4, petal: 5, heart: 6, leaf: 7, ring: 8, butterfly: 9, star: 10 };

  // ---------- numbers and noise ----------
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function mix(a, b, t) { return a + (b - a) * t; }
  function mix3(a, b, t, o) { o = o || []; o[0] = a[0] + (b[0] - a[0]) * t; o[1] = a[1] + (b[1] - a[1]) * t; o[2] = a[2] + (b[2] - a[2]) * t; return o; }
  function step(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function hex(h) { var n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }
  function hsl(h, s, l) { h = ((h % 1) + 1) % 1; function f(n) { var k = (n + h * 12) % 12, a = s * Math.min(l, 1 - l); return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); } return [f(0), f(8), f(4)]; }
  var PERM = new Float32Array(4096); (function () { var a = 20261223; for (var i = 0; i < 4096; i++) { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; PERM[i] = ((t ^ (t >>> 14)) >>> 0) / 4294967296; } })();
  function h3(x, y, z) { return PERM[(x * 157 + y * 1013 + z * 2741) & 4095]; }
  function noise(x, y, z) {   // 0 to 1, smooth
    var X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), u = x - X, v = y - Y, w = z - Z; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
    return mix(mix(mix(h3(X, Y, Z), h3(X + 1, Y, Z), u), mix(h3(X, Y + 1, Z), h3(X + 1, Y + 1, Z), u), v), mix(mix(h3(X, Y, Z + 1), h3(X + 1, Y, Z + 1), u), mix(h3(X, Y + 1, Z + 1), h3(X + 1, Y + 1, Z + 1), u), v), w);
  }
  function fbm(x, y, z, n) { var s = 0, a = 0.5, t = 0; for (var i = 0; i < (n || 4); i++) { s += a * noise(x, y, z); t += a; a *= 0.5; x = x * 2.03 + 7.1; y = y * 2.03 + 3.7; z = z * 2.03 + 1.3; } return s / t; }
  function ridge(x, y, z, n) { var s = 0, a = 0.5, t = 0; for (var i = 0; i < (n || 4); i++) { var r = 1 - Math.abs(noise(x, y, z) * 2 - 1); s += a * r * r; t += a; a *= 0.5; x = x * 2.03 + 7.1; y = y * 2.03 + 3.7; z = z * 2.03 + 1.3; } return s / t; }

  function ballMap(size, paint, linear) {
    var w = size, h = size >> 1, c = document.createElement('canvas'); c.width = w; c.height = h; var g = c.getContext('2d'), im = g.createImageData(w, h), D = im.data, o = [0, 0, 0], k = 0;
    for (var j = 0; j < h; j++) { var th = (j + 0.5) / h * Math.PI, y = Math.cos(th), r = Math.sin(th);
      for (var i = 0; i < w; i++) { var a = (i + 0.5) / w * Math.PI * 2; paint(-Math.cos(a) * r, y, Math.sin(a) * r, o); D[k++] = clamp(o[0], 0, 1) * 255; D[k++] = clamp(o[1], 0, 1) * 255; D[k++] = clamp(o[2], 0, 1) * 255; D[k++] = 255; } }
    g.putImageData(im, 0, 0); var t = new T.CanvasTexture(c); if (!linear) srgb(t); t.anisotropy = 4; t.wrapS = T.RepeatWrapping; return t;
  }
  function srgb(t) { if (T.sRGBEncoding !== undefined && 'encoding' in t) t.encoding = T.sRGBEncoding; else t.colorSpace = 'srgb'; return t; }

  // ---------- soft things in the air ----------
  // One material for paint and light together: what is added to the picture is colour x alpha, what is taken away is
  // alpha x (1 - glow). Colours are written as they are seen (no tone mapping), like a game's own sprites.
  var BLEND = { transparent: true, depthWrite: false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, side: T.DoubleSide };
  function pointMat() {
    return new T.ShaderMaterial(Object.assign({
      uniforms: { uPx: { value: 600 }, uNear: { value: 0 } },
      vertexShader: 'attribute vec4 aC;attribute vec4 aS;uniform float uPx,uNear;varying vec4 vC;varying vec3 vS;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);float d=max(.05,-mv.z);vC=aC;vS=aS.yzw;' +
        'if(uNear>0.)vC.a*=smoothstep(uNear*.35,uNear,d);gl_PointSize=vC.a<=.002?0.:min(400.,aS.x*uPx/d);gl_Position=projectionMatrix*mv;}',
      fragmentShader: 'varying vec4 vC;varying vec3 vS;float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}' +
        'void main(){vec2 p=(gl_PointCoord-.5)*2.;p.y=-p.y;vec2 u=p;float s=sin(vS.y),c=cos(vS.y);p=mat2(c,-s,s,c)*p;float r=length(p),a=0.;vec3 col=vC.rgb;float k=vS.x;' +
        'if(k<.5){a=smoothstep(1.,.15,r+(ns(p*2.2+vS.y*9.)-.5)*.7);col*=.86+.28*smoothstep(-.8,.8,p.y);}' +
        'else if(k<1.5){a=smoothstep(1.,.78,r);col=mix(col,vec3(1.),.45*smoothstep(.6,0.,length(p-vec2(-.25,.3))));}' +
        'else if(k<2.5){a=smoothstep(1.,.93,r)*(.16+.75*smoothstep(.7,.97,r));float g=smoothstep(.26,.1,length(p-vec2(-.42,.45)));a=max(a,g*.95);col=mix(col,vec3(1.),g);col+=.25*vec3(p.x,p.y,-p.x)*smoothstep(.6,1.,r);}' +
        'else if(k<3.5){float q=max(0.,1.-r);a=min(1.,pow(q,3.)*1.1+q*.09/(abs(p.x)+.03)*smoothstep(1.,.2,abs(p.y))*.55+q*.09/(abs(p.y)+.03)*smoothstep(1.,.2,abs(p.x))*.55);col=mix(col,vec3(1.),smoothstep(.35,0.,r)*.85);}' +
        'else if(k<4.5){a=step(max(abs(p.x),abs(p.y)),.68);}' +
        'else if(k<5.5){float w=.66*sqrt(max(0.,1.-p.y*p.y))*(.66+.34*p.y);a=smoothstep(w,w-.12,abs(p.x));a*=smoothstep(.10,.2,length(p-vec2(0.,1.02)));col*=.84+.26*smoothstep(-.9,.6,p.y);}' +
        'else if(k<6.5){vec2 e=p*1.18+vec2(0.,.18);e.x=abs(e.x);float d=e.x*e.x+pow(e.y-.62*sqrt(e.x),2.);a=smoothstep(.72,.62,d);col=mix(col,vec3(1.),.4*smoothstep(.3,.0,length(p-vec2(-.35,.35))));}' +
        'else if(k<7.5){float w=.34*sin(clamp((p.y+1.)*.5,0.,1.)*3.1416);a=smoothstep(w,w-.09,abs(p.x));col*=1.-.35*smoothstep(.07,.0,abs(p.x));}' +
        'else if(k<8.5){a=smoothstep(1.,.94,r)*smoothstep(.78,.86,r);}' +
        // (a butterfly stays upright: its turn is the beat of its wings)
        'else if(k<9.5){float f=.3+.7*abs(sin(vS.y));vec2 w=vec2(abs(u.x)/f,u.y+.12*(1.-f));float d1=length((w-vec2(.46,.3))/vec2(.47,.42)),d2=length((w-vec2(.34,-.34))/vec2(.33,.36)),d=min(d1,d2);a=smoothstep(1.,.92,d);col*=mix(1.12,.34,smoothstep(.72,.9,d));col=mix(col,vec3(1.),.75*smoothstep(.3,.18,length(w-vec2(.55,.38))));float b=smoothstep(.09,.05,abs(u.x))*smoothstep(.62,.5,abs(u.y));col=mix(col,vec3(.16,.1,.14),b);a=max(a,b);}' +
        'else{float g=atan(p.x,p.y),m=abs(mod(g+.62832,1.25664)-.62832),e=r*cos(m)*.86+r*sin(m)*.62;a=smoothstep(.52,.46,e);col=mix(col,vec3(1.),.5*smoothstep(.34,.0,e));}' +
        'a*=vC.a;if(a<.004)discard;gl_FragColor=vec4(col*a,a*(1.-vS.z));}'
    }, BLEND));
  }
  function buf(g, n, k, name) { var a = new T.BufferAttribute(new Float32Array(n * k), k); a.setUsage(T.DynamicDrawUsage); g.setAttribute(name, a); return a; }
  function points(scene, max) {
    var g = new T.BufferGeometry(), P = buf(g, max, 3, 'position'), C = buf(g, max, 4, 'aC'), S = buf(g, max, 4, 'aS'), m = pointMat(), o = new T.Points(g, m), L = [], self;
    o.frustumCulled = false; o.renderOrder = 8; o.visible = false; scene.add(o);
    // (the size of a metre in pixels is read from the camera as it draws, so it is right in the game and in a preview)
    o.onBeforeRender = function (r, s, cam) { m.uniforms.uPx.value = r.getContext().drawingBufferHeight * cam.projectionMatrix.elements[5] * 0.5; m.uniforms.uNear.value = self.near; };
    self = {
      mesh: o, origin: ZERO, near: 0, kind: KIND, count: function () { return L.length; },
      add: function (p) { p.t = 0; if (p.r == null) p.r = Math.random() * 6.28; if (L.length >= max) L.shift(); L.push(p); return p; },
      clear: function () { L.length = 0; o.visible = false; },
      step: function (dt) {
        var n = 0, O = self.origin;
        for (var i = 0; i < L.length; i++) {
          var p = L[i]; p.t += dt; if (p.t >= p.life) continue; L[n] = p;
          var q = p.t / p.life, d = p.drag ? Math.exp(-p.drag * dt) : 1; p.vx = (p.vx || 0) * d; p.vy = (p.vy || 0) * d - (p.g || 0) * dt; p.vz = (p.vz || 0) * d; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.r += (p.spin || 0) * dt;
          var sw = p.sway ? Math.sin(p.t * 5 + p.r) * p.sway * q : 0, a = (p.a == null ? 1 : p.a) * Math.min(1, q * (p.quick ? 40 : 9)) * (1 - q * q) * (p.twinkle ? 0.55 + 0.45 * Math.sin(p.t * 26 + p.x * 9) : 1);
          P.array[n * 3] = p.x + sw - O.x; P.array[n * 3 + 1] = p.y - O.y; P.array[n * 3 + 2] = p.z - O.z;
          C.array[n * 4] = p.c[0]; C.array[n * 4 + 1] = p.c[1]; C.array[n * 4 + 2] = p.c[2]; C.array[n * 4 + 3] = a;
          S.array[n * 4] = mix(p.s0, p.s1 == null ? p.s0 : p.s1, 1 - (1 - q) * (1 - q)); S.array[n * 4 + 1] = p.kind || 0; S.array[n * 4 + 2] = p.r; S.array[n * 4 + 3] = p.glow || 0; n++;
        }
        L.length = n; g.setDrawRange(0, n); o.visible = n > 0; if (n) P.needsUpdate = C.needsUpdate = S.needsUpdate = true;
      }
    };
    return self;
  }

  // ---------- a band through the last few metres of a path ----------
  function ribbon(scene, along, across) {
    var N = along, M = across, g = new T.BufferGeometry(), P = buf(g, N * M, 3, 'position'), C = buf(g, N * M, 4, 'aC'), G = buf(g, N * M, 1, 'aG'), ix = [], H = [], out = { x: 0, y: 0, c: [1, 1, 1], a: 0, glow: 1 }, self;
    for (var i = 0; i < N - 1; i++) for (var j = 0; j < M - 1; j++) { var a = i * M + j; ix.push(a, a + 1, a + M, a + 1, a + M + 1, a + M); } g.setIndex(ix);
    var m = new T.ShaderMaterial(Object.assign({ uniforms: { uNear: { value: 0 } },
      vertexShader: 'attribute vec4 aC;attribute float aG;uniform float uNear;varying vec4 vC;varying float vG;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);vC=aC;vG=aG;if(uNear>0.)vC.a*=smoothstep(uNear*.35,uNear,-mv.z);gl_Position=projectionMatrix*mv;}',
      fragmentShader: 'varying vec4 vC;varying float vG;void main(){gl_FragColor=vec4(vC.rgb*vC.a,vC.a*(1.-vG));}' }, BLEND));
    var o = new T.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 7; o.visible = false; scene.add(o);
    self = {
      mesh: o, origin: ZERO, near: 0,
      push: function (x, y, z) { var p = H[0]; if (p && Math.hypot(x - p[0], y - p[1], z - p[2]) > 8) H.length = 0; else if (p && H[1] && Math.hypot(p[0] - H[1][0], p[1] - H[1][1], p[2] - H[1][2]) < 0.04) { p[0] = x; p[1] = y; p[2] = z; return; } H.unshift([x, y, z]); if (H.length > 90) H.pop(); },
      clear: function () { H.length = 0; o.visible = false; },
      step: function (dt, t, metres, right, shape) {
        if (H.length < 3) { o.visible = false; return; } o.visible = true; m.uniforms.uNear.value = self.near;
        var O = self.origin, seg = 0, done = 0, len = Math.hypot(H[0][0] - H[1][0], H[0][1] - H[1][1], H[0][2] - H[1][2]);
        for (var i = 0; i < N; i++) {
          var q = i / (N - 1), want = q * metres; while (want > done + len && seg < H.length - 2) { done += len; seg++; len = Math.hypot(H[seg][0] - H[seg + 1][0], H[seg][1] - H[seg + 1][1], H[seg][2] - H[seg + 1][2]); }
          var A = H[seg], B = H[seg + 1], f = len > 1e-6 ? clamp((want - done) / len, 0, 1) : 0, x = mix(A[0], B[0], f), y = mix(A[1], B[1], f), z = mix(A[2], B[2], f), short = want > done + len + 0.01, rx, rz;
          if (right) { rx = right[0]; rz = right[1]; } else { rx = A[2] - B[2]; rz = B[0] - A[0]; var rl = Math.hypot(rx, rz); if (rl > 1e-5) { rx /= rl; rz /= rl; self.rx = rx; self.rz = rz; } else { rx = self.rx || 0; rz = self.rz || 0; } }
          for (var j = 0; j < M; j++) {
            var k = i * M + j; out.y = 0; out.glow = 1; shape(q, j / (M - 1) * 2 - 1, t, out);
            P.array[k * 3] = x + rx * out.x - O.x; P.array[k * 3 + 1] = y + out.y - O.y; P.array[k * 3 + 2] = z + rz * out.x - O.z;
            C.array[k * 4] = out.c[0]; C.array[k * 4 + 1] = out.c[1]; C.array[k * 4 + 2] = out.c[2]; C.array[k * 4 + 3] = short ? 0 : Math.max(0, out.a); G.array[k] = out.glow;
          }
        }
        P.needsUpdate = C.needsUpdate = G.needsUpdate = true;
      }
    };
    return self;
  }

  // ---------- solid bits that fly, turn and fall ----------
  function pieces(scene, geo, max, mat) {
    var o = new T.InstancedMesh(geo, mat, max), L = [], self, M4 = new T.Matrix4(), Q = new T.Quaternion(), V = new T.Vector3(), S = new T.Vector3(), E = new T.Euler(), col = new T.Color();
    o.instanceColor = new T.InstancedBufferAttribute(new Float32Array(max * 3).fill(1), 3); o.frustumCulled = false; o.count = 0; o.visible = false; scene.add(o);
    self = {
      mesh: o, origin: ZERO, count: function () { return L.length; }, clear: function () { L.length = 0; o.visible = false; },
      add: function (p) { p.t = 0; var w = p.spin === 0 ? 0 : 6; p.rx = Math.random() * w; p.ry = Math.random() * w; p.rz = Math.random() * w; if (L.length >= max) L.shift(); L.push(p); },
      step: function (dt) {
        var n = 0, O = self.origin;
        for (var i = 0; i < L.length; i++) {
          var p = L[i]; p.t += dt; if (p.t >= p.life) { if (p.end) p.end(p); continue; } L[n] = p; var d = p.drag ? Math.exp(-p.drag * dt) : 1, q = p.t / p.life;
          p.vx *= d; p.vy = p.vy * d - (p.g == null ? 9.8 : p.g) * dt; p.vz *= d; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.floor != null && p.y < p.floor) { p.y = p.floor; p.vy = Math.abs(p.vy) * 0.35; p.vx *= 0.7; p.vz *= 0.7; }
          var w = (p.spin == null ? 6 : p.spin); p.rx += w * dt; p.ry += w * 0.7 * dt; Q.setFromEuler(E.set(p.rx, p.ry, p.rz)); S.setScalar(p.s * Math.min(1, (1 - q) * 3)); if (p.flat) S.z *= p.flat;
          o.setMatrixAt(n, M4.compose(V.set(p.x - O.x, p.y - O.y, p.z - O.z), Q, S)); col.setRGB(p.c[0], p.c[1], p.c[2]); col.convertSRGBToLinear(); col.toArray(o.instanceColor.array, n * 3); n++;
        }
        L.length = n; o.count = n; o.visible = n > 0; if (n) o.instanceMatrix.needsUpdate = o.instanceColor.needsUpdate = true;
      }
    };
    return self;
  }

  // light for a preview to reflect: a dark room with a few bright panels, as this renderer's own environment map
  function room(renderer, c) {
    c = c || {}; var s = new T.Scene(), box = new T.Mesh(new T.BoxGeometry(20, 12, 20), new T.MeshBasicMaterial({ color: c.wall || 0x4a4668, side: T.BackSide })); s.add(box);
    (c.panels || [[0xffffff, 6, 3, 0, 5.8, 0], [0xffb0d8, 4, 3, -9.6, 1, -4], [0xa8d8ff, 4, 4, 9.6, 1, 3], [0xffe2b0, 5, 2, 2, 1, 9.6]]).forEach(function (p) { var m = new T.Mesh(new T.PlaneGeometry(p[1], p[2]), new T.MeshBasicMaterial({ color: new T.Color(p[0]).multiplyScalar(c.power || 3), side: T.DoubleSide })); m.position.set(p[3], p[4], p[5]); m.lookAt(0, 0, 0); s.add(m); });
    var pm = new T.PMREMGenerator(renderer), t = pm.fromScene(s, 0.03).texture; pm.dispose(); return t;
  }

  window.LookFx = { KIND: KIND, points: points, ribbon: ribbon, pieces: pieces, ballMap: ballMap, room: room, srgb: srgb, noise: noise, fbm: fbm, ridge: ridge, hsl: hsl, hex: hex, mix: mix, mix3: mix3, step: step, clamp: clamp };
})();
