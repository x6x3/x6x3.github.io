import { area, wire, type Rect } from '../gem/dist';
import { gem, type Shot } from '../gem/gem';
import { cap, mix, part, soft, type Plan } from './deep';
import { glyf, limb, type Loop, type Pt } from './outline';

type Vec = [number, number, number];
type Body = { dist: string; at: Vec; size: number; yaw: number; tip: number; deep: number; lit: number; pour: number; fill?: number; dark?: number };
export type Spot = { x: number; y: number; k: number; tilt: number };

const RAD = 0.032;
const DEEP = 0.15;
const YAW = 0.44;
const TIP = -0.2;
const LIFT = 1.3;

const box = (el: Element) => el.getBoundingClientRect();
const spin = ([x, y, z]: Vec, yaw: number, tip: number): Vec => {
  const [a, b] = [x * Math.cos(yaw) + z * Math.sin(yaw), z * Math.cos(yaw) - x * Math.sin(yaw)];
  return [a, y * Math.cos(tip) - b * Math.sin(tip), y * Math.sin(tip) + b * Math.cos(tip)];
};
const keys = (list: number[][], t: number) => {
  const i = list.findLastIndex(([at]) => at <= t);
  if (i < 0) return list[0][1];
  if (i === list.length - 1) return list[i][1];
  return mix(list[i][1], list[i + 1][1], soft(part(t, [list[i][0], list[i + 1][0]])));
};
const rect = (lops: Loop[], pad: number): Rect => {
  const all = lops.flat();
  const [xs, ys] = [0, 1].map((k) => all.map((q) => q[k]));
  const [l, r, t, b] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  return { x: (l + r) / 2, y: (t + b) / 2, r: Math.max(r - l, b - t) / 2 + pad };
};

function sums() {
  const el = document.createElement('canvas');
  el.width = el.height = 1024;
  const pen = el.getContext('2d')!;
  pen.fillRect(0, 0, 1024, 1024);
  pen.fillStyle = '#fff';
  pen.font = '600 40px ui-monospace, SFMono-Regular, Menlo, monospace';
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  for (let i = 0; i < 256; i++) pen.fillText(i.toString(16).padStart(2, '0'), (i % 16) * 64 + 32, (i >> 4) * 64 + 34);
  return el;
}

