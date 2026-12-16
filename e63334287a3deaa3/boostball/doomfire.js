/*
 * Boostball: Doomfire, a goal explosion made for the site's two owners, the Captains (an exclusive gift, see
 * ../captains.js CAPTAIN_GIFTS and the README). Nobody else is offered it.
 *
 * index.html fetches this file only when it can be needed: the player signed in here has the gift, or a car in the room
 * arrives wearing it. Then it calls window.BoostballDoomfire(G) once with what it lends (GIFTAPI in index.html) and gets
 * back play(), update(), stop(), warm() and the little preview used by the Locker and the captains' Kit. index.html
 * decides WHO it plays for (the scorer's account must have the gift, whatever the scorer's data claims); this file only
 * draws.
 *
 * What it looks like (our own design), in order (story seconds, squeezed to fit when the kickoff or the final whistle
 * is closer than usual):
 *   1. A black storm cloud gathers over that end of the arena and a ring of glowing runes burns itself into the pitch in
 *      front of the goal, circle by circle (0 to 0.42 s). Runes and circles only: no stars or other symbols.
 *   2. Green lightning cracks down into the middle of the ring (0.38 s) and a blast of emerald sorcery erupts from it
 *      (0.45 s): a green fireball, a shockwave racing out over the pitch, the ground cracking open and glowing green, a
 *      column of green fire and dark smoke, and green embers drifting up.
 *   3. More lightning strikes round the ring (about 1, 1.5 and 2 s) while a sorcerer king rises in the smoke (0.8 to
 *      2.9 s): a hooded figure in a green cloak with an iron mask and glowing green eye slits, both arms raised, green
 *      energy crackling between his gauntlets. Green and iron throughout; the sky darkens to a deep green.
 *   4. Everything fades before the kickoff countdown (index.html says how long is left: holdLeft()).
 * No full-screen flash: the lightning lights only the cloud and the bolts themselves. With the browser's reduced-motion
 * setting there is no camera shake, only the first bolt, and it fades without flickering. On Fast graphics and on
 * phones (G.low()) there are 45% of the flames, embers and smoke and simpler cloud and cracks.
 *
 * Everything here is made once and kept: the ground (runes, cracks, scorch and shockwave are one shader on one mesh),
 * the cloud, three lightning bolts (one mesh, written only when a bolt strikes), two particle pools (fire and smoke,
 * written only when a particle is thrown, moved in the vertex shader) and two camera-facing cards (the blast's glow and
 * the sorcerer king). The shaders are compiled a moment after this file loads (warm()), no light is added, and an update
 * allocates nothing. Looks only: nothing here reads or writes the physics, the ball, the score or the room.
 */
