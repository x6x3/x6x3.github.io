import { useEffect, useRef, useState } from 'react';

export function useReading(list: () => Iterable<Element> | undefined, line: () => number) {
  const [at, set] = useState<number | null>(null);
  const last = useRef({ list, line });

  useEffect(() => {
    last.current = { list, line };
  });

  useEffect(() => {
    let view: IntersectionObserver | undefined;
    const look = () => {
      view?.disconnect();
      const all = [...(last.current.list() ?? [])];
      const y = Math.round(last.current.line());
      const find = () => set(all.filter((el) => el.getBoundingClientRect().top <= y + 1).length - 1);
      view = new IntersectionObserver(find, { rootMargin: `99999px 0px ${y + 1 - innerHeight}px` });
      for (const el of all) view.observe(el);
      find();
    };
    look();
    addEventListener('resize', look);
    return () => {
      view?.disconnect();
      removeEventListener('resize', look);
    };
  }, []);

  return at;
}
