/* Scramble (not a mission of the story: `endless`). Waves that never end, over the sea round the Resolute, in a Kestrel. Open once
   Hold the Atoll or Fleet Shield is won; in the flight plan and on the title screen. Every wave brings something more: fighters
   (1, 2), dive bombers after the ship (3), torpedo bombers (4), Wraith jets (5), then all of them, more and better each time.
   A wave is over when its bombers are down or gone and its fighters are down; the Wraiths go home after a while, for a Kestrel
   cannot make them stay. Between waves there is time to land and rearm, and a new wingman comes up for one you lost. It ends when
   you are lost or the Resolute is (or you give up), and there is no checkpoint. Best wave and score by difficulty are kept in
   save.missions.scramble = { wave: { d: n }, score: { d: n } } (js/debrief.js). */
(function () {
  'use strict';
  const V3 = THREE.Vector3, LULL = 30, FIT = 14, JETS = 55, PATIENCE = 115, COST = 0.13;      // s between waves, FIT if your aircraft is sound and has rounds to spare (and in any case the next one comes as soon as you are rearmed); s the Wraiths stay; s before the next wave comes anyway, if you never went for this one; the share of her hull a wave costs when every bomber of it drops (her crew mends 5% between waves)
  const SKIES = ['morning', 'dawn', 'noon', 'overcast', 'sunset'];
  let G = null, runs = 0, turn = 0;
  IW.on('torpedoHit', s => { const M = IW.mission; if (G && s === G.carrier && M.def && M.def.id === 'scramble') { M.flags.torpHit = 1; M.say('Resolute', 'Torpedo hit! We\'re still making way.'); } });
  IW.on('rearmed', () => { const M = IW.mission; if (M.def && M.def.id === 'scramble') M.flags.fresh = 1; });
  /* what comes in wave n (from 1): the first seven are written out, each with something the one before did not have; from the eighth on
     they are made up of everything, one aircraft more each time up to MOST (what a slow computer can draw) */
  const FIRST = [
    { f: 2, call: 'Two fighters, coming straight in. Launch!' },
    { f: 4, call: 'Four fighters this time.' },
    { d: 4, f: 2, call: 'Dive bombers, high! They want the ship.' },
    { t: 3, f: 3, call: 'Torpedo bombers, low on the water! Stop them before they drop.' },
    { j: 2, f: 3, call: 'Jets! Two Wraiths, very fast. Turn hard and make them miss.' },
    { t: 3, d: 3, f: 3, call: 'Torpedoes from one side, dive bombers from the other!' },
    { j: 2, d: 4, f: 3, call: 'Wraiths again, and dive bombers behind them!' }
  ], MOST = 15;
  const plan = n => {
    if (n <= FIRST.length) return FIRST[n - 1];
    const k = n - FIRST.length, w = { t: 3, d: 3, f: 3, j: k % 2 ? 0 : 2, call: k % 2 ? 'Everything they have left, from every side!' : 'All of them, and Wraiths on top!' };
    for (let i = 0; i < k && w.t + w.d + w.f + w.j < MOST; i++) w[['t', 'd', 'f'][i % 3]]++;
    return w;
  };
  // and the pilots get better: from the fourth wave they aim, turn and hit a little more each time, and from the seventh and the eleventh
  // one more of them comes for you at once. Laid over the numbers of the difficulty you fly at (IW.diff, core.js), so that even on Recruit it ends
  const better = (d, n) => { const k = Math.max(0, n - 3); return Object.assign({}, d, { aiAim: d.aiAim * (1 + Math.min(12, k) * 0.05), aiTurn: d.aiTurn * (1 + Math.min(12, k) * 0.02), dmgTaken: d.dmgTaken * (1 + Math.min(16, k) * 0.05), onYou: d.onYou + (n > 6 ? 1 : 0) + (n > 10 ? 1 : 0) }); };
  IW.missions.register({
    id: 'scramble', endless: true, open: () => ['atoll', 'fleetshield'].some(id => (IW.save.missions[id] || {}).done), title: 'Scramble', kind: 'Endless', get mood() { return SKIES[runs++ % SKIES.length]; },
    line: 'Wave after wave, until they get you or the Resolute. How far can you go?',
    locked: 'Win Hold the Atoll or Fleet Shield to open it.',
    briefing: [
      'No orders this time, and no end: they keep coming until you are shot down or the Resolute goes under.',
      'First fighters. Then dive bombers, high up, and torpedo bombers, down on the water: those are after the ship, so go for them first. Later the Wraiths come.',
      IW.byTouch('Between waves you have a short while to land on the Resolute. Hold L near her: the crew rearms and repairs your aircraft in four seconds.', 'Between waves you have a short while to land on the Resolute. Hold Land near her: the crew rearms and repairs your aircraft in four seconds.'),
      'Every wave you beat is worth 500 points, every aircraft 100, and a wave that never touches the ship 250 more. There are no checkpoints.'
    ],
    loadout: { bombs: 0, rockets: 6 },
    medals: [],
    build(M) { G = M.carrierGroup({ pos: new V3(0, 0, 0), heading: 0, speed: 12, escorts: [[1000, -200], [-1000, -400], [0, 1500]] }); },
    setup(M) {
      const P = IW.player, U = IW.units, cv = G.carrier, F = M.flags; F.wave = 0; F.beaten = 0; F.clean = 0;
      const at = (a, d, h) => cv.pos.clone().add(new V3(Math.sin(a) * d, h, Math.cos(a) * d));
      M.launch(G.deck); M.wingmen(2);
      M.obj('takeoff', 'Launch', {}); M.when(() => !P.grounded && P.pos.y > 50, () => M.done('takeoff'));
      M.obj('cv', 'Keep the Resolute afloat', { count: () => Math.max(0, Math.round(cv.hp / cv.maxHp * 100)) + '%', marker: null });
      const next = () => {
        const n = ++F.wave, near = n < 3 ? 0.72 : 1, w = plan(n), skill = 1 + Math.min(0.4, n * 0.03), tag = 'w' + n, hull = cv.hp, R = U.newRaid(), mine = ++turn, a = Math.random() * Math.PI * 2, raid = (kind, count, ang, d, alt, esc) => { const p = at(ang, d, alt); return U.raid({ pos: p, dir: cv.pos.clone().sub(p).setY(0).normalize(), count, kind, role: kind, alt, target: cv, tag, escort: esc, escortTag: tag, wave: n, skill, raid: R }); };
        M.row = better(IW.TUNING.diff[M.diff], n); const t0 = M.time, js = [];
        // the fighters fly in front of the bombers they came with, or by themselves where there are none
        R.cost = COST; if (w.d) raid('dive', w.d, a, 7500, 1600, w.t ? 0 : w.f);
        if (w.t) raid('torpedo', w.t, a + (w.d ? 2.4 : 0), 7500, 500, w.f);
        if (!w.d && !w.t) M.bandits({ n: w.f, pos: at(a, 6500 * near, 1300 * near), toward: P.pos, tag, skill, raid: R });
        if (w.j) js.push(...M.bandits({ n: w.j, kind: 'ejet', pos: at(a + 1.2, 8500, 1700), toward: P.pos, tag, skill, raid: R }));
        IW.hud.toast(IW.t('Wave {n}', { n })); M.say('Resolute', w.call);
        const all = () => U.planes.filter(e => e.raid && e.alive && !e.quit), bombers = () => all().filter(e => e.role !== 'fighter' && e.st !== 'egress'), todo = () => all().filter(e => e.role === 'fighter' || e.st !== 'egress');
        M.obj('wave', 'Beat wave ' + n, { count: () => { const k = todo().length; return !k && IW.combat.torps.length ? 'torpedoes running' : !k && R.falling() ? 'bombs falling' : k + ' left'; }, marker: () => bombers().concat(all().filter(e => e.role === 'fighter')) });
        if (js.length) M.when(() => M.time > t0 + JETS, () => { const up = js.filter(j => j.alive && !j.lame); for (const j of up) j.quit = j.pos.clone().sub(cv.pos).setY(0).normalize(); if (up.length) M.say('Resolute', 'The Wraiths are out of fuel. They\'re going home.'); });
        // nobody up there to meet them: they do not wait for you, and the next wave comes on top of this one
        M.after(PATIENCE, () => { if (mine === turn && !R.met && todo().length) next(); });
        M.when(() => mine !== turn || !todo().length && !IW.combat.torps.length && !R.falling(), () => {
          if (mine !== turn) return; R.end();
          F.beaten = n; const clean = cv.hp >= hull; if (clean) F.clean++;
          const fled = js.some(j => j.alive && j.quit);      // (the Wraiths went home by themselves: nobody beat them)
          M.say('Resolute', fled ? clean ? 'That wave is over: the rest have gone home, and not a scratch on us. Rearm if you need to.' : 'That wave is over: the rest have gone home. The fires are under control. Rearm if you need to.' : clean ? 'Wave beaten, and not a scratch on us. Rearm if you need to.' : 'Wave beaten. The fires are under control. Rearm if you need to.');
          cv.hp = Math.min(cv.maxHp, cv.hp + cv.maxHp * 0.05);      // her crew at work between waves
          IW.hud.toast(IW.t(fled ? 'Wave {n} is over' : 'Wave {n} beaten', { n })); reserves();
          const go = M.time + (P.state === 'fly' && P.hp > 60 && P.ammo > 600 ? FIT : LULL); M.obj('wave', 'Next wave', { count: () => Math.max(0, Math.ceil(go - M.time)) + ' s', marker: () => cv.toWorld(0, cv.deckY + 20, -60) }); F.fresh = 0; M.when(() => M.time >= go || F.fresh, next);
        });
      };
      // someone for a wingman you have lost: whoever has not flown yet, and after that one of those who went into the sea, picked up (the one longest out of it)
      const roster = ['Hale', 'Okoro', 'Brandt', 'Ruiz'], flown = ['Hale', 'Okoro'];
      const reserves = () => { const up = U.byTag('wing').filter(w => w.alive && !w.falling), free = L => L.find(x => !up.some(w => w.name === x)); if (up.length > 1) return; const back = !free(roster.filter(x => !flown.includes(x))), name = back ? free(flown) : free(roster.filter(x => !flown.includes(x))); if (back) flown.splice(flown.indexOf(name), 1); flown.push(name); M.after(4, () => { if (!P.alive || P.grounded) return; const slot = up.length && up[0].slot[0] < 0 ? 1 : 0, w = M.wingmen(slot + 1, { pos: cv.toWorld(0, 260, 700), only: slot, name })[0]; if (w) M.say(name, back ? 'They fished me out of the sea. New Kestrel, same wing. I am back with you, lead.' : 'Joining you, Kestrel lead.'); }); };
      M.say('Resolute', 'Scramble! They are coming for us. Launch and stay close.'); M.after(5, next);
      M.when(() => !cv.alive, () => M.fail('The Resolute was sunk.'));
    }
  });
})();
