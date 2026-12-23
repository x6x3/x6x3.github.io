import type { Loop } from '../story/outline';

export type Rect = { x: number; y: number; r: number };
export type Dist = { rect: Rect; many: number; data: Float32Array };

const gap = (x: number, y: number, a: number, b: number, c: number, d: number) => {
  const [u, v] = [c - a, d - b];
  const t = Math.min(1, Math.max(0, ((x - a) * u + (y - b) * v) / (u * u + v * v || 1)));
  const [p, q] = [x - a - u * t, y - b - v * t];
  return p * p + q * q;
};

function blur(data: Float32Array, many: number, wide: number) {
  const far = Math.ceil(wide * 2.6);
  const wts = Array.from({ length: far + 1 }, (_, i) => Math.exp((-i * i) / (2 * wide * wide)));
  const sum = wts[0] + 2 * wts.slice(1).reduce((a, b) => a + b, 0);
  const pass = (from: number, step: number, line: number) => {
    const row = new Float32Array(many);
    for (let k = 0; k < many; k++) {
      for (let i = 0; i < many; i++) row[i] = data[(k * line + i * step) * 2 + from];
      for (let i = 0; i < many; i++) {
        let all = row[i] * wts[0];
        for (let j = 1; j <= far; j++) all += (row[Math.max(0, i - j)] + row[Math.min(many - 1, i + j)]) * wts[j];
        data[(k * line + i * step) * 2 + 1] = all / sum;
      }
    }
  };
  pass(0, 1, many);
  pass(1, many, 1);
}

export function area(lops: Loop[], rect: Rect, many: number, soft: number): Dist {
  const data = new Float32Array(many * many * 2);
  const segs = lops.flatMap((loop) => loop.map(([a, b], i) => [a, b, ...loop[(i + 1) % loop.length]]));
  for (let j = 0; j < many; j++) {
    const y = rect.y + ((j + 0.5) / many * 2 - 1) * rect.r;
    for (let i = 0; i < many; i++) {
      const x = rect.x + ((i + 0.5) / many * 2 - 1) * rect.r;
      let far = Infinity;
      let odd = false;
      for (const [a, b, c, d] of segs) {
        far = Math.min(far, gap(x, y, a, b, c, d));
        if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) odd = !odd;
      }
      data[(j * many + i) * 2] = Math.sqrt(far) * (odd ? -1 : 1);
    }
  }
  blur(data, many, (soft / rect.r / 2) * many);
  return { rect, many, data };
}

export function wire(mids: Loop[], half: number, rect: Rect, many: number, melt: number, shut = false): Dist {
  const data = new Float32Array(many * many * 2);
  const segs = mids.map((mid) => mid.slice(shut ? 0 : 1).map(([c, d], i) => [...mid[shut ? (i + mid.length - 1) % mid.length : i], c, d]));
  for (let j = 0; j < many; j++) {
    const y = rect.y + ((j + 0.5) / many * 2 - 1) * rect.r;
    for (let i = 0; i < many; i++) {
      const x = rect.x + ((i + 0.5) / many * 2 - 1) * rect.r;
      let hard = Infinity;
      let soft = Infinity;
      for (const list of segs) {
        let far = Infinity;
        for (const [a, b, c, d] of list) far = Math.min(far, gap(x, y, a, b, c, d));
        far = Math.sqrt(far);
        const h = Math.max(melt - Math.abs(soft - far), 0) / melt;
        soft = Math.min(soft, far) - (soft < Infinity ? h * h * melt * 0.25 : 0);
        hard = Math.min(hard, far);
      }
      const at = (j * many + i) * 2;
      data[at] = hard - half;
      data[at + 1] = soft - half;
    }
  }
  return { rect, many, data };
}
