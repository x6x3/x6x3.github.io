import { KEY, instructions } from '../content/machine';

/** The figure without the empty sides of its square, where it stands in for a character. */
export const NARROW = '40 0 184 256';

export const hex = (n: number, digits = 2) => n.toString(16).padStart(digits, '0');

/** The three instructions, carried out one after the other on a byte that was zero-extended into w0. */
export function run(byte: number) {
  const w0 = byte & 0xff;
  const z = w0 - KEY === 0 ? 1 : 0;
  return { w0, z, answer: z };
}

/** Instructions are stored lowest byte first. */
export const word = (bytes: number[]) => bytes.reduceRight((w, b) => ((w << 8) | b) >>> 0, 0);

export function character(byte: number) {
  const c = String.fromCharCode(byte);
  if (/[a-z]/i.test(c) && byte < 128) return `the letter ${c}`;
  if (/\d/.test(c)) return `the digit ${c}`;
  if (byte === 32) return 'a space';
  if (byte > 32 && byte < 127) return `the character ${c}`;
  return `the number ${byte}`;
}

export const compare = (byte: number) =>
  run(byte).z ? `0x${hex(byte)} is 0x${hex(KEY)}, so Z is 1.` : `0x${hex(byte)} is not 0x${hex(KEY)}, so Z is 0.`;

export const summary = (byte: number) => {
  const { answer } = run(byte);
  return `0x${hex(byte)}, ${character(byte)}. ${compare(byte)} The answer is ${answer}.`;
};

/** Splits `cmp w0, #0x63` around the number everything turns on. */
export const parts = instructions.map(({ text }) => text.split(`0x${hex(KEY)}`));

export type Token = { text: string; core: boolean };
type Line = (string | Token[])[];

const LEXEME = /\s+|"[^"]*"|0x\w+|\w+|==|::|->|[^\w\s]/g;
const CORE = /^(x|0x\w+|\d+|==|\^|\*|\+|opens)$/;

/** Lines of runs; a run holds the tokens between two spaces, so code wraps only where a space is. */
export const layout = (source: string) =>
  source.split('\n').map((line) => {
    const pieces: Line = [];
    for (const [text] of line.matchAll(LEXEME)) {
      if (!text.trim()) pieces.push(text);
      else {
        const token = { text, core: CORE.test(text) };
        const last = pieces.at(-1);
        if (Array.isArray(last)) last.push(token);
        else pieces.push([token]);
      }
    }
    return pieces;
  });

/** The sum is what the four versions share, so a narrow screen breaks the line around it and never inside it. */
export function phrases(line: Line): Line[] {
  const at = line.findIndex((piece, i) => Array.isArray(piece) && (line[i + 2] as Token[] | undefined)?.[0].text === '^');
  if (at < 0) return [line];
  const [x, end] = [line[at] as Token[], line.findIndex((piece) => Array.isArray(piece) && piece[0].text === '==')];
  const cut = x.length - 2;
  return [[...line.slice(0, at), x.slice(0, cut)], [x.slice(cut), ...line.slice(at + 1, end - 1)], [line[end - 1]], line.slice(end)];
}

export const tokens = (source: string) =>
  layout(source).flatMap((line) => line.flatMap((piece) => (typeof piece === 'string' ? [] : piece)));

/** Longest common run of tokens, in order: [place in a, place in b]. The core counts for more than punctuation. */
export function shared(a: Token[], b: Token[]) {
  const best = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  const weight = (t: Token) => (t.core ? 8 : 1);
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      const skip = Math.max(best[i + 1][j], best[i][j + 1]);
      best[i][j] = a[i].text === b[j].text ? Math.max(skip, weight(a[i]) + best[i + 1][j + 1]) : skip;
    }
  }
  const pairs: [number, number][] = [];
  for (let i = 0, j = 0; i < a.length && j < b.length; ) {
    if (a[i].text === b[j].text && best[i][j] === weight(a[i]) + best[i + 1][j + 1]) pairs.push([i++, j++]);
    else if (best[i + 1][j] >= best[i][j + 1]) i++;
    else j++;
  }
  return pairs;
}

/** Arrow keys on a 16 by 16 grid; undefined for a key the grid leaves alone. */
export function step(from: number, key: string, whole = false): number | undefined {
  const column = from & 15;
  switch (key) {
    case 'ArrowLeft': return Math.max(0, from - 1);
    case 'ArrowRight': return Math.min(255, from + 1);
    case 'ArrowUp': return from < 16 ? from : from - 16;
    case 'ArrowDown': return from > 239 ? from : from + 16;
    case 'Home': return whole ? 0 : from - column;
    case 'End': return whole ? 255 : from - column + 15;
    case 'PageUp': return column;
    case 'PageDown': return 240 + column;
  }
}

/** How long each scene stays, in window heights, and when its neighbours take over. */
export const beats = {
  languages: { length: 2, tail: 0.6 },
  /** Static begins this long before the code above has left. */
  static: { overlap: 1.3, length: 2.35, text: 1.05, leave: 0.35 },
  runtime: { overlap: 1.3, length: 1.9, text: 0.8, leave: 0 },
  tools: { overlap: 0, length: 2.3, text: 0, leave: 1.35 },
};

/** How long each scene's timeline is; the scroll plays it over the length above. */
export const played = { languages: 3, runtime: 2.5, tools: 3.3 };
