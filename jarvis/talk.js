// Jarvis's voice: the Mac's own, since it can speak while the page is listening. If the browser has none, Claude's.
import { ui } from './bench.js';
import { here } from './store.js';
const LIKED = ['Daniel', 'Arthur', 'Oliver', 'Google UK English Male'];

export class Mouth {
  muted = here.get('muted', false); last = ''; quietSince = 0;
  get talking() { return ui.speaking; }
  set talking(on) { ui.speaking = on; } // the dial shows it
  constructor(claude, listening) { this.claude = claude; this.listening = listening; try { speechSynthesis.getVoices(); } catch { /* not offered here */ } }

  say(text) {
    this.last = text; if (this.muted) return; const s = window.speechSynthesis, voices = s?.getVoices() ?? [];
    if (!voices.length) { this.#claude(text); return; }
    const u = new SpeechSynthesisUtterance(text); u.voice = LIKED.map((n) => voices.find((v) => v.name.startsWith(n))).find(Boolean) || voices.find((v) => v.lang.startsWith('en-GB')) || voices.find((v) => v.lang.startsWith('en')) || voices[0]; u.rate = 1.08;
    u.onstart = () => { this.talking = true; }; u.onend = u.onerror = () => this.#quiet(); s.speak(u);
  }
  async #claude(text) { // can't speak while dictation is on, so then the words are only on the screen
    if (this.listening()) return; this.voice ??= await this.claude?.use('tts'); this.talking = true; await this.voice?.speak(text.slice(0, 2000)).catch(() => {}); this.#quiet();
  }
  #quiet() { const was = this.talking; this.talking = !!window.speechSynthesis?.speaking; if (was) this.quietSince = performance.now(); }
  hush() { window.speechSynthesis?.cancel(); this.voice?.stop?.(); this.#quiet(); }
  mute(on) { this.muted = on; here.set('muted', on); if (on) this.hush(); }
}
