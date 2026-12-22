import { useEffect, useRef } from 'react';
import { ENDS, LOOK, PACE, pace } from '../mark/poses';
import { draw, outline, place, type Rig } from '../mark/rig';
import { follow } from '../motion/scroll';

/** Three poses a stride: he lands, passes over his foot, and pushes off. */
const seen = Array.from({ length: 7 }, (_, i) => ENDS[0] + 46 + (i * PACE) / 3).map((s) => ({ s, rig: pace(s) }));
const END = place(LOOK, ENDS[1] - LOOK.x);

const Body = ({ of }: { of: Rig }) => (
  <>
    <ellipse cx={of.hx.toFixed(2)} cy={of.hy.toFixed(2)} rx={of.rx.toFixed(2)} ry={of.ry.toFixed(2)} />
    <path d={outline(of)} />
  </>
);

/** The run as a motion study: what it leaves behind is what there was to learn from watching. */
export function Watch({ track }: { track: () => HTMLElement | null }) {
  const root = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const [trail, figure] = root.current!.children;
    const wide = matchMedia('(min-width: 900px), (min-width: 600px) and (max-height: 540px)');
    const still = matchMedia('(prefers-reduced-motion: reduce)');
    let stops: (() => void)[] = [];
    let left = false;

    const show = (rig: Rig, s: number) => {
      draw(figure, rig);
      seen.forEach((then, i) => {
        (trail.children[i] as SVGElement).style.opacity = `${Math.min(1, Math.max(0, (s - then.s - 12) / 56)).toFixed(3)}`;
      });
    };
    const start = async () => {
      stops.forEach((stop) => stop());
      stops = [];
      if (still.matches) return show(END, ENDS[1]);
      const { runner } = await import('../mark/runner');
      if (left || stops.length || still.matches) return;
      const { to, stop } = runner(show);
      stops = [stop, wide.matches ? follow(track()!, to, { from: 0.66, to: 0.56, lag: 0 }) : follow(root.current!, to, { from: 0.96, to: 0.3, lag: 0 })];
    };
    const begin = () => void start().catch(() => {});
    begin();
    wide.addEventListener('change', begin);
    still.addEventListener('change', begin);
    return () => {
      left = true;
      stops.forEach((stop) => stop());
      wide.removeEventListener('change', begin);
      still.removeEventListener('change', begin);
    };
  }, [track]);

  return (
    <svg ref={root} className="watch" viewBox="-44 -14 960 268" preserveAspectRatio="xMaxYMax slice" shapeRendering="geometricPrecision" aria-hidden="true">
      <g className="trail">
        {seen.map(({ s, rig }, i) => (
          <g key={s} strokeOpacity={(0.3 + (0.7 * i) / (seen.length - 1)).toFixed(2)}>
            <Body of={rig} />
          </g>
        ))}
      </g>
      <g className="runner">
        <Body of={END} />
      </g>
    </svg>
  );
}
