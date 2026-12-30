// Decides whether a clip of speech is you. The same method, limits and stranger voices as ../../jarvis/voicelock.py.
// It keeps other people from triggering Jarvis. It is not a password: a good recording of you may pass.
import { features } from './features.js';

export const RATE = 16000;
// For each model: closeness to you, closeness to strangers, and how close your own lines are to each other.
const RULE = [[14.5, -6.8, 4.66], [11.83, -0.34, -4.92]], LENGTH = -1.88, LIMIT = 14.28;
export const STOP = -2.5; // the easier rule for "stop", which is harmless
export const DOUBT = -5, TWICE = -3, DOUBT_LASTS = 12, KEEN = 2; // between DOUBT and 0 it may be you; two such tries are enough if they add up to TWICE; seconds; clips this clearly yours are remembered
export const VERSION = 3; // of the saved profile
const SHORTEST = 2 * RATE, LONG_ENOUGH = 0.9 * RATE, KEEP = 8, WEIGHT = 16, TOP = 12, SIZES = [512, 512], PEOPLE = 40; // the last two as packed by pack.py
export const SAME = 0.74; // two recordings more alike than this are the same person
export const PHRASES = [
  'Jarvis, build me a gearbox with two gears and a steel shaft.', 'Jarvis.', 'Zoom in on the piston and spin it slowly around.', 'Stop.', 'Blow it up.',
  'Make the housing transparent and show me the measurements.', 'Yes, go ahead.', 'Zoom in.', 'Put it back together.',
  'Open my last project and pull up the drawings from yesterday.', 'Rotate it to the left.', 'Make it bigger.',
];

const dot = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };
const unit = (v) => { const n = Math.max(Math.sqrt(dot(v, v)), 1e-9); return Float32Array.from(v, (x) => x / n); };
const alikeness = (a, b) => a.reduce((s, v, i) => s + dot(v, b[i]), 0) / a.length;
const sum = (vs) => { const t = new Float32Array(vs[0].length); for (const v of vs) for (let i = 0; i < t.length; i++) t[i] += v[i]; return t; };
const middle = (xs) => { const s = Float64Array.from(xs).sort(), h = s.length >> 1; return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2; };
const plain = (v) => Array.from(v, (x) => +x.toFixed(6)), bell = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());

/** 'you', 'unsure' or 'other'. before: how clear the try just before this one was, if that was unsure too. */
export const decide = (margin, before = null) => (margin >= 0 || (before !== null && margin >= DOUBT && before + margin >= TWICE) ? 'you' : margin >= DOUBT ? 'unsure' : 'other');

/** The same words from further away, in another room (k picks which), with some noise. */
export function elsewhere(x, k) {
  const [fade, echo, tone, snr] = [[26, 0.03, -0.45, 20], [20, 0.045, 0.9, 14], [16, 0.06, 0.3, 17], [22, 0.05, -0.25, 12]][k % 4], h = Float32Array.from({ length: 4000 }, (_, i) => (i ? bell() * Math.exp((-i / RATE) * fade) * echo : 1)), y = new Float32Array(x.length), n = new Float32Array(x.length);
  for (let i = 0; i < x.length; i++) { let s = 0; for (let j = Math.min(i, 3999); j >= 0; j--) s += h[j] * x[i - j]; y[i] = s; }
  let low = 0, hiss = 0, loud = 0, noise = 0, top = 1e-9; for (let i = 0; i < y.length; i++) { low = 0.75 * low + 0.25 * y[i]; y[i] += tone * low; hiss = 0.9 * hiss + bell(); n[i] = hiss; loud += y[i] ** 2; noise += hiss ** 2; }
  const g = Math.sqrt(loud / noise) / 10 ** (snr / 20); for (let i = 0; i < y.length; i++) { y[i] += g * n[i]; top = Math.max(top, Math.abs(y[i])); } return y.map((v) => (v / top) * 0.2);
}

function halves(buffer) { // 16-bit decimals to ordinary numbers
  const h = new Uint16Array(buffer), out = new Float32Array(h.length);
  for (let i = 0; i < h.length; i++) { const s = h[i] & 0x8000 ? -1 : 1, e = (h[i] >> 10) & 31, f = h[i] & 1023; out[i] = e ? s * 2 ** (e - 15) * (1 + f / 1024) : s * 2 ** -14 * (f / 1024); }
  return out;
}

