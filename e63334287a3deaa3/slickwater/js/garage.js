/* Slickwater: Odell's garage. Cash earned in the game buys resprays, wheels, horns and cars for the player's own car.

   AN ITEM IS WORN BY SLOT AND NUMBER. SW.save.garage = { owned: { slot: [n, ...] }, worn: { slot: n } }; 0 (or nothing) worn
   is "as it left the factory". Numbers 1 to 99 are this file's cash items. The shop's looks for this game
   (shop/catalog/slickwater.js) are numbers 101 and up: the Locker (../locker.js) sells and draws them, and adds the ones
   this player has to the paint and horn slots, and to a hidden livery slot, so they are worn and saved like any other. The
   garage screen lists only 1 to 99, for the game's own cash, and one paint or horn is on at a time, whichever was picked last.
   Nothing here takes emeralds or real money, and no item changes how a car drives except the car itself.

   SW.garage = {
     slots                         [{ id, name, apply(veh, item or null) }, ...] in the order shown
     addSlot({ id, name, apply })  one more slot
     add(slot, { n, name, cost, ... })   an item; cost in the game's cash (leave it out for one that is not sold here)
     items(slot), item(slot, n)    what there is
     drop(slot, n)                 take an item off the list, or with no n the whole slot; what is saved stays
     owned(slot, n)                n 0 is always owned
     grant(slot, n)                give one, free, without wearing it
     buy(slot, n)                  pay, own and wear it: 'ok', 'cash' (not enough), 'owned' (then it is only worn) or null
     wear(slot, n)                 false when it is not owned
     worn(slot)                    the number worn
     own                           the player's own car in the world, or null
     bring(x, z, yaw)              put it there (made if it is not in the world), as worn and mended
     open()                        the garage screen
   }
   Event: garage:worn (slot, n, item or null). The car is in its bay at Pier 4 or on the forecourt after a new start, a
   knock-out or being caught; a job that needs the player to start somewhere else asks for it with bring(). */
