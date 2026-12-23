import { cap, mix, part, soft, type Plan } from './deep';
import { glyf, limb, oval, type Loop, type Pt } from './outline';

type Vec = [number, number, number];
type Body = { lops: Loop[]; at: Vec; size: number; yaw: number; tip: number; deep: number; lit: number; mids?: Loop[]; dark?: number };
export type Spot = { x: number; y: number; k: number; tilt: number };

const SUN = [-0.56, -0.68, 0.47];
const PAGE = [9, 10, 11];
const HEAD = [243, 244, 245];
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
const near = ([x, y]: Pt, line: Loop) => {
  let far = Infinity;
  for (let i = 1; i < line.length; i++) {
    const [[a, b], [c, d]] = [line[i - 1], line[i]];
    const [u, v] = [c - a, d - b];
    const t = cap(((x - a) * u + (y - b) * v) / (u * u + v * v || 1));
    far = Math.min(far, Math.hypot(x - a - u * t, y - b - v * t));
  }
  return far;
};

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
    const lops = glyf(el.textContent!, sty.fontFamily, sty.fontWeight);
    return {
      lops: lops.map((loop) => loop.map(([x, y]): Pt => [x * size, y * size + line])),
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
  const pen = el.getContext('2d')!;

  const hub = [held ? page / 2 - base.left : (box(mark).left + box(thr).right) / 2 - base.left, lets[0].mid[1]];
  const eye = { x: page / 2 - base.left, y: held ? base.height / 2 : hub[1] };
  let dirt: number[] | null = null;

  const plot = (one: Body, yaw: number, tip: number) => {
    const { lops, mids, at, deep, lit, size: big, dark } = one;
    const tint = (rgb: number[]) => `rgb(${rgb.map((c, i) => Math.round(mix(PAGE[i], c, lit))).join(' ')})`;
    const [u, v, n] = ([[1, 0, 0], [0, 1, 0], [0, 0, 1]] as Vec[]).map((way) => spin(spin(way, one.yaw, one.tip), yaw, tip));
    const lay = (deep / 2) * big;
    const seat = spin([at[0] - hub[0], at[1] - hub[1], at[2] - lay], yaw, tip);
    const org = [seat[0] + hub[0] + n[0] * lay, seat[1] + hub[1] + n[1] * lay, seat[2] + n[2] * lay];
    const [low, tall] = [deep * big, deep > 0.2];
    const eyes = [eye.x - org[0], eye.y - org[1], far - org[2]];
    const [ex, ey, ez] = [u, v, n].map((way) => (way[0] * eyes[0] + way[1] * eyes[1] + way[2] * eyes[2]) / big);
    const [ox, oy] = [base.left * fine, -top * fine];
    const [sx, sy] = [u, v].map((way) => way[0] * SUN[0] + way[1] * SUN[1] + way[2] * SUN[2]);
    let [x0, y0, x1, y1] = dirt ?? [1e9, 1e9, -1e9, -1e9];

    const shot = lops.map((loop) => {
      const out = new Float32Array(loop.length * 5);
      loop.forEach(([a, b], i) => {
        const x = org[0] + (u[0] * a + v[0] * b) * big;
        const y = org[1] + (u[1] * a + v[1] * b) * big;
        const z = org[2] + (u[2] * a + v[2] * b) * big;
        for (let k = 0; k < (tall ? 2 : 1); k++) {
          const near = far / (far - z + k * n[2] * low);
          const px = (eye.x + (x - k * n[0] * low - eye.x) * near) * fine + ox;
          const py = (eye.y + (y - k * n[1] * low - eye.y) * near) * fine + oy;
          out[i * 5 + k * 2] = px;
          out[i * 5 + k * 2 + 1] = py;
          x0 = Math.min(x0, px);
          x1 = Math.max(x1, px);
          y0 = Math.min(y0, py);
          y1 = Math.max(y1, py);
        }
        out[i * 5 + 4] = z;
      });
      return out;
    });
    dirt = [x0, y0, x1, y1];
    if (dark) {
      pen.globalCompositeOperation = 'source-atop';
      const [xs, ys] = [0, 1].map((k) => shot[0].filter((_, i) => i % 5 === k));
      const [l, r, t, m] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
      const soft = pen.createRadialGradient(0, 0, 0, 0, 0, 1.5);
      const full = 0.5 * cap(dark / deep);
      for (const [at, k] of [[0, 0.3], [0.2, 0.42], [0.42, 0.9], [0.56, 1], [0.68, 0.72], [0.8, 0.34], [0.9, 0.09], [1, 0]]) soft.addColorStop(at, `rgb(9 10 11 / ${full * k})`);
      pen.fillStyle = soft;
      pen.setTransform((r - l) / 2, 0, 0, (m - t) / 2, (l + r) / 2 + dark * 0.4 * fine, (t + m) / 2 + dark * 0.5 * fine);
      pen.fillRect(-1.5, -1.5, 3, 3);
      pen.resetTransform();
      pen.globalCompositeOperation = 'source-over';
    }

    if (tall) {
      const runs: { loop: number; from: number; long: number; more: number; tone: number; far: number }[] = [];
      lops.forEach((loop, l) => {
        const many = loop.length;
        const sunk = mids && loop.map((p) => mids.some((mid, m) => m !== l && near(p, mid) < half - 0.3));
        let last: (typeof runs)[number] | null = null;
        for (let i = 0; i < many; i++) {
          const k = (i + 1) % many;
          const [p, q] = [loop[i], loop[k]];
          const [a, b] = [q[1] - p[1], p[0] - q[0]];
          if ((sunk && sunk[i] && sunk[k]) || a * (ex - p[0]) + b * (ey - p[1]) <= 0) {
            last = null;
            continue;
          }
          const tone = 44 + 150 * Math.max(0, (a * sx + b * sy) / (Math.hypot(a, b) || 1));
          if (last && Math.abs(last.tone - tone) < 5 && last.long < 8) last.long++;
          else {
            if (last) last.more = 1;
            runs.push((last = { loop: l, from: i, long: 1, more: 0, tone, far: far - shot[l][i * 5 + 4] }));
          }
        }
      });
      runs.sort((a, b) => b.far - a.far);
      for (const { loop, from, long, more, tone } of runs) {
        const [pts, many] = [shot[loop], lops[loop].length];
        const mid = ((from + (long >> 1)) % many) * 5;
        const end = ((from + long) % many) * 5;
        const [x, y] = [pts[mid], pts[mid + 1]];
        const [a, b] = [pts[end] - pts[from * 5], pts[end + 1] - pts[from * 5 + 1]];
        const flat = a * a + b * b || 1;
        const off = ((pts[mid + 3] - y) * a - (pts[mid + 2] - x) * b) / flat;
        const hue = pen.createLinearGradient(x, y, x - b * off, y + a * off);
        hue.addColorStop(0, tint([tone, tone + 1, tone + 3]));
        hue.addColorStop(1, tint([tone * 0.6, tone * 0.6 + 1, tone * 0.6 + 3]));
        pen.beginPath();
        const [dx, dy] = [(b * off) / 40, (-a * off) / 40];
        for (let i = 0; i <= long + more; i++) pen.lineTo(pts[((from + i) % many) * 5] + dx, pts[((from + i) % many) * 5 + 1] + dy);
        for (let i = long + more; i >= 0; i--) pen.lineTo(pts[((from + i) % many) * 5 + 2], pts[((from + i) % many) * 5 + 3]);
        pen.closePath();
        pen.fillStyle = hue;
        pen.fill();
      }
    }
    if (ez <= 0) return;
    pen.fillStyle = tint(HEAD.map((c) => c * mix(0.62, 1, cap(n[2]))));
    pen.beginPath();
    for (const pts of shot) {
      for (let i = 0; i < pts.length; i += 5) {
        if (i) pen.lineTo(pts[i], pts[i + 1]);
        else pen.moveTo(pts[i], pts[i + 1]);
      }
      pen.closePath();
    }
    pen.fill();
  };

  const wipe = () => {
    if (dirt) pen.clearRect(dirt[0] - 4, dirt[1] - 4, dirt[2] - dirt[0] + 8, dirt[3] - dirt[1] + 8);
    dirt = null;
  };

  const show = (t: number, spot: Spot, seen: boolean) => {
    const done = t >= end;
    text.style.opacity = done ? '' : '0';
    el.style.display = done || !seen ? 'none' : '';
    wipe();
    if (done || !seen) return;
    const late = t - from;
    const land = part(t, plan.fly);
    const yaw = keys([[plan.fly[0], 0], [plan.fly[1], YAW], [from + 0.9, YAW * 0.8], [from + 1.2, YAW], [end - 0.04, 0]], t);
    const tip = (yaw * TIP) / YAW;
    const flat = keys([[from + 1.3, 1], [end - 0.04, 0]], t);
    const deep = size * DEEP * flat;
    const slid = keys([[0.5, step], [0.76, step / 2], [1.2, step / 2], [1.62, 0]], late);
    const open = 1 - soft(part(late, [0.5, 0.76]));
    const gray = mix(1, 0.5, keys([[0.6, 0], [0.76, 1], [1.02, 1], [1.18, 0]], late));
    const list: Body[] = [];
    const letr = (i: number, x: number, more: Partial<Body>) =>
      list.push({ lops: lets[i].lops, at: [x, lets[i].mid[1], 0], size: 1, yaw: 0, tip: 0, deep, lit: 1, ...more });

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
      if (come > 0 && swap < 0.5) letr(1, lets[1].mid[0] + slid, { yaw: (deg - yaw) * (1 - soft(come)) - (deg + yaw) * soft(swap) * 2, lit: soft(cap(come * 4)) });
      if (swap >= 0.5) letr(2, lets[2].mid[0] + slid, { yaw: 2 * (deg - yaw) * (1 - soft(swap)) });
      letr(0, lets[0].mid[0] + slid, { lit: gray });
      const here = part(late, [0.4, 0.62]);
      if (here > 0) {
        const at = (key: string) => Number(ring.getAttribute(key));
        const loc = (loop: Loop) => loop.map(([x, y]): Pt => [x * unit, y * unit]);
        const lims = limb(body.getAttribute('d')!, half / unit);
        const spot: Vec = [orig[0] + slid - step * 0.4 * (1 - soft(here)), orig[1], 0];
        const same = { at: spot, size: 1, yaw: 0, tip: 0, deep, lit: soft(here) * gray };
        list.push({ ...same, lops: lims.map(({ loop }) => loc(loop)), mids: lims.map(({ mid }) => loc(mid)) });
        const u = part(late, [1.14, end - from]);
        const lift = deep * LIFT * soft(part(u, [0.02, 0.16])) * (1 - soft(part(u, [0.62, 0.9])));
        list.push({ ...same, at: [spot[0], spot[1], lift], lops: oval(at('cx'), at('cy'), at('rx'), at('ry'), half / unit).map(loc), dark: lift });
      }
    }
    for (const one of list) plot(one, yaw, tip);
  };

  return {
    show,
    stop: () => {
      el.remove();
      text.style.opacity = '';
    },
  };
}
