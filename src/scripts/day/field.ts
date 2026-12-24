// One pixel drawing behind a page. Its light changes with the scroll: the next
// light rains in over the last one. The sky and the water are a layer of their
// own behind everything else. Only that layer moves, so every edge stays sharp.
import { BLACK, WHITE, clamp, hash, mix, noise, pack, smooth } from './maths';
import { mapUrl, paletteUrl, pictures, type Light, type Picture, type PictureName } from './pictures';

// What a cell of the drawing is.
export const SKY = 1;
const STAR = 7; // a sky cell that holds a star when the light has stars
export const WATER = 2;
export const LEAF = 3;
export const WINDOW = 4;
export const GLOW = 5;
export const FOG = 6;

export type PageColour = 'day' | 'white' | 'black';

/** The light on screen, the one coming in over it (-1 when none is), and how far it has come. */
export interface Turn {
  hour: number;
  next: number;
  rain: number;
}

interface DrawingMap {
  width: number;
  height: number;
  /** For each cell: its colour number, what it is, and the colour number of the sky or water behind it. */
  index: Uint16Array;
  zone: Uint8Array;
  layer: Uint8Array;
}

export async function pixels(url: string) {
  const image = new Image();
  image.src = url;
  await image.decode();
  const canvas = document.createElement('canvas');
  canvas.width = image.width;
  canvas.height = image.height;
  const context = canvas.getContext('2d', { willReadFrequently: true })!;
  context.drawImage(image, 0, 0);
  return context.getImageData(0, 0, image.width, image.height);
}

const GLYPHS = Array.from({ length: 64 }, (_, g) => Array.from({ length: 12 }, (_, i) => hash(g, i, 90) > 0.5));
const GUST = 4; // cells in one patch of wind
const DITHER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((n) => (n + 0.5) / 16);

interface Painted {
  hour: number;
  edgeRun: number;
  drift: number;
  fogRun: number;
  /** Cells that `extras` covered, with the colour under them. */
  lifted: [k: number, colour: number][];
}

/** The scale of a drawing that stands beside the words. The head of `Preload.astro` has the same rule. */
function beside(width: number, height: number) {
  for (let dots = Math.ceil(2 * devicePixelRatio); ; dots++) {
    const cell = dots / devicePixelRatio;
    for (const large of [false, true])
      if ((large ? 440 : 352) * cell >= height && (large ? 656 : 525) * cell >= width - 620) return { cell, large };
  }
}

export class Field {
  /** Size of the canvas in cells, and of one cell in CSS pixels. */
  width = 0;
  height = 0;
  cell = 3;
  narrow = false;
  /** Creatures and screenshots stand in this drawing, at places made for its own crop. */
  protected readonly staged: boolean = false;
  /** Room for the words beside the canvas, in CSS pixels. */
  left = 0;
  /** Height of the header above the canvas, in CSS pixels. */
  top = 0;
  clock = 3;
  /** Where the drawing sits on the canvas, and its size. */
  dx = 0;
  dy = 0;
  mapWidth = 0;
  mapHeight = 0;

  protected picture: Picture;
  protected context: CanvasRenderingContext2D;
  protected image!: ImageData;
  protected px!: Uint32Array;
  protected edge!: Float32Array;
  protected grainA!: Float32Array;
  protected grainB!: Float32Array;
  protected map!: DrawingMap;
  private from!: Uint32Array;
  private to!: Uint32Array;
  private wind = new Float32Array(0);
  private colours: Uint32Array[] = [];
  private maps = new Map<string, Promise<DrawingMap>>();
  private ready: DrawingMap[] = [];
  private turn = 0;
  private turning = '';
  private shift = -1;
  private edgeRun = 0;
  private fog = new Float32Array(0);
  private fogAcross = 0;
  private fogTime = 0;
  private fogHere = '';
  private fogRun = 0;
  /** What each buffer holds, so the next frame only repaints what moves. */
  private painted = new Map<Uint32Array, Painted>();

  constructor(
    protected canvas: HTMLCanvasElement,
    private colour: () => PageColour,
    private name: PictureName,
  ) {
    this.context = canvas.getContext('2d')!;
    this.picture = pictures[name];
  }

  async load() {
    const { data, width, height } = await pixels(paletteUrl(this.name));
    this.colours = Array.from({ length: height }, (_, row) =>
      Uint32Array.from({ length: width }, (_, i) => {
        const k = (row * width + i) * 4;
        return pack(data[k]!, data[k + 1]!, data[k + 2]!);
      }),
    );
  }

  protected look(hour: number): Light {
    return this.picture.lights[hour]!;
  }

