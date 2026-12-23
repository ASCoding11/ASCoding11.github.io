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
 *   3. A sorcerer king rises out of the fire, turning as he comes (0.6 to 1.1 s): a towering hooded figure in dark
 *      emerald robes with an iron crown, two burning green eyes in the dark of his hood and green fire for fists. He is
 *      a real figure, not a picture: he faces the camera, his robe flutters and he is lit by the fire and the lightning.
 *      He lifts both arms to the storm (1 to 1.4 s), lightning forks down into both fists (1.42 s), he draws back and
 *      throws his arms down at the pitch (1.6 to 1.76 s): a second shockwave races out, the cracks flare and a ring of
 *      fire pillars leaps up round the runes. One more bolt strikes (2.1 s), then he burns away from the ground up in
 *      green embers (2.2 to 2.9 s). Green, black and iron throughout; the sky darkens to a deep green.
 *   4. Everything fades before the kickoff countdown (index.html says how long is left: holdLeft()).
 * No full-screen flash: the lightning lights only the cloud and the bolts themselves. With the browser's reduced-motion
 * setting there is no camera shake, only the first bolt, and it fades without flickering (he still rises and casts). On Fast graphics and on
 * phones (G.low()) there are 45% of the flames, embers and smoke and simpler cloud and cracks.
 *
 * Everything here is made once and kept: the ground (runes, cracks, scorch and shockwave are one shader on one mesh),
 * the cloud, three lightning bolts (one mesh, written only when a bolt strikes), two particle pools (fire and smoke,
 * written only when a particle is thrown, moved in the vertex shader), two camera-facing glow cards and the sorcerer
 * king (six meshes that share one shader: his robe, his head and two arms in two parts each). The shaders are compiled a moment after this file loads (warm()), no light is added, and an update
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
// the sorcerer king: a real figure, built from a few meshes that share this one shader (aM: what a vertex belongs to,
// 0 the robe, 1 the hood, 2 iron, 3 a sleeve, 4 an eye or a burning fist; how much it glows). Our own figure: a hooded
// shape in dark emerald robes with an iron crown, two burning green eyes in the dark of the hood and no face.
// The robe's hem flutters in the vertex shader; he burns away from the ground up along uBurn (in his own units).
const VS_FIG=`attribute vec3 aM;uniform float uTime,uFigS,uBillow;varying vec3 vN,vV,vL,vW;varying float vH,vKind,vEm,vFold;
void main(){vec3 p=position;vKind=aM.x;vEm=aM.y;vL=position;vFold=0.;
  if(aM.x<.5){float ang=atan(p.z,p.x),hw=1.-smoothstep(0.,15.,p.y);hw*=hw;
    float f=sin(ang*5.+uTime*3.3+p.y*.4)*.6+sin(ang*8.-uTime*4.7+p.y*.25)*.4;
    p.xz*=1.+hw*(.1*f+.3*uBillow);p.x+=hw*sin(uTime*1.9+p.y*.3)*.7;vFold=f*hw;}
  vec4 wp=modelMatrix*vec4(p,1.);vW=wp.xyz/uFigS;vH=vW.y;
  vec4 mv=viewMatrix*wp;vN=normalize(normalMatrix*normal);vV=-mv.xyz;gl_Position=projectionMatrix*mv;}`;
