import type { GameContext } from '../../game/state';

// The mark a running match leaves on the device (doc 235): set while the match is on screen, taken away when the scene
// ends, the page is left or the app goes to the background. One still there at the next visit to the campaign map means
// the page died under the match, most likely for lack of memory.

export class MatchWatch {
  private readonly onSight = (): void => this.mark(!document.hidden);
  private readonly onLeave = (): void => this.mark(false);

  constructor(private readonly game: GameContext) {}

  private mark(matchOpen: boolean): void {
    const s = this.game.settings;
    if (s.matchOpen !== matchOpen) this.game.setSettings({ ...s, matchOpen });
  }

  attach(): void {
    this.mark(true);
    document.addEventListener('visibilitychange', this.onSight);
    window.addEventListener('pagehide', this.onLeave);
  }

  detach(): void {
    document.removeEventListener('visibilitychange', this.onSight);
    window.removeEventListener('pagehide', this.onLeave);
    this.mark(false);
  }
}
