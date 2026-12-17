/*
 * Boostball: Event Horizon, a goal explosion made for one player (an exclusive gift, see ../captains.js GIFTS and the
 * README). Khoren has it, and the captains may wear it too; nobody else is offered it.
 *
 * index.html fetches this file only when it can be needed: the player signed in here has the gift, or a car in the room
 * arrives wearing it. Then it calls window.BoostballEventHorizon(G) once with what it lends (GIFTAPI in index.html) and
 * gets back play(), update(), stop(), warm() and the little preview used by the Locker and the captains' Kit.
 * index.html decides WHO it plays for (the scorer's account must have the gift, whatever the scorer's data claims).
 *
 * What it looks like (our own design): a bright ring bursts out of the goal that was scored in and races across the
 * pitch, up the walls, over the ceiling and into both goals. Everything behind the ring turns into a galactic grid:
 * a deep-space surface with drifting violet and teal nebula, twinkling stars and neon grid lines (brighter just behind
 * the ring, and lit up around each car and the ball), with the centre circle and halfway line drawn in light and the
 * goals turned into swirling portals. The whole arena has turned in about a second; soft pulses run out along the grid
 * while it holds, and before the countdown the ring rolls back into the goal and the normal arena is there again.
 * No full-screen flash and no strobe. With the browser's reduced-motion setting there is no ring and no pulses: the
 * arena fades gently into the grid and back, and the stars hardly twinkle. On Fast graphics and on phones (G.low())
 * the nebula has fewer layers and there is one layer of stars instead of two.
 *
 * HOW IT IS DRAWN. The arena's own objects and materials are never changed. Each surface index.html lists (G.SURF: the
 * pitch, the ramps and the goal floors, the walls, the ramp ends beside the goals, and the nets) gets a stand-in mesh
 * that shares its geometry and sits exactly on it, plus one flat cover for the open ceiling; they are opaque, drawn a
 * hair in front of the real surface (polygon offset), and throw away every pixel the ring has not reached yet, so the
 * arena shows through there untouched. Afterwards the group simply leaves the scene: nothing else needs putting back,
 * whatever the graphics setting has done in the meantime. The stand-ins, the two materials (one shader) and the
 * ceiling are made once and kept; the shader is compiled a moment after this file loads (warm()), no light is added,
 * and a frame allocates nothing.
 *
 * Looks only: nothing here reads or writes the physics, the ball, the score or the room.
 */
window.BoostballEventHorizon=function(G){
'use strict';
const THREE=G.THREE,V3=THREE.Vector3;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,sm=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};

