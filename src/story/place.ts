const KEY = 'place';

let moved = false;
const move = () => (moved = true);
const input = ['wheel', 'touchstart', 'keydown', 'pointerdown'];

/** The browser restores the scroll before the scenes have their full height, so the place is noted here as well. */
export function notePlace() {
  const note = () => {
    try {
      sessionStorage.setItem(KEY, `${document.documentElement.clientWidth} ${scrollY}`);
    } catch {}
  };
  for (const type of input) addEventListener(type, move, { once: true, passive: true });
  addEventListener('pagehide', note);
  return () => {
    for (const type of input) removeEventListener(type, move);
    removeEventListener('pagehide', note);
  };
}

/** After a reload or Back, once the page has its final height. Someone already on the move is left alone. */
export function returnToPlace() {
  const [visit] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
  if (moved || !/reload|back_forward/.test(visit?.type)) return;
  moved = true;
  try {
    const [width, top] = (sessionStorage.getItem(KEY) ?? '').split(' ').map(Number);
    if (top && width === document.documentElement.clientWidth) scrollTo({ top, behavior: 'instant' });
  } catch {}
}
