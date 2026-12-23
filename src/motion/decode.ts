import { gsap } from './gsap';
import { foll } from './scroll';

export const hex = (char: string) => [...new TextEncoder().encode(char)].map((byte) => byte.toString(16).padStart(2, '0')).join(' ');

const pc = (cls: string, text: string) => {
  const el = document.createElement('span');
  el.className = cls;
  el.textContent = text;
  return el;
};

function plcs(head: HTMLElement) {
  const node = head.firstChild as Text;
  const rng = document.createRange();
  let at = 0;
  return [...node.data].map((char) => {
    rng.setStart(node, at);
    rng.setEnd(node, (at += char.length));
    const { left, top, width: w, height: h } = rng.getBoundingClientRect();
    return { char, left, top, width: w, height: h };
  });
}

export function dec(head: HTMLElement, { from = 0.95, to = 0.56, room = 0 } = {}) {
  const rest = matchMedia('(prefers-reduced-motion: reduce)');
  const layr = document.createElement('div');
  layr.className = 'lead-bytes';
  layr.ariaHidden = 'true';
  let tl: gsap.core.Timeline | undefined;
  let prog = 1;
  let w = 0;
  let rdy = head.getBoundingClientRect().top > innerHeight;

  const show = (p: number) => {
    prog = p;
    if (!rdy) {
      const { top, bottom: bot } = head.getBoundingClientRect();
      rdy = bot < 0 || top > innerHeight;
    }
    const read = p === 1 || !rdy;
    layr.hidden = read;
    head.style.opacity = read ? '' : '0';
    tl?.progress(p);
  };

  const make = () => {
    tl?.kill();
    layr.replaceChildren();
    const home = head.getBoundingClientRect();
    const chs = plcs(head);
    const rows = [...new Set(chs.map(({ top }) => Math.round(top)))];
    const line = ({ top }: { top: number }) => rows.indexOf(Math.round(top));
    const long = Math.max(...rows.map((_, i) => chs.filter((c) => line(c) === i).length));
    const span = Math.max(...chs.map(({ left, width: w }) => left + w)) - home.left;
    const cell = Math.max(span / long, Math.min(room, (innerWidth - home.left - 24) / long));
    layr.style.setProperty('--byte', `${Math.min(cell * 0.7, 26).toFixed(1)}px`);
    tl = gsap.timeline({ paused: true });
    tl.set({}, {}, 1);
    let col = 0;
    chs.forEach((plc, i) => {
      col = i && line(plc) !== line(chs[i - 1]) ? 0 : col;
      const byte = pc('lead-byte', hex(plc.char));
      const strt = 0.14 + (i / chs.length) * 0.58;
      const mid = plc.top - home.top + plc.height / 2;
      const lift = Math.min(26, plc.height * 0.36);
      gsap.set(byte, { xPercent: -50, yPercent: -50, x: (col++ + 0.5) * cell, y: mid });
      layr.append(byte);
      const soon = Math.max(0.02, strt - 0.24);
      const x = plc.left - home.left;
      tl!.to(byte, { x: x + plc.width / 2, duration: strt + 0.1 - soon, ease: 'sine.inOut' }, soon);
      if (plc.char === ' ') {
        tl!.to(byte, { opacity: 0, scale: 0.5, duration: 0.06, ease: 'none' }, strt);
        return;
      }
      const ltr = pc('lead-letter', plc.char);
      gsap.set(ltr, { left: x, top: plc.top - home.top, y: -lift * 0.3, scale: 0.3, opacity: 0 });
      layr.append(ltr);
      tl!
        .to(byte, { y: mid - lift, duration: 0.05, ease: 'power2.out' }, strt)
        .to(byte, { y: mid, duration: 0.06, ease: 'power2.in' }, strt + 0.05)
        .to(byte, { scale: 1.7, opacity: 0, duration: 0.03, ease: 'none' }, strt + 0.09)
        .to(ltr, { opacity: 1, duration: 0.03, ease: 'none' }, strt + 0.09)
        .to(ltr, { scale: 1, y: 0, duration: 0.13, ease: 'power3.out' }, strt + 0.09);
    });
    show(prog);
  };

  const szs = new ResizeObserver(([ent]) => {
    if (ent.contentRect.width === w) return;
    w = ent.contentRect.width;
    make();
  });
  let quit: (() => void) | undefined;

  const stop = () => {
    quit?.();
    szs.disconnect();
    tl?.kill();
    layr.remove();
    head.style.opacity = '';
    w = 0;
  };
  const str = () => {
    stop();
    if (rest.matches) return;
    head.after(layr);
    szs.observe(head);
    quit = foll(head, show, { from, to });
  };
  str();
  rest.addEventListener('change', str);
  return () => {
    rest.removeEventListener('change', str);
    stop();
  };
}
