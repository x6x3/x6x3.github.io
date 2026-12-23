import { useLayoutEffect, type RefObject } from 'react';

function fits(el: HTMLElement) {
  const [scn, wrds, frm] = ['.scene', '.views', '.frame'].map((name) => el.querySelector<HTMLElement>(name)!);
  const { paddingTop: pt, paddingBottom: pb, rowGap: rgap } = getComputedStyle(scn);
  const stkd = wrds.offsetTop > frm.offsetTop + frm.offsetHeight / 2 && wrds.offsetLeft < frm.offsetLeft + 1;
  const room = scn.clientHeight - parseFloat(pt) - parseFloat(pb);
  return wrds.offsetHeight + (stkd ? frm.offsetHeight + parseFloat(rgap) : 0) <= room;
}

export function useS(ref: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const el = ref.current!;
    const stl = matchMedia('(prefers-reduced-motion: reduce)');
    let turn = 0;
    let stop: (() => void) | undefined;
    const rest = () => {
      turn++;
      stop?.();
      stop = undefined;
      delete el.dataset.live;
    };
    const strt = async () => {
      rest();
      if (stl.matches) return;
      el.dataset.live = '';
      if (!fits(el)) return rest();
      const now = turn;
      const move = await import('./stage').catch(() => null);
      if (now !== turn) return;
      if (move) stop = move.stg(el);
      else rest();
    };
    strt();
    const prev = el.previousElementSibling ?? el;
    const size = () => `${prev.clientWidth} ${prev.clientHeight}`;
    let last = size();
    const szs = new ResizeObserver(() => {
      if (size() === last) return;
      last = size();
      strt();
    });
    szs.observe(prev);
    stl.addEventListener('change', strt);
    return () => {
      rest();
      szs.disconnect();
      stl.removeEventListener('change', strt);
    };
  }, [ref]);
}
