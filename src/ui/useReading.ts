import { useEffect, useRef, useState } from 'react';

/**
 * Index of the last block whose top has passed the reading line, -1 before the first,
 * null until the page is hydrated. Both arguments are read again after every resize.
 */
export function useReading(blocks: () => Iterable<Element> | undefined, line: () => number) {
  const [index, setIndex] = useState<number | null>(null);
  const latest = useRef({ blocks, line });

  useEffect(() => {
    latest.current = { blocks, line };
  });

  useEffect(() => {
    let observer: IntersectionObserver | undefined;
    const watch = () => {
      observer?.disconnect();
      const list = [...(latest.current.blocks() ?? [])];
      const y = Math.round(latest.current.line());
      const find = () => setIndex(list.filter((el) => el.getBoundingClientRect().top <= y + 1).length - 1);
      // Everything above the line counts, so a jump past several blocks is noticed too.
      observer = new IntersectionObserver(find, { rootMargin: `99999px 0px ${y + 1 - innerHeight}px` });
      for (const el of list) observer.observe(el);
      find();
    };
    watch();
    addEventListener('resize', watch);
    return () => {
      observer?.disconnect();
      removeEventListener('resize', watch);
    };
  }, []);

  return index;
}
