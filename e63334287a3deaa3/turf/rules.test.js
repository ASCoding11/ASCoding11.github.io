// Patch Attack's rules, tested without a browser: node e63334287a3deaa3/turf/rules.test.js [bot matches, default 9] [first seed]
// Runs the rules script out of index.html, then plays whole bot matches checking the map after every ten seconds of play.
const html=require('fs').readFileSync(__dirname+'/index.html','utf8'),code=[...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]).find(c=>c.includes('G.PACore ='));
globalThis.window=globalThis;(0,eval)(code);const P=globalThis.PACore,assert=require('assert');
let pass=0;const T=(n,f)=>{f();pass++;console.log('ok',n)};
const mk=(o={})=>{const S=P.newMatch({seed:5,...o});return S};
const put=(S,id,x,y,h,o={})=>{const b=P.addBody(S,{id,...o});P.spawn(S,b,{x,y});b.h=b.want=h;return b};
const check=S=>{ // invariants
  const c=new Int32Array(64);for(const o of S.grid)if(o&&o!==255)c[o]++;
  for(let i=1;i<64;i++){assert.equal(c[i],S.count[i],'count '+i);}
  const base=P.maskOf(S.shape).grid;for(let k=0;k<base.length;k++)assert((base[k]===255)===(S.grid[k]===255));
  for(let l=1;l<64;l++)if(c[l]&&S.mode!=='team'){ // one piece (teams may keep a big cut-off piece)
    const W=S.W,seen=new Uint8Array(W*W);let k0=S.grid.indexOf(l),st=[k0],n=0;seen[k0]=1;while(st.length){const k=st.pop();n++;for(const d of[-1,1,-W,W])if(S.grid[k+d]===l&&!seen[k+d]){seen[k+d]=1;st.push(k+d)}}
    assert.equal(n,c[l],'one piece '+l+' '+n+'/'+c[l]);
    const b=S.box[l];for(let k=0;k<S.grid.length;k++)if(S.grid[k]===l){const i=k%W,j=k/W|0;assert(i>=b[0]&&i<=b[2]&&j>=b[1]&&j<=b[3],'box')}}
};
const run=(S,b,path)=>{for(const [h,n]of path){b.want=h;for(let i=0;i<n;i++)P.step(S)}};
const E=0,Sx=Math.PI/2,W=Math.PI,Nn=-Math.PI/2;
T('simple loop claims inside',()=>{const S=mk(),a=put(S,'a',0,0,0);const n0=S.count[1];run(S,a,[[E,80],[Sx,60],[W,90],[Nn,60]]);assert(a.alive);assert(!a.out);assert(S.count[1]>n0+250,S.count[1]+' '+n0);assert.equal(P.ownerAt(S,110,60),1);check(S)});
T('ribbon cut knocks out, land goes bare, killer credited',()=>{const S=mk(),a=put(S,'a',0,0,0),b=put(S,'b',150,-200,Sx);for(let i=0;i<100;i++)P.step(S);assert(!a.alive);assert(b.alive);assert.equal(b.kills,1);assert.equal(S.count[1],0);check(S)});
T('own ribbon knocks out',()=>{const S=mk(),a=put(S,'a',0,0,0);run(S,a,[[E,100],[Sx,20],[W,20],[Nn,40]]);assert(!a.alive);assert.equal(S.ev.find(e=>e.k==='ko').why,'self')});
T('tight U-turn is safe',()=>{const S=mk(),a=put(S,'a',0,0,0);run(S,a,[[E,70],[W-.01,90]]);assert(a.alive);check(S)});
T('head-on: both go in the same tick',()=>{const S=mk(),a=put(S,'a',-200,0,0),b=put(S,'b',200,0,W);for(let i=0;i<120;i++)P.step(S);assert(!a.alive&&!b.alive);const k=S.ev.filter(e=>e.k==='ko');assert.equal(k.length,2);assert(a.kills===1&&b.kills===1);check(S)});
T('home in the same tick as the cut counts as home; one tick earlier does not',()=>{for(const early of[0,1]){const S=mk(),a=put(S,'a',0,0,0),b=put(S,'b',300,300,0);a.driven=b.driven=true;
  const way=(...q)=>{let x=a.x,y=a.y;for(const [u,v]of q){const n=Math.ceil(Math.hypot(u-x,v-y)/5);for(let i=1;i<=n;i++){a.q.push([x+(u-x)*i/n,y+(v-y)*i/n,0]);P.step(S)}x=u;y=v}};way([100,0],[100,60],[54,54]);assert(a.out);b.x=80;b.y=-60;b.out=true;b.tr=[80,-70,80,-60];b.tb=[80,-70,80,-60];S.ev.length=0;
  if(early){b.q.push([80,20,0]);P.step(S)}a.q.push([40,30,0]);if(!early)b.q.push([80,20,0]);P.step(S);assert.equal(a.alive,!early);assert.equal(b.kills,early);}});
