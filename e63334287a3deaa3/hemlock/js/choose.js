/*
 * Starving Trials: how a bot weighs things up. Two choices that are matters of degree rather than of order, scored 0..1:
 *
 *   Choose.foe(f)        how much this one is worth my attention: called for each foe seen or heard, the best is kept
 *   Choose.act(f, out)   given that foe: fight, flee, hide, patch (a bandage now), watch (let them wear each other
 *                        down first) or leave (get on with the match). Fills out with the scores and returns the pick.
 *
 * Plain numbers in, plain numbers out: nothing here looks at the world, rolls dice or remembers anything, and nothing is
 * created per call, so tests/choose-check.js can run it in node. ai.js gathers the facts and carries out the pick.
 *
 * What a fight may be started over stays ai.js's business (the levels, the kinds of contender, the fairness rules): it
 * comes in as `engage`, and whether today's rule would run comes in as `scaredOld`. The least able bots follow those two
 * to the letter; the abler ones also weigh how the fight would go.
 */
(function () {
  'use strict';
  const HK = typeof window !== 'undefined' ? (window.HK = window.HK || {}) : {};
  const Choose = HK.Choose = {};

  // ------------------------------------------------------------------ the numbers to tune
  const T = Choose.T = {
    INERTIA: 0.05,        // added to whoever I am after already, and to whatever I am doing already (never to a 0)
    INERTIA_SHARE: 0.12,  // ...and for whoever I am after, never more than this share of their score (about 3 m at 10 m)
    // ---- how clever (skill: Easy 0.02-0.18, Normal 0.22-0.64, Hard 0.58-0.98) ----
    CLEVER: [0.2, 0.65],  // skill at which a bot starts to weigh things up, and at which it does so fully
    PLAIN: 0.35,          // how much the least able still care who it is, and not only how near (foe)
    // ---- foe: which one ----
    FAR: 60,              // m: nobody further off than this counts
    CLOSE: [4, 6.5],      // m: nearer than the first, they are on top of me and only distance counts; further than the second, the rest does too
    CLOSE_TOP: 0.95,      // score of someone at arm's length (inertia fits on top of it),
    CLOSE_PER_M: 0.053,   // less this for each metre
    CLOSE_REST: 0.02,     // how much all the rest together can matter between two who are both on top of me
    FAR_TOP: 0.68,        // the most someone further off can score (kept under the least of the close ones, inertia and all)
    HALF: 12,             // m: how fast interest falls with distance (at this distance, to a half)
    PLAIN_FOE: 0.72,      // someone who hasn't touched me (someone who has: 1)
    WHOLE: 0.75,          // someone unhurt (someone nearly dead: 1)
    WELL_ARMED: 0.78,     // someone much better armed than I am (much worse: 1)
    NOT_BUSY: 0.93,       // another bot with its hands free (one busy with somebody else: 1; for a person it makes no odds)
    HEARD: 0.85,          // only heard, not seen
    CROWD: 0.5,           // a person: how much each bot already on them puts the next one off (more than any of the above)
    // ---- act: what each is worth when everything speaks for it ----
    FIGHT: 0.8, FLEE: 0.8,
    HIDE: 0.92,           // (a bush beats running, when there is one)
    PATCH: 0.88,          // (into a bush first, if there is one; but rather than run or fight on, if there is time)
    WATCH: 0.92,
    LEAVE: 0.4,           // the floor: what anything else has to beat
    // ---- how a fight would go: my strength against theirs, 0.5 when even ----
    POWER: [0.3, 0.14],   // bare hands, and what each rank of weapon adds (a sword, 5: 1)
    BREATH: 0.15,         // how much of my strength is my breath
    GANG: 0.5,            // what each foe near me beyond the first adds to theirs
    STAND: [0.38, 0.52],  // today's rule says run: below the first I do; from the second up I would rather stand
    BACK_OFF: [0.22, 0.38], // today's rule says stand: from the second up I do; below the first I would rather not
    JUDGE: 0.85,          // how far the cleverest go by that rather than by today's rule
    WORRY: [10, 18],      // m: how near someone has to be, if not coming at me, to run from when today's rule wouldn't
    COMING: [1, 4],       // m/s toward me: not really; plainly coming
    NERVE: [0.3, 0.7],    // fear below which nobody runs, and above which everybody does
    HOLD: 0.15,           // that much more afraid while running, and less while fighting: breath comes and goes, minds shouldn't
    // ---- limits, as today ----
    ON_TOP: 2.6,          // m: this near, running is no use
    BREAK: 0.6,           // m more than that before someone already fighting turns and runs
    RUN_FROM: 24,         // m: beyond this there is nothing to run from
    RUN_ON: 2,            // m more for someone already running
    SCARED_FIGHT: 9,      // m: the furthest a scared one starts a fight
    FIGHT_ON: 1,          // m past `engage` before a fight already begun is dropped (so it doesn't stutter at the line)
    BOW: 55, BOW_HP: 0.55, // m, and how healthy: a bow in hand with arrows shoots (when late, whatever the health)
    HIDE_START: 9,        // m of a start needed to get into a bush
    HIDE_HP: 0.62,        // only the hurt hide (or, for the clever, anyone scared by an archer)
    HIDE_BUSH: [18, 24],  // m: a bush near enough to be as good as any; one too far to bother with (how far to look is up to ai.js)
    // ---- patch ----
    PATCH_TIME: 2.2,      // s: used if patchTime isn't given (entity.js: consume)
    PATCH_PLAIN: 0.55,    // how keen the least able of those who do it at all are (every Normal bot; on Easy nobody is): the cleverest, 1
    PATCH_HP: [0.35, 0.6], // health: badly needs it; doesn't yet
    PATCH_SPARE: [0.4, 1.6], // s left over once it is done: not enough; plenty
    PATCH_SPEED: [3, 1.5], // m/s to expect of someone who isn't coming yet; of someone busy with somebody else
    PATCH_REACH: 2.5,     // m: they are on me from here
    PATCH_GANG: 0.45,     // how much each further foe near me puts it off
    // ---- watch ----
    WATCH_NEAR: [5, 8],   // m: too near to be let be; a good distance
    WATCH_ON: 6,          // m past `engage` one who is watching already may drift
    WATCH_SURE: [0.62, 0.8], // how the fight would go: at the second they are there for the taking, so why wait
    WATCH_BOW: 0.5        // with a bow and a shot, waiting is worth only this much
  };

  // ------------------------------------------------------------------ curves (all 0..1)
  const num = (v, d) => typeof v === 'number' && v - v === 0 ? v : d;         // (v - v is 0 for real numbers only)
  const c01 = x => x > 0 ? (x < 1 ? x : 1) : 0;
  const ramp = (x, r) => c01((x - r[0]) / (r[1] - r[0]));                     // 0 at the first, 1 at the second
  const ease = t => t * t * (3 - 2 * t);
  // A product of n factors sinks however good they all are: give some of it back. (A 0 stays 0, a 1 stays 1, and the
  // order of any two products of the same n stays the same.)
  const comp = (p, n) => c01(p + (1 - p) * (1 - 1 / n) * p);

  // ------------------------------------------------------------------ which one?
  // Facts, in one reused object: d, sees, hp01, rank, myRank, hitMe, busy, crowd, person, animal, skill, current.
  Choose.foe = function (f) {
    const d = num(f.d, 1e9);
    if (!(d < T.FAR)) return 0;
    const dd = d > 0 ? d : 0, care = T.PLAIN + (1 - T.PLAIN) * ramp(num(f.skill, 0.5), T.CLEVER);
    // each: 1 when it speaks for them, a bit under when it doesn't
    let w = f.hitMe ? 1 : T.PLAIN_FOE;
    if (f.animal) w *= T.WHOLE * T.WELL_ARMED;          // (a beast after me is weighed by how near it is, like anyone unhurt and armed)
    else {
      w *= 1 - (1 - T.WHOLE) * c01((num(f.hp01, 1) - 0.15) / 0.7);
      w *= 1 - (1 - T.WELL_ARMED) * c01((num(f.rank, 0) - num(f.myRank, 0) + 5) / 10);
      if (!f.busy || f.person) w *= T.NOT_BUSY;
    }
    w = 1 - (1 - w) * care;
    if (!f.sees) w *= T.HEARD;
    if (f.person) w /= 1 + T.CROWD * Math.max(0, num(f.crowd, 0));      // (whatever the skill: it is there for the player's sake)
    const far = T.FAR_TOP * comp(w / (1 + dd / T.HALF), 6);
    const near = T.CLOSE_TOP - T.CLOSE_REST - T.CLOSE_PER_M * dd + T.CLOSE_REST * w;
    const on = 1 - ease(ramp(dd, T.CLOSE)), s = c01(far + (near - far) * on);
    return s > 0 && f.current ? c01(s + Math.min(T.INERTIA, T.INERTIA_SHARE * s)) : s;
  };
  Choose.newFoe = () => ({ d: 0.5, sees: true, hp01: 0.5, rank: 0, myRank: 0, hitMe: false, busy: false, crowd: 0, person: false, animal: false, skill: 0.5, current: false });

  // ------------------------------------------------------------------ what to do about them?
  const strength = (hp, rank, breath) => c01(hp) * (T.POWER[0] + T.POWER[1] * Math.max(0, rank)) * (1 - T.BREATH + T.BREATH * c01(breath));
  // Facts, in one reused object: see newAct for their names, and what each one is.
  Choose.act = function (f, out) {
    const d = Math.max(0, num(f.d, 1e9)), hp = c01(num(f.hp01, 1)), foeHp = c01(num(f.foeHp01, 1));
    const rank = num(f.rank, 0), foeRank = f.animal ? 3 : num(f.foeRank, 0), closing = num(f.closing, 0), last = f.last;
    const gang = Math.max(0, num(f.gang, 1) - 1), engage = Math.max(0, num(f.engage, 0));
    const clever = ramp(num(f.skill, 0.5), T.CLEVER), bare = rank < 1 && foeRank >= 2, two = !!f.lastTwo && !f.animal;
    const mine = strength(hp, rank, num(f.stamina01, 1)), theirs = strength(foeHp, foeRank, num(f.foeStamina01, 1)) * (1 + T.GANG * gang);
    const odds = mine + theirs > 0 ? mine / (mine + theirs) : 0.5;

    // ---- fear: today's rule, corrected by how the fight would really go as far as this one can judge that
    let fear = f.scaredOld ? 1 : 0;
    if (bare) fear = 1;
    else if (two) fear = foeRank - rank >= 3 ? fear : 0;        // (the last two don't run from each other for being hurt)
    else if (fear) fear = 1 - T.JUDGE * clever * ramp(odds, T.STAND);
    else fear = T.JUDGE * clever * (1 - ramp(odds, T.BACK_OFF)) * Math.max(1 - ramp(d, T.WORRY), ramp(closing, T.COMING));
    fear = c01(fear + (fear > 0 && last === 'flee' ? T.HOLD : last === 'fight' ? -T.HOLD : 0));
    const scared = fear >= 0.5;
    const canRun = d > T.ON_TOP + (last === 'fight' ? T.BREAK : 0) && d < T.RUN_FROM + (last === 'flee' ? T.RUN_ON : 0);
    const run = canRun ? ease(ramp(fear, T.NERVE)) : 0;

    // ---- fight: only from as near as I'm allowed to start one, or with the bow. `engage` 0: not at all (so while a bow may
    //      shoot but nobody is to be walked up to, a hair above 0)
    const reach = scared ? Math.min(T.SCARED_FIGHT, engage) : engage;
    const shot = !!f.myBow && engage > 0 && d < T.BOW && (!!f.late || hp >= T.BOW_HP);
    const may = shot || (engage > 0 && d < reach + (last === 'fight' ? T.FIGHT_ON : 0));
    const fight = may ? T.FIGHT * comp(1 - run, 2) : 0;
    const flee = T.FLEE * comp(run, 2);

    // ---- hide: scared, hurt, a few steps' start, and a bush by
    const bush = num(f.bush, -1);
    let hide = 0;
    if (run > 0 && f.hideReady && bush >= 0 && !f.animal && d > T.HIDE_START && (hp < T.HIDE_HP || (f.foeBow && clever > 0.5)))
      hide = T.HIDE * comp(run, 2) * (1 - ramp(bush, T.HIDE_BUSH)) * (f.night ? 1 : 0.97);

    // ---- patch: hurt, and it would be done before they get here. Any blow stops it, and an archer needn't come at all
    let patch = 0;
    if (f.bandage && clever > 0 && hp < T.PATCH_HP[1] && (!f.foeBow || f.foeBusy)) {
      const v = Math.max(closing, T.PATCH_SPEED[f.foeBusy ? 1 : 0]), spare = Math.max(0, d - T.PATCH_REACH) / v - num(f.patchTime, T.PATCH_TIME);
      patch = T.PATCH * comp((T.PATCH_PLAIN + (1 - T.PATCH_PLAIN) * clever) * (1 - ramp(hp, T.PATCH_HP)) * ramp(spare, T.PATCH_SPARE) / (1 + T.PATCH_GANG * gang), 4);
    }

    // ---- watch: they have their hands full with somebody else, and I'm neither in it nor afraid of them
    let watch = 0;
    if (f.foeBusy && f.watchReady !== false && !f.animal && !f.lastTwo && clever > 0 && engage > 0 && d < engage + (last === 'watch' ? T.WATCH_ON : 0))
      watch = T.WATCH * comp(clever * ramp(d, T.WATCH_NEAR) * (1 - ramp(odds, T.WATCH_SURE)) * (1 - ease(ramp(fear, T.NERVE))), 4) * (shot ? T.WATCH_BOW : 1);

    out.fight = fight > 0 && last === 'fight' ? fight + T.INERTIA : fight;
    out.flee = flee > 0 && last === 'flee' ? flee + T.INERTIA : flee;
    out.hide = hide;
    out.patch = patch > 0 && last === 'patch' ? patch + T.INERTIA : patch;
    out.watch = watch > 0 && last === 'watch' ? watch + T.INERTIA : watch;
    out.leave = last === 'leave' ? T.LEAVE + T.INERTIA : T.LEAVE;
    let pick = 'leave', best = out.leave;
    if (out.watch > best) { best = out.watch; pick = 'watch'; }
    if (out.patch > best) { best = out.patch; pick = 'patch'; }
    if (out.flee > best) { best = out.flee; pick = 'flee'; }
    if (out.hide > best) { best = out.hide; pick = 'hide'; }
    if (out.fight > best) { best = out.fight; pick = 'fight'; }
    out.pick = pick; out.odds = odds; out.fear = fear;
    return pick;
  };
  Choose.newAct = () => ({
    d: 0.5,               // m to them
    hp01: 0.5, foeHp01: 0.5, rank: 0, foeRank: 0, stamina01: 0.5, foeStamina01: 0.5,       // me, them (rank: HK.ITEMS, bare hands 0)
    bandage: false,       // I have one
    patchTime: T.PATCH_TIME, // s it takes (or has left to go)
    closing: 0.5,         // m/s they are coming at me (less than 0: going away)
    foeBow: false,        // they have a bow in hand
    myBow: false,         // I have mine in hand, with arrows
    bush: -1,             // m to a bush worth hiding in, -1 for none
    hideReady: false,     // long enough since I last hid
    watchReady: true,     // free to hang back and watch (false: I have only just done that, or it has gone on long enough)
    foeBusy: false,       // they are fighting somebody else
    gang: 1,              // foes near me, this one counted
    animal: false, lastTwo: false, night: false,
    late: false,          // the wall is tight (zone.r < 130)
    engage: 0.5,          // m from which today's rules would start a fight (before the "scared" cap); 0: don't, not even with a bow (0.01: only with a bow)
    scaredOld: false,     // today's rule says run
    skill: 0.5,
    last: 'leave'         // what I'm doing now: fight, flee, patch, watch or leave
  });
  Choose.newOut = () => ({ pick: 'leave', fight: 0.5, flee: 0.5, hide: 0.5, patch: 0.5, watch: 0.5, leave: 0.5, odds: 0.5, fear: 0.5 });

  if (typeof module !== 'undefined' && module.exports) module.exports = Choose;
})();
