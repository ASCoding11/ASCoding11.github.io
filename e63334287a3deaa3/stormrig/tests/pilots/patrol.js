// A test player for a Patrol night and for the flight that opens the game, whatever calls come in (page script, loaded by ../whole.js after ace.js).
(function(){var M=SR.M,v=new THREE.Vector3(),q=new THREE.Vector3(),Z=1/60,why=0;window.Pil={log:[],ev:[],g:'',skip:0,skill:1};
['stormCatch','playerDown','beamStart','volley','mastFall','bwUp','bwLast','bwTied','bwDown'].forEach(function(n){SR.on(n,function(a,b){Pil.ev.push(n+'@'+SR.G.time.toFixed(1)+(a&&a.kind?':'+a.kind:'')+(typeof b==='number'?':'+b:''));});});
var hurtBy={};SR.on('hurt',function(x,h){var k=h&&h.kind||'?';hurtBy[k]=Math.round((hurtBy[k]||0)+x);});Pil.hurt=hurtBy;
window.__bot=function(dt){dt=dt||Z;var P=SR.G.player,G=SR.G,f={};var g=SR.Hud.goalText||'';if(g!==Pil.g){Pil.g=g;Pil.log.push(G.time.toFixed(1)+' '+g);}
 if(Pil.skip&&G.cine)f.jump=1;if(!P||P.kind!=='bird'||P.dead||G.cine||P.frozen){SR.In.fake=f;return;}
 var X=G.level.peek?G.level.peek():{},m=SR.Hud.marks.goal,p=m?(typeof m.pos==='function'?m.pos():m.pos):null;
 function look(p,k){v.subVectors(p,P.cpos);var L=v.length();SR.Cam.yaw=M.dampAngle(SR.Cam.yaw,Math.atan2(v.x,v.z),k||6,dt);SR.Cam.pitch=M.damp(SR.Cam.pitch,Math.asin(M.clamp(v.y/L,-1,1)),k||6,dt);return L;}
 if(X.gates&&!X.gates.off&&!X.gates.done){var gt=X.gates,a=gt.list[gt.i],n=gt.list[gt.i+1],d=a.c.distanceTo(P.cpos);q.copy(a.c);if(n&&d<60)q.lerp(n.c,M.sat(1-d/60)*.16);if(d>190)q.y=Math.max(q.y,86);look(q,Pil.turn||5);if(d>190&&P.cpos.y<60&&P.mode!=='fly')f.jump=1;var e=v.normalize().dot(P.dir);f.stick=[0,1];f.sprint=1;SR.In.fake=f;Pil.v=P.spd;return;}
 if(/gallery/.test(g)&&p){var L=look(p,5);f.stick=[0,1];if(L>60)f.sprint=1;else if(P.cpos.y<p.y)f.jump=1;SR.In.fake=f;return;}
 if(/Storm lanterns|storm mast|large|quay/.test(g)&&p&&p.distanceTo(P.cpos)>(/quay/.test(g)?40:120)){look(p,5);if(/quay/.test(g))SR.Cam.pitch=M.clamp((24-P.cpos.y)/60,-.4,.4);f.stick=[0,1];f.sprint=1;SR.In.fake=f;return;}
 if(/through the wall/.test(g)&&p){look(p,5);f.stick=[0,1];f.sprint=1;SR.In.fake=f;return;}
 if(/gunboats/.test(g)&&p&&p.distanceTo(P.cpos)>260){look(p,5);SR.Cam.pitch=M.clamp((40-P.cpos.y)/60,-.4,.4);f.stick=[0,1];f.sprint=1;SR.In.fake=f;return;}
 if(/mines/.test(g)&&X.ferry){var l=X.mines.filter(function(x){return x.alive&&!x.pass}).sort(function(a,b){return a.d-b.d});if(l.length){var t=l[0];if(t.c.distanceTo(P.cpos)>110){look(t.c,5);SR.Cam.pitch=M.clamp((34-P.cpos.y)/60,-.4,.4);f.stick=[0,1];f.sprint=1;SR.In.fake=f;return;}}}
 SR.In.fake=Ace.step(dt);};return 1;})()
