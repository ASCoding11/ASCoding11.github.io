// Shared loader for the Deepword core tests: cuts the "answers and scoring" region out of an index.html and runs it
// in a node vm whose global is also `window`, the way tools/game.js does.
//   const {load}=require('./lib'); const g=load({bank:['l-fruits']});   // g.check, g.rankInfo, g.P, ...
const fs=require('fs'),vm=require('vm'),path=require('path');
const DW=process.env.DW_DIR||'/home/user/ASCoding11.github.io/e63334287a3deaa3/deepword';
const NAMES=('P BANK CATS EXT RANK MORE DAILY_POOLS TIERS WORD_FAMILIAR norm parseList listEntries fullEntries filtered entriesOf coreCount byN mapOf '+
  'oneOff nearMiss canon dlev check suggest known said rankInfo rarityOf score pointsFor tierOf depthOf SQ ranksOf gemPool seafloorFind setSeed '+
  'makePrompt dailyPool picksFor randomPicks dayKey streakFrom safeRe loadExt extFull tailPending strHash mulberry32 shuffle absBand foldA').split(' ');
function cut(html){
  const a=html.indexOf('/* ---------- answers and scoring: start');
  if(a>=0){const b=html.indexOf('/* ---------- answers and scoring: end');if(b<0)throw new Error('start marker without end marker');return html.slice(html.indexOf('\n',a)+1,b)}
  const s=html.indexOf("const PREFIX='dw'"),e=html.indexOf('//  Sound (Web Audio');   // the file before the markers existed
  if(s<0||e<0)throw new Error('region not found');return html.slice(s,html.lastIndexOf('// ====',e));
}
// opts: {html: path (default the repo's index.html), bank: 'all' | [file names without .js] (default none), ctx: extra globals}
function load(opts){
  opts=opts||{};
  const html=fs.readFileSync(opts.html||path.join(DW,'index.html'),'utf8'),region=cut(html);
  const ctx=Object.assign({console},opts.ctx||{});ctx.window=ctx;vm.createContext(ctx);
  const run=(code,name)=>vm.runInContext(code,ctx,{filename:name});
  run(fs.readFileSync(path.join(DW,'prompts.js'),'utf8'),'prompts.js');
  run(fs.readFileSync(path.join(DW,'bank/index.js'),'utf8'),'bank/index.js');
  run("'use strict';"+region+'\n;globalThis.__g={'+NAMES.map(n=>n+':typeof '+n+"!=='undefined'?"+n+':undefined').join(',')+'};','region');
  const g=ctx.__g;g.ctx=ctx;g.region=region;
  g.loadBank=f=>run(fs.readFileSync(path.join(DW,'bank',f+'.js'),'utf8'),'bank/'+f+'.js');
  g.run=run;
  let files=opts.bank||[];
  if(files==='all')files=fs.readdirSync(path.join(DW,'bank')).filter(f=>f.endsWith('.js')&&f!=='index.js').map(f=>f.slice(0,-3));
  for(const f of files)g.loadBank(f);
  return g;
}
// tiny assert helpers
let fails=0,passes=0;
function ok(cond,msg){if(cond){passes++;if(process.env.DW_VERBOSE)console.log('  ok: '+msg)}else{fails++;console.log('FAIL: '+msg)}}
function eq(a,b,msg){const A=JSON.stringify(a),B=JSON.stringify(b);ok(A===B,msg+' (got '+A+', want '+B+')')}
function done(name){console.log((fails?'FAILED ':'ok ')+name+': '+passes+' passed, '+fails+' failed');process.exitCode=fails?1:0}
module.exports={load,cut,ok,eq,done,DW};
