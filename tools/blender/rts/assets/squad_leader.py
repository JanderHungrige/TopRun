"""The squad leader (doc 152): a rifleman with a long radio whip and a small pale-blue pennant at its tip, so a squad
reads as one even when small. Same poses as the rifleman (16 directions × 8), camo-tinted armour and cloth; the
pennant is a marking and is not tinted."""
from assets import rifleman as R
from kit import figure as F
from kit import gear as G
from kit import gear_detail as GD
from kit import materials as M
from kit import shapes as S

SET = 'army'
POSES = R.POSES
pose = R.pose


def _pennant(j, mat):
    chest = j['chest']
    S.cyl('leader_whip', 0.008, 1.4, (0.12, -0.3, 1.0), mat['metal'], chest, verts=5, bevel=0.0)
    flag = M.plain('pennant', (0.28, 0.55, 0.9), rough=0.7, noise=0.1)
    S.box('pennant', (0.014, 0.3, 0.17), (0.12, -0.15, 1.6), flag, chest, bevel=0.0)


def build():
    j, mat = F.build('squad_leader')
    glint = M.light('scope_glint', (0.3, 1.0, 0.4), 4.0)
    G.carbine(j, mat, glint)
    G.small_pack(j, mat)
    GD.carbine(j, mat)
    GD.bedroll(j, mat)
    GD.map_case(j, mat)
    _pennant(j, mat)
    pose({'joints': j}, 'stand')
    return {'root': j['root'], 'joints': j}


SHEETS = [{'name': 'squad_leader', 'dirs': 16, 'poses': POSES, 'ortho': 2.0, 'target': (0.3, 0.12, 0.34),
           'mask': True, 'samples': 48, 'preview_angle': 35.0, 'px': 96}]
SHEETS.append(F.dug_sheet(SHEETS[0]))
