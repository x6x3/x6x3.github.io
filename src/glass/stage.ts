import { createBody, PAD } from './body';
import { createLens } from './lens';
import { createPainter, type Box } from './paint';

type Surface = {
  host: HTMLElement;
  view: HTMLCanvasElement;
  body: ReturnType<typeof createBody>;
  over: boolean;
  scope: Element;
  seen: boolean;
  /** The page behind has been painted and nothing in it has changed since. */
  fresh: boolean;
};

const sheet = () => {
  const canvas = document.createElement('canvas');
  return { canvas, pen: canvas.getContext('2d')! };
};
const fit = (canvas: HTMLCanvasElement, width: number, height: number) => {
  const [w, h] = [Math.max(1, Math.round(width)), Math.max(1, Math.round(height))];
  if (canvas.width !== w) canvas.width = w;
  if (canvas.height !== h) canvas.height = h;
};

/** One small WebGL lens shared by every piece of glass, over a painted copy of the page behind it. */
function createStage() {
  const lens = createLens();
  if (!lens) return null;
  const surfaces = new Set<Surface>();
  const behind = sheet();
  const labels = sheet();
  // Safari takes a canvas's font smoothing from its place in the document.
  labels.canvas.hidden = true;
  document.body.append(labels.canvas);
  let frame = 0;
  let until = 0;
  let last = 0;
  let time = 0;
  let held: Surface | null = null;
  let mouse: { x: number; y: number } | null = null;
  const sun = { x: 0, y: -180 };

  // A change of size is reported after every animation callback of the frame has run and before it is shown,
  // so the page is copied once a frame, with everything on it in its place.
  const tick = document.createElement('span');
  tick.style.cssText = 'position:fixed;top:0;left:0;height:1px;visibility:hidden;pointer-events:none';
  document.body.append(tick);
  let turn = 0;
  const late = new ResizeObserver(() => {
    if (turn) step();
    turn = 0;
  });
  late.observe(tick);

  const render = () => {
    if (!turn) tick.style.width = tick.style.width === '1px' ? '2px' : '1px';
    turn = 1;
  };
  const wake = (ms = 0) => {
    until = Math.max(until, performance.now() + ms);
    frame ||= requestAnimationFrame((now) => {
      frame = 0;
      time = now;
      render();
    });
  };
  const stir = (ms = 0) => {
    for (const s of surfaces) s.fresh = false;
    wake(ms);
  };
  const painter = createPainter(() => stir(60));

  /** The light follows a mouse. Without one it stands in the room and turns a little as the page moves. */
  function shift(dt: number) {
    const turn = -2.36 + 0.7 * Math.sin(scrollY / 460);
    const goal = mouse ?? { x: innerWidth * 0.4 + 340 * Math.cos(turn), y: 60 + 340 * Math.sin(turn) };
    const by = 1 - Math.exp(-dt / 0.09);
    sun.x += (goal.x - sun.x) * by;
    sun.y += (goal.y - sun.y) * by;
    return Math.abs(goal.x - sun.x) + Math.abs(goal.y - sun.y) > 1;
  }

  function draw(s: Surface) {
    const { host, view, over, scope } = s;
    const box = host.getBoundingClientRect();
    if (!box.width) return;
    const at: Box = { left: box.left - PAD, top: box.top - PAD, right: box.right + PAD, bottom: box.bottom + PAD };
    const width = box.width + 2 * PAD, height = box.height + 2 * PAD;
    const ratio = Math.min(devicePixelRatio, over ? 2 : 3);
    const soft = over ? ratio : Math.min(1.5, ratio);
    const look = s.body.look();
    const spots = look.spots.map(([x, y, w, h]) => ({ left: at.left + x, top: at.top + y, right: at.left + x + w, bottom: at.top + y + h }));
    fit(view, width * ratio, height * ratio);

    if (held !== s || !s.fresh) {
      fit(behind.canvas, width * soft, height * soft);
      behind.pen.setTransform(1, 0, 0, 1, 0, 0);
      behind.pen.fillStyle = getComputedStyle(document.documentElement).backgroundColor;
      behind.pen.fillRect(0, 0, behind.canvas.width, behind.canvas.height);
      painter.paint(behind.pen, at, soft, spots, (el) => !scope.contains(el) && !el.closest('.site-header, .skip-link, .sitter'));
      lens!.page(behind.canvas, soft);
      held = s;
      s.fresh = true;
    }
    const raised = s.body.raised();
    if (raised) {
      fit(labels.canvas, width * ratio, height * ratio);
      labels.pen.setTransform(1, 0, 0, 1, 0, 0);
      labels.pen.clearRect(0, 0, labels.canvas.width, labels.canvas.height);
      painter.paint(labels.pen, at, ratio, spots, (el) => host.contains(el));
      lens!.labels(labels.canvas);
    }
    host.toggleAttribute('data-raised', raised);
    lens!.draw(view, {
      ...look,
      size: [width, height],
      ratio: [ratio],
      light: [sun.x - at.left, sun.y - at.top],
      radius: [parseFloat(getComputedStyle(s.body.parts[0]).borderTopLeftRadius) || 0],
      over: [+over],
      raised: [+raised],
    }, look.spots);
    host.dataset.glass = '';
  }

  function step() {
    const now = time;
    if (lens!.lost() || document.hidden) return;
    const dt = last ? Math.min(0.05, Math.max(0, now - last) / 1000) : 1 / 60;
    let moving = now < until;
    if (moving) for (const s of surfaces) s.fresh = false;
    moving = shift(dt) || moving;
    for (const s of surfaces) {
      if (!s.seen) continue;
      const busy = s.body.move(dt);
      moving ||= busy;
      if (s.body.gone() && !busy) s.body.look();
      else if (getComputedStyle(s.host).visibility !== 'hidden') draw(s);
    }
    last = moving ? now : 0;
    if (moving) wake();
  }

  /** Canvases on the page announce each frame with a 'drawn' event, while their pixels can still be read. */
  const drawn = (e: Event) => {
    if (e.target instanceof HTMLCanvasElement) painter.keep(e.target);
    for (const s of surfaces) s.fresh = false;
    render();
  };
  const scrolled = () => stir(500);
  const redo = () => {
    painter.relayout();
    for (const s of surfaces) s.body.measure();
    stir(60);
  };
  const lost = (e: Event) => {
    e.preventDefault();
    for (const s of surfaces) {
      s.body.settle();
      delete s.host.dataset.glass;
    }
  };
  const back = () => {
    held = null;
    if (lens.make()) redo();
  };
  const loaded = (e: Event) => {
    if (e.target instanceof HTMLImageElement) redo();
  };
  const point = (e: PointerEvent) => {
    if (e.pointerType === 'touch') return;
    mouse = { x: e.clientX, y: e.clientY };
    wake();
  };
  const leave = () => {
    mouse = null;
    wake();
  };

  const visible = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) for (const s of surfaces) if (s.host === target) s.seen = isIntersecting;
    stir();
  });
  const sizes = new ResizeObserver(redo);
  sizes.observe(document.body);
  const changes = new MutationObserver(() => wake());
  addEventListener('scroll', scrolled, { passive: true });
  addEventListener('pointermove', point, { passive: true });
  document.documentElement.addEventListener('pointerleave', leave);
  document.addEventListener('drawn', drawn, true);
  document.addEventListener('load', loaded, true);
  document.addEventListener('visibilitychange', redo);
  document.fonts.addEventListener('loadingdone', redo);
  lens.canvas.addEventListener('webglcontextlost', lost);
  lens.canvas.addEventListener('webglcontextrestored', back);

  return {
    wake,
    add(s: Surface) {
      s.body.measure();
      surfaces.add(s);
      visible.observe(s.host);
      sizes.observe(s.host);
      const { group } = s.body;
      if (group) {
        sizes.observe(group);
        changes.observe(group, { subtree: true, attributeFilter: ['aria-current'] });
      }
      const header = s.host.closest('header');
      if (header) changes.observe(header, { attributeFilter: ['data-away'] });
    },
    /** True once nothing is left. */
    remove(s: Surface) {
      surfaces.delete(s);
      visible.unobserve(s.host);
      sizes.unobserve(s.host);
      if (held === s) held = null;
      return !surfaces.size;
    },
    stop() {
      cancelAnimationFrame(frame);
      late.disconnect();
      tick.remove();
      painter.stop();
      labels.canvas.remove();
      visible.disconnect();
      sizes.disconnect();
      changes.disconnect();
      removeEventListener('scroll', scrolled);
      removeEventListener('pointermove', point);
      document.documentElement.removeEventListener('pointerleave', leave);
      document.removeEventListener('drawn', drawn, true);
      document.removeEventListener('load', loaded, true);
      document.removeEventListener('visibilitychange', redo);
      document.fonts.removeEventListener('loadingdone', redo);
      lens.canvas.removeEventListener('webglcontextlost', lost);
      lens.free();
    },
  };
}

let stage: ReturnType<typeof createStage> | undefined;

export type Mounted = { press: (e: PointerEvent, el: Element) => void; release: () => void; stop: () => void };

export function mount(host: HTMLElement): Mounted | null {
  stage ??= createStage();
  if (!stage) return null;
  const { wake } = stage;
  const view = host.querySelector(':scope > .glass-body')!.appendChild(document.createElement('canvas'));
  view.style.cssText = `inset:-${PAD}px;width:calc(100% + ${2 * PAD}px);height:calc(100% + ${2 * PAD}px)`;
  const body = createBody(host, wake);
  const surface: Surface = { host, view, body, over: host.hasAttribute('data-over'), scope: host.closest('header') ?? host, seen: false, fresh: false };
  stage.add(surface);
  const unslide = body.slide();

  return {
    press: body.press,
    release: body.release,
    stop() {
      unslide();
      body.settle();
      view.remove();
      delete host.dataset.glass;
      host.removeAttribute('data-raised');
      if (!stage?.remove(surface)) return;
      stage.stop();
      stage = undefined;
    },
  };
}
