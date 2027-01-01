import { describe, expect, it } from 'vitest';
import { DIFFICULTIES } from '../../src/data/rts/difficulty';
import { FAMILY, mainKind } from '../../src/data/rts/families';
import { ALLY_MAPS } from '../../src/data/rts/map-ids';
import { MAP_IDS, MAPS } from '../../src/data/rts/maps';
import { makeMatch } from '../../src/game/rts/match';
import { cycle, defaultChoice, SKIRMISH_FAMILIES, skirmishRoute } from '../../src/game/rts/skirmish';
import { startCamera } from '../../src/game/rts/view';
import { pickFrom, skirmishButtons } from '../../src/scenes/rts/skirmish-panel';

// The free skirmish (doc 190): the choice and its route, the panel's buttons, and a match for every map and family.

describe('Free skirmish: the choice (doc 190)', () => {
  it('starts on the dunes against the Warpacks at the pilot level, and its route carries the choice', () => {
    const c = defaultChoice('hard');
    expect(c).toEqual({ map: 'dunes', family: 'warpack', ally: null, level: 'hard' });
    expect(skirmishRoute({ ...c, map: 'mesas' })).toEqual({ to: 'commandSkirmish', map: 'mesas', family: 'warpack', level: 'hard' });
  });

  it('steps through the maps round in both directions', () => {
    expect(cycle(MAP_IDS, 'dunes', 1)).toBe(MAP_IDS[1]);
    expect([...MAP_IDS]).toEqual(Object.keys(MAPS)); // map-ids.ts lists the maps without loading them
    expect(cycle(MAP_IDS, 'dunes', -1)).toBe(MAP_IDS[MAP_IDS.length - 1]);
  });

  it('offers twenty-five maps in a row a world, three enemies and four levels, and each button picks just its own part', () => {
    const c = defaultChoice('normal');
    const ids = skirmishButtons(c).map((b) => b.id);
    expect(ids.filter((id) => id.startsWith('map:'))).toHaveLength(25);
    const rows = new Set(skirmishButtons(c).filter((b) => b.id.startsWith('map:')).map((b) => b.y));
    expect(rows.size).toBe(4);
    expect(skirmishButtons(c).find((b) => b.id === 'map:canopy')?.x).toBe(skirmishButtons(c).find((b) => b.id === 'map:dunes')?.x);
    expect(ids.filter((id) => id.startsWith('fam:'))).toHaveLength(3);
    expect(ids.filter((id) => id.startsWith('lvl:'))).toHaveLength(4);
    expect(ids).toEqual(expect.arrayContaining(['back', 'start']));
    expect(pickFrom(c, 'map:vents')).toEqual({ ...c, map: 'vents' });
    expect(pickFrom(c, 'fam:swarm')).toEqual({ ...c, family: 'swarm' });
    expect(pickFrom(c, 'lvl:brutal')).toEqual({ ...c, level: 'brutal' });
    expect(pickFrom(c, 'start')).toEqual(c);
    expect(skirmishButtons(pickFrom(c, 'fam:steward')).filter((b) => b.primary).map((b) => b.id))
      .toEqual(['map:dunes', 'fam:steward', 'lvl:normal', 'start']);
  });

  it('takes a second enemy only where there is room, in one order whatever is tapped first, and never none (doc 261)', () => {
    expect([...ALLY_MAPS]).toEqual(MAP_IDS.filter((id) => MAPS[id].ally !== undefined));
    const alone = defaultChoice('normal');
    expect(pickFrom(alone, 'fam:swarm')).toMatchObject({ family: 'swarm', ally: null });
    const two = { ...alone, map: 'cause' as const };
    const a = pickFrom({ ...two, family: 'steward' }, 'fam:warpack');
    expect(a).toEqual(pickFrom(two, 'fam:steward'));
    expect(a).toMatchObject({ family: 'warpack', ally: 'steward' });
    expect(skirmishRoute(a)).toEqual({ to: 'commandSkirmish', map: 'cause', family: 'warpack', ally: 'steward', level: 'normal' });
    expect(pickFrom(a, 'fam:warpack')).toMatchObject({ family: 'steward', ally: null });
    expect(pickFrom(a, 'fam:swarm')).toMatchObject({ family: 'warpack', ally: 'swarm' });
    expect(pickFrom(two, 'fam:warpack')).toEqual(two);
    expect(pickFrom(a, 'map:dunes')).toMatchObject({ family: 'warpack', ally: null });
    expect(pickFrom(a, 'map:horizon').ally).toBe('steward');
  });

  it('lays no two buttons over each other', () => {
    const bs = skirmishButtons(defaultChoice('easy'));
    for (const a of bs) {
      for (const b of bs) {
        if (a === b) continue;
        const apart = a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y;
        expect(apart, `${a.id} / ${b.id}`).toBe(true);
      }
    }
  });
});

describe('Free skirmish: every map against every family (doc 190)', () => {
  it('puts that family on that map, its main building standing', () => {
    expect(DIFFICULTIES).toHaveLength(4);
    for (const map of MAP_IDS) {
      for (const family of SKIRMISH_FAMILIES) {
        const m = makeMatch(MAPS[map], 1, { family });
        expect(m.family, `${map}/${family}`).toBe(family);
        const main = m.buildings.find((b) => b.side === 1 && b.kind === mainKind(m, 1));
        expect(main?.kind, `${map}/${family}`).toBe(FAMILY[family].main);
      }
    }
  });

  it('starts the camera on the commander\'s base on every map, wherever the map puts it, the view on the map (docs 127, 225)', () => {
    for (const map of MAP_IDS) {
      const m = makeMatch(MAPS[map], 1, { family: 'swarm' });
      const hq = m.buildings.find((b) => b.side === 0 && b.kind === mainKind(m, 0));
      const cam = startCamera(m);
      expect(Math.hypot(cam.x - (hq?.x ?? -99), cam.y - (hq?.y ?? -99)), map).toBeLessThan(9);
      expect(cam.x, map).toBeGreaterThanOrEqual(10);
      expect(cam.x, map).toBeLessThanOrEqual(m.cells - 10);
      expect(cam.y, map).toBeLessThanOrEqual(m.cells - 8.7);
    }
  });
});
