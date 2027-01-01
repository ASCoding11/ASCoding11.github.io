// A scene that holds you, watched and skipped (js/story/skip.js): afterwards everything has to be the same: the step, what the story knows, where you stand, the camera, the controls.
//   ONLY=golden-gull,evidence node tests/play.js tests/skip-check.js     some missions; LANG=es shows the slides in Spanish; PICS=1 a picture of every slide
// The dark of a cut takes its 0.4 s here as it does for a player, so what a skip would leave out by running ahead of a cut shows up.
const HELD = { 'borrowed-time': ['out', 'home'], 'lunch-rush': ['chair', 'end'], 'wedding-cake': ['end'], 'slow-tail': ['end'], 'golden-gull': ['plan', 'end'], 'shopping-list': ['end'], 'keep-it-running': ['end'], evidence: ['booking', 'marlow', 'cell', 'end'], 'forty-seven': ['plan', 'steps', 'end'], 'dust-to-dust': ['wall'], 'last-stop': ['end'], 'safe-deposit': ['plan'], 'three-stories': ['tell', 'garage'], 'closing-time': ['diner'], 'the-viewing': ['terrace', 'board'], 'the-quiet-room': ['plan', 'sandwich', 'four', 'street', 'tin'], 'bounty-soup': ['end'], 'favour-stamp': ['end'], 'lost-property': ['home'] };
const only = process.env.ONLY ? process.env.ONLY.split(',') : Object.keys(HELD);
await ev(async () => {
  const R = __RP__, K = RP.Story, T = RP.Talk, G = RP.G, H = RP.HUD; await R.start('new'); await RP.Chars.loadLate(); if (RP.Run.cur) RP.Run.quit(); if (RP.Rooms) RP.Rooms.now = true;
  let dip = null; H.fade = fn => { const d = dip = { fn }; RP.after(0.42, () => { if (dip !== d) return; dip = null; if (fn) fn(); }); }; H.fading = () => !!dip;
  const noise = []; RP.on('line', l => { if (l) noise.push(l.name + ': ' + l.text); });
  window.PLAY = async (id, step, skip) => {
    const list = RP.missions.list[id], at = list.steps.findIndex(s => s.id === step); if (at < 0) return { bad: 'no step ' + step }; for (let w = 0; (K.going || G.loading) && w < 1500; w++) { R.tick(); await new Promise(q => setTimeout(q, 20)); }   /* (a cut to a room is let finish first) */ if (RP.Run.cur) RP.Run.quit(); R.sim(30); T.hush(); dip = null; const st = RP.part('story', { flags: {} }); st.flags = {}; T.forget(id); RP.Clock.set(12);
    let a = list.at; a = typeof a === 'function' ? a() : RP.PLACES[a] || a; const s0 = RP.Roads.snap(a.x, a.z); await R.go(s0 ? s0.x : a.x, s0 ? s0.z : a.z, 0); R.sim(5); noise.length = 0; RP.Run.start(id, at);
    const mm = RP.Run.cur, t0 = G.time, slides = [], out = {}; let t = 0, was = false, free = 0, held = 0, presses = 0, still = 0; if (!mm) return { bad: 'did not start' };
    for (let i = 0, w = 0; i < 60 * 150; i++) {
      if (G.loading && w++ < 14000) { await new Promise(q => setTimeout(q, 15)); R.tick(); i--; continue; }
      const s = T.scene(), c = T.choice; let key = null; if (T.slide()) { still++; const e = document.getElementById('slide'); if (!was) slides.push([...e.querySelectorAll('section p')].map(p => p.textContent).join(' | ')); was = true; if (still === 40 && window.PIC && skip) return { pic: true, i: slides.length }; if (still > 40) { key = 'jump'; still = 0; } } else { was = false; still = 0; if (s && !c && i % 12 === 0) { key = skip ? 'jump' : 'interact'; presses++; } }
      if (c && c.time - c.left > 0.5 || c && !c.time && i % 40 === 0) T.pick(c.def); if (key) R.press(key, true); RP._noDraw = true; R.tick(); RP._noDraw = false; if (key) { R.press(key, false); RP._noDraw = true; R.tick(); RP._noDraw = false; }
      if (K.locked) held++; if (!held && i > 60 * 45) break; free = held > 20 && !K.locked && !T.busy(1) && !dip ? free + 1 : 0; if (!RP.Run.cur || G.over || RP.Run.cur.step !== at && !K.locked && free > 60 || free > 240) break; if (K.going || K.black() || RP.Rooms && RP.Rooms.list.some(r => r.st === 'coming' && r.d < 12)) await new Promise(q => setTimeout(q, 15));   // (a room's file only arrives while nothing else runs)
    }
    const p = G.player, cur = RP.Run.cur; return { slides, held, after: cur ? cur.def.steps[cur.step].id : 'over', lost: G.over ? RP.Run.why || true : false, flags: JSON.stringify(Object.entries(T.flags).sort()), kept: JSON.stringify(Object.entries(st.flags).sort()), said: Object.keys(mm.said).sort().join(' '), who: p.who, pos: [p.pos.x, p.pos.y, p.pos.z].map(v => +v.toFixed(1)), shot: document.body.classList.contains('shot'), locked: !!K.locked, still: !!G.still, slide: !!document.querySelector('#slide.on'), hour: +(RP.Clock.h || 0).toFixed(1), time: +(G.time - t0).toFixed(0), lines: noise.length, talk: T.run && T.run.key, men: Object.keys(mm.men).sort().join(' ') };
  };
});
let n = 0, saved = 0;
for (const id of only) for (const step of (process.env.STEP || '').split(',').filter(Boolean).length ? process.env.STEP.split(',') : HELD[id] || []) {
  const t1 = Date.now(), a = await ev(q => PLAY(q[0], q[1], false), [id, step]), b = await ev(q => PLAY(q[0], q[1], true), [id, step]), w = id + ' ' + step; if (a.bad || b.bad) { ok(w + ': ' + (a.bad || b.bad), false); continue; } if (a.lost || b.lost) { ok(w + ': lost, ' + a.lost + ' / ' + b.lost, false); continue; } if (!a.held) { log('       ' + w + ' does not hold you when it is begun from here'); continue; } n++; saved += a.time - b.time;
  const diff = ['after', 'lost', 'flags', 'kept', 'said', 'who', 'shot', 'locked', 'men'].filter(k => a[k] !== b[k]).map(k => k + ' ' + a[k] + ' / ' + b[k]); if (Math.hypot(...a.pos.map((v, i) => v - b.pos[i])) > 2.5) diff.push('pos ' + a.pos + ' / ' + b.pos);
  ok(`${w}: ${a.time} s watched, ${b.time} s skipped, ${b.lines} of ${a.lines} lines said, then ${b.after}, ${((Date.now() - t1) / 1000).toFixed(0)} s` + (diff.length ? ' DIFFERENT ' + diff.join('; ') : ''), !diff.length && !b.still && !b.slide && !b.locked && a.lines > 0 && b.lines < a.lines); b.slides.forEach(s => log('       ' + s));
}
log(n + ' held steps, ' + saved + ' s less when skipped');
