// Jarvis's voice: Lewis, a British man, from Kokoro, the open-source set that also speaks in the ASCoding film. Lines that never change are
// recordings. On the owner's page anything else is spoken live (speech/worker.js). It never asks the browser or Claude to speak: they answer
// with voices of their own, so if Lewis can't say something yet, the words are only on the screen.
import { note, ui } from './bench.js';
import { here } from './store.js';
const RATE = 24000, PAUSE = 0.6; // seconds of waiting that may fall between phrases, where they sound like pauses
const HANDS = Math.min(3, Math.max(1, Math.floor((navigator.hardwareConcurrency || 2) / 2))); // how many make sound side by side
const key = (text) => text.replace(/[‘’]/g, "'").trim(), url = (name) => new URL(`./speech/${name}`, import.meta.url);

/** Seconds to hold back, so that speech never runs dry. made: seconds ready. left: [work, seconds it lasts] for each phrase to come, no work if it's done. */
export function headStart(made, left, hands = 1) {
  const free = Array(hands).fill(0); let need = 0, sound = made;
  for (const [work, lasts] of left) { if (work) { const h = free.indexOf(Math.min(...free)); free[h] += work; need = Math.max(need, free[h] - sound); } sound += lasts; } return need;
}

export class Mouth {
  muted = here.get('muted', false); last = ''; quietSince = 0;
  extra = {}; // recordings from elsewhere, as { by, sound }: whose voice, and base64
  #book = { lines: {} }; #sound; #ctx; #out; #meter; #line = Promise.resolve(); #turn = 0; #playing = new Set();
  #planner = null; #hands = []; #loading = 0; #jobs = new Map(); #queue = []; #id = 0; #pace = 1; #each = 0.065; // seconds of work for each second of speech, and seconds each sound lasts
  get talking() { return ui.speaking; }
  set talking(on) { ui.speaking = on; } // the dial shows it
  constructor() {
    this.loaded = fetch(url('spoken.json'), { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : { lines: {} })).then((b) => { this.#book = b; }).catch(() => {}); this.warmUp();
    const wake = () => { this.#speaker(); if (this.#ctx.state === 'suspended') this.#ctx.resume().catch(() => {}); }; for (const e of ['pointerdown', 'keydown']) addEventListener(e, wake, { capture: true }); // a page may only make sound once you've clicked or typed in it
    ui.loud = () => this.#loud();
  }
  #speaker() { if (this.#ctx) return; this.#ctx = new AudioContext(); this.#meter = this.#ctx.createAnalyser(); this.#meter.fftSize = 512; this.#out = this.#ctx.createGain(); this.#out.connect(this.#meter).connect(this.#ctx.destination); }
  /** How loud the voice is right now, 0 to 1. */
  #loud() { if (!this.#playing.size) return 0; const x = new Float32Array(512); this.#meter.getFloatTimeDomainData(x); let s = 0; for (const v of x) s += v * v; return Math.min(1, Math.sqrt(s / 512) * 6); }

  // ---- the live voice, which only the owner's page has ----
  async warmUp() {
    await this.loaded; const { live } = this.#book; if (!live || this.#planner || this.muted) return;
    const start = (first, hear) => { const w = new Worker(url('worker.js'), { type: 'module' }); w.onerror = (e) => { console.warn(e.message || e); hear({ t: 'failed' }); }; w.onmessage = ({ data }) => hear(data); w.postMessage(first); return w; };
    this.#planner = start({ t: 'fetch', ...live }, (m) => {
      if (m.t === 'loading') this.#loading = m.part; else if (m.t === 'failed') this.#loading = -1;
      else if (m.t === 'fetched') this.#hands = Array.from({ length: HANDS }, () => { const hand = { ready: false, busy: false }; hand.worker = start({ t: 'load', model: m.model, rows: m.rows, speed: live.speed }, (a) => this.#answer(hand, a)); return hand; });
      else if (m.t === 'plan') { const job = this.#jobs.get(m.id); if (!job) return; job.runs = m.runs; m.runs.forEach((run, i) => this.#queue.push({ id: m.id, i, run })); this.#deal(); job.poke(); }
    });
  }
  #answer(hand, m) {
    if (m.t === 'failed') { this.#hands = this.#hands.filter((h) => h !== hand); if (!this.#hands.length) this.#loading = -1; return; }
    if (m.t === 'ready') { if (!this.ready) { this.#pace = m.pace; note('My voice is ready', 2500); } hand.ready = true; } else { hand.busy = false; const job = this.#jobs.get(m.id); if (job) { job.got[m.i] = m; job.poke(); } } this.#deal();
  }
  #deal() { for (const h of this.#hands) if (h.ready && !h.busy && this.#queue.length) { h.busy = true; h.worker.postMessage({ t: 'speak', ...this.#queue.shift() }); } }
  #make(text) { const id = ++this.#id, job = { id, runs: null, got: [], poke() {}, next: () => new Promise((ok) => { job.poke = ok; setTimeout(ok, 200); }) }; this.#jobs.set(id, job); this.#planner.postMessage({ t: 'plan', id, text }); return job; }
  get ready() { return this.#hands.some((h) => h.ready); }
  get pace() { return this.#pace; }

  // ---- saying things ----
  #find(text) { const one = this.extra[key(text)]; return one?.sound && one.by === this.#book.by ? one.sound : this.#book.lines[key(text)]; }
  /** One of its recordings, as { by, sound }, or null if it hasn't got that. */
  async recording(text) { await this.loaded; const at = this.#book.lines[key(text)]; if (!at) return null; let s = ''; for (const b of new Uint8Array((await this.#all()).slice(at[0], at[0] + at[1]))) s += String.fromCharCode(b); return { by: this.#book.by, sound: btoa(s) }; }
  #all() { return (this.#sound ??= fetch(url('spoken.mp3'), { cache: 'no-cache' }).then((r) => r.arrayBuffer())); }
  /** Resolves once everything's been said. */
  async done() { await this.#line; }

  /** short: a recorded line that says the same without names, for when it can't say this one. */
  say(text, short = '') {
    this.last = text; if (this.muted || !text) return; const turn = this.#turn, job = this.ready && !this.#find(text) ? this.#make(text) : null; // started now, even if another line is still being spoken
    this.#line = this.#line.then(() => (turn === this.#turn ? this.#speak(text, short, job, turn) : null)).catch((e) => { console.warn(e); }).then(() => { if (turn === this.#turn) this.#quiet(); });
  }
  async #speak(text, short, job, turn) {
    await this.loaded; if (job) return this.#stream(job, turn); const at = this.#find(text) || this.#find(short); if (at) return this.#recorded(at, turn);
    if (this.#book.live) note(this.#loading < 0 ? 'My voice didn’t load. Reload the page' : this.#loading < 1 ? `My voice is loading: ${Math.floor(this.#loading * 100)}%` : 'My voice is nearly ready', 4000);
  }
  async #awake() { this.#speaker(); if (this.#ctx.state !== 'running') await Promise.race([this.#ctx.resume().catch(() => {}), new Promise((ok) => { setTimeout(ok, 300); })]); return this.#ctx.state === 'running'; } // if not, the words are still on the screen
  // The last sound may end a moment after its line does, so it says when it has.
  #play(buffer, from) { const n = this.#ctx.createBufferSource(); n.buffer = buffer; n.connect(this.#out); n.start(from); this.#playing.add(n); this.talking = true; n.onended = () => { this.#playing.delete(n); if (!this.#playing.size) this.#quiet(); }; return from + buffer.duration; }
  #until(time, turn) { return new Promise((ok) => { const look = () => { if (turn !== this.#turn || this.#ctx.currentTime >= time || this.#ctx.state !== 'running') ok(); else setTimeout(look, 30); }; look(); }); }
  async #recorded(at, turn) {
    if (!(await this.#awake())) return; const b = await this.#ctx.decodeAudioData(typeof at === 'string' ? Uint8Array.from(atob(at), (c) => c.charCodeAt(0)).buffer : (await this.#all()).slice(at[0], at[0] + at[1])); if (turn === this.#turn) await this.#until(this.#play(b, this.#ctx.currentTime), turn);
  }
  async #stream(job, turn) {
    if (!(await this.#awake())) return; const waiting = []; let i = 0, end = 0, held = 0;
    for (;;) {
      while (!job.runs || (i < job.runs.length && !job.got[i])) { await job.next(); if (turn !== this.#turn) return; } if (i >= job.runs.length) break;
      const { x, took } = job.got[i], size = job.runs[i++].length;
      if (x.length) { const b = this.#ctx.createBuffer(1, x.length, RATE); b.copyToChannel(x, 0); waiting.push(b); held += b.duration; this.#pace = 0.5 * this.#pace + 0.5 * (took / b.duration); this.#each = 0.5 * this.#each + 0.5 * (b.duration / size); }
      const left = job.runs.slice(i).map((r, k) => { const lasts = r.length * this.#each; return [job.got[i + k] ? 0 : lasts * this.#pace, lasts]; });
      if (end || headStart(held, left, this.#hands.length) <= PAUSE) for (const b of waiting.splice(0)) end = this.#play(b, Math.max(end, this.#ctx.currentTime)); // enough is ready to go on
    }
    this.#jobs.delete(job.id); if (end) await this.#until(end, turn);
  }
  #quiet() { const was = this.talking; this.talking = this.#playing.size > 0; if (was) this.quietSince = performance.now(); }
  hush() { this.#turn++; this.#jobs.clear(); this.#queue.length = 0; for (const n of this.#playing) { n.onended = null; try { n.stop(); } catch { /* it had finished */ } } this.#playing.clear(); this.#line = Promise.resolve(); this.#quiet(); }
  mute(on) { this.muted = on; here.set('muted', on); if (on) this.hush(); else this.warmUp(); }
}
