import { area } from '../gem/dist';
import { gem, type Vec } from '../gem/gem';
import { EYE } from './rows';

type Spot = [number, number, number];
type Cam = { eye: Spot; yaw: number; tip: number };

const SIZE = 0.42;
const WIDE = 0.62;
const SLAB = 0.085;
const FAR = 2.15;
const YAW = 0.44;
const TIP = -0.2;
const SPOT = [81, 80];
const ROOM = [0.52, 0.16, -FAR] as Spot;
const RAD = 0.034;
const EDGE = 0.004;

const read = (path: string) =>
  path.split('Z').filter(Boolean).map((sub) => {
    let y = 0;
    return [...sub.matchAll(/[MLH]([\d.]+)(?: ([\d.]+))?/g)].map((m) => [+m[1], (y = m[2] ? +m[2] : y)].map((n) => ((n - 128) / 256) * SIZE));
  });

const turn = ([x, y, z]: number[], { yaw, tip }: Cam): Spot => {
  const a = x * Math.cos(yaw) + z * Math.sin(yaw);
  const b = z * Math.cos(yaw) - x * Math.sin(yaw);
  return [a, y * Math.cos(tip) - b * Math.sin(tip), y * Math.sin(tip) + b * Math.cos(tip)];
};
const back = (z: number, yaw: number, tip: number): Spot => [-z * Math.cos(tip) * Math.sin(yaw), z * Math.sin(tip), z * Math.cos(tip) * Math.cos(yaw)];
const seen = (at: number[], cam: Cam) => turn(at.map((n, i) => n - cam.eye[i]), cam);

const HOLE = SPOT.map((n) => ((n - 128) / 256) * SIZE).concat(-SLAB / 2);
const FROM = back((EYE * SIZE) / WIDE, YAW, TIP);
const TO = [ROOM[0], ROOM[1], EYE - FAR];
const unit = (a: number[], b: number[]) => {
  const long = Math.hypot(...a.map((n, i) => b[i] - n));
  return { long, way: a.map((n, i) => (b[i] - n) / long) };
};
const ONE = unit(FROM, HOLE);
const TWO = unit(HOLE, TO);
const WAY = unit(HOLE, ROOM).way;
const PASS = ONE.long / (ONE.long + TWO.long);

const bend = (a: number[], b: number[], m: number[], n: number[], long: number, t: number) =>
  a.map((from, i) => from + (b[i] - from) * t * t * (3 - 2 * t) + (m[i] * (1 - t) - n[i] * t) * t * (1 - t) * long) as Spot;

const aim = (eye: number[], at: number[]) => {
  const [x, y, z] = at.map((n, i) => n - eye[i]);
  return [Math.atan2(x, -z), -Math.atan2(y, Math.hypot(x, z))];
};

export function look(go: number, side: number): Cam {
  const from = back((EYE * SIZE) / WIDE, YAW * side, TIP * side);
  const eye = go < PASS
    ? bend(from, HOLE, unit(from, HOLE).way, WAY, ONE.long, go / PASS)
    : bend(HOLE, TO, WAY, [0, 0, -1], TWO.long, (go - PASS) / (1 - PASS));
  const t = Math.min(1, go / (PASS * 0.86));
  const mix = t * t * (3 - 2 * t);
  const [a, b] = [aim(eye, [0, 0, 0]), aim(eye, ROOM)];
  const [yaw, tip] = go === 1 ? [0, 0] : a.map((n, i) => (mix === 1 ? b[i] : n + (b[i] - n) * mix));
  return { eye, yaw, tip };
}

export function room(cam: Cam, wide: number) {
  const [x, y, z] = seen(ROOM, cam).map((n) => (n * wide).toFixed(2));
  return `perspective(${EYE * wide}px) translate3d(${x}px, ${y}px, ${(EYE * wide + +z).toFixed(2)}px) rotateX(${cam.tip}rad) rotateY(${cam.yaw}rad)`;
}

export type View = { x: number; y: number; w: number };