export class VoiceLock {
  /** ort: onnxruntime-web. models: [eres2net, campplus] and the made-up strangers, as bytes. */
  static async create(ort, models, cohort) {
    const lock = new VoiceLock(); lock.ort = ort; lock.sessions = [];
    for (const m of models) lock.sessions.push(await ort.InferenceSession.create(m, { executionProviders: ['wasm'], graphOptimizationLevel: 'all' }));
    const all = halves(cohort); let at = 0; lock.cohort = SIZES.map((d) => Array.from({ length: PEOPLE }, () => all.subarray(at, (at += d))));
    return lock;
  }

  /** One voiceprint from each model. */
  async embed(clip) {
    if (!clip.length) return null;
    if (clip.length < SHORTEST) { const times = Math.ceil(SHORTEST / clip.length), long = new Float32Array(times * clip.length); for (let i = 0; i < times; i++) long.set(clip, i * clip.length); clip = long; }
    const f = features(clip), x = new this.ort.Tensor('float32', f.data, [1, f.frames, 80]), out = []; for (const s of this.sessions) out.push(unit((await s.run({ x })).embedding.data)); return out;
  }

  /** prints: one for each line you read. distant: the same lines made to sound further away. Returns what to keep. */
  enroll(prints, distant) {
    const both = SIZES.map((_, i) => [...prints, ...distant].map((p) => p[i])), n = prints.length; this.total = both.map(sum); this.kept = [];
    this.own = both.map((ps, i) => middle(ps.map((p, k) => { const a = ps[k % n], b = ps[(k % n) + n]; return dot(p, unit(this.total[i].map((v, j) => v - a[j] - b[j]))); }))); // each line against a profile made without it
    this.#blend(); return this.saved();
  }
  saved() { return { version: VERSION, total: this.total.map(plain), own: this.own, kept: this.kept.map(({ prints, sure }) => ({ prints: prints.map(plain), sure })) }; }
  load({ total, own, kept }) { this.total = total.map((p) => Float32Array.from(p)); this.own = own; this.kept = kept.map(({ prints, sure }) => ({ prints: prints.map((p) => Float32Array.from(p)), sure })); this.#blend(); }
  #blend() { const share = Math.min(4, WEIGHT / Math.max(this.kept.length, 1)); this.profile = this.total.map((t, i) => unit(t.map((v, j) => v + share * this.kept.reduce((s, k) => s + k.prints[i][j], 0)))); } // the lines you read, plus the clips it remembers
  /** Keeps clips of yours, so it knows how you sound today. sure: you said they were yours. */
  remember(clips, sure = false) {
    for (const { prints, samples } of clips) if (sure || samples >= LONG_ENOUGH) this.kept.push({ prints, sure });
    while (this.kept.length > KEEP) this.kept.splice(Math.max(0, this.kept.findIndex((k) => !k.sure)), 1);
    this.#blend(); return this.saved();
  }

  // If someone still gets past, Jarvis can learn their voice too. Then a clip also has to be more like you than like them.
  others = [];
  /** likeness: how much they sound like you, up to 1. */
  outsider(prints, distant) { const p = SIZES.map((_, i) => unit(sum([...prints, ...distant].map((x) => x[i])))); return { profile: p.map(plain), likeness: alikeness(p, this.profile) }; }
  keepOut(profiles) { this.others = profiles.map((o) => o.map((p) => Float32Array.from(p))); }

  /** Above 0 means "this is you". STOP is the easier rule. */
  margin(prints, samples) {
    if (!prints || this.others.some((o) => alikeness(prints, o) >= alikeness(prints, this.profile))) return -99;
    return prints.reduce((score, e, i) => {
      const [you, strangers, usual] = RULE[i], near = Float64Array.from(this.cohort[i], (p) => dot(p, e)).sort().slice(-TOP);
      return score + you * dot(e, this.profile[i]) + (strangers * near.reduce((a, b) => a + b, 0)) / TOP + usual * this.own[i];
    }, LENGTH * Math.log(Math.min(samples / RATE, 4)) - LIMIT);
  }
}
