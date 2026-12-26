// The radio's strip never covers the goal, the next turn or the street's name.   W=960 H=540 OUT=/tmp/r_ node tests/play.js tests/screens/strip.js
const is = (n, ok, x) => log((ok ? 'ok   ' : 'BAD  ') + n + (x == null ? '' : '  ' + JSON.stringify(x)));
await ev(async () => { await __RP__.start('new'); __RP__.sim(30); RP.Radio.next(1); __RP__.sim(2); });
const r = await ev(() => {
  const o = document.getElementById('objective'); o.className = 'on'; o.querySelector('b').textContent = 'Leave the diner by the back and get to the garage'; o.querySelector('span').textContent = 'Nobody may follow you. If they do, lose them first, then come in from the side street.';
  const g = document.getElementById('radioTag'); g.classList.add('on'); g.style.transition = 'none';
  const a = g.getBoundingClientRect(), hits = ['#objective b', '#objective span', '#way', '#here'].filter(q => { const e = document.querySelector(q); if (!e) return false; const b = e.getBoundingClientRect(); return b.width && a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top; });
  return { says: g.textContent, tag: [a.left, a.top, a.right, a.bottom].map(Math.round), goal: Math.round(o.getBoundingClientRect().bottom), hits, inside: a.left >= 0 && a.right <= innerWidth };
});
is('the strip stands clear', !r.hits.length && r.inside, r); await shot('strip');
