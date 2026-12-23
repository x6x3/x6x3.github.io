import type { Ref } from 'react';
import { BOX, STRK, type Pose } from './geometry';
import { flex, otln, type Rig } from './rig';

type Prop = {
  pose: Pose | Rig;
  ref?: Ref<SVGSVGElement>;
  wt?: number;
  cls?: string;
  view?: string;
  ttl?: string;
};

export function Prsn({ pose, ref, wt: wght = STRK, cls: clnm, view = `0 0 ${BOX} ${BOX}`, ttl: titl }: Prop) {
  const { hx, hy, rx, ry } = 'hub' in pose ? flex(pose) : pose;
  return (
    <svg
      ref={ref}
      className={clnm}
      viewBox={view}
      fill="none"
      stroke="currentColor"
      strokeWidth={wght}
      strokeLinecap="round"
      strokeLinejoin="round"
      shapeRendering="geometricPrecision"
      role={titl ? 'img' : undefined}
      aria-label={titl}
      aria-hidden={titl ? undefined : true}
    >
      <ellipse cx={hx} cy={hy} rx={rx} ry={ry} />
      <path d={otln(pose)} />
    </svg>
  );
}