  isDark(hour: number) {
    const colour = this.colour();
    return colour === 'day' ? Boolean(this.look(hour).dark) : colour === 'black';
  }

  protected paper(hour: number) {
    return this.isDark(hour) ? BLACK : WHITE;
  }

  private read(url: string) {
    let map = this.maps.get(url);
    if (!map) {
      map = pixels(url).then(({ data, width, height }) => {
        const index = new Uint16Array(width * height);
        const zone = new Uint8Array(width * height);
        const layer = new Uint8Array(width * height);
        for (let i = 0; i < index.length; i++) {
          const g = data[i * 4 + 1]!;
          index[i] = data[i * 4]! | ((g & 3) << 8);
          zone[i] = g >> 5 === SKY && hash(i % width, Math.floor(i / width), 11) > 0.9962 ? STAR : g >> 5;
          layer[i] = data[i * 4 + 2]!;
        }
        return { width, height, index, zone, layer };
      });
      this.maps.set(url, map);
    }
    return map;
  }

  /** The drawing has to cover the page both ways. Cells grow until it does. */
  /** `covered` is what the bottom bar hides. */
  async resize(cssWidth: number, cssHeight: number, narrow: boolean, covered: number) {
    let cell = 2;
    let large = false;
    let widest = Infinity;
    if (!this.staged) {
      cssHeight -= covered;
      if (narrow) {
        // The small drawing, just tall enough for the screen: it shows the most of the picture's width.
        cell = Math.max(2, cssHeight / 350);
      } else {
        // Beside the words, at the first scale in whole pixels that fills the height. Nearly all of it shows.
        ({ cell, large } = beside(cssWidth, cssHeight));
        widest = large ? 656 : 525;
      }
    } else if (narrow && cssWidth < 760) cell = Math.max(2, cssHeight / 428);
    else while (cssWidth / cell > 640 || cssHeight / cell > 436) cell++;
    const w = Math.min(widest, Math.ceil(cssWidth / cell));
    const h = Math.ceil(cssHeight / cell);
    if (this.staged) large = w > 512 || h > 348;
    this.left = Math.max(0, cssWidth - w * cell);
    const count = 1 + Math.max(...this.picture.lights.map((l) => l.map ?? 0));
    const ready = await Promise.all(Array.from({ length: count }, (_, i) => this.read(mapUrl(this.name, i, large))));
    this.cell = cell;
    this.narrow = narrow;
    this.ready = ready;
    this.map = ready[0]!;
    this.mapWidth = this.map.width;
    this.mapHeight = this.map.height;
    if (w !== this.width || h !== this.height) this.allocate(w, h);
    this.place(w, h);
    this.invalidate();
  }

  protected place(w: number, h: number) {
    const { mapWidth: mw, mapHeight: mh, picture } = this;
    this.dx =
      w < mw * 0.8 ? clamp(Math.round(w / 2 - mw * picture.focus), w - mw, 0) : Math.round((w - mw) * (w < mw ? 0.9 : 0.5));
    this.dy = Math.round(Math.min(0, h - mh) * picture.keep);
  }

