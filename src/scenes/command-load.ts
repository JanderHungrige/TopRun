import type { Scene } from '../core/scene';
import type { GameContext, Route } from '../game/state';
import { t } from '../i18n/i18n';
import { COLORS, text } from '../render/text';

// The way into COMMAND (doc 177): the campaign, its missions, the simulation and the art load in a chunk of their own on
// first use. This scene loads it, says LOADING meanwhile, and then runs the COMMAND scene inside it — updates, drawing
// and focus loss pass through. If the chunk does not load (offline), a tap goes back to the base.

export type CommandRoute = Extract<Route, { to: 'command' | 'commandMission' | 'commandSkirmish' | 'commandBase' | 'newsreel' }>;

export class CommandLoadScene implements Scene {
  private inner: Scene | null = null;
  private entered = false;
  private gone = false;
  private failed = false;
  private time = 0;

  constructor(private readonly game: GameContext, route: CommandRoute) {
    import('./rts/command-entry').then(
      (m) => {
        if (this.gone) return;
        const inner = m.commandScene(game, route);
        this.inner = inner;
        if (this.entered) inner.enter?.();
      },
      () => {
        this.failed = true;
      },
    );
  }

  /** The COMMAND scene inside, once loaded (dev playtests: `window.__toprun.scene().scene`). */
  get scene(): Scene | null {
    return this.inner;
  }

  enter(): void {
    this.entered = true;
    this.inner?.enter?.();
  }

  exit(): void {
    this.gone = true;
    this.inner?.exit?.();
  }

  onBlur(): void {
    this.inner?.onBlur?.();
  }

  update(dt: number): void {
    this.time += dt;
    if (this.inner) return this.inner.update(dt);
    const input = this.game.input;
    if (this.failed && (input.taps.length > 0 || input.pressed('confirm') || input.pressed('back'))) this.game.go({ to: 'base' });
  }

  render(ctx: CanvasRenderingContext2D): void {
    if (this.inner) return this.inner.render(ctx);
    ctx.fillStyle = '#0b0f16';
    ctx.fillRect(0, 0, 1280, 720);
    const dots = '.'.repeat(1 + (Math.floor(this.time * 3) % 3));
    const line = this.failed ? t('rts.c.loadFailed') : `${t('rts.c.loading')}${dots}`;
    text(ctx, line, 640, 360, { size: 22, align: 'center', color: this.failed ? COLORS.amber : COLORS.ink, maxWidth: 900 });
  }
}
