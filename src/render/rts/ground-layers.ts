import type { MapId } from '../../data/rts/match-map';
import type { Match } from '../../game/rts/match';
import type { Camera } from '../../game/rts/view';
import { GlowLayer } from './glow-layer';
import { IceLayer } from './ice-look';
import { SaltLayer } from './salt-layer';
import type { SheetStore } from './sheet-store';
import { ThawLayer } from './thaw-look';

// What lies on a match's ground before anything stands there: the desert's salt (doc 166), the winter's thawed earth and its ice
// (docs 268, 273), and over the terrain the Stewards' glow (doc 162).

export class GroundLayers {
  private readonly salt: SaltLayer;
  private readonly thaw: ThawLayer;
  private readonly ice: IceLayer;
  private readonly glow: GlowLayer;

  constructor(map: MapId, m: Match) {
    this.salt = new SaltLayer(map, m.cells);
    [this.thaw, this.ice, this.glow] = [new ThawLayer(m), new IceLayer(m), new GlowLayer(m.cells)];
  }

  /** Straight on the ground, under the land's pieces and the terrain. */
  drawLow(ctx: CanvasRenderingContext2D, m: Match, store: SheetStore, cam: Camera): void {
    this.salt.draw(ctx, cam);
    this.thaw.draw(ctx, m, store, cam);
    this.ice.draw(ctx, m, store, cam);
  }

  /** Over the terrain too. */
  drawHigh(ctx: CanvasRenderingContext2D, m: Match, cam: Camera): void {
    this.glow.draw(ctx, m, cam);
  }
}
