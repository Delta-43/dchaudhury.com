// The things that belong to each project. They come in with the section, then
// gather round the opening and stay in front of the screenshot.
import { clamp, easeOut, lerp, pack, ramp, smooth, WHITE, hash } from './maths';
import type { Scene, SpriteName } from './scene';

/** An opening in the wall, in cells. */
export interface Frame {
  l: number;
  t: number;
  r: number;
  b: number;
}

interface Cue {
  hour: number;
  /** How far the objects have come in, and how far they have gathered round the frame. */
  enter: number;
  gather: number;
  /** How many of the section's screenshots have opened, in fractions. */
  shots: number;
  frame: Frame;
}

type Act = (scene: Scene, cue: Cue) => void;

const FLAP = [0, 1, 2, 1];
const RED = pack(224, 36, 52);

/** A share of `enter` for the nth of several things, so they follow one another. */
const follow = (enter: number, n: number, of: number, lag = 0.5) => easeOut((enter - (n / of) * lag) / (1 - lag));

/** Keeps a sprite whole at the side edges of the page. */
const inside = (scene: Scene, x: number, width: number) => Math.min(Math.max(x, 2), scene.width - width - 3);

/** A small idle movement. */
const sway = (scene: Scene, speed: number, n: number, size: number) => Math.sin(scene.clock * speed + n * 1.3) * size;

/** MTG Azor: the sphinx flies in over the city and deals its cards. */
const azor: Act = (scene, { hour, enter, gather, frame }) => {
  const { dx, dy, mapWidth, mapHeight, narrow, clock } = scene;
  const name: SpriteName = narrow ? 'sphinxSmall' : 'sphinx';
  const { width, height } = scene.sprite(name);
  const come = easeOut(enter);
  const hover = { x: dx + mapWidth * 0.5 - width / 2, y: Math.max(-6, dy + mapHeight * 0.36 - height * 0.62) };
  const above = frame.t + 10 - height * 0.77;
  // In a short window it sits lower, and further out, to keep its head on the page.
  const perch = { x: frame.l - width * (narrow ? 0.04 : above < 0 ? 0.42 : 0.3), y: Math.max(0, above) };
  const x = lerp(lerp(scene.width + 12, hover.x, come), perch.x, gather) + sway(scene, 0.5, 0, 2);
  const y = lerp(hover.y - (1 - come) * 22, perch.y, gather) + sway(scene, 1.6, 1, 2.2);

  const rim = [
    [-0.055, 0.46],
    [-0.055, 0.82],
    [1.03, 0.22],
    [1.04, 0.52],
    [1.03, 0.82],
  ] as const;
  const palace = { x: dx + mapWidth * 0.4775, y: dy + mapHeight * 0.42 };
  rim.forEach(([rx, ry], n) => {
    const dealt = follow((enter - 0.35) / 0.65, n, rim.length);
    if (dealt < 0.02 || (narrow && n < 2)) return;
    const turn = clock * 0.2 + (n / rim.length) * Math.PI * 2;
    const small = narrow || (Math.sin(turn) < 0 && gather < 0.5);
    const card = scene.sprite('card', small ? 1 : 0);
    const orbit = { x: palace.x + Math.cos(turn) * mapWidth * 0.17, y: palace.y + Math.sin(turn) * mapHeight * 0.06 };
    const edge = { x: lerp(frame.l, frame.r, rx), y: lerp(frame.t, frame.b, ry) };
    const cx = lerp(x + width * 0.15, lerp(orbit.x, edge.x, gather), dealt);
    const cy = lerp(y + height * 0.7, lerp(orbit.y, edge.y, gather), dealt) - Math.sin(dealt * Math.PI) * 22;
    const held = narrow ? scene.width - card.width * 0.55 : inside(scene, cx - card.width / 2, card.width);
    const left = lerp(cx - card.width / 2, held, gather);
    scene.blit(hour, 'card', left, cy - card.height / 2 + sway(scene, 0.9, n, 2), { frame: small ? 1 : 0 });
  });
  scene.blit(hour, name, x, y, { frame: FLAP[Math.floor(clock * 5) % 4] });
};

