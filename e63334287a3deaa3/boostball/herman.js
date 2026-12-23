/*
 * Boostball: Herman, a goal explosion made for one player (an exclusive gift, see ../captains.js GIFTS and the README).
 * Shaw has it, and the captains may wear it too; nobody else is offered it. Shaw agreed to it, his photo and the name.
 *
 * index.html fetches this file only when it can be needed: the player signed in here has the gift, or a car in the room
 * arrives wearing it. Then it calls window.BoostballHerman(G) once with what it lends (GIFTAPI in index.html) and gets
 * back play(), update(), stop(), warm() and the little preview used by the Locker and the captains' Kit. The face
 * picture (herman-face.webp beside this file, a cut-out of the face only) is fetched by this file, so it too is only
 * fetched when the gift can be needed. index.html decides WHO it plays for (the scorer's account must have the gift,
 * whatever the scorer's data claims); this file only draws.
 *
 * What it looks like (our own design), in order:
 *   1. A burst of fire bursts out of the goal mouth, billowing toward the pitch, with sparks (0 to 1 s).
 *   2. Right after, the word HERMAN in big, plain, bold white letters pops out of the goal (it grows past its size and
 *      settles back) and hangs low in front of the goal mouth, like a name under a picture, always facing the camera.
 *   3. His face flies out of the goal with a turn, settles in mid-air in front of the crossbar over the word and just
 *      hangs there, chilling: a gentle bob and a slow sway, with flames flickering up around it and a warm glow behind.
 *   Both stay low, under the GOAL! banner, and from a camera close by they are kept to a share of the screen.
 *   4. Everything fades out before the kickoff countdown (index.html says how long is left: holdLeft()).
 * No full-screen flash and no strobe. With the browser's reduced-motion setting there is no camera shake, no turn and no
 * overshoot, and the bob and sway are smaller. On Fast graphics and on phones (G.low()) there are fewer flames.
 *
 * Everything here is made once and kept: one pool of flame particles (written only when one is thrown, and moved in the
 * vertex shader), three camera-facing cards (the word, the face and the glow) and their shaders. The shaders are compiled
 * and the two pictures sent to the graphics card a moment after this file loads (warm()), and no light is added to the
 * scene, so a goal compiles nothing, uploads nothing and allocates nothing. Looks only: nothing here reads or writes the
 * physics, the ball, the score or the room.
 */
