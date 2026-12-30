// The goal's mark steps round every button and word: all the way round in a car, on a phone.   W=844 H=390 TOUCH=1 OUT=/tmp/k_ node tests/play.js tests/screens/mark.js
await ev(async () => { await __RP__.start('new'); if (RP.Run.cur) RP.Run.quit(); __RP__.sim(20); });
let bad = 0, n = 0;
for (let i = 0; i < 12; i++) { await ev(i => { const p = RP.G.player, a = i * Math.PI / 6; RP.Gps.goal = null; RP.G.objPos = { x: p.pos.x + Math.sin(a) * 45, y: p.pos.y, z: p.pos.z + Math.cos(a) * 45 }; __RP__.step(10, 0.05); }, i);
  const r = await ev(() => { const M = [...document.querySelectorAll('#objMark')].filter(e => e.classList.contains('on')).map(e => { let a=1e9,b=1e9,c=-1e9,d=-1e9; [e, ...e.querySelectorAll('*')].forEach(q => { const r = q.getBoundingClientRect(); if (!r.width) return; a=Math.min(a,r.left);b=Math.min(b,r.top);c=Math.max(c,r.right);d=Math.max(d,r.bottom); }); return [a,b,c,d]; })[0]; if (!M) return null;
    return { M: M.map(Math.round), on: ['radioBtn','speed','minimap','tUse','tPause','tTel','tSwitch','tGo','tStop','tFire','tAim','tMap','radioTag','way'].filter(id => { const e = document.getElementById(id); if (!e || !e.offsetWidth || +getComputedStyle(e).opacity < 0.1) return false; const r = e.getBoundingClientRect(); return r.left < M[2] - 3 && r.right > M[0] + 3 && r.top < M[3] - 3 && r.bottom > M[1] + 3; }) }; });
  if (r) { n++; if (r.on.length) { bad++; log(i + ' ' + JSON.stringify(r)); await shot('mk' + i); } } }
ok(n + ' views, ' + bad + ' with the mark on a button', n > 6 && !bad);
