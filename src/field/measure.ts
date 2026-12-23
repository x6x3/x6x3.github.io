const CALM = '[data-calm]';

type Rect = { left: number; top: number; right: number; bottom: number };

type Box = { x: number; y: number; w: number; h: number };

export type Page = ReturnType<typeof meas>;

function wrds(el: Element): Rect | null {
  const box = { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity };
  const rng = document.createRange();
  const text = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  while (text.nextNode()) {
    if (text.currentNode.parentElement!.closest('.glass, .sr')) continue;
    rng.selectNodeContents(text.currentNode);
    for (const r of rng.getClientRects()) {
      if (r.width < 2) continue;
      box.left = Math.min(box.left, r.left);
      box.top = Math.min(box.top, r.top);
      box.right = Math.max(box.right, r.right);
      box.bottom = Math.max(box.bottom, r.bottom);
    }
  }
  return box.right > box.left ? box : null;
}

function host(el: Element | null): Element | null {
  for (; el && el !== document.body; el = el.parentElement) {
    if (/sticky|fixed/.test(getComputedStyle(el).position)) return el;
  }
  return null;
}

export function meas(rest: boolean) {
  const top = scrollY;
  const find = (sel: string) => document.querySelector(sel)?.getBoundingClientRect();
  const all = [...document.querySelectorAll(CALM)];

  const boxs: { at: (scrl: number) => Box }[] = [];
  for (const el of all) {
    if (all.some((oth) => oth !== el && oth.contains(el))) continue;
    const rect = wrds(el);
    if (!rect) continue;
    const box = {
      x: (rect.left + rect.right) / 2, y: (rect.top + rect.bottom) / 2,
      w: (rect.right - rect.left) / 2, h: (rect.bottom - rect.top) / 2,
    };
    const pin = host(el);
    if (pin && rest) {
      const [own, trk] = [pin.getBoundingClientRect(), pin.parentElement!.getBoundingClientRect()];
      const spar = Math.max(0, trk.height - own.height) / 2;
      box.y += trk.top - own.top + spar;
      box.h += spar;
    }
    if (pin && !rest) {
      const from = el.getBoundingClientRect().top;
      boxs.push({ at: () => ({ ...box, y: box.y + el.getBoundingClientRect().top - from }) });
    } else {
      boxs.push({ at: (scrl) => ({ ...box, y: box.y + top - scrl }) });
    }
  }

  const pans = rest ? [] : [...document.querySelectorAll('.stage .frame')].map((el) => () => el.getBoundingClientRect());

  const h = document.body.getBoundingClientRect().height;
  const strt = (sel: string) => {
    const box = find(sel);
    return box && box.top + top;
  };
  const foot = strt('.site-footer') ?? h;
  const work = strt('#work') ?? foot;
  const abt = strt('#about') ?? innerHeight;
  const slot = find('[data-gather]');
  return {
    boxs,
    pans,
    height: h,
    hero: find('.hero')?.height ?? innerHeight,
    abt,
    code: strt('#languages') ?? strt('#practice') ?? work,
    work,
    fig: slot?.height
      ? { x: slot.left + slot.width / 2, y: slot.top + slot.height / 2 + top, size: Math.min(slot.height, slot.width * 1.3) }
      : { x: innerWidth * (innerWidth < 768 ? 0.5 : 0.3), y: h - 0.38 * innerHeight, size: Math.min(0.62 * innerHeight, 0.9 * innerWidth) },
  };
}
