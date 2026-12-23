import { useRef, type CSSProperties } from 'react';
import { tall, type View } from '../content/project';
import { GPan } from '../glass';
import { Chip } from './Chip';
import { Shot } from './Media';
import { useS } from './useStage';

const LIST = Array.from({ length: 10 }, (_, i) => 221.5 + i * 40);
const own: Record<string, { Chip: typeof Chip; rows: number[][] }> = {
  wipey: { Chip, rows: [[], [350, 389, 457, 498, 580], [...LIST, 609]] },
};

const Cov = ({ mark }: { mark: string }) => (
  <svg className="cover" viewBox="0 0 256 256" aria-hidden="true">
    <path d={mark} transform="translate(51 51) scale(0.6)" />
  </svg>
);

export function Vws({ vws, slug, mark }: { vws: View[]; slug: string; mark?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useS(ref);
  const has = own[slug];
  const [{ w: wdth, h: hght }] = vws;
  const shp = {
    '--fit': (wdth / hght).toFixed(2), '--rat': `${wdth} / ${hght}`, '--span': (1 + 0.6 * vws.length).toFixed(1),
  };
  return (
    <div ref={ref} className="stage" data-tall={tall(vws[0]) || undefined} data-mark={has && mark} data-rows={has && JSON.stringify(has.rows)} style={shp as CSSProperties}>
      <div className="scene">
        <ol className="views" data-calm>
          {vws.map(({ src, text }) => (
            <li key={src}>{text}</li>
          ))}
        </ol>
        <div className="frame">
          <Shot {...vws[0]} />
          {has ? <has.Chip /> : mark && <Cov mark={mark} />}
          {vws.slice(1).map((view) => (
            <Shot key={view.src} {...view} />
          ))}
          <GPan over data-moving="" className="wiper" aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}
