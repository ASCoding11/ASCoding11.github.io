// From the title into the city: the picture with its count is up at once, the bar only goes on, and how long each part takes.   node tests/play.js tests/screens/begin.js
const go = how => ev(async how => { const L = window._l = [], t0 = performance.now(), f = document.getElementById('fade'); let on = true; const see = () => { const s = document.getElementById('fadeSay').textContent, b = +document.getElementById('fadeBar').style.transform.replace(/[^\d.]/g, ''), a = L[L.length - 1]; if (!a || a[1] !== s) L.push([Math.round(performance.now() - t0), s, b, f.classList.contains('slow')]); if (on) setTimeout(see, 20); };
  const done = __RP__.start(how); see(); await done; on = false; return { ms: Math.round(performance.now() - t0), L, dark: f.classList.contains('on') }; }, how);
await p.waitForTimeout(+process.env.REST || 6000);   // (somebody reads the title)
await ev(() => { const C = RP.Run.cast; window._c = []; RP.missions.list[RP.missions.order[0]].people.forEach(n => _c.push(n + ' ' + RP.Chars.has(n))); }); log((await ev(() => _c)).join(', '));
const run = go('new'); await p.waitForTimeout(1500); await shot('begin'); await p.waitForTimeout(1500); await shot('begin2'); const r = await run; log(JSON.stringify(r));
ok('the picture is there at once', r.L.every(q => q[3])); ok('the bar only goes on', r.L.every((q, i) => !i || q[2] >= r.L[i - 1][2])); ok('and it goes when the city stands', !r.dark); await ev(() => __RP__.step(3)); await shot('after');

// far from everything already built: the blocks are counted
const far = await ev(async () => { const L = []; let on = true; const see = () => { const s = document.getElementById('fadeSay').textContent; if (L[L.length - 1] !== s) L.push(s); if (on) setTimeout(see, 10); }; const d = __RP__.go(1200, 5200, 0); see(); await d; on = false; return L; }); log(far.join(' | ')); ok('blocks are counted', far.some(s => /\d+ (of|de) \d+/.test(s)));
