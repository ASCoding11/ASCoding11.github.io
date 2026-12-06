// (3) Scoring with injected DW_EXT.rank payloads on real lists: the R table of SPEC section 1, the alias-through-filter
// rule, lures, gems and the Seafloor find, the uncurated fallback and its weight caps, the @words rule, and the
// data format of section 3 (rank a/d/n, more, short fame).
const {load,ok,eq,done}=require('./lib');
const SIX=[10,30,50,70,90,100];

// ---------- A. list "fruits": prompt 109 "Name a fruit" (no filter), 129 "Name a tropical fruit" (filter)
{
const g=load({bank:['l-fruits']}),P=g.P,fr=P[109],tr=P[129];
const R=(p,n,seed)=>{const e=g.check(p,n);return e?g.rankInfo(p,e,seed):null};
// uncurated first: the fallback
eq(g.said(fr).slice(0,4).map(e=>R(fr,e.n,'').R),[10,10,10,30],'fallback: places 1-3 score 10, place 4 scores 30');ok(g.said(fr).slice(0,4).every(e=>e.w===5),'fallback: the four weight-5 fruits lead');
ok(g.said(fr).every(e=>e.core),'fallback: said holds hand-written answers only');
const sf=g.said(fr);ok(sf.every((e,i)=>!i||sf[i-1].w>e.w||(sf[i-1].w===e.w&&(sf[i-1].fm>=e.fm))),'fallback: said ordered by weight then fame');
eq(R(fr,'marang').R,90,'fallback: a data-only answer is 90');
ok(g.gemPool(fr).length===0,'fallback: no gems');
for(const e of g.entriesOf(fr)){const i=g.rankInfo(fr,e,'20261212');if(e.core){const cap=[90,90,90,70,50,30][e.w];if(i.R>cap)ok(false,'fallback cap broken for '+e.n+' w'+e.w+' R'+i.R)}if(i.gem||i.lure)ok(false,'fallback: gem or lure on '+e.n)}
ok(true,'fallback caps hold on fruits');
// lures and gems without said lines do nothing (still the fallback)
const R0=R(fr,'apple','x').R;
g.ctx.DW_EXT.rank('fruits',{v:1,l:'apple;durian',g:'medlar;feijoa'});
eq(R(fr,'apple','x').R,R0,'rank data without said lines: still the fallback');
ok(!R(fr,'durian','x').lure&&g.gemPool(fr).length===0,'rank data without said lines: no lures, no gems');

// curated
const S='apple;banana;orange;strawberry;grape;watermelon;pineapple;mango;pear;peach;cherry;blueberry;raspberry;lemon;lime;kiwi;plum;apricot;grapefruit;melon;honeydew;coconut;papaya;pomegranate;fig;date;blackberry;cranberry;nectarine;tangerine;clementine;mandarin;passion fruit;dragon fruit;lychee';
const before=g.entriesOf(fr).length;
g.ctx.DW_EXT.rank('fruits',{v:1,s:S,l:'durian;tomato;kiwi',g:'medlar;feijoa;cloudberry;sloe;lychee;durian;not a fruit at all',
  a:'Zzyzx Berry|caviar zz lime;apple|appel fruit;Blood Orange Of Testing;plantains|cooking banana zz',d:'apples;banana;watermelon|water melon;nosuchthing',
  n:{'dragon fruit':'Pitaya (dragon fruit)','guava':'Guava'},
  p:{'129':{s:'mango;pineapple;banana;coconut',l:'acai',g:'cherimoya;soursop;mango'}}});
ok(g.P[109].ent===null,'rank() cleared the prompt caches');
const tab=[['apple',10,1],['banana',10,2],['orange',10,3],['strawberry',30,4],['peach',30,10],['cherry',50,11],['tangerine',50,30],['clementine',70,31],['lychee',70,35],['quince',90,0],['marang',90,0]];
for(const [n,r,pos] of tab){const i=R(fr,n,'');eq([i.R,i.pos,i.lure,i.gem],[r,pos,false,false],'table: '+n)}
// lures
eq([R(fr,'durian','').R,R(fr,'durian','').lure],[30,true],'lure not in said: 30, flagged');
eq([R(fr,'tomato','').R,R(fr,'tomato','').lure],[30,true],'lure not in said (tomato)');
eq([R(fr,'kiwi','').R,R(fr,'kiwi','').lure,R(fr,'kiwi','').pos],[50,false,16],'a lure that is in said scores by position, not flagged');
ok(g.said(fr).every(e=>e.n!=='durian'&&e.n!=='tomato'),'a lure never takes a said position');
// gems
eq(g.gemPool(fr).map(e=>e.n),['medlar','feijoa','cloudberry','sloe'],'gem pool: only gems that would score 90 (lychee is said, durian is a lure)');
const finds=new Set();
for(const seed of ['20261212','20261213','20261214','20261215','20261216','20261217','20261218','pabc','pxyz','p123']){
  const f=g.seafloorFind(fr,seed);finds.add(f.n);
  eq(f.n,g.gemPool(fr)[g.strHash(seed+':109')%4].n,'find = pool[strHash(seed:index) % size] for '+seed);
  const hundred=g.entriesOf(fr).filter(e=>g.rankInfo(fr,e,seed).R===100);
  eq(hundred.map(e=>e.n),[f.n],'exactly one answer scores 100 with seed '+seed);
  for(const e of g.gemPool(fr))eq(g.rankInfo(fr,e,seed).R,e===f?100:90,'pool member '+e.n+' with '+seed);
  ok(g.rankInfo(fr,f,seed).gem===true,'gem flag on the find');
}
ok(finds.size>=3,'the Seafloor find changes with the seed ('+[...finds].join(', ')+')');
ok(g.entriesOf(fr).every(e=>g.rankInfo(fr,e,'').R<100)&&g.seafloorFind(fr,'')===null,'no seed: nothing scores 100');
// the module-level dive seed (what startDive sets) is used when no seed is passed
g.setSeed('20261212');const f1=g.seafloorFind(fr);eq(g.rarityOf(fr,f1),100,'rarityOf(p,e) with no seed uses the dive seed');eq(g.score(fr,f1),100,'score follows');
g.setSeed('');eq(g.rarityOf(fr,f1),90,'dive seed cleared: 90');
// adds, drops, shown names
let e=g.check(fr,'zzyzx berry');ok(e&&e.raw==='Zzyzx Berry'&&e.fm===-1&&!e.core,'add: new answer, shown name, no fame');
eq(g.rankInfo(fr,e,'').R,90,'add not on a said list: 90');
ok(g.check(fr,'Caviar ZZ Lime')===e,'add: its spelling counts');
ok(g.check(fr,'cooking banana zz')&&g.check(fr,'cooking banana zz').n==='plantain'&&!g.byN(fr).has('plantains'),'add whose first field is another spelling of an answer: adds to that answer');
ok(g.check(fr,'appel fruit')&&g.check(fr,'appel fruit').n==='apple'&&g.check.how==='exact','add onto an existing answer only adds a spelling');
ok(g.check(fr,'blood orange of testing'),'add with no spellings');
ok(g.entriesOf(fr).indexOf(g.check(fr,'zzyzx berry'))>g.entriesOf(fr).findIndex(x=>x.n==='marang'),'adds go after everything');
ok(!g.byN(fr).has('apples'),'drop: data-only answer gone');
e=g.check(fr,'apples');ok(e&&e.n==='apple'&&g.check.how==='same','after the drop "apples" reads as apple (a stray plural)');
ok(g.byN(fr).has('banana'),'drop of a hand-written answer is ignored');
ok(g.mapOf(fr).get('water melon')===undefined&&g.byN(fr).get('watermelon').al.indexOf('watermellon')>0,'drop of one spelling');
ok(g.check(fr,'water melon')&&g.check(fr,'water melon').n==='watermelon'&&g.check.how==='same','…which still counts through level A (spaces)');
e=g.check(fr,'dragon fruit');ok(e.raw==='Pitaya (dragon fruit)'&&g.check(fr,'pitaya dragon fruit')===e&&e.n==='dragon fruit','shown name: raw changes, the answer keeps its first spelling, the shown name counts');
eq(g.entriesOf(fr).length,before-1+2,'count: one drop, two adds');
// the filtered prompt: own said lines first, then the list's that pass the filter
eq(g.said(tr).map(x=>x.n),['mango','pineapple','banana','coconut','kiwi','papaya','passion fruit','dragon fruit','lychee'],'prompt 129: said = own lines, then the list lines that pass');
eq([R(tr,'mango','').R,R(tr,'coconut','').R,R(tr,'lychee','').R,R(tr,'guava','').R],[10,30,30,90],'prompt 129: R by its own positions');
eq([R(tr,'acai','').R,R(tr,'acai','').lure],[30,true],'prompt-level lure');
eq([R(tr,'durian','').R,R(tr,'durian','').lure],[30,true],'list-level lure applies in the prompt');
eq(g.gemPool(tr).map(x=>x.n),['cherimoya','soursop'],'prompt 129: its own gem lines (mango is said, so not a gem)');
ok(g.entriesOf(tr).every(x=>SIX.indexOf(g.rankInfo(tr,x,'20261212').R)>=0),'six values');
// a later add() must not wipe the rank data
g.ctx.DW_EXT.add('fruits',g.EXT.fruits.a,g.EXT.fruits.f);
eq(R(fr,'strawberry','').R,30,'rank data survives a later add()');
}

