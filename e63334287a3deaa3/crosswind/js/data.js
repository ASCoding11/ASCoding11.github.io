/* Crosswind aircraft data: CW.SPEC (shape and book numbers, js/layout.js) plus what the flight model needs.
   Coefficients are per radian; speeds m/s; inertias kg m2 at the listed mass, as [pitch, yaw, roll]. No three.js: Node reads it. */
(function () {
  'use strict';
  const CW = (typeof window !== 'undefined' ? window : globalThis).CW, A = CW.AIRCRAFT = {}, K = CW.KT, DEG = CW.DEG;

  const add = (id, o) => { A[id] = Object.assign({}, CW.SPEC[id], o); };

  add('primer', {
    I: [1825, 2667, 1285], fuelCap: 150,                     // kg of fuel in full tanks
    // lift: at zero angle, slope, width of the rounded top; flaps by step: added lift, maximum, added drag
    cl0: 0.33, cla: 4.9, round: 0.05, flapCl: [0, 0.22, 0.42, 0.6], clMax: [1.66, 1.88, 2.06, 2.24], flapCd: [0, 0.008, 0.022, 0.045], flapRate: 6,
    cd0: 0.034, k: 0.057, cdWind: 0.0195, cdGear: 0,         // cdWind: what a windmilling or idling propeller adds
    // pitch: stiffness, damping, elevator, trim; trimKt: the speed it holds with the trim wheel in the middle
    cma: -0.9, cmq: -16, cme: 0.52, cmt: 0.13, trimKt: 80, cmFlap: -0.15,
    cyb: -0.5, clb: -0.09, clr: 0.085, clda: 0.075, cnb: 0.072, cnr: -0.12, cnp: -0.025, cnda: -0.011, cndr: 0.062,
    // propeller: thrust at full power = t0 - tk x TAS; wash: added pressure on the tail at full power (Pa); pyaw: left yawing moment, Nm
    t0: 2760, tk: 17, wash: 260, pyaw: 650, spool: 0.35, flow: 0.0105,
    steer: 28 * DEG, brakeMu: 0.32, squat: 0.08,
    pitchTo: 9 * DEG, pitchFlare: 8 * DEG, flareH: 5, climbKt: 76, liftKt: 55, appKt: 63, turn: 25 * DEG,
    gLimit: [6, -3], crashVs: 6.1, crashVsEasy: 6.5,
    buffetAt: 0.81,
    strikes: { nose: [[0, -0.87, -2.2]], tail: [[0, 0.1, 5.6]], wing: [[-5.5, 0.93, 0.05], [5.5, 0.93, 0.05]], belly: [[0, -0.75, -0.6], [0, -0.55, 1.6]], top: [[0, 1.05, 0], [0, 1.4, 5.6]] }
  });

  add('tussock', {
    I: [1150, 1750, 920], fuelCap: 100,
    cl0: 0.32, cla: 4.8, round: 0.055, flapCl: [0, 0.34, 0.62], clMax: [1.58, 1.86, 2.1], flapCd: [0, 0.018, 0.058], flapRate: 16,
    cd0: 0.046, k: 0.064, cdWind: 0.016, cdGear: 0,
    cma: -0.8, cmq: -14, cme: 0.55, cmt: 0.14, trimKt: 68, cmFlap: -0.14,
    cyb: -0.45, clb: -0.08, clr: 0.085, clda: 0.082, cnb: 0.065, cnr: -0.11, cnp: -0.025, cnda: -0.014, cndr: 0.068,
    t0: 2600, tk: 16.5, wash: 300, pyaw: 550, spool: 0.35, flow: 0.009,
    steer: 30 * DEG, brakeMu: 0.28, squat: 0.09,
    pitchTo: 7 * DEG, pitchFlare: 10 * DEG, flareH: 3.5, climbKt: 66, liftKt: 42, appKt: 50, turn: 25 * DEG,
    gLimit: [6, -3], crashVs: 6.1, crashVsEasy: 6.5,
    buffetAt: 0.81,
    strikes: { nose: [[0, -1.02, -1.95]], tail: [[0, 0.15, 4.9]], wing: [[-5.36, 0.98, 0.05], [5.36, 0.98, 0.05]], belly: [[0, -0.7, -0.6], [0, -0.35, 1.6]], top: [[0, 1.1, 0], [0, 1.25, 4.6]] }
  });

  add('isobar', {
    I: [3.3e6, 4.3e6, 1.35e6], fuelCap: 15000,
    cl0: 0.2, cla: 5.3, round: 0.045, flapCl: [0, 0.4, 0.62, 0.75, 1.25], clMax: [1.47, 2.0, 2.25, 2.42, 2.74], flapCd: [0, 0.01, 0.018, 0.028, 0.078], flapRate: 3,
    cd0: 0.0188, k: 0.0432, cdWind: 0.0012, cdGear: 0.022, cdSpoil: 0.045, clSpoil: 0.5, gearTime: 8,
    cma: -1.3, cmq: -24, cme: 0.95, cmt: 0.3, trimKt: 210, cmFlap: -0.14,
    cyb: -0.8, clb: -0.12, clr: 0.11, clda: 0.055, cnb: 0.12, cnr: -0.22, cnp: -0.03, cnda: -0.006, cndr: 0.085,
    t0: 166000, spool: 2.2, flow: 1.3,                       // t0: both engines at full lever, standing still at sea level (a normal, reduced take-off setting)
    steer: 60 * DEG, brakeMu: 0.27, squat: 0.16,
    pitchTo: 12.5 * DEG, pitchFlare: 6.5 * DEG, flareH: 14, climbKt: 165, liftKt: 140, appKt: 137, turn: 25 * DEG,
    gLimit: [3.5, -1.5], crashVs: 5.08, crashVsEasy: 6,
    buffetAt: 0.89,
    strikes: { nose: [[0, -1.3, -16.4]], tail: [[0, -0.34, 15]], wing: [[-17, 0.45, 4], [17, 0.45, 4]], belly: [[0, -1.9, -8], [0, -1.9, 4], [-5.75, -2.5, -4.6], [5.75, -2.5, -4.6]], top: [[0, 2.1, -8], [0, 7.5, 18]] }
  });
  CW.data = A;
})();
