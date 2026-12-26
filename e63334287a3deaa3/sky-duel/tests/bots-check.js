// Checks what Sky Duel's bots decide. Run: node bots-check.js
const src=require('fs').readFileSync(require('path').join(__dirname,'../index.html'),'utf8');
const m=src.match(/\/\/ \[BOT CHOICES\n([\s\S]*?)\/\/ BOT CHOICES\]/);
const SB=new Function(m[1]+'return SB')();
let n=0,bad=0;const ok=(c,what)=>{n++;if(!c){bad++;console.log('FAILED: '+what)}};

// who to shoot (lower is better): level, distance, angle, bot, current, shot me, hull, mate's tail, crowd
const f=(lv,o={})=>SB.foe(lv,o.d||600,o.ang||.5,o.bot===undefined?true:o.bot,!!o.cur,!!o.shot,o.hp||100,!!o.mate,o.crowd||0);
ok(f(0,{d:300})<f(0,{d:900}),'nearer beats farther');
ok(f(0,{ang:.1})<f(0,{ang:2}),'ahead beats behind');
ok(f(0,{bot:false})<f(0),'a person counts a little more, as before');
ok(f(1,{cur:true,d:640})<f(1,{d:600}),'a near tie keeps the current target');
ok(f(1,{cur:true,d:900})>f(1,{d:600}),'a clearly better target wins');
ok(f(0,{shot:true})<f(0),'whoever shot us counts for more');
ok(f(1,{hp:30})<f(1),'Veteran picks a smoking plane');
ok(f(0,{hp:30})===f(0),'Rookie does not');
ok(f(2,{hp:45})===f(2),'no smoke, no bonus');
ok(f(2,{mate:true})<f(2),'Ace helps a wingman');
ok(f(0,{mate:true})===f(0),'Rookie does not');
ok(f(1,{crowd:2})>f(1),'bots spread out');

// repairs: level, hull, nerve, seconds away, nearest enemy, ring past the hunter, finish him, already going
const fl=(lv,hp,o={})=>SB.flee(lv,hp,o.nerve||0,o.eta===undefined?5:o.eta,o.near===undefined?800:o.near,!!o.beyond,!!o.finish,!!o.on);
ok(!fl(0,100)&&!fl(1,100)&&!fl(2,100),'a healthy plane fights on');
ok(fl(0,15)&&fl(1,20)&&fl(2,20),'a badly hurt one goes for repairs');
ok(!fl(0,22)&&fl(2,22),'Rookie waits longer than Ace');
ok(!fl(0,15,{near:200}),'Rookie does not leave a close fight');
ok(fl(2,15,{near:200}),'Ace does');
ok(!fl(2,15,{beyond:true}),'not through the plane that is on us');
ok(!fl(2,15,{finish:true}),'finish a hurt enemy first');
ok(!fl(2,15,{eta:20}),'not to a ring far away');
ok(fl(2,30,{on:true})&&!fl(2,30),'keeps going once started');

// rearming: level, ring kind, missiles, flares, has a target, nearest enemy, ring distance, angle to it
ok(SB.rearm(1,1,0,2,false,2000,800,1),'out of missiles with nothing to fight');
ok(!SB.rearm(1,1,2,2,false,2000,800,1),'not when it has missiles');
ok(SB.rearm(1,2,2,0,true,1200,800,2),'out of flares and clear of enemies');
ok(!SB.rearm(1,2,2,0,true,300,800,2),'not out of a close fight');
ok(SB.rearm(1,1,0,2,true,300,400,.2),'a small detour is fine');
ok(!SB.rearm(0,1,0,2,true,2000,400,.2),'Rookie only when it has no target');
ok(!SB.rearm(2,0,0,0,false,2000,100,0),'repair rings are not rearming');
ok(SB.useful(0,80,4,4)&&!SB.useful(0,100,4,4)&&SB.useful(1,100,2,4)&&!SB.useful(2,100,2,4),'only rings worth having');

console.log(bad?bad+' of '+n+' checks FAILED':'all '+n+' checks passed');process.exit(bad?1:0);
