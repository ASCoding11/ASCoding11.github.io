/*
 * Starving Trials: bots and animals.
 *
 * A bot is an ordinary character driven by this file instead of a keyboard: each step it fills in the same input
 * object a player does (HK.newInput), so it obeys every rule a player does (stamina, windups, blocks, hunger).
 * Bots know the logbook: they never eat a food that is poisonous this match.
 *
 * Animals: wolves (packs, bold at night, can't climb), boars (charge anyone who comes close) and deer (run; meat).
 * Online, the host's browser runs both and everyone else sees them from its updates.
 */
(function () {
  'use strict';
  const HK = window.HK, T = HK.TUNING, W = HK.World, C = HK.Combat, Rig = HK.Rig, Items = HK.Items, clamp = HK.clamp;
  const AI = HK.AI = {};
  const REACH = AI.REACH = { fist: 0.8, knife: 1.0, sword: 1.6, axe: 1.35, spear: 2.15, bow: 1.1, item: 0.8 };
  const _a = new THREE.Vector3(), _b = new THREE.Vector3();
  const rankOf = item => item && HK.ITEMS[item].rank ? HK.ITEMS[item].rank : 0;
  const dist2 = (a, b) => Math.hypot(a.pos.x - b.pos.x, a.pos.z - b.pos.z);
  // the tree whose branches someone is standing on (null on the ground, a rock or anything else)
  function perchOf(o) {
    if (!o.onPlat || o.climb) return null;
    const tt = W.nearestTree(o.pos.x, o.pos.z, 2.5);
    return tt && Math.abs(o.pos.y - tt.perchY) < 0.4 && Math.hypot(o.pos.x - tt.x, o.pos.z - tt.z) < tt.perchR + 0.3 ? tt : null;
  }
  // something the arena has let loose at this tree that should send me down it (or keep me from going up): a flood
  // doesn't, once I am off the ground
  function treeHot(c, tr, t) { const e = HK.Arena.unsafe(tr.x, tr.z, t, 4); return !!e && !(e.kind === 'flood' && (c.climb || c.onPlat)); }
  // up this tree, or on the way up or down it
  const onTree = (o, tt) => !!o && o.alive && ((o.climb && o.climb.tree === tt) || perchOf(o) === tt);

  // ------------------------------------------------------------------ bots
  // What a bot keeps track of, and for how long (distances in metres, times in seconds). What it makes of it: choose.js.
  const MIND = {
    // whoever I am fighting, running from or watching (track): all round me, but not through things
    AT_HAND: 3.5, IN_TREES: 15, DAY: 45, NIGHT: 28, IN_BUSH: 9,
    GRACE: [0.5, 0.7],                    // how long I still know where someone is once out of sight: this, and this much more for the ablest
    // whoever got away: go and look where I last knew them to be
    LOST: 30, WALK: [4, 8], LOOK: [1.5, 5], // no further than this; time for the walk (metres a second, at most this long); then a look about: this, and this much more for the ablest
    FORGET: 60,                           // lost them, however it happened: the signs don't lead to that one again for so long
    // the others
    ON_THEM: 15, BUSY: [8, 6], HIT: 4000, HIT_ME: 8000,      // a bot this near counts as on them; how near two are who are fighting each other; how long (ms) a blow counts
    GANG: 12, SURE: 12,                   // foes this near count as being on me together; nearer than this I always look, however little they matter
    // a bandage in sight of a foe
    PATCH: [5, 6, 0.6], PATCH_BACK: 12,   // given up after; not again for; finish it if this little is left. Backs away from anyone nearer than this
    PATCH_FACE: [2, 1, 16],               // dropped it as they came on: keep facing them this long at most, while they come faster than this (m/s) and are nearer than this
    // watching two others fight
    WATCH: [5, 5], WATCH_CD: 20, WATCH_HP: 35, WATCH_AT: [10, 15], WATCH_BUSH: [8, 8, 16], WATCH_BEAT: 1.2,
    // a keeper (not the least able) coming to a crate others are fighting over: from how near it can tell, how far off it waits, how near
    // the crate they have to be; already nearer than that, it goes on; for how long (s) it remembers seeing them at it
    CROWDED: [40, 24, 14, 18, 2.5]
  };
  // Not every bot knows how to live through every danger (the less able, the likelier it doesn't): one that doesn't
  // carries on with what it was doing until that danger hurts it, or is plainly about to (a herd a couple of seconds
  // off), and runs like the rest from then on. Decided once per bot and danger. They all know to keep out from under a
  // crate.
  const OUCH = { storm: 'bolt', vents: 'vent', fire: 'fire', flock: 'flock', pack: 'bite', gale: 'tree', herd: 'herd', flood: 'whirl' };
  function heeds(c, ai, e, t) {
    if (!OUCH[e.kind]) return true;
    const k = ai.knows || (ai.knows = {});
    if (k[e.i] == null) k[e.i] = Math.random() < 0.55 + 0.45 * ai.skill ? 1 : 0;
    if (k[e.i]) return true;
    let seen = c.ouchK === OUCH[e.kind] && t - c.ouchT < 4;
    if (!seen && e.kind === 'herd') { const eta = HK.Arena.herdAt(e, c.pos.x, c.pos.z, t); seen = eta != null && eta < 2.2; }
    if (!seen && e.kind === 'flood') seen = c.swimming;                  // out of their depth in it
    if (seen) k[e.i] = 1;
    return seen;
  }
  // How gently a bot goes: 0 from Normal up, 1 for the easiest. It hits people (not other bots or animals) softer
  // (blocking it takes less breath, too), swings less often, guards less, holds its blows for a moment when they are out
  // of breath rather than pouncing, and starts fewer fights with people from afar.
  AI.gentle = c => c.ai && c.ai.skill != null ? clamp((HK.EASY_BELOW - c.ai.skill) / 0.04, 0, 1) : 0;
  // what the level gives the people in the match (core.js: HK.LEVELS), whichever bot it is
  const lv = () => HK.LEVELS[HK.Match.level] || HK.LEVELS.normal;
  AI.softer = (c, o) => o.isChar && !o.ai ? lv().hit : 1;
  // how long yet before this bot's blade can land on this person again
  AI.waits = (c, o) => (c.ai && c.isChar && o.isChar && !o.ai && c.ai.again && c.ai.again[o.id] ? (c.ai.again[o.id] - HK.now()) / 1000 : 0);
  AI.landed = function (c, o, cl, out) { if (c.ai && c.isChar && o.isChar && !o.ai && cl.kind === 'melee' && (out === 'hit' || out === 'break')) (c.ai.again || (c.ai.again = {}))[o.id] = HK.now() + lv().again * 1000; };
  // Every bot leaves a person alone for the first moments (HK.LEVELS: leave) unless they have just struck it. A gentle one
  // (and any, on a level with `fair`: HK.LEVELS) also leaves someone be who is getting going in the first minute, or has a
  // fight on their hands or has just had one, unless they come right up.
  function letBe(c, o, d, t) {
    if (o.ai || !o.isChar || (c.lastHitBy === o.id && HK.now() - c.lastHitT < 8000)) return false;
    if (t < lv().leave) return true;
    if (o.freed && HK.now() < o.freed[c.id]) return false;       // (called: match.js, crows)
    if (!(AI.gentle(c) > 0) && !lv().fair) return false;
    if (d > 3.5 && (t < (AI.gentle(c) > 0 ? 60 : lv().fair) || (o.lastHitBy !== c.id && HK.now() - o.lastHitT < 15000))) return true;
    if (d > 2.5) for (const p of HK.Match.chars) if (p !== c && p.alive && p.ai && p.ai.target === o && p.ai.state === 'fight' && dist2(p, o) < 6) return true;
    return false;
  }
  // What kind of contender this is (match.js: kindOf), and how it shows:
  //   lurker  now and then settles into a thick bush and waits there, for most of a minute, for someone to walk by
  //   hunter  by day, whole and armed, starts fights from about twice as far off and goes after the nearest; by night keeps to itself
  //   keeper  goes to every supply crate from any distance (but lets a fight over it finish first), and stays by it for a minute and a half
  //   wader   walks the edge of the ponds, and lets go of anyone who gets well away from the water
  const kind = c => (HK.Match.kindOf && HK.Match.kindOf[c.id]) || '';
  const LEASH = 26, fit = c => c.hp >= 60 && c.belt.some(s => s && HK.ITEMS[s.type].kind === 'weapon' && HK.ITEMS[s.type].rank >= 2);      // (a hunter goes hunting whole and armed, or not at all)
  // (lurkers and keepers don't go looking for a fight, until few are left)
  const shy = c => kind(c) === 'lurker' || kind(c) === 'keeper';
  // how far it is to the edge of the nearest pond, and that pond
  function shore(x, z) { let b = null, bd = 1e9; for (const p of W.ponds) { const d = Math.hypot(x - p.x, z - p.z) - p.r; if (d < bd) { bd = d; b = p; } } return b ? { p: b, d: bd } : null; }
  AI.initBot = function (c, skill) {
    c.ai = { skill: skill == null ? 0.25 + Math.random() * 0.65 : skill, state: 'roam', think: Math.random() * 0.3, target: null, gx: 0, gz: 0, hasGoal: false, item: null, pickT: 0,
      strafe: Math.random() < 0.5 ? 1 : -1, strafeT: 0, atkCd: 0.4 + Math.random(), guardAt: -1, guardUntil: -1, seenSeq: -1, backT: 0, avoidT: 0, avoidDir: 0, stuckT: 0, lastX: 0, lastZ: 0,
      fleeT: 0, rush: Math.random() < 0.22, greed: Math.random(), drawT: -1, shootCd: 0, clock: 0, probe: 0, run: false, napT: 0, aim: new THREE.Vector3(), side: 1, sideT: 0, toWall: false,
      bt: HK.Brain.memory(), branch: '',      // (which branch of the tree is running: brain.js; and its name, for tests)
      knewT: -1e9, knewX: 0, knewZ: 0, knewYaw: 0, blind: false, withId: null, lostId: null, lostUntil: -1e9, lookYaw: 0, lookAt: 0,      // where I last knew whoever I was after to be; who I am at odds with (engage); whoever I lost and gave up
      cry: null,      // (whose crows I am on my way to)
      crowdT: -1e9,   // (till when I take it that a crate is still being fought over)
      patchAt: 0, patchHit: 0, patchSeq: -1, patchCd: -1e9, dropAt: -1e9, backOk: false, watchOn: false, watchT: 0, watchCd: -1e9, watchHit: 0, watchOther: null, watchBush: null,
      pick: '', reach: 0, nearD: 1e9, nearId: null };      // (for tests: what choose.js said, the range it was given, and the nearest foe known)
  };
  function bestSlot(c) {
    let best = -1, br = 0;
    for (let i = 0; i < 4; i++) { const s = c.belt[i]; if (!s) continue; let r = rankOf(s.type); if (s.type === 'bow' && c.arrowsN <= 0) r = 0.5; if (r > br) { br = r; best = i; } }
    return best;
  }
  const THROW_G = 13;      // what pulls a thrown weapon down (GRAV in items.js)
  function meleeSlot(c) {
    let best = -1, br = 0;
    for (let i = 0; i < 4; i++) { const s = c.belt[i]; if (!s || s.type === 'bow') continue; const r = rankOf(s.type); if (r > br) { br = r; best = i; } }
    return best;
  }
  function bestRank(c) { let r = 0; for (const s of c.belt) if (s) r = Math.max(r, rankOf(s.type)); return r; }
  function hasType(c, type) { for (const s of c.slots()) if (s && s.type === type) return true; return false; }
  function emptySlot(c) { for (let i = 0; i < 4; i++) if (!c.belt[i]) return i; return -1; }

  // How far off someone is heard, whichever way I face and in the dark as well, much as their footsteps sound to a
  // player (sfx.js): running, or a blow, a shot or a throw, some way off; walking, nearer; creeping, only right up
  // close; keeping still, not at all. (Crouched in a bush, the leaves decide: see() below.)
  function earshot(o) {
    if (o.sleeping || o.concealed) return 0;
    if (o.showT > 2) return 8;
    if (!o.grounded || o.moveAmt < 0.5) return 0;
    return o.sprinting ? 12 : o.crouch ? 2.2 : 6;
  }
  // 1: I can see them; 2: I can't, but I can hear them; 0: neither. Seen means in front of me (or right at my back),
  // near enough for the light and how low they keep, and not behind a trunk or a rock.
  function see(c, o, night) {
    const d = dist2(c, o);
    let maxD = (night ? 19 : 40) * (o.crouch ? 0.55 : 1) * (o.sleeping ? 0.5 : 1);
    if (o.concealed) maxD = Math.min(maxD, o.moveAmt > 0.3 ? 7 : 3.2);       // crouched in a bush: only close by (closer still if keeping still)
    if (d <= maxD && (d <= 2.2 || Math.abs(HK.angDiff(Math.atan2(o.pos.x - c.pos.x, o.pos.z - c.pos.z), c.yaw)) <= 1.25) && W.clear(c.eye, o.eye, 0)) return 1;
    return d < earshot(o) ? 2 : 0;
  }
  function wantItem(c, it, hungry) {
    const d = HK.ITEMS[it.type], M = HK.Match;
    if (it.state === 1) return 0;
    if (d.kind === 'weapon') {
      if (hasType(c, it.type)) return 0;
      if (it.type === 'bow') return emptySlot(c) >= 0 || bestRank(c) < 3 ? 6 : 0;
      const gain = d.rank - bestRank(c);
      return gain > 0 ? 6 + gain * 3 : 0;
    }
    if (d.kind === 'ammo') return hasType(c, 'bow') ? (c.arrowsN < 14 ? 6 : 1) : 1.5;
    if (d.kind === 'pack') return c.hasPack ? 0 : 5;
    if (d.kind === 'heal') return hasType(c, 'bandage') ? 1.5 : (c.hp < 70 ? 8 : 4);
    if (d.kind === 'cure') return 0.6;
    if (d.kind === 'food') {
      if (d.forage && M.toxic[it.type]) return 0;
      let have = 0;
      for (const sl of c.slots()) if (sl && HK.ITEMS[sl.type].kind === 'food') have += sl.n;
      return hungry ? 10 : have < 3 ? 3.5 : 0.8;
    }
    return 0;
  }
  // patch up, cure, eat: true if it did one
  function tend(c) {
    if (c.poison && hasType(c, 'cure')) { c.consume('cure'); return true; }
    if (c.hp < 58 && hasType(c, 'bandage')) { c.consume('heal'); return true; }
    if (c.hunger < 60) { for (const s of c.slots()) if (s && HK.ITEMS[s.type].kind === 'food' && !HK.Match.toxic[s.type]) { c.consume('food', s.type); return true; } }
    return false;
  }
  // ---- what a bot knows this time it thinks (the blackboard) ----
  // One object for all of them, filled afresh each time: only one bot thinks at a time. Nothing in it outlasts the
  // thought; what a bot remembers is in c.ai.
  const bb = { c: null, ai: null, t: 0, night: false,
    tgt: null, td: 1e9, heard: false, was: null,      // who to mind, how far off, and whether only heard; who it was last time
    saw: false,                                       // there was somebody, whatever letGo made of them since
    busy: false, gang: 1, gone: false,                // they are fighting somebody else; how many foes are on me; whoever I was after is out of sight and hearing
    myR: 0,                                           // the best weapon I have
    zone: null, dz0: 0, dz1: 0, mustMove: false,      // the wall: how far I am from the middle of this ring and the next, and whether to get going
    treeOk: false,                                    // up a tree is a choice at the moment
    bush: null, other: null };                        // the bush judge() found to hide in; who the foe is fighting
  // While I am at it with someone (fighting, running, hiding, watching...) I keep looking round for them, whichever way I
  // face, but no longer through rocks and trunks: 1 if I know where they are, 0 if not.
  const ENGAGED = { fight: 1, flee: 1, patch: 1, watch: 1, hide: 1, tree: 1, perch: 1, down: 1 };
  function track(c, o, night) {
    const d = dist2(c, o);
    if (o.concealed) return d < MIND.IN_BUSH ? 1 : 0;
    if (d < MIND.AT_HAND || d < earshot(o)) return 1;
    if (d < MIND.IN_TREES && (perchOf(c) || perchOf(o))) return 1;
    return d < (night ? MIND.NIGHT : MIND.DAY) && W.clear(c.eye, o.eye, 0) ? 1 : 0;
  }
  // what each of M.chars is up to with the others, by their place in it: how many bots (not me) are on them, and whether
  // they plainly have their hands full with somebody other than me
  const crowd = [], busy = [];
  function count(c) {
    const l = HK.Match.chars, now = HK.now();
    for (let i = 0; i < l.length; i++) { const o = l[i]; crowd[i] = 0; busy[i] = o.lastHitBy != null && o.lastHitBy !== c.id && now - o.lastHitT < MIND.HIT; }
    for (let i = 0; i < l.length; i++) {
      const p = l[i], o = p !== c && p.alive && p.ai && p.ai.state === 'fight' ? p.ai.target : null;
      if (!o || !o.isChar || !o.alive) continue;
      const j = l.indexOf(o), d = dist2(p, o);
      if (j < 0) continue;
      if (d < MIND.ON_THEM) crowd[j]++;
      if (d < MIND.BUSY[1]) busy[j] = true;
      if (o !== c && d < MIND.BUSY[0]) busy[i] = true;
    }
  }
  // Who to mind: fills in b.tgt, b.td and b.heard (nobody: null, 1e9, false), b.busy, b.gang and b.gone. ai.target is
  // still whoever it was last time. choose.js says how much each is worth my attention.
  const foe = HK.Choose.newFoe();
  function chooseTarget(b) {
    const { c, ai, t, night } = b, M = HK.Match, l = M.chars, cur = ai.target, at = cur && cur.isChar ? l.indexOf(cur) : -1;
    let tgt = null, td = 1e9, how = 0, ti = -1, best = 0, near = 0;
    b.gone = false; ai.nearD = 1e9; ai.nearId = null;
    count(c);
    foe.myRank = Math.max(rankOf(c.item), bestRank(c)); foe.skill = ai.skill; foe.animal = false;
    // (whoever I am after first, so that nobody else is looked at who couldn't be worth more)
    for (let n = at < 0 ? 0 : -1; n < l.length; n++) {
      const i = n < 0 ? at : n, o = l[i];
      if (n === at || o === c || !o.alive || !o.present) continue;
      const d = dist2(c, o);
      if (letBe(c, o, d, t)) continue;
      foe.d = d; foe.sees = true; foe.hp01 = o.hp / 100; foe.rank = rankOf(o.item); foe.hitMe = c.lastHitBy === o.id && HK.now() - c.lastHitT < MIND.HIT_ME;
      // (someone the crows have called me to: whoever else is on them already doesn't put me off, that is what I was sent for)
      const sent = freedMe(c, o);
      foe.busy = sent || busy[i]; foe.crowd = sent ? 0 : crowd[i]; foe.person = !o.ai && !sent; foe.current = o === cur;
      let score = HK.Choose.foe(foe);
      if (score <= best && d >= MIND.SURE) continue;
      let k = 0;      // 1 seen, 2 only heard, 3 out of sight this very moment
      if (o === cur && ENGAGED[ai.state]) { k = track(c, o, night); if (!k && !o.concealed && t - ai.knewT < MIND.GRACE[0] + MIND.GRACE[1] * ai.skill) k = 3; }
      else k = see(c, o, night);
      if (!k) { if (o === cur) b.gone = true; continue; }
      if (d < ai.nearD) { ai.nearD = d; ai.nearId = o.id; }
      if (d < MIND.GANG && !busy[i]) near++;
      if (k === 2) { foe.sees = false; score = HK.Choose.foe(foe); }
      if (score > best) { best = score; tgt = o; td = d; how = k; ti = i; }
    }
    // beasts: only one that is after me and close
    foe.animal = true; foe.sees = true; foe.hitMe = foe.busy = foe.person = false; foe.crowd = 0;
    for (const a of M.animals) {
      if (!a.alive || a.kind === 'deer' || !a.ai || a.ai.target !== c) continue;
      const d = dist2(c, a);
      if (d < MIND.GANG) near++;
      if (d >= 7) continue;
      if (d < ai.nearD) { ai.nearD = d; ai.nearId = a.id; }
      foe.d = d; foe.hp01 = a.hp / 100; foe.rank = 3; foe.current = a === cur;
      const score = HK.Choose.foe(foe);
      if (score > best) { best = score; tgt = a; td = d; how = 1; ti = -1; }
    }
    b.tgt = tgt; b.td = td; b.heard = how === 2; b.busy = ti >= 0 && busy[ti];
    b.gang = Math.max(1, tgt && td < MIND.GANG && !b.busy ? near : near + 1);
    if (tgt && tgt.isChar) {
      if (how !== 3) ai.knewT = t;
      const v = tgt.vel;
      ai.knewX = tgt.pos.x; ai.knewZ = tgt.pos.z;
      ai.knewYaw = v && Math.hypot(v.x, v.z) > 1 ? Math.atan2(v.x, v.z) : Math.atan2(tgt.pos.x - c.pos.x, tgt.pos.z - c.pos.z);
    }
  }
  // Whoever I was after is out of sight and hearing: walk to where I last knew them to be and look about, then give it
  // up. (Never to where they really are by now.)
  function lookFor(b, lost) {
    const { c, ai, t, zone } = b, d = Math.hypot(ai.knewX - c.pos.x, ai.knewZ - c.pos.z);
    if ((ai.state !== 'fight' && ai.state !== 'watch') || d >= MIND.LOST) return;
    if (lost.concealed) {
      // gone to ground in a bush: up toward it, and a look about. A step too close, or them moving, and they are found.
      const a = Math.atan2(c.pos.z - ai.knewZ, c.pos.x - ai.knewX), r = Math.random() < 0.35 ? 0 : 4.5 + Math.random() * 2.5;
      ai.gx = ai.knewX + Math.cos(a) * r; ai.gz = ai.knewZ + Math.sin(a) * r;
      ai.searchT = t + (5 + Math.random() * 4) * (1 - 0.4 * AI.gentle(c)); ai.lookYaw = Math.atan2(ai.knewX - c.pos.x, ai.knewZ - c.pos.z);
    } else {
      if (Math.hypot(ai.knewX - zone.x, ai.knewZ - zone.z) > zone.r - 5 || W.waterDepth(ai.knewX, ai.knewZ) > 0.7 || HK.Arena.unsafe(ai.knewX, ai.knewZ, t, 3)) return;
      ai.gx = ai.knewX; ai.gz = ai.knewZ;
      ai.searchT = t + Math.min(MIND.WALK[1], d / MIND.WALK[0]) + MIND.LOOK[0] + MIND.LOOK[1] * ai.skill; ai.lookYaw = ai.knewYaw;
    }
    ai.hasGoal = true; ai.item = null; ai.state = 'search'; ai.lookAt = ai.clock;
  }
  function sense(b, c, t) {
    const ai = c.ai, M = HK.Match;
    b.c = c; b.ai = ai; b.t = t; b.night = HK.Sky.night > 0.5; b.bush = null;
    // hold the best weapon
    if (c.act.type === 'idle') {
      const cls = Rig.clsOf(c.item);
      const s = bestSlot(c);
      if (s >= 0 && s !== c.sel && !(ai.state === 'fight' && cls !== 'bow') && !((ai.state === 'perch' || (ai.state === 'fight' && ai.target && ai.target.isChar && perchOf(ai.target))) && cls === 'bow' && c.arrowsN > 0)) c.select(s);
    }
    const zone = b.zone = M.zone || M.zoneAt(Math.max(0, t)), was = b.was = ai.target;
    ai.pick = '';
    // (withId: at odds with them still, though something more pressing has me: a fire, the fog, a weapon to run for)
    if (!was || was.id !== ai.withId) ai.withId = null;
    chooseTarget(b);
    const tgt = b.tgt;
    b.saw = !!tgt;
    // lost: remembered at once, whether or not I go and look, or have someone else to mind (or roam's signs would lead to
    // where they really are)
    if (b.gone && (ENGAGED[ai.state] || ai.withId === was.id)) { ai.lostId = was.id; ai.lostUntil = t + MIND.FORGET; }
    else if (tgt && tgt.id === ai.lostId) ai.lostId = null;
    if (!tgt && b.gone) lookFor(b, was);
    ai.blind = !tgt && ai.state === 'flee' && (b.gone || ai.blind);      // running from someone I can no longer see
    ai.target = tgt;
    if (tgt && tgt.isChar && ai.state === 'fight') ai.foughtAt = t;
    if (b.heard && tgt.isLocal && !HK.heardTold && t > 60) {      // (not in the opening rush, when everyone runs)
      HK.heardTold = true; HK.emit('msg', HK.t('They heard you coming. Running is heard a long way off; crouch to creep up on someone.'), 'bad'); }
    b.myR = Math.max(rankOf(c.item), bestRank(c));
    b.dz0 = Math.hypot(c.pos.x - zone.x, c.pos.z - zone.z); b.dz1 = Math.hypot(c.pos.x - zone.nx, c.pos.z - zone.nz);
    // how close to the wall is too close: less when the ring is small, or the last few would never dare fight in it
    const edge = Math.min(10, zone.r * 0.3), edgeN = Math.min(8, zone.nr * 0.3);
    b.mustMove = b.dz0 > zone.r - edge || (b.dz1 > zone.nr - edgeN && (zone.shrinking || zone.nextIn < 45));
    b.treeOk = !b.mustMove && !(t < ai.treeCd);
  }

  // ---- what a bot can set out to do, most pressing first ----
  // Each says RUN (this is what I'm about: ai.state is set, and botStep carries it out), DONE (done, all in one go) or
  // FAIL (not now: on to the next). brain.js has the rules.
  const { FAIL, DONE, RUN, act, when, note, first, all, cooldown } = HK.Brain;
  // set out for this tree, this bush or a spot well inside the next ring
  function toTree(b, tr, why, at) { const ai = b.ai; ai.state = 'tree'; ai.tree = tr; ai.treeAt = at; ai.treeWhy = why; ai.item = null; ai.hasGoal = false; return RUN; }
  function toBush(b, bush, why) { const ai = b.ai; ai.state = 'hide'; ai.hideWhy = why; ai.bush = bush; ai.hideAt = ai.seenAt = b.t; ai.item = null; ai.hasGoal = false; return RUN; }
  function goIn(b) {
    const { c, ai, zone } = b, a = Math.atan2(c.pos.z - zone.nz, c.pos.x - zone.nx), rr = zone.nr * 0.5;
    ai.gx = zone.nx + Math.cos(a) * rr; ai.gz = zone.nz + Math.sin(a) * rr; ai.hasGoal = true; ai.state = 'zone'; ai.item = null; ai.toWall = true;
    return RUN;
  }
  // on a tree's branches outside any tree plan (a fight up there is over): the perch plan takes over, and it climbs
  // down when the coast is clear rather than stepping off
  function stranded(b) {
    const { c, ai, t } = b;
    if (c.onPlat && !c.climb && ai.state !== 'tree' && ai.state !== 'perch' && ai.state !== 'down') {
      const tt = perchOf(c);
      if (tt && !(ai.state === 'fight' && ai.target && onTree(ai.target, tt))) { ai.tree = tt; ai.state = 'perch'; ai.perchAt = ai.calmAt = t; ai.treeWhy = ai.treeWhy || 'pack'; ai.hasGoal = false; ai.item = null; }
    }
  }
  // up a tree (or on the way up or down one): that plan stands until it is done, unless the wall, the arena or hunger
  // says otherwise, or someone climbs up after me
  function treePlan(b) {
    const { c, ai, t, night, tgt, zone } = b, M = HK.Match;
    if (ai.state !== 'tree' && ai.state !== 'perch' && ai.state !== 'down') return FAIL;
    const tr = ai.tree, leave = c.inFog || b.dz0 > zone.r - Math.min(5, zone.r * 0.2) || b.mustMove || !tr || treeHot(c, tr, t);
    if (ai.state === 'tree' && (leave || t - ai.treeAt > 10 || (ai.treeWhy === 'after' && !onTree(ai.quarry, tr)))) {
      // (and no other tree for a while: it stood at the foot of one going back and forth between "up" and "never mind")
      ai.state = c.climb ? 'down' : 'roam'; ai.hasGoal = false; ai.treeCd = t + 12; return RUN;
    }
    if (ai.state === 'perch') {
      // something below that would have me the moment I touch the ground: anything still after me, a boar close
      // by, wolves within the distance they would smell me at (hounds on the hunt from much further)
      let waiting = false;
      for (const a of M.animals) {
        if (!a.alive || !a.ai || a.kind === 'deer') continue;
        const d = dist2(c, a), hunt = a.ai.hunt > 0 && t < a.ai.hunt;
        if (a.ai.target === c ? d < 30 : a.kind === 'boar' ? d < 17 : d < (hunt ? 100 : night ? 40 : 16)) { waiting = true; break; }
      }
      if (tgt && tgt.isChar && b.td < 12) waiting = true;
      if (waiting) ai.calmAt = t;
      // someone coming up this tree after me, or already up here: fight them from the branches
      for (const o of M.chars) if (o !== c && o.present && onTree(o, tr)) { if (c.sleeping) c.wake(); ai.target = o; ai.state = 'fight'; return RUN; }
      const sleepy = ai.treeWhy === 'sleep';
      if (leave || c.hunger < 22 || t - ai.perchAt > (sleepy ? 240 : 70) || t - ai.calmAt > (sleepy ? (night && c.rest < 92 ? 1e9 : 3) : 6)) {
        if (c.sleeping) c.wake();
        ai.state = 'down'; return RUN;
      }
      if (!c.sleeping && c.act.type === 'idle') {
        if (tend(c)) return RUN;
        if (night && c.rest < 55 && !waiting) { c.sleep(); ai.napT = 25 + Math.random() * 25; }
      }
    }
    return RUN;
  }
  // the fog comes first: caught in it (or about to be), nothing else matters unless someone is right on top of me
  function fog(b) {
    const { c, zone } = b;
    return (c.inFog || b.dz0 > zone.r - Math.min(5, zone.r * 0.2)) && (!b.tgt || b.td > 3) ? goIn(b) : FAIL;
  }
  // the arena's own dangers (arena.js): out from under a storm, off the vents, away from the fire, under a tree from
  // the crows. Only someone right on top of me matters more.
  function danger(b) {
    const { c, ai, t, tgt, td } = b;
    let hz = HK.Arena.threat(c, t, b.zone);
    if (hz && !heeds(c, ai, hz.e, t)) hz = null;
    ai.hzIn = !!hz;
    if (hz && (!tgt || td > 3.2)) {
      if (!hz.hold) { ai.gx = hz.gx; ai.gz = hz.gz; ai.gNear = hz.near; ai.hasGoal = true; ai.state = 'zone'; ai.item = null; return RUN; }
      if (!tgt || td > 12) { ai.state = 'zone'; ai.hasGoal = false; ai.item = null; return RUN; }
    }
    return FAIL;
  }
  // crouched in a thick bush (or on the way to one): keep still and let them pass. Out again when the wall or the arena
  // says so, when found, when hungry, or once nobody has been in sight for a while; and anyone who walks right up to
  // the bush without knowing I'm in it gets a blade first.
  // (Or, at night, to sleep in one.)
  function hidden(b) {
    const { c, ai, t, tgt, td } = b;
    if (ai.state !== 'hide') return FAIL;
    const bush = ai.bush, there = bush && Math.hypot(bush.x - c.pos.x, bush.z - c.pos.z) < bush.s * 0.6, nap = ai.hideWhy === 'sleep', lurk = ai.hideWhy === 'lurk';
    if (tgt) ai.seenAt = t;
    const unaware = tgt && tgt.isChar && tgt.ai ? tgt.ai.target !== c : tgt && tgt.isChar;
    if (!bush || b.mustMove || c.hunger < 18 || t - ai.hideAt > 45 || (!nap && !lurk && !tgt && t - ai.seenAt > 9) || (!there && t - ai.hideAt > (nap || lurk ? 20 : 9)) || !!HK.Arena.unsafe(bush.x, bush.z, t, 3)) { ai.state = 'roam'; ai.hasGoal = false; ai.bush = null; return FAIL; }
    if (tgt && td < 3.2 && (!unaware || b.myR >= 2)) { ai.state = 'fight'; ai.bush = null; return RUN; }
    if (there && c.act.type === 'idle' && (!tgt || td > 9)) {
      if (tend(c)) return RUN;
      if (nap && !tgt) { c.sleep(); ai.napT = 14 + Math.random() * 14; ai.state = 'roam'; ai.hasGoal = false; ai.bush = null; return DONE; }
    }
    return RUN;
  }
  function searching(b) {
    const ai = b.ai;
    if (ai.state !== 'search') return FAIL;
    if (cryOf(b)) { ai.state = 'roam'; ai.hasGoal = false; return FAIL; }      // (the crows call: no more looking, whoever it was)
    if (b.saw || b.t > ai.searchT || b.mustMove) {       // found them (what follows takes over), or gave it up
      if (!b.saw) ai.lostUntil = b.t + MIND.FORGET;
      ai.state = 'roam'; ai.hasGoal = false; return FAIL;
    }
    return RUN;
  }
  // who I am better off not following: nobody to mind, from here on down
  function letGo(b) {
    const { c, ai, tgt, zone } = b, M = HK.Match;
    // (one who keeps to the water doesn't follow anyone away from it, unless there is nowhere else to be)
    if (tgt && tgt.isChar && kind(c) === 'wader' && zone.r > 60 && b.td > 4 && M.aliveCount() > 3 && !freedMe(c, tgt)) { const s = shore(c.pos.x, c.pos.z); if (s && s.d > LEASH && s.d < LEASH + 45) { ai.target = b.tgt = null; b.td = 1e9; if (ai.state === 'fight') { ai.state = 'roam'; ai.hasGoal = false; } return; } }
    // don't follow anyone out into the fog
    if (tgt && Math.hypot(tgt.pos.x - zone.x, tgt.pos.z - zone.z) > zone.r - 2 && b.td > 3) { ai.target = b.tgt = null; b.td = 1e9; }
  }
  // a pack (or a boar) on my heels and a tree close by: up it, out of their reach
  function chased(b) {
    const { c, t, zone, myR } = b;
    if (!(b.treeOk && !c.climb && c.grounded && !c.onPlat && c.stamina > 22 && t > 5)) return FAIL;
    let n = 0, boar = false;
    for (const a of HK.Match.animals) {
      if (!a.alive || !a.ai || a.ai.target !== c || a.kind === 'deer' || dist2(c, a) > 20) continue;
      const st = a.ai.state;
      if (st !== 'chase' && st !== 'bite' && st !== 'alert' && st !== 'charge') continue;
      n++; if (a.kind === 'boar') boar = true;
    }
    if (n >= 2 || (n === 1 && (myR < 3 || c.hp < 55 || (boar && myR < 4)))) {
      const tr = W.nearestTree(c.pos.x, c.pos.z, n >= 2 ? 14 : 9);
      if (tr && tr.perchY - tr.y > 2 && !treeHot(c, tr, t) && Math.hypot(tr.x - zone.x, tr.z - zone.z) < zone.r - 6) return toTree(b, tr, 'pack', t);
    }
    return FAIL;
  }
  // a boar that has noticed me: get out of its way unless well armed (it loses interest once you are gone)
  function boar(b) {
    const { c, ai } = b;
    for (const a of HK.Match.animals) {
      if (!a.alive || a.kind !== 'boar' || a.ai.target !== c || a.ai.state === 'roam') continue;
      if (dist2(c, a) < 16 && (b.myR < 4 || c.hp < 60)) { ai.target = a; ai.state = 'flee'; ai.fleeT = 5; ai.blind = false; return RUN; }
    }
    return FAIL;
  }
  // empty-handed: a weapon lying nearby matters more than a fistfight (unless someone is right on top of me)
  const unarmed = b => b.myR < 2 && (!b.tgt || b.td > 3.2);
  function armUp(b) {
    const { c, ai, t, myR } = b;
    const far = t < 30 ? (ai.rush ? 50 : 16) : 34;
    let bw = null, bsc = 0;
    for (const it of Items.list.values()) {
      const d = HK.ITEMS[it.type];
      if (d.kind !== 'weapon' || it.state === 1 || (it.type === 'bow' && c.arrowsN <= 0 && myR > 0)) continue;
      const dd = Math.hypot(it.pos.x - c.pos.x, it.pos.z - c.pos.z);
      if (dd > far || HK.Arena.unsafe(it.pos.x, it.pos.z, t, 3)) continue;
      const sc = (d.rank + 1) / (1 + dd / 8);
      if (sc > bsc) { bsc = sc; bw = it; }
    }
    if (!bw) return FAIL;
    ai.item = bw; ai.state = 'loot'; return RUN;
  }
  // outward, away from the ring, at least this far from the middle
  function outward(b, least) {
    const { c, ai } = b;
    ai.fled = true;
    const a = Math.atan2(c.pos.z, c.pos.x) + (Math.random() - 0.5) * 1.2, d = least + Math.random() * 90;
    ai.gx = Math.cos(a) * d; ai.gz = Math.sin(a) * d; ai.hasGoal = true; ai.state = 'scatter'; ai.item = null; ai.fleeT = 0;
    return RUN;
  }
  // nothing in reach at the start: get away from the ring before the armed ones turn round
  function bolt(b) {
    const { ai, t } = b;
    if (t < 30 && !ai.fled) return outward(b, 120);
    return ai.state === 'scatter' && t < 45 && (!b.tgt || b.td > 6) ? RUN : FAIL;
  }
  // armed, and not one of those who fight over the middle: away from it for now, to see what else the forest has
  function scatter(b) {
    const { ai, t, tgt, td } = b;
    if (b.myR < 2 || (tgt && td <= 5)) return FAIL;
    if (t < 25 && !ai.rush && !ai.fled) return outward(b, 90);
    return ai.state === 'scatter' && ai.hasGoal && t < 40 ? RUN : FAIL;
  }
  // someone up a tree, out of reach of a blade: a bow still reaches them; otherwise go up after them if I'm the
  // better armed and fit for it, or leave them be (they come down sooner or later)
  function treed(b) {
    const { c, ai, t, tgt } = b;
    if (!(tgt && tgt.isChar && b.td < 25 && !c.climb && !perchOf(c))) return FAIL;
    const tt = perchOf(tgt);
    if (!tt) return FAIL;
    const bow = c.arrowsN > 0 ? c.belt.findIndex(s => s && s.type === 'bow') : -1;
    if (bow >= 0) { if (c.sel !== bow && c.act.type === 'idle') c.select(bow); ai.state = 'fight'; return RUN; }
    if (b.treeOk && c.hp > 40 && c.stamina > 30 && b.myR >= Math.max(2, rankOf(tgt.item)) && tt.perchY - tt.y > 2 && !treeHot(c, tt, t)) { ai.quarry = tgt; return toTree(b, tt, 'after', t); }
    ai.target = b.tgt = null; b.td = 1e9;
    if (ai.state === 'fight') ai.state = 'roam';
    return FAIL;
  }
  // a bandage I put on in sight of a foe, still going (one from a quiet moment isn't mine to drop)
  const patching = c => c.act.type === 'use' && c.act.seq === c.ai.patchSeq;
  function dropPatch(c, t) { if (patching(c)) { C.idle(c); c.ai.patchCd = t + MIND.PATCH[1]; c.ai.dropAt = t; } c.ai.patchSeq = -1; }
  function endWatch(ai, t) { if (ai.watchOn) { ai.watchOn = false; ai.watchCd = t + MIND.WATCH_CD; } }
  // The crows (match.js). Whoever has sat too long in one place, and I am called to come and see: not where the fog will
  // be next. And whether this person needn't be let be, by me, since I was called to them (some while after the call, too).
  function cryOf(b) {
    const { c, zone } = b;
    for (const o of HK.Match.chars) if (o.called && o.alive && o.called.includes(c.id) && Math.hypot(o.pos.x - zone.nx, o.pos.z - zone.nz) < zone.nr) return o;
    return null;
  }
  const freedMe = (c, o) => !!o.freed && HK.now() < o.freed[c.id];
  // who someone is fighting, as far as anyone can see (not me)
  function against(c, o) {
    const p = o.ai && o.ai.state === 'fight' ? o.ai.target : null;
    if (p && p.isChar && p !== c && p.alive) return p;
    for (const q of HK.Match.chars) if (q !== c && q !== o && q.alive && ((q.ai && q.ai.state === 'fight' && q.ai.target === o) || (q.id === o.lastHitBy && HK.now() - o.lastHitT < MIND.HIT))) return q;
    return null;
  }
  const weak = o => !o || !o.alive || o.hp < MIND.WATCH_HP;
  // may I hang back and watch these two? Not while someone is after me or one of them has just hit me, nor if another bot is watching them already
  // (or whoever wins would have all of us on them at once)
  function mayWatch(b, other) {
    const { c, ai, t, tgt } = b;
    if (t < ai.watchCd || b.mustMove || weak(tgt) || weak(other)) return false;
    if (freedMe(c, tgt) || (other && freedMe(c, other)) || cryOf(b)) return false;      // (called: to go and see, not to sit and watch)
    if ((c.lastHitBy === tgt.id || c.lastHitBy === other.id) && HK.now() - c.lastHitT < MIND.HIT_ME) return false;
    for (const p of HK.Match.chars) {
      if (p === c || !p.alive || !p.ai) continue;
      if (p.ai.state === 'fight' && p.ai.target === c) return false;
      if (p.ai.state === 'watch' && (p.ai.target === tgt || p.ai.watchOther === tgt)) return false;
    }
    return true;
  }
  // What to do about whoever I mind (b.tgt, never null here): 'hide' (and b.bush: which bush), 'flee', 'fight', 'patch',
  // 'watch' (and b.other: who the other one is), or 'leave' to carry on with something else. The rules here say what is
  // allowed and what today's plain rule would be; choose.js weighs it up. It only judges; engage() acts on it.
  const plan = HK.Choose.newAct(), scores = HK.Choose.newOut();
  function judge(b) {
    const { c, ai, t, night, tgt, td, myR, zone } = b;
    const tr = tgt.isChar ? rankOf(tgt.item) : 3;
    const two = tgt.isChar && HK.Match.aliveCount() < 3;            // (the last two don't run from each other for being hurt)
    const scared = (myR < 2 && tgt.isAnimal) || (myR === 0 && tr >= 2) || (c.hp < 34 && tgt.hp > c.hp + 12 && !two) || (tgt.isChar && tr - myR >= 3 && tgt.hp >= c.hp) || (c.hp < 48 && tgt.isChar && tgt.hp > 70 && !hasType(c, 'bandage') && td > 5 && !two);
    // how far away a fight is worth starting: everything in the scramble at the start and once the wall is tight,
    // otherwise only what is close (and bare hands only fight back)
    const late = zone.r < 130;
    // (in the scramble at the start, the empty-handed running off are let go: there is gear to grab)
    // (and for the first 40 seconds most only fight whoever is in their way, so the match isn't half over by then)
    // (and after a minute without a fight, someone further off will do, or the middle of the match goes quiet)
    const hunts = kind(c) === 'hunter' && tgt.isChar && !two ? (night ? 0.35 : fit(c) ? (AI.gentle(c) > 0 ? 1.7 : 2.4) : 1) : shy(c) && tgt.isChar && !two && !late && c.lastHitBy !== tgt.id ? (kind(c) === 'lurker' ? 0.8 : 0.6) : 1;
    const quiet = hunts >= 1 && t > 60 && t - (ai.foughtAt || 0) > (two ? 45 : c.hp >= 55 ? 60 : 110);
    const reach = (tgt.isAnimal ? 8 : myR >= 2 ? (late || quiet ? 28 : t < 40 ? lv().brawl[tr >= 2 && ai.rush ? 1 : 0] : c.hp >= 55 ? 17 : 9) : t < 40 ? Math.min(4.5, lv().brawl[0]) : 4.5) * (tgt.isChar && !tgt.ai ? 1 - 0.35 * AI.gentle(c) : 1) * (t > 40 ? hunts : 1);
    const myBow = c.item === 'bow' && c.arrowsN > 0, foeBow = tgt.isChar && tgt.item === 'bow';
    // a bandage already begun: a blow ends it, and so does it dragging on
    if (ai.state === 'patch' && (c.lastHitT !== ai.patchHit || t - ai.patchAt > MIND.PATCH[0])) { dropPatch(c, t); ai.patchCd = t + MIND.PATCH[1]; }
    // a thick bush close by and not toward them, when it is one to hide in
    const f = plan, hideReady = !(t < ai.hideCd);
    f.bush = -1;
    if (hideReady && td > 9 && tgt.isChar && (c.hp < 62 || foeBow)) {
      const h = W.bushNear(c.pos.x, c.pos.z, ai.skill > 0.5 ? 18 : 13, W.HIDE_S);
      if (h && Math.hypot(h.x - tgt.pos.x, h.z - tgt.pos.z) > Math.max(10, td) && Math.hypot(h.x - zone.nx, h.z - zone.nz) < zone.nr - 8 && !HK.Arena.unsafe(h.x, h.z, t, 3)) { b.bush = h; f.bush = Math.hypot(h.x - c.pos.x, h.z - c.pos.z); }
    }
    // two others at it: may I watch, and for how much longer?
    b.other = null; f.watchReady = false;
    if (b.busy) {
      const on = ai.state === 'watch';
      // (my eye may move from one of them to the other, or to a third: then who that one is fighting is the other one now)
      if (on && tgt !== b.was) { ai.watchOther = against(c, tgt); ai.watchBush = null; }
      b.other = on ? ai.watchOther : against(c, tgt);
      if (on && (t > ai.watchT || c.lastHitT !== ai.watchHit || !mayWatch(b, b.other))) endWatch(ai, t);
      f.watchReady = mayWatch(b, b.other);
    }
    // (every one of them, every time: the next bot uses the same object)
    f.d = td; f.hp01 = c.hp / 100; f.foeHp01 = tgt.hp / 100; f.rank = myR; f.foeRank = tr;
    f.stamina01 = c.stamina / 100; f.foeStamina01 = tgt.isChar && tgt.stamina < 12 ? 0.1 : 0.8;      // (anyone can see when they are winded, not how near it they are)
    f.bandage = c.hp < 60 && !(t < ai.patchCd) && hasType(c, 'bandage'); f.patchTime = patching(c) ? Math.max(0, c.act.dur - c.act.t) : 2.2;
    f.closing = tgt.vel ? ((c.pos.x - tgt.pos.x) * tgt.vel.x + (c.pos.z - tgt.pos.z) * tgt.vel.z) / Math.max(0.1, td) : 0;
    f.foeBow = foeBow; f.myBow = myBow; f.hideReady = hideReady; f.foeBusy = b.busy; f.gang = b.gang; f.animal = !tgt.isChar; f.lastTwo = two;
    f.night = night; f.late = late; f.engage = reach > 0 || !myBow ? reach : 0.01; f.scaredOld = scared; f.skill = ai.skill;      // (0.01: nobody to walk up to yet, but a bow may shoot)
    f.last = ai.state === 'fight' || ai.state === 'flee' || ai.state === 'patch' || ai.state === 'watch' ? ai.state : 'leave';
    ai.reach = f.engage;
    return ai.pick = HK.Choose.act(f, scores);
  }
  function engage(b) {
    const { c, ai, t, tgt } = b;
    // (they went out of sight with my bandage half on: all the better, on with it)
    if (!tgt) return ai.state === 'patch' && patching(c) ? RUN : FAIL;
    const what = judge(b), was = ai.state;
    if (was === 'patch' && what !== 'patch') {
      if (patching(c) && c.act.dur - c.act.t <= MIND.PATCH[2] && b.td > 2.6) return RUN;      // as good as done
      dropPatch(c, t);
    }
    if (what !== 'watch') endWatch(ai, t);
    ai.withId = what === 'leave' ? null : tgt.id;
    // (dropped the bandage because they are coming, though they aren't near enough to fight yet: no turning my back on
    // them, to walk off or to make for a bush in full view)
    if (was === 'patch' && (what === 'leave' || what === 'hide') && t - ai.dropAt < MIND.PATCH_FACE[0] && plan.closing > MIND.PATCH_FACE[1] && b.td < MIND.PATCH_FACE[2]) return RUN;
    if (what === 'hide') { ai.hideCd = t + 40; return toBush(b, b.bush, 'flee'); }
    if (what === 'flee') { ai.state = 'flee'; ai.fleeT = 6; return RUN; }
    if (what === 'fight') {
      if (was === 'watch') { ai.throwCd = Math.max(ai.throwCd || 0, MIND.WATCH_BEAT); ai.shootCd = Math.max(ai.shootCd, MIND.WATCH_BEAT); }      // (they get to hear me coming first)
      ai.state = 'fight'; return RUN;
    }
    if (what === 'patch') {
      if (was !== 'patch') { ai.state = 'patch'; ai.patchAt = t; ai.patchHit = c.lastHitT; ai.item = null; ai.hasGoal = false; }
      if (c.act.type === 'idle' && c.consume('heal')) { ai.patchSeq = c.act.seq; ai.patchAt = t; }
      return RUN;
    }
    if (what === 'watch') {
      if (!ai.watchOn) {
        ai.watchOn = true; ai.state = 'watch'; ai.watchT = t + MIND.WATCH[0] + Math.random() * MIND.WATCH[1]; ai.watchHit = c.lastHitT; ai.watchOther = b.other; ai.item = null; ai.hasGoal = false;
        const h = W.bushNear(c.pos.x, c.pos.z, MIND.WATCH_BUSH[0], W.HIDE_S), d = h ? Math.hypot(h.x - tgt.pos.x, h.z - tgt.pos.z) : 0;
        ai.watchBush = h && d > MIND.WATCH_BUSH[1] && d < MIND.WATCH_BUSH[2] && !HK.Arena.unsafe(h.x, h.z, t, 3) ? h : null;
      }
      return RUN;
    }
    return FAIL;
  }
  // (dropped for something else, more pressing or less: the bandage, if one is on its way, and the watching)
  function letItBe(b) { dropPatch(b.c, b.t); endWatch(b.ai, b.t); }
  // still getting away from whoever it was, in sight or not
  const running = b => b.ai.state === 'flee' && b.ai.fleeT > 0 ? RUN : FAIL;
  // quiet moment: patch up, eat, sleep
  const quietly = b => b.c.act.type === 'idle' && (!b.tgt || b.td > 30);
  const patchUp = b => tend(b.c) ? DONE : FAIL;
  function sleep(b) {
    const { c, ai, t, zone } = b;
    if (!(b.night && c.rest < 38 && !b.tgt && !HK.Match.chars.some(o => o.called && o.called.includes(c.id)) && c.grounded && t > 30 && !b.mustMove && (zone.nextIn > 70 || b.dz1 < zone.nr - 12))) return FAIL;
    // safer up a tree, out of the wolves' reach, if there is one near
    const tr = b.treeOk && !c.onPlat && c.stamina > 30 && HK.Match.aliveCount() > 3 && W.nearestTree(c.pos.x, c.pos.z, 22);
    if (tr && tr.perchY - tr.y > 2 && !HK.Arena.unsafe(tr.x, tr.z, t, 4)) return toTree(b, tr, 'sleep', t);
    // or inside a thick bush, out of sight of anyone passing
    const h = W.bushNear(c.pos.x, c.pos.z, 18, W.HIDE_S);
    if (h && Math.hypot(h.x - c.pos.x, h.z - c.pos.z) > h.s * 0.6 && !HK.Arena.unsafe(h.x, h.z, t, 4)) return toBush(b, h, 'sleep');
    c.sleep(); ai.napT = 14 + Math.random() * 14; return DONE;
  }
  // a look up into the trees now and then: whoever has gone up one near here is found, if I'm fit to go up after them
  // (most often of all, the Easy ones used to walk by underneath all match)
  function lookUp(b) {
    const { c, ai, t } = b;
    if (!(t > (ai.lookUpAt || (ai.lookUpAt = t + 10 + Math.random() * 25)))) return FAIL;
    ai.lookUpAt = t + 18 + Math.random() * 22;
    if (b.treeOk && !c.climb && c.grounded && !c.onPlat && c.hp > 45 && c.stamina > 35 && b.myR >= 1 && t > 75) for (const o of HK.Match.chars) {
      const tt = o !== c && o.alive && o.present && dist2(c, o) < 28 ? perchOf(o) : null;
      if (!tt || tt.perchY - tt.y <= 2 || treeHot(c, tt, t) || letBe(c, o, 3, t) || !W.clear(c.eye, o.eye, 0)) continue;
      ai.quarry = o; return toTree(b, tt, 'after', t + 8);
    }
    return FAIL;
  }
  // heading inside the fog wall: keep going until well inside, not just over the line
  function wall(b) {
    const { ai, zone } = b;
    if (b.mustMove) ai.toWall = true; else if (b.dz1 < zone.nr * 0.72 || zone.nr > 290) ai.toWall = false;
    return ai.toWall ? goIn(b) : FAIL;
  }
  // crows over somebody who has stayed too long in one place (match.js): go and look, before any crate, find or bush
  function called(b) {
    const { c, ai, t } = b, cry = cryOf(b);
    if (!cry) { ai.cry = null; return FAIL; }
    if (ai.lostId === cry.id) ai.lostId = null;      // (the crows show where they are)
    if (ai.state !== 'roam' || ai.cry !== cry.id || HK.Arena.unsafe(ai.gx, ai.gz, t, 3) || !ai.hasGoal || Math.hypot(ai.gx - c.pos.x, ai.gz - c.pos.z) < 2) {
      // (right up to them, or as near as is dry and out of danger; nowhere at all, and they go about their own business)
      ai.cry = null;
      for (let k = 0; k < 12 && !ai.cry; k++) {
        const a = Math.random() * 6.283, d = Math.random() * 3 + k, x = cry.pos.x + Math.cos(a) * d, z = cry.pos.z + Math.sin(a) * d;
        if (W.h(x, z) < 0.45 || HK.Arena.unsafe(x, z, t, 3)) continue;
        ai.state = 'roam'; ai.cry = cry.id; ai.gx = x; ai.gz = z; ai.hasGoal = true; ai.item = null;
      }
    }
    return ai.cry ? RUN : FAIL;
  }
  // a supply crate on its way down not far off (arena.js): be there when it opens, unless too hurt (or too timid) to
  // fight for it. Waiting a few steps off until it lands; once it is down, what it threw out is ordinary loot.
  // two or more at each other's throats beside it, as far as I can see from here
  function foughtOver(c, gift) {
    let n = 0;
    for (const o of HK.Match.chars) if (o !== c && o.alive && o.present && !o.concealed && Math.hypot(o.pos.x - gift.x, o.pos.z - gift.z) < MIND.CROWDED[2] && against(c, o) && W.clear(c.eye, o.eye, 0) && ++n > 1) return true;
    return false;
  }
  function crate(b) {
    const { c, ai, t, zone } = b;
    const keeps = kind(c) === 'keeper', gift = HK.Arena.gift(c.pos.x, c.pos.z, t, keeps ? 90 : 30);
    if (!(gift && c.hp > (keeps ? 34 : 50) && !c.poison && c.hunger > 25 && (keeps || ai.greed > 0.25) && Math.hypot(gift.x - zone.nx, gift.z - zone.nz) < zone.nr - 6)) return FAIL;
    const d = Math.hypot(gift.x - c.pos.x, gift.z - c.pos.z), down = t >= gift.ts + 0.6;
    if (d < (keeps ? 1e3 : 70 + 70 * ai.greed) && d > (down ? 13 : 8.2)) {
      const a = Math.atan2(c.pos.z - gift.z, c.pos.x - gift.x);
      // (let them finish first: slowly round it at a distance, and in once no two of them are fighting)
      if (keeps && ai.skill > 0.2 && d > MIND.CROWDED[3] && d < (b.night ? MIND.NIGHT : MIND.CROWDED[0])) {
        if (foughtOver(c, gift)) ai.crowdT = t + MIND.CROWDED[4];
        if (t < ai.crowdT) {
          const good = (x, z) => W.h(x, z) > 0.45 && !HK.Arena.unsafe(x, z, t, 3) && Math.hypot(x - zone.nx, z - zone.nz) < zone.nr - 6;
          let on = ai.state === 'drop' && ai.wait && ai.hasGoal && good(ai.gx, ai.gz);
          // (round the way I like, or the other way when that is water, danger or fog)
          for (let k = 0; k < 4 && !on; k++) {
            const q = a + ai.strafe * (k % 2 ? -1 : 1) * (k < 2 ? 0.35 : 0.8), x = gift.x + Math.cos(q) * MIND.CROWDED[1], z = gift.z + Math.sin(q) * MIND.CROWDED[1];
            if (good(x, z)) { ai.gx = x; ai.gz = z; on = true; }
          }
          if (on) { ai.hasGoal = true; ai.state = 'drop'; ai.wait = true; ai.item = null; return RUN; }
        }
      }
      ai.gx = gift.x + Math.cos(a) * (down ? 3 : 5.2); ai.gz = gift.z + Math.sin(a) * (down ? 3 : 5.2);
      ai.hasGoal = true; ai.state = 'drop'; ai.wait = false; ai.item = null; return RUN;
    }
    // (waiting for it: slowly round where it will land, rather than stood there; and one who keeps it stays on after
    // taking what it wants)
    let more = false;
    if (down && keeps && d <= 13) for (const it of Items.list.values()) if (Math.hypot(it.pos.x - gift.x, it.pos.z - gift.z) < 9 && wantItem(c, it, false) > 3) more = true;
    if ((!down && d <= 8.2) || (down && keeps && d <= 13 && !more)) {
      if (!ai.hasGoal || !ai.wait) { const a = Math.atan2(c.pos.z - gift.z, c.pos.x - gift.x) + ai.strafe * 0.8; ai.gx = gift.x + Math.cos(a) * 5.4; ai.gz = gift.z + Math.sin(a) * 5.4; ai.hasGoal = true; }
      ai.state = 'drop'; ai.wait = true; ai.item = null; return RUN;
    }
    return FAIL;
  }
  // something worth picking up? (never outside the wall, or where the wall is about to be)
  function loot(b) {
    const { c, ai, t, zone } = b;
    const hungry = c.hunger < 48, range = t < 25 ? (ai.rush ? 46 : 15) : (hungry ? 90 : 30);
    let bi = null, bs = 0.45;
    for (const it of Items.list.values()) {
      const dx = it.pos.x - c.pos.x, dz = it.pos.z - c.pos.z, d = Math.hypot(dx, dz);
      if (d > range) continue;
      if (Math.hypot(it.pos.x - zone.nx, it.pos.z - zone.nz) > zone.nr - 10 || Math.hypot(it.pos.x - zone.x, it.pos.z - zone.z) > zone.r - 10) continue;
      const w = wantItem(c, it, hungry);
      if (w <= 0 || HK.Arena.unsafe(it.pos.x, it.pos.z, t, 3)) continue;
      const s2 = w / (1 + d / 9);
      if (s2 > bs) { bs = s2; bi = it; }
    }
    ai.item = bi;
    if (!bi) return FAIL;
    ai.state = 'loot'; return RUN;
  }
  // one who lies in wait: into a thick bush near here, if there is one
  function lurk(b) {
    const { c, ai, t, zone } = b;
    if (!(kind(c) === 'lurker' && t > 45 && HK.Match.aliveCount() > 2 && c.hunger > 25 && zone.nextIn > 20)) return FAIL;
    const h = W.bushNear(c.pos.x, c.pos.z, 26, W.HIDE_S); ai.lurkCd = t + 14;
    if (!(h && Math.hypot(h.x - zone.nx, h.z - zone.nz) < zone.nr - 8 && !HK.Arena.unsafe(h.x, h.z, t, 4))) return FAIL;
    ai.lurkCd = t + 125; return toBush(b, h, 'lurk');
  }
  // nothing else to do: on to somewhere new
  function roam(b) {
    const { c, ai, t, night, zone } = b, M = HK.Match;
    if (ai.state !== 'roam' || !ai.hasGoal || Math.hypot(ai.gx - c.pos.x, ai.gz - c.pos.z) < 4) {
      ai.state = 'roam'; ai.hasGoal = false;
      // no fight for a while: go by the signs people leave (smoke, tracks, a call), which bring you to within a few
      // tens of metres of one of the three nearest, not to them (nor to one I have lost of late). It keeps the middle of the match from going quiet, and
      // the last two or three from walking past each other for minutes.
      let sign = null;
      const last = M.aliveCount() <= 3;
      const hu = kind(c) === 'hunter' && !last ? (night ? 1e9 : fit(c) ? 6 : 45) : 0, keen = hu === 6;      // (a hunter fit to hunt: after the nearest, and close on their heels)
      if (t > 60 && t - (ai.foughtAt || 0) > (last ? 45 : hu || (c.hp >= 55 ? 45 : 90)) && !((kind(c) === 'wader' || shy(c)) && !last)) {
        const near = M.chars.filter(o => o !== c && o.alive && o.present && !o.concealed && (o.ai || !AI.gentle(c) || M.aliveCount() < 3 || o.aloneT > 60) && !(o.id === ai.lostId && t < ai.lostUntil && M.aliveCount() > 2)).sort((p, q) => dist2(c, p) - dist2(c, q));
        sign = near[Math.floor(Math.random() * Math.min(keen ? 1 : 3, near.length))] || null;
      }
      for (let k = 0; k < 8; k++) {
        let gx, gz;
        if (sign && k < 5) { const a = Math.random() * 6.283, d = Math.random() * (keen ? 12 : 26); gx = sign.pos.x + Math.cos(a) * d; gz = sign.pos.z + Math.sin(a) * d; }
        // (along the water: on round the edge of the pond they are at, or over to another now and then)
        else if (kind(c) === 'wader' && k < 6 && t > 40) {
          const s = shore(c.pos.x, c.pos.z), at = s && s.d < 30 && Math.random() < 0.85, near = W.ponds.filter(p => Math.hypot(p.x - zone.nx, p.z - zone.nz) < zone.nr);
          const p = at ? s.p : near[Math.floor(Math.random() * near.length)]; if (!p) continue;
          const a = Math.atan2(c.pos.z - p.z, c.pos.x - p.x) + (at ? ai.side * (0.6 + Math.random() * 0.7) : (Math.random() - 0.5) * 2);
          for (let r = p.r * 0.7; r < p.r + 16; r += 1.5) { gx = p.x + Math.cos(a) * r; gz = p.z + Math.sin(a) * r; if (W.h(gx, gz) > 0.45) break; }
        }
        else if (Math.random() < 0.5 && W.caches.length) { const cc = W.caches[Math.floor(Math.random() * W.caches.length)]; gx = cc.x; gz = cc.z; if (Math.hypot(gx - c.pos.x, gz - c.pos.z) > 170) continue; }
        else { const a = Math.random() * 6.283, d = 35 + Math.random() * 80; gx = c.pos.x + Math.cos(a) * d; gz = c.pos.z + Math.sin(a) * d; }
        if (Math.hypot(gx - zone.nx, gz - zone.nz) > zone.nr * 0.85 || W.h(gx, gz) < 0.4 || Math.hypot(gx, gz) > 285 || HK.Arena.unsafe(gx, gz, t, 10)) continue;
        ai.gx = gx; ai.gz = gz; ai.hasGoal = true;
        break;
      }
      // no luck (a small ring, water, dangers all round): some way in from here toward the middle, rather than stand about
      if (!ai.hasGoal) {
        const f = 0.25 + Math.random() * 0.5, a = Math.random() * 6.283, d = Math.random() * Math.min(18, zone.nr * 0.4);
        const gx = c.pos.x + (zone.nx - c.pos.x) * f + Math.cos(a) * d, gz = c.pos.z + (zone.nz - c.pos.z) * f + Math.sin(a) * d;
        if (!HK.Arena.unsafe(gx, gz, t, 3)) { ai.gx = gx; ai.gz = gz; ai.hasGoal = true; }
      }
    }
    return RUN;
  }

  const tree = first(
    note(stranded),
    act('tree plan', treePlan),
    act('fog', fog),
    act('danger', danger),
    act('hidden', hidden),
    note(letGo),
    act('chased', chased),
    act('boar', boar),
    act('searching', searching),      // (below the beasts: one after me won't wait while I look about)
    all(when(unarmed), first(act('arm up', armUp), act('bolt', bolt))),
    act('scatter', scatter),
    act('treed', treed),
    act('engage', engage, letItBe),
    act('running', running),
    all(when(quietly), first(act('patch up', patchUp), act('sleep', sleep))),
    act('look up', lookUp),
    act('wall', wall),
    act('called', called),
    act('crate', crate),
    act('loot', loot),
    cooldown('lurkCd', act('lurk', lurk)),
    act('roam', roam));
  function think(c, t) { sense(bb, c, t); HK.Brain.run(tree, bb); }
  function travel(c, gx, gz, dt, run) {
    const ai = c.ai, inp = c.inp, dx = gx - c.pos.x, dz = gz - c.pos.z, d = Math.hypot(dx, dz);
    let yaw = Math.atan2(dx, dz);
    if (ai.sideT > 0) ai.sideT -= dt;
    if (ai.avoidT > 0) { ai.avoidT -= dt; yaw += ai.avoidDir; }
    else if ((ai.probe++) % 5 === 0 && d > 1.5) {
      const fx = Math.sin(yaw), fz = Math.cos(yaw);
      const hit = W.ray(c.pos.x, c.pos.y + 0.9, c.pos.z, fx, 0, fz, 2.4, 0.35, 0.4), solid = hit < 2.4 && W.rayKind !== 'ground';
      const wet = W.waterDepth(c.pos.x + fx * 5, c.pos.z + fz * 5) > 0.7, steep = W.h(c.pos.x + fx * 2.2, c.pos.z + fz * 2.2) - c.pos.y > 1.7;
      // something the arena has let loose lies ahead (and I am not already in it): go round, like round a pond
      const tn = HK.Match.time(), hot = !ai.hzIn && !solid && !wet && !!HK.Arena.unsafe(c.pos.x + fx * 9, c.pos.z + fz * 9, tn, 3);
      if (solid || wet || steep || hot) {
        let side;
        if (ai.sideT > 0) side = ai.side;                 // keep going round the same way
        else if (solid && W.rayRef) side = -(Math.sign((W.rayRef.x - c.pos.x) * fz - (W.rayRef.z - c.pos.z) * fx) || 1);
        else if (hot) side = HK.Arena.unsafe(c.pos.x + Math.sin(yaw + 1.2) * 10, c.pos.z + Math.cos(yaw + 1.2) * 10, tn, 3) ? -1 : 1;
        else {
          // water or a steep bank: take whichever side is drier (or flatter) a few metres on
          const l = W.h(c.pos.x + Math.sin(yaw + 1.1) * 6, c.pos.z + Math.cos(yaw + 1.1) * 6), r = W.h(c.pos.x + Math.sin(yaw - 1.1) * 6, c.pos.z + Math.cos(yaw - 1.1) * 6);
          side = wet ? (l > r ? 1 : -1) : (l < r ? 1 : -1);
        }
        ai.side = side; ai.sideT = 5;
        ai.avoidDir = side * (solid ? 0.95 : 1.25); ai.avoidT = solid ? 0.45 : 1.1;
      }
    }
    inp.yaw = yaw; inp.pitch = 0; inp.mz = 1;
    if (run) { if (c.stamina > 55) ai.run = true; else if (c.stamina < 18) ai.run = false; inp.sprint = ai.run; }
    ai.stuckT += dt;
    if (ai.stuckT > 1) {
      if (Math.hypot(c.pos.x - ai.lastX, c.pos.z - ai.lastZ) < 0.45) { inp.jump = true; ai.avoidDir = (Math.random() < 0.5 ? 1 : -1) * 1.5; ai.avoidT = 0.9; }
      ai.lastX = c.pos.x; ai.lastZ = c.pos.z; ai.stuckT = 0;
    }
    return d;
  }
  // The bow: lead the target, allow for the drop, draw, hold and loose. Flight time is worked out along the real line to
  // the target, so it serves a shot down from a tree as well as one across open ground.
  function loose(c, o, dt) {
    const ai = c.ai, inp = c.inp, ty = o.isAnimal ? o.J.sh.y : o.J.chest.y;
    const d = Math.hypot(o.pos.x - c.pos.x, o.pos.z - c.pos.z), tf = Math.hypot(d, ty - c.J.chest.y) / (T.ARROW_V1 * 0.97), vel = o.vel || _b.set(0, 0, 0);
    const err = (1 - ai.skill) * 0.035 * d;
    if (ai.drawT < 0) { ai.ex = (Math.random() - 0.5) * err; ai.ey = (Math.random() - 0.5) * err; }
    ai.aim.set(o.pos.x + vel.x * tf + ai.ex, ty + 0.5 * T.ARROW_GRAVITY * tf * tf + ai.ey, o.pos.z + vel.z * tf + ai.ex);
    c.aimPoint = ai.aim;
    inp.yaw = Math.atan2(ai.aim.x - c.pos.x, ai.aim.z - c.pos.z); inp.pitch = Math.atan2(ai.aim.y - c.J.chest.y - 0.17, d);
    inp.block = true;       // (aims down the arrow)
    ai.shootCd -= dt;
    if (ai.drawT < 0 && ai.shootCd <= 0 && c.act.type === 'idle' && c.stamina > 20) ai.drawT = 0.75 + Math.random() * 0.4;
    if (ai.drawT >= 0) { ai.drawT -= dt; inp.attackHeld = ai.drawT > 0; if (ai.drawT <= 0) { ai.drawT = -1; ai.shootCd = 0.5 + Math.random() * 1.2; } }
  }
  function fight(c, dt) {
    const ai = c.ai, o = ai.target, inp = c.inp;
    if (!o || !o.alive) { ai.state = 'roam'; ai.hasGoal = false; return; }
    const dx = o.pos.x - c.pos.x, dz = o.pos.z - c.pos.z, d = Math.hypot(dx, dz);
    const ty = o.isAnimal ? o.J.sh.y : o.J.chest.y;
    inp.yaw = Math.atan2(dx, dz); inp.pitch = Math.atan2(ty - c.J.chest.y, Math.max(0.6, d));
    c.aimPoint = null;
    let cls = Rig.clsOf(c.item);
    // ---- archery ----
    if (cls === 'bow') {
      const high = o.isChar && !!perchOf(o);
      if (c.arrowsN > 0 && (d > 6.5 || high)) {
        loose(c, o, dt);
        if (high) { inp.mz = d < 5 ? -1 : 0; inp.mx = ai.strafe * 0.4; }      // (moving round for a clear line past the trunk)
        else if (d > 45) { inp.mz = 1; } else inp.mx = ai.strafe * 0.35;
        ai.strafeT -= dt; if (ai.strafeT <= 0) { ai.strafe = -ai.strafe; ai.strafeT = 1 + Math.random() * 2; }
        return;
      }
      const ms = meleeSlot(c);
      if (c.act.type === 'idle' && ms >= 0) { c.select(ms); cls = Rig.clsOf(c.item); }
    }
    // ---- throwing: a knife, axe or spear at someone out of reach, when there is another weapon to fall back on ----
    if (c.act.type === 'throw') {
      const sp = c.item === 'spear' ? 22 : c.item === 'knife' ? 20 : 17, tf = d / sp, vel = o.vel || _b.set(0, 0, 0), err = (1 - ai.skill) * 0.04 * d;
      if (ai.thErr == null) ai.thErr = (Math.random() - 0.5) * err;
      ai.aim.set(o.pos.x + vel.x * tf + ai.thErr, ty + Math.max(0, 0.5 * THROW_G * tf * tf - 1.2 * tf), o.pos.z + vel.z * tf - ai.thErr);
      c.aimPoint = ai.aim;
      return;
    }
    ai.thErr = null;
    if (!c.item && c.act.type === 'idle') { const ms = meleeSlot(c); if (ms >= 0) { c.select(ms); cls = Rig.clsOf(c.item); } }
    ai.throwCd = (ai.throwCd == null ? 2 : ai.throwCd) - dt;
    if (o.isChar && (cls === 'knife' || cls === 'spear' || cls === 'axe') && d > 4.5 && d < 13 && c.act.type === 'idle' && c.stamina > 30 && ai.throwCd <= 0) {
      ai.throwCd = 1.5 + Math.random() * 2.5;
      let spare = false;
      for (let i = 0; i < 4; i++) { const s = c.belt[i]; if (i !== c.sel && s && s.type !== 'bow' && HK.ITEMS[s.type] && HK.ITEMS[s.type].kind === 'weapon') spare = true; }
      if ((spare || o.hp < 30) && Math.random() < (0.2 + 0.45 * ai.skill) * (1 - 0.6 * (o.ai ? 0 : AI.gentle(c))) && W.clear(c.eye, o.eye, 0)) { inp.throwIt = true; return; }
    }
    const reach = REACH[cls] || 0.8, oa = o.act;
    // ---- defence: see a swing coming, and decide once per swing what to do about it ----
    if (o.isChar && oa.type === 'attack' && oa.t < oa.w + oa.r && d < (REACH[Rig.clsOf(o.item)] || 1) + 1 && ai.seenSeq !== oa.seq &&
      Math.abs(HK.angDiff(Math.atan2(-dx, -dz), o.yaw)) < 0.9) {
      ai.seenSeq = oa.seq;
      const committed = c.act.type === 'attack' && c.act.t > c.act.w * 0.85;
      const roll = Math.random(), pBlock = (0.22 + 0.62 * ai.skill) * (1 - 0.35 * AI.gentle(c));
      if (!committed && roll < pBlock) {
        const hitIn = Math.max(0, oa.w + oa.r * 0.5 - oa.t);
        const parry = Math.random() < 0.12 + 0.5 * ai.skill;
        const lead = parry ? 0.05 + Math.random() * 0.14 : 0.3 + Math.random() * 0.3, react = 0.09 + (1 - ai.skill) * 0.2;
        ai.guardAt = ai.clock + Math.max(react, hitIn - lead);
        ai.guardUntil = ai.clock + hitIn + 0.22 + Math.random() * 0.25;
      } else if (!committed && roll < pBlock + 0.22) ai.backT = 0.42;
    }
    if (o.isAnimal && o.biteK > 0.2 && d < 2.4 && ai.seenSeq !== 'b' + o.biteSeq) {
      ai.seenSeq = 'b' + o.biteSeq;
      if (Math.random() < 0.3 + 0.5 * ai.skill) { ai.guardAt = ai.clock + 0.05; ai.guardUntil = ai.clock + 0.55; }
    }
    // just thrown back (blades met, or my blow was blocked): don't swing straight back in on the same beat as them. Read
    // it (guard up for their next one, which a sharp eye turns into a parry) or hold off a moment.
    if (c.act.type === 'recoil' && ai.recoilSeq !== c.act.seq) {
      ai.recoilSeq = c.act.seq;
      const left = Math.max(0, (c.act.dur || 0.3) - c.act.t);
      if (o.isChar && Math.random() < 0.3 + 0.45 * ai.skill) { ai.guardAt = ai.clock + left; ai.guardUntil = ai.guardAt + 0.3 + Math.random() * 0.4; }
      else ai.atkCd = Math.max(ai.atkCd, left + 0.15 + Math.random() * 0.75);
    }
    if (ai.clock >= ai.guardAt && ai.clock < ai.guardUntil) inp.block = true;
    // ---- spacing ----
    const ideal = reach * 0.82;
    ai.strafeT -= dt;
    if (ai.strafeT <= 0) { if (Math.random() < 0.6) ai.strafe = -ai.strafe; ai.strafeT = 0.7 + Math.random() * 1.5; }
    if (ai.backT > 0) { ai.backT -= dt; inp.mz = -1; inp.mx = ai.strafe * 0.4; }
    else if (d > 6 && !perchOf(c)) { travel(c, o.pos.x, o.pos.z, dt, false); inp.sprint = d > 8 && c.stamina > 35; }      // (round whatever is in the way)
    else if (d > ideal + 0.45) { inp.mz = 1; inp.sprint = d > 8 && c.stamina > 35; }
    else if (d < ideal * 0.5) inp.mz = -0.8;
    else { inp.mx = ai.strafe * 0.85; inp.mz = d > ideal ? 0.5 : -0.15; }
    // winded (once a swing of mine is done): no swinging until the breath is back, to a level picked afresh each time so
    // two tired fighters don't step back in on the same beat. Against someone who can still swing: backing away behind
    // the guard. Against someone as tired as me: just out of their reach, guard down, which gets the breath back sooner
    // (it still goes up when a blow comes, above). And someone winded in front of me is there for the taking.
    const oReach = o.isChar ? (REACH[Rig.clsOf(o.item)] || 0.8) : 1.4;
    if (!ai.breath && c.stamina < 12 && c.act.type !== 'attack') { ai.breath = true; ai.breathTo = 22 + Math.random() * 22; }
    if (ai.breath && c.stamina >= Math.min(ai.breathTo, c.maxStamina() - 4)) ai.breath = false;
    const ez = o.isChar && !o.ai ? AI.gentle(c) : 0, oWinded = o.isChar && o.stamina < 12 && ez < 0.3;
    if (ez > 0.3 && o.stamina < 14 && !(ai.clock < ai.easeCd)) { ai.easeTo = ai.clock + 1.2 + 1.3 * ez; ai.easeCd = ai.easeTo + 3; }      // (gentle: see AI.gentle)
    if (ai.breath) {
      inp.sprint = false;
      if (!oWinded || oa.type === 'attack') { inp.mz = -1; inp.mx = 0; if (d < 3.2) inp.block = true; }
      else { inp.mz = d < Math.max(oReach + 1.3, 3.3) ? -1 : 0; inp.mx = ai.strafe * 0.5; }      // (room enough for someone empty-handed to take the chance and run)
    }
    else if (oWinded && c.stamina > 24 && d > ideal) { inp.mz = 1; inp.mx = 0; ai.backT = 0; if (ai.atkCd > 0.15) ai.atkCd = 0.15; }
    // ---- attack ----
    ai.atkCd -= dt;
    const open = o.isChar && (oa.type === 'recoil' || oa.type === 'stagger' || oa.type === 'flinch' || (oa.type === 'attack' && oa.t > oa.w + oa.r));
    if (!inp.block && !ai.breath && AI.waits(c, o) < 0.2 && !(ez > 0.3 && ai.clock < ai.easeTo) && d < reach + 0.3 && c.stamina > 18 && (ai.atkCd <= 0 || (open && ai.atkCd < 0.5 && !(ez > 0 && ai.atkCd > 0.5 * (1 - ez))))) {
      if (c.act.type === 'idle' || c.act.type === 'attack') {
        const guarded = o.isChar && oa.type === 'guard';
        if ((guarded && Math.random() < 0.4) || (open && Math.random() < 0.3)) inp.heavy = true; else inp.attack = true;
        ai.atkCd = (0.25 + Math.random() * 0.95) * (1.55 - ai.skill * 0.75) * (1 + 0.65 * ez);
      }
    }
  }
  // facing them, a step back at a time, as long as the way behind is dry, open, level and inside the ring; true if so
  function backAway(c, t) {
    const ai = c.ai, zn = HK.Match.zone;
    if ((ai.probe++) % 5 === 0) {
      const fx = -Math.sin(c.yaw), fz = -Math.cos(c.yaw), x = c.pos.x + fx * 2.5, z = c.pos.z + fz * 2.5, up = W.h(x, z) - c.pos.y;
      ai.backOk = !(W.ray(c.pos.x, c.pos.y + 0.9, c.pos.z, fx, 0, fz, 2.4, 0.35, 0.4) < 2.4 && W.rayKind !== 'ground') && W.waterDepth(x, z) < 0.5 && Math.abs(up) < 1.7 &&
        !(zn && Math.hypot(x - zn.x, z - zn.z) > zn.r - 5) && !HK.Arena.unsafe(x, z, t, 3);
    }
    if (ai.backOk) c.inp.mz = -1;
    return ai.backOk;
  }
  AI.botStep = function (c, dt, t) {
    const ai = c.ai, inp = c.inp, M = HK.Match;
    ai.clock += dt;
    inp.jump = inp.attack = inp.heavy = inp.use = inp.drop = inp.throwIt = inp.sleep = inp.eat = false;
    inp.block = false; inp.sprint = false; inp.crouch = false; inp.mx = 0; inp.mz = 0; inp.attackHeld = false;
    if (c.frozen) return;
    // the match is over: the winner stands where they are and celebrates (rig.js's WIN), woken first if asleep
    if (M.phase === 'end') { if (c.sleeping) c.wake(); return; }
    if (c.sleeping) {
      ai.napT -= dt;
      let near = false;
      for (const o of M.chars) if (o !== c && o.alive && dist2(c, o) < Math.max(2.2, earshot(o))) near = true;      // woken by what they hear (or someone right beside them)
      const zn = M.zone;
      const wallSoon = zn && (c.inFog || ((zn.shrinking || zn.nextIn < 50) && Math.hypot(c.pos.x - zn.nx, c.pos.z - zn.nz) > zn.nr - 10));
      if (ai.napT <= 0 || near || c.rest >= 96 || wallSoon || HK.Arena.unsafe(c.pos.x, c.pos.z, t, 7)) c.wake();
      return;
    }
    ai.think -= dt;
    if (ai.think <= 0) { ai.think = 0.2 + Math.random() * 0.12; think(c, t); }
    if (ai.state !== 'fight' && ai.state !== 'perch') { c.aimPoint = null; ai.drawT = -1; }
    // out of their depth: make for the nearest bank before anything else
    if (c.swimming) {
      let bp = null, bd = 1e9;
      for (const pd of W.ponds) { const d = Math.hypot(c.pos.x - pd.x, c.pos.z - pd.z); if (d < bd) { bd = d; bp = pd; } }
      if (bp) { const l = bd || 1; travel(c, c.pos.x + (c.pos.x - bp.x) / l * 12, c.pos.z + (c.pos.z - bp.z) / l * 12, dt, false); return; }
    }
    // up a tree: to the trunk and climb; on the perch, watch what waits below; then to the trunk and down
    if (ai.state === 'tree' || ai.state === 'perch' || ai.state === 'down') {
      const tr = ai.tree;
      if (!tr) { ai.state = 'roam'; return; }
      if (ai.state === 'tree') {
        if (c.climb) inp.mz = 1;
        else if (c.onPlat && Math.abs(c.pos.y - tr.perchY) < 0.35) { ai.state = 'perch'; ai.perchAt = ai.calmAt = t; }
        else if (travel(c, tr.x, tr.z, dt, true) < tr.r + 0.9) { const tg = c.climbTarget(); if (tg) c.startClimb(tg); }
      } else if (ai.state === 'perch') {
        if (!c.onPlat && !c.climb) { ai.state = 'roam'; ai.hasGoal = false; ai.tree = null; return; }      // fell, or was knocked off
        let o = null, od = 1e9;
        for (const a of M.animals) if (a.alive && a.ai && a.ai.target === c && a.kind !== 'deer') { const d = dist2(c, a); if (d < od) { od = d; o = a; } }
        const ch = ai.target;
        if (ch && ch.isChar && ch.alive && dist2(c, ch) < Math.min(od, 30)) { o = ch; od = dist2(c, ch); }
        let shot = false;
        if (o && !c.sleeping) {
          inp.yaw = Math.atan2(o.pos.x - c.pos.x, o.pos.z - c.pos.z);
          // with a bow: anything not right underneath the branches, in plain sight
          const bow = c.arrowsN > 0 && od > 2.4 && od < 40 ? c.belt.findIndex(s => s && s.type === 'bow') : -1;
          if (bow >= 0) {
            if (c.sel !== bow) { if (c.act.type === 'idle') c.select(bow); }
            else if (W.clear(c.eye, _a.set(o.pos.x, o.isAnimal ? o.J.sh.y : o.J.chest.y, o.pos.z), 0.05)) { loose(c, o, dt); shot = true; }
          }
        }
        if (!shot) { c.aimPoint = null; ai.drawT = -1; }
      } else if (c.climb) inp.mz = -1;
      else if (!c.onPlat || Math.abs(c.pos.y - tr.perchY) > 0.35) { if (c.grounded) { ai.state = 'roam'; ai.hasGoal = false; ai.tree = null; } }
      else { const tg = c.climbTarget(); if (tg) c.startClimb(tg); else travel(c, tr.x, tr.z, dt, false); }
      return;
    }
    if (ai.state === 'fight') {
      fight(c, dt);
      // on the branches: round the trunk toward whoever is up here too (not into the bark), and never off the edge
      // (bots come down by climbing)
      const tt = perchOf(c);
      if (tt) {
        const o = ai.target, sy = Math.sin(c.yaw), cy = Math.cos(c.yaw);
        if (o && onTree(o, tt)) {
          // keep about a blade's length round the trunk from them: far enough to swing, close enough that the trunk is
          // not in the way. And blows that come down or straight in (the heavy ones), not across: a sideways cut only
          // finds the bark.
          const ab = Math.atan2(c.pos.z - tt.z, c.pos.x - tt.x), da = HK.angDiff(Math.atan2(o.pos.z - tt.z, o.pos.x - tt.x), ab), ad = Math.abs(da);
          const hi = clamp((REACH[Rig.clsOf(c.item)] || 0.8) * 1.05, 1, 1.7), sg = ad > hi ? Math.sign(da) : ad < 0.75 ? (-Math.sign(da) || 1) : 0;
          if (sg) { const wx = -Math.sin(ab) * sg, wz = Math.cos(ab) * sg; inp.mz = wx * sy + wz * cy; inp.mx = -wx * cy + wz * sy; }
          else { inp.mx = 0; inp.mz = 0; }
          if (inp.attack) { inp.attack = false; inp.heavy = true; }
        }
        const vx = sy * inp.mz - cy * inp.mx, vz = cy * inp.mz + sy * inp.mx;
        if (Math.hypot(c.pos.x + vx * 0.3 - tt.x, c.pos.z + vz * 0.3 - tt.z) > tt.perchR - 0.15) { inp.mx = 0; inp.mz = 0; }
        inp.jump = false; inp.sprint = false;
      }
    }
    else if (ai.state === 'hide') {
      const b = ai.bush;
      if (!b) { ai.state = 'roam'; return; }
      const d = Math.hypot(b.x - c.pos.x, b.z - c.pos.z);
      if (d > 0.35) travel(c, b.x, b.z, dt, d > 6);
      if (d < 2.6) { inp.crouch = true; inp.sprint = false; }
      if (d <= 0.35) { inp.mz = 0; const o = ai.target; if (o) inp.yaw = Math.atan2(o.pos.x - c.pos.x, o.pos.z - c.pos.z); }
    }
    else if (ai.state === 'flee') {
      ai.fleeT -= dt;
      // (out of sight: on, away from where they were last)
      const o = ai.target, fx = o ? o.pos.x : ai.knewX, fz = o ? o.pos.z : ai.knewZ, fd = Math.hypot(c.pos.x - fx, c.pos.z - fz);
      if (!(o ? o.alive : ai.blind) || ai.fleeT <= 0 || fd > 45) {
        // (got away: that is losing them too. If they are in plain view after all, sense() takes it back)
        if (o ? o.alive && o.isChar : ai.blind) { if (o) ai.lostId = o.id; ai.lostUntil = HK.Match.time() + MIND.FORGET; }
        ai.state = 'roam'; ai.hasGoal = false;
      }
      else if (o && fd < 2.4) ai.state = 'fight';
      else {
        let ax = c.pos.x - fx, az = c.pos.z - fz;
        const l = Math.hypot(ax, az) || 1, zn = M.zone;
        ax /= l; az /= l;
        // away from them, but bending back inside the wall rather than out into the fog
        if (zn && Math.hypot(c.pos.x + ax * 22 - zn.x, c.pos.z + az * 22 - zn.z) > zn.r - 12) { const cl = Math.hypot(zn.x - c.pos.x, zn.z - c.pos.z) || 1; ax += (zn.x - c.pos.x) / cl * 1.6; az += (zn.z - c.pos.z) / cl * 1.6; }
        travel(c, c.pos.x + ax * 20, c.pos.z + az * 20, dt, true);
      }
    } else if (ai.state === 'patch') {
      // winding a bandage on in sight of them: eyes on them, backing off if they are near or on their way
      const o = ai.target, x = o ? o.pos.x : ai.knewX, z = o ? o.pos.z : ai.knewZ, dx = c.pos.x - x, dz = c.pos.z - z, d = Math.hypot(dx, dz);
      inp.yaw = Math.atan2(-dx, -dz);
      if (!((d < MIND.PATCH_BACK || (o && o.vel && dx * o.vel.x + dz * o.vel.z > d)) && backAway(c, t))) inp.crouch = true;
    } else if (ai.state === 'watch') {
      // two others at it: keep low and still, a dozen metres off or in a bush, and let them wear each other down
      const o = ai.target;
      if (!o) { ai.state = 'roam'; return; }
      const d = dist2(c, o), b = ai.watchBush, bd = b ? Math.hypot(b.x - c.pos.x, b.z - c.pos.z) : 0;
      if (b && (d < 7 || d > MIND.WATCH_BUSH[2] + 2)) ai.watchBush = null;      // (they have moved: no use any more)
      if (ai.watchBush && bd > 0.35) { travel(c, b.x, b.z, dt, false); inp.crouch = bd < 2.6; return; }
      if (!ai.watchBush && d > MIND.WATCH_AT[1]) { travel(c, o.pos.x, o.pos.z, dt, false); return; }
      inp.yaw = Math.atan2(o.pos.x - c.pos.x, o.pos.z - c.pos.z);
      if (ai.watchBush || d > MIND.WATCH_AT[0] || !backAway(c, t)) inp.crouch = true;
    } else if (ai.state === 'loot') {
      const it = ai.item;
      if (!it || !Items.get(it.id)) { ai.item = null; ai.state = 'roam'; }
      else {
        const d = travel(c, it.pos.x, it.pos.z, dt, t < 30 || c.hunger < 30);
        ai.pickT -= dt;
        if (d < 1.5 && ai.pickT <= 0) { ai.pickT = 0.4; M.tryPickup(c, it); }
      }
    } else if (ai.state === 'search' && !ai.hasGoal) {
      inp.yaw = ai.lookYaw + Math.sin((ai.clock - ai.lookAt) * 1.6) * 1.2;      // stood where they were last seen, looking to one side and then the other
    } else if (ai.hasGoal) {
      if (travel(c, ai.gx, ai.gz, dt, ai.state === 'zone' || ai.state === 'scatter' || (ai.state === 'drop' && !ai.wait)) < (ai.hzIn && ai.gNear || 2.5)) { ai.hasGoal = false; inp.mz = 0; if (ai.state === 'scatter') ai.state = 'roam'; else if (ai.state === 'search') ai.lookAt = ai.clock; }
    }
  };

  // ------------------------------------------------------------------ animals
  const KIND = {
    wolf: { hp: 46, walk: 1.7, run: 7.7, dmg: 9, turn: 5 },
    boar: { hp: 72, walk: 1.2, run: 9, dmg: 20, turn: 2.2 },
    deer: { hp: 32, walk: 1.3, run: 8.6, dmg: 0, turn: 5 },
    hound: { hp: 56, walk: 2.1, run: 8.2, dmg: 11, turn: 5.5 }        // the hunting pack (arena.js): a wolf that does not wait for dark
  };
  AI.makeAnimal = function (id, kind, x, z, owned) {
    const a = { id, kind, isAnimal: true, owned, alive: true, hp: KIND[kind].hp, pos: new THREE.Vector3(x, W.h(x, z), z), vel: new THREE.Vector3(), yaw: Math.random() * 6.283, name: kind,
      ai: { state: 'roam', t: Math.random() * 3, hx: x, hz: z, gx: x, gz: z, target: null, cd: 0, stun: 0, pack: 0, waitT: 0, chaseT: 0, dir: 0 }, biteSeq: 0, deadT: 0, speed: 0 };
    Rig.initAnimal(a);
    return a;
  };
  AI.spawnAnimals = function (seed) {
    const r = HK.rng(seed + 61), M = HK.Match;
    let n = 0;
    const spot = (minD, maxD) => {
      for (let k = 0; k < 40; k++) {
        const a = r() * 6.283, d = minD + r() * (maxD - minD), x = Math.cos(a) * d, z = Math.sin(a) * d;
        if (W.h(x, z) > 0.8 && W.h(x, z) < 30) return [x, z];
      }
      return [120, 120];
    };
    for (let p = 0; p < 4; p++) {
      const s = spot(120, 270), cnt = 2 + (r() < 0.5 ? 1 : 0);
      for (let i = 0; i < cnt; i++) { const a = AI.makeAnimal('w' + (n++), 'wolf', s[0] + r.range(-5, 5), s[1] + r.range(-5, 5), true); a.ai.pack = p + 1; a.ai.hx = s[0]; a.ai.hz = s[1]; M.animals.push(a); }
    }
    for (let i = 0; i < 5; i++) { const s = spot(90, 270); M.animals.push(AI.makeAnimal('b' + (n++), 'boar', s[0], s[1], true)); }
    for (let i = 0; i < 9; i++) { const s = spot(70, 280); M.animals.push(AI.makeAnimal('d' + (n++), 'deer', s[0], s[1], true)); }
  };
  function moveAnimal(a, yaw, speed, dt) {
    const k = KIND[a.kind];
    // don't wade into ponds
    const fx = Math.sin(yaw), fz = Math.cos(yaw);
    if (speed > 0 && W.waterDepth(a.pos.x + fx * 2.5, a.pos.z + fz * 2.5) > 0.35) yaw += 1.4;
    const dy = HK.angDiff(yaw, a.yaw), mt = k.turn * dt * (speed > 3 ? 1 : 1.6);
    a.yaw = HK.wrap(a.yaw + clamp(dy, -mt, mt));
    a.speed = HK.damp(a.speed, speed, 5, dt);
    const ox = a.pos.x, oz = a.pos.z;
    a.pos.x += Math.sin(a.yaw) * a.speed * dt; a.pos.z += Math.cos(a.yaw) * a.speed * dt;
    W.collide(a.pos, 0.3, a.pos.y, a.pos.y + 0.7);
    // animals don't walk through people
    for (const c of HK.Match.chars) {
      if (!c.alive || Math.abs(a.pos.y - c.pos.y) > 1.5) continue;
      const ex = a.pos.x - c.pos.x, ez = a.pos.z - c.pos.z, d2 = ex * ex + ez * ez, rr = a.kind === 'boar' ? 0.75 : 0.85;
      if (d2 < rr * rr && d2 > 1e-6) { const dd = Math.sqrt(d2); a.pos.x += ex / dd * (rr - dd); a.pos.z += ez / dd * (rr - dd); }
    }
    const d = Math.hypot(a.pos.x, a.pos.z);
    if (d > 292) { a.pos.x *= 292 / d; a.pos.z *= 292 / d; }
    a.pos.y = W.h(a.pos.x, a.pos.z);
    a.vel.set((a.pos.x - ox) / dt, 0, (a.pos.z - oz) / dt);
    const sp = a.speed;
    a.moveAmt = HK.damp(a.moveAmt, clamp(sp / 1.2, 0, 1), 10, dt);
    a.runAmt = HK.damp(a.runAmt, clamp((sp - 2.5) / 4, 0, 1), 8, dt);
    a.gait += sp * dt * (a.kind === 'boar' ? 5.5 : 3.6);
  }
  AI.animateGhostAnimal = function (a, sp, dt) {
    a.flashK = Math.max(0, (a.flashK || 0) - dt * 7);
    a.moveAmt = HK.damp(a.moveAmt, clamp(sp / 1.2, 0, 1), 10, dt);
    a.runAmt = HK.damp(a.runAmt, clamp((sp - 2.5) / 4, 0, 1), 8, dt);
    a.gait += sp * dt * (a.kind === 'boar' ? 5.5 : 3.6);
    a.lieK = HK.damp(a.lieK, a.alive ? 0 : 1, 5, dt);
  };
  const reachable = c => c.alive && c.present && !c.climb && c.pos.y - W.h(c.pos.x, c.pos.z) < 1.3;
  function nearestChar(a, range, needReach) {
    const M = HK.Match;
    let best = null, bd = range;
    for (const c of M.chars) {
      if (!c.alive || !c.present) continue;
      let d = dist2(a, c);
      if (c.crouch) d *= 1.7;
      if (c.concealed) d *= 1.35;           // a bush hides the shape, not the smell
      if (c.hp < 50) d *= 0.7;
      if (d < bd && (!needReach || reachable(c))) { bd = d; best = c; }
    }
    return best;
  }
  function wander(a, dt, speed) {
    const ai = a.ai;
    ai.t -= dt;
    if (ai.t <= 0 || Math.hypot(ai.gx - a.pos.x, ai.gz - a.pos.z) < 1.5) {
      ai.t = 4 + Math.random() * 7;
      const ang = Math.random() * 6.283, d = Math.random() * 28;
      ai.gx = ai.hx + Math.cos(ang) * d; ai.gz = ai.hz + Math.sin(ang) * d;
      ai.idle = Math.random() < 0.45 ? 2 + Math.random() * 4 : 0;
    }
    if (ai.idle > 0) { ai.idle -= dt; moveAnimal(a, a.yaw, 0, dt); a.headLow = HK.damp(a.headLow, a.kind === 'wolf' || a.kind === 'hound' ? 0 : 1, 3, dt); }
    else { moveAnimal(a, Math.atan2(ai.gx - a.pos.x, ai.gz - a.pos.z), speed, dt); a.headLow = HK.damp(a.headLow, 0, 3, dt); }
  }
  function bite(a, tg, dmg, heavy) {
    if (tg.isLocal && HK.Match.mode === 'solo' && HK.settings.bots === 'easy') dmg *= 0.7;      // Easy goes for the animals too
    a.biteSeq++;
    const cl = { aid: a.id, tid: tg.id, seq: 'b' + a.biteSeq, kind: 'bite', w: a.kind, dmg, heavy: heavy ? 1 : 0, part: 'torso', px: tg.J.chest.x, py: tg.J.chest.y - 0.2, pz: tg.J.chest.z,
      dx: Math.sin(a.yaw), dy: 0.2, dz: Math.cos(a.yaw), ax: a.pos.x, az: a.pos.z, th: HK.now(), cost: heavy ? 30 : 12 };
    C.claim(a, tg, cl);
    HK.emit('sfx', a.kind === 'boar' ? 'grunt' : 'snarl', a.pos.x, a.pos.y, a.pos.z);
  }
  AI.biteOutcome = function (a, out) { if (out === 'parry') a.ai.stun = 1.3; else if (out === 'block') a.ai.stun = 0.5; };
  AI.hurtAnimal = function (a, cl) {
    if (!a.alive) return;
    a.hp -= cl.dmg;
    const M = HK.Match, by = M.byId(cl.aid), ai = a.ai;
    ai.stun = Math.max(ai.stun, 0.22);
    if (a.hp <= 0) {
      a.alive = false; a.deadT = 0; a.hp = 0;
      const n = a.kind === 'boar' ? 3 : a.kind === 'deer' ? 2 : 1;
      M.dropItem({ type: 'meat', n, x: a.pos.x, y: a.pos.y + 0.5, z: a.pos.z, v: [(Math.random() - 0.5) * 2, 2, (Math.random() - 0.5) * 2] });
      if (by && by.isLocal) HK.emit('msg', HK.t('You killed a ' + a.kind + '.'));
      HK.emit('sfx', 'yelp', a.pos.x, a.pos.y, a.pos.z);
      return;
    }
    if (a.kind === 'deer') { ai.state = 'flee'; ai.t = 7; ai.target = by; }
    else if (a.kind === 'wolf' && a.hp < 16) { ai.state = 'flee'; ai.t = 9; ai.target = by; }
    else if (by && by.isChar) {
      ai.target = by; ai.state = a.kind === 'boar' ? 'alert' : 'chase'; ai.t = 0.4; ai.chaseT = 25; ai.runs = 0; ai.calm = 0;
      if (a.kind !== 'boar') for (const o of M.animals) if (o !== a && o.alive && o.ai.pack === ai.pack && o.ai.state === 'roam') { o.ai.target = by; o.ai.state = 'chase'; o.ai.chaseT = 22; }
    }
  };
  AI.animalStep = function (a, dt, t) {
    const ai = a.ai, k = KIND[a.kind], M = HK.Match;
    // a hound on the hunt behaves like a wolf for which it is always night: it sees further and does not back off
    const hunting = ai.hunt > 0 && t < ai.hunt, night = hunting ? 1 : HK.Sky.night;
    a.flashK = Math.max(0, (a.flashK || 0) - dt * 7);       // (a killing blow flashes too, and must fade like any other)
    if (!a.alive) { a.deadT += dt; a.lieK = HK.damp(a.lieK, 1, 5, dt); a.moveAmt = 0; if (a.deadT > 45) a.hidden = true; return; }
    a.biteK = Math.max(0, a.biteK - dt * 4);
    if (ai.stun > 0) { ai.stun -= dt; moveAnimal(a, a.yaw, 0, dt); return; }
    if (ai.cd > 0) ai.cd -= dt;
    const tg = ai.target;
    if (a.kind === 'deer') {
      if (ai.state === 'flee') {
        ai.t -= dt;
        const from = tg && tg.alive ? tg : nearestChar(a, 30);
        if (ai.t <= 0 || !from) { ai.state = 'roam'; ai.hx = a.pos.x; ai.hz = a.pos.z; ai.t = 0; }
        else moveAnimal(a, Math.atan2(a.pos.x - from.pos.x, a.pos.z - from.pos.z) + ai.dir, k.run, dt);
      } else {
        const c = nearestChar(a, 15);
        if (c) { ai.state = 'flee'; ai.t = 6; ai.target = c; ai.dir = (Math.random() - 0.5) * 0.8; }
        else wander(a, dt, k.walk);
      }
      return;
    }
    if (a.kind === 'boar') {
      if (ai.state === 'roam') {
        if (ai.calm > 0) ai.calm -= dt;
        const c = ai.calm > 0 ? null : nearestChar(a, 11, true);
        if (c) { ai.target = c; ai.runs = 0; ai.state = 'alert'; ai.t = 1; HK.emit('sfx', 'grunt', a.pos.x, a.pos.y, a.pos.z); }
        else wander(a, dt, ai.calm > 12 ? 3.6 : k.walk);
      } else if (ai.state === 'alert') {
        if (!tg || !tg.alive || dist2(a, tg) > 20 || !reachable(tg)) { ai.state = 'roam'; ai.target = null; return; }
        moveAnimal(a, Math.atan2(tg.pos.x - a.pos.x, tg.pos.z - a.pos.z), 0, dt);
        a.headLow = HK.damp(a.headLow, 1, 6, dt);
        ai.t -= dt;
        if (ai.t <= 0) { ai.state = 'charge'; ai.t = 2.3; ai.dir = Math.atan2(tg.pos.x - a.pos.x, tg.pos.z - a.pos.z); ai.hitDone = false; }
      } else if (ai.state === 'charge') {
        ai.t -= dt;
        // it can steer a little, not turn on the spot
        if (tg && tg.alive) ai.dir += clamp(HK.angDiff(Math.atan2(tg.pos.x - a.pos.x, tg.pos.z - a.pos.z), ai.dir), -0.7 * dt, 0.7 * dt);
        moveAnimal(a, ai.dir, k.run, dt);
        if (!ai.hitDone) for (const c of M.chars) {
          if (!reachable(c)) continue;
          const dx = c.pos.x - a.pos.x, dz = c.pos.z - a.pos.z, d = Math.hypot(dx, dz);
          if (d < 1.15 && Math.abs(HK.angDiff(Math.atan2(dx, dz), a.yaw)) < 1.1) { ai.hitDone = true; a.biteK = 1; bite(a, c, k.dmg, true); break; }
        }
        if (ai.t <= 0 || (ai.hitDone && ai.t < 1.6)) { ai.state = 'rest'; ai.t = 1.6; ai.runs = (ai.runs || 0) + 1; }
      } else if (ai.state === 'rest') {
        moveAnimal(a, a.yaw, 0, dt);
        ai.t -= dt;
        // two charges, and it has made its point: it goes off and leaves people be for a while. A blow brings it back (the
        // hurt above starts the count again), so whoever hunts one still has a fight
        if (ai.t <= 0 && ai.runs >= 2) { const w = tg ? Math.atan2(a.pos.x - tg.pos.x, a.pos.z - tg.pos.z) : a.yaw; ai.state = 'roam'; ai.target = null; ai.calm = 20; ai.hx = ai.gx = a.pos.x + Math.sin(w) * 28; ai.hz = ai.gz = a.pos.z + Math.cos(w) * 28; ai.idle = 0; ai.t = 9; }
        else if (ai.t <= 0) ai.state = tg && tg.alive && dist2(a, tg) < 16 && reachable(tg) ? 'alert' : 'roam', ai.t = 0.7;
      } else ai.state = 'roam';
      return;
    }
    // wolf (and hound)
    if (ai.state === 'roam') {
      const range = hunting ? 95 : (night > 0.5 ? 34 : 10);
      const c = nearestChar(a, range, true);
      if (c) {
        ai.target = c; ai.state = 'chase'; ai.chaseT = hunting ? 40 : night > 0.5 ? 30 : 11;
        HK.emit('sfx', 'howl', a.pos.x, a.pos.y, a.pos.z);
        for (const o of M.animals) if (o !== a && o.alive && o.kind === a.kind && o.ai.pack === ai.pack && o.ai.state === 'roam' && dist2(a, o) < 45) { o.ai.target = c; o.ai.state = 'chase'; o.ai.chaseT = ai.chaseT; }
      } else wander(a, dt, hunting ? 3.4 : k.walk);
    } else if (ai.state === 'chase') {
      ai.chaseT -= dt;
      if (!tg || !tg.alive || ai.chaseT <= 0 || dist2(a, tg) > (hunting ? 130 : 70)) { ai.state = 'roam'; ai.target = null; ai.hx = a.pos.x; ai.hz = a.pos.z; return; }
      const dx = tg.pos.x - a.pos.x, dz = tg.pos.z - a.pos.z, d = Math.hypot(dx, dz), yaw = Math.atan2(dx, dz);
      if (!reachable(tg)) {
        // up a tree or out in deep water: circle underneath for a while, then lose interest
        ai.waitT += dt;
        const ca = yaw + 1.35;
        moveAnimal(a, d > 5 ? yaw : ca, d > 5 ? 3 : 1.6, dt);
        if (ai.waitT > (hunting ? 7 : 16)) { ai.state = 'roam'; ai.target = null; ai.waitT = 0; ai.hx = a.pos.x + Math.sin(a.yaw) * 30; ai.hz = a.pos.z + Math.cos(a.yaw) * 30; }
        return;
      }
      ai.waitT = 0;
      if (d < 1.55 && ai.cd <= 0 && Math.abs(HK.angDiff(yaw, a.yaw)) < 0.7) { ai.state = 'bite'; ai.t = 0.36; }
      else if (ai.cd > 0 && d < 3.5) {
        // just bit: circle out before coming back in
        moveAnimal(a, yaw + (a.biteSeq % 2 ? 1.9 : -1.9), 4.2, dt);
      } else moveAnimal(a, yaw, d > 2.2 ? k.run : d > 1.3 ? 3 : 0, dt);
    } else if (ai.state === 'bite') {
      ai.t -= dt;
      a.biteK = Math.min(1, a.biteK + dt * 9);
      if (tg && tg.alive) moveAnimal(a, Math.atan2(tg.pos.x - a.pos.x, tg.pos.z - a.pos.z), 3.2, dt);
      if (ai.t <= 0) {
        ai.state = 'chase'; ai.cd = 1.3 + Math.random() * 0.8;
        if (night < 0.5 && Math.random() < 0.3) { ai.state = 'flee'; ai.t = 4; }
        if (tg && tg.alive && reachable(tg)) {
          const dx = tg.pos.x - a.pos.x, dz = tg.pos.z - a.pos.z;
          if (Math.hypot(dx, dz) < 1.85 && Math.abs(HK.angDiff(Math.atan2(dx, dz), a.yaw)) < 0.9) bite(a, tg, k.dmg, false);
        }
      }
    } else if (ai.state === 'flee') {
      ai.t -= dt;
      const from = tg && tg.alive ? tg : nearestChar(a, 40);
      if (ai.t <= 0 || !from) { ai.state = 'roam'; ai.target = null; ai.hx = a.pos.x; ai.hz = a.pos.z; }
      else moveAnimal(a, Math.atan2(a.pos.x - from.pos.x, a.pos.z - from.pos.z), k.run, dt);
    }
  };
})();
