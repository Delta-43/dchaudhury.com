// The windows on the first page: the more GitHub contributions in a week, the
// more of them are lit. The billboard says which week it is. The weeks play one
// after another, and a pointer over the skyline or the bars picks one.
import { clamp, ramp } from './maths';
import type { Scene } from './scene';

const SECONDS = 2.6;
/** The last week stays on for this many turns before the weeks start again. */
const REST = 3;
/** The busiest week lights this share of the windows. */
const FULL = 0.86;

export class Lights {
  private board = document.querySelector<HTMLElement>('#board')!;
  private count = this.board.querySelector<HTMLElement>('b')!;
  private unit = this.board.querySelector<HTMLElement>('.unit')!;
  private dates = this.board.querySelector<HTMLElement>('.dates')!;
  private bars = [...this.board.querySelectorAll<HTMLElement>('li')];
  private chart = this.board.querySelector<HTMLElement>('ol')!;
  private words = document.querySelector<HTMLElement>('#top .panel')!;
  private weeks = this.bars.map((bar) => ({ count: Number(bar.dataset.count), dates: bar.dataset.dates! }));
  private shares: number[];
  private offset: number;
  private picked: number | undefined;
  private shown = -1;

  constructor(
    private scene: Scene,
    private redraw: () => void,
  ) {
    const busiest = Math.max(...this.weeks.map((week) => week.count));
    // Even a quiet week shows: a lone window is still a light.
    this.shares = this.weeks.map(({ count }) => (count ? Math.max(0.03, (count / busiest) * FULL) : 0));
    // The page opens just before the busiest week, so the first thing to see is the city lighting up.
    const opening = this.weeks.findIndex(({ count }) => count === busiest) - 0.6;
    this.offset = opening - scene.clock / SECONDS + this.weeks.length + REST;
    const point = (event: PointerEvent) => this.point(event);
    addEventListener('pointermove', point, { passive: true });
    addEventListener('pointerdown', point, { passive: true });
    document.documentElement.addEventListener('pointerleave', (event) => {
      // A lifted finger also leaves. Its week stays until the next tap or scroll.
      if (event.pointerType !== 'touch') this.leave();
    });
  }

  measure(words: DOMRect) {
    this.scene.findWindows(words);
  }

  update(still: boolean) {
    const last = this.weeks.length - 1;
    const turn = (this.scene.clock / SECONDS + this.offset) % (this.weeks.length + REST);
    const at = this.picked ?? (still ? last : Math.min(last, turn));
    this.scene.light(this.shares, this.picked === undefined ? at : at + 0.54);
    this.write(Math.floor(at));
    // The board sinks behind the bottom bar as soon as the page moves.
    const away = ramp(scrollY, 24, innerHeight * 0.3);
    if (away > 0.2) this.leave();
    this.board.style.translate = `0 ${(away * 100).toFixed(1)}%`;
    this.board.classList.toggle('gone', away === 1);
  }

  private point(event: PointerEvent) {
    const { scene } = this;
    const { target, clientX: x, clientY: y } = event;
    const at = target instanceof Element ? target : undefined;
    let from: number;
    let to: number;
    if (at?.closest('#board')) ({ left: from, right: to } = this.chart.getBoundingClientRect());
    else {
      if (scrollY > innerHeight * 0.1 || at?.closest('.panel, .bar, #rail') || !scene.overCity(x, y - scene.top))
        return this.leave();
      from = scene.narrow ? 0 : this.words.getBoundingClientRect().right + 60;
      to = innerWidth - 40;
      if (x < from) return this.leave();
    }
    const week = Math.min(this.weeks.length - 1, Math.floor(clamp((x - from) / (to - from)) * this.weeks.length));
    if (week === this.picked) return;
    this.picked = week;
    this.redraw();
  }

  private write(week: number) {
    if (week === this.shown) return;
    this.bars[this.shown]?.classList.remove('on');
    this.bars[week]!.classList.add('on');
    this.shown = week;
    const { count, dates } = this.weeks[week]!;
    this.count.textContent = String(count);
    this.unit.textContent = count === 1 ? 'GitHub contribution' : 'GitHub contributions';
    this.dates.textContent = dates;
  }

  /** The weeks play on from the one that was picked. */
  private leave() {
    if (this.picked === undefined) return;
    const round = this.weeks.length + REST;
    this.offset = (this.picked + 0.5 - ((this.scene.clock / SECONDS) % round) + round) % round;
    this.picked = undefined;
    this.redraw();
  }
}
