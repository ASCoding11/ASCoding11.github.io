// Experimental (read-only): run Deepword's answer+scoring code (index.html lines A..B) in a node vm.
const fs=require('fs'),path=require('path'),vm=require('vm');
const DIR='/tmp/claude-0/s/899252238317/scratchpad/orig/e63334287a3deaa3/deepword';
const html=fs.readFileSync(path.join(DIR,'index.html'),'utf8').split('\n');
const cut=(a,b)=>html.slice(a-1,b).join('\n');
const c={};c.window=c;c.console=console;
c.document={createElement(){return{}},head:{appendChild(){}}};
c.setTimeout=()=>0;c.clearTimeout=()=>{};
vm.createContext(c);
vm.runInContext(fs.readFileSync(path.join(DIR,'prompts.js'),'utf8'),c,{filename:'prompts.js'});
vm.runInContext(fs.readFileSync(path.join(DIR,'bank/index.js'),'utf8'),c,{filename:'bank/index.js'});
const pre=cut(575,581)+'\n'+cut(584,588)+'\n'+cut(594,596)+'\n';
const body=cut(608,846);
const exp=';globalThis.DW={norm,parseList,listEntries,loadExt,fullEntries,filtered,entriesOf,coreCount,byN,mapOf,oneOff,nearMiss,canon,knownMap,check,dlev,suggest,makePrompt,dailyPool,ranksOf,rarityOf,score,pointsFor,TIERS,tierOf,depthOf,SQ,dayKey,picksFor,randomPicks,okPicks,safeRe,P,BANK,EXT,CATS,extIndex,streakFrom};';
vm.runInContext("'use strict';\n"+pre+body+exp,c,{filename:'index.html[608-846]'});
const DW=c.DW;
DW.loadAll=()=>{const ix=DW.extIndex();let n=0;for(const k in ix){vm.runInContext(fs.readFileSync(path.join(DIR,'bank',ix[k][0]+'.js'),'utf8'),c,{filename:ix[k][0]+'.js'});n++}return n};
module.exports=DW;
if(require.main===module){
  console.log('BANK.prompts',DW.BANK.prompts.length,'P',DW.P.length,'lists',Object.keys(DW.BANK.lists).length,'index',Object.keys(DW.extIndex()).length);
  console.log('loaded',DW.loadAll(),'EXT',Object.keys(DW.EXT).length);
}
