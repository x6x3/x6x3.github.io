type Entry = { el: Element; from: number; to: number; ease: number; fn: (p: number, el: Element) => void; now: number | null };
type Options = {
  /** Viewport fraction (0 top, 1 bottom) the element's top edge meets at progress 0. */
  from?: number;
  /** Viewport fraction the element's bottom edge meets at progress 1. */
  to?: number;
  /** Seconds the value trails the scroll; 0 follows exactly. */
  lag?: number;
};

const entries = new Set<Entry>();
let id = 0;
let last = 0;

const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const wake = () => {
  if (!id && !document.hidden) id = requestAnimationFrame(step);
};

function step(time: number) {
  id = 0;
  const dt = last ? Math.min(64, time - last) / 1000 : 1 / 60;
  const boxes = [...entries].map((e) => [e, e.el.getBoundingClientRect()] as const);
  let moving = false;
  for (const [e, box] of boxes) {
    const start = e.from * innerHeight;
    const travel = start - (e.to * innerHeight - box.height);
    const goal = Math.min(1, Math.max(0, (start - box.top) / Math.max(1, travel)));
    if (e.now === null || !e.ease || still()) {
      if (e.now === goal) continue;
      e.now = goal;
    } else {
      if (e.now === goal) continue;
      const next = e.now + (goal - e.now) * (1 - Math.exp(-dt / e.ease));
      e.now = Math.abs(goal - next) < 0.0005 ? goal : next;
      if (e.now !== goal) moving = true;
    }
    e.fn(e.now, e.el);
  }
  last = moving ? time : 0;
  if (moving) wake();
}

/** Reports how far an element has travelled through the viewport. Asks for no frames once the page is still. */
export function follow(el: Element, fn: Entry['fn'], { from = 1, to = 0, lag = 0.08 }: Options = {}) {
  const entry: Entry = { el, from, to, ease: lag, fn, now: null };
  if (!entries.size) {
    addEventListener('scroll', wake, { passive: true });
    addEventListener('resize', wake);
    document.addEventListener('visibilitychange', wake);
  }
  entries.add(entry);
  wake();
  return () => {
    entries.delete(entry);
    if (entries.size) return;
    removeEventListener('scroll', wake);
    removeEventListener('resize', wake);
    document.removeEventListener('visibilitychange', wake);
    cancelAnimationFrame(id);
    id = last = 0;
  };
}
