import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { LOOK_TEST_SHEETS, lookTestImage, lookTestManifest, lookTestSet } from '../../src/data/rts/look-test-art';
import { frameIndex, parseSheet, poseFrame, sheetScale } from '../../src/render/rts/sheet';

// The Blender sprite sheets of the look test (docs 121, 145): manifests that match their atlases, one frame per
// direction, anchors inside the frames; and the manifest parser, posed sheets included. The size of all the sets is
// checked in rts-art-sets.test.ts.

const dirOf = (id: string): string => `src/assets/rts/${lookTestSet(id)}`;
const PROPS = ['rock_a', 'rock_b', 'rock_c', 'crates', 'drums', 'sandbags', 'wreck', 'fence', 'mast'];

/** Width and height from a WebP file's header (VP8, VP8L or VP8X). */
function webpSize(file: string): [number, number] {
  const b = readFileSync(file);
  expect(b.toString('ascii', 0, 4)).toBe('RIFF');
  expect(b.toString('ascii', 8, 12)).toBe('WEBP');
  const kind = b.toString('ascii', 12, 16);
  if (kind === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
  if (kind === 'VP8L') {
    const bits = b.readUInt32LE(21);
    return [1 + (bits & 0x3fff), 1 + ((bits >> 14) & 0x3fff)];
  }
  return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
}

describe('RTS sprite sheets (doc 121)', () => {
  it('has every sheet of the look test, each matching its atlas', () => {
    for (const id of LOOK_TEST_SHEETS) {
      const m = lookTestManifest(id);
      const file = join(dirOf(id), m.image);
      expect(existsSync(file), file).toBe(true);
      expect(webpSize(file), id).toEqual([m.width, m.height]);
      if (m.mask !== undefined) expect(webpSize(join(dirOf(id), m.mask)), `${id} mask`).toEqual([m.width, m.height]);
      expect(() => lookTestImage(id, m.image), id).not.toThrow();
      if (m.mask !== undefined) expect(() => lookTestImage(id, m.mask ?? ''), `${id} mask`).not.toThrow();
    }
  });

  it('gives every tank sheet its camo mask, in all five wear levels', () => {
    for (const w of [0, 1, 2, 3, 4] as const) {
      for (const part of ['hull', 'turret'] as const) {
        const m = lookTestManifest(`tank_${part}_w${w}`);
        expect(m.mask, `${part} ${w}`).toBe(`tank_${part}_w${w}.mask.webp`);
      }
    }
    expect(lookTestManifest('hq').mask).toBeUndefined();
  });

  it('turns the tank through 16 directions, hull and turret alike, with the turret pivot above the ground point', () => {
    const hull = lookTestManifest('tank_hull_w2');
    const turret = lookTestManifest('tank_turret_w2');
    expect([hull.dirs, hull.frames.length, turret.dirs, turret.frames.length]).toEqual([16, 16, 16, 16]);
    expect(turret.pivotDy).toBeLessThan(0);
    for (const m of [hull, turret]) {
      const [first] = m.frames;
      for (const f of m.frames) expect([f.w, f.h, f.ax, f.ay]).toEqual([first?.w, first?.h, first?.ax, first?.ay]);
    }
  });

  it('keeps every anchor inside or just below its frame', () => {
    for (const id of LOOK_TEST_SHEETS) {
      for (const f of lookTestManifest(id).frames) {
        expect(f.ax, id).toBeGreaterThanOrEqual(0);
        expect(f.ax, id).toBeLessThanOrEqual(f.w);
        expect(f.ay, id).toBeGreaterThanOrEqual(0);
        expect(f.ay, id).toBeLessThanOrEqual(f.h + 1);
      }
    }
  });

  it('names every prop, and draws sprites at 64 px a cell at zoom 1', () => {
    const props = lookTestManifest('props');
    expect(PROPS.map((n) => frameIndex(props, n) >= 0)).toEqual(PROPS.map(() => true));
    expect(frameIndex(props, 'nope')).toBe(-1);
    expect(sheetScale(props, 1) * props.pxPerCell).toBe(64);
    const ground = lookTestManifest('ground_desert');
    expect(ground.cells).toBe(32);
    expect(ground.width).toBe(32 * ground.pxPerCell);
  });

  it('refuses a broken manifest', () => {
    const good = { image: 'a.webp', width: 10, height: 10, dirs: 1, pxPerCell: 128, frames: [{ x: 0, y: 0, w: 4, h: 4, ax: 2, ay: 4 }] };
    expect(parseSheet(good).frames).toHaveLength(1);
    expect(() => parseSheet({ ...good, image: 'a.png' })).toThrow();
    expect(() => parseSheet({ ...good, frames: [] })).toThrow();
    expect(() => parseSheet({ ...good, frames: [{ x: 8, y: 0, w: 4, h: 4, ax: 0, ay: 0 }] })).toThrow();
    expect(() => parseSheet({ ...good, dirs: 16 })).toThrow();
    expect(() => parseSheet({ ...good, anchorCell: [1] })).toThrow();
    expect(() => parseSheet({ ...good, mask: 'a.png' })).toThrow();
    expect(parseSheet({ ...good, mask: 'a.mask.webp' }).mask).toBe('a.mask.webp');
    expect(() => parseSheet({ ...good, shadow: 'a.webp' })).toThrow(); // doc 151: the shadow pass has its own name
    expect(() => parseSheet({ ...good, shadow: 7 })).toThrow();
    expect(parseSheet({ ...good, shadow: 'a.shadow.webp' }).shadow).toBe('a.shadow.webp');
    expect(parseSheet(good).shadow).toBeUndefined();
    expect(() => parseSheet(null)).toThrow();
  });

  it('reads a posed sheet: dirs × poses frames, pose-major, unknown poses falling back to the first', () => {
    const f = { x: 0, y: 0, w: 4, h: 4, ax: 2, ay: 4 };
    const posed = { image: 'a.webp', width: 10, height: 10, dirs: 4, pxPerCell: 128, poses: ['stand', 'walk0'], frames: Array(8).fill(f) };
    const m = parseSheet(posed);
    expect(m.poses).toEqual(['stand', 'walk0']);
    expect([poseFrame(m, 'stand', 0), poseFrame(m, 'walk0', 3), poseFrame(m, 'act1', 2), poseFrame(m, 'walk0', -1)]).toEqual([0, 7, 2, 7]);
    expect(() => parseSheet({ ...posed, frames: Array(4).fill(f) })).toThrow();
    expect(() => parseSheet({ ...posed, poses: [] })).toThrow();
    expect(() => parseSheet({ ...posed, poses: ['stand', 3] })).toThrow();
    const plain = parseSheet({ ...posed, poses: undefined, frames: Array(4).fill(f) });
    expect([plain.poses, poseFrame(plain, 'walk0', 5)]).toEqual([undefined, 1]);
  });
});
