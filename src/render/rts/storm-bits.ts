import { DEPTH } from '../../game/rts/view';

// The small sharp things of a storm (doc 248), drawn at full size over its soft body: grains racing past, raindrops
// bursting on the ground, one far flash.

type Ctx = CanvasRenderingContext2D;
const fixed = (n: number): number => (((Math.sin(n * 78.233 + 1.7) * 43758.5453) % 1) + 1) % 1;

const GRAINS = 120;
/** Grains and twigs racing from west to east between the storm's tail and its front; `straw`: torn grass whirls among them. */
export function drawSandGrains(ctx: Ctx, age: number, tail: number, front: number, straw = false): void {
  const [every, tone] = straw ? [3, 'rgba(222,200,124,0.85)'] : [9, 'rgba(96,62,34,0.75)'];
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < GRAINS; i++) {
    const speed = 1300 + fixed(i) * 1500;
    const x = ((fixed(i + 200) * 1500 + age * speed) % 1500) - 110;
    if (x < tail || x > front) continue;
    const y = fixed(i + 400) * 720 + Math.sin(age * 5 + i) * 9;
    const l = 9 + fixed(i + 600) * 30;
    const twig = i % every === 0;
    ctx.strokeStyle = twig ? tone : `rgba(255,236,200,${0.25 + fixed(i + 800) * 0.45})`;
    ctx.lineWidth = twig ? 2.2 : 0.9 + fixed(i + 1000);
    ctx.beginPath();
    ctx.moveTo(x, y);
    if (straw && twig) ctx.quadraticCurveTo(x + l * 0.5, y + Math.sin(age * 9 + i) * 12, x + l, y + Math.cos(age * 7 + i) * 8);
    else ctx.lineTo(x + l, y + l * 0.06);
    ctx.stroke();
  }
  ctx.restore();
}

const DROPS = 90;
const FLASH_AT = 1.7;
const FLASH = 0.35;
/** Rings and beads where drops burst on the ground, and one far flash of lightning. */
export function drawRainOnGround(ctx: Ctx, age: number, thick: number): void {
  if (thick <= 0) return;
  ctx.save();
  ctx.lineWidth = 1;
  for (let i = 0; i < DROPS; i++) {
    const beat = age * 2.6 + fixed(i);
    const [n, q] = [Math.floor(beat), beat % 1];
    const [x, y] = [fixed(i * 3.1 + n * 17) * 1280, 56 + fixed(i * 5.3 + n * 29) * 664];
    const r = 1.5 + q * (4 + fixed(i + 50) * 6);
    ctx.globalAlpha = thick * (1 - q) * 0.45;
    ctx.strokeStyle = '#dcebf0';
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * DEPTH, 0, 0, Math.PI * 2);
    ctx.stroke();
    if (q > 0.45) continue;
    ctx.fillStyle = '#eef7fa';
    for (const side of [-1, 0, 1]) ctx.fillRect(x + side * (1 + q * 6), y - Math.sin(q * 7) * (6 - Math.abs(side) * 2), 1.4, 1.8);
  }
  const f = (age - FLASH_AT) / FLASH;
  if (f >= 0 && f < 1) {
    ctx.globalAlpha = 0.2 * (1 - f) * thick;
    ctx.fillStyle = '#e6f2ff';
    ctx.fillRect(0, 0, 1280, 720);
  }
  ctx.restore();
}
