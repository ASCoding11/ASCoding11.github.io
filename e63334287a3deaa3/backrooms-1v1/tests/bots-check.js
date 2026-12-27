// node e63334287a3deaa3/backrooms-1v1/tests/bots-check.js
// The practice bot's rules on their own, then its whole "practice bot" section run in a pretend world.
const fs=require('fs'),path=require('path');
const src=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const BB=new Function(src.match(/\/\/ \[BOT CHOICES\n([\s\S]*?)\/\/ BOT CHOICES\]/)[1]+'return BB')();
let fails=0,n=0;
const ok=(name,c)=>{n++;if(!c){fails++;console.log('FAIL',name)}};

// ---- the rules
ok('sees in front with a clear line',BB.sees({alive:true,clear:true,d:20,cos:.9}));
ok('not behind',!BB.sees({alive:true,clear:true,d:10,cos:-.5}));
ok('all round when very close',BB.sees({alive:true,clear:true,d:3,cos:-1}));
ok('not through a wall',!BB.sees({alive:true,clear:false,d:3,cos:1}));
ok('not the dead',!BB.sees({alive:false,clear:true,d:3,cos:1}));
ok('hears a shot far off',BB.hears({shot:true,speed:0,d:40}));
ok('hears building close',BB.hears({built:true,speed:0,d:15})&&!BB.hears({built:true,speed:0,d:30}));
ok('a quiet approach is possible (aiming walk)',!BB.hears({speed:6.6*.7,d:3}));
ok('running is heard only near',BB.hears({speed:6.6,d:10})&&!BB.hears({speed:6.6,d:15}));
ok('turning takes time',Math.abs(BB.turn(0,3,4.5,1/30)-.15)<1e-9);
ok('Easy turns slowest',BB.TURN.easy<BB.TURN.normal&&BB.TURN.normal<BB.TURN.hard);
const v={easy:false,hp:40,theirs:150,hitAgo:.5,fleeing:false,fled:0,maxFlee:1,cover:{},corner:null,dry:false,noticed:true,mem:null};
ok('breaks away when low and losing',BB.choose(v)==='retreat');
ok('Easy just fights',BB.choose({...v,easy:true})==='fight');
ok('an old hit does not count',BB.choose({...v,hitAgo:30})==='fight');
ok('only so many retreats',BB.choose({...v,fled:1})==='fight');

// ---- the pretend world: open floor, no walls unless a test puts one up
const sec=src.slice(src.indexOf('/* ---------- practice bot ---------- */'),src.indexOf('/* ---------- online team play ---------- */'));
class V3{constructor(x=0,y=0,z=0){this.x=x;this.y=y;this.z=z}clone(){return new V3(this.x,this.y,this.z)}copy(v){this.x=v.x;this.y=v.y;this.z=v.z;return this}
  add(v){this.x+=v.x;this.y+=v.y;this.z+=v.z;return this}sub(v){this.x-=v.x;this.y-=v.y;this.z-=v.z;return this}length(){return Math.hypot(this.x,this.y,this.z)}
  divideScalar(s){this.x/=s;this.y/=s;this.z/=s;return this}addScaledVector(v,s){this.x+=v.x*s;this.y+=v.y*s;this.z+=v.z*s;return this}normalize(){return this.divideScalar(this.length()||1)}distanceTo(v){return Math.hypot(this.x-v.x,this.y-v.y,this.z-v.z)}}
