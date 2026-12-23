/*
 * The story's own vehicles: cars of the fleet in somebody's colours. Bastion Security's truck and van, the van that carries the
 * wedding cake, and the wedding car with its tin cans. They drive like the kind they are made from (LIKE in js/vehicles.js).
 */
import { KINDS as BIG } from './big.mjs';
import { KINDS as HEAVY } from './heavy.mjs';
export const KINDS = {};

const stripe = (y, z0, z1, h, m) => ({ box: [(z0 + z1) / 2, y, Math.abs(z0 - z1), h], m });
KINDS.bastionTruck = Object.assign({}, BIG.pickup, { name: 'Bastion truck', color: '#6b7278', lightbar: null, any: false,
  marks: [{ text: 'BASTION', at: [0.33, 0.975], cw: 0.150, ch: 0.150, b: 0.031, m: 'decal' }, { text: 'SECURITY', at: [-1.98, 1.09], cw: 0.085, ch: 0.085, b: 0.017, m: 'decal' }, stripe(0.79, 1.22, -0.80, 0.030, 'orange'), { text: 'BASTION', on: 'tail', at: [0, 0.80], cw: 0.120, ch: 0.105, b: 0.023, m: 'decal' }] });

KINDS.bastionVan = Object.assign({}, HEAVY.van, { name: 'Bastion van', color: '#8d9094', any: false,
  marks: [{ text: 'BASTION', at: [-1.62, 1.175], cw: 0.215, ch: 0.200, b: 0.046, m: 'decal' }, { text: 'WE KEEP WHAT IS YOURS', at: [-1.62, 0.975], cw: 0.072, ch: 0.080, b: 0.014, m: 'decal' }, stripe(0.68, 0.38, -1.34, 0.036, 'orange'), { text: 'BASTION', on: 'tail', at: [0, 0.98], cw: 0.150, ch: 0.140, b: 0.029, m: 'decal' }] });

KINDS.cakeVan = Object.assign({}, HEAVY.van, { name: 'Cake van', color: '#f1efe8', any: false,
  marks: [{ text: 'THIRD TIER', at: [-1.60, 1.19], cw: 0.150, ch: 0.170, b: 0.030, m: 'red' }, { text: 'WEDDING CAKES', at: [-1.60, 0.98], cw: 0.092, ch: 0.092, b: 0.016, m: 'teal' }, stripe(0.68, 0.38, -1.34, 0.045, 'teal'), { text: 'CAKE ON BOARD', on: 'tail', at: [0, 0.98], cw: 0.108, ch: 0.105, b: 0.019, m: 'teal' }] });

KINDS.weddingCar = Object.assign({}, BIG.blackcar, { name: 'Wedding car', color: '#f4f1ea', any: false,
  marks: [{ text: 'JUST MARRIED', on: 'tail', at: [0, 0.715], cw: 0.072, ch: 0.058, b: 0.011, m: 'redpaint' }],
  more(b, H, B, near, t) {
    if (BIG.blackcar.more) BIG.blackcar.more(b, H, B, near, t);
    // two ribbons over the bonnet to a bow on the nose
    const w = 0.030, up = (x, z) => { const q = b.atTop(z, x); return [x, q.p[1] + 0.010, z]; };
    for (const s of [1, -1]) { const R = []; for (let i = 0; i <= 14; i++) { const k = i / 14, x = s * (0.70 * (1 - k) + 0.03 * k), z = 1.35 + k * (2.30 - 1.35); R.push([up(x - w, z), up(x + w, z)]); } B.group(); B.sheet(R, 'redpaint', true); }
    const c = up(0, 2.31); for (const s of [1, -1]) B.tube([[c[0], c[1] + 0.012, c[2]], [s * 0.10, c[1] + 0.055, c[2] + 0.01], [s * 0.15, c[1] + 0.030, c[2]], [s * 0.10, c[1] + 0.008, c[2] - 0.01], [c[0], c[1] + 0.012, c[2]]], 0.014, near ? 6 : 4, 'redpaint'); B.rbox(0.05, 0.04, 0.05, 0.015, 'redpaint', t.place(0, c[1] + 0.02, c[2]), 1);
    // eleven tin cans on strings
    const z0 = -2.72; for (let i = 0; i < 11; i++) { const x = (i - 5) * 0.115 + Math.sin(i * 5.1) * 0.03, l = 0.42 + ((i * 7) % 5) * 0.16, x1 = x * 1.25, z = z0 - l; if (near) B.tube([[x * 0.6, 0.33, z0 + 0.04], [x, 0.12, z0 - l * 0.45], [x1, 0.045, z + 0.05]], 0.003, 3, 'decalw'); B.tube([[x1, 0.036, z + 0.05], [x1 + Math.sin(i * 3.7) * 0.05, 0.036, z - 0.05]], 0.034, near ? 12 : 6, i % 3 ? 'steel' : 'redpaint'); }
  } });
