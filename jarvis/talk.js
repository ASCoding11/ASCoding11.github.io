// Jarvis's voice: Lewis, a British man, from Kokoro, the open-source set that also speaks in the ASCoding film. Lines that never change are
// recordings. On the owner's page anything else is spoken live (speech/worker.js). Until that's ready, the Mac's own British man fills in.
import { ui } from './bench.js';
import { here } from './store.js';
const STAND_INS = ['Daniel', 'Arthur', 'Oliver', 'Google UK English Male'], PATIENCE = 6, RATE = 24000; // seconds to wait for a sentence to be ready before the stand-in says it
const key = (text) => text.replace(/[‘’]/g, "'").trim();

/** Seconds to hold back, so that speech made at `pace` seconds of work per second never runs dry. made: seconds ready. left: seconds each coming run lasts. */
export function headStart(pace, made, left) { let need = 0, work = 0, sound = made; for (const s of left) { work += s * pace; need = Math.max(need, work - sound); sound += s; } return need; }

export class Mouth {
  muted = here.get('muted', false); last = ''; quietSince = 0;
  #book = { lines: {} }; #sound; #ctx; #out; #meter; #line = Promise.resolve(); #turn = 0; #live = null; #ready = false; #pace = 1; #each = 0.07; #id = 0; #waiting = new Map(); #playing = new Set();
  get talking() { return ui.speaking; }
  set talking(on) { ui.speaking = on; } // the dial shows it
  constructor() {
    this.loaded = fetch('./speech/spoken.json', { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : { lines: {} })).then((b) => { this.#book = b; }).catch(() => {}); try { speechSynthesis.getVoices(); } catch { /* not offered here */ } // some browsers only list them the second time
    const wake = () => { this.#speaker(); if (this.#ctx.state === 'suspended') this.#ctx.resume().catch(() => {}); if (!this.muted) this.warmUp(); }; for (const e of ['pointerdown', 'keydown']) addEventListener(e, wake, { capture: true }); // a page may only make sound once you've clicked or typed in it
    ui.loud = () => this.#loud();
  }
  #speaker() { if (this.#ctx) return; this.#ctx = new AudioContext(); this.#meter = this.#ctx.createAnalyser(); this.#meter.fftSize = 512; this.#out = this.#ctx.createGain(); this.#out.connect(this.#meter).connect(this.#ctx.destination); }
  /** How loud the voice is right now, 0 to 1, or null if the browser is speaking and doesn't tell. */
  #loud() { if (!this.#playing.size) return null; const x = new Float32Array(512); this.#meter.getFloatTimeDomainData(x); let s = 0; for (const v of x) s += v * v; return Math.min(1, Math.sqrt(s / 512) * 6); }
  /** Gets the live voice ready. Only the owner's page has one. */
  async warmUp() {
    if (this.#live) return; await this.loaded; if (!this.#book.live || this.#live) return;
    this.#live = new Worker(new URL('./speech/worker.js', import.meta.url), { type: 'module' }); this.#live.onerror = (e) => { console.warn(e.message || e); this.#ready = false; };
    this.#live.onmessage = ({ data: m }) => { if (m.t === 'ready') { this.#ready = true; this.#pace = m.pace; } else if (m.t === 'failed') this.#ready = false; else this.#waiting.get(m.id)?.(m); }; this.#live.postMessage({ t: 'start', ...this.#book.live });
  }
  get ready() { return this.#ready; }
  extra = {}; // recordings from elsewhere, as { by, sound }: whose voice, and base64
  #find(text) { const one = this.extra[key(text)]; return one?.sound && one.by === this.#book.by ? one.sound : this.#book.lines[key(text)]; }
  /** One of its recordings, as base64, or null if it hasn't got that. */
  async recording(text) { await this.loaded; const at = this.#book.lines[key(text)]; if (!at) return null; let s = ''; for (const b of new Uint8Array((await this.#all()).slice(at[0], at[0] + at[1]))) s += String.fromCharCode(b); return { by: this.#book.by, sound: btoa(s) }; }
  #all() { return (this.#sound ??= fetch('./speech/spoken.mp3', { cache: 'no-cache' }).then((r) => r.arrayBuffer())); }
  /** Resolves once everything's been said. */
  async done() { await this.#line; }
  get pace() { return this.#pace; } // seconds of work for each second of speech

  /** short: a recorded line that says the same without names, for a page that can't say this one. */
  say(text, short = '') {
    this.last = text; if (this.muted || !text) return; const turn = this.#turn, id = ++this.#id; let made;
    if (this.#ready && !this.#find(text) && this.#wait(text) < (this.#standIn() ? PATIENCE : Infinity)) made = this.#make(id, text); // started now, even if another line is still being spoken
    this.#line = this.#line.then(() => (turn === this.#turn ? this.#speak(text, short, made, turn) : null)).catch((e) => { console.warn(e); }).then(() => { if (turn === this.#turn) this.#quiet(); });
  }
  #wait(text) { const n = text.length * 1.05; return Math.min(n, 60) * this.#each * this.#pace + headStart(this.#pace, 0, [Math.max(0, n - 60) * this.#each]) * 0.5; }
  async #speak(text, short, made, turn) {
    await this.loaded; if (made) return this.#stream(made, turn); const at = this.#find(text) || (!this.#standIn() && this.#find(short)); if (at) return this.#recorded(at, turn);
    const said = await this.#browser(this.#standIn(), text); if (!said && short && turn === this.#turn && this.#find(short)) return this.#recorded(this.#find(short), turn);
  }
  async #awake() { this.#speaker(); if (this.#ctx.state !== 'running') await Promise.race([this.#ctx.resume().catch(() => {}), new Promise((ok) => { setTimeout(ok, 300); })]); return this.#ctx.state === 'running'; } // if not, the words are still on the screen
  // The last sound may end a moment after its line does, so it says when it has.
  #play(buffer, from) { const n = this.#ctx.createBufferSource(); n.buffer = buffer; n.connect(this.#out); n.start(from); this.#playing.add(n); this.talking = true; n.onended = () => { this.#playing.delete(n); if (!this.#playing.size) this.#quiet(); }; return from + buffer.duration; }
  #until(time, turn) { return new Promise((ok) => { const look = () => { if (turn !== this.#turn || this.#ctx.currentTime >= time || this.#ctx.state !== 'running') ok(); else setTimeout(look, 30); }; look(); }); }
  async #recorded(at, turn) {
    if (!(await this.#awake())) return; const b = await this.#ctx.decodeAudioData(typeof at === 'string' ? Uint8Array.from(atob(at), (c) => c.charCodeAt(0)).buffer : (await this.#all()).slice(at[0], at[0] + at[1])); if (turn === this.#turn) await this.#until(this.#play(b, this.#ctx.currentTime), turn);
  }
  #make(id, text) { const got = []; let poke = () => {}; this.#waiting.set(id, (m) => { got.push(m); if (!m.left.length) this.#waiting.delete(id); poke(); }); this.#live.postMessage({ t: 'say', id, text }); return { got, next: () => new Promise((ok) => { poke = ok; setTimeout(ok, 200); }) }; }
  async #stream({ got, next }, turn) {
    if (!(await this.#awake())) return; const buffers = []; let i = 0, end = 0, held = 0;
    for (;;) {
      while (i === got.length) { await next(); if (turn !== this.#turn) return; } const m = got[i++];
      if (m.x?.length) { const b = this.#ctx.createBuffer(1, m.x.length, RATE); b.copyToChannel(m.x, 0); buffers.push(b); held += b.duration; this.#pace = 0.5 * this.#pace + 0.5 * (m.took / b.duration); this.#each = 0.5 * this.#each + 0.5 * (b.duration / m.size); }
      if (end || headStart(this.#pace, held, m.left.map((n) => n * this.#each)) <= 0.15 || !m.left.length) for (const b of buffers.splice(0)) end = this.#play(b, Math.max(end, this.#ctx.currentTime)); // enough is ready to go on without a gap
      if (!m.left.length) break;
    }
    if (end) await this.#until(end, turn);
  }
  #standIn() { const all = window.speechSynthesis?.getVoices() ?? []; return STAND_INS.map((n) => all.find((v) => v.name.startsWith(n))).find(Boolean); } // never anyone else: better the words on the screen than another voice
  #browser(voice, text) { return new Promise((ok) => { if (!voice) return ok(false); const u = new SpeechSynthesisUtterance(text); u.voice = voice; u.lang = voice.lang; u.rate = 1.05; u.onstart = () => { this.talking = true; }; u.onend = () => ok(true); u.onerror = () => ok(false); speechSynthesis.speak(u); }); }
  #quiet() { const was = this.talking; this.talking = this.#playing.size > 0; if (was) this.quietSince = performance.now(); }
  hush() { this.#turn++; this.#live?.postMessage({ t: 'drop', id: this.#id }); this.#waiting.clear(); for (const n of this.#playing) { n.onended = null; try { n.stop(); } catch { /* it had finished */ } } this.#playing.clear(); window.speechSynthesis?.cancel(); this.#line = Promise.resolve(); this.#quiet(); }
  mute(on) { this.muted = on; here.set('muted', on); if (on) this.hush(); else if (this.#ctx) this.warmUp(); }
}
