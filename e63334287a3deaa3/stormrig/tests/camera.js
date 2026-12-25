// How the camera behaves through a whole chapter, goal by goal: how long it was nearly on the player's back, how often it jumped (more than
// 30 cm against the body from one picture to the next), how often it changed its mind between up and down.
// A page script: HOOK=tests/camera.js PORT=8080 node tests/whole.js 2 2 low
(() => {
  const by = {}, v = new THREE.Vector3(); let was = null, yaw = 0, sign = 0;
  SR.on('drawn', () => {
    const G = SR.G, P = G.player, C = SR.Cam; if (!P || G.cine || P.dead || C.cine || SR.Build.cur) { was = null; return; }
    const k = SR.Menu.id + ' ' + P.kind + ' ' + (SR.Hud.goalText || '-').slice(0, 34), o = by[k] || (by[k] = { n: 0, near: 0, jumps: 0, spun: 0, turns: 0, max: 0 }), s = Math.sin(C.yaw), c = Math.cos(C.yaw);
    v.subVectors(SR.R.camera.position, P.pos); const q = [-(v.x * s + v.z * c), v.y, v.z * s - v.x * c], d = Math.hypot(v.x, v.y - (P.kind === 'kettle' ? 1.6 : 1.4), v.z); o.n++; if (d < 1.4) o.near++;
    if (was) { const j = Math.hypot(q[0] - was[0], q[1] - was[1], q[2] - was[2]), up = q[1] - was[1]; o.max = Math.max(o.max, j); if (j > .3) { o.jumps++; if (Math.abs(SR.M.wrap(C.yaw - yaw)) > .07) o.spun++; } if (Math.abs(up) > .004) { if (sign && Math.sign(up) !== sign) o.turns++; sign = Math.sign(up); } }
    was = q; yaw = C.yaw;
  });
  const done = SR.Menu.done; SR.Menu.done = function () {
    const all = { n: 0, near: 0, jumps: 0, spun: 0, turns: 0, max: 0 }, say = (k, o) => console.warn('CAMERA ' + k + ': ' + (o.n / 60).toFixed(0) + ' s, close up ' + (o.near / o.n * 100).toFixed(0) + '%, jumps ' + o.jumps + ' (' + o.spun + ' while spinning round), biggest ' + o.max.toFixed(1) + ' m, up and down ' + o.turns);
    Object.keys(by).forEach(k => { const o = by[k]; if (o.n > 120) say(k, o); ['n', 'near', 'jumps', 'spun', 'turns'].forEach(f => all[f] += o[f]); all.max = Math.max(all.max, o.max); delete by[k]; }); say('all of it', all); return done.apply(this, arguments);
  };
})()
