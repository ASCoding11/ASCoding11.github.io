/*
 * Sloped's night city and its glow. Loaded after skyway.js; adds to window.Skyway.
 *
 * Skyway.city(o)   the towers beside the skyway with their signs, the streets far below and the air traffic. The game
 *                  says where the towers stand (it keeps them well away from the track); each has its height measured from
 *                  its own top, so a crown keeps its shape however tall the tower is. All of it writes screen colours
 *                  straight out (no lights, no tone mapping), in the sky's own haze (SKY below, the same sums as the sky
 *                  shader in index.html: change them together).
 * Skyway.bloom(r)  a soft glow round bright things: the finished picture is copied, its bright parts are blurred small and
 *                  added back. Not used on Low.
 */
(function () {
  'use strict';
  const T = THREE, S = window.Skyway, rng = S.rng;
  const HASH = 'float h2(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}\n';
  // the sky's colour in a direction, from its height only
  const SKY = 'vec3 skyAt(float y){vec3 s=y>0.?mix(vec3(.075,.022,.16),vec3(.010,.006,.040),smoothstep(.04,.75,y)):mix(vec3(.10,.032,.2),vec3(.03,.012,.07),smoothstep(0.,-.9,y));return s+vec3(.95,.12,.42)*exp(-abs(y)*16.)*.75;}\n';
  const DROP = 760; // the city floor is this far under the camera (street level), and stays there as you fall

  // a small repeating noise picture (four different patterns in its channels, the last one smooth)
  function noiseTex() {
    const N = 128, r = rng(51), d = new Uint8Array(N * N * 4);
    for (let c = 0; c < 4; c++) {
      const acc = new Float32Array(N * N); let amp = 1, tot = 0;
      for (let cells = 4; cells <= (c === 3 ? 8 : 64); cells *= 2) { const g = new Float32Array(cells * cells); for (let i = 0; i < g.length; i++) g[i] = r(); const k = N / cells;
        for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const X = x / k, Y = y / k, x0 = X | 0, y0 = Y | 0, fx = X - x0, fy = Y - y0, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), x1 = (x0 + 1) % cells, y1 = (y0 + 1) % cells; acc[y * N + x] += amp * ((g[y0 * cells + x0] * (1 - u) + g[y0 * cells + x1] * u) * (1 - v) + (g[y1 * cells + x0] * (1 - u) + g[y1 * cells + x1] * u) * v); }
        tot += amp; amp *= 0.5; }
      for (let i = 0; i < N * N; i++) d[i * 4 + c] = Math.max(0, Math.min(255, acc[i] / tot * 255));
    }
    const t = new T.DataTexture(d, N, N, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
  }

  // ---------- towers ----------
  // Heights are metres below the tower's top (0); widths are shares of its footprint, stretched to size per tower.
  // Every point says what it is: 0 a wall with windows, 1 roof and stone, 2 the tower's own neon, 3 a red warning light,
  // 4 warm light, 5 dark metal.
  function Build() { this.p = []; this.n = []; this.k = []; }
  Build.prototype.tri = function (a, b, c, k, out) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; if (nx * out[0] + ny * out[1] + nz * out[2] < 0) { const t = b; b = c; c = t; nx = -nx; ny = -ny; nz = -nz; }
    const l = Math.hypot(nx, ny, nz) || 1; for (const q of [a, b, c]) { this.p.push(q[0], q[1], q[2]); this.n.push(nx / l, ny / l, nz / l); this.k.push(k); }
  };
  Build.prototype.quad = function (a, b, c, d, k, out) { this.tri(a, b, c, k, out); this.tri(a, c, d, k, out); };
  // the outline of a storey: a rectangle with cut corners, or an n-sided ring
  const rect = (x, z, w, d, c) => { const a = w / 2, b = d / 2; return c ? [[x - a + c, z - b], [x + a - c, z - b], [x + a, z - b + c], [x + a, z + b - c], [x + a - c, z + b], [x - a + c, z + b], [x - a, z + b - c], [x - a, z - b + c]] : [[x - a, z - b], [x + a, z - b], [x + a, z + b], [x - a, z + b]]; };
  const ringOf = (x, z, r, n) => { const o = []; for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * Math.PI * 2; o.push([x + Math.sin(a) * r, z + Math.cos(a) * r]); } return o; };
  const mid = o => { let x = 0, z = 0; for (const p of o) { x += p[0]; z += p[1]; } return [x / o.length, z / o.length]; };
  const grow = (o, k) => { const m = mid(o); return o.map(p => [m[0] + (p[0] - m[0]) * k, m[1] + (p[1] - m[1]) * k]); };
  // walls from outline A at y0 to outline B at y1
  Build.prototype.wall = function (A, B, y0, y1, k) { const m = mid(A), n = A.length; for (let i = 0; i < n; i++) { const j = (i + 1) % n, out = [(A[i][0] + A[j][0]) / 2 - m[0], 0, (A[i][1] + A[j][1]) / 2 - m[1]]; this.quad([A[i][0], y0, A[i][1]], [A[j][0], y0, A[j][1]], [B[j][0], y1, B[j][1]], [B[i][0], y1, B[i][1]], k, out); } return this; };
  Build.prototype.lid = function (A, y, k, down) { const m = mid(A), n = A.length, out = [0, down ? -1 : 1, 0]; for (let i = 0; i < n; i++) { const j = (i + 1) % n; this.tri([m[0], y, m[1]], [A[i][0], y, A[i][1]], [A[j][0], y, A[j][1]], k, out); } return this; };
  Build.prototype.shelf = function (A, B, y, k, down) { const n = A.length, out = [0, down ? -1 : 1, 0]; for (let i = 0; i < n; i++) { const j = (i + 1) % n; this.quad([A[i][0], y, A[i][1]], [A[j][0], y, A[j][1]], [B[j][0], y, B[j][1]], [B[i][0], y, B[i][1]], k, out); } return this; };
  // a storey: walls, a neon line round its top and a roof sunk behind a parapet
  Build.prototype.storey = function (o, y0, y1, neon, kind) {
    const I = grow(o, 0.93), N = grow(o, 1.012), h = 2.2;
    this.wall(o, o, y0, y1, kind == null ? 0 : kind).shelf(o, I, y1, 1).wall(I, I, y1 - h, y1, 5).lid(I, y1 - h, 1);
    // (the parapet's inside faces the middle: turn it round)
    const c = I.length * 6 * 3, s = this.n.length - I.length * 3 * 3 - c; for (let i = s; i < s + c; i++) this.n[i] = -this.n[i];
    for (let t = s; t < s + c; t += 9) for (let q = 0; q < 3; q++) { const a = this.p[t + 3 + q]; this.p[t + 3 + q] = this.p[t + 6 + q]; this.p[t + 6 + q] = a; }
    if (neon) this.wall(N, N, y1 - 2.6, y1 - 1.2, 2).shelf(N, o, y1 - 1.2, 2);
    return this;
  };
  Build.prototype.box = function (x, z, w, d, y0, y1, k, top, under) { const o = rect(x, z, w, d); this.wall(o, o, y0, y1, k).lid(o, y1, top == null ? k : top); if (under != null) this.lid(o, y0, under, true); return this; };
  Build.prototype.spike = function (x, z, y, h, r) { const a = ringOf(x, z, r, 4), b = ringOf(x, z, r * 0.25, 4); this.wall(a, b, y, y + h, 5); this.box(x, z, r * 1.9, r * 1.9, y + h, y + h + 2.4, 3); return this; };
  // plant on a roof: boxes, a duct, a lit hatch and sometimes a landing pad
  Build.prototype.plant = function (r, x, z, w, y, n) {
    for (let i = 0; i < n; i++) { const a = r() * 6.28, q = Math.sqrt(r()) * w * 0.34, s = w * (0.07 + r() * 0.12), t = w * (0.07 + r() * 0.12), h = 2.5 + r() * 6, X = x + Math.sin(a) * q, Z = z + Math.cos(a) * q; this.box(X, Z, s, t, y, y + h, 5, 1); if (r() < 0.5) this.box(X, Z, s * 0.6, t * 0.6, y + h, y + h + 0.6, 5, r() < 0.5 ? 4 : 5); }
    return this;
  };
  Build.prototype.pad = function (x, z, r, y) { const o = ringOf(x, z, r, 12), a = grow(o, 0.8), b = grow(o, 0.7), c = grow(o, 0.24); this.wall(o, o, y - 2, y, 5).shelf(o, a, y, 1).shelf(a, b, y, 2).shelf(b, c, y, 1).lid(c, y, 4).lid(o, y - 2, 5, true); return this; };
  const DEEP = -4600;
  function towerGeos() {
    const out = [], make = fn => { const b = new Build(), r = rng(300 + out.length * 7); fn(b, r); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(b.n, 3)); g.setAttribute('kd', new T.Float32BufferAttribute(b.k, 1)); out.push(g); };
    make((b, r) => { // steps: three storeys, each set back from the one below
      b.storey(rect(0, 0, 1, 1, 0.09), DEEP, -150, true).storey(rect(0.03, -0.02, 0.8, 0.8, 0.07), -152, -58, true).storey(rect(0.06, -0.03, 0.56, 0.56, 0.05), -60, 0, true);
      b.plant(r, 0.06, -0.03, 0.5, -2, 5).spike(0.2, -0.14, -2, 40, 0.014).plant(r, -0.36, 0.3, 0.2, -60, 2).plant(r, 0.36, 0.36, 0.2, -152, 2); });
    make((b, r) => { // twins: two slabs, one taller, tied by bridges with lit undersides
      b.storey(rect(-0.27, 0, 0.44, 1, 0.05), DEEP, 0, true).storey(rect(0.27, 0, 0.44, 0.9, 0.05), DEEP, -44, true);
      for (const y of [-86, -190, -330, -520]) b.box(0, 0, 0.2, 0.34, y, y + 11, 0, 1, 2);
      b.plant(r, -0.27, 0.12, 0.42, -2, 4).pad(0.27, -0.12, 0.2, -38).box(0.27, -0.12, 0.08, 0.08, -46, -40, 5).spike(-0.3, -0.36, -2, 52, 0.013); });
    make((b, r) => { // a drum with a landing deck held out over its top and two halo rings
      const R = (q, n) => ringOf(0, 0, q, n || 12); b.storey(R(0.5), DEEP, -34, true).storey(R(0.4), -36, -12, false).pad(0, 0, 0.52, 0);
      b.wall(R(0.2), R(0.46), -12, -2, 5); for (const y of [-74, -96]) b.wall(R(0.55), R(0.55), y, y + 3, 2).shelf(R(0.55), R(0.5), y + 3, 5).shelf(R(0.55), R(0.5), y, 5, true);
      b.box(0.3, 0.2, 0.1, 0.1, 0, 7, 5, 4).spike(-0.34, -0.2, 0, 26, 0.013); });
    make((b, r) => { // a crown: four fins stand past the roof round a lit core
      b.storey(rect(0, 0, 0.92, 0.92, 0.13), DEEP, -26, true).box(0, 0, 0.42, 0.42, -28, -6, 4, 2).box(0, 0, 0.3, 0.3, -6, 0, 5, 1);
      for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const a = rect(x * 0.39, z * 0.39, 0.17, 0.17), t = rect(x * 0.34, z * 0.34, 0.07, 0.07), n = grow(a, 1.03); b.wall(a, a, DEEP, -26, 5).wall(a, t, -26, 22, 5).lid(t, 22, 2).wall(n, n, -30, -28, 2); }
      b.wall(rect(0, 0, 0.8, 0.8), rect(0, 0, 0.8, 0.8), -4, -1.6, 2).spike(0, 0, 0, 46, 0.016); });
    make((b, r) => { // a stack: blocks pushed out over each other, light in the gaps
      let y = 0; const off = [[0.1, -0.08], [-0.1, 0.06], [0.08, 0.1], [-0.08, -0.1]], h = [46, 62, 54, 88];
      off.forEach((q, i) => { b.storey(rect(q[0], q[1], 0.78, 0.78, 0.03), y - h[i], y, false).lid(rect(q[0], q[1], 0.78, 0.78, 0.03), y - h[i], 5, true); y -= h[i]; b.box(0, 0, 0.6, 0.6, y - 5, y, 2, 5); y -= 5; });
      b.storey(rect(0, 0, 0.9, 0.9, 0.04), DEEP, y, true).plant(r, 0.1, -0.08, 0.7, -2, 6).spike(0.34, -0.3, -2, 34, 0.013); });
    make((b, r) => { // a needle: eight sides drawn in to a point, a neon line up every edge
      const R = q => ringOf(0, 0, q, 8), L = [[0.5, -210], [0.44, -150], [0.3, -84], [0.16, -30], [0.07, 0]];
      b.wall(R(0.5), R(0.5), DEEP, -210, 0); for (let i = 0; i < 4; i++) b.wall(R(L[i][0]), R(L[i + 1][0]), L[i][1], L[i + 1][1], 0);
      for (const y of [-210, -150, -84, -30]) { const q = L.find(k => k[1] === y)[0]; b.wall(R(q * 1.05), R(q * 1.05), y - 2, y + 0.6, 2).shelf(R(q * 1.05), R(q * 0.95), y + 0.6, 5); }
      for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * Math.PI * 2; for (let j = 0; j < 4; j++) { const P = (q, y, s) => [Math.sin(a + s / q) * (q * 1.012), y, Math.cos(a + s / q) * (q * 1.012)]; b.quad(P(L[j][0], L[j][1], -0.006), P(L[j][0], L[j][1], 0.006), P(L[j + 1][0], L[j + 1][1], 0.006), P(L[j + 1][0], L[j + 1][1], -0.006), 2, [Math.sin(a), 0, Math.cos(a)]); } }
      b.lid(R(0.07), 0, 5).spike(0, 0, 0, 60, 0.02); });
    return out;
  }
  const TOWER_V = 'attribute float kd;attribute vec2 seed;varying vec3 vW;varying vec3 vN;varying vec2 vS;varying float vK;varying float vY;void main(){mat4 m=modelMatrix*instanceMatrix;vec4 w=m*vec4(position,1.);vW=w.xyz;vec3 s=vec3(dot(m[0].xyz,m[0].xyz),dot(m[1].xyz,m[1].xyz),dot(m[2].xyz,m[2].xyz));vN=normalize(mat3(m)*(normal/s));vS=seed;vK=kd;vY=position.y;gl_Position=projectionMatrix*viewMatrix*w;}';
  const TOWER_F = 'uniform vec3 uCam,uO,uSun;uniform float uT;varying vec3 vW;varying vec3 vN;varying vec2 vS;varying float vK;varying float vY;\n' + HASH + SKY + `
    void main(){
      float dy=vW.y-uCam.y;if(dy<-${DROP}.)discard;
      vec3 N=normalize(vN),V=vW-uCam;float dist=length(V);vec3 dir=V/dist;
      vec3 neon=vS.y<.42?vec3(.16,.86,1.):vS.y<.8?vec3(1.,.24,.68):vec3(1.,.6,.2);
      vec3 c;
      float side=max(0.,dot(N,uSun)),up=max(0.,N.y);
      if(vK<.5){
        // a glass wall: storeys 4.2 m high, windows 3.3 m apart; whole floors are busy or dark
        vec2 t=normalize(vec2(-N.z,N.x)+1e-5);vec2 g=vec2(dot(vW.xz+uO.xz,t)/3.3,(vW.y+uO.y)/4.2),id=floor(g),f=fract(g);
        float px=max(fwidth(g.x),fwidth(g.y)),far=smoothstep(.45,1.1,px);
        vec2 key=vec2(id.y,floor(vS.x*517.)+floor(N.x*2.+N.z*5.));float fl=h2(key),busy=fl>.8?.62:fl>.3?.2:.05;
        float r=h2(id+vS.x*91.+floor(N.xz*3.)*57.),on=step(1.-busy,r);
        vec2 e=vec2(px)*.6+.02;float win=smoothstep(.12-e.x,.12+e.x,f.x)*smoothstep(.88+e.x,.88-e.x,f.x)*smoothstep(.2-e.y,.2+e.y,f.y)*smoothstep(.78+e.y,.78-e.y,f.y);
        float light=mix(win*on*(.45+.75*h2(id+3.)),busy*.42,far);
        vec3 wc=fl>.8?mix(vec3(1.,.72,.4),vec3(.55,.8,1.),step(.5,vS.x)):h2(id+7.)>.86?vec3(.3,.85,1.):h2(id+2.)>.93?vec3(1.,.3,.7):vec3(1.,.6,.24);
        float band=step(fract(vY/84.),.055),rib=mix(step(abs(fract(g.x/4.)-.5),.045),.09,far);
        c=vec3(.028,.020,.062)*(1.+rib*1.3)+vec3(.010,.008,.02)*(1.-win)*(1.-far);
        vec3 R=reflect(dir,N);float fr=.10+.9*pow(1.-abs(dot(dir,N)),3.);
        c+=skyAt(R.y)*fr*.55*(.4+.6*win);
        c+=wc*light*.8*(1.-band);c+=neon*band*step(.022,abs(fract(vY/84.)-.0275))*.5;
        c+=vec3(.85,.16,.42)*side*.13;
        c+=vec3(.42,.15,.10)*smoothstep(-380.,-${DROP}.,dy)*.55; // street light on its foot
      }else if(vK<1.5){vec2 q=(vW.xz+uO.xz)*.25;vec2 f=abs(fract(q)-.5);float ln=(1.-smoothstep(.0,.06+fwidth(q.x),.5-max(f.x,f.y)))*(1.-smoothstep(.3,1.,fwidth(q.x)));c=vec3(.070,.050,.125)*(.55+.45*up)*(1.-ln*.35)*(.8+.4*h2(floor(q)))+vec3(.85,.16,.42)*side*.2;}
      else if(vK<2.5)c=neon*(.95+.15*sin(uT*1.3+vS.x*40.));
      else if(vK<3.5)c=vec3(1.,.16,.12)*(.35+.85*pow(.5+.5*sin(uT*2.2+vS.x*50.),4.));
      else if(vK<4.5)c=vec3(1.,.72,.40)*.8;
      else c=vec3(.050,.036,.092)*(.45+.55*up+.25*abs(N.x))+vec3(.85,.16,.42)*side*.24+neon*.02;
      float d=length(V.xz);
      c=mix(c,skyAt(dir.y),clamp(smoothstep(260.,1700.,d)*.9+smoothstep(-260.,-1100.,dy)*.5,0.,.94));
      gl_FragColor=vec4(c,1.);
    }`;

  // ---------- signs on the towers: columns of an invented script on glass ----------
  function signTex() {
    const c = document.createElement('canvas'); c.width = 512; c.height = 512; const g = c.getContext('2d'), r = rng(77); g.fillStyle = '#000'; g.fillRect(0, 0, 512, 512); g.lineCap = 'round'; g.lineJoin = 'round';
    for (let k = 0; k < 4; k++) { const x0 = k * 128; g.fillStyle = 'rgb(26,26,26)'; g.fillRect(x0 + 6, 6, 116, 500); g.strokeStyle = '#bbb'; g.lineWidth = 3; g.strokeRect(x0 + 7, 7, 114, 498);
      const n = 4 + (k & 1), h = 470 / n;
      for (let i = 0; i < n; i++) { const y0 = 22 + i * h, cx = x0 + 64, cy = y0 + h / 2, s = Math.min(38, h * 0.38), kind = (i + k) % 5; g.strokeStyle = '#fff'; g.fillStyle = '#fff'; g.lineWidth = 8; g.beginPath();
        if (kind === 4) { g.arc(cx, cy, s * 0.8, 0.5, 5.6); g.stroke(); g.beginPath(); g.arc(cx, cy, s * 0.28, 0, 7); g.fill(); continue; }
        let x = cx - s + (r() * 3 | 0) * s, y = cy - s; g.moveTo(x, y); for (let j = 0; j < 5; j++) { if (j & 1) x = cx - s + (r() * 3 | 0) * s; else y = cy - s + (r() * 3 | 0) * s; g.lineTo(x, y); } g.stroke();
        if (r() < 0.6) { g.beginPath(); g.moveTo(cx - s, cy + s); g.lineTo(cx + s, cy + s); g.stroke(); } if (r() < 0.5) g.fillRect(cx + s * 0.6, cy - s * 0.9, 11, 11); } }
    const t = new T.CanvasTexture(c); t.anisotropy = 4; return t;
  }
  const SIGN_V = 'attribute vec2 seed;varying vec2 vU;varying vec2 vS;varying vec3 vW;void main(){vU=vec2((uv.x+floor(seed.x*4.))*.25,uv.y);vS=seed;vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}';
  const SIGN_F = SKY + 'uniform sampler2D uTx;uniform vec3 uCam;uniform float uT;varying vec2 vU;varying vec2 vS;varying vec3 vW;void main(){float k=texture2D(uTx,vU).r;vec3 a=vS.y<.42?vec3(1.,.24,.68):vS.y<.8?vec3(.16,.86,1.):vec3(1.,.42,.2);float b=.85+.15*sin(uT*3.+vS.x*60.);b*=.8+.2*step(.12,fract(uT*.21+vS.x*7.));float scan=.88+.12*sin(vU.y*260.-uT*4.);vec3 V=vW-uCam;float f=1.-clamp(smoothstep(300.,1500.,length(V.xz))*.9+smoothstep(-300.,-1100.,V.y)*.5,0.,1.);vec3 c=a*.07+(a*k*1.25+vec3(1.)*smoothstep(.7,1.,k)*.3)*b*scan;gl_FragColor=vec4(mix(skyAt(normalize(V).y),c,f),1.);}';

  // ---------- air traffic: lights going round the towers, on two levels each ----------
  const CAR_V = 'attribute vec4 lane;attribute vec4 car;uniform float uT;uniform vec3 uCam;varying float vF;varying vec2 vU;void main(){float a=car.x+uT*car.y;vec2 cs=vec2(cos(a),sin(a));float sg=sign(car.y);vec3 p=vec3(lane.x+cs.x*car.z,lane.y,lane.z+cs.y*car.z);vec3 fw=vec3(-cs.y,0.,cs.x)*sg,rt=vec3(cs.x,0.,cs.y);vec3 w=(modelMatrix*vec4(p,1.)).xyz+fw*position.z*lane.w+rt*position.x+vec3(0.,position.y,0.);float d=length(w-uCam);vF=1.-smoothstep(500.,1300.,d);vF*=smoothstep(40.,90.,d);vU=uv;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}';
  const CAR_F = 'varying float vF;varying vec2 vU;void main(){float x=1.-abs(vU.x*2.-1.);float head=exp(-abs(vU.y-.90)*20.),tail=exp(-abs(vU.y-.10)*18.),body=.16*vU.y*vU.y;vec3 c=vec3(1.,.93,.78)*(head*2.4+body*1.6)+vec3(1.,.14,.12)*tail*2.;gl_FragColor=vec4(c*x*x*vF,1.);}';

  // ---------- the streets far below ----------
  // One flat sheet whose shader works out where a look down meets the roofs and, 55 m lower, the streets, so blocks show
  // their walls and shift against each other as you move (on Low it is roofs and streets on one level).
  const CITY_V = 'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}';
  const CITY_F = 'uniform vec3 uO,uCam;uniform float uT;uniform sampler2D uN;varying vec3 vW;\n' + HASH + SKY + `
    const float B=138.; // from one avenue to the next
    float gEdge; // how far inside its building's edge the last looked-up point is
    vec2 cuts(vec2 b){float s=h2(b+.5);return s<.3?vec2(2.,2.):s<.5?vec2(2.,1.):s<.7?vec2(3.,2.):vec2(2.,3.);}
    // the building at p: xy its number, z is p inside it, w 1 when it reaches the roof level
    vec4 lot(vec2 p){vec2 b=floor(p/B),q=p-b*B;gEdge=0.;if(min(min(q.x,q.y),min(B-q.x,B-q.y))<11.)return vec4(0.);vec2 n=cuts(b),L=116./n,l=(q-11.)/L,c=floor(l),f=(l-c)*L;gEdge=min(min(f.x,f.y),min(L.x-f.x,L.y-f.y))-3.;vec2 id=b*4.+c;return vec4(id,step(0.,gEdge),step(.34,h2(id+9.)));}
    // traffic: al along the road, ac across it (0 the middle), line a number for the road
    vec3 traffic(float al,float ac,float line,float px){
      float lane=floor(abs(ac)/3.8),sg=ac<0.?-1.:1.,u=al*sg/34.-uT*(.36+.16*lane)*(1.+.3*h2(vec2(line,lane)))+h2(vec2(line,lane+sg*3.))*9.;
      float x=abs(fract(u)-.5),car=smoothstep(.26,.0,x)*step(.3,h2(vec2(floor(u),line+lane)))*(1.-smoothstep(1.,1.8,abs(fract(abs(ac)/3.8)-.5)*3.8));
      return (sg>0.?vec3(1.,.86,.66):vec3(1.,.17,.11))*mix(car,.15,smoothstep(3.,8.,px))*step(lane,1.5);
    }
    void main(){
      vec3 dir=normalize(vW-uCam);float d=length(vW.xz-uCam.xz);vec2 w=vW.xz+uO.xz;
      vec3 far=skyAt(dir.y)+vec3(1.,.5,.12)*exp(-abs(dir.y)*80.)*.9;float px=length(fwidth(w))*.5;if(d>3600.){gl_FragColor=vec4(far,1.);return;}
      vec3 c;vec4 big=texture2D(uN,w*.00031);
      vec4 r=lot(w);vec2 s=w;float wall=0.;
      #ifdef DEEP
        vec2 par=dir.xz/max(-dir.y,.12)*55.;
        if(r.z*r.w<.5&&d<2200.){s=w+par;vec4 r2=lot(s);if(r2.z*r2.w>.5)wall=1.;r=r2;}
      #endif
      float busy=.35+1.1*smoothstep(.3,.7,big.r); // livelier and quieter quarters
      if(wall>.5){ // the side of a tall block: rows of windows, warmer near the street
        vec2 bb=floor(s/B),L=116./cuts(bb),lo=bb*B+11.+floor((s-bb*B-11.)/L)*L+3.,hi=lo+L-6.,v=s-w;
        vec2 tt=vec2(((v.x>0.?lo.x:hi.x)-w.x)/v.x,((v.y>0.?lo.y:hi.y)-w.y)/v.y);bool ew=tt.x>tt.y;float t=clamp(max(tt.x,tt.y),0.,1.),al=ew?w.y+v.y*t:w.x+v.x*t;
        vec2 g=vec2(al/5.,t*10.),id=floor(g);float fl=h2(vec2(id.y,r.x*3.+r.y)),on=fl>.7?.55:.16,aa=smoothstep(.5,1.4,px/5.);
        on=mix(step(1.-on,h2(id+r.xy*7.))*smoothstep(.1,.25,fract(g.x))*smoothstep(.2,.4,fract(g.y)),on*.6,aa);
        c=vec3(.034,.021,.068)*(ew?1.4:.9)+(h2(r.xy)>.75?vec3(.45,.8,1.):vec3(1.,.62,.28))*on*.34*busy+vec3(.60,.22,.12)*t*t*.30;
      }else if(r.z>.5){ // a roof: plant, a rim that catches the light, and on some a neon outline
        float h=h2(r.xy+3.),k=h2(floor(s/8.)+r.xy),aa=smoothstep(.4,1.2,px/8.),rim=1.-smoothstep(.6+px*.4,1.6+px*.8,gEdge);
        c=vec3(.058,.038,.112)*(.55+.8*h)*(r.w>.5?1.:.62);c*=mix(1.+.4*step(.86,k)-.35*step(k,.16),1.,aa);c+=vec3(.12,.05,.13)*rim*(r.w>.5?1.:.4);
        if(h>.91)c+=(h>.97?vec3(1.,.5,.16):h>.94?vec3(.12,.75,.95):vec3(.95,.18,.58))*rim*.75;
        c+=vec3(1.,.70,.38)*mix(step(.985,h2(floor(s/5.)+r.xy*3.)),.015,smoothstep(.4,1.2,px/5.))*.5;
      }else{ // a street: lamps, and two lines of traffic each way
        vec2 b=floor(s/B),q=s-b*B,e=min(q,B-q);bool ns=e.x<e.y;float ac=ns?(q.x<B*.5?q.x:q.x-B):(q.y<B*.5?q.y:q.y-B),al=ns?s.y:s.x,line=ns?b.x+step(B*.5,q.x):b.y+step(B*.5,q.y)+.5,ave=step(min(e.x,e.y),11.);
        c=mix(vec3(.050,.022,.060),vec3(.27,.105,.060)*busy,ave);
        float lamp=max(0.,1.-length(vec2((fract(al/23.)-.5)*23.,abs(ac)-9.))/6.);c+=vec3(1.,.55,.22)*mix(lamp*lamp,.10,smoothstep(2.,6.,px))*.6*ave*busy;
        c+=traffic(al,ac,line,px)*ave*(.35+.65*busy);
      }
      // a highway over the roofs now and then, cutting across the grid
      {float a=dot(w,vec2(.829,.559)),al=dot(w,vec2(-.559,.829)),n=floor(a/1240.+.5),ac=a-n*1240.+sin(al*.0021+n*2.)*90.,x=abs(ac);if(x<13.){c=vec3(.21,.09,.075)+traffic(al,ac*.8,n*7.+3.,px)*.95;c+=vec3(1.,.55,.25)*smoothstep(10.5,12.,x)*.34;}}
      // dark water winding through, holding a little of the sky
      {float v=abs(big.a-.5),bank=smoothstep(.030,.024,v);vec3 wt=vec3(.034,.018,.088)+vec3(.55,.10,.30)*pow(1.-abs(dir.y),4.);
      #ifdef DEEP
      wt+=vec3(.17,.07,.07)*smoothstep(.5,.8,texture2D(uN,w*vec2(.021,.005)).g);
      #endif
      c=mix(c,wt,bank);c+=vec3(1.,.55,.25)*smoothstep(.0045,.0,abs(v-.030))*.13;}
      // low mist, lit from under by the streets
      vec4 m=texture2D(uN,w*.00042+uT*vec2(.0011,.0006));float mist=smoothstep(.40,.74,m.b*.7+m.r*.3);
      c=mix(c,vec3(.120,.042,.150)+vec3(.13,.045,.03)*m.g,mist*.66);
      c=mix(c,far,clamp(.12+smoothstep(420.,3500.,d)*.88,0.,1.));
      gl_FragColor=vec4(c,1.);
    }`;

  // o: { scene, sun (which way the sunset is), max (how many towers) }
  S.city = function (o) {
    const u = { uCam: { value: new T.Vector3() }, uO: { value: new T.Vector3() }, uT: { value: 0 }, uSun: { value: new T.Vector3(o.sun.x, 0, o.sun.z).normalize() }, uN: { value: noiseTex() }, uTx: { value: signTex() } };
    const D = { derivatives: true }, tMat = new T.ShaderMaterial({ fog: false, uniforms: u, vertexShader: TOWER_V, fragmentShader: TOWER_F, extensions: D });
    const inst = (g, m, n, sizes) => { for (const k in sizes) { const a = new T.InstancedBufferAttribute(new Float32Array(n * sizes[k]), sizes[k]); a.setUsage(T.DynamicDrawUsage); g.setAttribute(k, a); } const q = new T.InstancedMesh(g, m, n); q.count = 0; q.frustumCulled = false; q.instanceMatrix.setUsage(T.DynamicDrawUsage); o.scene.add(q); return q; };
    const kinds = towerGeos().map(g => inst(g, tMat, 48, { seed: 2 }));
    const sg = new T.PlaneGeometry(1, 1), add = { fog: false, transparent: true, depthWrite: false, blending: T.AdditiveBlending };
    const signs = inst(sg, new T.ShaderMaterial({ fog: false, uniforms: u, vertexShader: SIGN_V, fragmentShader: SIGN_F }), 60, { seed: 2 });
    // a light: two crossed strips 1 long (z) with the head at the front
    const cg = new T.BufferGeometry(); cg.setAttribute('position', new T.Float32BufferAttribute([-2.6, 0, -0.5, 2.6, 0, -0.5, 2.6, 0, 0.5, -2.6, 0, 0.5, 0, -2, -0.5, 0, 2, -0.5, 0, 2, 0.5, 0, -2, 0.5], 3)); cg.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1], 2)); cg.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]);
    const cars = inst(cg, new T.ShaderMaterial(Object.assign({ uniforms: u, vertexShader: CAR_V, fragmentShader: CAR_F, side: T.DoubleSide }, add)), 320, { lane: 4, car: 4 });
    const cMat = new T.ShaderMaterial({ fog: false, uniforms: u, vertexShader: CITY_V, fragmentShader: CITY_F, extensions: D, defines: { DEEP: '' } });
    const floor = new T.Mesh(new T.PlaneGeometry(50000, 50000), cMat); floor.rotation.x = -Math.PI / 2; floor.renderOrder = 5; /* after everything solid, so only what shows is worked out */ o.scene.add(floor);
    const m4 = new T.Matrix4(), q = new T.Quaternion(), v = new T.Vector3(), s = new T.Vector3(), up = new T.Vector3(0, 1, 0);
    const setA = (mesh, k, i, vals) => mesh.geometry.attributes[k].array.set(vals, i * vals.length);
    return {
      drop: DROP, kinds, signs, cars, floor,
      // fine: full detail (off on Low): roofs and streets on two levels, signs and air traffic
      quality(fine) { if (fine) cMat.defines.DEEP = ''; else delete cMat.defines.DEEP; cMat.needsUpdate = true; signs.visible = fine; cars.visible = fine; },
      // list: towers as { x, z, w, d, top, id (0..1), face: angle to the track }, already relative to the drawing origin
      place(list) {
        const n = kinds.map(() => 0); let ns = 0, nc = 0;
        for (const t of list) {
          const r = rng((t.id * 4294967295) >>> 0), k = r() * kinds.length | 0, mesh = kinds[k]; const a = r(), b = r(); if (n[k] >= 48) continue;
          m4.compose(v.set(t.x, t.top, t.z), q.identity(), s.set(t.w, 1, t.d)); mesh.setMatrixAt(n[k], m4); setA(mesh, 'seed', n[k]++, [a, b]);
          // a sign on the side that faces the track, standing a little off the glass
          if (r() < 0.55 && ns < 60 && k !== 2 && k !== 5) { const al = Math.abs(Math.sin(t.face)) > Math.abs(Math.cos(t.face)), sx = al ? Math.sign(Math.sin(t.face)) : 0, sz = al ? 0 : Math.sign(Math.cos(t.face)), wd = (al ? t.d : t.w), w = Math.min(22, wd * 0.42), h = w * 4, side = (r() - 0.5) * (wd - w) * 0.6;
            q.setFromAxisAngle(up, Math.atan2(sx, sz)); m4.compose(v.set(t.x + sx * (t.w / 2 + 1.6) + (al ? 0 : side), t.top - (k === 4 ? 270 : k === 0 ? 156 : 60) - h / 2 - r() * 40, t.z + sz * (t.d / 2 + 1.6) + (al ? side : 0)), q, s.set(w, h, 1)); signs.setMatrixAt(ns, m4); setA(signs, 'seed', ns++, [r(), b]); }
          if (r() < 0.6) for (let lv = 0; lv < 2; lv++) { const R = Math.hypot(t.w, t.d) * 0.5 + 12 + r() * 26, y = t.top - 40 - r() * 330, dirn = r() < 0.5 ? 1 : -1, m = 4 + r() * 5 | 0; for (let i = 0; i < m && nc < 320; i++) { setA(cars, 'lane', nc, [t.x, y + r() * 3, t.z, 15 + r() * 11]); setA(cars, 'car', nc++, [r() * 6.283, dirn * (16 + r() * 6) / R, R + (r() - 0.5) * 5, 0]); } }
        }
        kinds.forEach((g, i) => { g.count = n[i]; g.visible = n[i] > 0; g.instanceMatrix.needsUpdate = true; g.geometry.attributes.seed.needsUpdate = true; });
        signs.count = ns; signs.instanceMatrix.needsUpdate = signs.geometry.attributes.seed.needsUpdate = true;
        cars.count = nc; cars.geometry.attributes.lane.needsUpdate = cars.geometry.attributes.car.needsUpdate = true;
        for (let i = 0; i < nc; i++) cars.setMatrixAt(i, m4.identity());
      },
      frame(cam, O, t) { u.uCam.value.copy(cam); u.uO.value.set(O.x, O.y, O.z); u.uT.value = t % 3600; floor.position.set(cam.x, cam.y - DROP + 55, cam.z); }
    };
  };

  // ---------- the glow ----------
  S.bloom = function (renderer) {
    const quad = new T.Mesh(new T.PlaneGeometry(2, 2)), sc = new T.Scene(), cam = new T.Camera(); quad.frustumCulled = false; sc.add(quad);
    const V = 'varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}', M = (f, un, more) => new T.ShaderMaterial(Object.assign({ uniforms: un, vertexShader: V, fragmentShader: f, depthTest: false, depthWrite: false, fog: false }, more));
    const tx = { value: null }, px = { value: new T.Vector2() }, dir = { value: new T.Vector2() }, a = { value: null }, b = { value: null }, k = { value: 1 };
    const pick = M('uniform sampler2D tx;uniform vec2 px;varying vec2 vU;vec3 g(vec2 o){vec3 c=texture2D(tx,vU+o*px).rgb;float m=max(c.r,max(c.g,c.b));return c*smoothstep(.66,1.,m);}void main(){gl_FragColor=vec4((g(vec2(-1.,-1.))+g(vec2(1.,-1.))+g(vec2(-1.,1.))+g(vec2(1.,1.)))*.25,1.);}', { tx, px });
    const half = M('uniform sampler2D tx;uniform vec2 px;varying vec2 vU;void main(){gl_FragColor=(texture2D(tx,vU+vec2(-.5,-.5)*px)+texture2D(tx,vU+vec2(.5,-.5)*px)+texture2D(tx,vU+vec2(-.5,.5)*px)+texture2D(tx,vU+vec2(.5,.5)*px))*.25;}', { tx, px });
    const blur = M('uniform sampler2D tx;uniform vec2 dir;varying vec2 vU;void main(){vec3 c=texture2D(tx,vU).rgb*.227;c+=(texture2D(tx,vU+dir*1.385).rgb+texture2D(tx,vU-dir*1.385).rgb)*.316;c+=(texture2D(tx,vU+dir*3.231).rgb+texture2D(tx,vU-dir*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);}', { tx, dir });
    const mix = M('uniform sampler2D a,b;uniform float k;varying vec2 vU;void main(){gl_FragColor=vec4((texture2D(a,vU).rgb*.34+texture2D(b,vU).rgb*.5)*k,1.);}', { a, b, k }, { transparent: true, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneMinusDstColorFactor, blendDst: T.OneFactor }); // screen: never past white
    const RT = () => new T.WebGLRenderTarget(4, 4, { minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false, stencilBuffer: false, generateMipmaps: false }), A = [RT(), RT()], H = [RT(), RT()];
    let shot = null, W = 0, Hh = 0; const size = new T.Vector2(), org = new T.Vector2();
    const pass = (m, to) => { quad.material = m; renderer.setRenderTarget(to); renderer.render(sc, cam); };
    return {
      strength: k,
      // its shaders, to be made before the first picture: one job each, for the target it really draws into
      warm: () => [[pick, A[0]], [half, H[0]], [blur, A[1]], [mix, null]].map(([m, to]) => () => { quad.material = m; renderer.setRenderTarget(to); renderer.compile(sc, cam); renderer.setRenderTarget(null); }),
      // call straight after the scene has been drawn to the screen
      draw() {
        renderer.getDrawingBufferSize(size); const w = size.x, h = size.y; if (w < 16 || h < 16) return;
        if (w !== W || h !== Hh) { W = w; Hh = h; if (shot) shot.dispose(); shot = new T.DataTexture(null, w, h, T.RGBFormat); shot.minFilter = shot.magFilter = T.LinearFilter; shot.generateMipmaps = false; shot.needsUpdate = true; for (const t of A) t.setSize(Math.ceil(w / 4), Math.ceil(h / 4)); for (const t of H) t.setSize(Math.ceil(w / 12), Math.ceil(h / 12)); }
        const auto = renderer.autoClear, sh = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false;
        renderer.copyFramebufferToTexture(org, shot);
        renderer.autoClear = false;
        tx.value = shot; px.value.set(1 / w, 1 / h); pass(pick, A[0]);
        const soft = (P, n) => { const iw = 1 / P[0].width, ih = 1 / P[0].height; for (let i = 0; i < n; i++) { tx.value = P[0].texture; dir.value.set(iw, 0); pass(blur, P[1]); tx.value = P[1].texture; dir.value.set(0, ih); pass(blur, P[0]); } };
        soft(A, 1); tx.value = A[0].texture; px.value.set(1.5 / A[0].width, 1.5 / A[0].height); pass(half, H[0]); soft(H, 2);
        a.value = A[0].texture; b.value = H[0].texture; pass(mix, null);
        renderer.autoClear = auto; renderer.shadowMap.autoUpdate = sh;
      }
    };
  };
})();
