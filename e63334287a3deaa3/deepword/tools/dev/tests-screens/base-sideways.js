const {chromium}=require('playwright'),{serve,openPage}=require('../tests-core/serve');
(async()=>{
  const srv=await serve(),browser=await chromium.launch();
  try{
    for(const [w,h,name] of [[844,390,'side'],[390,844,'port'],[1366,768,'desk']]){
      const {page,errors,ctx}=await openPage(browser,srv.url,{viewport:{width:w,height:h},hasTouch:w<1000,isMobile:w<1000});
      await page.evaluate(()=>{const d=window.__dw;d.startDive(false,{day:'20261205'})});
      await page.waitForFunction(()=>window.__dw.D.state==='typing',null,{timeout:15000});
      const a=await page.evaluate(()=>{const w=window.__dw,p=w.P[w.D.picks[w.D.i]];return w.said(p)[5].raw});
      await page.fill('#ans',a);await page.press('#ans','Enter');
      await page.waitForFunction(()=>window.__dw.D.state==='reveal');
      await page.waitForTimeout(700);
      const m=await page.evaluate(()=>{const r=id=>{const e=document.getElementById(id),b=e.getBoundingClientRect();return [Math.round(b.top),Math.round(b.bottom),getComputedStyle(e).display]};return{pcard:r('pcard'),rAns:r('rAns'),rTier:r('rTier'),rPct:r('rPct'),rPts:r('rPts'),rRare:r('rRare'),rMore:r('rMore'),next:r('next'),vh:innerHeight,sh:document.getElementById('pcard').scrollHeight,ch:document.getElementById('pcard').clientHeight}});
      console.log(name,JSON.stringify(m),errors);
      await page.screenshot({path:'base-'+name+'.png'});
      await ctx.close();
    }
  }finally{await browser.close();srv.stop()}
})().catch(e=>{console.error(e);process.exit(1)});
