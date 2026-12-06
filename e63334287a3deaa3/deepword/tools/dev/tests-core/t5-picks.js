// (5) picksFor: with DAILY_POOLS as shipped (empty) the picks equal the ones recorded from the original page
// (picks-before.json, made by record-picks.js from git HEAD) for 120 days; and with a temporary era the seeded
// decks deal every approved prompt once per pass.
const {load,ok,eq,done}=require('./lib'),fs=require('fs'),path=require('path');
const before=JSON.parse(fs.readFileSync(path.join(__dirname,'picks-before.json'),'utf8'));
const g=load({});
eq(g.DAILY_POOLS.length,0,'DAILY_POOLS ships empty');
let same=0;for(const k in before){if(JSON.stringify(g.picksFor(k))===JSON.stringify(before[k]))same++;else console.log('  differs on',k,g.picksFor(k),before[k])}
eq(same,Object.keys(before).length,'picks unchanged for all '+Object.keys(before).length+' recorded days (2026-11-01 to 2027-02-28)');
ok(Object.keys(before).length>=30,'30 days or more');
eq(g.picksFor(20261205),before['20261205'],'a number for the day works like a string');
// the same with the whole bank loaded (the picks must not depend on which files are in)
{const ga=load({bank:['l-fruits','l-animals','l-allanimals','words']});let s=0;for(const k in before)if(JSON.stringify(ga.picksFor(k))===JSON.stringify(before[k]))s++;eq(s,Object.keys(before).length,'unchanged with bank files loaded too')}

// ---- a temporary era
const days=(from,n)=>{const d=new Date(+from.slice(0,4),+from.slice(4,6)-1,+from.slice(6,8)),o=[];for(let i=0;i<n;i++){o.push(String(d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate()));d.setDate(d.getDate()+1)}return o};
const byCat={};for(const p of g.P)(byCat[p.cat]=byCat[p.cat]||[]).push(p.i);
const cats=Object.keys(byCat);eq(cats.length,8,'eight categories');
// six categories get 40 approved prompts; words gets 10 (too few: old pool); sports none
const pool=[];for(const c of cats){const n=c==='words'?10:c==='sports'?0:40;pool.push(...byCat[c].slice(5,5+n))}
pool.push(pool[0],-3,99999,'x'); // a repeat and rubbish are ignored
g.DAILY_POOLS.push(['20261212',pool]);
for(const k of days('20261101',41))eq(g.picksFor(k),before[k],'before the era: unchanged ('+k+')');
const run=days('20261212',200),seen={},seq={};let okShape=true,okPool=true,stable=true;
for(const k of run){
  const pk=g.picksFor(k);if(JSON.stringify(pk)!==JSON.stringify(g.picksFor(k)))stable=false;
  if(pk.length!==8||new Set(pk.map(i=>g.P[i].cat)).size!==8)okShape=false;
  for(const i of pk){const c=g.P[i].cat;(seq[c]=seq[c]||[]).push(i);
    if(c==='words'||c==='sports'){if(g.coreCount(g.P[i])<15)okPool=false}else if(pool.indexOf(i)<0)okPool=false}
}
ok(okShape,'from the era on: eight prompts, one per category, every day');
ok(okPool,'deck categories deal only approved prompts; small categories keep the old pool');
ok(stable,'picksFor is repeatable');
ok(run.some(k=>JSON.stringify(g.picksFor(k))!==JSON.stringify(before[k]||null)),'the era changes the picks');
for(const c of cats){if(c==='words'||c==='sports')continue;const s=seq[c];let passes=true,edge=true;
  for(let a=0;a+40<=s.length;a+=40){if(new Set(s.slice(a,a+40)).size!==40)passes=false;if(a&&s[a]===s[a-1])edge=false}
  ok(passes,c+': each pass of 40 days uses all 40 approved prompts once');ok(edge,c+': a new pass never opens with the card the last closed on');
  ok(JSON.stringify(s.slice(0,40))!==JSON.stringify(s.slice(40,80)),c+': each pass is shuffled anew')}
ok(new Set(seq.words).size>10,'words (10 approved, under 30) draws from its old pool: '+new Set(seq.words).size+' different prompts');
// decks differ between categories and are not in index order
ok(JSON.stringify(seq.geo.slice(0,40))!==JSON.stringify(seq.geo.slice(0,40).slice().sort((a,b)=>a-b)),'a deck is shuffled');
// a later era takes over from its own date and leaves earlier days alone
const first=run.map(k=>g.picksFor(k));
const pool2=[];for(const c of cats)pool2.push(...byCat[c].slice(0,30));
g.DAILY_POOLS.push(['20270301',pool2]);
const cut=run.indexOf('20270301');ok(cut>0,'second era inside the run');
ok(run.slice(0,cut).every((k,i)=>JSON.stringify(g.picksFor(k))===JSON.stringify(first[i])),'a new era does not change days before it');
const after=days('20270301',30).map(k=>g.picksFor(k));
ok(after.every(pk=>pk.length===8&&pk.every(i=>pool2.indexOf(i)>=0)),'second era: all eight from its pools (every category has 30)');
for(const c of cats){const s=after.map(pk=>pk.find(i=>g.P[i].cat===c));ok(new Set(s).size===30,c+': 30 days, 30 different prompts')}
// era order in the array does not matter, and a malformed era is ignored
g.DAILY_POOLS.reverse();g.DAILY_POOLS.push(['soon',[1,2,3]],null,['20270102']);
ok(JSON.stringify(g.picksFor('20270105'))===JSON.stringify(first[run.indexOf('20270105')])&&JSON.stringify(days('20270301',30).map(k=>g.picksFor(k)))===JSON.stringify(after),'eras are found by date; malformed ones are ignored');
g.DAILY_POOLS.length=0;eq(g.picksFor('20270105'),before['20270105'],'emptied again: back to the recorded picks');
done('t5-picks');
