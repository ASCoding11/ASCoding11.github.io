// A test player for chapter 4: the raid, the ferry, the chase and the way home (page script, loaded by ../whole.js after ace.js).
(function(){var M=SR.M,v=new THREE.Vector3(),q=new THREE.Vector3(),t=0,sp=0,Z=1/60;window.Pil={log:[],ev:[],g:'',skip:0,sk:1};['stormCatch','sonic','wreck','ko','playerDown','beamStart','volley','checkpoint','gunboat'].forEach(function(n){SR.on(n,function(a){Pil.ev.push(n+'@'+SR.G.time.toFixed(1)+(a&&a.kind?':'+a.kind:''));});});
var ob=window.Bot;window.__bot=function(dt){dt=dt||Z;var P=SR.G.player,G=SR.G,f={};t+=dt;var g=SR.Hud.goalText||'';if(g!==Pil.g){Pil.g=g;Pil.log.push(G.time.toFixed(1)+' '+g);}
 if(SR.Build.cur){ob.job(f);SR.In.fake=f;return;}if(Pil.skip&&G.cine)f.jump=1;if(!P||P.kind!=='bird'||P.dead||G.cine){SR.In.fake=f;return;}
 var m=SR.Hud.marks.goal,p=m?(typeof m.pos==='function'?m.pos():m.pos):null;
 function look(p,k){v.subVectors(p,P.cpos);var L=v.length();SR.Cam.yaw=M.dampAngle(SR.Cam.yaw,Math.atan2(v.x,v.z),k||6,dt);SR.Cam.pitch=M.damp(SR.Cam.pitch,Math.asin(M.clamp(v.y/L,-1,1)),k||6,dt);return Math.abs(M.wrap(Math.atan2(v.x,v.z)-SR.Cam.yaw))+Math.abs(Math.asin(v.y/L)-SR.Cam.pitch);}
 function clear(p){var q=v.subVectors(p,P.cpos),L=q.length();q.divideScalar(L);return !SR.W.ray(P.cpos.x,P.cpos.y,P.cpos.z,q.x,q.y,q.z,Math.max(1,L-24),{noWater:true});}
 function go(p,near){p=q.copy(p);v.subVectors(p,P.cpos);var L=v.length();if(L<near)return true;var hi=0;if(L>40&&!clear(p)){hi=Math.max(26,L*.12);}p.y+=hi;look(p,5);v.subVectors(p,P.cpos).normalize();var off=P.mode==='fly'?P.dir.angleTo(v):0;f.stick=[0,1];if(off<1.1)f.sprint=1;return false;}
 var X=G.level.peek?G.level.peek():{};
 // at the launch: bolts whenever the sight is on her, sprats now and then, and (Pil.arms = 2) the Big Light. Pil.arms = 0 only follows
 if(/false light/.test(g)&&p&&Pil.arms!==0&&X.boat){go(p,1);var bf=X.boat.foe,d0=v.subVectors(bf.c,P.cpos).length();if(d0<260){var e=look(bf.c,8);if(e<.09)f.fire=1;if(e<.2&&P.spratT<=0){sp+=dt;if(sp<.7)f.sprat=1;else if(sp>.8)sp=0;}if(Pil.arms===2&&e<.05&&P.charge>=1&&d0<180)f.beam=1;}}
 else if(/harbour crew|Reach the|false light|holding it|Get home|Penny Light|Climb/.test(g)&&p){go(p,1);if(/Climb/.test(g)){f.jump=1;}}
 else if(/Catch them/.test(g)&&p){look(p,5);f.stick=[0,1];f.sprint=1;}
 else if(/Mark all/.test(g)){var a=X.men.filter(function(m){return m.alive&&P.locks.indexOf(m)<0;});if(a.length&&P.locks.length<6){look(a[0].aim,9);f.sprat=1;}else if(P.locks.length>=6){sp+=dt;if(sp<.3)f.sprat=1;}}
 else if(/Hold her off|Everything we have/.test(g)&&X.hold){f.sprint=1;var h=X.hold,fw=SR.Cam.fwd,r=SR.Cam.right,y=X.ferry.yaw,e=M.clamp((h.s-h.u)*.7*Pil.sk,-1,1),fx=Math.sin(y)*e,fz=Math.cos(y)*e;f.stick=[fx*r.x+fz*r.z,fx*fw.x+fz*fw.z];}
 else if(/lightning/.test(g)){f.storm=1;}
 // round the gallery with the lamp, and out of the boathouse on foot
 else if(/Carry it/.test(g)&&p){if(SR.Use.near)f.use=(t%.6)<.2?1:0;else{var ga=Math.atan2(P.pos.x+332,P.pos.z-130)-.45;SR.Cam.yaw=M.dampAngle(SR.Cam.yaw,Math.atan2(-332+Math.sin(ga)*3.35-P.pos.x,130+Math.cos(ga)*3.35-P.pos.z),6,dt);f.stick=[0,1];}}
 else if(/Out through/.test(g)&&p){SR.Cam.yaw=Math.atan2(p.x-P.pos.x,p.z-P.pos.z);f.stick=[0,1];}
 else if(/lens stand/.test(g)&&p){SR.Cam.yaw=Math.atan2(p.x-P.pos.x,p.z-P.pos.z);f.stick=[0,1];if(Math.hypot(p.x-P.pos.x,p.z-P.pos.z)<1.7){f.use=(t%.6)<.2?1:0;f.stick=[0,0];}}
 else if(/Fill it up|Hold the storm|Catch/.test(g)){f.storm=1;}
 else if(/square/.test(g)&&p){go(p,20);}
 else if(/square|gunboats|second wave/.test(g)){SR.In.fake=Ace.step(dt);return;}
 SR.In.fake=f;};return 1;})()
