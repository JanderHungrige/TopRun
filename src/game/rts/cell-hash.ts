// A fixed hash of a map cell into 0 … n − 1 (docs 180, 183), pure: the same every frame, on every device and in every
// replay, so a piece's look and a camo net's shape need no save. The art picks its variants with it; the camo net's
// rules read the same number for which part of its 3 × 3 the net covers.
export function cellHash(cx: number, cy: number, n: number): number {
  if (n <= 1) return 0;
  let h = Math.imul(cx | 0, 73856093) ^ Math.imul(cy | 0, 19349663);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) % n;
}
