/* Backrooms Escape: the rooms. Everything you see of Level 0 is built here: the light, the wallpaper, carpet and
   ceiling, the light fittings and the small things on the walls. index.html decides the map and what is solid.

   LIGHT. Every solid thing in the game is drawn with the same light function (BE.LIGHT, used by things.js and entity.js
   too), so they all sit in the same room. For each pixel it adds up:
   - the panel over this cell and the panels of the four cells next door. A wall between them blocks the light, a doorway
     lets through the part of it that really gets through, so light spills over the carpet through every door, and a
     pillar throws a shadow. Panels go out live (`level`), and then their room really is dark;
   - what bounces off the walls (a number per cell, blended toward cells you can walk into);
   - your flashlight, with its hot spot and ring, and on the full setting the shadows it throws;
   - darkening in the corners, worked out from where the walls are.
   The map reaches the shader as two tiny pictures, one texel a cell: tA (r: room light, g: bounce, b: how bright the
   panel itself looks) and tB (r: the four walls, two bits each; g: pillars on its corners; b: damp; a: a missing tile).
   Colours are linear light in here and turned into screen colours at the end (`show`), where the fog comes in too. */
(function () {
'use strict';
const T = window.THREE, BE = window.BE = {};
const lin = (h) => new T.Color(h).convertSRGBToLinear();
BE.lin = lin;
BE.rng = (a) => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const TILE = 2 / 3;                                     // ceiling tiles: six to a cell, and a light fitting is two of them

// ---------- the shared light (GLSL) ----------
BE.U = {
  tA: { value: null }, tB: { value: null }, tNoise: { value: null }, tSh: { value: null },
  uTorP: { value: new T.Vector3() }, uTorD: { value: new T.Vector3(0, 0, -1) }, uTorR: { value: new T.Vector3(1, 0, 0) }, uTor: { value: new T.Vector2() }, uTorM: { value: new T.Matrix4() },
  uEye: { value: new T.Vector3() }, uFog: { value: new T.Vector3() }, uT: { value: 0 }, uDim: { value: 1 },
  // for a look from the shop (locker.js): the flashlight's colour, and a camera filter's tint (dark parts, light parts; w: how much)
  uTorC: { value: new T.Vector3(1, 0.96, 0.86) }, uGL: { value: new T.Vector4(1, 1, 1, 0) }, uGH: { value: new T.Vector3(1, 1, 1) }
};
BE.LIGHT = `
uniform sampler2D tA,tB,tNoise,tSh;
uniform vec3 uTorP,uTorD,uTorR,uEye,uFog;uniform vec2 uTor;uniform mat4 uTorM;uniform float uT,uDim;uniform vec3 uTorC,uGH;uniform vec4 uGL;
const float C=4.,H=3.;
const vec3 LAMP=vec3(1.,.95,.80),BNC=vec3(1.,.88,.58);
#define TORCH uTorC
vec4 cellA(ivec2 c){return texelFetch(tA,clamp(c,ivec2(0),ivec2(GRID-1)),0);}
vec4 cellB(ivec2 c){return texelFetch(tB,clamp(c,ivec2(0),ivec2(GRID-1)),0);}
ivec4 wallsOf(vec4 b){int i=int(b.r*255.+.5);return ivec4(i&3,(i>>2)&3,(i>>4)&3,(i>>6)&3);} // east, west, south, north: 0 open, 1 wall, 2 doorway
float hash(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float below(float e,float w,float x){return 1.-smoothstep(e-w,e+w,x);}
// one panel, its middle at l, on a point p that faces n
float panel(vec3 p,vec3 n,vec2 l){
  vec2 q=clamp(p.xz-l,vec2(-.5,-.25),vec2(.5,.25))*.6;
  vec3 d=vec3(l.x+q.x-p.x,H-.02-p.y,l.y+q.y-p.z);float s=dot(d,d);d*=inversesqrt(s);
  return max(dot(n,d),0.)*max(d.y,0.)/(s+.3);
}
// the panel next door, in direction o: t is what stands between, k the pillars at the two ends of that side, s what is on
// the other three sides of this cell (one side of o, the other, opposite). A panel only lights the cells round its own, so
// where a side is open its light fades out before the edge of the last one, or the floor would show the grid
float next(vec3 p,vec3 n,vec2 m,vec2 o,int t,bvec2 k,float lv,ivec3 g){
  if(t==1||lv<.004)return 0.;
  float e=panel(p,n,m+o*C)*lv;if(e<.0004)return 0.;
  vec2 r=p.xz-m;float a=dot(r,o),s=clamp((2.-a)/(4.-a),0.,1.),w=.03+.3*s,la=dot(r,vec2(-o.y,o.x));
  if(g.z==0)e*=smoothstep(-2.,-.6,a);if((la>0.?g.x:g.y)==0)e*=mix(1.,smoothstep(0.,1.4,a),smoothstep(.7,2.,abs(la)));
  float x=dot(mix(r,o*C,s),vec2(-o.y,o.x)),y=mix(p.y,H,s);
  if(t==2)return e*below(.74,w,abs(x))*below(2.24,w*.6,y);
  if(k.x)e*=below(1.6,w,x);if(k.y)e*=below(1.6,w,-x);
  return e;
}
#ifdef SHADOWS
float torchShade(vec3 p,vec3 n){
  vec4 q=uTorM*vec4(p+n*.02,1.);vec3 s=q.xyz/q.w*.5+.5;if(q.w<=0.||s.x<0.||s.y<0.||s.x>1.||s.y>1.)return 1.;
  float z=s.z-.0012/q.w,a=0.;vec2 o=vec2(1.1/1024.);float r=hash(gl_FragCoord.xy)*6.283;vec2 u=vec2(cos(r),sin(r))*o,v=vec2(-u.y,u.x);
  a+=step(z,texture2D(tSh,s.xy+u).r);a+=step(z,texture2D(tSh,s.xy-u).r);a+=step(z,texture2D(tSh,s.xy+v*1.9).r);a+=step(z,texture2D(tSh,s.xy-v*1.9).r);a+=step(z,texture2D(tSh,s.xy+(u+v)*2.2).r);a+=step(z,texture2D(tSh,s.xy-(u+v)*2.2).r);return a/6.;
}
#endif
// the beam: a hot middle, an even disc, the reflector's ring at the edge and a little spill
float beam(vec3 p,out vec3 l,out float d){
  l=uTorP-p;d=length(l);l/=max(d,.001);float c=dot(-l,uTorD);if(c<.05)return 0.;
  float r=sqrt(max(1.-c*c,0.))/c/.5;
  float b=exp(-r*r*7.)*1.15+below(.86,.12,r)*.46+exp(-pow((r-.8)*13.,2.))*.13+exp(-r*1.5)*.05;
  float w=clamp(1.-pow(d/24.,4.),0.,1.);return b*w*w/(d+.35);
}
// dif: light to multiply the colour by; spe: highlights to add. rough: 0 mirror to 1 matt
void lightAt(vec3 p,vec3 n,vec3 v,float rough,out vec3 dif,out vec3 spe){
  ivec2 c=ivec2(floor((p.xz+n.xz*.03)/C));vec2 m=(vec2(c)+.5)*C,r=p.xz-m;
  vec4 a=cellA(c),b=cellB(c);ivec4 w=wallsOf(b);int k=int(b.g*255.+.5);
  vec4 e0=cellA(c+ivec2(1,0)),e1=cellA(c+ivec2(-1,0)),e2=cellA(c+ivec2(0,1)),e3=cellA(c+ivec2(0,-1));
  float L=panel(p,n,m)*a.r;
  L+=next(p,n,m,vec2(1.,0.),w.x,bvec2((k&1)!=0,(k&4)!=0),e0.r,w.zwy)+next(p,n,m,vec2(-1.,0.),w.y,bvec2((k&8)!=0,(k&2)!=0),e1.r,w.wzx);
  L+=next(p,n,m,vec2(0.,1.),w.z,bvec2((k&2)!=0,(k&1)!=0),e2.r,w.yxw)+next(p,n,m,vec2(0.,-1.),w.w,bvec2((k&4)!=0,(k&8)!=0),e3.r,w.xyz);
  int wx=r.x>0.?w.x:w.y,wz=r.y>0.?w.z:w.w;
  if(wx==0||wz==0){ // and the one across the nearest corner, if you can see to it round either side
    ivec2 q=ivec2(r.x>0.?1:-1,r.y>0.?1:-1);float lv=cellA(c+q).r;
    if(lv>.004){ivec4 h=wallsOf(cellB(c+ivec2(q.x,0))),j=wallsOf(cellB(c+ivec2(0,q.y)));int pb=q.x>0?(q.y>0?1:4):(q.y>0?2:8);
      if((wx==0&&(q.y>0?h.z:h.w)==0)||(wz==0&&(q.x>0?j.x:j.y)==0)){vec2 f=smoothstep(0.,1.4,abs(r));L+=panel(p,n,m+vec2(q)*C)*lv*f.x*f.y*((k&pb)!=0?.3:1.);}}}
  float g=a.g;vec2 t=smoothstep(0.,1.,min(abs(r)*.5,1.))*.5;
  if(wx!=1)g=mix(g,r.x>0.?e0.g:e1.g,t.x*(wx==2?below(.75,.5,abs(r.y)):1.));
  if(wz!=1)g=mix(g,r.y>0.?e2.g:e3.g,t.y*(wz==2?below(.75,.5,abs(r.x)):1.));
  dif=LAMP*L*LAMPK+BNC*g*(BNCK-n.y*.06*BNCK);dif*=uDim;spe=vec3(0.);
  // the panel overhead, mirrored in anything shiny
  vec3 f=reflect(-v,n);float fr=.04+.96*pow(1.-max(dot(n,v),0.),5.);
  if(rough<.75&&f.y>.05&&p.y<H-.1){float d=(H-p.y)/f.y;vec2 h=p.xz+f.xz*d;ivec2 hc=ivec2(floor(h/C));ivec2 o=hc-c;int ty=o==ivec2(0)?0:o==ivec2(1,0)?w.x:o==ivec2(-1,0)?w.y:o==ivec2(0,1)?w.z:o==ivec2(0,-1)?w.w:1;
    if(ty!=1){vec2 q=max(abs(h-(vec2(hc)+.5)*C)-vec2(.66,.33),0.);float s=.04+rough*rough*d*1.1;spe+=LAMP*cellA(hc).b*fr*(1.-rough)*3.2*exp(-dot(q,q)/(s*s))/(1.+s*s*5.);}}
  if(uTor.x>0.){vec3 l;float d;float q=beam(p,l,d)*uTor.x;if(q>.0005){
    #ifdef SHADOWS
    q*=torchShade(p,n);
    #endif
    dif+=TORCH*q*max(dot(n,l),0.);vec3 h=normalize(l+v);float s=2./max(pow(rough,4.),.0008);
    spe+=TORCH*q*max(dot(n,l),0.)*pow(max(dot(n,h),0.),s)*(s+2.)*.055*(.04+.5*pow(1.-max(dot(h,v),0.),5.));}}
}
// how closed in a point is: near the floor, the ceiling and the walls round this cell
float corner(vec3 p,vec3 n){
  ivec2 c=ivec2(floor((p.xz+n.xz*.03)/C));vec2 r=p.xz-(vec2(c)+.5)*C;vec4 b=cellB(c);ivec4 w=wallsOf(b);int k=int(b.g*255.+.5);
  vec4 d=vec4(1.88-r.x,1.88+r.x,1.88-r.y,1.88+r.y);vec4 q=exp(-max(d,0.)*3.4);
  bvec4 on=bvec4(w.x==1||(w.x==2&&abs(r.y)>.75),w.y==1||(w.y==2&&abs(r.y)>.75),w.z==1||(w.z==2&&abs(r.x)>.75),w.w==1||(w.w==2&&abs(r.x)>.75));
  float a=1.;
  if(abs(n.x)<.7){if(on.x)a*=1.-.42*q.x;if(on.y)a*=1.-.42*q.y;}
  if(abs(n.z)<.7){if(on.z)a*=1.-.42*q.z;if(on.w)a*=1.-.42*q.w;}
  if(n.y<.7)a*=1.-.45*exp(-p.y*4.5);if(n.y>-.7)a*=1.-.38*exp(-(H-p.y)*4.);
  if(k!=0&&abs(n.y)>.7){vec2 s=sign(r);int bit=s.x>0.?(s.y>0.?1:4):(s.y>0.?2:8);if((k&bit)!=0){vec2 z=max(abs(r)-1.6,-9.);float o=length(max(-z,0.));a*=1.-.5*exp(-o*3.6);}}
  return a;
}
vec3 tone(vec3 c){c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(1./2.2));}
// a camera filter changes the colour and never how bright it is
vec3 grade(vec3 c){float l=dot(c,vec3(.299,.587,.114));return mix(c,l*mix(uGL.rgb,uGH,smoothstep(.1,.8,l)),uGL.w);}
vec3 show(vec3 c,vec3 p){float d=-(viewMatrix*vec4(p,1.)).z;return grade(mix(tone(c),uFog,smoothstep(3.5,29.,d)));}
`;
const VERT = `invariant gl_Position;varying vec3 vP,vN;
#ifdef PLAIN
attribute vec3 aM;varying vec3 vC,vM;
#endif
void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vN=mat3(modelMatrix)*normal;
#ifdef PLAIN
vC=color;vM=aM;
#endif
gl_Position=projectionMatrix*viewMatrix*w;}`;
const HEAD = 'varying vec3 vP,vN;\n';
BE.defs = (o) => Object.assign({ GRID: BE.GRID, LAMPK: '5.6', BNCK: '.34' }, BE.fine ? { FINE: 1 } : {}, BE.shadows ? { SHADOWS: 1 } : {}, o || {});
const sheets = [], made = [];                                        // every material that follows the graphics setting
BE.mat = function (frag, o) {
  o = o || {};
  const m = new T.ShaderMaterial(Object.assign({ vertexShader: o.vert || VERT, fragmentShader: BE.LIGHT + frag, uniforms: Object.assign({}, BE.U, o.u || {}), defines: BE.defs(o.d) }, o.more || {}));
  m.userData.d = o.d; made.push(m); return m;
};
BE.setTier = function (fine, shadows) {
  if (BE.fine === fine && BE.shadows === shadows) return;
  BE.fine = fine; BE.shadows = shadows;
  for (const m of made) { m.defines = BE.defs(m.userData.d); m.needsUpdate = true; }
  for (const [t, a] of sheets) { t.anisotropy = fine ? a : 1; t.needsUpdate = true; } // sharp at a slant costs a weak chip dearly
};

// ---------- small things in plain colours: a Kit of parts -> one geometry (colour, and rough / metal / glow per point) ----------
function Kit() { this.p = []; this.n = []; this.c = []; this.m = []; }
BE.Kit = Kit;
const _v = new T.Vector3(), _n = new T.Vector3(), _q = new T.Quaternion(), _e = new T.Euler(), _m4 = new T.Matrix4(), _m3 = new T.Matrix3(), _one = new T.Vector3(1, 1, 1);
Kit.prototype.add = function (g, o) { // o: c colour, m [rough, metal, glow], at, r, s, paint(x, y, z, nx, ny, nz) -> colour hex or null
  const h = g.index ? g.toNonIndexed() : g, P = h.attributes.position.array, Q = h.attributes.normal.array;
  _e.set(...(o.r || [0, 0, 0])); _q.setFromEuler(_e); _v.set(...(o.at || [0, 0, 0])); _m4.compose(_v, _q, o.s ? _n.set(...o.s) : _one); _m3.getNormalMatrix(_m4);
  const base = lin(o.c === undefined ? 0xffffff : o.c), m = o.m || [0.7, 0, 0];
  for (let i = 0; i < P.length; i += 3) {
    let col = base; if (o.paint) { const c = o.paint(P[i], P[i + 1], P[i + 2], Q[i], Q[i + 1], Q[i + 2]); if (c !== null && c !== undefined) col = lin(c); }
    _v.set(P[i], P[i + 1], P[i + 2]).applyMatrix4(_m4); _n.set(Q[i], Q[i + 1], Q[i + 2]).applyMatrix3(_m3).normalize();
    this.p.push(_v.x, _v.y, _v.z); this.n.push(_n.x, _n.y, _n.z); this.c.push(col.r, col.g, col.b); this.m.push(m[0], m[1], m[2]);
  }
  return this;
};
Kit.prototype.box = function (w, h, d, o) { // b: how much is cut off the edges
  const b = (o && o.b) || 0;
  if (!b) return this.add(new T.BoxGeometry(w, h, d), o || {});
  const x = w / 2, y = h / 2, z = d / 2, X = x - b, Y = y - b, Z = z - b, p = [], n = [];
  const face = (V, N) => { const [a, b1, c] = V, ux = b1[0] - a[0], uy = b1[1] - a[1], uz = b1[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2], f = (uy * vz - uz * vy) * N[0] + (uz * vx - ux * vz) * N[1] + (ux * vy - uy * vx) * N[2]; const L = Math.hypot(...N), W = f < 0 ? V.slice().reverse() : V; for (let i = 1; i < W.length - 1; i++) for (const q of [W[0], W[i], W[i + 1]]) { p.push(...q); n.push(N[0] / L, N[1] / L, N[2] / L); } };
  for (const s of [-1, 1]) {
    face([[s * x, -Y, -Z], [s * x, Y, -Z], [s * x, Y, Z], [s * x, -Y, Z]], [s, 0, 0]); face([[-X, s * y, -Z], [X, s * y, -Z], [X, s * y, Z], [-X, s * y, Z]], [0, s, 0]); face([[-X, -Y, s * z], [X, -Y, s * z], [X, Y, s * z], [-X, Y, s * z]], [0, 0, s]);
    for (const t of [-1, 1]) {
      face([[s * x, t * Y, -Z], [s * X, t * y, -Z], [s * X, t * y, Z], [s * x, t * Y, Z]], [s, t, 0]); face([[s * x, -Y, t * Z], [s * X, -Y, t * z], [s * X, Y, t * z], [s * x, Y, t * Z]], [s, 0, t]); face([[-X, s * y, t * Z], [-X, s * Y, t * z], [X, s * Y, t * z], [X, s * y, t * Z]], [0, s, t]);
      for (const u of [-1, 1]) face([[s * x, t * Y, u * Z], [s * X, t * y, u * Z], [s * X, t * Y, u * z]], [s, t, u]);
    }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); return this.add(g, o || {});
};
Kit.prototype.turn = function (pts, n, o) { // pts: [radius, height] up the outside; smooth round, crisp along
  const p = [], nn = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [r0, y0] = pts[i], [r1, y1] = pts[i + 1], dr = r1 - r0, dy = y1 - y0, L = Math.hypot(dr, dy) || 1, nr = dy / L, ny = -dr / L;
    for (let k = 0; k < n; k++) {
      const a = k / n * 6.28318, b = (k + 1) / n * 6.28318, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
      const A = [r0 * ca, y0, r0 * sa], B = [r0 * cb, y0, r0 * sb], C1 = [r1 * cb, y1, r1 * sb], D = [r1 * ca, y1, r1 * sa], NA = [nr * ca, ny, nr * sa], NB = [nr * cb, ny, nr * sb];
      if (r0 > 1e-5) { p.push(...A, ...C1, ...B); nn.push(...NA, ...NB, ...NB); } if (r1 > 1e-5) { p.push(...A, ...D, ...C1); nn.push(...NA, ...NA, ...NB); }
    }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nn, 3)); return this.add(g, o || {});
};
Kit.prototype.tube = function (pts, r, n, o) { const c = new T.CatmullRomCurve3(pts.map((q) => new T.Vector3(...q))); return this.add(new T.TubeGeometry(c, (o && o.seg) || pts.length * 4, r, n, false), o || {}); };
Kit.prototype.stamp = function (k, x, y, z, yaw) { // another Kit, turned about y and put down
  const c = Math.cos(yaw), s = Math.sin(yaw), P = k.p, Q = k.n;
  for (let i = 0; i < P.length; i += 3) {
    this.p.push(x + P[i] * c + P[i + 2] * s, y + P[i + 1], z - P[i] * s + P[i + 2] * c); this.n.push(Q[i] * c + Q[i + 2] * s, Q[i + 1], -Q[i] * s + Q[i + 2] * c);
    this.c.push(k.c[i], k.c[i + 1], k.c[i + 2]); this.m.push(k.m[i], k.m[i + 1], k.m[i + 2]);
  }
};
Kit.prototype.geo = function () {
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.setAttribute('aM', new T.Float32BufferAttribute(this.m, 3)); g.computeBoundingSphere(); return g;
};
Kit.prototype.split = function (size) { // the same, in squares `size` metres wide, so what is behind you isn't drawn
  const sq = new Map(), P = this.p; for (let i = 0; i < P.length; i += 9) { const k = Math.floor(P[i] / size) * 64 + Math.floor(P[i + 2] / size); let l = sq.get(k); if (!l) sq.set(k, l = []); l.push(i); }
  return [...sq.values()].map((l) => { const g = new T.BufferGeometry(); for (const [n, A] of [['position', P], ['normal', this.n], ['color', this.c], ['aM', this.m]]) { const O = new Float32Array(l.length * 9); for (let j = 0, q = 0; j < l.length; j++) for (let i = l[j], e = i + 9; i < e; i++) O[q++] = A[i]; g.setAttribute(n, new T.BufferAttribute(O, 3)); } g.computeBoundingSphere(); return g; });
};
BE.plain = (o) => BE.mat(HEAD + `varying vec3 vC,vM;
#ifdef TAG
uniform sampler2D tTag;uniform mat4 uTagM;uniform vec2 uTagS;
#endif
uniform float uGlow;
void main(){vec3 n=normalize(vN),v=normalize(uEye-vP),d,s,c=vC;float r=vM.x;
#ifdef TAG
vec3 q=(uTagM*vec4(vP,1.)).xyz;vec2 u=q.xz/uTagS+.5;if(q.y>TAGY&&u.x>0.&&u.y>0.&&u.x<1.&&u.y<1.){vec3 t=texture2D(tTag,vec2(u.x,1.-u.y)).rgb;c=t*t;r=.8;}
#endif
lightAt(vP,n,v,r,d,s);float a=ROOM>0?corner(vP,n):1.;
gl_FragColor=vec4(show(c*d*a*(1.-vM.y*.6)+s*mix(vec3(1.),c*6.,vM.y)*a+vC*vM.z*uGlow,vP),1.);}`, { d: Object.assign({ PLAIN: 1, ROOM: 0 }, o && o.d), u: Object.assign({ uGlow: { value: 1 } }, o && o.u), more: Object.assign({ vertexColors: true }, o && o.more) });

