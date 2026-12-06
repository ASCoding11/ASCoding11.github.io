// Phone sizes with touch on (portrait 390x844, sideways 844x390): two Practice prompts answered, the wrong-answer
// buttons work by tap, nothing throws.
const {chromium}=require('playwright'),{serve,openPage}=require('./serve'),{ok,eq,done}=require('./lib');
(async()=>{
  const srv=await serve(),browser=await chromium.launch();
  try{
    for(const [name,vp] of [['portrait',{width:390,height:844}],['sideways',{width:844,height:390}]]){
      const {page,errors}=await openPage(browser,srv.url,{viewport:vp,hasTouch:true,isMobile:true});
      await page.evaluate(()=>window.__dw.startDive(false,{day:'20261205'}));
      await page.waitForFunction(()=>window.__dw.D.state==='typing',null,{timeout:15000});
      // a near miss of a known answer of seven letters or more: two edits gives a button, a tap takes it
      const t=await page.evaluate(()=>{const w=window.__dw,p=w.P[w.D.picks[0]];for(const e of w.said(p)){if(e.n.length<8||/ /.test(e.n))continue;const typo='x'+e.n.slice(1,-1)+'q';if(!w.check(p,typo)&&w.suggest(p,typo).some(x=>x.n===e.n))return{typo,n:e.n}}return null});
      if(t){await page.fill('#ans',t.typo);await page.tap('#submit');
        const btn=await page.waitForSelector('#ansHint .sugg',{timeout:3000});
        const fits=await page.evaluate(()=>{const b=document.querySelector('#ansHint .sugg').getBoundingClientRect(),c=document.getElementById('pcard').getBoundingClientRect();return b.left>=c.left&&b.right<=c.right&&b.bottom<=c.bottom+1&&c.bottom<=innerHeight});
        ok(fits,name+': the Did-you-mean button sits inside the card, on screen');
        await btn.tap();await page.waitForFunction(()=>window.__dw.D.state==='reveal');
        eq(await page.evaluate(()=>window.__dw.D.ans[0]),t.n,name+': tapping the button answers with it')}
      else{await page.fill('#ans',await page.evaluate(()=>{const w=window.__dw;return w.said(w.P[w.D.picks[0]])[0].raw}));await page.tap('#submit');await page.waitForFunction(()=>window.__dw.D.state==='reveal')}
      await page.tap('#next');await page.waitForFunction(()=>window.__dw.D.state==='typing'&&window.__dw.D.i===1,null,{timeout:15000});
      await page.fill('#ans',await page.evaluate(()=>{const w=window.__dw;return w.said(w.P[w.D.picks[1]])[0].raw}));await page.tap('#submit');
      await page.waitForFunction(()=>window.__dw.D.state==='reveal'&&window.__dw.D.ans.length===2);
      ok(await page.evaluate(()=>window.__dw.D.pts[1]===10),name+': the most-said answer scores 10');
      eq(errors,[],name+': no console errors');await page.context().close();
    }
  }finally{await browser.close();srv.stop()}
  done('t9-phone');
})().catch(e=>{console.error(e);process.exit(1)});
