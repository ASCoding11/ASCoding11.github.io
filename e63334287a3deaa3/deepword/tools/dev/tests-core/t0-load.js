// (1) The marked region loads in a node vm (global is also window, no DOM), with prompts.js, bank/index.js and a few bank files.
const {load,ok,eq,done}=require('./lib');
const g=load({bank:['l-fruits','l-allanimals','l-animals','words','l-states']});
ok(g.P.length===866,'866 prompts ('+g.P.length+')');
ok(g.P.every((p,i)=>p.i===i&&p.b===i),'P index equals BANK.prompts index');
ok(/^const PREFIX='dw';/.test(g.region),'region starts at const PREFIX');
ok(!/Sound \(Web Audio/.test(g.region),'region stops before Sound');
const fr=g.P[109];
ok(g.entriesOf(fr).length>100,'fruits has its bank answers: '+g.entriesOf(fr).length);
ok(g.check(fr,'Apple')&&g.check.how==='exact','apple exact');
const vals=new Set();
for(const i of [59,92,109,129,198,13]){const p=g.P[i];for(const e of g.entriesOf(p))vals.add(g.rankInfo(p,e).R)}
ok([...vals].every(v=>[10,30,50,70,90,100].indexOf(v)>=0),'R is one of the six values: '+[...vals].sort((a,b)=>a-b));
// no bank file at all
const g0=load({});const v0=new Set();
for(const p of g0.P)for(const e of g0.entriesOf(p))v0.add(g0.rarityOf(p,e));
ok([...v0].every(v=>[10,30,50,70,90].indexOf(v)>=0),'no bank: R in the five values: '+[...v0].sort((a,b)=>a-b));
// the whole bank
const t=Date.now(),ga=load({bank:'all'});let n=0,bad=0;
for(const p of ga.P)for(const e of ga.entriesOf(p)){n++;const R=ga.rarityOf(p,e);if([10,30,50,70,90,100].indexOf(R)<0)bad++}
ok(!bad,'whole bank: every R one of six ('+n+' prompt-answers, '+(Date.now()-t)+' ms)');
done('t0-load');
