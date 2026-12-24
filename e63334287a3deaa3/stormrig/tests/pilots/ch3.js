// A test player for chapter 3: flies the lights, the targets and the storm (page script, loaded by ../whole.js after ace.js).
(function(){var M=SR.M,v=new THREE.Vector3(),t=0,sp=0,hold=0;window.Pil={log:[],mode:'',ev:[]};['stormCatch','sonic','target','wreck','ko','playerDown','beamStart','volley'].forEach(function(n){SR.on(n,function(){Pil.ev.push(n+'@'+SR.G.time.toFixed(1));});});
window.__bot=function(dt){var P=SR.G.player,G=SR.G,f={};t+=dt;if(Pil.skip&&G.cine&&!SR.Build.cur)f.jump=1;if(!P||P.kind!=='bird'||P.dead||G.cine||P.frozen){SR.In.fake=f;return;}
 var g=SR.Hud.goalText||'',m=SR.Hud.marks.goal,p=m?(typeof m.pos==='function'?m.pos():m.pos):null,foes=G.foes.filter(function(q){return q.alive&&!q.ghost;});
 function look(p,k){v.subVectors(p,P.cpos);var L=v.length();SR.Cam.yaw=M.dampAngle(SR.Cam.yaw,Math.atan2(v.x,v.z),k||6,dt);SR.Cam.pitch=M.damp(SR.Cam.pitch,Math.asin(M.clamp(v.y/L,-1,1)),k||6,dt);return Math.abs(M.wrap(Math.atan2(v.x,v.z)-SR.Cam.yaw))+Math.abs(Math.asin(v.y/L)-SR.Cam.pitch);}
 function clear(p){var q=v.subVectors(p,P.cpos),L=q.length();q.divideScalar(L);return !SR.W.ray(P.cpos.x,P.cpos.y,P.cpos.z,q.x,q.y,q.z,Math.max(1,L-24),{noWater:true});}
 function go(p,near){v.subVectors(p,P.cpos);var L=v.length();if(L<near)return true;if(!clear(p)&&L>25){Pil.up=1;}else if(P.cpos.y>p.y+40||clear(p))Pil.up=0;if(Pil.up){f.jump=1;f.stick=[0,P.mode==='fly'?0:-.4];return false;}v.subVectors(p,P.cpos);var a=look(p,5);v.normalize();var off=P.mode==='fly'?P.dir.angleTo(v):0;f.stick=[0,1];if(off<.9)f.sprint=1;return false;}
 if(/slip/.test(g)){SR.Cam.yaw=Math.PI;f.stick=[0,1];}
 else if(/^Rise/.test(g)){f.jump=1;}
 else if(/^Fly$/.test(g)){SR.Cam.pitch=.12;SR.Cam.yaw=Math.PI;f.stick=[0,1];f.sprint=1;}
 else if(/channel lights/.test(g)&&p){var gt=G.level.peek().gates,a0=gt&&gt.list[gt.i];if(a0){var nx=gt.list[gt.i+1],d=a0.c.distanceTo(P.cpos),to=a0.c.clone();if(nx&&d<60)to.lerp(nx.c,M.sat(1-d/60)*.16);if(d>190)to.y=Math.max(to.y,86);if(Pil.gi!==gt.i){Pil.gi=gt.i;Pil.gt=0;}Pil.gt+=dt;if(Pil.gt>14&&Pil.gt%14<5){to.copy(P.cpos).addScaledVector(P.dir,-60);to.y+=70;}look(to,5);if(d>190&&P.cpos.y<60&&P.mode!=='fly')f.jump=1;f.stick=[0,1];f.sprint=1;}}
 else if(/Shoot the old|sprats at/.test(g)){var b=null,bd=1e9;foes.forEach(function(q){if(q.kind!=='target')return;var d=q.c.distanceTo(P.cpos);if(d<bd){bd=d;b=q;}});if(b){if(!clear(b.c)){f.jump=1;look(b.c,6);SR.In.fake=f;return;}if(bd>(/sprats/.test(g)?150:70)){go(b.c,60);}else{var a=look(b.c,6);if(/sprats/.test(g)){sp+=dt;if(sp<1.4)f.sprat=1;else if(sp>2.2)sp=0;}else if(b.iron){if(a<.1&&(hold+=dt)%1<.85)f.aim=1;}else if(a<.1)f.fire=1;}}}   // (an iron one takes a heavy blast)
 else if(/Big Light/.test(g)){var wk=new THREE.Vector3(149,14,-455);if(P.cpos.distanceTo(wk)>120||!P.can.beam){go(wk,60);}else{var tg=foes.filter(function(q){return q.kind==='wreck';})[0];if(tg){look(tg.c,5);hold+=dt;if(hold>1.2&&P.S.beam<=0&&P.charge>=1&&hold%1<.1)f.beam=1;}}}
 else if(/Climb/.test(g)){f.jump=1;SR.Cam.pitch=.7;if(p)go(p,10);}
 else if(/Catch/.test(g)){f.storm=1;}
 else if(/lanterns/.test(g)){SR.In.fake=Ace.step(dt);return;}
 SR.In.fake=f;};return 1;})()