// ---------- B. list "allanimals", prompt 92 "Name an animal that starts with H" (filter ^h)
{
const g=load({bank:['l-allanimals']}),p=g.P[92];
const R=(n,seed)=>{const e=g.check(p,n);return e?g.rankInfo(p,e,seed==null?'':seed):null};
// fallback: an answer that only passes through another spelling takes no said position
ok(g.said(p).every(e=>/^h/.test(e.n)),'fallback: said holds only answers whose first spelling passes the filter');
let i=R('hairy rhinoceros');ok(i.pos===0&&i.via==='hairy rhinoceros','fallback: rhino passes through "hairy rhinoceros" (pos 0, via)');
ok(i.R<=70,'fallback: alias-only hand-written answer is 70 at most (got '+i.R+')');
const LS='dog;cat;horse;lion;elephant;tiger;hippo;rhino;bee;hamster;giraffe;hedgehog;hyena;porcupine;hawk;heron;hare;hen;human';
g.ctx.DW_EXT.rank('allanimals',{v:1,s:LS,l:'honey badger;hummingbird',g:'hoopoe;hagfish;hartebeest;okapi;hawk',p:{}});
eq(g.said(p).slice(0,10).map(e=>e.n),['horse','hippo','hamster','hedgehog','hyena','hawk','heron','hare','hen','human'],'list said lines keep their order through the filter (first spellings only)');
ok(g.said(p).length>10&&g.said(p).slice(10).every(e=>e.core&&e.w>=3&&/^h/.test(e.n)),'A1: after the curated lines, the hand-written answers of weight 3-5 nobody ranked');{const a=g.said(p).slice(10);ok(a.every((e,j)=>!j||a[j-1].w>=e.w),'A1: the top-up is by weight')}
eq([R('horse').R,R('hippo').R,R('hamster').R,R('hedgehog').R,R('human').R],[10,10,10,30,30],'R by position after the filter');
i=R('hairy rhinoceros');eq([i.R,i.pos,i.via],[70,0,'hairy rhinoceros'],'on the list said list, passes only through another spelling: 70');
i=R('honeybee');eq([i.R,i.pos,i.via],[70,0,'honeybee'],'bee through "honeybee": 70');
i=R('hedgehog fish');eq([i.R,i.pos,i.via],[70,0,'hedgehog fish'],'porcupine through "hedgehog fish": 70');
i=R('harbor porpoise');eq([i.R,i.pos,i.via],[70,0,'harbor porpoise'],'A1: a hand-written answer nobody ranked, passing only through another spelling: 70');
{const e=g.said(p)[10];g.ctx.DW_EXT.rank('allanimals',{v:1,s:LS,l:'honey badger;hummingbird',g:'hoopoe;hagfish;hartebeest;okapi;hawk',x:e.n+';porpoise',p:{}});eq([R(e.n).R,R(e.n).pos],[90,0],'A1: a hand-written answer under [deep] (x) is off the said list and scores 90');eq(R('harbor porpoise').R,90,'A1: [deep] answer through another spelling: 90');g.ctx.DW_EXT.rank('allanimals',{v:1,s:LS,l:'honey badger;hummingbird',g:'hoopoe;hagfish;hartebeest;okapi;hawk',p:{}})}
i=R('honey badger');eq([i.R,i.lure],[30,true],'lure in a filtered prompt');
i=R('hummingbird');eq([i.R,i.lure],[30,true],'second lure');
const pool=g.gemPool(p).map(e=>e.n);ok(pool.indexOf('okapi')<0&&pool.indexOf('hawk')<0&&pool.length>=2,'list gems: first spelling must pass the filter and score 90 here ('+pool+')');
// the prompt's own section: a said line can name the spelling to show ("rhino|hairy rhinoceros"), and beats the list
g.ctx.DW_EXT.rank('allanimals',{v:1,s:LS,l:'honey badger;hummingbird',g:'hoopoe;hagfish;hartebeest',p:{'92':{s:'horse;hippo;rhino|hairy rhinoceros;honey badger;zzz not an animal;hamster',g:'hagfish;hoopoe'}}});
eq(g.said(p).map(e=>e.n).slice(0,7),['horse','hippo','rhino','honey badger','hamster','hedgehog','hyena'],'own lines first (unknown ones skipped), then the list');
i=R('hairy rhinoceros');eq([i.R,i.pos,i.via],[10,3,'hairy rhinoceros'],'own said line with a spelling: scores by position');
eq(g.check(p,'hairy rhinoceros').raw,'hairy rhinoceros','…and is shown under that spelling');
i=R('honey badger');eq([i.R,i.pos,i.lure],[30,4,false],'a lure named in the prompt said lines scores by position');
eq(g.gemPool(p).map(e=>e.n),['hagfish','hoopoe'],'own gem lines replace the list gems, in their order');
eq(R(g.seafloorFind(p,'20261225').n,'20261225').R,100,'the find scores 100');
ok(g.seafloorFind(p,'20261225').n===g.gemPool(p)[g.strHash('20261225:92')%2].n,'find formula with the prompt index');
// a Brawl prompt on the same list has no section of its own and no index
const bp=g.makePrompt({q:'An animal starting with H',L:'allanimals',f:'^h'});
eq(g.said(bp).map(e=>e.n).slice(0,4),['horse','hippo','hamster','hedgehog'],'a made prompt (the Brawl) uses the list lines only');
ok(g.entriesOf(p).every(x=>SIX.indexOf(g.rankInfo(p,x,'20261225').R)>=0),'six values');
// known(): R 70 or less, never the gems
const kn=new Set([...g.known(p).values()].map(e=>e.n));
ok(kn.has('horse')&&kn.has('rhino')&&kn.has('bee')&&kn.has('hummingbird')&&!kn.has('hagfish')&&!kn.has('hoopoe')&&!kn.has('harvester'),'known = said answers, alias-70s and lures; no Abyss answer, no gem');
ok([...g.known(p)].every(([a,e])=>g.rankInfo(p,e,'').R<=70),'everything known scores 70 or less');
}

