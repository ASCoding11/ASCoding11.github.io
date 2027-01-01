/* Powder Flip: rides a written-down run again (PF.Replay in core.js), away from the page, so checking the ranking never makes the menu stutter. */
'use strict';
importScripts('core.js');
onmessage = (e) => { const q = e.data, r = new PF.Replay(q.seed, q.tape, q.at); while (!r.work(1e5)); postMessage(r.r); };
