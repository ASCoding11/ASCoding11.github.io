// How far along a request is: which step it's at, and what share of the whole is done. It only moves when something has really happened:
// words arrive, Claude starts to answer, a part lands. air.js shows it in 3D, and #flow in words.
import { $ } from './bench.js';
import * as air from './air.js';

// The steps of each kind of request, and how much of the ring each one gets.
const KINDS = {
  design: { words: ['Your words', 5], clear: ['A clear prompt', 15], think: ['Working it out', 10], draw: ['Drawing the parts', 60], check: ['Checking them', 10] },
  question: { words: ['Your words', 10], think: ['Thinking', 30], draw: ['Answering', 60] },
  prompt: { words: ['Your words', 15], think: ['Reading them', 15], draw: ['Writing your prompt', 70] },
  ready: { words: ['Your words', 10], draw: ['Drawing the parts', 90] },
};
const count = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`;
let steps = {}, now = '', part = 0, guess = false, planned = 0, landed = 0, since = 0, tick, hiding;

export const flow = {
  on: false,
  /** kind: see KINDS. skip: steps this one doesn't need. */
  begin(kind, text, skip = []) {
    clearTimeout(hiding); clearInterval(tick); if (!this.on) air.open(kind === 'prompt'); this.on = true; steps = Object.fromEntries(Object.entries(KINDS[kind]).filter(([k]) => !skip.includes(k))); planned = landed = 0; air.hear(text);
    document.body.classList.add('flowing'); $('flow').hidden = false; $('flow-steps').replaceChildren(...Object.entries(steps).map(([k, [name]]) => { const li = document.createElement('li'); li.textContent = name; li.dataset.step = k; return li; }));
    this.to('words', 'I’m listening to your prompt'); tick = setInterval(draw, 1000);
  },
  /** Moves on to a step. says: what's happening, for the person watching. */
  to(step, says) {
    if (!this.on || !steps[step]) return; if (step !== now) { since = performance.now(); part = 0; guess = false; } now = step; if (says) $('flow-now').textContent = says; if (step === 'think') air.gather();
    const names = Object.keys(steps); for (const li of $('flow-steps').children) { const i = names.indexOf(li.dataset.step) - names.indexOf(step); li.className = i < 0 ? 'done' : ''; i ? li.removeAttribute('aria-current') : li.setAttribute('aria-current', 'step'); } draw();
  },
  /** How much of this step is done, from 0 to 1. about: that's a guess. */
  part(share, says, about = false) { if (!this.on) return; part = Math.max(part, Math.min(1, share)); guess = about; if (says && $('flow-now').textContent !== says) $('flow-now').textContent = says; draw(); },
  /** Claude said how many parts are coming. */
  expect(n) { if (n > 0 && n < 400) planned = Math.round(n); },
  land(id) {
    if (!this.on || now !== 'draw') return; landed++; if (planned && landed > planned) planned = landed; const share = planned ? landed / planned : landed / (landed + 4);
    this.part(share, planned ? `${landed} of ${count(planned, 'part')} on the bench` : `${count(landed, 'part')} on the bench so far`, !planned); air.land(id, share);
  },
  hear: air.hear, tidy: air.tidy,
  end(ok = true) {
    if (!this.on) return; this.on = false; clearInterval(tick); if (ok) { $('flow-now').textContent = 'Done'; $('flow-share').textContent = '100%'; $('flow-time').textContent = ''; for (const li of $('flow-steps').children) { li.className = 'done'; li.removeAttribute('aria-current'); } air.gauge(1, false); }
    now = ''; hiding = setTimeout(() => { air.close(ok); $('flow').hidden = true; document.body.classList.remove('flowing'); }, ok ? 1300 : 0);
  },
  get share() { let sum = 0, all = 0, past = true; for (const [k, [, weight]] of Object.entries(steps)) { all += weight; if (k === now) { sum += weight * part; past = false; } else if (past) sum += weight; } return all ? sum / all : 0; },
};
function draw() {
  if (!flow.on) return; const waiting = now === 'think' || now === 'check', seconds = Math.round((performance.now() - since) / 1000), about = document.createElement('small'); about.textContent = 'about ';
  $('flow-share').replaceChildren(...(guess ? [about] : []), `${Math.round(flow.share * 100)}%`); $('flow-time').textContent = waiting && seconds > 1 ? `${seconds} seconds` : ''; air.gauge(flow.share, waiting);
}