const FS_FIG=NOISE+`uniform float uTime,uBurn,uFlash,uGlow,uEm;varying vec3 vN,vV,vL,vW;varying float vH,vKind,vEm,vFold;
void main(){if(vH<0.)discard;
  float bn=vn(vW.xy*.55+vW.z*.31)*.65+vn(vW.zy*1.7+3.1)*.35,line=uBurn+(bn-.5)*6.;if(vH<line)discard;
  float edge=smoothstep(line+1.8,line,vH),ang=atan(vL.z,vL.x);
  if(vKind<.5){float tz=abs(fract(ang*2.2+.25*sin(ang*9.))-.5)*2.;if(vL.y<3.2*tz*(.55+.45*sin(ang*17.+1.)))discard;}   // the tattered hem
  else if(vKind<1.5){vec2 o=vec2(vL.x/1.5,(vL.y+.35)/1.85);if(gl_FrontFacing&&vL.z>0.&&dot(o,o)<1.)discard;}            // the hood's opening
  vec3 col;
  if(!gl_FrontFacing&&vKind<3.5)col=vec3(0.,.012,.006);   // inside the hood and the sleeves: dark
  else{vec3 n=normalize(vN),e=normalize(vV);if(!gl_FrontFacing)n=-n;
    float d=max(0.,dot(n,normalize(vec3(.3,.85,.45)))),rim=pow(1.-max(0.,dot(n,e)),2.6);
    vec3 base=vKind>1.5&&vKind<2.5?vec3(.13,.15,.14):vec3(.02,.075,.04);
    col=base*(.45+.9*d)*(1.+.45*vFold);
    col+=vec3(.1,.95,.38)*rim*(.45+.65*uGlow);                              // lit green by the fire
    col+=vec3(.5,1.,.66)*uFlash*(.15+.85*max(0.,n.y))*.4;                     // and from above by the lightning
    if(vKind<.5){float cell=floor(ang*9.),gx=fract(ang*9.);                   // a band of glowing runes round the robe
      float glyph=step(.35,hh(vec2(cell,2.)))*step(.18,gx)*step(gx,.82)*(.55+.45*step(.5,hh(vec2(cell,7.+floor(vL.y*3.)))));
      col+=vec3(.2,1.,.45)*smoothstep(.55,.25,abs(vL.y-4.9))*glyph*uEm*.9;}
    col=mix(col,vec3(.32,1.,.5)*(1.05+.2*sin(uTime*19.+vW.x)),clamp(vEm,0.,1.)*uEm);
  }
  col+=vec3(.45,1.,.55)*edge*1.5;
  gl_FragColor=vec4(col,1.);}`;

// ---------------------------------------------------------------------------------------------------------------------
//  The sorcerer king's shapes, shared by every effect (never disposed: the arena's effect and the previews share them).
//  All in his own units: 26 tall to the tips of the crown, feet at 0, facing +z.
// ---------------------------------------------------------------------------------------------------------------------
const SH_X=4.3,SH_Y=17.6,L1=5.6,L2=6.4,HEAD_Y=22.9;
// the robe's radius at a height (also used to throw embers off him as he burns away)
const PROF=[[0,8.6],[1.5,7.6],[4,6.3],[8,4.9],[12,3.9],[14.5,3.5],[16.5,3.9],[18.2,4.4],[19.3,3.9],[20.1,3.0],[20.8,2.2],[21.3,1.2]];
const crs=(a,b,c,d,t)=>{const t2=t*t,t3=t2*t;return .5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t2+(-a+3*b-3*c+d)*t3)};
function robeR(y){let i=0;while(i<PROF.length-2&&y>=PROF[i+1][0])i++;
  const p0=PROF[Math.max(0,i-1)],p1=PROF[i],p2=PROF[i+1],p3=PROF[Math.min(PROF.length-1,i+2)];
  return Math.max(0,crs(p0[1],p1[1],p2[1],p3[1],clamp((y-p1[0])/(p2[0]-p1[0]),0,1)))}
