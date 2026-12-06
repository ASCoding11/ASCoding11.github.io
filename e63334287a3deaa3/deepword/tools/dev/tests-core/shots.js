// Screenshots of the "checking the deep answers" wait at laptop, phone portrait and phone sideways sizes.
const {chromium}=require('playwright'),{serve,openPage}=require('./serve'),path=require('path');
(async()=>{
  const srv=await serve(),browser=await chromium.launch();
  try{
    for(const [name,opts] of [['laptop',{viewport:{width:1366,height:768}}],['portrait',{viewport:{width:390,height:844},hasTouch:true,isMobile:true}],['sideways',{viewport:{width:844,height:390},hasTouch:true,isMobile:true}]]){
      const {page,errors}=await openPage(browser,srv.url,opts);
      const info=await page.evaluate(()=>{const w=window.__dw,p=w.P[w.picksFor('20261205')[0]];return{L:p.L,file:DW_EXT.index[p.L][0]}});
      await page.route('**/bank/'+info.file+'.*.js',()=>{}); // never answers
      await page.evaluate(a=>{DW_EXT.index[a.L]=[a.file,DW_EXT.index[a.L][1],2];window.__dw.startDive(false,{day:'20261205'})},info);
      await page.waitForFunction(()=>window.__dw.D.state==='typing');
      await page.fill('#ans','blobfish');await page.waitForTimeout(300);
      await page.screenshot({path:path.join(__dirname,'shot-'+name+'-live.png')});
      await page.press('#ans','Enter');await page.waitForTimeout(400);
      await page.screenshot({path:path.join(__dirname,'shot-'+name+'-wait.png')});
      const box=await page.evaluate(()=>{const r=id=>{const b=document.getElementById(id).getBoundingClientRect();return[Math.round(b.left),Math.round(b.top),Math.round(b.right),Math.round(b.bottom)]};return{hint:r('ansHint'),card:r('pcard'),ans:r('ans'),vw:innerWidth,vh:innerHeight,state:window.__dw.D.state}});
      console.log(name,JSON.stringify(box),'errors:',errors.length);
      await page.context().close();
    }
  }finally{await browser.close();srv.stop()}
})().catch(e=>{console.error(e);process.exit(1)});
