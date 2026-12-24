/* WWII: Ironwing debrief: what the two end screens say: the score (at the foot of this file) and, when a mission fails, why. IW.debrief.hit is told of everything that hurts you (flight.js), and
   IW.debrief.lost(reason) turns the way a mission ended into { key, say, vars, tip }: one line on what brought you down and one
   piece of advice for it. The advice is looked up by what did it and by the mission: TIPS[key][mission id], else TIPS[key]['*'].
   Every reason a mission can fail with needs a key in REASON and a '*' line in TIPS (tests/play.js, advice). Keep each tip to one
   thing to do differently, and true: the figures are the ones in IW.TUNING and the missions. */
(function () {
  'use strict';
  const D = IW.debrief = {}, KEEP = 25;      // s: only what hurt you lately brought you down
  let hits = [], hurtAt = -1;
  D.clear = function () { hits = []; hurtAt = -1; };
  // amt: how much of the airframe it took; from: whose it was; how: 'flak' for a heavy gun's shell, else rounds
  D.hit = function (amt, from, how) {
    const t = IW.mission.time, P = IW.player, f = from || {};
    const key = f.isPlane ? (f.role === 'fighter' ? (f.kind === 'ejet' ? 'wraith' : 'fighter') : 'gunner') : f.isShip ? (how === 'flak' ? 'shipflak' : 'shipgun') : f.isGround ? (f.tag === 'rim' ? 'rim' : how === 'flak' ? 'flak' : 'guns') : 'other';
    hits.push({ t, amt, key, what: IW.mission.nameOf(f) }); if (hits.length > 300) hits.shift();
    if (hurtAt < 0 && P.hp < 45) hurtAt = t;
  };
  // the one that did the most of it lately: [key, what it was]
  function culprit() {
    const now = IW.mission.time, sum = {}, what = {}; let best = 'other';
    for (const h of hits) if (now - h.t < KEEP) { sum[h.key] = (sum[h.key] || 0) + h.amt; (what[h.key] = what[h.key] || {})[h.what] = (what[h.key][h.what] || 0) + h.amt; }
    for (const k in sum) if (sum[k] > (sum[best] || 0)) best = k;
    const w = what[best] || {}; return [best, Object.keys(w).sort((a, b) => w[b] - w[a])[0] || ''];
  }
  const SAY = { fighter: 'Shot down by an enemy fighter.', wraith: 'Shot down by a Wraith jet.', gunner: 'Shot down by the gunners of a {what}.', shipflak: 'Shot down by flak from a {what}.', shipgun: 'Shot down by the light guns of a {what}.',
    flak: 'Shot down by flak from the ground.', guns: 'Shot down by light guns on the ground.', rim: 'Shot down by the big guns on the rim.', other: 'Shot down.' };
  const REASON = D.REASON = {
    'Shot down.': 'other', 'Hit the sea.': 'sea', 'Flew into the ground.': 'ground', 'Hit a structure.': 'solid', 'Landed with the gear up.': 'gear', 'Came down too hard.': 'hard', 'Caught a wingtip.': 'wing', 'Too fast for the deck.': 'fast', 'Touched down nose first.': 'nose',
    'The Resolute was sunk.': 'carrier', 'Kestrel Field was flattened.': 'field', 'The strike was broken up before it reached Tern Rock.': 'strike', 'Every Heron was lost.': 'herons', 'Three of the four jets are lost. Two had to land.': 'jets', 'They got through.': 'raid', 'Time ran out.': 'clock', 'A scout got home.': 'scout', 'You left it to your wingmen.': 'idle', 'You never took off.': 'deck', 'The attack went in without you.': 'stay'
  };
  const WEAVE = 'Big guns aim at where you will be in a few seconds. Change direction every two seconds on the way in, and they keep missing.';
  const TIPS = D.TIPS = {
    // ---- shot down
    fighter: {
      '*': 'When one gets behind you, turn hard and keep turning: a Kestrel turns tighter than anything they fly. Flying straight is what lets them hit you.',
      dawnstrike: 'Their fighters come for you about six kilometres from the ships. Beat them there, because inside four kilometres the ships\' guns join in.',
      longreach: 'Fight beside the Herons, not out on your own. The fighters want the bombers, so you can shoot at them while they are busy.',
      fleetshield: 'Fighters come in with every attack. When one is behind you, turn hard until you have shaken it off, and only then go back to the bombers.',
      reefraid: 'Their fighters take off when you are five kilometres from the reef. Catch them while they are still low and slow, before you go for the targets.',
      blackwater: 'A burning tanker brings more fighters, from the north-east. Turn to face them as they arrive and leave the ships until they are beaten.',
      thunderhead: 'They are after the jets. Let them go past you and shoot from behind. If one turns on you instead, turn hard until it gives up.',
      lastlight: 'The one that got you had a propeller, and you fly a jet: don\'t turn with it. Fly straight past, get two kilometres away, then come back shooting.'
    },
    wraith: {
      '*': 'A Wraith is much faster than you, but it turns wide. Break hard across its path as it comes in, and it will shoot past you.',
      narrows: 'Don\'t stay to fight them. Full throttle, down the fjord to the south: flat out, a Whistler is a little faster than a Wraith.',
      lastlight: 'Beat the Wraiths well away from the ships. With one behind you, turn hard, then use your speed to get clear and come back at it.'
    },
    gunner: { '*': 'Bombers have gunners, and they reach 500 metres. Open fire from about 700, then turn away before you are that close.' },
    shipflak: {
      '*': WEAVE,
      blackwater: 'The destroyers have the big guns, on both sides of the tankers. Come in along the line of tankers, change direction every two seconds, and leave low.',
      lastlight: 'Let the Herons reach her first, because the guns shoot at whatever is nearest. Then go in behind them, and change direction every two seconds.'
    },
    shipgun: { '*': 'A ship\'s light guns reach 1,700 metres, and circling keeps you inside that. Make one fast pass, fly on for two kilometres, then turn back.' },
    flak: {
      '*': WEAVE,
      longreach: 'You don\'t have to fly over Tern Rock. Turn away four kilometres out, let the Herons bomb, and meet them again as they come out.',
      reefraid: 'Take the three flak guns first. Fire your rockets from 900 metres and turn away at once: each gun you silence makes the rest easier.',
      narrows: 'Fire your rockets at the masts from 900 metres, then break west over the rim at once. Don\'t fly on over the guns.'
    },
    guns: {
      '*': 'Light guns reach 1,700 metres. Come in fast, shoot on the way, and keep going: flying round for another try in the same place is what gets you hit.',
      reefraid: 'Drop your bombs in one fast pass, fly on out over the sea, and come back from another side. The light guns reach 1,700 metres.',
      narrows: 'Fire your rockets at the masts from 900 metres, then break west over the rim at once. Don\'t fly on over the guns.'
    },
    rim: { '*': 'The radar saw you, and that woke the guns on the rim. Stay below 430 metres all the way up the fjord and they never fire.' },
    other: { '*': 'When you are hit, turn hard and keep turning. Flying straight is what lets them hit you again.' },
    // ---- ran into something
    sea: {
      '*': 'When PULL UP flashes, forget the target and pull up. Start your turn away while you still have 200 metres under you.',
      fleetshield: 'Torpedo bombers fly only thirty metres above the waves. Shoot at them from above, on your way across: don\'t follow them down.',
      blackwater: 'The sea is hard to see at night. Watch ALT, and stay above 200 metres except on the run in.'
    },
    ground: {
      '*': 'When PULL UP flashes, forget the target and pull up. ALT counts from the ground under you, not from the hill ahead.',
      narrows: 'A Whistler turns wide at full speed. Ease the throttle down to about half in the fjord, and look one bend ahead.'
    },
    ridge: { '*': 'Come round wide for another try, and attack shallow and slow: from two kilometres out, at half throttle. Pull up early, because the ground behind the masts is higher than the masts.' },      // (past the fjord, with a mast still up: narrows.js, flags.head)
    solid: { '*': 'Turn away 300 metres short of whatever you attack. Your rounds and rockets carry on without you.' },
    // ---- the landing
    short: { '*': IW.byTouch('You came in too low. Keep ON SLOPE showing all the way in, or hold L and let auto-land bring you down.', 'You came in too low. Keep ON SLOPE showing all the way in, or hold Land and let auto-land bring you down.') },
    gear: { '*': IW.byTouch('Lower the wheels before you land (G). Or hold L near the deck: auto-land lowers them for you.', 'Lower the wheels before you land: tap Gear. Or hold Land near the deck: auto-land lowers them for you.') },
    hard: { '*': 'Don\'t dive at the deck. Keep ON SLOPE showing, and leave a little throttle on until the wheels touch.' },
    wing: { '*': 'Get your wings level before you touch down. Line up early, two kilometres out, so there is nothing left to correct.' },
    fast: { '*': 'Slow down earlier. Two kilometres out, bring the throttle down to about a third, and touch down with SPD near 220.' },
    nose: { '*': 'Lift the nose a little just before the wheels touch. The front of the aircraft should come down last.' },
    // ---- what you were guarding
    carrier: { '*': 'Go for the bombers and leave their fighters to your wingmen. Dive bombers come in at sixteen hundred metres: meet them up there, five kilometres out, not down by the ship.' },
    raid: { '*': 'Take the leader first, the one with the double mark. Hit hard enough he turns back, and when he goes before the bombs do, another goes with him.' },
    clock: { '*': 'Go straight for what the orders name. Everything else in the sky can wait, and none of it stops the clock.' },
    scout: { '*': 'Cut across the ring instead of chasing them round it, and they fly into your guns by themselves.' },
    idle: { '*': 'Your wingmen hold them off you, but the fight is yours. Fire at one yourself: a short burst from behind, inside 600 metres.' },
    torpedo: { '*': 'Torpedoes hurt her most. Meet the torpedo bombers five kilometres out: once they are within one kilometre of the ship it is too late.' },
    field: { '*': 'Go straight for the bombers. Their escorts can\'t hurt the field, and every bomber you stop is a load of bombs that never falls.' },
    strike: { '*': 'Fly a kilometre ahead of the Herons and meet the fighters head-on, before they are in among the bombers.' },
    herons: { '*': 'Stay within a kilometre of the Herons all the way out. The last fighters come from the north, from behind them.' },
    jets: { '*': 'Stay close to the jets. A fighter that has to turn away from you is not shooting at them, so drive each one off and go back.' },
    // ---- true whatever hit you
    dry: { '*': 'You had no rounds left. Fire in short bursts, inside 600 metres, and land to rearm before the guns run dry.' },
    deck: { '*': IW.byTouch('Take off first: hold W until you are in the air. Guns and wingmen only wound a few of them: the rest get through unless you fly out to meet them.', 'Take off first: push the throttle bar all the way up. Guns and wingmen only wound a few of them: the rest get through unless you fly out to meet them.') },
    stay: { '*': IW.byTouch('The attack will not wait for you. Hold W for full throttle and let her run straight off the bow: she lifts off by herself.', 'The attack will not wait for you. Push the throttle bar all the way up and let her run straight off the bow: she lifts off by herself.') },
    hurt: { '*': 'You flew on with a badly damaged aircraft. When AIRFRAME is under half, break off and land: the crew repairs it in four seconds.' }
  };
  // reason: what the mission failed with (M.failReason, English). An unknown one is shown as it is, without advice
  D.lost = function (reason) {
    const M = IW.mission, P = IW.player, id = M.def && M.def.id; let key = REASON[reason], say = reason, vars = null, tip = key;
    if (!key) return { key: '', say, vars, tip: '' };
    if (key === 'other') {
      const [k, what] = culprit(); key = tip = k; say = SAY[k]; vars = { what: IW.t(what) };
      // out of rounds, or long since badly hurt with somewhere to land near by: that comes before how to fight
      const d = IW.units.decks()[0], home = d && d.toWorld(0, 0, 0).distanceTo(P.pos) < 9000;
      if ((k === 'fighter' || k === 'wraith') && P.ammo <= 0) tip = 'dry'; else if (home && hurtAt >= 0 && M.time - hurtAt > 25) tip = 'hurt';
    } else if (P.landingAt && (key === 'sea' || key === 'ground' || key === 'solid')) tip = 'short';
    else if ((key === 'carrier' || key === 'field' || key === 'jets') && !M.flew) tip = 'deck';
    else if (key === 'carrier' && M.flags.torpHit) tip = 'torpedo';
    else if (key === 'ground' && M.flags.head && !M.flags.blind) tip = 'ridge';
    const L = TIPS[tip]; return { key, say, vars, tip: L[id] || L['*'], why: tip };
  };

  // ---------------------------------------------------------------- the score
  /* What a mission is worth: { rows: [[what, how, points]], total }. The sums are shown on the results screen just as they are
     done here, so keep them ones a player can do in his head. def.par (seconds): how long it may take before the time earns
     nothing; a mission that goes at somebody else's pace (the Herons', the ferry flight's) has none, and no line for the time.
     goals: how many of the three medal goals were met. */
  const P_ = D.POINTS = { plane: 100, ship: 300, ground: 100, goal: 500, whole: 1000, hurt: 10, second: 2, wave: 500, clean: 250 };
  const mmss = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0'); D.clock = mmss;
  D.score = function (def, s, goals) {
    const rows = [], times = (n, k) => IW.num(n) + ' × ' + IW.num(k), hurt = Math.round(s.damage), t = Math.floor(s.time);
    rows.push(['Aircraft downed', times(s.kills, P_.plane), s.kills * P_.plane]);
    if (s.sunk) rows.push(['Ships sunk', times(s.sunk, P_.ship), s.sunk * P_.ship]);
    if (s.destroyed) rows.push(['Targets destroyed', times(s.destroyed, P_.ground), s.destroyed * P_.ground]);
    rows.push(['Goals met', times(goals, P_.goal), goals * P_.goal]);
    rows.push(['Damage taken', IW.num(P_.whole) + ' − ' + times(hurt, P_.hurt), Math.max(0, P_.whole - hurt * P_.hurt)]);
    if (def.par) rows.push(['Time', IW.t('{t}: {n} for every second under {par}', { t: mmss(t), n: P_.second, par: mmss(def.par) }), Math.max(0, def.par - t) * P_.second]);
    return { rows, total: rows.reduce((n, r) => n + r[2], 0) };
  };
  // Scramble: the waves beaten, those that never touched the ship, and the aircraft
  D.waves = function (s, f) {
    const b = f.beaten | 0, c = f.clean | 0, x = (n, k) => IW.num(n) + ' × ' + IW.num(k);
    const rows = [['Waves beaten', x(b, P_.wave), b * P_.wave], ['Waves without a hit on the ship', x(c, P_.clean), c * P_.clean], ['Aircraft downed', x(s.kills, P_.plane), s.kills * P_.plane]];
    return { rows, total: rows.reduce((n, r) => n + r[2], 0), wave: b };
  };
  // keep a score if it is the best for this mission at this difficulty; gives back the best there was before (0: none)
  D.keep = function (id, total, wave) {
    const rec = IW.save.missions[id] = IW.save.missions[id] || {}, d = IW.mission.diff, was = IW.best(id, d);
    if (wave > IW.bestWave(id, d)) { if (!rec.wave || typeof rec.wave !== 'object') rec.wave = {}; rec.wave[d] = wave; }
    if (total > was) { if (!rec.score || typeof rec.score !== 'object') rec.score = {}; rec.score[d] = total; }
    return was;
  };
})();
