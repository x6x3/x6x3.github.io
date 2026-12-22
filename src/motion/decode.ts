import { gsap } from './gsap';
import { follow } from './scroll';

export const hex = (char: string) => [...new TextEncoder().encode(char)].map((byte) => byte.toString(16).padStart(2, '0')).join(' ');

const piece = (className: string, text: string) => {
  const el = document.createElement('span');
  el.className = className;
  el.textContent = text;
  return el;
};

/** Where the browser put every character of the heading. */
function places(heading: HTMLElement) {
  const node = heading.firstChild as Text;
  const range = document.createRange();
  let at = 0;
  return [...node.data].map((char) => {
    range.setStart(node, at);
    range.setEnd(node, (at += char.length));
    const { left, top, width, height } = range.getBoundingClientRect();
    return { char, left, top, width, height };
  });
}

/**
 * Shows a heading as its own UTF-8 bytes in rows and lets the scroll turn each byte into its letter.
 * The heading itself stays in the page, takes over once the last letter has arrived, and is left alone
 * if it was already being read when this script came in.
 */
export function decode(heading: HTMLElement, { from = 0.95, to = 0.56, room = 0 } = {}) {
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const layer = document.createElement('div');
  layer.className = 'lead-bytes';
  layer.ariaHidden = 'true';
  let timeline: gsap.core.Timeline | undefined;
  let progress = 1;
  let width = 0;
  let ready = heading.getBoundingClientRect().top > innerHeight;

  const show = (p: number) => {
    progress = p;
    if (!ready) {
      const { top, bottom } = heading.getBoundingClientRect();
      ready = bottom < 0 || top > innerHeight;
    }
    const reading = p === 1 || !ready;
    layer.hidden = reading;
    heading.style.opacity = reading ? '' : '0';
    timeline?.progress(p);
  };

  const build = () => {
    timeline?.kill();
    layer.replaceChildren();
    const home = heading.getBoundingClientRect();
    const chars = places(heading);
    const lines = [...new Set(chars.map(({ top }) => Math.round(top)))];
    const line = ({ top }: { top: number }) => lines.indexOf(Math.round(top));
    const longest = Math.max(...lines.map((_, i) => chars.filter((c) => line(c) === i).length));
    const span = Math.max(...chars.map(({ left, width }) => left + width)) - home.left;
    // A short name has space beside it, so its bytes need not be as small as its letters are narrow.
    const cell = Math.max(span / longest, Math.min(room, (innerWidth - home.left - 24) / longest));
    layer.style.setProperty('--byte', `${Math.min(cell * 0.7, 26).toFixed(1)}px`);
    timeline = gsap.timeline({ paused: true });
    // Empty scroll at both ends: the bytes are seen whole first, and the sentence is still before it is read.
    timeline.set({}, {}, 1);
    let column = 0;
    chars.forEach((place, i) => {
      column = i && line(place) !== line(chars[i - 1]) ? 0 : column;
      const byte = piece('lead-byte', hex(place.char));
      const start = 0.14 + (i / chars.length) * 0.58;
      const middle = place.top - home.top + place.height / 2;
      const lift = Math.min(26, place.height * 0.36);
      gsap.set(byte, { xPercent: -50, yPercent: -50, x: (column++ + 0.5) * cell, y: middle });
      layer.append(byte);
      // The row makes room while it waits.
      const early = Math.max(0.02, start - 0.24);
      const x = place.left - home.left;
      timeline!.to(byte, { x: x + place.width / 2, duration: start + 0.1 - early, ease: 'sine.inOut' }, early);
      if (place.char === ' ') {
        timeline!.to(byte, { opacity: 0, scale: 0.5, duration: 0.06, ease: 'none' }, start);
        return;
      }
      const letter = piece('lead-letter', place.char);
      gsap.set(letter, { left: x, top: place.top - home.top, y: -lift * 0.3, scale: 0.3, opacity: 0 });
      layer.append(letter);
      // Then each byte hops onto its own place, and only there opens into the letter.
      timeline!
        .to(byte, { y: middle - lift, duration: 0.05, ease: 'power2.out' }, start)
        .to(byte, { y: middle, duration: 0.06, ease: 'power2.in' }, start + 0.05)
        .to(byte, { scale: 1.7, opacity: 0, duration: 0.03, ease: 'none' }, start + 0.09)
        .to(letter, { opacity: 1, duration: 0.03, ease: 'none' }, start + 0.09)
        .to(letter, { scale: 1, y: 0, duration: 0.13, ease: 'power3.out' }, start + 0.09);
    });
    show(progress);
  };

  const sizes = new ResizeObserver(([entry]) => {
    if (entry.contentRect.width === width) return;
    width = entry.contentRect.width;
    build();
  });
  let unfollow: (() => void) | undefined;

  const stop = () => {
    unfollow?.();
    sizes.disconnect();
    timeline?.kill();
    layer.remove();
    heading.style.opacity = '';
    width = 0;
  };
  const start = () => {
    stop();
    if (still.matches) return;
    heading.after(layer);
    sizes.observe(heading);
    unfollow = follow(heading, show, { from, to });
  };
  start();
  still.addEventListener('change', start);
  return () => {
    still.removeEventListener('change', start);
    stop();
  };
}
