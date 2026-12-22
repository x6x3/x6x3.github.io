import { biography, languages, lead, name, practice, profession } from '../content/public';
import { BOX } from '../mark/geometry';

const text = [
  name, profession, lead, ...biography, languages,
  ...practice.flatMap(({ title, text, using }) => [title, text, using]),
].join('\n');

const bytes = new TextEncoder().encode(text);
/** What each byte says: a character sits on its first byte, the rest of it is silent. */
const said: string[] = [...text].flatMap((c) => [c.trim(), ...Array(new TextEncoder().encode(c).length - 1).fill('')]);

/** Bytes are laid out around the figure, not the window, so the same ones always lie behind it. */
export type Grid = { row: number; left: number; start: number; w: number; h: number };
export const WIDE: Grid = { row: 155, left: 104, start: 872, w: 6.6, h: 9.4 };
export const NARROW: Grid = { row: 103, left: 60, start: 978, w: 9.6, h: 12.8 };

export type Layout = {
  width: number;
  height: number;
  ratio: number;
  /** The figure's box: its left, its top, and the pixels in one unit of the mark. */
  x: number;
  y: number;
  unit: number;
  grid: Grid;
  /** What the copy covers, relative to the hero. */
  calm: { left: number; top: number; right: number; bottom: number };
};

const mod = (n: number, m: number) => ((n % m) + m) % m;

/** Red holds the bytes, green what they say, blue the copy, all in one place so they cannot drift apart. */
export function drawWall(canvas: HTMLCanvasElement, l: Layout, copy: HTMLElement) {
  canvas.width = Math.round(l.width * l.ratio);
  canvas.height = Math.round(l.height * l.ratio);
  const ctx = canvas.getContext('2d')!;
  const mono = getComputedStyle(document.documentElement).getPropertyValue('--mono') || 'monospace';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.globalCompositeOperation = 'lighter';
  ctx.scale(canvas.width / l.width, canvas.height / l.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';

  const { row, left, start } = l.grid;
  const [w, h] = [l.grid.w * l.unit, l.grid.h * l.unit];
  const [cx, cy] = [l.x + (BOX / 2) * l.unit, l.y + (BOX / 2) * l.unit];
  const cells: [number, number, number][] = [];
  for (let r = Math.floor(-cy / h) - 1; cy + r * h < l.height + h; r++) {
    for (let c = -left; c < row - left; c++) {
      const x = cx + (c + 0.5) * w;
      if (x > -w && x < l.width + w) cells.push([x, cy + (r + 0.5) * h, mod(start + r * row + c, bytes.length)]);
    }
  }
  const digits = w * 0.62;
  ctx.font = `450 ${digits}px ${mono}`;
  for (const [x, y, i] of cells) {
    ctx.fillStyle = said[i] ? '#f00' : '#700';
    ctx.fillText(bytes[i].toString(16).padStart(2, '0'), x, y + digits * 0.36);
  }
  const letter = w * 1.34;
  ctx.font = `500 ${letter}px ${mono}`;
  ctx.fillStyle = '#0f0';
  for (const [x, y, i] of cells) if (said[i]) ctx.fillText(said[i], x, y + letter * 0.33);

  drawCopy(ctx, copy);
}

/** Each letter goes exactly where the browser put it, whatever the kerning and wrapping. */
function drawCopy(ctx: CanvasRenderingContext2D, copy: HTMLElement) {
  const origin = copy.closest('.hero')!.getBoundingClientRect();
  const walker = document.createTreeWalker(copy, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  ctx.textAlign = 'left';
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const style = getComputedStyle(node.parentElement!);
    const [r] = style.color.match(/\d+/g)!.map(Number);
    ctx.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    ctx.fillStyle = `rgb(0 0 ${r})`;
    const { fontBoundingBoxAscent: up, fontBoundingBoxDescent: down } = ctx.measureText('x');
    for (let i = 0; i < node.nodeValue!.length; i++) {
      const c = node.nodeValue![i];
      if (!c.trim()) continue;
      range.setStart(node, i);
      range.setEnd(node, i + 1);
      const box = range.getBoundingClientRect();
      ctx.fillText(c, box.left - origin.left, box.top - origin.top + (box.height + up - down) / 2);
    }
  }
}
