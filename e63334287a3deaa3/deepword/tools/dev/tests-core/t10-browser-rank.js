// (3, in the browser) Curated data injected into the real page: DW_EXT.rank for "fruits" and "allanimals", then a
// dive that is steered onto "Name a fruit" (109) and "Name an animal that starts with H" (92): the lure pays 30,
// the day's Seafloor find pays 100, and a typo of a deep answer only comes back as a button.
const {chromium}=require('playwright'),{serve,openPage}=require('./serve'),{ok,eq,done}=require('./lib');
const DAY='20261205';
(async()=>{
  const srv=await serve(),browser=await chromium.launch();
  try{
    const {page,errors}=await openPage(browser,srv.url);
    await page.evaluate(async()=>{const w=window.__dw;await w.loadExt('fruits');await w.loadExt('allanimals');
      DW_EXT.rank('fruits',{v:1,s:'apple;banana;orange;strawberry;grape;watermelon;pineapple;mango;pear;peach;cherry;blueberry;raspberry;lemon;lime;kiwi;plum;apricot;grapefruit;melon;honeydew;coconut;papaya;pomegranate;fig;date;blackberry;cranberry;nectarine;tangerine;clementine;mandarin',l:'durian;dragon fruit',g:'medlar;feijoa;cloudberry;sloe',a:'Zzyzx Berry'});
      DW_EXT.rank('allanimals',{v:1,s:'dog;cat;horse;lion;elephant;tiger;hippo;rhino;bee;hamster;giraffe;hedgehog;hyena;hawk;heron;hare;hen;human',l:'honey badger',g:'hoopoe;hagfish;hartebeest',p:{'92':{s:'horse;hippo;rhino|hairy rhinoceros;hamster'}}})});
    const t=await page.evaluate(day=>{const w=window.__dw,fr=w.P[109],h=w.P[92],r=(p,n,s)=>w.rankInfo(p,w.check(p,n),s);
      return{table:['apple','strawberry','cherry','clementine','quince','durian'].map(n=>r(fr,n,'').R),lure:r(fr,'durian','').lure,
        h:['horse','hairy rhinoceros','hamster','hedgehog','honeybee','honey badger','harbor porpoise'].map(n=>r(h,n,'').R),via:r(h,'honeybee','').via,
        finds:['20261205','20261206','20261207','20261208','20261209','20261210'].map(s=>w.seafloorFind(fr,s).n),pool:w.gemPool(fr).map(e=>e.n),findH:w.seafloorFind(h,day).raw,findF:w.seafloorFind(fr,day).n}},DAY);
    eq(t.table,[10,30,50,70,90,30],'fruits in the page: 10, 30, 50, 70, 90 and the lure at 30');ok(t.lure,'lure flag');
    eq(t.h,[10,10,30,30,70,30,70],'H animals in the page: own lines, list lines, alias 70, lure 30, unranked hand-written alias 70 (A1)');eq(t.via,'honeybee','via');
    ok(new Set(t.finds).size>=2&&t.finds.every(n=>t.pool.indexOf(n)>=0),'the Seafloor find moves with the seed: '+t.finds.join(', '));
    // a dive on that day, steered onto the two prompts
    await page.evaluate(day=>{const w=window.__dw;w.startDive(false,{day});w.D.picks[1]=109;w.D.picks[2]=92;w.D.picks[3]=109},DAY);
    const answer=async(i,text,viaButton)=>{await page.waitForFunction(n=>window.__dw.D.state==='typing'&&window.__dw.D.i===n,i,{timeout:15000});await page.fill('#ans',text);await page.press('#ans','Enter');
      if(viaButton){const b=await page.waitForSelector('#ansHint .sugg',{timeout:3000});eq(await b.textContent(),viaButton,'the button offers '+viaButton);ok(await page.evaluate(()=>window.__dw.D.state==='typing'),'…and nothing counted by itself');await b.click()}
      await page.waitForFunction(n=>window.__dw.D.state==='reveal'&&window.__dw.D.ans.length===n+1,i);return page.evaluate(()=>{const w=window.__dw;return{R:w.D.rs[w.D.rs.length-1],pts:w.D.pts[w.D.pts.length-1],ans:w.D.ans[w.D.ans.length-1],tier:document.getElementById('rTier').textContent}})};
    await answer(0,await page.evaluate(()=>{const w=window.__dw;return w.said(w.P[w.D.picks[0]])[0].raw}));await page.click('#next');
    let r=await answer(1,'Durian');eq([r.R,r.pts,r.ans,r.tier],[30,30,'durian','Reef'],'the lure scores 30 in the dive');await page.click('#next');
    r=await answer(2,t.findH);eq([r.R,r.pts,r.tier],[100,100,'Seafloor'],'the day\'s Seafloor find ('+t.findH+') scores 100 in the dive');await page.click('#next');
    const typo=t.findF.slice(0,-1)+'q'+t.findF.slice(-1); // one letter extra on a gem: no guess
    if(t.findF.length>=6){r=await answer(3,typo,await page.evaluate(n=>window.__dw.byN(window.__dw.P[109]).get(n).raw,t.findF));eq([r.R,r.ans],[100,t.findF],'a typo of a deep answer ("'+typo+'") only comes back as a button; pressing it scores in full')}
    eq(errors,[],'no console errors');
  }finally{await browser.close();srv.stop()}
  done('t10-browser-rank');
})().catch(e=>{console.error(e);process.exit(1)});
