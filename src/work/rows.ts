export const EYE = 1.5;
const DEEP = 0.62;
const LAG = 1.1;

const clip = (n: number) => Math.min(1, Math.max(0, n));

export const wait = (img: HTMLImageElement, fn: () => void) => {
  if (img.complete && img.naturalWidth) fn();
  else img.addEventListener('load', fn, { once: true });
  return () => img.removeEventListener('load', fn);
};

export function rows(host: Element, img: HTMLImageElement, cuts: number[], base: string, mid = [0.5, 0.5]) {
  const lay = document.createElement('canvas');
  const pen = lay.getContext('2d')!;
  const [w, h] = [img.naturalWidth, img.naturalHeight];
  const [x, y] = [mid[0] * w, mid[1] * h];
  const edge = cuts.map((n) => Math.round(n * h));
  const last = cuts.length - 2;
  lay.width = w;
  lay.height = h;
  lay.className = 'rows';
  lay.ariaHidden = 'true';
  host.append(lay);
  return {
    lay,
    move(p: number) {
      lay.style.visibility = p === 1 ? 'hidden' : '';
      pen.globalAlpha = 1;
      pen.fillStyle = base;
      pen.fillRect(0, edge[0], w, edge[last + 1] - edge[0]);
      for (let i = last; i >= 0; i--) {
        const t = clip(p * (1 + LAG) - (last ? i / last : 0) * LAG);
        if (!t) continue;
        const k = EYE / (EYE + DEEP * (1 - t) ** 3);
        const high = edge[i + 1] - edge[i];
        pen.globalAlpha = clip(t * 2.4);
        pen.drawImage(img, 0, edge[i], w, high, x * (1 - k), y + (edge[i] - y) * k, w * k, high * k);
      }
    },
  };
}
