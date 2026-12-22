/* WWII: Ironwing's Locker: paint, nose art, wing badges and wingtip trails for the player's own aircraft, and the screen
   where they are tried on and worn.

   NOT PUBLIC YET. js/core.js fetches this file only once IW.lockerOn() is true (LOCKER_PUBLIC there, or a captain's
   account, ../captains.js; ?locker=1 stands in on localhost or in an automated browser). Nobody else loads it, sees a
   button, or gets a storage key.

   LOOKS ONLY. Nothing here is read by flight, guns, hits, the AI or the HUD. It paints only the player's own aircraft
   (P.model), never a wingman's. The yellow band, wing tips and spinner that mark our side keep their colour under every
   paint. The wingtip trails are two thin ribbons: they stop the moment the aircraft is damaged enough to smoke, so
   the damage trail is never mistaken for them.

   SOLD AND EARNED. Sold looks are the items of ../shop/catalog/ironwing.js (same ids; tests/locker.mjs compares them) and
   their price comes from the price book. Earned looks are listed only here: each reads the campaign's own save
   (IW.save.missions: done, medal, diff), so there is nothing extra to count, and they are never sold.
   Who may wear what (may(), below): an earned look once it is earned; a sold look once the shop is open and it is owned;
   and while the shop is shut a captain wears anything. A worn look that may not be worn draws as the plain aircraft.
   localStorage 'ironwing:locker' = { v: 1, wear: { camo, decal, badge, smoke: id } }; unknown or broken values are ignored.

   HOW IT IS DRAWN. Every painted mesh carries two extra attributes: where each vertex sits on the aircraft at rest
   (iwRest, in metres, nose +Z, up +Y, left +X) and which way it faces (iwRestN). The paint is worked out from those in
   the material's shader, so one pattern runs unbroken across fuselage, wings and moving parts, on the Kestrel (baked
   textures), the Whistler (vertex colours) and the code-built stand-ins alike. The shader keeps everything about the
   original surface but the paint's colour: panel lines, rivets, soot, chips and shade come from how bright the original
   pixel is next to the plain paint, and yellow, rubber, metal and soot are told from paint by their hue. Both aircraft
   share one shader and one set of uniforms; changing looks only changes numbers and the two small pictures. */
