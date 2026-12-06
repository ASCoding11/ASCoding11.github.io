// check() and suggest() against a list grown to 120,000 answers (240,000 spellings) by a head and three tail chunks.
const {load,ok,eq,done}=require('./lib');
const g=load({bank:['l-animals']}),p=g.P[59],X=g.ctx.DW_EXT;
const syl=['ba','ko','mi','ru','te','sha','lo','ne','vi','du','pra','zo','ghi','fen','tul','mar','ix','ob','cay','wen'];
let seed=7;const rnd=n=>{seed=(seed*1103515245+12345)&0x7fffffff;return seed%n};
const word=()=>{let s='';const k=2+rnd(3);for(let i=0;i<k;i++)s+=syl[rnd(syl.length)];return s};
let uid=0;const uniq=()=>{let v=uid++,s='';for(let i=0;i<4;i++){s+=syl[v%20];v=Math.floor(v/20)}return s}; // 160,000 different words
const chunk=n=>{const a=[];for(let i=0;i<n;i++){const w=uniq()+' '+word();a.push(w+'|'+w.replace(' ','')+'us')}return a.join(';')};
X.index.animals=['l-animals',150000,4];
// the list is put together again after each chunk arrives; each file's text is only parsed once
const steps=[];let t=Date.now();g.entriesOf(p);steps.push(Date.now()-t);
for(const k of [3,2,4]){const c=chunk(40000);t=Date.now();X.more('animals',k,c);g.entriesOf(p);steps.push(Date.now()-t)}
console.log('  rebuilds as the tail arrives (head, +chunk 3, +chunk 2, +chunk 4): '+steps.join(', ')+' ms');
t=Date.now();X.more('animals',4,g.MORE.animals[4]);const n=g.entriesOf(p).length;const tParse=Date.now()-t;
{const names=g.entriesOf(p).map(e=>e.n),c2=g.parseList(g.MORE.animals[2])[0].n,c3=g.parseList(g.MORE.animals[3])[0].n;ok(names.indexOf(c2)<names.indexOf(c3),'chunks are merged in chunk order whatever order they arrived in')}
t=Date.now();const m=g.mapOf(p);const tMap=Date.now()-t;
ok(n>100000&&m.size>200000,n+' answers, '+m.size+' spellings (parse '+tParse+' ms, map '+tMap+' ms)');
ok(g.tailPending('animals')===false,'all chunks in');
t=Date.now();g.check(p,'qqqq zzzzy');const tFirst=Date.now()-t;
const typed=['zebta','blob fish','aardwulf','hamerhead shrak','xqzvkwj','gray heron','chimpansey','flurbadoodle','babababa komi','babababakomius','z','ze','zeb','zebr','zebra'];
t=Date.now();for(let i=0;i<30000;i++)g.check(p,typed[i%typed.length]);const per=(Date.now()-t)/30000;
t=Date.now();g.suggest(p,'bakomiruteshaq');const tSugFirst=Date.now()-t;
t=Date.now();for(let i=0;i<100;i++)g.suggest(p,typed[i%typed.length]);const perSug=(Date.now()-t)/100;
console.log('  '+m.size+' spellings: list parse '+tParse+' ms, spelling map '+tMap+' ms, first failing check '+tFirst+' ms, then '+per.toFixed(4)+' ms a check; first suggest '+tSugFirst+' ms, then '+perSug.toFixed(2)+' ms');
ok(per<0.25,'a keystroke check stays under a quarter of a millisecond ('+per.toFixed(4)+')');
ok(tFirst<1500&&tSugFirst<1500,'the lazy builds stay under 1.5 s on this machine');
eq(g.rankInfo(p,g.entriesOf(p)[n-1],'x').R,90,'a tail answer scores 90');
done('t7-scale');
