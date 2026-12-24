// The whole page is a function of the scroll position. Nothing here runs on a
// clock, so a fast scroll, a slow scroll and a scroll back all show the same thing.
import { clamp, ramp } from './maths';

export interface Moment {
  /** The hour on screen, and the one raining in over it (-1 when none is). */
  hour: number;
  next: number;
  rain: number;
  /** The screenshot behind the wall, how far the wall is open, how far it has panned. */
  demo: number;
  open: number;
  pan: number;
  /** For each section: how far its objects have come in. */
  enter: number[];
  /** For each section: how far they have gathered round the opening. It stays 1 between two screenshots. */
  gather: number[];
  /** For each section: how many of its screenshots have opened so far, in fractions. */
  shots: number[];
}

interface Span {
  top: number;
  bottom: number;
}

const span = (el: Element): Span => {
  const r = el.getBoundingClientRect();
  return { top: r.top + scrollY, bottom: r.bottom + scrollY };
};

export class Timeline {
  private tops: number[] = [];
  private cues: (Span & { section: number })[] = [];
  private view = 1;

  constructor(
    private sections: HTMLElement[],
    private markers: HTMLElement[],
  ) {}

  measure(view: number) {
    this.view = view;
    this.tops = this.sections.map((s) => span(s).top);
    this.cues = this.markers.map((m) => ({
      ...span(m),
      section: this.sections.findIndex((s) => s.contains(m)),
    }));
  }

  /** All limits are shares of the window height, measured from its top edge. */
  at(y: number): Moment {
    const v = this.view;
    const place = (px: number) => (px - y) / v;
    const m: Moment = { hour: 0, next: -1, rain: 0, demo: -1, open: 0, pan: 0, enter: [], gather: [], shots: [] };

    this.tops.forEach((top, i) => {
      const t = i ? ramp(place(top), 0.98, 0.5) : 1;
      if (t >= 1) m.hour = i;
      else if (t > 0 && m.next < 0) {
        m.next = i;
        m.rain = t;
      }
      const after = this.tops[i + 1];
      const leaving = after === undefined ? 0 : ramp(place(after), 1, 0.82);
      m.enter[i] = Math.min(ramp(place(top), 0.72, 0.36), 1 - leaving);
      m.gather[i] = 0;
      m.shots[i] = 0;
    });

    const opening = this.cues.map((c) => ramp(place(c.top), 0.56, 0.28));
    const closing = this.cues.map((c) => ramp(place(c.bottom), 0.82, 0.62));
    this.cues.forEach((c, k) => {
      const open = Math.min(opening[k]!, 1 - closing[k]!);
      if (open > 0) {
        m.demo = k;
        m.open = open;
        const start = c.top - 0.28 * v;
        const end = c.bottom - 0.82 * v;
        m.pan = clamp((y - start) / Math.max(1, end - start));
      }
      m.shots[c.section]! += opening[k]!;
      const last = this.cues.findLastIndex((o) => o.section === c.section);
      m.gather[c.section] = Math.max(m.gather[c.section]!, Math.min(opening[k]!, 1 - closing[last]!));
    });
    return m;
  }
}

/** The same moment with no half-finished states, for reduced motion and the pause button. */
export const settled = (m: Moment): Moment => {
  const hour = m.next >= 0 && m.rain > 0.5 ? m.next : m.hour;
  const open = m.open > 0.5 ? 1 : 0;
  return {
    ...m,
    hour,
    next: -1,
    rain: 0,
    open,
    demo: open ? m.demo : -1,
    enter: m.enter.map((_, i) => (i === hour ? 1 : 0)),
    gather: m.gather.map((g) => (g > 0.5 ? 1 : 0)),
    shots: m.shots.map(Math.round),
  };
};
