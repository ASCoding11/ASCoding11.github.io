// A test player for chapter 5: the storm wall, the masts and the Breakwater (page script, loaded by ../whole.js after ace.js).
(function(){var M=SR.M,v=new THREE.Vector3(),q=new THREE.Vector3(),u=new THREE.Vector3(),t=0,sp=0,Z=1/60;window.Pil={log:[],ev:[],g:'',skip:0,dodge:1,shoot:1,off:new THREE.Vector3()};
['stormCatch','sonic','ko','playerDown','beamStart','volley','checkpoint','coil','mastFall','mastDown','bwUp','bwArm','bwMast','bwHeld','bwLamp','bwLast','bwTie','bwTied','bwFall','bwDown'].forEach(function(n){SR.on(n,function(a,b){Pil.ev.push(n+'@'+SR.G.time.toFixed(1)+(a&&a.kind?':'+a.kind:'')+(typeof b==='number'?':'+b:''));});});
var hurtBy={};SR.on('hurt',function(x,h){var k=h&&h.kind||'?';hurtBy[k]=Math.round((hurtBy[k]||0)+x);});Pil.hurt=hurtBy;
window.__bot=function(dt){dt=dt||Z;var P=SR.G.player,G=SR.G,f={};t+=dt;var g=SR.Hud.goalText||'';if(g!==Pil.g){Pil.g=g;Pil.log.push(G.time.toFixed(1)+' '+g);}
 if(Pil.skip&&G.cine)f.jump=1;if(!P||P.kind!=='bird'||P.dead||G.cine||P.frozen&&!/arms|masts|apart/.test(g)){SR.In.fake=f;return;}
 var X=G.level.peek?G.level.peek():{},m=SR.Hud.marks.goal,p=m?(typeof m.pos==='function'?m.pos():m.pos):null;
 function look(p,k){v.subVectors(p,P.cpos);var L=v.length();SR.Cam.yaw=M.dampAngle(SR.Cam.yaw,Math.atan2(v.x,v.z),k||6,dt);SR.Cam.pitch=M.damp(SR.Cam.pitch,Math.asin(M.clamp(v.y/L,-1,1)),k||6,dt);return Math.abs(M.wrap(Math.atan2(v.x,v.z)-SR.Cam.yaw))+Math.abs(Math.asin(v.y/L)-SR.Cam.pitch);}
 if(X.tube){var r=X.road;r.at(Math.min(r.len,r.s+75),q,u);f.stick=[0,1];f.sprint=1;
  if(Pil.dodge){var side=v.crossVectors(u,THREE.Object3D.DEFAULT_UP).normalize().clone(),ox=0,oy=0;X.junk.live.forEach(function(j){var ds=j.s-r.s;if(ds<0||ds>150)return;var dx=j.off.dot(side)-r.off.dot(side),dy=j.off.y-r.off.y,D=Math.hypot(dx,dy),R=j.D.r+3.4;if(D<R*1.6){var w=(1-ds/170);ox-=(dx||.1)/(D||1)*w*16;oy-=(dy||.1)/(D||1)*w*13;}});q.addScaledVector(side,ox);q.y+=oy;}
  look(q,7);if(Pil.shoot&&P.aim&&X.junk.live.length)f.fire=1;SR.In.fake=f;return;}
 if(/Go through the wall/.test(g)&&p){look(p,5);f.stick=[0,1];f.sprint=1;SR.In.fake=f;return;}
 if(/storm masts/.test(g)||/Break|apart|lamp|light|other end|Give it back/.test(g)){SR.In.fake=Ace.step(dt);return;}
 SR.In.fake=f;};return 1;})()
