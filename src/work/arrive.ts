import { decode, hex } from '../motion/decode';
import { follow } from '../motion/scroll';
import { EYE } from './rows';

const TILT = -44;

function hexs(text: string) {
  const el = document.createElement('p');
  el.className = 'under';
  el.ariaHidden = 'true';
  el.textContent = Array(Math.ceil(700 / text.length)).fill([...text].map(hex).join(' ')).join(' ');
  return el;
}

function rise(box: HTMLElement, text: string) {
  const back = hexs(text);
  const page = box.firstElementChild as HTMLElement;
  const pic = page.firstElementChild as HTMLElement;
  box.append(back);
  const show = (p: number) => {
    const full = p === 1;
    const lean = (1 - p) ** 1.4;
    const seam = `${(p * 100).toFixed(2)}%`;
    back.hidden = full;
    back.style.clipPath = `inset(${seam} 0 0 0)`;
    page.style.clipPath = full ? '' : `inset(0 0 calc(100% - ${seam}) 0)`;
    page.style.perspective = full ? '' : `${EYE * box.clientWidth}px`;
    pic.style.transform = full ? '' : `rotateX(${(TILT * lean).toFixed(3)}deg)`;
    pic.style.opacity = full ? '' : `${1 - 0.5 * lean}`;
  };
  const near = new IntersectionObserver(([{ isIntersecting }]) => {
    if (!isIntersecting) return;
    near.disconnect();
    box.querySelector('img')?.setAttribute('loading', 'eager');
  }, { rootMargin: '80%' });
  near.observe(box);
  const stop = follow(box, show, { from: 0.8, to: 0.8 });
  return () => {
    stop();
    near.disconnect();
    back.remove();
    page.removeAttribute('style');
    pic.removeAttribute('style');
  };
}

export function arrive(el: HTMLElement) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const text = el.querySelector('.entry-sentence')!.textContent!;
  let undo: (() => void)[] = [];

  const rest = () => {
    undo.forEach((fn) => fn());
    undo = [];
  };
  const start = () => {
    rest();
    if (calm.matches) return;
    undo = [...el.querySelectorAll<HTMLElement>('.uncover')].map((box) => rise(box, text));
    const read = el.querySelector<HTMLElement>('.read');
    if (!read) return;
    undo.push(follow(read, (p) => read.style.setProperty('--grow', (0.5 + 0.5 * p).toFixed(4)), { from: 0.95, to: 0.9 }));
    undo.push(() => read.style.removeProperty('--grow'));
  };

  const name = decode(el.querySelector('h3')!, { to: 0.74, room: 24 });
  start();
  calm.addEventListener('change', start);
  return () => {
    calm.removeEventListener('change', start);
    name();
    rest();
  };
}
