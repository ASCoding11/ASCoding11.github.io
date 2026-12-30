// The air around the bench while something is being made. Your words hang in it, get tidied, and are used up as the parts land;
// the ring on the paper fills as far as the work really is (flow.js counts). Sizes are in "rooms": 1 is a bit more than the model.
import * as THREE from 'three';
import { bench, calm, camera, ui, world } from './bench.js';

const { stage, model, controls, paper } = world, MOST = 44, TURN = Math.PI * 2, START = Math.atan2(-1.15, 0.75); // the ring starts at the front
const LIVE = new THREE.Color('#ffb85c'), INK = new THREE.Color('#9cc4f5'), CHALK = new THREE.Color('#f2f8ff'), DAY = paper.material.color.clone(), NIGHT = new THREE.Color('#5f7699');
const air = new THREE.Group(); air.visible = false; stage.add(air);
const glow = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }, shared = { on: { value: 0 }, t: { value: 0 }, done: { value: 0 }, wait: { value: 0 } };
let on = 0, want = 0, share = 0, filled = 0, waiting = false, turn = 0, time = 0, wait = 0;

// ---------- the sky: a fine shell that is drawn in from the floor up, as the work gets done ----------
const sky = new THREE.Mesh(new THREE.SphereGeometry(1.3, 64, 24, 0, TURN, 0, Math.PI / 2).rotateX(Math.PI / 2), new THREE.ShaderMaterial({
  ...glow, side: THREE.BackSide, uniforms: shared,
  vertexShader: 'varying vec3 n, v, o; void main() { vec4 p = modelViewMatrix * vec4(position, 1.); n = normalize(normalMatrix * normal); v = normalize(-p.xyz); o = position / 1.3; gl_Position = projectionMatrix * p; }',
  fragmentShader: `varying vec3 n, v, o; uniform float on, t, done; const float TURN = 6.2831853;
    float hair(float x, float every) { float d = abs(fract(x / every + .5) - .5) * every; return smoothstep(fwidth(x) * 1.2, 0., d); }
    void main() { float rim = pow(1. - abs(dot(n, v)), 5.), up = asin(clamp(o.z, 0., 1.)) / 1.5708, round = atan(o.y, o.x) / TURN + t * .004, drawn = smoothstep(done, done - .02, up);
      float mesh = max(hair(up, 1. / 18.), hair(round, 1. / 72.) * step(up, .86)) * drawn * (.07 + .3 * smoothstep(done - .16, done, up)), line = smoothstep(fwidth(up) * 1.6, 0., abs(up - done)) * step(.004, done);
      gl_FragColor = vec4((vec3(.25, .55, 1.) * (rim * .55 + mesh) + vec3(.8, .92, 1.) * line * .75) * on, 1.); }`,
}));
const spread = (n, f) => new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: n }, (_, i) => f(i, n)).flat(), 3)), dot = 'varying vec3 c; void main() { gl_FragColor = vec4(c * smoothstep(.5, .15, length(gl_PointCoord - .5)), 1.); }';
/** Dust that drifts, and streams into the light while Claude is thinking. */
const dust = new THREE.Points(spread(1100, () => [0.2 + 1.05 * Math.sqrt(Math.random()), Math.random() * TURN, Math.random()]), new THREE.ShaderMaterial({
  ...glow, uniforms: { ...shared, top: { value: 0.6 }, size: { value: 2 } }, fragmentShader: dot,
  vertexShader: `uniform float t, wait, top, size, on; varying vec3 c; void main() {
    float way = fract(position.z + t * (.015 + .14 * wait)), r = mix(position.x, position.x * pow(1. - way, 1.4), wait), a = position.y + t * (.08 + .3 * wait) / (r + .35), z = mix(position.z * .95, mix(position.z * .6, top, way), wait);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(cos(a) * r, sin(a) * r, z, 1.); gl_PointSize = size * (.8 + fract(position.y * 7.) * .8);
    c = vec3(.5, .76, 1.) * on * mix(.45, .9 * smoothstep(0., .15, way), wait); }`,
}));
/** The light that stands for Claude: a ball of points that breathes, and spins up while it's thinking. */
const core = new THREE.Points(spread(620, (i, n) => { const z = 1 - (2 * i + 1) / n, r = Math.sqrt(1 - z * z), a = i * 2.39996; return [Math.cos(a) * r, Math.sin(a) * r, z]; }), new THREE.ShaderMaterial({
  ...glow, uniforms: { ...shared, spin: { value: 0 }, size: dust.material.uniforms.size }, fragmentShader: dot,
  vertexShader: `uniform float t, wait, spin, size, on; varying vec3 c; void main() {
    vec3 p = position; float a = spin * (1. + .5 * p.z), wave = sin(p.z * 7. + t * 2.2) * sin(p.x * 5. - t * 1.7) * (.07 + .16 * wait); p.xy = mat2(cos(a), sin(a), -sin(a), cos(a)) * p.xy; p *= .075 * (1. + wave + .25 * wait);
    vec4 q = modelViewMatrix * vec4(p, 1.); float near = dot(normalize(normalMatrix * p), normalize(-q.xyz)) * .5 + .5; gl_Position = projectionMatrix * q; gl_PointSize = size * (.7 + .6 * near);
    c = mix(vec3(.45, .74, 1.), vec3(1.), wave * 3. + .25) * on * (.2 + .8 * near); }`,
}));
for (const p of [dust, core]) p.frustumCulled = false; dust.visible = !calm;

