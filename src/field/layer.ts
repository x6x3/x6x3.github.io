import { BOXES, createContours, type Contours } from './contours';
import { measure, type Page } from './measure';

const DRIFT = 3400;
const ARRIVAL = 1800;
const QUALITY = [1, 0.75, 0.55];
const STRATUM = 400 / 26;
const STILL_PIXELS = 6e6;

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

  let last = 0;
  let born = 0;
  let stirred = 0;
  let phase = 0;
  let focus = NaN;
  let quality = 0;
  let slow = 0;
  let width = 0;
  let height = 0;
  let ratio = 0;
  const pointer = { x: 0, y: 0, at: -1e4 };
  const press = { x: 0, y: 0, force: 0 };

  function fit() {
    root.style.height = still ? `${page.height}px` : '';
    const [w, h] = [root.clientWidth, root.clientHeight];
    const cap = still ? Math.min(1.5, Math.sqrt(STILL_PIXELS / (w * h))) : innerWidth < 768 || !fine.matches ? 1.25 : 1.5;
    const next = Math.min(devicePixelRatio || 1, cap) * QUALITY[quality];
    if (w === width && h === height && next === ratio) return;
    [width, height, ratio] = [w, h, next];
    contours!.resize(w, h, next);
  }

  function place(top: number) {
    const u = contours!.uniforms;
    const view = still ? innerHeight : height;
    const end = page.height - top;

    let count = 0;
    for (const box of page.boxes) {
      const { x, y, w, h } = box.at(top);
      if (count === BOXES || y + h < -300 || y - h > height + 300) continue;
      u.uBox.value[count++].set(x, y, w, h);
    }
    u.uCount.value = count;

    const { hero, about, practice } = page;
    u.uHero.value.set(hero.x, hero.y - top, hero.r);
    u.uMarks.value.set(about - top - 0.04 * view, practice.top - top + 0.12 * view, end - 0.68 * view);
    u.uBand.value.set(0.3, 0.3, 0.14).multiplyScalar(view);
    u.uSpread.value = still ? 1 : 0.6;

    const travel = still ? 0 : 0.35;
    const anchor = about - 0.5 * view;
    const shift = still ? -about : travel * (top - anchor) - 0.5 * view;
    u.uShift.value = shift;

    const narrow = width < 768 && width < view;
    const radius = narrow ? 0.54 * width : Math.min(0.35 * view, 320);
    const turns = Math.min(30, Math.max(14, Math.round(radius / 9)));
    const rest = still ? 0 : travel * (page.height - view - anchor);
    u.uTurns.value = turns;
    u.uClose.value.set(
      (narrow ? 0.5 : 0.69) * width, narrow ? page.foot - top : end - 0.33 * view, radius, Math.round(rest / STRATUM - turns / 2),
    );

    const run = clamp01((top + 0.5 * view - practice.top) / practice.height) - 0.5;
    if (still) u.uEdges.value.set(practice.top + 0.3 * practice.height, practice.top + 0.65 * practice.height);
    else u.uEdges.value.set((0.36 - 0.12 * run) * height, (0.7 - 0.24 * run) * height);
    u.uParts.value.copy(u.uEdges.value).addScalar(shift).divideScalar(STRATUM);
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
    place(top);

    let moving = false;
    if (still) {
      u.uFocus.value = 0;
    } else {
      born ||= now;
      stirred ||= now;
      const follow = 1 - Math.exp(-step / 130);
      const energy = clamp01(1 - (now - stirred) / DRIFT);
      phase += (step / 1000) * energy * energy;
      moving = energy > 0;

      const middle = top + height / 2;
      focus = Math.abs(middle - focus) > 0.5 ? focus + (middle - focus) * follow : middle;
      moving ||= focus !== middle;

      const hold = clamp01(1 - (now - pointer.at) / 1600);
      press.x += (pointer.x - press.x) * follow;
      press.y += (pointer.y - press.y) * follow;
      press.force += (hold * hold - press.force) * follow;

      const arrival = clamp01((now - born) / ARRIVAL);
      u.uReveal.value = 1 - (1 - arrival) ** 3;
      u.uTime.value = phase;
      u.uFocus.value = focus - top;
      u.uPress.value.set(press.x, press.y, 0.5 * press.force);
    }

    contours.draw();
    root.dataset.drawn = '';
    if (moving) pace(step);
    last = moving ? now : 0;
    if (moving) wake();
  }

  function wake() {
    if (!frameId && contours && !document.hidden) frameId = requestAnimationFrame(frame);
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
    contours = createContours(canvas);
    if (!contours) return;
    width = 0;
    canvas.addEventListener('webglcontextlost', lost);
    root.append(canvas);
    remeasure();
  }
  function shut() {
    cancelAnimationFrame(frameId);
    frameId = 0;
    delete root.dataset.drawn;
    canvas.removeEventListener('webglcontextlost', lost);
    canvas.remove();
    contours?.dispose();
    contours = null;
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
