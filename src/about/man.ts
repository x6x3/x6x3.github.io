import { lmbs, path, type Line } from '../mark/rig';
import { mac, type Gear } from './mac';
import type { Fig } from './pose';
import { road } from './road';

type Pen = CanvasRenderingContext2D;
const [NEAR, FAR] = [[243, 244, 245], [131, 135, 142]];

export const tint = (far: boolean, pale: number, dim = 1) =>
  `rgb(${[9, 10, 11].map((low, i) => Math.round(low + ((far ? FAR[i] + (NEAR[i] - FAR[i]) * pale : NEAR[i]) - low) * dim)).join(' ')})`;
export const see = (line: Line): Line => line.map(([x, y]) => road(x, y).slice(0, 2) as unknown as [number, number]);

export function man(pen: Pen, { rig, at, over, pale }: Fig, gear: Gear | null, dim = 1) {
  const list = lmbs(rig).map(see);
  const [hx, hy, k] = road(rig.hx, rig.hy);
  const line = (i: number) => {
    pen.lineCap = pen.lineJoin = 'round';
    pen.lineWidth = 24 * k;
    pen.strokeStyle = tint(i % 2 > 0, pale, dim);
    pen.stroke(new Path2D(path(list[i])));
  };
  line(3);
  if (!over) line(1);
  line(2);
  if (gear) mac(pen, at, gear);
  if (over) line(1);
  line(0);
  pen.beginPath();
  pen.ellipse(hx, hy, rig.rx * k, rig.ry * k, 0, 0, 7);
  pen.stroke();
}
