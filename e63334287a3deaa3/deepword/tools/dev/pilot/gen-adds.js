// node gen-adds.js   -> the [add] lines that give the list "animals" every hand-written animal the letter prompts
// (list "allanimals") take and "Name an animal" refuses. Uses prompts.js spellings only (no data aliases).
const g=require('/home/user/ASCoding11.github.io/e63334287a3deaa3/deepword/tools/game.js').load({files:['animals']});
const map=new Map();for(const e of g.all('animals'))for(const a of e.al)if(!map.has(a))map.set(a,e);
const p=g.P[59];
const cap=s=>s.replace(/(^|[\s-])([a-z])/g,(m,a,b)=>a+b.toUpperCase());
const out=[],skipped=[];
for(const e of g.listEntries('allanimals')){
  const x=g.check(p,e.raw);
  if(x&&(g.check.how==='exact'||g.check.how==='same'))continue;
  const sp=[];
  for(const a of e.al.slice(1)){
    if(map.has(a)){skipped.push(e.raw+': "'+a+'" is '+map.get(a).raw);continue}
    const y=g.check(p,a);if(y&&g.check.how==='same'){skipped.push(e.raw+': "'+a+'" reads as '+y.raw);continue}
    sp.push(a);
  }
  out.push([cap(e.raw)].concat(sp).join('|')+'\t'+e.w+(x?'\t(was read as '+x.raw+')':''));
}
console.log(out.join('\n'));console.error(out.length+' adds; skipped spellings: '+skipped.length+'\n'+skipped.join('\n'));
