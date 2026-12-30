import { describe, expect, it } from 'vitest';
import { angleDiff, angleOf, dirIndex, turnToward } from '../../src/game/rts/facing';
import { CELL_PX, clampCamera, DEPTH, OVER_EDGE, panBy, screenToWorld, worldToScreen, zoomAt, ZOOM_MAX, ZOOM_MIN } from '../../src/game/rts/view';

// The angled view and unit headings of the strategy campaign (doc 122).

const cam = { x: 16, y: 16, zoom: 1 };

describe('RTS view (doc 122)', () => {
  it('puts the camera point in the middle of the screen, a cell 64 px wide and 64 × sin 40° deep', () => {
    expect(worldToScreen(cam, 16, 16)).toEqual({ x: 640, y: 360 });
    const p = worldToScreen(cam, 17, 17);
    expect(p.x).toBeCloseTo(704);
    expect(p.y).toBeCloseTo(360 + 64 * DEPTH);
    expect(DEPTH).toBeCloseTo(Math.sin((40 * Math.PI) / 180));
  });

  it('maps screen points back to the world at any zoom', () => {
    for (const zoom of [0.5, 1, 1.7]) {
      const c = { x: 7.25, y: 20.5, zoom };
      const s = worldToScreen(c, 3.3, 11.9);
      const w = screenToWorld(c, s.x, s.y);
      expect(w.x).toBeCloseTo(3.3);
      expect(w.y).toBeCloseTo(11.9);
    }
  });

  it('zooms about the fingers: the world point under them stays put, within 0.5 … 2', () => {
    const under = screenToWorld(cam, 300, 200);
    const z = zoomAt(cam, 1.6, 300, 200);
    expect(z.zoom).toBeCloseTo(1.6);
    const after = screenToWorld(z, 300, 200);
    expect(after.x).toBeCloseTo(under.x);
    expect(after.y).toBeCloseTo(under.y);
    expect(zoomAt(cam, 10, 0, 0).zoom).toBe(ZOOM_MAX);
    expect(zoomAt(cam, 0.01, 0, 0).zoom).toBe(ZOOM_MIN);
  });

  it('pans so the ground follows the finger, and keeps the view over the map', () => {
    const moved = panBy(cam, 64, 64 * DEPTH);
    expect(moved.x).toBeCloseTo(15);
    expect(moved.y).toBeCloseTo(15);
    const [hw, hh] = [640 / (CELL_PX * ZOOM_MAX), 360 / (CELL_PX * DEPTH * ZOOM_MAX)];
    expect(clampCamera({ x: -5, y: 40, zoom: 3 }, 32)).toEqual({ x: hw, y: 32 - hh, zoom: ZOOM_MAX });
  });
});

describe('RTS view over the edge (doc 254)', () => {
  it('goes a set way over the edge and no farther, and keeps a map smaller than the view in the middle', () => {
    const c = clampCamera({ x: -50, y: 500, zoom: 1 }, 64, OVER_EDGE);
    expect(screenToWorld(c, 0, 0).x).toBeCloseTo(-OVER_EDGE);
    expect(screenToWorld(c, 0, 720).y).toBeCloseTo(64 + OVER_EDGE);
    expect(clampCamera({ x: 3, y: 60, zoom: ZOOM_MIN }, 20, OVER_EDGE)).toMatchObject({ x: 10, y: 10 });
  });
});

describe('RTS headings (doc 122)', () => {
  it('measures headings clockwise from north', () => {
    expect(angleOf(0, -1)).toBeCloseTo(0);
    expect(angleOf(1, 0)).toBeCloseTo(Math.PI / 2);
    expect(angleOf(0, 1)).toBeCloseTo(Math.PI);
    expect(angleOf(-1, 0)).toBeCloseTo((3 * Math.PI) / 2);
  });

  it('picks the nearest of 16 frames, wrapping past north', () => {
    expect(dirIndex(0, 16)).toBe(0);
    expect(dirIndex(Math.PI / 2, 16)).toBe(4);
    expect(dirIndex(Math.PI, 16)).toBe(8);
    expect(dirIndex(-0.05, 16)).toBe(0);
    expect(dirIndex((2 * Math.PI * 15.6) / 16, 16)).toBe(0);
    expect(dirIndex((2 * Math.PI * 2.4) / 16, 16)).toBe(2);
  });

  it('turns the short way, never past the target', () => {
    expect(angleDiff(0.1, 2 * Math.PI - 0.1)).toBeCloseTo(-0.2);
    expect(turnToward(0.1, 2 * Math.PI - 0.1, 0.05)).toBeCloseTo(0.05);
    expect(turnToward(1, 1.02, 0.5)).toBeCloseTo(1.02);
  });
});
