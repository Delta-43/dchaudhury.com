// The big name on the first page shrinks into the header as the page scrolls,
// and grows back on the way up. Two copies of the words do the travelling. The
// heading itself stays in place for screen readers and for motionless pages.
import { lerp, ramp, smooth } from './maths';

export class Name {
  private root = document.documentElement;
  private heading = [...document.querySelectorAll<HTMLElement>('#top h1 span')];
  private label = document.querySelector<HTMLElement>('.home .name')!;
  private slots = [...this.label.querySelectorAll<HTMLElement>('span')];
  private flying = this.heading.map((word) => {
    const copy = document.createElement('span');
    copy.textContent = word.textContent;
    return copy;
  });
  private landed: boolean | undefined;

  constructor() {
    const layer = document.createElement('p');
    layer.id = 'name';
    layer.setAttribute('aria-hidden', 'true');
    layer.append(...this.flying);
    document.body.append(layer);
  }

  update(still: boolean) {
    const big = this.heading.map((word) => word.getBoundingClientRect());
    const small = this.slots.map((slot) => slot.getBoundingClientRect());
    const goal = small[0]!;
    // It starts near the header on every screen, also where the name is far down the page.
    const start = Math.min(big[0]!.top + scrollY, goal.top + 190);
    const at = still ? Number(big[1]!.bottom < goal.bottom) : ramp(big[0]!.top, start, goal.top - 70);
    // Until it leaves, the heading itself is on screen: it scrolls more smoothly than a copy can follow.
    this.root.classList.toggle('flying', at > 0 && !still);
    this.land(at === 1);
    if (still || at === 0 || at === 1) return;

    const styles = getComputedStyle(this.heading[0]!);
    const size = parseFloat(styles.fontSize);
    const scale = lerp(1, goal.height / big[0]!.height, smooth(at));
    const tight = parseFloat(styles.letterSpacing) || 0;
    const tracking = tight * (1 - smooth(at));
    const stacked = big[1]!.top > big[0]!.top + 4;
    // Stacked words first move side by side, then onto one line, so they never cross.
    const aside = stacked ? smooth(at / 0.6) : smooth(at);
    const up = stacked ? smooth((at - 0.45) / 0.55) : smooth(at);
    // Sideways first, to pass the logo and not cross it.
    const x = lerp(big[0]!.left, goal.left, smooth(at / 0.45));
    const y = lerp(big[0]!.top, goal.top, smooth(at));
    const second = small[1]!.width ? small[1]! : undefined;
    const gap = second ? second.left - goal.left : goal.width;
    const letters = this.flying[0]!.textContent!.length;
    const beside = Math.max(gap, (big[0]!.width + (tracking - tight) * letters + size * 0.25) * scale);
    const places = [
      [x, y],
      [x + lerp((big[1]!.left - big[0]!.left) * scale, beside, aside), y + (big[1]!.top - big[0]!.top) * scale * (1 - up)],
    ] as const;
    this.flying.forEach((word, n) => {
      word.style.fontSize = `${size}px`;
      word.style.letterSpacing = `${tracking}px`;
      word.style.transform = `translate(${places[n]![0]}px, ${places[n]![1]}px) scale(${scale})`;
    });
    // A phone header has room for the first name only.
    this.flying[1]!.style.opacity = second ? '1' : String(1 - ramp(at, 0.25, 0.7));
  }

  private land(landed: boolean) {
    if (landed === this.landed) return;
    this.landed = landed;
    this.label.style.opacity = landed ? '1' : '0';
    this.root.classList.toggle('landed', landed);
  }
}