const FIG=(()=>{
  const E=new THREE.Euler(),Q=new THREE.Quaternion();
  const at=(x,y,z,rx,ry,rz,sx,sy,sz)=>new THREE.Matrix4().compose(new V3(x,y,z),Q.setFromEuler(E.set(rx||0,ry||0,rz||0)),sx===undefined?new V3(1,1,1):new V3(sx,sy,sz));
  // several shapes into one mesh, each vertex marked with what it is (kind) and how much it glows (a number, or a
  // function of the vertex's place in its own shape)
  function Merge(){const P=[],N=[],M=[],I=[];let base=0;const me={
    add(g,m,kind,em){const p=g.attributes.position,ix=g.index,e0=[];
      for(let i=0;i<p.count;i++)e0.push(typeof em==='function'?em(p.getX(i),p.getY(i),p.getZ(i)):em||0);
      if(m)g.applyMatrix4(m);const n=g.attributes.normal;
      for(let i=0;i<p.count;i++){P.push(p.getX(i),p.getY(i),p.getZ(i));N.push(n.getX(i),n.getY(i),n.getZ(i));M.push(kind,e0[i],0)}
      if(ix)for(let i=0;i<ix.count;i++)I.push(base+ix.getX(i));else for(let i=0;i<p.count;i++)I.push(base+i);
      base+=p.count;g.dispose();return me},
    done(){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));
      g.setAttribute('aM',new THREE.Float32BufferAttribute(M,3));g.setIndex(I);return g}};return me}
  // the robe: rings from the hem to the neck, wide at the shoulders, flatter front to back, with a train behind
  const robe=(()=>{const NY=30,NA=44,P=[],I=[],TOP=PROF[PROF.length-1][0];
    for(let j=0;j<=NY;j++){const y=TOP*Math.pow(j/NY,1.15),r=robeR(y),hem=1-sm(0,9,y);
      for(let i=0;i<NA;i++){const a=i/NA*Math.PI*2,c=Math.cos(a),sn=Math.sin(a);
        const sx=1+.24*sm(14,18,y)*(1-sm(19.4,21,y)),sz=(1-.3*sm(6,15,y))*(1+.4*hem*Math.max(0,-sn));
        P.push(c*r*sx,y,sn*r*sz)}}
    for(let j=0;j<NY;j++)for(let i=0;i<NA;i++){const a=j*NA+i,b=j*NA+(i+1)%NA,c=a+NA,d=b+NA;I.push(a,c,b,b,c,d)}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();
    const m=Merge().add(g,null,0,0);
    // iron spikes on the shoulders
    for(const s of[-1,1])for(let k=0;k<3;k++)m.add(new THREE.ConeGeometry(.55-.08*k,3.6-.7*k,6),at(s*(4.5+k*.55),18.9-k*.75,-.3+.1*k,0,0,-s*(.35+.32*k)),2,(x,y)=>y>.6?.8:0);
    return m.done()})();
  // the head: a pointed hood that drapes onto the shoulders, two eyes inside it, an iron band and a crown of spikes
  const head=(()=>{const R=2.7,g=new THREE.SphereGeometry(R,26,18),p=g.attributes.position;
    for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);
      if(y>0){z-=.5*y*y/R;y*=1.22}else{const k=-y/R;x*=1+.3*k;z*=1+.16*k;y*=1.15}
      p.setXYZ(i,x,y,z)}
    g.computeVertexNormals();
    const m=Merge().add(g,null,1,0);
    for(const s of[-1,1])m.add(new THREE.SphereGeometry(.42,10,8),at(s*.86,.12,1.25,0,0,s*.38,1.55,.42,.6),4,1);
    m.add(new THREE.TorusGeometry(2.62,.2,6,30),at(0,1.25,-.3,Math.PI/2-.12,0,0),2,0);
    for(let k=-3;k<=3;k++){const a=k*.5,h=3.4-.55*Math.abs(k);
      m.add(new THREE.ConeGeometry(.3,h,5),at(Math.sin(a)*2.55,1.35+h*.45,Math.cos(a)*2.45-.3,.2*Math.cos(a),0,-.2*Math.sin(a)),2,(x,y)=>y>h*.2?1:0)}
    return m.done()})();
  // an arm hangs down from its own origin: the upper sleeve from the shoulder, the bell sleeve and burning fist from the elbow
  const upper=Merge().add(new THREE.SphereGeometry(1.95,14,10),null,3,0)
    .add(new THREE.CylinderGeometry(1.9,1.45,L1,14,1,true),at(0,-L1/2,0),3,0).done();
  const fore=Merge().add(new THREE.SphereGeometry(1.5,12,8),null,3,0)
    .add(new THREE.CylinderGeometry(1.4,2.5,L2,16,1,true),at(0,-L2/2,0),3,0)
    .add(new THREE.TorusGeometry(2.5,.16,5,20),at(0,-L2,0,Math.PI/2,0,0),2,0)
    .add(new THREE.IcosahedronGeometry(1.25,1),at(0,-L2-.25,0),4,1).done();
  return{robe,head,upper,fore};
})();
// his arms: which way the upper arm and the forearm point (the right arm; the left mirrors x), at rest, raised to the
// sky, drawn back, and thrown forward at the pitch
const POSE={rest:[.28,-.93,.22, .12,-.75,.65],raise:[.62,.72,-.1, .22,.96,.1],wind:[.5,.75,-.42, .2,.85,-.5],slam:[.55,-.35,.76, .3,-.6,.74]};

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
  const fire=Pool(1600,FS_FIRE,THREE.AdditiveBlending,7),smoke=Pool(260,FS_SMOKE,THREE.NormalBlending,6);
  // ---- the blast's glow and the sorcerer king ----
  const glow=new THREE.Mesh(quad,sh(VS_CARD,FS_GLOW,{uSize:{value:new THREE.Vector2(1,1)},uA:{value:0},uCol:{value:new THREE.Color(0x3dff86)}},{blending:THREE.AdditiveBlending}));glow.frustumCulled=false;glow.renderOrder=9;
  // ---- the sorcerer king: six meshes, one shader (see FIG above) ----
  const FU={uTime:U.uTime,uFigS:{value:K},uBillow:{value:0},uBurn:{value:-5},uFlash:{value:0},uGlow:{value:1},uEm:{value:0}};
  const figM=sh(VS_FIG,FS_FIG,FU,{transparent:false,depthWrite:true,side:THREE.DoubleSide});
  const fig=new THREE.Group();fig.rotation.order='YXZ';fig.visible=false;
  const part=g=>{const m=new THREE.Mesh(g,figM);m.frustumCulled=false;fig.add(m);return m};
  part(FIG.robe);const head=part(FIG.head),armU=[part(FIG.upper),part(FIG.upper)],armF=[part(FIG.fore),part(FIG.fore)];
  head.position.set(0,HEAD_Y,.35);head.scale.setScalar(1.2);
  const DOWN=new V3(0,-1,0),_d1=new V3(),_d2=new V3(),_p=new V3(),HAND=[new V3(),new V3()];
  // his arms: blend the poses (every weight eases in and out, so nothing snaps), aim the two parts of each arm, and
  // note where his fists are (in the group's space) for the fire and the lightning
  function pose(wR,wW,wS,wX,shiver){
    const a=POSE.rest,b=POSE.raise,c=POSE.wind,d=POSE.slam;
    for(let s=0;s<2;s++){const sx=s?-1:1;
      for(let j=0;j<2;j++){const i=j*3,v=j?_d2:_d1;let x=a[i],y=a[i+1],z=a[i+2];
        x+=(b[i]-x)*wR;y+=(b[i+1]-y)*wR;z+=(b[i+2]-z)*wR;
        x+=(c[i]-x)*wW;y+=(c[i+1]-y)*wW;z+=(c[i+2]-z)*wW;
        x+=(d[i]-x)*wS;y+=(d[i+1]-y)*wS;z+=(d[i+2]-z)*wS+Math.sin(Math.PI*wS)*.8;   // (the throw comes over the top, not round the side)
        x+=(a[i]-x)*wX;y+=(a[i+1]-y)*wX;z+=(a[i+2]-z)*wX;
        v.set((x+Math.sin(U.uTime.value*47+s*2+j)*shiver)*sx,y,z+Math.cos(U.uTime.value*41+s)*shiver).normalize()}
      armU[s].position.set(sx*SH_X,SH_Y,0);armU[s].quaternion.setFromUnitVectors(DOWN,_d1);
      armF[s].position.copy(armU[s].position).addScaledVector(_d1,L1);armF[s].quaternion.setFromUnitVectors(DOWN,_d2);
      HAND[s].copy(armF[s].position).addScaledVector(_d2,L2+.5)}
    fig.updateMatrix();HAND[0].applyMatrix4(fig.matrix);HAND[1].applyMatrix4(fig.matrix);
  }
  // the strikes' glow where they hit the ground
  const hit=new THREE.Mesh(quad,sh(VS_CARD,FS_GLOW,{uSize:{value:new THREE.Vector2(1,1)},uA:{value:0},uCol:{value:new THREE.Color(0xa8ffc0)}},{blending:THREE.AdditiveBlending}));hit.frustumCulled=false;hit.renderOrder=9;
  let hitT=9;function glowAt(x,y,z){hit.position.set(x,y+2*K,z);hitT=0}
  // the sky darkens to a deep green: a tint over the picture, darker toward the top
  const IU={uA:{value:0}};
  const tint=new THREE.Mesh(quad,sh(VS_TINT,FS_TINT,IU,{depthTest:false}));tint.frustumCulled=false;tint.renderOrder=60;
  group.add(ground,cloud,bolts,smoke.pts,fire.pts,glow,fig,hit,tint);

  // ---- a lightning bolt from the cloud to (x, y, z): a jagged random walk pinned at both ends, and one branch ----
  const offX=new Float32Array(NM),offZ=new Float32Array(NM),bolt={t:[9,9,9],n:0};
  function strike(x,z,y,quiet){
    const b=bolt.n;bolt.n=(bolt.n+1)%NB;bolt.t[b]=0;
    const x0=x+rand(-6,6)*K,z0=z+rand(-4,4)*K,y0=CY-1*K;
    let ox=0,oz=0;for(let i=0;i<NM;i++){ox=ox*.6+rand(-1,1)*2.4*K;oz=oz*.6+rand(-1,1)*2.4*K;offX[i]=ox;offZ[i]=oz}
    const ex=offX[NM-1],ez=offZ[NM-1];
    const put=(i,px,py,pz)=>{const v=(b*PER+i)*6;bp[v]=bp[v+3]=px;bp[v+1]=bp[v+4]=py;bp[v+2]=bp[v+5]=pz};
    for(let i=0;i<NM;i++){const f=i/(NM-1),e=i&&i<NM-1?1:0;put(i,x0+(x-x0)*f+(offX[i]-ex*f)*e,y0+(y-y0)*f,z0+(z-z0)*f+(offZ[i]-ez*f)*e)}
    const j=6+Math.floor(Math.random()*5),s=(b*PER+j)*6,bx=bp[s],by=bp[s+1],bz=bp[s+2],dx=rand(-1,1),dz=rand(-1,1);
    ox=0;for(let i=0;i<NR;i++){const f=i/(NR-1);ox+=rand(-1,1)*1.2*K;put(NM+i,bx+dx*f*9*K+ox,Math.max(.3*K,by-f*10*K),bz+dz*f*9*K-ox*.5)}
    bpa.needsUpdate=true;
    FP.set(x0/K-CC.x/K,z0/K-CC.y/K);
    glowAt(x,y,z);for(let i=0;i<Math.round(18*(S.low?.45:1));i++)fire.emit(x+rand(-1,1)*K,y+.5*K,z+rand(-1,1)*K,rand(-8,8)*K,rand(4,14)*K,rand(-8,8)*K,rand(.4,.8),rand(.25,.45)*K,1);
    if(quiet)return;
    thunder(b===0?.9:.6);
    if(!S.red&&o.shake)o.shake(.25);
  }

  // compile the shaders ahead of time, so the first goal does not stall a frame
  function warm(){
    try{o.scene.add(group);o.renderer.compile(o.scene,o.camera());if(G.warmDraw)G.warmDraw(group,o.scene,o.camera(),o.renderer)}catch(e){}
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
      nz(A,at(.6),.55*ts,'bandpass',180,620,1.1,.1*v,.3*ts,.15);osc(A,at(.6),.6*ts,'sawtooth',40,64,.07*v,.3*ts,240);   // he rises
      osc(A,at(1.72),1.0,'sine',84,26,.34*v,.01);nz(A,at(1.72),1.1,'lowpass',900,120,.6,.3*v,.01,.9);   // he strikes the pitch
      nz(A,at(2.2),.75*ts,'highpass',1700,0,.5,.05*v,.2*ts,.4*ts);   // and burns away
      for(let i=0;i<10;i++)nz(A,at(.7+i*.17)+Math.random()*.08,.04,'bandpass',2400+Math.random()*1800,0,2,.03*v,.004,.03);   // crackling embers
    }catch(e){}
  }

  // ---- playing ----
  const S={live:false,blast:false,t:0,st:0,ts:1,sg:1,red:false,low:false,ev:0,pil:0,cx:0,yaw:0,fs:K};
  const HOLD=o.hold||3.4,BT=[.38,1.42,1.72,2.12];   // the first bolt, the bolts into his fists, the slam, the last bolt
  const _cl=new V3();
  function play(p){
    const hl=o.holdLeft();if(hl!==null&&hl<1.8)return false;   // too close to the kickoff to be worth it: the plain fireball
    if(S.live)stop();
    S.live=true;S.blast=false;S.t=0;S.st=0;S.ev=0;S.pil=0;S.sg=p.z>0?1:-1;S.red=!!o.reduced();S.low=!!o.low();
    S.ts=hl===null?1:Math.min(1,(hl-.45)/2.6);
    S.cx=clamp(S.sg>0?-p.x:p.x,-D.GW*.5,D.GW*.5)*.3;C.set(S.cx,15*K);CC.set(S.cx*.5,10*K);
    group.position.set(0,0,S.sg*D.AL);group.rotation.y=S.sg>0?Math.PI:0;group.updateMatrixWorld(true);
    cloud.position.set(0,CY,0);
    // he faces the camera (within reason), and is kept to a share of the picture from a camera close by
    {const cam=o.camera();group.worldToLocal(_cl.copy(cam.position));
      S.yaw=clamp(Math.atan2(_cl.x-C.x,_cl.z-C.y),-1.1,1.1);
      const v=Math.hypot(_cl.x-C.x,_cl.y-13*K,_cl.z-C.y)*2*Math.tan(cam.fov*Math.PI/360);
      S.fs=K*1.15*clamp(.62*v/(34*K),.45,1);fig.scale.setScalar(S.fs);FU.uFigS.value=S.fs;fig.visible=false}
    fire.clear();smoke.clear();bolt.t[0]=bolt.t[1]=bolt.t[2]=9;hitT=9;
    o.scene.add(group);
    update(0);
    sound(S.ts);
    return true;
  }
  function update(dt){
    if(!S.live)return;
    S.t+=dt;S.st+=dt/S.ts;U.uTime.value+=dt;
    const t=S.t,st=S.st,low=S.low,q=low?.45:1,red=S.red,cam=o.camera(),fs=S.fs;   // (the amount of fire is fixed for the whole effect)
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
    // (the slam sends a second shockwave out and makes the cracks flare again)
    if(st>=BT[2]){const k2=clamp((st-BT[2])/.6,0,1);GU.uSW.value=2+34*(1-Math.pow(1-k2,2));GU.uSWA.value=.85*(1-k2)*(1-k2)*sm(BT[2],BT[2]+.05,st)}
    GU.uCrackA.value*=1+.9*sm(BT[2]-.02,BT[2]+.06,st)*Math.exp(-Math.max(0,st-BT[2])*3.5);
    // the sorcerer king: he rises turning out of the fire, lifts his arms, draws back, throws them down and burns away
    const yk=sm(.6,1.12,st),wR=sm(.95,1.38,st),wW=sm(1.42,1.6,st),wS=sm(1.6,1.76,st),wX=.75*sm(2.15,2.8,st);
    const burn=Math.max(-5+36*sm(2.2,2.9,st),31*(1-fade)-5);
    FU.uBurn.value=burn;FU.uEm.value=sm(.9,1.25,st);
    FU.uBillow.value=.5*sm(.6,.9,st)*(1-sm(1,1.4,st))+sm(1.64,1.78,st)*Math.exp(-Math.max(0,st-1.78)*2.2);
    fig.visible=st>.58&&burn<29;
    fig.position.set(cx,(-(1-yk)*27+Math.sin(st*2.4)*.35*yk)*fs,cz);
    fig.rotation.set(-.1*wR*(1-wS)+.28*wS*(1-wX),S.yaw+(1-yk)*1.5,0);
    head.rotation.x=-.4*wR*(1-wS)+.3*wS*(1-wX);
    pose(wR,wW,wS,wX,red?0:.012*wR*(1-wS));
    // the lightning
    if(S.ev<1&&st>=BT[0]){S.ev=1;strike(cx,cz,0)}
    if(S.ev<2&&st>=BT[1]){S.ev=2;if(!red){strike(HAND[0].x,HAND[0].z,HAND[0].y);strike(HAND[1].x,HAND[1].z,HAND[1].y,true)}}
    if(S.ev<3&&st>=BT[2]){S.ev=3;if(!red&&o.shake)o.shake(.6)}
    if(S.ev<4&&st>=BT[3]){S.ev=4;if(!red){const a=Math.random()*Math.PI*2,r=rand(10,20)*K;strike(cx+Math.cos(a)*r,Math.max(4*K,cz+Math.sin(a)*r),0)}}
    let fl=0;
    for(let b=0;b<NB;b++){const bt=bolt.t[b]+=dt;let a=0;
      if(bt<.32){a=red?1-bt/.32:bt<.06?1:bt<.1?.35:bt<.14?.95:Math.max(0,1-(bt-.14)/.18)}
      BU.uBA.value[b]=a*fade;fl=Math.max(fl,a)}
    CU.uFlash.value=fl*.8*fade;FU.uFlash.value=fl*fade;FU.uGlow.value=CU.uGlow.value;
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
      const col=1-sm(.6,1.3,st);   // (the column dies down as he rises out of it)
      let n=Math.floor(160*q*dt*col+Math.random());while(n--)fire.emit(cx+rand(-3,3)*K,rand(.5,2)*K,cz+rand(-3,3)*K,rand(-3,3)*K,rand(16,30)*K,rand(-3,3)*K,rand(.8,1.3),rand(5,9)*K,0);
      n=Math.floor(24*q*dt*(1-sm(1.8,2.6,st))+Math.random());while(n--){const a=Math.random()*Math.PI*2,r=rand(0,26)*K;fire.emit(cx+Math.cos(a)*r,.4*K,cz+Math.sin(a)*r,rand(-2,2)*K,rand(4,10)*K,rand(-2,2)*K,rand(1.2,2),rand(.2,.4)*K,1)}
      n=Math.floor(22*q*dt*(1-sm(1.4,2.3,st))+Math.random());while(n--)smoke.emit(cx+rand(-3,3)*K,rand(8,16)*K,cz+rand(-3,3)*K,rand(-2,2)*K,rand(8,14)*K,rand(-2,2)*K,rand(1.8,2.4),rand(12,18)*K,2);
    }
    // the slam: fire pillars leap up round the rune ring, from in front of him round to the back
    if(S.ev>=3&&fade>.3){const NP=16,R=20*K;
      while(S.pil<NP&&st>=BT[2]+.02+S.pil*.014){const i=S.pil++,a=S.yaw+(i%2?1:-1)*Math.ceil(i/2)*(Math.PI*2/NP),px=cx+Math.sin(a)*R,pz=cz+Math.cos(a)*R;
        if(pz<K)continue;
        for(let k=Math.round(11*q)+2;k--;)fire.emit(px+rand(-1.2,1.2)*K,rand(.3,9)*K,pz+rand(-1.2,1.2)*K,rand(-2,2)*K,rand(18,40)*K,rand(-2,2)*K,rand(.6,1.05),rand(4.5,7.5)*K,0);
        for(let k=3;k--;)fire.emit(px,K,pz,rand(-6,6)*K,rand(10,26)*K,rand(-6,6)*K,rand(.8,1.5),rand(.25,.45)*K,1)}}
    // his fists burn, and embers fly off him as he burns away
    if(fig.visible&&fade>.3){
      if(st>1&&st<2.3){const rate=(st<BT[2]?55:30)*q*wR;
        for(let s=0;s<2;s++){const h=HAND[s];let n=Math.floor(rate*dt+Math.random());
          while(n--)fire.emit(h.x+rand(-.6,.6)*fs,h.y+rand(-.4,.8)*fs,h.z+rand(-.6,.6)*fs,rand(-2,2)*fs,rand(3,9)*fs,rand(-2,2)*fs,rand(.3,.55),rand(3.2,5.2)*fs,0)}}
      if(burn>0&&burn<26){let n=Math.floor(110*q*dt+Math.random());
        while(n--){const a=Math.random()*Math.PI*2,h=burn+rand(-1,2),r=h<21?robeR(h)+(h>15?2:0):2.6,big=Math.random()<.3;
          _p.set(Math.cos(a)*r,h,Math.sin(a)*r*.8).applyMatrix4(fig.matrix);
          fire.emit(_p.x,_p.y,_p.z,rand(-3,3)*fs,rand(4,12)*fs,rand(-3,3)*fs,rand(.6,1.2),(big?rand(2.5,4.5):rand(.25,.45))*fs,big?0:1)}}
    }
    // the glow of the blast, and of the slam in front of him
    const gk=clamp((st-.45)/.8,0,1),g2=clamp((st-BT[2])/.55,0,1),gu=glow.material.uniforms;
    if(st>=.38&&gk<1){glow.position.set(cx,6*K,cz);const s=(16+40*Math.sqrt(gk))*K;gu.uSize.value.set(s,s);gu.uA.value=.85*(1-gk)*(1-gk)*fade*sm(.38,.46,st)}
    else if(st>=BT[2]&&g2<1){glow.position.set(cx+Math.sin(S.yaw)*7*fs,5*fs,cz+Math.cos(S.yaw)*7*fs);const s=(12+30*Math.sqrt(g2))*K;gu.uSize.value.set(s,s);gu.uA.value=.6*(1-g2)*(1-g2)*fade*sm(BT[2],BT[2]+.05,st)}
    else gu.uA.value=0;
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
