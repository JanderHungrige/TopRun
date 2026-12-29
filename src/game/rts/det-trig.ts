// Trigonometry that gives the same bits on every machine (doc 187). Math.sin, Math.cos and Math.atan2 come from a C
// library whose last bit differs between processors (an ARM Mac fuses multiply and add, an x86 server does not), and a
// 20-minute match grows that bit into a different winner. These use only + − × ÷, which JavaScript rounds the same
// everywhere: fdlibm's kernels (Sun Microsystems, freely redistributable), within an ulp or two of Math's.

const INV_PIO2 = 6.36619772367581382433e-1;
const PIO2_HI = 1.57079632673412561417; // the first 33 bits of π/2: n × PIO2_HI is exact
const PIO2_LO = 6.07710050650619224932e-11;
const PI = 3.1415926535897931160;
const PI_LO = 1.2246467991473531772e-16;
const PIO2 = 1.57079632679489655800;

const S = [-1.66666666666666324348e-1, 8.33333333332248946124e-3, -1.98412698298579493134e-4,
  2.75573137070700676789e-6, -2.50507602534068634195e-8, 1.58969099521155010221e-10] as const;
const C = [4.16666666666666019037e-2, -1.38888888888741095749e-3, 2.48015872894767294178e-5,
  -2.75573143513906633035e-7, 2.08757232129817482790e-9, -1.13596475577881948265e-11] as const;

/** sin on [−π/4, π/4]. */
function kSin(x: number): number {
  const z = x * x;
  const r = S[1] + z * (S[2] + z * (S[3] + z * (S[4] + z * S[5])));
  return x + z * x * (S[0] + z * r);
}

/** cos on [−π/4, π/4]. */
function kCos(x: number): number {
  const z = x * x;
  const r = z * (C[0] + z * (C[1] + z * (C[2] + z * (C[3] + z * (C[4] + z * C[5])))));
  const hz = 0.5 * z;
  const w = 1 - hz;
  return w + (((1 - w) - hz) + z * r);
}

/** sin and cos of an angle of moderate size (|a| < 10⁶ — headings are within one turn). */
export function sinCos(a: number): [number, number] {
  const n = Math.round(a * INV_PIO2);
  const r = (a - n * PIO2_HI) - n * PIO2_LO;
  const s = kSin(r);
  const c = kCos(r);
  switch (n & 3) {
    case 0: return [s, c];
    case 1: return [c, -s];
    case 2: return [-s, -c];
    default: return [-c, s];
  }
}

const AT = [3.33333333333329318027e-1, -1.99999999998764832476e-1, 1.42857142725034663711e-1,
  -1.11111104054623557880e-1, 9.09088713343650656196e-2, -7.69187620504482999495e-2, 6.66107313738753120669e-2,
  -5.83357013379057348645e-2, 4.97687799461593236017e-2, -3.65315727442169155270e-2, 1.62858201153657823623e-2] as const;
const AT_HI = [4.63647609000806093515e-1, 7.85398163397448278999e-1, 9.82793723247329054082e-1, PIO2] as const;
const AT_LO = [2.26987774529616870924e-17, 3.06161699786838301793e-17, 1.39033110312309984516e-17,
  6.12323399573676603587e-17] as const;

/** The reduction of |x| to a small t with atan|x| = AT_HI[id] + atan t (id −1: no reduction). */
function reduce(x: number): [number, number] {
  if (x < 0.4375) return [-1, x];
  if (x < 0.6875) return [0, (2 * x - 1) / (2 + x)];
  if (x < 1.1875) return [1, (x - 1) / (x + 1)];
  if (x < 2.4375) return [2, (x - 1.5) / (1 + 1.5 * x)];
  return [3, -1 / x];
}

/** atan of x ≥ 0. */
function atanPos(x: number): number {
  if (x >= 7.378697629483821e19) return AT_HI[3] + AT_LO[3]; // 2⁶⁶
  const [id, t] = reduce(x);
  const z = t * t;
  const w = z * z;
  const s1 = z * (AT[0] + w * (AT[2] + w * (AT[4] + w * (AT[6] + w * (AT[8] + w * AT[10])))));
  const s2 = w * (AT[1] + w * (AT[3] + w * (AT[5] + w * (AT[7] + w * AT[9]))));
  if (id < 0) return t - t * (s1 + s2);
  return AT_HI[id] - ((t * (s1 + s2) - AT_LO[id]) - t);
}

const negative = (v: number): boolean => v < 0 || Object.is(v, -0);

/** atan2(y, x) as Math.atan2 defines it, signed zeros included; NaN in, NaN out; infinities are not met in play. */
export function atan2(y: number, x: number): number {
  if (Number.isNaN(x) || Number.isNaN(y)) return NaN;
  const yNeg = negative(y);
  if (y === 0) return negative(x) ? (yNeg ? -PI : PI) : y;
  if (x === 0) return yNeg ? -PIO2 : PIO2;
  const z = atanPos(Math.abs(y / x));
  if (!negative(x)) return yNeg ? -z : z;
  const back = PI - (z - PI_LO);
  return yNeg ? -back : back;
}
