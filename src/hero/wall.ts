import { bio, lngs, lead, name, prac, prof } from '../content/public';
import { BOX } from '../mark/geometry';

const text = [
  name, prof, lead, ...bio, lngs,
  ...prac.flatMap(({ ttl: titl, text, usng: usn }) => [titl, text, usn]),
].join('\n');

const byts = new TextEncoder().encode(text);
const said: string[] = [...text].flatMap((c) => [c.trim(), ...Array(new TextEncoder().encode(c).length - 1).fill('')]);

export type Grid = { row: number; left: number; strt: number; w: number; h: number };
export const WIDE: Grid = { row: 155, left: 104, strt: 872, w: 6.6, h: 9.4 };
export const THIN: Grid = { row: 103, left: 60, strt: 978, w: 9.6, h: 12.8 };

export type Lay = {
  w: number;
  h: number;
  rat: number;
  x: number;
  y: number;
  unit: number;
  grid: Grid;
  calm: { left: number; top: number; right: number; bottom: number };
};

const mod = (n: number, m: number) => ((n % m) + m) % m;

export function wall(cnv: HTMLCanvasElement, l: Lay, copy: HTMLElement) {
  cnv.width = Math.round(l.w * l.rat);
  cnv.height = Math.round(l.h * l.rat);
  const ctx = cnv.getContext('2d')!;
  const mono = getComputedStyle(document.documentElement).getPropertyValue('--mono') || 'monospace';
  ctx.fillRect(0, 0, cnv.width, cnv.height);
  ctx.globalCompositeOperation = 'lighter';
  ctx.scale(cnv.width / l.w, cnv.height / l.h);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';

  const { row, left, strt: str } = l.grid;
  const [w, h] = [l.grid.w * l.unit, l.grid.h * l.unit];
  const [cx, cy] = [l.x + (BOX / 2) * l.unit, l.y + (BOX / 2) * l.unit];
  const cels: [number, number, number][] = [];
  for (let r = Math.floor(-cy / h) - 1; cy + r * h < l.h + h; r++) {
    for (let c = -left; c < row - left; c++) {
      const x = cx + (c + 0.5) * w;
      if (x > -w && x < l.w + w) cels.push([x, cy + (r + 0.5) * h, mod(str + r * row + c, byts.length)]);
    }
  }
  const digs = w * 0.62;
  ctx.font = `450 ${digs}px ${mono}`;
  for (const [x, y, i] of cels) {
    ctx.fillStyle = said[i] ? '#f00' : '#700';
    ctx.fillText(byts[i].toString(16).padStart(2, '0'), x, y + digs * 0.36);
  }
  const ltr = w * 1.34;
  ctx.font = `500 ${ltr}px ${mono}`;
  ctx.fillStyle = '#0f0';
  for (const [x, y, i] of cels) if (said[i]) ctx.fillText(said[i], x, y + ltr * 0.33);

  drcp(ctx, copy);
}

function drcp(ctx: CanvasRenderingContext2D, copy: HTMLElement) {
  const orig = copy.closest('.hero')!.getBoundingClientRect();
  const walk = document.createTreeWalker(copy, NodeFilter.SHOW_TEXT);
  const rng = document.createRange();
  ctx.textAlign = 'left';
  for (let node = walk.nextNode(); node; node = walk.nextNode()) {
    const sty = getComputedStyle(node.parentElement!);
    const [r] = sty.color.match(/\d+/g)!.map(Number);
    ctx.font = `${sty.fontWeight} ${sty.fontSize} ${sty.fontFamily}`;
    ctx.fillStyle = `rgb(0 0 ${r})`;
    const { fontBoundingBoxAscent: up, fontBoundingBoxDescent: down } = ctx.measureText('x');
    for (let i = 0; i < node.nodeValue!.length; i++) {
      const c = node.nodeValue![i];
      if (!c.trim()) continue;
      rng.setStart(node, i);
      rng.setEnd(node, i + 1);
      const box = rng.getBoundingClientRect();
      ctx.fillText(c, box.left - orig.left, box.top - orig.top + (box.height + up - down) / 2);
    }
  }
}
