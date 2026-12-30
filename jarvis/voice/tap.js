// Passes the microphone's sound, in small pieces, straight to the voice check.
registerProcessor('tap', class extends AudioWorkletProcessor {
  constructor() { super(); this.piece = new Float32Array(512); this.n = 0; this.port.onmessage = (e) => { this.out = e.ports[0]; }; }
  process([[sound]]) {
    if (sound) for (const x of sound) { this.piece[this.n++] = x; if (this.n === 512) { this.out?.postMessage(this.piece, [this.piece.buffer]); this.piece = new Float32Array(512); this.n = 0; } }
    return true;
  }
});