/** Item Tracker: access cards hang in on their lanyards, and stay. */
const items: Act = (scene, { hour, enter, gather, frame }) => {
  const { width, height, narrow } = scene;
  const places = [
    { rx: 0.34, ry: 0, fx: 0.1, fy: 0.5, size: 1 },
    { rx: 1.02, ry: 0.08, fx: 0.34, fy: 0.1, size: 0 },
    { rx: 1.02, ry: 0.5, fx: 0.62, fy: 0.34, size: 0 },
    { rx: 0.52, ry: 0, fx: 0.9, fy: 0.16, size: 1 },
  ];
  places.forEach(({ rx, ry, fx, fy, size }, n) => {
    if (narrow && n > 1) return;
    const index = narrow ? 1 : size;
    const card = scene.sprite('access', index);
    const drop = follow(enter, n, places.length);
    const rim = inside(scene, lerp(frame.l, frame.r, rx) - card.width * 0.4, card.width + 3);
    const x = lerp(lerp(frame.l - 10, width - card.width, fx), rim, gather);
    const hang = lerp(frame.t, frame.b, ry) - (ry ? 12 : card.height * 0.8);
    const y = lerp(lerp(8, height * 0.6, fy), hang, gather);
    scene.blit(hour, 'access', x + sway(scene, 0.7, n, 2.4), lerp(-card.height - 8, y, drop), { frame: index });
  });
};

/** Pebble: a note is spoken to the watch and flies off. The planes keep off the first steps of the workflow. */
const pebble: Act = (scene, { hour, enter, gather, frame }) => {
  const { dy, mapHeight, narrow, clock } = scene;
  const { width, height } = scene.sprite('watch');
  const x = frame.l - width * (narrow ? 0.02 : 0.74);
  const floor = Math.min(scene.height - 8, narrow ? frame.b + height - 2 : Math.max(frame.b + 2, dy + mapHeight * 0.89));
  const y = floor - height + (1 - easeOut(enter * 1.25)) * (height + 26);
  // On a phone the planes leave under the screenshot, on a wide page over it.
  const exit = narrow ? { x: scene.width + 8, y: y - 10 } : { x: frame.r + 14, y: frame.t - 6 };
  const over = narrow ? { x: frame.l + scene.width * 0.6, y: y + 26 } : { x: frame.l - 60, y: frame.t - 115 };
  const end = {
    x: lerp(scene.width + 8, exit.x, gather),
    y: lerp(dy + mapHeight * 0.36, exit.y, gather),
  };
  // Scrolling sends them out from behind the watch, and calls them back.
  const launched = smooth(ramp(enter, 0.55, 1));
  for (let n = 0; n < 3; n++) {
    const t = ((clock * 0.075 + n / 3) % 1) * launched;
    if (t < 0.03 || t > 0.96) continue;
    const start = { x: x + width * 0.5, y: y + 20 };
    const bend = {
      x: lerp(lerp(start.x, end.x, 0.4), over.x, gather),
      y: lerp(Math.min(start.y, end.y) - 34, over.y, gather),
    };
    const s = 1 - t;
    scene.blit(
      hour,
      'plane',
      s * s * start.x + 2 * s * t * bend.x + t * t * end.x,
      s * s * start.y + 2 * s * t * bend.y + t * t * end.y + Math.sin(t * 15 + n) * 1.6,
      { frame: t < 0.3 ? 0 : t < 0.66 ? 1 : 2 },
    );
  }
  scene.blit(hour, 'watch', x, y, { floor });
};

/**
 * Workshops. The three hummingbirds are from the Guided Coding slides: one
 * dashboard built three times, so one bird as an outline, a wireframe and an
 * engraving. They leave when the quiz opens. The ducks stay on the river, in
 * front of the clean wall behind the words. On a phone the words pass over them.
 */
const workshops: Act = (scene, cue) => {
  if (scene.narrow) ducks(scene, cue);
  hummingbirds(scene, cue);
};

const ducks: Act = (scene, { hour, enter, gather }) => {
  const { narrow, clock } = scene;
  const family: [SpriteName, number][] = [
    ['drake', 9],
    ['hen', 10],
    ['duckling', 6],
    ['duckling', 8],
    ['ducklingBack', 6],
    ['duckling', 0],
  ];
  const swimmers = family.slice(0, narrow ? 4 : 6);
  // They swim aside when a screenshot opens, clear of its caption.
  const start = narrow ? 10 : scene.width * lerp(0.36, 0.07, gather);
  // With a screenshot open they close up, and swim lower when the words come near.
  const close = narrow ? 1 : lerp(1, 0.4, gather);
  const length = swimmers.reduce((sum, [name, gap]) => sum + scene.sprite(name).width + gap, 0);
  const shore = scene.shore(narrow ? 2 : scene.width * 0.07, (narrow ? 10 : scene.width * 0.36) + length + 8) - 3;
  const room = narrow ? 0 : clamp(scene.wordsEnd + 6 + scene.sprite('drake').height - shore, 0, 9);
  const water = shore + room;
  let x = start + sway(scene, 0.12, 0, 7);
  swimmers.forEach(([name, gap], n) => {
    const { width, height } = scene.sprite(name);
    const at = lerp(scene.width + 14 + n * 10, x, follow(enter, n, 6, 0.35));
    const y = water + (n % 2) * 2 + sway(scene, 1.5, n, 0.8);
    scene.blit(hour, name, at, y - height, { behindTrees: true });
    for (let i = -4; i < width + 8; i++) {
      const ripple = Math.sin(i * 0.55 - clock * 3 + n);
      if (ripple > 0.15) scene.dot(at + i, y + (ripple > 0.75 ? 1 : 0), WHITE, 0.34);
    }
    x += width + gap * close;
  });
};

