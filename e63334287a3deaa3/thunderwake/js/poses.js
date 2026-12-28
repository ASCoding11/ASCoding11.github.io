/*
 * Authored poses (TW.Poses): the throw, the catch, the whirl and whatever else no motion capture has.
 *
 * Each is written down as directions in the character's own upright frame (+X their left, +Y up, +Z ahead): where the upper
 * arm points, where the forearm points, where the knees face. bake() puts them on a skeleton once and stores them as ordinary
 * library poses, so they blend with the captured clips.
 *
 *   arm: { ua upper arm, fa forearm, fd fingers, pm palm faces, cl shoulder raised (deg) }   leg: { th thigh, sh shin, kn knee faces, ft toes }
 *   back: [pitch, yaw, roll] over the spine (deg; + forward, + left, + right shoulder down), head: the same over neck and head, p: the hips moved
 */
(function () {
  'use strict';
  var T = THREE, M = TW.M, D = Math.PI / 180, S = TW.Poses = { ready: false, P: {} };
  var arm = function (ua, fa, fd, pm, cl) { return { ua: ua, fa: fa, fd: fd || fa, pm: pm, cl: cl || 0 }; }, leg = function (th, sh, ft, kn) { return { th: th, sh: sh, ft: ft, kn: kn }; };
  // one side written down stands for both unless l and r differ (x is mirrored)
  var DEF = {
    // ---- the hammer: drawn back over the shoulder with the other hand out along the throw; let go, the whole back gone into it
    throwWind: { back: [-9, -38, -6], head: [4, 30, 0], armR: arm([-.70, .34, -.63], [-.10, .82, -.56], [.05, .86, -.5], [.75, .2, .62], 16), armL: arm([.42, -.10, .90], [.16, .16, .97], [.1, .12, .98], [.1, -.95, .2], 4), l: leg([.20, -.80, .56], [.05, -.985, -.12], [.12, 0, .99]), r: leg([-.24, -.92, -.30], [-.10, -.86, -.50], [-.42, 0, .90]) },
    throwOut: { back: [24, 34, 6], head: [-16, -26, 0], armR: arm([-.06, -.18, .98], [.34, -.42, .84], [.42, -.5, .75], [.6, -.6, -.5], 4), armL: arm([.58, -.62, -.52], [.30, -.55, -.78], [.2, -.6, -.7], [-.8, 0, .4], 4), l: leg([.20, -.70, .68], [.05, -.99, -.10], [.12, 0, .99]), r: leg([-.18, -.90, -.40], [-.08, -.72, -.69], [-.2, -.3, .93]) },
    // the hand snaps open for it; it arrives, and takes the arm and a shoulder with it
    call: { back: [2, 14, 0], head: [-2, -10, 0], armR: arm([-.34, -.02, .94], [-.12, .16, .98], [-.05, .45, .89], [0, -.45, .89], 10), l: leg([.20, -.93, .30], [.05, -.95, -.28], [.14, 0, .99]), r: leg([-.18, -.97, -.12], [-.05, -.90, -.42], [-.24, 0, .97]) },
    caught: { back: [-10, -36, -5], head: [6, 26, 0], armR: arm([-.72, -.30, -.62], [-.60, .30, .20], [-.4, .5, .4], [.8, .1, .5], 6), armL: arm([.60, -.55, .58], [.30, -.10, .95], [.2, 0, .98], [0, -.9, .3], 6), l: leg([.20, -.86, .46], [.05, -.98, -.18], [.12, 0, .99]), r: leg([-.20, -.94, -.28], [-.10, -.90, -.42], [-.4, 0, .92]) },
    // jumping away backwards, halfway: with the hammer it hangs low in front, the other arm out against it, one foot already reaching behind; with nothing to carry, knees up and hands in front
    backHeavy: { fly: 1, back: [20, -12, 5], head: [-14, 10, -2], armR: arm([-.34, -.78, .52], [.02, -.52, .86], [.06, -.62, .78], [.9, -.2, -.2], 2), armL: arm([.84, -.22, .10], [.62, .16, .76], [.5, .2, .84], [0, -.95, -.2], 8), l: leg([.24, -.50, .83], [.06, -.93, -.36], [.12, -.25, .96]), r: leg([-.20, -.97, .10], [-.05, -.64, -.77], [-.1, -.82, .56]) },
    backFree: { fly: 1, back: [26, 6, -3], head: [-20, -4, 0], armR: arm([-.62, -.70, .36], [.10, .42, .90], [.15, .62, .77], [.7, -.2, -.6], 4), armL: arm([.74, -.52, .42], [.10, .30, .95], [-.05, .5, .86], [-.7, -.2, -.6], 6), l: leg([.24, -.24, .94], [.06, -.95, -.30], [.12, -.3, .95]), r: leg([-.22, -.62, .75], [-.06, -.72, -.69], [-.1, -.7, .7]) },
    // the whirl: the fist going round over the head, the other arm out against the pull
    whirl: { back: [-4, -6, -5], head: [6, 4, 0], armR: arm([-.40, .86, .30], [-.10, .98, .16], [0, .99, .1], [.9, 0, .3], 24), armL: arm([.80, -.52, .28], [.62, -.40, .68], [.5, -.3, .8], [0, -.95, -.2], 4), l: leg([.34, -.86, .38], [.10, -.94, -.32], [.24, 0, .97]), r: leg([-.34, -.88, .30], [-.10, -.92, -.38], [-.24, 0, .97]) },
    // nailed down: on one knee, both hands at the thing on the chest
    pinned: { kneel: 1, back: [30, 4, 0], head: [-26, -6, 0], p: [0, -.36, -.06], arm: arm([.42, -.78, .46], [-.62, .30, .72], [-.8, .3, .5], [-.3, 0, -.95], 4), l: leg([.24, -.30, .92], [.04, -.98, -.18], [.16, 0, .99]), r: leg([-.16, -.93, .20], [-.06, -.30, -.95], [-.04, -.88, .30], [-.1, -.2, .97]) },
    kneel: { kneel: 1, back: [16, 0, 0], head: [14, 0, 0], p: [.02, -.42, -.05], arm: arm([.30, -.90, .30], [-.10, -.70, .70], [-.1, -.8, .6], [-.6, -.3, -.7], 0), l: leg([.24, -.06, .97], [.02, -.995, -.06], [.16, 0, .99]), r: leg([-.16, -.965, .20], [-.05, -.16, -.985], [-.04, -.88, .30], [-.1, -.2, .97]) },
    // pulling: a rope, a net, a boat
    haulA: { back: [34, 8, 0], head: [-22, 0, 0], p: [0, -.18, 0], armL: arm([.14, -.30, .94], [-.04, -.16, .98], [-.1, -.1, .98], [-.9, -.3, 0], 6), armR: arm([-.20, -.55, .80], [.06, -.20, .97], [.1, -.1, .98], [.9, -.3, 0], 2), l: leg([.22, -.50, .84], [.04, -.95, -.30], [.16, 0, .98]), r: leg([-.22, -.86, .30], [-.06, -.82, -.56], [-.24, 0, .97]) },
    haulB: { back: [-24, -8, 0], head: [6, 0, 0], p: [0, -.20, -.10], armL: arm([.34, -.70, .30], [-.16, .02, .98], [-.2, .1, .96], [-.9, -.3, 0], 2), armR: arm([-.40, -.70, -.30], [.10, .02, .99], [.1, .1, .98], [.9, -.3, 0], -2), l: leg([.22, -.54, .81], [.05, -.88, .46], [.16, .2, .96]), r: leg([-.22, -.80, .52], [-.06, -.96, -.10], [-.24, 0, .97]) },
    // a load on the back or over the head
    lift: { back: [-8, 0, 0], head: [-4, 0, 0], arm: arm([.62, .66, .20], [.08, .985, .14], [.1, .5, -.86], [0, .86, .5], 24), l: leg([.24, -.95, .20], [.08, -.96, -.26], [.24, 0, .97]), r: leg([-.24, -.95, .20], [-.08, -.96, -.26], [-.24, 0, .97]) },
    // at the oars: reached forward, and leaned back with the handles at the ribs
    rowF: { fly: 1, back: [44, 0, 0], head: [-30, 0, 0], p: [0, -.44, -.10], arm: arm([.16, -.28, .95], [.04, -.12, .99], [0, -.3, .95], [0, -.95, -.3], 6), l: leg([.14, -.10, .985], [.02, -.72, .69], [.1, .5, .86]), r: leg([-.14, -.10, .985], [-.02, -.72, .69], [-.1, .5, .86]) },
    rowB: { fly: 1, back: [-26, 0, 0], head: [12, 0, 0], p: [0, -.44, -.10], arm: arm([.42, -.80, -.42], [-.10, .02, .99], [-.1, -.1, .98], [0, -.95, -.3], 0), l: leg([.14, -.24, .96], [.03, -.50, .86], [.1, .6, .8]), r: leg([-.14, -.24, .96], [-.03, -.50, .86], [-.1, .6, .8]) },
    sit: { fly: 1, back: [6, 0, 0], head: [2, 0, 0], p: [0, -.44, -.04], arm: arm([.34, -.86, .38], [-.18, -.12, .97], [-.2, -.2, .96], [0, -.98, 0], 0), l: leg([.18, -.10, .98], [.03, -.995, .06], [.14, 0, .99]), r: leg([-.20, -.08, .98], [-.03, -.995, .02], [-.18, 0, .98]) },
    eat: { fly: 1, back: [18, 0, 0], head: [6, 0, 0], p: [0, -.44, -.04], arm: arm([.48, -.60, .64], [-.44, .66, .58], [-.6, .5, .5], [-.4, 0, -.9], 4), l: leg([.18, -.10, .98], [.03, -.995, .06], [.14, 0, .99]), r: leg([-.20, -.08, .98], [-.03, -.995, .02], [-.18, 0, .98]) },
    // standing on a chariot, reins in the left hand
    drive: { back: [12, 0, 0], head: [-8, 0, 0], p: [0, -.10, 0], armL: arm([.24, -.66, .70], [-.10, .06, .99], [-.1, 0, .99], [-.9, -.3, 0], 2), l: leg([.24, -.80, .54], [.06, -.95, -.30], [.16, 0, .98]), r: leg([-.26, -.93, -.10], [-.08, -.88, -.46], [-.24, 0, .97]) },
    // the last steps
    stagger: { back: [30, 0, 10], head: [8, 0, 0], p: [0, -.08, 0], armR: arm([-.34, -.92, .10], [-.10, -.98, .16], [0, -.98, .1], [.9, 0, .2], -4), armL: arm([.40, -.74, .54], [-.72, -.10, .68], [-.8, 0, .5], [-.4, 0, -.9], 2), l: leg([.18, -.90, .38], [.06, -.95, -.30], [.2, 0, .98]), r: leg([-.18, -.95, .10], [-.06, -.92, -.38], [-.24, 0, .97]) },
    storm: { back: [-14, 12, -4], head: [-22, -4, 0], armR: arm([-.22, .95, .20], [-.04, .995, .05], [0, 1, 0], [.95, 0, .3], 26), armL: arm([.66, -.72, -.20], [.60, -.78, .16], [.5, -.80, .33], [-.2, -.5, -.84], 0), l: leg([.26, -.84, .48], [.06, -.98, -.16], [.16, 0, .98]), r: leg([-.26, -.90, -.34], [-.10, -.86, -.50], [-.42, 0, .90]) },
    drink: { fly: 1, back: [-26, 0, 0], head: [-26, 0, 0], arm: arm([.93, -.05, -.36], [.94, .24, -.25], [.86, .42, -.28], [.1, -.4, .9], 12), l: leg([.18, -.97, .10], [.05, -.84, -.54], [.1, -.92, .36]), r: leg([-.15, -.98, -.12], [-.04, -.72, -.69], [-.1, -.95, .28]) },
    land3: { kneel: 1, back: [62, 16, 20], head: [-52, -10, -8], p: [.02, -.43, -.05], armR: arm([-.20, -.95, .24], [.12, -.985, .10], [.05, -.99, .05], [.9, 0, -.4], -8), armL: arm([.74, .30, -.60], [.60, .52, -.61], [.5, .4, -.76], [.2, -.9, -.4], 12), l: leg([.30, .02, .95], [.02, -.995, -.06], [.16, 0, .99]), r: leg([-.16, -.965, .20], [-.05, -.16, -.985], [-.04, -.88, .30], [-.1, -.2, .97]) },
    crouchUp: { back: [22, 6, 4], head: [-18, 0, 0], p: [.01, -.24, -.02], arm: arm([.50, -.80, .30], [.22, -.86, .46], [.1, -.90, .42], [-.9, -.1, .1], 2), l: leg([.24, -.60, .76], [.04, -.93, -.36], [.14, 0, .99]), r: leg([-.24, -.72, .65], [-.06, -.84, -.54], [-.12, -.05, .99]) },
    stand: { back: [0, 0, 0], head: [0, 0, 0], arm: arm([.74, -.67, 0], [.66, -.74, .10], [.62, -.77, .14], [-.1, -.3, -.95], 0), l: leg([.15, -.989, 0], [.10, -.99, -.06], [.2, 0, .98]), r: leg([-.15, -.989, 0], [-.10, -.99, -.06], [-.2, 0, .98]) },
    heavy: { back: [9, 0, 0], head: [-8, 0, 0], arm: arm([.50, -.85, .14], [.24, -.85, .47], [.16, -.90, .40], [-.9, .1, -.2], 5), l: leg([.24, -.95, .20], [.08, -.96, -.26], [.24, 0, .97]), r: leg([-.24, -.95, .20], [-.08, -.96, -.26], [-.24, 0, .97]) },
    clench: { back: [30, 0, 0], head: [16, 0, 0], p: [0, -.10, 0], arm: arm([.46, -.80, .38], [-.52, -.02, .85], [-.7, .1, .7], [0, -.3, -1], 6), l: leg([.28, -.84, .46], [.10, -.90, -.42], [.24, 0, .97]), r: leg([-.28, -.84, .46], [-.10, -.90, -.42], [-.24, 0, .97]) },
    burst: { back: [-16, 0, 0], head: [-14, 0, 0], arm: arm([.95, -.05, -.28], [.93, .34, .05], [.86, .5, .1], [0, -.3, .95], 14), l: leg([.30, -.93, .18], [.10, -.96, -.24], [.24, 0, .97]), r: leg([-.30, -.93, .18], [-.10, -.96, -.24], [-.24, 0, .97]) },
    slamUp: { fly: 1, back: [-26, -6, 0], head: [6, 0, 0], arm: arm([.26, .90, .30], [-.32, .82, -.42], [-.3, .8, -.5], [-.9, 0, .1], 26), l: leg([.22, -.45, .86], [.06, -.86, -.50], [.1, -.5, .86]), r: leg([-.24, -.90, -.30], [-.08, -.45, -.89], [-.1, -.85, .5]) },
    slamDown: { back: [72, 0, 0], head: [-52, 0, 0], p: [0, -.38, .06], arm: arm([.10, -.76, .64], [-.09, -.90, .43], [-.05, -.93, -.36], [-.9, 0, -.2], 2), l: leg([.24, -.28, .93], [.03, -.985, -.17], [.16, 0, .99]), r: leg([-.18, -.93, -.10], [-.08, -.36, -.93], [-.06, -.72, .60], [-.1, -.2, .97]) },   // (a lunge down onto one knee, near enough: deep enough that the hammer's head is on the ground)
    bench: { back: [20, 0, 0], head: [16, 0, 0], p: [0, -.03, -.03], arm: arm([.36, -.80, .48], [-.10, -.30, .95], [-.1, -.3, .95], [0, -1, -.2], 3), l: leg([.10, -.99, .08], [.03, -.99, -.10], [.2, 0, .98]), r: leg([-.12, -.98, -.10], [-.03, -.985, -.16], [-.2, 0, .98]) },
    slump: { fly: 1, back: [8, 0, 0], head: [22, 8, 0], p: [0, -.80, 0], arm: arm([.30, -.85, .43], [-.20, -.30, .93], [-.3, -.4, .86], [0, -.9, .3], 0), l: leg([.22, .30, .93], [.02, -.90, .43], [.2, .1, .97]), r: leg([-.20, .02, .98], [-.04, -.30, .95], [-.2, .8, .55]) }
  };
  var FING = /^(thumb|index|middle|ring|pinky)_/, V = function (a) { return new T.Vector3(a[0], a[1], a[2]).normalize(); };

  S.bake = function (tpl) {
    var A = TW.Anim, C = TW.Chars, root = T.SkeletonUtils.clone(tpl), b = {}; root.traverse(function (o) { if (o.isBone) b[o.name] = o; }); root.position.set(0, 0, 0); root.updateMatrixWorld(true);
    var sc = tpl.userData.sc || 1, names = A.bones, rest = {}, wq = {}, wp = {}, idle = A.sample(A.clips.idle, 0, A.pose());
    names.forEach(function (n) { if (!b[n]) return; rest[n] = b[n].quaternion.clone(); wq[n] = b[n].getWorldQuaternion(new T.Quaternion()); wp[n] = b[n].getWorldPosition(new T.Vector3()); }); var pel0 = b.pelvis.position.clone();
    var hand = { l: C.palmOf(tpl.userData.kind || 'magni', 'l'), r: C.palmOf(tpl.userData.kind || 'magni', 'r') };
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
      // both feet to the ground they stand on, whatever the angles made of them: the hips come down for the higher one, and the legs bend to it
      if (!d.fly && d.l) { var low = function (s) { return Math.min(b['foot_' + s].getWorldPosition(x).y - wp['foot_' + s].y, b['ball_' + s].getWorldPosition(y).y - wp['ball_' + s].y); }, L0 = low('l'), R0 = low('r'), dn = Math.max(L0, R0), tg = {}; if (d.kneel) dn = Math.min(L0, R0);
        ['l', 'r'].forEach(function (s) { tg[s] = b['foot_' + s].getWorldPosition(new T.Vector3()); tg[s].y -= s === 'l' ? L0 : R0; }); b.pelvis.position.z -= dn / sc; root.updateMatrixWorld(true);
        if (!d.kneel) ['l', 'r'].forEach(function (s) { var fq = b['foot_' + s].getWorldQuaternion(new T.Quaternion()), k0 = b['calf_' + s].getWorldPosition(new T.Vector3()).addScaledVector(AZ, .5); C.ikPole(b['thigh_' + s], b['calf_' + s], b['foot_' + s], tg[s], k0, 1); C.setWorldQ(b['foot_' + s], fq); }); }
      var P = S.P[name] = A.pose(); names.forEach(function (n, i) { if (!b[n]) return; var q = b[n].quaternion; P.q[i * 4] = q.x; P.q[i * 4 + 1] = q.y; P.q[i * 4 + 2] = q.z; P.q[i * 4 + 3] = q.w; }); P.p[0] = b.pelvis.position.x / sc; P.p[1] = b.pelvis.position.y / sc; P.p[2] = b.pelvis.position.z / sc; P.w = 1;
    });
    S.ready = true;
  };
})();
