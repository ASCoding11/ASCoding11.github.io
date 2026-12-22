/*
 * Sky Duel's world: the land's surface, the water, the sky, the clouds and what stands on the ground, made in code.
 * Load after ../modelkit.js.
 *
 *   const L = window.SkyLand({ THREE, scene, renderer, low, HG, GRID, WORLD, terrainH, vnoise, hash2, mulberry, mesaMask, smooth, flash });
 *   L.blobs            [x, y, z, rx, ry, rz] of every cloud puff that whites the screen out (index.html reads them)
 *   L.setSky(s, i)     the colours, light and shadows of one of the skies        L.setLow(low)   Pretty or Fast, at once
 *   L.update(dt, cam)  drifting water, sorted clouds, nearer and farther trees    L.sky           the dome, moved with the camera
 *
 * LOOKS ONLY, with one promise to keep: the land is drawn from the very triangles terrainH() reads (same corners, same
 * diagonal), so what you see is what you hit. Only how a triangle is coloured and lit is decided here. Trees, rocks,
 * cabins and boats are scenery: nothing in the game reads them, and none stands higher than the tallest tree always did.
 *
 * The land is coloured per pixel from its height, its slope and noise (grass, rock, snow, sand; bands of red rock in the
 * east), lit by the sky's own sun, with real shadows of the hills and of the clouds worked out once per sky. Fast leaves out
 * the bumps, the ripples, the cloud shadows and the high thin cloud, and lights the land per corner.
 */
