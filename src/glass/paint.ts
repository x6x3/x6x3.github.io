type Run = { text: string; x: number; y: number; w: number };
type Blk = { el: Element; box: boolean; text: boolean; shps?: SVGGraphicsElement[]; clip: Element | null; runs?: Run[]; seen: boolean };
type Pen = CanvasRenderingContext2D;

const PRTS = '.glass-body';
const SHPS = 'path, ellipse, circle, line, rect, polyline, polygon';
const BIG = 28;

const clr = (col: string) => col === 'transparent' || /(,|\/)\s*0\)$/.test(col);
export type Box = { left: number; top: number; right: number; bottom: number };
const near = (r: DOMRect, at: Box) => r.right > at.left && r.left < at.right && r.bottom > at.top && r.top < at.bottom;

function rndd(pen: Pen, r: DOMRect, rad: number) {
  const q = Math.min(rad, r.width / 2, r.height / 2);
  pen.beginPath();
  pen.moveTo(r.left + q, r.top);
  pen.arcTo(r.right, r.top, r.right, r.bottom, q);
  pen.arcTo(r.right, r.bottom, r.left, r.bottom, q);
  pen.arcTo(r.left, r.bottom, r.left, r.top, q);
  pen.arcTo(r.left, r.top, r.right, r.top, q);
  pen.closePath();
}

function trac(pen: Pen, el: SVGGraphicsElement) {
  const at = (name: string) => Number(el.getAttribute(name)) || 0;
  const path = new Path2D(el.getAttribute('d') ?? undefined);
  if (el.matches('ellipse, circle')) path.ellipse(at('cx'), at('cy'), at('rx') || at('r'), at('ry') || at('r'), 0, 0, 7);
  else if (el.matches('rect')) path.rect(at('x'), at('y'), at('width'), at('height'));
  else if (el.matches('line')) {
    path.moveTo(at('x1'), at('y1'));
    path.lineTo(at('x2'), at('y2'));
  } else if (el.matches('polyline, polygon')) {
    const n = (el.getAttribute('points')?.match(/-?[\d.]+/g) ?? []).map(Number);
    for (let i = 0; i < n.length; i += 2) path.lineTo(n[i], n[i + 1]);
  }
  const sty = getComputedStyle(el);
  if (sty.fill !== 'none') {
    pen.fillStyle = sty.fill;
    pen.fill(path);
  }
  if (sty.stroke !== 'none') {
    pen.strokeStyle = sty.stroke;
    pen.lineWidth = parseFloat(sty.strokeWidth);
    pen.lineCap = sty.strokeLinecap as CanvasLineCap;
    pen.stroke(path);
  }
}

