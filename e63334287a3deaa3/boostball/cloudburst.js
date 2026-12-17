/*
 * Boostball: Cloudburst, a goal explosion made for one player (an exclusive gift, see ../captains.js GIFTS and the
 * README). Grey has it, and the captains may wear it too; nobody else is offered it.
 *
 * index.html fetches this file only when it can be needed: the player signed in here has the gift, or a car in the room
 * arrives wearing it. Then it calls window.BoostballCloudburst(G) once with what it lends (GIFTAPI in index.html) and
 * gets back play(), update(), stop(), current() and the little preview used by the Locker and the captains' Kit.
 * index.html decides WHO it plays for (the scorer's account must have the gift, whatever the scorer's data claims).
 *
 * What it looks like (our own design): a storm cloud boils up over the goal that was scored in and a downpour hammers
 * into it (a dense curtain of rain, streaks and splashes). The goal fills and spills: a sheet of water surges out of
 * the goal mouth with a foaming front, spreads over a big piece of that end of the pitch (nearly wall to wall, almost
 * halfway to the centre circle), ripples under the rain and drains away into puddles before the countdown.
 * Cars sitting on the water throw spray and are carried gently outward, away from the goal, by the flow (current()).
 * No full-screen flash and no strobe: the only lightning is a soft glow inside the cloud. With the browser's
 * reduced-motion setting there is no lightning, no surge crest and no camera shake. On Fast graphics and on phones
 * (G.low()) there are fewer raindrops, splashes and ripples and one layer of cloud instead of two.
 *
 * THE PUSH. current(pos, out) gives the flow's speed at a point (world units a second, flat); index.html adds it to
 * the position of each car this page runs (your own, and the bots on the host) while the car is on the floor, during
 * the celebration only. It depends only on the time since this effect started and the goal it started at, never on
 * the graphics setting, so every page pushes its own cars the same way, and it is zero once stop() has run.
 *
 * Everything here is made once and kept (fixed buffers, a ring of splash particles written only when one is thrown,
 * rain that falls in the vertex shader); the shaders are compiled a moment after this file loads (warm()), and no light
 * is added to the scene, so a goal compiles nothing and allocates nothing.
 */
window.BoostballCloudburst=function(G){
'use strict';
const THREE=G.THREE,V3=THREE.Vector3;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,sm=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)},rand=(a,b)=>a+Math.random()*(b-a);

