/* Backrooms Escape: the things you find and carry. The lost tapes (video cassettes, their reels lit from inside), almond
   water, the steel fire door with its EXIT sign, the flashlight in your hand, and the dust in the air. Everything is made
   of BE.Kit parts in the shared light (rooms.js); the hand is grown with BE.flesh (entity.js). index.html puts them in the
   level, moves them and decides when they light up; nothing here knows the rules of the game.
   BE.tape(i), BE.bottle() -> Group; BE.exitDoor() -> { group, open(yes) }; BE.held() -> { group, grow(ms), lit(0..1) };
   BE.motes(n) -> Points. BE.PULSE.value lights the tapes. */
(function () {
'use strict';
const T = window.THREE, BE = window.BE, { limb, lump, ready } = BE.flesh, mix = (a, b, t) => a + (b - a) * t, step = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const INK = 0x16140f, STEEL = 0x8f938c, TAPE_GLOW = 0x9fe6ff;
BE.PULSE = { value: 1 };
const cast = (m) => { m.layers.enable(1); return m; };  // layer 1 throws the flashlight's shadows

// ---------- printed things: one sheet of labels ----------
const SW = 1024, SH = 512, sheet = document.createElement('canvas'); sheet.width = SW; sheet.height = SH;
const AT = { water: [0, 256, 512, 200], push: [520, 256, 300, 64], alarm: [520, 330, 300, 150] };
const HAND = '"Segoe Print","Bradley Hand","Marker Felt","Comic Sans MS",cursive';
{
  const g = sheet.getContext('2d'), r = BE.rng(3); g.textBaseline = 'middle';
  const LINES = [['HOME VIDEO', 'summer'], ['DO NOT', 'REWIND'], ['LEVEL 0', '3:14 am'], ['it heard', 'me'], ['LAST ONE', '...']];
  for (let i = 0; i < 5; i++) {                         // a paper label with a pale blue stripe, written on by hand
    const x = i * 204; AT['tape' + i] = [x, 0, 200, 210]; g.save(); g.beginPath(); g.rect(x, 0, 200, 210); g.clip();
    g.fillStyle = '#e9e0c6'; g.fillRect(x, 0, 200, 210); g.fillStyle = '#7fd4f0'; g.fillRect(x, 14, 200, 26); g.fillStyle = '#4fa9c9'; g.fillRect(x, 44, 200, 5);
    g.fillStyle = '#1d3a48'; g.font = '700 19px Oswald, Impact, sans-serif'; g.fillText('T-120', x + 12, 28); g.textAlign = 'right'; g.fillText('VHS ' + (i + 1), x + 188, 28); g.textAlign = 'left';
    g.fillStyle = 'rgba(60,50,30,.35)'; for (let k = 0; k < 3; k++) g.fillRect(x + 12, 100 + k * 40, 176, 2);
    g.fillStyle = '#1c1a22'; for (let k = 0; k < 2; k++) { g.save(); g.translate(x + 14, 82 + k * 41); g.rotate((r() - 0.5) * 0.09); let s = 34; do g.font = '700 ' + s-- + 'px ' + HAND; while (g.measureText(LINES[i][k]).width > 170); g.fillText(LINES[i][k], 0, 0); g.restore(); }
    for (let k = 0; k < 9; k++) { g.fillStyle = 'rgba(110,80,30,' + (0.05 + r() * 0.12) + ')'; g.beginPath(); g.arc(x + r() * 200, r() * 210, 6 + r() * 30, 0, 7); g.fill(); }
    g.restore();
  }
  { const [x, y, w, h] = AT.water; g.fillStyle = '#d9cfb4'; g.fillRect(x, y, w, h); g.fillStyle = '#b9824a'; g.fillRect(x, y, w, 14); g.fillRect(x, y + h - 14, w, 14);
    for (const k of [0, 1, 2]) { g.save(); g.translate(x + (k + 0.5) * w / 3, y + 58); g.fillStyle = '#a9713a'; for (const s of [-1, 1]) { g.save(); g.translate(s * 20, 0); g.rotate(s * 0.5); g.beginPath(); g.moveTo(0, -30); g.bezierCurveTo(24, -10, 20, 24, 0, 28); g.bezierCurveTo(-20, 24, -24, -10, 0, -30); g.fill(); g.strokeStyle = '#7d4d22'; g.lineWidth = 2; for (const q of [-6, 0, 6]) { g.beginPath(); g.moveTo(q * 0.4, -22); g.quadraticCurveTo(q * 1.6, 0, q, 20); g.stroke(); } g.restore(); }
      g.fillStyle = '#4d331c'; g.textAlign = 'center'; g.font = '700 36px Oswald, Impact, sans-serif'; g.fillText('ALMOND', 0, 56); g.font = '600 24px Oswald, Impact, sans-serif'; g.fillText('W A T E R', 0, 94); g.restore(); } }
  g.textAlign = 'center';
  { const [x, y, w, h] = AT.push; g.fillStyle = '#c9ccc4'; g.fillRect(x, y, w, h); g.fillStyle = '#2a2d2a'; g.font = '700 40px Oswald, Impact, sans-serif'; g.fillText('PUSH TO OPEN', x + w / 2, y + h / 2 + 3); }
  { const [x, y, w, h] = AT.alarm; g.fillStyle = '#d8d2bd'; g.fillRect(x, y, w, h); g.fillStyle = '#9c2f22'; g.fillRect(x + 6, y + 6, w - 12, 52); g.fillStyle = '#f1ead6'; g.font = '700 36px Oswald, Impact, sans-serif'; g.fillText('FIRE EXIT', x + w / 2, y + 34); g.fillStyle = '#3a352a'; g.font = '600 27px Oswald, Impact, sans-serif'; g.fillText('NO WAY BACK', x + w / 2, y + 84); g.fillText('ONCE IT SHUTS', x + w / 2, y + 120); }
}
const tPic = new T.CanvasTexture(sheet); tPic.anisotropy = 4;
const VP = 'attribute float aG;varying vec3 vP,vN;varying vec2 vU;varying float vG;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vN=mat3(modelMatrix)*normal;vU=uv;vG=aG;gl_Position=projectionMatrix*viewMatrix*w;}';
const mPic = BE.mat('varying vec3 vP,vN;varying vec2 vU;varying float vG;uniform sampler2D tPic;uniform float uGlow;void main(){vec3 c=texture2D(tPic,vU).rgb,d,s,v=normalize(uEye-vP);c*=c;lightAt(vP,normalize(vN),v,.55,d,s);gl_FragColor=vec4(show(c*d*corner(vP,normalize(vN))+s*.6+c*vG*uGlow,vP),1.);}', { vert: VP, u: { tPic: { value: tPic }, uGlow: BE.PULSE } });
// a printed face: g gets the piece `k` of the sheet and glows by `glow`
function printed(g, k, glow) {
  const [x, y, w, h] = AT[k], U = g.attributes.uv, n = U.count; for (let i = 0; i < n; i++) U.setXY(i, (x + 1.5 + U.getX(i) * (w - 3)) / SW, 1 - (y + 1.5 + (1 - U.getY(i)) * (h - 3)) / SH);
  g.setAttribute('aG', new T.Float32BufferAttribute(new Float32Array(n).fill(glow || 0), 1)); return new T.Mesh(g, mPic);
}

// ---------- the tapes ----------
let tapeGeo = null; const mTape = BE.plain({ d: { ROOM: 1 }, u: { uGlow: BE.PULSE } });
function tapeKit() {
  const k = new BE.Kit(), W = 0.3, D = 0.19, BL = 0x1b1a1d, M = [0.42, 0, 0];
  k.box(W, 0.024, D, { b: 0.004, at: [0, 0.013, 0], c: BL, m: M }); k.box(W - 0.006, 0.006, D - 0.006, { at: [0, 0.028, 0], c: 0x0c0c0e, m: M }); // two halves with a seam between them
  // the top half is a frame round two windows
  const top = 0.0425, t = 0.025, wx = 0.1, ww = 0.062, wz = 0.012, wd = 0.104;
  k.box(W, t, (D - wd) / 2 + wz, { b: 0.004, at: [0, top, -D / 2 + ((D - wd) / 2 + wz) / 2], c: BL, m: M }); k.box(W, t, (D - wd) / 2 - wz, { b: 0.004, at: [0, top, D / 2 - ((D - wd) / 2 - wz) / 2], c: BL, m: M });
  k.box(2 * wx - ww, t, wd + 0.004, { at: [0, top, wz], c: BL, m: M }); for (const s of [-1, 1]) k.box(W / 2 - wx - ww / 2, t, wd + 0.004, { at: [s * (wx + ww / 2 + (W / 2 - wx - ww / 2) / 2), top, wz], c: BL, m: M });
  for (const s of [-1, 1]) {
    const R = s < 0 ? 0.05 : 0.036, at = [s * (wx - 0.012), 0.031, wz]; k.turn([[0.0, 0.012], [R, 0.012], [R, 0]], 40, { at, c: 0x2c1a10, m: [0.25, 0, 0] }); // the wound tape
    k.turn([[0.021, 0], [0.021, 0.0155], [0.014, 0.0155], [0.014, 0.004]], 28, { at, c: TAPE_GLOW, m: [0.6, 0, 1.5] }); // the reel, lit from inside
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; k.box(0.0045, 0.010, 0.004, { at: [at[0] + Math.cos(a) * 0.0125, 0.040, at[2] + Math.sin(a) * 0.0125], r: [0, -a, 0], c: 0xe8f6ff, m: [0.5, 0, 0.9] }); }
    k.box(ww + 0.004, 0.0015, wd + 0.004, { at: [s * wx, 0.031, wz], c: 0x1b6f8c, m: [0.5, 0, 0.5] });
    for (const q of [-1, 1]) k.turn([[0, 0.002], [0.0042, 0.002], [0.0052, 0]], 10, { at: [s * (W / 2 - 0.012), 0.055, q * (D / 2 - 0.012)], c: 0x77756e, m: [0.3, 0.8, 0] }); // screws
  }
  // the hinged flap along the front edge, grip ribs along the sides
  k.box(W - 0.02, 0.05, 0.006, { b: 0.0015, at: [0, 0.03, -D / 2 - 0.0025], c: 0x242327, m: [0.3, 0, 0] }); k.box(0.02, 0.012, 0.004, { at: [W / 2 - 0.05, 0.03, -D / 2 - 0.0065], c: 0x101012, m: M });
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) k.box(0.002, 0.034, 0.0035, { at: [s * (W / 2 + 0.0005), 0.032, 0.02 + i * 0.0075], c: 0x29282c, m: M });
  return k.geo();
}
BE.tape = function (i) {
  const g = new T.Group(); g.add(cast(new T.Mesh(tapeGeo || (tapeGeo = tapeKit()), mTape)));
  const lab = printed(new T.PlaneGeometry(0.128, 0.128), 'tape' + i % 5, 0.34); lab.rotation.x = -Math.PI / 2; lab.position.set(0, 0.0556, 0.014); g.add(lab);
  return g;
};

