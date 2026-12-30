/*
 * Longspur: what there is to do. Five story jobs given by Sheriff Ada Brandt, posters for outlaws camped in the hills
 * after that, the shops along Main Street, and the plumbing round them: starting and loading a game, going down and
 * waking at the doctor's, and saving.
 *
 *   LS.story.begin(fresh)        start a new game or carry on from the save
 *   LS.story.job                 the job in hand: { id, name, goal (text), mark { x, z }, n, of } or null
 *   LS.story.shop(id)            what a shop offers now: { title, blurb, items: [{ name, note, price, ok, buy() }] }
 *   LS.story.rest(hour, cost)    sleep (hotel, camps)       LS.story.saveNow()
 *
 * A job is a list of stages; each stage has a goal line, an optional mark on the compass, and code run on enter and on
 * every step. Jobs are not saved half done: load a game mid-job and the Sheriff hands it to you again.
 * Words people say are sent as 'talk' (who, line); the HUD shows them. All of it is written for this game.
 */
(function () {
'use strict';
const LS = window.LS, T = LS.T, MK = LS.MK, { clamp, lerp, smooth, land, col, gfx, folk } = LS, TU = LS.TUNING, PI = Math.PI, rnd = LS.rnd, t = LS.t;
const story = LS.story = { job: null, bottles: [], coach: null }, pl = LS.player, life = LS.life;
const S = () => LS.save, say = (who, line) => LS.emit('talk', t(who), t(line)), toast = (s, k) => LS.emit('toast', s, k), dist = (a, x, z) => Math.hypot(a.x - x, a.z - z);
const spot = (k, i) => LS.town.spots[k][i || 0], pay = (n) => { S().cash += n; LS.emit('sfx', 'coin'); LS.emit('cash', n); };
let cur = null, stage = -1, st = {}, uses = [], saveT = 0, shopUses = [];

// ---------- a job ----------
function use(x, z, label, go, r, pri) { const u = { x, z, r: r || 3, label, go, pri: pri == null ? 2 : pri }; pl.uses.push(u); uses.push(u); return u; }
function clearUses() { for (const u of uses) u.off = true; uses.length = 0; }
function enter(i) { clearUses(); stage = i; const sg = cur.stages[i]; story.job = { id: cur.id, name: t(cur.name), goal: t(sg.goal), mark: null, n: null, of: null }; if (sg.on) sg.on(); LS.emit('goal', story.job); }
function start(job) { life.clearGang(); cur = job; st = {}; refresh(); LS.emit('jobStart', t(job.name)); enter(0); }
function next() { if (stage + 1 < cur.stages.length) enter(stage + 1); else finish(); }
function finish() { const j = cur, s = S(); clearUses(); cur = null; stage = -1; story.job = null; if (j.id !== 'bounty' && JOBS[s.story] && JOBS[s.story].id === j.id) { s.story++; s.done[j.id] = 1; } if (j.reward) pay(j.reward); if (j.done) j.done(); LS.emit('jobDone', t(j.name), j.reward || 0, j.after ? t(j.after) : ''); story.saveNow(); refresh(); }
function fail(why) { const j = cur; clearUses(); cur = null; stage = -1; story.job = null; life.clearGang(); if (story.coach) dropCoach(); LS.emit('jobFail', t(j.name), t(why)); refresh(); }
const mark = (x, z) => { story.job.mark = { x, z }; }, count = (n, of) => { story.job.n = n; story.job.of = of; };
const near = (x, z, r) => pl.a && dist(pl.a, x, z) < r;
function gangDown(list, then) { const L = life.left(list); count(list.length - L, list.length); if (L === 0) then(); else { let c = null, bd = 1e9; for (const a of list) if (!a.dead) { const d = dist(pl.a, a.x, a.z); if (d < bd) { bd = d; c = a; } } if (c && bd > 60) mark(c.x, c.z); else story.job.mark = null; } }

// ---------- the bottle fence east of town ----------
const RANGE = { x: 176, z: 34 };
function makeRange() {
  const y = land.h(RANGE.x, RANGE.z), L = [], bar = (w, h, d, x, yy, z) => L.push(MK.paint(MK.at(MK.box(w, h, d, 0.015), x, yy, z), (px, py) => MK.mix('#5d4838', '#8a735c', LS.hash2(Math.floor(py * 9), Math.floor(px * 40 + z * 7))), { r: 0.92 }));
  bar(0.14, 1.25, 0.14, 0, 0.6, -2.6); bar(0.14, 1.25, 0.14, 0, 0.6, 0); bar(0.14, 1.25, 0.14, 0, 0.6, 2.6); bar(0.12, 0.08, 5.7, 0, 1.2, 0); bar(0.1, 0.07, 5.7, 0.02, 0.72, 0);
  const g = new T.Mesh(MK.join(L), MK.mat({})); g.castShadow = g.receiveShadow = true; g.position.set(RANGE.x, y, RANGE.z); gfx.scene.add(g); col.box(RANGE.x, RANGE.z, 0.1, 2.85, 0, y - 0.5, y + 1.15, 'wood');
  const geo = new T.LatheGeometry([[0, 0], [0.04, 0], [0.042, 0.15], [0.016, 0.21], [0.016, 0.27], [0.02, 0.28], [0, 0.28]].map((q) => new T.Vector2(q[0], q[1])), 10), tint = ['#3d5a34', '#6b4a22', '#3d5a34', '#8a9a9c', '#6b4a22', '#2f4a3c'];
  for (let i = 0; i < 6; i++) { const mat = gfx.lit(new T.MeshStandardMaterial({ roughness: 0.12, metalness: 0, envMap: gfx.env || null, envMapIntensity: 0.7 })); mat.color.setRGB(...MK.rgb(tint[i]));
    const m = new T.Mesh(geo, mat); m.castShadow = true; const b = { x: RANGE.x, y: y + 1.38, z: RANGE.z - 2.2 + i * 0.88, m, dead: true, hp: 1, puff: [0.5, 0.62, 0.5], hitShapes(out) { out.length = 0; if (!this.dead) out.push([this.x, this.y, this.z, 0.14, 'body']); return out; },
      hurt() { if (this.dead) return false; this.dead = true; m.visible = false; if (LS.loose) LS.loose.shards(this.x, this.y, this.z, tint[i]); else LS.fx.chips(this.x, this.y, this.z, 9, [0.6, 0.75, 0.62]); LS.emit('sfx', 'glass', 0, this.x, this.y, this.z); return true; } };
    m.position.set(b.x, y + 1.24, b.z); m.visible = false; gfx.scene.add(m); story.bottles.push(b); LS.guns.props.push(b); }
}
const setBottles = (on) => { for (const b of story.bottles) { b.dead = !on; b.m.visible = on; } };

// ---------- the pay coach ----------
let coachMesh = null;
function coachShape() {
  if (coachMesh) return coachMesh; const L = [], p = (g, c, r) => L.push(MK.paint(g, c, { r: r == null ? 0.7 : r }));
  p(MK.at(MK.box(1.5, 1.15, 2.5, 0.12), 0, 1.45, -0.2), (x, y) => (y > 1.75 ? '#2a1c14' : Math.abs(y - 1.3) < 0.05 ? '#c99a3a' : '#5b1f1a')); p(MK.at(MK.box(1.62, 0.1, 2.7, 0.04), 0, 2.08, -0.2), '#2a1c14'); p(MK.at(MK.box(1.3, 0.12, 0.6, 0.04), 0, 1.75, 1.3), '#3a2618'); p(MK.at(MK.box(1.4, 0.5, 0.5, 0.05), 0, 1.1, 1.3), '#2a1c14'); p(MK.at(MK.box(0.08, 0.08, 3.2, 0.02), 0, 0.85, 2.9), '#3a2618');
  for (const [x, z, r] of [[-0.86, -1.1, 0.66], [0.86, -1.1, 0.66], [-0.86, 1.05, 0.5], [0.86, 1.05, 0.5]]) { const W = [], ring = []; for (let i = 0; i <= 18; i++) { const a = i / 18 * PI * 2; ring.push([0, Math.cos(a) * (r - 0.035), Math.sin(a) * (r - 0.035)]); }
    W.push(MK.paint(MK.tube(ring, 0.04, 6, { straight: true }), '#2b2420', { r: 0.85 })); W.push(MK.paint(MK.at(MK.drum(0.085, 0.17, 10, 0.02), 0, 0, 0, 0, 0, PI / 2), '#2b2420', { r: 0.7 }));
    for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2; W.push(MK.paint(MK.at(MK.box(0.034, r - 0.07, 0.05, 0.008), 0, Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5, a, 0, 0), '#9a7434', { r: 0.8 })); }
    L.push(MK.at(MK.join(W), x, r, z)); }
  coachMesh = new T.Mesh(MK.join(L), MK.mat({})); coachMesh.castShadow = true; coachMesh.receiveShadow = true; return coachMesh;
}
function makeCoach() {
  let path = land.route('depot', 'mine'); if (!path || path.length < 4) { const a = land.P.depot, b = land.P.mine; path = []; for (let i = 0; i <= 200; i++) path.push({ x: lerp(a.x, b.x, i / 200), z: lerp(a.z, b.z, i / 200) }); }
  const m = coachShape(); gfx.scene.add(m); const h1 = new folk.Mount('bay', path[0].x, path[0].z, 0, false), h2 = new folk.Mount('black', path[0].x, path[0].z, 0, false); h1.mode = h2.mode = 'pull'; h1.owner = h2.owner = 'town';
  const drv = new folk.Actor({ seed: 41, team: 'town', hat: '#3a2c20' }, path[0].x, path[0].z, 0); drv.safe = true; drv.ride(h1);
  const len = []; let s = 0; for (let i = 0; i < path.length; i++) { if (i) s += Math.hypot(path[i].x - path[i - 1].x, path[i].z - path[i - 1].z); len.push(s); }
  story.coach = { m, h1, h2, drv, path, len, total: s, u: 34, v: 0, hp: 300, a: 0, x: path[0].x, z: path[0].z }; placeCoach(0);
}
function at(c, u, o) { const L = c.len; u = clamp(u, 0, c.total); let i = 1; while (i < L.length - 1 && L[i] < u) i++; const k = (u - L[i - 1]) / Math.max(1e-4, L[i] - L[i - 1]), a = c.path[i - 1], b = c.path[i]; o.x = lerp(a.x, b.x, k); o.z = lerp(a.z, b.z, k); o.a = Math.atan2(b.x - a.x, b.z - a.z); return o; }
const CP = { x: 0, z: 0, a: 0 };
function placeCoach(dt) {
  const c = story.coach; at(c, c.u, CP); c.x = CP.x; c.z = CP.z; c.a = dt ? LS.turnTo(c.a, CP.a, 1.2 * dt) : CP.a; const y = land.h(c.x, c.z), e = 1.4, sl = (land.h(c.x + Math.sin(c.a) * e, c.z + Math.cos(c.a) * e) - land.h(c.x - Math.sin(c.a) * e, c.z - Math.cos(c.a) * e)) / (2 * e);
  c.m.position.set(c.x, y, c.z); c.m.rotation.set(-Math.atan(sl), c.a, 0, 'YXZ'); c.y = y;
  for (const [h, sd] of [[c.h1, 0.62], [c.h2, -0.62]]) { at(c, c.u + 4.1, CP); h.x = CP.x + Math.cos(CP.a) * sd; h.z = CP.z - Math.sin(CP.a) * sd; h.a = CP.a; h.v = c.v; h.y = land.h(h.x, h.z); }
}
function dropCoach() { const c = story.coach; if (!c) return; gfx.scene.remove(c.m); c.drv.remove(); c.h1.remove(); c.h2.remove(); story.coach = null; }

// ---------- the five jobs ----------
const SHERIFF = 'Sheriff Brandt', KELL = 'Amos Kell';
function ambush(c, n, riders) { at(c, c.u + 62, CP); const posts = []; for (let i = 0; i < n; i++) { const sd = (i % 2 ? 1 : -1) * (9 + rnd() * 14), f = rnd() * 16; posts.push({ x: CP.x + Math.cos(CP.a) * sd + Math.sin(CP.a) * f, z: CP.z - Math.sin(CP.a) * sd + Math.cos(CP.a) * f, a: CP.a + PI }); }
  if (riders) { at(c, Math.max(0, c.u - 75), CP); for (let i = 0; i < riders; i++) posts.push({ x: CP.x + (i ? 6 : -6), z: CP.z + (rnd() - 0.5) * 8, a: CP.a }); } return life.gang(posts, { riders: riders || 0, alert: true, skill: 0.8 }); }
const JOBS = [
  { id: 'hat', name: 'A Horse and a Hat', reward: 20, after: 'Twenty dollars and a box of cartridges. The Sheriff has more work when you want it.', done: () => { S().ammo.revolver += 24; },
    stages: [
      { goal: 'Find Sheriff Brandt at her office on Main Street', on: () => { const q = spot('sheriff'); mark(q.x, q.z); use(q.x, q.z, () => t('Talk to the Sheriff'), () => { say(SHERIFF, 'You are the hand the railroad wired me about. Good. The Kell gang has this basin by the throat and I have one deputy fewer than I had last week.'); say(SHERIFF, 'There is a bay gelding paid up for you at the livery. Fetch him, then show me you can hit what you look at: I set bottles on the fence east of town.'); next(); }); } },
      { goal: 'Collect your horse at the livery, at the east end of the street', on: () => { const q = spot('stable'); if (!pl.horse || pl.horse.gone || pl.horse.dead) { pl.giveHorse('bay', q.x, q.z, q.a); S().horse = { coat: 'bay' }; } mark(pl.horse.x, pl.horse.z); }, step: () => { mark(pl.horse.x, pl.horse.z); if (pl.a.mount) next(); } },
      { goal: 'Ride to the bottle fence east of town', on: () => { mark(RANGE.x - 9, RANGE.z); setBottles(true); }, step: () => { if (near(RANGE.x - 9, RANGE.z, 14)) next(); } },
      { goal: 'Shoot the six bottles off the fence', on: () => { mark(RANGE.x, RANGE.z); toast(LS.COARSE ? t('Hold Aim, line up a bottle and press Fire.') : t('Hold the right mouse button to aim, then click to fire. R reloads.'), 'how'); }, step: () => { const n = story.bottles.filter((b) => b.dead).length; count(n, 6); if (S().ammo.revolver + pl.mag.revolver < 4 && n < 6) S().ammo.revolver += 12; if (n >= 6) next(); } },
      { goal: 'Ride back and tell the Sheriff', on: () => { const q = spot('sheriff'); mark(q.x, q.z); use(q.x, q.z, () => t('Talk to the Sheriff'), () => { say(SHERIFF, 'Six for six, near enough. You will do. Take this for cartridges and come back when you have eaten: Tom Halloran is losing cattle.'); next(); }); } }] },
  { id: 'brands', name: 'Night Brands', reward: 45, after: 'Halloran pays in coin and a handshake. Tell the Sheriff when you are back in town.',
    stages: [
      { goal: 'Ride south-east to Halloran Ranch and find Tom Halloran', on: () => { const q = spot('rancher'); mark(q.x, q.z); use(q.x, q.z, () => t('Talk to Tom Halloran'), () => { say('Tom Halloran', 'Forty head gone in a month, and the fence cut clean each time. They are in my far pasture right now, bold as brass, changing brands by a fire.'); next(); }); } },
      { goal: 'Drive the rustlers out of the far pasture', on: () => { const q = spot('rustle'), P = []; for (let i = 0; i < 5; i++) P.push({ x: q.x + Math.cos(i * 1.3) * (5 + i * 2), z: q.z + Math.sin(i * 1.3) * (5 + i * 2), a: i }); st.g = life.gang(P, { riders: 2, skill: 0.7 }); mark(q.x, q.z); }, step: () => gangDown(st.g, next) },
      { goal: 'Ride back to Tom Halloran', on: () => { const q = spot('rancher'); mark(q.x, q.z); use(q.x, q.z, () => t('Talk to Tom Halloran'), () => { say('Tom Halloran', 'That is the first quiet evening this place has had since spring. One of them wore a K burned into his saddle. Kell. You tell Ada.'); next(); }); } }] },
  { id: 'pay', name: 'Paymaster', reward: 70, after: 'The foreman adds a shotgun out of the strongroom: "For the road home."', done: () => { S().guns.shot = 1; S().ammo.shot += 12; pl.mag.shot = 2; },
    stages: [
      { goal: 'Meet the pay coach at Longspur depot, east along the tracks', on: () => { if (!story.coach) makeCoach(); const c = story.coach; mark(c.x, c.z); use(c.x, c.z, () => t('Tell the driver you are ready'), () => { say('Driver', 'Six weeks of wages for two hundred miners in that box. Kell knows the day. Stay close and keep your eyes on the rocks.'); next(); }, 6); } },
      { goal: 'Ride guard on the coach to Pewter Mine', on: () => { st.wave = 0; st.g = []; life.TOKENS = 2; }, step: (dt) => { const c = story.coach, d = dist(pl.a, c.x, c.z), alive = life.left(st.g), frac = c.u / c.total; mark(c.x, c.z);
          let threat = 0; for (const a of st.g) if (!a.dead && dist(a, c.x, c.z) < 30) threat++; if (threat) { c.hp -= threat * 1.0 * dt; if (Math.floor(c.hp / 60) !== Math.floor((c.hp + threat * 1.0 * dt) / 60)) toast(t('The coach is taking fire!'), 'coach'); }
          const goV = d < 60 && alive === 0 ? 6.8 : 0; c.v += clamp(goV - c.v, -6 * dt, 2.5 * dt); c.u += c.v * dt; placeCoach(dt); story.job.n = Math.max(0, Math.round(c.hp / 3)); story.job.of = 100;
          if (d > 60 && alive === 0 && c.v < 0.5) toast(t('The coach waits for you. Stay close.'), 'coachwait');
          if (st.wave < 3 && frac > [0.22, 0.5, 0.76][st.wave] && alive === 0) { st.g = ambush(c, 3 + st.wave, st.wave); st.wave++; say('Driver', ['Riders in the rocks ahead!', 'More of them! Behind us too!', 'There, on the ridge! Kell wants this box badly.'][st.wave - 1]); }
          if (c.hp <= 0) fail('The coach was lost. The Sheriff will send word when another run is ready.'); else if (c.u >= c.total - 8 && alive === 0) next(); } },
      { goal: 'See the foreman at Pewter Mine', on: () => { const q = spot('pay'); mark(q.x, q.z); use(q.x, q.z, () => t('Hand over the pay box'), () => { say('Foreman', 'Every dollar of it. The men were talking of walking out. One of Kell\'s boys dropped this: a map, with Hollow Rock circled.'); dropCoach(); next(); }, 7); } }] },
  { id: 'rock', name: 'Hollow Rock', reward: 90, after: 'The basin\'s worst-kept secret is empty. Kell was not there, and he will not take it well.',
    stages: [
      { goal: 'Ride north-west to Hollow Rock, the gang\'s hideout in the mesas', on: () => { const q = land.P.hideout; mark(q.x, q.z); life.TOKENS = 3; const G = LS.town.spots.gang.map((g) => ({ x: g.x, z: g.z, a: g.a })); G.unshift({ x: spot('boss').x, z: spot('boss').z, a: 0 }); st.g = life.gang(G, { boss: { name: 'Red Maddox', hp: 150, gun: 'shot' }, skill: 0.85 }); }, step: () => { if (near(land.P.hideout.x, land.P.hideout.z, 150)) next(); } },
      { goal: 'Clear out the hideout', on: () => { toast(t('They have not seen you yet. Crouching keeps it that way a little longer.'), 'sneak'); }, step: () => gangDown(st.g, next) },
      { goal: 'Open the strongbox by the big cabin', on: () => { const q = spot('loot'); mark(q.x, q.z); use(q.x, q.z, () => t('Open the strongbox'), () => { pay(60); say('You', 'Sixty dollars, and a letter in Kell\'s hand: "Sundown. We burn the Sheriff\'s office and take the bank. Every man rides."'); next(); }, 3.5); } },
      { goal: 'Take the letter to the Sheriff', on: () => { const q = spot('sheriff'); mark(q.x, q.z); life.TOKENS = 2; use(q.x, q.z, () => t('Talk to the Sheriff'), () => { say(SHERIFF, 'So he means to come to me. Good. It saves us a ride. Get fed, get cartridges, and come back when you are ready to stand in that street.'); next(); }); } }] },
  { id: 'kell', name: 'The Last Kell', reward: 150, after: 'Longspur is quiet. The basin is yours to ride: there are posters at the Sheriff\'s, game in the hills and a long river to follow.',
    stages: [
      { goal: 'Wait for Kell in the middle of Main Street', on: () => { LS.sky.set(18.1); mark(-20, 0); for (const a of life.town) { a.data.fear = 0; a.data.t = 0; } }, step: () => { if (near(-20, 0, 26)) next(); } },
      { goal: 'Stop Amos Kell and his riders', on: () => { life.TOKENS = 3; const P = [{ x: 168, z: 0, a: -PI / 2 }]; for (let i = 0; i < 6; i++) P.push({ x: 150 + i * 7, z: (i % 2 ? 5 : -5), a: -PI / 2 }); st.g = life.gang(P, { boss: { name: KELL, hp: 280, gun: 'rifle' }, riders: 3, alert: true, skill: 0.9 }); for (const a of life.town) { a.data.fear = 14; a.data.run = null; a.data.fa = -PI / 2; } say(KELL, 'Brandt! You sent a stranger to burn me out. I have come to return the favour!'); }, step: () => gangDown(st.g, () => { life.TOKENS = 2; say(SHERIFF, 'It is done. Thirty years I have worn this star and I never saw a street go so quiet. Longspur owes you, friend.'); next(); }) },
      { goal: 'Speak to the Sheriff', on: () => { const q = spot('sheriff'); mark(q.x, q.z); use(q.x, q.z, () => t('Talk to the Sheriff'), next); } }] }
];
const NAMES = ['Cal Draper', 'Josiah Vane', 'Etta Crow', 'Silas Boone', 'Wade Harker', 'Dutch Lowry', 'Abel Stroud', 'Nell Tanner'], CAMPS = ['bench', 'pine', 'salt', 'bend'];
function bounty() { const id = CAMPS[Math.floor(rnd() * CAMPS.length)], who = NAMES[Math.floor(rnd() * NAMES.length)], men = 2 + Math.floor(rnd() * 3), q = land.P[id];
  return { id: 'bounty', name: t('Wanted: {who}', { who }), reward: 28 + men * 9, after: 'Paid in full. There is always another poster.', done: () => { S().best.bounties = (S().best.bounties || 0) + 1; },
    stages: [{ goal: t('Find {who} at {camp}', { who, camp: q.name }), on: () => { mark(q.x, q.z); const sp = LS.town.spots['camp:' + id], P = []; for (let i = 0; i <= men; i++) P.push({ x: sp[i % sp.length].x + (i >= sp.length ? 3 : 0), z: sp[i % sp.length].z, a: sp[i % sp.length].a }); st.g = life.gang(P, { boss: { name: who, hp: 120, gun: rnd() < 0.5 ? 'rifle' : 'revolver' }, skill: 0.9 }); }, step: () => { if (near(q.x, q.z, 160)) gangDown(st.g, next); } },
      { goal: 'Collect the reward from the Sheriff', on: () => { const s = spot('sheriff'); mark(s.x, s.z); use(s.x, s.z, () => t('Collect the bounty'), next); } }] };
}

// ---------- the Sheriff's door, and the shops ----------
function refresh() {
  for (const u of shopUses) u.off = true; shopUses.length = 0; for (let i = pl.uses.length - 1; i >= 0; i--) if (pl.uses[i].off) pl.uses.splice(i, 1); if (!pl.a) return; const s = S(), q = spot('sheriff');
  const add = (x, z, label, go, r, pri) => { const u = { x, z, r: r || 3, label, go, pri: pri || 0 }; pl.uses.push(u); shopUses.push(u); };
  if (!cur) { if (s.story > 0 && s.story < JOBS.length) add(q.x, q.z, () => t('Ask the Sheriff for work'), () => { const j = JOBS[s.story]; say(SHERIFF, ['', 'Tom Halloran is losing cattle off the south-east range, and he swears it is not wolves. Ride out to the ranch and see what you find.', 'The mine\'s pay coach leaves the depot today and I cannot spare a deputy. Ride guard on it as far as Pewter Mine.', 'That map is the best thing I have seen all year. Hollow Rock, up in the north-west mesas. Clear it out, and bring me anything with writing on it.', 'He comes at sundown. Be standing on Main Street when he does.'][s.story]); start(j); }, 3, 1);
    else if (s.story >= JOBS.length) add(q.x, q.z, () => t('Take a poster from the board'), () => { const b = bounty(); say(SHERIFF, 'Dead or alive is how the county wrote it. Mind yourself.'); start(b); }, 3, 1); }
  for (const sh of LS.town.shops) { if (sh.id === 'sheriff' || sh.id === 'bank' || sh.id === 'ranch' || sh.id === 'mine') continue; add(sh.x, sh.z, () => t('Go in: {shop}', { shop: t(SHOPS[sh.id].title) }), () => LS.emit('shop', sh.id), 2.6, -0.5); }
  for (const f of LS.town.fires) add(f.x, f.z, () => (life.gangs.some((g) => g.some((a) => !a.dead && Math.hypot(a.x - f.x, a.z - f.z) < 60)) ? null : t('Rest by the fire')), () => LS.emit('shop', 'fire'), 3, -0.6);
}
const SHOPS = { store: { title: 'Mercantile', blurb: 'Dry goods, tinned peaches, and a fair price for hides.' }, saloon: { title: 'The Brass Rail', blurb: 'Hot food, a piano nobody tunes, and all the talk in town.' }, hotel: { title: 'Hotel Marigold', blurb: 'Clean sheets and a bolt on the door.' },
  guns: { title: 'Gunsmith', blurb: 'Oiled steel under glass. No credit.' }, doctor: { title: 'Doctor', blurb: 'Doc Pruitt has seen worse. Probably.' }, smith: { title: 'Blacksmith', blurb: 'Hot iron and a patient way with horses.' }, livery: { title: 'Livery & Feed', blurb: 'Good horses, honestly described.' },
  depot: { title: 'Longspur depot', blurb: 'The westbound stops at Dry Wells. Horses ride in the stock car.' }, station: { title: 'Dry Wells station', blurb: 'One building, one well, and the train back east.' }, fire: { title: 'Camp fire', blurb: 'Coffee, and a blanket if you want it.' } };
const HINTS = ['They say the bison run on the long grass south of the river, and a good hide fetches plenty at the Mercantile.', 'Wolves keep to the pine hills in the north-east. Do not go up there on foot after dark.', 'A horse will ford the Cinder anywhere. A man on foot wants the bridge south of town.', 'Hold your aim a breath, then steady your hand. Old gunhands swear the world slows down.', 'There are camps out in the far corners of the basin. Not everyone at them is friendly.', 'The train runs west to Dry Wells. Saves a day in the saddle.'];
story.shop = function (id) {
  const s = S(), a = pl.a, h = pl.horse, o = Object.assign({ id, items: [] }, SHOPS[id]), it = (name, note, price, ok, buy) => o.items.push({ name: t(name), note: typeof note === 'string' ? t(note) : note, price, ok: ok && s.cash >= price, buy: () => { if (s.cash < price || !ok) return false; s.cash -= price; buy(); LS.emit('sfx', price ? 'coin' : 'ok'); story.saveNow(); return true; } });
  const ammo = (k, n, p, nm) => it(nm, t('You carry {n}', { n: s.ammo[k] }), p, s.ammo[k] < 180, () => { s.ammo[k] += n; }), tonic = () => it('Tonic', t('Mends 60 health on the spot (F). You carry {n}', { n: s.bag.tonic }), 4, s.bag.tonic < 6, () => { s.bag.tonic++; });
  if (id === 'store' || id === 'station') { tonic(); ammo('revolver', 12, 3, 'Revolver cartridges, box of 12'); if (id === 'store') { const worth = Math.round(s.bag.pelt * 3 + s.bag.meat * 1.5); it('Sell your pelts and meat', t('{p} pelts and {m} cuts of meat', { p: s.bag.pelt, m: s.bag.meat }), 0, worth > 0, () => { pay(worth); s.best.sold = (s.best.sold || 0) + worth; s.bag.pelt = 0; s.bag.meat = 0; }); o.items[o.items.length - 1].gain = worth; } }
  if (id === 'station') it('Ticket to Longspur', 'You and your horse, by the eastbound', 4, true, () => travel('depot'));
  if (id === 'depot') it('Ticket to Dry Wells', 'You and your horse, by the westbound', 4, true, () => travel('station'));
  if (id === 'saloon') { it('Hot meal', 'Mends you fully and steadies the hand', 2, a.hp < a.hpMax || pl.steady < TU.steady.max, () => { a.hp = a.hpMax; pl.steady = TU.steady.max; }); it('Ask what folk are saying', '', 0, true, () => { say('Barkeep', HINTS[Math.floor(rnd() * HINTS.length)]); }); }
  if (id === 'hotel') { it('A room until morning', 'Wake at seven, rested and mended', 3, true, () => story.rest(7)); it('A room until evening', 'Wake at seven in the evening', 3, true, () => story.rest(19)); }
  if (id === 'fire') { it('Sleep until morning', 'Wake at seven', 0, true, () => story.rest(7)); it('Sleep until dusk', 'Wake at seven in the evening', 0, true, () => story.rest(19)); }
  if (id === 'guns') { if (!s.guns.rifle) it('Repeater', 'Twelve rounds, true out past 200 yards', 60, true, () => { s.guns.rifle = 1; s.ammo.rifle += 24; pl.mag.rifle = 12; }); if (!s.guns.shot) it('Shotgun', 'Two barrels. Settles things up close', 75, true, () => { s.guns.shot = 1; s.ammo.shot += 12; pl.mag.shot = 2; });
    ammo('revolver', 12, 3, 'Revolver cartridges, box of 12'); if (s.guns.rifle) ammo('rifle', 10, 4, 'Rifle cartridges, box of 10'); if (s.guns.shot) ammo('shot', 8, 4, 'Shotgun shells, box of 8'); }
  if (id === 'doctor') { it('Get patched up', 'Mends you fully', 5, a.hp < a.hpMax, () => { a.hp = a.hpMax; }); tonic(); }
  if (id === 'smith') it('New shoes for your horse', s.took.shoes ? 'Already shod' : 'A third less wind spent at the gallop', 25, !s.took.shoes && !!h, () => { s.took.shoes = 1; });
  if (id === 'livery') { const q = spot('stable'); it('Bring my horse round', '', 0, !!s.horse, () => { if (!h || h.gone || h.dead) pl.giveHorse(s.horse.coat, q.x, q.z, q.a); else if (!a.mount) h.place(q.x, q.z, q.a); });
    for (const [coat, price, note] of [['chestnut', 40, 'A steady chestnut with a white blaze'], ['grey', 50, 'A dappled grey, quick on her feet'], ['black', 60, 'A tall black, proud and fast'], ['palomino', 75, 'A golden palomino with a pale mane']]) if (!s.horse || s.horse.coat !== coat) it(t('Buy the {c}', { c: t(coat) }), note, price, !a.mount, () => { s.horse = { coat }; pl.giveHorse(coat, q.x, q.z, q.a); }); }
  return o;
};
function travel(to) { const q = to === 'depot' ? spot('depot') : spot('agent'), a = pl.a, h = pl.horse; LS.emit('fade', () => { if (a.mount) a.off(); a.place(q.x + 3, q.z + 4, 0); if (h && !h.gone && !h.dead) h.place(q.x + 7, q.z + 6, 0); LS.sky.set(LS.sky.hour + 1.5); pl.pv.set(a.x, a.y, a.z); story.saveNow(); toast(to === 'depot' ? t('Longspur. Mind the gap.') : t('Dry Wells. End of the line.'), 'train'); }); }
story.rest = function (hour) { const a = pl.a; LS.emit('fade', () => { if (LS.sky.hour > hour) S().days = (S().days || 0) + 1; LS.sky.set(hour); a.hp = a.hpMax; pl.steady = TU.steady.max; if (pl.horse) pl.horse.stam = TU.horse.stamina; story.saveNow(); toast(hour < 12 ? t('Morning. Day {n} in the basin.', { n: (S().days || 0) + 1 }) : t('Evening. The lamps are lit.'), 'rest'); }); };
story.saveNow = function () { const s = S(), a = pl.a; if (!a || a.dead) return; s.at = { x: +a.x.toFixed(1), z: +a.z.toFixed(1), a: +a.a.toFixed(2) }; s.hp = Math.round(a.hp); if (pl.horse && !pl.horse.gone && !pl.horse.dead && s.horse) { s.horse.x = +pl.horse.x.toFixed(1); s.horse.z = +pl.horse.z.toFixed(1); } LS.store(); };

// ---------- starting, loading, going down ----------
story.begin = function (fresh) {
  if (fresh) { const set = S().set; LS.save = LS.fresh(); LS.save.set = set; }
  const s = S(); cur = null; stage = -1; story.job = null; clearUses(); life.clearGang(); if (story.coach) dropCoach(); setBottles(false); LS.resetAll(); LS.time.scale = 1;
  const q = s.at || spot('start'); pl.spawn(q.x, q.z, s.at ? q.a : PI / 2); if (s.horse) { let hx = s.horse.x, hz = s.horse.z; if (hx == null) { hx = q.x + 3; hz = q.z + 3; let bd = 150; for (const h of LS.town.spots.hitch || []) { const d = Math.hypot(h.x - q.x, h.z - q.z); if (d < bd) { bd = d; hx = h.x + 1.6; hz = h.z + 2.2; } } } pl.giveHorse(s.horse.coat, hx, hz, 0); } else if (pl.horse && !pl.horse.gone) { pl.horse.remove(); pl.horse = null; }
  life.named('sheriff', { seed: 21, woman: 1, star: 1, hat: '#3a2c20', vest: '#3a2e23', pants: '#3a3530', body: 'coatf', head: 'sheriff', name: 'Sheriff Brandt' }, spot('sheriff')); life.named('rancher', { seed: 31, hat: '#b9a888', body: 'tweed', head: 'tweed', moves: 'stout' }, spot('rancher'));
  life.named('foreman', { seed: 51, hat: 0, shirt: '#8a7a62', body: 'work', head: 'vest' }, spot('pay')); life.named('agent', { seed: 61, hat: '#1f1b18', hatKind: 'derby', body: 'suit', head: 'linen' }, spot('agent'));
  refresh(); LS.state = 'play'; LS.emit('began', fresh);
  if (s.story === 0) { start(JOBS[0]); if (fresh) { say('You', 'Longspur. End of the line, and the Sheriff\'s wire said to come armed.'); } }
};
LS.on('playerDown', () => { const lost = Math.min(S().cash, Math.max(0, Math.round(S().cash * 0.1))); LS.emit('down', lost, () => { S().cash -= lost; if (cur) fail('You were carried back to town. The job can be taken up again.'); const d = LS.town.shops.find((x) => x.id === 'doctor'), a = pl.a; life.clearGang(); a.dead = false; a.fall = 0; a.hp = a.hpMax * 0.7; a.g.rotation.set(0, 0, 0); a.place(d.x, d.z + 3.5, 0); pl.downT = 0; pl.pv.set(a.x, a.y, a.z); if (LS.sky) LS.sky.set(LS.sky.hour + 3); story.saveNow(); refresh(); if (S().story === 0) start(JOBS[0]); }); });
// closing the tab or switching away keeps your place too (not at the title, where there may be nothing to keep yet)
const keep = () => { if (LS.state === 'play' || LS.state === 'pause') story.saveNow(); };
addEventListener('pagehide', keep); document.addEventListener('visibilitychange', () => { if (document.hidden) keep(); });
LS.system({ name: 'story', order: 50,
  init() { makeRange(); },
  step(dt) {
    if (!pl.a || pl.a.dead) return;
    if (cur) { const sg = cur.stages[stage]; if (sg.step) sg.step(dt); } else if (story.coach) dropCoach();
    saveT += dt; if (saveT > 25) { saveT = 0; if (!life.gangs.some((g) => g.some((a) => !a.dead && a.data.state === 'fight'))) story.saveNow(); }
  }
});
})();
