import { useEffect, useRef, useState, type RefObject } from 'react';

const HOLD = 160;
const SLIDE = 7;
const LIFT = 46;

/**
 * A finger covers four bytes at once. Holding it, or sliding it sideways, lifts the byte under it into view;
 * a swipe up or down still belongs to the page.
 */
export function useLoupe(field: RefObject<HTMLElement | null>, onMove: (byte: number) => void, onPick: (byte: number) => void) {
  const loupe = useRef<HTMLDivElement>(null);
  const [touched, setTouched] = useState(false);
  const [byte, setByte] = useState<number | null>(null);
  const act = useRef({ onMove, onPick });

  useEffect(() => {
    const home = field.current!;
    const grid = home.querySelector<HTMLElement>('.bytes-grid')!;
    let finger: { id: number; x: number; y: number; timer: number; byte: number | null } | null = null;

    const look = (x: number, y: number) => {
      const area = home.getBoundingClientRect();
      const [top, left] = [area.top + grid.offsetTop, area.left + grid.offsetLeft];
      const box = { top, left, width: grid.offsetWidth, height: grid.offsetHeight, bottom: top + grid.offsetHeight };
      const cell = (at: number, size: number) => Math.min(15, Math.max(0, Math.floor((at / size) * 16)));
      const next = cell(y - box.top, box.height) * 16 + cell(x - box.left, box.width);
      const el = loupe.current;
      if (el) {
        const half = el.offsetWidth / 2;
        const middle = Math.min(area.width - half, Math.max(half, x - area.left));
        el.style.translate = `${middle - half}px ${Math.min(box.bottom, Math.max(box.top, y)) - area.top - el.offsetHeight - LIFT}px`;
        el.dispatchEvent(new Event('drawn'));
      }
      if (next === finger!.byte) return;
      finger!.byte = next;
      setByte(next);
      act.current.onMove(next);
    };
    const drop = () => {
      clearTimeout(finger?.timer);
      finger = null;
      setByte(null);
    };
    const down = (e: PointerEvent) => {
      if (e.pointerType !== 'touch') return;
      if (finger || !e.isPrimary) return drop();
      setTouched(true);
      const { pointerId: id, clientX: x, clientY: y } = e;
      finger = { id, x, y, byte: null, timer: window.setTimeout(() => look(x, y), HOLD) };
    };
    const move = (e: PointerEvent) => {
      if (e.pointerId !== finger?.id) return;
      if (finger.byte === null && Math.abs(e.clientX - finger.x) < SLIDE) return;
      clearTimeout(finger.timer);
      look(e.clientX, e.clientY);
    };
    const up = (e: PointerEvent) => {
      if (e.pointerId !== finger?.id) return;
      if (finger.byte !== null) act.current.onPick(finger.byte);
      drop();
    };
    const menu = (e: Event) => finger && e.preventDefault();
    const events = { pointerdown: down, pointermove: move, pointerup: up, pointercancel: drop, contextmenu: menu };
    for (const [type, fn] of Object.entries(events)) grid.addEventListener(type, fn as EventListener);
    return () => {
      clearTimeout(finger?.timer);
      for (const [type, fn] of Object.entries(events)) grid.removeEventListener(type, fn as EventListener);
    };
  }, [field]);

  return { loupe, touched, byte };
}