window.SkyLand = function (X) {
  'use strict';
  const T = X.THREE, MK = window.MK, { scene, renderer, HG, GRID, WORLD, terrainH, vnoise, hash2, mulberry, mesaMask, smooth } = X;
  const GN = GRID + 1, CELL = 2 * WORLD / GRID, V3 = T.Vector3, { clamp, lerp } = MK, TAU = Math.PI * 2;
  let low = !!X.low; const small = low; // `small`: how much there is, fixed when the page loads
  const linear0 = MK.linear; MK.linear = false; // colours go straight to the screen in this game

  // ---------------- noise pictures ----------------
  // red and green: two smooth noises at two scales, tiling. Blue and alpha: which way the red one slopes, for bumps (read from
  // the picture, so they fade out with distance by themselves instead of sparkling).
  const DET = (function () {
    const S = 256, d = new Uint8Array(S * S * 4), n1 = new Float32Array(S * S);
    const tile = (px, pz, f, o) => { const W = S / f; let s = 0, a = 0.5, ff = 1; for (let k = 0; k < 4; k++) { const P = W * ff, Xx = px / f * ff, Z = pz / f * ff, ix = Math.floor(Xx), iz = Math.floor(Z), fx = Xx - ix, fz = Z - iz, ux = fx * fx * (3 - 2 * fx), uz = fz * fz * (3 - 2 * fz);
      const h = (i, j) => hash2(((i % P) + P) % P + o, ((j % P) + P) % P + o * 7); s += a * (h(ix, iz) + (h(ix + 1, iz) - h(ix, iz)) * ux + (h(ix, iz + 1) - h(ix, iz)) * uz + (h(ix, iz) - h(ix + 1, iz) - h(ix, iz + 1) + h(ix + 1, iz + 1)) * ux * uz); a *= 0.5; ff *= 2; } return s / 0.9375; };
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const k = j * S + i; n1[k] = tile(i, j, 32, 11); d[k * 4] = 255 * clamp(n1[k], 0, 1); d[k * 4 + 1] = 255 * clamp(tile(i, j, 16, 57), 0, 1); }
    const at = (i, j) => n1[((j + S) % S) * S + (i + S) % S]; for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const k = (j * S + i) * 4; d[k + 2] = clamp(128 + (at(i + 1, j) - at(i - 1, j)) * 1500, 0, 255); d[k + 3] = clamp(128 + (at(i, j + 1) - at(i, j - 1)) * 1500, 0, 255); }
    const t = new T.DataTexture(d, S, S, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = low ? 1 : 2; t.needsUpdate = true; return t;
  })();
  // ripples: the slope of a sum of waves, tiling
  const NRM = (function () {
    const S = 256, cv = document.createElement('canvas'); cv.width = cv.height = S; const x = cv.getContext('2d'), im = x.createImageData(S, S), d = im.data, h = new Float32Array(S * S), w = [], r = mulberry(9);
    for (let k = 0; k < 26; k++) { const a = r() * TAU, f = 2 + Math.pow(r(), 1.5) * 22; w.push([Math.round(Math.cos(a) * f), Math.round(Math.sin(a) * f), r() * TAU, 1 / Math.pow(f, 1.05)]); }
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { let s = 0; for (const q of w) s += Math.sin((i * q[0] + j * q[1]) * TAU / S + q[2]) * q[3]; h[j * S + i] = s; }
    const gx = (i, j) => h[j * S + (i + 1) % S] - h[j * S + (i + S - 1) % S], gz = (i, j) => h[((j + 1) % S) * S + i] - h[((j + S - 1) % S) * S + i]; let mg = 0, mh = 0; for (let j = 0; j < S; j += 3) for (let i = 0; i < S; i += 3) { mg = Math.max(mg, Math.abs(gx(i, j)), Math.abs(gz(i, j))); mh = Math.max(mh, Math.abs(h[j * S + i])); }
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const k = (j * S + i) * 4; d[k] = clamp(128 - gx(i, j) / mg * 120, 0, 255); d[k + 1] = clamp(128 - gz(i, j) / mg * 120, 0, 255); d[k + 2] = clamp(128 + h[j * S + i] / mh * 120, 0, 255); d[k + 3] = 255; }
    x.putImageData(im, 0, 0); const t = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = low ? 1 : 2; return t;
  })();
  // how deep the water is, from the same grid as the land (-40 m to 20 m)
  const DEPTH = (function () { const a = new Uint8Array(GN * GN); for (let i = 0; i < a.length; i++) a[i] = clamp((HG[i] + 40) / 60, 0, 1) * 255; const t = new T.DataTexture(a, GN, GN, T.LuminanceFormat); t.unpackAlignment = 1; t.minFilter = t.magFilter = T.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true; return t; })();
  // where the clouds' shadows fall (drawn by setSky)
  const shC = document.createElement('canvas'); shC.width = shC.height = 256; const SHADE = new T.CanvasTexture(shC);

  // ---------------- what every surface shares: light, haze ----------------
  const v = (q) => ({ value: q }), C = () => v(new T.Color());
  const U = { det: v(DET), nrm: v(NRM), dep: v(DEPTH), cld: v(SHADE), sunD: v(new V3(0, 1, 0)), sunC: C(), glow: C(), skyC: C(), gndC: C(), top: C(), hor: C(), fogC: C(), fogR: v(new T.Vector2(900, 6200)), time: v(0), flP: v(new V3()), flC: C() };
  const HAZE = 'uniform vec3 fogC,glow,sunD;uniform vec2 fogR;\nvec3 haze(vec3 c,vec3 dir,float dz,float h){float f=smoothstep(fogR.x,fogR.y,dz);f+=(1.-f)*.16*smoothstep(150.,0.,h)*smoothstep(600.,2600.,dz);return mix(c,fogC+glow*pow(max(dot(dir,sunD),0.),7.)*.3,f);}\n';
  const mats = []; // [pretty, fast] pairs
  const shader = (name, vs, fs, o) => { const mk = (lo) => { const m = new T.ShaderMaterial(Object.assign({ uniforms: U, vertexShader: vs, fragmentShader: fs, defines: lo ? { LOW: 1 } : {}, extensions: { derivatives: true } }, o)); m.name = name; return m; }; const p = [mk(false), mk(true)]; mats.push(p); return p; };
  const pick = (p) => p[low ? 1 : 0];

  // ---------------- the land ----------------
  // One corner per grid point (the same corners and the same diagonal as terrainH). aux: x sunlight (0 in shade), y how open
  // to the sky the spot is, z how thick the woods are. level: how level the faces round it are (a sharp peak has a normal that
  // points straight up, but it is all steep faces, so it is bare rock).
  const aux = new Float32Array(GN * GN * 3), auxA = new T.BufferAttribute(aux, 3), landG = new T.BufferGeometry();
  const woods = (x, z) => vnoise(x / 300 + 50, z / 300 + 50);
  (function () {
    const pos = new Float32Array(GN * GN * 3), nor = new Float32Array(GN * GN * 3), flat = new Float32Array(GN * GN), nf = new Uint8Array(GN * GN), idx = new Uint16Array(GRID * GRID * 6), H = (i, j) => HG[clamp(j, 0, GRID) * GN + clamp(i, 0, GRID)]; let o = 0;
    for (let j = 0; j < GN; j++) for (let i = 0; i < GN; i++) { const k = (j * GN + i) * 3; pos[k] = -WORLD + i * CELL; pos[k + 1] = HG[j * GN + i]; pos[k + 2] = -WORLD + j * CELL; }
    for (let j = 0; j < GRID; j++) for (let i = 0; i < GRID; i++) { const a = j * GN + i, b = a + 1, c = a + GN, d = c + 1; idx[o++] = a; idx[o++] = c; idx[o++] = b; idx[o++] = b; idx[o++] = c; idx[o++] = d; }
    for (let q = 0; q < idx.length; q += 3) { const a = idx[q] * 3, b = idx[q + 1] * 3, c = idx[q + 2] * 3, ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
      let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l; for (const e of [a, b, c]) { nor[e] += x; nor[e + 1] += y; nor[e + 2] += z; flat[e / 3] += y; nf[e / 3]++; } }
    for (let i = 0; i < flat.length; i++) flat[i] /= nf[i];
    for (let i = 0; i < nor.length; i += 3) { const l = Math.hypot(nor[i], nor[i + 1], nor[i + 2]) || 1; nor[i] /= l; nor[i + 1] /= l; nor[i + 2] /= l; }
    for (let j = 0; j < GN; j++) for (let i = 0; i < GN; i++) { // hollows are darker: how far the ground around stands above this point
      let up = 0; for (const [a, b, r] of [[2, 0, 80], [-2, 0, 80], [0, 2, 80], [0, -2, 80], [3, 3, 170], [-3, 3, 170], [3, -3, 170], [-3, -3, 170]]) up += clamp((H(i + a, j + b) - H(i, j)) / r, 0, 1.6); const k = (j * GN + i) * 3;
      aux[k] = 1; aux[k + 1] = 1 - clamp(up / 8, 0, 1) * 0.62; aux[k + 2] = clamp((woods(pos[k], pos[k + 2]) - 0.38) * 5, 0, 1); }
    landG.setAttribute('position', new T.BufferAttribute(pos, 3)); landG.setAttribute('normal', new T.BufferAttribute(nor, 3)); landG.setAttribute('aux', auxA); landG.setAttribute('level', new T.BufferAttribute(flat, 1)); landG.setIndex(new T.BufferAttribute(idx, 1));
  })();
  const landM = shader('sd-land', `
invariant gl_Position;attribute vec3 aux;attribute float level;varying vec3 vP,vN,vA;varying float vZ,vLv;
#ifdef LOW
uniform vec3 sunD,sunC,skyC,gndC;varying vec3 vL;
#endif
void main(){vP=position;vN=normal;vA=aux;vLv=level;vec4 m=viewMatrix*vec4(position,1.);vZ=-m.z;
#ifdef LOW
vL=mix(gndC,skyC,.5+.5*normal.y)*aux.y*1.1+sunC*max(dot(normal,sunD),0.)*mix(.3,1.,aux.x);
#endif
gl_Position=projectionMatrix*m;}`, HAZE + `
uniform sampler2D det,cld,dep;uniform vec3 sunC,skyC,gndC,flP,flC;varying vec3 vP,vN,vA;varying float vZ,vLv;
#ifdef LOW
varying vec3 vL;
#endif
vec3 bandC(float k){k=mod(k,5.);return k<1.?vec3(.80,.43,.26):k<2.?vec3(.66,.32,.20):k<3.?vec3(.88,.57,.36):k<4.?vec3(.74,.38,.24):vec3(.83,.49,.33);}
// beds of rock: uneven stripes by height
float layer(float y,float k){return .5+.27*sin(y*.21+k*3.)+.23*sin(y*.083+1.7);}
vec3 bands(float y){float s=y/19.,i=floor(s),f=s-i;return mix(bandC(i),bandC(i+1.),smoothstep(.72,1.,f));}
void main(){
  vec3 n=normalize(vN);float h=vP.y,r=length(vP.xz);
  vec2 a=texture2D(det,vP.xz/900.).rg;vec4 b=texture2D(det,vP.xz/130.);
  float near=1./(1.+vZ*vZ/60000.);
#ifdef LOW
  vec2 c=b.gr,w=a;
#else
  vec4 c=texture2D(det,vP.xz/26.);
  // up a wall: along it and up it
  vec3 aw=abs(n);float wt=aw.x/(aw.x+aw.z+.001);vec4 wa=texture2D(det,vec2(vP.x/150.,h/520.)),wb=texture2D(det,vec2(vP.z/150.,h/520.));vec2 w=mix(wa.rg,wb.rg,wt);
  vec3 X=dFdx(vP),Y=dFdy(vP),nf=normalize(cross(X,Y));nf*=sign(dot(nf,n));n=normalize(mix(n,nf,.3));   // a little of the flat faces shows
#endif
  float ny=mix(n.y,vLv,.7);
  float mesa=smoothstep(.4,.6,smoothstep(120.,640.,vP.x)*(1.-smoothstep(2350.,2700.,r))+(a.r-.5)*.22+(b.r-.5)*.1);
  // green country: grass, then rock where it is steep or high, snow on the tops, sand at the water
  float hv=h+(b.r-.5)*46.+(a.g-.5)*90.;
  vec3 grass=mix(vec3(.26,.43,.17),vec3(.50,.63,.27),smoothstep(.3,.72,a.g*.55+b.g*.45));
  grass=mix(grass,vec3(.60,.60,.34),smoothstep(130.,330.,hv)*.7);grass*=.86+.28*c.r;grass=mix(grass,vec3(.19,.33,.17),vA.z*.55*smoothstep(330.,250.,h));
  float rk=smoothstep(.88,.76,ny+(b.g-.5)*.16+(c.r-.5)*.07);rk=max(rk,smoothstep(300.,380.,hv));
  vec3 rock=mix(vec3(.36,.355,.36),vec3(.62,.59,.55),smoothstep(.25,.8,w.x*.6+b.g*.25+c.g*.15));rock*=.9+.2*layer(h+(b.g-.5)*22.+a.r*60.,a.g)*(1.-ny*.6);
  vec3 g=mix(grass,rock,rk);
  float sn=smoothstep(405.,455.,hv)*smoothstep(.44,.62,ny+(c.g-.5)*.18);g=mix(g,vec3(.93,.95,1.)*(.93+.09*c.r),sn);
  float sd=smoothstep(9.5,5.5,h+(b.r-.5)*4.);g=mix(g,vec3(.88,.81,.59)*(.92+.14*c.g),sd);
  // red country: banded walls, streaks down them, flat tops with scrub, sandy floors
  vec3 m=bands(h+(a.r-.5)*46.+(b.g-.5)*7.);m*=.84+.26*w.x;m*=.9+.2*layer(h*2.2+(a.r-.5)*101.,a.g);
  float flt=smoothstep(.84,.94,ny+(c.r-.5)*.05);
  vec3 topc=mix(vec3(.84,.62,.40),vec3(.92,.74,.50),b.g);topc=mix(topc,vec3(.52,.55,.31),smoothstep(.56,.66,a.g*.6+b.r*.4)*.8);
  m=mix(m,topc*(.92+.16*c.g),flt*smoothstep(120.,200.,h));m=mix(m,vec3(.88,.75,.53)*(.92+.14*c.g),smoothstep(.72,.86,ny)*smoothstep(24.,13.,h+(b.r-.5)*8.));
  vec3 al=mix(g,m,mesa);
  // the shore: smoothed between the corners, so the water's edge is a curve and not a row of teeth
  float sm=texture2D(dep,(vP.xz/40.+${GRID / 2}.5)/${GN}.).r*60.-40.;float lowl=smoothstep(4.5,1.5,h);al*=mix(1.,.74,smoothstep(3.,.6,sm)*lowl);al=mix(al,vec3(.36,.70,.72),smoothstep(.5,-1.2,sm)*.92*lowl);al=mix(al,vec3(.97),smoothstep(.75,.2,abs(sm-.1+(c.r-.5)*.8))*.55*lowl);
#ifdef LOW
  vec3 col=al*vL*(.88+.24*b.r);
#else
  // bumps: the slopes of the noises, along the ground and (on a wall) up it
  vec2 gb=(b.ba-.5)*1.1+(c.ba-.5)*1.3*near;vec3 gw=mix(vec3(wa.b-.5,wa.a-.5,0.),vec3(0.,wb.a-.5,wb.b-.5),wt),gd=vec3(gb.x,0.,gb.y)*ny+gw*1.9*(1.-ny);
  n=normalize(n-(gd-n*dot(gd,n))*mix(.55,1.,max(rk,mesa*(1.-flt)))*(1.-sn*.6));
  float sh=mix(.3,1.,vA.x)*(1.-.42*texture2D(cld,vP.xz/6000.+.5).r);
  vec3 col=al*(mix(gndC,skyC,.5+.5*n.y)*vA.y*(1.+.2*c.g)+sunC*max(dot(n,sunD),0.)*sh);
#endif
  vec3 L=flP-vP;float d=length(L);float q=max(1.-d/700.,0.);col+=al*flC*q*q*max(dot(n,L/max(d,.01)),0.);
  gl_FragColor=vec4(haze(col,normalize(vP-cameraPosition),vZ,h),1.);
}`);
  const land = new T.Mesh(landG, pick(landM)); land.frustumCulled = false; scene.add(land);
  // Its depth goes down first with next to no shader, so the hills hidden behind other hills are never coloured in.
  const landZ = new T.Mesh(landG, new T.ShaderMaterial({ colorWrite: false, vertexShader: 'invariant gl_Position;void main(){vec4 m=viewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;}', fragmentShader: 'void main(){gl_FragColor=vec4(0.);}' })); landZ.frustumCulled = false; landZ.renderOrder = -1; scene.add(landZ);

  // ---------------- the water ----------------
  const waterM = shader('sd-water', 'varying vec3 vP;varying float vZ;void main(){vec4 p=modelMatrix*vec4(position,1.);vP=p.xyz;vec4 m=viewMatrix*p;vZ=-m.z;gl_Position=projectionMatrix*m;}', HAZE + `
uniform sampler2D det,nrm,dep;uniform vec3 sunC,skyC,top,hor;uniform float time;varying vec3 vP;varying float vZ;
void main(){
  vec3 V=normalize(cameraPosition-vP);vec2 q=(vP.xz/40.+${GRID / 2}.5)/${GN}.;
  float inside=step(abs(q.x-.5),.497)*step(abs(q.y-.5),.497),d=mix(40.,40.-texture2D(dep,q).r*60.,inside);
  vec3 deep=vec3(.09,.33,.56),shal=vec3(.30,.72,.74);
#ifdef LOW
  vec3 n=vec3(0.,1.,0.);float wv=texture2D(det,vP.xz/240.+time*.004).r;
#else
  vec4 A=texture2D(nrm,vP.xz/118.+vec2(time*.012,time*.007)),B=texture2D(nrm,vP.xz/37.-vec2(time*.017,-time*.011)),D=texture2D(nrm,vP.xz/620.+time*.002);
  float k=1./(1.+vZ/900.);vec2 s=(A.rg-.5)*.34*k+(B.rg-.5)*.26*k*k+(D.rg-.5)*.12;vec3 n=normalize(vec3(s.x,1.,s.y));float wv=A.b*.5+D.b*.5;
#endif
  float fr=.03+.47*pow(1.-max(dot(V,n),0.),4.);
  vec3 body=mix(shal,deep,smoothstep(0.,15.,d))*(.9+.2*wv)*(skyC*.72+sunC*.62*max(sunD.y+.18,.25));
  vec3 R=reflect(-V,n);R.y=abs(R.y);vec3 sk=mix(hor,top,pow(min(R.y+.08,1.),.5));
  vec3 col=mix(body,sk,fr);
#ifndef LOW
  float sp=max(dot(R,sunD),0.);col+=glow*(pow(sp,340.)*1.5+pow(sp,40.)*.16);
  float fo=texture2D(det,vP.xz/31.+vec2(time*.01,0.)).r,lap=d+sin(time*.7+fo*9.)*.35;col=mix(col,vec3(.95,.98,1.)*(skyC*.8+sunC*.5),smoothstep(1.5,.2,lap)*smoothstep(.36,.62,fo+.2)*.85*inside);
#else
  col=mix(col,vec3(.9,.95,.97)*(skyC*.8+sunC*.5),smoothstep(1.1,.1,d)*.55*inside);
#endif
  gl_FragColor=vec4(haze(col,-V,vZ,0.),mix(.12,.97,smoothstep(-2.5,8.,d)));
}`, { transparent: true });
  const water = new T.Mesh(new T.PlaneGeometry(30000, 30000), pick(waterM)); water.rotation.x = -Math.PI / 2; scene.add(water);

  // ---------------- the sky ----------------
  // Drawn after everything solid (renderOrder 1), with the depth test on, so its shader only runs where the sky shows.
  const skyM = shader('sd-sky', 'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', `
uniform vec3 top,hor,sunD,glow;uniform sampler2D det;uniform float time;varying vec3 vD;
void main(){vec3 d=normalize(vD);float y=max(d.y,0.),s=max(dot(d,sunD),0.);vec3 c=mix(hor,top,pow(y,.5));
  c+=glow*(pow(s,14.)*.26+pow(s,3.)*.07*(1.-y));
#ifndef LOW
  if(d.y>.015){vec2 q=d.xz/(d.y+.16);float n=texture2D(det,vec2(q.x*.05+q.y*.02,q.y*.16-q.x*.03)+time*.0004).r*.62+texture2D(det,q*.21).g*.38;
    float ci=smoothstep(.5,.86,n)*smoothstep(.015,.3,d.y);c=mix(c,mix(hor,vec3(1.),.45)+glow*pow(s,6.)*.4,ci*.42);}
#endif
  c+=glow*(smoothstep(.99955,.99975,s)*1.6+pow(s,420.)*1.1);
  if(d.y<0.)c=mix(hor,hor*.86,min(-d.y*4.,1.));gl_FragColor=vec4(c,1.);}`, { side: T.BackSide, depthWrite: false });
  const sky = new T.Mesh(new T.SphereGeometry(9000, 24, 12), pick(skyM)); sky.renderOrder = 1; sky.frustumCulled = false; scene.add(sky);

  // ---------------- what grows and stands on the land ----------------
  const rng = mulberry(4242), blobs = [], group = new T.Group(); scene.add(group);
  const flatHere = (x, z, d, m) => { const h = terrainH(x, z); return Math.abs(terrainH(x + d, z) - h) < m && Math.abs(terrainH(x, z + d) - h) < m && Math.abs(terrainH(x - d, z) - h) < m && Math.abs(terrainH(x, z - d) - h) < m; };
  const facet = (g) => { const q = g.toNonIndexed(), n = q.attributes.position.count, ix = new Uint16Array(n); for (let i = 0; i < n; i++) ix[i] = i; q.computeVertexNormals(); q.setIndex(new T.BufferAttribute(ix, 1)); return q; }; // every triangle its own flat face
  const strip = (g) => { g.deleteAttribute('surf'); if (g.attributes.uv) g.deleteAttribute('uv'); return g; };
  // A fir: tiers of drooping, uneven branches. 22 m, light at the tips and dark inside. far: a plain cone
  function fir(seed, far) {
    const r = mulberry(seed), pos = [], col = [], idx = [], put = (x, y, z, k) => { pos.push(x, y, z); col.push(k, k, k); return pos.length / 3 - 1; };
    if (far) { const t = put(0, 22, 0, 1.15), n = 6; for (let j = 0; j < n; j++) put(Math.cos(j / n * TAU) * 6, 2.5, Math.sin(j / n * TAU) * 6, 0.82); for (let j = 0; j < n; j++) idx.push(t, 1 + (j + 1) % n, 1 + j); }
    else { const n = 12; for (const [y0, y1, R] of [[2.4, 12.5, 7.2], [7.8, 17.6, 5.6], [13.2, 22.6, 3.7]]) { const t = put(0, y1, 0, 1.0), a0 = r() * 6; const b = pos.length / 3; for (let j = 0; j < n; j++) { const o = j % 2 === 0, a = a0 + j / n * TAU, q = R * (o ? 1.02 + r() * 0.14 : 0.62); put(Math.cos(a) * q, o ? y0 - r() * 0.9 : y0 + 1.7, Math.sin(a) * q, o ? 1.32 : 0.62); } for (let j = 0; j < n; j++) idx.push(t, b + (j + 1) % n, b + j); }
      const b = pos.length / 3; for (let j = 0; j < 4; j++) { put(Math.cos(j / 4 * TAU) * 1.1, -1.5, Math.sin(j / 4 * TAU) * 1.1, 0.5); put(Math.cos(j / 4 * TAU) * 0.8, 4.5, Math.sin(j / 4 * TAU) * 0.8, 0.4); } for (let j = 0; j < 4; j++) { const q = b + j * 2, e = b + (j + 1) % 4 * 2; idx.push(q, q + 1, e, e, q + 1, e + 1); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    const N = g.attributes.normal.array; for (let i = 0; i < N.length; i += 3) { N[i + 1] += 0.35; const l = Math.hypot(N[i], N[i + 1], N[i + 2]); N[i] /= l; N[i + 1] /= l; N[i + 2] /= l; } return g;
  }
  // a round tree: two or three clumps on a short trunk
  function oak(seed, far) {
    const r = mulberry(seed), L = [], ball = (x, y, z, q, nu, nv) => L.push(MK.paint(MK.at(MK.blob(nu, nv, (d) => { const b = 0.9 + r() * 0.24; return [d[0] * q * b, d[1] * q * 0.84 * b, d[2] * q * b]; }), x, y, z), (px, py) => { const k = 0.62 + 0.62 * clamp((py - 5) / 13, 0, 1); return [k * 1.04, k, k * 0.82]; }));
    if (far) ball(0, 10.5, 0, 7.2, 5, 3); else { ball(0, 11.5, 0, 6.4, 7, 5); ball(4.4, 8.6, 1.4, 4.2, 6, 4); ball(-3.6, 9, -2.6, 4.4, 6, 4); L.push(MK.paint(MK.tube([[0, -1.5, 0], [0.2, 7, 0]], [1.3, 0.9], 5), [0.62, 0.4, 0.3])); }
    return strip(MK.join(L));
  }
  // a tall cactus with two arms, or its outline
  function cactus(far) { const t = (p, r) => MK.paint(MK.tube(p, r, far ? 4 : 6, { sub: far ? 1 : 2 }), (x, y) => { const k = 0.7 + y / 40; return [k, k, k]; }), L = [t([[0, -1, 0], [0, 7, 0], [0.2, 14, 0]], [1.25, 1.35, 0.9])]; if (!far) L.push(t([[0, 5.4, 0], [3.0, 5.7, 0.2], [3.7, 7.6, 0.2], [3.7, 11, 0.2]], [0.8, 0.85, 0.85, 0.65]), t([[0, 7.2, 0], [-2.5, 7.4, -0.3], [-3.0, 9, -0.3], [-3, 11.6, -0.3]], [0.7, 0.75, 0.72, 0.55])); return strip(MK.join(L)); }
  const stone = (seed, far) => strip(MK.paint(facet(MK.blob(far ? 5 : 7, far ? 3 : 5, (d) => { const h = hash2(Math.round(d[0] * 9) + seed * 31, Math.round(d[2] * 9) + Math.round(d[1] * 9) * 17), b = 0.78 + h * 0.42; return [d[0] * 5 * b, d[1] * 3.4 * b, d[2] * 4.2 * b]; })), (x, y, z, nx, ny) => { const k = 0.9 + 0.22 * ny; return [k, k, k]; }));

  const propMat = new T.MeshLambertMaterial({ color: 0xffffff, vertexColors: true }), homes = []; // homes: [x, z], kept clear of trees

  // Cabins in the meadows, a lighthouse and little boats on the lakes: one joined model.
  (function people() {
    const L = [], P = (g, c) => MK.paint(g, c), put = (list, x, y, z, t, s) => { for (const g of list) L.push(MK.at(g, x, y, z, 0, t, 0, s || 1)); };
    const gable = (w, h, d, over) => MK.slab([[-w / 2 - over, 0], [w / 2 + over, 0], [0, h]], d + over * 2, 0);
    const cabin = (roof, wall) => [P(MK.at(MK.cube(8, 9, 11, 0), 0, 1.5, 0), wall), P(MK.at(gable(8, 5, 11, 1), 0, 6, 0), roof), P(MK.at(MK.cube(1.5, 5, 1.5, 0), 2.2, 9.6, -2.6), '#8d8278'), P(MK.at(MK.cube(2, 4, 0.3, 0), 0, 1.6, 5.6), '#5b3b26'), P(MK.at(MK.cube(1.6, 1.6, 0.3, 0), 2.6, 2.9, 5.6), '#ffe9a8'), P(MK.at(MK.cube(1.6, 1.6, 0.3, 0), -2.6, 2.9, 5.6), '#ffe9a8'), P(MK.at(MK.cube(0.3, 1.6, 1.8, 0), 4.1, 2.9, 1.5), '#ffe9a8'), P(MK.at(MK.cube(0.3, 1.6, 1.8, 0), -4.1, 2.9, 1.5), '#ffe9a8')];
    const roofs = ['#b2473a', '#3d6a8c', '#7a5a3a', '#a8553a', '#4f7a4a'], walls = ['#efe2c6', '#d9b98c', '#f4eee0', '#b98a5e'];
    let left = 5; const seats = [];
    for (let k = 0; k < 4000 && left; k++) { // a meadow near water, level enough for a few houses
      const x = (rng() * 2 - 1) * 2100, z = (rng() * 2 - 1) * 2100, h = terrainH(x, z); if (mesaMask(x) > 0.1 || h < 10 || h > 110 || !flatHere(x, z, 40, 9) || seats.some((s) => Math.hypot(s[0] - x, s[1] - z) < 700)) continue; seats.push([x, z]); left--;
      let n = 0; for (let j = 0; j < 40 && n < (small ? 4 : 7); j++) { const a = rng() * TAU, d = 12 + rng() * 62, X2 = x + Math.cos(a) * d, Z2 = z + Math.sin(a) * d, y = terrainH(X2, Z2); if (y < 8 || !flatHere(X2, Z2, 8, 3) || homes.some((s) => Math.hypot(s[0] - X2, s[1] - Z2) < 19)) continue; homes.push([X2, Z2]); n++; put(cabin(roofs[rng() * 5 | 0], walls[rng() * 4 | 0]), X2, y, Z2, rng() * TAU, 0.9 + rng() * 0.3); }
    }
    const boat = (sail) => [P(MK.loft([{ z: -6, y: 0.9, w: 1.5, f: 0.6, b: 1.5 }, { z: -2, y: 0.8, w: 2.3, f: 0.6, b: 2 }, { z: 3, y: 0.9, w: 1.9, f: 0.7, b: 1.7 }, { z: 7.4, y: 1.5, w: 0.2, f: 0.4, b: 0.6 }], { axis: 'z', seg: 8, sub: 1, cap: 'flat' }), (x, y) => y > 0.9 ? '#caa06a' : '#f3f0e6'), P(MK.tube([[0, 0.8, 0.8], [0, 17, 0.4]], [0.16, 0.1], 4), '#6b4a30'), P(MK.slab([[-0.2, 3], [-6.2, 3.2], [-0.2, 16.4]], 0.12, 0), sail), P(MK.slab([[0.8, 2.6], [6.4, 2.6], [0.5, 14.6]], 0.12, 0), '#fdfaf0')].map((g, i) => i > 1 ? MK.at(g, 0, 0, 0.4, 0, -Math.PI / 2 + 0.16, 0) : g);
    const fleet = [], sails = ['#fdfaf0', '#e8604c', '#ffd35a', '#fdfaf0', '#5aa6d6'];
    for (let k = 0, n = 0; n < (small ? 8 : 16) && k < 6000; k++) { const x = (rng() * 2 - 1) * 2200, z = (rng() * 2 - 1) * 2200; if (Math.hypot(x, z) > 2300 || terrainH(x, z) > -9 || !flatHere(x, z, 45, 22) || terrainH(x + 30, z) > -4 || terrainH(x - 30, z) > -4 || terrainH(x, z + 30) > -4 || terrainH(x, z - 30) > -4 || fleet.some((q) => Math.hypot(q[0] - x, q[1] - z) < 110)) continue; n++; fleet.push([x, z]); put(boat(sails[n % 5]), x, 0, z, rng() * TAU, 1.1 + rng() * 0.5); }
    const lr = mulberry(41); for (let k = 0; k < 40000; k++) { const x = (lr() * 2 - 1) * 1700, z = (lr() * 2 - 1) * 1700, h = terrainH(x, z); if (mesaMask(x) > 0.05 || h < 4 || h > 26 || !flatHere(x, z, 9, 3)) continue; let wet = 0; for (let a = 0; a < 8; a++) if (terrainH(x + Math.cos(a * 0.785) * 95, z + Math.sin(a * 0.785) * 95) < -5) wet++; if (wet < 4) continue; // on a point with water round it
      const tw = (y0, y1, r0, r1, c) => P(MK.at(MK.turn([[r0, y0], [r1, y1]], small ? 9 : 14), 0, 0, 0), c), R = (y) => lerp(4.1, 2.6, y / 24), T0 = []; for (let i = 0; i < 6; i++) T0.push(tw(i * 4 - (i ? 0 : 3), i * 4 + 4, R(i * 4), R(i * 4 + 4), i % 2 ? '#d9473b' : '#fbf7ee'));
      T0.push(P(MK.at(MK.turn([[0.01, 24], [3.6, 24], [3.6, 24.9], [2.2, 24.9]], 12), 0, 0, 0), '#3a4452'), P(MK.at(MK.turn([[1.9, 24.9], [1.9, 28.2]], 10), 0, 0, 0), '#ffe9a0'), P(MK.at(MK.turn([[2.6, 28.2], [0.01, 31]], 12), 0, 0, 0), '#d9473b'), ...cabin('#d9473b', '#fbf7ee').map((g) => MK.at(g, 9, 0, 1, 0, 0.4, 0, 0.8))); put(T0, x, h, z, 0, 1); homes.push([x, z]); break; }
    const g = MK.join(L); strip(g); const m = new T.Mesh(g, propMat); m.matrixAutoUpdate = false; m.frustumCulled = false; group.add(m);
  })();

  // Everything that repeats is split over a grid of 5 x 5 squares, so what is behind you is skipped and what is far away is
  // drawn plainer. spots: [x, y, z, size, height, turn, r, g, b]
  const kinds = [], QN = 5, dummy = new T.Object3D(), _c = new T.Color();
  function scatter(near, far, spots, reach) {
    const cells = new Map(); for (const s of spots) { const k = (Math.floor((s[0] + WORLD) / (2 * WORLD) * QN) * 99) + Math.floor((s[2] + WORLD) / (2 * WORLD) * QN); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(s); }
    for (const L of cells.values()) {
      const m = new T.InstancedMesh(near, propMat, L.length), c = new V3(), base = []; for (const s of L) c.add(new V3(s[0], s[1], s[2])); c.multiplyScalar(1 / L.length); let rad = 0;
      L.forEach((s, i) => { dummy.position.set(s[0], s[1], s[2]); dummy.rotation.set(0, s[5], 0); dummy.scale.set(s[3], s[4], s[3]); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); m.setColorAt(i, _c.setRGB(s[6], s[7], s[8])); rad = Math.max(rad, Math.hypot(s[0] - c.x, s[1] - c.y, s[2] - c.z)); base.push(s); });
      m.frustumCulled = false; m.matrixAutoUpdate = false; group.add(m); kinds.push({ m, near, far, c, rad: rad + 30, reach, base });
    }
  }
  (function plant() {
    const firs = [], oaks = [], cacti = [], stones = [], nT = small ? 800 : 2500;
    for (let k = 0, n = 0; n < nT && k < nT * 30; k++) {
      const x = (rng() * 2 - 1) * 2500, z = (rng() * 2 - 1) * 2500; if (mesaMask(x) > 0.3 || Math.hypot(x, z) > 2500) continue;
      const h = terrainH(x, z); if (h < 9 || h > 300) continue; if (Math.abs(terrainH(x + 12, z) - h) > 9 || Math.abs(terrainH(x, z + 12) - h) > 9) continue; if (woods(x, z) < 0.42 || homes.some((q) => Math.abs(q[0] - x) < 16 && Math.abs(q[1] - z) < 16)) continue;
      const s = 0.7 + rng() * 0.9, t = rng() * TAU, leaf = h < 120 && vnoise(x / 210 + 9, z / 210 + 3) > 0.52, a = rng(), b = rng(); n++;
      if (leaf) oaks.push([x, h - 0.6, z, s * 0.82, s * (0.8 + b * 0.35), t, 0.3 + a * 0.16, 0.5 + b * 0.12, 0.2 + a * 0.05]); else firs.push([x, h - 1, z, s * 0.95, s * (0.8 + b * 0.5), t, 0.15 + a * 0.07, 0.37 + b * 0.12, 0.2 + a * 0.06]);
    }
    for (let k = 0, n = 0; n < (small ? 90 : 300) && k < 9000; k++) { // boulders below cliffs and along the shores
      const x = (rng() * 2 - 1) * 2350, z = (rng() * 2 - 1) * 2350, h = terrainH(x, z); if (h < 2 || h > 420 || flatHere(x, z, 22, 5) || !flatHere(x, z, 10, 9)) continue; n++;
      const s = 0.5 + Math.pow(rng(), 2) * 2, red = mesaMask(x) > 0.5, g = 0.9 + rng() * 0.2; stones.push([x, h, z, s, s * (0.7 + rng() * 0.6), rng() * TAU, (red ? 0.76 : 0.56) * g, (red ? 0.45 : 0.55) * g, (red ? 0.3 : 0.53) * g]);
    }
    for (let k = 0, n = 0; n < (small ? 60 : 190) && k < 9000; k++) { // cactuses on the red tops and floors
      const x = 500 + rng() * 1850, z = (rng() * 2 - 1) * 2200, h = terrainH(x, z); if (mesaMask(x) < 0.8 || Math.hypot(x, z) > 2400 || h < 5 || !flatHere(x, z, 14, 5)) continue; n++;
      const s = 0.7 + rng() * 0.7; cacti.push([x, h, z, s, s * (0.85 + rng() * 0.35), rng() * TAU, 0.38 + rng() * 0.08, 0.56 + rng() * 0.1, 0.32]);
    }
    const reach = small ? 420 : 1100;
    scatter(fir(3), fir(3, 1), firs, reach); scatter(oak(5), oak(5, 1), oaks, reach); scatter(cactus(), cactus(1), cacti, reach * 0.8); scatter(stone(4), stone(4, 1), stones, reach * 0.8);
  })();

  // ---------------- clouds ----------------
  // Each puff is an ellipsoid whose edge, thickness and shading are worked out per pixel from the line of sight through it, so
  // it is soft whatever its mesh, with noise eating into its rim. All of them are one instanced mesh, sorted far to near.
  const puffs = [];
  (function () {
    const r = mulberry(777), nC = small ? 20 : 34;
    for (let i = 0; i < nC; i++) {
      // two layers: big banks above where fights happen (980-1300 m), and a few small puffs lower down (780-920 m)
      const hi = r() < 0.7, a = r() * 6.283, rr = 300 + r() * 2500, cx = Math.cos(a) * rr, cz = Math.sin(a) * rr, cy = hi ? 980 + r() * 320 : 780 + r() * 140, big = hi ? 0.9 + r() * 0.9 : 0.4 + r() * 0.35, nb = (hi ? 4 : 2) + Math.floor(r() * (hi ? 4 : 3));
      for (let b = 0; b < nb; b++) { const bx = cx + (r() - 0.5) * 230 * big, by = cy + (r() - 0.5) * 36, bz = cz + (r() - 0.5) * 150 * big, rx = (70 + r() * 70) * big, ry = rx * (0.42 + r() * 0.2), rz = rx * (0.7 + r() * 0.4); blobs.push([bx, by, bz, rx, ry, rz]); puffs.push([bx, by, bz, rx, ry, rz]);
        if (!small && b < 4) { const t = r() * 6.283, q = 0.42 + r() * 0.2; puffs.push([bx + Math.cos(t) * rx * 0.62, by + ry * (0.3 + r() * 0.35), bz + Math.sin(t) * rz * 0.62, rx * q, rx * q * 0.72, rx * q]); } }
    }
  })();
  const cloudM = shader('sd-cloud', `
varying vec3 vO,vE,vC,vR,vX,vY;varying float vZ;
void main(){vC=instanceMatrix[3].xyz;vR=vec3(instanceMatrix[0].x,instanceMatrix[1].y,instanceMatrix[2].z);vO=position*1.14;vE=(cameraPosition-vC)/vR;vec3 f=normalize(vC-cameraPosition);vX=normalize(vec3(f.z,0.,-f.x)+vec3(1e-4,0.,0.));vY=cross(f,vX);vec4 m=viewMatrix*vec4(vC+vO*vR,1.);vZ=-m.z;gl_Position=projectionMatrix*m;}`, HAZE + `
uniform sampler2D det;uniform vec3 sunC,skyC,top,hor;varying vec3 vO,vE,vC,vR,vX,vY;varying float vZ;
void main(){vec3 d=normalize(vO-vE);float b=-dot(vE,d);vec3 p=vE+d*b;float t=1.-dot(p,p);if(t<=0.)discard;float k=sqrt(t);vec3 q=p-d*k,w=vC+q*vR;
  // the noise lies across the line of sight, through the middle of the puff, so it is never stretched into streaks at the rim
  vec3 pw=p*vR;vec2 nu=vec2(dot(pw,vX),dot(pw,vY));float e=texture2D(det,nu/300.+vC.xz*.0137).r;
#ifndef LOW
  e=e*.66+texture2D(det,nu/84.+vC.zx*.0091).g*.34;
#endif
  float a=smoothstep(.02,.62,k-(e-.32)*.95);if(a<.01)discard;
  vec3 n=normalize(q/vR*vR.y+(e-.5)*.7),dir=normalize(w-cameraPosition);float s=clamp(dot(n,sunD)*.55+.45,0.,1.),u=clamp(n.y*.5+.5,0.,1.);
  vec3 dark=mix(mix(hor,top,.2),vec3(1.),.2)*.95,lit=sunC*.78+skyC*.85,c=mix(dark,lit,clamp(s*.75+u*.7-.12,0.,1.));
  c+=glow*pow(max(dot(dir,sunD),0.),9.)*(1.-k)*.7;
  gl_FragColor=vec4(haze(c,dir,vZ*.8,500.),a*.96);}`, { transparent: true, depthWrite: false });
  const clouds = new T.InstancedMesh(new T.IcosahedronGeometry(1, small ? 1 : 2), pick(cloudM), puffs.length); clouds.frustumCulled = false; clouds.renderOrder = 2; clouds.instanceMatrix.setUsage(T.DynamicDrawUsage); scene.add(clouds);
  const order = puffs.map((p) => ({ p, d: 0 })), last = new V3(1e9, 0, 0);
  function sortClouds(e) {
    for (const o of order) { const p = o.p, x = p[0] - e.x, y = p[1] - e.y, z = p[2] - e.z; o.d = x * x + y * y + z * z; } order.sort((a, b) => b.d - a.d);
    const A = clouds.instanceMatrix.array; for (let i = 0; i < order.length; i++) { const p = order[i].p, k = i * 16; A[k] = p[3]; A[k + 5] = p[4]; A[k + 10] = p[5]; A[k + 12] = p[0]; A[k + 13] = p[1]; A[k + 14] = p[2]; A[k + 15] = 1; } clouds.instanceMatrix.needsUpdate = true;
  }

  // ---------------- light for each sky ----------------
  // Sunlight on every corner of the land (0 where a hill stands between it and the sun, soft at the edges), once per sky.
  const lights = [];
  function shadows(i, d) {
    if (lights[i]) return lights[i]; const out = new Float32Array(GN * GN), hl = Math.hypot(d.x, d.z), ux = d.x / hl, uz = d.z / hl, up = d.y / hl;
    for (let j = 0; j < GN; j++) for (let k = 0; k < GN; k++) { const x0 = -WORLD + k * CELL, z0 = -WORLD + j * CELL, h = HG[j * GN + k]; let s = 1, t = CELL * 0.7; for (let q = 0; q < 34 && s > 0; q++) { const x = x0 + ux * t, z = z0 + uz * t; if (x < -WORLD || x > WORLD || z < -WORLD || z > WORLD) break; const y = h + 2 + up * t; if (y > 960) break; s = Math.min(s, clamp(0.5 + (y - terrainH(x, z)) / (10 + t * 0.09), 0, 1)); t *= 1.13; t += 6; } out[j * GN + k] = s; }
    return (lights[i] = out);
  }
  const shadeAt = (S, x, z) => { const i = clamp(Math.round((x + WORLD) / CELL), 0, GRID), j = clamp(Math.round((z + WORLD) / CELL), 0, GRID); return S[j * GN + i]; };
  function setSky(s, i) {
    U.top.value.setHex(s.top); U.hor.value.setHex(s.hor); U.fogC.value.setHex(s.fog); U.fogR.value.set(s.fogN, s.fogF); U.glow.value.setHex(s.sunCol);
    const d = U.sunD.value.set(s.sun[0], s.sun[1], s.sun[2]).normalize(); U.sunC.value.setHex(s.dir).multiplyScalar(s.dirI); U.skyC.value.setHex(s.hemi).multiplyScalar(s.hemiI); U.gndC.value.setHex(s.gnd).multiplyScalar(s.hemiI);
    const S = shadows(i, d), lift = clamp(0.5 - d.y, 0, 0.4); U.skyC.value.multiplyScalar(1 + lift * 1.7); U.gndC.value.multiplyScalar(1 + lift * 1.7); // (a low sun: more of the light comes from the sky)
    for (let k = 0; k < S.length; k++) aux[k * 3] = S[k]; auxA.needsUpdate = true;
    // trees and rocks in a hill's shadow are darker too
    for (const g of kinds) { g.base.forEach((b, k) => { const q = 0.7 + 0.3 * shadeAt(S, b[0], b[2]); g.m.setColorAt(k, _c.setRGB(b[6] * q, b[7] * q, b[8] * q)); }); g.m.instanceColor.needsUpdate = true; }
    // the clouds' shadows: each puff's oval, moved along the light down to the ground (about 60 m up)
    const x = shC.getContext('2d'); x.globalCompositeOperation = 'source-over'; x.fillStyle = '#000'; x.fillRect(0, 0, 256, 256); x.globalCompositeOperation = 'lighter'; const sc = 256 / (2 * WORLD);
    for (const b of blobs) { const t = (b[1] - 60) / d.y, X2 = (b[0] - d.x * t + WORLD) * sc, Z2 = (WORLD - (b[2] - d.z * t)) * sc, R = b[3] * sc * 1.25; if (X2 < -20 || X2 > 276 || Z2 < -20 || Z2 > 276) continue; const g = x.createRadialGradient(X2, Z2, 0, X2, Z2, R); g.addColorStop(0, 'rgba(255,255,255,.75)'); g.addColorStop(0.55, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(X2 - R, Z2 - R, R * 2, R * 2); }
    SHADE.needsUpdate = true;
  }
  function setLow(v2) { if (low !== !!v2) for (const t of [DET, NRM]) { t.anisotropy = v2 ? 1 : 2; t.needsUpdate = true; } low = !!v2; land.material = pick(landM); water.material = pick(waterM); sky.material = pick(skyM); clouds.material = pick(cloudM); }

  // ---------------- each frame ----------------
  const fr = new T.Frustum(), pm = new T.Matrix4(), ball = new T.Sphere();
  function update(dt, cam) {
    U.time.value = (U.time.value + dt) % 5000; const e = cam.position, fl = X.flash; sky.position.copy(e);
    U.flP.value.copy(fl.position); U.flC.value.copy(fl.color).multiplyScalar(fl.intensity);
    if (last.distanceToSquared(e) > 900) { last.copy(e); sortClouds(e); }
    fr.setFromProjectionMatrix(pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    for (const g of kinds) { ball.center.copy(g.c); ball.radius = g.rad; g.m.visible = fr.intersectsSphere(ball); if (g.m.visible) g.m.geometry = e.distanceTo(g.c) - g.rad < g.reach ? g.near : g.far; }
  }

  MK.linear = linear0;
  return { blobs, sky, land, landZ, water, clouds, group, setSky, setLow, update, uniforms: U };
};
