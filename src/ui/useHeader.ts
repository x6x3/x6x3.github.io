import { useCallback, useEffect, useRef, type RefObject } from 'react';

/** Long enough for the ground to be solid again before the bar may leave. */
const DWELL = 500;

/**
 * Tucks the header away while the page moves down. It comes back on the way up, for keyboard
 * focus, after a jump to an anchor, and for a moment whenever another section begins.
 */
export function useHeader(ref: RefObject<HTMLElement | null>, section: number | null) {
  const last = useRef(section);
  const grace = useRef(0);
  const shown = useRef(0);

  const show = useCallback(() => {
    const header = ref.current!;
    if (!header.hasAttribute('data-away')) return;
    shown.current = performance.now();
    header.setAttribute('data-back', '');
    header.removeAttribute('data-away');
  }, [ref]);

  useEffect(() => {
    if (last.current !== null && last.current !== section) {
      grace.current = innerHeight * 0.25;
      show();
    }
    last.current = section;
  }, [show, section]);

  useEffect(() => {
    const header = ref.current!;
    let from = 0;
    let travel = 0;
    let landing = true;
    let idle = 0;

    const hold = (ms: number) => {
      landing = true;
      show();
      clearTimeout(idle);
      idle = window.setTimeout(() => (landing = false), ms);
    };
    const land = () => hold(800);
    const follow = () => {
      const y = Math.min(Math.max(0, scrollY), document.documentElement.scrollHeight - innerHeight);
      const step = y - from;
      const grounded = from >= 24;
      from = y;
      travel = Math.sign(step) === Math.sign(travel) ? travel + step : step;
      grace.current -= Math.max(0, step);
      header.style.setProperty('--veil', `${Math.min(1, y / 24)}`);
      if (y < 24) header.removeAttribute('data-back');
      if (landing) hold(240);
      else if (y < 80 || travel < -10 || header.querySelector(':focus-visible')) show();
      else if (travel > 24 && grace.current <= 0 && grounded && performance.now() - shown.current > DWELL) {
        header.setAttribute('data-away', '');
      }
    };
    const click = (e: MouseEvent) => {
      if ((e.target as Element).closest?.('a[href^="#"]')) land();
    };
    const focus = (e: FocusEvent) => {
      if ((e.target as Element).matches(':focus-visible')) show();
    };

    follow();
    addEventListener('scroll', follow, { passive: true });
    addEventListener('popstate', land);
    document.addEventListener('click', click);
    header.addEventListener('focusin', focus);
    return () => {
      clearTimeout(idle);
      removeEventListener('scroll', follow);
      removeEventListener('popstate', land);
      document.removeEventListener('click', click);
      header.removeEventListener('focusin', focus);
    };
  }, [ref, show]);
}