const fore = ([x, y, z]: Spot): Spot => [x, y, Math.min(z, -EDGE)];
const cut = (p: Spot, q: Spot) => {
  const [d, e] = [-p[2] - EDGE, -q[2] - EDGE];
  return p.map((n, k) => n + ((q[k] - n) * d) / (d - e)) as Spot;
};
const flat = ([x, y, z]: Spot) => [(x / -z) * EYE, (y / -z) * EYE];
const edge = (p: Spot, q: Spot, wt: number) => {
  const [a, b] = [-p[2] > EDGE, -q[2] > EDGE];
  if (!a && !b) return [];
  return [[...flat(a ? p : cut(p, q)), ...flat(b ? q : cut(p, q)), wt]];
};

export const pane = (cam: Cam, high: number, wt: number) => {
  const box = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => (cam.eye[2] === TO[2]
    ? [x / 2, (y * high) / 2, -EYE] as Spot
    : seen([ROOM[0] + x / 2, ROOM[1] + (y * high) / 2, ROOM[2]], cam)));
  return box.flatMap((p, i) => edge(p, box[(i + 1) % 4], wt));
};

export type Veil = { box: number[]; rch: number; way: number[] };

export function bulk(path: string, img: HTMLImageElement) {
  const el = document.createElement('canvas');
  const make = gem(el, 0);
  if (!make) return null;
  const subs = read(path);
  let bare = true;
  el.className = 'deep';
  el.ariaHidden = 'true';
  make.dist('w', area(subs as [number, number][][], { x: 0, y: 0, r: 0.24 }, 256, 0.005));
  const load = () => {
    make.back(img);
    if (!bare) redo?.();
  };
  let redo: (() => void) | null = null;
  if (img.complete && img.naturalWidth) make.back(img);
  else img.addEventListener('load', load, { once: true });

  return {
    el,
    size: make.size,
    free() {
      img.removeEventListener('load', load);
      make.free();
      el.remove();
    },
    segs(cam: Cam) {
      if (cam.eye[2] <= -SLAB) return [];
      return subs.flatMap((sub) => {
        const [top, low] = [0, -SLAB].map((z) => sub.map((p) => seen([...p, z], cam)));
        return sub.flatMap((_, i) => {
          const k = (i + 1) % sub.length;
          return [...edge(top[i], top[k], 1), ...edge(low[i], low[k], 1), ...edge(top[i], low[i], 1)];
        });
      });
    },
    draw(cam: Cam, view: View, veil: Veil | null, high: number, glow: number) {
      const { x: cx, y: cy, w: wd } = view;
      redo = () => this.draw(cam, view, veil, high, glow);
      const shot = (p: Spot) => flat(p).map((n, i) => n * wd + (i ? cy : cx));
      const lim = (at: Cam) => {
        const all = subs.flatMap((sub) => sub.flatMap((p) => [0, -SLAB].map((z) => shot(fore(seen([...p, z], at))))));
        const [xs, ys] = [0, 1].map((i) => all.map((p) => p[i]));
        const { box } = veil!;
        const [dx, dy] = [Math.max(Math.min(...xs) - box[2], box[0] - Math.max(...xs), 0), Math.max(Math.min(...ys) - box[3], box[1] - Math.max(...ys), 0)];
        return Math.hypot(dx, dy);
      };
      const none = cam.eye[2] <= -SLAB;
      el.style.visibility = none ? 'hidden' : '';
      if (none && bare) return;
      bare = none;
      if (none) return make.draw([]);
      const axis = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map((p) => turn(p, cam));
      const k = 1 / (wd * EYE);
      const ray = [
        ...axis.map((p) => p[0] * k),
        ...axis.map((p) => p[1] * k),
        ...axis.map((p) => -(p[0] * cx + p[1] * cy) * k - p[2]),
      ];
      const need = veil ? 1 - Math.min(1, lim(cam) / Math.min(veil.rch, lim(look(0, 1)))) : 0;
      const from = veil ? Math.max(...[0, 2].flatMap((i) => [1, 3].map((j) => veil.box[i] * veil.way[0] + veil.box[j] * veil.way[1]))) + veil.rch * 0.06 : 0;
      make.draw([{
        dist: 'w', eye: cam.eye as Vec, ray, deep: SLAB, rad: RAD,
        pane: { at: ROOM, w: 1, h: high, seen: glow },
        fade: veil && need > 0 ? { way: veil.way, from, rch: veil.rch, need } : undefined,
      }]);
    },
  };
}
