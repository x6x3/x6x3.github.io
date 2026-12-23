import { KEY, inss } from '../content/machine';

export const THIN = '40 0 184 256';

export const hex = (n: number, digs = 2) => n.toString(16).padStart(digs, '0');

export function run(byte: number) {
  const w0 = byte & 0xff;
  const z = w0 - KEY === 0 ? 1 : 0;
  return { w0, z, ans: z };
}

export const word = (byts: number[]) => byts.reduceRight((w, b) => ((w << 8) | b) >>> 0, 0);

export function char(byte: number) {
  const c = String.fromCharCode(byte);
  if (/[a-z]/i.test(c) && byte < 128) return `the letter ${c}`;
  if (/\d/.test(c)) return `the digit ${c}`;
  if (byte === 32) return 'a space';
  if (byte > 32 && byte < 127) return `the character ${c}`;
  return `the number ${byte}`;
}

export const cmpr = (byte: number) =>
  run(byte).z ? `0x${hex(byte)} is 0x${hex(KEY)}, so Z is 1.` : `0x${hex(byte)} is not 0x${hex(KEY)}, so Z is 0.`;

export const smry = (byte: number) => {
  const { ans: answ } = run(byte);
  return `0x${hex(byte)}, ${char(byte)}. ${cmpr(byte)} The answer is ${answ}.`;
};

export const prts = inss.map(({ text }) => text.split(`0x${hex(KEY)}`));

export type Tok = { text: string; core: boolean };
type Line = (string | Tok[])[];

const LEX = /\s+|"[^"]*"|0x\w+|\w+|==|::|->|[^\w\s]/g;
const CORE = /^(x|0x\w+|\d+|==|\^|\*|\+|opens)$/;

export const lay = (src: string) =>
  src.split('\n').map((line) => {
    const pcs: Line = [];
    for (const [text] of line.matchAll(LEX)) {
      if (!text.trim()) pcs.push(text);
      else {
        const tok = { text, core: CORE.test(text) };
        const last = pcs.at(-1);
        if (Array.isArray(last)) last.push(tok);
        else pcs.push([tok]);
      }
    }
    return pcs;
  });

export function phrs(line: Line): Line[] {
  const at = line.findIndex((pc, i) => Array.isArray(pc) && (line[i + 2] as Tok[] | undefined)?.[0].text === '^');
  if (at < 0) return [line];
  const [x, end] = [line[at] as Tok[], line.findIndex((pc) => Array.isArray(pc) && pc[0].text === '==')];
  const cut = x.length - 2;
  return [[...line.slice(0, at), x.slice(0, cut)], [x.slice(cut), ...line.slice(at + 1, end - 1)], [line[end - 1]], line.slice(end)];
}

export const toks = (src: string) =>
  lay(src).flatMap((line) => line.flatMap((pc) => (typeof pc === 'string' ? [] : pc)));

export function both(a: Tok[], b: Tok[]) {
  const best = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  const wt = (t: Tok) => (t.core ? 8 : 1);
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      const skip = Math.max(best[i + 1][j], best[i][j + 1]);
      best[i][j] = a[i].text === b[j].text ? Math.max(skip, wt(a[i]) + best[i + 1][j + 1]) : skip;
    }
  }
  const prs: [number, number][] = [];
  for (let i = 0, j = 0; i < a.length && j < b.length; ) {
    if (a[i].text === b[j].text && best[i][j] === wt(a[i]) + best[i + 1][j + 1]) prs.push([i++, j++]);
    else if (best[i + 1][j] >= best[i][j + 1]) i++;
    else j++;
  }
  return prs;
}

export function step(from: number, key: string, all = false): number | undefined {
  const col = from & 15;
  switch (key) {
    case 'ArrowLeft': return Math.max(0, from - 1);
    case 'ArrowRight': return Math.min(255, from + 1);
    case 'ArrowUp': return from < 16 ? from : from - 16;
    case 'ArrowDown': return from > 239 ? from : from + 16;
    case 'Home': return all ? 0 : from - col;
    case 'End': return all ? 255 : from - col + 15;
    case 'PageUp': return col;
    case 'PageDown': return 240 + col;
  }
}

export const bts = {
  lngs: { len: 2, tail: 0.6 },
  stic: { lap: 1.3, len: 2.35, text: 1.05, left: 0.35 },
  rtim: { lap: 1.3, len: 1.9, text: 0.8, left: 0 },
  tool: { lap: 0, len: 2.3, text: 0, left: 1.35 },
};

export const plyd = { lngs: 3, rtim: 2.5, tool: 3.3 };
