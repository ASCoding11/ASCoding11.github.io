// node tests/bots-check.js
// Loads the pure BOT CHOICES block out of index.html and checks each rule on its own.
const fs=require('fs'),path=require('path');
const src=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const m=src.match(/\/\/ \[BOT CHOICES\n([\s\S]*?)\/\/ BOT CHOICES\]/);
if(!m)throw new Error('BOT CHOICES block not found');
const SB=new Function(m[1]+'return SB')();
let fails=0,n=0;const ok=(name,c)=>{n++;if(!c){fails++;console.log('FAIL',name)}};

// ---- what it notices
const o=x=>Object.assign({d:30,cos:1,clear:true,armed:true,hit:false,shot:false,noise:false},x);
ok('sees an enemy in front',SB.sense(o())==='seen');
ok('not one behind it',SB.sense(o({cos:-1}))===null);
ok('front is 120 degrees wide',SB.sense(o({cos:.55}))==='seen'&&SB.sense(o({cos:.45}))===null);
ok('all round when very close',SB.sense(o({d:5,cos:-1}))==='seen');
ok('not through a wall',SB.sense(o({clear:false}))===null);
ok('70 m with a gun, 12 m without',SB.sense(o({d:71}))===null&&SB.sense(o({armed:false,d:13}))===null&&SB.sense(o({armed:false,d:11}))==='seen');
ok('hears a shot within 60 m',SB.sense(o({clear:false,shot:true,d:59}))==='heard'&&SB.sense(o({clear:false,shot:true,d:61}))===null);
ok('hears running or building within 15 m',SB.sense(o({clear:false,noise:true,d:14}))==='heard'&&SB.sense(o({clear:false,noise:true,d:16}))===null);
ok('feels a hit',SB.sense(o({clear:false,cos:-1,hit:true}))==='felt');

// ---- memory never holds where a hidden enemy is now
const rnd=()=>.9,mem=new Map();
SB.note(mem,'a','seen',{x:10,y:0,z:10},20,0,rnd);
const hidden={get x(){throw new Error('read')},get y(){throw new Error('read')},get z(){throw new Error('read')}};
let threw=false;try{SB.note(mem,'a',null,hidden,50,3,rnd)}catch(e){threw=true}
ok('nothing noticed: its position is not even read',!threw);
ok('the spot stays where it was last seen',mem.get('a').x===10&&mem.get('a').z===10&&mem.get('a').t===0);
const c0=SB.choose({storm:false,hp:100,nerve:45,hit:false,armed:true,foe:null,spot:SB.spot(mem,new Map(),null,0,0),canHeal:false,retreats:0});
ok('it goes to that spot',c0.act==='search'&&c0.spot.x===10&&c0.spot.z===10);
SB.note(mem,'b','heard',{x:40,y:0,z:0},40,0,rnd);
ok('a sound gives a rough spot',mem.get('b').x!==40&&Math.abs(mem.get('b').x-40)<=6&&!mem.get('b').seen);
SB.note(mem,'c','heard',{x:5,y:0,z:0},2,0,rnd);ok('rougher far off than near',Math.abs(mem.get('c').x-5)<Math.abs(mem.get('b').x-40));
SB.note(mem,'a','heard',{x:12,y:0,z:10},5,1,rnd);ok('a fresh sighting beats a sound',mem.get('a').x===10);
SB.forget(mem,7.9);ok('still remembered before 8 s',mem.has('a'));
SB.forget(mem,8.1);ok('forgotten after 8 s',!mem.has('a'));


// ---- picking a target
const t=(id,x)=>Object.assign({id,d:30,weak:false,hitUs:false,crowd:false,through:false},x);
const pick=(l,cur)=>SB.pick(l,cur).id;
ok('nearer',pick([t('a'),t('b',{d:20})])==='b');
ok('the one that hit us',pick([t('a',{d:22}),t('b',{hitUs:true})])==='b');
ok('the visibly weak one',pick([t('a',{d:24}),t('b',{weak:true})])==='b');
ok('keeps its target on a near tie',pick([t('a',{d:27}),t('b')],'b')==='b');
ok('a third bot looks elsewhere',pick([t('a',{d:15,crowd:true}),t('b')])==='b');
ok('but still fights a lone crowded one',pick([t('a',{crowd:true})])==='a');
const sm=new Map([['h',{id:'h',x:5,z:0,seen:false}],['s',{id:'s',x:40,z:0,seen:true}]]);
ok('looks for one it saw before one it heard',SB.spot(sm,new Map(),null,0,0).id==='s');
ok('only goes so far when told to',SB.spot(sm,new Map(),null,0,0,null,.01)===null);
sm.get('s').done=true;ok('gives up a spot once looked at',SB.spot(sm,new Map(),null,0,0).id==='h');

