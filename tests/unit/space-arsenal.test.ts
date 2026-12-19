import { describe, it, expect } from 'vitest';
import { GRID, MODULES, type ModuleId } from '../../src/data/ship-modules';
import { SECONDARY_ROLES } from '../../src/data/weapons';
import { kitView } from '../../src/game/kit';
import { derivePlayerStats } from '../../src/game/loadout';
import { defaultSave, parseSave, type SaveData } from '../../src/game/save';
import { canPlace, freshShip, isValidLayout, modulePower, place, powerSupply, shipStats, trimLayout, type ShipKit } from '../../src/game/ship';
import { addPart, powerShort } from '../../src/game/ship-build';
import { pointDefenceInterval, pointDefenceTarget } from '../../src/game/point-defence';
import { buyShipMark, canBuyShipMark, markValue, shipMarkPrice } from '../../src/game/ship-shop';

// The space arsenal (doc 57): the torpedo bay, rocket wings on the AIR key, Mk II–V marks for the ship's modules.

const { col: C, row: R } = GRID.core;
const bare = (stock: Partial<Record<ModuleId, number>>, marks: Partial<ShipKit['marks']> = {}): ShipKit =>
  ({ ...freshShip(), modules: [], stock: { ...freshShip().stock, ...stock }, marks: { ...freshShip().marks, ...marks } });
const mapFive = (money: number): SaveData =>
  ({ ...defaultSave(), money, progress: Object.fromEntries(Array.from({ length: 120 }, (_, i) => [`m${String(i + 1).padStart(2, '0')}`, { stars: 1 }])) });

describe('Space arsenal (doc 57)', () => {
  it('fits a torpedo bay anywhere on the ship (doc 54, 2026-12-19); it draws one power', () => {
    let s = bare({ torpedo: 2, plate: 1 });
    s = place(s, 'torpedo', C - 1, R);
    expect(canPlace(s, 'plate', C - 1, R - 1)).toEqual({ ok: true }); // in front of the tube
    const st = shipStats(s);
    expect(st).toMatchObject({ torpedoBays: 1, power: 3, hull: 80 + 8 });
  });

  it('puts the rockets on the AIR key and the torpedoes on GROUND', () => {
    expect(SECONDARY_ROLES.spacerocket).toBe('air');
    expect(SECONDARY_ROLES.torpedo).toBe('ground');
  });

  it('grows every plate, engine and shield with its family mark', () => {
    let s = bare({ plate: 2, engine: 1, shield: 1 }, { plate: 3, engine: 5, shield: 2 });
    s = place(s, 'plate', C - 1, R);
    s = place(s, 'plate', C + 1, R);
    s = place(s, 'engine', C, R + 1);
    s = place(s, 'shield', C - 1, R + 1);
    const st = shipStats(s);
    expect(st.hull).toBe(80 + 2 * 38 + 6 + 6);
    expect(st.thrust).toBe(2 + 6);
    expect(st.shield).toBe(31);
    expect(st.shieldRegen).toBeCloseTo(7.5, 9);
    expect(shipStats({ modules: s.modules }).hull).toBe(80 + 2 * 25 + 6 + 6); // Mk I without marks
  });

  it('arms one station per weapon: ammo and damage from the mark, times the copies', () => {
    let save = mapFive(0);
    let ship = bare({ rockets: 2, torpedo: 1, reactor: 1 }, { rockets: 3, torpedo: 1 });
    ship = place(ship, 'rockets', C - 1, R);
    ship = place(ship, 'rockets', C + 1, R);
    ship = place(ship, 'torpedo', C, R - 1);
    save = { ...save, ship };
    const stats = derivePlayerStats(kitView(save, 'ship'));
    expect(stats.secondaries).toEqual([
      expect.objectContaining({ id: 'spacerocket', ammo: 2 * (6 + 2), mark: 3 }),
      expect.objectContaining({ id: 'torpedo', ammo: 2, mark: 1 }),
    ]);
    expect(stats.secondaries[0]?.weapon.damage).toBe(105);
    expect(stats.secondaries[1]?.weapon.damage).toBe(300);
  });

  it('sells marks II–V at the module price × 1.5 / 4 / 6 / 9 once map 5 is open, even before the module', () => {
    expect(canBuyShipMark({ ...defaultSave(), money: 9e6 }, 'plate')).toEqual({ ok: false, reason: 'locked' });
    let s = mapFive(1_000_000);
    const prices: (number | null)[] = [];
    for (let k = 0; k < 4; k++) {
      prices.push(shipMarkPrice(s, 'plate'));
      s = buyShipMark(s, 'plate');
    }
    expect(prices).toEqual([45000, 120000, 180000, 270000]);
    expect(s.ship.marks.plate).toBe(5);
    expect(s.money).toBe(1_000_000 - 615000);
    expect(shipMarkPrice(s, 'plate')).toBeNull();
    expect(canBuyShipMark(s, 'plate')).toEqual({ ok: false, reason: 'max' });
    expect(shipMarkPrice(s, 'torpedo')).toBe(MODULES.torpedo.price * 1.5);
  });

  it('shows each family value per mark and parses forged marks back into 1–5', () => {
    expect([1, 2, 3, 4, 5].map((m) => markValue('plate', m))).toEqual([25, 31, 38, 44, 50]);
    expect(markValue('engine', 5)).toBe(6);
    expect(markValue('torpedo', 5)).toBe(600);
    const raw = JSON.parse(JSON.stringify({ ...defaultSave(), ship: { modules: [], stock: {}, laserLevel: 1, marks: { plate: 9, shield: -3, rockets: 'x' } } }));
    expect(parseSave(raw)?.ship.marks).toEqual({ plate: 5, engine: 1, shield: 1, rockets: 1, torpedo: 1, reactor: 1 });
  });
});

