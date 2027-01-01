/*
 * What cars are made of: name: [colour, roughness, metal (0 or 1), lacquer (0 to 1), lamp group]. The number of a material is its place in
 * this list; the game reads the table from fleet.json. paint: the car's own colour. Lamp groups (what switches them on is cars.js's):
 * 1 headlamp 2 day light 3 tail 4 brake 5 reverse 6 left indicator 7 right indicator 8 inside 9 siren red 10 siren blue 11 roof sign 12 sidelight
 */
const M = {
  paint: ['#ffffff', 0.5, 0, 1, 0], white: ['#e9e9e6', 0.5, 0, 1, 0], black: ['#0b0c0d', 0.4, 0, 1, 0], navy: ['#14264a', 0.5, 0, 1, 0], yellow: ['#f0a90d', 0.5, 0, 1, 0], red: ['#a51518', 0.5, 0, 1, 0], sky: ['#3f8fd0', 0.5, 0, 1, 0],
  gloss: ['#0a0b0c', 0.12, 0, 0.4, 0], clad: ['#232527', 0.68, 0, 0, 0], under: ['#101112', 0.95, 0, 0, 0], well: ['#0c0d0d', 0.98, 0, 0, 0], hole: ['#050606', 0.9, 0, 0, 0], rubber: ['#131415', 0.8, 0, 0, 0],
  chrome: ['#dfe3e6', 0.1, 1, 0, 0], satin: ['#a9adb0', 0.34, 1, 0, 0], steel: ['#7b7f83', 0.42, 1, 0, 0], iron: ['#35383a', 0.6, 1, 0, 0], alloy: ['#a7abaf', 0.3, 1, 0.3, 0], alloydark: ['#2b2e31', 0.35, 1, 0.5, 0], machined: ['#c9cccf', 0.22, 1, 0.3, 0],
  tyre: ['#1d1e1f', 0.88, 0, 0, 0], tread: ['#161717', 0.95, 0, 0, 0], farrim: ['#5d6063', 0.4, 1, 0, 0], disc: ['#8b8d90', 0.3, 1, 0, 0], caliper: ['#3b3d40', 0.5, 0, 0, 0],
  bowl: ['#15171a', 0.35, 0, 0.3, 0], reflector: ['#e3e7ea', 0.12, 1, 0, 1], projector: ['#c4d2dc', 0.04, 0, 1, 1], drl: ['#eef3f6', 0.3, 0, 0, 2],
  tailred: ['#7d0b0e', 0.25, 0, 0.6, 3], brake: ['#96090c', 0.25, 0, 0.6, 4], reverse: ['#dfe2e2', 0.2, 0, 0.6, 5], indL: ['#d8761a', 0.25, 0, 0.6, 6], indR: ['#d8761a', 0.25, 0, 0.6, 7], reflex: ['#8c1013', 0.3, 0, 0.5, 0], side: ['#c96a17', 0.3, 0, 0.5, 12],
  dash: ['#1b1c1e', 0.75, 0, 0, 0], trim: ['#2b2c2e', 0.7, 0, 0, 0], roofing: ['#8f8d87', 0.95, 0, 0, 0], carpet: ['#151516', 1, 0, 0, 0], leather: ['#1f1f21', 0.5, 0, 0, 0], cloth: ['#3a3b3e', 0.92, 0, 0, 0], tan: ['#7c5c3d', 0.55, 0, 0, 0], vinyl: ['#26282a', 0.45, 0, 0, 0], screen: ['#1c4a63', 0.12, 0, 0, 8], belt: ['#29292b', 0.9, 0, 0, 0],
  // (the last three: a number of its own for every car, written by the shader: private, taxi, city)
  plateno: ['#e8dfb8', 0.5, 0, 0, 13], platetaxi: ['#e8dfb8', 0.5, 0, 0, 14], platecity: ['#e8dfb8', 0.5, 0, 0, 15],
  plate: ['#e8dfb8', 0.5, 0, 0, 16], ink: ['#16233f', 0.5, 0, 0, 0], band: ['#c78a16', 0.5, 0, 0, 0], decal: ['#111214', 0.55, 0, 0, 0], decalw: ['#ececea', 0.55, 0, 0, 0], sign: ['#f4eccb', 0.4, 0, 0, 11], sirenred: ['#a81216', 0.15, 0, 0.8, 9], sirenblue: ['#1a45a8', 0.15, 0, 0.8, 10], sirenbase: ['#1a1b1d', 0.4, 0, 0, 0], partition: ['#4b4e50', 0.5, 0, 0, 0],
  dest: ['#f7a93a', 0.4, 0, 0, 11], poster: ['#d8cfae', 0.6, 0, 0, 0], teal: ['#1c7c86', 0.5, 0, 0.8, 0], redpaint: ['#a01316', 0.45, 0, 1, 0], hiviz: ['#c9d21c', 0.4, 0, 0.2, 0], cityblue: ['#1d4f8f', 0.5, 0, 0.9, 0],
  wood: ['#7b6246', 0.8, 0, 0, 0], ribbed: ['#b9bcbd', 0.42, 1, 0, 0], boxwhite: ['#dcdcd6', 0.55, 0, 0.25, 0], green: ['#1f5b3c', 0.5, 0, 0.7, 0], orange: ['#d95d14', 0.5, 0, 0.7, 0], cream: ['#dfd6bd', 0.5, 0, 0.6, 0], farglass: ['#0c1213', 0.04, 0, 0.7, 0], farlamp: ['#8d9498', 0.12, 0, 1, 1],
  // these are drawn as clear glass (in the second pass): colour, roughness, how much of what is behind it hides, tint group
  glass: ['#0d1312', 0.02, 0, 0.42, 20], privacy: ['#060807', 0.02, 0, 0.86, 20], lens: ['#dfe6ea', 0.03, 0, 0.1, 21], lensred: ['#8a0a0d', 0.06, 0, 0.72, 22], shade: ['#000000', 1, 0, 1, 23],
  // new ones at the end only: the baked files know these by their number
  satinwhite: ['#f3f1ec', 0.45, 0, 0.2, 0], gel: ['#e9e7e0', 0.28, 0, 0.8, 0], teak: ['#86602f', 0.62, 0, 0.1, 0], cushion: ['#dcd7ca', 0.62, 0, 0.12, 0], navyvinyl: ['#1c2b3d', 0.55, 0, 0.12, 0], navred: ['#c01018', 0.2, 0, 0.6, 0], navgreen: ['#0f8a4a', 0.2, 0, 0.6, 0],
  tipyellow: ['#d9a514', 0.5, 0, 0.1, 0],
  pink: ['#e58aa6', 0.5, 0, 0.5, 0], mint: ['#7fc9b4', 0.5, 0, 0.5, 0], waffle: ['#b9772f', 0.75, 0, 0, 0], tagviolet: ['#5a2f96', 0.55, 0, 0.1, 0], tagsilver: ['#b4b8bb', 0.38, 0.6, 0, 0]
};
export const NAMES = Object.keys(M), TABLE = NAMES.map(n => [n, ...M[n]]), ID = Object.fromEntries(NAMES.map((n, i) => [n, i])), CLEAR = new Set(['glass', 'privacy', 'lens', 'lensred', 'shade']);
