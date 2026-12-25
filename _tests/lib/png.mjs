// Just enough of PNG to look at a screenshot: 8 bits a colour, no interlacing. Returns { w, h, at(x, y) → [r, g, b] }.
import zlib from 'node:zlib';
export function readPng(buf) {
  let p = 8, w, h, ch; const parts = [];
  while (p < buf.length) {
    const n = buf.readUInt32BE(p), type = buf.toString('latin1', p + 4, p + 8), d = buf.subarray(p + 8, p + 8 + n); p += 12 + n;
    if (type === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); ch = d[9] === 6 ? 4 : d[9] === 2 ? 3 : 0; if (!ch || d[8] !== 8 || d[12]) throw new Error('a kind of PNG this reader does not know'); }
    if (type === 'IDAT') parts.push(d);
  }
  const raw = zlib.inflateSync(Buffer.concat(parts)), row = w * ch, out = Buffer.alloc(row * h);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (row + 1)], s = y * (row + 1) + 1, o = y * row;
    for (let i = 0; i < row; i++) {
      const a = i >= ch ? out[o + i - ch] : 0, b = y ? out[o + i - row] : 0, c = i >= ch && y ? out[o + i - row - ch] : 0; let v = raw[s + i];
      if (f === 1) v += a; else if (f === 2) v += b; else if (f === 3) v += (a + b) >> 1;
      else if (f === 4) { const q = a + b - c, pa = Math.abs(q - a), pb = Math.abs(q - b), pc = Math.abs(q - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      out[o + i] = v;
    }
  }
  return { w, h, at: (x, y) => { const i = y * row + x * ch; return [out[i], out[i + 1], out[i + 2]]; } };
}
// how much of the picture is one single colour (1: all of it)
export function plain(img) {
  const n = new Map(); let all = 0;
  for (let y = 2; y < img.h; y += 4) for (let x = 2; x < img.w; x += 4) { const [r, g, b] = img.at(x, y), k = (r >> 3 << 10) | (g >> 3 << 5) | (b >> 3); n.set(k, (n.get(k) || 0) + 1); all++; }
  return Math.max(...n.values()) / all;
}
// how much of the picture is different in another one of the same size
export function moved(a, b) {
  let d = 0, all = 0;
  for (let y = 1; y < a.h; y += 2) for (let x = 1; x < a.w; x += 2) { const p = a.at(x, y), q = b.at(x, y); if (Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) + Math.abs(p[2] - q[2]) > 24) d++; all++; }
  return d / all;
}