export function pntr(chgd: () => void) {
  const know = new Map<Element, Blk>();
  const rng = document.createRange();
  const kept = new Map<Element, HTMLCanvasElement>();
  let blks: Blk[] = [];
  let stal = true;

  const seen = new IntersectionObserver((ents) => {
    for (const { target: targ, isIntersecting: seen } of ents) {
      const blk = know.get(targ);
      if (blk) blk.seen = seen;
    }
    chgd();
  }, { rootMargin: '80px' });

  function read(el: Element, clip: Element | null): Blk | null {
    const sty = getComputedStyle(el);
    const svg = el instanceof SVGSVGElement;
    const text = !svg && [...el.childNodes].some((n) => n.nodeType === 3 && /\S/.test(n.nodeValue!));
    const box = !clr(sty.backgroundColor) || (parseFloat(sty.borderTopWidth) > 0 && !clr(sty.borderTopColor));
    if (!text && !box && !svg && !(el instanceof HTMLImageElement || el instanceof HTMLCanvasElement)) return null;
    const shps = svg ? [...el.querySelectorAll<SVGGraphicsElement>(SHPS)].filter((s) => !s.closest('defs, clipPath, mask')) : undefined;
    return { el, box, text, shps, clip, seen: false };
  }

  function scan() {
    stal = false;
    blks = [];
    const walk = (par: Element, clip: Element | null) => {
      for (const el of par.children) {
        if (el.matches('script, style, .sr, .glass-body') || (el instanceof SVGSVGElement && !el.clientWidth)) continue;
        let blk = know.get(el) ?? null;
        if (!blk) {
          blk = read(el, clip);
          if (blk) {
            know.set(el, blk);
            seen.observe(el);
          }
        }
        if (blk) blks.push(blk);
        if (el instanceof SVGSVGElement) continue;
        walk(el, el.childElementCount && getComputedStyle(el).overflowY !== 'visible' ? el : clip);
      }
    };
    walk(document.body, null);
    const here = new Set(blks);
    for (const [el, blk] of know) {
      if (here.has(blk)) continue;
      know.delete(el);
      kept.delete(el);
      seen.unobserve(el);
    }
  }

  function runs(pen: Pen, el: Element, size: number): Run[] {
    const home = el.getBoundingClientRect();
    const m = pen.measureText('Hg');
    const up = m.fontBoundingBoxAscent ?? size * 0.95, down = m.fontBoundingBoxDescent ?? size * 0.24;
    const list: Run[] = [];
    for (const node of el.childNodes) {
      if (node.nodeType !== 3) continue;
      for (const { 0: text, index: idx } of node.nodeValue!.matchAll(size > BIG ? /\S/gu : /\S+/g)) {
        rng.setStart(node, idx);
        rng.setEnd(node, idx + text.length);
        const r = rng.getClientRects()[0];
        if (r?.width) list.push({ text, x: r.left - home.left, y: r.top - home.top + (r.height + up - down) / 2, w: r.width });
      }
    }
    return list;
  }

  function draw(pen: Pen, blk: Blk, r: DOMRect, at: Box) {
    const { el } = blk;
    const sty = getComputedStyle(el);
    if (sty.visibility === 'hidden') return;
    const rad = parseFloat(sty.borderTopLeftRadius) || 0;
    if (blk.box) {
      const w = parseFloat(sty.borderTopWidth);
      if (!clr(sty.backgroundColor)) {
        rndd(pen, r, rad);
        pen.fillStyle = sty.backgroundColor;
        pen.fill();
      }
      if (w > 0 && !clr(sty.borderTopColor)) {
        pen.fillStyle = pen.strokeStyle = sty.borderTopColor;
        pen.lineWidth = w;
        if (parseFloat(sty.borderLeftWidth) > 0) {
          rndd(pen, r, rad);
          pen.stroke();
        } else pen.fillRect(r.left, r.top, r.width, w);
      }
    }
    if (el instanceof HTMLImageElement || el instanceof HTMLCanvasElement) {
      const src = kept.get(el) ?? el;
      const [w, h] = src instanceof HTMLImageElement ? [src.naturalWidth, src.naturalHeight] : [src.width, src.height];
      const left = Math.max(r.left, at.left), top = Math.max(r.top, at.top);
      const rt = Math.min(r.right, at.right), bot = Math.min(r.bottom, at.bottom);
      const kx = w / r.width, ky = h / r.height;
      if (!w || !h || rt - left < 1 || bot - top < 1) return;
      pen.save();
      if (rad) {
        rndd(pen, r, rad);
        pen.clip();
      }
      pen.drawImage(src, (left - r.left) * kx, (top - r.top) * ky, (rt - left) * kx, (bot - top) * ky, left, top, rt - left, bot - top);
      pen.restore();
    }
    for (const shp of blk.shps ?? []) {
      const m = shp.getScreenCTM();
      if (!m) continue;
      pen.save();
      pen.transform(m.a, m.b, m.c, m.d, m.e, m.f);
      trac(pen, shp);
      pen.restore();
    }
    if (blk.text && !clr(sty.color)) {
      const size = parseFloat(sty.fontSize);
      pen.font = `${sty.fontStyle} ${sty.fontWeight} ${sty.fontSize} ${sty.fontFamily}`;
      pen.fillStyle = sty.color;
      blk.runs ??= runs(pen, el, size);
      for (const { text, x, y, w } of blk.runs) {
        const base = r.top + y;
        if (base > at.top - size && base < at.bottom + size) pen.fillText(text, r.left + x, base, w + 1);
      }
    }
  }

  const wtch = new MutationObserver((list) => {
    let hit = false;
    for (const { target: targ, type, addedNodes: news, removedNodes: gone } of list) {
      const el = targ instanceof Element ? targ : targ.parentElement;
      if (!el || el.closest(PRTS)) continue;
      if (type === 'childList') {
        stal = true;
        if ([...news, ...gone].some((n) => n.nodeType === 3)) know.delete(el);
      }
      for (let e: Element | null = el; e; e = e.parentElement) {
        const blk = know.get(e);
        if (blk) blk.runs = undefined;
      }
      hit = true;
    }
    if (hit) chgd();
  });
  wtch.observe(document.body, { subtree: true, childList: true, characterData: true });

  return {
    keep(el: HTMLCanvasElement) {
      const gl = (el.getContext('webgl2') ?? el.getContext('webgl')) as WebGLRenderingContext | null;
      if (!gl || gl.getContextAttributes()?.preserveDrawingBuffer !== false) return;
      let copy = kept.get(el);
      if (!copy) kept.set(el, (copy = document.createElement('canvas')));
      const scl = Math.min(1, el.clientWidth / el.width);
      const [w, h] = [Math.round(el.width * scl), Math.round(el.height * scl)];
      if (copy.width !== w) copy.width = w;
      if (copy.height !== h) copy.height = h;
      const pen = copy.getContext('2d')!;
      pen.clearRect(0, 0, w, h);
      pen.drawImage(el, 0, 0, w, h);
    },
    rlyt() {
      for (const blk of know.values()) blk.runs = undefined;
    },
    pnt(pen: Pen, at: Box, scl: number, spts: Box[], pick: (el: Element) => boolean) {
      if (stal) scan();
      const fds = new Map<Element, number>();
      const fade = (el: Element | null): number => {
        if (!el || el === document.body) return 1;
        let val = fds.get(el);
        if (val === undefined) fds.set(el, (val = Number(getComputedStyle(el).opacity) * fade(el.parentElement)));
        return val;
      };
      pen.setTransform(scl, 0, 0, scl, -at.left * scl, -at.top * scl);
      for (const blk of blks) {
        if (!blk.seen || !pick(blk.el)) continue;
        const r = blk.el.getBoundingClientRect();
        if (!spts.some((spot) => near(r, spot))) continue;
        const alph = fade(blk.el);
        if (alph < 0.02) continue;
        pen.save();
        pen.globalAlpha = alph;
        if (blk.clip) {
          const c = blk.clip.getBoundingClientRect();
          pen.beginPath();
          pen.rect(c.left, c.top, c.width, c.height);
          pen.clip();
        }
        draw(pen, blk, r, at);
        pen.restore();
      }
    },
    stop() {
      seen.disconnect();
      wtch.disconnect();
    },
  };
}
