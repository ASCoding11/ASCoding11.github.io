/*
 * Slipstream's scenery: everything outside the barriers. The places themselves (which skyline, sea, hills and
 * landmarks each circuit gets) are in places.js; this file is the toolkit they are built with.
 *
 *   const s=SlipstreamScenery.build({track, def, group, renderer, scene, touch, ...});   // called by buildWorld in index.html
 *   s.tick(dt, camera)   turning wheels, ripples, balloons      s.solid(x, z, r)   is something standing there? s.sees(x0, z0, x1, z1)  is the line between clear? (both for TV cameras)
 *   s.dispose()          frees the pictures made for this circuit
 *   SlipstreamScenery.look(def)   the circuit's own sky, light and ground colours
 *
 * Looks only: nothing here is read by the physics, the bots, the timing or anything sent online, and every random
 * number comes from the circuit's own seed, so everybody sees the same place.
 *
 * How it stays cheap: buildings, landmarks, stands and boats are written into a few big meshes (one plain, one per kind of
 * facade, one for signs), each cut into up to nine squares of the map so the ones behind the camera are skipped; trees and
 * fans are instanced, the trees in squares too, with a simple shape for every tree away from the road. All shadows on the
 * ground are one picture laid over it, painted once from the footprints (on night circuits it is the pools of light under
 * the floodlights instead). Phones, and computers that ../autores.js has found slow, get fewer trees and fans, smaller
 * pictures and no reflections in the windows; night circuits have no reflections in the windows on anything.
 */
(function(){
'use strict';
const T=window.THREE,MK=window.MK;
if(!T||!MK)return;
const PI=Math.PI,TAU=PI*2,clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t;
const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)};
const C=MK.rgb,dim=(c,k)=>[c[0]*k,c[1]*k,c[2]*k],mix=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)];
const hash=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0};
const SS=window.SlipstreamScenery={places:{},marks:{},util:{C,dim,mix,clamp,lerp,smooth,PI,TAU}};
SS.look=def=>Object.assign({},def,(SS.places[def.id]||{}).look);

// ---------------------------------------------------------------- a mesh that grows as things are written into it
// X is where the next thing goes (position, turn, size), shared by all the meshes so a landmark can use several at once.
// the ball round a list of things, at(i) giving each one's place
function around(list,at){const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(const i of list){const p=at(i);for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],p[k]);hi[k]=Math.max(hi[k],p[k])}}
  return new T.Sphere(new T.Vector3((lo[0]+hi[0])/2,(lo[1]+hi[1])/2,(lo[2]+hi[2])/2),Math.hypot(hi[0]-lo[0],hi[1]-lo[1],hi[2]-lo[2])/2)}
function Mesher(X,cell,rnd){
  let cap=4096,icap=8192,n=0,m=0,P=new Float32Array(cap*3),N=new Float32Array(cap*3),K=new Float32Array(cap*3),G=new Float32Array(cap),U=new Float32Array(cap*2),I=new Uint32Array(icap);
  const bigger=(a,l)=>{const b=new a.constructor(l);b.set(a);return b};
  const M={cell,get tris(){return m/3},get size(){return n}};
  M.v=(x,y,z,nx,ny,nz,c,gl,u,w)=>{
    if(n===cap){cap*=2;P=bigger(P,cap*3);N=bigger(N,cap*3);K=bigger(K,cap*3);G=bigger(G,cap);U=bigger(U,cap*2)}
    const i=n*3,k=X.k,ca=X.c,sa=X.s;
    P[i]=X.x+(x*ca+z*sa)*k;P[i+1]=X.y+y*k;P[i+2]=X.z+(z*ca-x*sa)*k;
    N[i]=nx*ca+nz*sa;N[i+1]=ny;N[i+2]=nz*ca-nx*sa;K[i]=c[0];K[i+1]=c[1];K[i+2]=c[2];G[n]=gl||0;U[n*2]=u||0;U[n*2+1]=w||0;return n++};
  M.tri=(a,b,c)=>{if(m+3>icap){icap*=2;I=bigger(I,icap)}I[m++]=a;I[m++]=b;I[m++]=c};
  // a, b along the bottom, c above b, d above a; c0 colours the bottom edge and c1 the top one
  M.quad=(a,b,c,d,nx,ny,nz,c0,c1,gl,u0,v0,u1,v1)=>{
    const ex=b[0]-a[0],ey=b[1]-a[1],ez=b[2]-a[2],fx=d[0]-a[0],fy=d[1]-a[1],fz=d[2]-a[2],w=(ey*fz-ez*fy)*nx+(ez*fx-ex*fz)*ny+(ex*fy-ey*fx)*nz;
    const i=M.v(a[0],a[1],a[2],nx,ny,nz,c0,gl,u0,v0);M.v(b[0],b[1],b[2],nx,ny,nz,c0,gl,u1,v0);M.v(c[0],c[1],c[2],nx,ny,nz,c1,gl,u1,v1);M.v(d[0],d[1],d[2],nx,ny,nz,c1,gl,u0,v1);
    if(w>=0){M.tri(i,i+1,i+2);M.tri(i,i+2,i+3)}else{M.tri(i,i+2,i+1);M.tri(i,i+3,i+2)}};
  const uvs=(len,h)=>{if(!cell)return [0,0,0,0];const u=Math.floor(rnd()*16)/16,v=Math.floor(rnd()*16)/16;return [u,v,u+Math.max(1,Math.round(len/cell[0]))/16,v+Math.max(1,Math.round(h/cell[1]))/16]};
  // box: x, z its centre, y its foot. o: a turn, t / tz how wide the top is, lx / lz how far it leans, top its roof colour,
  // gl glow, ao how dark the foot is (1 = not), open = no top
  M.box=(x,y,z,w,h,d,col,o)=>{
    o=o||{};const a=o.a||0,ca=Math.cos(a),sa=Math.sin(a),t=o.t==null?1:o.t,tz=o.tz==null?t:o.tz,lx=o.lx||0,lz=o.lz||0,gl=o.gl||0,c0=dim(col,o.ao==null?.62:o.ao);
    const co=(sx,sz,up)=>{const X=up?sx*w/2*t+lx:sx*w/2,Z=up?sz*d/2*tz+lz:sz*d/2;return [x+X*ca+Z*sa,y+(up?h:0),z+Z*ca-X*sa]};
    for(const [ax,az,bx,bz,nx,nz,len] of [[-1,1,1,1,0,1,w],[1,1,1,-1,1,0,d],[1,-1,-1,-1,0,-1,w],[-1,-1,-1,1,-1,0,d]]){
      const q=uvs(len,h);M.quad(co(ax,az),co(bx,bz),co(bx,bz,1),co(ax,az,1),nx*ca+nz*sa,0,nz*ca-nx*sa,c0,col,gl,q[0],q[1],q[2],q[3])}
    if(!o.open&&t>.01)M.quad(co(-1,1,1),co(1,1,1),co(1,-1,1),co(-1,-1,1),0,1,0,o.top||col,o.top||col,o.gt==null?gl:o.gt,0,0,0,0)};
  // a shape turned round an upright axis. prof: [[radius, height], ...] from the foot up. col: one colour or (0..1 up) => colour.
  // o: flat (hard edges), ex / ez squash, a turn, twist over the whole height, gl, cap (colour of the lid, false for none)
  M.turn=(x,y,z,prof,seg,col,o)=>{
    o=o||{};const nr=prof.length,f=typeof col==='function',y0=prof[0][1],y1=prof[nr-1][1],ex=o.ex||1,ez=o.ez||1,gl=o.gl||0,cc=[],a0=o.a||0,tw=o.twist||0;
    for(let i=0;i<nr;i++){const t=nr>1&&y1!==y0?(prof[i][1]-y0)/(y1-y0):0;cc.push(f?col(t,i):i===0&&o.ao!==1?dim(col,o.ao||.7):col)}
    let rm=0;for(const p of prof)rm=Math.max(rm,p[0]);
    const nu=cell?Math.max(seg,Math.round(TAU*rm*(ex+ez)/2/cell[0]))/16:0,uo=cell?Math.floor(rnd()*16)/16:0,vo=cell?Math.floor(rnd()*16)/16:0;
    const pt=(i,j)=>{const an=a0+j/seg*TAU+tw*(y1!==y0?(prof[i][1]-y0)/(y1-y0):0);return [x+Math.sin(an)*prof[i][0]*ex,y+prof[i][1],z+Math.cos(an)*prof[i][0]*ez,an]};
    const vv=i=>cell?vo+Math.round((prof[i][1]-y0)/cell[1])/16:0;
    if(o.flat){for(let i=0;i<nr-1;i++){const dr=prof[i+1][0]-prof[i][0],dy=prof[i+1][1]-prof[i][1],l=Math.hypot(dr,dy)||1;
      for(let j=0;j<seg;j++){const a=pt(i,j),b=pt(i,j+1),c=pt(i+1,j+1),d=pt(i+1,j),an=(a[3]+b[3])/2;
        M.quad(a,b,c,d,Math.sin(an)*dy/l,-dr/l,Math.cos(an)*dy/l,cc[i],cc[i+1],gl,uo+j/seg*nu,vv(i),uo+(j+1)/seg*nu,vv(i+1))}}}
    else{const base=n;
      for(let i=0;i<nr;i++){const p=prof[Math.max(0,i-1)],q=prof[Math.min(nr-1,i+1)],dr=q[0]-p[0],dy=q[1]-p[1],l=Math.hypot(dr,dy)||1;
        for(let j=0;j<=seg;j++){const a=pt(i,j);M.v(a[0],a[1],a[2],Math.sin(a[3])*dy/l,-dr/l,Math.cos(a[3])*dy/l,cc[i],gl,uo+j/seg*nu,vv(i))}}
      for(let i=0;i<nr-1;i++)for(let j=0;j<seg;j++){const a=base+i*(seg+1)+j,b=a+1,c=b+seg+1,d=a+seg+1;M.tri(a,b,c);M.tri(a,c,d)}}
    const last=prof[nr-1][0];
    if(o.cap!==false&&last>.05){const k=o.cap||cc[nr-1],q=M.v(x,y+y1,z,0,1,0,k,gl);for(let j=0;j<=seg;j++){const a=pt(nr-1,j);M.v(a[0],a[1],a[2],0,1,0,k,gl)}for(let j=0;j<seg;j++)M.tri(q,q+1+j,q+2+j)}};
  M.ball=(x,y,z,r,col,o)=>{o=o||{};const k=o.seg||10,rn=Math.max(3,Math.round(k*.6)),sy=o.sy||1,pr=[],lo=o.from||0;for(let i=0;i<=rn;i++){const a=lerp(lo,1,i/rn)*PI;pr.push([Math.sin(a)*r,-Math.cos(a)*r*sy])}M.turn(x,y,z,pr,k,col,Object.assign({ao:1,cap:false},o))};
  // a square bar between two points
  M.beam=(a,b,w,col,gl,h)=>{
    let dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];const l=Math.hypot(dx,dy,dz)||1;dx/=l;dy/=l;dz/=l;h=h||w;
    let sx=-dz,sz=dx;const q=Math.hypot(sx,sz);if(q<1e-3){sx=1;sz=0}else{sx/=q;sz/=q}
    const ux=-sz*dy,uy=sz*dx-sx*dz,uz=sx*dy,s=Math.sign(uy)||1,ex=ux*s,ey=uy*s,ez=uz*s;
    const p=(o,i,j)=>[o[0]+sx*i*w/2+ex*j*h/2,o[1]+ey*j*h/2,o[2]+sz*i*w/2+ez*j*h/2];
    for(const [i,j,k,g,nx,ny,nz] of [[-1,-1,-1,1,-sx,0,-sz],[1,-1,1,1,sx,0,sz],[-1,1,1,1,ex,ey,ez],[-1,-1,1,-1,-ex,-ey,-ez]])M.quad(p(a,i,j),p(b,i,j),p(b,k,g),p(a,k,g),nx,ny,nz,col,col,gl||0,0,0,0,0)};
  // a house: walls, and a ridge roof along its width (hip: the ends slope too)
  M.house=(x,y,z,w,h,d,rh,wall,roof,o)=>{
    o=o||{};const a=o.a||0,ca=Math.cos(a),sa=Math.sin(a),at=(X,Y,Z)=>[x+X*ca+Z*sa,y+Y,z+Z*ca-X*sa],e=o.eave==null?.5:o.eave,hp=o.hip?Math.min(w,d)/2:0;
    if(!o.noWalls)M.box(x,y,z,w,h,d,wall,{a,open:1,gl:o.gl});
    const W=w/2+e,D=d/2+e,hy=h-e*rh/(d/2),l=Math.hypot(rh,d/2),ny=(d/2)/l,nz=rh/l,dk=dim(roof,.82);
    for(const s of [1,-1])M.quad(at(-W*s,hy,D*s),at(W*s,hy,D*s),at((W-hp)*s,h+rh,0),at(-(W-hp)*s,h+rh,0),s*nz*sa,ny,s*nz*ca,dk,roof,0,0,0,0,0);
    for(const s of [1,-1]){
      if(hp)M.quad(at(W*s,hy,D*s),at(W*s,hy,-D*s),at((W-hp)*s,h+rh,0),at((W-hp)*s,h+rh,0),s*nz*ca,ny,-s*nz*sa,dk,roof,0,0,0,0,0);
      else M.quad(at(w/2*s,h,d/2*s),at(w/2*s,h,-d/2*s),at(w/2*s,h+rh,0),at(w/2*s,h+rh,0),s*ca,0,-s*sa,wall,wall,o.gl||0,0,0,0,0)}};
  M.geo=()=>{const g=new T.BufferGeometry(),A=(a,k)=>new T.BufferAttribute(a.slice(0,n*k),k);
    g.setAttribute('position',A(P,3));g.setAttribute('normal',A(N,3));g.setAttribute('color',A(K,3));g.setAttribute('glow',A(G,1));if(cell)g.setAttribute('uv',A(U,2));
    g.setIndex(new T.BufferAttribute(I.slice(0,m),1));g.computeBoundingSphere();return g};
  // the same mesh as up to nine pieces, a square of the map each: they share their points, and the ones behind the camera are skipped
  M.pieces=(x0,z0,size)=>{
    const g=M.geo(),bin=[];for(let i=0;i<9;i++)bin.push([]);
    for(let i=0;i<m;i+=3){const a=I[i]*3,b=clamp(Math.floor((P[a]-x0)/size*3),0,2)+3*clamp(Math.floor((P[a+2]-z0)/size*3),0,2);bin[b].push(I[i],I[i+1],I[i+2])}
    return bin.filter(b=>b.length).map(b=>{const h=new T.BufferGeometry();for(const k in g.attributes)h.setAttribute(k,g.attributes[k]);h.setIndex(new T.BufferAttribute(new Uint32Array(b),1));h.boundingSphere=around(b,i=>[P[i*3],P[i*3+1],P[i*3+2]]);return h})};
  return M;
}
SS.Mesher=Mesher;

