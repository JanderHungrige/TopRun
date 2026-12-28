import { describe, expect, it } from 'vitest';
import { inMinimap, MINIMAP, minimapToWorld, viewOf, worldToMinimap } from '../../src/game/rts/minimap';

// The minimap's geometry (doc 142).

describe('Minimap geometry (doc 142)', () => {
  it('its corners are the map’s corners and back', () => {
    expect(minimapToWorld({ x: MINIMAP.x, y: MINIMAP.y }, 64)).toEqual({ x: 0, y: 0 });
    expect(minimapToWorld({ x: MINIMAP.x + MINIMAP.w, y: MINIMAP.y + MINIMAP.h }, 64)).toEqual({ x: 64, y: 64 });
    const p = worldToMinimap(16, 48, 64);
    expect(minimapToWorld(p, 64)).toEqual({ x: 16, y: 48 });
    expect(inMinimap(p)).toBe(true);
    expect(inMinimap({ x: 100, y: 100 })).toBe(false);
  });

  it('the view is centred on the camera and shrinks as it zooms in', () => {
    const v1 = viewOf({ x: 30, y: 30, zoom: 1 });
    const v2 = viewOf({ x: 30, y: 30, zoom: 2 });
    expect((v1.x0 + v1.x1) / 2).toBeCloseTo(30);
    expect((v1.y0 + v1.y1) / 2).toBeCloseTo(30);
    expect(v2.x1 - v2.x0).toBeCloseTo((v1.x1 - v1.x0) / 2);
  });
});
