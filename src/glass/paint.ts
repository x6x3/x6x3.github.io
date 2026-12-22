type Run = { text: string; x: number; y: number; w: number };
type Block = { el: Element; box: boolean; text: boolean; shapes?: SVGGraphicsElement[]; clip: Element | null; runs?: Run[]; seen: boolean };
type Pen = CanvasRenderingContext2D;

const PARTS = '.glass-body';
const SHAPES = 'path, ellipse, circle, line, rect, polyline, polygon';
const LARGE = 28;

const clear = (color: string) => color === 'transparent' || /(,|\/)\s*0\)$/.test(color);
export type Box = { left: number; top: number; right: number; bottom: number };
const near = (r: DOMRect, at: Box) => r.right > at.left && r.left < at.right && r.bottom > at.top && r.top < at.bottom;

function rounded(pen: Pen, r: DOMRect, radius: number) {
  const q = Math.min(radius, r.width / 2, r.height / 2);
  pen.beginPath();
  pen.moveTo(r.left + q, r.top);
  pen.arcTo(r.right, r.top, r.right, r.bottom, q);
  pen.arcTo(r.right, r.bottom, r.left, r.bottom, q);
  pen.arcTo(r.left, r.bottom, r.left, r.top, q);
  pen.arcTo(r.left, r.top, r.right, r.top, q);
  pen.closePath();
}

function trace(pen: Pen, el: SVGGraphicsElement) {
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
  const style = getComputedStyle(el);
  if (style.fill !== 'none') {
    pen.fillStyle = style.fill;
    pen.fill(path);
  }
  if (style.stroke !== 'none') {
    pen.strokeStyle = style.stroke;
    pen.lineWidth = parseFloat(style.strokeWidth);
    pen.lineCap = style.strokeLinecap as CanvasLineCap;
    pen.stroke(path);
  }
}