function world(diff){
  const N=12,W=48,wrap=a=>{a=(a+Math.PI)%(Math.PI*2);if(a<0)a+=Math.PI*2;return a-Math.PI};
  const e=(x,z)=>({pos:new V3(x,0,z),vel:new V3(),hp:100,shield:50,alive:true,yaw:0,pitch:0,wi:0,ammo:[30,5,4],cd:0,reloadT:0,switchT:0,onGround:true,buildCd:0,strafeT:0,repath:0,switchCd:0,jumpCd:0,breakT:0,rampT:0,stuckClock:0,stuckPos:new V3(),seen:0,lastSeen:99,ai:null});
  const w={opp:e(10,26),player:e(10,10),phase:'fight',hidden:false,shots:[],builds:0};
  const env={BB,N,W,V3,DV:[[1,0],[0,1],[-1,0],[0,-1]],G:26,JUMP:9.4,SPEED:6.6,DIFF:{easy:{aim:0,react:.6,build:0,rate:1.5,head:0,speed:.82},normal:{aim:0,react:.34,build:0,rate:1.15,head:0,speed:.92},hard:{aim:0,react:.17,build:0,rate:1,head:0,speed:1}},
    WEAPONS:[{id:'ar',mag:30,rate:.11,pellets:1,range:200},{id:'sg',mag:5,rate:.85,pellets:1,range:45,hip:.1},{id:'sr',mag:4,rate:1.25,pellets:1,range:220}],
    diffKey:diff,opp:w.opp,player:w.player,camera:{position:new V3()},pieces:new Map(),
    clamp:(v,a,b)=>v<a?a:v>b?b:v,arr:v=>[v.x,v.y,v.z],yawTo:(x,z)=>Math.atan2(-x,-z),wrapAng:wrap,jitter:d=>d,passV2:(x,z,i)=>{const a=x+[1,0,-1,0][i],c=z+[0,1,0,-1][i];return a>=0&&c>=0&&a<N&&c<N},soloCell:()=>[2,2],
    muzzleOf:b=>b.pos.clone().add(new V3(0,1.38,0)),rampH:()=>0,wallSpec:()=>({}),tryBuild:()=>{w.builds++;return true},switchWeapon:(b,i)=>{b.wi=i},startReload:b=>{if(!b.reloadT&&b.ammo[b.wi]<30)b.reloadT=1.8},
    tickWeapon:(b,dt)=>{b.cd-=dt;if(b.reloadT>0){b.reloadT-=dt;if(b.reloadT<=0){b.reloadT=0;b.ammo[b.wi]=30}}},sfxShot:()=>{},
    moveEntity:(b,dt)=>{b.pos.addScaledVector(b.vel,dt);b.blocked=false;b.bump=null},
    raycast:(o,d,max,ig,ents)=>{const q=w.player,dx=q.pos.x-o[0],dz=q.pos.z-o[2],L=Math.hypot(dx,q.pos.y+1.25-o[1],dz);
      if(w.hidden)return{hit:{kind:'piece'},t:3};return ents&&L<=max?{hit:{kind:'ent'},t:L}:{hit:null,t:max}},
    resolveShot:(b,wp,rays)=>{w.shots.push({d:rays[0].d.clone(),from:rays[0].o.clone()})}};
  const names=Object.keys(env).filter(k=>k!=='BB');   // the section has its own BB
  const run=new Function(...names,'P',`${sec.replace(/\bphase\b/g,'P.phase')}return{updateBot,botMind}`)(...names.map(k=>env[k]),w);
  w.step=(s,dt=1/30)=>{for(let i=0;i<s/dt;i++)run.updateBot(dt)};
  return w;
}
const facing=(w,at)=>Math.abs(Math.atan2(Math.sin(Math.atan2(-(at.x-w.opp.pos.x),-(at.z-w.opp.pos.z))-w.opp.yaw),Math.cos(Math.atan2(-(at.x-w.opp.pos.x),-(at.z-w.opp.pos.z))-w.opp.yaw)));
let w=world('normal');w.step(1.5);
ok('sees someone in front, shoots',w.opp.ai.mem.kind==='seen'&&w.shots.length>0);
// hidden: move them somewhere else behind the wall
w.hidden=true;const last={x:w.opp.ai.mem.x,z:w.opp.ai.mem.z};w.player.pos.set=null;w.player.pos.x=44;w.player.pos.z=40;w.shots.length=0;w.step(1.5);
ok('does not follow a hidden enemy',w.opp.ai.mem.x===last.x&&w.opp.ai.mem.z===last.z);
ok('any shot through the build goes at the last seen spot',w.shots.every(s=>{const k=(last.z-s.from.z)/(s.d.z||1e-9);return Math.abs(s.from.x+s.d.x*k-last.x)<1.5}));
ok('same choices whatever the hidden position',(()=>{const go=x=>{const a=world('hard');let s=1;const R=Math.random;Math.random=()=>(s=(s*16807)%2147483647)/2147483647;
  a.step(1);a.hidden=true;a.player.pos.x=x;a.player.pos.z=44;a.step(2);Math.random=R;return[a.opp.pos.x,a.opp.pos.z,a.opp.yaw,a.opp.wi].join()};return go(4)===go(44)})());
w=world('normal');w.hidden=true;w.opp.hurt=true;w.step(.1);const hit=w.opp.ai.hitAt;w.step(5);
ok('"hurt" is a time, not a flag that stays',w.opp.hurt===false&&w.opp.ai.hitAt===hit&&w.opp.ai.t-hit>BB.HIT);
w=world('normal');w.step(1);w.player.alive=false;w.shots.length=0;const at=[w.opp.ai.t,w.opp.ai.act];w.step(3);
ok('no shooting or searching once they are dead',w.shots.length===0&&w.opp.ai.act==='');
w=world('normal');w.phase='countdown';w.step(1);ok('nothing during the countdown',w.shots.length===0&&w.opp.ai.t===0);
w=world('hard');w.hidden=true;w.step(.1);w.opp.ai.fleeUntil=w.opp.ai.t+BB.FLEE;w.opp.ai.fleeTo={x:46,y:0,z:46};w.opp.ai.fled=2;w.step(BB.FLEE+.2);
ok('a retreat ends with its timer',w.opp.ai.act!=='retreat');
w=world('normal');w.hidden=true;w.player.vel.x=6.6*.7;w.step(1);ok('quiet walker close by is not heard',w.opp.ai.mem.t===0);
w=world('normal');w.hidden=true;w.step(1);ok('no build heard when none was placed',w.opp.ai.mem.t===0);w.opp.heardBuild=true;w.opp.ai.mem.done=true;w.step(.1);ok('a placed build is heard',w.opp.ai.mem.t>0);
// hiding for good: it sweeps and "hears" them, so it arrives
w=world('normal');w.hidden=true;w.player.pos.x=44;w.player.pos.z=44;let near=99;for(let i=0;i<120;i++){w.step(1);near=Math.min(near,Math.hypot(w.opp.pos.x-44,w.opp.pos.z-44))}
ok('finds someone who hides',near<9&&w.opp.ai.n.lull>0);
w=world('normal');w.hidden=true;w.step(.1);w.opp.ai.mem={x:-40,y:0,z:-40,t:w.opp.ai.t,kind:'heard',done:false};w.step(20);
ok('gives up on a spot it cannot reach',w.opp.ai.mem.done||w.opp.ai.mem.x!==-40);
w=world('easy');w.opp.yaw=Math.PI;w.player.pos.x=10;w.player.pos.z=10;w.step(1);ok('does not see behind its back',w.shots.length===0||facing(w,w.player.pos)<.3);
console.log(n-fails+'/'+n+' passed');process.exit(fails?1:0);