// ---------- C. fallback weight caps on a list with many weight-5 answers (prompt 424, nationalities: 15 of weight 5)
{
const g=load({bank:['l-nationalities']}),p=g.P[424];
const five=g.entriesOf(p).filter(e=>e.core&&e.w===5),four=g.entriesOf(p).filter(e=>e.core&&e.w===4);
ok(five.length>12,'15 weight-5 answers');
const rs=five.map(e=>g.rankInfo(p,e,'s').R).sort((a,b)=>a-b);
eq(rs,[10,10,10].concat(Array(five.length-3).fill(30)),'weight 5: three at 10, the rest capped at 30 (positions 11+ would be 50)');
ok(four.every(e=>g.rankInfo(p,e,'s').R<=50)&&four.some(e=>g.rankInfo(p,e,'s').pos>30),'weight 4: capped at 50 even past position 30');
// ties (SPEC: wherever fame orders anything, equal fame shares the best place): the fallback's places
{const q=g.said(p),pos=q.map(e=>g.rankInfo(p,e,'').pos),fm=e=>e.fm>=0?e.fm:-1,same=(x,y)=>x.w===y.w&&fm(x)===fm(y);
ok(q.every((e,i)=>!i?pos[0]===1:same(e,q[i-1])?pos[i]===pos[i-1]:pos[i]===i+1),'fallback: equal weight and fame share the best place, the next one counts on');
ok(q.some((e,i)=>i&&same(e,q[i-1])),'fallback: the list has at least one tie to prove it ('+q.filter((e,i)=>i&&same(e,q[i-1])).length+')')}
ok(g.entriesOf(p).filter(e=>e.core&&e.w===3).every(e=>g.rankInfo(p,e,'s').R<=70),'weight 3: 70 at most');
ok(g.entriesOf(p).filter(e=>e.core&&e.w<=2).every(e=>g.rankInfo(p,e,'s').R===70||g.rankInfo(p,e,'s').pos<=30),'weights 2 and 1: by position (70 past 30)');
ok(g.entriesOf(p).filter(e=>!e.core).every(e=>g.rankInfo(p,e,'s').R===90),'data-only: 90');
// the same prompt with no bank file
const g0=load({}),p0=g0.P[424];
ok(g0.entriesOf(p0).every(e=>[10,30,50,70].indexOf(g0.rankInfo(p0,e,'s').R)>=0),'no bank file: hand-written answers score 10 to 70');
}

