import type { Ref } from 'react';
import { BOX, STROKE, type Pose } from './geometry';
import { outline } from './rig';

type Props = {
  pose: Pose;
  ref?: Ref<SVGSVGElement>;
  weight?: number;
  className?: string;
  /** Leave out where the words beside it already say enough. */
  title?: string;
};

export function Person({ pose, ref, weight = STROKE, className, title }: Props) {
  const { at, rx, ry } = pose.head;
  return (
    <svg
      ref={ref}
      className={className}
      viewBox={`0 0 ${BOX} ${BOX}`}
      fill="none"
      stroke="currentColor"
      strokeWidth={weight}
      strokeLinecap="round"
      strokeLinejoin="round"
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <ellipse cx={at[0]} cy={at[1]} rx={rx} ry={ry} />
      <path d={outline(pose)} />
    </svg>
  );
}
