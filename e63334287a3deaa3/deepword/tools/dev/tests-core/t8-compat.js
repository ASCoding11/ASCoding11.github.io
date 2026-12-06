// What must not have changed: with today's bank files (no rank data, no tails) every list holds exactly the same
// answers, spellings, weights, names and fame as the original page gave; the same for every prompt's accepted
// answers; and pointsFor, tierOf, depthOf, SQ, norm, safeRe and coreCount answer as before.
const {load,ok,eq,done}=require('./lib'),path=require('path');
const o=load({html:path.join(__dirname,'orig-index.html'),bank:'all'}),g=load({bank:'all'});
const key=e=>e.n+'\u0001'+e.al.join('|')+'\u0001'+e.w+'\u0001'+e.raw+'\u0001'+(e.fm===undefined?'u':e.fm)+'\u0001'+(e.core?1:0);
let lists=0,bad=0,answers=0;
for(const L of new Set(g.P.map(p=>p.L))){lists++;const a=o.fullEntries(L),b=g.fullEntries(L);answers+=b.length;
  if(a.length!==b.length){bad++;console.log('  length differs',L,a.length,b.length);continue}
  for(let i=0;i<a.length;i++)if(key(a[i])!==key(b[i])){bad++;console.log('  differs',L,i,key(a[i]),key(b[i]));break}}
eq(bad,0,'fullEntries is the same for all '+lists+' lists ('+answers+' answers)');
let pb=0;for(let i=0;i<g.P.length;i++){const a=o.entriesOf(o.P[i]),b=g.entriesOf(g.P[i]);if(a.length!==b.length||a.some((e,j)=>key(e)!==key(b[j])))pb++;if(o.coreCount(o.P[i])!==g.coreCount(g.P[i]))pb++;
  const ma=o.mapOf(o.P[i]),mb=g.mapOf(g.P[i]);if(ma.size!==mb.size)pb++}
eq(pb,0,'entriesOf, coreCount and mapOf are the same for all '+g.P.length+' prompts');
eq(g.P.map(p=>[p.i,p.cat,p.q,p.L,p.f,p.words]),o.P.map(p=>[p.i,p.cat,p.q,p.L,p.f,p.words]),'the prompt table is the same');
for(const R of [0,5,10,24,25,30,49,50,69,70,89,90,99,100])eq([g.pointsFor(R),g.tierOf(R).n,g.SQ(R,R),g.SQ(R),g.SQ(0,R)],[o.pointsFor(R),o.tierOf(R).n,o.SQ(R,R),o.SQ(R),o.SQ(0,R)],'pointsFor/tierOf/SQ at '+R);
eq(JSON.stringify(g.TIERS),JSON.stringify(o.TIERS===undefined?g.TIERS:o.TIERS),'TIERS untouched');
for(const pts of [0,10,100,729,730,800])eq(g.depthOf(pts),o.depthOf(pts),'depthOf '+pts);
for(const s of ['The Beatles','Côte d’Ivoire','AT&T','  rock-n-roll ','Hochstetter\'s Frog','ÉLÉPHANT','the','The The',null,42])eq(g.norm(s),o.norm(s),'norm '+s);
for(const f of ['^h','^(a|b)$','^.{5}$','(?=x)','a{2,}','[a-c]+','','^b....$'])eq(String(g.safeRe(f)),String(o.safeRe(f)),'safeRe '+f);
// exact spellings count exactly as before, on every prompt (a sample of spellings of each)
let ex=0,exBad=0;for(let i=0;i<g.P.length;i++){const m=g.mapOf(g.P[i]);let c=0;for(const [a,e] of m){if(c++%97)continue;ex++;const x=g.check(g.P[i],a),y=o.check(o.P[i],a);if(!x||!y||x.n!==y.n||g.check.how!=='exact')exBad++}}
eq(exBad,0,'exact spellings resolve to the same answers as before ('+ex+' sampled)');
// what the old page accepted through a plural or a generic word still counts; except, on purpose (SPEC 2): an -es
// plural of a word that does not take one ("tuscaloosaes", "egyptes") and the plural of a two-letter spelling ("gas"
// is not GA, Georgia)
const ES=/(?:[sxzo]|ch|sh)$/;
let pl=0,plBad=0;for(let i=0;i<g.P.length;i+=3){const p=g.P[i];if(p.words)continue;let c=0;for(const e of g.entriesOf(p)){if(c++%53)continue;for(const t of [e.n.length>2?e.n+'s':'',ES.test(e.n)?e.n+'es':'','mount '+e.n,e.n+' cheese'].filter(Boolean)){const y=o.check(o.P[i],t);if(!y)continue;pl++;const x=g.check(p,t);if(!x||x.n!==y.n){plBad++;if(plBad<5)console.log('  ',p.q,t,y.n,x&&x.n)}}}}
eq(plBad,0,'answers the old check took through a plural or a generic word still count ('+pl+' tried)');
done('t8-compat');
