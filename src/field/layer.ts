import { STROKE } from '../mark/geometry';
import { BOXES, createContours, EDGE, type Contours } from './contours';
import { measure, type Page } from './measure';

const DRIFT = 3400;
const QUALITY = [1, 0.75, 0.55];
const PITCH = 16;
/** Pixels per unit of the mark while only the ground around it is in view. */
const CLOSE = 7.5;
/** Height of the mark in its own units, and how far down it the window looks first and last. */
const TALL = 250;
const FROM = 350;
const TO = 129;
const STILL_PIXELS = 6e6;
const LIVE_PIXELS = 4.6e6;

const SPAN = 1.32;
const BANK = 0.4;
const TURN = Math.PI / 180;

const ease = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * t * (t * (6 * t - 15) + 10);
};
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

export function mountLayer(root: HTMLElement, still: boolean) {
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  let canvas: HTMLCanvasElement;
  let contours: Contours | null = null;
  let page: Page;
  let stale = true;
  let frameId = 0;
  let retry = 0;
  let recovered = false;
  let shown = false;
  let ready = false;

  let last = 0;
  let stirred = 0;
  let phase = 0;
  let scroll = NaN;
  let quality = 0;
  let slow = 0;
  let width = 0;
  let height = 0;
  let ratio = 0;
  const pointer = { x: 0, y: 0, at: -1e4 };
  const press = { x: 0, y: 0, force: 0 };
  const lean = { x: 0, y: 0 };
  let flat = true;

  function fit() {
    root.style.height = still ? `${page.height}px` : '';
    const [w, h] = [root.clientWidth, root.clientHeight];
    const cap = still ? Math.min(1.5, Math.sqrt(STILL_PIXELS / (w * h))) : Math.max(1.5, Math.min(2, Math.sqrt(LIVE_PIXELS / (w * h))));
    const next = Math.min(devicePixelRatio || 1, cap) * QUALITY[quality];
    if (w === width && h === height && next === ratio) return;
    [width, height, ratio] = [w, h, next];
    contours!.resize(w, h, next);
  }

  /** Returns whether any line falls inside the window. */
  function place(top: number, eased: number) {
    const u = contours!.uniforms;
    const view = still ? innerHeight : height;
    const { about, code, work, figure, hero } = page;

    let count = 0;
    for (const box of page.boxes) {
      const { x, y, w, h } = box.at(top);
      if (count === BOXES || y + h < -300 || y - h > height + 300) continue;
      u.uBox.value[count++].set(x, y, w, h);
    }
    u.uCount.value = count;
    const pane = page.panes.map((at) => at()).find((r) => r.width && r.bottom > -60 && r.top < height + 60);
    if (pane) u.uPane.value.set((pane.left + pane.right) / 2, (pane.top + pane.bottom) / 2, pane.width / 2, pane.height / 2);
    else u.uPane.value.set(0, 0, 0, 0);
    u.uView.value = view;
    u.uRooms.value.set(about - top, code - top, work - top);
    u.uEnter.value = still ? 1 : clamp01((1.6 * eased) / hero);

    const small = figure.size / TALL;
    const pitch = ((STROKE / 2) * small) / (EDGE - 0.5);
    const last = page.height - view;
    const near = 0.35 * (about - eased) + 0.5 * view;
    const far = clamp01((eased - last) / (SPAN * view) + 1);
    const late = still ? 1 : ease(0.12, 0.86, far);
    const wide = Math.min(CLOSE, 0.0057 * width, 0.0024 * width + 0.0025 * view);
    const zoom = wide * (small / wide) ** ease(0.35, 0.96, far);
    const seat = figure.y - top;

    if (still) {
      u.uNear.value.set(width * 0.5, about + 0.5 * view, CLOSE, FROM);
      u.uEnd.value.set(figure.x, seat, small, TO);
      u.uPitch.value.set(PITCH, pitch);
      u.uSway.value.set(1, 0);
      u.uGather.value.set(0, 1);
    } else {
      const drop = Math.max(0, last - SPAN * view - eased);
      const x = width * 0.5 + (figure.x - width * 0.5) * ease(0.3, 1, far);
      const y = seat - 0.3 * view * ease(0, 0.4, far) * (1 - ease(0.5, 0.95, far)) - 0.65 * drop;
      const tilt = 73 * ease(0, 0.4, far) * (1 - ease(0.52, 0.98, far));
      const turn = -32 * ease(0, 0.5, far) * (1 - ease(0.48, 0.98, far));
      const hold = clamp01(tilt / 30);
      const a = (tilt + 1.4 * lean.y * hold) * TURN;
      const b = (turn + 2 * lean.x * hold) * TURN;
      const [ca, sa, cb, sb] = [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b)];
      u.spin.value.set(cb, -sb, 0, ca * sb, ca * cb, -sa, sa * sb, sa * cb, ca);
      u.slew.value = BANK * Math.sin(1.57 * Math.max(-1, Math.min(1, (0.5 * (about + code) - eased) / view - 0.5)));
      u.eye.value.set(width / 2, view / 2, 0.75 * Math.hypot(width, view));
      u.rise.value = ease(0.04, 0.4, far) * (1 - ease(0.6, 0.98, far));
      u.land.value = clamp01(tilt / 24);
      u.calm.value = clamp01(drop / (0.2 * view));
      flat = tilt < 0.01;
      u.uNear.value.set(width * 0.5, near, CLOSE, FROM);
      u.uEnd.value.set(x, y, zoom, TO);
      u.uPitch.value.set(PITCH, PITCH + (pitch - PITCH) * late);
      u.uSway.value.set(1, 1 - late);
      u.uGather.value.set(0, late ** 2);
    }
    u.uSplit.value = work - top;
    return still || (top + height > about - 0.1 * view && top < code && eased > 0) || top + height > work;
  }

  function pace(step: number) {
    if (step > 250) return;
    slow = step > 26 ? slow + 1 : Math.max(0, slow - 0.5);
    if (slow < 14 || quality === QUALITY.length - 1) return;
    quality++;
    slow = 0;
  }

  function frame(now: number) {
    frameId = 0;
    if (!contours) return;
    const step = last ? now - last : 16;
    if (last && step < 12) return wake();
    if (stale) page = measure(still);
    stale = false;
    fit();

    const top = still ? 0 : scrollY;
    const u = contours.uniforms;
    let moving = false;
    if (!still) {
      stirred ||= now;
      const follow = 1 - Math.exp(-step / 130);
      const energy = clamp01(1 - (now - stirred) / DRIFT);
      phase += (step / 1000) * energy * energy;
      moving = energy > 0;

      scroll = Math.abs(top - scroll) > 0.5 ? scroll + (top - scroll) * follow : top;
      moving ||= scroll !== top;

      const hold = clamp01(1 - (now - pointer.at) / 1600);
      press.x += (pointer.x - press.x) * follow;
      press.y += (pointer.y - press.y) * follow;
      press.force += (hold * hold - press.force) * follow;
      if (pointer.at > 0) {
        lean.x += ((2 * pointer.x) / width - 1 - lean.x) * follow;
        lean.y += ((2 * pointer.y) / height - 1 - lean.y) * follow;
      }
      u.uTime.value = phase;
      u.uPress.value.set(press.x, press.y, 0.5 * press.force);
    }

    const present = place(top, still ? 0 : scroll);
    if (present || shown) {
      contours.draw(flat);
      canvas.dispatchEvent(new Event('drawn'));
      root.dataset.drawn = '';
    }
    shown = present;
    if (!present) scroll = top;
    moving &&= present;
    if (moving) pace(step);
    last = moving ? now : 0;
    if (moving) wake();
  }

  function wake() {
    if (!frameId && ready && !document.hidden) frameId = requestAnimationFrame(frame);
  }
  const stir = () => {
    if (!frameId) stale = true;
    stirred = performance.now();
    wake();
  };
  const remeasure = () => {
    stale = true;
    wake();
  };
  const resume = () => {
    last = 0;
    if (document.hidden) {
      cancelAnimationFrame(frameId);
      frameId = 0;
    } else {
      remeasure();
    }
  };
  const point = (event: PointerEvent) => {
    if (event.pointerType === 'touch' || !fine.matches) return;
    if (press.force < 0.02) Object.assign(press, { x: event.clientX, y: event.clientY });
    Object.assign(pointer, { x: event.clientX, y: event.clientY, at: performance.now() });
    stir();
  };

  function open() {
    canvas = document.createElement('canvas');
    contours = createContours(canvas, true);
    if (!contours) return;
    width = 0;
    canvas.addEventListener('webglcontextlost', lost);
    root.append(canvas);
    const mine = contours;
    const begin = () => {
      if (contours !== mine) return;
      ready = shown = true;
      remeasure();
    };
    mine.ready().then(begin, begin);
  }
  function shut() {
    cancelAnimationFrame(frameId);
    frameId = 0;
    delete root.dataset.drawn;
    canvas.removeEventListener('webglcontextlost', lost);
    canvas.remove();
    contours?.dispose();
    contours = null;
    ready = false;
  }
  function lost() {
    shut();
    if (recovered) return;
    recovered = true;
    retry = window.setTimeout(open, 1200);
  }

  root.toggleAttribute('data-still', still);
  const sizes = new ResizeObserver(remeasure);
  sizes.observe(root);
  sizes.observe(document.body);
  document.fonts.addEventListener('loadingdone', remeasure);
  document.addEventListener('visibilitychange', resume);
  addEventListener('pageshow', resume);
  if (!still) {
    addEventListener('scroll', stir, { passive: true });
    addEventListener('pointermove', point, { passive: true });
  }
  open();

  return () => {
    clearTimeout(retry);
    sizes.disconnect();
    document.fonts.removeEventListener('loadingdone', remeasure);
    document.removeEventListener('visibilitychange', resume);
    removeEventListener('pageshow', resume);
    removeEventListener('scroll', stir);
    removeEventListener('pointermove', point);
    shut();
    root.removeAttribute('data-still');
    root.style.height = '';
  };
}
