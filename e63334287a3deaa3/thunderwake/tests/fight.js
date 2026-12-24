// The blows and the odd giants, one at a time, in the practice yard:
//   node tests/play.js "q=low&ch=yard" /tmp/f 960 540 tests/fight.js      prints one line of ok / FAIL for each
const T = [
  ['a held strike throws one of them up', "foe('draug',0,2.0,{brain:I})", 'f.fire=t<.8', 'top=Math.max(top,m.c.y)', 'top>2.6', 2],
  ['a giant is only shaken by it', "foe('jotun',0,2.4,{brain:I})", 'f.fire=t<.8', '', '!m.rag&&m.hp<m.hpMax', 1.2],
  ['a strike in the air comes down', "foe('draug',0,2.4,{brain:I})", 'f.jump=t<.1;f.fire=t>.3&&t<.4', '', 'saw.spike>0', 1.5],
  ['a strike from a run is a charge', "foe('draug',0,9,{brain:I})", 'f.stick=[0,1];f.sprint=1;f.fire=t>.75&&t<.85', '', 'saw.rush>0&&m.rag', 1.6],
  ['a beaten giant goes down on its knees', "foe('jotun',0,2.4,{brain:I,hp:200})", 'f.fire=t%.4<.2&&!(m.kneel>0)', 'top=Math.max(top,m.kneel||0)', 'top>0', 6],
  ['and can be finished', "foe('jotun',0,2.6,{brain:I});m.hp=60;m.kneel=3", 'f.use=t>.2&&t<.3', '', '!m.alive&&saw.finish>0&&!P.S.fin', 2.2],
  ['a pinned one too: the hammer comes to his hand first', "foe('jotun',0,3,{brain:I});m.hp=160;P.S.draw=1;P.throwNow(true)", 'f.use=t>.9&&t<1', '', '!m.alive&&saw.finish>0&&P.home()', 3],
  ['a story giant is never finished', "foe('jotun',0,2.6,{brain:I});m.hp=60;m.last=()=>{};m.kneel=0", 'f.use=t>.2&&t<.3', '', 'm.alive&&!P.finF', 1],
  ['a dodge at the last moment slows time', "foe('jotun',0,2.2,{});m.wait=0", 'f.dodge=!!(m.att&&!m.att.done&&m.att.hold<=0);if(f.dodge)f.stick=[1,0]', '', 'saw.slip>0&&P.hp>=P.hpMax*.99', 6],
  ['the bull runs, and hurts', "foe('bull',0,13,{});m.chT=0;m.wait=0", '', '', 'saw.ram>0&&P.hp<P.hpMax', 5],
  ['the bull misses who steps aside', "foe('bull',0,13,{});m.chT=0;m.wait=0", 'f.stick=[m.rush&&m.rush.t>m.rush.tell?1:0,0];f.sprint=1', '', 'saw.ram>0&&P.hp>=P.hpMax', 3],
  ['a wall stops the bull', "W.addBox({x:P.pos.x,z:P.pos.z-2,y0:P.pos.y-1,y1:P.pos.y+4,hx:5,hz:.4,yaw:0,mat:'stone',kind:'t'});foe('bull',0,13,{});m.chT=0;m.wait=0", 'f.stick=[m.rush&&m.rush.t>m.rush.tell?1:0,0];f.sprint=1', '', 'saw.crashed>0', 5],
  ['the caller brings ice up', "foe('caller',0,12,{});m.spT=0;m.wait=0", '', '', 'saw.cast>0&&P.hp<P.hpMax', 4],
  ['its friend takes little', "foe('caller',0,15,{});m.spT=99;b2=foe2('jotun',0,3,{brain:I})", 'f.fire=t>1&&t<1.1', '', 'saw.warded>0&&b2.hp>b2.hpMax-15', 2],
  ['the barrel goes off beside him', "foe('cask',0,9,{})", '', '', '!m.alive&&P.hp<P.hpMax', 5],
  ['hit from afar it throws its friends', "foe('cask',0,14,{brain:I});b2=foe2('draug',1.6,14.6,{brain:I});P.throwNow(false)", '', '', '!m.alive&&(!b2.alive||b2.rag)&&P.hp>=P.hpMax', 2],
  ['ten blows in a row pay', "foe('jotun',0,2.4,{brain:I});m.hp=m.hpMax=9999;m.o.noFin=true;s0=TW.save.silver", 'f.fire=t<7&&t%.4<.2', '', 'TW.save.silver>s0', 12]];
