/*
 * Long Hunt: the rifle in your hands. LH.makeRifle(THREE, MK, renderer) -> R, a little scene of its own that the game
 * draws over the world with a cleared depth buffer, so the barrel never pokes into the hide. The bore lies along -z at
 * y = 0 and the scope's line of sight at y = SIGHT. R.dress(kit) rebuilds it for the workshop parts the player has
 * bought (longer barrel, muffler, bigger scope, magazine, stock), and R.update(dt, s) moves it: s.aim 0..1 brings the
 * scope up to the eye, s.bolt 0..1 works the bolt, s.load 0..1 the magazine, s.kick is the recoil still left.
 * Looks (../locker.js): R.wear = { id, col: { steel, blued, ... over TONES }, glass, after(parts) } or null, read by dress().
 * With one set, the scope and the sleeves are meshes of their own and after() may put its own materials on the parts.
 */
(function () {
'use strict';
window.LH = window.LH || {};
LH.makeRifle = function (T, MK, renderer) {
const PI = Math.PI, { clamp, lerp, smooth, mix } = MK, SIGHT = .056;
const scene = new T.Scene(), cam = new T.PerspectiveCamera(52, 1, .012, 6), g = new T.Group(), body = new T.Group(), bolt = new T.Group(), right = new T.Group(), left = new T.Group(), mag = new T.Group(), sun = new T.DirectionalLight(0xffffff, 1), hem = new T.HemisphereLight(0xffffff, 0x444444, .6);
scene.add(cam, g, sun, sun.target, hem); g.add(body, bolt, right, left, mag);
const metal = MK.mat({ env: 1.25 }), woodM = MK.mat({ env: .8, more: { map: LH.texGrain() } }), glass = new T.MeshStandardMaterial({ color: 0x1b1430, roughness: .06, metalness: .85, envMapIntensity: 1.6 });
const TONES = { steel: '#23262b', blued: '#1b1f27', bright: '#9aa0a8', rub: '#17181a', plate: '#17181a', tube: '#1a1c1f', ring: '#23262b', screw: '#9aa0a8', muff: '#1e2022', muff2: '#2c2f33', glove: '#4a3a2a', glove2: '#2c2119', cuff: '#2f3527', arm: '#5b6144', arm2: '#33382a' }; let c$ = TONES;
const P = (q, c, r, m) => MK.paint(q, c, { r: r == null ? .42 : r, m: m == null ? .85 : m });
// a pipe lying along the bore: profile [[radius, z], ...] from front to back
const pipe = (prof, seg) => MK.at(MK.turn(prof.map((p) => [p[0], p[1]]), seg || 22), 0, 0, 0, PI / 2, 0, 0);
const grainUV = (q) => { const p = q.attributes.position.array, uv = new Float32Array(p.length / 3 * 2); for (let i = 0, j = 0; i < p.length; i += 3, j += 2) { uv[j] = p[i + 2] * 1.1 + p[i + 1] * .25; uv[j + 1] = p[i + 1] * 3.4 + p[i] * 2.2 + .3; } q.setAttribute('uv', new T.BufferAttribute(uv, 2)); return q; };
let look = '', len = 0;

// gloves: a palm and tubes for fingers curled round a stock of half width w and half height h whose middle is at (0, y, z)
function curl(w, h, y, z, a0, a1, r, tz) { const p = []; for (let i = 0; i <= 5; i++) { const a = lerp(a0, a1, i / 5); p.push([Math.cos(a) * (w + r * .85), y + Math.sin(a) * (h + r * .85), z + (tz || 0) * i / 5]); } return MK.paint(MK.tube(p, [r * 1.06, r, r * .98, r * .86, r * .6], 9), (x, yy, zz) => mix(c$.glove, c$.glove2, .5 + .5 * Math.sin((x + yy) * 260) * .5), { r: .82 }); }
function arm(a, b, r0, r1) { const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - .012, (a[2] + b[2]) / 2], n = MK.noise(5); return MK.paint(MK.tube([a, [lerp(a[0], b[0], .12), lerp(a[1], b[1], .12), lerp(a[2], b[2], .12)], m, b], [r0, r0 * 1.05, r1 * .95, r1], 16, { sub: 6 }), (x, y, z) => mix(c$.arm, c$.arm2, .5 + .7 * n(x * 26, y * 26, z * 26)), { r: .95 }); }

function dress(k) {
  const V = R.wear, id = [k.barrel, k.muffler, k.scope, k.mag, k.stock, V ? V.id : ''].join(); if (id === look) return; look = id; c$ = V ? Object.assign({}, TONES, V.col) : TONES;
  for (const q of [body, bolt, right, left, mag]) { q.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); q.clear(); }
  const L = [], W = [], C = V ? [] : L, sleeve = [], woods = [['#6d4424', '#3a2210'], ['#7d3f1e', '#3f1c0c'], ['#5c5348', '#2c2822'], ['#3f4436', '#23261e']][k.stock || 0], bl = .66 + (k.barrel || 0) * .045; len = bl;
  // stock: rings from the butt to the fore-end tip
  const S = [{ z: .4, y: -.088, w: .019, f: .058, b: .066, n: 2.6 }, { z: .36, y: -.082, w: .021, f: .056, b: .058, n: 2.5 }, { z: .22, y: -.056, w: .0215, f: .046, b: .038, n: 2.3 }, { z: .13, y: -.046, w: .0195, f: .031, b: .026, n: 2.1 }, { z: .075, y: -.036, w: .0185, f: .023, b: .026, n: 2.1 }, { z: .035, y: -.027, w: .021, f: .021, b: .025, n: 2.4 }, { z: 0, y: -.019, w: .024, f: .017, b: .026, n: 3 }, { z: -.12, y: -.018, w: .025, f: .016, b: .027, n: 3 }, { z: -.24, y: -.018, w: .0245, f: .016, b: .024, n: 2.8 }, { z: -.4, y: -.018, w: .0215, f: .0155, b: .02, n: 2.6 }, { z: -.5, y: -.017, w: .0185, f: .0135, b: .016, n: 2.4 }, { z: -.525, y: -.016, w: .0145, f: .011, b: .012, n: 2.2 }], n = MK.noise(9);
  W.push(grainUV(MK.paint(MK.loft(S, { axis: 'z', seg: 26, sub: 4 }), (x, y, z) => { const chk = (z < .115 && z > .045 && y < -.02) || (z < -.27 && z > -.42 && y < -.012 && y > -.034), c = mix(woods[0], woods[1], clamp(.38 + .7 * n(x * 9, y * 26, z * 5), 0, 1)); return z > .392 ? '#1b1614' : chk ? mix(c, '#120b06', .38) : z < -.488 ? '#1a1310' : c; }, { r: .34 })));
  // receiver, barrel, muzzle
  L.push(P(pipe([[0, .055], [.0125, .055], [.0165, .048], [.0168, -.03]]), c$.blued), P(pipe([[.0168, -.125], [.0172, -.2], [.0155, -.212], [.0128, -.24], [.0105, -.34], [.0088, -bl + .02], [.0088, -bl], [.0045, -bl], [.0036, -bl + .03]], 24), c$.blued, .34), P(MK.at(MK.loft([{ z: -.03, y: -.004, w: .0168, f: .001, b: .013, n: 2 }, { z: -.125, y: -.004, w: .0168, f: .001, b: .013, n: 2 }], { axis: 'z', seg: 18, cap: 'flat' }), 0, 0, 0), c$.blued), P(MK.at(MK.box(.0045, .02, .096, .001), -.0145, .004, -.0775), c$.blued));
  if (k.muffler) { const r = .0165 + k.muffler * .0016, l = .1 + k.muffler * .035, z = -bl; L.push(P(pipe([[.0095, z + .035], [r * .8, z + .03], [r, z + .02], [r, z - l + .006], [r * .82, z - l], [.005, z - l], [.0045, z - l + .02]], 26), c$.muff, .55, .6)); for (let i = 0; i < 4; i++) L.push(P(pipe([[r, z + .006 - i * .006], [r + .0009, z + .0045 - i * .006], [r, z + .003 - i * .006]], 24), c$.muff2, .5)); len += l; }
  else L.push(P(pipe([[.0088, -bl + .03], [.0104, -bl + .026], [.0104, -bl + .002], [.0092, -bl]], 22), c$.steel, .3));
  // trigger, guard, floor plate
  L.push(P(MK.tube([[0, -.044, .03], [0, -.062, .022], [0, -.07, -.002], [0, -.065, -.028], [0, -.045, -.036]], .0026, 7, { sub: 5 }), c$.blued), P(MK.tube([[0, -.04, .004], [0, -.05, .001], [0, -.06, -.006]], [.0028, .0022, .0018], 7), c$.bright, .3), P(MK.at(MK.box(.022, .005, .13, .002), 0, -.0455, -.1), c$.blued));
  // scope: rings, tube, bells, turrets
  const s = k.scope || 0, ob = .0225 + s * .0032, oc = .0205, y = SIGHT, tube = c$.tube, q = (p, sg) => MK.at(pipe(p, sg || 26), 0, y, 0);
  C.push(P(q([[ob * .93, -.318 - s * .01], [ob, -.316 - s * .01], [ob, -.262 - s * .006], [ob * .9, -.245], [.0132, -.208], [.0127, -.2], [.0127, .0], [.0135, .002], [oc * .92, .018], [oc, .026], [oc, .072], [oc * .92, .078], [oc * .84, .078], [oc * .8, .06]]), tube, .5, .55));
  C.push(P(q([[oc, .062], [oc + .0012, .06], [oc + .0012, .05], [oc, .048]]), c$.rub, .8, .1), P(q([[.0127, -.012], [.0152, -.014], [.0152, -.03], [.0127, -.032]]), c$.rub, .7, .2)); for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2; C.push(P(MK.at(MK.box(.002, .0016, .013, .0005), Math.cos(a) * .0154, y + Math.sin(a) * .0154, -.022, 0, 0, a + PI / 2), c$.rub, .7, .2)); }
  const knob = (r, h) => MK.turn([[0, h], [r * .92, h], [r, h - .001], [r, .004], [r * .8, .003], [r * .8, 0]], 18); C.push(P(MK.at(knob(.0088, .017), 0, y + .012, -.115), tube, .45, .6), P(MK.at(knob(.0088, .016), .012, y, -.115, 0, 0, -PI / 2), tube, .45, .6)); if (s > 1) C.push(P(MK.at(knob(.0098, .014), -.012, y, -.115, 0, 0, PI / 2), tube, .45, .6));
  for (const z of [-.055, -.172]) { C.push(P(q([[.0127, z + .0085], [.0163, z + .008], [.0163, z - .008], [.0127, z - .0085]]), c$.ring, .4), P(MK.at(MK.box(.02, .03, .015, .002), 0, .029, z), c$.ring, .4)); for (const sd of [1, -1]) C.push(P(MK.at(MK.turn([[0, .003], [.0022, .003], [.0025, .001], [.0025, 0]], 8), sd * .0158, y, z, 0, 0, -sd * PI / 2), c$.screw, .35)); }
  // sling swivels
  L.push(P(MK.tube([[-.007, -.036, -.44], [-.008, -.047, -.44], [.008, -.047, -.44], [.007, -.036, -.44]], .0013, 6), c$.bright, .35));
  const stock = new T.Mesh(MK.join(W), woodM), scope = V ? new T.Mesh(MK.join(C), metal) : null; body.add(new T.Mesh(MK.join(L), metal), stock); if (scope) body.add(scope);
  const lf = new T.Mesh(new T.CircleGeometry(ob * .92, 28), (V && V.glass) || glass), lb = new T.Mesh(new T.CircleGeometry(oc * .82, 28), glass); lf.position.set(0, y, -.312 - s * .01); lf.rotation.y = PI; lb.position.set(0, y, .062); body.add(lf, lb);
  // bolt, turning about its own axis
  bolt.add(new T.Mesh(MK.join([P(pipe([[0, .083], [.0085, .083], [.0112, .076], [.0112, .058], [.0088, .056], [.0088, -.12]], 18), c$.bright, .24, .95), P(MK.tube([[.008, -.002, .046], [.024, -.012, .047], [.04, -.027, .05], [.047, -.036, .052]], [.0052, .0044, .004, .004], 10, { sub: 4 }), c$.bright, .24, .95), P(MK.at(MK.ball(.0098, .0098, .0105, 14), .0505, -.0405, .053), c$.bright, .22, .95)]), metal));
  const ms = .032 + (k.mag || 0) * .014; mag.add(new T.Mesh(MK.join([P(MK.at(MK.box(.019, ms, .078, .003), 0, -.045 - ms / 2, -.1), c$.steel, .5), P(MK.at(MK.box(.021, .006, .082, .002), 0, -.045 - ms, -.1), c$.plate, .7, .2)]), metal));
  // hands
  const sleeved = (q, o) => { if (!V) return q; const m = new T.Mesh(q, metal); sleeve.push(m); o.add(m); return null; };
  const H1 = [], H2 = []; for (let i = 0; i < 4; i++) H1.push(curl(.0225, .023, -.02, -.395 + i * .0205 - .03, -PI * .62, .28 - i * .05, .0098, -.004 + i * .002)); // left fingers, under and up the far side
  H1.push(MK.paint(MK.at(MK.ball(.03, .017, .044, 16), -.004, -.053, -.388, .1, .1, .14), c$.glove, { r: .82 }), curl(.0225, .023, -.02, -.37, -PI * .72, -PI * 1.02, .0118, -.045), sleeved(arm([-.012, -.066, -.345], [-.21, -.33, .12], .032, .062), left), MK.paint(MK.tube([[-.007, -.06, -.365], [-.016, -.071, -.335], [-.026, -.083, -.31]], [.028, .036, .037], 16, { sub: 3 }), c$.cuff, { r: .9 })); left.add(new T.Mesh(MK.join(H1.filter(Boolean)), metal));
  for (let i = 0; i < 3; i++) H2.push(curl(.0185, .0245, -.038, .056 + i * .0205, .25, -PI * .9, .0098, .004)); // right hand: three fingers round the grip, one along the trigger, thumb over the top
  H2.push(MK.paint(MK.tube([[.03, -.042, .042], [.032, -.048, .012], [.022, -.053, -.006], [.006, -.056, -.006]], [.0102, .0098, .009, .0066], 9), c$.glove, { r: .82 }), MK.paint(MK.at(MK.ball(.018, .03, .046, 16), .031, -.034, .082, .22, -.12, .3), c$.glove, { r: .82 }), curl(.0185, .024, -.034, .078, .35, PI * .86, .0118, -.02), sleeved(arm([.043, -.05, .115], [.25, -.33, .42], .033, .064), right), MK.paint(MK.tube([[.036, -.044, .1], [.046, -.056, .13], [.058, -.07, .155]], [.028, .037, .038], 16, { sub: 3 }), c$.cuff, { r: .9 })); right.add(new T.Mesh(MK.join(H2.filter(Boolean)), metal));
  if (V) V.after({ T, R, body, left, right, bolt, stock, scope, sleeve, metal, len, bl, ob, oc, k });
}

