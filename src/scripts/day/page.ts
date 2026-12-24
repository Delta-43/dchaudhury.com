// Every page but the first: one drawing, whose light changes as the words go by.
import { Field } from './field';
import type { PictureName } from './pictures';
import { plain, play } from './stage';
import { Timeline, settled } from './timeline';

play((colour) => {
  const root = document.documentElement;
  const canvas = document.querySelector<HTMLCanvasElement>('#field')!;
  const panels = [...document.querySelectorAll<HTMLElement>('.panel')];
  const field = new Field(canvas, colour, canvas.dataset.picture as PictureName);
  const timeline = new Timeline([...document.querySelectorAll<HTMLElement>('[data-light]')], []);
  return {
    field,
    measure: (_, view) => timeline.measure(view),
    draw(y, still, _, top) {
      const moment = still ? settled(timeline.at(y)) : timeline.at(y);
      root.dataset.theme = field.isDark(moment.rain > 0.5 ? moment.next : moment.hour) ? 'dark' : 'light';
      field.show(moment, panels.map((panel) => panel.getBoundingClientRect()), top);
    },
  };
}).catch(plain);