// ---------------------------------------------------------------- pictures
const cache={};
// A canvas only notes what is drawn and paints it when it is read: ink makes it paint now, not all at once later.
const ink=q=>q.getImageData(0,0,1,1);
function pic(w,h,draw,o){const c=document.createElement('canvas'),q=c.getContext('2d');c.width=w;c.height=h;draw(q,w,h);ink(q);const t=new T.CanvasTexture(c);o=o||{};if(!o.raw)t.encoding=T.sRGBEncoding;if(!o.clamp)t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=o.an||4;return t}
// Facades: 16 × 16 windows, each kind with its day picture, a mask of the glass (what reflects the sky) and which windows
// are lit after dark. Walls are near white, so each building's own colour shows.
const FACES={
  glass:{cell:[3.4,3.8],wall:'#c3ced8',lit:.42,win(g,x,y,s,r){g(x+1.5*s,y+2*s,29*s,24*s)}},
  office:{cell:[4,3.8],wall:'#e9e6df',lit:.5,win(g,x,y,s,r){g(x,y+7*s,32*s,15*s)}},
  apt:{cell:[4.4,3.1],wall:'#ebe7e0',lit:.4,win(g,x,y,s,r){g(x+4*s,y+7*s,10*s,17*s);g(x+18*s,y+7*s,10*s,17*s)}},
  euro:{cell:[3.5,3.6],wall:'#f3ebdd',lit:.42,win(g,x,y,s,r){g(x+10*s,y+6*s,12*s,20*s)}}
};
function* face(kind,sz,night){
  const key=kind+sz+(night?'n':'d');if(cache[key])return cache[key];
  const F=FACES[kind],s=sz/512,r=MK.rand(hash(kind)),W=32*s,out={};
  const tone=[];for(let i=0;i<256;i++)tone.push(r());
  out.map=pic(sz,sz,(g)=>{
    g.fillStyle=F.wall;g.fillRect(0,0,sz,sz);
    for(let j=0;j<16;j++)for(let i=0;i<16;i++){const x=i*W,y=j*W,q=tone[j*16+i];
      if(kind==='apt'){g.fillStyle='rgba(0,0,0,.13)';g.fillRect(x,y+25*s,W,2*s);g.fillStyle='rgba(255,255,255,.55)';g.fillRect(x,y+22*s,W,3*s);if(i%4===3){g.fillStyle='rgba(0,0,0,.10)';g.fillRect(x+30*s,y,2*s,W)}}
      if(kind==='euro'){g.fillStyle=['#6d8a7c','#7f6a57','#8c9aa8','#a07a5c'][(i>>2)%4];g.fillRect(x+4*s,y+6*s,5*s,20*s);g.fillRect(x+23*s,y+6*s,5*s,20*s);g.fillStyle='rgba(255,255,255,.75)';g.fillRect(x+8*s,y+26*s,16*s,2*s);g.fillStyle='rgba(60,40,20,.16)';if(j%5===4)g.fillRect(x,y+29*s,W,3*s)}
      if(kind==='office'){g.fillStyle='rgba(0,0,0,.12)';g.fillRect(x,y+22*s,W,2*s)}
      F.win((a,b,c,d)=>{const k=kind==='glass'?.55+q*.45:.45+q*.4,gr=g.createLinearGradient(0,b,0,b+d);gr.addColorStop(0,`rgb(${70*k|0},${104*k|0},${136*k|0})`);gr.addColorStop(1,`rgb(${118*k|0},${156*k|0},${186*k|0})`);g.fillStyle=gr;g.fillRect(a,b,c,d);
        if(kind!=='glass'&&q>.6){g.fillStyle='rgba(240,232,214,.42)';g.fillRect(a,b,c,d*(.25+q*.35))}},x,y,s,q);
      if(kind==='glass'){g.fillStyle='rgba(20,34,50,.35)';g.fillRect(x,y+26*s,W,5*s)}
      if(kind==='office'){g.fillStyle='rgba(235,232,225,.9)';g.fillRect(x+15*s,y+7*s,2*s,15*s)}}
  },{an:4});yield;
  out.spec=pic(sz/2,sz/2,(g)=>{g.scale(.5,.5);g.fillStyle='#000';g.fillRect(0,0,sz,sz);g.fillStyle=kind==='glass'?'#fff':'#8a8a8a';for(let j=0;j<16;j++)for(let i=0;i<16;i++)F.win((a,b,c,d)=>g.fillRect(a,b,c,d),i*W,j*W,s,0)},{raw:1,an:1});yield;
  if(night)out.lit=pic(sz,sz,(g)=>{
    g.fillStyle='#000';g.fillRect(0,0,sz,sz);
    for(let j=0;j<16;j++){const row=r(),whole=kind==='office'||kind==='glass'?row<.22:false,dark=row>.86;
      for(let i=0;i<16;i++){if(dark||!(whole||r()<F.lit))continue;const q=r(),b=.45+r()*.55,c=q<.62?[255,206,140]:q<.86?[255,238,208]:q<.96?[196,222,255]:[255,150,110];g.fillStyle=`rgb(${c[0]*b|0},${c[1]*b|0},${c[2]*b|0})`;F.win((a,e,w,d)=>g.fillRect(a,e,w,d),i*W,j*W,s,0)}}
  },{an:2});
  for(const k in out)out[k].shared=true;
  return (cache[key]=out);
}
function grain(){return cache.grain||(cache.grain=Object.assign(pic(256,256,(g,w,h)=>{const r=MK.rand(5);g.fillStyle='#e4e4e4';g.fillRect(0,0,w,h);
  for(let i=0;i<60;i++){const x=r()*w,y=r()*h,q=12+r()*34,d=r()<.5;for(const ox of [-w,0,w])for(const oy of [-h,0,h]){const k=g.createRadialGradient(x+ox,y+oy,0,x+ox,y+oy,q);k.addColorStop(0,d?'rgba(0,0,0,.13)':'rgba(255,255,255,.16)');k.addColorStop(1,'rgba(128,128,128,0)');g.fillStyle=k;g.fillRect(x+ox-q,y+oy-q,q*2,q*2)}}
  for(let i=0;i<5200;i++){g.fillStyle=r()<.5?`rgba(0,0,0,${r()*.2})`:`rgba(255,255,255,${r()*.2})`;g.fillRect(r()*w,r()*h,1+r()*2,1+r()*2)}}),{shared:true}))}
function ripples(){
  if(cache.rip)return cache.rip;const n=128,r=MK.rand(9),w=[],d=new Uint8Array(n*n*4);
  for(let i=0;i<26;i++){const a=r()*TAU,f=2+Math.floor(r()*r()*13);w.push([Math.round(Math.cos(a)*f),Math.round(Math.sin(a)*f),r()*TAU,1/(1+f*.35)])}
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){let sx=0,sy=0;for(const [kx,ky,p,a] of w){const c=Math.cos((kx*x+ky*y)/n*TAU+p)*a;sx+=c*kx;sy+=c*ky}const i=(y*n+x)*4;d[i]=clamp(128+sx*7,0,255);d[i+1]=clamp(128+sy*7,0,255);d[i+2]=255;d[i+3]=255}
  const t=new T.DataTexture(d,n,n,T.RGBAFormat);t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.needsUpdate=true;t.shared=true;return (cache.rip=t);
}

