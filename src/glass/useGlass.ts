import { useEffect, type RefObject } from 'react';
import type { Mounted } from './stage';

const OPAQUE = '(prefers-reduced-transparency: reduce), (prefers-contrast: more), (forced-colors: active)';

/** Gives a surface its lens and its response to a press. Until the lens is ready it stays a plain tinted pill. */
export function useGlass(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const root = ref.current!;
    // Glass inside a bar belongs to the bar's one body.
    if (root.parentElement!.closest('.glass-bar')) return;
    const el = root.matches('.glass, .glass-bar') ? root : root.querySelector<HTMLElement>('.glass')!;
    const opaque = matchMedia(OPAQUE);
    let run = 0;
    let glass: Mounted | null = null;

    const start = async () => {
      const turn = ++run;
      glass?.stop();
      glass = null;
      if (opaque.matches) return;
      const { mount } = await import('./stage');
      if (turn === run) glass = mount(el);
    };
    const begin = () => void start().catch(() => {});
    begin();
    opaque.addEventListener('change', begin);

    let pressed: Element | null = null;
    const release = () => {
      if (!pressed) return;
      pressed.removeAttribute('data-pressed');
      pressed = null;
      glass?.release();
    };
    const down = (e: PointerEvent) => {
      if (e.button !== 0) return;
      release();
      pressed = (e.target as Element).closest('a, button');
      if (!pressed) return;
      pressed.setAttribute('data-pressed', '');
      glass?.press(e, pressed);
    };
    const own = { pointerdown: down, pointerup: release, pointerleave: release, pointercancel: release, focusout: release };
    for (const [type, fn] of Object.entries(own)) root.addEventListener(type, fn as EventListener);
    addEventListener('blur', release);

    return () => {
      run++;
      release();
      glass?.stop();
      opaque.removeEventListener('change', begin);
      for (const [type, fn] of Object.entries(own)) root.removeEventListener(type, fn as EventListener);
      removeEventListener('blur', release);
    };
  }, [ref]);
}