(function () {
  'use strict';
  const SW = window.SW, C = SW.city;
  const T = SW.TUNING.garage = { r: 3.6, stop: 1.2, hold: 0.5, rearm: 2.5, first: 'borrowed-time' };      // m: the bay's ring; m/s and s: stopped in it; m outside before it opens again; the job that opens the garage
  const S = SW.save.garage, G = SW.garage = { slots: [], own: null };
  const defs = {};                                         // slot -> { n: item }
  const isN = (n) => typeof n === 'number' && n > 0 && Math.floor(n) === n;

  G.addSlot = (s) => { if (defs[s.id]) return; defs[s.id] = {}; G.slots.push(s); };
  G.add = (slot, it) => { if (defs[slot] && isN(it.n)) defs[slot][it.n] = Object.assign({ slot: slot }, it); };
  G.drop = (slot, n) => { if (n) { if (defs[slot]) delete defs[slot][n]; } else { delete defs[slot]; G.slots = G.slots.filter((s) => s.id !== slot); } };
  G.item = (slot, n) => (defs[slot] && defs[slot][n]) || null;
  G.items = (slot) => Object.keys(defs[slot] || {}).map(Number).sort((a, b) => a - b).map((n) => defs[slot][n]);
  G.owned = (slot, n) => !n || (Array.isArray(S.owned[slot]) && S.owned[slot].indexOf(n) >= 0);
  G.worn = (slot) => { const n = S.worn[slot]; return isN(n) && G.owned(slot, n) && G.item(slot, n) ? n : 0; };
  G.grant = (slot, n) => { if (G.owned(slot, n)) return false; if (!Array.isArray(S.owned[slot])) S.owned[slot] = []; S.owned[slot].push(n); SW.store(); return true; };
  G.wear = (slot, n) => {
    if (!G.owned(slot, n) || (n && !G.item(slot, n))) return false;
    if (n) S.worn[slot] = n; else delete S.worn[slot];
    SW.store(); if (slot === 'car') G.refit(); else G.apply(G.own); SW.emit('garage:worn', slot, n, G.item(slot, n)); return true;
  };
  G.buy = (slot, n) => {
    const it = G.item(slot, n), P = SW.player; if (!it) return null;
    if (G.owned(slot, n)) { G.wear(slot, n); return 'owned'; }
    const cash = P ? P.cash | 0 : SW.save.cash | 0; if (typeof it.cost !== 'number') return null; if (cash < it.cost) return 'cash';
    SW.save.cash = cash - it.cost; if (P) P.cash = SW.save.cash; G.grant(slot, n); SW.emit('cash', -it.cost, SW.save.cash); G.wear(slot, n); return 'ok';
  };
  /* Everything worn, put on a car. Only the player's own car wears anything. */
  G.apply = (veh) => { if (!veh || veh.removed) return; for (let i = 0; i < G.slots.length; i++) { const s = G.slots[i]; if (s.apply) s.apply(veh, G.item(s.id, G.worn(s.id))); } if (SW.Locker) SW.Locker.dress(veh); };

  // ---- the player's own car
  const carType = () => { const it = G.item('car', G.worn('car')); return it ? it.type : null; };
  G.bring = (x, z, yaw) => {
    const V = SW.vehicles, type = carType(); if (!V || !type) return null;
    if (G.own && (G.own.removed || G.own.type !== type) && G.own !== (SW.player && SW.player.vehicle)) { if (!G.own.removed) V.remove(G.own); G.own = null; }
    if (SW.traffic && SW.traffic.clearNear) SW.traffic.clearNear(x, z, 5);
    if (G.own && !G.own.removed) { if (G.own === (SW.player && SW.player.vehicle)) return G.own; V.remove(G.own); }
    G.own = V.spawn(type, x, z, yaw, { driver: null, sim: 'parked', owner: 'own' }); if (G.own) { G.own.health = 100; G.apply(G.own); }
    return G.own;
  };
  /* A different car was chosen: swap the one in the world for it where it stands (the player gets out first). */
  G.refit = () => {
    const o = G.own; if (!o || o.removed) { G.own = null; const c = SW.sites && SW.sites.garage.car; if (c) G.bring(c.x, c.z, c.yaw); return; }
    if (o.type === carType()) { G.apply(o); return; }
    const x = o.pos.x, z = o.pos.z, y = o.yaw, inIt = SW.player && SW.player.vehicle === o;
    if (inIt && SW.vehicles.exit) { o.vel.set(0, 0, 0); SW.vehicles.exit(); }
    SW.vehicles.remove(o); G.own = null; G.bring(x, z, y); if (inIt && G.own) SW.vehicles.enter(G.own);
  };
  G.home = (where) => { const c = SW.sites && SW.sites[where] && SW.sites[where].car; if (c) G.bring(c.x, c.z, c.yaw); };

  // ---- what there is to buy (cash items: numbers 1 to 99; never reuse or renumber one)
  G.addSlot({ id: 'paint', name: 'Resprays', apply: (v, it) => { if (v.mesh && v.mesh.userData.paint) v.mesh.userData.paint.material = SW.R.paint(it && it.key ? it.key : v.colour); } });
  G.addSlot({ id: 'wheels', name: 'Wheels', apply: (v, it) => { if (SW.vehicles.tintWheels) SW.vehicles.tintWheels(v, it ? it.key : null); } });
  G.addSlot({ id: 'horn', name: 'Horns', apply: (v, it) => { v.hornSeq = it ? it.seq : null; } });
  G.addSlot({ id: 'car', name: 'Cars', apply: null });
  [['Ferry White', 150, 'pntFerry'], ['Tar Black', 150, 'pntTar'], ['Moss', 200, 'pntMoss'], ['Low Tide', 200, 'pntTide'], ['Signal Coral', 300, 'pntCoral'], ['Quay Yellow', 300, 'pntQuay'], ['Plum Dusk', 450, 'pntPlum'], ['Copper Kettle', 600, 'pntCopper']]
    .forEach((p, i) => G.add('paint', { n: i + 1, name: p[0], cost: p[1], key: p[2] }));
  [['Painted White', 150, 'rimWhite'], ['Soot', 200, 'rimSoot'], ['Brass', 350, 'rimBrass'], ['Coral Dish', 400, 'rimCoral'], ['Sea Glass', 500, 'rimSea']]
    .forEach((p, i) => G.add('wheels', { n: i + 1, name: p[0], cost: p[1], key: p[2] }));
  [['Two Tone', 100, [[392, 0, 0.14], [494, 0.18, 0.2]]], ['Ship Coming In', 200, [[98, 0, 0.75]]], ['Quack', 250, [[620, 0, 0.05], [520, 0.07, 0.06], [620, 0.2, 0.05], [520, 0.27, 0.06]]], ['Shave and a Haircut', 400, [[523, 0, 0.12], [392, 0.2, 0.07], [392, 0.3, 0.07], [440, 0.4, 0.14], [392, 0.6, 0.16], [494, 0.98, 0.12], [523, 1.18, 0.2]]]]
    .forEach((p, i) => G.add('horn', { n: i + 1, name: p[0], cost: p[1], seq: p[2] }));
  [['Pip', 0, 'hatch'], ['Marlow', 900, 'sedan'], ['Drayman', 1200, 'pickup'], ['Loadstar', 1400, 'van'], ['Skimmer', 3000, 'coupe']]
    .forEach((p, i) => G.add('car', { n: i + 1, name: p[0], cost: p[1], type: p[2] }));

  // ---- the first car, from Odell, when the first job is done
  const unlocked = () => { const m = SW.save.missions[T.first]; return !!(m && m.done); };
  function gift(tell) {
    if (!unlocked() || G.owned('car', 1)) return false;
    G.grant('car', 1); if (!G.worn('car')) S.worn.car = 1; SW.store();
    if (tell && SW.hud && SW.hud.say) { SW.hud.say('Odell', SW.T('That little Pip on the forecourt is yours now. It always was too honest for me.')); SW.hud.say('Odell', SW.T('Stop in the teal bay whenever you want it painted.')); }
    return true;
  }
  SW.on('mission:done', () => { if (gift(true)) G.home('garage'); });

  // ---- the bay: stop in it and the garage opens
  let ring = null, armed = false, held = 0, wait = 0, where = 'pier';
  const at = () => { const P = SW.player; return P ? (P.mode === 'car' && P.vehicle ? P.vehicle.pos : P.pos) : null; };
  G.bay = () => (SW.sites && unlocked() ? SW.sites.garage.bay : null);
  G.open = () => {
    const P = SW.player, v = P && P.vehicle;
    if (v && v === G.own && v.health < 100) { v.health = 100; if (SW.hud && SW.hud.toast) SW.hud.toast('Odell has mended your car.', 3); }
    if (SW.hud && SW.hud.openSub) SW.hud.openSub('garage');
  };
  SW.system({
    name: 'garage', order: 62,
    init() {
      if (!SW.R || !SW.R.scene) return;
      const g = new THREE.RingGeometry(0.8, 1, 48); g.rotateX(-Math.PI / 2);
      ring = new THREE.Mesh(g, SW.R.mat('glassLit', { emissive: SW.lin(SW.PAL.glassLit, 0.6), transparent: true, opacity: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide }));
      ring.scale.set(T.r, 1, T.r); ring.position.y = 0.12; ring.renderOrder = 1; ring.visible = false; SW.R.scene.add(ring);
    },
    reset() { G.own = null; gift(false); armed = false; held = 0; wait = 2; where = 'pier'; },
    step(dt) {
      if (wait > 0 && --wait === 0 && !(SW.mission && SW.mission.active)) G.home(where);         // two steps after a start or a respawn, when every other system has done its part
      const b = G.bay(), p = at(); if (!b || !p) return;
      const d2 = SW.dist2(p.x, p.z, b.x, b.z);
      if (!armed) { if (d2 > (T.r + T.rearm) * (T.r + T.rearm)) armed = true; return; }
      if (d2 > T.r * T.r) { held = 0; return; }
      const job = SW.mission && SW.mission.active, sp = SW.mission && SW.mission.speed ? SW.mission.speed() : 0;
      if (job || (SW.heat && SW.heat.level > 0)) return;
      held = sp < T.stop ? held + dt : 0;
      if (held >= T.hold) { held = 0; armed = false; G.open(); }
    },
    frame() { if (ring) { const b = G.bay(); ring.visible = !!b && !(SW.mission && SW.mission.active); if (b) { ring.position.x = b.x; ring.position.z = b.z; } } }
  });
  SW.on('respawn', (why) => { wait = 2; where = why === 'caught' ? 'depot' : 'pier'; });
})();
