// No limb of Bond's jumps from one place to another between two frames: a hand on the keys at random for a minute and a half in three missions.
// From the repo root: NODE_PATH=$(npm root -g) node e63334287a3deaa3/blacktie/tests/jump-check.js [part]     (what it finds is printed, worst first)
const { ok, page, run } = require('./lib');
const play = id => async b => {
  const p = await page(b), r = await p.evaluate(async id => {
    let a = 7932; Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };   // the same minute every time
    const t = __RP__, G = RP.G, R = Math.random, q = new THREE.Vector3(), KEYS = ['sprint', 'fire', 'aim', 'stealth', 'cover', 'reload', 'jump', 'melee', 'roll', 'dodge', 'next', 'throw'], N = ['hand_l', 'hand_r', 'foot_l', 'foot_r', 'Head', 'pelvis', 'calf_l', 'calf_r'], L = [];
    RP._noDraw = true; window.requestAnimationFrame = () => 0; t.start(id); let act = [], nA = 0, nM = 0, mv = [0, 1], lk = 0, H = [], who = null;
    for (let i = 0; i < 5400; i++) {
      const P = G.player, T = i / 60; if (G.over || !P || !P.alive) { t.start(id); H = []; continue; } P.hp = 100;
      if (T > nA) { act.forEach(k => t.press(k, false)); act = R() < .35 ? [] : [KEYS[Math.floor(R() * KEYS.length)]]; act.forEach(k => t.press(k, true)); nA = T + .1 + R() * .9; }
      if (T > nM) { mv = R() < .25 ? [0, 0] : [Math.round(R() * 2 - 1), R() < .6 ? 1 : Math.round(R() * 2 - 1)]; lk = (R() - .5) * (R() < .2 ? 60 : 14); nM = T + .3 + R() * 1.6; } t.move(mv[0], mv[1]); t.look(lk, 0); t.step(1);
      const A = P.actor, o = A.root.position; if (A !== who || P.state === 'ragdoll' || P.state === 'drive') { who = A; H = []; continue; } A.root.updateMatrixWorld(true);
      // seen from the body and seen from the ground: only what jumps in both is a jump
      const c = Math.cos(A.root.rotation.y), s = Math.sin(A.root.rotation.y), f = N.map(n => { q.setFromMatrixPosition(A.bones[n].matrixWorld); const x = q.x - o.x, z = q.z - o.z; return [x * c - z * s, q.y - o.y, x * s + z * c, q.x, q.y, q.z]; }); f.say = P.state + ' ' + A.moves.map(m => m.name).join('+') + ' ' + (A._upperName || ''); H.push(f); if (H.length > 4) H.shift(); if (H.length < 4) continue;
      const d = (i, k, at) => Math.hypot(H[i][k][at] - H[i + 1][k][at], H[i][k][at + 1] - H[i + 1][k][at + 1], H[i][k][at + 2] - H[i + 1][k][at + 2]), up = (k, at) => d(1, k, at) - Math.max(d(0, k, at), d(2, k, at));
      let m = 0, n = ''; N.forEach((b, k) => { const u = Math.min(up(k, 0), up(k, 3)); if (u > m) { m = u; n = b; } }); if (m > .1) L.push([Math.round(m * 100), n, T.toFixed(1), H[1].say, '->', H[2].say].join(' '));
    }
    return L.sort((x, y) => parseInt(y) - parseInt(x));
  }, id);
  console.log(id + ': ' + r.length + ' over 10 cm' + r.slice(0, 6).map(l => '\n   ' + l).join(''));
  const far = r.filter(l => parseInt(l) > 20); ok(!far.length, id + ': limbs move, they do not jump', far);   // (a jab at full speed is 18 cm a frame; the faults this was written for were 30 to 62)
};
run({ piazza: play('piazza'), villa: play('villa'), tail: play('tail') });