export function name(root: HTMLElement, plan: Plan, from: number, held: boolean, far: number) {
  const home = root.querySelector<HTMLElement>('.found')!;
  const text = home.querySelector<HTMLElement>('.found-name')!;
  const [mark, six, gap, thr] = [...text.children];
  const cels = [six, gap.children[0], gap.children[1], thr];
  const base = box(home);
  const page = document.documentElement.clientWidth;
  const top = held ? 0 : box(root.querySelector('.sieve')!).top - base.top;
  const shft = [box(root.querySelector('.sieve')!).left - base.left, top];
  const size = parseFloat(getComputedStyle(text).fontSize);
  const step = box(six).width;
  const end = from + 1.66;

  const lets = cels.map((el) => {
    const sty = getComputedStyle(el);
    const r = box(el);
    const foot = document.createElement('i');
    foot.style.display = 'inline-block';
    el.append(foot);
    const line = Math.round(box(foot).bottom - base.top) + base.top - r.top - r.height / 2;
    foot.remove();
    const [face, wt] = [sty.fontFamily, sty.fontWeight];
    return {
      cut: () => glyf(el.textContent!, face, wt).map((loop) => loop.map(([x, y]): Pt => [x, y + line / size])),
      mid: [r.left - base.left + r.width / 2, r.top - base.top + r.height / 2],
    };
  });
  const seat = box(mark);
  const view = (mark as SVGSVGElement).viewBox.baseVal;
  const unit = Math.min(seat.width / view.width, seat.height / view.height);
  const orig = [
    seat.left - base.left + (seat.width - view.width * unit) / 2 - view.x * unit,
    seat.top - base.top + (seat.height - view.height * unit) / 2 - view.y * unit,
  ];
  const half = (parseFloat(getComputedStyle(mark).strokeWidth) / 2) * unit;
  const [ring, body] = mark.children;

  const el = document.createElement('canvas');
  const high = held ? base.height : base.height - top;
  const fine = Math.min(devicePixelRatio, page < 480 ? 3 : 2);
  el.className = 'solid';
  el.ariaHidden = 'true';
  el.width = Math.round(page * fine);
  el.height = Math.round(high * fine);
  Object.assign(el.style, { left: `${-base.left}px`, top: `${top}px`, width: `${page}px`, height: `${high}px`, display: 'none' });
  home.append(el);
  let make: ReturnType<typeof gem> = null;
  const jobs = [
    () => {
      make = gem(el, 1);
      make?.size(el.width, el.height);
    },
    () => make?.back(sums()),
    ...lets.map(({ cut }, i) => () => {
      if (!make) return;
      const lops = cut();
      make.dist(`${i}`, area(lops, rect(lops, 0.05), 176, 0.007));
    }),
  ];
  let id = 0;
  const work = () => {
    jobs.shift()?.();
    if (jobs.length) id = window.setTimeout(work, 90);
  };
  id = window.setTimeout(work, 1200);
  const rush = () => {
    clearTimeout(id);
    while (jobs.length) jobs.shift()!();
  };
  const last = { ring: '', body: '' };

  const hub = [held ? page / 2 - base.left : (box(mark).left + box(thr).right) / 2 - base.left, lets[0].mid[1]];
  const eye = { x: page / 2 - base.left, y: held ? base.height / 2 : hub[1] };

  const plot = (one: Body, yaw: number, tip: number): Shot => {
    const { at, deep, lit, fill, pour, size: big, dark, dist } = one;
    const [u, v, n] = ([[1, 0, 0], [0, 1, 0], [0, 0, 1]] as Vec[]).map((way) => spin(spin(way, one.yaw, one.tip), yaw, tip));
    const lay = (deep / 2) * big;
    const seat = spin([at[0] - hub[0], at[1] - hub[1], at[2] - lay], yaw, tip);
    const org = [seat[0] + hub[0] + n[0] * lay, seat[1] + hub[1] + n[1] * lay, seat[2] + n[2] * lay];
    const unit = 1 / (big * size);
    const axis = [u, v, n].map((way) => way.map((k) => k * unit));
    const from = [-base.left - eye.x, top - eye.y, -far];
    const ray = [
      ...axis.map((way) => way[0] / fine),
      ...axis.map((way) => way[1] / fine),
      ...axis.map((way) => way[0] * from[0] + way[1] * from[1] + way[2] * from[2]),
    ];
    const eyes = axis.map((way) => way[0] * (eye.x - org[0]) + way[1] * (eye.y - org[1]) + way[2] * (far - org[2])) as Vec;
    return { dist, eye: eyes, ray, turn: [...u, ...v, ...n], deep: deep / size, rad: RAD, soft: melt, lit, fill, pour, dark };
  };
  let melt = 1;

  const show = (t: number, spot: Spot, seen: boolean) => {
    const done = t >= end;
    if (seen && !done && jobs.length) rush();
    text.style.opacity = done || (!make && t >= plan.fly[1]) ? '' : '0';
    el.style.display = done || !seen || !make ? 'none' : '';
    if (done || !seen || !make) return;
    const late = t - from;
    const land = part(t, plan.fly);
    const yaw = keys([[plan.fly[0], 0], [plan.fly[1], YAW], [from + 0.9, YAW * 0.8], [from + 1.2, YAW], [end - 0.04, 0]], t);
    const tip = (yaw * TIP) / YAW;
    const flat = keys([[from + 1.3, 1], [end - 0.04, 0]], t);
    const deep = size * DEEP * flat;
    const full = Math.max(1 - soft(part(land, [0.1, 0.8])), soft(part(t, [end - 0.4, end - 0.06])));
    melt = Math.min(1, flat * 3) * (1 - 0.6 * full);
    const slid = keys([[0.5, step], [0.76, step / 2], [1.2, step / 2], [1.62, 0]], late);
    const open = 1 - soft(part(late, [0.5, 0.76]));
    const gray = mix(1, 0.5, keys([[0.6, 0], [0.76, 1], [1.02, 1], [1.18, 0]], late));
    const list: Body[] = [];
    const letr = (i: number, x: number, more: Partial<Body>) =>
      list.push({ dist: `${i}`, pour: full, at: [x, lets[i].mid[1], 0], size: 1, yaw: 0, tip: 0, deep, lit: 1, ...more });

    if (land < 1) {
      for (const [i, side] of [[0, -0.5], [3, 0.5]]) {
        const x = spot.x + side * step * spot.k + shft[0];
        letr(i, x, { at: [x, spot.y + shft[1], 0], size: spot.k, tip: spot.tilt });
      }
    } else {
      letr(3, lets[3].mid[0] + slid - step * open, { lit: gray });
      const come = part(late, [0.71, 0.92]);
      const swap = part(late, [0.98, 1.2]);
      const deg = Math.PI / 2;
      if (come > 0 && swap < 0.5) letr(1, lets[1].mid[0] + slid, { yaw: (deg - yaw) * (1 - soft(come)) - (deg + yaw) * soft(swap) * 2, lit: soft(cap(come * 4)), fill: 0.86 });
      if (swap >= 0.5) letr(2, lets[2].mid[0] + slid, { yaw: 2 * (deg - yaw) * (1 - soft(swap)), fill: 0.86 * (1 - soft(part(late, [1.09, 1.3]))) });
      letr(0, lets[0].mid[0] + slid, { lit: gray });
      const here = part(late, [0.4, 0.62]);
      if (here > 0) {
        const at = (key: string) => (Number(ring.getAttribute(key)) * unit) / size;
        const path = body.getAttribute('d')!;
        if (path !== last.body) {
          last.body = path;
          const mids = limb(path).map((mid) => mid.map(([x, y]): Pt => [(x * unit) / size, (y * unit) / size]));
          make.dist('body', wire(mids, half / size, rect(mids, half / size + 0.06), 112, 0.05));
        }
        const [cx, cy, rx, ry] = ['cx', 'cy', 'rx', 'ry'].map(at);
        const loop = `${cx} ${cy} ${rx} ${ry}`;
        if (loop !== last.ring) {
          last.ring = loop;
          const mid = Array.from({ length: 40 }, (_, i): Pt => [cx + rx * Math.cos((i * Math.PI) / 20), cy + ry * Math.sin((i * Math.PI) / 20)]);
          make.dist('ring', wire([mid], half / size, rect([mid], half / size + 0.06), 96, 0.05, true));
        }
        const spot: Vec = [orig[0] + slid - step * 0.4 * (1 - soft(here)), orig[1], 0];
        const same = { at: spot, size: 1, yaw: 0, tip: 0, deep, lit: soft(here) * gray, pour: full };
        list.push({ ...same, dist: 'body' });
        const u = part(late, [1.14, end - from]);
        const lift = deep * LIFT * soft(part(u, [0.02, 0.16])) * (1 - soft(part(u, [0.62, 0.9])));
        list.push({ ...same, at: [spot[0], spot[1], lift], dist: 'ring', dark: 0.5 * cap(lift / deep) });
      }
    }
    make.draw(list.map((one) => plot(one, yaw, tip)));
  };

  return {
    show,
    stop: () => {
      clearTimeout(id);
      jobs.length = 0;
      make?.free();
      el.remove();
      text.style.opacity = '';
    },
  };
}
