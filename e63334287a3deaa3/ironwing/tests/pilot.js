#!/usr/bin/env node
/* WWII: Ironwing: how hard is it? A scripted pilot who flies like a person, first tries only, and how many of them he wins. Not a check that passes or fails: numbers to
   set a mission by. Serve the repo root as for play.js, then

     node e63334287a3deaa3/ironwing/tests/pilot.js                          every mission on Regular, 8 tries
     node e63334287a3deaa3/ironwing/tests/pilot.js reefraid,narrows 0 16    these two on Recruit, 16 tries (DIFF 0, 1, 2; SEED=100 for other seeds; V=1 for each flight)

   He sees everything 0.3 s late, his aim wanders by about a degree and turns no faster than a hand turns it, he starts to pull up 0.8 s after PULL UP and pulls harder while it stays, breaks when somebody
   is behind him, goes home when he is badly hurt or empty, and does what the orders say, one thing after another. He uses the game's own inputs (the circle, W and S, Space, B, R, L) and
   gets no help but what a player gets. Chance plays a large part: go by sixteen tries or more. */
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:8765', ALL = ['dawnstrike', 'atoll', 'longreach', 'fleetshield', 'reefraid', 'blackwater', 'thunderhead', 'narrows', 'lastlight'];
const ids = process.argv[2] && process.argv[2] !== 'all' ? process.argv[2].split(',') : ALL, diff = +(process.argv[3] || 1), tries = +(process.argv[4] || 8), seed0 = +(process.env.SEED || 1);

