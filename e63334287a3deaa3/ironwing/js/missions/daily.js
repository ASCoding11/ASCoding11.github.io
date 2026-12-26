/* The daily sortie (not a mission of the story: `daily`). One short fight a day, one to six minutes and in the air from the first second, the
   same for everybody who flies it that day: the place, the weather, what is against you and one twist all come out of the date (plan), put
   together from the pieces the story is made of. Open once Flight School is flown. Any day can be flown at any time, the last two weeks are on
   its page and the arrows go further back, so nothing is lost by missing one, and nothing counts days in a row.
   save.daily = { days: { '2026-12-23': { won: 1, medal: 'gold', score: { 0: n, 1: n, 2: n } } } }: one optional field of the save, made the first
   time a sortie ends; score is the best at each difficulty, a day flown and lost is there without `won`. The day is the player's own date.
   To add a piece: a place in PLACES, a twist in TWISTS (and its name in the `twists` of the jobs it goes with), or a job in JOBS. That changes
   what days to come look like, and days gone by: their scores stay. */
(function () {
  'use strict';
  const V3 = THREE.Vector3, D = IW.daily = {}, P2 = n => String(n).padStart(2, '0');
  const FIRST = Date.UTC(2026, 11, 1) / 864e5;      // the first day there is: 1 December 2026
  // ---------------------------------------------------------------- days
  const num = s => { const [y, m, d] = s.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 864e5); }, key = n => new Date(n * 864e5).toISOString().slice(0, 10);
  D.today = () => { const q = IW.test && IW.params.get('day'); if (q) return q; const d = new Date(); return d.getFullYear() + '-' + P2(d.getMonth() + 1) + '-' + P2(d.getDate()); };
  D.shift = (day, n) => key(num(day) + n); D.first = key(FIRST);
  D.say = (day, o) => new Date(num(day) * 864e5).toLocaleDateString(document.documentElement.lang === 'es' ? 'es' : 'en-GB', Object.assign({ timeZone: 'UTC' }, o || { weekday: 'long', day: 'numeric', month: 'long' }));
  const box = () => { const b = IW.save.daily; return b && typeof b === 'object' && b.days && typeof b.days === 'object' ? b : null; };
  D.rec = day => { const b = box(), r = b && b.days[day]; return r && typeof r === 'object' ? r : null; };
  D.best = (day, diff) => { const r = D.rec(day), n = r && r.score && r.score[diff]; return typeof n === 'number' && n > 0 && isFinite(n) ? n : 0; };
  D.count = () => { const b = box(); return b ? Object.keys(b.days).filter(k => (b.days[k] || {}).won).length : 0; };
  const own = day => { if (!box()) IW.save.daily = { days: {} }; const L = IW.save.daily.days; return L[day] = L[day] && typeof L[day] === 'object' ? L[day] : {}; };
  // a sortie brought home: keeps its score and medal if they are the best of that day; gives back the best there was
  D.keep = function (total, medal) {
    const r = own(def.day), d = IW.mission.diff, was = D.best(def.day, d), rank = { gold: 3, silver: 2, bronze: 1 };
    r.won = 1; if ((rank[medal] || 0) > (rank[r.medal] || 0)) r.medal = medal; if (total > was) { if (!r.score || typeof r.score !== 'object') r.score = {}; r.score[d] = total; } return was;
  };
  IW.on('missionFailed', () => { if (IW.mission.def === def && IW.mission.flew) { own(def.day); IW.persist(); } });

  // ---------------------------------------------------------------- the pieces
  const DAYLIGHT = ['morning', 'dawn', 'noon', 'overcast', 'sunset', 'dusk', 'night'];
  const PLACES = {
    sea: { name: 'Open sea', moods: DAYLIGHT.concat('storm'), build: W => { W.addIsland({ x: -9000, z: 6000, r: 900, h: 110, seed: 21 }); } },
    field: { name: 'Kestrel Field', moods: DAYLIGHT, field: true, build() {} },
    tern: { name: 'Tern Rock', moods: DAYLIGHT, build: W => { W.addIsland({ x: -5200, z: 5600, r: 2300, h: 620, seed: 23, type: 'volcano' }); W.addIsland({ x: 5200, z: 2600, r: 620, h: 55, seed: 14 }); } },
    skarn: { name: 'Skarn Island', moods: ['north', 'overcast', 'dusk', 'night', 'storm'], build: W => { W.addIsland({ x: 6400, z: 4800, r: 2600, h: 760, seed: 31, type: 'range', snow: 520 }); W.addIsland({ x: -7400, z: 3200, r: 900, h: 260, seed: 43, type: 'range', snow: 520 }); } }
  };
  const SKY = { morning: 'Clear morning', dawn: 'First light', noon: 'Noon', overcast: 'Low grey cloud', sunset: 'Sunset', dusk: 'Last light', night: 'Night', storm: 'Storm', north: 'Cold northern sun' };
  const TWISTS = {
    alone: ['On your own', 'No wingmen today. Whatever comes, comes for you.'],
    light: ['Half the rounds', 'The guns are half full. Short bursts, close in, or land and rearm.'],
    swarm: ['Twice as many', 'Twice as many of them as usual, and each takes half as much.'],
    aces: ['Their best', 'Fewer of them today, but these are the best pilots they have.'],
    hurt: ['Patched up', 'Your aircraft came out of repair an hour ago: it starts with sixty of its hundred.'],
    jet: ['The Whistler', 'You have the Whistler jet today, and so do they: Wraiths.'],
    rockets: ['Rockets only', 'No bombs on board today: eight rockets, and as many again each time you land.'],
    clock: ['Short of fuel', 'There is fuel for four minutes over the fight. After that, the day is theirs.']
  };
  const WHO = { bomber: 'level bombers', dive: 'dive bombers', torpedo: 'torpedo bombers' };
  const JOBS = {
    raid: {
      title: 'Break Up the Raid', twists: ['alone', 'light', 'swarm', 'aces', 'hurt'], places: ['sea', 'field', 'tern', 'skarn'], loadout: { bombs: 0, rockets: 4 },
      line: p => p.place === 'field' ? 'One raid on Kestrel Field. Turn half of it back before it drops.' : 'One raid on the Resolute. Turn half of it back before it drops.',
      orders: p => [{ bomber: 'Level bombers, at a thousand metres. They hold their course: climb to them, take the leader first, and break away before their gunners have you.', dive: 'Dive bombers, at fourteen hundred metres. Once they tip over nobody can stop them, so catch them while they still fly level.', torpedo: 'Torpedo bombers, low on the water. They drop a kilometre out: be among them long before that.' }[p.foe], 'Half of them shot down or turned back, and the raid is broken up. If more than half drop their loads, they got through.'],
      goals: [{ text: 'Let none of them drop', ok: (s, M) => M.flags.dropped === 0 }, { text: 'Shoot down 2 aircraft yourself', ok: s => s.kills >= 2 }, { text: 'Take less than 40 damage', ok: s => s.damage < 40 }]
    },
    sky: {
      title: 'Clear the Sky', twists: ['alone', 'light', 'swarm', 'aces', 'hurt', 'jet'], places: ['sea', 'field', 'tern', 'skarn'], loadout: { bombs: 0, rockets: 4 }, par: 360,
      line: () => 'Their fighters are over our water. Shoot all of them down.',
      orders: () => ['They come in two groups: the second follows as soon as the first is nearly beaten.', 'Turn hard when one is behind you, and shoot when it has gone past.'],
      goals: [{ text: 'Shoot down 3 aircraft yourself', ok: s => s.kills >= 3 }, { text: 'Take less than 40 damage', ok: s => s.damage < 40 }, { text: 'Be done inside 4 minutes', ok: s => s.time < 240 }]
    },
    convoy: {
      title: 'Sink the Tankers', twists: ['alone', 'rockets', 'hurt', 'light'], places: ['sea', 'tern', 'skarn'], loadout: { bombs: 2, rockets: 8 }, par: 480,
      line: () => 'Two small tankers and a destroyer, five kilometres off. Sink both tankers.',
      orders: () => ['The tankers are unarmed. The destroyer beside them is not, and two fighters fly over them.', 'Come in along the line of the ships, change direction on the way, and leave low. The Resolute is close: land on her for more bombs and rockets.'],
      goals: [{ text: 'Sink the destroyer as well', ok: (s, M) => IW.units.alive('dd') === 0 }, { text: 'Take less than 40 damage', ok: s => s.damage < 40 }, { text: 'Be done inside 6 minutes', ok: s => s.time < 360 }]
    },
    scouts: {
      title: 'Catch the Scouts', twists: ['light', 'hurt', 'clock', 'jet'], places: ['sea', 'field', 'tern', 'skarn'], loadout: { bombs: 0, rockets: 4 }, par: 360,
      line: () => 'Three scouts are counting what we have. Not one of them may get home.',
      orders: () => ['Three two-seaters, going round us in a wide ring. They have a gunner in the back and no wish to fight.', 'Your wingmen keep watch over the ship: the scouts are yours. After five minutes they turn for home.'],
      goals: [{ text: 'Take less than 40 damage', ok: s => s.damage < 40 }, { text: 'Be done inside 4 minutes', ok: s => s.time < 240 }, { text: 'One round in ten on the target', ok: s => s.shots > 0 && s.hits / s.shots >= 0.1 }]
    }
  };
  /* what a day brings. The job never comes twice running: every four days in a row, counted from day 0, hold all four, in an order of their own */
  const order = b => { const r = IW.rng(b * 7919 + 17), L = Object.keys(JOBS); r(); r(); for (let i = 3; i > 0; i--) { const j = r() * (i + 1) | 0; [L[i], L[j]] = [L[j], L[i]]; } return L; };
  const jobOf = n => { const b = Math.floor(n / 4), L = order(b), was = order(b - 1)[3]; if (L[0] === was) [L[0], L[1]] = [L[1], L[0]]; return L[n - b * 4]; };
  D.plan = function (day) {
    const n = num(day), r = IW.rng((n * 2654435761) >>> 0); r(); r(); r(); const one = L => L[r() * L.length | 0];
    const job = jobOf(n), J = JOBS[job], place = one(J.places), mood = one(PLACES[place].moods), foe = place === 'field' ? one(['bomber', 'dive']) : one(['dive', 'torpedo']), twist = one(J.twists);
    return { day, job, place, mood, foe, twist, side: r() < 0.5 ? -1 : 1, turn: (r() - 0.5) * 0.8 };
  };

  // ---------------------------------------------------------------- the mission, made for the day that is picked
  const def = {
    id: 'daily', daily: true, kind: 'Daily sortie', open: () => !!(IW.save.missions.school || {}).done, locked: 'Finish Flight School to open it.', day: '', plan: null,
    get title() { return JOBS[this.plan.job].title; }, get line() { return JOBS[this.plan.job].line(this.plan); }, get mood() { return this.plan.mood; }, get strike() { return this.plan.job === 'convoy'; },
    get aircraft() { return this.plan.twist === 'jet' ? 'jet' : undefined; }, get par() { return JOBS[this.plan.job].par; }, get medals() { return JOBS[this.plan.job].goals; },
    get loadout() { const l = Object.assign({}, JOBS[this.plan.job].loadout); if (this.plan.twist === 'rockets') l.bombs = 0; return l; },
    get briefing() { return JOBS[this.plan.job].orders(this.plan); },
    get facts() { const p = this.plan, J = p.job === 'raid' ? WHO[p.foe] : { sky: p.twist === 'jet' ? 'Wraith jets' : 'fighters', convoy: 'tankers and a destroyer', scouts: 'scouts' }[p.job]; return [PLACES[p.place].name, SKY[p.mood], J]; },
    get twist() { const p = this.plan; return p.twist === 'jet' && p.job === 'scouts' ? [TWISTS.jet[0], 'You have the Whistler jet today: very fast, and wide in the turn.'] : TWISTS[p.twist]; },
    build(M) {
      const p = this.plan, W = IW.world; PLACES[p.place].build(W); M.home = null;
      if (PLACES[p.place].field) { M.home = { deck: IW.kestrelField(M), at: new V3(0, 0, 0) }; }
      else { const G = M.carrierGroup({ pos: new V3(0, 0, 0), heading: 0, speed: 8, escorts: p.job === 'convoy' ? [[-900, -500]] : undefined }); M.home = { deck: G.deck, at: G.carrier.pos, ship: G.carrier }; }
      if (p.job === 'convoy') {
        const c = new V3(p.side * 900, 0, 5200), h = p.side * 1.9, dir = new V3(Math.sin(h), 0, Math.cos(h)), side = new V3(Math.cos(h), 0, -Math.sin(h));
        for (let i = 0; i < 2; i++) M.ship({ kind: 'tanker', team: 'red', pos: c.clone().addScaledVector(dir, -480 * i), heading: h, speed: 6, hp: 600, tag: 'tanker', uid: 't' + i, name: 'tanker' });
        M.ship({ kind: 'destroyer', team: 'red', pos: c.clone().addScaledVector(side, -650 * p.side).addScaledVector(dir, -200), heading: h, speed: 6, zigzag: 42, tag: 'dd', uid: 'd0' });
      }
    },
    setup(M) {
      const p = this.plan, tw = p.twist, P = IW.player, U = IW.units, H = M.home, jet = tw === 'jet', k = tw === 'swarm' ? 2 : 1, ace = tw === 'aces', hpK = tw === 'swarm' ? 0.5 : ace ? 1.2 : 1, skill = ace ? 1.3 : 1;
      const a = p.side * (0.9 + p.turn), way = new V3(Math.sin(a), 0, Math.cos(a)), out = (d, h) => H.at.clone().setY(0).addScaledVector(way, d).setY(h), won = () => { over = true; M.after(2.5, () => M.complete()); }; let over = false;
      M.when(() => H.ship && !H.ship.alive, () => M.fail('The Resolute was sunk.'));
      if (p.job === 'convoy') M.airStart(H.at.clone().add(new V3(p.side * 300, 800, 900)), new V3(0, 0, 1), 125); else M.airStart(out(900, p.job === 'raid' && p.foe === 'torpedo' ? 500 : 850), way, jet ? 180 : 125);
      if (tw !== 'alone') M.wingmen(2);
      if (tw === 'light') { const half = () => { P.ammo = Math.min(P.ammo, IW.TUNING.guns.ammo / 2); }; half(); this.ammo = half; } else this.ammo = null;
      if (tw === 'hurt') P.hp = 60;
      if (tw === 'clock') { M.obj('clock', 'Fuel left', { count: () => { const t = Math.max(0, Math.ceil(240 - M.time)); return Math.floor(t / 60) + ':' + P2(t % 60); } }); M.when(() => M.time >= 240 && !over, () => M.fail('Time ran out.')); }
      if (p.job === 'raid') {
        const R = U.newRaid(), n = (ace ? 4 : 5) * k, field = H.ship ? null : U.byTag('base').filter(e => e.kind === (p.foe === 'dive' ? 'fuel' : 'hangar')), alt = p.foe === 'bomber' ? 1000 : p.foe === 'dive' ? 1400 : 500;
        const r = U.raid({ pos: out(p.foe === 'torpedo' ? 9500 : 10500, alt), dir: way.clone().negate(), count: n, kind: p.foe, role: p.foe, alt, target: field ? field[0] : H.ship, tag: 'w', escort: (M.diff < 1 ? 1 : 2) * k, escortTag: 'w', skill, raid: R, hpK });
        for (const e of r.escorts) { e.maxHp *= hpK; e.hp = e.maxHp; } if (field) r.planes.forEach((b, i) => { b.target = field[p.foe === 'dive' ? i % field.length : 0]; });
        const left = () => R.coming().length; if (H.ship) M.site = { title: 'Resolute', short: 'Ship', left: () => Math.max(0, H.ship.hp / H.ship.maxHp), floor: 0, parts: [] }; else M.site = { title: 'Kestrel Field', short: 'Field', left: IW.kestrelLeft, floor: 0, parts: U.byTag('base') };
        M.obj('raid', 'Break up the raid', { count: () => !left() && R.falling() ? (IW.combat.torps.length ? 'torpedoes running' : 'bombs falling') : left() + (left() === 1 ? ' bomber' : ' bombers'), marker: R.coming });
        M.say(H.ship ? 'Resolute' : 'Kestrel Field', { bomber: 'Bombers, straight ahead of you, at a thousand metres. Go for the leader.', dive: 'Dive bombers, straight ahead of you, at fourteen hundred metres. Go for the leader.', torpedo: 'Torpedo bombers, straight ahead of you, low on the water. Go for the leader.' }[p.foe]);
        M.when(() => !left() && !R.falling(), () => { const held = R.stopped(); M.flags.dropped = R.dropped; R.end(); if (held) { M.done('raid'); M.say(H.ship ? 'Resolute' : 'Kestrel Field', R.dropped ? 'That broke them up. The rest are running for home.' : 'Not one of them dropped on us. Beautiful.'); won(); } else { M.lose('raid'); M.fail('They got through.'); } });
      }
      if (p.job === 'sky') {
        const n = (ace ? 2 : 3) * k, group = (d, h) => M.bandits({ n, pos: P.pos.clone().setY(h).addScaledVector(P.fwd().setY(0).normalize(), d), toward: P.pos, kind: jet ? 'ejet' : 'raider', tag: 'foe', skill, hpK }), up = () => U.byTag('foe').filter(e => e.alive && !e.quit);
        let more = true; group(4200, 1300); M.obj('sky', 'Shoot all of them down', { count: () => (up().length + (more ? n : 0)) + ' left', marker: up });
        M.say('Hale', jet ? 'Wraiths, dead ahead. Same speed as us this time.' : 'Fighters, dead ahead. Let them come.');
        M.when(() => up().length <= k, () => { more = false; group(4600, 1500); M.say('Hale', 'Here come the others.'); M.when(() => up().length === 0, () => { if (!M.stats.shots) return M.fail('You left it to your wingmen.'); M.done('sky'); M.say('Hale', 'That was the last of them. The sky is ours.'); won(); }); });
      }
      if (p.job === 'convoy') {
        const lead = U.byTag('tanker')[0]; M.bandits({ n: 2, pos: lead.pos.clone().add(new V3(0, 1100, 500)), toward: P.pos, tag: 'cap', skill, hpK });
        M.obj('tankers', 'Sink both tankers', { count: () => (2 - U.alive('tanker')) + '/2', marker: () => U.byTag('tanker').filter(s => s.alive) }); M.obj('dd', 'Sink the destroyer', { optional: true, marker: () => U.byTag('dd').filter(s => s.alive) });
        M.say('Strike lead', 'Two tankers, dead ahead, and a destroyer looking after them.'); M.when(() => U.alive('dd') === 0, () => M.done('dd')); M.when(() => U.alive('tanker') === 1, () => M.say('Strike lead', 'One tanker gone. Now the other.'));
        M.when(() => U.alive('tanker') === 0, () => { M.done('tankers'); M.say('Strike lead', 'Both tankers are gone. That will do nicely.'); won(); });
      }
      if (p.job === 'scouts') {
        // one at your height, one high, one low, the ring between 2.4 and 3.6 km as the day has it
        const c = H.at, L = [], ring = 3000 + p.turn * 1500, alts = [850].concat(p.side > 0 ? [1500, 450] : [450, 1500]); for (let i = 0; i < 3; i++) { const b = a + i * 2.09, at = c.clone().setY(alts[i]).add(new V3(Math.sin(b) * ring, 0, Math.cos(b) * ring)); L.push(U.spawnPlane({ kind: 'dive', role: 'scout', team: 'red', pos: at, dir: new V3(-Math.cos(b), 0, Math.sin(b)), home: c, ring, alt: alts[i], droneSpeed: 98, hpK: 0.9, tough: 0.08, tag: 'scout' })); }
        const up = () => L.filter(e => e.alive); M.obj('scouts', 'Shoot down the scouts', { count: () => up().length + ' left', marker: up });
        M.say('Resolute', 'Three scouts, going round us in a ring. The first one is right in front of you.');
        M.when(() => !up().length, () => { M.done('scouts'); M.say('Resolute', 'All three down. They will learn nothing today.'); won(); });
        M.when(() => M.time > 300 && up().length, () => { M.say('Resolute', 'They are turning for home! Now or never.'); for (const e of up()) e.quit = e.pos.clone().sub(c).setY(0).normalize(); M.when(() => up().some(e => e.gone || e.pos.distanceTo(c) > 9000), () => M.fail('A scout got home.')); });
      }
    }
  };
  // (half the rounds stays half the rounds after a landing)
  IW.on('rearmed', () => { if (IW.mission.def === def && def.ammo) def.ammo(); });
  D.pick = function (day) { const n = IW.clamp(num(day), FIRST, num(D.today())); def.day = key(n); def.plan = D.plan(def.day); return def; };
  D.pick(D.today()); IW.missions.register(def);
})();
