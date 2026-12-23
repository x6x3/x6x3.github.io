import { useEffect, type RefObject } from 'react';

export function useH(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const hdr = ref.current!;
    let from = scrollY;
    let trav = 0;
    let lndn = true;
    let idle = 0;

    const show = () => hdr.removeAttribute('data-away');
    const hold = (ms: number) => {
      lndn = true;
      show();
      clearTimeout(idle);
      idle = window.setTimeout(() => (lndn = false), ms);
    };
    const land = () => hold(800);
    const foll = () => {
      const y = Math.min(Math.max(0, scrollY), document.documentElement.scrollHeight - innerHeight);
      const step = y - from;
      from = y;
      trav = Math.sign(step) === Math.sign(trav) ? trav + step : step;
      if (lndn) hold(240);
      else if (y < 80 || trav < -10 || hdr.querySelector(':focus-visible')) show();
      else if (trav > 24) hdr.setAttribute('data-away', '');
    };
    const clik = (e: MouseEvent) => {
      if ((e.target as Element).closest?.('a[href^="#"]')) land();
    };
    const foc = (e: FocusEvent) => {
      if ((e.target as Element).matches(':focus-visible')) show();
    };

    hold(240);
    addEventListener('scroll', foll, { passive: true });
    addEventListener('popstate', land);
    document.addEventListener('click', clik);
    hdr.addEventListener('focusin', foc);
    return () => {
      clearTimeout(idle);
      removeEventListener('scroll', foll);
      removeEventListener('popstate', land);
      document.removeEventListener('click', clik);
      hdr.removeEventListener('focusin', foc);
    };
  }, [ref]);
}
