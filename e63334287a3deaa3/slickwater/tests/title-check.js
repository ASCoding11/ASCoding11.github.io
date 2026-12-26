// The title of a job and the plate of its goal never lie over each other, at any computer size, in every job. LANG=es for Spanish.
//   node tests/play.js tests/title-check.js
await ev(() => { RP._noDraw = true; }); await ev(() => __RP__.start('new')); await ev(() => __RP__.sim(30));
const jobs = await ev(() => RP.missions.order.map(id => { const d = RP.missions.list[id]; const s = d.steps[0], v = x => typeof x === 'function' ? '' : x || ''; return [d.kind, d.num, d.title, v(s.text), v(s.sub || s.hint)]; }));
log(jobs.length + ' jobs');
for (const [w, h] of [[640, 360], [844, 390], [960, 540], [1280, 720], [1366, 768], [1440, 900], [1920, 1080]]) {
  await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(300); const bad = [];
  for (const j of jobs) for (const first of [0, 1]) {
    const r = await ev(([j, first]) => {
      const H = RP.HUD, show = [() => H.card(j[0] === 'heist' ? 'Heist' : j[0] === 'side' ? 'Side job' : RP.t('Mission {n}', { n: j[1] }), j[2], '', 9), () => H.objective(j[3] || 'Get there', j[4])]; H.el.card.classList.remove('on'); H.cardT = 0; H.obj.text = ''; H.obj.next = null; H.obj.swapT = 0;
      document.querySelectorAll('#card,#card *,#objective,#objective *').forEach(e => { e.style.transition = 'none'; }); show[first](); show[1 - first](); const q = H.el.card.getBoundingClientRect(), a = { left: q.left, right: q.right, top: q.top, bottom: Math.max(...[...H.el.card.children].filter(e => e.textContent.trim()).map(e => e.getBoundingClientRect().bottom)) }, b = H.el.objective.getBoundingClientRect(), m = document.getElementById('minimap').getBoundingClientRect();
      return { over: Math.min(a.right, b.right) > Math.max(a.left, b.left) && Math.min(a.bottom, b.bottom + 10) > Math.max(a.top, b.top) + 1, map: a.bottom > m.top + 1 && a.top < m.bottom && a.left < m.right, a: [a.top, a.bottom].map(Math.round), b: [b.top, b.bottom].map(Math.round), m: Math.round(m.top) };
    }, [j, first]); if (r.over || r.map) bad.push(j[2] + (r.over ? ' over the goal' : ' over the map') + ' title ' + r.a + ' goal ' + r.b + ' map ' + r.m);
  }
  ok(w + ' x ' + h + (bad.length ? ': ' + [...new Set(bad)].slice(0, 4).join(' | ') : ''), !bad.length);
}
