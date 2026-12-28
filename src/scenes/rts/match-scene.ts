import { CAMO_SCHEMES, type CamoScheme } from '../../data/rts/camo';
import type { Difficulty } from '../../data/rts/difficulty';
import { FAMILIES, type Family } from '../../data/rts/families';
import { mapFrom, MAPS } from '../../data/rts/maps';
import type { MapId } from '../../data/rts/match-map';
import { putIdleToWork } from '../../game/rts/brain-kit';
import { enemyBrain } from '../../game/rts/enemy-brain';
import { makeMatch, type Match } from '../../game/rts/match';
import { tickMatch } from '../../game/rts/match-step';
import type { GameContext } from '../../game/state';
import { hit } from '../../ui/widgets';
import { drawEnd, HUD_BUTTONS } from './match-hud';
import { MatchCore } from './match-core';
import { difficultyOf, drawOverlay, overlayButtons } from './match-menu';
import type { Tap } from './touch-camera';

// The playable skirmish (docs 127, 132, 138, 139, 141–143): the player commands side 0 against an enemy family on the
// difficulty picked before the match; RESTART goes back to the choice. The shared match machinery is in match-core.ts.

/** The difficulty last picked, kept while the game runs. */
let lastChoice: Difficulty = 'normal';

/** A new skirmish; the player's engineers start mining, so the first minute is not spent on chores. */
function startMatch(seed: number, family: Family, map: MapId): Match {
  const m = makeMatch(MAPS[map], seed, { family });
  putIdleToWork(m, 0);
  return m;
}

export class MatchScene extends MatchCore {
  /** What the enemy brain reads; the MENU changes it at once. */
  private readonly pick: { d: Difficulty };
  private seed = 1;

  /** `map`: the map of this skirmish (doc 165); `family`: its enemy family (doc 154), the map's own when not given. */
  constructor(game: GameContext, family: Family | null = null, map: MapId = 'dunes') {
    const fam = family ?? MAPS[map].family ?? 'warpack';
    const pick = { d: lastChoice };
    super(game, map, fam, startMatch(1, fam, map), [enemyBrain(fam, () => pick.d)]);
    this.pick = pick;
    this.overlay = 'choose';
  }

  protected stepOnce(): void {
    tickMatch(this.r.s.m, this.r.brains);
  }

  protected get level(): Difficulty {
    return this.pick.d;
  }

  protected get scheme(): CamoScheme {
    const c = CAMO_SCHEMES.find((x) => x.id === 'desert') ?? CAMO_SCHEMES[0];
    if (!c) throw new Error('no camo schemes');
    return c;
  }

  /** A new match, after the difficulty is picked again. */
  private restart(): void {
    this.seed++;
    this.r = this.round(startMatch(this.seed, this.family, this.map), [enemyBrain(this.family, () => this.pick.d)]);
    [this.overlay, this.acc] = ['choose', 0];
  }

  protected overlayTap(p: Tap): void {
    const b = overlayButtons(this.overlay, this.pick.d).find((x) => hit(p, x));
    const d = b && difficultyOf(b.id);
    if (d) {
      [this.pick.d, lastChoice] = [d, d];
      if (this.overlay === 'choose') this.overlay = null;
    }
    if (b?.id === 'resume') this.overlay = null;
    if (b?.id === 'restart') this.restart();
  }

  protected endTap(p: Tap): void {
    if (hit(p, HUD_BUTTONS.again)) this.restart();
  }

  protected drawExtras(): void {
    // the skirmish has no objectives or radio
  }

  protected drawTop(ctx: CanvasRenderingContext2D): void {
    drawEnd(ctx, this.r.s.m, this.time);
    drawOverlay(ctx, this.overlay, this.pick.d, this.family, this.time);
  }
}

/** The dev skirmish a URL asks for (doc 165): `map=saltpan|dunes`, `family=swarm|warpack|steward`. */
export function matchFromQuery(game: GameContext, search: string): MatchScene {
  const q = new URLSearchParams(search);
  return new MatchScene(game, FAMILIES.find((f) => f === q.get('family')) ?? null, mapFrom(q.get('map')));
}
