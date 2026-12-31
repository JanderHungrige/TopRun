import { CARRY, FUEL_CARRY, haulOf, MINE_TIME, PUMP_TIME } from '../../data/rts/match-kinds';
import type { Match, Unit } from './match-types';

// What lies in a mining crawler's hopper (doc 247), pure: its cargo, or what its turn at the crystal or the pump has
// brought in so far. Only the picture uses it.

export interface Load {
  fuel: boolean;
  /** 0 empty … 1 full. */
  full: number;
}

export type Loader = Pick<Unit, 'kind' | 'carry' | 'carryFuel' | 'order'>;
export const EMPTY: Load = { fuel: false, full: 0 };
/** Seconds a full hopper takes to run empty at the drop-off. */
export const UNLOAD = 0.7;

const share = (k: number): number => Math.max(0, Math.min(1, k));

export function loadOf(m: Pick<Match, 'byId'>, u: Loader): Load {
  const haul = haulOf(u.kind);
  if (u.carry > 0) return { fuel: u.carryFuel, full: share(u.carry / ((u.carryFuel ? FUEL_CARRY : CARRY) * haul)) };
  if (u.order.type !== 'gather' || u.order.phase !== 'mine') return EMPTY;
  const from = m.byId.get(u.order.patch);
  if (!from || (from.cat !== 'patch' && from.cat !== 'vent' && from.cat !== 'wreck')) return EMPTY;
  const fuel = from.cat === 'vent';
  const most = share(from.amount / ((fuel ? FUEL_CARRY : CARRY) * haul)); // the last of a crystal fills less
  return { fuel, full: most * share(1 - u.order.t / ((fuel ? PUMP_TIME : MINE_TIME) * haul)) };
}

/** The load shown: it grows with the real one and sinks in `UNLOAD` seconds instead of vanishing. */
export function easeLoad(shown: Load, now: Load, dt: number): Load {
  if (now.full >= shown.full || (now.full > 0 && now.fuel !== shown.fuel)) return now;
  const full = Math.max(now.full, shown.full - dt / UNLOAD);
  return full > 0 ? { fuel: shown.fuel, full } : EMPTY;
}

const HEAPS = ['ore1', 'ore2', 'ore3', 'ore4'] as const;
const DRUMS = ['fuel1', 'fuel2'] as const;
export type LoadPose = (typeof HEAPS)[number] | (typeof DRUMS)[number];

/** The pictures a load is drawn from: the heap lying in the hopper and, with `next`, the one coming up over it. */
export function loadPoses(l: Load): { pose: LoadPose | null; next: LoadPose | null; mix: number } {
  const row: readonly LoadPose[] = l.fuel ? DRUMS : HEAPS;
  const at = l.full * row.length;
  const i = Math.min(row.length, Math.floor(at + 1e-6));
  return { pose: row[i - 1] ?? null, next: row[i] ?? null, mix: share((at - i) * 1.4 - 0.2) };
}

interface Kept { load: Load; sinking: boolean }

/** The loads shown of all crawlers, eased from frame to frame by the match's clock. */
export class CrawlerLoads {
  private readonly shown = new Map<number, Kept>();
  private at = 0;

  update(m: Pick<Match, 'byId' | 'units' | 'time'>): void {
    const dt = Math.max(0, m.time - this.at);
    this.at = m.time;
    for (const id of this.shown.keys()) if (!m.byId.has(id)) this.shown.delete(id);
    for (const u of m.units) {
      if (u.kind !== 'crawler') continue;
      const now = loadOf(m, u);
      const load = easeLoad(this.shown.get(u.id)?.load ?? now, now, dt);
      this.shown.set(u.id, { load, sinking: load.full > now.full });
    }
  }

  of(id: number): Kept {
    return this.shown.get(id) ?? { load: EMPTY, sinking: false };
  }
}