// ---------------------------------------------------------------- materials
// Kept from one circuit to the next (marked shared, so disposeWorld in index.html leaves them alone): throwing them away
// would mean building the same shaders again every time the track changes.
const kept={};
function keep(key,make){const m=kept[key]||(kept[key]=make());m.shared=true;return m}
function faceMat(k,f,lit,env){
  const m=new T.MeshLambertMaterial(Object.assign({map:f.map,vertexColors:true},lit?{emissive:0xffffff,emissiveMap:f.lit}:{},env?{specularMap:f.spec,combine:T.MixOperation}:{}));
  if(lit){m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance*=1.+min(2.6,fogDepth/260.);')};m.customProgramCacheKey=()=>'ssface'}   // far windows shrink to a haze: make up for it
  return m;
}
function plainMat(o){
  const m=new T.MeshLambertMaterial(Object.assign({vertexColors:true},o));
  m.onBeforeCompile=s=>{s.vertexShader='attribute float glow;\nvarying float vGlow;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vGlow=glow;');
    s.fragmentShader='varying float vGlow;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance+=vColor*vGlow*(1.+min(1.4,fogDepth/600.));')};
  m.customProgramCacheKey=()=>'ssglow';return m;
}
const WATER={
  v:`varying vec3 vW;\n#include <common>\n#include <fog_pars_vertex>\nvoid main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vec4 mvPosition=viewMatrix*w;gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}`,
  f:`uniform samplerCube env;uniform sampler2D rip;uniform float uT,far;uniform vec3 deep,sunD,sunC,mid;varying vec3 vW;\n#include <common>\n#include <fog_pars_fragment>
  void main(){vec3 V=cameraPosition-vW;float d=length(V);V/=d;
   vec2 a=texture2D(rip,vW.xz/43.+vec2(uT*.011,uT*.017)).xy+texture2D(rip,vW.zx/17.-vec2(uT*.021,uT*.013)).xy-1.004;
   float k=.34/(1.+d*.0035);vec3 n=normalize(vec3(a.x*k,1.,a.y*k));
   float f=.03+.97*pow(1.-max(dot(n,V),0.),5.);f=min(f,.84);
   vec3 R=reflect(-V,n);R.y=abs(R.y)+.004;
   vec3 o=vW-mid;float b=dot(o,R),c=dot(o,o)-far*far;vec3 q=o+R*(-b+sqrt(max(b*b-c,0.)));   // where the reflected ray meets the skyline, so towers stand over their own reflections
   vec3 sky=textureCube(env,vec3(q.x,q.y,q.z)).rgb;
   float g=pow(max(dot(R,sunD),0.),240.);
   gl_FragColor=vec4(mix(deep,sky,f)+sunC*g,1.);
   #include <fog_fragment>
  }`
};

// ---------------------------------------------------------------- the land: how far from the road, how high, how wet
function noise2(seed){
  const h=(x,y)=>{let n=Math.imul(x,374761393)+Math.imul(y,668265263)+seed|0;n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296};
  const v=(x,y)=>{const i=Math.floor(x),j=Math.floor(y);let u=x-i,w=y-j;u=u*u*(3-2*u);w=w*w*(3-2*w);return lerp(lerp(h(i,j),h(i+1,j),u),lerp(h(i,j+1),h(i+1,j+1),u),w)};
  const fbm=(x,y,o)=>{let a=.5,s=0,t=0;for(let i=0;i<(o||4);i++){s+=v(x,y)*a;t+=a;a*=.5;x=x*2.03+17.1;y=y*2.03+9.7}return s/t};
  const ridge=(x,y,o)=>{let a=.5,s=0,t=0;for(let i=0;i<(o||4);i++){const q=1-Math.abs(v(x,y)*2-1);s+=q*q*a;t+=a;a*=.5;x=x*2.07+31.7;y=y*2.07+3.9}return s/t};
  return {v,fbm,ridge};
}

