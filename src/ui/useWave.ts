import { useCallback, useEffect, useRef } from 'react';
import type { Pose } from '../mark/geometry';
import type { Manner } from '../mark/moves';

/** A figure that waves once when asked, and finishes one wave before it starts another. */
export function useWave(rest: Pose, manner?: Manner) {
  const ref = useRef<SVGSVGElement>(null);
  const motion = useRef<{ isActive: () => boolean; kill: () => void }>(null);

  const play = useCallback(async () => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const moves = await import('../mark/moves').catch(() => null);
    if (!moves || !ref.current || motion.current?.isActive()) return;
    motion.current = moves.wave(ref.current, rest, manner);
  }, [rest, manner]);

  useEffect(() => () => motion.current?.kill(), []);

  return [ref, play] as const;
}
