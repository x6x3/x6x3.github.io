const CALM = '[data-calm]';

type Rect = { left: number; top: number; right: number; bottom: number };

/** Centre and half size, in viewport pixels. */
type Box = { x: number; y: number; w: number; h: number };

export type Page = ReturnType<typeof measure>;

/** The space the text of `el` takes. Labels on glass need none: the glass dims and bends what passes behind them. */
function words(el: Element): Rect | null {
  const box = { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity };
  const range = document.createRange();
  const text = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  while (text.nextNode()) {
    if (text.currentNode.parentElement!.closest('.glass, .sr')) continue;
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
  const all = [...document.querySelectorAll(CALM)];

  const boxes: { at: (scroll: number) => Box }[] = [];
  for (const el of all) {
    if (all.some((other) => other !== el && other.contains(el))) continue;
    const rect = words(el);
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

  /** The windows of the projects, with their place in a sticky scene. */
  const panes = still ? [] : [...document.querySelectorAll('.stage .frame')].map((el) => () => el.getBoundingClientRect());

  const height = document.body.getBoundingClientRect().height;
  const start = (selector: string) => {
    const box = find(selector);
    return box && box.top + top;
  };
  const foot = start('.site-footer') ?? height;
  const work = start('#work') ?? foot;
  const about = start('#about') ?? innerHeight;
  const slot = find('[data-gather]');
  return {
    boxes,
    panes,
    height,
    hero: find('.hero')?.height ?? innerHeight,
    about,
    code: start('#languages') ?? start('#practice') ?? work,
    work,
    /** Where the lines gather into the figure at the end of the page. */
    figure: slot?.height
      ? { x: slot.left + slot.width / 2, y: slot.top + slot.height / 2 + top, size: Math.min(slot.height, slot.width * 1.3) }
      : { x: innerWidth * (innerWidth < 768 ? 0.5 : 0.3), y: height - 0.38 * innerHeight, size: Math.min(0.62 * innerHeight, 0.9 * innerWidth) },
  };
}
