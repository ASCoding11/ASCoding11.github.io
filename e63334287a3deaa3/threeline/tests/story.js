// Plays a chapter through by itself, taking short cuts between places (it moves the player next to the next marker) but doing everything else: fights,
// holding, pulling, listening. Prints each stage as it starts. node tests/play.js "q=low&ch=1" /tmp/x 640 360 tests/story.js   (CP=3 starts at save 3)
const fs=require('fs'),bot=fs.readFileSync(__dirname+'/fighter.js','utf8');
const auto=`(function(){var n=0,V=THREE.Vector3,stage=-1,near=null,wait=0;window.Auto={log:[]};var f0=TL.Menu.fail;TL.Menu.fail=function(l){Auto.log.push('FAIL '+l+' '+TL.G.time.toFixed(1)+' '+JSON.stringify(TL.G.player.c.toArray().map(Math.round))+' tm '+(TL.Kit.timer&&TL.Kit.timer.t));f0(l);};var say0=TL.say;
window.__bot=function(){n++;var P=TL.G.player,K=TL.Kit,In=TL.In;In.fake={};if(!P)return;if(K.i!==stage){stage=K.i;Auto.log.push(TL.G.time.toFixed(0)+'s stage '+stage);}
 if(TL.G.cine){Auto.cine=(Auto.cine||0)+1;if(!window.SCENES)In.fake={jump:n%10<3};return;}
 P.hp=Math.max(P.hp,35);
 var live=TL.G.foes.filter(f=>f.alive&&!f.ghost&&f.st!=='out');
 if(K.pulls.length&&K.pulls[0].who&&K.pulls[0].who!==P.who){if(n%40===0)TL.Team.swap(K.pulls[0].who);return;}if(K.pulls.length){var s=K.pulls[0],d=s.p.distanceTo(P.c);if(d>s.r*.6||n%400===0){var a=n*.7;P.place(s.p.x+Math.sin(a)*9,Math.max(TL.W.floor(s.p.x+Math.sin(a)*9,s.p.y+3,s.p.z+Math.cos(a)*9).y,s.p.y-9)+.1,s.p.z+Math.cos(a)*9,0);}var v=s.p.clone().sub(TL.R.camera.position);TL.Cam.yaw=Math.atan2(v.x,v.z);TL.Cam.pitch=Math.atan2(v.y,Math.hypot(v.x,v.z));TL.Cam.dirs();In.fake={pull:n%30<2};return;}
 if(window.FLY&&TL.Hud.marks.back){In.fake=Wing(P,TL.Hud.marks.back.p,n);return;}if(live.length||TL.G.foes.some(f=>f.boss&&f.alive)){In.fake=Brawl.step();if(TL.G.foes.some(f=>f.giant&&f.ghost)&&P.danger>.8&&n%3===0)In.fake={dodge:true};return;}
 var m=null;if(K.spots.length){m=K.spots[0];if(m.who&&m.who!==P.who){if(n%40===0)TL.Team.swap(m.who);return;}if(m.p.distanceTo(P.c)>1.6){wait++;if(wait>12){wait=0;P.b.place(m.p.x,m.p.y-1+.05,m.p.z,0);}}else In.fake={use:true};return;}
 m=TL.Hud.marks.go;if(window.FLY&&m){In.fake=Wing(P,m.p,n);return;}if(m){if(n%14===0){var p=m.p;if(Math.hypot(p.x-P.c.x,p.y-P.c.y,p.z-P.c.z)>2.5)P.b.place(p.x,p.y-.9,p.z,0);if(K.mv)0;}}
};})();1`;
// FLY=1: no shortcuts between places, it really swings there. Prints how long each place took and where it had to be helped
const wing=`window.FLY=1;window.__fl={list:[],help:0};window.Wing=function(P,p,n){var b=P.b,c=P.c,F=__fl,k={up:true,look:[0,0]},dx=p.x-c.x,dz=p.z-c.z,dy=p.y-c.y,h=Math.hypot(dx,dz),t=TL.G.time;
 if(!F.p||Math.hypot(F.p.x-p.x,F.p.y-p.y,F.p.z-p.z)>1){if(F.p)F.list.push(Auto.log.length-1+(F.w||'')+':'+(t-F.t).toFixed(1));F.p={x:p.x,y:p.y,z:p.z};F.t=t;F.w='';F.best=1e9;F.bt=t;}
 var d=Math.hypot(h,dy);if(d<F.best-1.5){F.best=d;F.bt=t;}
 if(TL.Kit.mv){}else if(t-F.t>40){F.help++;F.w='H';Auto.log.push('help to '+[p.x|0,p.y|0,p.z|0]+' from '+[c.x|0,c.y|0,c.z|0]+' '+b.mode);b.place(p.x,p.y-.9,p.z,0);F.t=t;return{};}
 var a=Math.atan2(dx,dz);if(t-F.bt>6&&t-F.bt<9)a+=2.4;var e=TL.M.wrap(a-TL.Cam.yaw);k.look=[-TL.M.clamp(e,-.09,.09),0];
 var vf=(b.v.x*dx+b.v.z*dz)/Math.max(1,h);
 if(b.mode==='swing'){k.sprint=true;var eta=h/Math.max(6,vf);if(b.v.y>1&&(b.v.y>Math.max(3,.35*vf)||h<16||vf<0)&&dy>-14)k.jump=true;if(dy<-10&&h<30)k.sprint=false;}
 else if(b.mode==='wall'){k.sprint=true;if(dy<2&&n%10<3)k.jump=true;}
 else if(b.mode==='ground'){k.sprint=h>6;if((h>6||dy>6)&&(b.t>.4)&&n%12<3)k.jump=true;if(h<3)k.up=h>1;}
 else{k.sprint=dy>-9||h>45;if(window.__lift&&h<45&&dy>4)k.sprint=false;if(h<14&&Math.abs(dy)<9){k.sprint=dy>3;}if(dy<-18&&h<40)k.dive=true;if(dy>7&&h<40&&h>5&&n%50<2&&!window.__lift)k.zip=true;if(P.who==='pip'&&h<60&&dy>-6){k.sprint=dy<8&&h>12;if((dy>1||dy>-4&&h>9)&&(b.v.y<3||dy>8)){k.jump=true;k.sprint=false;}}}
 return k;};1`;
