// The wedding speech: how to change over is said, the lock has a prompt that works by holding, the couple's car is marked until you sit in it.   TOUCH=1 W=844 H=390 LANG=es OUT=/tmp/s_ node tests/play.js tests/screens/speech.js
const at=async s=>{await ev(async s=>{if(!window.beg){window.beg=1;await __RP__.start('new');}if(RP.Run.cur)RP.Run.quit();await __RP__.go(584,3080,0);RP.Run.start('wedding-cake',RP.missions.list['wedding-cake'].steps.findIndex(q=>q.id===s));for(let i=0;i<10;i++){__RP__.sim(6);await new Promise(r=>setTimeout(r,60));}},s);};
const say=()=>ev(()=>JSON.stringify({o:document.getElementById('objective').innerText.replace(/\n+/g,' | '),pr:RP.HUD.interact,use:(document.getElementById('tUse')||{}).innerText,goal:RP.Marks.all.goal&&[RP.Marks.all.goal.x|0,RP.Marks.all.goal.z|0],who:RP.G.player.who,may:RP.HUD.maySwap(),hint:document.getElementById('hint').className+document.getElementById('hint').innerText,m:document.getElementById('meters').innerText}));
await at('speech');log(await say());await shot('a');
let n=0;while(n++<40&&!(await ev(()=>RP.Run.cur.speaking)))await ev(()=>{__RP__.sim(60)});
await ev(()=>__RP__.sim(120));log(await say());
await ev(()=>{RP.Story.be('mara',RP.Run.cur.lock);__RP__.sim(90)});log(await say());await shot('b');
ok('a prompt at the lock',await ev(()=>!!RP.HUD.interact));const a=await ev(()=>RP.Run.cur.pin+RP.Run.cur.pins);await ev(()=>{__RP__.press('interact',true);__RP__.sim(120);__RP__.press('interact',false)});ok('holding it works the lock',await ev(a=>RP.Run.cur.pin+RP.Run.cur.pins>a+.1,a));
await at('getaway');await ev(()=>{const p=RP.G.player;if(p.vehicle)RP.Vehicles.exit(p);const t=RP.Run.cur.cars.limo;__RP__.sim(150)});log(await say());
await ev(async()=>{const c=RP.Run.cur.cars.limo;RP.Player.setState(RP.G.player,'move');await __RP__.go(584,3060,0);__RP__.sim(60)});log(await say());await shot('c');ok('the car is marked',await ev(()=>!!RP.Marks.all.goal));
await ev(()=>{RP.Story.sit(RP.Run.cur.cars.limo);__RP__.sim(30)});ok('and not once you sit in it',await ev(()=>!RP.Marks.all.goal));
