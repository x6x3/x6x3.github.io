type Ent = { el: Element; from: number; to: number; ease: number; fn: (p: number, el: Element) => void; now: number | null };
type Opts = {
  from?: number;
  to?: number;
  lag?: number;
};

const ents = new Set<Ent>();
let id = 0;
let last = 0;

const rest = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const wake = () => {
  if (!id && !document.hidden) id = requestAnimationFrame(step);
};

function step(time: number) {
  id = 0;
  const dt = last ? Math.min(64, time - last) / 1000 : 1 / 60;
  const boxs = [...ents].map((e) => [e, e.el.getBoundingClientRect()] as const);
  let mvng = false;
  for (const [e, box] of boxs) {
    const strt = e.from * innerHeight;
    const trav = strt - (e.to * innerHeight - box.height);
    const goal = Math.min(1, Math.max(0, (strt - box.top) / Math.max(1, trav)));
    if (e.now === null || !e.ease || rest()) {
      if (e.now === goal) continue;
      e.now = goal;
    } else {
      if (e.now === goal) continue;
      const next = e.now + (goal - e.now) * (1 - Math.exp(-dt / e.ease));
      e.now = Math.abs(goal - next) < 0.0005 ? goal : next;
      if (e.now !== goal) mvng = true;
    }
    e.fn(e.now, e.el);
  }
  last = mvng ? time : 0;
  if (mvng) wake();
}

export function foll(el: Element, fn: Ent['fn'], { from = 1, to = 0, lag = 0.08 }: Opts = {}) {
  const ent: Ent = { el, from, to, ease: lag, fn, now: null };
  if (!ents.size) {
    addEventListener('scroll', wake, { passive: true });
    addEventListener('resize', wake);
    document.addEventListener('visibilitychange', wake);
  }
  ents.add(ent);
  wake();
  return () => {
    ents.delete(ent);
    if (ents.size) return;
    removeEventListener('scroll', wake);
    removeEventListener('resize', wake);
    document.removeEventListener('visibilitychange', wake);
    cancelAnimationFrame(id);
    id = last = 0;
  };
}
