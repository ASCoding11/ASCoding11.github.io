/*
 * Starving Trials: the animals (wolves, boars, deer and the hunting pack's hounds).
 *
 * Like the contenders (body.js), each animal is a skinned mesh modelled here in code, with no model files: a body
 * lofted from cross-sections (a deep chest, a tucked-up waist, haunches; a boar's high shoulders and bristle crest), a
 * neck, a head with a jaw that opens, eyes, a nose and ears that turn, legs in three parts ending in paws or cloven
 * hooves, and a tail in two. Colour is painted per corner: a wolf's dark saddle and cream belly and muzzle, a deer's
 * white belly, throat, eye rings and tail, the hounds' black coat with rust points and an iron collar, a boar's
 * grizzled bristles and pale tusks. About half the deer are stags with antlers.
 *
 * Every animal has 21 bones: pelvis, chest, neck, head, jaw, two in the tail, two ears and three in each leg.
 * solve() runs each simulation step and places the body, the neck and the head (the hit boxes are still the old two,
 * head and body, so what a blade or an arrow hits does not depend on the look). pose() runs only for animals being
 * drawn: each foot is planted in turn and stays put on the ground while the body passes over it (a walk, a trot, then
 * a gallop as the animal speeds up), it finds the ground under it, the back flexes and the body rocks in the gallop,
 * the jaw opens to bite or pant, the ears prick or pin back, the tail hangs, streams, flags or swishes, and a dead
 * animal lies on its side with its legs limp.
 */
