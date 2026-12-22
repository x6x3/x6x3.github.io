import { useEffect, useRef } from 'react';
import type { Pose } from '../mark/geometry';
import { LOOK, PACE, run, STAND } from '../mark/poses';
import { draw, mix, outline } from '../mark/rig';
import { follow } from '../motion/scroll';

const START = 104;
const STRIDES = 2.375;
const SET = 0.05;
const STOP = 0.88;
const RATE = 4;

const ease = (t: number) => t * t * (3 - 2 * t);

/** Stands, runs, and pulls up to look. The feet stay where they land, so the ground decides the speed. */
function moment(p: number): [Pose, x: number] {
  if (p < SET) return [mix(STAND, run(0), ease(p / SET)), START];
  if (p < STOP) {
    const strides = ((p - SET) / (STOP - SET)) * STRIDES;
    return [run(strides), START + strides * PACE];
  }
  const t = ease((p - STOP) / (1 - STOP));
  return [mix(run(STRIDES), LOOK, t), START + STRIDES * PACE + 24 * t];
}

const at = (x: number) => `translate(${(x - 128).toFixed(1)} 0)`;
const seen = Array.from({ length: Math.floor(STRIDES * RATE) + 1 }, (_, i) => ({
  pose: run(i / RATE),
  x: START + (i / RATE) * PACE,
  p: SET + (i / RATE / STRIDES) * (STOP - SET),
}));
const [END, END_X] = moment(1);

/** The run as a motion study: what it leaves behind is what there was to learn from watching. */
export function Watch({ track }: { track: () => HTMLElement | null }) {
  const root = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const [trail, runner] = root.current!.children;
    const wide = matchMedia('(min-width: 900px), (min-width: 600px) and (max-height: 540px)');
    const still = matchMedia('(prefers-reduced-motion: reduce)');
    let stop: (() => void) | undefined;

    const show = (p: number) => {
      const [pose, x] = moment(p);
      runner.setAttribute('transform', at(x));
      draw(runner, pose);
      seen.forEach((frame, i) => {
        (trail.children[i] as SVGElement).style.opacity = `${Math.min(1, Math.max(0, (p - frame.p) * 40))}`;
      });
    };
    const start = () => {
      stop?.();
      stop = undefined;
      if (still.matches) show(1);
      else if (wide.matches) stop = follow(track()!, show, { from: 0.66, to: 0.56 });
      else stop = follow(root.current!, show, { from: 0.96, to: 0.3 });
    };
    start();
    wide.addEventListener('change', start);
    still.addEventListener('change', start);
    return () => {
      stop?.();
      wide.removeEventListener('change', start);
      still.removeEventListener('change', start);
    };
  }, [track]);

  return (
    <svg ref={root} className="watch" viewBox="0 -8 960 264" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">
      <g className="trail">
        {seen.map(({ pose, x }, i) => (
          <g key={x} transform={at(x)} strokeOpacity={(0.35 + (0.65 * i) / seen.length).toFixed(2)}>
            <ellipse cx={pose.head.at[0].toFixed(1)} cy={pose.head.at[1].toFixed(1)} rx="29" ry="37" />
            <path d={outline(pose)} />
          </g>
        ))}
      </g>
      <g className="runner" transform={at(END_X)}>
        <ellipse cx={END.head.at[0]} cy={END.head.at[1]} rx="29" ry="37" />
        <path d={outline(END)} />
      </g>
    </svg>
  );
}