const hummingbirds: Act = (scene, { hour, enter, gather, shots, frame }) => {
  const { dy, mapHeight, narrow, clock } = scene;
  // Once the second screenshot of the section starts to open, they dart away.
  const gone = easeOut((shots - 1) * 1.6);
  if (gone >= 1) return;
  const birds: { name: SpriteName; sky: [number, number]; rim: [number, number]; flip: boolean }[] = [
    { name: 'birdLine', sky: [0.47, 0.26], rim: [0.08, 0.36], flip: false },
    { name: 'birdWire', sky: [0.66, 0.16], rim: [0.42, 0.42], flip: false },
    { name: 'birdFull', sky: [0.86, 0.24], rim: [0.94, 0.2], flip: true },
  ];
  const points = birds.map(({ name, sky, rim, flip }, n) => {
    const { width, height } = scene.sprite(name);
    const come = follow(enter, n, birds.length);
    // Hover, then jump a few cells to the side, as hummingbirds do.
    const beat = Math.floor(clock * 0.55 + n * 0.37);
    const jump = smooth(((clock * 0.55 + n * 0.37) % 1) * 5);
    const dart = (axis: number) => lerp(hash(beat, n, axis), hash(beat + 1, n, axis), jump) - 0.5;
    const air = { x: scene.width * sky[0], y: Math.max(height * 0.6, dy + mapHeight * sky[1]) };
    // They hover on the top edge; the second number is how much of the bird stands above it.
    const edge = {
      x: inside(scene, lerp(frame.l, frame.r, rim[0]) - width / 2, width + 8) + width / 2 + (narrow ? 0 : 4),
      // A phone has room for two of them above the screenshot. The middle one hovers under it.
      y:
        narrow && n === 1
          ? frame.b + height * 0.5 + 8
          : Math.max(height * 0.5 + 5, frame.t - (narrow ? height * 0.5 + 4 : height * rim[1])),
    };
    const x = lerp(lerp(-width, air.x, come), edge.x, gather) + dart(3) * (narrow ? 6 : 12);
    const y = lerp(air.y - (1 - come) * 40, edge.y, gather) + dart(4) * 9 + sway(scene, 3, n, 1);
    return {
      name,
      width,
      height,
      flip: flip && gather > 0.5,
      x: x + gone * (scene.width * 0.9),
      y: y - gone * 90,
    };
  });
  // The dashed flight path that links them on the slides. It is drawn from bird to bird, and wiped the same way.
  const drawn = ramp(enter, 0.8, 1) * 2;
  const wiped = ramp(shots, 1, 1.15) * 2;
  if (!narrow && drawn > 0 && wiped < 2)
    for (let n = 0; n < 2; n++) {
      const a = points[n]!;
      const b = points[n + 1]!;
      const steps = Math.round(Math.hypot(b.x - a.x, b.y - a.y));
      for (let i = 34; i < steps - 34; i++)
        if (n + i / steps < drawn && n + i / steps >= wiped && (i + Math.floor(clock * 9)) % 8 < 4)
          scene.dot(lerp(a.x, b.x, i / steps), lerp(a.y, b.y, i / steps) + Math.sin((i / steps) * Math.PI) * 14, RED);
    }
  points.forEach(({ name, width, height, x, y, flip }, n) =>
    scene.blit(hour, name, x - width / 2, y - height / 2, {
      frame: FLAP[Math.floor(clock * 16 + n) % 4],
      flip,
      lineArt: n < 2,
    }),
  );
};

export const cast: (Act | undefined)[] = [undefined, azor, items, pebble, workshops];

/** Drawn last, over the wall that is cleared for the words. Wide pages only. */
export const front: (Act | undefined)[] = [undefined, undefined, undefined, undefined, ducks];
