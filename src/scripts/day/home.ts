import type { Frame } from './cast';
import { Lights } from './lights';
import { easeOut, lerp, ramp, smooth } from './maths';
import { Name } from './name';
import { Scene } from './scene';
import { plain, play } from './stage';
import { Timeline, settled } from './timeline';

const CAPTION = 38; // height of the caption line under a screenshot, in CSS pixels
const MARGIN = 44;

play((colour, redraw) => {
  const root = document.documentElement;
  const all = <T extends HTMLElement>(selector: string) => [...document.querySelectorAll<T>(selector)];
  const sections = all('[data-light]');
  const panels = all('.panel');
  const demos = all('.demo');
  const languages = all('#rail li');

  const scene = new Scene(document.querySelector<HTMLCanvasElement>('#field')!, colour);
  const timeline = new Timeline(sections, all('.cue'));
  const name = new Name();
  const lights = new Lights(scene, redraw);

  let frames: Frame[] = [];
  let sectionFrames: (Frame | undefined)[] = [];
  let shownHour = -1;
  let shownDemo = -1;

  /** Each screenshot gets the largest frame that fits beside the words, on whole cells. */
  function place(top: number) {
    const { cell, narrow } = scene;
    const left = narrow ? 14 : document.querySelector('#azor .panel')!.getBoundingClientRect().right + MARGIN;
    const right = root.clientWidth - (narrow ? 14 : MARGIN);
    const upper = top + (narrow ? 26 : 30);
    const lower = top + scene.height * cell - (narrow ? 60 : 46);
    const sizes = demos.map((demo) => {
      const ratio = Number(demo.dataset.ratio);
      const lead = narrow ? 0 : Number(demo.dataset.lead ?? 0) * cell;
      const tail = narrow ? 0 : Number(demo.dataset.tail ?? 0) * cell;
      const width = Math.min(
        (right - left - lead - tail) * (narrow ? 1 : 0.92),
        (lower - upper) * (narrow ? 1 : 0.86) * ratio,
        940,
      );
      return { width, height: width / ratio + CAPTION, lead, tail };
    });
    const home = demos.map((demo) => sections.findIndex((s) => s.contains(demo)));
    frames = sizes.map(({ width, height, lead, tail }, i) => {
      // Screenshots of one section share a left edge, so the objects in front of them can stay put.
      const widest = Math.max(...sizes.filter((_, n) => home[n] === home[i]).map((s) => s.width));
      const x = narrow ? lerp(left, right - width, 0.5) : lead ? right - tail - widest : lerp(left, right - tail - widest, 0.6);
      const y = upper + Math.max(0, (lower - upper - height) * (narrow ? 0.3 : 0.5));
      return {
        l: Math.round(x / cell),
        t: Math.round((y - top) / cell),
        r: Math.round((x + width) / cell),
        b: Math.round((y - top + height) / cell),
      };
    });
    demos.forEach((demo, i) => {
      const { l, t, r, b } = frames[i]!;
      demo.style.left = `${l * cell}px`;
      demo.style.top = `${t * cell + top}px`;
      demo.style.width = `${(r - l) * cell}px`;
      demo.style.height = `${(b - t) * cell}px`;
    });
    sectionFrames = sections.map((_, s) => {
      const own = frames.filter((_, i) => home[i] === s);
      if (!own.length) return undefined;
      return {
        l: Math.min(...own.map((f) => f.l)),
        t: Math.min(...own.map((f) => f.t)),
        r: Math.max(...own.map((f) => f.r)),
        b: Math.max(...own.map((f) => f.b)),
      };
    });
  }

  /**
   * A wide screenshot holds still on its first steps, moves, and holds still on
   * its last ones. The inset comes up at the end, beside them.
   */
  function pan(demo: HTMLElement, { l, r }: Frame, at?: number) {
    const image = demo.querySelector<HTMLElement>('.wide')!;
    const inset = demo.querySelector<HTMLElement>('.inset');
    if (at === undefined) {
      image.style.transform = '';
      if (inset) inset.style.transform = '';
      return;
    }
    const width = (r - l) * scene.cell;
    const full = (width / Number(demo.dataset.ratio)) * Number(demo.dataset.wide);
    const x = lerp(width * 0.085, width * 0.97 - full, smooth(ramp(at, 0.22, 0.66)));
    image.style.transform = `translateX(${x.toFixed(1)}px)`;
    if (inset) inset.style.transform = `translateY(${((1 - easeOut(ramp(at, 0.64, 0.8))) * 125).toFixed(1)}%)`;
  }

  /** The page colour and the language list follow the hour on screen. */
  function announce(hour: number) {
    root.dataset.theme = scene.isDark(hour) ? 'dark' : 'light';
    if (hour === shownHour) return;
    shownHour = hour;
    const used = sections[hour]!.dataset.langs!.split(' ');
    for (const item of languages) item.classList.toggle('on', used.includes(item.textContent!.trim()));
  }

  return {
    field: scene,
    measure(top, view) {
      place(top);
      lights.measure(document.querySelector('#top .panel')!.getBoundingClientRect());
      timeline.measure(view);
    },
    draw(y, still, moved, top) {
      if (moved) name.update(still);
      lights.update(still);
      const moment = still ? settled(timeline.at(y)) : timeline.at(y);
      announce(moment.next >= 0 && moment.rain > 0.5 ? moment.next : moment.hour);
      if (moment.demo !== shownDemo) {
        demos[shownDemo]?.classList.remove('on');
        demos[moment.demo]?.classList.add('on');
        shownDemo = moment.demo;
      }
      const shown = demos[moment.demo];
      if (shown?.dataset.wide) pan(shown, frames[moment.demo]!, still ? undefined : moment.pan);
      scene.draw(moment, frames, sectionFrames, panels.map((p) => p.getBoundingClientRect()), top);
    },
  };
}).catch(plain);
