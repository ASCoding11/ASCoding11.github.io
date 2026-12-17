/*
 * Boostball: Sandworm, a goal explosion made for the site's two owners, the Captains (an exclusive gift, see
 * ../captains.js CAPTAIN_GIFTS and the README). Nobody else is offered it.
 *
 * index.html fetches this file only when it can be needed: the player signed in here has the gift, or a car in the room
 * arrives wearing it. Then it calls window.BoostballSandworm(G) once with what it lends (GIFTAPI in index.html) and gets
 * back play(), update(), stop(), warm() and the little preview used by the Locker and the captains' Kit. index.html
 * decides WHO it plays for (the scorer's account must have the gift, whatever the scorer's data claims); this file only
 * draws.
 *
 * What it looks like (our own design; an original creature), in order (story seconds, squeezed to fit when the
 * kickoff or the final whistle is closer than usual):
 *   1. A sandstorm rolls across that end of the arena from one side: walls of blowing dust rise behind the goal and
 *      along both side walls, thick swirling sand blows through the air and the whole picture turns a dark dusty
 *      orange (0 to 0.75 s). The ball is lifted out of the net by the wind and swirls up in front of the goal.
 *   2. The sand in front of the goal ripples and bulges (0.1 to 0.7 s), then a giant sandworm bursts up out of it in a
 *      spray of sand (0.72 s), rears up and opens a three-lobed round mouth lined with ring after ring of teeth.
 *   3. It lunges down, snatches the ball and swallows it (1.36 to 1.46 s, a bulge runs down its throat), rears once
 *      more and dives back under the sand nearer the goal (about 2 to 2.6 s).
 *   4. The storm clears and everything is gone before the kickoff countdown (index.html says how long is left:
 *      holdLeft()).
 * No full-screen flash and no strobe. With the browser's reduced-motion setting there is no camera shake and the sand
 * swirls more gently. On Fast graphics and on phones (G.low()) there is 40% of the blowing sand, fewer thrown clumps and
 * simpler dust.
 *
 * Everything here is made once and kept: the worm (one tube bent along a curve in the vertex shader), its teeth (one
 * merged mesh placed in the vertex shader), the rippling sand, the dust walls (one mesh), the blowing sand (one Points,
 * moved entirely in the vertex shader), the thrown sand (one Points pool, written only when a clump is thrown), the
 * stand-in ball and the dusty tint over the picture. The shaders are compiled a moment after this file loads (warm()),
 * no light is added, and an update allocates nothing. Looks only: nothing here reads or writes the physics, the ball,
 * the score or the room (the real ball is hidden after a goal anyway; the one the worm eats is a stand-in).
 */
