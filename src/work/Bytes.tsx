import type { CSSProperties } from 'react';
import type { Rel } from '../content/project';

const CELS = 640;

function read(wrds: string) {
  const cels = [...`${wrds} `].flatMap((ltr) => {
    const byts = [...new TextEncoder().encode(ltr)];
    return byts.map((byte, i) => [byte.toString(16).padStart(2, '0'), i || ltr === ' ' ? '\u00a0\u00a0' : `${ltr}\u00a0`]);
  });
  const all = Array.from({ length: CELS }, (_, i) => cels[i % cels.length]);
  return [0, 1].map((side) => all.map((cell) => cell[side]).join(' '));
}

const esc = (text: string) => text.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const drwn = (shp: string) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256">${shp}</svg>`)}")`;

export function Byts({ ttl: titl, sent: sntn, mark }: Pick<Rel, 'ttl' | 'sent' | 'mark'>) {
  const [hex, ltrs] = read(sntn);
  const shp = mark
    ? `<path d="${mark}"/>`
    : `<text x="128" y="221" font-size="262" font-weight="800" text-anchor="middle" font-family="-apple-system, system-ui, sans-serif">${esc([...titl][0].toUpperCase())}</text>`;
  return (
    <div className="read" style={{ '--shp': drwn(shp) } as CSSProperties} aria-hidden="true">
      <p>{hex}</p>
      <div>
        <p>{ltrs}</p>
      </div>
    </div>
  );
}
