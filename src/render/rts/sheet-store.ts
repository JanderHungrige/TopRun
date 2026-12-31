import { imageUrl, loadManifest } from '../../data/rts/art';
import type { Pictures } from '../../game/rts/pictures';
import { parseSheet, Sheet } from './sheet';

// The match's sprite sheets (doc 145), loaded the first time they are asked for: the manifest (a lazy chunk), then the
// image, its camo mask and its shadows (doc 151). Until a sheet has arrived, `ready` gives null and the caller draws the stand-in, so a slow
// network never leaves a hole.

type Entry = Sheet | 'loading' | 'missing';

export type ManifestLoader = (id: string) => Promise<unknown> | null;
export type UrlOf = (set: string, file: string) => string | null;

export class SheetStore {
  private readonly sheets = new Map<string, Entry>();
  private pictures: Pictures = 'full';

  constructor(private readonly load: ManifestLoader = loadManifest, private readonly url: UrlOf = imageUrl) {}

  /** How large the pictures are kept (doc 235); a change lets every sheet go, and each comes back when it is asked for. */
  setPictures(p: Pictures): void {
    if (p === this.pictures) return;
    this.pictures = p;
    this.dropTints();
    this.sheets.clear();
  }

  /** Reduced pictures stand still: nothing sways (docs 235, 244). */
  get still(): boolean {
    return this.pictures === 'reduced';
  }

  /** Starts loading the sheets (nothing for those already asked for). */
  want(ids: Iterable<string>): void {
    for (const id of ids) this.start(id);
  }

  /** A sheet that can be drawn now, or null (asking for it starts the download). */
  ready(id: string): Sheet | null {
    const e = this.start(id);
    return typeof e === 'string' || !e.ready ? null : e;
  }

  /** Whether a sheet is on its way (not here yet, not missing). */
  coming(id: string): boolean {
    const e = this.start(id);
    return e === 'loading' || (e !== 'missing' && !e.ready);
  }

  /** How many sheets have arrived, and how many were asked for (both counted without the missing ones). */
  progress(): { ready: number; asked: number } {
    let ready = 0;
    let asked = 0;
    for (const e of this.sheets.values()) {
      if (e === 'missing') continue;
      asked++;
      if (e !== 'loading' && e.ready) ready++;
    }
    return { ready, asked };
  }

  /** Lets every tinted copy go (a new camo scheme). */
  dropTints(): void {
    for (const e of this.sheets.values()) if (typeof e !== 'string') e.dropTints();
  }

  private start(id: string): Entry {
    const have = this.sheets.get(id);
    if (have) return have;
    const pending = this.load(id);
    if (!pending) {
      this.sheets.set(id, 'missing');
      return 'missing';
    }
    this.sheets.set(id, 'loading');
    const pictures = this.pictures;
    const set = id.slice(0, id.indexOf('/'));
    pending.then((raw) => {
      if (pictures !== this.pictures) return; // asked for before a change of quality
      const m = parseSheet(raw);
      const img = this.url(set, m.image);
      if (!img) throw new Error(`missing sprite image ${set}/${m.image}`);
      const mask = m.mask === undefined ? undefined : this.url(set, m.mask) ?? undefined;
      const shadow = m.shadow === undefined ? undefined : this.url(set, m.shadow) ?? undefined;
      this.sheets.set(id, new Sheet(m, img, mask, shadow, pictures).load());
    }).catch((e: unknown) => {
      console.warn(`sprite sheet ${id} failed`, e);
      this.sheets.set(id, 'missing');
    });
    return 'loading';
  }
}
