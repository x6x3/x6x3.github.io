import { useEffect, useRef, useState, type RefObject } from 'react';

const HOLD = 160;
const SLID = 7;
const LIFT = 46;

export function useO(fld: RefObject<HTMLElement | null>, onmv: (byte: number) => void, pick: (byte: number) => void) {
  const lens = useRef<HTMLDivElement>(null);
  const [tchd, setU] = useState(false);
  const [byte, setB] = useState<number | null>(null);
  const act = useRef({ move: onmv, pick });

  useEffect(() => {
    const home = fld.current!;
    const grid = home.querySelector<HTMLElement>('.bytes-grid')!;
    let fing: { id: number; x: number; y: number; tmr: number; byte: number | null } | null = null;

    const look = (x: number, y: number) => {
      const area = home.getBoundingClientRect();
      const [top, left] = [area.top + grid.offsetTop, area.left + grid.offsetLeft];
      const box = { top, left, width: grid.offsetWidth, height: grid.offsetHeight, bottom: top + grid.offsetHeight };
      const cell = (at: number, size: number) => Math.min(15, Math.max(0, Math.floor((at / size) * 16)));
      const next = cell(y - box.top, box.height) * 16 + cell(x - box.left, box.width);
      const el = lens.current;
      if (el) {
        const half = el.offsetWidth / 2;
        const mid = Math.min(area.width - half, Math.max(half, x - area.left));
        el.style.translate = `${mid - half}px ${Math.min(box.bottom, Math.max(box.top, y)) - area.top - el.offsetHeight - LIFT}px`;
        el.dispatchEvent(new Event('drawn'));
      }
      if (next === fing!.byte) return;
      fing!.byte = next;
      setB(next);
      act.current.move(next);
    };
    const drop = () => {
      clearTimeout(fing?.tmr);
      fing = null;
      setB(null);
    };
    const down = (e: PointerEvent) => {
      if (e.pointerType !== 'touch') return;
      if (fing || !e.isPrimary) return drop();
      setU(true);
      const { pointerId: id, clientX: x, clientY: y } = e;
      fing = { id, x, y, byte: null, tmr: window.setTimeout(() => look(x, y), HOLD) };
    };
    const move = (e: PointerEvent) => {
      if (e.pointerId !== fing?.id) return;
      if (fing.byte === null && Math.abs(e.clientX - fing.x) < SLID) return;
      clearTimeout(fing.tmr);
      look(e.clientX, e.clientY);
    };
    const up = (e: PointerEvent) => {
      if (e.pointerId !== fing?.id) return;
      if (fing.byte !== null) act.current.pick(fing.byte);
      drop();
    };
    const menu = (e: Event) => fing && e.preventDefault();
    const evs = { pointerdown: down, pointermove: move, pointerup: up, pointercancel: drop, contextmenu: menu };
    for (const [type, fn] of Object.entries(evs)) grid.addEventListener(type, fn as EventListener);
    return () => {
      clearTimeout(fing?.tmr);
      for (const [type, fn] of Object.entries(evs)) grid.removeEventListener(type, fn as EventListener);
    };
  }, [fld]);

  return { lens, tchd, byte };
}
