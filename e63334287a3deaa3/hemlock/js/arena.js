/*
 * Starving Trials: the arena itself turns on the contenders. Every minute or so something is let loose over part of the
 * forest: a stormfront whose lightning walks across the ground, scalding vents, a wildfire, a flock of crows, a
 * hunting pack, a gale that brings trees down, or a stampede. Each one is announced a few seconds ahead, marked on the
 * map, and can kill.
 *
 * How everyone online sees the same thing: WHEN each event happens and WHAT it is come from the match seed, so every
 * browser already agrees on those. WHERE it lands is picked by the host as it is announced (near a contender, so it
 * always matters to somebody) and travels in the match state (ms.az, see net.js). From then on an event is plain
 * arithmetic on (kind, place, time, seed): each browser works out the same bolts, vents, flames and birds for itself,
 * and each one hurts only the characters it simulates, exactly like the fog wall. Two things cannot be worked out
 * ahead, because they depend on where somebody is standing: a bolt that picks a contender out, and a vent that opens
 * under one. The browser that simulates that contender decides those and tells the others (event 'zp', see mark()).
 * The hunting pack is the other exception: its hounds are ordinary animals run by the host.
 *
 * Test with ?arena=storm (or vents, fire, flock, pack, gale, herd) to get only that kind, ?arenaT=20 for the first one 20 seconds
 * in, ?arena=off for none, or call HK.Arena.force(kind, x, z, delay) from the console.
 */
