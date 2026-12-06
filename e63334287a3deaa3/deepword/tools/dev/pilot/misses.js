// node misses.js [bankdir]   which blind-probe answers the pilot lists still refuse
const g=require('/home/user/ASCoding11.github.io/e63334287a3deaa3/deepword/tools/game.js').load({bank:process.argv[2]||undefined,files:['animals','allanimals','fruits','melts','states']});
const ms=require('/tmp/claude-0/s/899252238317/scratchpad/probe-misses.json');
for(const k of ['fruits','states','melts','animals','allanimals']){
  for(const m of ms[k]||[]){const p=g.P[m.i],e=g.check(p,m.a);const s=e?null:g.suggest(p,m.a);
    console.log((e?'ok   ':'MISS ')+k.padEnd(11)+String(m.i).padEnd(4)+m.a.padEnd(30)+(m.k||'').padEnd(34)+(e?e.raw+' ('+g.check.how+', R '+g.rankInfo(p,e,'').R+')':(s&&s.length?'button: '+s.map(x=>x.raw).join(', '):'')))}
}
