type Lit = { el: HTMLElement; seen: boolean };

const surfaces = new Map<Element, Lit>();
let observer: IntersectionObserver | undefined;
let frame = 0;
let pointer: { x: number; y: number } | null = null;

/** Without a pointer the light stands still in the room, so it slides over the glass as the page moves. */
function paint() {
  frame = 0;
  const seen = [...surfaces.values()].filter((s) => s.seen);
  const boxes = seen.map(({ el }) => el.getBoundingClientRect());
  seen.forEach(({ el }, i) => {
    const box = boxes[i];
    const drift = 0.3 + 0.22 * Math.sin((scrollY - box.top) / 420);
    const x = pointer ? pointer.x - box.left : box.width * drift;
    const y = pointer ? pointer.y - box.top : -0.6 * box.height;
    el.style.setProperty('--light-x', `${x.toFixed(1)}px`);
    el.style.setProperty('--light-y', `${y.toFixed(1)}px`);
    el.style.setProperty('--edge-x', `${Math.min(box.width, Math.max(0, x)).toFixed(1)}px`);
  });
}
const wake = () => {
  frame ||= requestAnimationFrame(paint);
};
const move = (e: PointerEvent) => {
  if (e.pointerType === 'touch') return;
  pointer = { x: e.clientX, y: e.clientY };
  wake();
};
const leave = () => {
  pointer = null;
  wake();
};

export function light(el: HTMLElement) {
  if (!observer) {
    observer = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        const surface = surfaces.get(target);
        if (surface) surface.seen = isIntersecting;
      }
      wake();
    });
    addEventListener('pointermove', move, { passive: true });
    addEventListener('scroll', wake, { passive: true });
    document.documentElement.addEventListener('pointerleave', leave);
  }
  surfaces.set(el, { el, seen: false });
  observer.observe(el);
  return () => {
    surfaces.delete(el);
    observer?.unobserve(el);
    if (surfaces.size) return;
    observer?.disconnect();
    observer = undefined;
    cancelAnimationFrame(frame);
    frame = 0;
    removeEventListener('pointermove', move);
    removeEventListener('scroll', wake);
    document.documentElement.removeEventListener('pointerleave', leave);
  };
}