const steps=[{do:'window.__lift='+(process.env.LIFT||0)},{do:bot+';'+auto},{do:'TL.Audio.init();new Promise(function(ok){var n=0,h=setInterval(function(){if(TL.Audio.ready||n++>40){clearInterval(h);ok(0);}},100);})'}];if(process.env.CP)steps.push({do:`TL.Menu.play(${process.env.CH||1},${process.env.CP}).then(()=>1)`});
if(process.env.SCENES){ // a picture of every line of every scene: SCENES=how many (from save point CP)
 steps.push({do:"window.SCENES=1;window.__sc=null;window.__nl=function(){var c=TL.Cam.cine,k=TL.G.cine&&TL.talking&&TL.Hud.subT;if(k&&k!==__sc){__sc=k;return true;}return false;};var s0=TL.Hud.sub;TL.Hud.sub=function(a,b,c){TL.Hud.subT=a;s0(a,b,c);};1"});
 for(let i=0;i<+process.env.SCENES;i++)steps.push({t:60,until:'__nl()'},{t:.7},{shot:'c'+String(i).padStart(2,'0')},{do:'TL.hush();0'});module.exports=steps;return;}
const N=+(process.env.T||24);for(let i=0;i<N;i++){steps.push({t:+(process.env.STEP||10),until:'TL.Menu.at==="end"||TL.Menu.failing'});if(process.env.SHOTS)steps.push({shot:'s'+String(i).padStart(2,'0')});}
if(process.env.FLY)steps.splice(2,0,{do:wing}),steps.push({get:'({help:__fl.help,list:__fl.list.join(" ")})'});steps.push({get:'({noSpanish:Object.keys(TL.missing||{}),noSound:TL.Audio.info().missed,ready:TL.Audio.ready,music:TL.Audio.info().music})'},{get:'({log:Auto.log,at:TL.Menu.at,fail:TL.Menu.failing,goal:TL.Hud.goalText,t:TL.G.time,hp:TL.G.player&&TL.G.player.hp,mode:TL.G.player.b.mode,c:TL.G.player.c.toArray(),go:TL.Hud.marks.go&&TL.Hud.marks.go.p,sp:TL.Kit.spots.map(s=>[s.id,s.p.toArray(),s.t]),foes:TL.G.foes.filter(f=>f.alive).map(f=>[f.name||f.kind,f.hp|0,f.st,f.pos?f.pos.toArray().map(Math.round):0,f.alive,!!f.rag,f.tag,f.o&&f.o.area&&[f.o.area.x0,f.o.area.x1,f.o.area.z0,f.o.area.z1,f.o.area.y].map(Math.round)])})'});
module.exports=steps;
