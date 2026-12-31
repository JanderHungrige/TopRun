import { BUILDINGS, type BuildingKind } from '../../data/rts/match-kinds';
import { worldToScreen, type Camera } from '../../game/rts/view';

// The ghosts of buildings being placed (doc 127): green where one may stand, red where not.

export function drawGhosts(ctx: CanvasRenderingContext2D, cam: Camera, ghosts: readonly { kind: BuildingKind; cx: number; cy: number; ok: boolean }[]): void {
  for (const gh of ghosts) {
    const size = BUILDINGS[gh.kind].size;
    const a = worldToScreen(cam, gh.cx, gh.cy);
    const b = worldToScreen(cam, gh.cx + size, gh.cy + size);
    ctx.fillStyle = gh.ok ? 'rgba(90,255,120,0.28)' : 'rgba(255,80,80,0.32)';
    ctx.fillRect(a.x, a.y, b.x - a.x, b.y - a.y);
    ctx.strokeStyle = gh.ok ? '#6fff8a' : '#ff5a5a';
    ctx.lineWidth = 2;
    ctx.strokeRect(a.x, a.y, b.x - a.x, b.y - a.y);
  }
}