describe('Reactor marks (doc 57, 2026-12-19)', () => {
  it('gives every reactor 4 power, +3 a mark up to Mk XV; the core stays at 4', () => {
    expect([1, 2, 3, 5, 15].map((m) => modulePower('reactor', { reactor: m }))).toEqual([4, 7, 10, 16, 46]);
    expect(modulePower('core', { reactor: 15 })).toBe(4);
    expect(modulePower('reactor', { reactor: 99 })).toBe(46);
    const two = bare({}, { reactor: 4 });
    const ship: ShipKit = { ...two, modules: [{ id: 'reactor', col: C + 1, row: R }, { id: 'reactor', col: C - 1, row: R }] };
    expect(powerSupply([{ id: 'core', col: C, row: R }, ...ship.modules], ship.marks)).toBe(4 + 2 * 13);
    expect(shipStats(ship).power).toBe(30);
    expect(markValue('reactor', 1)).toBe(4);
    expect(markValue('reactor', 15)).toBe(46);
  });

  it('lets one upgraded reactor power what took several before, also in the drag and drop', () => {
    let s = bare({ reactor: 1, shield: 6 });
    s = place(s, 'reactor', C, R + 1);
    for (const [c, r] of [[C - 1, R], [C + 1, R], [C - 1, R + 1], [C + 1, R + 1]] as const) s = place(s, 'shield', c, r);
    expect(shipStats(s).power).toBe(0);
    expect(powerShort(s, 'shield')).toBe(true);
    expect(addPart(s, 'shield', { col: C, row: R - 1 })).toEqual({ ok: false, reason: 'power' });
    const up = { ...s, marks: { ...s.marks, reactor: 2 } };
    expect(powerShort(up, 'shield')).toBe(false);
    expect(addPart(up, 'shield', { col: C, row: R - 1 })).toMatchObject({ ok: true });
    expect(canPlace(up, 'shield', C, R - 1)).toEqual({ ok: true });
    expect(canPlace(s, 'shield', C, R - 1)).toEqual({ ok: false, reason: 'invalid' });
  });

  it('sells reactor marks on their own ladder: $39,000 a step, Mk II–XV for $4,095,000', () => {
    let s = mapFive(10_000_000);
    const prices: (number | null)[] = [];
    for (let k = 0; k < 14; k++) {
      prices.push(shipMarkPrice(s, 'reactor'));
      s = buyShipMark(s, 'reactor');
    }
    expect(prices.slice(0, 4)).toEqual([39000, 78000, 117000, 156000]);
    expect(prices[13]).toBe(546000);
    expect(s.ship.marks.reactor).toBe(15);
    expect(s.money).toBe(10_000_000 - 4_095_000);
    expect(shipMarkPrice(s, 'reactor')).toBeNull();
    expect(canBuyShipMark(s, 'reactor')).toEqual({ ok: false, reason: 'max' });
  });

  it('parses reactor marks into 1–15 and keeps a layout its reactor mark can power', () => {
    // A reactor behind the core and five shields: 10 power drawn, 8 supplied at Mk I, 11 at Mk II.
    const shields = [[C - 1, R], [C + 1, R], [C, R - 1], [C - 1, R + 1], [C + 1, R + 1]].map(([col, row]) => ({ id: 'shield', col, row }) as const);
    const modules = [{ id: 'reactor', col: C, row: R + 1 } as const, ...shields];
    const core = { id: 'core', col: C, row: R } as const;
    expect(isValidLayout([core, ...modules])).toBe(false);
    expect(isValidLayout([core, ...modules], { reactor: 2 })).toBe(true);
    expect(trimLayout(modules)).toHaveLength(5);
    expect(trimLayout(modules, { reactor: 2 })).toHaveLength(6);
    const raw = JSON.parse(JSON.stringify({ ...defaultSave(), ship: { modules, stock: {}, laserLevel: 1, marks: { reactor: 2 } } }));
    expect(parseSave(raw)?.ship.marks.reactor).toBe(2);
    expect(parseSave(raw)?.ship.modules).toHaveLength(6);
    const forged = JSON.parse(JSON.stringify({ ...defaultSave(), ship: { modules: [], stock: {}, laserLevel: 1, marks: { reactor: 40, plate: 12 } } }));
    expect(parseSave(forged)?.ship.marks).toMatchObject({ reactor: 15, plate: 5 });
  });
});

describe('Point defence (doc 60)', () => {
  it('fits anywhere, draws one power and counts its turrets', () => {
    let s = bare({ pointdef: 2 });
    s = place(s, 'pointdef', C, R + 1);
    s = place(s, 'pointdef', C, R + 2);
    expect(shipStats(s)).toMatchObject({ pointDefence: 2, power: 2 });
  });

  it('picks the nearest live enemy missile within 150 px, never the player\'s own', () => {
    const m = (x: number, y: number, kind = 'enemy', dead = false): { x: number; y: number; kind: string; dead: boolean } => ({ x, y, kind, dead });
    const near = m(100, 60);
    const list = [m(0, 160), near, m(10, 10, 'aim9'), m(5, 5, 'enemy', true), m(90, 0)];
    expect(pointDefenceTarget(list, 0, 0)).toBe(list[4]); // 90 px away, nearer than the one at (100, 60)
    expect(pointDefenceTarget([m(0, 151)], 0, 0)).toBeNull();
    expect(pointDefenceTarget([near, m(0, 120)], 0, 0)).toBe(near);
  });

  it('fires again after 2.5 s, shared out over the turrets', () => {
    expect(pointDefenceInterval(1)).toBe(2.5);
    expect(pointDefenceInterval(2)).toBe(1.25);
    expect(pointDefenceInterval(0)).toBe(Infinity);
  });
});