// ---------- D. '@words' prompts
{
const g=load({bank:['words']});
const spec=p=>{ // straight from SPEC section 1, written a second time
  const ents=g.entriesOf(p),abs=e=>e.core?{5:10,4:30,3:50,2:70,1:90}[e.w]:(e.fm>=1035?70:90),fm=e=>e.fm>=0?e.fm:-1,out=new Map();
  for(const e of ents){let better=0;for(const x of ents)if(abs(x)<abs(e)||(abs(x)===abs(e)&&fm(x)>fm(e)))better++;const pos=better+1,pb=pos<=3?10:pos<=10?30:pos<=30?50:90;out.set(e.n,Math.min(abs(e),pb))}
  return out;
};
for(const idx of [151,156,160]){const p=g.P[idx],want=spec(p);let bad=0;
  for(const e of g.entriesOf(p))if(g.rankInfo(p,e,'20261212').R!==want.get(e.n)){bad++;if(bad<4)console.log('  ',p.q,e.n,g.rankInfo(p,e,'').R,want.get(e.n))}
  ok(!bad,'@words prompt '+idx+' matches the rule for all '+g.entriesOf(p).length+' words')}
const p=g.P[156],E=n=>g.byN(p).get(n);
const t5=g.entriesOf(p).filter(e=>e.core&&e.w===5),ext=g.entriesOf(p).filter(e=>!e.core);
ok(t5.length&&t5.every(e=>g.rankInfo(p,e,'').R===10),'tier 5 words score 10');
ok(g.entriesOf(p).filter(e=>e.core&&e.w===4).every(e=>g.rankInfo(p,e,'').R<=30),'tier 4: 30 at most');
ok(g.entriesOf(p).filter(e=>e.core&&e.w===1).every(e=>g.rankInfo(p,e,'').R<=90),'tier 1: 90 at most');
ok(ext.length>10&&ext.every(e=>{const r=g.rankInfo(p,e,'').R;return e.fm>=1035?r<=70:(r===90||g.rankInfo(p,e,'').pos>0)}),'bank-only words: 70 when familiar, else 90 (unless a top place lowers it)');
ok(ext.some(e=>e.fm>=1035)&&ext.some(e=>e.fm<1035),'both kinds exist in the sample');
// ties share the best place
const q=g.said(p);const pos=q.map(e=>g.rankInfo(p,e,'').pos);
ok(pos.every((v,i)=>!i||v>=pos[i-1])&&pos.every(v=>v>=1&&v<=30),'@words said: places 1 to 30 in order ('+q.length+' words)');
ok(q.every((e,i)=>!i||pos[i]===pos[i-1]||pos[i]===i+1),'equal tier and fame share the best place');
// no lures; gems only from the prompt's own section
const deep=g.entriesOf(p).filter(e=>g.rankInfo(p,e,'').R===90).slice(0,3).map(e=>e.n),shallow=t5[0].n;
g.ctx.DW_EXT.rank('@words',{v:1,s:'zzzz',l:deep[0],g:deep[1],p:{'156':{g:deep[1]+';'+deep[2]+';'+shallow}}});
eq(g.rankInfo(p,E(deep[0]),'').R,90,'@words: no lures');
eq(g.gemPool(p).map(e=>e.n),[deep[1],deep[2]],'@words: gems from the prompt file only, and only 90s');
eq(g.gemPool(g.P[151]).length,0,'@words: a prompt without its own gems has none (list gems ignored)');
const want=spec(p);let bad=0;for(const e of g.entriesOf(p)){const r=g.rankInfo(p,e,'').R;if(r!==want.get(e.n))bad++}
ok(!bad,'@words: said lines in the rank data change nothing');
// no bank file: by tier alone
const g0=load({}),p0=g0.P[156];
ok(g0.entriesOf(p0).every(e=>[10,30,50,70,90].indexOf(g0.rankInfo(p0,e,'x').R)>=0)&&g0.entriesOf(p0).filter(e=>e.w===5).every(e=>g0.rankInfo(p0,e,'x').R===10),'@words with no bank file: by tier');
}