// ---------- the ring: one fine arc on the floor, and a scale of a hundred ----------
const ring = new THREE.Mesh(new THREE.RingGeometry(0.86, 1.2, 128, 1), new THREE.ShaderMaterial({
  ...glow, uniforms: shared, vertexShader: 'varying vec2 q; void main() { q = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `varying vec2 q; uniform float on, t, done, wait; const float TURN = 6.2831853;
    float hair(float d, float wide, float soft) { return smoothstep(wide + soft, wide, abs(d)); }
    void main() { float r = length(q), a = fract((atan(q.y, q.x) - (${START.toFixed(5)})) / TURN), w = fwidth(r), lit = step(a, done);
      float n = floor(a * 200. + .5), tick = hair((fract(a * 200. + .5) - .5) / 200. * TURN * r, .0012, w) * step(1.075, r) * step(r, mod(n, 20.) < .5 ? 1.15 : mod(n, 2.) < .5 ? 1.105 : 1.09), behind = max(0., done - a);
      vec2 tip = vec2(cos(done * TURN + (${START.toFixed(5)})), sin(done * TURN + (${START.toFixed(5)}))) * 1.05; float head = exp(-dot(q - tip, q - tip) * 1400.) * step(.004, done), sweep = pow(fract(a - t * .3), 10.) * wait;
      vec3 ice = vec3(.55, .8, 1.), c = ice * (hair(r - 1.05, .0008, w) * (.35 + sweep * 1.4) + tick * (.22 + .7 * lit + sweep * .5)) + vec3(.9, .96, 1.) * hair(r - 1.05, .0032, w) * lit + ice * lit * smoothstep(.88, 1.05, r) * step(r, 1.05) * (.05 + .3 * exp(-behind * 14.)) * smoothstep(0., .04, a) + vec3(1., .74, .38) * head * 1.6;
      gl_FragColor = vec4(c * on, 1.); }`,
}));

// ---------- words ----------
const SIGN = new THREE.PlaneGeometry(1, 1);
function write(text) {
  const font = '400 expanded 44px Mona, sans-serif', c = document.createElement('canvas'), g = c.getContext('2d'); g.font = font; c.width = Math.ceil(g.measureText(text).width) + 16; c.height = 72;
  g.font = font; g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.fillText(text, 8, 38); const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Mesh(SIGN, new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, opacity: 0 })); s.userData.wide = c.width / c.height; s.renderOrder = 3; return s;
}
const beams = Array.from({ length: 6 }, () => { const l = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(6, 3)), new THREE.LineBasicMaterial({ ...glow, color: LIVE })); l.frustumCulled = false; l.visible = false; l.userData = { life: 0 }; return l; });
air.add(sky, dust, ring, core, ...beams); for (const o of air.children) o.renderOrder = 2; // after the paper, which is see-through too

let words = [], said = '', landing = []; // each word: { s, a, r, z (where it belongs), at, state, life }
const split = (text) => text.replace(/[*_#`>]+/g, ' ').split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).map((w) => w.slice(0, 24));
function add(text, state) {
  const s = write(text), at = new THREE.Vector3(-0.9 + Math.random() * 0.2, -0.9, -0.35); air.add(s); // up from the dial
  const w = { s, a: Math.random() * TURN, r: 0.5 + Math.random() * 0.5, z: Math.random(), at, state, life: 1, late: 0 }; words.push(w); return w;
}
function scrap(w) { air.remove(w.s); w.s.material.map.dispose(); w.s.material.dispose(); }
/** Lines words up in reading order, round and round, from the top down, starting on your left. */
function lineUp(list, r, top) {
  const left = Math.atan2(eye.y, eye.x) - 0.95; let a = left, z = top, first = a; const tall = height(); for (const w of list) { const half = ((w.s.userData.wide * tall) / 2 + 0.02) / r; if (a + half - first > TURN * 0.94) { a = first = left; z -= tall * 1.25; } a += half; Object.assign(w, { a: a - turn, r, z }); a += half; }
  const up = floor + tall * 0.7 - z; if (up > 0) for (const w of list) w.z += up; // keep the last row off the paper
}
const drop = (list) => list.forEach((w, i) => { w.state = 'drop'; w.late = i * 0.012; });

