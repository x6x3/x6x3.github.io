import { tone, type Lens } from './lens';

const NS = 'http://www.w3.org/2000/svg';
const STEPS = 12;
const maps = new Map<string, Promise<string>>();
let defs: SVGSVGElement | null = null;
let count = 0;

type Attributes = Record<string, string | number>;

const set = (el: Element, attributes: Attributes) => {
  for (const [name, value] of Object.entries(attributes)) el.setAttribute(name, `${value}`);
};
const make = (parent: Element, tag: string, attributes: Attributes) => {
  const el = parent.appendChild(document.createElementNS(NS, tag));
  set(el, attributes);
  return el;
};

/** Red and green hold how far each point looks sideways and up or down. */
function draw(width: number, height: number, scale: number, at: (x: number, y: number) => readonly [number, number]) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const context = canvas.getContext('2d')!;
  const image = context.createImageData(canvas.width, canvas.height);
  for (let j = 0, i = 0; j < canvas.height; j++) {
    for (let k = 0; k < canvas.width; k++, i += 4) {
      const [x, y] = at((k + 0.5) / scale, (j + 0.5) / scale);
      image.data.set([128 + x * 127, 128 + y * 127, 128, 255], i);
    }
  }
  context.putImageData(image, 0, 0);
  const url = canvas.toDataURL();
  const ready = new Image();
  ready.src = url;
  return ready.decode().then(() => url);
}

function rim(width: number, height: number, radius: number, { bevel }: Lens) {
  const key = [width, height, radius, bevel].join();
  let map = maps.get(key);
  if (!map) {
    const scale = Math.min(2, 1400 / width);
    map = draw(width, height, scale, (px, py) => {
      const x = px - width / 2, y = py - height / 2;
      const qx = Math.abs(x) - width / 2 + radius, qy = Math.abs(y) - height / 2 + radius;
      const round = qx > 0 && qy > 0;
      const far = round ? Math.hypot(qx, qy) : Math.max(qx, qy);
      const t = Math.min(1, Math.max(0, 1 + (far - radius) / bevel));
      const bend = 1 - Math.sqrt(1 - t * t);
      const [nx, ny] = round ? [qx / far, qy / far] : qx > qy ? [1, 0] : [0, 1];
      return [-Math.sign(x) * nx * bend, -Math.sign(y) * ny * bend];
    });
    maps.set(key, map);
  }
  return map;
}

/** A swelling with no edge of its own: strongest halfway out, nothing at the middle or the border. */
function swell(size: number) {
  const map = maps.get('swell') ?? draw(size, size, 2, (px, py) => {
    const x = (2 * px) / size - 1, y = (2 * py) / size - 1;
    const fall = Math.max(0, 1 - x * x - y * y) ** 2 * 3.4;
    return [-x * fall, -y * fall];
  });
  maps.set('swell', map);
  return map;
}

type Look = { lens?: () => Lens; swell?: number; soft?: number; dim?: boolean };

/** Refracts what the page shows behind `el`. Resolves to false when the engine refuses. */
export function bend(el: HTMLElement, { lens, swell: strength = 0, soft = 0, dim = false }: Look) {
  if (!defs) {
    defs = document.body.appendChild(document.createElementNS(NS, 'svg'));
    set(defs, { width: 0, height: 0, 'aria-hidden': 'true', style: 'position:absolute;pointer-events:none' });
  }
  const id = `bend-${++count}`;
  const filter = make(defs, 'filter', {
    id, 'color-interpolation-filters': 'sRGB', filterUnits: 'userSpaceOnUse', primitiveUnits: 'userSpaceOnUse', x: 0, y: 0,
  });
  if (soft) make(filter, 'feGaussianBlur', { in: 'SourceGraphic', stdDeviation: soft, result: 'page' });
  const image = make(filter, 'feImage', { x: 0, y: 0, preserveAspectRatio: 'none', result: 'map' });
  const look = (share: number, result: string) => ({
    share,
    el: make(filter, 'feDisplacementMap', {
      in: soft ? 'page' : 'SourceGraphic', in2: 'map', xChannelSelector: 'R', yChannelSelector: 'G', result,
    }),
  });
  let looks;
  if (soft) {
    looks = [look(1, 'bent')];
  } else {
    // The engine takes the nearest pixel, so sharp text needs a few neighbouring looks averaged. Where nothing bends they agree.
    const half = { operator: 'arithmetic', k1: 0, k2: 0.5, k3: 0.5, k4: 0 };
    looks = [0.93, 0.98, 1.02, 1.07].map((share, i) => look(share, `look${i}`));
    make(filter, 'feComposite', { ...half, in: 'look0', in2: 'look2', result: 'even' });
    make(filter, 'feComposite', { ...half, in: 'look1', in2: 'look3', result: 'odd' });
    make(filter, 'feComposite', { ...half, in: 'even', in2: 'odd', result: 'bent' });
  }
  if (dim) {
    const transfer = make(filter, 'feComponentTransfer', { in: 'bent' });
    const tableValues = Array.from({ length: STEPS + 1 }, (_, i) => tone(i / STEPS).toFixed(4)).join(' ');
    for (const channel of 'RGB') make(transfer, `feFunc${channel}`, { type: 'table', tableValues });
  }

  let live = true;
  const fit = async () => {
    const width = el.offsetWidth, height = el.offsetHeight;
    if (!width || !height) return;
    set(filter, { width, height });
    set(image, { width, height });
    const radius = Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, width / 2, height / 2);
    const shape = lens?.();
    for (const { el: map, share } of looks) set(map, { scale: 2 * share * (shape?.depth ?? strength) });
    const url = await (shape ? rim(width, height, radius, shape) : swell(width));
    if (!live || width !== el.offsetWidth || height !== el.offsetHeight) return;
    set(image, { href: url });
    el.style.backdropFilter = `url(#${id})`;
  };
  const sizes = new ResizeObserver(fit);
  sizes.observe(el);
  return () => {
    live = false;
    sizes.disconnect();
    el.style.backdropFilter = '';
    filter.remove();
  };
}