// ---------- almond water ----------
let bottleGeo = null, shellGeo = null; const mBottle = BE.plain({ d: { ROOM: 1 } });
const mShell = BE.mat('varying vec3 vP,vN;void main(){vec3 n=normalize(vN),v=normalize(uEye-vP),d,s;lightAt(vP,n,v,.12,d,s);float f=pow(1.-abs(dot(n,v)),2.5);vec3 c=show(vec3(.7,.8,.82)*d*.35+s*1.6,vP);gl_FragColor=vec4(c,clamp(.2+.55*f+dot(s,vec3(.6)),0.,.95));}', { more: { transparent: true, depthWrite: false } });
BE.bottle = function () {
  if (!bottleGeo) {
    const k = new BE.Kit(), milk = 0xd8cbb0; k.turn([[0, 0.012], [0.05, 0.012], [0.058, 0.02], [0.0595, 0.196], [0.052, 0.218], [0.047, 0.226], [0, 0.226]], 28, { c: milk, m: [0.3, 0, 0.02] }); // what is in it
    k.turn([[0.026, 0.254], [0.0275, 0.254], [0.0275, 0.262], [0.0305, 0.262], [0.0305, 0.268], [0.026, 0.268]], 20, { c: 0xdfeef2, m: [0.4, 0, 0] });
    for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283; k.box(0.0035, 0.026, 0.004, { at: [Math.cos(a) * 0.0295, 0.286, Math.sin(a) * 0.0295], r: [0, -a, 0], c: 0x4f9fd0, m: [0.4, 0, 0] }); } // the cap's grip
    k.turn([[0.0295, 0.271], [0.0295, 0.299], [0.026, 0.303], [0, 0.303]], 24, { c: 0x5fb2e4, m: [0.4, 0, 0] }); bottleGeo = k.geo();
    const s = new BE.Kit(); s.turn([[0, 0.006], [0.044, 0.0], [0.058, 0.004], [0.0645, 0.016], [0.0645, 0.045], [0.0615, 0.05], [0.0645, 0.055], [0.0645, 0.175], [0.0615, 0.18], [0.0645, 0.185], [0.0635, 0.2], [0.056, 0.222], [0.04, 0.243], [0.0275, 0.254], [0.0262, 0.27]], 30, { m: [0.1, 0, 0] }); shellGeo = s.geo();
  }
  const g = new T.Group(); g.add(cast(new T.Mesh(bottleGeo, mBottle))); const lab = printed(new T.CylinderGeometry(0.0652, 0.0652, 0.1, 30, 1, true), 'water', 0.03); lab.position.y = 0.115; g.add(cast(lab));
  const sh = new T.Mesh(shellGeo, mShell); sh.renderOrder = 2; g.add(sh); return g;
};

