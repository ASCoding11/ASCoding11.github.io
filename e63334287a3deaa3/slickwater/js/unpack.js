/*
 * Unpacks a piece of an mp3, so that a pack of sounds can stay packed (js/audio.js). Unpacked whole, the sounds of a street, a chase and the radio are over 200 MB.
 *
 *   U = RP.Unpack      U.open(ArrayBuffer) -> file { hz, ch, n, spf } or null when this is no mp3 with frames of a steady length
 *   U.tune(file, at)   once: file has a click `at` seconds in; finds how many samples this browser's decoder comes late. Promise: false when it can't be told (then whole files are the way)
 *   U.cut(file, t, d, hz, x) -> Promise of an AudioBuffer of exactly d seconds from t on, at hz (or a little less at the end of the file). x: { in, out } seconds, faded at the ends
 *
 * An mp3 is a row of frames of 24 to 36 ms. A frame leans on bits of the ones before it (at most 511 bytes back) and on their sound: a few more than wanted are given to
 * the decoder and what they gave is thrown away. Where the wanted part lies is counted from the end, because a decoder may leave out a first frame it can't make sense of.
 */
(function () {
  'use strict';
  var RP = window.RP = window.RP || {}, U = RP.Unpack = { late: 1105, cuts: 0 }, decs = {};
  var KB = { 3: [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320], 2: [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160] }, HZ = [44100, 48000, 32000];
  U.open = function (buf) {
    var b = new Uint8Array(buf), i = 0, at = [], h = null; if (b[0] === 73 && b[1] === 68 && b[2] === 51) i = 10 + (b[6] << 21 | b[7] << 14 | b[8] << 7 | b[9]);
    while (i + 4 < b.length) {
      if (b[i] !== 255 || (b[i + 1] & 0xe6) !== 0xe2) break; var v = b[i + 1] >> 3 & 3, k = b[i + 2] >> 4, s = b[i + 2] >> 2 & 3; if (v === 1 || s === 3 || !k || k === 15) break;
      var hz = HZ[s] / (v === 3 ? 1 : v === 2 ? 2 : 4), spf = v === 3 ? 1152 : 576, len = Math.floor(spf / 8 * KB[v === 3 ? 3 : 2][k] * 1000 / hz) + (b[i + 2] >> 1 & 1); if (!h) h = { hz: hz, spf: spf, ch: b[i + 3] >> 6 === 3 ? 1 : 2, len: len };
      if (!at.length) { var q = i + 4 + (v === 3 ? h.ch === 1 ? 17 : 32 : h.ch === 1 ? 9 : 17), w = String.fromCharCode(b[q], b[q + 1], b[q + 2], b[q + 3]); if (!h.tag && (w === 'Info' || w === 'Xing')) { h.tag = true; i += len; continue; } }      // (a first frame that holds no sound, only facts about the file)
      at.push(i); i += len;
    }
    if (at.length < 8) return null; at.push(Math.min(i, b.length)); return { b: buf, at: new Uint32Array(at), n: at.length - 1, hz: h.hz, spf: h.spf, ch: h.ch, pre: Math.ceil(511 / h.len) + 3 };
  };
  function decoder(hz) { if (decs[hz]) return decs[hz]; try { return decs[hz] = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, hz); } catch (e) { return RP.Audio && RP.Audio.ctx; } }
  function decode(bytes, hz) { var D = decoder(hz); return new Promise(function (ok, no) { var q = D.decodeAudioData(bytes, ok, no); if (q && q.catch) q.catch(no); }); }
  // frames a to e: the sound, and where in it the first sample of frame a would be
  function frames(f, a, e, hz) { return decode(f.b.slice(f.at[a], f.at[e]), hz).then(function (B) { return { B: B, at: B.length - (e - a) * f.spf * B.sampleRate / f.hz }; }); }
  U.tune = function (f, at) {
    return frames(f, 0, Math.min(f.n, Math.ceil((at + 0.2) * f.hz / f.spf) + 2), f.hz).then(function (r) {
      var d = r.B.getChannelData(0), i = 0, e = Math.min(d.length, (at + 0.2) * f.hz); if (r.B.sampleRate !== f.hz) return false; while (i < e && Math.abs(d[i]) < 0.3) i++; if (i >= e) return false;
      U.late = Math.round(i - r.at - at * f.hz); return U.late >= 0 && U.late < 3 * f.spf;
    }, function () { return false; });
  };
  U.cut = function (f, t, d, hz, x) {
    var p = t * f.hz + U.late, a = Math.max(0, Math.floor(p / f.spf) - f.pre), e = Math.min(f.n, Math.ceil((p + d * f.hz) / f.spf) + 2); if (a >= e) return Promise.reject(new Error('past the end')); U.cuts++;
    return frames(f, a, e, hz).then(function (r) {
      var B = r.B, q = B.sampleRate, i = Math.round(r.at + (p - a * f.spf) * q / f.hz), n = Math.min(Math.round(d * q), B.length - i), c, k, y; if (n < 1) throw new Error('nothing there');
      var O = RP.Audio.ctx.createBuffer(B.numberOfChannels, n, q);
      for (c = 0; c < B.numberOfChannels; c++) {
        y = O.getChannelData(c); if (i >= 0) y.set(B.getChannelData(c).subarray(i, i + n)); else y.set(B.getChannelData(c).subarray(0, n + i), -i);
        if (x) { var fi = Math.round((x.in || 0) * q), fo = Math.round((x.out || 0) * q); for (k = 0; k < fi && k < n; k++) y[k] *= k / fi; for (k = 0; k < fo && k < n; k++) y[n - 1 - k] *= k / fo; }
      }
      return O;
    });
  };
})();
