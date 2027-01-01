/*
 * Starving Trials: fighting.
 *
 * A swing has three parts: windup, the cut itself, and recovery. During the cut the game sweeps the weapon's real
 * position (the same one that is drawn) through the air and checks it against each body's limbs. Nothing is hit unless
 * the blade passes through it: not by standing close, not by aiming a reticle at someone.
 *
 * What happens when a blade arrives is decided by whoever is being hit ("resolve"), from what they are doing:
 *   guard raised a moment ago          -> parry: the attacker is staggered and open
 *   guard already up                   -> block: costs the blocker stamina; out of stamina = guard broken
 *   swinging back at the same moment   -> clash: the blades meet, both recoil, nobody is hurt
 *   otherwise                          -> hit: damage by weapon, cut and body part
 * Online, the attacker's browser spots the contact and the victim's browser resolves it, so a block is judged on the
 * blocker's own screen (see net.js). Both sides play the matching animation: the guard snaps to the incoming blade.
 * A weapon held on guard is in the sweep too, in front of the body, so a blocked blade stops where it meets it (and
 * the sparks fly there) rather than at the body behind it; whether it is a block is still decided as above.
 */
(function () {
  'use strict';
  const HK = window.HK, T = HK.TUNING, W = HK.World, Rig = HK.Rig, clamp = HK.clamp;
  const C = HK.Combat = {};
  const V = () => new THREE.Vector3();
  const s0 = V(), s1 = V(), _p = V(), _d = V(), _v = V(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), _y = new THREE.Vector3(0, 1, 0), _x = V(), _z = V();
  const _g0 = V(), _g1 = V(), _gp = V();

  C.setAct = function (c, type, o) {
    c.act = Object.assign({ type, t: 0, seq: ++c.actSeq, t0: HK.now() }, o || {});
    return c.act;
  };
  C.idle = function (c) { c.drawK = 0; return C.setAct(c, 'idle'); };

  // ------------------------------------------------------------------ starting things
  C.tryAttack = function (c, heavy) {
    const a = c.act, def = Rig.defOf(c.item), cls = Rig.clsOf(c.item);
    if (!c.canAct()) return false;
    let chain = false;
    if (a.type === 'attack') {
      if (a.t < a.w + a.r + a.rc * 0.3) { c.queued = heavy ? 2 : 1; c.queuedT = 0.32; return false; }
      chain = true;
    } else if (a.type !== 'idle' && a.type !== 'guard') return false;
    if (c.stamina < 2) { if (c.isLocal) { HK.emit('msg', HK.t('Out of breath.')); HK.emit('nostam'); } return false; }
    const set = Rig.ATTACKS[cls];
    let clip, combo = 0;
    if (heavy) clip = set.heavy;
    else { combo = (chain && !a.heavy && c.comboT > 0) ? (c.combo + 1) % set.light.length : 0; clip = set.light[combo]; }
    const tm = def.tm, tired = c.rest < T.TIRED_AT ? 1.15 : 1, quick = c.riposteT > 0 ? 0.55 : 1;
    c.riposteT = 0;
    C.setAct(c, 'attack', { clip, heavy: !!heavy, w: tm[0] * (heavy ? 1.55 : 1) * tired * (chain ? 0.8 : 1) * quick, r: tm[1], rc: tm[2] * (heavy ? 1.15 : 1), from: new Float64Array(c.up), hit: [], held: !heavy && c.inp.attackHeld });
    c.combo = combo; c.comboT = 1.3; c.queued = 0;
    c.stamina = Math.max(0, c.stamina - def.stam * (heavy ? 1.6 : 1)); c.stamT = T.STAM_DELAY;
    return true;
  };
  C.setGuard = function (c, on) {
    const a = c.act;
    if (on) {
      // raising a guard cancels a swing that hasn't started cutting yet
      if (a.type === 'idle' || (a.type === 'attack' && a.t < a.w * 0.85)) { C.setAct(c, 'guard', {}); if (c.isLocal) HK.emit('sfx', 'guard'); }
    } else if (a.type === 'guard') C.idle(c);
  };
  C.tryThrow = function (c) {
    if (c.act.type !== 'idle' || !c.item) return;
    const d = HK.ITEMS[c.item];
    if (d.kind !== 'weapon') return;
    // (a spear like a javelin: its own clip)
    C.setAct(c, 'throw', { clip: d.cls === 'spear' ? 'throwS' : 'throw', w: 0.3, r: 0.14, rc: 0.3, from: new Float64Array(c.up), thrown: false });
    c.stamina = Math.max(0, c.stamina - 10); c.stamT = T.STAM_DELAY;
  };
  // bow: hold attack to draw, let go to loose
  C.bow = function (c, dt) {
    const inp = c.inp, a = c.act;
    c.aiming = inp.block;
    if (a.type === 'idle' && inp.attackHeld) {
      if (c.arrowsN <= 0) { if (inp.attack && c.isLocal) HK.emit('msg', HK.t('No arrows.')); }
      else if (c.stamina > 4) { C.setAct(c, 'draw', {}); c.drawT = 0; c.stamina -= 6; c.stamT = T.STAM_DELAY; if (c.isLocal) HK.emit('sfx', 'draw'); }
    }
    if (c.act.type === 'draw') {
      c.drawT = Math.min(T.BOW_DRAW, c.drawT + dt); c.drawK = c.drawT / T.BOW_DRAW;
      if (c.drawK >= 1) { c.stamina = Math.max(0, c.stamina - 5 * dt); c.stamT = T.STAM_DELAY; }
      if (!inp.attackHeld || c.stamina <= 0) {
        if (c.drawK > 0.22) C.shoot(c, c.drawK);
        c.drawK = 0;
        C.setAct(c, 'loose', { dur: 0.32 });
      }
    }
  };

  // ------------------------------------------------------------------ every step
  C.tick = function (c, dt) {
    const a = c.act;
    // a blade that has just cut into someone drags for a moment before it carries on through (a.bite: for how much
    // longer; see C.outcome)
    if (a.bite > 0) { a.bite -= dt; a.t += dt * BITE_RATE; } else a.t += dt;
    if (c.queuedT > 0) { c.queuedT -= dt; if (c.queuedT <= 0) c.queued = 0; }
    switch (a.type) {
      case 'attack': {
        const info = Rig.CLIP_INFO[a.clip];
        // Hold the attack button and the swing is held back at the top of its windup for a moment, then becomes a
        // heavy cut. A tap (even a slow one) is always the light cut.
        if (a.held && !c.inp.attackHeld) a.held = false;
        if (a.held && !a.heavy && a.t >= a.w) {
          a.t = a.w; a.hold = (a.hold || 0) + dt;
          if (a.hold >= 0.22 && c.stamina > 4) {
            const def = Rig.defOf(c.item), set = Rig.ATTACKS[Rig.clsOf(c.item)];
            C.setAct(c, 'attack', { clip: set.heavy, heavy: true, w: def.tm[0] * 0.75, r: def.tm[1], rc: def.tm[2] * 1.15, from: new Float64Array(c.up), hit: [] });
            c.stamina = Math.max(0, c.stamina - def.stam * 0.6);
          }
          break;
        }
        if (!a.stepped && a.t >= a.w) {
          a.stepped = true;
          HK.emit('swing', c);
        }
        if (c.queued && a.t >= a.w + a.r + a.rc * 0.3) { const q = c.queued; c.queued = 0; C.tryAttack(c, q === 2); }
        else if (a.t >= a.w + a.r + a.rc) C.idle(c);
        break;
      }
      case 'throw':
        if (!a.thrown && a.t >= a.w + a.r * 0.55) { a.thrown = true; C.release(c); }
        if (a.t >= a.w + a.r + a.rc) C.idle(c);
        break;
      case 'recoil': case 'stagger': case 'flinch': case 'loose': case 'pickup':
        if (a.t >= a.dur) C.idle(c);
        break;
      case 'eat': case 'use':
        if (a.t >= a.dur) { c.finishConsume(a); C.idle(c); }
        break;
    }
  };

  // ------------------------------------------------------------------ the sweep: does the blade pass through anyone?
  // What of a weapon can take a blow on guard (metres along it from the hand): the hilt and the hands on it and the
  // blade, the whole of an axe's haft or a spear's shaft, a bow's stave; with a little to spare, so a blow that comes
  // in at the hands is taken on the hilt. Fists guard with the forearms, which are hit boxes anyway.
  const GSEG = { knife: [-0.06, 0.31], sword: [-0.08, 0.94], axe: [-0.3, 0.6], spear: [-0.6, 1.45], bow: [-0.6, 0.6] };
  // (a blow taken on the weapon counts as one on the hands that hold it, should the guard be down by the time it is
  // judged: online, the attacker's screen sees the guard a moment late)
  const GCAP = [null, null, 0, 'arm'];
  function guardSeg(t) {
    const g = t.item && GSEG[Rig.clsOf(t.item)], wp = t.wp;
    if (!g || !wp.fresh) return false;
    _g0.copy(wp.pos).addScaledVector(wp.dir, g[0] + (wp.sl || 0)); _g1.copy(wp.pos).addScaledVector(wp.dir, g[1] + (wp.sl || 0));
    return true;
  }
  function sweep(c, chars, animals) {
    const a = c.act, wp = c.wp, def = Rig.defOf(c.item), rad = def.b[2];
    const travel = Math.max(wp.b1.distanceTo(wp.pb1), wp.b0.distanceTo(wp.pb0));
    const n = clamp(Math.ceil(travel / 0.09), 1, 9);
    for (let i = 1; i <= n; i++) {
      const k = i / n;
      s0.lerpVectors(wp.pb0, wp.b0, k); s1.lerpVectors(wp.pb1, wp.b1, k);
      // a tree trunk stops a blade
      const tr = W.nearestTree(s1.x, s1.z, 0.04);
      if (tr && s1.y > tr.y && s1.y < tr.y + tr.h * 0.8 && Rig.clsOf(c.item) !== 'fist') {
        HK.emit('fx', 'wood', s1.x, s1.y, s1.z);
        C.recoil(c, 0.26);
        return;
      }
      for (let pass = 0; pass < 2; pass++) {
        const list = pass ? animals : chars;
        for (let j = 0; j < list.length; j++) {
          const t = list[j];
          if (t === c || !t.alive || t.hidden || a.hit.indexOf(t.id) >= 0) continue;
          const dx = t.pos.x - c.pos.x, dz = t.pos.z - c.pos.z;
          if (dx * dx + dz * dz > 16 || Math.abs(t.pos.y - c.pos.y) > 3.5) continue;
          const caps = t.caps;
          let best = null, bd = 1e9;
          // a weapon held up on guard, facing the blow: the blade meets it before the body (where the two cross); and
          // a blade that has reached the body with the guard right beside it (the hit boxes are generous: an axe's
          // reaches 30 cm round the spine) is taken to have met the guard on the way
          const gd = t.isChar && t.act.type === 'guard' && guardSeg(t) && frontOf(t, c.pos.x, c.pos.z);
          let g2 = 1e9, gs = 0, gt = 0, met = false;
          if (gd) { g2 = HK.segSegDist2(s0, s1, _g0, _g1); gs = HK.segS; gt = HK.segT; if (g2 < (rad + 0.05) * (rad + 0.05)) { best = GCAP; met = true; } }
          if (!best) {
            for (let q = 0; q < caps.length; q++) {
              const cp = caps[q], rr = rad + cp[2], d2 = HK.segSegDist2(s0, s1, cp[0], cp[1]);
              if (d2 < rr * rr && d2 < bd) { bd = d2; best = cp; _p.copy(s0).lerp(s1, HK.segS); }
            }
            met = !!best && g2 < (rad + 0.15) * (rad + 0.15);
          }
          if (!best) continue;
          if (met) { _p.copy(s0).lerp(s1, gs); _gp.copy(_g0).lerp(_g1, gt); _p.lerp(_gp, 0.5); }
          a.hit.push(t.id);
          const info = Rig.CLIP_INFO[a.clip];
          let dmg = def.dmg * info.dm * (a.heavy ? 1.25 : 1) * (Rig.PART_MULT[best[3]] || 1) * (a.hit.length > 1 ? 0.6 : 1);
          // from behind
          const behind = t.isChar && Math.abs(HK.angDiff(Math.atan2(c.pos.x - t.pos.x, c.pos.z - t.pos.z), t.yaw)) > 2.2;
          if (behind) dmg *= Rig.clsOf(c.item) === 'knife' ? 1.6 : 1.2;
          _d.subVectors(wp.b1, wp.pb1).normalize();
          const cl = { aid: c.id, tid: t.id, seq: a.seq, kind: 'melee', w: c.item || 'fist', dmg: Math.round(dmg * 10) / 10, heavy: a.heavy ? 1 : 0, part: best[3],
            px: _p.x, py: _p.y, pz: _p.z, dx: _d.x, dy: _d.y, dz: _d.z, ax: c.pos.x, az: c.pos.z, th: HK.now(), cost: def.hitCost * (a.heavy ? 1.7 : 1) };
          C.claim(c, t, cl);
          if (c.act !== a) return;      // the swing was stopped (blocked, parried, clashed)
        }
      }
    }
  }
  C.sweepAll = function (chars, animals) {
    for (let i = 0; i < chars.length; i++) {
      const c = chars[i], a = c.act;
      if (!c.owned || !c.alive || a.type !== 'attack' || a.t < a.w || a.t > a.w + a.r + 0.02) continue;
      sweep(c, chars, animals);
    }
  };

  // ------------------------------------------------------------------ a contact: who decides, and what each side does
  C.claim = function (att, tgt, cl) {
    // (the same bot can't strike the same person again at once: HK.LEVELS)
    if (cl.kind === 'melee' && HK.AI.waits(att, tgt) > 0) return;
    if (att.ai && att.isChar) { const s = HK.AI.softer(att, tgt); if (s < 1) { cl.dmg = Math.round(cl.dmg * s * 10) / 10; if (cl.cost) cl.cost *= s; } }      // (Easy bots)
    const M = HK.Match;
    // (where it struck, as seen from the one hit: across them to their right, up from their feet and ahead of them, and
    // the way it was going the same way, so the browser that decides the hit can find the spot on its own view of them,
    // which is a moment on from ours, for the wound it leaves: rig.js)
    if (tgt.isChar) {
      const s = Math.sin(tgt.yaw), k = Math.cos(tgt.yaw), rx = cl.px - tgt.pos.x, rz = cl.pz - tgt.pos.z, r = HK.r2;
      cl.rl = [r(s * rz - k * rx), r(cl.py - tgt.pos.y), r(s * rx + k * rz)];
      cl.rd = [r(s * (cl.dz || 0) - k * (cl.dx || 0)), r(cl.dy || 0), r(s * (cl.dx || 0) + k * (cl.dz || 0))];
    }
    if (tgt.owned) {
      const out = C.resolve(tgt, cl);
      HK.AI.landed(att, tgt, cl, out);
      C.outcome(att, cl, out);
      M.sendResult(cl, out, tgt);
    } else {
      // someone else's character: act on a best guess now, their browser sends the real answer (C.result)
      const pred = C.predict(tgt, cl);
      HK.AI.landed(att, tgt, cl, pred);
      att.pending = att.pending || {};
      att.pending[cl.seq + ':' + cl.tid] = pred;
      C.outcome(att, cl, pred);
      if (pred === 'hit') HK.emit('fx', 'hit', cl.px, cl.py, cl.pz, cl.dx, cl.dy, cl.dz);
      else HK.emit('fx', 'spark', cl.px, cl.py, cl.pz);
      if (pred === 'hit' && cl.kind === 'arrow') Rig.lodge(tgt, cl.seq + ':' + cl.tid, cl.px, cl.py, cl.pz, cl.dx, cl.dy, cl.dz);
      // (and the wound it leaves, where we see it go in, until their browser says where: net.js)
      if (pred === 'hit' && tgt.isChar) Rig.wound(tgt, cl.aid + ':' + cl.seq + ':' + cl.tid, Rig.woundAt(tgt, cl.px, cl.py, cl.pz, cl.dx, cl.dy, cl.dz), Rig.woundKind(cl.kind, cl.w, cl.heavy));
      M.sendClaim(cl);
    }
  };
  // how long a hit stops you: a jab barely, an axe properly (so quick weapons can't lock someone down)
  const FLINCH = { fist: 0.14, knife: 0.16, sword: 0.28, axe: 0.34, spear: 0.28, bow: 0.2, wolf: 0.2, boar: 0.5, hound: 0.24 };
  // A blow that lands jolts them (rig.js): knocked the way the blade was going (dx, dz) and back, or forward if it came
  // from behind (ax, az: from them toward the attacker); harder for more damage (flinchA), taken most by the part it hit
  // (flinchP: 1 the head, 2 an arm, 3 a leg) and a little longer for a heavy blow (flinchR: how fast flinchK runs down).
  // The flash (flashK, body.js's B.hit) is fainter for a light blow: a jab only brightens them a little.
  // Only the look: nothing else reads these.
  const FL_PART = { head: 1, arm: 2, leg: 3 };
  C.jolt = function (v, dx, dz, ax, az, dmg, part, heavy) {
    const lat = dx != null && dz != null ? dz * Math.sin(v.yaw) - dx * Math.cos(v.yaw) : 0, al = Math.hypot(ax, az) || 1;
    v.flinchK = 1; v.flashK = dmg != null ? clamp(0.5 + dmg / 40, 0.6, 1) : 1;
    v.flinchSide = Math.abs(lat) > 0.25 ? (lat > 0 ? -1 : 1) : (Math.random() < 0.5 ? 1 : -1);
    v.flinchF = (Math.sin(v.yaw) * ax + Math.cos(v.yaw) * az) / al > -0.25 ? 1 : -1;
    v.flinchA = dmg != null ? clamp(0.45 + dmg / 40, 0.55, 1.5) : 1; v.flinchP = FL_PART[part] || 0; v.flinchR = heavy ? 3.2 : 4.2;
  };
  const frontOf = (v, ax, az) => Math.abs(HK.angDiff(Math.atan2(ax - v.pos.x, az - v.pos.z), v.yaw)) < T.BLOCK_ARC;
  C.predict = function (v, cl) {
    if (v.isChar && v.act.type === 'guard' && (cl.kind === 'melee' || cl.kind === 'bite') && frontOf(v, cl.ax, cl.az)) return 'block';
    return 'hit';
  };
  // A blow between two contenders, landed or stopped, on every page that hears of it: neither is just sitting there
  // (match.js: crows). An animal counts for the one it goes for.
  C.fought = function (v, aid) { const a = HK.Match.byId(aid), now = HK.now(); if (!v || !v.isChar || !a || a === v) return; v.foughtT = now; if (a.isChar) a.foughtT = now; };
  // Decide what a contact does to v (who must be simulated here), apply it, and say what happened.
  C.resolve = function (v, cl) {
    if (v.alive) C.fought(v, cl.aid);
    if (!v.alive) return 'none';
    if (v.isAnimal) { v.flashK = 1; HK.AI.hurtAnimal(v, cl); HK.emit('fx', 'hit', cl.px, cl.py, cl.pz, cl.dx, cl.dy, cl.dz); return 'hit'; }
    const a = v.act;
    let out = 'hit';
    if ((cl.kind === 'melee' || cl.kind === 'bite') && frontOf(v, cl.ax, cl.az)) {
      if (a.type === 'guard') {
        const eff = Rig.defOf(v.item).guardEff || 1, cost = (cl.cost || 10) * eff;
        if (a.t <= T.PARRY_WINDOW) out = 'parry';
        else if (v.stamina >= cost * 0.45) { out = 'block'; v.stamina = Math.max(0, v.stamina - cost); v.stamT = T.STAM_DELAY; }
        else out = 'break';
      } else if (a.type === 'attack' && cl.kind === 'melee' && a.t > a.w - 0.1 && a.t < a.w + a.r + 0.06) out = 'clash';
    }
    const ax = cl.ax - v.pos.x, az = cl.az - v.pos.z, al = Math.hypot(ax, az) || 1;
    if (out === 'hit') {
      // the wound it leaves, where it went in on them as they are here (from where it struck, as seen from them: claim)
      // and sent with the result, so every browser puts it in the same place (rig.js, net.js)
      const wk = Rig.woundKind(cl.kind, cl.w, cl.heavy);
      if (wk) {
        let px = cl.px, py = cl.py, pz = cl.pz, dx = cl.dx, dy = cl.dy, dz = cl.dz;
        if (cl.rl) {
          const s = Math.sin(v.yaw), k = Math.cos(v.yaw), l = cl.rl, d = cl.rd || [0, 0, 0];
          px = v.pos.x - k * l[0] + s * l[2]; py = v.pos.y + l[1]; pz = v.pos.z + s * l[0] + k * l[2];
          dx = s * d[2] - k * d[0]; dy = d[1]; dz = s * d[0] + k * d[2];
        }
        const rec = Rig.woundAt(v, px, py, pz, dx, dy, dz);
        if (rec) { Rig.wound(v, cl.aid + ':' + cl.seq + ':' + cl.tid, rec, wk); cl.wr = rec.concat(wk); }
      }
    }
    if (out === 'hit' || out === 'break') {
      const dmg = out === 'break' ? cl.dmg * 0.35 : cl.dmg;
      if (out === 'break') { v.stamina = 0; v.stamT = T.STAM_DELAY * 1.5; }
      v.hurt(dmg, cl);
      // (an arrow stays in them where it went in: rig.js)
      if (out === 'hit' && cl.kind === 'arrow') Rig.lodge(v, cl.seq + ':' + cl.tid, cl.px, cl.py, cl.pz, cl.dx, cl.dy, cl.dz);
      if (v.alive) {
        if (out === 'break') C.setAct(v, 'stagger', { dur: T.STAGGER });
        else C.setAct(v, 'flinch', { dur: (FLINCH[cl.w] || T.FLINCH) + (cl.heavy ? 0.08 : 0) });
        C.jolt(v, cl.dx, cl.dz, ax, az, dmg, cl.part, cl.heavy);
        const kb = cl.kind === 'arrow' ? 0.8 : cl.heavy ? 3.6 : 2.2;
        v.vel.x -= ax / al * kb; v.vel.z -= az / al * kb;
      }
      HK.emit('fx', out === 'break' ? 'spark' : 'hit', cl.px, cl.py, cl.pz, cl.dx, cl.dy, cl.dz);
      if (out === 'hit') HK.emit('sfx', 'hit', cl.px, cl.py, cl.pz);
    } else if (out === 'block' || out === 'parry') {
      C.guardKick(v, cl.px, cl.py, cl.pz, cl.dx, cl.dy, cl.dz, out === 'parry');
      if (out === 'parry') { v.riposteT = 1.1; v.stamina = Math.min(v.maxStamina(), v.stamina + 10); }
      else { v.vel.x -= ax / al * 1.1; v.vel.z -= az / al * 1.1; }
      HK.emit('fx', out === 'parry' ? 'bigspark' : 'spark', cl.px, cl.py, cl.pz);
      HK.emit('sfx', out === 'parry' ? 'parry' : 'block', cl.px, cl.py, cl.pz);
      if (v.isLocal) HK.emit('combat', out);
    } else if (out === 'clash') {
      C.recoil(v, T.CLASH_RECOIL);
      v.stamina = Math.max(0, v.stamina - 8);
      HK.emit('fx', 'bigspark', cl.px, cl.py, cl.pz);
      HK.emit('sfx', 'clash', cl.px, cl.py, cl.pz);
      if (v.isLocal) HK.emit('combat', 'clash');
    }
    return out;
  };
  // The guard takes the blow: knocked on the way the blade was going (a block), or beating out against it (a parry),
  // and if the blade got past it to the body, across to where it came in; only sideways to the weapon, so a sword
  // doesn't slide up or down its own length to get there. (net.js does the same for someone else's guard.)
  C.guardKick = function (v, px, py, pz, dx, dy, dz, parry) {
    const wp = v.wp, k = v.kick, f = parry ? -0.04 : 0.07;
    k.set(px - wp.pos.x, py - wp.pos.y, pz - wp.pos.z);
    k.addScaledVector(wp.dir, -k.dot(wp.dir)).multiplyScalar(0.55);
    if (k.lengthSq() > 0.0484) k.setLength(0.22);
    k.x += (dx || 0) * f; k.y += (dy || 0) * f; k.z += (dz || 0) * f;
    v.kickK = 1;
  };
  // A blow that lands doesn't sail on through as if through air: the swing drags for an instant where it meets them
  // (seconds of the swing's own time, which runs at BITE_RATE meanwhile): longest for the axe, a moment for a punch.
  // Only the swing's own browser sees it; others see the swing at its usual pace.
  const BITE = { fist: 0.03, item: 0.03, knife: 0.045, sword: 0.07, axe: 0.09, spear: 0.06, bow: 0.04 }, BITE_RATE = 0.25;
  // What the attacker does once the contact is decided.
  C.outcome = function (att, cl, out) {
    const mine = att.isLocal;
    if (att.isAnimal) { HK.AI.biteOutcome(att, out); return; }
    if (out === 'hit' || out === 'break') {
      if (mine) { HK.emit('hitmark', out, cl.part); HK.Match.hitstop(T.HITSTOP); }
      if (cl.kind === 'melee' && att.act.type === 'attack' && att.act.seq === cl.seq) att.act.bite = BITE[Rig.clsOf(att.item)] || 0.05;
    }
    else if (out === 'block') { if (cl.kind === 'melee') C.recoil(att, T.RECOIL); if (mine) HK.emit('combat', 'blocked'); }
    else if (out === 'parry') { if (cl.kind === 'melee') { C.recoil(att, T.STAGGER, true); } if (mine) HK.emit('combat', 'parried'); }
    else if (out === 'clash') { if (cl.kind === 'melee') { C.recoil(att, T.CLASH_RECOIL); att.stamina = Math.max(0, att.stamina - 8); } if (mine) HK.emit('combat', 'clash'); }
  };
  // The real answer for a contact we guessed at (online).
  C.result = function (att, key, out, cl) {
    const pred = att.pending && att.pending[key];
    if (att.pending) delete att.pending[key];
    if (pred === out || !att.alive) return;
    if (out === 'parry') { C.recoil(att, T.STAGGER, true); if (att.isLocal) HK.emit('combat', 'parried'); }
    else if ((out === 'block' || out === 'clash') && pred === 'hit') { if (att.act.type === 'attack') C.recoil(att, T.RECOIL); if (att.isLocal) HK.emit('combat', out === 'block' ? 'blocked' : 'clash'); }
    void cl;
  };
  // the blade bounces off: back along the way it came, then down to rest. stagger = true holds them open longer.
  C.recoil = function (c, dur, stagger) {
    const a = c.act, from = new Float64Array(c.up), to = new Float64Array(c.up);
    if (a.type === 'attack') {
      const cl = Rig.CLIPS[a.clip], u = clamp((a.t - a.w) / a.r, 0, 1);
      for (let i = 0; i < from.length; i++) to[i] = from[i] + (cl.W[i] - from[i]) * (0.3 + 0.2 * u);
    }
    to[1] -= 0.06; to[7] -= 0.08;
    if (stagger) { C.setAct(c, 'recoil', { dur, from, to, stag: 1 }); c.flinchK = 1; c.flinchSide = 1; c.flinchF = 1; c.flinchA = 1; c.flinchP = 0; c.flinchR = 4.2; }
    else C.setAct(c, 'recoil', { dur, from, to });
    c.queued = 0;
  };

  // ------------------------------------------------------------------ arrows
  const arrows = C.arrows = [];
  let arrowN = 1;
  C.shoot = function (c, k) {
    if (c.arrowsN <= 0) return;
    c.arrowsN--; c.changed();
    const o = _p.copy(c.wp.pos).addScaledVector(c.wp.z, 0.25), d = _d;
    if (c.aimPoint) d.subVectors(c.aimPoint, o).normalize();
    else d.set(Math.sin(c.yaw) * Math.cos(c.pitch), Math.sin(c.pitch), Math.cos(c.yaw) * Math.cos(c.pitch));
    const sp = HK.lerp(T.ARROW_V0, T.ARROW_V1, k);
    const ar = { id: c.id + '-a' + (arrowN++), owner: c.id, pos: o.clone(), vel: d.clone().multiplyScalar(sp), dmg: HK.lerp(T.ARROW_DMG0, T.ARROW_DMG1, k), age: 0, mine: true };
    arrows.push(ar);
    HK.emit('sfx', 'loose', o.x, o.y, o.z);
    HK.Match.netEvent(['ar', ar.id, HK.r2(o.x), HK.r2(o.y), HK.r2(o.z), HK.r2(ar.vel.x), HK.r2(ar.vel.y), HK.r2(ar.vel.z)]);
  };
  C.ghostArrow = function (id, owner, x, y, z, vx, vy, vz) {
    arrows.push({ id, owner, pos: new THREE.Vector3(x, y, z), vel: new THREE.Vector3(vx, vy, vz), dmg: 0, age: 0, mine: false });
  };
  function arrowQuat(vel, out) { _v.copy(vel).normalize(); return out.setFromUnitVectors(_y, _v); }
  C.stepArrows = function (dt, chars, animals) {
    for (let i = arrows.length - 1; i >= 0; i--) {
      const ar = arrows[i];
      ar.age += dt;
      ar.vel.y -= T.ARROW_GRAVITY * dt;
      ar.vel.multiplyScalar(1 - 0.12 * dt);
      const len = ar.vel.length() * dt;
      _d.copy(ar.vel).normalize();
      s0.copy(ar.pos); s1.copy(ar.pos).addScaledVector(_d, len);
      let done = false;
      if (ar.mine) {
        for (let pass = 0; pass < 2 && !done; pass++) {
          const list = pass ? animals : chars;
          for (let j = 0; j < list.length && !done; j++) {
            const t = list[j];
            if (!t.alive || t.hidden || (t.id === ar.owner && ar.age < 0.25)) continue;
            if (Math.abs(t.pos.x - s0.x) > 4 + len || Math.abs(t.pos.z - s0.z) > 4 + len) continue;
            for (let q = 0; q < t.caps.length; q++) {
              const cp = t.caps[q], rr = cp[2] + 0.03;
              if (HK.segSegDist2(s0, s1, cp[0], cp[1]) < rr * rr) {
                _p.copy(s0).lerp(s1, HK.segS);
                const att = HK.Match.byId(ar.owner);
                const cl = { aid: ar.owner, tid: t.id, seq: ar.id, kind: 'arrow', w: 'bow', dmg: Math.round(ar.dmg * (Rig.PART_MULT[cp[3]] || 1) * (cp[3] === 'head' ? 1.2 : 1)), part: cp[3],
                  px: _p.x, py: _p.y, pz: _p.z, dx: _d.x, dy: _d.y, dz: _d.z, ax: att ? att.pos.x : s0.x, az: att ? att.pos.z : s0.z, th: HK.now() };
                if (att) C.claim(att, t, cl);
                done = true; break;
              }
            }
          }
        }
      }
      if (!done) {
        const hit = W.ray(s0.x, s0.y, s0.z, _d.x, _d.y, _d.z, len, 0, 0.12);
        if (hit < len || ar.age > 8) {
          done = true;
          if (ar.mine && ar.age <= 8) {
            _p.copy(s0).addScaledVector(_d, Math.max(0, hit - 0.12));
            arrowQuat(ar.vel, _q);
            HK.Match.dropItem({ type: 'arrow', n: 1, x: _p.x, y: _p.y, z: _p.z, q: [_q.x, _q.y, _q.z, _q.w], stuck: true });
            HK.emit('sfx', 'thunk', _p.x, _p.y, _p.z);
          }
        }
      }
      if (done) arrows.splice(i, 1); else ar.pos.copy(s1);
    }
  };
  C.drawArrows = function () {
    const I = HK.Items;
    for (const ar of arrows) { arrowQuat(ar.vel, _q); I.drawAt('arrow', _m.compose(ar.pos, _q, _x.set(1, 1, 1))); }
  };

  // ------------------------------------------------------------------ thrown weapons
  C.release = function (c) {
    const st = c.takeFromSlot(c.belt, c.sel);
    if (!st) return;
    const d = HK.ITEMS[st.type], o = c.wp.pos, dir = _d;
    if (c.aimPoint) dir.subVectors(c.aimPoint, o).normalize();
    else dir.set(Math.sin(c.yaw) * Math.cos(c.pitch), Math.sin(c.pitch), Math.cos(c.yaw) * Math.cos(c.pitch));
    dir.y += 0.05; dir.normalize();
    const sp = st.type === 'spear' ? 22 : st.type === 'knife' ? 20 : st.type === 'axe' ? 17 : 13;
    // a spear flies point first; knives and axes turn end over end about the thrower's right
    const right = _x.set(-Math.cos(c.yaw), 0, Math.sin(c.yaw));
    let q;
    if (st.type === 'spear') { _q.setFromUnitVectors(_y, dir); q = [_q.x, _q.y, _q.z, _q.w]; }
    else q = [c.wp.quat.x, c.wp.quat.y, c.wp.quat.z, c.wp.quat.w];
    const spin = st.type === 'spear' ? 0 : st.type === 'knife' ? 17 : 11;
    HK.Match.dropItem({ type: st.type, n: 1, x: o.x + dir.x * 0.3, y: o.y + dir.y * 0.3, z: o.z + dir.z * 0.3, v: [dir.x * sp, dir.y * sp + 1.2, dir.z * sp], w: [right.x * spin, 0, right.z * spin], q, thrownBy: c.id, fly: st.type === 'spear' ? 1 : 0 });
    HK.emit('sfx', 'throw', o.x, o.y, o.z);
    void d;
  };
  // items in flight that this browser threw: do they hit anyone?
  C.stepThrown = function (chars, animals) {
    items: for (const it of HK.Items.list.values()) {
      if (it.state !== 1 || !it.thrownBy || !it.mine || it.hitDone) continue;
      const sp = it.vel.length();
      if (sp < 7) { it.hitDone = true; continue; }
      const d = HK.ITEMS[it.type];
      if (it.fly) { _v.copy(it.vel).normalize(); it.quat.setFromUnitVectors(_y, _v); it.ang.set(0, 0, 0); }
      _z.set(0, 1, 0).applyQuaternion(it.quat);
      s0.copy(it.pos).addScaledVector(_z, d.b[0]); s1.copy(it.pos).addScaledVector(_z, d.b[1]);
      for (let pass = 0; pass < 2; pass++) {
        const list = pass ? animals : chars;
        for (let j = 0; j < list.length; j++) {
          const t = list[j];
          if (!t.alive || t.hidden || (t.id === it.thrownBy && it.age < 0.35)) continue;
          if (Math.abs(t.pos.x - it.pos.x) > 3 || Math.abs(t.pos.z - it.pos.z) > 3) continue;
          for (let q = 0; q < t.caps.length; q++) {
            const cp = t.caps[q], rr = cp[2] + d.b[2] + 0.04;
            if (HK.segSegDist2(s0, s1, cp[0], cp[1]) < rr * rr) {
              _p.copy(s0).lerp(s1, HK.segS);
              const att = HK.Match.byId(it.thrownBy);
              _d.copy(it.vel).normalize();
              const cl = { aid: it.thrownBy, tid: t.id, seq: it.id, kind: 'thrown', w: it.type, dmg: Math.round(d.throwDmg * (Rig.PART_MULT[cp[3]] || 1)), part: cp[3],
                px: _p.x, py: _p.y, pz: _p.z, dx: _d.x, dy: _d.y, dz: _d.z, ax: att ? att.pos.x : it.pos.x, az: att ? att.pos.z : it.pos.z, th: HK.now() };
              if (att) C.claim(att, t, cl);
              it.hitDone = true; it.fly = 0;
              it.vel.multiplyScalar(0.12); it.vel.y = 1.5;
              continue items;
            }
          }
        }
      }
    }
  };
})();