// ---- what to do
const v=x=>Object.assign({storm:false,hp:100,nerve:45,hit:false,armed:true,foe:null,spot:null,unseen:null,canHeal:false,retreats:0,retreating:false},x);
const act=x=>SB.choose(v(x)).act,foe={id:'a',d:30,weak:false},seenSpot={x:1,z:1,seen:true},heard={x:1,z:1,seen:false};
ok('storm first',act({storm:true,foe,hp:10,canHeal:true,hit:true})==='storm');
ok('breaks away when hurt and losing',act({foe,hp:30,canHeal:true,hit:true})==='retreat');
ok('fights on with nothing to heal with',act({foe,hp:30,hit:true})==='fight');
ok('fights on against a weak enemy',act({foe:{id:'a',d:30,weak:true},hp:30,canHeal:true,hit:true})==='fight');
ok('fights on close up',act({foe:{id:'a',d:7,weak:false},hp:30,canHeal:true,hit:true})==='fight');
ok('at most two retreats a fight',act({foe,hp:30,canHeal:true,hit:true,retreats:2})==='fight');
ok('stays away until patched up',act({hp:60,canHeal:true,retreating:true,retreats:1})==='retreat');
ok('then comes back',act({hp:90,canHeal:true,retreating:true,retreats:1,foe})==='fight');
ok('turns on a shooter it cannot see',act({hit:true,unseen:heard})==='threat');
ok('fights who it sees',SB.choose(v({foe})).target==='a');
ok('searches where it last saw them',act({spot:seenSpot,hp:30})==='search');
ok('goes to look at a sound when healthy',act({spot:heard})==='heard');
ok('leaves a sound alone when hurt',act({spot:heard,hp:50})==='go');
ok('or with no gun',act({spot:heard,armed:false})==='go'&&act({spot:seenSpot,armed:false})==='go');
ok('otherwise goes about its business',act({})==='go');

// ---- looking and deciding with a pretend world (botLook and botDecide, taken out of the page too)
const w=src.match(/\/\/ BOT CHOICES\]\n([\s\S]*?)\/\/ Duos, Trios, Box Fights and Creative/);
if(!w)throw new Error('botLook/botDecide not found');
class V3{constructor(x=0,y=0,z=0){this.x=x;this.y=y;this.z=z}clone(){return new V3(this.x,this.y,this.z)}add(o){this.x+=o.x;this.y+=o.y;this.z+=o.z;return this}
  sub(o){this.x-=o.x;this.y-=o.y;this.z-=o.z;return this}length(){return Math.hypot(this.x,this.y,this.z)}divideScalar(k){this.x/=k;this.y/=k;this.z/=k;return this}
  addScaledVector(o,k){this.x+=o.x*k;this.y+=o.y*k;this.z+=o.z*k;return this}distanceTo(o){return Math.hypot(this.x-o.x,this.y-o.y,this.z-o.z)}}
function world(GM,clear,wall){
  const ents=[],bots=new Map(),W={ents,bots,covers:0,clock:1e6};
  const f=new Function('V3','ents','bots','GM','lineClear','raycast','botRetreat','performance','SB',`let player=null,inMatch=true;const sqId=e=>e.id,arr=v=>[v.x,v.y,v.z],clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),mpAt=()=>null,
    HEALS={mk:{hp:1}},canHeal=e=>e.hp<100;${w[1]};return botDecide`);
  const decide=f(V3,ents,bots,GM,()=>W.clear,()=>({t:1,hit:wall?{kind:'piece'}:null}),()=>{W.covers++},{now:()=>W.clock},SB);
  W.clear=clear;W.decide=(b,t)=>{W.clock=1e6+t*1000;return decide(b,t,true,false,()=>true)};
  W.add=(id,x,z,o)=>{const e=Object.assign({id,alive:true,present:true,st:'ground',pos:new V3(x,0,z),vel:new V3(),yaw:0,hp:100,sh:0,inv:[{t:'mk'}],ai:null},o);ents.push(e);if(e.ai)bots.set(id,e);return e};
  W.bot=o=>W.add('b1',0,0,Object.assign({ai:{hurt:0,threat:null,seenT:0,aimErr:.1}},o));return W}
{const W=world('zw',false,true),b=W.bot(),p=W.add('p',0,12,{vel:new V3(6,0,0)});W.decide(b,0);W.decide(b,.4);
  ok('fires through a wall at someone it hears running there',b.ai.target===p);
  p.vel=new V3();p.pos=new V3(9,0,25);W.decide(b,5);ok('but never follows someone it can no longer see or hear',!b.ai.target&&b.ai.mem.get('p').z<20)}
{const W=world('zw',false,true),b=W.bot(),p=W.add('p',0,10,{vel:new V3(4.2,0,0)});W.decide(b,0);ok('someone walking up while aiming is quiet',!b.ai.mem.has('p'));
  p.vel=new V3(6,0,0);W.decide(b,.4);ok('someone at a normal run is heard',b.ai.mem.has('p'))}
{const W=world('br',true),b=W.bot({hp:30}),p=W.add('p',0,-20,{lastBy:'b1',hurtAt:1e6});b.ai.hurt=2;b.ai.threat='p';
  ok('presses someone it has just hit',W.decide(b,.2).act==='fight');ok('but not a minute later',W.decide(b,60).act==='retreat')}
{const W=world('zw',true),b=W.bot(),p=W.add('p',0,-20);W.decide(b,0);p.alive=false;p.st='dead';ok('doesn\'t look for someone who is out',W.decide(b,.4).act==='go'&&!b.ai.mem.size)}
{const W=world('zw',true),b=W.bot({hp:30});W.add('p',0,-20);const a=[];for(let t=0;t<30;t+=.5){b.ai.hurt=2;b.ai.threat='p';a.push(W.decide(b,t).act)}
  ok('shot at the whole time, it backs off twice, 6 s each, then fights',a.filter(x=>x==='retreat').length===24&&a[24]==='fight'&&a[59]==='fight'&&W.covers===2)}

console.log(fails?fails+' of '+n+' failed':'all '+n+' checks passed');process.exit(fails?1:0);
