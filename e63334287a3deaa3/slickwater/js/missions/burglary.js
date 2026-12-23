/* Slickwater: the two burglaries. Go in on foot, take the thing, get out without anybody seeing. Guards are in
   actors.js, the grounds and the guards' rounds in sites.js.
     golden-gull  in -> out -> away -> done              the villa at Gull Lookout, two guards
     evidence     gate -> in -> out -> away -> done      the Harbor Patrol's impound yard, three guards and a lock
   Seen before the thing is taken: the job is over (try again at once). Seen after: the Patrol is called and the "unseen"
   bonus is gone, but the job goes on. */
(function () {
  'use strict';
  const SW = window.SW;
  if (!SW.missions || !SW.sites) return;
  const C = SW.city, S = SW.sites;
  const T = SW.TUNING.burglary = { reach: 1.7, lift: 1.2, pick: 4, cage: 2.2, clear: 3, dropR: 7, unseen: 200, unseen2: 250 };
  // m to reach the thing; s to lift the gull, to pick the gate, to open the cage; m outside the wall that counts as out; m to hand it over; $ for never being seen
  const heat = () => (SW.heat ? SW.heat.level | 0 : 0);
  const foot = () => SW.player && SW.player.mode === 'foot';
  const inside = (z, m) => { const p = SW.player.pos; return p.x > z.x0 - m && p.x < z.x1 + m && p.z > z.z0 - m && p.z < z.z1 + m; };
  const nearer = (o) => { const p = SW.player.pos; let b = null, bd = 1e12; for (const k in o) { const d = SW.dist2(p.x, p.z, o[k].x, o[k].z); if (d < bd) { bd = d; b = o[k]; } } return b; };

  function burglary(o) {
    const site = S[o.site];
    SW.missions.register({
      id: o.id, no: o.no, title: o.title, giver: 'Odell', start: o.site, requires: o.requires, reward: o.reward, again: o.again, unseen: o.unseen, medals: o.medals, brief: o.brief,
      setup(ctx) {
        const s = ctx.state; s.taken = false; s.seen = false;
        s.thing = ctx.thing(o.thing, o.at.x, o.y, o.at.z);
        site.guards.forEach((g, i) => ctx.guard({ path: g, look: o.guard, zone: site.zone, from: o.from ? o.from[i] : 0 }));
        if (SW.actors) SW.actors.clearAlarm();
        ctx.say('Odell', SW.T(o.tip)); ctx.phase(o.gate ? 'gate' : 'in');
      },
      step(dt, ctx) {
        const s = ctx.state, ph = ctx.phase(), n = SW.actors ? SW.actors.notice : 0;
        const eyes = () => ctx.gauge(n > 0.01 ? SW.T('Noticed') : null, n, 1);
        if (ph === 'gate') {
          const g = site.gateAt; ctx.objective(SW.T(o.gate), g.x, g.z, T.reach);
          if (inside(site.zone, 0)) { ctx.phase('in'); return; }                      // came in by the vehicle gate instead
          if (ctx.at(g.x, g.z, T.reach) && foot()) { if (ctx.hold(SW.T('Picking the lock: hold still'), g.x, g.z, T.reach, T.pick)) { ctx.gate(false); ctx.gauge(null); ctx.phase('in'); ctx.say('Odell', SW.T('That is the easy part. Mind the lights.')); } } else eyes();
          return;
        }
        if (ph === 'in') {
          ctx.objective(SW.T(o.take), o.at.x, o.at.z, T.reach);
          if (ctx.at(o.at.x, o.at.z, T.reach) && foot()) {
            if (ctx.hold(SW.T(o.taking), o.at.x, o.at.z, T.reach, o.secs)) { s.taken = true; if (s.thing && s.thing.mesh && SW.player.hold) SW.player.hold(s.thing.mesh); ctx.gauge(null); ctx.phase('out'); ctx.say('Odell', SW.T(o.got)); }
          } else eyes();
          return;
        }
        if (ph === 'out') {
          eyes(); const e = nearer(site.out); ctx.objective(SW.T('Get out without being seen'), e.x, e.z, 2.5);
          if (!inside(site.zone, T.clear)) { ctx.gauge(null); ctx.phase('away'); ctx.say('Odell', s.seen ? SW.T('They saw your face. Shake them off, then finish it.') : SW.T(o.clear)); }
          return;
        }
        if (heat() > 0) { ctx.objective(SW.T('Lose the Harbor Patrol'), null, null, 0); return; }
        ctx.objective(SW.T(o.bring), o.to.x, o.to.z, T.dropR);
        if (ctx.at(o.to.x, o.to.z, T.dropR) && ctx.speed() < 3) { ctx.say(o.end[0], SW.T(o.end[1])); ctx.done(s.seen ? 0 : o.unseen); }
      },
      cleanup() { if (SW.player && SW.player.hold) SW.player.hold(null); },
      on: {
        'actors:alarm'(ctx) {
          const s = ctx.state; if (!s.taken) { ctx.fail(SW.T('A guard saw you')); return; }
          s.seen = true; ctx.patrol(1); ctx.say('Odell', SW.T('They have called it in. Run!'));
        }
      }
    });
  }

  // ---- 5. The Golden Gull
  burglary({
    id: 'golden-gull', no: 5, title: 'The Golden Gull', site: 'lookout', requires: 'slow-tail', reward: 700, medals: [215, 235, 270], again: 200, thing: 'gull', y: 1.0, at: S.lookout.gull, guard: 'guard', from: [3, 2], secs: T.lift, unseen: T.unseen,
    brief: 'My gull is in the court of that villa, on a stand, showing off. Fetch it back. On foot, and quietly.',
    tip: 'One guard walks the front garden, one walks round the house. The back wall has a gap, on the next street. Stay out of their light.',
    take: 'Take the golden gull from the court', taking: 'Lifting the gull: hold still',
    got: 'Heavier than it looks, is it not? Now out, the way you like.', clear: 'Not a peep. Take it to the ferry hut at Pier 4.',
    bring: 'Take the gull to Pier 4', to: C.places.pier, end: ['Odell', 'Hello, old bird. I won her fair and square, you know. Mostly.']
  });

  // ---- 8. Evidence
  burglary({
    id: 'evidence', no: 8, title: 'Evidence', site: 'depot', requires: ['golden-gull', 'keep-it-running'], reward: 1000, medals: [205, 225, 275], again: 175, thing: 'ledger', y: 0.95, at: S.depot.ledger, guard: 'patrol', from: [0, 2, 0], secs: T.cage, unseen: T.unseen2,
    brief: 'The Patrol has my ledger in the yard behind their depot. Every name is in it, and one of them is yours.',
    tip: 'There is a side gate in the west wall. Old lock. Three of them walk the yard, and the cage is at the back.',
    gate: 'Pick the lock on the side gate', take: 'Take the ledger from the evidence cage', taking: 'Opening the cage: hold still',
    got: 'That is the one. Do not read it. Just bring it out.', clear: 'Clean as a whistle. Nell has the oven on.',
    bring: 'Take the ledger to The Brine Diner', to: C.places.diner, end: ['Nell', 'In it goes. Ledger pie. Nobody ever has to know who we are.']
  });
})();
