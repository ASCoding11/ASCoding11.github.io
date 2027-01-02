/*
 * Checks how Starving Trials' bots weigh things up (../js/choose.js), in plain node: no browser, no server.
 *   node e63334287a3deaa3/hemlock/tests/choose-check.js [foe|act|order|sweep|steady|memory|today ...]     (no name: all of them)
 * Ends with 1 if anything failed.
 *
 *   foe      which of two foes a bot goes for, in named situations
 *   act      what it does about them, in named situations
 *   order    nearer, weaker, more hurt never counts the wrong way; the limits hold over a big grid
 *   sweep    every score a real number from 0 to 1, whatever is put in (missing and broken facts too)
 *   steady   facts that shake about a line don't make a bot change its mind over and over
 *   memory   nothing is left behind per call for the browser to clean up
 *   today    how often, and where, the pick differs from the rule in ai.js before this file (printed; only the easiest
 *            level, which must not differ, can fail)
 */
'use strict';
const path = require('path'), { spawnSync } = require('child_process');
const Choose = require(path.join(__dirname, '../js/choose.js')), T = Choose.T;
let passed = 0, failed = 0;
const ok = (v, what) => { if (v) passed++; else { failed++; if (failed < 60) console.log('  FAILED  ' + what); } };
// a repeatable stand-in for Math.random
let seed = 1;
const rnd = () => { seed = (seed + 0x6D2B79F5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const pickOf = a => a[Math.floor(rnd() * a.length)];

const FOE = { d: 10, sees: true, hp01: 1, rank: 2, myRank: 2, hitMe: false, busy: false, crowd: 0, person: false, animal: false, skill: 0.8, current: false };
const foe = o => Choose.foe(Object.assign(Choose.newFoe(), FOE, o));
const ACT = { d: 10, hp01: 1, foeHp01: 1, rank: 5, foeRank: 5, stamina01: 1, foeStamina01: 1, bandage: false, patchTime: 2.2, closing: 0, foeBow: false, myBow: false, bush: -1, hideReady: true, watchReady: true,
  foeBusy: false, gang: 1, animal: false, lastTwo: false, night: false, late: false, engage: 17, scaredOld: false, skill: 0.9, last: 'leave' };
const out = Choose.newOut();

// Today's rule, word for word from think() in ai.js (health there is 0-100). 'late' and the bush's place are facts here.
function scaredToday(f) {
  const myR = f.rank, tr = f.animal ? 3 : f.foeRank, hp = f.hp01 * 100, th = f.foeHp01 * 100, two = f.lastTwo && !f.animal, ch = !f.animal;
  return (myR < 2 && f.animal) || (myR === 0 && tr >= 2) || (hp < 34 && th > hp + 12 && !two) || (ch && tr - myR >= 3 && th >= hp) || (hp < 48 && ch && th > 70 && !f.bandage && f.d > 5 && !two);
}
function today(f) {
  const hp = f.hp01 * 100, s = f.scaredOld;
  if (s && f.d < 24 && f.d > 2.6) return f.d > 9 && hp < 62 && !f.animal && f.hideReady && f.bush >= 0 && f.bush <= 13 ? 'hide' : 'flee';
  if (f.d < (s ? Math.min(9, f.engage) : f.engage) || (f.myBow && f.d < 55 && (f.late || hp >= 55))) return 'fight';
  return 'leave';
}
// (left alone with someone more than 30 m off, think() goes on to bandage itself today as well)
const after = (f, p) => p === 'leave' && f.d > 30 && f.bandage && f.hp01 < 0.58 ? 'patch' : p;
// (what engage comes to on an ordinary day, for a bot that is neither hunting nor lying low)
const engageToday = f => f.animal ? 8 : f.rank >= 2 ? (f.late ? 28 : f.hp01 >= 0.55 ? 17 : 9) : 4.5;
const facts = o => { const f = Object.assign(Choose.newAct(), ACT, o); if (!('scaredOld' in o)) f.scaredOld = scaredToday(f); if (!('engage' in o)) f.engage = engageToday(f); return f; };
const act = o => Choose.act(facts(o), out);

const tests = {
  foe() {
    const beats = (what, a, b) => { const x = foe(a), y = foe(b); ok(x > y, what + ' (' + x.toFixed(3) + ' against ' + y.toFixed(3) + ')'); };
    for (const skill of [0.02, 0.4, 0.95]) {
      const s = { skill }, w = ' [skill ' + skill + ']', B = (what, a, b) => beats(what + w, Object.assign({}, s, a), Object.assign({}, s, b));
      B('the nearer of two alike', { d: 10 }, { d: 14 });
      B('on top of me, against the ideal victim further off that I was after', { d: 3.9, rank: 5, person: true, crowd: 3, sees: false }, { d: 6.5, hitMe: true, hp01: 0.05, rank: 0, current: true });
      B('both on top of me: the clearly nearer', { d: 1.5, rank: 5, person: true, crowd: 3, sees: false }, { d: 3.1, hitMe: true, hp01: 0.05, rank: 0, current: true });
      B('a wolf at 5 m against someone at 12', { d: 5, animal: true }, { d: 12 });
      B('whoever I am after already, against someone a little nearer', { d: 10, current: true }, { d: 9.6 });
      B('a person alone against one with two bots on them', { d: 14, person: true }, { d: 12, person: true, crowd: 2, busy: true });
      B('a bot against a person with a crowd on them', { d: 16 }, { d: 11, person: true, crowd: 2, busy: true });
      B('much nearer against whoever just hit me', { d: 8 }, { d: 45, hitMe: true });
    }
    beats('whoever just hit me, against someone nearer', { d: 13, hitMe: true }, { d: 10 });
    beats('someone badly hurt, against someone whole and nearer', { d: 12, hp01: 0.15 }, { d: 10.5 });
    beats('someone bare-handed, against a sword nearer', { d: 11, rank: 0 }, { d: 10, rank: 5 });
    beats('seen against heard', { d: 11 }, { d: 10, sees: false });
    beats('a bot with its back turned, against one with its hands free', { d: 10.3, busy: true }, { d: 10 });
    beats('someone clearly nearer, against whoever I was after', { d: 9 }, { d: 13, current: true });
    ok(foe({ d: 61, current: true }) === 0, 'out of range is 0, and being after them already does not bring it back');
    ok(foe({ d: 14, person: true, busy: true }) === foe({ d: 14, person: true }), 'a person with a fight on their hands is no more tempting for it');
  },
  act() {
    const is = (want, what, o) => { const got = act(o); ok(got === want, what + ': wanted ' + want + ', got ' + got + ' ' + JSON.stringify(out, (k, v) => typeof v === 'number' ? Math.round(v * 100) / 100 : v)); };
    for (const skill of [0.02, 0.1, 0.18, 0.4, 0.62, 0.95]) {
      const I = (want, what, o) => is(want, what + ' [skill ' + skill + ']', Object.assign({ skill }, o));
      // as today, at every level
      I('fight', 'an even fight in range', { d: 10 });
      I('leave', 'an even fight out of range', { d: 20 });
      I('leave', 'told not to start one', { d: 6, engage: 0 });
      I('leave', 'told not to start one, and they are right here', { d: 2, engage: 0 });
      I('flee', 'bare hands against a sword', { d: 8, rank: 0 });
      I('flee', 'bare hands against a knife, though it is nearly dead', { d: 8, rank: 0, foeRank: 2, foeHp01: 0.1 });
      I('flee', 'bare hands against a sword, the last two', { d: 8, rank: 0, lastTwo: true });
      I('fight', 'bare hands, and they are on top of me', { d: 2.2, rank: 0 });
      I('flee', 'a knife against a sword, both whole', { d: 8, rank: 2 });
      I('flee', 'badly hurt, against someone whole', { d: 8, hp01: 0.25 });
      I('fight', 'badly hurt, and they are on top of me', { d: 2.4, hp01: 0.25 });
      I('hide', 'badly hurt with a start and a bush', { d: 13, hp01: 0.25, bush: 8 });
      I('flee', 'badly hurt, a bush, but no start', { d: 8.5, hp01: 0.25, bush: 5 });
      I('flee', 'badly hurt, a bush, but only just out of one', { d: 13, hp01: 0.25, bush: 8, hideReady: false });
      I('fight', 'the last two don\'t run for being hurt', { d: 8, hp01: 0.25, lastTwo: true });
      I('leave', 'badly hurt, but they are far off', { d: 30, hp01: 0.25 });
      I('fight', 'a bow and someone far off', { d: 45, rank: 3, foeRank: 2, myBow: true });
      I('leave', 'a bow and someone too far off', { d: 56, rank: 3, foeRank: 2, myBow: true });
      I('leave', 'a bow, but hurt', { d: 45, rank: 3, foeRank: 2, myBow: true, hp01: 0.5 });
      I('fight', 'a bow, hurt, late on', { d: 45, rank: 3, foeRank: 2, myBow: true, hp01: 0.5, late: true });
      I('fight', 'the opening: a bow may shoot, though no fight is to be started', { d: 30, rank: 3, foeRank: 2, myBow: true, engage: 0.01 });
      I('leave', 'the same without the bow in hand', { d: 5, rank: 3, foeRank: 2, engage: 0.01 });
      I('leave', 'a bow, and told not to at all', { d: 30, rank: 3, foeRank: 2, myBow: true, engage: 0 });
      I('hide', 'a bush 17 m off, if that is how far ai.js looked', { d: 20, hp01: 0.25, bush: 17 });
      I('flee', 'a wolf, and next to nothing to fight it with', { d: 6, rank: 0, animal: true, foeHp01: 0.46 });
      I('fight', 'a wolf, with a sword', { d: 6, animal: true, foeHp01: 0.46 });
    }
    // the able ones
    is('patch', 'hurt, a bandage, and they are not coming', { d: 18, hp01: 0.3, bandage: true });
    is('patch', 'hurt, a bandage, and they are busy with someone else', { d: 11, hp01: 0.3, bandage: true, foeBusy: true });
    is('flee', 'hurt, a bandage, but they are running at me', { d: 16, hp01: 0.3, bandage: true, closing: 6.7 });
    is('patch', 'half way through it, with time to finish', { d: 14, hp01: 0.3, bandage: true, closing: 4.3, patchTime: 0.8, last: 'patch' });
    is('hide', 'hurt, a bandage and a bush: the bush first', { d: 18, hp01: 0.3, bandage: true, bush: 6 });
    is('flee', 'hurt, a bandage, but they have a bow', { d: 18, hp01: 0.3, bandage: true, foeBow: true });
    is('fight', 'a scratch is not worth a bandage', { d: 16, hp01: 0.75, bandage: true });
    is('watch', 'two others at it', { d: 12, foeBusy: true });
    is('fight', 'two others at it, right beside me', { d: 4, foeBusy: true });
    is('fight', 'two others at it, and this one is nearly done for', { d: 12, foeBusy: true, foeHp01: 0.15 });
    is('fight', 'two others at it, and I have a bow', { d: 14, foeBusy: true, myBow: true, rank: 3 });
    is('leave', 'two others at it, too far off to be my business', { d: 22, foeBusy: true });
    is('leave', 'two others at it, and told to let them be', { d: 12, foeBusy: true, engage: 0 });
    is('watch', 'watching, and they drift off a little', { d: 21, foeBusy: true, last: 'watch' });
    is('fight', 'two others at it, but I have only just been watching', { d: 12, foeBusy: true, watchReady: false });
    is('fight', 'watching, and it has gone on long enough', { d: 12, foeBusy: true, watchReady: false, last: 'watch' });
    is('leave', 'the same, and they have drifted out of range', { d: 20, foeBusy: true, watchReady: false, last: 'watch' });
    is('patch', 'the same, and hurt with a bandage', { d: 14, hp01: 0.3, bandage: true, foeBusy: true, watchReady: false, last: 'watch' });
    ok(Choose.newAct().watchReady === true, 'ready to watch unless told otherwise');
    is('fight', 'watching, and the other one is dead', { d: 12, last: 'watch' });
    is('fight', 'hurt, but with a sword against bare hands', { d: 8, hp01: 0.3, foeHp01: 0.6, foeRank: 0 });
    is('flee', 'half dead, with three of them about', { d: 8, hp01: 0.5, gang: 3 });
    is('hide', 'whole, a knife against an archer, and a bush', { d: 14, rank: 0, foeRank: 3, foeBow: true, bush: 6 });
    // every Normal bot bandages itself when badly hurt and safe, and none does with somebody on top of it
    for (const skill of [0.22, 0.3, 0.35]) {
      is('patch', 'badly hurt, a bandage, and they stand far off [skill ' + skill + ']', { d: 25, hp01: 0.4, bandage: true, skill });
      is('fight', 'badly hurt, a bandage, but they are coming fast and nearly here [skill ' + skill + ']', { d: 3, hp01: 0.4, bandage: true, closing: 6.7, skill });
    }
    is('leave', 'the same far off, on Easy', { d: 25, hp01: 0.4, bandage: true, skill: 0.18 });
    // the least able never do the clever things
    for (const skill of [0.02, 0.18]) {
      is('flee', 'no bandage under their nose [skill ' + skill + ']', { d: 18, hp01: 0.3, foeHp01: 1, bandage: true, skill });
      is('fight', 'no hanging back [skill ' + skill + ']', { d: 12, foeBusy: true, skill });
      is('flee', 'no reading of how it would go [skill ' + skill + ']', { d: 8, hp01: 0.3, foeHp01: 0.6, foeRank: 0, skill });
    }
  },
  order() {
    // foe: over a grid, nearer / more hurt / worse armed / just hit me never scores lower; more of a crowd never higher
    for (const skill of [0, 0.3, 0.6, 1]) for (const sees of [true, false]) for (const person of [true, false]) for (const crowd of [0, 1, 3]) for (const hp01 of [0, 0.4, 1]) for (const rank of [0, 2, 5]) for (const animal of [false, true]) {
      const o = { skill, sees, person, crowd, hp01, rank, animal };
      let was = 2;
      for (let d = 0; d < 62; d += 0.25) {
        o.d = d; const s = foe(o);
        if (d < T.FAR) ok(s < was && s > 0, 'nearer scores higher ' + JSON.stringify(o));
        was = s;
        if (d % 5 === 0) {
          ok(foe(Object.assign({}, o, { hp01: Math.min(1, hp01 + 0.3) })) <= s, 'more hurt never lower'); ok(foe(Object.assign({}, o, { rank: rank + 1 })) <= s, 'worse armed never lower');
          ok(foe(Object.assign({}, o, { hitMe: true })) >= s, 'hit me never lower'); ok(foe(Object.assign({}, o, { crowd: crowd + 1 })) <= s, 'a crowd never higher');
        }
      }
    }
    // the clearly nearer (1.6 m or more) of two always wins once they are within 4 m, whatever else is true of either
    for (let i = 0; i < 200000; i++) {
      const any = () => ({ sees: rnd() < 0.5, hp01: rnd(), rank: pickOf([0, 2, 3, 4, 5]), hitMe: rnd() < 0.5, busy: rnd() < 0.5, crowd: Math.floor(rnd() * 5), person: rnd() < 0.4, animal: rnd() < 0.2 });
      const skill = rnd(), myRank = pickOf([0, 2, 5]), d = rnd() * 4;
      const a = Object.assign(any(), { skill, myRank, d }), b = Object.assign(any(), { skill, myRank, d: d + 1.6 + rnd() * 20, current: true });
      if (foe(a) <= foe(b)) { ok(false, 'on top of me wins ' + JSON.stringify([a, b])); break; }
    }
    // act: the limits, over a wide spread of situations
    for (let i = 0; i < 300000; i++) {
      const f = facts(random()), p = Choose.act(f, out), why = p + ' ' + JSON.stringify(f);
      const bow = f.myBow && f.engage > 0 && f.d < 55 && (f.late || f.hp01 >= 0.55);
      ok(!(p === 'fight' && !bow && f.d >= (f.engage && f.engage + (f.last === 'fight' ? 1 : 0))), 'no fight beyond engage ' + why);
      ok(!((p === 'flee' || p === 'hide') && f.d <= 2.6), 'no running from someone on top of me ' + why);
      ok(!(p === 'hide' && (f.d <= 9 || !f.hideReady || f.bush < 0 || f.animal)), 'hiding needs a start and a bush ' + why);
      ok(!(p === 'patch' && (!f.bandage || f.hp01 >= 0.6 || f.skill <= 0.2)), 'patching needs a bandage and a wound ' + why);
      ok(!(p === 'patch' && (f.d - 2.5) / Math.max(0.1, f.closing) < f.patchTime), 'patching needs the time ' + why);
      ok(!(p === 'watch' && (!f.foeBusy || f.lastTwo || f.animal || f.engage === 0 || f.d < 5 || f.skill <= 0.2)), 'watching needs something to watch ' + why);
      ok(f.watchReady || out.watch === 0, 'no watching when not ready ' + why);
      ok(!(f.lastTwo && !f.animal && (p === 'flee' || p === 'hide') && f.rank >= 2 && f.foeRank - f.rank < 3), 'the last two don\'t run for being hurt (only from much better arms) ' + why);
      ok(!(f.rank === 0 && !f.animal && f.foeRank >= 2 && f.d > 3.3 && f.d < 24 && (p === 'fight' || p === 'watch')), 'bare hands don\'t go for the armed ' + why);
      // the worse I'm hurt, the more running is worth and the less fighting is; the less time there is, the less a bandage
      const flee = out.flee, fight = out.fight, patch = out.patch, g = Object.assign({}, f);
      g.hp01 = f.hp01 * 0.8; g.scaredOld = f.scaredOld || scaredToday(g); Choose.act(g, out);
      ok(out.flee >= flee - 1e-9, 'more hurt, no less keen to run ' + why); ok(out.fight <= fight + 1e-9, 'more hurt, no keener to fight ' + why);
      Object.assign(g, f); g.closing = f.closing + 1; Choose.act(g, out); ok(out.patch <= patch + 1e-9, 'coming faster, no more time ' + why);
    }
  },
  sweep() {
    const bad = [NaN, Infinity, -Infinity, undefined, null, -5, 1e9, 'x'];
    const real = v => typeof v === 'number' && v >= 0 && v <= 1, names = ['fight', 'flee', 'hide', 'patch', 'watch', 'leave'], doing = ['fight', 'flee', 'patch', 'watch', 'leave'];
    const sound = f => { const p = Choose.act(f, out); let top = 0; for (const n of names) { if (!real(out[n])) return false; top = Math.max(top, out[n]); } return p === out.pick && out[p] === top && real(out.odds) && real(out.fear); };
    let n = 0, wrong = 0;
    const f = Choose.newAct();
    for (const skill of [0, 0.2, 0.42, 0.7, 1]) for (const d of [0, 2.6, 4, 9, 9.1, 16, 24, 40, 55, 300]) for (const hp01 of [0, 0.3, 0.55, 1]) for (const foeHp01 of [0, 0.4, 1]) for (const rank of [0, 2, 5]) for (const foeRank of [0, 3, 5])
      for (const engage of [0, 4.5, 28]) for (const bush of [-1, 0, 13]) for (let bits = 0; bits < 64; bits++) {
        Object.assign(f, ACT, { skill, d, hp01, foeHp01, rank, foeRank, engage, bush, bandage: !!(bits & 1), foeBusy: !!(bits & 2), scaredOld: !!(bits & 4), animal: !!(bits & 8), myBow: !!(bits & 16), lastTwo: !!(bits & 32), closing: (bits % 5) * 2 - 1, last: doing[bits % 5] });
        n++; if (!sound(f)) wrong++;
      }
    ok(!wrong, wrong + ' of ' + n + ' in the grid not sound');
    for (const k of Object.keys(ACT)) for (const v of bad) ok(sound(facts({ [k]: v })), 'act with ' + k + ' = ' + v);
    for (const k of Object.keys(FOE)) for (const v of bad) ok(real(foe({ [k]: v })), 'foe with ' + k + ' = ' + v);
    for (let i = 0; i < 200000; i++) { const o = {}; for (const k of Object.keys(ACT)) o[k] = rnd() < 0.15 ? pickOf(bad) : ACT[k]; if (!sound(facts(o))) { ok(false, 'broken facts ' + JSON.stringify(o)); break; } }
    ok(Choose.act({}, out) === 'leave' && real(Choose.foe({})), 'no facts at all');
    console.log('  ' + n + ' situations on the grid, 200000 with broken facts');
  },
  steady() {
    // facts that shake a little about a line, four times a second for 100 s: how often does the pick change, with and
    // without what I'm doing now being told?
    const run = (o, shake, told) => {
      let last = 'leave', n = 0; seed = 7;
      for (let i = 0; i < 400; i++) {
        const f = facts(Object.assign({}, o, { last: told ? last : '' }));
        for (const k in shake) f[k] += (rnd() - 0.5) * 2 * shake[k];
        const p = Choose.act(f, out); if (p !== last) n++; last = p;
      }
      return n;
    };
    const lines = [
      ['at the edge of the range of a fight', { d: 17 }, { d: 0.45 }],
      ['at the edge of what is worth running from', { d: 24, rank: 0 }, { d: 0.9 }],
      ['on the line between running and turning', { d: 2.6, hp01: 0.25 }, { d: 0.29 }]
    ];
    // and on the lines between two scores: found by looking for where the pick changes
    const line = (what, o, k, lo, hi, shake) => {
      const a = act(Object.assign({}, o, { [k]: lo, last: '' })), b = act(Object.assign({}, o, { [k]: hi, last: '' }));
      ok(a !== b, what + ': no line there (' + a + ', ' + b + ')');
      for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (act(Object.assign({}, o, { [k]: m, last: '' })) === a) lo = m; else hi = m; }
      lines.push([what + ' (' + a + ' / ' + b + ')', Object.assign({}, o, { [k]: lo }), typeof shake === 'number' ? { [k]: shake } : shake]);
    };
    // (health only changes by blows; it is breath that comes and goes, by up to a third of it either way here)
    const breath = { stamina01: 0.3, foeStamina01: 0.3 };
    line('how badly it would go', { d: 8, stamina01: 0.5, foeStamina01: 0.5, scaredOld: false, engage: 17 }, 'hp01', 0.1, 0.9, breath);
    line('how badly it would go, today\'s rule afraid', { d: 8, stamina01: 0.5, foeStamina01: 0.5, scaredOld: true, engage: 17, foeHp01: 0.4 }, 'hp01', 0.1, 0.9, breath);
    line('time for a bandage', { hp01: 0.3, bandage: true }, 'd', 6, 20, 0.12);
    line('near enough to two others to join in', { foeBusy: true }, 'd', 4, 12, 0.12);
    for (const [what, o, shake] of lines) {
      const w = run(o, shake, true), wo = run(o, shake, false);
      ok(wo > 20, what + ': does not shake without inertia (' + wo + ')'); ok(w <= 3, what + ': changes its mind ' + w + ' times');
      console.log('  ' + what + ': ' + w + ' changes in 100 s (' + wo + ' without inertia)');
    }
    // which foe: two at much the same distance
    let cur = 0, n = 0, m = 0, was = 0; seed = 9;
    for (let i = 0; i < 400; i++) {
      const a = 10 + (rnd() - 0.5) * 0.8, b = 10 + (rnd() - 0.5) * 0.8;
      const p = foe({ d: a, current: cur === 0 }) >= foe({ d: b, current: cur === 1 }) ? 0 : 1; if (p !== cur) n++; cur = p;
      const q = a <= b ? 0 : 1; if (q !== was) m++; was = q;
    }
    ok(n <= 2, 'two at the same distance: changes foe ' + n + ' times'); console.log('  two at the same distance: ' + n + ' changes of foe in 100 s (' + m + ' by distance alone)');
  },
  memory() {
    // in a fresh node that lets us ask for a clean-up: how much is left behind by two million calls of each
    const src = `const C = require(${JSON.stringify(path.join(__dirname, '../js/choose.js'))}), f = C.newAct(), g = C.newFoe(), o = C.newOut(); let sum = 0;
      const N = ['fight', 'flee', 'patch', 'watch', 'leave'];
      const go = n => { let s = 0; for (let i = 0; i < n; i++) { f.d = (i % 400) / 10; f.hp01 = (i % 97) / 97; f.rank = i % 6; f.foeBusy = i % 3 === 0; f.bandage = i % 2 === 0; f.engage = 17; f.scaredOld = i % 5 === 0; f.last = N[i % 5]; C.act(f, o); s += o.fight; } return s; };
      const fo = n => { let s = 0; for (let i = 0; i < n; i++) { g.d = (i % 400) / 10; g.hp01 = (i % 97) / 97; g.hitMe = i % 4 === 0; g.current = i % 7 === 0; s += C.foe(g); } return s; };
      const cost = (fn, n) => { global.gc(); const a = process.memoryUsage().heapUsed, t = process.hrtime.bigint(); sum += fn(n); const ns = Number(process.hrtime.bigint() - t); return [(process.memoryUsage().heapUsed - a) / n, ns / n]; };
      go(3e5); fo(3e5); cost(go, 1e4); cost(fo, 1e4);
      const n = 2e6, a = cost(go, n), b = cost(fo, n); console.log(JSON.stringify([a, b, sum > 0]));`;
    const r = spawnSync(process.execPath, ['--expose-gc', '--max-semi-space-size=128', '-e', src], { encoding: 'utf8' });
    let v = null; try { v = JSON.parse(r.stdout); } catch (e) {}
    ok(!!v, 'could not measure: ' + r.stderr);
    if (!v) return;
    console.log('  left behind per call: act ' + v[0][0].toFixed(2) + ' bytes, foe ' + v[1][0].toFixed(2) + ' bytes; time per call: act ' + v[0][1].toFixed(0) + ' ns, foe ' + v[1][1].toFixed(0) + ' ns');
    ok(v[0][0] < 1 && v[1][0] < 1, 'something is created per call');
  },
  today() {
    // the same grid at each level, starting from nothing (last: leave), against today's rule
    for (const [name, skill] of [['Easy', 0.1], ['Easy, the best', 0.18], ['Normal, the least', 0.22], ['Normal', 0.3], ['Normal', 0.35], ['Normal', 0.42], ['Normal, the best', 0.64], ['Hard', 0.78], ['Hard, the best', 0.98]]) {
      let n = 0, diff = 0; const where = {};
      for (const d of [1.5, 2.5, 4, 6, 8, 10, 12, 15, 18, 22, 26, 35, 50]) for (const hp of [15, 30, 45, 60, 80, 100]) for (const th of [15, 30, 45, 60, 80, 100]) for (const rank of [0, 2, 3, 4, 5]) for (const foeRank of [0, 2, 3, 4, 5])
        for (const closing of [0, 4.3]) for (let b = 0; b < 32; b++) {
          const f = facts({ skill, d, hp01: hp / 100, foeHp01: th / 100, rank, foeRank, closing, bandage: !!(b & 1), foeBusy: !!(b & 2), bush: b & 4 ? 7 : -1, myBow: rank === 3 && !!(b & 8), foeBow: foeRank === 3 && closing === 0, late: !!(b & 16) });
          const was = after(f, today(f)), is = after(f, Choose.act(f, out)); n++;
          if (was !== is) { diff++; const k = was + ' -> ' + is; (where[k] || (where[k] = [0, f]))[0]++; }
        }
      console.log('  ' + name + ' (skill ' + skill + '): ' + (diff / n * 100).toFixed(1) + '% of ' + n + ' differ');
      for (const [k, [m]] of Object.entries(where).sort((a, b) => b[1][0] - a[1][0])) console.log('      ' + k + '  ' + (m / n * 100).toFixed(1) + '%');
      if (skill <= 0.2) ok(diff === 0, name + ' must be as today');
    }
    // the plain case (one foe with nobody else about, no bandage, nobody in between): how much of that is new?
    for (const skill of [0.42, 0.78, 0.98]) {
      let n = 0, diff = 0;
      for (const d of [1.5, 2.5, 4, 6, 8, 10, 12, 15, 18, 22, 26, 35, 50]) for (const hp of [60, 80, 100]) for (const th of [60, 80, 100]) for (const rank of [0, 2, 4, 5]) for (const foeRank of [0, 2, 4, 5]) for (const closing of [0, 4.3]) {
        const f = facts({ skill, d, hp01: hp / 100, foeHp01: th / 100, rank, foeRank, closing }); n++; if (today(f) !== Choose.act(f, out)) diff++;
      }
      console.log('  one foe, neither badly hurt, no bandage (skill ' + skill + '): ' + (diff / n * 100).toFixed(1) + '% differ');
    }
  }
};
function random() {
  const rank = pickOf([0, 2, 3, 4, 5]), foeRank = pickOf([0, 2, 3, 4, 5]), o = { d: rnd() < 0.5 ? rnd() * 12 : rnd() * 60, hp01: rnd(), foeHp01: rnd(), rank, foeRank, stamina01: rnd(), foeStamina01: rnd(), bandage: rnd() < 0.5, patchTime: rnd() < 0.8 ? 2.2 : rnd() * 2.2,
    closing: rnd() * 10 - 3, foeBow: foeRank === 3 && rnd() < 0.7, myBow: rank === 3 && rnd() < 0.7, bush: rnd() < 0.5 ? -1 : rnd() * 20, hideReady: rnd() < 0.7, watchReady: rnd() < 0.7, foeBusy: rnd() < 0.4, gang: 1 + Math.floor(rnd() * 3), animal: rnd() < 0.15, lastTwo: rnd() < 0.15,
    night: rnd() < 0.4, late: rnd() < 0.3, skill: rnd(), last: pickOf(['fight', 'flee', 'patch', 'watch', 'leave']) };
  if (rnd() < 0.3) o.engage = pickOf([0, 0.01, 3, 5.5, 9, 28, 40]);
  return o;
}

const want = process.argv.slice(2).filter(a => tests[a]);
for (const k of want.length ? want : Object.keys(tests)) { const a = passed, b = failed; console.log(k); seed = 1; tests[k](); console.log('  ' + (passed - a) + ' passed, ' + (failed - b) + ' failed'); }
console.log(passed + ' passed, ' + failed + ' failed');
process.exit(failed ? 1 : 0);
