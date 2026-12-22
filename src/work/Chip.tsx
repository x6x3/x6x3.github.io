import { releases } from '../content/releases';

/** The middle of Wipey's first window, redrawn to stay sharp while it fills the frame. Units are those of the 1050 px picture. */
const W = releases[0].mark;
const DARK = '#1b1c1b';
const LIGHT = '#d9d9d7';

const rows = [128.5, 204, 279.3].flatMap((top) => [0, 1, 2, 3, 4].map((i) => top + i * 7.75));
const lands = [0, 1, 2, 3, 5, 4, 6, 7, 8, 10, 9, 11, 12, 13, 14];

const wires = rows
  .map((y, i) => {
    const end = 181 + lands[i] * 5.5;
    const middle = Math.floor(i / 5) === 1;
    const step = i < 5 ? i : 14 - i;
    const from = middle ? 420.5 - Math.abs(end - y) : 381.5 - step * 2.2;
    return `M315 ${y}H${from}L${(from + Math.abs(end - y)).toFixed(1)} ${end}H466`;
  })
  .join('');

const cells = (from: number, to: number) =>
  rows
    .flatMap((y) => Array.from({ length: to - from }, (_, i) => `M${(126 + (from + i) * 7.75).toFixed(1)} ${(y - 2.8).toFixed(1)}h5.7v5.7h-5.7z`))
    .join('');

const pins = [494, 501.8, 509.5, 517.3, 525, 532.8, 540.5, 548.3, 556]
  .map((x, i) => (i % 2 ? `M${x} 151V161M${x} 278V288` : `M${x} 145.5V161M${x} 278V293.5`))
  .join('');

const Half = () => (
  <>
    <path d={cells(0, 5)} fill={LIGHT} />
    <path d={cells(5, 24)} fill={DARK} />
    <path d={wires} fill="none" stroke={LIGHT} strokeWidth="1.3" />
  </>
);

export const Chip = () => (
  <svg className="chip" viewBox="0 0 1050 664" aria-hidden="true">
    <g className="chip-ground">
      <path d="M0 0H1050V664H0Z" fill="#fafaf8" />
      <Half />
      <g transform="matrix(-1 0 0 1 1050 0)">
        <Half />
      </g>
      <path d={pins} stroke="#c8c8c6" strokeWidth="1.3" strokeLinecap="round" />
      <rect x="466.7" y="161" width="116.6" height="117" rx="19" fill="#fafaf8" stroke="#e4e4e2" />
    </g>
    <rect className="chip-tile" x="472" y="166.5" width="106" height="106" rx="15" />
    <path d={W} transform="translate(490.7 186.6) scale(0.2685)" fill="#fbfbfa" />
  </svg>
);
