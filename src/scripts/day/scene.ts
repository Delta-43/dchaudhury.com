// The home page: Warsaw from the Praga bank, with the traffic on the bridge, the
// windows that light up, the creatures, and the openings in front of the screenshots.
import objects from '../../data/objects.json';
import objectsUrl from '../../assets/day/objects.png?url';
import { Field, LEAF, WINDOW, pixels, type PageColour } from './field';
import { BLACK, WHITE, clamp, hash, lerp, mix, noise, pack, smooth } from './maths';
import type { Moment } from './timeline';
import { cast, front, type Frame } from './cast';

/** The colour of the light on the creatures, from dawn to night. */
const TINT: [number, number, number][] = [
  [0.98, 0.9, 0.9],
  [1, 1, 0.98],
  [1.03, 1.02, 1],
  [1.08, 0.96, 0.78],
  [0.95, 0.74, 0.76],
  [0.55, 0.6, 0.82],
];

// The bridge deck runs from here to the right edge, in shares of the map width.
const BRIDGE = 0.667;

const LAMPS = [pack(255, 206, 96), pack(255, 224, 140), pack(255, 184, 84)];

export type SpriteName = keyof typeof objects;

/** The windows of one drawing: the number of the window in each cell, and where each one is. Number 0 is no window. */
interface Windows {
  pane: Uint16Array;
  places: { x: number; y: number }[];
}

interface Blit {
  frame?: number;
  flip?: boolean;
  /** The sprite rises from behind the trees: nothing is drawn below this row. */
  floor?: number;
  /** Treetops cover the sprite. */
  behindTrees?: boolean;
  /** A white line drawing turns dark where it crosses white paper. */
  lineArt?: boolean;
}

export class Scene extends Field {
  /** The lowest row that the words of this section reach. */
  wordsEnd = 0;
  protected override readonly staged = true;

  private rubble!: Float32Array;
  private atlas!: ImageData;
  private windows = new Map<Uint8Array, Windows>();
  private numbers: Uint16Array = new Uint16Array(0);
  /** For each window on the first page: how bright its lamp is, from 0 to 1. */
  private glow = new Float32Array(0);
  private inView: number[] = [];
  private shoreKey = '';
  private shoreRow = 0;

  constructor(canvas: HTMLCanvasElement, colour: () => PageColour) {
    super(canvas, colour, 'warsaw');
  }

  override async load() {
    [this.atlas] = await Promise.all([pixels(objectsUrl), super.load()]);
  }

  protected override place(w: number, h: number) {
    const { mapWidth: mw, mapHeight: mh, narrow } = this;
    this.dx = narrow ? Math.round(w / 2 - mw * this.picture.focus) : Math.round(0.95 * w - mw * 0.902);
    this.dy = h - mh + (narrow ? 6 : clamp(Math.round((mh - h) / 4), 0, 16));
  }

  protected override allocate(w: number, h: number) {
    super.allocate(w, h);
    this.rubble = new Float32Array(w * h);
    for (let y = 0, k = 0; y < h; y++)
      for (let x = 0; x < w; x++, k++)
        this.rubble[k] = noise(x / 15, y / 15, 23) * 0.42 + hash(x >> 2, y >> 2, 24) * 0.4 + hash(x >> 1, y >> 1, 25) * 0.18;
  }

  /** Numbers the windows of the drawing. Cells that touch are one window. */
  private numberWindows(): Windows {
    const { zone, width } = this.map;
    let found = this.windows.get(zone);
    if (found) return found;
    found = { pane: new Uint16Array(zone.length), places: [{ x: 0, y: 0 }] };
    for (let first = 0; first < zone.length; first++) {
      if (zone[first] !== WINDOW || found.pane[first]) continue;
      const cells = [first];
      found.pane[first] = found.places.length;
      for (const k of cells)
        for (const o of [k - 1, k + 1, k - width, k + width])
          if (zone[o] === WINDOW && !found.pane[o]) {
            found.pane[o] = found.places.length;
            cells.push(o);
          }
      found.places.push({ x: first % width, y: Math.floor(first / width) });
    }
    this.windows.set(zone, found);
    return found;
  }

  /** Finds the windows that nothing covers on the first page. */
  findWindows(words: DOMRect) {
    const { dx, dy, width, narrow } = this;
    const { pane, places } = this.numberWindows();
    const left = narrow ? 8 : words.right / this.cell + 30;
    const floor = narrow ? (words.top + scrollY - this.top) / this.cell - 12 : Infinity;
    const right = width - (narrow ? 8 : 28);
    this.numbers = pane;
    this.glow = new Float32Array(places.length);
    this.inView = places.flatMap(({ x, y }, id) =>
      id > 0 && x + dx > left && x + dx < right && y + dy > 14 && y + dy < floor ? [id] : [],
    );
  }