// ---------------------------------------------------------------------------------------------------------------------
//  The shader: one program for every surface (uKind 1 for the goals' portals)
// ---------------------------------------------------------------------------------------------------------------------
const N_OBJ=8;   // cars and the ball that light the grid near them
const VS=`varying vec3 vW,vN;
void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*w;}`;
const FS=`uniform float uTime,uR,uBand,uFade,uHi,uRed,uPulse,uK,uKind,uCircle,uGH,uTw;uniform vec3 uO;uniform vec4 uObj[${N_OBJ}];
varying vec3 vW,vN;
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1.,0.)),f.x),mix(h21(i+vec2(0.,1.)),h21(i+vec2(1.,1.)),f.x),f.y);}
float b2(vec2 a){a=floor(a);return fract(dot(a,vec2(.5,a.y*.75)));}
float bayer(vec2 a){return b2(.5*a)*.25+b2(a);}                       // a 4 x 4 ordered dither: the gentle fade
// a grid line at every whole number of c, a fixed fraction w of a cell wide, faded to its average far away
float gl1(float c,float w){float fw=fwidth(c),f=abs(fract(c+.5)-.5),far=smoothstep(.2,.5,fw);
  return (1.-smoothstep(w,w+fw*1.5,f))*(1.-far)+w*2.5*far;}
float star(vec2 p,float th){vec2 c=floor(p),f=fract(p);float h=h21(c);if(h<th)return 0.;
  vec2 o=vec2(h21(c+1.7),h21(c+4.3))*.7+.15;float fw=max(fwidth(p.x),1e-4),r=length(f-o);
  float tw=1.-uTw*(.5+.5*sin(uTime*(1.2+h*2.2)+h*40.));
  return (1.-smoothstep(0.,max(.07,fw*1.3),r))*(h-th)/(1.-th)*tw*(1.-smoothstep(.25,.7,fw))*1.6;}
void main(){
  float d=distance(vW,uO),e=uR-d;
  if(uRed>.5){if(uFade<=bayer(gl_FragCoord.xy))discard;}
  else if(e<0.)discard;                                                  // the ring has not got here yet: the arena shows
  vec3 n=normalize(vN),an=abs(n);
  vec2 uv=(an.y>max(an.x,an.z)?vW.xz:an.x>an.z?vW.zy:vW.xy)/uK;
  // deep space and nebula
  vec2 q=uv*.02;
  float n1=vn(q+vec2(uTime*.03,0.))*.5+vn(q*2.03+vec2(3.1,-uTime*.02))*.3+(uHi>.5?vn(q*4.1+7.7)*.2:.1);
  float n2=vn(q*1.3+vec2(11.,-uTime*.025))*.6+(uHi>.5?vn(q*3.7+5.)*.4:.2);
  vec3 col=vec3(.012,.01,.034);
  col+=mix(vec3(.1,.02,.22),vec3(.34,.05,.3),smoothstep(.45,.85,n1))*smoothstep(.35,.85,n1)*.75;
  col+=vec3(0.,.16,.25)*smoothstep(.55,.9,n2)*.8;
  col+=vec3(.85,.9,1.)*(star(uv*.42,.8)+(uHi>.5?star(uv*1.05+17.,.86)*.55:0.));
  // the grid: planes every 6 units in x, y and z; on a surface, the planes that cross it show as lines
  vec3 c=vW/(6.*uK);c.y+=.5;
  vec3 m=1.-smoothstep(.6,.92,an);
  float g=max(max(gl1(c.x,.018)*m.x,gl1(c.y,.018)*m.y),gl1(c.z,.018)*m.z);
  vec3 c4=c*.25;float gm=max(max(gl1(c4.x,.009)*m.x,gl1(c4.y,.009)*m.y),gl1(c4.z,.009)*m.z);
  // the centre circle (on the floor) and the halfway line (all the way round)
  float cd=abs(length(vW.xz)-uCircle),fc=fwidth(cd),hz=abs(vW.z),fz=fwidth(hz);
  float mk=(1.-smoothstep(.12*uK,.12*uK+fc*1.5,cd))*step(.9,an.y)*(1.-smoothstep(.5*uK,1.5*uK,vW.y))+(1.-smoothstep(.12*uK,.12*uK+fz*1.5,hz));
  // pulses running out along the grid while it holds
  float pf=fract((d/uK-uTime*70.)/110.),pulse=uPulse*smoothstep(0.,.03,pf)*(1.-smoothstep(.03,.14,pf));
  // the cars and the ball light the grid round them and shade the surface right under them
  float glow=0.,shade=0.;
  for(int i=0;i<${N_OBJ};i++){vec3 dv=vW-uObj[i].xyz;float r2=dot(dv,dv),rr=uObj[i].w*uObj[i].w;shade+=exp(-r2/(rr*1.3));glow+=exp(-r2/(rr*14.));}
  vec3 lc=mix(vec3(.1,.7,1.),vec3(.95,.35,1.),smoothstep(.35,.75,n1));
  float near=(1.-uRed)*exp(-e/(16.*uK));
  col+=lc*(g*.3+gm*.45)*(1.+1.6*near+1.6*pulse+1.2*min(glow,1.5));
  col+=vec3(.7,.75,1.)*min(mk,1.)*.6;
  col*=1.-.6*min(shade,1.);
  if(uKind>.5){                                                          // the goals: a slow swirl, like a portal
    vec2 r=vec2(vW.x,vW.y-uGH*.5)/uK;float a=atan(r.y,r.x),l=length(r),sw=.5+.5*sin(a*3.+l*.55-uTime*2.2*(1.-.8*uRed));
    col+=mix(vec3(.35,.08,.7),vec3(.08,.55,.9),sw)*sw*.5*(1.-smoothstep(uGH*.3,uGH*1.1,l*uK));
  }
  if(uRed<.5){float b=1.-smoothstep(0.,uBand,e);col=mix(col,vec3(.75,.95,1.),b*b*.85)+vec3(.85,.3,1.)*b*.55;}   // the ring
  gl_FragColor=vec4(col,1.);
}`;