(function(){
'use strict';
window.BoostballDoomfire=function(G){
const THREE=G.THREE,V3=THREE.Vector3;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,rand=(a,b)=>a+Math.random()*(b-a);
const sm=(a,b,x)=>{const k=clamp((x-a)/(b-a),0,1);return k*k*(3-2*k)};

// ---------------------------------------------------------------------------------------------------------------------
//  Shaders
// ---------------------------------------------------------------------------------------------------------------------
const NOISE=`float hh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p,float o){float a=.5,s=0.;for(int i=0;i<5;i++){if(float(i)>=o)break;s+=a*vn(p);p=p*2.03+vec2(17.1,9.7);a*=.5;}return s;}`;
// the ground: the rune ring, the cracks, the scorch and the shockwave (all in units of K from the centre)
const VS_GROUND=`varying vec2 vQ;varying float vZ;uniform vec2 uC;
void main(){vQ=position.xz-uC;vZ=position.z;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const FS_GROUND=NOISE+`uniform float uS,uK,uTime,uDraw,uRune,uCrack,uCrackA,uScorch,uSW,uSWA,uOct;varying vec2 vQ;varying float vZ;
float seg(vec2 p,vec2 a,vec2 b){vec2 pa=p-a,ba=b-a;return length(pa-ba*clamp(dot(pa,ba)/dot(ba,ba),0.,1.));}
vec2 gp(float h){float i=floor(h*9.);return vec2(mod(i,3.),floor(i/3.))*.5-.5;}   // one of a 3 x 3 grid of points
float vor(vec2 p){vec2 i=floor(p),f=fract(p);float d1=8.,d2=8.;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),o=vec2(hh(i+g),hh(i+g+7.3));float d=length(g+o-f);
    if(d<d1){d2=d1;d1=d;}else if(d<d2)d2=d;}
  return d2-d1;}
void main(){vec2 q=vQ/(uK*uS);float r=length(q),a=atan(q.y,q.x);
  float glow=0.,dark=0.;
  // the rune ring: three thin circles, a band of runes turning slowly, ticks inside; drawn round as uDraw goes 0 to 1
  float ang=fract((a+3.14159)/6.28318);
  if(uRune>0.&&r<15.){
    float reveal=step(ang,uDraw);
    float lines=smoothstep(.22,.06,abs(r-9.6))+smoothstep(.22,.06,abs(r-13.1))+smoothstep(.16,.04,abs(r-14.))+.7*smoothstep(.16,.04,abs(r-6.));
    float ar=a+uTime*.22,cells=28.,cu=(ar+3.14159)/6.28318*cells,ci=floor(cu);vec2 g=vec2(fract(cu)*2.-1.,(r-11.35)/1.35);
    float d=9.;
    for(int k=0;k<3;k++){float h1=hh(vec2(ci,float(k)*3.1)),h2=hh(vec2(ci+.5,float(k)*5.7+1.));d=min(d,seg(g*vec2(1.2,1.),gp(h1)*vec2(1.1,1.4),gp(h2)*vec2(1.1,1.4)));}
    float rune=smoothstep(.2,.08,d)*step(abs(g.y),1.)*step(abs(g.x),.95);
    float ticks=smoothstep(.1,.04,abs(fract((a-uTime*.12)/6.28318*48.)-.5))*step(6.3,r)*step(r,7.6);
    glow+=(lines+rune*1.2+ticks*.6)*reveal*uRune*(.85+.15*sin(uTime*7.+r));
  }
  // cracks: cell edges and a few jagged lines out from the middle, opening outward from the blast
  if(uCrackA>0.){
    vec2 wq=q*.2+vec2(fbm(q*.09,uOct),fbm(q*.09+5.2,uOct))*1.6;float e=vor(wq),edge=smoothstep(.06,.015,e)*smoothstep(.28,.55,vn(q*.21+9.));
    float rl=smoothstep(.35,.05,(.5-abs(fract(a/6.28318*9.+fbm(q*.12,uOct)*.9)-.5))*r*.7);
    float reach=smoothstep(uCrack,uCrack-4.,r);
    float c=max(edge*smoothstep(3.,6.,r),rl*smoothstep(1.,3.,r))*reach;
    glow+=c*uCrackA*(1.3-r/uCrack*.6)*(.75+.25*sin(uTime*13.+r*.7));
  }
  dark=uScorch*smoothstep(uCrack*1.05,uCrack*.35,r)*(.6+.4*fbm(q*.15,uOct));
  // the shockwave: a bright ring racing outward
  float sw=uSWA*exp(-pow((r-uSW)/1.6,2.));glow+=sw*.9;
  float a2=max(dark*.75,clamp(glow,0.,1.))*smoothstep(-.5*uK,.5*uK,vZ);if(a2<.01)discard;
  vec3 hot=mix(vec3(.12,1.,.38),vec3(.78,1.,.74),clamp(glow-.8,0.,1.));
  vec3 col=mix(vec3(.01,.04,.02),hot*1.2,clamp(glow,0.,1.));
  gl_FragColor=vec4(col,a2);}`;
// the cloud: a slowly turning black storm cloud, lit green from below by the fire and white where lightning strikes
const VS_CLOUD=`varying vec2 vQ;uniform vec2 uC;void main(){vQ=position.xz-uC;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const FS_CLOUD=NOISE+`uniform float uK,uTime,uA,uGlow,uFlash,uRad,uOct;uniform vec2 uFP;varying vec2 vQ;
void main(){vec2 q=vQ/uK;float r=length(q)/uRad;float t=uTime*.18*(1.-r*.6),c=cos(t),s=sin(t);vec2 p=vec2(c*q.x-s*q.y,s*q.x+c*q.y);
  float n=fbm(p*.06+vec2(uTime*.05,0.),uOct),m=fbm(p*.16-vec2(0.,uTime*.08),uOct-1.);
  float a=smoothstep(1.,.55,r+(n-.5)*.4)*smoothstep(.2,.55,n+.25*m)*uA;if(a<.01)discard;
  vec3 col=mix(vec3(.015,.03,.02),vec3(.05,.15,.08),m);
  col+=vec3(.12,.9,.35)*uGlow*exp(-r*r*6.)*(.6+.4*n);
  float fd=length(q-uFP)/uRad;col+=vec3(.7,1.,.8)*uFlash*exp(-fd*fd*12.)*(.5+.6*m);
  gl_FragColor=vec4(col,min(1.,a*1.1));}`;
// lightning: ribbons widened across the screen in the vertex shader (aS: side -1/1, bolt 0..2, width)
const VS_BOLT=`attribute vec3 aS;uniform float uBA[3],uW;varying float vX,vA;
void main(){int b=int(aS.y+.5);float al=b==0?uBA[0]:b==1?uBA[1]:uBA[2];
  vec4 mv=modelViewMatrix*vec4(position,1.);mv.x+=aS.x*uW*aS.z*(al>0.?1.:0.);
  vX=aS.x;vA=al;gl_Position=projectionMatrix*mv;}`;
const FS_BOLT=`varying float vX,vA;void main(){float c=1.-abs(vX);if(vA<.01)discard;
  vec3 col=mix(vec3(.12,1.,.4),vec3(.88,1.,.92),pow(c,3.));gl_FragColor=vec4(col,pow(c,1.4)*vA);}`;
// fire and embers (additive) and smoke (normal blending): thrown once, they fly in the vertex shader
// (aT: start time, life; aS: size, seed, kind 0 flame 1 ember 2 smoke)
const VS_P=`attribute vec3 aV,aS;attribute vec2 aT;uniform float uTime,uScale,uK,uMax;varying float vAge,vSeed,vKind;
void main(){float t=uTime-aT.x,age=t/aT.y;
  if(age<0.||age>1.){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=0.;vAge=1.;vSeed=0.;vKind=0.;return;}
  float k=aS.z,drag=k>1.5?1.1:k>.5?.9:2.4,lift=(k>1.5?3.:k>.5?3.:8.)*uK;
  vec3 p=position+aV*((1.-exp(-drag*t))/drag);p.y+=.5*lift*t*t;
  p.x+=sin(aS.y*40.+t*5.)*.5*uK*t;p.z+=cos(aS.y*31.+t*4.)*.5*uK*t;p.y=max(p.y,.2*uK);
  vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;
  float sz=aS.x*(k>.5&&k<1.5?1.-age*.5:k>1.5?(.5+1.3*age):(.55+.9*age)*(1.-.4*age));
  gl_PointSize=min(sz*uScale/max(1.,-mv.z),k>.5&&k<1.5?20.:uMax);
  vAge=age;vSeed=aS.y;vKind=k;}`;
const FS_FIRE=`uniform float uA;varying float vAge,vSeed,vKind;
void main(){vec2 c=gl_PointCoord-.5;float r=length(c)*2.;if(r>1.)discard;float a;vec3 col;
  if(vKind>.5){a=(1.-smoothstep(.1,1.,r))*(1.-vAge);col=vec3(.6,1.,.45);}
  else{float ang=atan(c.y,c.x),br=1.-r*(1.+.25*sin(ang*5.+vSeed*30.+vAge*9.));a=clamp(br,0.,1.);a*=a;
    col=vAge<.18?mix(vec3(.85,1.,.72),vec3(.14,.95,.34),vAge/.18):mix(vec3(.14,.95,.34),vec3(.01,.26,.07),(vAge-.18)/.82);
    a*=(1.-vAge)*.5;}
  gl_FragColor=vec4(col,a*uA);}`;
const FS_SMOKE=`uniform float uA;varying float vAge,vSeed,vKind;
void main(){vec2 c=gl_PointCoord-.5;float r=length(c)*2.;if(r>1.)discard;
  float ang=atan(c.y,c.x),br=1.-r*(1.+.2*sin(ang*4.+vSeed*20.));float a=clamp(br,0.,1.)*.55*smoothstep(0.,.15,vAge)*(1.-vAge);
  vec3 col=mix(vec3(.03,.13,.06),vec3(.02,.04,.03),smoothstep(0.,.5,vAge));if(a*uA<.004)discard;gl_FragColor=vec4(col,a*uA);}`;
// the darkened sky: a tint over the whole picture (a 2 x 2 quad drawn straight to the screen)
const VS_TINT=`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy*2.,0.,1.);}`;
const FS_TINT=`uniform float uA;varying vec2 vUv;
void main(){vec2 c=vUv-.5;float a=uA*(.1+.32*pow(vUv.y,1.6)+.25*dot(c,c));gl_FragColor=vec4(.01,.1,.04,a);}`;
// a card that always faces the camera, upright on the screen, uSize across and up
const VS_CARD=`uniform vec2 uSize;varying vec2 vUv;
void main(){vUv=uv;vec4 mv=modelViewMatrix*vec4(0.,0.,0.,1.);mv.xy+=position.xy*uSize;gl_Position=projectionMatrix*mv;}`;
const FS_GLOW=`uniform vec3 uCol;uniform float uA;varying vec2 vUv;
void main(){vec2 q=(vUv-.5)*2.;float r2=dot(q,q);float a=exp(-r2*3.)*(1.-smoothstep(.7,1.,r2))*uA;if(a<.003)discard;gl_FragColor=vec4(uCol,a);}`;
// the sorcerer king: a hooded figure in a green cloak with an iron mask, both arms raised, green energy crackling
// between his gauntlets and glowing green eye slits. Our own figure, drawn from shapes; the cloak's hem frays into smoke.
const FS_SHADOW=NOISE+`uniform float uA,uTime;varying vec2 vUv;
float ell(vec2 p,vec2 r){return (length(p/r)-1.)*min(r.x,r.y);}
float cap(vec2 p,vec2 a,vec2 b,float r){vec2 pa=p-a,ba=b-a;return length(pa-ba*clamp(dot(pa,ba)/dot(ba,ba),0.,1.))-r;}
void main(){vec2 p=(vUv-.5)*2.;p.x*=1.4;float ax=abs(p.x);
  // the body: pointed hood, cloak flaring to the ground, raised sleeves and iron gauntlets
  float hood=min(ell(p-vec2(0.,.4),vec2(.27,.32)),max(ax*.85+(p.y-.9)*.55,.5-p.y));
  float cloak=min(max(ax-(.42+(.15-p.y)*.5),max(p.y-.2,-1.05-p.y)),ell(p-vec2(0.,.12),vec2(.5,.16)));
  vec2 q=vec2(ax,p.y);float arm=cap(q,vec2(.36,.1),vec2(.76,.52),.095),hand=length(q-vec2(.84,.6))-.075;
  float n=fbm(p*3.+vec2(0.,-uTime*.8),4.);
  float d=min(min(hood,cloak),min(arm,hand));d+=(n-.5)*.3*smoothstep(-.35,-1.,p.y);
  float body=smoothstep(.015,-.015,d);
  // the cloak: deep green with folds and an emerald trim along the edge
  float fold=.5+.5*sin(p.x*26.+vn(vec2(p.x*3.,p.y*2.))*4.);vec3 col=vec3(.03,.2,.09)*(.5+.65*fold)*(.8+.35*smoothstep(-1.,.2,p.y));
  col+=vec3(.2,1.,.45)*.55*smoothstep(-.04,-.005,d);
  // iron chest plate, belt and a green clasp
  float chest=step(ax,.13)*step(p.y,.12)*step(-.75,p.y);
  col=mix(col,vec3(.3,.34,.33)*(.7+.45*smoothstep(-.75,.12,p.y))+.18*smoothstep(.025,0.,ax),chest);
  col+=vec3(.15,.9,.4)*.5*chest*smoothstep(.02,.0,abs(ax-.125));
  col=mix(col,vec3(.07,.09,.08),chest*step(abs(p.y+.33),.035));
  float gem=exp(-dot(p-vec2(0.,.13),p-vec2(0.,.13))*500.);col=mix(col,vec3(.55,1.,.65),gem);
  // the iron mask inside the hood: riveted, a brow ridge, eye slits and a grille for a mouth
  float face=ell(p-vec2(0.,.35),vec2(.175,.215));
  col=mix(col,vec3(0.,.02,.01),smoothstep(.05,0.,face)*step(0.,face));
  if(face<0.){
    vec3 m=vec3(.42,.47,.45)*(.65+.5*(p.y-.15)/.4)+.22*smoothstep(.03,0.,abs(p.x+.06));
    m*=1.-.5*smoothstep(.02,0.,abs(p.y-.43))*step(ax,.14);
    float riv=0.;riv+=exp(-dot(q-vec2(.12,.33),q-vec2(.12,.33))*4000.);riv+=exp(-dot(q-vec2(.1,.22),q-vec2(.1,.22))*4000.);m+=riv*.5;
    float grille=step(ax,.06)*step(abs(p.y-.245),.03)*step(.5,fract(p.x*36.));m=mix(m,vec3(.03),grille);
    col=m;}
  float eye=smoothstep(1.,.3,length(vec2(ax-.068,p.y-.385)/vec2(.05,.016)));
  col=mix(col,vec3(.6,1.,.7),eye);
  // gauntlets
  col=mix(col,vec3(.36,.4,.39)*(.7+.5*vn(p*20.)),smoothstep(.01,-.01,hand));
  // green energy: orbs in both hands and two crackling arcs between them over his head
  float orb=exp(-dot(q-vec2(.86,.62),q-vec2(.86,.62))*70.);
  float yc=.62+.3*(1.-(p.x/.86)*(p.x/.86)),arc=0.;
  for(int k=0;k<2;k++){float fk=float(k);float o=(vn(vec2(p.x*7.+fk*13.,uTime*15.+fk*5.))-.5)*.16;arc+=smoothstep(.022,0.,abs(p.y-yc-o))*(.7+.3*sin(uTime*23.+fk*2.));}
  arc*=step(ax,.86);
  float e=clamp(orb*1.2+arc+eye*.6*exp(-pow(length(vec2(ax-.068,p.y-.385))*10.,2.)),0.,1.);
  float aura=exp(-max(d,0.)*9.)*(1.-body)*.35;
  float a=max(max(body*.97,e),aura)*uA;
  col=mix(col,vec3(.55,1.,.65),e);col=mix(vec3(.15,.95,.4),col,step(.5,body+e));
  if(a<.01)discard;gl_FragColor=vec4(col,a);}`;

// ---------------------------------------------------------------------------------------------------------------------
//  One effect over one scene (the arena, or the preview's little pitch)
// ---------------------------------------------------------------------------------------------------------------------
// o: {scene, renderer, camera(), low(), reduced(), holdLeft() (seconds until it must be gone, or null), audio(),
//     shake(a), main, hold (seconds, when holdLeft() is null), cloudY,
//     D: {AL, GW, GH, GD (the arena's half length, the goal's half width, height and depth), K (scale: 1 in the arena)}}
// The group stands on the goal line that was scored in, facing the pitch, so +z is toward the field.
function Effect(o){
  const D=o.D,K=D.K,made=[];
  const keep=x=>{made.push(x);return x};
  const sh=(vs,fs,u,extra)=>keep(new THREE.ShaderMaterial(Object.assign({vertexShader:vs,fragmentShader:fs,uniforms:u,transparent:true,depthWrite:false},extra)));
  const group=new THREE.Group();group.name='doomfire';
  const U={uTime:{value:0},uK:{value:K},uScale:{value:400},uOct:{value:4},uA:{value:1}};
  const C=new THREE.Vector2(0,15*K),CY=o.cloudY||33*K,quad=keep(new THREE.PlaneGeometry(1,1));

  // ---- the ground ----
  const GR=64*K,gg=keep(new THREE.PlaneGeometry(GR*2,GR*2,1,1));gg.rotateX(-Math.PI/2);gg.translate(0,0,15*K);
  const GU={uC:{value:C},uS:{value:1.5},uK:U.uK,uTime:U.uTime,uOct:U.uOct,uDraw:{value:0},uRune:{value:0},uCrack:{value:0},uCrackA:{value:0},uScorch:{value:0},uSW:{value:0},uSWA:{value:0}};
  const ground=new THREE.Mesh(gg,sh(VS_GROUND,FS_GROUND,GU,{polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));ground.frustumCulled=false;ground.renderOrder=2;
  // ---- the cloud ----
  const CR=44,cg=keep(new THREE.PlaneGeometry(CR*2*K,CR*2*K,1,1));cg.rotateX(Math.PI/2);
  const CC=new THREE.Vector2(0,10*K),FP=new THREE.Vector2();
  const CU={uC:{value:CC},uK:U.uK,uTime:U.uTime,uOct:U.uOct,uA:{value:0},uGlow:{value:0},uFlash:{value:0},uFP:{value:FP},uRad:{value:CR}};
  const cloud=new THREE.Mesh(cg,sh(VS_CLOUD,FS_CLOUD,CU,{side:THREE.DoubleSide}));cloud.frustumCulled=false;cloud.renderOrder=3;
  // ---- the lightning: three bolts, each a main stroke of 22 points and a branch of 10 ----
  const NB=3,NM=22,NR=10,PER=NM+NR,bp=new Float32Array(NB*PER*2*3),bs=new Float32Array(NB*PER*2*3),bi=[];
  for(let b=0;b<NB;b++)for(let i=0;i<PER;i++){
    const v=(b*PER+i)*2,br=i>=NM,f=br?(i-NM)/(NR-1):i/(NM-1),w=(br?.55:1)*(1-f*.55);
    bs.set([-1,b,w],v*3);bs.set([1,b,w],v*3+3);
    if(i!==NM-1&&i!==PER-1)bi.push(v,v+1,v+2,v+1,v+3,v+2);
  }
  const bg=keep(new THREE.BufferGeometry());const bpa=new THREE.BufferAttribute(bp,3);bpa.setUsage(THREE.DynamicDrawUsage);
  bg.setAttribute('position',bpa);bg.setAttribute('aS',new THREE.BufferAttribute(bs,3));bg.setIndex(bi);
  const BU={uBA:{value:[0,0,0]},uW:{value:.55*K}};
  const bolts=new THREE.Mesh(bg,sh(VS_BOLT,FS_BOLT,BU,{blending:THREE.AdditiveBlending,side:THREE.DoubleSide}));bolts.frustumCulled=false;bolts.renderOrder=8;
  // ---- fire and smoke pools ----
  function Pool(n,fs,blend,order){
    const g=keep(new THREE.BufferGeometry());
    const A=k=>{const a=new THREE.BufferAttribute(new Float32Array(n*k),k);a.setUsage(THREE.DynamicDrawUsage);return a};
    g.setAttribute('position',A(3));g.setAttribute('aV',A(3));g.setAttribute('aT',A(2));g.setAttribute('aS',A(3));
    const FA=['position','aV','aT','aS'].map(k=>g.attributes[k]),P=FA[0].array,V=FA[1].array,T=FA[2].array,S=FA[3].array;
    for(let i=0;i<n;i++){T[i*2]=-1e9;T[i*2+1]=1}
    const pts=new THREE.Points(g,sh(VS_P,fs,{uTime:U.uTime,uScale:U.uScale,uK:U.uK,uA:U.uA,uMax:{value:300}},{blending:blend}));pts.frustumCulled=false;pts.renderOrder=order;
    const p={pts,next:0,lo:n,hi:-1,wrap:false,
      emit(x,y,z,vx,vy,vz,life,size,kind){
        const i=p.next;p.next=(p.next+1)%n;if(!p.next)p.wrap=true;if(i<p.lo)p.lo=i;if(i>p.hi)p.hi=i;
        P[i*3]=x;P[i*3+1]=y;P[i*3+2]=z;V[i*3]=vx;V[i*3+1]=vy;V[i*3+2]=vz;T[i*2]=U.uTime.value;T[i*2+1]=life;S[i*3]=size;S[i*3+1]=Math.random();S[i*3+2]=kind;
      },
      flush(){if(p.hi<0)return;for(const a of FA){const k=a.itemSize;if(a.addUpdateRange&&!p.wrap){a.clearUpdateRanges();a.addUpdateRange(p.lo*k,(p.hi-p.lo+1)*k)}else if(a.clearUpdateRanges)a.clearUpdateRanges();a.needsUpdate=true}},
      clear(){for(let i=0;i<n;i++)T[i*2]=-1e9;for(const a of FA){if(a.clearUpdateRanges)a.clearUpdateRanges();a.needsUpdate=true}p.lo=n;p.hi=-1;p.wrap=false}};
    pts.onBeforeRender=()=>{p.lo=n;p.hi=-1;p.wrap=false};
    return p;
  }
  const fire=Pool(1100,FS_FIRE,THREE.AdditiveBlending,7),smoke=Pool(260,FS_SMOKE,THREE.NormalBlending,6);
  // ---- the blast's glow and the sorcerer king ----
  const glow=new THREE.Mesh(quad,sh(VS_CARD,FS_GLOW,{uSize:{value:new THREE.Vector2(1,1)},uA:{value:0},uCol:{value:new THREE.Color(0x3dff86)}},{blending:THREE.AdditiveBlending}));glow.frustumCulled=false;glow.renderOrder=9;
  const SHU={uSize:{value:new THREE.Vector2(1,1)},uA:{value:0},uTime:U.uTime};
  const shadow=new THREE.Mesh(quad,sh(VS_CARD,FS_SHADOW,SHU));shadow.frustumCulled=false;shadow.renderOrder=7;
  // the strikes' glow where they hit the ground
  const hit=new THREE.Mesh(quad,sh(VS_CARD,FS_GLOW,{uSize:{value:new THREE.Vector2(1,1)},uA:{value:0},uCol:{value:new THREE.Color(0xa8ffc0)}},{blending:THREE.AdditiveBlending}));hit.frustumCulled=false;hit.renderOrder=9;
  let hitT=9;function glowAt(x,z){hit.position.set(x,2*K,z);hitT=0}
  // the sky darkens to a deep green: a tint over the picture, darker toward the top
  const IU={uA:{value:0}};
  const tint=new THREE.Mesh(quad,sh(VS_TINT,FS_TINT,IU,{depthTest:false}));tint.frustumCulled=false;tint.renderOrder=60;
  group.add(ground,cloud,bolts,smoke.pts,fire.pts,glow,shadow,hit,tint);

  // ---- a lightning bolt from the cloud to (x, z): a jagged random walk pinned at both ends, and one branch ----
  const offX=new Float32Array(NM),offZ=new Float32Array(NM),bolt={t:[9,9,9],n:0};
  function strike(x,z){
    const b=bolt.n;bolt.n=(bolt.n+1)%NB;bolt.t[b]=0;
    const x0=x+rand(-6,6)*K,z0=z+rand(-4,4)*K,y0=CY-1*K;
    let ox=0,oz=0;for(let i=0;i<NM;i++){ox=ox*.6+rand(-1,1)*2.4*K;oz=oz*.6+rand(-1,1)*2.4*K;offX[i]=ox;offZ[i]=oz}
    const ex=offX[NM-1],ez=offZ[NM-1];
    const put=(i,px,py,pz)=>{const v=(b*PER+i)*6;bp[v]=bp[v+3]=px;bp[v+1]=bp[v+4]=py;bp[v+2]=bp[v+5]=pz};
    for(let i=0;i<NM;i++){const f=i/(NM-1),e=i&&i<NM-1?1:0;put(i,x0+(x-x0)*f+(offX[i]-ex*f)*e,y0*(1-f),z0+(z-z0)*f+(offZ[i]-ez*f)*e)}
    const j=6+Math.floor(Math.random()*5),s=(b*PER+j)*6,bx=bp[s],by=bp[s+1],bz=bp[s+2],dx=rand(-1,1),dz=rand(-1,1);
    ox=0;for(let i=0;i<NR;i++){const f=i/(NR-1);ox+=rand(-1,1)*1.2*K;put(NM+i,bx+dx*f*9*K+ox,by-f*10*K,bz+dz*f*9*K-ox*.5)}
    bpa.needsUpdate=true;
    FP.set(x0/K-CC.x/K,z0/K-CC.y/K);
    glowAt(x,z);for(let i=0;i<Math.round(18*(o.low()?.45:1));i++)fire.emit(x+rand(-1,1)*K,.5*K,z+rand(-1,1)*K,rand(-8,8)*K,rand(4,14)*K,rand(-8,8)*K,rand(.4,.8),rand(.25,.45)*K,1);
    thunder(b===0?.9:.6);
    if(!S.red&&o.shake)o.shake(.25);
  }

  // compile the shaders ahead of time, so the first goal does not stall a frame
  function warm(){
    try{o.scene.add(group);o.renderer.compile(o.scene,o.camera())}catch(e){}
    o.scene.remove(group);
  }

  // ---- the sound: a low summoning hum, thunder for each bolt, the blast, the roar of the fire and crackling embers ----
  function nz(A,t0,dur,type,f0,f1,q,peak,att,rel){
    const c=A.actx,s=c.createBufferSource();s.buffer=c._noise;s.loop=true;
    const f=c.createBiquadFilter();f.type=type;f.frequency.setValueAtTime(f0,t0);if(f1)f.frequency.exponentialRampToValueAtTime(f1,t0+dur);f.Q.value=q;
    const g=c.createGain();g.gain.setValueAtTime(.0001,t0);g.gain.linearRampToValueAtTime(peak,t0+att);g.gain.setValueAtTime(peak,t0+Math.max(att,dur-rel));g.gain.exponentialRampToValueAtTime(.0001,t0+dur);
    s.connect(f);f.connect(g);g.connect(A.master);s.start(t0,Math.random()*.9);s.stop(t0+dur+.05);
  }
  function osc(A,t0,dur,type,f0,f1,peak,att,lp){
    const c=A.actx,x=c.createOscillator();x.type=type;x.frequency.setValueAtTime(f0,t0);x.frequency.exponentialRampToValueAtTime(f1,t0+dur);
    const g=c.createGain();g.gain.setValueAtTime(.0001,t0);g.gain.linearRampToValueAtTime(peak,t0+att);g.gain.exponentialRampToValueAtTime(.0001,t0+dur);
    let n=x;if(lp){const f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=lp;x.connect(f);n=f}
    n.connect(g);g.connect(A.master);x.start(t0);x.stop(t0+dur+.05);
  }
  function thunder(k){
    const A=o.audio();if(!A||!A.actx._noise)return;
    try{const t=A.actx.currentTime,v=(o.main?1:.6)*k;
      nz(A,t,.14,'highpass',2800,0,.7,.24*v,.003,.1);nz(A,t+.02,1.4,'lowpass',900,90,.6,.26*v,.03,1.1);osc(A,t+.03,1.1,'sine',58,32,.2*v,.03)}catch(e){}
  }
  function sound(ts){
    const A=o.audio();if(!A||!A.actx._noise)return;
    try{
      const t=A.actx.currentTime,v=o.main?1:.6,at=s=>t+s*ts;
      osc(A,t,.6*ts,'sawtooth',48,72,.09*v,.3*ts,260);nz(A,t,.6*ts,'bandpass',160,420,1.2,.08*v,.35*ts,.1);   // the summoning hum
      osc(A,at(.45),1.3,'sine',72,25,.38*v,.01);nz(A,at(.45),1.5,'lowpass',1000,140,.6,.36*v,.01,1.1);nz(A,at(.45),.45,'bandpass',1600,0,.8,.12*v,.01,.3);   // the blast
      nz(A,at(.55),2.1*ts,'lowpass',420,260,.6,.1*v,.3,.9*ts);   // the fire roaring
      for(let i=0;i<10;i++)nz(A,at(.7+i*.17)+Math.random()*.08,.04,'bandpass',2400+Math.random()*1800,0,2,.03*v,.004,.03);   // crackling embers
    }catch(e){}
  }

  // ---- playing ----
  const S={live:false,blast:false,t:0,st:0,ts:1,sg:1,red:false,ev:0,cx:0};
  const HOLD=o.hold||3.4,BT=[.38,1.0,1.5,2.05];
  const _cl=new V3();
  function play(p){
    const hl=o.holdLeft();if(hl!==null&&hl<1.8)return false;   // too close to the kickoff to be worth it: the plain fireball
    if(S.live)stop();
    S.live=true;S.blast=false;S.t=0;S.st=0;S.ev=0;S.sg=p.z>0?1:-1;S.red=!!o.reduced();
    S.ts=hl===null?1:Math.min(1,(hl-.45)/2.6);
    S.cx=clamp(S.sg>0?-p.x:p.x,-D.GW*.5,D.GW*.5)*.3;C.set(S.cx,15*K);CC.set(S.cx*.5,10*K);
    group.position.set(0,0,S.sg*D.AL);group.rotation.y=S.sg>0?Math.PI:0;group.updateMatrixWorld(true);
    cloud.position.set(0,CY,0);
    fire.clear();smoke.clear();bolt.t[0]=bolt.t[1]=bolt.t[2]=9;hitT=9;
    o.scene.add(group);
    update(0);
    sound(S.ts);
    return true;
  }
  function update(dt){
    if(!S.live)return;
    S.t+=dt;S.st+=dt/S.ts;U.uTime.value+=dt;
    const t=S.t,st=S.st,low=!!o.low(),q=low?.45:1,red=S.red,cam=o.camera();
    U.uScale.value=o.renderer.domElement.height/(2*Math.tan(cam.fov*Math.PI/360));U.uOct.value=low?2:4;
    const hl=o.holdLeft(),left=hl===null?HOLD-t:hl,fade=clamp((left-.15)/.7,0,1);U.uA.value=fade;
    const cx=C.x,cz=C.y;
    // the cloud and the runes
    CU.uA.value=sm(0,.6,st)*fade;CU.uGlow.value=sm(.4,.6,st)*(1-sm(1.4,2.6,st)*.6)*fade;
    GU.uDraw.value=sm(0,.42,st);GU.uRune.value=fade*(1-.5*sm(1.2,2.2,st))*(st<.45?1:1+.8*Math.exp(-(st-.45)*6));
    // the blast: cracks, scorch, shockwave
    GU.uCrack.value=st<.45?0:2+28*(1-Math.pow(1-sm(.45,1.05,st),2));GU.uCrackA.value=st<.45?0:fade*(1-.45*sm(1.2,2.6,st));
    GU.uScorch.value=sm(.45,.7,st)*fade;
    const sk=clamp((st-.45)/.65,0,1);GU.uSW.value=2+38*(1-Math.pow(1-sk,2));GU.uSWA.value=st<.45?0:(1-sk)*(1-sk);
    // the lightning
    for(let i=0;i<BT.length;i++)if(S.ev<=i&&st>=BT[i]){S.ev=i+1;if(i===0)strike(cx,cz);else if(!red){const a=Math.random()*Math.PI*2,r=rand(8,20)*K;strike(cx+Math.cos(a)*r,Math.max(4*K,cz+Math.sin(a)*r))}}
    let fl=0;
    for(let b=0;b<NB;b++){const bt=bolt.t[b]+=dt;let a=0;
      if(bt<.32){a=red?1-bt/.32:bt<.06?1:bt<.1?.35:bt<.14?.95:Math.max(0,1-(bt-.14)/.18)}
      BU.uBA.value[b]=a*fade;fl=Math.max(fl,a)}
    CU.uFlash.value=fl*.8*fade;
    hitT+=dt;{const hu=hit.material.uniforms,k=hitT/.5;if(k<1){const z=(8+10*k)*K;hu.uSize.value.set(z,z);hu.uA.value=(1-k)*(1-k)*fade}else hu.uA.value=0}
    group.worldToLocal(_cl.copy(cam.position));IU.uA.value=sm(0,.5,st)*fade*clamp(1.5-Math.hypot(_cl.x-cx,_cl.z-cz)/(110*K),.35,1);   // less far from the blast
    // the blast itself
    if(S.ev>=1&&!S.blast&&st>=.45){S.blast=true;
      const bx=cx,bz=cz;
      for(let i=0;i<Math.round(10*q)+5;i++)fire.emit(bx+rand(-2,2)*K,rand(1,4)*K,bz+rand(-2,2)*K,rand(-4,4)*K,rand(3,9)*K,rand(-4,4)*K,rand(.45,.75),rand(16,24)*K,0);
      for(let i=0;i<Math.round(320*q);i++){let x,y,z;do{x=rand(-1,1);y=rand(-1,1);z=rand(-1,1)}while(x*x+y*y+z*z>1||x*x+y*y+z*z<.02);
        const l=Math.hypot(x,y,z),s=rand(14,42)*K;x/=l;y=Math.abs(y/l)*.6+.4;z/=l;fire.emit(bx+x*2*K,1.5*K+y*2*K,bz+z*2*K,x*s,y*s,z*s,rand(.8,1.5),rand(6,12)*K,0)}
      for(let i=0;i<Math.round(80*q);i++){const a=Math.random()*Math.PI*2,s=rand(8,26)*K;fire.emit(bx,1.5*K,bz,Math.cos(a)*s*.6,rand(8,24)*K,Math.sin(a)*s*.6,rand(1,2),rand(.25,.45)*K,1)}
      for(let i=0;i<Math.round(50*q);i++){const a=Math.random()*Math.PI*2,s=rand(3,12)*K;smoke.emit(bx+Math.cos(a)*4*K,rand(3,8)*K,bz+Math.sin(a)*4*K,Math.cos(a)*s,rand(8,18)*K,Math.sin(a)*s,rand(2,2.6),rand(12,20)*K,2)}
      if(!red&&o.shake)o.shake(.75);
    }
    // the column of fire and smoke, and the embers drifting up
    if(S.blast&&fade>.3){
      const col=1-sm(.7,1.9,st);
      let n=Math.floor(160*q*dt*col+Math.random());while(n--)fire.emit(cx+rand(-3,3)*K,rand(.5,2)*K,cz+rand(-3,3)*K,rand(-3,3)*K,rand(16,30)*K,rand(-3,3)*K,rand(.8,1.3),rand(5,9)*K,0);
      n=Math.floor(24*q*dt*(1-sm(1.8,2.6,st))+Math.random());while(n--){const a=Math.random()*Math.PI*2,r=rand(0,26)*K;fire.emit(cx+Math.cos(a)*r,.4*K,cz+Math.sin(a)*r,rand(-2,2)*K,rand(4,10)*K,rand(-2,2)*K,rand(1.2,2),rand(.2,.4)*K,1)}
      n=Math.floor(22*q*dt*(1-sm(1.4,2.3,st))+Math.random());while(n--)smoke.emit(cx+rand(-3,3)*K,rand(8,16)*K,cz+rand(-3,3)*K,rand(-2,2)*K,rand(8,14)*K,rand(-2,2)*K,rand(1.8,2.4),rand(12,18)*K,2);
    }
    // the blast's glow and the sorcerer king (kept to a share of the screen from a camera close by)
    group.worldToLocal(_cl.copy(cam.position));const tf=2*Math.tan(cam.fov*Math.PI/360);
    const gk=clamp((st-.45)/.8,0,1),gu=glow.material.uniforms;
    if(st>=.4&&gk<1){glow.position.set(cx,6*K,cz);const s=(16+40*Math.sqrt(gk))*K;gu.uSize.value.set(s,s);gu.uA.value=.85*(1-gk)*(1-gk)*fade}else gu.uA.value=0;
    const sa=sm(.8,1.25,st)*(1-sm(2.35,2.9,st))*fade;
    if(sa>0){shadow.position.set(cx,(14+3*sm(.8,2.5,st))*K,cz-2*K);const H=30*K,v=Math.max(.1,_cl.distanceTo(shadow.position)*tf),cap=Math.min(1,.55*v/H);
      SHU.uSize.value.set(H*1.4*cap,H*cap);}
    SHU.uA.value=sa;shadow.visible=sa>0;
    fire.flush();smoke.flush();
    if(left<=.15)stop();
  }
  function stop(){
    if(!S.live&&!group.parent)return;
    S.live=false;S.blast=false;o.scene.remove(group);fire.clear();smoke.clear();
    BU.uBA.value[0]=BU.uBA.value[1]=BU.uBA.value[2]=0;
  }
  function dispose(){stop();for(const x of made)x.dispose()}
  return{play,update,stop,dispose,warm,get live(){return S.live},get state(){return S},group,U};
}

// ---------------------------------------------------------------------------------------------------------------------
//  The arena's own effect
// ---------------------------------------------------------------------------------------------------------------------
const main=Effect({scene:G.scene,renderer:G.renderer,camera:()=>G.camera,low:G.low,reduced:G.reduced,holdLeft:G.holdLeft,
  audio:G.audio,shake:G.shake,main:true,D:{AL:G.AL,GW:G.GW,GH:G.GH,GD:G.GD,K:1}});

// ---------------------------------------------------------------------------------------------------------------------
//  The preview: a little pitch with one goal, the player's car and a ball, drawn by whichever renderer shows it
//  (the Locker's own picture, or the garage picture for a captain's Kit). It plays the same effect.
// ---------------------------------------------------------------------------------------------------------------------
function Preview(renderer){
  const sc=new THREE.Scene(),made=[];
  const keep=x=>{made.push(x);return x};
  sc.add(new THREE.HemisphereLight(0xc8ffd8,0x0c1a12,.85));const dl=new THREE.DirectionalLight(0xffffff,.5);dl.position.set(10,20,12);sc.add(dl);
  const cam=new THREE.PerspectiveCamera(50,16/9,.3,900);cam.position.set(14,7,34);cam.lookAt(0,7,-2);
  const GWp=8,GHp=6,Z=-14,GDp=5;
  const cv=document.createElement('canvas');cv.width=64;cv.height=64;const g=cv.getContext('2d');
  for(let i=0;i<8;i++){g.fillStyle=i%2?'#2f7a45':'#2a7040';g.fillRect(0,i*8,64,8)}
  const ft=keep(new THREE.CanvasTexture(cv));ft.wrapS=ft.wrapT=THREE.RepeatWrapping;ft.repeat.set(5,6);
  const floor=new THREE.Mesh(keep(new THREE.PlaneGeometry(90,90)),keep(new THREE.MeshLambertMaterial({map:ft})));floor.rotation.x=-Math.PI/2;floor.position.z=20;sc.add(floor);
  const white=keep(new THREE.MeshLambertMaterial({color:0xf2f5ff})),post=keep(new THREE.CylinderGeometry(.3,.3,GHp,14));
  for(const s of[-1,1]){const m=new THREE.Mesh(post,white);m.position.set(s*GWp,GHp/2,Z);sc.add(m)}
  const bar=new THREE.Mesh(keep(new THREE.BoxGeometry(GWp*2+.6,.6,.6)),white);bar.position.set(0,GHp,Z);sc.add(bar);
  const netM=keep(new THREE.MeshBasicMaterial({color:0xbfd4ff,transparent:true,opacity:.22,side:THREE.DoubleSide,depthWrite:false}));
  const back=new THREE.Mesh(keep(new THREE.PlaneGeometry(GWp*2,GHp)),netM);back.position.set(0,GHp/2,Z-GDp);sc.add(back);
  const gf=new THREE.Mesh(keep(new THREE.PlaneGeometry(GWp*2,GDp)),keep(new THREE.MeshLambertMaterial({color:0x1f4fa8})));gf.rotation.x=-Math.PI/2;gf.position.set(0,.01,Z-GDp/2);sc.add(gf);
  for(const s of[-1,1]){const w=new THREE.Mesh(keep(new THREE.BoxGeometry(24,GHp+3,.6)),keep(new THREE.MeshLambertMaterial({color:0x26345e})));w.position.set(s*(GWp+12.3),(GHp+3)/2,Z-.3);sc.add(w)}
  const skyG=keep(new THREE.SphereGeometry(400,24,16)),cols=[],pp=skyG.attributes.position;
  for(let i=0;i<pp.count;i++){const y=pp.getY(i)/400,c=new THREE.Color(0x05100a).lerp(new THREE.Color(0x0f4a24),Math.max(0,1-Math.abs(y-.05)*5)*.7);cols.push(c.r,c.g,c.b)}
  skyG.setAttribute('color',new THREE.Float32BufferAttribute(cols,3));
  sc.add(new THREE.Mesh(skyG,keep(new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide}))));
  const ball=new THREE.Mesh(keep(new THREE.SphereGeometry(1.1,32,20)),G.ballMesh.material);sc.add(ball);
  let car=null,quiet=false,carKey='';
  function dressCar(){
    const k=G.myBody+':'+G.myAccent;if(car&&k===carKey)return;carKey=k;
    if(car){sc.remove(car.g);G.dropModel(car)}
    car=G.buildCarModel(0,G.myBody,G.myAccent,null);car.g.rotation.y=Math.PI*.82;car.g.position.set(9,.3,12);sc.add(car.g);
  }
  dressCar();
  const fx=Effect({scene:sc,renderer,camera:()=>cam,low:G.low,reduced:G.reduced,audio:()=>quiet?null:G.audio(),shake:null,main:false,holdLeft:()=>null,hold:3.6,cloudY:20,
    D:{AL:-Z,GW:GWp,GH:GHp,GD:GDp,K:.6}});
  let t=-1,live=false;
  const B0=new V3(5,1.1,4),B1=new V3(-1,2.4,Z-1.5),_b=new V3();
  return{
    play(q){fx.stop();dressCar();t=0;live=true;ball.visible=true;quiet=!!q},
    get live(){return live},get fx(){return fx},
    frame(dt,aspect,noDraw){
      if(aspect&&Math.abs(cam.aspect-aspect)>1e-3){cam.aspect=aspect;cam.updateProjectionMatrix()}
      if(live){
        t+=dt;
        if(t<.8){const k=t/.8;_b.lerpVectors(B0,B1,k*k*(3-2*k));_b.y=B0.y+(B1.y-B0.y)*k+Math.sin(k*Math.PI)*1.2;ball.position.copy(_b);ball.rotation.x-=dt*6}
        else if(ball.visible){ball.visible=false;fx.play(B1)}
        fx.update(dt);
        if(t>.9&&!fx.live)live=false;
      }else{ball.visible=true;ball.position.copy(B0)}
      if(!noDraw)renderer.render(sc,cam);
      return live;
    },
    stop(){fx.stop();live=false},
    dispose(){fx.dispose();if(car){sc.remove(car.g);G.dropModel(car);car=null}for(const x of made)x.dispose()}
  };
}

return{play:p=>main.play(p),update:dt=>main.update(dt),stop:()=>main.stop(),warm:()=>main.warm(),
  get live(){return main.live},Preview,main};
};
})();