(function () {
  'use strict';
  const HK = window.HK, W = HK.World, clamp = HK.clamp, lerp = HK.lerp, smooth = HK.smooth, col = HK.col, hash = HK.hash;
  const A = HK.Arena = { events: [], dark: 0, flash: 0, eye: new THREE.Vector3() };      // (eye: where the camera is, A.draw)
  const events = A.events, KIND = {}, TAU = Math.PI * 2;
  const TAIL = 30;                // seconds an event lingers after it ends (smoke, embers, birds leaving)
  const BAND = 7.5;               // metres of ground alight behind the front of a wildfire
  const TELE = 1.15;              // seconds of warning on the ground before a bolt lands
  const TELE_AIM = 1.5;           // ... and before one that has picked somebody out

  // name, seconds of warning, seconds it lasts, widest radius (m), colour on the map, the feed line, the tip
  const DEF = A.DEF = {
    storm: { name: 'Stormfront', warn: 14, dur: 46, r: 52, map: '#7fa8e6', said: 'A stormfront is gathering', tip: 'Lightning is coming. Keep away from trees and out of the water.' },
    vents: { name: 'Scalding vents', warn: 12, dur: 48, r: 44, map: '#f0f3f4', said: 'The ground is splitting open', tip: 'Vents hiss before they blow. Do not stand on one.' },
    fire: { name: 'Wildfire', warn: 12, dur: 40, r: 52, map: '#ff8a3c', said: 'A wildfire has broken out', tip: 'Outrun the flames, or get into water.' },
    flock: { name: 'Carrion flock', warn: 12, dur: 40, r: 48, map: '#c7b6e6', said: 'Crows are massing', tip: 'Crows mob anyone out in the open. Get under a tree.' },
    pack: { name: 'Hunting pack', warn: 10, dur: 60, r: 30, map: '#e0584a', said: 'A hunting pack is on the move', tip: 'Hounds cannot climb. Get up a tree, or stand and fight.' },
    gale: { name: 'Gale', warn: 12, dur: 44, r: 50, map: '#c3dc86', said: 'A gale is rising', tip: 'Trees are coming down. Get out from under them, into the open.' },
    herd: { name: 'Stampede', warn: 12, dur: 44, r: 50, map: '#d9a066', said: 'The ground is shaking', tip: 'A herd is stampeding through. Get out of its lane, up a tree, or right behind a big rock.' },
    flood: { name: 'Flash flood', warn: 14, dur: 52, r: 46, map: '#46b4d8', said: 'A pond is overflowing', tip: 'The water is rising and a whirlpool is opening. Get to high ground, or up a tree, and stay out of the water.' },
    // not a danger: a crate of good gear drifting down under a canopy (the warning is the time it takes to come down,
    // and "dur" how long its smoke goes on marking the place). Only where it lands can hurt.
    drop: { name: 'Supply crate', warn: 26, dur: 70, r: 6, map: '#ffd36b', said: 'A supply crate is coming down', tip: 'Good gear is falling from the sky. Others will be heading for it too.', gift: true }
  };
  const SECT = ['south', 'south-east', 'east', 'north-east', 'north', 'north-west', 'west', 'south-west'];
  // a compass word for a heading (0 faces south, like the compass on the HUD)
  A.dirName = a => SECT[((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8];
  function whereText(x, z) {
    if (Math.hypot(x, z) < 50) return HK.t('around the Stone Ring');
    for (const l of (W.landmarks || [])) if (Math.hypot(l.x - x, l.z - z) < 62) return HK.t('by the ' + l.name.replace(/^The /, ''));
    return HK.t('in the {dir} of the forest', { dir: HK.t(A.dirName(Math.atan2(x, z))) });
  }

  // ------------------------------------------------------------------ the schedule
  A.clear = function () {
    for (const e of events) {
      if (e.falls) for (const f of e.falls) f.tr.galeF = null;
      if (e.col) { W.dropProp(e.col); e.col = null; }
      dropUnmesh(e);
    }
    events.length = 0; A.dark = 0; A.rainFar = 0; A.flash = 0; bolts.length = 0; scorch.length = 0; scorchI = 0; burnSlot = 0;
    W.clearBurn(); W.standTrees(); W.galeU.uGale.value.w = 0; A.gale = 0; A.herd = 0; if (A.herdDraw) A.herdDraw.n = 0;
    for (const m of [puffMesh, decMesh, birdIM, rain, curtain, lid, boltMesh, floodMesh]) if (m) m.visible = false;
    W.flood = null; A.floodNear = 0;
  };
  A.reset = function (seed, early) {
    A.clear();
    const only = HK.params.get('arena');
    if (only === 'off') return;
    const r = HK.rng(seed + 211), kinds = Object.keys(DEF).filter(k => !DEF[k].gift);
    let bag = [], last = '', t = HK.params.has('arenaT') ? +HK.params.get('arenaT') : 72 + r() * 22;
    for (let i = 0; only !== 'drop' && t + 70 < 760; i++) {
      if (!bag.length) {
        // every kind once, in a new order, before any kind comes round again (and never the same one twice running)
        bag = kinds.slice();
        for (let k = bag.length - 1; k > 0; k--) { const j = Math.floor(r() * (k + 1)), x = bag[k]; bag[k] = bag[j]; bag[j] = x; }
        if (bag[bag.length - 1] === last) bag.unshift(bag.pop());
      }
      let kind = bag.pop();
      last = kind;
      if (DEF[only]) kind = only;
      const d = DEF[kind], sd = (r() * 1e9) | 0, gap = 16 + r() * 26;
      events.push({ i, kind, ta: t, ts: t + d.warn, te: t + d.warn + d.dur, seed: sd, placed: false, done: false, x: 0, y: 0, z: 0, r: 0 });
      t += d.warn + d.dur + gap;
    }
    // supply crates: three, at about 3½, 6½ and 10 minutes as the fog closes in, each landing inside the ring it is
    // closing to (their own random numbers, so the dangers above come out the same as before there were crates)
    const rd = HK.rng(seed + 223), dw = DEF.drop, first = HK.params.has('dropT') ? +HK.params.get('dropT') : 0;
    [first || 196 + rd() * 30, first ? first + 120 : 392 + rd() * 30, 596 + rd() * 26].forEach(ta => {
      if (ta + dw.warn > 700) return;
      events.push({ i: events.length, kind: 'drop', ta, ts: ta + dw.warn, te: ta + dw.warn + dw.dur, seed: (rd() * 1e9) | 0, placed: false, done: false, x: 0, y: 0, z: 0, r: 0 });
    });
    // and one early, a short run from somebody (chooseDrop): after the scramble everyone has walked their own way, and for a
    // minute or more there was nobody to meet and nowhere to go. (Last in the list, and only when the host's page knows of it,
    // so on every page the others keep their numbers.)
    if (early && !first && only !== 'drop') { const ta = 27 + HK.rng(seed + 227)() * 6; events.push({ i: events.length, kind: 'drop', early: true, ta, ts: ta + dw.warn, te: ta + dw.warn + dw.dur, seed: (rd() * 1e9) | 0, placed: false, done: false, x: 0, y: 0, z: 0, r: 0 }); }
  };
  function place(e, x, z, r) {
    e.placed = true; e.x = x; e.z = z; e.r = r; e.y = Math.max(W.h(x, z), W.WATER_Y);
    KIND[e.kind].prep(e);
    if (HK.Match.time() < e.ts + 4) announce(e);
  }
  // where the host put them (from the match state): { index: [x, z, radius] }
  A.sync = function (az) {
    if (!az || typeof az !== 'object') return;
    for (const k in az) { const e = events[+k], v = az[k]; if (e && !e.placed && v && v.length >= 3) place(e, +v[0], +v[1], +v[2]); }
  };
  // host: where to put it. Near somebody, and inside where the fog will be. Who, the way someone running the show would
  // pick: a person three times as likely as a bot, and more likely still anyone who has stayed put for a while (in a
  // bush, up a tree, or just sitting tight: up to three times as likely after two minutes) or who has others close by
  // (a fight, or one about to start), so the arena flushes out hiders and makes fights messier.
  const STAY_R = 18, _w = [];
  function lure(c, t) {
    const M = HK.Match, stay = c.stayT != null ? t - c.stayT : 0;
    let n = 0;
    for (const o of M.chars) if (o !== c && o.alive && o.present && Math.hypot(o.pos.x - c.pos.x, o.pos.z - c.pos.z) < 24) n++;
    return (c.isBot ? 1 : 3) * (1 + Math.min(2, Math.max(0, stay - 30) / 45)) * (1 + 0.7 * Math.min(2, n));
  }
  A.lure = lure;
  // On the wild side of the ring the fog is closing to, or in the middle of it (match.js: wild). Three dangers in four start
  // there; the fourth goes wherever people are, so nobody can sit out a match on the quiet side.
  A.isWild = (x, z, zn) => HK.Match.wild == null || Math.sin(HK.Match.wild) * (x - zn.nx) + Math.cos(HK.Match.wild) * (z - zn.nz) > 0;
  function choose(e) {
    if (e.kind === 'drop') return chooseDrop(e);
    const M = HK.Match, d = DEF[e.kind], zn = M.zoneAt(e.te), zs = M.zoneAt(e.ts), t = M.time();
    const R = e.kind === 'pack' ? d.r : Math.round(clamp(zn.r * 0.36, 22, d.r));
    let tot = 0, tg = null;
    const wild = M.wild != null && Math.random() < 0.75;
    _w.length = 0;
    for (const c of M.chars) if (c.alive && c.present) { const v = lure(c, t) * (wild && !A.isWild(c.pos.x, c.pos.z, zn) ? 0.02 : 1); _w.push(c, v); tot += v; }
    let k = Math.random() * tot;
    for (let i = 0; i < _w.length; i += 2) { k -= _w[i + 1]; if (k <= 0) { tg = _w[i]; break; } }
    let tx = tg ? tg.pos.x : zn.x, tz = tg ? tg.pos.z : zn.z;
    // (nobody over there just now: somewhere on that side all the same)
    if (wild && !A.isWild(tx, tz, zn)) { const a = M.wild + (Math.random() - 0.5) * 2, d = zn.nr * (0.3 + Math.random() * 0.5); tx = zn.nx + Math.sin(a) * d; tz = zn.nz + Math.cos(a) * d; }
    if (e.kind === 'flood') return floodNear(tx, tz, zn, M);
    let x = tx, z = tz;
    if (e.kind === 'pack') {
      // let them out a good way off, on dry land, as far from everyone as that allows
      let bs = -1;
      for (let i = 0; i < 18; i++) {
        const a = Math.random() * TAU, dd = 46 + Math.random() * 16, px = tx + Math.cos(a) * dd, pz = tz + Math.sin(a) * dd;
        if (W.h(px, pz) < 0.6 || Math.hypot(px - zs.x, pz - zs.z) > zs.r - 6 || Math.hypot(px, pz) > 285) continue;
        let near = 1e9;
        for (const c of M.chars) if (c.alive && c.present) near = Math.min(near, Math.hypot(c.pos.x - px, c.pos.z - pz));
        if (near > bs) { bs = near; x = px; z = pz; }
      }
      if (bs < 0) { const l = Math.hypot(zs.x - tx, zs.z - tz) || 1, g = Math.min(l, 40); x = tx + (zs.x - tx) / l * g; z = tz + (zs.z - tz) / l * g; }
    } else {
      const a = Math.random() * TAU, dd = Math.sqrt(Math.random()) * R * 0.55;
      x = tx + Math.cos(a) * dd; z = tz + Math.sin(a) * dd;
      const lim = Math.max(0, zn.r - R * 0.5), dc = Math.hypot(x - zn.x, z - zn.z);
      if (dc > lim) { x = zn.x + (x - zn.x) * lim / dc; z = zn.z + (z - zn.z) * lim / dc; }
    }
    return { x: HK.r2(x), z: HK.r2(z), r: R };
  }
  // host: a crate comes down on open, dry, fairly level ground inside the ring the fog is closing to: not on anyone's
  // head, not out of everyone's reach either (somewhere a few people can race for)
  const _p3 = new THREE.Vector3();
  function dropOK(x, z) {
    const h0 = W.h(x, z);
    if (h0 < 0.7 || Math.hypot(x, z) > 280) return false;
    for (let k = 0; k < 6; k++) { const a = k * TAU / 6; if (Math.abs(W.h(x + Math.cos(a) * 1.6, z + Math.sin(a) * 1.6) - h0) > 0.55) return false; }
    _p3.set(x, h0, z);
    return !W.collide(_p3, 2.4, h0 - 0.5, h0 + 40) && !W.nearestTree(x, z, 5.5);
  }
  const CLEAR = 18;
  function chooseDrop(e) {
    const M = HK.Match, zn = M.zoneAt(e.ts + 20), R = Math.max(8, zn.nr * 0.55);
    let best = null, bs = -1e9;
    // (the early one: about fifty metres from a person, rather toward the middle, where the others are)
    const folk = e.early ? M.chars.filter(c => c.alive && c.present && !c.isBot) : [], who = folk[Math.floor(Math.random() * folk.length)];
    if (who) {
      for (let k = 0; k < 60; k++) {
        const a = Math.random() * TAU, dd = 38 + Math.random() * 24, x = who.pos.x + Math.cos(a) * dd, z = who.pos.z + Math.sin(a) * dd;
        if (!dropOK(x, z) || Math.hypot(x - zn.nx, z - zn.nz) > zn.nr - 15 || M.chars.some(c => c.alive && c.present && Math.hypot(c.pos.x - x, c.pos.z - z) < CLEAR)) continue;      // (on nobody's head)
        const sc = -Math.hypot(x, z) + Math.random() * 25; if (sc > bs) { bs = sc; best = { x, z }; }
      }
      if (best) return { x: HK.r2(best.x), z: HK.r2(best.z), r: DEF.drop.r };
    }
    for (let k = 0; k < 48; k++) {
      const a = Math.random() * TAU, dd = Math.sqrt(Math.random()) * R, x = zn.nx + Math.cos(a) * dd, z = zn.nz + Math.sin(a) * dd;
      if (!dropOK(x, z)) continue;
      let near = 1e9;
      for (const c of M.chars) if (c.alive && c.present) near = Math.min(near, Math.hypot(c.pos.x - x, c.pos.z - z) * (c.isBot ? 1 : 0.8));
      const sc = -Math.abs(near - 45) + Math.random() * 12 - (A.isWild(x, z, zn) ? 0 : 400);      // (on the wild side)
      if (sc > bs) { bs = sc; best = { x, z }; }
    }
    if (!best) best = { x: zn.nx, z: zn.nz };
    return { x: HK.r2(best.x), z: HK.r2(best.z), r: DEF.drop.r };
  }
  function announce(e) {
    const d = DEF[e.kind];
    HK.emit('feed', HK.t(d.said) + ' ' + whereText(e.x, e.z) + '.');
    HK.emit('sfx', d.gift ? 'chime' : 'alarm');
    if (e.kind === 'pack') { HK.emit('sfx', 'howl', e.x, e.y + 1, e.z); setTimeout(() => HK.emit('sfx', 'howl', e.x + 4, e.y + 1, e.z - 3), 1100); }
    HK.emit('arena', e);
  }
  // put one down right now (for testing): delay is the warning in seconds
  A.force = function (kind, x, z, delay, r) {
    const t = HK.Match.time(), d = DEF[kind];
    const e = { i: events.length, kind, ta: t, ts: t + (delay == null ? d.warn : delay), te: 0, seed: 12345 + events.length * 7919, placed: false, done: false, x: 0, y: 0, z: 0, r: 0 };
    e.te = e.ts + d.dur;
    events.push(e);
    place(e, x, z, r || d.r);
    return e;
  };

  // ------------------------------------------------------------------ one simulation step
  A.step = function (dt, t) {
    const M = HK.Match;
    for (let i = 0; i < events.length; i++) {
      const e = events[i];
      if (e.done || t < e.ta) continue;
      if (!e.placed) {
        if (!M.isHost || M.phase !== 'play') continue;
        if (t > e.ta + 8) { e.done = true; continue; }       // its moment has passed (a match started part-way in)
        const p = choose(e);
        if (!p) { e.done = true; continue; }
        place(e, p.x, p.z, p.r);
        if (M.net && M.net.arena) M.net.arena(e);
      }
      KIND[e.kind].step(e, dt, t, M);
      if (t > e.te + TAIL) e.done = true;
    }
    // where each contender has been staying lately, for choose() (only the host picks where dangers go)
    if (M.isHost) for (const c of M.chars) {
      if (!c.alive || !c.present) continue;
      if (c.stayT == null || Math.hypot(c.pos.x - c.stayX, c.pos.z - c.stayZ) > STAY_R) { c.stayX = c.pos.x; c.stayZ = c.pos.z; c.stayT = t; }
    }
    // clothes that have caught carry on burning for a moment outside the fire; water puts them out
    for (const c of M.chars) {
      if (!(c.burnT > 0)) continue;
      if (c.alive && (c.swimming || (W.waterDepth(c.pos.x, c.pos.z) > 0.45 && c.pos.y < W.levelAt(c.pos.x, c.pos.z) + 0.1))) {
        c.burnT = 0; c.fireIn = false;
        HK.emit('sfx', 'douse', c.pos.x, c.pos.y + 1, c.pos.z);
        if (c.isLocal) HK.emit('msg', HK.t('The water puts you out.'));
        continue;
      }
      c.burnT -= dt;
      if (c.burnT <= 0) c.fireIn = false;
      if (c.owned && c.alive) c.hurt(8 * dt, { kind: 'fire', w: 'fire' }, true);
    }
  };

  // A bolt or a vent aimed at somebody, due at time "at". The browser that looks after them decides it and tells the
  // others (net.js, event 'zp'), so everyone sees the same warning and the same strike.
  A.mark = function (i, x, z, at) {
    const e = events[i];
    if (!e || !e.placed || e.done || !(at > 0)) return;
    if (e.kind === 'storm') {
      const S = e.strikes;
      let k = S.length;
      while (k > e.si && S[k - 1].t > at) k--;
      const s = makeStrike(x, z, at, (at * 997) | 0, 4.5);
      s.tele = TELE_AIM;
      S.splice(k, 0, s);
    } else if (e.kind === 'vents' && e.vents.length < 64) {
      W.normal(x, z, _n);
      e.vents.push({ x, y: W.h(x, z), z, P: 0, ph: 0, nx: _n.x, ny: _n.y, nz: _n.z, st: 0, one: at });
    } else if (e.kind === 'gale') {
      // a gale sends the tree (its number in World.trees) and the way it falls, in radians
      addFall(e, W.trees[x | 0], Math.cos(z), Math.sin(z), at, true);
    }
  };

  // ------------------------------------------------------------------ what the bots and the HUD ask
  // Is this spot inside something dangerous right now (or about to be)? Returns the event, or null.
  A.unsafe = function (x, z, t, pad) {
    for (let i = 0; i < events.length; i++) {
      const e = events[i];
      if (!e.placed || e.done || e.kind === 'pack' || t < e.ta || t > e.te) continue;
      let rr = e.r + (pad || 0);
      if (e.kind === 'drop') { if (t < e.ts - 5 || t > e.ts + 0.3) continue; rr = 2.3 + Math.min(pad || 0, 2.5); }    // only right under it, as it lands
      if (e.kind === 'herd') { if (herdLane(e, x, z, t, Math.min(pad || 0, 3))) return e; continue; }              // only in a lane, as a group comes
      const dx = x - e.x, dz = z - e.z;
      if (dx * dx + dz * dz > rr * rr) continue;
      if (e.kind === 'flood' && W.h(x, z) > e.top + 0.5) continue;                              // above the high-water line
      if (e.kind === 'fire' && dx * e.ux + dz * e.uz < frontAt(e, t) - BAND - 1) continue;      // already burnt: safe ground
      return e;
    }
    return null;
  };
  // How a spot stands to one event, in one place so the title, the line at the top and the compass can't disagree:
  // 'in' it now; in its 'path' (it will get here: m metres off, or s seconds); 'high' above a flood; 'clear' of it though
  // inside its circle; or '' outside it. (Flames NEAR metres off count as here.)
  const NEAR = 9;
  A.where = function (e, x, z, t) {
    const inside = Math.hypot(x - e.x, z - e.z) < e.r;
    if (e.kind === 'pack' || e.kind === 'drop') return { k: '' };
    if (e.kind === 'herd') { const s = A.herdAt(e, x, z, t); return s != null ? { k: 'path', s } : { k: inside ? 'clear' : '' }; }
    if (!inside) return { k: '' };
    if (e.kind === 'fire') {
      const m = (x - e.x) * e.ux + (z - e.z) * e.uz - frontAt(e, t);
      return m < -BAND - 1 ? { k: 'clear' } : m > NEAR || t < e.ts ? { k: 'path', m } : { k: 'in' };
    }
    if (e.kind === 'flood' && W.h(x, z) > e.top + 0.5) return { k: 'high' };
    return { k: 'in' };
  };
  // The way to walk from here toward a spot without going through something that is going on: a bearing (an atan2 angle),
  // the straight one if that is clear for the next seventy metres, else the nearest to it that is, or null if none is.
  A.wayRound = function (x, z, gx, gz, t) {
    const a0 = Math.atan2(gx - x, gz - z), far = Math.min(70, Math.hypot(gx - x, gz - z));
    for (let k = 0; k < 15; k++) {
      const a = a0 + (k & 1 ? 1 : -1) * Math.ceil(k / 2) * 0.22;
      let ok = true;
      for (let d = 6; d <= far && ok; d += 6) { const e = A.unsafe(x + Math.sin(a) * d, z + Math.cos(a) * d, t, 2); if (e && e.kind !== 'drop') ok = false; }
      if (ok) return a;
    }
    return null;
  };
  // How hard it is raining at a spot, 0 to 1: under a stormfront's cloud, as it builds and passes (people out in it get
  // wet: rig.js)
  A.rainAt = function (x, z, t) {
    let k = 0;
    for (let i = 0; i < events.length; i++) {
      const e = events[i];
      if (e.kind !== 'storm' || !e.placed || e.done || t < e.ta) continue;
      const d = Math.hypot(x - e.x, z - e.z);
      if (d < e.r + 4) k = Math.max(k, smooth(e.ta, e.ts - 2, t) * (1 - smooth(e.te, e.te + 8, t)) * smooth(e.r + 4, e.r - 6, d));
    }
    return k;
  };
  // The nearest thing going on, for the HUD line and the compass (null when the arena is quiet).
  A.nearest = function (x, z, t) {
    let best = null, bd = 1e9;
    for (let i = 0; i < events.length; i++) {
      const e = events[i];
      if (!e.placed || e.done || t < e.ta || t > e.te || e.kind === 'drop') continue;
      const d = Math.hypot(e.x - x, e.z - z) - e.r;
      if (d < bd) { bd = d; best = e; }
    }
    return best;
  };
  // The nearest supply crate on its way down or not long down (null if there is none): for the HUD, the compass and
  // the bots. "after" is how long after it lands it still counts (its smoke lasts until te).
  A.gift = function (x, z, t, after) {
    let best = null, bd = 1e9;
    for (let i = 0; i < events.length; i++) {
      const e = events[i];
      if (e.kind !== 'drop' || !e.placed || e.done || t < e.ta || t > (after == null ? e.te : e.ts + after)) continue;
      const d = Math.hypot(e.x - x, e.z - z);
      if (d < bd) { bd = d; best = e; }
    }
    return best;
  };
  // A bot standing in (or just beside) something dangerous: where should it go? null when it is fine where it is.
  // hold = true means "stay put, you are under cover" (the crows).
  const _th = { gx: 0, gz: 0, hold: false, near: 2.5 };
  const ESC = [0, 0.6, -0.6, 1.2, -1.2, 1.9, -1.9, Math.PI];
  A.threat = function (c, t, zone) {
    const e = A.unsafe(c.pos.x, c.pos.z, t, 7);
    if (!e) return null;
    _th.e = e;
    const dx = c.pos.x - e.x, dz = c.pos.z - e.z, d = Math.hypot(dx, dz) || 1;
    _th.hold = false; _th.near = 2.5;
    if (e.kind === 'drop') {
      // a crate about to land here: a few steps aside (it is only dangerous right underneath)
      const off = Math.abs(dx) + Math.abs(dz) > 0.05, ux = off ? dx / d : 1, uz = off ? dz / d : 0;
      _th.gx = e.x + ux * 5.2; _th.gz = e.z + uz * 5.2; _th.near = 0.6;
      return _th;
    }
    if (e.kind === 'herd') {
      const w = herdLane(e, c.pos.x, c.pos.z, t, 3);
      if (!w) return null;
      // straight out of the lane, to a spot a couple of steps past its edge, on the nearer side: unless another group
      // would be on that spot soon after we got there (they come ten seconds apart, so a lane whose group is still a
      // while off will do for now), or it is out in the fog. The spot is fixed in the lane, so the choice holds steady.
      const s = dx * e.ux + dz * e.uz, l = -dx * e.uz + dz * e.ux, px = -e.uz, pz = e.ux;
      let bc = 1e9;
      for (const sd of [1, -1]) {
        const gl = w.off + sd * (w.hw + 2.2), dist = Math.abs(gl - l), gx = e.x + e.ux * s + px * gl, gz = e.z + e.uz * s + pz * gl;
        let cost = dist;
        for (const o of e.waves) {
          if (o === w || Math.abs(gl - o.off) > o.hw + 1) continue;
          const eta = o.t0 + (s - o.s0) / o.v - t;
          if (eta > -o.len / o.v - 0.6 && eta < dist / 5 + 6) cost += 100;
        }
        if (zone && Math.hypot(gx - zone.x, gz - zone.z) > zone.r - 3) cost += 50;
        if (cost < bc) { bc = cost; _th.gx = gx; _th.gz = gz; }
      }
      _th.near = 1.2;
      return _th;
    }
    if (e.kind === 'gale') {
      const f = fallOver(e, c.pos.x, c.pos.z, t, 1.6);
      if (f) {
        const q = (c.pos.x - f.tr.x) * f.uz - (c.pos.z - f.tr.z) * f.ux, sd = q >= 0 ? 1 : -1, w = f.crown + 2.8 - Math.abs(q);
        _th.gx = c.pos.x + f.uz * sd * w; _th.gz = c.pos.z - f.ux * sd * w; _th.near = 0.7;
        return _th;
      }
    }
    if (e.kind === 'flood') {
      // up out of the basin: the nearest ground that will stay dry, inside the fog (worked out now and then, not every
      // time: it means looking along several ways out)
      if (!(c.floodAt > t) || c.floodE !== e) {
        c.floodE = e; c.floodAt = t + 1.5; c.floodGx = null;
        const ba = Math.atan2(dz, dx);
        let bc = 1e9;
        for (const off of ESC) {
          const a = ba + off, ca = Math.cos(a), sa = Math.sin(a);
          for (let s = 3; s <= 63; s += 3) {
            const gx = c.pos.x + ca * s, gz = c.pos.z + sa * s;
            if (W.h(gx, gz) < e.top + 0.8) continue;
            let cost = s + Math.abs(off) * 5;
            if (zone && Math.hypot(gx - zone.x, gz - zone.z) > zone.r - 3) cost += 60;
            if (cost < bc) { bc = cost; c.floodGx = gx + ca * 2; c.floodGz = gz + sa * 2; }
            break;
          }
        }
      }
      if (c.floodGx != null) { _th.gx = c.floodGx; _th.gz = c.floodGz; _th.near = 1.5; return _th; }
    }
    if (e.kind === 'flock') {
      if (W.nearestTree(c.pos.x, c.pos.z, 2.8)) { _th.hold = true; return _th; }
      const tr = W.nearestTree(c.pos.x, c.pos.z, 24);
      if (tr && (!zone || (Math.hypot(tr.x - zone.nx, tr.z - zone.nz) < zone.nr - 4 && Math.hypot(tr.x - zone.x, tr.z - zone.z) < zone.r - 4))) {
        const l = Math.hypot(c.pos.x - tr.x, c.pos.z - tr.z) || 1;
        _th.gx = tr.x + (c.pos.x - tr.x) / l * (tr.r + 0.7); _th.gz = tr.z + (c.pos.z - tr.z) / l * (tr.r + 0.7);
        _th.near = 1.5;                          // right in under it: stopping short leaves you out in the open
        return _th;
      }
    }
    // out by the shortest way that stays inside the fog wall (and, with a fire, never back through the flames)
    let ax = dx / d, az = dz / d;
    if (e.kind === 'fire') { ax += e.ux * 1.3; az += e.uz * 1.3; const l = Math.hypot(ax, az) || 1; ax /= l; az /= l; }
    const base = Math.atan2(az, ax), R = e.r + 14;
    for (let i = 0; i < ESC.length; i++) {
      const a = base + ESC[i], ca = Math.cos(a), sa = Math.sin(a);
      const b = dx * ca + dz * sa, disc = b * b - (d * d - R * R), len = disc > 0 ? Math.max(6, -b + Math.sqrt(disc)) : 14;
      const gx = c.pos.x + ca * len, gz = c.pos.z + sa * len;
      if (zone && (Math.hypot(gx - zone.nx, gz - zone.nz) > zone.nr - 4 || Math.hypot(gx - zone.x, gz - zone.z) > zone.r - 4)) continue;
      if (e.kind === 'fire') { if (i && ca * e.ux + sa * e.uz < -0.15) continue; }
      else if (W.h(gx, gz) < -0.5) continue;
      _th.gx = gx; _th.gz = gz;
      return _th;
    }
    _th.gx = c.pos.x + ax * 20; _th.gz = c.pos.z + az * 20;
    return _th;
  };

  // ================================================================== STORMFRONT
  // Three points wander about under the cloud, and a bolt lands at each every second and a half, so the lightning
  // "walks": you can see which way it is heading and get out of its road. A bolt goes for a tree if one is close
  // (so trees are the worst place to shelter) and through the water if it lands in a pond.
  const _wp = { x: 0, z: 0 };
  function walkPos(e, k, t, o) {
    const w = e.walk[k], u = t - e.ts, R = e.r * 0.78;
    o.x = e.x + R * (0.7 * Math.sin(w[0] * u + w[1]) + 0.3 * Math.sin(w[2] * u + w[3]));
    o.z = e.z + R * (0.7 * Math.cos(w[4] * u + w[5]) + 0.3 * Math.sin(w[6] * u + w[7]));
  }
  const groundY = (x, z) => Math.max(W.h(x, z), W.levelAt(x, z));
  function strike(e, s, M) {
    // what everyone sees and hears
    addBolt(s.x, s.top, s.z, e.y + 84, s.sd);
    if (s.kind !== 'water') scorchAt(s.x, s.y, s.z, s.rad * 0.4);
    HK.emit('fx', s.kind === 'tree' ? 'wood' : s.kind === 'water' ? 'splash' : 'dust', s.x, s.top + 0.3, s.z);
    HK.emit('fx', 'bigspark', s.x, s.top + 0.4, s.z);
    const cam = HK.Game.camera.position, dc = Math.hypot(cam.x - s.x, cam.z - s.z);
    A.flash = Math.max(A.flash, clamp(1.15 - dc / 190, 0, 1));
    if (dc < 30) HK.Game.feedback('small');
    setTimeout(() => HK.emit('sfx', 'thunder', s.x, s.top + 10, s.z), Math.min(1600, dc / 343 * 1000));      // sound takes its time
    // what it does to the characters this browser looks after
    for (const c of M.chars) {
      if (!c.owned || !c.alive) continue;
      const d = Math.hypot(c.pos.x - s.x, c.pos.z - s.z);
      let dmg = 0;
      if (s.kind === 'water') {
        // the whole pond carries it
        const wet = c.swimming || (W.waterDepth(c.pos.x, c.pos.z) > 0.25 && c.pos.y < W.levelAt(c.pos.x, c.pos.z) + 0.3);
        if (wet && d < 16) dmg = 46 * (1 - 0.4 * d / 16);
        else if (d < 3) dmg = 12 + 24 * (1 - d / 3);
      } else if (d < s.rad) {
        dmg = 10 + 36 * Math.pow(1 - d / s.rad, 0.8);
        if (s.kind === 'tree' && ((c.climb && c.climb.tree === s.tree) || (c.pos.y - s.y > 2 && d < 3.6))) dmg = 96;      // up the tree it hit
        else if (c.crouch) dmg *= 0.5;                                                                                 // low to the ground
      }
      if (dmg <= 0) continue;
      c.hurt(dmg, { kind: 'bolt', w: 'lightning', ax: s.x, az: s.z });
      c.flashK = 1;
      if (c.alive && c.grounded && !c.swimming && !c.sleeping) HK.Combat.setAct(c, 'stagger', { dur: 0.5 });
      if (c.isLocal) HK.emit('msg', HK.t(s.kind === 'tree' ? 'Struck! Lightning goes for the trees. Get clear of them.' : s.kind === 'water' ? 'Struck! The water carries it. Get out.' : 'Struck! Watch the ground for where the next one lands.'), 'bad');
    }
  }
  // a bolt due at time t: it takes the nearest tree within "snap" metres if there is one, or the pond if it lands in water
  function makeStrike(x, z, t, sd, snap) {
    let y, kind = 'open', rad = 3.6;
    const tree = W.nearestTree(x, z, snap);
    if (tree) { x = tree.x; z = tree.z; y = tree.y; kind = 'tree'; rad = 5.6; }
    else if (W.h(x, z) < W.levelAt(x, z) - 0.15) { y = W.levelAt(x, z); kind = 'water'; rad = 2.6; }
    else y = W.h(x, z);
    if (kind === 'water') _n.set(0, 1, 0); else W.normal(x, z, _n);
    return { t, x, y, z, rad, kind, tree, top: tree ? y + tree.h * 0.86 : y, st: 0, sd, nx: _n.x, ny: _n.y, nz: _n.z, tele: TELE };
  }
  KIND.storm = {
    prep(e) {
      const r = HK.rng(e.seed);
      e.walk = [];
      for (let k = 0; k < 3; k++) e.walk.push([0.07 + r() * 0.05, r() * TAU, 0.17 + r() * 0.1, r() * TAU, 0.07 + r() * 0.05, r() * TAU, 0.17 + r() * 0.1, r() * TAU]);
      e.strikes = [];
      for (let k = 0; k < 3; k++) for (let tt = e.ts + 3 + k * 0.55; tt < e.te - 1; tt += 1.65) {
        walkPos(e, k, tt, _wp);
        const x = _wp.x + r.range(-2.2, 2.2), z = _wp.z + r.range(-2.2, 2.2), sd = (r() * 1e6) | 0;
        e.strikes.push(makeStrike(x, z, tt, sd, 6.5));
      }
      e.strikes.sort((a, b) => a.t - b.t);
      e.si = 0;
    },
    step(e, dt, t, M) {
      const S = e.strikes;
      while (e.si < S.length && S[e.si].t < t - 1) e.si++;
      for (let i = e.si; i < S.length; i++) {
        const s = S[i];
        if (s.t - TELE_AIM > t) break;
        if (s.t - s.tele > t) continue;
        if (s.st === 0) { s.st = 1; HK.emit('sfx', 'charge', s.x, s.y + 1, s.z); }
        if (s.st === 1 && t >= s.t) { s.st = 2; strike(e, s, M); }
      }
      // and it goes looking for people: every few seconds a bolt is aimed at where each contender under the cloud is
      // standing. Trees close by, water and height draw it sooner; ducking in the open nearly hides you. There is
      // the same ring of sparks first, so anyone who moves at once is clear of the worst of it.
      if (t < e.ts + 2 || t > e.te - 2) return;
      for (const c of M.chars) {
        if (!c.owned || !c.alive) continue;
        const dx = c.pos.x - e.x, dz = c.pos.z - e.z;
        if (dx * dx + dz * dz > e.r * e.r) { c.zapT = 0; continue; }
        if (!(c.zapT > 0)) { c.zapT = 3 + Math.random() * 3.5; continue; }
        const high = c.climb || c.pos.y - W.h(c.pos.x, c.pos.z) > 2, wet = c.swimming || W.waterDepth(c.pos.x, c.pos.z) > 0.25;
        c.zapT -= dt * (high ? 3 : wet ? 2 : W.nearestTree(c.pos.x, c.pos.z, 4.5) ? 1.6 : c.crouch ? 0.3 : 1);
        if (c.zapT > 0) continue;
        c.zapT = 6 + Math.random() * 4;
        const x = HK.r2(c.pos.x), z = HK.r2(c.pos.z), at = HK.r2(t + TELE_AIM);
        A.mark(e.i, x, z, at);
        M.netEvent(['zp', e.i, x, z, at]);
      }
    },
    draw(e, t, cam) {
      const k = smooth(e.ta, e.ts - 2, t) * (1 - smooth(e.te, e.te + 8, t));
      if (k <= 0.005) return;
      const L = 0.3 + 0.7 * HK.Sky.light, fl = A.flash * (HK.settings.flash ? 1 : 0.3);
      curtain.visible = lid.visible = true;
      curtain.position.set(e.x, e.y - 14, e.z); curtain.scale.set(e.r, 99, e.r);
      lid.position.set(e.x, e.y + 85, e.z); lid.scale.set(e.r * 1.5, 1, e.r * 1.5);
      for (const u of [curtain.material.uniforms, lid.material.uniforms]) { u.k.value = k; u.t.value = t; u.fl.value = fl; u.L.value = L; }
      curtain.material.uniforms.R.value = e.r; curtain.material.uniforms.uSl.value.set(Math.cos(e.i * 2.4 + 0.7) * 7, Math.sin(e.i * 2.4 + 0.7) * 7);
      const dc = Math.hypot(cam.x - e.x, cam.z - e.z), inside = smooth(e.r + 16, e.r - 12, dc) * k;
      if (inside > A.dark) A.dark = inside;
      // how near the rain is, for the sound of it (sfx.js): heard, muffled, from a good way outside the curtain
      const near = smooth(e.r + 70, e.r - 4, dc) * k;
      if (near > A.rainFar) A.rainFar = near;
      // seen from outside, the cloud is a heap of dark billows over the rain (from underneath it is just a dark sky),
      // lit from inside round where a bolt has just come out of it
      const outK = smooth(e.r - 12, e.r + 26, dc) * k;
      if (outK > 0.02) {
        let nl = 0;
        for (const b of bolts) { const age = t - b.t0; if (age >= 0 && age <= 0.36 && Math.hypot(b.tx - e.x, b.tz - e.z) < e.r * 1.5) litBy[nl++] = b; }
        for (let j = 0; j < 20; j++) {
          const rim = j < 12, a = j / (rim ? 12 : 8) * TAU + hash(j, 3, 9) * 0.5 + t * 0.012, rr = e.r * (rim ? 1.08 : 0.5) * (0.8 + 0.4 * hash(j, 1, 9)), sz = e.r * (0.8 + 0.5 * hash(j, 2, 9));
          const px = e.x + Math.cos(a) * rr, pz = e.z + Math.sin(a) * rr;
          let lk = 0;
          for (let q = 0; q < nl; q++) { const b = litBy[q], d = Math.hypot(px - b.tx, pz - b.tz) / (e.r * 0.6); lk += boltK(t - b.t0)[0] * Math.exp(-d * d); }
          // (by day, the cloud's own light hides most of it)
          lk = Math.min(lk, 1) * (HK.settings.flash ? 0.55 : 0.3) * (1 - 0.6 * HK.Sky.light);
          puff(px, e.y + 88 + (rim ? 0 : 13) + 5 * Math.sin(t * 0.1 + j), pz, sz, sz * 0.62, 0.075 * L + fl * 0.4 + lk * 0.9, 0.09 * L + fl * 0.45 + lk * 0.92, 0.115 * L + fl * 0.6 + lk * 1.2, 0.92 * outK, 0, 3);
        }
      }
      // where the next bolts will land: a ring of sparks the size of the danger, brighter as it charges
      const S = e.strikes;
      for (let i = e.si; i < S.length; i++) {
        const s = S[i];
        if (s.t - TELE_AIM > t) break;
        if (s.t - s.tele > t || t >= s.t || Math.hypot(cam.x - s.x, cam.z - s.z) > 140) continue;
        const p = clamp(1 - (s.t - t) / (s.tele || TELE), 0, 1), fk = 0.7 + 0.3 * Math.sin(t * 61 + i), n = 7, sz = 0.26 + 0.3 * p;
        decal(s.x, s.y + 0.07, s.z, s, s.rad, 0.5, 0.75, 1, (0.5 + 0.5 * p) * fk, 1, 0.86);
        decal(s.x, s.y + 0.06, s.z, s, s.rad * 0.95, 0.35, 0.6, 1, 0.34 * p * p, 1, 0);
        for (let j = 0; j < n; j++) {
          const a = j / n * TAU + t * 2.6 + i, px = s.x + Math.cos(a) * s.rad, pz = s.z + Math.sin(a) * s.rad;
          puff(px, groundY(px, pz) + 0.25, pz, sz, sz, 0.6, 0.85, 1, (0.3 + 0.6 * p) * fk, 1);
        }
        for (let j = 0; j < 4; j++) {
          const q = t * 2.2 + j / 4, ph = q - Math.floor(q);
          puff(s.x + Math.sin(j * 2.4 + t * 9) * 0.3, s.top + 0.2 + ph * (1.2 + 2 * p), s.z + Math.cos(j * 1.7 + t * 8) * 0.3, 0.3, 0.3, 0.55, 0.8, 1, (1 - ph) * (0.3 + 0.7 * p), 1);
        }
      }
    }
  };

  // ================================================================== SCALDING VENTS
  // Cracks open across a patch of ground. Each vent rests, hisses for two seconds, then blows scalding steam for a
  // second and a half, on its own rhythm: you can cross if you watch them.
  let ventK = 0, ventN = 0;
  // what a vent is doing at t: 0 resting, 1 hissing, 2 blowing (ventK = how far through that it is, ventN = which time round)
  function ventAt(e, v, t) {
    const u = t - e.ts;
    ventK = 0;
    if (v.one) {
      // one that opened under somebody: a hiss, one blast, and then it is just a hole
      const d = t - v.one;
      ventN = 0;
      if (d >= 0 && d < 1.5) { ventK = d / 1.5; return 2; }
      if (d < 0 && d > -2.3) { ventK = 1 + d / 2.3; return 1; }
      return 0;
    }
    if (u < 0) return 0;
    const c = u / v.P + v.ph, left = (1 - (c - Math.floor(c))) * v.P;      // seconds until this round ends
    if (left >= 3.4) return 0;
    const hs = u - (3.4 - left);                                            // when this round's hiss began
    if (hs < 0.2 || hs > e.te - e.ts - 3.4) return 0;                       // every blow gets its full warning, and finishes
    ventN = Math.floor(c);
    if (left < 1.5) { ventK = 1 - left / 1.5; return 2; }
    ventK = 1 - (left - 1.5) / 1.9;
    return 1;
  }
  const _n = new THREE.Vector3();
  KIND.vents = {
    prep(e) {
      const r = HK.rng(e.seed), n = Math.round(clamp(e.r * e.r / 100, 8, 22));
      e.vents = [];
      for (let k = 0; k < n * 16 && e.vents.length < n; k++) {
        const a = r() * TAU, d = Math.sqrt(r()) * (e.r - 2.5), P = 5.4 + r() * 2.8, ph = r();
        const x = e.x + Math.cos(a) * d, z = e.z + Math.sin(a) * d, h = W.h(x, z);
        if (h < 0.35 || W.nearestTree(x, z, 1.4)) continue;
        let ok = true;
        for (const v of e.vents) if (Math.hypot(v.x - x, v.z - z) < 6.5) { ok = false; break; }
        if (!ok) continue;
        W.normal(x, z, _n);
        e.vents.push({ x, y: h, z, P, ph, nx: _n.x, ny: _n.y, nz: _n.z, st: 0 });
      }
    },
    step(e, dt, t, M) {
      if (t < e.ts || t > e.te + 0.2) return;
      for (let i = 0; i < e.vents.length; i++) {
        const v = e.vents[i], st = ventAt(e, v, t), n = ventN;
        if (st !== v.st) {
          v.st = st;
          if (st === 1) HK.emit('sfx', 'hiss', v.x, v.y + 0.5, v.z);
          else if (st === 2) { HK.emit('sfx', 'geyser', v.x, v.y + 1, v.z); HK.emit('fx', 'dust', v.x, v.y + 0.2, v.z); }
        }
        if (st !== 2) continue;
        for (const c of M.chars) {
          if (!c.owned || !c.alive) continue;
          const dx = c.pos.x - v.x, dz = c.pos.z - v.z, up = c.pos.y - v.y;
          if (dx * dx + dz * dz > 2.4 * 2.4 || up < -1.5 || up > 9) continue;
          const key = e.i * 100000 + i * 1000 + (n % 1000);
          if (c.ventHit !== key) {
            // caught as it blows: scalded and thrown
            c.ventHit = key;
            c.hurt(14, { kind: 'vent', w: 'a vent', ax: v.x, az: v.z });
            if (c.alive && !c.swimming) { c.vel.y = Math.max(c.vel.y, 7.2); c.grounded = false; c.vel.x += dx * 1.2; c.vel.z += dz * 1.2; }
            if (c.isLocal) HK.emit('msg', HK.t('Scalded! Listen for the hiss and keep off the vents.'), 'bad');
          } else c.hurt(24 * dt, { kind: 'vent', w: 'a vent' }, true);
        }
      }
      // the ground also splits under anyone who lingers: a new vent opens where they are heading, hisses, and blows
      if (t < e.ts + 1 || t > e.te - 4) return;
      for (const c of M.chars) {
        if (!c.owned || !c.alive || c.swimming) continue;
        const dx = c.pos.x - e.x, dz = c.pos.z - e.z;
        if (dx * dx + dz * dz > e.r * e.r) { c.ventT = 0; continue; }
        if (!(c.ventT > 0)) { c.ventT = 2 + Math.random() * 3; continue; }
        c.ventT -= dt;
        if (c.ventT > 0 || !c.grounded) continue;
        const x = HK.r2(c.pos.x + c.vel.x * 0.5), z = HK.r2(c.pos.z + c.vel.z * 0.5), at = HK.r2(t + 2.3);
        if (W.h(x, z) < 0.3) continue;
        c.ventT = 5 + Math.random() * 3.5;
        A.mark(e.i, x, z, at);
        M.netEvent(['zp', e.i, x, z, at]);
      }
    },
    draw(e, t, cam) {
      const fadeAll = smooth(e.ta, e.ta + 3, t) * (1 - smooth(e.te + 4, e.te + 14, t));
      if (fadeAll <= 0.005) return;
      const L = lightK(), low = lowQ();
      for (let i = 0; i < e.vents.length; i++) {
        const v = e.vents[i], dc = Math.hypot(cam.x - v.x, cam.z - v.z);
        if (dc > 230) continue;
        const st = ventAt(e, v, t), k = ventK, fade = fadeAll * (v.one ? smooth(v.one - 2.3, v.one - 1.9, t) : 1);
        // the mouth: cracked black ground with a pale crust round the hole, and a glow down in it that builds before it blows
        decal(v.x, v.y + 0.04, v.z, v, 2.6, 0.016, 0.014, 0.013, 0.9 * fade, 0, 0, 4);
        decal(v.x, v.y + 0.05, v.z, v, 1.15, 0.5 * L, 0.47 * L, 0.36 * L, 0.6 * fade, 0, 0.5);
        const glow = st === 1 ? (0.35 + 0.65 * k) * (0.75 + 0.25 * Math.sin(t * 38 + i)) : st === 2 ? 1 : 0.16 + 0.05 * Math.sin(t * 2 + i);
        decal(v.x, v.y + 0.06, v.z, v, 0.75, 1, 0.42, 0.06, 0.95 * glow * fade, 1, 0);
        if (st === 2) {
          // the jet, the head of steam it throws up, and a skirt of spray round the mouth
          const env = Math.min(1, k * 7) * (1 - smooth(0.74, 1, k)), H = 10.5 * (0.35 + 0.65 * Math.min(1, k * 5));
          puff(v.x, v.y + H * 0.5 - 0.2, v.z, 4.4, H, 0.9 * L, 0.94 * L, 0.97 * L, 0.95 * env * fade, 0, 2);
          if (dc < 160) {
            const n = dc < 70 && !low ? 9 : 5;
            for (let j = 0; j < n; j++) {
              const q = t * 1.1 + j / n, ph = q - Math.floor(q), sd = Math.floor(q) * 7 + j, a2 = hash(sd, i, 1) * TAU, sp = 0.6 + ph * 3.2;
              puff(v.x + Math.cos(a2) * sp, v.y + H * (0.6 + 0.55 * ph), v.z + Math.sin(a2) * sp, 2.8 + ph * 4.4, 2.8 + ph * 4.4, 0.92 * L, 0.95 * L, 0.97 * L, 0.8 * (1 - ph) * env * fade, 0, 3);
            }
            for (let j = 0; j < 5; j++) {
              const q = t * 1.9 + j / 5, ph = q - Math.floor(q), a2 = j / 5 * TAU + Math.floor(q) * 2.4, sp = 0.5 + ph * 2.6;
              puff(v.x + Math.cos(a2) * sp, v.y + 0.5 + ph * 0.7, v.z + Math.sin(a2) * sp, 1.3 + ph * 1.8, 1.1 + ph * 1.3, 0.9 * L, 0.93 * L, 0.96 * L, 0.65 * (1 - ph) * env * fade, 0, 3);
            }
          }
        } else if (st === 1) {
          // spitting: short jets and quick steam, harder as it builds
          const fl = 0.55 + 0.45 * Math.sin(t * 31 + i * 1.7);
          puff(v.x, v.y + 0.6 + 0.9 * k, v.z, 0.9 + 0.5 * k, 1.4 + 2.2 * k, 0.9 * L, 0.94 * L, 0.97 * L, (0.35 + 0.5 * k) * fl * fade, 0, 2);
          if (dc < 150) for (let j = 0; j < 4; j++) {
            const q = t * 1.2 + j / 4, ph = q - Math.floor(q);
            puff(v.x + Math.sin(j * 2.1 + Math.floor(q)) * 0.3, v.y + 0.3 + ph * (2 + 2.5 * k), v.z + Math.cos(j * 1.3 + Math.floor(q)) * 0.3, 0.7 + ph * 1.5, 0.7 + ph * 1.5, 0.9 * L, 0.93 * L, 0.96 * L, 0.42 * (1 - ph) * (0.4 + 0.6 * k) * fade, 0, 3);
          }
        } else if (dc < 190) {
          // at rest: a lazy thread of steam, so the whole field can be seen smoking from a way off
          for (let j = 0; j < 2; j++) {
            const q = t * 0.22 + v.ph + j * 0.5, ph = q - Math.floor(q);
            puff(v.x + ph * 1.4, v.y + 0.3 + ph * 4.6, v.z + ph * 0.5, 0.7 + ph * 1.9, 0.7 + ph * 1.9, 0.88 * L, 0.91 * L, 0.94 * L, 0.24 * (1 - ph) * Math.min(1, ph * 6) * fade, 0, 3);
          }
        }
      }
    }
  };

  // ================================================================== WILDFIRE
  // A line of fire crosses the patch from one side to the other, a little slower than a walk. Stand in it and you
  // burn, and go on burning for a moment afterwards. Water is safe; ground it has already crossed is safe. What it
  // crosses stays burnt for the rest of the match (world.js): black ground, no grass, charred trees.
  const TREE_BURN = 11;           // seconds a tree burns once the fire reaches it
  const WX = 0.92, WZ = 0.38;     // the way the smoke leans
  const FAR = { x: 1e6, y: 0, z: 1e6 };
  let burnSlot = 0;
  function frontAt(e, t) { return t < e.ts ? -e.r + 2 * smooth(e.ta, e.ts, t) : -e.r + 2 + (t - e.ts) * e.v; }
  A.frontAt = frontAt;
  function inFlames(e, x, z, t) {
    const px = x - e.x, pz = z - e.z;
    if (px * px + pz * pz > e.r * e.r) return false;
    const q = px * e.ux + pz * e.uz, s = frontAt(e, t);
    return q <= s + 0.5 && q >= s - BAND && W.h(x, z) > W.levelAt(x, z) - 0.3;
  }
  KIND.fire = {
    prep(e) {
      const r = HK.rng(e.seed), a = r() * TAU;
      e.ux = Math.cos(a); e.uz = Math.sin(a);
      const dur = clamp(2 * e.r / 2.6, 20, 44);
      e.v = 2 * e.r / dur;
      e.te = e.ts + (2 * e.r + BAND) / e.v;            // until the last of it has burnt out at the far edge
      e.slot = burnSlot++ & 1;
      e.sites = [];
      const G = 4.2;
      for (let gx = -e.r; gx <= e.r; gx += G) for (let gz = -e.r; gz <= e.r; gz += G) {
        const jx = r(), jz = r(), h1 = r(), h2 = r(), px = gx + (jx - 0.5) * 3.2, pz = gz + (jz - 0.5) * 3.2;
        if (px * px + pz * pz > e.r * e.r) continue;
        const x = e.x + px, z = e.z + pz, y = W.h(x, z);
        if (y < W.WATER_Y + 0.05) continue;
        W.normal(x, z, _n);
        e.sites.push({ x, y, z, q: px * e.ux + pz * e.uz, h1, h2, nx: _n.x, ny: _n.y, nz: _n.z });
      }
      // everything standing in its way
      e.trees = []; e.bushes = [];
      for (const tr of W.trees) { const dx = tr.x - e.x, dz = tr.z - e.z; if (dx * dx + dz * dz < e.r * e.r) e.trees.push({ t: tr, q: dx * e.ux + dz * e.uz, k: -1 }); }
      for (const b of W.bushes) { const dx = b.x - e.x, dz = b.z - e.z; if (dx * dx + dz * dz < e.r * e.r) e.bushes.push({ b, q: dx * e.ux + dz * e.uz, k: -1 }); }
      // someone who only hears of it after it has burnt out (they joined late) still sees what it left behind
      if (HK.Match.time() > e.te + TAIL - 2) KIND.fire.draw(e, e.te + TAIL - 2, FAR);
    },
    step(e, dt, t, M) {
      if (t < e.ts || t > e.te) return;
      for (const c of M.chars) {
        if (!c.alive) continue;
        if (!inFlames(e, c.pos.x, c.pos.z, t) || c.pos.y - W.h(c.pos.x, c.pos.z) > 14) { if (!(c.burnT > 0)) c.fireIn = false; continue; }
        c.burnT = 2.4;
        if (!c.owned) continue;
        if (!c.fireIn) {
          c.fireIn = true;
          c.hurt(6, { kind: 'fire', w: 'fire', ax: c.pos.x - e.ux * 3, az: c.pos.z - e.uz * 3 });
          if (c.isLocal) HK.emit('msg', HK.t('You are burning! Get out of the flames, or into water.'), 'bad');
        } else c.hurt(18 * dt, { kind: 'fire', w: 'fire' }, true);
      }
      // the roar, from wherever the front is nearest the listener
      e.snd = (e.snd || 0) - dt;
      if (e.snd <= 0) {
        e.snd = 0.3 + Math.random() * 0.22;
        const cam = HK.Game.camera.position, s = clamp(frontAt(e, t) - 2, -e.r, e.r), half = Math.sqrt(Math.max(0, e.r * e.r - s * s));
        const wq = clamp((cam.x - e.x) * -e.uz + (cam.z - e.z) * e.ux, -half, half), fx = e.x + e.ux * s - e.uz * wq, fz = e.z + e.uz * s + e.ux * wq;
        HK.emit('sfx', 'fire', fx, groundY(fx, fz) + 1, fz);
      }
    },
    draw(e, t, cam) {
      const s = frontAt(e, t), v = e.v;
      W.setBurn(e.slot, e.x, e.z, e.r, s - 0.6, e.ux, e.uz);
      // trees and bushes blacken as they burn (in steps, so their colours are only sent to the card when they change)
      for (let i = 0; i < e.trees.length; i++) {
        const tr = e.trees[i], k = Math.round(clamp((s - tr.q) / v / (TREE_BURN * 0.75), 0, 1) * 6) / 6;
        if (k !== tr.k) { tr.k = k; if (k > (tr.t.charK || 0)) W.charTree(tr.t, k); }
      }
      for (let i = 0; i < e.bushes.length; i++) {
        const bu = e.bushes[i], k = Math.round(clamp((s - bu.q) / v / 2.5, 0, 1) * 3) / 3;
        if (k !== bu.k) { bu.k = k; if (k > (bu.b.charK || 0)) W.charBush(bu.b, k); }
      }
      if (Math.hypot(cam.x - e.x, cam.z - e.z) > e.r + 260) return;
      const L = lightK(), out = 1 - smooth(e.te, e.te + 20, t), low = lowQ();
      // the ground alight: tall flames along the leading edge, dying back to nothing behind it
      for (let i = 0; i < e.sites.length; i++) {
        const st = e.sites[i], b = (s - st.q) / BAND;        // below 0 not yet alight, 0..1 burning, above 1 burnt
        if (b < 0) continue;
        const age = (b - 1) * BAND / v;                      // seconds since it burnt out
        if (age > 16) continue;
        const dc = Math.hypot(cam.x - st.x, cam.z - st.z);
        if (dc > 200) continue;
        if (b <= 1) {
          const lead = 1 - smooth(0.04, 0.8, b), n = low ? 1 : dc < 60 ? 3 : dc < 120 ? 2 : 1;
          for (let j = 0; j < n; j++) {
            const q = t * (1.15 + 0.3 * st.h1) + st.h2 * 5 + j * 0.5, ph = q - Math.floor(q), sd = Math.floor(q), grow = Math.sin(Math.PI * Math.pow(ph, 0.6));
            const hh = (1 + 4.1 * lead) * (0.5 + 0.5 * grow) * (0.8 + 0.45 * hash(sd, i, 5 + j)), ww = (1.5 + 1.1 * lead) * (n === 1 ? 1.5 : 1);
            flame(st.x + (hash(sd, i, 3 + j) - 0.5) * 2.8, st.y - 0.15, st.z + (hash(sd, i, 7 + j) - 0.5) * 2.8, ww, hh, Math.min(1, grow * 2.5), 1);
          }
          decal(st.x, st.y + 0.05, st.z, st, 3.6, 1, 0.2, 0.012, 0.3 * (0.45 + 0.55 * lead), 1, 0);
          if (dc < 70) {
            const q = t * 0.8 + st.h2 * 5, ph = q - Math.floor(q), sd = Math.floor(q);
            puff(st.x + (hash(sd, i, 11) - 0.5) * 2 + ph * 2.5, st.y + 0.5 + ph * 7, st.z + (hash(sd, i, 12) - 0.5) * 2 + ph, 0.13, 0.13, 1, 0.45, 0.06, 1 - ph, 1);
          }
        }
        // smoke rolling up off it, leaning with the wind
        if (dc < 150 && (b <= 1 || !(i & 1)) && (!low || !(i & 3))) {
          const q = t * 0.2 + st.h1 * 3, ph = q - Math.floor(q), hot = b <= 1 ? 1 - ph : 0, g = 0.075 * L + 0.012;
          const sk = (b <= 1 ? 0.55 + 0.45 * b : 1 - smooth(4, 16, age)) * out;
          puff(st.x + WX * ph * 7, st.y + 2 + ph * 15, st.z + WZ * ph * 7, 2.6 + ph * 6.5, 2.6 + ph * 6.5, g + 0.07 * hot, g + 0.02 * hot, g, 0.5 * sk * (1 - ph) * Math.min(1, ph * 7), 0, 3);
        }
      }
      // trees: fire climbs the trunk, takes the crown, and leaves it black and smoking
      for (let i = 0; i < e.trees.length; i++) {
        const tr = e.trees[i], u = (s - tr.q) / v;
        if (u < 0 || u > TREE_BURN + 14) continue;
        const T = tr.t, dc = Math.hypot(cam.x - T.x, cam.z - T.z);
        if (dc > 210) continue;
        const env = smooth(0, 1.6, u) * (1 - smooth(TREE_BURN - 4, TREE_BURN, u));
        if (env > 0.01) {
          const n = dc < 70 && !low ? 6 : dc < 140 ? 4 : 2, climb = smooth(0, 3.5, u), ch = T.h * 0.3;
          for (let j = 0; j < n; j++) {
            const q = t * (1 + 0.17 * j) + i * 0.37 + j * 0.31, ph = q - Math.floor(q), sd = Math.floor(q), grow = Math.sin(Math.PI * Math.pow(ph, 0.6));
            // the first is at the foot of the trunk; the rest are up in the crown, once the fire has climbed that far
            // (out on the surface of the crown, where they can be seen, and off the top of it)
            const up = j === 0 ? 0.02 : (0.5 + 0.36 * hash(sd, i, 20 + j)) * climb, rad = j === 0 ? 0.5 : T.h * 0.2, an = hash(sd, i, 30 + j) * TAU;
            const hh = (j === 0 ? 3 : ch * 1.4) * (0.55 + 0.45 * grow) * env, ww = (j === 0 ? 2 : ch * 0.85) * (n < 6 ? 1.25 : 1);
            flame(T.x + Math.cos(an) * rad, T.y + T.h * up, T.z + Math.sin(an) * rad, ww, hh, Math.min(1, grow * 2.5) * env, 1);
          }
          if (dc < 110) decal(T.x, T.y + 0.06, T.z, null, 4.5, 1, 0.2, 0.012, 0.3 * env, 1, 0);
        }
        if (dc < 170 && (!low || !(i & 1))) {
          const q = t * 0.17 + i * 0.61, ph = q - Math.floor(q), sk = smooth(0, 2, u) * (1 - smooth(TREE_BURN + 4, TREE_BURN + 14, u)) * out, g = 0.07 * L + 0.012;
          puff(T.x + WX * ph * 9, T.y + T.h * 0.8 + ph * 16, T.z + WZ * ph * 9, 3 + ph * 7, 3 + ph * 7, g + 0.05 * env, g + 0.015 * env, g, 0.5 * sk * (1 - ph) * Math.min(1, ph * 7), 0, 3);
        }
      }
      // the column of smoke over it, which is how you find a fire from the far side of the arena
      if (t < e.te + 8) {
        const sc = clamp(s, -e.r, e.r), cx = e.x + e.ux * sc, cz = e.z + e.uz * sc, g = 0.06 * L + 0.012, kk = smooth(e.ta, e.ts, t) * (1 - smooth(e.te - 2, e.te + 8, t));
        for (let j = 0; j < 7; j++) {
          const q = t * 0.06 + j / 7, ph = q - Math.floor(q);
          puff(cx + WX * ph * 40 + Math.sin(j * 2.3) * 10, e.y + 8 + ph * 78, cz + WZ * ph * 40 + Math.cos(j * 1.7) * 10, 16 + ph * 38, 16 + ph * 38, g, g, g, 0.5 * kk * (1 - ph) * Math.min(1, ph * 5), 0, 3);
        }
      }
    }
  };

  // ================================================================== CARRION FLOCK
  // Crows wheel over a patch of forest and mob anyone standing in the open under them. A tree overhead (within three
  // and a half metres of a trunk) or deep water is cover; ducking, a raised guard and a swung weapon all buy a little.
  const NB = 210;
  const vict = [null, null, null, null, null, null, null];
  const _b0 = { x: 0, y: 0, z: 0, s: 0 }, _b1 = { x: 0, y: 0, z: 0, s: 0 };
  function exposed(e, c) {
    const dx = c.pos.x - e.x, dz = c.pos.z - e.z;
    return dx * dx + dz * dz < e.r * e.r && !c.swimming && !W.nearestTree(c.pos.x, c.pos.z, 3.5);
  }
  // where bird j is at time t: one of a great wheel of birds all turning the same way over the patch, lower in the
  // middle than at the rim; or (blended in) swirling round the head of whoever it is mobbing
  function bird(e, j, t, o) {
    const h1 = hash(j, 1, e.seed & 1023), h2 = hash(j, 2, 77), h3 = hash(j, 3, 77);
    const drop = smooth(-3, 3, t - e.ts), leave = smooth(e.te, e.te + 7, t);
    const rho = e.r * (0.1 + 0.84 * Math.sqrt(h1)) * (1.25 - 0.25 * drop + 0.9 * leave) * (1 + 0.1 * Math.sin(t * 0.45 + j * 0.9));
    const a = h3 * TAU + (6.5 + 3.5 * h2) / Math.max(9, rho) * t + 0.3 * Math.sin(t * 0.7 + j);
    o.x = e.x + Math.cos(a) * rho; o.z = e.z + Math.sin(a) * rho;
    o.y = Math.max(e.y + 7 + 8 * h2 + 11 * rho / e.r, W.h(o.x, o.z) + 6) + (1 - drop) * 16 + leave * 30 + 1.8 * Math.sin(t * 0.8 + j * 1.7);
    o.s = smooth(e.ta, e.ta + 4, t) * (1 - leave);
    const v = vict[j % 7];
    if (v && j % 3 !== 2) {
      const m = smooth(0, 1, v.mobK);
      if (m > 0) {
        const a2 = t * (4 + 2 * h2) * (j & 1 ? 1 : -1) + h3 * TAU, rr = 0.55 + 1.7 * (0.5 + 0.5 * Math.sin(t * 1.9 + j));
        o.x = lerp(o.x, v.pos.x + Math.cos(a2) * rr, m); o.z = lerp(o.z, v.pos.z + Math.sin(a2) * rr, m);
        o.y = lerp(o.y, v.pos.y + 1.6 + 0.85 * Math.sin(t * 2.7 + j * 2.3), m);
      }
    }
  }
  KIND.flock = {
    prep(e) { e.y = W.h(e.x, e.z); },
    step(e, dt, t, M) {
      const active = t >= e.ts && t <= e.te;
      e.caw = (e.caw || 0) - dt;
      if (e.caw <= 0 && t < e.te + 3) {
        e.caw = active ? 0.3 + Math.random() * 0.7 : 0.7 + Math.random() * 1.3;
        bird(e, (Math.random() * NB) | 0, t, _b0);
        HK.emit('sfx', 'caw', _b0.x, _b0.y, _b0.z);
      }
      for (const c of M.chars) {
        const ex = active && c.alive && exposed(e, c);
        let k = clamp((c.mobK || 0) + (ex ? dt / 1.5 : -dt / 0.7), 0, 1);
        if (c.act.type === 'attack' && k > 0.45) k = 0.45;        // a swing scatters them for a moment
        c.mobK = k;
        if (!c.owned || !ex || k < 1) continue;
        const m = (c.crouch ? 0.6 : 1) * (c.act.type === 'guard' ? 0.6 : 1);
        c.hurt(3 * m * dt, { kind: 'flock', w: 'crows' }, true);
        c.mobT = (c.mobT || 0) - dt;
        if (c.mobT > 0) continue;
        c.mobT = 0.8;
        const a = Math.random() * TAU;
        c.hurt(3 * m, { kind: 'flock', w: 'crows', ax: c.pos.x + Math.sin(a) * 2, az: c.pos.z + Math.cos(a) * 2 });
        HK.emit('fx', 'hit', c.pos.x, c.pos.y + 1.5, c.pos.z, 0, 0.3, 0);
        HK.emit('sfx', 'flutter', c.pos.x, c.pos.y + 1.6, c.pos.z);
        if (c.isLocal && !e.told) { e.told = true; HK.emit('msg', HK.t('The crows are on you. Get under a tree!'), 'bad'); }
      }
    },
    draw(e, t) {
      if (t > e.te + 8) return;
      const M = HK.Match;
      for (let i = 0; i < 7; i++) vict[i] = null;
      for (let i = 0, nv = 0; i < M.chars.length && nv < 7; i++) { const c = M.chars[i]; if (c.mobK > 0.02 && !c.hidden) vict[nv++] = c; }
      const n = lowQ() ? 100 : NB;
      for (let j = 0; j < n && nB < NB; j++) {
        bird(e, j, t, _b0);
        if (_b0.s < 0.03) continue;
        // (one flying past the camera would be a black triangle over the whole picture: they shrink away from 2.6 m, gone at 1.3)
        const cd = Math.hypot(_b0.x - A.eye.x, _b0.y - A.eye.y, _b0.z - A.eye.z);
        if (cd < 1.3) continue;
        const near = Math.min(1, (cd - 1.3) / 1.3);
        bird(e, j, t + 0.06, _b1);
        _f.set(_b1.x - _b0.x, _b1.y - _b0.y, _b1.z - _b0.z);
        if (_f.lengthSq() < 1e-8) _f.set(0, 0, 1);
        _f.normalize();
        _r.set(_f.z, 0, -_f.x);
        if (_r.lengthSq() < 1e-6) _r.set(1, 0, 0);
        _r.normalize(); _u.crossVectors(_f, _r);
        // wings: the tips sit above the body in the model, so squashing it up and down is a wing beat (with glides)
        const hq = hash(j, 5, 1), gl = ((t * 0.4 + hq) % 1) < 0.22 ? 0.22 : 1, flap = Math.sin(t * (17 + 8 * hq) + j) * gl, sc = _b0.s * (1.25 + 0.6 * hq) * near;
        _m.makeBasis(_r.multiplyScalar(sc), _u.multiplyScalar(sc * flap), _f.multiplyScalar(sc)).setPosition(_b0.x, _b0.y, _b0.z);
        birdIM.setMatrixAt(nB++, _m);
      }
    }
  };

  // ================================================================== HUNTING PACK
  // Hounds (ai.js): bigger and blacker than the wolves, let out together a little way from someone. For a minute they
  // run down whoever is nearest on the ground, day or night; after that they are just more wolves in the forest.
  KIND.pack = {
    prep() {},
    step(e, dt, t, M) {
      if (!M.isHost || e.spawned || t < e.ts) return;
      e.spawned = true;
      if (t > e.ts + 20) return;
      let alive = 0;
      for (const c of M.chars) if (c.alive && c.present) alive++;
      const cnt = alive <= 4 ? 2 : alive <= 8 ? 3 : 4;
      for (let k = 0; k < cnt; k++) {
        const id = 'h' + (e.i * 10 + k);
        if (M.byId(id)) continue;
        const a = HK.AI.makeAnimal(id, 'hound', e.x + (Math.random() - 0.5) * 7, e.z + (Math.random() - 0.5) * 7, true);
        a.ai.pack = 40 + e.i; a.ai.hunt = e.te; a.ai.hx = e.x; a.ai.hz = e.z;
        M.addAnimal(a);
      }
      HK.emit('sfx', 'howl', e.x, e.y + 1, e.z);
    },
    draw() {}
  };

  // ================================================================== GALE
  // A wind gets up over a patch of forest and brings trees down. A tree that is going creaks and rocks for two seconds,
  // with a band of light on the ground where it will land, then goes over with the wind: slowly, then fast. The trunk
  // crushes, the crown knocks you flat, and anyone up it comes down with it. Open ground is safe (the opposite of the
  // crows), and so is the side of a trunk the wind comes from. What falls stays down for the rest of the match: logs to
  // step or jump over, and fewer trees to climb. The trees that go on their own are worked out from the event's seed,
  // so every browser fells the same ones at the same moments; the ones that go for somebody are picked by the browser
  // that looks after that contender and sent to the others (event 'zp', see mark()).
  const ROCK = 2.1, DROP = 1.45;
  const galeK = (e, t) => smooth(Math.min(e.ta + 3, e.ts - 0.5), e.ts, t) * (1 - smooth(e.te - 3, e.te + 7, t));
  // add a tree to the gale's list (kept in time order: aimed ones arrive late); null if it is down or already going
  function addFall(e, tr, ux, uz, at, aim) {
    if (!tr || !e.falls || tr.elder || W.isFelled(tr) || tr.galeF) return null;
    const L = tr.h * 0.92, gb = W.h(tr.x, tr.z), gt = W.h(tr.x + ux * L, tr.z + uz * L);
    const f = { tr, ux, uz, t0: at - ROCK - DROP, t1: at - DROP, t2: at, st: 0, aim, done: false,
      end: Math.acos(clamp((gt - gb + 0.55) / L, -0.42, 0.42)), len: tr.h * 0.66, crown: tr.h * (tr.type === 'pine' ? 0.15 : 0.21) };
    tr.galeF = f;
    const F = e.falls;
    let k = F.length;
    while (k > e.fi && F[k - 1].t2 > at) k--;
    F.splice(k, 0, f);
    return f;
  }
  // where a falling tree reaches: 2 under the trunk, 1 under the crown, 0 clear of it
  function underFall(f, x, z, pad) {
    const dx = x - f.tr.x, dz = z - f.tr.z, s = dx * f.ux + dz * f.uz, q = Math.abs(dx * f.uz - dz * f.ux);
    if (s > 0.2 - pad && s < f.len && q < f.tr.r + 0.5 + pad) return 2;
    if (s > f.len * 0.72 && s < f.tr.h * 1.02 + pad && q < f.crown + pad) return 1;
    return 0;
  }
  // a tree going (or about to) that would come down on (x, z)
  function fallOver(e, x, z, t, pad) {
    const F = e.falls;
    if (!F) return null;
    for (let i = e.fi; i < F.length; i++) {
      const f = F[i];
      if (f.t0 > t + 0.4) break;
      if (f.st < 3 && underFall(f, x, z, pad)) return f;
    }
    return null;
  }
  A.fallOver = (x, z, t) => { for (const e of events) if (e.kind === 'gale' && e.placed && !e.done) { const f = fallOver(e, x, z, t, 0); if (f) return f; } return null; };
  // is there room for it to fall that way, without going through another trunk?
  function roomToFall(tr, a) {
    const ux = Math.cos(a), uz = Math.sin(a), o = tr.r + 0.5;
    W.ray(tr.x + ux * o, tr.y + 1.6, tr.z + uz * o, ux, 0, uz, tr.h * 0.8, 0.25, 0.5);
    return W.rayKind !== 'tree' && W.rayKind !== 'log';
  }
  // for somebody standing at c: a tree the wind could bring down on top of them (one that stands upwind of them,
  // within its height). Out in the open, or on the windward side of the trees, there is none.
  function aimTree(e, c) {
    let best = null, bs = -1e9;
    const x = c.pos.x, z = c.pos.z;
    for (const tr of W.trees) {
      const dx = x - tr.x, dz = z - tr.z;
      if (Math.abs(dx) > 16 || Math.abs(dz) > 16 || tr.elder || tr.galeF || W.isFelled(tr)) continue;
      const d = Math.hypot(dx, dz);
      if (d < 1.2 || d > tr.h * 0.85) continue;
      const cs = (dx * e.ux + dz * e.uz) / d;
      if (cs < 0.68) continue;
      const ex = tr.x - e.x, ez = tr.z - e.z;
      if (ex * ex + ez * ez > (e.r + 4) * (e.r + 4)) continue;
      const sc = cs - 0.35 * d / tr.h;
      if (sc > bs) { bs = sc; best = tr; }
    }
    return best;
  }
  // it starts to go: anyone in its branches comes down with it
  function topple(f, M) {
    const tr = f.tr;
    W.unroot(tr);
    HK.emit('sfx', 'crack', tr.x, tr.y + 2, tr.z);
    for (const c of M.chars) {
      if (!c.owned || !c.alive) continue;
      const up = (c.climb && c.climb.tree === tr) || (c.pos.y > tr.y + 2 && Math.hypot(c.pos.x - tr.x, c.pos.z - tr.z) < tr.perchR + 0.4);
      if (!up) continue;
      // flung off to the side it is leaning from (the side away from the trunk's road), not under it
      const q = (c.pos.x - tr.x) * f.uz - (c.pos.z - tr.z) * f.ux, sd = q >= 0 ? 1 : -1;
      c.climb = null; c.grounded = false; c.onPlat = false;
      c.hurt(20, { kind: 'tree', w: 'tree', ax: tr.x - f.ux, az: tr.z - f.uz });
      c.vel.set(f.uz * sd * 4.4 + f.ux * 1.2, 2.4, -f.ux * sd * 4.4 + f.uz * 1.2);
      if (c.isLocal) HK.emit('msg', HK.t('The tree is going over, and you with it!'), 'bad');
    }
  }
  // it lands
  function land(f, M, t) {
    const tr = f.tr;
    W.fellTree(tr, f.ux, f.uz, f.end);
    if (t - f.t2 > 0.6) return;                       // long gone (a browser that joined late, or a late message)
    const mx = tr.x + f.ux * tr.h * 0.55, mz = tr.z + f.uz * tr.h * 0.55;
    HK.emit('sfx', 'crash', mx, W.h(mx, mz) + 1, mz);
    for (let d = 1.2; d < tr.h * 0.95; d += 2.4) { const x = tr.x + f.ux * d, z = tr.z + f.uz * d; HK.emit('fx', d < f.len ? 'dust' : 'wood', x, W.h(x, z) + 0.5, z); }
    const cam = HK.Game.camera.position;
    if (Math.hypot(cam.x - mx, cam.z - mz) < 24) HK.Game.feedback('small');
    for (const c of M.chars) {
      if (!c.owned || !c.alive || c.pos.y - W.h(c.pos.x, c.pos.z) > 3.5) continue;
      const u = underFall(f, c.pos.x, c.pos.z, 0);
      if (!u) continue;
      c.hurt(u === 2 ? 72 : 24, { kind: 'tree', w: 'tree', ax: c.pos.x - f.ux, az: c.pos.z - f.uz });
      if (c.alive && !c.swimming) HK.Combat.setAct(c, 'stagger', { dur: u === 2 ? 1.1 : 0.6 });
      if (c.isLocal) HK.emit('msg', HK.t(u === 2 ? 'Crushed by a falling trunk! Watch for the band of light on the ground.' : 'The branches knock you flat. Get out from under the trees.'), 'bad');
    }
  }
  // how far over it is at t (radians from upright): rocking, falling, then a bounce as it lands
  function tipAt(f, t) {
    if (t < f.t1) { const u = (t - f.t0) / ROCK; return Math.max(0, 0.03 * u + (0.012 + 0.04 * u) * Math.sin((t - f.t0) * 9.5)); }
    if (t < f.t2) { const a0 = Math.max(0, 0.03 + 0.052 * Math.sin(ROCK * 9.5)); return a0 + (f.end - a0) * Math.pow((t - f.t1) / DROP, 2.3); }
    const u = t - f.t2;
    return f.end - 0.08 * Math.exp(-u * 6) * Math.abs(Math.sin(u * 15));
  }
  const _gn = { nx: 0, ny: 1, nz: 0 };
  function groundN(x, z) { W.normal(x, z, _n); _gn.nx = _n.x; _gn.ny = _n.y; _gn.nz = _n.z; return _gn; }
  KIND.gale = {
    prep(e) {
      const r = HK.rng(e.seed), a = r() * TAU;
      e.ux = Math.cos(a); e.uz = Math.sin(a);         // the way it blows, and the way the trees go
      e.falls = []; e.fi = 0; e.y = W.h(e.x, e.z);
      const cand = [];
      for (const tr of W.trees) { const dx = tr.x - e.x, dz = tr.z - e.z; if (dx * dx + dz * dz < e.r * e.r * 0.8 && !tr.elder && !W.isFelled(tr) && !tr.galeF) cand.push(tr); }
      for (let k = cand.length - 1; k > 0; k--) { const j = Math.floor(r() * (k + 1)), x = cand[k]; cand[k] = cand[j]; cand[j] = x; }
      const n = Math.min(Math.round(cand.length * 0.24), 16), span = e.te - e.ts - 7;
      for (let k = 0; k < n; k++) {
        const tr = cand[k], at = e.ts + 4 + span * (k + r() * 0.8) / n;
        let fa = a + r.range(-0.35, 0.35);
        for (const da of [0, 0.3, -0.3, 0.6, -0.6]) if (roomToFall(tr, fa + da)) { fa += da; break; }
        addFall(e, tr, Math.cos(fa), Math.sin(fa), at, false);
      }
    },
    step(e, dt, t, M) {
      const F = e.falls, k = galeK(e, t);
      while (e.fi < F.length && F[e.fi].st === 3) e.fi++;
      for (let i = e.fi; i < F.length; i++) {
        const f = F[i];
        if (f.t0 > t) break;
        if (f.st === 0) { f.st = 1; if (t < f.t1) HK.emit('sfx', 'creak', f.tr.x, f.tr.y + 5, f.tr.z); }
        if (f.st === 1 && t >= f.t1) { f.st = 2; topple(f, M); }
        if (f.st === 2 && t >= f.t2) { f.st = 3; land(f, M, t); }
      }
      if (t < e.ts || t > e.te) return;
      for (const c of M.chars) {
        if (!c.owned || !c.alive) continue;
        const dx = c.pos.x - e.x, dz = c.pos.z - e.z;
        if (dx * dx + dz * dz > e.r * e.r) { c.galeT = 0; continue; }
        // the wind leans on you (less if you duck)
        if (!c.climb && !c.onPlat && !c.swimming && !c.sleeping && k > 0.3) {
          const g = k * 0.7 * (0.55 + 0.45 * Math.sin(t * 1.3 + (e.seed & 7))) * (c.crouch ? 0.3 : 1);
          c.pos.x += e.ux * g * dt; c.pos.z += e.uz * g * dt;
        }
        // and every few seconds it brings a tree down on somebody, if there is one that could reach them
        if (t > e.te - 5) continue;
        if (!(c.galeT > 0)) { c.galeT = 2 + Math.random() * 3; continue; }
        if ((c.galeT -= dt) > 0) continue;
        c.galeT = 5 + Math.random() * 4;
        const tr = aimTree(e, c);
        if (!tr) continue;
        const ang = HK.r2(Math.atan2(c.pos.z - tr.z, c.pos.x - tr.x)), at = HK.r2(t + ROCK + DROP);
        A.mark(e.i, tr.i, ang, at);
        M.netEvent(['zp', e.i, tr.i, ang, at]);
      }
    },
    draw(e, t, cam) {
      const k = galeK(e, t), dc = Math.hypot(cam.x - e.x, cam.z - e.z);
      if (k > 0.002) {
        W.galeU.uGale.value.set(e.x, e.z, e.r, k); W.galeU.uGaleD.value.set(e.ux, e.uz); W.galeU.uGaleT.value = t;
        A.gale = Math.max(A.gale, k * smooth(e.r + 45, e.r - 6, dc));
      }
      const L = lightK(), F = e.falls;
      // the trees that are going: rocking, falling, landing; and a band of light where each will land
      for (let i = Math.max(0, e.fi - 4); i < F.length; i++) {
        const f = F[i], tr = f.tr;
        if (f.t0 > t) break;
        if (t > f.t2 + 0.7) { if (!f.done && f.st === 3) { f.done = true; W.tipTree(tr, f.ux, f.uz, f.end); } continue; }
        if (Math.hypot(cam.x - tr.x, cam.z - tr.z) > 190) continue;
        W.tipTree(tr, f.ux, f.uz, tipAt(f, t));
        if (t < f.t2 && Math.hypot(cam.x - tr.x, cam.z - tr.z) < 130) {
          const p = clamp((t - f.t0) / (ROCK + DROP), 0, 1), fk = 0.72 + 0.28 * Math.sin(t * (9 + 16 * p) + i), al = (0.4 + 0.5 * p) * fk, w = tr.r + 0.55;
          for (let d = 0.7; d < f.len; d += 1.0) { const x = tr.x + f.ux * d, z = tr.z + f.uz * d; decal(x, W.h(x, z) + 0.06, z, groundN(x, z), w, 1, 0.58, 0.16, al, 1, 0); }
          for (let d = f.len * 0.85; d < tr.h; d += 1.5) { const x = tr.x + f.ux * d, z = tr.z + f.uz * d; decal(x, W.h(x, z) + 0.06, z, groundN(x, z), f.crown * 0.9, 1, 0.58, 0.16, al * 0.5, 1, 0); }
          // sparks drifting up along both edges of it (they read from further off than the light on the ground)
          for (let d = 0.9, j = 0; d < tr.h; d += 1.3, j++) {
            const ww = d < f.len ? w : f.crown * 0.9, q = t * 1.7 + j * 0.37, ph = q - Math.floor(q), sd = j & 1 ? 1 : -1;
            const x = tr.x + f.ux * d + f.uz * ww * sd, z = tr.z + f.uz * d - f.ux * ww * sd, sz = 0.16 + 0.18 * p;
            puff(x, W.h(x, z) + 0.15 + ph * 1.1, z, sz, sz, 1, 0.68, 0.28, (0.35 + 0.6 * p) * (1 - ph) * fk, 1, 0);
          }
          // leaves shaken loose
          for (let j = 0; j < 5; j++) {
            const q = (t - f.t0) * 0.6 + j / 5, ph = q - Math.floor(q), h0 = tr.y + tr.h * 0.72;
            puff(tr.x + Math.sin(j * 2.3 + i) * f.crown * 0.6 + e.ux * ph * 3, h0 - ph * tr.h * 0.55, tr.z + Math.cos(j * 1.7 + i) * f.crown * 0.6 + e.uz * ph * 3, 0.2, 0.2, 0.2 * L, 0.33 * L, 0.1 * L, 0.9 * (1 - ph), 0, 0);
          }
        }
      }
      // torn-up ground where the roots came out (fading once the gale has long passed)
      const rootA = 0.85 * (1 - smooth(e.te + 18, e.te + 30, t));
      if (rootA > 0.01) for (let i = 0; i < e.fi && i < F.length; i++) {
        const tr = F[i].tr;
        if (Math.abs(cam.x - tr.x) > 110 || Math.abs(cam.z - tr.z) > 110) continue;
        decal(tr.x - F[i].ux * 0.4, tr.y + 0.05, tr.z - F[i].uz * 0.4, groundN(tr.x, tr.z), tr.r * 3.2, 0.07, 0.05, 0.03, rootA, 0, 0.3, 4);
      }
      // the wind itself: leaves and grit streaming across the patch
      if (k < 0.02 || dc > e.r + 90) return;
      const R = e.r + 8, px = -e.uz, pz = e.ux, n = lowQ() ? 50 : 110;
      for (let j = 0; j < n; j++) {
        const h1 = hash(j, 1, 41), h2 = hash(j, 2, 41), h3 = hash(j, 3, 41), sp = 7 + 7 * h3;
        const s = ((t * sp + h1 * 2 * R) % (2 * R)) - R, l = (h2 * 2 - 1) * R;
        if (s * s + l * l > R * R) continue;
        const x = e.x + e.ux * s + px * l + Math.sin(t * 3.1 + j) * 0.6, z = e.z + e.uz * s + pz * l + Math.cos(t * 2.7 + j) * 0.6;
        if (Math.abs(x - cam.x) > 70 || Math.abs(z - cam.z) > 70) continue;
        const y = W.h(x, z) + 0.25 + h1 * h1 * 7 + 0.7 * Math.sin(t * 2.4 + j * 1.3), a = k * 0.95 * smooth(R, R - 8, Math.hypot(s, l));
        const c3 = j % 3, sz = 0.13 + 0.1 * h3;
        puff(x, y, z, sz, sz * 0.7, (c3 === 0 ? 0.24 : c3 === 1 ? 0.56 : 0.36) * L, (c3 === 0 ? 0.36 : c3 === 1 ? 0.47 : 0.23) * L, (c3 === 0 ? 0.1 : c3 === 1 ? 0.14 : 0.1) * L, a, 0, 0);
      }
      for (let j = 0; j < 12; j++) {
        const h1 = hash(j, 4, 43), h2 = hash(j, 5, 43), s = ((t * 6 + h1 * 2 * R) % (2 * R)) - R, l = (h2 * 2 - 1) * R * 0.8;
        if (s * s + l * l > R * R) continue;
        const x = e.x + e.ux * s + px * l, z = e.z + e.uz * s + pz * l;
        if (Math.abs(x - cam.x) > 80 || Math.abs(z - cam.z) > 80) continue;
        const sz = 3 + 2 * h2, g = 0.42 * L;
        puff(x, W.h(x, z) + sz * 0.3, z, sz, sz * 0.5, g, g * 0.92, g * 0.8, 0.1 * k * smooth(R, R - 10, Math.hypot(s, l)), 0, 3);
      }
    }
  };

  // ================================================================== STAMPEDE
  // A herd of wild oxen, maddened by the arena, thunders across the patch in three groups, one after another, each down
  // its own lane (the first straight through the middle, where somebody was standing). The ground shakes and dust
  // rises where they are coming from, and a band of light shows each group's lane a few seconds before it arrives.
  // Anyone in the way is trampled and thrown. Up a tree, up on a rock, in deep water, tucked in right behind a big rock
  // or a thick trunk (the herd parts round it, and closes up again a few steps further on), or simply out of the lane,
  // you are safe. Every beast's road is worked out from the event's seed and the lie of the land (the trees, rocks and
  // stones it swerves round are the same in every browser), so nothing is sent: each browser tramples only the
  // characters it looks after, and draws the herd for itself.
  const HERD_V = 9, HERD_IN = 50, HERD_N = 3;       // a gallop (m/s); how far outside the patch each group starts
  const BODY_BACK = 1.2, BODY_FRONT = 1.6, BODY_W = 0.95;   // where a beast hits you: from its rump to its horns, and how wide
  const TRAMPLE = 36;                                         // what being caught by a group costs (once a group)
  const LEE_R = 0.8;                                          // a rock or trunk this wide leaves a safe pocket behind it
  const SWIM_Y = W.WATER_Y - 1.05;                            // in deep water they swim, the back just out of it
  // the solid things it swerves round, in the patch's own frame (s along the way it runs, l across it). Trees, rocks
  // and stones only: never logs or crates, which come and go during a match and so might not be in every browser yet.
  function herdObstacles(e) {
    const o = [], R = e.r, S = R + HERD_IN + 8, Lm = R * 0.5 + 14;
    for (const c of W.colliders) {
      if (c.kind !== 'tree' && c.kind !== 'rock' && c.kind !== 'stone') continue;
      const dx = c.x - e.x, dz = c.z - e.z, s = dx * e.ux + dz * e.uz, l = -dx * e.uz + dz * e.ux;
      if (Math.abs(s) < S && Math.abs(l) < Lm) o.push({ s, l, r: c.r });
    }
    return o.sort((a, b) => a.s - b.s);
  }
  // a beast's road: how far across the lane it is (l) every metre along it, from where it starts to where it leaves.
  // It is the cheapest road (found by a small search over a grid across the lane, a metre at a time) that keeps near
  // its own line, swerves no more than about 40 degrees, keeps inside the lane that is lit for it, and never runs into
  // anything solid: each trunk, rock and stone is out of bounds, as wide as a beast either side, from a step before its
  // front to a step past its back (a few steps past a big one, so there is a sheltered pocket right behind it). Where
  // there is no way through, it swerves out of the lane sooner than run through something (it only tramples inside the
  // lane, though). It also keeps out of the way of the beasts beside it whose roads are found already, so they don't
  // run through each other where the herd squeezes past something. Then the grid's steps are smoothed away and a
  // little weave is added. In deep water they swim.
  // The search takes a moment, so the roads are found a few at a time while the ground shakes (herdWarm), or all at
  // once for a group that is needed before then (herdReady).
  const HG_D = 0.4, HG_N = 45, HG_M = 2, HG_SM = 0.36, HG_DV = 0.02, HG_MG = 0.2;   // cell width, cells, most cells aside a metre, costs
  function herdPath(e, w, bi) {
    const b = w.b[bi], n = Math.ceil(w.s1 - w.s0) + 3, P = new Float32Array(n), base = w.off + b.lat, mid = (HG_N - 1) / 2;
    const blk = new Uint8Array(n * HG_N), band = new Float32Array(HG_N), edge = w.hw - BODY_W, near = new Float32Array(n * HG_N);
    let any = false;
    for (let j = 0; j < HG_N; j++) { const out = Math.abs(base + (j - mid) * HG_D - w.off) - edge; if (out > 0) { band[j] = 400 * (out + 0.3); any = true; } }
    for (const o of w.obs) {
      const big = o.r >= LEE_R, c = o.r + (big ? BODY_W - 0.05 + HG_MG : 0.75) + b.wv;      // (a thin trunk: just clear of its flank)
      const ka = Math.max(0, Math.ceil(o.s - o.r - BODY_FRONT - w.s0)), kb = Math.min(n - 1, Math.floor(o.s + o.r + (big ? 3 : BODY_BACK) - w.s0));
      const ja = Math.max(0, Math.ceil((o.l - c - base) / HG_D + mid)), jb = Math.min(HG_N - 1, Math.floor((o.l + c - base) / HG_D + mid));
      if (ka > kb || ja > jb) continue;
      any = true;
      for (let k = ka; k <= kb; k++) blk.fill(1, k * HG_N + ja, k * HG_N + jb + 1);
    }
    // the ones already on their roads alongside it (a body length or less ahead or behind): room for each other
    for (let j = 0; j < bi; j++) {
      const o = w.b[j], d = b.lag - o.lag, rad = 1.25 * (1 - smooth(1.6, 2.8, Math.abs(d)));
      if (rad < 0.05 || !o.path) continue;
      const dk = Math.round(d);
      any = true;
      for (let k = Math.max(0, -dk); k < Math.min(n, n - dk); k++) {
        const rel = o.path[k + dk] - base - b.wv * Math.sin(b.wf * (w.s0 + k) + b.wp);      // where it is, in this one's cells
        const c0 = Math.max(0, Math.ceil((rel - rad) / HG_D + mid)), c1 = Math.min(HG_N - 1, Math.floor((rel + rad) / HG_D + mid));
        for (let c = c0; c <= c1; c++) { const q = 1 - Math.abs((c - mid) * HG_D - rel) / rad; near[k * HG_N + c] += 1200 * q * q; }
      }
    }
    if (any) {
      let cost = new Float32Array(HG_N), nxt = new Float32Array(HG_N);
      const back = new Int8Array(n * HG_N);
      for (let j = 0; j < HG_N; j++) { const d = (j - mid) * HG_D; cost[j] = HG_DV * d * d + band[j] + blk[j] * 1e4 + near[j]; }
      for (let k = 1; k < n; k++) {
        const row = k * HG_N;
        for (let j = 0; j < HG_N; j++) {
          let best = 1e30, bd = 0;
          for (let d = -HG_M; d <= HG_M; d++) { const i = j + d; if (i < 0 || i >= HG_N) continue; const c = cost[i] + HG_SM * d * d; if (c < best) { best = c; bd = d; } }
          const dl = (j - mid) * HG_D;
          nxt[j] = best + HG_DV * dl * dl + band[j] + blk[row + j] * 1e4 + near[row + j];
          back[row + j] = bd;
        }
        const tmp = cost; cost = nxt; nxt = tmp;
      }
      let j = 0;
      for (let i = 1; i < HG_N; i++) if (cost[i] < cost[j]) j = i;
      for (let k = n - 1; k >= 0; k--) { P[k] = (j - mid) * HG_D; if (k) j += back[k * HG_N + j]; }
      for (let it = 0; it < 3; it++) { let a = P[0], m = P[1]; for (let k = 1; k < n - 1; k++) { const c = P[k + 1]; P[k] = (a + 2 * m + c) / 4; a = m; m = c; } }
    }
    for (let k = 0; k < n; k++) P[k] += base + b.wv * Math.sin(b.wf * (w.s0 + k) + b.wp);
    return P;
  }
  function herdWarm(e, k) {
    for (const w of e.waves) for (let i = 0; i < w.b.length; i++) if (!w.b[i].path) { w.b[i].path = herdPath(e, w, i); e.todo--; if (--k <= 0) return; }
  }
  function herdReady(e, w) {
    if (w.ready) return;
    for (let i = 0; i < w.b.length; i++) if (!w.b[i].path) { w.b[i].path = herdPath(e, w, i); e.todo--; }
    w.ready = true;
  }
  // tucked in right behind something big (a rock, a stone, a great trunk): the herd parts round it, so nothing there
  // is trampled, whatever a road that had to squeeze between two things close together did
  function herdLee(e, s, l) {
    for (const o of e.obs) {
      if (o.s > s) break;
      if (o.r >= LEE_R && s - o.s < o.r + 1.6 && Math.abs(l - o.l) < o.r - 0.15) return true;
    }
    return false;
  }
  // where a beast is across the lane when it is s metres along, and which way its road bends there (dl/ds)
  function herdL(w, b, s) {
    const P = b.path, u = clamp(s - w.s0, 0, P.length - 1.001), k = Math.floor(u), f = u - k;
    _hl.l = P[k] + (P[k + 1] - P[k]) * f; _hl.d = P[k + 1] - P[k];
    return _hl;
  }
  const _hl = { l: 0, d: 0 };
  const herdS = (w, b, t) => w.s0 + w.v * (t - w.t0) - b.lag;
  // the group whose lane (x, z) is in, that is on its way there or going past (pad: metres either side of the lane)
  function herdLane(e, x, z, t, pad, ahead) {
    if (!e.waves) return null;
    const dx = x - e.x, dz = z - e.z, s = dx * e.ux + dz * e.uz, l = -dx * e.uz + dz * e.ux;
    for (const w of e.waves) {
      if (Math.abs(l - w.off) > w.hw + pad) continue;
      const tl = w.t0 + (s - w.s0) / w.v, tt = tl + w.len / w.v;
      if (t > tl - (ahead || 7) && t < tt + 0.6) return w;
    }
    return null;
  }
  // for the HUD: how long until the group whose lane (x, z) is in gets there (null when it is in no lane still to come)
  A.herdAt = function (e, x, z, t) {
    const w = herdLane(e, x, z, t, 0, 60);
    if (!w) return null;
    return w.t0 + ((x - e.x) * e.ux + (z - e.z) * e.uz - w.s0) / w.v - t;
  };
  // the beasts we draw: plain objects the animals' code knows how to pose and draw (fauna.js), made when first seen
  // and kept for the stampede after next (the same place in the herd gets the same beast, bull or cow)
  const herdDraw = A.herdDraw = { list: [], n: 0 }, herdPool = {};
  function herdBeast(b, x, y, z) {
    if (b.a) return b.a;
    let a = herdPool[b.slot];
    if (!a) { a = herdPool[b.slot] = { id: 'ox' + b.slot, kind: 'ox', isAnimal: true, alive: true, hidden: false, pos: new THREE.Vector3(x, y, z), yaw: 0, ai: null, d2: 0, swimY: SWIM_Y }; HK.Fauna.init(a); }
    a.pos.set(x, y, z); a.lastT = null;
    return (b.a = a);
  }
  KIND.herd = {
    prep(e) {
      const r = HK.rng(e.seed), R = e.r;
      e.y = W.h(e.x, e.z);
      // the way it runs: of eight headings, the one that crosses the least water (and stays in the arena)
      const a0 = r() * TAU;
      let best = a0, bw = 1e9;
      for (let k = 0; k < 8; k++) {
        const a = a0 + k * TAU / 8, ux = Math.cos(a), uz = Math.sin(a);
        let wet = 0;
        for (let s = -R - 24; s <= R + 24; s += 4) for (let l = -R * 0.5; l <= R * 0.5 + 0.1; l += R * 0.25) {
          const x = e.x + ux * s - uz * l, z = e.z + uz * s + ux * l;
          if (W.h(x, z) < W.WATER_Y - 0.4 || Math.hypot(x, z) > W.PLAY_R - 6) wet++;
        }
        if (wet < bw) { bw = wet; best = a; }
      }
      e.ux = Math.cos(best); e.uz = Math.sin(best);
      const obs = e.obs = herdObstacles(e), gap = 10;
      e.waves = []; e.todo = 0;
      let side = r() < 0.5 ? 1 : -1;
      for (let k = 0; k < HERD_N; k++) {
        const off = k === 0 ? r.range(-0.08, 0.08) * R : side * r.range(0.28, 0.46) * R;
        if (k) side = -side;
        const cols = r() < 0.5 ? 4 : 5, rows = r() < 0.4 ? 4 : 5;
        const w = { t0: e.ts + 0.5 + k * gap, off, v: HERD_V * r.range(0.96, 1.04), b: [], s0: -R - HERD_IN, s1: R + HERD_IN, hw: cols * 1.05 + 1.3, len: rows * 2.9 + 1.5 };
        for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
          if (r() < 0.26 && i > 0) continue;            // gaps in the herd (never in its front rank)
          w.b.push({ lat: (j - (cols - 1) / 2) * 2.1 + (i % 2 ? 1.05 : 0) - 0.5 + r.range(-0.3, 0.3), lag: i * 2.9 + r.range(0, 0.9),
            wv: r.range(0.15, 0.4), wf: r.range(0.16, 0.3), wp: r() * TAU, slot: (e.i & 1) + '.' + k + '.' + i + '.' + j, a: null, path: null });
        }
        w.t1 = w.t0 + (w.s1 - w.s0 + w.len) / w.v;
        w.obs = obs.filter(o => Math.abs(o.l - off) < w.hw + o.r + 11);     // all a beast of this group could come near
        e.todo += w.b.length;
        e.waves.push(w);
      }
    },
    step(e, dt, t, M) {
      const W0 = e.waves;
      if (e.todo > 0) herdWarm(e, 2);
      if (!W0 || t < W0[0].t0 || t > W0[W0.length - 1].t1) return;
      const im = e.imm || (e.imm = {});
      for (const c of M.chars) {
        if (!c.owned || !c.alive || im[c.id] > t) continue;          // (trampled by this group already: the rest goes over)
        // up a tree, up on a rock or the dais, or swimming: out of reach
        if (c.climb || c.swimming || c.pos.y - W.h(c.pos.x, c.pos.z) > 1.25) continue;
        const dx = c.pos.x - e.x, dz = c.pos.z - e.z, s = dx * e.ux + dz * e.uz, l = -dx * e.uz + dz * e.ux;
        if (herdLee(e, s, l)) continue;
        let hit = null;
        for (const w of W0) {
          if (t < w.t0 || t > w.t1 || Math.abs(l - w.off) > w.hw + 0.3) continue;     // (outside the lit lane: safe)
          herdReady(e, w);
          for (const b of w.b) {
            const sb = herdS(w, b, t), ds = s - sb;
            if (sb < w.s0 || sb > w.s1 || ds < -BODY_BACK || ds > BODY_FRONT) continue;
            const hl = herdL(w, b, sb);
            if (Math.abs(l - hl.l) < BODY_W) { hit = { w, b, side: l >= hl.l ? 1 : -1 }; break; }
          }
          if (hit) break;
        }
        if (!hit) continue;
        // trampled: knocked flat and thrown along and out toward the nearer edge of the lane. Once a group: the rest of
        // it goes over you, until the last of it is past where you are.
        const w = hit.w, rel = l - w.off, sd = Math.abs(rel) > 0.3 ? Math.sign(rel) : hit.side, px = -e.uz, pz = e.ux;
        im[c.id] = w.t0 + (s - w.s0 + w.len + 2.5) / w.v + 0.4;
        c.hurt(TRAMPLE, { kind: 'herd', w: 'herd', ax: c.pos.x - e.ux * 2, az: c.pos.z - e.uz * 2 });
        HK.emit('sfx', 'trample', c.pos.x, c.pos.y + 0.8, c.pos.z);
        if (c.alive && !c.swimming) {
          HK.Combat.setAct(c, 'stagger', { dur: 0.9 });
          c.vel.set(e.ux * 3.5 + px * sd * 5.5, 4, e.uz * 3.5 + pz * sd * 5.5); c.grounded = false;
        }
        if (c.isLocal) { HK.Game.feedback('large'); HK.emit('msg', HK.t('Trampled! Get out of the lane, up a tree, or tuck in right behind a big rock.'), 'bad'); }
      }
    },
    draw(e, t, cam) {
      const W0 = e.waves, L = lightK(), R = e.r, fx = e.ux, fz = e.uz, px = -e.uz, pz = e.ux;
      if (!W0) return;
      const dcE = Math.hypot(cam.x - e.x, cam.z - e.z);
      // before the first group comes: dust going up beyond the patch, where they are coming from, and a rumble
      if (t < W0[0].t0 + 2 && dcE < R + 220) {
        const k = smooth(e.ta + 2, e.ts, t) * (1 - smooth(W0[0].t0 + 1, W0[0].t0 + 2, t));
        for (let j = 0; j < 14; j++) {
          const q = t * 0.25 + j / 14, ph = q - Math.floor(q), l = (hash(j, 1, 61) * 2 - 1) * R * 0.6, s = -R - HERD_IN - 8 - hash(j, 2, 61) * 22;
          const x = e.x + fx * s + px * l, z = e.z + fz * s + pz * l, sz = 4 + ph * 7, g = 0.5 * L;
          puff(x, W.h(x, z) + 1 + ph * 7, z, sz, sz * 0.7, g, g * 0.84, g * 0.64, 0.35 * k * Math.sin(Math.PI * ph), 0, 3);
        }
        A.herd = Math.max(A.herd, 0.35 * k * smooth(R + 200, R, dcE));
      }
      for (let wi = 0; wi < W0.length; wi++) {
        const w = W0[wi];
        if (t < w.t0 - 3.5 || t > w.t1 + 1) continue;
        const sLead = w.s0 + w.v * (t - w.t0), sTail = sLead - w.len, ox = e.x + px * w.off, oz = e.z + pz * w.off;
        // the lane, lit ahead of the group: two lines of light along its edges, pulsing faster as the herd gets near
        if (dcE < R + 140 && sLead < R + 2) {
          const fk = 0.75 + 0.25 * Math.sin(t * 7 + wi * 2), a0 = 0.6 * smooth(w.t0 - 3.5, w.t0 - 1.5, t);
          for (let s = Math.max(-R - 2, Math.ceil((sLead + 1) / 2.5) * 2.5); s <= R + 2; s += 2.5) {
            if (s * s + w.off * w.off > (R + 4) * (R + 4)) continue;
            const near = smooth(30, 4, s - sLead), al = a0 * fk * (0.55 + 0.45 * near);
            for (const sd of [-1, 1]) {
              const x = ox + fx * s + px * sd * w.hw, z = oz + fz * s + pz * sd * w.hw;
              if (Math.abs(x - cam.x) > 140 || Math.abs(z - cam.z) > 140) continue;
              decal(x, W.h(x, z) + 0.06, z, groundN(x, z), 0.9, 1, 0.62, 0.22, al, 1, 0);
            }
            if ((s | 0) % 5 === 0) { const x = ox + fx * s, z = oz + fz * s; if (Math.abs(x - cam.x) < 140 && Math.abs(z - cam.z) < 140) decal(x, W.h(x, z) + 0.05, z, groundN(x, z), w.hw * 0.95, 1, 0.55, 0.2, al * 0.16, 1, 0); }
          }
        }
        if (t < w.t0) continue;
        // the beasts
        herdReady(e, w);
        let nearD = 1e9;
        for (let bi = 0; bi < w.b.length; bi++) {
          const b = w.b[bi], s = herdS(w, b, t);
          if (s < w.s0 || s > w.s1) continue;
          const hl = herdL(w, b, s), l = hl.l, x = e.x + fx * s + px * l, z = e.z + fz * s + pz * l, dx = x - cam.x, dz = z - cam.z, d2 = dx * dx + dz * dz;
          if (d2 < nearD) nearD = d2;
          if (d2 > 160 * 160) continue;
          const y = Math.max(W.h(x, z), SWIM_Y), a = herdBeast(b, x, y, z);
          if (a.lastT == null || Math.abs(t - a.lastT) > 0.5) a.fa.lx = null;
          a.lastT = t;
          a.pos.set(x, y, z); a.yaw = Math.atan2(fx + px * hl.d, fz + pz * hl.d); a.moveAmt = 1; a.runAmt = 1; a.d2 = d2;
          HK.Fauna.solve(a, Math.min(drawDt, 0.05));
          if (herdDraw.n < 64) herdDraw.list[herdDraw.n++] = a;
          // dust kicked up behind it, and a splash in the shallows
          if (d2 < 120 * 120) {
            const wet = W.waterDepth(x, z) > 0.08;
            for (let j = 0; j < 2; j++) {
              const q = t * 1.4 + j * 0.5 + b.wp, ph = q - Math.floor(q), bx = x - fx * (0.8 + ph * 4.5) + px * (j - 0.5) * 0.8, bz = z - fz * (0.8 + ph * 4.5) + pz * (j - 0.5) * 0.8, sz = 0.9 + ph * 2.6;
              if (wet) puff(bx, W.WATER_Y + 0.2 + ph * 0.8, bz, sz * 0.6, sz * 0.5, 0.75 * L, 0.82 * L, 0.88 * L, 0.45 * (1 - ph), 0, 3);
              else { const g = 0.48 * L; puff(bx, y + 0.35 + ph * 1.6, bz, sz, sz * 0.8, g, g * 0.84, g * 0.63, 0.42 * (1 - ph) * Math.min(1, ph * 5), 0, 3); }
            }
          }
          // now and then one bellows
          if (d2 < 70 * 70 && hash(bi, Math.floor(t * 0.7), 67) < 0.03 && (t * 0.7) % 1 < drawDt * 0.7 + 0.001) HK.emit('sfx', 'bellow', x, y + 1.5, z);
        }
        // and the cloud they raise, hanging over the ground they have just crossed
        const tailA = smooth(w.t0, w.t0 + 2, t) * (1 - smooth(w.t1 - 2, w.t1 + 1, t));
        if (tailA > 0.01) for (let j = 0; j < 12; j++) {
          const q = t * 0.35 + j / 12, ph = q - Math.floor(q), s = sTail + 2 - ph * 16, l = w.off + (hash(j, 3, 71) * 2 - 1) * w.hw * 0.9;
          if (s < w.s0 || s > w.s1) continue;
          const x = e.x + fx * s + px * l, z = e.z + fz * s + pz * l;
          if (Math.abs(x - cam.x) > 160 || Math.abs(z - cam.z) > 160) continue;
          const sz = 2.5 + ph * 4.5, g = 0.46 * L;
          puff(x, W.h(x, z) + 0.8 + ph * 2.6, z, sz, sz * 0.62, g, g * 0.84, g * 0.64, 0.32 * tailA * (1 - ph) * Math.min(1, ph * 4), 0, 3);
        }
        // how loud: the nearest beast, and the shaking underfoot when they are close
        const dn = Math.sqrt(nearD);
        A.herd = Math.max(A.herd, smooth(95, 5, dn));
        if (dn < 10 && t - (e.shakeT || 0) > 0.3) { e.shakeT = t; HK.Game.feedback('small'); }
      }
    }
  };

  // ================================================================== FLASH FLOOD
  // A pond swells and spills over its banks. The water climbs a couple of metres up the hollow the pond lies in (only as
  // high as the lowest point on a ring round it, so it never ends in a wall of water), stays up a while, and drains
  // away. Once it is up, a whirlpool opens over the middle of the pond: the surface sinks into a funnel, and the current
  // carries anyone swimming round and in, faster the nearer they get, until the eye drags them under. High ground, a tree,
  // or anywhere out of the water is safe. The water is at one level across the flood's circle (World.levelAt, with the
  // funnel), so swimming, sinking, dousing flames and the rest all follow it by themselves.
  const FLOOD_RISE = 16, FLOOD_DIP = 2.1;
  // the lowest ground on a ring of radius R round (x, z)
  function ringLow(x, z, R) {
    let lo = 1e9;
    for (let k = 0; k < 192; k++) { const a = k * TAU / 192; lo = Math.min(lo, W.h(x + Math.cos(a) * R, z + Math.sin(a) * R)); }
    return lo;
  }
  // how far a flood at this pond would spread: the first ring round it high enough to hold a good rise of water, or the
  // best there is (null if no ring would hold much). Worked out once per pond: the ground does not change.
  function floodShape(q) {
    if (q.floodShape !== undefined) return q.floodShape;
    let best = null;
    for (let R = Math.ceil(q.r + 8); R <= q.r + 30; R += 2) {
      const lo = ringLow(q.x, q.z, R);
      if (lo >= W.WATER_Y + 2.4) { best = { R, lo }; break; }
      if (!best || lo > best.lo) best = { R, lo };
    }
    return (q.floodShape = best && best.lo >= W.WATER_Y + 1.6 ? best : null);
  }
  A.floodShape = floodShape;
  function pondAt(x, z) {
    let best = null, bd = 1e9;
    for (const q of W.ponds) { const d = Math.hypot(q.x - x, q.z - z); if (d < bd) { bd = d; best = q; } }
    return best && bd < best.r ? best : null;
  }
  // host: which pond. One inside the ring the fog is closing to: the nearest to whoever was picked, or failing that the
  // nearest to anybody. If none is near enough to matter, no flood this time.
  function floodNear(tx, tz, zn, M) {
    let best = null, bs = 1e9;
    for (const q of W.ponds) {
      if (Math.hypot(q.x - zn.x, q.z - zn.z) > zn.r - 6) continue;
      const f = floodShape(q);
      if (!f) continue;
      let near = 1e9;
      for (const c of M.chars) if (c.alive && c.present) near = Math.min(near, Math.hypot(c.pos.x - q.x, c.pos.z - q.z));
      const d = Math.hypot(q.x - tx, q.z - tz), sc = d < 110 ? d : near + 40;
      if (Math.min(d, near) < 150 && sc < bs) { bs = sc; best = { x: HK.r2(q.x), z: HK.r2(q.z), r: f.R }; }
    }
    return best;
  }
  // how far up it is (0 to 1): a fifth of the way while the warning lasts, the rest over the next 16 s; down again
  // over the last 14. The whirlpool spins up once the water is nearly in, and dies away before it drains.
  const cFlood = col(0x52705f);
  function floodGround(e) {
    const g = floodMesh.geometry, p = g.attributes.position, gr = g.attributes.ground;
    for (let i = 0; i < p.count; i++) gr.array[i] = W.h(e.x + p.getX(i) * e.r, e.z + p.getZ(i) * e.r);
    gr.needsUpdate = true;
    floodMesh.userData.ev = e;
  }
  const floodK = (e, t) => clamp(0.22 * smooth(e.ta, e.ts, t) + 0.78 * smooth(e.ts, e.ts + FLOOD_RISE, t) - smooth(e.te - 14, e.te, t), 0, 1);
  const whirlK = (e, t) => smooth(e.ts + 6, e.ts + 13, t) * (1 - smooth(e.te - 18, e.te - 10, t));
  KIND.flood = {
    prep(e) {
      const q = pondAt(e.x, e.z);
      e.pr = q ? q.r : e.r * 0.4;
      e.top = clamp(ringLow(e.x, e.z, e.r) - 0.45, W.WATER_Y + 0.8, W.WATER_Y + 3);
      e.y = W.WATER_Y;
      e.eye = Math.max(2.6, e.pr * 0.14);                   // the eye: what it drags under
      e.wr = Math.min(e.r * 0.72, e.pr * 1.15);             // how far out the current reaches
      e.dipMax = Math.max(0, Math.min(FLOOD_DIP, e.top - W.WATER_Y - 0.3));    // how deep the funnel (never below the pond's own level)
      const e2 = e.eye * e.eye;
      e.fl = { x: e.x, z: e.z, r2: e.r * e.r, y: W.WATER_Y, dip: 0, e2, c0: e2 / (e.r * e.r + e2) };
    },
    step(e, dt, t, M) {
      const k = floodK(e, t), wk = whirlK(e, t), f = e.fl, T = HK.TUNING;
      f.y = W.WATER_Y + (e.top - W.WATER_Y) * k; f.dip = e.dipMax * wk * k;
      if (k > 0.001) W.flood = f; else if (W.flood === f) W.flood = null;
      if (k <= 0.001) return;
      for (const c of M.chars) {
        if (!c.owned || !c.alive) continue;
        const dx = c.pos.x - e.x, dz = c.pos.z - e.z, d2 = dx * dx + dz * dz;
        if (d2 > f.r2) continue;
        const depth = W.waterDepth(c.pos.x, c.pos.z);
        if (depth < 0.3) continue;
        if (c.sleeping && depth > 0.5) { c.wake(); if (c.isLocal) HK.emit('msg', HK.t('The water wakes you. Get to high ground!'), 'bad'); }
        if (wk < 0.001 || c.climb || c.onPlat) continue;
        // the current: round and in, harder the nearer the eye, and harder still right by it (wading, it only tugs)
        const d = Math.sqrt(d2) || 1e-3, ux = dx / d, uz = dz / d, sw = c.swimming ? 1 : 0.35 * smooth(0.3, 1.1, depth);
        const g = smooth(e.wr, e.eye, d) * wk * sw, pull = 1.05 * g + smooth(e.eye * 2.2, e.eye * 0.8, d) * wk * sw;
        c.pos.x += (-uz * 2.1 * g - ux * pull) * dt; c.pos.z += (ux * 2.1 * g - uz * pull) * dt;
        W.collide(c.pos, T.RADIUS, c.pos.y, c.pos.y + T.HEIGHT);
        if (!c.swimming) continue;
        // fighting it is tiring, and the eye pulls you under
        c.stamina = Math.max(0, c.stamina - 2 * T.STAM_SWIM * smooth(e.wr * 0.6, e.eye * 1.5, d) * wk * dt);
        if (d < e.eye * 1.15) {
          c.hurt(11 * wk * dt, { kind: 'whirl', w: 'the whirlpool' }, true);
          if (c.isLocal && !(c.whirlMsgT > t)) { c.whirlMsgT = t + 6; HK.emit('msg', HK.t('The whirlpool has you! Swim out, hard!'), 'bad'); }
        }
      }
      // animals wade out of it as it rises (they don't swim)
      for (const a of M.animals) {
        if (!a.owned || !a.alive || a.swimY != null) continue;
        const dx = a.pos.x - e.x, dz = a.pos.z - e.z, d2 = dx * dx + dz * dz;
        if (d2 > f.r2 || d2 < 1e-6) continue;
        const depth = W.waterDepth(a.pos.x, a.pos.z);
        if (depth < 0.45) continue;
        const d = Math.sqrt(d2), v = 3 * smooth(0.45, 1.1, depth) * dt;
        a.pos.x += dx / d * v; a.pos.z += dz / d * v;
      }
    },
    draw(e, t, cam) {
      const k = floodK(e, t), wk = whirlK(e, t);
      if (k <= 0.001 || !floodMesh) return;
      const dc = Math.hypot(cam.x - e.x, cam.z - e.z);
      if (dc > e.r + 300) return;
      const lvl = W.WATER_Y + (e.top - W.WATER_Y) * k, dip = e.dipMax * wk * k, fm = floodMesh.material, u = fm.userData.u;
      if (floodMesh.userData.ev !== e) floodGround(e);
      floodMesh.visible = true;
      fm.color.copy(W.waterCol).lerp(cFlood, smooth(0.05, 0.6, k));
      floodMesh.position.set(e.x, lvl, e.z); floodMesh.scale.set(e.r, 1, e.r);
      u.uDip.value = dip; u.uEye.value = e.eye / e.r; u.uWr.value = e.wr / e.r; u.uK.value = wk; u.uT.value = t - e.ta; u.uDetail.value = lowQ() ? 0 : 1;
      floodRip.repeat.set(e.r / 5.3, e.r / 5.3); floodRip.offset.copy(W.ripple.offset);
      // what you hear: the water pouring in as it rises, the roar of the whirlpool, the drain; and the eye gurgling
      const act = Math.max(smooth(e.ta, e.ta + 3, t) * (1 - smooth(e.ts + FLOOD_RISE - 3, e.ts + FLOOD_RISE + 3, t)), wk, smooth(e.te - 15, e.te - 12, t) * (1 - smooth(e.te - 2, e.te + 1, t)));
      A.floodNear = Math.max(A.floodNear, act * smooth(e.r + 60, e.wr * 0.5, dc));
      if (wk > 0.3 && dc < 75 && !(e.gurT > t)) {
        e.gurT = t + 0.3 + Math.random() * 0.8;
        const a = Math.random() * TAU, rr = e.eye * (0.7 + Math.random() * 1.8);
        HK.emit('sfx', 'gurgle', e.x + Math.cos(a) * rr, lvl - dip * 0.5, e.z + Math.sin(a) * rr);
      }
      // spray thrown up round the eye, going round with it
      if (wk > 0.05 && dc < 170) {
        const g = 0.8 * lightK();
        for (let j = 0; j < 14; j++) {
          const q = t * 0.75 + hash(j, 4, 17), ph = q - Math.floor(q), th = j * 0.4488 + t * 0.95 + ph * 0.9, rr = e.eye * (1.05 + 0.6 * hash(j, 9, 23));
          const sz = 0.8 + ph * 1.9, y = lvl - dip * 0.45 + 0.15 + ph * 1.3;
          puff(e.x + Math.cos(th) * rr, y, e.z + Math.sin(th) * rr, sz, sz * 0.7, g, g * 1.02, g * 1.04, 0.24 * wk * (1 - ph) * Math.min(1, ph * 5), 0, 3);
        }
      }
    }
  };

  // What a flood leaves behind, for the newest two (World.setWet): the ground it covered stays wet once the water has
  // gone, drying from the high-water mark down over about two minutes (dark, with a sheen; boots get muddy there and
  // footsteps squelch); puddles stay a while longer in the flat low spots, shrinking as they dry; and a line of
  // washed-up twigs, leaves and froth stays at the high-water mark for the rest of the match, with pale silt below it
  // and the grass laid flat the way the water drained. All from the event's own times, so every browser sees the same.
  function wetMarks(t) {
    let n = 0;
    for (let i = events.length - 1; i >= 0 && n < 2; i--) {
      const e = events[i];
      if (e.kind !== 'flood' || !e.placed || t < e.ta || e.top == null) continue;
      const lo = W.WATER_Y, hw = lo + (e.top - lo) * (t < e.te - 14 ? floodK(e, t) : 1), dry = smooth(e.te + 8, e.te + 130, t);
      W.setWet(n++, e.x, e.z, e.r, hw, lo + 0.15 + (hw - lo) * (1 - dry), 1 - smooth(e.te + 110, e.te + 150, t),
        smooth(e.te - 3, e.te + 2, t) * (1 - smooth(e.te + 40, e.te + 210, t)), smooth(e.te - 12, e.te - 5, t));
    }
    for (; n < 2; n++) W.setWet(n, 0, 0, 0, 0, -1e4, 0, 0, 0);
  }

  // ------------------------------------------------------------------ a supply crate
  // Not a danger: a crate of good gear that comes down from high above under a striped canopy, drifting in on the wind
  // and swinging a little, onto a ring of light that marks the spot. It lands at ts (anyone right underneath is
  // flattened), the lid bangs off and what is inside is thrown out round it (the host makes the items, so they travel
  // like anything else dropped), and a flare in it sends up yellow smoke until te. The crate and its canopy stay where
  // they fell for the rest of the match, and the crate is solid (you can stand on it).
  const DROP_H = 95, HANG = 4.6, CRATE_H = 0.7, LID_V = 4.6, LID_S = 2.4, LID_G = 6.5, CHUTE_R = 3, CHUTE_H = 1.5;
  let crateGeo = null, lidGeo = null, chuteGeo = null, cordGeo = null, crateMat = null, chuteMat = null, cordMat = null, sceneRef = null;
  const _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion(), _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3(), _sc = new THREE.Vector3(), _ax = new THREE.Vector3(), _eu = new THREE.Euler(), _m2 = new THREE.Matrix4(), _Y = new THREE.Vector3(0, 1, 0);
  function setM(o, m) { o.matrix.copy(m); o.matrixWorld.copy(m); o.matrixWorldNeedsUpdate = false; o.visible = true; }
  function dropMeshes(e) {
    if (!crateGeo || e.m) return;
    const mk = (o, shadow) => { o.matrixAutoUpdate = false; o.castShadow = o.receiveShadow = shadow; o.visible = false; sceneRef.add(o); return o; };
    e.m = { crate: mk(new THREE.Mesh(crateGeo, crateMat), true), lid: mk(new THREE.Mesh(lidGeo, crateMat), true), chute: mk(new THREE.Mesh(chuteGeo, chuteMat), true), cords: mk(new THREE.LineSegments(cordGeo, cordMat), false) };
  }
  function dropUnmesh(e) {
    if (!e.m) return;
    for (const k in e.m) sceneRef.remove(e.m[k]);
    e.m = null;
  }
  // a turn that stands something on ground with this slope
  function onSlope(nx, ny, nz, out) { _v1.set(nx, ny, nz).normalize(); return out.setFromUnitVectors(_Y, _v1); }
  // what is inside: one good weapon (a bow comes with plenty of arrows), and things to keep you going. The first crate of
  // a match to land has a pack in it too (the early one, though it is last in the list).
  function spill(e, M) {
    const r = HK.rng(e.seed + 5), wp = ['sword', 'axe', 'spear', 'bow'][Math.floor(r() * 4)];
    const got = [[wp, 1], ['bandage', 2], ['ration', 2], ['cure', 1]];
    if (wp === 'bow') got.push(['arrows', 6], ['arrows', 6]); else if (r() < 0.5) got.push(['arrows', 6]);
    if (!events.some(o => o.kind === 'drop' && o.placed && o.ts < e.ts)) got.push(['backpack', 1]);
    got.forEach(([type, n], k) => {
      const a = e.yaw + (k + r() * 0.5) * TAU / got.length, sp = r.range(1.5, 2.5);
      M.dropItem({ type, n, x: e.x + Math.cos(a) * 0.22, y: e.y + CRATE_H + 0.25, z: e.z + Math.sin(a) * 0.22, v: [Math.cos(a) * sp, r.range(3.2, 4.3), Math.sin(a) * sp], w: [r.range(-7, 7), r.range(-7, 7), r.range(-7, 7)] });
    });
  }
  KIND.drop = {
    prep(e) {
      const r = HK.rng(e.seed), wa = r() * TAU;
      e.yaw = r() * TAU; e.ph = r() * TAU;
      e.ux = Math.cos(wa); e.uz = Math.sin(wa);          // the wind: it drifts in along it, and its smoke goes with it
      e.y = W.h(e.x, e.z);
      W.normal(e.x, e.z, _n); e.nx = _n.x; e.ny = _n.y; e.nz = _n.z;
      e.yawL = e.yaw + 0.22 * (e.ts - e.ta);              // which way it faces once down (it turns slowly on the way)
      // where the lid comes down when it bangs off (it goes up and over, and lands upside down)
      const la = wa + Math.PI + r.range(-0.8, 0.8);
      e.lx = Math.cos(la); e.lz = Math.sin(la);
      let gy = e.y;
      for (let k = 0; k < 2; k++) {
        e.lt = (LID_V + Math.sqrt(LID_V * LID_V + 4 * LID_G * Math.max(0, e.y + CRATE_H - gy))) / (2 * LID_G);
        gy = W.h(e.x + e.lx * LID_S * e.lt, e.z + e.lz * LID_S * e.lt);
      }
      e.lgy = gy;
      // where the canopy ends up, collapsed on the ground downwind
      e.cx = e.x + e.ux * 4.6; e.cz = e.z + e.uz * 4.6; e.cgy = W.h(e.cx, e.cz);
      // it lies stretched out along the wind: of the two ways round that do that (a half turn changes neither its shape
      // nor its stripes), the one closer to how it came down, so it does not spin as it settles
      const wy = Math.atan2(-e.uz, e.ux);
      e.cyaw = wy + Math.round((e.yawL - wy) / Math.PI) * Math.PI;
      W.normal(e.cx, e.cz, _n); e.cnx = _n.x; e.cny = _n.y; e.cnz = _n.z;
      e.landed = e.spilled = false; e.col = null;
      dropMeshes(e);
    },
    step(e, dt, t, M) {
      if (!e.landed && t >= e.ts) {
        e.landed = true;
        e.col = W.addProp({ x: e.x, z: e.z, r: 0.62, y0: e.y - 0.6, y1: e.y + CRATE_H + 0.04, top: true, kind: 'crate' });
        if (t < e.ts + 1) {
          HK.emit('sfx', 'thud', e.x, e.y + 0.4, e.z);
          HK.emit('fx', 'dust', e.x, e.y + 0.3, e.z);
          const cam = HK.Game.camera.position;
          if (Math.hypot(cam.x - e.x, cam.z - e.z) < 12) HK.Game.feedback('small');
          for (const c of M.chars) {
            if (!c.owned || !c.alive) continue;
            const d = Math.hypot(c.pos.x - e.x, c.pos.z - e.z);
            if (d > 1.1 || c.pos.y > e.y + 2.4 || c.pos.y < e.y - 1.2) continue;
            c.hurt(64, { kind: 'crate', w: 'crate', ax: e.x, az: e.z });
            if (c.alive && !c.swimming) HK.Combat.setAct(c, 'stagger', { dur: 1.2 });
            if (c.isLocal) HK.emit('msg', HK.t('The crate comes down right on top of you!'), 'bad');
          }
        }
      }
      if (!e.spilled && t >= e.ts + 0.55) {
        e.spilled = true;
        if (t < e.ts + 2) HK.emit('sfx', 'pop', e.x, e.y + 0.8, e.z);
        if (M.isHost) spill(e, M);
      }
    },
    draw(e, t, cam) {
      const m = e.m;
      if (!m) return;
      const L = lightK(), far = Math.hypot(cam.x - e.x, cam.z - e.z), land = t >= e.ts;
      if (!land) {
        // coming down: hanging under the canopy, drifting in on the wind and swinging, turning slowly
        const p = clamp((t - e.ta) / (e.ts - e.ta), 0, 1), k = 1 - p, hc = DROP_H * k, calm = smooth(e.ts, e.ts - 1.8, t);
        const px = e.x - e.ux * 18 * k + Math.sin(t * 0.37 + e.ph) * 1.4 * k, pz = e.z - e.uz * 18 * k + Math.cos(t * 0.31 + e.ph) * 1.4 * k;
        const sx = 0.1 * Math.sin(t * 1.55 + e.ph) * calm, sz = 0.08 * Math.sin(t * 1.2 + e.ph * 2) * calm, yaw = e.yaw + 0.22 * (t - e.ta);
        // the rig turns about where the cords meet the canopy
        _q1.setFromEuler(_eu.set(sx, 0, sz)); _q2.setFromAxisAngle(_Y, yaw); _q1.multiply(_q2);
        _v1.set(0, -(CRATE_H + HANG), 0).applyQuaternion(_q1);
        _v2.set(px + _v1.x, e.y + hc + CRATE_H + HANG + _v1.y, pz + _v1.z);
        _m.compose(_v2, _q1, _sc.set(1, 1, 1));
        setM(m.crate, _m); setM(m.cords, _m);
        _m2.makeTranslation(0, CRATE_H, 0); _m2.premultiply(_m); setM(m.lid, _m2);
        // the canopy shakes out in the first second or so
        const op = smooth(e.ta, e.ta + 1.4, t), sxz = 0.25 + 0.75 * op + 0.1 * Math.sin(op * Math.PI), sy = 0.55 + 0.45 * op;
        _m2.compose(_v1.set(0, CRATE_H + HANG, 0), _q3.identity(), _sc.set(sxz, sy, sxz)); _m2.premultiply(_m); setM(m.chute, _m2);
        m.cords.visible = op > 0.6;
        if (far < 260) {
          // the ring where it will land, brighter as it gets close, and its shadow sharpening under it
          const pulse = 0.75 + 0.25 * Math.sin(t * 5);
          decal(e.x, e.y + 0.05, e.z, e, 2.3, 1, 0.8, 0.32, (0.3 + 0.55 * p) * pulse, 1, 0.8, 0);
          decal(e.x, e.y + 0.05, e.z, e, 2.3, 1, 0.75, 0.28, 0.08 + 0.16 * p, 1, 0, 0);
          if (hc < 40) decal(px, W.h(px, pz) + 0.06, pz, null, 0.75 + hc * 0.06, 0, 0, 0, 0.45 * Math.pow(1 - hc / 40, 2), 0, 0, 0);
        }
        return;
      }
      // down: the crate on the ground, its lid banged off, the canopy settling downwind
      onSlope(e.nx, e.ny, e.nz, _q1); _q2.setFromAxisAngle(_Y, e.yawL); _q1.multiply(_q2);
      _m.compose(_v1.set(e.x, e.y - 0.02, e.z), _q1, _sc.set(1, 1, 1));
      setM(m.crate, _m);
      const lt0 = e.ts + 0.55;
      if (t < lt0) { _m2.makeTranslation(0, CRATE_H, 0); _m2.premultiply(_m); setM(m.lid, _m2); }
      else {
        const u = Math.min(t - lt0, e.lt), f = u / e.lt;
        _ax.set(-e.lz, 0, e.lx); _q3.setFromAxisAngle(_ax, Math.PI * 3 * f); _q3.multiply(_q2);
        const y = f < 1 ? e.y + CRATE_H + LID_V * u - LID_G * u * u + 0.03 * Math.sin(Math.PI * f) : e.lgy + 0.066;
        _m2.compose(_v1.set(e.x + e.lx * LID_S * u, y, e.z + e.lz * LID_S * u), _q3, _sc.set(1, 1, 1));
        setM(m.lid, _m2);
      }
      m.cords.visible = false;
      {
        // the canopy: it sinks, leans over downwind as the air goes out of it, and settles in a long low heap
        const u = smooth(e.ts, e.ts + 2.8, t), y0 = e.y + CRATE_H + HANG;
        onSlope(lerp(0, e.cnx, u), lerp(1, e.cny, u), lerp(0, e.cnz, u), _q3);
        _ax.set(e.uz, 0, -e.ux); _q2.setFromAxisAngle(_ax, -0.9 * Math.sin(Math.PI * u)); _q3.premultiply(_q2);
        _q2.setFromAxisAngle(_Y, lerp(e.yawL, e.cyaw, u)); _q3.multiply(_q2);
        _m2.compose(_v1.set(lerp(e.x, e.cx, u), lerp(y0, e.cgy + 0.02, Math.pow(u, 1.5)), lerp(e.z, e.cz, u)), _q3, _sc.set(lerp(1, 1.32, u), lerp(1, 0.17, u), lerp(1, 0.7, u)));
        setM(m.chute, _m2);
      }
      if (far > 340) return;
      // dust thrown up as it lands
      if (t < e.ts + 2.4 && far < 160) {
        const u = (t - e.ts) / 2.4;
        for (let j = 0; j < 12; j++) {
          const a = j * TAU / 12 + hash(j, 9, 55), r0 = 0.8 + 3.4 * Math.sqrt(u), x = e.x + Math.cos(a) * r0, z = e.z + Math.sin(a) * r0, s = 0.8 + 1.9 * u;
          puff(x, W.h(x, z) + 0.25 + 0.5 * u, z, s, s * 0.7, 0.55 * L, 0.48 * L, 0.38 * L, 0.5 * (1 - u) * (1 - u), 0, 3);
        }
      }
      // a flare in the crate: yellow smoke going up and away on the wind, to be seen from far off
      const t0 = e.ts + 0.6, env = smooth(t0, t0 + 1.2, t) * (1 - smooth(e.te - 4, e.te + 8, t));
      if (env < 0.003) return;
      const n = lowQ() ? 28 : 56, life = 14, el = t - t0;
      for (let j = 0; j < n; j++) {
        const born = j * life / n;
        if (el < born) continue;
        const age = (el - born) % life, h1 = hash(j, 7, 53), h2 = hash(j, 8, 53), f = age / life, dr = 0.22 * Math.pow(age, 1.45);
        const x = e.x + e.ux * dr + Math.sin(age * 0.9 + j) * 0.22 * age * h1, z = e.z + e.uz * dr + Math.cos(age * 0.8 + j * 1.7) * 0.22 * age * h2;
        const y = e.y + CRATE_H + 0.25 + age * (2.6 - 0.08 * age), s = 0.6 + 0.5 * age + 0.35 * h1;
        const a = 0.74 * Math.pow(1 - f, 1.1) * smooth(0, 0.6, age) * env;
        puff(x, y, z, s, s, lerp(1, 0.92, f) * L, lerp(0.74, 0.84, f) * L, lerp(0.14, 0.55, f) * L, a, 0, 3);
      }
      const fl = 0.75 + 0.25 * Math.sin(t * 31) * Math.sin(t * 17.3);
      puff(e.x, e.y + CRATE_H + 0.12, e.z, 0.75, 0.75, 1, 0.45, 0.14, 0.85 * fl * env, 1, 0);
    }
  };

  // ================================================================== drawing
  // Soft round sprites ("puffs": steam, smoke, flame, sparks), flat ones laid on the ground ("decals": scorch marks,
  // vent mouths, firelight), the crows, the rain, the storm's curtain and cloud, and the bolts. Puffs and decals are
  // worked out afresh every frame from the time alone, so there is nothing to keep in step between browsers.
  const MAXP = 1500, MAXD = 320;
  // a flat slice of the shared noise (its smooth channel), for the storm's streaks: one read of a small flat picture
  let streakT = null;
  function streakTex() {
    if (streakT) return streakT;
    const src = HK.noise3().image.data, N = 32, d = new Uint8Array(N * N);
    for (let i = 0; i < N * N; i++) d[i] = src[i * 2 + 1];
    const t = new THREE.DataTexture(d, N, N, THREE.RedFormat, THREE.UnsignedByteType);
    // (its streaks are metres across, so it is never seen shrunk much before the haze takes it: no smaller copies)
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.generateMipmaps = false;
    t.needsUpdate = true;
    return (streakT = t);
  }
  let puffMesh = null, decMesh = null, birdIM = null, rain = null, curtain = null, lid = null, boltMesh = null, floodMesh = null, floodRip = null;
  let pPos, pPar, pCol, dPos, dPar, dCol, dNrm, nP = 0, nD = 0, nB = 0, boltA, boltB, boltW;
  const bolts = [], scorch = [], BURN_AT = ['chest', 'hips', 'haL', 'haR', 'knL', 'knR'];
  let scorchI = 0;
  const _m = new THREE.Matrix4(), _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color(), _c2 = new THREE.Color();
  const cStorm = col(0x4a535f), cStormTop = col(0x232a33);
  const lightK = () => (0.14 + 0.86 * HK.Sky.light) * (1 - 0.35 * A.dark);
  const lowQ = () => { const q = HK.settings.quality; return q === 'low' || (q === 'auto' && HK.phone); };

  // One sprite, always turned to the camera. add: 0 covers what is behind it (smoke, steam), 1 adds its light to it
  // (sparks, glows), anything between is a bit of both (flame). shape: 0 a soft round glow, 1 a tongue of flame,
  // 2 a jet, 3 a billow (smoke or steam: a lumpy edge, lit from above).
  // What covers is lit like the world; what glows is given as the colour it should be on the screen.
  function puff(x, y, z, sx, sy, r, g, b, a, add, shape) {
    if (nP >= MAXP || a <= 0.004) return;
    let o = nP * 3;
    pPos[o] = x; pPos[o + 1] = y; pPos[o + 2] = z;
    o = nP * 4;
    pCol[o] = r; pCol[o + 1] = g; pCol[o + 2] = b; pCol[o + 3] = shape || 0;
    pPar[o] = sx; pPar[o + 1] = sy; pPar[o + 2] = a; pPar[o + 3] = add;
    nP++;
  }
  // a tongue of flame standing on (x, y, z): w wide and h tall; k dims it (1 is full)
  function flame(x, y, z, w, h, a, k) { puff(x, y + h * 0.46, z, w, h, k, k, k, a, 0.3, 1); }
  // A sprite lying on the ground. n: anything with nx, ny, nz (the slope there), or null for flat. shape: 0 a soft
  // disc (a ring, if "inner" is above 0), 4 a ragged star (cracked or blasted ground; "inner" 0..1 shortens its points).
  function decal(x, y, z, n, rad, r, g, b, a, add, inner, shape) {
    if (nD >= MAXD || a <= 0.004) return;
    let o = nD * 3;
    dPos[o] = x; dPos[o + 1] = y; dPos[o + 2] = z;
    dNrm[o] = n ? n.nx : 0; dNrm[o + 1] = n ? n.ny : 1; dNrm[o + 2] = n ? n.nz : 0;
    o = nD * 4;
    dCol[o] = r; dCol[o + 1] = g; dCol[o + 2] = b; dCol[o + 3] = shape || 0;
    dPar[o] = rad; dPar[o + 1] = inner; dPar[o + 2] = a; dPar[o + 3] = add;
    nD++;
  }
  function scorchAt(x, y, z, rad) {
    W.normal(x, z, _n);
    const s = { x, y, z, nx: _n.x, ny: _n.y, nz: _n.z, r: rad, t0: HK.Match.time() };
    if (scorch.length < 36) scorch.push(s); else { scorch[scorchI] = s; scorchI = (scorchI + 1) % 36; }
  }
  // A bolt from the cloud down to (x, y0, z). Its path comes from its seed, so every browser draws the same one: a
  // main channel that zigzags at every scale (each stretch split in two and its middle pushed aside, six times over),
  // and a few branches that fork off its upper part, heading down and out, sometimes fork again, and fade out in the
  // air. Each stretch is one strip (see the bolt's shader in A.build), its core and glow drawn together. A bolt is
  // kept as rows of BOLT_N numbers, one for each stretch: its two ends, the core's and the glow's half-widths, how
  // bright it is, and whether it is part of a branch (branches only light up for the first stroke).
  const BOLT_N = 10, ROUGH = [0.13, 0.16, 0.19, 0.21, 0.22, 0.22], _bv2 = new THREE.Vector2(), litBy = [];
  function zig(r, ax, ay, az, bx, by, bz, levels, rough0) {
    let pts = [ax, ay, az, bx, by, bz];
    for (let l = 0; l < levels; l++) {
      const out = [], k = ROUGH[Math.min(l + rough0, ROUGH.length - 1)];
      for (let i = 0; i + 3 < pts.length; i += 3) {
        const px = pts[i], py = pts[i + 1], pz = pts[i + 2], qx = pts[i + 3], qy = pts[i + 4], qz = pts[i + 5];
        const dx = qx - px, dy = qy - py, dz = qz - pz, L = Math.hypot(dx, dy, dz) || 1e-6;
        // two directions square to the stretch, and its middle pushed out along them
        _a.set(dx / L, dy / L, dz / L);
        _b.set(Math.abs(_a.y) < 0.9 ? 0 : 1, Math.abs(_a.y) < 0.9 ? 1 : 0, 0);
        _s.crossVectors(_a, _b).normalize(); _b.crossVectors(_a, _s);
        const u = r.range(-1, 1) * k * L, v = r.range(-1, 1) * k * L;
        out.push(px, py, pz, (px + qx) / 2 + _s.x * u + _b.x * v, (py + qy) / 2 + _s.y * u + _b.y * v, (pz + qz) / 2 + _s.z * u + _b.z * v);
      }
      out.push(pts[pts.length - 3], pts[pts.length - 2], pts[pts.length - 1]);
      pts = out;
    }
    return pts;
  }
  // a row for each stretch of a path. k0 and k1 are how bright it is at its start and its end, cw and gw the core's
  // and the glow's half-widths where it is brightest (a branch thins as it fades).
  function boltRows(rows, pts, cw, gw, k0, k1, br) {
    const n = pts.length / 3 - 1;
    for (let i = 0; i < n; i++) {
      const k = k0 + (k1 - k0) * (i + 0.5) / n, t = 0.45 + 0.55 * k / Math.max(k0, 1e-3);
      rows.push(pts[i * 3], pts[i * 3 + 1], pts[i * 3 + 2], pts[i * 3 + 3], pts[i * 3 + 4], pts[i * 3 + 5], cw * t, gw * t, k, br);
    }
  }
  function addBolt(x, y0, z, y1, sd) {
    const r = HK.rng(sd), H = y1 - y0, rows = [];
    const main = zig(r, x + r.range(-12, 12), y1, z + r.range(-12, 12), x, y0, z, 6, 0), n = main.length / 3 - 1;
    boltRows(rows, main, 0.06, 1.9, 1, 1, 0);
    // branches, from the upper two thirds, heading down and out from the way the channel is going there
    const nb = 3 + Math.floor(r() * 4);
    for (let b = 0; b < nb; b++) {
      const i = 2 + Math.floor(r() * n * 0.62), j = Math.min(i + 3, n);
      _a.set(main[j * 3] - main[i * 3], main[j * 3 + 1] - main[i * 3 + 1], main[j * 3 + 2] - main[i * 3 + 2]).normalize();
      const ang = r() * TAU, out = r.range(0.5, 1.3);
      _a.x += Math.cos(ang) * out; _a.z += Math.sin(ang) * out; _a.y -= 0.25; _a.normalize();
      const len = H * r.range(0.1, 0.3) * (1 - 0.5 * i / n), sx = main[i * 3], sy = main[i * 3 + 1], sz = main[i * 3 + 2];
      const bp = zig(r, sx, sy, sz, sx + _a.x * len, Math.max(y0 + 2, sy + _a.y * len), sz + _a.z * len, 4, 2);
      const kb = r.range(0.45, 0.75);
      boltRows(rows, bp, 0.035, 1.1, kb, 0.05, 1);
      // and sometimes a fork off the branch
      if (r() < 0.6) {
        const m = bp.length / 3 - 1, i2 = 2 + Math.floor(r() * m * 0.5), a2 = ang + r.range(0.6, 1.4) * (r() < 0.5 ? -1 : 1);
        _a.set(Math.cos(a2) * out, -1 + r() * 0.5, Math.sin(a2) * out).normalize();
        const l2 = len * r.range(0.35, 0.6), qx = bp[i2 * 3], qy = bp[i2 * 3 + 1], qz = bp[i2 * 3 + 2];
        boltRows(rows, zig(r, qx, qy, qz, qx + _a.x * l2, Math.max(y0 + 2, qy + _a.y * l2), qz + _a.z * l2, 3, 3), 0.03, 0.8, kb * (1 - i2 / m) * 0.8, 0.03, 1);
      }
    }
    bolts.push({ rows: new Float32Array(rows), n: rows.length / BOLT_N, t0: HK.Match.time(), tx: main[0], ty: main[1], tz: main[2], x, y: y0, z });
    if (bolts.length > 4) bolts.shift();
  }
  // How bright a bolt's main channel ([0]) and its branches ([1]) are, so long after it struck: on, off, on again,
  // gone in a third of a second (one soft fade with "Flash when hit" off). The branches light up with the first
  // stroke and hardly at all after it, as the later strokes only run down the main channel.
  const _bk = [0, 0];
  function boltK(age) {
    let km, kb;
    if (HK.settings.flash) {
      if (age < 0.06) km = kb = 1;
      else if (age < 0.1) { km = 0.22; kb = 0.1; }
      else if (age < 0.18) { km = 0.85; kb = 0.25; }
      else { const f = 1 - (age - 0.18) / 0.18; km = 0.85 * f; kb = 0.25 * f * f; }
    } else { km = 0.6 * Math.pow(1 - age / 0.36, 2); kb = 0.8 * km; }
    _bk[0] = km; _bk[1] = kb;
    return _bk;
  }

  const FRAG = [
    'varying vec2 vUv; varying vec4 vC; varying float vAdd; varying float vIn; varying float vShape; varying float vPh;',
    '#include <fog_pars_fragment>',
    'void main(){',
    '  vec2 q = vUv - 0.5;',
    '  vec3 c = vC.rgb;',
    '  float a;',
    '  if (vShape < 0.5) {',
    '    float d = length(q) * 2.0;',
    '    a = smoothstep(1.0, 0.2, d) * smoothstep(vIn - 0.25, vIn, d + 0.0001);',
    '  } else if (vShape < 1.5) {',
    // a tongue of flame: broad at the foot, drawn up to a point that wanders; red at the edge, orange, pale at the heart
    '    float y = vUv.y, x = q.x * 2.0;',
    '    x -= (sin(y * 4.0 + vPh) * 0.24 + sin(y * 9.0 - vPh * 1.6) * 0.09) * y;',
    '    float w = pow(max(1.0 - y, 0.0), 0.7) * smoothstep(-0.02, 0.16, y) * 0.76;',
    '    float e = abs(x) / max(w, 0.0001);',
    '    a = 1.0 - smoothstep(0.72, 1.0, e);',
    '    float heat = clamp((1.0 - e) * (1.0 - y * 0.8), 0.0, 1.0);',
    '    c = mix(vec3(0.69, 0.034, 0.003), vec3(1.0, 0.2, 0.008), smoothstep(0.04, 0.3, heat));',
    '    c = mix(c, vec3(1.0, 0.78, 0.3), smoothstep(0.36, 0.78, heat)) * vC.rgb;',
    '  } else if (vShape < 2.5) {',
    // a jet: narrow at the mouth and opening out, streaked, torn off at the top
    '    float y = vUv.y, x = q.x * 2.0 + sin(y * 13.0 - vPh * 2.0) * 0.07 * (0.3 + y);',
    '    float e = abs(x) / (0.42 + 0.5 * y * y);',
    '    a = (1.0 - smoothstep(0.55, 1.0, e)) * smoothstep(0.0, 0.05, y) * (1.0 - smoothstep(0.6, 1.0, y));',
    '    a *= 0.74 + 0.26 * sin(x * 17.0 + sin(y * 9.0 - vPh * 3.0) * 1.5);',
    '    c *= 0.84 + 0.22 * (1.0 - min(e, 1.0));',
    '  } else if (vShape < 3.5) {',
    // a billow: a lumpy edge, and lit from above
    '    float ang = atan(q.y, q.x);',
    '    float d = length(q) * 2.0 * (1.0 + 0.1 * sin(ang * 5.0 + vPh) + 0.06 * sin(ang * 8.0 - vPh * 1.7));',
    '    a = smoothstep(1.0, 0.42, d);',
    '    c *= 0.76 + 0.36 * smoothstep(-0.45, 0.45, q.y + q.x * 0.25);',
    '  } else {',
    // blasted or cracked ground: a dark heart with long ragged points
    '    float ang = atan(q.y, q.x), d = length(q) * 2.0;',
    '    float edge = 0.4 + 0.22 * vIn + (1.0 - vIn) * (0.42 * pow(abs(sin(ang * 3.0 + vPh)), 5.0) + 0.2 * pow(abs(sin(ang * 5.0 - vPh * 2.0)), 9.0));',
    '    a = smoothstep(edge, edge - 0.2, d);',
    '  }',
    '  a *= vC.a;',
    '  if (a < 0.003) discard;',
    '  #ifdef TONE_MAPPING',
    '    if (vAdd < 0.01) c = toneMapping(c);',
    '  #endif',
    // (HK.Post: what glows is drawn brighter than white, so the last pass's curve keeps it bright and it blooms)
    '  #ifdef HK_POST',
    '    if (vAdd >= 0.01) c *= 2.2;',
    '  #endif',
    '  #ifdef USE_FOG',
    '    vec3 fc = hkPostFog.w > 0.5 ? hkPostFog.rgb : fogColor;',
    '    #ifdef TONE_MAPPING',
    '      fc = toneMapping(fc);',
    '    #endif',
    '    c = mix(c, fc * (1.0 - vAdd), smoothstep(fogNear, fogFar, vFogDepth));',
    '  #endif',
    '  gl_FragColor = vec4(c, 1.0);',
    '  #include <encodings_fragment>',
    // (past the closing fog's wall: see HK.zoneFog in core.js)
    '  #ifdef USE_FOG',
    '    gl_FragColor.rgb = mix(gl_FragColor.rgb, (hkPostZone.w > 0.5 ? hkPostZone.rgb : hkZoneCol) * (1.0 - vAdd), vHkZone);',
    '  #endif',
    // premultiplied, so one mesh can hold both the things that glow (flame, sparks) and the things that cover (smoke)
    '  gl_FragColor = vec4(gl_FragColor.rgb * a, a * (1.0 - vAdd));',
    '}'].join('\n');
  function spriteMesh(max, flat) {
    const base = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry();
    g.index = base.index; g.setAttribute('position', base.attributes.position); g.setAttribute('uv', base.attributes.uv);
    const mk = n => { const at = new THREE.InstancedBufferAttribute(new Float32Array(max * n), n); at.setUsage(THREE.DynamicDrawUsage); return at; };
    const at = { iPos: mk(3), iPar: mk(4), iCol: mk(4) };
    if (flat) at.iNrm = mk(3);
    for (const k in at) g.setAttribute(k, at[k]);
    g.instanceCount = 0;
    const vs = [
      'attribute vec3 iPos; attribute vec4 iPar; attribute vec4 iCol;' + (flat ? ' attribute vec3 iNrm;' : ''),
      'uniform float time;',
      'varying vec2 vUv; varying vec4 vC; varying float vAdd; varying float vIn; varying float vShape; varying float vPh;',
      '#include <fog_pars_vertex>',
      'void main(){',
      '  vUv = uv; vC = vec4(iCol.rgb, iPar.z); vAdd = iPar.w; vShape = iCol.w;',
      // flames and jets move by themselves; smoke changes shape only as it drifts
      '  vPh = dot(iPos, vec3(1.3, 0.7, 1.7)) + (abs(iCol.w - 1.5) < 1.0 ? time * 7.0 : 0.0);',
      flat
        ? '  vIn = iPar.y; vec3 n = normalize(iNrm); vec3 tx = normalize(cross(vec3(0.0, 0.0, 1.0), n)); vec3 tz = cross(n, tx);\n  vec4 mvPosition = viewMatrix * vec4(iPos + (tx * position.x + tz * position.y) * 2.0 * iPar.x, 1.0);'
        : '  vIn = 0.0; vec4 mvPosition = viewMatrix * vec4(iPos, 1.0);\n  mvPosition.xy += position.xy * iPar.xy;',
      '  gl_Position = projectionMatrix * mvPosition;',
      '  #include <fog_vertex>',
      '}'].join('\n');
    const mat = new THREE.ShaderMaterial({
      uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { time: { value: 0 } }]), vertexShader: vs, fragmentShader: FRAG, fog: true, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor
    });
    HK.Post.define(mat);
    if (flat) { mat.polygonOffset = true; mat.polygonOffsetFactor = -3; mat.polygonOffsetUnits = -3; }
    const m = new THREE.Mesh(g, mat);
    m.frustumCulled = false; m.visible = false; m.matrixAutoUpdate = false; m.renderOrder = flat ? 2 : 6;
    m.at = at;
    return m;
  }
  A.build = function (scene) {
    puffMesh = spriteMesh(MAXP, false); decMesh = spriteMesh(MAXD, true);
    buildCrate(scene);
    pPos = puffMesh.at.iPos.array; pPar = puffMesh.at.iPar.array; pCol = puffMesh.at.iCol.array;
    dPos = decMesh.at.iPos.array; dPar = decMesh.at.iPar.array; dCol = decMesh.at.iCol.array; dNrm = decMesh.at.iNrm.array;
    scene.add(decMesh); scene.add(puffMesh);
    // a crow: two wings whose tips sit above the body (so squashing it flaps them), a body and a tail
    const bv = new Float32Array([0, 0, 0.13, 0, 0, -0.12, -0.5, 0.32, -0.04, 0, 0, 0.13, 0.5, 0.32, -0.04, 0, 0, -0.12, 0, 0, 0.3, 0.045, 0, 0, -0.045, 0, 0, 0, 0, -0.34, -0.07, 0, -0.1, 0.07, 0, -0.1]);
    const bg = new THREE.BufferGeometry();
    bg.setAttribute('position', new THREE.BufferAttribute(bv, 3));
    birdIM = new THREE.InstancedMesh(bg, new THREE.MeshBasicMaterial({ color: col(0x0b0b0f), side: THREE.DoubleSide }), NB);
    birdIM.count = 0; birdIM.frustumCulled = false; birdIM.visible = false; birdIM.matrixAutoUpdate = false;
    scene.add(birdIM);
    // rain: thin streaks in a box that follows the camera
    const NR = lowQ() ? 260 : 620, rb = new THREE.PlaneGeometry(1, 1), rg = new THREE.InstancedBufferGeometry(), off = new Float32Array(NR * 3);
    for (let i = 0; i < off.length; i++) off[i] = Math.random();
    rg.index = rb.index; rg.setAttribute('position', rb.attributes.position);
    rg.setAttribute('iOff', new THREE.InstancedBufferAttribute(off, 3));
    rg.instanceCount = NR;
    rain = new THREE.Mesh(rg, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false,
      uniforms: { cam: { value: new THREE.Vector3() }, time: { value: 0 }, alpha: { value: 0 }, colr: { value: new THREE.Color() } },
      vertexShader: [
        'attribute vec3 iOff; uniform vec3 cam; uniform float time; uniform float alpha; varying float vA;',
        'void main(){',
        '  vec3 box = vec3(26.0, 18.0, 26.0);',
        '  vec3 p = iOff * box;',
        '  p.y -= time * (15.0 + iOff.x * 6.0); p.x += time * 2.2;',
        '  vec3 rel = mod(p - cam, box) - box * 0.5;',
        '  vec3 wp = cam + rel;',
        '  vec2 tc = normalize(vec2(cam.x - wp.x, cam.z - wp.z) + vec2(0.0001, 0.0));',
        '  wp += vec3(tc.y, 0.0, -tc.x) * position.x * 0.016 + vec3(0.14, 1.0, 0.0) * position.y * 0.8;',
        '  vA = alpha * smoothstep(13.0, 8.0, length(rel.xz)) * (0.35 + 0.65 * iOff.z);',
        '  gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);',
        '}'].join('\n'),
      fragmentShader: HK.Post.UNTONE_GLSL + '\nuniform vec3 colr; varying float vA; void main(){ gl_FragColor = vec4(colr, vA);\n#ifdef HK_POST\n gl_FragColor.rgb = hkUntone(gl_FragColor.rgb);\n#endif\n}'
    }));
    HK.Post.define(rain.material);
    rain.frustumCulled = false; rain.visible = false; rain.matrixAutoUpdate = false; rain.renderOrder = 7;
    scene.add(rain);
    // the storm from outside: a curtain of rain under a slab of cloud
    const su = () => ({ t: { value: 0 }, k: { value: 0 }, fl: { value: 0 }, L: { value: 1 } });
    // The rain is a soft column, not a sheet: denser through its middle than at its edges (a line of sight crosses
    // more of it there: the cosine between the column's outward direction and the line of sight, on the flat), with
    // ragged edges, in heavier and lighter shafts that drift slowly round it, with faint streaks falling through them,
    // its foot blown a few metres downwind (uSl, each storm its own way), and hazed with distance like everything else.
    // The shafts and edges are worked out at the column's corners (128 round, 24 up), from the shared noise; only the
    // streaks are read for each pixel, from a flat slice of it, which costs much less in software rendering. Both
    // patterns go a whole number of times round the column, so they meet without a seam.
    const cg = new THREE.CylinderGeometry(1, 1, 1, 128, 24, true);
    cg.translate(0, 0.5, 0);
    curtain = new THREE.Mesh(cg, new THREE.ShaderMaterial({
      transparent: true, side: THREE.DoubleSide, depthWrite: false, fog: true,
      uniforms: Object.assign(su(), THREE.UniformsUtils.clone(THREE.UniformsLib.fog), { R: { value: 50 }, uSl: { value: new THREE.Vector2() }, uN: { value: HK.noise3(true) }, uS: { value: streakTex() } }),
      vertexShader: [
        '#include <fog_pars_vertex>',
        'uniform float t; uniform float k; uniform float R; uniform vec2 uSl; uniform highp sampler3D uN;',
        'varying vec2 vUv; varying float vY; varying float vA;',
        'void main(){',
        '  vUv = uv; vY = position.y;',
        '  vec4 wp = modelMatrix * vec4(position, 1.0); wp.xz += uSl * (1.0 - vY) * (1.0 - vY);',
        '  float th = abs(dot(normalize(position.xz), normalize(cameraPosition.xz - wp.xz)));',
        '  vec2 n = texture(uN, vec3(uv.x * floor(6.2832 * R / 45.0 + 0.5) + t * 0.002, vY * 99.0 / 260.0 + t * 0.004, 0.3)).rg;',
        '  vA = (0.07 + 0.38 * smoothstep(0.15, 0.85, n.r)) * smoothstep(0.0, 0.07, vY) * (0.4 + 0.6 * vY);',
        '  vA *= smoothstep(0.0, 0.5, th + 0.7 * (n.g - 0.5)) * (0.55 + 0.45 * th) * k;',
        '  vec4 mvPosition = viewMatrix * wp; gl_Position = projectionMatrix * mvPosition;',
        '  #include <fog_vertex>',
        '}'].join('\n'),
      fragmentShader: [
        HK.Post.UNTONE_GLSL,
        '#include <fog_pars_fragment>',
        'uniform float t; uniform float fl; uniform float L; uniform float R; uniform sampler2D uS;',
        'varying vec2 vUv; varying float vY; varying float vA;',
        'void main(){',
        '  float st = texture(uS, vec2(vUv.x * floor(6.2832 * R / 11.0 + 0.5), vY * 1.1 + t * 0.09)).r;',
        '  gl_FragColor = vec4(mix(vec3(0.2, 0.235, 0.29), vec3(0.07, 0.085, 0.115), vY) * L + vec3(0.5, 0.55, 0.7) * fl, vA * (0.8 + 0.4 * st));',
        '  #ifdef HK_POST', '    gl_FragColor.rgb = hkUntone(gl_FragColor.rgb);', '  #endif',
        '  #include <fog_fragment>',
        '}'].join('\n')
    }));
    HK.Post.define(curtain.material);
    const lg = new THREE.CircleGeometry(1, 40);
    lg.rotateX(-Math.PI / 2);
    lid = new THREE.Mesh(lg, new THREE.ShaderMaterial({
      transparent: true, side: THREE.DoubleSide, depthWrite: false, fog: false, uniforms: su(),
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: [
        HK.Post.UNTONE_GLSL,
        'uniform float t; uniform float k; uniform float fl; uniform float L; varying vec2 vUv;',
        'void main(){',
        '  vec2 q = vUv - 0.5; float d = length(q) * 2.0;',
        '  float n = 0.5 + 0.25 * sin(q.x * 23.0 + t * 0.21) * sin(q.y * 19.0 - t * 0.17) + 0.25 * sin((q.x + q.y) * 41.0 + t * 0.13);',
        '  float a = smoothstep(1.0, 0.5 + 0.2 * n, d) * k * 0.96;',
        '  gl_FragColor = vec4(vec3(0.07, 0.085, 0.11) * (0.7 + 0.6 * n) * L + vec3(0.55, 0.6, 0.75) * fl, a);',
        '  #ifdef HK_POST', '    gl_FragColor.rgb = hkUntone(gl_FragColor.rgb);', '  #endif',
        '}'].join('\n')
    }));
    HK.Post.define(lid.material);
    for (const m of [curtain, lid]) { m.frustumCulled = false; m.visible = false; m.renderOrder = 5; scene.add(m); }
    // Bolts: one strip for each stretch (a row of addBolt's), turned to face the camera in the vertex shader and
    // grown past its ends so it can be rounded off. The fragment shader works out how far each pixel is from the
    // stretch and lights it by that: a thin white-hot core in a tight bright halo (neither drawn thinner than about a
    // pixel: thinner than that they get fainter instead, so a far bolt doesn't break up into dashes), and a wide
    // blue-violet glow round them. The
    // strips are blended by keeping the brighter of what is there and what is drawn, so where they meet, overlap or
    // cross nothing doubles up: one smooth line, with no joints. Haze dims it with distance like everything else.
    // (the most a bolt can have is 64 stretches of channel and six branches of 16 with a fork of 8 each: 208)
    const MAXI = 4 * 208, bq = new THREE.InstancedBufferGeometry();
    bq.setIndex([0, 1, 2, 0, 2, 3]);
    bq.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0]), 3));
    const bAt = n => { const at = new THREE.InstancedBufferAttribute(new Float32Array(MAXI * n), n); at.setUsage(THREE.DynamicDrawUsage); return at; };
    bq.setAttribute('iA', bAt(4)); bq.setAttribute('iB', bAt(3)); bq.setAttribute('iW', bAt(2));
    boltA = bq.attributes.iA; boltB = bq.attributes.iB; boltW = bq.attributes.iW;
    bq.instanceCount = 0;
    boltMesh = new THREE.Mesh(bq, new THREE.ShaderMaterial({
      uniforms: Object.assign(THREE.UniformsUtils.clone(THREE.UniformsLib.fog), { uPxK: { value: 600 } }),
      fog: true, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
      vertexShader: [
        '#include <fog_pars_vertex>',
        // iA: one end and how bright it is; iB: the other end; iW: the half-widths of the core and of the glow
        'attribute vec4 iA; attribute vec3 iB; attribute vec2 iW; uniform float uPxK;',
        'varying vec2 vQ; varying float vL; varying vec3 vW;',
        'void main(){',
        '  vec3 d = iB - iA.xyz; float L = length(d); vec3 e = L > 1e-4 ? d / L : vec3(0.0, 1.0, 0.0);',
        '  vec3 s = cross(e, cameraPosition - 0.5 * (iA.xyz + iB));',
        '  s = dot(s, s) > 1e-8 ? normalize(s) : normalize(cross(e, abs(e.x) < 0.9 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 0.0, 1.0)));',
        '  vec3 end = position.x < 0.5 ? iA.xyz : iB;',
        // wide enough for the glow, or for the core and a pixel and a half either side of it at this end
        '  float px = max(-(viewMatrix * vec4(end, 1.0)).z, 0.0) / uPxK;',
        '  float hw = max(iW.y, max(iW.x, 0.75 * px) + 1.5 * px);',
        '  float al = position.x < 0.5 ? -hw : L + hw;',
        '  vQ = vec2(al, position.y * hw); vL = L; vW = vec3(iW, iA.w);',
        '  vec4 mvPosition = viewMatrix * vec4(iA.xyz + e * al + s * (position.y * hw), 1.0);',
        '  gl_Position = projectionMatrix * mvPosition;',
        '  #include <fog_vertex>',
        '}'].join('\n'),
      fragmentShader: [
        '#include <fog_pars_fragment>',
        'uniform float uPxK;',
        'varying vec2 vQ; varying float vL; varying vec3 vW;',
        'void main(){',
        '  float d = length(vec2(vQ.x - clamp(vQ.x, 0.0, vL), vQ.y));',
        '  float px = 1.0 / (gl_FragCoord.w * uPxK);',
        '  float cw = max(vW.x, 0.75 * px), iw0 = 0.08 * vW.y, iw = max(iw0, px), x = d / vW.y, f = 1.0 - min(x, 1.0);',
        // (a far core fades more slowly than its width would say: drawn by keeping the brighter, a dim line on a pale
        // sky would vanish, and lightning is the brightest thing there is; so is the haze slow to dim it)
        '  float core = sqrt(vW.x / cw) * (1.0 - smoothstep(cw - 0.5 * px, cw + 0.5 * px, d));',
        '  float halo = (iw0 / iw) * exp(-2.0 * d / iw), glow = f * f * exp(-1.8 * x), fg = 0.0;',
        '  #ifdef USE_FOG',
        '    fg = max(smoothstep(fogNear, fogFar, vFogDepth), vHkZone);',
        '  #endif',
        '  vec3 c = (vec3(1.0, 0.97, 1.0) * 1.8 * core * (1.0 - 0.35 * fg) + (vec3(0.78, 0.78, 1.0) * 0.8 * halo + vec3(0.4, 0.42, 0.9) * 0.85 * glow) * (1.0 - 0.7 * fg)) * vW.z;',
        '  gl_FragColor = vec4(min(c, vec3(1.0)), 1.0);',
        // (HK.Post: brighter than white, so it blooms)
        '  #ifdef HK_POST', '    gl_FragColor.rgb = c * 3.0;', '  #endif',
        '}'].join('\n')
    }));
    HK.Post.define(boltMesh.material);
    boltMesh.frustumCulled = false; boltMesh.visible = false; boltMesh.matrixAutoUpdate = false; boltMesh.renderOrder = 8;
    scene.add(boltMesh);
    // a flash flood's water: one disc over the whole flood, its rings closer together toward the middle (where the
    // whirlpool bends the surface down into a funnel), with the whirlpool's foam on it. Shallow water is clearer, so it
    // fades out toward the shore rather than ending in a hard line.
    const NA = 96, NRING = 32, fp = [0, 0, 0], fn = [0, 1, 0], fu = [0.5, 0.5], fi = [];
    for (let j = 1; j <= NRING; j++) {
      const rr = Math.pow(j / NRING, 1.9);
      for (let i = 0; i < NA; i++) { const a = i * TAU / NA, x = Math.cos(a) * rr, z = Math.sin(a) * rr; fp.push(x, 0, z); fn.push(0, 1, 0); fu.push(0.5 + x * 0.5, 0.5 - z * 0.5); }
    }
    for (let i = 0; i < NA; i++) fi.push(0, 1 + (i + 1) % NA, 1 + i);
    for (let j = 1; j < NRING; j++) for (let i = 0; i < NA; i++) {
      const a = 1 + (j - 1) * NA + i, b = 1 + (j - 1) * NA + (i + 1) % NA;
      fi.push(a, b, b + NA, a, b + NA, a + NA);
    }
    const fg = new THREE.BufferGeometry();
    fg.setAttribute('position', new THREE.Float32BufferAttribute(fp, 3));
    fg.setAttribute('normal', new THREE.Float32BufferAttribute(fn, 3));
    fg.setAttribute('uv', new THREE.Float32BufferAttribute(fu, 2));
    fg.setAttribute('ground', new THREE.BufferAttribute(new Float32Array(fp.length / 3), 1));
    fg.setIndex(fi);
    fg.computeBoundingSphere();
    floodRip = W.ripple.clone();
    const fm = new THREE.MeshPhongMaterial({ color: cFlood.clone(), specular: col(0xcfe0e8), shininess: 110, transparent: true, opacity: 0.9, depthWrite: false, normalMap: floodRip, normalScale: new THREE.Vector2(0.2, 0.2) });
    const fu2 = fm.userData.u = { uDip: { value: 0 }, uEye: { value: 0.1 }, uWr: { value: 0.5 }, uK: { value: 0 }, uT: { value: 0 }, uDetail: { value: 1 } };
    fm.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, fu2, W.skyU);
      const funnel = 'float fd2 = dot(position.xz, position.xz), fe2 = uEye * uEye, fc0 = fe2 / (1.0 + fe2);';
      sh.vertexShader = 'uniform float uDip; uniform float uEye; attribute float ground; varying vec2 vFl; varying float vDepth;\n' + sh.vertexShader
        .replace('#include <beginnormal_vertex>', [
          // the funnel's slope (in the disc's own units: the mesh's scale takes it back to metres)
          'vec3 objectNormal = vec3(0.0, 1.0, 0.0);',
          '{ ' + funnel + ' float fq = fd2 + fe2, fd = sqrt(fd2), fs = uDip * 2.0 * fd * fe2 / (fq * fq) / (1.0 - fc0);',
          '  vec2 fdir = position.xz / max(fd, 1e-5); objectNormal = normalize(vec3(-fdir.x * fs, 1.0, -fdir.y * fs)); }'].join('\n'))
        .replace('#include <begin_vertex>', [
          '#include <begin_vertex>',
          'vFl = position.xz;',
          '{ ' + funnel + ' transformed.y -= uDip * (fe2 / (fd2 + fe2) - fc0) / (1.0 - fc0); }',
          'vDepth = (modelMatrix * vec4(transformed, 1.0)).y - ground;'].join('\n'));
      sh.fragmentShader = 'uniform float uK; uniform float uT; uniform float uEye; uniform float uWr; uniform float uDetail; varying vec2 vFl; varying float vDepth;\n' + sh.fragmentShader
        .replace('#include <common>', [
          '#include <common>',
          W.WATER_GLSL,
          // value noise that wraps round every P cells in x (x goes round the whirlpool)
          'float fh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',
          'float fpn(vec2 p, float P) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); float x0 = mod(i.x, P), x1 = mod(i.x + 1.0, P);',
          '  return mix(mix(fh(vec2(x0, i.y)), fh(vec2(x1, i.y)), f.x), mix(fh(vec2(x0, i.y + 1.0)), fh(vec2(x1, i.y + 1.0)), f.x), f.y); }'].join('\n'))
        .replace('#include <color_fragment>', [
          '#include <color_fragment>',
          'float hkFoam = 0.0, hkHole = 0.0, hkD = length(vFl);',
          '{',
          '  float d = hkD, A = atan(vFl.y, vFl.x) / 6.2831853, ld = log(max(d, 0.004));',
          '  float w = uK * smoothstep(uWr, uWr * 0.3, d); w *= w;',
          // the arms: three broad ones and eight fine ones, winding in to the eye and turning with the current, each
          // broken up along its length (by noise that drifts slowly along it)
          '  float p1 = 3.0 * A - 1.03 * ld - uT * 0.366, p2 = 8.0 * A - 2.4 * ld - uT * 0.62;',
          '  float a1 = smoothstep(0.55, 0.97, 0.5 + 0.5 * cos(6.2831853 * p1));',
          '  float a2 = pow(0.5 + 0.5 * cos(6.2831853 * p2), 7.0);',
          '  float b1 = fpn(vec2(p1 * 2.0, ld * 1.7 - uT * 0.22), 6.0), b2 = fpn(vec2(p2 * 2.0, ld * 3.2 - uT * 0.4), 16.0);',
          '  float f1 = a1 * smoothstep(0.32, 0.78, b1) * (0.55 + 0.45 * fpn(vec2(p1 * 6.0, ld * 6.0), 18.0));',
          '  float f2 = a2 * smoothstep(0.4, 0.85, b2) * 0.75;',
          // churned white water round the eye
          '  float ring = smoothstep(uEye * 0.75, uEye * 1.1, d) * (1.0 - smoothstep(uEye * 1.2, uEye * 2.4, d));',
          '  float ch = fpn(vec2(A * 28.0 - uT * 0.8, ld * 7.0 - uT * 1.3), 28.0);',
          '  hkFoam = clamp((f1 + f2) * w * smoothstep(uEye * 0.6, uEye * 1.3, d) + uK * ring * smoothstep(0.35, 0.8, ch), 0.0, 1.0);',
          // and, close to, fine streaks drawn out along the current
          // (not at Fast quality)
          '  if (uDetail > 0.5) {',
          '    hkFoam *= 0.5 + 0.5 * fpn(vec2(A * 96.0 - uT * 1.1, ld * 22.0 - uT * 1.8), 96.0);',
          // and closer still, finer ones (faded out with distance, where they would only shimmer)
          '    float fine = 1.0 - smoothstep(10.0, 35.0, length(vViewPosition));',
          '    hkFoam = clamp(hkFoam * mix(1.0, 0.3 + fpn(vec2(A * 384.0 - uT * 4.4, ld * 88.0 - uT * 7.0), 384.0), fine), 0.0, 1.0);',
          '  }',
          // the eye: a dark hole
          '  hkHole = uK * (1.0 - smoothstep(uEye * 0.35, uEye * 1.1, d));',
          // the water between the arms darker, so the swirl shows even where there is no foam
          '  diffuseColor.rgb *= 1.0 - 0.16 * w * (0.5 - 0.5 * cos(6.2831853 * p1));',
          '  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.8, 0.84, 0.82), hkFoam * 0.85);',
          '  diffuseColor.rgb *= 1.0 - 0.8 * hkHole;',
          '}'].join('\n'))
        // foam is matte: no glint off it
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + W.WATER_FINE)
        .replace('#include <lights_phong_fragment>', '#include <lights_phong_fragment>\nmaterial.specularStrength *= 1.0 - 0.9 * hkFoam;')
        // the water as the ponds have it (world.js), with the foam and the eye laid on it nearly solid, faded out at the disc's rim
        .replace('#include <opaque_fragment>', [
          'vec3 wUp = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);',
          'vec4 wc = hkWater(reflectedLight.directDiffuse + reflectedLight.indirectDiffuse, reflectedLight.directSpecular, vDepth, normal, nonPerturbedNormal, normalize(vViewPosition), wUp, length(vViewPosition));',
          'wc = mix(wc, vec4(outgoingLight, 0.97), clamp(max(hkFoam, hkHole), 0.0, 1.0));',
          'wc.a *= smoothstep(1.0, 0.965, hkD);',
          'gl_FragColor = wc;'].join('\n'));
    };
    fm.customProgramCacheKey = () => 'hk-flood';
    floodMesh = new THREE.Mesh(fg, fm);
    floodMesh.visible = false; floodMesh.renderOrder = 3;
    scene.add(floodMesh);
  };

  // the supply crate (KIND.drop): a plank box with iron corners, canvas straps and a painted band; its lid; a striped
  // canopy; and the cords between them (eight from the canopy's edge to a knot, four from the knot to the corners)
  function buildCrate(scene) {
    sceneRef = scene;
    const G = HK.Geo, P = (g, c) => G.paint(g, c), w1 = col(0x8c6642), w2 = col(0x7a5636), w3 = col(0x94704a), hollow = col(0x24180e), iron = col(0x3a3e45), canvas = col(0x4a4636), band = col(0xd8582a);
    const cp = [];
    [w1, w2, w3].forEach((c, i) => cp.push(G.place(P(G.box(1.04, 0.215, 0.72), i < 2 ? c : (x, y, z, nx, ny, nz, o) => o.copy(ny > 0.9 ? hollow : c)), 0, 0.1125 + i * 0.225, 0)));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) cp.push(G.place(P(G.box(0.08, 0.7, 0.08), iron), sx * 0.5, 0.35, sz * 0.34));
    for (const sx of [-1, 1]) cp.push(G.place(P(G.box(0.07, 0.705, 0.73), canvas), sx * 0.3, 0.352, 0));
    cp.push(G.place(P(G.box(0.36, 0.24, 0.725), band), 0, 0.36, 0));
    for (const sz of [-1, 1]) cp.push(G.place(P(G.box(1.0, 0.035, 0.05), w2), 0, 0.685, sz * 0.335));
    for (const sx of [-1, 1]) cp.push(G.place(P(G.box(0.05, 0.035, 0.67), w2), sx * 0.495, 0.685, 0));
    crateGeo = G.merge(cp);
    lidGeo = G.merge([G.place(P(G.box(1.06, 0.06, 0.74), w3), 0, 0.03, 0)].concat([-1, 1].map(sx => G.place(P(G.box(0.072, 0.066, 0.75), canvas), sx * 0.3, 0.033, 0))));
    crateMat = new THREE.MeshLambertMaterial({ vertexColors: true });
    // the canopy: a cap of a sphere, squashed to a dome, in sixteen gores of orange and cream
    const TH = 1.25, cg = new THREE.SphereGeometry(1, 16, 6, 0, TAU, 0, TH).toNonIndexed();
    cg.deleteAttribute('uv');
    const cpos = cg.attributes.position, ccol = new Float32Array(cpos.count * 3), gA = col(0xc9532a), gB = col(0xdcd2bb), c0 = Math.cos(TH);
    for (let i = 0; i < cpos.count; i += 3) {
      const ax = cpos.getX(i) + cpos.getX(i + 1) + cpos.getX(i + 2), az = cpos.getZ(i) + cpos.getZ(i + 1) + cpos.getZ(i + 2);
      const c = Math.floor((Math.atan2(az, ax) + Math.PI) / TAU * 16) % 2 ? gA : gB;
      for (let j = i; j < i + 3; j++) { const k = 0.74 + 0.26 * (cpos.getY(j) - c0) / (1 - c0); ccol[j * 3] = c.r * k; ccol[j * 3 + 1] = c.g * k; ccol[j * 3 + 2] = c.b * k; }
    }
    cg.setAttribute('color', new THREE.BufferAttribute(ccol, 3));
    const ky = CHUTE_H / (1 - Math.cos(TH));
    cg.scale(CHUTE_R / Math.sin(TH), ky, CHUTE_R / Math.sin(TH));
    cg.translate(0, -Math.cos(TH) * ky, 0);
    cg.computeBoundingSphere();
    chuteGeo = cg;
    chuteMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    const cv = [], kn = CRATE_H + 1.25, top = CRATE_H + HANG;
    for (let k = 0; k < 8; k++) { const a = (k + 0.5) * TAU / 8; cv.push(Math.cos(a) * CHUTE_R, top, Math.sin(a) * CHUTE_R, 0, kn, 0); }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) cv.push(0, kn, 0, sx * 0.5, CRATE_H, sz * 0.34);
    cordGeo = new THREE.BufferGeometry();
    cordGeo.setAttribute('position', new THREE.Float32BufferAttribute(cv, 3));
    cordGeo.computeBoundingSphere();
    cordMat = new THREE.LineBasicMaterial({ color: 0x2b2822 });
    void scene;
  }
  // how much was drawn last frame (for measuring)
  A.counts = () => ({ puffs: nP, decals: nD, birds: nB });

  // every frame, straight after the sky is set (it changes the light, the fog and how far you can see)
  let drawDt = 0.016;
  A.draw = function (cam, dt) {
    A.eye.copy(cam);
    if (!puffMesh) return;
    const M = HK.Match, live = M.phase !== 'menu' && events.length > 0, t = M.time();
    nP = 0; nD = 0; nB = 0; A.dark = 0; A.rainFar = 0; A.floodNear = 0; A.gale = 0; A.herd = 0; herdDraw.n = 0; W.galeU.uGale.value.w = 0; drawDt = dt > 0 ? dt : 0.016;
    puffMesh.material.uniforms.time.value = decMesh.material.uniforms.time.value = t; W.burnU.uBurnT.value = t;
    curtain.visible = lid.visible = false;
    if (floodMesh) floodMesh.visible = false;
    if (!live) for (const e of events) if (e.m) for (const k in e.m) e.m[k].visible = false;
    if (live) {
      for (let i = 0; i < events.length; i++) { const e = events[i]; if (e.placed && (!e.done || e.m) && t >= e.ta) KIND[e.kind].draw(e, t, cam); }
      wetMarks(t);
      // where lightning has been: blasted black ground, smoking for a moment
      for (let i = 0; i < scorch.length; i++) {
        const s = scorch[i], age = t - s.t0;
        if (age > 55 || age < 0 || Math.abs(cam.x - s.x) > 150 || Math.abs(cam.z - s.z) > 150) continue;
        decal(s.x, s.y + 0.04, s.z, s, s.r * 1.15, 0.012, 0.011, 0.01, 0.8 * (1 - smooth(35, 55, age)), 0, 0.55, 4);
        if (age < 3) {
          decal(s.x, s.y + 0.06, s.z, s, s.r * 0.6, 1, 0.35, 0.05, 0.7 * (1 - age / 3), 1, 0);
          const L = lightK();
          for (let j = 0; j < 3; j++) { const q = age * 0.7 + j / 3, ph = q - Math.floor(q); puff(s.x + Math.sin(j * 2 + i) * 0.4, s.y + 0.3 + ph * 4, s.z + Math.cos(j * 3 + i) * 0.4, 0.8 + ph * 1.6, 0.8 + ph * 1.6, 0.5 * L, 0.5 * L, 0.5 * L, 0.3 * (1 - ph) * (1 - age / 3), 0, 3); }
        }
      }
      // anyone alight: flames on the body and limbs, and smoke off them
      for (const c of M.chars) {
        if (!(c.burnT > 0) || c.hidden || !c.J) continue;
        const kk = Math.min(1, c.burnT), L = lightK();
        for (let j = 0; j < 6; j++) {
          const p = c.J[BURN_AT[j]], q = t * (1.9 + 0.3 * j) + j * 0.41, ph = q - Math.floor(q), grow = Math.sin(Math.PI * Math.pow(ph, 0.6));
          flame(p.x + Math.sin(q * 7 + j) * 0.06, p.y - 0.14, p.z + Math.cos(q * 6 + j) * 0.06, 0.42, (0.5 + 0.5 * grow) * (j < 2 ? 0.95 : 0.6), Math.min(1, grow * 2.5) * kk, 1);
        }
        const q = t * 0.9, ph = q - Math.floor(q), g = 0.08 * L + 0.012;
        puff(c.J.head.x + ph * 0.6, c.J.head.y + 0.3 + ph * 2.4, c.J.head.z, 0.5 + ph * 1.2, 0.5 + ph * 1.2, g, g, g, 0.45 * kk * (1 - ph) * Math.min(1, ph * 6), 0, 3);
      }
    }
    // a flash where each bolt lands (the cloud it comes out of is lit in the storm's own drawing)
    for (const b of bolts) {
      const age = t - b.t0;
      if (age > 0.36 || age < 0) continue;
      const km = boltK(age)[0];
      puff(b.x, b.y + 0.8, b.z, 8, 8, 0.2 * km, 0.21 * km, 0.28 * km, 1, 1, 0);
    }
    puffMesh.visible = nP > 0; decMesh.visible = nD > 0; birdIM.visible = nB > 0;
    if (nP) { puffMesh.geometry.instanceCount = nP; for (const k in puffMesh.at) puffMesh.at[k].needsUpdate = true; }
    if (nD) { decMesh.geometry.instanceCount = nD; for (const k in decMesh.at) decMesh.at[k].needsUpdate = true; }
    if (nB) { birdIM.count = nB; birdIM.instanceMatrix.needsUpdate = true; }
    // the bolts (their glows above were drawn with the sprites)
    let o = 0;
    const ba = boltA.array, bb = boltB.array, bw = boltW.array, MAXI = boltW.count;
    for (let i = bolts.length - 1; i >= 0; i--) {
      const b = bolts[i], age = t - b.t0;
      if (age > 0.36 || age < 0) { bolts.splice(i, 1); continue; }
      const bk = boltK(age), km = bk[0], kb = bk[1], R = b.rows;
      for (let j = 0; j < b.n && o < MAXI; j++, o++) {
        const q = j * BOLT_N;
        ba[o * 4] = R[q]; ba[o * 4 + 1] = R[q + 1]; ba[o * 4 + 2] = R[q + 2]; ba[o * 4 + 3] = R[q + 8] * (R[q + 9] ? kb : km);
        bb[o * 3] = R[q + 3]; bb[o * 3 + 1] = R[q + 4]; bb[o * 3 + 2] = R[q + 5];
        bw[o * 2] = R[q + 6]; bw[o * 2 + 1] = R[q + 7];
      }
    }
    boltMesh.visible = o > 0;
    if (o) {
      boltMesh.geometry.instanceCount = o; boltA.needsUpdate = boltB.needsUpdate = boltW.needsUpdate = true;
      // how many pixels a metre is, one metre in front of the camera (for the core's least width)
      const cam = HK.Game.camera;
      boltMesh.material.uniforms.uPxK.value = cam.projectionMatrix.elements[5] * HK.Game.renderer.getDrawingBufferSize(_bv2).y / 2;
    }
    // under the storm: rain, a dark sky and a close horizon; and the sky lit for an instant by each bolt
    const S = HK.Sky, dk = live ? A.dark : 0, fl = A.flash * (HK.settings.flash ? 1 : 0.3);
    rain.visible = dk > 0.02;
    if (rain.visible) {
      const u = rain.material.uniforms, L = 0.3 + 0.7 * S.light;
      u.cam.value.copy(cam); u.time.value = t; u.alpha.value = dk * 0.42;
      u.colr.value.setRGB(0.62 * L + fl, 0.68 * L + fl, 0.78 * L + fl);
    }
    if (dk > 0.005 || fl > 0.005) {
      const L = 0.25 + 0.75 * S.light, fog = S.scene.fog, u = S.domeMat.uniforms;
      S.sun.intensity *= 1 - 0.65 * dk;
      S.hemi.intensity = S.hemi.intensity * (1 - 0.2 * dk) + fl * 1.1;
      _c.copy(cStorm).multiplyScalar(L); _c2.copy(cStormTop).multiplyScalar(L);
      fog.color.lerp(_c, 0.78 * dk); fog.near = lerp(fog.near, 10, 0.6 * dk); fog.far = S.fogFar = lerp(fog.far, 150, 0.6 * dk);
      u.top.value.lerp(_c2, 0.9 * dk); u.hor.value.lerp(_c, 0.82 * dk); u.cloudCol.value.lerp(_c, 0.8 * dk); u.cloudShade.value.lerp(_c2, 0.8 * dk);
      u.sunCol.value.multiplyScalar(1 - 0.92 * dk);
      if (fl > 0.005) { u.top.value.addScalar(fl * 0.25); u.hor.value.addScalar(fl * 0.3); }
    }
    A.flash = Math.max(0, A.flash - dt * 5);
  };
})();
