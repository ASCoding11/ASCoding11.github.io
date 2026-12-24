/* WWII: Ironwing mission runner. A mission is data plus a few functions, registered with IW.missions.register({ id, num,
   title, kind, line, mood, briefing: [...], strike (true: the way back out after rearming is cut, flight.js), teach ('rockets': hud.js says how to fire them), loadout: { bombs, rockets }, build(M), setup(M, cp, data), step?(M, dt),
   par (seconds the time still earns points for, debrief.js; none: no points for time), medals: [{ text, ok(stats, M) }] x3, plus: the same, one more way to a bronze }). `build` lays out the world (islands, airfields, ships, targets); `setup`
   places the player for a checkpoint and starts the script. The script uses M.obj(id, text, { optional, marker,
   count }), M.done(id), M.lose(id), M.when(cond, fn), M.after(sec, fn), M.say(who, text), M.checkpoint(n, data),
   M.fail(reason) and M.complete(). again(): where a flight begins that follows a failure without a checkpoint; verdict(): what the results say beside the medal, { held: nothing was stopped, say, vars }. Three medal goals: all for gold, two silver, one bronze. Copy a file in missions/
   to add one (and add its <script> line to index.html). An `endless` mission (missions/scramble.js) is not part of the story:
   it has no checkpoint, no medals and no win, opens by its own open(), and its score is taken by M.bank when it ends. */