const RUNES = [
  ['skip: on to the next', "R('skip');foe('draug',0,10,{brain:I});b2=foe2('draug',7,13,{brain:I});P.throwNow(false)", '', '', 'b2.hp<b2.hpMax', 2.5],
  ['back: more health', "R('back')", '', '', 'P.hpMax>120', .2],
  ['spark: four charges', "R('spark');P.earn(9,0)", '', '', 'P.hammer.n>=4', .2],
  ['pull: they come in', "R('pull');P.hammer.n=3;foe('draug',0,7,{brain:I});d0=7", 'f.whirl=1', 'top=Math.max(top,7-Math.hypot(m.pos.x-P.pos.x,m.pos.z-P.pos.z))', 'top>2', 2],
  ['after: thunder answers', "R('after');foe('jotun',0,4,{brain:I});P.slip(m)", '', '', 'm.hp<m.hpMax-30', 1],
  ['home: knocks them down', "R('home');foe('jotun',0,3,{brain:I,hp:300});m.hp=140;TW.Combat.hit(m,20,{kind:'back',dir:P.dir.clone(),at:m.c.clone()})", '', '', 'm.kneel>0', .1]];
module.exports = [{ t: .5 }, { do: `TW.stopScripts();window.TT=function(c){var P=TW.G.player,W=TW.W,I=TW.Foes.IDLE,m,b2,top=0,d0,s0,saw={},off=[],BX=W.boxes.length;TW.save.silver=9999;TW.save.runes={};TW.Runes.apply();P.stopAll();P.place(4,null,17,0);P.hp=P.hpMax=TW.TUNING.hero.hp;P.dead=false;P.safe=0;P.belt=0;P.beltT=0;P.S.slipT=0;P.S.held=0;P.S.sprintT=0;if(!P.home()){P.hammer.own(P)}P.hammer.n=1;TW.Cam.snap(0,-.05);TW.Cam.cine=null;TW.settings.difficulty='normal';TW.falls=0;['ram','crashed','kneel','finish','slip','cast','boom','warded'].forEach(function(n){off.push(TW.on(n,function(){saw[n]=(saw[n]||0)+1}))});off.push(TW.on('hit',function(f,d,h){saw[h.kind]=(saw[h.kind]||0)+1}));TW.on('playerDown',function(){});
  function put(k,x,z,o){return TW.Foes.man(k,P.pos.x+x,null,P.pos.z+z,Object.assign({yaw:Math.PI,tag:'t'},o))}function foe(k,x,z,o){m=put(k,x,z,o)}function foe2(k,x,z,o){return put(k,x,z,o)}function R(i){TW.Runes.cut(i)}
  eval(c[1]);if(P.hpMax>P.hp)P.hp=P.hpMax;var end=TW.G.time+c[5],t0=TW.G.time,n=0;TW.Cam.snap(0,-.05);var g=TW.G.god;while(TW.G.time<end&&n++<3000){var t=TW.G.time-t0,f={};eval(c[2]);TW.In.fake=f;TW.In.update(1/60);TW.Main.step(1/60);TW.G.actors.forEach(function(a){if(a.draw)a.draw(1,1/60)});P.draw(1,1/60,1/60);TW.Cam.frame(1/60,P);TW.In.clearEdges();if(P.S.slipT>0)TW.G.slowT=0;TW.Hud.frame(1/60);eval(c[3]||'0');if(P.hp<20)P.hp=20}
  var ok=!!eval(c[4]);TW.In.fake={};off.forEach(function(x){x()});TW.G.actors.slice().forEach(function(a){if(a.dispose)a.dispose()});TW.G.actors.length=0;TW.G.foes.length=0;TW.Foes.clearLoose();TW.Combat.clear();W.boxes.length=BX;if(W.rebuild)W.rebuild();P.dead=false;return (ok?'ok   ':'FAIL ')+c[0]+(ok?'':'  saw '+JSON.stringify(saw)+' hp '+P.hp.toFixed(0)+' top '+top.toFixed(2)+(m?' m '+m.hp.toFixed(0)+' at '+m.pos.x.toFixed(1)+','+m.pos.z.toFixed(1):''))};0` }]
  .concat(T.concat(RUNES).map(c => ({ get: `(function(){try{return TT(${JSON.stringify(c)})}catch(e){return 'FAIL ${c[0].replace(/'/g, '')} '+e.stack.slice(0,300)}})()` })));