// ---------------------------------------------------------------------------------------------------------------------
//  One effect over one scene (the arena, or the preview's little pitch)
// ---------------------------------------------------------------------------------------------------------------------
// o: {scene, renderer, camera(), shell (meshes to cover), nets (meshes that become portals), ceiling ([[x, z], ...] and
//     y, or null), objs(out) (writes the cars' and the ball's [x, y, z, radius] into out, returns how many), low(),
//     reduced(), holdLeft() (seconds until it must be gone, or null), audio(), main, hold (seconds, when holdLeft() is
//     null), D: {K (scale: 1 in the arena), RMAX (the farthest point from a goal), GW, GH, AL, CIRCLE}}
function Effect(o){
  const D=o.D,K=D.K;
  const objs=[];for(let i=0;i<N_OBJ;i++)objs.push(new THREE.Vector4(0,-1e4,0,1));
  const U={uTime:{value:0},uR:{value:0},uBand:{value:6*K},uFade:{value:0},uHi:{value:1},uRed:{value:0},uPulse:{value:0},uK:{value:K},
    uKind:{value:0},uCircle:{value:D.CIRCLE},uGH:{value:D.GH},uTw:{value:.45},uO:{value:new V3()},uObj:{value:objs}};
  const mk=kind=>new THREE.ShaderMaterial({vertexShader:VS,fragmentShader:FS,uniforms:Object.assign({},U,{uKind:{value:kind}}),side:THREE.DoubleSide,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-4,extensions:{derivatives:true}});
  const shellMat=mk(0),portalMat=mk(1),MATS=[shellMat,portalMat];
  const group=new THREE.Group();group.name='event-horizon';
  const made=[];
  // stand-ins that share each surface's geometry and sit exactly where it is (the arena does not move)
  const cover=(src,mat)=>{src.updateWorldMatrix(true,false);const m=new THREE.Mesh(src.geometry,mat);m.matrixAutoUpdate=false;m.matrix.copy(src.matrixWorld);
    m.frustumCulled=src.frustumCulled;m.castShadow=m.receiveShadow=false;group.add(m);return m};
  for(const s of o.shell)cover(s,shellMat);
  for(const s of o.nets)cover(s,portalMat);
  if(o.ceiling){   // the arena's ceiling is open to the sky; while this plays it is a cover of its own
    const sh=new THREE.Shape(o.ceiling.pts.map(([x,z])=>new THREE.Vector2(x,-z))),cg=new THREE.ShapeGeometry(sh);made.push(cg);
    cg.rotateX(-Math.PI/2);cg.translate(0,o.ceiling.y,0);group.add(new THREE.Mesh(cg,shellMat));
  }
  // compile the shader ahead of time, so the first goal does not stall a frame
  function warm(){try{o.scene.add(group);o.renderer.compile(o.scene,o.camera());if(G.warmDraw)G.warmDraw(group,o.scene,o.camera(),o.renderer)}catch(e){}o.scene.remove(group)}

  // ---- the sound: a soft deep swell, a rising shimmer, a chord that hangs in the air; a falling sigh as it rolls back ----
  function sound(back){
    const A=o.audio();if(!A)return;
    try{
      const t=A.actx.currentTime,v=o.main?1:.6;
      if(back){A.tone(t,.8,'sine',900,240,.035*v);A.noise(t,.7,600,.7,.04*v,'lowpass');return}
      A.tone(t,1.4,'sine',64,34,.24*v);A.noise(t,.9,240,.6,.12*v,'lowpass');
      A.tone(t,1,'sine',220,880,.05*v);A.tone(t+.05,1,'triangle',330,1320,.025*v);A.noise(t+.1,1.1,4200,.8,.035*v);
      [523.25,659.25,783.99,1046.5].forEach((f,i)=>A.tone(t+.25+i*.09,2.6-i*.2,'sine',f,0,.035*v));
    }catch(e){}
  }

  // ---- playing ----
  const S={live:false,t:0,red:false,back:false,R:0};
  const HOLD=o.hold||3.4,WAVE=1.05,OUT=.85,END=.12;
  function play(p){
    const hl=o.holdLeft();if(hl!==null&&hl<1.6)return false;   // too close to the kickoff to be worth it: the plain fireball
    if(S.live)stop();
    S.live=true;S.t=0;S.back=false;S.R=0;S.red=!!o.reduced();
    U.uO.value.set(clamp(p.x,-D.GW*.8,D.GW*.8),D.GH*.45,p.z>0?D.AL:-D.AL);
    U.uRed.value=S.red?1:0;U.uTw.value=S.red?.12:.45;U.uR.value=S.red?D.RMAX*2:0;U.uFade.value=0;U.uPulse.value=0;
    o.scene.add(group);
    sound(false);
    return true;
  }
  function update(dt){
    if(!S.live)return;
    S.t+=dt;const t=S.t;U.uTime.value+=dt*(S.red?.4:1);
    U.uHi.value=o.low()?0:1;
    const hl=o.holdLeft(),left=hl===null?HOLD-t:hl;
    const kin=clamp((t-.04)/WAVE,0,1),kout=clamp((left-END)/OUT,0,1);
    if(S.red){U.uFade.value=Math.min(sm(0,.8,t),sm(0,1,kout))}
    else{
      // out from the goal, quick at first; then back into it, slowly at first (the far end turns back first)
      S.R=D.RMAX*Math.min(1-Math.pow(1-kin,1.6),1-Math.pow(1-kout,2));U.uR.value=S.R;
      U.uPulse.value=sm(.9,1.3,t)*sm(.85,1,kout);
    }
    if(kout<1&&!S.back){S.back=true;if(!S.red)sound(true)}
    let n=o.objs(objs);for(;n<N_OBJ;n++)objs[n].set(0,-1e4,0,1);
    if(left<=END)stop();
  }
  // puts everything back: the group leaves the scene (it is kept); the arena itself was never touched
  function stop(){
    if(!S.live&&!group.parent)return;
    S.live=false;S.R=0;U.uR.value=0;U.uFade.value=0;U.uPulse.value=0;
    o.scene.remove(group);
  }
  // everything this effect made, for a preview that is closed for good (the arena's effect is kept for the visit)
  function dispose(){stop();for(const x of made)x.dispose();for(const m of MATS)m.dispose()}
  return{play,update,stop,dispose,warm,get live(){return S.live},get state(){return S},U,group};
}

