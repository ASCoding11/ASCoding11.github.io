// Hearing you. The words come from Claude's dictation; whose voice it is gets checked inside this page (voice/).
import { PHRASES, SAME, TEST, TRY, VERSION } from './voice/voicelock.js';
import { here } from './store.js';

const SETTLE = 350; // after the last word, in case the sentence isn't finished

const current = (p) => (p?.version === VERSION ? p : null); // one made by an older check can't be used

export class Ears {
  on = { words() {}, state() {}, level() {}, loading() {}, line() {} }; // set by main.js
  listening = false; talking = false; profile = current(here.get('voiceprint')); others = this.profile ? here.get('outsiders', []) : []; // you, and anyone to keep out
  #dictation = null; #worker = null; #ready = null; #context = null; #stream = null; #heard = ''; #timer; #asked = new Map(); #n = 0; #pitches = null; #bands = new Uint8Array(128); #waiting = null;

  constructor(claude) {
    this.found = Promise.resolve(claude?.use('dictation')).catch(() => null).then((d) => {
      this.#dictation = d; if (!d) return false;
      d.onPartial(({ text }) => { this.guess = text; if (text) clearTimeout(this.#timer); else this.#settle(); });
      d.onFinal(({ text }) => { this.#heard += text; this.guess = ''; this.#settle(); });
      d.onState(({ state, reason }) => { this.listening = state === 'listening'; if (state === 'idle') this.#closeMicrophone(); this.on.state(state, reason); });
      return true;
    });
  }
  get available() { return !!this.#dictation; }
  /** How much more certain than usual it has to be that it's you. */
  get strict() { return here.get('strict', 0); }
  set strict(v) { here.set('strict', v || null); this.#tell(); }
  get enrolled() { return !!this.profile; }
  /** Has it been tested on you? */
  get tested() { return !!this.profile?.bars; }
  /** Learnt before the voice check got better, in a form it can't use. */
  get outdated() { return !this.profile && !!(here.get('voice') || here.get('voiceprint')); }
  /** Is each sentence checked against your voice? */
  get checks() { return this.enrolled && !here.get('anyone'); }

  /** Call straight from a click or key press. Resolves once it's listening. */
  async start() {
    const words = this.#dictation.start(), sound = this.checks ? this.#openMicrophone() : null; sound?.catch(() => {}); words.catch(() => {});
    try { if (sound) await sound; } catch (e) { this.stop(); throw e; } // without the check it would obey anyone, so it doesn't listen at all
    await words;
  }
  async stop() { clearTimeout(this.#timer); this.#heard = ''; await this.#dictation?.stop(); }

  #settle() { clearTimeout(this.#timer); if (this.#heard.trim()) this.#timer = setTimeout(() => (this.talking || this.guess ? this.#settle() : this.#deliver()), SETTLE); }
  async #deliver() { const text = this.#heard.trim(); this.#heard = ''; const got = this.checks ? await this.#judge() : {}; this.on.words(text, typeof got.margin === 'number' ? got.margin - this.strict : got.margin, got); }

  // ---- the voice check ----
  #start() { // the worker and its models, once
    return (this.#ready ??= new Promise((ok, no) => {
      const w = (this.#worker = new Worker(new URL('./voice/worker.js', import.meta.url), { type: 'module' }));
      w.onerror = (e) => no(new Error(e.message || 'the voice check did not start'));
      w.onmessage = ({ data: m }) => {
        if (m.t === 'ready') { this.#tell(); ok(); } else if (m.t === 'failed') no(new Error(m.why));
        else if (m.t === 'loading') this.on.loading(m.got, m.total); else if (m.t === 'level') this.on.level(m.v, this.talking); else if (m.t === 'talking') this.talking = m.on;
        else if (m.t === 'verdict') { this.#asked.get(m.id)?.(m); this.#asked.delete(m.id); } else if (m.t === 'line') this.on.line(m.seconds); else if (m.t === 'learnt') this.#waiting?.(m); else if (m.t === 'kept') { this.profile = m.profile; here.set('voiceprint', m.profile); }
      };
    }).catch((e) => { this.#ready = null; this.#worker?.terminate(); throw e; }));
  }
  async #openMicrophone() {
    if (this.#context) return;
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    try {
      const context = (this.#context = new AudioContext({ sampleRate: 16000 })); this.#stream = stream; await context.audioWorklet.addModule(new URL('./voice/tap.js', import.meta.url));
      const tap = new AudioWorkletNode(context, 'tap', { numberOfOutputs: 0 }), { port1, port2 } = new MessageChannel(); await this.#start();
      this.#worker.postMessage({ t: 'sound' }, [port1]); tap.port.postMessage(0, [port2]);
      const source = context.createMediaStreamSource(stream), pitches = (this.#pitches = new AnalyserNode(context, { fftSize: 256, smoothingTimeConstant: 0.6, minDecibels: -80, maxDecibels: -25 })); source.connect(tap); source.connect(pitches); await Promise.race([context.resume(), new Promise((ok) => { setTimeout(ok, 1500); })]); if (context.state !== 'running') throw Object.assign(new Error('needs a click'), { code: 'click' }); // it was started without one
    } catch (e) { stream.getTracks().forEach((t) => t.stop()); this.#closeMicrophone(); throw e; }
  }
  #closeMicrophone() { this.#stream?.getTracks().forEach((t) => t.stop()); this.#context?.close(); this.#stream = this.#context = this.#pitches = null; this.talking = false; }
  /** The pitches the microphone hears right now, for the dial. */
  bands() { if (!this.#pitches) return null; this.#pitches.getByteFrequencyData(this.#bands); return this.#bands; }
  #judge() { return new Promise((ok) => { const id = ++this.#n; this.#asked.set(id, ok); this.#worker.postMessage({ t: 'judge', id }); setTimeout(() => { if (this.#asked.delete(id)) ok({ margin: null }); }, 8000); }); }

  #tell() { this.#worker?.postMessage({ t: 'profile', profile: this.profile, others: this.others.map((o) => o.profile), strict: this.strict }); }
  /** Remembers the last clip as you, or the last two. sure: you said it was. */
  remember(tries = 1, sure = false) { this.#worker?.postMessage({ t: 'remember', tries, sure }); }

  /** Listens to all the phrases, read by you or by someone to keep out. show(i, note) puts each on the screen. giveUp() stops it.
      Resolves to { kept, same }: whether this browser could keep it, and whether the "other" person was you. */
  enroll(show, other = false) {
    return this.#read(PHRASES, show, {}, async () => {
      const learnt = await this.#answer({ t: 'learn', other });
      if (other && learnt.likeness > SAME) return { same: true };
      if (other) this.others = [...this.others, { profile: learnt.profile }].slice(-6); else { const { t, ...mine } = learnt; this.profile = mine; for (const old of ['voice', 'others']) here.set(old, null); }
      this.#tell(); return { kept: other ? here.set('outsiders', this.others) : here.set('voiceprint', this.profile) };
    });
  }
  /** The same with the lines of the test. other: someone else says them. Resolves to their margins, { before, after } or just { after }. */
  test(show, other = false) {
    return this.#read(other ? TRY : TEST, show, { test: true }, async () => { const { before, after, profile } = await this.#answer({ t: 'test', other }); this.profile = profile; return { before, after, kept: here.set('voiceprint', profile) }; });
  }
  #answer(ask) { return new Promise((ok) => { this.#waiting = ok; this.#worker.postMessage(ask); }); }
  async #read(lines, show, how, then) {
    await this.#openMicrophone(); this.#worker.postMessage({ t: 'enroll', on: true, ...how }); let i = 0; show(0, '');
    try {
      await new Promise((ok, no) => {
        this.giveUp = () => no(new DOMException('stopped', 'AbortError'));
        this.on.line = (seconds) => {
          const want = lines[i].length / 16, odd = seconds < want * 0.35 ? 'That was very short.' : seconds > want * 2.2 + 1.5 ? 'That was longer than the line.' : ''; // people say about 16 letters a second
          if (odd) { this.#worker.postMessage({ t: 'again' }); show(i, `${odd} Read the line again.`); return; }
          if (++i === lines.length) ok(); else show(i, 'Good. Next one.');
        };
      });
      return await then();
    } finally { this.on.line = () => {}; this.#worker?.postMessage({ t: 'enroll', on: false }); this.#closeMicrophone(); }
  }
  /** Takes over what another copy learnt about your voice. False if it can't be used here. */
  adopt({ voice, others, strict }) {
    if (!current(voice)) return false; this.profile = voice; this.others = Array.isArray(others) ? others : []; this.strict = Number(strict) || 0; here.set('outsiders', this.others.length ? this.others : null); return here.set('voiceprint', voice);
  }
  /** Deletes your voiceprint, and those of the people to keep out. */
  forget() { this.stop(); this.profile = null; this.strict = 0; here.set('voiceprint', null); this.forgetOthers(); }
  forgetOthers() { this.others = []; here.set('outsiders', null); this.#tell(); }
}
