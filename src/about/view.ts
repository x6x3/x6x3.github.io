import type { Pnt } from '../mark/geometry';
import { flat, SCRN, TALL } from './mac';

export type Byte = { hex: string; char: string; i: number };
export type Look = { list: readonly Byte[]; cols: number; row: number; at: number; turn: (i: number) => number };

const [WIDE, MONO] = [SCRN.x * 2, 0.6024];
const hex = (n: number, w: number) => n.toString(16).padStart(w, '0');

export function dump(pen: CanvasRenderingContext2D, on: (u: number, v: number) => Pnt, { list, cols, row, at, turn }: Look, face: string) {
  const pad = cols > 4 ? 13 : 15;
  const cell = (WIDE - 2 * pad) / (3 + 1.4 + cols * 2.5 + 1.2 + cols);
  const size = cell / MONO;
  const high = size * 1.52;
  const [top, foot] = [17, TALL - 8];
  const mid = top + (foot - top) * 0.6;
  const [hexs, chrs] = [pad + cell * 4.4, WIDE - pad - cell * cols];
  const last = Math.ceil(list.length / cols);
  const font = `500 ${size.toFixed(2)}px ${face}`;

  const fore = Math.floor(at / cols);
  const band = mid + (fore - row) * high;
  const strp = [[0, band - high / 2], [WIDE, band - high / 2], [WIDE, band + high / 2], [0, band + high / 2]] as const;
  pen.beginPath();
  strp.forEach(([u, v], i) => (i ? pen.lineTo(...on(u, v)) : pen.moveTo(...on(u, v))));
  pen.fillStyle = '#24262b';
  pen.fill();

  const put = (u: number, v: number, draw: () => void) => {
    pen.save();
    flat(pen, on, u, v);
    draw();
    pen.restore();
  };
  pen.textAlign = 'left';
  pen.textBaseline = 'alphabetic';
  pen.font = font;
  const base = size * 0.35;
  const from = Math.max(0, Math.floor(row - (mid - top) / high) - 1);
  const to = Math.min(last, Math.ceil(row + (TALL - mid) / high) + 1);
  for (let r = from; r < to; r++) {
    const y = mid + (r - row) * high;
    const fade = Math.min(1, Math.max(0, (y - 4) / 14)) * Math.min(1, Math.max(0, (TALL - y + 4) / 14));
    if (fade < 0.02) continue;
    pen.globalAlpha = fade;
    const here = r === fore;
    put(pad, y, () => {
      pen.fillStyle = here ? '#c3c5c9' : '#6f737b';
      pen.fillText(hex(r * cols, 3), 0, base);
    });
    for (let g = 0; g < cols; g += 4) {
      const x = hexs + g * 2.5 * cell;
      put(x, y, () => {
        for (let k = g; k < g + 4; k++) {
          const one = list[r * cols + k];
          if (!one) break;
          const t = turn(one.i);
          const now = r * cols + k === at;
          const u = (k - g) * 2.5 * cell;
          if (now) {
            pen.fillStyle = '#f3f4f5';
            pen.fillRect(u - 0.22 * cell, -size * 0.6, 2.44 * cell, size * 1.2);
          }
          pen.fillStyle = now ? '#0b0c0d' : t > 0.4 ? '#a4a8af' : '#7c8088';
          pen.fillText(one.hex, u, base);
        }
      });
      put(chrs + g * cell, y, () => {
        for (let k = g; k < g + 4; k++) {
          const one = list[r * cols + k];
          if (!one) break;
          const done = turn(one.i) > 0.6;
          pen.fillStyle = done ? '#f3f4f5' : '#4a4d54';
          pen.fillText(done ? one.char : '.', (k - g) * cell, base);
        }
      });
    }
  }
  pen.globalAlpha = 1;
}
