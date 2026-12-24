/*
 * The sleepers of Bed Battles: blocky pajama people with nightcaps, and the arm you see in first person. Drawing only.
 *   const F = BBSleepers({ THREE, MK, PK, TEAMS })
 *   F.avatar(team, id)    -> a group facing -z with feet on y = 0; userData has the parts drawEnt() in index.html moves:
 *                            body (turns at the hips; head and arms ride on it), head, arms [left, right], legs [left, right],
 *                            hand (holds the item), blob, held, armor(tier), hurt(on), free() when it's gone for good,
 *                            wear(geometry, material, hurt material): an outfit on the same bones, in place of pajamas and nightcap (locker.js); wear() takes it off
 *   F.fist(team, id)      -> geometry of the first-person arm (use PK.mat)
 *   F.pat(team, u, v)     -> the team's pajama pattern, one colour per pixel (the bed, the stall and the banner use it too)
 *   F.patch(team, u, v)   -> the team's icon as a 7 x 7 pixel patch, or null outside it
 * A sleeper is one draw call: every box is in one geometry and the parts move as bones. Sizes are in pixels, 16 to a block:
 * 8 of leg, 9 of body, 9 of head and 3 of nightcap make 1.8 blocks, 14 pixels wide with the arms.
 * The id picks skin, hair and face, so everyone sees the same person; the team is the pattern, the cap and the patches.
 */
