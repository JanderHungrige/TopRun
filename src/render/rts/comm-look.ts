import { CREW, CREW_IDS, type CrewId } from '../../data/rts/field-crew';
import type { World } from '../../data/rts/match-map';
import { mouthFromText, typewriter, typingTime } from '../../game/dialogue';
import { frameAround, NAME_PLATE, pixelFrame, PORTRAIT_FRAME, RPG_BOX } from '../pixel/frame';
import { crewFrames } from '../portraits/assets';
import { drawImagePortrait, preloadImages } from '../portraits/image';
import { measure, setFont, text, wrap } from '../text';
import { typedLines } from '../typed-text';

// Somebody of the field crew on the commander's screen (doc 245): the face in the pixel frame at the bottom left, the
// line beside it in a box as wide as its text, the name on the box's edge. In a world that has no picture of them yet the
// box stands alone: nobody shows up in another world's clothes.

/** One pixel of the pictures' 120 × 144 grid is one unit here. */
const FACE = { x: 16, y: 464, w: 120, h: 144 } as const;
const BOX = { x: 152, bottom: 611, max: 400 } as const;
const SIZE = 16;
const ROW = 21;
const PAD = 14;
const TOP = 16;

export interface Comm {
  who: CrewId;
  world: World;
  text: string;
  /** Seconds since the line began, and the match's clock (blinking, breathing). */
  t: number;
  clock: number;
  fade: number;
}

/** Starts loading the world's faces; their talk and blink frames come when somebody first speaks. */
export const wantCrew = (world: World): void => preloadImages(CREW_IDS.flatMap((id) => crewFrames(id, world)?.base ?? []));

/** The name in the plate's own weight, which is wider than the text's. */
function nameWidth(ctx: CanvasRenderingContext2D, name: string): number {
  ctx.save();
  setFont(ctx, 12, false, 700, false, true);
  const w = ctx.measureText(name).width;
  ctx.restore();
  return w;
}

function plate(ctx: CanvasRenderingContext2D, name: string, x: number, y: number): void {
  pixelFrame(ctx, { x, y, w: nameWidth(ctx, name) + 24, h: 21 }, NAME_PLATE, 1);
  text(ctx, name, x + 12, y + 14.5, { size: 12, type: true, weight: 700, color: '#ffd76a' });
}

export function drawComm(ctx: CanvasRenderingContext2D, c: Comm): void {
  const talking = c.t < typingTime(c.text);
  const frames = crewFrames(c.who, c.world);
  const lines = wrap(ctx, c.text, BOX.max - PAD * 2, SIZE, true);
  const wide = Math.max(nameWidth(ctx, CREW[c.who].name) + 16, ...lines.map((l) => measure(ctx, l, SIZE, false, true)));
  const h = TOP + lines.length * ROW + 10;
  const box = { x: frames ? BOX.x : FACE.x, y: BOX.bottom - h, w: wide + PAD * 2 + 10, h };
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, c.fade));
  if (frames) {
    frameAround(ctx, FACE, PORTRAIT_FRAME, 1);
    const mouth = talking ? mouthFromText(c.text, c.t) : 0;
    drawImagePortrait(ctx, frames, FACE, { t: c.clock, mouth, seed: CREW_IDS.indexOf(c.who) * 0.7 });
  }
  pixelFrame(ctx, box, RPG_BOX, 1);
  plate(ctx, CREW[c.who].name, box.x + 8, box.y - 10);
  typedLines(ctx, lines, typewriter(c.text, c.t).length, box.x + PAD, box.y + TOP + SIZE - 2, {
    size: SIZE, color: '#f3ead2', lineHeight: ROW, cursor: talking ? '#ffd76a' : null,
  });
  ctx.restore();
}
