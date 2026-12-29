import { describe, it, expect } from 'vitest';
import { areaDef, areaIds, BASE_AREAS, baseAreas, baseLookOf } from '../../src/data/base-areas';
import {
  CARRIER_AREAS, CARRIER_LAYOUT, HANGAR_POST, HELI_LAYOUT, JUNGLE_LAYOUT, scaleAt, SEA_LAYOUT, SPACE_LAYOUT, STEPPE_LAYOUT,
} from '../../src/data/base-docks';
import { areaAt, areaRoute, arrivedAt, neighbour, walkerAt, walkerAtArea } from '../../src/game/base-hangar';
import { wallColumn } from '../../src/render/base/dock-wall';

// The home docks (doc 73): the base wears the look of the map the pilot came from; each look has its own geometry.

const inside = (r: { x: number; y: number; w: number; h: number }): boolean => r.x >= 0 && r.y >= 0 && r.x + r.w <= 1280 && r.y + r.h <= 720;

describe('Home docks (doc 73)', () => {
  it('shows the carrier lounge on maps 1–2, the helicopter base on map 3, the sea dock on map 4, the space dock on map 5 (doc 74), the jungle base on map 6, the steppe tent on map 7', () => {
    expect([1, 2, 3, 4, 5, 6, 7].map((c) => baseLookOf(c as 1 | 2 | 3 | 4 | 5 | 6 | 7))).toEqual(['carrier', 'carrier', 'heli', 'sea', 'space', 'jungle', 'steppe']);
    expect(baseAreas('carrier')).toBe(CARRIER_AREAS); // the lounge picture (doc 91); BASE_AREAS stays the code-drawn hangar's
  });

  it('places every area of the docks on the screen, and the pilot stands on the floor in front of it', () => {
    for (const look of ['carrier', 'heli', 'space', 'sea', 'jungle', 'steppe'] as const) {
      const areas = baseAreas(look);
      for (const id of areaIds(areas)) {
        const a = areaDef(areas, id);
        expect(inside(a.hot)).toBe(true);
        expect(a.standX).toBeGreaterThan(40);
        expect(a.standX).toBeLessThan(1240);
        expect(areaAt({ x: a.hot.x + a.hot.w / 2, y: a.hot.y + a.hot.h / 2 }, areas), `${look} ${id}`).not.toBeNull();
      }
    }
    for (const L of [CARRIER_LAYOUT, SPACE_LAYOUT, SEA_LAYOUT, JUNGLE_LAYOUT, STEPPE_LAYOUT]) for (const r of [L.board, L.slate, L.neon]) expect(inside(r)).toBe(true);
  });

  it('stands the command post on free floor in every look: its hotspot overlaps no other, the post inside it (doc 177)', () => {
    const over = (a: { x: number; y: number; w: number; h: number }, b: typeof a): boolean =>
      a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
    const looks = [
      [BASE_AREAS, HANGAR_POST], [baseAreas('carrier'), CARRIER_LAYOUT.post], [baseAreas('heli'), HELI_LAYOUT.post],
      [baseAreas('space'), SPACE_LAYOUT.post], [baseAreas('sea'), SEA_LAYOUT.post], [baseAreas('jungle'), JUNGLE_LAYOUT.post],
      [baseAreas('steppe'), STEPPE_LAYOUT.post],
    ] as const;
    for (const [areas, post] of looks) {
      const hot = areaDef(areas, 'command').hot;
      for (const id of areaIds(areas)) if (id !== 'command') expect(over(hot, areaDef(areas, id).hot), id).toBe(false);
      expect(post.x).toBeGreaterThan(hot.x);
      expect(post.x).toBeLessThan(hot.x + hot.w);
      expect(post.foot).toBeGreaterThan(hot.y);
      expect(post.foot).toBeLessThanOrEqual(hot.y + hot.h + 8);
      expect(areaAt({ x: post.x, y: post.foot - 40 }, areas)).toBe('command');
    }
    expect(areaRoute('command')).toEqual({ to: 'commandBase' });
  });

  it('gives the steppe tent the lab but no ground base (doc 111)', () => {
    const steppe = baseAreas('steppe');
    expect(areaIds(steppe)).toEqual(['command', 'fun', 'tv', 'locker', 'photos', 'jet', 'lab', 'ladder', 'chalk', 'exit']);
    expect(areaAt({ x: 600, y: 560 }, steppe)).toBe('exit'); // the map table
    expect(areaAt({ x: 1040, y: 300 }, steppe)).toBe('jet'); // the tank out through the flap
    expect(areaAt({ x: 667, y: 326 }, steppe)).toBe('lab'); // the container door with the violet window
    expect(areaAt({ x: 1150, y: 520 }, steppe)).toBe('tv');
  });

  it('gives only the jungle base the ground base, and the lab beside the steppe tent (docs 86, 95)', () => {
    expect(areaIds(baseAreas('jungle'))).toEqual(['command', 'fun', 'tv', 'locker', 'photos', 'jet', 'base', 'lab', 'ladder', 'chalk', 'exit']);
    for (const look of ['carrier', 'heli', 'space', 'sea'] as const) expect(areaIds(baseAreas(look))).toHaveLength(9);
    const jungle = baseAreas('jungle');
    expect(areaAt({ x: 950, y: 560 }, jungle)).toBe('exit'); // the map table
    expect(areaAt({ x: 720, y: 380 }, jungle)).toBe('base'); // the track to the ground base's buildings
    expect(areaAt({ x: 1000, y: 200 }, jungle)).toBe('jet'); // the giant mech's leg
    expect(areaAt({ x: 497, y: 400 }, jungle)).toBe('lab'); // the cabinet with the green window
  });

  it('leads to the map through the space lounge\'s holo table and the sea lounge\'s globe, the pilot to scale (docs 76, 93, 94)', () => {
    expect(SPACE_LAYOUT.globe).toBeNull();
    expect(SEA_LAYOUT.globe).toBeNull(); // the sea lounge's globe is in the picture (doc 93)
    const sea = baseAreas('sea');
    expect(areaAt({ x: 190, y: 480 }, sea)).toBe('exit'); // the antique globe
    expect(areaAt({ x: 220, y: 250 }, sea)).toBe('jet'); // the window with the submarine's bow
    const space = baseAreas('space');
    expect(areaAt({ x: 1050, y: 510 }, space)).toBe('exit'); // the holographic map table
    expect(areaAt({ x: 1080, y: 250 }, space)).toBe('jet'); // the window with the starfighter and the planet
    expect(SPACE_LAYOUT.front).toBe(true); // the pilot walks behind the map table (doc 92)
    for (const L of [CARRIER_LAYOUT, SPACE_LAYOUT, SEA_LAYOUT, JUNGLE_LAYOUT]) expect(L.pilot).toBeGreaterThan(0.7);
  });

  it('hit-tests, steps and arrives with the dock\'s own geometry', () => {
    const sea = baseAreas('sea');
    const tv = areaDef(sea, 'tv').hot;
    expect(areaAt({ x: tv.x + 4, y: tv.y + 4 }, sea)).toBe('tv'); // the TV stands in front of the rec room (doc 63)
    expect(neighbour('fun', 'right', sea)).toBe('tv');
    expect(arrivedAt(walkerAtArea('photos', sea), 'photos', sea)).toBe(true);
    expect(arrivedAt(walkerAt(areaDef(sea, 'photos').standX), 'photos', sea)).toBe(false); // the cork board is a step back (doc 92)
    const chalk = areaDef(sea, 'chalk').standX;
    expect(arrivedAt(walkerAt(chalk), 'chalk', sea)).toBe(true);
    expect(arrivedAt(walkerAt(chalk), 'chalk')).toBe(chalk === areaDef(BASE_AREAS, 'chalk').standX);
  });

  it('leads to the map through the carrier lounge\'s opening onto the flight deck, the hangar through its door (doc 91)', () => {
    const carrier = baseAreas('carrier');
    expect(CARRIER_LAYOUT.globe).toBeNull();
    expect(areaAt({ x: 1140, y: 300 }, carrier)).toBe('exit'); // the opening onto the flight deck
    expect(areaAt({ x: 820, y: 330 }, carrier)).toBe('jet'); // the steel door with the hall and the jet
    expect(areaAt({ x: 560, y: 330 }, carrier)).toBe('chalk');
    expect(areaAt({ x: 500, y: 210 }, carrier)).toBe('ladder');
    const tv = areaDef(carrier, 'tv').hot;
    const slate = CARRIER_LAYOUT.slate;
    expect(tv.x).toBeGreaterThanOrEqual((CARRIER_LAYOUT.tv?.x ?? Infinity) - 4);
    expect(slate.w / slate.h).toBeGreaterThan(2.5); // the long horizontal chalkboard
  });

  it('gives the helicopter base depth: deeper spots up the lane, the pilot smaller there, the map table in front (doc 92)', () => {
    expect(baseLookOf(3)).toBe('heli');
    const heli = baseAreas('heli');
    expect(areaAt({ x: 1000, y: 600 }, heli)).toBe('exit'); // the map table
    expect(areaAt({ x: 1000, y: 300 }, heli)).toBe('jet'); // the gate with the helicopter
    const gate = areaDef(heli, 'jet');
    expect(gate.standY).toBeLessThan(600);
    expect(gate.via).toBe(750);
    expect(scaleAt(HELI_LAYOUT, 640)).toBeCloseTo(HELI_LAYOUT.pilot, 6);
    expect(scaleAt(HELI_LAYOUT, gate.standY ?? 640)).toBeLessThan(HELI_LAYOUT.pilot / 2);
    expect(HELI_LAYOUT.front).toBe(true);
    const w = walkerAtArea('jet', heli);
    expect([w.x, w.y, w.lane]).toEqual([900, gate.standY, 750]);
  });

  it('gives the carrier, sea, space and jungle docks depth too: the lockers a step back, the pilot smaller there (docs 92, 95)', () => {
    for (const [look, L] of [['carrier', CARRIER_LAYOUT], ['sea', SEA_LAYOUT], ['space', SPACE_LAYOUT], ['jungle', JUNGLE_LAYOUT]] as const) {
      const areas = baseAreas(look);
      expect(areaDef(areas, 'locker').standY, look).toBeLessThan(640);
      expect(scaleAt(L, 640)).toBeCloseTo(L.pilot, 6);
      const deep = scaleAt(L, Math.min(...areaIds(areas).map((id) => areaDef(areas, id).standY ?? 640)));
      expect(deep, look).toBeLessThan(L.pilot * 0.85);
      expect(deep, look).toBeGreaterThan(look === 'jungle' ? 0.3 : 0.55); // small, not tiny; the jungle camp's track runs far
    }
    const door = areaDef(baseAreas('carrier'), 'jet');
    expect(areaAt({ x: door.standX, y: (door.standY ?? 640) - 60 }, baseAreas('carrier'))).toBe('jet'); // in the doorway
    expect(JUNGLE_LAYOUT.front).toBe(true); // the pilot walks behind the camp's tables (doc 95)
  });
});