(function () {
  'use strict';
  window.BBSleepers = function (X) {
    const { THREE, MK, PK, TEAMS } = X, { box, join, speck, hash: rnd } = PK, mix = MK.mix, CREAM = '#fff1dc', INK = '#241d42', S = 1 / 16;
    // ---------- cloth ----------
    const mod = (a, n) => ((a % n) + n) % n;
    const pat = (t, u, v) => {
      const T = TEAMS[t]; u = mod(u, 8); v = mod(v, 8);
      const on = T.pat === 'stripes' ? v % 4 < 2 : T.pat === 'dots' ? (v % 4 === 1 && u % 4 === 1) || (v % 4 === 3 && u % 4 === 3) : T.pat === 'checks' ? ((u >> 1) + (v >> 1)) % 2 === 1 : (v + [0, 1, 2, 1][u % 4]) % 4 === 0;
      return speck(on ? CREAM : T.col, u, v, 0.03, t);
    };
    const ICON = { circle: ['.xxx.', 'xxxxx', 'xxxxx', 'xxxxx', '.xxx.'], triangle: ['..x..', '..x..', '.xxx.', '.xxx.', 'xxxxx'], square: ['xxxxx', 'xxxxx', 'xxxxx', 'xxxxx', 'xxxxx'], diamond: ['..x..', '.xxx.', 'xxxxx', '.xxx.', '..x..'] };
    const patch = (t, u, v) => { if (u < 0 || v < 0 || u > 6 || v > 6 || ((u === 0 || u === 6) && (v === 0 || v === 6))) return null; const r = ICON[TEAMS[t].icon]; return u > 0 && u < 6 && v > 0 && v < 6 && r[v - 1][u - 1] === 'x' ? TEAMS[t].dark : CREAM; };

    // ---------- the parts, each round its own joint ----------
    const SKIN = ['#f6cfae', '#e8b48a', '#cf9264', '#a26a44', '#754a31', '#ffdcc4'], HAIR = ['#3a2a2a', '#6b4226', '#b5743a', '#e0b050', '#2a2834', '#b84a34'];
    const hash = (id) => { let h = 2166136261; for (const ch of String(id)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); return (h ^ (h >>> 15)) >>> 0; };
    const look = (seed) => ({ skin: seed % 6, hair: (seed >>> 3) % 6, style: (seed >>> 6) % 4, eyes: (seed >>> 9) % 3, lean: (seed >>> 13) & 1 ? 1 : -1 });
    const EYE = ['#3b6fb0', '#4a7d3c', '#7a4a2c'];
    function head(t, L, bare) {   // 10 x 9 x 9, its joint at the neck
      const T = TEAMS[t], skin = SKIN[L.skin], hair = HAIR[L.hair], shade = mix(skin, '#6a2f4a', 0.24), blush = mix(skin, '#ff5a6a', 0.3), long = L.style === 1 || L.style === 3, k = [L.skin, L.hair, L.style, L.eyes, L.lean].join();
      const H = (x, y) => speck(hair, x, y, 0.09, 5);
      const G = [box(10, 9, 9, 0, 0, 0, (f, x, y, w, h) => {
        if (f === 't') return H(x, y); if (f === 'b') return shade;
        if (f === 'k') return y < (long ? 9 : 7) ? H(x, y) : speck(skin, x, y, 0.04);
        if (f !== 'f') { const front = f === 'r' ? w - 1 - x : x; if (y < (long && front > 1 ? 9 : front > 3 ? 6 : 3)) return H(x, y); return front === 4 && y > 4 && y < 7 ? shade : speck(skin, x, y, 0.04); }   // sides: hair behind, an ear
        // the face: a fringe under the cap, sleepy eyes, pink cheeks, a small mouth
        const m = L.lean > 0 ? x : 9 - x;
        if (y < 2 || (y === 2 && [m < 6, true, x < 2 || x > 7, m > 3][L.style]) || (y === 3 && [m < 2, x < 1 || x > 8, false, m > 7][L.style])) return H(x, y);
        if (long && (x === 0 || x === 9)) return H(x, y);
        const e = x < 5 ? x - 2 : 7 - x;   // 0 outer, 1 inner pixel of an eye
        if (y === 4 && (e === 0 || e === 1)) return L.eyes === 1 ? shade : e ? INK : '#ffffff';
        if (y === 5 && (e === 0 || e === 1)) return e ? (L.eyes === 1 ? INK : EYE[L.hair % 3]) : '#ffffff';
        if (y === 6 && (x === 1 || x === 8)) return blush;
        if (y === 7 && (x === 4 || x === 5 || (L.eyes === 0 && x === (L.lean > 0 ? 6 : 3)))) return mix(skin, '#8a3040', 0.45);
        return y === 8 ? mix(skin, shade, 0.45) : speck(skin, x, y, 0.035);
      }, { key: 'head' + k })];
      if (L.style === 3) for (const q of [-1, 1]) G.push(box(2, 6, 2, q * 5.4, -3, 1, (f, x, y) => y === 4 ? T.col : H(x, y), { key: 'plait' + L.hair + t }));
      if (bare) return G;
      // the nightcap: a cream roll, then steps that lean over to one side and end in a bobble
      const cap = (f, x, y) => speck((y + (f === 't' ? 0 : 1)) % 3 ? T.dark : mix(T.dark, T.col, 0.75), x, y, 0.05, 9), q = L.lean, K = { key: 'cap' + t };
      G.push(box(10, 2, 9, 0, 7.6, 0, (f, x, y) => speck(mix(CREAM, T.col, x % 2 ? 0.1 : 0.24), x, y, 0.04), { grow: 0.8, key: 'brim' + t }), box(10, 2, 9, 0, 9.6, 0, cap, K), box(7, 2, 7, q * 1.2, 11.2, 0.8, cap, K), box(3, 3, 4, q * 5.6, 9.8, 1.4, cap, K), box(3, 3, 3, q * 6, 7.2, 1.4, (f, x, y) => speck('#ffe19a', x, y, 0.08), { key: 'bobble', grow: 0.2 }));
      return G;
    }
    function body(t) {   // 8 x 9 x 5, its joint at the hips
      const T = TEAMS[t];
      return [box(8, 9, 5, 0, 0, 0, (f, x, y) => {
        if (f === 't' || f === 'b') return speck(T.col, x, y);
        if (y === 8) return speck(T.dark, x, y, 0.05);                                       // the hem
        if (f === 'f') { if (y === 0) return x > 2 && x < 5 ? '#e8b48a' : CREAM; if (y === 1 && (x === 2 || x === 5)) return CREAM; if (x === 3) return mix(CREAM, T.col, 0.12); if (x === 4) return y % 3 === 2 ? T.dark : CREAM; }   // collar and buttons
        if (f === 'k') { const p = patch(t, x, y - 1); if (p) return p; }                     // a big patch, so a team is easy to tell from behind
        return pat(t, x + (f === 'l' ? 5 : f === 'k' ? 3 : 0), y);
      }, { key: 'body' + t })];
    }
    const sleeve = (t, L, n) => (f, x, y, w, h) => { if (f === 'b') return SKIN[L.skin]; if (f === 't') return pat(t, x, y); const e = h - 1 - y; return e < 2 ? speck(e || x % 2 === 0 ? SKIN[L.skin] : mix(SKIN[L.skin], '#6a2f4a', 0.16), x, y, 0.03) : e === 2 ? CREAM : pat(t, x + n, y); };
    const arm = (t, L, s) => [box(3, 9, 4, s * 0.6, -8, 0, sleeve(t, L, 1), { key: 'arm' + t + L.skin })];   // 3 x 9 x 4, its joint at the shoulder
    function leg(t) {   // 4 x 8 x 4 and a slipper, its joint at the hip
      const T = TEAMS[t];
      return [box(4, 8, 4, 0, -8, 0, (f, x, y) => f === 'b' ? T.dark : y === 5 ? CREAM : pat(t, x + 2, y + 1), { key: 'leg' + t }),
        box(4, 2, 5, 0, -8, -0.4, (f, x, y) => f === 'b' ? CREAM : f === 'f' && y === 0 && (x === 0 || x === 3) ? INK : f === 'f' && y === 1 && (x === 1 || x === 2) ? '#ff9f98' : f === 't' ? speck(mix(T.col, CREAM, 0.35), x, y) : y === 1 ? CREAM : speck(mix(T.col, CREAM, 0.2), x, y), { grow: 0.35, key: 'foot' + t })];
    }
    // ---------- armour: a second layer over the pajamas ----------
    const PLATE = [null, ['#c48d58', '#a06c3e', '#e0b37c', '#7a4a2c'], ['#c9ced8', '#8f97a6', '#f4f7fb', '#d9a94a'], ['#5fd8c8', '#2f9f9b', '#d6fff6', '#f0fffb']];
    const plate = (n) => (f, x, y, w, h) => {
      const [b, d, l, trim] = PLATE[n]; if (y === 0 && f !== 'b') return n === 1 ? trim : l; if (y === h - 1) return n === 1 ? trim : d;
      if (n === 1) return y % 3 === 0 ? d : speck(x % 3 === 0 ? d : b, x, y, 0.05);                                                     // quilted leather
      if (f === 'f' && w > 6 && y > 1 && y < 5 && Math.abs(x - 3.5) + Math.abs(y - 3) < 2) return trim;                                    // a badge on the chest
      if (n === 3) return (x + y) % 3 === 0 ? l : (x + y) % 3 === 1 ? b : d;                                                             // moonstone facets
      return x === 0 ? l : x === w - 1 || y === h - 2 ? d : speck(b, x, y, 0.05);
    };
    const armour = (n) => !n ? [] : [[box(8, 7, 5, 0, 1.6, 0, plate(n), { grow: 0.55, key: 'chest' + n }), 0], ...[-1, 1].map((s, i) => [box(3, n === 1 ? 2 : 3, 4, s * 0.6, n === 1 ? -0.8 : -1.8, 0, plate(n), { grow: 0.6, key: 'shoulder' + n }), 2 + i]), ...(n < 2 ? [] : [-1, 1].map((s, i) => [box(4, 3, 4, 0, -5.4, 0, plate(n), { grow: 0.45, key: 'shin' + n }), 4 + i]))];

    const cache = new Map(), once = (k, fn) => { if (!cache.has(k)) cache.set(k, fn()); return cache.get(k); };
    const sphere = new THREE.Sphere(new THREE.Vector3(0, 0.95, 0), 1.5);
    const whole = (t, L, n, bare) => once(['w', t, n, L.skin, L.hair, L.style, L.eyes, L.lean, bare ? 'bare' : ''].join(), () => {   // bare: only the head and the armour, for under an outfit
      const G = [], B = [], add = (list, b) => { for (const g of list) { G.push(g); B.push(b); } };
      if (!bare) add(body(t), 0); add(head(t, L, bare), 1); if (!bare) { add(arm(t, L, -1), 2); add(arm(t, L, 1), 3); add(leg(t), 4); add(leg(t), 5); } for (const [g, b] of armour(n)) add([g], b);
      const g = join(G, B); g.boundingSphere = sphere; return g;
    });
    const blobGeo = new THREE.PlaneGeometry(0.8, 0.8), blobMat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, color: 0x141020, opacity: 0.26 });
    function avatar(team, id) {
      const L = look(hash(id == null ? team : id)), g = new THREE.Group(), bone = (par, x, y, z) => { const b = new THREE.Bone(); b.position.set(x * S, y * S, z * S); par.add(b); return b; };
      const bd = bone(g, 0, 8, 0), hd = bone(bd, 0, 9, 0), arms = [bone(bd, -5, 8, 0), bone(bd, 5, 8, 0)], legs = [bone(g, -2, 8, 0), bone(g, 2, 8, 0)], hand = new THREE.Group(); hand.position.set(0.6 * S, -7 * S, -0.5 * S); hand.rotation.x = -1.35; arms[1].add(hand);
      const m = new THREE.SkinnedMesh(whole(team, L, 0), PK.mat); g.add(m); m.boundingSphere = sphere; m.receiveShadow = true;
      m.bind(new THREE.Skeleton([bd, hd, ...arms, ...legs], Array.from({ length: 6 }, () => new THREE.Matrix4())), new THREE.Matrix4());
      const blob = new THREE.Mesh(blobGeo, blobMat); blob.rotation.x = -Math.PI / 2; blob.position.y = 0.02; g.add(blob);
      let worn = 0, over = null;
      g.userData = { body: bd, head: hd, arms, legs, hand, blob, held: '', armor(n) { if (n !== worn) { worn = n; m.geometry = whole(team, L, n, !!over); } }, hurt(on) { m.material = on ? PK.hurt : PK.mat; if (over) over.material = over.userData.mats[on ? 1 : 0]; }, free() { m.skeleton.dispose(); },
        look: L, wear(geo, mat, hurt) { if (over) { g.remove(over); over = null; } if (geo) { over = new THREE.SkinnedMesh(geo, mat); over.userData.mats = [mat, hurt]; over.boundingSphere = sphere; over.receiveShadow = true; over.bind(m.skeleton, m.bindMatrix); g.add(over); } m.geometry = whole(team, L, worn, !!over); } };
      return g;
    }
    // your own arm: the same sleeve, long enough to run out of the picture; the hand is at the origin and the arm runs back and down
    const fist = (team, id) => { const L = look(hash(id)); return once('fist' + team + L.skin, () => { const g = join([box(4, 14, 4, 0, -2, 0, sleeve(team, L, 0), { key: 'fp' + team + L.skin })]); return MK.at(g, 0, 0, 0, Math.PI / 2 + 0.55, 0, -0.42, 0.62); }); };
    return { avatar, fist, pat, patch, hash, SKIN, look };
  };
})();
