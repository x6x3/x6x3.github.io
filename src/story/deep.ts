import { gsap } from '../motion/gsap';
import { KEY } from '../content/machine';
import { hex } from './model';

type Span = [number, number];
type Spot = { x: number; y: number; k: number; tilt: number };
export type Plan = { lean: Span; run: Span; fly: Span; flat?: Span; gone?: Span };

export const far = () => innerHeight * 1.35;
export const cap = (n: number) => Math.min(1, Math.max(0, n));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const soft = (t: number) => t * t * (3 - 2 * t);
export const part = (t: number, [a, b]: Span) => cap((t - a) / (b - a));

const both = gsap.parseEase('power2.inOut');
const late = gsap.parseEase('power3.inOut');
const slow = gsap.parseEase('power2.out');
const box = (el: Element) => el.getBoundingClientRect();

const LEAN = 0.8;
const WAVE = 44;
const HOLD = 0.62;
const px = (n: number) => `${n.toFixed(2)}px`;

export function slab(root: HTMLElement, plan: Plan, held: boolean) {
  const home = root.querySelector<HTMLElement>('.sieve')!;
  const grid = home.querySelector<HTMLElement>('.bytes-grid')!;
  const cell = grid.querySelector<HTMLElement>('[data-byte]')!;
  const name = root.querySelector<HTMLElement>('.found-name')!;
  const nums = [name.children[1], name.children[3]] as HTMLElement[];
  const base = box(home);
  const area = box(grid);
  const deck = held ? box(root.querySelector('.found')!).top : base.top;
  const wide = area.width;
  const tall = area.height;
  const mid = { x: area.left - base.left + wide / 2, y: area.top - base.top + tall / 2 };
  const eye = { x: document.documentElement.clientWidth / 2 - base.left, y: held ? base.height / 2 : mid.y, far: far() };
  const pit = tall * 0.3;
  const unit = wide / 16;
  const long = plan.run[1] - plan.run[0];
  const beat = long / (256 + WAVE);
  const met = plan.run[0] + KEY * beat;

  const step = box(nums[0]).width;
  const seat = { x: box(nums[0]).left - base.left + step * 2, y: box(nums[0]).top - deck + box(nums[0]).height / 2 };
  const word = box(cell.lastElementChild!);
  const tiny = word.width / (step * 2);

  const pad = Math.round(Math.min(72, unit * 1.6));
  const fine = Math.min(devicePixelRatio, wide < 480 ? 3 : 2);
  const view = document.createElement('canvas');
  view.className = 'depth';
  view.setAttribute('aria-hidden', 'true');
  view.width = Math.round((wide + pad * 2) * fine);
  view.height = Math.round((tall + pad * 2) * fine);
  Object.assign(view.style, { left: px(mid.x - wide / 2 - pad), top: px(mid.y - tall / 2 - pad), width: px(wide + pad * 2), height: px(tall + pad * 2) });
  const pen = view.getContext('2d')!;
  const page = getComputedStyle(root).getPropertyValue('--page');
  const gray = getComputedStyle(cell.firstElementChild!).backgroundColor;

  const tile = [Math.min(unit, word.width * 1.45), Math.min(unit, word.height * 1.35)];
  const bits = Math.round(unit * fine);
  const type = document.createElement('canvas');
  type.width = type.height = bits * 16;
  type.hidden = true;
  document.body.append(type);
  const ink = type.getContext('2d')!;
  const face = getComputedStyle(cell.lastElementChild!);
  ink.scale(bits / unit, bits / unit);
  ink.font = `${face.fontWeight} ${face.fontSize} ${face.fontFamily}`;
  ink.fillStyle = face.color;
  ink.textAlign = 'center';
  const { fontBoundingBoxAscent: rise, fontBoundingBoxDescent: fall } = ink.measureText('63');
  for (let i = 0; i < 256; i++) ink.fillText(hex(i), ((i & 15) + 0.5) * unit, ((i >> 4) + 0.5) * unit + (rise - fall) / 2);
  type.remove();

  const pose = (tilt: number, gone: number) => {
    const half = tall / 2;
    const [c, s] = [Math.cos(tilt), Math.sin(tilt)];
    const z = -half * s * HOLD;
    const [top, low] = [eye.far / (eye.far - z + half * s), eye.far / (eye.far - z - half * s)];
    const goal = mid.y - pit * s * 0.3;
    const y = eye.y + (2 * (goal - eye.y) + half * c * (top - low)) / (top + low);
    return { c, s, y, z: z - gone * eye.far * 0.35 };
  };
  type Pose = ReturnType<typeof pose>;

  const spot = (at: Pose, u: number, v: number, deep: number) => {
    const z = at.z + v * at.s - deep * at.c;
    const near = eye.far / (eye.far - z);
    const y = at.y + v * at.c + deep * at.s;
    return { x: eye.x + (mid.x + u - eye.x) * near, y: eye.y + (y - eye.y) * near, k: near, z };
  };

  const plot = (at: Pose, t: number, deep: number, hold: number, gone: number, full: number) => {
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.clearRect(0, 0, view.width, view.height);
    const left = mid.x - wide / 2 - pad;
    const top = mid.y - tall / 2 - pad;
    const sunk = (i: number) => cap((t - plan.run[0] - i * beat) / (WAVE * beat));
    const fog = (z: number) => cap(1 + z / eye.far / 2) * (1 - gone);
    pen.fillStyle = gray;
    for (let i = 0; i < 256; i++) {
      const w = i === KEY ? 0 : sunk(i) * (1 - hold);
      if (w <= 0.4) continue;
      const p = spot(at, ((i & 15) + 0.5) * unit - wide / 2, ((i >> 4) + 0.5) * unit - tall / 2, deep * soft(w));
      pen.globalAlpha = part(w, [0.4, 0.9]) * fog(p.z);
      pen.setTransform(fine, 0, 0, fine, 0, 0);
      pen.beginPath();
      pen.ellipse(p.x - left, p.y - top, 2.4 * p.k, 2.4 * p.k * mix(1, at.c, 0.6), 0, 0, 7);
      pen.fill();
    }
    pen.fillStyle = page;
    for (let i = 0; i < 256; i++) {
      const w = i === KEY ? (t > met ? 1 - full : 0) * (1 - hold) : sunk(i) * (1 - hold);
      if (w >= 1) continue;
      const col = i & 15;
      const row = i >> 4;
      const p = spot(at, (col + 0.5) * unit - wide / 2, (row + 0.5) * unit - tall / 2, i === KEY ? 0 : deep * soft(w));
      const lean = (p.k * p.k * at.s) / eye.far;
      const y = (p.y - eye.y) / p.k;
      const x = (p.x - eye.x) / p.k;
      pen.setTransform(fine * p.k, 0, fine * x * lean, fine * (at.c * p.k + y * lean), fine * (p.x - left), fine * (p.y - top));
      if (w === 0 && deep > 0) {
        pen.globalAlpha = 1 - gone;
        pen.fillRect(-tile[0] / 2, -tile[1] / 2, tile[0], tile[1]);
      }
      pen.globalAlpha = (w ? (1 - w) * mix(1, 0.6, cap(w * 5)) : 1) * fog(p.z);
      pen.drawImage(type, col * bits, row * bits, bits, bits, -unit / 2, -unit / 2, unit, unit);
    }
  };

  const u = ((KEY & 15) + 0.5) * unit - wide / 2;
  const v = ((KEY >> 4) + 0.5) * unit - tall / 2;
  const path = (t: number, at: Pose, tilt: number, hold: number): Spot => {
    const up = slow(part(t, [met, mix(met, plan.fly[1], 0.62)]));
    const go = part(t, plan.fly);
    const from = spot(at, u, v, -up * tall * 0.24);
    const near = from.k * tiny * (1 + up * 3.4);
    const gone = both(go);
    const now = {
      x: mix(from.x, seat.x, late(go)),
      y: mix(from.y, seat.y, gone),
      k: Math.exp(mix(Math.log(near), 0, gone)),
      tilt: tilt * (1 - soft(up) * 0.45) * (1 - gone),
    };
    return { x: mix(now.x, mid.x + u, hold), y: mix(now.y, mid.y + v, hold), k: mix(now.k, tiny, hold), tilt: now.tilt * (1 - hold) };
  };

  const fly = (at: Spot, seen: boolean, open: number, more: number) => {
    nums.forEach((el, j) => {
      el.style.visibility = seen ? '' : 'hidden';
      if (!seen) return;
      if (at.k === 1 && !at.tilt) {
        el.style.transform = j && open < 1 ? `translateX(${px(-step * (1 - open))})` : '';
        el.style.textShadow = '';
        return;
      }
      const [hx, hy] = [seat.x + (j - 0.5) * step + j * step, seat.y];
      const bend = Math.sin(at.tilt) / eye.far;
      const [mx, my] = [at.x - eye.x, at.y - eye.y];
      const cols = [at.k, 0, at.k * mx * bend, at.k * (Math.cos(at.tilt) + my * bend), at.x - hx, at.y - hy];
      el.style.transform = `matrix(${cols.map((n) => n.toFixed(5))}) translateX(${px((j - 0.5) * step)})`;
      const deep = step * 0.3 * more;
      const dx = (-mx / eye.far) * deep;
      const dy = (Math.sin(at.tilt) - my / eye.far) * deep;
      el.style.textShadow = deep < 0.5 ? '' : Array.from({ length: 10 }, (_, n) => `${px((dx * (n + 1)) / 10)} ${px((dy * (n + 1)) / 10)} rgb(${[118, 121, 126].map((c) => Math.round(c * (1 - n * 0.06))).join(' ')})`).join();
    });
  };

  const now = { t: 0, hold: 0 };
  let mark = 0;
  let wait = false;
  let idle = true;
  let mode = '';
  let last = '';

  const draw = () => {
    const { t, hold } = now;
    const flat = plan.flat ? both(part(t, plan.flat)) : 0;
    const gone = plan.gone ? soft(part(t, plan.gone)) : 0;
    const lean = both(part(t, plan.lean)) * (1 - flat) * (1 - hold);
    const tilt = lean * LEAN;
    const at = pose(tilt, gone);
    const next = hold === 1 || t <= plan.lean[0] ? 'flat' : flat === 1 && !hold ? 'done' : 'lean';
    if (next !== mode) home.dataset.slab = mode = next;
    const move = next === 'lean' && tilt && gone < 1
      ? `translate(${px(eye.x - mid.x)},${px(eye.y - mid.y)}) perspective(${px(eye.far)}) translate3d(${px(mid.x - eye.x)},${px(at.y - eye.y)},${px(at.z)}) rotateX(${tilt.toFixed(4)}rad)`
      : '';
    if (move !== last) grid.style.transform = last = move;
    grid.style.opacity = gone ? `${(1 - gone) ** 3}` : '';
    view.style.display = next === 'lean' && gone < 1 ? '' : 'none';
    if (next === 'lean' && gone < 1) plot(at, t, pit * lean * (1 + gone), hold, gone, flat);
    const land = part(t, plan.fly);
    fly(land === 1 ? { x: seat.x, y: seat.y, k: 1, tilt: 0 } : path(t, at, tilt, hold), t > met && hold < 1, late(part(t, [plan.fly[1] + 0.1, plan.fly[1] + 0.36])), soft(1 - land) * part(t, [met, met + beat * 30]));
  };

  const busy = () => !idle;
  const free = () => {
    idle = true;
    gsap.to(now, { hold: 0, duration: 0.45, ease: 'power2.inOut', overwrite: true, onUpdate: draw });
  };
  const show = (t: number) => {
    now.t = t;
    const near = Math.abs(t - mark) <= long * 0.04;
    if (near) wait = false;
    else if (busy() && !wait) free();
    draw();
  };
  const hold = (t?: number) => {
    mark = t ?? now.t;
    wait = t !== undefined;
    idle = false;
    if (now.t <= plan.lean[0]) {
      gsap.killTweensOf(now);
      now.hold = 1;
      draw();
    } else gsap.to(now, { hold: 1, duration: 0.45, ease: 'power3.out', overwrite: true, onUpdate: draw });
  };
  home.prepend(view);

  return {
    show,
    hold,
    byte: (t: number) => (busy() || t >= plan.run[0] + 256 * beat ? null : Math.max(0, Math.floor((t - plan.run[0]) / beat))),
    stop: () => {
      gsap.killTweensOf(now);
      view.remove();
      delete home.dataset.slab;
      grid.style.transform = grid.style.opacity = '';
      for (const el of nums) el.style.transform = el.style.textShadow = el.style.visibility = '';
    },
  };
}
