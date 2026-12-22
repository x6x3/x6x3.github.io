import { rim, type Look } from './lens';

type Spring = { at: number; speed: number };
type Shape = { x: number; y: number; w: number; h: number };

/** Room around the shapes for their shadow, a swell and the raised selection. */
export const PAD = 28;
const JOIN = 20;
/** While the bar pours it holds together over a longer way. */
const LONG = 54;
const SWIPE = 6;

const still = matchMedia('(prefers-reduced-motion: reduce)');
const spring = (at = 0): Spring => ({ at, speed: 0 });
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (v: number) => clamp(v) ** 2 * (3 - 2 * clamp(v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** `calm` is the damping: 1 comes to rest without passing the goal, less than that passes it once. */
function pull(s: Spring, goal: number, stiff: number, calm: number, dt: number) {
  if (still.matches) {
    s.at = goal;
    s.speed = 0;
    return false;
  }
  for (let left = dt; left > 0; left -= 1 / 240) {
    const step = Math.min(left, 1 / 240);
    s.speed += (stiff * (goal - s.at) - 2 * calm * Math.sqrt(stiff) * s.speed) * step;
    s.at += s.speed * step;
  }
  if (Math.abs(goal - s.at) > 0.002 || Math.abs(s.speed) > 0.02) return true;
  s.at = goal;
  s.speed = 0;
  return false;
}

/**
 * One body of glass: up to two shapes that run together when they are close, a selection that travels
 * between the links of a menu, and a swelling under the finger.
 */
export function createBody(host: HTMLElement, wake: () => void) {
  const parts = host.matches('.glass') ? [host] : [...host.querySelectorAll<HTMLElement>('.glass')];
  const group = parts.find((el) => el.matches('.glass-group'));
  const items = group ? [...group.querySelectorAll<HTMLElement>('a, button')] : [];
  const header = host.closest('header');
  let homes: Shape[] = [];
  let places: Shape[] = [];
  let size = { w: 0, h: 0 };

  const here = spring(header?.hasAttribute('data-away') ? 0 : 1);
  const left = spring(), right = spring(), lift = spring(), shown = spring();
  const press = spring(), spread = spring();
  let touch = { x: 0, y: 0, part: 0, down: false };
  let drag: number | null = null;
  let moved = false;

  const spot = (el: HTMLElement): Shape => {
    let x = el.offsetWidth / 2, y = el.offsetHeight / 2;
    for (let e: HTMLElement | null = el; e && e !== host; e = e.offsetParent as HTMLElement | null) {
      x += e.offsetLeft;
      y += e.offsetTop;
    }
    return { x, y, w: el.offsetWidth / 2, h: el.offsetHeight / 2 };
  };
  const measure = () => {
    homes = parts.map(spot);
    places = items.filter((el) => el.offsetWidth).map(spot);
    size = { w: host.offsetWidth, h: host.offsetHeight };
  };
  const chosen = () => places[items.filter((el) => el.offsetWidth).findIndex((el) => el.hasAttribute('aria-current'))];
  const nearest = (x: number) => places.reduce((best, p, i) => (Math.abs(p.x - x) < Math.abs(places[best].x - x) ? i : best), 0);

  /** The bar comes down as one drop and parts into its shapes; it leaves the other way round. */
  function arrange(): { shapes: Shape[]; alpha: number; apart: number } {
    if (!header || here.at === 1) return { shapes: homes.map((s) => ({ ...s })), alpha: 1, apart: 1 };
    const h = here.at;
    const down = smooth(h / 0.52), apart = Math.max(0, (h - 0.38) / 0.62);
    const shapes = homes.map((s) => {
      const r = s.h * mix(0.35, 1, smooth(h / 0.45)) - (LONG / 4) * Math.max(0, 1 - 2 * apart);
      return {
        x: mix(size.w / 2, s.x, apart), y: s.y - (1 - down) * (size.h + 20), w: Math.max(r, mix(r, s.w, apart)), h: r,
      };
    });
    return { shapes, alpha: smooth(h / 0.2), apart };
  }

  function carry({ shapes, apart }: ReturnType<typeof arrange>) {
    if (!header) return;
    const rest = here.at === 1;
    parts.forEach((el, i) => {
      const [now, home] = [shapes[i], homes[i]];
      el.style.transform = rest ? '' : `translate(${(now.x - home.x).toFixed(2)}px, ${(now.y - home.y).toFixed(2)}px)`;
      el.style.opacity = rest ? '' : `${smooth((apart - 0.84) / 0.16).toFixed(3)}`;
    });
  }

  return {
    parts,
    measure,
    group,
    /** Moves everything on by `dt` seconds. True while something is still on its way. */
    move(dt: number) {
      let busy = false;
      const on = (going: boolean) => (busy ||= going);
      const goal = header?.hasAttribute('data-away') ? 0 : 1;
      on(pull(here, goal, goal ? 150 : 260, goal ? 0.84 : 1, dt));
      on(pull(press, +touch.down, touch.down ? 520 : 170, touch.down ? 0.8 : 0.62, dt));
      on(pull(spread, touch.down || press.at > 0.02 ? 1 : 0, 60, 1, dt));

      const to = chosen();
      if (drag !== null && group) {
        const over = places[nearest(drag)];
        const w = over.w + 3;
        const first = places[0], last = places[places.length - 1];
        const x = Math.min(last.x + 6, Math.max(first.x - 6, drag));
        on(pull(left, x - w, 700, 0.82, dt));
        on(pull(right, x + w, 700, 0.82, dt));
      } else if (to) {
        if (shown.at < 0.02) {
          left.at = to.x - to.w;
          right.at = to.x + to.w;
          left.speed = right.speed = 0;
        }
        const ahead = to.x > (left.at + right.at) / 2;
        on(pull(left, to.x - to.w, ahead ? 170 : 330, ahead ? 0.92 : 0.84, dt));
        on(pull(right, to.x + to.w, ahead ? 330 : 170, ahead ? 0.84 : 0.92, dt));
      }
      const pace = Math.max(Math.abs(left.speed), Math.abs(right.speed));
      on(pull(lift, drag !== null || pace > 90 ? 1 : 0, 210, 1, dt));
      on(pull(shown, to || drag !== null ? 1 : 0, 200, 1, dt));
      return busy;
    },
    gone: () => !!header && here.at < 0.01,
    raised: () => lift.at > 0.01 && here.at > 0.9,
    /** What the lens needs to know, in CSS pixels from the canvas's corner. */
    look(): Pick<Look, 'a' | 'b' | 'join' | 'bevel' | 'drop' | 'lift' | 'touch' | 'alpha'> & { spots: number[][] } {
      const now = arrange();
      carry(now);
      const { shapes } = now;
      if (shapes[touch.part]) {
        shapes[touch.part].w += 2.4 * press.at;
        shapes[touch.part].h += 1.6 * press.at;
      }
      const [a, b] = shapes;
      const list = (s?: Shape) => (s ? [s.x + PAD, s.y + PAD, s.w, s.h] : [0, 0, 0, 0]);
      const wide = (right.at - left.at) / 2;
      const bar = group ? shapes[parts.indexOf(group)] : null;
      const home = group ? homes[parts.indexOf(group)] : null;
      const inner = places[0]?.h ?? 0;
      const usual = drag === null ? chosen()?.w ?? wide : wide;
      const loose = clamp(wide / Math.max(1, usual) - 1);
      const drop = bar && home && shown.at > 0.01 && here.at > 0.9
        ? { x: (left.at + right.at) / 2 + bar.x - home.x, y: bar.y, w: wide + 2 * lift.at, h: inner * (1 - 0.14 * loose) + 7 * lift.at }
        : undefined;
      const spots = shapes.map((s) => [s.x - s.w, s.y - s.h, 2 * (s.w + PAD), 2 * (s.h + PAD)]);
      if (b && Math.abs(a.x - b.x) < a.w + b.w + 2 * PAD) {
        const [l, t] = [0, 1].map((i) => Math.min(spots[0][i], spots[1][i]));
        const [r, m] = [0, 1].map((i) => Math.max(...spots.map((s) => s[i] + s[i + 2])));
        spots.splice(0, 2, [l, t, r - l, m - t]);
      }
      return {
        spots,
        a: list(a),
        b: list(b),
        join: [mix(LONG, JOIN, clamp(now.apart))],
        bevel: [rim(2 * Math.min(...shapes.map((s) => Math.min(s.w, s.h))))],
        drop: list(drop),
        lift: [clamp(lift.at), clamp(shown.at)],
        touch: [touch.x + PAD, touch.y + PAD, mix(900, 26000, clamp(spread.at)), press.at],
        alpha: [now.alpha],
      };
    },
    press(e: PointerEvent, el: Element) {
      const box = host.getBoundingClientRect();
      touch = { x: e.clientX - box.left, y: e.clientY - box.top, part: Math.max(0, parts.findIndex((p) => p.contains(el) || el.contains(p))), down: true };
      wake();
    },
    release() {
      touch.down = false;
      wake();
    },
    /** Sliding along the menu carries the selection; letting go chooses. Up and down still belongs to the page. */
    slide() {
      if (!group) return () => {};
      let from: { id: number; x: number } | null = null;
      const down = (e: PointerEvent) => {
        moved = false;
        if (e.button === 0 && e.isPrimary) from = { id: e.pointerId, x: e.clientX };
      };
      const go = (e: PointerEvent) => {
        if (e.pointerId !== from?.id) return;
        const box = host.getBoundingClientRect();
        if (drag === null) {
          if (Math.abs(e.clientX - from.x) < SWIPE) return;
          moved = true;
          group.setPointerCapture(e.pointerId);
          if (!chosen()) {
            const start = places[nearest(from.x - box.left)];
            left.at = start.x - start.w;
            right.at = start.x + start.w;
          }
        }
        drag = e.clientX - box.left;
        touch.x = drag;
        touch.down = true;
        wake();
      };
      const end = (e: PointerEvent) => {
        if (e.pointerId !== from?.id) return;
        from = null;
        if (drag === null) return;
        const { top, bottom } = group.getBoundingClientRect();
        const item = items.filter((el) => el.offsetWidth)[nearest(drag)];
        drag = null;
        touch.down = false;
        if (e.type === 'pointerup' && e.clientY > top - 48 && e.clientY < bottom + 48) {
          moved = false;
          item.click();
        }
        moved = true;
        setTimeout(() => (moved = false));
        wake();
      };
      // The browser's own click after a slide would choose the link where it began.
      const click = (e: MouseEvent) => {
        if (!moved || !e.isTrusted) return;
        e.preventDefault();
        e.stopPropagation();
      };
      const lead = (e: Event) => e.preventDefault();
      group.addEventListener('pointerdown', down);
      group.addEventListener('pointermove', go);
      group.addEventListener('pointerup', end);
      group.addEventListener('pointercancel', end);
      group.addEventListener('click', click, true);
      group.addEventListener('dragstart', lead);
      return () => {
        group.removeEventListener('pointerdown', down);
        group.removeEventListener('pointermove', go);
        group.removeEventListener('pointerup', end);
        group.removeEventListener('pointercancel', end);
        group.removeEventListener('click', click, true);
        group.removeEventListener('dragstart', lead);
      };
    },
    settle() {
      for (const el of parts) el.style.transform = el.style.opacity = '';
    },
  };
}
