// The pilot's playthrough on the real page with the real bank (nothing injected): serves the repo, opens
// /e63334287a3deaa3/deepword/ and plays Practice dives steered onto the curated prompts.
//   node play.js            (NODE_PATH must reach playwright, as for the tests in tests-core)
const T='/tmp/claude-0/s/899252238317/scratchpad/tests-core';
const {chromium}=require('playwright'),{serve,openPage}=require(T+'/serve');
const OUT='/tmp/claude-0/s/899252238317/scratchpad/pilot';
let pass=0,fail=0;const ok=(c,m)=>{if(c)pass++;else fail++;console.log((c?'  ok   ':'  FAIL ')+m)};
(async()=>{
  const srv=await serve(),browser=await chromium.launch();
  try{
    const run=async(label,opts,dives)=>{
      const {page,errors,ctx}=await openPage(browser,srv.url,opts);
      console.log('== '+label);
      const start=async(day,picks)=>{await page.evaluate(([day,picks])=>{const w=window.__dw;w.toMenu&&w.D.state&&0;w.startDive(false,{day});picks.forEach((x,i)=>{w.D.picks[i]=x})},[day,picks]);
        return page.evaluate(()=>window.__dw.D.seed)};
      const type=async(i,text)=>{await page.waitForFunction(n=>window.__dw.D.state==='typing'&&window.__dw.D.i===n,i,{timeout:20000});await page.fill('#ans',text);await page.press('#ans','Enter')};
      const shown=async i=>{await page.waitForFunction(n=>window.__dw.D.state==='reveal'&&window.__dw.D.ans.length===n+1&&!document.getElementById('reveal').hidden,i,{timeout:20000});
        return page.evaluate(()=>{const w=window.__dw,t=id=>document.getElementById(id).textContent,h=id=>document.getElementById(id).hidden;
          return{R:w.D.rs[w.D.rs.length-1],pts:w.D.pts[w.D.pts.length-1],name:t('rAns'),tier:h('rTier')?'':t('rTier'),say:t('rPct'),rare:t('rRare'),find:h('rFind')?'':t('rFind'),q:w.P[w.D.picks[w.D.i]].q}})};
      const refused=async i=>{await page.waitForFunction(()=>document.getElementById('ans').className.indexOf('bad')>=0,null,{timeout:5000});
        return page.evaluate(()=>({state:window.__dw.D.state,n:window.__dw.D.ans.length,buttons:[...document.querySelectorAll('#ansHint .sugg')].map(b=>b.textContent),hint:document.getElementById('ansHint').textContent}))};
      const next=async()=>{await page.click('#next')};
      await dives({page,start,type,shown,refused,next});
      ok(errors.length===0,label+': no console errors'+(errors.length?' ('+errors.join(' | ').slice(0,300)+')':''));
      await ctx.close();
    };
    const line=(r)=>'"'+r.name+'" R'+r.R+' +'+r.pts+' ['+r.tier+'] '+r.say.slice(0,90)+' | '+r.rare.slice(0,70)+(r.find?' | '+r.find:'');

    await run('desktop 1366x768',{viewport:{width:1366,height:768}},async({page,start,type,shown,refused,next})=>{
      // ---- dive 1: Name an animal, eight times
      let seed=await start('20261207',[59,59,59,59,59,59,59,59]);ok(seed==='20261207','the dive seed is the day ('+seed+')');
      let r;
      await type(0,'dog');r=await shown(0);console.log('   dog: '+line(r));ok(r.R===10&&r.pts===10,'dog is low (R10, 10 pts, '+r.tier+')');await next();
      await type(1,'cat');r=await shown(1);console.log('   cat: '+line(r));ok(r.R===10,'cat is low (R10)');await next();
      await type(2,'ant');r=await shown(2);console.log('   ant: '+line(r));ok(r.R===70&&/most said/.test(r.rare),'ant is no longer deep (R70, on the said list)');await next();
      await type(3,'shark');r=await shown(3);console.log('   shark: '+line(r));ok(r.R===50,'shark is no longer deep (R50)');await page.screenshot({path:OUT+'/shot-shark.png'});await next();
      await type(4,'axolotl');r=await shown(4);console.log('   axolotl: '+line(r));ok(r.R===30&&/Feels like a deep cut/.test(r.say),'axolotl is shown as a lure (R30, the lure sentence)');await page.screenshot({path:OUT+'/shot-lure.png'});await next();
      await type(5,'blobfish');r=await shown(5);console.log('   blobfish: '+line(r));ok(r.R===90&&r.name==='Blobfish','blobfish is accepted (R90)');await next();
      await type(6,'blob fish');r=await shown(6);console.log('   blob fish: '+line(r));ok(r.R===90&&r.name==='Blobfish'&&/read as Blobfish/.test(r.say),'"blob fish" is accepted and read as Blobfish');await next();
      await type(7,'tardigrade');r=await shown(7);console.log('   tardigrade: '+line(r));ok(r.R===90&&r.name==='Tardigrade','tardigrade is accepted (R90)');await next();
      await page.waitForFunction(()=>window.__dw.D.state!=='reveal',null,{timeout:20000});
      const tot=await page.evaluate(()=>({total:window.__dw.D.total,state:window.__dw.D.state}));console.log('   dive 1 ended: total '+tot.total+', state '+tot.state);
      ok(tot.total===10+10+70+50+30+90+90+90,'dive 1 total is the sum of the eight scores ('+tot.total+')');
      await page.screenshot({path:OUT+'/shot-results.png'});
      // ---- dive 2: typos, the made-up word, the Seafloor find
      await start('20261207',[59,59,59,59,59,59,92,503]);
      const find7=await page.evaluate(()=>{const w=window.__dw;return w.seafloorFind(w.P[59],w.D.seed).raw});
      await type(0,'water bear');r=await shown(0);console.log('   water bear: '+line(r));ok(r.R===90&&r.name==='Tardigrade','"water bear" is accepted (as Tardigrade, R90)');ok(/Seafloor find/.test(r.find)&&r.find.indexOf(find7)>=0,'a missed reveal names the day\'s Seafloor find ('+r.find+')');await next();
      await type(1,'elephnat');r=await shown(1);console.log('   elephnat: '+line(r));ok(r.name==='elephant'&&r.R===30&&/read as elephant, from "elephnat"/.test(r.say),'a typo of a common answer is fixed by the game (elephnat -> elephant, R30)');await next();
      await type(2,'blobfihs');let x=await refused(2);console.log('   blobfihs: state '+x.state+', answers so far '+x.n+', buttons '+JSON.stringify(x.buttons));
      ok(x.state==='typing'&&x.n===2&&x.buttons.indexOf('Blobfish')>=0,'a typo of a deep answer does not count by itself; Blobfish is offered as a button');await page.screenshot({path:OUT+'/shot-button.png'});
      await page.click('#ansHint .sugg:has-text("Blobfish")');r=await shown(2);console.log('   (button pressed): '+line(r));ok(r.R===90&&r.name==='Blobfish','pressing the button scores Blobfish in full (R90)');await next();
      await type(3,'florgle');x=await refused(3);console.log('   florgle: state '+x.state+', answers so far '+x.n+', buttons '+JSON.stringify(x.buttons));
      ok(x.state==='typing'&&x.n===3&&x.buttons.length===0,'a made-up word is refused (nothing counted, no button)');await page.screenshot({path:OUT+'/shot-refused.png'});
      await type(3,find7);r=await shown(3);console.log('   '+find7+': '+line(r));ok(r.R===100&&r.pts===100&&r.tier==='Seafloor'&&!r.find,'the day\'s Seafloor find ('+find7+') scores 100, tier Seafloor');await page.screenshot({path:OUT+'/shot-seafloor.png'});await next();
      await type(4,'puppies');r=await shown(4);console.log('   puppies: '+line(r));ok(r.name==='dog'&&r.R===10,'"puppies" is read as dog (the -ies plural)');await next();
      await type(5,'mullet');r=await shown(5);console.log('   mullet: '+line(r));ok(r.name==='Mullet'&&r.R===90,'a mullet is a Mullet, not a barracuda');await next();
      await type(6,'honey badger');r=await shown(6);console.log('   [92] honey badger: '+line(r));ok(r.R===30,'H prompt: honey badger pays 30');await next();
      await type(7,'zorilla');r=await shown(7);console.log('   [503] zorilla: '+line(r));ok(r.R===90||r.R===100,'QUXYZ prompt: zorilla is deep ('+r.R+')');await next();
      await page.waitForFunction(()=>window.__dw.D.state!=='reveal',null,{timeout:20000});
      // ---- dive 3: another day, the other prompts
      await start('20261208',[59,109,636,5,404,129,92,503]);
      const f8=await page.evaluate(()=>{const w=window.__dw,s=w.D.seed;return{a:w.seafloorFind(w.P[59],s).raw,h:w.seafloorFind(w.P[92],s).raw,days:['20261206','20261207','20261208','20261209','20261210','20261211','20261212'].map(d=>w.seafloorFind(w.P[59],d).raw),st:w.seafloorFind(w.P[5],s)}});
      console.log('   Seafloor find of "Name an animal" on 6-12 Dec: '+f8.days.join(', '));
      ok(f8.a!==find7&&new Set(f8.days).size>=4,'the Seafloor find changes with the day ('+find7+' on the 7th, '+f8.a+' on the 8th)');
      await type(0,f8.a);r=await shown(0);console.log('   '+f8.a+': '+line(r));ok(r.R===100&&r.tier==='Seafloor','the next day\'s find ('+f8.a+') scores 100');await next();
      await type(1,'tomato');r=await shown(1);console.log('   [109] tomato: '+line(r));ok(r.R===30&&/Feels like a deep cut/.test(r.say),'fruits: tomato is a lure (30)');await next();
      await type(2,'ice');r=await shown(2);console.log('   [636] ice: '+line(r));ok(r.R===10,'melts: ice is the top answer (10)');await next();
      await type(3,'wyoming');r=await shown(3);console.log('   [5] wyoming: '+line(r));ok(r.R===50&&!r.find,'states: wyoming 50, and no Seafloor find on a closed list of 50');await next();
      await type(4,'texas');x=await refused(4);ok(x.state==='typing'&&x.n===4,'ends-in-A: texas is refused');
      await type(4,'nebraska');r=await shown(4);console.log('   [404] nebraska: '+line(r));ok(r.R===50,'ends-in-A: nebraska 50');await next();
      await type(5,'mango');r=await shown(5);console.log('   [129] mango: '+line(r));ok(r.R===10,'tropical fruit: mango 10');await next();
      await type(6,f8.h);r=await shown(6);console.log('   [92] '+f8.h+': '+line(r));ok(r.R===100,'H prompt: its own find ('+f8.h+') scores 100');await next();
      await type(7,'quokka');r=await shown(7);console.log('   [503] quokka: '+line(r));ok(r.R===30,'QUXYZ prompt: quokka 30');await next();
      await page.waitForFunction(()=>window.__dw.D.state!=='reveal',null,{timeout:20000});
    });
    for(const [label,vp] of [['phone portrait 390x844',{width:390,height:844}],['phone sideways 844x390',{width:844,height:390}]]){
      await run(label,{viewport:vp,hasTouch:true,isMobile:true,deviceScaleFactor:2},async({page,start,type,shown,refused,next})=>{
        await start('20261207',[59,109,636,5,92,503,59,59]);let r;
        await type(0,'axolotl');r=await shown(0);ok(r.R===30&&/Feels like a deep cut/.test(r.say),label+': axolotl lure 30');
        const fit=await page.evaluate(()=>{const b=document.getElementById('next').getBoundingClientRect(),a=document.getElementById('rAns').getBoundingClientRect();return{next:[Math.round(b.top),Math.round(b.bottom)],ans:[Math.round(a.top),Math.round(a.bottom)],h:innerHeight,w:innerWidth,sw:document.documentElement.scrollWidth}});
        ok(fit.next[1]<=fit.h&&fit.ans[0]>=0&&fit.sw<=fit.w,label+': the reveal fits the screen (answer '+fit.ans+', Next '+fit.next+', height '+fit.h+')');
        await page.screenshot({path:OUT+'/shot-'+(vp.width<vp.height?'port':'side')+'.png'});await next();
        await type(1,'blobfihs');let x=await refused(1);ok(x.state==='typing',label+': a typo in another prompt is not counted');
        await type(1,'banana');r=await shown(1);ok(r.R===10,label+': banana 10');await next();
        await type(2,'chocolate');r=await shown(2);ok(r.R===10,label+': chocolate 10');await next();
      });
    }
  }finally{await browser.close();srv.stop()}
  console.log((fail?'FAILED':'ALL OK')+': '+pass+' passed, '+fail+' failed');process.exit(fail?1:0);
})().catch(e=>{console.error(e);process.exit(1)});
