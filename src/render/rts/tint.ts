import { FADE_TO, type CamoPattern, type CamoScheme } from '../../data/rts/camo';

// Camouflage tint for Blender-rendered units (doc 121). The atlas holds the unit with neutral paint; its mask holds, per
// pixel, R = how much of it is clean paint, G = the blotch pattern's tone, B = the splinter pattern's tone (0, 128 or
// 255). The tint multiplies clean paint by the scheme's colour for that tone; markings, metal, rust and dust stay.

/** The mask channel that holds a pattern's tones, or −1 for plain paint. */
export function patternChannel(p: CamoPattern): number {
  switch (p) {
    case 'solid':
      return -1;
    case 'blotch':
      return 1;
    case 'splinter':
      return 2;
    default:
      throw new Error(`unhandled: ${p satisfies never}`);
  }
}

/** The scheme's three colours as 0–1 multipliers, faded toward FADE_TO by `fade` (0–1). */
export function tintColours(scheme: CamoScheme, fade: number): Float32Array {
  const out = new Float32Array(9);
  scheme.colors.forEach((c, i) => {
    for (let k = 0; k < 3; k++) out[i * 3 + k] = ((c[k] ?? 0) + ((FADE_TO[k] ?? 0) - (c[k] ?? 0)) * fade) / 255;
  });
  return out;
}

/**
 * Tints a neutral atlas in place: `out = base × lerp(1, colour, R)`. `base` and `mask` are RGBA pixels of the same
 * size (canvas ImageData order); empty pixels and pixels without clean paint are left alone.
 */
export function tintPixels(base: Uint8ClampedArray, mask: Uint8ClampedArray, scheme: CamoScheme, fade: number): void {
  const ch = patternChannel(scheme.pattern);
  const col = tintColours(scheme, fade);
  for (let i = 0; i < base.length; i += 4) {
    if (base[i + 3] === 0) continue;
    const cov = (mask[i] ?? 0) / 255;
    if (cov === 0) continue;
    const v = ch < 0 ? 0 : (mask[i + ch] ?? 0);
    const o = v < 64 ? 0 : v < 192 ? 3 : 6;
    const keep = 1 - cov;
    base[i] = (base[i] ?? 0) * (keep + cov * (col[o] ?? 1));
    base[i + 1] = (base[i + 1] ?? 0) * (keep + cov * (col[o + 1] ?? 1));
    base[i + 2] = (base[i + 2] ?? 0) * (keep + cov * (col[o + 2] ?? 1));
  }
}
