"""Fence, wall and sandbag lines (docs 149, 180; sandbags in four variants): one items sheet per kind with the post, the four arms and their damaged
twins. No shadow catcher: the game draws the shadow of a whole line as one path (doc 145)."""
from kit import pieces as L

SET = 'army'
SHEETS = [L.line_sheet('fence'), L.line_sheet('wall'), L.line_sheet('sandbags', variants=4)]
