/*
 * Sloped's Locker: how its looks are drawn. Who may see it, what is owned, the odds and the screen are ../lockerkit.js;
 * the names and rarities are ../shop/catalog/rollaway.js (a look's number is its place in that list, so new ones go at
 * the end of a run's list only while none are on sale). Fetched by ../gameshop.js (data-looks) for someone who may see
 * it, after the game: it uses the game's own scene, ball, deck colours and SK.mat, and hooks in through LOOK (index.html).
 *
 * LOOKS ONLY. The ball's size and physics, the track and its hazards never change. A skyway only recolours the plates:
 * the cyan drop edges, magenta rails, amber ramps, pads and hazards keep their colours on every one, because players read
 * the track by them. What trails behind the ball fades out near the camera, so it can't cover what is ahead.
 */
(function start() {
  'use strict';
  if (!window.BackRoomLockerKit || !window.LookFx || typeof LOOK === 'undefined') return;
  if (jobs) { LOOK.waiting.push(start); return; } // the game is still making its world: come back when it stands
  const T = THREE, X = LookFx, K = X.KIND, { noise, fbm, ridge, step, clamp, mix, mix3, hsl, hex } = X;
  const lin = h => new T.Color(h).convertSRGBToLinear();
  const time = { value: 0 };

  // ---------------------------------------------------------------- balls
  // paint(x, y, z, out): the colour in that direction. glow: the light in the grooves and on the deck. cage: the steel
  // bands stay (a ball with no pattern needs them, or its roll wouldn't show). lit: a second picture that glows.
  const A = h => hex(h), veins = (x, y, z, f) => Math.pow(ridge(x * f, y * f, z * f, 5), 9);
  const BALL = {
    1: { glow: '#cfe4ff', cage: 1, metal: 0.95, rough: 0.34, paint: (x, y, z, o) => { const v = 0.5 + 0.2 * noise(x * 3, y * 90, z * 3) + 0.05 * noise(x * 60, y * 60, z * 60); o[0] = v; o[1] = v * 1.02; o[2] = v * 1.06; } },
    2: { glow: '#ffc27a', metal: 0, rough: 0.42, paint: (x, y, z, o) => { const r = Math.hypot(x + 0.25, z * 1.05) + 0.1 * fbm(x * 2, y * 1.2, z * 2, 3), g = 0.5 + 0.5 * Math.sin(r * 44), f = noise(x * 30, y * 3, z * 30); mix3(A('#7d4a20'), A('#d39a55'), clamp(g * 0.75 + f * 0.35, 0, 1), o); const k = Math.abs(y) < 0.05 ? 0.45 : 1; o[0] *= k; o[1] *= k; o[2] *= k; } },
    3: { glow: '#ff9a5a', metal: 0, rough: 0.6, paint: (x, y, z, o) => { const s = Math.sin(y * 5 + 5 * fbm(x * 1.3, y * 1.3, z * 1.3, 2) + x * 2); const c = s > 0.45 ? A('#ff6a3a') : s > -0.35 ? A('#19a7a0') : A('#ffe08a'); o[0] = c[0]; o[1] = c[1]; o[2] = c[2]; } },
    4: { glow: '#ff9d6a', metal: 0, rough: 0.95, paint: (x, y, z, o) => { const v = 0.82 + 0.16 * Math.sin(y * 60 + noise(x * 2, y * 2, z * 2) * 4) * step(0, 0.5, noise(x * 3, y * 9, z * 3)) + 0.2 * (fbm(x * 5, y * 5, z * 5, 3) - 0.5), sp = noise(x * 34, y * 34, z * 34) > 0.86 ? 0.72 : 1; o[0] = 0.76 * v * sp; o[1] = 0.4 * v * sp; o[2] = 0.26 * v * sp; if (Math.abs(y - 0.35) < 0.035 || Math.abs(y + 0.35) < 0.035) mix3(o, A('#f1dcc0'), 0.85, o); } },
    5: { glow: '#e8ecff', metal: 0.05, rough: 0.12, paint: (x, y, z, o) => { const w = fbm(x * 1.6, y * 1.6, z * 1.6, 3) * 2, v = clamp(veins(x + w * 0.4, y + w * 0.3, z, 1.7) * 2.4, 0, 1), s = fbm(x * 2.4 + 4, y * 2.4, z * 2.4, 4); mix3([0.74, 0.74, 0.73], [0.5, 0.52, 0.58], step(0.4, 0.7, s), o); mix3(o, [0.08, 0.09, 0.14], clamp(v * 1.5, 0, 1), o); } },
    6: { glow: '#a8f0ff', metal: 0, rough: 0.03, color: '#c8f2ff', alpha: 0.3, inner: 'vanes' },
    7: { glow: '#ffffff', metal: 0, rough: 0.32, paint: (x, y, z, o) => { const n = Math.floor(((Math.atan2(z, x) / Math.PI + 1) / 2) * 6 + 0.0001) % 6, c = Math.abs(y) > 0.955 ? [1, 1, 1] : [A('#ff4d5a'), [1, 1, 1], A('#ffc62e'), [1, 1, 1], A('#2f8dff'), [1, 1, 1]][n]; o[0] = c[0]; o[1] = c[1]; o[2] = c[2]; } },
    8: { glow: '#ffa873', cage: 1, metal: 0.85, rough: 0.3, paint: (x, y, z, o) => { const p = step(0.52, 0.66, fbm(x * 2.2, y * 2.2, z * 2.2, 5)), h = 0.9 + 0.2 * noise(x * 14, y * 14, z * 14); mix3([0.86 * h, 0.47 * h, 0.27 * h], [0.27, 0.62, 0.53], p, o); } },
    9: { glow: '#8dffd0', metal: 0.05, rough: 0.14, paint: (x, y, z, o) => { const w = fbm(x * 1.5 + 9, y * 1.5, z * 1.5, 3) * 2, v = clamp(veins(x + w * 0.5, y, z + w * 0.4, 1.5) * 2.2, 0, 1); mix3([0.22, 0.66, 0.47], [0.5, 0.83, 0.67], step(0.35, 0.7, fbm(x * 2, y * 2 + 5, z * 2, 4)), o); mix3(o, [0.01, 0.2, 0.15], clamp(v * 1.5, 0, 1), o); } },
    10: { glow: '#d6f4ff', metal: 0.1, rough: 0.5, paint: (x, y, z, o) => { const v = Math.pow(ridge(x * 3.2, y * 3.2, z * 3.2, 5), 3.2), s = noise(x * 60, y * 60, z * 60) > 0.8 ? 0.2 : 0; mix3([0.1, 0.36, 0.66], [0.8, 0.92, 0.98], clamp(v * 2 + s, 0, 1), o); } },
    11: { glow: '#ffffff', metal: 0.1, rough: 0.22, paint: (x, y, z, o) => { const a = Math.floor((Math.atan2(z, x) / Math.PI + 1) * 5 + 1e-4), b = Math.floor(Math.acos(clamp(y, -1, 1)) / Math.PI * 6), c = (a + b) & 1 ? 0.94 : 0.05; o[0] = o[1] = o[2] = c; } },
    12: { glow: '#35f0ff', metal: 0.6, rough: 0.25, paint: (x, y, z, o) => { o[0] = 0.03; o[1] = 0.025; o[2] = 0.08; }, lit: (x, y, z, o) => { const a = (Math.atan2(z, x) / Math.PI + 1) * 6, b = Math.acos(clamp(y, -1, 1)) / Math.PI * 6, r = Math.max(0.12, Math.sqrt(1 - y * y)), da = Math.abs(a - Math.round(a)) * r, db = Math.abs(b - Math.round(b)); let v = Math.max(1 - step(0.02, 0.07, da), 1 - step(0.02, 0.07, db)); v = Math.max(v, 0.28 * (1 - step(0.05, 0.26, Math.min(da, db)))); mix3([0.1, 0.92, 1], [1, 0.15, 0.75], step(-0.5, 0.5, y), o); o[0] *= v; o[1] *= v; o[2] *= v; }, power: 1.9 },
    13: { glow: '#ff7a2a', metal: 0.05, rough: 0.85, paint: (x, y, z, o) => { const v = 0.09 + 0.12 * fbm(x * 6, y * 6, z * 6, 4); o[0] = v * 1.25; o[1] = v; o[2] = v * 0.95; }, lit: (x, y, z, o) => { const v = Math.pow(ridge(x * 2.1 + 3, y * 2.1, z * 2.1, 4), 6) * 2.3, w = clamp(v, 0, 1); o[0] = w; o[1] = w * w * 0.52; o[2] = w * w * w * 0.16; }, power: 2.2 },
    14: { glow: '#b79bff', metal: 0.1, rough: 0.08, paint: (x, y, z, o) => { o[0] = 0.02; o[1] = 0.015; o[2] = 0.06; }, lit: (x, y, z, o) => { const n = fbm(x * 3.4, y * 3.4, z * 3.4, 5), st = noise(x * 46, y * 46, z * 46) > 0.87 ? 0.9 : 0; let g = Math.pow(ridge(x * 1.2 + 2, y * 1.2, z * 1.2, 4), 2.6) * 0.75, core = 0; for (const d of [[0.2, 0.95, 0.24], [-0.75, -0.3, -0.59], [0.72, -0.35, 0.6]]) { const h = x * d[0] + y * d[1] + z * d[2]; if (h < 0.35) continue; const r = Math.sqrt(1 - Math.min(1, h * h)), ux = d[1], uy = -d[0], ul = Math.hypot(ux, uy), a = Math.atan2((x * (-d[2] * uy) + y * (d[2] * ux) + z * (d[0] * uy - d[1] * ux)) / ul, (x * ux + y * uy) / ul); g = Math.max(g * step(0.5, 0.95, r), Math.pow(0.5 + 0.5 * Math.cos(2 * (a - r * 7)), 2) * (0.4 + n) * step(0.95, 0.15, r) * 1.2); core += Math.pow(Math.max(0, 1 - r * 1.25), 4) * 1.8; } mix3([0.16, 0.4, 1], [1, 0.3, 0.8], step(0.32, 0.68, n), o); o[0] = o[0] * g + core + st; o[1] = o[1] * g + core * 0.86 + st; o[2] = o[2] * g + core * 0.7 + st; }, power: 1.5 },
    15: { glow: '#ffffff', cage: 1, metal: 1, rough: 0.015, color: '#ffffff' },
    16: { glow: '#d07bff', live: 1 },
    17: { glow: '#bff4ff', live: 5, geo: 'cut' },
    18: { glow: '#4dffe0', live: 2 },
    19: { glow: '#ffb46a', live: 3, follow: 'disc' },
    20: { glow: '#ffc23a', live: 4, follow: 'corona' }
  };
  const NOISE = 'float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}float fb(vec3 p){return ns(p)*.55+ns(p*2.1+3.)*.28+ns(p*4.3+7.)*.17;}';
  const LIVE_FS = {
    1: 'vec3 q=vO*2.;float a=1.-abs(fb(q*1.9+vec3(0.,uT*.5,uT*.3))*2.-1.),b=1.-abs(fb(q*1.6+vec3(uT*.4,9.,-uT*.6))*2.-1.);float v=pow(a,16.)+pow(b,18.);vec3 c=vec3(.10,.02,.22)+vec3(.30,.06,.52)*fb(q*1.3-uT*.2)+vec3(.85,.42,1.)*v*1.2+vec3(1.)*pow(v,3.)*.8;c+=vec3(.55,.18,1.)*pow(1.-fz,2.6);gl_FragColor=vec4(c,1.);',
    2: 'vec3 d=normalize(vO);float lo=atan(d.z,d.x),la=asin(d.y),land=step(.53,fb(d*2.3+11.));float g=max(smoothstep(.92,1.,abs(cos(lo*6.)))*step(abs(d.y),.97),smoothstep(.93,1.,abs(cos(la*7.))));vec2 dt=fract(vec2(lo*17.*max(.25,cos(la)),la*19.))-.5;float dots=smoothstep(.42,.2,length(dt))*land;float scan=.72+.28*sin(vO.y*190.-uT*9.);float v=(.10+g*.45+dots*1.1)*scan+pow(1.-fz,2.2)*1.0;v*=(gl_FrontFacing?1.:.35)*(.93+.07*sin(uT*31.));gl_FragColor=vec4(mix(vec3(.12,.95,.85),vec3(.6,.85,1.),land)*v,clamp(v*.6,0.,.8));',
    3: 'float e=1.-fz;vec3 c=vec3(1.,.62,.28)*pow(e,7.)*2.4+vec3(1.,.92,.8)*smoothstep(.86,.97,e)*1.2;gl_FragColor=vec4(c,1.);',
    4: 'vec3 q=normalize(vO);float a=fb(q*4.2+vec3(uT*.12,uT*.18,0.)),b=fb(q*9.+vec3(0.,-uT*.25,uT*.2)+a*2.),s=smoothstep(.62,.8,fb(q*2.2+20.+uT*.05));float v=a*.6+b*.5;vec3 c=mix(vec3(.92,.22,.02),vec3(1.,.80,.22),smoothstep(.32,.66,v));c=mix(c,vec3(1.,.98,.75),smoothstep(.62,.82,v));c=mix(c,vec3(.45,.07,.01),s*.75);c*=.72+.45*fz;c+=vec3(1.,.55,.12)*pow(1.-fz,3.)*.9;gl_FragColor=vec4(c,1.);',
    // cut crystal: each facet its own brightness, a second set of facets seen through it, colours split at the edges, a light inside
    5: 'vec3 n=normalize(cross(dFdx(vV),dFdy(vV)));if(n.z<0.)n=-n;vec3 v=normalize(vV),f=floor(normalize(cross(dFdx(vO),dFdy(vO)))*6.+.5);float h=h3(f*.37+2.);vec3 r=reflect(-v,n);float a=pow(max(0.,dot(r,normalize(vec3(.35,.9,.5)))),14.),b=pow(max(0.,dot(r,normalize(vec3(-.8,.25,.6)))),9.),d=pow(max(0.,dot(r,normalize(vec3(.7,-.5,.5)))),7.);vec3 q=refract(-v,n,.62);float in1=step(.5,fract(q.x*2.6+q.y*3.1+h)),in2=step(.55,fract(q.y*3.7-q.x*1.9+h*2.));vec3 c=mix(vec3(.02,.20,.42),vec3(.16,.66,.92),h*.75+.25*in1);c+=vec3(.25,.55,.7)*in2*.35;c+=vec3(1.)*a*1.5+vec3(1.,.62,.9)*b*.8+vec3(.55,1.,.9)*d*.6;c+=.22*(.5+.5*cos(6.283*(q.x*1.7+q.y*1.2+vec3(0.,.33,.67))))*pow(1.-n.z,1.2);c+=vec3(.75,.95,1.)*pow(max(0.,n.z),10.)*.35;gl_FragColor=vec4(c,1.);'
  };
  const LIVE_VS = 'varying vec3 vO,vN,vV;void main(){vO=position;vN=normalize(normalMatrix*normal);vec4 mv=modelViewMatrix*vec4(position,1.);vV=-mv.xyz;gl_Position=projectionMatrix*mv;}';
  function liveMat(n) {
    return new T.ShaderMaterial(Object.assign({ extensions: { derivatives: true }, uniforms: { uT: time }, vertexShader: LIVE_VS, fragmentShader: 'uniform float uT;varying vec3 vO,vN,vV;' + NOISE + 'void main(){float fz=abs(dot(normalize(vN),normalize(vV)));' + LIVE_FS[n] + '}' },
      n === 2 ? { transparent: true, side: T.DoubleSide, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor } : {}));
  }
  const flat = o => Object.assign({ transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, side: T.DoubleSide }, o);
  function followOf(kind) {
    const G = new T.Group();
    if (kind === 'disc') {   // the ring of light round a black hole: it lies still while the ball rolls, with a second, thin ring bent over the top
      const vs = 'varying vec2 vP;void main(){vP=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
      const m = new T.ShaderMaterial(flat({ uniforms: { uT: time }, vertexShader: vs, fragmentShader: 'uniform float uT;varying vec2 vP;' + NOISE + 'void main(){float r=length(vP),a=atan(vP.y,vP.x),k=clamp((r-.54)/.36,0.,1.);float n=ns(vec3(cos(a-uT*2.4/r+r*9.)*2.2,sin(a-uT*2.4/r+r*9.)*2.2,r*26.));float v=(.35+n*1.1)*smoothstep(0.,.07,k)*pow(1.-k,1.25);vec3 c=mix(vec3(1.,.93,.78),vec3(1.,.36,.08),k*1.3);gl_FragColor=vec4(c*v*1.35,clamp(v*.8,0.,1.));}' }));
      const d = new T.Mesh(new T.RingGeometry(0.53, 0.9, 72, 3), m); d.rotation.x = -1.18; d.rotation.y = 0.2; G.add(d);
    } else {   // the sun's glow and flares: always facing the camera, behind the ball
      const m = new T.ShaderMaterial(flat({ uniforms: { uT: time }, vertexShader: 'varying vec2 vP;void main(){vP=position.xy;vec4 mv=modelViewMatrix*vec4(0.,0.,0.,1.);mv.xy+=position.xy;gl_Position=projectionMatrix*mv;}', fragmentShader: 'uniform float uT;varying vec2 vP;' + NOISE + 'void main(){float r=length(vP),a=atan(vP.y,vP.x);float n=ns(vec3(cos(a)*3.,sin(a)*3.,r*3.-uT*1.3));float v=pow(clamp(1.-(r-.46)/(.18+.26*n),0.,1.),1.7)*step(.44,r);gl_FragColor=vec4(mix(vec3(1.,.32,.04),vec3(1.,.86,.4),v)*v*1.1,v*.25);}' }));
      const d = new T.Mesh(new T.PlaneGeometry(2.2, 2.2), m); d.frustumCulled = false; G.add(d);
    }
    G.traverse(o => { o.renderOrder = 4; }); return G;
  }
  function innerOf(kind) {
    const G = new T.Group();
    if (kind === 'vanes') {   // the twist in a glass marble
      ['#ff4f7a', '#ffd23f', '#2fb8ff'].forEach((c, i) => {
        const g = new T.PlaneGeometry(0.4, 0.8, 8, 20), p = g.attributes.position;
        for (let k = 0; k < p.count; k++) { const x = p.getX(k), y = p.getY(k), a = i * Math.PI / 3 + y * 4.4, w = Math.sqrt(Math.max(0, 1 - Math.pow(y / 0.42, 2))); p.setXYZ(k, Math.cos(a) * x * w * 1.7, y, Math.sin(a) * x * w * 1.7); }
        g.computeVertexNormals(); G.add(new T.Mesh(g, new T.MeshStandardMaterial({ color: lin(c), emissive: lin(c), emissiveIntensity: 0.55, roughness: 0.35, side: T.DoubleSide })));
      });
    }
    return G;
  }
  const balls = {}, plainGeo = ball.geometry, plainMat = ballMat;
  function lookOf(no) {   // { mat, geo, inner, glow, cage }: made once, worn by the game's ball and the preview's
    if (balls[no]) return balls[no];
    const d = BALL[no], L = { cage: !!d.cage, glow: d.glow, geo: d.geo === 'cut' ? new T.IcosahedronGeometry(0.515, 1) : plainGeo, follow: d.follow || '' };
    if (d.live) L.mat = liveMat(d.live);
    else {
      const o = { roughness: d.rough, metalness: d.metal, envMapIntensity: d.metal > 0.5 ? 1.9 : 1.1 };
      if (d.paint) o.map = X.ballMap(640, d.paint); if (d.color) o.color = lin(d.color);
      if (d.lit) { o.emissive = new T.Color(1, 1, 1); o.emissiveMap = X.ballMap(640, d.lit); o.emissiveIntensity = d.power || 1; }
      if (d.alpha) { o.transparent = true; o.opacity = d.alpha; o.envMapIntensity = 2.4; } if (d.geo) o.flatShading = true;
      L.mat = new T.MeshStandardMaterial(o);
    }
    if (d.inner) L.inner = d.inner;
    return balls[no] = L;
  }
  // put look `no` (0: whatever the game's own ball is) on a ball mesh whose first two children are the cage and its light
  function dressBall(b, no, light, follow) {
    const L = no ? lookOf(no) : null; if (b.userData.inner) { b.remove(b.userData.inner); b.userData.inner = null; }
    b.material = L ? L.mat : b.userData.plain || plainMat; b.geometry = L ? L.geo : plainGeo;
    b.children[0].visible = b.children[1].visible = !L || L.cage;
    if (L && L.inner) b.add(b.userData.inner = innerOf(L.inner));
    while (follow.children.length) follow.remove(follow.children[0]); if (L && L.follow) follow.add(followOf(L.follow));
    if (L) light.color.copy(lin(L.glow)).multiplyScalar(1.6);
  }

  // ---------------------------------------------------------------- trails
  // Each: life(t, dt, p, v, S) lets things go behind the ball (p: where it is, v: how it moves, m/s; S.d: metres since
  // the last), band(q, v, t, out): the ribbon's shape, len(speed) metres, over: a second ribbon.
  const R = Math.random, sp = (a, b) => a + (b - a) * R();
  function every(S, m, f) { S.d += S.moved; let n = 0; while (S.d >= m && n++ < 6) { S.d -= m; f(S.d / Math.max(S.moved, 1e-6)); } if (S.d > m * 6) S.d = 0; }
  function let_(S, k, o) { const p = S.p, v = S.v, f = S.dt * k; return S.pts.add(Object.assign({ x: p.x - v.x * f, y: p.y - v.y * f, z: p.z - v.z * f, vx: 0, vy: 0, vz: 0 }, o)); }
  const TRAIL = {
    1: { life: S => every(S, 0.75, k => { const o = let_(S, k, { s0: 0.22, s1: 0.85, life: 0.5, c: [0.78, 0.68, 0.52], a: 0.5, kind: K.puff, spin: sp(-1, 1) }); o.y -= 0.36; o.x += sp(-0.18, 0.18); o.vy = sp(0.4, 1.1); o.vx = sp(-0.5, 0.5); }) },
    2: { life: S => every(S, 0.85, k => let_(S, k, { s0: 0.3, s1: 0.1, life: 0.55, c: [1, 1, 1], a: 0.95, glow: 0.35, kind: K.dot, quick: 1 })) },
    3: { life: S => every(S, 0.5, k => { const o = let_(S, k, { s0: 0.3, s1: 1.3, life: 0.65, c: [0.86, 0.84, 0.95], a: 0.3, kind: K.puff, spin: sp(-1.4, 1.4) }); o.vy = sp(0.2, 0.9); o.vx = sp(-0.3, 0.3); }) },
    4: { band: (q, v, t, o) => { const n = [[1, 0.16, 0.22], [1, 0.5, 0.1], [1, 0.88, 0.15], [0.2, 0.88, 0.36], [0.15, 0.55, 1], [0.64, 0.3, 1]][clamp(Math.floor((v + 1) * 3), 0, 5)]; o.x = v * 0.4 * (1 - q * 0.3); o.y = -0.2; o.c = n; o.a = 0.85 * Math.pow(1 - q, 0.8); o.glow = 0.3; } },
    5: { band: (q, v, t, o) => { o.x = v * 0.11 * (1 - q * 0.7); o.y = -0.1; o.c = v * v < 0.12 ? [1, 0.97, 0.82] : [1, 0.6, 0.12]; o.a = (1 - v * v * 0.75) * Math.pow(1 - q, 0.7); o.glow = 1; }, life: S => every(S, 0.24, k => { const o = let_(S, k, { s0: sp(0.2, 0.42), s1: 0.06, life: sp(0.25, 0.6), c: R() < 0.5 ? [1, 0.85, 0.45] : [1, 0.55, 0.12], a: 1, glow: 1, kind: K.glint, g: 9, quick: 1 }); o.y -= 0.3; o.vx = sp(-3, 3); o.vy = sp(0.8, 3.8); o.vz = sp(-1.5, 1.5); }) },
    6: { life: S => every(S, 0.62, k => { S.n = (S.n || 0) + 1; const o = let_(S, k, { s0: S.n % 3 ? 0.2 : 0.36, s1: S.n % 3 ? 0.28 : 0.46, life: 0.75, c: [0.62, 0.9, 1], a: 0.95, glow: 0.4, kind: K.bubble, sway: 0.25, r: 0 }); o.vy = sp(0.5, 1.3); o.vx = sp(-0.35, 0.35); }) },
    7: { len: 1.15, band: (q, v, t, o) => { const e = Math.abs(v), l = step(0.6, 0.86, e); o.x = v * 0.46 * (1 - q * 0.2) + Math.sin(q * 7 - t * 9) * 0.16 * q; o.y = -0.22; mix3([1, 0.1, 0.66], [0.08, 0.88, 1], step(0.05, 0.8, q), o.c = []); if (l > 0.7) mix3(o.c, [1, 1, 1], 0.4, o.c); o.a = (0.34 + l * 0.9) * Math.pow(1 - q, 0.6); o.glow = 0.9; } },
    8: { len: 1.2, band: (q, v, t, o) => { o.x = v * 0.5 * Math.pow(1 - q, 0.9); o.y = -0.15; mix3([0.88, 0.97, 1], [0.22, 0.5, 1], Math.min(1, q * 1.5 + v * v * 0.5), o.c = []); o.a = 0.85 * (1 - v * v) * Math.pow(1 - q, 0.9); o.glow = 0.9; }, life: S => every(S, 0.15, k => { const o = let_(S, k, { s0: sp(0.14, 0.46), s1: 0.05, life: sp(0.4, 0.95), c: R() < 0.3 ? [1, 0.92, 0.7] : [0.7, 0.88, 1], a: 1, glow: 1, kind: K.glint, twinkle: 1 }); o.x += sp(-0.55, 0.55); o.y += sp(-0.35, 0.4); o.vy = sp(-0.3, 0.8); }) },
    9: { len: 1.5, band: (q, v, t, o) => { const h = (v + 1) / 2; curtain(o, h, q, t, -1, [0.1, 1, 0.55], [0.5, 0.25, 1]); }, over: (q, v, t, o) => { const h = (v + 1) / 2; curtain(o, h, q, t * 0.86 + 5, 1, [0.08, 0.9, 1], [1, 0.25, 0.75]); } },
    10: { len: 1.25, band: (q, v, t, o) => { const n = noise(v * 3.4 + 9, q * 5 - t * 8, t * 1.6), L = 0.55 + 0.45 * noise(v * 4.3, t * 5, 3), k = clamp(1 - q / L, 0, 1); o.x = v * (0.68 - q * 0.26); o.y = 0.42 * (1 - v * v) + q * 0.3 - 0.2; const h = clamp(k * 1.2 - v * v * 0.4 + (n - 0.5) * 0.7, 0, 1); o.c = h > 0.6 ? mix3([1, 0.66, 0.1], [1, 0.96, 0.7], (h - 0.6) * 2.5) : mix3([0.86, 0.1, 0.01], [1, 0.55, 0.06], h / 0.6); o.a = Math.min(1, Math.pow(k, 0.45) * (0.45 + n * 1.3)) * (1 - Math.pow(Math.abs(v), 4)); o.glow = 0.3; },
      life: S => every(S, 0.4, k => { const o = let_(S, k, { s0: sp(0.05, 0.14), s1: 0.02, life: sp(0.35, 0.85), c: [1, sp(0.4, 0.75), 0.12], a: 1, glow: 1, kind: K.dot }); o.x += sp(-0.4, 0.4); o.vy = sp(0.8, 2.8); o.vx = sp(-1.2, 1.2); }) }
  };
  // one of the aurora's two curtains, on side `d`: it stands on the deck's height and leans out, brightest at its foot
  function curtain(o, h, q, t, d, a, b) {
    o.x = d * (0.3 + h * 0.62) + Math.sin(q * 9 - t * 5) * 0.24 * q; o.y = -0.38 + h * 0.95 + Math.sin(q * 13 - t * 7) * 0.05; mix3(a, b, clamp(h * 1.15 + q * 0.25, 0, 1), o.c = []);
    o.a = (Math.pow(1 - h, 1.1) * (0.7 + 0.45 * Math.sin(q * 34 - t * 11)) + (h < 0.12 ? 0.5 : 0)) * Math.pow(1 - q, 0.55) * step(0, 0.05, q); o.glow = 0.95;
  }
  class Trail {
    constructor(scene, near) { this.pts = X.points(scene, 150); this.a = X.ribbon(scene, 34, 13); this.b = X.ribbon(scene, 34, 9); for (const k of [this.pts, this.a, this.b]) k.near = near; this.S = { d: 0, moved: 0, dt: 0, p: null, v: { x: 0, y: 0, z: 0 }, pts: this.pts }; this.last = null; this.no = 0; }
    clear() { this.pts.clear(); this.a.clear(); this.b.clear(); this.last = null; this.S.d = 0; }
    // p: the ball (or null: let what is in the air finish), right: [x, z], O: the game's moving origin
    step(no, dt, t, p, right, O, lite) {
      if (no !== this.no) { this.clear(); this.no = no; } const d = TRAIL[no]; if (!d) return;
      this.pts.origin = this.a.origin = this.b.origin = O;
      if (p && dt > 0) {
        const S = this.S, L = this.last, m = L ? Math.hypot(p.x - L.x, p.y - L.y, p.z - L.z) : 0;
        if (m > 8) this.clear(); else if (L) { S.moved = m; S.dt = dt; S.p = p; S.v = { x: (p.x - L.x) / dt, y: (p.y - L.y) / dt, z: (p.z - L.z) / dt }; if (d.life && !(lite && R() < 0.5)) d.life(S); this.len = clamp(m / dt * 0.28, 2, 7) * (d.len || 1); }
        this.last = { x: p.x, y: p.y, z: p.z };
        if (d.band) this.a.push(p.x, p.y, p.z); if (d.over) this.b.push(p.x, p.y, p.z);
      }
      this.pts.step(dt); if (!p) { this.a.clear(); this.b.clear(); return; }
      if (d.band) this.a.step(dt, t, this.len || 2, right, d.band); if (d.over) this.b.step(dt, t, this.len || 2, right, d.over);
    }
  }

  // ---------------------------------------------------------------- skyways
  // top (and every other plate's colour), side, wall, light in the seams (how much), at(s): the colour changes along it,
  // rough and metal of the plates, line(s): the centre line's own light
  // (the city's light is pink and violet: `seen` leans every colour the other way, so sand looks like sand, and keeps the
  // plates dark enough for the cyan edges and amber hazards to stay the brightest things on them)
  const seen = (c, k) => { c.r *= 0.86 * k; c.g *= 1.22 * k; c.b *= 0.8 * k; return c; };
  const DARK = new T.Color(0.001, 0.001, 0.001), DASH = E(0xffd84a, 1.1);
  const TRACK = {
    1: { top: '#8d9096', side: '#4b4f57', wall: '#7d828c', glow: '#cfd8e6', k: 0.12, lvl: 0.26, rough: 0.75, metal: 0.2 },
    2: { top: '#d59a4e', side: '#7a4f24', wall: '#d0a56b', glow: '#ffdf9a', k: 0.16, lvl: 0.4, rough: 0.9, metal: 0.05, at: s => 0.86 + 0.28 * noise(s * 0.35, 3, 7) },
    3: { top: '#8cc6ee', side: '#3d7ba6', wall: '#9cc7e2', glow: '#ffffff', k: 0.3, lvl: 0.42, rough: 0.35, metal: 0.15, at: s => 0.8 + 0.4 * noise(s * 0.5, 1, 4) },
    4: { top: '#2fbf8c', side: '#1c5c46', wall: '#62c6a0', glow: '#b8ffe0', k: 0.32, lvl: 0.42, rough: 0.55, metal: 0.2 },
    5: { top: '#15121c', side: '#0e0b16', wall: '#241a38', glow: '#ff2fa8', k: 1.2, lvl: 0.6, rough: 0.25, metal: 0.75, line: s => (s % 8) < 4 ? DASH : DARK },
    6: { col: s => { const q = (Math.sin(s * 0.075) + 1) / 2; return q < 0.5 ? mix3(hex('#6a2f9c'), hex('#e0406a'), q * 2) : mix3(hex('#e0406a'), hex('#ff9a2e'), q * 2 - 1); }, side: '#5a2a5e', wall: '#b04a78', glow: '#ffd9a0', k: 0.4, lvl: 0.42, rough: 0.45, metal: 0.3 },
    7: { top: '#27a5e6', side: '#1f6c9c', wall: '#8fdcf7', glow: '#d8fbff', k: 0.85, lvl: 0.42, rough: 0.14, metal: 0.4, at: s => [0.55, 1.3, 0.8, 1.6][Math.floor(s) & 3] },
    8: { col: s => hsl(s * 0.03, 0.88, 0.52), side: '#3c3766', wall: '#8d84d6', glow: '#ffffff', k: 0.55, lvl: 0.5, rough: 0.3, metal: 0.25 }
  };
  const base = { top: null, side: COL.side.clone(), wall: COL.wall.clone(), glow: deckMat.userData.u.uGlow.value.clone(), rough: deckMat.roughness, metal: deckMat.metalness };
  const _tc = [new T.Color(), new T.Color()]; let _ti = 0;
  function plate(no, s) { const d = TRACK[no], c = _tc[_ti ^= 1]; if (d.col) { const q = d.col(s); seen(c.setRGB(q[0], q[1], q[2]).convertSRGBToLinear(), d.lvl); } else { c.copy(d.lin || (d.lin = seen(lin(d.top), d.lvl))); if (d.at) c.multiplyScalar(d.at(s)); } return c; }
  function wearTrack(no) {
    const d = TRACK[no], u = deckMat.userData.u.uGlow.value;
    COL.side.copy(d ? seen(lin(d.side), 0.5) : base.side); COL.wall.copy(d ? seen(lin(d.wall), 0.45) : base.wall);
    if (d) u.copy(lin(d.glow)).multiplyScalar(d.k); else u.copy(base.glow); deckMat.roughness = d ? d.rough : base.rough; deckMat.metalness = d ? d.metal : base.metal;
    // (ramps keep their amber rings and dark plates: they are read as ramps by them)
    LOOK.track = d ? (k, s, c) => k === 'ramp' ? c : plate(no, s).clone() : null; LOOK.mid = d && d.line ? (k, s, e) => e === E0 ? d.line(s) : e : null;   // (a line in every section or in none: the plates' strips must match)
    if (G.tr && G.st) { clearChunks(); updateChunks(G.st.s, true); }
  }

  // ---------------------------------------------------------------- crash effects
  const tri = (() => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([-0.5, -0.4, 0, 0.55, -0.3, 0, -0.05, 0.6, 0]), 3)); g.computeVertexNormals(); return g; })();
  class Crash {
    constructor(scene, near) {
      this.pts = X.points(scene, 220); this.pts.near = near;
      const m = (o) => new T.MeshStandardMaterial(Object.assign({ side: T.DoubleSide, roughness: 0.4, metalness: 0 }, o));
      this.rock = X.pieces(scene, new T.IcosahedronGeometry(0.5, 0), 60, m({ flatShading: true, roughness: 0.85 })); this.glass = X.pieces(scene, tri, 90, m({ transparent: true, opacity: 0.85, roughness: 0.05, metalness: 0.3, envMapIntensity: 2.4, emissive: new T.Color(0.12, 0.16, 0.2) }));
      this.paper = X.pieces(scene, new T.PlaneGeometry(1, 0.62), 110, new T.MeshBasicMaterial({ side: T.DoubleSide }));
      this.fan = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial(flat({ uniforms: { uK: { value: 0 }, uQ: { value: 1 }, uT: time },
        vertexShader: 'varying vec2 vP;uniform float uK;void main(){vP=position.xy*2.;vec4 mv=modelViewMatrix*vec4(0.,0.,0.,1.);mv.xy+=position.xy*(uK<.5?9.:uK<1.5?8.:11.);gl_Position=projectionMatrix*mv;}',
        fragmentShader: 'uniform float uK,uQ,uT;varying vec2 vP;' + NOISE + 'vec3 hue(float h){return clamp(abs(fract(h+vec3(0.,.667,.333))*6.-3.)-1.,0.,1.);}void main(){float r=length(vP),a=atan(vP.y,vP.x),v=0.;vec3 c=vec3(1.);float q=uQ;' +
          'if(uK<.5){for(int i=0;i<3;i++){float k=q*1.25-float(i)*.16;float w=.022+.02*k;float g=smoothstep(w,0.,abs(r-k*.92))*step(0.,k)*(1.-smoothstep(.65,1.,k));v+=g;c=i==1?vec3(1.,.2,.75):c;if(g>.01)c=i==1?vec3(1.,.22,.78):vec3(.15,.92,1.);}}' +   // rings
          'else if(uK<1.5){float b=pow(abs(sin(a*4.+ns(vec3(a*2.,1.,2.))*2.)),3.);v=b*smoothstep(q*1.7,q*.6,r)*smoothstep(0.,.08,r)*(1.-q)*(1.-q)*1.1;c=mix(hue(a/6.283+.5),vec3(1.),.12);v+=smoothstep(.22,0.,r)*(1.-q)*(1.-q);}' +   // a fan of colours
          'else{float e=1.-pow(1.-q,3.);float sh=smoothstep(.10,.0,abs(r-e*.86))*(1.-q)*(.6+.8*ns(vec3(a*4.,r*7.,uT*2.)));float ray=pow(ns(vec3(cos(a)*7.,sin(a)*7.,3.)),5.)*3.2*smoothstep(e,.0,r)*(1.-q);float core=smoothstep(.34*(1.-q)+.05,0.,r)*pow(1.-q,1.5)*1.5;v=sh+ray+core;c=mix(vec3(.45,.35,1.),vec3(1.,.62,.3),smoothstep(e,.0,r));c=mix(c,vec3(1.,.97,.9),clamp(core+ray*.4,0.,1.));}' +
          'v=clamp(v,0.,1.6)*smoothstep(1.,.86,r);gl_FragColor=vec4(c*v,v*.18);}' })));
      this.fan.frustumCulled = false; this.fan.visible = false; this.fan.renderOrder = 9; scene.add(this.fan); this.q = 9; this.at = { x: 0, y: 0, z: 0 };
    }
    clear() { for (const k of ['pts', 'rock', 'glass', 'paper']) this[k].clear(); this.fan.visible = false; this.q = 9; }
    fire(no, p, lite, side) {
      const n = lite ? 0.4 : 1, S = side || 0, out = (sp0, up) => { const a = R() * 6.283, z = R() * 2 - 1, k = Math.sqrt(1 - z * z), v = sp0 * sp(0.45, 1); return { x: p.x, y: p.y, z: p.z, vx: Math.cos(a) * k * v + S * 2, vy: Math.abs(z) * v * (up || 1), vz: Math.sin(a) * k * v }; };
      const rep = (c, f) => { for (let i = 0; i < c * n; i++) f(i); }, P0 = this.pts, big = k => { this.fan.material.uniforms.uK.value = k; this.q = 0; this.len = k === 2 ? 1.15 : 0.9; this.at = { x: p.x, y: p.y, z: p.z }; };
      if (no === 1) { rep(26, () => P0.add(Object.assign(out(5, 0.8), { drag: 2.6, s0: 0.4, s1: 1.9, life: sp(0.6, 1.1), c: mix3([0.82, 0.72, 0.56], [0.6, 0.5, 0.4], R()), a: 0.55, kind: K.puff, spin: sp(-1, 1) }))); }
      else if (no === 2) { rep(34, () => this.rock.add(Object.assign(out(8, 1.2), { g: 16, s: sp(0.1, 0.32), life: sp(0.9, 1.5), c: mix3([0.42, 0.42, 0.46], [0.72, 0.68, 0.62], R()), spin: sp(4, 12) }))); rep(8, () => P0.add(Object.assign(out(3), { drag: 3, s0: 0.3, s1: 1, life: 0.6, c: [0.7, 0.66, 0.6], a: 0.35, kind: K.puff }))); }
      else if (no === 3) { rep(48, () => this.glass.add(Object.assign(out(8, 1.2), { g: 12, s: sp(0.14, 0.44), life: sp(0.9, 1.5), c: mix3([0.55, 0.85, 0.95], [0.95, 1, 1], R()), spin: sp(4, 13) }))); rep(26, () => P0.add(Object.assign(out(7, 1.1), { g: 9, s0: sp(0.2, 0.5), s1: 0.05, life: sp(0.5, 1.2), c: [0.8, 0.97, 1], glow: 1, kind: K.glint, twinkle: 1 }))); }
      else if (no === 4) { rep(110, () => P0.add(Object.assign(out(12, 1.5), { g: 17, drag: 0.7, s0: sp(0.12, 0.3), s1: 0.04, life: sp(0.6, 1.4), c: R() < 0.4 ? [1, 0.93, 0.6] : [1, 0.58, 0.14], glow: 1, kind: K.glint, quick: 1 }))); }
      else if (no === 5) { big(0); rep(24, i => P0.add(Object.assign(out(6), { drag: 1.5, s0: 0.22, s1: 0.04, life: sp(0.5, 0.9), c: i & 1 ? [1, 0.25, 0.8] : [0.2, 0.95, 1], glow: 1, kind: K.dot }))); }
      else if (no === 6) { const C6 = ['#ff4f6d', '#ffc62e', '#2fd07a', '#3aa0ff', '#b066ff', '#ffffff'].map(hex); rep(100, i => this.paper.add(Object.assign(out(10, 1.6), { g: 6, drag: 1.5, s: sp(0.13, 0.24), life: sp(1.1, 1.9), c: C6[i % 6], spin: sp(5, 14) }))); }
      else if (no === 7) { big(1); rep(44, i => this.glass.add(Object.assign(out(9, 1.2), { g: 9, s: sp(0.2, 0.55), life: sp(0.9, 1.5), c: hsl(i / 44, 0.85, 0.68), spin: sp(3, 11) }))); rep(24, i => P0.add(Object.assign(out(8), { drag: 1, s0: sp(0.2, 0.42), s1: 0.05, life: sp(0.6, 1.2), c: hsl(R(), 0.9, 0.7), glow: 1, kind: K.glint, twinkle: 1 }))); }
      else if (no === 8) { big(2); rep(70, () => P0.add(Object.assign(out(15), { drag: 1.9, s0: sp(0.18, 0.45), s1: 0.05, life: sp(0.7, 1.5), c: R() < 0.5 ? [1, 0.8, 0.5] : [0.65, 0.6, 1], glow: 1, kind: K.glint }))); }
    }
    step(dt, O) {
      for (const k of ['pts', 'rock', 'glass', 'paper']) { this[k].origin = O; this[k].step(dt); }
      if (this.q < 1) { this.q += dt / this.len; this.fan.material.uniforms.uQ.value = Math.min(1, this.q); this.fan.position.set(this.at.x - O.x, this.at.y - O.y, this.at.z - O.z); this.fan.visible = this.q < 1; }
    }
  }

  // ---------------------------------------------------------------- in the game
  let W = { ball: 0, trail: 0, track: 0, shatter: 0 }, gTrail = null, gCrash = null; const follow = new T.Group(); scene.add(follow);
  const abs = p => ({ x: p.x + O.x, y: p.y + O.y, z: p.z + O.z });
  function wearBall() { dressBall(ball, W.ball, ballLight, follow); if (W.ball) ballGlow = new T.Color(BALL[W.ball].glow); }
  function changed(w) {
    const was = W; W = w;
    if (w.ball !== was.ball) { LOOK.ball = w.ball ? wearBall : null; if (!w.ball) dressBall(ball, 0, ballLight, follow); setBall(save.ball); if (overlayNow === 'menu') renderMenu(); }
    if (w.track !== was.track) wearTrack(w.track);
    if (w.trail !== was.trail) {
      if (w.trail && !gTrail) gTrail = new Trail(scene, 3.6); if (gTrail) gTrail.clear();
      LOOK.trail = w.trail ? (on, dt) => { gTrail.step(W.trail, dt, time.value, on ? abs(ball.position) : null, [Math.cos(FR.yaw), Math.sin(FR.yaw)], O, set.fx); } : null;
    }
    if (w.shatter !== was.shatter) {
      if (w.shatter && !gCrash) gCrash = new Crash(scene, 1.5); if (gCrash) gCrash.clear();
      LOOK.crash = w.shatter ? (v, side) => gCrash.fire(W.shatter, abs(v), set.fx, side) : null;
    }
    LOOK.frame = w.ball || w.trail || w.shatter ? (dt, t) => { time.value = t % 1000; follow.position.copy(ball.position); if (gCrash) gCrash.step(Math.min(dt, 0.05), O); } : null;
  }

  // ---------------------------------------------------------------- the preview
  let P3 = null;
  const stage = {
    thumbYaw: 0.6, sway: { track: 0.5, trail: 0.55 },
    setup(r) {
      r.outputEncoding = T.sRGBEncoding; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.1;
      const s = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, 0.1, 60); s.environment = X.room(r, { wall: 0x3a3358 });
      const k = new T.DirectionalLight(0xffffff, 1.6); k.position.set(3, 5, 4); const f = new T.DirectionalLight(0xff9ad0, 0.7); f.position.set(-4, 1, -3); s.add(k, f, new T.HemisphereLight(0x9a90ff, 0x3a2050, 0.5));
      const city = new T.DirectionalLight(0xff8ac0, 1.1), head = new T.DirectionalLight(0xb9b4ff, 1.25); city.position.set(-2, 3, -4); head.position.set(0, 5, 3); s.add(city, head);   // the game's own light, for the plates
      const light = new T.MeshBasicMaterial({ color: 0x33e6ff }), b = new T.Mesh(plainGeo, plainMat); b.add(new T.Mesh(ball.children[0].geometry, ball.children[0].material), new T.Mesh(ball.children[1].geometry, light)); s.add(b);
      const fo = new T.Group(); s.add(fo); const deck = new T.Mesh(new T.BufferGeometry(), deckLike()); s.add(deck);
      P3 = { s, cam, plain: [k, f], city: [city, head], b, light, fo, deck, trail: new Trail(s, 0), crash: new Crash(s, 0), t: 0, z: 0, k: null, slot: '', again: 9 };
    },
    show(k, slot) {
      const p = P3; p.k = k; p.slot = slot; p.trail.clear(); p.crash.clear(); p.again = 9; p.z = 0;
      const wasGlow = ballLight.color; p.b.userData.plain = plainMat; dressBall(p.b, k.ball, p.light, p.fo); if (!k.ball) p.light.color.copy(wasGlow);
      p.deck.visible = slot === 'track'; p.plain.forEach(x => { x.visible = slot !== 'track'; }); p.city.forEach(x => { x.visible = slot === 'track'; }); if (slot === 'track') deckGeo(p.deck, k.track);
      p.b.visible = slot !== 'shatter'; p.fo.visible = p.b.visible;
    },
    draw(r, slot, yaw, aspect, thumb) {
      const p = P3, still = thumb ? 40 : 1; let dt = 1 / 60;
      if (!thumb) { const n = performance.now(); dt = Math.min(0.05, (n - (p.last || n)) / 1000); p.last = n; }
      for (let i = 0; i < still; i++) {
        p.t += dt; time.value = p.t; const v = 11;
        if (slot === 'trail' || slot === 'track') { p.z -= v * dt * (slot === 'track' ? 0 : 1); p.b.rotation.x -= v * dt / 0.5; } else p.b.rotation.set(0.35, p.t * 0.0, 0.25);
        if (slot === 'trail') { if (p.k.trail) p.trail.step(p.k.trail, dt, p.t, { x: 0, y: 0, z: p.z }, [1, 0], { x: 0, y: 0, z: p.z }); }
        if (slot === 'shatter') { p.again += dt; if (p.again > 2.1 && (!thumb || i === still - 20)) { p.again = 0; p.crash.fire(p.k.shatter, { x: 0, y: 0, z: 0 }); if (!p.k.shatter) plainCrash(p.crash.pts); } p.crash.step(dt, { x: 0, y: 0, z: 0 }); }
      }
      const c = p.cam, a = Math.min(1, aspect), V3 = (x, y, z) => c.position.set(x, y, z);
      c.aspect = aspect; c.fov = slot === 'track' ? 50 : slot === 'shatter' ? 40 : 32; c.fov = Math.min(80, 2 * Math.atan(Math.tan(c.fov * Math.PI / 360) / Math.max(0.6, a)) * 180 / Math.PI);
      if (slot === 'trail') { V3(Math.sin(yaw + 0.5) * 6.6, 2.5, Math.cos(yaw + 0.5) * 6.6 + 1.2); c.lookAt(0, 0.05, 1.15); }
      else if (slot === 'track') { V3(Math.sin(yaw - 0.6) * 2.2, 3.4, 6.2); c.lookAt(0, -0.4, -2.2); }
      else if (slot === 'shatter') { V3(Math.sin(yaw) * 9, 1.6, Math.cos(yaw) * 9); c.lookAt(0, 0.4, 0); }
      else { V3(Math.sin(yaw) * 2.35, 0.75, Math.cos(yaw) * 2.35); c.lookAt(0, 0, 0); }
      c.updateProjectionMatrix(); r.render(p.s, c);
    },
    free() { P3 = null; }
  };
  // the game's own crash, for "as it comes"
  function plainCrash(pts) { for (let i = 0; i < 46; i++) { const a = R() * 6.283, z = R() * 2 - 1, q = Math.sqrt(1 - z * z), v = (i < 30 ? 7 : 4) * sp(0.4, 1); pts.add({ x: 0, y: 0, z: 0, vx: Math.cos(a) * q * v, vy: Math.abs(z) * v, vz: Math.sin(a) * q * v, g: 12, s0: 0.3, s1: 0.22, life: sp(0.45, 0.7), c: i < 30 ? [1, 0.69, 0.31] : [0.37, 0.92, 1], glow: 1, kind: K.dot }); } }
  // a short straight piece of the skyway: the same plates, seams and edges, without the game's track generator
  function deckLike() { return SK.mat({ map: PANELS.map, vertexColors: true, roughness: 0.62, metalness: 0.5, envMapIntensity: 1.15 }, { glow: new T.Color() }); }
  function deckGeo(m, no) {
    const d = TRACK[no], h = 2.4, us = [-h, -h + 0.16, -h + 0.2, -h + 0.42, -h + 0.44, -h + 0.5, -h + 0.52, -0.06, -0.04, 0.04, 0.06, h - 0.52, h - 0.5, h - 0.44, h - 0.42, h - 0.2, h - 0.16, h], n = 30, pos = [], nor = [], uv = [], col = [], emi = [], ix = [], w = us.length;
    for (let j = 0; j <= n; j++) { const s = 4 + j * 0.8, c = d ? plate(no, s) : COL.top, ln = d && d.line && d.line(s);
      us.forEach((u, i) => { const e = Math.abs(u), edge = e >= h - 0.17, strip = e > h - 0.505 && e < h - 0.435, q = edge ? COL.band : c, g = edge ? EMI.edge : strip ? EMI.strip : e < 0.05 && ln ? ln : e < 0.05 ? E0 : EMI.wash; pos.push(u, -0.5, 6 - j * 0.8); nor.push(0, 1, 0); uv.push(u * 0.125, s * 0.125); col.push(q.r, q.g, q.b); emi.push(g.r, g.g, g.b); if (j && i) { const a = j * w + i; ix.push(a - w - 1, a - w, a, a - w - 1, a, a - 1); } }); }
    const g = new T.BufferGeometry(); [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', col, 3], ['emi', emi, 3]].forEach(x => g.setAttribute(x[0], new T.BufferAttribute(new Float32Array(x[1]), x[2]))); g.setIndex(ix);
    m.geometry.dispose(); m.geometry = g; const u = m.material.userData.u.uGlow.value; if (d) u.copy(lin(d.glow)).multiplyScalar(d.k); else u.copy(base.glow); m.material.roughness = d ? d.rough : base.rough; m.material.metalness = d ? d.metal : base.metal;
  }

  const DESC = {
    ball: ['Brushed grey steel with a pale light in its bands.', 'Turned from one block, rings and all.', 'Three colours of rubber, swirled together.', 'Red clay with the potter’s lines still in it.', 'White stone with dark grey veins.', 'Clear glass with a coloured twist inside.',
      'Six panels, straight from the seaside.', 'Copper that has started to go green.', 'Pale green stone with deep green veins.', 'Covered in frost that never melts.', 'Black and white squares all the way round.',
      'A dark shell with a grid of light.', 'Black rock, cracked, with fire underneath.', 'A spiral of stars, turning as you roll.', 'A perfect mirror. The whole city rolls past in it.',
      'Violet lightning that never holds still.', 'Cut like a gem. Every facet catches the light.', 'A see-through world drawn in light.', 'No light gets out. A ring of fire goes round it.', 'A small sun, boiling, with flares off its edge.'],
    trail: ['Little puffs of dust off the deck.', 'A neat line of white dots.', 'A soft pale smoke that spreads as it goes.', 'Six clean stripes of colour.', 'A hot wire of light that throws sparks.', 'Bubbles that float up behind you.', 'Two bright lines that run from pink to blue.', 'A pale blue tail full of glitter.', 'Two curtains of northern lights.', 'A mane of fire, streaming off the ball.'],
    track: ['Concrete grey, no nonsense.', 'Warm sand with paler seams.', 'Pale blue ice in every plate.', 'Cool green from end to end.', 'A black road, pink seams and a yellow dashed line.', 'Violet, rose and orange, changing as you drop.', 'Bright blue facets that catch the light.', 'Every colour, one after another, all the way down.'],
    shatter: ['A big soft cloud of dust.', 'Stones bounce out in every direction.', 'Splinters of glass, all glinting.', 'A fountain of hot sparks.', 'Rings of pink and blue light, one inside another.', 'Paper in six colours.', 'Coloured shards and a fan of light.', 'A flash, a shell of light and a hundred stars.']
  };
  const ES = {
    'Ball': 'Bola', 'Balls': 'Bolas', 'Trails': 'Estelas', 'Skyway': 'Pista', 'Crash': 'Choque', 'Your ball': 'Tu bola', 'The ball you picked on the title screen.': 'La bola que elegiste en la portada.', 'Light trail': 'Estela de luz', 'A thin line of light in your ball’s own colour.': 'Una línea fina de luz del color de tu bola.', 'Night plates': 'Placas nocturnas', 'Violet plates over the city.': 'Placas violetas sobre la ciudad.', 'Orange and blue sparks': 'Chispas naranjas y azules', 'How every run ends without one.': 'Así terminan las partidas sin ninguno.',
    'Plain Steel': 'Acero liso', 'Wooden Ball': 'Bola de madera', 'Rubber Bounce': 'Goma saltarina', 'Clay Sphere': 'Esfera de barro', 'Marble Swirl': 'Mármol veteado', 'Glass Bead': 'Cuenta de cristal', 'Striped Beach': 'Pelota de playa', 'Copper Orb': 'Orbe de cobre', 'Mint Marble': 'Mármol menta', 'Frosted Orb': 'Orbe helado', 'Checker Ball': 'Bola a cuadros', 'Neon Core': 'Núcleo neón', 'Magma Core': 'Núcleo de magma', 'Galaxy Marble': 'Canica galaxia', 'Mirror Chrome': 'Cromo espejo', 'Plasma Orb': 'Orbe de plasma', 'Crystal Sphere': 'Esfera de cristal tallado', 'Hologram Globe': 'Globo holograma', 'Black Hole Orb': 'Agujero negro', 'Sunfire Sphere': 'Esfera solar',
    'Dust Puff': 'Nubecitas de polvo', 'Dotted Line': 'Línea de puntos', 'Soft Smoke': 'Humo suave', 'Rainbow Streak': 'Franja arcoíris', 'Spark Line': 'Línea de chispas', 'Bubble Chain': 'Cadena de burbujas', 'Neon Ribbon': 'Cinta neón', 'Comet Dust': 'Polvo de cometa', 'Aurora Stream': 'Corriente de aurora', 'Meteor Mane': 'Melena de meteoro',
    'Plain Gray': 'Gris liso', 'Sandy Slope': 'Cuesta de arena', 'Frosty Ridge': 'Cresta helada', 'Mint Slope': 'Cuesta menta', 'Neon Highway': 'Autopista neón', 'Sunset Ramp': 'Rampa del atardecer', 'Crystal Causeway': 'Calzada de cristal', 'Rainbow Skyway': 'Pista arcoíris',
    'Dust Burst': 'Estallido de polvo', 'Pebble Pop': 'Lluvia de piedras', 'Glass Sparkle': 'Destello de cristal', 'Spark Shower': 'Lluvia de chispas', 'Neon Ripple': 'Ondas neón', 'Confetti Crash': 'Choque de confeti', 'Prism Break': 'Prisma roto', 'Supernova Splash': 'Supernova',
    'Brushed grey steel with a pale light in its bands.': 'Acero gris cepillado con una luz pálida en sus aros.', 'Turned from one block, rings and all.': 'Torneada de un solo bloque, con sus anillos.', 'Three colours of rubber, swirled together.': 'Goma de tres colores, mezclados en espiral.', 'Red clay with the potter’s lines still in it.': 'Barro rojo con las marcas del torno.', 'White stone with dark grey veins.': 'Piedra blanca con vetas gris oscuro.', 'Clear glass with a coloured twist inside.': 'Cristal claro con un remolino de colores dentro.',
    'Six panels, straight from the seaside.': 'Seis gajos, recién llegada de la playa.', 'Copper that has started to go green.': 'Cobre que ya empieza a ponerse verde.', 'Pale green stone with deep green veins.': 'Piedra verde claro con vetas verde oscuro.', 'Covered in frost that never melts.': 'Cubierta de una escarcha que nunca se derrite.', 'Black and white squares all the way round.': 'Cuadros blancos y negros por todas partes.', 'A dark shell with a grid of light.': 'Una carcasa oscura con una red de luz.', 'Black rock, cracked, with fire underneath.': 'Roca negra agrietada, con fuego debajo.', 'A spiral of stars, turning as you roll.': 'Una espiral de estrellas que gira al rodar.', 'A perfect mirror. The whole city rolls past in it.': 'Un espejo perfecto. Toda la ciudad pasa por él.',
    'Violet lightning that never holds still.': 'Relámpagos violetas que nunca se paran.', 'Cut like a gem. Every facet catches the light.': 'Tallada como una gema. Cada faceta atrapa la luz.', 'A see-through world drawn in light.': 'Un mundo transparente dibujado con luz.', 'No light gets out. A ring of fire goes round it.': 'La luz no sale. Un anillo de fuego la rodea.', 'A small sun, boiling, with flares off its edge.': 'Un pequeño sol que hierve, con llamaradas en el borde.',
    'Little puffs of dust off the deck.': 'Nubecitas de polvo que salen de la pista.', 'A neat line of white dots.': 'Una línea ordenada de puntos blancos.', 'A soft pale smoke that spreads as it goes.': 'Un humo claro y suave que se va abriendo.', 'Six clean stripes of colour.': 'Seis franjas de color bien limpias.', 'A hot wire of light that throws sparks.': 'Un hilo de luz que suelta chispas.', 'Bubbles that float up behind you.': 'Burbujas que suben detrás de ti.', 'Two bright lines that run from pink to blue.': 'Dos líneas brillantes que van del rosa al azul.', 'A pale blue tail full of glitter.': 'Una cola azul claro llena de brillos.', 'Two curtains of northern lights.': 'Dos cortinas de aurora boreal.', 'A mane of fire, streaming off the ball.': 'Una melena de fuego que sale de la bola.',
    'Concrete grey, no nonsense.': 'Gris hormigón, sin adornos.', 'Warm sand with paler seams.': 'Arena cálida con juntas más claras.', 'Pale blue ice in every plate.': 'Hielo azul claro en cada placa.', 'Cool green from end to end.': 'Verde fresco de punta a punta.', 'A black road, pink seams and a yellow dashed line.': 'Una carretera negra, juntas rosas y una línea amarilla discontinua.', 'Violet, rose and orange, changing as you drop.': 'Violeta, rosa y naranja, que cambian al bajar.', 'Bright blue facets that catch the light.': 'Facetas azules que atrapan la luz.', 'Every colour, one after another, all the way down.': 'Todos los colores, uno tras otro, hasta abajo.',
    'A big soft cloud of dust.': 'Una gran nube suave de polvo.', 'Stones bounce out in every direction.': 'Piedras que saltan en todas direcciones.', 'Splinters of glass, all glinting.': 'Astillas de cristal, todas brillando.', 'A fountain of hot sparks.': 'Una fuente de chispas ardientes.', 'Rings of pink and blue light, one inside another.': 'Anillos de luz rosa y azul, uno dentro de otro.', 'Paper in six colours.': 'Papelitos de seis colores.', 'Coloured shards and a fan of light.': 'Esquirlas de colores y un abanico de luz.', 'A flash, a shell of light and a hundred stars.': 'Un destello, una esfera de luz y cien estrellas.'
  };

  const KIT = BackRoomLockerKit.create({
    game: 'rollaway', store: 'rollaway:locker', THREE: () => T, stage, desc: DESC, es: ES, changed,
    slots: [
      { id: 'ball', key: 'b', label: 'Balls', plain: 'Your ball', plainDesc: 'The ball you picked on the title screen.' },
      { id: 'trail', key: 't', label: 'Trails', plain: 'Light trail', plainDesc: 'A thin line of light in your ball’s own colour.' },
      { id: 'track', key: 'k', label: 'Skyway', plain: 'Night plates', plainDesc: 'Violet plates over the city.' },
      { id: 'shatter', key: 'c', label: 'Crash', plain: 'Orange and blue sparks', plainDesc: 'How every run ends without one.' }
    ],
    theme: { title: "'Orbitron',system-ui,sans-serif", font: "'Rajdhani',system-ui,sans-serif", panel: '#120d2c', tile: '#1f1848', acc: '#ffb23e', 'acc-ink': '#1d1206', stage: 'radial-gradient(circle at 50% 40%,#3b2a72,#0d0924 80%)' },
    button(open) {
      // beside the "Ball" heading, where it makes the menu no taller (a row more, and the Leaderboard buttons float over it on a small phone)
      const at = $('balls').previousElementSibling, b = document.createElement('button'); b.type = 'button'; b.id = 'lockBtn'; b.className = 'btn sm'; b.textContent = 'Locker'; b.addEventListener('click', () => { AU.init(); AU.play('ui'); open(); });
      at.style.cssText = 'display:flex;align-items:center;justify-content:space-between'; b.style.cssText = 'margin:-9px 0 -3px;min-height:32px;padding:3px 14px'; at.appendChild(b); return b;
    }
  });
  LOOK.plain = () => { if (W.ball) KIT.wear('ball', 0); };
  window.SlopedLooks = { kit: KIT, BALL, TRAIL, TRACK };
})();
