// Spanish (lang.js + es.js): the same scripted Daily is played in English and in Spanish, the text of every element
// that carries game text is read at the same moments, and nothing with words in it may read the same in both
// (apart from prompts, answers and names, which are English by design). Also: each new string's Spanish is on
// screen, and the help paragraphs (matched on their whole innerHTML) are swapped.
// Usage: node s3-spanish.js [desk|port|side]
const {chromium}=require('playwright');
const {serve,open,layout,shot,ok,eq,done,typing,revealed,answer,REVEAL_IDS,RESULT_IDS}=require('./slib');
const SIZE=process.argv[2]||'desk',DAY='20261205';
const grab=(page,sels)=>page.evaluate(sels=>{const out={};for(const s of sels){const els=[...document.querySelectorAll(s)];els.forEach((el,i)=>{if(el.hidden)return;let t=el.tagName==='INPUT'?(el.getAttribute('placeholder')||''):el.innerText!=null?el.innerText:el.textContent;out[s+(els.length>1?'['+i+']':'')]=String(t).replace(/\s+/g,' ').trim()})}return out},sels);
async function run(browser,url,lang){
  const o=await open(browser,url,SIZE,{lang}),page=o.page,cp={};
  // the first prompt's list gets a tail that arrives 1.5 s after it is asked for, so the "checking" hint shows
  const info=await page.evaluate(day=>{const w=window.__dw,p=w.P[w.picksFor(day)[0]];return{L:p.L,file:DW_EXT.index[p.L][0],count:DW_EXT.index[p.L][1]}},DAY);
  await page.route('**/bank/'+info.file+'.*.js',async r=>{await new Promise(z=>setTimeout(z,1500));r.fulfill({contentType:'application/javascript',body:'DW_EXT.more&&DW_EXT.more('+JSON.stringify(info.L)+',2,"Zzdeep Answer");'})});
  await page.evaluate(()=>document.getElementById('howMenu').open=true);
  cp.menu=await grab(page,['#menu .kicker span','#menu .lede','#menu .label','#daily','#practice','#dailyMsg','#pastBox summary','#menu .stats3 small','#quick','#joinRoom','#netMsg','#howMenu summary','#howMenu li','#menu .foot','#back']);
  cp.menuHtml=await page.evaluate(()=>[...document.querySelectorAll('#howMenu li[data-i18n-html]')].map(li=>li.innerHTML));
  await page.evaluate(()=>document.getElementById('howMenu').open=true);
  await page.evaluate(()=>document.querySelector('#howMenu').scrollIntoView({block:'start'}));await page.waitForTimeout(200);
  if(lang==='es')await shot(page,SIZE+'-es-menu-help');
  await page.click('#helpBtn');await page.waitForTimeout(150);
  cp.help=await grab(page,['#help .kicker span','#help li','#helpClose']);
  if(lang==='es')await shot(page,SIZE+'-es-help');
  {const fit=await page.evaluate(()=>{const c=document.querySelector('#help .card'),b=document.getElementById('helpClose');c.scrollTop=c.scrollHeight;const r=b.getBoundingClientRect(),k=c.getBoundingClientRect();return{scroll:c.scrollHeight-c.clientHeight,ok:r.top>=k.top&&r.bottom<=Math.min(innerHeight,k.bottom)+0.5&&r.left>=0&&r.right<=innerWidth}});
   ok(fit.ok,lang+' help overlay: the Got it button can be reached (the card scrolls '+fit.scroll+' px)')}
  await page.click('#helpClose');
  const plan=await page.evaluate(async({DAY,info})=>{
    const w=window.__dw;w.setToday(DAY);w.toMenu();
    const picks=w.picksFor(DAY),ps=picks.map(i=>w.P[i]);
    for(const p of ps.slice(1)){await w.loadExt(p.L);await w.extFull(p.L)}
    await w.loadExt(ps[0].L);
    const by=L=>ps.find(p=>p.L===L),ri=(p,e)=>w.rankInfo(p,e,DAY);
    {const e=w.fullEntries('labgear');DW_EXT.rank('labgear',{v:1,s:e.slice(0,35).map(x=>x.n).join(';'),l:e.slice(60,62).map(x=>x.n).join(';'),g:e.slice(80,83).map(x=>x.n).join(';')})}
    for(const L of ['italian','clothing']){const e=w.fullEntries(L),core=e.filter(x=>x.core),data=e.filter(x=>!x.core&&x.fm>=0).sort((a,b)=>b.fm-a.fm);
      DW_EXT.rank(L,{v:1,s:core.slice(0,40).map(x=>x.n).join(';'),l:data.slice(0,2).map(x=>x.n).join(';'),g:data.slice(5,9).map(x=>x.n).join(';')})}
    const out={};
    out.a0=w.said(ps[0])[4].raw;
    {const p=ps[1],e=w.entriesOf(p).find(x=>ri(p,x).pos===0&&ri(p,x).R===90);out.a1=e.raw}
    {const p=ps[2],e=w.said(p).find(x=>x.n.length>=7&&x.n.indexOf(' ')<0);out.a2=e.n.slice(0,3)+e.n.slice(4)}
    out.a3=w.fullEntries('labgear')[60].raw;out.a4=w.seafloorFind(by('italian'),DAY).raw;
    {const p=by('clothing'),e=w.entriesOf(p).find(x=>!x.core&&ri(p,x).R===90&&x.fm>=0&&w.gemPool(p).indexOf(x)<0);out.a7=e.raw}
    const rows=[];for(let d=0;d<12;d++)rows.push(['o'+d,{n:'D'+d,a:ps.map((p,i)=>d%4===3?'':w.said(p)[(d*5+i*3)%w.said(p).length].n).join(';'),ts:1}]);
    const snap={forEach(cb){for(const [k,v] of rows)cb({key:k,val:()=>v})}};
    w.Net.init=async()=>{};w.Net.ready=true;w.Net.uid='me';w.Net.db={ref:()=>({set:async()=>{},once:async()=>snap})};
    DW_EXT.index[info.L]=[info.file,info.count+1,2]; // from here the first list has a tail still to come
    return out;
  },{DAY,info});
  await page.click('#daily');await page.waitForFunction(()=>window.__dw.Daily.ok,null,{timeout:5000});
  // 0: while the tail is on its way an unknown answer gets "checking", live and on submit
  await typing(page,0);await page.fill('#ans','zzdeep answer');
  cp.live=await grab(page,['#ansHint','#pcount','#pcat','#dProg','#submit','#ans']);
  cp.liveCls=await page.evaluate(()=>document.getElementById('ansHint').className);
  await page.fill('#ans','qqzznotthere');await page.press('#ans','Enter');
  cp.wait=await grab(page,['#ansHint']);cp.waitState=await page.evaluate(()=>window.__dw.D.state+'|'+document.getElementById('ansHint').className);
  await page.waitForTimeout(250);
  if(lang==='es')await shot(page,SIZE+'-es-checking');else await shot(page,SIZE+'-checking');
  {const l=await layout(page,['pcard','pq','pcount','ans','submit','ansHint','dProg','dPts','quit','depthPill','mute','helpBtn']);eq(l.bad,[],lang+' checking: nothing overlaps')}
  await page.waitForFunction(()=>window.__dw.D.state==='typing'&&document.querySelector('#ansHint.bad'),null,{timeout:12000});
  cp.refused=await grab(page,['#ansHint']);
  const rev=async(key)=>{await page.waitForTimeout(350);cp[key]=await grab(page,['#rTier','#rPct','#rPts','#rRare','#rFind b','#rMore b','#next','#dPts']);
    const l=await layout(page,REVEAL_IDS,{scrolls:[]});eq(l.bad,[],lang+' '+SIZE+' '+key+': nothing overlaps or leaves the screen')};
  await answer(page,0,plan.a0);await revealed(page,0);await rev('said');await page.click('#next');
  await answer(page,1,plan.a1);await revealed(page,1);await rev('deepest');await page.click('#next');
  await answer(page,2,plan.a2);await revealed(page,2);await rev('readas');cp.readas=await grab(page,['#rPct small']);await page.click('#next');
  await answer(page,3,plan.a3);await revealed(page,3);await rev('lure');if(lang==='es')await shot(page,SIZE+'-es-reveal-lure');await page.click('#next');
  await answer(page,4,plan.a4);await revealed(page,4);await rev('seafloor');await page.click('#next');
  await typing(page,5);await page.evaluate(()=>window.__dw.setAir(30));await revealed(page,5);await rev('air');cp.airAns=await grab(page,['#rAns']);await page.click('#next');
  await answer(page,6,'Osol');await page.waitForSelector('#ansHint .sugg');cp.sugg=await page.evaluate(()=>{const h=document.getElementById('ansHint').cloneNode(true);h.querySelectorAll('button').forEach(b=>b.remove());return{'#ansHint':h.textContent.replace(/\s+/g,' ').trim()}});
  await page.click('#ansHint .sugg');await revealed(page,6);await page.click('#next');
  await answer(page,7,plan.a7);await revealed(page,7);await rev('abyss');await page.click('#next');
  await page.waitForFunction(()=>window.__dw.G.scene==='results'&&!document.getElementById('rRank').hidden,null,{timeout:10000});await page.waitForTimeout(600);
  cp.results=await grab(page,['#rKick','#rZone','#rMark','#rRank','#rList .tg','#rList .all','#rList .pc','#results .stats3 small','#share','#rAgain','#rMenu','#shareMsg']);
  if(lang==='es')await shot(page,SIZE+'-es-results');
  {const l=await layout(page,RESULT_IDS,{scrolls:['rList','share','rAgain','rMenu','rSq']});eq(l.bad,[],lang+' '+SIZE+' results: nothing overlaps')}
  // the other wordings of the divers line
  cp.stand={};for(const [k,r] of [['pct',{others:25,deeper:3,shallower:20}],['1st',{others:3,deeper:0,shallower:3}],['2nd',{others:3,deeper:1,shallower:2}],['3rd',{others:5,deeper:2,shallower:3}],['4th',{others:9,deeper:3,shallower:6}],['10th',{others:9,deeper:9,shallower:0}]]){
    await page.evaluate(r=>{const w=window.__dw;w.showStanding(w.standingText(r))},r);await page.waitForTimeout(60);cp.stand[k]=(await grab(page,['#rRank']))['#rRank']}
  cp.standNone=await page.evaluate(()=>{const w=window.__dw;return[w.standingText(null),w.standingText({others:0,deeper:0,shallower:0})]});
  await page.evaluate(()=>document.querySelector('#rList li:nth-child(8) .all').scrollIntoView({block:'center'}));
  await page.click('#rList li:nth-child(8) .all');await page.waitForFunction(()=>document.querySelectorAll('#alList li').length>50);await page.waitForTimeout(150);
  cp.all=await grab(page,['#answers .kicker span','#alFind','#alCount','#alMore','#alClose']);
  cp.allTiers=await page.evaluate(()=>({'tiers':[...new Set([...document.querySelectorAll('#alList .tg')].map(x=>x.textContent))].join(', ')}));
  await page.fill('#alFind','sh');await page.waitForTimeout(150);cp.allFind=await grab(page,['#alCount']);
  if(lang==='es')await shot(page,SIZE+'-es-allanswers');
  await page.click('#alClose');
  await page.click('#rMenu');await page.waitForFunction(()=>window.__dw.G.scene==='menu');
  cp.menu2=await grab(page,['#daily','#dailyMsg','#mBest']);
  return{cp,errors:o.errors,page,ctx:o.ctx};
}
(async()=>{
  const srv=await serve(),browser=await chromium.launch();
  try{
    const en=await run(browser,srv.url,'en'),es=await run(browser,srv.url,'es');
    // English by design, or the same word in both languages
    const SAME=/^(Deepword|Blowfish Brawl.*|Brawl|\d[\d.,]*( m)?|[-–—+]\d*|pts|\+\d+ pts.*|Enter|Esc|M)$/;
    let checked=0;const left=[];
    for(const k in en.cp){const a=en.cp[k],b=es.cp[k];if(!a||typeof a!=='object'||Array.isArray(a))continue;
      for(const id in a){const x=a[id],y=b[id];if(typeof x!=='string'||!/[A-Za-z]{3,}/.test(x))continue;checked++;if(y===x&&!SAME.test(x))left.push(k+' '+id+': '+x)}}
    eq(left,[],'nothing with words in it reads the same in Spanish as in English ('+checked+' texts compared)');
    // the new and changed strings, by name
    const e=es.cp,E=en.cp;
    eq([E.live['#ansHint'],e.live['#ansHint'],e.liveCls,e.wait['#ansHint'],e.waitState],['Checking the deep answers…','Revisando las respuestas más hondas…','hint wait','Revisando las respuestas más hondas…','checking|hint wait'],'the checking hint, live and after Enter');
    ok(/yours is the #5 most said/.test(E.said['#rRare'])&&/la tuya es la #5 más dicha/.test(e.said['#rRare']),'said place: '+e.said['#rRare']);
    ok(/outside the most-said answers/.test(E.deepest['#rRare'])&&/fuera de las más dichas/.test(e.deepest['#rRare']),'outside the most said: '+e.deepest['#rRare']);
    eq([E.deepest['#rPct'],e.deepest['#rPct']],['A real deep cut. As deep as this prompt goes.','Una verdadera rareza. Lo más hondo de esta consigna.'],'as deep as this prompt goes');
    eq([E.lure['#rPct'],e.lure['#rPct']],['Feels like a deep cut, but lots of divers reach for it.','Parece una rareza, pero muchos buzos la eligen.'],'the lure line');
    eq([E.lure['#rFind b'],e.lure['#rFind b']],['Seafloor find:','Hallazgo del Lecho marino:'],'the missed Seafloor find label');
    eq([E.seafloor['#rPct'],e.seafloor['#rPct'],e.seafloor['#rTier'].toLowerCase()],['As deep as this prompt goes.','Lo más hondo de esta consigna.','lecho marino'],'the Seafloor find');
    ok(/\(read as .*, from ".*"\)/.test(E.readas['#rPct small'])&&/\(leído como .*, de ".*"\)/.test(e.readas['#rPct small']),'read as: '+e.readas['#rPct small']);
    ok(/^Deeper than \d+% of divers so far today$/.test(E.results['#rRank'])&&/^Más hondo que el \d+% de los buzos de hoy hasta ahora$/.test(e.results['#rRank']),'results line: '+e.results['#rRank']);
    eq(E.stand,{pct:'Deeper than 80% of divers so far today','1st':'1st of 4 divers so far today','2nd':'2nd of 4 divers so far today','3rd':'3rd of 6 divers so far today','4th':'4th of 10 divers so far today','10th':'10th of 10 divers so far today'},'the divers line in English, every wording');
    eq(e.stand,{pct:'Más hondo que el 80% de los buzos de hoy hasta ahora','1st':'Puesto 1 de 4 buzos de hoy hasta ahora','2nd':'Puesto 2 de 4 buzos de hoy hasta ahora','3rd':'Puesto 3 de 6 buzos de hoy hasta ahora','4th':'Puesto 4 de 10 buzos de hoy hasta ahora','10th':'Puesto 10 de 10 buzos de hoy hasta ahora'},'the divers line in Spanish, every wording');
    eq(E.standNone,['',''],'no line for nobody else');
    // help paragraphs: every rich one swapped, none left as its English innerHTML
    ok(es.cp.menuHtml.every((h,i)=>h!==en.cp.menuHtml[i]),'every rich help paragraph in the menu is swapped');
    ok(Object.keys(E.help).filter(k=>/li/.test(k)).every(k=>E.help[k]!==e.help[k]),'every help overlay paragraph is swapped');
    ok(/de 10 a 100/.test(e.menu['#howMenu li[0]'])&&/valen 10/.test(e.menu['#howMenu li[1]'])&&/Lecho marino \(100\)/.test(e.menu['#howMenu li[2]'])&&/Quisiste decir/.test(e.menu['#howMenu li[3]'])&&/10\.935 m/.test(e.menu['#howMenu li[4]']),'the rewritten help is in Spanish');
    ok(/son nuestras\. Más respuestas/.test(e.menu['#menu .foot'])&&/revisadas a mano/.test(e.menu['#howMenu li[1]'])&&/GeoNames \(geonames\.org, CC BY 4\.0\)/.test(e.menu['#menu .foot'])&&/GeoNames \(geonames\.org, CC BY 4\.0\)/.test(E.menu['#menu .foot']),'the footer credit, with GeoNames still credited');
    eq(en.errors.concat(es.errors),[],'no console errors in either language');
    if(process.env.DW_DUMP)console.log(JSON.stringify({en:en.cp,es:es.cp},null,1));
  }finally{await browser.close();srv.stop()}
  done('s3-spanish '+SIZE);
})().catch(e=>{console.error(e);process.exit(1)});
