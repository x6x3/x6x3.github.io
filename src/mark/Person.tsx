import type { Ref } from 'react';
import { BOX, STROKE, type Pose } from './geometry';
import { flex, outline, type Rig } from './rig';

type Props = {
  pose: Pose | Rig;
  ref?: Ref<SVGSVGElement>;
  weight?: number;
  className?: string;
  /** The part of the drawing's square that counts. */
  view?: string;
  /** Leave out where the words beside it already say enough. */
  title?: string;
};

export function Person({ pose, ref, weight = STROKE, className, view = `0 0 ${BOX} ${BOX}`, title }: Props) {
  const { hx, hy, rx, ry } = 'hub' in pose ? flex(pose) : pose;
  return (
    <svg
      ref={ref}
      className={className}
      viewBox={view}
      fill="none"
      stroke="currentColor"
      strokeWidth={weight}
      strokeLinecap="round"
      strokeLinejoin="round"
      shapeRendering="geometricPrecision"
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <ellipse cx={hx} cy={hy} rx={rx} ry={ry} />
      <path d={outline(pose)} />
    </svg>
  );
}