/** Paints any part of the page into a 2D canvas, reading positions live so pinned and moving elements stay true. */
export function createPainter(changed: () => void) {
  const known = new Map<Element, Block>();
  const range = document.createRange();
  const kept = new Map<Element, HTMLCanvasElement>();
  let blocks: Block[] = [];
  let stale = true;

  const seen = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      const block = known.get(target);
      if (block) block.seen = isIntersecting;
    }
    changed();
  }, { rootMargin: '80px' });

  function read(el: Element, clip: Element | null): Block | null {
    const style = getComputedStyle(el);
    const svg = el instanceof SVGSVGElement;
    const text = !svg && [...el.childNodes].some((n) => n.nodeType === 3 && /\S/.test(n.nodeValue!));
    const box = !clear(style.backgroundColor) || (parseFloat(style.borderTopWidth) > 0 && !clear(style.borderTopColor));
    if (!text && !box && !svg && !(el instanceof HTMLImageElement || el instanceof HTMLCanvasElement)) return null;
    const shapes = svg ? [...el.querySelectorAll<SVGGraphicsElement>(SHAPES)].filter((s) => !s.closest('defs, clipPath, mask')) : undefined;
    return { el, box, text, shapes, clip, seen: false };
  }

  function scan() {
    stale = false;
    blocks = [];
    const walk = (parent: Element, clip: Element | null) => {
      for (const el of parent.children) {
        if (el.matches('script, style, .sr, .glass-body') || (el instanceof SVGSVGElement && !el.clientWidth)) continue;
        let block = known.get(el) ?? null;
        if (!block) {
          block = read(el, clip);
          if (block) {
            known.set(el, block);
            seen.observe(el);
          }
        }
        if (block) blocks.push(block);
        if (el instanceof SVGSVGElement) continue;
        walk(el, el.childElementCount && getComputedStyle(el).overflowY !== 'visible' ? el : clip);
      }
    };
    walk(document.body, null);
    const present = new Set(blocks);
    for (const [el, block] of known) {
      if (present.has(block)) continue;
      known.delete(el);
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
      for (const { 0: text, index } of node.nodeValue!.matchAll(size > LARGE ? /\S/gu : /\S+/g)) {
        range.setStart(node, index);
        range.setEnd(node, index + text.length);
        const r = range.getClientRects()[0];
        if (r?.width) list.push({ text, x: r.left - home.left, y: r.top - home.top + (r.height + up - down) / 2, w: r.width });
      }
    }
    return list;
  }

  function draw(pen: Pen, block: Block, r: DOMRect, at: Box) {
    const { el } = block;
    const style = getComputedStyle(el);
    if (style.visibility === 'hidden') return;
    const radius = parseFloat(style.borderTopLeftRadius) || 0;
    if (block.box) {
      const width = parseFloat(style.borderTopWidth);
      if (!clear(style.backgroundColor)) {
        rounded(pen, r, radius);
        pen.fillStyle = style.backgroundColor;
        pen.fill();
      }
      if (width > 0 && !clear(style.borderTopColor)) {
        pen.fillStyle = pen.strokeStyle = style.borderTopColor;
        pen.lineWidth = width;
        if (parseFloat(style.borderLeftWidth) > 0) {
          rounded(pen, r, radius);
          pen.stroke();
        } else pen.fillRect(r.left, r.top, r.width, width);
      }
    }
    if (el instanceof HTMLImageElement || el instanceof HTMLCanvasElement) {
      const source = kept.get(el) ?? el;
      const [w, h] = source instanceof HTMLImageElement ? [source.naturalWidth, source.naturalHeight] : [source.width, source.height];
      const left = Math.max(r.left, at.left), top = Math.max(r.top, at.top);
      const right = Math.min(r.right, at.right), bottom = Math.min(r.bottom, at.bottom);
      const kx = w / r.width, ky = h / r.height;
      if (!w || !h || right - left < 1 || bottom - top < 1) return;
      pen.save();
      if (radius) {
        rounded(pen, r, radius);
        pen.clip();
      }
      pen.drawImage(source, (left - r.left) * kx, (top - r.top) * ky, (right - left) * kx, (bottom - top) * ky, left, top, right - left, bottom - top);
      pen.restore();
    }
    for (const shape of block.shapes ?? []) {
      const m = shape.getScreenCTM();
      if (!m) continue;
      pen.save();
      pen.transform(m.a, m.b, m.c, m.d, m.e, m.f);
      trace(pen, shape);
      pen.restore();
    }
    if (block.text && !clear(style.color)) {
      const size = parseFloat(style.fontSize);
      pen.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      pen.fillStyle = style.color;
      block.runs ??= runs(pen, el, size);
      for (const { text, x, y, w } of block.runs) {
        const base = r.top + y;
        if (base > at.top - size && base < at.bottom + size) pen.fillText(text, r.left + x, base, w + 1);
      }
    }
  }

  const watch = new MutationObserver((list) => {
    let hit = false;
    for (const { target, type, addedNodes, removedNodes } of list) {
      const el = target instanceof Element ? target : target.parentElement;
      if (!el || el.closest(PARTS)) continue;
      if (type === 'childList') {
        stale = true;
        // Text put into or taken out of an element changes what it is, so it is read again.
        if ([...addedNodes, ...removedNodes].some((n) => n.nodeType === 3)) known.delete(el);
      }
      for (let e: Element | null = el; e; e = e.parentElement) {
        const block = known.get(e);
        if (block) block.runs = undefined;
      }
      hit = true;
    }
    if (hit) changed();
  });
  watch.observe(document.body, { subtree: true, childList: true, characterData: true });

  return {
    /** WebGL canvases usually forget their picture once it has been shown, so theirs is kept from the moment it is drawn. */
    keep(el: HTMLCanvasElement) {
      const gl = (el.getContext('webgl2') ?? el.getContext('webgl')) as WebGLRenderingContext | null;
      if (!gl || gl.getContextAttributes()?.preserveDrawingBuffer !== false) return;
      let copy = kept.get(el);
      if (!copy) kept.set(el, (copy = document.createElement('canvas')));
      const scale = Math.min(1, el.clientWidth / el.width);
      const [w, h] = [Math.round(el.width * scale), Math.round(el.height * scale)];
      if (copy.width !== w) copy.width = w;
      if (copy.height !== h) copy.height = h;
      const pen = copy.getContext('2d')!;
      pen.clearRect(0, 0, w, h);
      pen.drawImage(el, 0, 0, w, h);
    },
    relayout() {
      for (const block of known.values()) block.runs = undefined;
    },
    /** `spots` are the places that matter, `pick` says which elements belong to the picture. */
    paint(pen: Pen, at: Box, scale: number, spots: Box[], pick: (el: Element) => boolean) {
      if (stale) scan();
      const fades = new Map<Element, number>();
      const fade = (el: Element | null): number => {
        if (!el || el === document.body) return 1;
        let value = fades.get(el);
        if (value === undefined) fades.set(el, (value = Number(getComputedStyle(el).opacity) * fade(el.parentElement)));
        return value;
      };
      pen.setTransform(scale, 0, 0, scale, -at.left * scale, -at.top * scale);
      for (const block of blocks) {
        if (!block.seen || !pick(block.el)) continue;
        const r = block.el.getBoundingClientRect();
        if (!spots.some((spot) => near(r, spot))) continue;
        const alpha = fade(block.el);
        if (alpha < 0.02) continue;
        pen.save();
        pen.globalAlpha = alpha;
        if (block.clip) {
          const c = block.clip.getBoundingClientRect();
          pen.beginPath();
          pen.rect(c.left, c.top, c.width, c.height);
          pen.clip();
        }
        draw(pen, block, r, at);
        pen.restore();
      }
    },
    stop() {
      seen.disconnect();
      watch.disconnect();
    },
  };
}
