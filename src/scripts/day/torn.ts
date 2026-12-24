// The torn paper above and below the words on an upright screen. It belongs to
// the panel and not to the drawing: a phone moves the words before any script
// runs, so an edge that a script draws would tremble against them.
import { hash, noise, smooth } from './maths';

const ROWS = 8;
const COLUMNS = 240;

/** A strip of torn paper as a mask. `dots` is the size of one cell in device pixels. */
function strip(seed: number, down: boolean, dots: number) {
  const canvas = document.createElement('canvas');
  canvas.width = COLUMNS * dots;
  canvas.height = ROWS * dots;
  const context = canvas.getContext('2d')!;
  for (let x = 0; x < COLUMNS; x++)
    for (let y = 0; y < ROWS; y++) {
      const grain =
        noise(x / 26, y / 26 + seed, 3) * 0.42 +
        hash(x >> 3, (y >> 3) + seed, 5) * 0.2 +
        hash(x >> 1, (y >> 1) + seed, 7) * 0.2 +
        hash(x, y + seed, 9) * 0.18;
      const e = smooth((y + 0.5) / ROWS) * 1.12 - grain * 0.92 - 0.06;
      if (e >= 0.14) continue;
      context.globalAlpha = e <= 0 ? 1 : 0.55 - e * 3.8;
      context.fillRect(x * dots, (down ? y : ROWS - 1 - y) * dots, dots, dots);
    }
  return `url(${canvas.toDataURL()})`;
}

/** `cell` is the size of one cell in CSS pixels. */
export function tear(cell: number) {
  const { style } = document.documentElement;
  const dots = Math.max(1, Math.round(cell * devicePixelRatio));
  style.setProperty('--torn-width', `${COLUMNS * cell}px`);
  style.setProperty('--torn-height', `${ROWS * cell}px`);
  style.setProperty('--torn-above', strip(0, false, dots));
  style.setProperty('--torn-below', strip(40, true, dots));
}