// ---------------------------------------------------------------------------------------------------------------------
//  Shaders
// ---------------------------------------------------------------------------------------------------------------------
const NOISE=`
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1.,0.)),f.x),mix(h21(i+vec2(0.,1.)),h21(i+vec2(1.,1.)),f.x),f.y);}`;
// The flood: one sheet over the goal and that end of the pitch. uR is the front (in the stretched distance below),
// uLevel how full it is, uDrain how far it has drained (0 to 1), uSurge the push of the first wave.
const FLOOD_U=`uniform float uTime,uR,uRmax,uLevel,uDrain,uSurge,uSrc,uKx,uIn,uK,uRain,uCloud,uHi,uGoalW,uCrest;uniform vec4 uFoot;`;
const VS_WATER=FLOOD_U+`
varying vec3 vL,vW;varying float vD;
void main(){
  vec3 p=position;
  float d=length(vec2((p.x-uSrc)*uKx,max(p.z,0.)));
  float lv=uLevel*(1.-uDrain);
  p.y+=uIn*lv*(1.-smoothstep(-1.*uK,5.*uK,p.z));                        // the goal is full and spills over its line
  p.y+=uCrest*uSurge*.8*uK*exp(-pow((d-uR)/(3.2*uK),2.));               // the wave's crest
  p.y+=(.05*sin(p.x*.9/uK+uTime*3.1)+.05*sin(p.z*.7/uK-uTime*2.3))*uK*lv;
  vL=p;vD=d;vec4 w=modelMatrix*vec4(p,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;
}`;
const FS_WATER=FLOOD_U+NOISE+`
varying vec3 vL,vW;varying float vD;
float rings(vec2 q,float sp){vec2 c=floor(q),f=fract(q)-.5;float h=h21(c),ph=fract(uTime*sp+h*7.);
  vec2 o=(vec2(h21(c+3.1),h21(c+5.7))-.5)*.4;float r=length(f-o);return (1.-smoothstep(0.,.07,abs(r-ph*.42)))*(1.-ph);}
void main(){
  if(vL.z<-.2&&abs(vL.x)>uGoalW)discard;                                  // behind the end wall, beside the goal
  float n=vn(vL.xz*.09/uK),n2=vn(vL.xz*.31/uK+7.);
  float Re=uR+(n-.5)*7.*uK;                                               // a ragged front
  float m=1.-smoothstep(Re-2.5*uK,Re,vD);
  float keep=n2*.55+(1.-vD/max(uRmax,1.))*.45;                            // draining: hollows near the goal hold water longest
  m*=smoothstep(uDrain-.08,uDrain+.12,keep)*uLevel;
  if(m<.004)discard;
  vec3 V=normalize(cameraPosition-vW);
  float fr=pow(1.-clamp(V.y,0.,1.),3.);                                   // seen low, it reflects the sky
  float ang=atan(vL.x-uSrc,vL.z+4.*uK);
  float flow=vn(vec2(ang*9.,vD*.28/uK-uTime*2.6)),flow2=vn(vec2(ang*23.,vD*.6/uK-uTime*4.));   // running outward
  float th=clamp(1.-vD/(Re+.001),0.,1.);
  vec3 col=mix(vec3(.15,.43,.53),vec3(.035,.19,.29),th*.7);
  col=mix(col,vec3(.62,.74,.86),fr*.6);
  col+=vec3(.5,.6,.65)*(pow(flow,3.)*.35+pow(flow2,4.)*.25*uHi)*(.4+.6*uSurge+.3*uLevel);
  float fo=exp(-pow((vD-Re+1.2*uK)/(1.6*uK),2.))*(.35+.65*uSurge)*(1.-uDrain);   // foam on the front
  vec2 fq=(vL.xz-uFoot.xy)/uFoot.zw;float foot=1.-smoothstep(.6,1.05,length(fq));
  fo+=foot*uRain*(.2+.5*pow(vn(vL.xz*.8/uK+uTime*vec2(1.3,-.7)),2.));    // churned where the rain hammers down
  float rr=rings(vL.xz*.45/uK,1.6);
  if(uHi>.5)rr+=rings(vL.xz*.8/uK+11.,2.1)*.7;
  col+=vec3(.75,.85,.9)*rr*(foot*.8+.2)*uRain*.7;
  col=mix(col,vec3(.9,.95,1.),clamp(fo,0.,1.)*.85);
  col+=pow(vn(vL.xz*1.7/uK+uTime*vec2(.6,1.1)),14.)*fr*1.4;               // glints
  col*=1.-.22*uCloud*foot;                                                // the storm's shade
  gl_FragColor=vec4(col,min(m*(.55+.25*fr+.4*clamp(fo,0.,1.)),.92));
}`;
// the cloud: soft, ragged, dark underneath, with a glow inside it now and then (never the screen)
const VS_UV=`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const FS_CLOUD=NOISE+`varying vec2 vUv;uniform float uTime,uCloud,uFlash,uLay;uniform vec2 uFP;
void main(){vec2 q=(vUv-.5)*2.;float r=length(q);
  vec2 s=vUv*vec2(5.,3.5)+vec2(uTime*.05,uLay*3.);float n=vn(s)*.5+vn(s*2.03+1.7)*.25+vn(s*4.1+5.3)*.125+vn(s*8.3+2.1)*.0625;
  float cover=(1.-smoothstep(.35,1.,r+(n-.45)*.8));
  vec3 col=mix(vec3(.26,.3,.38),vec3(.6,.65,.74),smoothstep(.3,.85,n)*.85+uLay*.15)*(.8+.35*smoothstep(.2,.9,r));   // slate, lighter at the billowing edges
  col+=vec3(.62,.68,.95)*uFlash*exp(-dot(q-uFP,q-uFP)*3.)*(.4+n);
  gl_FragColor=vec4(col,cover*uCloud*(.72+.28*n));}`;
// raindrops: thin streaks that fall in the vertex shader (nothing is updated per drop)
const VS_RAIN=`attribute vec4 aR;attribute vec2 aC;uniform float uTime,uRain,uTop,uLen,uW,uSpd;uniform vec4 uFoot;
varying float vA,vS,vV;
void main(){
  float sp=uSpd*(.8+.4*aR.w),y=uTop-mod(uTime*sp+aR.z*uTop,uTop);
  vec4 wb=modelMatrix*vec4(uFoot.x+aR.x*uFoot.z,y,uFoot.y+aR.y*uFoot.w,1.);
  vec3 tc=cameraPosition-wb.xyz;float dc=length(tc);vec3 side=normalize(cross(vec3(0.,1.,0.),tc/max(dc,.001)));
  float L=uLen*(.7+.6*aR.w),w=max(uW,dc*.0016);
  vec3 p=wb.xyz+vec3(0.,aC.y*L,0.)+side*aC.x*w;
  vA=step(fract(aR.z*7.31),uRain)*smoothstep(0.,uTop*.08,y)*(1.-smoothstep(uTop*.85,uTop,y))*(.85-.55*aC.y);
  vS=aC.x;vV=aC.y;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;
const FS_RAIN=`varying float vA,vS,vV;void main(){gl_FragColor=vec4(.8,.87,.95,vA*(1.-abs(vS))*.55);}`;
// the curtain: the bulk of the downpour, seen from afar
const FS_CURTAIN=NOISE+`varying vec2 vUv;uniform float uTime,uRain,uLay;
void main(){float s=vn(vec2(vUv.x*160.+uLay*31.,vUv.y*2.5+uTime*2.2)),s2=vn(vec2(vUv.x*67.+3.,vUv.y*1.6+uTime*1.5));
  float a=(pow(s,3.)*.8+pow(s2,2.)*.35)*smoothstep(0.,.12,vUv.y)*(1.-smoothstep(.78,1.,vUv.y))*uRain*.3;
  gl_FragColor=vec4(.74,.82,.9,a);}`;
// splashes and spray: thrown once, they fly in the vertex shader (aT: start time, life; aS: size, kind 0 drop 1 mist)
const VS_DROP=`attribute vec3 aV;attribute vec2 aT,aS;uniform float uTime,uScale,uG,uFloor;varying float vA,vK;
void main(){float t=uTime-aT.x,age=t/aT.y;
  if(age<0.||age>1.){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=0.;vA=0.;vK=0.;return;}
  float mist=step(.5,aS.y);
  vec3 p=position+aV*t;p.y-=.5*uG*t*t*(1.-mist);p.y=max(p.y,uFloor);
  vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;
  float sz=aS.x*(mist>.5?.6+.8*age:1.-age*.4);
  gl_PointSize=min(sz*uScale/max(1.,-mv.z),mist>.5?240.:40.);
  vA=mist>.5?(1.-age)*min(1.,age*6.)*.3:(1.-age*age)*.85;vK=mist;}`;
const FS_DROP=`varying float vA,vK;void main(){vec2 c=gl_PointCoord-.5;float r=length(c)*2.;if(r>1.)discard;
  float a=vK>.5?(1.-r)*(1.-r):(1.-smoothstep(.35,1.,r));vec3 col=vK>.5?vec3(.84,.89,.94):mix(vec3(1.),vec3(.7,.84,.96),r);
  gl_FragColor=vec4(col,a*vA);}`;

// ---------------------------------------------------------------------------------------------------------------------
//  One effect over one scene (the arena, or the preview's little pitch)
// ---------------------------------------------------------------------------------------------------------------------
// o: {scene, renderer, camera(), cars() (car models {g}), low(), reduced(), holdLeft() (seconds until it must be gone,
//     or null), audio(), shake(a), main, hold (seconds, when holdLeft() is null),
//     D: {AW, AL, GW, GH, GD (the arena's half width, half length, the goal's half width, height, depth), K (scale:
//     1 in the arena), RMAX (how far the front spreads), PUSH, SURGE (the flow's speed, world units a second), L (how
//     far the sheet reaches onto the pitch)}}
// The flood's distance is stretched across the pitch (KX), so it spreads wider than it is long.
const KX=.7;
function Effect(o){
  const D=o.D,K=D.K;
  const U={uTime:{value:0},uR:{value:0},uRmax:{value:D.RMAX},uLevel:{value:0},uDrain:{value:0},uSurge:{value:0},uSrc:{value:0},uKx:{value:KX},
    uIn:{value:1.1*K},uK:{value:K},uRain:{value:0},uCloud:{value:0},uHi:{value:1},uGoalW:{value:D.GW+.4*K},uCrest:{value:1},
    uFoot:{value:new THREE.Vector4(0,D.GW*.15,D.GW*1.55,D.GW*.75)},uTop:{value:D.GH*1.75},uLen:{value:1.6*K},uW:{value:.05*K},uSpd:{value:40*K},
    uScale:{value:400},uG:{value:22*K},uFloor:{value:.1*K},uFlash:{value:0},uFP:{value:new THREE.Vector2()},uLay:{value:0}};
  const sh=(vs,fs,u,extra)=>new THREE.ShaderMaterial(Object.assign({vertexShader:vs,fragmentShader:fs,uniforms:u||U,transparent:true,depthWrite:false},extra));
  const waterMat=sh(VS_WATER,FS_WATER,null,{polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4});
  const cloudU=[0,1].map(i=>Object.assign({},U,{uLay:{value:i}}));   // the two layers share every uniform but their own uLay
  const cloudMats=cloudU.map(u=>sh(VS_UV,FS_CLOUD,u,{side:THREE.DoubleSide}));
  const curtU=[0,1].map(i=>Object.assign({},U,{uLay:{value:i}}));
  const curtMats=curtU.map(u=>sh(VS_UV,FS_CURTAIN,u,{side:THREE.DoubleSide}));
  const rainMat=sh(VS_RAIN,FS_RAIN);
  const dropMat=sh(VS_DROP,FS_DROP);
  const MATS=[waterMat,...cloudMats,...curtMats,rainMat,dropMat];
  const group=new THREE.Group();group.name='cloudburst';
  const made=[];
  const keep=x=>{made.push(x);return x};

  // ---- built once and kept ----
  const RAIN_N=2400,DROP_N=1600;
  // the water: a flat sheet from the back of the goal onto the pitch, wall to wall
  const L=D.L,wg=keep(new THREE.PlaneGeometry(D.AW*2,L+D.GD,72,64));wg.rotateX(-Math.PI/2);wg.translate(0,.1*K,(L-D.GD)/2);
  const water=new THREE.Mesh(wg,waterMat);water.renderOrder=2;group.add(water);
  // the cloud: two soft layers over the goal
  const cy=D.GH*1.8,cloud=[0,1].map(i=>{const m=new THREE.Mesh(keep(new THREE.PlaneGeometry(D.GW*3.8,D.GW*2.6)),cloudMats[i]);m.rotation.x=-Math.PI/2;m.position.set(0,cy+i*1.8*K,D.GW*.15);m.renderOrder=8+i;group.add(m);return m});
  // the curtain of rain: two open, oval walls of falling streaks under the cloud
  const curt=[1,.62].map((s,i)=>{const m=new THREE.Mesh(keep(new THREE.CylinderGeometry(1,1,1,48,1,true)),curtMats[i]);m.scale.set(D.GW*1.5*s,cy,D.GW*.72*s);m.position.set(0,cy/2,D.GW*.15);m.renderOrder=5;group.add(m);return m});
  // the raindrops: quads whose corners the vertex shader moves
  const rg=keep(new THREE.BufferGeometry());{
    const P=new Float32Array(RAIN_N*12),R=new Float32Array(RAIN_N*16),C=new Float32Array(RAIN_N*8),I=new Uint32Array(RAIN_N*6),cs=[[-1,0],[1,0],[1,1],[-1,1]];
    for(let i=0;i<RAIN_N;i++){let x,z;do{x=rand(-1,1);z=rand(-1,1)}while(x*x+z*z>1);const ph=Math.random(),w=Math.random();
      for(let c=0;c<4;c++){const j=i*4+c;R.set([x,z,ph,w],j*4);C.set(cs[c],j*2)}I.set([i*4,i*4+1,i*4+2,i*4,i*4+2,i*4+3],i*6)}
    rg.setAttribute('position',new THREE.BufferAttribute(P,3));rg.setAttribute('aR',new THREE.BufferAttribute(R,4));rg.setAttribute('aC',new THREE.BufferAttribute(C,2));rg.setIndex(new THREE.BufferAttribute(I,1));
  }
  const rain=new THREE.Mesh(rg,rainMat);rain.frustumCulled=false;rain.renderOrder=6;group.add(rain);
  // the splashes: a ring of points, each written once when it is thrown
  const dg=keep(new THREE.BufferGeometry());
  const A=(n,k)=>{const a=new THREE.BufferAttribute(new Float32Array(n*k),k);a.setUsage(THREE.DynamicDrawUsage);return a};
  dg.setAttribute('position',A(DROP_N,3));dg.setAttribute('aV',A(DROP_N,3));dg.setAttribute('aT',A(DROP_N,2));dg.setAttribute('aS',A(DROP_N,2));
  const DA=['position','aV','aT','aS'].map(k=>dg.attributes[k]),dP=DA[0].array,dV=DA[1].array,dT=DA[2].array,dS=DA[3].array;
  for(let i=0;i<DROP_N;i++){dT[i*2]=-1e9;dT[i*2+1]=1}
  const drops=new THREE.Points(dg,dropMat);drops.frustumCulled=false;drops.renderOrder=7;group.add(drops);
  let next=0,lo=DROP_N,hi=-1,wrap=false;
  function emit(x,y,z,vx,vy,vz,life,size,mist){
    const i=next;next=(next+1)%DROP_N;if(!next)wrap=true;
    if(i<lo)lo=i;if(i>hi)hi=i;
    dP[i*3]=x;dP[i*3+1]=y;dP[i*3+2]=z;dV[i*3]=vx;dV[i*3+1]=vy;dV[i*3+2]=vz;dT[i*2]=U.uTime.value;dT[i*2+1]=life;dS[i*2]=size;dS[i*2+1]=mist?1:0;
  }
  function flush(){   // send only what was written this frame
    if(hi<0)return;
    for(const a of DA){const k=a.itemSize;if(a.addUpdateRange&&!wrap){a.clearUpdateRanges();a.addUpdateRange(lo*k,(hi-lo+1)*k)}else if(a.clearUpdateRanges)a.clearUpdateRanges();a.needsUpdate=true}
    lo=DROP_N;hi=-1;wrap=false;
  }

  // compile the shaders ahead of time, so the first goal does not stall a frame
  function warm(){try{o.scene.add(group);o.renderer.compile(o.scene,o.camera());if(G.warmDraw)G.warmDraw(group,o.scene,o.camera(),o.renderer)}catch(e){}o.scene.remove(group)}

  // ---- the sound: thunder, then the roar of the rain, all quiet ----
  let voices=[];
  function sound(){
    const A=o.audio();if(!A)return;
    try{
      const c=A.actx,t=c.currentTime,v=o.main?1:.6,out=A.master;
      A.tone(t,1.3,'sine',58,30,.26*v);A.noise(t,1.5,110,.6,.2*v,'lowpass');A.noise(t+.05,.5,900,.8,.05*v);
      const len=Math.max(1.5,(o.holdLeft()===null?o.hold||3.4:o.holdLeft())-.2);
      const hiss=(f,q,g,at)=>{if(!c._cbNoise){const n=c.sampleRate*2,b=c.createBuffer(1,n,c.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;c._cbNoise=b}
        const s=c.createBufferSource(),fl=c.createBiquadFilter(),gn=c.createGain();s.buffer=c._cbNoise;s.loop=true;fl.type='bandpass';fl.frequency.value=f;fl.Q.value=q;
        gn.gain.setValueAtTime(.0001,t+at);gn.gain.exponentialRampToValueAtTime(g*v,t+at+.35);gn.gain.setValueAtTime(g*v,t+len-.6);gn.gain.exponentialRampToValueAtTime(.0001,t+len);
        s.connect(fl);fl.connect(gn);gn.connect(out);s.start(t+at,Math.random());s.stop(t+len+.05);voices.push({s,gn});s.onended=()=>{try{gn.disconnect()}catch(e){}voices=voices.filter(x=>x.s!==s)}};
      hiss(2600,.5,.07,.1);hiss(700,.7,.05,.2);                          // the rain, and the water rushing out
    }catch(e){}
  }
  function hush(){const A=o.audio();if(!A)return;const t=A.actx.currentTime;for(const x of voices){try{x.gn.gain.cancelScheduledValues(t);x.gn.gain.setTargetAtTime(.0001,t,.06);x.s.stop(t+.3)}catch(e){}}voices=[]}

  // ---- playing ----
  // S.sg: which end (+1 the goal at +z); the group stands on that goal line facing the pitch, so +z is toward the field.
  const S={live:false,t:0,sg:1,xs:0,R:0,lv:0,dr:0,surge:0,rain:0,red:false,low:false,flashes:[]};
  const HOLD=o.hold||3.4;
  const toLx=x=>S.sg>0?-x:x,toLz=z=>S.sg>0?D.AL-z:z+D.AL;
  function play(p){
    const hl=o.holdLeft();if(hl!==null&&hl<1.6)return false;   // too close to the kickoff to be worth it: the plain fireball
    if(S.live)stop();
    S.live=true;S.t=0;S.sg=p.z>0?1:-1;S.xs=clamp(toLx(p.x),-D.GW*.6,D.GW*.6);S.R=S.lv=S.dr=S.surge=S.rain=0;S.red=!!o.reduced();
    group.position.set(0,0,S.sg*D.AL);group.rotation.y=S.sg>0?Math.PI:0;
    U.uSrc.value=S.xs;U.uFoot.value.x=S.xs*.5;U.uCrest.value=S.red?0:1;U.uFlash.value=0;
    for(const m of cloud)m.position.x=S.xs*.5;for(const m of curt)m.position.x=S.xs*.5;
    S.flashes=S.red?[]:[{t:.12,x:rand(-.3,.3),y:rand(-.2,.2)},{t:rand(1.1,1.6),x:rand(-.5,.5),y:rand(-.3,.3)}];
    o.scene.add(group);
    sound();
    if(!S.red&&o.shake)o.shake(.3);
    return true;
  }
  const _l=new V3(),_c=new V3();
  const lastPos=new WeakMap();
  function update(dt){
    if(!S.live)return;
    S.t+=dt;const t=S.t;U.uTime.value+=dt;
    const low=!!o.low(),q=low?.45:1;
    const cam=o.camera();U.uScale.value=o.renderer.domElement.height/(2*Math.tan(cam.fov*Math.PI/360));
    // how far along: the flood spreads over 1.5 s, holds, and drains away before the countdown (index.html knows when)
    const hl=o.holdLeft(),left=hl===null?HOLD-t:hl;
    const k=clamp((t-.2)/1.5,0,1);
    S.R=D.RMAX*(1-Math.pow(1-k,3));S.lv=sm(.15,.55,t);S.dr=1-clamp((left-.25)/1.1,0,1);S.surge=(1-k)*sm(.2,.4,t);
    S.rain=sm(.05,.4,t)*(1-sm(0,.7,S.dr));
    U.uR.value=S.R;U.uLevel.value=S.lv;U.uDrain.value=S.dr;U.uSurge.value=S.surge;U.uRain.value=S.rain;U.uCloud.value=sm(0,.35,t)*(1-sm(.3,1,S.dr));
    U.uIn.value=1.1*K*sm(.1,.5,t);U.uHi.value=low?0:1;
    // fewer drops on Fast and phones (the push is the same for everyone)
    rg.setDrawRange(0,Math.round(RAIN_N*(low?.4:1))*6);cloud[1].visible=!low;curt[1].visible=!low;
    // the glow inside the cloud: soft, short and only inside it
    let fl=0;for(const f of S.flashes){const a=t-f.t;if(a>0&&a<.5){fl=Math.max(fl,Math.exp(-a*9)*(1+.6*Math.exp(-Math.pow((a-.18)/.04,2))));U.uFP.value.set(f.x,f.y)}}
    U.uFlash.value=fl*.8*U.uCloud.value;
    // splashes: where the rain lands, the water bursting out of the goal, along the front, and off the cars
    const f=U.uFoot.value,W=D.GW;
    let n=Math.floor(150*q*S.rain*dt+Math.random());
    for(let i=0;i<n;i++){let x,z;do{x=rand(-1,1);z=rand(-1,1)}while(x*x+z*z>1);x=f.x+x*f.z;z=f.y+z*f.w;if(z<0&&Math.abs(x)>W-.5*K)continue;
      const y=(z<0?U.uIn.value:0)+.15*K;for(let j=0;j<2;j++)emit(x,y,z,rand(-2,2)*K,rand(2.5,5.5)*K,rand(-2,2)*K,rand(.25,.45),rand(.18,.32)*K,0)}
    if(Math.random()<10*q*S.rain*dt)emit(f.x+rand(-.7,.7)*f.z,rand(.3,1.5)*K,f.y+rand(-.6,.6)*f.w,rand(-1,1)*K,rand(.3,.9)*K,rand(-1,1)*K,rand(1,1.6),rand(5,8)*K,1);
    if(t>=.25&&t-dt<.25){   // the goal overflows
      const m=Math.round(140*q);for(let i=0;i<m;i++)emit(S.xs*.3+rand(-W,W)*.9,rand(.4,3)*K,rand(-1,1.5)*K,rand(-3,3)*K,rand(4,9)*K,rand(8,17)*K,rand(.8,1.25),rand(.3,.6)*K,0);
      const mm=Math.round(14*q);for(let i=0;i<mm;i++)emit(rand(-W,W)*.8,rand(.5,2)*K,rand(1,5)*K,rand(-1,1)*K,rand(.3,1)*K,rand(2,5)*K,rand(1,1.5),rand(5,9)*K,1);
      if(!S.red&&o.shake)o.shake(.25);
    }
    if(S.surge>.05){n=Math.floor(60*q*S.surge*dt+Math.random());for(let i=0;i<n;i++){const a=rand(-1.45,1.45),x=S.xs+Math.sin(a)*S.R/KX,z=Math.cos(a)*S.R;if(Math.abs(x)>D.AW-4*K)continue;
      emit(x,.2*K,z,Math.sin(a)*3*K,rand(3,6)*K,Math.cos(a)*4*K,rand(.4,.65),rand(.3,.5)*K,0)}}
    for(const m of o.cars())if(m&&m.g){
      const g=m.g;let lp=lastPos.get(g);if(!lp){lp=g.position.clone();lastPos.set(g,lp)}
      _c.copy(g.position).sub(lp).multiplyScalar(1/Math.max(dt,1e-3));lp.copy(g.position);
      if(g.position.y>1.3*K)continue;
      const dep=depth(g.position);if(dep<.15)continue;
      _c.y=0;const sp=Math.min(_c.length(),45*K);
      const rate=(sp>2*K?3+sp/K*.9:0)+S.surge*25;
      let c=Math.min(4,Math.floor(rate*q*dep*dt+Math.random()));if(!c)continue;
      _l.set(toLx(g.position.x),0,toLz(g.position.z));const s=S.sg>0?-1:1,vx=s*_c.x,vz=s*_c.z,ux=sp>.1?vx/sp:0,uz=sp>.1?vz/sp:0;
      while(c--){const side=Math.random()<.5?-1:1;
        emit(_l.x-ux*1.1*K+uz*side*.8*K,.25*K,_l.z-uz*1.1*K-ux*side*.8*K,-vx*.18+uz*side*rand(2,4)*K,rand(2.5,5)*K+sp*.08,-vz*.18-ux*side*rand(2,4)*K,rand(.45,.75),rand(.28,.48)*K,0)}
    }
    flush();
    if(left<=.15||S.dr>=1)stop();
  }
  // how much water there is at a world position (0 to 1), and the flow there (world units a second, flat) in out
  function flowAt(pos,out){
    if(!S.live)return 0;
    const lv=S.lv*(1-S.dr);if(lv<=.001)return 0;
    const lx=toLx(pos.x),lz=toLz(pos.z);
    if(lz<-D.GD-1*K||(lz<0&&Math.abs(lx)>D.GW+K))return 0;
    const d=Math.hypot((lx-S.xs)*KX,Math.max(lz,0));
    const m=(1-sm(S.R-4*K,S.R+K,d))*lv;if(m<=0)return 0;
    if(out){
      const sp=D.PUSH*m*(.5+.5*clamp(1-d/D.RMAX,0,1))+D.SURGE*S.surge*Math.exp(-Math.pow((d-S.R)/(6*K),2))*(1-sm(S.R,S.R+2*K,d))*(1-S.dr);
      let dx=lx-S.xs,dz=lz+4*K;const l=Math.hypot(dx,dz)||1;dx/=l;dz/=l;
      const s=S.sg>0?-1:1;out.set(s*dx*sp,0,s*dz*sp);
    }
    return m;
  }
  const depth=p=>flowAt(p,null);
  function current(pos,out){out.set(0,0,0);return flowAt(pos,out)}
  // puts everything back: the group leaves the scene (it is kept), the splashes are cleared, the push is zero
  function stop(){
    if(!S.live&&!group.parent)return;
    S.live=false;S.lv=S.dr=S.R=S.surge=0;
    o.scene.remove(group);
    for(let i=0;i<DROP_N;i++)dT[i*2]=-1e9;for(const a of DA){if(a.clearUpdateRanges)a.clearUpdateRanges();a.needsUpdate=true}lo=DROP_N;hi=-1;wrap=false;
    U.uLevel.value=U.uRain.value=U.uCloud.value=U.uFlash.value=0;
    hush();
  }
  // everything this effect made, for a preview that is closed for good (the arena's effect is kept for the visit)
  function dispose(){stop();for(const x of made)x.dispose();for(const m of MATS)m.dispose()}
  return{play,update,stop,dispose,warm,current,depth,get live(){return S.live},get state(){return S},U,group};
}

// ---------------------------------------------------------------------------------------------------------------------
//  The arena's own effect. RMAX, PUSH and SURGE are gameplay: keep them the same on every page.
// ---------------------------------------------------------------------------------------------------------------------
const main=Effect({scene:G.scene,renderer:G.renderer,camera:()=>G.camera,cars:G.carModels,low:G.low,reduced:G.reduced,holdLeft:G.holdLeft,
  audio:G.audio,shake:G.shake,main:true,D:{AW:G.AW,AL:G.AL,GW:G.GW,GH:G.GH,GD:G.GD,K:1,RMAX:48,PUSH:8,SURGE:5,L:66}});

// ---------------------------------------------------------------------------------------------------------------------
//  The preview: a little pitch with one goal, the player's car and a ball, drawn by whichever renderer shows it
//  (the Locker's own picture, or the garage picture for a captain's Kit). It plays the same effect, and the car rides
//  the flood like a car in a match would.
// ---------------------------------------------------------------------------------------------------------------------
function Preview(renderer){
  const sc=new THREE.Scene(),made=[];
  const keep=x=>{made.push(x);return x};
  sc.add(new THREE.HemisphereLight(0xcfe0ff,0x1a2a22,.95));const dl=new THREE.DirectionalLight(0xffffff,.6);dl.position.set(10,20,12);sc.add(dl);
  const cam=new THREE.PerspectiveCamera(46,16/9,.3,900);cam.position.set(10,7.5,24);cam.lookAt(0,3,-6);
  const GWp=8,GHp=6,Z=-12,GDp=5;
  const cv=document.createElement('canvas');cv.width=64;cv.height=64;const g=cv.getContext('2d');
  for(let i=0;i<8;i++){g.fillStyle=i%2?'#2f7a45':'#2a7040';g.fillRect(0,i*8,64,8)}
  const ft=keep(new THREE.CanvasTexture(cv));ft.wrapS=ft.wrapT=THREE.RepeatWrapping;ft.repeat.set(4,5);
  const floor=new THREE.Mesh(keep(new THREE.PlaneGeometry(64,60)),keep(new THREE.MeshLambertMaterial({map:ft})));floor.rotation.x=-Math.PI/2;floor.position.z=10;sc.add(floor);
  const goal=new THREE.Group();sc.add(goal);
  const white=keep(new THREE.MeshLambertMaterial({color:0xf2f5ff})),post=keep(new THREE.CylinderGeometry(.3,.3,GHp,14));
  for(const s of[-1,1]){const m=new THREE.Mesh(post,white);m.position.set(s*GWp,GHp/2,Z);goal.add(m)}
  const bar=new THREE.Mesh(keep(new THREE.BoxGeometry(GWp*2+.6,.6,.6)),white);bar.position.set(0,GHp,Z);goal.add(bar);
  const netM=keep(new THREE.MeshBasicMaterial({color:0xbfd4ff,transparent:true,opacity:.22,side:THREE.DoubleSide,depthWrite:false}));
  const back=new THREE.Mesh(keep(new THREE.PlaneGeometry(GWp*2,GHp)),netM);back.position.set(0,GHp/2,Z-GDp);goal.add(back);
  for(const s of[-1,1]){const m=new THREE.Mesh(keep(new THREE.PlaneGeometry(GDp,GHp)),netM);m.rotation.y=Math.PI/2;m.position.set(s*GWp,GHp/2,Z-GDp/2);goal.add(m)}
  const gf=new THREE.Mesh(keep(new THREE.PlaneGeometry(GWp*2,GDp)),keep(new THREE.MeshLambertMaterial({color:0x1f4fa8})));gf.rotation.x=-Math.PI/2;gf.position.set(0,.01,Z-GDp/2);goal.add(gf);
  // the end wall either side of the goal, so the water stops at it
  for(const s of[-1,1]){const w=new THREE.Mesh(keep(new THREE.BoxGeometry(24,GHp+3,.6)),keep(new THREE.MeshLambertMaterial({color:0x26345e})));w.position.set(s*(GWp+12.3),(GHp+3)/2,Z-.3);sc.add(w)}
  const stands=new THREE.Mesh(keep(new THREE.CylinderGeometry(40,52,16,48,1,true)),keep(new THREE.MeshLambertMaterial({color:0x18213f,side:THREE.DoubleSide})));stands.position.set(0,6,8);sc.add(stands);
  const led=new THREE.Mesh(keep(new THREE.CylinderGeometry(40.2,40.2,1.2,48,1,true)),keep(new THREE.MeshBasicMaterial({color:0x2f8cff,side:THREE.DoubleSide})));led.position.set(0,1.2,8);sc.add(led);
  const skyG=keep(new THREE.SphereGeometry(400,24,16)),cols=[],pp=skyG.attributes.position;
  for(let i=0;i<pp.count;i++){const y=pp.getY(i)/400,c=new THREE.Color(0x0a1434).lerp(new THREE.Color(0x3a4a66),Math.max(0,1-Math.abs(y-.05)*5)*.7);cols.push(c.r,c.g,c.b)}
  skyG.setAttribute('color',new THREE.Float32BufferAttribute(cols,3));
  const sky=new THREE.Mesh(skyG,keep(new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide})));sc.add(sky);
  const ball=new THREE.Mesh(keep(new THREE.SphereGeometry(1.5,32,20)),G.ballMesh.material);sc.add(ball);
  let car=null,quiet=false,carKey='';
  function dressCar(){   // the player's own car (built again only when the body or accent colour has changed)
    const k=G.myBody+':'+G.myAccent;if(car&&k===carKey)return;carKey=k;
    if(car){sc.remove(car.g);G.dropModel(car)}
    car=G.buildCarModel(0,G.myBody,G.myAccent,null);car.g.rotation.y=Math.PI*.82;sc.add(car.g);
  }
  dressCar();
  const fx=Effect({scene:sc,renderer,camera:()=>cam,cars:()=>car?[car]:[],low:G.low,reduced:G.reduced,audio:()=>quiet?null:G.audio(),shake:null,main:false,holdLeft:()=>null,hold:4,
    D:{AW:20.3,AL:-Z,GW:GWp,GH:GHp,GD:GDp,K:.42,RMAX:21,PUSH:3.4,SURGE:2.2,L:30}});
  let t=-1,live=false;
  const B0=new V3(5,1.5,4),B1=new V3(-1,2.8,Z-1.5),_b=new V3(),_cur=new V3(),C0=new V3(6,.3,8);
  return{
    play(q){fx.stop();dressCar();t=0;live=true;ball.visible=true;quiet=!!q;car.g.position.copy(C0)},   // q: without the sound (the Locker's own repeats)
    get live(){return live},get fx(){return fx},
    frame(dt,aspect,noDraw){
      if(aspect&&Math.abs(cam.aspect-aspect)>1e-3){cam.aspect=aspect;cam.updateProjectionMatrix()}
      if(live){
        t+=dt;
        // the ball rolls in, then the goal; the car pulls up near the goal and the flood carries it back out
        if(t<.8){const k=t/.8;_b.lerpVectors(B0,B1,k*k*(3-2*k));_b.y=B0.y+(B1.y-B0.y)*k+Math.sin(k*Math.PI)*1.2;ball.position.copy(_b);ball.rotation.x-=dt*6}
        else if(ball.visible){ball.visible=false;fx.play(B1)}
        if(t<.9){const k=Math.min(t,.9);car.g.position.set(C0.x-k*3.2,C0.y,C0.z-k*9)}
        else{fx.current(car.g.position,_cur);car.g.position.addScaledVector(_cur,dt)}
        fx.update(dt);
        if(t>.9&&!fx.live&&t>2)live=false;
      }else{ball.visible=true;ball.position.copy(B0);if(car)car.g.position.copy(C0)}
      if(!noDraw)renderer.render(sc,cam);
      return live;
    },
    stop(){fx.stop();live=false},
    dispose(){fx.dispose();if(car){sc.remove(car.g);G.dropModel(car);car=null}for(const x of made)x.dispose()}
  };
}

return{play:p=>main.play(p),update:dt=>main.update(dt),stop:()=>main.stop(),warm:()=>main.warm(),current:(p,out)=>main.current(p,out),
  get live(){return main.live},Preview,main};
};
