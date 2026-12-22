import { useEffect, type RefObject } from 'react';

const clamp = (v: number) => Math.min(1, Math.max(0, v));

/** Tracks the pointer light and the pressed control inside a glass surface. */
export function useGlass(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let frame = 0;
    let x = 0;
    let y = 0;
    let pressed: Element | null = null;

    const paint = () => {
      frame = 0;
      const box = el.getBoundingClientRect();
      el.style.setProperty('--light-x', `${clamp((x - box.left) / box.width) * 100}%`);
      el.style.setProperty('--light-y', `${clamp((y - box.top) / box.height) * 100}%`);
      el.dataset.lit = '';
    };
    const light = (e: PointerEvent) => {
      x = e.clientX;
      y = e.clientY;
      frame ||= requestAnimationFrame(paint);
    };
    const release = () => {
      pressed?.removeAttribute('data-pressed');
      pressed = null;
    };
    const reset = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      delete el.dataset.lit;
      release();
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'touch') light(e);
    };
    const down = (e: PointerEvent) => {
      if (e.button !== 0) return;
      release();
      pressed = (e.target as Element).closest('a, button');
      pressed?.setAttribute('data-pressed', '');
      light(e);
    };
    const up = (e: PointerEvent) => (e.pointerType === 'touch' ? reset() : release());

    const own = { pointermove: move, pointerdown: down, pointerup: up, pointerleave: reset, pointercancel: reset, focusout: release };
    for (const [type, fn] of Object.entries(own)) el.addEventListener(type, fn as EventListener);
    window.addEventListener('blur', reset);
    document.addEventListener('visibilitychange', reset);
    return () => {
      reset();
      for (const [type, fn] of Object.entries(own)) el.removeEventListener(type, fn as EventListener);
      window.removeEventListener('blur', reset);
      document.removeEventListener('visibilitychange', reset);
    };
  }, [ref]);
}
