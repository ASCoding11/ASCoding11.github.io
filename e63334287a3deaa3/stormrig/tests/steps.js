// What moves only when the game takes a step? The game moves sixty times a second; a picture falls anywhere between two steps, and in slow motion many
// fall into one. Whatever is drawn at its last place instead of between the last two stutters there, and nobody sees it at sixty pictures a second.
// A script for whole.js to load into the page:   HOOK=tests/steps.js PORT=8080 node tests/whole.js 1 5 low 0
// Every so often it takes eight quarter steps and writes down where everything is after each. When a chapter is done it says
//   JUMPS  <how often> <pixels on a screen 960 wide> <metres> <what>    stands still in most of the eight pictures and moves in the others
//   SHAKES ...                                                           goes back and forth from picture to picture
// Good is: no line above two or three pixels that comes more than once or twice (a person set somewhere else, a boat that appears, a rattle count once).
(() => {
  const M = SR.Main, R = SR.R, G = SR.G, tick = M.tick, EVERY = 75, found = {}, v = new THREE.Vector3(), eye = new THREE.Vector3(); let n = 0, busy = false, probes = 0;
  const owner = o => { const L = G.level, out = []; [['L', L], ['L.dyn', L && L.dyn]].forEach(([name, x]) => { for (const k in x || {}) { const y = x[k]; if (y && k !== 'root' && (y === o || y === o.parent || y.g === o.parent)) out.push(name + '.' + k); } }); return out.length ? ' = ' + out.join(', ') : ''; };
  const label = o => { const p = []; for (let q = o; q && q !== R.scene; q = q.parent) p.push(q.userData.who || q.name || q.type); return p.reverse().slice(-4).join('/') + owner(o) + ', ' + (o.geometry.attributes.position ? o.geometry.attributes.position.count : 0) + ' corners'; };
  function note(kind, name, px, m) { const f = found[kind + name] || (found[kind + name] = { kind, name, n: 0, px: 0 }); f.n++; if (px > f.px) { f.px = px; f.m = m; f.at = 'chapter ' + SR.Menu.id + ', save point ' + SR.Menu.cp + ', ' + Math.round(G.time) + ' s'; } }
  function judge(at, name) {   // at(k, i): coordinate i in picture k
    let still = 0, big = 0, back = 0, shake = 0; const far = Math.max(1.5, Math.hypot(at(8, 0) - eye.x, at(8, 1) - eye.y, at(8, 2) - eye.z)), px = m => m / far * 860, was = [0, 0, 0];
    for (let k = 1; k < 9; k++) { const d = [0, 1, 2].map(i => at(k, i) - at(k - 1, i)), l = Math.hypot(...d), w = Math.hypot(...was); if (l < 1e-6) still++; big = Math.max(big, l); if (d[0] * was[0] + d[1] * was[1] + d[2] * was[2] < 0 && px(Math.min(l, w)) > 1.2) { back++; shake = Math.max(shake, Math.min(l, w)); } was.splice(0, 3, ...d); }
    if (still >= 5 && still < 8 && px(big) > 1 && big < 8) note('JUMPS ', name, px(big), big); if (back >= 3) note('SHAKES', name, px(shake), shake);
  }
  function probe() {
    if (G.paused || !G.running || SR.Menu.at) return; probes++; const one = new Map(), many = new Map();
    G.actors.forEach(a => { const r = a && (a.group || a.a && a.a.root || a.actor && a.actor.root); if (r && r.userData) r.userData.who = 'somebody: ' + (a.kind || '?'); });
    for (let k = 0; k < 9; k++) {
      if (k) tick(1 / 240); if (!G.running || SR.Menu.at) return; R.scene.updateMatrixWorld(); eye.setFromMatrixPosition(R.camera.matrixWorld);
      const put = (who, name, count, get) => { let e = many.get(who); if (!e) { if (k) return; many.set(who, e = { name, count, l: [] }); } const q = new Float32Array(e.count * 3); for (let j = 0; j < e.count; j++) { get(j, v); v.toArray(q, j * 3); } e.l.push(q); };
      R.scene.traverseVisible(o => {
        if (!o.isMesh || o === R.sky || o.geometry.isInstancedBufferGeometry) return;
        if (o.isInstancedMesh) { if (o.count < 400 && !o.material.isMeshBasicMaterial) put(o, i => label(o) + ', copy ' + i, Math.min(60, o.count), (j, p) => p.fromArray(o.instanceMatrix.array, j * 16 + 12)); return; }
        const m = (o.isSkinnedMesh && o.skeleton ? o.skeleton.bones[Math.min(6, o.skeleton.bones.length - 1)] : o).matrixWorld.elements; let e = one.get(o); if (!e) { if (k) return; one.set(o, e = []); } e.push(m[12], m[13], m[14]);
      });
      G.actors.forEach(a => { if (!a.by || !a.group || !a.group.visible) return; const names = Object.keys(a.by).filter(j => a.by[j].on !== false && a.by[j].m); put(a, i => a.kind + ', plate ' + names[i], names.length, (j, p) => { const b = a.by[names[j]]; if (b) p.fromArray(b.def.tip || b.def.mid).applyMatrix4(b.m).applyMatrix4(a.group.matrixWorld); }); });   // a machine is one mesh: its plates, each by itself
      G.actors.forEach(a => { if (a.cone && a.cone.dir && !a.by && a.cone.k > .1) put(a.cone, () => 'the lamp of ' + a.kind, 1, (j, p) => p.copy(a.cone.pos).addScaledVector(a.cone.dir, 15)); });
    }
    one.forEach((e, o) => { if (e.length === 27) judge((k, i) => e[k * 3 + i], label(o)); }); many.forEach(e => { if (e.l.length === 9) for (let j = 0; j < e.count; j++) judge((k, i) => e.l[k][j * 3 + i], e.name(j)); });
  }
  M.tick = real => { tick(real); if (!busy && ++n % EVERY === 0) { busy = true; try { probe(); } catch (x) { console.warn('steps.js: ' + x.message); } busy = false; } };
  const done = SR.Menu.done; SR.Menu.done = function () { const l = Object.values(found).sort((a, b) => b.px * Math.sqrt(b.n) - a.px * Math.sqrt(a.n)); console.warn(probes + ' looks, ' + l.length + ' things'); l.slice(0, 30).forEach(f => console.warn(f.kind + ' ' + f.n + 'x ' + f.px.toFixed(1) + ' px ' + f.m.toFixed(2) + ' m  ' + f.name + ' | ' + f.at)); for (const k in found) delete found[k]; probes = 0; return done.apply(this, arguments); };
})()
