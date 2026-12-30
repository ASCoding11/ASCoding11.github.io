// Listens to the microphone inside this page: finds speech, and checks whose voice it is. The sound never leaves the browser from here.
import { BRIEF as WORD, DOUBT, RATE, VoiceLock, elsewhere } from './voicelock.js';

const FILES = ['silero.onnx', 'eres2net.onnx', 'campplus.onnx', 'strangers.bin'], ENGINE = 'ort-wasm-simd-threaded.wasm';
const at = (name) => new URL(`./${name}`, import.meta.url).href, say = (t, more) => postMessage({ t, ...more });
let lock, detector, ort;

async function start() {
  const sizes = await (await fetch(at('sizes.json'))).json(), total = Object.values(sizes).reduce((a, b) => a + b, 0); let got = 0;
  const get = async (name) => {
    const r = await fetch(at(name)); if (!r.ok) throw new Error(`${name}: ${r.status}`); const bits = [], from = r.body.getReader();
    for (;;) { const { done, value } = await from.read(); if (done) break; bits.push(value); got += value.length; say('loading', { got, total }); }
    return new Uint8Array(await new Blob(bits).arrayBuffer());
  };
  const [engine, silero, eres2net, campplus, strangers] = await Promise.all([ENGINE, ...FILES].map(get));
  ort = await import('./ort.wasm.min.mjs'); ort.env.wasm.numThreads = 1; ort.env.wasm.wasmBinary = engine.buffer; ort.env.wasm.wasmPaths = { mjs: at('ort-wasm-simd-threaded.mjs') };
  detector = await ort.InferenceSession.create(silero, { executionProviders: ['wasm'] });
  lock = await VoiceLock.create(ort, [eres2net, campplus], strangers.buffer); say('ready');
}
const started = start().catch((e) => { console.error(e); say('failed', { why: String(e?.message || e) }); });

// ---- finding speech: the same rules as sherpa-onnx's detector, which the Mac version uses ----
const PIECE = 512, LOUD = 0.3, HUSH = 0.55 * RATE, BRIEF = 0.1 * RATE, LONGEST = 25 * RATE, KEEP = 40 * RATE;
let sound = new Float32Array(KEEP), now = 0; // a loop of the last 40 seconds; `now` counts every sample so far
let state, begun = 0, quiet = 0, piece = null, finished = [];
const fresh = () => { const zero = () => new ort.Tensor('float32', new Float32Array(128), [2, 1, 64]); state = { h: zero(), c: zero() }; };
function clip(from, to) { const a = Math.max(from, now - KEEP, 0), out = new Float32Array(Math.max(0, to - a)); for (let i = 0; i < out.length; i++) out[i] = sound[(a + i) % KEEP]; return out; }

async function hear(x) {
  let e = 0; for (let i = 0; i < PIECE; i++) { sound[(now + i) % KEEP] = x[i]; e += x[i] * x[i]; } now += PIECE;
  if (!state) fresh();
  const r = await detector.run({ x: new ort.Tensor('float32', x, [1, PIECE]), h: state.h, c: state.c }), p = r.prob.data[0]; state = { h: r.new_h, c: r.new_c };
  if (p > LOUD) { quiet = 0; begun ||= now; if (!piece && now - begun >= BRIEF) { piece = { from: Math.max(0, now - 2 * PIECE - BRIEF), judged: 0 }; say('talking', { on: true }); } } else if (!piece) begun = 0; else quiet ||= now;
  if (piece && ((quiet && now - quiet >= HUSH) || now - piece.from > LONGEST)) {
    const { from, judged } = piece, to = quiet ? now - HUSH : now; begun = quiet = 0; piece = null; fresh(); // starting fresh keeps the detector quick
    if (to - Math.max(from, judged) > 2 * BRIEF) { const p = { from: Math.max(from, judged), to }; finished.push(p); if (!enrolling && lock.profile) next(async () => { if (finished.length === 1 && finished[0] === p) p.prints = await lock.embed(clip(p.from, p.to)); }); } // checked right away, so the answer is there when the words arrive
    say('talking', { on: false });
  }
  if (enrolling && finished.length && !begun && now - finished.at(-1).to > RATE) await learn(finished.splice(0)); // a second of quiet ends a line, so a pause at a comma doesn't
  if (now % (4 * PIECE) === 0) say('level', { v: Math.min(1, Math.sqrt(e / PIECE) * 12) });
}

// ---- whose voice? ----
let enrolling = null, testing = false;
function join(parts) { const clips = parts.map((p) => clip(p.from, p.to)), all = new Float32Array(clips.reduce((n, c) => n + c.length, 0)); let i = 0; for (const c of clips) { all.set(c, i); i += c.length; } return all; }
async function learn(parts) {
  parts = parts.filter((p) => p.to - p.from > 3 * BRIEF); if (!parts.length) return; // a click or a cough
  const c = join(parts), prints = await lock.embed(c); if (!prints || !enrolling) return;
  const line = { prints, samples: c.length }; enrolling.push(line); say('line', { seconds: c.length / RATE }); if (!testing) line.distant = await lock.embed(elsewhere(c, enrolling.length - 1));
}
/** Everything said since the last time it was asked: is it you? */
async function judge(id) {
  let parts = finished.filter((p) => now - p.to < 12 * RATE); finished = [];
  if (!parts.length && piece) { const from = Math.max(piece.from, piece.judged); parts = [{ from: now - from > 0.3 * RATE ? from : piece.from, to: now }]; piece.judged = now; }
  const all = join(parts), prints = (parts.length === 1 && parts[0].prints) || (all.length > BRIEF && lock.profile ? await lock.embed(all) : null);
  const margin = prints ? lock.margin(prints, all.length) : null; if (margin !== null && margin - strict >= DOUBT) tries = [...tries.slice(-1), { prints, samples: all.length }];
  say('verdict', { id, margin, keen: margin !== null && lock.keen(prints, all.length), word: all.length < WORD * RATE });
}
let tries = [], strict = 0; // the last clips that were or may have been you, in case they turn out to be worth remembering

let line = started; // one thing at a time, in order
const next = (job) => { line = line.then(() => lock && job()).catch((e) => console.error(e)); };
onmessage = ({ data: m, ports }) => {
  if (m.t === 'sound') { ports[0].onmessage = (e) => next(() => hear(e.data)); next(() => { now = begun = quiet = 0; piece = null; finished = []; state = null; }); }
  if (m.t === 'profile') next(() => { if (m.profile) lock.load(m.profile); lock.keepOut(m.others); strict = m.strict; tries = []; });
  if (m.t === 'remember') next(() => { say('kept', { profile: lock.remember(tries.slice(-m.tries), m.sure) }); tries = []; });
  if (m.t === 'judge') next(() => judge(m.id));
  if (m.t === 'enroll') next(() => { enrolling = m.on ? [] : null; testing = !!m.test; finished = []; });
  if (m.t === 'again') next(() => { enrolling?.pop(); }); // that line didn't come out well
  if (m.t === 'learn') next(() => { const lines = [enrolling.map((e) => e.prints), enrolling.map((e) => e.distant)], got = m.other ? lock.outsider(...lines) : lock.enroll(...lines); enrolling = null; say('learnt', got); });
  if (m.t === 'test') next(() => { const got = m.other ? lock.rival(enrolling) : { after: lock.test(enrolling) }; enrolling = null; say('learnt', { ...got, profile: lock.saved() }); }); // somebody else's voice isn't kept
};
