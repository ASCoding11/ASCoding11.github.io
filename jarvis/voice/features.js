// Turns sound into the picture of speech that both voice models were trained on.
// It follows kaldi-native-fbank, which the Mac version uses, so voiceprints match.
const N = 512, WIN = 400, HOP = 160, BINS = 80, RATE = 16000, EPS = 1.1920929e-7;

const cos = new Float64Array(N / 2), sin = new Float64Array(N / 2), flip = new Uint16Array(N);
for (let i = 0; i < N / 2; i++) { cos[i] = Math.cos((2 * Math.PI * i) / N); sin[i] = -Math.sin((2 * Math.PI * i) / N); }
for (let i = 0; i < N; i++) { let r = 0; for (let b = 0; b < 9; b++) r |= ((i >> b) & 1) << (8 - b); flip[i] = r; }

function power(frame, out) {
  const re = new Float64Array(N), im = new Float64Array(N);
  for (let i = 0; i < N; i++) re[i] = frame[flip[i]];
  for (let size = 2; size <= N; size *= 2) {
    const half = size / 2, step = N / size;
    for (let i = 0; i < N; i += size) {
      for (let j = 0; j < half; j++) {
        const c = cos[j * step], s = sin[j * step], a = i + j, b = a + half, x = re[b] * c - im[b] * s, y = re[b] * s + im[b] * c;
        re[b] = re[a] - x; im[b] = im[a] - y; re[a] += x; im[a] += y;
      }
    }
  }
  for (let i = 0; i <= N / 2; i++) out[i] = re[i] * re[i] + im[i] * im[i];
}

const kaldiMel = (f) => 1127 * Math.log(1 + f / 700);
const BANDS = (() => {
  const low = kaldiMel(20), step = (kaldiMel(RATE / 2 - 400) - low) / (BINS + 1), out = [];
  for (let b = 0; b < BINS; b++) {
    const [l, c, r] = [0, 1, 2].map((k) => low + (b + k) * step), w = []; let first = -1;
    for (let i = 0; i < N / 2; i++) { const x = kaldiMel((RATE / N) * i); if (x > l && x < r) { if (first < 0) first = i; w.push(x <= c ? (x - l) / (c - l) : (r - x) / (r - c)); } }
    out.push({ first: Math.max(0, first), w });
  }
  return out;
})();
const WINDOW = Float64Array.from({ length: WIN }, (_, i) => (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (WIN - 1))) ** 0.85);

/** { data, frames }: 80 numbers for each hundredth of a second, evened out the way the models expect. */
export function features(x) {
  const n = x.length, frames = Math.floor((n + HOP / 2) / HOP), out = new Float32Array(frames * BINS), f = new Float64Array(N), p = new Float64Array(N / 2 + 1);
  for (let t = 0; t < frames; t++) {
    const start = t * HOP + HOP / 2 - WIN / 2; let mean = 0;
    for (let i = 0; i < WIN; i++) { let j = start + i; while (j < 0 || j >= n) j = j < 0 ? -j - 1 : 2 * n - 1 - j; f[i] = x[j]; mean += x[j]; }
    mean /= WIN; for (let i = 0; i < WIN; i++) f[i] -= mean;
    for (let i = WIN - 1; i > 0; i--) f[i] -= 0.97 * f[i - 1]; f[0] -= 0.97 * f[0];
    for (let i = 0; i < WIN; i++) f[i] *= WINDOW[i];
    f.fill(0, WIN); power(f, p);
    BANDS.forEach(({ first, w }, b) => { let e = 0; for (let i = 0; i < w.length; i++) e += w[i] * p[first + i]; out[t * BINS + b] = Math.log(Math.max(e, EPS)); });
  }
  for (let b = 0; b < BINS; b++) { let m = 0; for (let t = 0; t < frames; t++) m += out[t * BINS + b]; m /= frames || 1; for (let t = 0; t < frames; t++) out[t * BINS + b] -= m; }
  return { data: out, frames };
}
