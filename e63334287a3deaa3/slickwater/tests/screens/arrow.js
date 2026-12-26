// The arrow over the goal never lies on the subtitles, wherever the goal is.   node tests/play.js tests/screens/arrow.js   (TOUCH=1 W=844 H=390)
await ev(async () => { await __RP__.start('new'); if (RP.Run.cur) RP.Run.quit(); for (let i = 0; i < 6; i++) __RP__.sim(15); });
const r = await ev(() => {
  let seen = 0, hit = 0, near = 0, goal = null; RP._noDraw = true; Object.defineProperty(RP.Gps, 'goal', { configurable: true, get: () => goal, set: () => {} });
  for (let i = 0; i < 40; i++) {   // goals 12 m away, all over the lower half of the picture
    const c = RP.R.camera, v = new THREE.Vector3((i % 8 - 3.5) * 0.2, -0.95 + Math.floor(i / 8) * 0.12, 0.5).unproject(c).sub(c.position).normalize().multiplyScalar(18).add(c.position); goal = { x: v.x, y: v.y - 1.6, z: v.z };
    RP.emit('line', { name: 'Nell', who: 'nell', via: 'phone', text: 'The door, hon. Knock, wait, look patient. Then do what your father taught you.' }); __RP__.sim(2);
    const om = document.getElementById('objMark'), s = document.querySelector('#subs>*'); if (!om.classList.contains('on') || !s) continue; seen++;
    const q = s.getBoundingClientRect(), k = [...om.children].map(e => { if (!e.textContent) return e.getBoundingClientRect(); const g = document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect(); }).filter(b => b.width); if (k.some(b => b.left < q.right - 1 && b.right > q.left + 1 && b.top < q.bottom - 1 && b.bottom > q.top + 1)) hit++;
    if (k.some(b => b.bottom > q.top - 60)) near++;
  }
  RP._noDraw = false; return { seen, hit, near };
}); log(JSON.stringify(r)); await ev(() => __RP__.sim(2)); await shot('arrow');
ok('the arrow was there, also down by the words', r.seen > 20 && r.near > 0); ok('and never on them', r.hit === 0);
