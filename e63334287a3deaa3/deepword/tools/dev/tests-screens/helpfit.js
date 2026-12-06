const {chromium}=require('playwright');const {serve,open,shot}=require('./slib');
(async()=>{const srv=await serve(),browser=await chromium.launch();
 try{for(const size of ['side','port','desk'])for(const lang of ['en','es']){const {page,ctx}=await open(browser,srv.url,size,{lang});
  await page.click('#helpBtn');await page.waitForTimeout(200);
  const m=()=>page.evaluate(()=>{const b=document.getElementById('helpClose').getBoundingClientRect(),c=document.querySelector('#help .card');return{btn:[Math.round(b.top),Math.round(b.bottom)],vh:innerHeight,cardScroll:c.scrollHeight-c.clientHeight,cardH:c.clientHeight}});
  const now=await m();
  if(lang==='en'){await page.evaluate(()=>{const li=document.querySelectorAll('#help li');li[0].innerHTML='<b style="color:var(--ink)">Dive:</b> read the prompt, type an answer, press Enter or Dive. Right answers turn the box green. The less well known your answer is in the real world, the more it scores (10 to 100 points), and each point is 15 m deeper. Other divers\' answers never change your score.';li[1].innerHTML='<b style="color:var(--ink)">Tiers:</b> Shallows, Reef, Drop-off, Deep water, Abyss, and Seafloor for the very bottom of a prompt\'s list.'});
   console.log(size,lang,'new',JSON.stringify(now),'old',JSON.stringify(await m()))}
  else console.log(size,lang,'new',JSON.stringify(now));
  await ctx.close()}
 }finally{await browser.close();srv.stop()}})().catch(e=>{console.error(e);process.exit(1)});
