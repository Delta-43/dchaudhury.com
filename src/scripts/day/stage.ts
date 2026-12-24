// What every page shares: the page colours, the pause button, and one drawing
// that repaints while the page scrolls and, more slowly, while it stands still.
import type { Field, PageColour } from './field';
import { tear } from './torn';

export interface Act {
  field: Field;
  /** After a resize. `top` is the height of the header, `view` the height of the window. */
  measure(top: number, view: number): void;
  draw(y: number, still: boolean, moved: boolean, top: number): void;
}

export const portrait = matchMedia('(max-width: 759px), (max-width: 1020px) and (orientation: portrait)');

export async function play(make: (colour: () => PageColour, redraw: () => void) => Act) {
  const root = document.documentElement;
  const header = document.querySelector<HTMLElement>('.bar')!;
  const rail = document.querySelector<HTMLElement>('#rail')!;
  const pause = document.querySelector<HTMLButtonElement>('#pause')!;
  const radios = [...document.querySelectorAll<HTMLInputElement>('input[name="page"]')];
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let paused = false;
  let dirty = true;

  const act = make(
    () => (radios.find((r) => r.checked)?.value ?? 'day') as PageColour,
    () => (dirty = true),
  );
  const { field } = act;

  // On a phone the address bar comes and goes while the page scrolls. The drawing keeps the height of
  // the window without it, so it never has to be made again on the way.
  const tallest = document.body.appendChild(document.createElement('div'));
  tallest.className = 'tallest';
  let size = '';

  let measuring: Promise<void> | undefined;
  let again = false;
  function measure() {
    again = true;
    measuring ??= (async () => {
      while (again) {
        again = false;
        field.top = header.offsetHeight;
        const view = portrait.matches ? tallest.offsetHeight : root.clientHeight;
        const wanted = [root.clientWidth, view, field.top, portrait.matches, devicePixelRatio].join();
        if (wanted !== size) {
          // On a phone the bar is at the end of the page and hides nothing.
          const covered = getComputedStyle(rail).position === 'fixed' ? rail.offsetHeight : 0;
          await field.resize(root.clientWidth, view - field.top, portrait.matches, covered);
          if (portrait.matches) tear(field.cell);
          size = wanted;
        }
        act.measure(field.top, view);
        dirty = true;
      }
    })().finally(() => (measuring = undefined)); // not inside: a pass without a change ends before the assignment
    return measuring;
  }

  let lastTime = 0;
  let lastDrawn = 0;
  let lastY = -1;
  function frame(now: number) {
    requestAnimationFrame(frame);
    const still = calm.matches || paused;
    if (!still) field.clock += Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    const moved = dirty || scrollY !== lastY;
    // Every frame while the page scrolls. Water and fog need far fewer.
    if (!moved && (still || now - lastDrawn < 38)) return;
    lastDrawn = now;
    lastY = scrollY;
    dirty = false;
    act.draw(lastY, still, moved, header.offsetHeight);
  }

  function refresh() {
    root.classList.toggle('still', calm.matches || paused);
    pause.hidden = calm.matches;
    field.invalidate();
    dirty = true;
  }

  try {
    const saved = localStorage.getItem('theme');
    const value = saved === 'light' ? 'white' : saved === 'dark' ? 'black' : 'day';
    for (const radio of radios) radio.checked = radio.value === value;
  } catch {}
  for (const radio of radios)
    radio.addEventListener('change', () => {
      try {
        if (radio.value === 'day') localStorage.removeItem('theme');
        else localStorage.setItem('theme', radio.value === 'white' ? 'light' : 'dark');
      } catch {}
      refresh();
    });
  pause.addEventListener('click', () => {
    paused = !paused;
    pause.firstChild!.textContent = paused ? 'Play' : 'Pause';
    refresh();
  });
  calm.addEventListener('change', refresh);

  await Promise.all([field.load(), document.fonts.ready]);
  await measure();
  new ResizeObserver(() => void measure()).observe(document.body);
  addEventListener('resize', () => void measure());
  refresh();
  requestAnimationFrame(frame);
  root.dataset.ready = '';
}

/** Without the drawing the page is still a page. */
export function plain(error: unknown) {
  document.documentElement.classList.remove('js');
  console.error(error);
}
