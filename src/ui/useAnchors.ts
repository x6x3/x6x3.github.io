import { useEffect } from 'react';

export function useA() {
  useEffect(() => {
    const root = document.documentElement;
    let trip = { from: '', to: '', y: 0, state: 'done' as 'gliding' | 'cut' | 'done' };
    let fold = false;
    let tmr = 0;
    let idle = 0;

    const clik = (e: MouseEvent) => {
      const link = (e.target as Element).closest?.<HTMLAnchorElement>('a[href^="#"]');
      if (!link || link.href === location.href) return;
      trip = { from: location.href, to: link.href, y: scrollY, state: 'gliding' };
      fold = true;
      setTimeout(() => (fold = false), 60);
    };
    const scrl = () => {
      clearTimeout(idle);
      idle = window.setTimeout(() => {
        if (trip.state === 'gliding') trip.state = 'done';
      }, 200);
    };
    const trav = () => {
      if (fold) return;
      root.removeAttribute('data-glide');
      clearTimeout(tmr);
      tmr = window.setTimeout(() => root.setAttribute('data-glide', ''), 100);
      const { from, to, y, state: stat } = trip;
      if (stat === 'gliding' && location.href === from) {
        trip.state = 'cut';
        requestAnimationFrame(() => scrollTo(0, y));
      } else if (stat === 'cut' && location.href === to) {
        requestAnimationFrame(() => document.querySelector(location.hash)?.scrollIntoView());
      }
    };

    root.setAttribute('data-glide', '');
    document.addEventListener('click', clik);
    addEventListener('scroll', scrl, { passive: true });
    addEventListener('popstate', trav);
    return () => {
      clearTimeout(tmr);
      clearTimeout(idle);
      root.removeAttribute('data-glide');
      document.removeEventListener('click', clik);
      removeEventListener('scroll', scrl);
      removeEventListener('popstate', trav);
    };
  }, []);
}
