import { lmbs, path } from '../mark/rig';
import { curl, REEL, STAY } from './film';
import { rind } from './mac';
import { see, tint } from './man';
import { pose, REST, type Fig, type Hand } from './pose';
import { HOME, road } from './road';

const NONE: Hand = { x: 0, z: 0, y: 0 };
const n = (v: number) => v.toFixed(1);

function body({ rig, at, pale }: Fig, gear: boolean, dim = 1) {
  const list = lmbs(rig).map((line) => path(see(line)));
  const [hx, hy, k] = road(rig.hx, rig.hy);
  const line = (far: boolean, what: string) => `<g stroke="${tint(far, pale, dim)}" stroke-width="${n(24 * k)}">${what}</g>`;
  const { side, face } = rind(at);
  return [
    line(true, `<path d="${list[3]}${list[1]}"/>`),
    line(false, `<path d="${list[2]}"/>`),
    gear ? `<path d="${side}" fill="#46484c"/><path d="${face}" fill="#9a9da2"/>` : '',
    line(false, `<path d="${list[0]}"/><ellipse cx="${n(hx)}" cy="${n(hy)}" rx="${n(rig.rx * k)}" ry="${n(rig.ry * k)}"/>`),
  ].join('');
}

export function stil() {
  const past = [...STAY].reverse().map(({ fig, dim }) => body(fig, false, dim)).join('');
  const few = REEL.filter((_, i) => i % 3 === 0);
  const line = [0, 1, 2].map((i) => `<path d="${curl(few.map(({ at }) => at[i]))}"/>`).join('');
  return `<svg viewBox="${HOME - 150} -12 360 256" shape-rendering="geometricPrecision">${past}<g stroke="#3a3c41">${line}</g>${body(pose(REST, [NONE, NONE]), true)}</svg>`;
}