// ---------- the way out ----------

BE.exitDoor = function () {
  const k = new BE.Kit(), g = new T.Group(), PAINT = 0x56645c, DK = 0x39443e, M = [0.5, 0, 0], SS = [0.34, 0.85, 0], F = 0x6f7a70;
  // a pressed steel frame: a wide face, a step, and the stop the leaf shuts against
  for (const s of [-1, 1]) { k.box(0.1, 2.3, 0.10, { b: 0.006, at: [s * 0.675, 1.15, 0.04], c: F, m: M }); k.box(0.03, 2.2, 0.075, { at: [s * 0.635, 1.1, 0.03], c: DK, m: M }); }
  k.box(1.45, 0.1, 0.10, { b: 0.006, at: [0, 2.25, 0.04], c: F, m: M }); k.box(1.27, 0.03, 0.075, { at: [0, 2.2, 0.03], c: DK, m: M }); k.box(1.25, 0.012, 0.12, { b: 0.003, at: [0, 0.006, 0.04], c: STEEL, m: SS });
  // the leaf: two pressed panels, a tall slot of wired glass, a kick plate
  k.box(1.236, 2.17, 0.045, { b: 0.004, at: [0, 1.098, 0.03], c: PAINT, m: M });
  for (const [y, h] of [[0.62, 0.5]]) { for (const s of [-1, 1]) { k.box(0.012, h, 0.006, { b: 0.0025, at: [s * 0.5, y, 0.0545], c: 0x5f6d64, m: M }); k.box(1.0, 0.012, 0.006, { b: 0.0025, at: [0, y + s * h / 2, 0.0545], c: 0x5f6d64, m: M }); } }
  { const x = 0.4, y = 1.6, w = 0.15, h = 0.66; k.box(w, h, 0.004, { at: [x, y, 0.053], c: 0x050706, m: [0.08, 0, 0] }); for (const s of [-1, 1]) { k.box(0.022, h + 0.044, 0.016, { b: 0.004, at: [x + s * (w / 2 + 0.011), y, 0.057], c: DK, m: M }); k.box(w, 0.022, 0.016, { b: 0.004, at: [x, y + s * (h / 2 + 0.011), 0.057], c: DK, m: M }); }
    for (let i = 1; i < 5; i++) k.box(0.0014, h, 0.001, { at: [x - w / 2 + i * w / 5, y, 0.0555], c: 0x4c524c, m: SS }); for (let i = 1; i < 21; i++) k.box(w, 0.0014, 0.001, { at: [x, y - h / 2 + i * h / 21, 0.0555], c: 0x4c524c, m: SS }); }
  k.box(1.14, 0.2, 0.004, { b: 0.001, at: [0, 0.14, 0.0545], c: 0x9a9d96, m: SS }); for (const s of [-1, 1]) for (const q of [-1, 0, 1]) k.turn([[0, 0.003], [0.007, 0.002], [0.008, 0]], 10, { at: [q * 0.54, 0.14 + s * 0.082, 0.056], r: [Math.PI / 2, 0, 0], c: 0x6d706a, m: SS });
  for (const y of [0.25, 1.1, 1.95]) { k.turn([[0, 0.062], [0.012, 0.06], [0.013, 0.02], [0.0115, 0.019], [0.0115, -0.019], [0.013, -0.02], [0.012, -0.06], [0, -0.062]], 14, { at: [-0.622, y, 0.07], c: STEEL, m: SS }); } // hinges
  // the bar you push, its housing and the bolt it draws
  k.box(1.06, 0.075, 0.03, { b: 0.006, at: [0, 1.02, 0.066], c: 0x72766f, m: SS }); k.box(0.72, 0.052, 0.05, { b: 0.012, at: [-0.06, 1.02, 0.108], c: 0xb9bcb4, m: [0.26, 0.9, 0] }); for (const x of [-0.5, 0.46]) k.box(0.14, 0.09, 0.075, { b: 0.012, at: [x, 1.02, 0.09], c: 0x3c403c, m: [0.45, 0.3, 0] });
  for (const s of [-1, 1]) k.box(0.02, 0.9, 0.018, { b: 0.004, at: [0.46, 1.02 + s * 0.5, 0.062], c: 0x9a9d96, m: SS });
  // the closer at the top, its arm folded
  k.box(0.3, 0.062, 0.05, { b: 0.008, at: [-0.36, 2.09, 0.08], c: 0x8b8f87, m: [0.4, 0.6, 0] }); k.box(0.3, 0.012, 0.022, { b: 0.003, at: [-0.2, 2.135, 0.1], r: [0, 0.35, 0], c: STEEL, m: SS }); k.box(0.26, 0.012, 0.022, { b: 0.003, at: [-0.17, 2.15, 0.12], r: [0, -0.5, 0], c: STEEL, m: SS });
  // the box behind the sign, held off the wall on two stalks
  k.box(0.78, 0.33, 0.085, { b: 0.012, at: [0, 2.59, 0.085], c: 0x2b2e2b, m: [0.5, 0.2, 0] }); for (const s of [-1, 1]) k.box(0.05, 0.05, 0.05, { at: [s * 0.25, 2.59, 0.02], c: STEEL, m: SS });
  g.add(cast(new T.Mesh(k.geo(), BE.plain({ d: { ROOM: 1 } }))));
  const p = printed(new T.PlaneGeometry(0.3, 0.036), 'push', 0); p.position.set(-0.06, 1.02, 0.1335); g.add(p); const a = printed(new T.PlaneGeometry(0.34, 0.17), 'alarm', 0); a.position.set(-0.12, 1.52, 0.0535); g.add(a);
  const red = new T.Color(0xff3b2a), grn = new T.Color(0x46f28a), led = new T.Mesh(new T.CircleGeometry(0.011, 14), new T.MeshBasicMaterial({ color: red })); led.position.set(0.46, 1.045, 0.1282); g.add(led);
  return { group: g, open(yes) { led.material.color.copy(yes ? grn : red); } };
};

