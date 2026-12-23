"""Agent 00X animation library: every clip, where it comes from and how it is cut.
    ANIM_WORK=~/animwork python3 -I -B library.py <out_dir> [clip ...]      (see README.md)
writes <out_dir>/anim.bin + anim.json; copy them to ../../assets/ and bump ANIM_VERSION in js/chars.js."""
import os, sys
from multiprocessing import Pool
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import build, pair
RB, C, ST, U1, U2 = 'rb', 'cmu', 'style', 'ual1', 'ual2'
HAND = {'fingers': (RB, 'm_run_neutral_01')}                       # the half-closed hands of a runner, for captures without fingers
LOW = {'lean': 30, 'face': 0, 'steady': 0.5}; AIM = {'lean': 9, 'face': 0, 'steady': 0.6}
LIB = [
    # ---- on foot, at ease (loops start on the left foot's strike; stride, speed and contacts are measured)
    dict(name='idle', src=(RB, 'm_idle_neutral_02', 1), kind='whole'),
    dict(name='walk', src=(RB, 'm_walk_neutral', 1), kind='gait', dir=0),
    dict(name='jog', src=(C, '09_02-run', 1), kind='gait', dir=0, speed=3.9, edit=HAND),
    dict(name='sprint', src=(RB, 'm_run_fast_02', 1), kind='gait', dir=0),
    dict(name='walkB', src=(C, '143_39-walk-backwards', 1), kind='gait', dir=180, speed=1.3, edit={'face': 0, 'steady': 0.5}),
    dict(name='walkF', src=(RB, 'f_walk_neutral_02', 1), kind='gait', dir=0),
    dict(name='runF', src=(RB, 'f_run_neutral', 1), kind='gait', dir=0),
    dict(name='brake', src=(RB, 'm_run_stop', 1), kind='shot', t=(0.05, 0.95), inplace='back'),
    # ---- weapon up: knees bent, the body quiet over them
    dict(name='aimIdle', src=(ST, 'Swat_ID', 1), kind='loop_time', t=(1.0, 30.0), lmin=3.0, lmax=5.0, fps=15, edit=AIM),
    dict(name='aimF', src=(ST, 'Swat_FW', 1), kind='gait', dir=0, speed=1.2, edit=AIM),
    dict(name='aimRun', src=(RB, 'm_run_slow_01', 1), kind='gait', dir=0),
    dict(name='aimB', src=(ST, 'Swat_BW', 1), kind='gait', dir=180, speed=1.0, edit=AIM),
    dict(name='aimBr', src=(C, '143_39-walk-backwards', 1), kind='gait', dir=180, speed=1.3, edit=dict(AIM, sink=0.05)),
    dict(name='aimL', src=(ST, 'Swat_SW', 1), kind='gait', dir=90, speed=0.9, alignMax=40, edit=AIM),
    dict(name='aimR', src=(ST, 'Swat_SW', 1), kind='gait', dir=-90, speed=0.9, alignMax=40, edit=AIM),
    dict(name='aimLr', src=(ST, 'Neutral_SR', 1), kind='gait', dir=90, speed=1.7, alignMax=40, edit=dict(AIM, sink=0.05)),
    dict(name='aimRr', src=(ST, 'Neutral_SR', 1), kind='gait', dir=-90, speed=1.7, alignMax=40, edit=dict(AIM, sink=0.05)),
    # ---- crouched
    dict(name='crouch', src=(C, '77_03-ready-stance', 1), kind='loop_time', t=(4.0, 15.5), lmin=3.0, lmax=6.0, fps=15, edit=dict(LOW, sink=0.13)),
    dict(name='crouchF', src=(C, '136_09-walk-crouched', 1), kind='gait', dir=0, speed=1.15, edit=dict(LOW, sink=0.03)),
    dict(name='crouchRun', src=(C, '77_10-careful-run', 1), kind='gait', dir=0, speed=2.0, edit=dict(LOW, sink=0.06, **HAND)),
    dict(name='crouchB', src=(C, '136_11-walk-backwards-crouched', 1), kind='gait', dir=180, speed=0.9, edit=dict(LOW, sink=0.05)),
    dict(name='crouchL', src=(C, '139_14-sneak-sideways', 1), kind='gait', dir=90, speed=1.45, alignMax=40, edit=dict(LOW, sink=0.06)),
    dict(name='crouchR', src=(C, '139_14-sneak-sideways', 1), kind='gait', dir=-90, speed=1.45, alignMax=40, edit=dict(LOW, sink=0.06)),
    dict(name='hide', src=(RB, 'm_crouch_idle', 1), kind='whole'),
    # ---- small habits, played once out of the standing idle and back into it
    dict(name='look', src=(RB, 'm_idle_look_around_01', 1), kind='whole', loop=False),
    dict(name='brush1', src=(RB, 'm_idle_dust_01', 1), kind='whole', loop=False),
    dict(name='brush2', src=(RB, 'm_idle_dust_02', 1), kind='whole', loop=False),
    dict(name='neck', src=(RB, 'm_idle_roll_head_01', 1), kind='whole', loop=False),
    # ---- people about town: men, then women
    dict(name='wait', src=(RB, 'm_idle_waiting_01', 1), kind='loop_time', t=(0, 47), lmin=8, lmax=11, fps=12),
    dict(name='scuff', src=(RB, 'm_idle_neutral_08', 1), kind='loop_time', t=(0, 51), lmin=8, lmax=11, fps=12),
    dict(name='talk', src=(RB, 'm_gestic_talk_neutral_01', 1), kind='loop_time', t=(0, 35), lmin=8, lmax=11, fps=12),
    dict(name='talk2', src=(RB, 'm_gestic_talk_relaxed_01', 1), kind='loop_time', t=(0, 32), lmin=8, lmax=11, fps=12),
    dict(name='listen', src=(RB, 'm_gestic_listen_neutral_01', 1), kind='loop_time', t=(0, 32), lmin=6, lmax=9, fps=12),
    dict(name='phone', src=(RB, 'm_cell_phone_talk_01', 1), kind='loop_time', t=(5, 27), lmin=6, lmax=9, fps=12),
    dict(name='text', src=(RB, 'm_cell_phone_textmessage', 1), kind='loop_time', t=(6, 29), lmin=6, lmax=9, fps=12),
    dict(name='idleF', src=(RB, 'f_idle_neutral_02', 1), kind='whole'),
    dict(name='waitF', src=(RB, 'f_idle_waiting_01', 1), kind='loop_time', t=(0, 47), lmin=8, lmax=11, fps=12),
    dict(name='talkF', src=(RB, 'f_gestic_talk_neutral_01', 1), kind='loop_time', t=(0, 27), lmin=8, lmax=11, fps=12),
    dict(name='talkF2', src=(RB, 'f_gestic_talk_relaxed_01', 1), kind='loop_time', t=(0, 27), lmin=8, lmax=11, fps=12),
    dict(name='textF', src=(RB, 'f_cell_phone_textmessage', 1), kind='loop_time', t=(4, 17), lmin=5, lmax=9, fps=12),
    dict(name='cower', src=(C, '77_09-duck-to-avoid-flying-object', 1), kind='loop_time', t=(10.7, 13.3), lmin=1.6, lmax=2.6, fps=15),
    dict(name='sit', src=(RB, 'm_sit_chair_idle_neutral_01', 1), kind='loop_time', t=(0, 36), lmin=5, lmax=8, fps=12),
    dict(name='drive', src=(U1, 'Driving_Loop', 1), kind='shot', loop=True, ground='none', fps=15),
    dict(name='swim', src=(U1, 'Swim_Fwd_Loop', 1), kind='shot', loop=True, ground='none'),
    dict(name='swimIdle', src=(U1, 'Swim_Idle_Loop', 1), kind='shot', loop=True, ground='none', fps=15),
    # ---- weapon reference poses (the arms are then put on the weapon by IK)
    dict(name='rifleAim', src=(C, '79_96-shooting-a-gun', 1), kind='shot', t=(4.0, 6.0), pose=0.5),
    dict(name='pistolAim', src=(U1, 'Pistol_Aim_Neutral', 1), kind='shot', pose=0.5),
    dict(name='guard', src=(U1, 'Punch_Jab', 1), kind='shot', t=(0, 0.1), pose=0.0, edit={'hips': 16}),
    # ---- fighting: straight punches out of the guard, then two hooks, an uppercut and a wound-up swing from one boxer's rounds
    dict(name='jab', src=(U1, 'Punch_Jab', 1), kind='shot', hit=('hand_l', 'upperarm_l'), edit={'hips': 16}),
    dict(name='cross', src=(U1, 'Punch_Cross', 1), kind='shot', hit=('hand_r', 'upperarm_r'), edit={'hips': 16}),
    dict(name='hook', src=(C, '14_01-boxing', 1), kind='shot', t=(24.0, 24.85), inplace='back', hit=('hand_l', 'pelvis'), edit=HAND),
    dict(name='hookR', src=(C, '14_01-boxing', 1), kind='shot', t=(42.75, 43.6), inplace='back', hit=('hand_r', 'pelvis'), edit=HAND),
    dict(name='uppercut', src=(C, '14_01-boxing', 1), kind='shot', t=(23.35, 24.1), inplace='back', hit=0.43, edit=HAND),
    dict(name='kick', src=(C, '135_04-front-kick', 1), kind='shot', t=(2.6, 3.9), inplace='back', hit=('foot_r', 'pelvis')),
    # ---- weapons in the hand: a swing from the hip up across the head, an overhead chop, and a baseball swing for a bat, a
    # bar or a golf club
    dict(name='slash', src=(C, '14_01-boxing', 1), kind='shot', t=(6.35, 7.15), inplace='back', hit=('hand_r', 'pelvis'), edit=HAND),
    dict(name='chop', src=(C, '80_71-chopping-wood', 1), kind='shot', t=(1.62, 2.3), inplace='back', hit=0.33, edit=dict(HAND, sink=0.05)),
    dict(name='bigSwing', src=(C, '124_07-baseball-swing', 1), kind='shot', t=(2.3, 3.45), face=0.53, inplace='back', hit=0.575),
    dict(name='throw', src=(C, '143_20-catch-and-throw', 1), kind='shot', t=(3.6, 4.6), inplace='back', hit=('hand_l', 'pelvis'), edit=HAND),
    # ---- moving. The two jumps are cut from the last foot leaving the ground to the first one touching it again; the
    # game carries the body, so its own height is taken out
    dict(name='leap', src=(C, '49_04-run-leap', 1), kind='shot', t=(1.25, 1.85), inplace='xyz', ground='none', edit=HAND),
    dict(name='hop', src=(C, '16_03-high-jump', 1), kind='shot', t=(1.53, 2.07), inplace='xyz', ground='none', edit=HAND),
    dict(name='land', src=(U1, 'Jump_Land', 1), kind='shot'),
    dict(name='hardLand', src=(U2, 'NinjaJump_Land', 1), kind='shot', t=(0.12, 1.27)),
    dict(name='roll', src=(U1, 'Roll', 1), kind='shot', t=(0.0, 1.2), ground='none'),
    dict(name='dodge', src=(C, '83_01-large-sidestep-to-right', 1), kind='shot', t=(2.3, 3.5), inplace='back', edit=dict(HAND, face=0)),
    dict(name='dodgeL', src=(C, '83_01-large-sidestep-to-right', 1), kind='shot', t=(2.3, 3.5), inplace='back', mirror=True, edit=dict(HAND, face=0)),
    dict(name='climb', src=(U2, 'ClimbUp_1m_RM', 1), kind='shot', inplace='xyz', ground='none'),
    dict(name='vault', src=(C, '127_25-run-jump-over', 1), kind='shot', t=(0.35, 1.5), inplace='xyz', ground='none', edit=HAND),
    dict(name='stumble', src=(C, '22_12-a-stumbles-into-b-2-subjects-subject-a', 1), kind='shot', t=(0.0, 1.2), inplace='back', edit=HAND),
    dict(name='pickup', src=(U2, 'Farm_Harvest', 1), kind='shot', t=(0.1, 2.25), inplace='back', ground='body'),
    # ---- hit, down and up. The falls forward and onto the side are captures of getting up, run backwards and hurried
    # as a falling body hurries
    dict(name='hitChest', src=(U1, 'Hit_Chest', 1), kind='shot'),
    dict(name='hitHead', src=(U1, 'Hit_Head', 1), kind='shot'),
    dict(name='stagger', src=(U2, 'Idle_Shield_Break', 1), kind='shot', t=(0, 0.62), inplace='back'),
    dict(name='getUpF', src=(C, '139_16-get-up-from-ground', 1), kind='shot', t=(1.4, 4.2), inplace='end', ground='body', lie=1),
    dict(name='getUpB', src=(U2, 'LayToIdle', 1), kind='shot', inplace='end', ground='body', lie=1),
    dict(name='deathBack', src=(U1, 'Death01', 1), kind='shot', inplace='keep', head=1),
    dict(name='deathFront', src=(C, '139_16-get-up-from-ground', 1), kind='shot', retime=[(0, 3.75), (0.22, 3.3), (0.48, 2.7), (0.72, 1.95), (0.92, 1.3), (1.12, 0.75), (1.4, 0.42)], inplace='keep', ground='body', head=1),
    dict(name='deathSide', src=(C, '139_18-get-up-from-ground-laying-on-back', 1), kind='shot', retime=[(0, 5.0), (0.25, 4.3), (0.5, 3.45), (0.75, 2.4), (1.0, 1.3), (1.25, 0.6), (1.5, 0.25)], inplace='keep', ground='body', head=1),
    dict(name='deathBlast', src=(U2, 'Hit_Knockback', 1), kind='shot', inplace='keep', ground='body', head=1),
    # ---- the takedown from behind, for two (pair.py)
    dict(name='takedown', kind='pair'),
    dict(name='takedownVictim', kind='pair'),
]
def both(c): return pair.build({n: build.shot(next(k for k in LIB if k['name'] == n)) for n in ('stagger', 'getUpB', 'guard')})[c['name']]
def bake(c):
    r = {'gait': build.gait, 'loop_time': build.loop_time, 'shot': build.shot, 'whole': build.whole, 'pair': both}[c['kind']](c)
    r['tol'] = 2e-3 if c['kind'] in ('whole', 'loop_time') else 5e-4; return r
if __name__ == '__main__':
    if len(sys.argv) < 2: sys.exit(__doc__)
    out = sys.argv[1]; only = sys.argv[2:]; want = [c for c in LIB if not only or c['name'] in only]
    with Pool() as pool: done = dict(zip([c['name'] for c in want], pool.map(bake, want, chunksize=1)))
    os.makedirs(out, exist_ok=True)
    build.write(done, os.path.join(out, 'anim.bin'), os.path.join(out, 'anim.json'))
