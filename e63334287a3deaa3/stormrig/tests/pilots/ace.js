// Flying for the test players: steering, aiming, dodging, which weapon when (page script; the others stand on it).
// Ace.plain = 1: nothing but the left button. How far does that go? (It should not go far.)
(function(){var M=SR.M,T=THREE,A=window.Ace={on:1,skill:.7,dist:42,log:[],by:{},dmg:0,shots:0,beams:0,storms:0,punch:0,dead:0,t0:0,ph:[]},v=new T.Vector3(),w=new T.Vector3(),d=new T.Vector3(),orb=Math.random()<.5?-1:1,orbT=0,sp=0,re={k:'',go:false,t:0},st=0,bm=0,df=0,hv=0,pn=0;
SR.on('hurt',function(x,h){A.dmg+=x;var B=SR.G.foes.filter(function(f){return f.kind==='breakwater'})[0],k=(h&&h.kind||'?')+(B?':'+B.mode:'');A.by[k]=Math.round((A.by[k]||0)+x);});SR.on('playerDown',function(){A.dead++;});SR.on('beamStart',function(){A.beams++;});SR.on('stormCatch',function(){A.storms++;});
A.target=function(P){var b=null,bd=1e9;SR.G.foes.forEach(function(f){if(!f.alive||f.ghost||f.o&&f.o.hush||f===A.pass&&SR.G.time<A.passT)return;if(f.kind==='breakwater'){var ts=f.targets();if(!ts.length)return;var arms=ts.filter(function(p){return p.tag==='arm'}),l=arms.length?arms:ts;l.forEach(function(p){var q=p.c.distanceTo(P.cpos)-(p===A.last?12:0);if(q<bd){bd=q;b={f:f,c:p.c,part:p,boss:1};}});return;}if(f.kind==='rock')return;var q=(f.c||f.pos).distanceTo(P.cpos);if(q<bd){bd=q;b={f:f,c:f.aim||f.c||f.pos};}});if(b)A.last=b.part||b.f;return b;};
// fly to a place: look at it, hold Shift and go. False when there
function goTo(P,f,p,near){v.subVectors(p,P.cpos);var L=v.length();if(L<near)return false;SR.Cam.yaw=M.dampAngle(SR.Cam.yaw,Math.atan2(v.x,v.z),7,1/60);SR.Cam.pitch=M.damp(SR.Cam.pitch,Math.asin(M.clamp(v.y/L,-1,1)),7,1/60);f.stick=[0,1];f.sprint=1;return true;}
A.goTo=goTo;
A.step=function(dt){var P=SR.G.player,f={};if(!P||P.dead||SR.G.cine||P.kind!=='bird')return f;if(P.frozen){if(SR.G.foes[0]&&SR.G.foes[0].mode==='held')f.aim=1;return f;}var tg=A.target(P),G=SR.G;
 // (close to it without Shift: flat out nobody turns tightly enough to pass within three metres of a point. And not for ever)
 if(A.way){A.wayT=(A.wayT||0)+dt;if(A.wayT>10||!goTo(P,f,A.way,A.wayR||8)){A.way=null;A.wayT=0;}else if(P.cpos.distanceTo(A.way)<45)f.sprint=0;return f;}
 var B=G.foes.filter(function(q){return q.kind==='breakwater'})[0];if(B&&B.mode==='last'){v.subVectors(B.L.p,P.cpos);var L0=v.length();SR.Cam.yaw=M.dampAngle(SR.Cam.yaw,Math.atan2(v.x,v.z),6,dt);SR.Cam.pitch=M.damp(SR.Cam.pitch,Math.asin(v.y/L0),6,dt);if(B.tied>=1){bm+=dt;if(P.S.beam<=0&&bm>.5&&Math.floor(bm*3)%2)f.beam=1;}else{bm=0;f.storm=1;}return f;}
 if(!tg)return f;orbT-=dt;if(orbT<=0){orbT=M.rnd(3,7);orb=-orb;}
 v.subVectors(tg.c,P.cpos);var L=v.length(),yaw=Math.atan2(v.x,v.z),pit=Math.asin(M.clamp(v.y/L,-1,1));
 // where to be: for a mast, behind; otherwise wherever we are, at arm's length from it, going round
 var Zz=tg.boss&&B&&B.z||1,want=A.dist*Zz,out=w.set(-v.x,0,-v.z).normalize();if(tg.part&&tg.part.tag==='mast'){var y=B.yaw+Math.PI,cur=Math.atan2(P.cpos.x-B.pos.x,P.cpos.z-B.pos.z),off=M.wrap(cur-y);if(Math.abs(off)>1.0){orb=off>0?-1:1;orbT=2;A.round=1;}else A.round=0;}else A.round=0;
 if(A.round&&B){ // go round her flat out: aim for a place on the circle ahead of us
  var cu=Math.atan2(P.cpos.x-B.pos.x,P.cpos.z-B.pos.z)+orb*.9,rr=62*Zz;d.set(B.pos.x+Math.sin(cu)*rr,30*Zz,B.pos.z+Math.cos(cu)*rr);goTo(P,f,d,3);A.st='round';}
 else if(L>want*1.9){A.st='close';goTo(P,f,tg.c,want*1.4);}
 else{A.st='fight';SR.Cam.yaw=M.dampAngle(SR.Cam.yaw,yaw,6.5,dt);SR.Cam.pitch=M.damp(SR.Cam.pitch,pit,6.5,dt);var e=Math.abs(M.wrap(yaw-SR.Cam.yaw))+Math.abs(pit-SR.Cam.pitch),mv=M.clamp((L-want)/12,-1,1);f.stick=[orb*.8,Math.abs(mv)>.25?mv:0];
  if(P.cpos.y<tg.c.y-6)f.jump=1;else if(P.cpos.y>tg.c.y+10)f.crouch=1;
  var sees=SR.W.los(P.cpos.x,P.cpos.y,P.cpos.z,tg.c.x,tg.c.y,tg.c.z);
  // something in the way: up and over it; if that does not help (he stands under a roof), down to where he can be seen from the side; and then somebody else first
  if(sees)A.blind=0;else if((A.blind=(A.blind||0)+dt)>1.2){f.jump=1;f.crouch=0;if(P.cpos.y>tg.c.y+14)f.stick=[orb*.3,1];if(A.blind>4&&!A.way&&!tg.boss){var bw=1e9;for(var ai=0;ai<48;ai++){var an=ai%16*.3927,ar=[10,17,26][ai>>4],ax=tg.c.x+Math.sin(an)*ar,ay=tg.c.y+2.4,az=tg.c.z+Math.cos(an)*ar,aw=Math.hypot(ax-P.cpos.x,ay-P.cpos.y,az-P.cpos.z);if(aw<bw&&!SR.W.blocked(ax,ay-1,az,.6,2)&&SR.W.los(ax,ay,az,tg.c.x,tg.c.y,tg.c.z)&&SR.W.los(P.cpos.x,P.cpos.y,P.cpos.z,ax,ay,az)){bw=aw;A.way=(A.way||new T.Vector3()).set(ax,ay,az);A.wayR=3;}}if(A.way)A.blind=0;}if(A.blind>8){A.pass=tg.f;A.passT=G.time+15;A.blind=0;}}
  if(e<.16&&sees){hv+=dt;var shut=!A.plain&&tg.f.hatch&&tg.f.hatch.front(d.subVectors(tg.c,P.cpos).normalize());   // a man behind his door gets a heavy one
   if(shut||A.heavy&&hv%4<1){if((A.hold=(A.hold||0)+dt)%1<.85)f.aim=1;}else{A.hold=0;f.fire=1;}if(!A.plain&&P.charge>=1&&P.S.beam<=0&&A.beam!==0&&e<.08&&(tg.boss||P.charge>2.5))f.beam=1;}
  if(P.spratT<=0&&e<.3&&!A.plain){sp+=dt;if(sp<.75)f.sprat=1;else sp=0;}else sp=0;
  if(P.charge<.8&&P.stormT<=0&&P.S.storm<=0&&A.storm!==0&&!A.plain&&(!B||B.mode==='stalk'||B.mode==='stagger'))st=.9;if(st>0){st-=dt;f.storm=1;f.beam=0;}if(P.S.storm>0)f.storm=1;
  if(A.punchy&&L<16)f.melee=(pn+=dt)%.5<.1?1:0;}
 // what is coming. skill = how often it is seen in time
 if(B){var m=B.mode,k=m+(B.mt<.1?1:0);if(m!==re.k){re={k:m,go:Math.random()<A.skill,t:0};}re.t+=dt;var ds=function(x,y){f.stick=[x,y];f.sprint=df>0?0:1;df=.25;f.fire=f.aim=0;};df-=dt;var dd=B.d/(B.z||1);
  if(re.go&&P.dashCool<=0&&df<=0){if(m==='swipe'&&B.mt>1.0/B.quick()&&dd<40)ds(0,-1);else if(m==='slam'&&B.mt>1.2/B.quick()&&B.mt<1.7&&dd<44)ds(orb,0);else if(m==='ram'&&B.mt>1.2/B.quick()&&B.mt<2.2)ds(orb,0);else if(m==='grab'&&B.mt>1.15/B.quick()&&dd<40)ds(0,-1);else if(m==='slag'&&B.mt>1&&Math.random()<dt*3)ds(orb,0);else if(m==='lamp'&&B.L.m==='burn'&&B.L.t<1.6)ds(orb,0);}
  if(re.go){if(m==='slam'||m==='stomp')f.jump=1;if(m==='pulse'&&dd<34){f.stick=[0,-1];}if(m==='lamp')f.stick=[orb,0];}
  B.strikes&&B.strikes.forEach(function(s){if(s.t>.35&&Math.hypot(s.x-P.cpos.x,s.z-P.cpos.z)<s.r+3&&re.go&&P.dashCool<=0&&df<=0){ds(orb,0);}});
  G.foes.forEach(function(q){if(q.kind==='rock'&&!q.back){var D=q.pos.distanceTo(P.cpos);if(D<34&&re.go){f.melee=(pn+=dt)%.3<.1?1:0;v.subVectors(q.pos,P.cpos);SR.Cam.yaw=Math.atan2(v.x,v.z);SR.Cam.pitch=Math.asin(M.clamp(v.y/D,-1,1));A.punch++;}}});}
 return f;};
window.__bot=function(dt){if(!A.on){return;}SR.In.fake=A.step(dt);};
A.sum=function(){var B=window.BW;return {t:+SR.G.time.toFixed(1),hp:Math.round(SR.G.player.hp),boss:B?+(B.hpK()).toFixed(2):0,stage:B&&B.stage,mode:B&&B.mode,arms:B&&B.live(),masts:B&&B.mastsUp(),dmg:Math.round(A.dmg),by:A.by,beams:A.beams,storms:A.storms,dead:A.dead,st:A.st,at:SR.G.player.pos.toArray().map(Math.round)};};return 1;})()
