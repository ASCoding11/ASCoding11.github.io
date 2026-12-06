const {chromium}=require('playwright'),{serve,openPage}=require('../tests-core/serve');
(async()=>{
  const srv=await serve(),browser=await chromium.launch();
  try{
    const {page,errors}=await openPage(browser,srv.url);
    const r=await page.evaluate(async()=>{const w=window.__dw;const out={};
      const big=w.P.find(p=>p.L==='animals'&&!p.f);await w.loadExt(big.L);await w.extFull(big.L);
      w.D.seed='x';let t=performance.now();const ents=w.entriesOf(big);out.ents=performance.now()-t;
      t=performance.now();w.rankInfo(big,ents[0],'x');out.firstRank=performance.now()-t;
      t=performance.now();let n=0;for(const e of ents)if(e.fm>=0&&w.rankInfo(big,e,'x').R===90)n++;out.loop=performance.now()-t;out.n=n;
      t=performance.now();const pos=w.ranksOf(big);const cand=ents.filter(e=>e.fm>=0&&!pos.has(e.n)).sort((a,b)=>b.fm-a.fm);out.sort=performance.now()-t;
      t=performance.now();const sc=w.showcase(big,null,0);out.showcase=performance.now()-t;
      return out});
    console.log(JSON.stringify(r));console.log(errors);
  }finally{await browser.close();srv.stop()}
})().catch(e=>{console.error(e);process.exit(1)});