(function () {
  'use strict';
  const W = IW.world, P = IW.player, UI = IW.menus, A = IW.art, V3 = THREE.Vector3, $ = IW.$;
  const KEY = 'ironwing:locker', NOTE = 'ironwing:lockernote', SHOP = '/e63334287a3deaa3/shop/';
  const SLOTS = [
    { id: 'camo', name: 'Camouflage', one: 'camouflage', plain: 'Squadron blue', say: 'The paint your squadron gave you.' },
    { id: 'decal', name: 'Nose art', one: 'nose art', plain: 'No nose art', say: 'A plain nose.', seen: 'You see it on the title screen and in the opening film, not from behind in flight.' },
    { id: 'badge', name: 'Wing badge', one: 'wing badge', plain: 'No badge', say: 'Plain wings.' },
    { id: 'smoke', name: 'Wingtip trails', one: 'wingtip trails', plain: 'No trails', say: 'Clean wingtips.' }
  ];
  const DONE = id => !!(IW.save.missions[id] || {}).done, MEDAL = id => ({ bronze: 1, silver: 2, gold: 3 })[(IW.save.missions[id] || {}).medal] || 0;
  const count = f => IW.missions.list.filter(d => f(d.id, IW.save.missions[d.id] || {})).length;
  const all = () => IW.missions.list.length;

  // ================================================================ the looks
  /* camo: n picks the pattern in the shader, c its colours (sRGB), m how metallic and how rough it is where the pattern
     says metal. decal and badge: draw(g) paints a 256 x 256 picture; face: it looks to the right, so the left side of
     the nose gets it turned round to look forward too (none of them carries lettering). smoke: k picks the ribbon's kind.
     earn: { how, n: the total, got() } makes a look an earned one. */
  const LOOKS = [
    { id: 'iw-camo-navy-blue', slot: 'camo', name: 'Navy Blue', say: 'Deep navy on top, fading through blue sides to a white belly.', n: 1, c: ['#12233f', '#5f7f9c', '#e4e8e6', '#0c1a30', '#0c1a30'] },
    { id: 'iw-camo-sea-grey', slot: 'camo', name: 'Sea Grey', say: 'Big hard-edged patches of dark and light grey, like a winter sea.', n: 2, c: ['#3b444a', '#7f8b91', '#cfd6d8', '#262c30', '#262c30'] },
    { id: 'iw-camo-olive-drab', slot: 'camo', name: 'Olive Drab', say: 'Olive with soft dark-green blotches sprayed over the edges.', n: 3, c: ['#6a6236', '#2c3d22', '#a9ada3', '#232818', '#232818'] },
    { id: 'iw-camo-sand-tan', slot: 'camo', name: 'Sand Tan', say: 'Desert sand with wavy brown bands and a pale blue belly.', n: 4, c: ['#cda877', '#7d5232', '#a9c6d2', '#3a2a1c', '#3a2a1c'] },
    { id: 'iw-camo-island-green', slot: 'camo', name: 'Island Green', say: 'Jungle green under a net of pale squiggles, sprayed by hand.', n: 5, c: ['#22492f', '#a3b87a', '#b4c4b8', '#142a1b', '#142a1b'] },
    { id: 'iw-camo-dusk-stripe', slot: 'camo', name: 'Dusk Stripe', say: 'Evening violet with slanted stripes of rose and amber.', n: 6, c: ['#33274f', '#b4536b', '#d3b6c4', '#d98a4a', '#1d1630'] },
    { id: 'iw-camo-coral-reef', slot: 'camo', name: 'Coral Reef', say: 'Turquoise water with patches of coral edged in cream.', n: 7, c: ['#127a80', '#e0634c', '#cfe6e0', '#f2e3c4', '#0a3c44'] },
    { id: 'iw-camo-winter-whitewash', slot: 'camo', name: 'Winter Whitewash', say: 'White brushed on in a hurry, with the blue showing through the strokes.', n: 8, c: ['#eef0ee', '#4a5d6e', '#dfe5e6', '#39495a', '#39495a'] },
    { id: 'iw-camo-brass-rivet', slot: 'camo', name: 'Brass Rivet', say: 'Plates of polished brass and bronze, held on by rows of rivets.', n: 9, c: ['#c08d3e', '#855226', '#a8793a', '#3a2412', '#241609'], m: [0.82, 0.34] },
    { id: 'iw-camo-midnight-silver', slot: 'camo', name: 'Midnight Silver', say: 'Midnight blue, with polished silver torn back from the nose and wings.', n: 10, c: ['#0b1230', '#cfd8e2', '#1a2347', '#5d6fa8', '#050816'], m: [0.9, 0.24] },
    { id: 'reef-dazzle', slot: 'camo', name: 'Reef Dazzle', say: 'A warship\'s dazzle paint: black, white and blue, cut at every angle.', n: 11, c: ['#11151b', '#eceee9', '#dfe3e2', '#2d6fa6', '#11151b'], earn: { how: 'Finish Fire on Kalder Reef.', n: 1, got: () => DONE('reefraid') ? 1 : 0 } },
    { id: 'veterans-patchwork', slot: 'camo', name: 'Veteran\'s Patchwork', say: 'Repair panels off five different aircraft, some never painted.', n: 12, c: ['#4a5d6e', '#5f6338', '#b0b7ba', '#8a4630', '#9aa3a8'], m: [0.75, 0.38], earn: { how: 'Finish five missions on Veteran.', n: 5, got: () => count((i, r) => r.done && r.diff >= 2) } },
    { id: 'kalder-gold', slot: 'camo', name: 'Kalder Gold', say: 'Gold leaf over navy, from the nose to the wing tips.', n: 13, c: ['#d39a2c', '#14264a', '#1d3158', '#f3cf74', '#0c1730'], m: [0.88, 0.26], earn: { how: 'Win gold on every mission, Flight School too.', n: () => all(), got: () => count(i => MEDAL(i) === 3) } },

    { id: 'iw-decal-lucky-clover', slot: 'decal', name: 'Lucky Clover', say: 'Four leaves, picked before take-off.', draw: clover },
    { id: 'iw-decal-paper-moon', slot: 'decal', name: 'Paper Moon', say: 'A sleepy moon hung on two strings.', draw: moon },
    { id: 'iw-decal-compass-rose', slot: 'decal', name: 'Compass Rose', say: 'Eight points, so you always find the ship.', draw: compass },
    { id: 'iw-decal-shooting-star', slot: 'decal', name: 'Shooting Star', say: 'A yellow star with three bright tails.', draw: star, face: 1 },
    { id: 'iw-decal-cartoon-fox', slot: 'decal', name: 'Cartoon Fox', say: 'A grinning fox in flying goggles.', draw: fox, face: 1 },
    { id: 'iw-decal-playful-dolphin', slot: 'decal', name: 'Playful Dolphin', say: 'Clear of the water and pleased about it.', draw: dolphin, face: 1 },
    { id: 'iw-decal-winged-anchor', slot: 'decal', name: 'Winged Anchor', say: 'For a sailor who would rather fly.', draw: anchor },
    { id: 'iw-decal-rising-phoenix', slot: 'decal', name: 'Rising Phoenix', say: 'A firebird on its way back up.', draw: phoenix, face: 1 },
    { id: 'iw-decal-shark-grin', slot: 'decal', name: 'Shark Grin', say: 'A mouth full of teeth, right behind the propeller.', draw: shark, face: 1, big: 1 },
    { id: 'paper-dart', slot: 'decal', name: 'Paper Dart', say: 'Folded in class. It flies very well.', draw: dart, face: 1, earn: { how: 'Win gold in Flight School.', n: 1, got: () => MEDAL('school') === 3 ? 1 : 0 } },
    { id: 'night-owl', slot: 'decal', name: 'Night Owl', say: 'Wide awake over black water.', draw: owl, earn: { how: 'Win silver or gold on Black Water.', n: 1, got: () => MEDAL('blackwater') >= 2 ? 1 : 0 } },
    { id: 'kalder-light', slot: 'decal', name: 'Kalder Light', say: 'The lighthouse at the end of the story, lit again.', draw: lighthouse, earn: { how: 'Finish all ten missions.', n: () => all(), got: () => count((i, r) => r.done) } },

    { id: 'iw-badge-silver-wings', slot: 'badge', name: 'Silver Wings', say: 'A propeller between two silver wings.', draw: bWings },
    { id: 'iw-badge-anchor-crest', slot: 'badge', name: 'Anchor Crest', say: 'A white anchor on a navy shield.', draw: bAnchor },
    { id: 'iw-badge-storm-petrel', slot: 'badge', name: 'Storm Petrel', say: 'A small bird that likes bad weather.', draw: bPetrel },
    { id: 'iw-badge-cloud-shield', slot: 'badge', name: 'Cloud Shield', say: 'A thundercloud and one bolt.', draw: bCloud },
    { id: 'iw-badge-sea-serpent', slot: 'badge', name: 'Sea Serpent', say: 'Three coils, two fins and a bad temper.', draw: bSerpent },
    { id: 'iw-badge-crowned-trident', slot: 'badge', name: 'Crowned Trident', say: 'Gold, three points and a crown.', draw: bTrident },
    { id: 'triple-gold', slot: 'badge', name: 'Triple Gold', say: 'Three gold medals on one ribbon.', draw: bTriple, earn: { how: 'Win gold on any three missions.', n: 3, got: () => count(i => MEDAL(i) === 3) } },
    { id: 'kalder-laurel', slot: 'badge', name: 'Kalder Laurel', say: 'A laurel wreath round the open sea.', draw: bLaurel, earn: { how: 'Win silver or gold on every mission.', n: () => all(), got: () => count(i => MEDAL(i) >= 2) } },

    { id: 'iw-smoke-sky-blue', slot: 'smoke', name: 'Sky Blue', say: 'Two clean blue ribbons off the wingtips.', k: 0, c: ['#4fb4ff', '#a9dcff'] },
    { id: 'iw-smoke-sea-green', slot: 'smoke', name: 'Sea Green', say: 'Two ribbons the colour of shallow water.', k: 0, c: ['#1fc79a', '#8ff0cf'] },
    { id: 'iw-smoke-sunset-orange', slot: 'smoke', name: 'Sunset Orange', say: 'Orange at the wingtip, pink where it fades.', k: 1, c: ['#ff8a2c', '#ff5f9a'] },
    { id: 'iw-smoke-silver-sparks', slot: 'smoke', name: 'Silver Sparks', say: 'A silver thread with bright sparks strung along it.', k: 2, c: ['#c6d2de', '#ffffff'] },
    { id: 'iw-smoke-golden-streamer', slot: 'smoke', name: 'Golden Streamer', say: 'Gold ribbon that twists as it goes.', k: 3, c: ['#ffc23a', '#fff0b0'] },
    { id: 'storm-line', slot: 'smoke', name: 'Storm Line', say: 'White and electric blue, in dashes.', k: 4, c: ['#ffffff', '#3f7dff'], earn: { how: 'Win gold on Thunderhead.', n: 1, got: () => MEDAL('thunderhead') === 3 ? 1 : 0 } },
    { id: 'northern-lights', slot: 'smoke', name: 'Northern Lights', say: 'Green that turns to violet and back.', k: 5, c: ['#3dff9a', '#a45cff'], earn: { how: 'Finish every mission on Veteran.', n: () => all(), got: () => count((i, r) => r.done && r.diff >= 2) } }
  ];
  const BY = {}; for (const L of LOOKS) BY[L.id] = L;
  const total = L => typeof L.earn.n === 'function' ? L.earn.n() : L.earn.n;
  const earned = L => !!L.earn && L.earn.got() >= total(L);

  // ================================================================ what is worn
  function clean(o) {
    const w = {}; if (!o || typeof o !== 'object' || o.v !== 1 || !o.wear || typeof o.wear !== 'object') return w;
    for (const s of SLOTS) { const id = o.wear[s.id]; if (typeof id === 'string' && Object.prototype.hasOwnProperty.call(BY, id) && BY[id].slot === s.id) w[s.id] = id; }
    return w;
  }
  function read() { try { return clean(JSON.parse(localStorage.getItem(KEY) || 'null')); } catch (e) { return {}; } }
  let wear = IW.lockerOn() ? read() : {}, tryOn = {};
  function store() { if (IW.test) return; try { if (Object.keys(wear).length) localStorage.setItem(KEY, JSON.stringify({ v: 1, wear })); else localStorage.removeItem(KEY); } catch (e) {} }      // (as with the save, ?test writes nothing)

  // ---- the shop's files: fetched when the Locker opens, or when something sold is worn (its owner has to be checked)
  let shopP = null, shopKnown = false;
  function loadShop() {
    return shopP || (shopP = ['/e63334287a3deaa3/cosmetics.js', '/e63334287a3deaa3/wallet.js', SHOP + 'catalog/ironwing.js'].reduce((p, src) => p.then(() => new Promise((res, rej) => {
      if (src.endsWith('/cosmetics.js') && window.BackRoomCosmetics || src.endsWith('/wallet.js') && window.BackRoomWallet) return res();
      const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error(src)); document.head.appendChild(s);
    })), Promise.resolve()).then(() => { shopKnown = true; }, () => { shopP = null; }).then(() => { apply(); if (UI.cur === 'locker') render(); }));
  }
  const C = () => window.BackRoomCosmetics, WL = () => window.BackRoomWallet;
  const item = L => shopKnown && C() ? C().catalogItems('ironwing').find(i => i.id === L.id) || null : null;
  const shopOpen = () => { const B = shopKnown && C() && C().BACKEND.ironwing; return !!(B && B.live && C().on()); };
  const owned = L => shopOpen() && C().owned().items.indexOf(L.id) >= 0;
  function may(L) {      // may this player wear it?
    if (L.earn) return earned(L) || IW.lockerPass();
    if (!shopKnown) return false;      // not known yet: the plain aircraft until the shop's files have answered
    return shopOpen() ? owned(L) : IW.lockerPass();
  }
  const money = m => WL() ? IW.t(WL().format(m)) : '';

  // ================================================================ the paint (GLSL): one function for the aircraft and for the little pictures
  const GLSL = `
    uniform int uCam; uniform vec3 uC[5]; uniform vec2 uCM; uniform vec4 uWing, uMark;
    float iwH(vec3 p){ p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
    float iwN(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(mix(iwH(i), iwH(i + vec3(1, 0, 0)), f.x), mix(iwH(i + vec3(0, 1, 0)), iwH(i + vec3(1, 1, 0)), f.x), f.y),
                 mix(mix(iwH(i + vec3(0, 0, 1)), iwH(i + vec3(1, 0, 1)), f.x), mix(iwH(i + vec3(0, 1, 1)), iwH(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
    float iwF(vec3 p){ return iwN(p) * 0.62 + iwN(p * 2.13 + 7.1) * 0.27 + iwN(p * 4.4 + 3.3) * 0.11; }
    float iwTri(float x){ return abs(fract(x) - 0.5) * 2.0; }
    float iwEdge(float d, float px, float soft){ return smoothstep(-max(px, soft), max(px, soft), d); }
    // the wing's leading edge at this distance from the middle, and how far behind it a point lies (m)
    float iwChord(vec3 p){ float x = abs(p.x); return mix(uWing.z, uWing.w, clamp((x - uWing.x) / (uWing.y - uWing.x), 0.0, 1.0)) - p.z; }
    /* top, bot: the paint on what was blue above and grey below. met: 0 paint .. 1 metal. base: 1 keeps the plain paint */
    void iwCamo(vec3 p, vec3 n, float px, out vec3 top, out vec3 bot, out float met){
      float ax = abs(p.x); met = 0.0; top = uC[0]; bot = uC[2];
      if (uCam == 1) {                                                   // graded: navy above, blue flanks, white below
        float side = 1.0 - smoothstep(0.25, 0.8, n.y);
        float h = smoothstep(0.75, -0.15, p.y + (iwF(p * 1.6) - 0.5) * 0.35);
        top = mix(uC[0], uC[1], side * h * step(ax, 1.25)); bot = mix(uC[2], uC[1], 0.25 * smoothstep(-0.6, 0.1, p.y) * step(ax, 1.0));
      } else if (uCam == 2) {                                            // two greys in big hard patches
        float d = iwF(vec3(p.x * 0.6 + p.z * 0.3, p.y * 0.6, p.z * 0.58 - p.x * 0.22) + 4.7) - 0.49;
        top = mix(uC[0], uC[1], iwEdge(d, px * 0.4, 0.004));
      } else if (uCam == 3) {                                            // soft blotches gathered along the edges
        float d = iwF(p * 1.05 + 11.0) - 0.5, e = smoothstep(0.75, 0.05, iwChord(p)) * step(1.0, ax);
        top = mix(uC[0], uC[1], smoothstep(-0.06, 0.1, d + e * 0.16)); bot = mix(uC[2], uC[1], smoothstep(0.06, 0.16, d) * 0.35);
      } else if (uCam == 4) {                                            // wavy bands
        float s = p.z * 0.62 + p.x * 0.34 + p.y * 0.2 + (iwN(p * 0.9 + 2.0) - 0.5) * 1.5;
        top = mix(uC[0], uC[1], iwEdge(iwTri(s) - 0.56, px * 1.2, 0.012));
      } else if (uCam == 5) {                                            // pale squiggles over green
        float a = abs(iwN(p * 1.55 + 5.0) - 0.5), b = abs(iwN(p * 1.7 + 21.0) - 0.5);
        float w = 0.045 + 0.02 * iwN(p * 5.0); top = mix(uC[0], uC[1], smoothstep(w + 0.03, w, min(a, b)) * 0.92); top *= 0.86 + 0.28 * iwN(p * 0.8);
      } else if (uCam == 6) {                                            // slanted stripes
        float s = p.z * 0.52 + p.x * 0.3 + p.y * 0.3, f = fract(s);
        float a = iwEdge(0.16 - abs(f - 0.32), px * 0.6, 0.003), b = iwEdge(0.055 - abs(f - 0.62), px * 0.6, 0.003);
        top = mix(mix(uC[0], uC[1], a), uC[3], b);
      } else if (uCam == 7) {                                            // coral patches with a cream edge
        float d = iwF(p * 0.72 + vec3(3.0, 0.0, 8.0)) - 0.53;
        top = uC[0] * (0.85 + 0.35 * iwN(p * 1.3)); top = mix(top, uC[3], iwEdge(d + 0.032, px * 0.6, 0.004)); top = mix(top, uC[1], iwEdge(d, px * 0.6, 0.004));
      } else if (uCam == 8) {                                            // whitewash, brushed along the airframe
        float br = iwN(vec3(p.x * 9.0, p.y * 9.0, p.z * 0.9)) * 0.55 + iwN(vec3(p.x * 23.0, p.y * 23.0, p.z * 2.1)) * 0.45;
        float cov = iwF(p * 0.85 + 31.0);
        top = mix(uC[1], uC[0], smoothstep(0.32, 0.5, cov * 0.75 + br * 0.42 - 0.08)); bot = uC[2];
      } else if (uCam == 9 || uCam == 12) {                              // plates
        vec2 q = ax > 0.95 ? vec2(p.x, p.z) : (abs(n.y) > 0.7 ? vec2(p.x, p.z) : vec2(p.y + 7.0, p.z));
        vec2 cell = vec2(0.62, 0.78), g = vec2(q.x / cell.x + 0.5, q.y / cell.y + 0.31 * floor(q.x / cell.x + 0.5));
        vec2 id = floor(g), f = (fract(g) - 0.5) * cell; vec2 e = cell * 0.5 - abs(f); float edge = min(e.x, e.y);
        float h = iwH(vec3(id, 3.0) + 0.5), seam = 1.0 - iwEdge(edge - 0.014, px, 0.004);
        if (uCam == 9) {
          top = mix(uC[0], uC[1], smoothstep(0.55, 0.75, h)) * (0.8 + 0.4 * iwH(vec3(id, 9.0) + 0.5)); bot = mix(top, uC[2], 0.5);
          float along = e.x < e.y ? f.y : f.x, rv = length(vec2(mod(along + 0.05, 0.1) - 0.05, edge - 0.05));
          float r = (1.0 - iwEdge(rv - 0.016, px, 0.003)) * smoothstep(0.045, 0.012, px);
          top = mix(top, uC[3], seam * 0.85); top = mix(top, uC[0] * 1.7, r); bot = mix(bot, uC[3], seam * 0.85); met = 1.0 - seam;
        } else {
          vec3 c = h < 0.36 ? uC[0] : h < 0.58 ? uC[1] : h < 0.76 ? uC[4] : h < 0.88 ? uC[3] : uC[0] * 1.7;
          top = c * (0.88 + 0.24 * iwH(vec3(id, 5.0) + 0.5)); top = mix(top, top * 0.35, seam * step(0.3, h)); met = (h >= 0.58 && h < 0.76) ? 1.0 - seam : 0.0;
          bot = mix(uC[2], top, step(0.58, h) * 0.8);
        }
      } else if (uCam == 10) {                                           // silver torn back from the leading edges and the nose
        float reach = 0.16 + 0.72 * pow(iwTri(p.x * 0.62 + 0.2), 2.2) + 0.34 * pow(iwTri(p.x * 1.7), 2.6);
        float wing = reach - iwChord(p) - 9.0 * max(step(ax, 0.95), step(p.z, -2.4));
        float tail = (0.12 + 0.55 * pow(iwTri(p.x * 1.1 + p.y * 0.9), 1.5) - (uMark.x - 0.9 - p.z - ax * 0.25 - max(p.y - 0.9, 0.0) * 0.55)) - 9.0 * step(uMark.x - 0.6, p.z);
        float ang = atan(p.y - 0.1, ax) * 1.9, nose = p.z - (uMark.x + 5.9 - 1.9 * pow(iwTri(ang * 0.8 + 0.1), 1.7));
        nose -= 9.0 * step(1.05, ax); float q = max(wing, max(tail, nose)), s = iwEdge(q, px, 0.006), rim = iwEdge(q + 0.07, px, 0.006);
        top = mix(mix(uC[0], uC[3], rim), uC[1], s); bot = mix(mix(uC[2], uC[3], rim), uC[1], s); met = s;
      } else if (uCam == 11) {                                           // dazzle: each block of the airframe has stripes at its own angle
        vec3 q = vec3(p.x, p.y, p.z); float s1 = q.z * 0.8 + ax * 0.55 + q.y * 0.5, s2 = q.x * 0.9 - q.z * 0.35 + q.y * 0.8, s3 = q.z * 0.55 - q.x * 0.75 + q.y * 0.9;
        float k1 = q.z + q.x * 0.55 - 0.35, k2 = q.x * 0.8 - q.z * 0.45 + 0.9;
        float a = iwEdge(iwTri(s1 * 0.9) - 0.5, px * 1.8, 0.006), b = iwEdge(iwTri(s2 * 1.05) - 0.5, px * 1.9, 0.006), c = iwEdge(iwTri(s3 * 0.72) - 0.45, px * 1.4, 0.006);
        float m1 = iwEdge(k1, px, 0.004), m2 = iwEdge(k2, px, 0.004);
        vec3 A1 = mix(uC[0], uC[1], a), B1 = mix(uC[1], uC[3], b), C1 = mix(uC[0], uC[1], c); top = mix(mix(C1, B1, m2), mix(A1, C1.brg * 0.0 + mix(uC[3], uC[1], c), 1.0 - m2), m1); bot = mix(uC[2], top, 0.0);
      } else if (uCam == 13) {                                           // gold leaf over navy: chevrons of gold out along the wings, a gold back over navy flanks
        float t = iwChord(p) / mix(2.48, 1.2, clamp((ax - uWing.x) / (uWing.y - uWing.x), 0.0, 1.0)), v = ax - 0.75 * abs(t - 0.5) * 2.0;
        float wingG = max(max(iwEdge(v - 2.75, px, 0.004), iwEdge(0.16 - abs(v - 2.2), px, 0.004)), max(iwEdge(0.09 - abs(v - 1.72), px, 0.004), iwEdge(0.1 - t, px, 0.004)));
        float line = iwEdge(0.05 - abs(p.y - 0.02 - 0.05 * p.z), px, 0.004);
        float body = iwEdge(p.y - 0.02 - 0.05 * p.z, px, 0.004);
        float g = ax > 0.95 ? wingG : body; g = p.z < uMark.x - 0.7 ? 1.0 : g;
        top = mix(uC[1], uC[0] * (0.9 + 0.2 * iwN(p * 2.0)), g); if (ax < 0.95) top = mix(top, uC[3], line); bot = uC[2]; met = max(g, line);
      }
      // our side's yellow band and wing tips get a dark edge, so they stand out from any paint
      float d = min(min(abs(p.z - uMark.x), abs(p.z - uMark.y)) + step(1.25, ax) * 9.0 + uMark.w * 9.0, abs(ax - uMark.z) + step(0.5, abs(p.y)) * 9.0);
      float ln = 1.0 - iwEdge(d - 0.055, px, 0.004); if (uCam > 0) { top = mix(top, uC[4], ln); bot = mix(bot, uC[4], ln); met *= 1.0 - ln; }
    }`;
  const linV = h => { const c = IW.lin(h); return new V3(c.r, c.g, c.b); };
  const blank = (() => { const c = document.createElement('canvas'); c.width = c.height = 1; const t = new THREE.CanvasTexture(c); return t; })();
  const U = {
    uCam: { value: 0 }, uC: { value: [0, 1, 2, 3, 4].map(() => new V3()) }, uCM: { value: new THREE.Vector2(0.8, 0.3) },
    uWing: { value: new THREE.Vector4() }, uMark: { value: new THREE.Vector4() },
    uMir: { value: 1 }, tArt: { value: blank }, tBdg: { value: blank }, uArt: { value: new THREE.Vector4() }, uBdg: { value: new THREE.Vector4() }, uOn: { value: new THREE.Vector2() }
  };
  /* where things are on each aircraft (m; from tools/vehicles/aircraft.py). wing: root and tip x, the leading edge's z at
     both; mark: the band's two edges, where the yellow tip starts, 1 if there is no band (the Whistler's yellow is on its tip tanks); art: z, y, width of the nose art; big: the same for the
     shark; badge: x, z, width; tip: where the trails leave */
  const FIT = {
    fighter: { wing: [0.55, 5.3, 1.78, 1.2], mark: [-2.55, -3.0, 5.25, 0], art: [2.12, 0.27, 1.12], big: [3.3, -0.12, 1.9], badge: [2.2, 0.62, 1.62], tip: [5.75, 0.1, 0.35] },
    jet: { wing: [0.6, 5.0, 1.35, -0.2], mark: [-2.5, -2.95, 4.95, 1], art: [3.85, 0.1, 1.05], big: [4.32, -0.05, 1.32], badge: [2.3, -0.24, 1.38], tip: [5.15, -0.06, -0.8] }
  };
  function hook(sh, r) {
    THREE.Material.prototype.onBeforeCompile.call(this, sh, r); Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 iwRest, iwRestN; varying vec3 vIwP, vIwN;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvIwP = iwRest; vIwN = iwRestN;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vIwP, vIwN; uniform float uMir; uniform sampler2D tArt, tBdg; uniform vec4 uArt, uBdg; uniform vec2 uOn;\n' + GLSL + `
      vec4 iwPic(vec4 t){ if (t.a > 0.0) t.rgb /= t.a; t.rgb = pow(t.rgb, vec3(2.2)); return t; }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      float iwK, iwMet = 0.0;
      {
        vec3 c0 = diffuseColor.rgb, p = vIwP * vec3(uMir, 1.0, 1.0), n = normalize(vIwN) * vec3(uMir, 1.0, 1.0);
        float sum = c0.r + c0.g + c0.b + 1e-4, cb = c0.b / sum, px = max(length(dFdx(p)), length(dFdy(p))) * 0.7;
        float isTop = smoothstep(0.392, 0.428, cb); iwK = smoothstep(0.268, 0.318, cb) * step(cb, 0.62);      // blue above, pale grey below; soot, rubber and yellow are not paint
        vec3 pt = vec3(0.0688, 0.1095, 0.1559), pb = vec3(0.4851, 0.5457, 0.5841), top = pt, bot = pb;
        if (uCam > 0) iwCamo(p, n, px, top, bot, iwMet);
        float k = dot(c0, vec3(0.2126, 0.7152, 0.0722)) / (mix(0.5357, 0.1042, isTop) * 0.9);
        vec3 c = mix(bot, top, isTop);
        // nose art: seen from outside, on each side of the nose, the right way round on both
        float sd = p.x > 0.0 ? 1.0 : -1.0; vec2 a = vec2((uArt.x - p.z) * sd, p.y - uArt.y) / uArt.z + 0.5;
        vec4 ta = iwPic(texture2D(tArt, vec2(a.x * 0.5 + (sd > 0.0 ? 0.0 : 0.5), a.y)));
        vec2 ia = step(vec2(0.004), a) * step(a, vec2(0.996)); float ka = ta.a * ia.x * ia.y * uOn.x * smoothstep(0.12, 0.3, n.x * sd) * step(abs(p.x), 1.3);
        // the badge: on top of both wings, its top toward the nose
        vec2 b = vec2(uBdg.x * sd - p.x, p.z - uBdg.y) / uBdg.z + 0.5;
        vec4 tb = iwPic(texture2D(tBdg, b)); vec2 ib = step(vec2(0.004), b) * step(b, vec2(0.996)); float kb = tb.a * ib.x * ib.y * uOn.y * smoothstep(0.2, 0.5, n.y) * step(0.95, abs(p.x));
        float kd = max(ka, kb); vec3 cd = ka > kb ? ta.rgb : tb.rgb;
        c = mix(c, cd, kd); iwMet *= 1.0 - kd;
        // a picture is painted last, so it also covers the soot under it, and is dirtied by it only a little
        diffuseColor.rgb = mix(c0, c * mix(clamp(k, 0.0, 1.5), clamp(k, 0.72, 1.15), kd), max(iwK * step(0.5, float(uCam)), kd)); iwK = max(iwK, kd);
      }`)
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n{ float m = iwK * iwMet; metalnessFactor = mix(metalnessFactor, uCM.x, m); roughnessFactor = mix(roughnessFactor, uCM.y + (roughnessFactor - 0.5) * 0.4, m); }');
  }
  // one painted copy per original material, made once and kept: changing looks never makes another
  const painted = new Map();
  function paintOf(m) {
    if (!painted.has(m)) { const c = m.clone(); c.name = m.name; c.userData = { linear: true }; c.onBeforeCompile = hook; c.customProgramCacheKey = () => 'iw-locker'; painted.set(m, c); }
    return painted.get(m);
  }
  const paintable = m => m && (/^tex_(fighter|jet)|^paint/.test(m.name || '') || m === A.mat('body'));
  // where every vertex sits on the aircraft at rest: read from the untouched model in the file (or, for a stand-in, a fresh one)
  function rest(model, kind) {
    const src = A.ready && A.T[kind] || A.standin.plane(kind, 'blue', true).root, dst = model.root; src.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(src.matrixWorld).invert(), M = new THREE.Matrix4(), N = new THREE.Matrix3(), v = new V3();
    const DEN = { Int8Array: 127, Uint8Array: 255, Int16Array: 32767, Uint16Array: 65535 };
    const rd = (a, i) => { const arr = a.isInterleavedBufferAttribute ? a.data.array : a.array, st = a.isInterleavedBufferAttribute ? a.data.stride : a.itemSize, o = i * st + (a.offset || 0), d = a.normalized ? DEN[arr.constructor.name] || 1 : 1; return v.set(arr[o] / d, arr[o + 1] / d, arr[o + 2] / d); };
    const list = r => { const o = []; r.traverse(x => { if (x.isMesh && !x.userData.warm) o.push(x); }); return o; }, S = list(src), D = list(dst);
    const named = {}; S.forEach(s => { named[s.name] = s; });
    D.forEach((d, i) => {
      const s = A.ready && d.name && named[d.name] || S[i]; if (!s || !paintable(d.userData.iwPlain || d.material) || d.geometry.attributes.iwRest) return;
      M.multiplyMatrices(inv, s.matrixWorld); N.getNormalMatrix(M);
      const g = d.geometry, pa = g.attributes.position, na = g.attributes.normal, n = pa.count, R = new Float32Array(n * 3), Q = new Int8Array(n * 3);
      for (let k = 0; k < n; k++) { rd(pa, k).applyMatrix4(M).toArray(R, k * 3); rd(na, k).applyMatrix3(N).normalize(); Q[k * 3] = v.x * 127; Q[k * 3 + 1] = v.y * 127; Q[k * 3 + 2] = v.z * 127; }
      g.setAttribute('iwRest', new THREE.BufferAttribute(R, 3)); g.setAttribute('iwRestN', new THREE.BufferAttribute(Q, 3, true));
    });
  }
  const pics = { decal: null, badge: null };      // { id, tex }: the one picture of each kind on the graphics card
  function picture(slot, L) {
    const cur = pics[slot]; if (cur && L && cur.id === L.id) return cur.tex;
    if (cur) { cur.tex.dispose(); pics[slot] = null; } if (!L) return blank;
    const S = 512, c = document.createElement('canvas'); c.width = slot === 'decal' ? S * 2 : S; c.height = S; const g = c.getContext('2d');
    if (slot === 'decal') { g.drawImage(art(L, S, true), 0, 0); g.drawImage(art(L, S, false), S, 0); } else g.drawImage(art(L, S, false), 0, 0);
    const t = new THREE.CanvasTexture(c); t.premultiplyAlpha = true; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
    pics[slot] = { id: L.id, tex: t }; return t;
  }
  // a look's picture, S pixels square. left: for the left side of the nose, where forward is to the left of the picture
  function art(L, S, left) {
    const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'); g.lineJoin = g.lineCap = 'round';
    g.scale(S / 256, S / 256); if (left && L.face) { g.translate(256, 0); g.scale(-1, 1); } L.draw(g); return c;
  }

  // ---------------------------------------------------------------- putting it on
  function current() {      // the looks to draw now: what is tried on in the Locker, else what is worn and may be
    const o = {}; if (!IW.lockerOn()) return o;
    for (const s of SLOTS) { const t = tryOn[s.id]; if (t !== undefined) { if (t) o[s.id] = BY[t]; continue; } const L = BY[wear[s.id]]; if (L && may(L)) o[s.id] = L; }
    return o;
  }
  let on = {};
  function apply() {
    if (!P.model) return; on = current(); const kind = P.kind === 'jet' ? 'jet' : 'fighter', F = FIT[kind], root = P.model.root;
    if (Object.keys(wear).some(s => BY[wear[s]] && !BY[wear[s]].earn) && !shopKnown && IW.lockerOn()) loadShop();
    const dressed = !!(on.camo || on.decal || on.badge); if (dressed) rest(P.model, kind);
    const dress = o => { if (!o.isMesh) return; const m0 = o.userData.iwPlain || o.material; if (!paintable(m0)) return;
      if (dressed && o.geometry.attributes.iwRest) { o.userData.iwPlain = m0; o.material = paintOf(m0); } else if (o.userData.iwPlain) { o.material = o.userData.iwPlain; delete o.userData.iwPlain; } };
    root.traverse(dress); if (P.model.parts.broken) for (const h of P.model.parts.home) h.o.traverse(dress);
    U.uWing.value.fromArray(F.wing); U.uMark.value.fromArray(F.mark);
    U.uCam.value = on.camo ? on.camo.n : 0; if (on.camo) { on.camo.c.forEach((h, i) => U.uC.value[i].copy(linV(h))); U.uCM.value.fromArray(on.camo.m || [0.3, 0.5]); }
    U.tArt.value = picture('decal', on.decal); U.tBdg.value = picture('badge', on.badge); U.uOn.value.set(on.decal ? 1 : 0, on.badge ? 1 : 0);
    const a = on.decal && on.decal.big ? F.big : F.art; U.uArt.value.set(a[0], a[1], a[2], 0); U.uBdg.value.set(F.badge[0], F.badge[1], F.badge[2], 0);
    trail.set(on.smoke);
  }

  // ================================================================ the wingtip trails: two camera-facing ribbons in one draw
  const trail = (function () {
    const N = 56, LIFE = 1.15; let mesh = null, look = null, run = 0, gap = true; const pts = [[], []];
    const g = new THREE.BufferGeometry(), pos = new THREE.BufferAttribute(new Float32Array(N * 4 * 3), 3), dir = new THREE.BufferAttribute(new Float32Array(N * 4 * 3), 3), dat = new THREE.BufferAttribute(new Float32Array(N * 4 * 4), 4);
    const ut = { uA: { value: new V3() }, uB: { value: new V3() }, uKind: { value: 0 }, uCalm: { value: 0 } };
    function build() {
      const idx = []; for (let t = 0; t < 2; t++) for (let i = 0; i < N - 1; i++) { const a = t * N * 2 + i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      [pos, dir, dat].forEach(a => a.setUsage(THREE.DynamicDrawUsage)); g.setAttribute('position', pos); g.setAttribute('aDir', dir); g.setAttribute('aDat', dat); g.setIndex(idx);
      const G = W.GLSL, m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, uniforms: W.shared(ut),
        // aDat: which side of the ribbon, age (0 at the wingtip .. 1 gone), distance along the path (m), how solid it is
        vertexShader: `attribute vec3 aDir; attribute vec4 aDat; uniform int uKind; varying vec4 vD; varying vec3 vW; varying float vNear;
          void main(){ vec3 to = cameraPosition - position; float d = length(to); vec3 s = cross(aDir, to / max(d, 0.01)); s /= max(length(s), 0.05);
            float w = mix(0.09, 0.3, sqrt(aDat.y)) * (uKind == 5 ? 1.7 : uKind == 3 ? 1.35 : 1.0); w = max(w, d * 0.0011);
            vec3 q = position + s * (aDat.x * w); vD = aDat; vW = q; vNear = smoothstep(7.0, 16.0, d); gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.0); }`,
        fragmentShader: `uniform vec3 uA, uB; uniform int uKind; uniform float uCalm; varying vec4 vD; varying vec3 vW; varying float vNear;
          ${G.atmo}
          ${G.over}
          ${G.light.replace(/uniform vec3 uZen, uHor, uAmb;/, 'uniform vec3 uAmb;')}
          float h1(float x){ return fract(sin(x * 127.1) * 43758.5453); }
          void main(){
            float x = vD.x, age = vD.y, s = vD.z, e = 1.0 - smoothstep(0.55, 1.0, abs(x)), a = e * 0.5, glow = 0.35; vec3 c = mix(uA, uB, smoothstep(0.35, 0.0, abs(x)) * 0.5);
            if (uKind == 1) c = mix(uA, uB, smoothstep(0.03, 0.45, age));
            else if (uKind == 2) { a = (1.0 - smoothstep(0.1, 0.4, abs(x))) * 0.5; float id = floor(s * 0.55), r = h1(id), f = fract(s * 0.55) - 0.2 - r * 0.6; vec2 q = vec2(f * 1.9, x - (r - 0.5) * 0.5);
              float tw = uCalm > 0.5 ? 1.0 : 0.65 + 0.35 * sin(age * 40.0 + r * 40.0); float sp = max(0.0, 1.0 - 9.0 * abs(q.x) * (0.14 + abs(q.y)) * 3.0) * max(0.0, 1.0 - abs(q.x) * 3.2) * max(0.0, 1.0 - abs(q.y) * 1.2); a = max(a, sp * tw); c = mix(uA, uB, sp); glow = 0.35 + sp * 1.6; }
            else if (uKind == 3) { float tw = sin(s * 0.55), w = 0.12 + 0.8 * abs(tw); e = 1.0 - smoothstep(w * 0.75, w, abs(x)); a = e * 0.62; c = mix(uA * (tw > 0.0 ? 1.0 : 0.62), uB, smoothstep(0.75, 0.98, abs(tw)) * 0.7); glow = 0.45; }
            else if (uKind == 4) { float f = fract(s * 0.16); a = e * 0.6 * smoothstep(0.0, 0.03, f) * (1.0 - smoothstep(0.72, 0.76, f)); c = fract(s * 0.08) < 0.5 ? uA : uB; glow = 0.5; }
            else if (uKind == 5) { float t = 0.5 + 0.5 * sin(s * 0.16); c = mix(uA, uB, t); a = e * (0.4 + 0.25 * sin(s * 0.9 + x * 2.5)); glow = 0.8; }
            a *= vD.w * vNear * (1.0 - smoothstep(0.55, 1.0, age)) * smoothstep(0.0, 0.015, age); if (a < 0.004) discard;
            vec3 col = c * (iwFlatLight(1.0) * 0.9 + (uSunCol * 0.32 + uAmb * 0.5) * glow);
            gl_FragColor = vec4(iwCloudOver(iwHaze(col, cameraPosition, vW), distance(cameraPosition, vW)), a);
          }` });
      m.userData.linear = true; mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 5; mesh.layers.set(1); mesh.visible = false; W.scene.add(mesh);
    }
    const T = { pts, get mesh() { return mesh; },
      clear() { pts[0].length = pts[1].length = 0; if (mesh) mesh.visible = false; },
      set(L) { if (L !== look) T.clear(); look = L || null; if (!look) return; if (!mesh) build(); ut.uA.value.copy(linV(L.c[0])); ut.uB.value.copy(linV(L.c[1])); ut.uKind.value = L.k; },
      // p, q: the aircraft as drawn this frame; fly: it is making a trail; wind: (in the Locker) the air going by a parked aircraft, m/s
      frame(dt, p, q, fly, wind) {
        if (!look) return; ut.uCalm.value = IW.S.motion ? 1 : 0; const F = FIT[P.kind === 'jet' ? 'jet' : 'fighter'].tip, tmp = new V3(), back = wind ? new V3(0, 0, -wind * dt).applyQuaternion(q) : null; let n = 0;
        for (let t = 0; t < 2; t++) {
          const L = pts[t]; for (const o of L) { o.t += dt; if (back) { o.x += back.x; o.y += back.y; o.z += back.z; } }
          while (L.length && L[L.length - 1].t > LIFE) L.pop();
          tmp.set(t ? -F[0] : F[0], F[1], F[2]).applyQuaternion(q).add(p);
          if (L.length && !back && Math.hypot(tmp.x - L[0].x, tmp.y - L[0].y, tmp.z - L[0].z) > 80) L.length = 0;      // put somewhere else: not one long streak
          if (dt > 0 || !L.length) { if (t === 0) { const h = L[0]; run += h ? Math.hypot(tmp.x - h.x, tmp.y - h.y, tmp.z - h.z) : 0; } L.unshift({ x: tmp.x, y: tmp.y, z: tmp.z, t: 0, s: run, a: fly ? 1 : 0 }); }
          if (L.length > N) L.length = N; n = Math.max(n, L.length);
          for (let i = 0; i < N; i++) {
            const o = L[Math.min(i, L.length - 1)], b = L[Math.min(i + 1, L.length - 1)], f = L[Math.max(0, Math.min(i, L.length - 1) - 1)]; let dx = f.x - b.x, dy = f.y - b.y, dz = f.z - b.z; const l = Math.hypot(dx, dy, dz) || 1;
            for (let k = 0; k < 2; k++) { const j = (t * N + i) * 2 + k; pos.setXYZ(j, o.x, o.y, o.z); dir.setXYZ(j, dx / l, dy / l, dz / l); dat.setXYZW(j, k ? 1 : -1, Math.min(1, o.t / LIFE), o.s, i < L.length ? o.a : 0); }
          }
        }
        pos.needsUpdate = dir.needsUpdate = dat.needsUpdate = true; mesh.visible = n > 1 && P.model.root.visible;
      } };
    return T;
  })();
  // each drawn frame of a mission or a film
  function frame(dt) {
    if (!P.model) return; U.uMir.value = P.model.root.scale.x < 0 ? -1 : 1;      // a wreck may be mirrored as its wing goes (art.breakup): the paint stays put
    trail.frame(dt, P.render, P.renderQ, P.alive && !P.grounded && P.hp >= 60 && P.speed > 55);
  }

  // ================================================================ the pictures (all drawn here, on a 256 x 256 square; those with a front look right)
  const INK = '#14181f', CREAM = '#f6efd9';
  function path(g, d, fill, stroke, w) { const p = new Path2D(d); if (stroke) { g.strokeStyle = stroke; g.lineWidth = w || 5; g.stroke(p); } if (fill) { g.fillStyle = fill; g.fill(p); } }
  function dot(g, x, y, r, fill, stroke, w) { g.beginPath(); g.arc(x, y, r, 0, 7); if (stroke) { g.strokeStyle = stroke; g.lineWidth = w || 5; g.stroke(); } if (fill) { g.fillStyle = fill; g.fill(); } }
  function lineOf(g, pts, c, w) { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.strokeStyle = c; g.lineWidth = w; g.stroke(); }
  // shapes with a cream edge outside a dark line, the way nose art is done so it shows on any paint
  function cut(g, f) { const c = document.createElement('canvas'), k = g.canvas.width; c.width = c.height = k; const h = c.getContext('2d'); h.lineJoin = h.lineCap = 'round'; h.scale(k / 256, k / 256); f(h);
    const s = document.createElement('canvas'); s.width = s.height = k; const q = s.getContext('2d'); q.drawImage(c, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = CREAM; q.fillRect(0, 0, k, k);
    for (let i = 0; i < 20; i++) { const a = i / 20 * 6.2832; g.drawImage(s, Math.cos(a) * 6.5, Math.sin(a) * 6.5, 256, 256); } g.drawImage(c, 0, 0, 256, 256); }
  function starPts(cx, cy, r, r2, n, a0) { let d = ''; for (let i = 0; i < n * 2; i++) { const a = a0 + Math.PI * i / n, q = i % 2 ? r2 : r; d += (i ? 'L' : 'M') + (cx + Math.cos(a) * q).toFixed(1) + ' ' + (cy + Math.sin(a) * q).toFixed(1); } return d + 'Z'; }
  function clover(g0) { cut(g0, g => {
    path(g, 'M128 138 C134 176 150 206 176 230', null, INK, 22); path(g, 'M128 138 C134 176 150 206 176 230', null, '#1f7a35', 11);
    const leaf = 'M0 0 C-14 -26 -58 -34 -58 -66 C-58 -92 -20 -100 0 -72 C20 -100 58 -92 58 -66 C58 -34 14 -26 0 0Z';
    for (let i = 0; i < 4; i++) { g.save(); g.translate(128, 126); g.rotate(Math.PI / 4 + i * Math.PI / 2); path(g, leaf, '#2fa34b', INK, 12); path(g, 'M0 -8 C-10 -26 -44 -36 -44 -62 C-44 -80 -18 -86 0 -60', '#53c568'); path(g, 'M0 -6 L0 -50', null, '#1c7a34', 5); g.restore(); }
    dot(g, 128, 126, 8, '#1c7a34'); }); }
  function moon(g0) { cut(g0, g => {
    lineOf(g, [[92, 4], [100, 46]], INK, 5); lineOf(g, [[166, 4], [158, 60]], INK, 5);
    path(g, 'M150 28 A100 100 0 1 0 226 172 A82 82 0 0 1 150 28Z', '#f7d774', INK, 12);
    path(g, 'M118 40 A88 88 0 0 0 78 190 A104 104 0 0 1 118 40Z', '#ffeeb4');
    path(g, 'M88 118 q14 12 28 0', null, INK, 6); path(g, 'M92 162 q18 16 38 4', null, INK, 6); dot(g, 78, 146, 9, '#f0a08a');
    path(g, starPts(196, 78, 24, 10, 5, -Math.PI / 2), '#fff4c8', INK, 8); path(g, starPts(222, 122, 13, 5.5, 5, -1.2), '#fff4c8', INK, 6); }); }
  function compass(g0) { cut(g0, g => {
    dot(g, 128, 128, 104, '#1d3a5f', INK, 10); dot(g, 128, 128, 90, null, '#e8c874', 5);
    for (let i = 0; i < 32; i++) { const a = i * Math.PI / 16, r = i % 4 ? 82 : 76; lineOf(g, [[128 + Math.cos(a) * 88, 128 + Math.sin(a) * 88], [128 + Math.cos(a) * r, 128 + Math.sin(a) * r]], '#e8c874', 2.5); }
    for (const [n, r, r2, off, c1, c2] of [[4, 66, 17, Math.PI / 4, '#9fb8cc', '#5f7f9c'], [4, 100, 21, 0, '#fbf3dc', '#c8452f']]) for (let i = 0; i < n; i++) { const a = off + i * Math.PI / 2 - Math.PI / 2, t = [128 + Math.cos(a) * r, 128 + Math.sin(a) * r];
      for (const s of [-1, 1]) { const b = a + s * Math.PI / 4; path(g, `M128 128 L${t[0]} ${t[1]} L${128 + Math.cos(b) * r2} ${128 + Math.sin(b) * r2}Z`, s < 0 ? c1 : c2, INK, 3); } }
    dot(g, 128, 128, 9, '#e8c874', INK, 4); }); }
  function star(g0) { cut(g0, g => {
    path(g, 'M150 92 C104 88 54 74 14 40 C40 84 86 112 138 118Z', '#ff8a3c', INK, 9); path(g, 'M140 128 C96 132 50 132 10 112 C42 150 92 162 142 152Z', '#ffb43c', INK, 9); path(g, 'M150 164 C116 184 76 198 34 194 C76 222 132 214 170 180Z', '#ff8a3c', INK, 9);
    path(g, 'M146 100 C108 98 72 88 42 68', null, '#ffd9a0', 6); path(g, 'M140 140 C106 145 72 145 42 134', null, '#ffecc0', 6);
    path(g, starPts(176, 128, 72, 31, 5, -0.12), '#ffd23a', INK, 12); path(g, starPts(174, 124, 46, 20, 5, -0.12), '#fff0a0'); dot(g, 168, 118, 6, INK); dot(g, 192, 116, 6, INK); path(g, 'M166 134 q14 14 28 0', null, INK, 6); }); }
  function fox(g0) { cut(g0, g => {
    path(g, 'M58 96 L44 14 L112 62Z', '#e2702a', INK, 11); path(g, 'M158 62 L200 12 L204 96Z', '#e2702a', INK, 11); path(g, 'M64 78 L58 38 L94 64Z', '#3a2320'); path(g, 'M170 64 L191 38 L194 80Z', '#3a2320');
    path(g, 'M40 120 C40 74 84 52 130 52 C178 52 210 80 212 118 C226 128 244 146 246 160 C244 176 218 176 200 172 C184 204 158 226 128 226 C84 226 40 178 40 120Z', '#ee7d32', INK, 11);
    path(g, 'M52 150 C78 150 98 158 116 172 C142 178 172 172 200 170 C184 202 158 222 128 222 C94 222 62 192 52 150Z', '#fbf1de');
    dot(g, 236, 156, 13, INK); path(g, 'M118 184 C146 196 178 190 202 172', null, INK, 7); path(g, 'M150 190 L156 206 L166 187Z', '#ffffff', INK, 4);
    path(g, 'M42 112 L210 104', null, INK, 20); path(g, 'M42 112 L210 104', null, '#6b4a2c', 11);
    for (const [x, y] of [[104, 114], [170, 110]]) { dot(g, x, y, 31, '#c8a24a', INK, 8); dot(g, x, y, 23, '#bfe6f2'); dot(g, x + 7, y + 2, 9, INK); dot(g, x + 10, y - 2, 3, '#fff'); path(g, `M${x - 15} ${y + 5} A17 17 0 0 1 ${x - 3} ${y - 15}`, null, '#ffffff', 5); } }); }
  function dolphin(g0) { cut(g0, g => {
    path(g, 'M20 206 C34 190 50 202 64 206 C80 210 92 192 110 204 C128 214 146 192 164 206 C182 216 198 196 232 210', null, INK, 24); path(g, 'M20 206 C34 190 50 202 64 206 C80 210 92 192 110 204 C128 214 146 192 164 206 C182 216 198 196 232 210', null, '#7fd0e8', 13);
    path(g, 'M112 62 C104 38 84 28 66 28 C82 42 84 60 82 80Z', '#2f6fa8', INK, 10);
    path(g, 'M36 178 C18 178 8 166 4 152 C24 156 32 150 40 142 C46 92 92 58 142 62 C174 64 196 82 206 100 C222 102 238 110 246 122 C234 130 214 132 198 128 C176 134 164 128 146 126 C104 124 70 142 60 166 C62 180 60 194 50 204 C42 200 36 190 36 178Z', '#3d84c0', INK, 10);
    path(g, 'M62 150 C80 124 112 110 146 114 C166 118 184 122 206 120 C198 128 184 130 168 128 C146 124 100 124 62 160Z', '#dff2f8');
    path(g, 'M128 116 C126 136 112 150 96 158 C96 140 100 126 108 116Z', '#2f6fa8', INK, 8); dot(g, 186, 96, 6, INK); path(g, 'M204 117 q14 3 26 1', null, INK, 5); path(g, 'M78 96 C98 76 126 72 150 74', null, '#8cc3ea', 7);
    dot(g, 214, 60, 7, '#bfe8f4', INK, 5); dot(g, 232, 84, 5, '#bfe8f4', INK, 4); }); }
  const wingFeathers = (g, s, c1, c2, c3) => { g.save(); g.translate(128, 0); g.scale(s, 1);
    path(g, 'M14 96 C40 62 84 52 120 58 C118 68 112 76 104 82 C108 82 112 82 114 84 C108 96 98 104 88 108 C92 110 94 112 96 114 C84 128 66 134 50 134 C40 136 26 134 14 128Z', c1, INK, 9);
    path(g, 'M22 112 C44 90 74 78 104 82', null, c3, 5); path(g, 'M22 122 C44 108 64 102 88 108', null, c3, 5); path(g, 'M20 98 C44 72 80 62 108 64', null, c2, 6); g.restore(); };
  function anchorShape(g, y, k, c, edge) { g.save(); g.translate(128, y); g.scale(k, k); const d = 'M0 -66 L0 78 M-34 -34 L34 -34 M-62 22 C-54 62 -26 78 0 80 C26 78 54 62 62 22'; if (edge) path(g, d, null, edge, 30); dot(g, 0, -80, 15, null, edge || c, edge ? 26 : 10);
    path(g, d, null, c, 15); dot(g, 0, -80, 15, null, c, 11); for (const s of [-1, 1]) path(g, `M${s * 78} 34 L${s * 60} 2 L${s * 40} 34Z`, c, edge, edge ? 7 : 0.01); g.restore(); }
  function anchor(g0) { cut(g0, g => { wingFeathers(g, 1, '#cfd8de', '#ffffff', '#8b9aa6'); wingFeathers(g, -1, '#cfd8de', '#ffffff', '#8b9aa6'); anchorShape(g, 142, 1.02, '#d8a53a', INK);
    path(g, 'M118 196 C150 176 96 150 134 128 C150 118 128 100 122 92', null, INK, 13); path(g, 'M118 196 C150 176 96 150 134 128 C150 118 128 100 122 92', null, '#efe3c4', 6); }); }
  function phoenix(g0) { cut(g0, g => {
    path(g, 'M112 160 C84 176 60 208 14 214 C34 224 56 224 74 218 C62 230 50 238 36 246 C82 248 122 222 144 180Z', '#d8372a', INK, 10); path(g, 'M112 170 C92 196 74 208 52 214 C84 214 112 200 130 178Z', '#ffb02e');
    path(g, 'M118 152 C76 146 30 110 10 38 C34 62 52 70 70 74 C60 58 56 44 56 26 C80 60 104 74 124 82 C122 66 124 54 130 40 C150 74 158 112 152 146Z', '#e8452c', INK, 10);
    path(g, 'M124 138 C92 128 62 104 44 80 C68 92 84 94 100 94 C92 84 88 76 84 66 C108 88 132 100 138 134Z', '#ffa62e'); path(g, 'M128 130 C112 122 98 112 90 104 C110 108 126 114 134 130Z', '#ffe58a');
    path(g, 'M110 156 C118 132 142 124 160 108 C170 96 176 82 194 78 C214 74 226 84 228 96 L250 104 L226 112 C222 132 206 140 200 158 C192 186 156 196 132 184 C116 178 108 168 110 156Z', '#e8452c', INK, 10);
    path(g, 'M134 166 C150 164 170 158 182 136 C188 124 194 116 204 110 C198 130 194 142 188 154 C178 174 154 178 134 166Z', '#ffb02e'); path(g, 'M226 92 L250 104 L226 111Z', '#ffd23a', INK, 6); dot(g, 208, 94, 6, INK);
    path(g, 'M194 78 C188 62 176 54 162 52 C172 62 174 72 178 84 C172 78 164 76 154 78 C166 84 174 90 180 92Z', '#ffb02e', INK, 7); }); }
  function shark(g) {      // laid over the front of the cowling: the mouth, the teeth, the eye
    path(g, 'M18 96 C60 128 130 138 250 108 L252 176 C214 216 146 226 98 200 C62 180 34 140 18 96Z', INK, INK, 12); path(g, 'M36 114 C80 138 150 146 250 120 L250 172 C214 206 150 214 104 192 C74 176 52 146 36 114Z', '#b3202a'); path(g, 'M96 182 C132 160 200 156 250 160 L250 172 C214 206 150 214 104 192Z', '#e2606a');
    for (let i = 0; i < 9; i++) { const x = 50 + i * 23.5, y = 120 + Math.sin((i + 0.8) / 9.4 * Math.PI) * 17 - (i > 5 ? (i - 5) * 2.5 : 0); path(g, `M${x - 12} ${y - 3} L${x + 13} ${y - 1} L${x + 3} ${y + 31}Z`, '#ffffff', INK, 3); }
    for (let i = 0; i < 7; i++) { const x = 98 + i * 23.5, y = 194 + Math.sin(i / 6 * Math.PI) * 11 - i * 3.4; path(g, `M${x - 12} ${y + 4} L${x + 12} ${y + 2} L${x + 2} ${y - 28}Z`, '#ffffff', INK, 3); }
    path(g, 'M150 34 C178 20 216 26 230 52 C214 76 172 80 150 62 C144 54 144 42 150 34Z', '#ffffff', INK, 9); dot(g, 196, 52, 17, '#b3202a'); dot(g, 199, 52, 9, INK); dot(g, 204, 46, 4, '#fff'); path(g, 'M140 30 C170 6 214 12 236 42', null, INK, 11); }
  function dart(g0) { cut(g0, g => {
    path(g, 'M246 82 L20 60 L88 126Z', '#ffffff', INK, 10); path(g, 'M246 82 L88 126 L98 198Z', '#c3d3df', INK, 10); path(g, 'M246 82 L98 198 L132 146Z', '#8fa7b8', INK, 8); path(g, 'M246 82 L132 146 L190 176Z', '#f2f6f8', INK, 10);
    for (const y of [74, 86, 98]) path(g, `M${40 + (y - 74) * 1.1} ${y} L${150 + (98 - y)} ${y + 1}`, null, '#a9c6de', 3); path(g, 'M12 176 C34 158 52 190 70 214', null, INK, 5); path(g, 'M10 128 C24 122 38 134 54 150', null, INK, 5); }); }
  function owl(g0) { cut(g0, g => {
    dot(g, 128, 128, 108, '#17264d', INK, 9); path(g, 'M186 38 A44 44 0 1 0 218 98 A36 36 0 0 1 186 38Z', '#f5dc86'); for (const [x, y] of [[48, 92], [66, 56], [212, 142]]) path(g, starPts(x, y, 9, 3.6, 4, 0), '#fff');
    path(g, 'M20 206 C70 190 180 196 236 208', null, INK, 20); path(g, 'M20 206 C70 190 180 196 236 208', null, '#6b4a2c', 11);
    path(g, 'M74 60 L96 80 C116 70 140 70 158 80 L182 60 C184 84 184 96 182 110 C190 160 164 206 128 206 C92 206 66 160 74 110 C72 96 72 84 74 60Z', '#8a5f3a', INK, 10); path(g, 'M100 132 C112 142 144 142 156 132 C162 168 148 198 128 198 C108 198 94 168 100 132Z', '#e4cfa4');
    for (let r = 0; r < 3; r++) for (let i = 0; i < 3 - (r > 1 ? 1 : 0); i++) path(g, `M${112 + i * 14 + (r > 1 ? 7 : 0)} ${154 + r * 14} q5 7 10 0`, null, '#8a5f3a', 4);
    for (const x of [104, 152]) { dot(g, x, 106, 26, '#f3e6c4', INK, 6); dot(g, x, 106, 17, '#ffc02e'); dot(g, x, 106, 9, INK); dot(g, x + 4, 102, 3, '#fff'); } path(g, 'M120 116 L136 116 L128 134Z', '#e8902c', INK, 5); for (const x of [112, 144]) path(g, `M${x - 7} 204 l0 9 M${x} 206 l0 9 M${x + 7} 204 l0 9`, null, '#e8902c', 5); }); }
  function lighthouse(g0) { cut(g0, g => {
    dot(g, 128, 128, 108, '#1f3f63', INK, 9); g.save(); g.beginPath(); g.arc(128, 128, 104, 0, 7); g.clip(); path(g, 'M118 62 L-10 14 L-10 98Z', '#ffe9a0'); path(g, 'M138 62 L266 14 L266 98Z', '#ffe9a0'); g.fillStyle = '#2d7f97'; g.fillRect(0, 186, 256, 70); path(g, 'M20 200 q16 -10 32 0 t32 0 M150 206 q16 -10 32 0 t32 0 M70 220 q16 -10 32 0 t32 0', null, '#c8ecf0', 5); g.restore();
    path(g, 'M66 200 C84 172 104 178 128 176 C156 174 176 182 192 202 C160 212 98 212 66 200Z', '#5b5146', INK, 8); path(g, 'M104 186 L112 84 L144 84 L152 186Z', '#ffffff', INK, 9); for (const [a, b, y, y2] of [[110.5, 145.5, 104, 124], [107, 149, 146, 166]]) path(g, `M${a} ${y} L${b} ${y} L${b + 1.6} ${y2} L${a - 1.6} ${y2}Z`, '#d43c2c');
    path(g, 'M102 84 L154 84 L154 74 L102 74Z', INK); path(g, 'M112 74 L112 50 L144 50 L144 74Z', '#fff2a8', INK, 7); path(g, 'M106 52 L128 28 L150 52Z', '#d43c2c', INK, 7); dot(g, 128, 63, 7, '#ff9a2c'); }); }
  // badges: on a wing they are seen from behind and a little above, so they are bold and simple
  const shield = 'M128 14 C160 30 196 34 232 32 C238 124 214 200 128 244 C42 200 18 124 24 32 C60 34 96 30 128 14Z';
  function bWings(g) { dot(g, 128, 128, 116, '#1c2f52', CREAM, 14); g.save(); g.translate(0, 28); for (const s of [1, -1]) wingFeathers(g, s, '#d4dce2', '#ffffff', '#8797a4'); g.restore();
    for (let i = 0; i < 3; i++) { g.save(); g.translate(128, 128); g.rotate(i * 2.0944); path(g, 'M0 0 C-17 -26 -14 -64 0 -78 C14 -64 17 -26 0 0Z', '#e9eef2', INK, 7); path(g, 'M-7 -62 C-5 -72 -2 -76 0 -78 C2 -76 5 -72 7 -62Z', '#e8bc3c'); g.restore(); } dot(g, 128, 128, 17, '#b9c4cc', INK, 7); dot(g, 124, 124, 5, '#fff'); }
  function bAnchor(g) { path(g, shield, '#17305c', CREAM, 22); path(g, 'M36 78 C80 92 176 92 220 78 L223 44 C190 46 160 40 128 26 C96 40 66 46 33 44Z', '#c8452f'); lineOf(g, [[35, 82], [80, 92], [128, 95], [176, 92], [221, 82]], CREAM, 7); anchorShape(g, 158, 0.84, '#f7f2e2'); }
  function bPetrel(g) { dot(g, 128, 128, 116, '#d9e6ea', '#1c2f3c', 14); g.save(); g.beginPath(); g.arc(128, 128, 108, 0, 7); g.clip(); path(g, 'M0 178 C40 150 66 190 104 172 C140 156 166 196 206 174 C226 164 240 168 260 176 L260 260 L0 260Z', '#2c7a90'); path(g, 'M0 206 C40 186 66 216 104 200 C140 188 166 222 206 204 C226 196 240 200 260 206 L260 260 L0 260Z', '#174f66'); g.restore();
    path(g, 'M128 108 C100 84 66 62 22 74 C52 82 82 104 104 136 C112 146 116 152 122 168 L128 184 L134 168 C140 152 144 146 152 136 C174 104 204 82 234 74 C190 62 156 84 128 108Z', '#1b222b'); path(g, 'M118 158 L128 188 L138 158 C132 152 124 152 118 158Z', '#ffffff'); dot(g, 128, 102, 17, '#1b222b'); path(g, 'M122 88 L128 68 L134 88Z', '#e8902c'); path(g, 'M50 78 C80 84 100 100 114 118 M206 78 C176 84 156 100 142 118', null, '#6e7f8c', 7); }
  function bCloud(g) { path(g, shield, '#35507a', CREAM, 22); path(g, 'M70 142 C44 142 38 108 64 100 C60 70 98 58 112 78 C128 48 178 56 178 92 C206 90 212 134 184 142Z', '#eef3f6', '#14202f', 9); path(g, 'M72 134 C60 130 60 116 72 112 C92 124 160 126 192 114 C198 126 192 134 182 134Z', '#b4c4d0'); path(g, 'M138 124 L96 178 L124 178 L108 226 L164 162 L134 162 L156 124Z', '#ffd23a', '#14202f', 9); }
  function bSerpent(g) { dot(g, 128, 128, 116, '#0f4a50', '#e8c874', 14); path(g, 'M46 176 C46 116 92 116 96 160 C98 196 136 196 138 156 C140 92 190 110 176 150', null, '#0a2a2c', 46); path(g, 'M46 176 C46 116 92 116 96 160 C98 196 136 196 138 156 C140 92 190 110 176 150', null, '#52c76e', 31); path(g, 'M48 168 C52 126 88 128 90 162 M144 148 C148 112 176 116 172 140', null, '#a8ec9c', 7);
    path(g, 'M150 96 C140 60 172 42 202 54 C226 62 226 88 204 92 L176 108Z', '#52c76e', '#0a2a2c', 9); path(g, 'M156 62 L136 38 L172 50Z', '#e8c874', '#0a2a2c', 7); dot(g, 194, 68, 8, '#fff', '#0a2a2c', 4); dot(g, 197, 68, 4, '#0a2a2c'); path(g, 'M62 118 L70 94 L84 118Z M116 178 L124 202 L104 196Z', '#e8c874', '#0a2a2c', 6); path(g, 'M212 90 l12 14 m-12 -14 l-2 18', null, '#e84a3c', 5); }
  function bTrident(g) { path(g, shield, '#5c1530', '#f0cc66', 22); const d = 'M128 222 L128 92 M84 92 C84 142 172 142 172 92'; path(g, d, null, '#2a0814', 32); path(g, d, null, '#f0cc66', 17); for (const [x, y] of [[84, 72], [128, 58], [172, 72]]) path(g, `M${x} ${y} L${x + 18} ${y + 34} L${x - 18} ${y + 34}Z`, '#ffe9a4', '#2a0814', 6); path(g, 'M92 192 L92 158 L110 174 L128 152 L146 174 L164 158 L164 192Z', '#ffe9a4', '#2a0814', 8); for (const [x, y] of [[92, 156], [128, 150], [164, 156]]) dot(g, x, y, 6, '#e8453c', '#2a0814', 4); }
  function bTriple(g) { path(g, shield, '#1d2c44', CREAM, 22); path(g, 'M56 52 L200 52 L200 92 L56 92Z', '#b8322c'); path(g, 'M92 52 L112 52 L112 92 L92 92Z M144 52 L164 52 L164 92 L144 92Z', '#f6efd9'); for (const [x, y] of [[80, 126], [176, 126], [128, 176]]) { lineOf(g, [[x, y - 36], [x, y]], '#f6efd9', 7); dot(g, x, y, 35, '#e0a92e', '#5a3c08', 8); dot(g, x, y, 25, '#ffd968'); path(g, starPts(x, y, 18, 8, 6, 0), '#b87f14'); } }
  function bLaurel(g) { dot(g, 128, 128, 116, '#123a63', '#e8c04a', 14); dot(g, 128, 128, 50, '#2f8fae', '#f3dc92', 7); path(g, 'M84 132 q11 -13 22 0 t22 0 t22 0 t22 0 M92 152 q9 -11 18 0 t18 0 t18 0 t18 0', null, '#e4f6f8', 7); path(g, starPts(128, 106, 18, 7, 4, 0), '#fff4c8');
    for (const s of [1, -1]) for (let i = 0; i < 8; i++) { const a = 1.35 - i * 0.36, x = 128 + s * Math.cos(a) * 80, y = 128 + Math.sin(a) * 80; g.save(); g.translate(x, y); g.scale(s, 1); g.rotate(a + 0.4); path(g, 'M0 22 C-15 8 -13 -12 0 -24 C13 -12 15 8 0 22Z', i % 2 ? '#f0cc5a' : '#d9ab34', '#0a2038', 4); g.restore(); } }

  // ================================================================ the screen
  const css = `
#locker{padding:0;display:block;overflow:hidden}
#lkStage{position:absolute;inset:0;touch-action:none;cursor:grab;outline-offset:-6px}#lkStage:active{cursor:grabbing}#lkStage:focus-visible{outline:2px solid var(--brass)}
#lkPanel{position:absolute;right:calc(20px + env(safe-area-inset-right,0px));top:calc(20px + env(safe-area-inset-top,0px));bottom:calc(20px + env(safe-area-inset-bottom,0px));width:min(430px,38vw);display:flex;flex-direction:column;padding:18px 18px 16px;overflow:hidden}
#lkPanel .hd{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:8px}#lkPanel h2{margin:0}#lkPanel .hd .btn{padding:6px 14px;font-size:16px}
#lkTabs{display:grid;grid-template-columns:repeat(4,auto);gap:2px;border-bottom:1px solid var(--line);margin-bottom:10px}
#lkTabs button{background:none;border:0;border-bottom:3px solid transparent;padding:7px 4px;min-height:40px;font-size:15px;font-weight:600;letter-spacing:.04em;color:var(--ink-dim);line-height:1.1}
#lkTabs button[aria-selected=true]{color:var(--brass);border-bottom-color:var(--brass)}#lkTabs button:hover{color:var(--ink)}#lkTabs button:focus-visible{outline-offset:-2px}
#lkList{flex:1 1 auto;min-height:70px;overflow:auto;display:grid;grid-template-columns:repeat(3,1fr);grid-auto-rows:max-content;gap:7px;padding:3px 6px 3px 3px;scrollbar-width:thin;scrollbar-color:rgba(228,224,210,.3) transparent}
#lkList .gh{grid-column:1/-1;font-size:13px;font-weight:600;letter-spacing:.2em;text-transform:uppercase;color:var(--brass);padding:6px 0 0}
.lk{position:relative;display:flex;flex-direction:column;gap:3px;text-align:left;background:rgba(228,224,210,.04);border:1px solid var(--line);padding:6px 7px 7px;min-width:0}
.lk:hover{border-color:var(--ink-dim)}.lk:focus-visible{outline-offset:1px}.lk[aria-pressed=true]{border-color:var(--brass);background:rgba(216,172,78,.12)}
.lk canvas{width:100%;aspect-ratio:4/3;object-fit:contain;display:block}.lk b{font-size:15px;font-weight:600;line-height:1.1;overflow-wrap:anywhere}.lk small{font-size:13px;line-height:1.15;color:var(--ink-dim)}
.lk .on{position:absolute;right:5px;top:5px;background:var(--brass);color:#16130b;font-size:12px;font-weight:700;padding:0 6px;letter-spacing:.04em}
#lkAct{flex:0 0 auto;border-top:1px solid var(--line);padding-top:10px;margin-top:10px}#lkAct>*+*{margin-top:7px}
#lkAct h3{font-size:20px;font-weight:600;letter-spacing:.04em;margin:0;line-height:1.1}#lkAct p{margin:0;font-size:16px;line-height:1.25;color:var(--ink-dim)}#lkAct p.how{color:var(--ink)}#lkAct a{color:var(--brass);font-size:16px}
#lkAct .row{float:right;margin:0 0 4px 12px}#lkAct .row+*{margin-top:0}#lkBar{clear:both}#lkAct .btn{min-height:42px;padding:7px 16px}#lkAct .two{display:grid;grid-template-columns:1fr 1fr;gap:8px}
#lkBar{height:5px;background:rgba(228,224,210,.18)}#lkBar i{display:block;height:100%;background:var(--brass)}
#lkKind{position:absolute;left:calc(20px + env(safe-area-inset-left,0px));bottom:calc(20px + env(safe-area-inset-bottom,0px));display:flex;gap:6px}#lkKind .btn{background:rgba(9,14,19,.66);padding:7px 14px;font-size:16px;min-height:42px}
#lkHint{position:absolute;left:calc(22px + env(safe-area-inset-left,0px));top:calc(20px + env(safe-area-inset-top,0px));margin:0;font-size:15px;color:var(--ink);text-shadow:0 1px 3px #000,0 0 8px rgba(0,0,0,.6);pointer-events:none}
@media (max-width:900px) and (orientation:landscape),(max-height:460px){#lkPanel{right:calc(8px + env(safe-area-inset-right,0px));top:calc(8px + env(safe-area-inset-top,0px));bottom:calc(8px + env(safe-area-inset-bottom,0px));width:48vw;padding:8px 10px}
  #lkPanel .hd{margin-bottom:0}#lkPanel h2{font-size:20px}#lkPanel .hd .btn{padding:3px 12px;min-height:36px}#lkTabs{margin-bottom:6px}#lkTabs button{font-size:14px;padding:4px 2px;min-height:36px}#lkList{grid-template-columns:repeat(4,1fr);gap:5px}.lk{padding:4px 5px}.lk b,.lk small{font-size:12px}
  #lkAct{margin-top:6px;padding-top:6px}#lkAct>*+*{margin-top:4px}#lkAct h3{font-size:16px}#lkAct p,#lkAct a{font-size:14px;line-height:1.15}#lkAct .btn{font-size:15px;padding:4px 12px;min-height:36px}#lkKind{left:calc(8px + env(safe-area-inset-left,0px));bottom:calc(8px + env(safe-area-inset-bottom,0px))}#lkKind .btn{padding:4px 10px;font-size:14px;min-height:38px}#lkHint{left:calc(12px + env(safe-area-inset-left,0px));top:calc(8px + env(safe-area-inset-top,0px));font-size:13px}}
@media (orientation:portrait){#lkPanel{left:0;right:0;top:auto;bottom:0;width:auto;height:56%;border-width:1px 0 0;padding:12px calc(14px + env(safe-area-inset-right,0px)) calc(12px + env(safe-area-inset-bottom,0px)) calc(14px + env(safe-area-inset-left,0px))}#lkKind{left:12px;bottom:calc(56% + 10px)}#lkKind .btn{padding:5px 12px;font-size:15px}#lkHint{left:14px}}`;
  const mk = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  let built = false, tab = 'camo', sel = null, step2 = null, busy = false, msg = '', cam = null, yaw = 0, tilt = 0, back = 'title', lastMood = null;
  function build() {
    if (built) return; built = true;
    const st = mk('style'); st.id = 'lkCss'; st.textContent = css; document.head.appendChild(st);
    const s = mk('div', 'screen'); s.id = 'locker'; s.hidden = true;
    s.innerHTML = '<div id="lkStage" tabindex="0" role="application" aria-label="Your aircraft. Drag, or use the arrow keys, to turn it."></div><p id="lkHint"></p><div id="lkKind" role="group" aria-label="Aircraft"><button class="btn" data-k="fighter">Kestrel</button><button class="btn" data-k="jet">Whistler jet</button></div>' +
      '<div class="panel" id="lkPanel"><div class="hd"><h2>Locker</h2><button class="btn" id="lkBack">Back</button></div><div id="lkTabs" role="tablist" aria-label="What to change"></div><div id="lkList" role="tabpanel"></div><div id="lkAct" aria-live="polite"></div></div>';
    $('settings').after(s); UI.screens.push('locker');
    for (const S of SLOTS) { const b = mk('button', '', S.name); b.setAttribute('role', 'tab'); b.dataset.t = S.id; b.onclick = () => { IW.audio.click(); pick(S.id); }; $('lkTabs').appendChild(b); }
    $('lkTabs').addEventListener('keydown', e => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d) return; e.preventDefault(); const i = (SLOTS.findIndex(x => x.id === tab) + d + SLOTS.length) % SLOTS.length; pick(SLOTS[i].id); $('lkTabs').children[i].focus(); });
    $('lkBack').onclick = () => { IW.audio.click(); close(); };
    s.querySelectorAll('[data-k]').forEach(b => { b.onclick = () => { IW.audio.click(); show(b.dataset.k); render(); }; });
    const g = $('lkStage'); let id = null, x = 0, y = 0;
    g.addEventListener('pointerdown', e => { id = e.pointerId; x = e.clientX; y = e.clientY; try { g.setPointerCapture(id); } catch (_) {} });
    g.addEventListener('pointermove', e => { if (e.pointerId !== id) return; yaw += (e.clientX - x) * 0.009; tilt = IW.clamp(tilt + (e.clientY - y) * 0.006, -0.9, 1.1); x = e.clientX; y = e.clientY; });
    const up = e => { if (e.pointerId === id) id = null; }; g.addEventListener('pointerup', up); g.addEventListener('pointercancel', up);
    g.addEventListener('keydown', e => { const k = { ArrowLeft: [-0.15, 0], ArrowRight: [0.15, 0], ArrowUp: [0, 0.1], ArrowDown: [0, -0.1] }[e.key]; if (!k) return; e.preventDefault(); yaw += k[0]; tilt = IW.clamp(tilt + k[1], -0.9, 1.1); });
  }
  // the button on the title, and the style of the line on the results
  const NOTECSS = '#lkNote{display:flex;align-items:center;gap:6px;border-left:3px solid var(--brass);padding:0 0 0 12px;margin:0 0 12px;font-size:16px;color:var(--ink-dim)}#lkNote span{flex:1 1 auto}#lkNote button{background:none;border:0;padding:6px 10px;min-height:36px;font-weight:600;color:var(--brass)}#lkNote button.x{color:var(--ink-dim)}';
  function button(show) {
    let b = $('mLocker'); if (!show) { if (b) b.remove(); return; } if (b) return;
    b = mk('button', 'mi', 'Locker'); b.id = 'mLocker'; if (!$('lkFit')) { const f = mk('style', '', NOTECSS + '@media (min-height:461px) and (max-height:860px){#title .col{gap:13px}#title .mi{padding-top:5px;padding-bottom:5px}}'); f.id = 'lkFit'; document.head.appendChild(f); }      // (one more line on the title: a laptop still shows them all)
    b.onclick = () => { IW.audio.click(); open('title'); };
    const s = document.querySelector('#title [data-go="settings"]'); s.parentNode.insertBefore(b, s);
  }
  function access() { const ok = IW.lockerOn(); if (!ok) { if (UI.cur === 'locker') close(); wear = {}; const n = $('lkNote'); if (n) n.remove(); } else if (!Object.keys(wear).length) wear = read(); button(ok); apply(); }

  // ---- opening and closing: the title's own scene, in morning light, with your aircraft in front of the camera
  function open(from, id) {
    if (!IW.lockerOn() || UI.cur === 'locker') return; build(); back = from === 'title' ? 'title' : 'campaign';
    if (IW.state() !== 'menu') IW.app.toMenu();
    tryOn = {}; sel = null; step2 = null; msg = ''; hideHero();
    W.setMood('morning', { clouds: { cover: 0.3 } }); show('fighter', true); UI.show('locker');
    pick(id && BY[id] ? BY[id].slot : 'camo', id); loadShop(); $('lkHint').textContent = IW.touch ? 'Drag to turn it' : 'Drag to turn it, or use the arrow keys';
    $('lkTabs').querySelector('[aria-selected=true]').focus({ preventScroll: true });
  }
  function close() {
    if (UI.cur !== 'locker') return; tryOn = {}; step2 = null; P.create('fighter'); P.model.root.visible = false; apply(); trail.clear();
    W.camera.fov = IW.TUNING.cam.fov; W.camera.updateProjectionMatrix(); W.setMood('sunset'); UI.show(back); const b = $('mLocker'); if (back === 'title' && b) b.focus({ preventScroll: true });
  }
  function show(kind) { P.create(kind); P.model.root.visible = true; if (P.model.reset) P.model.reset(); apply(); trail.clear(); if (built) $('locker').querySelectorAll('[data-k]').forEach(b => { b.classList.toggle('sel', b.dataset.k === P.kind); b.setAttribute('aria-pressed', b.dataset.k === P.kind); }); }
  IW.on('aircraft', () => apply());
  IW.on('escape', () => { if (UI.cur !== 'locker') return; if (step2) { step2 = null; renderAct(); focusAct(); } else close(); });

  /* how each part is looked at: at (the point on the aircraft to centre on), size (metres that must fit, across and up), turn
     (the aircraft's heading against the camera's, radians: 0 is from behind) and rise (the camera's height angle) */
  const VIEW = { camo: { at: [0, 0, 0], size: [11.4, 6.4], turn: 2.45, rise: 0.5 }, decal: { size: [5.4, 3.1], turn: 1.95, rise: 0.12 }, badge: { size: [8.6, 5.2], turn: 0.5, rise: 0.85 }, smoke: { at: [0, 0, -4.5], size: [13.5, 7.5], turn: 0.5, rise: 0.34 } };
  function pick(slot, id) {
    if (tab !== slot || !sel) { yaw = 0; tilt = 0; } tab = slot; step2 = null; msg = ''; tryOn = {}; const worn = wear[slot] && may(BY[wear[slot]]) ? wear[slot] : '';
    sel = id || worn || 'none'; if (id) tryOn[slot] = id; apply(); render(); const b = $('lkList').querySelector('[aria-pressed=true]'); if (b && b.scrollIntoView) b.scrollIntoView({ block: 'nearest' });
  }
  function stageView(dt) {      // called for every frame of the menu (js/main.js): true while the Locker holds the camera
    if (UI.cur !== 'locker') return hero(dt);
    const V = VIEW[tab], F = FIT[P.kind === 'jet' ? 'jet' : 'fighter'], root = P.model.root, c = W.camera, r = $('lkPanel').getBoundingClientRect(), up = innerHeight > innerWidth;
    const box = up ? { x: 0, y: 34, w: innerWidth, h: r.top - 84 } : { x: 0, y: 30, w: r.left, h: innerHeight - 60 };
    const at = tab === 'decal' ? [0, 0.2, (sel && BY[sel] && BY[sel].big ? F.big : F.art)[0]] : tab === 'badge' ? [0, 0, F.badge[1] - 0.2] : V.at;
    const want = { x: at[0], y: at[1], z: at[2], w: V.size[0], h: V.size[1], t: V.turn + yaw, r: V.rise + tilt };
    if (!cam) cam = want; else { const k = IW.S.motion ? 1 : 1 - Math.exp(-7 * dt); for (const q in want) cam[q] += (want[q] - cam[q]) * k; }
    c.fov = 34; c.updateProjectionMatrix();
    const ppm = Math.max(1, Math.min(box.w * 0.94 / cam.w, box.h * 0.94 / cam.h)), d = innerHeight / ppm / (2 * Math.tan(17 * IW.deg));
    // the sun is behind the camera's right shoulder, whichever way the aircraft is turned
    const az = Math.atan2(-W.sunDir.x, -W.sunDir.z) + 0.6, el = -IW.clamp(cam.r, -0.7, 1.45), f = new V3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)), R = new V3().crossVectors(f, new V3(0, 1, 0)).normalize(), Up = new V3().crossVectors(R, f);
    root.position.set(0, 640, 0); root.quaternion.setFromAxisAngle(new V3(0, 1, 0), az + cam.t); root.visible = true;
    const p = new V3(cam.x, cam.y, cam.z).applyQuaternion(root.quaternion).add(root.position);
    p.addScaledVector(R, -(box.x + box.w / 2 - innerWidth / 2) / ppm).addScaledVector(Up, (box.y + box.h / 2 - innerHeight / 2) / ppm).addScaledVector(f, -d);
    c.position.copy(p); c.up.set(0, 1, 0); c.lookAt(p.clone().add(f)); c.updateMatrixWorld();
    P.model.animate(dt, 0.8, { pitch: 0, roll: 0, yaw: 0, flaps: 0, gear: 0, canopy: 0 }); U.uMir.value = 1; trail.frame(dt, root.position, root.quaternion, true, 34);
    return true;
  }
  // the title: a dressed aircraft keeps the camera company on the right of the menu (the plain one is not shown, as before)
  let heroOn = false, heroT = 0;
  function hideHero() { if (heroOn) { heroOn = false; P.model.root.visible = false; trail.clear(); } }
  function hero(dt) {
    if (UI.cur !== 'title' || !Object.keys(on).length || innerWidth < innerHeight * 1.25) { hideHero(); return false; }
    IW.app.orbit(dt); heroOn = true; heroT += IW.S.motion ? 0 : dt; const c = W.camera, root = P.model.root, h = Math.tan(c.fov / 2 * IW.deg), asp = innerWidth / innerHeight, d = Math.max(19, 24 / Math.min(asp, 1.8));
    root.position.set(d * h * asp * 0.4, d * h * 0.12 + Math.sin(heroT * 0.7) * 0.25, -d).applyQuaternion(c.quaternion).add(c.position);
    root.quaternion.copy(c.quaternion).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0.26, -2.15 + Math.PI, 0.1 + Math.sin(heroT * 0.5) * 0.05, 'YXZ')));
    root.visible = true; U.uMir.value = 1; P.model.animate(dt, 0.8, { pitch: 0, roll: 0, yaw: 0, flaps: 0, gear: 0, canopy: 0 }); trail.frame(dt, root.position, root.quaternion, true, 60); return true;
  }

  // ---- the little pictures on the tiles: a camouflage is drawn by its own shader over the aircraft's outline from above
  const thumbs = {};
  function thumb(L, slot) {
    const id = L ? L.id : 'none:' + slot; if (thumbs[id]) return thumbs[id];
    const c = mk('canvas'); c.width = 168; c.height = 126; const g = c.getContext('2d'); thumbs[id] = c;
    if (slot === 'camo') {
      const w = 336, h = 252, R = W.renderer, rt = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false }), F = FIT.fighter;
      const V4 = THREE.Vector4, u = { uCam: { value: L ? L.n : 0 }, uC: { value: (L ? L.c : ['#4a5d6e', '#4a5d6e', '#b9c3c9', '#fff', '#fff']).map(linV) }, uCM: { value: new THREE.Vector2() }, uWing: { value: new V4().fromArray(F.wing) }, uMark: { value: new V4().fromArray(F.mark) } };
      const m = IW.R.pass('varying vec2 vUv;' + GLSL + `void main(){ vec3 p = vec3((0.5 - vUv.x) * 12.4, 0.5, (vUv.y - 0.5) * 10.3 - 0.35); float ax = abs(p.x), c = iwChord(p), t = clamp((ax - 0.55) / 4.75, 0.0, 1.0);
        float body = ax - 0.78 * sqrt(max(0.0, 1.0 - pow(abs(p.z / 4.75), 2.6))), wing = max(max(-c, c - mix(2.45, 1.15, t)), ax - 5.8 + 0.25 * step(c, 0.25)), tail = max(max(p.z + 3.85 + ax * 0.23, -5.1 - p.z + ax * 0.09), ax - 2.0);
        float d = min(body, min(wing, tail)); vec3 a, b; float me; iwCamo(p, vec3(0.0, 1.0, 0.0), 0.02, a, b, me); vec3 yel = vec3(0.694, 0.445, 0.042);
        if (ax > uMark.z || (p.z < uMark.x && p.z > uMark.y && ax < 0.9)) a = yel; if (p.z > 4.2) a = vec3(0.03);
        a *= 0.92 + 0.5 * me * (0.5 + 0.5 * sin(p.x * 1.4 + p.z * 0.8)); float glass = length(vec2(p.x / 0.36, (p.z - 0.3) / 0.95)); a = mix(a, vec3(0.02, 0.045, 0.07), smoothstep(1.05, 0.95, glass)); a *= 0.75 + 0.25 * smoothstep(0.0, 0.14, -d);
        gl_FragColor = vec4(pow(a, vec3(1.0 / 2.2)), smoothstep(0.03, -0.03, d)); }`, u, true);
      const px = new Uint8Array(w * h * 4); IW.R.blit(m, rt); R.readRenderTargetPixels(rt, 0, 0, w, h, px); R.setRenderTarget(null); rt.dispose(); m.dispose();
      const o = mk('canvas'); o.width = w; o.height = h; const q = o.getContext('2d'), im = q.createImageData(w, h); for (let y = 0; y < h; y++) im.data.set(px.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4); q.putImageData(im, 0, 0); g.drawImage(o, 0, 0, 168, 126);
    } else if (slot === 'smoke') {
      g.lineCap = 'round'; for (const [y0, y1] of [[34, 52], [92, 74]]) for (let i = 0; i < 90; i++) { const t = i / 90, x = 12 + t * 144, y = y0 + (y1 - y0) * t, k = L ? L.k : -1; g.globalAlpha = 0.25 + t * 0.75; let col = '#5b6670', w = 2, skip = !L && i % 8 > 3;
        if (L) { const m = k === 1 ? 1 - t : k === 5 ? 0.5 + 0.5 * Math.sin(i * 0.16) : 0.25; col = mix(L.c[0], L.c[1], m); w = 9 - t * 4; if (k === 2) { w = 2.5; if (i % 13 === 4) { g.fillStyle = '#fff'; g.save(); g.translate(x, y); g.fillRect(-8, -1.2, 16, 2.4); g.fillRect(-1.2, -8, 2.4, 16); g.restore(); } } if (k === 3) w = 2 + 9 * Math.abs(Math.sin(i * 0.17)); if (k === 4) { skip = i % 15 > 10; col = i % 30 < 15 ? L.c[0] : L.c[1]; } }
        if (!skip) { g.fillStyle = col; g.fillRect(x, y - w / 2, 2.2, w); } } g.globalAlpha = 1;
    } else if (L) g.drawImage(art(L, 256, false), 27, 6, 114, 114);
    else { g.strokeStyle = 'rgba(228,224,210,.4)'; g.lineWidth = 3; g.setLineDash([9, 7]); g.beginPath(); g.arc(84, 63, 40, 0, 7); g.stroke(); }
    return c;
  }
  function mix(a, b, t) { const h = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), A1 = h(a), B1 = h(b); return 'rgb(' + A1.map((v, i) => Math.round(v + (B1[i] - v) * t)).join(',') + ')'; }

  // ---- the list
  const tag = L => {
    if (L.earn) return earned(L) ? 'Earned' : IW.t('Earn it') + (total(L) > 1 ? ' · ' + L.earn.got() + '/' + total(L) : '');
    const it = item(L); if (!it) return shopP ? '…' : ''; return owned(L) ? 'Owned' : money(C().itemPrice(it));
  };
  function render() {
    if (!built) return; const S = SLOTS.find(s => s.id === tab), T = $('lkList'), y = T.scrollTop, had = T.contains(document.activeElement) && document.activeElement.dataset.id;
    for (const b of $('lkTabs').children) { const a = b.dataset.t === tab; b.setAttribute('aria-selected', a); b.tabIndex = a ? 0 : -1; }
    T.setAttribute('aria-label', S.name); T.textContent = ''; const worn = wear[tab] && may(BY[wear[tab]]) ? wear[tab] : 'none';
    const add = (L) => { const id = L ? L.id : 'none', b = mk('button', 'lk'); b.dataset.id = id; b.setAttribute('aria-pressed', id === sel); b.appendChild(thumb(L, tab)); b.appendChild(mk('b', '', L ? L.name : S.plain)); b.appendChild(mk('small', '', L ? tag(L) : 'Standard')); if (id === worn) b.appendChild(mk('span', 'on', 'Worn'));
      b.onclick = () => { IW.audio.click(); sel = id; step2 = null; msg = ''; tryOn = {}; tryOn[tab] = L ? id : ''; apply(); for (const x of T.querySelectorAll('.lk')) x.setAttribute('aria-pressed', x.dataset.id === sel); renderAct(); }; T.appendChild(b); };
    add(null); LOOKS.filter(L => L.slot === tab && !L.earn).forEach(add); T.appendChild(mk('div', 'gh', 'Earned by flying')); LOOKS.filter(L => L.slot === tab && L.earn).forEach(add);
    T.scrollTop = y; if (had) { const b = [...T.children].find(x => x.dataset.id === had); if (b) b.focus({ preventScroll: true }); }
    renderAct();
  }
  function focusAct() { const b = $('lkAct').querySelector('button,a'); if (b) b.focus({ preventScroll: true }); }
  function renderAct() {
    const B = $('lkAct'), S = SLOTS.find(s => s.id === tab), L = BY[sel]; B.textContent = ''; const p = (t, c) => B.appendChild(mk('p', c, t)), row = mk('div', 'row');
    const btn = (t, c, f, to) => { const b = mk('button', 'btn ' + (c || ''), t); b.onclick = () => { IW.audio.click(); f(); }; (to || row).appendChild(b); return b; };
    const worn = wear[tab] && may(BY[wear[tab]]) ? wear[tab] : '', it = L && !L.earn && item(L), price = it ? C().itemPrice(it) : 0;
    if (step2 && L && it) {      // the second step of buying: what, how much, what you have; two equal buttons
      B.appendChild(mk('h3', '', IW.t('Buy {look}?', { look: IW.t(L.name) }))); p(IW.t('Price: {price}. You have {n}.', { price: money(price), n: money() }), 'how'); if (msg) p(msg, 'how');
      const two = mk('div', 'two'), t0 = performance.now(); btn('Cancel', '', () => { if (busy) return; step2 = null; msg = ''; renderAct(); focusAct(); }, two).id = 'lkNo';
      const y = btn('Buy', '', () => { if (!busy && performance.now() - t0 > 450) buy(L); }, two); y.id = 'lkYes'; y.disabled = busy; B.appendChild(two); return;
    }
    B.appendChild(row); B.appendChild(mk('h3', '', L ? L.name : S.plain)); p(L ? IW.t(L.say) + (S.seen ? ' ' + IW.t(S.seen) : '') : S.say);
    if (L && L.earn) { const n = total(L), g = Math.min(n, L.earn.got()); p(IW.t('How to earn it: {how}', { how: IW.t(L.earn.how) }) + (g >= n ? ' ' + IW.t('Done.') : n > 1 ? ' ' + IW.t('{n} of {m}', { n: g, m: n }) + '.' : ''), 'how'); if (n > 1 && g < n) { const b = mk('div'); b.id = 'lkBar'; const i = mk('i'); i.style.width = g / n * 100 + '%'; b.appendChild(i); b.setAttribute('role', 'img'); b.setAttribute('aria-label', IW.t('{n} of {m}', { n: g, m: n })); B.appendChild(b); } }
    if (it && !owned(L)) p(shopOpen() ? 'You are trying it on. It is yours to fly once you own it.' : IW.t('{price}. Not on sale yet.', { price: money(price) }), 'how');
    if (msg) p(msg, 'how');
    if (!L) { if (worn) btn('Wear', 'cta', () => put('')); } else if (worn === L.id) btn(IW.t('Take off{x}', { x: '' }), '', () => put(''));   /* (its own Spanish: the order 'Take off' is another verb) */ else if (may(L)) btn('Wear', 'cta', () => put(L.id));
    else if (it && shopOpen()) {
      const w = WL(), free = w.unlimited && w.unlimited();
      if (!free && w.balance() < price) { p(IW.t('You have {n}.', { n: money() })); const a = mk('a', '', 'Open the shop'); a.href = SHOP; B.appendChild(a); } else btn(IW.t('Buy · {price}', { price: money(price) }), 'cta', () => { step2 = L.id; msg = ''; renderAct(); $('lkNo').focus({ preventScroll: true }); });
    }
    if (!row.children.length) row.remove();
  }
  function put(id) { if (id && !(BY[id] && may(BY[id]))) return false; if (id) wear[BY[id].slot] = id; else delete wear[tab]; store(); tryOn = {}; sel = id || 'none'; msg = ''; apply(); render(); if (UI.cur === 'locker') focusAct(); return true; }
  function buy(L) {
    busy = true; msg = 'Buying…'; renderAct();
    Promise.resolve(C().buy('item:' + L.id)).catch(() => ({ ok: false })).then(r => {
      busy = false; step2 = null; if (r && r.ok) { tab = L.slot; put(L.id); msg = 'It is yours, and you are wearing it.'; renderAct(); return; }
      msg = r && r.message || (r && r.reason === 'funds' ? 'You do not have enough emeralds for it.' : r && r.reason === 'signin' ? 'Sign in on the shop page to buy it.' : 'That did not go through. Nothing was spent.'); renderAct();
    });
  }
  for (const e of ['backroom:wallet', 'backroom:prices', 'backroom:cosmetics']) document.addEventListener(e, () => { if (!shopKnown) return; apply(); if (UI.cur === 'locker' && !busy) render(); });
  addEventListener('storage', e => { if (e.key === KEY) { wear = IW.lockerOn() ? read() : {}; apply(); if (UI.cur === 'locker') render(); } });

  // ================================================================ after a mission: one quiet line on the results, at most once a session
  let before = null; const got = () => new Set(LOOKS.filter(earned).map(L => L.id));
  const snap = () => { before = { looks: got(), school: DONE('school') }; }; snap();
  IW.on('screen', s => {
    const old = $('lkNote'); if (old) old.remove();
    if (s === 'loading') snap(); if (s !== 'results' || !before || !IW.lockerOn()) return;
    if (IW.mission.def && IW.mission.def.id === 'school' && !before.school) return;
    try { if (sessionStorage.getItem(NOTE) === '1') return; sessionStorage.setItem(NOTE, '1'); } catch (e) {}
    const L = LOOKS.find(l => l.earn && earned(l) && !before.looks.has(l.id)), n = mk('div'); n.id = 'lkNote'; const S = L && SLOTS.find(x => x.id === L.slot);
    n.appendChild(mk('span', '', L ? IW.t('Earned for your Locker: {look}, {kind}.', { look: IW.t(L.name), kind: IW.t(S.one) }) : 'Paint and nose art for your aircraft are in the Locker.'));
    const a = mk('button', '', L ? 'See it' : 'Open'); a.onclick = () => { IW.audio.click(); open('results', L && L.id); }; const x = mk('button', 'x', 'Dismiss'); x.onclick = () => n.remove(); n.append(a, x);
    const row = $('rNext').parentNode; row.parentNode.insertBefore(n, row);
  });

  IW.locker = { LOOKS, SLOTS, access, frame, stage: stageView, open, close, apply, trail,
    // for tests: what is drawn, what is worn, and the pieces behind them
    get on() { const o = {}; for (const s in on) o[s] = on[s].id; return o; }, get wear() { return Object.assign({}, wear); }, wearNow: put, tryOn(id, slot) { tryOn = {}; if (id) tryOn[BY[id].slot] = id; else if (slot) tryOn[slot] = ''; apply(); }, earned: id => earned(BY[id]), may: id => may(BY[id]), clean, loadShop, FIT, U, get cam() { return cam; }, settle() { cam = null; }, get shopOpen() { return shopOpen(); } };
})();
