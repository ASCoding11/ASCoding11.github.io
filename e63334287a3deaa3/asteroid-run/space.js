/*
 * Asteroid Run: the crystals, the finish gate, and the space outside the tunnel (stars, clouds of colour, a planet, drifting rocks).
 *
 *   const SPACE = window.AsteroidSpace(THREE, S, { scene, U, THEMES })     S: ../chromaflage/shapes.js, U: TILES.U (time, fog)
 *   SPACE.gems.put(i, matrix), SPACE.gems.end(n)       the crystals (index.html: updateCrystals)
 *   SPACE.gate(W, TL)                                  the finish for this level (none in Endless)
 *   SPACE.zone(theme)                                  what is outside this zone; it fades over from the last one
 *   SPACE.frame(dt, camera, sky, o)                    once a frame. sky: the background colour, o.dark: the lights are out,
 *                                                      o.plain: Fast graphics (fewer rocks), o.dpr: how sharp the picture is
 *
 * LOOKS ONLY, and quiet ones: a hole in the tunnel has to read as a hole at a glance, so nothing out here is ever as bright as a
 * tile, and straight ahead, where the far end of the tunnel fades out, the sky stays its plain colour.
 */
window.AsteroidSpace = function (THREE, S, E) {
  'use strict';
  const PI = Math.PI, TAU = PI * 2, { sin, cos, abs, max, min, floor, hypot } = Math, { rbox, turn, rand } = S, { scene, U } = E;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t;
  const FOG = 'uniform vec3 uFog; uniform vec2 uFogR;', shader = (u, v, f, o) => new THREE.ShaderMaterial(Object.assign({ uniforms: u, vertexShader: v, fragmentShader: f }, o || {}));

  // ================================================================ crystals
  // cut like a real stone: a girdle of six, two rows of facets, a point at each end. Every facet is flat, and flashes as it turns.
  const GEM = 170, gemGeo = (() => {
    const g = S.G(), R = [[0, -.36], [.15, -.16], [.215, .02], [.165, .14], [0, .36]], ring = (r, y, a) => [...Array(6)].map((_, i) => { const t = (i + a) / 6 * TAU; return [cos(t) * r, y, sin(t) * r]; });
    const L = [ring(R[1][0], R[1][1], 0), ring(R[2][0], R[2][1], .5), ring(R[3][0], R[3][1], 0)], tri = (a, b, c) => { const u = [0, 1, 2].map((e) => b[e] - a[e]), w = [0, 1, 2].map((e) => c[e] - a[e]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = hypot(...n) || 1, m = [0, 1, 2].map((e) => (a[e] + b[e] + c[e]) / 3), s = n[0] * m[0] + n[1] * m[1] * .4 + n[2] * m[2] < 0 ? -1 : 1, q = (p) => g.v(p[0], p[1], p[2], n[0] / l * s, n[1] / l * s, n[2] / l * s); if (s > 0) g.t(q(a), q(b), q(c)); else g.t(q(a), q(c), q(b)); };
    for (let i = 0; i < 6; i++) { const j = (i + 1) % 6; tri([0, R[0][1], 0], L[0][i], L[0][j]); tri(L[0][i], L[0][j], L[1][i]); tri(L[0][j], L[1][j], L[1][i]); tri(L[1][i], L[1][j], L[2][j]); tri(L[1][i], L[2][j], L[2][i]); tri(L[2][i], L[2][j], [0, R[4][1], 0]); }
    const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.BufferAttribute(new Float32Array(g.P), 3)); b.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(g.N), 3)); b.setIndex(g.I); return b;
  })();
  const gemMat = shader({ uT: U.uT }, `
    varying vec3 vN,vV; varying float vY;
    void main(){ mat3 m=mat3(modelMatrix)*mat3(instanceMatrix); vec4 w=modelMatrix*(instanceMatrix*vec4(position,1.)); vN=normalize(m*normal); vV=cameraPosition-w.xyz; vY=position.y; gl_Position=projectionMatrix*viewMatrix*w; }`, `
    uniform float uT; varying vec3 vN,vV; varying float vY;
    // what a facet mirrors: a dark room with a few bright windows
    float room(vec3 d){ return smoothstep(.55,.75,sin(d.x*5.+1.)*sin(d.y*4.+.6)*.5+.5)*.9+smoothstep(.2,1.,d.y)*.35; }
    void main(){ vec3 n=normalize(vN),v=normalize(vV); float k=clamp(dot(n,v),0.,1.),e=room(reflect(-v,n)),i=room(refract(-v,n,.62)*1.7);
      vec3 c=mix(vec3(.02,.42,.78),vec3(.3,.93,1.),k*.7+vY*.6); c+=vec3(.25,.75,.9)*i*.5+vec3(1.)*e*(.4+.6*pow(1.-k,2.)); c+=vec3(.5,.95,1.)*pow(1.-k,3.)*.55;
      gl_FragColor=vec4(c,1.); }`);
  const gemMesh = new THREE.InstancedMesh(gemGeo, gemMat, GEM); gemMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); gemMesh.frustumCulled = false; gemMesh.count = 0; gemMesh.visible = false; scene.add(gemMesh);
  // a soft glow round each one, always facing you
  const haloMat = shader({ uT: U.uT }, `varying vec2 q; void main(){ q=position.xy; vec4 c=viewMatrix*modelMatrix*vec4(instanceMatrix[3].xyz,1.); c.xy+=position.xy*1.25; c.z+=.1; gl_Position=projectionMatrix*c; }`,
    'varying vec2 q; void main(){ float d=length(q)*2.,a=max(0.,1.-d); float s=max(0.,1.-abs(q.x)*22.)*max(0.,1.-abs(q.y)*2.6)+max(0.,1.-abs(q.y)*22.)*max(0.,1.-abs(q.x)*2.6); gl_FragColor=vec4(vec3(.3,.85,1.)*(a*a*.5+s*a*.35),1.); }', { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const haloMesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), haloMat, GEM); haloMesh.instanceMatrix = gemMesh.instanceMatrix; haloMesh.frustumCulled = false; haloMesh.count = 0; haloMesh.visible = false; haloMesh.renderOrder = 2; scene.add(haloMesh);
  const gems = { max: GEM, put(i, m) { gemMesh.instanceMatrix.array.set(m.elements, i * 16); }, end(n) { gemMesh.count = haloMesh.count = n; gemMesh.visible = haloMesh.visible = n > 0; if (!n) return; gemMesh.instanceMatrix.updateRange.count = n * 16; gemMesh.instanceMatrix.needsUpdate = true; } };

  // ================================================================ the finish: a heavy ring round the tunnel, with a light running round it and a curtain of light across
  const gateMat = shader({ uT: U.uT, uFog: U.uFog, uFogR: U.uFogR }, `
    attribute vec3 tone; attribute vec3 k; varying vec3 vC,vN,vV,vP; varying vec3 vK; varying float vF;
    void main(){ vC=tone; vK=k; vN=normal; vec4 w=modelMatrix*vec4(position,1.); vP=position; vV=cameraPosition-w.xyz; vec4 q=viewMatrix*w; vF=-q.z; gl_Position=projectionMatrix*q; }`, `
    ${FOG} uniform float uT; varying vec3 vC,vN,vV,vP; varying vec3 vK; varying float vF;
    void main(){ vec3 n=normalize(vN),v=normalize(vV); float d=max(0.,dot(n,normalize(vec3(vP.xy*-.12,.75))));
      vec3 c=vC*(.38+.75*d)+vec3(.8,1.,.6)*pow(max(0.,dot(n,normalize(v+vec3(-.2,.5,.6)))),40.)*vK.y;
      // vK.x: a light, vK.z: how far round the ring it is
      float r=fract(vK.z*2.-uT*.55); c=mix(c,vC*(.75+.95*smoothstep(.55,1.,r)),vK.x);
      gl_FragColor=vec4(mix(c,uFog,smoothstep(uFogR.x,uFogR.y,vF)),1.); }`);
  const veilMat = shader({ uT: U.uT, uFog: U.uFog, uFogR: U.uFogR, uN: { value: 6 }, uR: { value: 5 } }, 'varying vec2 q; varying float vF; void main(){ q=position.xy; vec4 w=viewMatrix*modelMatrix*vec4(position,1.); vF=-w.z; gl_Position=projectionMatrix*w; }', `
    uniform float uT,uN,uR; ${FOG} varying vec2 q; varying float vF;
    void main(){ float a=atan(q.y,q.x),s=6.28318/uN,r=length(q)*cos(mod(a+1.5708+s*.5,s)-s*.5)/uR;   // 0 in the middle, 1 at the ring
      float w=.5+.5*sin(r*17.-uT*3.2+sin(a*3.+uT*.7)*.8),g=.1+.2*pow(r,3.)+.16*w*w*r+.55*smoothstep(.88,1.,r)*(.6+.4*w);
      gl_FragColor=vec4(vec3(.71,1.,.24)*g*(1.-smoothstep(uFogR.x,uFogR.y,vF)),1.); }`, { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
  let gate = null;
  function makeGate(W, TL) {
    if (gate) { scene.remove(gate); gate.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); gate = null; }
    if (!isFinite(W.fin)) return;
    gate = new THREE.Group(); const N = W.N, R = W.a / cos(PI / N), th = TAU / N, half = W.a * Math.tan(PI / N), P = [], Q = [], C = [], K = [], I = [];
    const add = (hex, k, gl, fn, rounds) => { const g = S.G(); fn(g); const c = new THREE.Color(hex), b = P.length / 3; for (let i = 0; i < g.n; i++) { P.push(g.P[i * 3], g.P[i * 3 + 1], g.P[i * 3 + 2]); Q.push(g.N[i * 3], g.N[i * 3 + 1], g.N[i * 3 + 2]); C.push(c.r, c.g, c.b); K.push(k, gl, rounds == null ? (Math.atan2(g.P[i * 3 + 1], g.P[i * 3]) + PI) / TAU : rounds); } for (const i of g.I) I.push(i + b); };
    // one side, lying on the floor (its middle at the bottom), then turned round to each of the others. in: how far it stands into the tunnel
    for (let s = 0; s < N; s++) {
      const put = (hex, k, gl, fn) => add(hex, k, gl, (g) => { fn(g); g.move(0, { rz: s * th }); }), y = -W.a, e = half + .02;
      put('#5d9a2e', 0, .5, (g) => rbox(g, -e, y - .5, -.32, e, y + .2, .32, .05, 1));
      put('#b6ff3b', 0, .8, (g) => rbox(g, -e + .3, y + .16, -.2, e - .3, y + .44, .2, .05, 1));
      put('#f1ffcf', 1, 0, (g) => { rbox(g, -e + .42, y + .24, .19, e - .42, y + .34, .235, .015, 1); rbox(g, -e + .36, y - .04, .315, e - .36, y + .06, .35, .015, 1); });
      const n = max(1, Math.round(half * 1.2)); put('#2f4c1c', 0, .3, (g) => { for (let i = 0; i < n; i++) { const x = (i + .5) / n * 2 * (half - .5) - (half - .5); rbox(g, x - .16, y - .3, .3, x + .16, y - .12, .37, .02, 1); } });
      // a block over each corner
      add('#d9ff8e', 0, .9, (g) => { const a = -PI / 2 + (s + .5) * th, st = g.n; rbox(g, -.42, -.36, -.4, .42, .36, .4, .08, 1); g.move(st, { rz: a + PI / 2 }); g.move(st, { x: cos(a) * (R - .12), y: sin(a) * (R - .12) }); });
      add('#f7ffe0', 1, 0, (g) => { const a = -PI / 2 + (s + .5) * th; turn(g, [[0, 0], [.15, 0, 1], [.15, .03], [.1, .06], [0, .07]], 14); g.move(0, { rx: PI / 2 }); g.move(0, { x: cos(a) * (R - .16), y: sin(a) * (R - .16), z: .4 }); });
    }
    const geo = new THREE.BufferGeometry(), at = (k, a) => geo.setAttribute(k, new THREE.BufferAttribute(new Float32Array(a), 3)); at('position', P); at('normal', Q); at('tone', C); at('k', K); geo.setIndex(P.length / 3 > 65535 ? new THREE.BufferAttribute(new Uint32Array(I), 1) : I);
    { const m = new THREE.Mesh(geo, gateMat); m.renderOrder = 1; gate.add(m); }
    const veil = new THREE.Mesh(new THREE.CircleGeometry(R - .5 / cos(PI / N), N), veilMat); veil.geometry.rotateZ(-PI / 2 + PI / N); veilMat.uniforms.uN.value = N; veilMat.uniforms.uR.value = W.a - .44; veil.renderOrder = 2; gate.add(veil);
    gate.position.z = -W.fin * TL; scene.add(gate);
  }

  // ================================================================ outside
  // a colour and a second one for the clouds of each zone, where its planet hangs (across, up), how big it is, and whether it has rings
  const OUT = {
    launch: ['#2b46c8', '#7a3fb8', -.62, .42, 34, 1], roll: ['#1a8a62', '#2f6fae', .66, .5, 26, 0], frost: ['#2a7fc4', '#78c8e8', -.7, .3, 40, 1], rubble: ['#6a6080', '#9a6a50', .6, .34, 30, 0], junction: ['#6a3fd0', '#b04a9a', -.6, .55, 28, 1], gauntlet: ['#a02038', '#d0602a', .7, .38, 36, 0],
    drift: ['#158a98', '#3a62c0', -.68, .46, 30, 1], burn: ['#b85a14', '#c02a4a', .64, .42, 38, 0], spring: ['#b03a7a', '#7a4ad0', -.6, .5, 32, 1], hush: ['#3a34a0', '#2a5a90', .66, .4, 24, 0], comet: ['#a8780f', '#c04a30', -.66, .36, 34, 1], core: ['#9a2a90', '#5a34c8', .6, .46, 40, 1]
  };
  OUT.endless = OUT.launch;
  // Everything far away is drawn last, at the very back (z = w), so nothing is spent on what the tunnel hides. It counts as
  // solid even where it is added on: three.js draws `transparent` things later still, after the crystals' glow.
  const BACK = { depthWrite: false }, FAR = { depthWrite: false, blending: THREE.AdditiveBlending }, away = (e) => 'vec4 z_=projectionMatrix*' + e + '; gl_Position=z_.xyww;';
  const root = new THREE.Group(); scene.add(root);
  const noise = (() => { const R = rand(77), g = [...Array(4096)].map(() => R()), h = (x, y, z) => g[(x * 17 + y * 131 + z * 709) & 4095], f = (t) => t * t * (3 - 2 * t); return (x, y, z) => { const X = floor(x), Y = floor(y), Z = floor(z), u = f(x - X), v = f(y - Y), w = f(z - Z); let s = 0; for (let i = 0; i < 8; i++) s += h(X + (i & 1), Y + (i >> 1 & 1), Z + (i >> 2)) * (i & 1 ? u : 1 - u) * (i & 2 ? v : 1 - v) * (i & 4 ? w : 1 - w); return s; }; })();
  const cloud = (x, y, z) => { let s = 0, a = .5, k = 1.7; for (let i = 0; i < 5; i++) { s += noise(x * k + 40, y * k + 40, z * k + 40) * a; a *= .52; k *= 2.1; } return s; };
  const uL = { value: new THREE.Vector3(-.5, .4, .75) }, uSky = { uSky: { value: new THREE.Color() }, uA: { value: new THREE.Color() }, uB: { value: new THREE.Color() }, uK: { value: 1 } };
  // the clouds: worked out once at the corners of a fine dome
  {
    const g = new THREE.SphereGeometry(290, 80, 54), P = g.attributes.position, q = new Float32Array(P.count * 2);
    for (let i = 0; i < P.count; i++) { const x = P.getX(i) / 290, y = P.getY(i) / 290, z = P.getZ(i) / 290, w = cloud(x * .6 + 3, y * .6, z * .6), c = clamp((cloud(x + w * 1.1, y + w * .8, z) - .43) * 3.4, 0, 1), away = clamp((hypot(x, y) - .2) * 2.6, 0, 1) * (z > 0 ? .8 : 1); q[i * 2] = c * c * away; q[i * 2 + 1] = clamp((cloud(x * 1.3 + 9, y * 1.3, z * 1.3 + 4) - .4) * 3.5, 0, 1); }
    g.setAttribute('q', new THREE.BufferAttribute(q, 2));
    const m = new THREE.Mesh(g, shader(uSky, 'attribute vec2 q; varying vec2 v; void main(){ v=q; ' + away('modelViewMatrix*vec4(position,1.)') + ' }', 'uniform vec3 uSky,uA,uB; uniform float uK; varying vec2 v; void main(){ float n=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))-.5; gl_FragColor=vec4(uSky+mix(uA,uB,v.y)*v.x*.27*uK+n*.006,1.); }', Object.assign({ side: THREE.BackSide }, BACK)));
    m.renderOrder = 10; m.frustumCulled = false; root.add(m);
  }
  // the stars: a few big, most small, some of them coloured, and slowly twinkling
  {
    const n = 1500, p = new Float32Array(n * 3), k = new Float32Array(n * 4), R = rand(42), TINT = [[.81, .83, 1], [1, .9, .75], [.7, .86, 1], [1, .78, .78]];
    for (let i = 0; i < n; i++) { const z = R() * 2 - 1, a = R() * TAU, r = Math.sqrt(1 - z * z); p.set([cos(a) * r * 280, sin(a) * r * 280, z * 280], i * 3); const t = TINT[R() < .55 ? 0 : 1 + floor(R() * 3)], b = R(); k.set([t[0], t[1], t[2], b > .975 ? 4.2 : b > .85 ? 2.7 : 1.5 + R() * .6], i * 4); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('k', new THREE.BufferAttribute(k, 4));
    const m = new THREE.Points(g, shader({ uT: U.uT, uDpr: { value: 1 } }, 'attribute vec4 k; uniform float uT,uDpr; varying vec4 v; void main(){ v=k; v.w=.72+.28*sin(uT*(1.+fract(position.x)*2.)+position.y); gl_PointSize=k.w*uDpr; ' + away('modelViewMatrix*vec4(position,1.)') + ' v.w*=step(1.4,k.w)*min(1.,.55+k.w*.16); }', 'varying vec4 v; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(v.rgb,v.w*smoothstep(1.,.35,d)); }', FAR));
    m.renderOrder = 11; m.frustumCulled = false; root.add(m); root.stars = m;
  }
  // the planet, lit from one side; banded, with rings for some zones
  const uPl = { uA: uSky.uA, uB: uSky.uB, uSky: uSky.uSky, uK: { value: 1 }, uL }, planet = new THREE.Group(); root.add(planet);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 26), shader(uPl, 'varying vec3 n,p; void main(){ p=position; n=normal; ' + away('modelViewMatrix*vec4(position,1.)') + ' }', `
    uniform vec3 uA,uB,uSky,uL; uniform float uK; varying vec3 n,p;
    void main(){ float l=dot(normalize(n),normalize(uL)),b=.5+.5*sin(p.y*13.+sin(p.x*5.+p.y*9.)*.9),d=smoothstep(-.12,.75,l); vec3 c=mix(uA,uB,b)*(.09+.62*d)+vec3(.2)*pow(max(0.,l),3.)*.35; gl_FragColor=vec4(mix(uSky,uSky+c*.62,uK),1.); }`, BACK)); ball.renderOrder = 12; planet.add(ball);
  const rings = new THREE.Mesh(new THREE.RingGeometry(1.35, 2.15, 72, 1), shader(uPl, 'varying vec3 p; varying float s; void main(){ p=position; vec4 w=modelViewMatrix*vec4(position,1.),c=modelViewMatrix*vec4(0.,0.,0.,1.); vec3 l=normalize(c.xyz),o=w.xyz-c.xyz; float k=dot(o,l); s=length(o-l*k)/length(modelViewMatrix[0].xyz)+(k>0.?0.:9.); ' + away('w') + ' }', `
    uniform vec3 uA,uB; uniform float uK; varying vec3 p; varying float s;
    void main(){ float r=length(p.xy),b=(.5+.5*sin(r*47.))*(.6+.4*sin(r*19.)); if(s<1.)discard; b*=smoothstep(1.35,1.42,r)*smoothstep(2.15,2.05,r); gl_FragColor=vec4(mix(uB,vec3(.8),.3)*b*.3*uK,1.); }`, Object.assign({ side: THREE.DoubleSide }, FAR))); rings.rotation.set(1.78, .3, 0); rings.renderOrder = 13; planet.add(rings);
  // drifting rocks, far enough off that nobody would take one for a tile. They come round again once you have passed them.
  const NR = 34, SPAN = 260, rocks = []; let rockMesh;
  {
    const g = new THREE.IcosahedronGeometry(1, 2), P = g.attributes.position, seen = {}, v = new THREE.Vector3(), Cd = [...Array(7)].map((_, i) => { const a = i * 2.4, z = 1 - (i + .5) / 3.5; return new THREE.Vector3(cos(a) * Math.sqrt(1 - z * z), sin(a) * Math.sqrt(1 - z * z), z); });
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); let k = .74 + noise(v.x * 1.6 + 5, v.y * 1.6 + 5, v.z * 1.6 + 5) * .5; Cd.forEach((c, j) => { const d = v.distanceTo(c) / (.3 + (j % 3) * .13); if (d < 1) k -= .13 * (1 - d * d); else if (d < 1.3) k += .03; }); P.setXYZ(i, v.x * k * 1.25, v.y * k * .9, v.z * k); }
    g.computeVertexNormals();
    rockMesh = new THREE.InstancedMesh(g, shader({ uA: uSky.uA, uSky: uSky.uSky, uK: uSky.uK, uL, uFogR: { value: new THREE.Vector2(90, 190) } }, 'varying vec3 n; varying float f; void main(){ n=mat3(instanceMatrix)*normal; vec4 w=viewMatrix*(instanceMatrix*vec4(position,1.)); f=-w.z; gl_Position=projectionMatrix*w; }', 'uniform vec3 uA,uSky,uL; uniform vec2 uFogR; uniform float uK; varying vec3 n; varying float f; void main(){ vec3 m=normalize(n); float l=max(0.,dot(m,normalize(uL))); vec3 c=vec3(.17,.16,.18)*l*1.15+uA*(.05+.13*max(0.,dot(m,vec3(.7,-.5,-.2)))); gl_FragColor=vec4(mix(uSky+c*(.35+.65*uK),uSky,smoothstep(uFogR.x,uFogR.y,f)),1.); }'), NR);
    rockMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); rockMesh.frustumCulled = false; rockMesh.renderOrder = 3; scene.add(rockMesh);
    const R = rand(19); for (let i = 0; i < NR; i++) { const a = R() * TAU, d = 24 + R() * R() * 70; rocks.push({ x: cos(a) * d, y: sin(a) * d, z: R() * SPAN, s: (.7 + R() * R() * 4.2) * (d / 40 + .5), ax: new THREE.Vector3(R() - .5, R() - .5, R() - .5).normalize(), w: (R() - .5) * .5, v: 1 + R() * 3 }); }
  }
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), p3 = new THREE.Vector3(), s3 = new THREE.Vector3(), cA = new THREE.Color(), cB = new THREE.Color(); let now = null, time = 0, k = 1, hang = [0, 0, 30, 0];
  return {
    gems, gate: makeGate, get gateGroup() { return gate; }, U: uSky,
    zone(theme) { const o = OUT[theme] || OUT.launch; if (now === o) return; const first = !now; now = o; cA.set(o[0]); cB.set(o[1]); if (first) this.cut(); },
    // a new run: no fading over from the last one
    cut() { uSky.uA.value.copy(cA); uSky.uB.value.copy(cB); hang = now.slice(2); uPl.uK.value = k = 1; },
    frame(dt, camera, sky, { dark, plain, dpr }) {
      time += dt; const e = min(1, dt * 1.5); uSky.uA.value.lerp(cA, e); uSky.uB.value.lerp(cB, e); uSky.uSky.value.copy(sky); k += ((dark ? .16 : 1) - k) * min(1, dt * 3); uSky.uK.value = k;
      root.position.copy(camera.position); root.stars.material.uniforms.uDpr.value = max(1, dpr || 1);
      // the planet sinks away while the zone changes, and the next one comes up
      const same = hang[0] === now[2] && hang[1] === now[3]; uPl.uK.value = clamp(uPl.uK.value + (same ? 1 : -1) * dt * .8, 0, 1); if (!same && uPl.uK.value <= 0) hang = now.slice(2);
      planet.position.set(hang[0], hang[1], -.72).normalize().multiplyScalar(270); planet.scale.setScalar(hang[2]); planet.rotation.z = .3; uL.value.set(hang[0] < 0 ? .75 : -.75, .42, .62); rings.visible = !!hang[3]; planet.visible = k > .3;
      const n = plain ? 12 : NR, cz = camera.position.z; for (let i = 0; i < n; i++) { const r = rocks[i]; let z = (r.z + time * r.v - cz) % SPAN; if (z < 0) z += SPAN; z = cz + 30 - z; q4.setFromAxisAngle(r.ax, time * r.w + i); m4.compose(p3.set(r.x, r.y, z), q4, s3.setScalar(r.s)); rockMesh.instanceMatrix.array.set(m4.elements, i * 16); }
      rockMesh.count = n; rockMesh.instanceMatrix.needsUpdate = true; rockMesh.visible = k > .3;
    }
  };
};
