/*
 * Authored poses (TL.Poses): how a person swings, falls, dives, clings and throws a line, which no motion capture has.
 * Each is written as directions in the character's own upright frame (+X their left, +Y up, +Z ahead); bake() turns them into ordinary library
 * poses, so they blend with the captured clips. The turn of the whole body in the air is not here (hero.js, actor.tilt).
 *   arm: { ua upper arm, fa forearm, fd fingers, pm palm faces, cl shoulder raised (deg) }   leg: { th thigh, sh shin, kn knee faces, ft toes }
 *   back: [pitch, yaw, roll] over the spine (deg; + forward, + left, + right shoulder down), head: the same over neck and head, p: the hips moved
 */
(function () {
  'use strict';
  var T = THREE, M = TL.M, D = Math.PI / 180, S = TL.Poses = { ready: false, P: {} };
  var arm = function (ua, fa, fd, pm, cl) { return { ua: ua, fa: fa, fd: fd || fa, pm: pm, cl: cl || 0 }; }, leg = function (th, sh, ft, kn) { return { th: th, sh: sh, ft: ft, kn: kn }; };
  // one side written down stands for both unless l and r differ (x is mirrored)
  var DEF = {
    // THE SWING, in the order a trapeze flyer goes through it, as with the right hand on the line (the other way round is made below). The hand on the
    // line is put there by hero.js. down: strung out behind the line, one knee ahead · low: the bottom, as long as they go · up: everything thrown ahead
    down: { back: [-16, -8, 4], head: [-12, 6, 0], armL: arm([.66, -.40, -.64], [.52, -.52, -.68], [.4, -.7, -.6], [.1, -.5, -.85], 2), armR: arm([-.1, .97, .22], [-.02, .98, .18], [0, 1, 0], [.9, 0, .3], 26), l: leg([.10, -.93, .34], [.03, -.62, -.78], [.03, -.86, -.5]), r: leg([-.07, -.84, -.54], [-.02, -.70, -.71], [-.02, -.72, -.69]) },
    low: { back: [-6, -4, 6], head: [-8, 4, 0], armL: arm([.60, -.74, -.32], [.52, -.80, .02], [.4, -.88, .2], [.1, -.8, -.6], 0), armR: arm([-.1, .97, .1], [-.02, .99, .08], [0, 1, 0], [.9, 0, .3], 30), l: leg([.08, -.97, .24], [.02, -.86, -.50], [.04, -.96, -.1]), r: leg([-.06, -.985, -.16], [-.02, -.94, -.34], [-.02, -.98, -.2]) },
    up: { back: [22, 6, 2], head: [-20, -4, 0], armL: arm([.62, .10, .78], [.34, .44, .83], [.3, .6, .74], [0, -.8, .5], 12), armR: arm([-.1, .97, .1], [-.02, .99, .08], [0, 1, 0], [.9, 0, .3], 20), l: leg([.12, .02, .99], [.05, -.30, .95], [.04, .3, .95]), r: leg([-.12, -.30, .95], [-.03, -.78, .62], [-.03, -.2, .98]) },
    // heavy and square, both hands on the line: Marlow
    downM: { back: [-10, 0, 0], head: [-8, 0, 0], arm: arm([.3, .9, .2], [-.1, .95, .1], [0, 1, 0], [-.9, 0, .3], 22), l: leg([.16, -.90, -.40], [.06, -.66, -.75], [.05, -.8, -.6]), r: leg([-.16, -.98, .10], [-.06, -.74, -.67], [-.05, -.9, -.4]) },
    lowM: { back: [0, 0, 0], head: [-8, 0, 0], arm: arm([.3, .9, .2], [-.1, .95, .1], [0, 1, 0], [-.9, 0, .3], 28), l: leg([.14, -.98, .12], [.05, -.93, -.36], [.05, -.98, -.1]), r: leg([-.14, -.98, -.02], [-.05, -.93, -.36], [-.05, -.98, -.1]) },
    upM: { back: [20, 0, 0], head: [-16, 0, 0], arm: arm([.3, .9, .2], [-.1, .95, .1], [0, 1, 0], [-.9, 0, .3], 16), l: leg([.20, -.10, .97], [.06, -.86, .50], [.1, -.2, .97]), r: leg([-.20, -.26, .94], [-.06, -.92, .38], [-.1, -.3, .95]) },
    // STANDING ABOUT, each in their own way, laid over the captured standing move by TL.Stand. Marlow: broad, heavy arms held off the body · Dez: one knee
    // loose, round-backed, hands by the pockets · Pip: straight up on one leg, the other foot turned out, a hand on the hip
    standMarlow: { p: [0, 0, .030], back: [-2, 0, 0], head: [0, 0, 0], armL: arm([.48, -.87, -.08], [.05, -.88, .47], [-.05, -.92, .38], [-.86, 0, -.40], 3), armR: arm([-.50, -.86, .02], [-.10, -.80, .59], [.05, -.86, .5], [.86, 0, -.40], 2), l: leg([.19, -.968, .16], [.17, -.970, -.17], [.30, -.42, .86]), r: leg([-.19, -.968, .13], [-.17, -.965, -.20], [-.34, -.42, .84]) },
    standDez: { p: [-.035, -.02, .032], back: [13, 7, -3], head: [-11, -6, 5], armL: arm([.34, -.90, -.26], [-.10, -.70, .71], [-.45, -.80, .40], [-.70, .1, -.68], 1), armR: arm([-.26, -.95, -.16], [-.12, -.92, .37], [.05, -.95, .3], [.92, 0, -.35], -2), l: leg([.17, -.91, .38], [.10, -.98, -.17], [.36, -.42, .83]), r: leg([-.03, -.985, .16], [-.05, -.955, -.29], [-.16, -.42, .89]) },
    standPip: { p: [.03, 0, .010], back: [0, -6, 4], head: [-1, 5, -4], armL: arm([.24, -.95, -.20], [.10, -.98, .16], [.06, -.99, .1], [-.95, 0, -.2], 0), armR: arm([-.66, -.66, -.36], [.70, -.62, .36], [.42, -.42, .80], [.80, -.30, -.45], 4), l: leg([.01, -.995, .10], [.00, -.985, -.17], [.06, -.42, .9]), r: leg([-.16, -.965, .21], [-.12, -.985, -.12], [-.62, -.42, .66]) },
    // FACING AN ENEMY, laid over the ready stance by TL.Stand. Marlow: broad and low, open hands apart, ready to take hold · Dez: side-on and light, the front hand loose, the back one by the chin · Pip: small and springy, both fists by the cheeks
    // the enemies facing you: the cutter with his tool up and a hand out, the thrower with his arm cocked, the big one with it on his shoulder (js/foes.js, WAY)
    guardHand: { p: [0, -.095, .085], back: [13, -14, 0], head: [-9, 12, 0], armL: arm([.42, -.70, .56], [-.28, .42, .86], [-.18, .62, .76], [-.35, -.60, .70], 3), armR: arm([-.46, -.86, .12], [.20, .26, .94], [.16, -.12, .98], [.96, .10, -.15], 4), l: leg([.30, -.86, .42], [.06, -.97, -.20], [.25, -.42, .87]), r: leg([-.32, -.94, .10], [-.16, -.88, -.44], [-.55, -.42, .72]) },
    guardThrower: { p: [0, -.060, .030], back: [2, -30, 0], head: [-2, 27, 0], armL: arm([.30, -.66, .68], [-.12, .30, .94], [-.10, .12, .98], [-.45, -.85, .10], 4), armR: arm([-.80, -.56, -.16], [.02, .84, .52], [.05, .72, .68], [.55, -.45, .60], 6), l: leg([.16, -.925, .345], [.02, -.98, -.18], [.10, -.42, .90]), r: leg([-.16, -.97, -.02], [-.10, -.86, -.50], [-.45, -.60, .66]) },
    guardHeavy: { p: [0, -.087, .040], back: [9, -8, -3], head: [-6, 7, 2], armL: arm([.62, -.72, .26], [-.10, -.30, .94], [-.18, -.42, .88], [-.75, -.60, .10], 2), armR: arm([-.46, -.76, .44], [.02, .82, .56], [.05, .90, -.42], [.96, -.02, .10], 7), l: leg([.34, -.88, .32], [.07, -.98, -.16], [.35, -.42, .84]), r: leg([-.36, -.92, .08], [-.12, -.93, -.34], [-.55, -.42, .72]) },
    guardMarlow: { p: [0, -.053, .085], back: [12, -6, 0], head: [-8, 5, 0], armL: arm([.50, -.62, .42], [-.12, .36, .92], [-.10, .75, .65], [-.35, -.60, .65], 3), armR: arm([-.55, -.74, .20], [.15, .42, .88], [.10, .75, .65], [.35, -.60, .65], 2), l: leg([.30, -.86, .42], [.06, -.97, -.20], [.25, -.42, .87]), r: leg([-.32, -.94, .10], [-.16, -.88, -.44], [-.55, -.42, .72]) },
    guardDez: { p: [0, -.02, .050], back: [7, -24, 0], head: [-5, 20, 0], armL: arm([.42, -.80, .42], [-.05, .12, .99], [-.05, -.25, .97], [-.60, -.75, -.20], 1), armR: arm([-.30, -.88, .36], [.42, .70, .58], [.25, .80, .55], [.75, -.50, .40], 3), l: leg([.16, -.925, .345], [.02, -.98, -.18], [.10, -.42, .90]), r: leg([-.16, -.97, -.02], [-.10, -.86, -.50], [-.45, -.60, .66]) },
    guardPip: { p: [0, -.049, .095], back: [16, -5, 0], head: [-12, 4, 3], armL: arm([.26, -.84, .48], [-.26, .76, .60], [-.26, .76, .60], [-.80, -.50, .30], 5), armR: arm([-.26, -.92, .28], [.30, .80, .52], [.30, .80, .52], [.80, -.50, .30], 5), l: leg([.24, -.88, .41], [.05, -.965, -.26], [.16, -.42, .89]), r: leg([-.24, -.94, .22], [-.13, -.87, -.48], [-.40, -.50, .77]) },
    // OFF THE LINE. push: the last of the ground · rise: opened out, going up · float: the breath at the top, gathered · fall, fall2: the long way down · reach: feet out for the ground
    push: { back: [-8, 0, 0], head: [-10, 0, 0], armL: arm([.46, -.10, .88], [.20, .55, .81], [.2, .7, .68], [-.6, -.2, .5], 10), armR: arm([-.56, -.52, -.64], [-.34, -.86, -.36], [-.3, -.9, -.2], [.4, -.2, -.8], 0), l: leg([.08, -.62, .78], [.02, -.90, -.44], [.02, -.7, .7]), r: leg([-.07, -.95, -.30], [-.02, -.93, -.37], [-.02, -.97, -.2]) },
    rise: { back: [-18, 0, 0], head: [-14, 0, 0], armL: arm([.80, .44, -.40], [.74, .66, -.10], [.6, .78, .1], [.2, -.5, .8], 16), armR: arm([-.90, .16, -.40], [-.86, .46, -.10], [-.7, .7, .1], [-.2, -.5, .8], 10), l: leg([.10, -.90, .42], [.02, -.82, -.57], [.04, -.95, -.2]), r: leg([-.10, -.92, -.38], [-.03, -.80, -.60], [-.04, -.86, -.5]) },
    // stride: rise when he jumps off a run: the leg he drove with still leads, the one he left the ground with trails, the arms go the other way about
    stride: { back: [2, -12, 0], head: [-6, 8, 0], armL: arm([.52, -.56, -.64], [.30, -.86, .40], [.2, -.7, .68], [-.8, -.2, .2], 4), armR: arm([-.34, -.30, .89], [.04, .46, .89], [.1, .7, .7], [.9, .1, .1], 10), l: leg([.08, -.16, .98], [.02, -.93, -.36], [.02, -.8, .6]), r: leg([-.08, -.62, -.78], [-.03, -.36, -.93], [-.03, -.8, -.6]) },
    float: { back: [16, 6, 0], head: [-6, 0, 0], armL: arm([.74, -.34, .58], [.26, .30, .92], [.2, .5, .85], [-.5, -.6, .4], 8), armR: arm([-.80, -.42, -.42], [-.70, -.10, .70], [-.55, .1, .83], [-.1, -.9, .1], 6), l: leg([.18, -.36, .92], [.06, -.96, -.26], [.05, -.8, .5]), r: leg([-.18, -.70, .69], [-.05, -.80, -.60], [-.05, -.9, .2]) },
    fall: { back: [8, 8, 3], head: [-6, -6, 0], armL: arm([.70, -.30, .64], [.22, .62, .75], [.2, .8, .5], [-.5, -.6, .5], 8), armR: arm([-.78, .22, -.58], [-.66, .74, .10], [-.5, .84, .2], [-.1, -.6, .8], 14), l: leg([.18, -.86, -.48], [.06, -.42, -.90], [.04, -.7, -.7]), r: leg([-.18, -.46, .87], [-.07, -.93, -.36], [-.05, -.8, .5]) },
    fall2: { back: [14, -4, -2], head: [-10, 4, 0], armL: arm([.84, .14, -.10], [.56, .78, .28], [.4, .85, .35], [.0, -.6, .8], 14), armR: arm([-.84, -.12, .20], [-.52, .52, .68], [-.4, .7, .6], [.2, -.6, .7], 8), l: leg([.18, -.72, .66], [.06, -.86, -.50], [.05, -.8, .3]), r: leg([-.18, -.90, .38], [-.06, -.62, -.78], [-.04, -.86, -.4]) },
    // a long way down: flat on the air, chest first (hero.js tips him over). The wind has the arms and the shins
    sky: { back: [-16, 0, 0], head: [-26, 0, 0], armL: arm([.86, .16, -.48], [.40, .91, -.10], [.3, .95, .1], [.1, -.1, .98], 12), armR: arm([-.80, -.06, -.60], [-.52, .84, -.14], [-.4, .9, .1], [-.1, -.1, .98], 8), l: leg([.24, -.86, -.45], [.10, -.36, -.93], [.06, -.7, -.7]), r: leg([-.26, -.84, .48], [-.10, -.90, -.42], [-.08, -.92, -.36]) },
    sky2: { back: [-13, 5, 4], head: [-26, -5, -2], armL: arm([.84, -.04, -.54], [.58, .81, .06], [.4, .9, .1], [.1, -.1, .98], 8), armR: arm([-.90, .12, -.42], [-.30, .95, .02], [-.3, .94, .1], [-.1, -.1, .98], 13), l: leg([.30, -.92, -.26], [.17, -.92, -.36], [.09, -.84, -.54]), r: leg([-.33, -.90, .28], [-.06, -.22, -.97], [-.04, -.58, -.81]) }, // between sky and its mirror: one leg kicked out long, the other folding
    reach: { back: [14, 0, 0], head: [10, 0, 0], armL: arm([.92, -.10, .20], [.74, .30, .58], [.6, .3, .7], [.1, -.8, .5], 10), armR: arm([-.92, -.02, .05], [-.80, .36, .46], [-.6, .4, .6], [-.1, -.8, .5], 10), l: leg([.18, -.80, .56], [.06, -.99, .06], [.1, -.55, .83]), r: leg([-.18, -.94, .26], [-.06, -.94, -.32], [-.1, -.7, .7]) },
    dive: { back: [-6, 0, 0], head: [-26, 0, 0], arm: arm([.34, -.92, -.20], [.12, -.98, -.10], [.05, -.99, -.1], [-.95, 0, -.2], -2), l: leg([.04, -.998, -.03], [.01, -.99, -.10], [.01, -.99, -.1]), r: leg([-.04, -.99, .06], [-.01, -.985, -.15], [-.01, -.99, -.1]) },
    tuck: { back: [44, 0, 0], head: [22, 0, 0], arm: arm([.34, -.70, .62], [-.10, -.86, .50], [-.3, -.8, .5], [-.8, -.2, -.5], 2), l: leg([.14, .22, .96], [.03, -.90, -.42], [.03, -.8, .5]), r: leg([-.14, .16, .97], [-.03, -.92, -.38], [-.03, -.8, .5]) },
    layout: { back: [-18, 0, 0], head: [-16, 0, 0], arm: arm([.97, .05, -.20], [.98, .15, -.05], [.98, .15, 0], [0, -.98, .1], 6), l: leg([.05, -.98, -.16], [.01, -.95, -.30], [.01, -.98, -.2]), r: leg([-.05, -.98, -.16], [-.01, -.95, -.30], [-.01, -.98, -.2]) },
    twist: { back: [-4, 26, 0], head: [0, 18, 0], armL: arm([.10, -.30, .95], [-.80, .10, .58], [-.9, .1, .4], [0, -.3, -.9], 4), armR: arm([-.30, -.30, -.90], [.45, -.10, -.88], [.7, 0, -.7], [0, -.3, .9], 4), l: leg([.04, -.99, .08], [.01, -.98, -.18], [.01, -.98, -.1]), r: leg([-.02, -.99, .12], [.08, -.98, -.16], [.05, -.98, -.1]) },
    zip: { back: [-8, 0, 0], head: [-24, 0, 0], arm: arm([.30, .93, .20], [.02, .99, .10], [0, 1, 0], [-.9, 0, .3], 24), l: leg([.06, -.98, -.18], [.02, -.88, -.46], [.02, -.95, -.3]), r: leg([-.08, -.88, .46], [-.02, -.80, -.60], [-.02, -.95, -.2]) },
    // ON THINGS
    crawlA: { back: [2, 8, 6], head: [-22, 0, 0], armL: arm([.52, .74, .42], [.12, .84, .53], [0, .97, .22], [0, -.22, .97], 18), armR: arm([-.92, -.10, .38], [-.38, .62, .68], [-.1, .97, .22], [0, -.22, .97], 6), l: leg([.55, -.78, .30], [.10, -.85, .10], [.45, -.60, .66]), r: leg([-.84, .10, .54], [-.10, -.98, -.02], [-.55, -.4, .74]) },
    crawlB: { back: [2, -8, -6], head: [-22, 0, 0], armR: arm([-.52, .74, .42], [-.12, .84, .53], [0, .97, .22], [0, -.22, .97], 18), armL: arm([.92, -.10, .38], [.38, .62, .68], [.1, .97, .22], [0, -.22, .97], 6), r: leg([-.55, -.78, .30], [-.10, -.85, .10], [-.45, -.60, .66]), l: leg([.84, .10, .54], [.10, -.98, -.02], [.55, -.4, .74]) },
    perch: { back: [30, 0, 0], head: [-24, 0, 0], p: [0, -.44, -.04], armL: arm([.34, -.70, .62], [.10, -.62, .78], [0, -.8, .6], [-.5, -.8, 0], 0), armR: arm([-.30, -.94, .16], [-.05, -.99, .12], [0, -.8, .6], [0, -.6, -.8], -6), l: leg([.42, -.10, .90], [.05, -.93, -.36], [.24, -.05, .97]), r: leg([-.36, -.30, .88], [-.04, -.88, -.47], [-.2, -.05, .97]) },
    crouch: { back: [40, 0, 0], head: [-30, 0, 0], p: [0, -.36, -.06], arm: arm([.60, -.66, .45], [.30, -.88, .36], [.2, -.9, .4], [-.3, -.4, -.8], 4), l: leg([.34, -.30, .89], [.05, -.90, -.43], [.22, -.05, .97]), r: leg([-.34, -.52, .78], [-.05, -.80, -.60], [-.2, -.05, .97]) },
    kite: { back: [-6, 0, 0], head: [-12, 0, 0], arm: arm([.44, .86, .24], [.06, .98, .18], [0, 1, 0], [0, 0, 1], 26), l: leg([.08, -.97, -.22], [.02, -.80, -.60], [.02, -.9, -.4]), r: leg([-.08, -.86, .50], [-.02, -.88, -.47], [-.02, -.95, 0]) },
    // BLOWS AND LINES
    swingKick: { back: [-16, 0, 0], head: [8, 0, 0], arm: arm([.72, .45, -.45], [.55, .66, -.50], [.4, .8, -.4], [0, -.4, .9], 10), l: leg([.07, -.08, .99], [.01, -.02, 1], [0, .45, .89]), r: leg([-.08, -.06, .99], [-.01, 0, 1], [0, .45, .89]) },
    cock: { back: [30, 0, 0], head: [-18, 0, 0], arm: arm([.70, -.30, .62], [.30, .10, .95], [.2, .4, .9], [0, -.9, .2], 8), l: leg([.10, .34, .93], [.03, -.62, .78], [.02, .2, .98]), r: leg([-.10, .28, .95], [-.03, -.68, .73], [-.02, .2, .98]) },
    yank: { back: [26, 0, 0], head: [-24, 0, 0], armL: arm([.62, .10, .78], [.30, .30, .90], [.2, .4, .9], [0, -.9, .2], 10), armR: arm([-.70, -.10, .70], [-.40, .20, .90], [-.2, .4, .9], [0, -.9, .2], 10), l: leg([.12, -.84, -.52], [.04, -.52, -.85], [.03, -.8, -.6]), r: leg([-.12, -.96, .24], [-.04, -.62, -.78], [-.03, -.85, -.5]) },
    yank2: { back: [12, 14, 0], head: [-30, 0, 0], armL: arm([.80, .30, .52], [.45, .70, .55], [.2, .7, .6], [0, -.9, .2], 14), armR: arm([-.60, .20, .78], [-.30, .10, .95], [-.2, .2, .95], [0, -.9, .2], 10), l: leg([.12, -.70, .70], [.04, -.90, -.42], [.03, -.6, .7]), r: leg([-.12, -.80, -.58], [-.04, -.50, -.86], [-.03, -.85, -.5]) },
        haul: { back: [-22, 0, 0], head: [-4, 0, 0], p: [0, -.13, -.04], arm: arm([.26, .90, .30], [-.32, .82, -.42], [-.3, .8, -.5], [-.9, 0, .1], 26), l: leg([.26, -.78, .57], [.07, -.98, -.18], [.24, 0, .97]), r: leg([-.26, -.93, -.10], [-.07, -.84, -.54], [-.3, -.02, .95]) },
    pull: { back: [-14, -16, 0], head: [10, 12, 0], armL: arm([.42, -.62, .20], [-.10, .20, .97], [-.2, .4, .9], [-.8, 0, -.3], 0), armR: arm([-.62, -.52, -.58], [-.16, .28, .94], [.1, .4, .9], [.9, 0, .1], 2), l: leg([.20, -.76, .62], [.06, -.97, -.22], [.16, -.05, .98]), r: leg([-.24, -.94, -.24], [-.08, -.84, -.54], [-.3, -.1, .94]), p: [0, -.12, -.10] },
    cast: { back: [10, 24, 0], head: [-8, -18, 0], armR: arm([-.24, .12, .96], [-.04, .16, .98], [0, .2, .98], [0, -.98, .1], 10), armL: arm([.66, -.50, -.55], [.40, -.30, .86], [.2, -.2, .95], [-.8, -.2, .3], 2), l: leg([.20, -.90, .38], [.06, -.95, -.30], [.16, -.05, .98]), r: leg([-.20, -.96, -.16], [-.07, -.88, -.46], [-.3, -.1, .94]) },
    hold: { back: [18, 0, 0], head: [-14, 0, 0], p: [0, -.20, 0], arm: arm([.62, -.10, .70], [.46, .34, .82], [.3, .8, .5], [.2, -.5, .84], 12), l: leg([.36, -.72, .58], [.10, -.95, -.28], [.3, -.05, .95]), r: leg([-.36, -.84, .20], [-.10, -.86, -.50], [-.4, -.05, .9]) },
    slam: { back: [50, 0, 0], head: [-34, 0, 0], p: [0, -.40, .04], arm: arm([.30, -.62, .72], [.10, -.94, .32], [.05, -.98, .2], [-.4, -.1, -.9], 2), l: leg([.36, -.34, .87], [.06, -.96, -.26], [.24, 0, .97]), r: leg([-.24, -.90, .30], [-.05, -.30, -.95], [-.04, -.88, .3]) },
    // A BLOW WITH NOTHING UNDERFOOT: there is no floor to push off, so the legs do it. blow: the left fist goes and the right knee drives up against it, the other
    // leg thrown out behind (blowR: the right fist) · sweep: a left hook, both knees swung the other way (sweepR) · spike: the last one, everything in a line behind it
    blow: { back: [8, -10, 0], head: [-6, 6, 0], arm: arm([.62, -.62, .48], [-.10, -.10, .99], [-.2, .2, .96], [-.8, -.3, .4], 8), l: leg([.12, -.90, -.42], [.05, -.52, -.85], [.04, -.80, -.60]), r: leg([-.13, .06, .99], [-.02, -.95, -.30], [-.03, -.86, .5]) },
    sweep: { back: [10, -14, -4], head: [-6, 8, 0], arm: arm([.62, -.62, .48], [-.10, -.10, .99], [-.2, .2, .96], [-.8, -.3, .4], 8), l: leg([.52, -.40, .75], [.66, -.58, -.48], [.60, -.72, -.1]), r: leg([.18, -.62, .76], [.52, -.62, -.59], [.46, -.80, -.2]) },
    spike: { back: [26, 0, 0], head: [-22, 0, 0], arm: arm([.60, -.66, .44], [.20, -.60, .77], [.1, -.5, .86], [-.7, -.3, .4], 6), l: leg([.14, -.84, -.52], [.07, -.70, -.71], [.05, -.76, -.64]), r: leg([-.12, -.92, -.36], [-.05, -.60, -.80], [-.04, -.70, -.71]) },
    slamUp: { back: [-20, 0, 0], head: [-6, 0, 0], arm: arm([.26, .90, .30], [-.32, .82, -.42], [-.3, .8, -.5], [-.9, 0, .1], 26), l: leg([.14, -.62, .76], [.04, -.80, -.60], [.05, -.9, .2]), r: leg([-.14, -.74, .66], [-.04, -.82, -.57], [-.05, -.9, .2]) },
    // carried, wrapped, or being kept: for the people in the story
    bound: { back: [6, 0, 0], head: [8, 0, 0], arm: arm([.12, -.98, .08], [-.20, -.92, .30], [-.3, -.9, .3], [-.9, 0, -.3], 0), l: leg([.05, -.99, .08], [0, -.99, -.1], [.05, 0, .99]), r: leg([-.05, -.99, .06], [0, -.99, -.1], [-.05, 0, .99]) },
    sat: { back: [10, 0, 0], head: [6, 0, 0], p: [0, -.42, 0], arm: arm([.24, -.82, .50], [-.10, -.50, .86], [-.2, -.6, .8], [0, -.9, .1], 0), l: leg([.14, -.06, .99], [.02, -.99, .06], [.1, -.05, .99]), r: leg([-.14, -.06, .99], [-.02, -.99, .02], [-.1, -.05, .99]) }
  };
  // the same shapes the other way round, for the other hand on the line: 'down_' is 'down' in a mirror
  function flipA(a) { var o = {}; for (var k in a) o[k] = Array.isArray(a[k]) ? [-a[k][0], a[k][1], a[k][2]] : a[k]; return o; }
  S.TWO = ['down', 'low', 'up', 'push', 'rise', 'stride', 'float', 'fall', 'fall2', 'sky', 'sky2', 'reach', 'kite', 'zip'];
  S.TWO.concat('blow', 'sweep').forEach(function (n) { var d = DEF[n], o = DEF[n + (S.TWO.indexOf(n) < 0 ? 'R' : '_')] = { p: d.p, arm: d.arm, l: flipA(d.r), r: flipA(d.l) }; ['back', 'head'].forEach(function (k) { if (d[k]) o[k] = [d[k][0], -d[k][1], -d[k][2]]; }); if (d.armL) { o.armL = flipA(d.armR); o.armR = flipA(d.armL); } });
  var FING = /^(thumb|index|middle|ring|pinky)_/, V = function (a) { return new T.Vector3(a[0], a[1], a[2]).normalize(); };

  S.bake = function (tpl) {
    var A = TL.Anim, C = TL.Chars, root = T.SkeletonUtils.clone(tpl), b = {}; root.traverse(function (o) { if (o.isBone) b[o.name] = o; }); root.position.set(0, 0, 0); root.updateMatrixWorld(true);
    var sc = tpl.userData.sc || 1, names = A.bones, rest = {}, wq = {}, wp = {}, idle = A.sample(A.clips.idle, 0, A.pose());
    names.forEach(function (n) { if (!b[n]) return; rest[n] = b[n].quaternion.clone(); wq[n] = b[n].getWorldQuaternion(new T.Quaternion()); wp[n] = b[n].getWorldPosition(new T.Vector3()); }); var pel0 = b.pelvis.position.clone();
    var hand = { l: C.palmOf(tpl.userData.kind || tpl.userData._name, 'l'), r: C.palmOf(tpl.userData.kind || tpl.userData._name, 'r') };
    var m1 = new T.Matrix4(), m2 = new T.Matrix4(), x = new T.Vector3(), y = new T.Vector3(), q1 = new T.Quaternion(), q2 = new T.Quaternion();
    function basis(out, a, h) { x.crossVectors(h, a); if (x.lengthSq() < 1e-8) x.set(0, 0, 1); x.normalize(); y.crossVectors(x, a); return out.makeBasis(a, y.normalize(), x); }
    // turn a bone from its rest (pointing a0, hinge h0) so that it points a1 with its hinge along h1
    function orient(n, a0, h0, a1, h1) { q1.setFromRotationMatrix(basis(m1, a1, h1)); q2.setFromRotationMatrix(basis(m2, a0, h0)); C.setWorldQ(b[n], q1.multiply(q2.invert()).multiply(wq[n])); }
    function dir(p, q) { return new T.Vector3().subVectors(wp[q], wp[p]).normalize(); }
    function hinge(a, c, fall) { var h = new T.Vector3().crossVectors(a, c); return h.length() < 0.12 ? fall.clone().addScaledVector(a, -fall.dot(a)).normalize() : h.normalize(); }
    var AX = new T.Vector3(1, 0, 0), UPV = new T.Vector3(0, 1, 0), AZ = new T.Vector3(0, 0, 1);
    function chain(list, pyr) { list.forEach(function (e) { var k = e[1] * D; if (pyr[1]) C.rotWorld(b[e[0]], q1.setFromAxisAngle(UPV, pyr[1] * k)); if (pyr[2]) C.rotWorld(b[e[0]], q1.setFromAxisAngle(AZ, -pyr[2] * k)); if (pyr[0]) C.rotWorld(b[e[0]], q1.setFromAxisAngle(AX, pyr[0] * k)); }); }
    function mir(o) { var r = {}; for (var k in o) r[k] = Array.isArray(o[k]) ? [-o[k][0], o[k][1], o[k][2]] : o[k]; return r; }
    Object.keys(DEF).forEach(function (name) {
      var d = DEF[name]; names.forEach(function (n) { if (b[n]) { if (FING.test(n)) { var i = A.idx[n] * 4; b[n].quaternion.set(idle.q[i], idle.q[i + 1], idle.q[i + 2], idle.q[i + 3]); } else b[n].quaternion.copy(rest[n]); } });
      b.pelvis.position.copy(pel0); if (d.p) { b.pelvis.position.x += d.p[0]; b.pelvis.position.z += d.p[1]; b.pelvis.position.y -= d.p[2]; } root.updateMatrixWorld(true);      // (the armature is Z up)
      if (d.back) chain([['spine_01', .28], ['spine_02', .34], ['spine_03', .38]], d.back); if (d.head) chain([['neck_01', .42], ['Head', .58]], d.head);
      ['l', 'r'].forEach(function (s) {
        var a = s === 'l' ? d.armL || d.arm : d.armR || (d.arm && mir(d.arm)), g = d[s], sx = s === 'l' ? 1 : -1;
        if (a) {
          if (a.cl) C.rotWorld(b['clavicle_' + s], q1.setFromAxisAngle(AZ, a.cl * D * sx));
          var u0 = dir('upperarm_' + s, 'lowerarm_' + s), f0 = dir('lowerarm_' + s, 'hand_' + s), h0 = hinge(u0, f0, AX), u1 = V(a.ua), f1 = V(a.fa), h1 = hinge(u1, f1, new T.Vector3().crossVectors(u1, AZ));
          orient('upperarm_' + s, u0, h0, u1, h1); orient('lowerarm_' + s, f0, h0, f1, h1);
          var H = hand[s], fd = V(a.fd), pm = a.pm ? V(a.pm) : new T.Vector3(0, -1, 0); basis(m1, fd, pm); q1.setFromRotationMatrix(m1); basis(m2, H.fd, H.palm); q2.setFromRotationMatrix(m2); C.setHandWorld(b['lowerarm_' + s], b['hand_' + s], q1.multiply(q2.invert()).clone(), 1, 0.5);
        }
        if (g) {
          var t0 = dir('thigh_' + s, 'calf_' + s), c0 = dir('calf_' + s, 'foot_' + s), th = V(g.th), sh = V(g.sh), kf = g.kn ? V(g.kn) : AZ, fall = new T.Vector3().crossVectors(th, kf).negate(); var k1 = hinge(th, sh, fall); if (k1.x < 0) k1.negate();
          orient('thigh_' + s, t0, AX, th, k1); orient('calf_' + s, c0, AX, sh, k1); if (g.ft) { var o0 = dir('foot_' + s, 'ball_' + s), o1 = V(g.ft); orient('foot_' + s, o0, AX, o1, k1); }
        }
      });
      var P = S.P[name] = A.pose(); names.forEach(function (n, i) { if (!b[n]) return; var q = b[n].quaternion; P.q[i * 4] = q.x; P.q[i * 4 + 1] = q.y; P.q[i * 4 + 2] = q.z; P.q[i * 4 + 3] = q.w; }); P.p[0] = b.pelvis.position.x / sc; P.p[1] = b.pelvis.position.y / sc; P.p[2] = b.pelvis.position.z / sc; P.w = 1;
    });
    S.ready = true;
  };
})();