(function () {
  'use strict';
  const HK = window.HK, col = HK.col, clamp = HK.clamp, lerp = HK.lerp, smooth = HK.smooth;
  const Fa = HK.Fauna = { hiDist: 26, layers: 0, list: [] };   // (layers: how many the coats of the nearest animals have, 0 for none; main.js)
  // bones
  const PEL = 0, CHE = 1, NEK = 2, HED = 3, JAW = 4, TA1 = 5, TA2 = 6, EAL = 7, EAR = 8, LEG = 9, NB = 21;
  // colour regions (each species has its own palette in this order)
  const COAT = 0, LIGHT = 1, DARK = 2, NOSE = 3, INNER = 4, IRIS = 5, EYE = 6, MOUTH = 7, TUSK = 8, HORN = 9, METAL = 10, MANE = 11;
  // how far the lowest bone of a planted leg leans: front (the wrist a little ahead of the foot), hind (hock behind)
  const TH_F = 0.08, TH_H = 0.35;
  const TAU = Math.PI * 2;

  // ------------------------------------------------------------------ species
  // Sizes that set the hit boxes (height, length, body width, head size, snout, neck, tail) come from Rig.ANIMALS; the
  // rest is the look and the way it moves. Torso rows run from the rump to the chest: [along (-1 at the hips, 1 at the
  // shoulders), height off the line of the back, half width, height above, depth below] in body widths. Neck rows:
  // [along the neck (0 at its base, 1 at the head), half width, crest, throat] in metres. Leg rows: [along the leg (0
  // at the top, 1 at the elbow or knee, 2 at the wrist or hock, 3 at the ground), half width, front, back]. Tail rows:
  // [along, half width, top, underside].
  const SP = {
    wolf: {
      pal: [0x928d87, 0xdfd4bd, 0x4a4850, 0x121112, 0xa88f7c, 0xb9822a, 0x090808, 0x6a2a2c, 0xece6d8, 0x000000, 0x000000, 0x777a80],
      fur: { body: 0.04, neck: 0.066, leg: 0.034, tail: 0.06, skull: 0.014, cheek: 0.05, hair: [9, 1] },
      nb: [0.06, 0.05], foot: 0.27, walkC: 1.25, runC: 2.5, lift: 0.075, rock: 0.04, flex: 0.1, noise: 0.07, pinch: 0.22,
      gallop: [0.5, 0.6, 0, 0.1], runEl: -0.5, runHp: 0.18, nod: 0.05, grazeEl: -0.75, grazeHp: -1.0, biteEl: -0.25, biteHp: 0.1, jawBite: 0.62, pant: 0.16,
      torso: [[-1.48, -0.3, 0.18, 0.18, 0.22], [-1.38, -0.22, 0.46, 0.4, 0.5], [-1.18, -0.16, 0.66, 0.5, 0.66], [-0.85, -0.12, 0.66, 0.5, 0.6], [-0.45, -0.1, 0.64, 0.52, 0.62],
        [-0.05, -0.08, 0.7, 0.54, 0.82], [0.35, -0.06, 0.76, 0.56, 1.04], [0.72, -0.04, 0.76, 0.58, 1.16], [1.02, -0.04, 0.72, 0.6, 1.14], [1.28, -0.12, 0.6, 0.54, 1.0],
        [1.45, -0.26, 0.4, 0.38, 0.72], [1.56, -0.36, 0.12, 0.14, 0.28]],
      neck: [[-0.25, 0.112, 0.11, 0.15], [0.0, 0.104, 0.104, 0.14], [0.35, 0.092, 0.092, 0.115], [0.7, 0.078, 0.08, 0.09], [0.95, 0.065, 0.066, 0.07], [1.12, 0.05, 0.05, 0.05]],
      legF: [[0, 0.058, 0.068, 0.068], [0.45, 0.044, 0.05, 0.055], [0.85, 0.032, 0.032, 0.047], [1.05, 0.029, 0.03, 0.035], [1.5, 0.025, 0.027, 0.024], [1.92, 0.021, 0.022, 0.021], [2.3, 0.018, 0.02, 0.017], [2.72, 0.019, 0.022, 0.02]],
      legH: [[0, 0.068, 0.078, 0.078], [0.4, 0.056, 0.074, 0.084], [0.85, 0.037, 0.044, 0.045], [1.05, 0.031, 0.034, 0.04], [1.45, 0.027, 0.026, 0.04], [1.92, 0.02, 0.02, 0.03],
        [2.08, 0.019, 0.02, 0.024], [2.45, 0.017, 0.019, 0.017], [2.75, 0.019, 0.021, 0.019]],
      paw: [0.027, 0.021, 0.039, 0.02],
      tail: [0.035, 0.12, -1.1, -1.3, 0.45],
      tailR: [[0, 0.03, 0.03, 0.03], [0.08, 0.038, 0.04, 0.036], [0.3, 0.05, 0.052, 0.046], [0.55, 0.054, 0.054, 0.05], [0.78, 0.045, 0.045, 0.042], [0.92, 0.03, 0.03, 0.028], [1.0, 0.006, 0.006, 0.006]],
      // head, in the head's own axes (x left, y up through the crown, z along the face from the head joint)
      skull: [0.006, -0.016, 0.084, 0.078, 0.094], cheek: null,
      muz: [[-0.02, -0.01, 0.06, 0.056, 0.05], [0.03, -0.014, 0.05, 0.047, 0.042], [0.08, -0.019, 0.039, 0.037, 0.034], [0.125, -0.022, 0.03, 0.03, 0.029], [0.164, -0.024, 0.023, 0.025, 0.023]],
      nose: [-0.004, 0.172, 0.02, 0.016, 0.014],
      jaw: [-0.045, -0.025], jawS: [[-0.01, 0.0, 0.042, 0.014, 0.026], [0.06, 0.004, 0.034, 0.014, 0.021], [0.12, 0.008, 0.025, 0.012, 0.016], [0.155, 0.012, 0.017, 0.009, 0.011]],
      eye: [0.041, 0.026, 0.062, 0.0118], teeth: true,
      ear: [0.042, 0.062, -0.036], earDir: [0.3, 1, -0.12], earLen: 0.086, earW: 0.031, earT: 0.012, earProf: [1, 0.95, 0.68, 0.34, 0.04]
    },
    hound: {
      fur: { body: 0, neck: 0, leg: 0, tail: 0, skull: 0, cheek: 0, hair: [14, 0.42] }, gloss: [0.11, 13],
      pal: [0x1f1d1e, 0x8f4a26, 0x0d0c0c, 0x0b0a0a, 0x5b3b30, 0x6a3c18, 0x060505, 0x5e2427, 0xe8e2d2, 0x000000, 0x8c8f94, 0x3b2a1e],
      nb: [0.06, 0.05], foot: 0.27, walkC: 1.3, runC: 2.7, lift: 0.085, rock: 0.045, flex: 0.11, noise: 0.05, pinch: 0.25,
      gallop: [0.5, 0.6, 0, 0.1], runEl: -0.45, runHp: 0.16, nod: 0.05, grazeEl: -0.7, grazeHp: -0.9, biteEl: -0.25, biteHp: 0.1, jawBite: 0.62, pant: 0.18,
      torso: [[-1.48, -0.3, 0.18, 0.18, 0.22], [-1.38, -0.22, 0.44, 0.4, 0.48], [-1.18, -0.16, 0.6, 0.48, 0.6], [-0.85, -0.12, 0.56, 0.46, 0.5], [-0.45, -0.1, 0.56, 0.48, 0.55],
        [-0.05, -0.08, 0.64, 0.5, 0.84], [0.35, -0.06, 0.7, 0.52, 1.1], [0.72, -0.04, 0.7, 0.54, 1.2], [1.02, -0.04, 0.66, 0.56, 1.16], [1.28, -0.12, 0.56, 0.52, 1.0],
        [1.45, -0.26, 0.38, 0.38, 0.72], [1.56, -0.36, 0.12, 0.14, 0.28]],
      neck: [[-0.25, 0.098, 0.1, 0.13], [0.0, 0.088, 0.09, 0.115], [0.4, 0.07, 0.072, 0.085], [0.75, 0.06, 0.06, 0.068], [1.0, 0.056, 0.054, 0.058], [1.12, 0.046, 0.044, 0.046]],
      legF: [[0, 0.056, 0.066, 0.066], [0.45, 0.042, 0.048, 0.052], [0.85, 0.03, 0.03, 0.044], [1.05, 0.027, 0.028, 0.032], [1.5, 0.023, 0.025, 0.022], [1.92, 0.019, 0.02, 0.019], [2.3, 0.017, 0.018, 0.016], [2.72, 0.018, 0.02, 0.019]],
      legH: [[0, 0.066, 0.076, 0.076], [0.4, 0.054, 0.072, 0.082], [0.85, 0.035, 0.042, 0.043], [1.05, 0.029, 0.032, 0.038], [1.45, 0.025, 0.024, 0.038], [1.92, 0.019, 0.019, 0.028],
        [2.08, 0.018, 0.019, 0.022], [2.45, 0.016, 0.018, 0.016], [2.75, 0.018, 0.02, 0.018]],
      paw: [0.026, 0.02, 0.037, 0.02],
      tail: [0.04, 0.12, -0.75, -0.9, 0.45],
      tailR: [[0, 0.026, 0.026, 0.026], [0.12, 0.024, 0.024, 0.024], [0.5, 0.018, 0.018, 0.018], [0.85, 0.011, 0.011, 0.011], [1.0, 0.003, 0.003, 0.003]],
      skull: [0.008, -0.018, 0.078, 0.076, 0.092], cheek: null,
      muz: [[-0.02, -0.008, 0.056, 0.054, 0.048], [0.04, -0.012, 0.046, 0.044, 0.04], [0.1, -0.017, 0.036, 0.034, 0.033], [0.15, -0.02, 0.028, 0.028, 0.028], [0.193, -0.022, 0.022, 0.024, 0.023]],
      nose: [-0.003, 0.2, 0.02, 0.016, 0.014],
      jaw: [-0.046, -0.025], jawS: [[-0.01, 0.0, 0.04, 0.014, 0.024], [0.07, 0.004, 0.032, 0.014, 0.02], [0.14, 0.008, 0.023, 0.012, 0.015], [0.185, 0.012, 0.016, 0.009, 0.011]],
      eye: [0.04, 0.027, 0.064, 0.0112], teeth: true, collar: 0.42, brows: true,
      ear: [0.04, 0.064, -0.03], earDir: [0.22, 1, -0.06], earLen: 0.072, earW: 0.026, earT: 0.01, earProf: [1, 0.92, 0.62, 0.3, 0.04]
    },
    deer: {
      fur: { body: 0.013, neck: 0.024, leg: 0.012, tail: 0.034, skull: 0.007, cheek: 0.008, hair: [12, 0.75] }, gloss: [0.03, 9],
      pal: [0xa97a4c, 0xf0e8da, 0x2a221b, 0x121010, 0xd8c8b8, 0x2a1a10, 0x0a0806, 0x5a3030, 0xe8e0d0, 0xc9b48e, 0x000000, 0x8d6946],
      nb: [0.12, 0.06], foot: 0.36, walkC: 1.4, runC: 3.1, lift: 0.12, rock: 0.07, flex: 0.12, noise: 0.05, pinch: 0.12,
      gallop: [0.5, 0.56, 0, 0.06], runEl: -0.12, runHp: 0.12, nod: 0.04, grazeEl: -1.38, grazeHp: -1.45, biteEl: 0, biteHp: 0, jawBite: 0, pant: 0,
      torso: [[-1.44, -0.36, 0.2, 0.22, 0.26], [-1.34, -0.26, 0.54, 0.42, 0.6], [-1.12, -0.18, 0.72, 0.48, 0.82], [-0.78, -0.15, 0.74, 0.48, 0.86], [-0.38, -0.13, 0.76, 0.48, 0.96],
        [0.05, -0.1, 0.8, 0.48, 1.06], [0.45, -0.07, 0.8, 0.52, 1.16], [0.8, -0.05, 0.76, 0.56, 1.2], [1.05, -0.08, 0.68, 0.56, 1.14], [1.25, -0.2, 0.58, 0.5, 0.98],
        [1.39, -0.34, 0.38, 0.34, 0.68], [1.48, -0.44, 0.12, 0.12, 0.22]],
      neck: [[-0.2, 0.105, 0.09, 0.15], [0.0, 0.098, 0.085, 0.14], [0.25, 0.08, 0.07, 0.11], [0.55, 0.066, 0.058, 0.085], [0.8, 0.058, 0.052, 0.07], [0.95, 0.054, 0.05, 0.062], [1.02, 0.044, 0.04, 0.048]],
      legF: [[0, 0.058, 0.068, 0.068], [0.45, 0.041, 0.049, 0.049], [0.85, 0.029, 0.03, 0.041], [1.05, 0.025, 0.026, 0.031], [1.5, 0.021, 0.023, 0.019], [1.95, 0.016, 0.018, 0.017],
        [2.4, 0.013, 0.015, 0.013], [2.78, 0.0135, 0.016, 0.015], [2.92, 0.0125, 0.014, 0.012]],
      legH: [[0, 0.068, 0.078, 0.078], [0.4, 0.056, 0.068, 0.083], [0.85, 0.034, 0.039, 0.044], [1.05, 0.029, 0.03, 0.035], [1.45, 0.024, 0.022, 0.034], [1.92, 0.016, 0.016, 0.025],
        [2.05, 0.015, 0.016, 0.019], [2.45, 0.013, 0.015, 0.013], [2.8, 0.0135, 0.016, 0.015], [2.92, 0.0125, 0.014, 0.012]],
      hoof: [0.016, 0.021, 0.025, 0.01], dew: true,
      tail: [0.0, 0.14, -1.25, -1.35, 0.5],
      tailR: [[0, 0.03, 0.014, 0.016], [0.25, 0.04, 0.016, 0.02], [0.6, 0.042, 0.015, 0.02], [0.88, 0.03, 0.012, 0.015], [1.0, 0.008, 0.006, 0.006]],
      skull: [0.012, -0.014, 0.064, 0.066, 0.08], cheek: null,
      muz: [[-0.02, -0.002, 0.054, 0.054, 0.054], [0.03, -0.008, 0.046, 0.044, 0.046], [0.08, -0.014, 0.036, 0.034, 0.036], [0.12, -0.02, 0.028, 0.028, 0.03], [0.148, -0.023, 0.023, 0.024, 0.024]],
      nose: [-0.012, 0.152, 0.02, 0.017, 0.012],
      jaw: [-0.04, -0.012], jawS: [[-0.005, -0.002, 0.032, 0.01, 0.02], [0.06, -0.006, 0.024, 0.01, 0.016], [0.13, -0.005, 0.016, 0.008, 0.011]],
      eye: [0.052, 0.02, 0.036, 0.0155],
      ear: [0.036, 0.05, -0.046], earDir: [0.8, 0.62, -0.18], earLen: 0.13, earW: 0.034, earT: 0.008, earProf: [0.5, 1, 0.95, 0.62, 0.06]
    },
    // the stampede's wild oxen (arena.js): heavy, deep-chested, high at the withers, with long horns that sweep out
    // and forward. Cows are red-brown; bulls ("stag") are near black with a pale stripe down the back, a pale curly
    // forelock and bigger horns. Both have a pale ring round the muzzle.
    ox: {
      fur: { body: 0, neck: 0, leg: 0, tail: 0, skull: 0, cheek: 0, hair: [6, 0.8] }, gloss: [0.05, 9],
      pal: [0x5e3b24, 0xd3bd98, 0x17110e, 0x2b2321, 0x7a5844, 0x1c120c, 0x070505, 0x4d2b2b, 0xe6dcc6, 0xdccfb2, 0x000000, 0x8a5a36],
      palS: [0x3a2a21, 0xc4ad86, 0x0f0c0a, 0x2b2321, 0x6a4c3a, 0x1c120c, 0x070505, 0x4d2b2b, 0xe6dcc6, 0xdccfb2, 0x000000, 0xa88458],
      nb: [0.15, 0.1], foot: 0.3, walkC: 1.9, runC: 3.9, lift: 0.13, rock: 0.07, flex: 0.06, noise: 0.06, pinch: 0.1,
      gallop: [0.5, 0.6, 0, 0.1], runEl: -0.2, runHp: -0.12, nod: 0.05, grazeEl: -1.0, grazeHp: -1.1, biteEl: 0, biteHp: 0, jawBite: 0.2, pant: 0.12,
      torso: [[-1.48, -0.25, 0.22, 0.22, 0.3], [-1.38, -0.16, 0.6, 0.42, 0.8], [-1.16, -0.08, 0.84, 0.48, 1.15], [-0.82, -0.05, 0.9, 0.5, 1.38], [-0.42, -0.03, 0.96, 0.5, 1.6],
        [0.02, -0.02, 1.0, 0.52, 1.74], [0.42, 0.0, 0.98, 0.6, 1.86], [0.78, 0.02, 0.94, 0.74, 1.9], [1.04, 0.0, 0.88, 0.76, 1.84], [1.26, -0.1, 0.78, 0.66, 1.6],
        [1.42, -0.26, 0.56, 0.44, 1.1], [1.52, -0.38, 0.2, 0.18, 0.4]],
      neck: [[-0.25, 0.2, 0.2, 0.3], [0.0, 0.19, 0.19, 0.28], [0.3, 0.17, 0.16, 0.24], [0.6, 0.15, 0.14, 0.18], [0.85, 0.13, 0.12, 0.14], [1.0, 0.115, 0.11, 0.115], [1.08, 0.09, 0.09, 0.09]],
      legF: [[0, 0.1375, 0.15, 0.15], [0.45, 0.1063, 0.1125, 0.1187], [0.85, 0.075, 0.075, 0.0875], [1.05, 0.0719, 0.0747, 0.0834], [1.5, 0.0604, 0.0646, 0.0575], [1.95, 0.0517, 0.0546, 0.0517],
        [2.4, 0.0431, 0.046, 0.0431], [2.78, 0.046, 0.0489, 0.046], [2.92, 0.0431, 0.046, 0.0403]],
      legH: [[0, 0.1586, 0.1708, 0.1708], [0.4, 0.1342, 0.1586, 0.183], [0.85, 0.0854, 0.0915, 0.1037], [1.05, 0.0772, 0.0814, 0.0926], [1.45, 0.0645, 0.0618, 0.0869], [1.92, 0.0491, 0.0505, 0.0674],
        [2.05, 0.0463, 0.0491, 0.0561], [2.45, 0.0421, 0.0448, 0.0421], [2.8, 0.0448, 0.0477, 0.0448], [2.92, 0.0421, 0.0448, 0.0393]],
      hoof: [0.036, 0.038, 0.05, 0.018], dew: true,
      tail: [0.05, 0.12, -1.4, -1.52, 0.55],
      tailR: [[0, 0.04, 0.035, 0.035], [0.12, 0.028, 0.026, 0.026], [0.5, 0.018, 0.018, 0.018], [0.78, 0.015, 0.015, 0.015], [0.84, 0.03, 0.03, 0.03], [0.95, 0.036, 0.036, 0.036], [1.0, 0.004, 0.004, 0.004]],
      skull: [0.02, 0.0, 0.13, 0.115, 0.15], cheek: [0.065, -0.04, 0.06, 0.065, 0.08, 0.12],
      muz: [[0.0, -0.01, 0.115, 0.11, 0.115], [0.08, -0.02, 0.1, 0.092, 0.104], [0.16, -0.03, 0.09, 0.078, 0.092], [0.24, -0.038, 0.085, 0.07, 0.083], [0.3, -0.042, 0.083, 0.064, 0.076], [0.345, -0.044, 0.074, 0.058, 0.064]],
      nose: [-0.03, 0.35, 0.078, 0.052, 0.034],
      jaw: [-0.095, 0.0], jawS: [[0.0, 0.0, 0.086, 0.022, 0.05], [0.1, 0.004, 0.075, 0.02, 0.045], [0.2, 0.008, 0.066, 0.018, 0.036], [0.28, 0.01, 0.057, 0.016, 0.028]],
      eye: [0.12, 0.035, 0.055, 0.022], horns: true,
      ear: [0.125, 0.05, -0.065], earDir: [1, -0.08, -0.15], earLen: 0.15, earW: 0.05, earT: 0.012, earProf: [0.55, 1, 0.9, 0.55, 0.06]
    },
    boar: {
      fur: { body: 0.034, neck: 0.044, leg: 0.022, tail: 0.02, skull: 0.018, cheek: 0.026, crest: 0.05, hair: [7.5, 1] },
      pal: [0x4c3d32, 0x8b7459, 0x1f1814, 0x8a6a5e, 0x3a2e28, 0x2a1a10, 0x0a0806, 0x4a2626, 0xe8dec6, 0x000000, 0x000000, 0x1e1713],
      nb: [0.06, 0.06], foot: 0.22, walkC: 0.95, runC: 2.0, lift: 0.06, rock: 0.035, flex: 0.06, noise: 0.13, pinch: 0.08,
      gallop: [0.5, 0.62, 0, 0.12], runEl: -0.1, runHp: 0.05, nod: 0.03, grazeEl: -0.62, grazeHp: -0.85, biteEl: -0.35, biteHp: -0.2, jawBite: 0.3, pant: 0,
      muscle: 0.8,
      torso: [[-1.42, -0.14, 0.22, 0.24, 0.28], [-1.32, -0.09, 0.44, 0.44, 0.54], [-1.1, -0.05, 0.56, 0.55, 0.72], [-0.75, -0.02, 0.6, 0.6, 0.86], [-0.35, 0, 0.62, 0.62, 0.94],
        [0.05, 0, 0.64, 0.68, 0.98], [0.45, 0, 0.64, 0.78, 0.98], [0.8, -0.02, 0.62, 0.88, 0.96], [1.05, -0.06, 0.58, 0.86, 0.9], [1.3, -0.1, 0.52, 0.72, 0.8],
        [1.48, -0.14, 0.42, 0.55, 0.62], [1.62, -0.16, 0.26, 0.32, 0.4]],
      neck: [[-0.3, 0.15, 0.2, 0.2], [0.0, 0.148, 0.19, 0.2], [0.4, 0.138, 0.17, 0.18], [0.8, 0.124, 0.15, 0.16], [1.1, 0.11, 0.13, 0.13]],
      legF: [[0, 0.078, 0.088, 0.088], [0.45, 0.058, 0.064, 0.068], [0.88, 0.044, 0.044, 0.054], [1.1, 0.039, 0.04, 0.044], [1.6, 0.033, 0.035, 0.031], [2.0, 0.026, 0.027, 0.025],
        [2.45, 0.022, 0.024, 0.022], [2.92, 0.019, 0.021, 0.019]],
      legH: [[0, 0.088, 0.098, 0.098], [0.4, 0.074, 0.088, 0.098], [0.85, 0.049, 0.054, 0.058], [1.1, 0.041, 0.041, 0.049], [1.5, 0.034, 0.031, 0.044], [1.95, 0.025, 0.025, 0.033],
        [2.1, 0.023, 0.024, 0.027], [2.5, 0.02, 0.022, 0.02], [2.92, 0.019, 0.021, 0.019]],
      hoof: [0.022, 0.019, 0.027, 0.009], dew: false,
      tail: [0.07, 0.14, -1.35, -1.45, 0.5],
      tailR: [[0, 0.016, 0.016, 0.016], [0.3, 0.012, 0.012, 0.012], [0.7, 0.01, 0.01, 0.01], [0.78, 0.017, 0.017, 0.017], [0.94, 0.016, 0.016, 0.016], [1.0, 0.003, 0.003, 0.003]],
      skull: [0.03, -0.045, 0.112, 0.132, 0.13], cheek: [0.05, -0.065, 0.01, 0.068, 0.07, 0.09],
      muz: [[0.02, -0.012, 0.086, 0.084, 0.09], [0.08, -0.026, 0.066, 0.06, 0.066], [0.14, -0.036, 0.05, 0.045, 0.049], [0.198, -0.042, 0.043, 0.04, 0.041]],
      nose: null, disc: [-0.042, 0.2, 0.046, 0.045],
      jaw: [-0.08, -0.01], jawS: [[0.0, 0, 0.07, 0.02, 0.04], [0.08, 0.004, 0.05, 0.015, 0.03], [0.16, 0.012, 0.034, 0.012, 0.02]],
      eye: [0.072, 0.052, 0.04, 0.0085], tusks: true, crest: true,
      ear: [0.075, 0.1, -0.045], earDir: [0.62, 1, -0.2], earLen: 0.125, earW: 0.04, earT: 0.012, earProf: [0.9, 1, 0.72, 0.36, 0.04]
    }
  };

  // ------------------------------------------------------------------ small vector helpers for building (plain arrays)
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const mix3 = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  const madd = (a, b, k) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
  const X3 = [1, 0, 0], Y3 = [0, 1, 0], Z3 = [0, 0, 1];
  // a little unevenness in the coat, the same every time for the same corner
  const hn = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return (s - Math.floor(s)) * 2 - 1; };
  const sq = (v, e) => e === 2 ? v : Math.sign(v) * Math.pow(Math.abs(v), 2 / e);
  const wb = (b0, b1, k) => k <= 0.001 ? [[b0, 1]] : k >= 0.999 ? [[b1, 1]] : [[b0, 1 - k], [b1, k]];

  // ------------------------------------------------------------------ two-bone reach
  const V = () => new THREE.Vector3();
  const _d = V(), _p = V(), _e = V(), _pl = V();
  // bones of length a and b from s reaching for t, the middle joint bending toward pole: the middle joint goes in m and
  // the end (t, or as near to it as the bones reach) in e
  function ik2(s, t, a, b, pole, m, e) {
    _d.subVectors(t, s);
    let L = _d.length();
    if (L < 1e-6) { _d.set(0, -1, 0); L = 1e-6; } else _d.divideScalar(L);
    L = clamp(L, Math.abs(a - b) + 1e-4, (a + b) * 0.9995);
    e.copy(s).addScaledVector(_d, L);
    const al = (a * a - b * b + L * L) / (2 * L), hh = Math.sqrt(Math.max(0, a * a - al * al));
    _p.copy(pole).addScaledVector(_d, -pole.dot(_d));
    if (_p.lengthSq() < 1e-10) _p.set(0, 0, 1).addScaledVector(_d, -_d.z);
    _p.normalize();
    m.copy(s).addScaledVector(_d, al).addScaledVector(_p, hh);
  }
  // a leg from its top to the foot at ft; the lowest bone leans by th (a front leg's wrist ahead of the foot, a hind
  // leg's hock behind it); F and U: the body's forward and up. If the foot is out of reach it comes up with the leg.
  function solveLeg(top, kn, low, ft, F, U, th, front, a, b, c) {
    low.copy(ft).addScaledVector(U, c * Math.cos(th)).addScaledVector(F, (front ? 1 : -1) * c * Math.sin(th));
    _pl.copy(F).multiplyScalar(front ? -1 : 1);
    ik2(top, low, a, b, _pl, kn, _e);
    if (_e.distanceToSquared(low) > 1e-10) { ft.add(_d.subVectors(_e, low)); low.copy(_e); }
  }

  // ------------------------------------------------------------------ where everything is in the bind pose
  // standing on flat ground at the origin, facing +z, +x on the animal's left (as in body.js)
  const DIMS = {};
  function dims(kind) {
    if (DIMS[kind]) return DIMS[kind];
    const A = HK.Rig.ANIMALS[kind], P = SP[kind], h = A.h, L2 = A.len / 2, br = A.br;
    const v = (x, y, z) => new THREE.Vector3(x, y, z);
    const D = { A, P, sh: v(0, h, L2), hip: v(0, 0.97 * h, -L2) };
    D.base = v(0, h - P.nb[0], L2 + P.nb[1]);
    D.head = v(0, h + A.neckU, L2 + A.neckF);
    D.snout = v(0, h + A.neckU - (A.drop || 0.04), L2 + A.neckF + A.snout);
    D.neckLen = D.head.distanceTo(D.base);
    D.el0 = Math.atan2(D.head.y - D.base.y, D.head.z - D.base.z);
    D.hp0 = Math.atan2(D.snout.y - D.head.y, D.snout.z - D.head.z);
    D.sLen = D.snout.distanceTo(D.head);
    D.slope = Math.atan2(D.sh.y - D.hip.y, A.len);
    // the head's own axes: f along the face, u up through the crown
    D.hf = [0, Math.sin(D.hp0), Math.cos(D.hp0)]; D.hu = cross(D.hf, X3);
    const hp = (x, y, z) => v(x, 0, 0).addScaledVector(v(D.hu[0], D.hu[1], D.hu[2]), y).addScaledVector(v(D.hf[0], D.hf[1], D.hf[2]), z).add(D.head);
    D.hp = (x, y, z) => hp(x, y, z).toArray();
    const T = P.tail;
    D.t0 = v(0, D.hip.y + T[0], D.hip.z - T[1]);
    D.tl1 = A.tail * T[4]; D.tl2 = A.tail - D.tl1;
    D.t1 = D.t0.clone().add(v(0, Math.sin(T[2]), -Math.cos(T[2])).multiplyScalar(D.tl1));
    D.t2 = D.t1.clone().add(v(0, Math.sin(T[3]), -Math.cos(T[3])).multiplyScalar(D.tl2));
    D.jaw = hp(0, P.jaw[0], P.jaw[1]);
    D.ears = [hp(P.ear[0], P.ear[1], P.ear[2]), hp(-P.ear[0], P.ear[1], P.ear[2])];
    D.legs = [];
    for (let i = 0; i < 4; i++) {
      const front = i < 2, s = i % 2 ? -1 : 1;
      const top = front ? v(s * 0.5 * br, h - 0.45 * br, L2 - 0.06) : v(s * 0.55 * br, 0.97 * h - 0.35 * br, -L2 + 0.06);
      const ft = v(s * (front ? 0.42 : 0.48) * br, 0, top.z + (front ? 0.025 : -0.035));
      const c = P.foot * top.y, th = front ? TH_F : TH_H;
      const low = v(ft.x, c * Math.cos(th), ft.z + (front ? 1 : -1) * c * Math.sin(th));
      const ab = top.distanceTo(low) / (front ? 0.93 : 0.87), a = ab * (front ? 0.47 : 0.5), b = ab - a;
      const kn = v(), e = v();
      ik2(top, low, a, b, v(0, 0, front ? -1 : 1), kn, e);
      D.legs.push({ front, s, top, kn, low, ft, a, b, c, len: a + b + c });
    }
    // each bone's joint in the bind pose, in bone order
    D.bind = [D.hip, D.sh, D.base, D.head, D.jaw, D.t0, D.t1, D.ears[0], D.ears[1]];
    for (const g of D.legs) D.bind.push(g.top, g.kn, g.low);
    // which way the bones that end at another joint point
    D.dN = D.head.clone().sub(D.base).normalize(); D.dH = D.snout.clone().sub(D.head).normalize();
    D.dT1 = D.t1.clone().sub(D.t0).normalize(); D.dT2 = D.t2.clone().sub(D.t1).normalize();
    for (const g of D.legs) { g.dU = g.kn.clone().sub(g.top).normalize(); g.dL = g.low.clone().sub(g.kn).normalize(); g.dF = g.ft.clone().sub(g.low).normalize(); }
    D.rad = Math.max(L2 + A.neckF + A.snout + 0.15, h + 0.15) + (kind === 'deer' ? 0.35 : kind === 'ox' ? 0.4 : 0.1);
    return DIMS[kind] = D;
  }

  // ------------------------------------------------------------------ building the meshes
  // a tube through sections { c: centre, a: the tube's direction, u: which way is "up" round it, w: half width,
  // t: height on the up side, b: on the other side, e: how square, p: how much narrower underneath, wt: bone weights }.
  // pf(p, n, s, st) paints a corner: p its place, n which way it faces, st how far round toward "up" (-1 to 1). It gives
  // [colour region, how light, how much of the pale colour, how long the hair is there, which way it lies].
  function loft(B, secs, n, pf, caps) {
    let prev = -1;
    const rings = [];
    for (const s of secs) {
      const A = norm(s.a), u0 = s.u || Y3, U = norm(madd(u0, A, -dot(u0, A))), Lt = cross(U, A), e = s.e || 2;
      const r = B.pos.length / 3;
      for (let k = 0; k < n; k++) {
        const t = k / n * TAU, ct = Math.cos(t), st = Math.sin(t);
        const xk = sq(ct, e) * s.w * (st < 0 ? 1 + (s.p || 0) * st : 1), yk = sq(st, e) * (st >= 0 ? s.t : s.b);
        const p = [s.c[0] + Lt[0] * xk + U[0] * yk, s.c[1] + Lt[1] * xk + U[1] * yk, s.c[2] + Lt[2] * xk + U[2] * yk];
        const nr = [Lt[0] * ct + U[0] * st, Lt[1] * ct + U[1] * st, Lt[2] * ct + U[2] * st];
        const pt = pf(p, nr, s, st);
        B.vert(p[0], p[1], p[2], pt[0], s.wt, pt[1], pt[2], pt[3], pt[4]);
      }
      if (prev >= 0 && !s.cut) B.bridge(prev, r, n);
      prev = r; rings.push(r);
    }
    if (caps & 1) capR(B, rings[0], n, secs[1].c, secs[0], pf);
    if (caps & 2) capR(B, rings[rings.length - 1], n, secs[secs.length - 2].c, secs[secs.length - 1], pf);
    return rings;
  }
  function capR(B, r, n, from, s, pf) {
    const P = B.pos, c = B.centre(r, n), d = norm(sub(c, from)), pt = pf(c, d, s, 0);
    const ci = B.vert(c[0], c[1], c[2], pt[0], s.wt, pt[1], pt[2], pt[3], pt[4]);
    const a = r * 3, b = (r + 1) * 3;
    const ux = P[a] - c[0], uy = P[a + 1] - c[1], uz = P[a + 2] - c[2], vx = P[b] - c[0], vy = P[b + 1] - c[1], vz = P[b + 2] - c[2];
    const flip = (uy * vz - uz * vy) * d[0] + (uz * vx - ux * vz) * d[1] + (ux * vy - uy * vx) * d[2] < 0;
    for (let k = 0; k < n; k++) { const i0 = r + k, i1 = r + (k + 1) % n; if (flip) B.idx.push(ci, i1, i0); else B.idx.push(ci, i0, i1); }
  }
  // an ellipsoid with its own axes ax = [x, y, z]; deform(l, dx, dy, dz) may return a moved corner (in those axes)
  function eblob(B, c, ax, r, nLat, nLon, w, pf, deform) {
    const X = ax[0], Y = ax[1], Z = ax[2], start = B.pos.length / 3;
    for (let i = 0; i <= nLat; i++) {
      const th = i / nLat * Math.PI, dy = Math.cos(th), sr = Math.sin(th);
      for (let j = 0; j < nLon; j++) {
        const ph = j / nLon * TAU, dx = Math.sin(ph) * sr, dz = Math.cos(ph) * sr;
        let l = [dx * r[0], dy * r[1], dz * r[2]];
        if (deform) l = deform(l, dx, dy, dz) || l;
        const p = [c[0] + X[0] * l[0] + Y[0] * l[1] + Z[0] * l[2], c[1] + X[1] * l[0] + Y[1] * l[1] + Z[1] * l[2], c[2] + X[2] * l[0] + Y[2] * l[1] + Z[2] * l[2]];
        const nr = [X[0] * dx + Y[0] * dy + Z[0] * dz, X[1] * dx + Y[1] * dy + Z[1] * dz, X[2] * dx + Y[2] * dy + Z[2] * dz];
        const pt = pf(p, nr, dx, dy, dz);
        B.vert(p[0], p[1], p[2], pt[0], w, pt[1], pt[2], pt[3], pt[4]);
      }
    }
    for (let i = 0; i < nLat; i++) for (let j = 0; j < nLon; j++) {
      const a = start + i * nLon + j, b = start + i * nLon + (j + 1) % nLon, c2 = a + nLon, d = b + nLon;
      B.idx.push(a, c2, b, b, c2, d);
    }
  }
  // a tapering tube along a list of points (antlers, tusks, teeth)
  function prong(B, pts, radii, n, w, pf, hint) {
    const secs = pts.map((p, i) => {
      const a = norm(i === 0 ? sub(pts[1], p) : i === pts.length - 1 ? sub(p, pts[i - 1]) : sub(pts[i + 1], pts[i - 1]));
      return { c: p, a, u: hint || Y3, w: radii[i], t: radii[i], b: radii[i], wt: w, f: i / (pts.length - 1) };
    });
    loft(B, secs, n, pf, 3);
  }

  // ------------------------------------------------------------------ one look (a species, or a stag), at one level of detail
  function build(kind, stag, q) {
    const D = dims(kind), A = D.A, P = D.P, B = new HK.Body.Builder(), br = A.br, L2 = A.len / 2;
    const nT = q ? 20 : 10, nN = q ? 16 : 8, nL = q ? 12 : 6, nTl = q ? 10 : 6;
    const wolfish = kind === 'wolf' || kind === 'hound', hound = kind === 'hound', deer = kind === 'deer', boar = kind === 'boar', ox = kind === 'ox';
    const N = (p, k) => 1 + P.noise * k * hn(p[0], p[1], p[2]);
    const shZ = D.sh.z, hipZ = D.hip.z, FU = P.fur;
    // which way the hair lies and how long it is, kept beside each corner as it is made (fur.js)
    B.fur = [];
    B.vert = function (x, y, z, reg, w, t, wm, hl, hd) { B.fur.push(...(hd || Z3), hl || 0); return HK.Body.Builder.prototype.vert.call(B, x, y, z, reg, w, t, wm); };
    // one skin over all the parts that push into one another (fur.js); kB, kH: how far round the joints it is rounded
    const SK = new HK.Fur.Skin(), kB = (boar ? 0.3 : ox ? 0.45 : 0.62) * br, kH = (boar || ox ? 0.2 : 0.3) * A.headR;
    const skin = (secs, k, go, deep) => { const i0 = B.pos.length / 3; if (secs) SK.tube(secs, k); go(); SK.run(i0, B.pos.length / 3, deep || 0.45 * br); };
    // twice as many sections, on a smooth curve through the ones written down, for the near mesh
    const fine = rows => {
      if (!q) return rows;
      const o = [];
      for (let i = 0; i < rows.length; i++) {
        o.push(rows[i]);
        if (i === rows.length - 1) break;
        const a = rows[Math.max(0, i - 1)], b = rows[i], c = rows[i + 1], d = rows[Math.min(rows.length - 1, i + 2)];
        o.push(b.map((v, j) => j ? clamp((9 * (v + c[j]) - a[j] - d[j]) / 16, Math.min(v, c[j]), Math.max(v, c[j]) * 1.06) : (v + c[j]) / 2));
      }
      return o;
    };

    // ---- the body
    const zA = hipZ + 0.12 * A.len, zB = shZ - 0.25 * A.len;
    const spineY = z => lerp(D.hip.y, D.sh.y, (z + L2) / A.len);
    const torso = fine(P.torso).map(r => {
      const z = (r[0] < -1.3 ? -1.3 + (r[0] + 1.3) * 1.5 : r[0]) * L2, y = spineY(z) + r[1] * br;       // (the rump rounded off)
      return { c: [0, y, z], a: Z3, u: Y3, w: r[2] * br, t: r[3] * br, b: r[4] * br, e: boar ? 2.1 : 2.3, p: P.pinch, wt: wb(PEL, CHE, smooth(zA, zB, z)), z };
    });
    const coat = (p, n, s) => {
      const ny = n[1], z = s.z;
      let warm = 0, tint = N(p, 1), reg = COAT;
      if (kind === 'wolf') {
        const j = 0.18 * hn(p[0] * 2, p[1] * 2, p[2] * 2);
        warm = 0.85 * smooth(0.05, -0.7, ny + j * 0.6);                                                // cream underneath
        warm = Math.max(warm, 0.8 * smooth(shZ + 0.02, shZ + 0.13, z) * smooth(0.35, -0.3, ny));         // and on the chest
        tint *= 1 - 0.58 * smooth(0.12, 0.8, ny + j) * (0.55 + 0.45 * smooth(hipZ - 0.05, shZ, z));     // a dark saddle
        tint *= 1 + 0.2 * smooth(shZ - 0.2, shZ - 0.1, z) * smooth(shZ + 0.04, shZ - 0.06, z) * smooth(0.7, 0.2, Math.abs(ny - 0.1)); // paler behind the shoulder
        warm = Math.max(warm, 0.35 * smooth(-0.1, -0.7, n[2]) * smooth(hipZ, hipZ - 0.1, z) * smooth(0.3, -0.3, ny));
      } else if (hound) {
        // black, with two rust patches on the chest
        const chest = smooth(shZ + 0.06, shZ + 0.15, z) * smooth(0.25, -0.35, ny) * smooth(0.06, 0.025, Math.abs(Math.abs(p[0]) - 0.04));
        warm = 0.95 * chest;
        tint *= 1 + 0.08 * smooth(0.3, 0.9, ny);
      } else if (deer) {
        warm = smooth(-0.35, -0.75, ny);                                                               // white belly
        warm = Math.max(warm, smooth(hipZ - 0.06, hipZ - 0.16, z) * smooth(0.35, -0.2, ny) * smooth(0.1, 0.03, Math.abs(p[0]) - 0.02)); // white rump
        tint *= 1 - 0.18 * smooth(0.4, 0.95, ny);
        warm = Math.max(warm, 0.25 * smooth(0.0, -0.4, ny));
      } else if (ox) {
        // a bull's pale stripe down the spine; darker underneath and toward the front
        if (stag) warm = 0.75 * smooth(0.13, 0.05, Math.abs(p[0])) * smooth(0.55, 0.85, ny) * smooth(hipZ - 0.2, hipZ + 0.1, z);
        tint *= 1 - 0.14 * smooth(-0.3, -0.9, ny) - 0.12 * smooth(0.1, shZ + 0.1, z) * (stag ? 0.3 : 1);
      } else {
        // grizzled: dark at the spine and legs, lighter tips on the flanks
        warm = 0.35 * smooth(0.6, -0.2, ny) * (0.5 + 0.5 * hn(p[0] * 3, p[1] * 3, p[2] * 3));
        tint *= 1 - 0.3 * smooth(0.55, 0.95, ny) - 0.25 * smooth(-0.5, -0.95, ny);
      }
      // the hair lies back along the body and down its sides, and down the chest; longest over the shoulders and at the
      // back of the belly, and on a boar along the spine
      const front = smooth(shZ + 0.02, shZ + 0.14, z);
      let hl = FU.body * (0.8 + 0.35 * smooth(hipZ, shZ, z) * smooth(-0.6, 0.6, ny) + 0.25 * smooth(-0.3, -0.9, ny));
      if (FU.crest) hl += FU.crest * smooth(0.72, 0.97, ny) * smooth(hipZ - 0.1, shZ - 0.1, z);
      return [reg, tint, clamp(warm, 0, 1), hl, [0, lerp(-0.5, -1, front), lerp(-1, 0.1, front)]];
    };
    // what lies under the hide: the shoulder and the haunch over each leg, and the withers between the shoulder blades
    // (nothing is drawn for these; they only push the skin out)
    for (const g of D.legs) {
      const m = mix3(g.top.toArray(), g.kn.toArray(), g.front ? 0.22 : 0.3), R = P.muscle || 1;
      SK.ball([m[0] + g.s * 0.04 * br, m[1], m[2] + (g.front ? 0.05 : -0.02) * br], [X3, Y3, Z3], g.front ? [0.33 * br * R, 0.66 * br * R, 0.46 * br * R] : [0.37 * br * R, 0.8 * br * R, 0.64 * br * R], 0.22 * br);
    }
    if (!boar && !ox) SK.ball([0, D.sh.y - 0.12 * br, shZ - 0.35 * br], [X3, Y3, Z3], [0.34 * br, 0.68 * br, 1.1 * br], 0.5 * br);
    skin(torso, kB, () => loft(B, torso, nT, coat, 3));

    // ---- the neck
    const b0 = D.base.toArray(), h0 = D.head.toArray(), nA = norm(sub(h0, b0));
    const neck = fine(P.neck).map(r => ({ c: mix3(b0, h0, r[0]), a: nA, u: Y3, w: r[1], t: r[2], b: r[3], e: 2.2, f: r[0],
      wt: r[0] < 0.5 ? wb(CHE, NEK, smooth(-0.2, 0.3, r[0])) : wb(NEK, HED, smooth(0.62, 1.05, r[0])) }));
    skin(neck, kB * 0.8, () => loft(B, neck, nN, (p, n, s, st) => {
      let warm = 0, tint = N(p, 1);
      if (kind === 'wolf') { const j = 0.15 * hn(p[0] * 2, p[1] * 2, p[2] * 2); warm = 0.85 * smooth(0.0, -0.7, st + j); tint *= 1 - 0.5 * smooth(0.2, 0.9, st + j); }
      else if (hound) { tint *= 1 + 0.06 * st; }
      else if (deer) { warm = smooth(0.55, 0.85, s.f) * smooth(-0.35, -0.8, st) + 0.3 * smooth(-0.3, -0.9, st); tint *= 1 - 0.15 * smooth(0.3, 0.95, st); }
      else if (ox) { tint *= 0.88 - 0.1 * smooth(0.2, 0.9, st); if (stag) warm = 0.7 * smooth(0.9, 0.98, st) * smooth(0.6, 0.0, s.f); }
      else { warm = 0.3 * (0.5 + 0.5 * hn(p[0] * 3, p[1] * 3, p[2] * 3)) * smooth(0.6, -0.3, st); tint *= 1 - 0.3 * smooth(0.4, 0.95, st); }
      const hl = FU.neck * (0.75 + 0.35 * smooth(0.2, -0.8, st)) * lerp(1, 0.55, smooth(0.6, 1, s.f)) + (FU.crest || 0) * smooth(0.7, 0.97, st);
      return [COAT, tint, clamp(warm, 0, 1), hl, [-nA[0], -nA[1] - 0.35, -nA[2]]];
    }, 3));
    if (P.collar) {
      // the pack's iron-studded collar
      const f = P.collar, r = P.neck.reduce((m, x) => Math.abs(x[0] - f) < Math.abs(m[0] - f) ? x : m), c0 = mix3(b0, h0, f);
      const ring = (o, g) => ({ c: madd(c0, nA, o), a: nA, u: Y3, w: r[1] + g, t: r[2] + g, b: r[3] + g, e: 2.2, wt: [[NEK, 1]] });
      loft(B, [ring(-0.022, 0.004), ring(-0.018, 0.009), ring(0.018, 0.009), ring(0.022, 0.004)], nN, () => [MANE, 1, 0], 0);
      if (q) for (let k = 0; k < 7; k++) {
        const t = -Math.PI / 2 + (k - 3) * 0.5, U = norm(madd(Y3, nA, -dot(Y3, nA))), Lt = cross(U, nA);
        const ct = Math.cos(t), st = Math.sin(t), rr = [ct * (r[1] + 0.01), st * (st >= 0 ? r[2] : r[3]) + st * 0.01];
        const pc = [c0[0] + Lt[0] * rr[0] + U[0] * rr[1], c0[1] + Lt[1] * rr[0] + U[1] * rr[1], c0[2] + Lt[2] * rr[0] + U[2] * rr[1]];
        eblob(B, pc, [X3, Y3, Z3], [0.008, 0.008, 0.008], 3, 6, [[NEK, 1]], () => [METAL, 1, 0]);
      }
      if (q) { const U = norm(madd(Y3, nA, -dot(Y3, nA))); eblob(B, madd(mix3(b0, h0, f), U, -(r[3] + 0.016)), [X3, U, nA], [0.016, 0.008, 0.02], 4, 8, [[NEK, 1]], () => [METAL, 0.85, 0]); }
    }

    // ---- the legs
    for (let i = 0; i < 4; i++) {
      const g = D.legs[i], pts = [g.top, g.kn, g.low, g.ft].map(x => x.toArray()), lb = LEG + i * 3, par = g.front ? CHE : PEL;
      const dirs = [norm(sub(pts[1], pts[0])), norm(sub(pts[2], pts[1])), norm(sub(pts[3], pts[2]))];
      const secs = fine(g.front ? P.legF : P.legH).map(r => {
        const t = r[0], j = Math.min(2, Math.floor(t)), f = t - j;
        let a = dirs[j];
        if (f < 0.15 && j > 0) a = norm(mix3(dirs[j - 1], dirs[j], 0.5 + f / 0.3));
        else if (f > 0.85 && j < 2) a = norm(mix3(dirs[j], dirs[j + 1], (f - 0.85) / 0.3));
        const wt = t < 0.5 ? wb(par, lb, smooth(0.02, 0.42, t)) : t < 1.5 ? wb(lb, lb + 1, smooth(0.8, 1.2, t)) : wb(lb + 1, lb + 2, smooth(1.8, 2.2, t));
        const k = t === 0 ? 0.5 : 1;                                     // (its top is inside the body)
        return { c: mix3(pts[j], pts[j + 1], f), a, u: Z3, w: r[1] * k, t: r[2] * k, b: r[3] * k, e: 2, wt, lt: t };
      });
      skin(secs.filter(s => s.lt < 2.6), kB * 0.85, () => loft(B, secs, nL, (p, n, s, st) => {
        const t = s.lt, inner = smooth(0.2, 0.9, -n[0] * g.s);
        let warm = 0, tint = N(p, 0.7), reg = COAT;
        if (kind === 'wolf') { warm = Math.max(0.55 * smooth(1.1, 1.9, t), 0.7 * inner * smooth(0.2, 0.8, t)); tint *= 1 - 0.12 * smooth(0.6, 0.0, t); if (g.front && t > 1.2 && t < 1.9 && n[2] > 0.5) tint *= 0.8; }
        else if (hound) warm = 0.95 * smooth(1.55, 1.95, t) * (t < 2.62 ? 1 : 0.85);
        else if (deer) { warm = Math.max(0.85 * inner * smooth(0.55, 1.0, t) * smooth(2.1, 1.6, t), 0.25 * smooth(2.5, 2.8, t)); tint *= 1 - 0.18 * smooth(1.6, 2.4, t); }
        else if (ox) tint *= 1 - 0.22 * smooth(1.0, 2.0, t) - 0.08 * inner;
        else { reg = t > 1.7 ? DARK : COAT; tint *= t > 1.7 ? 1.25 : 1 - 0.2 * smooth(0.6, 1.5, t); }
        // where it leaves the body it wears the body's own markings
        const up = smooth(0.95, 0.2, t), c = up > 0 ? coat(p, n, { z: p[2] }) : null, hair = FU.leg * smooth(1.5, 0.5, t) * (1 + 0.5 * smooth(0.3, 0.9, -n[2]) * smooth(0.2, 0.7, t)) + FU.leg * 0.12;
        if (c) { warm = lerp(warm, c[2], up); tint = lerp(tint, c[1], up); }
        return [reg, tint, clamp(warm, 0, 1), c ? lerp(hair, Math.min(c[3], FU.body * 1.1), up) : hair, [s.a[0], s.a[1] - 0.2, s.a[2] - 0.25]];
      }, 3));
      // paws, or cloven hooves
      const ft = pts[3], wF = [[lb + 2, 1]];
      if (P.paw) {
        const w = P.paw;
        eblob(B, [ft[0], ft[1] + w[1], ft[2] + w[3]], [X3, Y3, Z3], [w[0], w[1], w[2]], q ? 6 : 4, q ? 10 : 6, wF,
          (p, n) => [n[1] < -0.55 ? DARK : COAT, n[1] < -0.55 ? 1 : 1.0, n[1] < -0.55 ? 0 : (hound ? 0.95 : kind === 'wolf' ? 0.55 : 0)], (l, dx, dy) => [l[0], dy < -0.3 ? Math.max(l[1], -w[1] * 0.75) : l[1], l[2]]);
        if (q) for (let k = 0; k < 4; k++) {
          const x = (k - 1.5) * w[0] * 0.55, z = ft[2] + w[3] + w[2] * (0.8 - 0.2 * Math.abs(k - 1.5));
          eblob(B, [ft[0] + x, ft[1] + w[1] * 0.75, z], [X3, Y3, Z3], [w[0] * 0.3, w[1] * 0.62, w[0] * 0.38], 4, 6, wF, (p, n) => [n[1] < -0.6 ? DARK : COAT, 1, n[1] < -0.6 ? 0 : (hound ? 0.95 : kind === 'wolf' ? 0.55 : 0)]);
        }
      } else {
        const w = P.hoof;
        for (let sg = -1; sg <= 1; sg += 2) {
          eblob(B, [ft[0] + sg * w[0] * 0.5, ft[1] + w[1], ft[2] + w[3]], [X3, Y3, Z3], [w[0] * 0.56, w[1], w[2]], q ? 5 : 3, q ? 8 : 5, wF, () => [DARK, 1.15, 0],
            (l, dx, dy, dz) => [l[0] * (1 - 0.35 * Math.max(0, dy)), Math.max(l[1], -w[1] * 0.85), l[2] * (dz > 0 ? 1 - 0.25 * Math.max(0, dy) : 0.8) + (dz > 0 ? -0.2 * w[2] * Math.max(0, dy) : 0)]);
        }
        if (q && P.dew) for (let sg = -1; sg <= 1; sg += 2) {
          const c = mix3(pts[2], pts[3], 0.78);
          eblob(B, [c[0] + sg * 0.007, c[1], c[2] - 0.016 * (g.front ? 1 : 0.6)], [X3, Y3, Z3], [0.005, 0.008, 0.006], 3, 5, wF, () => [DARK, 1, 0]);
        }
      }
    }

    // ---- the tail
    {
      const t0 = D.t0.toArray(), t1 = D.t1.toArray(), t2 = D.t2.toArray(), d1 = norm(sub(t1, t0)), d2 = norm(sub(t2, t1)), s1 = D.tl1 / (D.tl1 + D.tl2);
      const secs = P.tailR.map(r => {
        const f = r[0], c = f < s1 ? mix3(t0, t1, f / s1) : mix3(t1, t2, (f - s1) / (1 - s1));
        return { c, a: norm(mix3(d1, d2, smooth(s1 - 0.15, s1 + 0.15, f))), u: Y3, w: r[1], t: r[2], b: r[3], e: 2, f,
          wt: f < 0.1 ? wb(PEL, TA1, smooth(-0.02, 0.1, f)) : wb(TA1, TA2, smooth(s1 - 0.15, s1 + 0.15, f)) };
      });
      skin(boar || deer ? null : secs, kB * 0.4, () => loft(B, secs, nTl, (p, n, s, st) => {
        let reg = COAT, warm = 0, tint = N(p, 1);
        if (kind === 'wolf') { if (s.f > 0.8) reg = DARK; else { tint *= 1 - 0.5 * smooth(0.0, 0.8, st); warm = 0.6 * smooth(0.0, -0.8, st) * smooth(0.75, 0.3, s.f); } }
        else if (hound) warm = 0.9 * smooth(-0.3, -0.8, st) * smooth(0.3, 0.05, s.f);
        else if (deer) { warm = smooth(0.25, -0.45, st); if (st > 0.3) tint *= 0.8; }
        else if (ox) { if (s.f > 0.8) reg = DARK; }
        else if (s.f > 0.74) reg = DARK;
        return [reg, tint, clamp(warm, 0, 1), FU.tail * (boar ? smooth(0.7, 0.8, s.f) : lerp(0.6, 1, smooth(0, 0.3, s.f))), [s.a[0], s.a[1], s.a[2]]];
      }, 3));
    }

    // ---- the head
    const hd = (x, y, z) => D.hp(x, y, z), HX = X3, HU = D.hu, HF = D.hf, HAX = [HX, HU, HF], WH = [[HED, 1]], WJ = [[JAW, 1]];
    const sk = P.skull;
    // skull (and on a wolf or hound, cheeks; on a boar, jowls)
    const back = [-HF[0], -HF[1] - 0.25, -HF[2]];
    // a brow over each eye (under the skin, as above), and a point set on the skin: `out` from c until it is `depth` under
    const E = P.eye;
    if (!deer) for (let sg = -1; sg <= 1; sg += 2) SK.ball(hd(sg * E[0] * 0.8, E[1] + E[3] * 1.35, E[2] - E[3] * 0.2), HAX, [E[3] * 1.9, E[3] * 0.95, E[3] * 2], E[3] * 1.3);
    const onSkin = (c, out, depth) => { for (let k = 0; k < 6; k++) c = madd(c, out, -(SK.d(c[0], c[1], c[2]) + depth)); return c; };
    SK.ball(hd(0, sk[0], sk[1]), HAX, [sk[2], sk[3], sk[4]], kH * 1.4);
    skin(null, 0, () => eblob(B, hd(0, sk[0], sk[1]), HAX, [sk[2], sk[3], sk[4]], q ? 12 : 6, q ? 20 : 8, WH, (p, n, dx, dy, dz) => {
      let warm = 0, tint = N(p, 0.8), reg = COAT;
      if (kind === 'wolf') {
        // the mask: a dark crown running down between the eyes, pale over each eye and round the cheeks
        const bx = Math.abs(dx) - 0.4, by = dy - 0.52, bz = dz - 0.62;
        warm = Math.max(0.8 * smooth(0.1, -0.5, dy), 0.75 * smooth(0.075, 0.01, bx * bx + by * by + bz * bz));
        tint *= 1 - 0.42 * smooth(0.25, 0.75, dy) * (1 - warm);
      }
      else if (hound) {
        // rust brows over each eye
        const bx = Math.abs(dx) - 0.42, by = dy - 0.42, bz = dz - 0.62;
        warm = Math.max(0.95 * smooth(0.06, 0.0, bx * bx + by * by + bz * bz), 0.9 * smooth(-0.2, -0.65, dy) * smooth(0.0, 0.6, dz));
      } else if (deer) {
        // pale round the eyes, a darker crown
        const bx = Math.abs(dx) - 0.72, by = dy - 0.3, bz = dz - 0.55;
        warm = Math.max(0.9 * smooth(-0.35, -0.8, dy), 0.5 * smooth(0.1, 0.02, bx * bx + by * by + bz * bz) * smooth(0.45, 0.62, Math.abs(dx))); tint *= 1 - 0.3 * smooth(0.45, 0.95, dy);
      }
      else if (ox) tint *= 0.92;
      else { warm = 0.3 * (0.5 + 0.5 * hn(p[0] * 4, p[1] * 4, p[2] * 4)); tint *= 1 - 0.2 * smooth(0.4, 0.95, dy); }
      return [reg, tint, clamp(warm, 0, 1), lerp(FU.skull, FU.cheek, smooth(0.45, 0.95, Math.abs(dx)) * smooth(0.35, -0.2, dy) * smooth(0.6, 0.1, dz)) * smooth(0.95, 0.6, dz), back];
    }, (l, dx, dy, dz) => wolfish ? [l[0] * (1 + 0.12 * Math.max(0, -dy)), l[1] * (dy > 0 ? 0.92 - 0.12 * Math.max(0, dz) : 1), l[2]]
      : boar ? [l[0] * (1 - 0.18 * Math.max(0, dy)), l[1], l[2] * (dz > 0 ? 1 : 1.1)] : null), 0.2 * A.headR);
    if (P.cheek) for (let sg = -1; sg <= 1; sg += 2) {
      const c = P.cheek;
      SK.ball(hd(sg * c[0], c[1], c[2]), HAX, [c[3], c[4], c[5]], kH);
      skin(null, 0, () => eblob(B, hd(sg * c[0], c[1], c[2]), HAX, [c[3], c[4], c[5]], q ? 8 : 4, q ? 14 : 6, WH, (p, n, dx, dy) => {
        let warm = 0, tint = N(p, 1);
        if (kind === 'wolf') warm = 0.55 + 0.35 * smooth(0, -0.6, dy);
        else if (hound) warm = 0.9 * smooth(0.1, -0.5, dy);
        else if (ox) tint *= 0.92;
        else { warm = 0.3 * (0.5 + 0.5 * hn(p[0] * 4, p[1] * 4, p[2] * 4)); tint *= 0.97; }
        return [COAT, tint, clamp(warm, 0, 1), FU.cheek, back];
      }), 0.2 * A.headR);
    }
    // muzzle: lighter sides and a black lip line on a wolf, a white band behind a deer's nose, grizzled on a boar
    const sL = D.sLen;
    const muz = P.muz.map(r => ({ c: hd(0, r[1], r[0]), a: HF, u: HU, w: r[2], t: r[3], b: r[4], e: boar ? 2.4 : 2.2, mz: r[0], wt: WH }));
    skin(muz, kH, () => loft(B, muz, q ? 14 : 8, (p, n, s, st) => {
      let reg = COAT, warm = 0, tint = N(p, 0.6);
      const f = s.mz / sL;
      if (st < -0.88) reg = MOUTH;
      else if (wolfish && st < -0.62) reg = DARK;
      else if (kind === 'wolf') { warm = 0.85 * smooth(0.55, 0.1, st) + 0.3 * f; tint *= 1 - 0.15 * smooth(0.6, 0.95, st); }
      else if (hound) warm = 0.95 * smooth(0.6, 0.15, st) * smooth(0.15, 0.4, f);
      else if (deer) { const band = smooth(0.62, 0.72, f) * smooth(0.95, 0.85, f); warm = Math.max(band, 0.8 * smooth(0.0, -0.4, st) * smooth(0.5, 0.8, f)); tint *= 1 - 0.3 * smooth(0.5, 0.95, st) * smooth(0.2, 0.6, f); }
      else if (ox) { warm = 0.85 * smooth(0.66, 0.8, f); tint *= 0.92; }
      else { warm = 0.4 * (0.5 + 0.5 * hn(p[0] * 5, p[1] * 5, p[2] * 5)); tint *= 1 - 0.2 * f; }
      return [reg, tint, clamp(warm, 0, 1), FU.skull * 0.5 * smooth(0.45, 0, f), back];
    }, 1), 0.2 * A.headR);
    if (P.nose) {
      const nz = P.nose;
      eblob(B, hd(0, nz[0], nz[1]), HAX, [nz[2], nz[3], nz[4]], q ? 6 : 4, q ? 10 : 6, WH, () => [NOSE, 1, 0],
        (l, dx, dy, dz) => [l[0] * (1 + 0.15 * dy), l[1], l[2] * (dz > 0 ? 1 : 0.6)]);
      if (q) for (let sg = -1; sg <= 1; sg += 2) eblob(B, hd(sg * nz[2] * 0.42, nz[0] - nz[3] * 0.1, nz[1] + nz[4] * 0.75), HAX, [nz[2] * 0.26, nz[3] * 0.3, nz[4] * 0.35], 3, 5, WH, () => [EYE, 1, 0]);
    }
    if (P.disc) {
      // a boar's snout ends in a flat, wet disc
      const d = P.disc, c0 = hd(0, d[0], d[1] - 0.008), c1 = hd(0, d[0], d[1] + 0.012);
      loft(B, [{ c: c0, a: HF, u: HU, w: d[2], t: d[3], b: d[3], e: 2.2, wt: WH }, { c: madd(c0, HF, 0.012), a: HF, u: HU, w: d[2] * 1.04, t: d[3] * 1.03, b: d[3] * 1.03, e: 2.2, wt: WH },
        { c: c1, a: HF, u: HU, w: d[2], t: d[3], b: d[3], e: 2.2, wt: WH }], q ? 14 : 8, (p, n, s) => [NOSE, s.c === c1 ? 1.05 : 0.8, 0], 2);
      for (let sg = -1; sg <= 1; sg += 2) eblob(B, hd(sg * d[2] * 0.34, d[0] - d[3] * 0.05, d[1] + 0.0125), HAX, [d[2] * 0.17, d[3] * 0.26, 0.004], 3, 6, WH, () => [EYE, 1, 0]);
    }
    // lower jaw (its own bone, so it opens): a pale chin, a dark mouth inside
    const jz = D.jaw.toArray();
    const jaw = P.jawS.map(r => ({ c: madd(madd(jz, HF, r[0]), HU, r[1]), a: HF, u: HU, w: r[2], t: r[3], b: r[4], e: 2.2, mz: r[0], wt: r[0] < 0.02 ? [[HED, 0.4], [JAW, 0.6]] : WJ }));
    loft(B, jaw, q ? 10 : 6, (p, n, s, st) => {
      if (st > 0.5) return [MOUTH, 0.9, 0];
      if (wolfish && st > 0.05) return [DARK, 1, 0];
      let warm = 0, tint = N(p, 0.6);
      if (kind === 'wolf') warm = 0.85;
      else if (hound) warm = 0.95;
      else if (deer) warm = 0.9 * smooth(0.06, 0.12, s.mz) + 0.4;
      else if (ox) warm = 0.75 * smooth(0.12, 0.22, s.mz);
      else { warm = 0.3; tint *= 0.9; }
      return [COAT, tint, clamp(warm, 0, 1)];
    }, 3);
    if (q && wolfish) {
      // a tongue, and the fangs that show when it snarls
      eblob(B, madd(madd(jz, HF, sL * 0.42), HU, 0.012), HAX, [0.017, 0.005, sL * 0.26], 3, 8, WJ, () => [MOUTH, 1.55, 0]);
      const muzEnd = P.muz[P.muz.length - 1];
      for (let sg = -1; sg <= 1; sg += 2) {
        const up = hd(sg * muzEnd[2] * 0.62, muzEnd[1] - muzEnd[4] * 0.55, muzEnd[0] - 0.022);
        prong(B, [up, madd(up, HU, -0.01), madd(madd(up, HU, -0.017), HF, -0.002)], [0.0038, 0.0027, 0.0005], 5, WH, () => [TUSK, 1, 0], HF);
        const lo = madd(madd(madd(jz, HF, P.jawS[P.jawS.length - 1][0] - 0.022), HU, P.jawS[P.jawS.length - 1][1] + 0.004), X3, sg * P.jawS[P.jawS.length - 1][2] * 0.6);
        prong(B, [lo, madd(lo, HU, 0.01), madd(madd(lo, HU, 0.017), HF, 0.002)], [0.0038, 0.0027, 0.0005], 5, WJ, () => [TUSK, 1, 0], HF);
      }
    }
    if (P.tusks) for (let sg = -1; sg <= 1; sg += 2) {
      // tusks: out of the jaw, curving up and back past the snout
      const j = P.jawS[P.jawS.length - 1], st = madd(madd(madd(jz, HF, j[0] - 0.02), HU, j[1] + 0.006), X3, sg * j[2] * 0.9);
      const pts = [st, madd(madd(madd(st, X3, sg * 0.012), HU, 0.03), HF, 0.004), madd(madd(madd(st, X3, sg * 0.024), HU, 0.056), HF, -0.012), madd(madd(madd(st, X3, sg * 0.026), HU, 0.072), HF, -0.034)];
      prong(B, pts, [0.0095, 0.0085, 0.006, 0.0012], q ? 6 : 4, WJ, (p, n, s) => [TUSK, 1 - 0.25 * (1 - s.f), 0], HF);
    }
    // eyes
    {
      const e = P.eye;
      for (let sg = -1; sg <= 1; sg += 2) {
        const out = norm(add(add([sg * 0.9, 0, 0], madd([0, 0, 0], HU, 0.12)), madd([0, 0, 0], HF, wolfish ? 0.75 : 0.35))), c = onSkin(hd(sg * e[0], e[1], e[2]), out, e[3] * (wolfish ? 0.3 : 0.12));
        // the dark skin round it
        if (q) eblob(B, madd(c, out, -e[3] * 0.14), [X3, HU, HF], [e[3] * 0.5, e[3] * 1.02, e[3] * 1.5], 5, 12, WH, () => [DARK, 0.8, 0]);
        if (kind === 'wolf' || hound) {
          eblob(B, c, [X3, HU, HF], [e[3] * 0.5, e[3] * 0.66, e[3] * 0.98], q ? 5 : 3, q ? 10 : 6, WH, () => [q ? IRIS : EYE, 1, 0]);
          if (q) eblob(B, madd(c, out, e[3] * 0.24), [X3, HU, HF], [e[3] * 0.32, e[3] * 0.5, e[3] * 0.5], 3, 8, WH, () => [EYE, 1, 0]);
        } else eblob(B, c, [X3, HU, HF], [e[3] * 0.55, e[3] * 0.85, e[3] * 1.1], q ? 5 : 3, q ? 10 : 6, WH, () => [EYE, 1, 0]);
      }
    }
    // ears: cupped, the inside lighter, on their own bones so they can prick up or pin back
    for (let k = 0; k < 2; k++) {
      const sg = k === 0 ? 1 : -1, dir = norm(add(add(madd([0, 0, 0], X3, sg * P.earDir[0]), madd([0, 0, 0], HU, P.earDir[1])), madd([0, 0, 0], HF, P.earDir[2])));
      const base = onSkin(D.ears[k].toArray(), dir, 0.012);
      const prof = P.earProf, n = prof.length, wE = [[k === 0 ? EAL : EAR, 1]];
      const secs = prof.map((wv, i) => {
        const f = i / (n - 1);
        return { c: madd(base, dir, f * P.earLen - 0.008), a: dir, u: HF, w: P.earW * wv, t: -P.earT * 0.45 * wv, b: P.earT * (0.4 + 0.6 * wv), e: 2, f, wt: i === 0 ? [[HED, 0.5], [k === 0 ? EAL : EAR, 0.5]] : wE };
      });
      loft(B, secs, q ? 10 : 6, (p, n2, s, st) => {
        const inside = st > 0.15 && s.f > 0.08 && s.f < 0.9;
        let reg = inside ? INNER : COAT, tint = 1, warm = 0;
        if (kind === 'wolf') { if (!inside) { tint = 0.75 - 0.25 * s.f; } }
        else if (hound) { if (!inside) tint = 1; }
        else if (deer) { if (inside) tint = 1.05; else if (s.f > 0.85) reg = DARK; }
        else if (ox) { if (inside) tint = 0.9; else tint = 0.85; }
        else { tint = 0.85; if (s.f > 0.85) reg = DARK; }
        return [reg, tint, warm];
      }, 2);
    }
    // a stag's antlers: a beam back, up and round to the front, with tines
    if (stag && deer) for (let sg = -1; sg <= 1; sg += 2) {
      const r0 = hd(sg * 0.028, 0.05, -0.028), P0 = (x, y, z) => add(r0, add(add(madd([0, 0, 0], X3, sg * x), madd([0, 0, 0], HU, y)), madd([0, 0, 0], HF, z)));
      const pf = (p, n, s) => [HORN, 0.72 + 0.3 * s.f, 0];
      const n = q ? 6 : 4;
      eblob(B, P0(0, 0.004, 0), HAX, [0.017, 0.012, 0.017], 3, 8, WH, () => [HORN, 0.6, 0]);
      prong(B, [P0(0, 0, 0), P0(0.04, 0.08, -0.03), P0(0.09, 0.17, -0.04), P0(0.13, 0.25, -0.0), P0(0.14, 0.3, 0.07), P0(0.12, 0.31, 0.13)], [0.015, 0.012, 0.01, 0.008, 0.006, 0.002], n, WH, pf, HF);
      prong(B, [P0(0.03, 0.05, -0.02), P0(0.04, 0.09, 0.04), P0(0.045, 0.11, 0.08)], [0.007, 0.005, 0.0015], n, WH, pf, HU);
      prong(B, [P0(0.09, 0.17, -0.04), P0(0.08, 0.26, -0.03), P0(0.075, 0.31, 0.0)], [0.008, 0.005, 0.0015], n, WH, pf, HF);
      prong(B, [P0(0.13, 0.25, 0.0), P0(0.13, 0.33, 0.03), P0(0.125, 0.37, 0.05)], [0.007, 0.0045, 0.0012], n, WH, pf, HF);
    }
    // an ox's horns: out to the side from the top of the head, then sweeping forward and up; pale, with dark tips. A
    // bull's are longer and it has a pale curly forelock between them.
    if (P.horns) {
      const hs = stag ? 1 : 0.74, n = q ? 8 : 5;
      for (let sg = -1; sg <= 1; sg += 2) {
        const r0 = hd(sg * 0.09, 0.098, -0.055), P0 = (x, y, z) => add(r0, add(add(madd([0, 0, 0], X3, sg * x * hs), madd([0, 0, 0], HU, y * hs)), madd([0, 0, 0], HF, z * hs)));
        eblob(B, P0(0, -0.004, 0), HAX, [0.05, 0.036, 0.05], 3, 8, WH, (p, n2, dx, dy) => [COAT, 0.85, 0]);
        prong(B, [P0(0, 0, 0), P0(0.11, 0.0125, -0.008), P0(0.21, 0.069, 0.014), P0(0.27, 0.172, 0.042), P0(0.27, 0.289, 0.072), P0(0.23, 0.386, 0.091)],
          [0.046, 0.039, 0.031, 0.023, 0.014, 0.004].map(r => r * (0.85 + 0.15 * hs)), n, WH, (p, n2, s) => [HORN, 1 - 0.7 * smooth(0.5, 0.95, s.f), 0], HF);
      }
      if (stag && q) for (let k = 0; k < 7; k++) {
        const a = k / 7 * TAU, rr = 0.03 + 0.012 * (k % 2);
        eblob(B, hd(Math.cos(a) * rr, 0.09 + Math.sin(a) * rr * 0.5, 0.02 + Math.sin(a) * rr * 0.6), HAX, [0.024, 0.016, 0.024], 3, 6, WH, () => [MANE, 0.9 + 0.2 * hn(k, 2, 3), 0]);
      }
    }
    // a boar's bristle crest, from the crown along the neck and over the shoulders
    if (P.crest) {
      const nk = q ? 58 : 18;
      for (let k = 0; k < nk; k++) {
        const f = (k + 0.5) / nk, j = hn(k, 3, 1), wd = q ? 0.011 : 0.022;
        let p, wt, along;
        if (f < 0.42) {
          // along the neck, from the head back to the withers
          const g = 1.05 - f / 0.42 * 1.05;
          p = mix3(b0, h0, g); along = [-nA[0], -nA[1], -nA[2]];
          wt = g < 0.5 ? wb(CHE, NEK, smooth(-0.2, 0.3, g)) : wb(NEK, HED, smooth(0.62, 1.05, g));
        } else {
          const z = shZ + 0.1 - (f - 0.42) / 0.58 * (A.len * 0.85);
          p = [0, spineY(z), z]; along = [0, 0, -1];
          wt = wb(PEL, CHE, smooth(zA, zB, z));
        }
        // each a thin blade standing on the skin and leaning back, a little to one side
        p = onSkin(madd(p, X3, 0.012 * j), [0, 1, 0], 0.012);
        const ht = (0.045 + 0.055 * Math.sin(Math.min(1, f / 0.75) * Math.PI)) * (0.72 + 0.28 * hn(k, 7, 2)), a = madd(p, along, wd), b = madd(p, along, -wd);
        const tip = add(p, [0.022 * hn(k, 5, 9), ht, 0]).map((v, i) => v + along[i] * ht * 0.62), mid = mix3(p, tip, 0.5).map((v, i) => v - along[i] * ht * 0.1), t = 0.8 + 0.3 * hn(k, 1, 2), s0 = B.pos.length / 3;
        for (const v of [a, b]) B.vert(v[0], v[1], v[2], MANE, wt, t * 0.75, 0);
        for (const o of [wd * 0.6, -wd * 0.6]) { const v = madd(mid, along, o); B.vert(v[0], v[1], v[2], MANE, wt, t, 0.05); }
        B.vert(tip[0], tip[1], tip[2], MANE, wt, t * 1.3, 0.22);
        B.idx.push(s0, s0 + 1, s0 + 2, s0 + 2, s0 + 1, s0 + 3, s0 + 2, s0 + 3, s0 + 4);
      }
    }
    return geometry(B, stag && P.palS ? P.palS : P.pal, SK, br, P.gloss);
  }
  // how much each colour region shines in the sun and how tight the highlight is (see body.js): fur matt, a wet nose,
  // mouth and eyes (round, so the highlight is a small glint), glossy hooves, tusks and horns, a bright iron collar
  const SHINE = [[0, 1], [0, 1], [0.06, 16], [0.35, 40], [0, 1], [0.5, 70], [0.5, 70], [0.2, 30], [0.25, 30], [0.22, 24], [0.8, 40], [0, 1]];
  function geometry(B, palHex, SK, br, gloss) {
    const pal = palHex.map(hx => { const c = col(hx); return [c.r, c.g, c.b]; });
    const n = B.pos.length / 3, colr = new Float32Array(n * 3), L = pal[LIGHT];
    for (let i = 0; i < n; i++) {
      const c = pal[B.reg[i]], t = B.tint[i], w = B.warm[i];
      colr[i * 3] = Math.min(1, (c[0] + (L[0] - c[0]) * w) * t); colr[i * 3 + 1] = Math.min(1, (c[1] + (L[1] - c[1]) * w) * t); colr[i * 3 + 2] = Math.min(1, (c[2] + (L[2] - c[2]) * w) * t);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(B.pos), 3));
    g.setIndex(B.idx); g.computeVertexNormals();
    SK.fit(g.attributes.position.array, g.attributes.normal.array);
    const fur = new Float32Array(B.fur); HK.Fur.comb(fur, g.attributes.normal.array);
    g.setAttribute('fur', new THREE.BufferAttribute(fur, 4));
    g.setAttribute('color', new THREE.BufferAttribute(colr, 3));
    const sh = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { const v = gloss && B.reg[i] === COAT ? gloss : SHINE[B.reg[i]]; sh[i * 2] = v[0]; sh[i * 2 + 1] = v[1]; }
    g.setAttribute('shine', new THREE.BufferAttribute(sh, 2));
    g.setAttribute('cloth', new THREE.BufferAttribute(new Float32Array(n * 4), 4));          // (no cloth: body.js's CLOTH_GLSL)
    g.setAttribute('wnd', new THREE.BufferAttribute(new Float32Array(n), 1));                // (and no wounds: body.js's WOUND_GLSL)
    g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint16Array(B.bi), 4));
    g.setAttribute('skinWeight', new THREE.BufferAttribute(new Float32Array(B.bw), 4));
    return g;
  }
  // one geometry per look and level of detail, shared by every animal that looks like that
  const GEO = {};
  function geo(kind, stag, q) { const k = kind + (stag ? 'S' : '') + q; return GEO[k] || (GEO[k] = build(kind, stag, q)); }
  // the coat standing off it (fur.js), in Fa.layers layers; null for a short-haired animal
  function coat(kind, stag) {
    const k = kind + (stag ? 'S' : '') + 'c' + Fa.layers;
    return k in GEO ? GEO[k] : (GEO[k] = SP[kind].fur.body ? HK.Fur.shells(geo(kind, stag, 1), Fa.layers, 0.004) : null);
  }

  // ------------------------------------------------------------------ one animal's meshes
  const IDENT = new THREE.Matrix4();
  let shadowOnly = null;
  function make(a, scene) {
    const D = dims(a.kind), S = a.fa, bones = [], inv = [];
    for (let i = 0; i < NB; i++) {
      const bn = new THREE.Bone(), p = D.bind[i];
      bn.matrixAutoUpdate = false; bn.matrixWorld.makeTranslation(p.x, p.y, p.z);
      bones.push(bn); inv.push(new THREE.Matrix4().makeTranslation(-p.x, -p.y, -p.z));
    }
    const skel = new THREE.Skeleton(bones, inv), mat = HK.Fur.skin(HK.Body.material(), D.P.fur.hair);
    // a little difference between one animal and the next
    const k = 0.9 + 0.2 * S.seed, w = (S.seed * 13.7 % 1 - 0.5) * 0.08;
    mat.color.setRGB(k * (1 + w), k, k * (1 - w));
    const sphere = new THREE.Sphere(new THREE.Vector3(), D.rad);
    const mk = (q, g, mt) => {
      const m = new THREE.SkinnedMesh(g || geo(a.kind, S.stag, q), mt || mat);
      m.bind(skel, IDENT);
      m.boundingSphere = sphere; m.frustumCulled = true; m.castShadow = false; m.receiveShadow = false; m.matrixAutoUpdate = false; m.visible = false;
      scene.add(m);
      return m;
    };
    const body = { hi: null, lo: mk(0), fur: null, furN: 0, bones, mat, sphere, skel, mk, scene, coat: () => coat(a.kind, S.stag) };
    Fa.list.push(body);
    return body;
  }
  function show(body, near, shadow, close) {
    const lo = body.lo;
    if (close && Fa.layers && body.furN !== Fa.layers) {
      if (body.fur) { body.scene.remove(body.fur); body.fur.material.dispose(); body.fur = null; }
      const g = body.coat(); body.furN = Fa.layers;
      if (g) body.fur = body.mk(1, g, HK.Fur.coat(body.mat, HK.Body.material));
    }
    if (body.fur) body.fur.visible = !!(close && near && Fa.layers);
    if (near) {
      if (!body.hi) body.hi = body.mk(1);
      body.hi.visible = true;
      if (!shadowOnly) shadowOnly = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
      lo.visible = shadow; lo.material = shadowOnly; lo.castShadow = true;
    } else {
      if (body.hi) body.hi.visible = false;
      lo.visible = true; lo.material = body.mat; lo.castShadow = shadow;
    }
  }
  Fa.hideAll = function () { for (const b of Fa.list) { b.lo.visible = false; if (b.hi) b.hi.visible = false; if (b.fur) b.fur.visible = false; } };
  Fa.clear = function (scene) {
    for (const b of Fa.list) {
      for (const m of [b.lo, b.hi, b.fur]) if (m) (scene || b.scene).remove(m);
      b.mat.dispose(); if (b.fur) b.fur.material.dispose(); b.skel.dispose(); b.dead = true;
    }
    Fa.list.length = 0;
  };
  Fa.tris = kind => [geo(kind, false, 1).index.count / 3, geo(kind, false, 0).index.count / 3];

  // ------------------------------------------------------------------ each step: the body, neck and head
  const F0 = V(), L0 = V(), Fb = V(), Ub = V(), Lb = V(), t1 = V(), t2 = V(), _a = V(), _b = V();
  const XA = new THREE.Vector3(1, 0, 0), YA = new THREE.Vector3(0, 1, 0), ZA = new THREE.Vector3(0, 0, 1);
  const qT = new THREE.Quaternion(), qU = new THREE.Quaternion(), eu = new THREE.Euler(0, 0, 0, 'YXZ');
  // a bone that keeps its parent's turn (qp), then turned by the smallest rotation that points it along dir
  function rotTo(out, qp, bindDir, dir) {
    _a.copy(bindDir).applyQuaternion(qp);
    _b.copy(dir).normalize();
    qU.setFromUnitVectors(_a, _b);
    out.copy(qU).multiply(qp);
  }
  Fa.init = function (a) {
    const v = V;
    a.J = { hip: v(), sh: v(), base: v(), head: v(), snout: v(), jaw: v(), tail: v(), t0: v(), t1: v(), ears: [v(), v()], legs: [] };
    for (let i = 0; i < 4; i++) a.J.legs.push({ top: v(), kn: v(), low: v(), ft: v() });
    const D = dims(a.kind);
    a.fr = { F: v(), R: v(), Ua: v() };
    a.caps = [[a.J.head, a.J.snout, D.A.headR, 'head'], [a.J.hip, a.J.sh, D.A.br + 0.03, 'body']];
    a.eye = a.J.head;
    a.gait = 0; a.moveAmt = 0; a.runAmt = 0; a.lieK = 0; a.biteK = 0; a.animT = Math.random() * 9; a.headLow = 0;
    let hsh = 7;
    for (const ch of String(a.id)) hsh = (hsh * 31 + ch.charCodeAt(0)) | 0;
    const seed = ((hsh >>> 0) % 997) / 997;
    const q = [];
    for (let i = 0; i < NB; i++) q.push(new THREE.Quaternion());
    a.fa = { ph: seed, lx: null, lz: null, seed, stag: (a.kind === 'deer' || a.kind === 'ox') && (hsh >>> 3) % 2 === 0, side: (hsh >>> 5) % 2 ? 1 : -1, q, qB: new THREE.Quaternion(), look: 0, ear: 0 };
    const J = a.J;
    a.fa.pts = [J.hip, J.sh, J.base, J.head, J.jaw, J.t0, J.t1, J.ears[0], J.ears[1]];
    for (const L of J.legs) a.fa.pts.push(L.top, L.kn, L.low);
    Fa.solve(a, 0);
  };
  Fa.solve = function (a, dt) {
    const D = dims(a.kind), A = D.A, P = D.P, J = a.J, S = a.fa, W = HK.World, q = S.q;
    a.animT += dt;
    const mv = a.moveAmt, run = a.runAmt, lie = a.lieK, bite = a.biteK;
    // the distance covered drives the feet, the same for animals moved here and those moved over the network. Turning
    // counts too (the feet are about R from the middle, so a turn moves them R × the angle), so an animal that turns on
    // the spot steps round instead of sliding its feet.
    let dist = 0, arc = 0;
    const R = A.len * 0.5 + 0.08;
    if (S.lx != null) { dist = Math.hypot(a.pos.x - S.lx, a.pos.z - S.lz); if (dist > 1.5) dist = 0; }
    if (S.lyaw != null) { const dy = HK.angDiff(a.yaw, S.lyaw); if (Math.abs(dy) < 1) { arc = Math.abs(dy) * R; if (dy) S.tsg = Math.sign(dy); } }
    S.lx = a.pos.x; S.lz = a.pos.z; S.lyaw = a.yaw;
    const turnK = smooth(0.05, 0.4, dt > 0 ? arc / dt : 0);           // turning on the spot steps like walking slowly
    const mvE = Math.max(mv, turnK);
    const cyc = lerp(P.walkC, P.runC, run) * lerp(0.45, 1, smooth(0.15, 0.9, mvE));
    S.ph = (S.ph + (dist + arc) / cyc) % 1;
    S.cyc = cyc; S.R = R;
    if (dt > 0) {
      S.turnK = HK.damp(S.turnK || 0, turnK, 8, dt);
      S.share = HK.damp(S.share || 0, dist + arc > 1e-5 ? arc / (dist + arc) : 0, 8, dt);   // how much of the stepping is turning
    }
    const ph = S.ph;
    // walking it bobs; galloping it rocks (front up as the hind feet push off, then the back) and the back flexes
    const gal = smooth(0.45, 1, run) * mv * (1 - lie);
    const bob = 0.012 * Math.cos(2 * TAU * ph) * mv * (1 - run) * (1 - lie);
    const rockF = P.rock * gal * Math.sin(TAU * (ph - 0.15)), rockH = -0.6 * rockF;
    S.flex = P.flex * gal * Math.cos(TAU * (ph - 0.97));
    const lunge = 0.07 * bite;
    const sy = Math.sin(a.yaw), cy = Math.cos(a.yaw), L2 = A.len / 2;
    F0.set(sy, 0, cy); L0.set(cy, 0, -sy);
    const fx = a.pos.x + sy * L2, fz = a.pos.z + cy * L2, bx = a.pos.x - sy * L2, bz = a.pos.z - cy * L2;
    // (swimY: the stampede's oxen swim deep water, as if on a floor that far down)
    const fl = a.swimY != null ? a.swimY : -1e9, gf = Math.max(W.h(fx, fz), a.pos.y - 0.6, fl), gb = Math.max(W.h(bx, bz), a.pos.y - 0.6, fl);
    const lieH = A.br * 0.8 + 0.03, tl = lie * 1.45 * S.side, side = Math.sin(tl) * 0.1;
    J.sh.set(fx, gf + lerp(D.sh.y, lieH, lie) + bob + rockF, fz).addScaledVector(F0, lunge).addScaledVector(L0, -side);
    J.hip.set(bx, gb + lerp(D.hip.y, lieH, lie) + bob * 0.6 + rockH, bz).addScaledVector(F0, lunge).addScaledVector(L0, -side);
    // how the body is turned: its heading, its pitch (the slope and the rocking), rolled onto its side when dead
    const pitch = Math.atan2(J.sh.y - J.hip.y, A.len) - D.slope * (1 - lie);
    eu.set(-pitch, a.yaw, tl); S.qB.setFromEuler(eu);
    const qB = S.qB, qP = q[PEL], qC = q[CHE];
    qP.copy(qB).multiply(qT.setFromAxisAngle(XA, -S.flex)); qC.copy(qB).multiply(qT.setFromAxisAngle(XA, S.flex));
    Fb.copy(ZA).applyQuaternion(qB); Ub.copy(YA).applyQuaternion(qB); Lb.copy(XA).applyQuaternion(qB);
    a.fr.F.copy(Fb); a.fr.R.copy(Lb).negate(); a.fr.Ua.copy(Ub);
    // the head: carried lower and further forward at a run, down to graze or root, level to bite, looking about
    let el = D.el0, hp = D.hp0;
    el += P.runEl * run * (1 - lie); hp += P.runHp * run * (1 - lie);
    el = lerp(el, D.el0 + P.grazeEl, a.headLow); hp = lerp(hp, P.grazeHp, a.headLow);
    if (a.kind === 'boar') el += 0.07 * Math.sin(a.animT * 6.5) * a.headLow;
    el = lerp(el, D.el0 + P.biteEl, bite); hp = lerp(hp, D.hp0 + P.biteHp, bite);
    el += P.nod * Math.sin(2 * TAU * ph + 1) * mv * (1 - run) - 1.5 * rockF;
    // looking: at its quarry when it has one in sight, otherwise now and then about
    let look = 0;
    const tg = a.ai && a.ai.target;
    if (tg && tg.pos && a.alive) {
      const d2 = (tg.pos.x - a.pos.x) ** 2 + (tg.pos.z - a.pos.z) ** 2;
      if (d2 < 900) look = clamp(HK.angDiff(Math.atan2(tg.pos.x - a.pos.x, tg.pos.z - a.pos.z), a.yaw), -0.75, 0.75);
    } else if (a.alive) look = 0.55 * Math.sin(a.animT * 0.31 + S.seed * 9) * smooth(0.3, 0.9, Math.sin(a.animT * 0.17 + S.seed * 5)) * (1 - run);
    S.look = HK.damp(S.look, look, 4, dt || 0.016);
    const yw = S.look * (1 - lie);
    el = lerp(el, -0.25, lie); hp = lerp(hp, -0.05, lie);
    J.base.copy(D.base).sub(D.sh).applyQuaternion(qC).add(J.sh);
    const ce = Math.cos(el), ch = Math.cos(hp), hy = yw * 1.5;
    t1.set(ce * Math.sin(yw), Math.sin(el), ce * Math.cos(yw)).applyQuaternion(qC);
    J.head.copy(J.base).addScaledVector(t1, D.neckLen);
    t2.set(ch * Math.sin(hy), Math.sin(hp), ch * Math.cos(hy)).applyQuaternion(qC);
    J.snout.copy(J.head).addScaledVector(t2, D.sLen);
    // keep the head out of the ground
    const gh = W.h(J.snout.x, J.snout.z) + 0.025;
    if (J.snout.y < gh) { const k = gh - J.snout.y; J.snout.y += k; J.head.y += k * 0.6; }
    rotTo(q[NEK], qC, D.dN, t1.subVectors(J.head, J.base));
    rotTo(q[HED], q[NEK], D.dH, t2.subVectors(J.snout, J.head));
  };

  // ------------------------------------------------------------------ when drawn: legs, tail, jaw, ears, and the bones
  const OFF_W = [0.25, 0.75, 0, 0.5], OFF_T = [0.5, 1, 0, 0.5], _off = [0, 0, 0, 0], _one = new THREE.Vector3(1, 1, 1), _pp = V();
  function pose(body, a, off) {
    const D = dims(a.kind), A = D.A, P = D.P, J = a.J, S = a.fa, q = S.q, W = HK.World;
    const mv = a.moveAmt, run = a.runAmt, lie = a.lieK, bite = a.biteK, T = a.animT, ph = S.ph, qB = S.qB, qP = q[PEL], qC = q[CHE];
    Fb.copy(ZA).applyQuaternion(qB); Ub.copy(YA).applyQuaternion(qB);
    const sy = Math.sin(a.yaw), cy = Math.cos(a.yaw);
    F0.set(sy, 0, cy); L0.set(cy, 0, -sy);
    // footfalls: a walk (one foot at a time), a trot (diagonal pairs), then a gallop (hind pair, then front pair)
    const k1 = smooth(0.05, 0.4, run), k2 = smooth(0.5, 0.9, run), G = P.gallop;
    for (let i = 0; i < 4; i++) _off[i] = lerp(lerp(OFF_W[i], OFF_T[i], k1), G[i], k2);
    const mvE = Math.max(mv, S.turnK || 0), sh = S.share || 0;
    const duty = lerp(0.62, 0.36, run), stride = duty * (S.cyc || P.walkC) * smooth(0, 0.3, mvE) * (1 - lie), lunge = 0.07 * bite;
    // the part of each step that is turning: how far the body turns while a foot is down (the foot stays put meanwhile)
    const turnA = stride * sh / (S.R || 0.5) * (S.tsg || 1), fwd = stride * (1 - sh);
    for (let i = 0; i < 4; i++) {
      const g = D.legs[i], Lg = J.legs[i], front = g.front;
      Lg.top.copy(g.top).sub(front ? D.sh : D.hip).applyQuaternion(front ? qC : qP).add(front ? J.sh : J.hip);
      let u = ph + _off[i]; u -= Math.floor(u);
      let along, ang, lift = 0, fold = 0;
      if (u < duty) { along = fwd * (0.5 - u / duty); ang = turnA * (0.5 - u / duty); }
      else { const k = (u - duty) / (1 - duty), e = smooth(0, 1, k) - 0.5; along = fwd * e; ang = turnA * e; fold = Math.sin(Math.PI * k); lift = fold * P.lift * lerp(0.7, 1.5, run) * smooth(0, 0.3, mvE); }
      // the foot's own heading: the body's, less the turn since it was put down
      const fy = a.yaw + ang, fs = Math.sin(fy), fc = Math.cos(fy);
      const fz = g.ft.z + along + lunge, hx = a.pos.x + fc * g.ft.x + fs * fz, hz = a.pos.z - fs * g.ft.x + fc * fz;
      Lg.ft.set(hx, Math.max(W.h(hx, hz), a.swimY != null ? a.swimY : -1e9) + 0.004 + lift, hz);
      let th = front ? lerp(TH_F, lerp(1.15, 1.6, run), fold) : lerp(TH_H, lerp(0.75, 1.0, run), fold);
      if (lie > 0) {
        // limp: the leg lies out from the body (on its side now), sagging to the ground
        t1.set(g.s * 0.02, -g.len * 0.86, front ? 0.12 : -0.14).applyQuaternion(qB).add(Lg.top);
        t1.y = Math.max(t1.y - 0.08, W.h(t1.x, t1.z) + 0.03);
        Lg.ft.lerp(t1, lie);
        th = lerp(th, front ? 0.45 : 0.6, lie);
      }
      solveLeg(Lg.top, Lg.kn, Lg.low, Lg.ft, Fb, Ub, th, front, g.a, g.b, g.c);
    }
    // tail
    J.t0.copy(D.t0).sub(D.hip).applyQuaternion(qP).add(J.hip);
    let e1 = P.tail[2], e2 = P.tail[3], y1 = 0, y2 = 0;
    const sway = Math.sin(TAU * ph) * mv;
    if (a.kind === 'wolf') { e1 = lerp(e1, -0.35, run) + 0.5 * bite; e2 = lerp(e2, -0.4, run) + 0.4 * bite; y1 = 0.12 * sway; y2 = 0.2 * sway; }
    else if (a.kind === 'hound') { const wag = Math.sin(T * 11) * (0.25 + 0.2 * (1 - run)); e1 = lerp(e1, -0.15, run); e2 = lerp(e2, -0.25, run); y1 = wag; y2 = wag * 1.4; }
    else if (a.kind === 'deer') { const flag = smooth(0.25, 0.7, run); e1 = lerp(e1, 0.95, flag); e2 = lerp(e2, 1.15, flag); y1 = 0.08 * Math.sin(T * 1.3 + S.seed * 9) * (1 - flag); }
    else { const sw = Math.sin(T * 3.2 + S.seed * 9); e1 += 0.25 * run; e2 += 0.15 * run; y1 = 0.45 * sw; y2 = 0.6 * sw; }
    e1 = lerp(e1, -0.12, lie); e2 = lerp(e2, -0.1, lie); y1 *= 1 - lie; y2 *= 1 - lie;
    t1.set(Math.sin(y1) * Math.cos(e1), Math.sin(e1), -Math.cos(y1) * Math.cos(e1)).applyQuaternion(qP);
    J.t1.copy(J.t0).addScaledVector(t1, D.tl1);
    t2.set(Math.sin(y2) * Math.cos(e2), Math.sin(e2), -Math.cos(y2) * Math.cos(e2)).applyQuaternion(qP);
    J.tail.copy(J.t1).addScaledVector(t2, D.tl2);
    rotTo(q[TA1], qP, D.dT1, t1); rotTo(q[TA2], q[TA1], D.dT2, t2);
    // jaw: open to bite, panting at a run, chewing while grazing; a dead animal's hangs a little open
    let jo = P.jawBite * bite + P.pant * smooth(0.3, 0.8, run) * (0.85 + 0.15 * Math.sin(T * 14));
    if (a.kind === 'deer') jo += 0.06 * (1 + Math.sin(T * 9)) * a.headLow;
    jo = lerp(jo, 0.12, lie);
    q[JAW].copy(q[HED]).multiply(qT.setFromAxisAngle(XA, jo));
    J.jaw.copy(D.jaw).sub(D.head).applyQuaternion(q[HED]).add(J.head);
    // ears: pinned back to bite or at a gallop, a flick now and then
    let pin = 0;
    if (a.kind === 'wolf' || a.kind === 'hound') pin = 0.75 * Math.max(bite, 0.7 * smooth(0.4, 0.9, run));
    else if (a.kind === 'deer') pin = 0.35 * smooth(0.4, 0.9, run) - 0.15 * (1 - mv) * (a.ai && a.ai.state === 'flee' ? 1 : 0);
    else pin = 0.3 * run - 0.2 * (a.ai && a.ai.state === 'alert' ? 1 : 0);
    pin = lerp(pin, 0.9, lie);
    for (let k = 0; k < 2; k++) {
      const sg = k === 0 ? 1 : -1, fl = Math.pow(Math.max(0, Math.sin(T * (0.9 + k * 0.23) + S.seed * 20)), 30) * 0.5 * (1 - lie);
      J.ears[k].copy(D.ears[k]).sub(D.head).applyQuaternion(q[HED]).add(J.head);
      q[EAL + k].copy(q[HED]).multiply(qT.setFromAxisAngle(YA, sg * (0.1 * S.look + fl))).multiply(qU.setFromAxisAngle(XA, -pin - fl * 0.4));
    }
    // legs
    for (let i = 0; i < 4; i++) {
      const g = D.legs[i], Lg = J.legs[i], b0 = LEG + i * 3;
      rotTo(q[b0], g.front ? qC : qP, g.dU, t1.subVectors(Lg.kn, Lg.top));
      rotTo(q[b0 + 1], q[b0], g.dL, t1.subVectors(Lg.low, Lg.kn));
      rotTo(q[b0 + 2], q[b0 + 1], g.dF, t1.subVectors(Lg.ft, Lg.low));
    }
    // and the bones themselves
    const bn = body.bones, pts = S.pts;
    for (let i = 0; i < NB; i++) bn[i].matrixWorld.compose(_pp.copy(pts[i]).add(off), q[i], _one);
  }
  // draw one animal: near (the detailed mesh), shadow (whether it casts one), off (how far to shift it, for drawing in
  // between simulation steps), flash (its flashK: how freshly it was hit, for body.js's B.hit)
  Fa.draw = function (a, scene, near, shadow, off, flash, close) {
    let b = a.mesh;
    if (!b || b.dead) b = a.mesh = make(a, scene);
    pose(b, a, off);
    show(b, near, shadow, close);
    b.sphere.center.copy(a.J.hip).lerp(a.J.sh, 0.5).add(off);
    HK.Body.hit(b.mat, flash);
  };
  Fa.SP = SP; Fa.dims = dims;
})();
