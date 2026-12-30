import { CAMO_SCHEMES, type CamoScheme } from '../../data/rts/camo';
import { DIFFICULTIES, type Difficulty } from '../../data/rts/difficulty';
import { FAMILIES, type Family } from '../../data/rts/families';
import { mapFrom, MAPS } from '../../data/rts/maps';
import type { MapId } from '../../data/rts/match-map';
import { putIdleToWork } from '../../game/rts/brain-kit';
import { enemyBrain } from '../../game/rts/enemy-brain';
import { makeMatch, type Match } from '../../game/rts/match';
import { tickMatch } from '../../game/rts/match-step';
import { noteWin, recordOf } from '../../game/rts/skirmish-records';
import type { GameContext } from '../../game/state';
import { hit } from '../../ui/widgets';
import { drawEnd, endButtons, type EndRecord } from './match-hud';
import { MatchCore } from './match-core';
import { difficultyOf, drawOverlay, overlayButtons, picturesOf } from './match-menu';
import type { Tap } from './touch-camera';

// The playable skirmish (docs 127, 132, 138, 139, 141–143): the player commands side 0 against an enemy family on the
// difficulty picked before the match; RESTART goes back to the choice. From the campaign map (doc 190) the difficulty
// comes with it, the pilot's camo is worn, and LEAVE and MAP go back to the map. The shared machinery is in match-core.ts.

/** A free skirmish from the campaign map (doc 190): the difficulty picked there and the pilot's camo. */
export interface SkirmishOpts {
  level: Difficulty;
  camo: string;
}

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
  /** The skirmish's record once it is won (doc 232). */
  private record: EndRecord | null = null;
  /** The easiest difficulty this match was played on: the one its record counts for. */
  private easiest: Difficulty;

  /** `map`: the map of this skirmish (doc 165); `family`: its enemy family (doc 154), the map's own when not given;
   * `opts`: a skirmish from the campaign map (doc 190), the dev lab's when null. */
  constructor(game: GameContext, family: Family | null = null, map: MapId = 'dunes', private readonly opts: SkirmishOpts | null = null) {
    const fam = family ?? MAPS[map].family ?? 'warpack';
    const pick = { d: opts?.level ?? lastChoice };
    super(game, map, fam, startMatch(1, fam, map), [enemyBrain(fam, () => pick.d)]);
    this.pick = pick;
    this.easiest = pick.d;
    this.overlay = this.first;
  }

  /** The overlay a match opens with: the difficulty question, unless the campaign map asked it. */
  private get first(): 'choose' | null {
    return this.opts ? null : 'choose';
  }

  protected stepOnce(): void {
    const m = this.r.s.m;
    tickMatch(m, this.r.brains);
    if (m.result) this.note(m);
  }

  /** A skirmish from the campaign map goes into the pilot's records when it is won. */
  private note(m: Match): void {
    if (!this.opts) return;
    const save = this.game.save;
    const c = { map: this.map, family: this.family, level: this.easiest };
    const old = recordOf(save.command.records, c);
    if (m.result !== 'won') return void (this.record = old === null ? null : { best: false, time: old });
    const { records, best } = noteWin(save.command.records, c, m.time);
    this.record = { best, time: recordOf(records, c) ?? m.time };
    if (!best) return;
    this.game.audio.play('record');
    this.game.setSave({ ...save, command: { ...save.command, records } });
  }

  protected get level(): Difficulty {
    return this.pick.d;
  }

  protected get scheme(): CamoScheme {
    const id = this.opts?.camo ?? 'desert';
    const c = CAMO_SCHEMES.find((x) => x.id === id) ?? CAMO_SCHEMES[0];
    if (!c) throw new Error('no camo schemes');
    return c;
  }

  /** A new match, after the difficulty is picked again. */
  private restart(): void {
    this.seed++;
    this.r = this.round(startMatch(this.seed, this.family, this.map), [enemyBrain(this.family, () => this.pick.d)]);
    [this.overlay, this.acc, this.record, this.easiest] = [this.first, 0, null, this.pick.d];
  }

  protected overlayTap(p: Tap): void {
    const b = overlayButtons(this.overlay, this.pick.d, this.opts !== null, this.game.settings.pictures).find((x) => hit(p, x));
    const pictures = b && picturesOf(b.id);
    if (pictures) this.setPictures(pictures);
    const d = b && difficultyOf(b.id);
    if (d) {
      this.pick.d = d;
      if (this.overlay === 'choose' || DIFFICULTIES.indexOf(d) < DIFFICULTIES.indexOf(this.easiest)) this.easiest = d;
      if (!this.opts) lastChoice = d;
      if (this.overlay === 'choose') this.overlay = null;
    }
    if (b?.id === 'resume') this.overlay = null;
    if (b?.id === 'restart') this.restart();
    if (b?.id === 'quit') this.game.go({ to: 'command' });
  }

  protected endTap(p: Tap): void {
    const b = endButtons(this.opts !== null).find((x) => hit(p, x));
    if (b?.id === 'again') this.restart();
    if (b?.id === 'map') this.game.go({ to: 'command' });
  }

  protected drawExtras(): void {
    // the skirmish has no objectives or radio
  }

  protected drawTop(ctx: CanvasRenderingContext2D): void {
    const skirmish = this.opts !== null;
    drawEnd(ctx, this.r.s.m, this.time, skirmish, this.record);
    drawOverlay(ctx, this.overlay, this.pick.d, this.family, this.time, skirmish, 'rts.sk.notSaved', this.game.settings.pictures);
  }
}

/** The dev skirmish a URL asks for (doc 165): `map=saltpan|dunes`, `family=swarm|warpack|steward`. */
export function matchFromQuery(game: GameContext, search: string): MatchScene {
  const q = new URLSearchParams(search);
  return new MatchScene(game, FAMILIES.find((f) => f === q.get('family')) ?? null, mapFrom(q.get('map')));
}
