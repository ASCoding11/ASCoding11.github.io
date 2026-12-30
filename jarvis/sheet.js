// "Make me a prompt": listens until you've finished, has it written, and shows it. While the sheet is open, whatever you say next changes it.
import { $ } from './bench.js';
import { normalize } from './grammar.js';
import { flow } from './flow.js';
import { request, wanted, write } from './prompt.js';
import { explain } from './claude.js';
import { here } from './store.js';

const PAUSE = 2200; // you've finished once it's been quiet this long. A page that froze for a moment didn't hear a silence, so that time hardly counts
const COPY = /^(?:copy|copy (?:it|that|this|the prompt|my prompt))$/, SHUT = /^(?:close|done|i'm done|close (?:it|this|that|the (?:sheet|prompt))|never ?mind)$/, RUN = /^(?:run|send|ask opus|ask claude|run (?:it|this|that|the prompt)|send (?:it|this|that)(?: to (?:opus|claude))?|ask opus (?:this|that|here)|try it)$/, UNDO = /^(?:undo(?: (?:it|that))?|go back|put it back)$/, LAST = /^(?:show|open|bring up|bring back)(?: me)? (?:my |the )?(?:last |latest |previous )?prompt$/;

export class Sheet {
  open = false; #gathered = null; #timer; #state = here.get('prompt') || { speech: '', text: '', before: null, use: 'code', len: 'short' }; #busy = null; #quiet = 0;
  /** jarvis, from main.js: canAsk, talking(), say(text), run(job), needs() -> { sample, names, notes }, closed(). */
  constructor(jarvis) {
    this.jarvis = jarvis; $('sheet-text').oninput = () => { this.#state.text = $('sheet-text').value; this.#keep(); }; $('sheet-copy').onclick = () => this.#copy(); $('sheet-run').onclick = () => this.#ask(); $('sheet-undo').onclick = () => this.#undo(); $('sheet-close').onclick = () => this.close();
    for (const key of ['use', 'len']) $(`sheet-${key}`).onclick = ({ target: { dataset: { pick } } }) => { if (!pick || pick === this.#state[key]) return; this.#state[key] = pick; this.#draw(); jarvis.run(() => this.#write()); };
  }
  get listening() { return !!this.#gathered; }
  wait() { if (this.#gathered) this.#wait(true); }
  /** Takes a sentence if it's for the prompt. True if it did. spoken: it may not be finished. */
  take(text, spoken) {
    const t = normalize(text); if (this.#gathered) { if (/^(?:cancel|stop|never ?mind|forget it)$/.test(t)) { this.cancel(); this.jarvis.say('I’ve dropped it.'); } else { this.#gathered.speech = `${this.#gathered.speech} ${text}`.trim(); flow.hear(this.#gathered.speech); this.#wait(spoken); } return true; }
    if (this.#state.text && LAST.test(t)) { this.#show(); return true; }
    const ask = this.jarvis.canAsk && wanted(text); if (ask) { this.close(); this.#gathered = ask; flow.begin('prompt', ask.speech); if (!ask.speech) this.jarvis.say('Go on. What should it ask for?'); this.#wait(spoken || !ask.speech); return true; }
    if (!this.open) return false; if (COPY.test(t)) this.#copy(true); else if (SHUT.test(t)) this.close(); else if (UNDO.test(t)) this.#undo(); else if (RUN.test(t)) this.#ask(); else return false; return true;
  }
  /** A sentence that means nothing to the bench, while the prompt is open: a change to it. */
  change(text) { this.jarvis.run((signal) => this.#write(text, signal)); }
  cancel() { clearInterval(this.#timer); const was = this.#gathered || this.#busy; this.#gathered = null; this.#busy?.abort(); if (was) flow.end(false); }
  #wait(spoken) {
    clearInterval(this.#timer); const go = () => { clearInterval(this.#timer); const { speech, use, len } = this.#gathered; if (!speech) return; this.#gathered = null; this.#state = { speech, use, len, text: '', before: null }; this.jarvis.run((signal) => this.#write(null, signal)); }; if (!spoken) return go();
    this.#quiet = 0; const asked = performance.now(); let last = asked; this.#timer = setInterval(() => { const now = performance.now(); this.#quiet = this.jarvis.talking() ? 0 : this.#quiet + Math.min(300, now - last); last = now; if (!this.#gathered.speech && performance.now() - asked > 45000) this.cancel(); else if (this.#gathered?.speech && this.#quiet > PAUSE) go(); }, 150);
  }
  async #write(change = null, signal) {
    const s = this.#state, { sample, names, notes } = await this.jarvis.needs(); if (signal?.aborted) return; const old = s.text, from = change ? `${old} ${change}` : s.speech, long = Math.max(160, (s.len === 'full' ? 2.6 : 1.2) * from.length); $('sheet').hidden = true; if (!flow.on) flow.begin('prompt', change || s.speech); flow.to('think', change ? 'Sonnet is changing your prompt' : 'Sonnet is reading what you said');
    try {
      const { text, cut } = await write(sample, { speech: s.speech, prompt: old, change, use: s.use, len: s.len, notes, names, signal, onText: (t) => { if (signal?.aborted) return; flow.to('draw'); flow.tidy(`${t} `); const n = t.trim().split(/\s+/).length; flow.part(1 - Math.exp((-1.6 * t.length) / long), `Sonnet is writing your prompt: ${n} word${n === 1 ? '' : 's'}`, true); } });
      if (signal?.aborted) return flow.end(false); Object.assign(s, { before: old || null, text }); this.#keep(); flow.end(); await new Promise((ok) => { setTimeout(ok, 900); }); this.#show(cut ? 'It was cut off at the end. Try Short, or say it in two parts.' : 'Say or type what to change, or “close it”.'); this.jarvis.say(change ? 'I’ve changed it.' : 'Your prompt is ready.');
    } catch (e) { flow.end(false); if (old) this.#show(); if (!signal?.aborted) throw e; }
  }
  async #ask() {
    const { sample, names } = await this.jarvis.needs(), a = $('sheet-answer'); if (this.#busy) return void this.#busy.abort(); if (!sample) return this.#note('This page can’t reach Claude here. Copy the prompt instead.'); const mine = (this.#busy = new AbortController()); a.hidden = false; a.textContent = ''; $('sheet-run').textContent = 'Stop'; this.#note('Opus is answering.');
    try { const r = await sample(this.#state.text, { ...(names.opus && { model: names.opus }), modelTier: 'complex', cache: false, signal: mine.signal, onText: ({ text }) => { a.textContent = text; } }); a.textContent = r.text; this.#note(r.truncated ? 'Opus ran out of room, so the answer is cut off.' : 'Opus has answered below.'); } catch (e) { this.#note(mine.signal.aborted ? 'Stopped.' : explain(e).message); if (!a.textContent || a.textContent === 'Thinking...') a.hidden = true; }
    this.#busy = null; $('sheet-run').textContent = 'Ask Opus here';
  }
  async #copy(byVoice) { try { await navigator.clipboard.writeText(this.#state.text); this.#note('Copied. Paste it into Claude.'); } catch { $('sheet-text').select(); this.#note(byVoice ? 'Browsers only copy after a click. Click Copy prompt.' : 'This browser won’t let me copy. The prompt is selected, so press Cmd or Ctrl and C.'); } }
  #undo() { const s = this.#state; if (s.before === null) return this.#note('There’s nothing to undo.'); [s.text, s.before] = [s.before, s.text]; this.#keep(); this.#show('Went back. Undo again to return.'); }
  #note(text) { $('sheet-note').textContent = text; }
  #keep() { here.set('prompt', this.#state); this.#draw(); }
  #draw() { const s = this.#state; if ($('sheet-text').value !== s.text) $('sheet-text').value = s.text; $('sheet-undo').hidden = s.before === null; for (const key of ['use', 'len']) for (const b of $(`sheet-${key}`).querySelectorAll('button')) b.setAttribute('aria-pressed', b.dataset.pick === s[key]); }
  #show(note = '') { this.open = true; this.#draw(); this.#note(note); $('sheet').hidden = false; }
  close() { if (!this.open) return; this.#busy?.abort(); this.open = false; $('sheet').hidden = true; $('sheet-answer').hidden = true; this.jarvis.closed(); }
}
/** For the website, where this page can't ask Claude itself: what to paste into Claude. */
export const asPaste = (text) => { const ask = wanted(text); return ask?.speech ? request(ask) : null; };
