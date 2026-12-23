export type Pt = [number, number];
export type Loop = Pt[];

const FONT = 360;
const FINE = 0.05;

function thin(pts: Loop): Loop {
  const keep = new Set([0, pts.length - 1]);
  const walk = (a: number, b: number) => {
    const [[x, y], [u, v]] = [pts[a], pts[b]];
    const long = Math.hypot(u - x, v - y) || 1;
    let [far, at] = [FINE, 0];
    for (let i = a + 1; i < b; i++) {
      const off = Math.abs((pts[i][0] - x) * (v - y) - (pts[i][1] - y) * (u - x)) / long;
      if (off > far) [far, at] = [off, i];
    }
    if (!at) return;
    keep.add(at);
    walk(a, at);
    walk(at, b);
  };
  const half = pts.length >> 1;
  keep.add(half);
  walk(0, half);
  walk(half, pts.length - 1);
  return [...keep].sort((a, b) => a - b).slice(0, -1).map((i) => pts[i]);
}

function calm(pts: Loop): Loop {
  const many = pts.length;
  const at = (i: number) => pts[(i + many) % many];
  return pts.map((p, i) => {
    const [a, b] = [at(i - 6), at(i + 6)];
    const [u, v, x, y] = [p[0] - a[0], p[1] - a[1], b[0] - p[0], b[1] - p[1]];
    if ((u * x + v * y) / (Math.hypot(u, v) * Math.hypot(x, y)) < 0.93) return p;
    const wide = [0, 1, 2, 3, 4, 5].map((k) => Math.exp((-k * k) / 14));
    const sum = [0, 0, 0];
    for (let k = -5; k <= 5; k++) {
      const [q, w] = [at(i + k), wide[Math.abs(k)]];
      sum[0] += q[0] * w;
      sum[1] += q[1] * w;
      sum[2] += w;
    }
    return [sum[0] / sum[2], sum[1] / sum[2]] as Pt;
  });
}

export function glyf(text: string, face: string, wt: string) {
  const el = document.createElement('canvas');
  const [w, h, base] = [FONT, Math.round(FONT * 1.2), FONT];
  el.width = w;
  el.height = h;
  const pen = el.getContext('2d', { willReadFrequently: true })!;
  pen.font = `${wt} ${FONT}px ${face}`;
  const { width: wide } = pen.measureText(text);
  const left = Math.round((w - wide) / 2);
  pen.fillText(text, left, base);
  const { data } = pen.getImageData(0, 0, w, h);
  const ink = (x: number, y: number) => data[(y * w + x) * 4 + 3] / 255 - 0.5;
  const next = new Map<number, [number, Pt]>();
  const slot = (x: number, y: number) => (y * w + x) * 2;
  const mid = (x: number, y: number, side: number): [number, Pt] => {
    const [a, b, c] = [x + +(side === 1), y + +(side === 2), side % 2];
    const [p, q] = [ink(a, b), ink(a + 1 - c, b + c)];
    const t = p / (p - q);
    return [slot(a, b) + c, [a + (c ? 0 : t) + 0.5 - left - wide / 2, b + (c ? t : 0) + 0.5 - base]];
  };
  for (let y = 0; y < h - 1; y++) {
    for (let x = 0; x < w - 1; x++) {
      const on = [ink(x, y) > 0, ink(x + 1, y) > 0, ink(x + 1, y + 1) > 0, ink(x, y + 1) > 0];
      const sum = +on[0] + +on[1] + +on[2] + +on[3];
      if (!sum || sum === 4) continue;
      for (let i = 0; i < 4; i++) {
        if (on[i] || !on[(i + 1) % 4]) continue;
        let k = (i + 1) % 4;
        while (on[(k + 1) % 4]) k = (k + 1) % 4;
        const [from, spot] = mid(x, y, i);
        next.set(from, [mid(x, y, k)[0], spot]);
      }
    }
  }
  const lops: Loop[] = [];
  while (next.size) {
    const pts: Loop = [];
    let at = next.keys().next().value!;
    while (next.has(at)) {
      const [to, spot] = next.get(at)!;
      next.delete(at);
      pts.push(spot);
      at = to;
    }
    if (pts.length > 8) lops.push(thin(((list) => [...list, list[0]])(calm(pts))).reverse().map(([x, y]) => [x / FONT, y / FONT]));
  }
  return lops;
}

export function oval(cx: number, cy: number, rx: number, ry: number, half: number): Loop[] {
  const ring = (side: number) => Array.from({ length: 60 }, (_, i): Pt => {
    const a = (side * i * Math.PI) / 30;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const long = Math.hypot(c * ry, s * rx);
    return [cx + rx * c + (side * half * c * ry) / long, cy + ry * s + (side * half * s * rx) / long];
  });
  return [ring(1), ring(-1)];
}

export function limb(path: string, half: number) {
  const subs: Loop[] = [];
  let pts: Loop = [];
  for (const [, key, args] of path.matchAll(/([MLC])([^MLC]*)/g)) {
    const n = (args.match(/-?[\d.]+/g) ?? []).map(Number);
    if (key === 'M') subs.push((pts = [[n[0], n[1]]]));
    else if (key === 'L') pts.push([n[0], n[1]]);
    else {
      const [x, y] = pts.at(-1)!;
      for (let i = 1; i < 4; i++) {
        const [t, u] = [i / 3, 1 - i / 3];
        const [a, b, c, d] = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
        pts.push([a * x + b * n[0] + c * n[2] + d * n[4], a * y + b * n[1] + c * n[3] + d * n[5]]);
      }
    }
  }
  return subs.map((mid) => {
    const way = mid.map((_, i) => {
      const [a, b] = [mid[Math.max(0, i - 1)], mid[Math.min(mid.length - 1, i + 1)]];
      return Math.atan2(b[1] - a[1], b[0] - a[0]);
    });
    const at = (i: number, turn: number): Pt => [mid[i][0] + half * Math.cos(way[i] + turn), mid[i][1] + half * Math.sin(way[i] + turn)];
    const last = mid.length - 1;
    const cap = (i: number, from: number) => Array.from({ length: 13 }, (_, k) => at(i, from + ((k + 1) * Math.PI) / 14));
    const quar = Math.PI / 2;
    return {
      mid,
      loop: [...mid.map((_, i) => at(i, -quar)), ...cap(last, -quar), ...mid.map((_, i) => at(last - i, quar)), ...cap(0, quar)] as Loop,
    };
  });
}
