import { keyAction, type KeyAction } from '../../game/rts/control-groups';
import type { Point } from '../../game/rts/view';

// The match's keyboard (doc 143): a listener of its own, so digits, letters, Space and Escape mean what the match needs
// (the game's shared bindings pan with WASD and pick with digits). Arrow keys pan while held.

const ARROWS: Readonly<Record<string, Point>> = {
  ArrowLeft: { x: -1, y: 0 }, ArrowRight: { x: 1, y: 0 }, ArrowUp: { x: 0, y: -1 }, ArrowDown: { x: 0, y: 1 },
};

export class MatchKeys {
  private readonly held = new Set<string>();
  private readonly queue: KeyAction[] = [];
  private readonly off: (() => void)[] = [];

  attach(): void {
    const on = <K extends keyof WindowEventMap>(k: K, fn: (e: WindowEventMap[K]) => void): void => {
      window.addEventListener(k, fn);
      this.off.push(() => window.removeEventListener(k, fn));
    };
    on('keydown', (e) => this.down(e));
    on('keyup', (e) => void this.held.delete(e.code));
    on('blur', () => this.held.clear());
  }

  detach(): void {
    for (const f of this.off.splice(0)) f();
    this.held.clear();
    this.queue.length = 0;
  }

  private down(e: KeyboardEvent): void {
    if (ARROWS[e.code]) {
      this.held.add(e.code);
      return e.preventDefault();
    }
    if (e.repeat) return;
    const a = keyAction({ code: e.code, ctrl: e.ctrlKey || e.metaKey, shift: e.shiftKey });
    if (!a) return;
    e.preventDefault();
    this.queue.push(a);
  }

  /** Key presses since the last call. */
  take(): KeyAction[] {
    return this.queue.splice(0);
  }

  /** Where the held arrow keys point, −1 to 1 on each axis. */
  get pan(): Point {
    let [x, y] = [0, 0];
    for (const code of this.held) [x, y] = [x + (ARROWS[code]?.x ?? 0), y + (ARROWS[code]?.y ?? 0)];
    return { x, y };
  }
}