T('covering all of someone knocks them out',()=>{const S=mk(),a=put(S,'a',0,0,0),b=put(S,'b',260,100,0);S.bodies[1].driven=true;run(S,a,[[E,150],[Sx,85],[W,150],[Nn,90]]);assert(!b.alive);assert.equal(S.ev.find(e=>e.k==='ko').why,'cover');assert.equal(a.kills,1);check(S)});
T('cut-off land goes to the cutter, land stays one piece',()=>{const S=mk(),a=put(S,'a',0,-300,0),b=put(S,'b',0,0,0);
  for(let j=-20;j<20;j++)for(let i=-300;i<300;i+=4)P.give(S,P.cellAt(S,i,j*4),2);P.recount(S);b.driven=true;b.x=-250;b.y=0;
  a.driven=true;a.q.push([0,-300,Sx]);const pts=[];for(let y=-300;y<=120;y+=4)pts.push([30,y,Sx]);for(let x=30;x<=60;x+=4)pts.push([x,120,0]);for(let y=120;y>=-300;y-=4)pts.push([60,y,Nn]);for(let x=60;x>0;x-=4)pts.push([x,-300,W]);
  for(const p of pts){a.q.push(p);P.step(S)}assert(a.alive);assert.equal(P.ownerAt(S,200,0),1);assert.equal(P.ownerAt(S,-200,0),2);check(S)});
T('patch inside another land is not swallowed by a far loop',()=>{const S=mk(),a=put(S,'a',0,0,0);P.disc(S,0,0,300,k=>P.give(S,k,1));const b=put(S,'b',-100,0,0);b.driven=true;a.x=250;a.y=0;run(S,a,[[E,70],[Sx,40],[W,90]]);assert(b.alive);assert.equal(P.ownerAt(S,-100,0),2)});
T('edge: slide round the whole hoop, corners get claimed',()=>{for(const sh of['round','square','ring']){const S=mk({shape:sh}),a=put(S,'a',0,-700,Nn);run(S,a,[[Nn,300],[E,400],[W,700]]);for(let i=0;i<S.grid.length;i++);assert(Math.max(P.edge(sh,a.x,a.y))<=-P.EDGE+.01);if(a.alive)check(S)}});
T('team: base cannot be taken, team-mates pass through',()=>{const S=mk({mode:'team',shape:'round'}),a=put(S,'a',300,-200,Sx,{team:1}),c=P.addBody(S,{id:'c',team:1}),b=P.addBody(S,{id:'b',team:2});P.spawn(S,c);P.spawn(S,b);c.driven=b.driven=true;const n=S.count[2];
  a.driven=true;const bx=S.bases[2].x;P.disc(S,-300,0,350,k=>P.give(S,k,1));P.recount(S);a.x=0;a.y=0;const go=[];for(let x=0;x<=880;x+=5)go.push([x,-160,0]);for(let y=-155;y<=160;y+=5)go.push([880,y,Sx]);for(let x=875;x>=0;x-=5)go.push([x,160,W]);for(const p of go){a.q.push(p);P.step(S)}assert(a.alive);for(let k=0;k<S.lock.length;k++)if(S.lock[k])assert.equal(S.grid[k],S.lock[k]);check(S)});
T('safe for the first seconds: no snip then, a snip after',()=>{
  for(const wait of [60,200]){const S=mk({calm:3});const a=put(S,'a',-300,0,-Math.PI/2),b=put(S,'b',300,0,Math.PI/2);for(let i=0;i<wait;i++){a.want=b.want=i/8;P.step(S)}
    a.out=true;a.tr=[-120,-200,-120,-150,-120,-100,-120,-50,-120,0,-120,50];a.tb=[-120,-200,-120,50];a.x=-120;a.y=60;a.h=a.want=Math.PI/2;b.x=-100;b.y=-100;b.h=b.want=Math.PI;b.out=false;b.tr=[];
    for(let i=0;i<12;i++)P.step(S);assert.equal(a.alive,wait===60)}
});
T('a late start gets a bigger patch when someone is far ahead',()=>{
  const size=(lift,lead)=>{const S=mk({lift}),a=P.addBody(S,{id:'a'}),b=P.addBody(S,{id:'b'});P.spawn(S,a,{x:-250,y:0});for(let i=0,n=S.total*lead;i<S.grid.length&&n>0;i++)if(S.grid[i]===0&&i%S.grid.length<S.grid.length/2){S.grid[i]=a.land;S.count[a.land]++;n--}P.spawn(S,b);return S.count[b.land]};
  const plain=size(false,.3);assert.ok(size(true,0)<plain*1.15);assert.ok(size(true,.3)>plain*1.8)
});
T('each pace goes at its own speed, and a turn ends exactly on its heading',()=>{for(const pace of[0,1]){const S=mk({pace}),Q=P.PACES[pace],a=put(S,'a',-200,0,0);let x=a.x;P.step(S);assert(Math.abs(a.x-x-Q.speed*P.TICK)<1e-9);
  a.want=2;let n=0;while(a.h!==2){P.step(S);assert(++n<60)}assert(n*P.TICK<=2/Q.turn+.25,'turn '+n)}});
