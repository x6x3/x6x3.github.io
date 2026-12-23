import { useRef, type CSSProperties } from 'react';
import { tall, type View } from '../content/project';
import { GlassPanel } from '../glass';
import { Chip } from './Chip';
import { Shot } from './Media';
import { useStage } from './useStage';

const LIST = Array.from({ length: 10 }, (_, i) => 221.5 + i * 40);
const own: Record<string, { Chip: typeof Chip; rows: number[][] }> = {
  wipey: { Chip, rows: [[], [350, 389, 457, 498, 580], [...LIST, 609]] },
};

const Cover = ({ mark }: { mark: string }) => (
  <svg className="cover" viewBox="0 0 256 256" aria-hidden="true">
    <path d={mark} transform="translate(51 51) scale(0.6)" />
  </svg>
);

export function Views({ views, slug, mark }: { views: View[]; slug: string; mark?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useStage(ref);
  const has = own[slug];
  const [{ width, height }] = views;
  const shape = {
    '--fit': (width / height).toFixed(2), '--ratio': `${width} / ${height}`, '--span': (1 + 0.6 * views.length).toFixed(1),
  };
  return (
    <div ref={ref} className="stage" data-tall={tall(views[0]) || undefined} data-mark={has && mark} data-rows={has && JSON.stringify(has.rows)} style={shape as CSSProperties}>
      <div className="scene">
        <ol className="views" data-calm>
          {views.map(({ src, text }) => (
            <li key={src}>{text}</li>
          ))}
        </ol>
        <div className="frame">
          <Shot {...views[0]} />
          {has ? <has.Chip /> : mark && <Cover mark={mark} />}
          {views.slice(1).map((view) => (
            <Shot key={view.src} {...view} />
          ))}
          <GlassPanel over data-moving="" className="wiper" aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}
