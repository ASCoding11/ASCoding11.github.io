// Wet Paint: whole rounds as the guard, by a script that walks from one of the three paintings to the next, answers the radio, goes to a witness less than
// 15 m away and then to the room they name, and arrests whoever it sees at it, with the eyes and the slips of a person. Not a pass-or-fail test: it prints how often it catches both thieves.
//   python3 -m http.server 8123 (repo root), then NODE_PATH=$(npm root -g) node e63334287a3deaa3/wet-paint/tests/guards.js <rounds> <level 0 to 3> [seed]
//   NEW=1: a newcomer who only does what the screen says. The habits, all of them guesses at a person:
//     - goes where the card sends them (the radio, then a witness, then the room the witness named), otherwise walks between the three paintings
//     - follows wet footprints it can see within 8 m, to the newest one
//     - knows only the telltales the hints name: drawing, painting, hands on a picture, running, a staff room
//     - sees them up to 8 m off and takes about 1.7 seconds to notice (the practised one: 12 m, 0.8 s); what the game marks (job.spots, first two levels) as fast as the practised one
//     - arrests nobody they haven't seen at it
//   LAG=0.5: sees everybody where they were half a second ago, as somebody with slow hands does; WALK=1: walks up to them instead of running
//   NEW=2: the same, but arrests the first person in the clothes the witness named, in that room, until told that this proves nothing (once a round)
//   Both of them check that the prompt names the right clothes before arresting, so only somebody dressed the same can fool them
//   December 2026, TWIST=none, NEW=1, 60 rounds a level: LAG=1 100%, 75%, 43%, 17%; LAG=0.5 on levels 2 and 3 90%, 72%. Before the !, the hints and the footprints, a newcomer who sees everybody at once won 6% on level 1
//   TWIST=party (js/twists.js) plays every round with that twist, TWIST=none without any; DEAF=1: one who never asks a witness, like somebody who hasn't understood them yet
const { chromium } = require('playwright'), BASE = process.env.BASE || 'http://localhost:8123', N = +process.argv[2] || 10, LV = +process.argv[3] || 0, SEED = +process.argv[4] || 1;
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 400, height: 240 } }); p.on('pageerror', e => console.log('ERR', e.message));
  await p.addInitScript(() => { delete Element.prototype.requestPointerLock; window.requestAnimationFrame = () => 0; localStorage.setItem('wetpaint:levels', JSON.stringify({ thief: [1, 1, 1, 1], guard: [1, 1, 1, 1] })); });
  await p.goto(BASE + '/e63334287a3deaa3/wet-paint/'); await p.waitForFunction(() => window.WP && WP.museum, null, { polling: 100, timeout: 60000 }); await p.evaluate(() => { AutoRes.off(); return Promise.all(Object.keys(WP.PAINTINGS).map(k => new Promise(r => { if (WP.ART.loaded(k)) r(); else { WP.ART.when(k, r); setTimeout(r, 20000); } }))); });
  const r = await p.evaluate(async ({ N, LV, SEED, TW, ASK, NEW, LAG, WALK }) => {
    let sd = SEED; const rnd = () => { sd = sd + 0x6D2B79F5 | 0; let t = Math.imul(sd ^ sd >>> 15, 1 | sd); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; Math.random = rnd;
    const M = WP.museum, J = M.job, K = M.keys, F = M.crowd.floor, MAP = WP.MAP, dt = 1 / 20, R = { win: 0, n: 0, time: 0, wrong: 0, stolen: 0 }, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
    const PAST = q => LAG ? q.__was[0] : q;
    for (let g = 0; g < N; g++) {
      await new Promise(r => setTimeout(r, 20));      // let the browser tidy up between rounds
      sd = SEED * 1000 + g; WP.twist.only = TW || 'none'; J.list(); document.getElementById('sideGuard').click(); document.querySelectorAll('#levels button')[LV].click(); J.start();
      const tw = J.twist, dark = tw && tw.dark, shut = tw && tw.shut; let path = null, k = 1, tx = 99, tz = 99, old = 0, at = 0, wait = 0, who = null, lost = 0, t = 0, there = 0, yaw = Math.PI, tip = null, guess = null, had = null;
      const walk = (x, z, run) => { if (Math.hypot(tx - x, tz - z) > 0.5 || old++ > 30) { tx = x; tz = z; old = 0; const w = F.route('guard', M.pos.x, M.pos.z, x, z); path = w && w.pts; k = 1; } let q = [x, z]; if (path) { while (k < path.length - 1 && Math.hypot(path[k][0] - M.pos.x, path[k][1] - M.pos.z) < 0.4) k++; if (k < path.length - 1) q = path[k]; } yaw = Math.atan2(q[0] - M.pos.x, q[1] - M.pos.z); K.up = true; K.run = !!run; return Math.hypot(x - M.pos.x, z - M.pos.z); };
      const see = p => { const d = Math.hypot(p.x - M.pos.x, p.z - M.pos.z), here = MAP.at(p.x, p.z), far = 12 * (dark && here && here.id === dark ? WP.twist.DIM : 1); return d < far && (d < 1.2 || Math.abs(wrap(Math.atan2(p.x - M.pos.x, p.z - M.pos.z) - yaw)) < 0.8) && J.line(M.pos.x, M.pos.z, p.x, p.z); };
      const guilty = p => { const h = MAP.at(p.x, p.z); return p.pad || p.easel || (p.ctl && p.ctl.anim === 'reach') || (h && (h.staff || h.id === shut)) || (p.ctl && p.go > 2.4 && M.crowd.wild <= 0) || !!(J.prints && J.prints.on(p)); };
      const fresh = () => { const L = J.prints ? J.prints.list : []; for (let i = L.length - 1; i >= 0; i--) { const d = Math.hypot(L[i].x - M.pos.x, L[i].z - M.pos.z); if (L[i].age > LAG && d < 8 && d > 0.7 && !L[i].who.jailed && Math.abs(wrap(Math.atan2(L[i].x - M.pos.x, L[i].z - M.pos.z) - yaw)) < 0.8 && J.line(M.pos.x, M.pos.z, L[i].x, L[i].z)) return L[i]; } return null; };
      while (t < 900 && J.state === 'on') {
        M.crowd.people.forEach(q => { (q.__was = t < 0.1 ? [] : q.__was || []).push({ x: q.x, z: q.z }); if (q.__was.length > 1 + LAG / dt) q.__was.shift(); });
        t += dt; K.act = K.up = K.run = false; const V = M.crowd.people.filter(p => !p.guard && !p.gone && !p.jailed && !(p.ctl && p.ctl.anim === 'caught'));
        if (who && (who.jailed || (who.ctl && who.ctl.anim === 'caught'))) who = null;
        if (!who || (who !== guess && !guilty(who) && !(who.go > 2.4))) { const s = V.filter(p => guilty(p) && see(p) && (!NEW || Math.hypot(p.x - M.pos.x, p.z - M.pos.z) < 8 || J.spots.some(q => q.p === p))).sort((a, b) => Math.hypot(a.x - M.pos.x, a.z - M.pos.z) - Math.hypot(b.x - M.pos.x, b.z - M.pos.z))[0]; if (s && rnd() < (NEW && !J.spots.some(q => q.p === s) ? 0.03 : 0.06)) { who = s; lost = 0; } }      // it takes a moment to notice
        // the newcomer, in the room the witness named: the nearest one in those clothes will do
        if (NEW === 2 && !guess && !who && J.heard && J.time - J.heard.heard < 25 && J.arrests > 1 && there > 1) { const s = V.filter(p => p.id === J.heard.id && see(p) && (MAP.at(p.x, p.z) || {}).id === J.heard.at).sort((a, b) => Math.hypot(a.x - M.pos.x, a.z - M.pos.z) - Math.hypot(b.x - M.pos.x, b.z - M.pos.z))[0]; if (s) { who = s; lost = 0; there = 9; guess = s; } }
        if (who) { const at = PAST(who); if (see(who)) lost = 0; else lost += dt; const d = walk(at.x, at.z, !WALK || Math.hypot(who.x - M.pos.x, who.z - M.pos.z) > 8.5 || who.go > 2.4); if (d < 1.4) { yaw = Math.atan2(at.x - M.pos.x, at.z - M.pos.z); K.act = (!J.hands || J.hands.id === who.id) && (!had || !J.hands || J.hands === had); if (d < 0.9) K.up = false; } if (lost > 2.2) who = null; }
        else if (fresh()) { const q = fresh(); walk(q.x, q.z, true); }      // wet footprints: along them, to the newest in sight
        else if (J.tip && J.tip.till > J.time && !(tip === J.tip && wait > 1)) { if (tip !== J.tip) { tip = J.tip; wait = 0; } const m = F.places.filter(q => q.room === tip.room && !q.shut)[0] || F.posts.filter(q => q.room === tip.room)[0] || tip; if (walk(m.x, m.z, true) < 1) { K.up = false; wait += dt; yaw += dt * 3; } }
        else if (ASK && J.clues.some(c => !c.p.gone && Math.hypot(c.p.x - M.pos.x, c.p.z - M.pos.z) < 15 && J.time - c.t > 1.5)) { const c = J.clues.filter(c => !c.p.gone).sort((a, b) => Math.hypot(a.p.x - M.pos.x, a.p.z - M.pos.z) - Math.hypot(b.p.x - M.pos.x, b.p.z - M.pos.z))[0]; walk(c.p.x, c.p.z, true); there = 0; }
        else if (ASK && J.heard && J.time - J.heard.heard < 25 && there < 4) { const m = F.places.filter(q => q.room === J.heard.at && !q.shut)[2] || F.places[0]; if (walk(m.x, m.z, true) < 1 || old > 29) { K.up = false; there += dt; yaw += dt * 2.4; } }
        else { const w = J.wanted[at % 3], s = F.places.filter(q => q.room === w.p.room && !q.shut)[(at * 7) % 5] || F.places[0]; if (walk(s.x, s.z, false) < 0.6 || old > 29) { K.up = false; wait += dt; yaw += dt * 1.6; if (wait > 4) { wait = 0; at++; } } }
        had = J.hands; M.face(yaw, 0); M.step(dt);
      }
      K.act = K.up = K.run = false; R.n++; if (J.state === 'won') R.win++; R.time += J.time; R.wrong += 3 - J.arrests - J.rogues().list.filter(q => q.caught).length; R.stolen += J.info().out;
    }
    R.time = Math.round(R.time / R.n); R.wrong = +(R.wrong / R.n).toFixed(2); R.stolen = +(R.stolen / R.n).toFixed(2); return R;
  }, { N, LV, SEED, TW: process.env.TWIST || '', ASK: !process.env.DEAF, NEW: +process.env.NEW || 0, LAG: +process.env.LAG || 0, WALK: !!process.env.WALK });
  console.log((process.env.TWIST || 'none').padEnd(8), 'level', LV + 1, 'won', r.win + '/' + r.n, '(' + Math.round(100 * r.win / r.n) + '%)', JSON.stringify(r)); await b.close();
})();