// ---------- E. the file format: short fame, more(), guards
{
const g=load({}),fr=g.P[109],X=g.ctx.DW_EXT;
ok(typeof X.add==='function'&&typeof X.rank==='function'&&typeof X.more==='function','DW_EXT.add, rank and more exist');
X.add('fruits','apple|appel;zzfruit one|zz1;zzfruit two','zz');
let e=g.byN(fr).get('apple');ok(e.fm===1295&&e.core&&e.w===5&&e.al.indexOf('appel')>0,'head: hand-written answer keeps its weight, gets fame and the new spelling');
ok(g.byN(fr).get('zzfruit one').fm===-1&&g.byN(fr).get('zzfruit two').fm===-1,'fame shorter than the answers: no fame past its end');
X.more('fruits',2,'zzfruit three|zz3;apple|eppel;zzfruit one|zzone');
X.more('fruits',3,'zzfruit four');
ok(g.check(fr,'zz3')&&g.check(fr,'zz3').n==='zzfruit three'&&g.check(fr,'zz3').fm===-1,'more: new answer, no fame');
ok(g.check(fr,'eppel').n==='apple'&&g.check(fr,'zzone').n==='zzfruit one','more: an answer already there only gets spellings');
const names=g.entriesOf(fr).map(x=>x.n);ok(names.indexOf('zzfruit two')<names.indexOf('zzfruit three')&&names.indexOf('zzfruit three')<names.indexOf('zzfruit four'),'more: after the head, chunks in order');
eq(g.rankInfo(fr,g.check(fr,'zzfruit four'),'s').R,90,'tail answer: 90');
// bad calls are ignored
X.add('fruits',5,'');X.rank('fruits',null);X.rank(5,{});X.more('fruits',1,'x');X.more('fruits','b','x');X.more('fruits',4,7);
ok(g.check(fr,'zzfruit four')&&!g.MORE.fruits[1]&&!g.MORE.fruits[4],'bad calls change nothing');
// tailPending follows the index's chunk count
X.index.fruits=['l-fruits',194,3];ok(g.tailPending('fruits')===false,'every chunk in: nothing pending');
X.index.fruits=['l-fruits',194,4];ok(g.tailPending('fruits')===true,'a chunk missing: pending');
X.more('fruits',4,'zzfruit five');ok(g.tailPending('fruits')===false&&g.check(fr,'zzfruit five'),'last chunk in');
ok(g.tailPending('animals')===false,'head not in: not pending');
// @words with a tail and adds
const gw=load({bank:['words']}),wp=gw.P[156],n0=gw.entriesOf(wp).length;
gw.ctx.DW_EXT.more('@words',2,'hzzzz;house;hqqqq');gw.ctx.DW_EXT.rank('@words',{a:'hwwww',d:'hzzzz;house'});
ok(gw.entriesOf(wp).length===n0+2&&gw.check(wp,'hqqqq')&&gw.check(wp,'hwwww')&&!gw.check(wp,'hzzzz')&&gw.check(wp,'house'),'@words: tail words, an add, a drop (never a hand-written word)');
eq(gw.rankInfo(wp,gw.check(wp,'hqqqq'),'').R,90,'@words tail word, no fame: 90');
}
done('t3-scoring');