  /** Lights a share of the windows in view. Each one is slow or quick to answer, so they never switch all at once. */
  light(shares: number[], at: number) {
    for (const id of this.inView) {
      const week = clamp(at + hash(id, 2, 43) * 0.45, 0, shares.length - 1);
      const now = Math.floor(week);
      // A window keeps its place in the queue for a while, so most lights stay on from one week to the next.
      const place = (w: number) => (hash(id, 1, 43) + w * 0.09) % 1;
      const on = (w: number) => (place(w) < (shares[w] ?? 0) ? 1 : 0);
      this.glow[id] = lerp(now ? on(now - 1) : 0, on(now), clamp((week - now) * 6));
    }
  }

  protected override pane(colour: number, cell: number, hour: number) {
    const id = this.numbers[cell]!;
    const lamp = LAMPS[id % 3]!;
    if (hour === 0) return mix(mix(colour, pack(52, 60, 88), 0.34), lamp, this.glow[id]!);
    const { lamps = 0, dark } = this.look(hour);
    if (!lamps) return colour;
    // Somebody comes home, somebody goes to bed.
    const turn = Math.floor(this.clock / 14 + hash(id, 4, 43));
    if (hash(id, turn, 44) < lamps) return mix(colour, lamp, 0.72 + 0.28 * hash(id, 5, 43));
    return dark ? mix(colour, BLACK, 0.22) : colour;
  }

  /** Whether a point on the page, in CSS pixels from the canvas corner, is over the skyline. */
  overCity(x: number, y: number) {
    const row = y / this.cell - this.dy;
    return row > this.mapHeight * 0.28 && row < this.mapHeight * 0.72 && x / this.cell > this.dx;
  }

  /** Cars on the Świętokrzyski Bridge, with headlights after sunset, and two aircraft beacons. */
  protected override extras(put: (k: number, colour: number) => void, hour: number) {
    const { width: w, height: h, dx, dy, mapWidth: mw, mapHeight: mh, clock, edge } = this;
    const { zone } = this.map;
    const dark = this.look(hour).dark;
    const paintwork = [pack(40, 48, 66), pack(224, 226, 222), pack(170, 52, 44)];
    for (let n = 0; n < 11; n++) {
      const right = n % 2 === 1;
      const speed = (right ? 1 : -1) * (0.018 + hash(n, 2, 61) * 0.012);
      const along = (hash(n, 1, 61) + clock * speed + 999) % 1;
      const x = Math.round((BRIDGE + along * (1 - BRIDGE)) * mw + dx);
      const deck = ((lerp(930, 1098, along ** 1.15) * 0.4969 + 160) / 874) * mh;
      const y = Math.round(deck + dy - (right ? 0 : 1));
      if (x < 1 || x >= w - 1 || y < 0 || y >= h) continue;
      const k = y * w + x;
      if (edge[k]! < 0.2 || zone[(y - dy) * mw + x - dx] === LEAF) continue;
      const colour = dark ? (right ? pack(255, 92, 70) : pack(255, 244, 214)) : paintwork[n % 3]!;
      put(k, colour);
      if (!dark) put(k + 1, colour);
    }
    if (!dark || clock % 2.4 >= 1.5) return;
    for (const [u, v] of [[2298, 506], [937, 334]] as const) {
      const x = Math.round((u / 2576) * mw + dx);
      const y = Math.round(((v * 0.4969 + 160) / 874) * mh + dy);
      const k = y * w + x;
      if (x > 1 && x < w - 1 && y > 0 && y < h && edge[k]! > 0.2) {
        put(k, pack(255, 72, 62));
        put(k - 1, pack(255, 72, 62));
      }
    }
  }

  /** The wall falls away from the middle of the frame outwards, and loose pieces drop. */
  private breach(frame: Frame, open: number, paper: number) {
    const { width: w, height: h, px, rubble, grainB } = this;
    const rim = this.narrow ? 7 : 15;
    const reach = smooth(open) * 1.16;
    const ragged = smooth((open - 0.45) / 0.55);
    const cx = (frame.l + frame.r) / 2;
    const cy = (frame.t + frame.b) / 2;
    const halfW = (frame.r - frame.l) / 2;
    const halfH = (frame.b - frame.t) / 2;
    const loose: [x: number, y: number, age: number, colour: number][] = [];
    for (let y = Math.max(0, frame.t - rim); y < Math.min(h, frame.b + rim); y++)
      for (let x = Math.max(0, frame.l - rim), k = y * w + x; x < Math.min(w, frame.r + rim); x++, k++) {
        const ax = Math.abs(x + 0.5 - cx) - halfW;
        const ay = Math.abs(y + 0.5 - cy) - halfH;
        const outside = Math.max(ax, ay);
        if (outside < 0) {
          const age = reach - (0.56 * Math.max(1 + ax / halfW, 1 + ay / halfH) + 0.44 * rubble[k]!);
          if (age > 0) {
            if (age < 0.2 && !(x & 1) && !(y & 1) && hash(x >> 1, y >> 1, 71) > 0.72) loose.push([x, y, age, px[k]!]);
            px[k] = open < 1 && age < 0.035 ? paper : 0;
          } else if (age > -0.05 && rubble[k]! > 0.42) px[k] = mix(px[k]!, pack(8, 10, 20), 0.5 + age * 8);
        } else if (ragged > 0) {
          const e = smooth(outside / rim) * 1.12 - grainB[k]! * 0.92 - 0.06 + (1 - ragged) * 1.3;
          if (e <= 0) px[k] = paper;
          else if (e < 0.12) px[k] = mix(paper, px[k]!, 0.45 + e * 4.5);
        }
      }
    for (const [x0, y0, age, colour] of loose) {
      const size = age < 0.1 ? 2 : 1;
      const x = Math.round(x0 + (hash(x0, y0, 72) - 0.5) * age * 60);
      const y = Math.round(y0 + age * age * 1900);
      for (let j = 0; j < size; j++)
        for (let i = 0; i < size; i++) if (x + i >= 0 && x + i < w && y + j < h) px[(y + j) * w + x + i] = colour;
    }
  }