// ---------- the flashlight, held in your right hand ----------
// Drawn last, over a cleared depth, so it never sinks into a wall. It takes the light of where you stand.
const VH = `attribute vec3 aM;varying vec3 vP,vN,vC,vM,vO;void main(){vec4 w=modelMatrix*vec4(position,1.);vO=position;vP=uEye+(w.xyz-uEye)*.35;vN=mat3(modelMatrix)*normal;vC=color;vM=aM;gl_Position=projectionMatrix*viewMatrix*w;}`;
BE.held = function () {
  const g = new T.Group(), lit = { value: 0 }, off = { value: new T.Vector2() };
  const m = BE.mat(`varying vec3 vP,vN,vC,vM,vO;uniform float uLit;void main(){vec3 n=normalize(vN),v=normalize(uEye-vP),d,s,c=vC;float r=vM.x;vec2 g=texture2D(tNoise,vO.xz*9.+vO.y*5.).rg;c*=.8+.4*g.x;r=clamp(r+(g.y-.5)*.2,.1,1.);
lightAt(vP,n,v,r,d,s);d=d*.8+vec3(.05,.045,.03)+uLit*vec3(1.,.93,.78)*(.05+.22*max(0.,-n.z*.4+.6)*smoothstep(-.02,-.2,vO.z));gl_FragColor=vec4(grade(tone(c*d*(1.-vM.y*.6)+s*mix(vec3(1.),c*6.,vM.y)+c*vM.z*uLit)),1.);}`,
    { vert: 'uniform vec3 uEye;' + VH, u: { uLit: lit, uTor: off }, more: { vertexColors: true, transparent: true } });
  const k = new BE.Kit(), AL = 0x24262a, M = [0.36, 0.55, 0], F = [-Math.PI / 2, 0, 0]; // turned parts point forward
  k.turn([[0, -0.112], [0.015, -0.112], [0.0175, -0.108], [0.0175, -0.088], [0.0165, -0.086], [0.0165, -0.082], [0.0172, -0.08], [0.0172, 0.05], [0.0163, 0.052], [0.0163, 0.057], [0.019, 0.06], [0.0265, 0.082], [0.0285, 0.086], [0.0285, 0.092], [0.0265, 0.094], [0.0265, 0.098], [0.0285, 0.1], [0.0285, 0.106], [0.0265, 0.108], [0.0265, 0.112], [0.0295, 0.115], [0.0295, 0.128], [0.027, 0.131], [0.0255, 0.131]], 32, { r: F, c: AL, m: M });
  k.turn([[0.0255, 0.131], [0.024, 0.122], [0, 0.121]], 24, { r: F, c: 0xfff6dc, m: [0.2, 0, 5] });
  for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283; k.box(0.0022, 0.0016, 0.115, { at: [Math.sin(a) * 0.0174, Math.cos(a) * 0.0174, 0.014], r: [0, 0, -a], c: 0x1a1b1e, m: M }); } // the grip
  k.box(0.013, 0.006, 0.03, { b: 0.002, at: [0, 0.0185, -0.043], c: 0x4a1612, m: [0.7, 0, 0] });
  // a jacket sleeve with a knitted cuff
  const cut = k.p.length / 3; // where the flashlight ends and the sleeve starts (locker.js can put another in its place)
  { const P0 = new T.Vector3(0.05, -0.034, 0.112), dir = new T.Vector3(0.10, -0.12, 0.30).normalize(), q = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), dir)), r = [q.x, q.y, q.z], at = [P0.x, P0.y, P0.z], C = 0x3d4a3c;
    k.turn([[0.027, 0.0], [0.033, 0.002], [0.0345, 0.022], [0.034, 0.044]], 30, { r, at, c: 0x232a24, m: [0.95, 0, 0] }); for (let i = 0; i < 30; i++) { const a = i / 30 * 6.283, o = new T.Vector3(Math.cos(a) * 0.0342, 0.023, Math.sin(a) * 0.0342).applyEuler(q).add(P0); k.box(0.0028, 0.042, 0.0028, { at: [o.x, o.y, o.z], r, c: 0x2c342d, m: [0.95, 0, 0] }); }
    const S = [[0.034, 0.042]]; for (let i = 0; i <= 12; i++) S.push([0.041 + i * 0.0018 + Math.sin(i * 1.9) * 0.0018, 0.047 + i * 0.026]); k.turn(S, 30, { r, at, c: C, m: [0.85, 0, 0] }); }
  const tor = new T.Mesh(k.geo(), m); g.add(tor);
  // the hand: the palm on the right of the barrel, four fingers under it and up the left side, the thumb along the top
  const H = [lump([0.030, -0.004, 0.004], [0.0165, 0.031, 0.046], 0.012), limb([0.031, -0.012, 0.035], [0.05, -0.034, 0.12], 0.0245, 0.0225, 0.03), limb([0.035, 0.012, 0.03], [0.036, -0.022, -0.03], 0.012, 0.013, 0.02)], tips = [];
  const zs = [-0.036, -0.0135, 0.009, 0.030], ln = [0.95, 1.04, 1.0, 0.86];
  for (let f = 0; f < 4; f++) { const z = zs[f], L = ln[f], p = [[0.037, -0.020, z], [0.011, -0.0335, z - 0.002], [-0.0225 * L, -0.021, z - 0.004], [-0.0265, 0.006 * L - 0.001, z - 0.006]], R = [0.0108, 0.0098, 0.0092, 0.0078]; for (let j = 0; j < 3; j++) H.push(limb(p[j], p[j + 1], R[j], R[j + 1], 0.004), lump(p[j], [R[j] * 1.08, R[j] * 1.08, R[j] * 1.02], 0.004)); tips.push([p[3], [-1, 0.25, 0]]); }
  H.push(limb([0.034, 0.012, 0.045], [0.0225, 0.029, 0.012], 0.0155, 0.0125, 0.012), limb([0.0225, 0.029, 0.012], [0.004, 0.0295, -0.031], 0.0118, 0.0088, 0.006), lump([0.0225, 0.029, 0.012], [0.0126, 0.012, 0.0126], 0.005)); tips.push([[0.004, 0.0295, -0.031], [0.1, 1, 0]]);
  const SK = [0.36, 0.20, 0.125], look = (p, n, ao) => { let c = SK.map((q, i) => q * mix([0.45, 0.32, 0.28][i], 1, ao)), r = 0.5; for (const [t, d] of tips) { const x = p[0] - t[0], y = p[1] - t[1], z = p[2] - t[2], a = d[0] ? Math.hypot(y / 0.0062, z / 0.0052) : Math.hypot(x / 0.0058, (z - 0.001) / 0.0075), up = n[0] * d[0] + n[1] * d[1]; if (up > 0.45 && Math.hypot(x, y, z) < 0.014) { const k1 = 1 - step(0.8, 1.05, a), rim = step(0.7, 1.0, a) * (1 - step(1.05, 1.35, a)); c = c.map((q, i) => mix(q, [0.52, 0.33, 0.24][i], k1) * (1 - rim * 0.35)); r = mix(r, 0.25, k1); } } return [c[0], c[1], c[2], r]; };
  const crease = (x, y, z, d) => d + Math.sin(z * 520 + y * 300) * Math.sin(x * 430) * 0.00012;
  const hand = new T.Mesh(BE.flesh.none(), m), steps = (function* () { hand.geometry = BE.flesh.join([yield* BE.flesh.steps(ready(H), 0.0038, { look, more: crease })]); })(); g.add(hand); let done = false;
  hand.frustumCulled = tor.frustumCulled = false; tor.renderOrder = 1000; hand.renderOrder = 1001; tor.onBeforeRender = (r) => r.clearDepth();
  const halo = new T.Mesh(new T.PlaneGeometry(0.13, 0.13), new T.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: T.AdditiveBlending, uniforms: { uLit: lit }, vertexShader: 'varying vec2 vU;void main(){vU=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 vU;uniform float uLit;void main(){float d=length(vU)*2.;gl_FragColor=vec4(vec3(1.,.93,.76)*pow(max(1.-d,0.),2.6)*.55*uLit,1.);}' })); halo.position.set(0, 0, -0.14); halo.renderOrder = 999; halo.frustumCulled = false; g.add(halo);
  return { group: g, tor, halo, cut, uLit: lit, lit(v) { lit.value = v; }, grow(ms) { const end = performance.now() + (ms || Infinity); while (!done && performance.now() < end) done = steps.next().done; return done; } };
};

