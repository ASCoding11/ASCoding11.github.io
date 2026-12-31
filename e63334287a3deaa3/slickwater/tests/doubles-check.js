// Nobody meets their own double (js/crowd.js, pick and wash): how many pairs within 15 m share a body, and how many of those also share clothes and hair.   node tests/play.js tests/doubles-check.js
await ev(async () => { await __RP__.start('new'); if (RP.Run.cur) RP.Run.quit(); RP.Events.off = true; RP.Clock.day = 3; RP.Clock.set(17.5); await RP.Chars.loadLate(); });
log(await ev(() => RP.Chars.KINDS.guest.length + ' bodies'));
// (the first round is the first minute of a game, while the bodies are still arriving: told, not judged. The two after it have them all)
for (const [n, x, z] of [['while loading', 0, 0], ['Sixth Avenue', 236, -345], ['Times Square', 0, 0]]) {
  if (n !== 'while loading') log(await ev(async () => { let a = -1, same = 0, i = 0; RP._noDraw = true; for (; i < 600 && same < 25; i++) { __RP__.step(4); await new Promise(f => setTimeout(f, 20)); const b = Object.keys(RP.Crowd.shapes).length; same = b === a ? same + 1 : 0; a = b; } return a + ' far shapes ready'; }));
  const r = await ev(async ([x, z]) => { const s = RP.Roads.snap(x, z); await __RP__.go(s.x, s.z, s.yaw); RP._noDraw = true; for (let i = 0; i < 60; i++) { __RP__.step(4); await new Promise(f => setTimeout(f, 20)); } __RP__.sim(900);
    const L = RP.Crowd.list, still = h => h.speed < 0.2; let pairs = 0, body = 0, same = 0, stood = 0, sameStood = 0, who = []; for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j], d = Math.hypot(a.pos.x - b.pos.x, a.pos.z - b.pos.z); if (d > 15 || RP.Chars.BODIES[a.body].job) continue; pairs++; if (a.body !== b.body) continue; body++; const t = RP.Crowd.likes(a.body)[a.tint][b.tint] > 0.6; if (t) same++; if (still(a) && still(b)) { stood++; if (t) { sameStood++; who.push(a.body + ' ' + a.act + ' ' + b.act + ' ' + d.toFixed(1)); } } }
    RP._noDraw = false; return { people: L.length, bodies: new Set(L.map(h => h.body)).size, pairs, body, same, stood, sameStood, who: who.slice(0, 5) }; }, [x, z]);
  // (two dyes that look alike, RP.Crowd.likes, count as the same clothes)
  // (235 people out of some 40 bodies who walk through each other: 3.5% of the pairs in Times Square is what chance gives. What must not happen is two alike)
  log(n, JSON.stringify(r)); if (n === 'while loading') continue; ok('few share a body with somebody near', r.body < r.pairs * 0.06); ok('nobody who stands or sits near shares body, clothes and hair', r.same <= 2 && !r.sameStood);
}
