const KEY = 'place';

let movd = false;
const move = () => (movd = true);
const inp = ['wheel', 'touchstart', 'keydown', 'pointerdown'];

export function ntpl() {
  const note = () => {
    try {
      sessionStorage.setItem(KEY, `${document.documentElement.clientWidth} ${scrollY}`);
    } catch {}
  };
  for (const type of inp) addEventListener(type, move, { once: true, passive: true });
  addEventListener('pagehide', note);
  return () => {
    for (const type of inp) removeEventListener(type, move);
    removeEventListener('pagehide', note);
  };
}

export function back() {
  const [vst] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
  if (movd || !/reload|back_forward/.test(vst?.type)) return;
  movd = true;
  try {
    const [w, top] = (sessionStorage.getItem(KEY) ?? '').split(' ').map(Number);
    if (top && w === document.documentElement.clientWidth) scrollTo({ top, behavior: 'instant' });
  } catch {}
}
