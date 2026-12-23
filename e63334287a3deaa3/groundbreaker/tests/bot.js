// A player who follows the marks, skips the talking and fights what is hostile. In a steps file:  {do: require('./bot.js')()}   log of what it met: window.__log
// It uses the same buttons a person has. If it can finish a chapter, the chapter can be finished; it says nothing about whether it is fun.
module.exports=(o={})=>`(function(o){var G=GB.G,Cam=GB.Cam,M=GB.M,V3=THREE.Vector3,d=new V3(),stuck=0,last=new V3(),side=0,sideT=0,hold=0,tap=0,charge=-1,want=0,swing=0,t=0,dt0=1/60,part=-1;window.__log=[];window.__say=[];
 GB.on('checkpoint',function(){});var s0=GB.say;if(!GB.__s){GB.__s=1;GB.say=function(id,o){window.__say.push(id);return s0(id,o);};}
 function look(p,rate){d.subVectors(p,G.player.cpos);var y=Math.atan2(d.x,d.z),pi=Math.atan2(d.y,Math.hypot(d.x,d.z)),k=rate||10;Cam.yaw=M.dampAngle(Cam.yaw,y,k,dt0);Cam.pitch=M.damp(Cam.pitch,pi,k,dt0);return d.length();}
 window.__bot=function(dt){var P=G.player;if(!P||!G.level)return;t+=dt;GB.In.fake=null;if(G.level.part!==part){part=G.level.part;window.__log.push('part '+part+' at '+t.toFixed(0)+' hp '+P.hp.toFixed(0));}
  var a=P.auto=P.auto&&P.auto.bot?P.auto:{bot:1};['x','y','sprint','jump','use','fire','crouch','up','hay','clap','grab','_fire','_jump','_use','_clap','_grab','_dodge'].forEach(function(k){delete a[k];});
  var st=GB.Hud.strain();if(st){a.use=1;if(st.ring>0&&st.ring<.3)a._jump=true;return;}
  if(G.cine||P.frozen){if(!${o.watch?1:0}&&(tap+=dt)>.35){tap=0;GB.In.fake={jump:1};}return;}
  if(P.mode==='down'){a.up=1;return;}
  if(GB.Use.near){a.use=1;a._use=true;a.y=0;return;}
  var U=window.__want&&window.__want();var f=null,fd=1e9;if(!P.carry)G.foes.forEach(function(q){if(!q.alive||!q.hostile||q.ghost)return;var D=q.c.distanceTo(P.cpos);if(D<fd){fd=D;f=q;}});
  if(f&&fd<${o.range||140}&&P.can.punch&&!(U&&U.noFight)){swing-=dt;look(f.c,16);var tell=f.state==='wind';if(tell&&fd<12&&P.can.dodge&&P.dodgeT<=0&&Math.random()<${o.dodge==null?.06:o.dodge}){a.x=1;a._dodge=true;return;}if(fd>7&&P.can.fly){a.sprint=1;a.y=fd>40?1:0;if(P.mode==='ground'){a.sprint=1;}}else if(fd>3.2)a.y=1;if(fd<9&&swing<=0){a._fire=true;a.fire=1;swing=.28;}if(P.can.clap&&P.clapT<=0&&fd<14&&Math.random()<.02)a._clap=true;return;}
  var m=GB.Hud.marks.goal||GB.Hud.marks[Object.keys(GB.Hud.marks)[0]];if(!m)return;var p=typeof m.p==='function'?m.p():m.p;var D=Math.hypot(p.x-P.pos.x,p.z-P.pos.z),dy=p.y-P.pos.y;
  if(P.can.fly){var D3=look(p,8);d.divideScalar(D3||1);var wall=D3>14&&GB.W.ray(P.cpos.x,P.cpos.y,P.cpos.z,d.x,d.y,d.z,Math.min(D3-10,60));if(wall){Cam.pitch=1.1;a.sprint=1;a.y=0;return;}if(D<(m.r||3)*.6&&dy<0&&Math.abs(dy)>1.5&&P.mode!=='ground'){if(P.can.slam&&dy<-25)a.crouch=0;Cam.pitch=-1.3;a.sprint=P.vel.y>-9?1:0;return;}if(D3>16){a.sprint=1;a.y=D3>90?1:P.spd>(D3>40?40:24)?-1:0;}else if(D3>2){if(P.mode==='fly'&&P.spd>18){a.sprint=0;}a.y=1;if(dy>1)a.jump=1;if(dy<-1)a.crouch=0;}
   if(P.pos.distanceTo(last)<.02*60*dt)stuck+=dt;else stuck=Math.max(0,stuck-dt);last.copy(P.pos);if(stuck>1.2){a.jump=1;a.y=-1;a.sprint=0;if(stuck>2.6)stuck=0;}
   if(P.mode==='ground'&&D3>10&&dy>4){a.jump=1;a._jump=true;}return;}
  if(P.can.leap&&(D>12||dy>1.2)){if(P.grounded()){look(p,20);Cam.pitch=.1;var H=GB.TUNING.hero,g=30;if(charge<0){if(P.vel.length()>1)return;var th=Math.atan2(1,.85),c=Math.cos(th),s=Math.sin(th),v=Math.sqrt(Math.max(1,g*D*D/(2*c*c*Math.max(.5,D*s/c-dy))));want=M.sat((v-H.leap0)/(H.leap-H.leap0));charge=0;a._jump=true;a.jump=1;if(!${o.q?1:0})window.__log.push('leap '+D.toFixed(0)+'m up '+dy.toFixed(0)+' k '+want.toFixed(2)+(want>=1?' TOO FAR':''));return;}charge+=dt;a.y=1;if(charge<.16+want*(H.leapT-.16)){a.jump=1;}else charge=-1;}else{charge=-1;look(p,6);Cam.pitch=.1;}return;}
  charge=-1;look(p,10);Cam.pitch=-.1;a.y=1;a.sprint=D>6?1:0;if(P.pos.distanceTo(last)<.012)stuck+=dt;last.copy(P.pos);if(stuck>.5){sideT=.8;side=Math.random()<.5?1:-1;stuck=0;a._jump=true;a.jump=1;}if(sideT>0){sideT-=dt;a.x=side;a.y=.3;}};
})()`;
