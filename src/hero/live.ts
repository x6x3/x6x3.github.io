import type { Point } from '../mark/geometry';
import { follow } from '../motion/scroll';
import { settled } from './first';
import { Drop, Ripples, Spring } from './drop';
import { GREET, greet, shapeOf, smooth, STAND } from './figure';
import { createGlass, type Glass } from './glass';
import { NARROW, WIDE, type Layout } from './wall';

type Parts = { hero: HTMLElement; copy: HTMLElement; box: HTMLElement; still: HTMLElement; host: HTMLElement };

const HELLO = STAND + 0.1;
const DONE = HELLO + GREET + 0.3;
const HOLD = 1300;
const QUALITY = [1, 0.8, 0.62];
/** Radians the figure turns towards the pointer, sideways and up or down. */
const YAW = 0.2;
const PITCH = 0.13;
/** Pixels the glass may use beyond a ratio of 2. */
const FINE = 7e6;

const clamp = (v: number) => Math.max(-1, Math.min(1, v));

export function mountLive({ hero, copy, box, still, host }: Parts) {
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const wide = matchMedia('(min-width: 900px) and (min-height: 541px)');
  const links = copy.querySelector('.hero-links');
  let glass: Glass | null = null;
  let canvas: HTMLCanvasElement | undefined;
  let layout: Layout;
  let stale = true;
  let near = true;
  let frameId = 0;
  let retry = 0;
  let nap = 0;
  let recovered = false;
  let closed = false;
  /** The figure gathers itself unless its picture is already showing, or the page opened further down. */
  let arrivesNew = getComputedStyle(still).opacity === '0' && scrollY < 40;

  let last = 0;
  let quality = 0;
  let slow = 0;
  let sized = '';
  let age = arrivesNew ? 0 : HELLO - 0.35;
  let gone = 0;
  let pointer: { x: number; y: number; at: number; touch: boolean } | null = null;
  let ripples = new Ripples();
  let drop = new Drop(ripples);
  let splashed = !arrivesNew;
  /** Body, then its far ends, which come after. */
  const arm = new Spring();
  const hand = new Spring(0, 0.002, 0.7);
  const nod = new Spring(0, 0.002, 0.85);
  const yaw = new Spring(0, 0.001);
  const pitch = new Spring(0, 0.001);
  const tipYaw = new Spring(0, 0.001, 0.62);
  const tipPitch = new Spring(0, 0.001, 0.62);

  function measure() {
    const outer = hero.getBoundingClientRect();
    const at = box.getBoundingClientRect();
    const words = copy.getBoundingClientRect();
    const cap = Math.max(2, Math.min(3, Math.sqrt(FINE / (outer.width * outer.height))));
    layout = {
      width: outer.width,
      height: outer.height,
      ratio: Math.min(devicePixelRatio || 1, cap),
      x: at.left - outer.left,
      y: at.top - outer.top,
      unit: at.width / 256,
      grid: wide.matches ? WIDE : NARROW,
      calm: {
        left: words.left - outer.left - 400, top: words.top - outer.top, right: words.right - outer.left, bottom: words.bottom - outer.top,
      },
    };
    glass!.lay(layout, copy, parseFloat(getComputedStyle(hero).paddingTop));
    sized = '';
    stale = false;
  }

  /** Where the drop is wanted, in units of the mark; null sends it home. */
  function wanted(now: number, top: number): Point | null {
    const { x, y, unit, width, height } = layout;
    if (pointer && now - pointer.at < HOLD) {
      const over = links?.getBoundingClientRect();
      const { x: px, y: py } = pointer;
      if (over && px > over.left - 12 && px < over.right + 12 && py > over.top && py < over.bottom) return null;
      const down = py - top - (pointer.touch ? 44 : 0);
      if (px < 0 || px > width || down < 0 || down > height - 30) return null;
      return [(px - x) / unit, (down - y) / unit];
    }
    if (!fine.matches && gone > 0.004 && gone < 0.36) return [140 + 104 * smooth(0, 0.15, gone), 40];
    return null;
  }

  function pace(step: number) {
    if (step > 0.25) return;
    slow = step > 0.026 ? slow + 1 : Math.max(0, slow - 0.5);
    if (slow < 12 || quality === QUALITY.length - 1) return;
    quality++;
    slow = 0;
  }

  function frame(now: number) {
    frameId = 0;
    if (!glass || !near) return void (last = 0);
    if (stale) measure();
    const { top } = hero.getBoundingClientRect();
    const step = last ? Math.min(0.25, (now - last) / 1000) : 1 / 60;
    const { width, height, unit, y, ratio } = layout;

    const arriving = age < DONE;
    age += step;
    const goal = age > STAND ? wanted(now, top) : null;
    let moving = arriving;
    const lean = goal ? [clamp((goal[0] - 128) / 260), clamp((goal[1] - 100) / 220)] : [0, 0];
    const rolling = fine.matches ? 0 : smooth(0, 0.16, gone);
    const look = [YAW * lean[0] + 0.24 * rolling, PITCH * lean[1] - 0.1 * rolling];
    if (arrivesNew && age < STAND + 0.1) look[0] -= 0.3 * (1 - smooth(1.05, STAND, age));
    if (!splashed && age > 0.72) {
      splashed = true;
      ripples.add([127, 190], 3);
    }
    const wave = greet(age - HELLO);
    const parts = Math.ceil(step / 0.008);
    for (let i = 0; i < parts; i++) {
      const dt = step / parts;
      const stirred = [
        drop.step(goal, gone < 0.08, dt),
        ripples.step(dt),
        yaw.step(look[0], 5.5, dt),
        pitch.step(look[1], 5.5, dt),
        tipYaw.step(yaw.value, 11, dt),
        tipPitch.step(pitch.value, 11, dt),
        arm.step(0.13 * lean[1] + 0.05 * lean[0], 5, dt),
        hand.step(arm.value * 0.5 + wave * 0.9, 13, dt),
        nod.step(0.12 * lean[0] - 0.2 * wave, 6, dt),
      ];
      if (i === parts - 1) moving ||= stirred.some(Boolean);
    }

    const shape = shapeOf({
      time: arrivesNew ? age : 9, arm: arm.value + wave, hand: hand.value, nod: nod.value,
      turn: [yaw.value, pitch.value], tips: [tipYaw.value, tipPitch.value], gone,
      floor: (height - y) / unit - 12, travel: height / unit,
    });

    const sharp = ratio * (moving ? QUALITY[quality] : 1);
    if (sized !== (sized = `${width},${height},${sharp}`)) glass.size(width, height, sharp);
    const drawn = glass.draw(shape, drop.bead, {
      written: arrivesNew ? Math.min(1, age / 0.55) : 1,
      pull: arrivesNew && age < STAND ? 8 * Math.sin((Math.PI * age) / STAND) : 0,
      ripples: ripples.list,
    });
    if (!drawn) return lost();
    if (!arrivesNew) hero.dataset.live = 'land';
    if (!moving) settled();
    if (moving && last) pace(step);
    last = moving ? now : 0;
    clearTimeout(nap);
    if (moving) wake();
    else if (goal && pointer) nap = window.setTimeout(wake, Math.max(0, pointer.at + HOLD - now) + 16);
  }

  function wake() {
    if (!frameId && glass && near && !document.hidden) frameId = requestAnimationFrame(frame);
  }
  const remeasure = () => {
    stale = true;
    wake();
  };
  const resume = () => {
    last = 0;
    cancelAnimationFrame(frameId);
    frameId = 0;
    wake();
  };
  const point = (e: PointerEvent) => {
    const touch = e.pointerType === 'touch';
    if (touch && !box.contains(e.target as Node)) return;
    pointer = { x: e.clientX, y: e.clientY, at: performance.now(), touch };
    wake();
  };

  function open() {
    canvas = document.createElement('canvas');
    try {
      glass = createGlass(canvas);
    } catch {
      hero.dataset.live = 'lost';
      settled();
      return;
    }
    canvas.addEventListener('webglcontextlost', lost);
    host.append(canvas);
    stale = true;
    wake();
  }
  function shut() {
    cancelAnimationFrame(frameId);
    clearTimeout(nap);
    frameId = last = 0;
    hero.dataset.live = 'lost';
    canvas?.removeEventListener('webglcontextlost', lost);
    canvas?.remove();
    glass?.dispose();
    glass = null;
  }
  function lost() {
    shut();
    if (recovered) return;
    recovered = true;
    arrivesNew = false;
    age = DONE;
    ripples = new Ripples();
    drop = new Drop(ripples);
    retry = window.setTimeout(open, 1200);
  }

  const views = new IntersectionObserver(([{ isIntersecting }]) => {
    near = isIntersecting;
    resume();
  });
  views.observe(hero);
  /** Drawn before the browser paints, so no frame shows the old picture stretched. */
  const sizes = new ResizeObserver(() => {
    stale = true;
    if (!canvas?.isConnected) return;
    cancelAnimationFrame(frameId);
    frame(performance.now());
  });
  for (const el of [hero, box, copy]) sizes.observe(el);
  Promise.allSettled(copy.getAnimations({ subtree: true }).map((a) => a.finished)).then(remeasure);
  const unfollow = follow(hero, (p) => {
    gone = p;
    wake();
  }, { from: 0, to: 0, lag: 0.1 });
  document.addEventListener('visibilitychange', resume);
  addEventListener('pageshow', resume);
  addEventListener('pointermove', point, { passive: true });

  if (arrivesNew) {
    hero.dataset.live = 'form';
    open();
  } else {
    const arrival = still.getAnimations()[0];
    if (arrival) arrival.finished.then(() => !closed && open(), () => {});
    else open();
  }

  return () => {
    closed = true;
    clearTimeout(retry);
    views.disconnect();
    sizes.disconnect();
    unfollow();
    document.removeEventListener('visibilitychange', resume);
    removeEventListener('pageshow', resume);
    removeEventListener('pointermove', point);
    if (glass) shut();
    delete hero.dataset.live;
  };
}
