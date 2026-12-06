const {chromium}=require('playwright'),{serve,openPage}=require('../tests-core/serve');
(async()=>{
  const srv=await serve(),browser=await chromium.launch();
  try{
    const {page,errors}=await openPage(browser,srv.url);
    const r=await page.evaluate(async()=>{const w=window.__dw;const out={};
      for(const day of ['20261205','20261206','20261213']){const picks=w.picksFor(day);out[day]=[];for(const pi of picks){const p=w.P[pi];await w.loadExt(p.L);await w.extFull(p.L);const ents=w.entriesOf(p);out[day].push([pi,p.cat,p.q,p.L,p.f,ents.length,ents.filter(e=>e.core).length,w.said(p).length,w.gemPool(p).length])}}
      // timing of showcase on the biggest list
      const big=w.P.find(p=>p.L==='animals'&&!p.f);await w.loadExt(big.L);await w.extFull(big.L);
      w.D.seed='x';let t=performance.now();const sc=w.showcase(big,null,0);out.t1=performance.now()-t;t=performance.now();w.showcase(big,null,0);out.t2=performance.now()-t;
      t=performance.now();const d=w.deepestR(big,'x');out.t3=performance.now()-t;out.big=[big.i,big.q,w.entriesOf(big).length,sc.top.map(e=>e.raw),sc.deep.map(e=>e.raw),d];
      t=performance.now();w.answerOrder(big);out.t4=performance.now()-t;
      return out});
    console.log(JSON.stringify(r,null,1));console.log(errors);
  }finally{await browser.close();srv.stop()}
})().catch(e=>{console.error(e);process.exit(1)});