// ---------- pictures: drawn once, colour and relief side by side ----------
function sheet(size, draw, anis) { // draw(colour ctx, height ctx) -> { map, nr }: nr holds the slope (r, g), roughness (b), height (a)
  const mk = () => { const c = document.createElement('canvas'); c.width = c.height = size; return c.getContext('2d', { willReadFrequently: true }); }, g = mk(), h = mk();
  h.fillStyle = 'rgb(128,128,180)'; h.fillRect(0, 0, size, size);
  const k = draw(g, h, size) || 2;
  const I = h.getImageData(0, 0, size, size).data, O = new Uint8Array(size * size * 4), w = size - 1;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = (y * size + x) * 4, l = I[(y * size + ((x - 1) & w)) * 4], r = I[(y * size + ((x + 1) & w)) * 4], u = I[(((y - 1) & w) * size + x) * 4], d = I[(((y + 1) & w) * size + x) * 4];
    const o = ((size - 1 - y) * size + x) * 4; O[o] = Math.max(0, Math.min(255, 128 + (l - r) * k)); O[o + 1] = Math.max(0, Math.min(255, 128 + (d - u) * k)); O[o + 2] = I[i + 2]; O[o + 3] = I[i];
  }
  const map = new T.CanvasTexture(g.canvas), nr = new T.DataTexture(O, size, size, T.RGBAFormat);
  for (const t of [map, nr]) { t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = anis; t.needsUpdate = true; sheets.push([t, anis]); }
  return { map, nr };
}
function noiseTex() { // four different cloudy patterns that repeat
  const S = 128, O = new Uint8Array(S * S * 4), r = BE.rng(5);
  for (let c = 0; c < 4; c++) {
    const F = new Float32Array(S * S);
    for (let o = 0, f = c === 3 ? 3 : 4, a = 0.5; o < 5; o++, f *= 2, a *= c === 3 ? 0.35 : 0.55) {
      const L = new Float32Array(f * f); for (let i = 0; i < L.length; i++) L[i] = r();
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
        const fx = x / S * f, fy = y / S * f, x0 = fx | 0, y0 = fy | 0, tx = fx - x0, ty = fy - y0, sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty), x1 = (x0 + 1) % f, y1 = (y0 + 1) % f;
        F[y * S + x] += a * ((L[y0 * f + x0] * (1 - sx) + L[y0 * f + x1] * sx) * (1 - sy) + (L[y1 * f + x0] * (1 - sx) + L[y1 * f + x1] * sx) * sy);
      }
    }
    let lo = 9, hi = -9; for (const v of F) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
    for (let i = 0; i < F.length; i++) O[i * 4 + c] = (F[i] - lo) / (hi - lo) * 255;
  }
  const t = new T.DataTexture(O, S, S, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
function specks(g, S, n, r, dark, light, z) { for (let i = 0; i < n; i++) { g.fillStyle = r() < 0.5 ? `rgba(40,30,5,${r() * dark})` : `rgba(255,248,215,${r() * light})`; g.fillRect(r() * S | 0, r() * S | 0, 1 + (r() * z | 0), 1 + (r() * z | 0)); } }
// wallpaper, 2 m wide and 3 m tall: broad and narrow stripes, a stack of small folded leaves pressed into every other
// one, and a seam between the strips every half metre
function paper(g, h, S) {
  const r = BE.rng(7), q = S / 4;
  g.fillStyle = '#c8b978'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 4; i++) {
    const x = i * q;
    g.fillStyle = 'rgba(255,246,205,.17)'; g.fillRect(x + q * 0.09, 0, q * 0.36, S); g.fillStyle = 'rgba(105,82,12,.13)'; g.fillRect(x + q * 0.55, 0, q * 0.36, S);
    for (const t of [0.07, 0.46, 0.53, 0.92]) { g.fillStyle = 'rgba(112,86,14,.34)'; g.fillRect(x + q * t, 0, S / 380, S); h.fillStyle = 'rgb(108,108,180)'; h.fillRect(x + q * t, 0, S / 380, S); }
    h.fillStyle = 'rgb(134,134,165)'; h.fillRect(x + q * 0.09, 0, q * 0.36, S);
    for (const [cx, w, a] of [[0.27, 0.095, 0.26], [0.73, 0.055, 0.2]]) for (let k = 0; k < 40; k++) { // the leaves (canvas y runs down 3 m, x across 2 m)
      const y = (k + (cx > 0.5 ? 0.5 : 0)) * S / 40, X = x + q * cx, W = q * w, hh = S / 40;
      for (const s of [-1, 1]) for (const [ctx, st] of [[g, `rgba(118,90,14,${a})`], [h, 'rgb(160,160,150)']]) { ctx.fillStyle = st; ctx.beginPath(); ctx.moveTo(X + s * W * 0.06, y + hh * 0.86); ctx.quadraticCurveTo(X + s * W * 1.1, y + hh * 0.62, X + s * W, y + hh * 0.08); ctx.quadraticCurveTo(X + s * W * 0.2, y + hh * 0.3, X + s * W * 0.06, y + hh * 0.86); ctx.fill(); }
      g.fillStyle = `rgba(255,246,200,${a * 0.5})`; g.fillRect(X - S / 900, y + hh * 0.1, S / 450, hh * 0.5);
    }
  }
  for (let i = 0; i < 260; i++) { // fibres in the paper
    g.strokeStyle = r() < 0.5 ? 'rgba(90,70,14,.10)' : 'rgba(255,248,210,.12)'; g.lineWidth = 1; const x = r() * S, y = r() * S, a = r() * 6.3, l = 6 + r() * 26; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l * 0.7); g.stroke();
  }
  specks(g, S, 26000, r, 0.10, 0.09, 2);
  for (let i = 0; i < 9000; i++) { const v = 118 + r() * 20 | 0; h.fillStyle = `rgba(${v},${v},180,.5)`; h.fillRect(r() * S | 0, r() * S | 0, 2, 2); }
  for (let i = 0; i < 4; i++) { const x = (i * q + S - 1) % S; g.fillStyle = 'rgba(70,52,8,.5)'; g.fillRect(x, 0, 2, S); g.fillStyle = 'rgba(255,248,215,.28)'; g.fillRect((x + 2) % S, 0, 1.5, S); h.fillStyle = 'rgb(70,70,200)'; h.fillRect(x, 0, 2, S); }
  return 1.1;
}
// carpet, 2 m square: cut pile, thousands of tufts each lit from one side
function carpet(g, h, S) {
  const r = BE.rng(11); g.fillStyle = '#7f6f45'; g.fillRect(0, 0, S, S); h.fillStyle = 'rgb(70,70,240)'; h.fillRect(0, 0, S, S);
  const P = ['#8f7d4d', '#887647', '#978553', '#7f6e41', '#9f8d5b', '#77673c'];
  for (let i = 0; i < 36000; i++) {
    const x = r() * S, y = r() * S, w = S / 1024 * (2.2 + r() * 2), v = 90 + r() * 120 | 0, a = r() * 3.14, dx = Math.cos(a) * w * 0.7, dy = Math.sin(a) * w * 0.7;
    g.fillStyle = P[r() * 6 | 0]; g.beginPath(); g.ellipse(x, y, w * 1.25, w * 0.85, a, 0, 7); g.fill();
    h.fillStyle = `rgb(${v},${v},240)`; h.beginPath(); h.ellipse(x, y, w * 1.25, w * 0.85, a, 0, 7); h.fill();
    if (i & 1) { g.fillStyle = 'rgba(255,240,190,.13)'; g.fillRect(x + dx, y + dy, 1.6, 1.6); }
  }
  specks(g, S, 9000, r, 0.25, 0.12, 2);
  return 0.85;
}
// ceiling, four tiles of 67 cm: mineral board with pinholes and worm tracks, in a white metal grid
function board(g, h, S) {
  const r = BE.rng(23), q = S / 2, b = S * 0.0095; g.fillStyle = '#d8cfae'; g.fillRect(0, 0, S, S); h.fillStyle = 'rgb(150,150,235)'; h.fillRect(0, 0, S, S);
  specks(g, S, 16000, r, 0.10, 0.12, 2);
  for (let i = 0; i < 5200; i++) { const x = r() * S, y = r() * S, w = 0.8 + r() * 1.5; g.fillStyle = `rgba(66,54,24,${0.35 + r() * 0.4})`; g.beginPath(); g.arc(x, y, w, 0, 7); g.fill(); h.fillStyle = 'rgb(84,84,240)'; h.beginPath(); h.arc(x, y, w, 0, 7); h.fill(); }
  for (let i = 0; i < 620; i++) { // worm tracks
    let x = r() * S, y = r() * S, a = r() * 6.3; const n = 2 + r() * 6, w = 1.2 + r() * 2.2;
    for (const [c, st] of [[g, `rgba(74,60,28,${0.3 + r() * 0.3})`], [h, 'rgb(74,74,240)']]) { c.strokeStyle = st; c.lineWidth = w; c.lineCap = 'round'; }
    g.beginPath(); h.beginPath(); g.moveTo(x, y); h.moveTo(x, y); for (let k = 0; k < n; k++) { a += (r() - 0.5) * 1.6; x += Math.cos(a) * 5; y += Math.sin(a) * 5; g.lineTo(x, y); h.lineTo(x, y); } g.stroke(); h.stroke();
  }
  for (let i = 0; i <= 2; i++) for (const v of [0, 1]) { // the grid stands a little below the boards
    const bar = (c, st, o, w) => { c.fillStyle = st; if (v) c.fillRect(0, i * q + o, S, w); else c.fillRect(i * q + o, 0, w, S); };
    bar(g, 'rgba(50,38,12,.55)', -b * 1.7, b * 3.4); bar(h, 'rgb(96,96,235)', -b * 1.7, b * 3.4); bar(g, '#cfc7ab', -b, b * 2); bar(h, 'rgb(205,205,110)', -b, b * 2); bar(g, 'rgba(90,76,40,.25)', b * 0.55, b * 0.45);
  }
  return 1.6;
}