// ---------- flash, smoke and the spent case ----------
const pic = (d) => { const c = document.createElement('canvas'); c.width = c.height = 128; d(c.getContext('2d')); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t; };
const flashT = pic((x) => { const q = x.createRadialGradient(64, 64, 2, 64, 64, 62); q.addColorStop(0, 'rgba(255,250,235,1)'); q.addColorStop(.14, 'rgba(255,222,150,.9)'); q.addColorStop(.34, 'rgba(255,150,60,.4)'); q.addColorStop(.7, 'rgba(255,100,20,.08)'); q.addColorStop(1, 'rgba(255,90,10,0)'); x.fillStyle = q; x.fillRect(0, 0, 128, 128); x.filter = 'blur(2px)'; x.beginPath(); for (let i = 0; i < 18; i++) { const a = i / 18 * PI * 2 + Math.sin(i * 5) * .1, r = i % 2 ? 12 : 34 + (i * 7 % 5) * 6; x.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); } x.fill(); });
const puffT = pic((x) => { for (let i = 0; i < 26; i++) { const a = i * 2.4, r = Math.sqrt(i) * 7, q = x.createRadialGradient(64 + Math.cos(a) * r, 64 + Math.sin(a) * r, 1, 64 + Math.cos(a) * r, 64 + Math.sin(a) * r, 24); q.addColorStop(0, 'rgba(235,235,235,.16)'); q.addColorStop(1, 'rgba(235,235,235,0)'); x.fillStyle = q; x.fillRect(0, 0, 128, 128); } });
const flash = new T.Sprite(new T.SpriteMaterial({ map: flashT, blending: T.AdditiveBlending, transparent: true, depthWrite: false })), puffs = [0, 1, 2, 3].map(() => new T.Sprite(new T.SpriteMaterial({ map: puffT, transparent: true, depthWrite: false, opacity: 0 }))), brass = new T.Mesh(P(MK.turn([[0, 0], [.0052, 0], [.0052, .034], [.0036, .038], [.0036, .046]], 12), '#c79a4a', .28, 1), metal), bv = new T.Vector3(); let ft = 0, pt = 9, bt = 9;
flash.visible = false; brass.visible = false; g.add(flash); puffs.forEach((p) => g.add(p)); scene.add(brass);

