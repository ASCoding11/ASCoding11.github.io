// Checks the bots' choices (the block between the BOT CHOICES marks in ../index.html) without a browser:
//   node e63334287a3deaa3/shell-crackers/tests/bots-check.js
const fs=require('fs'),path=require('path');
const src=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const m=src.match(/\/\/ \[BOT CHOICES\n([\s\S]*?)\/\/ BOT CHOICES\]/);
if(!m){console.error('BOT CHOICES block not found');process.exit(1)}
const BB=new Function(m[1]+'return BB')(),T=BB.T;
let n=0,bad=0;
const ok=(c,what)=>{n++;if(!c){bad++;console.error('FAIL',what)}};

// view: yaw 0 looks towards -z
const at=(deg,d,track)=>BB.inView(0,Math.sin(deg*Math.PI/180)*d,-Math.cos(deg*Math.PI/180)*d,d,track);
ok(at(0,20),'straight ahead is in view');
ok(at(60,20)&&at(-60,20),'60 degrees to either side is in view');
ok(!at(180,20),'behind is not in view');
ok(!at(90,20),'level with the shoulder is not in view');
ok(at(180,2),'within 2.6 m is noticed from behind');
ok(!at(90,20)&&at(90,20,true),'following someone widens the view');
ok(!at(180,20,true),'even following, not behind');
ok(BB.inView(Math.PI,0,20,20),'turned round, the other way is in view');

// who to shoot (lowest wins); foe(d,hp,shield,cur,carry,shotMe,crowd)
const f=(o)=>BB.foe(o.d??20,o.hp??100,!!o.shield,!!o.cur,!!o.carry,!!o.shotMe,o.crowd??0);
ok(f({d:10})<f({d:20}),'nearer wins');
ok(f({d:22,cur:true})<f({d:20}),'the current target wins a near-tie');
ok(f({d:35,cur:true})>f({d:20}),'but not a big gap');
ok(f({shotMe:true})<f({}),'a shooter wins at equal distance');
ok(f({hp:60})<f({})&&f({hp:20})<f({hp:60}),'a more cracked egg wins at equal distance');
ok(f({hp:80})===f({}),'uncracked shells look alike');
ok(f({carry:true})<f({}),'the flag carrier wins at equal distance');
ok(f({crowd:2})>f({}),'crowding spreads');
ok(f({shield:true})>f({d:45}),'a shielded egg is left alone');

// backing off; flee(diff,hp,reload,d,foeHp,nerve)
let easy60=false,full=false,oneShot=false;
for(const d of [2,6,15,30,60])for(const foeHp of [100,50,20])for(const nerve of [-.1,0,.1]){
  for(const reload of [0,.5,1,3]){
    if(BB.flee('easy',60,reload,d,foeHp,nerve))easy60=true;
    for(const diff of ['easy','normal','hard']){if(reload===0&&BB.flee(diff,100,0,d,foeHp,nerve))full=true}
  }
  for(const diff of ['easy','normal','hard'])if(BB.flee(diff,100,0,d,foeHp,nerve))oneShot=true;
}
ok(!easy60,'Easy at 60 health never backs off');
ok(!full,'a full-health bot with a loaded gun never does');
ok(!oneShot,"One-Shot's 100 with nothing to reload never does");
ok(BB.flee('hard',10,0,15,100,0),'a badly hurt Hard bot backs off');
ok(BB.flee('normal',10,0,15,100,0),'a badly hurt Normal bot backs off');
ok(!BB.flee('hard',30,0,15,20,0),'not from an egg nearly cracked');
ok(BB.flee('hard',100,1.5,12,100,0),'a Hard bot caught reloading backs off');
ok(BB.flee('normal',100,1.5,12,100,-.05),'so does a warier Normal one');
ok(!BB.flee('hard',100,.5,12,100,0),'not with the reload nearly done');
ok(!BB.flee('hard',100,1.5,30,100,0),'not from an egg far off');
ok(!BB.flee('easy',100,1.5,12,100,-.1),'Easy does not back off just to reload');
ok(BB.flee('easy',10,0,15,100,-.1)&&!BB.flee('easy',25,0,15,100,0),'Easy hardly ever backs off');
ok(T.pistol.easy===0&&T.bomb.easy===0,'Easy never draws the pistol or bombs a hiding spot');
ok(BB.use('candle',false,0,false,false,0)&&!BB.use('candle',true,10,false,false,0),'the Candler waits until nobody is in view');
ok(BB.use('quick',true,10,false,false,0)&&BB.use('quick',false,0,true,false,0)&&!BB.use('quick',false,0,false,false,0),'Quick Hands: a fight or a low gun');
ok(BB.use('shell',true,10,false,false,0)&&BB.use('shell',false,0,false,true,0)&&!BB.use('shell',false,0,false,false,0),'Thick Shell: a fight or just hit');
ok(BB.use('launcher',true,10,false,false,0)&&!BB.use('launcher',true,4,false,false,0)&&!BB.use('launcher',false,0,false,false,99),'the launcher wants a target over 6 m off');
ok(BB.use('launcher',true,4,false,false,T.HOLD),'but not for ever');
ok(BB.use('fry',false,0,false,false,0),'the fry at once');
for(const id of ['candle','quick','shell'])ok(BB.use(id,id==='candle',9,false,false,T.HOLD),id+' is used in the end');
for(const k of ['easy','normal','hard'])ok(T.MEM[k]>0&&T.pistol[k]>=0&&T.bomb[k]>=0,'numbers for '+k);
ok(T.MEM.easy<T.MEM.normal&&T.MEM.normal<T.MEM.hard,'Easy forgets soonest');

console.log(bad?bad+' of '+n+' checks failed':'all '+n+' checks passed');
process.exit(bad?1:0);
