"""Fence, wall and sandbag lines (docs 149, 180, 238): one items sheet per kind with the post, the four arms, the six ways a
line runs through a cell, and their damaged twins, in several looks. No shadow catcher: the game draws the shadow of a
whole line as one path (doc 145)."""
from kit import pieces as L

SET = 'army'
SHEETS = [L.line_sheet('fence', variants=3), L.line_sheet('wall', variants=3), L.line_sheet('sandbags', variants=4)]
