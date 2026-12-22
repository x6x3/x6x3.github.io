import { useEffect, type RefObject } from 'react';

/** The bar leaves as the page moves down and returns on the way up, for keyboard focus and after a jump to an anchor. */
export function useHeader(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const header = ref.current!;
    let from = scrollY;
    let travel = 0;
    let landing = true;
    let idle = 0;

    const show = () => header.removeAttribute('data-away');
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
      from = y;
      travel = Math.sign(step) === Math.sign(travel) ? travel + step : step;
      if (landing) hold(240);
      else if (y < 80 || travel < -10 || header.querySelector(':focus-visible')) show();
      else if (travel > 24) header.setAttribute('data-away', '');
    };
    const click = (e: MouseEvent) => {
      if ((e.target as Element).closest?.('a[href^="#"]')) land();
    };
    const focus = (e: FocusEvent) => {
      if ((e.target as Element).matches(':focus-visible')) show();
    };

    hold(240);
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
  }, [ref]);
}