async function fly([id, diff, seed]) {
  const V = THREE.Vector3, P = IW.player, M = IW.mission, U = IW.units, I = IW.input, D = Math.PI / 180, C = IW.clamp, W = IW.world;
  Math.random = IW.rng(seed * 7919 + 13); const rnd = IW.rng(seed * 104729 + 7); IW.save.diff = diff; await __IW__.start(id, 0); __IW__.step(5);
  const late = [], aim = P.fwd(new V()).clone(), key = (a, on) => { if (on !== !!I.held(a)) I.sim(a, on); }, tap = a => { I.sim(a, true); __IW__.step(1); I.sim(a, false); };
  let nx = 0, ny = 0, tgt = null, think = 0, brk = 0, brkDir = null, out = 0, outDir = null, pull = 0, fireFor = 0, rkt = 0, landing = false, low = 0, runs = 0, ridge = -9, bombAt = 0, ring = null; const log = {};
  const warn = () => { if (P.pullUp) return P.pullUp(); const g = Math.max(0, W.landAt(P.pos.x, P.pos.z)); return P.vel.y < -12 && (P.pos.y - g) / -P.vel.y < 5; };
  const FJ = [[-400, 5200], [300, 7800], [-600, 9600], [350, 11300], [-150, 12800], [500, 13900]], posOf = m => m && (m.pos || m);
  const foes = () => U.planes.filter(e => e.alive && e.team === 'red' && !e.quit && !e.falling && e.role !== 'drone' && !(e.raid && e.raid.over));
  const near = L => { let b = null, bd = 1e9; for (const e of L) { const d = e.pos.distanceTo(P.pos); if (d < bd) { bd = d; b = e; } } return b; };
  const choose = () => {
    const act = M.objs.filter(o => o.state === 'active' && o.marker), marks = o => [].concat(o.marker() || []).filter(Boolean), F = foes();
    const air = F.filter(e => e.pos.distanceTo(P.pos) < (/thunderhead|longreach/.test(id) ? 6000 : 3000) && e.role === 'fighter' && e.st !== 'egress');
    const mine = near(M.wards.filter(w => w.alive && !w.falling && !w.arrived)); if (mine && M.time > 25 && mine.pos.distanceTo(P.pos) > 2800 && act.some(o => /escort|home/.test(o.id))) return mine;      // (the radio and the screen send him back to whoever he is looking after)
    const bombers = act.flatMap(marks).filter(m => m.isPlane && m.team === 'red' && m.role !== 'fighter' && m.role !== 'scout'); if (bombers.length) { const f = near(air); return f && f.pos.distanceTo(P.pos) < 900 && rnd() < 0.3 ? f : near(bombers); }
    const sites = act.filter(o => !o.optional && o.id !== 'land').flatMap(marks).filter(m => (m.isShip || m.isGround) && m.team === 'red' && m.alive !== false);
    if (air.length && (!sites.length || near(air).pos.distanceTo(P.pos) < 1300 && P.ammo > 200)) return near(air);
    if (sites.length && (P.bombs || P.rockets || P.ammo > 150)) { if (tgt && sites.includes(tgt)) return tgt; const loose = sites.filter(s => s.kind === 'flak' || s.kind === 'aa'); return id === 'reefraid' && loose.length && P.rockets ? near(loose) : near(sites); }
    const scout = act.flatMap(marks).find(m => m.role === 'scout'); if (scout) return scout; if (F.length && near(F).pos.distanceTo(P.pos) < 7000 && !act.some(o => o.id === 'land')) return near(F);
    const o = act.find(o => o.id === 'land') || act.find(o => !o.optional) || act[0]; const m = o && marks(o)[0]; return m || null;
  };
  let i = 0; for (; i < 60 * 1500 && !M.finished && !M.failed; i++) {
    if (i % 900 === 0) await new Promise(r => setTimeout(r, 0));
    nx += (-nx / 60 + (rnd() - 0.5) * 0.42 * D); ny += (-ny / 60 + (rnd() - 0.5) * 0.42 * D);      // a slow wander, about a degree
    if (P.state !== 'fly') { key('land', false); key('fire', false); __IW__.step(1); landing = false; continue; }
    const land = M.objs.find(o => o.id === 'land' && o.state === 'active'), deck = U.decks().filter(d => d.team !== 'red').sort((a, b) => a.toWorld(0, 0, 0).distanceTo(P.pos) - b.toWorld(0, 0, 0).distanceTo(P.pos))[0], home = deck && deck.toWorld(0, deck.y, 0), hd = home ? home.distanceTo(P.pos) : 1e9;
    if (P.grounded && P.landed && (land || landing) && P.speed > 3) { key('thrUp', false); key('thrDown', true); __IW__.step(1); continue; }      // down: let her roll out
    if (P.grounded) { key('land', false); key('thrDown', false); key('thrUp', true); IW.camera.point(deck ? deck.heading : 0, 0.16); __IW__.step(1); aim.copy(IW.camera.aim); if (P.landed && P.speed < 3 && i % 600 === 0) key('thrUp', false); continue; }
    if (P.gearWant > 0.5 && !P.low() && P.state === 'fly') { tap('gear'); continue; }
    if (--think <= 0) { think = 24; tgt = choose(); const strike = tgt && (tgt.isShip || tgt.isGround), empty = P.ammo < 60 || strike && !P.bombs && !P.rockets && tgt.isShip; landing = !!land || !!home && hd < 12000 && !/narrows/.test(id) && (P.hp < 40 || empty) && P.time !== -1; }
    if (P.hp < 40 && !log.hurt) log.hurt = Math.round(M.time);
    late.push(tgt ? { t: tgt, p: posOf(tgt).clone(), v: tgt.vel ? tgt.vel.clone() : new V() } : null); const seen = late.length > 18 ? late.shift() : late[0], T = seen && seen.t === tgt ? seen : null;
    // somebody behind him, close and pointing at him: break
    if (brk <= 0 && i % 20 === 0) { const f = P.fwd(new V()), b = foes().find(e => { if (e.role !== 'fighter') return false; const d = P.pos.clone().sub(e.pos), L = d.length(); return L < 750 && d.dot(f) > 0.5 * L && e.dir && d.dot(e.dir) > 0.96 * L; }); if (b && rnd() < 0.45) { brk = 150 + rnd() * 100; const s = rnd() < 0.5 ? 1 : -1; brkDir = new V(f.z * s, 0.05, -f.x * s).normalize(); } }
    let want = null, thr = 1, fire = false;
    const w = warn(); if (w) pull++; else if (pull > 0) { pull = Math.min(pull, 108) - 1; if (pull < 48) pull = 0; }      // (a second more after it goes out)
    if (landing && home) {
      const go = P.canAutoland(); key('land', !!go && go !== 'enemy' || hd < 8500); const at = home.clone(); at.y += 450; want = at.sub(P.pos).normalize(); if (hd < 1500) want.setY(0.02);
    } else {
      key('land', false);
      if (brk > 0) { brk--; const f = P.fwd(new V()); if (f.dot(brkDir) > 0.8) { const s = brkDir; brkDir = new V(s.z, 0.05, -s.x).normalize(); if (f.dot(brkDir) < -0.5) brkDir.negate().setY(0.05); } want = brkDir.clone(); }
      else if (out > 0) { out--; want = outDir.clone(); want.y = C((520 - P.pos.y) / 700, -0.1, 0.4); if (id === 'narrows') want.y = P.pos.y < 1000 ? 0.35 : 0; want.normalize(); }
      else if (id === 'narrows' && !M.flags.blind && P.pos.z < 12600 && Math.abs(P.pos.x) < 2500) { const F = FJ.find(f => f[1] > P.pos.z + 650) || FJ[5]; want = new V(F[0], 170, F[1]).sub(P.pos).normalize(); thr = 0.65; }
      else if (id === 'narrows' && M.flags.blind && !(T && T.t.isPlane && T.p.distanceTo(P.pos) < 1500)) { want = new V(-400, 1150, 3000).sub(P.pos); want.y = C((1150 - P.pos.y) / 900, -0.2, 0.5) * want.length(); want.normalize(); }
      else if (T && T.t.isPlane && T.t.team === 'red') {
        const d = T.p.distanceTo(P.pos), t = d / IW.TUNING.guns.speed, L = T.p.clone().addScaledVector(T.v, t + 0.3).addScaledVector(P.vel, -t); L.y += 5 * t * t; want = L.sub(P.pos).normalize(); const f = P.fwd(new V()), off = f.angleTo(want);
        if (d < 90) { out = 50; outDir = new V(f.z, 0.3, -f.x).normalize(); } if (d < 650 && off < 2.6 * D && P.ammo > 0) fireFor = 22; if (d < 260 && P.speed > T.v.length() + 8) thr = 0.45;
        if (T.t.role !== 'fighter' && d < 280) { out = 200; outDir = new V(f.z * (rnd() < 0.5 ? 1 : -1), 0.15, -f.x).normalize(); }
      } else if (T && (T.t.isShip || T.t.isGround) && T.t.team === 'red') {
        const p = T.p.clone().addScaledVector(T.v, 0.3); if (T.t.isShip) p.y = 7; else p.y += (T.t.height || 6) * 0.4; const v = p.clone().sub(P.pos), d = v.length(), hz = Math.hypot(v.x, v.z); const bomb = P.bombs > 0 && (T.t.isShip || T.t.kind === 'fuel');
        const f = P.fwd(new V()), flat = f.x * v.x + f.z * v.z;
        if (hz > 2300) { want = v.clone(); want.y = C((620 - P.pos.y) / 1500, -0.15, 0.3) * hz; if (hz < 4500 && id !== 'narrows') { const s = Math.sin(i / 70) * 0.35; want = new V(want.x + want.z * s, want.y, want.z - want.x * s); } want.normalize(); }
        else {
          want = v.clone(); if (!bomb && T.t.isShip) want.addScaledVector(T.v, d / 400); want.normalize(); if (id === 'narrows') thr = 0.6;
          // bombs level and low, as the briefing says: over the target at 240 m, the ring steered onto it, and let go when it is there, a touch late or early
          if (bomb) { want.y = C((p.y + 240 - P.pos.y) / 500, -0.35, 0.3); want.normalize(); if (hz < 1500 && i % 4 === 0) { ring = IW.combat.predictBomb(P); if (ring && bombAt <= 0 && Math.hypot(ring.show.x - p.x, ring.show.z - p.z) < (T.t.isShip ? 30 : 24)) bombAt = 2 + rnd() * 9 | 0; } if (ring && hz < 1500) { const e = Math.atan2(v.x, v.z) - Math.atan2(ring.show.x - P.pos.x, ring.show.z - P.pos.z), a = Math.atan2(want.x, want.z) + C(IW.wrapPi(e), -0.15, 0.15), h = Math.hypot(want.x, want.z); want.set(Math.sin(a) * h, want.y, Math.cos(a) * h); } } else ring = null;
          if (!bomb && P.rockets && d < 1000 && d > 380 && rkt <= 0 && i % 4 === 0) { const r = IW.combat.predictRocket(P); if (r && r.p.distanceTo(p) < 16 + T.t.radius * 0.5) { rkt = 26; key('rocket', true); } else if (r) { want.addScaledVector(p.clone().sub(r.p), 0.6 / d).normalize(); } }
          if (d < 1000 && d > 300 && f.angleTo(v) < 2 * D) fireFor = 8;
          if (d < (bomb ? 260 : 430) || flat < 0) { out = 420 + rnd() * 150; runs++; const s = rnd() < 0.5 ? 1 : -1; outDir = new V(f.x * 0.6 + f.z * s * 0.8, 0.15, f.z * 0.6 - f.x * s * 0.8).normalize(); }
        }
      } else if (tgt && posOf(tgt)) { const q = posOf(tgt).clone(); if (tgt.isPlane) { q.y += 120; q.addScaledVector(tgt.vel || new V(), 1.5); if (q.distanceTo(P.pos) < 500) thr = 0.7; } want = q.sub(P.pos).normalize(); want.y = C(want.y, -0.3, 0.3); }
      else want = P.fwd(new V()).setY((500 - P.pos.y) / 900).normalize();
    }
    // a hill between him and what he is flying at, or in the next seconds of his way: he sees it, and stays above it
    if (want && i % 6 === 0 && !P.grounded) { let up = -9; const v = P.vel.clone().normalize(), w = want.clone().normalize(), T1 = T && !T.t.isPlane ? T.p.distanceTo(P.pos) - 150 : 1e9; for (let d = 150; d < Math.min(1500, T1); d += 150) for (const k of [w, v]) { const h = W.landAt(P.pos.x + k.x * d, P.pos.z + k.z * d) + 70; if (h > 70) up = Math.max(up, (h - P.pos.y) / d); } ridge = up; }
    if (want && ridge > want.y) { want.y = Math.min(1.2, ridge + 0.05); want.normalize(); }
    if (pull >= 48) { const f = P.vel.clone().setY(0).normalize(); want = f.setY(pull > 100 ? 1.7 : 0.7).normalize(); fireFor = 0; }
    if (bombAt > 0 && --bombAt === 0) { key('bomb', true); out = Math.max(out, 0); } else key('bomb', false);
    if (rkt > 0 && --rkt < 20) key('rocket', false);
    if (fireFor > 0) { fireFor--; fire = true; }
    // the hand: towards where he wants it, no faster than 110 degrees a second, and never quite there
    const a = aim.angleTo(want); if (a > 1e-4) aim.lerp(want, Math.min(1, 110 * D / 60 / a, 0.16)).normalize();
    IW.camera.aim.copy(aim).add(new V(aim.z * nx, ny, -aim.x * nx)).normalize(); key('thrUp', P.throttle < thr - 0.03); key('thrDown', P.throttle > thr + 0.03); key('fire', fire); __IW__.step(1);
  }
  for (const a of ['thrUp', 'thrDown', 'fire', 'bomb', 'rocket', 'land', 'gear']) I.sim(a, false);
  const s = M.stats; return { id, seed, won: M.finished, why: M.finished ? '' : M.failed ? M.failReason : 'still flying', t: Math.round(M.time), hp: Math.round(P.hp), kills: s.kills, sunk: s.sunk, ground: s.destroyed, dmg: Math.round(s.damage), acc: s.shots ? Math.round(100 * s.hits / s.shots) : 0, runs, wing: s.wingLost, objs: M.objs.map(o => o.id + ':' + o.state[0]).join(' ') };
}
module.exports = { fly };
if (require.main === module) (async () => {
  const b = await chromium.launch(), p = await (await b.newContext({ viewport: { width: 320, height: 200 } })).newPage(); p.setDefaultTimeout(900000); p.on('pageerror', e => console.log('error', String(e)));
  await p.addInitScript(() => { localStorage.setItem('ironwing:preview', '1'); localStorage.setItem('ironwing:terms', '1'); }); await p.goto(BASE + '/e63334287a3deaa3/ironwing/?q=0&noclouds&test&unlock'); await p.waitForFunction(() => window.IW && IW.state && IW.state() === 'menu'); await p.evaluate(() => __IW__.pauseLoop(true));
  for (const id of ids) { const L = []; for (let i = 0; i < tries; i++) { const r = await p.evaluate(fly, [id, diff, seed0 + i]); L.push(r); if (process.env.V) console.log(JSON.stringify(r)); }
    const w = L.filter(r => r.won), t = w.map(r => r.t).sort((a, b) => a - b), why = {}; for (const r of L) if (!r.won) why[r.why] = (why[r.why] || 0) + 1; console.log(id.padEnd(12), w.length + ' of ' + L.length, 'won in', t.length ? t[0] + ' / ' + t[t.length >> 1] + ' / ' + t[t.length - 1] + ' s' : '-', JSON.stringify(why)); }
  await b.close();
})();