// ---------- what flow.js asks for ----------
/** alone: hide the model, so there's only the words. */
export function open(alone) { want = 1; share = filled = 0; waiting = false; air.visible = true; model.visible = !alone; clearWords(); }
function clearWords() { words.forEach(scrap); words = []; said = ''; landing = []; }
/** What you said, loose in the air. Call it again as you say more. */
export function hear(text) { const all = split(text), have = words.filter((w) => w.state === 'loose').length; all.slice(have, MOST).forEach((t, i) => { add(t, 'loose').late = i * 0.035; }); }
/** The tidy version, as it's being written. */
export function tidy(text) {
  if (!said) drop(words.filter((w) => w.state === 'loose' || w.state === 'held')); const old = said ? split(said).length : 0, all = split(text).slice(0, -1); if (all.length <= old) return; // the last word may not be finished
  said = `${all.join(' ')} `; const from = Math.max(old, all.length - MOST); for (let i = from; i < all.length; i++) { const w = add(all[i], 'tidy'); w.at.copy(core.position); }
  const mine = words.filter((w) => w.state === 'tidy'); for (const w of mine.splice(0, Math.max(0, mine.length - MOST))) use(w, core.position); lineUp(mine, 0.92, core.position.z - 0.05);
}
/** Gathers the words round the light that stands for Claude. */
export function gather() { const mine = words.filter((w) => w.state === 'loose' || w.state === 'tidy'); mine.forEach((w) => { w.state = 'held'; }); lineUp(mine, 0.62, core.position.z + 0.02); }
/** A part has landed: light it up, and use the words that went into it. */
export function land(id, done) { landing.push({ id, done, tries: 40 }); }
export function gauge(to, wait) { share = to; waiting = wait; }
export function close(ok) { want = 0; if (!ok) drop(words); else for (const w of words) if (w.state !== 'drop') w.state = 'free'; }
function use(w, to) { w.state = 'used'; w.goal = to.clone(); w.life = 1; }
function tryToLand() {
  landing = landing.filter((l) => {
    const item = bench.get(l.id); if (!item) return --l.tries > 0; // it's still being made
    const c = air.worldToLocal(new THREE.Vector3(...item.info.min).add(new THREE.Vector3(...item.info.max)).multiplyScalar(0.5).add(item.mesh.position)), beam = beams.reduce((a, b) => (b.userData.life < a.userData.life ? b : a)); // the one nearest to going out
    if (!calm) { quiet(beam); beam.userData = { life: 1, item }; beam.geometry.attributes.position.setXYZ(0, ...core.position); beam.geometry.attributes.position.setXYZ(1, ...c); beam.geometry.attributes.position.needsUpdate = true; beam.visible = true; item.mesh.material.emissive.copy(LIVE); }
    const held = words.filter((w) => w.state === 'held'), total = words.filter((w) => w.state === 'held' || w.used).length, spend = Math.max(0, Math.round(total * l.done) - words.filter((w) => w.used).length);
    held.slice(0, spend).forEach((w, i) => { use(w, c); w.used = true; w.late = i * 0.04; }); return false;
  });
}