T('mild bots leave a person\'s ribbon alone far more often',()=>{const n=mild=>{let k=0;for(let m=0;m<10;m++){const S=P.newMatch({seed:50+m,level:.36,pace:1,mild,calm:0}),a=P.addBody(S,{id:'me'});P.spawn(S,a);a.auto=true;for(let i=0;i<9;i++)P.spawn(S,P.addBody(S,{id:'b'+i,bot:true}));
  for(let i=0;i<3600;i++){a.want=a.out&&a.tr.length>60?Math.atan2(0-a.y,0-a.x)+1:i/90;P.step(S);for(const e of S.ev)if(e.k==='ko'&&e.id==='me'&&e.why==='snip')k++;S.ev.length=0}}return k};const a=n(0),b=n(1);assert(b<a*.75,b+' '+a)});
T('a bot does not run home from a rival while its white ring outlasts the way back, and does once the ring is gone',()=>{const N=60,home=ring=>{let n=0;for(let s=1;s<=N;s++){
  const S=P.newMatch({seed:s,mode:'match',level:.72,calm:5,lift:true}),b=P.addBody(S,{id:'b',bot:true}),a=P.addBody(S,{id:'a'});P.spawn(S,b,{x:0,y:0});P.spawn(S,a,{x:700,y:700});
  for(let i=0;i<900&&!(b.out&&b.br.go==='loop'&&b.tr.length>4&&b.br.i<2);i++){a.x=a.y=700;P.step(S)}
  b.born=S.t-(ring?30:600);a.born=S.t-600;b.br.blind=0;b.br.i=0;a.x=b.x+Math.cos(b.h)*120;a.y=b.y+Math.sin(b.h)*120;   // the rival stands in its way
  let h=0;for(let k=0;k<20;k++){P.step(S);if(b.br.go==='home')h=1}n+=h}return n/N};const on=home(true),off=home(false);assert(on<.1,'ring on '+on);assert(off>.6,'ring gone '+off)});
T('same seed, same match',()=>{const h=()=>{const S=mk({seed:9});for(let i=0;i<8;i++){const b=P.addBody(S,{id:'b'+i,bot:true});P.spawn(S,b)}for(let i=0;i<4000;i++)P.step(S);let q=0;for(const o of S.grid)q=(q*31+o)|0;return q+':'+S.bodies.map(b=>b.x).join()};assert.equal(h(),h())});
// fuzz
const N=+process.argv[2]||9;let ko={},len=0,steps=0,worst=0,tot=0,maxS=[],evs=0;const t0=Date.now();
for(let m=0;m<N;m++){const mode=['endless','match','team'][m%3],S=P.newMatch({seed:100+m+(+process.argv[3]||0),shape:['round','square','ring'][(m/3|0)%3],mode,time:180,level:[.1,.4,.8][m%3],lift:m%2>0,pace:m%4>1?1:0});
 for(let i=0;i<10;i++){const b=P.addBody(S,{id:'b'+i,bot:true});P.spawn(S,b)}
 for(let i=0;i<60*180&&!S.over;i++){const a=process.hrtime.bigint();P.step(S);const d=Number(process.hrtime.bigint()-a)/1e6;tot+=d;steps++;if(d>worst)worst=d;for(const e of S.ev){if(e.k==='ko')ko[mode+' '+e.why]=(ko[mode+' '+e.why]||0)+1;if(e.k==='claim')evs++}S.ev.length=0;if(i%600===599)check(S)}
 maxS.push((P.rank(S)[0].n/S.total*100).toFixed(0))}
console.log(pass,'tests;',N,'matches',Date.now()-t0,'ms',ko,'claims',evs,'avg step ms',(tot/steps).toFixed(4),'worst',worst.toFixed(2),'top share',maxS.join(' '));
