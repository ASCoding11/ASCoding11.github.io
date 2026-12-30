/*
 * Authored poses (SR.Poses): how a person in a suit hangs, flies, brakes, lands and fires, which no motion capture has.
 *
 * Each is written down as directions in the character's own upright frame (+X their left, +Y up, +Z ahead): where the upper
 * arm points, where the forearm points, where the knees face. bake() puts them on a skeleton once and stores them as ordinary
 * library poses, so they blend with the captured clips. The body's pitch and roll in the air is not here (actor.tilt).
 *
 *   arm: { ua upper arm, fa forearm, fd fingers, pm palm faces, cl shoulder raised (deg) }   leg: { th thigh, sh shin, kn knee faces, ft toes }
 *   (ft runs from the ankle to the ball of the foot: a foot flat on the floor is [.16, -.58, .80], not level)
 *   back: [pitch, yaw, roll] over the spine (deg; + forward, + left, + right shoulder down), head: the same over neck and head, p: the hips moved
 */
(function () {
  'use strict';
  var T = THREE, M = SR.M, D = Math.PI / 180, S = SR.Poses = { ready: false, P: {} };
  var arm = function (ua, fa, fd, pm, cl) { return { ua: ua, fa: fa, fd: fd || fa, pm: pm, cl: cl || 0 }; }, leg = function (th, sh, ft, kn) { return { th: th, sh: sh, ft: ft, kn: kn }; };
  // one side written down stands for both unless l and r differ (x is mirrored)
  var DEF = {
    // hanging on the jets: arms a little out as if leaning on the air, palms down, one knee softer than the other
    hover: { back: [3, 0, 0], head: [-2, 0, 0], arm: arm([.52, -.82, -.04], [.34, -.86, .38], [.30, -.42, .86], [.05, -.93, -.36], 3), l: leg([.10, -.985, .13], [.02, -.96, -.28], [.10, -.50, .86]), r: leg([-.12, -.93, .34], [-.03, -.90, -.43], [-.10, -.60, .79]) },
    hoverB: { back: [1, 0, 0], head: [-1, 0, 0], arm: arm([.60, -.78, .02], [.42, -.80, .42], [.34, -.34, .88], [.05, -.94, -.34], 4), l: leg([.13, -.95, .28], [.03, -.92, -.38], [.10, -.58, .81]), r: leg([-.10, -.985, .10], [-.02, -.965, -.26], [-.10, -.50, .86]) },
    // thrown about by the acceleration: legs and hands trail the way the body came from
    lagF: { back: [9, 0, 0], head: [-9, 0, 0], arm: arm([.42, -.78, -.46], [.30, -.88, -.36], [.24, -.72, -.10], [.02, -.60, -.80], 2), l: leg([.08, -.93, -.36], [.02, -.80, -.60], [.06, -.92, -.35]), r: leg([-.10, -.97, -.18], [-.02, -.82, -.57], [-.06, -.92, -.35]) },
    lagB: { back: [-6, 0, 0], head: [6, 0, 0], arm: arm([.55, -.66, .50], [.40, -.50, .77], [.20, .30, .93], [-.05, -.55, .83], 6), l: leg([.12, -.84, .53], [.03, -.94, .02], [.08, -.55, .83]), r: leg([-.14, -.74, .66], [-.03, -.93, -.10], [-.08, -.55, .83]) },
    lagL: { back: [2, 0, -9], head: [0, 0, 5], armL: arm([.30, -.94, .06], [.22, -.90, .36], [.2, -.5, .84], [.1, -.92, -.36], 2), armR: arm([-.86, -.46, .02], [-.72, -.58, .38], [-.62, -.30, .72], [-.35, -.90, -.24], 8), l: leg([-.20, -.96, .16], [-.22, -.92, -.30], [-.10, -.55, .83]), r: leg([-.36, -.90, .22], [-.30, -.88, -.36], [-.2, -.60, .77]) },
    lagR: { back: [2, 0, 9], head: [0, 0, -5], armL: arm([.86, -.46, .02], [.72, -.58, .38], [.62, -.30, .72], [.35, -.90, -.24], 8), armR: arm([-.30, -.94, .06], [-.22, -.90, .36], [-.2, -.5, .84], [-.1, -.92, -.36], 2), l: leg([.36, -.90, .22], [.30, -.88, -.36], [.2, -.60, .77]), r: leg([.20, -.96, .16], [.22, -.92, -.30], [.10, -.55, .83]) },
    // straight up: one long line, hung from the chest and pushed from the palms. The arms are straight, down and behind the hips, the legs
    // together and straight, the soles down where the boots have to push, the eyes where it goes
    rise: { back: [-12, 3, 0], head: [-30, -3, 0], arm: arm([.36, -.82, -.46], [.28, -.84, -.47], [.24, -.86, -.45], [.05, -.45, -.89], -4), l: leg([.045, -.999, -.02], [.02, -.999, -.04], [.03, -.68, .73]), r: leg([-.045, -.999, .00], [-.02, -.999, -.04], [-.04, -.64, .77]) },
    // the tenth of a second before it: everything drawn in, ready to be pushed out
    gather: { back: [24, 0, 0], head: [-34, 0, 0], p: [0, -.16, -.03], arm: arm([.56, -.68, -.47], [.42, -.62, .66], [.40, -.40, .82], [.05, -.95, .30], 7), l: leg([.19, -.52, .83], [.05, -.90, -.43], [.10, -.70, .70]), r: leg([-.20, -.42, .88], [-.05, -.86, -.51], [-.10, -.70, .70]) },
    // about to go: knees and hips folded, arms back, eyes already up there
    load: { back: [40, 0, 0], head: [-46, 0, 0], p: [0, -.30, -.03], arm: arm([.46, -.52, -.72], [.34, -.62, -.70], [.26, -.60, -.75], [.10, -.75, .65], 4), l: leg([.22, -.46, .86], [.06, -.86, -.50], [.12, -.58, .80]), r: leg([-.22, -.52, .82], [-.06, -.84, -.54], [-.12, -.58, .80]) },
    // the push off the ground: one long line from the chest to the toes, arms driven down behind the hips; the knee comes up only after
    leap: { back: [-14, 0, 0], head: [-26, 0, 0], arm: arm([.40, -.88, -.26], [.30, -.93, -.20], [.26, -.94, -.22], [.10, -.45, -.88], -6), l: leg([.07, -.99, -.10], [.03, -.985, -.17], [.04, -.96, .28]), r: leg([-.07, -.99, .08], [-.03, -.975, -.22], [-.05, -.93, .36]) },
    // coming down: arms wide and lifted by the air going past, legs apart under him, looking for the ground; and the boots reaching for it
    sink: { back: [13, 0, 0], head: [16, 0, 0], armL: arm([.62, -.44, .65], [.46, .10, .88], [.42, .02, .91], [.05, -.99, .08], 7), armR: arm([-.80, -.40, -.45], [-.80, .12, -.59], [-.76, .14, -.63], [-.04, -.99, .10], 8), l: leg([.28, -.90, .33], [.14, -.95, -.27], [.12, -.55, .83]), r: leg([-.26, -.96, .04], [-.12, -.90, -.42], [-.10, -.66, .74]) },
    reach: { back: [9, 0, 0], head: [17, 0, 0], arm: arm([.88, -.36, -.30], [.84, -.14, .10], [.80, .10, .30], [.10, -.96, .10], 14), l: leg([.19, -.90, .40], [.05, -.985, .06], [.12, -.44, .89]), r: leg([-.19, -.96, .22], [-.05, -.98, -.10], [-.12, -.48, .87]) },
    // a blow in the chest folds the body round it; one in the back bends it like a bow; one in the side throws the shoulders over
    hitF: { back: [44, 8, 5], head: [26, 6, 0], arm: arm([.44, -.38, .82], [.20, -.18, .96], [.10, -.42, .90], [0, -.90, -.4], 16), l: leg([.17, -.55, .82], [.05, -.84, .10], [.08, -.50, .86]), r: leg([-.15, -.74, .66], [-.04, -.93, -.06], [-.08, -.60, .79]) },
    hitB: { back: [-34, -8, 0], head: [-38, 6, 0], arm: arm([.80, -.16, -.58], [.66, .14, -.74], [.50, .32, -.80], [.2, -.8, -.5], 18), l: leg([.11, -.93, -.35], [.02, -.55, -.83], [.02, -.90, -.42]), r: leg([-.13, -.985, -.08], [-.03, -.72, -.69], [-.03, -.94, -.33]) },
    hitL: { back: [10, -22, -34], head: [4, 14, -22], armL: arm([.60, -.66, .45], [-.10, -.40, .91], [-.30, -.44, .85], [-.4, -.8, -.3], -6), armR: arm([-.92, .18, .34], [-.80, .52, .30], [-.66, .70, .26], [-.2, -.5, .84], 26), l: leg([.52, -.80, .30], [.34, -.90, -.26], [.30, -.82, .48]), r: leg([.24, -.95, .18], [.30, -.88, -.36], [.20, -.84, .50]) },
    hitR: { back: [10, 22, 34], head: [4, -14, 22], armL: arm([.92, .18, .34], [.80, .52, .30], [.66, .70, .26], [.2, -.5, .84], 26), armR: arm([-.60, -.66, .45], [.10, -.40, .91], [.30, -.44, .85], [.4, -.8, -.3], -6), l: leg([-.24, -.95, .18], [-.30, -.88, -.36], [-.20, -.84, .50]), r: leg([-.52, -.80, .30], [-.34, -.90, -.26], [-.30, -.82, .48]) },
    // thrown, over and over: two of these, one after the other
    flailA: { back: [20, 14, 0], head: [-10, -10, 0], armL: arm([.84, .46, .28], [.60, .72, .34], [.5, .8, .3], [.2, -.4, .9], 24), armR: arm([-.80, -.50, .33], [-.50, -.30, .81], [-.4, -.2, .9], [.1, -.9, .3], 6), l: leg([.34, -.66, .67], [.20, -.92, -.33], [.16, -.76, .63]), r: leg([-.30, -.94, -.16], [-.18, -.56, -.81], [-.10, -.90, -.42]) },
    flailB: { back: [-14, -14, 0], head: [12, 10, 0], armL: arm([.80, -.50, .33], [.50, -.30, .81], [.4, -.2, .9], [-.1, -.9, .3], 6), armR: arm([-.84, .46, .28], [-.60, .72, .34], [-.5, .8, .3], [-.2, -.4, .9], 24), l: leg([.30, -.94, -.16], [.18, -.56, -.81], [.10, -.90, -.42]), r: leg([-.34, -.66, .67], [-.20, -.92, -.33], [-.16, -.76, .63]) },
    // in something's grip: pushing it off with both arms, legs kicking for a hold there is not
    strugA: { back: [-22, 16, 8], head: [-14, -22, 0], armL: arm([.92, .10, .38], [.92, .36, -.10], [.40, .90, -.05], [.95, -.2, .1], 22), armR: arm([-.90, -.22, .38], [-.94, .30, .10], [-.40, .90, .1], [-.95, -.2, .1], 14), l: leg([.24, -.52, .82], [.14, -.90, -.40], [.10, -.66, .74]), r: leg([-.24, -.94, -.22], [-.12, -.62, -.77], [-.06, -.92, -.36]) },
    strugB: { back: [18, -18, -9], head: [-20, 24, 0], armL: arm([.90, -.24, .36], [.95, .28, .10], [.40, .90, .1], [.95, -.2, .1], 12), armR: arm([-.92, .12, .36], [-.92, .38, -.08], [-.40, .90, -.05], [-.95, -.2, .1], 22), l: leg([.24, -.95, -.18], [.12, -.60, -.79], [.06, -.92, -.36]), r: leg([-.24, -.48, .84], [-.14, -.92, -.36], [-.10, -.66, .74]) },
    // a dead suit: every kilo of it hangs from the shoulders
    drag: { back: [34, 0, 0], head: [2, 0, 0], arm: arm([.30, -.93, .22], [.12, -.985, .12], [.05, -.99, .10], [-.92, -.1, -.3], -10), l: leg([.10, -.99, .08], [.03, -.99, -.10], [.16, -.58, .80]), r: leg([-.12, -.98, -.10], [-.03, -.985, -.16], [-.16, -.58, .80]) },
    // flying: the body one long line from the brow to the toes, arms swept back like a diving seabird's wings, palms to the wake
    cruise: { back: [-14, 0, 0], head: [-60, 0, 0], arm: arm([.46, -.80, -.38], [.24, -.95, -.18], [.30, -.86, -.42], [.18, -.36, -.90], 0), l: leg([.05, -.995, -.03], [.01, -.985, -.17], [.02, -.975, -.20]), r: leg([-.06, -.99, .10], [-.01, -.97, -.24], [-.02, -.975, -.20]) },
    // flat out: everything tucked in, chin up, fists by the hips
    boost: { back: [-10, 0, 0], head: [-62, 0, 0], arm: arm([.30, -.92, -.25], [.02, -.985, -.16], [0, -.985, -.16], [-.95, 0, -.3], -3), l: leg([.035, -.999, -.02], [0, -.99, -.12], [.01, -.99, -.12]), r: leg([-.035, -.999, 0], [0, -.99, -.14], [-.01, -.99, -.12]) },
    // out of fast flight: the arms swing wide into the wind on their way round to the front, or they hang from a body that is half upright
    flare: { back: [4, 0, 0], head: [-24, 0, 0], arm: arm([.90, .34, .26], [.80, .44, .40], [.70, .55, .45], [0, -.35, .94], 6), l: leg([.10, -.92, .38], [.04, -.90, -.43], [.08, -.40, .92]), r: leg([-.13, -.97, .20], [-.05, -.82, -.57], [-.06, -.58, .81]) },
    // stopping: one leg driven out ahead, the other knee drawn up, the chest curled over it and both palms thrust at whatever is coming
    brake: { back: [24, 0, 0], head: [-16, 0, 0], arm: arm([.48, -.60, .64], [.20, -.34, .92], [.08, .72, .69], [0, -.55, .83], 12), l: leg([.14, -.50, .85], [.05, -.78, .62], [.08, -.02, 1]), r: leg([-.20, -.56, .80], [-.07, -.80, -.60], [-.07, -.66, .75]) },
    // the landing everyone does in front of a mirror: a fist, a knee and a boot on the ground, the other arm flung up behind. The
    // hips are low; the fist and boots are put on the real ground by the player's code. It is seen from behind, so it is wide: the
    // front boot out to the left, the knee and the fist out to the right. Narrow, it read as a man standing with one arm out
    land3: { back: [70, 16, 26], head: [-58, -10, -8], p: [.02, -.60, -.05], armR: arm([-.34, -.93, .14], [-.10, -.99, .08], [-.08, -.99, .08], [.9, 0, -.4], -20), armL: arm([.56, -.64, -.53], [.38, -.66, -.65], [.30, -.62, -.72], [.7, -.5, -.5], 8), l: leg([.66, .02, .75], [.12, -.99, -.06], [.46, -.58, .67]), r: leg([-.62, -.77, .14], [-.62, -.16, -.77], [-.50, -.85, .18], [-.55, -.2, .81]) },
    // the instant of it: lower still, the back bowed over it, the head down, the arm not yet up
    land3Hit: { back: [82, 14, 20], head: [-44, -6, -4], p: [.02, -.64, -.05], armR: arm([-.52, -.82, .24], [-.18, -.97, .15], [-.10, -.99, .12], [.9, 0, -.4], -10), armL: arm([.80, -.38, -.46], [.66, -.45, -.60], [.58, -.45, -.68], [.6, -.8, -.1], 6), l: leg([.68, .08, .73], [.14, -.99, -.05], [.46, -.58, .67]), r: leg([-.66, -.74, .12], [-.62, -.14, -.77], [-.50, -.85, .18], [-.55, -.2, .81]) },
    // and the way up out of it
    crouchUp: { back: [22, 6, 4], head: [-18, 0, 0], p: [.01, -.24, -.02], arm: arm([.50, -.80, .30], [.22, -.86, .46], [.1, -.90, .42], [-.9, -.1, .1], 2), l: leg([.24, -.60, .76], [.04, -.93, -.36], [.11, -.58, .81]), r: leg([-.24, -.72, .65], [-.06, -.84, -.54], [-.10, -.58, .81]) },
    // the Big Light winding up: chest offered to the sky's worth of light about to come out of it, elbows back, fists shut
    wind: { back: [-13, 0, 0], head: [8, 0, 0], arm: arm([.62, -.62, -.48], [.30, -.42, .86], [.18, -.40, .90], [-.9, .1, .3], 5), l: leg([.17, -.95, .24], [.04, -.93, -.36], [.12, -.70, .70]), r: leg([-.17, -.97, -.10], [-.04, -.86, -.50], [-.12, -.85, .50]) },
    // and going off: arms flung wide and back, the whole body braced against it
    beam: { back: [-20, 0, 0], head: [17, 0, 0], arm: arm([.78, -.44, -.44], [.72, -.42, -.55], [.6, -.2, -.77], [.2, -.7, .68], 8), l: leg([.24, -.88, .40], [.06, -.93, -.35], [.14, -.55, .82]), r: leg([-.24, -.96, -.14], [-.06, -.84, -.54], [-.14, -.80, .58]) },
    // on the ground the feet stay down and only the top of it plays
    // a fist raised under the storm, the other arm held low and away
    storm: { back: [-12, 10, -4], head: [-22, -4, 0], armR: arm([-.22, .95, .20], [-.04, .995, .05], [0, 1, 0], [.95, 0, .3], 26), armL: arm([.66, -.72, -.20], [.60, -.78, .16], [.5, -.80, .33], [-.2, -.5, -.84], 0), l: leg([.20, -.96, .18], [.05, -.96, -.26], [.14, -.72, .68]), r: leg([-.18, -.98, -.08], [-.04, -.90, -.42], [-.12, -.86, .5]) },
    // drinking the bolt: arched, arms wide
    drink: { back: [-26, 0, 0], head: [-26, 0, 0], arm: arm([.93, -.05, -.36], [.94, .24, -.25], [.86, .42, -.28], [.1, -.4, .9], 12), l: leg([.18, -.97, .10], [.05, -.84, -.54], [.1, -.92, .36]), r: leg([-.15, -.98, -.12], [-.04, -.72, -.69], [-.1, -.95, .28]) },
    // painting targets for the sprats: the left hand held up and out, the right on the shoulder of the launcher
    paint: { back: [0, -10, 0], head: [2, 0, 0], armL: arm([.44, -.30, .84], [.10, .36, .93], [.06, .62, .78], [-.2, -.75, .62], 8), armR: arm([-.56, -.70, .44], [-.05, .20, .98], [.3, .5, .8], [.5, -.8, .3], 4), l: leg([.12, -.96, .24], [.03, -.94, -.33], [.1, -.8, .58]), r: leg([-.13, -.98, .10], [-.03, -.95, -.30], [-.1, -.84, .52]) },
    // the sprats go: shoulders dropped, chin down, arms back out of their way
    volley: { back: [16, 0, 0], head: [-13, 0, 0], arm: arm([.68, -.60, -.42], [.58, -.72, -.38], [.5, -.7, -.5], [.1, -.6, .8], -2), l: leg([.16, -.88, .44], [.04, -.90, -.42], [.1, -.70, .70]), r: leg([-.16, -.96, .20], [-.04, -.88, -.47], [-.1, -.80, .6]) },
    // the dive strike: one fist first, the body behind it like an arrow
    dive: { back: [-2, 10, 0], head: [-24, -6, 0], armR: arm([-.14, .965, .22], [.02, .995, .08], [0, .99, .1], [.9, 0, -.4], 28), armL: arm([.36, -.90, -.24], [.10, -.98, -.16], [.05, -.98, -.2], [-.9, 0, -.4], 0), l: leg([.05, -.98, -.18], [.01, -.90, -.44], [.02, -.95, -.3]), r: leg([-.06, -.96, .26], [-.02, -.82, -.57], [-.02, -.95, -.3]) },
    // both palms out: the heavy blast (the arms themselves are aimed by the player's code)
    brace: { back: [-3, 0, 0], head: [0, 0, 0], arm: arm([.34, -.30, .89], [-.02, .02, .999], [0, .55, .83], [0, -.5, .86], 10), l: leg([.18, -.90, .40], [.04, -.93, -.36], [.12, -.6, .79]), r: leg([-.18, -.97, -.16], [-.05, -.84, -.53], [-.14, -.80, .58]) },
    // shoving at something forty times your size: flat out behind both palms, chin up, one knee driving
    push: { back: [-9, 0, 0], head: [-42, 0, 0], arm: arm([.52, .56, .64], [-.12, .93, .34], [.02, .45, -.89], [0, .89, .46], 14), l: leg([.10, -.985, .14], [.03, -.94, -.34], [.04, -.30, .95]), r: leg([-.14, -.78, .61], [-.05, -.97, -.24], [-.04, -.24, .97]) },
    // standing inside the frame while the suit goes on: arms out from the sides, feet apart, chin level
    stand: { back: [0, 0, 0], head: [0, 0, 0], arm: arm([.74, -.67, 0], [.66, -.74, .10], [.62, -.77, .14], [-.1, -.3, -.95], 0), l: leg([.15, -.989, 0], [.10, -.99, -.06], [.16, -.58, .80]), r: leg([-.15, -.989, 0], [-.10, -.99, -.06], [-.16, -.58, .80]) },
    // at ease in a suit that carries itself: feet apart, the weight on one leg, arms hanging clear of the plates. Mixed over the captured idle, which goes on breathing
    ease: { back: [-4, 3, 2], head: [2, -3, -1], armL: arm([.42, -.905, .02], [.20, -.935, .29], [.10, -.93, .35], [-.86, -.12, -.5], 2), armR: arm([-.46, -.885, -.06], [-.26, -.945, .20], [-.14, -.95, .27], [.86, -.12, -.5], 3), l: leg([.22, -.97, .10], [.13, -.985, -.11], [.34, -.58, .74]), r: leg([-.17, -.985, -.03], [-.10, -.993, -.06], [-.20, -.58, .79]) },
    // Kettle: how a tonne and a half of boiler makes you stand. Mixed in lightly over the captured walks (arms and spine)
    // struck out of the air: on the back, everything trailing up after it
    fall: { back: [-20, 5, 4], head: [-26, 9, 0], armL: arm([.62, .04, .78], [.36, .30, .88], [.22, .52, .82], [-.2, -.8, .5], 12), armR: arm([-.72, .26, .64], [-.52, .20, .83], [-.30, .34, .89], [.2, -.8, .5], 10), l: leg([.14, -.70, .70], [.08, -.96, .27], [.10, -.70, .70]), r: leg([-.18, -.93, .32], [-.10, -.99, .10], [-.10, -.76, .64]) },
    heavy: { back: [9, 0, 0], head: [-8, 0, 0], arm: arm([.50, -.85, .14], [.24, -.85, .47], [.16, -.90, .40], [-.9, .1, -.2], 5), l: leg([.24, -.95, .20], [.08, -.96, -.26], [.20, -.58, .79]), r: leg([-.24, -.95, .20], [-.08, -.96, -.26], [-.20, -.58, .79]) },
    // its jump: a knee and an arm driven up out of the steam · tucked, arms out wide to hold a tonne and a half level · boots reaching for the ground · and into the knees with all of it
    hopA: { back: [4, -12, 2], head: [-14, 9, 0], armR: arm([-.60, -.34, .72], [-.20, .52, .83], [-.1, .62, .78], [.3, -.6, .7], 14), armL: arm([.72, -.64, -.28], [.56, -.68, -.47], [.5, -.7, -.5], [-.6, -.4, -.7], 4), l: leg([.20, -.52, .83], [.05, -.94, -.34], [.10, -.80, .59]), r: leg([-.16, -.965, -.21], [-.05, -.90, -.43], [-.06, -.95, .30]) },
    hopB: { back: [18, -16, 3], head: [-16, 13, -2], armR: arm([-.80, -.42, .43], [-.44, -.10, .89], [-.3, .1, .95], [.2, -.9, .3], 10), armL: arm([.90, -.24, -.36], [.86, -.08, .50], [.7, .1, .7], [-.3, -.9, .1], 14), l: leg([.26, -.20, .945], [.06, -.96, -.27], [.10, -.62, .78]), r: leg([-.24, -.90, .36], [-.07, -.60, -.80], [-.10, -.93, .35]) },
    hopC: { back: [12, -5, 0], head: [6, 4, 0], p: [0, -.13, 0], armR: arm([-.92, .04, .39], [-.78, .42, .46], [-.6, .6, .53], [.2, -.7, .7], 18), armL: arm([.93, .16, .10], [.80, .52, .30], [.6, .7, .38], [-.2, -.7, .7], 22), l: leg([.22, -.92, .32], [.09, -.99, -.06], [.18, -.50, .85]), r: leg([-.24, -.955, .19], [-.10, -.97, -.24], [-.20, -.58, .79]) },
    thud: { back: [38, 5, 0], head: [-30, -5, 0], p: [0, -.24, -.03], arm: arm([.74, -.62, .26], [.46, -.66, .59], [.3, -.6, .74], [-.8, -.3, -.3], 2), l: leg([.36, -.36, .86], [.09, -.92, -.38], [.24, -.58, .78]), r: leg([-.38, -.44, .81], [-.11, -.90, -.42], [-.26, -.58, .77]) },
    // riding its own steam, chin up and the arms held down over the jets · and with no steam left, falling: the wind has the arms and the knees
    rocket: { back: [-6, 6, 0], head: [-26, -5, 0], armR: arm([-.60, -.76, -.25], [-.36, -.92, .14], [-.45, -.35, .82], [.1, -.8, -.6], 0), armL: arm([.66, -.70, -.28], [.44, -.89, .06], [.5, -.3, .81], [-.1, -.8, -.6], 2), l: leg([.13, -.95, .29], [.05, -.93, -.36], [.06, -.93, .36]), r: leg([-.11, -.985, -.13], [-.04, -.89, -.45], [-.05, -.96, .27]) },
    plunge: { back: [16, 8, 4], head: [-2, -7, -3], armR: arm([-.80, .54, -.26], [-.52, .85, .05], [-.4, .9, .15], [.3, -.1, .95], 20), armL: arm([.86, .34, -.38], [.62, .78, -.08], [.5, .85, .1], [-.3, -.1, .95], 24), l: leg([.34, -.54, .77], [.12, -.72, -.68], [.16, -.84, .52]), r: leg([-.32, -.80, .51], [-.12, -.60, -.79], [-.14, -.92, .36]) },
    // towed by its own hook: hung from one arm, the boots streaming behind
    tow: { back: [20, -14, -6], head: [-30, 10, 0], armR: arm([-.72, -.56, -.40], [-.50, -.40, -.77], [-.4, -.4, -.8], [.5, -.3, .8], 2), armL: arm([.40, .30, .87], [.14, .30, .94], [.1, .3, .95], [-.3, -.9, .3], 16), l: leg([.18, -.74, -.65], [.05, -.52, -.85], [.05, -.90, -.43]), r: leg([-.20, -.90, -.39], [-.06, -.62, -.78], [-.06, -.94, -.34]) },
    // its charge: head down, shoulder first, ram arm cocked
    charge: { back: [36, 16, 0], head: [-30, -12, 0], armL: arm([.46, -.50, .73], [-.45, .10, .89], [-.5, .1, .86], [-.4, -.8, -.4], 10), armR: arm([-.55, -.60, -.58], [-.22, -.40, .89], [-.1, -.4, .9], [.9, .1, .2], 4), l: leg([.24, -.95, .20], [.08, -.96, -.26], [.20, -.58, .79]), r: leg([-.24, -.95, .20], [-.08, -.96, -.26], [-.20, -.58, .79]) },
    // the flier's punch that closes the gap, here with the right (the left's are its mirror, below): drawn back on the way, landed, and swung on through. The eye is
    // behind, where a straight one cannot be seen: so it comes round wide, and ends across the body with the back turned after it
    blowAR: { back: [20, -36, -5], head: [-16, 32, 0], p: [0, -.10, .05], armR: arm([-.78, .16, -.60], [-.52, .60, .60], [-.24, .62, .74], [.4, -.5, .7], 14), armL: arm([.36, -.16, .92], [.02, .26, .96], [0, .3, .95], [-.3, -.9, .2], 8), l: leg([.12, -.46, .88], [.04, -.90, -.43], [.06, -.62, .78]), r: leg([-.14, -.70, -.70], [-.05, -.56, -.83], [-.04, -.97, -.24]) },
    blowBR: { back: [30, 28, 5], head: [-25, -22, 0], p: [0, -.17, .12], armR: arm([-.50, .10, .86], [.10, .16, .98], [.14, .1, .98], [.8, -.5, 0], 22), armL: arm([.66, -.40, -.63], [.42, -.52, .74], [.3, -.4, .86], [-.3, -.8, -.5], 6), l: leg([.14, -.56, .82], [.05, -.985, -.16], [.08, -.58, .81]), r: leg([-.15, -.68, -.72], [-.06, -.66, -.75], [-.06, -.88, .47]) },
    blowCR: { back: [22, 60, 13], head: [-15, -46, 0], p: [0, -.15, .12], armR: arm([.40, .34, .85], [.72, .60, .34], [.8, .58, .1], [-.2, -.5, .84], 28), armL: arm([.80, -.42, -.42], [.62, -.50, -.60], [.5, -.5, -.7], [-.2, -.8, .5], 10), l: leg([.14, -.60, .79], [.05, -.98, -.20], [.08, -.58, .81]), r: leg([-.18, -.76, -.62], [-.08, -.72, -.69], [-.08, -.88, .47]) },
    // the third in a row, off the ground: folded down over the right hip, driven up through the chin, and carried clean off the floor by it
    upAR: { back: [36, -34, 16], head: [-24, 30, -8], p: [-.03, -.27, .02], armR: arm([-.46, -.70, -.55], [-.12, -.42, .90], [-.05, -.30, .95], [.9, .2, .1], -8), armL: arm([.40, -.22, .89], [-.12, .52, .85], [-.1, .6, .8], [-.5, -.7, .3], 8), l: leg([.26, -.46, .85], [.05, -.93, -.36], [.10, -.58, .81]), r: leg([-.26, -.62, .74], [-.08, -.74, -.67], [-.08, -.75, .66]) },
    upBR: { back: [2, 24, -4], head: [-18, -16, 0], p: [.02, -.02, .10], armR: arm([-.26, .10, .96], [.05, .93, .36], [.05, .97, .22], [.3, -.2, -.9], 24), armL: arm([.66, -.66, -.36], [.40, -.50, .77], [.3, -.4, .86], [-.3, -.8, -.5], 0), l: leg([.14, -.93, .34], [.05, -.99, -.10], [.08, -.72, .69]), r: leg([-.16, -.93, -.32], [-.06, -.84, -.54], [-.06, -.97, .22]) },
    upCR: { back: [-20, 44, -8], head: [-26, -26, 0], p: [.02, 0, .06], armR: arm([-.02, .96, .28], [.16, .985, -.04], [.18, .98, -.05], [.4, -.2, -.9], 34), armL: arm([.72, -.62, -.32], [.60, -.76, -.24], [.5, -.8, -.3], [-.2, -.7, -.7], -2), l: leg([.18, -.22, .96], [.05, -.96, -.28], [.06, -.86, .50]), r: leg([-.12, -.985, -.12], [-.04, -.88, -.47], [-.04, -.98, -.18]) },
    // and in the air: both fists locked behind the head, over the top, and the legs thrown up behind by it
    hamAR: { back: [-30, 0, 0], head: [-2, 0, 0], arm: arm([.34, .93, -.12], [-.42, .28, -.86], [-.3, .1, -.95], [-.8, .1, -.3], 30), l: leg([.14, -.90, -.42], [.03, -.30, -.95], [.02, -.80, -.60]), r: leg([-.16, -.96, -.22], [-.04, -.42, -.91], [-.02, -.84, -.54]) },
    hamBR: { back: [34, 0, 0], head: [-26, 0, 0], arm: arm([.22, .02, .975], [-.26, -.30, .92], [-.2, -.5, .84], [-.9, 0, -.3], 14), l: leg([.14, -.62, .77], [.03, -.86, -.51], [.04, -.82, .57]), r: leg([-.16, -.76, .63], [-.04, -.82, -.57], [-.04, -.86, .5]) },
    hamCR: { back: [66, 0, 0], head: [-58, 0, 0], arm: arm([.22, -.90, .38], [-.18, -.96, -.20], [-.1, -.95, -.3], [-.9, 0, -.2], -6), l: leg([.16, -.93, -.33], [.05, -.36, -.93], [.04, -.80, -.60]), r: leg([-.20, -.80, .57], [-.06, -.72, -.69], [-.04, -.90, -.42]) },
    // for whoever is on the floor already: a step in with the fist up by the ear, then down on one knee with it
    lowAR: { back: [6, -40, -10], head: [16, 34, 4], p: [0, -.16, .02], armR: arm([-.70, .56, -.44], [-.10, .80, .59], [0, .7, .7], [.4, -.5, .7], 22), armL: arm([.44, -.42, .79], [.10, -.30, .95], [0, -.3, .95], [-.3, -.9, .2], 6), l: leg([.14, -.50, .85], [.05, -.93, -.36], [.08, -.62, .78]), r: leg([-.16, -.74, -.65], [-.05, -.70, -.71], [-.05, -.90, .30]) },
    lowBR: { back: [58, 30, 8], head: [-30, -24, 0], p: [.02, -.47, .10], armR: arm([-.18, -.80, .57], [.04, -.95, .31], [.05, -.97, .2], [.8, -.1, -.5], 20), armL: arm([.84, .06, -.54], [.66, .40, -.64], [.5, .4, -.76], [-.2, -.7, .6], 14), l: leg([.22, -.16, .96], [.06, -.985, -.14], [.10, -.58, .81]), r: leg([-.16, -.97, .16], [-.04, -.22, -.97], [-.03, -.86, -.50]) },
    lowCR: { back: [52, 38, 10], head: [-46, -30, 0], p: [.02, -.48, .10], armR: arm([-.14, -.84, .52], [.10, -.96, .25], [.05, -.97, .2], [.8, -.1, -.5], 16), armL: arm([.80, .26, -.54], [.56, .62, -.55], [.4, .6, -.69], [-.2, -.7, .6], 18), l: leg([.22, -.14, .965], [.06, -.985, -.14], [.10, -.58, .81]), r: leg([-.16, -.97, .16], [-.04, -.20, -.98], [-.03, -.86, -.50]) },
    // a wall dead ahead: legs swung out in front, arms wide · on it: folded behind the boots, a hand down between them, the other arm flung out for the balance · and off
    wallO: { back: [12, 0, 0], head: [-8, 0, 0], arm: arm([.84, -.10, .54], [.62, .16, .77], [.4, .5, .77], [.1, -.6, .8], 12), l: leg([.20, -.22, .95], [.05, -.40, .915], [.06, .86, .50]), r: leg([-.18, -.34, .92], [-.05, -.52, .85], [-.06, .86, .50]) },
    wallL: { back: [40, 14, 12], head: [-34, -8, -4], armR: arm([-.30, -.62, .72], [.02, -.12, .99], [.05, .75, .66], [.05, -.65, .76], 4), armL: arm([.88, .26, -.40], [.74, .54, -.40], [.6, .5, -.6], [.2, -.8, -.5], 14), l: leg([.46, .30, .84], [.02, -.86, .51], [.12, .97, .20]), r: leg([-.40, -.12, .91], [-.03, -.66, .75], [-.12, .97, .20]) },
    wallP: { back: [-16, 0, 0], head: [6, 0, 0], arm: arm([.58, -.52, -.62], [.46, -.66, -.60], [.4, -.6, -.7], [.1, -.6, .8], 0), l: leg([.13, -.52, .84], [.04, -.62, .78], [.05, .60, .80]), r: leg([-.13, -.60, .79], [-.04, -.76, .65], [-.05, .52, .85]) },
    // down at speed: side on to the way it goes, one leg out ahead, a hand on the stones behind
    skid: { back: [22, -46, 36], head: [-10, 44, -24], p: [-.04, -.47, -.12], armR: arm([-.60, -.74, -.30], [-.30, -.92, -.26], [-.3, -.5, -.81], [0, -.95, .3], -10), armL: arm([.86, .30, .41], [.72, .62, .30], [.6, .7, .38], [.2, -.6, .77], 16), l: leg([.24, -.34, .91], [.12, -.50, .86], [.16, -.42, .89]), r: leg([-.46, -.30, .83], [-.12, -.58, -.81], [-.34, -.84, .42], [-.45, 0, .89]) },
    // Boil Over: hunched round the boiler, then thrown open
    clench: { back: [30, 0, 0], head: [16, 0, 0], p: [0, -.10, 0], arm: arm([.46, -.80, .38], [-.52, -.02, .85], [-.7, .1, .7], [0, -.3, -1], 6), l: leg([.28, -.84, .46], [.10, -.90, -.42], [.20, -.58, .79]), r: leg([-.28, -.84, .46], [-.10, -.90, -.42], [-.20, -.58, .79]) },
    // bounced off a wall: back arched, chin down, the arms still going where the body was going, a foot behind to catch it
    jolt: { back: [-20, 9, 0], head: [16, -6, 0], armL: arm([.42, -.36, .83], [.10, .30, .95], [.05, .55, .83], [0, -.85, .5], 30), armR: arm([-.46, -.55, .70], [-.12, .12, .98], [-.05, .4, .91], [0, -.9, .4], 30), l: leg([.22, -.92, .32], [.08, -.97, -.22], [.20, -.58, .79]), r: leg([-.24, -.88, -.41], [-.08, -.78, -.62], [-.20, -.72, .66]) },
    burst: { back: [-16, 0, 0], head: [-14, 0, 0], arm: arm([.95, -.05, -.28], [.93, .34, .05], [.86, .5, .1], [0, -.3, .95], 14), l: leg([.30, -.93, .18], [.10, -.96, -.24], [.20, -.58, .79]), r: leg([-.30, -.93, .18], [-.10, -.96, -.24], [-.20, -.58, .79]) },
    // both fists overhead, and down
    slamUp: { back: [-20, 0, 0], head: [-6, 0, 0], arm: arm([.26, .90, .30], [-.32, .82, -.42], [-.3, .8, -.5], [-.9, 0, .1], 26), l: leg([.24, -.95, .20], [.08, -.96, -.26], [.20, -.58, .79]), r: leg([-.24, -.95, .20], [-.08, -.96, -.26], [-.20, -.58, .79]) },
    slamDown: { back: [74, 0, 0], head: [-46, 0, 0], p: [0, -.40, .02], arm: arm([.12, -.93, .34], [-.06, -.985, .14], [-.05, -.98, .2], [-.9, 0, -.2], -6), l: leg([.42, -.28, .86], [.10, -.90, -.42], [.20, -.58, .79]), r: leg([-.42, -.28, .86], [-.10, -.90, -.42], [-.20, -.58, .79]) },
    // at the bench: leaning over the work, hands wherever the job puts them (actor.handAt)
    bench: { back: [20, 0, 0], head: [16, 0, 0], p: [0, -.03, -.03], arm: arm([.36, -.80, .48], [-.10, -.30, .95], [-.1, -.3, .95], [0, -1, -.2], 3), l: leg([.10, -.99, .08], [.03, -.99, -.10], [.16, -.58, .80]), r: leg([-.12, -.98, -.10], [-.03, -.985, -.16], [-.16, -.58, .80]) },
    // shovelling (dig.js puts the hands on the shovel): straight, one foot ahead · bent into the heap over the front knee · turned to the tub on the left. The feet are in the same place in all three
    dig: { back: [16, 0, 0], head: [10, 0, 0], p: [0, -.05, 0], arm: arm([.40, -.80, .44], [.05, -.55, .83]), l: leg([.114, -.874, .472], [.039, -.983, .181], [.16, -.58, .80]), r: leg([-.199, -.98, -.023], [-.004, -.877, -.481], [-.35, -.58, .73], [-.35, 0, .93]) },
    digDown: { back: [60, -6, 4], head: [-22, 4, 0], p: [.02, -.22, .06], arm: arm([.30, -.84, .44], [.05, -.70, .71]), l: leg([.208, -.497, .842], [-.106, -.933, -.343], [.16, -.58, .80]), r: leg([-.386, -.904, .185], [.133, -.525, -.841], [-.35, -.70, .62], [-.35, 0, .93]) },
    digTurn: { back: [6, 58, -6], head: [4, 14, 0], p: [.06, -.06, .02], arm: arm([.40, -.80, .44], [.05, -.55, .83]), l: leg([.07, -.836, .544], [-.068, -.996, .058], [.24, -.58, .78]), r: leg([-.269, -.961, -.069], [-.085, -.871, -.484], [-.20, -.62, .76], [-.25, 0, .97]) },
    // down a rope: one hand over the other on it, shins crossed round it, looking where the boots are going (foes.js puts the hands on the rope)
    rope: { back: [-9, 0, 0], head: [20, 6, 0], armL: arm([.24, .52, .82], [-.44, .74, .50], [.10, .10, .99], [-1, .05, .1], 14), armR: arm([-.62, -.62, .48], [.52, .28, .80], [-.10, .10, .99], [1, .05, .1], 2), l: leg([.24, -.66, .71], [-.20, -.95, -.22], [-.10, -.74, .66]), r: leg([-.22, -.80, .55], [.16, -.98, .02], [.12, -.66, .74]) },
    // sat on the floor against a wall
    slump: { back: [8, 0, 0], head: [22, 8, 0], p: [0, -.80, 0], arm: arm([.30, -.85, .43], [-.20, -.30, .93], [-.3, -.4, .86], [0, -.9, .3], 0), l: leg([.22, .30, .93], [.02, -.90, .43], [.2, .1, .97]), r: leg([-.20, .02, .98], [-.04, -.30, .95], [-.2, .8, .55]) }
  };
  // the same with the other hand: left and right change places
  function other(d) {
    var x = function (a) { return a && [-a[0], a[1], a[2]]; }, all = function (o) { if (!o) return o; var r = {}; for (var k in o) r[k] = Array.isArray(o[k]) ? x(o[k]) : o[k]; return r; }, t = function (a) { return a && [a[0], -a[1], -a[2]]; };
    return { back: t(d.back), head: t(d.head), p: x(d.p), arm: d.arm, armL: all(d.armR), armR: all(d.armL), l: all(d.r), r: all(d.l) };
  }
  ['blow', 'up', 'ham', 'low'].forEach(function (k) { ['A', 'B', 'C'].forEach(function (n) { DEF[k + n + 'L'] = other(DEF[k + n + 'R']); }); }); DEF.skidL = other(DEF.skid);
  var FING = /^(thumb|index|middle|ring|pinky)_/, V = function (a) { return new T.Vector3(a[0], a[1], a[2]).normalize(); };

  S.bake = function (tpl) {
    var A = SR.Anim, C = SR.Chars, root = T.SkeletonUtils.clone(tpl), b = {}; root.traverse(function (o) { if (o.isBone) b[o.name] = o; }); root.position.set(0, 0, 0); root.updateMatrixWorld(true);
    var sc = tpl.userData.sc || 1, names = A.bones, rest = {}, wq = {}, wp = {}, idle = A.sample(A.clips.idle, 0, A.pose());
    names.forEach(function (n) { if (!b[n]) return; rest[n] = b[n].quaternion.clone(); wq[n] = b[n].getWorldQuaternion(new T.Quaternion()); wp[n] = b[n].getWorldPosition(new T.Vector3()); }); var pel0 = b.pelvis.position.clone();
    var hand = { l: C.palmOf(tpl.userData.kind || 'kitsuit', 'l'), r: C.palmOf(tpl.userData.kind || 'kitsuit', 'r') };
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