// ---------------------------------------------------------------------------------------------------------------------
//  The arena's own effect
// ---------------------------------------------------------------------------------------------------------------------
const objsMain=out=>{
  let n=0;const cs=G.allCars();
  for(let i=0;i<cs.length&&n<N_OBJ-1;i++){const m=cs[i].mesh;if(!m||!m.g.visible)continue;const p=m.g.position;out[n++].set(p.x,p.y,p.z,2.2)}
  if(G.ballMesh.visible){const p=G.ballMesh.position;out[n++].set(p.x,p.y,p.z,G.BR)}
  return n;
};
const main=Effect({scene:G.scene,renderer:G.renderer,camera:()=>G.camera,shell:G.SURF.shell,nets:G.SURF.nets,ceiling:{pts:G.OCT,y:G.AH},
  objs:objsMain,low:G.low,reduced:G.reduced,holdLeft:G.holdLeft,audio:G.audio,main:true,
  D:{K:1,RMAX:Math.hypot(2*G.AL+G.GD,G.AW,G.AH)+8,GW:G.GW,GH:G.GH,AL:G.AL,CIRCLE:G.CIRCLE}});

// ---------------------------------------------------------------------------------------------------------------------
//  The preview: a little pitch with one goal, walls, the player's car and a ball, drawn by whichever renderer shows it
//  (the Locker's own picture, or the garage picture for a captain's Kit). It plays the same effect.
// ---------------------------------------------------------------------------------------------------------------------
function Preview(renderer){
  const sc=new THREE.Scene(),made=[];
  const keep=x=>{made.push(x);return x};
  sc.add(new THREE.HemisphereLight(0xcfe0ff,0x1a2a22,.95));const dl=new THREE.DirectionalLight(0xffffff,.6);dl.position.set(10,20,12);sc.add(dl);
  const cam=new THREE.PerspectiveCamera(46,16/9,.3,900);cam.position.set(10,7.5,24);cam.lookAt(0,3,-6);
  const GWp=8,GHp=6,Z=-12,GDp=5,WX=22,WH=13;
  const cv=document.createElement('canvas');cv.width=64;cv.height=64;const g=cv.getContext('2d');
  for(let i=0;i<8;i++){g.fillStyle=i%2?'#2f7a45':'#2a7040';g.fillRect(0,i*8,64,8)}
  const ft=keep(new THREE.CanvasTexture(cv));ft.wrapS=ft.wrapT=THREE.RepeatWrapping;ft.repeat.set(4,5);
  const floor=new THREE.Mesh(keep(new THREE.PlaneGeometry(WX*2,60)),keep(new THREE.MeshLambertMaterial({map:ft})));floor.rotation.x=-Math.PI/2;floor.position.z=Z+30;sc.add(floor);
  const white=keep(new THREE.MeshLambertMaterial({color:0xf2f5ff})),post=keep(new THREE.CylinderGeometry(.3,.3,GHp,14));
  for(const s of[-1,1]){const m=new THREE.Mesh(post,white);m.position.set(s*GWp,GHp/2,Z);sc.add(m)}
  const bar=new THREE.Mesh(keep(new THREE.BoxGeometry(GWp*2+.6,.6,.6)),white);bar.position.set(0,GHp,Z);sc.add(bar);
  const netM=keep(new THREE.MeshBasicMaterial({color:0xbfd4ff,transparent:true,opacity:.22,side:THREE.DoubleSide,depthWrite:false}));
  const nets=[];
  const back=new THREE.Mesh(keep(new THREE.PlaneGeometry(GWp*2,GHp)),netM);back.position.set(0,GHp/2,Z-GDp);sc.add(back);nets.push(back);
  for(const s of[-1,1]){const m=new THREE.Mesh(keep(new THREE.PlaneGeometry(GDp,GHp)),netM);m.rotation.y=Math.PI/2;m.position.set(s*GWp,GHp/2,Z-GDp/2);sc.add(m);nets.push(m)}
  const top=new THREE.Mesh(keep(new THREE.PlaneGeometry(GWp*2,GDp)),netM);top.rotation.x=Math.PI/2;top.position.set(0,GHp,Z-GDp/2);sc.add(top);nets.push(top);
  const gf=new THREE.Mesh(keep(new THREE.PlaneGeometry(GWp*2,GDp)),keep(new THREE.MeshLambertMaterial({color:0x1f4fa8})));gf.rotation.x=-Math.PI/2;gf.position.set(0,.01,Z-GDp/2);sc.add(gf);
  // glass walls: the end wall either side of and above the goal, and the side walls
  const glass=keep(new THREE.MeshBasicMaterial({color:0x5a7ad0,transparent:true,opacity:.28,side:THREE.DoubleSide,depthWrite:false}));
  const walls=[];
  const wall=(w,h,x,y,z,ry)=>{const m=new THREE.Mesh(keep(new THREE.PlaneGeometry(w,h)),glass);m.position.set(x,y,z);m.rotation.y=ry||0;sc.add(m);walls.push(m)};
  for(const s of[-1,1])wall(WX-GWp,WH,s*(GWp+WX)/2,WH/2,Z);
  wall(GWp*2,WH-GHp,0,(WH+GHp)/2,Z);
  for(const s of[-1,1])wall(60,WH,s*WX,WH/2,Z+30,Math.PI/2);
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
    car=G.buildCarModel(0,G.myBody,G.myAccent,null);car.g.position.set(6,.3,8);car.g.rotation.y=Math.PI*.82;sc.add(car.g);
  }
  dressCar();
  const objs=out=>{let n=0;if(car){const p=car.g.position;out[n++].set(p.x,p.y+.4,p.z,1.3)}if(ball.visible){const p=ball.position;out[n++].set(p.x,p.y,p.z,1.5)}return n};
  const fx=Effect({scene:sc,renderer,camera:()=>cam,shell:[floor,gf,...walls],nets,ceiling:{pts:[[-WX,Z],[WX,Z],[WX,Z+60],[-WX,Z+60]],y:WH},objs,
    low:G.low,reduced:G.reduced,audio:()=>quiet?null:G.audio(),main:false,holdLeft:()=>null,hold:4,
    D:{K:.42,RMAX:Math.hypot(60,WX,WH)+4,GW:GWp,GH:GHp,AL:-Z,CIRCLE:6}});
  let t=-1,live=false;
  const B0=new V3(5,1.5,4),B1=new V3(-1,2.8,Z-1.5),_b=new V3();
  return{
    play(q){fx.stop();dressCar();t=0;live=true;ball.visible=true;quiet=!!q},   // q: without the sound (the Locker's own repeats)
    get live(){return live},get fx(){return fx},
    frame(dt,aspect,noDraw){
      if(aspect&&Math.abs(cam.aspect-aspect)>1e-3){cam.aspect=aspect;cam.updateProjectionMatrix()}
      if(live){
        t+=dt;
        // the ball rolls in, then the goal
        if(t<.8){const k=t/.8;_b.lerpVectors(B0,B1,k*k*(3-2*k));_b.y=B0.y+(B1.y-B0.y)*k+Math.sin(k*Math.PI)*1.2;ball.position.copy(_b);ball.rotation.x-=dt*6}
        else if(ball.visible){ball.visible=false;fx.play(B1)}
        car.g.position.set(6-Math.min(t,.9)*2.5,.3,8-Math.min(t,.9)*6);
        fx.update(dt);
        if(t>.9&&!fx.live&&t>2)live=false;
      }else{ball.visible=true;ball.position.copy(B0)}
      if(!noDraw)renderer.render(sc,cam);
      return live;
    },
    stop(){fx.stop();live=false},
    dispose(){fx.dispose();if(car){sc.remove(car.g);G.dropModel(car);car=null}for(const x of made)x.dispose()}
  };
}

return{play:p=>main.play(p),update:dt=>main.update(dt),stop:()=>main.stop(),warm:()=>main.warm(),get live(){return main.live},Preview,main};
};
