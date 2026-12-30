// On the last street before City Hall the game says how to honk, once.   PAD=1 with a gamepad   TOUCH=1 W=844 H=390 OUT=/tmp/h_ node tests/play.js tests/screens/horn.js
if (process.env.PAD) await ev(() => { window.PADTEST = 1; });
await ev(async()=>{await __RP__.start('new');if(RP.Run.cur)RP.Run.quit();RP.Run.start('borrowed-time',RP.missions.list['borrowed-time'].steps.findIndex(s=>s.id==='hall'));for(let i=0;i<8;i++){__RP__.sim(6);await new Promise(r=>setTimeout(r,60));}
 if(window.PADTEST){const b=Array.from({length:17},()=>({pressed:false,value:0}));navigator.getGamepads=()=>[{id:'test',index:0,connected:true,mapping:'standard',axes:[0,0,0,0],buttons:b}];b[7].pressed=true;b[7].value=1;__RP__.sim(20);b[7].pressed=false;b[7].value=0;}
 RP.Story.lock&&RP.Story.lock(false);const v=RP.G.player.vehicle;await __RP__.go(813,5080,0);const q=RP.Roads.snap(813,5080,0);RP.Story.put(v,{x:q.x,y:q.y,z:q.z,yaw:q.yaw});RP.Story.sit(v);for(let i=0;i<60;i++){__RP__.sim(20);if(RP.Hints.cur==='horn')break;}});
log(await ev(()=>JSON.stringify({d:[RP.G.player.pos.x|0,RP.G.player.pos.z|0],v:!!RP.G.player.vehicle,cur:RP.Hints.cur&&(RP.Hints.cur.id||RP.Hints.cur),h:document.getElementById('hint').innerText,step:RP.Run.cur&&RP.Run.cur.step})));await shot('h');
ok('it says how to honk',await ev(()=>/onk|bocina/i.test(document.getElementById('hint').innerText)));
await ev(()=>{RP.emit('horn');__RP__.sim(30)});ok('and is quiet afterwards',await ev(()=>!/onk|bocina/i.test((document.querySelector('#hint.on')||{innerText:''}).innerText)));
