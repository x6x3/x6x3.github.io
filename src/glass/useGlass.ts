import { useEffect, type RefObject } from 'react';
import { native } from './lens';
import { light } from './light';

const OPAQUE = '(prefers-reduced-transparency: reduce), (prefers-contrast: more), (forced-colors: active)';
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Gives a surface its lens, its light and its response to a press. Until the lens is ready it stays a plain tinted pill. */
export function useGlass(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const root = ref.current!;
    const el = root.matches('.glass') ? root : root.querySelector<HTMLElement>('.glass')!;
    const dent = el.querySelector<HTMLElement>('.glass-dent')!;
    const opaque = matchMedia(OPAQUE);
    let run = 0;
    let stop: (() => void) | undefined;

    const start = async () => {
      const turn = ++run;
      stop?.();
      stop = undefined;
      if (opaque.matches) return;
      const { mount } = await (native() ? import('./native') : import('./copy'));
      if (turn === run) stop = mount(el);
    };
    const begin = () => void start().catch(() => {});
    begin();
    opaque.addEventListener('change', begin);

    let pressed: Element | null = null;
    let swell: Animation | null = null;
    const release = () => {
      pressed?.removeAttribute('data-pressed');
      pressed = null;
      if (!swell) return;
      const from = getComputedStyle(dent).opacity;
      swell.cancel();
      swell = null;
      dent.animate(
        [{ opacity: from }, { opacity: 0, transform: 'scale(1.9)' }],
        { duration: 460, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
      );
    };
    const down = (e: PointerEvent) => {
      if (e.button !== 0) return;
      release();
      pressed = (e.target as Element).closest('a, button');
      if (!pressed) return;
      pressed.setAttribute('data-pressed', '');
      if (calm()) return;
      const box = el.getBoundingClientRect();
      dent.style.left = `${e.clientX - box.left}px`;
      dent.style.top = `${e.clientY - box.top}px`;
      swell = dent.animate(
        [{ opacity: 0, transform: 'scale(0.4)' }, { opacity: 1, transform: 'none' }],
        { duration: 150, easing: 'ease-out', fill: 'forwards' },
      );
    };
    const own = { pointerdown: down, pointerup: release, pointerleave: release, pointercancel: release, focusout: release };
    for (const [type, fn] of Object.entries(own)) root.addEventListener(type, fn as EventListener);
    addEventListener('blur', release);
    const dark = light(el);

    return () => {
      run++;
      stop?.();
      release();
      dark();
      opaque.removeEventListener('change', begin);
      for (const [type, fn] of Object.entries(own)) root.removeEventListener(type, fn as EventListener);
      removeEventListener('blur', release);
    };
  }, [ref]);
}
