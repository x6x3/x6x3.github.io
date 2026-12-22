const MARKED = '[data-calm]';
const FALLBACK = '.hero-copy, .about h2, .prose, .practice h2, .step, .site-footer a';
const ALWAYS = '.home, figcaption, .practice-art .figure';

type Rect = { left: number; top: number; right: number; bottom: number };

/** Centre and half size, in viewport pixels. */
type Box = { x: number; y: number; w: number; h: number };

export type Page = ReturnType<typeof measure>;

function words(el: Element): Rect | null {
  const box = { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity };
  const range = document.createRange();
  const text = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  while (text.nextNode()) {
    range.selectNodeContents(text.currentNode);
    for (const r of range.getClientRects()) {
      if (r.width < 2) continue;
      box.left = Math.min(box.left, r.left);
      box.top = Math.min(box.top, r.top);
      box.right = Math.max(box.right, r.right);
      box.bottom = Math.max(box.bottom, r.bottom);
    }
  }
  return box.right > box.left ? box : null;
}

/** The plates fill the middle of their square, so only that part needs room. */
function plates(el: Element): Rect {
  const { left, top, width, height } = el.getBoundingClientRect();
  return { left: left + 0.2 * width, right: left + 0.8 * width, top: top + 0.24 * height, bottom: top + 0.76 * height };
}

function holder(el: Element | null): Element | null {
  for (; el && el !== document.body; el = el.parentElement) {
    if (/sticky|fixed/.test(getComputedStyle(el).position)) return el;
  }
  return null;
}

/** `still` widens sticky blocks to their whole track, since the layer will not follow them. */
export function measure(still: boolean) {
  const top = scrollY;
  const find = (selector: string) => document.querySelector(selector)?.getBoundingClientRect();
  const marked = document.querySelector(MARKED) ? MARKED : FALLBACK;
  const all = [...document.querySelectorAll(`${marked}, ${ALWAYS}`)];

  const boxes: { at: (scroll: number) => Box }[] = [];
  for (const el of all) {
    if (all.some((other) => other !== el && other.contains(el))) continue;
    const rect = el.matches('.figure') ? plates(el) : words(el);
    if (!rect) continue;
    const box = {
      x: (rect.left + rect.right) / 2, y: (rect.top + rect.bottom) / 2,
      w: (rect.right - rect.left) / 2, h: (rect.bottom - rect.top) / 2,
    };
    const pin = holder(el);
    if (pin && still) {
      const [own, track] = [pin.getBoundingClientRect(), pin.parentElement!.getBoundingClientRect()];
      const spare = Math.max(0, track.height - own.height) / 2;
      box.y += track.top - own.top + spare;
      box.h += spare;
    }
    if (pin && !still) {
      const from = el.getBoundingClientRect().top;
      boxes.push({ at: () => ({ ...box, y: box.y + el.getBoundingClientRect().top - from }) });
    } else {
      boxes.push({ at: (scroll) => ({ ...box, y: box.y + top - scroll }) });
    }
  }

  const figure = find('.hero-art .figure');
  const about = find('#about');
  const practice = find('#practice');
  const height = document.body.getBoundingClientRect().height;
  const footer = document.querySelector('.site-footer');
  const foot = footer && words(footer);
  return {
    boxes,
    height,
    foot: foot ? (foot.top + foot.bottom) / 2 + top : height,
    hero: figure
      ? { x: figure.left + figure.width / 2, y: figure.top + figure.height / 2 + top, r: figure.width * 0.345 }
      : { x: innerWidth * 0.7, y: innerHeight / 2, r: 200 },
    about: (about?.top ?? innerHeight) + top,
    practice: { top: (practice?.top ?? height) + top, height: practice?.height || innerHeight },
  };
}