// how far ../autores.js has had to lower the picture on this computer: 1 not at all, .5 as far as it goes. A slow computer
// gets the phones' lighter scenery the next time a circuit is built, and half the trees at once.
const scaleNow=()=>window.AutoRes?window.AutoRes.scale:1;
SS.build=function*(o){
  const trk=o.track,D=o.def,site=SS.places[D.id]||SS.places.other,touch=!!o.touch||scaleNow()<=.7,g=o.group,rnd=MK.rand(hash(D.id)+77),ren=o.renderer;
  const N=trk.N,ds=trk.ds,posAt=o.posAt,pick=a=>a[Math.floor(rnd()*a.length)],rr=(a,b)=>a+(b-a)*rnd();
  const night=!!D.night,lit=night?1:D.tod==='dusk'||site.dusk?.7:0,dens=touch?.5:1;
  const [bx0,bx1,bz0,bz1]=trk.box,cx=(bx0+bx1)/2,cz=(bz0+bz1)/2,span=Math.max(bx1-bx0,bz1-bz0),RR=span/2+2600;
  const nz=noise2(hash(D.id)),made=o.made,L0=300;   // made: pictures to free with the circuit, also when it is given up half built

  // --- the road, as a lookup: which samples are near a point
  const CS=40,cells=new Map(),ck=(i,j)=>i*4096+j;
  for(let i=0;i<N;i++){const k=ck(Math.floor(trk.X[i]/CS),Math.floor(trk.Z[i]/CS));let a=cells.get(k);if(!a)cells.set(k,a=[]);a.push(i)}
  // is (x, z) at least m metres outside the barriers of every stretch of road?
  const offRoad=(x,z,m)=>{const r=(trk.wall+m+6)/CS,i0=Math.floor(x/CS-r),i1=Math.floor(x/CS+r),j0=Math.floor(z/CS-r),j1=Math.floor(z/CS+r);
    for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const a=cells.get(ck(i,j));if(!a)continue;for(const s of a){const dx=x-trk.X[s],dz=z-trk.Z[s],w=(dx*trk.NX[s]+dz*trk.NZ[s]>0?trk.WP[s]:trk.WN[s])+m;if(dx*dx+dz*dz<w*w)return false}}
    return true};
  // things already standing: rows of circles in a grid
  const TS=30,taken=new Map(),tk=(i,j)=>(i+8192)*16384+j+8192;let biggest=8;
  const take=(x,z,r)=>{biggest=Math.max(biggest,r);const k=tk(Math.floor(x/TS),Math.floor(z/TS));let a=taken.get(k);if(!a)taken.set(k,a=[]);a.push([x,z,r])};
  const free=(x,z,r)=>{const q=r+biggest,i0=Math.floor((x-q)/TS),i1=Math.floor((x+q)/TS),j0=Math.floor((z-q)/TS),j1=Math.floor((z+q)/TS);
    for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const a=taken.get(tk(i,j));if(a)for(const t of a){const dx=x-t[0],dz=z-t[1],w=r+t[2];if(dx*dx+dz*dz<w*w)return false}}return true};
  const row=(x,z,w,d,a,fn)=>{const r=Math.min(w,d)/2,l=Math.max(w,d)/2-r,n=Math.max(1,Math.ceil(l/r)),lx=w>=d?Math.cos(a):Math.sin(a),lz=w>=d?-Math.sin(a):Math.cos(a);for(let i=-n;i<=n;i++){const q=n?i/n*l:0;if(fn(x+lx*q,z+lz*q,r)===false)return false}return true};
  const rectOff=(x,z,w,d,a,m)=>{const ca=Math.cos(a),sa=Math.sin(a),nx=Math.max(1,Math.ceil(w/12)),nd=Math.max(1,Math.ceil(d/12));for(let i=0;i<=nx;i++)for(let j=0;j<=nd;j++){const X=(i/nx-.5)*w,Z=(j/nd-.5)*d;if(!offRoad(x+X*ca+Z*sa,z+Z*ca-X*sa,m))return false}return true};

  // --- the grid: fine round the circuit, coarser toward the horizon
  const axis=(lo,hi,c)=>{const s=touch?46:31,a=[],b0=lo-420,b1=hi+420,n=Math.ceil((b1-b0)/s);for(let i=0;i<=n;i++)a.push(lerp(b0,b1,i/n));
    for(let st=s*1.35;a[a.length-1]<c+RR;st*=1.2)a.push(Math.min(c+RR,a[a.length-1]+st));for(let st=s*1.35;a[0]>c-RR;st*=1.2)a.unshift(Math.max(c-RR,a[0]-st));return a};
  const gx=axis(bx0,bx1,cx),gz=axis(bz0,bz1,cz),nx=gx.length,ng=gz.length,fd=new Float32Array(nx*ng),fi=new Uint8Array(nx*ng),fn=new Uint16Array(nx*ng),fh=new Float32Array(nx*ng),fw=new Float32Array(nx*ng);
  for(let j=0;j<ng;j++){
    if(j%4===3)yield;
    const z=gz[j],xs=[];for(let i=0,k=N-1;i<N;k=i++){const a=trk.Z[i],b=trk.Z[k];if((a>z)!==(b>z))xs.push((trk.X[k]-trk.X[i])*(z-a)/(b-a)+trk.X[i])}
    xs.sort((a,b)=>a-b);
    for(let i=0;i<nx;i++){const x=gx[i],q=j*nx+i;let c=0;while(c<xs.length&&xs[c]<x)c++;fi[q]=c&1;
      let bd=1e18,bi=0;for(let s=0;s<N;s+=3){const dx=x-trk.X[s],dz=z-trk.Z[s],d=dx*dx+dz*dz;if(d<bd){bd=d;bi=s}}fd[q]=Math.sqrt(bd);fn[q]=bi}
  }
  // land: layers of hills, each {from, to: metres from the road where it starts and is at full height, h, sc: size of its
  // features, ridge: 0 rounded .. 1 jagged, dir: [bearing, half width in degrees] if it stands on one side only}
  const bearing=(x,z)=>(Math.atan2(x-cx,-(z-cz))*180/PI+360)%360,off=(a,b)=>Math.abs(((a-b)%360+540)%360-180);
  const hill=(x,z,d)=>{let h=0;for(const L of site.land||[]){let k=smooth(L.from,L.to,d);if(!k)continue;
    if(L.dir)k*=1-smooth(L.dir[1]*.6,L.dir[1],off(bearing(x,z),L.dir[0]));if(!k)continue;
    const r=L.ridge||0,s=1/(L.sc||600),q=r?lerp(nz.fbm(x*s,z*s,4),nz.ridge(x*s*.8+9,z*s*.8,5),r):nz.fbm(x*s,z*s,3);h=Math.max(h,L.h*k*(L.flat!=null?lerp(q,1,L.flat):q*1.25))}
    if(site.rise)h=Math.max(h,site.rise(x,z,d,nz,trk.box)||0);return h};
  const cellMax=(touch?46:31)*1.42;
  const wetAt=site.water?(x,z,d,ins,ni)=>site.water({x,z,d,ins:!!ins,dx:x-trk.X[ni],dz:z-trk.Z[ni],cx,cz,bx0,bx1,bz0,bz1,n:nz,b:bearing(x,z)}):null;
  for(let j=0;j<ng;j++){if(j%16===15)yield;for(let i=0;i<nx;i++){const q=j*nx+i,x=gx[i],z=gz[j],d=fd[q];
    fw[q]=wetAt?wetAt(x,z,d,fi[q],fn[q]):-999;
    let h=d<trk.wall+cellMax+(fi[q]?16:4)?0:hill(x,z,d);if(fw[q]>-70)h*=clamp(-fw[q]/70,0,1);fh[q]=h>.8?h:-3}}
  const cellOf=(a,v)=>{let lo=0,hi=a.length-2;while(lo<hi){const m=(lo+hi+1)>>1;if(a[m]<=v)lo=m;else hi=m-1}return lo};
  const sample=(A,x,z)=>{const i=cellOf(gx,x),j=cellOf(gz,z),u=clamp((x-gx[i])/(gx[i+1]-gx[i]),0,1),v=clamp((z-gz[j])/(gz[j+1]-gz[j]),0,1),q=j*nx+i;
    return u+v<=1?A[q]+(A[q+1]-A[q])*u+(A[q+nx]-A[q])*v:A[q+nx+1]+(A[q+nx]-A[q+nx+1])*(1-u)+(A[q+1]-A[q+nx+1])*(1-v)};
  const hAt=(x,z)=>Math.max(0,sample(fh,x,z)),wet=(x,z)=>sample(fw,x,z),dAt=(x,z)=>sample(fd,x,z),inAt=(x,z)=>fi[cellOf(gz,z)*nx+cellOf(gx,x)]===1;

  // --- meshes everything is written into
  const X={x:0,y:0,z:0,c:1,s:0,k:1},home=()=>{X.x=X.y=X.z=X.s=0;X.c=X.k=1};
  const S=Mesher(X,null,rnd),F={},signs=Mesher(X,[1,1],rnd);for(const k in FACES)F[k]=Mesher(X,FACES[k].cell,rnd);
  const shadows=[],sd=o.shadowDir,spin=[],ticks=[];
  const shadeRect=(x,z,w,d,a,h)=>shadows.push([0,x,z,w,d,a,h]),shadeDisc=(x,z,r,h,k)=>shadows.push([1,x,z,r,h||0,k||1]);

  const K={S,F,signs,X,rnd,rr,pick,lit,night,dens,touch,cx,cz,trk,D,hAt,wet,dAt,inAt,offRoad,rectOff,free,take,shadeRect,shadeDisc,nz,box:trk.box,C,dim,mix,span,sun:D.sun,posAt,L:trk.L};
  // where: bearing (0 north, 90 east) and metres beyond the circuit's own edge that way
  K.at=(b,d,side)=>{const a=b*PI/180,ux=Math.sin(a),uz=-Math.cos(a),ox=cx-uz*(side||0),oz=cz+ux*(side||0);let t=0,last=0;for(;t<RR-100;t+=24){const x=ox+ux*t,z=oz+uz*t;if(dAt(x,z)<d||inAt(x,z))last=t}return [ox+ux*(last+24),oz+uz*(last+24)]};
  // straight ahead of the start line: the first thing every driver sees. d metres past the end of the straight
  K.ahead=(d,side)=>{const p=posAt(0,0),ux=Math.cos(p.h),uz=Math.sin(p.h),x0=p.x-uz*(side||0),z0=p.z+ux*(side||0);let t=0,last=0;for(;t<span+900;t+=24)if(dAt(x0+ux*t,z0+uz*t)<Math.min(d,90)||inAt(x0+ux*t,z0+uz*t))last=t;t=last+Math.max(24,d);return [x0+ux*t,z0+uz*t]};
  // the roomiest dry spot inside the lap (or the best one near a point)
  K.room=(near)=>{let b=null,bs=0;for(let j=0;j<ng;j++)for(let i=0;i<nx;i++){const q=j*nx+i;if(!fi[q]||fw[q]>-40)continue;let s=fd[q];if(near)s-=Math.hypot(gx[i]-near[0],gz[j]-near[1])*.12;if(!free(gx[i],gz[j],fd[q]*.5))continue;if(s>bs){bs=s;b=[gx[i],gz[j],fd[q]-trk.wall-6]}}return b};
  // puts a landmark (SS.marks) down, turned to face the circuit. o: s size, a turn (added; or face: an exact one), r the room it needs, y lift
  K.put=(name,p,o)=>{
    if(!p)return null;o=o||{};const m=SS.marks[name],s=(o.s||1)*(m.h>=140&&m.h!==150&&!o.any?1.25:1),r=(o.r||m.r||20)*s;let [x,z]=p;
    if(!o.any){let ok=false;for(let k=0;k<60&&!ok;k++){const a=k*2.4,q=k*9;x=p[0]+Math.cos(a)*q;z=p[1]+Math.sin(a)*q;ok=offRoad(x,z,r+3)&&free(x,z,r)&&(o.wet?wet(x,z)>r*.4:wet(x,z)<-r*.5)}if(!ok)return null}
    const yaw=o.face!=null?o.face:Math.atan2(cx-x,cz-z)+(o.a||0);let y=o.wet||o.any?0:hAt(x,z);if(y>0)y-=Math.min(6,r*.12);
    X.x=x;X.y=y+(o.y||0);X.z=z;X.c=Math.cos(yaw);X.s=Math.sin(yaw);X.k=s;K._at=[x,z,yaw,s];m(K,o);home();take(x,z,r);
    if(!o.wet&&!m.noShade)shadeDisc(x,z,r*(m.shr||.6),(m.h||20)*s);return [x,z,yaw,s]};
  // a separate mesh that keeps turning about its own z axis (wheels, sails, blades), in a landmark's own space
  K.spin=(at,x,y,z,speed,draw,turn)=>{const [ax,az,yaw,s]=at,q={x:X.x,y:X.y,z:X.z,c:X.c,s:X.s,k:X.k};home();const M=Mesher(X,null,rnd);draw(M);Object.assign(X,q);
    const e=new T.Group(),m=new T.Mesh(M.geo(),mats.plain);e.position.set(ax+(x*Math.cos(yaw)+z*Math.sin(yaw))*s,hAt(ax,az)+y*s,az+(z*Math.cos(yaw)-x*Math.sin(yaw))*s);e.rotation.y=yaw+(turn||0);e.scale.setScalar(s);e.add(m);g.add(e);m.rotation.z=rnd()*TAU;spin.push([m,speed]);return e};
  K.group=(draw,tick)=>{const q=Object.assign({},X);home();const M=Mesher(X,null,rnd);draw(M);Object.assign(X,q);const m=new T.Mesh(M.geo(),mats.plain);g.add(m);if(tick)ticks.push((dt,t,cam)=>tick(m,dt,t,cam));return m};
  K.tick=f=>ticks.push(f);K.add=m=>{g.add(m);return m};

  // --- buildings
  const tints=['#6fa9d2','#4585b8','#86c3cc','#5a7fa6','#cfa468','#a4cfe8','#3b6d94','#7fb0a4','#d8e6ee'].map(C);
  const roofs=['#8b8f94','#77716a','#9a948a','#6d747c'].map(C);
  const neon=(site.neon||['#38d6ff','#ff4fd8','#ffd34f','#7a6bff','#4fffb0','#ff6a3d']).map(C),redLamp=C('#ff2a1c');
  // one city building: kind of facade, colour, size, turn. Tall ones get podiums, setbacks, crowns and masts.
  K.block=(x,z,w,d,h,a,st,col,o)=>{
    o=o||{};const M=F[st]||F.apt,y0=hAt(x,z),y=y0>0?y0-Math.max(3,Math.hypot(w,d)*.28):0,H=h+(y0-y),top=pick(roofs),t=rnd();
    if(h>48&&!o.plain){
      if(t<.2){M.box(x,y,z,w*1.4,9+rnd()*8+(y0-y),d*1.4,col,{a,top});M.box(x,y,z,w,H,d,col,{a,top})}
      else if(t<.42){const k=.55+rnd()*.15;M.box(x,y,z,w,H*k,d,col,{a,top});M.box(x,y+H*k,z,w*.76,H*(1-k)*.66,d*.76,col,{a,top,ao:.85});M.box(x,y+H*k+H*(1-k)*.66,z,w*.5,H*(1-k)*.34,d*.5,col,{a,top,ao:.85})}
      else if(t<.56)M.turn(x,y,z,[[w*.52,0],[w*.52,H]],touch?10:14,col,{cap:top});
      else if(t<.68)M.box(x,y,z,w,H,d,col,{a,t:.62+rnd()*.2,top});
      else if(t<.8){M.box(x,y,z,w,H*.9,d,col,{a,open:1});M.box(x,y+H*.9,z,w,H*.16,d,col,{a,t:1,tz:.02,lz:d*.49*(rnd()<.5?1:-1),ao:1})}
      else if(t<.9){const k=w*.27,ca=Math.cos(a),sa=Math.sin(a);M.box(x-k*ca,y,z+k*sa,w*.5,H,d*.9,col,{a,top});M.box(x+k*ca,y,z-k*sa,w*.5,H*(.72+rnd()*.16),d,col,{a,top})}
      else M.box(x,y,z,w,H,d,col,{a,top});
      if(t<.2||t>=.9){S.box(x,y+H,z,w*.5,4+rnd()*4,d*.5,dim(top,.8),{a});if(lit&&rnd()<.6)S.box(x,y+H-.6,z,w+.7,1.5,d+.7,pick(neon),{a,gl:.75*lit,ao:1})}
      if(h>95&&rnd()<.55){const m=10+rnd()*22;S.beam([x,y+H,z],[x,y+H+m,z],.9,C('#9aa2ab'));if(lit)S.box(x,y+H+m,z,1.6,1.6,1.6,redLamp,{gl:3,ao:1})}
      if(lit&&h>70&&rnd()<.34){const c=pick(neon),ca=Math.cos(a),sa=Math.sin(a);for(const s of [-1,1])for(const e of [-1,1]){const px=s*(w/2+.15),pz=e*(d/2+.15);S.box(x+px*ca+pz*sa,y,z+pz*ca-px*sa,.9,H*(t>=.2&&t<.68?.55:.98),.9,c,{a,gl:.75*lit,ao:1})}}
    }else{
      M.box(x,y,z,w,H,d,col,{a,top});
      if(o.tile){const rh=o.rh||Math.min(w,d)*.24;S.house(x,y,z,w,H,d,rh,col,o.tile,{a,hip:rnd()<.7,noWalls:1,eave:.7})}
      else if(h>12){const ca=Math.cos(a),sa=Math.sin(a),q=(rnd()-.5)*w*.4;S.box(x+q*ca,y+H,z-q*sa,w*.32,2.6,d*.4,dim(top,.86),{a});if(rnd()<.4)S.turn(x-q*ca,y+H,z+q*sa,[[1.5,0],[1.5,3],[0,3.8]],6,C('#8a7f74'))}
    }
    row(x,z,w,d,a,take);shadeRect(x,z,w,d,a,h)};
  const fits=(x,z,w,d,a,m,dry)=>wet(x,z)<(dry==null?-14:dry)&&rectOff(x,z,w,d,a,m)&&row(x,z,w*.94,d*.94,a,free);
  // a district on a street grid. at, r: [across, deep], n: at most, h: [edge, centre], st: facades, col: colours, p: how fast it
  // falls away from the middle, gap: street width, rot: turn of the grid, size: [min, max] footprint
  K.city=function*(o){
    if(!o.at)return;const rot=o.rot==null?Math.atan2(cx-o.at[0],cz-o.at[1]):o.rot,ca=Math.cos(rot),sa=Math.sin(rot),[sx,sz]=o.size||[20,36],P=sz+(o.gap||13),cols=(o.col||['#d9dfe5','#b9c6d2','#e6ddcf','#a8b7c4','#cfc6b8']).map(C),tile=o.tile&&o.tile.map(C),R=o.r||[300,200],list=[];
    for(let i=-Math.floor(R[0]/P);i<=R[0]/P;i++)for(let j=-Math.floor(R[1]/P);j<=R[1]/P;j++){const e=Math.hypot(i*P/R[0],j*P/R[1]);if(e<1.02)list.push([i,j,e])}
    list.sort((a,b)=>a[2]-b[2]);let n=0;const max=(o.n||160)*(touch?.75:1);
    for(const [i,j,e] of list){if(n>=max)break;if(rnd()<(o.sparse||.08))continue;
      const X=i*P+(rnd()-.5)*P*.16,Z=j*P+(rnd()-.5)*P*.16,x=o.at[0]+X*ca+Z*sa,z=o.at[1]+Z*ca-X*sa,w=rr(sx,sz),d=rr(sx,sz);
      const k=Math.pow(Math.max(0,1-e),o.p||1.2),h=lerp(o.h[0],o.h[1]*1.25,k)*(rnd()<.16?1.25:.55+rnd()*.5);
      if(Math.abs(x-cx)>RR*.96||Math.abs(z-cz)>RR*.96||!fits(x,z,w,d,rot,6))continue;
      const st=pick(o.st||['glass','office','apt']);
      K.block(x,z,w,d,Math.max(7,h),rot+(rnd()<.12?.3:0),st,dim(pick(st==='glass'&&!o.tint?tints:cols),.86+rnd()*.24),{tile:tile&&h<26?pick(tile):null});if(++n%12===0)yield}
    return n};
  // what the driver sees at the end of each long straight (the start straight is K.ahead's): the landmarks in site.views, one
  // each in turn, longest straight first, with a small district (site.vista) round them. Then the same districts in the
  // roomiest empty spots inside the lap (site.fill of them).
  K.views=function*(){
    const V=site.views||[],st=[],q=i=>((i%N)+N)%N,near=v=>v?(v.homes?K.homes:K.city):null;let a=0;while(a<N&&Math.abs(trk.K[a])<1/700)a++;
    for(let i=a,n=0;i<=a+N;i++){if(i<a+N&&Math.abs(trk.K[q(i)])<1/700){n++;continue}if(n*ds>170){const e=q(i-1),p=posAt(e*ds,0);if(!(e*ds<L0||e*ds>trk.L-60||(e-n)*ds<0))st.push({p,l:n*ds})}n=0}
    st.sort((m,n)=>n.l-m.l);let c=0;
    K.sights=[];for(const {p,l} of st.slice(0,touch?6:9)){yield;
      const v=V.length?V[c%V.length]:null,ux=Math.cos(p.h),uz=Math.sin(p.h),m=v&&SS.marks[v[0]],r=m?(v[1]&&v[1].r||m.r)*((v[1]&&v[1].s)||1)*(m.h>=140&&m.h!==150?1.25:1):30;let at=null;
      const look=(t0,t1,r,sea)=>{for(let t=t0;t<t1&&!at;t+=12)for(const o of [0,22,-22,48,-48]){const x=p.x+ux*t-uz*o,z=p.z+uz*t+ux*o;if(offRoad(x,z,r+4)&&free(x,z,r)&&(sea?wet(x,z)>r*.8:wet(x,z)<-r*.5)){at=[x,z];break}}};
      look(50,440,r);if(!at&&site.water){   // only water that way: a tower on an island of its own
        look(120,520,46,1);if(at){K.sights.push([Math.round(l),'island']);S.turn(at[0],-.4,at[1],[[52,0],[48,1.6],[40,2.4]],22,C(site.shore||'#b9b2a4'),{ao:1});K.put(site.isle||'sail',at,{wet:1,s:.85,r:36,y:2,face:Math.atan2(p.x-at[0],p.z-at[1])});for(let i=0;i<9;i++){const a=i/9*TAU;K.tree('palm',at[0]+Math.cos(a)*42,at[1]+Math.sin(a)*42,1.1)}continue}}
      look(440,1300,r);
      K.sights.push([Math.round(l),v&&v[0],at&&Math.round(Math.hypot(at[0]-p.x,at[1]-p.z))]);if(!at)continue;if(v){const w=K.put(v[0],at,Object.assign({},v[1],{face:Math.atan2(p.x-at[0],p.z-at[1])}));if(w)c++}
      const d=site.vista;yield;if(d)yield* near(d)(Object.assign({r:[210,130],n:30,p:.7},d,{at:[at[0]+ux*(r+60),at[1]+uz*(r+60)],rot:-p.h}))}
    for(let k=0;k<(site.fill==null?3:site.fill);k++){const p=K.room(),d=site.vista;if(!p||p[2]<46||!d)break;const e=Math.min(230,p[2]*.8);yield* near(d)(Object.assign({p:.5},d,{at:p,r:[e,e],n:Math.min(30,Math.round(e/6))}));take(p[0],p[1],p[2]*.4)}};
  // smaller districts all the way round, d metres out, so there is a skyline from every part of the lap
  K.ring=function*(o){for(let b=o.from||0;b<(o.to||360);b+=o.step||30)yield* K.city(Object.assign({r:[230,120],n:34,p:.8},o,{at:K.at(b+(rnd()-.5)*8,o.d+(rnd()-.5)*110),h:[o.h[0],o.h[1]*(.6+rnd()*.6)],from:0,to:0}))};
  // rows of buildings along the road itself, facing it, wherever there is room between the barrier and anything else
  // from / to: part of the lap; h: [low, high]; gap: metres behind the barrier; skip: how often a plot stays empty (a view out)
  K.street=function*(o){
    const cols=o.col.map(C),tile=o.tile&&o.tile.map(C),aw=['#c8382e','#1f5f8a','#e0a42c','#2e7d55','#f1ece0'].map(C),L=trk.L;let n=0;
    for(const side of o.side?[o.side]:[-1,1])for(let s=(o.from||0)*L;s<(o.to||1)*L;){
      const w=rr(...(o.w||[15,27])),d=rr(12,19),i=Math.round((s+w/2)/ds)%N,W=side>0?trk.WP[i]:trk.WN[i],p=posAt(s+w/2,side*(W+(o.gap||8)+d/2)),a=-p.h+(side>0?PI:0);s+=w+1.2;
      if(rnd()<(o.skip||.1)){s+=rr(8,30);continue}
      if(!fits(p.x,p.z,w,d,a,(o.gap||8)*.7,-26))continue;
      const h=rr(o.h[0],o.h[1])*(rnd()<.12?1.5:1),col=dim(pick(cols),.9+rnd()*.2);
      K.block(p.x,p.z,w,d,h,a,pick(o.st),col,{tile:tile?pick(tile):null,plain:h<70});if(++n%8===0)yield;
      const sa=Math.sin(a),ca=Math.cos(a),f=d/2,F0=(X,Z)=>[p.x+X*ca+Z*sa,p.z+Z*ca-X*sa];
      {const q=F0(0,f+.1);S.box(q[0],0,q[1],w*.94,3.5,.35,C('#22282f'),{a,ao:1});   // shop windows
        const m=Math.max(2,Math.round(w/4.2)),pw=w*.9/m;for(let k=0;k<m;k++){const X0=(k-m/2)*pw+.25,X1=X0+pw-.5,P0=F0(X0,f+.32),P1=F0(X1,f+.32),c=lit?C(pick(['#ffd9a0','#ffe9c8','#ffc27a','#bfe0ff','#ffd0b0'])):C('#6f8ea6'),gl=lit&&rnd()>.18?lit*(.2+rnd()*.5):0;
          S.quad([P0[0],.5,P0[1]],[P1[0],.5,P1[1]],[P1[0],2.9,P1[1]],[P0[0],2.9,P0[1]],sa,0,ca,dim(c,.6),c,gl,0,0,0,0)}}
      if(rnd()<.7){const q=F0(0,f+1);S.box(q[0],3.3,q[1],w*.9,.35,2.2,pick(aw),{a,ao:1})}
      if(lit&&o.signs&&rnd()<.55){const q=F0((rnd()-.5)*w*.6,f+.6),y=5+rnd()*5,H=5+rnd()*8,c=pick(neon);S.box(q[0],y-.4,q[1],2.3,H+.8,.6,C('#14161c'),{a,ao:1});
        const nb=Math.floor(H/1.7);for(let k=0;k<nb;k++)S.box(q[0],y+k*1.7+.2,q[1],1.5,1.15,.9,k%3===2?C('#fff2d0'):c,{a,ao:1,gl:.7*lit});for(const e of [-1,1]){const r=F0((q[0]-p.x)*ca-(q[1]-p.z)*sa+e*1.15,f+.6);S.box(r[0],y-.4,r[1],.22,H+.8,.8,c,{a,ao:1,gl:.9*lit})}}}
    return n};
  // small houses with pitched roofs, scattered over a patch of land (hillside towns, villages)
  K.homes=function*(o){
    const wall=o.wall.map(C),roof=o.roof.map(C),R=o.r,sz=o.size||[8,13];let c=0;
    for(let t=0;t<o.n*5&&c<o.n*(touch?.7:1);t++){const a=rnd()*TAU,q=Math.sqrt(rnd()),x=o.at[0]+Math.cos(a)*q*R[0],z=o.at[1]+Math.sin(a)*q*R[1],w=rr(...sz),d=w*rr(.62,.85),h=rr(...(o.h||[4,7])),y0=hAt(x,z);
      if(o.up&&y0<o.up)continue;const e=6,gxh=hAt(x+e,z)-hAt(x-e,z),gzh=hAt(x,z+e)-hAt(x,z-e),turn=Math.hypot(gxh,gzh)>.6?Math.atan2(-gxh,-gzh):o.a==null?rnd()*PI:o.a+(rnd()-.5)*.3;
      if(!fits(x,z,w,d,turn,5))continue;const y=y0>0?y0-5:0,H=h+(y0-y),cw=dim(pick(wall),.88+rnd()*.2);
      if(o.flat)(o.st?F[o.st]:S).box(x,y,z,w,H,d,cw,{a:turn,top:pick(roof)});else{(o.st?F[o.st]:F.euro).box(x,y,z,w,H,d,cw,{a:turn,open:1});S.house(x,y,z,w,H,d,d*(o.pitch||.42),cw,dim(pick(roof),.85+rnd()*.3),{a:turn,hip:o.hip&&rnd()<.6,noWalls:!!o.hip,eave:.6})}
      if(!o.flat&&!o.hip)S.house(x,y+H-.02,z,w,.02,d,d*(o.pitch||.42),cw,dim(pick(roof),.9),{a:turn,eave:0});
      take(x,z,Math.max(w,d)*.55);shadeRect(x,z,w,d,turn,h+2);if(++c%12===0)yield}
    return c};

  // --- trees: one shape per kind, drawn many times
  const TREE={
    pine(M){const b=C('#4a3524'),lo=C('#16351d'),hi=C('#35683a');M.turn(0,0,0,[[.32,0],[.2,3]],5,b,{cap:false});for(const [y,r,h] of [[1.7,2.7,4.2],[4.2,2.1,3.6],[6.7,1.45,3.4]])M.turn(0,y,0,[[r,0],[r*.5,h*.5],[0,h]],7,t=>mix(lo,hi,t),{cap:false})},
    fir(M){const lo=C('#142f1b'),hi=C('#2f5f38');M.turn(0,.4,0,[[2.6,0],[1.5,4.4],[0,10]],5,t=>mix(lo,hi,t),{cap:false})},
    firFar(M){const lo=C('#142f1b'),hi=C('#2f5f38');M.turn(0,.4,0,[[2.5,0],[0,10]],5,t=>mix(lo,hi,t),{cap:false})},
    cypressFar(M){const lo=C('#1b3a20'),hi=C('#456b34');M.turn(0,.3,0,[[.8,0],[1.1,3.6],[0,10]],4,t=>mix(lo,hi,t),{cap:false})},
    stoneFar(M){const lo=C('#24491f'),hi=C('#5b8a3a');M.beam([0,0,0],[.5,6,0],.55,C('#6a4a34'));M.turn(.4,6,0,[[1.2,0],[3.8,1.2],[.1,2.9]],6,t=>mix(lo,hi,t),{cap:false})},
    bushFar(M){const lo=C('#33502a'),hi=C('#7d9550');M.turn(.3,0,.1,[[1.5,0],[1.4,.8],[.1,1.6]],5,t=>mix(lo,hi,t),{cap:false})},
    oak(M){const b=C('#54402c'),lo=C('#1f4a1e'),hi=C('#6a9a3c'),c=t=>mix(lo,hi,Math.pow(t,.8));M.turn(0,0,0,[[.42,0],[.3,3.4]],5,b,{cap:false});M.ball(0,5.6,0,2.9,c,{seg:7,sy:.86});M.ball(1.9,4.7,.7,1.9,c,{seg:5,sy:.85});M.ball(-1.5,4.8,-.9,2.1,c,{seg:5,sy:.85})},
    oakFar(M){const lo=C('#1f4a1e'),hi=C('#6a9a3c');M.turn(0,1.4,0,[[1.1,0],[3.3,2.6],[2.5,5.4],[.1,7]],5,t=>mix(lo,hi,t),{cap:false})},
    palm(M){const b=C('#8a7258'),lo=C('#2b5a24'),hi=C('#76a63e');M.beam([0,0,0],[.35,4.2,0],.46,b);M.beam([.35,4.2,0],[1,8.4,.1],.36,b);
      for(let i=0;i<9;i++){const a=i/9*TAU+.2,q=(r,y)=>[1+Math.cos(a)*r,y,.1+Math.sin(a)*r],w=[-Math.sin(a)*.5,Math.cos(a)*.5],pt=[q(0,8.4),q(1.5,9.3),q(3,8.8),q(4.1,7.3)],ww=[.4,1,.8,.05];
        for(let k=0;k<3;k++){const A=pt[k],B=pt[k+1],u=ww[k],v=ww[k+1];for(const s of [1,-1])M.quad([A[0]-w[0]*u,A[1],A[2]-w[1]*u],[B[0]-w[0]*v,B[1],B[2]-w[1]*v],[B[0]+w[0]*v,B[1],B[2]+w[1]*v],[A[0]+w[0]*u,A[1],A[2]+w[1]*u],0,s,0,s>0?mix(lo,hi,.4+k*.3):lo,s>0?mix(lo,hi,.6+k*.2):lo,0,0,0,0,0)}}},
    palmFar(M){const b=C('#8a7258'),c=C('#4f8230'),d=C('#35662a');M.beam([0,0,0],[1,8.4,.1],.4,b);for(let i=0;i<6;i++){const a=i/6*TAU,x=Math.cos(a),z=Math.sin(a);M.quad([1-z*.5,8.6,.1+x*.5],[1+x*2.4-z*.9,9.1,.1+z*2.4+x*.9],[1+x*4,7.3,.1+z*4],[1+z*.3,8.5,.1-x*.3],0,1,0,c,d,0,0,0,0,0);M.quad([1-z*.5,8.5,.1+x*.5],[1+x*2.4-z*.9,9,.1+z*2.4+x*.9],[1+x*4,7.2,.1+z*4],[1+z*.3,8.4,.1-x*.3],0,-1,0,d,d,0,0,0,0,0)}},
    cypress(M){const lo=C('#1b3a20'),hi=C('#456b34');M.turn(0,.3,0,[[.5,0],[1.15,2.2],[1,5.5],[0,10]],6,t=>mix(lo,hi,t),{cap:false})},
    stone(M){const b=C('#6a4a34'),lo=C('#24491f'),hi=C('#5b8a3a');M.beam([0,0,0],[.5,6,0],.5,b);M.beam([.4,4.6,0],[-1.2,6.6,.4],.26,b);M.ball(.4,7.4,0,3.9,t=>mix(lo,hi,t),{seg:9,sy:.36})},
    cactus(M){const c=C('#4e7a45');M.turn(0,0,0,[[.42,0],[.46,2],[.4,5],[.1,5.5]],7,c);M.beam([0,2.2,0],[1.3,2.5,0],.5,c);M.turn(1.3,2.3,0,[[.32,0],[.3,1.9],[.08,2.2]],6,c);M.beam([0,2.9,0],[-1.2,3.1,.2],.45,c);M.turn(-1.2,2.9,.2,[[.28,0],[.27,1.3],[.08,1.6]],6,c)},
    bush(M){const lo=C('#33502a'),hi=C('#7d9550');M.ball(0,.7,0,1.3,t=>mix(lo,hi,t),{seg:6,sy:.75,from:.3});M.ball(1,.5,.5,.8,t=>mix(lo,hi,t),{seg:5,sy:.75,from:.3})}
  };
  const woods=[],wood={},FAR={oak:'oakFar',pine:'fir',fir:'firFar',palm:'palmFar',cypress:'cypressFar',stone:'stoneFar',bush:'bushFar'},near=touch?45:62;
  K.tree=(k,x,z,s,tint)=>{const far=dAt(x,z);if(FAR[k]&&far>near)k=FAR[k];if(k==='fir'&&far>200)k='firFar';(wood[k]||(wood[k]=[])).push([x,z,s,tint||[1,1,1]]);if(dAt(x,z)<330)shadeDisc(x,z,2.6*s,(k.startsWith('palm')?8:5)*s,.8)};
  // a wood: n trees of these kinds between near and far metres from the barrier side, in clumps (thick 0..1), on dry open ground
  K.forest=function*(o){
    const kinds=o.kinds,near=o.near==null?9:o.near,far=o.far||900,th=o.thick==null?.5:o.thick,sc=o.sc||170,n=o.n*(touch?.42:1);let c=0;
    for(let t=0;t<n*7&&c<n;t++){
      if(t%200===199)yield;let x,z;if(rnd()<(o.edge==null?.5:o.edge)){const i=Math.floor(rnd()*N),sd=rnd()<.5?-1:1,l=sd*((sd>0?trk.WP[i]:trk.WN[i])+near+Math.pow(rnd(),1.6)*150);x=trk.X[i]+trk.NX[i]*l;z=trk.Z[i]+trk.NZ[i]*l}
      else{x=rr(bx0-far,bx1+far);z=rr(bz0-far,bz1+far)}
      if(o.in&&!o.in(x,z))continue;if(nz.fbm(x/sc+40,z/sc,2)<1-th*1.05+(rnd()-.5)*.1)continue;
      const h=hAt(x,z);if(o.max&&h>o.max)continue;if(!offRoad(x,z,near)||wet(x,z)>-6||!free(x,z,2.6))continue;
      const k=pick(kinds),s=rr(...(o.s||[.75,1.4])),v=.82+rnd()*.34;K.tree(k,x,z,s,[v*(.94+rnd()*.14),v,v*(.88+rnd()*.14)]);if(rnd()<.35)take(x,z,1.4);c++}
    return c};
  // one row of trees along both sides of the road
  K.avenue=(kind,step,gap,o)=>{o=o||{};for(let s=0;s<trk.L;s+=step){const i=Math.round(s/ds)%N;for(const sd of [-1,1]){const p=posAt(s,sd*((sd>0?trk.WP[i]:trk.WN[i])+gap));if(offRoad(p.x,p.z,gap-.6)&&wet(p.x,p.z)<-4&&free(p.x,p.z,1.2)&&rnd()>(o.skip||.1)){K.tree(kind,p.x,p.z,rr(...(o.s||[.95,1.25])));take(p.x,p.z,1)}}}};
  // boats: moored in rows or scattered over the water. kind yacht | sail
  K.boats=o=>{let c=0;for(let t=0;t<o.n*14&&c<o.n*(touch?.6:1);t++){const x=o.at?o.at[0]+(rnd()-.5)*2*o.r:rr(bx0-700,bx1+700),z=o.at?o.at[1]+(rnd()-.5)*2*o.r:rr(bz0-700,bz1+700),d=dAt(x,z);if(wet(x,z)<(o.off||14)||d>(o.max||620)||!free(x,z,(o.s||1)*10))continue;
    const s=(o.s||1)*rr(.7,1.5);X.x=x;X.y=0;X.z=z;const a=o.a==null?rnd()*TAU:o.a+(rnd()-.5)*.12;X.c=Math.cos(a);X.s=Math.sin(a);X.k=s;SS.marks[o.kind||'yacht'](K,{});home();take(x,z,s*11);c++}return c};

  // --- materials (after look: they depend on the light)
  const fsz=touch?256:512,env=touch||night?null:{};   // no reflections in the windows on phones, or after dark (they hardly show, and cost a lot)
  const mats={plain:keep('plain',()=>plainMat())};
  K.mats=mats;

  // --- the ground: hills, then shore, then water, cut from the same grid
  const pal=site.pal||{},cLow=C(pal.low||D.ground),cMid=C(pal.mid||pal.low||D.ground),cRock=C(pal.rock||'#7d7468'),cTop=C(pal.top||'#f4f7fb'),snow=pal.snow||0;
  {
    const M=Mesher(X,[1,1],rnd),id=new Int32Array(nx*ng).fill(-1),cc=[0,0,0];
    const V=(i,j)=>{const q=j*nx+i;if(id[q]>=0)return id[q];const h=fh[q],l=fh[q-(i?1:0)],r=fh[q+(i<nx-1?1:0)],u=fh[q-(j?nx:0)],w=fh[q+(j<ng-1?nx:0)];
      const sx=(r-l)/((gx[Math.min(nx-1,i+1)]-gx[Math.max(0,i-1)])||1),sz=(w-u)/((gz[Math.min(ng-1,j+1)]-gz[Math.max(0,j-1)])||1),k=1/Math.hypot(sx,1,sz),st=1-k,t=nz.fbm(gx[i]/210,gz[j]/210,3);
      let c=mix(cLow,cMid,clamp(t*1.5-.25+h/(pal.fade||400),0,1));c=mix(c,cRock,smooth(pal.steep||.1,(pal.steep||.1)*2.6,st+(t-.5)*.06));if(snow)c=mix(c,cTop,smooth(snow*.82,snow*1.25,h+(t-.5)*snow*.5)*(1-smooth(.34,.62,st)*.75));
      c=dim(c,1.05+t*.5);return (id[q]=M.v(gx[i],h,gz[j],-sx*k,k,-sz*k,c,0,gx[i]/130,gz[j]/130))};
    for(let j=0;j<ng-1;j++){if(j%8===7)yield;for(let i=0;i<nx-1;i++){const q=j*nx+i,a=fh[q],b=fh[q+1],c=fh[q+nx],d=fh[q+nx+1];
      if(a>0||b>0||c>0){M.tri(V(i,j),V(i,j+1),V(i+1,j))}if(b>0||c>0||d>0){M.tri(V(i+1,j),V(i,j+1),V(i+1,j+1))}}}
    yield;
    if(M.tris){const m=new T.Mesh(M.geo(),keep('land',()=>plainMat({map:grain()})));g.add(m);K.terrain=m}
  }
  const cut=function*(lim,y,col){const M=Mesher(X,null,rnd),up=(p)=>M.v(p[0],y,p[1],0,1,0,col,0);
    const clip=(t)=>{const o=[];for(let k=0;k<3;k++){const a=t[k],b=t[(k+1)%3],u=a[2]-lim,v=b[2]-lim;if(u>0)o.push(a);if((u>0)!==(v>0)){const f=u/(u-v);o.push([lerp(a[0],b[0],f),lerp(a[1],b[1],f)])}}for(let k=2;k<o.length;k++)M.tri(up(o[0]),up(o[k-1]),up(o[k]))};
    for(let j=0;j<ng-1;j++){if(j%6===5)yield;for(let i=0;i<nx-1;i++){const q=j*nx+i,p=(a,b)=>[gx[i+a],gz[j+b],fw[q+a+b*nx]],a=p(0,0),b=p(1,0),c=p(0,1),d=p(1,1);if(a[2]<=lim&&b[2]<=lim&&c[2]<=lim&&d[2]<=lim)continue;clip([a,c,b]);clip([b,c,d])}}
    return M};
  let water=null;
  if(site.water){
    const M=yield* cut(-(site.beach||7),.012,C(site.shore||'#b9b2a4'));
    if(M.tris){const m=new T.Mesh(M.geo(),mats.plain);g.add(m)}
    yield;const W=yield* cut(0,.03,[1,1,1]);
    if(W.tris){const l=Math.hypot(...D.sun)||1,m=keep('water',()=>new T.ShaderMaterial({uniforms:T.UniformsUtils.merge([T.UniformsLib.fog,{uT:{value:0},far:{value:0},deep:{value:new T.Color()},sunD:{value:new T.Vector3()},sunC:{value:new T.Color()},mid:{value:new T.Vector3()},env:{value:null},rip:{value:null}}]),vertexShader:WATER.v,fragmentShader:WATER.f,fog:true,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-4})),u=m.uniforms;
      yield;u.rip.value=ripples();yield;u.far.value=site.skyR||span/2+700;u.deep.value.set(site.deep||'#1f5f86');u.sunD.value.set(D.sun[0]/l,D.sun[1]/l,D.sun[2]/l);u.sunC.value.set(night?'#1c2230':D.sunCol);u.mid.value.set(cx,4,cz);
      water=new T.Mesh(W.geo(),m);water.visible=false;g.add(water)}
  }
  // a picture of everything round a point, for reflections. It is stored as it looks on screen, so no shader is built twice.
  // One face at a time, with a rest after each.
  const bake=function*(size,y){const rt=new T.WebGLCubeRenderTarget(size,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter});rt.texture.encoding=T.sRGBEncoding;made.push(rt);
    const cam=new T.CubeCamera(3,8000,rt);cam.position.set(cx,y,cz);cam.updateMatrixWorld(true);o.sky.position.set(cx,0,cz);
    for(let f=0;f<6;f++){rt.texture.generateMipmaps=f===5;ren.setRenderTarget(rt,f);ren.render(o.scene,cam.children[f]);ren.setRenderTarget(null);yield}
    return rt.texture};
  if(env)env.tex=yield* bake(128,60);
  for(const k in FACES){const id=k+(lit?'n':'d')+(env?1:0);if(!kept[id]){const f=yield* face(k,fsz,lit>0);keep(id,()=>faceMat(k,f,lit>0,!!env))}
    const m=mats[k]=kept[id];if(night)m.color.setRGB(.34,.37,.46);else if(lit)m.color.setRGB(.8,.78,.82);if(lit)m.emissiveIntensity=night?1.1:.7;if(env){m.envMap=env.tex;m.reflectivity=k==='glass'?.25:.1}else if(!lit)m.color.setRGB(1.2,1.2,1.2)}

  // --- beside the road: pits, stands, signs
  yield* trackside(K,o,{take,row,fits,offRoad,rectOff,mats,ticks,night,lit,touch,site,rnd,rr});

  // --- the place itself
  yield* K.views();yield* site.make(K);home();

  // --- into the scene
  const sq=span+1500,put=function*(M,mat){yield;if(!M.tris)return;for(const q of M.pieces(cx-sq/2,cz-sq/2,sq)){const m=new T.Mesh(q,mat);m.matrixAutoUpdate=false;m.updateMatrix();g.add(m)}};
  yield* put(S,mats.plain);for(const k in F)yield* put(F[k],mats[k]);
  {
    const names=[D.s.toUpperCase(),D.s.toUpperCase(),'SLIPSTREAM','APEX','LIGHTS OUT','FULL THROTTLE','BRAKE LATE','PIT LANE'],cs=[['#c8102e','#ffffff'],['#f4f5f7','#12203c'],['#0d1b3d','#ffffff'],['#11161f','#3fd2ff'],['#c8102e','#ffffff'],['#ffd21f','#15161a'],['#f4f5f7','#c8102e'],['#12203c','#ffd21f']];
    const t=pic(1024,512,(c,w,h)=>{for(let i=0;i<8;i++){const x=(i%2)*512,y=(i>>1)*128,[b,f]=cs[i];c.fillStyle=b;c.fillRect(x,y,512,128);c.fillStyle='rgba(0,0,0,.14)';c.beginPath();c.moveTo(x+400,y);c.lineTo(x+512,y);c.lineTo(x+512,y+128);c.lineTo(x+330,y+128);c.fill();c.fillStyle=f;let s=78;do{c.font='900 italic '+s+'px Titillium Web, Arial, sans-serif';s-=4}while(c.measureText(names[i]).width>460&&s>24);c.textAlign='center';c.textBaseline='middle';c.fillText(names[i],x+256,y+68)}},{an:8,clamp:1});
    yield* put(signs,new T.MeshLambertMaterial(Object.assign({map:t},lit?{emissive:0xffffff,emissiveMap:t,emissiveIntensity:.55*lit}:{})));
  }
  {const M4=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),p=new T.Vector3(),s=new T.Vector3(),col=new T.Color();let total=0;
    for(const k in wood){yield;const L=wood[k];const M=Mesher({x:0,y:0,z:0,c:1,s:0,k:1},null,rnd);TREE[k](M);const one=M.geo(),n=L.length>500?3:L.length>120?2:1,bin=[];
      for(const t of L){const b=clamp(Math.floor((t[0]-cx+sq/2)/sq*n),0,n-1)+n*clamp(Math.floor((t[1]-cz+sq/2)/sq*n),0,n-1);(bin[b]||(bin[b]=[])).push(t)}
      for(const B of bin){if(!B)continue;for(let i=B.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1)),t=B[i];B[i]=B[j];B[j]=t}const h=new T.BufferGeometry();for(const a in one.attributes)h.setAttribute(a,one.attributes[a]);h.setIndex(one.index);h.boundingSphere=around(B,t=>[t[0],hAt(t[0],t[1])+6,t[1]]);h.boundingSphere.radius+=30;
        const im=new T.InstancedMesh(h,mats.plain,B.length);im.frustumCulled=true;woods.push([im,B.length]);
        B.forEach(([x,z,r,t],i)=>{M4.compose(p.set(x,hAt(x,z)-.15,z),q.setFromEuler(e.set((rnd()-.5)*.08,rnd()*TAU,(rnd()-.5)*.08)),s.set(r*(.9+rnd()*.2),r,r*(.9+rnd()*.2)));im.setMatrixAt(i,M4);im.setColorAt(i,col.setRGB(t[0],t[1],t[2]))});g.add(im)}
      total+=L.length}
    K.trees=total}
  yield* overlay(K,g,{shadows,sd,night,touch,bx0,bx1,bz0,bz1,made,clear:o.clear,lamps:o.lamps});
  if(water){water.material.uniforms.env.value=yield* bake(touch?256:512,9);water.visible=true;ticks.push((dt,t)=>{water.material.uniforms.uT.value=t})}

  let time=0,check=0,thin=false;
  return {
    tick(dt,cam){time+=dt;if((check-=dt)<0){check=1.5;const k=scaleNow(),t=thin?k<.85:k<=.6;if(t!==thin){thin=t;for(const [m,n] of woods)m.count=t?Math.ceil(n/2):n}}
      for(const [m,v] of spin)m.rotation.z+=v*dt;for(const f of ticks)f(dt,time,cam)},
    solid(x,z,r){return !free(x,z,r==null?2:r)},
    sees(x0,z0,x1,z1){const d=Math.hypot(x1-x0,z1-z0),n=Math.ceil(d/5);for(let i=1;i<n;i++)if(!free(lerp(x0,x1,i/n),lerp(z0,z1,i/n),Math.min(2.5,.5+Math.min(i,n-i)*1.2)))return false;return true},hAt,wet,K,
    dispose(){for(const r of made)r.dispose()}
  };
};
function C2(r,g,b){return new T.Color(r,g,b)}