// ---------- the surfaces ----------
const SURF = {
wall: HEAD + `uniform sampler2D tM,tR;
void main(){vec3 p=vP,n=normalize(vN),v=normalize(uEye-p);bool zx=abs(n.x)>.5;float u=zx?p.z:p.x,pl=zx?p.x:p.z,y=p.y,id=floor(pl/2.+.5)*7.+(n.x+n.z>0.?3.:0.)+(zx?31.:0.);
vec2 uv=vec2(u*.5,y/3.);vec3 c=texture2D(tM,uv).rgb;c*=c;vec4 r=texture2D(tR,uv);
vec4 q=texture2D(tNoise,vec2(u*.105+id*.37,y*.11+id*.13)),w=texture2D(tNoise,vec2(u*.52+id*.21,y*.045+id*.71));
vec4 b=cellB(ivec2(floor((p.xz+n.xz*.3)/C)));float damp=b.b;
c*=mix(.86,1.1,q.r);
float run=smoothstep(.56,.82,w.g+(y-3.)*.10+damp*.16)*smoothstep(.35,.75,q.g+.1); // water has run down from the ceiling
c=mix(c,c*vec3(.50,.40,.22),run*.75);float edge=smoothstep(.0,.35,run)*(1.-smoothstep(.35,.8,run));c*=1.-edge*.18;
float low=smoothstep(.75,.0,y-.35*q.b-damp*.5);c*=1.-low*vec3(.30,.36,.46);float mold=smoothstep(.62,.98,q.a*.8+texture2D(tNoise,vec2(u*.31,y*.36+id*.3)).b*.35+damp*.3-y*.45);c=mix(c,vec3(.030,.032,.018),mold*.62);
float ro=r.b,st=floor(u*2.),sx=fract(u*2.),h=hash(vec2(st+id*17.,id+3.));vec3 nn=vec3(r.rg*2.-1.,0.);
if(h>.88){float k=hash(vec2(st,id+9.)),s=h>.94?sx:1.-sx,z=.34+k*.5; // here the paper has let go at the top and curls down: plaster behind it
  float e=(3.-y)-(.25+k*1.0)*(1.-pow(min(s/z,1.),.8))+(q.b-.5)*.30+(texture2D(tNoise,vec2(u*1.9,y*1.7)).g-.5)*.16;
  if(s<z){if(e<0.){vec3 pa=vec3(.47,.44,.35)*(.72+.45*q.g);pa=mix(pa,vec3(.16,.12,.06),smoothstep(.5,.85,w.r)*.6);c=pa*(1.-.72*exp(e*17.));nn*=.2;ro=.95;}
  else if(e<.085){float t2=e/.085;c=vec3(.50,.45,.31)*(.55+.8*sin(t2*2.7+.35));nn=vec3(0.,(t2-.45)*2.2,0.);ro=.8;}
  else c*=1.-.45*exp(-(e-.085)*22.);}}
#ifdef FINE
vec3 t=zx?vec3(0.,0.,1.):vec3(1.,0.,0.);n=normalize(n+(t*nn.x+vec3(0.,1.,0.)*nn.y)*.62);
#endif
vec3 d,s;lightAt(p,n,v,clamp(ro*.95-damp*.12-run*.2,.3,1.),d,s);float a=corner(p,normalize(vN));gl_FragColor=vec4(show(c*d*a*1.12+s*a*.5,p),1.);}`,
floor: HEAD + `uniform sampler2D tM,tR;
void main(){vec3 p=vP,n=vec3(0.,1.,0.),v=normalize(uEye-p);vec2 uv=p.xz*.5;vec3 c=texture2D(tM,uv).rgb;c*=c;vec4 r=texture2D(tR,uv);
vec4 q=texture2D(tNoise,p.xz*.061),w=texture2D(tNoise,p.zx*.19+.3);float damp=0.;{vec2 g=p.xz/C-.5;ivec2 i=ivec2(floor(g));vec2 f=fract(g);damp=mix(mix(cellB(i).b,cellB(i+ivec2(1,0)).b,f.x),mix(cellB(i+ivec2(0,1)).b,cellB(i+1).b,f.x),f.y);}
c*=mix(.62,.92,q.r)*mix(.9,1.06,w.g);
float sp=smoothstep(.66,.84,w.b*.65+q.g*.45);c=mix(c,c*vec3(.55,.46,.34),sp*.6); // old spills
float wet=smoothstep(.70,.86,q.a*.72+w.r*.22+damp*.34);c*=1.-wet*vec3(.58,.60,.64);float sh=wet*smoothstep(.62,.30,r.a);
#ifdef FINE
n=normalize(vec3((r.r*2.-1.)*(1.-wet*.75)*.55,1.,-(r.g*2.-1.)*(1.-wet*.75)*.55));
#endif
float ln=abs(fract(p.x/3.667+.31)-.5);c*=1.-.28*smoothstep(.0022,.0008,abs(ln-.499)); // where two widths of carpet meet
vec3 d,s;lightAt(p,n,v,mix(1.,.2+.25*r.a,wet),d,s);float a=corner(p,vec3(0.,1.,0.));gl_FragColor=vec4(show(c*d*a*(.72+.42*r.a)+s*a*sh*1.6,p),1.);}`,
ceil: HEAD + `uniform sampler2D tM,tR;
void main(){vec3 p=vP,n=vec3(0.,-1.,0.),v=normalize(uEye-p);vec2 g=vec2(p.x,p.z+1./3.)*1.5,id=floor(g),f=fract(g);vec2 uv=g*.5;
ivec2 ce=ivec2(floor(p.xz/C));vec4 b=cellB(ce);vec3 c,d,s;float a=corner(p,n);
int ms=int(b.a*255.+.5);ivec2 lo=ivec2(id)-ce*6;
if(ms>0&&lo.x+lo.y*6+1==ms&&max(abs(f.x-.5),abs(f.y-.5))<.478){ // a tile has come down: look up into the dark above
  vec3 e=-v;vec2 z=(f-.5)*.6667;float up=.62/max(e.y,.05);vec2 k=z+e.xz*up;float si=.026/max(e.y,.05);vec2 rim=abs(z+e.xz*si);
  if(max(rim.x,rim.y)>.319){c=vec3(.46,.42,.31);lightAt(p,vec3(0.,-1.,0.),v,1.,d,s);d*=.55;}
  else{vec3 o=vec3(p.xz-z+k,0.);vec4 q=texture2D(tNoise,o.xy*.4);c=vec3(.10,.09,.075)*(.5+q.r);float pi=abs(fract(o.x*.9+.2)-.5);c=mix(c,vec3(.17,.12,.07)*(.4+1.2*smoothstep(.12,.0,pi)),step(pi,.12));vec3 l;float D;d=TORCH*beam(vec3(o.x,H+.6,o.y),l,D)*uTor.x*max(l.y*-1.,0.)+BNC*cellA(ce).g*.02;}
  gl_FragColor=vec4(show(c*d,p),1.);return;}
c=texture2D(tM,uv).rgb;c*=c;vec4 r=texture2D(tR,uv);float h=hash(id+3.7),h2=hash(id*1.7+91.);
c*=.86+.2*h;vec4 q=texture2D(tNoise,g*.13+h2);vec2 z=f-.5-(vec2(h2,fract(h2*7.))-.5)*.5;
if(h>.88){float o=length(z)*(1.+(q.g-.5)*2.6+(texture2D(tNoise,g*.31+h2).b-.5)*.8),rd=.18+.3*h2,k=below(rd,.03,o);c=mix(c,c*vec3(.74,.60,.38),k*.7*smoothstep(-.1,rd,o));c*=1.-.34*exp(-pow((o-rd)*(17.+9.*q.b),2.));} // a brown ring where it has leaked
c*=mix(vec3(1.),vec3(.8,.72,.5),smoothstep(.55,.85,q.r)*.5);
#ifdef FINE
n=normalize(vec3((r.r*2.-1.)*.55+(h2-.5)*.05+(h>.93?z.x*.35:0.),-1.,-(r.g*2.-1.)*.55+(h-.5)*.05+(h>.93?z.y*.35:0.)));
#endif
lightAt(p,n,v,1.,d,s);vec2 m=(vec2(ce)+.5)*C;vec2 o=max(abs(p.xz-m)-vec2(.667,.333),0.);float gl=exp(-length(o)*3.2)*cellA(ce).r;
gl_FragColor=vec4(show(c*(d*a+LAMP*gl*.42*uDim),p),1.);}`,
// the plastic sheet under the tubes: ribbed, two tubes showing through; a dead one is grey with burnt ends and flies in it
lens: `varying vec3 vP,vN;varying vec2 vU;
void main(){vec3 n=normalize(vN),v=normalize(uEye-vP);ivec2 ce=ivec2(floor(vP.xz/C));float lv=cellA(ce).b;vec2 u=vU;float h=hash(vec2(ce)+.5);
float t=exp(-pow((abs(u.y-.5)-.21)*8.5,2.)),en=smoothstep(.0,.09,min(u.x,1.-u.x));
vec2 g=abs(fract(u*vec2(56.,28.))-.5);float ri=.86+.28*(g.x+g.y);
vec3 on=LAMP*(.95+1.55*t*en)*ri*2.4;on*=1.-.25*texture2D(tNoise,u*.7+h).r;
vec3 d,s;lightAt(vP-vec3(0.,.05,0.),n,v,.45,d,s);
vec3 off=vec3(.40,.38,.30)*(.55+.45*t*en)*ri*(d+BNC*.02)*.75;off*=mix(vec3(.35,.26,.16),vec3(1.),smoothstep(.0,.2,min(u.x,1.-u.x)+(1.-t)*.3));
vec2 fu=u*vec2(150.,75.),fc=floor(fu);float fl=step(.991,hash(fc+floor(h*40.)))*step(.42,texture2D(tNoise,u*.3+h).g)*below(.34,.1,length(fract(fu)-.5));
vec3 c=mix(off+s*.4,on,lv)*(1.-fl*.8);
float dd=-(viewMatrix*vec4(vP,1.)).z;gl_FragColor=vec4(grade(mix(tone(c),uFog,smoothstep(3.5,29.,dd)*mix(1.,.82,lv))),1.);}`
};

