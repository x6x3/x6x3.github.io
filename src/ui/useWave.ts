import { useCallback, useEffect, useRef } from 'react';
import type { Pose } from '../mark/geometry';
import type { Rig } from '../mark/rig';

/** A figure that makes its one move when asked, and finishes it before it starts again. */
export function useWave(rest: Pose | Rig) {
  const ref = useRef<SVGSVGElement>(null);
  const motion = useRef<{ isActive: () => boolean; kill: () => void }>(null);

  const play = useCallback(async () => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const moves = await import('../mark/moves').catch(() => null);
    if (!moves || !ref.current || motion.current?.isActive()) return;
    motion.current = moves.move(ref.current, rest);
  }, [rest]);

  useEffect(() => () => motion.current?.kill(), []);

  return [ref, play] as const;
}
