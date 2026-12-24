// The drawings behind the pages. Each file holds colour numbers and not colours,
// so a light is a row of a palette and not another picture.
const files = import.meta.glob<string>('../../assets/pictures/*.{webp,png}', {
  eager: true,
  query: '?url',
  import: 'default',
});

export interface Light {
  /** The drawing it belongs to, for a picture that has more than one. */
  map?: number;
  /** Dark lights turn the page black. */
  dark?: boolean;
  /** How far down the stars come out, as a share of the height. */
  stars?: number;
  /** How thick the moving fog is, from 0 to 1. */
  fog?: number;
  /** How many of the windows have a light on, from 0 to 1. */
  lamps?: number;
}

export interface Picture {
  lights: Light[];
  /** The column that stays in view on an upright screen, and the row that does when the window is low. */
  focus: number;
  keep: number;
  /** Colour of the fog. */
  mist?: [number, number, number];
  /** How fast screens and cells glow. */
  pulse?: number;
  /** The change after this light is an opening, from this oval outwards, in shares of the drawing. */
  opens?: { after: number; x: number; y: number; rx: number; ry: number };
}

export const pictures = {
  warsaw: {
    lights: [{}, {}, {}, { lamps: 0.08 }, { dark: true, lamps: 0.62 }, { dark: true, lamps: 0.5, stars: 0.55 }],
    focus: 0.462,
    keep: 1,
  },
  work: {
    lights: [{}, { dark: true }, { dark: true, stars: 0.3 }],
    focus: 0.62,
    keep: 0.6,
  },
  arena: {
    lights: [{ dark: true }, { map: 1, dark: true, stars: 0.2 }, { map: 1, dark: true, stars: 0.2 }, {}],
    focus: 0.65,
    keep: 0.95,
    opens: { after: 1, x: 0.652, y: 0.505, rx: 0.235, ry: 0.125 },
  },
  upcoming: {
    lights: [{ fog: 1 }, { fog: 0.5 }, {}],
    focus: 0.66,
    keep: -0.12,
    mist: [206, 206, 212],
  },
  homelab: { lights: [{ dark: true }, { dark: true }, { dark: true }], focus: 0.6, keep: 0.6, pulse: 0.8 },
  research: {
    lights: [{ dark: true }, { map: 1, dark: true }, { map: 2, dark: true }],
    focus: 0.62,
    keep: 0.5,
    pulse: 0.9,
  },
  teaching: { lights: [{}, {}, { dark: true }], focus: 0.56, keep: 0.7, pulse: 0.7 },
  cv: { lights: [{}, {}, {}], focus: 0.56, keep: 0.7 },
  lost: { lights: [{ dark: true, fog: 1 }], focus: 0.66, keep: 0.1, mist: [168, 172, 200] },
} satisfies Record<string, Picture>;

export type PictureName = keyof typeof pictures;

const address = (file: string) => {
  const url = files[`../../assets/pictures/${file}`];
  if (!url) throw new Error(`No picture file ${file}`);
  return url;
};

/** Each drawing comes in two sizes: for windows up to 512 cells wide, and for larger ones. */
export const mapUrl = (name: PictureName, map: number, large: boolean) => {
  const sizes = name === 'warsaw' ? [512, 640] : [525, 656];
  return address(`${name}-${map}-${sizes[large ? 1 : 0]}.webp`);
};

export const paletteUrl = (name: PictureName) => address(`${name}-pal.png`);