(function(){
'use strict';
const SRC=(document.currentScript&&document.currentScript.src)||location.href;   // the face picture sits beside this file
window.BoostballHerman=function(G){
const THREE=G.THREE,V3=THREE.Vector3;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,rand=(a,b)=>a+Math.random()*(b-a);
const outCubic=k=>1-Math.pow(1-k,3);
const outBack=k=>{const s=2.2;k-=1;return 1+k*k*((s+1)*k+s)};   // past 1 and back: the pop

// ---------------------------------------------------------------------------------------------------------------------
//  The two pictures, made once for every effect (the arena's and the previews'); never disposed, so a closed preview
//  can't take them away from the arena
// ---------------------------------------------------------------------------------------------------------------------
// HERMAN: plain bold white letters with a dark outline (and a soft warm glow), so it reads over anything
const word=(()=>{
  const cv=document.createElement('canvas');cv.width=1024;cv.height=256;
  const g=cv.getContext('2d'),T='HERMAN';
  let px=200;const font=n=>'900 '+n+'px "Arial Black","Segoe UI Black",Impact,"Helvetica Neue",Arial,sans-serif';
  g.font=font(px);const w=g.measureText(T).width;if(w>900){px=Math.floor(px*900/w);g.font=font(px)}
  g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';
  g.shadowColor='rgba(255,120,30,.85)';g.shadowBlur=34;g.lineWidth=Math.round(px*.14);g.strokeStyle='#170b04';g.strokeText(T,512,134);
  g.shadowBlur=0;g.strokeText(T,512,134);
  g.fillStyle='#ffffff';g.fillText(T,512,134);
  const t=new THREE.CanvasTexture(cv);t.anisotropy=4;return t;
})();
const face=new THREE.TextureLoader().load(new URL('herman-face.webp',SRC).href,()=>{faceOk=true;if(warmed&&G.renderer.initTexture)try{G.renderer.initTexture(face)}catch(e){}},undefined,()=>{});
let faceOk=false,warmed=false;
const FACE_ASPECT=512/598;

// ---------------------------------------------------------------------------------------------------------------------
//  Shaders
// ---------------------------------------------------------------------------------------------------------------------
// a card that always faces the camera, upright on the screen, uSize across and up, turned by uRot
const VS_CARD=`uniform vec2 uSize;uniform float uRot;varying vec2 vUv;
void main(){vUv=uv;vec4 mv=modelViewMatrix*vec4(0.,0.,0.,1.);float c=cos(uRot),s=sin(uRot);vec2 q=position.xy*uSize;
  mv.xy+=vec2(c*q.x-s*q.y,s*q.x+c*q.y);gl_Position=projectionMatrix*mv;}`;
const FS_WORD=`uniform sampler2D uMap;uniform float uA;varying vec2 vUv;
void main(){vec4 c=texture2D(uMap,vUv);if(c.a*uA<.004)discard;gl_FragColor=vec4(c.rgb,c.a*uA);}`;
// the face: its own cut-out edge, softened a little more, and lit warm at the rim by the fire behind it
const FS_FACE=`uniform sampler2D uMap;uniform float uA,uFire,uTime;varying vec2 vUv;
void main(){vec4 c=texture2D(uMap,vUv);vec2 q=(vUv-.5)*2.;float r=length(q);
  float a=c.a*(1.-smoothstep(.9,1.02,r))*uA;if(a<.004)discard;
  float rim=smoothstep(.6,.98,r)*uFire*(.75+.25*sin(uTime*11.+q.y*5.+q.x*3.));
  gl_FragColor=vec4(c.rgb+vec3(1.,.46,.12)*rim*.4,a);}`;
const FS_GLOW=`uniform vec3 uCol;uniform float uA;varying vec2 vUv;
void main(){vec2 q=(vUv-.5)*2.;float r2=dot(q,q);float a=exp(-r2*3.2)*(1.-smoothstep(.7,1.,r2))*uA;if(a<.003)discard;gl_FragColor=vec4(uCol,a);}`;
// flames and sparks: thrown once, they fly in the vertex shader (aT: start time, life; aS: size, seed, kind 0 flame 1 spark)
const VS_FIRE=`attribute vec3 aV,aS;attribute vec2 aT;uniform float uTime,uScale,uK;varying float vAge,vSeed,vKind;
void main(){float t=uTime-aT.x,age=t/aT.y;
  if(age<0.||age>1.){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=0.;vAge=1.;vSeed=0.;vKind=0.;return;}
  float spark=aS.z,drag=spark>.5?1.2:2.6,lift=(spark>.5?2.:7.)*uK;
  vec3 p=position+aV*((1.-exp(-drag*t))/drag);p.y+=.5*lift*t*t;
  p.x+=sin(aS.y*40.+t*7.)*.35*uK*t;p.z+=cos(aS.y*31.+t*6.)*.35*uK*t;p.y=max(p.y,.2*uK);
  vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;
  float sz=aS.x*(spark>.5?1.-age*.6:(.55+.9*age)*(1.-.45*age));
  gl_PointSize=min(sz*uScale/max(1.,-mv.z),spark>.5?24.:300.);
  vAge=age;vSeed=aS.y;vKind=spark;}`;
const FS_FIRE=`uniform float uA;varying float vAge,vSeed,vKind;
void main(){vec2 c=gl_PointCoord-.5;float r=length(c)*2.;if(r>1.)discard;float a;vec3 col;
  if(vKind>.5){a=(1.-smoothstep(.15,1.,r))*(1.-vAge);col=vec3(1.,.82,.45);}
  else{float ang=atan(c.y,c.x),br=1.-r*(1.+.25*sin(ang*5.+vSeed*30.+vAge*9.));a=clamp(br,0.,1.);a*=a;
    col=vAge<.2?mix(vec3(1.,.72,.32),vec3(1.,.4,.06),vAge/.2):mix(vec3(1.,.4,.06),vec3(.5,.06,.02),(vAge-.2)/.8);
    a*=(1.-vAge)*.45;}
  gl_FragColor=vec4(col,a*uA);}`;

// ---------------------------------------------------------------------------------------------------------------------
//  One effect over one scene (the arena, or the preview's little pitch)
// ---------------------------------------------------------------------------------------------------------------------
// o: {scene, renderer, camera(), low(), reduced(), holdLeft() (seconds until it must be gone, or null), audio(),
//     shake(a), main, hold (seconds, when holdLeft() is null), D: {AL, GW, GH, GD (the arena's half length, the goal's
//     half width, height and depth), K (scale: 1 in the arena)}}
// The group stands on the goal line that was scored in, facing the pitch, so +z is toward the field.
function Effect(o){
  const D=o.D,K=D.K,made=[];
  const keep=x=>{made.push(x);return x};
  const sh=(vs,fs,u,extra)=>keep(new THREE.ShaderMaterial(Object.assign({vertexShader:vs,fragmentShader:fs,uniforms:u,transparent:true,depthWrite:false},extra)));
  const U={uTime:{value:0},uScale:{value:400},uK:{value:K},uA:{value:1}};
  const fireMat=sh(VS_FIRE,FS_FIRE,U,{blending:THREE.AdditiveBlending});
  const card=(fs,u,extra)=>{const m=new THREE.Mesh(quad,sh(VS_CARD,fs,Object.assign({uSize:{value:new THREE.Vector2(1,1)},uRot:{value:0},uA:{value:0}},u),extra));m.frustumCulled=false;return m};
  const quad=keep(new THREE.PlaneGeometry(1,1));
  const glow=card(FS_GLOW,{uCol:{value:new THREE.Color(0xff7a22)}},{blending:THREE.AdditiveBlending});glow.renderOrder=20;
  const flash=card(FS_GLOW,{uCol:{value:new THREE.Color(0xff9a3c)}},{blending:THREE.AdditiveBlending});flash.renderOrder=20;
  const faceM=card(FS_FACE,{uMap:{value:face},uFire:{value:0},uTime:U.uTime});faceM.renderOrder=22;
  const wordM=card(FS_WORD,{uMap:{value:word}});wordM.renderOrder=23;
  const group=new THREE.Group();group.name='herman';

  // ---- the flames: a ring of points, each written once when it is thrown ----
  const N=640,fg=keep(new THREE.BufferGeometry());
  const A=(n,k)=>{const a=new THREE.BufferAttribute(new Float32Array(n*k),k);a.setUsage(THREE.DynamicDrawUsage);return a};
  fg.setAttribute('position',A(N,3));fg.setAttribute('aV',A(N,3));fg.setAttribute('aT',A(N,2));fg.setAttribute('aS',A(N,3));
  const FA=['position','aV','aT','aS'].map(k=>fg.attributes[k]),fP=FA[0].array,fV=FA[1].array,fT=FA[2].array,fS=FA[3].array;
  for(let i=0;i<N;i++){fT[i*2]=-1e9;fT[i*2+1]=1}
  const fire=new THREE.Points(fg,fireMat);fire.frustumCulled=false;fire.renderOrder=21;
  group.add(fire,glow,flash,faceM,wordM);
  let next=0,lo=N,hi=-1,wrap=false;
  function emit(x,y,z,vx,vy,vz,life,size,spark){
    const i=next;next=(next+1)%N;if(!next)wrap=true;
    if(i<lo)lo=i;if(i>hi)hi=i;
    fP[i*3]=x;fP[i*3+1]=y;fP[i*3+2]=z;fV[i*3]=vx;fV[i*3+1]=vy;fV[i*3+2]=vz;fT[i*2]=U.uTime.value;fT[i*2+1]=life;
    fS[i*3]=size;fS[i*3+1]=Math.random();fS[i*3+2]=spark?1:0;
  }
  // send only what was written since the flames were last drawn (all of it if the ring went round)
  function flush(){
    if(hi<0)return;
    for(const a of FA){const k=a.itemSize;if(a.addUpdateRange&&!wrap){a.clearUpdateRanges();a.addUpdateRange(lo*k,(hi-lo+1)*k)}else if(a.clearUpdateRanges)a.clearUpdateRanges();a.needsUpdate=true}
  }
  fire.onBeforeRender=()=>{lo=N;hi=-1;wrap=false};   // the buffer has been sent by now

  // compile the shaders and send the pictures ahead of time, so the first goal does not stall a frame
  function warm(){
    try{
      for(const m of [glow,flash,faceM,wordM])m.material.uniforms.uA.value=0;
      o.scene.add(group);o.renderer.compile(o.scene,o.camera());
      if(o.renderer.initTexture){o.renderer.initTexture(word);if(faceOk)o.renderer.initTexture(face)}
      if(G.warmDraw)G.warmDraw(group,o.scene,o.camera(),o.renderer);
    }catch(e){}
    o.scene.remove(group);
  }

  // ---- the sound: a whoomph of fire, a pop for the word, a whoosh for the face, a little crackle; all quiet ----
  function sound(){
    const A=o.audio();if(!A)return;
    try{
      const t=A.actx.currentTime,v=o.main?1:.6;
      A.tone(t,.55,'sine',95,38,.26*v);A.noise(t,.7,320,.7,.2*v,'lowpass');A.noise(t+.02,.35,1800,.8,.05*v);
      A.tone(t+.14,.16,'triangle',360,820,.07*v);A.tone(t+.2,.12,'sine',820,1100,.04*v);
      A.noise(t+.62,.6,1300,1.4,.05*v);
      for(let i=0;i<7;i++)A.noise(t+.9+i*.18+Math.random()*.1,.04,2600+Math.random()*1800,2,.022*v);
    }catch(e){}
  }

  // ---- playing ----
  const S={live:false,t:0,sg:1,xs:0,red:false,tf:1};
  const vh=p=>Math.max(.1,_cl.distanceTo(p)*S.tf);
  const HOLD=o.hold||3.4;
  const mouth=new V3(),wordAt=new V3(),faceAt=new V3(),_c=new V3(),_s=new V3(),_cl=new V3();
  // where things go (in the group's own space): the word low in front of the goal, like a name under a picture, and
  // the face over it, a little further out, in front of the crossbar (both kept low, under the GOAL! banner)
  const WORD_W=24*K,WORD_H=WORD_W/4,FACE_H=10*K,FACE_W=FACE_H*FACE_ASPECT;
  function play(p){
    const hl=o.holdLeft();if(hl!==null&&hl<1.6)return false;   // too close to the kickoff to be worth it: the plain fireball
    if(S.live)stop();
    S.live=true;S.t=0;S.sg=p.z>0?1:-1;S.red=!!o.reduced();
    S.xs=clamp(S.sg>0?-p.x:p.x,-D.GW*.6,D.GW*.6);
    group.position.set(0,0,S.sg*D.AL);group.rotation.y=S.sg>0?Math.PI:0;group.updateMatrixWorld(true);
    mouth.set(S.xs,D.GH*.42,-D.GD*.2);
    const xh=S.xs*.35;wordAt.set(xh,D.GH*.33,10*K);faceAt.set(xh,D.GH*.92,12*K);
    for(const m of [glow,flash,faceM,wordM])m.material.uniforms.uA.value=0;
    faceM.visible=faceOk;
    // the burst: a hot core, a billow of flame toward the pitch and sparks
    const q=o.low()?.45:1;
    const burst=(n,sp,life,size,spark,up)=>{for(let i=0;i<n;i++){
      let x,y,z;do{x=rand(-1,1);y=rand(-1,1);z=rand(-1,1)}while(x*x+y*y+z*z>1||x*x+y*y+z*z<.02);
      const l=Math.hypot(x,y,z);x/=l;y=Math.abs(y/l)*(1-up)+up*.6;z=Math.abs(z/l)*.8+.35;const m=Math.hypot(x,y,z),s=rand(sp[0],sp[1])*K/m;
      emit(mouth.x+x*rand(0,1.2)*K,mouth.y+y*rand(0,1)*K,mouth.z+z*rand(0,1.5)*K,x*s,y*s,z*s,rand(life[0],life[1]),rand(size[0],size[1])*K,spark)}};
    burst(Math.round(4*q)+3,[0,6],[.3,.55],[8,12],false,.2);
    burst(Math.round(170*q),[10,34],[.7,1.3],[4,7],false,.3);
    burst(Math.round(50*q),[10,28],[1,1.7],[.25,.45],true,.45);
    flush();
    o.scene.add(group);
    sound();
    if(!S.red&&o.shake)o.shake(.45);
    return true;
  }
  function update(dt){
    if(!S.live)return;
    S.t+=dt;const t=S.t;U.uTime.value+=dt;
    const low=!!o.low(),q=low?.45:1,red=S.red,cam=o.camera();
    // seen from close by, the word and the face are kept to a share of the screen (vh: what the camera sees, tall, at d)
    group.worldToLocal(_cl.copy(cam.position));S.tf=2*Math.tan(cam.fov*Math.PI/360);
    U.uScale.value=o.renderer.domElement.height/S.tf;
    const hl=o.holdLeft(),left=hl===null?HOLD-t:hl;
    const fade=clamp((left-.15)/.55,0,1);U.uA.value=fade;
    // the flash of the burst, in the goal mouth
    const fl=flash.material.uniforms,fk=t/.45;
    if(fk<1){flash.position.copy(mouth);const s=(4+16*Math.sqrt(fk))*K;fl.uSize.value.set(s,s);fl.uA.value=.6*(1-fk)*(1-fk)}else fl.uA.value=0;
    // the word pops out of the goal and settles low in front of it
    const wu=wordM.material.uniforms,wk=clamp((t-.22)/.55,0,1);
    if(t>=.22){
      const e=outCubic(wk),sc=.05+.95*(red?e:outBack(wk));
      wordM.position.lerpVectors(mouth,wordAt,e);wordM.position.y+=Math.sin(wk*Math.PI)*2.5*K+Math.sin(t*1.7+1)*(red?.06:.15)*K*e;
      const v=vh(wordM.position),cap=Math.min(1,.8*v*cam.aspect/WORD_W,.2*v/WORD_H);
      wu.uSize.value.set(WORD_W*sc*cap,WORD_H*sc*cap);wu.uRot.value=red?0:Math.sin(t*1.1)*.025*e;
      wu.uA.value=Math.min(1,wk*5)*fade;
    }
    // the face flies out of the goal, settles over the word and chills there
    const cu=faceM.material.uniforms,ck=clamp((t-.62)/.85,0,1);
    if(t>=.62&&faceOk){
      if(!faceM.visible)faceM.visible=true;
      const e=outCubic(ck),sc=.18+.82*(red?e:outBack(ck)),c=Math.max(0,t-1.47);
      faceM.position.lerpVectors(mouth,faceAt,e);faceM.position.y+=Math.sin(ck*Math.PI)*3*K;
      const bob=Math.sin(c*1.5)*(red?.12:.35)*K,sway=Math.sin(c*.8)*(red?.03:.1);
      faceM.position.y+=bob;
      const fc=Math.min(1,.34*vh(faceM.position)/FACE_H),sf=sc*fc,br=sf*(1+.025*Math.sin(c*2.1));
      cu.uSize.value.set(FACE_W*br,FACE_H*br);
      cu.uRot.value=(red?0:-(1-e)*Math.PI*2)+sway*e;
      cu.uA.value=Math.min(1,ck*6)*fade;cu.uFire.value=fade*Math.min(1,ck*2);
      // the glow and the flames behind it: placed a little behind the face, as seen from the camera
      _c.copy(_cl).sub(faceM.position);const dc=_c.length()||1;_c.multiplyScalar(-1/dc);   // away from the camera
      _s.set(_c.z,0,-_c.x);const sl=_s.length()||1;_s.multiplyScalar(1/sl);                                              // across the screen
      const gu=glow.material.uniforms,fl2=.85+.15*Math.sin(t*13)+.08*Math.sin(t*29);
      glow.position.copy(faceM.position).addScaledVector(_c,1.6*K);
      gu.uSize.value.set(FACE_W*2.4*sf,FACE_H*2*sf);gu.uA.value=.8*fl2*Math.min(1,ck*3)*fade;
      if(ck>.45&&fade>.3){
        // flames lick up around the edge of the face (its sides and top), from just behind it
        let n=Math.floor((low?45:110)*dt*Math.min(1,(ck-.45)*3)+Math.random());
        while(n--){const a=rand(-.2,1.2)*Math.PI,ca=Math.cos(a),sa=Math.sin(a),rx=ca*.46*FACE_W*sf,ry=sa*.46*FACE_H*sf;
          const x=faceM.position.x+_c.x*1.2*K+_s.x*rx,y=faceM.position.y+ry,z=faceM.position.z+_c.z*1.2*K+_s.z*rx;
          const out=rand(1.5,3.5)*K;emit(x,y,z,_s.x*ca*out+_c.x*.5*K,sa*out*.5+rand(3,6)*K,_s.z*ca*out+_c.z*.5*K,rand(.4,.75),rand(2.6,4.6)*K*fc,false)}
        if(Math.random()<(low?3:8)*dt)emit(faceM.position.x+_s.x*rand(-.4,.4)*FACE_W*sf,faceM.position.y+FACE_H*.3*sf,faceM.position.z+_s.z*rand(-.4,.4)*FACE_W*sf,rand(-1,1)*K,rand(4,8)*K,rand(-1,1)*K,rand(.8,1.3),rand(.2,.35)*K,true);
      }
    }
    // a little more fire still curling out of the goal while the word and the face come out
    if(t<1.1&&fade>.3){let n=Math.floor(60*q*dt*(1-t/1.1)+Math.random());while(n--)emit(mouth.x+rand(-.7,.7)*D.GW*.6,rand(.5,1)*D.GH*.5,mouth.z+rand(0,2)*K,rand(-2,2)*K,rand(2,5)*K,rand(3,8)*K,rand(.5,.9),rand(2.6,4.4)*K,false)}
    flush();
    if(left<=.15)stop();
  }
  // puts everything back: the group leaves the scene (it is kept) and the flames are cleared
  function stop(){
    if(!S.live&&!group.parent)return;
    S.live=false;o.scene.remove(group);
    for(let i=0;i<N;i++)fT[i*2]=-1e9;for(const a of FA){if(a.clearUpdateRanges)a.clearUpdateRanges();a.needsUpdate=true}lo=N;hi=-1;wrap=false;
    for(const m of [glow,flash,faceM,wordM])m.material.uniforms.uA.value=0;
  }
  // everything this effect made, for a preview that is closed for good (the arena's effect is kept for the visit; the
  // two pictures are shared and kept)
  function dispose(){stop();for(const x of made)x.dispose()}
  return{play,update,stop,dispose,warm:()=>{warm();if(o.main)warmed=true},get live(){return S.live},get state(){return S},group,U};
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
  sc.add(new THREE.HemisphereLight(0xcfe0ff,0x1a2a22,.95));const dl=new THREE.DirectionalLight(0xffffff,.6);dl.position.set(10,20,12);sc.add(dl);
  const cam=new THREE.PerspectiveCamera(46,16/9,.3,900);cam.position.set(9,6.5,22);cam.lookAt(0,4.2,-6);
  const GWp=8,GHp=6,Z=-12,GDp=5;
  const cv=document.createElement('canvas');cv.width=64;cv.height=64;const g=cv.getContext('2d');
  for(let i=0;i<8;i++){g.fillStyle=i%2?'#2f7a45':'#2a7040';g.fillRect(0,i*8,64,8)}
  const ft=keep(new THREE.CanvasTexture(cv));ft.wrapS=ft.wrapT=THREE.RepeatWrapping;ft.repeat.set(4,5);
  const floor=new THREE.Mesh(keep(new THREE.PlaneGeometry(64,60)),keep(new THREE.MeshLambertMaterial({map:ft})));floor.rotation.x=-Math.PI/2;floor.position.z=10;sc.add(floor);
  const white=keep(new THREE.MeshLambertMaterial({color:0xf2f5ff})),post=keep(new THREE.CylinderGeometry(.3,.3,GHp,14));
  for(const s of[-1,1]){const m=new THREE.Mesh(post,white);m.position.set(s*GWp,GHp/2,Z);sc.add(m)}
  const bar=new THREE.Mesh(keep(new THREE.BoxGeometry(GWp*2+.6,.6,.6)),white);bar.position.set(0,GHp,Z);sc.add(bar);
  const netM=keep(new THREE.MeshBasicMaterial({color:0xbfd4ff,transparent:true,opacity:.22,side:THREE.DoubleSide,depthWrite:false}));
  const back=new THREE.Mesh(keep(new THREE.PlaneGeometry(GWp*2,GHp)),netM);back.position.set(0,GHp/2,Z-GDp);sc.add(back);
  for(const s of[-1,1]){const m=new THREE.Mesh(keep(new THREE.PlaneGeometry(GDp,GHp)),netM);m.rotation.y=Math.PI/2;m.position.set(s*GWp,GHp/2,Z-GDp/2);sc.add(m)}
  const gf=new THREE.Mesh(keep(new THREE.PlaneGeometry(GWp*2,GDp)),keep(new THREE.MeshLambertMaterial({color:0x1f4fa8})));gf.rotation.x=-Math.PI/2;gf.position.set(0,.01,Z-GDp/2);sc.add(gf);
  for(const s of[-1,1]){const w=new THREE.Mesh(keep(new THREE.BoxGeometry(24,GHp+3,.6)),keep(new THREE.MeshLambertMaterial({color:0x26345e})));w.position.set(s*(GWp+12.3),(GHp+3)/2,Z-.3);sc.add(w)}
  const stands=new THREE.Mesh(keep(new THREE.CylinderGeometry(40,52,16,48,1,true)),keep(new THREE.MeshLambertMaterial({color:0x18213f,side:THREE.DoubleSide})));stands.position.set(0,6,8);sc.add(stands);
  const led=new THREE.Mesh(keep(new THREE.CylinderGeometry(40.2,40.2,1.2,48,1,true)),keep(new THREE.MeshBasicMaterial({color:0xff7a22,side:THREE.DoubleSide})));led.position.set(0,1.2,8);sc.add(led);
  const skyG=keep(new THREE.SphereGeometry(400,24,16)),cols=[],pp=skyG.attributes.position;
  for(let i=0;i<pp.count;i++){const y=pp.getY(i)/400,c=new THREE.Color(0x0a1434).lerp(new THREE.Color(0x4a3450),Math.max(0,1-Math.abs(y-.05)*5)*.7);cols.push(c.r,c.g,c.b)}
  skyG.setAttribute('color',new THREE.Float32BufferAttribute(cols,3));
  sc.add(new THREE.Mesh(skyG,keep(new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide}))));
  const ball=new THREE.Mesh(keep(new THREE.SphereGeometry(1.5,32,20)),G.ballMesh.material);sc.add(ball);
  let car=null,quiet=false,carKey='';
  function dressCar(){   // the player's own car (built again only when the body or accent colour has changed)
    const k=G.myBody+':'+G.myAccent;if(car&&k===carKey)return;carKey=k;
    if(car){sc.remove(car.g);G.dropModel(car)}
    car=G.buildCarModel(0,G.myBody,G.myAccent,null);car.g.rotation.y=Math.PI*.82;car.g.position.set(7,.3,7);sc.add(car.g);
  }
  dressCar();
  const fx=Effect({scene:sc,renderer,camera:()=>cam,low:G.low,reduced:G.reduced,audio:()=>quiet?null:G.audio(),shake:null,main:false,holdLeft:()=>null,hold:4.2,
    D:{AL:-Z,GW:GWp,GH:GHp,GD:GDp,K:.6}});
  let t=-1,live=false;
  const B0=new V3(5,1.5,4),B1=new V3(-1,2.8,Z-1.5),_b=new V3();
  return{
    play(q){fx.stop();dressCar();t=0;live=true;ball.visible=true;quiet=!!q},   // q: without the sound (the Locker's own repeats)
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
