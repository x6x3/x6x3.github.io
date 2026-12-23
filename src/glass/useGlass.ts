import { useEffect, type RefObject } from 'react';
import type { Mnt } from './stage';

const FULL = '(prefers-reduced-transparency: reduce), (prefers-contrast: more), (forced-colors: active)';

export function useG(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const root = ref.current!;
    if (root.parentElement!.closest('.glass-bar')) return;
    const el = root.matches('.glass, .glass-bar') ? root : root.querySelector<HTMLElement>('.glass')!;
    const opq = matchMedia(FULL);
    let run = 0;
    let glas: Mnt | null = null;

    const strt = async () => {
      const turn = ++run;
      glas?.stop();
      glas = null;
      if (opq.matches) return;
      const { mnt: moun } = await import('./stage');
      if (turn === run) glas = moun(el);
    };
    const init = () => void strt().catch(() => {});
    init();
    opq.addEventListener('change', init);

    let prsd: Element | null = null;
    const rel = () => {
      if (!prsd) return;
      prsd.removeAttribute('data-pressed');
      prsd = null;
      glas?.rel();
    };
    const down = (e: PointerEvent) => {
      if (e.button !== 0) return;
      rel();
      prsd = (e.target as Element).closest('a, button');
      if (!prsd) return;
      prsd.setAttribute('data-pressed', '');
      glas?.prss(e, prsd);
    };
    const own = { pointerdown: down, pointerup: rel, pointerleave: rel, pointercancel: rel, focusout: rel };
    for (const [type, fn] of Object.entries(own)) root.addEventListener(type, fn as EventListener);
    addEventListener('blur', rel);

    return () => {
      run++;
      rel();
      glas?.stop();
      opq.removeEventListener('change', init);
      for (const [type, fn] of Object.entries(own)) root.removeEventListener(type, fn as EventListener);
      removeEventListener('blur', rel);
    };
  }, [ref]);
}