// ---------- a level ----------
BE.rooms = function (o) { // { renderer, scene, N, C, H, TH, DOOR }
  const { renderer, scene, N, C, H, TH, DOOR } = o, an = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  BE.GRID = N;
  const dA = new Uint8Array(N * N * 4), dB = new Uint8Array(N * N * 4);
  const cellTex = (d) => { const t = new T.DataTexture(d, N, N, T.RGBAFormat); t.minFilter = t.magFilter = T.NearestFilter; t.needsUpdate = true; return t; };
  BE.U.tA.value = cellTex(dA); BE.U.tB.value = cellTex(dB); BE.U.tNoise.value = noiseTex();
  const big = o.small ? 512 : 1024, P = sheet(big, paper, an), F = sheet(big, carpet, an), K = sheet(big, board, an);
  const surf = (f, t) => BE.mat(f, { u: { tM: { value: t.map }, tR: { value: t.nr } } });
  const mWall = surf(SURF.wall, P), mFloor = surf(SURF.floor, F), mCeil = surf(SURF.ceil, K);
  const mTrim = BE.plain({ d: { ROOM: 1 } }), mLens = BE.mat(SURF.lens, { vert: 'varying vec3 vP,vN;varying vec2 vU;void main(){vU=uv;vP=(modelMatrix*vec4(position,1.)).xyz;vN=normal;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}', more: { side: T.DoubleSide } });
  // the bare shape of the rooms, drawn first without colour: a maze is many walls deep, and this way only the nearest is
  // lit (about a third off the work on a weak graphics chip)
  const mShape = new T.ShaderMaterial({ colorWrite: false, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2, vertexShader: 'invariant gl_Position;void main(){vec4 w=modelMatrix*vec4(position,1.);gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: 'void main(){gl_FragColor=vec4(0.);}' });
  const WOOD = lin(0x5a4620), CASE = lin(0x6b5528);

  // parts that are the same everywhere (built once, stamped into the level)
  const part = (f) => { const k = new Kit(); f(k); return k; };
  const FRAME = part((k) => { // the fitting's metal edge, hanging a finger below the tiles
    const m = [0.4, 0.3, 0], c = 0xb9b198; for (const s of [-1, 1]) { k.box(1.35, 0.02, 0.026, { at: [0, -0.008, s * 0.335], c, m }); k.box(0.026, 0.02, 0.644, { at: [s * 0.662, -0.008, 0], c, m }); }
  });
  const TUBES = part((k) => { // an open fitting: the white tray and two dead tubes
    k.box(1.3, 0.004, 0.64, { at: [0, 0.0, 0], c: 0x8d8770, m: [0.5, 0, 0] }); for (const s of [-1, 1]) { k.turn([[0.014, -0.6], [0.014, 0.6]], 8, { at: [0, -0.03, s * 0.14], r: [0, 0, Math.PI / 2], c: 0xb8b4a2, m: [0.25, 0, 0], paint: (x, y) => Math.abs(y) > 0.5 ? 0x2c2820 : null }); for (const e of [-1, 1]) k.box(0.03, 0.05, 0.04, { at: [e * 0.62, -0.025, s * 0.14], c: 0xa39c84 }); }
  });
  const SOCKET = part((k) => { // faces +z
    k.box(0.075, 0.12, 0.008, { at: [0, 0, 0.004], c: 0xcfc5a0, b: 0.003, m: [0.45, 0, 0] }); for (const s of [-1, 1]) { k.box(0.036, 0.032, 0.003, { at: [0, s * 0.024, 0.009], c: 0xbdb28c }); for (const x of [-0.007, 0.007]) k.box(0.0025, 0.01, 0.002, { at: [x, s * 0.024 + 0.003, 0.0106], c: 0x17130a }); k.box(0.004, 0.004, 0.002, { at: [0, s * 0.024 - 0.008, 0.0106], c: 0x17130a }); }
  });
  const SWITCH = part((k) => { k.box(0.075, 0.12, 0.008, { at: [0, 0, 0.004], c: 0xcfc5a0, b: 0.003, m: [0.45, 0, 0] }); k.box(0.02, 0.03, 0.012, { at: [0, 0.004, 0.012], r: [0.35, 0, 0], c: 0xddd3b0, b: 0.002 }); });
  const GRILLE = part((k) => { // an air return low on a wall, its slats bent
    const w = 0.62, h = 0.36, c = 0xa89d78, m = [0.5, 0.2, 0]; k.box(w, h, 0.004, { at: [0, 0, 0.002], c: 0x0c0a06 }); for (const s of [-1, 1]) { k.box(w, 0.03, 0.016, { at: [0, s * (h / 2 - 0.015), 0.008], c, m, b: 0.004 }); k.box(0.03, h, 0.016, { at: [s * (w / 2 - 0.015), 0, 0.008], c, m, b: 0.004 }); }
    for (let i = 0; i < 11; i++) k.box(w - 0.06, 0.003, 0.018, { at: [0, -0.135 + i * 0.027, 0.01], r: [0.75, 0, i === 4 ? 0.035 : 0], c, m });
  });
  const VENT = part((k) => { // a ceiling vent, one tile: square rings
    const c = 0xb3aa8c, m = [0.5, 0.15, 0]; k.box(0.62, 0.003, 0.62, { at: [0, -0.002, 0], c: 0x14110a }); for (let i = 0; i < 4; i++) { const r = 0.3 - i * 0.075; for (const s of [-1, 1]) { k.box(r * 2, 0.003, 0.05, { at: [0, -0.016, s * r], r: [s * 0.6, 0, 0], c, m }); k.box(0.05, 0.003, r * 2, { at: [s * r, -0.016, 0], r: [0, 0, -s * 0.6], c, m }); } }
  });
  const SMOKE = part((k) => { k.turn([[0, -0.052], [0.026, -0.05], [0.036, -0.036], [0.056, -0.03], [0.062, -0.012], [0.068, 0]].map((q) => q), 18, { c: 0xcfc7ac, m: [0.5, 0, 0] }); k.box(0.006, 0.004, 0.006, { at: [0.045, -0.034, 0], c: 0x8a1510, m: [0.4, 0, 1.6] }); });
  const CLOCK = part((k) => { // every one of them stopped at seven minutes past four
    const q = [Math.PI / 2, 0, 0]; k.turn([[0.135, 0], [0.15, 0.006], [0.15, 0.03], [0.138, 0.034], [0.134, 0.026]], 28, { r: q, c: 0x2a261d, m: [0.4, 0, 0] }); k.turn([[0.136, 0.022], [0, 0.022]], 28, { r: q, c: 0xd9cfae, m: [0.35, 0, 0] });
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28318; k.box(i % 3 ? 0.004 : 0.008, i % 3 ? 0.012 : 0.024, 0.001, { at: [Math.sin(a) * 0.115, Math.cos(a) * 0.115, 0.0228], r: [0, 0, -a], c: 0x1b1810 }); }
    for (const [a, l, w] of [[(4 + 7 / 60) / 12 * 6.28318, 0.066, 0.008], [7 / 60 * 6.28318, 0.1, 0.005]]) k.box(w, l, 0.001, { at: [Math.sin(a) * l * 0.42, Math.cos(a) * l * 0.42, 0.0245], r: [0, 0, -a], c: 0x14110a }); k.turn([[0.007, 0.022], [0.007, 0.027], [0, 0.028]], 10, { r: q, c: 0x14110a });
  });
  const FALLEN = [0, 1, 2].map((v) => part((k) => { // a ceiling tile that came down and broke
    const r = BE.rng(v * 31 + 5), c = 0x9c9374, edge = (x, y) => Math.abs(y) < 0.0095 ? 0x6f6442 : null; const cut = 0.08 + r() * 0.2;
    k.box(0.64, 0.02, 0.32 + cut, { at: [0, 0.012, -0.16 + cut / 2], r: [0.012, 0.1, 0.01], c, m: [1, 0, 0], paint: edge }); k.box(0.3, 0.02, 0.3 - cut, { at: [-0.2, 0.022, 0.24 + cut / 2], r: [-0.06, -0.35, 0.03], c, m: [1, 0, 0], paint: edge }); k.box(0.26, 0.02, 0.22 - cut / 2, { at: [0.22, 0.016, 0.3], r: [0.03, 0.6, -0.02], c, m: [1, 0, 0], paint: edge });
    for (let i = 0; i < 16; i++) { const s = 0.008 + r() * 0.03; k.box(s, s * 0.6, s * (0.6 + r()), { at: [(r() - 0.5) * 1.1, s * 0.3, (r() - 0.5) * 1.1], r: [r(), r() * 6, r()], c: 0xa79d7c, m: [1, 0, 0] }); }
  }));
  const CABLES = [0, 1].map((v) => part((k) => { // wires hanging out of the hole
    const r = BE.rng(v * 77 + 9); for (let i = 0; i < 3; i++) { const x = (r() - 0.5) * 0.4, z = (r() - 0.5) * 0.4, l = 0.3 + r() * 0.55, a = r() * 6.3; k.tube([[x, 0.25, z], [x + 0.02, 0, z], [x + Math.cos(a) * 0.05, -l * 0.6, z + Math.sin(a) * 0.05], [x + Math.cos(a) * 0.09, -l, z + Math.sin(a) * 0.09]], 0.006, 6, { c: [0x1c1812, 0x2b2620, 0x5a2a18][i], m: [0.6, 0, 0] }); }
  }));

  // walls: quads that only know where they are and which way they face; the shader does the rest
  let W, K1, L1;
  const quad = (g, v, n) => {
    const a = v[0], b = v[1], c = v[2], cx = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), cy = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), cz = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    const q = cx * n[0] + cy * n[1] + cz * n[2] >= 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]; for (const i of q) { g.p.push(...v[i]); g.n.push(...n); }
  };
  const inside = (x, z) => x > 0 && z > 0 && x < N * C && z < N * C;
  function sides(x0, x1, z0, z1, y0, y1, f) { // f(corners, normal) for each side that can be seen
    const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
    if (inside(x1 + 0.02, mz)) f([[x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0]], [1, 0, 0]);
    if (inside(x0 - 0.02, mz)) f([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0]);
    if (inside(mx, z1 + 0.02)) f([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1]);
    if (inside(mx, z0 - 0.02)) f([[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], [0, 0, -1]);
  }
  function wood(v, n, c, m) { const g = { p: [], n: [] }; quad(g, v, n); for (let i = 0; i < 6; i++) { K1.c.push(c.r, c.g, c.b); K1.m.push(m || 0.5, 0, 0); } for (const x of g.p) K1.p.push(x); for (const x of g.n) K1.n.push(x); }
  function board3(x0, x1, y0, y1, z0, z1, c) { sides(x0, x1, z0, z1, y0, y1, (v, n) => wood(v, n, c)); if (y0 > 0.01) wood([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0], c); if (y1 < H - 0.01) wood([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], [0, 1, 0], c); }
  const api = {
    begin() { W = { p: [], n: [] }; K1 = new Kit(); L1 = { p: [], n: [], u: [] }; },
    // a piece of wall (or a pillar) from the floor to the ceiling, with its skirting board; y0: over a doorway
    wall(x0, x1, z0, z1, y0) {
      sides(x0, x1, z0, z1, y0 || 0, H, (v, n) => quad(W, v, n)); if (y0) { quad(W, [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0]); return; }
      const e = 0.015, h = 0.105, t = 0.02, X0 = x0 - e, X1 = x1 + e, Z0 = z0 - e, Z1 = z1 + e;
      sides(X0, X1, Z0, Z1, 0, h - t, (v, n) => { wood(v, n, WOOD, 0.45); const q = v.map((p) => p.slice()); for (const p of q) { p[1] = p[1] < 0.01 ? h - t : h; } for (const i of [2, 3]) { q[i][0] -= n[0] * e; q[i][2] -= n[2] * e; } wood(q, [n[0], 0.7, n[2]], WOOD, 0.4); });
    },
    // boards round a doorway: alongX says which way the wall runs, m is its middle along the wall, f across it
    casing(alongX, f, m) {
      const w = 0.075, d = TH / 2 + 0.02, h = 2.25, i = 0.018, B = (a0, a1, y0, y1, e) => alongX ? board3(a0, a1, y0, y1, f - d - e, f + d + e, CASE) : board3(f - d - e, f + d + e, y0, y1, a0, a1, CASE);
      B(m - DOOR / 2 - w, m - DOOR / 2 + i, 0, h + w, 0); B(m + DOOR / 2 - i, m + DOOR / 2 + w, 0, h + w, 0); B(m - DOOR / 2 - w - 0.01, m + DOOR / 2 + w + 0.01, h - i, h + w + 0.004, 0.004);
    },
    // s: { seed, wt(x, z, dx, dz), pan, br, pill, exit: cell, keep: [[x, z] to stay clear of] }
    finish(s) {
      const R = BE.rng(s.seed ^ 0x5bd1e995), L = new T.Group(), id = (x, z) => x + z * N;
      dB.fill(0); const DIR = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
        const i = id(x, z), q = DIR.map(([a, b]) => s.wt(x, z, a, b)), cx = (x + 0.5) * C, cz = (z + 0.5) * C, dead = s.pan[i] === 1;
        dB[i * 4] = q[0] | q[1] << 2 | q[2] << 4 | q[3] << 6; let near = dead ? 1 : 0; for (const [a, b] of DIR) if (s.wt(x, z, a, b) !== 1) near += s.pan[id(x + a, z + b)] === 1 ? 0.35 : 0;
        dB[i * 4 + 2] = Math.min(1, near / 1.8) * 255;
        // the light fitting; one in five of the dead ones has its sheet hanging open
        K1.stamp(FRAME, cx, H, cz, 0); const open = dead && R() < 0.2, y = H - 0.012, X = 0.65, Z = 0.322;
        if (open) { K1.stamp(TUBES, cx, H - 0.004, cz, 0); const a = 1.2 + R() * 0.25, dy = Math.sin(a) * Z * 2, dz = Math.cos(a) * Z * 2, v = [[cx - X, y, cz - Z], [cx + X, y, cz - Z], [cx + X, y - dy, cz - Z + dz], [cx - X, y - dy, cz - Z + dz]], n = [0, -Math.cos(a), -Math.sin(a)]; for (const k of [0, 1, 2, 0, 2, 3]) { L1.p.push(...v[k]); L1.n.push(...n); L1.u.push([0, 1, 1, 0][k], [0, 0, 1, 1][k]); } }
        else { const v = [[cx - X, y, cz - Z], [cx + X, y, cz - Z], [cx + X, y, cz + Z], [cx - X, y, cz + Z]]; for (const k of [0, 1, 2, 0, 2, 3]) { L1.p.push(...v[k]); L1.n.push(0, -1, 0); L1.u.push([0, 1, 1, 0][k], [0, 0, 1, 1][k]); } }
        const u = R(), tx = 1 + (R() * 4 | 0), tz = R() < 0.5 ? 1 : 5, wx = x * C + (tx + 0.5) * TILE, wz = z * C + tz * TILE; // a tile of its own: gone, a vent or a smoke alarm
        if (u < (dead ? 0.11 : 0.03) && !s.keep.some((k) => Math.hypot(k[0] - wx, k[1] - wz) < 0.9)) { dB[i * 4 + 3] = tx + tz * 6 + 1; K1.stamp(FALLEN[R() * 3 | 0], wx, 0, wz, R() * 6.3); if (R() < 0.7) K1.stamp(CABLES[R() * 2 | 0], wx, H, wz, R() * 6.3); }
        else if (u > 0.93) K1.stamp(VENT, wx, H, wz, 0); else if (u > 0.88) K1.stamp(SMOKE, wx, H, wz, 0);
        DIR.forEach(([a, b], k) => { // the walls you could stand at
          const yaw = Math.atan2(-a, -b), at = (o2) => [cx + a * (C / 2 - TH / 2) + (a ? 0 : o2), cz + b * (C / 2 - TH / 2) + (a ? o2 : 0)];
          if (q[k] === 2) { if (R() < 0.22) { const [px, pz] = at((R() < 0.5 ? -1 : 1) * (DOOR / 2 + 0.2)); K1.stamp(SWITCH, px, 1.2, pz, yaw); } return; }
          if (q[k] !== 1 || (s.exit === i && (x + a < 0 || z + b < 0 || x + a >= N || z + b >= N))) return; const v = R(), o2 = (R() - 0.5) * 2.6;
          if (v < 0.13) { const [px, pz] = at(o2); K1.stamp(SOCKET, px, 0.32, pz, yaw); } else if (v < 0.17) { const [px, pz] = at(o2 * 0.8); K1.stamp(GRILLE, px, 0.36, pz, yaw); } else if (v < 0.176) { const [px, pz] = at(o2 * 0.5); K1.stamp(CLOCK, px, 2.15, pz, yaw); }
        });
      }
      for (const [px, pz] of s.pill) { const x = Math.round(px / C), z = Math.round(pz / C), bit = (a, b, v) => { if (a >= 0 && b >= 0 && a < N && b < N) dB[id(a, b) * 4 + 1] |= v; }; bit(x - 1, z - 1, 1); bit(x, z - 1, 2); bit(x - 1, z, 4); bit(x, z, 8); }
      BE.U.tB.value.needsUpdate = true; api.br = s.br; api.wt = s.wt;
      const G = (p, n, u) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); if (u) g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.computeBoundingSphere(); return g; };
      const E = N * C, fl = { p: [], n: [] }, ce = { p: [], n: [] }; quad(fl, [[0, 0, 0], [E, 0, 0], [E, 0, E], [0, 0, E]], [0, 1, 0]); quad(ce, [[0, H, 0], [E, H, 0], [E, H, E], [0, H, E]], [0, -1, 0]);
      const M = [new T.Mesh(G(W.p, W.n), mWall), new T.Mesh(G(fl.p, fl.n), mFloor), new T.Mesh(G(ce.p, ce.n), mCeil), new T.Mesh(G(L1.p, L1.n, L1.u), mLens)];
      for (const k of [0, 1, 2]) { const m = new T.Mesh(M[k].geometry, mShape); m.renderOrder = -10; M.push(m); }
      for (const m of M) { m.matrixAutoUpdate = false; L.add(m); } M[0].layers.enable(1);
      for (const g of K1.split(16)) { const m = new T.Mesh(g, mTrim); m.matrixAutoUpdate = false; m.layers.enable(1); L.add(m); } W = K1 = L1 = null; return L;
    },
    // how bright each panel looks (face) and how much light its room gets (room), 0 to 1; bounce follows from the rooms
    set(i, room, face) { dA[i * 4] = room * 255; dA[i * 4 + 2] = face * 255; },
    flush() {
      for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) { const i = x + z * N; let s = dA[i * 4], w = 1; const b = dB[i * 4]; if ((b & 3) !== 1 && x < N - 1) { s += dA[(i + 1) * 4] * 0.5; w += 0.5; } if ((b >> 2 & 3) !== 1 && x) { s += dA[(i - 1) * 4] * 0.5; w += 0.5; } if ((b >> 4 & 3) !== 1 && z < N - 1) { s += dA[(i + N) * 4] * 0.5; w += 0.5; } if ((b >> 6 & 3) !== 1 && z) { s += dA[(i - N) * 4] * 0.5; w += 0.5; }
        dA[i * 4 + 1] = Math.max(40 + api.br[i] * 0.5 * 225, Math.min(255, s / w * 0.8 + api.br[i] * 51)); }
      BE.U.tA.value.needsUpdate = true;
    }
  };
  return api;
};

