import { useEffect, useRef } from 'react';
import { mountFigure } from './director';
import type { LayerName } from './geometry';
import './figure.css';

export type PlateFrame = {
  /** Scroll or button progress, 0..1. */
  progress: number;
  /** Rendered side of the square figure in CSS pixels. */
  side: number;
  /** Right-hand corner of each plate, in CSS pixels from the figure's top left. */
  anchors: Record<LayerName, [number, number]>;
};

export type FigureProps = {
  slot: 'hero' | 'practice';
  /** Element whose scroll travel drives progress 0..1 (practice only). */
  track?: React.RefObject<HTMLElement | null>;
  /** Explicit pose chosen by button; null follows scroll. */
  selected?: number | null;
  /** Hero only: spreads the plates apart while true. */
  open?: boolean;
  /** Called after every drawn frame, outside React state. */
  onFrame?: (frame: PlateFrame) => void;
  /** True once a live frame is on screen, false after failure or context loss. */
  onLive?: (live: boolean) => void;
  /** Current progress, called only when the active third (0, 1, 2) changes. */
  onStage?: (stage: 0 | 1 | 2) => void;
};

const WIDTHS = { hero: [640, 1280, 1632], practice: [640, 1280] };
const SIZES = {
  hero: '(min-width: 900px) min(816px, 51vw), min(627px, 100vw)',
  practice: '(min-width: 900px) min(640px, 43vw), min(380px, 92vw)',
};
const ALT = {
  hero: 'Three square plates in a close stack: graphite, metal engraved with flowing contour lines, and tinted glass on top.',
  practice: '',
};

const art = (slot: FigureProps['slot'], type: string) =>
  WIDTHS[slot].map((w) => `${import.meta.env.BASE_URL}art/${slot}-${w}.${type} ${w}w`).join(', ');

export function Figure({ slot, track, selected = null, open = false, onFrame, onLive, onStage }: FigureProps) {
  const root = useRef<HTMLDivElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const grip = useRef<HTMLDivElement>(null);
  const figure = useRef<ReturnType<typeof mountFigure>>(null);
  const latest = useRef({ track, onFrame, onLive, onStage });

  useEffect(() => {
    latest.current = { track, onFrame, onLive, onStage };
  });

  useEffect(() => {
    const mounted = mountFigure({
      slot,
      root: root.current!,
      host: host.current!,
      grip: grip.current!,
      track: () => latest.current.track?.current ?? null,
      onFrame: (frame) => latest.current.onFrame?.(frame),
      onLive: (live) => latest.current.onLive?.(live),
      onStage: (stage) => latest.current.onStage?.(stage),
    });
    figure.current = mounted;
    return () => {
      figure.current = null;
      mounted.unmount();
    };
  }, [slot]);

  useEffect(() => figure.current?.select(selected), [selected, slot]);
  useEffect(() => figure.current?.open(open), [open, slot]);

  return (
    <div ref={root} className="figure" data-slot={slot} data-open={open || undefined}>
      <picture>
        <source type="image/avif" srcSet={art(slot, 'avif')} sizes={SIZES[slot]} />
        <img
          src={`${import.meta.env.BASE_URL}art/${slot}-1280.webp`}
          srcSet={art(slot, 'webp')}
          sizes={SIZES[slot]}
          width={1280}
          height={1280}
          alt={ALT[slot]}
          loading={slot === 'hero' ? 'eager' : 'lazy'}
          fetchPriority={slot === 'hero' ? 'high' : 'auto'}
          decoding="async"
        />
      </picture>
      <div ref={host} className="figure-live" aria-hidden="true" />
      <div ref={grip} className="figure-grip" aria-hidden="true" />
    </div>
  );
}
