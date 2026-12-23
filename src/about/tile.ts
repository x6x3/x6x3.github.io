import type { Byte } from './view';

export type Hole = { x: number; y: number; r: number };
type Tile = { char: string; bits: string; x: number; wide: number; home: number; row: number; t: number; away: boolean; got: boolean };
export type Word = { from: number; to: number; row: number };
export type Glyf = { x: number; home: number; mid: number; base: number; char: string; bits: string; one: string };
type Row = { top: number; base: number; from: number; to: number; box: number; low: number; sign: string };

const PAD = 12;
const TURN = 0.38;
const TIME = 0.46;
const LEAD = 8;
const FAR = 420;
const DIM = 104;
const LIT = 243;
const BODY = 197;

const byte = new TextEncoder();
const code = (char: string) => [...byte.encode(char)].map((n) => n.toString(2).padStart(8, '0')).join('');
const clip = (n: number) => Math.min(1, Math.max(0, n));
const soft = (t: number) => t * t * (3 - 2 * t);
const gray = (n: number) => `rgb(${n | 0} ${(n + 1.5) | 0} ${(n + 4) | 0})`;

export function tile(root: HTMLElement) {
  const page = [...root.querySelectorAll('p')];
  const el = document.createElement('canvas');
  el.className = 'bits';
  el.ariaHidden = 'true';
  root.append(el);
  const pen = el.getContext('2d')!;
  let list: Tile[] = [];
  let rows: Row[] = [];
  let ends: number[] = [];
  let wrds: Word[] = [];
  let byts: Byte[] = [];
  let frst: number[] = [];
  let boxs: { x: number; y: number; w: number; h: number }[] = [];
  let sans = '';
  let mono = '';
  let size = 16;
  let line = 24;
  let high = 0;
  let wide = 0;
  let last = 0;

  const read = () => {
    const home = root.getBoundingClientRect();
    const look = getComputedStyle(page[0]);
    size = parseFloat(look.fontSize);
    line = parseFloat(look.lineHeight) || size * 1.58;
    sans = `${look.fontWeight} ${size}px ${look.fontFamily}`;
    mono = `450 ${(size * 0.62).toFixed(2)}px ${getComputedStyle(root).getPropertyValue('--mono')}`;
    [wide, high] = [home.width, home.height];
    pen.font = sans;
    const m = pen.measureText('Hg');
    const [up, down] = [m.fontBoundingBoxAscent, m.fontBoundingBoxDescent];
    const old = list;
    [list, rows, ends, wrds] = [[], [], [], []];
    const span = document.createRange();
    boxs = page.map((p, box) => {
      const node = p.firstChild as Text;
      let at = 0;
      let top = -99;
      let word: Tile[] = [];
      const seal = () => {
        if (!word.length) return;
        const [a, z] = [word[0], word[word.length - 1]];
        const span = z.x + z.wide - a.x;
        const step = Math.max(span / word.length, size * 0.37);
        word.forEach((one, i) => (one.home = a.x + span / 2 + (i + 0.5 - word.length / 2) * step));
        ends.push(list.length);
        wrds.push({ from: list.length - word.length, to: list.length, row: a.row });
        word = [];
      };
      for (const char of node.data) {
        span.setStart(node, at);
        span.setEnd(node, (at += char.length));
        const r = span.getBoundingClientRect();
        const gap = char === ' ';
        if (gap) seal();
        else if (Math.abs(r.top - home.top - top) > size / 2) {
          top = r.top - home.top;
          rows.push({ top: top + r.height / 2 - line / 2, base: top + (r.height + up - down) / 2, from: list.length, to: 0, box, low: 0, sign: '' });
        }
        const one = { char, bits: code(char), x: r.left - home.left, wide: r.width, home: 0, row: rows.length - 1, t: old[list.length]?.t ?? 0, away: false, got: false };
        list.push(one);
        rows[rows.length - 1].to = list.length;
        if (!gap) word.push(one);
      }
      seal();
      const r = p.getBoundingClientRect();
      return { x: r.left - home.left, y: r.top - home.top, w: r.width, h: r.height };
    });
    rows.forEach((row, i) => (row.low = rows[i + 1]?.box === row.box ? rows[i + 1].top : row.top + line));
    [byts, frst] = [[], []];
    list.forEach(({ char, row }, i) => {
      if (i && rows[row].box !== rows[list[i - 1].row].box) byts.push({ hex: '0a', char: ' ', i });
      frst.push(byts.length);
      byte.encode(char).forEach((n, k) => byts.push({ hex: n.toString(16).padStart(2, '0'), char: k ? ' ' : char, i }));
    });
    const k = Math.min(3, devicePixelRatio || 1);
    el.width = Math.round((wide + 2 * PAD) * k);
    el.height = Math.round((high + 2 * PAD) * k);
    el.style.cssText = `left:${-PAD}px;top:${-PAD}px;width:${wide + 2 * PAD}px;height:${high + 2 * PAD}px`;
    pen.setTransform(k, 0, 0, k, PAD * k, PAD * k);
    pen.textAlign = 'center';
  };

  const mark = (text: string, x: number, y: number, sy: number, grow: number, tone: number, fade: number) => {
    if (sy < 0.03 || fade < 0.02) return;
    pen.save();
    pen.translate(x, y);
    pen.scale(grow, grow * sy);
    pen.globalAlpha = fade;
    pen.fillStyle = gray(tone);
    pen.fillText(text, 0, 0);
    pen.restore();
  };

  const draw = (row: Row, edge: number, lead: number, hole: Hole[]) => {
    pen.clearRect(-PAD, row.top, wide + 2 * PAD, line);
    const cap = size * 0.7;
    const mid = row.base - cap / 2;
    const half = size * 0.46;
    for (let i = row.from; i < row.to; i++) {
      const { char, bits, x, wide: w, home, t, away } = list[i];
      if (char === ' ' || away || (t === 1 && i < last)) continue;
      const near = lead * soft(clip(1 - (i - edge) / LEAD));
      let fade = 1;
      for (const one of hole) fade *= soft(clip((Math.hypot((home - one.x) * 0.92, mid - one.y) / one.r - 1) * 3));
      if (t < 1) {
        const u = clip(t / TURN);
        const v = soft(clip((t - TURN) / (1 - TURN)));
        const a = (v * Math.PI) / 2;
        const z = 74 * soft(u) * (1 - v * v);
        const s = FAR / (FAR - z);
        const y = mid - z * 0.05;
        const to = x + w / 2;
        const here = home + (to - home) * soft(clip(u * 0.4 + v));
        const bit = u > 0 ? bits[Math.min(bits.length - 1, (u * bits.length) | 0)] : bits[i % bits.length];
        const tone = DIM + (LIT - DIM) * Math.max(soft(u), 0.8 * near);
        const lift = size * 0.225;
        pen.font = mono;
        mark(bit, here, y - half * Math.sin(a) * s + lift * Math.cos(a) * s, Math.cos(a), s, tone * (1 - 0.6 * v), fade);
        if (v > 0) {
          pen.font = sans;
          mark(char, here, y + half * Math.cos(a) * s + (cap / 2) * Math.sin(a) * s, Math.sin(a), s, DIM + (LIT - DIM) * v, 1);
        }
      } else {
        pen.font = sans;
        mark(char, x + w / 2, row.base, 1, 1, BODY, 1);
      }
    }
  };

  const mask = () => {
    let open = list.findIndex((one) => one.t < 1);
    if (open < 0) open = list.length;
    last = open;
    const row = open < list.length ? rows[list[open].row] : null;
    page.forEach((p, i) => {
      const box = boxs[i];
      let cut = '';
      if (row && i > row.box) cut = 'inset(0 0 100%)';
      else if (row && i === row.box) {
        const [a, b, c] = [row.top - box.y, row.low - box.y, list[open].x - box.x - 0.5].map((n) => n.toFixed(1));
        const [l, r] = ['-9px', `${(box.w + 9).toFixed(1)}px`];
        cut = open === row.from && row.top - box.y < 1 ? 'inset(0 0 100%)' : `polygon(${l} -9px,${r} -9px,${r} ${a}px,${c}px ${a}px,${c}px ${b}px,${l} ${b}px)`;
      }
      if (p.dataset.cut === cut) return;
      p.dataset.cut = cut;
      p.style.clipPath = cut;
    });
  };

  return {
    read,
    size: () => ({ wide, high, all: list.length }),
    snap(at: number) {
      list.forEach((one, i) => {
        one.t = +(i < at);
        one.away = one.got = false;
      });
      rows.forEach((row) => (row.sign = ''));
    },
    rch(y: number) {
      if (y <= 0) return 0;
      const row = rows.find(({ low }) => y < low);
      if (!row) return list.length;
      const at = row.from + clip((y - row.top) / line) * (row.to - row.from);
      return at <= row.from ? row.from && ends.findLast((n) => n <= row.from)! : ends.find((n) => n >= at)!;
    },
    spot(at: number) {
      const one = list[Math.min(list.length - 1, Math.max(0, Math.ceil(at) - 1))];
      const row = rows[one.row];
      return { x: clip((one.x + one.wide) / wide), y: (row.top + row.low) / 2, row: one.row };
    },
    wrds: () => wrds,
    byts: () => byts,
    byte: (i: number) => frst[Math.min(frst.length - 1, Math.max(0, i))] ?? 0,
    font: () => ({ sans, size, line }),
    get: (i: number) => list[i],
    got: (i: number) => (list[i].got ? 1 : list[i].t),
    glyf: ({ from, to }: Word): Glyf[] => list.slice(from, to).map(({ x, wide: w, home, char, bits, row }, j) => {
      const { base } = rows[row];
      return { x: x + w / 2, home, base, mid: base - size * 0.35, char, bits, one: bits[(from + j) % bits.length] };
    }),
    lift({ from, to }: Word) {
      for (let i = from; i < to; i++) if (list[i].t < 1) [list[i].away, list[i].t] = [true, 0];
    },
    land(i: number) {
      [list[i].away, list[i].t] = [false, 1];
    },
    step(edge: number, past: number, sure: number, dt: number) {
      const rate = dt / TIME;
      let live = false;
      list.forEach((one, i) => {
        if (i < sure) [one.t, one.away] = [1, false];
        else if (one.away) return;
        else if (i < edge) one.t = Math.min(1, one.t + rate * (i >= past ? clip((edge - i) / (edge - past)) : 1));
        else one.t = Math.max(0, one.t - rate);
        if (one.t > 0 && one.t < 1) live = true;
      });
      return live;
    },
    show(edge: number, lead: number, hole: Hole[]) {
      mask();
      rows.forEach((row) => {
        let live = false;
        let sum = 0;
        for (let k = row.from; k < row.to; k++) {
          const { t, away } = list[k];
          sum += away ? 0.01 * (k + 1) : t;
          if (t > 0 && t < 1) live = true;
        }
        const near = hole.filter((one) => Math.abs((row.top + row.low) / 2 - one.y) < one.r * 1.5 + line);
        const ours = edge > row.from - LEAD && edge < row.to + 1;
        const sign = `${sum}|${Math.max(row.from, Math.min(row.to, last))}|${ours ? `${edge.toFixed(1)} ${lead.toFixed(2)}` : ''}|${near.map((one) => `${one.x.toFixed(1)} ${one.y.toFixed(1)}`).join()}`;
        if (!live && sign === row.sign) return;
        row.sign = live ? '' : sign;
        draw(row, edge, lead, near);
      });
    },
    stop() {
      el.remove();
      for (const p of page) {
        p.style.clipPath = '';
        delete p.dataset.cut;
      }
    },
  };
}
