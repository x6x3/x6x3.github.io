import { decode, hex } from '../motion/decode';
import { follow } from '../motion/scroll';

/** The sentence as bytes, laid under a picture that has not been uncovered yet. */
function under(words: string) {
  const layer = document.createElement('p');
  layer.className = 'under';
  layer.ariaHidden = 'true';
  layer.textContent = Array(Math.ceil(700 / words.length)).fill([...words].map(hex).join(' ')).join(' ');
  return layer;
}

export function arrive(entry: HTMLElement) {
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const words = entry.querySelector('.entry-sentence')!.textContent!;
  let stops: (() => void)[] = [];

  const rest = () => {
    stops.forEach((stop) => stop());
    stops = [];
  };
  const start = () => {
    rest();
    if (still.matches) return;
    for (const box of entry.querySelectorAll<HTMLElement>('.uncover')) {
      const layer = under(words);
      const shown = box.firstElementChild as HTMLElement;
      box.append(layer);
      const stop = follow(box, (p) => {
        layer.hidden = p === 1;
        shown.style.clipPath = p === 1 ? '' : `inset(0 0 ${((1 - p) * 100).toFixed(2)}% 0)`;
      }, { from: 0.75, to: 0.8 });
      stops.push(() => {
        stop();
        layer.remove();
        shown.style.clipPath = '';
      });
    }
    const read = entry.querySelector<HTMLElement>('.read');
    if (read) {
      const stop = follow(read, (p) => read.style.setProperty('--grow', (0.5 + 0.5 * p).toFixed(4)), { from: 0.95, to: 0.9 });
      stops.push(() => {
        stop();
        read.style.removeProperty('--grow');
      });
    }
  };

  const name = decode(entry.querySelector('h3')!, { to: 0.74, room: 24 });
  start();
  still.addEventListener('change', start);
  return () => {
    still.removeEventListener('change', start);
    name();
    rest();
  };
}