  protected allocate(w: number, h: number) {
    const { canvas } = this;
    this.width = canvas.width = w;
    this.height = canvas.height = h;
    this.image = this.context.createImageData(w, h);
    this.px = new Uint32Array(this.image.data.buffer);
    this.from = new Uint32Array(w * h);
    this.to = new Uint32Array(w * h);
    this.edge = new Float32Array(w * h);
    this.shift = -1;
    this.painted.clear();
    this.grainA = new Float32Array(w * h);
    this.grainB = new Float32Array(w * h);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const k = y * w + x;
        const fine = hash(x >> 3, y >> 3, 5) * 0.2 + hash(x >> 1, y >> 1, 7) * 0.2 + hash(x, y, 9) * 0.18;
        this.grainA[k] = noise(x / 26, y / 26, 3) * 0.42 + fine;
        this.grainB[k] = noise(x / 31, y / 31, 14) * 0.42 + fine;
      }
  }

  /** The broken border: big bites, then blocks, then single cells. It slowly becomes another border. */
  private breakEdges({ hour, next, rain }: Turn) {
    const { width: w, height: h, narrow, edge, grainA, grainB } = this;
    const shift = 0.5 + 0.5 * Math.sin(this.clock * 0.07 + (hour + (next < 0 ? 0 : smooth(rain))) * 1.9);
    if (Math.abs(shift - this.shift) < 0.005) return; // too small a change to see
    this.shift = shift;
    this.edgeRun++;
    const side = narrow ? 5 : 26;
    const top = narrow ? 12 : 22;
    const bottom = narrow ? 14 : 24;
    const left = Math.max(0, this.dx);
    const across = Float32Array.from({ length: w }, (_, x) => smooth((x - left + 4) / side) * smooth((w - x + 3) / side));
    for (let y = 0; y < h; y++) {
      const down = smooth((y + 4) / top) * smooth((h - y + 3) / bottom);
      for (let x = 0, k = y * w; x < w; x++, k++) {
        const solid = across[x]! * down;
        edge[k] =
          solid > 0.9999 ? 1 : solid * 1.12 - (grainA[k]! + (grainB[k]! - grainA[k]!) * shift) * 0.92 - 0.06;
      }
    }
  }

  /** A window cell. The home page has its own rules for these. */
  protected pane(colour: number, cell: number, _hour: number) {
    const x = (cell % this.mapWidth) >> 2;
    const y = Math.floor(cell / this.mapWidth) >> 2;
    return hash(x, y, Math.floor(this.clock / 5 + hash(x, y, 4) * 9)) < 0.92 ? colour : mix(colour, BLACK, 0.45);
  }

  /** Things that move in front of the drawing. They go through `put`, so the next frame can lift them off again. */
  protected extras(_put: (k: number, colour: number) => void, _hour: number) {}

  /** How thick the fog is at every fourth cell on screen. It drifts slowly, so a few times a second is enough. */
  private rollFog() {
    const { clock, mapWidth, mapHeight, dx, width } = this;
    const across = (mapWidth >> 2) + 2;
    const size = across * ((mapHeight >> 2) + 2);
    const here = `${size} ${dx} ${width}`;
    if (this.fogHere === here && Math.abs(clock - this.fogTime) < 0.14) return;
    if (this.fog.length !== size) this.fog = new Float32Array(size);
    this.fogHere = here;
    this.fogAcross = across;
    this.fogTime = clock;
    this.fogRun++;
    const rise = Math.sin(clock * 0.05);
    const first = Math.max(0, -dx >> 2);
    const last = Math.min(across - 1, ((width - dx) >> 2) + 1);
    // Only the rows where the fog can be seen.
    for (let j = (mapHeight * 0.236) >> 2; j < mapHeight * 0.15 + 2; j++)
      for (let i = first; i <= last; i++)
        this.fog[j * across + i] =
          noise((i * 4) / 46 - clock * 0.05, (j * 4) / 13 + rise, 21) * 0.65 + noise((i * 4) / 19 - clock * 0.09, (j * 4) / 7, 22) * 0.35;
  }

  private paint(buffer: Uint32Array, hour: number) {
    const { width: w, height: h, dx, dy, mapWidth: mw, mapHeight: mh, clock, edge, picture } = this;
    const light = this.look(hour);
    const { index, zone, layer } = this.ready[light.map ?? 0]!;
    const lit = this.colours[hour]!;
    const paper = this.paper(hour);
    const beat = Math.floor(clock / 1.7) >> 1;
    const stars = mh * (light.stars ?? 0);
    const fog = light.fog ?? 0;
    const mist = picture.mist ? pack(...picture.mist) : WHITE;
    const pulse = clock * (picture.pulse ?? 1);
    const sun = light.dark ? pack(150, 170, 220) : pack(255, 250, 214);
    const gusts = Math.ceil(mw / GUST);
    if (this.wind.length !== gusts * Math.ceil(mh / GUST)) this.wind = new Float32Array(gusts * Math.ceil(mh / GUST));
    const wind = this.wind;
    for (let j = Math.max(0, Math.floor(-dy / GUST)); j * GUST < Math.min(mh, h - dy); j++)
      for (let i = Math.max(0, Math.floor(-dx / GUST)); i * GUST < Math.min(mw, w - dx); i++)
        wind[j * gusts + i] = noise(i / 9 - clock * 0.32, j / 7 + clock * 0.05, 8);

    const drift = Math.round(Math.sin(clock * 0.045) * 6);
    const last = this.painted.get(buffer);
    const again = last?.hour === hour;
    const sameEdge = again && last.edgeRun === this.edgeRun;
    const sameSky = again && last.drift === drift;
    if (fog) this.rollFog();
    const fogs = this.fog;
    const sameFog = again && last.fogRun === this.fogRun;
    if (again) for (const [k, colour] of last.lifted.reverse()) buffer[k] = colour;
    else buffer.fill(paper);
    for (let y = Math.max(0, dy); y < h && y - dy < mh; y++) {
      const my = y - dy;
      const row = my * mw;
      const wave = Math.sin(my * 0.9 + clock * 1.9) * (0.7 + clamp((my / mh - 0.6) * 5, 0, 1.6));
      const band = fog * clamp((my / mh - 0.236) * 7) * clamp((0.6 - my / mh) * 6);
      let ripple = 0;
      let spark = false;
      for (let x = Math.max(0, dx); x < Math.min(w, dx + mw); x++) {
        const k = y * w + x;
        const e = edge[k]!;
        const u = x - dx;
        const s = row + u;
        const kind = zone[s]!;
        if (
          again &&
          (sameEdge || e === 1) &&
          (kind === 0 || (sameSky && (kind === SKY || (kind === STAR && my >= stars)))) &&
          (band <= 0 || sameFog)
        )
          continue;
        if (e <= 0) {
          buffer[k] = paper;
          continue;
        }
        let c: number;
        if (kind === SKY || kind === STAR) {
          const from = u + drift;
          c = lit[layer[from >= 0 && from < mw ? row + from : s]!]!;
          if (kind === STAR && my < stars) c = mix(c, WHITE, 0.32 + 0.34 * Math.sin(clock * 1.7 + x));
        } else if (kind === WATER) {
          if (!(u & 3) || zone[s - 1] !== WATER) {
            ripple = Math.round(wave + Math.sin(my * 2.3 - clock * 1.1 + u * 0.06));
            spark = hash(u >> 2, my, beat) > 0.986;
          }
          const from = u + ripple;
          c = lit[layer[from >= 0 && from < mw ? row + from : s]!]!;
          if (spark && u & 2) c = mix(c, WHITE, light.dark ? 0.18 : 0.5);
        } else {
          c = lit[index[s]!]!;
          if (kind === LEAF) {
            const gust = wind[Math.floor(my / GUST) * gusts + Math.floor(u / GUST)]! - 0.52;
            if (gust > 0 && DITHER[((my & 3) << 2) | (u & 3)]! < gust * 2.2) c = mix(c, sun, 0.085);
          } else if (kind === WINDOW) c = this.pane(c, s, hour);
          else if (kind === GLOW) c = mix(c, WHITE, 0.07 + 0.07 * Math.sin(pulse + (u + my * 2) / 34));
        }
        if (band > 0 && kind !== GLOW && ((kind !== SKY && kind !== STAR) || my > mh * 0.3)) {
          const at = (my >> 2) * this.fogAcross + (u >> 2);
          const below = at + this.fogAcross;
          const across = (u & 3) * 0.25;
          const upper = fogs[at]! + (fogs[at + 1]! - fogs[at]!) * across;
          const lower = fogs[below]! + (fogs[below + 1]! - fogs[below]!) * across;
          const here = upper + (lower - upper) * (my & 3) * 0.25;
          if (here > 0.42) c = mix(c, mist, Math.min(1, (here - 0.42) * 1.5) * 0.6 * band);
        }
        buffer[k] = e > 0.16 ? c : mix(paper, c, 0.45 + e * 3.4);
      }
    }
    const lifted: Painted['lifted'] = [];
    this.extras((k, colour) => {
      lifted.push([k, buffer[k]!]);
      buffer[k] = colour;
    }, hour);
    this.painted.set(buffer, { hour, edgeRun: this.edgeRun, drift, fogRun: this.fogRun, lifted });
  }

  /** The next light falls over this one in columns of pixel glyphs. */
  private pour({ hour, next, rain }: Turn) {
    const { width: w, height: h, px, from, to } = this;
    const tail = 18;
    const rows = Math.ceil(h / 5);
    const tick = Math.floor(this.clock * 14);
    const before = this.paper(hour);
    const after = this.paper(next);
    const ink = this.isDark(next) ? pack(225, 232, 250) : pack(24, 34, 66);
    for (let col = 0; col * 4 < w; col++) {
      const head = ((rain - hash(col, 1, 31) * 0.42 - noise(col / 9, 2, 8) * 0.1) / 0.48) * (rows + tail);
      for (let row = 0; row < rows; row++) {
        const behind = head - row;
        const x0 = col * 4;
        const y0 = row * 5;
        const x1 = Math.min(w, x0 + 4);
        const y1 = Math.min(h, y0 + 5);
        if (behind < 0 || behind >= tail) {
          const source = behind < 0 ? from : to;
          for (let y = y0; y < y1; y++) for (let k = y * w + x0; k < y * w + x1; k++) px[k] = source[k]!;
          continue;
        }
        const glyph = GLYPHS[(hash(col, row, behind < 2 ? tick : 1 + ((tick + col * 7) >> 4)) * 64) | 0]!;
        const fade = 1 - behind / tail;
        for (let y = y0; y < y1; y++)
          for (let x = x0, k = y * w + x0; x < x1; x++, k++) {
            let c = to[k]!;
            if (x - x0 < 3 && y - y0 < 4 && glyph[(y - y0) * 3 + x - x0])
              c = c === after ? mix(c, ink, fade * 0.42) : mix(c, WHITE, behind < 1.4 ? 0.95 : fade * 0.62);
            px[k] = c;
          }
      }
    }
    if (before === after) return;
    // Bare page turns together with the header, all at once.
    const now = rain > 0.5 ? after : before;
    for (let k = 0; k < px.length; k++) if (from[k] === before && to[k] === after) px[k] = now;
  }

  /** The next drawing breaks open from the middle of an oval, with light along the crack. */
  private openUp(rain: number, { x: cx, y: cy, rx, ry }: NonNullable<Picture['opens']>) {
    const { width: w, height: h, dx, dy, mapWidth: mw, mapHeight: mh, px, from, to, grainA } = this;
    const tick = Math.floor(this.clock * 12);
    const spark = pack(255, 226, 160);
    for (let y = 0, k = 0; y < h; y++)
      for (let x = 0; x < w; x++, k++) {
        const away = Math.hypot(((x - dx) / mw - cx) / rx, ((y - dy) / mh - cy) / ry);
        const age = rain * 1.55 - away * 0.95 - (grainA[k]! - 0.5) * 0.42;
        if (age <= 0) px[k] = from[k]!;
        else px[k] = age < 0.07 && from[k] !== to[k] && hash(x, y, tick) > 0.45 ? mix(to[k]!, spark, 0.85) : to[k]!;
      }
  }

  /** A clean piece of wall behind the words, broken at its edge like the rest. On an upright screen the panels bring their own. */
  protected clearFor(panel: DOMRect, top: number, paper: number) {
    const { width: w, height: h, cell, narrow, px, grainA } = this;
    if (narrow) return;
    if (panel.bottom < top - 80 || panel.top > top + h * cell + 80) return;
    const fade = 20;
    const pad = 7;
    const l = -fade; // the words stand at the left edge, and nothing is left beside them
    const r = (panel.right - this.left) / cell + pad;
    let b = (panel.bottom - top) / cell + pad;
    let t = (panel.top - top) / cell - pad;
    // No crumbs left above it, or under it.
    t -= smooth((0.18 - (panel.top - top) / (h * cell)) / 0.08) * Math.max(0, t + fade);
    b += smooth((0.18 - (1 - (panel.bottom - top) / (h * cell))) / 0.08) * Math.max(0, h + fade - b);
    for (let y = Math.max(0, Math.floor(t - fade)); y < Math.min(h, b + fade); y++)
      for (let x = Math.max(0, Math.floor(l - fade)), k = y * w + x; x < Math.min(w, r + fade); x++, k++) {
        const away = Math.max(l - x, x - r, t - y, y - b);
        const e = away <= 0 ? -1 : smooth(away / fade) * 1.12 - grainA[k]! * 0.92 - 0.06;
        if (e <= 0) px[k] = paper;
        else if (e < 0.14) px[k] = mix(paper, px[k]!, 0.45 + e * 3.8);
      }
  }

  /** Draws the light on screen, or the change between two of them. Returns the colour of the bare page. */
  protected render(m: Turn) {
    this.breakEdges(m);
    if (m.next < 0) {
      this.paint(this.from, m.hour);
      this.px.set(this.from);
      this.turning = '';
      return this.paper(m.hour);
    }
    // Both lights are needed. After the first frame they take turns to repaint.
    const change = `${m.hour}>${m.next}`;
    const both = change !== this.turning;
    this.turning = change;
    this.turn++;
    if (both || this.turn % 2) this.paint(this.from, m.hour);
    if (both || !(this.turn % 2)) this.paint(this.to, m.next);
    const { opens } = this.picture;
    if (opens?.after === m.hour) this.openUp(m.rain, opens);
    else this.pour(m);
    return this.paper(m.rain > 0.5 ? m.next : m.hour);
  }

  show(m: Turn, panels: DOMRect[], top: number) {
    const paper = this.render(m);
    for (const panel of panels) this.clearFor(panel, top, paper);
    this.flush();
  }

  protected flush() {
    const { canvas, cell, width, height } = this;
    canvas.style.left = `${this.left}px`;
    canvas.style.width = `${width * cell}px`;
    canvas.style.height = `${height * cell}px`;
    this.context.putImageData(this.image, 0, 0);
  }

  /** Repaint both lights on the next frame, after a resize or a new page colour. */
  invalidate() {
    this.turning = '';
    this.painted.clear();
  }
}

