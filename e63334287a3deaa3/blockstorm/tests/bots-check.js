// Checks the bots' choices (the block between the BOT CHOICES marks in ../index.html) without a browser:
//   node e63334287a3deaa3/blockstorm/tests/bots-check.js
const fs=require('fs'),path=require('path');
const src=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const m=src.match(/\/\/ \[BOT CHOICES\n([\s\S]*?)\/\/ BOT CHOICES\]/);
if(!m){console.error('BOT CHOICES block not found');process.exit(1)}
const BB=new Function(m[1]+'return BB')(),T=BB.T;
let n=0,bad=0;
const ok=(c,what)=>{n++;if(!c){bad++;console.error('FAIL',what)}};
const LV=[0,1,2],NAME=['Medium','Hard','Extreme'],NERVE=[-.1,0,.1];

// who to shoot (lowest wins); foe(lv,d,cur,human,eff,shotMe,crowd)
for(const lv of LV){
  const f=o=>BB.foe(lv,o.d??20,!!o.cur,!!o.human,o.eff??200,!!o.shotMe,o.crowd??0),who=NAME[lv]+': ';
  ok(f({d:10})<f({d:20}),who+'nearer wins');
  ok(f({d:25,cur:true})<f({d:20}),who+'the current target wins a near-tie');
  ok(f({d:35,cur:true})>f({d:20}),who+'but not a big gap');
  ok(f({shotMe:true})<f({}),who+'a shooter wins at equal distance');
  ok(f({human:true})<f({}),who+'a person wins at equal distance, as before');
  ok(f({crowd:2})>f({}),who+'crowding spreads');
}
ok(BB.foe(0,20,false,false,40,false,0)===BB.foe(0,20,false,false,200,false,0),'Medium does not pick on the weak');
ok(BB.foe(1,20,false,false,40,false,0)<BB.foe(1,20,false,false,200,false,0),'Hard does');

// backing off; flee(lv,eff,reload,d,foeEff,nerve)
for(const lv of LV){
  let full=false;
  for(const d of [2,6,15,30,60])for(const foeEff of [200,100,30])for(const nerve of NERVE){
    if(BB.flee(lv,200,0,d,foeEff,nerve))full=true;
  }
  ok(!full,NAME[lv]+': a healthy bot with a loaded gun never backs off');
  ok(BB.flee(lv,10,0,15,200,0),NAME[lv]+': a badly hurt bot backs off');
  const at=[...Array(60).keys()].find(e=>BB.flee(lv,e+1,0,15,200,0)&&!BB.flee(lv,e+1,0,15,30,0));
  ok(at!==undefined,NAME[lv]+': holds on longer against someone nearly down');
}
let medium=false;
for(const d of [2,6,15,30])for(const foeEff of [200,100,30])for(const nerve of NERVE)for(const reload of [1,3])
  if(BB.flee(0,70,reload,d,foeEff,nerve))medium=true;
ok(!medium,'Medium never backs off just to reload');
ok(BB.flee(1,100,1.5,12,200,-.1)&&BB.flee(2,100,1.5,12,200,0),'Extreme does when caught reloading, a wary Hard bot too');
ok(!BB.flee(2,100,.5,12,200,0),'not with the reload nearly done');
ok(!BB.flee(2,100,1.5,30,200,0),'not from someone far off');

// the storm core; core(lv,d,eff,takers,nerve)
for(const lv of LV){
  ok(BB.core(lv,5,200,0,0),NAME[lv]+': goes for a core close by');
  ok(!BB.core(lv,5,200,1,0)&&!BB.core(lv,5,60,1,-.1),NAME[lv]+': a second bot leaves it');
  ok(BB.core(lv,30,60,0,0)||lv===0,NAME[lv]+': a hurt bot goes further');
}
ok(!BB.core(0,44,200,0,0)&&BB.core(2,44,200,0,0),'only the keener levels cross from a corner tower');

ok(T.MEM[0]===4&&T.MEM[0]<=T.MEM[1]&&T.MEM[1]<=T.MEM[2],'Medium follows someone lost no longer than before');
ok(T.EDGE[0]<=2.5&&T.SHOVE[0]<=2.5,'Medium shoves no oftener than before');
ok(LV.every(i=>T.EDGE[i]>T.SHOVE[i]),'keener to shove by an edge');

ok(LV.every(i=>T.RAID[i][0]>0&&T.RAID[i][0]<T.RAID[i][1]),'attackers wait a while before a flag run');
ok(T.RAID[0][0]>T.RAID[1][0]&&T.RAID[1][0]>T.RAID[2][0],'and wait longest on Medium');

console.log(bad?bad+' of '+n+' checks failed':'all '+n+' checks passed');
process.exit(bad?1:0);
