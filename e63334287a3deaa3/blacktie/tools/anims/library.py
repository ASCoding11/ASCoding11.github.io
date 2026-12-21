"""Agent 00X animation library: every clip, where it comes from and how it is cut.
    ANIM_WORK=~/animwork python3 -I -B library.py <out_dir>      (see README.md)
writes <out_dir>/anim.bin + anim.json; copy them to ../../assets/ and bump ANIM_VERSION in js/chars.js."""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import build
C, U1, U2 = 'cmu', 'ual1', 'ual2'
LIB = [
    # ---- locomotion loops (phase 0 = left foot strike; stride and contacts measured)
    dict(name='idle', src=(C, '77_02-standing', 1), kind='loop_time', t=(1.0, 14.0), lmin=3.0, lmax=6.0),
    dict(name='walk', src=(C, '07_01-walk', 1), kind='gait', dir=0, speed=1.55),
    dict(name='walk2', src=(C, '35_01-walk', 1), kind='gait', dir=0, speed=1.4),
    dict(name='jog', src=(C, '09_02-run', 1), kind='gait', dir=0, speed=3.9),
    dict(name='sprint', src=(C, '127_07-run', 1), kind='gait', dir=0, speed=5.0),
    dict(name='walkB', src=(C, '09_12-navigate-walk-forward-backward-sideways', 1), kind='gait', dir=180, speed=1.25, window=(11.8, 15.5)),
    dict(name='walkL', src=(C, '143_40-walk-sideways', 2.0), kind='gait', dir=90, speed=0.95, alignMax=40, window=(1.4, 7.3)),
    dict(name='walkR', src=(C, '143_40-walk-sideways', 2.0), kind='gait', dir=-90, speed=0.95, alignMax=40, window=(8.4, 14.8)),
    dict(name='crouchL', src=(C, '139_14-sneak-sideways', 1), kind='gait', dir=90, speed=1.45, alignMax=40),
    dict(name='crouchR', src=(C, '139_14-sneak-sideways', 1), kind='gait', dir=-90, speed=1.45, alignMax=40),
    dict(name='crouch', src=(C, '77_03-ready-stance', 1), kind='loop_time', t=(4.0, 15.5), lmin=3.0, lmax=6.0),
    dict(name='crouchF', src=(C, '136_09-walk-crouched', 1), kind='gait', dir=0, speed=1.15, edit={'spine': 0.5}),
    dict(name='crouchB', src=(C, '136_11-walk-backwards-crouched', 1), kind='gait', dir=180, speed=0.9, edit={'spine': 0.5}),
    dict(name='crouchRun', src=(C, '77_10-careful-run', 1), kind='gait', dir=0, speed=2.0),
    # ---- idles for people at ease
    dict(name='wait', src=(C, '137_28-normal-wait', 1), kind='loop_time', t=(0.0, 20.0), lmin=3.0, lmax=7.0),
    dict(name='shift', src=(C, '139_02-shifting-weight', 1), kind='loop_time', t=(0.0, 20.0), lmin=3.0, lmax=7.0),
    dict(name='talk', src=(U1, 'Idle_Talking_Loop', 1), kind='shot', loop=True),
    dict(name='phone', src=(U2, 'Idle_TalkingPhone_Loop', 1), kind='shot', loop=True),
    dict(name='foldArms', src=(U2, 'Idle_FoldArms_Loop', 1), kind='shot', loop=True),
    dict(name='sit', src=(U1, 'Sitting_Idle_Loop', 1), kind='shot', loop=True, ground='none'),
    dict(name='drive', src=(U1, 'Driving_Loop', 1), kind='shot', loop=True, ground='none'),
    dict(name='swim', src=(U1, 'Swim_Fwd_Loop', 1), kind='shot', loop=True, ground='none'),
    dict(name='swimIdle', src=(U1, 'Swim_Idle_Loop', 1), kind='shot', loop=True, ground='none'),
    # ---- weapon reference poses (the arms are then put on the weapon by IK)
    dict(name='rifleAim', src=(C, '79_96-shooting-a-gun', 1), kind='shot', t=(4.0, 6.0), pose=0.5),
    dict(name='pistolAim', src=(U1, 'Pistol_Aim_Neutral', 1), kind='shot', pose=0.5),
    dict(name='guard', src=(C, '143_23-punching', 1), kind='shot', t=(0.1, 0.3), pose=0.5),
    # ---- fighting: an orthodox 1-2-3-6 (jab left, cross right, hook left, uppercut right) from a high guard
    dict(name='jab', src=(C, '143_23-punching', 1), kind='shot', t=(0.2, 0.85), inplace='back', hit=('hand_l', 'upperarm_l')),
    dict(name='cross', src=(C, '143_23-punching', 1), kind='shot', t=(0.85, 1.5), inplace='back', hit=('hand_r', 'upperarm_r')),
    dict(name='hook', src=(C, '14_01-boxing', 1), kind='shot', t=(6.35, 7.15), inplace='back', mirror=True, hit=('hand_l', 'upperarm_l')),
    dict(name='hookR', src=(C, '14_01-boxing', 1), kind='shot', t=(6.35, 7.15), inplace='back', hit=('hand_r', 'upperarm_r')),
    dict(name='uppercut', src=(C, '79_08-boxing', 1), kind='shot', t=(4.7, 5.65), inplace='back', hit=('hand_r', 'upperarm_r')),
    dict(name='kick', src=(C, '135_04-front-kick', 1), kind='shot', t=(2.6, 3.9), inplace='back', hit=('foot_r', 'thigh_r')),
    # ---- weapons: a real baseball swing (both hands, the whole body, facing forward as the bat meets the ball) for the
    # long ones, and an overhead two-handed chop at a log for the short ones
    dict(name='bigSwing', src=(C, '124_07-baseball-swing', 1), kind='shot', t=(2.3, 3.45), face=0.53, inplace='back'),
    dict(name='chop', src=(C, '79_01-chopping-wood', 1), kind='shot', t=(1.3, 2.6), inplace='back'),
    dict(name='throw', src=(U2, 'OverhandThrow', 1), kind='shot'),
    # ---- moving
    dict(name='jumpStart', src=(U1, 'Jump_Start', 1), kind='shot', t=(0.15, 1.33), ground='none'),
    dict(name='jumpLoop', src=(U1, 'Jump_Loop', 1), kind='shot', loop=True, ground='none'),
    dict(name='land', src=(U1, 'Jump_Land', 1), kind='shot'),
    dict(name='hardLand', src=(U2, 'NinjaJump_Land', 1), kind='shot', t=(0.12, 1.27)),
    dict(name='roll', src=(U1, 'Roll', 1), kind='shot', t=(0.0, 1.2), ground='none'),
    dict(name='dodge', src=(C, '83_01-large-sidestep-to-right', 1), kind='shot', t=(2.0, 3.6), inplace='back'),
    dict(name='dodgeL', src=(C, '83_01-large-sidestep-to-right', 1), kind='shot', t=(2.0, 3.6), inplace='back', mirror=True),
    dict(name='climb', src=(U2, 'ClimbUp_1m_RM', 1), kind='shot', inplace='xyz', ground='none'),
    dict(name='vault', src=(C, '127_25-run-jump-over', 1), kind='shot', t=(0.35, 1.5), inplace='xyz', ground='none'),
    dict(name='brake', src=(C, '127_05-run-to-quick-stop', 1), kind='shot', t=(1.5, 2.6), inplace='back'),
    dict(name='stumble', src=(C, '22_12-a-stumbles-into-b-2-subjects-subject-a', 1), kind='shot', t=(0.0, 1.2), inplace='back'),
    dict(name='pickup', src=(U2, 'Farm_Harvest', 1), kind='shot', t=(0.1, 2.25), inplace='back', ground='body'),
    # ---- hit, down and up
    dict(name='hitChest', src=(U1, 'Hit_Chest', 1), kind='shot'),
    dict(name='hitHead', src=(U1, 'Hit_Head', 1), kind='shot'),
    dict(name='stagger', src=(U2, 'Idle_Shield_Break', 1), kind='shot', inplace='back'),
    dict(name='getUpF', src=(C, '139_16-get-up-from-ground', 1), kind='shot', t=(1.4, 4.2), inplace='end', ground='body'),
    dict(name='getUpB', src=(U2, 'LayToIdle', 1), kind='shot', inplace='end', ground='body'),
    dict(name='deathBack', src=(U1, 'Death01', 1), kind='shot', inplace='keep', head=1),
    dict(name='deathFront', kind='splice', a=dict(src=(C, '90_16-fall-on-face', 1), kind='shot', t=(2.0, 2.62), inplace='keep'),
         b=dict(src=(C, '139_16-get-up-from-ground', 1), kind='shot', t=(0.4, 0.5)), blend=0.5, hold=0.5),
    dict(name='deathRun', kind='splice', a=dict(src=(C, '22_12-a-stumbles-into-b-2-subjects-subject-a', 1), kind='shot', t=(0.0, 0.45), inplace='keep'),
         b=dict(src=(C, '139_16-get-up-from-ground', 1), kind='shot', t=(0.4, 0.5)), blend=0.42, hold=0.5),
    dict(name='deathSlip', src=(C, '90_18-rugpullfall', 1), kind='shot', t=(0.6, 3.2), inplace='keep', head=1),
    dict(name='deathLeft', src=(U1, 'Death01', 1), kind='shot', inplace='keep', twist=-70, head=1),
    dict(name='deathRight', src=(U1, 'Death01', 1), kind='shot', inplace='keep', twist=70, head=1),
]
# no motion-capture source has a two-person takedown: these two are carried over unchanged from the library in
# ../../assets (they came from the game's previous library; see CREDITS.md)
KEEP = ['takedown', 'takedownVictim']
if __name__ == '__main__':
    if len(sys.argv) != 2: sys.exit(__doc__)
    out = sys.argv[1]; done = {}
    for c in LIB:
        f = {'gait': build.gait, 'loop_time': build.loop_time, 'shot': build.shot, 'splice': build.splice}[c['kind']]
        done[c['name']] = f(c)
    lib = os.path.join(HERE, '..', '..', 'assets')
    done.update(build.read(os.path.join(lib, 'anim.json'), os.path.join(lib, 'anim.bin'), KEEP))
    os.makedirs(out, exist_ok=True)
    build.write(done, os.path.join(out, 'anim.bin'), os.path.join(out, 'anim.json'))
