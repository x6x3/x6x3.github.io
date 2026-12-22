import type { CSSProperties } from 'react';
import type { Release } from '../content/project';

/** Enough for the widest frame. */
const CELLS = 640;

/** The words again and again as bytes, and the same cells as the letters they stand for. */
function read(words: string) {
  const cells = [...`${words} `].flatMap((letter) => {
    const bytes = [...new TextEncoder().encode(letter)];
    return bytes.map((byte, i) => [byte.toString(16).padStart(2, '0'), i || letter === ' ' ? '\u00a0\u00a0' : `${letter}\u00a0`]);
  });
  const all = Array.from({ length: CELLS }, (_, i) => cells[i % cells.length]);
  return [0, 1].map((side) => all.map((cell) => cell[side]).join(' '));
}

const escape = (text: string) => text.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const drawn = (shape: string) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256">${shape}</svg>`)}")`;

/**
 * What a project shows when it has no picture: its own sentence as bytes, readable inside its mark
 * or, without one, inside the first letter of its name.
 */
export function Bytes({ title, sentence, mark }: Pick<Release, 'title' | 'sentence' | 'mark'>) {
  const [hex, letters] = read(sentence);
  const shape = mark
    ? `<path d="${mark}"/>`
    : `<text x="128" y="221" font-size="262" font-weight="800" text-anchor="middle" font-family="-apple-system, system-ui, sans-serif">${escape([...title][0].toUpperCase())}</text>`;
  return (
    <div className="read" style={{ '--shape': drawn(shape) } as CSSProperties} aria-hidden="true">
      <p>{hex}</p>
      <div>
        <p>{letters}</p>
      </div>
    </div>
  );
}