// ---------- dust ----------
// specks that hang in a box round your eyes; each is lit by whatever light it is in
BE.motes = function (n) {
  const r = BE.rng(77), p = new Float32Array(n * 3), s = new Float32Array(n * 2); for (let i = 0; i < n; i++) { p[i * 3] = r() * 7; p[i * 3 + 1] = r() * 2.9; p[i * 3 + 2] = r() * 7; s[i * 2] = 0.5 + r(); s[i * 2 + 1] = r() * 6.28; }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('aS', new T.BufferAttribute(s, 2)); const px = { value: 600 };
  const m = BE.mat('varying vec3 vP;varying float vA;void main(){float q=length(gl_PointCoord-.5)*2.;if(q>1.)discard;vec3 v=normalize(uEye-vP),d,s;lightAt(vP,normalize(v+vec3(0.,.9,0.)),v,.95,d,s);gl_FragColor=vec4(d*vec3(.95,.9,.75)*.16*vA*(1.-q*q),1.);}', { vert: 'attribute vec2 aS;varying vec3 vP;varying float vA;uniform vec3 uEye;uniform float uT,uPx;void main(){vec3 o=vec3(sin(uT*.21*aS.x+aS.y)*.3,sin(uT*.13*aS.x+aS.y*2.)*.2-uT*.012*aS.x,cos(uT*.17*aS.x+aS.y)*.3);vec3 b=vec3(7.,2.9,7.);vec3 q=position+o;q.xz=mod(q.xz-uEye.xz,b.xz)+uEye.xz-3.5;q.y=mod(q.y,b.y)+.03;vP=q;vec4 e=viewMatrix*vec4(q,1.);float d=-e.z;vA=smoothstep(.35,.9,d)*(1.-smoothstep(2.2,3.5,d))*(.4+.6*fract(aS.y*3.));gl_Position=projectionMatrix*e;gl_PointSize=clamp(uPx*.0042*aS.x/max(d,.1),1.,5.);}', u: { uPx: px }, more: { transparent: true, depthWrite: false, blending: T.AdditiveBlending } });
  const o = new T.Points(g, m); o.frustumCulled = false; o.renderOrder = 3; o.userData.px = px; return o;
};
})();