describe('Sea lounge (doc 93)', () => {
  it('has its own TV in the picture, no cart, and the game plays the TV\'s picture on its screen', () => {
    expect(SEA_LAYOUT.tv).toBeNull();
    const pictured = SEA_LAYOUT.picturedTv;
    if (!pictured) throw new Error('no TV in the picture');
    const tv = areaDef(baseAreas('sea'), 'tv').hot;
    const s = pictured.screen;
    expect(s.x >= tv.x && s.y >= tv.y && s.x + s.w <= tv.x + tv.w && s.y + s.h <= tv.y + tv.h).toBe(true);
    for (const L of [CARRIER_LAYOUT, HELI_LAYOUT]) expect(L.tv).not.toBeNull();
    expect(SPACE_LAYOUT.picturedTv).toBeDefined(); // the space lounge's flat screen too (doc 94)
  });

  it('keeps the front line right of the globe, and the spots on the back row share it', () => {
    const sea = baseAreas('sea');
    const globe = areaDef(sea, 'exit').hot;
    for (const id of areaIds(sea)) expect(areaDef(sea, id).standX, id).toBeGreaterThan(globe.x + globe.w + 40);
    expect(areaDef(sea, 'fun').standY).toBe(areaDef(sea, 'photos').standY); // the rec room's doorway and the cork board
  });
});

