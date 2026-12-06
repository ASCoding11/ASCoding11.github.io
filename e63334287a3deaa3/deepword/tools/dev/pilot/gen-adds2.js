// spellings: hand-written spellings (lists allanimals is made of) of animals that "Name an animal" has, which it refuses
const g=require('/home/user/ASCoding11.github.io/e63334287a3deaa3/deepword/tools/game.js').load({files:['animals']});
const p=g.P[59];const out=[];
for(const e of g.listEntries('allanimals')){
  const x=g.check(p,e.raw);if(!x||!(g.check.how==='exact'||g.check.how==='same'))continue;
  const sp=[];for(const a of e.al.slice(1)){const y=g.check(p,a);if(!y||g.check.how==='fix')sp.push(a+(y?' (read as '+y.raw+')':''))}
  if(sp.length)out.push(x.n+'|'+sp.join('|'));
}
console.log(out.join('\n'));console.error(out.length);