// ---------- the flashlight: where it points, and (full setting) the picture of what it can't see behind ----------
BE.torch = function (renderer, scene) {
  const cam = new T.PerspectiveCamera(60, 1, 0.12, 24), rt = new T.WebGLRenderTarget(1024, 1024, { minFilter: T.NearestFilter, magFilter: T.NearestFilter, stencilBuffer: false });
  rt.depthTexture = new T.DepthTexture(1024, 1024, T.UnsignedIntType); rt.depthTexture.minFilter = rt.depthTexture.magFilter = T.NearestFilter; cam.layers.set(1);
  const over = new T.MeshBasicMaterial({ colorWrite: false }), bias = BE.U.uTorM.value; BE.U.tSh.value = rt.depthTexture;
  return {
    aim(p, d) { BE.U.uTorP.value.copy(p); BE.U.uTorD.value.copy(d); cam.position.copy(p); cam.up.set(0, 1, 0); cam.lookAt(p.x + d.x, p.y + d.y, p.z + d.z); cam.updateMatrixWorld(true); bias.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); },
    power(v) { BE.U.uTor.value.x = v; },
    shade() { if (!BE.shadows || BE.U.uTor.value.x <= 0) return; const t = renderer.getRenderTarget(), bg = scene.background; scene.background = null; scene.overrideMaterial = over; BE.U.tSh.value = null; renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, cam); renderer.setRenderTarget(t); BE.U.tSh.value = rt.depthTexture; scene.overrideMaterial = null; scene.background = bg; }
  };
};
})();