(function(){
'use strict';
window.BoostballSandworm=function(G){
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
// the worm's spine: a cubic curve through four points (the group's own space), the same as spine() below
const SPINE=`uniform vec3 uP0,uP1,uP2,uP3;
vec3 bz(float v){float u=1.-v;return u*u*u*uP0+3.*u*u*v*uP1+3.*u*v*v*uP2+v*v*v*uP3;}
vec3 bzd(float v){float u=1.-v;return 3.*u*u*(uP1-uP0)+6.*u*v*(uP2-uP1)+3.*v*v*(uP3-uP2);}`;
// the body: an open tube (y -0.5..0.5 along it, radius 1) bent along the spine; the open end is the mouth
const VS_WORM=SPINE+`uniform float uR,uOpen,uGulp,uGulpA,uK,uRibs;varying vec3 vN,vV;varying float vT,vRib,vY,vAng;
void main(){float v=position.y+.5,ang=atan(position.z,position.x);
  vec3 c=bz(v),T=normalize(bzd(v)),X=vec3(1.,0.,0.),S=normalize(X-T*dot(X,T)),U=cross(S,T);
  float rib=.5+.5*cos(v*uRibs*6.2832);rib=rib*rib*rib;
  float R=uR*(1.+.09*rib);
  float lobe=pow(max(0.,cos(3.*ang)),2.);
  if(v>.86){float h=(v-.86)/.14;
    float closed=sqrt(max(0.,1.-h*h)),flare=1.+.45*h*h+.3*uOpen*lobe*smoothstep(.5,1.,h);
    R*=mix(closed,flare,uOpen);c+=T*uOpen*lobe*smoothstep(.5,1.,h)*2.4*uK;}
  R*=1.+.32*uGulpA*exp(-pow((v-uGulp)/.045,2.));
  vec3 n=cos(ang)*S+sin(ang)*U;vec3 p=c+n*R;
  vT=v;vRib=rib;vY=p.y;vAng=ang;
  vec4 mv=modelViewMatrix*vec4(p,1.);vN=normalize(normalMatrix*n);vV=-mv.xyz;gl_Position=projectionMatrix*mv;}`;
const FS_WORM=NOISE+`uniform float uOpen;varying vec3 vN,vV;varying float vT,vRib,vY,vAng;
void main(){if(vY<-.1)discard;
  vec3 n=normalize(vN),e=normalize(vV);if(!gl_FrontFacing)n=-n;
  vec3 L=normalize(vec3(.35,.85,.45));float d=max(0.,dot(n,L)),rim=pow(1.-abs(dot(n,e)),3.);
  vec3 col;
  if(gl_FrontFacing){
    float g=vn(vec2(vAng*6.,vT*140.))*.6+vn(vec2(vAng*20.,vT*400.))*.4;
    col=mix(vec3(.5,.37,.24),vec3(.82,.66,.45),g)*(.6+.5*vRib);
    col=mix(col,vec3(.78,.62,.40),smoothstep(.55,.95,n.y*.5+.5)*.35);   // sand caked on its back
    col*=.45+.75*d;col+=vec3(1.,.7,.4)*rim*.45;
  }else{   // the throat
    float deep=smoothstep(.985,.86,vT);
    col=mix(vec3(.46,.1,.08),vec3(.05,.0,.0),deep)*(.6+.6*vRib);col+=vec3(.9,.35,.25)*pow(d,6.)*.25*(1.-deep);
  }
  gl_FragColor=vec4(col,1.);}`;
// the teeth: one merged mesh of little cones (aT: ring, angle, size), placed round the mouth in the vertex shader
const VS_TEETH=`uniform vec3 uM,uT,uS,uU;uniform float uOpen,uR;attribute vec3 aT;varying float vH,vRing,vL;
void main(){float k=aT.x,a=aT.y,grow=smoothstep(.15,.6,uOpen);
  vec3 rad=cos(a)*uS+sin(a)*uU;
  vec3 base=uM-uT*(.1+.22*k)*uR+rad*uR*(1.34-.08*k)*.95;
  vec3 dir=normalize(-rad*.85+uT*(.55-.27*k));
  vec3 s1=normalize(cross(dir,uT)),s2=cross(dir,s1);
  float len=uR*(.44-.045*k)*aT.z*grow,w=len*.24;
  vec3 p=base+(position.x*s1+position.z*s2)*w+dir*position.y*len;
  vec3 n=normalize(position.x*s1+position.z*s2+dir*.35);
  vH=position.y;vRing=k;vL=max(0.,dot(normalize(normalMatrix*n),normalize(vec3(.35,.85,.45))));
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`;
const FS_TEETH=`varying float vH,vRing,vL;
void main(){vec3 c=mix(vec3(.52,.38,.25),vec3(.96,.92,.8),smoothstep(0.,.8,vH));c*=(1.-.15*vRing)*(.45+.7*vL);gl_FragColor=vec4(c,1.);}`;
// the sand in front of the goal: a patch that spills over the grass, bulges, ripples and opens a crater
const VS_SAND=`uniform vec2 uE,uD,uOff;uniform float uBulge,uRip,uCrater,uDive,uTime,uK;varying vec3 vP;varying float vH,vL;
float hgt(vec2 q){float re=length(q-uE)/uK,rd=length(q-uD)/uK;
  float h=uBulge*6.*exp(-re*re/70.)+uCrater*3.*exp(-pow((re-8.5)/3.,2.))+uDive*2.6*exp(-pow((rd-8.)/3.,2.));
  h+=uRip*.6*(.5+.5*sin(re*1.15-uTime*9.))*exp(-re*.06)*smoothstep(1.,5.,re);
  h+=uDive*.4*(.5+.5*sin(rd*1.3-uTime*10.))*exp(-rd*.08)*smoothstep(1.,4.,rd);
  return h*uK;}
void main(){vec2 q=position.xz+uOff;float h=hgt(q),e=.6*uK;
  vec3 n=normalize(vec3(hgt(q-vec2(e,0.))-hgt(q+vec2(e,0.)),2.*e,hgt(q-vec2(0.,e))-hgt(q+vec2(0.,e))));
  vH=h/uK;vL=max(0.,dot(n,normalize(vec3(.35,.85,.45))));vP=vec3(q.x,h,q.y);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(q.x,h+.22*uK,q.y,1.);}`;
const FS_SAND=NOISE+`uniform vec2 uC;uniform float uRad,uA,uK;varying vec3 vP;varying float vH,vL;
void main(){float r=length(vP.xz-uC)/uRad;float g=vn(vP.xz*1.7/uK);
  float edge=1.-smoothstep(.55+.25*vn(vP.xz*.25/uK),1.,r);float a=uA*edge*smoothstep(-1.*uK,.3*uK,vP.z);if(a<.01)discard;
  vec3 c=mix(vec3(.6,.43,.25),vec3(.84,.66,.42),g)*(.45+.75*vL);c=mix(c,c*.7,smoothstep(.5,-1.,vH));
  gl_FragColor=vec4(c,a);}`;
// the dust walls behind the goal and along the side walls (aW: 0 the back wall, 1 a side wall; aX: how far along it)
const VS_WALL=`attribute vec2 aW;varying vec3 vP;varying vec2 vW;void main(){vP=position;vW=aW;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const FS_WALL=NOISE+`uniform float uTime,uA,uH,uFront,uDir,uOct,uK;varying vec3 vP;varying vec2 vW;
void main(){float along=vW.y,y=vP.y/uK;
  float n=fbm(vec2(along*.045-uTime*.55*uDir,y*.05-uTime*.12),uOct),m=fbm(vec2(along*.11+uTime*.3,y*.12),uOct-1.);
  float top=uH*(.8+.4*n),a=smoothstep(top,top*.55,y)*smoothstep(-1.,4.,y);
  a*=smoothstep(.25,.75,n+.25*m);
  if(vW.x<.5)a*=smoothstep(uFront+12.*uK,uFront-12.*uK,vP.x*uDir);
  a*=uA*.85;if(a<.01)discard;
  vec3 c=mix(vec3(.38,.24,.13),vec3(.86,.62,.36),clamp(y/40.+m*.5,0.,1.));
  gl_FragColor=vec4(c,a);}`;
// the blowing sand: puffs and grains that loop through a box on the wind, swirling round the worm, in the vertex shader
// (aP: where in the box, 0..1; aR: seed, size, kind 0 puff 1 grain)
const VS_DUST=`attribute vec3 aP,aR;uniform float uTime,uScale,uW,uH,uZ0,uZ1,uFront,uDir,uSwirl,uA,uK,uMax;uniform vec2 uE;varying float vA,vKind,vSeed;
void main(){float grain=aR.z,sp=(grain>.5?34.:16.)*uK*(.7+.6*aR.x);
  float u=fract(aP.x+uTime*sp/uW);float x=(u-.5)*uW*uDir;
  float y=aP.y*uH*(grain>.5?.75:1.)+sin(uTime*(1.+aR.x)+aR.x*40.)*2.*uK;
  float z=mix(uZ0,uZ1,aP.z)+cos(uTime*.8+aR.x*30.)*2.5*uK;
  vec2 q=vec2(x,z)-uE;float d2=dot(q,q)/(uK*uK),sw=uSwirl*(grain>.5?2.4:1.4)/(1.+d2/260.);
  float cs=cos(sw),sn=sin(sw);q=vec2(cs*q.x-sn*q.y,sn*q.x+cs*q.y);x=q.x+uE.x;z=q.y+uE.y;
  y+=uSwirl*6.*uK/(1.+d2/120.)*aP.y;
  vec4 mv=modelViewMatrix*vec4(x,y,z,1.);gl_Position=projectionMatrix*mv;
  float sz=(grain>.5?.35:(5.+7.*aR.y)*.75)*uK;
  gl_PointSize=grain>.5?clamp(sz*uScale/max(1.,-mv.z),1.5,5.):min(sz*uScale/max(1.,-mv.z),uMax);
  float f=smoothstep(uFront+8.*uK,uFront-8.*uK,x*uDir);
  vA=uA*f*smoothstep(0.,.06,u)*smoothstep(1.,.94,u)*smoothstep(grain>.5?2.*uK:7.*uK,grain>.5?5.*uK:20.*uK,-mv.z);vKind=grain;vSeed=aR.x;}`;
const FS_DUST=`varying float vA,vKind,vSeed;
void main(){vec2 c=gl_PointCoord-.5;float r=length(c)*2.;if(r>1.)discard;float a;vec3 col;
  if(vKind>.5){a=(1.-r)*.7;col=vec3(.95,.78,.52);}
  else{r*=.75;float an=atan(c.y,c.x);a=exp(-r*r*3.5)*(1.-r)*.17*(.7+.3*sin(vSeed*50.+an*3.)*sin(vSeed*20.+an*5.+r*6.));col=mix(vec3(.55,.36,.2),vec3(.8,.6,.38),vSeed);}
  a*=vA;if(a<.004)discard;gl_FragColor=vec4(col,a);}`;
// thrown sand: clumps that fly and fall, and dust plumes that billow up (aT: start, life; aS: size, seed, kind 0 clump 1 plume)
const VS_SPRAY=`attribute vec3 aV,aS;attribute vec2 aT;uniform float uTime,uScale,uK,uMax;varying float vAge,vKind,vSeed,vNear;
void main(){float t=uTime-aT.x,age=t/aT.y;
  if(age<0.||age>1.){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=0.;vAge=1.;vKind=0.;vSeed=0.;vNear=0.;return;}
  vec3 p;float sz;
  if(aS.z<.5){p=position+aV*t;p.y-=15.*uK*t*t;sz=aS.x;}
  else{p=position+aV*((1.-exp(-1.8*t))/1.8);p.y+=1.2*uK*t*t;sz=aS.x*(.5+1.2*age);}
  p.y=max(p.y,.15*uK);
  vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=min(sz*uScale/max(1.,-mv.z),uMax);
  vAge=age*1.;vKind=aS.z;vSeed=aS.y;vNear=aS.z<.5?1.:smoothstep(5.*uK,16.*uK,-mv.z);}`;
const FS_SPRAY=`varying float vAge,vKind,vSeed,vNear;
void main(){vec2 c=gl_PointCoord-.5;float r=length(c)*2.;if(r>1.)discard;float a;vec3 col;
  if(vKind<.5){a=smoothstep(1.,.6,r)*(1.-vAge*vAge);col=mix(vec3(.5,.34,.19),vec3(.78,.6,.38),vSeed);}
  else{a=(1.-r)*(1.-r)*.35*(1.-vAge);col=mix(vec3(.62,.45,.27),vec3(.85,.68,.45),vSeed);}
  a*=vNear;if(a<.004)discard;gl_FragColor=vec4(col,a);}`;
// the dusty tint over the whole picture: darker and more orange toward the sky, with streaks of blowing sand
const VS_TINT=`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const FS_TINT=NOISE+`uniform float uA,uTime,uOct,uDir;uniform vec2 uAsp;varying vec2 vUv;
void main(){vec2 p=vUv*uAsp;float n=fbm(vec2(p.x*2.2-uTime*1.6*uDir,p.y*7.),uOct);
  float a=uA*(.2+.22*vUv.y+.2*smoothstep(.35,.85,n));
  vec3 c=mix(vec3(.45,.24,.09),vec3(.7,.42,.18),n);gl_FragColor=vec4(c,a);}`;

// ---------------------------------------------------------------------------------------------------------------------
//  Geometry shared by every effect (never disposed: the arena's effect and the previews share it)
// ---------------------------------------------------------------------------------------------------------------------
// the teeth: five rings, more teeth in the outer rings; each tooth a little five-sided cone (base y 0, tip y 1)
const teethGeo=(()=>{
  const RINGS=[24,21,18,16,13],P=[],A=[],I=[];let base=0;
  RINGS.forEach((n,k)=>{for(let j=0;j<n;j++){
    const a=(j+(k%2)*.5)/n*Math.PI*2,sz=.8+Math.random()*.4;
    for(let b=0;b<5;b++){const q=b/5*Math.PI*2;P.push(Math.cos(q),0,Math.sin(q));A.push(k,a,sz)}
    P.push(0,1,0);A.push(k,a,sz);
    for(let b=0;b<5;b++)I.push(base+b,base+5,base+(b+1)%5);
    base+=6;
  }});
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('aT',new THREE.Float32BufferAttribute(A,3));g.setIndex(I);
  return g;
})();
const tubeGeo=new THREE.CylinderGeometry(1,1,1,30,64,true);
const ROT=new THREE.Euler();

// ---------------------------------------------------------------------------------------------------------------------
//  One effect over one scene (the arena, or the preview's little pitch)
// ---------------------------------------------------------------------------------------------------------------------
// o: {scene, renderer, camera(), low(), reduced(), holdLeft() (seconds until it must be gone, or null), audio(),
//     shake(a), main, hold (seconds, when holdLeft() is null), ball(): the ball's material,
//     D: {AW, AL, GW, GH, GD (the arena's half width and length, the goal's half width, height and depth), BR (the ball's
//     radius), K (scale: 1 in the arena)}}
// The group stands on the goal line that was scored in, facing the pitch, so +z is toward the field.
function Effect(o){
  const D=o.D,K=D.K,made=[];
  const keep=x=>{made.push(x);return x};
  const sh=(vs,fs,u,extra)=>keep(new THREE.ShaderMaterial(Object.assign({vertexShader:vs,fragmentShader:fs,uniforms:u,transparent:true,depthWrite:false},extra)));
  const group=new THREE.Group();group.name='sandworm';
  const U={uTime:{value:0},uK:{value:K},uScale:{value:400},uOct:{value:4},uDir:{value:1},uFront:{value:0},uA:{value:0}};
  const E=new V3(0,0,24*K),DV=new V3(0,0,6*K);   // where the worm comes up, and where it dives
  const vE=new THREE.Vector2(),vD=new THREE.Vector2();

  // ---- the worm ----
  const WU={uP0:{value:new V3()},uP1:{value:new V3()},uP2:{value:new V3()},uP3:{value:new V3()},uR:{value:6.5*K},uOpen:{value:0},uGulp:{value:-1},uGulpA:{value:0},uK:U.uK,uRibs:{value:26}};
  const worm=new THREE.Mesh(tubeGeo,sh(VS_WORM,FS_WORM,WU,{transparent:false,depthWrite:true,side:THREE.DoubleSide}));worm.frustumCulled=false;
  const TU={uM:{value:new V3()},uT:{value:new V3()},uS:{value:new V3()},uU:{value:new V3()},uOpen:WU.uOpen,uR:WU.uR};
  const teeth=new THREE.Mesh(teethGeo,sh(VS_TEETH,FS_TEETH,TU,{transparent:false,depthWrite:true}));teeth.frustumCulled=false;
  // ---- the sand patch ----
  const SR=24*K,SC=new THREE.Vector2(0,15*K);
  const sandGeo=keep(new THREE.PlaneGeometry(SR*2,SR*2,80,80));sandGeo.rotateX(-Math.PI/2);
  const SU={uE:{value:vE},uD:{value:vD},uOff:{value:SC},uC:{value:SC},uRad:{value:SR},uBulge:{value:0},uRip:{value:0},uCrater:{value:0},uDive:{value:0},uTime:U.uTime,uK:U.uK,uA:{value:0}};
  const sand=new THREE.Mesh(sandGeo,sh(VS_SAND,FS_SAND,SU,{polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));sand.frustumCulled=false;sand.renderOrder=2;
  // ---- the dust walls: one behind the goal, one along each side wall ----
  const Z1=80*K,WH=50*K;
  const wallGeo=(()=>{
    const P=[],W=[],I=[];
    const quad=(ax,az,bx,bz,kind)=>{const b=P.length/3,len=Math.hypot(bx-ax,bz-az)/K,nx=24;
      for(let j=0;j<=1;j++)for(let i=0;i<=nx;i++){const f=i/nx;P.push(ax+(bx-ax)*f,j*WH,az+(bz-az)*f);W.push(kind,f*len+(kind?az/K:0))}
      for(let i=0;i<nx;i++)I.push(b+i,b+i+1,b+nx+1+i,b+i+1,b+nx+2+i,b+nx+1+i)};
    quad(-D.AW,-D.GD-2*K,D.AW,-D.GD-2*K,0);
    quad(-D.AW+1.5*K,-D.GD,-D.AW+1.5*K,Z1,1);quad(D.AW-1.5*K,-D.GD,D.AW-1.5*K,Z1,1);
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('aW',new THREE.Float32BufferAttribute(W,2));g.setIndex(I);return keep(g);
  })();
  const LU={uTime:U.uTime,uA:{value:0},uH:{value:0},uFront:U.uFront,uDir:U.uDir,uOct:U.uOct,uK:U.uK};
  const walls=new THREE.Mesh(wallGeo,sh(VS_WALL,FS_WALL,LU,{side:THREE.DoubleSide}));walls.frustumCulled=false;walls.renderOrder=3;
  // ---- the blowing sand: one puff in three, the rest grains, so the first 40% (Fast, phones) has both ----
  const ND=2400,dg=keep(new THREE.BufferGeometry());
  {const p=new Float32Array(ND*3),r=new Float32Array(ND*3);
    for(let i=0;i<ND;i++){p[i*3]=Math.random();p[i*3+1]=Math.pow(Math.random(),1.6);p[i*3+2]=Math.random();r[i*3]=Math.random();r[i*3+1]=Math.random();r[i*3+2]=i%3?1:0}
    dg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(ND*3),3));dg.setAttribute('aP',new THREE.BufferAttribute(p,3));dg.setAttribute('aR',new THREE.BufferAttribute(r,3))}
  const DU={uTime:U.uTime,uScale:U.uScale,uW:{value:D.AW*2},uH:{value:38*K},uZ0:{value:-D.GD},uZ1:{value:Z1},uFront:U.uFront,uDir:U.uDir,uSwirl:{value:0},uA:{value:0},uK:U.uK,uE:{value:vE},uMax:{value:220}};
  const dust=new THREE.Points(dg,sh(VS_DUST,FS_DUST,DU));dust.frustumCulled=false;dust.renderOrder=5;
  // ---- thrown sand: a pool, each written once when it is thrown ----
  const N=520,fg=keep(new THREE.BufferGeometry());
  const A=(n,k)=>{const a=new THREE.BufferAttribute(new Float32Array(n*k),k);a.setUsage(THREE.DynamicDrawUsage);return a};
  fg.setAttribute('position',A(N,3));fg.setAttribute('aV',A(N,3));fg.setAttribute('aT',A(N,2));fg.setAttribute('aS',A(N,3));
  const FA=['position','aV','aT','aS'].map(k=>fg.attributes[k]),fP=FA[0].array,fV=FA[1].array,fT=FA[2].array,fS=FA[3].array;
  for(let i=0;i<N;i++){fT[i*2]=-1e9;fT[i*2+1]=1}
  const YU={uTime:U.uTime,uScale:U.uScale,uK:U.uK,uMax:{value:260}};
  const spray=new THREE.Points(fg,sh(VS_SPRAY,FS_SPRAY,YU));spray.frustumCulled=false;spray.renderOrder=6;
  let next=0,lo=N,hi=-1,wrap=false;
  function emit(x,y,z,vx,vy,vz,life,size,plume){
    const i=next;next=(next+1)%N;if(!next)wrap=true;
    if(i<lo)lo=i;if(i>hi)hi=i;
    fP[i*3]=x;fP[i*3+1]=y;fP[i*3+2]=z;fV[i*3]=vx;fV[i*3+1]=vy;fV[i*3+2]=vz;fT[i*2]=U.uTime.value;fT[i*2+1]=life;
    fS[i*3]=size;fS[i*3+1]=Math.random();fS[i*3+2]=plume?1:0;
  }
  function flush(){
    if(hi<0)return;
    for(const a of FA){const k=a.itemSize;if(a.addUpdateRange&&!wrap){a.clearUpdateRanges();a.addUpdateRange(lo*k,(hi-lo+1)*k)}else if(a.clearUpdateRanges)a.clearUpdateRanges();a.needsUpdate=true}
  }
  spray.onBeforeRender=()=>{lo=N;hi=-1;wrap=false};
  // ---- the dusty tint over the picture ----
  const IU={uA:{value:0},uTime:U.uTime,uOct:U.uOct,uDir:U.uDir,uAsp:{value:new THREE.Vector2(1,1)}};
  const tint=new THREE.Mesh(keep(new THREE.PlaneGeometry(2,2)),sh(VS_TINT,FS_TINT,IU,{depthTest:false}));tint.frustumCulled=false;tint.renderOrder=60;
  // ---- the stand-in ball (the real one is hidden after a goal) ----
  const ballM=new THREE.Mesh(keep(new THREE.SphereGeometry(D.BR,28,18)),o.ball());ballM.frustumCulled=false;
  group.add(worm,teeth,sand,walls,dust,spray,tint,ballM);

  // ---- the spine: keyframes for the curve's last two points (relative to E, in units of K; x toward the middle of the
  // goal, as the worm comes up to one side of it), smoothed through ----
  const KF=[ // story time, P2 (x y z), P3 (x y z)
    [0,    0,-16,2,   0,-12,0],
    [.66,  0,-8,1.5,  0,-3,0],
    [1.0,  -1,18,1,   1,28,0],
    [1.36, 4,31,0,    13,14,-3],
    [1.62, 4,31,0,    13,17,-3],
    [2.02, 6,22,-4,   10,2,-9],
    [2.42, 6,4,-6,    8,-22,-10],
    [2.85, 4,-26,-6,  6,-42,-8]];
  // each keyframe's speed, from its neighbours and the time between them, so the worm never changes speed in one frame
  // at a keyframe (it starts at rest and is still diving at the end)
  const KM=KF.map((k,i)=>{const a=KF[Math.max(0,i-1)],b=KF[Math.min(KF.length-1,i+1)],m=[];
    for(let j=1;j<7;j++)m.push(i?(b[j]-a[j])/(b[0]-a[0]):0);return m});
  const P2=new V3(),P3=new V3(),KV=[0,0,0,0,0,0];
  function spineAt(st){
    let i=0;while(i<KF.length-2&&st>=KF[i+1][0])i++;
    const k1=KF[i],k2=KF[i+1],m1=KM[i],m2=KM[i+1],h=k2[0]-k1[0];
    const f=clamp((st-k1[0])/h,0,1),f2=f*f,f3=f2*f,v=KV;
    const a=2*f3-3*f2+1,b=(f3-2*f2+f)*h,c2=-2*f3+3*f2,d=(f3-f2)*h;
    for(let j=0;j<6;j++)v[j]=a*k1[j+1]+b*m1[j]+c2*k2[j+1]+d*m2[j];
    const sway=Math.sin(st*2.3)*1.2,c=S.side*S.xs;
    P2.set(E.x+(v[0]*c+sway)*K,v[1]*K,E.z+v[2]*K);P3.set(E.x+(v[3]*c+sway*1.4)*K,v[4]*K,E.z+v[5]*K);
    WU.uP0.value.set(E.x-6*c*K,-34*K,E.z+6*K);WU.uP1.value.set(E.x,-6*K,E.z+K);WU.uP2.value.copy(P2);WU.uP3.value.copy(P3);
  }
  // a point on the spine (the same curve as the shader's bz), and its direction
  const _a=new V3(),_b=new V3();
  function bz(v,out){const u=1-v,w=WU;return out.copy(w.uP0.value).multiplyScalar(u*u*u).addScaledVector(w.uP1.value,3*u*u*v).addScaledVector(w.uP2.value,3*u*v*v).addScaledVector(w.uP3.value,v*v*v)}
  function bzd(v,out){const u=1-v,w=WU;out.copy(w.uP1.value).sub(w.uP0.value).multiplyScalar(3*u*u);_a.copy(w.uP2.value).sub(w.uP1.value);out.addScaledVector(_a,6*u*v);_a.copy(w.uP3.value).sub(w.uP2.value);return out.addScaledVector(_a,3*v*v)}
  function mouthFrame(){
    bz(1,TU.uM.value);const T=bzd(1,TU.uT.value).normalize(),S=TU.uS.value.set(1,0,0);
    S.addScaledVector(T,-T.x).normalize();TU.uU.value.crossVectors(S,T);
  }

  // compile the shaders ahead of time, so the first goal does not stall a frame
  function warm(){
    try{spineAt(1.2);mouthFrame();o.scene.add(group);o.renderer.compile(o.scene,o.camera());if(G.warmDraw)G.warmDraw(group,o.scene,o.camera(),o.renderer)}catch(e){}
    o.scene.remove(group);
  }

  // ---- the sound: the storm's roar, the worm's rumble and roar, the burst, the gulp and the dive (all made here) ----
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
  function sound(ts){
    const A=o.audio();if(!A||!A.actx._noise)return;
    try{
      const t=A.actx.currentTime,v=o.main?1:.6,at=s=>t+s*ts;
      nz(A,t,3.1*ts,'bandpass',420,260,.5,.17*v,.5*ts,.9*ts);           // the storm
      nz(A,t+.1,2.9*ts,'highpass',2600,0,.4,.045*v,.4*ts,.8*ts);         // sand hissing past
      osc(A,t+.05,2.6*ts,'sine',36,27,.26*v,.5*ts);                       // a deep rumble under the ground
      nz(A,at(.7),.9,'lowpass',700,140,.7,.3*v,.02,.7);osc(A,at(.7),.8,'sine',85,34,.32*v,.02);   // the burst
      osc(A,at(.86),1.1,'sawtooth',96,58,.11*v,.12,520);osc(A,at(.86),1.0,'square',48,36,.08*v,.1,320);   // the worm's roar
      osc(A,at(1.43),.34,'sine',300,62,.24*v,.02);nz(A,at(1.43),.3,'lowpass',420,120,.8,.14*v,.02,.25);   // the gulp
      nz(A,at(2.0),1.0,'lowpass',520,90,.7,.22*v,.05,.8);osc(A,at(2.0),.9,'sine',62,30,.22*v,.05);       // the dive
    }catch(e){}
  }

  // ---- playing ----
  const S={live:false,t:0,st:0,ts:1,sg:1,red:false,low:false,ev:0,side:1,xs:1};
  const HOLD=o.hold||3.4;
  const b0=new V3(),bh=new V3(),_c=new V3(),_v=new V3(),_s2=new THREE.Vector2();
  function play(p){
    const hl=o.holdLeft();if(hl!==null&&hl<2.2)return false;   // too close to the kickoff for the worm: the plain fireball
    if(S.live)stop();
    S.live=true;S.t=0;S.st=0;S.ev=0;S.sg=p.z>0?1:-1;S.red=!!o.reduced();S.low=!!o.low();
    S.ts=hl===null?1:Math.min(1,(hl-.5)/2.7);
    group.position.set(0,0,S.sg*D.AL);group.rotation.y=S.sg>0?Math.PI:0;group.updateMatrixWorld(true);
    // the worm comes up between the goal and the camera, far enough from the camera to be seen whole
    group.worldToLocal(_c.copy(o.camera().position));
    // and to one side of the goal, clear of the GOAL! banner in the middle of the screen (the side further from the
    // middle of the picture, while still in it), then reaches in for the ball
    const ez=clamp(_c.z-45*K,12*K,30*K),cam=o.camera();cam.updateMatrixWorld();
    // (on a narrow screen, such as a phone held upright, it comes up nearer the middle so it stays in the picture)
    let c=Math.random()<.5?1:-1,w=.3;
    found:for(const off of [1,.75,.5,.3])for(const k of [1,-1]){
      _v.set(-k*20*off*K,15*K,ez).applyMatrix4(group.matrixWorld).project(cam);
      if(_v.z<1&&Math.abs(_v.x)<.8){_c.set(k*20*off*K,15*K,ez).applyMatrix4(group.matrixWorld).project(cam);
        c=Math.abs(_c.x)<.8&&Math.abs(_c.x)>Math.abs(_v.x)?-k:k;w=off;break found}}
    S.side=c;S.xs=w;
    E.set(-c*20*w*K,0,ez);DV.set(E.x+9*c*w*K,0,E.z-9*K);vE.set(E.x,E.z);vD.set(DV.x,DV.z);SC.set(E.x+5*c*w*K,E.z-4*K);
    U.uDir.value=Math.random()<.5?1:-1;U.uFront.value=-D.AW*1.4;
    group.worldToLocal(b0.copy(p));b0.y=Math.max(b0.y,D.BR);bh.set(E.x+14.2*c*w*K,11.8*K,E.z-3.4*K);
    ballM.material=o.ball();ballM.visible=true;ballM.position.copy(b0);
    for(let i=0;i<N;i++)fT[i*2]=-1e9;lo=0;hi=N-1;wrap=true;flush();
    spineAt(0);mouthFrame();WU.uOpen.value=0;WU.uGulp.value=-1;WU.uGulpA.value=0;ballM.scale.setScalar(1);
    o.scene.add(group);
    update(0);
    sound(S.ts);
    if(!S.red&&o.shake)o.shake(.15);
    return true;
  }
  // sand thrown up from a ring round a point (the burst and the dive)
  function erupt(c,n,up,out,plumes){
    for(let i=0;i<n;i++){const a=Math.random()*Math.PI*2,r=rand(1,5)*K,s=rand(.3,1)*out*K;
      emit(c.x+Math.cos(a)*r,rand(0,2)*K,c.z+Math.sin(a)*r,Math.cos(a)*s,rand(.5,1)*up*K,Math.sin(a)*s,rand(1,1.7),rand(.8,2)*K,false)}
    for(let i=0;i<plumes;i++){const a=Math.random()*Math.PI*2,r=rand(2,7)*K;
      emit(c.x+Math.cos(a)*r,rand(0,3)*K,c.z+Math.sin(a)*r,Math.cos(a)*rand(3,9)*K,rand(3,10)*K,Math.sin(a)*rand(3,9)*K,rand(1.2,2),rand(7,13)*K,true)}
  }
  function update(dt){
    if(!S.live)return;
    S.t+=dt;S.st+=dt/S.ts;U.uTime.value+=dt;
    const t=S.t,st=S.st,low=S.low,q=low?.45:1,red=S.red,cam=o.camera();
    U.uScale.value=o.renderer.domElement.height/(2*Math.tan(cam.fov*Math.PI/360));U.uOct.value=low?2:4;
    DU.uMax.value=low?68:105;dg.setDrawRange(0,low?Math.round(ND*.4):ND);
    o.renderer.getDrawingBufferSize(_s2);IU.uAsp.value.set(_s2.x/Math.max(1,_s2.y),1);
    const hl=o.holdLeft(),left=hl===null?HOLD-t:hl,fade=clamp((left-.15)/.85,0,1);
    // the storm rolls in from one side and clears at the end
    const storm=sm(0,.6,st)*fade;
    U.uFront.value=-D.AW*1.4+D.AW*2.9*sm(0,.8,st);
    LU.uA.value=storm;LU.uH.value=42*sm(0,.7,st);DU.uA.value=storm;DU.uSwirl.value=(red?.35:1)*sm(.5,1.2,st)*(1-sm(2.2,2.9,st))*(st*.9);
    group.worldToLocal(_c.copy(cam.position));IU.uA.value=storm*.95*clamp(1.5-_c.distanceTo(E)/(110*K),.35,1);   // less tint far from the storm
    // the sand: spills in, bulges, bursts into a crater, ripples, and swallows the worm again nearer the goal
    SU.uA.value=sm(.05,.55,st)*fade*.96;
    SU.uBulge.value=sm(.12,.66,st)*(1-sm(.68,.8,st));SU.uCrater.value=sm(.7,.85,st)*(1-.6*sm(2.3,2.9,st));
    SU.uRip.value=sm(.1,.5,st)*(1-sm(2.4,3,st));SU.uDive.value=sm(1.9,2.15,st)*(1-.5*sm(2.6,3,st));
    if(!red&&st<.72&&st>.2&&Math.random()<dt*30*q)emit(E.x+rand(-3,3)*K,SU.uBulge.value*4*K,E.z+rand(-3,3)*K,rand(-2,2)*K,rand(2,6)*K,rand(-2,2)*K,rand(.6,1),rand(.5,1.2)*K,false);
    // the worm
    spineAt(st);
    WU.uOpen.value=st<.82?0:st<1.36?sm(.82,1.02,st):1-sm(1.36,1.46,st);
    // the swallowed ball: a bulge that swells in at the lips, runs down the throat and smooths away
    WU.uGulp.value=.97-(st-1.44)/.66*.75;WU.uGulpA.value=sm(1.4,1.5,st)*(1-sm(1.8,2.1,st));
    mouthFrame();
    worm.visible=teeth.visible=st>.6&&st<2.95;
    // events: the burst, sand falling off the body, the dive
    if(S.ev<1&&st>=.72){S.ev=1;erupt(E,Math.round(170*q),26,14,Math.round(24*q));if(!red&&o.shake)o.shake(.6)}
    if(S.ev<2&&st>=2.0){S.ev=2;erupt(DV,Math.round(120*q),18,10,Math.round(18*q));if(!red&&o.shake)o.shake(.35)}
    if(st>.8&&st<2.3&&fade>.3){let n=Math.floor(70*q*dt+Math.random());
      while(n--){const v=rand(.45,.95);bz(v,_c);if(_c.y<2*K)continue;bzd(v,_v).normalize();
        emit(_c.x+rand(-3,3)*K,_c.y+rand(1,3)*K,_c.z+rand(-3,3)*K,rand(-2,2)*K+_v.x*4*K,rand(0,3)*K,rand(-2,2)*K+_v.z*4*K,rand(1,1.5),rand(.6,1.4)*K,false)}}
    // the ball: lifted out of the net by the wind, swirled up in front of the goal, snatched and swallowed
    // (one path the whole way: the swirl hands over to the mouth gradually, and the ball shrinks away down the throat)
    if(st<1.5){const k=sm(.05,1.15,st),sw=(1-k)*4*K,a=st*7,w=sm(1.3,1.42,st);
      ballM.position.lerpVectors(b0,bh,k);ballM.position.x+=Math.cos(a)*sw;ballM.position.z+=Math.sin(a)*sw*.6;ballM.position.y+=Math.sin(st*5)*.4*K*k;
      if(w>0){_c.copy(TU.uM.value).addScaledVector(TU.uT.value,-2*K);ballM.position.lerp(_c,w)}
      ballM.scale.setScalar(1-.85*sm(1.4,1.5,st));
      ballM.rotation.y+=dt*5;ballM.rotation.x+=dt*3}
    ballM.visible=st<1.5;
    flush();
    if(left<=.15)stop();
  }
  // puts everything back: the group leaves the scene (it is kept) and the thrown sand is cleared
  function stop(){
    if(!S.live&&!group.parent)return;
    S.live=false;o.scene.remove(group);
    for(let i=0;i<N;i++)fT[i*2]=-1e9;for(const a of FA){if(a.clearUpdateRanges)a.clearUpdateRanges();a.needsUpdate=true}lo=N;hi=-1;wrap=false;
  }
  function dispose(){stop();for(const x of made)x.dispose()}
  return{play,update,stop,dispose,warm,get live(){return S.live},get state(){return S},group,U};
}

// ---------------------------------------------------------------------------------------------------------------------
//  The arena's own effect
// ---------------------------------------------------------------------------------------------------------------------
const main=Effect({scene:G.scene,renderer:G.renderer,camera:()=>G.camera,low:G.low,reduced:G.reduced,holdLeft:G.holdLeft,
  audio:G.audio,shake:G.shake,main:true,ball:()=>G.ballMesh.material,D:{AW:G.AW,AL:G.AL,GW:G.GW,GH:G.GH,GD:G.GD,BR:G.BR||1.825,K:1}});

// ---------------------------------------------------------------------------------------------------------------------
//  The preview: a little pitch with one goal, the player's car and a ball, drawn by whichever renderer shows it
//  (the Locker's own picture, or the garage picture for a captain's Kit). It plays the same effect.
// ---------------------------------------------------------------------------------------------------------------------
function Preview(renderer){
  const sc=new THREE.Scene(),made=[];
  const keep=x=>{made.push(x);return x};
  sc.add(new THREE.HemisphereLight(0xffe0c0,0x2a2016,.95));const dl=new THREE.DirectionalLight(0xffffff,.6);dl.position.set(10,20,12);sc.add(dl);
  const cam=new THREE.PerspectiveCamera(50,16/9,.3,900);cam.position.set(16,9,38);cam.lookAt(0,8,-2);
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
  for(let i=0;i<pp.count;i++){const y=pp.getY(i)/400,c=new THREE.Color(0x0a1434).lerp(new THREE.Color(0x6a4630),Math.max(0,1-Math.abs(y-.05)*5)*.7);cols.push(c.r,c.g,c.b)}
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
  const fx=Effect({scene:sc,renderer,camera:()=>cam,low:G.low,reduced:G.reduced,audio:()=>quiet?null:G.audio(),shake:null,main:false,holdLeft:()=>null,hold:3.6,
    ball:()=>G.ballMesh.material,D:{AW:34,AL:-Z,GW:GWp,GH:GHp,GD:GDp,BR:1.1,K:.6}});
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