(function () {
  'use strict';
  const V3 = THREE.Vector3;
  const M = IW.mission = { diff: 1, objs: [], def: null, time: 0, finished: false, failed: false, flags: {}, stats: null, killed: new Set(), markers: [], wards: [] };
  function freshStats() { return { time: 0, kills: 0, killsBy: {}, shots: 0, hits: 0, damage: 0, bombs: 0, bombHits: 0, rockets: 0, rocketHits: 0, landedByHand: 0, autolands: 0, wingLost: 0, sunk: 0, destroyed: 0 }; }
  M.stats = freshStats();
  let timers = [], conds = [];
  M.setDiff = d => { M.diff = IW.clamp(d | 0, 0, 2); };

  // ---------------------------------------------------------------- loading
  M.load = function (def, cp, data) {
    const W = IW.world, U = IW.units;
    U.remove(); IW.combat.clear(); IW.fx.clear(); W.reset();
    M.def = def; M.objs = []; timers = []; conds = []; M.flags = Object.assign({}, data && data.flags || {}); M.time = data && data.time || 0;
    M.finished = M.failed = false; M.markers = []; M.wards = []; M.wardNeed = ''; M.site = null; M.alert = null; M.ceil = 0; M.far = false; farT = 0; M.cp = cp || 0; M.cpData = data || null;
    M.stats = Object.assign(freshStats(), data && data.stats || {});
    M.killed = new Set(data && data.dead || []);
    M.opening = M.score = M.row = null; M.flew = false; M.loading = true;  // a radio line said while the mission is being set up waits for play to begin (main.js says it)
    W.setMood(def.mood, def.sky);        // def.sky: this mission's own changes laid over the mood (sun, cloud, sea)
    IW.player.create(def.aircraft);      // 'jet' for the Whistler missions; the Kestrel otherwise
    IW.player.loadout = Object.assign({ bombs: 0, rockets: 0 }, def.loadout || {});
    def.build(M, data || {}); IW.terrain.worn(IW.units.structures);
    def.setup(M, cp || 0, data || {});
    // after a failure (data.air, main.js): not the deck again but the air, near the fight you lost. def.again(): { pos, dir, t: the seconds the way there took, which count }
    if (data && data.air && !cp && def.again) { const a = def.again(); M.time += a.t; M.airStart(a.pos, a.dir, a.speed); M.gather(); M.opening = ['Hale', 'Same fight again, lead, and this time we know what is coming. On your wing.']; }
    M.loading = false;
    IW.hud.objectives();
  };
  // ---------------------------------------------------------------- script API
  M.obj = function (id, text, o) {
    let ob = M.objs.find(x => x.id === id);
    if (!ob) { ob = { id, text, state: 'active', optional: !!(o && o.optional), marker: o && o.marker, count: o && o.count, isNew: true }; M.objs.push(ob); IW.audio.radio(); }
    else Object.assign(ob, { text, state: 'active' }, o || {});
    if (id === 'land') homeward(0);
    IW.hud.objectives(); return ob;
  };
  // every mission that ends on a deck ends with the objective `land`, and by then the last thing you had to do is done: whatever
  // is left of the enemy in the air goes home, at once, and anything that turns up later has 45 s first. Auto-land will
  // not start with an enemy close, so one fighter on your tail and no rounds left used to leave a mission without an end
  function homeward(dt) {
    let n = 0; const d = IW.units.decks()[0];
    for (const e of IW.units.planes) {
      if (e.isPlayer || !e.alive || e.team !== 'red' || e.role === 'drone' || e.quit) continue;
      if (dt && (e.late = (e.late || 0) + dt) < 45) continue;
      e.quit = e.pos.clone().sub(d ? d.toWorld(0, 0, 0) : IW.player.pos).setY(0).normalize(); if (e.role !== 'fighter' && e.st !== 'egress') { e.st = 'egress'; e.stT = 0; } n++;
    }
    if (n) IW.hud.feed(IW.t('The enemy is going home'), true);
  }
  M.done = function (id) { const o = M.objs.find(x => x.id === id); if (!o || o.state !== 'active') return; o.state = 'done'; IW.hud.objectives(); IW.hud.toast(o.optional ? 'Bonus done' : 'Objective done'); };
  M.lose = function (id) { const o = M.objs.find(x => x.id === id); if (!o || o.state !== 'active') return; o.state = 'failed'; IW.hud.objectives(); };
  M.isDone = id => { const o = M.objs.find(x => x.id === id); return !!o && o.state === 'done'; };
  M.when = function (cond, fn) { conds.push({ cond, fn }); };
  M.after = function (sec, fn) { timers.push({ t: M.time + sec, fn }); };
  // the pause between two attacks: `rest` seconds, time to land and get back up; only `fit` when you are flying with a sound aircraft and rounds to spare, so nobody waits for nothing
  M.fit = function () { const P = IW.player; return P.state === 'fly' && P.hp > 60 && P.ammo > 600; };
  M.lull = function (fit, rest, fn) { const t0 = M.time; M.when(() => M.time >= t0 + rest || M.time >= t0 + fit && M.fit(), fn); };
  /* the scout: a two-seater going round what you are holding, out of reach of its light guns, for the time between two raids. A target for whoever has nothing to do, and
     worth it: the raid he was to guide in does less harm (R(): that raid, once it is there). over(): when it no longer matters; hands off, he flies home then */
  M.scout = function (o) {
    const P = IW.player, d = o.dir || new V3(o.home.z - o.pos.z, 0, o.pos.x - o.home.x).normalize();
    const e = IW.units.spawnPlane({ kind: 'dive', role: 'scout', team: 'red', pos: o.pos, dir: d, home: o.home, ring: o.ring, alt: o.pos.y, droneSpeed: o.speed || 88, hpK: 0.55, tough: 0.08, tag: 'scout' });
    M.when(o.when || (() => true), () => {
      if (!e.alive) return; M.say(o.who, o.say); M.obj('scout', 'Shoot down the scout', { optional: true, marker: () => e.alive && !e.quit ? e : null });
      M.when(() => !e.alive || o.over(), () => {
        if (e.alive) { M.lose('scout'); e.quit = e.pos.clone().sub(o.home).setY(0).normalize(); return; }
        M.done('scout'); M.say(o.who, 'Scout down. Now they have to find us by themselves: they will do less harm.'); M.when(o.R, () => { o.R().cost *= 0.6; });
      });
    });
    return e;
  };
  /* you are after one of them and what you escort flies on without you: once nobody has been near you for 8 s, one of those round it leaves it and comes to meet you (the nearest
     he can spare), and no other for 40 s. Something real on the way back, and one less on the jets */
  M.behind = function (say) {
    const P = IW.player, near = () => IW.units.planes.filter(e => e.alive && e.team === 'red' && e.role === 'fighter' && !e.lame && !e.quit); let calm = M.time, last = -99, told = 0;
    const look = () => {
      const L = near().sort((a, b) => a.pos.distanceTo(P.pos) - b.pos.distanceTo(P.pos)); if (!P.alive || P.state !== 'fly' || P.grounded || !L.length || L[0].pos.distanceTo(P.pos) < 2600 || M.wards.some(w => w.alive && w.pos.distanceTo(P.pos) < 2600)) calm = M.time;
      if (M.time - calm > 8 && M.time - last > 40 && M.wards.some(w => w.alive && !w.grounded)) { last = M.time; const e = L.find(e => e.kind !== 'ejet') || L[0]; e.sent = P; e.retarget = 0; if (told++ < 2) M.say('Hale', say); }
      M.after(1, look);
    }; look();
  };
  M.say = function (who, text, dur) { if (M.loading) { M.opening = [who, text, dur]; return; } IW.hud.say(who, text, dur); };
  M.checkpoint = function (n, data) {
    if (n <= M.cp) return;   // never step back to an earlier checkpoint
    M.cp = n;
    const d = Object.assign({ flags: Object.assign({}, M.flags), time: M.time, stats: Object.assign({}, M.stats), dead: [...M.killed] }, data || {});
    M.cpData = d;
    IW.save.cp = { mission: M.def.id, diff: M.diff, idx: n, data: d }; IW.persist();
    IW.hud.toast('Checkpoint');
  };
  M.fail = function (reason) {
    if (M.finished || M.failed) return; M.failed = true; M.failReason = reason; M.bank();
    IW.emit('missionFailed', reason);
  };
  // an endless one is never won: its score counts whenever it ends, also when you give up
  M.bank = function () {
    if (!M.def || !M.def.endless || M.score) return; if (!M.flew) M.flags.beaten = M.flags.clean = 0;      // nothing counts for somebody who never left the deck
    M.stats.time = M.time; M.score = IW.debrief.waves(M.stats, M.flags); M.was = IW.debrief.keep(M.def.id, M.score.total, M.flags.beaten | 0); IW.persist();
  };
  M.complete = function () {
    if (M.finished || M.failed) return; if (!M.flew) return M.fail('You never took off.');      // no win, no medal and no score without having flown
    M.finished = true;
    const s = M.stats, shut = !IW.unlocked('scramble'); s.time = M.time;
    const crit = M.def.medals.map(m => ({ text: m.text, ok: !!m.ok(s, M) })), n = crit.filter(c => c.ok).length;
    const plus = !n && M.def.plus && { text: M.def.plus.text, ok: !!M.def.plus.ok(s, M) }; if (plus) crit.push(plus);      // another way to the bronze: only for somebody who met none of the three
    const medal = n === 3 ? 'gold' : n === 2 ? 'silver' : n === 1 || plus && plus.ok ? 'bronze' : '';
    if (M.def.daily) { const score = M.score = IW.debrief.score(M.def, s, n), was = IW.daily.keep(score.total, medal); IW.persist(); IW.emit('missionComplete', { crit, medal, stats: s, score, was, verdict: null, opened: false }); return; }      // (kept by day, js/missions/daily.js)
    const rec = IW.save.missions[M.def.id] = IW.save.missions[M.def.id] || {};
    const rank = { '': 0, bronze: 1, silver: 2, gold: 3 };
    rec.done = true; if ((rank[medal] || 0) >= (rank[rec.medal || ''] || 0)) rec.medal = medal; rec.best = rec.best ? Math.min(rec.best, s.time) : s.time; rec.diff = Math.max(rec.diff || 0, M.diff);
    if (IW.save.cp && IW.save.cp.mission === M.def.id) IW.save.cp = null;
    const score = M.score = IW.debrief.score(M.def, s, n), was = IW.debrief.keep(M.def.id, score.total);
    IW.persist();
    IW.emit('missionComplete', { crit, medal, stats: s, score, was, verdict: M.def.verdict ? M.def.verdict() : null, opened: shut && IW.unlocked('scramble') });
  };
  // markers for the HUD: objective points and entities
  // the aircraft this mission asks you to keep alive: the HUD lists each with its state (M.wards = [] clears it)
  // M.site: { title, short (on a phone), left(): 0..1, floor: what is lost under, parts: its buildings }: a base you are holding; the HUD shows how it stands
  M.ward = function (list, title, need) { M.wards = list || []; M.wardTitle = title || 'Escort'; M.wardNeed = need || ''; };      // (need: how many of them it takes, written under the list)
  M.mark = function (id, target, label) { M.markers = M.markers.filter(m => m.id !== id); if (target) M.markers.push({ id, target, label }); };

  // ---------------------------------------------------------------- shared setups
  // a carrier task group: the carrier (named), with destroyer escorts on its flanks
  M.carrierGroup = function (o) {
    const U = IW.units, h = o.heading || 0, dir = new V3(Math.sin(h), 0, Math.cos(h)), side = new V3(Math.cos(h), 0, -Math.sin(h));
    const cv = U.spawnShip({ kind: 'carrier', team: 'blue', pos: o.pos.clone(), heading: h, speed: o.speed == null ? 12 : o.speed, name: o.name || 'Resolute', tag: 'carrier', turn: 0 });
    const esc = [];
    (o.escorts || [[900, -300], [-900, -500]]).forEach(([s, f], i) => esc.push(U.spawnShip({ kind: i === 2 ? 'cruiser' : 'destroyer', team: 'blue', pos: o.pos.clone().addScaledVector(side, s).addScaledVector(dir, f), heading: h, speed: cv.speed, tag: 'escort', turn: 0 })));
    return { carrier: cv, escorts: esc, deck: cv.deck };
  };
  // spawn helpers that respect a checkpoint: anything destroyed before it stays destroyed
  M.ship = function (o) { if (o.uid && M.killed.has(o.uid)) return null; return IW.units.spawnShip(o); };
  M.structure = function (o) { const s = IW.units.spawnStructure(o); if (o.uid && M.killed.has(o.uid)) s.wreck(); return s; };
  M.launch = function (deck) { const s = deck.launch(); IW.player.place({ deck, lx: s.lx, lz: s.lz }); };
  M.airStart = function (pos, dir, speed) { IW.player.place({ pos, dir, speed: speed || 120 }); };
  M.wingmen = function (n, o) {
    const P = IW.player, out = [], f = P.fwd(), side = new V3().crossVectors(f, new V3(0, 1, 0)).normalize();
    const slots = [[-45, 6, -35], [45, 6, -35], [-90, 12, -70], [90, 12, -70]];
    for (let i = o && o.only || 0; i < n; i++) {      // (only: just this place in the formation, for someone who takes over from a man lost; name: who)
      const sl = slots[i], start = o && o.pos ? o.pos.clone() : P.pos.clone();
      if (P.grounded) { start.addScaledVector(f, 900 + i * 60); start.y = 380 + i * 20; }
      start.addScaledVector(side, sl[0]);
      const w = IW.units.spawnPlane({ kind: P.jet ? 'jet' : 'fighter', team: 'blue', role: 'fighter', pos: start, dir: f, leader: P, slot: sl, tag: 'wing', name: o && o.name || ['Hale', 'Okoro', 'Brandt', 'Ruiz'][i], skill: 1.1, hpK: 1.6, tough: 0.45 });      // tough: they hold enemies off you, so they must last
      if (w.name === 'Hale') M.flags.haleDown = 0;      // (story.js asks)
      w.speed = P.grounded ? 120 : Math.max(120, P.vel.length()); out.push(w);
    }
    return out;
  };

  // your wingmen, back in formation beside you wherever you are now (the cut back to the fight after rearming)
  M.gather = function () {
    const P = IW.player, f = P.fwd().setY(0).normalize(), side = new V3().crossVectors(f, new V3(0, 1, 0)).normalize();
    for (const w of IW.units.planes) {
      if (w.tag !== 'wing' || !w.alive || w.falling) continue;
      w.pos.copy(P.pos).addScaledVector(side, w.slot[0]).addScaledVector(f, w.slot[2]); w.pos.y += w.slot[1]; w.dir.copy(f); w.bank = 0; w.speed = P.vel.length(); w.vel.copy(f).multiplyScalar(w.speed);
      w.tgt = null; w.st = 'attack'; w.stT = 0; w.trailSt = {}; w.orient(); w.prev.copy(w.pos); w.prevQ.copy(w.q);
    }
  };
  // a flight of enemy fighters in a loose vic: { n, pos, toward | dir, kind ('raider' or 'ejet'), tag, hunt (the tag
  // they go for first: the bombers or jets you are escorting), skill, home, hpK }
  M.bandits = function (o) {
    const out = [], dir = (o.dir || (o.toward ? o.toward.clone().sub(o.pos).setY(0) : new V3(0, 0, 1))).clone().normalize(), side = new V3().crossVectors(dir, new V3(0, 1, 0)).normalize();
    for (let i = 0; i < o.n; i++) {
      const row = Math.ceil(i / 2), s = i === 0 ? 0 : (i % 2 ? 1 : -1), p = o.pos.clone().addScaledVector(side, s * row * 90).addScaledVector(dir, -row * 70); p.y = Math.max(140, p.y + row * 25);
      out.push(IW.units.spawnPlane({ kind: o.kind || 'raider', team: 'red', role: 'fighter', pos: p, dir, raid: o.raid, tag: o.tag || 'bandit', skill: o.skill || 1, home: o.home, hpK: o.hpK || 1, hunt: o.hunt, speed: o.kind === 'ejet' ? 200 : 0 }));
    }
    return out;
  };

  /* the sea has no edge: 25 km from every ship, target, aircraft in your care and objective, the HUD says to turn back (M.far) */
  const FAR = 25000; let farT = 0;
  function astray() {
    const P = IW.player.pos, near = o => { const p = o.pos || o; return Math.hypot(p.x - P.x, p.z - P.z) < FAR; };
    const marks = () => M.objs.some(o => { const m = o.state === 'active' && o.marker && o.marker(); return m && [].concat(m).some(near); });
    M.far = !(IW.units.ships.some(s => s.alive && near(s)) || IW.units.structures.some(near) || M.wards.some(w => w.alive && near(w)) || marks());
  }

  // ---------------------------------------------------------------- per step
  M.step = function (dt) {
    if (!M.def || M.finished || M.failed) return;
    M.time += dt; if (!M.flew && !IW.player.grounded) M.flew = true;
    for (let i = timers.length - 1; i >= 0; i--) if (M.time >= timers[i].t) { const t = timers[i]; timers.splice(i, 1); t.fn(); if (M.finished || M.failed) return; }
    for (let i = conds.length - 1; i >= 0; i--) { let ok = false; try { ok = conds[i].cond(); } catch (e) { console.error(e); } if (ok) { const c = conds[i]; conds.splice(i, 1); c.fn(); if (M.finished || M.failed) return; } }
    if (M.def.step) M.def.step(M, dt);
    if ((farT -= dt) <= 0) { farT = 1; astray(); }
    if (M.objs.some(o => o.id === 'land' && o.state === 'active')) homeward(dt);
  };
  // ---------------------------------------------------------------- shared events
  const NAMES = { raider: 'fighter', bomber: 'bomber', torpedo: 'torpedo bomber', dive: 'dive bomber', fighter: 'fighter', ejet: 'Wraith jet', jet: 'jet', heron: 'Heron', destroyer: 'destroyer', cruiser: 'cruiser', carrier: 'carrier', tanker: 'tanker',
    aa: 'light gun', flak: 'flak gun', fuel: 'fuel tank', radar: 'radar mast', depot: 'store', barracks: 'barracks', tower: 'control tower', hangar: 'hangar', bunker: 'bunker', raft: 'practice raft', drone: 'target drone', scout: 'scout' };
  M.nameOf = e => NAMES[e.kind] || '';
  IW.on('kill', (v, k) => {
    if (!M.def) return;
    if (v.uid) M.killed.add(v.uid);
    const what = IW.t(NAMES[NAMES[v.role] && v.role !== 'fighter' ? v.role : v.kind] || (v.isPlane ? 'aircraft' : v.kind)), say = (s, ally, who) => IW.hud.feed(IW.t(s, { what, who: IW.t(who || '') }), ally);
    if (v.team === 'blue') {
      if (v.tag === 'wing') { M.stats.wingLost++; if (v.name === 'Hale') M.flags.haleDown = 1; say('{who} is down', true, v.name); M.say(v.name, 'I\'m hit, I\'m going in!'); }
      else if (v.isShip) say('We lost a {what}', true);
      else if (v.isGround) say('Base hit: {what}', true);
      else if (v.isPlane && v.name) say('{who} is down', true, v.name);      // one of the aircraft you are escorting
      return;
    }
    if (k && k.isPlayer) {
      if (v.isPlane) { M.stats.kills++; M.stats.killsBy[v.role] = (M.stats.killsBy[v.role] || 0) + 1; if (v.kind === 'ejet') M.flags.wraith = (M.flags.wraith || 0) + 1; }   // flags.wraith: enemy jets you shot down yourself
      if (v.isShip) M.stats.sunk++; if (v.isGround) M.stats.destroyed++;
      say(v.isShip ? 'You sank a {what}' : v.isGround ? 'You destroyed a {what}' : 'You shot down a {what}');
      IW.hud.killMark();
    } else if (k && k.team === 'blue') say('{who} got a {what}', true, whoIs(k));
    else say(v.isShip ? 'Sunk: {what}' : v.isGround ? 'Destroyed: {what}' : 'A {what} crashed');
  });
  const whoIs = k => k.name || (k.isShip ? 'Ship\'s guns' : k.isGround ? 'Ground guns' : 'A wingman');
  // an enemy your side has crippled and left to you (units.js, lame): its smoke and the brass mark on the HUD say so too. It is
  // only yours to finish when you are flying and near enough to try; otherwise you are just told who hit it
  IW.on('lame', (v, by) => {
    if (!M.def) return; const P = IW.player, you = P.alive && !P.safe && !P.grounded && v.pos && v.pos.distanceTo(P.pos) < 6000;
    IW.hud.feed(IW.t(!you ? '{who} hit a {what}' : by.tag === 'wing' ? '{who} hit a {what}: finish it' : 'Hit a {what}: finish it', { who: IW.t(whoIs(by)), what: IW.t(NAMES[v.role === 'scout' ? v.role : v.kind] || 'aircraft') }), true);
  });
  // a bomber that gives up before it has dropped, because of you or because its leader did
  IW.on('turnedBack', v => { if (M.def) IW.hud.feed(IW.t('A {what} turned back', { what: IW.t(NAMES[v.kind] || 'aircraft') }), true); });
  IW.on('touchdown', e => { if (e.byHand) M.stats.landedByHand++; else M.stats.autolands++; });
  IW.on('playerDown', why => { M.fail(why || 'Shot down.'); });
})();
