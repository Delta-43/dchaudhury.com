export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (v: number) => {
  const t = clamp(v);
  return t * t * (3 - 2 * t);
};
export const easeOut = (v: number) => 1 - (1 - clamp(v)) ** 3;
/** 0 at `from`, 1 at `to`, in either direction. */
export const ramp = (v: number, from: number, to: number) => clamp((v - from) / (to - from));

/** A repeatable random number from 0 to 1 for a cell. */
export const hash = (x: number, y: number, seed = 1) => {
  let h = (x * 374761393 + y * 668265263 + seed * 1274126177) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

export const noise = (x: number, y: number, seed: number) => {
  const a = Math.floor(x);
  const b = Math.floor(y);
  const u = smooth(x - a);
  const v = smooth(y - b);
  const p = hash(a, b, seed);
  const q = hash(a + 1, b, seed);
  const r = hash(a, b + 1, seed);
  const s = hash(a + 1, b + 1, seed);
  return p + (q - p) * u + (r - p) * v + (p - q - r + s) * u * v;
};

/** Colours are packed as ABGR, the byte order of a canvas buffer. */
export const pack = (r: number, g: number, b: number) =>
  ((255 << 24) | (clamp(b, 0, 255) << 16) | (clamp(g, 0, 255) << 8) | clamp(r, 0, 255)) >>> 0;

/** Blends two packed colours. Red and blue are far enough apart to be worked out together. */
export const mix = (a: number, b: number, t: number) => {
  const s = (clamp(t) * 256) | 0;
  const rb = ((a & 0xff00ff) * (256 - s) + (b & 0xff00ff) * s) >>> 8;
  const g = ((a & 0xff00) * (256 - s) + (b & 0xff00) * s) >>> 8;
  return (0xff000000 | (rb & 0xff00ff) | (g & 0xff00)) >>> 0;
};

export const WHITE = 0xffffffff;
export const BLACK = pack(10, 10, 10);