// ---------- every picture ----------
let room = 100, floor = 0; const px = () => (innerHeight * room) / (0.65 * camera.position.distanceTo(controls.target)), height = () => Math.min(0.24, 27 / px()); // words stay the same size on the screen
const place = new THREE.Vector3(), eye = new THREE.Vector3(-0.84, -0.55, 0), facing = new THREE.Quaternion(), UP = new THREE.Vector3(0, 0, 1), STAND = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2 - 0.35); // leaning back a little, towards you
ui.frame = (dt) => {
  on += (want - on) * (calm ? 1 : 1 - Math.exp(-dt * (want ? 4 : 3))); if (!want && on < 0.01) { if (air.visible) { on = 0; air.visible = false; model.visible = true; clearWords(); tint(); for (const b of beams) quiet(b); } return; } if (!air.visible) return;
  const ease = (speed) => (calm ? 1 : 1 - Math.exp(-dt * speed)), dist = camera.position.distanceTo(controls.target), half = Math.min(18, THREE.MathUtils.radToDeg(Math.atan(Math.tan(THREE.MathUtils.degToRad(18)) * camera.aspect)));
  time += dt; if (!calm) turn -= dt * 0.16; filled += (share - filled) * ease(4); room = (dist * Math.sin(THREE.MathUtils.degToRad(half))) / 1.03; air.position.copy(controls.target); air.scale.setScalar(room); tint();
  const ground = Math.max(-1.05, (paper.position.z - controls.target.z) / room) + 0.004, built = model.visible && bench.size > 0; sky.scale.z = built ? 1.2 : 1; sky.position.z = ring.position.z = dust.position.z = ground; floor = ground;
  const top = built ? 0.62 : ground + 0.5; core.position.z += (top - core.position.z) * ease(3); wait += ((waiting ? 1 : 0) - wait) * ease(1.6); core.material.uniforms.spin.value += dt * (0.5 + 3 * wait);
  Object.entries({ on, t: time, done: filled, wait }).forEach(([k, v]) => { shared[k].value = v; }); dust.material.uniforms.top.value = core.position.z - ground; dust.material.uniforms.size.value = 1.6 * Math.min(devicePixelRatio, 2);
  tryToLand(); const tall = height(); air.worldToLocal(eye.copy(camera.position)); eye.z = 0; eye.normalize();
  words = words.filter((w) => {
    if (w.late > 0) { w.late -= calm ? 1 : dt; w.s.material.opacity = 0; w.s.scale.setScalar(0.0001); return true; }
    const leaving = w.state === 'used' || w.state === 'drop' || w.state === 'free'; let size = 1, clear = 1;
    if (w.state === 'used') { w.life -= dt * 1.7; w.at.lerp(w.goal, ease(6)); size = Math.max(0.15, w.life); clear = w.life; } else if (w.state === 'drop') { w.life -= dt * 1.5; w.at.z -= dt * (1.6 - w.life); clear = w.life * 0.7; } else if (w.state === 'free') { w.life -= dt * 1.2; w.at.multiplyScalar(1 + dt * 0.9); clear = w.life; } else {
      const a = w.a + (calm ? 0 : turn), bob = w.state === 'loose' && !calm ? 0.02 * Math.sin(time * 1.3 + w.a * 5) : 0; w.at.lerp(place.set(Math.cos(a) * w.r, Math.sin(a) * w.r, Math.max(ground + tall * 0.6, w.state === 'loose' ? ground + 0.1 + 0.55 * w.z + bob : w.z)), ease(w.state === 'loose' ? 2.6 : 5)); clear = 0.62 + 0.6 * (w.at.x * eye.x + w.at.y * eye.y); // the ones behind are fainter
    }
    if (w.state === 'tidy' || w.state === 'held') { const a = w.a + (calm ? 0 : turn), away = Math.cos(a) * eye.x + Math.sin(a) * eye.y < 0; w.s.quaternion.slerp(facing.setFromAxisAngle(UP, a + (away ? -1 : 1) * Math.PI / 2).multiply(STAND), away === w.away ? ease(6) : 1); w.away = away; } else if (!leaving) w.s.quaternion.copy(camera.quaternion);
    if (leaving && w.life <= 0) { if (w.used) { w.s.visible = false; return true; } scrap(w); return false; }
    w.s.position.copy(w.at); w.s.scale.set(w.s.userData.wide * tall * size, tall * size, 1); w.s.material.opacity = on * Math.max(0.16, Math.min(1, clear)); w.s.material.color.copy(w.state === 'loose' || w.state === 'drop' ? INK : w.state === 'used' ? LIVE : CHALK); return true;
  });
  for (const b of beams) if (b.userData.life > 0) { b.userData.life -= dt * 1.6; if (b.userData.life <= 0) quiet(b); else { b.material.opacity = b.userData.life * on; b.userData.item.mesh.material.emissiveIntensity = b.userData.life * 0.9; } }
};
function quiet(b) { b.visible = false; b.userData.life = 0; b.userData.item?.mesh.material.emissive.set(0); }
function tint() { stage.backgroundIntensity = 1 - 0.45 * on; paper.material.color.copy(DAY).lerp(NIGHT, on); }
export const look = () => ({ on: want, share, words: words.filter((w) => !w.used).map((w) => w.state) }); // for tests
