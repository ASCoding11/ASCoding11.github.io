/*
 * Authored poses (GB.Poses): how somebody flies, lands, winds up, is hit and gets up again, which no motion capture has.
 *
 * Each is written down as directions in the character's own upright frame (+X their left, +Y up, +Z ahead): where the upper
 * arm points, where the forearm points, where the knees face. bake() puts them on a skeleton once and stores them as ordinary
 * library poses, so they blend with the captured clips. The body's pitch and roll in the air is not here (actor.tilt).
 *
 *   arm: { ua upper arm, fa forearm, fd fingers, pm palm faces, cl shoulder raised (deg) }   leg: { th thigh, sh shin, kn knee faces, ft toes }
 *   back: [pitch, yaw, roll] over the spine (deg; + forward, + left, + right shoulder down), head: the same over neck and head, p: the hips moved
 */
(function () {
  'use strict';
  var T = THREE, M = GB.M, D = Math.PI / 180, S = GB.Poses = { ready: false, P: {} };
  var arm = function (ua, fa, fd, pm, cl) { return { ua: ua, fa: fa, fd: fd || fa, pm: pm, cl: cl || 0 }; }, leg = function (th, sh, ft, kn) { return { th: th, sh: sh, ft: ft, kn: kn }; };
  // one side written down stands for both unless l and r differ (x is mirrored)
  var DEF = {
    // hanging in the air: nobody taught him. Weight on nothing, one knee up, elbows out as if on a tightrope
    hover: { back: [4, 0, 0], head: [-3, 0, 0], arm: arm([.66, -.74, .02], [.52, -.62, .58], [.42, -.30, .86], [.05, -.93, -.36], 5), l: leg([.12, -.98, .14], [.02, -.95, -.30], [.10, -.80, .58]), r: leg([-.12, -.78, .61], [-.03, -.93, -.36], [-.10, -.86, .50]) },
    // still in the air she shifts her weight: over the left leg with the right knee drawn up, then over the right with the left shin left hanging behind
    hoverB: { back: [1, 7, 5], head: [-2, -9, -3], armL: arm([.85, -.52, .06], [.72, -.28, .64], [.54, .04, .84], [.05, -.96, -.26], 9), armR: arm([-.48, -.87, .06], [-.32, -.72, .61], [-.26, -.48, .84], [-.05, -.90, -.42], 3), l: leg([.10, -.99, .04], [.02, -.97, -.22], [.08, -.86, .50]), r: leg([-.16, -.56, .81], [-.04, -.95, -.30], [-.10, -.70, .70]) },
    hoverC: { back: [6, -8, -5], head: [-6, 11, 3], armL: arm([.50, -.86, -.04], [.42, -.76, .50], [.34, -.52, .78], [.05, -.90, -.42], 3), armR: arm([-.82, -.55, .14], [-.60, -.36, .72], [-.42, -.06, .91], [-.05, -.95, -.30], 9), l: leg([.14, -.95, .28], [.05, -.60, -.80], [.06, -.90, -.42]), r: leg([-.10, -.98, .16], [-.02, -.96, -.28], [-.08, -.84, .54]) },
    // Marisol in the air: standing in it as you would in your own kitchen
    calm: { back: [-2, 0, 0], head: [6, 0, 0], arm: arm([.22, -.97, -.04], [.10, -.98, .16], [.06, -.98, .18], [-.95, 0, -.2], -1), l: leg([.05, -.997, .04], [.01, -.995, -.10], [.05, -.88, .46]), r: leg([-.06, -.99, .12], [-.02, -.975, -.22], [-.05, -.92, .38]) },
    // thrown about by the acceleration: legs and hands trail the way the body came from
    lagF: { back: [9, 0, 0], head: [-9, 0, 0], arm: arm([.46, -.74, -.49], [.36, -.80, -.48], [.24, -.72, -.10], [.02, -.60, -.80], 2), l: leg([.08, -.93, -.36], [.02, -.80, -.60], [.06, -.92, -.35]), r: leg([-.10, -.97, -.18], [-.02, -.82, -.57], [-.06, -.92, -.35]) },
    lagB: { back: [-6, 0, 0], head: [6, 0, 0], arm: arm([.55, -.60, .58], [.40, -.36, .84], [.20, .40, .89], [-.05, -.55, .83], 6), l: leg([.12, -.84, .53], [.03, -.94, .02], [.08, -.55, .83]), r: leg([-.14, -.74, .66], [-.03, -.93, -.10], [-.08, -.55, .83]) },
    lagL: { back: [2, 0, -9], head: [0, 0, 5], armL: arm([.30, -.94, .06], [.22, -.90, .36], [.2, -.5, .84], [.1, -.92, -.36], 2), armR: arm([-.90, -.36, .02], [-.78, -.48, .38], [-.62, -.30, .72], [-.35, -.90, -.24], 8), l: leg([-.20, -.96, .16], [-.22, -.92, -.30], [-.10, -.82, .55]), r: leg([-.36, -.90, .22], [-.30, -.88, -.36], [-.2, -.82, .53]) },
    lagR: { back: [2, 0, 9], head: [0, 0, -5], armL: arm([.90, -.36, .02], [.78, -.48, .38], [.62, -.30, .72], [.35, -.90, -.24], 8), armR: arm([-.30, -.94, .06], [-.22, -.90, .36], [-.2, -.5, .84], [-.1, -.92, -.36], 2), l: leg([.36, -.90, .22], [.30, -.88, -.36], [.2, -.82, .53]), r: leg([.20, -.96, .16], [.22, -.92, -.30], [.10, -.82, .55]) },
    // going straight up: pulled up by the chest, the arms swept down behind, one knee still coming; riseB is the other leg and a turn of the shoulders
    climbA: { back: [-15, 7, 3], head: [-22, -6, -2], armL: arm([.44, -.80, -.40], [.30, -.92, -.24], [.20, -.97, .10], [-.80, 0, -.60], 4), armR: arm([-.36, -.90, -.22], [-.20, -.97, .02], [-.12, -.96, .24], [.80, 0, -.60], 8), l: leg([.08, -.98, -.18], [.03, -.90, -.43], [.05, -.985, -.14]), r: leg([-.10, -.72, .68], [-.03, -.92, -.38], [-.06, -.96, .26]) },
    climbB: { back: [-9, -9, -4], head: [-17, 9, 3], armL: arm([.34, -.93, -.10], [.20, -.97, .12], [.12, -.94, .32], [-.80, 0, -.60], 8), armR: arm([-.52, -.72, -.46], [-.36, -.88, -.30], [-.24, -.96, .06], [.80, 0, -.60], 3), l: leg([.10, -.93, .34], [.03, -.86, -.50], [.05, -.98, .14]), r: leg([-.09, -.985, -.12], [-.03, -.93, -.36], [-.05, -.985, -.12]) },
    rise: { back: [-4, 0, 0], head: [-14, 0, 0], arm: arm([.30, -.95, -.10], [.14, -.98, .10], [.12, -.90, .40], [-.90, 0, -.40], -2), l: leg([.05, -.99, .02], [.01, -.985, -.16], [.04, -.95, .30]), r: leg([-.06, -.82, .57], [-.01, -.92, -.39], [-.04, -.95, .30]) },
    // learning: arms and legs all over the place
    flailA: { back: [-14, 8, 6], head: [-30, -6, 0], armL: arm([.80, .52, .30], [.50, .86, .06], [.3, .9, .2], [.1, -.3, .95], 14), armR: arm([-.90, -.10, .42], [-.70, .10, .70], [-.5, .2, .84], [-.1, -.9, .3], 8), l: leg([.34, -.90, .28], [.20, -.80, -.56], [.2, -.9, -.2]), r: leg([-.36, -.80, -.48], [-.24, -.50, -.83], [-.2, -.7, -.6]) },
    flailB: { back: [-10, -8, -6], head: [-26, 6, 0], armL: arm([.90, -.10, .42], [.70, .16, .70], [.5, .2, .84], [.1, -.9, .3], 8), armR: arm([-.80, .52, .30], [-.50, .86, .06], [-.3, .9, .2], [-.1, -.3, .95], 14), l: leg([.36, -.80, -.48], [.24, -.50, -.83], [.2, -.7, -.6]), r: leg([-.34, -.90, .28], [-.20, -.80, -.56], [-.2, -.9, -.2]) },
    // flying (the body lies along its way: up here is forward there): leading with the right shoulder, like getting through a crowd
    cruise: { back: [-4, 16, 6], head: [-34, -14, 0], armL: arm([.44, -.86, -.26], [.26, -.95, -.16], [.22, -.95, -.20], [-.40, -.1, -.90], -2), armR: arm([-.60, -.30, .74], [.10, .62, .78], [.30, .80, .52], [.70, -.2, .60], 10), l: leg([.05, -.99, -.08], [.01, -.975, -.22], [.02, -.975, -.20]), r: leg([-.07, -.93, .36], [-.02, -.90, -.43], [-.02, -.975, -.20]) },
    // the same flight with the wind having its way: chest opened, the trailing arm lifted, the legs scissored over
    cruiseB: { back: [-10, 6, -3], head: [-28, -7, 3], armL: arm([.64, -.72, -.27], [.48, -.85, -.22], [.42, -.89, -.18], [-.30, -.2, -.93], 3), armR: arm([-.68, -.08, .73], [.02, .74, .67], [.16, .90, .40], [.70, -.2, .60], 14), l: leg([.07, -.94, .33], [.02, -.84, -.54], [.02, -.95, -.32]), r: leg([-.05, -.995, -.04], [-.01, -.97, -.24], [-.02, -.975, -.20]) },
    // steering: the chest leads into the turn, the fist points down it, the outside arm is the rudder and the legs swing wide
    flyL: { back: [-12, 24, -16], head: [-30, -8, -14], armL: arm([.40, -.90, -.16], [.10, -.93, .35], [-.04, -.92, .39], [-.90, 0, -.40], -4), armR: arm([-.26, .14, .95], [.52, .66, .54], [.62, .66, .42], [.60, -.50, .60], 18), l: leg([-.14, -.97, -.20], [-.24, -.88, -.41], [-.20, -.95, -.22]), r: leg([-.30, -.94, .16], [-.22, -.80, -.56], [-.22, -.93, -.28]) },
    flyR: { back: [-12, 2, 16], head: [-30, -4, 14], armL: arm([.84, -.48, -.24], [.74, -.66, .10], [.68, -.72, .12], [-.20, -.40, -.90], 6), armR: arm([-.88, .06, .47], [-.40, .78, .48], [-.26, .90, .36], [.60, .10, .79], 14), l: leg([.30, -.94, .14], [.24, -.86, -.45], [.22, -.94, -.26]), r: leg([.12, -.98, -.14], [.20, -.80, -.57], [.18, -.94, -.28]) },
    // pulling up and nosing over
    flyUp: { back: [-24, 10, 3], head: [-24, -10, 0], armL: arm([.62, -.70, -.36], [.46, -.80, -.38], [.40, -.84, -.36], [-.30, -.2, -.93], 2), armR: arm([-.52, .22, .82], [.04, .90, .43], [.14, .97, .20], [.80, -.1, .58], 20), l: leg([.07, -.92, -.38], [.02, -.86, -.51], [.02, -.93, -.36]), r: leg([-.07, -.98, -.14], [-.03, -.72, -.69], [-.02, -.90, -.43]) },
    flyDn: { back: [16, 12, 4], head: [-42, -12, 0], armL: arm([.36, -.93, .06], [.18, -.96, .20], [.12, -.96, .24], [-.60, -.1, -.80], -2), armR: arm([-.50, -.44, .74], [.12, .36, .93], [.26, .62, .74], [.70, -.3, .60], 6), l: leg([.08, -.94, .33], [.02, -.90, -.43], [.02, -.95, -.30]), r: leg([-.08, -.82, .56], [-.03, -.78, -.62], [-.02, -.92, -.38]) },
    // rocked and folding: one hand to the middle, the other hanging, then the weight going over to the far side
    slumpA: { back: [34, -14, 10], head: [20, 8, 6], armL: arm([.34, -.90, .28], [.10, -.94, .32], [.04, -.97, .24], [-.90, 0, -.30], -6), armR: arm([-.44, -.72, .53], [.52, -.34, .78], [.80, -.30, .52], [.50, -.2, -.84], 4), l: leg([.16, -.90, .40], [.05, -.93, -.36], [.10, -.20, .97]), r: leg([-.22, -.80, .56], [-.05, -.90, -.43], [-.14, -.24, .96]) },
    slumpB: { back: [4, 26, -24], head: [16, -22, -12], armL: arm([.90, -.34, -.26], [.86, .10, .50], [.80, .36, .48], [-.10, -.94, .30], 14), armR: arm([-.40, -.78, .48], [.44, -.44, .78], [.76, -.36, .54], [.50, -.2, -.84], 2), l: leg([.34, -.62, .71], [.14, -.86, -.49], [.16, -.20, .97]), r: leg([-.16, -.96, -.22], [-.04, -.80, -.60], [-.12, -.50, .86]) },
    // flat out: a fist ahead, the other arm hauled back, all of it one line
    boost: { back: [-15, 9, 2], head: [-36, -8, 0], armL: arm([.50, -.83, -.25], [.38, -.88, -.28], [.30, -.92, -.25], [-.50, -.1, -.86], -10), armR: arm([-.46, -.84, -.28], [-.30, -.92, -.25], [-.22, -.95, -.22], [.50, -.1, -.86], -12), l: leg([.035, -.999, -.02], [0, -.99, -.12], [.01, -.99, -.12]), r: leg([-.035, -.95, .30], [0, -.92, -.38], [-.01, -.99, -.12]) },
    // the same at the other end of a gust: the arms are shaken in and up, the other knee gives
    boostB: { back: [-8, 2, -3], head: [-40, -3, 2], armL: arm([.34, -.88, -.33], [.20, -.92, -.33], [.12, -.95, -.30], [-.50, -.1, -.86], -8), armR: arm([-.60, -.78, -.18], [-.46, -.86, -.22], [-.38, -.90, -.20], [.50, -.1, -.86], -14), l: leg([.045, -.94, .33], [0, -.90, -.43], [.01, -.98, -.18]), r: leg([-.035, -.999, .02], [0, -.985, -.17], [-.01, -.99, -.12]) },
    // Marisol's: chin up, arms down, no hurry at any speed
    glide: { back: [-6, 0, 0], head: [-46, 0, 0], arm: arm([.20, -.98, -.06], [.05, -.997, -.06], [.03, -.99, -.1], [-.95, 0, -.3], -4), l: leg([.03, -.999, 0], [0, -.997, -.07], [.01, -.99, -.12]), r: leg([-.03, -.999, .03], [0, -.99, -.10], [-.01, -.99, -.12]) },
    brake: { back: [16, 0, 0], head: [-16, 0, 0], arm: arm([.62, -.24, .75], [.36, .22, .90], [.18, .86, .47], [-.05, -.45, .89], 12), l: leg([.18, -.56, .81], [.05, -.95, .30], [.06, -.20, .98]), r: leg([-.20, -.36, .91], [-.05, -.98, .18], [-.06, -.20, .98]) },
    // the end of a stop: the speed has gone, so the chest comes forward over the knees and the arms spread to catch the balance
    brakeB: { back: [27, -9, 3], head: [-20, 6, -2], armL: arm([.80, -.46, .30], [.56, -.16, .81], [.36, .24, .90], [-.1, -.93, .3], 6), armR: arm([-.70, -.58, .40], [-.42, -.10, .90], [-.28, .30, .91], [.1, -.93, .3], 6), l: leg([.14, -.80, .58], [.05, -.97, -.22], [.05, -.72, .69]), r: leg([-.16, -.62, .77], [-.06, -.88, -.46], [-.06, -.62, .78]) },
    // down on his heels with the road starting to go under them
    coil: { back: [44, 0, 0], head: [-46, 0, 0], p: [0, -.44, -.12], arm: arm([.44, -.62, -.65], [.26, -.88, -.40], [.2, -.9, -.4], [-.9, 0, -.4], -4), l: leg([.34, -.14, .93], [.06, -.82, -.57], [.22, 0, .97]), r: leg([-.34, -.14, .93], [-.06, -.82, -.57], [-.22, 0, .97]) },
    leap: { back: [-10, 0, 0], head: [-20, 0, 0], armL: arm([.40, .80, .45], [.16, .97, .20], [.1, .99, .1], [-.9, 0, .3], 20), armR: arm([-.34, -.90, -.28], [-.10, -.98, -.16], [-.05, -.98, -.2], [.9, 0, -.4], 0), l: leg([.07, -.99, -.10], [.02, -.95, -.32], [.03, -.99, -.1]), r: leg([-.10, -.52, .85], [-.03, -.88, -.47], [-.04, -.97, .2]) },
    // the push itself: straight as a rod from the toes that have just left the road, fists hauled down past the hips
    push: { back: [-12, 0, 0], head: [-14, 0, 0], arm: arm([.40, -.74, -.54], [.20, -.92, -.33], [.15, -.95, -.3], [-.9, 0, -.4], -4), l: leg([.05, -.995, -.09], [.01, -.99, -.12], [.02, -.985, -.17]), r: leg([-.07, -.985, .15], [-.02, -.98, -.19], [-.03, -.98, -.2]) },
    // coming down: knees and one hand
    land3: { back: [50, -14, -14], head: [-48, 12, 6], p: [-.02, -.45, -.03], armL: arm([.24, -.95, .20], [-.10, -.985, .10], [-.05, -.99, .05], [-.9, 0, -.4], -8), armR: arm([-.82, .02, -.57], [-.76, -.36, -.54], [-.6, -.5, -.6], [-.2, -.9, -.3], 6), l: leg([.18, -.93, .32], [.05, -.24, -.97], [.04, -.88, .30], [.1, -.2, .97]), r: leg([-.36, .02, .93], [-.04, -.995, -.08], [-.18, 0, .98]) },
    crouchUp: { back: [24, -4, -4], head: [-20, 0, 0], p: [-.01, -.24, -.02], arm: arm([.50, -.80, .30], [.22, -.86, .46], [.1, -.90, .42], [-.9, -.1, .1], 2), l: leg([.24, -.72, .65], [.06, -.84, -.54], [.12, -.05, .99]), r: leg([-.24, -.60, .76], [-.04, -.93, -.36], [-.14, 0, .99]) },
    // punches in the air. The whole body goes into them: hips first, then the shoulder, then the fist. L and R are the hand that hits
    airWindR: { back: [-8, -46, -6], head: [4, 40, 0], armL: arm([.46, -.56, .69], [-.52, .62, .58], [-.5, .7, .5], [-.7, 0, -.7], 8), armR: arm([-.72, -.12, -.68], [-.30, .54, .78], [0, .5, .86], [.7, -.3, .6], 8), l: leg([.18, -.70, .69], [.05, -.93, -.36], [.1, -.8, .58]), r: leg([-.16, -.90, -.40], [-.05, -.70, -.71], [-.1, -.95, -.2]) },
    airHitR: { back: [18, 50, 8], head: [-14, -44, 0], armL: arm([.62, -.62, -.48], [.20, -.56, .80], [.1, -.4, .9], [-.8, -.5, 0], 0), armR: arm([-.12, -.02, .99], [.06, .04, .997], [.05, 0, .99], [0, -.98, .1], 14), l: leg([.18, -.92, -.34], [.05, -.76, -.65], [.1, -.95, -.2]), r: leg([-.14, -.78, .61], [-.04, -.95, -.30], [-.1, -.8, .58]) },
    airWindL: { back: [-6, 46, 6], head: [4, -40, 0], armR: arm([-.46, -.56, .69], [.52, .62, .58], [.5, .7, .5], [.7, 0, -.7], 8), armL: arm([.72, -.12, -.68], [.30, .54, .78], [0, .5, .86], [-.7, -.3, .6], 8), l: leg([.16, -.90, -.40], [.05, -.70, -.71], [.1, -.95, -.2]), r: leg([-.18, -.70, .69], [-.05, -.93, -.36], [-.1, -.8, .58]) },
    airHitL: { back: [16, -48, -8], head: [-12, 42, 0], armR: arm([-.62, -.62, -.48], [-.20, -.56, .80], [-.1, -.4, .9], [.8, -.5, 0], 0), armL: arm([.12, -.02, .99], [-.06, .04, .997], [-.05, 0, .99], [0, -.98, .1], 14), l: leg([.14, -.78, .61], [.04, -.95, -.30], [.1, -.8, .58]), r: leg([-.18, -.92, -.34], [-.05, -.76, -.65], [-.1, -.95, -.2]) },
    // the haymaker: wound right round, and all the way through
    hayWind: { back: [-16, -66, -14], head: [6, 58, 4], p: [0, -.10, -.04], armL: arm([.56, -.44, .70], [-.40, .52, .75], [-.4, .6, .7], [-.7, -.2, -.6], 10), armR: arm([-.66, -.06, -.75], [-.16, .92, -.36], [0, .95, .3], [.5, -.2, .84], 12), l: leg([.30, -.84, .46], [.08, -.96, -.26], [.2, 0, .98]), r: leg([-.24, -.92, -.30], [-.10, -.86, -.50], [-.5, 0, .86]) },
    hayHit: { back: [30, 64, 10], head: [-22, -56, 0], p: [0, -.12, .16], armL: arm([.62, -.50, -.60], [.36, -.72, -.59], [.3, -.7, -.6], [-.4, -.5, -.7], 0), armR: arm([-.10, .06, .99], [.16, .10, .98], [.1, 0, .99], [.1, -.98, 0], 18), l: leg([.22, -.74, .64], [.06, -.98, -.18], [.14, 0, .99]), r: leg([-.22, -.84, -.50], [-.10, -.78, -.62], [-.3, -.5, .8]) },
    // fists back up between blows, chin down, the legs under him
    // standing about, and squared up to somebody (js/stand.js puts them on)
    standRafa: { p: [0, -.012, .030], back: [-3, 0, 0], head: [3, 0, 0], armL: arm([.50, -.86, -.06], [.20, -.93, .30], [.08, -.94, .32], [-.86, 0, -.40], 2), armR: arm([-.46, -.88, .04], [-.22, -.84, .48], [-.08, -.88, .46], [.82, 0, -.50], 1), l: leg([.22, -.96, .18], [.20, -.965, -.17], [.34, -.42, .84]), r: leg([-.22, -.972, .06], [-.20, -.955, -.24], [-.42, -.42, .80]) },
    guardRafa: { p: [0, -.057, .045], back: [12, -20, 0], head: [-9, 17, 0], armL: arm([.20, -.74, .64], [-.40, .58, .72], [-.30, .74, .60], [-.85, -.2, .45], 6), armR: arm([-.26, -.86, .40], [.40, .74, .54], [.30, .84, .44], [.85, -.2, .45], 7), l: leg([.27, -.85, .45], [.07, -.970, -.22], [.18, -.42, .88]), r: leg([-.30, -.95, -.05], [-.16, -.855, -.49], [-.58, -.42, .66]) },
    airGuard: { back: [10, -16, 0], head: [-8, 14, 0], armL: arm([.34, -.72, .60], [-.16, .62, .77], [-.1, .8, .6], [-.9, 0, .4], 8), armR: arm([-.40, -.84, .36], [.12, .66, .74], [.1, .8, .6], [.9, 0, .4], 8), l: leg([.14, -.74, .66], [.04, -.93, -.36], [.1, -.8, .58]), r: leg([-.16, -.96, -.10], [-.04, -.82, -.57], [-.1, -.93, -.2]) },
    upHit: { back: [-20, 30, 10], head: [-22, -20, 0], armR: arm([-.10, .86, .50], [.06, .995, .10], [0, 1, 0], [.4, 0, -.9], 28), armL: arm([.50, -.80, -.33], [.26, -.70, .66], [.2, -.6, .77], [-.8, -.5, 0], 0), l: leg([.14, -.97, -.18], [.04, -.88, -.47], [.1, -.98, -.1]), r: leg([-.16, -.60, .78], [-.05, -.92, -.38], [-.1, -.9, .4]) },
    // clap: arms as wide as they go, then together
    clapOpen: { back: [-20, 0, 0], head: [10, 0, 0], arm: arm([.93, .10, -.34], [.96, .16, .22], [.9, .3, .3], [-.2, -.1, .97], 10), l: leg([.24, -.88, .40], [.06, -.93, -.35], [.18, -.1, .98]), r: leg([-.24, -.96, -.14], [-.06, -.84, -.54], [-.24, -.1, .97]) },
    clapShut: { back: [26, 0, 0], head: [-20, 0, 0], arm: arm([.34, -.14, .93], [-.36, .02, .93], [-.1, .3, .95], [-.99, 0, .1], 10), l: leg([.24, -.88, .40], [.06, -.93, -.35], [.18, -.1, .98]), r: leg([-.24, -.96, -.14], [-.06, -.84, -.54], [-.24, -.1, .97]) },
    // the slam: both fists over the head, then down with everything behind them (the body falls feet up)
    slamUp: { back: [-26, 0, 0], head: [-4, 0, 0], arm: arm([.26, .90, .20], [-.30, .74, -.60], [-.3, .7, -.6], [-.9, 0, .1], 26), l: leg([.20, -.80, -.56], [.06, -.36, -.93], [.1, -.8, -.6]), r: leg([-.20, -.80, -.56], [-.06, -.36, -.93], [-.1, -.8, -.6]) },
    slamFall: { back: [-22, 0, 0], head: [26, 0, 0], arm: arm([.46, .84, -.28], [-.26, .20, -.94], [-.2, .1, -.95], [-.95, 0, .1], 26), l: leg([.14, -.80, -.58], [.04, -.22, -.97], [.06, -.6, -.8]), r: leg([-.14, -.18, .97], [-.05, -.86, -.51], [-.08, -.7, .5]) },
    slamFallB: { back: [-4, 12, 4], head: [12, -10, 0], armL: arm([.74, .66, .12], [.16, .86, -.48], [.1, .9, -.4], [-.95, 0, .1], 22), armR: arm([-.40, .90, .16], [.10, .62, -.78], [.1, .7, -.7], [-.95, 0, .1], 22), l: leg([.16, -.76, .63], [.05, -.70, -.71], [.06, -.9, .3]), r: leg([-.18, -.86, .47], [-.05, -.60, -.80], [-.06, -.8, -.5]) },
    // a jump from standing: arms driven up, knees up at the top, legs reaching for the ground
    // the arms of a running jump (the right leg leads): driven like a runner's, opened out over the top, and swapped for the next stride
    runRise: { armL: arm([.22, .06, .97], [-.16, .90, .40], [-.20, .92, .33], [-.90, -.20, .10], 14), armR: arm([-.34, -.56, -.75], [-.22, -.80, .55], [-.20, -.70, .68], [.90, -.30, 0]) },
    runTop: { armL: arm([.46, -.26, .85], [.10, .34, .93], [.06, .30, .95], [-.95, -.10, .10], 6), armR: arm([-.62, -.46, -.63], [-.66, -.66, .36], [-.60, -.60, .52], [.70, -.70, 0], 6) },
    runDown: { armL: arm([.46, -.84, -.28], [.34, -.62, .70], [.30, -.50, .81], [-.90, -.40, 0]), armR: arm([-.40, -.82, .40], [-.10, -.20, .97], [-.08, -.10, .99], [.95, -.20, 0]) },
    hopRise: { back: [-10, 0, 0], head: [-10, 0, 0], arm: arm([.26, .22, .94], [.04, .80, .60], [.18, .86, .47], [-.05, -.45, .89], 14), l: leg([.10, -.99, -.06], [.03, -.94, -.34], [.05, -.80, .60]), r: leg([-.10, -.97, .20], [-.03, -.92, -.38], [-.05, -.80, .60]) },
    hopTop: { back: [14, 0, 0], head: [-14, 0, 0], arm: arm([.66, -.58, .48], [.40, -.10, .91], [.34, -.05, .94], [-.93, 0, .34], 12), l: leg([.16, -.30, .94], [.04, -.93, -.36], [.06, -.50, .86]), r: leg([-.16, -.78, .60], [-.04, -.66, -.75], [-.06, -.85, .52]) },
    hopDown: { back: [4, 0, 0], head: [8, 0, 0], arm: arm([.72, -.66, -.20], [.62, -.60, .50], [.55, -.55, .63], [-.70, -.70, 0], 8), l: leg([.16, -.88, .45], [.04, -.99, .06], [.06, -.30, .95]), r: leg([-.14, -.96, .22], [-.03, -.98, -.18], [-.06, -.35, .94]) },
    tuck: { back: [40, 0, 0], head: [-14, 0, 0], arm: arm([.34, -.72, .60], [-.24, .16, .96], [-.2, .5, .8], [-.9, 0, .4], -4), l: leg([.14, .10, .98], [.04, -.90, -.43], [.08, -.5, .86]), r: leg([-.16, -.24, .96], [-.05, -.95, -.30], [-.08, -.6, .8]) },
    knockB: { back: [-16, 10, -12], head: [30, -14, 0], armL: arm([.90, .36, .24], [.72, .66, .20], [.6, .7, .2], [0, -.9, .3], 14), armR: arm([-.52, -.36, .77], [-.20, .10, .97], [-.1, .3, .9], [0, -.9, .3], 6), l: leg([.22, -.90, .36], [.08, -.98, -.16], [.1, -.7, .7]), r: leg([-.24, -.26, .93], [-.08, -.92, .38], [-.1, -.4, .9]) },
    slamDown: { back: [64, 0, 0], head: [-46, 0, 0], p: [0, -.42, .02], arm: arm([.16, -.86, .48], [-.10, -.97, .20], [-.05, -.98, .2], [-.9, 0, -.2], -4), l: leg([.40, -.10, .91], [.08, -.90, -.42], [.24, 0, .97]), r: leg([-.40, -.10, .91], [-.08, -.90, -.42], [-.24, 0, .97]) },
    // holding something far too big over his head (the hands are put on it by actor.handAt)
    hoist: { back: [-10, 0, 0], head: [-10, 0, 0], arm: arm([.52, .74, .42], [.10, .98, .16], [.05, .3, -.95], [0, .98, .1], 24), l: leg([.24, -.95, .20], [.08, -.96, -.26], [.24, 0, .97]), r: leg([-.24, -.95, .20], [-.08, -.96, -.26], [-.24, 0, .97]) },
    // holding back something that is going the other way: heels in, arms straight out to it, all his weight behind them
    haul: { back: [-14, 0, 0], head: [16, 0, 0], p: [0, -.30, -.30], arm: arm([.24, -.40, .88], [.02, -.08, .99], [0, .3, .95], [0, .9, .1], 4), l: leg([.24, -.62, .74], [.08, -.80, .59], [.16, .10, .98]), r: leg([-.26, -.40, .88], [-.08, -.93, .36], [-.2, .05, .97]) },
    heave: { back: [36, 8, 0], head: [-30, 0, 0], p: [0, -.10, .10], arm: arm([.26, .20, .94], [.06, -.10, .99], [.1, -.2, .97], [0, -.98, .1], 14), l: leg([.24, -.70, .68], [.06, -.97, -.22], [.18, 0, .98]), r: leg([-.24, -.86, -.44], [-.10, -.80, -.60], [-.24, -.3, .9]) },
    // somebody in his arms
    cradle: { back: [-8, 0, 0], head: [10, 0, 0], arm: arm([.30, -.86, .40], [-.30, -.02, .95], [-.6, .1, .8], [-.2, .95, .1], 4), l: leg([.06, -.98, .10], [.02, -.96, -.26], [.08, -.85, .5]), r: leg([-.08, -.90, .42], [-.03, -.93, -.36], [-.08, -.85, .5]) },
    // hit: thrown through the air with nothing under control; then flat out, on hands and knees, one knee, and up
    knock: { back: [-34, 0, 8], head: [24, 10, 0], arm: arm([.62, .16, .76], [.44, .30, .85], [.3, .2, .9], [0, -.9, .3], 10), l: leg([.18, -.54, .82], [.06, -.76, .64], [.1, -.4, .9]), r: leg([-.20, -.72, .66], [-.06, -.90, .42], [-.1, -.5, .86]) },
    flat: { back: [14, 0, 6], head: [-10, 24, 0], p: [0, -.78, -.04], arm: arm([.86, .40, .10], [.22, .93, .20], [.0, .98, .1], [0, 0, 1], 8), l: leg([.10, -.99, .04], [.03, -.99, .06], [.05, -.99, .1]), r: leg([-.22, -.90, .36], [-.06, -.95, -.30], [-.05, -.99, .1]) },
    fours: { back: [98, 0, 6], head: [2, 0, 0], p: [0, -.50, -.10], arm: arm([.14, -.985, .10], [.02, -.998, .06], [.05, -.5, .86], [0, -.98, -.2], -6), l: leg([.14, -.90, .40], [.03, -.10, -.99], [.04, -.8, -.5], [.1, -.3, .95]), r: leg([-.14, -.84, .52], [-.03, -.12, -.99], [-.04, -.8, -.5], [-.1, -.3, .95]) },
    knee: { back: [44, -8, -6], head: [6, 0, 0], p: [0, -.44, -.04], armL: arm([.24, -.88, .40], [-.06, -.80, .60], [-.1, -.7, .7], [0, -.8, -.6], -2), armR: arm([-.36, -.64, .68], [.10, -.74, .66], [.1, -.9, .4], [0, -.4, -.9], 4), l: leg([.16, -.95, .24], [.04, -.20, -.98], [.04, -.88, .30], [.1, -.2, .97]), r: leg([-.26, -.06, .96], [-.03, -.995, .06], [-.14, 0, .99]) },
    // Marisol: one open hand, and that is as far as you go
    halt: { back: [0, 14, 0], head: [2, -12, 0], armR: arm([-.26, -.10, .96], [-.06, .06, .996], [0, .94, .34], [0, -.34, .94], 6), armL: arm([.22, -.97, .04], [.10, -.97, .20], [.06, -.98, .18], [-.95, 0, -.2], -1), l: leg([.08, -.99, .06], [.02, -.99, -.12], [.12, 0, .99]), r: leg([-.10, -.98, .12], [-.03, -.98, -.18], [-.16, 0, .98]) },
    // the collector: arms that hang, head on one side, a hand held out for what it is owed
    due: { back: [3, 0, 0], head: [10, 0, 4], armR: arm([-.30, -.66, .69], [.02, -.06, .998], [.05, -.1, .99], [0, .98, .1], 0), armL: arm([.16, -.985, 0], [.06, -.997, .04], [.03, -.99, .05], [-.95, 0, -.2], -6), l: leg([.10, -.99, .02], [.03, -.997, -.05], [.12, 0, .99]), r: leg([-.10, -.99, .02], [-.03, -.997, -.05], [-.12, 0, .99]) },
    reckon: { back: [-10, 24, 0], head: [6, -20, 0], armR: arm([-.70, .50, -.50], [-.30, .92, .24], [-.1, .9, .4], [.4, -.4, .8], 18), armL: arm([.40, -.76, .50], [.06, -.30, .95], [0, -.3, .95], [-.9, -.3, 0], 2), l: leg([.20, -.94, .26], [.05, -.97, -.22], [.16, 0, .98]), r: leg([-.18, -.94, -.26], [-.08, -.90, -.42], [-.3, 0, .95]) },
    // a hand drawn back low across the body, to throw chalk from; and the weight going onto the back foot
    flick: { back: [-10, 40, 8], head: [6, -36, 0], armR: arm([.20, -.62, .76], [.62, .44, .65], [.6, .7, .4], [-.6, .2, -.77], 6), armL: arm([.44, -.86, -.26], [.30, -.88, .36], [.2, -.9, .4], [-.9, -.2, 0], 0), l: leg([.14, -.90, .40], [.04, -.95, -.30], [.12, -.2, .97]), r: leg([-.14, -.96, -.22], [-.05, -.90, -.42], [-.2, -.3, .93]) },
    lay: { back: [22, -40, -2], head: [-10, 34, 0], p: [0, -.10, .10], armR: arm([-.04, .10, .99], [.10, .16, .98], [.06, .92, .38], [0, -.38, .92], 10), armL: arm([.60, -.66, -.44], [.40, -.80, -.44], [.3, -.8, -.4], [-.9, -.3, 0], 0), l: leg([.24, -.66, .70], [.06, -.98, -.18], [.16, 0, .98]), r: leg([-.20, -.84, -.50], [-.10, -.78, -.62], [-.3, -.4, .86]) },
    // sat on the edge of something high; sat on a wall
    sit: { back: [10, 0, 0], head: [-4, 0, 0], p: [0, -.02, 0], arm: arm([.34, -.93, .04], [.10, -.98, .18], [.1, -.8, .6], [0, -.95, -.3], 6), l: leg([.12, -.10, .99], [.02, -.99, .08], [.06, -.6, .8]), r: leg([-.13, -.16, .98], [-.03, -.98, -.18], [-.06, -.6, .8]) },
    // holding up a weight that is trying to come down
    bear: { back: [18, 0, 0], head: [-24, 0, 0], p: [0, -.26, 0], arm: arm([.62, .70, .34], [.16, .97, .18], [.1, .2, -.97], [0, .98, .1], 26), l: leg([.34, -.62, .70], [.08, -.92, -.38], [.26, -.24, .97]), r: leg([-.32, -.80, -.10], [-.14, -.86, -.48], [-.4, -.24, .92]) },
    // ladle, phone, book: a hand up in front (dressing the scenes)
    offer: { back: [4, -6, 0], head: [6, 0, 0], armR: arm([-.24, -.84, .48], [.04, -.02, .998], [.05, .1, .99], [0, .97, .2], 2), armL: arm([.20, -.975, .10], [.02, -.90, .43], [0, -.8, .6], [-.9, 0, -.3], 0), l: leg([.08, -.995, .04], [.02, -.995, -.08], [.14, 0, .99]), r: leg([-.10, -.99, .06], [-.03, -.99, -.12], [-.16, 0, .98]) },
    hug: { back: [10, 0, 0], head: [10, 14, 0], arm: arm([.40, -.40, .82], [-.60, .06, .80], [-.8, .2, .5], [-.5, -.2, -.85], 8), l: leg([.09, -.99, .06], [.02, -.99, -.12], [.12, 0, .99]), r: leg([-.10, -.98, .12], [-.03, -.98, -.18], [-.16, 0, .98]) }
  };
  // a blow between two of them. w: wound up, h: the mark, u: 0 to 1 from one to the other, after: seconds since it got there. The hips and back
  // turn in first and the arms come after them; past: how far the whole body carries on beyond the mark before it settles; arm: how much of that the arms do (0: a hand that stops dead, for a push)
  var ARM = /arm|hand|clav|thumb|index|middle|ring|pinky/;
  // what the wind does to somebody: 0 to 1 and back, never the same twice, n changes of mind a second
  S.gust = function (t, n) { t *= n; var i = Math.floor(t), r = function (j) { var x = Math.sin(j * 12.9898 + 4.1) * 43758.5453; x -= Math.floor(x); return j & 1 ? .55 + .45 * x : .45 * x; }; return M.lerp(r(i), r(i + 1), M.smooth(t - i)); };
  S.strike = function (out, w, h, u, after, past, arm) {
    var A = GB.Anim; if (!S.ARMS) { S.ARMS = A.mask(function (n) { return ARM.test(n) ? 1 : 0; }); S.REST = A.mask(function (n) { return ARM.test(n) ? 0 : 1; }); }
    var x = Math.max(0, after) / .05, k = past * x * Math.exp(1 - x); A.copy(out, h); A.past(out, w, h, u < 1 ? M.smooth(Math.min(1, u * 1.5)) : 1 + k, S.REST); A.past(out, w, h, u < 1 ? M.smooth(Math.max(0, (u - .3) / .7)) : 1 + k * (arm == null ? .8 : arm), S.ARMS); return out;
  };
  var FING = /^(thumb|index|middle|ring|pinky)_/, V = function (a) { return new T.Vector3(a[0], a[1], a[2]).normalize(); };

  S.bake = function (tpl) {
    var A = GB.Anim, C = GB.Chars, root = T.SkeletonUtils.clone(tpl), b = {}; root.traverse(function (o) { if (o.isBone) b[o.name] = o; }); root.position.set(0, 0, 0); root.updateMatrixWorld(true);
    var sc = tpl.userData.sc || 1, names = A.bones, rest = {}, wq = {}, wp = {}, idle = A.sample(A.clips.idle, 0, A.pose());
    names.forEach(function (n) { if (!b[n]) return; rest[n] = b[n].quaternion.clone(); wq[n] = b[n].getWorldQuaternion(new T.Quaternion()); wp[n] = b[n].getWorldPosition(new T.Vector3()); }); var pel0 = b.pelvis.position.clone();
    var hand = { l: C.palmOf(tpl.userData.kind || 'rafa', 'l'), r: C.palmOf(tpl.userData.kind || 'rafa', 'r') };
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