describe('Jungle camp (doc 95)', () => {
  it('lays the boards onto the hut wall seen at an angle, the hut spots on one row', () => {
    const tilt = JUNGLE_LAYOUT.wall;
    if (!tilt || !('slant' in tilt)) throw new Error('the hut wall has a slant');
    expect(tilt.slant).toBeGreaterThan(0);
    expect(tilt.slant).toBeLessThan(0.2);
    const r = JUNGLE_LAYOUT.slate;
    const far = wallColumn(r, tilt, r.w - 1);
    expect(far.y - r.y).toBeCloseTo(r.y + r.h - (far.y + far.h), 6); // shrunk evenly about the middle
    const jungle = baseAreas('jungle');
    const row = ['locker', 'photos', 'lab', 'ladder', 'chalk'] as const;
    for (const id of row) expect(areaDef(jungle, id).standY, id).toBe(520);
    for (const id of row) expect(areaDef(jungle, id).via, id).toBe(520); // up the track's edge, then along the hut
  });
});

describe('Helicopter base boards on the slanted wall (doc 92 B1)', () => {
  it('shrinks the scoreboard and the chalkboard towards the wall\'s vanishing point on the right', () => {
    const tilt = HELI_LAYOUT.wall;
    if (!tilt || !('vanish' in tilt)) throw new Error('the heli wall has a vanishing point');
    const { board, slate } = HELI_LAYOUT;
    expect(tilt.vanish.x).toBeGreaterThan(slate.x + slate.w); // off to the right, beyond both boards
    expect(tilt.vanish.y).toBeGreaterThan(board.y + board.h); // eye level below the scoreboard …
    expect(tilt.vanish.y).toBeLessThan(slate.y + slate.h); // … and across the chalkboard
    const near = wallColumn(board, tilt, 0);
    expect(near.y).toBeCloseTo(board.y, 0);
    expect(near.h).toBeCloseTo(board.h, 0);
    const far = wallColumn(board, tilt, board.w - 1);
    expect(far.h).toBeLessThan(board.h * 0.85);
    expect(far.y).toBeGreaterThan(215); // the picture's scoreboard top drops to about y 220 at its right end
    expect(far.y).toBeLessThan(228);
    const slateFar = wallColumn(slate, tilt, slate.w - 1);
    expect(slateFar.y).toBeGreaterThan(slate.y); // above eye level the top drops …
    expect(slateFar.y + slateFar.h).toBeLessThan(slate.y + slate.h); // … below it the bottom rises
    expect(far.y + far.h).toBeLessThan(slateFar.y + 8); // the boards don't run into each other
  });

  it('draws a flat wall unchanged', () => {
    const r = { x: 10, y: 20, w: 30, h: 40 };
    expect(wallColumn(r, undefined, 29)).toEqual({ y: 20, h: 40 });
  });
});
