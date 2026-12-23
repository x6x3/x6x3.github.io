import { useEffect, useRef, type RefObject } from 'react';
import { HOME, pack, pose } from '../about/pose';
import { tool } from '../about/tool';
import { ENDS, LOOK, PACE, pace } from '../mark/poses';
import { outline, place, type Rig } from '../mark/rig';

const HUSH = '(prefers-reduced-motion: reduce), (forced-colors: active), (prefers-contrast: more)';
const past = Array.from({ length: 7 }, (_, i) => ENDS[0] + 46 + (i * PACE) / 3);
const { rig: REST, at } = pose(pack(place(LOOK, HOME - LOOK.x)));
const ARMS = outline(REST).split('M');

const Body = ({ of }: { of: Rig }) => (
  <>
    <ellipse cx={of.hx.toFixed(2)} cy={of.hy.toFixed(2)} rx={of.rx.toFixed(2)} ry={of.ry.toFixed(2)} />
    <path d={outline(of)} />
  </>
);

export function Watch({ root, body }: { root: RefObject<HTMLDivElement | null>; body: RefObject<HTMLDivElement | null> }) {
  const self = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const hush = matchMedia(HUSH);
    let stop: (() => void) | undefined;
    let view: IntersectionObserver | undefined;
    let left = false;
    const quit = () => {
      view?.disconnect();
      stop?.();
      stop = undefined;
    };
    const init = async () => {
      quit();
      if (hush.matches) return;
      const { desk } = await import('../about/desk');
      if (left || hush.matches || stop) return;
      view?.disconnect();
      view = new IntersectionObserver(([one]) => {
        if (one.isIntersecting) return;
        view?.disconnect();
        stop ??= desk(root.current!, body.current!, self.current!, past);
      });
      view.observe(body.current!);
    };
    const go = () => void init().catch(() => {});
    go();
    hush.addEventListener('change', go);
    return () => {
      left = true;
      quit();
      hush.removeEventListener('change', go);
    };
  }, [root, body]);

  return (
    <div className="desk" aria-hidden="true">
      <svg ref={self} className="watch" viewBox={`${HOME - 128} -12 290 256`} shapeRendering="geometricPrecision">
        <g className="trail">
          {past.map((s, i) => (
            <g key={s} strokeOpacity={(0.3 + (0.7 * i) / (past.length - 1)).toFixed(2)}>
              <Body of={pace(s)} />
            </g>
          ))}
        </g>
        <g className="runner">
          <Body of={REST} />
        </g>
        <g className="gear">
          {tool(at, { bits: '', seen: 0 }).list.map((part, i) => <path key={i} {...part} />)}
          <g />
        </g>
        <path className="runner" d={`M${ARMS[1]}M${ARMS[2]}`} />
      </svg>
    </div>
  );
}
