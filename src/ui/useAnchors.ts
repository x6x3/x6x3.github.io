import { useEffect } from 'react';

/**
 * Links on the page glide to their section. Loading, Back and Forward go straight there, also
 * when Back cuts a glide short: the browser then keeps no useful position for either entry.
 */
export function useAnchors() {
  useEffect(() => {
    const root = document.documentElement;
    let trip = { from: '', to: '', y: 0, state: 'done' as 'gliding' | 'cut' | 'done' };
    let followed = false;
    let timer = 0;
    let idle = 0;

    const click = (e: MouseEvent) => {
      const link = (e.target as Element).closest?.<HTMLAnchorElement>('a[href^="#"]');
      if (!link || link.href === location.href) return;
      trip = { from: location.href, to: link.href, y: scrollY, state: 'gliding' };
      followed = true;
      setTimeout(() => (followed = false), 60);
    };
    const scroll = () => {
      clearTimeout(idle);
      idle = window.setTimeout(() => {
        if (trip.state === 'gliding') trip.state = 'done';
      }, 200);
    };
    const travel = () => {
      if (followed) return;
      root.removeAttribute('data-glide');
      clearTimeout(timer);
      timer = window.setTimeout(() => root.setAttribute('data-glide', ''), 100);
      const { from, to, y, state } = trip;
      if (state === 'gliding' && location.href === from) {
        trip.state = 'cut';
        requestAnimationFrame(() => scrollTo(0, y));
      } else if (state === 'cut' && location.href === to) {
        requestAnimationFrame(() => document.querySelector(location.hash)?.scrollIntoView());
      }
    };

    root.setAttribute('data-glide', '');
    document.addEventListener('click', click);
    addEventListener('scroll', scroll, { passive: true });
    addEventListener('popstate', travel);
    return () => {
      clearTimeout(timer);
      clearTimeout(idle);
      root.removeAttribute('data-glide');
      document.removeEventListener('click', click);
      removeEventListener('scroll', scroll);
      removeEventListener('popstate', travel);
    };
  }, []);
}