// One see-through layer over the ground and the road: every shadow of the place painted in one picture, or, at night, the
// pools of light under the masts.
function* overlay(K,g,e){
  const pad=300,x0=e.bx0-pad,x1=e.bx1+pad,z0=e.bz0-pad,z1=e.bz1+pad,w=x1-x0,d=z1-z0,big=e.touch?1024:2048,W=w>=d*.7?big:big/2,H=d>=w*.7?big:big/2,sx=W/w,sz=H/d,c=document.createElement('canvas');c.width=W;c.height=H;
  const q=c.getContext('2d');q.fillStyle='#000';q.fillRect(0,0,W,H);q.setTransform(sx,0,0,sz,-x0*sx,-z0*sz);
  if(e.night){
    q.globalCompositeOperation='lighten';
    for(const [x,z] of e.lamps||[]){const r=30,k=q.createRadialGradient(x,z,0,x,z,r);k.addColorStop(0,'rgba(255,255,255,.5)');k.addColorStop(.45,'rgba(255,255,255,.2)');k.addColorStop(1,'rgba(255,255,255,0)');q.fillStyle=k;q.fillRect(x-r,z-r,r*2,r*2)}
  }else{
    const [ux,uz]=e.sd;q.fillStyle='rgb(122,122,122)';q.strokeStyle='rgb(122,122,122)';
    let c=0;for(const s of e.shadows){if(++c%60===0){ink(q);yield}
      const h=Math.min(s[s[0]?4:6],170),X=ux*h,Z=uz*h;q.beginPath();
      if(s[0]){const [,x,z,r,hh,k]=s;q.lineCap='round';q.lineWidth=r*2;q.globalAlpha=k;if(k<1){q.ellipse(x+X,z+Z,r*1.15,r*1.15,0,0,TAU);q.fill();q.lineWidth=.7*r/2.6;q.moveTo(x,z);q.lineTo(x+X,z+Z);q.stroke()}else{q.moveTo(x,z);q.lineTo(x+X+.01,z+Z);q.stroke()}q.globalAlpha=1}
      else{const [,x,z,bw,bd,a]=s,ca=Math.cos(a),sa=Math.sin(a),P=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>{const A=i*(bw/2+.8),B=j*(bd/2+.8);return [x+A*ca+B*sa,z+B*ca-A*sa]}),all=P.concat(P.map(p=>[p[0]+X,p[1]+Z]));
        all.sort((m,n)=>m[0]-n[0]||m[1]-n[1]);const cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),half=l=>{const o=[];for(const p of l){while(o.length>1&&cr(o[o.length-2],o[o.length-1],p)<=0)o.pop();o.push(p)}o.pop();return o},hull=half(all).concat(half(all.slice().reverse()));
        hull.forEach((p,i)=>i?q.lineTo(p[0],p[1]):q.moveTo(p[0],p[1]));q.closePath();q.fill()}
    }
  }
  ink(q);yield;const t=new T.CanvasTexture(c);t.anisotropy=2;e.made.push(t);
  // only the squares with something painted in them are drawn: laying it over all the ground would cost a layer of the whole screen
  const n=48,k=4,sm=document.createElement('canvas');sm.width=sm.height=n*k;const qs=sm.getContext('2d',{willReadFrequently:true});qs.imageSmoothingQuality='high';qs.drawImage(c,0,0,n*k,n*k);
  const px=qs.getImageData(0,0,n*k,n*k).data,geo=new T.PlaneGeometry(w,d,n,n).rotateX(-PI/2),old=geo.index.array,ix=[];
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){let on=false;for(let v=-1;v<=k&&!on;v++)for(let u=-1;u<=k&&!on;u++){const X=i*k+u,Y=j*k+v;if(X>=0&&Y>=0&&X<n*k&&Y<n*k)on=px[(Y*n*k+X)*4]>1}if(on)for(let e2=0;e2<6;e2++)ix.push(old[(j*n+i)*6+e2])}
  geo.setIndex(ix);
  const m=new T.Mesh(geo,new T.MeshBasicMaterial(e.night?{color:C2(.17,.155,.12),alphaMap:t,transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}:{color:C2(.012,.018,.035),alphaMap:t,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
  m.position.set((x0+x1)/2,.034,(z0+z1)/2);m.renderOrder=1;g.add(m);
}

// Pits, grandstands full of fans, footbridges, big screens and boards, in the same few meshes as the buildings.
function* trackside(K,o,e){
  const {S,F,X,signs,trk,posAt,C,rr,lit,touch}=K,{take,row,rectOff}=e,rnd=K.rnd,seats=[],inSide=o.inSide,L=trk.L,ds=trk.ds,N=trk.N;
  const home=()=>{X.x=X.y=X.z=X.s=0;X.c=X.k=1},wAt=(s,sd)=>{const i=((Math.round(s/ds)%N)+N)%N;return sd>0?trk.WP[i]:trk.WN[i]};
  const steel=C('#c9ced4'),dark=C('#23272e'),deck=C('#aab0b8'),white=C('#eef1f4'),tcols=o.teams.map(t=>C(t.c));
  const sign=(k,a,b,c,d,nx,ny,nz)=>{const u=(k%2)*.5,v=1-((k>>1)+1)*.25,B=p=>[p[0]-nx*.06,p[1],p[2]-nz*.06];S.quad(B(a),B(b),B(c),B(d),-nx,-ny,-nz,dark,dark,0,0,0,0,0);signs.quad(a,b,c,d,nx,ny,nz,white,white,0,u+.002,v+.004,u+.498,v+.246)};
  // one 20 m piece of grandstand at s metres round the lap; back: which row of the crowd starts, two: a second tier
  const stand=(s,sd,two,seatC)=>{
    const depth=two?17:10.5,lat=sd*(wAt(s,sd)+3.4),p=posAt(s,lat),q=posAt(s,sd*(wAt(s,sd)+3.4+depth/2));
    if(!rectOff(q.x,q.z,20,depth-1,-p.h,1.6)||K.wet(q.x,q.z)>-10||!row(q.x,q.z,19,depth-1,-p.h,K.free))return false;
    row(q.x,q.z,20,depth,-p.h,take);K.shadeRect(q.x,q.z,20,depth,-p.h,two?13:8.5);
    X.x=p.x;X.y=0;X.z=p.z;X.c=Math.cos(-p.h);X.s=Math.sin(-p.h);X.k=1;
    const tiers=two?[[0,1.5,9],[8.6,7.4,8]]:[[0,1.3,9]],step=.92,rise=.52,sk=touch?1.05:.66;
    for(const [z0,y0,rows] of tiers){
      S.quad([-10,0,sd*z0],[10,0,sd*z0],[10,y0,sd*z0],[-10,y0,sd*z0],0,0,-sd,deck,deck,0,0,0,0,0);
      for(let r=0;r<rows;r++){const z=sd*(z0+r*step),y=y0+r*rise,z2=sd*(z0+(r+1)*step);
        S.quad([-10,y,z],[10,y,z],[10,y,z2],[-10,y,z2],0,1,0,deck,deck,0,0,0,0,0);S.quad([-10,y,z2],[10,y,z2],[10,y+rise,z2],[-10,y+rise,z2],0,0,-sd,seatC,seatC,0,0,0,0,0);
        for(let x=-9.4;x<9.6;x+=sk)if(rnd()<.8){const zz=z+sd*.5;seats.push({x:X.x+x*X.c+zz*X.s,y:y+.36,z:X.z+zz*X.c-x*X.s})}}
      const zb=sd*(z0+rows*step),yb=y0+rows*rise;
      S.box(0,0,zb+sd*.2,20,yb+1.2,.4,steel);for(const x of [-10,10])S.quad([x,0,sd*z0],[x,0,zb],[x,yb,zb],[x,y0,sd*z0],Math.sign(x),0,0,dark,deck,0,0,0,0,0)}
    const back=two?16.2:8.6,ry=two?15.4:8.6;
    S.quad([-10.1,ry+1.1,-sd*1.2],[10.1,ry+1.1,-sd*1.2],[10.1,ry,sd*back],[-10.1,ry,sd*back],0,1,0,white,white,0,0,0,0,0);S.quad([-10.1,ry+1,-sd*1.2],[10.1,ry+1,-sd*1.2],[10.1,ry-.1,sd*back],[-10.1,ry-.1,sd*back],0,-1,0,steel,steel,lit*.1,0,0,0,0);
    S.box(0,ry+.3,-sd*1.25,20.2,1.1,.25,seatC,{ao:1,gl:lit*.7});for(const x of [-9.6,0,9.6]){S.beam([x,0,sd*back],[x,ry,sd*back],.42,steel);S.beam([x,ry-3,sd*back],[x,ry+.7,sd*back*.35],.24,steel)}
    home();return true};
  // the main straight: two tiers across from the pits
  const seatA=C(e.site.seats||'#2f63c9'),seatB=C(e.site.seats2||'#d8393a');
  for(const [a,b] of [[-175,-35],[30,170]])for(let s=a;s<b;s+=20){stand(s+10,-inSide,true,seatA);yield}
  {// pits: a garage a team, glass above, a roof that hangs over, a control tower with the circuit's name
    const pb=posAt(-60,inSide*(wAt(-60,inSide)+9)),mid=posAt(-60,inSide*(wAt(-60,inSide)+16));
    if(rectOff(mid.x,mid.z,150,13,-pb.h,3)&&K.wet(mid.x,mid.z)<-12){
      row(mid.x,mid.z,152,16,-pb.h,take);K.shadeRect(mid.x,mid.z,150,14,-pb.h,11);trk.garages=true;   // weekend.js runs its pit lane past them
      X.x=pb.x;X.z=pb.z;X.c=Math.cos(-pb.h);X.s=Math.sin(-pb.h);const sd=inSide;
      S.box(0,0,sd*7,150,4.6,14,C('#d5dae0'));F.glass.box(0,4.6,sd*7.6,150,4.4,12.6,C('#dfe9f2'),{top:C('#aab3bc'),ao:1});S.box(0,9,sd*6,152,.55,18,white,{ao:1});S.box(0,9.55,sd*7,146,.8,.5,C('#ff3b30'),{ao:1,gl:lit});
      S.box(0,4.5,-sd*.9,150,.3,2.2,steel,{ao:1});
      tcols.forEach((c,k)=>{const x=-66+k*13.2;S.box(x,0,-sd*.03,10.6,3.4,.12,C('#14171c'),{ao:1,gl:0});S.box(x,3.4,-sd*.1,12.4,1,.2,c,{ao:1,gl:lit*.6});S.box(x,2.9,-sd*.06,9.6,.22,.14,C('#fff3d6'),{ao:1,gl:lit?1.3:.25})});
      for(const x of [-79,79]){F.glass.box(x,0,sd*7,9,x<0?22:15,12,C('#dfe9f2'),{top:C('#c3cad1')});if(x<0){S.box(x,22,sd*7,12,.7,15,white,{ao:1});for(const f of [1,-1])sign(1,[x+f*7,23,sd*7-f*.2],[x-f*7,23,sd*7-f*.2],[x-f*7,26.5,sd*7-f*.2],[x+f*7,26.5,sd*7-f*.2],0,0,-f)}}
      home()}
  }
  // stands on the outside of the slowest corners, a screen and boards near them
  const slow=trk.turns.map(i=>({i,v:trk.VT[i],k:trk.K[i]})).sort((a,b)=>a.v-b.v),used=[];
  for(const t of slow){if(used.length>=(e.site.corners||(touch?4:6)))break;const s=t.i*ds;if(used.some(u=>Math.abs(((u-s)%L+L*1.5)%L-L/2)<240)||Math.min(s,L-s)<260)continue;const sd=t.k>0?-1:1;let n=0;
    for(const k of [-50,-30,-10,10,30]){if(stand(s+k,sd,false,used.length%2?seatA:seatB))n++;yield}if(n)used.push(s);
    for(const [k,side,h] of [[66,sd,5],[-84,-sd,4.2]]){const w=wAt(s+k,side),p=posAt(s+k,side*(w+6));if(!rectOff(p.x,p.z,14,2,-p.h,2.4)||!K.free(p.x,p.z,6)||K.wet(p.x,p.z)>-8)continue;take(p.x,p.z,5);
      X.x=p.x;X.z=p.z;const a=-p.h+(side>0?PI:0)+(side>0?.5:-.5);X.c=Math.cos(a);X.s=Math.sin(a);   // turned a little toward the cars coming at it
      if(k>0){S.box(0,2.6,-.5,13,7.4,1,dark,{ao:1});for(const x of [-4,4])S.beam([x,0,-.5],[x,3,-.5],.5,dark);S.box(0,3.1,.02,12.2,6.4,.1,C('#0d2b52'),{ao:1,gl:.9});sign(2+used.length%6,[-6,4.6,.12],[6,4.6,.12],[6,7.8,.12],[-6,7.8,.12],0,0,1)}
      else{for(const x of [-3.5,3.5])S.beam([x,0,-.2],[x,h,-.2],.3,steel);sign(3+(used.length*2)%5,[-5,h-2.4,0],[5,h-2.4,0],[5,h+.1,0],[-5,h+.1,0],0,0,1)}home()}}
  // footbridges over the road
  if(!e.site.noBridges)for(const f of [.27,.52,.78]){let P=f*L;yield;
    for(let k=0;k<14;k++,P+=24){const wp=wAt(P,1)+2.2,wn=wAt(P,-1)+2.2,a=posAt(P,wp),b=posAt(P,-wn),i=Math.round(P/ds)%N;if(Math.abs(trk.K[i])>1/500||!K.offRoad(a.x,a.z,1.4)||!K.offRoad(b.x,b.z,1.4)||!K.free(a.x,a.z,2)||!K.free(b.x,b.z,2)||K.wet(a.x,a.z)>-3||K.wet(b.x,b.z)>-3)continue;
      const c=posAt(P,0);X.x=c.x;X.z=c.z;X.c=Math.cos(-c.h);X.s=Math.sin(-c.h);const y=8.4;
      for(const [z,s] of [[wp,1],[-wn,-1]]){S.box(0,0,z+s*.6,3.4,y+2.6,1.8,dark);take(c.x,c.z,1)}
      const m=(wp-wn)/2,w=wp+wn;S.box(0,y,m,3,.5,w,steel,{ao:1});for(const x of [-1.5,1.5]){S.beam([x,y+2.6,-wn],[x,y+2.6,wp],.28,steel);const n=Math.round(w/4.5);for(let j=0;j<n;j++)S.beam([x,j%2?y+.4:y+2.6,-wn+j*w/n],[x,j%2?y+2.6:y+.4,-wn+(j+1)*w/n],.16,steel)}
      S.box(0,y+2.7,m,3.6,.2,w,white,{ao:1});for(const s of [-1,1]){const x=s*1.75;sign(s>0?2:0,[x,y+.1,m+s*7],[x,y+.1,m-s*7],[x,y+2.9,m-s*7],[x,y+2.9,m+s*7],s,0,0);if(lit)S.box(x,y-.15,m,.2,.2,w*.8,C('#ffffff'),{ao:1,gl:2})}
      take(a.x,a.z,2.5);take(b.x,b.z,2.5);K.shadeRect(c.x,c.z,3.6,w,-c.h,9);home();break}}
  yield;if(seats.length){const cap=touch?1500:4600,keep=seats.length>cap?seats.filter(()=>rnd()<cap/seats.length):seats,crowd=MK.crowd(keep,{far:true,rand:rnd,shirts:['#d6332f','#e9e4da','#2f63c9','#f2b91d','#2a9d8f','#e76f51','#f4f1ea','#1d2b4a','#ff7a1a'],more:{color:e.night?C2(.42,.44,.52):lit?C2(.8,.74,.72):C2(.92,.92,.92)}});
    if(crowd.mesh.material.map)crowd.mesh.material.map.shared=true;K.add(crowd.mesh);let c=0;K.tick(dt=>{c-=dt;if(c<0){c=4+rnd()*9;crowd.cheer(.25+rnd()*.5)}crowd.tick(dt)})}
}
})();