const R = { scene, cam, g, dress, SIGHT, puffT, wear: null, parts: { body, bolt, left, right, mag },
  light(W) { sun.color.copy(W.sun.color); sun.intensity = W.sun.intensity * .8; sun.position.copy(W.lightDir); this.sunW = W.lightDir.clone(); hem.color.setRGB(...MK.rgb(W.T.amb[0])); hem.groundColor.setRGB(...MK.rgb(W.T.amb[1])); hem.intensity = W.T.amb[2] * 1.15; scene.environment = W.env; },
  fire(muffled) { ft = muffled ? .02 : .05; pt = 0; flash.scale.setScalar(muffled ? .06 : .2 + Math.random() * .06); flash.material.rotation = Math.random() * 6; },
  eject() { bt = 0; brass.visible = true; brass.position.copy(g.localToWorld(bv.set(.018, .01, -.02))); bv.set(.7 + Math.random() * .3, .75, .22); },
  update(dt, s) {
    const a = smooth(0, 1, s.aim), t = s.t, b = s.bolt, L = s.load, kick = s.kick;
    const br = Math.sin(t * 1.3) * .0016 * (1 - a);
    g.position.set(lerp(.112, 0, a) + s.dx * .35 * (1 - a), lerp(-.15, -SIGHT, a) + br - Math.abs(s.dy) * .1 * (1 - a) + s.lower * -.22, lerp(-.265, -.165, a) + kick * .06); g.rotation.set(kick * .11 - s.lower * .5 + (L > 0 ? Math.sin(L * PI) * .22 : 0) * (1 - a * .5), lerp(.07, 0, a) - s.dx * .8 * (1 - a), -s.dx * .6 + (L > 0 ? Math.sin(L * PI) * -.35 : 0) + (b > 0 && b < 1 ? Math.sin(b * PI) * -.09 : 0));
    const up = smooth(.06, .24, b) - smooth(.78, .94, b), back = smooth(.24, .46, b) - smooth(.54, .78, b), reach = smooth(0, .07, b) - smooth(.93, 1, b); bolt.rotation.z = up * 1.05; bolt.position.z = back * .082; right.position.set(reach * .02 + up * .012, reach * .012 + up * .034, reach * -.03 + back * .082); right.rotation.z = up * .25;
    mag.position.y = -.16 * (L > 0 ? smooth(.1, .32, L) - smooth(.52, .76, L) : 0); left.position.set(0, mag.position.y * .75, L > 0 ? .25 * (smooth(.04, .16, L) - smooth(.8, .97, L)) : 0);
    if (ft > 0) { ft -= dt; flash.visible = ft > 0; flash.position.set(0, 0, -len - .04); } else flash.visible = false;
    if (pt < 1.6) { pt += dt; puffs.forEach((p, i) => { const u = pt / (.8 + i * .22), q = clamp(u, 0, 1); p.position.set((i - 1.5) * .02 * u + s.wx * u * .12, .02 * u + i * .008, -len - .08 - i * .06 * (1 + u)); p.scale.setScalar(.08 + u * .3); p.material.opacity = .5 * (1 - q) * (1 - q); p.visible = q < 1; }); }
    if (bt < 1) { bt += dt; bv.y -= 5.5 * dt; brass.position.addScaledVector(bv, dt); brass.rotation.x += dt * 21; brass.rotation.z += dt * 13; if (bt >= 1) brass.visible = false; }
  },
  // the sun stays where it is in the world while the rifle turns with the view
  aimLight(yaw, pitch) { if (this.sunW) sun.position.copy(this.sunW).applyAxisAngle(R.Y, yaw).applyAxisAngle(R.X, -pitch).multiplyScalar(3); }
};
R.Y = new T.Vector3(0, 1, 0); R.X = new T.Vector3(1, 0, 0); return R;
};
})();