  /** The lowest row of open water in front of the treetops between two columns. */
  shore(from: number, to: number) {
    const { dx, dy, mapWidth: mw, mapHeight: mh, map } = this;
    const key = `${Math.round(from)},${Math.round(to)},${dx},${dy},${mw}`;
    if (key === this.shoreKey) return this.shoreRow;
    const tops: number[] = [];
    for (let x = Math.max(0, Math.round(from - dx)); x < Math.min(mw, to - dx); x++) {
      let y = Math.round(mh * 0.8);
      while (y < mh - 1 && map.zone[y * mw + x] !== LEAF) y++;
      tops.push(y);
    }
    tops.sort((a, b) => a - b);
    this.shoreKey = key;
    this.shoreRow = (tops[Math.floor(tops.length * 0.12)] ?? Math.round(mh * 0.85)) + dy;
    return this.shoreRow;
  }

  sprite(name: SpriteName, frame = 0) {
    const frames = objects[name];
    const [, , width, height] = frames[Math.min(frame, frames.length - 1)] as [number, number, number, number];
    return { width, height };
  }

  blit(hour: number, name: SpriteName, atX: number, atY: number, options: Blit = {}) {
    const { width: w, height: h, px, atlas, rubble, dx, dy, mapWidth: mw } = this;
    const { frame = 0, flip = false, floor = Infinity, behindTrees = false, lineArt = false } = options;
    const frames = objects[name];
    const [sx, sy, sw, sh] = frames[Math.min(frame, frames.length - 1)] as [number, number, number, number];
    const [r, g, b] = lineArt ? [1, 1, 1] : TINT[hour]!;
    const x0 = Math.round(atX);
    const y0 = Math.round(atY);
    for (let j = Math.max(0, -y0); j < sh && y0 + j < h; j++) {
      const y = y0 + j;
      for (let i = Math.max(0, -x0); i < sw && x0 + i < w; i++) {
        const x = x0 + i;
        const s = ((sy + j) * atlas.width + sx + (flip ? sw - 1 - i : i)) * 4;
        if (!atlas.data[s + 3]) continue;
        const k = y * w + x;
        if (y > floor - rubble[k]! * 5) continue;
        if (behindTrees && this.map.zone[(y - dy) * mw + x - dx] === LEAF) continue;
        if (lineArt && px[k] === WHITE && atlas.data[s + 1]! > 150) px[k] = pack(28, 37, 65);
        else px[k] = pack(atlas.data[s]! * r, atlas.data[s + 1]! * g, atlas.data[s + 2]! * b);
      }
    }
  }

  /** One loose cell, blended into what is there. Transparent cells stay open. */
  dot(x: number, y: number, colour: number, strength = 1) {
    const i = Math.round(x);
    const j = Math.round(y);
    if (i < 0 || j < 0 || i >= this.width || j >= this.height) return;
    const k = j * this.width + i;
    this.px[k] = this.px[k] === 0 || strength >= 1 ? colour : mix(this.px[k]!, colour, strength);
  }

  draw(m: Moment, frames: Frame[], sectionFrames: (Frame | undefined)[], panels: DOMRect[], top: number) {
    const paper = this.render(m);
    if (m.demo >= 0 && m.open > 0) this.breach(frames[m.demo]!, m.open, paper);
    const act = (acts: typeof cast) =>
      sectionFrames.forEach((frame, i) => {
        const enter = this.narrow ? Math.min(m.enter[i]!, m.gather[i]!) : m.enter[i]!;
        if (frame && enter > 0.005)
          acts[i]?.(this, { hour: i, enter, gather: smooth(m.gather[i]!), shots: m.shots[i]!, frame });
      });
    act(cast);
    this.wordsEnd = ((panels[m.hour]?.bottom ?? 0) - top) / this.cell;
    for (const panel of panels) this.clearFor(panel, top, paper);
    if (!this.narrow) act(front);
    this.flush();
  }
}
