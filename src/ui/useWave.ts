import { useCallback, useEffect, useRef } from 'react';
import type { Pose } from '../mark/geometry';
import type { Rig } from '../mark/rig';

export function useW(rest: Pose | Rig) {
  const ref = useRef<SVGSVGElement>(null);
  const move = useRef<{ isac: () => boolean; kill: () => void }>(null);

  const play = useCallback(async () => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const movs = await import('../mark/moves').catch(() => null);
    if (!movs || !ref.current || move.current?.isac()) return;
    move.current = movs.move(ref.current, rest);
  }, [rest]);

  useEffect(() => () => move.current?.kill(), []);

  return [ref, play] as const;
}
